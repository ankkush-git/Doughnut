import {account} from '../../lib/account'
import {signOut} from '../actions'
import {redirect} from 'next/navigation'
export default async function Page(){
 const user=await account()
 if(!['restaurant_owner','admin','staff'].includes(user.role))redirect('/dashboard')
 return <main className="accountPage"><a href="/" className="logo">GLAZIER</a><img src="/glaze/d1.png" alt=""/>
 <h2>Restaurant account</h2>
 <p>{user.email} &middot; {user.role}</p>
 <form action={signOut}><button className="heroButton">Sign out</button></form></main>
}
