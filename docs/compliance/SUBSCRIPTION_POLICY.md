# Subscription policy: internal record

Draft, 5 December 2026. Not legal advice. Must be reviewed before it is relied on.

This is the internal record behind the public subscription page
(`public/subscription.html`, a draft marked as not yet reviewed). It describes
the subscription as it is built. Sources: `AUDIT_REPORT.md` (5 December 2026)
and the code in the working tree on the same date: `src/trial.ts`,
`src/supabaseConfig.js`, `src/components/Paywall.jsx`, `src/App.jsx` and
`supabase/functions/stripe-webhook/`. Nothing was checked in the Stripe
dashboard, and the webhook has not been tested against Stripe (audit H1).

## 1. Price

| Item | Value | Where it is set |
|---|---|---|
| Price | £0.99 a month | The Stripe price behind the payment link. Shown in the app from `PRICE_MONTHLY` ("99p") |
| Billing period | Monthly, renewing until cancelled | Stripe |
| Minimum term | None | Stripe |
| Payment method | Stripe payment link (`STRIPE_PAYMENT_LINK_MONTHLY`) | `src/supabaseConfig.js` |
| Other plans | None | |

The price in the app is text. It must be kept the same as the Stripe price by
hand. Whether the price includes VAT, and whether VAT applies at all, is not
recorded. REVIEW: accountant.

## 2. The trial as built

- The trial is by account age. It is not a Stripe trial.
- It starts when the account is created (`created_at`) and lasts 14 days
  (`TRIAL_DAYS` in `src/trial.ts`).
- No card is asked for. Stripe is not involved until the user chooses to
  subscribe.
- Nothing is charged automatically when the trial ends. The account loses
  full access and sees the paywall.
- The first payment is taken on the day the user subscribes. This is true
  even if trial days remain: subscribing early does not delay the payment.
  The paywall says "99p is taken today and then every month on this date
  until you cancel."
- Guests with no account have no trial. They can open the first flashcard in
  each topic.
- Sets unlocked under the earlier free plan stay unlocked after the trial.
- The trial is checked in the browser only (audit H2). A new account gets a
  new trial.

The owner account always has full access. The operator can also set `paid`
or `plan` on any account from the owner dashboard, outside Stripe.

DECISION NEEDED: accept the browser-only paywall, or build server
enforcement. Options: (a) accept it as an honesty gate at 99p a month,
(b) serve paid content from the database behind a check on `profiles.paid`.
The audit calls (b) a large change.

## 3. Pre-contract information checklist

The Consumer Contracts Regulations 2013 Sch 2 lists the information a trader
must give before a distance sale. The audit records that this includes the
trader's identity, geographic address and email, and that the 14-day
cancellation right must be explained. The rows below are a working checklist.
The solicitor must check them against the text of the Schedule.
REVIEW: solicitor.

| Information | Shown on the paywall today | Shown on the draft subscription page | Missing |
|---|---|---|---|
| Main characteristics of the service | Yes: decks, quizzes, exam questions, every subject | Yes | |
| Trader's identity | No | Placeholder: "[Operator's full legal name]" | Yes. Audit H5 |
| Geographic address | No | Placeholder: "[Geographic address]" | Yes. Audit H5 |
| Email address | Yes: support address | Yes | Whether a telephone number is also needed: solicitor to confirm |
| Total price including taxes | Yes: 99p a month | Yes: £0.99 a month | Tax treatment not stated. REVIEW: accountant |
| Recurring cost per billing period | Yes | Yes | |
| When payment is taken | Yes: today, then monthly on this date | Yes | |
| Duration and how to end the contract | Yes: until you cancel; cancel online at any time | Yes | |
| Minimum term | Not stated | Yes: none | Minor |
| Right to cancel within 14 days, and how | Short line: "cancel within 14 days of subscribing for a refund" | Yes, with the email route | Model cancellation form: solicitor to confirm whether it must be offered |
| What happens if the service starts within the 14 days | No | No | Open. Depends on the service or digital content question in section 5 |
| Complaint handling | No | Refund requests section; reply time is a placeholder | Reply time |
| Legal duty to supply a service that conforms | No | Yes: Consumer Rights Act 2015 summary | Wording to confirm |
| Confirmation of the contract on a durable medium after the sale | Not by Grade Lab | Not applicable | Whether Stripe's receipt email is enough: solicitor to confirm |

The Electronic Commerce Regulations 2002 reg 6 also require the provider's
name, geographic address and email to be easily, directly and permanently
accessible. A sole trader using a business name must give their own name and
an address for service of documents (audit H5, citing the Companies Act 2006
ss.1200-1202).

