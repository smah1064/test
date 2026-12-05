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
