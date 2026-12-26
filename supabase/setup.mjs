import postgres from 'postgres'
import { readFile } from 'node:fs/promises'
import { loadEnvFile } from 'node:process'
loadEnvFile('.env.local')
const url=process.env.DATABASE_URL
if (!url) throw Error('DATABASE_URL is missing in .env.local')
const {hostname,username}=new URL(url)
const ref='osbhstzekipuhdqgvrsw'
if (!(hostname==='db.'+ref+'.supabase.co'||(hostname.endsWith('.pooler.supabase.com')&&username.endsWith('.'+ref)))) throw Error('Check the Supabase project in DATABASE_URL')
const db=postgres(url,{ssl:'require',prepare:false,max:1})
try {
 const existing=await db`select tablename from pg_tables where schemaname='public'`
 if(existing.length) throw Error('Existing public tables found. Review schema before migration.')
 const schema=await readFile(new URL('./schema.sql',import.meta.url),'utf8')
 await db.unsafe(schema).simple()
 console.log('Schema installed.')
} finally {await db.end()}
