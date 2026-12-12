import {Section} from '../Layout'
import {SiteHeader,SiteFooter} from '../site/SiteChrome'
import type {NativeRouteProps} from './registry'
import {uiStringsFor} from '@/lib/ui-strings'
import {rich} from './Copy'
export default function CookiesPage({config,route,content:c}:NativeRouteProps){
 const t=uiStringsFor(config.language)
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inner policy cookies">
 <div className="ss-lines intro"><h1>{c.h1}</h1><p>{rich(c.heroText)}</p><a href="/">{t.calculateLink}</a></div>
 {c.sections.map((s,i)=><Section key={s.id} id={s.id} title={s.title} band={i===0}>{s.body.split('\n').filter(Boolean).map((p,n)=><p key={n}>{rich(p)}</p>)}</Section>)}
 </main><SiteFooter config={config}/></>
}
