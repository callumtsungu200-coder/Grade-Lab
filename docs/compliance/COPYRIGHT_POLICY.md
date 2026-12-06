# Copyright policy

Draft, 5 December 2026. Not legal advice. Must be reviewed before it is relied on.

This is the internal policy on what content Grade Lab may hold and show. The
public page is `public/copyright.html`. Sources: `AUDIT_REPORT.md` (5 December
2026), which records what the exam boards' policies said on that date, and the
content register in `src/content/provenance.ts`. No legal claim here goes
beyond the audit.

## 1. Grade Lab's original material

Grade Lab's own flashcards, questions, mark points, explanations, generated
maths questions, illustrations, design and code are intended to belong to the
operator.

That is only true for material the operator wrote, or holds the rights to.
Today the register marks almost every content file as "unconfirmed": the file
does not record who wrote it or how (audit M10). Until the operator confirms
authorship file by file, ownership is a claim, not a recorded fact.

- DECISION NEEDED: the name to state as the owner of Grade Lab's content.
  Options: the operator's own name, or a business name with the operator's
  name beside it. The public page has a placeholder. REVIEW: solicitor.
- DECISION NEEDED: the terms on which others may use Grade Lab's content.
  Options: (a) personal revision only, as the draft public page says,
  (b) a stated licence for teachers and schools.
- REVIEW: solicitor on who owns AI-assisted drafts and what the public page
  may say about them.

## 2. Third-party intellectual property

Grade Lab does not own, and must not copy:

- exam board question papers, mark schemes, inserts, examiner reports and
  specifications;
- textbooks, revision guides and other revision sites;
- set texts, poems and other literary works that are still in copyright;
- third-party literary extracts inside English Language inserts, which the
  boards only license (audit C1);
- school materials, such as revision slides;
- photographs, typefaces and icons without a licence that covers this use.

Facts are different from text. A specification code, a topic name or a
scientific fact can be stated in Grade Lab's own words. The wording of a
board's specification, question or mark scheme cannot be pasted.

## 3. How exam boards are referred to

- Use a board's name and specification code only to identify which course a
  piece of content is for, for example "AQA GCSE Biology (8461)".
- Do not use exam board logos. None are used today (audit, informational 8).
- Do not use a board's colours, typefaces or page layout in a way that
  suggests an official product.
- Do not use words that suggest approval, such as "official", "endorsed" or
  "approved", about Grade Lab's own content.
- Generated maths questions are labelled as generated and are not presented
  as exam board questions (audit, informational 7).

This exact sentence must appear in the site footer and on the legal pages
(audit M13):

> Grade Lab is an independent educational platform and is not affiliated with, endorsed by, or officially connected to AQA, Pearson Edexcel or OCR.

The app also holds content and paper links for WJEC Eduqas (Media Studies).
The sentence does not name WJEC Eduqas.

DECISION NEEDED: WJEC Eduqas. Options: (a) add WJEC Eduqas to the disclaimer
and have its copyright policy checked, (b) remove WJEC Eduqas content and
links until that is done. The audit did not check WJEC's policy.
REVIEW: solicitor.

## 4. What the boards' policies say

From the audit only. The audit read each board's copyright policy and site
terms on 5 December 2026. Recheck the boards' own pages before relying on any
line.

| Board | What the audit records | Linking |
|---|---|---|
| AQA | "AQA materials must not be reproduced on third party websites – in any format." | Links are allowed |
| Pearson (Edexcel) | Materials may not be "made available electronically in whole or in part without permission" | Links are not prohibited |
| OCR | Material "shall not be commercially exploited in any way" | OCR asks that links point to its home page |
| WJEC Eduqas | Not checked in the audit | Not checked |

The audit did not settle whether showing a board's PDF in a frame is treated
differently from copying it. No board says it is allowed.

## 5. Open critical issue: the in-app past paper viewer

Audit finding C1. Status: open.