- DECISION NEEDED: the name and address to publish. Options: (a) the
  operator's own name and home address, (b) the operator's own name and a
  service address. REVIEW: solicitor or REVIEW: accountant on whether a
  service address is acceptable. The audit says not to launch paid until this
  is done.
- DECISION NEEDED: the payment link is already live in
  `src/supabaseConfig.js`. Options: (a) leave it live while the items above
  are missing, (b) empty `STRIPE_PAYMENT_LINK_MONTHLY` until they are in
  place. With the link empty the paywall says subscriptions are not open yet.
  REVIEW: solicitor.

## 4. Cancellation routes

| Route | How | What happens |
|---|---|---|
| Stripe customer portal | Settings, "Manage subscription" (shown to paying users), or the link on the subscription page. Opens `STRIPE_PORTAL_LINK` | Stripe marks the subscription to end at the period end. It stays `active` until then, so access continues to the end of the paid month. Stripe then sends `customer.subscription.deleted` and the webhook sets `paid` to false |
| Email | To the support address, from the email used to pay | The operator cancels in the Stripe dashboard by hand |

Deleting the Grade Lab account does not cancel the subscription (audit M7).
The delete dialog says so and links to the portal. After deletion the
webhook finds no matching account and changes nothing; Stripe keeps charging
until the subscription is cancelled.

DECISION NEEDED: subscription handling on account deletion. Options:
(a) build a server function that cancels it, (b) block deletion while a
subscription is open, (c) keep the warning only.

The portal's settings (whether cancel is offered, and whether it is immediate
or at period end) are set in the Stripe dashboard and are unverified.

## 5. The 14-day statutory cancellation right

The audit records:

- The Consumer Contracts Regulations 2013 give a 14-day right to cancel a
  distance contract.
- If the cancellation information is missing, the period can extend by up to
  12 months (reg 31).
- For digital content, the right is lost only with express consent and
  acknowledgement (reg 37). The payment link does not collect either.
- The sources did not settle whether the app is a "service" or "digital
  content" for these rules.

The draft public page sets out the 14-day right and does not claim it is
waived. That is the cautious position.

REVIEW: solicitor on:

1. whether Grade Lab is a service or digital content;
2. what follows from that if a user cancels in the 14 days after using the
   app (full refund, or a reduced one);
