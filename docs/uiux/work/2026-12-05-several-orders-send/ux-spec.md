# UX spec: pieces of several orders in one send (card 4's rule), 5 Dec 2026

Brief: `brief.md` here. Nothing is built until Management says yes. Nothing is drawn by this file. Words follow the writing guide; makers are «المطبعة / الورشة»; a blank is «خامة سادة»; prepayment only. Roles who see this: Operations and Management (ticks need the right `production`, `src/roles.js:73-76`; Finance has none).

## Users and goal
Operations hold several paid pieces of different orders in «مستني يتبعت», all for the same printer or workshop (for example three T-shirts of two orders, one DTF printer). They want one trip, one WhatsApp message, one agreed day, and one slip for our blanks, as cards 4, 21 and 23 give for one order. Phone first.

## What I found in the code (the facts the design rests on)
- **Where "one order" is a rule, not a fact:** one line. `src/app.js:12397` throws `sendManyOrders` when the checked pieces span more than one order. The same route then uses `checked[0].order` once, for the message (`:12418`) and for the audit sentence (`:12430`), and `whatsappTextMany` takes a single `order` (`src/dispatch.js:414-433`: one «الطلب» line, one express line from that order). The slip's place defaults to the first order's place (`src/warehouse-routes.js:1640-1645` for the panel's question; `:1756` when sending).
- **The records do not assume one order per send.** Each piece is recorded by itself, with its own order: the charge on the house's account carries its own `itemId`, `orderId`, `orderNo` (`src/app.js:12270-12280`); the trip, the history line and the send record are on the piece (`:12285-12300`, `item.sends`); the account's lines show each charge with its own order number (`src/finance.js:182`, `:502`). The printer's or workshop's bill matches charges, not sends, so a send of two orders is two sets of charges, as two single sends would leave. «عند المطابع والورش» lists pieces. No "send id" or "batch id" is stored (the `batch: true` flag is only a mark).
- **The slip already carries several orders.** Each slip line has its own order (`wh.col.order`, `orderNo` per piece at `src/warehouse-routes.js:1698`; `applySlip` is given each job's order). Card 23's «من» is one place; pieces of two orders whose blanks sit at two places are the case card 23 did not draw (today: the pieces go one at a time, `public/js/admin.js:1362-1375`, then the single panel with the `pq.pick.alone` line of R3a).
- **Nothing unpaid can be ticked:** «مستني يتبعت» only lists `!i.unpaid` pieces (`src/app.js:9735`).
- **Size:** server takes up to 50 pieces (`:12383`). One mug piece adds about 600 characters to the message (the main chat's measure; nobody has opened it on a phone). Mixed orders add only one short header per order.

**Verdict on size:** this is a **medium** job, not large. The records need no change. Work: remove the refusal; the message's order headers (`src/dispatch.js`); the slip's first-order place; the panel's list, day line and result line; the audit sentence. Everything after that is today's.

## The design (one recommendation)
Same panel, same steps, same button. The panel simply does not mind that the orders differ, and says each order where it matters: in the pieces list, the file groups, the day line, the message and the result.

### 1. The list and the bar (extends `c4-after-1`; R3a's `q3a-after` greyed state goes)
- Today: ticks on rows of any order; the bar's count and «ابعتهم مع بعض» (`public/js/admin.js:1323-1345`); R3a (approved as #329) greys the button and says «دلوقتي بس قطع طلب واحد تتبعت مع بعض.» when ticks span orders.
- Proposal: the greyed state and its two sentences (`pq.pick.oneOrder`, `pq.pick.oneOrderWay`) are removed; the bar is as `c4-after-1`. Nothing new on the bar. The same printer or workshop must make all the pieces: stays as today, shown in the panel under «لمين؟» (`pq.pick.whoHelp`), not at the tick.
- Limit: none shown now. Contingent on the real-phone test of 10 pieces (see question 2): if a cap is set, the bar's button is greyed (as R3a did) with one sentence.

| key | English | Arabic | Where |
|---|---|---|---|
| `pq.pick.tooMany.few` NEW (only if a cap is decided; {n} is the cap, 3–10) | Up to {n} pieces go in one message. Untick some to go on. | لحد {n} قطع بتتبعت في رسالة واحدة. شيل علامة كام قطعة عشان تكمّل. | bar, above the buttons, `role="status"` (same place as R3a's sentence) |
| `pq.pick.tooMany.many` NEW (cap 11 and up) | Up to {n} pieces go in one message. Untick some to go on. | لحد {n} قطعة بتتبعت في رسالة واحدة. شيل علامة كام قطعة عشان تكمّل. | same |

### 2. The panel (extends `c4-after-2`, `c4b-1a`)
- Today: title `pq.pick.title.*`; the sub line shows one order «POD-1010 · ٣ من ٣ منتجات» or, for several, the numbers joined (`public/js/admin.js:1411-1412`); the list «القطع المتعلّمة» is flat, each row with its order number (`na-sku`); one file group per piece headed by `pieceSaid` (product, colour, size) (`:1356`, `:1424`).
- Proposal:
  - Title unchanged (it counts pieces, so it is right for several orders).
  - Sub line for 2+ orders: the number of orders, then their numbers.
  - The list: pieces sorted by order; for 2+ orders a thin heading per order (order number, its pieces, and its customer day, the express tag if it is express). One order: exactly as today, no heading.
  - File groups: the heading starts with the order number when there are 2+ orders (two orders can hold the same product).
  - Nothing else in the panel changes: «لمين؟», «الإرسال عبر», one day, one sample tick, one note, «إرسال».

| key | English | Arabic | Where |
|---|---|---|---|
| `pq.pick.orders.two` NEW | 2 orders: {list} | طلبين: {list} | panel's sub line, 2 orders |
| `pq.pick.orders.few` NEW | {n} orders: {list} (3 orders) · {n} orders (4 to 10) | {n} طلبات: {list} (3) · {n} طلبات (٤–١٠) | 3 orders keep the list; 4 to 10 the count only |
| `pq.pick.orders.many` NEW | {n} orders | {n} طلب | 11+ orders, count only |
| `wh.ws.pc.*` (kept) | 1 piece · 2 pieces · {n} pieces | قطعة واحدة · قطعتين · {n} قطع · {n} قطعة | order heading in the list: «POD-1010 · قطعتين» |
| `admin.expressBy` (kept) | ⚡ Express · deliver by {date} | ⚡ سريع · يوصل لحد {date} | order heading, express orders |
| `houses.custDay` (kept) | The customer gets it by {date} | العميل لازم يستلم {date} | order heading, other orders |

`{list}`: the order numbers, ascending, joined with the site's separator (the build sorts the ticked pieces by order number). No other new word: the file group heading is «POD-1012 · تيشيرت · أبيض، M» (order number + today's `pieceSaid`).

### 3. The day (extends `c4b-1b`)
- Today: one line under the day box, the **earliest** customer day of the ticked pieces: «العميل لازم يستلم {date}» (`houses.custDay`); a warning when the agreed day is after it: «المعاد ده بعد ما لازم الطلب يوصل للعميل ({date}).» (`houses.afterCustomer`) (`public/js/admin.js:1436-1437`, `1443`, `1452`).
- Proposal: if every order has the same day, nothing changes (today's two lines). If the days differ, the line says which order is the earliest, and **the earliest is the one that warns**: it is the strictest, so if the agreed day is on or before it, no order is late; if after it, the warning names that order. The warning is a notice, not a block, as today. A late order (its day already past) shows the same warning, as today (the agreed day cannot be earlier than today).

| key | English | Arabic | Where |
|---|---|---|---|
| `pq.pick.custEarliest` NEW | The earliest the customer needs it: {date} (order {order}) | أقرب معاد للعميل: {date} (طلب {order}) | under the day box, only when the orders' days differ |
| `pq.pick.afterOrder` NEW | This day is after order {order} must reach the customer ({date}). | المعاد ده بعد ما لازم طلب {order} يوصل للعميل ({date}). | warning under it (same place as `houses.afterCustomer`) |
| `houses.custDay`, `houses.afterCustomer` (kept) | as today | as today | when the days are the same |

### 4. The WhatsApp message (extends `c4b-2-message`)
- Today (`src/dispatch.js:414-433`): greeting, intro; express line (the one order); the day; «الطلب: POD-1010 · ٣ قطع»; «القطعة ١ من ٣» to «٣ من ٣», each with its details and files; note; sample; expiry; thanks.
- Proposal: for 2+ orders, a total line, then one block per order: its «الطلب» line, its express line if it is express, then its pieces. The pieces are numbered through the whole message («القطعة ٣ من ٥»), so the printer can count them. The day, the note and the sample line stay once. **For one order the message is exactly today's.**

Drawn in Arabic, for 5 pieces of 2 orders:
```
أهلًا {house}، … (today's greeting and intro)
*المجموع:* ٥ قطع من طلبين
*مطلوب جاهز يوم …*
*الطلب:* POD-1010 · ٣ قطع
⚡ طلب سريع: لازم يوصل للعميل لحد …
*القطعة ١ من ٥: …*  (details, files)
*القطعة ٢ من ٥: …*
*القطعة ٣ من ٥: …*
*الطلب:* POD-1012 · قطعتين
*القطعة ٤ من ٥: …*
*القطعة ٥ من ٥: …*
ملاحظة · عينة · (today's expiry and thanks)
```

| key (server, `src/dispatch.js` strings) | English | Arabic |
|---|---|---|
| `ordersTotal` NEW (2+ orders) | *Total:* 5 pieces from 2 orders | *المجموع:* ٥ قطع من طلبين |
| forms | pieces: 2 «قطعتين», 3–10 «{n} قطع», 11+ «{n} قطعة»; orders: 2 «طلبين», 3–10 «{n} طلبات», 11+ «{n} طلب» | (English: "{n} pieces from {m} orders") |
| `orderPieces`, `express`, `pieceOf`, `due`, `note`, `sample` (kept) | as today | as today (the express line moves under its own order's header when there are 2+ orders) |

### 5. The blanks block and the slip (extends `c4b-1b`, `c4c-1-slip`, `c4c-2-sent`)
- Today: asked once for all ticked pieces; the slip table has an «الطلب» column on every line (`wh.col.order`), one total, one line «إيصال تسليم واحد لـ{house}: …» (`wh.sd.oneSlip`).
- Proposal: **no new screen**. Two orders whose blanks leave from the same place are the card 23 case: one slip, one line per blank, each with its own order number. Two orders at two places, or any piece short or free at the printer: the same careful way as for one order today (the pieces go one at a time, with R3a's `pq.pick.alone` line). The server's first-order place default stays; if the other order's blanks are at another place its lines show as short, and the panel already treats that as "go one at a time" (`public/js/admin.js:1372-1374`).
- «لا حاجة على الإيصال» lines (`wh.sd.issuedFor`, `wh.sd.nothingFor`): with 2+ orders each line starts with the order number, because the same product can be in two orders: «POD-1012 · {product}: …». No new key (the number is added before today's sentence).

### 6. The result card and «عند المطابع والورش» (extends `c4b-3-sent`, `c4c-2-sent`)
- Today: bold «اتبعتت {pieces} لـ{house} ✓» (`pq.pick.done`), «على الواتساب · هتبقى جاهزة {date}» (`film.sentWa`), «اتفتح واتساب …» (`houses.sentWhatsApp`), the slip line, three buttons. «عند المطابع والورش»: one row per piece, each with its order number.
- Proposal: add one small line under the bold one, only for 2+ orders: which orders went. «عند المطابع والورش» is **one line per piece, as today**: no grouping, because nothing stores a send as one thing (the pieces share a day and a time) and every row already says its order.

| key | English | Arabic | Where |
|---|---|---|---|
| `pq.pick.doneFrom.two` NEW | From 2 orders: {list} | من طلبين: {list} | result card, small muted, 2 orders |
| `pq.pick.doneFrom.few` NEW | From {n} orders: {list} | من {n} طلبات: {list} | 3–10 |
| `pq.pick.doneFrom.many` NEW | From {n} orders: {list} | من {n} طلب: {list} | 11+ |
| audit sentence (server, `src/app.js:12430`) | 5 pieces of 2 orders (#A, #B) sent to {house} | اتبعت ٥ قطع من طلبين (#A، #B) إلى {house} | the team's activity log |

### 7. Express and late orders in a mixed send
No restriction. An express order shows its tag in its heading and its own express line in the message. Its day is normally the earliest, so it is the one that warns (section 3). An order already late warns the same way. A piece that cannot go (in review, being sent by someone else, already at a printer) is refused as today, naming nothing new: nothing is sent and the server's words show beside the button (`sendManyAway` for a piece already out).

## States to draw
| Screen | States (360 and 1366, Arabic and English; names the approved picture it extends) |
|---|---|
| List and bar | `c4-after-1`: 2 pieces of 2 orders ticked, bar «قطعتين متعلّمين», active button (R3a's greyed frame gone). Contingent: over the cap. |
| Panel top | `c4-after-2`: sub line «طلبين: POD-1010 · POD-1012»; list with an order heading per order; one order alone = unchanged. |
| Files and day | `c4b-1a`: file headings with the order number. `c4b-1b`: days equal (today's line); days differ (earliest line); agreed day after the earliest (warning). |
| Blanks | `c4c-1-slip`: two orders, one place, one slip, order column differs per line. «nothing» lines with order numbers. |
| Message | `c4b-2-message`: 5 pieces, 2 orders, one express; one order unchanged. |
| Result | `c4b-3-sent`, `c4c-2-sent`: the extra «من طلبين» line; «عند المطابع والورش» rows of both orders. |
| Zero and one | 0 ticked: no bar. 1 ticked: single send. Two pieces of two orders: the smallest mixed send (title «ابعت قطعتين…»). |
| Roles | Operations (slip waits for the storekeeper), Management (may hand over: the case card 23 did not draw, so single sends, as today). |
| Keyboard | Nothing new to focus; the greyed state is gone. |

## «استلمناها» for what one trip brought
**It waits for its own picture.** Receiving is on the other side («عند المطابع والورش»), is per piece (each is checked on its own), and is the same question whether the pieces came in one send or several; it is not changed by orders being mixed. Card 4 approved it as a rule only, "its own picture first".

## Questions for Management
1. **"May Operations send pieces of different orders to one printer or workshop in one send (one message with each order named, the pieces counted through it, one agreed day, one slip when the blanks leave from one place)?"** Recommendation: yes. Effort: medium (the code, the message and the panel; no change to the records).
2. **"Until a real phone has opened a message of 10 pieces, shall one send hold at most 10 pieces?"** This reaches the one-order send too. Recommendation: no cap now, the main chat tests 10 on a real phone before release and a cap is added only if the test fails. Effort: small. Ask only if the test fails.

## What does not change
The ticks, the bar's words, the panel's parts and order, the files per piece, the single send, the e-mail refusal for several pieces (still WhatsApp only), the one-order message and slip, the printer's or workshop's account and bill, «عند المطابع والورش», receiving.

## Where two of his decisions pull against each other
Card 21 drew the message with "the order said once", and card 23 kept blanks spread over two places as single sends; several orders make both more likely, so this design says each order once in its own block and leaves the two-places case as single sends: it adds to card 21's message and does not undo it.

## What I checked
`src/app.js:12383-12440` (route), `:12156`, `:12255-12300` (check, record, charges), `:9735`; `src/dispatch.js:414-433`, `:122-140`; `src/warehouse-routes.js:1638-1700`, `:1740-1790`; `src/finance.js:182`, `:502`; `public/js/admin.js:1356-1375`, `:1400-1468`; `public/js/i18n.js:1320, 1754-1756, 2306-2308`; `public/js/i18n-admin-tools.js:108-127`; `src/roles.js:73-76`. Not walked in a browser.

## Changes after the QA verdict
This section wins where an older line differs.
1. **Late order.** Its heading shows its day like any order's. `pq.pick.afterOrder` then shows for every agreed day chosen while that order is already late, and never blocks the send. Card sentence: "A late order always warns; it does not stop the send."
2. **Sub line.** Two orders: «طلبين: {list}»; three: «{n} طلبات: {list}»; from four to ten: the count only, «٤ طلبات» / "4 orders", no colon, no list; 11 and up: «{n} طلب» / "{n} orders". Keys `pq.pick.orders.two/few/many` (rows above).
3. **Screen readers.** The panel's title is an `h2` and «القطع المتعلّمة» an `h3` (`public/js/admin.js:1414-1416`).

| Line | Reads as |
|---|---|
| Each order's heading in the list (2+ orders) | an `h4` under that `h3`; its pieces sit in a `role="group"` with `aria-labelledby` that heading (order number and count) |
| File-group heading (`.q-pick-fh`) | stays a plain line; starts with the order number |
| Day line `pq.pick.custEarliest` and warning `pq.pick.afterOrder` | `role="status"`, announced when they change while focus is on the date box (as R3a's lines in #329) |

4. **Order numbers never break:** in `pq.pick.custEarliest`, `pq.pick.afterOrder` and `pq.pick.doneFrom.*` the number is `<bdi class="na-sku">{order}</bdi>`.
5. **Not always together.** When the blanks of the ticked orders are at two places, or a piece's blank is short, the pieces still go one order at a time as today, with the approved `pq.pick.alone` line, so the yes is not read as "always together".
