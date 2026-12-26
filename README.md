# Glazier

Use supabase/schema.sql once on a fresh Supabase Postgres database. It creates the application tables and blocks direct browser access. It does not migrate existing Supabase Auth accounts. If the earlier schema was applied, use a separate migration and password enrollment flow before switching.

Set DATABASE_URL in .env.local to the Supabase pooler connection string with the database password URL encoded. Use a server-only database role with access to the tables and appropriate RLS privileges. Never expose it to the browser. Set JWT_SECRET to a random 48-byte hex value per deployment. Generate a separate secret for each environment. The public Supabase variables are for the separate /todos example only.

Run npm ci then npm run dev. Open http://localhost:3000/#signin. Registration creates a diner. Assign restaurant_owner, staff or admin in the database only. Signed sessions expire after eight hours and sign-out revokes the session. Use HTTPS in production.

Use /dashboard for role routing. Admins manage accounts and locations at /admin. Owners use /owner for schedules, staff assignments, reports and stock. The /staff queue is scoped to assigned locations. Diners book and review visits at /diner. Reservations, service history and preorders are stored in PostgreSQL.

## Deploy on Vercel

1. Import ankkush-git/Doughnut from GitHub at https://vercel.com/new. Select main and the repository root. Use the Next.js preset with default build settings.
2. Add these server-only variables for Production. Mark both sensitive. Do not commit the values.
   - DATABASE_URL — use the Supabase Connect panel's transaction pooler URI (port 6543). URL-encode the password. Use a database account with access to the application tables.
   - JWT_SECRET — use a unique random value. Generate one locally with Node in PowerShell using the command below.
3. Deploy. The functions run in Dublin near the existing database. This project already has the application schema installed. The build does not run migrations.
4. Check /, /#menu, and /#signin on the deployment. Confirm sign-in, role routing and sign-out. Redeploy after changing environment variables. Use a separate database and secret for previews if needed.

PowerShell command to copy a fresh JWT secret to the clipboard:

    node.exe -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))" | Set-Clipboard

The /todos example is available only during local development. Production uses PostgreSQL directly and needs no public Supabase keys. Run supabase/dashboards.sql after schema.sql for new databases. The configured demo database already has both migrations. Bags persist in the current browser tab until confirmation. Preorders are paid at the counter.

For installations predating admin account deletion, apply supabase/account-removal.sql once. New installs include this change in dashboards.sql. Admins can add or delete accounts in Accounts. Transfer locations and resolve active reservations before removal.
