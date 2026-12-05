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
6. «الإنتاج» → «مستني يتبعت»: «يتعاد: أسود M ×١ من ٢٣» with the reason and who pays.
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
| **Customer form** | no step | «أنهي قطع؟» steppers at 0 | «كام واحدة؟» | «كام باكو؟»; one pack: no step | Q2 | not shown | a new report, as today | n/a | «اختار قطعة واحدة على الأقل.» | n/a | as today, choices kept |
| **Customer report card** | as today | «القطع: أسود M ×١، XL ×٢» | «القطع: ٢ من ٥» | «القطع: باكو واحد (١٠٠ كارت)» | the names | n/a | each report its own card | n/a | n/a | team view: read only | as today |
| **Problems row and facts** | as today | «فيها المشكلة: …» | same | same | same | n/a | «اتعملت تاني قبل كده مرة» in the history | n/a | n/a | read only (Finance) | «بيحمّل…» as today |
| **Remake step** | today's dialog | rows, filled from her pick | one stepper | packs; one pack: «الباكو كله هيتعمل تاني» | Q2 | line under the total | «اتعملت تاني قبل كده…» | Q1 | inline; server above the buttons (`prb-failed`) | no `orders.work`: no button; Operations: no «علينا إحنا», no charge | «بنحسب…»; offline: today's toast |
| **Production queue row** | «يتعاد» as today | «يتعاد: أسود M ×١ من ٢٣» | «يتعاد: ٢ من ٥» | «يتعاد: باكو واحد من ٢» | names | slip shows short (today's send panel) | «إعادة رقم ٢» | «سليم ٢١ من ٢٣، والباقي بيتعاد» (Q1) | today's | today's | today's |
| **Printer's WhatsApp** | remake line + today's | remake line, only those lines | «×٢» | packs as today's text | names of that part (today's names line) | n/a | same | same | n/a | n/a | n/a |
| **Check card** | band, no chips | band + those chips | band «٢ من ٥» | band «باكو واحد» | names | n/a | «إعادة رقم ٢» | the band counts only the remade | today's (`jobMoved`, `waitsCount`) | today's | today's |
| **Customer new piece** | «القطعة الجديدة» (today) | «القطع الجديدة (٣ قطع)» | same | «الباكو الجديد» | same as pieces | n/a | same | n/a | n/a | n/a | n/a |

**Biggest case:** 23 shirts, 10 lines, 5 colours: 10 rows grouped by colour (`qty-grp`); at 360 px each row is the line,
«من ٤» and a 44 px stepper on one line; the dialog body scrolls, its buttons stay. Names list of 100: Q2.

**Amounts:** the charge line only with `orders.amounts` (`src/roles.js:553-566`). Operations sees no money in the flow.

## 5. All wording (key · English · Arabic)

### Customer form and pages (`public/js/i18n-help.js`)
| Key | English | Arabic |
|---|---|---|
| `help.pieces` | Which pieces? | أنهي قطع؟ |
| `help.piecesHint` | Choose how many of each have the problem. | اختار كام واحدة من كل نوع فيها المشكلة. |
| `help.howMany` | How many? | كام واحدة؟ |
| `help.howManyPacks` | How many packs? | كام باكو؟ |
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
`remakePieces`): “Choose at least one piece.” / «اختار قطعة واحدة على الأقل.»

### E-mails (`src/notify.js`, no keys today; the main chat names them)
- Remade, several (problemAnswered): “We are making {pieces} of your {product} again ({list}). Your order page shows where
  they are.” / «هنعملك {pieces} من {product} من جديد ({list}). هتلاقي هم فين في صفحة طلبك.»
- Shipped, several (againShipped), subject “Order no. {n}: your new pieces are on their way · ebda3” / «طلبك رقم {n}: القطع
  الجديدة في الطريق»; text “We made {pieces} of your {product} again, and they have shipped.” / «عملنالك {pieces} من
  {product} من جديد، واتشحنوا ودلوقتي في الطريق ليك.» One piece: today's words.

### Management: problems (`public/js/i18n-admin-problems.js`)
| Key | English | Arabic |
|---|---|---|
| `prb.d.pieces` | With the problem | فيها المشكلة |
| `prb.piecesNone` | The customer didn't say which: read the note. | العميل ماحددش أنهي قطع: اقرا الملاحظة. |
| `prb.remakeNotePieces` | The pieces you choose go back to Production, their spoiled blanks are recorded as waste, and the problem is marked solved. | القطع اللي هتختارها هترجع للإنتاج، وخامتها السادة اللي باظت هتتسجل هالك، والمشكلة هتتعلّم إنها اتحلت. |
| `prb.remakeOkN` | Make {pieces} again | اعمل {pieces} تاني |
| `prb.done.remadeN` | Back to Production: {pieces}; the problem is solved ✓ | رجعت للإنتاج: {pieces}، والمشكلة اتحلت ✓ |

Kept: `prb.remakeAsk`, `prb.remakeNote` (one piece), `prb.remakeOk`, `house.pays*`, `me.cancel`.

### Management: the piece step, the queue and the check (`public/js/i18n.js`, area `remake`)
| Key | English | Arabic |
|---|---|---|
| `remake.which` | Which pieces to make again? | أنهي قطع تتعمل تاني؟ |
| `remake.whichHint` | Only these go back to Production and to the printer or workshop. | دول بس اللي هيرجعوا للإنتاج وللمطبعة/الورشة. |
| `remake.fromCustomer` | Filled in from the customer's choice; you can change it. | متعبّية من اختيار العميل، وتقدر تغيّرها. |
| `remake.col.ordered` | Ordered | اتطلب |
| `remake.col.again` | Again | تتعمل تاني |
| `remake.all` | Make all of it again | اعملها كلها تاني |
| `remake.total` | Made again: {pieces} of {of} | هتتعمل تاني: {pieces} من {of} |
| `remake.onePack` | The whole pack is made again ({copies}). | الباكو كله هيتعمل تاني ({copies}). |
| `remake.packsOnly` | Packs are made again whole. | الباكو بيتعمل تاني كله. |
| `remake.pickOne` | Choose at least one piece. | اختار قطعة واحدة على الأقل. |
| `remake.cost.house` | Charge: none, {house} makes them again free | الحساب: مفيش، {house} هتعملهم تاني ببلاش |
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
2. **Names lists and photo sets** (every piece different): a) the customer and Management tick the names or photos
   (with a search over 10); b) for now the number only, and which names in the note. *Recommendation: a.* Effort: a
   large, b small. *Your yes also covers:* the printer's message lists those names only (as a part's names today).
3. **The printer's or workshop's WhatsApp says it is a remake**, lists only those pieces, the problem, and «على حسابكم:
   من غير حساب جديد» when they pay? *Recommendation: yes.* Effort: small. *Your yes also covers:* the same lines in the
   e-mail to a printer or workshop.
4. **Show the charge in the step** before pressing (+٧٠ ج.م. «علينا إحنا», nothing when the printer or workshop pays),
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
