# Night review, 5 Dec 2026: what went live this evening, seen from the design side

**By:** design QA reviewer (UI/UX account). **For:** the chief of staff.
**Where it was checked:** a local copy of the merged code (commit 77bc0b44) with made-up test orders, never the live
site. Arabic and English, 360 and 1366 wide, opened and measured with Playwright. Nothing was sent out: WhatsApp
never opened, and the message was read from the server's own answer.

**Verdict: pass with fixes.** Five of the six items are as approved or fixed. One is not fixed for orders that
come from the shop's cart (#326). Our own S1 design has one counting weakness worth a decision.

## The top 3 worth fixing

| # | What | Where | Picture | Why it matters | Effort | Who |
|---|---|---|---|---|---|---|
| 1 | **#326 is not fixed for orders from the shop's cart.** Two copies of a calendar still read «نتيجة واحدة، ٢٠٢٧×٢» / "1 calendar · 2027×2" in one chip, and two booklets «… من اليمين (عربي)×٢» / "… On the right (Arabic)×2". | «الإنتاج» → «طلبات جاهزة للشحن», the packing card and the packing list; Arabic and English, 360 and 1366 | `img/q326-packing-card-ar-360.png`, `img/q326-packing-card-en-360.png` | The packer can read the count as part of the year ("2027×2"), which is the mistake #326 was opened for. The fix (62615065) changed only items with copies and no quantities line; the cart stores 2 copies as one quantities line, so those still take the old path (`hasQty`, `public/js/admin.js` about line 799, then `qtySummary`). | Small | Main chat (code). No new design: the approved look is the count on its own line. |
| 2 | **S1 counts "pieces" in two different ways on the same screen.** The title says «ابعت قطعتين», the order heading «POD-1013، قطعة واحدة», the message «*المجموع:* قطعتين من طلبين», while that one row is 3 T-shirts, the slip and the send button say «٤ قطع», and the message says «*الكمية:* ٣». | The send panel, the result card and the WhatsApp message, whenever a ticked row has more than one copy; both languages, both widths | `img/s1-panel-express-ar-360.png`, `img/s1-sent-express-ar-360.png` | The printer or workshop reads "2 pieces" at the top and receives 4 blanks. This is built exactly as we approved it (reading 3 of the build note: the count is ticked rows), so it is our design's weakness, not a build mistake. A different word for the rows (for example «شغلانتين» / "2 jobs", as the same screen already says elsewhere) would end the clash. | Medium (a wording decision, then about six strings) | UX designer to propose; the owner's yes; then main chat |
| 3 | **The order's bracket breaks in the day line at Arabic 360.** «أقرب معاد للعميل: الجمعة، ٤ ديسمبر (طلب» stays on line 1; «POD-1008)» drops to line 2. | The send panel, the line under the day field, Arabic, 360, when the day's name is long (it fits with «الأحد، ٦ ديسمبر») | `img/s1-day-late-ar-360.png` | The build note says: keep «(طلب POD-1030)» together on one line so the bracket does not drop alone. Small, but it is the one place where the built panel leaves the approved rule. | Small | Main chat (keep the bracket and its number in one unbreakable piece) |

## Item by item

### 1. #286 S1, pieces of several orders in one send (our design)

