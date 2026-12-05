# Notes, designer G: Management's step for «اعملها تاني» by piece (r1–r9), the seed and the shared stepper

5 Dec 2026. Everything drawn on the REAL dashboard of the live copy at `f4ae39f`
(`/tmp/claude-0/s/648517087483/scratchpad/live`, read-only), on my own server (port 4497), with the new design put into
the page by a script. BEFORE frames are today's page, untouched. Nothing in `src/` or `public/` changed; no commit.
Screenshots at deviceScaleFactor 2; 360 frames are 360 × 780 (phone, touch), 1366 frames 1366 × 900.
Every frame was opened and looked at; every one has `scrollWidth` = its width and no console errors.

## 1. The seed (shared, `SEED-READY`)
Made only through the real APIs (no data file patched): `mock/g-seed-1.js` (sign-in, payment details, two team members,
three designs, the order, paid in full), `g-seed-2.js` (review approved, sent to «Cairo Print House» with a ready day and
the PNG file, «استلمناها», done, shipped, delivered), `g-seed-3.js` (the printer's price list, then her report).
- Order POD-1001: Classic T-shirt 23 pieces in 10 lines (white S1 M3 L2, black M4 L3 XL2, navy M2 L2, red S2, heather L2),
  a ceramic mug ×1, business cards matte 2 packs of 100. Customer «سارة أحمد» (made up).
- «سليمة ✓» was Production's own call for a plain item (`PATCH status printed`), after the send and the «استلمناها».
- The price list (T-shirt DTG 70, mug 45, 100 cards 120) was set after the first making, so the first making has no price
  (as in QA #330).
- Her report: damaged, note «تيشيرت واحد أسود مقاس M وصل فيه خرم، والباقي سليم.» Today's code has no pieces field, so
  her pick «أسود M ×١» (line key 3, qty 1) is not in the data: every frame injects it.
- For r6 and r7 I added two more reports (mug: damaged; cards: print) through the customer API, in a separate folder of
  mine (`g-data-more`), so the seed and the other frames keep one report only.
- Sign-in names: Management «Mona», Operations «Ahmed»; every frame replaces them with «الإدارة» / "Management" and
  «التشغيل» / "Operations" (side menu, history line).

## 2. The shared stepper (`mock/pieces-shared.css`, `mock/pieces-shared.js`, `mock/PIECES-READY`)
`PiecesMock.build({ lines, counts, lang, unit, legend, hints, total, head, onChange })` returns
`{ el, counts(), total(), set(), reveal() }`. `el` is `<fieldset class="field ask-pieces">`: legend, hint lines, the rows
(`.ap-rows`, `max-height: 40vh`, scrolls by itself), the total as a neutral `.na-note`.
- Group header per colour: `.qty-dot` swatch + bold name (`.qty-grp` look). Row: the line (size) bold, «من ٤» / "of 4" in
  `--ink-3` 13 px under it on a phone; at ≥ 821 px it has its own column under the header «اتطلب» / "Ordered".
- Stepper: the shop's `.qty-step` look, `dir="ltr"` on the stepper only, buttons 44 × 44 at every width, the number an
  `<output aria-live>`; − disabled at 0, + disabled at the line's count (`.btn:disabled` .3, today's). A line at 0 shows its
  number in `--ink-3`, regular weight; a picked line in bold `--ink`.
- Each button's name for screen readers: `help.less` / `help.more` («واحدة أقل: أسود M»).
- Changed after F and H started (both backwards-compatible): the header row's markup (so «اتطلب» lines up with «من ٤» on a
  computer) and the new `reveal()`. I wrote `PIECES-READY` late, after my own r3 had proved the part, not before.

