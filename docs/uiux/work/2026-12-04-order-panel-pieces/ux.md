# The order panel says where each piece is: UX spec

Task `2026-12-04-order-panel-pieces` · UX designer, UI/UX account · 4 Dec 2026 · step 2 of the usual order.
Source: site study finding F4 (`docs/uiux/work/2026-12-04-site-study/ux-admin.md:250`), picture
`docs/uiux/work/2026-12-04-site-study/shots-admin/16-order-panel-8-items-360-ar.webp`; the owner's yes to start
(4 Dec, question 13, `docs/uiux/work/2026-12-04-owner-questions/owner-decisions.md:21`).

**Every new wording in this file is a draft for the owner.** Nothing here changes the site; the design-system
specialist and the UI designer follow.

How it was checked: read in the code on branch `uiux/design-work` (file:line throughout, list in §9), against the
study's data (order POD-1010, 8 pieces at mixed stages) and its picture. The site was not run again for this
spec and nothing was walked with Playwright: every state below is taken from the code and the stored data.
Context7 was not needed (no library or browser feature is involved) and its connector did not connect in this
session.

---

## 1. Users and goal

- **Operations and Management, on a phone (360 px), Arabic first.** They open an order from «كل الطلبات», «الإنتاج»,
  «اليوم» or the search box, usually with a customer on the phone or WhatsApp, or while walking the shelves. They
  know the five groups of «الإنتاج» and the printers and workshops by name.
- **Finance, on a computer (1366 px).** Opens an order to answer a customer about money or a delay. Sees, never
  acts on production (`src/roles.js:73`: `orders.view`, no `production`, no `orders.work`).
- **The goal:** without leaving the order, read for each piece: waiting for payment / waiting to be sent / at which
  printer or workshop and since when / back and waiting for our check / checked fine or a problem / on the
  order's shelf / shipped. Today each piece says only «في الانتظار» or «بيتعمل», and a piece that is back at our
  place still reads «بيتعمل».
- **Not the goal:** doing the production steps here. They stay where they are («الإنتاج», the job card,
  «عند المطابع والورش»). The panel's piece rows are for reading.

---

## 2. The real states of a piece today (from the code)

### 2.1 What is stored

