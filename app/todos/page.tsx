import { notFound } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '../../utils/supabase/server'

export default async function Page() {
  if (process.env.NODE_ENV === 'production') notFound()
  const supabase = createClient(await cookies())
  const { data, error } = await supabase.from('todos').select('id,name')
  return (
    <main className="accountPage">
      <a href="/" className="logo">GLAZIER</a><img src="/glaze/d2.png" alt=""/>
      <h1>Todos</h1>
      {error ? <p role="alert">Could not load tasks. Check the todos table and read permissions.</p>
        : data?.length ? <ul>{data.map(todo => <li key={todo.id}>{todo.name}</li>)}</ul>
        : <p>No tasks to show.</p>}
    </main>
  )
}
