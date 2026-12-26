import 'server-only'
import {randomBytes,scrypt} from 'node:crypto'

export function derive(password:string,salt:string){
  return new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,64,
    {N:131072,r:8,p:1,maxmem:192*1024*1024},(err,out)=>err?reject(err):resolve(out)))
}

export async function hashPassword(password:string){
 const salt=randomBytes(16).toString('hex')
 return salt+':'+(await derive(password,salt)).toString('hex')
}
