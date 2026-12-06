-- ------------------------------------------------------------------
-- Grade Lab: subjects, exam boards and Maths practice results
-- ------------------------------------------------------------------
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to run again. It only ADDS one table; it does not change or read
-- user_progress, profiles or any other existing table, so existing
-- accounts, progress and payments are untouched.
--
-- One row per account:
--   prefs     the student's subjects, with the exam board and tier for each
--             (shape: StudyPrefs in src/catalogue/types.ts)
--   practice  Maths practice results by topic
--             (shape: PracticeStore in src/practice/progress.ts)
--
-- Until this has been run the app keeps both on the device only and says
-- so in Settings; nothing breaks.
--
-- To undo:  drop table if exists public.user_study;
-- ------------------------------------------------------------------

create table if not exists public.user_study (
  id         uuid primary key references auth.users (id) on delete cascade,
  prefs      jsonb not null default '{}'::jsonb,
  practice   jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_study_prefs_object    check (jsonb_typeof(prefs) = 'object'),
  constraint user_study_practice_object check (jsonb_typeof(practice) = 'object'),
  -- These are small. The limits stop an account being used as free storage.
  constraint user_study_prefs_size      check (pg_column_size(prefs) < 32768),
  constraint user_study_practice_size   check (pg_column_size(practice) < 262144)
);

alter table public.user_study enable row level security;

-- Stated outright rather than left to the project's default grants. Row
-- level security below still limits each account to its own row.
grant select, insert, update on public.user_study to authenticated;

-- An account can read and write its own row, and nobody else's. The row
-- holds nothing that decides access or payment: those stay in `profiles`,
-- which the browser cannot write to.
drop policy if exists "read own study row" on public.user_study;
create policy "read own study row"
  on public.user_study for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "insert own study row" on public.user_study;
create policy "insert own study row"
  on public.user_study for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "update own study row" on public.user_study;
create policy "update own study row"
  on public.user_study for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Deleting an account removes its row through the foreign key
-- (on delete cascade), so delete_own_account and admin_delete_user need
-- no change.
