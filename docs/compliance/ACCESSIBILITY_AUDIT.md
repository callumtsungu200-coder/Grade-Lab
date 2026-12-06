# Accessibility audit

Draft, 5 December 2026. Target: WCAG 2.2 level AA. Done by reading the source
and computing contrast from the colour tokens. No screen reader or automated
browser tool was run, so items marked "check" still need testing with NVDA and
VoiceOver, at 320px wide and at 200% zoom.

## Fixed in this pass

| Issue | Criterion | Before | After |
|---|---|---|---|
| Focus ring too faint | 1.4.11 | 2.2:1 (light), 2.4 to 2.8:1 (dark) | Solid accent: 4.1 to 4.8:1 (light), 4.7 to 6.6:1 (dark) |
| No focus ring on selected segment buttons and the phone quiz button | 2.4.7 | None | Global outline that component shadows cannot hide (`base.css`) |
| Input borders | 1.4.11 | 1.2 to 1.4:1 | New `--line-3`: 3.3 to 3.9:1 (light), 3.4 to 4.8:1 (dark) |
| Input focus halo | 1.4.11 | 1.2:1 | 2px solid accent |
| "Known" tag text, light theme | 1.4.3 | 4.23:1 | `--known` #11774a: 4.72:1 |
| "Not yet" tag text, light theme | 1.4.3 | 4.40:1 | `--danger` #c62828: 4.80:1 |
| Switch off-state | 1.4.11 | 1.2 to 1.3:1 | Track uses `--faint`: 4.6 to 5.0:1 |
| Delete account dialog had no role, name or field label | 4.1.2, 3.3.2 | - | `role="dialog"`, `aria-modal`, labelled heading, `label for`, error is `role="alert"` |

The hues are unchanged: the same green, red and persimmon, slightly deeper.

## Open, in order of importance

1. **Dialogs do not trap or return focus** (2.4.3, 2.1.1): `Paywall.jsx:21`,
   `UnlockSetModal.jsx:13`, `Settings.tsx` delete dialog, `Profile.jsx:134`,
   contact dialog in `App.jsx`. Fix: one shared hook modelled on
   `CommandPalette.tsx:65-69` with a Tab loop and Escape.
2. **Closed phone drawer stays in the tab order** (2.4.3, 2.4.7):
   `shell.css:237`. Fix: `visibility: hidden` when closed; move focus on open;
   `aria-expanded` on the menu button.
3. **Flashcard text hidden from screen readers** (4.1.2, 1.3.1):
   `Flashcard.jsx:86-99` has `role="button"` with an `aria-label` that replaces
   the card's text. Fix: remove the role and label, hide the back face with
   `aria-hidden`, add a visible "Flip" button. Check with NVDA and VoiceOver.
4. **Quiz marking not announced, and colour-only states** (4.1.3, 1.4.1):
   `QuizView.jsx:447-453, 561, 575`. Fix: a permanent `role="status"` line,
   `aria-pressed` on match tiles, text for wrong answers.
5. **Single-key shortcuts cannot be switched off** (2.1.4): `QuizView.jsx:191-219`.
6. **Placeholder-only labels** (3.3.2): `AuthGate.jsx:285-333`, `Gate.jsx:37`,
   `Settings.tsx:218`, `Profile.jsx:148`, `QuizView.jsx:528`. The password
   minimum is never stated.
7. **Toasts mounted with their text** (4.1.3): `Toast.jsx:18`, `Shop.jsx:69`.
8. **Tab lists without panels or arrow keys** (4.1.2): `AuthGate.jsx:262-268`,
   `Shop.jsx:56-58`.
9. **Looping animation with no pause** (2.2.2): landing page card wall and the
   mascot. Reduced-motion users are already covered.
10. **Page title never changes; focus does not move on page change** (2.4.2).
11. **No `<main>` landmark** on the landing, sign-in and gate screens (1.3.1).

These sit in screens that already carry other uncommitted work, so they were
left for a dedicated pass rather than mixed into this one.

## Checked and fine

Language attribute; zoom not blocked; autocomplete values; sign-in errors
announced; command palette focus handling; reduced motion honoured; heading
order; target sizes (smallest 26px); the new maths, onboarding and settings
screens (audited and fixed earlier); the legal pages (one h1, landmarks,
underlined links, readable at 320px).
