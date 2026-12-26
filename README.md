# crumb

Use supabase/schema.sql once on a fresh Supabase Postgres database. It creates the application tables and blocks direct browser access. It does not migrate existing Supabase Auth accounts. If the earlier schema was applied, use a separate migration and password enrollment flow before switching.

Set DATABASE_URL in .env.local to the Supabase pooler connection string with the database password URL encoded. Use a server-only database role with access to the tables and appropriate RLS privileges. Never expose it to the browser. Set JWT_SECRET to a random 48-byte hex value per deployment. A local signing secret has already been generated. The public Supabase variables are for the separate /todos example only.

Run npm ci then npm run dev. Open http://localhost:3000/#signin. Registration creates a diner. Assign restaurant_owner, staff or admin in the database only. Signed sessions expire after eight hours and sign-out revokes the session. Use HTTPS in production.

The account pages display identity and role. Restaurant discovery uses sample data and reservations are not persisted.
