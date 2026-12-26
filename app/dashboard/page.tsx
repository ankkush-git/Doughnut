import {redirect} from 'next/navigation'
import {account} from '../../lib/account'
import {route} from '../../lib/roles'
export default async function Page(){redirect(route((await account()).role))}