3. whether a monthly renewal starts a new 14-day period;
4. the exact wording for the paywall and the subscription page;
5. whether a model cancellation form must be offered;
6. the capacity of under-18s to enter the contract (audit: "generally
   voidable").

DECISION NEEDED: until the solicitor answers, how to treat a cancellation in
the first 14 days. Options: (a) refund in full, whatever the use, (b) refund
in proportion to the days left. Option (a) is the safer choice at this price.

## 6. Refund handling procedure

Nothing in the code issues refunds. They are done by hand in the Stripe
dashboard.

1. A request arrives by email. Reply within [number] working days.
2. Find the customer in Stripe by the email they paid with. If the request
   comes from a different address, ask them to write from the paying address
   or to give details only the payer would know. Do not ask for card numbers.
3. Decide the type:
   - within 14 days of subscribing: follow the decision in section 5;
   - something was wrong with the service: put it right, or refund some or
     all, in line with the Consumer Rights Act 2015. REVIEW: solicitor for a
     disputed case;
   - a parent says a child paid without permission: follow the decision in
     `CHILD_SAFEGUARDING_AND_PRIVACY.md` section 4;
   - charged after deleting the account: refund the payments taken after the
     deletion date and cancel the subscription;
   - anything else: operator's discretion.
4. Refund to the original payment method in Stripe. The draft public page
   promises this within 14 days of the request for a statutory cancellation.
5. Cancel the subscription in Stripe if the user wants that. Check that the
   account's `paid` flag follows.
6. Reply to the user saying what was refunded and when to expect it.
7. Record the date, the amount and the reason. REVIEW: accountant on how
   refunds must be recorded.

DECISION NEEDED: the refund reply time, and whether goodwill refunds are
given outside the cases above. Options: a number of working days; (a) refund
on request at this price, (b) case by case.

## 7. Failed payments, as the webhook implements them

Rules in `supabase/functions/stripe-webhook/access.ts`:

| Stripe subscription status | Effect on `profiles.paid` |
|---|---|
| `active`, `trialing` | Set to true |
| `past_due` | No change. Stripe is still retrying, so access is kept |
| `incomplete` | No change |
| `canceled`, `unpaid`, `incomplete_expired`, `paused` | Set to false |
| Subscription deleted (`customer.subscription.deleted`) | Set to false |

Before access is removed, the webhook asks Stripe whether the same customer,
or any customer with the same email, still has a subscription that keeps
access. If so, access is kept.

How many times Stripe retries a failed payment, over how long, and what it
does afterwards (cancel, mark unpaid, or leave past due) are Stripe dashboard
settings. They are unverified. If Stripe is set to leave a subscription
`past_due` for good, access is never removed.

DECISION NEEDED: Stripe's retry settings. Options: (a) after the last retry,
cancel the subscription, (b) mark it unpaid. Both remove access. Leaving it
past due does not. Also decide whether Stripe emails the customer about a
failed payment.

## 8. How subscription status reaches the app

1. The paywall opens the payment link with the account's email pre-filled
   and the account id as `client_reference_id`.
2. The user pays on Stripe's page. Card details never reach Grade Lab.
3. Stripe sends events to the Supabase Edge Function `stripe-webhook`. The
   function checks the signature and rejects anything that fails (HTTP 400).
4. For a completed subscription checkout it reads the subscription's present
   status back from Stripe, then sets `profiles.paid` to true. It matches the
   account by `client_reference_id` first, then by a stored Stripe customer
   id, then by email.
5. The browser reads `profiles.paid` for the signed-in user. Users have no
   insert or update policy on `profiles`, so the browser cannot set it.
6. The browser never grants paid access from a redirect. Coming back from
   Stripe changes nothing by itself. The paywall has an "Already paid? Check
   again" button that reads `profiles.paid` again.

Depends on `supabase-hardening.sql` (the `stripe_customer_id` column and the
`stripe_events` table that stops an event being applied twice). It is in the
working tree and has not been applied. Without it the function still works,
matching by account id and email only. The function must be redeployed and
tested in Stripe test mode by the operator (audit H1, H3).

Known gap: if someone pays through a link with no account id, using an email
that matches no account, the webhook logs "no matching account" and nothing
is unlocked. The fix is by hand, from a support email.

## 9. Stripe account holder

The audit records Stripe Services Agreement s.1.2(b): account holders must be
13 or over, and a holder under 18 needs an adult representative.

This is about who holds the Stripe account that receives the money. The
Stripe account must be in the name of the person who legally runs Grade Lab,
with matching bank and tax details.

- REVIEW: solicitor on whether the Stripe account holder, the name published
  on the site, and the person who contracts with users are the same person.
- REVIEW: accountant on registration for tax as a sole trader and on how
  subscription income and Stripe fees are recorded.

## 10. Rules that are not yet in force

The Digital Markets, Competition and Consumers Act 2024 Part 4 Ch 2
(subscription contracts) is not yet in force. The audit records two dates: a
draft statutory instrument gives 1 January 2027, and an earlier government
statement said spring 2027.

Recheck the commencement date before launch, and again every month until the
rules are in force. Record the date checked here: ______________________.

When in force, the audit records that the rules will require:

| Requirement | Position today |
|---|---|
| Reminder notices before a trial converts to paid, and before renewals | The trial never converts automatically, so no conversion happens. Nothing sends renewal reminders |
| A renewal cooling-off period | Not provided for. The draft page covers only the first 14 days |
| An easy online way to cancel | The Stripe portal is an online route. Check it takes no more steps than signing up |

REVIEW: solicitor, once the final rules and date are known, on which duties
apply to a monthly contract at this price and what notices must say.

DECISION NEEDED: prepare now or wait. Options: (a) build renewal reminders
and a renewal cooling-off process before the rules start, (b) wait for the
final date and text. With a possible start of 1 January 2027, option (b)
leaves little time.

## 11. Stripe's trial reminder emails

Stripe can send trial reminder emails if this is switched on in Billing
settings (audit). It applies to Stripe trials. Grade Lab's trial is not a
Stripe trial, so the setting has no effect today.

The webhook already handles `trialing` and `paused`, so it would cope if the
trial were moved into Stripe later. That would also mean taking a card at the
start, or accepting that a trial with no card ends as `paused`.

DECISION NEEDED: Stripe email settings. Options: (a) switch on Stripe's
customer emails for receipts, failed payments and upcoming renewals,
(b) leave them as they are. They are unverified today. Switch on trial
reminders too if the trial ever moves into Stripe.

## 12. Statements on the public page that must stay true

| Statement | Depends on |
|---|---|
| 14-day trial, no card, starts at account creation | `TRIAL_DAYS`, `currentTrial` |
| Nothing is charged automatically when the trial ends | The trial staying outside Stripe |
| £0.99 a month, charged on the day you subscribe, then monthly | The Stripe price and `PRICE_MONTHLY` |
| Cancel in the portal or by email; access to the end of the paid month | Portal settings; `access.ts` |
| Access is kept while Stripe retries a failed payment, then ends | `access.ts`; Stripe retry settings |
| Deleting the account does not cancel the subscription | Section 4 decision |
| Price changes are notified by email first | No email system exists. Operator to confirm how |

## 13. Review

- Reviewed by: ______________________
- Date: ______________________