## 3. Frames
| File | What | How |
|---|---|---|
| r1-report-ar-360, r1-before-ar-360, r1-before-en-1366 | BEFORE: today's report and today's «اعملها تاني» dialog (whole item, «على حساب مين؟» only) | untouched |
| r2-row-ar-360, r2-report-ar-360, r2-report-ar-1366, r2-report-en-1366 | Her pick in the row («تيشيرت كلاسيك، أسود M ×١، وصلت مكسورة أو فيها عيب») and in the facts («فيها المشكلة: أسود M ×١» under «القطعة») | injected into today's row and `dl` |
| r3-step-{ar,en}-{360,1366}, r3-stepend-{ar,en}-360 | The step: 10 lines, black M = 1, printer pays, «هتتعمل تاني: قطعة واحدة من ٢٣», «الحساب: مفيش، …», «اعمل قطعة واحدة تاني». `-stepend` = the same dialog scrolled to its foot | today's dialog + `.ask-pieces` |
| r3b-step-ar-360, r3b-stepend-ar-360 | 3 pieces over 2 lines (black M 1, black L 2): «٣ قطع», «اعمل ٣ قطع تاني» | same |
| r4-us-ar-1366 (scrolled to the foot), r4-us-en-360, r4-usend-en-360 | Management, «علينا إحنا»: «الحساب علينا: +٧٠ ج.م. (١ × ٧٠ ج.م.)» | same |
| r5-ops-ar-360, r5-opsend-ar-360 | Operations: today's radio has only the printer's choice; no charge line | signed in as Operations |
| r6-mug-en-360 | One mug: today's dialog, nothing added | untouched (that is the design) |
| r7-packs-ar-360, r7-packsend-ar-360 | 2 packs of 100: «كام باكو؟», «الباكو بيتعمل تاني كله.», one row «١٠٠ كارت من ٢», «باكو واحد من ٢», «اعمل باكو واحد تاني» | same |
| r8-short-ar-1366 (scrolled to the foot), r8-short-en-360, r8-shortend-en-360 | «اتعملت تاني قبل كده مرة: …» under the total; the blank-short line (`.na-note.warn`) above the buttons | same |
| r9-none-ar-360, r9-noneend-ar-360 | None picked, after pressing: «اختار قطعة واحدة على الأقل.» in the open dialog | same |
| r9-refused-ar-360 | Server refusal: today's `p.prb-failed` above the report's buttons, the dialog gone | injected in today's place |

Scripts: `mock/g-lib.js` (sign-in, name scrub, save), `mock/g-inj.js` (the injection; new words word for word from
ux-spec §5), `mock/g-frames.js` (each frame), `mock/g-run.sh` (all, with the folder each needs).

## 4. Decisions the spec did not settle
1. **The dialog's foot stays on screen** (ds-check 3.5 asked for one of two ways; I did both): the rows scroll inside
   40vh, AND the dialog keeps to the screen (`max-height: 100dvh − 24px`, scrolls as a whole) with «اعمل…» / «إلغاء» sticky at
   its foot over a 1 px `--line`. Ten lines plus the rest is ~920 px, so the rows' own scroll alone did not keep the buttons
   in view on a 780 px phone. On a computer (900 px) the dialog also scrolls a little: the charge line sits under the radios.
2. **The rows open at her pick** (`reveal()`): with ten lines, black M was below the fold of the rows.
3. **Column words**: «تتعمل تاني» / "Again" over the steppers at every width; «اتطلب» / "Ordered" over «من ٤» only on a
   computer (on a phone «من ٤» sits under the line, so the column would be empty). Sticky at the top of the rows.
4. **The «من ٤» column on a computer** is part of the line cell (a 64 px column), not a third grid column, so it lines up
   with its header.
5. **Button at 0** reads today's «اعملها تاني» (a count of zero in «اعمل … تاني» reads wrong); pressing it shows the error.
   **The error sits in the sticky foot**, above the buttons, so it is seen without scrolling; the first + gets the focus.
6. **Buttons in this dialog size to their words** (`flex: 1 1 auto; white-space: nowrap`): «اعمل قطعة واحدة تاني» broke onto
   two lines at 360 with today's equal halves.
