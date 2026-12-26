import {Workspace,type Query} from '../Workspace'
export default async function Page({searchParams}:{searchParams:Promise<Query>}){
 return <Workspace role="diner" query={await searchParams}/>
}
