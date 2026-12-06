# Data retention policy

Draft, 5 December 2026. Not legal advice. Must be reviewed before it is relied on.

This document records how long Grade Lab keeps personal data, what removes it,
and what is built today. Sources: `AUDIT_REPORT.md` (5 December 2026) and the
code in the working tree on the same date. Live Supabase, Stripe and hosting
settings are unverified.

## 1. Where things stand today

Only user-initiated deletion exists.

- A signed-in user can delete their account in Settings ("Delete account").
  The app calls `delete_own_account()` (`supabase-delete-user.sql`).
- The operator can delete any account except their own from the owner
  dashboard (`admin_delete_user`).
- Nothing deletes data on a schedule. There is no inactivity rule, no log
  clean-up and no job that removes old Stripe event ids.
- Deleting the account also clears Grade Lab's saved data from the device it
  is done on. Signing out does not.
- Account data is kept until the user deletes the account. Retention has no
  upper limit today. The draft public page has blank periods marked
  "[Operator to confirm]".

Every period in section 2 is a proposal. None is implemented unless the last
column says so.

## 2. Retention table

| # | Data category | Proposed retention period | Trigger that starts the clock | How deletion happens | Implemented today? |
|---|---|---|---|---|---|
| 1 | Account: email, password hash, name, Google identity (Supabase Auth, `profiles`) | Life of the account, then deleted. Proposal: delete accounts inactive for 24 months after an email warning | Account deletion, or last sign-in for the inactivity rule | `delete_own_account()` or `admin_delete_user()` deletes the auth user and the `profiles` row | User-initiated only. No inactivity rule |
| 2 | Paid flag, plan, Stripe customer id (`profiles`) | Same as row 1 | Same as row 1 | Deleted with the `profiles` row | User-initiated only |
| 3 | Revision progress and review schedule (`user_progress`) | Same as row 1 | Same as row 1 | Deleted by the function, and by `on delete cascade` | User-initiated only |
| 4 | Subjects, boards, tiers, maths counters (`user_study`; table not yet applied) | Same as row 1 | Same as row 1 | `on delete cascade` from the auth user | User-initiated only, once the table exists |
| 5 | Free set choices (`free_sets`) | Same as row 1 | Same as row 1 | `on delete cascade` from the auth user | User-initiated only |
| 6 | Leaderboard row (`leaderboard`; feature off) | Proposal: delete all existing rows now, while the feature is off | Operator action | One-off SQL delete by the operator; later, deleted with the account | Deleted with the account only. Old rows remain |
| 7 | Stripe event ids (`stripe_events`; needs `supabase-hardening.sql`) | Proposal: 90 days | Date the event was recorded | Scheduled job (section 4) | No. Table has no expiry |
| 8 | Payment records held by Stripe (customer, invoices, payments) | As tax law requires. REVIEW: accountant | Date of each payment | In the Stripe dashboard, by the operator, where Stripe allows | No procedure written |
| 9 | Operator's own accounting records | As tax law requires. REVIEW: accountant | End of the tax year concerned | By the operator | No procedure written |
| 10 | Support emails | Proposal: 12 months after the request is closed | Date closed | Operator deletes from the mailbox | No |
| 11 | Server and access logs at Supabase, Cloudflare, Netlify | Each provider's own period | Each request | By the provider | Provider periods unverified |
| 12 | Edge function logs (`stripe-webhook`): Stripe ids only, no emails | Supabase's own log period | Each event | By Supabase | Provider period unverified |
| 13 | Unconfirmed sign-ups (email never confirmed) | Proposal: delete after 30 days | Sign-up date | Scheduled job (section 4) | No |
| 14 | Data on the user's device | Until the user deletes the account on that device or clears site data. See section 5 | Account deletion or browser clearing. Not sign-out | `clearDeviceData` on account deletion; otherwise by the user in the browser | Yes for account deletion. Nothing for sign-out, by design |
| 15 | Backups of the Supabase database | Supabase's backup period for the plan in use | Backup date | Rolls off with the provider's backup cycle | Unverified |
| 16 | Incident log and rights request log | Proposal: 6 years | Date of the entry | Operator | No log exists yet |

## 3. Decisions

- DECISION NEEDED: inactive accounts. Options: (a) delete after 24 months of
  no sign-in, with an email warning 30 days before, (b) a different period,
  (c) keep until the user deletes, and say so plainly. REVIEW: data protection
  adviser, because keeping children's data without limit is a risk in the DPIA.
- DECISION NEEDED: Stripe event ids. Options: (a) keep 90 days, (b) keep 30
  days, (c) keep without limit. They exist to stop repeated deliveries being
  applied twice. Check how long Stripe can resend an event before choosing a
  short period.
- DECISION NEEDED: payment and accounting records. Options: the period the
  accountant confirms. REVIEW: accountant. Do not write a number of years
  here until that is confirmed.
- DECISION NEEDED: existing leaderboard rows. Options: (a) delete them all
  now, (b) keep them for a future relaunch. Option (b) keeps children's names
  in a table that every signed-in user can read under the policy in
  `supabase-leaderboard.sql`.
- DECISION NEEDED: support emails. Options: (a) 12 months after closing,
  (b) a different period.
- DECISION NEEDED: unconfirmed sign-ups. Options: (a) delete after 30 days,
  (b) a different period, (c) leave them.
