import RecentResults from './RecentResults'
import {Plans,PlanCard,Section,Faq,Points} from '../Layout'
import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import type {NativeRouteProps} from './registry'
import {uiStringsFor} from '@/lib/ui-strings'
import {rich,RateTable} from './Copy'
function parseOffer(body:string){
 const [offer,...features]=body.split('。').filter(Boolean)
 const price=offer.match(/^\$[\d.]+/)?.[0]||''
 const [period,...terms]=offer.slice(price.length).split('，')
 return {price,period,terms:terms.join('，'),features}
}

function billingText(month:string,year:string){
 if(month===year) return month
 return <>{month&&<span data-rate="month">{month}</span>}{year&&<span data-rate="year">{year}</span>}</>
}

export default function PricingPage({config,route,content:c}:NativeRouteProps){
 const t=uiStringsFor(config.language)
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inner pricing">
 <div className="ss-lines intro"><h1>{c.h1}</h1><p className="ss-feature ss-head">{rich(c.heroText)}</p></div>
 {c.sections.map(s=><Section key={s.id} id={s.id} title={s.title}><div className="ss-head"><p>{rich(s.body)}</p>
 {s.id==='plans'&&<><RecentResults/><p>订阅即将推出。可随时取消续费，权益保留至当期结束。扣款后 14 天内未使用当期额度，可申请全额退款。<a href="/refund/">查看退款政策</a></p></>}
 </div>
 {s.items && (s.id==='plans'?<Plans periods={{month:t.monthly,year:t.annual}}>{s.items.map((item,i,items)=>{
 if(i && items[i-1].title===item.title) return null
 const month=parseOffer(item.body)
 const next=items[i+1]
 const year=next?.title===item.title ? parseOffer(next.body) : month
 return <PlanCard key={item.title} name={item.title} featured={!i}
   price={billingText(month.price,year.price)} period={billingText(month.period,year.period)}
   terms={billingText(month.terms,year.terms)} features={month.features} action={i?<strong>{t.planned}</strong>:c.ctas?.map(a=><a key={a.href} className="ss-primary" href={a.href}>{a.label}</a>)}/>
 })}</Plans>:<Points items={s.items.map(i=>({...i,body:rich(i.body)}))}/>)}
 {s.table&&<RateTable data={s.table}/>}</Section>)}
 <Section title={t.faq}><div className="ss-head"><Faq items={c.faq||[]}/></div></Section></main><SiteFooter config={config}/></>
}
