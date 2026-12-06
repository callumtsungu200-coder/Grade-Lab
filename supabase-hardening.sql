-- ------------------------------------------------------------------
-- Grade Lab: security hardening (December 2026 audit)
-- ------------------------------------------------------------------
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to run again. It deletes no rows and changes no one's access,
-- progress or payment state.
--
-- Run it BEFORE redeploying the stripe-webhook function. (The function
-- also works without it, matching payments by email as it did before.)
--
-- What it changes:
--   1. profiles.stripe_customer_id   new column: which Stripe customer pays
--                                    for which account.
--   2. stripe_events                 new table: ids of webhook events already
--                                    handled, so a repeat is not applied twice.
--   3. leaderboard                   while the leaderboard is switched off in
--                                    the app, nobody can read or write the
--                                    table through the API.
--   4. handle_new_user()             given a fixed search_path.
--
-- To undo each part, see the "Undo" note beside it.
-- ------------------------------------------------------------------

-- 1. Link a Stripe customer to the account it pays for. The browser cannot
--    write to profiles (there is no insert or update policy for users), so
--    only the webhook, using the service role, sets this.
--    Undo: alter table public.profiles drop column stripe_customer_id;
alter table public.profiles add column if not exists stripe_customer_id text;
create index if not exists profiles_stripe_customer_idx
  on public.profiles (stripe_customer_id)
  where stripe_customer_id is not null;

-- 2. Webhook events already handled. Row level security is on and there are
--    no policies, so no signed-in or anonymous user can read or write it;
--    the service role (the webhook) bypasses row level security.
--    Undo: drop table if exists public.stripe_events;
create table if not exists public.stripe_events (
  id         text primary key,
  type       text,
  handled_at timestamptz not null default now()
);
alter table public.stripe_events enable row level security;
revoke all on public.stripe_events from anon, authenticated;

-- 3. The leaderboard is switched off in the app (LEADERBOARD_ON = false in
--    src/features.ts), but the table could still be read by every signed-in
--    account through the API: account ids with first and last names. Close
--    it until the feature comes back.
--    Undo (when the leaderboard is switched back on): run
--    supabase-leaderboard.sql again. Before doing that, read
--    docs/compliance/CHILD_SAFEGUARDING_AND_PRIVACY.md.
do $$
begin
  if to_regclass('public.leaderboard') is not null then
    drop policy if exists "leaderboard readable by authenticated" on public.leaderboard;
    drop policy if exists "insert own leaderboard row" on public.leaderboard;
    drop policy if exists "update own leaderboard row" on public.leaderboard;
  end if;
end $$;

-- 4. A security definer function should not depend on the caller's
--    search_path. This changes the setting only, not the function body.
--    Undo: alter function public.handle_new_user() reset search_path;
do $$
begin
  if to_regprocedure('public.handle_new_user()') is not null then
    alter function public.handle_new_user() set search_path = public;
  end if;
end $$;

-- ------------------------------------------------------------------
-- Check afterwards (read-only). Every table should show rowsecurity = true:
--
--   select tablename, rowsecurity from pg_tables where schemaname = 'public';
--
-- and this should list no leaderboard policies:
--
--   select tablename, policyname, cmd, roles from pg_policies
--   where schemaname = 'public' order by tablename, policyname;
-- ------------------------------------------------------------------
