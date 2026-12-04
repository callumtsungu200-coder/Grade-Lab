-- ============================================================
--  Grade Lab: keep email addresses off the leaderboard  (safe to re-run)
--  Supabase -> SQL Editor -> new snippet -> paste all -> Run.
--
--  Every signed-in user can read the leaderboard. An account with no
--  name used to go on it under its email address. The app no longer
--  does that, and shows any such row as "Anonymous", but the rows
--  already saved still hold the addresses, and a copy of the old app
--  still open on someone's device could save one again.
--
--  Run this after supabase-leaderboard.sql. It changes names only;
--  XP, levels and ranks stay as they are.
-- ============================================================

-- 1. From now on, a name that looks like an email address is saved as
--    no name, whichever copy of the app sends it.
create or replace function public.leaderboard_name_not_email()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.name ~ '[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+' then
    new.name := null;
  end if;
  return new;
end;
$$;

drop trigger if exists leaderboard_name_not_email on public.leaderboard;
create trigger leaderboard_name_not_email
  before insert or update on public.leaderboard
  for each row execute procedure public.leaderboard_name_not_email();

-- 2. Take the email addresses out of the rows already there.
update public.leaderboard
set name = null
where name ~ '[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+';
