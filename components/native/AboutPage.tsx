import {Section} from '../Layout'
import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import type {NativeRouteProps} from './registry'
import {rich} from './Copy'
export default function AboutPage({config,route,content:c}:NativeRouteProps){
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inner about">
 <div className="ss-lines intro"><h1>{c.h1}</h1><p>{rich(c.heroText)}</p>{c.ctas?.map(a=><a key={a.href} className="ss-primary" href={a.href}>{a.label}</a>)}</div>
 {c.sections.map((s,i)=><Section key={s.id} id={s.id} title={s.title} band={i===0}><p>{rich(s.body)}</p></Section>)}
 </main><SiteFooter config={config}/></>
}
