Build note: pieces of several orders in one send to one printer or workshop (card S1), Management's yes of 5 Dec

**Management's OK to send:** given on 5 Dec 2026, 19:56 Cairo time. Asked "Several orders build note: send it?" (question 1 of 7), his words: "1 to 7 do all the recommended".

**For the main chat.** This is a dashboard change, not the editor's. It changes the send of several ticked pieces that #286 built (cards 4, 21 and 23, live at `2ad8f8a`) and takes away one part of #329 (R3a, live at `4b58a16`). Files: `src/app.js`, `src/dispatch.js`, `src/i18n.js`, `public/js/admin.js`, `public/js/i18n-admin-tools.js`, `public/css/admin-orders.css`, and the tests named at the end. One point is for the Warehouse chat's file (point 1 under "For the main chat to decide").

**Approved by the owner.** Management got one card, S1, recommended yes (`cards.md`, sheet `index.html`, pages in `sheets/`); it is quoted in full below. His words (5 Dec 2026, 19:02 Cairo time): "A. Yes for all and make the sample photo room". For this card that is **S1: yes** (`owner-answers.md`). He had asked for the picture earlier the same day with "Do them". The card told him: "A yes approves the design only. It goes to the main chat for building only after you also say “send it”."

**Task:** 2026-12-05-several-orders-send · branch `uiux/design-work` · folder `docs/uiux/work/2026-12-05-several-orders-send/`. Order of authority in the folder: this file > `cards.md` > `rulings.md` (later rulings win; "After the build note's check", A to F, is the latest) > `ux-spec.md` (its last section, "Changes after the QA verdict", wins over its body) > `ds-consistency.md` > `ds-check.md` > `notes.md`. The spec's and the notes' file:line numbers are from the morning; the ones here were read again after #329 went in.

**What changes for whom.** Operations (and Management) tick pieces of two or more paid orders in «مستني يتبعت» that the same printer or workshop makes, press «ابعتهم مع بعض», and send them in one panel: one WhatsApp message, one agreed day, one trip, and one hand-over slip when our blanks leave from one place. Today they must untick one order and send each order on its own. The panel, its steps and its button stay; the panel names each order where it matters. One order alone looks and sends exactly as today.

**Pictures.** All in `img/` as `.png` (`cards.md` names them `.webp`): `<name>-ar-360`, `-ar-1366`, `-en-360`, `-en-1366`. Phone only: `s2b-panel-four-orders` and `s5-message`. The pictures are of the real page on a local copy with the new parts put in by the scripts in `mock/`, so read "Changed after the pictures" and "Pictures: what to read with care" before copying a pixel.

**QA verdict.** Pass with fixes, no must-fix; every fix was made and re-confirmed (`qa-verdict.md`, "Re-confirmation after the fixes"). The two small card fixes left there (R1, R2) are in the card he read. This note was checked too (`handoff-check.md`: ready with fixes; all applied, listed at the end).

**Components and tokens.** No new component, colour or token. Parts used: `.na-job-sub`, `.na-list`, `.q-pick-fh`, `.na-sku`, `.na-tag.amber`, `.muted`, `small.muted.send-custday`, `p.notice.warn.small`, `.whm .whs-block`, `.na-card.film-done`. One spacing rule is suggested in step 2.

## The card as he read it

Quoted from `cards.md`. Where it differs from "Changed after the pictures" below, that section wins.

