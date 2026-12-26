import {Workspace,type Query} from '../Workspace'
export default async function Page({searchParams}:{searchParams:Promise<Query>}){
 return <Workspace role="admin" query={await searchParams}/>
}
