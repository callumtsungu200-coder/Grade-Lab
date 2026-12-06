# Child safeguarding and privacy

Draft, 5 December 2026. Not legal advice. Must be reviewed before it is relied on.

This document records how Grade Lab treats users under 18. Most users are GCSE
students aged 14 to 16. Sources: `AUDIT_REPORT.md` (5 December 2026) and the
code in the working tree on the same date. Live settings are unverified.

Grade Lab is run by one person. That person is responsible for everything in
this document.

## 1. What the service does not do

These are design rules. Do not change any of them without updating `DPIA.md`
first.

| Rule | State today | Evidence |
|---|---|---|
| No public profiles | Met | A profile is visible only to its own user |
| No messaging or user-to-user contact | Met | No chat, comments, friends or sharing features in the code |
| No photo uploads | Met | Profile pictures are built-in models (audit) |
| No location data | Met | None collected. `public/_headers` turns the geolocation permission off |
| No advertising | Met | No advertising, analytics or tracking scripts (audit) |
| No AI or other external API calls with user data | Met | Audit, informational 2 |
| No date of birth, school or year group collected | Met | Audit, informational 6 |
| Leaderboard off | Met in the app | `LEADERBOARD_ON = false` in `src/features.ts`. See section 2 for the table |
| No punishing mechanics | Met | XP, levels, gems and a daily goal exist. No hearts or lives. Nothing is lost for a missed day |
| No push notifications or marketing emails | Met | None in the code. The app has an in-app notices panel only |

User-written flashcards are free text. They stay on the user's own device and
are never shown to anyone else.

## 2. The leaderboard

The leaderboard is off. While it is off the app has no leaderboard page and
sends no scores.

The table is a separate matter. `supabase-leaderboard.sql` creates a policy
that lets every signed-in user read every row: account id, name, XP, level and
rank. Rows written before the feature was switched off may hold the real first
and last names of children (audit M3). `supabase-hardening.sql` removes the
policies. It has not been applied.

Do these now:

1. Apply `supabase-hardening.sql` and run its read-only check.
2. Decide what happens to the existing rows.

DECISION NEEDED: existing leaderboard rows. Options: (a) delete them all,
(b) keep them. Option (b) keeps children's names for a feature that is off.

### Before the leaderboard is switched on

All of these must be true first. Do not rerun `supabase-leaderboard.sql` as it
stands: it restores the read-everything policy.

| # | Condition | State today |
|---|---|---|
| 1 | Pseudonymous display names. The board shows a name the user chose for it, never the account name | Not met. The app sends the account's display name (`src/App.jsx`, `upsertLeaderboard`) |
| 2 | No real surnames. A rule stops full names, and the sign-up surname is never used | Not met. Only email addresses are filtered (`src/leaderboardName.ts`) |
| 3 | Opt-in. A user is on the board only after choosing to be. Off by default. Leaving removes the row | Not met. Every signed-in user was added automatically |
| 4 | The table is not readable in bulk. Users get a limited view (for example the top entries and their own position) through a server function, with no account ids | Not met. The old policy returns every row and the id column |
| 5 | Names are checked for offensive words and personal details | Not met |
| 6 | A way to report a name, and a way for the operator to remove one | Removal exists in the owner dashboard. No report route |
| 7 | A lawful basis is chosen for the leaderboard. If it is consent, UK GDPR Art 8 applies: a child under 13 cannot give that consent alone | Not decided |
| 8 | `DPIA.md` and the public privacy page are updated before launch | Not done |

DECISION NEEDED: the leaderboard's future. Options: (a) remove it from the
code, (b) keep it off and rebuild to the conditions above before any relaunch.
REVIEW: data protection adviser before it is switched on.

## 3. Age

- Under 13s are not permitted. The draft public privacy page says that anyone
  under 13 must not create an account.
- Nothing checks this today. The sign-up form asks for first name, last name,
  email and password. It does not ask for age or date of birth. Google sign-in
  does not pass an age.
- Parental consent is not automatically required. UK GDPR Art 8 sets the age
  at 13 and applies only where consent is the lawful basis. Whether it applies
  here depends on the lawful basis decision in `PRIVACY_POLICY.md`.

DECISION NEEDED: how to handle age. Options:

- (a) Keep the statement only, with no check. Lowest data collection. Weakest
  assurance.
- (b) Add a self-declaration at sign-up ("I am 13 or over"). No age is stored
  beyond the tick.
- (c) Ask for a year of birth or school year. More assurance, more data, and
  the data must then be protected and kept accurate.
- (d) Apply settings suitable for the youngest likely user to everyone, and
  record that as the approach to the Children's Code "age appropriate
  application" standard.

REVIEW: data protection adviser on which option is proportionate.

DECISION NEEDED: what to do when an under-13 account is found. Options:
(a) delete it and tell the user why, (b) contact the parent first, if a
contact is known. The draft public page says the account is deleted, marked
"[Operator to confirm]".

## 4. Payments by under-18s

- The trial needs no card and nothing is charged automatically when it ends.
- A subscription is £0.99 a month through Stripe. The paywall and the draft
  subscription page tell under-18s to ask a parent or guardian first.
- The payment link carries the account id, so a parent can pay with their own
  email and the child's account is still unlocked.
