'use client';
import Glaze,{flavors} from './Glaze';
import SignInForm from './SignInForm';
import { useEffect,useState } from 'react';
import { ArrowRight, CalendarDays, Clock3, MapPin, Minus, Plus, Users, ShoppingBag } from 'lucide-react';

export default function Home(){
 const [party,setParty]=useState(2), [date,setDate]=useState(''), [area,setArea]=useState('Brooklyn'), [time,setTime]=useState('7:00 PM');
 const [bag,pack]=useState<number[]>(()=>flavors.map(()=>0))
 const [open,show]=useState(false)
 useEffect(()=>{
   if(new URLSearchParams(location.search).has('signin')){
    document.getElementById('signin')?.scrollIntoView({behavior:'instant'})
    document.querySelector<HTMLInputElement>('#signin input[name=email]')?.focus({preventScroll:true})
   }
   setDate(new Date(Date.now()+86400000).toISOString().slice(0,10))
   const saved=sessionStorage.getItem('glazierBag')
   if(saved)pack(JSON.parse(saved))
 },[])
 function add(index:number,amount:number){
   const next=bag.map((count,j)=>j===index?Math.min(12,Math.max(0,count+amount)):count)
   pack(next)
   sessionStorage.setItem('glazierBag',JSON.stringify(next))
   show(true)
 }
 function reserve(){
   const hour=Number(time.split(':')[0])+12
   sessionStorage.setItem('glazierVisit',JSON.stringify({date,area,party,start:date+' '+hour+':'+time.slice(2,4)}))
   location.assign('/diner')
 }
 return <main id="top"><Glaze bag={bag} open={open} show={show} add={add}/>
 <section className="booking" id="discover"><div className="bookingTop"><div><div className="eyebrow dark"><span>&#10035;</span> GLAZIER &nbsp; / &nbsp; RESERVATIONS</div><h2>Find a table<span className="period">.</span></h2><p>Pick a neighborhood, a time and your favorite people.</p></div><img className="bookingFruit" src="/glaze/t1.png" alt=""/></div><div className="searchbar"><label><MapPin size={19}/><span>WHERE</span><select value={area} onChange={e=>setArea(e.target.value)}><option>Brooklyn</option><option>All New York</option></select></label><label><CalendarDays size={19}/><span>WHEN</span><input aria-label="Date" type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label><Clock3 size={19}/><span>TIME</span><select value={time} onChange={e=>setTime(e.target.value)}><option>7:00 PM</option><option>6:00 PM</option><option>6:30 PM</option><option>7:30 PM</option><option>8:00 PM</option><option>8:30 PM</option></select></label><label className="party"><Users size={19}/><span>WHO</span><div className="stepper"><button onClick={()=>setParty(Math.max(1,party-1))}><Minus size={14}/></button><b>{party} guests</b><button onClick={()=>setParty(Math.min(12,party+1))}><Plus size={14}/></button></div></label><button className="searchbtn" onClick={reserve} disabled={!date}>Continue <ArrowRight size={17}/></button></div>
 </section>
 <section id="menu" className="donutMenu">
  <div className="menuHeading"><div><span className="eyebrow">GLAZIER &nbsp; / &nbsp; FIVE FLAVORS</span><h2>Our menu</h2></div>
   <button onClick={()=>show(true)}><ShoppingBag size={18}/> Bag ({bag.reduce((a,b)=>a+b,0)})</button>
  </div>
  <div className="menuItems">{flavors.map(([name,,background,color,description],index)=>
   <article key={name} style={{background,color}}>
    <img src={'/glaze/d'+index+'.png'} alt={name+' doughnut'}/>
    <div><h3>{name}</h3><p>{description}</p></div>
    <div className="menuPrice"><span>$4.50 each</span><button style={{background:color,color:background}} aria-label={'Add a half-dozen '+name+' for $24'} onClick={()=>add(index,1)}><Plus size={16}/> Half-dozen · $24</button></div>
   </article>)}</div>
 </section>
 <section className="manifesto" id="about">
 <div className="batchArt"><span aria-hidden="true">YUZU</span><img src="/glaze/d2.png" alt="Yuzu Meringue doughnut"/><img src="/glaze/t6.png" alt=""/><img src="/glaze/t8.png" alt=""/></div>
 <div className="manifestoText"><span className="eyebrow">GLAZIER &nbsp; / &nbsp; THE DOUGH</span><h2>Soft centers.<br/>Glossy rings.</h2>
 <p>Start with a golden ring of dough. Dip it in a warm glaze, then finish with toasted pecans, tangy berries or a curl of candied citrus.</p>
 <a href="#menu" className="textlink">Explore all five flavors <ArrowRight size={16}/></a></div></section>
 <section className="how" id="how"><span className="eyebrow">GLAZIER &nbsp; / &nbsp; HOW IT WORKS</span><h2>Meet for a treat.</h2>
 <div className="steps">{[['Pick your crew','Choose a neighborhood, a date and a party size.'],['Find your table','Choose your time and sign in to continue.'],['Save room for glaze','Bring your friends and split a half-dozen.']].map(([title,copy],n)=><div key={title}><img src={'/glaze/d'+[0,1,3][n]+'.png'} alt=""/><span>0{n+1} / 03</span><h3>{title}</h3><p>{copy}</p></div>)}</div></section>
 <section className="signinSection" id="signin"><div className="signinBox"><div><span className="eyebrow">&#10035; &nbsp;PICK UP WHERE YOU LEFT OFF</span><h2>Welcome<br/>back.</h2><p>Sign in to your Glazier account. <a href="/dashboard">Open dashboard →</a></p></div><div><SignInForm/></div></div></section>
 <footer><a className="logo" href="#top">Glazier<span>®</span></a><span>Dipped once. Thought about all day.</span><span>© 2026 Glazier · Glazier Doughnuts</span></footer>
 </main>
}


