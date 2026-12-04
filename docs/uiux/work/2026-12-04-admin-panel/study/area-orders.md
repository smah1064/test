# Area OR: «كل الطلبات», the order panel, «مشاكل العملاء», «حسابات العملاء»

Task 2026-12-04-admin-panel, study phase. UX designer, 4 Dec 2026 (13:00 to 14:20 Cairo).
Code: commit `740ce13` (`git rev-parse --short HEAD`). Data: a copy of the final golden data, my own server on port 4411.
Pictures: `../shots/orders/` (WebP, scale 1). Scripts and step logs: `/tmp/claude-0/s/648517087483/scratchpad/admin/orders/`
(`jobs.js`, `s1.js` to `s8.js`, `raw/*.log`, `raw/*.json`). Every count below comes from a script that tapped the real
buttons (Playwright `tap()` at 360 × 780, `click()` at 1366 × 800). Read first: the brief, `decisions-digest.md`, the lab
README, `process-order.md` (§1 steps 2 to 3 and 14 to 18, §7), `research.md` §3, the approved spec
`../../2026-12-04-order-panel-pieces/ux.md` (the piece rows: built on, not raised again). The atlas did not exist yet.

---

## 1. What I covered

| Screen / part | Roles walked | Widths | Languages | States seen |
|---|---|---|---|---|
| «كل الطلبات» list, chips, «فلاتر أكتر», sort, search, the payment line | Management, Finance, Operations; Catalogue (no access) | 360, 1366 | ar; en at 360 | full list (33 orders), filtered by a Today card, filtered by search, filtered empty, "couldn't load" (two ways), not allowed (Catalogue) |
| The order panel | Management (all 28 story orders), Finance and Operations (4 each), Management at 1366 (3), English (2) | 360, 1366 | ar, en | waiting for payment with and without a screenshot; paid less; paid more waiting for Management; approved more (credit); "not arrived"; in review; changes asked; waiting to be sent; at printers (eight pieces mixed); express; late; back for the check; problem at the check; gathered; ready to ship; shipped; delivered; cancelled by the team; cancelled by itself; refunded; a gift; a discount code; notes |
| Actions in the panel | as the role that may do each | 360 | ar | full payment, less, more (sent for approval), «ما وصلش», no screenshot, the screenshot viewer, ship, delivered, team note, cancel by Management, cancel by Operations (sent for approval), refund by Finance (sent for approval) |
| «مشاكل العملاء» list and panel | Management, Operations, Finance | 360 | ar | one open problem, «اتحلت» tab; WhatsApp reply; «افتح الطلب» and Back |
| «حسابات العملاء» | Management, Operations, Finance | 360 | ar | 13 accounts, search, «طلباته», the wallet form (opened, not saved) |

**Not covered, and why.** The loading state of the list (a delayed answer still drew rows from the earlier answer: I could not
make a clean "loading" picture). Offline beyond the aborted request. 1366 for «مشاكل العملاء» and «حسابات العملاء»
(phone only, to save usage). English for the two customer screens. A Marketing or storekeeper view of orders. The address:
there is no way to change it in the panel (read-only, `admin.js:2898`), so no walk. WhatsApp from the order panel: there is
none (see OR-15). I did not test whether the server refuses a second cancel or refund request for the same order (OR-04).
Saving a wallet change, «اعملها تاني» and «رجّع فلوس» in a problem were not pressed (they write money; the forms were read).

---

## 2. The jobs (phone 360 × 780, Arabic)

Taps include every tap on a field; "screens" counts places opened (screen, panel, dialog not counted). From the step logs
`raw/jobs-*.log`, `raw/s3.log`, `raw/s4.log`.