What the app does today: it fetches board PDFs on its own server
(`netlify/functions/pdf.mjs`, `cloudflare/worker.js`), serves them from the
Grade Lab address, caches them for up to 30 days in the service worker, shows
them inside a paid app and offers a download. `src/pastPapersSeed.ts` holds
357 papers, 734 links and 20 inserts. Option (a) below was taken in December 2026: the viewer and the proxy were
deleted from the code and papers are now links only. That change still has to
be deployed, and the hosts' caches purged.

Why it matters: all three boards say in writing that this is not allowed
without permission. The audit puts the consequences between a takedown demand
and a claim for infringement. The marketing copy also sells the feature
("opened inside the app"), and the audit found a line in
`PastPapersView.tsx` telling users nothing is re-hosted, which is not true
while the proxy exists.

DECISION NEEDED: the past paper viewer. Options:

| Option | What it means | Notes |
|---|---|---|
| (a) Links only | Taken, December 2026. Papers open on the board's own site in a new tab. Remove the proxy function, the `past-papers` cache and the marketing claim | Matches AQA's and Pearson's position on links as the audit records it. OCR asks for links to its home page, so deep links to OCR papers still need a decision. Also removes audit finding M1 |
| (b) Written permission | Ask AQA, Pearson and OCR (and WJEC Eduqas) in writing for permission to display their papers in a paid app. Keep the viewer off until each one agrees, and keep each permission on file | The audit report gives no contact addresses. Use the permissions contact on each board's own copyright page: [AQA contact], [Pearson contact], [OCR contact], [WJEC Eduqas contact]. REVIEW: solicitor if the viewer is to stay |
| (c) Leave as now | Not recommended. The risk in the audit stands |

DECISION NEEDED: OCR links. Options: (a) link only to OCR's home page, as OCR
asks, (b) ask OCR for permission to deep link, (c) remove OCR paper links.

Until the decision is made, do not add papers, and do not describe the viewer
in new marketing material.

## 6. Complaint and takedown procedure

Public contact: [copyright contact email]. Postal address for notices:
[address for service]. Both are placeholders until the operator's identity is
published (audit H5).

1. Anyone may report material by email. Ask for: who they are and how to
   reach them; the work concerned; where it appears on Grade Lab; and a
   statement that they own the work or act for the owner.
2. Acknowledge within [number] working days.
3. Remove the material, or switch off access to it, while it is checked. Do
   this within [number] working days of the report. For a report from an exam
   board about papers, remove the links to that board's papers at once.
4. Check the material against the register and the review record in section 7.
5. Decide within [number] working days: remove for good, restore, or restore
   in a changed form. Tell the person who reported it what was decided and why.
6. Record the report: date, who, what, action, dates, outcome. Keep the
   record for [retention period].
7. If the report threatens legal action, or comes from a solicitor, do not
   argue the point by email. REVIEW: solicitor.
8. If the same source produces a second valid report, review every file from
   that source.

DECISION NEEDED: the response times in steps 2, 3 and 5, and how long reports
are kept. Options: times a sole operator can keep to, for example 2, 2 and 10
working days.

## 7. Content review procedure

Follow this before any content is added or changed. Record the answers in
`src/content/provenance.ts`. A test fails if a content file has no entry.

Before adding content, record:

| Question | Register field |
|---|---|
| Who wrote it? | `creator` |
| What is the source? | `source` |
| Is it original, generated, AI-assisted, adapted or linked? | `status` |
| If adapted or third-party: what permission or licence is held? | `licence` |
| Which exam board? | `examBoard` |
| Which specification reference? | `specification` |
| What date was it reviewed, and by whom? | `reviewed` |

Rules:

1. Never paste from past papers, mark schemes, examiner reports, textbooks,
   revision guides or other revision sites. This includes single questions,
   mark scheme phrases and diagrams.
2. Write from the specification's list of what must be known, in Grade Lab's
   own words and structure.
3. Do not model a set of cards on another site's page order or headings.
4. Quotations from set texts must be short, must be the minimum needed, and
   must come with Grade Lab's own commentary. Record the text and edition.
   The fair dealing position has not been confirmed. REVIEW: solicitor.
5. AI-assisted drafts are not assumed to be free of copyright issues. A
   person must check each draft for accuracy against the specification, and
   for closeness to existing protected text, for example by searching
   distinctive sentences. Mark the file `ai-assisted`.
