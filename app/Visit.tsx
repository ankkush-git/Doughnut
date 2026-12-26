'use client'
import {useEffect,useState} from 'react'
import {useFormStatus} from 'react-dom'
import {names,boxPrice} from '../lib/roles'
import {manage} from './manage'

export function Submit({children}:{children:React.ReactNode}){
 const {pending}=useFormStatus()
 return <button disabled={pending}>{pending?'Saving…':children}</button>
}
export function ClearBag(){
 useEffect(()=>{sessionStorage.removeItem('glazierBag');sessionStorage.removeItem('glazierVisit')},[])
 return null
}
export function Resume({locations}:{locations:{id:string,area:string}[]}){
 useEffect(()=>{
  const intent=sessionStorage.getItem('glazierVisit')
  const desired=intent&&JSON.parse(intent).area
  const selected=locations.find(r=>r.area===desired)
  if(intent||JSON.parse(sessionStorage.getItem('glazierBag')||'[]').some(Number))location.replace('/diner?tab=new'+(selected?'&site='+selected.id:''))
 },[])
 return null
}
type Booking={id:string,start:string,party_size:number,boxes:number[],notes:string}
type Slot={start:string,seats:number}
export function Visit({slots,site,sold,existing,area}:{slots:Slot[],site:string,sold:number[],existing?:Booking,area:string}){
 const [date,pick]=useState(existing?.start.slice(0,10)||slots[0]?.start.slice(0,10)||'')
 const [start,choose]=useState(existing?.start||'')
 const [size,party]=useState(existing?.party_size||2)
 const [boxes,pack]=useState(names.map((_,i)=>sold.includes(i)?0:existing?.boxes[i]||0))
 const [request,describe]=useState('')
 useEffect(()=>{
  if(existing)return
  const intent=JSON.parse(sessionStorage.getItem('glazierVisit')||'null')
  if(intent){
   party(intent.party)
   if(slots.some(s=>s.start.startsWith(intent.date))){pick(intent.date);choose(intent.start)}
   describe('Requested: '+intent.area+' · '+intent.start+'. Confirm your location and time below.')
  }
  const bag=JSON.parse(sessionStorage.getItem('glazierBag')||'[]')
  const unavailable=sold.filter(i=>bag[i]).map(i=>names[i])
  if(unavailable.length)describe(prev=>prev+' Sold out here: '+unavailable.join(', ')+'. These boxes were excluded.')
  pack(names.map((_,i)=>sold.includes(i)?0:bag[i]||0))
 },[site])
 const available=slots.filter(s=>s.start.startsWith(date)&&s.seats>=size)
 const total=boxes.reduce((a,b)=>a+b,0)*boxPrice
 return <form action={manage} className="visit">
  <input type="hidden" name="tab" value={existing?'bookings':'new'}/>
  <input type="hidden" name="site" value={site}/><input type="hidden" name="id" value={existing?.id||''}/>
  <input type="hidden" name="op" value={existing?'edit':'book'}/>
  {request&&<p>{request}</p>}
  <h3>{area} · New York time</h3>
  <div className="line">
  <label>Guests<select name="size" value={size} onChange={e=>party(+e.target.value)}>{Array.from({length:20},(_,i)=><option key={i}>{i+1}</option>)}</select></label>
  <label>Date<select value={date} onChange={e=>{pick(e.target.value);choose('')}}>{[...new Set(slots.map(s=>s.start.slice(0,10)))].map(d=><option key={d}>{d}</option>)}</select></label>
  <label>Table time<select required name="start" value={available.some(s=>s.start===start)?start:''} onChange={e=>choose(e.target.value)}>
  <option value="">{available.length?'Choose a time':'No tables available'}</option>
  {available.map(s=><option key={s.start} value={s.start}>{s.start.slice(11)} · {s.seats} seats left</option>)}</select></label></div>
  <label>Special requests<input name="notes" maxLength={350} defaultValue={existing?.notes||''} placeholder="Accessibility, occasions or preferences"/></label>
  {existing&&sold.some(i=>existing.boxes[i])&&<p>Saving removes sold-out flavors from this preorder.</p>}
  <h3>Add a box</h3><p>Optional · $24 per half-dozen · Pay at the counter</p>
  {names.map((n,i)=><label className="product" key={n}><img src={'/glaze/d'+i+'.png'} alt=""/>{n}
   {sold.includes(i)?<strong>Sold out</strong>:<select name={'qty'+i} value={boxes[i]} onChange={e=>pack(boxes.map((b,j)=>i===j?+e.target.value:b))}>{Array.from({length:13},(_,k)=><option key={k} value={k}>{k} × 6</option>)}</select>}</label>)}
  <div className="line"><b>Box total: ${total}</b><Submit>{existing?'Save changes':'Confirm reservation'}</Submit></div>
 </form>
}
