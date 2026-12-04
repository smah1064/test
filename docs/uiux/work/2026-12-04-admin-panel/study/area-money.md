# Area MO (money): daily money and what we owe

Task 2026-12-04-admin-panel. UX designer, 4 Dec 2026. Code at commit `f62fd22`. Local copy of the final golden data
(port 4416, a copy of `golden` made for this study only). Pictures: `shots/money/`. Walk scripts and step logs:
`/tmp/claude-0/s/648517087483/scratchpad/admin/money/` (`walk-fin.js`, `walk-2.js`, `log-fin.txt`, `log-2.txt`).
"pic NN" = `shots/money/NN-*.webp` (each was looked at; the 360 ones are 360 × 780 unless the name says otherwise).
Every job was done with real taps (`locator.click`) at 360 × 780. Counting rules: a tap is a tap on the screen, and
choosing from a list counts as 2. A screen is a new screen, panel, sheet or dialog. A scroll is counted when the next
control was outside the visible part of the screen.

## 1. What I covered, and what I could not

| Screen / part | Roles walked | 360 | 1366 | English | States seen |
|---|---|---|---|---|---|
| «الحسابات» › «الأرباح والطلبات» | Finance, Management | yes | yes | yes (360) | filled; custom range typed backwards; reopened on the last tab used; link to unpaid orders |
| «الأسعار والتكاليف» | Finance, Management | yes (row open, cost typed, sent) | yes | no | filled; edited; sent for approval |
| «المصروفات» | Finance | yes (form, comma amount, sent, my requests) | atlas | no | form; "1,5" typed; sent and waiting; list |
| «إعدادات التوصيل والدفع» | Finance (delivery only), Management (both) | yes | atlas | no | proposal waiting; Management's save |
| «الإحصائيات» | Operations, Finance, Management | yes | yes | yes (360) | this month; last 3 months; could not load |
| «الموردين والمطابع والورش»: the list | Finance, Management | yes | yes | yes (360) | filled; no match; filter kept from the last visit; could not load |
| One supplier (statement, return or discount, period) | Finance | yes | atlas | yes (360) | filled; period typed backwards |
| One printer or workshop (price list, jobs, statement, edit, new price) | Finance | yes | yes | atlas | filled |
| Purchase bill | Finance | yes (saved, on credit) | yes | no | empty; filled; saved |
| Bill reader | Finance | yes | no | no | not set up (no service key in the lab: it answers «لسه مش متظبطة») |
| Payment to a printer or workshop | Finance | yes (more than owed and over the limit, then the right amount) | no | no | warning; saved |
| Matching their invoice | Finance | yes (more than our jobs, disputed, saved) | yes | no | open; difference; dispute; saved |
| A job with no price | Finance | yes | no | no | dialog; saved |

**Not covered, and why.**
- The "could not load" state of «الأرباح والطلبات»: the screen reopened on the last tab I had used («التوصيل»), so the
  failing call never ran. Not seen.
- The loading state: the local copy answers too fast to see it.
- A long list: the data has 10 accounts and 121 products. The product list was seen at 121 rows; the accounts list
  was never seen past 10.
- The bill reader reading a real bill: it needs a paid outside service (lab README).
- Management approving Finance's expense: I only checked that the card arrives in «الموافقات» (area AD covers it).
- «الإحصائيات» › one product and one printer or workshop: not opened.
- Text that offers cash on delivery: none on these screens. I searched `i18n-admin-accounts.js`,
  `i18n-admin-finance.js` and `i18n-admin-stats.js`, and the walks showed none.
- My own writes changed some numbers between pictures (a bill, a payment, a matched invoice, a job price). Each
  picture is cited for what it shows, not for its totals.

## 2. The jobs