| Job | Role | Taps | Screens | Fields typed | Must remember / look up elsewhere | Exceptions walked | The hard spot |
|---|---|---|---|---|---|---|---|
| J1 From a customer's WhatsApp message with an order code to the open order | Ops, Mgmt | 2 | 2 (list + panel) | 1 (the code) | nothing | code typed «POD-1021» and «1016»: both found | Fast. But the search result says «جاهزة للشحن» and the panel opened says «قيد التنفيذ» (OR-03); the list stays filtered to that one order afterwards (OR-09) |
| J2 Confirm a full transfer (from «اليوم») | Finance | 7 (5 without looking at the picture) | 3 | 1 | the money in the Vodafone Cash / InstaPay app; which wallet it came into (the form guesses) | — | The list opened by the Today card holds 6 orders, 2 of them cancelled; the picture viewer has no ✕ and phone Back closes the order under it (OR-06); the "done" line appears 1.3 screens below, out of sight (OR-10) |
| J3 Paid less | Finance | 6 incl. «ما وصلش» first | 2 | 1 | how much is still due (shown) | «ما وصلش», then 100 of 225 | Box title says «العميل لسه ما رفعش صورة تحويل» right above the screenshot (OR-11); result out of sight (OR-10) |
| J4 Paid more (over 5 %) | Finance, then Mgmt | 4 + 2 (Mgmt) | 2 + 2 | 1 | Mgmt: that it waits in «الموافقات» | 800 on 675 | Mgmt's card is on the 4th screen of «الموافقات» (y 3258) (OR-21); the order says only «مستني موافقة الإدارة» |
| J5 Money arrived, no screenshot | Finance | 4 | 2 | 1 | the money in the app | — | Clean. Same "out of sight" result |
| J6 Cancel an order | Mgmt (direct) / Ops (waits for Mgmt) | 6 via list (4 via search) / 5 | 3 / 2 | 2 / 2 | Ops: that it is waiting; nothing in the order says so | paid order (1016), paid order with pieces (1013) | «إلغاء الطلب» is at y 1600 to 2070 in the panel (2nd to 3rd screen); after Ops' request the order looks untouched and the button is still there (OR-04) |
| J7 Refund after a cancel | Finance (waits for Mgmt) | 8 | 3 | 2 | that this order owes money: no list, card or chip finds it (OR-05); the customer's wallet number | chip «اتلغت» needed «شيل الفلاتر» first (left from the Today card) | Two dialogs, then "sent for approval"; reopened, the order still says «لسه لازم يرجع» with the button live (OR-04) |
| J8 Ship a ready order | Ops | 5 from search (3 in the panel) | 2 | 2 (courier, tracking) | the courier's tracking number (paper) | from «الإنتاج»: the gather card is 6165 px down, its button opens the same panel | Fields are on the 2nd screen of the panel; the same red «سجّل إنه اتشحن» shows on every unshipped order (OR-02) |
| J9 Try to ship an order with pieces not done | Ops | 3 | 2 | 1 | — | unpaid then paid order 1028 | The main button invites it; the refusal is good and clear |
| J10 Mark delivered | Ops | 3 | 2 | 1 | that the customer got it (outside) | — | Fine |
| J11 Add a team note | Ops | 2 (in an open panel) | 0 | 1 | — | — | Fine; at the very end of the panel |
| J12 Answer a customer's problem on WhatsApp | Ops, Mgmt | 3 (Today card, card, «رد على واتساب») | 2 | 0 (message ready) | — | «افتح الطلب» from the problem, then Back | Opening the order loses the problem: Back lands on «كل الطلبات» (OR-14) |
| J13 A customer's orders from their account | any | 4 («المزيد», «حسابات العملاء», search, «طلباته») | 3 | 1 | — | Back from there left the dashboard | The order filter stays on the list afterwards (OR-09) |
| J14 Correct a wallet | Mgmt | 6 to 7 | 2 + form | 2 | the reason | — | Form clear («زوّد الرصيد» / «نقّص الرصيد»); the two buttons are on every one of 13 rows (OR-24) |

---

## 3. Screen by screen

Numbers: height in phone screens (360 × 780; panel body is 715 px tall), things to tap in the first screenful, main-action
(filled) buttons, smallest tap target.

### «كل الطلبات» (all roles that see orders)

In order, at 360: title; the payment line «الدفع: تحويلين للمراجعة، ٣ طلبات مستنية الدفع» with «اعرضهم» (Finance and
Management; Operations sees no amounts); the list's own search; ten chips in one sideways row («الكل»، «محتاجة مراجعة»،
«مستنية العميل»، «جديدة»، «قيد التنفيذ»، «جاهزة للشحن»، «اتشحنت»، «اتسلّمت»، «متأخرة»، «اتلغت»), 2.5 visible; «فلاتر أكتر»
and the sort; then one card per order: number, date and time, «الاستلام المتوقع», customer name, mobile, governorate,
thumbnails and product names, total (not for Operations), the state pill and the payment pill, courier line, «افتح الطلب».
At the very end, Management only: «إشعارات الطلبات» with «ابعت لي رسالة تجربة» (a setting).

