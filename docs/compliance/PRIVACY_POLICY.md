# Privacy policy: internal record

Draft, 5 December 2026. Not legal advice. Must be reviewed before it is relied on.

This is the internal record behind the public privacy page. The published text
lives in `public/privacy.html` and is written separately. This file holds the
facts the public page depends on. When the app changes, update this file first,
then the public page.

Sources: `AUDIT_REPORT.md` (5 December 2026) and the code in the working tree
on the same date. Nothing was checked against the live Supabase project, the
Stripe account or the hosting dashboards. Their real settings are unverified.

## 1. Controller

Grade Lab is run by a sole individual in the UK, who is the data controller.

- DECISION NEEDED: the name and address to publish as the controller's
  identity. Options: (a) the operator's own name and home address, (b) the
  operator's own name and a service address. REVIEW: solicitor or REVIEW:
  accountant on whether a service address is acceptable (audit H5).
- DECISION NEEDED: pay the ICO data protection fee. The audit records that
  tier 1 is £52 and that the fee is likely due. Options: (a) register and pay
  now, (b) take advice first. REVIEW: data protection adviser.
- DECISION NEEDED: the contact address for privacy requests. Today it is the
  support address in `src/supabaseConfig.js` (`SUPPORT_EMAIL`). Options:
  (a) keep it, (b) set up a dedicated address.

## 2. Lawful bases: candidates only

No lawful basis has been chosen. The table in section 3 proposes candidates.
The candidates used are:

| Short name | Why it might fit | Why it might not |
|---|---|---|
| Contract | The data is needed to give the user the account and revision service they asked for | A child's capacity to enter a contract is unsettled (audit: "generally voidable") |
| Legitimate interests | Security, abuse prevention and service delivery are things the operator needs and users expect | Needs a written balancing test that gives extra weight to children's interests |
| Legal obligation | Payment and tax records that the law requires to be kept | Applies only to records the law names. REVIEW: accountant |
| Consent | Could be used for optional features such as a leaderboard | Brings UK GDPR Art 8 into play (see below) and must be as easy to withdraw as to give |

DECISION NEEDED: the lawful basis for each row in section 3. Options are the
candidates shown in each row. REVIEW: data protection adviser.

UK GDPR Art 8 sets the age at 13. It applies only where consent is the lawful
basis for an online service offered to a child. If no processing relies on
consent, Art 8 does not require parental consent. If any processing is moved
to consent, a child under 13 could not give it alone.

The draft public page of 5 December 2026 names contract and legitimate
interests, each marked "[Operator to confirm]". The page must match the
decision once it is made.

## 3. Data items

"Operator" means the owner account in the app and the operator's logins to the
Supabase, Stripe and hosting dashboards.