| Job | Role | Taps | Screens | Fields typed | Must remember / look up | Exceptions walked | The hard spot |
|---|---|---|---|---|---|---|---|
| J1 See what was paid and what is unpaid | Finance | 1 (bar), +1 to the unpaid list | 1 (+1) | 0 | nothing | the unpaid link | The first figure shows only at 490 px, under two rows of tabs and a note (pic 01). The link says 5 unpaid orders and opens a list of 7 (pic 02). |
| J2 Record an expense | Finance | 8 | 2 | 2 (date already filled) + type + place | where it was paid from (the default is «مش من الخزنة والبنوك») | "1,5"; no place picked | "1,5" was sent as 1.50 EGP with no question (pic 04). If no place is picked, the expense touches no cash place. |
| J3 Change a product's cost | Finance | 4 | 2 | 4 (search + 3 boxes) | the printer's or workshop's real price, which is on another screen | — | Up to 6 boxes per product. «سعر المطبعة/الورشة» here is an estimate, not the price list (pic 12, log-fin F3). |
| J4 Propose a delivery price | Finance | 3 | 2 | 1 | — | waiting proposal | Clear (pic 23 shows the waiting proposal with «اسحب الطلب»). |
| J5 Record a purchase bill (one stock line, on credit) | Finance | 9 | 3 | 3 (+ date filled) | the bill number; which of 33 stock items matches the bill's wording | — | The form is 2,172 px (2.8 screens). The item is a 33-row drop-down plus a second «الصنف» box (pic 05). |
| J6 Pay a printer or workshop | Finance | 4 | 3 | 2–3 | which invoice or jobs the money is for | more than owed, over the limit | Good: the dialog says which jobs it settles and what is left. The limit warning sits below the fold (pic 06). |
| J7 Match their invoice that is more than our jobs | Finance | 6 | 4 | 2 (period left as last month) | the invoice's period | a difference of 850; dispute | It ticks last month's jobs only (4 of the 7 this month), and the save button is ready before any figure is typed (pic 07, 08). |
| J8 Price a job sent with no price | Finance | 6 | 4 | 1 | the price they will charge | — | Reached through a chip, then the account, then the job row. «اليوم» has a tile for it. |
| J9 Record a return or discount from a supplier | Finance | 4 to open | 3 | 2–4 | what came back | — | «بضاعة رجعت» lists all 33 stock items, not this supplier's (pic 15). |
| J10 A statement for another period | Finance | 6 | 3 | 2 | the dates | typed backwards | A clear error (log R3). Good. |
| J11 Which printer or workshop is late | Operations | 3 | 2 | 0 | — | last 3 months | The list starts at 1,534 px (2 screens down). The page is 6,112 px (7.8 screens) for 3 months (pic 17; log-2 O1). |
| J12 Change the payment hold (hours) | Management | 4 | 2 | 1 | — | — | Under «الحسابات» › «الإعدادات», below delivery prices: 4 scrolls (pic 18). |
| J13 Approve Finance's expense | Management | 2 to «الموافقات» | 2 | 0 | — | — | Not counted further (area AD). |

## 3. Screen by screen (phone numbers from the atlas, Finance and Management, Arabic)

Numbers: height in screens of 780 px · things to tap in the first screen · main-action buttons · smallest tap target.

- **«الحسابات» › «الأرباح والطلبات»** · 3.98 screens (Finance), 3.83 (Management) · 20 · 0 · 44 px. In order: title,
  lead, «البيع والمصاريف» with 4 tabs, «الدفاتر» with 3 tabs and «المزيد», for Finance a note on approvals (about
  90 px), 5 period chips, two tiles («اتدفع الشهر ده», «لسه ما اتدفعش» with «شوف الطلبات دي»), «المبيعات والربح» (sales,
  unpaid, cost of products and making, courier cost, gross profit «تقريبي», returned pieces, expenses, losses, net
  profit «تقريبي», the approximate note with «سجّل التكاليف»), «حسب المنتج», «الهدايا اللي اتبعتت», «الطلبات» (one row
  per order with value and profit), «نزّل ملف إكسل». At 1366: 2.55 screens; row 1 says «الأرباح والطلبات · الأسعار
  والتكاليف · المصروفات · أسعار التوصيل», and row 2 (Finance) has 5 book tabs.
- **«الأسعار والتكاليف»** · 5.87 screens · 32 · 0 (the Save bar shows when something is typed) · 44 px. Search; the
  courier's usual cost; 13 group chips (they run sideways); a help line; 121 rows that open one at a time (selling price
  and extra side, which Finance cannot edit; then blank, printer's or workshop's price for the first side, each extra
  side, embroidery, packaging and other; the profit per piece). At 1366: a 9-column table, 6.17 screens, 242 fields,
  310 targets under 44 px (pic 12).
