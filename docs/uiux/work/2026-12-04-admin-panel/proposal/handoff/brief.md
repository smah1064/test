# Hand-over files for the 15 approved cards (task 2026-12-04-admin-panel)

Chief of staff's brief, 4 Dec 2026, 18:30 Cairo.

## Where we are

The owner answered tonight's sheet: **"For 1 to 15 do all ur recommendations"** (`../../owner-answers.md`, last
section). Cards 1 to 10, 12, 13: yes as drawn; 11: option A; 14: yes; 15: Catalogue, with every request visible to
Management. Cards 16 to 20 are not answered. **Nothing goes to the main chat until he says "send it"**; these files
are prepared so that it can go the moment he does.

## What a hand-over file is

One file per card, `proposal/handoff/cNN.md`: the body of a `[DESIGN]` issue for the main chat (account 1), which
builds, tests and releases. Its reader has not read the study, the sheet or our notes, and will build exactly what
the file says. Format: `docs/uiux/reference/handoff-to-main.md` (the body between the code fences), with these
points settled for this task:

- **Title line** first: `[DESIGN] Dashboard: <the change in plain words> (owner's yes, 4 Dec)`.
- **Approved by the owner:** his words above, the date, and the card's own question and recommendation as he saw
  them (from `../cards.md`, word for word), because his yes means exactly that text and those pictures.
- **Task:** `2026-12-04-admin-panel` · branch `uiux/design-work` · folder
  `docs/uiux/work/2026-12-04-admin-panel/proposal/` (card N of `cards.md`; pictures `sheets/card-NN*.png` and
  `img/cNN-*.webp`).
- **What is approved, and what is not:** the example screen as drawn; the rule under "Your yes also covers" as a
  rule only: **every other screen it reaches comes as its own picture and issue before it is built** (his rule of
  30 Nov; the sheet told him so). Copy the card's "Not covered" and "Changes something you approved?" lines: the
  main chat must know what of his earlier approvals this replaces (what, date, issue).
- **Screens, States, Words, Components and tokens:** from `../ux.md` (the spec written before the pictures), then
  corrected by everything that came after, in this order of authority: `../cards.md` (the approved text) >
  `../qa.md` (the review, its confirmation section and its "spec follow-ups") > `../rulings.md` > the designers'
  notes (`../notes-1.md` to `notes-3.md`: what the real page has, selectors, existing classes and keys) >
  `../ds.md` and `../ds-check.md`. Where `ux.md` says something the later files changed, the later file wins and
  the hand-over file carries only the final version. Words: a table `key · English · Arabic`, new keys marked NEW,
  changed keys with their old text, reused keys named; check each key against `public/js/i18n*.js` (grep) so no
  existing key is reported as new. States: empty, loading, error, success and each role that sees the screen;
  where a state was not drawn, say "not drawn: as the page does today" or describe it in words.
- **Pictures:** list the files for the card (phone Arabic exist; computer Arabic and phone English are being drawn
  now as `img/handoff/cNN-after-1366-ar.webp` and `cNN-after-360-en.webp`: name them; the chief of staff checks
  they exist before sending).
- **QA verdict:** "pass with fixes; all fixes applied; confirmation: pass (`qa.md`)", plus any row of `qa.md` that
  concerns this card's build (for example 9.6).
- **For the main chat to decide or check:** server behaviour the design assumes (who may press what, what a
  filter counts, what happens on a failed save), data it needs, tests worth adding, known faults on the same
  screen that are NOT part of this design (name the fault and say it is on the faults list or in #279), and
  anything uncertain. Never ask the main chat to build something the owner has not seen.

His standing rules bind every file (prepayment only; no printing in house; «المطبعة / الورشة» for makers, «مورد»
only for sellers; blanks «خامات سادة», production supplies «مستلزمات إنتاج», packaging «تغليف» never under one word;
ready-made pieces only as returned items; nothing made without an order; the two protected Management accounts;
«الإدارة», «العميل», «الموقع»). No secrets, no real people's details, no invitation code or link. Short, plain
English; Arabic interface words in «».

Write only `proposal/handoff/cNN.md` for your cards. No edits to `src/`, `public/`, `docs/uiux/reference/` or the
sheet; no commit, push or posting; never the live site; no paid tools. You do not need to run the dashboard: read
the code (grep) where a state or a key must be checked.
