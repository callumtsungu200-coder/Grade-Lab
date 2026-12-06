# Multi-board GCSE platform: development checklist

Started 5 December 2026. This file is the running record of the work to make Grade Lab follow each student's own exam board, tier and subjects. Update it whenever a step is finished or a decision changes.

Legend: `[x]` done and checked, `[~]` partly done (the note says what is missing), `[ ]` not started.

## Rules this work keeps to

- Three boards can be chosen: AQA, Pearson Edexcel, OCR. A subject appears under a board only if that board's own website lists it as a current GCSE.
- A deck in `src/data/` is written for one specification. It is shown only to students on that specification. Another board's deck is never shown in its place.
- Official material and Grade Lab's generated practice are labelled apart, in the data and on screen.
- Exam boards and worksheet sites do not allow their PDFs to be copied to or embedded in another site (checked 5 December 2026), so new Maths resources are links to the original.
- Nothing is deleted when a student changes board or removes a subject. Progress is stored per deck and stays.
- Preferences and Maths practice results live in their own table (`user_study`), never in the `user_progress` blob, because older cached copies of the app rewrite that blob wholesale.

## Stage 1: foundation

- [x] Audit of the existing app (architecture, auth, data, progress, payments, PDFs)
- [x] Verified subject and board matrix: 50 subjects, 126 qualifications, each with its specification code and official link (`src/catalogue/catalogue.ts`, tests in `src/catalogue/catalogue.test.ts`)
- [x] Per-subject board, qualification and tier model, with history of removed subjects (`src/catalogue/prefs.ts`)
- [x] Database table and row-level security, written as a migration file (`supabase-study.sql`)
- [ ] Migration applied to the live Supabase project (owner's step; the app works on the device alone until then)
- [x] Sync of preferences between device and account (`src/catalogue/useStudyPrefs.ts`)
- [x] First-run questions: subjects, then board and tier for each; skippable (`src/components/study/Onboarding.tsx`)
- [x] Settings section "Subjects and exam boards": add, remove, put back, change board, qualification and tier
- [x] App shows only the student's decks; chosen subjects with no deck are listed with their official specification
- [x] Combined Science separate from the three sciences; AQA Trilogy built from the science decks with separate-only cards hidden
- [x] Foundation tier hides Higher-only flashcards by default

## Stage 2: Mathematics

- [x] Question generator with independent answer checking (`src/maths/`): 53 topics (40 on Foundation), three difficulty levels, seeded so a worksheet number always gives the same questions. Each generator recomputes its answer a second way before a question is released.
- [x] Practice by topic: multiple choice, typed answers, written solutions marked by the student against a mark scheme, rising difficulty, timed and mixed-topic sets
- [x] Worked solutions: answer, steps, explanation, common mistakes, marks
- [x] Worksheet generator with a printable worksheet and a separate answer sheet
- [~] Question types the generator does not cover yet: anything needing a diagram or graph (transformations, constructions, loci, circle theorems, histograms, cumulative frequency, box plots, graph sketching), and proof. Vectors are written as (top, bottom) because there is no column layout.
- [x] Results by topic, with recommendations for what to practise next (`src/practice/progress.ts`)
- [x] Each board's exam structure, content areas, weightings and assessment objectives, from the specifications (`src/practice/mathsSpecs.ts`)
- [x] Links to each board's own past papers, mark schemes, sample papers and formulae sheets
- [ ] Embedded worksheet viewer: not built, because no source checked permits embedding. Revisit only with written permission from a source, or with Oak National Academy resources that carry the Open Government Licence.
- [ ] Topic-by-topic mapping to each board's reference codes (N1, A17, OCR 6.02d and so on). Practice topics are grouped under each board's content areas only.
- [ ] Maths flashcards for AQA 8300 and OCR J560 (the existing deck is Edexcel 1MA1)

## Stage 3: other subjects (not started)

No content has been written for any specification beyond the 13 existing decks. Each item below needs its content written from that board's specification and checked by a subject specialist before release.

- [ ] Sciences on Edexcel and OCR (Gateway and Twenty First Century), and AQA Synergy; required practicals and equations per board
- [ ] English Language and Literature on Edexcel and OCR (set texts differ)
- [ ] Computer Science on AQA and Edexcel
- [ ] French and German (AQA 8652/8662, Edexcel 1FR1/1GN1); Spanish on Edexcel 1SP1
- [ ] Classics: Latin J282, Classical Greek J292, Classical Civilisation J199, Ancient History J198 (OCR only; Latin and Greek set texts change every two years)
- [ ] Every other catalogue subject with no deck
- [ ] Past papers filtered by board for subjects with more than one deck (not needed while each subject has one deck)

## Known gaps and follow-ups

- Progress figures on the home and progress pages count every card in a deck, including cards hidden for Foundation or combined science students.
- Guests are not asked the first-run questions; they can choose subjects in Settings.
- The existing in-app past-paper viewer displays board PDFs through a proxy. AQA's copyright policy says its materials must not be reproduced on third-party websites. This predates this work and needs the owner's decision.
- The marketing copy (landing page, `index.html`) still says 13 subjects on one board each.

- The focus ring (`--ring` in `tokens.css`) and three light-theme colours (`.tag.is-known`, `.tag.is-none`, input borders) fall below WCAG contrast minimums. They are shared styles across the whole app, so they were left for a design decision.
- Maths access for unpaid accounts is limited in the browser only (three sample questions per set, no printing). The questions are generated in the browser, so this cannot be enforced on the server.
- Typed-answer marking does not check "simplest form": 142/80 is accepted where 1 31/40 is asked for.
- If the account copy of the subject choices cannot be reached on a new device, the first-run questions are shown and their answers replace the account copy once it can be reached (newest wins).
- The migration has not been run anywhere: there is no local Supabase on the build machine.

## Verification log

- 5 December 2026: `npm run typecheck` clean; `npm test` 39 files, 669 tests passed; `npm run build` succeeded. Checked in a browser at 320, 375 and 1280 pixels wide, light and dark: first-run questions, Settings section, subject filtering, Maths practice (all three question types, timed set, summary), worksheet preview and both print sheets, paper links, exam details.
