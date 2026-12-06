# Data protection impact assessment

Draft, 5 December 2026. Not legal advice. Must be reviewed before it is relied on.

This assessment follows the structure the ICO uses for a DPIA. Sources:
`AUDIT_REPORT.md` (5 December 2026) and the code in the working tree on the
same date. Live Supabase, Stripe and hosting settings are unverified, so every
"existing measure" below is a statement about the code and SQL files, not about
the live service.

## 1. Need for a DPIA

Grade Lab is a GCSE revision web app. Its users are typically aged 14 to 16.
The audit records ICO guidance that a service likely to be accessed by
children must have a DPIA, and that none existed (audit H4). This document is
that DPIA in draft.

It must be reviewed and signed before paid launch, and again before any of
these change: the leaderboard is switched on, a new provider is added, new
data is collected, or progress data is used for a new purpose.

REVIEW: data protection adviser on the whole document.

## 2. Description of the processing

### Nature

- Collection: at sign-up (first name, last name, email, password), or through
  "Continue with Google". During use: revision progress and choices.
- Storage: Supabase (Auth and the tables `profiles`, `user_progress`,
  `user_study`, `free_sets`, `leaderboard`) and the browser's local storage.
- Use: sign-in, saving and syncing progress, deciding access (trial or paid),
  showing levels, XP, gems and a daily goal.
- Sharing: with the providers in section 6. No data is sold. There is no
  advertising, analytics or tracking script (audit).
- Deletion: by the user in Settings, or by the operator. No scheduled deletion.

### Scope

- Data: see the data items table in `PRIVACY_POLICY.md` section 3.
- No special category data is asked for. Free-text flashcards written by the
  user stay on the device and could contain anything.
- Not collected: date of birth, age, school, year group, location, photos.
- Volume: number of accounts is not recorded here. Operator to add: ______.
- Duration: until the user deletes the account. No upper limit today.
- Geography: aimed at UK GCSE students. Provider locations are unverified.

### Context

- Most users are children aged 14 to 16. Some may be younger. No age is asked.
- The operator is a sole individual with full administrative access.
- Children may use shared school or family devices.
- Payment is £0.99 a month through a Stripe payment link, after a 14-day
  trial that needs no card.
- Users would reasonably expect a revision app to remember their progress.
  They may not expect names to be visible to other users, or data to remain on
  a shared device after sign-out.

### Purposes

1. Provide accounts and sign-in.
2. Save revision progress and show it back to the user.
3. Give access during the trial and to subscribers.
4. Keep the service secure (bot check at sign-up, logs).
5. Answer support requests.

Benefits: for the user, organised revision that follows them across devices.
For the operator, a small subscription income.

## 3. Consultation

| Who | How | Done? |
|---|---|---|
| Students in the age range | Not yet consulted. Suggested: ask a small group, with a parent's agreement, what they expect the app to keep and show | No |
| Parents or carers | Not yet consulted | No |
| Data protection adviser | Review of this DPIA | No |
| Providers (Supabase, Stripe, Cloudflare, Netlify, Google) | Read their agreements and settings | No |

DECISION NEEDED: whether to consult students and parents before launch.
Options: (a) a short informal consultation and a note of what was learned,
(b) record why consultation is not practical for a sole operator.

## 4. Necessity and proportionality

| Question | Assessment |
|---|---|
| Is each data item needed? | Email and password: yes, for accounts. First name: used for the greeting. Last name: needed only for a leaderboard that is off. Consider dropping it |
| Could the purpose be met with less? | Guests can use the app with no account, on the device only. Progress sync needs an account |
| Is the data accurate and up to date? | Users can change their name. Email changes go through the operator |
| Is retention limited? | No. See `DATA_RETENTION_POLICY.md` |
| Are users told clearly? | A draft public privacy page exists, marked as not yet reviewed. It must be written for the age range |
| How are rights supported? | Export and deletion are self-service in Settings. Others by email |
| Processors and transfers | Agreements and locations unverified. See section 6 |
| Function creep | Progress data is used only to show progress and suggest topics. No marketing use |

DECISION NEEDED: stop collecting last names. Options: (a) remove the field
from sign-up and stop saving the Google surname, (b) make it optional and
never show it to other users, (c) keep as now.

## 5. Lawful bases

No lawful basis has been chosen. Candidates and reasons are in
`PRIVACY_POLICY.md` sections 2 and 3: contract, legitimate interests, legal
obligation and consent.

DECISION NEEDED: the lawful basis for each processing purpose in section 2.
Options: the candidates named above. REVIEW: data protection adviser.

Points to weigh:

- Contract fits the core service. The capacity of under-18s to enter the
  subscription contract is unsettled (audit: "generally voidable").
  REVIEW: solicitor.
- Legitimate interests needs a written balancing test that gives weight to
  the fact that the users are children.
- UK GDPR Art 8 sets the age at 13 and applies only where consent is the
  lawful basis. Parental consent is not automatically required. It becomes
  relevant only if a purpose relies on consent and the child is under 13.
