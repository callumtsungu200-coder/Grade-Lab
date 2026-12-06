# Supabase security audit

Draft, 5 December 2026. Based on the SQL files in the repository. The live
database was not inspected, so nothing here proves what is actually deployed.
Run the checks at the end against the live project.

## Tables as defined in the SQL files

| Table | Row level security | Who can read | Who can write | Notes |
|---|---|---|---|---|
| `profiles` | On | Own row; the owner account reads all | Nobody through the API except the owner; the sign-up trigger and the webhook (service role) | The browser cannot set `paid` |
| `user_progress` | On | Own row | Own row (insert, update) | No delete policy; removed by account deletion |
| `user_study` (not yet applied) | On | Own row | Own row (insert, update) | Size limits on both columns; cascade on account deletion |
| `free_sets` | On | Own row | Only through `claim_free_set` and `sync_free_sets` | Functions act on `auth.uid()` only |
| `leaderboard` | On | **Every signed-in user** | Own row | Feature is off in the app but the table is still open. Closed by `supabase-hardening.sql` |
| `past_papers` | On | Everyone, signed in or not | Owner only | Links only |
| `stripe_events` (new) | On | Nobody through the API | Webhook only (service role) | Added by `supabase-hardening.sql` |

## Functions

| Function | Runs as | Who can call | Can it touch another user's data? |
|---|---|---|---|
| `handle_new_user` | definer | Trigger only | No. Had no fixed `search_path`; fixed by `supabase-hardening.sql` |
| `delete_own_account` | definer, `search_path = public` | Signed-in users | No: acts only on `auth.uid()` |
| `admin_delete_user`, `admin_update_user` | definer, `search_path = public` | Signed-in users, but the body rejects everyone except the owner's email in the signed token | Owner only |
| `claim_free_set`, `sync_free_sets` | definer, `search_path` set | Signed-in users | No |

## Findings

1. **Leaderboard open while switched off (medium).** Fixed in `supabase-hardening.sql`.
2. **Payments matched by email only (high).** Fixed by the new
   `profiles.stripe_customer_id` column and webhook change.
3. **No guard against repeated webhook events (medium).** Fixed by `stripe_events`.
4. **`handle_new_user` without `search_path` (low).** Fixed.
5. **Admin by email (low).** The owner is recognised by the email in the
   signed token. A user cannot forge this, but it is only safe while "Confirm
   email" is switched on in Supabase Auth, so that nobody can register the
   owner's address unconfirmed. Check: Authentication, Providers, Email.
6. **Service role key.** Used only inside the webhook function, read from the
   function's secrets. It is not in the repository or the browser bundle.
7. **Storage buckets.** None are used by the code.
8. **Anonymous access.** Only `past_papers` is readable without signing in.
9. **Account deletion and Stripe.** `delete_own_account` does not cancel the
   subscription. The app now warns the user. A server function that cancels it
   first would close the gap.
10. **Password rules.** Six characters, checked in the browser. Set the minimum
    in Supabase Auth and turn on leaked-password protection.

## Migrations to run, in this order

Neither file has been run. Both are safe to run twice. Neither deletes rows.

1. `supabase-study.sql`: adds the `user_study` table (subjects, boards, maths
   results). Until it is run, that data stays on the device.
2. `supabase-hardening.sql`: adds `profiles.stripe_customer_id` and
   `stripe_events`, closes the leaderboard table, sets `search_path` on
   `handle_new_user`.
3. Then redeploy the webhook: `supabase functions deploy stripe-webhook --no-verify-jwt`.

How: Supabase dashboard, SQL Editor, New query, paste the whole file, Run.
Take a backup first (Database, Backups) or run on a test project.

## Checks to run afterwards (read-only)

```sql
-- Every table should show rowsecurity = true.
select tablename, rowsecurity from pg_tables where schemaname = 'public' order by 1;

-- Every policy. No leaderboard rows should be listed. user_study should have
-- three (select, insert, update), each for the authenticated role.
select tablename, policyname, cmd, roles, qual, with_check
from pg_policies where schemaname = 'public' order by 1, 2;

-- Functions that run as definer, with their search_path setting.
select proname, prosecdef, proconfig from pg_proc
where pronamespace = 'public'::regnamespace and prosecdef order by 1;
```

## Test with two accounts (manual, on a test project)

Sign in as account A in the app, open the browser console and run each line
with account B's id. Every one must return no rows or an error.

```js
await supabase.from('user_study').select('*').eq('id', B)
await supabase.from('user_study').update({ prefs: {} }).eq('id', B)
await supabase.from('user_study').insert({ id: B })
await supabase.from('user_progress').select('*').eq('id', B)
await supabase.from('profiles').select('*').eq('id', B)
await supabase.from('profiles').update({ paid: true }).eq('id', A)   // own row: must also fail
await supabase.from('leaderboard').select('*')                         // after hardening: no rows
await supabase.from('stripe_events').select('*')                       // no rows
```

These could not be automated here: there is no local or disposable Supabase
project, and the live one must not be used for testing.

## Cloud sync

The sync rules are unit tested (`src/catalogue/catalogue.test.ts`,
"reconcilePrefs"). **Sync has not been tested against a real database** and
cannot be until `supabase-study.sql` is applied. After applying it, test: new
account; existing account on a second device; a device that was offline;
changes on two devices; account deletion.