| What | Values | Where |
|---|---|---|
| The piece's step (`item.status`) | `queued`, `printing`, `printed`, `shipped` | `src/app.js:136` |
| Before making (`item.status`) | `review`, `awaiting_approval`, `changes_requested` | `src/app.js:138` |
| Its trip to a printer or workshop (`item.house`) | `state`: `away` or `back`; while away `step`: `sent`, `received`, `working`, `ready`; `houseName`, `at` (sent), `due` (agreed day), `backAt`, `needsSample`, `samples`, `sample` | `src/app.js:6470`, `6480`, `12100-12104` |
| A problem at the check (`item.redo`) | `reason`, `houseName`, `at`, `pays` (`house` or `us`); the piece goes back to `queued`; `redo` is cleared only when the piece is checked fine | `src/app.js:10112-10125` |
| A work plan (`item.plan`) | parts × steps = jobs; each job has its own trip (`job.house`), `done`, `trips`, `redos`; `plan.done` when every job is checked | `src/plans.js:99-107`, `src/app.js:667-683`, `6622-6650` |
| The order's payment | `awaiting`, `checking`, `partial`, `paid`, `expired`; an unpaid order's pieces are not made | `src/app.js:4875`, `10064` |
| The order's shelf (`order.shelf`) | a number, taken when the first piece of an order of 2 or more is checked fine; `shelfWanted` when every shelf is full | `src/app.js:6418-6428` |
| Shipping | `order.shipment.shippedAt`, `deliveredAt`; every piece becomes `shipped` | `src/app.js:355-363`, `public/js/admin.js:3083` |
| The order cancelled | `order.cancelled`; a job still out stays to be followed (#120) | `src/app.js:6694` |
| A piece made again after delivery (`item.again`) | `making`, `ready`, `shipped`, `delivered` | `src/app.js:500-505` |

The order panel already receives all of this for every piece: `/api/admin/orders` sends each item through
`adminItem` (`src/app.js:9671-9677`, `686-721`), which carries `status`, `kind`, `history`, `house`, `plan`,
`redo`, `sends`, `shelf`, `done`, `again`. The panel simply does not show it.

### 2.2 What the panel shows today

One tag per piece, from `pill(i.status)` (`public/js/admin.js:761`, used at `2820`), with the words of
`public/js/i18n.js:1986-1989` and `public/js/i18n-review.js:6-8`:

| The piece really is… (from the data) | The panel says today (Arabic / English) | Right? |
|---|---|---|
| In review, ours to check (`review`) | «محتاجة مراجعة» / “Needs review” | Yes |
| Waiting for the customer's approval (`awaiting_approval`) | «في انتظار موافقة العميل» / “Waiting for customer” | Yes |
| Changes asked for (`changes_requested`) | «مطلوب تعديلات» / “Changes requested” | Yes |
| Order not paid yet (`queued`, payment not `paid`) | «في الانتظار» / “Queued” | No: it is waiting for the money, not for us |
| Paid, not sent to any printer or workshop (`queued`) | «في الانتظار» / “Queued” | Vague |
| A plain item, sent to nobody (`queued`, `kind: 'blank'`) | «في الانتظار» / “Queued” | Vague |
| Came back with a problem, to be sent again (`queued` + `redo`) | «في الانتظار» / “Queued” | No: the problem is hidden |
| At a printer or workshop (`printing`, trip `away`, any of the four steps) | «بيتعمل» / “In progress” | No name, no day, no step |
| At a printer or workshop and late on the agreed day | «بيتعمل» / “In progress” | Lateness hidden |
| At a printer or workshop, waiting for its sample | «بيتعمل» / “In progress” | Hidden |
| **Back at our place, waiting for our check** (`printing`, trip `back`) | «بيتعمل» / “In progress” | **Wrong** (the finding) |
| Sent again after a problem (`printing`, trip `away`, `redo` still there) | «بيتعمل» / “In progress” | That it is a remake is hidden |
| A work plan with jobs at several places, some back, some not | «بيتعمل» / “In progress” | Hidden |
| Checked fine (`printed`) | «خلص» / “Done” | Right, but no shelf |
| Shipped (`shipped`) | «تم الشحن» / “Shipped” | Yes |
| Order cancelled | the tag of its last step, unchanged | Misleading |

The same weak words are used in three more places that read `admin.status.*`: the title of the small pictures in
«كل الطلبات» (`admin.js:2944-2945`), the “not done yet” list when shipping is refused (`admin.js:3033`), and the
head of «التفاصيل والملفات» opened from an order (`admin.js:2478`, the last line shown there). See §8.

---

## 3. The journeys

Ways in (all exist today, none changes): «كل الطلبات» → «افتح الطلب» (`admin.js:3104-3110`); «الإنتاج» → «اعرض
الطلب» (the order number, once #251 is built) (`admin.js:4799`); the job card → «اعرض الطلب» (`admin.js:2443`);
«اليوم» → a latest order; the search box → an order (`admin.js:620`); «راجع الدفع» (`admin.js:1936`); «سجّل
الشحن» (`admin.js:757`). Ways out (unchanged): ✕, Escape, a tap outside, and the phone's Back, which closes the
panel first (#141, `admin.js:2069`, `2160-2164`). Focus returns to the button that opened it (`admin.js:2091`).

### J1. An order with one piece (Operations, phone)
1. Taps «افتح الطلب» on POD-1001 in «كل الطلبات». The panel opens over the list.
2. Reads the head (number, order state, paid), then the payment box (unchanged).
3. In «المنتجات» reads the one row: the product, its colour and size, the state tag «عند المطبعة/الورشة», and under
   it «مطبعة النور، مستني تأكيدهم، برّه من يومين، معادها الأحد ٦ ديسمبر».
4. No summary line (one piece: the row says it all).
5. Answers the customer. Phone Back closes the panel; the list is where it was.

### J2. An order with 8 pieces at mixed stages, the biggest case (Management, phone)
1. Opens POD-1010 from «اليوم» or the search box.
2. Under the heading «المنتجات» reads **one summary line** first: «خلص: ٠ من ٨» and then, in the order of
   «الإنتاج»: «رجعت ومستنية الفحص ١، عند المطابع والورش ٢، مستني يتبعت ٥» (§6; the study's POD-1010 as it stands).
3. Scrolls the 8 rows. Each is at most three lines (§5.1): the name line, the state line, the code line. The rows
   keep the customer's order (1 to 8), as today; they are **not** re-sorted by state, so the numbers match the
   invoice, the packing list and «منتج ٣ من ٨» on the job card.
4. Sees which piece holds the order: the late one carries the second tag «متأخر» and its day in words.
5. To act on a piece she leaves by the menu to «الإنتاج» (as today). Nothing is pressed in the rows.
6. Phone Back closes the panel.

### J3. A piece with a problem (Operations or Management)
1. The piece came back, was checked, and «فيه مشكلة: يتعاد» was pressed on its job card (who pays chosen there;
   unchanged, `admin.js:4826-4830`). It is now `queued` with `redo`.
2. In the order panel its row reads: tag «يتعاد: رجع فيه مشكلة»; under it «مطبعة النور، ٤ ديسمبر، على حساب
   المطبعة/الورشة»; then the reason typed at the check, as written.
3. The summary line counts it under «مستني يتبعت» (it is in that group of «الإنتاج», `src/app.js:9598`), and says
   «منهم ١ يتعاد» after it.
4. Finance, answering the customer, sees the same row and can say why the order is late. No button for anyone.

### J4. A piece sent back to be made again (returned to redo)
1. After J3, Operations sends it again from «الإنتاج» (one send per row, unchanged). The piece is `printing`, its
   trip `away`, and `redo` is still on it (`src/app.js:10127`: cleared only when checked fine).
2. Its row reads: tag «عند المطبعة/الورشة»; under it «بتتعاد، مطبعة النور، مستني تأكيدهم، برّه من النهارده، معادها
   الثلاثاء ٨ ديسمبر». The word «بتتعاد» comes first so the remake is not missed.
3. When it is back: «رجعت ومستنية الفحص», «بتتعاد، مطبعة النور، رجعت ٨ ديسمبر».
4. Checked fine: «رجعت واتفحصت ✓»; `redo` is gone, so «بتتعاد» goes too.
5. A piece made again **after delivery** (`item.again`) follows the same rows, and the existing box «القطعة
   الجديدة (اتعملت تاني بعد مشكلة)» under the list stays as it is (`admin.js:2835-2845`).

### The way back and sideways
- «التفاصيل والملفات» on a row opens that piece's details and files (read-only, `admin.js:2045`, `2456-2479`);
  «ارجع للطلب» returns to the order. Unchanged.
- The 15-second refresh redraws the panel with fresh data unless the person is typing in it (`admin.js:5058`,
  `2108`), so a piece checked by a colleague changes its row by itself.

---

## 4. Which state a piece is in: the rule (first match wins)

For piece `i` of order `o`. Every condition reads data the panel already has.

| # | Condition (from the data) | State |
|---|---|---|
| 1 | `o.cancelled` and (`i.house` or a plan job's trip) with `state: 'away'` | C-X: cancelled, still out |
| 2 | `o.cancelled` | X: cancelled |
| 3 | `i.status === 'shipped'` and `o.shipment.deliveredAt` | F2: delivered |
| 4 | `i.status === 'shipped'` | F1: shipped |
| 5 | `i.status` is `review` / `awaiting_approval` / `changes_requested` | A1 / A2 / A3 |
| 6 | order prepaid and `o.payment.status !== 'paid'` (and `i.status === 'queued'`) | A4: waiting for payment |
| 7 | `i.status === 'printed'`, `i.kind === 'blank'` | E2: plain item ready |
| 8 | `i.status === 'printed'` | E1: back and checked |
| 9 | `i.plan` | P1 to P4 (§5.3) |
| 10 | `i.house.state === 'back'` | D: back, waiting for the check |
| 11 | `i.house.state === 'away'` | C1 to C6 (by `step`, sample, late) |
| 12 | no trip, `i.redo` | B3: problem, to be sent again |
| 13 | no trip, `i.kind === 'blank'` | B2: plain item, not sent to anyone |
| 14 | no trip, `i.status === 'queued'` | B1: waiting to be sent |
| 15 | anything else (e.g. old data: `printing` with no trip) | Z: today's tag, unchanged |

On states 10 and 11, `i.redo` present adds the word «بتتعاد» (J4). It is a mark on the row, not a state.

---

## 5. What each piece row says

### 5.1 The row, in words (layout is the UI designer's)

Content in reading order, and what gives way first at 360 px:

1. **Name line** (as today): the number in the order, the product name, colour and size, the quantity summary
   when it has size lines, the «هدية» tag for a gift.
2. **State line** (new): **one state tag** (a word, never a colour alone), **at most one more tag** («متأخر»), then
   plain text: who, which step, since when, the agreed day. Following #251's rule for «الإنتاج» rows: two tags at
   most, the rest as plain lines. The house's name is isolated (`<bdi>`) so “Print Co.” keeps its dot in Arabic.
3. **Code line** (as today): the product code chip(s) and «التفاصيل والملفات».
4. **Only for a problem (B3):** one more line, the reason as it was typed.

So a row is three lines; the state line may wrap to two on a long house name; a problem row has one more. If the
state text does not fit, drop in this order: the “out for” part, then the step, never the house's name, the
agreed day when late, or the tag. Nothing is cut with “…” except the problem's reason (below).

The problem's reason can be 300 characters (`src/app.js:10113`). The row shows it whole up to two lines; a
longer one ends with «…» and a tap on it opens the rest in place. It is the only thing in the list that folds.

**Actions in a row: none new.** «التفاصيل والملفات» and, for Management, the gift links stay as they are
(`admin.js:2820`). Decided here, for the reasons in §7 point 4; the alternative is question 1 in §10.

### 5.2 States table: one piece, one trip

Text between «…» or “…” is wording from §7 (key in brackets). `{house}` is the printer's or workshop's name;
dates in Cairo time, Arabic digits in Arabic through `POD.num`.

| State | Tag | Text after the tag | Action in the row |
|---|---|---|---|
| **A1** needs our review | «محتاجة مراجعة» (`admin.status.review`) | none | none |
| **A2** waiting for the customer | «في انتظار موافقة العميل» (`admin.status.awaiting_approval`) | none | none |
| **A3** changes asked for | «مطلوب تعديلات» (`admin.status.changes_requested`) | none | none |
| **A4** waiting for payment | «مستني الدفع» (`admin.now.pay`) | none (the payment box above says how much and until when) | none |
| **B1** waiting to be sent | «مستني يتبعت» (`admin.now.print`) | «من يومين» (`gather.days.*`, `gather.today`), counted from the day it became ready to send | none |
| **B2** plain item, sent to nobody | «مستني يتبعت» (`admin.now.print`) | «منتج سادة: بيروح للتغليف على طول» (`piece.plain`, new) | none |
| **B3** problem, to be sent again | «يتعاد: رجع فيه مشكلة» (`house.toRedo`) | «{house}، {date}، على حساب المطبعة/الورشة» or «…، على حسابنا» (`piece.paysHouse` / `piece.paysUs`, new); next line: the reason | none |
| **C1** sent, not confirmed | «عند المطبعة/الورشة» (`house.away`) | «{house}، مستني تأكيدهم (`hj.st.sent`)، برّه من ٣ أيام (`house.outFor.*`, `house.outToday`)، معادها الأحد ٦ ديسمبر (`house.dueOn`)» | none |
| **C2** they have it | same | «{house}، استلموا الشغلانة (`hj.st.received`)، برّه من…، معادها…» | none |
| **C3** being made | same | «{house}، شغالين عليها (`hj.st.working`)، برّه من…، معادها…» | none |
| **C4** ready to collect | same | «{house}، جاهزة للاستلام (`hj.st.ready`)، برّه من…» (no agreed day: it is ready) | none |
| **C5** waiting for its sample | same | the step's words are replaced by «مستني العينة» (`hj.st.sample`), or «العينة وصلت: شوفها» (`hj.st.sampleIn`) when a photo is in and not judged yet | none |
| **C6** late on the agreed day (any of C1, C2, C3, C5; never C4) | same, plus the tag «متأخر» (`admin.now.late`) | «{house}، {step}، متأخرة: معادها كان الأربعاء ٢ ديسمبر (`house.lateBy`)»; the “out for” part goes | none |
| **D** back, waiting for our check | «رجعت ومستنية الفحص» (`admin.now.back`) | «{house}، رجعت ٤ ديسمبر» (`piece.backOn`, new) | none |
| **E1** back and checked fine | «رجعت واتفحصت ✓» (`plan.done`) | order of 2 or more with a shelf, still waiting: «رف ٧ (`gather.shelf`)، مستنية باقي الطلب (`piece.waitRest`, new)»; every piece finished: «رف ٧، جاهز للشحن (`admin.stat.printed`)»; every shelf full: «مستني رف فاضي» (`gather.noShelf`); an order of one piece: «جاهز للشحن» | none |
| **E2** plain item made ready | «جاهز للتغليف ✓» (`admin.readyToPack`) | the same shelf text as E1 | none |
| **F1** shipped | «اتشحن» (`ship.step.shipped`) | the day it was shipped | none |
| **F2** delivered | «اتسلّم» (`ship.step.delivered`) | the day it was delivered | none |
| **X** order cancelled | «اتلغى» (`ship.status.cancelled`) | none | none |
| **C-X** cancelled, still at the printer or workshop | «اتلغى» (`ship.status.cancelled`) | «{house}: الطلب اتلغى: كلّمهم يوقفوا ورجّع حاجتنا» (`hj.cancelled`) | none |
| **Z** not recognised | today's tag (`admin.status.*`) | none | none |

The mark «بتتعاد» (`piece.redoing`, new) is the first word of the text in C1 to C6 and D when the piece carries a
`redo` (J4).

“Checked fine” and “on the shelf” are one stored state (`printed`): the shelf is the order's, not the piece's.
See §8, point 4.

### 5.3 States table: a piece with a work plan (several jobs)

A plan splits one piece's quantity into parts and steps, each a job with its own trip; a DTF film sent to a DTF
printer makes such a plan too (`src/app.js:12209`). The row stays one row and says the most urgent thing; the
jobs themselves are in the job card's plan, unchanged.

| State | Condition | Tag | Text after the tag |
|---|---|---|---|
| **P1** nothing sent yet | no job has a trip, none done | «مستني يتبعت» (`admin.now.print`) | «خطة شغل (`plan.title`): ٤ شغلانات (`q.jobs.*`)» |
| **P2** some jobs out, none back | a job's trip is `away`, none `back` | «عند المطابع والورش» (`admin.now.printing`) | «اتفحص ١ من ٤ (`plan.progress`)، {house}، {house}» and, when more than two places, «+ ٢ كمان» (`sh.found.more`); a film: «على الفيلم F12» (`admin.onFilm`); a late job adds the tag «متأخر» and «متأخرة: معادها كان…» for the latest one |
| **P3** a job is back, waiting for our check | any job's trip is `back` | «رجعت ومستنية الفحص» (`admin.now.back`) | «اتفحص ١ من ٤، {house}، رجعت ٤ ديسمبر»; other jobs still out are counted, not named: «و٢ لسه برّه» (`piece.stillOut.*`, new) |
| **P4** between steps, or a job to send again | no trip out or back, not every job done | «مستني يتبعت» (`admin.now.print`) | «اتفحص ٢ من ٤»; when a job came back with a problem and waits: «هتتبعت تاني» (`plan.toRedo`) |
| **P5** every job back and checked, not marked finished | `plan.done`, status still `printing` | «رجعت واتفحصت ✓» (`plan.done`) | «مستنية «خلصت ✓»» (`piece.planFinish`, new) |

After «خلصت ✓» the piece is `printed`: E1.

### 5.4 The other states of the items card and the panel

| State | What shows | Wording |
|---|---|---|
| **Loading** (the order is not on the page yet: opened from search, «اليوم», a job) | Today nothing shows until the order arrives (`admin.js:2100`, `2146-2158`). Wanted: the panel opens at once with the head's place, and in «المنتجات» three grey skeleton rows and one line of text | «بنجيب الطلب…» / “Getting the order…” (`piece.loading`, new) |
| **Partly loaded** (the order is there, a detail is missing) | The row shows what it has. No house name on the trip: «مطبعة/ورشة (الاسم مش متسجّل)». No date: that part is left out, with its comma. No agreed day: nothing (never “no day” in a row) | `piece.noName` (new) |
| **Error** (the order could not be fetched) | Today: a red toast with the server's words and the panel closes (`admin.js:2152-2157`). Wanted: the panel stays, with one message and one button | «الطلب ما اتحمّلش. جرّب تاني.» + «جرّب تاني» (`piece.loadFailed`, new; `net.retry`) |
| **Error: the order is gone** (deleted or not this person's) | The panel closes; the toast keeps the server's own words | `orderNotFound` (`src/i18n.js:212`): «الطلب ده مش موجود» / “Order not found” |
| **Error from an action** | None arises in the rows: they have no action. The panel's existing actions keep their own messages (shipping refused while pieces are not finished: `ship.notPrintedList` + `ship.notReadyWhy`; `jobMoved`, `notPaidYet`, `orderCancelled`, `notApproved`, `fileBeingReplaced`: `src/i18n.js:20`, `279`, `283`, `296`, `418`) | unchanged; see §8 point 6 for the list inside `ship.notPrintedList` |
| **Empty** (an order with no items) | Cannot happen through the site (an order always has an item; a removed gift leaves the others). Guard line only | «الطلب ده مفيهوش منتجات.» / “This order has no items.” (`piece.none`, new) |
| **Success** | Nothing is done in the rows, so no success message. After a colleague's step the row changes at the next refresh (15 s), silently | none |
| **No permission: Finance** (sees, cannot act) | Exactly the same rows, tags and summary. No row has a production button for anyone, so nothing is greyed or missing. House names are shown (Finance already sees them in «عند المطابع والورش» and the money screens). No amounts are added to the rows | none |
| **No permission: no `orders.view`** (Catalogue, Marketing, storekeeper) | The panel cannot be opened: the screens that lead to it are not in their menu and the server refuses (`src/roles.js:157`) | the dashboard's own refusal, unchanged |
| **Offline / stale** | Today: the last loaded order stays, silently. The “out for 3 days” and “late” words are worked out on the device from stored dates, so they stay right; the state itself may be old. The message for this belongs to the task “couldn't load” state (owner's question 13, third in his order), not here. Until then: as today | provisional only: «مفيش اتصال: دي آخر حاجة جبناها الساعة {time}.» / “No connection: this is what we had at {time}.” (`piece.stale`, new, for that task to confirm) |
| **The biggest case** | 8 different items at mixed stages: 8 rows × 3 lines, one summary line; a T-shirt in 10 size and colour lines keeps its quantity summary on the name line as today; a long English house name wraps the state line to two. The list is never folded or cut: every piece is visible by scrolling | none |

---

## 6. The order-level summary line

Useful from two pieces up; not shown for one piece, nor when the order is shipped, delivered or cancelled (the
head's tag already says it).

- **Where:** directly under the heading «المنتجات», above row 1. One line (it may wrap to two at 360 px).
- **What:** first how far the order is, then where the rest are, in the order of «الإنتاج»'s groups, the most
  urgent first, groups with nothing left out:

  «خلص: ٣ من ٨» · «رجعت ومستنية الفحص ١، عند المطابع والورش ٢، مستني يتبعت ٢»

  “Finished: 3 of 8” · “Back, to check 1, At printers & workshops 2, Waiting to be sent 2”
- **The counts** are pieces of this order by their state in §4: finished = E1 + E2; «رجعت ومستنية الفحص» = D + P3;
  «عند المطابع والورش» = C + P2; «مستني يتبعت» = B1 + B2 + B3 + P1 + P4; «مستني الدفع» = A4; «محتاجة مراجعة» =
  A1 + A2 + A3 (one count, the order's own word). These are the same splits «الإنتاج» makes
  (`src/app.js:9594-9599`), so the numbers agree with that screen.
- **Extras, only when true:** «منهم ١ يتعاد» after «مستني يتبعت» (B3 and plan jobs to send again); «رف ٧» at the
  end when the order has a shelf; «كمل ٨ من ٨» (`gather.complete`) in place of the whole line when every piece is
  finished and the order is not shipped yet.
- **Why a label then a number** («مستني يتبعت ٢», not «قطعتين مستنيين يتبعتوا»): it reads like the filter line of
  «الإنتاج» («مستني الدفع ١٠»), needs no four plural forms per state, and never puts «·» after a digit in Arabic
  (writing guide).
- Each count is plain text, not a link or filter.

---

## 7. Wording (key · English · Arabic)

### 7.1 Reused as they are (no change to any of them)

| Key | English | Arabic | Used for |
|---|---|---|---|
| `admin.col.items` | Items | المنتجات | the card's heading |
| `admin.status.review` | Needs review | محتاجة مراجعة | A1 |
| `admin.status.awaiting_approval` | Waiting for customer | في انتظار موافقة العميل | A2 |
| `admin.status.changes_requested` | Changes requested | مطلوب تعديلات | A3 |
| `admin.now.pay` | Waiting for payment | مستني الدفع | A4, summary |
| `admin.now.print` | Waiting to be sent | مستني يتبعت | B1, B2, P1, P4, summary |
| `house.toRedo` | To redo: came back with a problem | يتعاد: رجع فيه مشكلة | B3 |
| `house.away` | At the printer or workshop | عند المطبعة/الورشة | C1 to C6 |
| `admin.now.printing` | At printers & workshops | عند المطابع والورش | P2, summary |
| `hj.st.sent` | Waiting for them to confirm | مستني تأكيدهم | C1 |
| `hj.st.received` | They have it | استلموا الشغلانة | C2 |
| `hj.st.working` | Being made | شغالين عليها | C3 |
| `hj.st.ready` | Ready to collect | جاهزة للاستلام | C4 |
| `hj.st.sample` | Waiting for the sample | مستني العينة | C5 |
| `hj.st.sampleIn` | The sample is here: look at it | العينة وصلت: شوفها | C5 |
| `house.outToday` | out since today | برّه من النهارده | C |
| `house.outFor.one` / `.two` / `.few` / `.many` | out for 1 day / 2 days / {n} days / {n} days | برّه من يوم / يومين / {n} أيام / {n} يوم | C |
| `house.dueOn` | Due {date} | معادها {date} | C |
| `house.lateBy` | Late: due {date} | متأخرة: معادها كان {date} | C6, P2 |
| `admin.now.late` | Late | متأخر | the second tag |
| `admin.now.back` | Back, to check | رجعت ومستنية الفحص | D, P3, summary |
| `plan.done` | Back and checked ✓ | رجعت واتفحصت ✓ | E1, P5 |
| `admin.readyToPack` | Ready to pack ✓ | جاهز للتغليف ✓ | E2 |
| `gather.shelf` | Shelf {n} | رف {n} | E1, E2, summary |
| `gather.noShelf` | Waiting for a free shelf | مستني رف فاضي | E1, E2 |
| `admin.stat.printed` | To ship | جاهز للشحن | E1, E2 |
| `gather.complete` | Complete: {done} of {of} | كمل {done} من {of} | summary |
| `gather.today`, `gather.days.one` / `.two` / `.few` / `.many` | since today / for 1 day / for 2 days / for {n} days / for {n} days | من النهارده / من يوم / من يومين / من {n} أيام / من {n} يوم | B1 |
| `ship.step.shipped` | Shipped | اتشحن | F1 |
| `ship.step.delivered` | Delivered | اتسلّم | F2 |
| `ship.status.cancelled` | Cancelled | اتلغى | X, C-X |
| `hj.cancelled` | Order cancelled: call them off, collect ours | الطلب اتلغى: كلّمهم يوقفوا ورجّع حاجتنا | C-X |
| `plan.title` | Work plan | خطة الشغل | P1 |
| `q.jobs.one` / `.two` / `.few` / `.many` | 1 job / 2 jobs / {n} jobs / {n} jobs | شغلانة واحدة / شغلانتين / {n} شغلانات / {n} شغلانة | P1 |
| `plan.progress` | {done} of {all} checked | اتفحص {done} من {all} | P2 to P4 |
| `plan.toRedo` | It will be sent again. | هتتبعت تاني. | P4 |
| `admin.onFilm` | On film {id} | على الفيلم {id} | P2 (DTF film) |
| `sh.found.more` | +{n} more | + {n} كمان | P2 |
| `admin.details` | Details & files | التفاصيل والملفات | the row's link |
| `net.retry` | Try again | جرّب تاني | error |
| `gift.tag` | Gift | هدية | name line |

### 7.2 New (all drafts for the owner)

| Key (new) | English | Arabic | Used for |
|---|---|---|---|
| `piece.plain` | Plain item: goes straight to packing | منتج سادة: بيروح للتغليف على طول | B2 (the words of `q.help.print`) |
| `piece.paysHouse` | at the printer's or workshop's cost | على حساب المطبعة/الورشة | B3 |
| `piece.paysUs` | at our cost | على حسابنا | B3 |
| `piece.redoing` | being made again | بتتعاد | the mark on C and D (J4) |
| `piece.backOn` | back {date} | رجعت {date} | D, P3 |
| `piece.waitRest` | waiting for the rest of the order | مستنية باقي الطلب | E1, E2 |
| `piece.planFinish` | Waiting for “Finished ✓” | مستنية «خلصت ✓» | P5 |
| `piece.stillOut.one` | and 1 still out | وواحدة لسه برّه | P3 |
| `piece.stillOut.two` | and 2 still out | واتنين لسه برّه | P3 |
| `piece.stillOut.few` | and {n} still out | و{n} لسه برّه | P3 |
| `piece.stillOut.many` | and {n} still out | و{n} لسه برّه | P3 |
| `piece.noName` | printer or workshop (name not recorded) | مطبعة/ورشة (الاسم مش متسجّل) | partly loaded |
| `piece.sum.done` | Finished: {done} of {of} | خلص: {done} من {of} | summary |
| `piece.sum.redo.one` | 1 of them to redo | منهم واحدة تتعاد | summary |
| `piece.sum.redo.two` | 2 of them to redo | منهم اتنين يتعادوا | summary |
| `piece.sum.redo.few` | {n} of them to redo | منهم {n} يتعادوا | summary |
| `piece.sum.redo.many` | {n} of them to redo | منهم {n} يتعادوا | summary |
| `piece.sum.aria` | Where this order's pieces are | قطع الطلب ده فين | the summary's name for screen readers |
| `piece.loading` | Getting the order… | بنجيب الطلب… | loading |
| `piece.loadFailed` | The order didn't load. Try again. | الطلب ما اتحمّلش. جرّب تاني. | error |
| `piece.none` | This order has no items. | الطلب ده مفيهوش منتجات. | empty (guard) |
| `piece.stale` | No connection: this is what we had at {time}. | مفيش اتصال: دي آخر حاجة جبناها الساعة {time}. | provisional, for the “couldn't load” task |

Notes on the words:
1. The parts of the state text are joined with «،» in Arabic and “, ” in English (the dashboard's own `SEP()`),
   never «·» after a digit.
2. Checked against the owner's rules: no text says or implies we print or make anything ourselves; makers are
   «المطبعة/الورشة» / «المطابع والورش», never «مورد»; «سادة» is used only for a plain item (a blank sold as it is),
   never «خامات»; no supplies or packaging words are needed; nothing suggests a piece without an order.
3. The summary and the tags use the names of «الإنتاج»'s groups letter for letter, so a person finds a piece in
   that screen under the same words.
4. **Why no action in the rows.** The check («سليمة ✓» / «فيه مشكلة: يتعاد») is done with the piece in hand and
   the design in view, which is the job card; the send is one per row in «الإنتاج». A second place for either
   would give 8 rows up to 16 more buttons on a phone and two places to keep the same. The row stays for reading.
5. Existing mixed genders («مستني يتبعت», «رجعت ومستنية الفحص») are kept as they are: they are the approved group
   names. New words follow «قطعة» (feminine), as `plan.*` and `hj.st.*` do.

---

## 8. For the main chat: what the data cannot say today, and what else reads the same words

1. **A returned ready-made piece filling an order** cannot be told from a normal unsent piece in the order's
   data. The server knows it (`madeByNobody`, `src/app.js:10022`: a stock note of kind `issue` with `ready`),
   but `adminItem` sends no flag. Until one is sent (e.g. `fromStock: true`) such a piece reads «مستني يتبعت»,
   though it is never sent. Wanted then: the row of B2 with the words «منتج جاهز (مرتجع): بيروح للتغليف على طول»
   (a new key at that time, owner's term from `CLAUDE.md`).
2. **«مستني الخامة السادة»** (`wh.out.waiting`): whether a piece's blank is missing is sent only with
   `/api/admin/queue` (`waitingStock`, `src/app.js:9579`), not with the order. Not shown in this spec. If it is
   added to the order's items, it is one more plain-text part on B1.
3. **Who made a finished or shipped piece**: `houseDone` is not sent (`src/app.js:686-721`); the name can be
   taken from the last entry of `sends` (which is sent). This spec therefore shows no house name on E and F
   rows. If wanted later, send `houseDone` (name and the day it came back).
4. **“Gathered” is not a stored state.** A checked piece is `printed`; the shelf belongs to the order
   (`order.shelf`, from the first finished piece of an order of two or more, `src/app.js:6418-6428`). Nothing
   records that a given piece was physically put on the shelf, or packed: the next stored fact is “shipped”.
   The spec says «رف ٧» from the order's shelf and does not claim more.
5. **Since when a piece waits to be sent** is not stored as such. It is worked out as the later of the last
   `queued` entry in `item.history` and `payment.paidAt`. If either is missing, the “since” part is left out.
6. **One rule, four places.** The state of §4 should come from one function used by: the order panel's rows; the
   title of the small pictures in «كل الطلبات» (`admin.js:2944-2945`); the list inside «لسه ما خلصش: …» when
   shipping is refused (`admin.js:3033`, today «تيشيرت (بيتعمل)» for a piece that is back); and the head of
   «التفاصيل والملفات» opened from an order (`admin.js:2478`). Otherwise the same piece reads two ways.
7. **Who checked a piece, and when**, is stored for a plan's jobs (`checkedAt`, `checkedBy`,
   `src/app.js:6640`) but not for a piece with one trip (only the time, in `item.history`). Not shown.
8. **Old data**: a piece `printing` with no trip and no plan (possible before #240) falls to state Z and keeps
   today's tag, so nothing breaks.
9. **`sent` means the files were sent** (WhatsApp or email), not that our blanks arrived there; the hand-over
   slip lives in the warehouse data, not on the item. The row says «مستني تأكيدهم», not “delivered to them”.
10. Seen while reading, not part of this task: the check button reads “Fine ✓” in English (`house.checkedOk`,
    `plan.ok`) while two messages call it “Good ✓” (`ship.notReadyWhy`, `backFirst` and `notMadeYet` in
    `src/i18n.js:423-424`). One word should be used; a wording fix for the main chat, to confirm with the chief
    of staff.

---

## 9. What must NOT change

- **The payment box** (`transferBox`, `admin.js:2866`), its place above the items, its words and buttons.
- **The five groups of «الإنتاج»** and their names: «مستني يتبعت», «عند المطابع والورش», «رجعت ومستنية الفحص»,
  «تجميع وشحن الطلبات», «مستني الدفع» (`src/app.js:9590-9599`). The panel only borrows their names.
- **#251's approved rows** (4 Dec, “Yes for the new production rows”): two tags («⚡ سريع», «متأخر»), plain lines,
  no repeat of the group's name. This spec follows the same rule in the panel and changes nothing in «الإنتاج».
- **One send per row** in «الإنتاج»; no send, receive or check button is added to the order panel.
- **The order panel of #67** (approved 29 Nov): a side panel with the dashboard's own order box, each part in its
  card, in today's order: payment, items, the new piece box, the timeline, shipping, cancel and refund, notes.
- **The steps and their meanings** (`queued`, `printing`, `printed`, `shipped`; #240, `docs/no-inhouse/plan.md`
  §2), the order's own state tag in the head, the timeline «مراحل الطلب», the customer's words on the order page
  («بنجهّزه», «جاهز، وبنغلّفه»): a printer or workshop is never named to a customer (N-6).
- **Rows in the customer's order of items**, numbered 1 to n; the product codes (#136, #150); the gift tag, card
  words and Management's gift links; «التفاصيل والملفات».
- **#122** (the clock icon of «عند المطابع والورش») and the phone's Back closing the panel first (#141).
- No amounts in the rows: what Operations may not see stays unseen.

---

## 10. Open questions (only what the project's own information cannot answer)

1. **Should a row lead to the place where its step is done?** This spec keeps the rows for reading only
   (§7.2 note 4). The alternative, with no new button: for people who may work on production, «التفاصيل والملفات»
   on a piece still being made opens its job card (which has the details, the files and the real buttons)
   instead of the read-only one. It changes how an approved link behaves, so it needs the owner's yes.
   **Recommendation: not in this picture.** Show the rows first; ask him only if he asks “how do I check it
   from here?”.
2. **The mark for a remake: «بتتعاد» / “being made again”.** The stored word on the waiting piece is «يتعاد»
   (`house.toRedo`). **Recommendation: «بتتعاد»** while it is out again, as drafted; the owner sees it in the
   picture with the other new words and can change it there.
3. **Should a finished piece name who made it** («مطبعة النور، اتفحصت ٤ ديسمبر»)? Useful to Finance and for a
   customer's complaint; it needs the main chat to send the data (§8 point 3). **Recommendation: no for now**;
   the row stays short and the name is in «التفاصيل والملفات» (what was sent, to whom).

---

## 11. What was checked in the code

| What | Where |
|---|---|
| The piece steps and the review steps | `src/app.js:136`, `138` |
| The order's state from its pieces | `src/app.js:355-363` |
| What the dashboard gets for each piece (`house`, `plan`, `redo`, `sends`, `shelf`, `done`; no `houseDone`) | `src/app.js:686-721`, `873-880`, `9671-9684` |
| The plan as the dashboard gets it (jobs, `done`) | `src/app.js:667-683`; `src/plans.js:99-107` |
| The trip: sent (`away`, step `sent`), the four steps, back, the sample rule | `src/app.js:12094-12116`, `6480`, `6516-6529`, `6462-6474`, `6492` |
| A plan job's check (fine or problem, who pays) | `src/app.js:6622-6650` |
| The status route: `sendFirst`, `backFirst`, `notMadeYet`, the problem (`redo`, `pays`), `redo` cleared when checked fine, `houseDone` | `src/app.js:10052-10153` |
| Made by nobody: a plain item, a ready-made piece from stock | `src/app.js:10022` |
| The five groups of «الإنتاج» and “gather” | `src/app.js:9574-9620` |
| The shelf | `src/app.js:6418-6435` |
| Waiting for payment | `src/app.js:4875`, `9579`, `10064` |
| A cancelled order's job still out | `src/app.js:6692-6694` |
| A piece made again after delivery | `src/app.js:500-505`, `10097` |
| DTF film: a plan per piece, the film's number on the trip | `src/app.js:12205-12224` |
| Who may see and who may act | `src/roles.js:73`, `77`, `156-161`, `192-214` |
| The panel: head, body, opening, loading, closing, Back, Escape | `public/js/admin.js:2495-2516`, `2066-2165` |
| The items list in the panel (the tag used today) | `public/js/admin.js:761`, `2813-2830` |
| The whole order box (payment box first, the new piece box, timeline, shipping, extras) | `public/js/admin.js:2846-2886`, `2835-2845`, `2892-2911` |
| How «الإنتاج» and the job card say the same things today | `public/js/admin.js:1640-1654` (`houseLine`), `1656`, `1670-1687` |
| The read-only details and files from an order | `public/js/admin.js:2045`, `2456-2479` |
| Shipping refused with the list of unfinished pieces | `public/js/admin.js:3030-3048` |
| The 15-second refresh | `public/js/admin.js:5058`, `2108` |
| Existing words | `public/js/i18n.js:1745-1746`, `1803-1816`, `1819-1853`, `1903-1921`, `1949-1989`, `2291`; `public/js/i18n-admin-house-jobs.js:40`, `55-61`; `public/js/i18n-admin-shipping.js:7-21`, `42-43`; `public/js/i18n-review.js:6-9`; `public/js/i18n-admin-shell.js:105`; `src/i18n.js:20`, `212`, `279`, `283`, `296`, `418-425`, `439` |
| Earlier decisions read (GitHub, read-only): #67 (order panel as a side panel with the order's own box), #122 (clock icon), #240 (no printing in house, N-1 to N-8, live at 42e02b6), #251 (rows with two tags and plain lines) | `gh api repos/…/issues/{67,122,240,251}` |
| Earlier decisions read (docs): `docs/uiux/README.md`, `docs/uiux/decisions-2026-11-30/README.md`, `docs/uiux/decisions-2026-12-01/README.md`, `docs/uiux/admin-redesign-2026-11-29/PICTURES.md:154-170`, `docs/no-inhouse/plan.md` §2 and §3.1 | |
| The study's data used as the biggest case: POD-1010, 8 pieces: one at a printer and ready, one back, one sent, five not sent | the study's local data folder (`db.json`), read only |
