const ok=(body={ok:true},status=200,headers={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store',...headers}})
const fail=(error,status=400)=>ok({ok:false,error},status)
async function limited(db,key,period,limit){
 const now=Math.floor(Date.now()/1000), start=now-now%period
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`${key}:${period}:${start}`))
 const bucket=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
 const row=await db.prepare('INSERT INTO rate_limits(bucket_hash,window_start,hits,expires_at) VALUES(?,?,1,?) ON CONFLICT(bucket_hash,window_start) DO UPDATE SET hits=hits+1 RETURNING hits').bind(bucket,start,start+period).first()
 return row.hits>limit
}
async function read(req){
 if(Number(req.headers.get('content-length'))>16384) return null
 const reader=req.body?.getReader();if(!reader)return null
 const decoder=new TextDecoder();let size=0,text=''
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>16384){await reader.cancel();return null}text+=decoder.decode(value,{stream:true})}
 return JSON.parse(text+decoder.decode())
}
const rate=()=>ok({ok:false,error:'rate_limited'},429,{'Retry-After':'600'})
async function saveSubmission(db,data,ip){
 const {name='',subject='',email,message,idempotency_key:key=crypto.randomUUID()}=data
 if(typeof email!=='string'||email.length>254||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email.trim())||email.split('@').length!==2||typeof message!=='string'||!message.trim()||message.trim().length>3000||typeof name!=='string'||name.length>80||typeof subject!=='string'||subject.length>120||typeof key!=='string'||!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(key))return fail('invalid_input')
 const prior=await db.prepare('SELECT email,message FROM shipsite_contact_messages WHERE submission_key=?').bind(key).first()
 if(prior)return prior.email===email.trim()&&prior.message===message.trim()?ok():fail('idempotency_conflict',409)
 if(await limited(db,'contact:'+ip,600,3)||await limited(db,'contact:'+ip,86400,10))return rate()
 await db.prepare('INSERT INTO shipsite_contact_messages(id,name,email,subject,message,submission_key,path,payload,created_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(submission_key) DO NOTHING').bind('msg_'+crypto.randomUUID().replaceAll('-','').slice(0,16),name.trim(),email.trim(),subject.trim(),message.trim(),key,'/contact/',JSON.stringify({name:name.trim(),subject:subject.trim(),email:email.trim(),message:message.trim()}),new Date().toISOString()).run()
 return ok()
}
async function event(db,data,visitor){
 const {name,path,props}=data
 if(typeof name!=='string'||!/[a-z]/.test(name)||!/^[a-z][a-z0-9_]{1,39}$/.test(name)||['purchase','refund','checkout_started'].includes(name)||typeof path!=='string'||!/^\/[a-z0-9_\/-]{0,180}$/i.test(path))return fail('invalid_event')
 if(await limited(db,'events:'+visitor,60,180))return rate()
 const safe=name==='page_view'&&props?.entrance===true?{entrance:true}:{}
 for(const [k,v] of Object.entries(props||{})){
 if(!/^(retry|probe|plan|tier|product|where|moment|reason|error|code|tool|format|operation|capability|experiment|experiment_id|variant|offer|offer_id|tier_id|product_id|funnel|duration|duration_ms|test|action|source|target|feature|state|page|mode|device)$/.test(k))continue
 if(typeof v==='boolean'||Number.isFinite(v)||typeof v==='string'&&/^[a-z0-9_.:/-]{1,80}$/i.test(v))safe[k]=v
 }
 await db.batch([db.prepare('INSERT INTO shipsite_events(id,name,path,props,occurred_at,sid) VALUES(?,?,?,?,?,?)').bind('evt_'+crypto.randomUUID().replaceAll('-','').slice(0,16),name,path,JSON.stringify(safe),new Date().toISOString(),''),db.prepare('DELETE FROM shipsite_events WHERE occurred_at<?').bind(new Date(Date.now()-90*86400000).toISOString()),db.prepare('DELETE FROM rate_limits WHERE expires_at<unixepoch()')]);return ok()
}
export async function api(req,env){
 const {origin,pathname}=new URL(req.url),route=pathname.slice(5),post=req.method==='POST'
 if(post&&req.headers.has('Origin')&&req.headers.get('Origin')!==origin)return fail('origin',403)
 if(req.method!==(['_site/contact','_site/events','auth/logout','workspace/members','usage/consume','pay/webhook'].includes(route)?'POST':'GET'))return fail('method',405)
 // Free launch, no provider accounts or checkout sessions exist.
 switch(route){
 case 'auth/config':return ok({enabled:false,google:false,configured:false,provider:'google',client_id:null})
 case 'auth/me':return ok({authenticated:false,user:null,workspaces:[]})
 case 'auth/logout':return ok()
 case 'pay/status':return ok({keysBound:false,mode:env.SHIPSITE_ENVIRONMENT==='production'?'live':'test',project:env.SHIPSITE_PROJECT_ID,products:[]})
 case 'pay/plan':return ok({plan:'free',tier:'free',active:false,authenticated:false,workspace:null,plans:[]})
 case 'pay/checkout':case 'pay/return':case 'pay/portal':case 'auth/google/start':case 'auth/google/callback':case 'pay/webhook':return fail('api_key_missing',503)
 case 'workspace/members':case 'usage/consume':return fail('unauthorized',401)
 case '_site/results':{
  try{
   const now=Date.now()
   const row=await env.DB.prepare(`SELECT count(*) AS results FROM shipsite_events
    WHERE occurred_at>=? AND occurred_at<=? AND path='/' AND name='task_complete'
    AND json_extract(props,'$.tool')='loop' AND json_extract(props,'$.source')='calculator'
    AND NOT coalesce(json_extract(props,'$.probe'),0) AND NOT coalesce(json_extract(props,'$.test'),0)`)
    .bind(new Date(now-7*86400000).toISOString(),new Date(now).toISOString()).first()
   return ok({results:row.results})
  }catch{return fail('storage_unavailable',503)}
 }
 case '_site/contact':case '_site/events':{
 const data=await read(req).catch(()=>undefined);if(!data||typeof data!=='object')return fail('invalid_body',data===null?413:400)
 const ip=(env.SHIPSITE_ENVIRONMENT==='preview'&&req.headers.get('x-shipsite-qa-visit'))||req.headers.get('CF-Connecting-IP')||'local'
 try{return await (route==='_site/contact'?saveSubmission(env.DB,data,ip):event(env.DB,data,ip))}catch{return fail('storage_unavailable',503)}
 }
 default:return fail('not_found',404)
 }
}
