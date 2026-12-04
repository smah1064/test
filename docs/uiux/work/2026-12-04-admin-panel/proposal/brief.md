# Tonight's sheet: the proposal for the owner (task 2026-12-04-admin-panel, steps 4 and 5)

Chief of staff's brief, 4 Dec 2026. Read `../brief.md` first (the task, the rules, "Work economically"), then this.

## What the owner gets tonight

One picture sheet he can answer with numbers: **"Make the dashboard easier, cleaner, more organized"**, as numbered
yes/no cards. Each card: a BEFORE picture (the dashboard today, a real screenshot of the local copy), an AFTER
picture (a mock-up), what changes in one plain line, who gains and how much (a number from the study where one
exists), our recommendation, the effort (small / medium / large), and what his yes covers. He reads on a phone, in
short plain English; dashboard words stay in Arabic inside «».

He was promised it for about 21:30 to 22:00 Cairo, made on the cheaper models, with one final review of every card
before he sees it. Usage is tight (the weekly gauge), so: no exploring, no re-studying. The study is finished; this
step turns it into cards.

## Sources (read these, not the ten audit reports)

1. `study/summary.md`: the 12 themes (causes), today's numbers, what must stay, 31 faults, 6 conflicts between his
   own decisions, questions Q9 and Q10, and the list of proposals the reports asked as questions.
2. `owner-answers.md`: his answers of this afternoon (pages 1 to 6 confirmed; Q1 to Q8).
3. `study/ia.md` (the candidate menus A, B, C only) and `study/visual.md` (the targets for a calm screen and the
   patterns P1 to P12 only).
4. `study/decisions-digest.md`: what he approved, declined or has in flight. `study/findings-all.md` only to look
   up a finding by its id.
5. For the order panel's pieces (already specified, his yes to question 13a): `../2026-12-04-order-panel-pieces/ux.md`
   and `ds.md`.

## The cards (the chief of staff's scope decision)

- **Part 1, changes: at most 14 cards**, in the summary's order (what costs the working day most comes first). One
  card per theme, shown through that theme's clearest single example (one screen, one role, phone width unless the
  problem is on the computer). A yes covers the example **and** the rule behind it; the card says the rule in one
  line and names where else it applies (a short list, no more pictures). A theme may be split in two cards only when
  one yes could not honestly cover both halves. Theme 10 (the menu) is one card with two options drawn (the study's
  A and C; B only if the UX designer finds it better than both) and one recommended.
- Where a card draws something he already said yes to this afternoon (Q1, Q2, Q3, Q5, Q6, Q8: "draw it and show me
  first"; Q4 his way: the customer is shown a newer delivery date with the reason that the order is running late,
  nobody types a message; Q7: days to pay set for each supplier, printer and workshop, and «متأخر» counted from
  them), fold it into the theme it belongs to and say "you said yes to this today: this is how it would look".
  Any of the eight that fits no card tonight is listed at the end as "drawn next", not dropped silently.
- **Part 2, two new questions**: Q9 (may Operations send a DTF film themselves?) and Q10 (who handles a rights
  request: Operations or Catalogue?). Short cards; a picture only if it makes the question clearer.
- **Part 3, six places where two of his own decisions pull against each other** (summary §7). Each card shows both
  decisions with their dates, what each one leads to on the screen, and asks which stands. **We do not pick**
  (CLAUDE.md, "One answer per decision across chats"). No mock-ups needed unless one picture shows both sides.
- **Not on this sheet**: the faults (broken behaviour). They go to him as a separate list; a card never asks him to
  approve the repair of a fault. A card whose BEFORE happens to show a fault says so in small print.

## Rules for every card

- **Keep his approved look**: today's colours, the Cairo font, the cards, the bottom bar. No new style. Parts come
  from `docs/uiux/reference/design-system.md`; anything new is named as new.
- **Mark every change to something he approved**: what he approved, the date, the source (issue or picture), and
  what would differ. If nothing he approved changes, say so. The summary and the digest carry the references.
- **Never claim more than the picture shows.** This morning a sheet reached him with cards that claimed more than
  they showed, and he noticed. The AFTER shows the same screen, role, data and width as the BEFORE. A number on a
  card (taps, screens down, count) is one the study measured and the cross-check confirmed, quoted with its
  corrected value.
- His standing rules bind the content: prepayment only; no printing in house; «المطبعة / الورشة» for makers, «مورد»
  only for sellers; blanks «خامات سادة», production supplies «مستلزمات إنتاج» and packaging «تغليف» never under one
  word; ready-made pieces only as returned items decided by Management; nothing made without a customer's order; the
  two protected Management accounts show no buttons; wording «الإدارة», «العميل», «الموقع».
- New interface words: Egyptian Arabic and English, both written in the spec.
- Local copy only (`lab/README.md`, `lab/accounts.md`; copy the golden data, never run on it). Never the live site.
  No edits to `src/`, `public/` or `docs/uiux/reference/`; no commit, push or posting; no paid tools; no real
  people's details; never an invitation code or link in a file or picture.

## Who does what tonight

| Step | Who | Writes |
|---|---|---|
| 1 | UX designer | `proposal/ux.md`: the card list and, per card, the spec below |
| 2 | Design-system specialist | `proposal/ds.md`: per card, the existing parts to use; anything new, named |
| 3 | UI designers (the cards split between them) | `proposal/img/cNN-before.webp`, `cNN-after.webp`; `proposal/notes-<part>.md` (how each picture was made) |
| 4 | Assembly (one UI designer) | `proposal/index.html`, `proposal/sheet-NN.png` (390 px wide, scale 2), in the format of `../2026-12-04-owner-questions/` |
| 5 | Design-system specialist, then QA reviewer | consistency notes; `proposal/qa.md`: a verdict per card (pass / pass with fixes / fail), and whether the summary left out anything the sheet needs |
| 6 | Whoever owns each fix | one round of fixes; the chief of staff looks at every picture |

## The spec per card (`proposal/ux.md`)

`C<n>` | title in the owner's plain words | the theme it comes from and the findings it settles (ids) | who gains
(role) and the measured number | BEFORE: screen, role, width, how to reach it on the local copy (or the atlas
picture that already shows it) | AFTER: exactly what changes on that screen (order, parts, words in Arabic and
English, states: empty, loading, error where they matter) | the rule the yes also covers, and where else it applies
| what it changes of what he approved (what, date, source) or "nothing he approved changes" | our recommendation
(yes / no / option) in one line | effort: small / medium / large, in the main chat's terms | the one-line question
he answers.
