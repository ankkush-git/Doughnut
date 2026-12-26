import 'server-only'
import postgres from 'postgres'
import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { randomUUID } from 'node:crypto'
import { redirect } from 'next/navigation'

let pool: ReturnType<typeof postgres> | undefined
export function database(){
  if (!process.env.DATABASE_URL) throw Error('Missing DATABASE_URL')
  key() // Reject invalid signing configuration before creating accounts.
  return pool ??= postgres(process.env.DATABASE_URL,{
    ssl:'require', prepare:false, max:2, idle_timeout:20, connect_timeout:10
  })
}
function key(){
  const secret=process.env.JWT_SECRET
  if(!secret || secret.length<43) throw Error('Missing JWT_SECRET')
  return new TextEncoder().encode(secret)
}
const claims={issuer:'crumb',audience:'crumb-web'}
const cookie='crumb_session'
export async function issue(id:string){
  const sid=randomUUID()
  const token=await new SignJWT({}).setProtectedHeader({alg:'HS256'}).setSubject(id)
    .setIssuer(claims.issuer).setAudience(claims.audience).setJti(sid)
    .setIssuedAt().setExpirationTime('8h').sign(key())
  await database()`insert into public.login_sessions(id,user_id,expires_at) values(${sid},${id},now()+interval '8 hours')`
  ;(await cookies()).set(cookie,token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:28800})
}
async function identity(){
  const token=(await cookies()).get(cookie)?.value
  if(!token)return null
  try{
    const {payload}=await jwtVerify(token,key(),{...claims,algorithms:['HS256'],requiredClaims:['sub','jti','exp']})
    return {id:payload.sub!,sid:payload.jti!}
  }catch{return null}
}
export async function account(){
  const session=await identity()
  if(!session)redirect('/#signin')
  const [user]=await database()`select u.id,u.email,u.role,u.full_name from public.users u join public.login_sessions s on s.user_id=u.id
    where not u.disabled and u.id=${session.id} and s.id=${session.sid} and s.expires_at>now()`
  if(!user)redirect('/#signin')
  return user
}
export async function logout(){
  const session=await identity()
  if(session)await database()`delete from public.login_sessions where id=${session.sid} and user_id=${session.id}`
  ;(await cookies()).delete(cookie)
}