| # | What | Source | Where stored | Purpose | Candidate lawful basis | Retention today | Who can see it |
|---|---|---|---|---|---|---|---|
| 1 | Email address | User at sign-up, or Google | Supabase Auth; `profiles.email` | Sign-in, account contact, matching a payment | Contract; legitimate interests | Until the account is deleted | User; operator; Supabase |
| 2 | Password hash | User at sign-up | Supabase Auth | Sign-in | Contract | Until the account is deleted | Supabase. The operator cannot read the password |
| 3 | First and last name | User at sign-up or in Settings, or split from the Google name | Supabase Auth metadata; `profiles.first_name`, `profiles.last_name` | Greeting; profile | Contract; legitimate interests | Until the account is deleted | User; operator; Supabase |
| 4 | Google account name and id; profile picture address (stated in the published page; not verified in the live project) | Google, when the user chooses "Continue with Google" | Supabase Auth | Sign-in without a password | Contract | Until the account is deleted | User; operator; Supabase; Google |
| 5 | Paid flag, plan, account creation date | Stripe webhook; owner dashboard; sign-up | `profiles.paid`, `profiles.plan`, `profiles.created_at` | Access and trial length | Contract | Until the account is deleted | User (own row); operator; Supabase |
| 6 | Stripe customer id | Stripe webhook | `profiles.stripe_customer_id` (needs `supabase-hardening.sql`, which is not in the working tree) | Tie a subscription to an account | Contract; legitimate interests | Until the account is deleted | Operator; Supabase |
| 7 | Stripe event ids and types | Stripe webhook | `stripe_events` (same dependency as row 6) | Stop an event being applied twice | Legitimate interests | No limit set | Operator; Supabase |
| 8 | Card marks ("known", "learning") and review schedule | User activity | `user_progress.progress`; device | Save revision progress across devices | Contract | Until the account is deleted; on the device until cleared | User; operator through the Supabase dashboard; Supabase |
| 9 | Subjects, exam boards, tiers | User choices | `user_study.prefs` (table not yet applied); device | Show the right content | Contract | As row 8 | As row 8 |
| 10 | Maths practice counters by topic | User activity | `user_study.practice` (table not yet applied); device | Recommend topics to practise | Contract; legitimate interests | As row 8 | As row 8 |
| 11 | Free set choices | User choices | `free_sets.sets`; device | Access under the earlier free plan | Contract | As row 8 | As row 8 |
| 12 | Leaderboard name, XP, level, rank | App, only when `LEADERBOARD_ON` is true (it is false) | `leaderboard` | Leaderboard | Consent; legitimate interests | Until the account is deleted | Every signed-in user under the policy in `supabase-leaderboard.sql`; operator; Supabase |
| 13 | Study activity log, settings, game state, picture choice, custom cards, exam self-marks, quiz history, guest name | User activity | Device only | Revision features | Contract; legitimate interests. See section 4 on PECR | Until cleared on the device | Anyone using that browser profile |
| 14 | Email and payment details | User at Stripe checkout | Stripe | Payment | Contract; legal obligation for records | Stripe's own periods. REVIEW: accountant | Stripe; operator in the Stripe dashboard. Card details never reach Grade Lab |
| 15 | IP address and request data | Browser | Supabase, Cloudflare, Netlify, Google Fonts, Cloudflare Turnstile | Delivery, abuse prevention | Legitimate interests | Each provider's own log period (unverified) | Each provider; operator where a dashboard shows logs |
| 16 | Support emails | User or parent | Operator's mailbox | Answer requests | Legitimate interests | No limit set | Operator; mailbox provider |

Not collected (audit, informational 6): date of birth, age, school, year group,
location, photo uploads. Profile pictures are built-in models. There are no
analytics, advertising or tracking scripts, and the app sets no cookies. No AI
or other external API is called by the code.

## 4. Device storage

PECR reg 6 as replaced on 5 February 2026 covers local storage. Storage needed
to keep a user signed in is exempt from consent. Saved preferences need clear
information and a simple way to object (audit, legal sources).

DECISION NEEDED: how users object to preference and progress storage on the
device. Options: (a) rely on sign-out and "Reset" controls plus clear
information, (b) add a "Clear data on this device" control in Settings.
REVIEW: data protection adviser.

Keys found by searching `src` for `localStorage` and `sessionStorage`.
`<subject>` is a subject id such as `biology`.