> ## S1. Send ticked pieces of several orders to one printer or workshop in one go?
>
> - **Today:** Operations can tick pieces of two orders in «مستني يتبعت», choose the printer or workshop, the files and a
>   day, and press send; only then a red line says «دلوقتي بس قطع طلب واحد تتبعت مع بعض.» / "Pieces of one order only
>   can be sent together for now." (Once R3a is built, the bar says so at once and the button is greyed.) So two orders
>   for the same printer or workshop mean two panels, two WhatsApp messages and two trips.
> - **After:** the same bar, panel, steps and button; the panel just names each order where it matters:
>   1. **The bar:** with pieces of two orders ticked, «ابعتهم مع بعض» / "Send them together" works as for one order.
>   2. **The panel:** the title stays («ابعت قطعتين لمطبعة أو ورشة واحدة» / "Send 2 pieces to one printer or workshop");
>      the line under it names the orders: «طلبين: POD-1029، POD-1030» / "2 orders: POD-1029 · POD-1030". The ticked
>      pieces are listed in one short list per order, under a heading line with the order number, its number of pieces,
>      and its customer day or its express tag. The file groups start with the order number.
>   3. **The day:** one agreed day for all. When the orders' customer days differ, the line under the day says the
>      earliest one and its order: «أقرب معاد للعميل: … (طلب …)» / "The earliest the customer needs it: … (order …)". If
>      the chosen day is after it: «المعاد ده بعد ما لازم طلب … يوصل للعميل (…).» / "This day is after order … must reach
>      the customer (…)." A late order always warns; it does not stop the send.
>   4. **The message:** one WhatsApp message to the printer or workshop, with a total line («المجموع: ٤ قطع من طلبين» /
>      "Total: 4 pieces from 2 orders"), then each order under its own «الطلب» line (and its own express line), with the
>      pieces counted through the whole message so the printer or workshop can check the count.
>   5. **The result:** today's card, with one small line «من طلبين: POD-1029، POD-1030» / "From 2 orders: POD-1029 ·
>      POD-1030". In «عند المطابع والورش» each piece has its own row, with its own order number, as today.
> - **Why it helps Operations:** one message, one agreed day and one trip to the printer or workshop instead of one per
>   order, and one hand-over slip when our blanks leave from one place.
> - **What stays as today:** each piece is still recorded, charged to the printer's or workshop's account and checked on
>   its own; files per piece; one order alone looks and sends exactly as today (message included); several pieces still
>   go by WhatsApp only; every piece in a send belongs to a paid order.
> - **Your yes also covers:**
>   - No limit is shown on the screen; the server's own limit of 50 pieces stays. The main chat tests a long WhatsApp
>     message on a real phone before it goes live, and comes back to you only if it fails.
>   - One list per order under a heading line. The line under the title names the orders up to three, and gives only
>     the count from four orders («٤ طلبات» / "4 orders").
>   - The day line shows the earliest customer day and which order it belongs to.
>   - A late order always warns; it does not stop the send.
>   - When the blanks of the ticked orders are at two places, or a piece's blank is short, the pieces still go one order
>     at a time, as today.
>   - The greyed button and its two sentences you approved as R3a in #329 go away when this is built (R3a stays until
>     then).
> - **Not covered:** «استلمناها» / "We got it" for everything one trip brought back is not in this picture; it waits for
>   its own.
> - **Changes something you approved?** It adds to cards 4, 21 and 23: the panel, the message, the slip and the result
>   card now name the orders when there are two or more. It removes R3a's greyed state once built. One order stays
>   exactly as approved.
> - **We recommend:** yes. The records already keep each piece on its own, so mixing orders changes only the panel's
>   words, the message and the refusal.
> - **Effort:** medium.
> - **Small print:** the dashed outlines in the message picture only mark the new lines; they are not part of the message.
>   The message picture uses other sample orders (4 pieces) than the panel pictures (2 pieces). Each picture of the
>   day (same day, different days, the warning, the late order) uses its own sample days. The customers are made-up
>   samples.
> - **Pictures:** `s1a-before-ar-360.webp` BEFORE: refused after send · `s1b-after-ar-360.webp` AFTER: two orders ticked,
>   the button works · `s2-panel-ar-360.webp` AFTER: the panel, one list per order · `s2b-panel-four-orders-ar-360.webp`
>   AFTER: four orders, the count only · `s4a-day-same-ar-360.webp` AFTER: the same day for both orders ·
>   `s4b-day-differ-ar-360.webp` AFTER: different days, the earliest named · `s4c-day-warn-ar-360.webp` AFTER: a day
>   after the earliest, the warning · `s5-message-ar-360.webp` AFTER: the WhatsApp message · `s7-sent-ar-360.webp`
>   AFTER: sent, «من طلبين» · `s7b-at-houses-ar-360.webp` AFTER: «عند المطابع والورش», one row per piece.
> - **More pictures:** `s3-files-ar-360.webp` the files, by order · `s6-blanks-ar-360.webp` our blanks, one slip for
>   two orders · `s6b-blanks-nothing-ar-360.webp` nothing needed from our shelf · `s8-express-late-ar-360.webp` an
>   express order with a late one · `s8b-express-late-day-ar-360.webp` the same, with the warning.

## Changed after the pictures (read this first)

The approved pictures are kept as he saw them. Build these two points, not the pixels (rulings A and C; he is told of both in the line that asks for his OK to send).

**(a) In Arabic, the mark next to a number is «،», never « · ».** A « · » before Arabic digits reads as a zero: «POD-1010 · ٣ قطع» looks like «٣٠ قطع». This is the dashboard's own rule (`SEP()` and `listed()`, `public/js/admin.js:9-13`) and the writing guide's. It corrects one mark in the Arabic frames:
- the order headings in `s2-panel`, `s2b-panel-four-orders`, `s8-express-late` show «POD-1029 · قطعة واحدة»; build «POD-1029، قطعة واحدة»;
- the express tag in the same frames shows «⚡ سريع · يوصل لحد …»; build it as the row's pill does (`admin.js:140`, through `listed()`): «⚡ سريع، يوصل لحد …»;
- the "nothing" lines in `s6b-blanks-nothing` show «POD-1029 · تيشيرت كلاسيك: …»; build «POD-1029، تيشيرت كلاسيك: …»;
- the per-order lines of the new several-orders message in `s5-message` show «*الطلب:* POD-1010 · ٣ قطع»; build «*الطلب:* POD-1010، ٣ قطع».

English keeps “ · ” in all four. The message for one order is not touched by this note. The same fault in today's one-order line «*الطلب:* POD-1010 · ٣ قطع» is already with the main chat as issue #345, so this note does not ask for it again.

**(b) The real limit today is 20 pieces in one send, not 50.** The card says "the server's own limit of 50 pieces stays". That is the send route's limit (`src/app.js:12547`). Before the panel opens, the page asks the warehouse about the ticked pieces, and that question refuses more than 20 (`src/warehouse-routes.js:1614`). The page takes the refusal as "can't go together" (`admin.js:1372`), so for anyone with the `wh` right (Operations and Management both, `src/roles.js:78`) 21 ticked pieces open the first piece alone. With several orders, more than 20 ticks is an ordinary case. Nothing new is shown for it; see point 1 under "For the main chat to decide".

---

## What is built today, and what this note changes

Read on `uiux/design-work` at `814d07fd`; its `src/` and `public/` are the same as the live branch `ccr-ca2b0d23-u6zfx5` at `61318fa5`.

