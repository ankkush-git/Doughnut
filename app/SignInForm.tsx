'use client'
import {useActionState} from 'react'
import {authenticate} from './actions'
export default function SignInForm(){
 const [message,action,pending]=useActionState(authenticate,'')
 return <form action={action}>
   <label>Email address<input name="email" type="email" autoComplete="email" required/></label>
   <label>Password<input name="password" type="password" minLength={12} maxLength={256} required placeholder="At least 12 characters"/></label>
   <button className="heroButton" disabled={pending} name="mode" value="login">Sign in</button>
   <button className="signupLink" disabled={pending} name="mode" value="signup">Create an account</button>
   <p role="status">{pending?'Please wait...':message}</p>
 </form>
}