| Key | Holds | Personal data? |
|---|---|---|
| `sb-<project ref>-auth-token` | Supabase session tokens. Set by the Supabase library, not by Grade Lab code. Exact name not checked in a browser | Yes |
| `gcse-flashcards-access` | `ok` after the shared access password is entered | No on its own |
| `gcse-flashcards-last-subject` | Last subject opened | Treat as yes (study behaviour) |
| `gcse-flashcards-<subject>-v1` | Card marks per card | Treat as yes |
| `gradelab-srs-v1-<subject>` | Review schedule per card | Treat as yes |
| `gradelab-srs-anchor-v1` | A day marker used by the review schedule | No on its own |
| `gradelab-exam-<subject>-v1` | Self-marks on exam questions | Treat as yes |
| `gradelab-quiz-seen-<subject>-v1` | Ids of quiz questions already seen | Treat as yes |
| `gradelab-custom-<subject>-v1` | Flashcards the user wrote. Free text | Yes if the user types personal details |
| `gradelab-game-v1` | Gems spent, items owned and equipped, picture choice, quiz tallies | Treat as yes |
| `gradelab-activity-v1` | Up to 800 study events with timestamps | Yes (dated behaviour log) |
| `gradelab-settings-v1` | Celebration on or off, theme, daily goal minutes | Low; preference data |
| `gradelab-sound` | Sound on or off | Low; preference data |
| `gradelab-study-prefs-v1` | Subjects, boards, tiers, timestamps | Treat as yes |
| `gradelab-study-prefs-owner` | Account id that the device copy belongs to | Yes (account identifier) |
| `gradelab-study-prefs-base` | Timestamp of the account copy last agreed with | No on its own |
| `gradelab-maths-practice-v1` | Maths counters by topic | Treat as yes |
| `gradelab-maths-practice-owner` | Account id that the device copy belongs to | Yes (account identifier) |
| `gradelab-free-sets-v1` | Free set keys chosen | Treat as yes |
| `gradelab-guest-name` | Name typed by a guest | Yes |
| `gradelab-google-signin` | `on` or `off`: whether Google sign-in is offered | No |
| `gradelab-past-papers-v1` | Paper links added on the device when the papers table is missing | No |
| `gradelab-mock-ticks` | Ticks on the owner's personal mock page | Operator's own data |
| `gradelab-google-trip` (session storage) | Time this tab left for Google sign-in | No |
| `gradelab-dev-owner`, `gradelab-dev-full`, `gradelab-dev-mock`, `gradelab-dev-google` | Read only in development builds | No |

The service worker also keeps caches (`vite.config.js`): the app itself,
`google-fonts-stylesheets`, `google-fonts-webfonts` (up to 365 days),
`landing-images` (60 days) and `past-papers` (25 files, 30 days). The
`past-papers` cache shows which papers were opened on that device.

## 5. Processors and third parties

| Provider | Role (to confirm) | What it receives | Agreement to hold | Held? |
|---|---|---|---|---|
| Supabase | Processor | All account and revision data; IP address | Data processing agreement | Unverified |
| Stripe | Controller for payments (audit) | Email, account id (`client_reference_id`), payment details | Stripe services agreement | Unverified |
| Cloudflare (hosting, Turnstile) | Processor | IP address, requests, browser and device signals for Turnstile | Data processing addendum | Unverified |
| Netlify (second host, PDF function) | Processor | IP address, requests | Data processing agreement | Unverified |
| Google (sign-in) | To confirm | The fact of sign-in; shares name, email and Google id with Grade Lab | Google terms | Unverified |
| Google (fonts) | To confirm | IP address on every page load (`index.html:42-44`) | Google terms | Unverified |
| Mailbox provider for the support address | To confirm | Support emails | Provider terms | Unverified |

- DECISION NEEDED: use one host or two. Options: (a) Cloudflare only,
  (b) Netlify only, (c) keep both and list both. The audit suggests one.
- DECISION NEEDED: Google Fonts. Options: (a) self-host the fonts, which
  removes the transfer of IP addresses to Google, (b) keep loading from Google
  and disclose it.
- REVIEW: data protection adviser on each provider's role and whether each
  agreement is in place.

## 6. International transfers: questions to answer

1. Supabase: which region is the project in? Is it in the UK, the EEA or
   elsewhere? Does the data processing agreement cover transfers and
   sub-processors?
2. Stripe: where does Stripe process UK customers' data, and which transfer
   safeguard does its agreement name?
3. Cloudflare: requests are served from many countries. Which safeguard does
   the data processing addendum name? Does Turnstile send data outside the UK?
4. Google: where are font requests and sign-in data processed, and under which
   terms?
5. Netlify: where are logs and function runs processed?
6. The published page says providers "rely on recognised legal safeguards".
   Can each one be evidenced? If not, the sentence must change.

REVIEW: data protection adviser on all six.

## 7. User rights and how each is met today