| Part | Today | This note |
|---|---|---|
| Ticks and bar in «مستني يتبعت» (#286) | Built: `public/js/admin.js:1319-1350` | Kept |
| R3a of #329: two orders ticked, the bar says «دلوقتي بس قطع طلب واحد تتبعت مع بعض. شيل علامات قطع الطلبات التانية عشان تكمّل.» and «ابعتهم مع بعض» is held | Built today: `admin.js:1344-1349`, CSS `admin-orders.css:546-551`, keys `i18n-admin-tools.js:119-120`, test `test/e2e/prod-329.e2e.js:68-92` | **Removed** (step 1) |
| R2 of #329: the single panel says why it opened alone (`pq.pick.alone`) | Built: `admin.js:1323-1324`, `:1529`, `:2849` | Kept. It now also shows for ticked pieces of several orders that can't go together |
| R3b of #329: several pieces go by WhatsApp, e-mail greyed | Built: `admin.js:1430-1434`, `:1454`, `:1495-1496` | Kept |
| The panel for several pieces (#286) | Built for one order: `admin.js:1407-1471` | Names the orders (steps 2 to 6) |
| The server's refusal of two orders | `src/app.js:12561` throws `sendManyOrders` | **Removed** (section "Server") |
| The WhatsApp message | One order said once: `src/dispatch.js:414-439` | One block per order (step 5) |
| The records (charge, send, trip per piece) | Each piece on its own, with its own order: `src/app.js:12418-12466` | **Not changed** |
| The slip | Already carries several orders, one order per line: `src/warehouse-routes.js:1638-1701`, `:1740-1808`; test `test/wh-send-slip.test.js:136` | Not changed |
| The warehouse's question before the panel | 20 pieces at most: `src/warehouse-routes.js:1608-1614` | Not changed here (point 1) |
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
- «ابعتهم مع بعض» then does what it does today (`admin.js:1516-1545`): one ticked, the single send; several, it asks the warehouse once (`pickSlipMode`, `:1369-1381`) and opens the panel, or the single send of the first ticked piece with the R2 line (the cases are listed in step 6). The first ticked piece there stays the first in the list (the one due first), as today.

**Words:** none new. Kept: `pq.pick.count.*`, `pq.pick.clear`, `pq.pick.send`.

**States:** nothing ticked, no bar · one ticked, the single send · two pieces of one order, as today · two pieces of two orders, the same bar and a working button · a filter that hides «مستني يتبعت», no bar (`:1342-1343`) · while the warehouse is asked, the button is off for that moment (`:1521`), as today · the warehouse does not answer, or more than 20 are ticked: the first piece opens alone with the R2 line (`:1372`), as today.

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
  - **first line:** the order number in `.na-sku`, then `SEP()` and the number of ticked pieces of that order in `.muted`, with the look of `.q-pick-fh` (`admin-orders.css:520`: 14 px, 600). Arabic «POD-1010، ٣ قطع», English “POD-1010 · 3 pieces” (change a);
  - **second line,** the same way for every order (ruling 13): an express order's tag `.na-tag.amber` (13 px, 700) with `admin.expressBy` through `listed()` (with no day, `delivery.express`), as the row's pill at `admin.js:140`; any other order's day with `houses.custDay`; an order with no day, no second line;
  - **where the second line sits:** in the frames it is inside the same `.q-pick-fh` element, on its own line, so the day reads 14 px / 600 in the `.muted` colour (`--ink-3`). Build that look. For screen readers the group's name is the first line only (number and count): point `aria-labelledby` at that part, or make the second line a sibling with the same look;
  - the rows under it are today's rows **without** their own `.na-sku` (the number is in the heading);
  - 10 px between two groups, as between two file groups (`admin-orders.css:519`). One rule does it, for example `.q-pick-order + .q-pick-order { margin-top: 10px; }`.
- The count in a heading is the number of ticked rows of that order, the count the title and the message use. It is not the copies of a piece (the row's own line keeps saying those, as today).
- A late order's heading shows its day like any other; nothing marks it as late there.

**Words**

| Key | English | Arabic | Used |
|---|---|---|---|
| `pq.pick.orders.two` (new, `i18n-admin-tools.js` beside :123-131) | 2 orders: {list} | طلبين: {list} | sub line, 2 orders |
| `pq.pick.orders.few` (new) | {n} orders: {list} | {n} طلبات: {list} | sub line, 3 orders only |
| `q.orders.few`, `q.orders.many` (kept, `i18n.js:1921-1922`) | {n} orders | {n} طلبات / {n} طلب | sub line, 4 to 10 orders · 11 and more: the count only, no colon, no list |
| `wh.ws.pc.*` (kept) | 1 piece · 2 pieces · {n} pieces | قطعة واحدة / قطعتين / {n} قطع / {n} قطعة | the heading's count |
| `admin.expressBy` (kept, `i18n.js:1325`; shown through `listed()`) | ⚡ Express · deliver by {date} | ⚡ سريع، يوصل لحد {date} | the heading of an express order |
| `houses.custDay` (kept, `i18n.js:1759`) | The customer gets it by {date} | العميل لازم يستلم {date} | the heading of any other order |

As built: «طلبين: POD-1029، POD-1030» / “2 orders: POD-1029 · POD-1030”; «٤ طلبات» / “4 orders”; heading «POD-1029، قطعة واحدة» / “POD-1029 · 1 piece”. The spec named a third key `pq.pick.orders.many`; its words are `q.orders.*`'s, so that key is not needed.

**States:** one order, exactly today's panel · two and three orders, the list of numbers · four and more, the count · no printer or workshop set up, today's «ضيف المطابع والورش الأول.» with the grouped list above it (`admin.js:1427-1429`) · a ticked piece sent or gone meanwhile, left out as today; fewer than two left, the panel closes (`:1412-1414`); if that leaves one order, the panel is the one-order panel.

**Accessibility:** each order's heading is an `h4` under the `h3` «القطع المتعلّمة»; its rows sit in a `role="group"` with `aria-labelledby` the heading's first line. Nothing new is a control. The head stays two lines on a phone because of the count-only rule (the head does not scroll, `admin-orders.css:11`).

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
- Take each order's customer day (`deliveryOf`, `admin.js:134`). Orders with no day are left out of this (our rule; reading 7).
- **One order, or every order on the same day:** today's two sentences, unchanged, in today's elements as they are.
- **The days differ:** the line under the date box is `pq.pick.custEarliest` with the earliest day and its order. If two orders share that earliest day, name the lower order number.
- **The agreed day is after that earliest day:** the warning is `pq.pick.afterOrder`, naming the same order and day, in today's element and place. The button stays on.
- **A late order** (its day already passed): the agreed day cannot be before today, so the warning shows for every day chosen and cannot be cleared. It never blocks. No warning before a day is chosen, as today.
- The order number in both sentences is `<bdi class="na-sku">…</bdi>` so it never breaks at its hyphen (ruling 7). Keep «(طلب POD-1030)» / “(order POD-1030)” together on one line so the closing bracket does not drop alone.
- `role="status"` goes on the two new sentences only (spec change 3), so they are read when they change while focus is in the date box. Today's `houses.custDay` and `houses.afterCustomer` lines get nothing new.

**Words**

| Key | English | Arabic |
|---|---|---|
| `pq.pick.custEarliest` (new) | The earliest the customer needs it: {date} (order {order}) | أقرب معاد للعميل: {date} (طلب {order}) |
| `pq.pick.afterOrder` (new) | This day is after order {order} must reach the customer ({date}). | المعاد ده بعد ما لازم طلب {order} يوصل للعميل ({date}). |
| `houses.custDay`, `houses.afterCustomer` (kept, `i18n.js:1759`, `:1761`) | as today | as today |

Kept as today: `houses.due`, `houses.dueNeeded` (no day yet), `houses.duePast` (a past day typed), the empty date box's own «mm/dd/yyyy» (the browser's, ruling 8).

**States:** no day chosen, today's hint and the button off · same day, today's line · different days, the earliest line · a day on or before the earliest, no warning · a day after it, the warning · a late order, the warning for any day · a past day typed, today's refusal line · no order has a day, no line, as today.

### Step 5. The WhatsApp message to the printer or workshop

| Picture | Shows |
|---|---|
| `s5-message` (360) | Four pieces of two orders, one express. The dashed outlines mark the new lines; they are not part of the message |

**Today** (`src/dispatch.js:414-439`): greeting and intro; the express line of the one order; the agreed day; the one order's «الطلب» line; then «القطعة ١ من ٣» to «٣ من ٣», each with its lines and files; the note; the sample line; the links' last day; thanks.

**Build, for two orders or more:**
```
أهلًا {house}،
من فضلك اطبعوا الشغل ده لـ إبداع:

*المجموع:* ٤ قطع من طلبين

*📅 مطلوب تبقى جاهزة يوم: …*

*الطلب:* POD-1010، ٣ قطع
*⚡ طلب سريع: لازم يوصل للعميل لحد …*      (only under an express order)

*القطعة ١ من ٤: …*   (today's lines and files)

*القطعة ٢ من ٤: …*

*القطعة ٣ من ٤: …*

*الطلب:* POD-1029، قطعة واحدة

*القطعة ٤ من ٤: …*

*ملاحظة:* …            (once, as today)
*🧪 عينة الأول: …*      (once, as today)
روابط التحميل شغالة لحد …
شكرًا!
```
- The total line is new and comes before the agreed day. Its count of pieces is the number of «القطعة … من …» blocks in the message, as today's count is (`dispatch.js:416`), not copies.
- Each order has its own «الطلب» line with its own number of pieces, and its own express line right under it when it is express. The express line is no longer at the top.
- In Arabic the per-order line of this several-orders message has «،» after the order number (change a); in English “*Order:* POD-1010 · 3 pieces”.
- The pieces are numbered through the whole message («٤ من ٤»), so the printer or workshop can count them.
- Orders in ascending number; the agreed day, the note, the sample line, the links' day and the thanks stay once.
- **The message for one order is not touched: it stays today's, character for character.**

**Words** (server strings, `src/dispatch.js` `T`, beside `orderPieces` at :122 and :139)

| String | English | Arabic |
|---|---|---|
| `ordersTotal` (new) | \*Total:\* {n} pieces from {m} orders | \*المجموع:\* {pieces} من {orders} |
| the per-order line, several orders (new string; any name) | \*Order:\* {order} · {pieces} | \*الطلب:\* {order}، {pieces} |
| counted forms for both | English always plural in the total (at least 2 and 2); per order “1 piece” / “{n} pieces” | pieces: 1 «قطعة واحدة», 2 «قطعتين», 3 to 10 «{n} قطع», 11 and more «{n} قطعة» · orders: 2 «طلبين», 3 to 10 «{n} طلبات», 11 and more «{n} طلب»; Arabic digits as the lines beside it |
| `express`, `due`, `pieceOf`, `note`, `sample`, `expires`, `thanks`, and `orderPieces` for one order (kept) | as today | as today |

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
- **Nothing on a slip** (today's `nothing` case, card 21): with two orders or more each line starts with the order number in `.na-sku`, then `SEP()`, then today's sentence (`wh.sd.issuedFor` or `wh.sd.nothingFor`): «POD-1029، تيشيرت كلاسيك: …» / “POD-1029 · Classic T-Shirt: …” (change a).
- **Any other case: as today,** the single send of the first ticked piece opens with the approved R2 line (`pq.pick.alone`) and the rest stay ticked. Nothing new is built. The card names two of these cases (blanks at two places, a blank that is short); the full list is today's code, ours to state (`admin.js:1372-1380`):
  1. the sending place is short of a blank (this is also how blanks at two places show up; point 5);
  2. the printer or workshop holds free pieces of ours that would be used first;
  3. the sender may hand the blanks over: Management, or an Operations member covering the storekeeper (the cover tick brings `wh.workshop`, `src/roles.js:60-65`, `:124`) who works at the place the blanks leave from (`src/warehouse-routes.js:1646`);
  4. a mix: some ticked pieces take our blanks and some take none (`every`, `:1376`). With several orders this is the common one;
  5. more than 20 pieces ticked (change b);
  6. the warehouse does not answer.
  In cases 5 and 6 the R2 line's reason («الخامة السادة بتاعة القطع دي مش بتتبعت مع بعض دلوقتي») is not the real one (point 1).
- **The result card,** for two orders or more: one more `<small class="muted">` with the orders that went, each number in `<bdi class="na-sku">`, joined with `SEP()`. As drawn it sits after the «على الواتساب · هتبقى جاهزة …» line and before the «اتفتح واتساب …» line (`ds-check.md` says "directly under the bold line"; the approved picture wins). The numbers always show here, however many orders.
- Everything else on the card is today's: the bold line, the slip's line with «🖨️ اطبع» inside the card after the WhatsApp line (`admin.js:1446`), the three buttons, the ticks of the sent pieces cleared.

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
| `s7b-at-houses` | As it will look after one mixed send: one row per piece under the same printer or workshop, each with its own order number, the same sent time and agreed day |

Nothing to build. Each piece has its own row as today; a send is not stored as one thing, so there is nothing to group.

---

## Server

**Route:** `POST /api/admin/items/send-batch` (`src/app.js:12543-12606`), right `production`. **Its fields do not change:** `{ pieces: [{ itemId, jobId?, formats }], houseId, channel: 'whatsapp', due, note, needsSample, slip? }`. Its answer keeps `whatsappUrl`, `sends`, `pieces`, `house`, `due`, `items`, `slip`, `slipsMore`, `slipAside`, `slipError`.

**Change:**
1. Take out the refusal at `:12561` (`sendManyOrders`). Its sentence in `src/i18n.js:178` is then unused.
2. Put the checked pieces in the one order above (ascending order number, then as sent) before the slip is checked, the files are made and the message is built, so the server does not depend on the order the page sent.
3. `:12571` takes the first piece's order for the message and the activity line. Give `dispatch.whatsappTextMany` each piece's own order (each checked piece already carries it, `sendCheck` at `:12348`) and build the message of step 5. `dispatch.js:420`, `:429` and `:431` use the one order today.
4. The activity line (`:12595`), for two orders or more, names the orders. The sentence is from the spec; it is on no card and in no picture, and Management reads «سجل النشاط» (reading 8): “{n} pieces of {m} orders (#A, #B) sent to {house}” / «اتبعت {pieces} من {orders} (#A، #B) إلى {house}», with the counted forms of step 5. One order: today's line, unchanged. Known and left: today's line says «قطع» for every count, with Latin digits («اتبعت 2 قطع»).
5. The slip's place when the page sends none is the first order's place (`src/warehouse-routes.js:1642`, `:1762`). After change 2 that is the lowest order number's place, in the panel's question and in the send alike.

**Refusals and their words: all today's; none is new.** Nothing is sent when any piece is refused.

| When | Key | English | Arabic |
|---|---|---|---|
| Fewer than two pieces, or the same piece twice | `sendManyFew` | Tick two pieces or more to send them together. | علّم قطعتين أو أكتر عشان تبعتهم مع بعض. |
| A piece is already at a printer or workshop | `sendManyAway` | One of these pieces is already at a printer or workshop: send it again on its own. | قطعة من دول عند مطبعة أو ورشة فعلًا: ابعتها تاني لوحدها. |
| Any way but WhatsApp | `sendManyEmail` | Several pieces go by WhatsApp for now; by e-mail, send them one at a time. | القطع مع بعض بتتبعت على الواتساب دلوقتي؛ على الإيميل ابعتهم واحدة واحدة. |
| No agreed day · a past day | `houseDue` · `houseDuePast` | Choose the day the printer or workshop agreed to have it ready. · The agreed day must be today or later. | اختار اليوم اللي المطبعة أو الورشة اتفقت إن الشغلانة تبقى جاهزة فيه. · المعاد لازم يكون النهارده أو بعده. |
| A piece that is gone (`src/app.js:12321`) | `itemNotFound` | Item not found | المنتج غير موجود |
| An order not paid yet · cancelled | `notPaidYet` · `orderCancelled` | This order isn't paid yet: mark it paid first. · This order was cancelled. | الطلب ده لسه ماتدفعش: علّمه مدفوع الأول. · الطلب ده اتلغى. |
| A piece in review or not approved · its file being replaced | `notApproved` · `fileBeingReplaced` | as today (`src/i18n.js:304`, `:22`) | as today |
| No file ticked for a piece | `houseNoFiles` | Choose at least one file to send | اختار ملف واحد على الأقل عشان تبعته |
| The printer or workshop is gone · has no WhatsApp number · a wrong number | `houseNotFound` · `houseNoWhatsApp` · `houseWhatsApp` | as today (`src/i18n.js:171`, `:175`, `:168`) | as today |
| The slip | the warehouse's own refusals | as today | as today |

Not from this page: `planJob` (`src/app.js:12344`), `planBefore` and `jobMoved` (`src/app.js:12347`) are a planned piece's refusals, and a planned piece has no tick (`admin.js:1326`). The route still answers them to a hand-made request.

Removed: `sendManyOrders` «دلوقتي بس قطع طلب واحد تتبعت مع بعض.» / “Pieces of one order only can be sent together for now.”

**Must not change:**
- All or nothing: every piece is checked first (`sendCheck`, `:12319-12349`), and one refused stops the whole send.
- Each piece is recorded as a single send records it (`sendRecord`, `:12418-12466`): its own charge on the printer's or workshop's account with its own `orderId` and `orderNo` (`:12434-12440`), its own send record (`:12443`), its own trip and history. No "send id" is added. The printer's or workshop's statement and bill go on matching charges, each with its order (`src/finance.js:182`, `:502`).
- Paid orders only, never a cancelled one (`:12330-12331`). Prepayment is the only way to pay; nothing here touches it.
- Several pieces go by WhatsApp only; the single send, its e-mail and its message are not touched.
- This route's limit of 50 pieces (`:12547`) and its 64 KB body. The page's real limit today is 20 (change b).
- A piece already at a printer or workshop is sent again on its own (`:12564`).
- The slip is checked before anything is sent and made with the send (`:12576`, `:12590-12592`).
- A printer or workshop is never called a supplier in any new text, and nothing assumes printing at our place: every piece goes out to a printer or workshop and comes back to us.

---

## What Management's yes also covers

The card's own list is quoted above ("Your yes also covers"). Three notes on it:
- "the server's own limit of 50 pieces stays": true of the send route; the page stops at 20 today (change b).
- "The main chat tests a long WhatsApp message on a real phone before it goes live, and comes back to you only if it fails": point 2 below.
- "When the blanks of the ticked orders are at two places, or a piece's blank is short, the pieces still go one order at a time, as today." These are his words as he read them. What is built is today's real way, which is one piece at a time (reading 1).

## What it does NOT cover (build none of these)

The card's own "Not covered" has one item:
- «استلمناها» / “We got it” once for everything one trip brought back. It waits for its own picture (ruling 3). Receiving stays piece by piece.

The rest is our list of what was not drawn or asked (ours, not his words):
- A limit on the screen, and the sentences `pq.pick.tooMany.*` the spec wrote for one.
- Several pieces by e-mail.
- One send to two printers or workshops, or a way to split the ticks by place.
- One send for blanks at two places, or handed over by Management with the send: single sends as today (rulings 4 and 10).
- Grouping the rows of «عند المطابع والورش» by send.
- A word or mark for "late" on an order's heading.
- Any change to the bar's words, the panel's parts and their order, the files per piece, the sample tick, the note, the single send and its message.
- Stacked full-width buttons on the result card on a phone. The Arabic picture shows today's three buttons side by side; in English at 360 «اقفل» / “Close” is on a second row (ruling 11).
- New refusal words (for example one that names which order is not paid), or a true reason in place of the R2 line for cases 5 and 6.
- Prices in this panel, for any role.

---

## States, all in one table

| Screen | Empty | Loading | Error | Success | No right | Biggest case |
|---|---|---|---|---|---|---|
| Bar | Nothing ticked: no bar | Button off while the warehouse is asked | The warehouse does not answer: first piece opens alone with the R2 line | The panel opens | No ticks, no bar | 20 ticked: the panel opens. 21 and more: the count «٢١ متعلّمين», then the first piece opens alone with the R2 line |
| Panel head and list | Fewer than two pieces left: the panel closes | «بنجيب المقارنة…» under «لمين؟» | No printer or workshop set up: «ضيف المطابع والورش الأول.» | One group per order | Not reachable | 20 pieces of 11 orders: «١١ طلب», a long scroll, the head two lines |
| Files | A piece with no file ticked: button off | none | `houseNoFiles` beside the button | Today's chips | as above | One group per piece, each with its order number |
| Day | No day: today's hint, button off | none | A past day: today's line | Line and, if late, the warning | as above | Many orders, many days: one line, the earliest |
| Blanks | Nothing from our shelf: one line per piece | Today's block loading | Slip refused: nothing sent, words beside the button | One slip, or the "nothing" lines | No warehouse right: no block, as today | One row per blank, each with its order |
| Result | none | «جارٍ الإرسال…» | A piece refused or no connection: words beside the button, everything kept | The card with «من … طلبات: …» | as above | The list of numbers wraps to two or three lines |

Not all of these have a frame; the ones with none are today's behaviour, unchanged.

## Pictures: what to read with care

- **The Arabic mark (change a):** `s2-panel`, `s2b-panel-four-orders`, `s8-express-late` (headings and express tag), `s6b-blanks-nothing` (the lines) and `s5-message` (the per-order lines) show « · » where «،» is built.
- `s7-sent`: the result card was put in by the script (`mock/s-more.js:13-20`), not by a send. So: the grey line «اختار اليوم اللي المطبعة أو الورشة اتفقت…» above it does not show after a real send; and the blanks block is drawn in its before-send place above the note, while after a real send with a slip it is inside the card, after the WhatsApp line and before the buttons (`admin.js:1446`, `:1460`).
- `s6b-blanks-nothing`: the button reads «إرسال مع إيصال الخامة السادة (قطعتين)» from the frame's making; when nothing goes on a slip it reads «إرسال», as today. In the English frame the product names are in Arabic; the real line uses the product's English name.
- `s7b-at-houses`: no mixed send was made (the server refuses one today). Two records were written into the local data under one workshop, which is not the printer of `s7`. At 360 the workshop's name is above the fold.
- `s4c-day-warn`, `s8b-express-late-day`: the slip's tick is off only so the day, its line and the warning fit one phone frame (ruling 14).
- `s5-message`: a sample of four pieces (other sample orders than the panel frames); the dashed outlines and the box under the phone are ours. It puts a DTG piece in a message to a DTF printer, and `s2` a T-shirt and a mug to one: samples only.
- **English days:** the script wrote the long day (“Thursday 10 December”) in the order headings and express tag (`s2`, `s2b`, `s8`), in the new day line and warning, and in `s7`'s «على الواتساب · هتبقى جاهزة …» line. The real panel says the short day (“Thu 10 Dec”, `admin.js:1444`, `:3104`); see point 6. In Arabic both read the same.
- Each picture of the day uses its own sample days. The customers are the local copy's made-up samples. The name beside the account reads as the role in every frame.

## Our readings and forced choices (ours, not his words)

1. **"One order at a time, as today."** Today's way, and what is built, is the single send of the first ticked piece with the R2 line, the rest staying ticked: one piece at a time (rulings 4, 10 and D). Example: A1 and A2 of order A and B1 of order B are ticked; the three can't share a slip but A's two could. The first piece opens alone, three times. Unticking the other order still sends one order's pieces together, as today; the R2 line does not say so.
2. Two orders sharing the earliest day: the day line names the lower order number.
3. The heading's count is the ticked rows of that order, not the copies; it is the count the title («ابعت ٥ قطع…») and the message already use. A piece of many copies reads «قطعة واحدة» in the heading over a row that says «٢٣ قطعة».
4. In Arabic «،» next to a number, in the headings, the express tag, the "nothing" lines and the several-orders message's per-order lines (ruling A). It corrects one mark in the frames.
5. The count-only sub line uses `q.orders.*`; the spec's `pq.pick.orders.many` is dropped (same words).
6. The result line always lists the numbers, even for many orders (`ds-check.md`: it wraps, fine).
7. An order with no customer day is left out of the day line and the warning, and its heading has no second line.
8. The activity-log sentence for several orders is the spec's, not shown to him.
9. The list of fallback cases in step 6 and the list under "does NOT cover" beyond the card's one item are ours.

---

## Test list

**Server** (`test/send-batch-286.test.js`: its header at `:5` says "one order only"; the message test is at `:80`; the two-orders case at `:107-108`, inside the test at `:97-115`, turns from a refusal into a send):
1. Two pieces of two paid orders to one printer or workshop: sent; each piece has its own charge with its own order number, its own send record and trip; both are «عند المطابع والورش» with the same time and day.
2. The message for two orders: the total line, one «الطلب» line per order in ascending number, the express line under its own order only, the pieces numbered through, the day, note and sample once. Arabic (with «،» in the per-order lines) and English.
3. The message for one order is the same text as before this change.
4. Counted forms in the total line: 2 pieces from 2 orders; 5 from 3; 12 from 11.
5. One piece refused (an unpaid order, a cancelled one, a piece in review, one already at a printer or workshop): nothing is sent for either order, and every piece is still «مستني يتبعت».
6. E-mail is still refused; one piece is still refused; no day is still refused.
7. The pieces sent in descending order number: the message and the slip come out ascending. Three orders, 999 before 1000.
8. One slip for two orders from one place: one row per blank with its order; the activity line names both orders.

**Browser** (the panel's own tests are in `test/e2e/send-batch-286.e2e.js`, at `:89`, `:155`, `:197`, `:216`; tests 10 to 15 belong beside them. `test/e2e/prod-329.e2e.js:68-92` holds R3a today and must change. Arabic and English, 360 and 1366):
9. Tick pieces of two orders: no line `#pick-why`, the button is not held, the panel opens.
10. The panel: the sub line with the count and the numbers ascending; one group per order with its heading; no order number on the rows; file groups starting with the number.
11. Four orders: the sub line is the count only. Three: the list, ascending.
12. One order: the panel is the same as before (sub line «… من … منتجات», flat list with the number on each row, no headings).
13. Days: the same day (today's line); different days (the earliest and its order); two orders sharing the earliest day (the lower number is named); a day after it (the warning names that order, «إرسال» still works); a late order (the warning for any day); an order with no customer day (left out).
14. Send: the result card with «من طلبين: …»; both pieces' ticks cleared; «عند المطابع والورش» shows a row for each.
15. Blanks: one slip for two orders; nothing from our shelf (lines with the numbers); a mix (one piece takes our blank, one takes none) and a short shelf each open the first piece alone with the R2 line, the rest ticked.
16. R2 and R3b of #329 still pass (the single panel's line; e-mail greyed, WhatsApp chosen).
17. Keyboard and screen reader: the order headings are read as headings; the day line and the warning are announced; nothing sideways at 360; order numbers never break.
18. Roles: Operations sends and sees no prices; Finance and Warehouse see no ticks.
19. An Arabic heading with three pieces or more of one order: «POD-1010، ٣ قطع», never « · ٣».
20. A ticked piece of many copies: the heading says «قطعة واحدة», its row says its copies.
21. 21 ticked pieces: what the page does (today: the first piece alone with the R2 line), and after point 1 is settled, what it does then.

**The biggest case:** 20 pieces of 11 orders in one send, with long Arabic and English product names, one order of 8 different items among them, one express order and one late order, blanks for all from one place. Look at: the head (two lines), the length of the scroll, the slip's table at 360, the result line wrapping, the activity line, and the message opened on a real phone (point 2). Then 21 ticked (point 1), and 51 if the limit is raised (point 3).

---

## For the main chat to decide (technical only)

1. **The limit of 20, for the main chat and the Warehouse chat.** `sendJobs` (`src/warehouse-routes.js:1608-1614`, the Warehouse chat's file) refuses more than 20 pieces, so the panel never opens for 21. Either it is raised to the send route's 50 there, or 20 is the real limit. In both cases, and when the warehouse does not answer, the R2 line gives a reason that is not the real one. No new sentence may be shown for it without a picture; tell us which way you go and we draw it if one is needed.
2. **A long message on a real phone.** The card says it is tested before this goes live. One mug piece adds about 600 characters; ten pieces make a link of about 35 KB (your own measure on #286); twenty, by the same measure, about 70 KB. It needs a person to open the link on a phone; say on the issue who does it and what was seen. If it fails, stop and tell us: a limit on the screen needs its picture first.
3. **More than 50 pieces.** `src/app.js:12547` cuts the list at 50 without a word, the page then clears every tick (`admin.js:1570`) and the card says how many went (`r.pieces`). Today only someone without the `wh` right can reach it; it matters if point 1 raises the limit. We recommend, with no new word: clear only the ticks of the pieces the server answered (`r.items`), so the rest stay ticked and the bar still counts them.
4. **Where the sorting lives.** We recommend both: the page sorts its panel copy, the server sorts what it is sent. The single-send fallback keeps the list's order (the piece due first).
5. **Orders reserved at two places** (possible only when the production place changed between their payment days, `src/wh-places.js:212`). The panel's question measures every piece against the first order's place (`src/warehouse-routes.js:1642-1645`). If that shelf is short, the page already falls back to single sends. If that shelf happens to hold enough for both, one slip is made from it while the other order's blanks are reserved elsewhere. We recommend treating orders with different places as "can't share a slip" (single sends). That file is the Warehouse chat's; if it needs a flag in the answer, it is their wiring.
6. **The day's form in English.** Today's lines use the panel's short day (`admin.js:3104`); the frames' headings, tag and new day lines show the long one. We recommend one form for every day in the panel, today's short one. Arabic is the same either way.
7. **Announcing the day line and the warning.** The panel is drawn again whole on every change (`admin.js:1509`), so a `role="status"` line drawn with its text may not be read by every screen reader. How you make it reliable is yours.
8. **Refusals that say "this order" or "this job".** In a mixed send they do not say which. Build them as today; naming the order would be new words (picture first).
9. **Clean-up.** `sendManyOrders` in `src/i18n.js:178`, the two `pq.pick.oneOrder*` keys and the R3a CSS are unused after this. So are `.btn[aria-disabled="true"]` (`admin-orders.css:544-545`) and the `aria-disabled` test at `admin.js:1518`: no other button in the dashboard uses them today; keep or remove.
10. **Markup of sentences with a chip.** The three new sentences carry an order number as a chip; `tIsolated` (`admin.js:69`) shows one way to put HTML into a translated sentence safely.

**Needs Management again:** nothing now. Only if the real-phone test fails (a limit), if point 1 needs a sentence on the screen, or if any item under "What it does NOT cover" is wanted.

## Where this is posted (only after Management says "send it")

It did not come from a `[DESIGN]` issue of its own. `brief.md` gives its source as card 4, issue **#286** ("[DESIGN] Dashboard: tick several pieces in «مستني يتبعت» and open one send panel for them (owner's yes, 4 Dec; WAIT for the second picture before building)", still open), whose build file kept pieces of several orders out "until its own picture". Cards 21 and 23 went to the main chat as follow-up comments on #286, and our last comment there (5 Dec) says this rule "is still owed as its own picture".

- **Recommended:** a follow-up comment on #286, headed: **Follow-up to #286: pieces of several orders in one send, approved (owner's yes, 5 Dec)**. The line "Management's OK to send" at the top is filled in with his words and their time before posting.
- **If a new issue is preferred:** **[DESIGN] Dashboard: send ticked pieces of several orders to one printer or workshop in one go (owner's yes, 5 Dec)**, with a one-line pointer on #286.
- #329 is closed ("Live at `4b58a16`"). Its R3a part is undone by this build; a one-line note there is enough.

Nothing is posted, pushed or sent until he says so.

## Wording rules this file keeps

Makers are «المطبعة / الورشة» (plural «المطابع والورش») / “printer or workshop”, never suppliers; «مورد» is only for sellers of blanks, production supplies and packaging. A blank is «خامة سادة», never a plain «خامات». Nothing is printed at our place. Every piece in a send belongs to a paid order; prepayment only. Arabic quotes «…», English “…”; in Arabic «،» next to a number. Role names, not people's names.

## Checked before writing

Code read on `uiux/design-work` at `814d07fd` on 5 Dec 2026, after #329 (`bf83e8d6`) and the later fixes; `git diff` between it and the live branch at `61318fa5` is empty for `src/` and `public/`. Every file:line above was opened today. Read, not run: no local server was started for this file, and the mixed send itself cannot be run until the refusal is removed. Not read: how `whHouse.applySlip` releases a reservation held at another place (point 5). No library fact is used. No secret, sign-in name, link or customer's data is in this file.

## Changes after the check (`handoff-check.md`, rulings A to F)

1. Arabic «،» next to a number in the headings, the express tag, the "nothing" lines and the several-orders message's per-order lines; the frames that show the old mark are named (check 1, ruling A).
2. The real limit is 20, not 50: a "today" fact, the states table, the biggest case, the "21 ticked" case and point 1 for the main chat and the Warehouse chat (check 2, ruling C).
3. The card's "one order at a time, as today" is quoted as he read it; our reading has the example; all six fallback cases are listed (check 3, ruling D).
4. Labelled as ours: the list under "does NOT cover" beyond the card's item, the activity-log sentence, orders with no day (check 4, ruling E).
5. More picture artefacts flagged: `s7`'s blanks block and long day, the English headings' long day, `s7b` "as it will look", `s6b`'s Arabic product names in English, the sample pairings (check 5).
6. The heading's second line (where it sits, its weight, the group's name) and what `role="status"` covers (check 6).
7. The test list: the right lines of `test/send-batch-286.test.js`, `test/e2e/send-batch-286.e2e.js` named, seven cases added (check 7).
8. The refusals table: `itemNotFound` added; the planned-piece refusals said to be out of this page's reach (check 8).
9. The line for Management's OK to send, and card S1 quoted in full; #286's full title (check 9, ruling F).
10. Small: what the total line counts; today's one-order activity line known and left; `dispatch.js:431`; the unused `aria-disabled` test; the English buttons' second row (checks 10 to 13).
11. Check 14 (today's one-order message line) is not in this note, by ruling B; the note only says the one-order message is not touched and that its fault is already with the main chat as #345.
