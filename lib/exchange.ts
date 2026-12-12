// Keep decimal input exact through both fee bases. Round only the final receipt of a leg.
const zero = BigInt(0), one = BigInt(1)
const scale = (places: number) => BigInt('1'+'0'.repeat(places))
export class Ratio {
  n: bigint
  d: bigint
  constructor(n: bigint,d=one){
    if (!d) throw new RangeError('zero divisor')
    this.n=n;this.d=d
  }
  plus(b:Ratio){return new Ratio(this.n*b.d+b.n*this.d,this.d*b.d)}
  minus(b:Ratio){return this.plus(new Ratio(-b.n,b.d))}
  times(b:Ratio){return new Ratio(this.n*b.n,this.d*b.d)}
  over(b:Ratio){return new Ratio(this.n*b.d,this.d*b.n)}
  round(places:number){
    const factor=scale(places), sign=this.n<zero?-one:one
    return new Ratio(sign*((sign*this.n*factor+this.d/BigInt(2))/this.d),factor)
  }
  text(places=8,trim=true){
    const n=this.round(places).n
    const raw=(n<zero?-n:n).toString().padStart(places+1,'0')
    const digits=places?raw.slice(-places):''
    const fraction=trim?digits.replace(/0+$/,''):digits
    return (n<zero?'-':'')+raw.slice(0,raw.length-places)+(fraction?'.'+fraction:'')
  }
}
export function decimal(input:string){
  const s=input.trim()
  if(!/^(?:\d+\.?\d*|\.\d+)$/.test(s)||s.length>60)return null
  return new Ratio(BigInt(s.replace('.','')),scale(s.split('.')[1]?.length||0))
}
export const hundred=new Ratio(BigInt(100))
export const unit=new Ratio(one)
export const places=(code:string)=>['JPY','KRW','VND','ISK','CLP'].includes(code)?0:['BHD','KWD','JOD','OMR','TND'].includes(code)?3:2
export type Terms={rate:Ratio,divide:boolean, fixedIn:Ratio,percentIn:Ratio,fixedOut:Ratio,percentOut:Ratio,to:string}
export function exchange(pay:Ratio,t:Terms){
  const feeIn=pay.times(t.percentIn).over(hundred).plus(t.fixedIn)
  const principal=pay.minus(feeIn)
  const gross=t.divide?principal.over(t.rate):principal.times(t.rate)
  const feeOut=gross.times(t.percentOut).over(hundred).plus(t.fixedOut)
  const exact=gross.minus(feeOut)
  const receipt=exact.round(places(t.to))
  return {pay,feeIn,principal,gross,feeOut,exact,receipt}
}
export function breakEven(start:Ratio,principal:Ratio,t:Terms){
  const retained=unit.minus(t.percentOut.over(hundred))
  if(retained.n<=zero||principal.n<=zero)return null
  const needed=start.plus(t.fixedOut).over(retained)
  return t.divide?principal.over(needed):needed.over(principal)
}