- If the leaderboard returns as an opt-in feature, consent is a candidate
  basis for it, and Art 8 would then apply to it.

## 6. Data sharing

| Recipient | What | Why | Agreement held? |
|---|---|---|---|
| Supabase | All account and revision data | Database and sign-in | Unverified. Check project region |
| Stripe | Email, account id, payment details | Payment. Stripe acts as a controller for payments (audit) | Unverified |
| Cloudflare | IP address, requests; Turnstile browser and device signals | Hosting, bot check | Unverified |
| Netlify | IP address, requests | Second host, PDF function | Unverified |
| Google | Sign-in data; IP address through Google Fonts | Sign-in, typefaces | Unverified |
| Other signed-in users | Leaderboard name, XP, level, rank | Only if the leaderboard is on. It is off | Not applicable |

No data is shared with exam boards, schools, advertisers or AI providers.

## 7. Risks

Likelihood: remote, possible, probable. Severity: minimal, significant,
severe. Residual risk: low, medium, high. These ratings are proposals for the
operator and adviser to confirm.

| # | Risk | Likelihood | Severity | Existing measures | Further measures | Residual risk |
|---|---|---|---|---|---|---|
| 1 | Children's names exposed through the `leaderboard` table. The policy in `supabase-leaderboard.sql` lets every signed-in user read every row (account id and name) even though the feature is off (audit M3) | Possible | Significant | Feature off in the app, so no new rows are written. Email addresses are kept out of names. `supabase-hardening.sql` removes the policies | Apply `supabase-hardening.sql` and verify. Delete existing rows. Do not rerun `supabase-leaderboard.sql` as it stands | Medium until applied; low after |
| 2 | Account takeover through weak passwords. Minimum is 6 characters, checked in the browser only (audit L7) | Possible | Significant | Turnstile on sign-up and sign-in. Google sign-in as an alternative | Raise the minimum in Supabase Auth settings. Turn on leaked-password protection. Confirm "Confirm email" is on | Medium |
| 3 | Shared school or family device. After sign-out, progress, the activity log, custom cards and the guest name stay in local storage and the next user can see them | Probable | Minimal to significant | Owner keys reset study preferences and maths results when a different account signs in. Deleting the account clears the device. The draft public page warns that signing out is not enough | DECISION NEEDED below: a "Clear this device" button. Consider resetting card marks on account change | Medium |
| 4 | Operator access to all accounts. The owner dashboard lists every profile and can edit names and emails, change access and delete accounts. Admin is decided by the owner's email in the signed token (audit L3). The operator also has full dashboard access at Supabase and Stripe | Remote | Severe | Row level security limits users to their own rows. Admin functions check the caller's email on the server | Confirm "Confirm email" is on. Use a strong unique password and two-step sign-in on the owner, Supabase, Stripe and email accounts. Follow the admin rules in `CHILD_SAFEGUARDING_AND_PRIVACY.md` | Medium |
| 5 | Payment by minors. A child can subscribe without a parent knowing. Stripe requires account holders to be 13 or over, and under-18s to have an adult representative (audit) | Possible | Minimal (99p a month) | The paywall and the draft subscription page tell under-18s to ask a parent or guardian. No card is needed for the trial. Nothing is charged automatically when the trial ends | REVIEW: solicitor on capacity and wording. A clear refund route for parents | Low to medium |
| 6 | Progress tracking as profiling. The app records what a child knows, their accuracy by topic, and a dated activity log | Probable (it is the core function) | Minimal | Used only to show the user's own progress and suggest topics. Not shared, not used for marketing. The activity log stays on the device | State this plainly in the public policy. Do not add other uses without updating this DPIA | Low |
| 7 | XP, levels, gems and a daily goal as nudge techniques. They may push a child to use the app more than is good for them. There are no hearts or lives, and nothing is lost for a missed day | Possible | Minimal | No punishing mechanics. No paid currency: gems are earned by study only. No push notifications or emails prompting a return. Daily goal is set by the user | Keep it that way. Do not use these mechanics to prompt payment or the sharing of more data. Record any new mechanic here first | Low |
| 8 | Transfers to third parties. Google Fonts receives the IP address of every visitor, including children (audit L8). Provider locations are unverified | Probable | Minimal | None | Self-host the fonts. Answer the transfer questions in `PRIVACY_POLICY.md` section 6 | Medium until fonts are self-hosted; low after |
| 9 | Retention without limit. Accounts of students who have left school stay for ever | Probable | Minimal to significant | User can delete the account | Decide periods in `DATA_RETENTION_POLICY.md`. Build the scheduled job | Medium |
| 10 | Account deletion leaves a live Stripe subscription. The user keeps paying for an account that no longer exists (audit M7) | Possible | Significant for the individual | The delete dialog says so and links to the Stripe portal. The draft subscription page says so | Build a server function that cancels the subscription on deletion, or check for one and block deletion until it is cancelled | Medium |
| 11 | Client-side-only paywall. All content ships in the public bundle and access state is decided in the browser (audit H2). A privacy risk only indirectly: it encourages throwaway accounts every 14 days, which adds stale accounts | Probable | Minimal | `profiles.paid` cannot be written by the browser | Accept as an honesty gate, or serve paid content behind a server check. Operator decision in the audit | Low |
| 12 | Hardcoded access password in the bundle and git history that looks like a name and year (audit L1) | Possible | Minimal | None | Change it. It cannot be removed from history without rewriting history | Low |
| 13 | A child types personal details into a custom flashcard or guest name | Possible | Minimal | Stored on the device only | A short hint beside the field | Low |
| 14 | No age check. A child under 13 can create an account | Possible | Depends on the lawful basis | The draft public page says under 13s must not create an account | See `CHILD_SAFEGUARDING_AND_PRIVACY.md` section 3 | Medium |

