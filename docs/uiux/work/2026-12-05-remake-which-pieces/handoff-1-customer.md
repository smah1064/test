Build notes for #337, part 1 of 2: the head, and the customer's side

This is the first of two comments; `handoff.md` in the folder is the same text in one file. **Here:** Management's decisions and what both parts share ("Changed since the pictures", the cards as he read them, "Today, in short"), then the customer's side: build parts 1, 2, 3 and 5 (the data; her form; her order page and e-mails; the field shared by her form and the dashboard), her words, the list of pictures and her tests. **In part 2 (`handoff-2-management.md`):** build parts 4 and 6 to 11 (the dashboard, the send, the check), "Server", "States and edge cases", the dashboard's and the maker's words, "What his yes also covers, and what it does not", "Our readings", the rest of the tests, "Open technical points" (numbered 1 to 15), "Wording rules this file keeps" and "Checked before sending". "Pictures" is in both parts.

**Management's OK to send:** given on 6 Dec 2026, 00:00 Cairo time. Asked "Send the remake build note (R1, R3, R4) to the main chat?" (question 8), his words: "Yes for 8 and 9".

# Approved design for #337 (from QA #330): «اعملها تاني» by piece: the customer says how many pieces have the problem, Management says which to make again, and only those are sent, charged and checked (owner's yes, 5 Dec)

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

## Pictures

All in `img/`, PNG, named `<frame>-<ar|en>-<360|1366>.png` (`-*` above means every language and width drawn). BEFORE frames are today's screens. Today's code stores no pieces, so «أسود M ×١» and the remake words were put into the pictures by hand; names, phones and dates in them are made up.

Each build part lists its own frames. Do not build from `r5-ops-ar-360` (the same pixels as r3-step; the Operations view is `r5-opsend`), nor from what "Changed since the pictures" corrects.

## Test list

### Her side

1. **Her form, the biggest case:** a 23-piece item in 10 lines and 5 colours, at 360 px and 1366 px, Arabic and English: the field opens under «أنهي قطعة؟», every stepper stops at 0 and at its line's count, no sideways scroll, every target 44 px, «ابعت لإبداع» always in view. Nothing chosen: the error in the field, focus on the first stepper, nothing she typed lost. Another item: the counts clear.
2. One mug, one pack: no field. 5 mugs: one row. 2 packs of 100 cards: pack rows, whole packs.
3. **A names list (60 invitations) and a photo set (36 prints): no field;** the server takes the report without `pieces`, as today.
4. The server refuses her pieces (`problemPieces`): none; a key that is not a line; more than the line holds; part of a pack.
5. Her report card, the item's line, the new-piece card and the tracking line in each state (making, ready, shipped, delivered), for one piece and for several; two pieces read «قطعتين»; a report from before this build shows today's words.
6. Her e-mails: one piece keeps today's words, several use the new ones; `test/notify-shipped.test.js` still passes.
7. Keyboard and screen reader: the stepper's buttons are named with the line; the number is announced; focus goes to the first stepper on an error.
