import {chromium,webkit} from 'playwright'
const origin=new URL(process.env.SHIPSITE_URL).origin, engine=process.env.SHIPSITE_BROWSER||'chromium'
const browser=await ({chromium,webkit})[engine].launch()
const report={controls:[],share:{ok:false},overflow:[],consoleErrors:[],failedRequests:[]}
function test(name,ok,detail=''){report.controls.push({name,ok:!!ok,detail:String(detail).slice(0,120)})}
async function visit(path,mobile){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile})
 p.setDefaultTimeout(7000)
 if(mobile)await p.addInitScript(()=>{delete Navigator.prototype.gpu})
 p.on('console',m=>{if(m.type()==='error'&&!/Report Only|report-only mode/i.test(m.text()))report.consoleErrors.push(m.text())})
 p.on('pageerror',e=>report.consoleErrors.push(e.message))
 p.on('requestfailed',r=>{if(r.url().startsWith(origin+'/'))report.failedRequests.push([r.url(),r.failure()])})
 p.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)report.failedRequests.push([r.url(),r.status()])})
 await p.goto(new URL(path,origin).href,{waitUntil:'networkidle'});await overflow(p);return p
}
async function overflow(p){const widths=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);if(widths[0]>widths[1])report.overflow.push([p.url(),...widths])}
async function loop(phone){
 const p=await visit('/',phone),fill=async fields=>{for(const [id,v] of Object.entries(fields))await p.fill('#'+id,v)},action=p.locator('[data-jtbd-action]'),answer=p.locator('.answer'),click=text=>p.getByText(text,{exact:true}).first().click()
 async function run(result='success'){if(result==='error')await action.press('Enter');else await action.click();await p.waitForSelector(`[data-tool="loop"][data-state="${result}"]`);await overflow(p);return answer.innerText()}
 await fill({amount:'25000.00',first:'0.90',second:'8',third:'0.135'})
 const text=await run();test('25000 USD '+(phone?'phone':'desktop'),text.includes('-700.00 USD')&&text.includes('24300.00 USD'),text)
 if(!phone){const edges=await p.locator('.quote input,[data-jtbd-action],.answer,.answer button').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return [b.top,b.bottom]}));test('one screen',edges.every(([y,b])=>y>=0&&b<=900),JSON.stringify(edges))}
 await click('逐段到账明细');test('leg details',(await answer.innerText()).includes('22500.00 EUR'));await click('逐段到账明细')
 if(phone){await p.close();return}
 await fill({third:''});const partial=await run('error');await p.waitForSelector('#third:focus[aria-invalid=true]');test('partial',partial.includes('已算 2 段')&&await p.evaluate(()=>document.activeElement.id==='third'),partial)
 await fill({third:'7.2'});await click('费用与报价条件');await p.locator('fieldset').nth(2).locator('select').first().selectOption('1')
 await fill({fee:'10',percent:'1',percentIn0:'0',fixedOut0:'0',min0:'100',max0:'30000',method0:'银行转账',channel0:'柜台',duration0:'2天',stamp0:'2025-01-21T12:00',until0:'2025-01-22T12:00'})
 await p.locator('fieldset input[type=checkbox]').first().check();await fill({condition0:'首次汇款'})
 const cost=await run();test('fees, divide, expiry and promotion',cost.includes('24740.10 USD')&&cost.includes('过期')&&cost.includes('缺常规价'),cost)
 await click('费用与报价条件');await fill({regular0:'0.89'});const regular=await run();test('standard rate',regular.includes('按常规价净差')&&regular.includes('-534.79'),regular)
 if(engine==='chromium')await p.context().grantPermissions(['clipboard-read','clipboard-write'],{origin})
 // WebKit denies clipboard reads. Observe the real write only once the browser confirms it.
 if(engine==='webkit')await p.evaluate(()=>{
   const clipboard=navigator.clipboard
   if(!clipboard)return
   const write=clipboard.writeText.bind(clipboard)
   clipboard.writeText=async value=>{await write(value);window.lastWritten=value}
 })
 async function copy(label){
   await click(label);await p.locator('.answer').getByText(/已复制|手动复制/).first().waitFor();await p.waitForTimeout(150)
   const box=answer.locator('textarea');if(await box.count())return box.inputValue()
   return engine==='webkit'?p.evaluate(()=>window.lastWritten):p.evaluate(()=>navigator.clipboard.readText())
 }
 const bill=await copy('复制账单');test('copy bill',bill.includes('首次汇款')&&bill.includes('银行转账')&&bill.includes('柜台')&&bill.includes('24740.10'),bill)
 const url=await copy('复制不含报价的链接');if(url===origin+'/#calculator'){const other=await visit(url,false);report.share.ok=await other.inputValue('#amount')===''&&await other.inputValue('#first')===''&&await other.locator('.answer').count()===0;await other.close()}
 await click('清空重算');test('reset',await p.inputValue('#amount')==='')
 await click('增加一段');test('four legs',await p.locator('#fourth').count()===1);await click('删除末段');await click('删除末段');await p.selectOption('#base','GBP');await p.selectOption('#to0','USD');await fill({amount:'300',first:'1.25',second:'0.80'});test('two legs',(await run()).includes('300.00 GBP'))
 await click('用 2026-12-11 历史参考价重算');await p.waitForSelector('[data-tool="loop"][data-state="success"]');test('historical preset',(await answer.innerText()).includes('-10.00 EUR'))
 await p.close()
}
try{
 await loop(false);await loop(true)
 for(const path of ['pricing','about','terms','privacy','cookies','refund','contact']){const p=await visit('/'+path+'/',true)
 if(path==='pricing'){const tabs=p.locator('.ss-plan-periods label');if(await tabs.count()===2){const first=await p.innerText('main');await tabs.nth(1).click();const second=await p.innerText('main');await tabs.first().click();test('billing periods',first!==second&&first===await p.innerText('main'))}else test('billing periods',false)}
 if(path==='contact'){await p.fill('input[name=email]','qa@example.org');await p.fill('textarea[name=message]','预览站表单测试：核对闭环换汇付款侧手续费。');const res=p.waitForResponse(r=>r.url().endsWith('/api/_site/contact'));await p.click('form button');const saved=await res;await p.waitForFunction(()=>document.querySelector('[name=message]').value==='');test('contact',saved.ok()&&(await saved.json()).ok&&!!(await p.innerText('[data-shipsite-status]')))}
 await overflow(p);await p.close()}
}catch(e){test('journey',false,e.message);console.error(e)}finally{await browser.close()}
console.log('VERIFY_LIVE '+JSON.stringify(report));if(!report.share.ok||report.controls.some(c=>!c.ok)||report.overflow.length||report.consoleErrors.length||report.failedRequests.length)process.exitCode=1
