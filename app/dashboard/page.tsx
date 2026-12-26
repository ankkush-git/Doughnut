import {account} from '../../lib/account'
import {signOut} from '../actions'
import {redirect} from 'next/navigation'
export default async function Page(){
 const user=await account()
 if(user.role!=='diner')redirect('/owner')
 return <main className="accountPage"><a href="/" className="logo">GLAZIER</a><img src="/glaze/d0.png" alt=""/>
 <h2>My account</h2>
 <p>{user.email} &middot; {user.role}</p>
 <form action={signOut}><button className="heroButton">Sign out</button></form></main>
}