- DECISION NEEDED: add a "Clear this device" button for shared devices.
  Options: (a) add it in Settings and offer it at sign-out, with a warning
  that device-only data will be lost, (b) rely on the warning text.
- DECISION NEEDED: Google Fonts. Options: (a) self-host, (b) keep and disclose.
- DECISION NEEDED: subscription on account deletion. Options: (a) cancel
  automatically on the server, (b) block deletion while a subscription is
  open, (c) keep the warning only.
- DECISION NEEDED: accept the client-side paywall or build server
  enforcement (audit H2).
- DECISION NEEDED: accept each residual risk rated medium, or name the
  further measure and a date.

## 8. Children's Code: the 15 standards

The names below are the ICO's standard names as understood when this was
written. The audit records only that there are 15. Check the names and the
wording of each standard against the ICO's own page.
REVIEW: data protection adviser on every row.

| # | Standard | Assessment | Evidence |
|---|---|---|---|
| 1 | Best interests of the child | Partly met | No adverts, no tracking, no contact between users. Open: retention, shared devices, age-appropriate policy text |
| 2 | Data protection impact assessments | Partly met | This draft. Not reviewed or signed. No consultation yet |
| 3 | Age appropriate application | Not met | No age is asked or checked. The same settings apply to everyone, so the question is whether they are high enough for the youngest likely user |
| 4 | Transparency | Partly met | Draft public pages exist, marked as not reviewed. No just-in-time notices in the app. Operator identity is a placeholder (audit H5) |
| 5 | Detrimental use of data | Partly met | No marketing use. XP, gems and the daily goal need the check in risk 7 |
| 6 | Policies and community standards | Partly met | The public pages must match what the app does. Section 8 of `PRIVACY_POLICY.md` is the checklist |
| 7 | Default settings | Partly met | Leaderboard off by default. Nothing is visible to other users. Device data persists after sign-out by default |
| 8 | Data minimisation | Partly met | No date of birth, school or location. Last name is collected with no present use |
| 9 | Data sharing | Partly met | Sharing limited to providers. Agreements unverified. Google Fonts transfer is avoidable |
| 10 | Geolocation | Not applicable | No location data is collected. `public/_headers` sets a permissions policy that turns geolocation off |
| 11 | Parental controls | Not applicable | There are none. If any are added, the child must be told |
| 12 | Profiling | Partly met | Profiling is limited to the user's own revision progress and topic suggestions. It cannot be switched off because it is the service. Adviser to confirm this is acceptable |
| 13 | Nudge techniques | Partly met | No hearts, lives or loss for missed days. Paywall shows price and terms. Check that no wording pushes a child to subscribe or to give more data |
| 14 | Connected toys and devices | Not applicable | Web app only |
| 15 | Online tools | Partly met | Export and deletion are in Settings. No in-app way to report a concern other than the contact link. Tools are not yet written for the age range |

## 9. Actions before sign-off

| # | Action | Owner | Done |
|---|---|---|---|
| 1 | Apply `supabase-hardening.sql` and verify no leaderboard policy remains | Operator | |
| 2 | Delete existing leaderboard rows, if that is the decision | Operator | |
| 3 | Raise password rules and confirm email confirmation in Supabase | Operator | |
| 4 | Decide lawful bases and record them | Operator, adviser | |
| 5 | Decide retention periods | Operator, adviser, accountant | |
| 6 | Confirm provider agreements and transfer answers | Operator, adviser | |
| 7 | Self-host fonts or record why not | Operator | |
| 8 | Decide on subscription handling at account deletion | Operator | |
| 9 | Decide on the "Clear this device" button | Operator | |
| 10 | Pay the ICO fee if due | Operator | |

## 10. Sign-off

| Item | Name | Date | Notes |
|---|---|---|---|
| Measures approved by | | | |
| Residual risks accepted by | | | |
| Data protection advice provided by | | | |
| Summary of advice | | | |
| Advice accepted or overruled by | | | If overruled, give reasons |
| Consultation responses reviewed by | | | |
| This DPIA will be kept under review by | | | |
| Next review date | | | |

If any residual risk is still rated high after the further measures, do not
launch that processing without taking advice. REVIEW: data protection adviser
on whether the ICO must be consulted first.