7. **Charge line when the printer or workshop pays**: shown to Management/Finance as «الحساب: مفيش، Cairo Print House
   هتعملهم تاني ببلاش» (the spec's `remake.cost.house`), a neutral `.na-note` under the radios; it switches live to
   `remake.cost.us` when «علينا إحنا» is picked. The signed «+٧٠ ج.م.» is isolated (`<bdi dir=rtl>`) so the plus stays before
   the number in Arabic.
8. **Pack words** for the total and the button: «باكو واحد», «٢ باكو», "1 pack", "2 packs" (the shop's `gift.unit.pack.*`);
   the spec has no pack count key. Legend for packs `help.howManyPacks` «كام باكو؟», hint `remake.packsOnly`. The dialog's
   note stays `prb.remakeNotePieces` («القطع اللي هتختارها…») for packs too; a pack-specific note would be a new key.
9. **Arabic digits in the pack line** («١٠٠ كارت»): the product's own Arabic label has Latin digits; the frame converts them.
   The build should pass the label through `POD.num`-style digits.
10. **The order number in the dialog's title never breaks**: today's title broke «POD-» / «1001» on a phone (r7). AFTER frames
    wrap it in `<bdi style="white-space:nowrap">` (not `.na-sku`, whose code-chip look changed the title). r1 shows today's.
11. «اتعملت تاني قبل كده مرة» uses `POD.day` (with the weekday, «السبت ٢٨ نوفمبر»), as the dashboard's day words; sample
    date 28 Nov and reason «الطباعة مش زي التصميم» are made up.
12. Blank-short sample: «تيشيرت كلاسيك سادة أسود M» / "Classic T-shirt blank, Black M", 1 short (made up; the warehouse names
    blanks its own way).
13. r9's server refusal uses the spec's server words for `problemPieces` («اختار قطعة واحدة على الأقل.»); they read the same
    as the inline error. Today's `prb-failed` box runs edge to edge of the panel's foot on a phone: that is today's look, kept.

## 5. What I could not do / left as is
- Her pick is not stored by today's code, so it is injected (stated above). No customer frames (F's) here.
- r6 is literally today's dialog: the "one piece: no extra step" design is "no change".
- The 1366 frames of r4 and r8 are shown scrolled to the dialog's foot (where the charge and the blank lines are); the top of
  the same dialog is r3-step-ar-1366.

## 6. Fixes after the consistency check (ds-consistency.md, 5 Dec)
What changed in `mock/pieces-shared.css` / `.js` (F and H: re-shoot every frame that shows the field or a dialog with it):
1. **Focus ring** on − / +: `.ask-pieces .qty-step .btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }`
   (F's rule, the site's own ring look). F: delete it from `f-pieces.css`. It shows with the keyboard only; my frames are
   pointer frames, so it is not visible in them (F's r11-error shows it).
2. **Colour dot**: one `.ask-pieces .qty-dot` rule (12 px, round, `rgba(0,0,0,.22)` border, `flex: none`). F: delete both
   `.help-sheet .ask-pieces .qty-dot` lines.
3. **Legend** weight 600 → **700** (D2). **Hint** stays `--ink-2` (F: delete the `--ink-3` override).
4. **Zero vs picked**: a zero is 700 in `--ink-2` (the Arabic «٠» no longer a speck); a picked count is `--ink` 700 **and** its
   stepper's border (and the number's dividers) darken from `--line` to `--ink-3`: two cues, colour and outline.
5. **One "dialog keeps to the screen" rule: class `pieces-fit`** on the `<dialog class="ask-form">` (or `PiecesMock.fit(dlg)`):
   `max-height: calc(100dvh - 24px)`, the dialog scrolls as a whole, `.ask-form-btns` sticky at the foot (white, 1 px `--line`
   on top), rows in 40vh (the field's own rule). H: in r18 replace `h-fit` with `PiecesMock.fit(dlg)` and drop the three
   `dialog.ask-form.h-fit …` lines (the rows go from 30vh to 40vh, as in r3).
6. **Buttons sized to their words** (one line): built into `pieces-fit`; for any other askForm dialog add the class
   `ask-btns-words`. H: r18's «فيه مشكلة: يتعاد» gets it through `pieces-fit`.
The dialog rules moved out of `g-inj.js` into the shared file; my frames now use `pieces-fit`.

Re-shot, same names: r3 (step ×4, stepend ×2), r3b (+ end), r4 (×3), r5 (+ end), r6, r7 (+ end), r8 (×3), r9 (none,
noneend, refused). Every one: `scrollWidth` = its width, no console errors. r1 and r2 do not show the field: not re-shot.
Sign-in passwords now come only from the environment (`MOCK_MGMT_PW`, `MOCK_OPS_PW`, `ADMIN_PASSWORD`) in every g- script.

### New part names, proposed (task 337), for design-system.md
`.ask-pieces` (field type `pieces` of askForm) with `.ap-rows`, `.ap-head`, `.ap-h-line`, `.ap-h-of`, `.ap-h-again`, `.ap-grp`,
`.ap-row` (`.is-on`), `.ap-line`, `.ap-of`, `.ap-total`, `.ap-hint`; dialog modifiers `pieces-fit` and `ask-btns-words`.

## 7. Fixes after the QA verdict (ux-spec §10, rulings 15–16)
### Shared words changed or added in `mock/pieces-shared.js` (API unchanged; F and H: re-shoot what shows them)
| Key (words.ar / words.en) | Now | Where it shows |
|---|---|---|
| `total` (`remake.total`) | EN "To be made again: {pieces} of {of}" (was "Made again: …"); AR unchanged | the total `.na-note` |
| `none` (`remake.none`) **new** | «لسه ما اخترتش ولا قطعة من {of}» / "None chosen yet, of {of}" | the total, automatically at 0 (no more «٠ قطعة») |
| `packLine` (`remake.packLine`) **new** | «باكو {copies}» / "Pack of {copies}" | pack rows, automatically when `unit: 'pack'` (the row's `line` = the copies words, e.g. «١٠٠ كارت»); `packWords: false` turns it off |
| `ofPacks.one/two/few/many` (`remake.ofPacks.*`) **new** | «من باكو واحد / من باكوين / من {n} باكوهات / من {n} باكو» / "of 1 pack / of 2 packs / of {n} packs" | under a pack row, instead of «من ٢» |
| `customerPick` (`remake.customerPick`) **new** | «العميل اختار: {list}» / "The customer chose: {list}" | fixed hint line; build it with the new `PiecesMock.pickText(lines, pick, lang, unit)` (packs read «باكو واحد (١٠٠ كارت)»). Replaces `fromCustomer` (kept in the words, no longer used by me). Not at the check (H) |
| `howManyBad`, `howManyPacksBad`, `howManyHint` (`help.*`, §10.6) **new** | «كام واحدة فيها المشكلة؟» / «كام باكو فيه المشكلة؟» / «اختار من كل لون ومقاس.» and the English | words only, for F's legend/hint (no default changed) |
Untouched: `which`, `whichHint`, `colOrdered`, `colAgain`, `ofN`, `less`, `more`, `pickOne`, `packsOnly`, the piece/pack counts.
For F: a pack row now reads «باكو ١٠٠ كارت» / «من باكوين» with no change to `f-form.js` (it already passes `unit: 'pack'`
and the copies words). For H: the zero total changes automatically; the English total too.

### My frame words (g-inj.js, from §10)
`remake.cost.house.one` «… هتعملها تاني ببلاش» for one piece or pack (many: `remake.cost.house`); the charge line is hidden at
zero (nothing chosen, nothing to charge: my call); `prb.remakeNoteNoBlank` and `house.paysHouseNoBlank` for the cards (r7);
`remake.before.two` with a short date («٧ ديسمبر» / "7 Dec") and the English reason lower-case; `remake.refused` in today's
`prb-failed` place (r9).

### Re-shot (same names; each opened, `scrollWidth` = width, no console errors)
r3-step-{ar,en}-{360,1366}, r3-stepend-{ar,en}-360, r3b-step-ar-360, r3b-stepend-ar-360, r4-us-ar-1366, r4-us-en-360,
r4-usend-en-360, r5-ops-ar-360, r5-opsend-ar-360 (the fixed pick hint), r7-packs-ar-360, r7-packsend-ar-360,
r8-short-ar-1366, r8-short-en-360, r8-shortend-en-360, r9-none-ar-360, r9-noneend-ar-360, r9-refused-ar-360.
Not re-shot: r1, r2 (no change; their dates already match §10.12: received 5 Dec, reported 5 Dec 4:37 pm), r6.

### Timeline (§10.12)
r3–r5, r7, r9 are the 5 Dec moment (report 4:37 pm in the panel behind). **r8** is Thu 10 Dec, 11:20 am: drawn from a
third copy of my data (`g-data-r8`) in which I **patched the data file** (the API cannot back-date): the report's time
10 Dec 09:20 UTC, kind «الطباعة مش زي التصميم», note «التيشيرت الأسود M اللي اتعمل تاني وصل والطباعة فيه باهتة تاني.» (made up),
and the order received 9 Dec. The two earlier remakes are not in the data; «اتعملت تاني مرتين قبل كده، آخرهم: ٧ ديسمبر، الطباعة
باهتة على الصدر» is injected. r8 keeps the blank-short line; r9 shows only the errors.

### Caption for the card writer (r4, not in the frame)
AR: «لو الإدارة اختارت «علينا إحنا»: نفس اللحظة، الحساب +٧٠ ج.م.» · EN: "If Management chose «علينا إحنا» (at our cost): the
same moment, charge +EGP 70."

### Could not do / left
- r3 and r7 are drawn without the blank-short line (§10.12 lists it at 5:30 pm, but §10.13 puts it in r8 only; I followed 10.13).
- The `blanksOurs` flag does not exist today (ruling 16): r7's no-blank words are chosen by the frame, not by the data.
- The brackets around «(Cairo Print House)» splitting at 360 are today's radio (ruling 15 h): unchanged.

### After the QA re-confirmation (R2, R4) and the chief of staff's look
- **R4: new `r4-usend-ar-360.png`**: Arabic phone, Management, «علينا إحنا» chosen, the step scrolled to its foot; the charge
  line «الحساب علينا: +٧٠ ج.م. (١ × ٧٠ ج.م.)» is fully in view above the buttons. Use it on the sheet instead of
  r4-us-ar-1366. Shot from `g-frames.js r4ar`; opened, 360 wide, no console errors.
- **R2: `r5-ops-ar-360.png` equals `r3-step-ar-360.png`** (byte-identical: the top of the dialog is the same for both roles,
  and the differences are all below the fold). It is **not for the sheet**; cite **`r5-opsend-ar-360`**, which I re-checked:
  «على حساب مين؟» with the printer's option only (no «علينا إحنا») and no charge line, nothing cut, buttons in view. Not re-shot.
- **r6 time «Reported 5 Dec, 4:40 pm»**: a **separate, second report**, on the mug, made in my extra data folder
  (`g-data-more`) only to show the one-piece dialog; it is not the T-shirt report of 4:37 pm and not part of the §10.12 story.
  Caption for the card writer: AR «عينة منفصلة: بلاغ تاني على مج واحد. الخطوة زي النهارده من غير سؤال القطع.» · EN "A separate
  sample: another report, on one mug. The step is today's, with no pieces question." (The same holds for r7's cards report,
  also 4:40 pm, whose time is hidden behind the dialog.)

## R2. Names lists and photo sets (ux-spec §11, ds-check "R2", ruling 18), 5 Dec evening

### Shared parts added first (`mock/pieces-shared.css` / `.js`; `mock/PIECES-READY-R2` written, usage in `PIECES-READY` point 6)
| Part | What it is | Tokens / rules |
|---|---|---|
| `.ap-tick` (on `.ap-row`) | the tick row: a `<label>` row (box 22 px at the start, `accent-color: --accent`), ≥ 44 px; ticked = `--accent-soft` fill, name 700 | focus ring on the row (`:has(input:focus-visible)`, 2 px `--accent`); logical properties only |
| name clamp | `.ap-tick .ap-name`: `-webkit-line-clamp: 2` until ticked, in full when ticked (ruling 18 c); full name = the label's text, `title` too | tested: a 3-line name shows 2 lines (41 of 61 px) unticked, 61 px ticked |
| `.ap-no` | «#١٢», a `<bdi dir="ltr">`, `--ink-3` 13 px | without `dir="ltr"` it read «١٢#» in Arabic |
| `.ap-thumb` / `.is-none` | 52 px, radius 8, `#f1f3f6`, `object-fit: contain` (help.css:108 copied); a failed one is the same empty box with a `--line` border; the `<img alt="">` is swapped on `error` | ruling 18 b |
| `.ap-copies` (inside `.ap-tick`) | a ticked photo with copies > 1: «كام نسخة فيها المشكلة؟» on its own line, then the shared stepper with «من ٣» beside it; starts at 1 (ruling 18 f) | question beside the stepper wrapped to 3 lines at 360, so it got its own line |
| `.ap-search` | `<label>` (14 px 700 `--ink`) + `<input type="text">` 44 px, 16 px, `inputmode` search / numeric; «كلهم فيهم المشكلة» (`.btn.ap-all`) beside it from 821 px, under it below | no `type=search`; Arabic digits fold to Latin, hamza / ة / ى folded; names match any cell, photos match the number's start |
| `.ap-chosen` + `.ap-clear` | one `.na-note` (`role=status`): Management = the total in 700 and the names in `--ink-2` in brackets; her form (`note: 'chosen'`) = «اخترت …», hidden at none; «شيل الكل» a 44 px link-button in `--accent` | ruling 18 d |
| `.ap-more` | «اعرض {n} كمان» (`.btn.btn-block`), the rows box's last item, {n} = the smaller of 50 and what is left; focus stays on it | |
| her sheet | `.help-sheet .ask-pieces:has(.ap-tick) .ap-rows { max-height: 50vh; overflow-y: auto }`: the only `.help-sheet` rule in the shared file; counters keep ruling 14 | ruling 18 a |
| `PiecesMock.buildTicks()` | ticks kept in a Map outside the DOM (search and paging never lose them); 50-row pages; search above 10 rows; returns `{ el, counts, total, ticked, of, reveal, set, search, showMore, words }`; `total` option for `remake.totalRemade` | the same name twice reads «أحمد علي #١٢» in every list |
In Arabic the row details are joined by «، », never «·»: next to Arabic digits the middle dot reads as the digit zero («٣٠ نسخ» for «· ٣ نسخ»).

### Data (scratch only, my server from /home/user/test, read only)
`g-data-r2`: empty folder from order 1003, `mock/g-seed-r2.js` (F's `f-seed-r2.js` names and photos, plus the two team members, her two reports through the order page's API, price list), then ONE patch, `mock/g-r2-patch.js`: every time of the run 11 hours earlier and her reports to 4:37 pm (the seed ran at about 7:14 pm). `g-data-r2-queued` / `g-data-r2-check`: copies, `mock/g-seed-r2-redo.js` remakes the names item through today's API (and, for `-check`, sends it and takes it back). Thumbnails are the real ones the set made from `public/img/lifestyle/`; photo 21's points at a number the set does not have, so it fails (the only console error in r25 / r29-thumb: that 404, on purpose).

### Frames (img/; each opened, `scrollWidth` = width; sign-in name replaced by «الإدارة»)
- **r24** Management's step, names: `r24-ar-1366`, `r24-ar-360`, `r24-rowsend-ar-360` (rows box at its end: «اعرض ١٠ كمان»), `r24-end-ar-360` (dialog at its end: «على حساب مين؟», the charge line, the sticky foot).
- **r25** photos: `r25-ar-360` (photo 12 ticked, its stepper on the second line), `r25-end-ar-360`. Total «هتتعمل تاني: صورتين (نسختين) من ٣٦ (٧، ١٢)».
- **r26** the maker's WhatsApp: `r26-names-ar-360`, `r26-names-en-360`, `r26-photos-ar-360`, `r26-photos-en-360` (today's real message from `src/dispatch.js`, the new lines marked). Texts below.
- **r27** the check, faulty again: `r27-ar-360` (the 2 remade names, none ticked, «لسه ما اخترتش ولا اسم من ٢»), `r27-one-ar-360` («هتتعمل تاني: اسم واحد من الـ٢ اللي رجعوا (منى سامي)»), `r27-end-ar-360`. The button keeps «فيه مشكلة: يتعاد» (ruling 13).
- **r28** `r28-row-ar-360` (the amber line «يتعاد: اسمين من ٦٠ (منى سامي، يوسف عادل)», chip ×٢), `r28-band-ar-360` («إعادة: افحص الاسمين دول بس», «الأسامي: منى سامي، يوسف عادل», «من أصل ٦٠ قطعة»).
- **r29** edge states: `r29-longoff-ar-360` / `r29-long-ar-360` (#27 not ticked / ticked), `r29-twice-ar-360` (search «أحمد», #١٢ ticked, #٤٠ not), `r29-thumb-ar-360` (photo 21 the empty box), `r29-nomatch-ar-360` («مفيش اسم بالكلام ده.», «كلهم» off while the search has text), `r29-none-ar-360` / `r29-noneend-ar-360` (nothing ticked, «اختار اسم واحد على الأقل.» in the foot), `r29-more-ar-360` / `r29-moreend-ar-360` (all 60 shown, sticky foot holds).

### r26 texts (Arabic, English; the photos message the same shape)
```
🔁 إعادة لشغلانة اتعملت قبل كده، مش طلب جديد. القطع دي بس:
*الكود:* 1031-01-01
📋 الأسامي اللي تتعاد بس (٢ من ٦٠): منى سامي، يوسف عادل.
*الكمية:* ٢
*المشكلة:* الطباعة مش زي التصميم
*على حسابكم زي ما اتفقنا: من غير حساب جديد.*
• الأسامي اللي تتعاد (PDF، صفحة لكل نسخة): https://…
📷 الصور اللي تتعاد بس: ٧ (١٠ × ١٥ سم ×١)، ١٢ (١٣ × ١٨ سم ×١).   • الصور اللي تتعاد (ZIP، فولدر لكل مقاس)

📋 Only these names are remade (2 of 60): منى سامي, يوسف عادل   · Quantity: 2 · What was wrong: The print doesn't match the design
📷 Only these photos are remade: 7 (10 × 15 cm ×1), 12 (13 × 18 cm ×1)   · Photos to remake (ZIP, a folder per size)
```
Photo 12 is ×1 (her report: one copy of 12), not the spec's example «١٢ (١٣ × ١٨ سم ×٢)».

### Choices of mine the UX designer or the chief of staff may want to confirm (no wording invented beyond these)
1. Management's legend uses `help.whichNames` / `help.whichPhotos` (no Management-only key in §11.5).
2. The fixed hint for photos reads «العميل اختار: ٧، ١٢» (the numbers only).
3. Button: `prb.remakeOkN` with the counted names / photos: «اعمل اسمين تاني», «اعمل صورتين تاني» (photos counted in photos, not copies).
4. All names ticked: «هتتعمل تاني: الـ٦٠ كلهم» (no list). «كلهم فيهم المشكلة» on photos ticks every copy.
5. The check band's title for names: `remake.check.two` in names, «إعادة: افحص الاسمين دول بس» / "Remake: check these 2 names only".
6. Management's one note sits above the rows box (with the search), not under it as the counters' total does, so it never scrolls away with the rows.
7. Photo search matches the start of the number («٢» shows 2 and 20–29).

### Could not do / left
- The two-line clamp never shows at 360 in the dashboard dialog: the sample's long name, and even a 60-character name (today's cut), fit two lines there. It does work (checked at a 240 px box). So r29 shows the long name not ticked and ticked, not a «…».
- The 404 of photo 21's thumbnail is on purpose (r25, r29-thumb); no other console errors.
- A stray scratch data folder `/g-data-r2` was made by a mistyped command of mine (an unset variable); the safety check refused my `rm -rf` of it, so it is still there for someone to remove. It holds only an empty made-up shop (no order).

### R2b fix round (ds-consistency "R2 frames" fixes 2-5, spec §11 "Wording after the frames", ruling 20)
- **Shared (`mock/PIECES-READY-R2b` written; `PIECES-READY` point 7):** «شيل الكل» (`.ap-clear`) in `--ink` with the same underline (was `--accent`, 4.31:1 on the note); each name in the note a `<bdi>` and the list on its own line (`.ap-chosen-list{display:block}`); `buildTicks({ noteClass })`: `'na-note'` (default) or `'help-about'` for her sheet; one focus ring, the row's (`.ap-tick:has(input:focus)`, the box's own outline off), also after «اعرض كمان»; words in `ticksWords`: «أنهي أسماء فيها المشكلة؟», `remakeWhichNames` «أنهي أسماء تتعمل تاني؟», `remakeWhichPhotos` «أنهي صور تتعمل تاني؟», `photosList`, `namesLabel` «الأسماء: …», `checkNames.*` / `checkPhotos.*`; `PiecesMock.photosPick()` gives «الصور ٧، ١٢ (نسختين)».
- **«كلهم» on photos** sets every photo's copies to its full count (photo 12 at ٣); **«شيل الكل»** clears every tick, and a photo ticked again starts at 1 copy (ruling 18 f).
- **Frames:** legend «أنهي أسماء / صور تتعمل تاني؟» (also at the check, r27); photos hint «العميل اختار: الصور ٧، ١٢ (نسختين)»; «الأسماء: …» in the report, band and maker's message («📋 الأسماء اللي تتعاد بس…», «الأسماء اللي تتعاد (PDF…)»); r28's queue line keeps the names on their own line (today's separator after it dropped, so the next line doesn't start with «،»).
- **r26 problem lines differ on purpose:** they follow the two reports of §11.8, which are of two kinds: the names were printed faint (kind "print": «الطباعة مش زي التصميم») and the photos arrived scratched (kind "damaged": «وصلت مكسورة أو فيها عيب»). The message gives the kind's words only, as r14 does.
- Re-shot: r24 (ar 1366, ar 360, rowsend, end), r25 (both), r26 (four), r27 (three), r28 (row, band), r29 (all nine).

