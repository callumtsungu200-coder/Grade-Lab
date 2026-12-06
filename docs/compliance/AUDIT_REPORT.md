# Grade Lab audit report

Date: 5 December 2026. Status: working document, not legal advice.

This report records what was found by reading the repository. Nothing was run
against the live Supabase project, the Stripe account or the hosting
dashboards, so their real settings are **unverified**. Where a finding says
"needs review", a person has to decide: the operator, or a UK solicitor, data
protection adviser or accountant as named.

"Fixed in code" means the change is in the working tree and tested there. It
is not committed, deployed or applied to any live service.

## Summary

| Severity | Count | Fixed in code | Partly fixed | Open |
|---|---|---|---|---|
| Critical | 1 | 0 | 1 | 0 |
| High | 9 | 4 | 2 | 3 |
| Medium | 14 | 8 | 3 | 3 |
| Low | 9 | 2 | 0 | 7 |
| Informational | 8 | - | - | - |

The one critical finding is the in-app past paper viewer, which copies exam
board papers through Grade Lab's own server. All three boards say in writing
that this is not allowed without permission.

## Critical

### C1. Exam board papers are copied and served from Grade Lab

- **Where:** `netlify/functions/pdf.mjs`, `cloudflare/worker.js`,
  `src/components/PaperViewer.tsx`, `src/pastPapersSeed.ts` (357 papers, 734
  links, 20 inserts), service worker cache in `vite.config.js`.
- **What:** the app fetches board PDFs on its own server, serves them from the
  Grade Lab address, caches them for 30 days, renders them inside a paid app
  and offers a download. `PastPapersView.tsx:187` tells users "Nothing is
  re-hosted", which is not true while the proxy exists. The marketing copy
  sells this ("opened inside the app").
- **Why it matters:** AQA: "AQA materials must not be reproduced on third party
  websites – in any format." Pearson: materials may not be "made available
  electronically in whole or in part without permission". OCR: material "shall
  not be commercially exploited in any way". English Language inserts also
  contain third-party literary extracts that the boards only license.
  Consequences range from a takedown demand to a claim for infringement.
- **Fix:** switch the viewer off and open papers on the board's own site in a
  new tab (links are allowed by AQA and not prohibited by Pearson; OCR asks
  that links point to its home page). Or get written permission from each
  board. **Done in code:** the viewer (`PaperViewer.tsx`), the proxy
  (`netlify/functions/pdf.mjs`), the dev proxy and the offline PDF cache have
  been deleted. Every paper is a plain link to the board's own site, and
  `/api/pdf` on the Cloudflare Worker answers 410 Gone. Still to do: deploy,
  purge the hosts' caches of proxied PDFs, and correct `marketing/` copy that
  says papers open inside the app.
- **Needs review:** yes. Operator decision now; solicitor if the viewer is to
  stay.

## High

### H1. Paid access was tied to an email address only. Fixed in code.

- **Where:** `supabase/functions/stripe-webhook/index.ts`, `src/components/Paywall.jsx`.
- **What:** the webhook matched a Stripe customer to an account by email. A
  subscriber who changed their email in Stripe's portal and then cancelled
  kept access for life. Paying with a parent's email never unlocked the
  account. Typing someone else's email at checkout unlocked theirs.
- **Fix made:** the payment link now carries the account id
  (`client_reference_id`). The webhook matches on that, then on a stored
  `stripe_customer_id`, and only then on email. Needs `supabase-hardening.sql`
  and a redeploy of the function, both by the operator, and a test in Stripe
  test mode. Not yet tested against Stripe.

### H2. The paywall and trial are enforced in the browser only. Open.

- **Where:** `src/App.jsx:252-256`, `src/trial.ts`.
- **What:** all flashcards and questions ship in the public JavaScript bundle.
  Anyone can read them or flip the access state, and a new account every 14
  days renews the trial.
- **Fix:** real enforcement means serving paid content from the database behind
  a check on `profiles.paid`. That is a large change. At 99p a month it is
  reasonable to accept this as an honesty gate. **Operator decision.**

### H3. Stale or repeated Stripe events could re-grant access. Fixed in code.

- No duplicate-event guard, and a late "active" event after a cancellation set
  `paid = true` again. Any checkout on the Stripe account (not only this
  subscription) granted access.
- **Fix made:** events are recorded in `stripe_events` and skipped the second
  time; before granting, the subscription's present status is read back from
  Stripe; only a subscription-mode, not-unpaid checkout counts.

### H4. No DPIA, and the privacy policy is out of date. Partly fixed.

- **Where:** `public/privacy.html`.
- **What:** the ICO says a service likely to be accessed by children must have
  a DPIA before launch. None existed. The published policy describes "AI
  marking" by Anthropic that is not in the code, says the leaderboard is
  running (it is off), names only Netlify as host (Cloudflare is also used),
  and does not mention Google Fonts, Turnstile or the new study table.
- **Fix made:** drafts of `DPIA.md`, `PRIVACY_POLICY.md` and the public page.
  They contain decisions only the operator can make (lawful bases, retention
  periods, identity and address). **Needs review by a data protection adviser.**

