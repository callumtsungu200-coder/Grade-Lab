# Pre-launch checklist

Draft, 5 December 2026. Every line is something a person must do or decide.
Nothing here has been done for you: no commit, push, deploy, database change
or Stripe change has been made.

## Before any public launch (free or paid)

- [x] Past papers switched to links only.
- [x] In-app viewer, PDF proxy and offline PDF cache deleted from the code.
- [ ] Deploy that change, then purge each host's cache of proxied PDFs
      (they were cached for up to 30 days). The Netlify site no longer has a
      function; check its dashboard shows none after the next deploy.
- [ ] Correct the marketing copy (`marketing/`) that says papers open inside
      the app. OCR asks that links point to its home page: decide whether to
      change the 16 OCR links.
- [ ] Confirm how the flashcards and questions were written, file by file,
      and fill in `src/content/provenance.ts` (creator, status, date reviewed).
      Start with `biology.js` ("Save My Exams depth").
- [ ] Ask a solicitor about the English Literature quotations.
- [ ] Remove or replace the hardcoded access password in `src/auth.js` and
      `AdminDashboard.jsx`.
- [ ] Fill in every placeholder in the legal pages: your full name, a
      geographic address, response times, retention periods, Supabase region.
- [ ] Have the seven legal pages reviewed, then remove the "Draft" notice.
- [ ] Complete and sign the DPIA (`DPIA.md`). Record your lawful bases.
- [ ] Check whether you must pay the ICO data protection fee (self-assessment
      on ico.org.uk; tier 1 is £52) and register if so.
- [ ] Sign or accept data processing terms with Supabase, Cloudflare and
      Netlify. Check where the Supabase project is hosted.
- [ ] Decide on one host. Running both Cloudflare and Netlify doubles the
      processors you must list.
- [ ] Run `supabase-study.sql`, then `supabase-hardening.sql` (steps in
      `SUPABASE_SECURITY_AUDIT.md`). Run the three check queries afterwards.
- [ ] In Supabase Auth: confirm email is on; raise the minimum password
      length; turn on leaked-password protection.
- [ ] Test sync with two devices and two accounts on a test project.
- [ ] Run the two-account access tests in `SUPABASE_SECURITY_AUDIT.md`.
- [ ] After deploying, check the security headers are served
      (`curl -I` on the site should show `X-Frame-Options: DENY`).
- [ ] Fix the open accessibility items 1 to 6 in `ACCESSIBILITY_AUDIT.md` and
      test with a screen reader.
- [ ] Commit and deploy the deletion of the three uncredited photos in
      `public/img/`.
- [ ] Review the promo video that shows an AQA paper.

## Before taking payments

- [ ] Confirm who legally owns the Stripe account. Stripe requires the holder
      to be 13 or over, and a holder under 18 needs an adult representative.
      Ask an accountant about registering as a sole trader and tax.
- [ ] Show your name and address on the site and at checkout (required by
      the Electronic Commerce Regulations 2002 and the Consumer Contracts
      Regulations 2013).
- [ ] Have a solicitor confirm the cancellation and refund wording, and
      whether the app counts as a service or digital content.
- [ ] Redeploy the webhook, then in **Stripe test mode**: subscribe with the
      account's own email; subscribe with a different email; cancel; let a
      payment fail; resend an event from the dashboard. Check `profiles.paid`
      after each.
- [ ] In the Stripe customer portal settings, confirm customers can cancel
      online. Consider stopping them changing their email there.
- [ ] Check the Stripe product description, receipt and statement descriptor
      say "Grade Lab" and £0.99 a month.
- [ ] Decide the refund rule you will actually apply and how fast you reply.
- [ ] Recheck the start date of the new subscription rules (Digital Markets,
      Competition and Consumers Act 2024). When in force you must send
      reminder notices and offer a renewal cooling-off period.

## Suggested commits

Nothing is committed. Many files already carried earlier uncommitted work, so
these cannot be split perfectly; the grouping below is the closest clean cut.
Check `git diff` for each before committing.

1. **Multi-board catalogue and onboarding**: `src/catalogue/`,
   `src/components/study/`, `src/styles/catalogue.css`, `supabase-study.sql`,
   `docs/multi-board-checklist.md`.
2. **Maths practice engine and screens**: `src/maths/`, `src/practice/`,
   `src/components/maths/`, `src/styles/maths.css`.
3. **Payments hardening**: `supabase/functions/stripe-webhook/`,
   `src/stripeAccess.test.ts`, `supabase-hardening.sql`,
   `src/components/Paywall.jsx`.
4. **Privacy tools**: `src/deviceData.ts`, `src/deviceData.test.ts`, and the
   export and delete parts of `src/supabaseClient.js`, `Settings.tsx`, `App.jsx`.
5. **Legal pages**: `public/*.html`, `public/legal.css`, `public/_headers`,
   `vite.config.js`, Landing footer.
6. **Accessibility tokens**: `src/styles/tokens.css`, `base.css`,
   `primitives.css`, `settings.css`.
7. **Content provenance and compliance documents**: `src/content/`,
   `src/features.ts`, `docs/compliance/`, `.gitignore`.
8. The earlier design work in the remaining modified files (not part of this
   audit) as its own commit or commits.

Before the first commit: `git status` should show no `.env` file, and
`supabase/.temp/` should no longer be listed.