| | 360 Mgmt | 360 Ops | 360 Finance | 1366 Mgmt |
|---|---|---|---|---|
| Height (33 orders) | 10 686 px = 13.7 screens | 10 355 px = 13.3 | 10 454 px = 13.4 | 4 141 px = 5.2 |
| One order row | 261 to 391 px (2 to 3 per screen) | same | same | about 137 px (3 to 4 per screen) |
| Taps in the first screenful | 7 (payment line, search, 3 chips, more filters, sort) + 1 order | 6 | 7 | 18 |
| Main-action buttons | none (rows end with a plain «افتح الطلب») | none | none | none |
| Smallest target | 44 px (chips, buttons); sort 48 | 44 | 44 | 44 |

States: filtered empty «مفيش طلبات مطابقة للفلاتر دي. دوّرت على: zzqq» with «شيل الفلاتر» (`24-orders-filtered-empty`): good.
"Couldn't load": after sign-in, a failed answer leaves empty chips and no rows, with only a passing red toast
(`18-orders-answer-fails-abort`); a reload while the answer failed showed a blank page with no menu at all (seen once,
raw `s5-failed.png`). Catalogue: «الطلبات» is not in the bar or «المزيد», and the header search finds products only: a
clean "not allowed".

### The order panel (one side panel; full screen on a phone, 620 px beside a darkened list at 1366)

Order of parts, the same in every state: head (number, state pill, payment pill, «⚡ سريع»); «الفاتورة» (amounts only) and
«صفحة العميل»; the payment box; «المنتجات» (each piece: name, colour and size, tag, code, «التفاصيل والملفات»; «أضف هدية»
for Management before shipping); «عنوان التوصيل» with the customer's note; «الموبايل» (a phone link); «الإشعارات»;
«مراحل الطلب» (five boxes, 233 px); four shipping fields (335 px); an email hint; «حفظ» / «سجّل إنه اتشحن» /
«سجّل إنه اتسلّم»; «إلغاء الطلب» (red text link), «سجّل استرجاع فلوس»; «ملاحظات الفريق» with a field and «ضيف ملاحظة».

| State (order) | Phone screens (Mgmt) | Controls | In first screenful | Filled buttons | Where «سجّل إنه اتشحن» is |
|---|---|---|---|---|---|
| Waiting, no screenshot (1028) | 2.31 | 18 | 7 | 2 («سجّل تحويل وصل», «سجّل إنه اتشحن») | y 1603 |
| Transfer to check (1027) | 2.57 | 20 | 8 | 2 | y 1603 |
| Paid less (1022) | 2.76 | 21 | 8 | 2 | — |
| More, waiting for Mgmt (1026) | 2.47 | 17 | 5 | 1 (ship) | — |
| In review (1023, 1024) | 2.35, 2.51 | 19 | 6 to 7 | 1 (ship) | — |
| Waiting to be sent (1016) | 2.35 | 19 | 7 | 1 (ship) | — |
| Eight pieces, mixed (1008) | 3.10 | 26 | 8 | 1 (ship) | y 1987 |
| Express (1020), late (1007) | 2.41, 2.44 | 19 | 7 | 1 (ship) | — |
| Shipped (1006) | 2.23 | 17 | 7 | 1 («سجّل إنه اتسلّم») | — |
| Delivered (1001), refunded (1002) | 2.17, 2.50 | 16, 18 | 6 | 0 | — |
| Cancelled by team (1004), by itself (1003) | 2.22, 2.11 | 14, 15 | 6, 7 | 1 (record payment, greyed until typed) | — |
| Gift (1019) | 2.59 | 22 | 8 | 1 (ship) | — |
| 1366, transfer (1027) / eight pieces (1008) | 1.75 / 2.12 | 19 / 26 | — | — | — |
| Operations (1027, 1008, 1006, 1004) | 2.21, 2.93, 2.16, 1.95 | 15, 22, 14, 10 | | ship stays the red button | |
| Finance (1027, 1008, 1006, 1004) | 2.04, 2.77, 2.20, 2.16 | 13, 20, 14, 13 | | four greyed shipping fields and an empty white box | |