### H5. The operator's legal identity is not shown anywhere. Open.

- The Electronic Commerce Regulations 2002 reg 6 require the provider's name,
  geographic address and email to be "easily, directly and permanently
  accessible". The Consumer Contracts Regulations 2013 Sch 2 require the same
  before a sale. A sole trader using a business name must also give their own
  name and an address for service of documents. The site shows only a Gmail address.
- **Fix:** placeholders are in the legal pages. The operator must supply a name
  and address (a service address may be acceptable; **solicitor or accountant
  to confirm**). Not launching paid until this is done.

### H6. Cancellation rights are not explained before payment. Partly fixed.

- The 14-day cancellation right under the Consumer Contracts Regulations 2013
  is not mentioned at the point of sale. If cancellation information is
  missing the period can extend by up to 12 months (reg 31). The right is lost
  for digital content only with express consent and acknowledgement (reg 37),
  which the payment link does not collect.
- **Fix made:** the paywall now states price, trial length, first payment
  timing, renewal and how to cancel, and links to the subscription terms,
  which set out the 14-day right without claiming it is waived.
  **Solicitor to confirm** whether the app is a "service" or "digital content"
  and the exact wording.

### H7. Keyboard and screen reader users cannot see focus on several controls. Fixed in code.

- Focus ring contrast was 2.2:1 (needs 3:1), and selected segment buttons and
  the phone quiz button had no ring at all (WCAG 1.4.11, 2.4.7).
- **Fix made:** solid accent outline on every focused control.

### H8. Form field borders are nearly invisible. Fixed in code.

- Input border contrast 1.2 to 1.4:1 against a 3:1 requirement (WCAG 1.4.11).
- **Fix made:** new `--line-3` token for field borders (3.3:1 or better on
  every background, both themes).

### H9. Dialogs, drawer, flashcard and quiz marking fail for assistive technology. Open.

- Dialogs do not trap or return focus (`Paywall.jsx`, `UnlockSetModal.jsx`,
  `Settings.tsx:325`, `Profile.jsx:134`, `App.jsx:1649`); the closed phone
  drawer stays in the tab order (`shell.css:237`); the flashcard's
  `aria-label` hides its text from screen readers (`Flashcard.jsx:86-99`);
  quiz right/wrong is not announced and match tiles use colour alone
  (`QuizView.jsx`); single-key shortcuts cannot be turned off; several inputs
  have placeholder-only labels. Full list in `ACCESSIBILITY_AUDIT.md`.
- These are in screens that carry someone else's uncommitted work, so they
  were not rewritten in this pass. See the accessibility audit for the order
  to fix them.

## Medium