| Right | How it is met in the app today | Gap |
|---|---|---|
| Access and a copy (export) | Settings, "Download my data". It saves `grade-lab-my-data.json` with the user's rows from `profiles`, `user_progress`, `user_study`, `free_sets` and `leaderboard`, plus every `gradelab-` and `gcse-flashcards-` key on the device (`src/deviceData.ts`, `fetchMyData`) | Leaves out the Supabase Auth record (for example the Google identity), Stripe records and support emails. Those need an email request. A table that cannot be read is exported as `null` with no warning. Not tested against the live project |
| Erasure | Settings, "Delete account". The user types their email to confirm. The app calls `delete_own_account()`, which deletes the `leaderboard`, `user_progress` and `profiles` rows and the auth user. `free_sets` and `user_study` rows go through `on delete cascade` It then removes every `gradelab-` and `gcse-flashcards-` key from that device and reloads the page | Does not cancel the Stripe subscription (audit M7); the dialog says so and links to the portal. Does not delete Stripe's records. Other devices, session storage and service worker caches are not cleared: see `DATA_RETENTION_POLICY.md` |
| Rectification | Name: Settings or Profile. Email: only through the operator (`admin_update_user`) | No self-service email change |
| Objection and restriction | Email request | No procedure written. Depends on the lawful basis chosen |
| Portability | Same route as export | Same gap as export |
| Complaint | Published page names the ICO (ico.org.uk) | None found |
| Automated decisions | None made that have legal or similar effect. Topic recommendations are suggestions only | Confirm in the DPIA |

DECISION NEEDED: the target time for answering a rights request. The
published page promises a reply within one month. Options: (a) keep one
month, (b) promise a shorter time. REVIEW: data protection adviser.

Requests from a parent about a child's account: see
`CHILD_SAFEGUARDING_AND_PRIVACY.md`.

## 8. Statements in the public policy that must stay true

Check every line below before each release. If a line stops being true, change
the public page in the same release.

| Statement | Depends on | True today? |
|---|---|---|
| No adverts, analytics or tracking tools | No such scripts in `index.html` or `src` | Yes (audit) |
| No cookies set by the app | Storage is local storage only | Yes (audit) |
| The leaderboard is off | `LEADERBOARD_ON = false` in `src/features.ts` | Yes in code |
| No AI marking; no data sent to an AI provider | No external API calls in the code | Yes in code. Check that `public/terms.html` no longer mentions AI marking |
| Card details never reach Grade Lab | Payment by Stripe payment link | Yes |
| Paid access is set only by the server | Webhook sets `profiles.paid`; no user write policy on `profiles` | Yes in the SQL files; live policies unverified |
| Deleting the account removes account, progress and leaderboard entry | `delete_own_account()` and cascades | Yes in the SQL files; unverified live |
| Deleting the account does not cancel the subscription | Audit M7 | True, and the page must say so |
| List of providers | Section 5 | Draft page names Supabase, Stripe, Cloudflare, Netlify, Turnstile and Google. Recheck against section 5 |
| Under 13s must not create an account | No age is asked or checked | Statement only. See the child safeguarding document |
| Signing out does not remove revision data from the device; deleting the account does | `signOut` and `handleDeleteAccount` in `src/App.jsx`; `clearDeviceData` | Yes in code |
| The export holds account data and device data | `fetchMyData`, `collectDeviceData` | Yes in code, with the gaps in section 7 |
| Device storage list | Section 4 | Published page is general; this file is the detailed list |
| Past papers are fetched by Grade Lab's server | PDF proxy (audit C1) | True while the proxy exists. Changes if C1 is fixed by links only |
| You can download your data | "Download my data" in Settings | Yes in code; not tested live |
| Reply to requests within one month | Operator's own process | Operator to confirm |
| No date of birth, school, location or photo upload | Sign-up form and schema | Yes (audit) |

## 9. State of the code and open checks

The working tree changed while this record was written. It was rechecked at
the end. On 5 December 2026 the tree holds:

- "Download my data" and device clearing on account deletion
  (`src/deviceData.ts`, `src/App.jsx`).
- `supabase-hardening.sql`, which adds `profiles.stripe_customer_id` and
  `stripe_events` and removes the leaderboard policies. It has not been
  applied. `supabase-leaderboard.sql` itself still creates a policy that lets
  every signed-in user read the whole table, so running it again reopens the
  table.
- Draft public pages in `public/`, each marked as not yet reviewed.

None of this is committed, deployed or applied to a live service. Sign-out
does not clear revision data from the device. That is by design, because some
of the data exists only on the device.
