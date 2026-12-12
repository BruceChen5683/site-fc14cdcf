import {Plans,PlanCard,Section,Faq,Points} from '../Layout'
import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import type {NativeRouteProps} from './registry'
import {uiStringsFor} from '@/lib/ui-strings'
import {rich,RateTable} from './Copy'
export default function PricingPage({config,route,content:c}:NativeRouteProps){
 const t=uiStringsFor(config.language)
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inner pricing">
 <div className="ss-lines intro"><h1>{c.h1}</h1><p>{rich(c.heroText)}</p></div>
 {c.sections.map(s=><Section key={s.id} id={s.id} title={s.title}><p>{rich(s.body)}</p>
 {s.items && (s.id==='plans'?<Plans periods={{month:t.monthly,year:t.annual}}>{s.items.map((item,i)=>{
 const [offer,...rest]=item.body.split('。').filter(Boolean)
 const price=offer.match(/^\$[\d.]+/)?.[0]||''
 const [period,...terms]=offer.slice(price.length).split('，')
 return <PlanCard key={i} name={item.title} price={price} period={period} featured={!i} terms={terms.join('，')} billing={!i?undefined:i%2?'month':'year'} features={rest} action={i?<strong>{t.planned}</strong>:c.ctas?.map(a=><a key={a.href} className="ss-primary" href={a.href}>{a.label}</a>)}/>
 })}</Plans>:<Points items={s.items.map(i=>({...i,body:rich(i.body)}))}/>)}
 {s.table&&<RateTable data={s.table}/>}</Section>)}
 <Section title={t.faq}><Faq items={c.faq||[]}/></Section></main><SiteFooter config={config}/></>
}