| # | Finding | Where | Status |
|---|---|---|---|
| M1 | PDF proxy allow-list too wide (`cdn.sanity.io` serves anyone's files; redirects followed; no size or type check) | `netlify/functions/pdf.mjs:12-56` | Fixed in code: the proxy is deleted |
| M2 | No security headers; the app can be framed (clickjacking on account deletion) | hosting config | Fixed in code: `public/_headers`. Full content security policy still to do |
| M3 | Leaderboard table readable by every signed-in user while the feature is "off" (user id plus real names of children) | `supabase-leaderboard.sql:19-37` | Fixed in SQL file (not applied) |
| M4 | Preferences on a new device could overwrite the account's saved choices | `src/catalogue/useStudyPrefs.ts` | Fixed in code, unit tested; not tested against a real database |
| M5 | Signing out or deleting the account left progress, activity and the guest name on the device | `src/App.jsx:514-542` | Partly fixed: deleting the account now clears the device. Sign-out does not, because self-made flashcards, Gems and the activity log exist only on the device and would be lost. A "Clear this device" button is an owner decision |
| M6 | No way for a user to get a copy of their data | - | Fixed in code: Settings, "Download my data" |
| M7 | Deleting an account does not cancel the Stripe subscription | `supabase-delete-user.sql:48-66` | Partly fixed: the dialog now says so and links to billing. Automatic cancellation needs a server function |
| M8 | Status tag text below 4.5:1 in the light theme | `tokens.css:91,95` | Fixed in code |
| M9 | "Simplest form" not enforced in maths marking | `src/maths/check.ts` | Fixed in code with tests |
| M10 | No per-item provenance on 11,035 flashcards and 5,298 questions | `src/data/*`, `src/questions/*` | Partly fixed: provenance register per content file. Authorship still to be confirmed by the operator |
| M11 | `biology.js` header says "Save My Exams depth" | `src/data/biology.js:1` | Open. Operator to confirm nothing was copied |
| M12 | In-copyright quotations in English Literature content | `src/data/english-literature.js`, `src/questions/english-literature.js` | Open. Short quotes with commentary; **solicitor to confirm** fair dealing position |
| M13 | No independent-platform disclaimer on the landing page or study screens | - | Fixed in code: footer and legal pages |
| M14 | Three student photos in the last commit with no credit or licence | `public/img/*.jpg` (deleted in the working tree) | Open until the deletion is committed and deployed |

## Low

| # | Finding | Where | Status |
|---|---|---|---|
| L1 | Hardcoded access password in the client bundle and git history; looks like a name and year | `src/auth.js:12`, `AdminDashboard.jsx:11` | Open. Operator to change; it cannot be removed from history without rewriting it |
| L2 | `handle_new_user` is `security definer` with no `search_path` | `supabase-payments.sql:24`, `supabase-admin.sql:20` | Fixed in SQL file (not applied) |
| L3 | Admin is decided by the owner's email in the signed token. Safe only while "Confirm email" is on in Supabase | several SQL files | Open. Operator to check the setting |
| L4 | `supabase/.temp/` not ignored by git | `.gitignore` | Fixed |
| L5 | Owner email and name, and a second email, are hardcoded in the client | `src/supabaseConfig.js:57-65`, `src/mockTopics.ts:7` | Open. Informational for the operator |
| L6 | 16 npm advisories, all in build and test tooling, none in shipped code | `npm audit` | Open. Upgrades need approval |
| L7 | Password minimum is 6 characters, checked in the browser only | `AuthGate.jsx:331` | Open. Raise in Supabase Auth settings; turn on leaked-password protection |
| L8 | Google Fonts loaded from Google on every page (IP address goes to Google) | `index.html:42-44` | Open. Self-hosting the fonts removes the transfer |
| L9 | CI actions pinned by tag, not commit | `.github/workflows` | Open |

## Informational

1. No analytics, advertising or tracking scripts. No cookies set by the app.
2. No AI or other external API is called by the code.
3. No service-role key, Stripe secret or webhook secret in the working tree or
   in 58 commits. No `.env` file was ever tracked.
4. No `dangerouslySetInnerHTML`, `innerHTML` or `eval` in the client.
5. Webhook signature is verified; logs carry Stripe ids only.
6. No date of birth, age, school or year group is collected. Profile pictures
   are built-in models, not uploads.
7. Maths questions are generated by code and labelled as generated.
8. No exam board logos anywhere.

## Personal data map

| Data | Where stored | Purpose |
|---|---|---|
| First name, last name, email, password hash | Supabase Auth, `profiles` | Account |
| Google account name (Google sign-in) | Supabase Auth | Account |
| Paid flag, plan, Stripe customer id (new) | `profiles` | Access |
| Card progress and review schedule | `user_progress`, device | Revision |
| Subjects, boards, tiers, maths results | `user_study` (not yet applied), device | Revision |
| Free set choices | `free_sets`, device | Access |
| Name, XP, level | `leaderboard` (feature off) | Leaderboard |
| Study activity log, settings, game state, picture choice, custom cards, guest name | Device only | Revision |
| Email and payment details | Stripe | Payment |
| IP address | Supabase, Cloudflare, Netlify, Google Fonts, Cloudflare Turnstile | Delivery, abuse prevention |

Device storage keys are listed in `PRIVACY_POLICY.md`.

## Third parties

| Provider | What it receives | Contract to hold |
|---|---|---|
| Supabase | All account and revision data | Data processing agreement; check the project region |
| Stripe | Email, account id, payment details | Stripe is a controller for payments; services agreement |
| Cloudflare (hosting, Turnstile) | IP address, requests | Data processing addendum |
| Netlify (second host, PDF function) | IP address, requests | Data processing agreement. Consider using one host only |
| Google (sign-in, fonts) | Google account sign-in; IP address for fonts | Google terms; fonts can be self-hosted |

## Legal sources checked on 5 December 2026

- AQA copyright policy and site terms; Pearson copyright policy and terms of
  use; OCR copyright policy and site terms.
- UK GDPR Art 8 (age 13, only where consent is the lawful basis); ICO
  Children's Code (15 standards); ICO guidance that a DPIA is required for
  services likely to be accessed by children; ICO data protection fee (tier 1
  £52; running user accounts is not an exempt purpose, so the fee is likely due).
- Consumer Contracts Regulations 2013 (Sch 2, regs 30, 31, 36, 37); Consumer
  Rights Act 2015 Part 1 Ch 3; Electronic Commerce Regulations 2002 reg 6;
  Companies Act 2006 ss.1200-1202.
- Digital Markets, Competition and Consumers Act 2024 Part 4 Ch 2
  (subscriptions): **not yet in force**. A draft statutory instrument gives
  1 January 2027; an earlier government statement said spring 2027. It will
  require reminder notices before a trial converts, online cancellation, and a
  renewal cooling-off period. Recheck before launch.
- PECR reg 6 as replaced on 5 February 2026: local storage is covered; storage
  needed to keep a user signed in is exempt from consent; saved preferences
  need clear information and a simple way to object.
- Stripe Services Agreement s.1.2(b): account holders must be 13 or over, and
  a holder under 18 needs an adult representative. Stripe can send trial
  reminder emails if switched on in Billing settings.

Points the sources did not settle: whether the app is a "service" or "digital
content" for cancellation rights; whether embedding (framing) a board PDF is
treated differently from copying (no board says it is allowed); the capacity
of under-18s to enter the subscription contract (generally voidable).
