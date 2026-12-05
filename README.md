# Grade Lab

[![CI](https://github.com/callumtsungu200-coder/Grade-Lab/actions/workflows/ci.yml/badge.svg)](https://github.com/callumtsungu200-coder/Grade-Lab/actions/workflows/ci.yml)

A GCSE revision platform: flashcards, exam-style questions, auto-marked quizzes and official past papers, matched to each exam board's specification.

**Live:** [gradelab.netlify.app](https://gradelab.netlify.app)

![Grade Lab landing page](docs/landing.jpg)

<p>
  <img src="docs/home.jpg" width="32%" alt="Home screen on a phone: a greeting, progress across every flashcard and this week's study calendar">
  <img src="docs/subject.jpg" width="32%" alt="The Computer Science page: the OCR J277 specification, its topics and card counts, and tabs for cards, quizzes, exam questions and past papers">
  <img src="docs/flashcard.jpg" width="32%" alt="A Computer Science flashcard turned over to its answer, with Still learning and I know this buttons">
</p>

## Why I built it

I started Grade Lab as a flashcard app for the seven subjects I was revising myself. Most free revision tools are not matched to a specific exam board, and flashcard apps rarely know whether a fact is Higher tier only or for separate sciences only, so students waste time on content they will never be examined on. Grade Lab splits every subject the way the board's specification does.

## What's in it

| Subject | Specification | Topics | Flashcards |
| --- | --- | ---: | ---: |
| Mathematics | Edexcel 1MA1 | 40 | 770 |
| Biology | AQA 8461 | 24 | 902 |
| Chemistry | AQA 8462 | 45 | 867 |
| Physics | AQA 8463 | 39 | 885 |
| Computer Science | OCR J277 | 11 | 517 |
| Media Studies | Eduqas | 20 | 1,097 |
| History | Edexcel 1HI0 | 15 | 856 |
| English Literature | AQA 8702 | 14 | 507 |
| English Language | AQA 8700 | 21 | 319 |
| Business Studies | AQA 8132 | 30 | 565 |
| Citizenship Studies | Edexcel 1CS0 | 23 | 564 |
| Religious Studies | AQA 8062 | 59 | 1,343 |
| Spanish | AQA 8692 | 33 | 1,843 |

That is 11,035 flashcards, plus 5,298 exam-style questions across 12 subjects, each tagged with a target grade from 4 to 9. The figures come from the data files, and the test suite checks that every card and question is well-formed.

## Features

- **Flashcards** with tier filters (Higher tier, separate-science only), shuffle and keyboard shortcuts.
- **Spaced repetition.** Cards you know come back after 3, 7, 14, 30 and then 60 days; cards you're still learning come back the next day. Reviewing early doesn't push a card further out, so cramming a deck twice in one evening doesn't hide it for months.
- **Exam-style questions** grouped by grade, with self-marking, and **auto-marked quizzes**.
- **Past papers** from AQA, Edexcel, OCR, Eduqas and WJEC, shown in an in-app PDF viewer.
- **Accounts and sync.** Progress is saved in the browser and synced to the cloud when you sign in, with a merge that never overwrites newer progress.
- **Gamification:** XP, levels, ranks, a currency earned from real study activity, a shop and a global leaderboard.
- **Installable PWA** that works offline after the first visit.
- **A recommended next step.** The home page picks one thing to do from your own progress: cards due today, the topic you left off, or the one with the most cards still to learn (`src/recommend.ts`).
- **Subscriptions** through Stripe: one plan at 99p a month after a 14-day free trial that starts when you create an account. Without an account you can try the first flashcard in every topic.
- **Owner dashboard** for managing accounts.

## Tech stack

| Area | Technology |
| --- | --- |
| Front end | React 18, Vite 5, Motion, JavaScript migrating to TypeScript |
| Back end | Supabase (Postgres, auth, row-level security, edge functions) |
| Payments | Stripe Payment Links and a webhook edge function |
| Hosting | Netlify static hosting plus one Netlify Function |
| PDFs | pdf.js |
| Offline | vite-plugin-pwa (Workbox) |
| Bot protection | Cloudflare Turnstile |
| Tests and CI | Vitest, `tsc`, GitHub Actions |

## Architecture

```
Browser (React SPA, service worker)
 ├─ src/data/*.js, src/questions/*.js   all revision content, bundled with the app
 ├─ localStorage                          progress, spaced-repetition schedule, settings
 ├─ Supabase JS client ──► Supabase       auth, profiles, user_progress, leaderboard, past papers
 ├─ Stripe Payment Link ──► Stripe ──► supabase/functions/stripe-webhook ──► profiles.paid
 └─ /api/pdf ──► netlify/functions/pdf.mjs ──► exam-board servers
```

- **Content is code.** Each subject is a JavaScript module of topics and `[question, answer, tier]` cards. `src/subjects.js` registers the subjects and gives each card a stable id.
- **Progress lives on the device first.** Marks and schedules are written to `localStorage` straight away. When you're signed in, `src/progressSync.ts` merges the local copy with the single JSON row in `user_progress`. The merge is a pure function, so it is unit-tested.
- **Row-level security.** Every table is protected by policies in the `supabase-*.sql` files. The browser only ever holds the public anon key.
- **The PDF proxy** exists because exam-board sites block embedding and cross-origin requests, and iOS can't render PDFs in an iframe. The function only accepts the boards' own hostnames, so it can't be used as an open proxy. `vite.config.js` has a matching dev-server version.

```
src/
  App.jsx              app state, switching between views, sync
  components/          views (Dashboard, StudyView, QuizView, PastPapersView, ...)
  ui/                  shared building blocks: motion presets, progress indicators, the dithered brand fill
  models/              the isometric models: subjects, objects, shop avatars
  styles/              the stylesheet, one file per area (see "Design system")
  recommend.ts         picks the next thing to revise (pure, tested)
  dev/                 development-only previews, never shipped
  data/                flashcard decks, one file per subject
  questions/           exam-style question banks, one file per subject
  srs.ts               spaced repetition (pure helpers plus storage)
  progressSync.ts      local/cloud progress merge
  gamification.js      XP, levels and currency, derived from study activity
  supabaseClient.js    all database calls
  supabaseConfig.js    public project settings (URL, anon key, payment links)
netlify/functions/     PDF proxy
supabase/functions/    Stripe webhook
supabase-*.sql         database schema and policies
```

## Design system

The app is a board of tiles: a white page, soft grey sheets laid on it, near-black ink, and one brand gradient. The gradient is called Persimmon haze and runs from a cool grey haze through apricot to persimmon orange. It is drawn as an ordered dither, so up close it is flat squares of its five colours and not a smooth blend. One tile per screen wears it: the greeting on the home page, a subject's overview, the backdrop behind sign-in. Each subject has its own colour, used for its model and its rules. Green always means known and gold means still learning.

- `src/styles/tokens.css` holds every colour, size and timing as a CSS variable, for light and dark. There are three surfaces: `--bg` is the page, `--tile` is a sheet on the page, and `--bg-1` is anything raised or any control. The gradient's five stops are `--g1` to `--g5`.
- `src/styles/primitives.css` has the parts every screen is built from: buttons, chips, tiles, lists, dialogs, empty states and the four progress indicators (ring, meter, track, spectrum; React versions are in `src/ui/progress.tsx`).
- **The brand fill** is the class `.brandfill` with `<Dither />` (`src/ui/Dither.tsx`) as its first child. The class paints a smooth gradient straight away; the component then draws the 8×8 Bayer dither over it on a canvas, one canvas pixel per square, scaled up without smoothing. Nothing small is written on the dither itself: counts and buttons sit on white.
- Every other file in `src/styles/` styles one area of the app (`home.css`, `study.css`, `exam.css` and so on). A class is styled in exactly one file.
- **Models.** The pictures for subjects, streaks, gems, badges and shop avatars are isometric models built in code from one small kit of blocks (`src/models/`). The logo and the mascot (Orbi) are SVG components in `src/components/Logo.jsx` and `Mascot.tsx`. None of them needs a font or an image file.
- **The flashcard wall** on the landing page (`src/components/FlashWall.jsx`) is columns of real cards from the decks on one tilted sheet, each column drifting on a loop. It stays still for people who ask their device to reduce motion.
- Motion presets live in `src/ui/motion.tsx`. Animations are short, settle without bouncing, and are switched off under reduced motion.
- **App icons** in `public/icons/` are pictures of `public/brand/gradelab-icon.svg`, the logo on a white rounded square. The brand sheet (below) redraws all five in the browser, so no image library is needed. `public/brand` also has the logo as SVG and PNG, with dark lettering (`gradelab-logo`) and light lettering (`gradelab-logo-dark`).

### Development previews

Some screens need an account, a finished trial or a particular moment. Under `npm run dev` they can be opened directly:

- `http://localhost:5173/?gallery` lists them: sign-in, sign-up, password reset, the paywall, the locked-topic prompts, deck complete, the owner dashboard, every model (`?gallery=models`) and the brand sheet (`?gallery=brand`), which also has the button that redraws the app icons.
- `localStorage.setItem('gradelab-dev-full', '1')` gives the local build full access without signing in. Remove the key to go back to guest mode.

Neither is included in a production build.

## Running it locally

Requires Node 20+.

```bash
npm install
npm run dev          # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm test` | Unit and content tests (Vitest) |
| `npm run typecheck` | TypeScript check |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build |

The app runs without any environment variables. `src/supabaseConfig.js` points at the live Supabase project and only contains values that are designed to be public (the anon key, the Turnstile site key and the payment links).

### Using your own backend

1. Create a Supabase project and run `supabase-setup-all.sql` in the SQL editor.
2. Put your project URL and anon key in `src/supabaseConfig.js`.
3. To take payments, set up the Stripe webhook described below.

### Stripe webhook

`supabase/functions/stripe-webhook` keeps each account's `profiles.paid` flag in step with its Stripe subscription. It finds the account by the customer's email, ignoring case.

| Stripe event | `paid` becomes |
| --- | --- |
| `checkout.session.completed` | `true` |
| `customer.subscription.updated` | `true` if the subscription is `active` or `trialing`; `false` if it is `canceled`, `unpaid`, `incomplete_expired` or `paused`; unchanged if it is `past_due` or `incomplete`, because Stripe is still retrying the payment |
| `customer.subscription.deleted` | `false` |

Cancelling in the Stripe customer portal doesn't end a subscription there and then. It stays `active` until the period already paid for runs out, and only then does Stripe send `customer.subscription.deleted`. So a subscriber keeps access to the end of the period they paid for, as the terms promise.

To set it up:

1. Deploy the function:

   ```bash
   supabase functions deploy stripe-webhook --no-verify-jwt
   ```

2. Set these secrets in Supabase, under Edge Functions, Secrets (never in this repo):

   | Secret | Where it comes from |
   | --- | --- |
   | `STRIPE_SECRET_KEY` | Stripe dashboard, API keys. The function uses it to look up customers and subscriptions, so it has to be a working key from the same mode (live or test) as the webhook |
   | `STRIPE_WEBHOOK_SECRET` | The signing secret of the webhook endpoint from step 3 |

   `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to edge functions automatically.

3. In the Stripe dashboard, add a webhook endpoint for `https://<project-ref>.supabase.co/functions/v1/stripe-webhook` and subscribe it to these three events:

   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`

   An endpoint that only receives `checkout.session.completed` can give access but never take it away. If Stripe asks which payload style to send, choose Snapshot: the function reads the full event, not a thin one.

**Redeploying.** After any change under `supabase/functions/stripe-webhook/`, run the same command again:

```bash
supabase functions deploy stripe-webhook --no-verify-jwt
```

Keep the flag. Stripe's requests don't carry a Supabase login token, so without it Supabase turns them away before the function runs.

Then open the function's URL in a browser. It should answer `Webhook signature verification failed`, which shows the new code is live and reachable. A 401 instead means Supabase is asking for a login token again: switch off "Verify JWT with legacy secret" in the function's settings in the Supabase dashboard, because a redeploy can turn it back on.

Things to know:

- **Subscriptions that ended before this handling was deployed are not revoked retroactively.** Stripe has no more events to send for them, so those accounts keep `paid = true` until it is corrected by hand, in the owner dashboard or by setting `paid` to `false` on the account's row in the `profiles` table.
- **Accounts are matched by email.** The paywall pre-fills the account's email at checkout, but the customer can change it. If they pay with a different email, nothing is unlocked: the event is answered with `no_matching_account` and access has to be given in the owner dashboard. Changing the customer's email in Stripe to the account's email lets later events find it.
- **Access is only removed when no subscription is left.** Every Payment Link checkout creates a new Stripe customer, so before setting `paid = false` the function asks Stripe whether any customer with the same email still has an open subscription. A card that failed on the first try, or a duplicate subscription being cancelled, doesn't lock out someone who is still paying.
- **A customer deleted in Stripe can't be matched**, because the email is deleted with them. Set `paid` to `false` for that account by hand.
- **Each response says what was done** (`updated`, `kept`, `ignored`, `skipped` or `no_matching_account`), and Stripe shows it against the event's delivery. A bad signature gets a 400. If Stripe or the database can't be reached the function answers 500 and Stripe sends the event again later.

The rules are in `supabase/functions/stripe-webhook/access.ts`, a plain TypeScript module with unit tests in `src/stripeAccess.test.ts`.

### Deploying

`netlify.toml` contains the build command, the publish folder, the function directory and the SPA fallback. Connect the repository in Netlify and every push to `main` deploys. Dragging `dist/` onto Netlify also works, but it doesn't include the PDF function, so some past papers open in a new tab instead.

## Adding content

Open `src/data/<subject>.js`. Each topic has a `cards` array of `[question, answer, tier]`, where `tier` is `""` (everyone), `"HT"` (Higher tier) or a separate-science code such as `"BO"` (Biology only). Run `npm test` afterwards: the content tests fail on empty cards, duplicate ids and out-of-range grades.

## Known limitations

- All content is in one JavaScript bundle (about 1.2 MB gzipped), so the first load is heavy. The service worker caches it after that.
- The codebase is part JavaScript, part TypeScript. New modules are written in TypeScript.
- Religious Studies questions cover Christianity, Islam and the six themes, but not the other religions yet. Spanish has flashcards but no question bank yet.

## What's next

- Load each subject's content only when it's opened, to cut the first download.
- AI marking of written answers.
- Move the remaining JavaScript modules to TypeScript.
- Tests for the free-set allowance and the gamification maths.

## Contributing

Spotted a wrong answer or a typo in a card? Open an issue with the subject, the topic and the card text. For code changes, open a pull request; CI runs the type check, tests and build.

## Licence

No licence has been added yet, so the code isn't licensed for reuse. Exam-board names and past papers belong to their respective boards.
