import {HeroTool,Points,Section,Faq} from '../Layout'
import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import type {NativeRouteProps} from './registry'
import {uiStringsFor} from '@/lib/ui-strings'
import {rich,RateTable} from './Copy'
import Loop from './Loop'
export default function HomePage({config,route,content:c}:NativeRouteProps){
 const t=uiStringsFor('zh-CN')
 return <><SiteHeader config={config} route={route}/><main id="main"><HeroTool id="calculator" title={c.h1} intro={c.heroText}><Loop t={t}/></HeroTool>
 {c.sections.map(s=><Section key={s.id} title={s.title} id={["method","example","limits","closing"].includes(s.id)?s.id:"guide-"+s.id}><p>{rich(s.body)}</p>{(s.steps||s.items)&&<Points ordered={!!s.steps} items={(s.steps||s.items||[]).map(o=>({...o,body:rich(o.body)}))}/>}{s.table&&<RateTable data={s.table}/>}</Section>)}
 <Section title={t.faq}><Faq items={c.faq||[]}/><a className="ss-primary" href="#calculator">{c.ctas?.[0]?.label||t.title}</a></Section></main><SiteFooter config={config}/></>
}
