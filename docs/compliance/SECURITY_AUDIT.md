# Security audit

Draft, 5 December 2026. Read-only review of the code and configuration. No
live system was tested. Findings and their status are in `AUDIT_REPORT.md`;
database detail is in `SUPABASE_SECURITY_AUDIT.md`. This file records what was
checked under each heading.

| Area | Result |
|---|---|
| Cross-site scripting | No `dangerouslySetInnerHTML`, `innerHTML` or `eval` in the client. React escapes all text. User-written flashcards stay on the device and are rendered as text |
| Cross-site request forgery | Not applicable in the usual sense: Supabase calls carry a bearer token, not a cookie. The webhook checks Stripe's signature |
| Authentication | Supabase Auth with email and password or Google. Cloudflare Turnstile on sign-up. Password minimum of 6 is too low and client-side: raise it in Supabase |
| Broken access control | Row level security on every table. Paid flag cannot be written by the browser. Leaderboard was open while off: fixed in SQL (not applied) |
| Direct object references | All reads and writes are filtered by `auth.uid()` in policies, not by ids from the browser |
| SQL injection | No SQL is built from user input. The webhook escapes `%` and `_` in email matching and validates the account id as a UUID |
| Secrets | None in the working tree or history. `.env` ignored. `supabase/.temp/` now ignored. A shared access password is hardcoded in the client (`src/auth.js:12`): change it |
| Dependencies | `npm audit`: 16 advisories (3 critical, 3 high, 9 moderate, 1 low), all in build and test tools (vitest, vite, workbox-build and their dependencies). None in code shipped to users. Upgrading needs approval |
| Redirects | OAuth and password reset use `window.location.origin`. No open redirect found |
| Rate limiting and abuse | Supabase's own limits and Turnstile. The PDF proxy has been deleted |
| Sessions | Supabase session in local storage, refreshed by the library. Sign-out revokes it |
| Clickjacking | Fixed: `public/_headers` sets `frame-ancestors 'none'` and `X-Frame-Options: DENY`. Check on the live host that the headers are served |
| Content security policy | Not set beyond `frame-ancestors`. A full policy must be tested on the live host with Supabase, Stripe, Google and Turnstile before it is enforced |
| Paywall | Enforced in the browser only. Accepted risk or a larger change: owner decision |
| Payments | Signature verified; duplicate events skipped; subscription state read back from Stripe before access is given; account matched by id. **Not yet run against Stripe test mode** |

## Still open

2. Browser-only paywall.
3. Hardcoded access password.
4. Full content security policy.
5. Build-tool advisories.
6. Supabase Auth settings: confirm email, password length, leaked-password protection.
7. Webhook changes untested against Stripe.