Smallest target in every state: the customer's phone link, 89 × 27 px. English at 360: 2.27 and 3.00 screens; no
overflow, but the confirmation line mixes directions: «EGP 375 · confirmed by 4 · سارة Dec 2026» (`13-order-panel-unpaid-first.m360.en`).

### «مشاكل العملاء»

List: one line of help, chips «مفتوحة ١» / «اتحلت», one card per problem (order, customer, piece, reason, date, tag
«بنراجعها»): 1 screen (`25-problems-list`). Panel (`20-problem-panel-first`): head with the order and «بنراجعها»; order with
«افتح الطلب» (69 × 32 px), customer and phone (89 × 32), piece, «اتسلّم ٢٩ نوفمبر — لسه جوه الـ٧ أيام»; «اللي حصل»; the
approved design beside the customer's photos; «الرسايل»; «رد على العميل» field with a filled «ابعت الرد»; a fixed bar with
the green «رد على واتساب» (336 × 48), «اعملها تاني», «رجّع فلوس» (Management, Finance) and the link «اقفلها من غير إجراء».
Operations' panel: 1 041 px in a 505 px scroll area (2.1 screens; the bar stays). Reached in 2 taps («المزيد», then it) or
1 from «اليوم» when there is one.

### «حسابات العملاء»

One help line («اللي طلب من غير حساب تلاقيه في «كل الطلبات».»), a search, «معروض ١٣ من ١٣», then one card per account,
newest account first: initial, name, mobile and email on one line, order count and total, «عنده حساب من …», the wallet
line when there is credit («المحفظة: ‏١٠٠ ج.م.‏ الموبايل لسه ماتأكدش + ‏١٠٠ ج.م.‏ زيادة في تحويل الطلب رقم ١٠٠٥»), and
buttons «طلباته», «ضيف أو صحّح الرصيد», «رابط تغيير كلمة المرور» (Management); «طلباته» only for the others.
Height: 3 208 px = 4.1 screens (Management), 2 222 (Operations), 2 549 (Finance) for 13 accounts. Rows without orders
come first (newest accounts). The wallet form (`23-wallet-form`): «زوّد الرصيد» / «نقّص الرصيد», amount, reason,
«احفظ الرصيد»: as approved.

### Overlap: «اليوم», «الإنتاج», «كل الطلبات»

- Management's «اليوم» holds 19 "needs you" cards; «تحويلات مستنية مراجعة» is the 14th (`raw/t1.js` run). It opens
  «كل الطلبات» filtered on "not paid", which also shows cancelled orders (6 rows, 2 cancelled; `raw/jobs-sara-360-ar.log`).
- The same orders carry three names: «طلبات جديدة ١٠ — لسه ما بدأش فيها شغل» («اليوم»), chip «جديدة» («كل الطلبات», where
  it also covers unpaid orders and a remake), «مستني يتبعت» («الإنتاج» and the payment box).
- Shipping can start from «الإنتاج» (the gather card, 6 165 px down its page) or from «كل الطلبات»; both end in the same
  panel with the same fields (`17-ship-from-production-opens-panel`).
- "The orders that need me" exist only on «اليوم» cards and «الإنتاج» groups; «كل الطلبات» opens on all 33, newest first,
  for every role.

---

## 4. Findings

