'use client'
import {useEffect,useState} from 'react'

export default function RecentResults(){
 const [count,setCount]=useState(0)
 useEffect(()=>{
  const controller=new AbortController()
  fetch('/api/_site/results',{signal:controller.signal})
   .then(response=>response.ok?response.json():null)
   .then(data=>{if(Number.isSafeInteger(data?.results)&&data.results>0)setCount(data.results)})
   .catch(()=>{})
  return ()=>controller.abort()
 },[])
 return count>0?<p>近 7 天，本站共生成 {count.toLocaleString('zh-CN')} 份闭环测算结果（不含示例）。</p>:null
}
