'use client'
import {useRef,useState} from 'react'
import type {UiStrings} from '@/lib/ui-strings'
import {PrimaryAction} from '../Layout'
export default function ContactForm({t}:{t:UiStrings}){
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false)
 const key=useRef('')
 return <form data-shipsite-contact className="letter" onInput={()=>{key.current='';setStatus('')}} onSubmit={async e=>{
  e.preventDefault()
  if(busy)return
  const form=e.currentTarget,data=new FormData(form)
  const message=String(data.get('message')).trim()
  if(!message){setStatus(t.enterMessage);form.querySelector('textarea')?.focus();return}
  setBusy(true);setStatus(t.sendingMessage)
  try{
   key.current ||= crypto.randomUUID()
   const res=await fetch('/api/_site/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:data.get('email'),message,idempotency_key:key.current})})
   if(res.ok&&(await res.json()).ok){form.reset();key.current='';setStatus(t.sentMessage)}
   else setStatus(res.status===429?t.slowMessage:t.failedMessage)
  }catch{setStatus(t.failedMessage)}finally{setBusy(false)}
 }}>
 <label>{t.replyEmail}<input required type="email" maxLength={254} autoComplete="email" name="email" readOnly={busy}/></label>
 <label>{t.messageBody}<textarea required name="message" rows={6} maxLength={3000} readOnly={busy}/></label>
 <PrimaryAction type="submit" aria-busy={busy} disabled={busy}>{busy?t.sendingMessage:t.sendMessage}</PrimaryAction>
 <p data-shipsite-status role="status" aria-live="polite">{status}</p>
 </form>
}