Compared with `docs/uiux/work/2026-12-05-several-orders-send/handoff.md` and its pictures. Seven cases (two orders,
three, four, one express, one late, one order alone, a piece that can't join), each in Arabic and English at 360 and
1366: 28 runs, no script errors, nothing sideways, ticks and buttons 44 px or more, the panel is a labelled dialog and
the focus lands on its close button.

| Part of the build note | Verdict | Notes |
|---|---|---|
| 1. Ticks across orders and the bar | **As approved** | «قطعتين متعلّمين» / "2 ticked", «شيل العلامات», «ابعتهم مع بعض» works across orders; no greyed button and no reason line left. `img/s1-bar-two-ar-360.png` |
| 2. Panel head and one block per order | **As approved** | «طلبين: POD-1029، POD-1030» / "2 orders: POD-1029 · POD-1030"; «٣ طلبات», «٤ طلبات»; each order's number, its count and its customer day (or the express tag) above its own rows. One order alone shows today's panel unchanged. Low: in Arabic the «،» sits a little away from the order's chip («POD-1029 ، قطعة واحدة»). `img/s1-panel-two-ar-360.png`, `img/s1-panel-two-en-1366.png` |
| 3. Files, one line per piece | **As approved** | «[POD-1029] تيشيرت كلاسيك، أبيض، S» above each piece's file choices. |
| 4. The day and its lines | **As approved, one small difference** | Same customer day: today's line. Different days: «أقرب معاد للعميل: … (طلب …)», and the warning «المعاد ده بعد ما لازم طلب … يوصل للعميل (…)» names the right order, is announced, and does not block the button. Differs: top 3, number 3. `img/s1-day-warn-express-ar-360.png` |
| 5. The WhatsApp message | **As approved** | Read from the server's answer in both languages: the total line before the day, each order under «*الطلب:* POD-1013، قطعة واحدة», the express line under its own order only, pieces numbered straight through, orders in rising number, the closing lines once. No « · » in the Arabic text. See top 3, number 2. |
| 6. Blanks, slip and result card | **As approved** | One slip row per blank with its order; the "no blank going" lines name the order; a piece that can't join opens alone with the approved line and the rest stay ticked; the result card has «من طلبين: POD-1029، POD-1030» / "From 2 orders: …", the slip inside it and three buttons; ticks cleared after the send. `img/s1-blanks-two-ar-360.png`, `img/s1-sent-two-ar-360.png`, `img/s1-sent-two-en-360.png`, `img/s1-cant-join-ar-360.png` |
| 7. «عند المطابع والورش» | **As approved** | One row per piece, each with its own order number, the same sending time and the same day (read from the page). The pictures `img/s1-at-houses-two-*.png` show only the top of that screen; the two rows are further down, so no picture is cited for this part. |
| Change (a): «،» beside a number in Arabic | **As approved** | |
| Change (b): 20 pieces at most | **Could not check** | My copy had no 21 sendable pieces. |
| Rights | **As approved** | In the browser: Operations and Management see the ticks; Finance and Warehouse do not see «الإنتاج» at all. The server's own refusal was read in the code (`src/roles.js:197`), not tried. |

### 2. #347

- **Amber «يتعاد: رجع فيه مشكلة» / "To redo: came back with a problem": fixed.** Measured 8.06:1 on white (AA needs
  4.5:1), all four combinations. `img/q347-redo-words-ar-360.png`
- **The name in its brackets: fixed, with one low note.** In the dialog's title and in «على حساب مين؟» the opening
  bracket touches the first letter of the name and the closing one the last, in both languages (measured letter by
  letter). At 360 a three-word name still wraps between its words («(Cairo Print» / «House)»); at 1366 it is on one
  line. Normal wrapping, nothing cut. `img/q347-who-pays-ar-360.png`, `img/q347-who-pays-en-360.png`
- **A question for the UX designer (older than tonight):** «فيها مشكلة» pressed from «عند المطابع والورش» opens a
  different, shorter dialog with no printer's or workshop's name and no «على حساب مين؟». By the code such a redo is
  charged to the printer or workshop. I opened it and cancelled; I did not send it. `img/q347-who-pays-from-houses-ar-360.png`

### 3. #332 and #333

- **The new piece's card: as it should be.** Title «القطعة الجديدة (اتعملت تاني بعد مشكلة)» / "New piece (made again
  after a problem)", one button «سجّل إنها اتشحنت» / "Mark it shipped", 44 px high, full width. It opens a form that
  names the piece, with labelled fields; saving removes the card and says the customer was told. Worked in all four
  combinations. Low: at Arabic 360 the form's main button wraps to two lines.
  `img/q332-new-piece-card-ar-360.png`, `img/q332-ship-form-ar-360.png`
- **The customer's lines: read right and fit at 360.** «بروفة جديدة جاهزة ليك. من فضلك راجعها ووافق عليها علشان
  الطباعة تبدأ.» (and «… علشان تتنفّذ.» for an engraved piece), and «اتعملت تاني ووصلتلك» after delivery; the English
  matches. No "we made" line left on the page, nothing cut, nothing sideways.
  `img/q333-new-proof-line-ar-360.png`, `img/q333-made-again-line-ar-360.png`

### 4. #326 and #349

- **#326: differs.** Top 3, number 1. T-shirt size chips and the list's heading are right.
- **#349: fixed.** «· موصى به» / "· recommended" is whole and inside the button at 360 and 1366: on a real booklet
  job card, and on the kids book's longer label placed in that same button (a real kids book could not be ordered on
  my copy). `img/q349-recommended-booklet-en-360.png`, `img/q349-recommended-book-label-ar-360.png`

### 5. #345

**Fixed, including the line found at 19:07 UTC.** New orders store «نتيجة واحدة، 2027». The server's Arabic message
for a wall calendar reads «*اللون / المقاس:* كارت مطفي، نتيجة واحدة، ٢٠٢٧ ×٢», and a send of two orders with a
calendar has no « · » anywhere. A label stored before the fix was tried by calling the message builder directly (one
piece, two pieces of one order, three pieces of two orders): no « · » beside a digit. Leftover, low: «٢٠٢٧ ×٢» still
puts the count right after the year in that line.

### 6. The owner's wording rules on these screens

Nothing broken: no «مورد» for a printer or workshop, no plain «خامات», no cash on delivery, no printing at our
place, no "we make" in the customer's lines. Two notes, both older than tonight:
- The WhatsApp message opens «من فضلك اطبعوا الشغل ده» and says «طريقة الطباعة / أماكن الطباعة» even when it goes
  to a CNC, laser or embroidery workshop. For the UX designer to judge.
- The comparison card says «٢ شغلانة» where Arabic wants «شغلانتين».

## What I could not check

- The live site (by rule). Everything above is the merged code on a local copy.
- Context7 was not reachable (the proxy refused it): I read the project's code instead of library documentation.
- A real phone's WhatsApp, a screen reader's announcements, and a phone set to dark.
- The biggest case (20 pieces of 11 orders) and the refusal above 20.
- E-mails (none leave the local copy): the new piece's "on the way" e-mail and the e-mail form of the message.
- Management's own view of the «على حساب مين؟» choices («علينا إحنا»).
- A real kids book order; an old order with a label stored before #345's fix (tried through the builder only); an
  order clicked through the cart in a browser (mine were sent to the shop with the same shape the cart sends).

## Pictures

116 pictures in `img/`, named `<what>-<ar|en>-<360|1366>.png`, device scale 2, none taller than 7,900 px. I looked
at every picture named in this report. The others (the same screens in the other language or width) were made by the
same run and measured, but not all were looked at one by one.