- **«المصروفات»** · 1.06 screens · 21 · 1 («سجّل مصروف») · 44 px. Period chips, the button, the period's total, the
  rows (each with «حذف» or «اسحب الطلب»). The form: a «جديد» banner about «طباعة» with a button, date, amount, type
  (14), description, paid from (pic 03).
- **«إعدادات التوصيل والدفع»** · Finance: 1.29 screens, only delivery prices, «ابعت للموافقة». Management: 2.02
  screens, 2 main buttons (two «حفظ»): delivery prices; transfer details (wallet, InstaPay, hold hours); who confirms
  transfers. The tab reads «التوصيل» (Finance, phone), «أسعار التوصيل» (Finance, 1366) and «الإعدادات» (Management).
- **«الإحصائيات»** · 6.9 screens (Finance, Management), 5.5 (Operations) · 13 · 0 · 44 px. A lead; 6 period chips;
  Excel; tiles (orders, work orders, products, pieces, then for money roles sales, «المكسب (بعد التكاليف)» «تقريبي»,
  average order); late to customers; late at printers and workshops; complaints; remade; the approximate note; five
  lists; one card per printer or workshop. At 1366: 2.32 screens.
- **«الموردين والمطابع والورش»** · 3.91 screens · 16 · 1 («فاتورة شراء») · 32 px (7 under 44). A lead of three lines,
  4 tiles (2 × 2), search, 6 chips (run sideways), «فاتورة شراء», «مورد جديد», then 10 rows mixing suppliers and
  printers and workshops: name, a kind tag, last activity, balance, state («متأخر … يوم», «مستحق …», «خالص», «مدفوع
  مقدّم»), «كشف حساب» and «ادفع». «ⓘ حدود الموافقة» at the end (pic 09, 10).
- **One supplier** · 2.02 screens · 19 · 1 («فاتورة جديدة») · 32 px. Back; name; tag; mobile and credit days; 4
  buttons; 4 tiles; statement (4 period chips, print, WhatsApp, Excel, running balance); unpaid bills with «ادفع»;
  «أسماء الأصناف عند المورد ده»; the limit.
- **One printer or workshop** · 3.99 screens · 14 · 1 («سجّل فاتورتهم») · 32 px (10 under 44). The same head; tiles;
  «قايمة أسعارها» with «سعر جديد»; «شغل اتبعتلها» (jobs, tags «عندها» / «رجعت» / «من غير سعر: حدده»); the statement;
  «فواتير لسه ما اتدفعتش كلها», which lists jobs (pic 13).
- **Purchase bill** · 2.8 screens (2,172 px) · reader buttons first («صوّر الفاتورة» is the red main button), then the
  supplier, number, date, a line (stock item drop-down, «الصنف» text, quantity, unit, unit price, total, «ده أصل
  (ماكينة)», «نوعها»), «سطر تاني», the total, «هتدفعها إزاي؟» (3 ways), a note, «إلغاء» / «احفظ الفاتورة» (pic 05).
- **Matching their invoice** (a sheet) · their number, date, jobs from … to …, their total, a photo; the jobs ticked;
  a comparison line; when different, three ways; «لما تحفظ»; «احفظ وطابق N شغلانات» (pic 07; log-fin F7).
- **Payment** (a dialog) · amount, paid from, date, reference, note; «بتتخصم من (الأقدم الأول)», after the payment,
  the limit warning (pic 06).

## 4. Findings