6. Adapted material needs written permission or a licence before it ships.
   Keep the permission on file.
7. Images, typefaces, icons and sounds need a recorded licence. Photographs
   of people need a licence and, where a person can be recognised, a record
   that they agreed.
8. If the answer to any question is unknown, the status is `unconfirmed` and
   the item is on the review list in section 8.
9. Set `reviewed` only when a person has checked the file against this
   procedure. Do not set it in bulk.

DECISION NEEDED: who may add content. Options: (a) the operator only,
(b) named contributors, each with a written agreement that gives the operator
the rights. REVIEW: solicitor for option (b).

## 8. Content inventory

Counts are from the audit. Status is from `src/content/provenance.ts`. Every
entry has `reviewed: null`: nobody has reviewed any file yet.

| Content | Where | Size | Status | Needs review? |
|---|---|---|---|---|
| Flashcards, 15 files | `src/data/*` | 11,035 cards | Unconfirmed | Yes. Operator to confirm authorship of each file (audit M10) |
| Exam-style questions, 12 files | `src/questions/*` | 5,298 questions | Unconfirmed | Yes. Same |
| Biology flashcards | `src/data/biology.js` | Part of the above | Unconfirmed | Yes. The header says "Save My Exams depth". Operator to confirm nothing was copied from that site (audit M11) |
| English Literature cards and questions | `src/data/english-literature.js`, `src/questions/english-literature.js` | Part of the above | Unconfirmed | Yes. In-copyright quotations with commentary. REVIEW: solicitor on fair dealing (audit M12) |
| English Language questions | `src/questions/english-language.js` | Part of the above | Unconfirmed | Yes. The file states every reading extract is original. Operator to confirm |
| Religious Studies cards | `src/data/religious-studies.js` | Part of the above | Unconfirmed | Yes. Short scripture quotations; the translation is not recorded |
| Media Studies sets; Spanish vocabulary | `src/data/media-studies-sets.js`, `src/data/spanish-vocab.js` | Part of the above | Unconfirmed; register says treat as AI-assisted | Yes. Headers say "Generated from validated chunks" |
| Media Studies cards | `src/data/media-studies.js` | Part of the above | Unconfirmed | Yes. Eduqas specification code not stated in the file |
| Maths practice questions | `src/maths` | Generated by code | Generated | Low. Labelled as generated |
| Past paper links | `src/pastPapersSeed.ts` | 357 papers, 734 links, 20 inserts | Linked | Critical while the viewer is on. See section 5 |
| Qualification catalogue | `src/catalogue` | Titles, codes, links | Original (facts) | Low |
| Mock topic checklist | `src/mockTopics.ts` | Shown to one account | Adapted from a school's revision slides | Yes. Remove before wider release or get the school's permission |
| Three student photographs | `public/img/*.jpg` | In the last commit; deleted in the working tree | No credit or licence recorded | Open until the deletion is committed and deployed (audit M14). They remain in git history |
| Typefaces (Geist, Geist Mono, Nunito) | Loaded from Google Fonts in `index.html` | 3 families | Licence not recorded in the audit | Yes. Record the licence of each |
| Profile pictures and illustrations | Built-in models | Not counted | Not in the register | Yes. Operator to confirm they are original |
| Quiz sounds | `src/sounds.ts` | Made in the browser by code | No audio files | No |
| Exam board logos | None | 0 | Not used | No |

DECISION NEEDED: what to do with unconfirmed files before paid launch.
Options: (a) the operator confirms authorship of every file and records it,
(b) launch with confirmed files only and hold the rest back, (c) launch as it
is and accept the risk. REVIEW: solicitor for option (c).

DECISION NEEDED: the three photographs in git history. Options: (a) leave
history as it is once the files are removed from the live site, (b) rewrite
history to remove them. Option (b) is disruptive and cannot be undone.

## 9. Review

Review this policy when a board is added, when the past paper decision is
made, and at least once a year. Recheck each board's policy at the same time.

- Reviewed by: ______________________
- Date: ______________________
