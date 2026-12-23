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
 <Section id="cny-eur-quotes" title="人民币换欧元再换回，买入价和卖出价怎么填？">
   <p>买入、卖出都从银行的角度看。假设同一时刻，每 100 欧元的银行现汇卖出价为 800 元，现汇买入价为 794.77 元。这不是实时牌价，两段都不另收费。</p>
   <Points ordered items={[
     {title:'人民币买欧元，用银行卖出价',text:'银行卖给你欧元，每欧元要付 800 ÷ 100 = 8 元。用 8000 元能买到 8000 ÷ 8 = 1000 欧元。'},
     {title:'欧元卖回银行，用银行买入价',text:'银行买回欧元，每欧元支付 794.77 ÷ 100 = 7.9477 元。卖回后收到 1000 × 7.9477 = 7947.70 元。'}
   ]}/>
   <p>换回原币差额计算：7947.70 − 8000 = <strong>−52.30 元</strong>。做汇率差套利计算时要看这笔净差。本例即使没有手续费，也会因买卖价差少收 52.30 元。</p>
   <p>用这笔账判断各国之间的汇率差套利机会时，若改去另一家银行卖回这 1,000 欧元，在两段仍免手续费的前提下，对方每 100 欧元的现汇买入价要超过 800 元，才有正净差。</p>
 </Section>
 <Section id="cny-eur-check" title="用这笔牌价回到上方测算">
   <p>从默认三段开始，点一次「删除末段」。起始金额填 8000，币种选 CNY，第一段到账币种选 EUR，第二段自动换回 CNY。</p>
   <p>展开「费用与报价条件」，两段费用都留空。第一段报价单位选「除」，汇率填 8；第二段选「乘」，汇率填 7.9477。点「计算闭环账单」，在「逐段到账明细」核对两笔实收。</p>
   <a href="#calculator">返回上方测算（保留当前输入）</a>
 </Section>
 <div className="ss-stack"><p>{c.heroText}</p></div>
 <nav className="ss-cluster" aria-label="测算指南">
   <a href="#cny-eur-quotes">银行买入价和卖出价怎么填</a>
   <a href="#guide-method">计算方法</a><a href="#guide-example">三段示例</a>
   <a href="#guide-round-trip-quotes">两段报价对比</a><a href="#guide-limits">测算限制</a><a href="#guide-closing">结尾说明</a>
 </nav>
 {c.sections.filter(s=>!isDetail(s)).map(s=><Section key={s.id} title={s.id==='closing'?<span id="closing">{s.title}</span>:s.title} id={"guide-"+s.id}>{guide(s)}</Section>)}
 <Section title={t.faq}>
 <div className="ss-faq">
 {c.sections.filter(isDetail).map(s=><details className="ss-faq-item" key={s.id} id={"guide-"+s.id}>
   <summary id={s.id}>{s.title}</summary>
   <div className="ss-faq-answer">{guide(s)}</div>
 </details>)}
 </div>
 <Faq items={c.faq||[]}/><a className="ss-primary" href="#calculator">{c.ctas?.[0]?.label||t.title}</a></Section></main><SiteFooter config={config}/></>
}
