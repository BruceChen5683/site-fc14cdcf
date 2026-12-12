import {stripTypeScriptTypes} from 'node:module'
import {readFileSync} from 'node:fs'
const code=stripTypeScriptTypes(readFileSync('lib/exchange.ts','utf8'))
const {exchange,decimal:d}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
for(const [name,start,last,f,p,expected] of [['loss','100','0.135','0','0','97.20'],['fees','101','0.14','1','1','99.79'],['reciprocal','25000','7.2','0','0','25000.00']]){
 let amount=d(start)
 for(const [i,rate] of ['0.9','8',last].entries()){
 amount=exchange(amount,{to:['EUR','CNY','USD'][i],rate:d(rate),divide:i===2&&name==='reciprocal',fixedIn:d(i===0?f:'0'),percentIn:d('0'),percentOut:d(i===1?p:'0'),fixedOut:d('0')}).receipt
 }
 const value=amount.text(2,false),ok=value===expected
 console.log('MEASURE '+JSON.stringify({name,ok,value:Number(value),unit:'USD',detail:'expected '+expected}))
 if(!ok)process.exitCode=1
}
