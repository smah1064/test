Build note: pieces of several orders in one send to one printer or workshop (card S1), Management's yes of 5 Dec

**For the main chat.** This is a dashboard change, not the editor's. It changes the send of several ticked pieces that #286 built (cards 4, 21 and 23, live at `2ad8f8a`) and takes away one part of #329 (R3a, live at `4b58a16`). Files: `src/app.js`, `src/dispatch.js`, `src/i18n.js`, `public/js/admin.js`, `public/js/i18n-admin-tools.js`, `public/css/admin-orders.css`, and the tests named at the end. Nothing is needed in the Warehouse chat's files as far as we read (see point 4 under "For the main chat to decide").

**Approved by the owner.** Management got one card, S1: "Send ticked pieces of several orders to one printer or workshop in one go?", recommended yes (`cards.md`, sheet `index.html`, pages in `sheets/`). His words (5 Dec 2026, 19:02 Cairo time): "A. Yes for all and make the sample photo room". For this card that is **S1: yes** (`owner-answers.md`). He had asked for the picture earlier the same day with "Do them". The card told him: "A yes approves the design only. It goes to the main chat for building only after you also say “send it”."

**Task:** 2026-12-05-several-orders-send · branch `uiux/design-work` · folder `docs/uiux/work/2026-12-05-several-orders-send/`. Order of authority in the folder: this file > `cards.md` > `rulings.md` (later rulings win) > `ux-spec.md` (its last section, "Changes after the QA verdict", wins over its body) > `ds-consistency.md` > `ds-check.md` > `notes.md`. The spec's and the notes' file:line numbers are from the morning; the ones here were read again after #329 went in.

**What changes for whom.** Operations (and Management) tick pieces of two or more paid orders in «مستني يتبعت» that the same printer or workshop makes, press «ابعتهم مع بعض», and send them in one panel: one WhatsApp message, one agreed day, one trip, and one hand-over slip when our blanks leave from one place. Today they must untick one order and send each order on its own. The panel, its steps and its button stay; the panel names each order where it matters. One order alone looks and sends exactly as today.

**Pictures.** All in `img/` as `.png` (`cards.md` names them `.webp`): `<name>-ar-360`, `-ar-1366`, `-en-360`, `-en-1366`. Phone only: `s2b-panel-four-orders` and `s5-message`. The pictures are of the real page on a local copy with the new parts put in by the scripts in `mock/`, so read the notes under "Pictures" before copying a pixel.

**QA verdict.** Pass with fixes, no must-fix; every fix was made and re-confirmed (`qa-verdict.md`, "Re-confirmation after the fixes"). The two small card fixes left there (R1, R2) are in the card he read.

**Components and tokens.** No new component, colour or token. Parts used: `.na-job-sub`, `.na-list`, `.q-pick-fh`, `.na-sku`, `.na-tag.amber`, `.muted`, `small.muted.send-custday`, `p.notice.warn.small`, `.whm .whs-block`, `.na-card.film-done`. One spacing rule is suggested in step 2.

---

## What is built today, and what this note changes

Read on `uiux/design-work` at `814d07fd`; its `src/` and `public/` are the same as the live branch `ccr-ca2b0d23-u6zfx5` at `61318fa5`.

