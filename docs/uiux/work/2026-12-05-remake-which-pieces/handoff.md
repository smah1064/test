Approved design for #337 (from QA #330): «اعملها تاني» by piece: the customer says how many pieces have the problem, Management says which to make again, and only those are sent, charged and checked (owner's yes, 5 Dec)

**Management's OK to send:** given on 6 Dec 2026, 00:00 Cairo time. Asked "Send the remake build note (R1, R3, R4) to the main chat?" (question 8), his words: "Yes for 8 and 9".

**For the main chat.** All of this is the main chat's to build (the dashboard, the order page, the server). Nothing here touches the editor. Parts of the server work sit in files other chats own or share (stock and the warehouse: the Warehouse chat; the books: the Accounting chat): open point 7 lists them by owner, and the main chat judges who writes them.

**Decided by Management before the design.** On #330 (5 Dec 2026, 15:43 Cairo, posted by the main chat): the customer picks which pieces, and how many, have the problem; Management picks which and how many to make again; only those go back to «الإنتاج» and to the printer or workshop, and only they are charged.

**Approved by the owner.** In answer to the sheet of cards R0 to R4 (`index.html`, `sheets/`, 20 pages, each question with our recommendation), Management wrote (5 Dec 2026, 19:02 Cairo):

> A. Yes for all and make the sample photo room

