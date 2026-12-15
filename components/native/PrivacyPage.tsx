import {Section} from '../Layout'
import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import type {NativeRouteProps} from './registry'
import {uiStringsFor} from '@/lib/ui-strings'
import {rich} from './Copy'
export default function PrivacyPage({config,route,content:c}:NativeRouteProps){
 const t=uiStringsFor(config.language)
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inner policy privacy">
 <div className="ss-lines intro"><h1>{c.h1}</h1><p className="ss-feature">{rich(c.heroText)}</p><nav className="index">{c.sections.map(s=><a key={s.id} href={`#${s.id}`}>{s.title}</a>)}</nav></div>
 {c.sections.map((s,i)=><Section key={s.id} id={s.id} title={s.title} band={false}><div className="ss-stack">{s.body.split('\n').filter(Boolean).map((p,n)=><p key={n}>{rich(p)}</p>)}</div></Section>)}
 </main><SiteFooter config={config}/></>
}
