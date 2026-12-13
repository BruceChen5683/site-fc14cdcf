import {Section} from '../Layout'
import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import type {NativeRouteProps} from './registry'
import {uiStringsFor} from '@/lib/ui-strings'
import {rich} from './Copy'
import ContactForm from './ContactForm'
export default function ContactPage({config,route,content:c}:NativeRouteProps){
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inner support">
 <div className="ss-lines intro"><h1>{c.h1}</h1><p>{rich(c.heroText)}</p></div>
 {c.sections.map(s=><Section key={s.id} id={s.id} title={s.title} aside={s.items?<ContactForm t={uiStringsFor(config.language)}/>:undefined}><p>{rich(s.body)}</p>{s.items&&<ul className="ss-flow">{s.items.map(i=><li key={i.title}><strong>{i.title}</strong><p>{rich(i.body)}</p></li>)}</ul>}</Section>)}
 </main><SiteFooter config={config}/></>
}