("make the sample photo room" is another task, #323.) The sheet's header told him: "A yes approves the design only. It goes to the main chat for building only after you also say 'send it'." His yes means the cards quoted below as he read them, and their pictures, with the changes in the next section.

| Card | Management's decision | For this file |
|---|---|---|
| R0 | His 5 Dec decision, drawn. No objection to the box "Follows from your decision of 5 Dec; say if not" | Build as drawn. The box's points (a) waste and (b) packs are build rules here; (c), who pays at «عند المطابع والورش», is approved and follows with that dialog in the next note ("Approved, not in this note") |
| R1 | Yes | Built here for the place that was drawn, the check card in «الإنتاج» (part 10). The same step at «عند المطابع والورش» and in a work plan's part is approved too; it is drawn and follows in the next note, with pictures ("Approved, not in this note") |
| R2 | Yes; its picture approved on 5 Dec 2026, 19:56 Cairo time ("1 to 7 do all the recommended", question 7; a yes on the picture only) | **Not in this file.** Names lists and photo sets ticked one by one follow as the next note, once he says "send it" |
| R3 | Yes | The printer's or workshop's message says it is a remake and lists only those pieces |
| R4 | Yes | The charge shown in the step before pressing, to Management only |

**Task:** 2026-12-05-remake-which-pieces · branch `uiux/design-work` · folder `docs/uiux/work/2026-12-05-remake-which-pieces/` · the sheet he read: `index.html` (pages in `sheets/card-*.png`). Order of authority: this file > `cards.md` (R0 to R4, quoted below) > `rulings.md` (1 to 17, 19, 22, 23 and 25) > `ux-spec.md` section 10 ("Changes after the QA verdict") > the rest of `ux-spec.md` sections 1 to 9 > `ds-consistency.md` > `ds-check.md` > `qa-verdict.md` (with its re-confirmation) > `notes-G.md`, `notes-F.md`, `notes-H.md` > `mock/`. **Not part of this file:** `ux-spec.md` section 11, ruling 18, the block "==== R2" at the end of `mock/pieces-shared.css`, `PiecesMock.buildTicks()` and the frames `img/r20…` to `img/r29…`: they are R2's: its picture is approved (5 Dec 2026, 19:56 Cairo time) and its build note is the next note.

## Changed since the pictures (read this first)

The design was drawn against the live code at `f4ae39ff`. The live code moved since: this note was written against `231ff6aa`, and every "today" line and number in it was read again after the live branch was merged into `uiux/design-work` on 5 Dec 2026 at 23:45 Cairo time (merge `8dc1446c`; last change to `src/` and `public/`: `77bc0b44`). The approved pictures are kept as he saw them. Build these, not the pixels:

**(a) The reason is already kept as a kind and a note (QA #334): the team's screens use `redoWhy`; the maker's message names the kind only.** Built: `REDO_KINDS` and `redoWhy(r, lang)` (`src/app.js:381-389`), the client's `redoWhy(r)` (`public/js/admin.js:4731`), and `redoKind` / `redoNote` sent by «مشاكل العملاء» (`public/js/admin-problems.js:639`, stored at `src/app.js:10359-10360`). The queue row (`admin.js:2291`), the pill line (`:1991`), the plan's line (`:2681`) and the activity log (`src/app.js:10413`) already read `redoWhy` (“kind: her note”): they stay as built, and the check band's «السبب: …» and `remake.before.*` use it too. **The printer's or workshop's message and e-mail do not** (ruling 19 b, as picture r14 shows): they carry the kind's words alone, from `REDO_KINDS[kind]` in the message's language (the same words as `prb.kind.*`). Her own note never goes to a printer or workshop. The English frames r13 and r16 show the kind in Arabic because they were drawn before #334: build the kind in the reader's language.

**(b) The shipped e-mail is passive now (QA #333): the approved "several pieces" sentence must follow it.** `notify.againShipped` (`src/notify.js:1010-1029`) now says «القطعة الجديدة من {product} اتعملت مخصوص ليك، واتشحنت ودلوقتي في الطريق ليك.» / “Your {product} was made again just for you, and it has shipped: it is on its way to you.”, and `test/notify-shipped.test.js` refuses «عملنالك», «عملنا» and “We made” in that e-mail. The approved words for several pieces (picture `r12-email-shipped-many`) say «عملنالك …» / “We made …”. Build the passive form in "Wording" below; the picture is kept as he saw it. (Ruling 19 a.) **Since this evening the live build holds the same rule for every customer text** (commit `2035c412`: "Customer texts never say we make it ourselves (Management, 5 Dec): passive everywhere"). Today's words for one piece are now `help.again.making` «بتتعمل تاني دلوقتي» / “It is being made again”, `track.now.againMaking` «القطعة الجديدة بتتعمل» / “Your new piece is being made”, `help.res.remade` «هتتعمل تاني ونبعتهالك» / “It will be made again and sent to you”, `help.res.remadeDone` «اتعملت تاني ووصلتلك» / “Made again and delivered to you” (all in `public/js/i18n-help.js`), and the answer e-mail «القطعة (…) بتتعمل من جديد مخصوص ليك. …» / “The piece (…) is being made again just for you. …” (`problemAnswered`, `src/notify.js:1047`). The pictures r11 and r12 show the earlier active words for several pieces («بنعمل تاني: …», «بنعملهم تاني دلوقتي», «بنعمل القطع الجديدة (…)», «هنعملك …»). So six lines in "Wording" (each marked "passive: (b)") were made passive by Management's rule as the live build applies it (rulings 19 a and 28 a). The approved pictures show the earlier active words and are kept as he saw them.

**(c) The remade piece's own «طلبات جاهزة للشحن» card (QA #332) shows every size today; by piece it shows only the remade pieces.** Built this afternoon: an order already shipped gets a card of its own for a remade piece that is finished (`src/app.js:9804-9819`), and it sends the item's full `quantities`, as the ordinary order's card does since QA #326 ("so the packer packs them all", `:9833`). That card has one button, «سجّل إنها اتشحنت» (`admin.js:2073`), and no packing list. (Since this evening's fix to QA #332, live, the button also works from «الإنتاج» (`admin.js:3570-3571`), its dialog names the piece, and the card no longer shows the pill «قطعة واحدة: جاهز»: nothing here asks for those again.) The new parcel holds only the remade pieces, so this card and the order panel's «القطعة الجديدة» box (`admin.js:3314-3317`) show `again.pieces` only (part 11). Not drawn: today's card with fewer chips. By Management's answer of 19:56 (open point 5) this card of its own now also comes for an order that has shipped and is not yet delivered; nothing changes in the card's code for that (`src/app.js:9806` already asks only for `shipment.shippedAt`).

**(d) The remake's record is deleted when the piece is checked fine** (`if (status === 'printed') delete it.redo`, `src/app.js:10379`), and everything in (c), the shipped e-mail and her page's "ready" and "shipped" lines come after that. Keep the remade lines on `it.again` too (for example `again.pieces`), set where `it.again` is set (`src/app.js:10328`).

**(e) A remake at our cost is already charged on top of the first making (QA #330 point 2): build on it.** `remakeCharge(item, c)` (`src/accounting.js:276-281`, `test/acct-remake-330.test.js`) needs no change if the remake trip is priced for the remade pieces only (part 8). In the test's own numbers (a first making typed at 1,380, that is 23 × 60, and the printer's price of 70 a shirt): one shirt of 23 at our cost is then 1,380 + 70 = 1,450, not 1,380 + 1,610.

**(f) One order of the lines in the step, in both dialogs (Management's step and the check card).** Pictures r3, r4 and r8 show: rows, total, «على حساب مين؟», then the charge line. Pictures r18 and r18b show the charge line above «على حساب مين؟». Build one order everywhere, r3's (ruling 19 c; the charge follows the answer it depends on): reason (where there is one) → rows → total → `remake.before.*` → «على حساب مين؟» → charge line (Management only) → blank-short line → buttons.

**(g) Management's packs legend needs its own key.** Picture r7 shows «كام باكو؟» over the rows; that was the customer's key `help.howManyPacks`, dropped after QA. Build it as `remake.whichPacks` (in "Wording").

**(h) The stepper's words need dashboard keys.** The spec put «من ٤», «واحدة أقل: …», «واحدة كمان: …» in `public/js/i18n-help.js`, which `admin.html` does not load (`admin.html:571-611`). Put the three in `public/js/i18n.js` as `remake.ofN`, `remake.less`, `remake.more` and use them on both screens (`order.html:120` loads `i18n.js`).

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

Each part below gives today's file and line. **Rights today:** Operations has `orders.work` and `production` and no amounts; Finance has `orders.view` and `orders.amounts` and no `orders.work` (`src/roles.js:73-78`); amounts are stripped for everyone without `orders.amounts` (`NO_AMOUNTS`, `src/app.js:7488`); «علينا إحنا» is Management's alone (`role === 'owner'` in `paysField`, `admin.js:3226-3232`; `ownerOnly` on the server). **Not built anywhere today** (searched `src/` and `public/`): pieces on a report, pieces on a remake, `blanksOurs`, `.ask-pieces`, `pieces-fit`, any `remake.*` word. **The storekeeper** («أمين المخزن») has no access to «مشاكل العملاء» or to the step; of all this he sees only the smaller counts on the reserve, the issue note, the hand-over slip and the “to buy” list.

## What to build, in build order

One sample story runs through every picture: order POD-1001 (a Classic T-shirt, 23 pieces in 10 colour and size lines; a mug; 2 packs of 100 cards), a made-up customer, a sample printer “Cairo Print House” with a price of EGP 70 a shirt. She reports one black M shirt.

### 1. The data, first (server)
- **Her pick.** `POST /api/orders/:id/problems` (`src/app.js:5582-5607`) takes `pieces: [{ key, qty }]`, keyed by the item's lines (`plans.linesOf`, `src/plans.js:27-31`). Required when the item has more than one piece (or more than one pack): each key one of the item's lines, each `qty` a whole number from 1 to that line's count (packs: whole packs), at least one line. Otherwise 400 `problemPieces`. It is stored on the problem as given and never changed afterwards. `publicProblem` and `adminProblem` send it back with each line's words (colour, size, count), so no screen looks a line up again. One piece or one pack: the field is ignored.
- **Not for names lists or photo sets.** An item with a names list (`item.merge`) or a photo set (`kind: 'photoset'`) gets no counters and no `pieces`, on her form, in Management's step, at the check and on the server, although it has more than one piece: today's whole-item flow stays for them until R2's own note.
- **Management's pick** is kept as `redo.pieces` on the remake and, for everything after the check, as `again.pieces` ("Server" points 2 and 7; "Changed since the pictures" (d)). Every screen after her form reads those.

### 2. Her form: «كام واحدة فيها المشكلة؟»
- **Screen:** the «في مشكلة» sheet on her order page, phone first. **Today:** `formHtml` (`public/js/i18n-help.js:316-354`): «أنهي قطعة؟» picks a whole item (`:340`), then «حصل إيه؟»; checked by `PODHelp.check` (`:143-148`); sent as `{ itemId, kind, note }` (`public/order.html:752`) to `POST /api/orders/:id/problems` (`src/app.js:5582-5607`), which stores no pieces.
- **New:** when the picked item has more than one piece (and is not a names list or a photo set: part 1), a field opens under «أنهي قطعة؟», before «حصل إيه؟»: the legend `help.howManyBad` (packs: `help.howManyPacksBad`), the hint `help.howManyHint` (only when there are several colour and size lines), then one row per line, grouped by colour (the colour dot and name in bold), each row: the size, «من ٤» (`remake.ofN`), and a − n + stepper starting at 0. One line of 5 mugs: one row. Packs: rows «باكو ١٠٠ كارت» / «من باكوين» (`remake.packLine`, `remake.ofPacks.*`), counted in whole packs.
- **The stepper** is the shared part of part 5 (44 × 44 at every width, the number an `<output>`, `dir="ltr"` on the stepper only). On her sheet the rows do **not** scroll on their own (the sheet already scrolls its body, `public/css/help.css:77-96`), there is no total line, and on a computer «من ٤» sits beside the name with the rows capped at about 380 px (`mock/f-pieces.css`). `public/order.html` does not load `quantities.css`, but her page already has `.qty-dot` (`public/css/aftercare.css:95`, loaded at `order.html:28`), so the field need not bring its own dot there.
- **States:** one piece or one pack: no field, not one extra tap · a names list or a photo set: no field, today's form · nothing chosen on «ابعت لإبداع»: `help.piecesNeeded` inside the field under the hint (`.help-err`, `role="alert"`), the rows' border red, focus on the first stepper, the sheet stays open with everything she typed · another item picked: the counts clear · «زوّد صورة أو ملاحظة» later never changes the pieces · loading, offline, the server's other answers (`problemKind`, `problemItem`, `problemOpen`): as today, her choices kept · the server refusing the pieces (`problemPieces`): the same sentence in the same place.
- **Biggest case:** 10 lines in 5 colours at 360 px: every row on one line with the size, «من ٤» under it and the stepper at the row's end; the sheet's «ابعت لإبداع» stays stuck to its foot (today's).
- **Rights:** the customer, with her order link, as today (help opens once the order has shipped, `helpOf`, `src/app.js:502-516`).
- **Pictures:** `r10-form-before-*` (BEFORE) · `r11-form-*`, `r11-form-top-*`, `r11-form-end-*` · `r11-error-*` · `r11-one-line-*` · `r11-packs-*`.

### 3. Her report card and her order page name the pieces
- **Today:** `reportHtml` (`i18n-help.js:228-261`, the item at `:245-249`), `itemLine` (`:181-198`), `againHtml` (`:272-285`), `nowText` (`order.html:256-259`), the answers `help.res.remade`, `help.res.remadeDone`; server `againOf` (`src/app.js:519-524`), `publicProblem` (`:526-537`).
- **New:**
  1. Report card: a line `help.piecesLabel` «القطع: أسود M ×١» (several: «القطع: أسود M ×١، XL ×٢»; one line of several: «القطع: ٢ من ٥»; packs: «القطع: باكو واحد (١٠٠ كارت)»). It always shows **her** pick, also after Management changed it.
  2. Under the item, while a remake runs, the line names the pieces Management chose and never says the whole item is being made again: `help.again.lineMaking` → `help.again.lineReady.*` → `help.again.lineShipped.*`.
  3. The card «القطعة الجديدة» keeps today's words for one piece and becomes «القطع الجديدة» (`help.again.titleMany`) for more than one, each row `help.again.row`: «تيشيرت كلاسيك (أسود M ×١، XL ×٢): بيتعملوا تاني دلوقتي». For more than one piece the row's state is `help.again.makingMany`, `help.again.readyMany`, then `help.again.shippedMany` and `help.again.deliveredMany` (the last two are ours and not drawn: the words he approved for the item's line, in the card's row; only `r12-card-shipped-one` was drawn).
  4. The tracking line: `track.now.againMakingMany` «القطع الجديدة بتتعمل (٣ قطع)», `…ReadyMany`, `…ShippedMany`. Two pieces must read «(قطعتين)», which her page cannot say today ("Wording"). While the first parcel is still on its way this line does not replace the order's own line ("States" below).
  5. The report's answer for several pieces: `help.res.remadeMany`, `help.res.remadeDoneMany`.
  6. Her e-mails (`src/notify.js`: the answer, `problemAnswered`, `:1037-1065`; shipped, `againShipped`, `:1010-1029`): today's words for one piece; the words in "Wording" for more than one.
- **Rule:** "one" or "many" follows the number of pieces being made again (Management's pick).
- **States:** **the first parcel is still on its way while the new pieces are made** (Management's answer of 19:56, ruling 25 b; **not drawn**, no new words): the order keeps its own "on its way" line, and the card «القطعة الجديدة» / «القطع الجديدة» and the line under the item show with it, as drawn for after delivery. The page's top line must not become «القطع الجديدة بتتعمل (…)» while the first parcel is not delivered; from the order's delivery on it follows the new pieces, as today. Today `nowText` puts the new piece's line first as soon as there is one (`public/order.html:256-259`, the choice at `:258-259`), so this is a change there · a report from before this build (no pieces): today's card and lines · the team's read-only view of her page: the same lines, read only · delivered: `help.again.delivered` for one piece, `help.again.deliveredMany` for more, with the list in the row.
- **Pictures:** `r11-card-*` · `r12-item-one-*`, `r12-item-many-*`, `r12-item-shipped-one-*` · `r12-card-one-*`, `r12-card-many-*`, `r12-card-shipped-one-*` · `r12-report-one-*`, `r12-report-many-*`, `r12-report-shipped-one-*` · e-mails: `r12-email-answered-one-*`, `r12-email-answered-many-*`, `r12-email-shipped-one-*`, `r12-email-shipped-many-*` (the last shows the older “We made” sentence, and the item's line, the card's row and the answer e-mail for several pieces show the earlier active words: "Changed since the pictures" (b)).

### 4. «مشاكل العملاء»: the row and the report
- **Today:** `rowHtml` (`public/js/admin-problems.js:160-175`), the facts list (`:191-196`), the buttons (`:240-249`), the failure line `prb-failed` (`:250`); server `adminProblem` (`src/app.js:5655-5676`).
- **New:** the row's line names her pieces between the item and the kind: «تيشيرت كلاسيك، أسود M ×١، وصلت مكسورة أو فيها عيب». The facts add `prb.d.pieces` «فيها المشكلة: أسود M ×١» under «القطعة».
- **States:** one piece or one pack, a names list or a photo set: as today, no new row · she named none (an old report): no new row in the facts; the step says `prb.piecesNone` · Finance (no `orders.work`): reads the row and the facts, no buttons, as today (`prb.readOnly`) · loading and errors: as today.
- **Pictures:** `r2-report-ar-360`, `-ar-1366`, `-en-1366`, `r2-row-ar-360` (the name and phone in them are made up).

### 5. The shared field `.ask-pieces` and the dialog rule `pieces-fit`
- **Today:** `askForm` (`admin.js:3233-3265`) has text, select, textarea, radio and check fields, no stepper; its dialog has no max-height and no sticky buttons (`public/css/styles.css:2330-2337`, `public/css/admin-orders.css:209-213`); the plan editor's rows are scoped to `dialog.plan-dlg` and do not apply; `.ask-form textarea, .ask-form input { width: 100% }` (`styles.css:2334`) would stretch an input, so the number is an `<output>`.
- **New field type `pieces`** (one part, used on her sheet, in Management's step and at the check). The whole recipe is `mock/pieces-shared.css` up to the line "==== R2", and `PiecesMock.build` in `mock/pieces-shared.js`:
  - `fieldset.ask-pieces` > `legend` (700) + `p.ap-hint` (`--ink-2`, 13 px) + `div.ap-rows` + the total `p.na-note.ap-total` (neutral).
  - Rows: a sticky head `ap-head` on the dashboard (`remake.col.again` «تتعمل تاني»; on a computer also `remake.col.ordered` «اتطلب» over its own 64 px column); a colour group line `ap-grp` (`.qty-dot` + bold name); `ap-row` at least 44 px: the line's words (`overflow-wrap: anywhere`), «من ٤» (`ap-of`, 13 px `--ink-3`) under the name on a phone, and the stepper at the row's end.
  - Stepper: the shop's `.qty-step` look, `dir="ltr"`, `role="group"` with the line's name as its label; two buttons 44 × 44 at **every** width (the shop's 44 px rule is only at ≤ 820, `styles.css:1699`), labelled `remake.less` / `remake.more` with the line's words; the number an `<output aria-live="polite">` through `POD.num`; − is disabled at 0 and + at the line's limit (`opacity: .3`); a `:focus-visible` ring on both.
  - Zero stays readable: 700 in `--ink-2` (the Arabic «٠» at 400 read as a speck). A chosen row: the number in `--ink`, the stepper's border `--ink-3`.
  - The total has `role="status"` so a screen reader hears it change.
- **New dialog rule `pieces-fit`,** on every dashboard dialog that holds the field (never on her sheet): `dialog.ask-form.pieces-fit { max-height: calc(100dvh - 24px); overflow-y: auto; padding-bottom: 0 }`; its `.ask-form-btns` are `position: sticky; bottom: 0` on white with a top border; the rows scroll by themselves in `max-height: 40vh` with `overscroll-behavior: contain`; the two buttons are sized to their words on one line (`flex: 1 1 auto; white-space: nowrap`). This is the one change to how a dashboard dialog behaves: ten lines on a phone need more than its height, and the buttons must stay in view.
- **Colours and tokens:** nothing new: `--line`, `--ink`, `--ink-2`, `--ink-3`, `--accent`, the `.na-note` fill; weights 400 and 700; logical properties only.

### 6. Management's step: «أنهي قطع تتعمل تاني؟», who pays, and the charge (R0, R4)
- **Screen:** the dialog «اعملها تاني» in «مشاكل العملاء». **Today:** `remake()` (`admin-problems.js:626-642`): `askForm` with `prb.remakeAsk`, `prb.remakeNote` and `paysField`; sends `{ status: 'queued', redoReason, redoKind, redoNote, redoPays }` (`:639`) to `PATCH /api/admin/items/:itemId` (`src/app.js:10254`, this branch `:10351-10378`, `ownerOnly` at `:10362`); then marks the problem solved; toast `prb.done.remade`. The button that opens it is `prb.a.remake` «اعملها تاني» (`admin-problems.js:241`).
- **New, in this order** (never for a names list or a photo set: part 1):
  1. Title: today's `prb.remakeAsk` «نعمل تيشيرت كلاسيك من الطلب POD-1001 تاني؟».
  2. Note: `prb.remakeNotePieces` when the item takes a blank of ours, `prb.remakeNoteNoBlank` when not (the `blanksOurs` flag, "Server" point 3).
  3. The field: legend `remake.which` (packs: `remake.whichPacks`), hint `remake.whichHint` (packs: `remake.packsOnly`), then the fixed line `remake.customerPick` «العميل اختار: أسود M ×١» (it never changes when Management changes the counts), or `prb.piecesNone` when she named none. The rows start filled in from her pick; every row's limit is its ordered count.
  4. Total: `remake.total` «هتتعمل تاني: قطعة واحدة من ٢٣»; nothing chosen: `remake.none` «لسه ما اخترتش ولا قطعة من ٢٣ قطعة» (never «٠ قطعة»).
  5. From the second remake: one muted line `remake.before.*` with the last remake's date and `redoWhy`.
  6. «على حساب مين؟»: today's `paysField`. With no blank of ours the first choice reads `house.paysHouseNoBlank` (no «والخامة السادة اللي باظت على حسابهم»).
  7. **The charge line (R4), Management only** (`role === 'owner'`), a neutral `.na-note`: the maker pays → `remake.cost.house.one` «الحساب: مفيش، Cairo Print House هتعملها تاني ببلاش» (more than one piece: `…two/few/many` «هتعملهم»); «علينا إحنا» → `remake.cost.us` «الحساب علينا: +٧٠ ج.م. (١ × ٧٠ ج.م.)»; while the server works it out → `remake.costing`; the maker has no price for it → `remake.cost.noPrice`. It follows the counts and the radio as they change. Nothing chosen: the line is hidden (`r9-noneend-ar-360`). No printer or workshop known for the item: `{house}` reads `house.paysHouseAny` «اللي عملتها», as `paysField` does today. Packs at our cost: `{n}` counts packs and `{price}` is one pack's price, although `jobListCost` counts copies (ours, not drawn with an amount: open point 15).
  8. A blank short at the sending place: one amber `.na-note.warn`, `remake.blankShort`. It never stops the remake.
  9. Buttons, stuck to the foot: `prb.remakeOkN` «اعمل قطعة واحدة تاني» (the count follows the total; packs «اعمل باكو واحد تاني»); with nothing chosen it keeps today's «اعملها تاني» and pressing it shows `remake.pickOne` above the buttons (`.ask-form-msg`, the dialog stays open). «إلغاء» (`me.cancel`).
- **After saving:** toast `prb.done.remadeN` «رجعت للإنتاج: قطعة واحدة، والمشكلة اتحلت ✓»; the problem is marked solved as today; her e-mail in the right number ("Wording"). No undo, as today.
- **States:**
  - One piece (one mug): today's dialog exactly, no field (`r6-mug-en-360`). One pack: today's dialog plus the line `remake.onePack` «الباكو كله هيتعمل تاني (١٠٠ كارت).».
  - Packs: rows «باكو ١٠٠ كارت» / «من باكوين», total «هتتعمل تاني: باكو واحد من ٢».
  - She named none: `prb.piecesNone`, all rows at 0.
  - The server refuses (the order changed, or someone remade it meanwhile): the dialog is closed, nothing is remade, and `remake.refused` shows above the report's buttons (`prb-failed`, `role="alert"`; it is the server's own sentence, shown as the dashboard shows every server answer today, `admin-problems.js:587`); if the problem was closed meanwhile the list is drawn again without the button and the line stays.
  - A second press, two people pressing together, or a tab left open from before the release: the server refuses the same way ("Server" point 2).
  - **Another remake of the same item is still out** (approved by Management on 6 Dec 2026, 00:00 Cairo time, in words, not drawn; open point 12): she reported other pieces (XL ×2) while the first remade ones (black M ×1) are not yet back and checked. The server refuses, nothing is remade, **the problem stays open and no e-mail goes to her.** `remake.stillOut` shows where `remake.refused` shows (`prb-failed`), with the item's name. The button «اعملها تاني» stays, to be pressed again once the first remake is back and checked. When the report's item already shows a remake out and her report names pieces outside it, the press shows this line at once, without opening the step (ours); the server decides in any case. Asking again for pieces already in that remake gets `remake.refused`, never this line (ruling 28 b).
  - Other failures (`ownerOnly`, offline): today's place and words.
  - **Operations:** the same step without «علينا إحنا» and without the charge line or any amount. **Finance:** no button, never opens the step. **Others:** no access to the tab.
  - Way back: «إلغاء», Escape, the phone's Back: nothing saved.
- **Biggest case:** 23 pieces in 10 lines at 360 px: the rows scroll inside 40vh under a sticky «تتعمل تاني» head; the total, «على حساب مين؟», the charge and the two buttons stay reachable; the dialog never grows past the screen.
- **Pictures:** `r1-before-*`, `r1-report-ar-360` (BEFORE) · `r3-step-*`, `r3-stepend-*` · `r3b-step-ar-360`, `r3b-stepend-ar-360` (her pick changed by Management) · `r4-us-*`, `r4-usend-*` («علينا إحنا») · `r5-opsend-ar-360` (Operations) · `r6-mug-en-360` · `r7-packs-ar-360`, `r7-packsend-ar-360` · `r8-short-*`, `r8-shortend-en-360` (blank short, made again before) · `r9-none-ar-360`, `r9-noneend-ar-360`, `r9-refused-ar-360`.

### 7. The queue row in «الإنتاج»
- **Today:** `admin.js:2291`: `house.toRedo`, the process, the maker, `redoWhy(item.redo)`; all the item's chips.
- **New, when the remake has pieces:** the amber words (darker since QA #347, live: `--tone-warn-ink`, `public/css/admin-orders.css:498`; the pictures show the earlier amber) become `remake.row` «يتعاد: أسود M ×١ من ٢٣»; the process, the maker and `redoWhy` stay; the chips show only the remade lines. The order's own line keeps «٢٣ قطعة». Who pays is **not** on the row (it is on the check band). After a first check where some were fine (part 10) the row adds `remake.rest` «سليم ٢١ من ٢٣، والباقي بيتعاد».
- **States:** one piece, one pack or a remake of everything: today's row · packs: «يتعاد: باكو واحد من ٢» · loading, empty, errors: as today.
- **Pictures:** `r13-before-ar-360` (BEFORE) · `r13-ar-360`, `r13-en-1366` · `r18-card-ar-360`, `r18-card-en-1366` · `r18b-ar-360`.

### 8. The send: only those pieces are handed over, charged and named (R0, R3)
- **Today:** the send treats a remake as the whole item (`sendFiles`, `src/app.js:12265`; `sendRecord`, `:12332-12355`; `whUseArgs`, `:9738-9753`); a work plan's part is already cut to its own lines (`:12314-12331`, `whJobArgs`, `:9760-9766`).
- **New:** a remake with pieces is sent as a plan's part is today, with the remade lines as its lines:
  1. The slip of blanks counts only the remade pieces (1 blank black M shirt, not 23).
  2. The charge: the maker pays → no charge, as today (`redoSame`: amount 0, `redo: true`); «علينا إحنا» → `jobListCost` over the remade lines only (1 × 70, not 23 × 70), which `remakeCharge` then puts on top of the first making.
  3. **The message (R3),** in this order, as picture r14 shows: the greeting and today's opening line → `T.redo` (bold) → the job's lines as today, with «اللون / المقاس» and «الكمية» only for the remade lines («أسود، M ×١», «الكمية: ١») → `T.redoWhy` with the kind's words only, `REDO_KINDS[kind]` in the message's language, never her note and never `redoWhy` (a remake after a check has no kind: there the line carries the reason the team typed at the check; the line is left out when the kind is `other`, «حاجة تانية», which tells the maker nothing, and for a remake from «مشاكل العملاء» recorded before QA #334, whose only reason holds her note: ours) → `T.redoFree` (bold) when the maker pays; left out when «علينا إحنا» → the files and the link's end date as today.
  4. The same lines in the e-mail to a printer or workshop (`emailBody`, `src/dispatch.js:480`), and for each remade piece inside a message for several pieces together (`whatsappTextMany`, `:421-478`; since #286, live, it may hold pieces of several orders: the remake lines stay inside their own piece).
- **States:** one piece or one pack: the `T.redo`, `T.redoWhy`, `T.redoFree` lines with today's quantity lines · the maker changed for the remake (a different printer or workshop): the new maker is charged as for any job, and `T.redoFree` is left out (it is not their mistake) · a planned item remade from «مشاكل العملاء»: each job's lines cut to the remade ones.
- **Rights:** `production` for the send, as today (`src/roles.js:196-197`).
- **Pictures:** `r14-before-ar-360` (BEFORE) · `r14-message-ar-360`, `r14-message-en-360`. The dashed outlines only mark the new lines; they are not part of the message.

### 9. The check: a remake band, only those pieces
- **Screen:** the card in «رجعت ومستنية الفحص» in «الإنتاج». («عند المطابع والورش» lists the same job in today's row: no band was drawn for it, but the pieces and the count it shows must be the remade ones.) **Today:** `houseLine` (`admin.js:1988-1993`), `houseButtons` (`:2027-2030`, need `production`); 23 pieces, 10 chips, no word of a remake; the top line `q.help.back` (`public/js/i18n.js:1813`) ends “…is made again at the printer's or workshop's cost.”
- **New:**
  1. The page's top line `q.help.back` changes: «افحص كل قطعة: السليمة تروح للتغليف، واللي فيها مشكلة تتعاد.» (a remake can be at our cost now).
  2. A band on the card, built from existing parts (`.na-note` neutral, never amber or red; pills `.pill` with `--tone-info-bg` / `--tone-info-ink`): the title in bold `remake.check.*` «إعادة: افحص القطعة دي بس»; the pieces «أسود M ×١»; `remake.why` «السبب: …» with `redoWhy`, in `<bdi dir="auto">`; pills: who pays as words with no amount (`remake.pays.house` «على حساب Cairo Print House» or `remake.pays.us` «علينا إحنا»), the source (`remake.src.customer` «بعد مشكلة من العميل» or `remake.src.check` «بعد الفحص»), and from the second remake `remake.nth` «إعادة رقم ٢».
  3. Only the remade lines as chips (today's chips, fewer), with their codes; the order line drops «٢٣ قطعة»; one muted line `remake.ofTotal` «من أصل ٢٣ قطعة».
  4. Buttons as today: «التفاصيل والملفات», «سليمة ✓», «فيه مشكلة: يتعاد». «سليمة ✓»: the piece is done and the band goes. «فيه مشكلة: يتعاد»: part 10.
- **States:** a first making (no remake): today's card, no band · one piece: the band without chips · packs: «باكو واحد» · errors `jobMoved`, `waitsCount`: as today.
- **Rights:** whoever checks (`production`: Operations, Management) sees the band, who pays included, with no amount.
- **Pictures:** `r15-before-*` (BEFORE) · `r16-check-*` · `r17-second-*` (remake no. 2).

### 10. The same step at the check card in «الإنتاج» (R1)
- **Scope (rulings 22 e and 23 a).** R1 names three places, and Management said yes to all three. One was drawn and is built here: the check card in «الإنتاج» (r18, r18b). «عند المطابع والورش» and a work plan's part are drawn and follow in the next note; until then they keep today's flow ("Approved, not in this note").
- **Today:** the card's «فيه مشكلة: يتعاد» (`house.redo`) opens `askForm` (`admin.js:5350`) with the title `house.redoAsk` «إيه المشكلة فيه؟ (Cairo Print House)» (since QA #347, live, the key is «إيه المشكلة فيه؟ {house}» and the name arrives with its brackets, isolated together: `inBrackets`, `admin.js:3224-3225`), the reason box `house.redoWhy` «المشكلة (بتتسجّل مع الشغلانة)», `paysField` and the button `house.redo`; an empty reason shows `house.redoNeed`. It sends the whole item back (`src/app.js:10339-10350`). The toast `house.redoSaid` has an undo (`admin.js:5371-5380`); a failure shows as a toast (`:5384`).
- **New:** the same dialog, in this order: today's title and reason box, then the field of part 5 with `remake.which` and `remake.whichHint` (no «العميل اختار» line: there is no customer's pick at a check), the total, «على حساب مين؟», the charge line for Management only, and the button, which keeps today's «فيه مشكلة: يتعاد» on one line. All rows start at 0. It sends `redoPieces` with today's `redoReason` and `redoPays`.
  - **A first making:** every line of the item, each up to its ordered count. 2 of 23 faulty: «هتتعمل تاني: قطعتين من ٢٣»; only those 2 go back; the row then reads «يتعاد: أسود M ×٢ من ٢٣» with `remake.rest` «سليم ٢١ من ٢٣، والباقي بيتعاد»; the 21 good ones count as done and wait on the shelf for the rest (how the server keeps that: open point 13).
  - **A remake found faulty again:** only the remade lines are shown, each up to its remade count: black M «من ١», never «من ٤». The total is `remake.totalRemade.oneOfOne` «هتتعمل تاني: القطعة دي» when one came back and one is chosen, else `remake.totalRemade` «هتتعمل تاني: قطعتين من الـ٣ اللي رجعوا». The server caps it the same way.
- **States:** the reason left empty: today's `house.redoNeed` · nothing chosen: `remake.pickOne` · one piece or one pack, a names list or a photo set: today's dialog · Operations: no «علينا إحنا», no charge line · the server refuses: the refusal's sentence, naming this card's own button «فيه مشكلة: يتعاد» (`house.redo`), as a toast, where this card shows a failure today · saved: today's toast `house.redoSaid` with its undo (open point 9).
- **Pictures:** `r18-before-ar-360` (BEFORE) · `r18-step-*`, `r18-card-*` (faulty again) · `r18b-step-ar-360`, `r18b-ar-360` (a first check; no date and no English twin).

### 11. Shipped: the new parcel on the dashboard
- **Today:** "Changed since the pictures" (c) and (d); `PATCH /api/admin/items/:itemId/again` (`src/app.js:6941-6973`); the dashboard's words `again.*` (`public/js/i18n.js:2411-2416`) are singular.
- **New:** everything about the new parcel names only `again.pieces`: the remade piece's shipping card (the chips of those lines), the order panel's box (the list in brackets after the item's name, in the row at `admin.js:3316`: «تيشيرت كلاسيك (أسود M ×١، XL ×٢): خلصت وجاهزة للشحن»), her page and her e-mails (part 3). For more than one piece the title of the card and of the box is `again.titleMany`; the other `again.*` words stay as they are (ours, not drawn).
- **Pictures:** none of the dashboard; her side is in part 3.

## Server

1. **Her pick:** build part 1, with the rule that keeps names lists and photo sets out.
2. **Management's pick.** `PATCH /api/admin/items/:itemId` takes `redoPieces: [{ key, qty }]` in both branches (after finished or shipped, `src/app.js:10351-10378`; at the check, `:10339-10350`). It is stored as `redo.pieces` (and in the `redos` history; for a planned item remade from «مشاكل العملاء», on each job's own `redos` too, `:10370-10375`). Checked on the server, whatever the screen sent:
   - every key is a line of the item; each `qty` is a whole number, at most the ordered count (packs: whole packs); at least one piece;
   - when the piece being checked is itself a remake, the keys are within `redo.pieces` and each `qty` is at most its remade count;
   - **the item has not moved:** from «مشاكل العملاء» it must still be finished or shipped; at the check its job must still be "back". Today neither screen sends `from` (`admin-problems.js:639`, `admin-house-jobs.js:855`), so a second press on an item already back in the queue changes nothing, answers OK, and the problem is still marked solved;
   - **pieces already being made again are refused** (the second of two people pressing, or the same report pressed twice): every chosen piece is already in the remake that is out;
   - **other pieces of an item whose remake is still out are refused with their own answer** (Management, 6 Dec 2026, 00:00 Cairo time; open point 12): the item went back with a reason, its remade pieces are not yet back and checked fine, and the request asks for a line that is not in that remake, or for more of a line than it holds. Nothing is changed, the problem stays open and no e-mail goes to her. The answer is 409 `remakeStillOut`, whose sentence is `remake.stillOut` in "Wording". The running remake's own pieces (`redo.pieces`) tell the two refusals apart (ruling 28 b);
   - **no `redoPieces` at all from «مشاكل العملاء», for an item of more than one piece: refused** (our recommendation, ruling 22 b). A dashboard tab left open from before the release would otherwise remake all 23 again, which is #330 itself. This one refusal answers with today's sentence `badRequest` (“Something in the request was not right. Please refresh the page and try again.”, `src/i18n.js:29`), not with `remake.refused`: in that old tab there is nothing to choose again, and a refresh brings the step. No new words. This changes one existing case: `test/qa-5dec-pm.test.js` (about `:113`) remakes a delivered 5-piece item (M ×2, L ×3) with no `redoPieces`. It is the main chat's test and the main chat's call (open point 14);
   - no `redoPieces` at the check (the two dialogs that follow in the next note, "Approved, not in this note"): the whole of what came back, as today: every piece at a first making, and the same remade pieces when it is itself a remake, never back to all 23.

   If a check fails, **nothing is changed** and the answer is 409 `remakePieces`, whose sentence is `remake.refused` in "Wording" (the one case with no `redoPieces` at all answers `badRequest`, and other pieces while a remake is still out answer `remakeStillOut`, as said above). All pieces chosen = today's whole-item remake. One piece or one pack: nothing sent, today's flow. A names list or a photo set: no `redoPieces`, today's flow (part 1); the refusals above are not for them.
3. **`blanksOurs`** (does not exist today). The item sent to the dashboard (`adminItemBase`, `src/app.js:720-765`) and the problem's `item` carry `blanksOurs: true` when the product's recipe takes a blank of ours (`stock.planForItem`, `src/stock.js:339-350`) or the item has blank moves of its own. The screen uses it only to choose the words with or without «الخامة السادة» (`prb.remakeNotePieces` / `prb.remakeNoteNoBlank`, `house.paysHouse` / `house.paysHouseNoBlank`). Production supplies are never named in this step (they count as spent the day they are handed over).
4. **Waste: only the remade pieces' blanks.**
   - **Exactly what today does.** When an item that was finished or shipped goes back with a reason, `stock.itemBack(store.db, it.id, { remade: true, … })` runs (`src/app.js:10321-10323`). In it (`src/stock.js:459-489`), **every** stock move of kind `use` for that item that is not undone and not already settled by a customer's return note (`custBack`) is turned into waste: `Object.assign(mv, { kind: 'waste', wasUse: true, note, changedAt })` (`:484-486`). It takes no pieces and does not look at who pays. So one damaged shirt of 23 writes off all 23 blank shirts, and when the item is checked fine again `useForItem` (`src/stock.js:325-334`, called at `src/app.js:10380-10389`) takes the whole recipe again for all 23. The warehouse's reserve, issue and slip also count every piece (`whUseArgs`, `src/app.js:9738-9753`).
   - **At the check** (the job is back from the maker and not yet finished, `src/app.js:10339-10350`) `itemBack` is **not** called: the blanks handed over are settled by the storekeeper's return note, line by line (good, spoiled, missing; the gap is charged to the printer or workshop by default, `src/wh-house.js`). That stays; only the new hand-over changes (it counts the remade lines).
   - **After.** `itemBack` gets the remade lines and writes off only their share: the right blank for each line (one black M shirt), splitting a move that holds several pieces (`splitMove`, `src/stock.js:496`). The other pieces' moves stay as they are. When the remade pieces are checked fine, only their recipe is taken again.
   - **What stands in the way today:** `useForItem` does nothing while any `use` move of the item is left (`tookFor`, `src/stock.js:320`, `:326`). After a by-piece write-off 22 moves are left, so the remade shirt's new blank would never be taken. The same gate closes the hand-over slip to the printer or workshop (`src/warehouse-routes.js:1594` answers `whIssued`; `slipOpen`, `:1625`), the reserve (`src/wh-issue.js:97`), the issue (`:227`, `:258`) and two places in `src/wh-control.js` (`:656`, `:677`). So without a change there too, the slip of one blank (part 8) and the “to buy” line (the reserve feeds it) would not happen either. The remake needs its own take (by trip, or by the remade lines), and the warehouse's reserve and issue need the remade lines (as `whJobArgs` does for a plan's part).
   - A customer's return note keeps winning over all of this, as today (`custBack`).
5. **Packs are remade whole.** A pack line is counted in packs on her form, in the step, on the slip and on the charge (`jobListCost` already prices by pack, `perPack`, `src/app.js:11969-11994`); the server refuses a count that is not a whole number of packs.
6. **The charge, for the remade pieces only.** In `sendRecord` (`src/app.js:12332-12355`): the maker pays and it is the same maker → as today, amount 0 with `redo: true`, and its `pieces` and text name the remade lines; «علينا إحنا» → `jobListCost` over `redo.pieces`. `remakeCharge` (`src/accounting.js:276-281`) is unchanged: it recognises the charge by its date after the first `pays: 'us'` redo and adds it on top of the first making (`againWhole` / `againPrint` / `againEmb`, `:313-318`); the same in `src/ledger.js:1183-1195` and `src/wh-control.js:472-473`. The step's charge line (R4) must show the same number the send will charge: one server answer for the chosen lines (the count, the price, the amount, whether the maker has a price), to Management only; with it, to everyone who has the step, the blank-short answer for those lines (the blank's name and how many short at the sending place).
7. **For the screens.** The dashboard's item carries `redo.pieces`, how many times it was remade and the last remake's date and reason (today only `redo` is sent, `src/app.js:748`); a plain source for the band's pill, `'customer'` or `'check'` (today `redo.after` and `redo.kind` are set only by «مشاكل العملاء»); `againOf` (`src/app.js:519-524`) carries the new pieces with their words.
8. **What must not change.**
   - Prepayment only: a remake never asks the customer for money. She still does not send the damaged piece back (`help.within`).
   - «علينا إحنا» is Management's alone (`ownerOnly`), on every route that takes `redoPays`.
   - The maker pays by default; a remake at the same maker's cost is charged nothing.
   - `remakeCharge` and its test; the kind and note of QA #334; the passive shipped e-mail of QA #333; the statement line of QA #326 that names no single size (except open point 11).
   - One open report per item (`problemOpen`). Statistics count a remake once (`src/stats.js`).
   - Who sees amounts, and Finance's read-only view of a report.
   - Nothing is made without a customer's order: a remake is always pieces of an order's item, after her report or a failed check, and never more than were ordered. Everything is made at a printer or workshop; nothing in house.
   - A blank short never stops a remake or a send.
9. **A remake while the parcel is on its way (Management's answer, 5 Dec 2026, 19:56 Cairo time: yes).** From the moment the order has shipped, delivered or not, the remade pieces are a new piece of their own (`it.again`: QA #80's rule of 29 Nov, now from shipping and not only after delivery). The order stays "on its way", and the new pieces are shipped on their own, with their own shipped message. Today, in `PATCH /api/admin/items/:itemId` (`src/app.js:10326-10331`): `it.again` is set only when the order is delivered (`:10328`, `was === 'shipped' && o.shipment && o.shipment.deliveredAt`), and for an order shipped and not delivered the next statement clears `shipment.shippedAt` (the comment at `:10330`, the code at `:10331`), so the whole order stops being on its way and is "simply shipped again". The main chat's test `test/problems-close.test.js:240-250` holds that rule today ("the order is simply made and shipped again: no separate new piece") and changes with it. What changes, read in today's code and not run:
   - `:10328`: set `it.again` when the item was shipped and the order has `shipment.shippedAt`, delivered or not;
   - `:10331`: do not clear `shippedAt` for that remake (a remake with a reason). It still clears for an item set back by mistake, with no reason, as today;
   - `orderStatus` (`:361-369`) answers "shipped" only when every item is shipped: an item whose new pieces are being made must not pull a shipped order back to "in production" («الحسابات» and its CSV already keep such an order "shipped": QA #346, live, `src/accounting.js:527-529`);
   - marking the order delivered is refused today while any item is not finished or shipped (`notMadeYet`, `:7006-7007` and `:7019`), and `markShipped` (`:6913-6920`) sets every item to "shipped": both must leave out an item whose new pieces are still being made, so the first parcel can be marked delivered and the new pieces keep their own state;
   - the rest already works from `shippedAt`: the new pieces' own card in «طلبات جاهزة للشحن» (`:9806`), `PATCH /api/admin/items/:itemId/again` (`:6941-6973`), the shipped e-mail (`sendAgainShipped`, `:6930`), her help staying open (`helpOf`, `:502-516`) and the timeline (`orderTimeline`, `:606-624`).

## States and edge cases

Each part lists its own states. The cases that cut across parts:

| Case | What happens |
|---|---|
| One piece, or one pack | No field on any screen; today's dialogs and words; one pack adds `remake.onePack` in the step |
| One line of several (5 mugs) | One row; «القطع: ٢ من ٥»; row «يتعاد: ٢ من ٥» |
| Several colour and size lines | The list reads «أسود M ×١، XL ×٢» (the recipe is in "Wording") |
| A names list or a photo set | No counters and no `pieces` on any screen or on the server; today's whole-item flow, until R2's note |
| A second report while the first remake of the same item is still out | Other pieces: refused with `remake.stillOut` in the report's failure place; the problem stays open; no e-mail to her (Management, 6 Dec). The same pieces again: `remake.refused` (part 6, "Server" point 2) |
| A remake while the parcel is on its way | The order stays "on its way"; the remade pieces are «القطع الجديدة» with their own shipped message ("Server" point 9) |
| Management changes her pick | «العميل اختار: …» and her report card keep her pick; her item line and everything after show Management's |
| Old report or old remake (no pieces) | `prb.piecesNone` in the step; today's words everywhere else |
| No blank of ours (cards on the printer's paper, stickers) | The words without «الخامة السادة» (`blanksOurs` false) |
| Operations · Finance · no right to the tab | The same steps with no «علينا إحنا», no charge line, no amount · reads «مشاكل العملاء», no button · as today |
| Loading, offline, other server errors | As today on each screen; the charge line shows `remake.costing` until the answer comes; a failed answer hides it and never blocks the button |
| Biggest case | Parts 2 and 6 (23 pieces in 10 lines at 360 px). Also: a maker's name of 30 letters wraps inside the radio and the pill, never wider than the screen |

## Wording

Counts on the dashboard: «قطعة واحدة / قطعتين / ٣ قطع / ١١ قطعة» from today's `piecesText` (`adminQty.n.*`, `admin.js:790`); packs from `gift.unit.pack.*` (`public/js/i18n-gifts.js:54-57`). **Her page needs the dual:** `PODAftercare.piecesText` has three forms and no dual (`public/js/i18n-aftercare.js:223-227`; keys `qty.pieces`, `qty.piecesFew`, `qty.piece` at `:128-130`), so two pieces would read «٢ قطعة»: add `qty.piecesTwo` for `{pieces}` in the new lines. Her e-mails already count in four forms (`arCount`, `src/notify.js:93`).

**`{list}`: one recipe everywhere (ours, read off the approved pictures).** `qtyLineWords` (`admin.js:2626-2630`) is not it: it joins colour and size with `SEP()` (`admin.js:11`), «أسود، M» / “Black · M”. Each line is the colour, a space, the size, a space, «×n»: «أسود M ×١» / “Black M ×1”. Lines are joined with «، » in Arabic and ", " in English. The colour is said once, before its first line: «أسود M ×١، XL ×٢». A new colour starts after «؛ » / "; ": «أسود M ×١، XL ×٢؛ كحلي M ×١» / “Black M ×1, XL ×2; Navy M ×1”. No colours: the sizes alone. One line of several: «٢ من ٥». Packs: «باكو واحد (١٠٠ كارت)». The maker's message keeps its own layout («أسود، M ×١», today's `quantityText`). `{house}` is isolated as `paysField` does (since QA #347, live, `paysField` and the check dialog's title isolate «(name)» with its brackets, `inBrackets`, `admin.js:3224-3225`; a `remake.*` word has no brackets, so there the name alone is isolated). Numbers, dates and money through `POD.num`, `POD.date`, `money()`.

### Her form and pages (`public/js/i18n-help.js`)

| Key | English | Arabic |
|---|---|---|
| `help.howManyBad` | How many have the problem? | كام واحدة فيها المشكلة؟ |
| `help.howManyPacksBad` | How many packs have the problem? | كام باكو فيه المشكلة؟ |
| `help.howManyHint` | Choose from each colour and size. | اختار من كل لون ومقاس. |
| `help.piecesNeeded` | Choose at least one piece. | اختار قطعة واحدة على الأقل. |
| `help.piecesLabel` | Pieces: {list} | القطع: {list} |
| `help.again.titleMany` | Your new pieces | القطع الجديدة |
| `help.again.lineMaking` (passive: (b)) | Being made again: {list} | بتتعمل تاني: {list} |
| `help.again.lineReady.one` | Your new piece is ready and ships soon: {list} | القطعة الجديدة جاهزة وهتتشحن قريب: {list} |
| `help.again.lineReady.two` / `.few` / `.many` | Your new pieces are ready and ship soon: {list} | القطع الجديدة جاهزة وهتتشحن قريب: {list} |
| `help.again.lineShipped.one` | Your new piece shipped on {date}: {list} | القطعة الجديدة اتشحنت يوم {date}: {list} |
| `help.again.lineShipped.two` / `.few` / `.many` | Your new pieces shipped on {date}: {list} | القطع الجديدة اتشحنت يوم {date}: {list} |
| `help.again.row` | {name} ({list}): {state} | {name} ({list}): {state} |
| `help.again.makingMany` (passive: (b)) | They are being made again | بيتعملوا تاني دلوقتي |
| `help.again.readyMany` | Made again: they ship soon | اتعملوا تاني وهيتشحنوا قريب |
| `help.again.shippedMany` (ours, not drawn) | The new pieces shipped on {date} | القطع الجديدة اتشحنت يوم {date} |
| `help.again.deliveredMany` (ours, not drawn) | The new pieces arrived on {date} | القطع الجديدة وصلت يوم {date} |
| `qty.piecesTwo` (`public/js/i18n-aftercare.js`; the dual) | 2 pieces | قطعتين |
| `help.res.remadeMany` (passive: (b)) | They will be made again and sent to you | هيتعملوا تاني ونبعتهملك |
| `help.res.remadeDoneMany` (passive: (b)) | Made again and delivered to you | اتعملوا تاني ووصلولك |
| `track.now.againMakingMany` (passive: (b)) | Your new pieces are being made ({pieces}) | القطع الجديدة بتتعمل ({pieces}) |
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
| `remake.ofPacks.few` | of {n} packs | من {n} باكو |
| `remake.ofPacks.many` | of {n} packs | من {n} باكو |

### Her e-mails (`src/notify.js`; no keys there today)

| E-mail | English | Arabic |
|---|---|---|
| Answer, remade, more than one piece (`problemAnswered`; passive: (b)) | {pieces} of your {product} are being made again just for you ({list}). You can follow them on your order page, and we will write to you when they ship. | {pieces} من {product} بيتعملوا من جديد مخصوص ليك ({list}). تقدر تتابعهم من صفحة طلبك، وهنبعتلك لما يتشحنوا. |
| Shipped, more than one piece: subject | Order no. {n}: your new pieces are on their way · ebda3 | طلبك رقم {n}: القطع الجديدة في الطريق |
| Shipped, more than one piece: text (passive, see "Changed since the pictures" (b)) | {pieces} of your {product} were made again just for you, and they have shipped: they are on their way to you. | {pieces} من {product} اتعملوا من جديد مخصوص ليك، واتشحنوا ودلوقتي في الطريق ليك. |

One piece: today's words in both e-mails.

Server word for her form (`src/i18n.js`): `problemPieces`: “Choose at least one piece.” / «اختار قطعة واحدة على الأقل.»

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
| `remake.stillOut` (approved by Management on 6 Dec 2026, in words; not drawn) | Not made again yet: other pieces of {item} are still being made again. When they are back and checked, press “Make it again”. | ماتعملتش تاني لسه: فيه قطع تانية من {item} لسه بتتعمل تاني. لما ترجع وتتفحص، دوس «اعملها تاني». |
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
| `house.paysHouseNoBlank` (as today's `house.paysHouse` since QA #347: `{house}` arrives as «(name)», brackets included) | The printer or workshop {house}: made again free | على حساب المطبعة/الورشة {house}: تتعاد ببلاش |
| `q.help.back` (changed) | Check each piece: the good ones go to packing, and one with a problem is made again. | افحص كل قطعة: السليمة تروح للتغليف، واللي فيها مشكلة تتعاد. |
| `again.titleMany` (ours, not drawn) | New pieces (made again after a problem) | القطع الجديدة (اتعملت تاني بعد مشكلة) |

Kept: the `house.redo*` and `house.pays*` words (`house.paysHouse` when a blank of ours), `house.toRedo` (one piece, or the whole item), the other `again.*` words.

`remake.refused` is the server's sentence for 409 `remakePieces`: it lives in `src/i18n.js`, because the dashboard shows the server's own sentence today (`admin-problems.js:587`). The button it names is the one of the screen the request came from, filled in, not typed twice: `prb.a.remake` «اعملها تاني» from «مشاكل العملاء»; `house.redo` «فيه مشكلة: يتعاد» / “Problem: redo it” at the check card. `remake.stillOut` is the server's sentence for 409 `remakeStillOut`, kept the same way and sent only to «مشاكل العملاء»; `{item}` is the item's name in the reader's language, isolated; its button name is filled in from `prb.a.remake`.

### The printer's or workshop's message (`src/dispatch.js`, table `T`)

| Key | English | Arabic |
|---|---|---|
| `T.redo` | 🔁 Remake of a job made before, not a new order. Only these pieces: | 🔁 إعادة لشغلانة اتعملت قبل كده، مش طلب جديد. القطع دي بس: |
| `T.redoWhy` | What was wrong: {reason} | المشكلة: {reason} |
| `T.redoFree` | At your cost, as agreed: no new charge. | على حسابكم زي ما اتفقنا: من غير حساب جديد. |

`{reason}` in `T.redoWhy` is the kind's words alone (“Arrived broken or damaged” / «وصلت مكسورة أو فيها عيب»), never the customer's note. One piece or one pack: `T.redo` ends after “not a new order.” / «مش طلب جديد.» (no list to announce); our reading, open point 4.

## Pictures

All in `img/`, PNG, named `<frame>-<ar|en>-<360|1366>.png` (`-*` above means every language and width drawn). BEFORE frames are today's screens. Today's code stores no pieces, so «أسود M ×١» and the remake words were put into the pictures by hand; names, phones and dates in them are made up.

Each build part lists its own frames. Do not build from `r5-ops-ar-360` (the same pixels as r3-step; the Operations view is `r5-opsend`), nor from what "Changed since the pictures" corrects.

## What his yes also covers, and what it does not

**Covers:** everything quoted above under "Follows from your decision", "Your decision also covers", "Your yes also covers" and "Not drawn". Each is built in the parts above, except what the next paragraph names.

**Approved, not in this note (each follows in the next note, with pictures):**
- **R2: names lists and photo sets ticked one by one.** Management approved its picture on 5 Dec 2026, 19:56 Cairo time ("1 to 7 do all the recommended", question 7; a yes on the picture only); its build note follows as the next note once he says "send it". Until then a names list or a photo set keeps today's whole-item flow on every screen and on the server (part 1); she writes which ones in her note.
- **The same step at «عند المطابع والورش» and in a work plan's part** (R1's other two places; and, with the first of them, the «على حساب مين؟» question of R0's box (c)). Management said yes to them. Only the check card was drawn at first; these two are drawn now, the same step inside today's two dialogs, and follow in the next note, with pictures (with R2's). Each has its own words today: at «عند المطابع والورش» `hj.a.bad` «فيها مشكلة», `hj.bad.title`, `hj.bad.note` / `hj.bad.notePlan`, `hj.bad.label`, `hj.bad.empty`, the buttons `hj.bad.ok` «رجّعها للإنتاج» / `hj.bad.okPlan` «رجّعها تتبعت تاني», the toasts `hj.done.redo` / `hj.done.jobRedo` (`public/js/i18n-admin-house-jobs.js:105`, `:198-204`, `:210`, `:213`; `checkBad`, `public/js/admin-house-jobs.js:844-856`, which never sends who pays; `paysField` is not passed to that module, `admin.js:5405`); in a plan's part `plan.redo` «فيها مشكلة», `plan.redoAsk`, `plan.redoLabel` (`public/js/i18n.js:1861-1863`; dialog `admin.js:2838`; route `src/app.js:6775-6805`). Until that note, today's flow stays in those two dialogs: the whole of what came back goes again ("Server" point 2), and the who-pays question is not added to today's dialog.

**Does not cover:**
- A button "make all of it again" (`remake.all` was written and never drawn): not built.
- A new look for anything not drawn: the shipping card, the order panel's box and the statement line only show fewer pieces in today's look.
- Any change to who may choose «علينا إحنا», to the price lists, to refunds, or to her sending a piece back.

## Our readings and forced choices (ours, not his words)

1. Points (g) and (h) of "Changed since the pictures": the four added keys. (Points (a), (b) and (f) are ruled: ruling 19.)
2. After a check there is no kind, so the maker's message carries the reason the team typed there (the team's words, not a customer's). `T.redoWhy` is left out when the kind is `other`, and for a remake recorded before QA #334.
3. «إعادة رقم ٢» counts the item's remakes (`item.redos`), whichever pieces they were.
4. All pieces chosen is today's whole-item remake, with today's words on the row.
5. When the chosen lines have different prices, the charge line's brackets show each group: «(١ × ٧٠ ج.م. + ٢ × ٨٠ ج.م.)». For packs, `{n}` counts packs (open point 15). Not drawn.
6. A remake sent to a different maker leaves out `T.redoFree` and is charged as any job.
7. `T.redo` for one piece ends before «القطع دي بس:».
8. The band's source pill reads a plain source field; today nothing stores it for a check's redo.
9. The recipe for `{list}` ("Wording"): read off the approved pictures; «؛ » between two colours is ours.
10. Words not drawn, in the pattern he approved: `help.again.shippedMany`, `help.again.deliveredMany`, `again.titleMany`; the dual `qty.piecesTwo` on her page.
11. The server's refusals in "Server" point 2 (the item moved; pieces already being made again; no `redoPieces` from «مشاكل العملاء»: ruling 22 b). The refusal for other pieces while a remake is still out is Management's (open point 12); telling the two apart by the running remake's pieces (ruling 28 b), and the screen showing that line without opening the step, are ours.
12. While the first parcel is on its way, her page keeps the order's own "on its way" line and the new pieces show in their card and under the item (ruling 25 b; "Server" point 9; part 3, "States"). It follows from Management's words of 19:56; it was not drawn.

## Test list

### Her side

1. **Her form, the biggest case:** a 23-piece item in 10 lines and 5 colours, at 360 px and 1366 px, Arabic and English: the field opens under «أنهي قطعة؟», every stepper stops at 0 and at its line's count, no sideways scroll, every target 44 px, «ابعت لإبداع» always in view. Nothing chosen: the error in the field, focus on the first stepper, nothing she typed lost. Another item: the counts clear.
2. One mug, one pack: no field. 5 mugs: one row. 2 packs of 100 cards: pack rows, whole packs.
3. **A names list (60 invitations) and a photo set (36 prints): no field;** the server takes the report without `pieces`, as today.
4. The server refuses her pieces (`problemPieces`): none; a key that is not a line; more than the line holds; part of a pack.
5. Her report card, the item's line, the new-piece card and the tracking line in each state (making, ready, shipped, delivered), for one piece and for several; two pieces read «قطعتين»; a report from before this build shows today's words.
6. Her e-mails: one piece keeps today's words, several use the new ones; `test/notify-shipped.test.js` still passes.
7. Keyboard and screen reader: the stepper's buttons are named with the line; the number is announced; focus goes to the first stepper on an error.

### Management's side, the server and the books

**The biggest cases**

8. **23 pieces in 10 lines, one remade.** She picks black M ×1; follow it through parts 2 to 11: every screen, the slip, the charge, the message and her e-mail name that one piece. **Stock: one blank black M written off, the other 22 untouched; one taken again when checked fine.** At 360 px and 1366 px, Arabic and English: no sideways scroll, the buttons always in view, every target 44 px.
9. **A second remake of the same piece.** The remade black M fails the check: the step shows one row «من ١», total «هتتعمل تاني: القطعة دي»; the server refuses 2; the band then says «إعادة رقم ٢» and «بعد الفحص»; a later report by her shows `remake.before.two`.
10. **A pack product.** 2 packs of 100 cards: her form and the step count packs; one of two remade; no «الخامة السادة» words (`blanksOurs` false); the charge and the slip are for one pack; a part of a pack is refused by the server. One pack: no field, `remake.onePack`.
11. **A work plan with two makers.** A remake from «مشاكل العملاء» of some pieces: each job is sent again with only those pieces, each maker's message says remake, each job's charge reads its own `redos`, and the step's charge line shows a line per maker (open point 6). A part found faulty at its own check goes back whole, as today (its dialog is not in this file).

**Money**

12. `test/acct-remake-330.test.js` still passes; new: one shirt of 23 at our cost adds 70 on top of the first making (typed and priced), not 1,610; the maker pays adds nothing.
13. The step's charge line equals the charge the send records, for one piece, several lines and packs; `remake.cost.noPrice` when the maker has no price; hidden with nothing chosen.
14. «علينا إحنا» from Operations is refused (`ownerOnly`) on every route that takes `redoPays`.
15. Operations sees no amount in the step, the band, the row or the toast; Finance has no button; the storekeeper sees only the smaller counts in the warehouse.

**Stock**

16. Remake after shipping, by piece: only the remade lines' blanks become waste (a move of several pieces is split); a customer's return note still wins; set back by mistake (no reason) still returns everything to stock. **While the order is shipped and not yet delivered** (Management's answer of 19:56): a remake of one piece leaves the order shipped, and the piece has its own card, its own shipped e-mail and its own delivery (test 30 has the whole case).
17. Checked fine again: only the remade lines' recipe is taken; nothing is taken twice; the warehouse's reserve, issue and hand-over slip count the remade lines and are not closed by `tookFor`; a blank short shows on the “to buy” list.
18. At the check (never finished): no waste booked by this step; the return note settles the handed-over blanks as today.

**Refusals and old data**

19. The server refuses, and nothing changes: a key that is not a line; more than ordered; more than remade; a part of a pack; the item no longer finished or shipped (or its job no longer "back"); pieces already being made again (two people pressing together, the same report pressed twice). `remake.refused` shows.
20. A remake from «مشاكل العملاء» with no `redoPieces` for an item of several pieces is refused with today's `badRequest` sentence, not `remake.refused` (if the main chat takes the recommendation; then the remake in `test/qa-5dec-pm.test.js` sends `redoPieces`: open point 14). At «عند المطابع والورش» and a plan's part, no `redoPieces` still sends back the whole of what came back.
21. **A names list and a photo set: «اعملها تاني» and the check are today's, whole item, no field, no refusal.**
22. A report and a remake from before this build (no pieces): every screen shows today's words.

**Words and screens**

23. Counts in all four forms (1, 2, 3 to 10, 11 and more) in the total, the button, the toast, the band's title, `remake.before.*`, `remake.ofPacks.*`.
24. `{list}` by the recipe: one line, two lines of one colour, two colours, sizes without colours, one line of several, packs; Arabic and English.
25. The reason is the kind in the reader's language plus her note on the row, the band and `remake.before.*` (the #334 checks of `test/qa-5dec-pm.test.js` still pass); the maker's message and e-mail carry the kind only, never her note, and no reason line for kind `other`.
26. The message and the maker's e-mail: remake line, only those pieces, the problem, `T.redoFree` only when the maker pays; also inside a message for several pieces together.
27. The remade piece's shipping card and the order panel's box show only the remade pieces; `again.titleMany` for more than one.
28. Keyboard and screen reader in the step: the buttons named with the line; the number and the total announced; Escape saves nothing.
29. One mug end to end: no screen differs from today.
30. **A remake while the parcel is on its way** (shipped, not delivered): the order still reads "on its way" on her page and on the dashboard; the remade pieces get their own card, their own «سجّل إنها اتشحنت» and their own shipped e-mail; the order can be marked delivered while they are still being made, and they keep their state; the order's shipped e-mail is not sent twice. An item set back by mistake (no reason) still un-ships the order, as today. `test/problems-close.test.js:240-250` holds today's rule (the order un-shipped and shipped again, no separate new piece) and changes: yours.
31. **A second report while the first remake is still out** (Management, 6 Dec): black M ×1 is at the printer or workshop; she reports XL ×2 and Management presses «اعملها تاني»: the answer is 409 `remakeStillOut`, nothing is remade, taken from stock or charged, the report stays open with its buttons, no e-mail goes to her, and `remake.stillOut` shows above the report's buttons with the item's name. Once the black M is back and checked fine, the same press opens the step and XL ×2 is made again. Asking again for the black M ×1 that is already out (two people pressing together) answers `remake.refused`, not this line (test 19).

## Open technical points for the main chat

1. **Ruled (19 a):** the shipped e-mail for several pieces is passive, as in "Wording".
2. **Ruled (19 b):** the maker's message names the kind only; her note stays with the team.
3. **Where the pieces live after the check:** *we recommend `again.pieces`* ("Changed since the pictures" (d)). With point 5's answer `it.again` is set for every remake of a shipped item, so `again.pieces` covers every remake from «مشاكل العملاء».
4. **`T.redo` for one piece or one pack:** *we recommend ending it before «القطع دي بس:».*
5. **A problem reported while the parcel is on its way. Decided by Management (5 Dec 2026, 19:56 Cairo time): yes.** Asked with our recommendation, his words: "1 to 7 do all the recommended". The order stays "on its way" and the remade pieces travel as «القطع الجديدة» with their own shipped message, from the moment the order has shipped. So `it.again` is set when the order has shipped (`o.shipment.shippedAt`), delivered or not (`src/app.js:10328` asks for `deliveredAt` today), and a remake with a reason no longer un-ships the order (`src/app.js:10330-10331`: the comment and the code); an item set back by mistake, with no reason, un-ships it as today. This replaces QA #80's rule of 29 Nov for the time before delivery, and the test that holds that rule changes: `test/problems-close.test.js:240-250`. It is a build rule: "Server" point 9, "Changed since the pictures" (c), part 3's "States" (her page, not drawn) and tests 16 and 30.
6. **A work plan with two makers.** From «مشاكل العملاء» every job of the plan is reset and gets the redo (`src/app.js:10325`, `:10370-10375`); at a later step's own check only that job is sent again (`:6800-6802`), although a piece spoiled at step 2 needs step 1 again too. *We recommend: from «مشاكل العملاء», every job with the chosen pieces, as today; at a job's check, that job only and whole, as today, and Management resets the plan by hand when the piece itself is lost. The step's charge line then shows one line per maker.*
7. **The stock change ("Server" point 4), by owner.** `src/stock.js` (`itemBack`, `useForItem`, `tookFor`, `splitMove`) is a shared file the Warehouse chat may edit with care (`docs/handoff/warehouse.md:64`). The Warehouse chat's own: `src/wh-issue.js` (reserve, issue), `src/warehouse-routes.js` (the hand-over slip), `src/wh-house.js` (the return note), `src/wh-control.js`, and the blank-short answer of "Server" point 6. The main chat's `src/app.js` holds `whUseArgs` and `whJobArgs`, marked `// wh:`. The Accounting chat's `src/accounting.js` and `src/ledger.js` need no change if the charge is priced as in "Server" point 6. *We recommend the stock change is built and tested with the rest, not after: without it a by-piece remake either writes off all 23 or never takes the new blank.*
8. **The charge answer for the step (R4):** a small Management-only answer from the server for the chosen lines, asked again as the counts change (with a short wait between presses). *We recommend the server works it out with `jobListCost`, so the line can never differ from the charge.*
9. **Undo.** The check's toast has an undo today (`admin.js:5371-5380`); «مشاكل العملاء» has none. *We recommend keeping each as it is, the undo putting the whole step back (the pieces with it).*
10. **`redos` keeps the last 10** (`slice(-10)`): «إعادة رقم ١١» would read wrong. *We recommend a counter beside the list.*
11. **The statement line for a remake's charge** (`src/app.js:12348-12354`, QA #326) can name the remade lines now that they are known. *Recommended; not drawn.*
12. **A second report on an item whose first remake is still out. Decided by Management (6 Dec 2026, 00:00 Cairo time): yes.** Asked with our recommendation and the line's words (question 9), his words: "Yes for 8 and 9". Approved in words, not drawn. Her help stays open while a new piece is not delivered (`helpOf`, `src/app.js:502-516`), so she can report other pieces (XL ×2) while the black M is at the printer or workshop. Read in today's code, not run: «اعملها تاني» then records no remake (the branch at `:10351` needs a finished or shipped item), yet the problem is marked solved and she is sent the "being made again" e-mail. With whole-item remakes that was harmless; by piece her XL ×2 would never be made. So, when she reports other pieces while a remake of that item is out: the server refuses, the problem stays open, no e-mail goes, and the report shows one line in today's failure place, `remake.stillOut` (his words, in "Wording"). A request for pieces already in that remake keeps `remake.refused` (ruling 28 b). It is a build rule: part 6's "States", "Server" point 2, "States and edge cases", "Wording" and test 31. **Not approved, not to be built:** adding the new pieces to the running remake while it is not sent yet (new behaviour; it would need a picture). Nothing new is promised to the customer. Left to you, ours and not drawn: when the first remade pieces are back and checked but not yet shipped and the second remake starts, the item goes back again; *we recommend one new parcel then, with both lots in `again.pieces`.*
13. **Where the good pieces of a first check wait** (part 10, «سليم ٢١ من ٢٣، والباقي بيتعاد»). Today an item is finished as a whole, and an order takes its shelf only when one of its items is finished (`settleShelf`, `src/app.js:6564-6574`). *We recommend: the item is finished only when every piece is fine, as today; the count of good pieces is kept on the item for `remake.rest`; the order takes its shelf at that first check; the first trip's charge for all 23 stays as it is.*
14. **A remake with no `redoPieces`** ("Server" point 2). *We recommend refusing it from «مشاكل العملاء» for an item of more than one piece, with today's sentence `badRequest` (`src/i18n.js:29`: refresh the page), since an old tab has nothing to choose again.* The remake in `test/qa-5dec-pm.test.js` (about `:113`) then has to send `redoPieces`: your test, your call.
15. **Packs in the charge line** (part 6, point 7). Ours, and never drawn with an amount: only the printer-pays line was drawn for packs (r7). `jobListCost` multiplies a pack line by its copies (`perPack`, `src/app.js:11969-11994`). *We recommend the line counts packs, as the step does everywhere: `{n}` is the number of packs and `{price}` one pack's price (the amount divided by the packs), so «الحساب علينا: +١٢٠ ج.م. (١ × ١٢٠ ج.م.)» for one pack of 100 cards. Check it against what `jobListCost` returns for a pack product; the amount itself must stay the server's.*

## Wording rules this file keeps

The maker is always «المطبعة/الورشة» / "the printer or workshop" (plural «المطابع والورش»). «الخامة السادة» / "blank" is the piece a product is made on; production supplies («مستلزمات إنتاج») are never named in these screens. Arabic in «…», English in “…”.

## Checked before sending

- **Design QA:** pass with fixes, all fixed (spec section 10, ruling 17); consistent after fixes (ruling 14). This note was checked too (`handoff-check.md`: ready with fixes, 17 points, applied under rulings 22 and 23), and re-checked after the fixes (the same file, "Re-check after the fixes": confirmed ready, seven small leftovers, applied with Management's answer on open point 5 under ruling 25).
- Tree: the design is on `uiux/design-work` (the head of `uiux/design-work` when posted). The live code read is `src/` and `public/` as they stand after the live branch was merged into `uiux/design-work` on 5 Dec 2026 at 23:45 Cairo time (merge `8dc1446c`; last changed by `77bc0b44`; QA #326, #330 point 2, #332, #333, #334, #345, #346, #347 and #286 included); the design was drawn at `f4ae39ff`. Every file and line above was read at `231ff6aa` with every file in the task folder, and read again in the merged tree: the line numbers are today's.
- Not run: the stock and charge statements, and what the server does today on a second press, are from reading the code and the tests. Context7 could not connect (proxy 403); nothing here depends on a library.
- No sign-in words, keys, links or customers' data: POD-1001, “Cairo Print House” and the prices are made up. Nothing was posted, committed or pushed; `src/` and `public/` were not edited.
