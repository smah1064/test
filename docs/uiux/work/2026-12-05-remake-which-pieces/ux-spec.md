# UX spec: «اعملها تاني» asks which pieces and how many (#337, from QA #330)

UX designer, UI/UX account, 5 Dec 2026. Code studied: the live copy at `f4ae39f` (read-only). Line numbers are that copy's.

**Already decided:** remakes are by piece; the customer picks which pieces have the problem and Management picks which to
make again (owner, #330, 5 Dec). So picture 2 is **both**: her pick fills in Management's step. Who pays: #277. The piece
is not sent back («مش محتاج ترجّع القطعة», `i18n-help.js:19`): kept.

## 1. Users and goals
- **Customer** (phone): says which shirt is damaged without typing it, and sees that exactly that one is being remade.
- **Management** (computer or phone): remakes only the pieces that need it; sees who pays and what it costs before pressing.
- **Operations** (phone at the check, computer in «الإنتاج»): remakes at the printer's cost only; sends those pieces; at
  the check sees it is a remake, why, and which pieces. No amounts.
- **Printer or workshop** (WhatsApp): knows it is a remake, of which pieces, and that it is not a new charge.
- **Finance**: reads problems only (no `orders.work`).

## 2. What the code does today (facts the journeys rest on)
1. **Several colour × size lines are one item.** `item.quantities = [{ color, size, qty, unitPrice, sku }]`; pieces =
   sum of `qty` (`src/app.js:4347`); packs: a line's size carries `pack` and `copies` (`src/dispatch.js:233-262`). Lines are
   keyed by their index (`src/plans.js:28-31`).
2. **A remake is the whole item.** `PATCH /api/admin/items/:id {status:'queued', redoReason, redoPays}`
   (`admin-problems.js:638`) → `it.redo = {at, by, houseName, houseId, reason, pays, after}` (`src/app.js:10373-10396`).
3. **All its blanks become waste.** `stock.itemBack(…, {remade:true})` turns every blank move of the item into waste
   (`src/app.js:10343-10345`, `src/stock.js:459-489`): 23 blanks spoiled for 1 bad shirt; then 23 taken again (`10400-10407`).
4. **The charge is the whole item.** On the next send, `jobListCost` prices every line (`src/app.js:12015-12039`); house pays
   → 0 (`redoSame`), «علينا إحنا» → full price (`src/app.js:12386-12398`).
5. **Some lines of an item already exist: a work plan's part** (`src/plans.js:109-113`): its message lists only its lines
   (`src/app.js:12360-12366`), its charge counts only them (`12020-12024`). A remake can carry the same `{ key, qty }`.
6. **Who pays** is the dialog's radio (`paysField`, `public/js/admin.js:3161-3167`; «علينا إحنا» only for `role === 'owner'`;
   the server refuses others: `ownerOnly`, `src/app.js:10381`).
7. **The printer's WhatsApp** lists every line («أسود، M ×١؛ …») and the total (`src/dispatch.js:378-391`); nothing says
   remake (no redo text in `dispatch.js`).
8. **The customer's form** picks a whole item (radio `help-item`), what happened, photos, note (`i18n-help.js:318-354`);
   POST sends `{ itemId, kind, note }` (`src/app.js:5626-5650`). One open report per item (`problemOpen`).
9. **The customer's new-piece texts are singular:** `track.now.againMaking`, `help.again.title` (`i18n-help.js:90-99`,
   `256-269`); e-mails (`src/notify.js:1029`, `1055`).
10. **The check card** shows «رجع من المطبعة/الورشة: محتاج فحص» and every size chip (`admin.js:1950`, `841`); `it.redo`
    stays until checked fine (`src/app.js:10398`), so the card can say it.
11. **Other starts, all whole-item:** Production «فيه مشكلة: يتعاد» (`admin.js:1987`, `5289-5309`); «عند المطابع
    والورش» (`admin-house-jobs.js:843-855`, never asks who pays); a plan's part (`admin.js:2775`, `src/app.js:6819-6845`).
12. **Blanks short never stops work** («الإرسال مش بيستنى», `wh.sd.noStop`; `wh.pc.ruleProd`).

## 3. Journeys

### J1. The customer reports some pieces (picture 2)
1. Order page → «عندي مشكلة في قطعة», or «فيه مشكلة في القطعة دي؟» under the item (as today).
2. «أنهي قطعة؟»: she picks the T-shirt (as today).
3. **New, only when the item has more than one piece:** «أنهي قطع؟» opens under it. Each colour × size line has the
   shop's own − n + stepper (`.qty-step`, the cart's), all at 0, «من ٤» after each. One line of 5 mugs: one stepper
   «كام واحدة؟». Packs: «كام باكو؟», whole packs only. One pack, or one piece: no step at all.
4. «حصل إيه؟», photos, note: as today.
5. «ابعت لإبداع»: needs at least one piece; else «اختار قطعة واحدة على الأقل.» and the first stepper gets the focus.
6. Her report card says «القطع: أسود M ×١».
- Way back: «✕» or the phone's Back closes the sheet. Another item clears the pieces. «زوّد صورة أو ملاحظة» doesn't
  change them; a change goes in the note.

