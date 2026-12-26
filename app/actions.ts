'use server'
import {route} from '../lib/roles'
import { randomBytes,scrypt,timingSafeEqual } from 'node:crypto'
import { account,database,issue,logout } from '../lib/account'
import { redirect } from 'next/navigation'

function derive(password:string,salt:string){
  return new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,64,
    {N:131072,r:8,p:1,maxmem:192*1024*1024},(err,out)=>err?reject(err):resolve(out)))
}
export async function authenticate(previous:string,form:FormData){
  const email=String(form.get('email')??'').trim().toLowerCase()
  const password=String(form.get('password')??'')
  const signup=form.get('mode')==='signup'
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||email.length>254||password.length<12||password.length>256)
    return 'Enter a valid email and a password of 12 to 256 characters.'
  let destination='/diner'
  if(!process.env.DATABASE_URL)return 'Account access awaits database setup.'
  try{
    const sql=database()
    const [attempt]=await sql`insert into public.login_limits(email,started,count) values(${email},now(),1)
      on conflict(email) do update set count=case when login_limits.started<now()-interval '10 minutes' then 1 else login_limits.count+1 end,
      started=case when login_limits.started<now()-interval '10 minutes' then now() else login_limits.started end returning count`
    if(attempt.count>8)return 'Too many attempts. Try again in 10 minutes.'
    let id:string
    if(signup){
      const salt=randomBytes(16).toString('hex')
      const hash=salt+':'+(await derive(password,salt)).toString('hex')
      const [user]=await sql`insert into public.users(email,password_hash) values(${email},${hash}) on conflict do nothing returning id`
      if(!user)return 'Unable to register. Try signing in.'
      id=user.id
    }else{
      const [user]=await sql`select id,password_hash,role,disabled from public.users where email=${email}`
      const [salt,hash]=(user?.password_hash??'dummy:').split(':')
      const result=await derive(password,salt)
      if(!user||user.disabled||!hash||!timingSafeEqual(result,Buffer.from(hash,'hex')))return 'Incorrect email or password.'
      id=user.id
      destination=route(user.role)
    }
    await sql`delete from public.login_limits where email=${email}`
    await issue(id)
  }catch{return 'Account service unavailable. Please try again later.'}
  redirect(destination)
}
export async function signOut(){
  await logout()
  redirect('/?signin=1#signin')
}

export async function changePassword(form:FormData){
 const user=await account()
 const sql=database()
 const current=String(form.get('current')??'')
 const password=String(form.get('password')??'')
 const failure=route(user.role)+'?tab=profile&message='
 if(password.length<12||password.length>256||password===current||current.length>256)
  redirect(failure+'Choose+a+different+password+of+12+to+256+characters.')
 const [record]=await sql`select password_hash from public.users where id=${user.id}`
 const [salt,hash]=record.password_hash.split(':')
 if(!timingSafeEqual(await derive(current,salt),Buffer.from(hash,'hex')))
  redirect(failure+'Current+password+is+incorrect.')
 const nextSalt=randomBytes(16).toString('hex')
 const nextHash=nextSalt+':'+(await derive(password,nextSalt)).toString('hex')
 await sql.begin(async tx=>{
  const [updated]=await tx`update public.users set password_hash=${nextHash} where id=${user.id} and password_hash=${record.password_hash} returning id`
  if(updated)await tx`delete from public.login_sessions where user_id=${user.id}`
 })
 await signOut()
}