### R2c fix round (qa-verdict-r2.md, ruling 21, spec §11 "Copies rule")
- **Copies rule (21a):** `PiecesMock.photosPick()` now gives each photo's own copies, only above 1: «العميل اختار: الصور ٧، ١٢» (with two copies of 12: «الصور ٧، ١٢ (نسختين)»); the total of copies stays only in Management's total line. Pre-fill unchanged (21c).
- **Names never break mid-name:** each name in the note is an inline box (`display:inline-block; max-width:100%`), so a name moves to the next line whole and only a name longer than the line wraps inside itself (r29-long: the long name starts its own line). The note's brackets are glued to the first and last name, so «)» never sits alone on a line. A bare photo number takes the line's direction, so «(٧، ١٢)» keeps its brackets right. The queue line in r28 uses the same inline boxes.
- **«، » between Arabic names in an English line too** (`listOf`: when the items are Arabic names, whatever the page language). The maker's English names line follows it: «… (2 of 60): منى سامي، يوسف عادل.»
- **Maker's photo message (21f):** «📷 الصور اللي تتعاد بس: ٧ (١٠ × ١٥ سم)، ١٢ (١٣ × ١٨ سم).» / "… 7 (10 × 15 cm), 12 (13 × 18 cm)." No «×١»; copies would read «١٢ (١٣ × ١٨ سم، نسختين)». The sample line under each message agrees (7, and one copy of 12).
- **r27-end-ar-360:** at 360 × 780 the whole check dialog fits, so the end shot was the same picture; it is now shot on a 360 × 640 phone, where the dialog scrolls to its foot.
- Re-shot: r24 (4), r25 (2), r26 (4), r27 (3), r28 (2), r29 (9). `mock/PIECES-READY-R2c` written for F.

