'use server'
import {hashPassword} from '../lib/password'
import {account,database} from '../lib/account'
import {route,names,boxPrice,routes} from '../lib/roles'
import {redirect} from 'next/navigation'
import {revalidatePath} from 'next/cache'

class Problem extends Error{}
function check(ok:unknown,message='This action is unavailable. Refresh and try again.'){
 if(!ok)throw new Problem(message)
}
export async function manage(form:FormData){
 const me=await account()
 const field=(n:string)=>String(form.get(n)??'').trim()
 const id=field('id'),site=field('site'),op=field('op')
 const admin=me.role==='admin', diner=me.role==='diner',owner=me.role==='restaurant_owner'
 const params=new URLSearchParams({tab:field('tab'),site})
 try{
  await database().begin(async sql=>{
   const [actor]=await sql`select role from public.users where id=${me.id} and not disabled for share`
   check(actor?.role===me.role)
   if(op==='profile'){
    check(field('name')&&field('name').length<=70)
    await sql`update public.users set full_name=${field('name')} where id=${me.id}`
    return
   }
   if(op==='addUser'){
    check(admin)
    const email=field('email').toLowerCase(),name=field('name'),role=field('role')
    const password=String(form.get('password')??'')
    check(Object.hasOwn(routes,role)&&name&&name.length<=70,'Choose a role and enter a name.')
    check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)&&email.length<=254,'Enter a valid email.')
    check(password.length>=12&&password.length<=256,'Passwords must be 12 to 256 characters.')
    const hash=await hashPassword(password)
    const [created]=await sql`insert into public.users(email,full_name,role,password_hash)
     values(${email},${name},${role},${hash}) on conflict(email) do nothing returning id`
    check(created,'An account already exists for this email.')
    await sql`delete from public.login_limits where email=${email}`
    return
   }
   if(op==='deleteUser'){
    check(admin&&id!==me.id,'You cannot delete your own account.')
    const [target]=await sql`select email from public.users where id=${id} for update`
    check(target&&target.email===field('confirmEmail').toLowerCase(),'Enter the account email to confirm deletion.')
    const [owned]=await sql`select 1 from public.restaurants where owner_id=${id} limit 1`
    check(!owned,'Transfer all locations to another owner before deleting this account.')
    const [active]=await sql`select 1 from public.reservations where diner_id=${id} and status in ('pending','confirmed') limit 1`
    check(!active,'Resolve this user’s active reservations before deleting their account.')
    await sql`update public.reviews set diner_id=null where diner_id=${id}`
    await sql`update public.reservations set diner_id=null,notes=null where diner_id=${id}`
    await sql`delete from public.login_limits where email=${target.email}`
    await sql`delete from public.users where id=${id}`
    return
   }
   if(op==='user'){
    check(admin&&id!==me.id&&Object.hasOwn(routes,field('role')))
    const [target]=await sql`select role from public.users where id=${id} for update`
    check(target)
    if(target.role!==field('role')){
     const [owned]=await sql`select id from public.restaurants where owner_id=${id}`
     check(!owned,'Transfer this account’s locations before changing its role.')
     await sql`delete from public.restaurant_staff where user_id=${id}`
    }
    await sql`update public.users set role=${field('role')},disabled=${form.has('disabled')} where id=${id}`
    await sql`delete from public.login_sessions where user_id=${id}`
    return
   }
   if(op==='create'){
    check(admin||owner)
    const [r]=await sql`insert into public.restaurants(owner_id,name,neighborhood,cuisine,price_level)
    values(${me.id},${field('name')},${field('area')},'Doughnuts',2) returning id`
    const manager=admin?field('owner'):me.id
    const [u]=await sql`select id from public.users where id=${manager} and role='restaurant_owner' and not disabled for share`
    check(u&&field('name')&&field('area'),'Choose an active owner and enter location details.')
    await sql`update public.restaurants set owner_id=${manager} where id=${r.id}`
    await sql`insert into public.restaurant_hours(restaurant_id,weekday,opens_at,closes_at,capacity)
      select ${r.id},d,'08:00','21:00',20 from generate_series(0,6) d`
    params.set('site',r.id)
    return
   }
   const [r]=await sql`select * from public.restaurants where id=${site} for update`
   check(r)
   const manager=admin||(owner&&r.owner_id===me.id)
   if(!manager&&!diner){
    check(me.role==='staff')
    const [membership]=await sql`select 1 from public.restaurant_staff where user_id=${me.id} and restaurant_id=${site}`
    check(membership)
   }
   if(op==='location'){
    check(manager&&field('name')&&field('area'))
    const managerId=admin?field('owner'):me.id
    const [u]=await sql`select id from public.users where id=${managerId} and role='restaurant_owner' for share`
    check(u)
    await sql`update public.restaurants set owner_id=${managerId},name=${field('name')},neighborhood=${field('area')},is_active=${form.has('active')} where id=${site}`
   }else if(op==='team'||op==='remove'){
    check(manager)
    if(op==='remove')await sql`delete from public.restaurant_staff where restaurant_id=${site} and user_id=${id}`
    else{
     const [staff]=await sql`select id from public.users where email=${field('email').toLowerCase()} and role='staff' and not disabled for share`
     check(staff,'Enter an active staff account email.')
     await sql`insert into public.restaurant_staff values(${site},${staff.id}) on conflict do nothing`
    }
   }else if(op==='hours'){
    check(manager)
    const d=Number(field('day')),cap=Number(field('capacity'))
    check(Number.isInteger(d)&&d>=0&&d<=6&&Number.isInteger(cap)&&cap>0&&cap<=500&&field('from')<field('to'),'Check the opening hours and seat count.')
    await sql`delete from public.restaurant_hours where restaurant_id=${site} and weekday=${d}`
    if(!form.has('closed'))await sql`insert into public.restaurant_hours(restaurant_id,weekday,opens_at,closes_at,capacity) values(${site},${d},${field('from')},${field('to')},${cap})`
   }else if(op==='stock'){
    check(!diner)
    const out=names.map((_,i)=>i).filter(i=>!form.has('flavor'+i))
    await sql`update public.restaurants set sold_out=${'{' + out.join(',') + '}'}::integer[] where id=${site}`
   }else if(op==='favorite'){
    check(diner)
    if(form.has('saved'))await sql`delete from public.saved_restaurants where diner_id=${me.id} and restaurant_id=${site}`
    else await sql`insert into public.saved_restaurants(diner_id,restaurant_id) values(${me.id},${site}) on conflict do nothing`
   }else if(op==='book'||op==='edit'){
    check(diner&&r.is_active)
    const size=Number(field('size')),start=field('start')
    check(Number.isInteger(size)&&size>=1&&size<=20&&/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(start),'Choose a time and party size.')
    const [slot]=await sql`select h.capacity from public.restaurant_hours h where restaurant_id=${site}
     and weekday=extract(dow from ${start}::timestamp)
     and ${start}::timestamp::time>=opens_at and ${start}::timestamp::time<closes_at
     and mod(extract(epoch from (${start}::timestamp::time-opens_at)),slot_minutes*60)=0
     and (${start}::date < (now() at time zone 'America/New_York')::date + 60) and (${start}::timestamp at time zone 'America/New_York')>now()`
    check(slot,'Choose an available future time.')
    const [count]=await sql`select coalesce(sum(party_size),0)::int as seats from public.reservations
     where restaurant_id=${site} and starts_at=(${start}::timestamp at time zone 'America/New_York')
     and status in ('confirmed','pending') and id is distinct from ${op==='edit'?id:null}::uuid`
    check(count.seats+size<=slot.capacity,'That time is full. Choose another slot.')
    const boxes=names.map((_,i)=>Number(field('qty'+i)))
    check(boxes.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=12&&(!n||!r.sold_out.includes(i))),'Check box quantities and availability.')
    const total=boxes.reduce((a,b)=>a+b,0)*boxPrice
    const note=field('notes').slice(0,350)
    if(op==='book'){
     await sql`insert into public.reservations(diner_id,restaurant_id,starts_at,party_size,boxes,total,notes)
      values(${me.id},${site},${start}::timestamp at time zone 'America/New_York',${size},${JSON.stringify(boxes)}::text::jsonb,${total},${note})`
     params.set('booked','1')
    }else{
     const [changed]=await sql`update public.reservations set starts_at=${start}::timestamp at time zone 'America/New_York', party_size=${size},boxes=${JSON.stringify(boxes)}::text::jsonb,total=${total},notes=${note}
      where id=${id} and restaurant_id=${site} and diner_id=${me.id} and starts_at>now() and status='confirmed' and seated_at is null and paid_at is null returning id`
     check(changed)
    }
    params.set('tab','bookings')
   }else if(op==='review'){
    const [review]=await sql`insert into public.reviews(diner_id,restaurant_id,reservation_id,rating,body)
     select diner_id,restaurant_id,id,${Number(field('rating'))},${field('body').slice(0,600)} from public.reservations
     where id=${id} and restaurant_id=${site} and diner_id=${me.id} and status='completed' and ${diner} returning id`
    check(review)
   }else if(op==='moderate'){
    check(admin)
    const [removed]=await sql`delete from public.reviews where reservation_id=${id} and restaurant_id=${site} returning id`
    check(removed)
   }else{
    const [b]=await sql`select *,starts_at>now() as upcoming from public.reservations where id=${id} and restaurant_id=${site} for update`
    check(b&&b.status==='confirmed')
    if(op==='cancel'){
     check(!b.seated_at&&!b.paid_at&&(!diner||(b.diner_id===me.id&&b.upcoming)))
     await sql`update public.reservations set status='cancelled' where id=${id}`
    }else{
     check(!diner)
     if(op==='seat'&&!b.seated_at)await sql`update public.reservations set seated_at=now() where id=${id}`
     else if(op==='paid'&&b.seated_at&&b.total>0&&!b.paid_at)await sql`update public.reservations set paid_at=now() where id=${id}`
     else if(op==='finish'&&b.seated_at&&(!b.total||b.paid_at))await sql`update public.reservations set status='completed' where id=${id}`
     else if(op==='missed'&&!b.seated_at&&!b.upcoming)await sql`update public.reservations set status='no_show' where id=${id}`
     else throw new Problem('This booking has changed. Refresh the queue.')
    }
   }
  })
  params.set('message',op==='addUser'?'User created.':op==='deleteUser'?'User deleted.':'Saved')
 }catch(error){params.set('message',error instanceof Problem?error.message:'Could not save. Check your entry and try again.')}
 revalidatePath('/','layout')
 redirect(route(me.role)+'?'+params)
}