### J2. Management remakes the chosen pieces (picture 1)
1. From «اليوم» → «مشاكل من العملاء», the menu badge, or the e-mail «🛟 مشكلة عميل» → «مشاكل العملاء».
2. The row says the pieces: «تيشيرت كلاسيك، أسود M ×١، وصلت مكسورة أو فيها عيب».
3. The report's facts add «فيها المشكلة: أسود M ×١» under «القطعة».
4. «اعملها تاني» opens today's dialog (`askForm`) with, in order: the title (today's), **«أنهي قطع تتعمل تاني؟»** (lines
   × steppers, filled in from her pick), the total «هتتعمل تاني: قطعة واحدة من ٢٣», «على حساب مين؟» (today's), the charge
   line (amounts only), a blank line when short, and the button «اعمل قطعة واحدة تاني» + «إلغاء».
5. Saved: toast «رجعت للإنتاج: قطعة واحدة، والمشكلة اتحلت ✓». The customer gets today's e-mail, in the right number.
6. «الإنتاج» → «مستني يتبعت»: «يتعاد: أسود M ×١ من ٢٣» with the reason (who pays: superseded, §10.10: on the check band only).
7. «📤 إرسال للمطبعة/الورشة»: the slip of blanks has 1 shirt; the WhatsApp names the one shirt and says remake (Q3).
8. Back → J3. Shipped → «القطعة الجديدة» on her page and e-mail, singular here.
- Way back: «إلغاء», Escape or the phone's Back; nothing saved. No undo after saving (as today). Operations: the same
  dialog without «علينا إحنا» and the charge line.

### J3. The check when the remade pieces come back (picture 3)
1. «الإنتاج» → «رجعت ومستنية الفحص» (from «اليوم»'s card or the chip), or «عند المطابع والورش».
2. The card opens with a remake band: «إعادة: افحص القطعة دي بس», the pieces «أسود M ×١», «السبب: …», «على حساب
   Cairo Print House» or «علينا إحنا», «بعد مشكلة من العميل» or «بعد الفحص», and «إعادة رقم ٢» from the second one.
3. Only the remade lines are shown as chips; the item's total is a muted line «من أصل ٢٣ قطعة».
4. «سليمة ✓»: done; the remake band goes (the redo is cleared, as today). «فيه مشكلة: يتعاد»: the same piece step (Q1),
   filled in with the remade pieces.

## 4. Screens × states

| Screen | One piece | Several lines | One line, many | Packs | Names list / photo set | Blank short | Second remake | Others still being made | Error | No permission | Loading / offline |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Customer form** | no step | «أنهي قطع؟» steppers at 0 | «كام واحدة؟» | «كام باكو؟»; one pack: no step | Q2 → §11 | not shown | a new report, as today | n/a | «اختار قطعة واحدة على الأقل.» | n/a | as today, choices kept |
| **Customer report card** | as today | «القطع: أسود M ×١، XL ×٢» | «القطع: ٢ من ٥» | «القطع: باكو واحد (١٠٠ كارت)» | the names | n/a | each report its own card | n/a | n/a | team view: read only | as today |
| **Problems row and facts** | as today | «فيها المشكلة: …» | same | same | same | n/a | «اتعملت تاني قبل كده مرة» in the history | n/a | n/a | read only (Finance) | «بيحمّل…» as today |
| **Remake step** | today's dialog | rows, filled from her pick | one stepper | packs; one pack: «الباكو كله هيتعمل تاني» | Q2 → §11 | line under the total | «اتعملت تاني قبل كده…» | Q1 | inline; server above the buttons (`prb-failed`) | no `orders.work`: no button; Operations: no «علينا إحنا», no charge | «بنحسب…»; offline: today's toast |
| **Production queue row** | «يتعاد» as today | «يتعاد: أسود M ×١ من ٢٣» | «يتعاد: ٢ من ٥» | «يتعاد: باكو واحد من ٢» | names | slip shows short (today's send panel) | «إعادة رقم ٢» | «سليم ٢١ من ٢٣، والباقي بيتعاد» (Q1) | today's | today's | today's |
| **Printer's WhatsApp** | remake line + today's | remake line, only those lines | «×٢» | packs as today's text | names of that part (today's names line) | n/a | same | same | n/a | n/a | n/a |
| **Check card** | band, no chips | band + those chips | band «٢ من ٥» | band «باكو واحد» | names | n/a | «إعادة رقم ٢» | the band counts only the remade | today's (`jobMoved`, `waitsCount`) | today's | today's |
| **Customer new piece** | «القطعة الجديدة» (today) | «القطع الجديدة (٣ قطع)» | same | «الباكو الجديد» | same as pieces | n/a | same | n/a | n/a | n/a | n/a |

**Biggest case:** 23 shirts, 10 lines, 5 colours: 10 rows grouped by colour (`qty-grp`); at 360 px each row is the line,
«من ٤» and a 44 px stepper on one line; the dialog body scrolls, its buttons stay. Names list of 100: Q2 (answered yes: §11).

**Amounts:** the charge line only with `orders.amounts` (`src/roles.js:553-566`). Operations sees no money in the flow.

## 5. All wording (key · English · Arabic)

### Customer form and pages (`public/js/i18n-help.js`)
| Key | English | Arabic |
|---|---|---|
| `help.pieces` | ~~Which pieces?~~ | ~~أنهي قطع؟~~ (superseded, §10.6) |
| `help.piecesHint` | Choose how many of each have the problem. | اختار كام واحدة من كل نوع فيها المشكلة. (superseded, §10.6) |
| `help.howMany` | How many? | كام واحدة؟ (superseded, §10.6) |
| `help.howManyPacks` | How many packs? | كام باكو؟ (superseded, §10.6) |
| `help.ofN` | of {n} | من {n} |
| `help.less` | One less: {line} | واحدة أقل: {line} |
| `help.more` | One more: {line} | واحدة كمان: {line} |
| `help.piecesNeeded` | Choose at least one piece. | اختار قطعة واحدة على الأقل. |
| `help.piecesLabel` | Pieces: {list} | القطع: {list} |
| `help.again.titleMany` | Your new pieces | القطع الجديدة |
| `track.now.againMakingMany` | We are making your new pieces ({pieces}) | بنعمل القطع الجديدة ({pieces}) |
| `track.now.againReadyMany` | Your new pieces are made: they ship soon | القطع الجديدة اتعملت وهتتشحن قريب |
| `track.now.againShippedMany` | Your new pieces have shipped | القطع الجديدة اتشحنت |
| `help.again.makingMany` | We are making them again | بنعملهم تاني دلوقتي |
| `help.again.readyMany` | Made again: they ship soon | اتعملوا تاني وهيتشحنوا قريب |
| `help.res.remadeMany` | We'll make them again and send them to you | هنعملهم تاني ونبعتهملك |
| `help.res.remadeDoneMany` | We made them again and they reached you | عملناهملك تاني ووصلولك |

{pieces}/{list}: today's `qty.pieces.*`, `qtyText`. «Many» keys: more than one piece. Server `problemPieces` (and
`remakePieces`; the dashboard shows `remake.refused` instead, §10.3): “Choose at least one piece.” / «اختار قطعة واحدة على الأقل.»

### E-mails (`src/notify.js`, no keys today; the main chat names them)
- (Superseded, §10.8.) Remade, several (problemAnswered): “We are making {pieces} of your {product} again ({list}). Your order page shows where
  they are.” / «هنعملك {pieces} من {product} من جديد ({list}). هتلاقي هم فين في صفحة طلبك.»
- Shipped, several (againShipped), subject “Order no. {n}: your new pieces are on their way · ebda3” / «طلبك رقم {n}: القطع
  الجديدة في الطريق»; text “We made {pieces} of your {product} again, and they have shipped.” / «عملنالك {pieces} من
  {product} من جديد، واتشحنوا ودلوقتي في الطريق ليك.» One piece: today's words.

### Management: problems (`public/js/i18n-admin-problems.js`)
| Key | English | Arabic |
|---|---|---|
| `prb.d.pieces` | With the problem | فيها المشكلة |
| `prb.piecesNone` | The customer didn't say which: read the note. | العميل ماحددش أنهي قطع: اقرا الملاحظة. |
| `prb.remakeNotePieces` (superseded, §10.9) | The pieces you choose go back to Production, their spoiled blanks are recorded as waste, and the problem is marked solved. | القطع اللي هتختارها هترجع للإنتاج، وخامتها السادة اللي باظت هتتسجل هالك، والمشكلة هتتعلّم إنها اتحلت. |
| `prb.remakeOkN` | Make {pieces} again | اعمل {pieces} تاني |
| `prb.done.remadeN` | Back to Production: {pieces}; the problem is solved ✓ | رجعت للإنتاج: {pieces}، والمشكلة اتحلت ✓ |

Kept: `prb.remakeAsk`, `prb.remakeNote` (one piece), `prb.remakeOk`, `house.pays*`, `me.cancel`.

### Management: the piece step, the queue and the check (`public/js/i18n.js`, area `remake`)
| Key | English | Arabic |
|---|---|---|
| `remake.which` | Which pieces to make again? | أنهي قطع تتعمل تاني؟ |
| `remake.whichHint` | Only these go back to Production and to the printer or workshop. | دول بس اللي هيرجعوا للإنتاج وللمطبعة/الورشة. |
| `remake.fromCustomer` (superseded, §10.8) | Filled in from the customer's choice; you can change it. | متعبّية من اختيار العميل، وتقدر تغيّرها. |
| `remake.col.ordered` | Ordered | اتطلب |
| `remake.col.again` | Again | تتعمل تاني |
| `remake.all` | Make all of it again | اعملها كلها تاني |
| `remake.total` (superseded, §10.4) | Made again: {pieces} of {of} | هتتعمل تاني: {pieces} من {of} |
| `remake.onePack` | The whole pack is made again ({copies}). | الباكو كله هيتعمل تاني ({copies}). |
| `remake.packsOnly` | Packs are made again whole. | الباكو بيتعمل تاني كله. |
| `remake.pickOne` | Choose at least one piece. | اختار قطعة واحدة على الأقل. |
| `remake.cost.house` (superseded, §10.8) | Charge: none, {house} makes them again free | الحساب: مفيش، {house} هتعملهم تاني ببلاش |
| `remake.cost.us` | Charge, at our cost: +{amount} ({n} × {price}) | الحساب علينا: +{amount} ({n} × {price}) |
| `remake.cost.noPrice` | {house} has no price for this yet: it is charged once it is priced. | {house} مالهاش سعر للقطعة دي لسه: الحساب بيتسجل لما تتسعّر. |
| `remake.costing` | Working out the charge… | بنحسب الحساب… |
| `remake.blankShort` | Blanks: {name} is {n} short at the sending place. Sending doesn't wait; it goes on the “to buy” list. | الخامة السادة: {name} ناقص {n} في مكان التسليم. الإرسال مش بيستنى، وهتدخل قائمة الشراء. |
| `remake.before.one` | Made again once before: {date}, {reason} | اتعملت تاني قبل كده مرة: {date}، {reason} |
| `remake.before.two` | Made again twice before; last: {date}, {reason} | اتعملت تاني مرتين قبل كده، آخرهم: {date}، {reason} |
| `remake.before.few` | Made again {n} times before; last: {date}, {reason} | اتعملت تاني {n} مرات قبل كده، آخرهم: {date}، {reason} |
| `remake.before.many` | Made again {n} times before; last: {date}, {reason} | اتعملت تاني {n} مرة قبل كده، آخرهم: {date}، {reason} |
| `remake.row` | To redo: {list} of {of} | يتعاد: {list} من {of} |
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
| `remake.rest` | {done} of {all} fine; the rest being made again | سليم {done} من {all}، والباقي بيتعاد |

`{house}` is isolated (`⁨…⁩`, as `paysField`, #321). `{list}` uses the dashboard's line words (`qtyLineWords`).

### Printer's or workshop's message (`src/dispatch.js` `T`, Q3)
| Key | English | Arabic |
|---|---|---|
| `T.redo` | 🔁 Remake of a job made before, not a new order. Only these pieces: | 🔁 إعادة لشغلانة اتعملت قبل كده، مش طلب جديد. القطع دي بس: |
| `T.redoWhy` | What was wrong: {reason} | المشكلة: {reason} |
| `T.redoFree` | At your cost, as agreed: no new charge. | على حسابكم زي ما اتفقنا: من غير حساب جديد. |

After `T.redo`, «اللون / المقاس» and «الكمية» list only the remade lines (as a plan's part, fact 5). «علينا إحنا»: no
`T.redoFree` line.

## 6. Questions for Management (each yes/no)

1. **The same piece step at the check too** (Production «فيه مشكلة: يتعاد», «عند المطابع والورش» «فيه مشكلة», and a
   work plan's «فيها مشكلة»)? Today each sends back the whole item or the whole part. *Recommendation: yes.* Effort:
   medium. *Your yes also covers:* the pieces checked fine count as done and wait on the shelf («سليم ٢١ من ٢٣، والباقي
   بيتعاد»); «عند المطابع والورش» asks «على حساب مين؟» too (today it never asks, so it is always the printer's).
2. (Superseded, §10.1.) **Names lists and photo sets** (every piece different): a) the customer and Management tick the names or photos
   (with a search over 10); b) for now the number only, and which names in the note. *Recommendation: a.* Effort: a
   large, b small. *Your yes also covers:* the printer's message lists those names only (as a part's names today).
3. **The printer's or workshop's WhatsApp says it is a remake**, lists only those pieces, the problem, and «على حسابكم:
   من غير حساب جديد» when they pay? *Recommendation: yes.* Effort: small. *Your yes also covers:* the same lines in the
   e-mail to a printer or workshop.
4. (Superseded, §10.11: Management only.) **Show the charge in the step** before pressing (+٧٠ ج.م. «علينا إحنا», nothing when the printer or workshop pays),
   to Management and Finance only? *Recommendation: yes.* Effort: small. *Your yes also covers:* «بنحسب…» while it is worked
   out, and «مالهاش سعر لسه» when the price list has none.

Not asked: who picks (both, owner 5 Dec); who pays (#277); packs whole (brief); a short blank never stops work.

## 7. What the code must carry (for the main chat, not a design)
- The report keeps her `pieces: [{ key, qty }]`; the remake PATCH carries Management's; none or too many is refused.
- `redo.pieces` drives the queue, the send (message, slip, charge, as a plan part), the check band, the customer's texts,
  and the waste and new blanks (only those lines). One piece or one pack: nothing sent, the whole item as today.

## 8. Frames to draw

| Id | What it shows | Lang × width | Before / after |
|---|---|---|---|
| r1 | Problem report + today's «اعملها تاني» dialog (23 shirts, no piece choice) | ar 360, en 1366 | BEFORE |
| r2 | Report with «فيها المشكلة: أسود M ×١»; row with the pieces | ar 360, ar 1366, en 1366 | AFTER |
| r3 | Piece step, 10 lines, filled from her pick, printer pays, button «اعمل قطعة واحدة تاني» | ar 360, en 360, ar 1366, en 1366 | AFTER |
| r4 | Same, Management, «علينا إحنا», charge +٧٠ | ar 1366, en 360 | AFTER |
| r5 | Same, Operations: no «علينا إحنا», no charge | ar 360 | AFTER |
| r6 | One mug: today's dialog unchanged | en 360 | AFTER |
| r7 | Packs: 2 packs of 100 cards («كام باكو؟»); one pack line | ar 360 | AFTER |
| r8 | Blank short line + «اتعملت تاني قبل كده مرة» | ar 1366, en 360 | AFTER |
| r9 | Errors: none picked (inline); server refusal above the buttons | ar 360 | AFTER |
| r10 | Today's customer form (whole line only) | ar 360, en 360 | BEFORE |
| r11 | Customer form with «أنهي قطع؟» steppers; error; her report card «القطع: …» | ar 360, en 360, ar 1366 | AFTER |
| r12 | Customer: «القطع الجديدة» card and tracking line, one and several; e-mail | ar 360, en 360 | AFTER |
| r13 | Queue row «يتعاد: أسود M ×١ من ٢٣» | ar 360, en 1366 | AFTER |
| r14 | Printer's WhatsApp text, remake, house pays (Q3) | ar, en (text) | AFTER |
| r15 | Today's check card (23, 10 chips, no remake word) | ar 360, ar 1366 | BEFORE |
| r16 | Check card with the remake band, one chip, «من أصل ٢٣ قطعة» | ar 360, en 360, ar 1366, en 1366 | AFTER |
| r17 | Check card, second remake, «علينا إحنا» | en 1366 | AFTER |
| r18 | (if Q1 yes) the piece step at the check, and «سليم ٢١ من ٢٣، والباقي بيتعاد» | ar 360, en 1366 | AFTER |

## 9. Parts
Reused: `askForm` + radios (`admin.js:3168`), `paysField`, the plan editor's line rows (`plan-ed-table`, `qtyLineWords`,
`admin.js:2564`, `2698`), `.qty-step` (`styles.css:1654-1697`), `qty-grp`, `prb-failed`, `house-line` + `pill pay-check`,
`wh.sd.*`. **New:** the remake band on the check card; a stepper inside the dashboard dialog (design-system decides).

## 10. Changes after the QA verdict (qa-verdict.md, 5 Dec)
Numbered as the chief of staff's rulings. Where a line above says "superseded", this section wins.

### 10.1 Q2, recast as yes/no (QA 1)
**Q2. Names lists and photo sets** (every piece is different): do the customer and Management tick the names or photos
themselves? (No = for now the number only, and which names go in the note.) **Answered yes, 5 Dec: see §11.** *Recommendation: yes.* Effort: yes large,
no small. *Your yes also covers:* a search when there are more than 10 names or photos, and the printer's or
workshop's message lists only those names (as a part's names do today). **No frame shows a names list yet: if you say
yes, a picture comes first, before any code.**

### 10.2 A remake found faulty again at the check (QA 2)
When the piece being checked is itself a remake, the piece step shows **only the remade lines**, each capped at its
remade count: black M «من ١», not «من ٤». The item's other lines are not shown. At the check of a first making (no
remake on it), the step shows every line of the item (or of the plan's part) capped at its ordered count.
- **Frames:** r18 is re-shot to be exactly this case (the second-remake story, §10.12), so r17 and r18 tell one story.
- **One reason for a small extra frame:** the faulty-again case has one piece, so it cannot show Q1's main point, the
  first making's check where 21 of 23 are fine and 2 go back («سليم ٢١ من ٢٣، والباقي بيتعاد»). I recommend **r18b**
  (ar 360 only), captioned «لو ده حصل في أول فحص» / "if this happened at the first check", no dates on it. If you prefer
  one frame, drop r18b and Q1's "your yes also covers" stays words only.

### 10.3 Server refusal (QA 3)
| Key | English | Arabic |
|---|---|---|
| `remake.refused` | Not made again: the pieces you chose don't match the order any more. Someone may have changed it or remade them meanwhile. Press “Make it again” and choose again. | ماتعملتش تاني: القطع اللي اخترتها مابقتش زي اللي في الطلب. ممكن حد عدّله أو عملها تاني في نفس الوقت. دوس «اعملها تاني» واختار من جديد. |

Today's place: the dialog closes, the line shows above the buttons (`prb-failed`, `role="alert"`). If the problem was
closed meanwhile, the list is drawn again and the button is gone; the line stays. «اختار قطعة واحدة على الأقل.» stays
only for an empty list inside the open dialog.

### 10.4 Total, English tense (QA 4)
| `remake.total` | To be made again: {pieces} of {of} | هتتعمل تاني: {pieces} من {of} |
|---|---|---|

### 10.5 The customer's page while a remake runs (QA 5, 17)
The item's status line names the pieces; it never says the whole item is being made again. The report card keeps
«القطع: …» (`help.piecesLabel`). {list} is her remade lines («أسود M ×١»; «أسود M ×١، XL ×٢»). Two, few and many use the
same words as each other.

| Key | English | Arabic |
|---|---|---|
| `help.again.lineMaking` | Making again: {list} | بنعمل تاني: {list} |
| `help.again.lineReady.one` | Your new piece is ready and ships soon: {list} | القطعة الجديدة جاهزة وهتتشحن قريب: {list} |
| `help.again.lineReady.two/few/many` | Your new pieces are ready and ship soon: {list} | القطع الجديدة جاهزة وهتتشحن قريب: {list} |
| `help.again.lineShipped.one` | Your new piece shipped on {date}: {list} | القطعة الجديدة اتشحنت يوم {date}: {list} |
| `help.again.lineShipped.two/few/many` | Your new pieces shipped on {date}: {list} | القطع الجديدة اتشحنت يوم {date}: {list} |
| `help.again.row` | {name} ({list}): {state} | {name} ({list}): {state} |

`help.again.row` is the «القطعة الجديدة» / «القطع الجديدة» card's row (`againHtml`): «تيشيرت كلاسيك (أسود M ×١، XL ×٢):
بنعملهم تاني دلوقتي». One piece: «تيشيرت كلاسيك (أسود M ×١): بنعملها تاني دلوقتي» (today's `help.again.making`).

### 10.6 The customer's form: one family of headings (QA 6)
Under «أنهي قطعة؟» the second question is always "how many have the problem", in the item's own unit:

| Case | Key | English | Arabic | Agreement |
|---|---|---|---|---|
| Several size × colour lines | `help.howManyBad` | How many have the problem? | كام واحدة فيها المشكلة؟ | «واحدة» = «قطعة» (fem.), «فيها» |
| One line of several | `help.howManyBad` | (same) | (same) | (same) |
| Packs | `help.howManyPacksBad` | How many packs have the problem? | كام باكو فيه المشكلة؟ | «باكو» (masc.), «فيه» |
| Hint, several lines only | `help.howManyHint` | Choose from each colour and size. | اختار من كل لون ومقاس. | |

`help.pieces`, `help.piecesHint`, `help.howMany`, `help.howManyPacks` are dropped. One piece or one pack: no question.

### 10.7 Box for the sheet: "Follows from your decision of 5 Dec; say if not"
**Arabic:** «ده ماشي مع قرارك يوم ٥ ديسمبر (التعديل بالقطعة). قولّنا لو مش كده:
(أ) (superseded, §10.14) اللي بيتسجل هالك ويتصرف تاني من المخزن هو نصيب القطع اللي بتتعاد بس. النهارده بيتسجل هالك كل اللي القطعة خدته
من المخزن، من أي نوع (٢٣ تيشيرت سادة عشان تيشيرت واحد).
(ب) الحاجات اللي بالباكو (كروت، استيكرز…) بتتعاد باكو كامل، مش جزء من باكو.
(ج) لو قلت أيوه للسؤال ١: «عند المطابع والورش» هتسأل «على حساب مين؟» لما شغلانة ترجع فيها مشكلة. النهارده مابتسألش،
وكله بيتحسب على المطبعة/الورشة.»
**English:** "This follows from your decision of 5 Dec (remakes by piece). Tell us if not:
(a) (superseded, §10.14) Only the remade pieces' share of what the item took from stock is recorded as waste and taken again. Today
everything the item took, of any kind, is recorded as waste (23 blank T-shirts for one shirt).
(b) Things sold in packs (cards, stickers…) are remade as whole packs, never part of a pack.
(c) If you say yes to question 1: «عند المطابع والورش» asks “Who pays?” when a job comes back with a problem. Today it
never asks, and the printer or workshop always pays."

### 10.8 Words (QA 8, 9, 10, 16, 24)
| Key | English | Arabic |
|---|---|---|
| `remake.none` | None chosen yet, of {of} | لسه ما اخترتش ولا قطعة من {of} |
| `remake.cost.house.one` | Charge: none, {house} makes it again free | الحساب: مفيش، {house} هتعملها تاني ببلاش |
| `remake.cost.house.two/few/many` | Charge: none, {house} makes them again free | الحساب: مفيش، {house} هتعملهم تاني ببلاش |
| `remake.packLine` | Pack of {copies} | باكو {copies} |
| `remake.ofPacks.one` | of 1 pack | من باكو واحد |
| `remake.ofPacks.two` | of 2 packs | من باكوين |
| `remake.ofPacks.few` | of {n} packs | من {n} باكوهات |
| `remake.ofPacks.many` | of {n} packs | من {n} باكو |
| `remake.customerPick` | The customer chose: {list} | العميل اختار: {list} |

- `remake.none` replaces the total at zero (no «٠ قطعة»); the button stays today's «اعملها تاني» (ruling 13).
- Packs rows read «باكو ١٠٠ كارت» with «من باكوين» / "Pack of 100 cards", "of 2 packs" (Management's step and the
  customer's form both).
- `remake.customerPick` is a fixed hint line that does not change when Management changes the counts. With no pick
  from her: `prb.piecesNone`. It replaces `remake.fromCustomer`. Not shown at the check (no customer pick there).
- E-mail, remade, several: “We are making {pieces} of your {product} again ({list}). You can follow them on your order
  page, and we will write to you when they ship.” / «هنعملك {pieces} من {product} من جديد ({list}). تقدر تتابعهم من صفحة
  طلبك، وهنبعتلك لما يتشحنوا.»

### 10.9 Blanks or production supplies: the note and «على حساب مين؟» (QA 11)
A product's recipe takes blanks only; production supplies handed to a printer or workshop count as spent the day they
are handed over, on that house's work (`src/material-kinds.js:7-10`). So a remake touches the item's blanks only, never
its supplies. **The screen knows from the server:** the item carries `blanksOurs: true` when its recipe takes a blank of
ours (or it has blank moves of its own). No blank of ours (business cards on the printer's paper, stickers, books): the
words without «خامة سادة». Supplies are never named in this step; a new hand-over goes through the send panel as today.

| Key | When | English | Arabic |
|---|---|---|---|
| `prb.remakeNotePieces` | blanks of ours | The pieces you choose go back to Production, their spoiled blanks are recorded as waste, and the problem is marked solved. | القطع اللي هتختارها هترجع للإنتاج، وخامتها السادة اللي باظت هتتسجل هالك، والمشكلة هتتعلّم إنها اتحلت. |
| `prb.remakeNoteNoBlank` | no blank of ours | The pieces you choose go back to Production, and the problem is marked solved. | القطع اللي هتختارها هترجع للإنتاج، والمشكلة هتتعلّم إنها اتحلت. |
| `house.paysHouse` | blanks of ours (today's) | The printer or workshop ({house}): made again free, our spoiled blank on its account | على حساب المطبعة/الورشة ({house}): تتعاد ببلاش، والخامة السادة اللي باظت على حسابهم |
| `house.paysHouseNoBlank` | no blank of ours | The printer or workshop ({house}): made again free | على حساب المطبعة/الورشة ({house}): تتعاد ببلاش |

One piece: `prb.remakeNote` (today) with blanks; `prb.remakeNoteNoBlank` without.

### 10.10 Who pays at the check
Operations cannot choose «علينا إحنا» in the step and never sees a charge or any amount. The check band shows who pays
as a label with no amount («على حساب Cairo Print House» or «علينا إحنا») to whoever checks, because the brief asks for it
there. The queue row does not show who pays (J2.6 corrected). The intro over «رجعت ومستنية الفحص» changes, since a
remake can be at our cost:

| `q.help.back` | Check each piece: the good ones go to packing, and one with a problem is made again. | افحص كل قطعة: السليمة تروح للتغليف، واللي فيها مشكلة تتعاد. |
|---|---|---|

### 10.11 Q4
Q4 reads "to Management only" (Finance has no `orders.work` and never opens the step). The charge line shows in the
check's step too (r18), to Management only, as in r3.

### 10.12 One sample story for every frame
Order POD-1001 (ruling 11). The first remake is at the printer's cost (the default, r3); r4 is the same moment drawn as
"if Management chose «علينا إحنا»".

| When (Cairo) | What | Frames |
|---|---|---|
| Thu 3 Dec | Shirts back from Cairo Print House, checked fine (23) | r15 (before), r18b |
| Sat 5 Dec, 12:10 pm | Order delivered (received) | r1, r2 |
| Sat 5 Dec, 4:37 pm | She reports: black M ×1 with a hole | r2, r10, r11 |
| Sat 5 Dec, 5:30 pm | Remake no. 1: black M ×1, at Cairo Print House's cost, blank short at the sending place | r3, r3b, r4, r5, r7, r9, r12 (making) |
| Sat 5 Dec, 5:45 pm | WhatsApp to Cairo Print House | r13, r14 |
| Mon 7 Dec, 2:00 pm | Back; check: print faint on the chest → remake no. 2 of black M ×1 («من ١»), at Cairo Print House's cost (their mistake), «بعد الفحص» | r16 (band: remake no. 1), r18 |
| Tue 8 Dec, 1:00 pm | Back again; check card «إعادة رقم ٢», black M ×1, «على حساب Cairo Print House», «بعد الفحص» | r17 |
| Tue 8 Dec / Wed 9 Dec | Checked fine; shipped 8 Dec, delivered 9 Dec | r12 (shipped) |
| Thu 10 Dec, 11:20 am | She reports the new black M again; Management's step shows «اتعملت تاني قبل كده مرتين، آخرهم: ٧ ديسمبر، الطباعة باهتة على الصدر» | r8 |

- r8 moves the blank-short line to this 10 Dec moment too (one step shows both); r9 keeps only the errors.
- **"Several pieces" frames** (r12 …-many, r11 several): her pick is black M ×1 and XL ×2, and her note reads «٣ تيشيرتات
  وصلت فيها خروم: أسود M واحد وXL اتنين.» / "Three shirts arrived with holes: one black M and two XL." Captioned
  «عينة: ٣ قطع» / "Sample: three pieces".
- English reasons after a comma start lower-case ("…, the print is faint on the chest").

### 10.13 What each frame changes
| Frame | What changes | Designer |
|---|---|---|
| r3, r3b, r4, r7, r8, r9 (English) | "To be made again: …" (§10.4) | G |
| r3, r7 | `remake.cost.house.one` «هتعملها» (§10.8) | G |
| r3b | fixed hint «العميل اختار: أسود M ×١» (§10.8) | G |
| r4 | caption "if Management chose «علينا إحنا»" (§10.12) | G |
| r7 | pack rows «باكو ١٠٠ كارت» «من باكوين» (§10.8); for cards, `prb.remakeNoteNoBlank` and `house.paysHouseNoBlank` (§10.9) | G |
| r8 | 10 Dec moment, «مرتين، آخرهم: ٧ ديسمبر…», blank short; English lower-case reason (§10.12) | G |
| r9-none | total → `remake.none` (§10.8) | G |
| r9-refused | `remake.refused` (§10.3) | G |
| r11 (all) | headings `help.howManyBad` / `help.howManyPacksBad` + hint (§10.6); pack rows (§10.8); r11-one-line: card shows «٥ قطع» | F |
| r12 (all) | status line `help.again.line*` with the pieces; report card keeps «القطع: …»; card row with the list (§10.5); many e-mail words (§10.8); dates 5/8/9 Dec; sample note and caption (§10.12) | F |
| r14 | stamped 5 Dec, 5:45 pm (§10.12) | F |
| r13 | no change (who pays not on the row, §10.10); `.jl-redo` colour is the design-system specialist's | — |
| r16 | drop «٢٣ قطعة» from the order line (keep «من أصل ٢٣ قطعة»); new `q.help.back` intro (§10.10); 7 Dec | H |
| r17 | black M ×1, «على حساب Cairo Print House», faint print, «بعد الفحص», «إعادة رقم ٢», 8 Dec (§10.12) | H |
| r18 | re-shot to the faulty-again case: one row black M «من ١», ×1, `remake.total` English, charge line «الحساب: مفيش، Cairo Print House هتعملها تاني ببلاش» (Management), no «سليم ٢١ من ٢٣» (§10.2, §10.11) | H |
| r18b (new, if agreed) | first check: 2 of 23 faint, «سليم ٢١ من ٢٣، والباقي بيتعاد», ar 360, caption «لو ده حصل في أول فحص» (§10.2) | H |

### 10.14 After the QA re-confirmation (R9, R10)
**R9, the total when the piece being checked is itself a remake** (§10.2). Used in place of `remake.total` when the
rows are the remade lines only. {pieces} is today's counted text (`adminQty.n.*`: «قطعة واحدة / قطعتين / ٣ قطع / ١١
قطعة»), so the key needs no count forms of its own; one of one has its own words.

| Key | When | English | Arabic |
|---|---|---|---|
| `remake.totalRemade.oneOfOne` | 1 came back, 1 chosen | To be made again: this piece | هتتعمل تاني: القطعة دي |
| `remake.totalRemade` | any other count | To be made again: {pieces} of the {of} that came back | هتتعمل تاني: {pieces} من الـ{of} اللي رجعوا |

Nothing chosen: `remake.none` as before («لسه ما اخترتش ولا قطعة من {of}»). r18 (one of one) shows «هتتعمل تاني: القطعة
دي» / "To be made again: this piece".

**R10, the box's item (a)** (§10.7), blanks only; it replaces (a) there:
- Arabic: «(أ) الخامات السادة اللي بتتسجل هالك وتتصرف تاني من المخزن هي بتاعة القطع اللي بتتعاد بس. النهارده بتتسجل
  هالك كل الخامات السادة بتاعة القطعة (٢٣ تيشيرت سادة عشان تيشيرت واحد).»
- English: "(a) Only the remade pieces' blanks are recorded as waste and taken again from stock. Today all the item's
  blanks are written off (23 blank T-shirts for one shirt)."

## 11. R2: names lists and photo sets
Management's yes, 5 Dec 2026 (owner-answers.md, card R2): the customer and Management tick the exact names or photos to
make again; a search above 10; the maker's message lists only those. No picture exists yet: this section is for it.
Code read in the working tree after this afternoon's merge (QA #334 `redoKind`/`redoNote`/`redoWhy`, `src/app.js:379-388`,
`10418-10419`; QA #330 point 2 `remakeCharge`, `src/accounting.js:276`). Nothing here changes how those work.

### 11.1 What the code does today
- **Names lists** («قائمة أسماء»): ten products only, all paper (`MERGE_PRODUCTS`: invitations, certificates, greeting
  cards, ID cards, business cards, name labels, sticker sheets, flyers, table numbers, place cards; `src/products.js:3943-3944`),
  up to 1,000 rows (`src/app.js:786`). The rows live in the design's `merge.json` (`{ columns, rows }`, `src/app.js:2638`);
  the item keeps `merge: { count, columns, sides, variantCols }` (`2597`). A row is one copy (or one pack of a pack size);
  a Size / Colour column gives a row its own size and colour, counted into `quantities` (`2228-2235`). A row's name is its
  first two cells other than size and colour, cut at 60 characters (`876-884`).
- **Who can read the names:** the customer with her order's key (`listOpenFor`, `1624-1632`; `GET /api/designs/:id`,
  `3320-3339`); the dashboard gets `mergeNames` only while the item is not shipped, and only the first 200 (`881`, `911`).
  A remake after delivery needs them again, all of them (build note).
- **Photo sets** («طباعة الصور», `kind: 'photoset'`, `src/products.js:1310`): `photos: [{ n, size, copies, orientation }]`,
  up to 100 photos × 50 copies (`photo.maxPhotos/maxCopies`); thumbnails at `/files/designs/:id/photos/:n.jpg`
  (`src/app.js:3556-3562`), sent on the item (`412`, `1556`).
- **A part of such a job to the maker today:** a work plan's part of a names list is a **range of rows** in order
  (`plans.partRows`, `src/plans.js:120`); the message says «📋 الأسماء ١–٣ من ٥ (الدفعة دي بس): …» with up to 10 names
  and «و٤ كمان» (`src/dispatch.js:124`, `141`), and the files are cut to that range («الأسماء ١–٣ من ٥ (PDF، صفحة لكل
  نسخة)», `MERGE_PART_LABELS`, `src/app.js:12122-12129`). A photo set is sent whole («كل الصور (ZIP، فولدر لكل مقاس)»,
  `12117`). **Ticked names are not a range**, so the files must take a list of rows, and the photo ZIP a list of photo
  numbers (build note).

### 11.2 Her form (J1, these products only)
Under «أنهي قطعة؟», in place of the counters (§10.6), one question of the same family:
- **Names list:** «أنهي أسماء فيها المشكلة؟» (each row a tick box). **Photo set:** «أنهي صور فيها المشكلة؟».
- **A names row:** the name as typed (`<bdi dir="auto">`; two lines then «…» until the row is ticked, in full once
  ticked; the full name is always its accessible name, and a `title` on a computer), its row number muted («#١٢»), and its size and colour when the list has them («M، أسود»).
  A pack size adds the pack in words («باكو ١٠٠ كارت»): a ticked name is its whole pack (R0 (b)).
- **A photo row:** a 52 px thumbnail, «الصورة ٧», its size («١٠ × ١٥ سم») and copies. A photo with more than one copy shows,
  once ticked, the shared stepper «كام نسخة فيها المشكلة؟» «من ٣» on a second line under the text, starting at 1. Photos show as a list, not a grid (the
  tick, the number and the stepper need the row's width at 360).
- **Over 10 rows:** a search box above the list: «دوّر على اسم» (names: matches any cell of the row, also the size and
  colour), «دوّر برقم الصورة» (photos, `inputmode="numeric"`, Arabic and Latin digits alike: «٧» = 7). Ticks stay while the list is filtered. No match: «مفيش اسم بالكلام ده.» /
  «مفيش صورة بالرقم ده.»
- **Long lists:** the first 50 rows, then «اعرض {n} كمان» ({n} = the smaller of 50 and what is left); the search covers all
  rows. Ticked rows never hide behind it: a line says what is ticked («اخترت اسمين من ٦٠: منى سامي، يوسف عادل») and «شيل
  الكل» clears them. The search, «كلهم فيهم المشكلة» and this line sit **above and outside the rows box**; on her sheet a
  tick list scrolls by itself (at most 50vh). Counter fields keep ruling 14 (no own scroll).
- **All:** «كلهم فيهم المشكلة» ticks every row (with the search empty). The line then reads «اخترت الـ٦٠ كلهم».
- **Same name twice:** both rows show, told apart by «#١٢» / «#٤٠» and their size or colour; she ticks the one she means.
- **A thumbnail that did not load:** a plain box with «الصورة ٧» and its size; still tickable.
- **Send:** at least one tick (`help.pickNames` / `help.pickPhotos`), focus to the search box or the first tick box.
- **Afterwards:** her report card says «الأسماء: منى سامي، يوسف عادل» or «الصور: ٧، ١٢» (with 2 copies of 12: «الصور: ٧، ١٢ (نسختين)»), the first 3 then «و٤
  كمان». While the remake runs, the item's line on her order page: «بنعمل تاني: منى سامي، يوسف عادل» / «بنعمل تاني: الصور
  ٧، ١٢» (`help.again.line*`, §10.5, {list} filled as here); the «القطع الجديدة» card and the e-mails use the same {list}.

### 11.3 Management's step, the check and the plan's part (J2, J3, R1)
- **«اعملها تاني»:** the same dialog; the names or photos field in place of the counters, her ticks filled in and
  changeable; the fixed hint «العميل اختار: …» (§10.8). The search sits outside the rows box (`pieces-fit`, 40vh);
  «اعرض {n} كمان» is the box's last item. **One note only** (no separate chosen line): the total with the names after it,
  muted, and «شيل الكل» on it: «هتتعمل تاني: اسمين من ٦٠ (منى سامي، يوسف عادل)» / «هتتعمل تاني: صورتين (نسختين) من ٣٦
  (٧، ١٢)». The "you chose" line is her form's only. Nothing ticked:
  `remake.noneNames` / `remake.nonePhotos`. Charge line to Management only (R4), as before.
- **At the check** («فيه مشكلة: يتعاد», «عند المطابع والورش», R1): the same field, all rows of the item, none ticked.
- **A work plan's part:** only that part's names (its rows) or photos.
- **Faulty again:** only the remade names or photos (§10.2), none ticked at first, as at any check; the total uses
  `remake.totalRemade` (§10.14), counted in names or photos («هتتعمل تاني: الاسم ده» for one of one is not needed: the
  counted text reads «اسم واحد من الـ٢ اللي رجعوا»; one of one keeps «القطعة دي»).
- **The queue row:** «يتعاد: اسمين من ٦٠ (منى سامي، يوسف عادل)» / «يتعاد: صورتين من ٣٦ (٧، ١٢)», the first 3 then «و٤ كمان».
- **The check band:** today's band (§3 J3) with its pieces line replaced by «الأسماء: …» / «الصور: …».
- **The maker's message (R3):** after `T.redo`, one line in place of «اللون / المقاس» and the part line:
  names «📋 الأسماء اللي تتعاد بس ({n} من {of}): منى سامي، يوسف عادل.» (the first 10, then «و{more} كمان»); photos
  «📷 الصور اللي تتعاد بس: ٧ (١٠ × ١٥ سم)، ١٢ (١٣ × ١٨ سم).» / "📷 Only these photos are remade: 7 (10 × 15 cm), 12 (13 × 18 cm)." (The maker's bracket always gives the size; copies are added only when more than 1: «١٢ (١٣ × ١٨ سم، نسختين)» / "12 (13 × 18 cm, 2 copies)".) The files hold only those («الأسماء اللي تتعاد (PDF،
  صفحة لكل نسخة)», «الصور اللي تتعاد (ZIP، فولدر لكل مقاس)»).

### 11.4 States
| Screen | None ticked | All ticked | Same name twice | Very long name | 60 names (or 100 photos) | Thumbnail failed | Error | No permission / offline |
|---|---|---|---|---|---|---|---|---|
| Her form | line hidden; send → `help.pickNames` | «اخترت الـ٦٠ كلهم» | «#١٢» / «#٤٠» + size | 2 lines then «…»; full when ticked | search and chosen line outside the box; the box scrolls (50vh); 50 then «اعرض {n} كمان» | plain box «الصورة ٧» | `help.namesGone` (list can't be read) + «حاول تاني» | as today, ticks kept |
| Management's step | `remake.noneNames` | total «…الـ٦٠ كلهم» | same | same | search outside, rows in the box (40vh) | same | `remake.refused` (§10.3) | as §4 |
| Check / plan part / faulty again | none ticked (start) | same | same | same | same | same | today's | today's |
| Queue row, band, message | n/a | «الـ٦٠ كلهم» | names with «#١٢» | cut at 60 (today) | row: first 3, band: first 10, message: first 10; then «و{n} كمان» (§11 settled 1) | n/a | n/a | n/a |

### 11.5 Words (key · English · Arabic)
Counts reuse `buy.names.*` («اسم واحد / اسمين / ٣ أسماء / ١١ اسم»), `admin.photos.*`, `qty.copies.*`.

| Key | English | Arabic |
|---|---|---|
| `help.whichNames` | Which names have the problem? | أنهي أسماء فيها المشكلة؟ |
| `help.whichPhotos` | Which photos have the problem? | أنهي صور فيها المشكلة؟ |
| `help.copiesBad` | How many copies have the problem? | كام نسخة فيها المشكلة؟ |
| `help.searchNames` | Look for a name | دوّر على اسم |
| `help.searchPhotos` | Look for a photo number | دوّر برقم الصورة |
| `help.noNameMatch` | No name matches that. | مفيش اسم بالكلام ده. |
| `help.noPhotoMatch` | No photo has that number. | مفيش صورة بالرقم ده. |
| `help.showMore` | Show {n} more ({n} = the smaller of 50 and what is left) | اعرض {n} كمان |
| `help.ticked` | You chose {count} of {of}: {list} | اخترت {count} من {of}: {list} |
| `help.tickedAll` | You chose all {of} | اخترت الـ{of} كلهم |
| `help.tickAll` | They all have the problem | كلهم فيهم المشكلة |
| `help.untickAll` | Clear all | شيل الكل |
| `help.rowNo` | #{n} | #{n} |
| `help.photoNo` | Photo {n} | الصورة {n} |
| `help.pickNames` | Choose at least one name. | اختار اسم واحد على الأقل. |
| `help.pickPhotos` | Choose at least one photo. | اختار صورة واحدة على الأقل. |
| `help.namesGone` | We couldn't open the names list. Try again. | معرفناش نفتح قائمة الأسماء. حاول تاني. |
| `help.namesLabel` | Names: {list} | الأسماء: {list} |
| `help.photosLabel` | Photos: {list} | الصور: {list} |
| `help.andMore` | and {n} more | و{n} كمان |
| `remake.noneNames` | No name chosen yet, of {of} | لسه ما اخترتش ولا اسم من {of} |
| `remake.nonePhotos` | No photo chosen yet, of {of} | لسه ما اخترتش ولا صورة من {of} |
| `remake.namesLine` | Names: {list} | الأسماء: {list} |
| `remake.photosLine` | Photos: {list} | الصور: {list} |
| `remake.rowTicks` | To redo: {count} of {of} ({list}) | يتعاد: {count} من {of} ({list}) |
| `T.redoNames` | 📋 Only these names are remade ({n} of {of}): {list} | 📋 الأسماء اللي تتعاد بس ({n} من {of}): {list} |
| `T.redoPhotos` | 📷 Only these photos are remade: {list} | 📷 الصور اللي تتعاد بس: {list} |
| `file.redoNames` | Names to remake (PDF, one page per copy) | الأسماء اللي تتعاد (PDF، صفحة لكل نسخة) |
| `file.redoPhotos` | Photos to remake (ZIP, a folder per size) | الصور اللي تتعاد (ZIP، فولدر لكل مقاس) |

{count} is `buy.names.*` or `admin.photos.*`; a photo's copies follow in brackets with `qty.copies.*` («(نسختين)») only when more than 1 (the copies rule at the end of §11).
`remake.total`, `remake.totalRemade`, `remake.check.*` and the e-mails take the same counted texts (written out in
"Settled for the build note" at the end of §11). Search boxes have a
visible label (the key above), not only a placeholder.

### 11.6 Parts
Reused: the pieces field `.ask-pieces` (dialog and customer sheet, `pieces-shared.css/.js`, `PiecesMock`), its rows box
`pieces-fit`, the shared stepper (photo copies), the total and error lines, `prb-failed`, the check band, `qtyLineWords`
for size and colour. **New:** a tick-box row (name or thumbnail + number + muted details) inside `.ask-pieces`; the search
box over the rows with «اعرض ٥٠ كمان»; the "you chose" line with «شيل الكل». The design-system specialist names them.

### 11.7 Build note (main chat, only after the owner's yes and "send it")
Store her ticks on the report (`rows: [i]` / `photos: [{ n, copies }]`) and Management's on `redo`; give the dashboard all
names of a shipped item; make the merge files from a list of rows and the photo ZIP from a list of photo numbers; waste
and new blanks: none for these products today (paper, no blank of ours, §10.9), so nothing changes there.

### 11.8 Sample data
Made-up order POD-1003, received Sat 5 Dec: 60 birthday invitations with a names list (made-up names such as «منى سامي»,
«يوسف عادل», «كريم حسن», «سلمى فؤاد»; one repeated «أحمد علي» at #١٢ and #٤٠; one very long «عبد الرحمن محمد إبراهيم
السيد الشرقاوي»), and 36 photo prints from the site's own sample pictures (`public/img/lifestyle/`), photo 12 with 3
copies, photo 21's thumbnail made to fail. Her report 4:37 pm: names #٣ and #١٨ printed faint; photos 7 and 12 (one copy)
scratched. No Marvel art, no real customers.

### 11.9 Frames to draw (r20–r29)
| Id | What it shows | Lang × width | Use |
|---|---|---|---|
| r20 | Her form, names list of 60: search, 2 ticked, "you chose" line, «اعرض ٥٠ كمان» | ar 360 | sheet |
| r21 | The same | en 360 | sheet |
| r22 | Her form, 36 photos: photo 12 (3 copies) ticked, stepper on its second line; photo 30 (2 copies) not ticked; photo 21 failed thumbnail | ar 360 | sheet |
| r23 | Her report card «الأسماء: …» and the order-page line «بنعمل تاني: منى سامي، يوسف عادل» | ar 360 | sheet |
| r24 | Management's step, names, her ticks filled in, search, total, charge line | ar 1366 | sheet |
| r25 | Management's step, photos, total «صورتين (نسختين) من ٣٦» | ar 360 | sheet |
| r26 | The maker's WhatsApp, names and photos (two messages) | ar (text), en (text) | sheet |
| r27 | Check (faulty again): only the 2 remade names, none ticked, `remake.totalRemade` | ar 360 | build file only |
| r28 | Queue row and check band with names | ar 360 | build file only |
| r29 | States: same name twice (#١٢/#٤٠); the long name clamped (not ticked) beside the same name in full (ticked); none ticked error; no search match | ar 360 | build file only |

### 11.10 Questions
None open. Checked: CLAUDE.md, #337, #330, rulings.md, owner-answers.md (R0–R4 all yes). One choice I made, not his:
a ticked photo with several copies starts at 1 copy (a scratch is usually on one print); the chief of staff may ask him.

**Changes after the design-system check** (ds-check.md R2 §4, ruling 18): 52 px thumbnail, stepper on a second line;
name clamped until ticked; one note in Management's step; search and chosen line outside the rows box, her tick list
scrolls (50vh); digits in either script, any cell matched; «اعرض {n} كمان» = min(50, the rest); r22 and r29 as above.

### Wording after the frames (5 Dec evening; G's and F's choices, confirmed or corrected)
1. **Management's legend: corrected.** Management's step asks what to make again, as R0/R1 do («أنهي قطع تتعمل تاني؟»);
   the "have the problem" question is hers. Also at the check (R1), as r18.
   | Key | English | Arabic |
   |---|---|---|
   | `remake.whichNames` | Which names to make again? | أنهي أسماء تتعمل تاني؟ |
   | `remake.whichPhotos` | Which photos to make again? | أنهي صور تتعمل تاني؟ |
2. **Photos hint: corrected.** Numbers alone read as counts; the hint names them: «العميل اختار: الصور ٧، ١٢» / "The
   customer chose: photos 7, 12" (`remake.customerPick`, {list} = `remake.photosList` «الصور {list}» / "photos {list}").
   After a «الصور:» label (card, band, queue row) the numbers stay bare.
3. **Button «اعمل اسمين تاني» / «اعمل صورتين تاني»: keep** (`prb.remakeOkN`, counted in names or photos; the total
   carries the copies).
4. **All ticked: keep** «هتتعمل تاني: الـ٦٠ كلهم» / "To be made again: all 60" (`remake.totalAll`, «هتتعمل تاني:
   الـ{of} كلهم» / "To be made again: all {of}"), the twin of `help.tickedAll`.
5. **Check band title: keep**, as counted keys:
   | Key | English | Arabic |
   |---|---|---|
   | `remake.checkNames.one` | Remake: check this name only | إعادة: افحص الاسم ده بس |
   | `remake.checkNames.two` | Remake: check these 2 names only | إعادة: افحص الاسمين دول بس |
   | `remake.checkNames.few` | Remake: check these {n} names only | إعادة: افحص الـ{n} أسماء دول بس |
   | `remake.checkNames.many` | Remake: check these {n} names only | إعادة: افحص الـ{n} اسم دول بس |
   | `remake.checkPhotos.one` | Remake: check this photo only | إعادة: افحص الصورة دي بس |
   | `remake.checkPhotos.two` | Remake: check these 2 photos only | إعادة: افحص الصورتين دول بس |
   | `remake.checkPhotos.few` | Remake: check these {n} photos only | إعادة: افحص الـ{n} صور دول بس |
   | `remake.checkPhotos.many` | Remake: check these {n} photos only | إعادة: افحص الـ{n} صورة دول بس |
6. **«كلهم» on photos ticks every copy: keep** (each stepper at its full count).
7. **r26 photo 12 ×1: keep**; it matches her report (§11.8). The spec's «×٢» example in §11.3 is only an example.
   **r22 is corrected to match:** photo 12's stepper shows 1 (it starts at 1), not 2.
8. **F: her form has no hint line: keep** (the default hint is Management's). **r22 in two shots: keep.** **r23 ticks
   7 names: keep, with the caption «عينة: ٧ أسماء» / "Sample: seven names"** (it is there to show «و٤ كمان»; the story's
   two names are r20-r22, r24).

Re-shoot for a word change: G: `r24-ar-1366`, `r24-ar-360`, `r25-ar-360` (legend; hint), `r27-ar-360`, `r27-one-ar-360`
(legend), and the r29 shots that show the legend (`r29-longoff`, `r29-long`, `r29-twice`, `r29-thumb`, `r29-nomatch`,
`r29-none`, `r29-more`, ar 360). F: `r22-ar-360` (stepper 1). Unchanged: r20, r21, r23 (caption only), r24/r25 end
shots, r26, r28.

### Copies rule (ruling 21a)
A bracket right after a photo's number is **that photo's** copies, and shows only when it is more than 1: «١٢ (نسختين)» /
"12 (2 copies)". The total of copies appears **only in Management's total line**: «هتتعمل تاني: صورتين (نسختين) من ٣٦
(٧، ١٢)» / "To be made again: 2 photos (2 copies) of 36 (7, 12)". Everywhere else (her chosen line, her report card, the
hint, the queue row, the band, the e-mails, the order-page line) a photo with one copy is its bare number. In the story
(7 and 12, one copy each) the hint reads «العميل اختار: الصور ٧، ١٢» / "The customer chose: photos 7, 12" and her card
«الصور: ٧، ١٢» / "Photos: 7, 12". The maker's message always gives each photo's size in its bracket and adds the copies
only when more than 1 («١٢ (١٣ × ١٨ سم، نسختين)»).

### For the build note (R2; rulings 21c and 21d)
- **Pre-fill:** Management's step opens with her names and photos ticked and her copies set (she saw the print).
  Management changes them only when they disagree.
- **"Starts at 1"** applies only to a photo Management ticks newly, and at the check (no customer pick there).
- **No names after shipping:** today the dashboard gets no names at all once an item has shipped, or once every job of
  its plan is done: `adminItem` adds `mergeNames` only when `item.status !== 'shipped'` and the plan is not all done
  (`src/app.js:911-912`). A remake comes after delivery, so all the names of a shipped item must reach Management's step,
  the check and the queue row.
- **First 200 only before shipping:** `mergeNames` reads `merge.json` and keeps `rows.slice(0, 200)` (`src/app.js:873-886`,
  the cut at `881`); a list holds up to 1,000 rows (`MERGE_MAX_ROWS`, `src/app.js:786`). The step needs every row.

### Settled for the build note (handoff-r2.md, "could not settle" 1–4)
1. **How many names before «و{n} كمان» (`help.andMore`):** the queue row shows the **first 3** (it is one line);
   the check band the **first 10** (the checker needs them; the check dialog has them all); the maker's message the
   **first 10** (§11.3). Photos the same. The states table (§11.4) now says so.
2. **The queue row's words (r28): `remake.rowTicks`**, confirmed: “To redo: {count} of {of} ({list})” / «يتعاد: {count} من
   {of} ({list})». {count} is `buy.names.*` or `admin.photos.*`; {list} follows the copies rule. All remade: today's
   `house.toRedo`. Added to §11.5.
3. **Her tracking line, card and e-mails for names and photos:** the approved «Many» keys (§5, §10.5, §10.8) with
   {pieces} counted in names (`buy.names.*`) or photos (`admin.photos.*`) instead of `qty.pieces.*`. No new words.
   "One" (today's single-piece words, «القطعة الجديدة») is one name, or one photo with one copy. One photo with several
   copies takes the «Many» keys with {pieces} «صورة واحدة (نسختين)» / “1 photo (2 copies)” (the copies rule: that
   photo's bracket). Several photos: the photo count only; each photo's copies show in {list}.

   | Count | Names: Arabic · English | Photos: Arabic · English |
   |---|---|---|
   | one | «القطعة الجديدة» (today's words) | same (one copy) |
   | two | بنعمل القطع الجديدة (اسمين) · We are making your new pieces (2 names) | بنعمل القطع الجديدة (صورتين) · We are making your new pieces (2 photos) |
   | few | بنعمل القطع الجديدة (٣ أسماء) · … (3 names) | بنعمل القطع الجديدة (٣ صور) · … (3 photos) |
   | many | بنعمل القطع الجديدة (١١ اسم) · … (11 names) | بنعمل القطع الجديدة (١١ صورة) · … (11 photos) |

   The same {pieces} fills the e-mails (§10.8, §5 “E-mails”): «هنعملك اسمين من {product} من جديد (منى سامي، يوسف عادل).
   تقدر تتابعهم من صفحة طلبك، وهنبعتلك لما يتشحنوا.» / “We are making 2 names of your {product} again (Mona Samy, Youssef
   Adel). You can follow them on your order page, and we will write to you when they ship.”; photos «هنعملك صورتين من
   {product} من جديد (٧، ١٢).» / “We are making 2 photos of your {product} again (7, 12).”; shipped «عملنالك اسمين من
   {product} من جديد، واتشحنوا ودلوقتي في الطريق ليك.». The card's row (`help.again.row`) and the order-page line
   (`help.again.line*`) take {list} only: «بنعمل تاني: منى سامي، يوسف عادل» / «بنعمل تاني: الصور ٧، ١٢». The e-mails are
   not drawn (as r12's e-mail); nothing here is forced.
4. **Her order-page line for photos:** the list form only, «بنعمل تاني: الصور ٧، ١٢» / “Making again: photos 7, 12”;
   §11.2's example is corrected. With copies: «بنعمل تاني: الصور ٧، ١٢ (نسختين)».

## 12. The same step in the other two dialogs (R1, R0 box (c); ruling 23a)
Management said yes to R1 (the piece step at the check, at «عند المطابع والورش», and in a work plan's part) and to
R0 (c) («عند المطابع والورش» asks who pays). Only the check card in «الإنتاج» was drawn (r18). These are the same parts
in today's two other dialogs, with today's own titles and buttons kept. Code read in /home/user/test (d7ff4104), read only.

### 12.1 Today
**A. «عند المطابع والورش» → «فيها مشكلة»** (`public/js/admin-house-jobs.js:844-856`; button `553`, `hj.a.bad`
«فيها مشكلة» beside «سليمة ✓»; who: `production`, i.e. Operations and Management, `593`).
- Dialog (`askForm`): title `hj.bad.title` «إيه المشكلة؟»; note `hj.bad.note` «الشغلانة هترجع للإنتاج تتعمل تاني، والسبب
  ده هيتسجل.» (a plan's job: `hj.bad.notePlan`); one textarea `hj.bad.label` «المشكلة» (300); OK `hj.bad.ok` «رجّعها
  للإنتاج» (plan: `hj.bad.okPlan` «رجّعها تتبعت تاني»); empty reason `hj.bad.empty` «اكتب المشكلة الأول.»
  (`i18n-admin-house-jobs.js:198-204`).
- Sent: a plain item `PATCH … {status:'queued', redoReason}` (`855`), a plan's job `POST …/jobs/:jobId/check {ok:false,
  reason}` (`854`; `src/app.js:6832`). **No `redoPays`**, so it is always the printer's or workshop's; the module gets no
  `paysField` (`public/js/admin.js:5385`).
- Toasts: `hj.done.redo` «رجعت للإنتاج تتعمل تاني.», `hj.done.jobRedo` «هتتبعت تاني من خطة الشغل.» (`210`, `213`).

**B. A work plan's part in «الإنتاج» → «فيها مشكلة»** (`public/js/admin.js:2636`, dialog `2808`, sent `2810`, toast `2814`;
who: `production`).
- Dialog: title and OK `plan.redo` «فيها مشكلة»; note `plan.redoAsk` «فيها إيه؟ هتتبعت تاني.»; one text field
  `plan.redoLabel` «المشكلة»; then `paysField` (today's «على حساب مين؟» radio). Empty reason: `plan.redoAsk` again.
  (`public/js/i18n.js:1866-1868`.)
- Sent: `POST …/jobs/:jobId/check {ok:false, reason, redoPays}`. Toast `plan.toRedo` «هتتبعت تاني.» (`1873`).

### 12.2 After: where the parts go
In both, the order is today's title and note, today's reason field, then **the pieces field** (`.ask-pieces`, as r18:
`remake.which` «أنهي قطع تتعمل تاني؟», rows capped at the job's count, `remake.total` / `remake.none`), then **«على حساب
مين؟»** (`paysField`: the printer's or workshop's by default; «علينا إحنا» for Management only), then the charge line
(`remake.cost.*`, Management only, R4) **only when the pieces field shows**, then today's buttons. One piece (a mug, one
pack; r36) gets the radio only, no pieces field and no charge line, as the mug at «اعملها تاني» (r6). (Design-system
suggestion, not part of this design, a possible later change: a one-piece charge line «+٤٥» for Management when
«علينا إحنا» is picked; it would need a one-piece form of `remake.cost.*`.) A: the dialog gains `paysField` (R0 (c)); the module must be
given it as «مشاكل العملاء» is. B: already has it.
- **Rows:** A, a plain item: every line of the item. A or B, a plan's job: only that part's lines (`plans.partLines`),
  capped at the part's counts. Faulty again (the job is itself a remake): only the remade lines (§10.2).
- **Names lists and photo sets:** R2's ticks (§11.3: «at the check, the same field, none ticked»), because R1 and R2
  were both approved for the check and a part of a names list is its own rows. A part shows only its rows' names.
- **Who pays, two makers:** a plan's job names its own printer or workshop (`job.house`), as B does today.
- **The field's hint (`remake.whichHint` «دول بس اللي هيرجعوا للإنتاج وللمطبعة/الورشة.»):** shown in A for a plain item
  and in B. **Hidden in A for a plan's job**, where it sat right under `hj.bad.notePlanPieces` («… هترجع لخطة الشغل …») and
  read as a second place. The note already says where the pieces go, so nothing is lost and no word is added.
- **The part's unchosen pieces (A for a plan's job, and B):** they count as checked fine, as at a plain item (R1, "the
  21 good shirts count as done"); only the chosen ones go back to the plan to be sent again; the plan's other parts stay as
  they are. After saving, the part's cell shows the chosen pieces waiting to be sent again and the rest checked. A says
  so in `hj.bad.notePlanPieces` («باقي الدفعة يتحسب سليم»; ruling 26); B's note is left as drawn.

### 12.3 Words
Untouched: `hj.a.bad`, `hj.bad.title`, `hj.bad.label`, `hj.bad.ok`, `hj.bad.okPlan`, `hj.bad.empty`, `hj.done.redo`,
`hj.done.jobRedo`; `plan.redo`, `plan.redoAsk`, `plan.redoLabel`, `plan.toRedo`. Reused from the step: `remake.which`,
`remake.whichNames`, `remake.whichPhotos`, `remake.total`, `remake.totalRemade`, `remake.totalAll`, `remake.none`,
`remake.noneNames`, `remake.nonePhotos`, `remake.pickOne`, `help.pickNames`/`help.pickPhotos` texts, `remake.cost.*`,
`house.paysWho`, `house.paysHouse` / `house.paysHouseNoBlank`, `house.paysUs`, `remake.refused`.

**Forced (ours, to draw):** A's note says the whole job goes back, untrue once only the chosen pieces do (the rest count
as checked fine, R1 "your yes also covers"). Shown only when the pieces field is shown; one piece keeps today's note.
| Key | English | Arabic |
|---|---|---|
| `hj.bad.notePieces` | The pieces you choose go back to Production to be made again, with this reason. The rest count as fine. | القطع اللي هتختارها هترجع للإنتاج تتعمل تاني، والسبب ده هيتسجل. الباقي يتحسب سليم. |
| `hj.bad.notePlanPieces` | The pieces you choose from this part go back to the work plan to be sent again, with this reason. The rest of this part counts as fine; the rest of the plan stays as it is. | القطع اللي هتختارها من الدفعة دي هترجع لخطة الشغل عشان تتبعت تاني، والسبب ده هيتسجل. باقي الدفعة يتحسب سليم، وباقي الخطة زي ما هو. |
B's note «فيها إيه؟ هتتبعت تاني.» stays (it does not say "all"). Ruling 26: `notePlanPieces` also says this part's
unchosen pieces count as fine (as `notePieces`); it adds one short clause (about 20 characters, one line at 360 at most)
to today's `hj.bad.notePlan`, so the fields move down by one line at most.

### 12.4 States
| State | A «عند المطابع والورش» | B a plan's part |
|---|---|---|
| One piece (a mug, one pack) | no pieces field; today's note; «على حساب مين؟» added | today's dialog |
| Nothing chosen | `remake.none`; OK keeps today's words; pressing it: `remake.pickOne` inline (with `hj.bad.empty` too if the reason is empty) | same; with `plan.redoAsk` if the reason is empty |
| All chosen | `remake.total` «… ٢٣ قطعة من ٢٣»; the whole job goes back, as today | the whole part, as today |
| Names list / photo set | R2 ticks, none ticked; search above 10 | that part's rows only |
| Faulty again | only the remade lines, «من ١» | same |
| Operations | radio with the maker only; no charge | same |
| Server refusal | today's place (the screen's error toast and line); `remake.refused` | same |

### 12.5 Frames for designer G (story: the first check, 3 Dec, captioned «لو ده حصل في أول فحص», as r18b)
| Id | What it shows | Lang × width |
|---|---|---|
| r30 | A, plain 23-shirt item: reason typed, black M ×2 chosen, `hj.bad.notePieces`, top of the dialog | ar 360 |
| r31 | A, the same scrolled to its foot: «على حساب مين؟» (maker chosen), Management's charge line, «رجّعها للإنتاج» | ar 360 |
| r32 | A as Operations: no «علينا إحنا», no charge line | ar 360 |
| r33 | A, a plan's job (part B, navy/red/heather lines only), `hj.bad.notePlanPieces`, «رجّعها تتبعت تاني» | ar 360 |
| r34 | B, a plan's part in «الإنتاج»: part A's lines only, «فيها مشكلة» title and button | ar 360 |
| r35 | B at 1366 | ar 1366 |
| r36 | A, one mug: today's dialog with «على حساب مين؟» only | ar 360 |
| r37 | A, nothing chosen and no reason: both errors | ar 360 |
| r38 | A, the two forced notes | en 360 |
Sample plan (scratch only): the 23-shirt item split into part A (white and black lines) at Cairo Print House and part B
(navy, red, heather) at a made-up second workshop.

**Re-shoot after the QA fixes and ruling 26:** r33 and r38-plan only, once: remove the hint line under «أنهي قطع تتعمل
تاني؟» / "Which pieces to make again?", and put in the new `hj.bad.notePlanPieces` (§12.3). Nothing else moves.

**Not drawn** (each borrows a drawn part; the card says "the same as rX, not drawn here"):
| State (§12.4) | Borrows from |
|---|---|
| B as Operations | r32 (radio with the maker only, no charge line), in B's dialog as r34 |
| B, nothing chosen | r37 (`remake.none`, then `remake.pickOne`; `plan.redoAsk` first if the reason is empty) |
| All chosen, A and B | r30 / r34 with the total at «… من ٢٣» / «… من ١٥»; the whole job or part goes back, as today |
| Names list / photo set, A and B | r24, r25 and r29 (R2's ticks, none ticked; search above 10); a part shows its rows only |
| Faulty again, A and B | r18 (only the remade lines, «من ١», `remake.totalRemade`); r27 for names |
| Server refusal, A and B | r9 (`remake.refused` in the dialog's message line) |

### 12.6 For the build note
- **Reason field:** A's is a text box (300 characters), B's a one-line field. Today's, left alone. The pieces field and
  the radio come after it in both.
- **Three families of titles and buttons** (today's, all kept; change none without the others):
  | Place | Title | OK button |
  |---|---|---|
  | A «عند المطابع والورش» | `hj.bad.title` «إيه المشكلة؟» | `hj.bad.ok` «رجّعها للإنتاج»; a plan's job `hj.bad.okPlan` «رجّعها تتبعت تاني» |
  | B a plan's part in «الإنتاج» | `plan.redo` «فيها مشكلة» | `plan.redo` «فيها مشكلة» |
  | The check card in «الإنتاج» | `house.redoAsk` «إيه المشكلة فيه؟ ({house})» | `house.redo` «فيه مشكلة: يتعاد» (`public/js/i18n.js:1993-1994`) |
- **A's fields gain `paysField(maker)`**, as «مشاكل العملاء» and B already have: `AdminHouseJobs.init` (`public/js/admin.js:5385`)
  must be given `paysField`, and both of A's sends carry `redoPays`.
- **Charge line:** only with the pieces field (r3, r30, r31, r33, r34); not for one piece (r36, as r6).
- **A for a plan's job:** no `remake.whichHint`.
- **Errors (r37):** the reason's message first, then `remake.pickOne`, in the one message line; focus goes to the first
  failing field, as today.

### 12.7 Open
None from the cards and rulings. One builder point, not Management's: a plain item's «فيها مشكلة» at A today sends no
`redoPays`; with R0 (c) it sends the radio's answer, and the server already refuses «علينا إحنا» from anyone but
Management (`src/app.js:6839`, `ownerOnly`).
