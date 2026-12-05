Approved design for #337 (from QA #330): «اعملها تاني» by piece: the customer says how many pieces have the problem, Management says which to make again, and only those are sent, charged and checked (owner's yes, 5 Dec)

**For the main chat.** All of this is the main chat's to build (the dashboard, the order page, the server). Nothing here touches the editor. Parts of the server work sit in files other chats own (`src/stock.js` and `src/wh-*.js`: Warehouse; `src/accounting.js`, `src/ledger.js`: Accounting); the main chat judges who writes them.

**Decided by Management before the design.** On #330 (5 Dec 2026, 15:43 Cairo, posted by the main chat): the customer picks which pieces, and how many, have the problem; Management picks which and how many to make again; only those go back to «الإنتاج» and to the printer or workshop, and only they are charged.

**Approved by the owner.** In answer to the sheet of cards R0 to R4 (`index.html`, `sheets/`, 20 pages, each question with our recommendation), Management wrote (5 Dec 2026, 19:02 Cairo):

> A. Yes for all and make the sample photo room

("make the sample photo room" is another task, #323.) The sheet's header told him: "A yes approves the design only. It goes to the main chat for building only after you also say 'send it'." His yes means the cards quoted below as he read them, and their pictures, with the changes in the next section.

| Card | Management's decision | For this file |
|---|---|---|
| R0 | His 5 Dec decision, drawn. No objection to the box "Follows from your decision of 5 Dec; say if not" | Build as drawn. The box's three points (waste, packs, who pays at «عند المطابع والورش») are build rules |
| R1 | Yes | The same piece step at the check, at «عند المطابع والورش» and in a work plan's part |
| R2 | Yes, **but it has no picture yet** | **Not in this file.** Names lists and photo sets ticked one by one follow separately, after their picture is approved |
| R3 | Yes | The printer's or workshop's message says it is a remake and lists only those pieces |
| R4 | Yes | The charge shown in the step before pressing, to Management only |

**Task:** 2026-12-05-remake-which-pieces · branch `uiux/design-work` · folder `docs/uiux/work/2026-12-05-remake-which-pieces/` · the sheet he read: `index.html` (pages in `sheets/card-*.png`). Order of authority: this file > `cards.md` (R0 to R4, quoted below) > `rulings.md` (1 to 17) > `ux-spec.md` section 10 ("Changes after the QA verdict") > the rest of `ux-spec.md` sections 1 to 9 > `ds-consistency.md` > `ds-check.md` > `qa-verdict.md` (with its re-confirmation) > `notes-G.md`, `notes-F.md`, `notes-H.md` > `mock/`. **Not part of this file:** `ux-spec.md` section 11, ruling 18, the block "==== R2" at the end of `mock/pieces-shared.css`, `PiecesMock.buildTicks()` and the frames `img/r20…` to `img/r29…`: they are R2's, still being drawn.

## Changed since the pictures (read this first)

The design was drawn against the live code at `f4ae39ff`. The live code moved this afternoon (last change to `src/` and `public/`: `231ff6aa`). Every "today" line and number in this file is from that tree. The approved pictures are kept as he saw them. Build these, not the pixels:

**(a) The reason is already kept as a kind and a note (QA #334): the team's screens use `redoWhy`; the maker's message names the kind only.** Built: `REDO_KINDS` and `redoWhy(r, lang)` (`src/app.js:380-388`), the client's `redoWhy(r)` (`public/js/admin.js:4699`), and `redoKind` / `redoNote` sent by «مشاكل العملاء» (`public/js/admin-problems.js:639`, stored at `src/app.js:10418-10419`). The queue row (`admin.js:2261`), the pill line (`:1961`), the plan's line (`:2651`) and the activity log (`src/app.js:10472`) already read `redoWhy` (“kind: her note”): they stay as built, and the check band's «السبب: …» and `remake.before.*` use it too. **The printer's or workshop's message and e-mail do not** (ruling 19 b, as picture r14 shows): they carry the kind's words alone, from `REDO_KINDS[kind]` in the message's language (the same words as `prb.kind.*`). Her own note never goes to a printer or workshop. The English frames r13 and r16 show the kind in Arabic because they were drawn before #334: build the kind in the reader's language.

**(b) The shipped e-mail is passive now (QA #333): the approved "several pieces" sentence must follow it.** `notify.againShipped` (`src/notify.js:1019-1037`) now says «{product} اتعمل من جديد مخصوص ليك، واتشحن ودلوقتي في الطريق ليك.» / “Your {product} was made again just for you, and it has shipped: it is on its way to you.”, and `test/notify-shipped.test.js` refuses «عملنالك», «عملنا» and “We made” in that e-mail. The approved words for several pieces (picture `r12-email-shipped-many`) say «عملنالك …» / “We made …”. Build the passive form in "Wording" below; the picture is kept as he saw it. (Ruling 19 a.)

**(c) The remade piece's own «طلبات جاهزة للشحن» card (QA #332, QA #326) lists every size today; by piece it lists only the remade pieces.** Built this afternoon: `src/app.js:9863-9878` sends the item's full `quantities` "so the packer packs them all" (shown by `admin.js:2033-2043`, packing list `:2077`). The new parcel holds only the remade pieces, so this card, its packing list and the order panel's «القطعة الجديدة» box (`admin.js:3282-3285`) show `again.pieces` only. Not drawn: today's card with fewer chips.

**(d) The remake's record is deleted when the piece is checked fine** (`if (status === 'printed') delete it.redo`, `src/app.js:10438`), and everything in (c), the shipped e-mail and her page's "ready" and "shipped" lines come after that. Keep the remade lines on `it.again` too (for example `again.pieces`), set where `it.again` is set (`src/app.js:10387`).

**(e) A remake at our cost is already charged on top of the first making (QA #330 point 2): build on it.** `remakeCharge(item, c)` (`src/accounting.js:276-281`, `test/acct-remake-330.test.js`) needs no change if the remake trip is priced for the remade pieces only (part 8): one shirt of 23 at our cost is then 1,380 + 70 = 1,450, not 1,380 + 1,610.

**(f) One order of the lines in the step, in all three places.** Pictures r3, r4 and r8 show: rows, total, «على حساب مين؟», then the charge line. Pictures r18 and r18b show the charge line above «على حساب مين؟». Build one order everywhere, r3's (ruling 19 c; the charge follows the answer it depends on): reason (where there is one) → rows → total → `remake.before.*` → «على حساب مين؟» → charge line (Management only) → blank-short line → buttons.

**(g) Management's packs legend needs its own key.** Picture r7 shows «كام باكو؟» over the rows; that was the customer's key `help.howManyPacks`, dropped after QA. Build it as `remake.whichPacks` (in "Wording").

**(h) The stepper's words need dashboard keys.** The spec put «من ٤», «واحدة أقل: …», «واحدة كمان: …» in `public/js/i18n-help.js`, which `admin.html` does not load (`admin.html:580-620`). Put the three in `public/js/i18n.js` as `remake.ofN`, `remake.less`, `remake.more` and use them on both screens (`order.html:120` loads `i18n.js`).

## The cards as he read them

Quoted from `cards.md` (the full text is there; each card's "Today" and "After" are the build parts below). Where a card names a picture as `.webp`, the file in `img/` is the same name with `.png`.

**R0. What you decided on 5 Dec, drawn (no question).** Six steps (her form, «مشاكل العملاء», «اعملها تاني», «الإنتاج», her order page, the check): parts 2 to 9.

"Follows from your decision of 5 Dec; say if not: (a) Only the remade pieces' blanks are recorded as waste and taken again from stock. Today all the item's blanks are written off (23 blank T-shirts for one shirt). (b) Things sold in packs (cards, stickers…) are remade as whole packs, never part of a pack. (c) If you say yes to question 1: «عند المطابع والورش» asks "Who pays?" when a job comes back with a problem. Today it never asks, and the printer or workshop always pays."

"Your decision also covers: One piece (one mug): nothing new, not one extra tap. One pack: «الباكو كله هيتعمل تاني». Several of one line (5 mugs): «كام واحدة فيها المشكلة؟» with one counter; packs: «كام باكو فيه المشكلة؟», rows «باكو ١٠٠ كارت» «من باكوين». Management can change her pick; her own pick stays shown. If she named none: «العميل ماحددش أنهي قطع: اقرا الملاحظة.» Operations gets the same step without «علينا إحنا» and without any amount. A blank short in the warehouse never stops the remake: a line says it goes on the "to buy" list. From the second remake, the step says «اتعملت تاني قبل كده…» with the date and reason. If the order changed meanwhile, nothing is remade and a line says «ماتعملتش تاني: القطع اللي اخترتها مابقتش زي اللي في الطلب…», with how to try again. The damaged piece is still not sent back by the customer, as today."

**R1. The same piece step at the check, at «عند المطابع والورش», and in a work plan's part?** Part 10. "Your yes also covers: The 21 good shirts count as done and wait for the rest. «عند المطابع والورش» asks who pays, a money change (box (c) in R0). The check page's top line becomes «افحص كل قطعة: السليمة تروح للتغليف، واللي فيها مشكلة تتعاد.» (it no longer says always at the printer's cost)."

**R3. The printer's or workshop's WhatsApp says it is a remake and lists only those pieces?** Part 8. "Your yes also covers: the same lines in the e-mail to a printer or workshop."

**R4. Show the charge in the step before pressing, to Management only?** Part 6, point 7. "Your yes also covers: «بنحسب الحساب…» while it is worked out; «… مالهاش سعر للقطعة دي لسه: الحساب بيتسجل لما تتسعّر.»; the same line in the check's step (R1). Operations and Finance never see it."

**Not drawn (the sheet's last card).** "Four texts for several pieces on her page, with the same look as the drawn ones and only the words changed" (`help.res.remadeMany`, `help.res.remadeDoneMany`, `track.now.againReadyMany`, `track.now.againShippedMany`); no part of a pack; no packaging line; Operations sees no charge.

## Today, in short

Each part below gives today's file and line. **Rights today:** Operations has `orders.work` and `production` and no amounts; Finance has `orders.view` and `orders.amounts` and no `orders.work` (`src/roles.js:73-78`); amounts are stripped for everyone without `orders.amounts` (`NO_AMOUNTS`, `src/app.js:7545`); «علينا إحنا» is Management's alone (`role === 'owner'` in `paysField`, `admin.js:3194-3200`; `ownerOnly` on the server). **Not built anywhere today** (searched `src/` and `public/`): pieces on a report, pieces on a remake, `blanksOurs`, `.ask-pieces`, `pieces-fit`, any `remake.*` word.

## What to build, in build order

One sample story runs through every picture: order POD-1001 (a Classic T-shirt, 23 pieces in 10 colour and size lines; a mug; 2 packs of 100 cards), a made-up customer, a sample printer “Cairo Print House” with a price of EGP 70 a shirt. She reports one black M shirt.

### 1. The data, first (server; details in "Server")
Her report keeps `pieces: [{ key, qty }]` and the remake keeps Management's `redo.pieces`, both by the item's line keys (`plans.linesOf`, `src/plans.js:27-31`; a plan's part: `plans.partLines`, `:109-113`). Everything after reads `redo.pieces` (and `again.pieces`).

### 2. Her form: «كام واحدة فيها المشكلة؟»
- **Screen:** the «في مشكلة» sheet on her order page, phone first. **Today:** `formHtml` (`public/js/i18n-help.js:316-357`): «أنهي قطعة؟» picks a whole item (`:340`), then «حصل إيه؟»; checked by `PODHelp.check` (`:143-148`); sent as `{ itemId, kind, note }` (`public/order.html:790`) to `POST /api/orders/:id/problems` (`src/app.js:5639-5664`), which stores no pieces.
- **New:** when the picked item has more than one piece, a field opens under «أنهي قطعة؟», before «حصل إيه؟»: the legend `help.howManyBad` (packs: `help.howManyPacksBad`), the hint `help.howManyHint` (only when there are several colour and size lines), then one row per line, grouped by colour (the colour dot and name in bold), each row: the size, «من ٤» (`remake.ofN`), and a − n + stepper starting at 0. One line of 5 mugs: one row. Packs: rows «باكو ١٠٠ كارت» / «من باكوين» (`remake.packLine`, `remake.ofPacks.*`), counted in whole packs.
- **The stepper** is the shared part of part 5 (44 × 44 at every width, the number an `<output>`, `dir="ltr"` on the stepper only). On her sheet the rows do **not** scroll on their own (the sheet already scrolls its body, `public/css/help.css:77-96`), there is no total line, and on a computer «من ٤» sits beside the name with the rows capped at about 380 px (`mock/f-pieces.css`). `public/order.html` does not load `quantities.css`, so the colour dot rule comes with the field's own styles.
- **States:** one piece or one pack: no field, not one extra tap · nothing chosen on «ابعت لإبداع»: `help.piecesNeeded` inside the field under the hint (`.help-err`, `role="alert"`), the rows' border red, focus on the first stepper, the sheet stays open with everything she typed · another item picked: the counts clear · «زوّد صورة أو ملاحظة» later never changes the pieces · loading, offline, the server's other answers (`problemKind`, `problemItem`, `problemOpen`): as today, her choices kept · the server refusing the pieces (`problemPieces`): the same sentence in the same place.
- **Biggest case:** 10 lines in 5 colours at 360 px: every row on one line with the size, «من ٤» under it and the stepper at the row's end; the sheet's «ابعت لإبداع» stays stuck to its foot (today's).
- **Rights:** the customer, with her order link, as today (help opens once the order has shipped, `helpOf`, `src/app.js:503-517`).
- **Pictures:** `r10-form-before-*` (BEFORE) · `r11-form-*`, `r11-form-top-*`, `r11-form-end-*` · `r11-error-*` · `r11-one-line-*` · `r11-packs-*`.

### 3. Her report card and her order page name the pieces
- **Today:** `reportHtml` (`i18n-help.js:228-261`, the item at `:245-249`), `itemLine` (`:181-198`), `againHtml` (`:272-285`), `nowText` (`order.html:288-291`), the answers `help.res.remade`, `help.res.remadeDone`; server `againOf` (`src/app.js:520-525`), `publicProblem` (`:527-538`).
- **New:**
  1. Report card: a line `help.piecesLabel` «القطع: أسود M ×١» (several: «القطع: أسود M ×١، XL ×٢»; one line of several: «القطع: ٢ من ٥»; packs: «القطع: باكو واحد (١٠٠ كارت)»). It always shows **her** pick, also after Management changed it.
  2. Under the item, while a remake runs, the line names the pieces Management chose and never says the whole item is being made again: `help.again.lineMaking` → `help.again.lineReady.*` → `help.again.lineShipped.*`.
  3. The card «القطعة الجديدة» keeps today's words for one piece and becomes «القطع الجديدة» (`help.again.titleMany`) for more than one, each row `help.again.row`: «تيشيرت كلاسيك (أسود M ×١، XL ×٢): بنعملهم تاني دلوقتي».
  4. The tracking line: `track.now.againMakingMany` «بنعمل القطع الجديدة (٣ قطع)», `…ReadyMany`, `…ShippedMany`.
  5. The report's answer for several pieces: `help.res.remadeMany`, `help.res.remadeDoneMany`.
- **Rule:** "one" or "many" follows the number of pieces being made again (Management's pick).
- **States:** a report from before this build (no pieces): today's card and lines · the team's read-only view of her page: the same lines, read only · delivered: today's `help.again.delivered` words, with the list in the row.
- **Pictures:** `r11-card-*` · `r12-item-one-*`, `r12-item-many-*`, `r12-item-shipped-one-*` · `r12-card-one-*`, `r12-card-many-*`, `r12-card-shipped-one-*` · `r12-report-one-*`, `r12-report-many-*`, `r12-report-shipped-one-*`.

### 4. «مشاكل العملاء»: the row and the report
- **Today:** `rowHtml` (`public/js/admin-problems.js:160-175`), the facts list (`:191-196`), the buttons (`:240-249`), the failure line `prb-failed` (`:250`); server `adminProblem` (`src/app.js:5712-5733`).
- **New:** the row's line names her pieces between the item and the kind: «تيشيرت كلاسيك، أسود M ×١، وصلت مكسورة أو فيها عيب». The facts add `prb.d.pieces` «فيها المشكلة: أسود M ×١» under «القطعة».
- **States:** one piece or one pack: as today, no new row · she named none (an old report): no new row in the facts; the step says `prb.piecesNone` · Finance (no `orders.work`): reads the row and the facts, no buttons, as today (`prb.readOnly`) · loading and errors: as today.
- **Pictures:** `r2-report-ar-360`, `-ar-1366`, `-en-1366`, `r2-row-ar-360` (the name and phone in them are made up).

### 5. The shared field `.ask-pieces` and the dialog rule `pieces-fit`
- **Today:** `askForm` (`admin.js:3201-3233`) has text, select, textarea, radio and check fields, no stepper; its dialog has no max-height and no sticky buttons (`public/css/styles.css:2328-2335`, `public/css/admin-orders.css:209-213`); the plan editor's rows are scoped to `dialog.plan-dlg` and do not apply; `.ask-form textarea, .ask-form input { width: 100% }` (`styles.css:2332`) would stretch an input, so the number is an `<output>`.
- **New field type `pieces`** (one part, used on her sheet, in Management's step and at the check). The whole recipe is `mock/pieces-shared.css` up to the line "==== R2", and `PiecesMock.build` in `mock/pieces-shared.js`:
  - `fieldset.ask-pieces` > `legend` (700) + `p.ap-hint` (`--ink-2`, 13 px) + `div.ap-rows` + the total `p.na-note.ap-total` (neutral).
  - Rows: a sticky head `ap-head` on the dashboard (`remake.col.again` «تتعمل تاني»; on a computer also `remake.col.ordered` «اتطلب» over its own 64 px column); a colour group line `ap-grp` (`.qty-dot` + bold name); `ap-row` at least 44 px: the line's words (`overflow-wrap: anywhere`), «من ٤» (`ap-of`, 13 px `--ink-3`) under the name on a phone, and the stepper at the row's end.
  - Stepper: the shop's `.qty-step` look, `dir="ltr"`, `role="group"` with the line's name as its label; two buttons 44 × 44 at **every** width (the shop's 44 px rule is only at ≤ 820, `styles.css:1697`), labelled `remake.less` / `remake.more` with the line's words; the number an `<output aria-live="polite">` through `POD.num`; − is disabled at 0 and + at the line's limit (`opacity: .3`); a `:focus-visible` ring on both.
  - Zero stays readable: 700 in `--ink-2` (the Arabic «٠» at 400 read as a speck). A chosen row: the number in `--ink`, the stepper's border `--ink-3`.
  - The total has `role="status"` so a screen reader hears it change.
- **New dialog rule `pieces-fit`,** on every dashboard dialog that holds the field (never on her sheet): `dialog.ask-form.pieces-fit { max-height: calc(100dvh - 24px); overflow-y: auto; padding-bottom: 0 }`; its `.ask-form-btns` are `position: sticky; bottom: 0` on white with a top border; the rows scroll by themselves in `max-height: 40vh` with `overscroll-behavior: contain`; the two buttons are sized to their words on one line (`flex: 1 1 auto; white-space: nowrap`). This is the one change to how a dashboard dialog behaves: ten lines on a phone need more than its height, and the buttons must stay in view.
- **Colours and tokens:** nothing new: `--line`, `--ink`, `--ink-2`, `--ink-3`, `--accent`, the `.na-note` fill; weights 400 and 700; logical properties only.

### 6. Management's step: «أنهي قطع تتعمل تاني؟», who pays, and the charge (R0, R4)
- **Screen:** the dialog «اعملها تاني» in «مشاكل العملاء». **Today:** `remake()` (`admin-problems.js:626-642`): `askForm` with `prb.remakeAsk`, `prb.remakeNote` and `paysField`; sends `{ status: 'queued', redoReason, redoKind, redoNote, redoPays }` (`:639`) to `PATCH /api/admin/items/:itemId` (`src/app.js:10313`, this branch `:10410-10437`, `ownerOnly` at `:10421`); then marks the problem solved; toast `prb.done.remade`.
- **New, in this order:**
  1. Title: today's `prb.remakeAsk` «نعمل تيشيرت كلاسيك من الطلب POD-1001 تاني؟».
  2. Note: `prb.remakeNotePieces` when the item takes a blank of ours, `prb.remakeNoteNoBlank` when not (the `blanksOurs` flag, "Server" point 3).
  3. The field: legend `remake.which` (packs: `remake.whichPacks`), hint `remake.whichHint` (packs: `remake.packsOnly`), then the fixed line `remake.customerPick` «العميل اختار: أسود M ×١» (it never changes when Management changes the counts), or `prb.piecesNone` when she named none. The rows start filled in from her pick; every row's limit is its ordered count.
  4. Total: `remake.total` «هتتعمل تاني: قطعة واحدة من ٢٣»; nothing chosen: `remake.none` «لسه ما اخترتش ولا قطعة من ٢٣ قطعة» (never «٠ قطعة»).
  5. From the second remake: one muted line `remake.before.*` with the last remake's date and `redoWhy`.
  6. «على حساب مين؟»: today's `paysField`. With no blank of ours the first choice reads `house.paysHouseNoBlank` (no «والخامة السادة اللي باظت على حسابهم»).
  7. **The charge line (R4), Management only** (`role === 'owner'`), a neutral `.na-note`: the maker pays → `remake.cost.house.one` «الحساب: مفيش، Cairo Print House هتعملها تاني ببلاش» (more than one piece: `…two/few/many` «هتعملهم»); «علينا إحنا» → `remake.cost.us` «الحساب علينا: +٧٠ ج.م. (١ × ٧٠ ج.م.)»; while the server works it out → `remake.costing`; the maker has no price for it → `remake.cost.noPrice`. It follows the counts and the radio as they change.
  8. A blank short at the sending place: one amber `.na-note.warn`, `remake.blankShort`. It never stops the remake.
  9. Buttons, stuck to the foot: `prb.remakeOkN` «اعمل قطعة واحدة تاني» (the count follows the total; packs «اعمل باكو واحد تاني»); with nothing chosen it keeps today's «اعملها تاني» and pressing it shows `remake.pickOne` above the buttons (`.ask-form-msg`, the dialog stays open). «إلغاء» (`me.cancel`).
- **After saving:** toast `prb.done.remadeN` «رجعت للإنتاج: قطعة واحدة، والمشكلة اتحلت ✓»; the problem is marked solved as today; her e-mail in the right number ("Wording"). No undo, as today.
- **States:**
  - One piece (one mug): today's dialog exactly, no field (`r6-mug-en-360`). One pack: today's dialog plus the line `remake.onePack` «الباكو كله هيتعمل تاني (١٠٠ كارت).».
  - Packs: rows «باكو ١٠٠ كارت» / «من باكوين», total «هتتعمل تاني: باكو واحد من ٢».
  - She named none: `prb.piecesNone`, all rows at 0.
  - The server refuses (the order changed, or someone remade it meanwhile): the dialog is closed, nothing is remade, and `remake.refused` shows above the report's buttons (`prb-failed`, `role="alert"`); if the problem was closed meanwhile the list is drawn again without the button and the line stays.
  - Other failures (`ownerOnly`, offline): today's place and words.
  - **Operations:** the same step without «علينا إحنا» and without the charge line or any amount. **Finance:** no button, never opens the step. **Others:** no access to the tab.
  - Way back: «إلغاء», Escape, the phone's Back: nothing saved.
- **Biggest case:** 23 pieces in 10 lines at 360 px: the rows scroll inside 40vh under a sticky «تتعمل تاني» head; the total, «على حساب مين؟», the charge and the two buttons stay reachable; the dialog never grows past the screen.
- **Pictures:** `r1-before-*`, `r1-report-ar-360` (BEFORE) · `r3-step-*`, `r3-stepend-*` · `r3b-step-ar-360`, `r3b-stepend-ar-360` (her pick changed by Management) · `r4-us-*`, `r4-usend-*` («علينا إحنا») · `r5-opsend-ar-360` (Operations) · `r6-mug-en-360` · `r7-packs-ar-360`, `r7-packsend-ar-360` · `r8-short-*`, `r8-shortend-en-360` (blank short, made again before) · `r9-none-ar-360`, `r9-noneend-ar-360`, `r9-refused-ar-360`.

### 7. The queue row in «الإنتاج»
- **Today:** `admin.js:2261`: `house.toRedo`, the process, the maker, `redoWhy(item.redo)`; all the item's chips.
- **New, when the remake has pieces:** the amber words become `remake.row` «يتعاد: أسود M ×١ من ٢٣»; the process, the maker and `redoWhy` stay; the chips show only the remade lines. The order's own line keeps «٢٣ قطعة». Who pays is **not** on the row (it is on the check band). After a first check where some were fine (part 10) the row adds `remake.rest` «سليم ٢١ من ٢٣، والباقي بيتعاد».
- **States:** one piece, one pack or a remake of everything: today's row · packs: «يتعاد: باكو واحد من ٢» · loading, empty, errors: as today.
- **Pictures:** `r13-before-ar-360` (BEFORE) · `r13-ar-360`, `r13-en-1366` · `r18-card-ar-360`, `r18-card-en-1366` · `r18b-ar-360`.

### 8. The send: only those pieces are handed over, charged and named (R0, R3)
- **Today:** the send treats a remake as the whole item (`sendFiles`, `src/app.js:12351`; `sendRecord`, `:12418-12441`; `whUseArgs`, `:9797-9812`); a work plan's part is already cut to its own lines (`:12400-12417`, `whJobArgs`, `:9819-9825`).
- **New:** a remake with pieces is sent as a plan's part is today, with the remade lines as its lines:
  1. The slip of blanks counts only the remade pieces (1 blank black M shirt, not 23).
  2. The charge: the maker pays → no charge, as today (`redoSame`: amount 0, `redo: true`); «علينا إحنا» → `jobListCost` over the remade lines only (1 × 70, not 23 × 70), which `remakeCharge` then puts on top of the first making.
  3. **The message (R3),** in this order, as picture r14 shows: the greeting and today's opening line → `T.redo` (bold) → the job's lines as today, with «اللون / المقاس» and «الكمية» only for the remade lines («أسود، M ×١», «الكمية: ١») → `T.redoWhy` with the kind's words only, `REDO_KINDS[kind]` in the message's language, never her note and never `redoWhy` (a remake after a check has no kind: there the line carries the reason the team typed at the check) → `T.redoFree` (bold) when the maker pays; left out when «علينا إحنا» → the files and the link's end date as today.
  4. The same lines in the e-mail to a printer or workshop (`emailBody`, `src/dispatch.js:441`), and for each remade piece inside a message for several pieces together (`whatsappTextMany`, `:414-438`).
- **States:** one piece or one pack: the `T.redo`, `T.redoWhy`, `T.redoFree` lines with today's quantity lines · the maker changed for the remake (a different printer or workshop): the new maker is charged as for any job, and `T.redoFree` is left out (it is not their mistake) · a remake of a plan's part: the part's lines cut to the remade ones.
- **Rights:** `production` for the send, as today (`src/roles.js:196-197`).
- **Pictures:** `r14-before-ar-360` (BEFORE) · `r14-message-ar-360`, `r14-message-en-360`. The dashed outlines only mark the new lines; they are not part of the message.

### 9. The check: a remake band, only those pieces
- **Screen:** the card in «رجعت ومستنية الفحص» (and the same job at «عند المطابع والورش»). **Today:** `houseLine` (`admin.js:1958-1963`), `houseButtons` (`:1997-2000`, need `production`); 23 pieces, 10 chips, no word of a remake; the top line `q.help.back` (`public/js/i18n.js:1818`) ends “…is made again at the printer's or workshop's cost.”
- **New:**
  1. The page's top line `q.help.back` changes: «افحص كل قطعة: السليمة تروح للتغليف، واللي فيها مشكلة تتعاد.» (a remake can be at our cost now).
  2. A band on the card, built from existing parts (`.na-note` neutral, never amber or red; pills `.pill` with `--tone-info-bg` / `--tone-info-ink`): the title in bold `remake.check.*` «إعادة: افحص القطعة دي بس»; the pieces «أسود M ×١»; `remake.why` «السبب: …» with `redoWhy`, in `<bdi dir="auto">`; pills: who pays as words with no amount (`remake.pays.house` «على حساب Cairo Print House» or `remake.pays.us` «علينا إحنا»), the source (`remake.src.customer` «بعد مشكلة من العميل» or `remake.src.check` «بعد الفحص»), and from the second remake `remake.nth` «إعادة رقم ٢».
  3. Only the remade lines as chips (today's chips, fewer), with their codes; the order line drops «٢٣ قطعة»; one muted line `remake.ofTotal` «من أصل ٢٣ قطعة».
  4. Buttons as today: «التفاصيل والملفات», «سليمة ✓», «فيه مشكلة: يتعاد». «سليمة ✓»: the piece is done and the band goes. «فيه مشكلة: يتعاد»: part 10.
- **States:** a first making (no remake): today's card, no band · one piece: the band without chips · packs: «باكو واحد» · errors `jobMoved`, `waitsCount`: as today.
- **Rights:** whoever checks (`production`: Operations, Management) sees the band, who pays included, with no amount.
- **Pictures:** `r15-before-*` (BEFORE) · `r16-check-*` · `r17-second-*` (remake no. 2).

### 10. The same step at the check, at «عند المطابع والورش» and in a work plan's part (R1)
- **Today:** three dialogs that send back the whole item or the whole part: the check's (`admin.js:5330`; server `src/app.js:10398-10409`; its toast has an undo, `admin.js:5351-5360`); `checkBad` at «عند المطابع والورش» (`public/js/admin-house-jobs.js:844-856`: the reason only, no `redoPays`, so the maker always pays; `paysField` is not passed to that module, `admin.js:5385`); a plan's part (`admin.js:2808`; server `POST /api/admin/items/:itemId/jobs/:jobId/check`, `src/app.js:6832-6862`).
- **New:** each becomes the same step: today's reason box first (`house.redoWhy` «المشكلة (بتتسجّل مع الشغلانة)»; a plan's part: `plan.redoLabel`), then the field of part 5 with `remake.which` and `remake.whichHint` (no «العميل اختار» line: there is no customer's pick at a check), the total, «على حساب مين؟», the charge line for Management only, and the button, which keeps today's «فيه مشكلة: يتعاد» on one line. All rows start at 0.
  - **A first making:** every line of the item (or of the plan's part), each up to its ordered count. 2 of 23 faulty: «هتتعمل تاني: قطعتين من ٢٣»; only those 2 go back; the row then reads «يتعاد: أسود M ×٢ من ٢٣» with `remake.rest` «سليم ٢١ من ٢٣، والباقي بيتعاد»; the 21 good ones count as done and wait on the shelf for the rest.
  - **A remake found faulty again:** only the remade lines are shown, each up to its remade count: black M «من ١», never «من ٤». The total is `remake.totalRemade.oneOfOne` «هتتعمل تاني: القطعة دي» when one came back and one is chosen, else `remake.totalRemade` «هتتعمل تاني: قطعتين من الـ٣ اللي رجعوا». The server caps it the same way.
  - **«عند المطابع والورش»** gets the pieces field and now asks «على حساب مين؟» (pass `paysField` to the module and send `redoPays`): a money change he approved (R0 box (c), R1).
- **States:** the reason left empty: today's `house.redoNeed` · nothing chosen: `remake.pickOne` · one piece or one pack: today's dialog (plus «على حساب مين؟» at «عند المطابع والورش») · Operations: no «علينا إحنا», no charge line · the server refuses: `remake.refused` in the place each screen shows a failure today · the undo on the check's toast: open point 9.
- **Pictures:** `r18-before-ar-360` (BEFORE) · `r18-step-*`, `r18-card-*` (faulty again) · `r18b-step-ar-360`, `r18b-ar-360` (a first check; no date and no English twin).

### 11. Shipped: the new pieces, by name
- **Today:** see "Changed since the pictures" (c) and (d); `PATCH /api/admin/items/:itemId/again` (`src/app.js:6998-7030`); `notify.againShipped`.
- **New:** everything about the new parcel names only `again.pieces`: the shipping card and its packing list, the order panel's box, her page (`help.again.lineShipped.*`, the card's rows), and the e-mails in the right number ("Wording").
- **Pictures:** `r12-card-shipped-one-*`, `r12-item-shipped-one-*`, `r12-report-shipped-one-*` · `r12-email-answered-one-*`, `r12-email-answered-many-*` · `r12-email-shipped-one-*`, `r12-email-shipped-many-*` (the last shows the older "We made" sentence, see (b)).

## Server

1. **Her pick.** `POST /api/orders/:id/problems` (`src/app.js:5639`) takes `pieces: [{ key, qty }]`: required when the item has more than one piece (or more than one pack); each key one of the item's lines, each `qty` a whole number from 1 to that line's count, at least one line. Otherwise 400 `problemPieces` (“Choose at least one piece.” / «اختار قطعة واحدة على الأقل.», in `src/i18n.js`). Stored on the problem as given, never changed afterwards. `publicProblem` and `adminProblem` send it back with each line's words (colour, size, count), so no screen has to look the line up again. One piece or one pack: the field is ignored.
2. **Management's pick.** `PATCH /api/admin/items/:itemId` takes `redoPieces: [{ key, qty }]` in both branches (`src/app.js:10398-10409` and `:10410-10437`), and the plan job's check (`:6832-6862`) takes `pieces`. Stored as `redo.pieces` (and in the `redos` history; a plan's part: on `job.redos`). Checked on the server, whatever the screen sent: every key is a line of the item (or of the part); each `qty` is at most the ordered count; when the piece being checked is itself a remake, the keys are within `redo.pieces` and each `qty` at most its remade count; at least one piece. If not, **nothing is changed** and the answer is 409 `remakePieces`, which the dashboard shows as `remake.refused`. This is also what answers "someone changed the order or remade it meanwhile". All pieces chosen = today's whole-item remake. One piece or one pack: nothing sent, today's flow.
3. **`blanksOurs`** (does not exist today). The item sent to the dashboard (`adminItemBase`, `src/app.js:718-760`) and the problem's `item` carry `blanksOurs: true` when the product's recipe takes a blank of ours (`stock.planForItem`, `src/stock.js:339-350`) or the item has blank moves of its own. The screen uses it only to choose the words with or without «الخامة السادة» (`prb.remakeNotePieces` / `prb.remakeNoteNoBlank`, `house.paysHouse` / `house.paysHouseNoBlank`). Production supplies are never named in this step (they count as spent the day they are handed over).
4. **Waste: only the remade pieces' blanks.**
   - **Exactly what today does.** When an item that was finished or shipped goes back with a reason, `stock.itemBack(store.db, it.id, { remade: true, … })` runs (`src/app.js:10380-10382`). In it (`src/stock.js:459-489`), **every** stock move of kind `use` for that item that is not undone and not already settled by a customer's return note (`custBack`) is turned into waste: `Object.assign(mv, { kind: 'waste', wasUse: true, note, changedAt })` (`:484-486`). It takes no pieces and does not look at who pays. So one damaged shirt of 23 writes off all 23 blank shirts, and when the item is checked fine again `useForItem` (`src/stock.js:325-334`, called at `src/app.js:10439-10448`) takes the whole recipe again for all 23. The warehouse's reserve, issue and slip also count every piece (`whUseArgs`, `src/app.js:9797-9812`).
   - **At the check** (the job is back from the maker and not yet finished, `src/app.js:10398-10409`) `itemBack` is **not** called: the blanks handed over are settled by the storekeeper's return note, line by line (good, spoiled, missing; the gap is charged to the printer or workshop by default, `src/wh-house.js`). That stays; only the new hand-over changes (it counts the remade lines).
   - **After.** `itemBack` gets the remade lines and writes off only their share: the right blank for each line (one black M shirt), splitting a move that holds several pieces (`splitMove`, `src/stock.js:496`). The other pieces' moves stay as they are. When the remade pieces are checked fine, only their recipe is taken again.
   - **What stands in the way today:** `useForItem` does nothing while any `use` move of the item is left (`tookFor`, `src/stock.js:321`, `:326`). After a by-piece write-off 22 moves are left, so the remade shirt's new blank would never be taken. The remake needs its own take (by trip, or by the remade lines), and the warehouse's reserve and issue need the remade lines (as `whJobArgs` does for a plan's part).
   - A customer's return note keeps winning over all of this, as today (`custBack`).
5. **Packs are remade whole.** A pack line is counted in packs on her form, in the step, on the slip and on the charge (`jobListCost` already prices by pack, `perPack`, `src/app.js:12055-12080`); the server refuses a count that is not a whole number of packs.
6. **The charge, for the remade pieces only.** In `sendRecord` (`src/app.js:12418-12441`): the maker pays and it is the same maker → as today, amount 0 with `redo: true`, and its `pieces` and text name the remade lines; «علينا إحنا» → `jobListCost` over `redo.pieces`. `remakeCharge` (`src/accounting.js:276-281`) is unchanged: it recognises the charge by its date after the first `pays: 'us'` redo and adds it on top of the first making (`againWhole` / `againPrint` / `againEmb`, `:313-318`); the same in `src/ledger.js:1183-1195` and `src/wh-control.js:472-473`. The step's charge line (R4) must show the same number the send will charge: one server answer for the chosen lines (the count, the price, the amount, whether the maker has a price), to Management only; with it, to everyone who has the step, the blank-short answer for those lines (the blank's name and how many short at the sending place).
7. **For the screens.** The dashboard's item carries `redo.pieces`, how many times it was remade and the last remake's date and reason (today only `redo` is sent, `src/app.js:746`); a plain source for the band's pill, `'customer'` or `'check'` (today `redo.after` and `redo.kind` are set only by «مشاكل العملاء»); `againOf` (`src/app.js:520-525`) carries the new pieces with their words.
8. **What must not change.**
   - Prepayment only: a remake never asks the customer for money. She still does not send the damaged piece back (`help.within`).
   - «علينا إحنا» is Management's alone (`ownerOnly`), on every route that takes `redoPays`.
   - The maker pays by default; a remake at the same maker's cost is charged nothing.
   - `remakeCharge` and its test; the kind and note of QA #334; the passive shipped e-mail of QA #333; the statement line of QA #326 that names no single size.
   - One open report per item (`problemOpen`). Statistics count a remake once (`src/stats.js`).
   - Who sees amounts, and Finance's read-only view of a report.
   - Nothing is made without a customer's order: a remake is always pieces of an order's item, after her report or a failed check, and never more than were ordered. Everything is made at a printer or workshop; nothing in house.
   - A blank short never stops a remake or a send.

## States and edge cases

Each part lists its own states. The cases that cut across parts:

| Case | What happens |
|---|---|
| One piece, or one pack | No field on any screen; today's dialogs and words; one pack adds `remake.onePack` in the step |
| One line of several (5 mugs) | One row; «القطع: ٢ من ٥»; row «يتعاد: ٢ من ٥» |
| Several colour and size lines | The list reads «أسود M ×١، XL ×٢» (the colour once per group) |
| Management changes her pick | «العميل اختار: …» and her report card keep her pick; her item line and everything after show Management's |
| Old report or old remake (no pieces) | `prb.piecesNone` in the step; today's words everywhere else |
| No blank of ours (cards on the printer's paper, stickers) | The words without «الخامة السادة» (`blanksOurs` false) |
| Operations · Finance · no right to the tab | The same steps with no «علينا إحنا», no charge line, no amount · reads «مشاكل العملاء», no button · as today |
| Loading, offline, other server errors | As today on each screen; the charge line shows `remake.costing` until the answer comes; a failed answer hides it and never blocks the button |
| Biggest case | Parts 2 and 6 (23 pieces in 10 lines at 360 px). Also: a maker's name of 30 letters wraps inside the radio and the pill, never wider than the screen |

## Wording

Counts: «قطعة واحدة / قطعتين / ٣ قطع / ١١ قطعة» from today's `piecesText` on the dashboard (`adminQty.n.*`, `admin.js:790`) and `PODAftercare.piecesText` on her page (`qty.piece`, `qty.piecesFew`, `qty.pieces`, `public/js/i18n-aftercare.js:128-129`); packs from `gift.unit.pack.*` (`public/js/i18n-gifts.js:54-57`). `{list}` is the dashboard's line words (`qtyLineWords`, `admin.js:2596-2600`). `{house}` is isolated as `paysField` does. Numbers, dates and money through `POD.num`, `POD.date`, `money()`.

### Her form and pages (`public/js/i18n-help.js`)

| Key | English | Arabic |
|---|---|---|
| `help.howManyBad` | How many have the problem? | كام واحدة فيها المشكلة؟ |
| `help.howManyPacksBad` | How many packs have the problem? | كام باكو فيه المشكلة؟ |
| `help.howManyHint` | Choose from each colour and size. | اختار من كل لون ومقاس. |
| `help.piecesNeeded` | Choose at least one piece. | اختار قطعة واحدة على الأقل. |
| `help.piecesLabel` | Pieces: {list} | القطع: {list} |
| `help.again.titleMany` | Your new pieces | القطع الجديدة |
| `help.again.lineMaking` | Making again: {list} | بنعمل تاني: {list} |
| `help.again.lineReady.one` | Your new piece is ready and ships soon: {list} | القطعة الجديدة جاهزة وهتتشحن قريب: {list} |
| `help.again.lineReady.two` / `.few` / `.many` | Your new pieces are ready and ship soon: {list} | القطع الجديدة جاهزة وهتتشحن قريب: {list} |
| `help.again.lineShipped.one` | Your new piece shipped on {date}: {list} | القطعة الجديدة اتشحنت يوم {date}: {list} |
| `help.again.lineShipped.two` / `.few` / `.many` | Your new pieces shipped on {date}: {list} | القطع الجديدة اتشحنت يوم {date}: {list} |
| `help.again.row` | {name} ({list}): {state} | {name} ({list}): {state} |
| `help.again.makingMany` | We are making them again | بنعملهم تاني دلوقتي |
| `help.again.readyMany` | Made again: they ship soon | اتعملوا تاني وهيتشحنوا قريب |
| `help.res.remadeMany` | We'll make them again and send them to you | هنعملهم تاني ونبعتهملك |
| `help.res.remadeDoneMany` | We made them again and they reached you | عملناهملك تاني ووصلولك |
| `track.now.againMakingMany` | We are making your new pieces ({pieces}) | بنعمل القطع الجديدة ({pieces}) |
| `track.now.againReadyMany` | Your new pieces are made: they ship soon | القطع الجديدة اتعملت وهتتشحن قريب |
| `track.now.againShippedMany` | Your new pieces have shipped | القطع الجديدة اتشحنت |

Today's keys for one piece stay (`help.again.*`, `help.res.remade*`, `track.now.again*`, `help.which`, `help.within`). Not built (dropped after QA): `help.pieces`, `help.piecesHint`, `help.howMany`, `help.howManyPacks`.

### Both screens (`public/js/i18n.js`, area `remake`)

| Key | English | Arabic |
|---|---|---|
| `remake.ofN` | of {n} | من {n} |
| `remake.less` | One less: {line} | واحدة أقل: {line} |
| `remake.more` | One more: {line} | واحدة كمان: {line} |
| `remake.packLine` | Pack of {copies} | باكو {copies} |
| `remake.ofPacks.one` | of 1 pack | من باكو واحد |
| `remake.ofPacks.two` | of 2 packs | من باكوين |
| `remake.ofPacks.few` | of {n} packs | من {n} باكوهات |
| `remake.ofPacks.many` | of {n} packs | من {n} باكو |

### «مشاكل العملاء» (`public/js/i18n-admin-problems.js`)

| Key | English | Arabic |
|---|---|---|
| `prb.d.pieces` | With the problem | فيها المشكلة |
| `prb.piecesNone` | The customer didn't say which: read the note. | العميل ماحددش أنهي قطع: اقرا الملاحظة. |
| `prb.remakeNotePieces` | The pieces you choose go back to Production, their spoiled blanks are recorded as waste, and the problem is marked solved. | القطع اللي هتختارها هترجع للإنتاج، وخامتها السادة اللي باظت هتتسجل هالك، والمشكلة هتتعلّم إنها اتحلت. |
| `prb.remakeNoteNoBlank` | The pieces you choose go back to Production, and the problem is marked solved. | القطع اللي هتختارها هترجع للإنتاج، والمشكلة هتتعلّم إنها اتحلت. |
| `prb.remakeOkN` | Make {pieces} again | اعمل {pieces} تاني |
| `prb.done.remadeN` | Back to Production: {pieces}; the problem is solved ✓ | رجعت للإنتاج: {pieces}، والمشكلة اتحلت ✓ |

Kept: `prb.remakeAsk`, `prb.remakeNote` (one piece, a blank of ours), `prb.remakeOk` (one piece, and the button with nothing chosen), `prb.done.remade`, `me.cancel`.

### The step, the queue and the check (`public/js/i18n.js`, area `remake`)

| Key | English | Arabic |
|---|---|---|
| `remake.which` | Which pieces to make again? | أنهي قطع تتعمل تاني؟ |
| `remake.whichPacks` | How many packs? | كام باكو؟ |
| `remake.whichHint` | Only these go back to Production and to the printer or workshop. | دول بس اللي هيرجعوا للإنتاج وللمطبعة/الورشة. |
| `remake.packsOnly` | Packs are made again whole. | الباكو بيتعمل تاني كله. |
| `remake.onePack` | The whole pack is made again ({copies}). | الباكو كله هيتعمل تاني ({copies}). |
| `remake.customerPick` | The customer chose: {list} | العميل اختار: {list} |
| `remake.col.ordered` | Ordered | اتطلب |
| `remake.col.again` | Again | تتعمل تاني |
| `remake.total` | To be made again: {pieces} of {of} | هتتعمل تاني: {pieces} من {of} |
| `remake.none` | None chosen yet, of {of} | لسه ما اخترتش ولا قطعة من {of} |
| `remake.totalRemade.oneOfOne` | To be made again: this piece | هتتعمل تاني: القطعة دي |
| `remake.totalRemade` | To be made again: {pieces} of the {of} that came back | هتتعمل تاني: {pieces} من الـ{of} اللي رجعوا |
| `remake.pickOne` | Choose at least one piece. | اختار قطعة واحدة على الأقل. |
| `remake.before.one` | Made again once before: {date}, {reason} | اتعملت تاني قبل كده مرة: {date}، {reason} |
| `remake.before.two` | Made again twice before; last: {date}, {reason} | اتعملت تاني مرتين قبل كده، آخرهم: {date}، {reason} |
| `remake.before.few` | Made again {n} times before; last: {date}, {reason} | اتعملت تاني {n} مرات قبل كده، آخرهم: {date}، {reason} |
| `remake.before.many` | Made again {n} times before; last: {date}, {reason} | اتعملت تاني {n} مرة قبل كده، آخرهم: {date}، {reason} |
| `remake.cost.house.one` | Charge: none, {house} makes it again free | الحساب: مفيش، {house} هتعملها تاني ببلاش |
| `remake.cost.house.two` / `.few` / `.many` | Charge: none, {house} makes them again free | الحساب: مفيش، {house} هتعملهم تاني ببلاش |
| `remake.cost.us` | Charge, at our cost: +{amount} ({n} × {price}) | الحساب علينا: +{amount} ({n} × {price}) |
| `remake.cost.noPrice` | {house} has no price for this yet: it is charged once it is priced. | {house} مالهاش سعر للقطعة دي لسه: الحساب بيتسجل لما تتسعّر. |
| `remake.costing` | Working out the charge… | بنحسب الحساب… |
| `remake.blankShort` | Blanks: {name} is {n} short at the sending place. Sending doesn't wait; it goes on the “to buy” list. | الخامة السادة: {name} ناقص {n} في مكان التسليم. الإرسال مش بيستنى، وهتدخل قائمة الشراء. |
| `remake.refused` | Not made again: the pieces you chose don't match the order any more. Someone may have changed it or remade them meanwhile. Press “Make it again” and choose again. | ماتعملتش تاني: القطع اللي اخترتها مابقتش زي اللي في الطلب. ممكن حد عدّله أو عملها تاني في نفس الوقت. دوس «اعملها تاني» واختار من جديد. |
| `remake.row` | To redo: {list} of {of} | يتعاد: {list} من {of} |
| `remake.rest` | {done} of {all} fine; the rest being made again | سليم {done} من {all}، والباقي بيتعاد |
| `remake.check.one` | Remake: check this piece only | إعادة: افحص القطعة دي بس |
| `remake.check.two` | Remake: check these 2 pieces only | إعادة: افحص القطعتين دول بس |
| `remake.check.few` | Remake: check these {n} pieces only | إعادة: افحص الـ{n} قطع دول بس |
| `remake.check.many` | Remake: check these {n} pieces only | إعادة: افحص الـ{n} قطعة دول بس |
| `remake.why` | Why: {reason} | السبب: {reason} |
| `remake.pays.house` | At {house}'s cost | على حساب {house} |
| `remake.pays.us` | At our cost | علينا إحنا |
| `remake.src.customer` | After a customer problem | بعد مشكلة من العميل |
| `remake.src.check` | After the check | بعد الفحص |
| `remake.nth` | Remake no. {n} | إعادة رقم {n} |
| `remake.ofTotal` | Of {pieces} in all | من أصل {pieces} |
| `house.paysHouseNoBlank` | The printer or workshop ({house}): made again free | على حساب المطبعة/الورشة ({house}): تتعاد ببلاش |
| `q.help.back` (changed) | Check each piece: the good ones go to packing, and one with a problem is made again. | افحص كل قطعة: السليمة تروح للتغليف، واللي فيها مشكلة تتعاد. |

Kept: the `house.redo*` and `house.pays*` words (`house.paysHouse` when a blank of ours), `house.toRedo` (one piece, or the whole item), `plan.redo*`, `hj.bad.*`. In the refusal, “Make it again” / «اعملها تاني» is the button's own name (`prb.remakeOk`); at the check the button named is «فيه مشكلة: يتعاد» (`house.redo`): fill the name in, do not type it twice.

### Server words (`src/i18n.js`)

| Key | English | Arabic |
|---|---|---|
| `problemPieces` | Choose at least one piece. | اختار قطعة واحدة على الأقل. |
| `remakePieces` | (the dashboard shows `remake.refused` for it) | |

### The printer's or workshop's message (`src/dispatch.js`, table `T`)

| Key | English | Arabic |
|---|---|---|
| `T.redo` | 🔁 Remake of a job made before, not a new order. Only these pieces: | 🔁 إعادة لشغلانة اتعملت قبل كده، مش طلب جديد. القطع دي بس: |
| `T.redoWhy` | What was wrong: {reason} | المشكلة: {reason} |
| `T.redoFree` | At your cost, as agreed: no new charge. | على حسابكم زي ما اتفقنا: من غير حساب جديد. |

`{reason}` in `T.redoWhy` is the kind's words alone (“Arrived broken or damaged” / «وصلت مكسورة أو فيها عيب»), never the customer's note. One piece or one pack: `T.redo` ends after “not a new order.” / «مش طلب جديد.» (no list to announce); our reading, open point 4.

### Her e-mails (`src/notify.js`; no keys there today)

| E-mail | English | Arabic |
|---|---|---|
| Answer, remade, more than one piece (`problemAnswered`) | We are making {pieces} of your {product} again ({list}). You can follow them on your order page, and we will write to you when they ship. | هنعملك {pieces} من {product} من جديد ({list}). تقدر تتابعهم من صفحة طلبك، وهنبعتلك لما يتشحنوا. |
| Shipped, more than one piece: subject | Order no. {n}: your new pieces are on their way · ebda3 | طلبك رقم {n}: القطع الجديدة في الطريق |
| Shipped, more than one piece: text (passive, see "Changed since the pictures" (b)) | {pieces} of your {product} were made again just for you, and they have shipped: they are on their way to you. | {pieces} من {product} اتعملوا من جديد مخصوص ليك، واتشحنوا ودلوقتي في الطريق ليك. |

One piece: today's words in both e-mails.

## Pictures

All in `img/`, PNG, named `<frame>-<ar|en>-<360|1366>.png` (`-*` above means every language and width drawn). BEFORE frames are today's screens. Today's code stores no pieces, so «أسود M ×١» and the remake words were put into the pictures by hand; names, phones and dates in them are made up.

Each part above lists its own frames. Do not build from `r5-ops-ar-360` (the same pixels as r3-step; the Operations view is `r5-opsend`), nor from what "Changed since the pictures" corrects.

## What his yes also covers, and what it does not

**Covers:** everything quoted above under "Follows from your decision", "Your decision also covers", "Your yes also covers" and "Not drawn". Each is built in the parts above.

**Does not cover:**
- **R2: names lists and photo sets ticked one by one.** He said yes to the idea; it has no picture yet. It follows separately, after its picture is approved. Until then a names list or a photo set keeps today's flow (she writes which ones in her note).
- A button "make all of it again" (`remake.all` was written and never drawn): not built.
- A new look for anything not drawn: the shipping card, the order panel's box and the statement line only show fewer pieces in today's look.
- Any change to who may choose «علينا إحنا», to the price lists, to refunds, or to her sending a piece back.

## Our readings and forced choices (ours, not his words)

1. Points (g) and (h) of "Changed since the pictures": the four added keys. (Points (a), (b) and (f) are ruled: ruling 19.)
2. After a check there is no kind, so the maker's message carries the reason the team typed there (the team's words, not a customer's).
3. «إعادة رقم ٢» counts the item's remakes (`item.redos`; a plan's part: the job's own `redos`), whichever pieces they were.
4. All pieces chosen is today's whole-item remake, with today's words on the row.
5. When the chosen lines have different prices, the charge line's brackets show each group: «(١ × ٧٠ ج.م. + ٢ × ٨٠ ج.م.)». Not drawn.
6. A remake sent to a different maker leaves out `T.redoFree` and is charged as any job.
7. `T.redo` for one piece ends before «القطع دي بس:».
8. The band's source pill reads a plain source field; today nothing stores it for a check's redo.

## Test list

**The biggest cases**
1. **23 pieces in 10 lines, one remade.** She picks black M ×1; follow it through parts 2 to 11: every screen, the slip, the charge, the message and her e-mail name that one piece. **Stock: one blank black M written off, the other 22 untouched; one taken again when checked fine.** At 360 px and 1366 px, Arabic and English: no sideways scroll, the buttons always in view, every target 44 px.
2. **A second remake of the same piece.** The remade black M fails the check: the step shows one row «من ١», total «هتتعمل تاني: القطعة دي»; the server refuses 2; the band then says «إعادة رقم ٢» and «بعد الفحص»; a later report by her shows `remake.before.two`.
3. **A pack product.** 2 packs of 100 cards: her form and the step count packs; one of two remade; no «الخامة السادة» words (`blanksOurs` false); the charge and the slip are for one pack; a part of a pack is refused by the server. One pack: no field, `remake.onePack`.
4. **A work plan with two makers.** A remake from «مشاكل العملاء» of some pieces: each job is sent again with only those pieces, each maker's message says remake, each job's charge reads its own `redos`; a part found faulty at its own check sends back only the chosen lines of that part; the charge line per job (open point 6).

**Money**
5. `test/acct-remake-330.test.js` still passes; new: one shirt of 23 at our cost adds 70 on top of the first making (typed and priced), not 1,610; the maker pays adds nothing.
6. The step's charge line equals the charge the send records, for one piece, several lines and packs; `remake.cost.noPrice` when the maker has no price.
7. «علينا إحنا» from Operations is refused (`ownerOnly`) on all three routes; «عند المطابع والورش» now sends who pays.
8. Operations sees no amount in the step, the band, the row or the toast; Finance has no button.

**Stock**
9. Remake after shipping, by piece: only the remade lines' blanks become waste (a move of several pieces is split); a customer's return note still wins; set back by mistake (no reason) still returns everything to stock.
10. Checked fine again: only the remade lines' recipe is taken; nothing is taken twice; the warehouse's reserve, issue and slip count the remade lines.
11. At the check (never finished): no waste booked by this step; the return note settles the handed-over blanks as today.

**Refusals and old data**
12. The server refuses: no pieces; a key that is not a line; more than ordered; more than remade; a part of a pack. Nothing changes; `remake.refused` shows. Two people pressing together: the second is refused.
13. A report and a remake from before this build (no pieces): every screen shows today's words.

**Words and screens**
14. Counts in all four forms (1, 2, 3 to 10, 11 and more) in the total, the button, the toast, the band's title, `remake.before.*`, `remake.ofPacks.*`.
15. The reason is the kind in the reader's language plus her note on the row, the band and `remake.before.*` (`test/qa-5dec-pm.test.js` still passes); the maker's message and e-mail carry the kind only, and her note appears nowhere in them.
16. The message and the maker's e-mail: remake line, only those pieces, the problem, `T.redoFree` only when the maker pays; also inside a message for several pieces together.
17. Her e-mails: one piece keeps today's words, several use the new ones; `test/notify-shipped.test.js` still passes.
18. Keyboard and screen reader: the stepper's buttons are named with the line; the number and the total are announced; focus goes to the first stepper on an error; Escape saves nothing.
19. One mug end to end: no screen differs from today.

## Open technical points for the main chat

1. **Ruled (19 a):** the shipped e-mail for several pieces is passive, as in "Wording".
2. **Ruled (19 b):** the maker's message names the kind only; her note stays with the team.
3. **Where the pieces live after the check:** *we recommend `again.pieces`* (point (d) above). A remake before delivery has no `it.again` today (`src/app.js:10387`): see point 5.
4. **`T.redo` for one piece or one pack:** *we recommend ending it before «القطع دي بس:».*
5. **A remake while the order is shipped but not yet delivered.** Today that un-ships the whole order (`src/app.js:10388-10389`); help opens once the order has shipped. With one piece of 23 the parcel on its way still holds the other 22. *We recommend treating it as a new piece of its own (`it.again`) from the moment the order has shipped, not only after delivery; this changes QA #80's rule, so judge it.*
6. **A work plan with two makers.** From «مشاكل العملاء» every job of the plan is reset and gets the redo (`src/app.js:10384`, `:10429-10434`); at a later step's own check only that job is sent again (`:6857-6859`), although a piece spoiled at step 2 needs step 1 again too. *We recommend: from «مشاكل العملاء», every job with the chosen pieces, as today; at a job's check, that job only, as today, and Management resets the plan by hand when the piece itself is lost. The step's charge line then shows one line per maker.*
7. **The stock change** ("Server" point 4) is in the Warehouse chat's files. *We recommend it is built and tested with the rest, not after: without it a by-piece remake either writes off all 23 or never takes the new blank.*
8. **The charge answer for the step (R4):** a small Management-only answer from the server for the chosen lines, asked again as the counts change (with a short wait between presses). *We recommend the server works it out with `jobListCost`, so the line can never differ from the charge.*
9. **Undo.** The check's toast has an undo today (`admin.js:5351-5360`); «مشاكل العملاء» has none. *We recommend keeping each as it is, the undo putting the whole step back (the pieces with it).*
10. **`redos` keeps the last 10** (`slice(-10)`): «إعادة رقم ١١» would read wrong. *We recommend a counter beside the list.*
11. **The statement line for a remake's charge** (`src/app.js:12434-12440`, QA #326) can name the remade lines now that they are known. *Recommended; not drawn.*

## Outside this design, found on the way (yours to judge)

1. **The brackets around a maker's name split at 360 px** in today's «على حساب مين؟» radio and in the check dialog's title «إيه المشكلة فيه؟ (Cairo Print House)»: `paysField` isolates the name but leaves the brackets outside it (`admin.js:3196`; `house.redoAsk`, `public/js/i18n.js:1994`; `house.paysHouse`, `:1998`). Seen in r1, r3 to r9 and r18. Putting the brackets inside the isolate fixes it.
2. **The amber «يتعاد» words on the queue row are 4.2:1,** under the 4.5:1 rule: `.jl-redo { color: var(--warn, #b26b00) }` (`public/css/admin-orders.css:498`). QA suggests `--tone-warn-ink`.
3. **Read in the code, not run:** after a remake from «مشاكل العملاء» where the printer or workshop pays, the spoiled blank is booked as plain waste (`itemBack` does not look at who pays; we found nothing that charges it to the maker), while `house.paysHouse` says «والخامة السادة اللي باظت على حسابهم». Only the storekeeper's return note charges a maker for a gap today. Worth a look by whoever owns the books.

## Wording rules this file keeps

The maker is always «المطبعة/الورشة» / "the printer or workshop" (plural «المطابع والورش»). «الخامة السادة» / "blank" is the piece a product is made on; production supplies («مستلزمات إنتاج») are never named in these screens. Arabic in «…», English in “…”.

## Checked before sending

- Tree: branch `uiux/design-work` at `c3dd0b7e`; `src/` and `public/` last changed by `231ff6aa` (this afternoon's QA #326, #330 point 2, #332, #333, #334 included); drawn at `f4ae39ff`. Every file and line above was read in that tree on 5 Dec 2026, evening, with every file in the task folder and 15 of the pictures.
- Not run: the stock and charge statements are from reading the code and the tests. Context7 could not connect (proxy 403); nothing here depends on a library.
- No sign-in words, keys, scratch links or customers' data: POD-1001, “Cairo Print House” and the prices are made up. Nothing was posted, committed or pushed; `src/` and `public/` were not edited.
