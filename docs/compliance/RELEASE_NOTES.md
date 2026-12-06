# Release notes: compliance and safety pass

5 December 2026. Not yet committed or deployed.

## For students

- A copy of your data: Settings, "Download my data".
- Deleting your account now also clears Grade Lab's data from the device, and
  the confirmation explains exactly what is removed and that a subscription
  must be cancelled separately.
- The subscribe screen now says what you pay, when, and how to cancel.
- New pages: terms, privacy, cookies, subscription and refunds, copyright,
  educational disclaimer, contact. Linked from every footer and from Settings.
- Maths: when a question asks for the simplest form, an unsimplified fraction
  is marked "right value, not simplest form" and loses the final mark. A
  decimal is not accepted where the question asks for a fraction.
- Clearer focus outlines, field borders and status tags.
- Choosing subjects on a new device no longer replaces the choices already
  saved to your account.

## For the owner

- Payments are matched to the account that started the checkout, not just to
  an email address. Repeated or late Stripe events are ignored. Needs
  `supabase-hardening.sql` and a webhook redeploy, then a test-mode run.
- The leaderboard table is closed while the feature is off (same SQL file).
- Security headers stop the site being shown inside another site's frame.
- Past papers are now plain links to the exam boards' own sites
  in a new tab. The in-app viewer, the PDF proxy and the offline PDF cache
  have been removed.
- A provenance register for every content file (`src/content/provenance.ts`).
- Audit documents in `docs/compliance/`.

## Not changed

- No visual redesign. Colours keep their hues.
- No data deleted, no content removed.
- No new packages.
- Nothing applied to Supabase or Stripe.

## Known gaps

See `AUDIT_REPORT.md` and `PRE_LAUNCH_CHECKLIST.md`.
