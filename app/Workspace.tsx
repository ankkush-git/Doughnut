import {redirect} from 'next/navigation'
import {account,database} from '../lib/account'
import {route,routes,Role,names,day} from '../lib/roles'
import {signOut,changePassword} from './actions'
import {manage} from './manage'
import {Visit,Submit,Resume,ClearBag} from './Visit'
import './workspace.css'
export type Query=Record<string,string|undefined>
const titles={admin:'Admin',restaurant_owner:'Restaurant owner',staff:'Staff',diner:'Diner'}
const labels:Record<string,string>={home:'Overview',new:'Book a table',bookings:'Reservations',sites:'Locations',team:'Team',menu:'Menu',hours:'Hours & capacity',users:'Accounts',reviews:'Reviews',profile:'Profile',saved:'Favorites'}
const menus={admin:['users','sites','bookings','team','menu','hours','reviews'],restaurant_owner:['bookings','sites','team','hours','menu','reviews'],staff:['bookings','menu'],diner:['new','bookings','saved','reviews']}
const weekdays=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
export async function Workspace({role,query:q}:{role:Role,query:Query}){
 const me=await account()
 if(me.role!==role)redirect(route(me.role))
 const sql=database(),admin=role==='admin',diner=role==='diner',staff=role==='staff'
 const tabs=['home',...menus[role],'profile']
 const tab=q.tab&&tabs.includes(q.tab)?q.tab:'home'
 const sites=await sql`select r.id,r.name,r.neighborhood,r.owner_id,r.is_active,r.sold_out,
 exists(select 1 from public.saved_restaurants s where s.diner_id=${me.id} and s.restaurant_id=r.id) as saved
 from public.restaurants r where ${admin} or (${role==='restaurant_owner'} and owner_id=${me.id})
 or (${staff} and exists(select 1 from public.restaurant_staff where user_id=${me.id} and restaurant_id=r.id))
 or (${diner} and (is_active or exists(select 1 from public.reservations where restaurant_id=r.id and diner_id=${me.id})))
 order by is_active desc,saved desc,name`
 const site=sites.find(s=>s.id===q.site)||sites[0],sid=site?.id||null
 const link=(t:string,id=sid)=>route(role)+'?tab='+t+(id?'&site='+id:'')
 const users=admin?await sql`select id,email,full_name,role,disabled from public.users order by created_at desc`:[]
 const bookings=await sql`select b.*,r.name,u.email,u.full_name,to_char(b.starts_at at time zone 'America/New_York','YYYY-MM-DD HH24:MI') as start,
 b.starts_at>now() as upcoming,v.rating,v.body from public.reservations b join public.restaurants r on r.id=b.restaurant_id
 left join public.users u on u.id=b.diner_id left join public.reviews v on v.reservation_id=b.id
 where (${diner} and b.diner_id=${me.id}) or (not ${diner} and b.restaurant_id=${sid}::uuid)
 order by (b.status='confirmed') desc, b.starts_at`
 const popular=names.map((name,i)=>({name,units:bookings.reduce((a,b)=>a+(b.paid_at?b.boxes[i]||0:0),0)})).sort((a,b)=>b.units-a.units)
 const active=bookings.filter(b=>b.status==='confirmed')
 const today=day(new Date())
 const sales=bookings.reduce((a,b)=>a+(b.paid_at?b.total:0),0)
 const stats=diner?[[active.length,'Active bookings'],[sites.filter(s=>s.saved).length,'Favorites'],[bookings.filter(b=>b.status==='completed').length,'Visits']]:
 [[active.filter(b=>b.start.startsWith(today)).reduce((n,b)=>n+b.party_size,0),'Guests today'],[active.filter(b=>b.seated_at).length,'Tables seated'],[staff?active.filter(b=>b.total&&!b.paid_at).length:'$'+sales,staff?'Unpaid preorders':'Box sales · all time']]
 const existing=diner&&tab==='bookings'?active.find(b=>b.id===q.edit&&b.restaurant_id===sid&&b.upcoming&&!b.seated_at):null
 const slots=diner&&sid&&(tab==='new'||existing)?await sql<{start:string,seats:number}[]>`
 with days as (select (now() at time zone 'America/New_York')::date + generate_series(0,59) as d),
 times as (select t,h.capacity from days join public.restaurant_hours h on h.weekday=extract(dow from d)
 cross join lateral generate_series(d+h.opens_at,d+h.closes_at-interval '1 second',make_interval(mins=>h.slot_minutes::int)) t
 where h.restaurant_id=${sid} and t>now() at time zone 'America/New_York')
 select to_char(t,'YYYY-MM-DD HH24:MI') as start,capacity-coalesce(sum(b.party_size),0)::int as seats from times
 left join public.reservations b on b.restaurant_id=${sid} and b.starts_at=(t at time zone 'America/New_York') and b.status in ('confirmed','pending') and b.id is distinct from ${existing?.id||null}::uuid
 group by t,capacity order by t`:[]
 const hours=tab==='hours'&&sid?await sql`select * from public.restaurant_hours where restaurant_id=${sid}`:[]
 const team=tab==='team'&&sid?await sql`select u.id,u.email,u.full_name from public.users u join public.restaurant_staff s on s.user_id=u.id where s.restaurant_id=${sid} and role='staff'`:[]
 function fields(op:string,id='',location=sid){
  return <><input type="hidden" name="op" value={op}/><input type="hidden" name="tab" value={tab}/><input type="hidden" name="site" value={location||''}/><input type="hidden" name="id" value={id}/></>
 }
 function action(op:string,id:string,title:string,location=sid){
  return <form action={manage}>{fields(op,id,location)}<Submit>{title}</Submit></form>
 }
 function locationForm(r?:typeof sites[number]){
  return <form className="panel line" action={manage}>{fields(r?'location':'create','',r?.id)}
   <label>Location<input required name="name" defaultValue={r?.name} maxLength={80}/></label>
   <label>Neighborhood<input required name="area" defaultValue={r?.neighborhood} maxLength={60}/></label>
   {admin&&<label>Owner<select required name="owner" defaultValue={r?.owner_id}>{users.filter(u=>u.role==='restaurant_owner'&&!u.disabled).map(u=><option key={u.id} value={u.id}>{u.email}</option>)}</select></label>}
   {r&&<label className="check"><input type="checkbox" name="active" defaultChecked={r.is_active}/>Accept bookings</label>}
   <Submit>{r?'Save location':'Add location'}</Submit></form>
 }
 const scoped=!['users','profile','sites','saved'].includes(tab)&&(!diner||tab==='new')
 const list=tab==='home'?active.slice(0,5):tab==='reviews'?bookings.filter(b=>b.rating):bookings.filter(b=>(!q.date||b.start.startsWith(q.date))&&(!q.status||q.status===b.status)&&(!q.search||[b.email,b.full_name,b.name,b.id].join(' ').toLowerCase().includes(q.search.toLowerCase())))
 return <main className={'desk '+role}>
 {diner&&!q.tab&&<Resume locations={sites.filter(r=>r.is_active).map(r=>({id:r.id,area:r.neighborhood}))}/>}{q.booked==='1'&&<ClearBag/>}
 <header><a href="/" className="brand">GLAZIER</a><a href="/#menu">Our menu</a><form action={signOut}><button>Sign out</button></form></header>
 <div className="deskBody">
 <nav>{tabs.map(t=><a aria-current={t===tab?'page':undefined} href={link(t)} key={t}>{labels[t]}</a>)}</nav>
 <div className="deskContent">
 <div className="deskHero"><div><small>{titles[role]} / GLAZIER</small><h1>{tab==='home'?(diner?'My visits':staff?'Today’s service':admin?'Admin desk':'My bakery'):labels[tab]}</h1>
 <span>{me.full_name||me.email}</span></div><img src={'/glaze/d'+({admin:3,staff:2,diner:0,restaurant_owner:1}[role])+'.png'} alt=""/></div>
 {q.message&&<p className="flash" role="status">{q.booked?'Reservation confirmed.':q.message}</p>}
 {scoped&&<div className="line">{sites.map(r=><a className={sid===r.id?'pill':'quiet'} href={link(tab,r.id)} key={r.id}>{r.name}{!r.is_active?' · Closed':''}</a>)}{!site&&<p>{staff?'Ask your owner to assign a location.':diner?'No locations are accepting bookings.':'Add a location to start.'}</p>}</div>}
 {tab==='home'&&<>
 <div className="metrics">{stats.map(([v,label])=><div key={label}><b>{v}</b>{label}</div>)}</div>
 <div className="line">{diner?<a className="pill" href={link('new')}>Book a table</a>:admin?<a className="pill" href={link('users')}>{users.length} accounts · Manage</a>:null}<a className="quiet" href={link('bookings')}>All reservations →</a></div>
 {!diner&&!staff&&site&&<details className="panel"><summary>Sales by flavor · paid half-dozens</summary>{popular.map(p=><p key={p.name}>{p.name} · {p.units} boxes · ${p.units*24}</p>)}</details>}
 <h2>Active reservations</h2></>}
 {tab==='profile'&&<><form className="panel" action={manage}>{fields('profile')}<p>{me.email} · {titles[role]}</p><label>Display name<input name="name" maxLength={70} required defaultValue={me.full_name||''}/></label><Submit>Save profile</Submit></form>
 <form className="panel" action={changePassword}><h2>Change password</h2><label>Current password<input name="current" type="password" autoComplete="current-password" required maxLength={256}/></label>
 <label>New password · at least 12 characters<input name="password" type="password" minLength={12} maxLength={256} autoComplete="new-password" required/></label><p>This signs you out on all devices.</p><Submit>Update password</Submit></form></>}
 {tab==='sites'&&<>{sites.map(r=><div key={r.id}>{locationForm(r)}</div>)}<h2>New location</h2><p>Opens daily from 08:00 to 21:00 with 20 seats per half hour. Adjust these under Hours & capacity.</p>{locationForm()}</>}
 {admin&&tab==='users'&&<>
 <details className="panel accountAdd">
  <summary>Add user</summary>
  <form className="line" action={manage}>
   {fields('addUser')}
   <label>Full name<input name="name" required maxLength={70} autoComplete="off"/></label>
   <label>Email<input name="email" type="email" required maxLength={254} autoComplete="off"/></label>
   <label>Role<select name="role" defaultValue="diner">{Object.keys(routes).map(r=><option value={r} key={r}>{titles[r as Role]}</option>)}</select></label>
   <label>Password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={256} required placeholder="12+ characters"/></label>
   <Submit>Create user</Submit>
  </form>
 </details>
 {users.map(u=><article className="panel" key={u.id}>
 <form className="line" action={manage}>{fields('user',u.id)}<strong>{u.full_name&&<>{u.full_name}<br/></>}{u.email}</strong>
 {u.id===me.id?'Your account':<><label>Role<select name="role" defaultValue={u.role}>{Object.keys(routes).map(r=><option value={r} key={r}>{titles[r as Role]}</option>)}</select></label>
 <label className="check"><input type="checkbox" defaultChecked={u.disabled} name="disabled"/>Suspend</label><Submit>Save & sign out user</Submit></>}</form>
 {u.id!==me.id&&<details className="accountDelete">
  <summary>Delete user</summary>
  <p>This permanently deletes the account and signs the user out. Past visits, sales and reviews stay on file without the account link. Reservation notes are removed.</p>
  <form className="line" action={manage}>
   {fields('deleteUser',u.id)}
   <label>Type {u.email} to confirm<input type="email" name="confirmEmail" required autoComplete="off"/></label>
   <Submit>Delete permanently</Submit>
  </form>
 </details>}
 </article>)}
 </>}
 {tab==='team'&&site&&<><form className="panel line" action={manage}>{fields('team')}<label>Staff email<input type="email" name="email" required/></label><Submit>Assign staff</Submit></form>{team.map(u=><div className="panel line" key={u.id}>{u.email}{action('remove',u.id,'Remove assignment')}</div>)}</>}
 {tab==='hours'&&site&&weekdays.map((name,i)=>{
  const h=hours.find(a=>a.weekday===i)
  return <form action={manage} key={i} className="panel line">{fields('hours')}<input type="hidden" name="day" value={i}/><strong>{name}</strong>
  <label>Opens<input name="from" type="time" required defaultValue={h?.opens_at?.slice(0,5)||'08:00'}/></label>
  <label>Closes<input name="to" type="time" required defaultValue={h?.closes_at?.slice(0,5)||'21:00'}/></label>
  <label>Seats / 30 min<input name="capacity" type="number" min={1} max={500} required defaultValue={h?.capacity||20}/></label>
  <label className="check"><input type="checkbox" name="closed" defaultChecked={!h}/>Closed</label><Submit>Save</Submit></form>})}
 {tab==='menu'&&site&&<form className="panel" action={manage}>{fields('stock')}<h2>Available for preorder</h2>{names.map((n,i)=><label className="product" key={n}><img src={'/glaze/d'+i+'.png'} alt=""/>{n}<input type="checkbox" name={'flavor'+i} defaultChecked={!site.sold_out.includes(i)}/></label>)}<Submit>Save availability</Submit></form>}
 {tab==='saved'&&sites.map(r=><div key={r.id} className="panel line"><strong>{r.name}</strong>{r.neighborhood}<form action={manage}>{fields('favorite','',r.id)}{r.saved&&<input type="hidden" name="saved"/>}<Submit>{r.saved?'♥ Remove favorite':'♡ Add favorite'}</Submit></form>{r.is_active&&<a href={link('new',r.id)}>Book →</a>}</div>)}
 {(tab==='new'||existing)&&site&&<div className="panel">{site.is_active?<Visit site={sid} slots={slots} area={site.neighborhood} sold={site.sold_out} existing={existing?{id:existing.id,start:existing.start,notes:existing.notes,party_size:existing.party_size,boxes:existing.boxes}:undefined}/>:<p>Closed for reservations.</p>}</div>}
 {tab==='bookings'&&<form className="line filters"><input type="hidden" name="tab" value="bookings"/><input type="hidden" name="site" value={sid||''}/><label>Find<input name="search" defaultValue={q.search} placeholder="Search reservations"/></label><label>Date<input type="date" name="date" defaultValue={q.date}/></label><label>Status<select name="status" defaultValue={q.status||''}><option value="">All</option>{['confirmed','completed','no_show','cancelled'].map(s=><option key={s}>{s}</option>)}</select></label><button>Filter</button><a href={link('bookings')}>Reset</a></form>}
 {['home','bookings','reviews'].includes(tab)&&(!list.length?<p className="panel">{tab==='reviews'?'No reviews yet.':'No matching reservations yet.'}</p>:list.map(b=><article key={b.id} className="panel">
 <small>{b.start} ET · {b.party_size} guests · {b.status==='confirmed'&&b.seated_at?'Seated':b.status.replace('_',' ')}</small>
 <h3>{diner?b.name:b.full_name||b.email||'Deleted user'}</h3>
 {!diner&&b.full_name&&<p>{b.email}</p>}
 {b.notes&&<p>{b.notes}</p>}
 {b.total>0&&<p>{b.boxes.map((n:number,i:number)=>n?n+' × '+names[i]:null).filter(Boolean).join(' · ')} · ${b.total} {b.paid_at?'paid':b.status==='confirmed'?'due at counter':''}</p>}
 <div className="line">
 {b.status==='confirmed'&&!b.seated_at&&(!diner||b.upcoming)&&<>
 {diner?<a className="pill" href={link('bookings',b.restaurant_id)+'&edit='+b.id}>Reschedule or edit</a>:action('seat',b.id,'Seat guests')}
 {action('cancel',b.id,'Cancel booking',b.restaurant_id)}
 {!diner&&!b.upcoming&&action('missed',b.id,'Mark no-show')}</>}
 {!diner&&b.status==='confirmed'&&b.seated_at&&(b.total&&!b.paid_at?action('paid',b.id,'Record counter payment'):action('finish',b.id,'Complete visit'))}
 {b.rating&&<p>{'★'.repeat(b.rating)} {b.body}</p>}
 {admin&&b.rating&&action('moderate',b.id,'Remove review')}
 {diner&&b.status==='completed'&&!b.rating&&<form className="line" action={manage}>{fields('review',b.id,b.restaurant_id)}<label>Stars<select name="rating">{[5,4,3,2,1].map(v=><option key={v}>{v}</option>)}</select></label><label>Review<input name="body" maxLength={600} required/></label><Submit>Post review</Submit></form>}
 </div></article>))}
 </div></div></main>
}
