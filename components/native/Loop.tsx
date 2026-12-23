'use client'
import {track} from '@/lib/shipsite-events'
import {useState,useRef} from 'react'
import {ToolFrame,PrimaryAction,Fields} from '../Layout'
import type {UiStrings} from '../../lib/ui-strings'
import {decimal,exchange,breakEven,places,hundred,Ratio} from '../../lib/exchange'

// Reuse the static options across edits to the amount and rates.
const currencies='USD EUR CNY GBP JPY HKD AUD CAD SGD CHF NZD KRW INR THB VND MYR IDR PHP TWD AED BRL MXN ZAR SEK DKK NOK ISK PLN HUF CZK TRY BHD KWD JOD OMR TND CLP SAR ILS RON'.split(' ')
const currencyOptions=currencies.map(c=><option key={c}>{c}</option>)
const fees=['fixedIn','percentIn','fixedOut','percentOut'] as const
const numbers=[...fees,'min','max','regular'] as const
const notes=['channel','stamp','until','method','duration','condition'] as const
const row=(to:string,rate='')=>({to,rate,divide:false,promo:false,regular:'',fixedIn:'',percentIn:'',fixedOut:'',percentOut:'',channel:'',stamp:'',until:'',method:'',duration:'',min:'',max:'',condition:''})
const fresh=()=>({amount:'',base:'USD',legs:[row('EUR'),row('CNY'),row('USD')]})
export type Sheet=ReturnType<typeof fresh>
type Leg=ReturnType<typeof row>
const hook=(i:number,k:string)=>k==='rate'?['first','second','third','fourth','fifth','sixth'][i]:i===0&&k==='fixedIn'?'fee':i===1&&k==='percentOut'?'percent':k+i
const leg=(t:UiStrings,i:number)=>t.leg.replace('{n}',t.numbers[i])
const signed=(r:Ratio,n:number)=>(r.round(n).n>BigInt(0)?'+':'')+r.text(n,false)
const quote=(from:string,l:Leg,rate=l.rate)=>`1 ${l.divide?l.to:from} = ${rate} ${l.divide?from:l.to}`
function compute(s:Sheet,t:UiStrings,normal=false){
 const errors:Record<string,string>={}, warnings:string[]=[], lines:string[]=[]
 const start=decimal(s.amount),p=places(s.base)
 if(!start||start.n<=0)errors.amount=t.positive
 let pay=start, balance='',repeat=''
 for(const [i,l] of s.legs.entries()){
  const from=i?s.legs[i-1].to:s.base,name=leg(t,i),key=(k:string)=>hook(i,k)
  const rate=decimal(normal&&l.promo?l.regular:l.rate)
  if(from===l.to)errors[i===s.legs.length-1?hook(i-1,'to'):key('to')]=t.same
  if(!rate||rate.n<=0)errors[key('rate')]=t.positive
  for(const k of numbers){if(!l[k].trim())continue;const v=decimal(l[k]);if(!v||k==='regular'&&v.n<=0)errors[key(k)]=k==='regular'?t.positive:t.format}
  if(!rate||!pay||Object.keys(errors).length)continue
  const val=(k:typeof numbers[number])=>decimal(l[k])||decimal('0')!
  const terms={...l,rate,fixedIn:val('fixedIn'),fixedOut:val('fixedOut'),percentIn:val('percentIn'),percentOut:val('percentOut')}
  const a=exchange(pay,terms)
  if(a.principal.n<=0||a.receipt.n<=0){errors[key(a.principal.n<=0?(l.percentIn?'percentIn':'fixedIn'):(l.percentOut?'percentOut':l.fixedOut?'fixedOut':'rate'))]=t.depleted;continue}
  if(l.min&&pay.minus(val('min')).n<0||l.max&&pay.minus(val('max')).n>0)warnings.push(name+t.range)
  if(l.until&&Date.parse(l.until)<Date.now())warnings.push(name+t.expired)
  if(l.promo)warnings.push(name+t.promoWarn)
  const data=[`${name} ${from} → ${l.to}　${quote(from,l)}`,`${t.pay} ${pay.text(60)} ${from}　${t.feeIn} ${a.feeIn.text(12)} ${from}`,`${t.gross} ${a.gross.text(12)} ${l.to}　${t.feeOut} ${a.feeOut.text(12)} ${l.to}`,`${t.received} ${a.receipt.text(places(l.to),false)} ${l.to}`]
  for(const k of [...numbers,...notes])if(l[k])data.push(`${t[k]}：${l[k]}`)
  lines.push(data.join('\n'))
  if(start&&i===s.legs.length-1){
   const b=breakEven(start,a.principal,terms)
   if(b){let n=6;while(n<180&&(!b.round(n).n||exchange(pay,{...terms,rate:b.round(n)}).receipt.minus(start.round(p)).n!==BigInt(0)))n+=2
   balance=n===180?t.noBalance:`${t.balance}：${quote(from,l,b.text(n)).replace('=', '≈')}（${t.verify} ${start.text(p,false)} ${s.base}）`}
  }
  pay=a.receipt
 }
 const ok=start&&pay&&lines.length===s.legs.length
 const diff=ok?pay!.minus(start!):null
 if(!normal&&ok&&s.legs.some(l=>l.promo)){
  if(s.legs.some(l=>l.promo&&!l.regular))repeat=t.unknown
  else {const res:ReturnTypeWithoutRepeat=compute(s,t,true);repeat=res.net?t.normal+' '+res.net:t.depleted}
 }
 return {errors,lines,warnings,balance,repeat,net:diff?signed(diff,Math.max(p,s.amount.trim().split('.')[1]?.length||0))+' '+s.base:'',summary:diff?`${t.percent} ${signed(diff.times(hundred).over(start!),2)}%　${s.amount} ${s.base} ${t.back} ${pay!.text(p,false)} ${s.base}`:'',date:t.date+' '+new Date().toLocaleString('zh-CN')}
}
type ReturnTypeWithoutRepeat={net:string}
type Result=ReturnType<typeof compute>
export default function Loop({t}:{t:UiStrings}){
 const [s,set]=useState(fresh),[result,save]=useState<Result|null>(null),[state,status]=useState<'idle'|'working'|'success'|'error'>('idle'),[step,progress]=useState(1),[message,say]=useState(''),[manual,manualSet]=useState('')
 const job=useRef(0),extra=useRef<HTMLDetailsElement>(null),answer=useRef<HTMLDivElement>(null)
 const working=state==='working',last=s.legs.length-1
 const change=(draft:Sheet)=>{job.current++;set(draft);status('idle');say('');manualSet('')}
 const update=(i:number,patch:Partial<Leg>)=>change({...s,legs:s.legs.map((l,j)=>i===j?{...l,...patch}:l)})
 const errors=state==='error'?result?.errors||{}:{}
 const error=(id:string)=>errors[id]?<small className="issue" id={id+'-error'}>{errors[id]}</small>:null
 const props=(id:string)=>({id,name:id,'data-tool-input':id,'aria-invalid':!!errors[id],'aria-describedby':errors[id]?id+'-error':undefined})
 const select=(i:number)=>{const id=i<0?'base':hook(i,'to');return <select {...props(id)} aria-label={i<0?t.currency:leg(t,i)+t.target} value={i<0?s.base:s.legs[i].to} onChange={e=>{const to=e.target.value;if(i<0)change({...s,base:to,legs:s.legs.map((l,j)=>j===last?{...l,to}:l)});else update(i,{to})}}>{currencyOptions}</select>}
 function run(draft:Sheet,example=false){
  const metrics={tool:'loop',source:example?'example':'calculator'}
  track('task_start',metrics)
  const id=++job.current;set(draft);status('working');progress(1);say('');manualSet('')
  let n=1
  const tick=()=>{if(job.current!==id)return
   if(n<draft.legs.length){progress(++n);window.setTimeout(tick,0);return}
   const res=compute(draft,t);save(res);const bad=Object.keys(res.errors)[0];status(bad?'error':'success')
   track(bad?'task_error':'task_complete',metrics)
   const el=document.getElementById(bad)
   if(extra.current)extra.current.open=!!el&&extra.current.contains(el)
   requestAnimationFrame(()=>{if(job.current!==id)return;if(el)el.focus();else answer.current?.scrollIntoView({block:'nearest'})})
  };window.setTimeout(tick,0)
 }
 const quiet=(text:string,fn:()=>void,format?:string)=><button data-shipsite-export={format} type="button" className="quiet" onClick={fn}>{text}</button>
 const missing=s.legs.flatMap((l,i)=>l.rate.trim()?[]:[leg(t,i)])
 const editor=<div className="loop-editor ss-stack">
  <p>填入起始金额、各段汇率和手续费，算出换回原币后多了或少了多少钱，以及最后一段按什么汇率能打平。</p>
  <Fields><div className="quote"><label htmlFor="amount">{t.amount}</label><input {...props('amount')} type="text" inputMode="decimal" size={6} placeholder="0.00" value={s.amount} onChange={e=>change({...s,amount:e.target.value})}/>{select(-1)}{error('amount')}</div>
  {s.legs.map((l,i)=>{const from=i?s.legs[i-1].to:s.base,id=hook(i,'rate');return <div key={i} className="quote">
  <label htmlFor={id}>1 {l.divide?l.to:from} =</label><input {...props(id)} type="text" inputMode="decimal" size={5} aria-label={leg(t,i)+t.rate} placeholder={t.rate} value={l.rate} onChange={e=>update(i,{rate:e.target.value})}/>{l.divide?<strong>{from}</strong>:i===last?<strong>↩ {s.base}</strong>:select(i)}{error(id)}{error(hook(i,'to'))}
  {(l.divide||l.promo||fees.some(k=>l[k]))&&<small>{from} → {l.to}　{fees.map(k=>l[k]?t[k]+' '+l[k]+' ':'')}{l.promo?t.promo:''}</small>}</div>})}</Fields>
  <PrimaryAction type="submit" data-jtbd-action="loop" disabled={working} aria-busy={working}>{working?t.working.replace('{i}',String(step)).replace('{n}',String(last+1)):t.ready}</PrimaryAction>
  <div className="ss-cluster">{last<5&&quiet(t.add,()=>change({...s,legs:[...s.legs.slice(0,-1),{...s.legs[last],to:currencies.find(c=>c!==s.base&&c!==s.legs[last-1].to)!},row(s.base)]}))}{last>1&&quiet(t.remove,()=>change({...s,legs:[...s.legs.slice(0,-2),{...s.legs[last-1],to:s.base}]}))}</div>
  <details className="ss-tool-more" ref={extra}><summary>{t.more}</summary>{s.legs.map((l,i)=>{const from=i?s.legs[i-1].to:s.base;return <fieldset key={i}><legend>{leg(t,i)}　{from} → {l.to}</legend>
  <label>{t.inverse}<select value={Number(l.divide)} onChange={e=>update(i,{divide:e.target.value==='1'})}><option value="0">{t.multiply}　1 {from} = ? {l.to}</option><option value="1">{t.divide}　1 {l.to} = ? {from}</option></select></label>
  {l.divide&&i!==last&&<label>{t.target}{select(i)}</label>}
  {[...numbers,...notes].map(k=>((k==='regular'||k==='condition')&&!l.promo)?null:<label key={k}>{t[k]} {k==='fixedIn'||k==='min'||k==='max'?from:k==='fixedOut'?l.to:''}<input {...props(hook(i,k))} aria-label={leg(t,i)+t[k]} type={k==='stamp'||k==='until'?'datetime-local':'text'} inputMode={numbers.some(v=>v===k)?'decimal':'text'} value={l[k]} onChange={e=>update(i,{[k]:e.target.value})}/>{error(hook(i,k))}</label>)}
  <label><input type="checkbox" checked={l.promo} onChange={e=>update(i,{promo:e.target.checked,regular:'',condition:''})}/>{t.promo}</label></fieldset>})}</details>
 </div>
 async function copy(text:string){try{await navigator.clipboard.writeText(text);say(t.copied);manualSet('')}catch{manualSet(text);say(t.failed)}}
 const r=result
 const bill=r&&r.net?[t.net+' '+r.net,r.summary,r.balance,t.zero+t.time,...r.warnings,r.repeat,...r.lines,r.date].filter(Boolean).join('\n'):''
 const output=<div ref={answer} className={r?"answer p-related":undefined} role="status" aria-live="polite" data-tool-output="loop">
 {!r?t.need:<>
 {state!=='success'&&state!=='error'&&<strong>{t.old}</strong>}
 {r.net?<><div className="ss-repel"><b className="text-heading">{t.net} {r.net}</b>{quiet(t.copy,()=>copy(bill),'text')}</div><div>{r.summary}</div><div>{r.balance}</div><div>{r.lines.slice(0,-1).map(x=>x.split('\n')[3]).join(' → ')}</div><div>{t.zero}{t.time}</div>{r.warnings.map(x=><div key={x}>{x}</div>)}{r.repeat&&<b>{r.repeat}</b>}</>:<div>{t.partial.replace('{n}',String(r.lines.length))}　{missing.length?t.missing+missing.join('、'):t.fix}</div>}
 {r.lines.length>0&&<details><summary>{t.detail}</summary>{r.lines.map((x,i)=><p key={i}>{x}</p>)}<p>{r.date}</p></details>}
 <div className="ss-cluster">{quiet(t.share,()=>copy(location.origin+'/#calculator'))}{quiet(t.reset,()=>{change(fresh());save(null);document.getElementById('amount')?.focus()})}</div>{message}{manual&&<textarea aria-label={t.copy} readOnly value={manual} onFocus={e=>e.target.select()}/>}</>}</div>
 return <form aria-label={t.title} noValidate onSubmit={e=>{e.preventDefault();if(!working)run(s)}} data-capability="loop" data-operation="tool-spec" data-state={state} data-error={state==="error"?"invalid_input":undefined} data-tool="loop"><ToolFrame label={t.title} input={editor} result={output}/>{quiet(t.example,()=>{document.getElementById('calculator')?.scrollIntoView();run({amount:'1010',base:'EUR',legs:[{...row('USD','1.0820'),fixedIn:'10',channel:t.ecb},{...row('JPY','161.20147874306839186691'),channel:t.ecb},{...row('EUR','174.42'),divide:true,channel:t.ecb}]},true)})}</form>
}