- Stripe's services agreement says account holders must be 13 or over, and a
  holder under 18 needs an adult representative (audit). This is about who
  holds the Stripe account that receives the money. REVIEW: solicitor or
  REVIEW: accountant to confirm the Stripe account is in the right name.
- The capacity of under-18s to enter the subscription contract is unsettled
  (audit: "generally voidable"). REVIEW: solicitor.

DECISION NEEDED: refunds when a parent says a child subscribed without
permission. Options: (a) always refund in full and cancel, (b) refund the
latest payment and cancel, (c) decide case by case. At 99p a month option (a)
costs little and avoids disputes.

## 5. Admin access rules

The owner account can list every profile (id, email, first name, last name,
paid, plan, creation date), edit names and emails, change access, and delete
accounts. The operator can also read every table in the Supabase dashboard
and every customer in the Stripe dashboard.

Rules for the operator:

1. Open a user's data only for a reason: a support request from that user or
   their parent, a payment problem, a security incident, or a legal request.
2. Do not copy user data out of Supabase or Stripe except to answer a rights
   request or an incident.
3. Do not contact a child for any reason other than answering their own
   request or an account or safety notice. Keep contact by email, in writing.
4. Use a strong unique password and two-step sign-in on the owner account,
   Supabase, Stripe, the hosting accounts and the support mailbox.
5. Keep "Confirm email" on in Supabase. Admin rights depend on the owner's
   email in the signed token, and are safe only while that setting is on
   (audit L3).
6. Do not give anyone else the owner login. If help is needed, take advice on
   a separate, limited account first.
7. Record each admin edit or deletion of someone else's account in the log in
   section 8.

DECISION NEEDED: whether anyone other than the operator will ever have admin
or dashboard access. Options: (a) no one, (b) named people, each recorded here
with what they can reach.

## 6. When a child or parent contacts support

Support is by email to the address in `SUPPORT_EMAIL`.

| Situation | What to do |
|---|---|
| A child asks about their own account | Answer plainly. Reply only to the account's email address |
| A child asks for their data or for deletion | Point to Settings ("Download my data", "Delete account"). If they cannot use it, do it for them after checking the request comes from the account's email |
| A parent asks for a copy of a child's data, or for deletion | Do not act on the parent's word alone. Check the request is linked to the account, for example by asking for it to be sent from the account's email, or by asking the child to confirm. REVIEW: data protection adviser on when a parent can act for a child of this age |
| A parent says a child paid without permission | Follow the refund decision in section 4. Cancel the subscription in Stripe |
| Someone says an account belongs to a child under 13 | Follow the decision in section 3 |
| A child tells you something that suggests they are at risk of harm | Do not investigate and do not promise secrecy. Reply kindly, and point them to a trusted adult and to a recognised helpline. If there is an immediate danger to life, contact the emergency services. Record it in the log. See the decision below |
| A request from the police or a court | Do not release anything until the request is in writing. REVIEW: solicitor |

DECISION NEEDED: the safeguarding response. Options: (a) write a short script
naming the helplines to signpost and when to call the emergency services, with
advice from a safeguarding professional, (b) add a line to the contact page
that Grade Lab is not a support service and where to get help. Both can be
done. The app has no user-to-user contact, so the main route for a disclosure
is the support mailbox.

DECISION NEEDED: target reply time for support. Options: a number of working
days the operator can keep to alone. The draft public pages leave this blank.

## 7. Data breaches

A breach is any loss, change, or unauthorised access to or disclosure of
personal data. Examples: the leaderboard table is scraped, the owner account
is taken over, an email is sent to the wrong person.

Pointer only: the ICO expects a reportable breach to be reported within 72
hours of becoming aware of it. Whether a breach is reportable, and whether the
people affected must be told, depends on the risk to them. The users are
children, which raises the stakes. REVIEW: data protection adviser. Agree the
procedure in advance, not during an incident.

Steps:

1. Write down the time you became aware. The clock starts then.
2. Contain it. Change passwords, revoke keys, switch off the feature, remove
   the policy.
3. Work out what data, how many people, and whether children are affected.
4. Take advice on reporting to the ICO and on telling users and parents.
5. Record it in the log below, including the reasons if it is not reported.
6. Fix the cause and update `DPIA.md`.

DECISION NEEDED: who to call for advice in a breach. Options: (a) name a data
protection adviser now and keep their details here, (b) use the ICO helpline.
Contact: [adviser name and contact details].

## 8. Incident log template

Keep the log outside the repository. It contains personal data.

| Field | Entry |
|---|---|
| Reference | |
| Date and time aware | |
| Date and time it happened, if known | |
| Reported by | |
| Type (breach, safeguarding, under-13 account, admin action, rights request, complaint) | |
| What happened | |
| Data involved | |
| Number of people affected; are any children? | |
| Immediate action taken, with times | |
| Advice taken, from whom | |
| Reported to the ICO? Date, reference, or reasons for not reporting | |
| People affected told? Date and how, or reasons for not telling | |
| Root cause | |
| Follow-up actions and dates | |
| Closed on | |

## 9. Review

Review this document before any feature that lets users see or contact each
other, before the leaderboard returns, and at least once a year.

- Reviewed by: ______________________
- Date: ______________________
