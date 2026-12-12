// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.
//
// The site's to write and extend: the starter ships it empty.

/** Every string the site's code uses, in the primary language. */
const primary = {
  enterMessage:'请填写留言内容。',sendingMessage:'正在发送留言',sentMessage:'留言已保存。如需跟进，我们会通过你留下的邮箱联系。',slowMessage:'发送过于频繁，请稍后再试。',failedMessage:'未能确认留言已保存，请检查邮箱格式和网络后重试。',replyEmail:'回复邮箱',messageBody:'留言（最多 3000 字）',sendMessage:'发送留言',
  login:'登录',waiting:'尚未开放登录',logout:'退出登录',manage:'管理订阅',upgrade:'团队定价',account:'账户',faq:'常见问题',monthly:'月付',annual:'年付',planned:'暂未开放',ask:'联系我们',calculateLink:'免费闭环换汇测算',
  skip:'跳到正文',menu:'菜单',brand:'各国之间的汇率差套利机会',title:'闭环换汇测算',amount:'起始金额',currency:'起始币种',target:'到账币种',rate:'汇率',leg:'第{n}段',numbers:'一二三四五六',add:'增加一段',remove:'删除末段',more:'费用与报价条件',ready:'计算闭环账单',need:'请填写金额和汇率',fix:'请核对输入',working:'正在核对第 {i} 段，共 {n} 段',old:'上次账单，尚未更新',book:'闭环账单',net:'原币净差',percent:'净差率',back:'换回',detail:'逐段到账明细',copy:'复制账单',share:'复制不含报价的链接',copied:'已复制',failed:'请手动复制下方内容',zero:'未填的费用按零估算。',time:'报价时效与到账条件未核验。',balance:'末段盈亏平衡汇率',verify:'回代到账',received:'实收',gross:'换算后',pay:'支付',feeIn:'支付侧费用',feeOut:'到账侧费用',fixedIn:'支付固定费',fixedOut:'到账固定费',percentIn:'支付比例费（%）',percentOut:'到账比例费（%）',min:'最低支付额',max:'最高支付额',channel:'报价渠道',stamp:'报价时间',until:'有效至',method:'支付方式',duration:'到账时长',promo:'仅限首笔优惠',condition:'优惠条件',regular:'常规汇率',normal:'按常规价净差',unknown:'首笔优惠缺常规价，不能视为可重复。',promoWarn:'含首笔优惠，请核对适用条件。',format:'请填不超过 60 个字符的非负十进制数。',positive:'请填大于零的十进制数。',same:'请改选不同的到账币种。',depleted:'费用或舍入后余额不足，请检查本段报价和费用。',range:'当前支付额不在所填额度内。',expired:'报价已过期。',inverse:'报价单位',multiply:'乘',divide:'除',partial:'已算 {n} 段',missing:'缺少汇率：',ecb:'欧洲央行参考价（2026-12-11）及交叉换算',example:'用 2026-12-11 历史参考价重算',reset:'清空重算',date:'核算时间',noBalance:'当前精度下不能打平',
  // toolErrorTooLarge: "This file is over {limit}. Trim it or pick a smaller one.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