- DECISION NEEDED: what happens to a paying subscriber's account under the
  inactivity rule. Options: (a) never delete while a subscription is open,
  (b) warn and cancel the subscription first. REVIEW: solicitor.
- DECISION NEEDED: on account deletion, cancel the Stripe subscription
  automatically or leave it to the user. Options: (a) build a server function
  that cancels it, (b) keep the present behaviour and tell the user to cancel
  in the Stripe portal first. Today deletion leaves the subscription live
  (audit M7).
- DECISION NEEDED: retention of the incident and rights request logs.
  Options: (a) 6 years, (b) the period an adviser recommends. REVIEW: data
  protection adviser.

Keep the chosen values in one place so they can be changed without a code
hunt. Proposed defaults, all subject to the decisions above:

| Setting | Proposed default |
|---|---|
| `INACTIVE_ACCOUNT_MONTHS` | 24 |
| `INACTIVE_WARNING_DAYS` | 30 |
| `STRIPE_EVENT_DAYS` | 90 |
| `UNCONFIRMED_SIGNUP_DAYS` | 30 |
| `SUPPORT_EMAIL_MONTHS` | 12 |

These names do not exist in the code. They are suggestions for the job in
section 4.

## 4. What would have to be built

Enforcing any period needs a scheduled server job. The browser cannot do it.

1. A scheduled job that runs daily on the server. It must use credentials that
   never reach the browser. Options include a Supabase scheduled function or a
   database cron job. Which one is available depends on the Supabase plan,
   which is unverified.
2. A reliable "last active" date for each account. Candidates:
   `auth.users.last_sign_in_at`, or the newest `updated_at` across
   `user_progress`, `user_study` and `free_sets`. A user with a long-lived
   session may study without signing in again, so the sign-in date alone may
   be too old.
3. An email warning before deletion. This needs a way to send email from the
   server. None exists in the code today. It adds a new processor, which must
   be added to the privacy record.
4. A record that the warning was sent, so the job deletes only after the
   warning period.
5. The delete step. It should do what `admin_delete_user` does, without
   depending on the owner's signed-in session.
6. A check for an open Stripe subscription before deleting, following the
   decision in section 3.
7. A clean-up of `stripe_events` rows older than the chosen period.
8. A clean-up of unconfirmed sign-ups older than the chosen period.
9. A log line for each run with counts only, no personal data.
10. Tests, and a dry-run mode that reports what would be deleted. Run it
    against a disposable database first.

Until this exists, the public page must not state a retention period that
nothing enforces.

## 5. What stays on a device

Device storage keys are listed in `PRIVACY_POLICY.md` section 4.

Signing out does not clear revision data. This is deliberate. The activity
log, settings, game state, exam self-marks and self-made flashcards exist only
on the device, so clearing them on sign-out would lose them for good.

| Event | What is cleared (code in the working tree) | What stays |
|---|---|---|
| Sign out (`signOut` in `src/App.jsx`) | The Supabase session (by the Supabase library) and `gcse-flashcards-access` | Card marks, review schedules, exam self-marks, quiz history, activity log, game state, settings, custom cards, study preferences, maths counters, free set keys, guest name, service worker caches |
| Delete account (`handleDeleteAccount`) | Everything sign-out clears, then every local storage key starting `gradelab-` or `gcse-flashcards-` (`clearDeviceData` in `src/deviceData.ts`). The page then reloads | Service worker caches, including `past-papers`. Session storage (`gradelab-google-trip`, a timestamp). Copies on the user's other devices |
| A different account signs in on the same device | Maths results are reset when `gradelab-maths-practice-owner` names another account. Study preferences are guarded by `gradelab-study-prefs-owner` in the same way | Card marks, activity log, game state, custom cards and the other keys are not separated by account. The next user can see them, and they may be merged into the next user's account copy |
| User clears site data in the browser | Everything, including caches | Nothing |

### Remaining risk: shared device after sign-out

On a shared school or family device, the next person to open Grade Lab can
see the previous user's progress, activity log, custom cards and guest name
after sign-out. Existing mitigations:

- The owner keys reset study preferences and maths results when a different
  account signs in.
- The draft public page tells users that signing out is not enough on a
  shared computer.
- Deleting the account clears the device, but that is not a fair answer for
  someone who only wants to leave a shared computer.

This risk is carried in `DPIA.md`.

- DECISION NEEDED: add a "Clear this device" button. Options: (a) add it in
  Settings and offer it at sign-out, with a warning that device-only data
  will be lost, (b) do not add it, and rely on the warning text and browser
  settings.
- DECISION NEEDED: card marks left by another account. Options: (a) reset
  them when a different account signs in, as preferences and maths results
  already are, (b) leave as now.
- DECISION NEEDED: on account deletion, also clear the service worker
  caches. Options: (a) yes, (b) no; they hold no account data, only copies of
  the app, fonts and opened papers.

## 6. Deletion checks

After any deletion route is changed, confirm in a disposable project:

1. The auth user is gone.
2. No row with that id remains in `profiles`, `user_progress`, `user_study`,
   `free_sets` or `leaderboard`.
3. The Stripe subscription is in the state the decision in section 3 requires.
4. The device holds no `gradelab-` or `gcse-flashcards-` key after account
   deletion.

None of these checks has been run against the live project.

## 7. Review

Review this policy when a table, a provider or a storage key is added, and at
least once a year.

- Reviewed by: ______________________
- Date: ______________________
- Next review due: ______________________
