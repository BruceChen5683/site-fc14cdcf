'use client'
import {Header, Footer} from '../Layout'
import {usePathname} from 'next/navigation'
import type {NativeRouteProps} from '../native/registry'
import {uiStringsFor} from '@/lib/ui-strings'
type Props=Pick<NativeRouteProps,'config'> & {route?:NativeRouteProps['route'];currentPath?:string}
export function SiteHeader({config,currentPath}:Props){
 const t=uiStringsFor('zh-CN')
 const pathname=usePathname()
 const active=currentPath||pathname
 const links=config.nav.map(l=><a href={l.href} key={l.href} aria-current={l.href===active?'page':undefined}>{l.label}</a>)
 return <><a className="skip" href="#main">{t.skip}</a><Header brand={<a className="brand" href="/">{config.brandLogo&&<img width="38" height="38" alt="" src={config.brandLogo}/>}{t.brand}</a>} links={links} menuLabel={t.menu}/></>
}
export function SiteFooter({config}:Pick<Props,'config'>){return <Footer smallprint={config.footerNote}>{config.footerGroups?.map(g=><div key={g.title}><b>{g.title}</b>{g.links.map(l=><a key={l.href} href={l.href}>{l.label}</a>)}</div>)}</Footer>}
