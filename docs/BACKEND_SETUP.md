# Backend setup (next milestone)

The current browser app still uses localStorage. The SQL migration in
`supabase/migrations/0001_initial_schema.sql` prepares the Supabase tables,
per-user Row Level Security policies, profile creation on signup, and an atomic
reward-redemption function.

To activate cloud sync later:
1. Create a Supabase project.
2. Apply the migration in the Supabase SQL editor.
3. Copy the project URL and anon/publishable key into `.env.local` using
   `.env.example` as a guide.
4. Integrate Supabase Auth and replace the localStorage adapter with database
   reads/writes.

Never expose a Supabase `service_role` key in frontend code. The schema is
prepared but is not connected to the app yet.
