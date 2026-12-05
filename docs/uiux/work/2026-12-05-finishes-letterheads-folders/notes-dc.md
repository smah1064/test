# Notes, dashboard Lot C (`dc-`): money and stock (issue #340)

UI designer, 5 to 6 Dec 2026. Mock only: nothing here is code for the site. Not committed, not pushed, nothing posted.

## Re-shoot the whole lot (one command)

```
cd /home/user/test && . /tmp/claude-0/s/648517087483/scratchpad/finishes/dc/site/env.sh && \
  DA_BASE=http://127.0.0.1:4706 DA_SCRATCH=/tmp/claude-0/s/648517087483/scratchpad/finishes/dc/site \
  NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/dc-shoot.js
```

- It shoots the **seven key frames** (below). `… dc-shoot.js d33 d40` shoots only those; `… dc-shoot.js --all` shoots
  every frame the script can draw (the first plan's states and twins, with their extra views).
- The scratch folder is the lot's own, outside the repository; its `env.sh` holds the made-up sign-in words (made at
  run time by `da-seed.sh`; they are nowhere in the repository).
- The local copy must be running on port 4706: `bash mock/da-serve.sh <scratch folder> 4706`. From nothing:
  `bash mock/da-seed.sh <a new scratch folder> 4706`, then `node mock/dc-seed.js` once (a made-up seller of blanks and
  the stock item «كارت أسود للفولدرات», through the site's own APIs, on the copy only). Stop it with
  `kill "$(cat <scratch folder>/server.pid)"` only. **The lot's server was stopped at hand-back.**

## Status

DONE under Management's change of plan (6 Dec 2026, passed on by the chief of staff): key screens only, at most seven
frames, no M1 frames (none of this lot's waits on M1). The seven are shot, checked by script (all clean) and looked at.

## What was drawn: the seven key frames

All over today's real pages on the local copy; the new parts are marked `data-d`. Sample numbers are said here, never
inside a screen.

| Picture | Role | What it shows | Samples in it |
|---|---|---|---|
| `img/d33-ar-360.png` | Finance | Al Nour's page, the fold of the prices open: today's table, and under it «أسعار التشطيبات» with «سعر تشطيب جديد», the note, the groups as one scrolling line of chips (the chosen one in view), the six lines as today's phone cards: mark + finish, colour under it, the price on the name's line, «أيام شغل زيادة ٢» on two lines | packs 5,000 sheets / 1,000 folders; 1,500 · 2,300 · 2,900 · 3,400 · 2,100 · 2,100; 2 extra days; the chips' counts |
| `img/d32-ar-1366.png` | Finance | The same at desk width, where the layout really differs: a table of four cells (finish, foil colour, price for the pack, extra days); five chips on two rows | the same |
| `img/d35-ar-360.png` | Finance | The form «سعر تشطيب جديد» in the money screens' dialog: product, pack, finish (hot foil), foil colour closed on «هولوجرام», price, extra days with its hint, «إلغاء» / «احفظ السعر». Beside the frame: the colour field's choices are «أي لون (نفس السعر)», «ذهبي», «فضي», «روز جولد», «هولوجرام», «جليتر», «أبيض» (white only under hot foil) | 2,100 |
| `img/d38-ar-360.png` | Management | «المطابع والورش», the letterhead's row, Al Nour's form open: today's tick «طباعة على الورق», then the small label «تشطيبات» and the four finish ticks, all on; the two makers' chips above say what each does | none |
| `img/d40-ar-360.png` | Finance | «الحسابات», order #1047 open: the item's parts line with « + تشطيبات ‏١١٬٧٠٠ ج.م.», and right under it the fold «تكلفة التشطيبات (٥)» open: a line a pass (number, mark, full name; the maker and “what the printer or workshop charged”; the amount at the line's end) | 23,000 the item; cost 16,200 = printing 4,500 + finishes 11,700 (1,500 · 2,300 · 2,900 · 2,900 · 2,100); shipping 75 and the profit are the copy's own |
| `img/d57-ar-360.png` | Finance | Al Nour's page, the job of order #1047 open in today's job dialog, on the true phone screen (360 × 780), scrolled to its end: «تفاصيل الشغلانة», printing and five pass lines with a field each, the note, «الإجمالي» above the buttons | 4,500 · 1,500 · 2,300 · 2,900 · 2,900 · 2,100; total 16,200 |
| `img/d58-ar-360.png` | Finance | «المخزن» → «الأصناف» → «كارت أسود للفولدرات»: «خامة سادة», linked to «فولدرات شركات», shelf C2, the unit «كارت», warning level; the two rule lines (for black folders only; the foil is the printer's or workshop's); the four counts; the supply mode «بنخزّنه»; its moves | 400 cards on the shelf, 1,000 held for the paid order #1042, so −600 available; warning level 500; shelf C2 |

### Parts and tokens (nothing new without a note)

- **Price list (d32, d33):** `.na-card.fin-prices-card` inside the page's `details.na-fold.fin-fold`; `.fin-st-head`
  (`h2.na-h2` + `.btn.btn-sm` with today's plus), `p.muted.small.fin-card-note`, `.na-chips > button.na-chip(.on) >
  small`, `table.fin-table.fin-prices` with `button.fin-link` and `td[data-l]`; the finish mark is the shared
  `FINISH_PARTS.mark` (a foil line with “any colour” shows the shared default, gold).
- **Form (d35):** today's `dialog.fin-dlg > form.na-form` (opened by today's own button), `.two`, `label > select`,
  `input.fin-in`, `.hint`, `p.na-note.bad[data-err]`, `.acts`.
- **Makers' ticks (d38):** today's `.pr-form`, `.pr-lbl`, `.pr-kinds > label.check-chip`; the makers' chips `.pr-k`.
- **Cost fold (d40):** today's `.acc-cost-line > .acc-cost-what > small`; `details.na-fold`; the shared
  `ol.pass-lines` (`D_SHARED.passLines`, with the lot's modifier class `dc-cost-lines`); `.na-tag.amber` / `.red`,
  `.link-btn` in the other states.
- **Job dialog (d57):** today's `jobDialog` (`dl.fin-dl`, `.na-form`); the lines are a second `dl.fin-dl` with a
  `label` and an `input.fin-in` a line; the total is today's `.fin-totals > .t` inside the dialog's `.fin-live`.
- **Warehouse item (d58):** the warehouse's own family only (`.wcard.wh-it-page`, `.whead`, `.tg`, `.wnums > .wnum`,
  `.rule`, `.wh-it-modes`).
- Tokens: `--ink`, `--ink-2`, `--line`, `--accent` only. Light only (the dashboard has no dark mode).

### What changed from today's screen (before / after)

| Screen | Today | After |
|---|---|---|
| A maker's price list | one table: product, size, first side, extra side | the same, and under it a second table «أسعار التشطيبات», filtered by chips (product and pack) |
| The price form | product, size, method, two amounts | for a finish: product, pack, finish, foil colour, one price for the pack, extra days |
| The product's makers form | ticks of the methods the product is made with | the same, then «تشطيبات» and the four finish ticks |
| An order's cost box | one line an item with its parts | the parts line gains « + تشطيبات {v}»; a fold of read lines, one a pass, right under the item |
| A maker's job dialog | one «التكلفة» field | a field a line (printing, each pass) and a total; the row gains «طباعة + ٥ تشطيبات» |
| A stock item's page | unit from today's list (no card), linked blank = a line per size and colour | the unit «كارت», one count, two rule lines (black folders only; the foil is not ours) |

### `mock/dc.css`: the rules this lot adds (all proposed, all scoped to `dc-` classes or `[data-d]` parts)

1. `.dc-fp`: a gap and a hairline between today's table and the finish prices; the chips' margins.
2. `.dc-fp .fin-link`: the mark and the name side by side inside today's link.
3. `.dc-fp .fin-prices td:nth-child(2)` in `--ink-2` at desk width (the colour is the small second cell at 360 already).
4. `.dc-fp .fin-prices td:nth-child(3) { align-self: center }` at 360: with the name's target at 44 px (the shared
   known-gap rule) the price sat at the cell's top, above the name's line.
5. `.dc-focus`: today's focus ring, drawn by a class so that a still picture shows it (d36 only).
6. `.dc-cost-fold`: the fold's size in the cost box, and **its arrow** (the job card's own «▾ / ▴»): a bare
   `details.na-fold` outside the side panel and the money pages has none today.
7. `.dc-cost-lines .pl-end { margin-inline-start: auto }` and `.dc-amt`: the amount at the line's end also when the
   end slot drops under the name (the check's ruling 27), in the page's ink, one unbroken run.
8. `.dc-jl*`: the job dialog's lines (label and field side by side at desk width, stacked at 360);
   `.fin-dlg .fin-live > .fin-totals { max-width: none }`.
9. `.whm .rule[data-d]`: a long rule line keeps its text beside its icon (today's own fix in
   `admin-warehouse-in.css:100`, which the item's page lacks).

## Not drawn, described in words

Not part of the seven. Where a picture exists it was shot **before** the change of plan reached me and is kept (no file
is deleted); those marked “looked at” were checked by eye, the others only by script.

- **d34** (1366, English, Management): d32 in English, left to right; chips read “Letterhead Paper · 5,000 sheets”.
  Picture exists: `img/d34-en-1366.png` (script-clean, not looked at).
- **d36** (360, Arabic): the form with one error above the buttons («ليها سعر للتشطيب ده بالكمية دي خلاص: عدّل السطر
  بتاعه.»), the finish field ringed and focused; the other sentences (`fin.fp.e.finish`, `.pack`, `.price`, `.days`)
  show one at a time in the same place. Picture exists: `img/d36-ar-360.png` (looked at).
- **d37** (360, English): Al Salam's page with no finish price: “No finish prices yet. Add what they charge for each
  finish they do.”, under it “They aren't set to do any finish yet.”, no link (Finance), no chips. Picture exists:
  `img/d37-en-360.png` (looked at).
- **d39** (1366, Arabic) and **d41** (1366, English): d40 at desk width: the order's row, the cost line, and the fold
  with the amount at each line's end on the name's line. Pictures exist: `img/d39-ar-1366.png`, `img/d41-en-1366.png`
  (looked at).
- **d42** (360, Arabic): item A not sent yet: each line “from their price list (not sent yet)”, the hot foil,
  holographic line with the tag «من غير سعر: حدده» and the link «حدد سعره»; finishes 9,600, cost 14,100. Picture
  exists: `img/d42-ar-360.png` (looked at).
- **d43** (360, Arabic, Management): order #1042: the letterhead with a closed fold (4); the black folder with «الخامة
  السادة ‏١٬٥٠٠ ج.م.» (the black card), «تقطيع وتطبيق ‏٦٬٠٠٠ ج.م.», three pass lines (1,800 · 1,700 · 1,700) and the
  remade trip's three lines, each tagged «اتعادت: مش محسوبة تاني» at 0. Picture exists: `img/d43-ar-360.png` (looked at).
- **d44** (1366, Arabic): d57 at desk width: the dialog (name and field side by side) over Al Nour's jobs, with the
  second row remade at our cost «اتعادت». Pictures exist: `img/d44-ar-1366.png`, `img/d44-ar-1366-rows.png` (the rows
  alone, with «طباعة + ٥ تشطيبات»). Both were looked at in their first version; the last run re-shot the dialog with
  the total across the whole line, and that version was not looked at.
- **d57's two extra views** (the rows on a phone; the whole dialog in one tall picture): `img/d57-ar-360-rows.png`
  (not looked at), `img/d57-ar-360-whole.png` (looked at).
- **d45** (360, Arabic, Warehouse): «الأصناف» under the chip «خامات سادة»: one row «كارت أسود للفولدرات» with «خامة
  سادة», «بنخزّنه», «قرب يخلص», its count in cards and «متاح: ٤٠٠ رف، ١٬٠٠٠ محجوز»; no prices. Picture exists:
  `img/d45-ar-360.png` (script-clean, not looked at).
- **d46** (1366, Arabic, Finance): d58 at desk width (the four counts in one row, the mode and the moves side by
  side); the suppliers' prices are in today's «عدّل» form (a seller's name and the price a card). Pictures exist:
  `img/d46-ar-1366.png`, `img/d46-ar-1366-form.png` (script-clean, not looked at; shot before the rule lines' fix of
  `dc.css` rule 9).
- **d47** (360, English, Warehouse): the item's page as the storekeeper sees it: “Black folder card”, the counts, the
  two rule lines, the supply mode with no button to change it, no «عدّل», no price anywhere. Not shot.
- **d48** (360, Arabic, Management): the same item with the mode «المطبعة/الورشة بتوفّره»: nothing on the shelf,
  nothing held, no «قرب يخلص»; the list's row shows «—» and «المطبعة/الورشة بتجيبه مع الشغل». Not shot.
- **The job dialog with a line that has no price** (8.5; in no frame of the list): that line's field empty with the
  tag «من غير سعر: حدده» beside it; the total counts it as 0.

## Where the pictures differ from the spec or the check (for the chief of staff)

1. **The Arabic chip uses «،», not « · »** (`fin.fp.group` is `{product} · {pack}` in both languages; the lots' brief
   forbids « · » beside Arabic-Indic digits). English keeps “ · ”.
2. **Five chips, not six** (7.2's biggest case): `finish-data.js` has two folder packs from 1,000; no pack is invented.
   At 1366 five chips already take two rows.
3. **One missing price, not two.** The spec's d42 has one (hot foil, holographic); dashboard Lot A's d09 / d55 show
   two. One data line in `mock/dc-data.js` switches this lot.
4. **The cost fold's lines carry the order-of-work numbers (٢ … ٦)**, the same numbers as the files and the send list,
   so the list starts at 2. The spec's line has no number; `ol.pass-lines` has no variant without the number's column.
5. **The held cards read 1,000 and the available −600** (today's reserve holds what a paid order needs, also beyond
   the shelf): the spec's biggest case (400 on the shelf, 600 short), shown on the item's page.
6. **The row's picture in the list** (d45): today every blank the rule does not know gets a T-shirt; the row is drawn
   with today's own box instead.
7. **The job dialog on a phone** is shown scrolled to its end. Today's dialog has no fixed foot, so “the total always
   in view” (8.5) is not true while she scrolls up; drawn as today's dialog behaves.

## Asked of dashboard Lot A

- `ol.pass-lines`: (a) a variant with no number column, for a list that is not the order of work (the cost fold);
  (b) on a phone the end slot drops to the line's **start**; for amounts it must sit at the line's end (this lot adds
  `margin-inline-start: auto` through its own modifier class, it does not touch `d-shared.css`).

## For the UX designer

- `fin.fp.group`'s separator in Arabic (point 1 above).
- «حدد سعره» before the job is sent (d42) has no maker's job to open; 8.1 says it opens the job. Where does it go:
  the maker's price list?
- Today's `acc.src.house` says «الطباعة باللي المطبعة أو الورشة حاسبتنا عليه» (“… charged for printing”); with
  finishes in the same charge it names printing only (d40).
- The unit's own word («كارت» / “card”) has no key in 9.5 (only the four counted forms); the head line «الوحدة: كارت»
  and the form's choice are drawn from 9.1's words.
- The suppliers' prices are not on the item's page today (only in «عدّل»): d46's list says “suppliers' prices” on the
  page.
- The makers' chip of a finishing workshop that prints nothing (Al Salam) is drawn «بصمة فويل» alone; the copy holds
  it under today's «طباعة على الورق».
- The job dialog's “no price” line and “the total always in view” (points above).

## For the design-system specialist

- Today's own parts the scripted checks speak of, used as they are: `.na-chip small` (11.67 px, opacity .7);
  `.na-chip` 36 px high at desk width; `.fin-link` 32 px (44 px at 360 by the shared known-gap rule);
  `.pr-kinds label.check-chip` 42 px high at 360 (today's own tick beside the new ones is the same).
- Today's phone card of `table.fin-prices` paints its zebra on each cell (grey blocks behind the cells of every second
  row): today's look, visible in d33, not changed.
- A bare `details.na-fold` has no arrow outside `.na-panel` and `.fin-fold` (rule 6 of `dc.css`).
- The nine rules of `mock/dc.css` above are all proposals for your yes or no.

## Not checked

- Context7 could not be reached (the connector fails here: the proxy answers 403). Nothing here depends on a library;
  today's behaviour was read in the site's own code (`public/js/admin-finance.js`, `admin-accounts.js`,
  `admin-printers.js`, `admin-warehouse-items.js`, `src/warehouse.js`).
- One browser only (Chromium, Playwright). No screen reader, no real phone.
- English: none of the seven key frames is English (d34, d37, d41 exist from before the change; d47 was not shot).
- Dark mode: the dashboard has none.
- The pictures marked “not looked at” above.
- The one command was not run from start to end after the change of plan: each of the seven was shot and came out
  clean in its own run (d32, d33, d35, d38 before the last additions to `dc.css`, which touch other parts only).