| id | screen / part | kind | what (one line) | evidence | roles | severity | effort | changes what he approved? | proposal |
|---|---|---|---|---|---|---|---|---|---|
| OR-01 | Order panel, payment box (paid) | wording | Every paid order says «الطلب مستني يتبعت» whatever its stage, delivered and shipped included, and «ميعاد التوصيل بيتحسب من الدفع: الجمعة، ٤ ديسمبر» reads as if 4 Dec were the payment day (it is the delivery day; 1008 was paid 28 Nov). | all 24 paid panels in `raw/s1-mona-360-ar.log`; `03-order-panel-8pieces-full`, `03b-order-panel-delivered-full`; `i18n.js:2358`, `admin.js:2715` | Mgmt, Finance, Ops | high | small | no | Drop «الطلب مستني يتبعت»; say the day plainly: «اتدفع ٢٨ نوفمبر · ميعاد التسليم الجمعة ٤ ديسمبر». |
| OR-02 | Order panel, actions | reorder | The red main button is «سجّل إنه اتشحن» on every unshipped order (unpaid, in review, pieces at printers); the server then refuses. Unpaid orders show two red buttons. The four shipping fields (335 px) show in every state, greyed for Finance. | `02-order-panel-unpaid-check-full`, `03-order-panel-8pieces-full`, `04c-order-panel-finance-full`; job J9 `raw/jobs-ahmed-360-ar.log`; `admin.js:2941-2960` | Ops, Mgmt, Finance | high | medium | touches #67 small call A (29 Nov, "one side panel with all its real buttons"): every button stays, each shows only in the state where it works | One main action by state and role: unpaid → «سجّل تحويل وصل» (Finance, Mgmt); every piece checked → shipping fields open with «سجّل إنه اتشحن»; shipped → «سجّل إنه اتسلّم»; otherwise none. Finance never sees the shipping fields. |
| OR-03 | Rows, panel head vs chips, search, «اليوم» | merge | Two sets of stage words for one order: rows and panel use «جديدة / قيد التنفيذ», chips and search use «جاهزة للشحن»… POD-1021 is «جاهزة للشحن» in search and «قيد التنفيذ» once opened; «جديدة» covers unpaid, paid-waiting and a remake. | search answer text in `raw/jobs-ahmed-360-ar.log` (O1) and `11b-panel-says-in-production`; `admin.js:2645-2647` vs `admin-order-filters.js:177-184` (its comment says stageOf is "for a row's pill") | all | high | small | no | Use the chips' stage (stageOf) on rows and in the panel head, in both languages. |
| OR-04 | Order panel after a cancel or refund request | state | A cancel by Operations or a refund by Finance goes to «الموافقات», but the order then shows nothing: head still «جديدة / مدفوع», «إلغاء الطلب» and «سجّل استرجاع فلوس» still live; the job can still be sent to a printer meanwhile. | `15-ops-cancel-sent` (message once); reopened: `raw/t3.js` run, "mentions waiting: false" for 1013 and 1016 | Ops, Finance, Mgmt | high | medium | no | A line at the top «مستني موافقة الإدارة: إلغاء، أحمد، ٤ ديسمبر» with «اسحب الطلب»; the button hidden meanwhile; the same tag on the row and the job in «الإنتاج». |
| OR-05 | «اليوم» (Finance, Mgmt), «كل الطلبات» | state | A cancelled, paid order that still owes money is found nowhere: no card, chip or filter; the only sign «لسه لازم يرجع: ‏٤٨٠ ج.م.‏» is at the bottom of its panel (y 1357, 2nd screen). | `admin-today.js:117` (Finance's cards); job J7; `process-order.md` §7 line 11 | Finance, Mgmt | high | small | no (adds a card: see question 2) | Card «فلوس لازم ترجع (N)» on «اليوم» opening a chip «لازم يرجع»; the line at the top of the panel. |
| OR-06 | Payment box, transfer picture | standardize | The screenshot opens in its own viewer (no ✕, no title, no arrows); phone Back and Escape close the order under it and leave the picture on screen. | `05-transfer-picture-open`, `06-transfer-picture-after-back`; tested both ways (`raw/t2.js`); `admin.js:3206-3210` vs the shared viewer `admin.js:2593-2640` | Finance, Mgmt | medium | small | no | Use the shared picture viewer (✕, arrows, Back closes it first). |
| OR-07 | Order panel, cancelled order | reorder | A cancelled order opens on the payment box «العميل لسه ما رفعش صورة تحويل… سجّلها من هنا برضه» with a live amount field (Finance), and the cancel notice is the last part (y 1352). Finance also sees an empty white box. | `04-order-panel-cancelled-finance-full`, `04b-order-panel-cancelled-ops-full` | Finance, Ops, Mgmt | medium | small | no | Cancelled: the cancel notice first (who, when, why, what is owed), payment as one read-only line, no shipping part. |
| OR-08 | «كل الطلبات», default view | disclose | Every role opens on all orders, newest first: 13.7 phone screens, 2 to 3 rows per screen; finished and test orders first; the Today card's "not paid" filter includes cancelled orders. | `01-orders-list.m360.ar`, `raw/s1-*.json` row heights; `raw/jobs-sara-360-ar.log` (6 rows, «اتلغت ٢») | all | medium | medium | no (see question 1) | A first chip per role: Finance «فلوس محتاجاك» (to check, part paid, to refund); Ops «جاهزة للشحن / متأخرة»; Mgmt «محتاجاك»; «الكل» one tap away. "Not paid" leaves cancelled orders out. |
| OR-09 | «كل الطلبات», filters | state | Filters stay after you leave: a Today card's filter, «طلباته» or a header search keeps the list filtered (one order, «فلاتر أكتر» open) when you come back by the bar; Finance had to tap «شيل الفلاتر» before the next job. | `10-filters-kept-from-today`, `10b-search-leaves-list-filtered` (second way, `raw/s8.js`), `26-customer-orders-from-account`; `admin-order-filters.js:4-6` (kept per tab) | all | medium | small | no | The bar and menu open the list clean; a filter set from elsewhere shows as one chip «من: تحويلات مستنية مراجعة ✕». |
| OR-10 | Payment box, result | state | After recording a payment the result («اتسجل. لسه فاضل ‏١٢٥ ج.م.‏», «اتبعت للإدارة توافق…») is written beside the shipping buttons, 1 336 to 1 560 px down, out of sight. | `07-payment-recorded-result`; `raw/jobs-sara-360-ar.log` (y values); `admin.js:3251-3254` | Finance, Mgmt | medium | small | no | Show it in the payment box itself (or the shared toast with Undo where allowed). |
| OR-11 | Payment box, part paid | wording | A part-paid order with a screenshot is titled «الدفع: العميل لسه ما رفعش صورة تحويل» right above that screenshot. | `16-partial-paid-title-says-no-screenshot`; `admin.js:2651-2658`, `2725` | Finance, Mgmt, Ops | medium | small | no | Title for part paid: «اتدفع جزء: وصل ‏٤٠٠‏ من ‏٥٢٥ ج.م.‏، فاضل ‏١٢٥‏». |
| OR-12 | Order panel, length and order | reorder | 2.1 to 3.1 phone screens in every state, same order whatever the state; the five-box timeline (233 px) repeats the head; «الإشعارات: مفيش» on every order; cancel and notes at 1 600 to 2 070 px. | table in §3; `02-…-full`, `03-…-full` | all | medium | medium | no | Order the parts by state (what's next first); timeline as one line; «الإشعارات» folded; address and phone together. Target about 1.5 screens. |
| OR-13 | Order panel vs «الإنتاج» vs «اليوم» | merge | One group of orders under three names and counts: «طلبات جديدة ١٠» («اليوم»), «جديدة ١٠» (chip, also unpaid and a remake), «مستني يتبعت ٩» («اليوم»), «مستني يتبعت» («الإنتاج»). | `raw/t1.js` run (Today cards); chips in `raw/s1-mona-360-ar.json` | Mgmt, Ops | medium | medium | «طلبات جديدة» card wording is approved (#240 C2, 3 Dec): changes it | One set of names from the work order (مستني الدفع، مستني مراجعة، مستني يتبعت، عند المطابع والورش، رجعت ومستنية الفحص، جاهزة للشحن…) for cards, chips and pills. |
| OR-14 | «مشاكل العملاء» → order | shorten | «افتح الطلب» in a problem closes the problem and jumps to «كل الطلبات»; Back closes the order and leaves you on the list; the problem is 3 taps away. | `21-order-opened-from-problem`; `raw/s4.log` | Ops, Mgmt | medium | small | no | Open the order panel over the problem; its ✕ returns to the problem. (Back between screens is card 13 e, in flight.) |
| OR-15 | Order panel, customer contact | other | No WhatsApp to the customer from an order (only a phone link), though the panel itself says «ابعتله رقم التتبع واتساب أو تليفون»; the problem panel has a ready WhatsApp link. | `02-…-full` (hint); `grep wa.me public/js/admin*.js` (none in the order panel); `admin-problems.js:58` | Ops, Mgmt | medium | small | no | «واتساب العميل» next to the phone, with a ready text (tracking number once shipped), as in «مشاكل العملاء». |
| OR-16 | «كل الطلبات» + header | merge | Two search boxes on one screen (header and list); the header one jumps here and fills the list one. | `01-orders-list.m360.ar`, `08-orders-list.d1366.ar` | all | low | small | follows #67 "one search box on every screen" | On «كل الطلبات» the header box is the list's search; drop the second box. |
| OR-17 | Dialogs, messages | wording | The order number written five ways: «POD-1013» (rows), «١٠١٣» (cancel and refund dialogs), «⁦#POD-1013⁩» (approval messages), «#١٠٠٥» (WhatsApp text), «الطلب رقم ١٠٠٥» (wallet line). | `raw/jobs-*.log` dialog texts; `raw/s4.log`; `22b-customers-list` | all | low | small | his rule «POD-1004» (#77, 29 Nov) | «POD-1013» everywhere, including the customer's WhatsApp text. |
| OR-18 | Payment box, more than due | wording | The "are you sure" dialog for 800 on 675 says «الزيادة هتتحفظ رصيد للعميل. ده صح؟» but not that it waits for Management (the hint above said so). | `raw/jobs-sara-360-ar.log` F3 | Finance | low | small | no | Add «ومش هيتحسب غير لما الإدارة توافق». |
| OR-19 | Payment box, Operations | wording | Operations reads «لو الفلوس وصلتك من غير صورة، سجّلها من هنا برضه» but has no field to do it. | `04b-order-panel-cancelled-ops-full`; `admin.js:2726` (shown regardless of `may`) | Ops | low | small | no | For Operations: «لسه ما اتدفعش. المالية بتأكّد الدفع.» |
| OR-20 | Order panel, English | fault | The confirmation line runs together: «EGP 375 · confirmed by 4 · سارة Dec 2026». | `13-order-panel-unpaid-first.m360.en`; `admin.js:2706`, `i18n.js:2356` | Mgmt, Finance (English) | low | small | no | Isolate the name (`<bdi>`). |
| OR-21 | «الموافقات» for an extra payment | shorten | Management finds the 800-on-675 approval on the 4th screen of «الموافقات» (y 3 258), not from the order; the order only says it waits. | `12-approvals-extra-payment`; `raw/jobs-mona-360-ar.log` M2 | Mgmt | low | medium | touches #30 C2 (28 Nov, waits in «الموافقات»): it still waits there | Management also sees «وافق / ارفض» in the order's payment box. |
| OR-22 | Order panel, phone; problem panel | standardize | Tap targets below the 44 px rule: the phone link 89 × 27 (every order), «افتح الطلب» 69 × 32 and the phone 89 × 32 in a problem. | `raw/s1-mona-360-ar.json` ctrls; `raw/s4.log` | all | low | small | rule of 29 Nov (44 px) | 44 px high. |
| OR-23 | «كل الطلبات», end of the list | move | «إشعارات الطلبات» (a setting) sits under the 33 orders (y 10 423). | `raw/s1-mona-360-ar.json` inv; `public/admin.html` (`#notify-card` in `#tab-orders`) | Mgmt | low | small | no | Move it to the settings screens. |
| OR-24 | «حسابات العملاء» | disclose | Each of 13 rows carries «ضيف أو صحّح الرصيد» and «رابط تغيير كلمة المرور» (rare actions), rows with no orders first; 4.1 screens. | `22b-customers-list` | Mgmt | low | small | no | Rows: name, mobile, orders, credit; tap opens the account with the rare actions; sort by last order. |
| OR-25 | «مشاكل العملاء» panel | standardize | Two filled reply buttons: «ابعت الرد» (shows on the order page) and the green «رد على واتساب» (the approved main one). | `raw/s4.log` controls | Ops, Mgmt | low | small | keeps #90 (30 Nov): WhatsApp stays the main action | «ابعت الرد» as a plain button. |
| OR-27 | Header search results, phone | fault | At 360 the result row is cut: the mobile loses its first digit («1000000107») and the stage pill is out of the box, so the stage cannot be read. | `11-search-says-ready` | all | low | small | no | Let the result row wrap to two lines at 360. |
| OR-26 | «كل الطلبات», "couldn't load" | state | A failed answer leaves empty chips and no rows, with only a passing toast; on a reload once the whole page was blank, with no menu. | `18-orders-answer-fails-abort`, `18-orders-answer-fails-500`; raw `s5-failed.png` | all | low (already a design task) | small | card 13 c (4 Dec, yes to designing it): evidence for it, not a new ask | As card 13 c: «ما عرفناش نجيب الطلبات» with «حاول تاني» in the list. |

Count: high 5, medium 10, low 12 (OR-27 is listed before OR-26, ordered by severity).

---

## 5. What works well and must stay

1. **From a WhatsApp code to the order in 2 taps.** The header search finds «POD-1021», «1016» or a mobile and opens the
   order's panel directly (J1).
2. **The payment box's own words.** The live hint under the amount says exactly what will happen for full, less and more
   («أقل من المطلوب: هيتسجل ‏١٠٠ ج.م.‏، وفاضل ‏١٢٥ ج.م.‏ على العميل…»); the confirm dialog repeats the amount on its
   button («أيوه، وصل ‏٣٧٥ ج.م.‏») and asks where the money arrived. Placeholder shows what is still due.
3. **Refusing what cannot be done, with the reason.** «لسه ما خلصش: تيشيرت كلاسيك (في الانتظار). بيتشحن لما كل قطعة ترجع…»;
   a refund above what is left is refused in the form; no tracking number asks first.
4. **The problem panel's shape.** The approved design beside the customer's photos, the 7-day line, and a fixed action bar
   with «رد على واتساب» and a ready message: the model the order panel could follow (OR-02, OR-12).
5. **Roles see only their part.** Operations sees no amounts or invoice; Finance cannot ship; Management alone takes back a
   recorded payment or refund; the wallet form with «زوّد الرصيد» / «نقّص الرصيد» and a reason. The filtered-empty line
   with «شيل الفلاتر».

---

## 6. Questions only the owner can answer

(Checked against `decisions-digest.md`: none of these has an answer there.)

1. Should «كل الطلبات» open, for each role, on "what needs you" (Finance: money to act on; Operations: ready to ship and
   late), with «الكل» one tap away? **Recommend yes** (OR-08).
2. Should a cancelled order that was paid show on Finance's and Management's «اليوم» as «فلوس لازم ترجع» until the refund
   is recorded? **Recommend yes** (OR-05).
3. Should the order panel show the shipping fields and «سجّل إنه اتشحن» only once every piece is checked, with the payment
   as the main action while unpaid? It keeps every button of #67, each in its own state. **Recommend yes** (OR-02).

---

## 7. Ways to reorganize this part

**A. The panel follows the state (smallest change).** A top block "what's next" with one main action for this role in this
state (record payment / waiting for printers, with the piece summary of the approved spec / ship / delivered / refund owed /
waiting for Management); then the order's facts; then history (timeline line, notes, notifications) folded. Saves: ship
(J8) 2 scrolls → 0; cancel and refund (J6, J7) 2 to 3 scrolls → 0 or 1; payment result always seen (J2 to J5); panel about
1.5 screens instead of 2.1 to 3.1.

**B. «كل الطلبات» as each role's work list.** A first chip per role (OR-08), one set of stage names shared with «اليوم» and
«الإنتاج» (OR-03, OR-13), filters that do not stick (OR-09), «لازم يرجع» and «مستني الإدارة» as chips. Saves: Finance
from «اليوم» to the right order: no cancelled rows, no «شيل الفلاتر» (J7: 8 → 7 taps, no hunt for the order at all, which
today has no way in); every role sees the same name for the same order on every screen.

**C. One order, opened over wherever you are.** The order panel opens over «مشاكل العملاء», «حسابات العملاء», «الإنتاج»
and «اليوم» and its ✕ returns there; WhatsApp to the customer from the order (OR-15); Management's approvals for that order
inside it (OR-21, OR-04). Saves: problem → order → back to the problem 3 taps → 1 (J12); Management's extra-payment
approval 2 taps + 2 scrolls → 1 tap from the order (J4); customer → order → back 1 tap instead of leaving the dashboard (J13).