| Part | Today | This note |
|---|---|---|
| Ticks and bar in «مستني يتبعت» (#286) | Built: `public/js/admin.js:1319-1350` | Kept |
| R3a of #329: two orders ticked, the bar says «دلوقتي بس قطع طلب واحد تتبعت مع بعض. شيل علامات قطع الطلبات التانية عشان تكمّل.» and «ابعتهم مع بعض» is held | Built today: `admin.js:1344-1349`, CSS `admin-orders.css:546-551`, keys `i18n-admin-tools.js:119-120`, test `test/e2e/prod-329.e2e.js:68-92` | **Removed** (step 1) |
| R2 of #329: the single panel says why it opened alone (`pq.pick.alone`) | Built: `admin.js:1323-1324`, `:1529`, `:2849` | Kept. It now also covers ticked pieces of several orders whose blanks can't share one slip |
| R3b of #329: several pieces go by WhatsApp, e-mail greyed | Built: `admin.js:1430-1434`, `:1454`, `:1495-1496` | Kept |
| The panel for several pieces (#286) | Built for one order: `admin.js:1407-1471` | Names the orders (steps 2 to 6) |
| The server's refusal of two orders | `src/app.js:12561` throws `sendManyOrders` | **Removed** (section "Server") |
| The WhatsApp message | One order said once: `src/dispatch.js:414-439` | One block per order (step 5) |
| The records (charge, send, trip per piece) | Each piece on its own, with its own order: `src/app.js:12418-12466` | **Not changed** |
| The slip | Already carries several orders, one order per line: `src/warehouse-routes.js:1638-1701`, `:1740-1808`; test `test/wh-send-slip.test.js:136` | Not changed |
| R1 of #329 (the two payment groups) | Built | Not touched |

Two notes in `notes.md` are no longer true and need nothing from you: "No greyed state (R3a) exists in today's code" (it does now), and "the result card needs its grid by class" (it has it: `admin-orders.css:514`, the panel carries `na-panel-pick` from `admin.js:2529`).

**Who sees it**

| Role | Sees |
|---|---|
| Operations «التشغيل» | Everything below. Right `production` (`src/roles.js:78`; the route at `:197`). No prices in this panel, as today (`noPrice`, `admin.js:1390`). The slip waits for the storekeeper |
| Management «الإدارة» | The same. When Management could hand the blanks over itself and blanks go on a slip, the pieces go one at a time as today (`canHand`, `admin.js:1380`): not changed, not drawn (ruling 10) |
| Finance, Warehouse, Catalogue, Marketing | No ticks and no bar (no `production` right): as today |
| A piece of an unpaid or cancelled order | Never in the list: «مستني يتبعت» holds paid pieces only (`src/app.js:9832-9833`, `:9847`, `:9856`); the server refuses it too (`:12330-12331`) |

---

## What to build, in this order

Build the server first (section "Server" below), then steps 1 to 6. Step 7 is a check only.

**One rule for every step: the ticked pieces are put in ascending order number before anything is drawn or sent** (ruling 6). The list in «مستني يتبعت» is in due-day order (`src/app.js:9856`), so the panel sorts its own copy: by order number, and inside an order in the list's order. The sub line, the order headings, the file groups, the slip's rows, the "nothing" lines, the message and the result line all follow that one order. Compare the numbers as numbers (POD-999 comes before POD-1000).

### Step 1. The bar: R3a goes

| Picture | Shows |
|---|---|
| `s1a-before` | The refusal after «إرسال», as it was this morning. Today's real "before" is R3a's held button (`q3a-after` in `../2026-12-05-three-small-pictures/img/`) |
| `s1b-after` | Two pieces of two orders ticked: «قطعتين متعلّمين», «شيل العلامات», «ابعتهم مع بعض» working |

**Today:** `renderPickBar` (`admin.js:1330-1350`) counts the orders of the ticked pieces (`:1345`), adds the class `q-pick-two`, the line `#pick-why` and `aria-disabled` on the button (`:1346-1349`).

**Build:**
- Take out the `two` test, the class, the line and the two attributes. The bar is the one of card 4 again for any ticks: count, «شيل العلامات», «ابعتهم مع بعض».
- Take out the CSS at `admin-orders.css:546-551` (`.q-pick-why`, `.q-pick-two`) and the keys `pq.pick.oneOrder`, `pq.pick.oneOrderWay`.
- Nothing new on the bar. No limit is shown (ruling 2).
- «ابعتهم مع بعض» then does what it does today (`admin.js:1516-1545`): one ticked, the single send; several, it asks the warehouse once (`pickSlipMode`, `:1369-1381`) and opens the panel, or the single send of the first ticked piece with the R2 line. The first ticked piece there stays the first in the list (the one due first), as today.

**Words:** none new. Kept: `pq.pick.count.*`, `pq.pick.clear`, `pq.pick.send`.

**States:** nothing ticked, no bar · one ticked, the single send · two pieces of one order, as today · two pieces of two orders, the same bar and a working button · a filter that hides «مستني يتبعت», no bar (`:1342-1343`) · while the warehouse is asked, the button is off for that moment (`:1521`), as today · the warehouse does not answer, the first piece opens alone with the R2 line (`:1372`), as today.

### Step 2. The panel's head and the list of pieces

| Picture | Shows |
|---|---|
| `s2-panel` | Two orders: the sub line, one list per order under its heading |
| `s2b-panel-four-orders` (360) | Four orders, five pieces: the sub line gives the count only |
| `s8-express-late` | An express order and a late one: the same headings |

**Today:** title `pq.pick.title.*` in an `h2` (`admin.js:1423`). Sub line (`:1417-1419`): one order «POD-1010، ٣ من ٣ منتجات»; several, the bare numbers joined. «القطع المتعلّمة» (`h3`) is one flat `.na-list`, each row ending with its order number in `.na-sku` (`:1421`).

**Build, for two orders or more** (one order: not one character changes):
- **Title:** unchanged. It counts the ticked pieces.
- **Sub line** (`.na-job-sub > span`): two or three orders, the count and the numbers; four or more, the count only. Each number in its own `<bdi>`. The numbers are joined with the dashboard's separator (`SEP()`, `admin.js:11`): «،» in Arabic, “ · ” in English.
- **The list:** one group per order. Each group is a heading and its own `.na-list`:
  - the heading has the look of `.q-pick-fh` (`admin-orders.css:520`: 14 px, 600): the order number in `.na-sku`, then « · » and the number of ticked pieces of that order in `.muted`;
  - under it, on its own line, the same way for every order (ruling 13): an express order's tag `.na-tag.amber` with `admin.expressBy` (with no day, `delivery.express`, as the row's pill does at `admin.js:140`); any other order's day as `.muted` text with `houses.custDay`; an order with no day, no second line;
  - the rows under it are today's rows **without** their own `.na-sku` (the number is in the heading);
  - 10 px between two groups, as between two file groups (`admin-orders.css:519`). One rule does it, for example `.q-pick-order + .q-pick-order { margin-top: 10px; }`.
- The count in a heading is the number of ticked rows of that order, the count the title and the message use. It is not the copies of a piece (the row's own line keeps saying those, as today).
- A late order's heading shows its day like any other; nothing marks it as late there.

**Words**

| Key | English | Arabic | Used |
|---|---|---|---|
| `pq.pick.orders.two` (new, `i18n-admin-tools.js` beside :123-131) | 2 orders: {list} | طلبين: {list} | sub line, 2 orders |
| `pq.pick.orders.few` (new) | {n} orders: {list} | {n} طلبات: {list} | sub line, 3 orders only |
| `q.orders.few`, `q.orders.many` (kept, `i18n.js:1921-1922`) | {n} orders | {n} طلبات · {n} طلب | sub line, 4 to 10 orders · 11 and more: the count only, no colon, no list |
| `wh.ws.pc.*` (kept) | 1 piece · 2 pieces · {n} pieces | قطعة واحدة · قطعتين · {n} قطع · {n} قطعة | the heading's count |
| `admin.expressBy` (kept, `i18n.js:1325`) | ⚡ Express · deliver by {date} | ⚡ سريع · يوصل لحد {date} | the heading of an express order |
| `houses.custDay` (kept, `i18n.js:1759`) | The customer gets it by {date} | العميل لازم يستلم {date} | the heading of any other order |

As drawn: «طلبين: POD-1029، POD-1030» / “2 orders: POD-1029 · POD-1030”; «٤ طلبات» / “4 orders”; heading «POD-1029 · قطعة واحدة» / “POD-1029 · 1 piece”. The spec named a third key `pq.pick.orders.many`; its words are `q.orders.*`'s, so that key is not needed.

**States:** one order, exactly today's panel · two and three orders, the list of numbers · four and more, the count · no printer or workshop set up, today's «ضيف المطابع والورش الأول.» with the grouped list above it (`admin.js:1427-1429`) · a ticked piece sent or gone meanwhile, left out as today; fewer than two left, the panel closes (`:1412-1414`); if that leaves one order, the panel is the one-order panel.

**Accessibility:** each order's heading is an `h4` under the `h3` «القطع المتعلّمة»; its rows sit in a `role="group"` with `aria-labelledby` that heading. Nothing new is a control. The head stays two lines on a phone because of the count-only rule (the head does not scroll, `admin-orders.css:11`).

### Step 3. The files

| Picture | Shows |
|---|---|
| `s3-files` | Each file group's heading starts with its order number |

**Today:** one group per piece, headed by product, colour and size (`pieceSaid`, `admin.js:1363`, `:1435`).

**Build:** for two orders or more, the heading starts with `<span class="na-sku">POD-1029</span>`, a space, then today's text: «POD-1029 تيشيرت كلاسيك، أبيض، S». The groups follow the one order above. It stays a plain line (not a heading for screen readers). Chips, defaults and the "choose at least one file" rule: as today.

**Words:** none new.

### Step 4. The day

| Picture | Shows |
|---|---|
| `s4a-day-same` | Both orders on the same day: today's line |
| `s4b-day-differ` | Different days: the earliest, and whose it is |
| `s4c-day-warn` | A chosen day after the earliest: the warning |
| `s8b-express-late-day` | A late order: the warning for the day chosen |

**Today:** under the date box, the earliest customer day of the ticked pieces with `houses.custDay` (`admin.js:1437`, `:1457`). When the agreed day is after it, `houses.afterCustomer` in `p.notice.warn.small` after the note and before the button (`:1438`, `:1463`). The warning never stops the send.

**Build:**
- Take each order's customer day (`deliveryOf`, `admin.js:134`). Orders with no day are left out of this.
- **One order, or every order on the same day:** today's two sentences, unchanged.
- **The days differ:** the line under the date box is `pq.pick.custEarliest` with the earliest day and its order. If two orders share that earliest day, name the lower order number.
- **The agreed day is after that earliest day:** the warning is `pq.pick.afterOrder`, naming the same order and day, in today's element and place. The button stays on.
- **A late order** (its day already passed): the agreed day cannot be before today, so the warning shows for every day chosen and cannot be cleared. It never blocks. No warning before a day is chosen, as today.
- The order number in both sentences is `<bdi class="na-sku">…</bdi>` so it never breaks at its hyphen (ruling 7). Keep «(طلب POD-1030)» / “(order POD-1030)” together on one line so the closing bracket does not drop alone.
- Both lines get `role="status"` (spec change 3), so they are read when they change while focus is in the date box.

**Words**

| Key | English | Arabic |
|---|---|---|
| `pq.pick.custEarliest` (new) | The earliest the customer needs it: {date} (order {order}) | أقرب معاد للعميل: {date} (طلب {order}) |
| `pq.pick.afterOrder` (new) | This day is after order {order} must reach the customer ({date}). | المعاد ده بعد ما لازم طلب {order} يوصل للعميل ({date}). |
| `houses.custDay`, `houses.afterCustomer` (kept, `i18n.js:1759`, `:1761`) | as today | as today |

Kept as today: `houses.due`, `houses.dueNeeded` (no day yet), `houses.duePast` (a past day typed), the empty date box's own «mm/dd/yyyy» (the browser's, ruling 8).

**States:** no day chosen, today's hint and the button off · same day, today's line · different days, the earliest line · a day on or before the earliest, no warning · a day after it, the warning · a late order, the warning for any day · a past day typed, today's refusal line.

### Step 5. The WhatsApp message to the printer or workshop

| Picture | Shows |
|---|---|
| `s5-message` (360) | Four pieces of two orders, one express. The dashed outlines mark the new lines; they are not part of the message |

**Today** (`src/dispatch.js:414-439`): greeting and intro; the express line of the one order; the agreed day; «*الطلب:* POD-1010 · ٣ قطع»; then «القطعة ١ من ٣» to «٣ من ٣», each with its lines and files; the note; the sample line; the links' last day; thanks.

**Build, for two orders or more:**
```
أهلًا {house}،
من فضلك اطبعوا الشغل ده لـ إبداع:

*المجموع:* ٤ قطع من طلبين

*📅 مطلوب تبقى جاهزة يوم: …*

*الطلب:* POD-1010 · ٣ قطع
*⚡ طلب سريع: لازم يوصل للعميل لحد …*      (only under an express order)

*القطعة ١ من ٤: …*   (today's lines and files)

*القطعة ٢ من ٤: …*

*القطعة ٣ من ٤: …*

*الطلب:* POD-1029 · قطعة واحدة

*القطعة ٤ من ٤: …*

*ملاحظة:* …            (once, as today)
*🧪 عينة الأول: …*      (once, as today)
روابط التحميل شغالة لحد …
شكرًا!
```
- The total line is new and comes before the agreed day.
- Each order has its own «الطلب» line with its own number of pieces, and its own express line right under it when it is express. The express line is no longer at the top.
- The pieces are numbered through the whole message («٤ من ٤»), so the printer or workshop can count them.
- Orders in ascending number; the agreed day, the note, the sample line, the links' day and the thanks stay once.
- **One order: the message is today's, character for character.**

**Words** (server strings, `src/dispatch.js` `T`, beside `orderPieces` at :122 and :139)

| String | English | Arabic |
|---|---|---|
| `ordersTotal` (new) | \*Total:\* {n} pieces from {m} orders | \*المجموع:\* {pieces} من {orders} |
| its counted forms | always plural (at least 2 and 2) | pieces: 2 «قطعتين», 3 to 10 «{n} قطع», 11 and more «{n} قطعة» · orders: 2 «طلبين», 3 to 10 «{n} طلبات», 11 and more «{n} طلب»; Arabic digits as the lines beside it |
| `orderPieces`, `express`, `due`, `pieceOf`, `note`, `sample`, `expires`, `thanks` (kept) | as today | as today |

Examples: «*المجموع:* قطعتين من طلبين», «*المجموع:* ١٢ قطعة من ٣ طلبات» / “*Total:* 12 pieces from 3 orders”.

### Step 6. The blanks block, the slip and the result card

| Picture | Shows |
|---|---|
| `s6-blanks` | Our blanks for two orders from one place: one slip, one row per blank, each with its order |
| `s6b-blanks-nothing` | Nothing goes from our shelf: one line per piece, the order number first |
| `s7-sent` | Sent: today's card with the line «من طلبين: …» |

**Today:** the block is asked once for all the ticked pieces (`pickBlanks`, `admin.js:1396-1406`). The slip table already has the column «الطلب» on every row (`admin-warehouse-send.js:191`, `:301`). The result card (`admin.js:1442-1448`): «اتبعتت قطعتين لـ{house} ✓», «على الواتساب · هتبقى جاهزة {date}», «اتفتح واتساب برسالة لـ {house}: اضغط إرسال هناك.», the slip's line, three buttons.

**Build:**
- **One slip** when every ticked piece has blanks going from one place and the sender does not hand over (today's `slip` case, card 23): no new screen and no new word. Ask the warehouse with the pieces in the one order above, so the slip's rows come back ascending and the question and the send agree.
- **Nothing on a slip** (today's `nothing` case, card 21): with two orders or more each line starts with the order number in `.na-sku`, then « · », then today's sentence (`wh.sd.issuedFor` or `wh.sd.nothingFor`).
- **Any other blanks case** (the place is short, ours free at the printer or workshop, blanks at two places, a sender who hands over): as today, the single send of the first ticked piece opens with the approved R2 line (`pq.pick.alone`) and the rest stay ticked. Nothing new.
- **The result card,** for two orders or more: one more `<small class="muted">` with the orders that went, each number in `<bdi class="na-sku">`, joined with the dashboard's separator. As drawn it sits after the «على الواتساب · هتبقى جاهزة …» line and before the «اتفتح واتساب …» line (`ds-check.md` says "directly under the bold line"; the approved picture wins). The numbers always show here, however many orders.
- Everything else on the card is today's: the bold line, the slip's line with «🖨️ اطبع», the three buttons, the ticks of the sent pieces cleared.

**Words**

| Key | English | Arabic |
|---|---|---|
| `pq.pick.doneFrom.two` (new) | From 2 orders: {list} | من طلبين: {list} |
| `pq.pick.doneFrom.few` (new) | From {n} orders: {list} | من {n} طلبات: {list} |
| `pq.pick.doneFrom.many` (new) | From {n} orders: {list} | من {n} طلب: {list} |
| `pq.pick.done`, `film.sentWa`, `houses.sentWhatsApp`, `film.seeHouses`, `houses.openWhatsApp`, `rd.close`, `wh.sd.*`, `wh.col.order` (kept) | as today | as today |

**States:** sending, the button reads «جارٍ الإرسال…» and is off (today) · sent, the card with the extra line · sent with the slip, the slip's line as today · the slip refused before the send, nothing is sent and the server's words show in red beside the button (today) · the slip refused after the message went out, the send stands and the block shows today's `slipError` line · a piece refused, nothing is sent, the server's words beside the button, ticks, choices and note kept (today) · no connection, the request's own error beside the button and the WhatsApp tab closed again (`admin.js:1572-1574`), as today.

### Step 7. «عند المطابع والورش»: check only

| Picture | Shows |
|---|---|
| `s7b-at-houses` | After one mixed send: one row per piece under the same printer or workshop, each with its own order number, the same sent time and agreed day |

Nothing to build. Each piece has its own row as today; a send is not stored as one thing, so there is nothing to group.

---

## Server

**Route:** `POST /api/admin/items/send-batch` (`src/app.js:12543-12606`), right `production`. **Its fields do not change:** `{ pieces: [{ itemId, jobId?, formats }], houseId, channel: 'whatsapp', due, note, needsSample, slip? }`. Its answer keeps `whatsappUrl`, `sends`, `pieces`, `house`, `due`, `items`, `slip`, `slipsMore`, `slipAside`, `slipError`.

**Change:**
1. Take out the refusal at `:12561` (`sendManyOrders`). Its sentence in `src/i18n.js:178` is then unused.
2. Put the checked pieces in the one order above (ascending order number, then as sent) before the slip is checked, the files are made and the message is built, so the server does not depend on the order the page sent.
3. `:12571` takes the first piece's order for the message and the activity line. Give `dispatch.whatsappTextMany` each piece's own order (each checked piece already carries it, `sendCheck` at `:12348`) and build the message of step 5. `dispatch.js:420` and `:429` use the one order today.
4. The activity line (`:12595`), for two orders or more: “{n} pieces of {m} orders (#A, #B) sent to {house}” / «اتبعت {pieces} من {orders} (#A، #B) إلى {house}», with the counted forms of step 5. One order: today's line, unchanged.
5. The slip's place when the page sends none is the first order's place (`src/warehouse-routes.js:1642`, `:1762`). After change 2 that is the lowest order number's place, in the panel's question and in the send alike.

**Refusals and their words: all today's; none is new.** Nothing is sent when any piece is refused.

| When | Key | English | Arabic |
|---|---|---|---|
| Fewer than two pieces, or the same piece twice | `sendManyFew` | Tick two pieces or more to send them together. | علّم قطعتين أو أكتر عشان تبعتهم مع بعض. |
| A piece is already at a printer or workshop | `sendManyAway` | One of these pieces is already at a printer or workshop: send it again on its own. | قطعة من دول عند مطبعة أو ورشة فعلًا: ابعتها تاني لوحدها. |
| Any way but WhatsApp | `sendManyEmail` | Several pieces go by WhatsApp for now; by e-mail, send them one at a time. | القطع مع بعض بتتبعت على الواتساب دلوقتي؛ على الإيميل ابعتهم واحدة واحدة. |
| No agreed day · a past day | `houseDue` · `houseDuePast` | Choose the day the printer or workshop agreed to have it ready. · The agreed day must be today or later. | اختار اليوم اللي المطبعة أو الورشة اتفقت إن الشغلانة تبقى جاهزة فيه. · المعاد لازم يكون النهارده أو بعده. |
| An order not paid yet · cancelled | `notPaidYet` · `orderCancelled` | This order isn't paid yet: mark it paid first. · This order was cancelled. | الطلب ده لسه ماتدفعش: علّمه مدفوع الأول. · الطلب ده اتلغى. |
| A piece in review or not approved · its file being replaced · moved by someone else | `notApproved` · `fileBeingReplaced` · `jobMoved` | as today (`src/i18n.js:304`, `:22`, `:426`) | as today |
| No file ticked for a piece | `houseNoFiles` | Choose at least one file to send | اختار ملف واحد على الأقل عشان تبعته |
| The printer or workshop is gone · has no WhatsApp number · a wrong number | `houseNotFound` · `houseNoWhatsApp` · `houseWhatsApp` | as today (`src/i18n.js:171`, `:175`, `:168`) | as today |
| The slip | the warehouse's own refusals | as today | as today |

Removed: `sendManyOrders` «دلوقتي بس قطع طلب واحد تتبعت مع بعض.» / “Pieces of one order only can be sent together for now.”

**Must not change:**
- All or nothing: every piece is checked first (`sendCheck`, `:12319-12349`), and one refused stops the whole send.
- Each piece is recorded as a single send records it (`sendRecord`, `:12418-12466`): its own charge on the printer's or workshop's account with its own `orderId` and `orderNo` (`:12434-12440`), its own send record (`:12443`), its own trip and history. No "send id" is added. The printer's or workshop's statement and bill go on matching charges, each with its order (`src/finance.js:182`, `:502`).
- Paid orders only, never a cancelled one (`:12330-12331`). Prepayment is the only way to pay; nothing here touches it.
- Several pieces go by WhatsApp only; the single send, its e-mail and its message are not touched.
- The limit of 50 pieces (`:12547`) and the 64 KB body.
- A piece already at a printer or workshop is sent again on its own (`:12564`).
- The slip is checked before anything is sent and made with the send (`:12576`, `:12590-12592`).
- A printer or workshop is never called a supplier in any new text, and nothing assumes printing at our place: every piece goes out to a printer or workshop and comes back to us.

---

## What Management's yes also covers

From the card, as he read it:
- No limit is shown on the screen; the server's own limit of 50 pieces stays. A long WhatsApp message is tested on a real phone before this goes live, and it comes back to him only if the test fails.
- One list per order under a heading line. The line under the title names the orders up to three and gives only the count from four («٤ طلبات» / “4 orders”).
- The day line shows the earliest customer day and which order it belongs to.
- A late order always warns; it does not stop the send.
- When the blanks of the ticked orders are at two places, or a piece's blank is short, the pieces are not sent together: as today.
- The held button and its two sentences he approved as R3a in #329 go away when this is built.
- It adds to cards 4, 21 and 23 (the panel, the message, the slip and the result card name the orders when there are two or more). One order stays exactly as approved.

## What it does NOT cover (build none of these)

- «استلمناها» / “We got it” once for everything one trip brought back. It waits for its own picture (ruling 3). Receiving stays piece by piece.
- A limit on the screen, and the sentences `pq.pick.tooMany.*` the spec wrote for one. Not drawn, not asked.
- Several pieces by e-mail.
- One send to two printers or workshops, or a way to split the ticks by place.
- One send for blanks at two places, or handed over by Management with the send: single sends as today (rulings 4 and 10).
- Grouping the rows of «عند المطابع والورش» by send.
- A word or mark for "late" on an order's heading.
- Any change to the bar's words, the panel's parts and their order, the files per piece, the sample tick, the note, the single send.
- Stacked full-width buttons on the result card on a phone. The picture shows today's three buttons side by side (ruling 11).
- New refusal words (for example one that names which order is not paid).
- Prices in this panel, for any role.

---

## States, all in one table

| Screen | Empty | Loading | Error | Success | No right | Biggest case |
|---|---|---|---|---|---|---|
| Bar | Nothing ticked: no bar | Button off while the warehouse is asked | The warehouse does not answer: first piece opens alone with the R2 line | The panel opens | No ticks, no bar | 50 and more ticked: the count «{n} متعلّمين», two rows on a phone |
| Panel head and list | Fewer than two pieces left: the panel closes | «بنجيب المقارنة…» under «لمين؟» | No printer or workshop set up: «ضيف المطابع والورش الأول.» | One group per order | Not reachable | 50 pieces of 11 orders: «١١ طلب», a long scroll, the head two lines |
| Files | A piece with no file ticked: button off | none | `houseNoFiles` beside the button | Today's chips | as above | One group per piece, each with its order number |
| Day | No day: today's hint, button off | none | A past day: today's line | Line and, if late, the warning | as above | Many orders, many days: one line, the earliest |
| Blanks | Nothing from our shelf: one line per piece | Today's block loading | Slip refused: nothing sent, words beside the button | One slip, or the "nothing" lines | No warehouse right: no block, as today | One row per blank, each with its order |
| Result | none | «جارٍ الإرسال…» | A piece refused or no connection: words beside the button, everything kept | The card with «من … طلبات: …» | as above | The list of numbers wraps to two or three lines |

Not all of these have a frame; the ones with none are today's behaviour, unchanged.

## Pictures: what to read with care

- `s7-sent`: the grey line «اختار اليوم اللي المطبعة أو الورشة اتفقت…» above the card is from how the frame was made (the card was put into a panel with no day). After a real send the day is set and that line does not show.
- `s6b-blanks-nothing`: the button reads «إرسال مع إيصال الخامة السادة (قطعتين)» from the frame's making. When nothing goes on a slip the button reads «إرسال», as today.
- `s4c-day-warn`, `s8b-express-late-day`: the slip's tick is off only so the day, its line and the warning fit one phone frame (ruling 14).
- `s5-message`: sample of four pieces (other sample orders than the panel frames); the dashed outlines and the box under the phone are ours.
- Each picture of the day uses its own sample days. The customers are the local copy's made-up samples. The name beside the account reads as the role in every frame.
- English frames: the new day lines show the long day (“Monday 7 December”) and today's own line the short one (“Thu 10 Dec”); see point 5 below. In Arabic both read the same.

## Our readings and forced choices (ours, not his words)

1. The card says the pieces "still go one order at a time, as today" when the blanks are at two places or short. Today's way is the single send of the first ticked piece with the R2 line, the rest staying ticked. That is what this file builds (rulings 4 and 10), not a new split by order.
2. Two orders sharing the earliest day: the day line names the lower order number.
3. The heading's count is the ticked rows of that order, not the copies; it is the count the title («ابعت ٥ قطع…») and the message («الطلب: … · ٣ قطع») already use.
4. « · » after the order number in the heading and in the "nothing" lines, in both languages, as drawn and as the message's «الطلب: POD-1010 · ٣ قطع» reads today.
5. The count-only sub line uses `q.orders.*`; the spec's `pq.pick.orders.many` is dropped (same words).
6. The result line always lists the numbers, even for many orders (`ds-check.md`: it wraps, fine).

---

## Test list

**Server** (`test/send-batch-286.test.js`; the two-orders case at `:97-106` turns from a refusal into a send):
1. Two pieces of two paid orders to one printer or workshop: sent; each piece has its own charge with its own order number, its own send record and trip; both are «عند المطابع والورش» with the same time and day.
2. The message for two orders: the total line, one «الطلب» line per order in ascending number, the express line under its own order only, the pieces numbered through, the day, note and sample once. Arabic and English.
3. The message for one order is the same text as before this change.
4. Counted forms in the total line: 2 pieces from 2 orders; 5 from 3; 12 from 11.
5. One piece refused (an unpaid order, a cancelled one, a piece in review, one already at a printer or workshop): nothing is sent for either order, and every piece is still «مستني يتبعت».
6. E-mail is still refused; one piece is still refused; no day is still refused.
7. The pieces sent in descending order number: the message and the slip come out ascending.
8. One slip for two orders from one place: one row per blank with its order; the activity line names both orders.

**Browser** (`test/e2e/prod-329.e2e.js:68-92` holds R3a today and must change; Arabic and English, 360 and 1366):
9. Tick pieces of two orders: no line `#pick-why`, the button is not held, the panel opens.
10. The panel: the sub line with the count and the numbers ascending; one group per order with its heading; no order number on the rows; file groups starting with the number.
11. Four orders: the sub line is the count only. Three: the list.
12. One order: the panel is the same as before (sub line «… من … منتجات», flat list with the number on each row, no headings).
13. Days: the same day (today's line); different days (the earliest and its order); a day after it (the warning names that order, «إرسال» still works); a late order (the warning for any day).
14. Send: the result card with «من طلبين: …»; both pieces' ticks cleared; «عند المطابع والورش» shows a row for each.
15. Blanks: one slip for two orders; nothing from our shelf (lines with the numbers); a case that can't share a slip opens the first piece alone with the R2 line, the rest ticked.
16. R2 and R3b of #329 still pass (the single panel's line; e-mail greyed, WhatsApp chosen).
17. Keyboard and screen reader: the order headings are read as headings; the day line and the warning are announced; nothing sideways at 360; order numbers never break.
18. Roles: Operations sends and sees no prices; Finance and Warehouse see no ticks.

**The biggest case:** 50 pieces of 11 orders in one send, with long Arabic and English product names, one order of 8 different items among them, one express order and one late order, blanks for all from one place. Look at: the head (two lines), the length of the scroll, the slip's table at 360, the result line wrapping, the activity line, and the message opened on a real phone (point 1 below). Then 51 ticked (point 2 below).

---

## For the main chat to decide (technical only)

1. **A long message on a real phone.** The card says it is tested before this goes live. One mug piece adds about 600 characters; ten pieces make a link of about 35 KB (your own measure on #286). It needs a person to open the link on a phone; say on the issue who does it and what was seen. If it fails, stop and tell us: a limit on the screen needs its picture first.
2. **More than 50 pieces.** `src/app.js:12547` cuts the list at 50 without a word, the page then clears every tick (`admin.js:1570`) and the card says how many went (`r.pieces`). With several orders 51 ticked pieces can happen, and the cut could fall in the middle of an order. No sentence was drawn for it. We recommend, with no new word: clear only the ticks of the pieces the server answered (`r.items`), so the rest stay ticked and the bar still counts them.
3. **Where the sorting lives.** We recommend both: the page sorts its panel copy, the server sorts what it is sent. The single-send fallback keeps the list's order (the piece due first).
4. **Orders reserved at two places** (possible only when the production place changed between their payment days, `src/wh-places.js:212`). The panel's question measures every piece against the first order's place (`src/warehouse-routes.js:1642-1645`). If that shelf is short, the page already falls back to single sends. If that shelf happens to hold enough for both, one slip is made from it while the other order's blanks are reserved elsewhere. We recommend treating orders with different places as "can't share a slip" (single sends). That file is the Warehouse chat's; if it needs a flag in the answer, it is their wiring.
5. **The day's form in English.** Today's line uses the panel's short day (`admin.js:3104`); the frames' new lines use the long one. We recommend one form for every day in the panel, today's short one. Arabic is the same either way.
6. **Announcing the day line and the warning.** The panel is drawn again whole on every change (`admin.js:1509`), so a `role="status"` line drawn with its text may not be read by every screen reader. How you make it reliable is yours.
7. **Refusals that say "this order" or "this job".** In a mixed send they do not say which. Build them as today; naming the order would be new words (picture first).
8. **Clean-up.** `sendManyOrders` in `src/i18n.js:178`, the two `pq.pick.oneOrder*` keys and the R3a CSS are unused after this. `.btn[aria-disabled="true"]` (`admin-orders.css:544-545`) has no other user in the dashboard today; keep or remove.
9. **Markup of sentences with a chip.** The three new sentences carry an order number as a chip; `tIsolated` (`admin.js:69`) shows one way to put HTML into a translated sentence safely.

**Needs Management again:** nothing now. Only if the real-phone test fails (a limit), or if any item under "What it does NOT cover" is wanted.

## Where this is posted (only after Management says "send it")

It did not come from a `[DESIGN]` issue of its own. `brief.md` gives its source as card 4, issue **#286** ("[DESIGN] Dashboard: tick several pieces in «مستني يتبعت» and open one send panel for them", still open), whose build file kept pieces of several orders out "until its own picture". Cards 21 and 23 went to the main chat as follow-up comments on #286, and our last comment there (5 Dec) says this rule "is still owed as its own picture".

- **Recommended:** a follow-up comment on #286, headed: **Follow-up to #286: pieces of several orders in one send, approved (owner's yes, 5 Dec)**.
- **If a new issue is preferred:** **[DESIGN] Dashboard: send ticked pieces of several orders to one printer or workshop in one go (owner's yes, 5 Dec)**, with a one-line pointer on #286.
- #329 is closed ("Live at `4b58a16`"). Its R3a part is undone by this build; a one-line note there is enough.

Nothing is posted, pushed or sent until he says so.

## Wording rules this file keeps

Makers are «المطبعة / الورشة» (plural «المطابع والورش») / “printer or workshop”, never suppliers; «مورد» is only for sellers of blanks, production supplies and packaging. A blank is «خامة سادة», never a plain «خامات». Nothing is printed at our place. Every piece in a send belongs to a paid order; prepayment only. Arabic quotes «…», English “…”. Role names, not people's names.

## Checked before writing

Code read on `uiux/design-work` at `814d07fd` on 5 Dec 2026, after #329 (`bf83e8d6`) and the later fixes; `git diff` between it and the live branch at `61318fa5` is empty for `src/` and `public/`. Every file:line above was opened today. Read, not run: no local server was started for this file, and the mixed send itself cannot be run until the refusal is removed. Not read: how `whHouse.applySlip` releases a reservation held at another place (point 4). No library fact is used. No secret, sign-in name, link or customer's data is in this file.