## r30–r38 (ux-spec.md §12; rulings 23a, 24)
Built on today's two real dialogs from my local copy (server from /home/user/test, read only; scratch data under the
scratchpad: `mock/g-seed-r30.js` base/plain/plan, then `mock/g-r30-patch.js` moves the story to Thu 3 Dec; frames by
`mock/g-r30.js plain|plan`, page clock Thu 3 Dec 2:00 pm Cairo). A = «عند المطابع والورش» → the row's «فيها مشكلة»
(`[data-hj-act="bad"]`); B = «الإنتاج» → the item's «التفاصيل والملفات» → the part's «فيها مشكلة» (`[data-plan-redo]`).
- **What is added, and only this, in §12.2's order:** after today's reason field, the pieces field (`pieces-shared.js`
  `build`, as r18: `remake.which`, the hint, rows capped, `remake.total` / `remake.none`); «على حساب مين؟» (A: drawn in
  askForm's own radio markup with today's `house.paysWho` / `house.paysHouse` / `house.paysUs`, read from the page; B: today's
  own); Management's charge line under it (`remake.cost.house` / `.one` / `.us`). Today's titles, notes, labels, buttons
  are the page's own. New words: `hj.bad.notePieces` (r30, r31, r32, r37, r38) and `hj.bad.notePlanPieces` (r33, r38-plan)
  only, word for word from §12.3.
