# Py & Carl's Eating Log

A shared restaurant journal. React + Vite + TypeScript + Tailwind CSS.

## Run locally
    npm install
    npm run dev

## Deploy
Push to GitHub, import the repo in Vercel (framework preset: Vite). No settings needed.

## Storage
Entries live in Supabase Postgres and photos in a private Supabase Storage bucket. Only the shared
journal account can read them. Without the Supabase env vars the app falls back to browser IndexedDB.

Set these in `.env`:

    VITE_SUPABASE_URL=https://dlcghukwlxrtrdauyrkf.supabase.co
    VITE_SUPABASE_ANON_KEY=...
    VITE_JOURNAL_EMAIL=...

Then:

1. Run `supabase/schema.sql` to create the `entries` table, the private `photos` bucket and RLS policies.
2. Create one Supabase Auth user whose email is `VITE_JOURNAL_EMAIL` and whose password is the shared passcode.
3. Disable new sign-ups in Supabase Auth settings.
