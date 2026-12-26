'use client'
import {useState,useEffect,useRef,type CSSProperties} from 'react'
import {ArrowLeft,ArrowRight,ShoppingBag,X} from 'lucide-react'
import {createPortal} from 'react-dom'
import {wave,shower} from './motion'
export const flavors=[
 ['Strawberry Milk','STRAW BERRY','#f8cedd','#421729','Strawberry-milk glaze poured warm, crushed freeze-dried berries and a thread of white chocolate.','Glaze Crumble Drizzle','12181812'],
 ['Brown Butter Maple','MAPLE','#efb373','#46200d','Butter browned until it smells like hazelnuts, folded into maple glaze with toasted pecans.','Maple Pecan Salt','33723273'],
 ['Yuzu Meringue','YUZU','#fff18a','#493507','Sharp yuzu curd, a cloud of whipped vanilla and bright curls of candied citrus.','Citrus Cream Zest','68622686'],
 ['Bramble','BRAMBLE','#804598','#fff1fe','Blackberries cooked down to a violet gloss, with edible violets and half a berry on top.','Berry Violet Half-berry','45458544'],
 ['Black Sesame','SESAME','#555459','#fff3df','Toasted black sesame ground into the glaze, two kinds of seeds and one fleck of gold.','Sesame Seeds Gold','74757237']
]
const points=[[14,21,5],[27,27,5],[52,15,4],[78,33,7],[88,22,4],[97,40,11],[2,45,10],[72,64,6]]
function donut(i:number){return '/glaze/d'+i+'.png'}
// First visible wave frames in the 30 fps clip. The last cue repeats the first.
const cueFrames=[44,453,658,877,978,1050]
const clipMs=(frames:number)=>frames*1000/30
const periods=[2,3,4,5,1].map(k=>clipMs(cueFrames[k]-cueFrames[k-1]))
const waveDuration=1200
export default function Glaze({bag,open,show,add}:{bag:number[],open:boolean,show:(value:boolean)=>void,add:(index:number,amount:number)=>void}){
 const [i,set]=useState(3),[sound,mute]=useState(false)
 const [name,word,bg,ink,desc,tags,items]=flavors[i]
 const surface=useRef<HTMLDivElement>(null),audio=useRef<AudioContext|null>(null)
 const total=bag.reduce((a,b)=>a+b,0)
 function tone(f:number){
  if(!sound)return
  const a=audio.current??=new AudioContext(),o=a.createOscillator(),g=a.createGain()
  o.frequency.value=f;g.gain.value=.08;g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.18)
  o.connect(g).connect(a.destination);o.start();o.stop(a.currentTime+.2)
 }
 const curtain=useRef<HTMLCanvasElement>(null),rain=useRef<HTMLCanvasElement>(null)
 const stream=useRef<ReturnType<typeof shower>|null>(null)
 const active=useRef<null|(()=>void)>(null)
 const [pouring,pour]=useState(false)
 const [revealed,reveal]=useState(false)
 const [pending,select]=useState<number|null>(null)
 useEffect(()=>{
  for(const file of [...flavors.map((_,j)=>donut(j)),...Array.from({length:8},(_,j)=>'/glaze/t'+(j+1)+'.png')]){
   const img=new Image();img.src=file
  }
 },[])
 useEffect(()=>{
  const engine=shower(rain.current!,surface.current!,i)
  stream.current=engine
  return ()=>{engine.dispose();stream.current=null}
 },[i])
 useEffect(()=>{
  if(pouring||open)return
  const engine=stream.current!
  const node=surface.current!
  const observer=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting)engine.start()
   else engine.stop()
  })
  observer.observe(node)
  return ()=>{observer.disconnect();engine.stop()}
 },[i,pouring,open])
 useEffect(()=>()=>{active.current?.()},[])
 const advance=useRef<()=>void>(()=>{})
 const due=useRef(0)
 const first=useRef(true)
 useEffect(()=>{
  advance.current=()=>change(i+1,true)
 })
 useEffect(()=>{
  if(open)return
  const initial=first.current?clipMs(cueFrames[0]):periods[i]
  due.current=performance.now()+initial
  let frame=0,pausedAt=0
  function tick(now:number){
   if(!active.current && now>=due.current)advance.current()
   frame=requestAnimationFrame(tick)
  }
  function visibility(){
   if(document.hidden)pausedAt=performance.now()
   else if(pausedAt){due.current+=performance.now()-pausedAt;pausedAt=0}
  }
  document.addEventListener('visibilitychange',visibility)
  frame=requestAnimationFrame(tick)
  return ()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility)}
 },[open])
 function change(n:number,automatic=false){
  const next=(n+5)%5
  if(active.current)return
  first.current=false
  const now=performance.now()
  due.current=(automatic&&now-due.current<80?due.current:now)+periods[next]
  if(next===i)return
  if(!automatic||audio.current)tone(380)
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){set(next);return}
  stream.current?.stop()
  select(next);pour(true)
  active.current=wave(curtain.current!,flavors[next][2],waveDuration,()=>{reveal(true);set(next)},()=>{active.current=null;pour(false);select(null)})
 }
 useEffect(()=>{
  function key(e:KeyboardEvent){
   if(e.key==='Escape')show(false)
   if(window.scrollY<200&&!open&&['ArrowLeft','ArrowRight'].includes(e.key))change(i+(e.key==='ArrowLeft'?-1:1))
  }
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
 })

 return <section className={pouring?(pending===i?"glaze pouring":"glaze covering"):"glaze"} style={{'--flavor':bg,'--ink':ink} as CSSProperties}
 onPointerMove={e=>{e.currentTarget.style.setProperty("--yaw",(e.clientX/innerWidth-.5)*6+"deg");e.currentTarget.style.setProperty("--pitch",(.5-e.clientY/innerHeight)*5+"deg");e.currentTarget.style.setProperty('--dx',(e.clientX/innerWidth-.5)*32+'px');e.currentTarget.style.setProperty('--dy',(e.clientY/innerHeight-.5)*23+'px')}}>
 <header><a className="brand" href="#">GLAZIER</a><nav><a href="#menu">Menu</a><a href="#discover">Reservations</a><a href="#about">The dough</a></nav><button onClick={()=>mute(!sound)}>... SOUND {sound?'ON':'OFF'}</button><a href="/dashboard">Account</a><button aria-label="View bag" onClick={()=>show(true)}><ShoppingBag size={18}/> {total}</button></header>
 <div key={i} className={revealed?"scene revealed":"scene"}>
 <div className="bigword" aria-hidden style={{fontSize:['min(19vw,32svh)','min(24vw,40svh)','min(28vw,42svh)','min(17vw,32svh)','min(20vw,34svh)'][i]}}>{word.split(' ').map(w=><div key={w}>{w}</div>)}</div>
 {points.map(([x,y,s],j)=><img alt="" key={j} className="topping" src={'/glaze/t'+items[j]+'.png'} style={{left:x+'%',top:y+'%',width:s+'%',animationDelay:(-j*.73)+'s, var(--reveal,0s)',rotate:j*52+'deg',animationDuration:(3+j*.33)+'s, var(--wash,1.04s)'}}/>)}
 <div className="pastry"><div ref={surface} className="surface" role="button" tabIndex={0} aria-label="Take a bite. Double-click or press Enter." onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();const b=e.currentTarget.getBoundingClientRect();stream.current?.bite(b.left+.2*b.width,b.top+.17*b.height);tone(110)}}}
 onDoubleClick={e=>{stream.current?.bite(e.clientX,e.clientY);tone(110)}}>
 <img draggable={false} src={donut(i)} alt={name}/></div></div>
 <div className="flavor"><small>0{i+1} / 05 &mdash; FRESH AT 06:00</small><h1>{name}</h1><p>{desc}</p><div>{tags.split(' ').map(t=><small key={t}>{t}</small>)}</div>
 <div className="buy">$4.50 &middot; $24 the half-dozen <button onClick={()=>add(i,1)}>Add a half-dozen</button></div></div></div>
 <canvas aria-hidden ref={rain} className="rain"/><canvas aria-hidden ref={curtain} className="curtain"/><div className="motto">Dipped once.<br/>Thought about all day.<small>DOUBLE CLICK TO BITE</small></div>
 <div className="picker" id="flavors"><button aria-label="Previous flavor" onClick={()=>change(i-1)}><ArrowLeft/></button>{flavors.map(([f],j)=><button key={f} aria-label={f} aria-pressed={j===(pending??i)} onClick={()=>change(j)}><img src={donut(j)} alt=""/></button>)}<button aria-label="Next flavor" onClick={()=>change(i+1)}><ArrowRight/></button></div>
 {open&&createPortal(<div className="glaze bagLayer" style={{"--flavor":bg,"--ink":ink} as CSSProperties} onClick={e=>{if(e.target===e.currentTarget)show(false)}}><aside role="dialog" aria-label="Your box"><button aria-label="Close bag" onClick={()=>show(false)}><X/></button><h2>Your box</h2><small>QUANTITIES IN HALF-DOZENS</small>{!total&&<p>Your bag is empty.</p>}{bag.map((b,j)=>b>0&&<p key={j}>{flavors[j][0]} &times; {b} <button onClick={()=>add(j,-1)}>Remove</button></p>)}<p>Subtotal ${total*24}</p><a href="/diner?tab=new" onClick={()=>show(false)}>Reserve &amp; preorder &rarr;</a></aside></div>,document.body)}
 </section>
}