| id | screen / part | kind | what (one line) | evidence | roles | severity | effort | changes what he approved? | proposal |
|---|---|---|---|---|---|---|---|---|---|
| MO-01 | «المصروفات» › form | fault | "1,5" typed as an amount was sent for approval as 1.50 EGP, with no «قصدك ١٫٥٠ ج.م.؟». His rule of 29 Nov (#76 C2) is broken. | pic 04 (the toast «مصروف جديد: ١٫٥٠ ج.م.»); log-2 R2 (the list shows «١٫٥٠ ج.م.» waiting); `public/js/admin-accounts.js:1065` uses `H.numValue` without the comma check that payments use (`public/js/admin.js:2786` `commaSure`). Also check the price, cost and delivery boxes, which go through the same `H.checkNum` (not tested). | Finance, Management | high | small | no | Ask «قصدك …؟» before saving, as the payment dialogs do, on every money box in «الحسابات». |
| MO-02 | «الأرباح والطلبات» › sales | wording | «١١ طلب مدفوع، ١١ قطعة» counts order lines, not pieces. The rows below sum 100 pieces (57 + 40 + 2 + 1), and «الإحصائيات» says 107. | atlas `finance/360/ar/27-accounts` (lines at y 693 and 1496–1754); `src/accounting.js:484` (`t.items += o.items…length`); stats dump `10-stats` | Finance, Management | high | small | no | Count the quantities, or say «١١ منتج في ١١ طلب». The same count must match «الإحصائيات». |
| MO-03 | «الأرباح والطلبات» › losses | fault | «أصناف مخزون هالكة أو ناقصة: −٧١١» makes the net profit larger (13,320 + 98 − 300 + 711 = 13,829). A count's surplus shows as profit, against W-79 (3 Dec). | atlas `27-accounts` (y 1175–1236); `verify/process-stock-money.md` part 3 item 1 (`src/accounting.js:518-520`) | Finance, Management | high | medium | no | Already sent for routing by the check; keep it in the proposal as a "before" picture. The line should never add to profit, and a first count stays out. |
| MO-04 | «الموردين والمطابع والورش» › chips | state | The chip chosen last time stays on when the screen is opened again, and on a phone it sits out of sight (x = −398). The list shows 6 of 10 accounts with nothing saying it is filtered. | pic 09; log-2 R1 («chip pressed on return: متأخر ٦ … rows=6»); first seen as a fault in F9 (the supplier «مورد التغليف» was "missing") | Finance, Management | high | small | no | Open on «الكل» each time, or slide the chosen chip into view with «شيل الفلتر» and "6 of 10" above the rows (as «كل الطلبات» does). |
| MO-05 | «الأسعار والتكاليف», a house's «قايمة أسعارها», the product editor | rename | «سعر المطبعة/الورشة» names two things: an estimate typed per product in «الأسعار والتكاليف» (it feeds profit) and the real price on the printer's or workshop's price list (it goes on their account). Neither screen says which is which or shows the other. The selling price is also in two places (the product editor says «نفس الحسابات ← الأسعار»). | pic 12 and log-fin F3 (the row's labels «سعر المطبعة/الورشة (أول وش)»), pic 13 («قايمة أسعارها»); `i18n-admin-products.js:149`; `fin.hp.note` | Finance, Management | medium | medium | no | Call the product's one «تكلفة المطبعة/الورشة المتوقعة» and show beside it, read only, the price each printer's or workshop's list gives, with a link. Selling prices: one place to edit, and the other shows them read only. |
| MO-06 | «الأرباح والطلبات» › «شوف الطلبات دي» | state | The tile says 5 unpaid orders (2,825) and the link opens «كل الطلبات» showing 7. | pic 01, 02 («ظاهر ٧ من ٣٣ طلب») | Finance, Management | medium | small | no | Open exactly the orders counted (the same period, paid state), and say so in the filter line. |
| MO-07 | Matching their invoice | shorten | The period starts as last month (1–30 Nov), so this month's jobs are not ticked (4 jobs ticked, 350, against 787 owed and 7 sent this month). The red «احفظ وطابق ٤ شغلانات» is ready before any number is typed. | pic 07; log-fin F7 (defaults, «فاتورتهم ١٬٢٠٠ · شغلنا المتعلّم ٣٥٠ · الفرق ٨٥٠») | Finance, Management | medium | small | no | Start the period at the oldest unmatched job and end it today. Keep the save button inactive until the number and total are typed. |
| MO-08 | One printer or workshop › «عدّل البيانات» | move | A printer's or workshop's name and numbers «بتتغير من «المطابع والورش»», a screen Finance cannot open (no `houses.view`). Its credit days and price list are here. One printer or workshop is kept on two screens in two menu groups. | pic 14; `src/roles.js:73` (Finance's ticks); `i18n-admin-finance.js:313` | Finance | medium | medium | no | Show the details read only on the account, with one "edit" that opens the same form for whoever may change it. Long term: one record, two views. |
| MO-09 | «المصروفات» › «اتدفع من» | other | The default is «مش من الخزنة والبنوك». An expense sent without picking a place moves no money, and someone must remember to mark it paid later. | log-fin F2 (choices), log-2 R2 (sent with no place); `public/admin.html` `#exp-place` first option | Finance, Management | medium | small | no | Make the person choose (no default), or default to the place used last. |
| MO-10 | «المصروفات» › types and hint | wording | «مرتبات» is an expense type anyone with expenses may pick, while payroll is Management's own book (D-7). The empty hint says «سجّل الإيجار والإعلانات والمرتبات». «إعلانات» shows as «تسويق وإعلانات» in «طلباتي للموافقة». | log-fin F2 (14 types); pic 04 («مرتبات»); `i18n-admin-accounts.js:143`; log-2 R2 («القسم: تسويق وإعلانات») | Finance | medium | small | no | Take «مرتبات» out of the list for anyone without payroll; drop it from the hint; one name for the advertising type. |
| MO-11 | «الإحصائيات» and «الأرباح والطلبات» | merge | Sales and profit are on both screens with different words («إجمالي الربح» / «المكسب (بعد التكاليف)»), different period chips (5 against 6) and different counts: «الإحصائيات» shows 16 orders (all not cancelled) beside sales of the 11 paid; its average order 1,701.82 = 18,720 / 11. | atlas dumps `10-stats`, `27-accounts`; log-2 E1 | Finance, Management | medium | medium | no | Let «الإحصائيات» keep counts, lateness and trends, and link «الأرباح والطلبات» for money. Or use the same words, chips and base on both. |
| MO-12 | «الإحصائيات» on a phone | disclose | 5.5 to 6.9 screens (7.8 for three months). The lateness of printers and workshops, Operations' reason to open it, starts 2 screens down. | atlas metrics (`stats` 360); pic 17; log-2 O1 (y = 1,534; page 6,112) | Operations, Management | medium | medium | no | Tiles first, then a row of the five lists as one-line summaries that open each; the printers' and workshops' lateness as one of the first lines. |
| MO-13 | «الحسابات», row 1 | move | Set-once parts sit among daily ones: «الإعدادات» (transfer details, hold hours, delivery prices) beside «الأرباح» and «المصروفات»; «الأسعار والتكاليف» is opened only when a cost changes. One part has four names: «التوصيل», «أسعار التوصيل», «الإعدادات», «إعدادات التوصيل والدفع». | atlas `27`, `30`, `41`, `44` (tab labels); log-2 D1, E1; pic 18 | Finance, Management | medium | medium | **changes what he approved** (the four daily parts of «الحسابات», #67 small calls C and F, 29 Nov) | Row 1: «الأرباح والطلبات», «المصروفات»; prices and settings at the end or under «الإدارة والإعدادات»; one name in every place. |
| MO-14 | «الحسابات» (Finance) | disclose | The approval note (about 90 px) repeats on every part. With two tab rows, the first money figure starts at 490 px of 780. | pic 01; atlas `27` (y 330, 500) | Finance | low | small | no | Put it behind «ⓘ», as «ⓘ حدود الموافقة» is on the payables screens. |
| MO-15 | «الموردين والمطابع والورش» on a phone | reorder | 4 tiles, a 3-line lead, chips and two buttons come before the first account (at about 630 px). Every row has «ادفع», even «خالص» and «مدفوع مقدّم». The rows are not in an order a person can read (not by amount, not by due day). | pic 09, 10; atlas `36-parties` (y 641–2823) | Finance, Management | medium | small | no | Sort by what is due first (late, then due soon); show «ادفع» only when we owe; fold the lead; tiles in one row. |
| MO-16 | «الموردين والمطابع والورش» › kind tag and chip | wording | «مورد (خامات سادة ومستلزمات إنتاج وتغليف)» on every supplier row and on its chip. It is long and cut off at 360. | pic 09 (the tag is cut), pic 10; `i18n-admin-finance.js:18,26` | Finance, Management | low | small | no | «مورد» on rows and chip; what they sell is already the small line under the name. |
| MO-17 | Purchase bill | wording | The first field is «المورد أو المطبعة/الورشة», but only suppliers are offered (printers' and workshops' invoices are matched on their account, #240). | pic 05; log-fin F5 (4 choices, all suppliers); `public/js/admin-finance.js:1404` | Finance, Management | low | small | no | «المورد», with one line under it: a printer's or workshop's invoice is entered from its account. |
| MO-18 | Purchase bill | shorten | The stock item is a 33-row drop-down, then a second box also called «الصنف»; with «ده أصل» and «نوعها» each line takes most of a screen. The whole form is 2.8 screens and 9 taps for one line. | pic 05; log-fin F5 | Finance, Management | medium | medium | no | One «الصنف» box that suggests this supplier's items as it is typed (the suggestion exists, `fin-sug`); unit and asset under «تفاصيل». |
| MO-19 | Bill reader | state | With no reader set up, «صوّر الفاتورة» is still the red main button. It is pressed, a photo is chosen, and only then does it say «قراية الفواتير من الصورة لسه مش متظبطة». | pic 21; log-fin F5b | Finance, Management | medium | small | no | Hide both reader buttons until it is set up. Once it is, keep it. |
| MO-20 | Supplier › «مرتجع / خصم» | other | «بضاعة رجعت للمورد» offers every stock item (inks, threads) for the packaging supplier. | pic 15; log-2 R3 | Finance, Management | low | small | no | This supplier's items first, the rest behind «صنف تاني». |
| MO-21 | «المصروفات» › «طباعة» banner | wording | A «جديد» banner takes about a third of the form. Its button «افتح المطابع والورش» opens «الموردين والمطابع والورش»: «المطابع والورش» is the name of another screen. | pic 03; `public/js/admin-accounts.js:759`; `i18n-admin-accounts.js:132-133` | Finance, Management | low | small | no | A one-line hint under «النوع»; the button named for the screen it opens. |
| MO-22 | «الموردين والمطابع والورش» › couldn't load | state | When the list fails, the server's message shows above the old numbers, with no «جرّب تاني». | pic 22 (mocked failure) | Finance, Management | medium | small | no | Card 13 c (approved task): one "couldn't load, try again" with the old numbers greyed or hidden. |
| MO-23 | Payables screens | standardize | Account names, «كشف حساب», «ادفع» and statement lines are 32 to 39 px tall (7 under 44 on the list, 10 on a house). The standard he approved is 44. | atlas `minTap` 32 for `parties`, `supplier-page`, `house-page`; log-2 R1 (under44 list) | Finance, Management | medium | small | no | 44 px rows and buttons, as in «الحسابات». |
| MO-24 | One printer or workshop | wording | Jobs are shown as «#١٠٠٨», not «POD-1008» (his format, #77). The jobs are listed under «فواتير لسه ما اتدفعتش كلها», each «ميعادها عدّى» the day it was sent (credit days default to 0). | atlas `38-house-page` (y 1035–2878); pic 13 | Finance, Management | medium | small | no | «POD-1008»; «شغل لسه ما اتدفعش» as its own title; due day from the printer's or workshop's credit days (see the open process question on credit days, `verify/process-stock-money.md` 2E Q1, not repeated here). |
| MO-25 | «الأسعار والتكاليف» › courier cost | disclose | The usual courier cost is a small box in the prices toolbar. At 0, «تكلفة الشحن (المندوب)» is 0 while customers paid 775 for delivery, and the profit is not marked for it. | pic 12 (box at 0); atlas `27` (y 931–953) | Finance, Management | medium | small | no | Show it as a setting with its effect («العملاء دفعوا ٧٧٥، والتكلفة مسجلة صفر»), and mark profit «تقريبي» while it is 0. |
| MO-26 | «الحسابات» | state | It reopens on the part last used (for example «التوصيل»), not on the day's figures. | pic 23 | Finance, Management | low | small | no | Open on «الأرباح والطلبات» when it is opened from the menu or the bar. |
| MO-27 | Finance's phone bar | move | Bills and payments are weekly, yet «الموردين والمطابع والورش» needs «المزيد» (2 taps), while «الخزنة والبنوك» is on the bar. | log-fin F5–F9 (each starts with «المزيد»); digest SH (Finance's bar) | Finance | low | small | **changes what he approved** (Finance's bar, his change in #75, 29 Nov) | Only if he wants it: a card «علينا لموردين ومطابع وورش» on Finance's «اليوم» that opens the list on «متأخر», without changing the bar. |
| MO-28 | Payment dialog | other | Paying 9,000 against 2,040 owed only says, low down, that it waits for Management. No line says it is far more than we owe. | pic 06 (the warning is cut at the bottom); `i18n-admin-finance.js:283` | Finance | low | small | no | When the amount is more than owed, say «أكتر من اللي علينا بـ …» next to the amount. |

Count: high 4 (MO-01 to MO-04), medium 16, low 8.

## 5. What works and must stay

1. **The payment dialog**: «علينا … دلوقتي», «بتتخصم من (الأقدم الأول)» with each job or bill, and «بعد الدفعة: …». The
   person sees what the money settles before saving (pic 06).
2. **Matching their invoice**: the lead says nothing is counted twice, the comparison «فاتورتهم · شغلنا المتعلّم ·
   الفرق», the three ways for a difference, and «لما تحفظ» saying what will happen (log-fin F7).
3. **Paid against unpaid** at the top of «الأرباح والطلبات» (#260): two tiles, and «لسه ما اتدفعش» outside sales and
   profit.
4. **"Sent for approval" is followed through**: the toast's «طلباتي» opens the request; rows say «مستني موافقة
   الإدارة» with «اسحب الطلب» (log-2 R2; pic 23). The limit is folded behind «ⓘ حدود الموافقة».
5. **Date mistakes are caught in words**: «تاريخ البداية بعد تاريخ النهاية» with «بدّل التاريخين», and the statement's
   «البداية مينفعش تيجي بعد النهاية». Statements have print, WhatsApp (read only) and Excel. Operations sees
   «الإحصائيات» with no amounts (atlas `operations/12-stats`).

## 6. Questions for the owner (checked against the digest: none is answered there)

1. **Should the payment settings (transfer numbers, hold hours) and delivery prices leave the daily row of
   «الحسابات» and sit with the settings?** Recommendation: **yes**. They are set rarely and carry four names today
   (MO-13). This changes his 29 Nov layout of four parts (#67).
2. **Should «الإحصائيات» keep counts, lateness and trends only, and send money questions to «الأرباح والطلبات»?**
   Recommendation: **yes**. Today profit has two names and two counts on two screens (MO-11). This changes what he
   approved on 30 Nov (`377a704`: money on «الإحصائيات» for those who see amounts).
3. **Should Finance's «اليوم» get one card for what we owe that is late or due this week, opening the list on it?**
   Recommendation: **yes**, and keep his bar as it is (MO-27).

## 7. Ways to reorganize

**A. Daily, then set-up, in «الحسابات».** Row 1 holds only «الأرباح والطلبات» and «المصروفات». «الأسعار
والتكاليف» and «إعدادات التوصيل والدفع» move to the end of the row, or to «الإدارة والإعدادات», under one name each.
Finance's approval note goes behind «ⓘ». Saves: J1's first figure moves up by about 150 px (no scroll); J4 and J12
take one more tap but are rare; one name instead of four.

**B. One "what we owe" path.** The list opens sorted by due (late, due this week, then the rest), on «الكل», with
«ادفع» only where we owe. «اليوم» has a card that opens it on «متأخر». A printer's or workshop's details, credit days
and price list sit on one record. Invoice matching starts from the oldest unmatched job. Saves: J6 one screen (from
«اليوم» straight to the right row), J7 the period typing and the 3 unticked jobs, J8 one screen (the card opens the
job). It also removes the hidden-filter risk (MO-04).

**C. One home for money, one for counts.** «الأرباح والطلبات» holds every money figure. «الإحصائيات» keeps orders,
pieces, lateness (customers, printers and workshops), complaints, remakes and trends, with the same period chips as
«الحسابات». Its five lists show first as one-line summaries. Saves: J11 two screens of scrolling (lateness at the top
for Operations); no two profits that disagree; «الإحصائيات» falls from about 7 screens to about 3 on a phone.
