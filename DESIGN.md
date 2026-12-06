# Grade Lab design system

This is Grade Lab's locked design system. Design skills that look for a `DESIGN.md` (Hallmark, Impeccable) keep to it, and so should anyone changing the interface. The styles live in `src/styles/`: tokens, base and primitives, then one file per area of the app. Each class is styled in exactly one file.

## Product

- **Who:** GCSE students in England, mostly 14 to 16, revising on a phone first and a laptop second.
- **What:** flashcards, exam-style questions with mark schemes, and quizzes that mark themselves, for 13 subjects. Each subject follows one exam board's specification (listed on the landing page, from `src/subjects.js`).
- **Price:** 99p a month after a 7-day free trial. Nothing punishes a wrong answer: no hearts, lives or waiting.
- **Data:** the app shows only real data. That means the student's own progress, and counts taken from the content and rounded down.

## The look

The app is a board of big rounded tiles on a white page, with soft grey sheets, near-black ink, pill buttons and one brand gradient.

- **Colour.** The brand gradient is Persimmon haze: `#c4ccd3 #d3bfb8 #e0a690 #e28157 #d55530` (`--g1` to `--g5`). It is drawn as an 8x8 Bayer dither (`.brandfill` with `<Dither />`). A screen has at most one gradient tile and one ink tile. Green (`--known`) means known and gold (`--learning`) means still learning. Each subject has its own colour (`--subj`), which shows in its model and its progress.
- **Surfaces.** `--bg` is the page and `--tile` is a sheet laid on it. `--bg-1` is for anything raised off a sheet, and for every control.
- **Type.** Geist is used for everything. A heading has one weight and one colour. Labels use the same face a step smaller (12 to 13px), in sentence case and untracked. Figures that line up use tabular numerals (`font-variant-numeric: tabular-nums`). Geist Mono is only for keys (`kbd`) and code.
- **Corners.** Use one radius per nesting level: tiles `--radius-tile` (28px), rows inside them `--radius-xl` (22px), small chips 5 to 8px.
- **Art.** Art is flat isometric models built in code (`src/models/`), with flat fills, a small fixed palette and even line weights. Never use gloss, glows, soft gradients, faces on objects or icons that look like emoji. Orbi stays faceless.
- **Motion.** Motion is quick and settles without bouncing. On the landing page, the hero enters once on load and the flashcard wall drifts. Nothing else moves on its own, and no content waits for the scroll before it appears. Motion that answers a tap (flip, mark, confirm) is welcome. Every animation has a `prefers-reduced-motion` fallback.

## Rules

These rules come from five guides against generic AI-made design: Anthropic's frontend-design skill, taste-skill, Hallmark, Impeccable and no-ai-slop. They are narrowed to what fits Grade Lab.

### Type and labels

- No eyebrows: no small label above a heading that only repeats or decorates it. A label that carries information, such as why a topic is next, is fine.
- No tracked capitals, small caps or monospace labels.
- Never pick out one word in a heading with colour, weight or italics.

### Structure

- No middle-dot meta strings ("A · B · C"). Join short facts with commas, or set them apart with space (`.meta-row`).
- No arrows glued to button or link text. A chevron at the end of a list row is fine, because it shows that the row opens.
- No numbered markers unless the content is a sequence. Spec topic codes such as 1.1 are a sequence.
- Never put a card inside a card. Avoid identical tiles with an icon over each heading: a tile leads with its words, and its model is its picture.
- Show the product, never stock photographs. Use panels built from the app's own parts (`PhoneMock`, the landing page panels) or the models.
- Never invent a number, quote, review, logo or claim.

### Copy

- Write in sentence case with plain verbs and the active voice. A button says what happens ("Start 7-day free trial"), and an action keeps its name all the way through a flow.
- Interface copy has no em dashes. Ranges take an en dash (grades 4–9).
- Cut stock phrases and puffery such as "everything you need", "done properly", "real depth", "seamless", "unlock" or "level up". If a sentence could sit on any other product's site, cut it or make it specific.
- An error says what happened and what to do next, without apologising. An empty state points to the next action.

### Every screen

- Every colour and font goes through a token in `tokens.css`.
- Never use `transition: all`. Animate `transform` and `opacity`.
- Use `overflow-x: clip` on `html` and `body`, never `hidden`.
- Every control has a visible `:focus-visible` ring.
- App body text is at least 14px, landing page body text at least 16px, and labels at least 12px.
- Design mobile first. The layout is one column at 390px, nothing is wider than the screen at 320px, and touch targets aim for 44px.

## Choices that look like tells but are the brief

The guides flag some of the following as AI defaults. The owner chose them, so they stay:

- the persimmon accent and the Persimmon haze gradient (the owner supplied the swatch);
- the bento board of rounded tiles and pill buttons (taken from a reference the owner chose);
- the tilted, drifting wall of real flashcards on the landing page.
