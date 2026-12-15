import {HeroTool,Points,Section,Faq} from '../Layout'
import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import type {NativeRouteProps} from './registry'
import {uiStringsFor} from '@/lib/ui-strings'
import {rich,RateTable} from './Copy'
import Loop from './Loop'
export default function HomePage({config,route,content:c}:NativeRouteProps){
 const t=uiStringsFor('zh-CN')
 type Guide = (typeof c.sections)[number]
 const isDetail=(s:Guide)=>['method','example','regular-rate','limits'].includes(s.id)
 const guide=(s:Guide)=><><div className="ss-stack"><p>{rich(s.body)}</p></div>{(s.steps||s.items)&&<Points ordered={!!s.steps} items={(s.steps||s.items||[]).map(o=>({title:o.title,text:rich(o.body)}))}/>}{s.table&&<RateTable data={s.table}/>}</>
 return <><SiteHeader config={config} route={route}/><main id="main"><HeroTool id="calculator" title={c.h1}><Loop t={t}/></HeroTool>
 <div className="ss-container ss-stack"><p>{c.heroText}</p></div>
 <nav className="ss-container ss-cluster" aria-label="测算指南">
   <a href="#guide-method">计算方法</a><a href="#guide-example">三段示例</a>
   <a href="#guide-round-trip-quotes">两段报价对比</a><a href="#guide-limits">测算限制</a><a href="#guide-closing">结尾说明</a>
 </nav>
 {c.sections.filter(s=>!isDetail(s)).map(s=><Section key={s.id} title={s.title} id={"guide-"+s.id}>{guide(s)}</Section>)}
 <Section title={t.faq}>
 <div className="ss-faq">
 {c.sections.filter(isDetail).map(s=><details className="ss-faq-item" key={s.id} id={"guide-"+s.id}>
   <summary>{s.title}</summary>
   <div className="ss-faq-answer">{guide(s)}</div>
 </details>)}
 </div>
 <Faq items={c.faq||[]}/><a className="ss-primary" href="#calculator">{c.ctas?.[0]?.label||t.title}</a></Section></main><SiteFooter config={config}/></>
}