- **Shots** (img/): r30-ar-360 (top) and r31-ar-360 (its foot); r32-ar-360 (Operations, foot) + r32-top-ar-360; r33-ar-360 +
  r33-end-ar-360 (part B at Lotus Lane: navy, red, heather only, «من ٨»); r34-ar-360 + r34-end-ar-360 (B, part A: white and
  black only, «من ١٥»); r35-ar-1366 + r35-end-ar-1366; r36-ar-360 (mug); r37-ar-360 (foot, both errors) + r37-top-ar-360;
  r38-en-360 + r38-end-en-360 (plain, `notePieces`) and r38-plan-en-360 + r38-plan-end-en-360 (plan, `notePlanPieces`).
  The extra top/end shots are there because at 360 the step makes both dialogs scroll; every frame the spec lists exists.
- **Caption** «لو ده حصل في أول فحص» / "if this happened at the first check": for the card writer, not drawn in the frame
  (as r18b). All frames are the first check of 3 Dec; nothing in them was remade before.
- **r38 is two frames:** the two forced notes live in two different dialogs (a plain item's job, a plan's job), so one
  English frame cannot show both.
- **r36, one mug:** no pieces field, today's note «الشغلانة هترجع للإنتاج…», the radio added. I drew no charge line, because
  §12.5 says «على حساب مين؟» only; §12.2 would put `remake.cost.house.one` under it for Management. To decide (QA / UX).
- **r37:** both messages in today's one message place above the buttons, the reason's first (its field is first), then
  `remake.pickOne`; OK keeps «رجّعها للإنتاج»; no charge line while nothing is chosen.
- **Forced by today's dialogs:** A has no `.ask-radios` today, so the radio is new markup copied from askForm (ids
  `askf-9-*` in the mock only). In B the reason is a one-line text field (today's), in A a textarea: kept as they are.
  B at 1366 opens over the item's details panel (today's place), whose «الكود · العدد × المقاس» header is today's page, not
  mine. The radio's maker name in brackets breaks over two lines at 360 («(Cairo Print / House)»): today's paysField, as in
  r18; not changed here.
- **Rows scroll inside their box** (the r18 cap); the chosen row is scrolled into view only when needed, so in r34/r35 the
  white rows sit above. Sticky head «تتعمل تاني» at 360 (the «اتطلب» column shows from the wide layout only, as r18).
- **Checks:** no sideways scroll on any frame (scrollWidth 360 / 1366), no console errors, RTL right, steppers and radios
  44 px or more, no focus ring left on (focus blurred before each shot), contrast from the system's tokens only. No « · »
  beside Arabic digits in my parts; «المطبعة/الورشة» throughout.
- **Made-up second workshop «Lotus Lane Print Workshop»** (part B; price 75 a shirt): a web search found no company of that
  name, only unrelated printmaking studios with other names; as far as I can tell it is not a real company's name.
- **Not drawn:** the six states of §12.4 with no frame are listed in ux-spec.md §12.5 ("Not drawn"), each with the drawn frame it borrows from.
- **Re-shoot after QA (ruling 26):** r33 (both shots) and r38-plan (both shots) only. In A for a plan's job the hint under «أنهي قطع تتعمل تاني؟» / "Which pieces to make again?" is hidden (`noHint`; it stays for a plain item and in B), and `hj.bad.notePlanPieces` is the new §12.3 wording («… باقي الدفعة يتحسب سليم، وباقي الخطة زي ما هو.»). At 360 the note grows by one line (3 → 4 in both languages) and the fields move down by that one line; nothing is clipped, no sideways scroll. r36 stays as drawn (ruling 26a: no charge line without the pieces field).
