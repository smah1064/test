# «الدفاتر» The books: how it works

A guide to the code of the books inside «الحسابات», for a developer or an accountant who joins later. The plan
Management approved is `README.md` (with its pictures in `pictures/`); the reasons behind each choice are
`decisions.md` (D-1, D-2…); what each stage built is `stages.md`; the words are `glossary.md`.

## 1. The big picture

The team keeps recording things exactly as before: orders and their payments, refunds, wallets, purchase bills,
payments to suppliers and to printers & workshops, returns, job charges, stock, the cash book, expenses. **Nobody
types debit or credit.** One pure module turns those records into the books every time they are read (D-1):

```
 the shop's records (store.db)                    src/ledger.js                       what people see
 ─────────────────────────────                    ─────────────                       ───────────────
 orders · payment.received[] · refunds[] ─┐
 wallets (credit used / given back)       │       build(db)                    ┌─▶ «خلاصة الفلوس» (home)
 bills · supPayments · supReturns         │   ┌──────────────────┐            │
 jobCharges · stockMoves · stockLots      ├──▶│ posting rules §4  │──entries──┼─▶ the four reports
 cashMoves · expenses                     │   │ start date, open- │            │   (income, balance sheet,
 books.opening · books.manual             │   │ ing, cache by     │            │    general ledger, trial)
 (stage 2–5: boxes, receipts, cheques,    │   │ the file's stamp  │            ├─▶ drill-down to the record
  payroll, assets)                       ─┘   └──────────────────┘            └─▶ Excel for the accountant
```

- **An entry** is `{ id, date, at, source: { type, id, … }, memo: { en, ar }, lines: [{ account, debit, credit,
  party?, name?, flag? }] }`. Its `id` is stable for its source record (`pay-<orderId>-<paymentId>`,
  `bill-<billId>`, `exp-<expenseId>` …), so the same record always makes the same entry.
- **Debits equal credits by construction**: every rule builds its lines with `dr()` / `cr()` and `entry()` throws if
  they differ by more than half a piastre (D-17). The tests check every rule and a generated shop.
- **The start date** (`books.startDate`): entries dated before it are dropped; what they left in the four accounts
  the system keeps by itself (the stock kinds' 1310, 1330, 1340, and 1300 itself for an old line typed to it; 1320, 2300,
  2310, 2320, 2120) becomes their worked-out opening; everything else is the
  opening Management typed (D-6, D-8).
- **The cache**: `build(db, { stamp: store.stamp })` keeps the last answer until the data file changes.

## 2. Files

### New files (ours)

| File | What it is for | Main functions | Called by |
|---|---|---|---|
| `src/ledger.js` | The pure part: chart of accounts, posting rules, start date and opening, month lock, the four reports, drill-down, redaction of salaries, void. No Express, no file system. | `build`, `chart`, `trialBalance`, `incomeStatement`, `balanceSheet`, `accountLedger`, `moneyNow`, `cleanOpening`, `openingCheck`, `autoOpeningFor`, `cleanManual`, `cleanCategories`, `categoriesOf`, `locked`, `voidRecord`, `redactBooks`, `periodRange`, `addRule` | `src/acct-routes.js`, `src/acct-excel.js`, the tests |
| `src/acct-routes.js` | Every new route (`mount(app, deps)`, like `src/marketing-routes.js`); the month lock check; the approval checks for Finance's money changes; the one-time migration giving each recorded transfer an id. | `mount`, `monthlyList`, `sourceInfo` | `src/app.js` (wiring) |
| `src/acct-excel.js` | «⬇ Excel للمحاسب»: a real `.xlsx` (Office Open XML, written with `zipStore` from `src/merge-data.js`; no new dependency), Arabic and right to left for the Arabic dashboard. | `workbook(books, { lang, from, to })`, `xlsx(sheets)` | the route `GET /api/admin/books/excel` |
| `src/acct-receipts.js` | Receipt numbers (stage 2): «س-٠٠٠٠١» in and «ص-٠٠٠٠١» out, one series each, given by `assignMissing(db)` to every money record without one, in the order they were made (D-24); which records get one (D-25); a receipt by hand (`cleanManual`) and its posting rule; the photos' limits and folder keys. | `assignMissing`, `moneyRecords`, `addSource`, `cleanManual`, `keyOf`, `numberOf` | `src/acct-routes.js` (which runs `assignMissing` inside every `store.mutate`) |
| `src/acct-boxes.js` | Sub cash boxes (stage 2): a box's numbers (`boxState`), a new box and a holder's expense as sent (`cleanNewBox`, `cleanExpense`), and the boxes' posting rules (registered with `ledger.addRule`). | `boxState`, `boxOf`, `holderBox`, `cleanNewBox`, `cleanExpense` | `src/acct-routes.js` |
| `src/acct-cheques.js` | Cheques (stage 3): received and paid, their statuses and which may follow which (`NEXT`), a cheque and a status move as sent (`cleanCheque`, `cleanMove`), the reminders (`dueSoon`, 3 days), the totals; their posting rules (`ledger.addRule`) and their receipt (`receipts.addSource`). | `cleanCheque`, `cleanMove`, `dueSoon`, `daysTo`, `isOpen`, `totals`, `NEXT` | `src/acct-routes.js` |
| `public/js/admin-books-cheques.js` | «الشيكات» (acc-4): received / paid tabs, the four totals, the reminder strips, the table with the next move, one cheque open (its path, front and back photos, details, its receipt). | registers `cheques` with `AdminBooks.register` | `public/js/admin-books.js` |
| `test/acct-cheques.test.js` | Stage 3: every cheque posting rule, the statement and cash book following the cheques, the statuses' order, the reminders, the routes with their permissions, the month lock, the morning message. | | `npm test` |
| `test/e2e/acct-cheques.e2e.js` | Stage 3 in Chromium: Finance records a cheque, takes it to the bank and clears it, pays one to a supplier, adds a photo; the home's reminder; the phone. | | `npm run test:e2e` |
| `src/acct-payroll.js` | Payroll (stage 4): an employee and an advance as sent (`cleanEmployee`, `cleanAdvance`), how an advance is taken back (`advanceSchedule`: all next month or N parts, D-42), what is still owed (`advancesLeft`, `owedBy` for rejected box expenses, D-44), a month's proposed lines (`draftLines`) and numbers (`monthTotals`), the day a month goes in the books (`postDay`, D-49); its posting rules (`ledger.addRule`) and its receipts (`receipts.addSource`: advances and salaries paid are money out). | `cleanEmployee`, `cleanAdvance`, `advanceSchedule`, `advancesLeft`, `owedBy`, `draftLines`, `monthTotals`, `paidOf`, `postDay`, `lastDay`, `addMonths` | `src/acct-routes.js` |
| `src/acct-payslip.js` | «قسيمة المرتب» as an A5 PDF (pdfkit and the Cairo font, laid out with `src/calendar-grid.js` `drawText`; Arabic right to left, Arabic-Indic digits, a plain comma for thousands because Cairo has no «٬»): the person, the lines, the net, how it was paid and its receipt, advances still owed (D-46). | `payslipPdf({ lang, month, employee, line, advancesLeft })`, `moneyText`, `monthWords` | `src/acct-routes.js` (the PDF, the signed link, «مرتبي») |
| `public/js/admin-books-payroll.js` | «المرتبات» (acc-5, Management only): the month and the months before, the four totals, the table (days or pieces, extra and deductions typed while it is a draft, kept a moment after typing stops), «اعتمد الشهر», «ادفع» and «ادفع لـ … الباقيين», «ابعت القسيمة واتساب (PDF)», «+ موظف», the advance card with its months shown before saving; and «مرتبي» (acc-5-payslip-phone): the card on «اليوم» and the sheet with a person's own payslips and the PDF. | `todayCard(host)`, `openMine()`; registers `payroll` with `AdminBooks.register` | `public/js/admin-books.js`, `public/js/admin-today.js` |
| `test/acct-payroll.test.js` | Stage 4: the advance schedules (piastres), a month's lines (monthly, daily, piece, extra, deductions, advances, a rejected box expense), every payroll posting rule balanced and folded for Finance, the posting day; through the real app: Management only, approve / pay / reopen rules, the payslip PDF and its signed link (changed or older than 30 days refused), «مرتبي» only one's own; and **the Finance privacy scan** (no name in any answer Finance can get: home, the four reports, every account's lines, every receipt, the cash book, the Excel in both languages). | | `npm test` |
| `test/e2e/acct-payroll.e2e.js` | Stage 4 in Chromium: Management adds a person paid by the day, gives an advance over 3 months, types the days, approves and pays the month, sends a payslip by WhatsApp (the signed PDF opens); a linked person sees «مرتبي» with only their own and downloads the PDF; Finance has no «المرتبات»; the phone in both languages. | | `npm run test:e2e` |
| `src/acct-assets.js` | Machines and equipment (stage 5): a machine as sent (`cleanAsset`: paid from a place or on credit from a supplier) or typed with the opening (`cleanOpeningMachines`), its monthly part and the months it is spread (`monthlyOf`, `schedule`: from the month bought or the start month, up to the current month, never in the month it goes; D-51), its numbers on a day (`stateOn`), a sale or throw-away (`cleanDispose`, `disposalOf`; D-52); the posting rules (`ledger.addRule`) and the receipts (`receipts.addSource`). | `cleanAsset`, `cleanOpeningMachines`, `cleanDispose`, `schedule`, `stateOn`, `disposalOf`, `monthlyOf` | `src/acct-routes.js` |
| `src/acct-reset.js` | «ابدأ الدفاتر من جديد» (stage 5, plan §9, D-54): the lists A and B that are wiped, the KEEP list with a reason for each collection kept, the typed word (`wordOk`), and `wipe(db)` (pure; the route makes the backup first and removes the photo files). | `WIPE_A`, `WIPE_B`, `KEEP`, `wordOk`, `wipe` | `src/acct-routes.js` (`POST /api/admin/books/start-again`) |
| `public/js/admin-books-partners.js` | «الشركاء والأصول» (acc-6, Management only): Ezzat and Sherif side by side (capital on the start day, capital added and drawings with their receipts, 50 % of each month's profit and of the closed years, balance today; «+ سحب», «+ رأس مال» through the cash book's route), the machines table with its totals, «+ أصل جديد», a machine opened to «اتباع» / «اترمى» / «اتسجل غلط». | registers `partners` with `AdminBooks.register` | `public/js/admin-books.js` |
| `test/acct-assets.test.js` | Stage 5: the monthly parts in piastres (the last takes the rest), the opening's machines, every machine posting rule, a gain and a loss, the cash book and the supplier's statement following them, the year close (3300, the statement read before it, balanced); through the real app: the opening with machines, a machine with its receipt, the partners' balances = their equity, a drawing, Management only, the year close's rules. | | `npm test` |
| `test/acct-reset.test.js` | Start again: **the every-key test** (each collection the code writes is wiped or kept on purpose), then through the real app: the word, Management only, the backup made first and holding the old data, exactly A and B empty, the kept list intact, the boxes closed, the photo files gone, the receipt numbers going on. | | `npm test` |
| `test/acct-final.test.js` | **The whole check** across the five stages: a generated shop with every record kind balanced in every entry and on any day, and equal to every screen (places, statements, boxes, wallets, salaries owed, each machine); **the biggest case** (5,000 orders, 2,000 expenses, 300 bills, 50 boxes, 12 payroll months) under a second. | | `npm test` |
| `test/e2e/acct-partners.e2e.js` | Stage 5 in Chromium: a machine typed in the opening (balanced), a new machine, a drawing, the balances adding up; start again off until the word is typed, then wiped with a backup; Finance without the tab; the phone in both languages. | | `npm run test:e2e` |
| `public/js/admin-books-boxes.js` | «الصناديق الفرعية» (acc-2): the rule line, the boxes table, one box open (its numbers, a request over the limit with its two ways, «زوّد الصندوق بـ …», its expenses with ✓ / ✗, the statement to print, close), and «صندوقي» (acc-2 phone): the card on «اليوم» and the sheet it opens (the form with photos from the camera, made ≤ 1600 px in the browser). | `todayCard(host)`, `openMine()`; registers `boxes` with `AdminBooks.register` | `public/js/admin-books.js`, `public/js/admin-today.js` |
| `public/js/admin-books-receipts.js` | «الإيصالات» (acc-3): the list (chips, period, search, 50 a page), one receipt (the voucher as it prints, print / PDF / WhatsApp, its photos up to 5, its entry), «+ إيصال بإيدك». | registers `receipts` with `AdminBooks.register` | `public/js/admin-books.js` |
| `public/js/admin-books.js` | The screens of the second row of tabs, «الدفاتر», inside «الحسابات» (`window.AdminBooks`): the row itself (tabs by permission; on a phone the four most used and «المزيد»), «خلاصة الفلوس», «التقارير» with drill-down, «إعداد الدفاتر». Pure helpers at the top (no page): `viewsFor`, `phoneSplit`, `openingSums`, `manualSums`, `closableMonths`, `periodQuery`, `amountOf`. | `init(host)`, `show({ auto })`, `onLang()`, `reset()`, `open(view)`, `leave()`, `active()`, `row()` | `public/js/admin.js` (wiring), `public/js/admin-accounts.js` (`leave`, `row`, `active`) |
| `public/js/i18n-admin-books.js` | Every word of those screens, English and Egyptian Arabic, from the approved pictures (`bk.*` keys). | | `public/admin.html` |
| `public/css/admin-books.css` | The screens' styles: the approved mock-up's own rules (`docs/accounting/mockup/css.js`, scoped to `#bk-root`), then the rows, cards, drill-down, phones (one column, 44 px controls) and print (only the report). | | `public/admin.html` |
| `test/acct-fixture.js` | A generated shop (seeded random orders, payments, wallets, refunds, cancels, bills, stock, cash moves, expenses) for the tests and screenshots. | `generated(seed, { orders, days, start })` | the tests |
| `test/acct-books-ui.test.js` | The screen's pure helpers and its words (both languages, the same placeholders, the wording rules, every key used has words). | | `npm test` |
| `test/e2e/acct-books.e2e.js` | The screens in Chromium: Management sets the opening (refused unbalanced), the home, a monthly expense confirmed, the reports' drill-down, row 1 ↔ row 2, Finance without setup, Operations without «الحسابات», a phone in both languages (nothing sideways, 44 px). `BOOKS_SHOTS=<dir>` saves screenshots. | | `npm run test:e2e` |
| `test/acct-boxes.test.js` | Stage 2: receipt numbers, every box posting rule, the always-balanced shop with boxes and manual receipts, and the routes through the real app (who may open, spend, review; over the limit both ways; refill and close; photos and who sees them; manual receipts; the list; the Excel sheet). | | `npm test` |
| `test/acct-ledger.test.js` | Every posting rule, the always-balanced generated shop, the cross-checks, the reports, the opening, the month lock. | | `npm test` |
| `test/acct-routes.test.js` | The routes through the real app: permissions, Finance never sees a person's pay, Operations sees no amounts, voids, the lock, the Excel read back. | | `npm test` |
| `test/acct-docs.test.js` | Fails when a books file has no opening comment, or a file, collection or route is not described here. | | `npm test` |
| `test/acct-qa-2dec.test.js` | The testers' issues of 2 Dec (#185 to #194, D-58 to D-65) through the real app: a partner's receipt names the partner (list, receipt, search, Excel) and Management signs as «الإدارة»; the receipts' search in any digits; the ledger's receipt numbers; the salaries' reminder; closing a box with a spend waiting; refill-first with enough in the box; the places' balances and a place below zero on «مستني منك». | | `npm test` |
| `test/e2e/acct-qa-2dec.e2e.js` | The same day's screen fixes in Chromium: the phone's folded row 1 and «ⓘ» (#186), the toolbar buttons on one line, the books' tables as cards (#193), the confirm before a place goes below zero and the red place (#187), closing a box refused and a stuck spend decided from «الإيصالات» (#191), refill-first with enough (#194); 360 px Arabic and English and 1366, nothing sideways. | | `npm run test:e2e` |

### Changed files (with care, each change marked `acct:`)

| File | Change | Why |
|---|---|---|
| `src/finance.js` | `entriesOf` and `cashMoves` skip voided supplier payments, returns, expenses and cash moves; a customer payment's cash-book row id uses the payment's own `id`; an expense typed with no place and paid later («اتدفع») leaves its place on the day it was paid; `cleanBill` takes an optional `account` on a line without a material. | §5.1, §5.2, §5.3, §5.5 |
| `src/accounting.js` | `report()` skips voided expenses and cash moves; `cleanExpense(body, { categories })` accepts the categories as data. D-73: `report({ …, materials, recipes })` reads each stock item's kind: an item's «الخامة السادة» (`costParts.blank`) is its blanks only, a production supply or packaging moved on it (old data) its own part (`supply`, `packaging`); `totals.suppliesUsed` «مستلزمات إنتاج اتصرفت» for the period comes off the net profit; the expense types `blanks` (in the orders' cost, `IN_ORDERS`) and `supplies` (not: it counts) replace `materials`, read as `blanks`. | §5.2, §3, D-73 |
| `src/stats.js` | D-73: a product's «تكاليف تانية» per piece takes an old item's supply and packaging parts, so the parts still add up. | D-73 |
| `src/roles.js` | The new permissions `books.view`, `books.edit`, `boxes.review`, `payroll`, `books.setup`; Finance gets `books.view` and `books.edit`; every new route in `ROUTES`. | §7 |
| `public/js/admin-roles.js` | The same permissions on the dashboard side. | §7 |
| `public/js/admin-accounts.js` | Row 1 steps aside while a books tab is open (`renderFrame` asks `AdminBooks.active()`; `switchPart` calls `AdminBooks.leave()`); `frame()` exported; the expense form's categories and the expenses list take their names from the categories' data (`catName`). | §8, §3 |
| `public/js/admin-finance.js`, `public/js/i18n-admin-finance.js` | «إيداع أو سحب»: capital and drawings are chosen per partner («الإدارة حطت فلوس: عزت»), sent with `partnerId`; the cash book's rows name the partner. | §5.4 |
| `src/finance.js` (stage 3) | `entriesOf` lists a party's cheques (paid: like a payment; received from them: the reverse; a bounced or cancelled one counts for nothing); `cashMoves` lists a cheque cleared into the bank or cashed from it, and also the books' own money records: money given to a sub-box and back, a box expense paid from a place, receipts by hand, advances and salaries paid (these two name no one: D-19); `statementCsv` names cheques. | so the supplier's statement and «الخزنة والبنوك» still equal the books (the cross-checks; D-37, D-41) |
| `public/js/admin-finance.js`, `public/js/i18n-admin-finance.js` (stage 3) | A cheque's line on a statement («شيك …») and in the cash book. | the same |
| `src/finance.js`, `public/js/admin-finance.js`, `public/js/i18n-admin-finance.js` (stage 5) | `entriesOf` lists a machine bought on credit from a supplier (owed like a bill, «أصل: …» on the statement); `cashMoves` lists a machine paid from a place and the price of one sold («أصل اتشرى»، «أصل اتباع»). | the statement and «الخزنة والبنوك» still equal the books (D-50) |
| `public/js/admin-today.js` | «اليوم» holds an empty `[data-bk-today]` box after the greeting; once drawn, `AdminBooksBoxes.todayCard` fills it with «صندوقي» for someone who holds a box (stage 2); `AdminBooksPayroll.todayCard` adds «مرتبي» for someone whose login is linked to an employee (stage 4). | Management, #142: two cards on «اليوم», no new menu item |
| `src/backup.js` | Its comment names the receipts' photos (the whole data folder was already in every backup, `receipts/` included). | plan §6 |
| `public/admin.html` | The two rows of tabs inside «الحسابات» (`.ac-rows`: row 1 «البيع والمصاريف» with today's `#acc-parts`, row 2 «الدفاتر» `#bk-parts`), `#bk-root`, and the style and script tags (each marked `acct:`). | §8 |
| `test/finance.test.js`, `test/finance-review.test.js`, `test/admin-finance.test.js`, `test/e2e/finance.e2e.js`, `test/e2e/finance-review-75.e2e.js` | A capital deposit or drawing now names its partner (the rule of §5.4); one more check that one without is refused. | §5.4 |

## 3. Data (`store.db`)

The books add only what has no other home. Every list record has `id`, `createdAt`, `by`, `byName` (and
`approvedBy` when a change waited for Management). Collections added so far:

| Collection | Fields | Written by | Read by |
|---|---|---|---|
| `books` | `{ startDate 'YYYY-MM-DD', closedThrough 'YYYY-MM' \| null, opening: { at, by, byName, lines: [{ account, amount, side 'debit'\|'credit', party?, name?, place?, partner? }] }, manual: [{ id, date, memo, lines: [{ account, debit, credit, party? }], void? }] }` | `PUT /api/admin/books/opening`, `PUT /api/admin/books/lock`, `POST/DELETE /api/admin/books/manual` | `ledger.build`, `ledger.locked` |
| `expenseCategories` | `[{ id, code, name { en, ar }, archived?, monthly?: { amount, day 1–28, placeId?, rough? } }]` (absent: today's list, `ledger.DEFAULT_CATEGORIES`) | `PUT /api/admin/books/categories` | `ledger.chart`, `ledger.expenseAccount`, the expense form, the monthly list |
| `monthlyDue` | `[{ id, categoryId, month 'YYYY-MM', amount, status 'confirmed'\|'skipped', expenseId?, at, by, byName }]` | `POST /api/admin/books/monthly/:id/confirm`, `…/skip` | `acct-routes.monthlyList` |
| `manualReceipts` | `[{ id, dir 'in'\|'out', date, placeId, account, party?, amount, text, receiptNo, void?, createdAt, by, byName }]` | `POST /api/admin/books/receipts`, `DELETE …/:no` (void) | the receipts list, the ledger (`mr-<id>`) |
| `receiptPhotos` | `{ '<receiptNo or x-<boxExpenseId>>': [{ n, at, by }] }`; the files are `DATA_DIR/receipts/<key>/<n>.jpg` (`in-00214`, `out-00132`, `x-<id>`), JPEG ≤ 1600 px | `POST/DELETE /api/admin/books/receipts/:no/photos` | the receipts' and boxes' screens |
| `boxes` | `[{ id, holderStaffId, name, job?, placeId (refills from), closedAt?, createdAt, by, byName }]`; one open box per person | `POST /api/admin/books/boxes`, `…/:id/close` | `acct-boxes.boxState`, the chart (`1150 + its index`), «خلاصة الفلوس» |
| `boxMoves` | `[{ id, boxId, kind 'fund'\|'refill'\|'close', amount, placeId, date, receiptNo, forExpense?, createdAt, by, byName }]` | open, refill, close, and a decided request ("refill first") | the ledger (`bm-<id>`), `boxState` |
| `boxExpenses` | `[{ id, boxId, date, amount, categoryId, text, status 'waiting'\|'approved'\|'rejected'\|'request'\|'refused', review?: { at, by, byName, why?, way? 'main'\|'refill'\|'box' (D-63) }, paidFromPlace?, receiptNo, createdAt, by, byName }]` | `POST /api/admin/books/mybox/expenses` (the holder), approve / reject / decide (Management) | the ledger (`bx-<id>`, `bx-<id>-ok`, `bx-<id>-no`), `boxState`, «صندوقي» |
| `cheques` | `[{ id, dir 'in'\|'out', no, bank, name, partyId?, account, amount, date, dueDate, note?, status (in: held, deposited, cleared, bounced; out: issued, cashed, bounced, cancelled), placeId?, history: [{ status, date, placeId?, at, by, byName }], receiptNo, remindedAt?, createdAt, by, byName }]`; photos in `receiptPhotos['c-<id>']` | `POST /api/admin/books/cheques`, `…/:id/status`; `remindedAt` by the morning message | the ledger (`chq-<id>`, `chq-<id>-<n>`), the statement and cash book, the home, the receipts |
| `employees` | `[{ id, name, job?, phone?, staffId? (their dashboard login, one employee per login), pay: { kind 'monthly', base } \| { kind 'daily'\|'piece', rate }, payPlaceId?, active, from 'YYYY-MM-DD', createdAt, by, byName }]`; its own list, not the team list: most workers have no login (D-45) | `POST /api/admin/books/employees`, `PUT …/:id` | `acct-payroll.draftLines`, the payroll screen, «مرتبي» |
| `advances` | `[{ id, employeeId, amount, date, placeId, plan: { kind 'next' } \| { kind 'months', months 2–24 }, receiptNo, void?, createdAt, by, byName }]` | `POST /api/admin/books/advances` | the ledger (`adv-<id>`), `advanceSchedule`, `advancesLeft`, the receipts |
| `payrolls` | `{ 'YYYY-MM': { status 'draft'\|'approved', typed: { employeeId: { units, extra, extraWhy, otherDeduct, otherWhy, advanceBack, owedBack } }, lines?: [{ employeeId, units?, base, extra, otherDeduct, advanceBack, owedBack, gross, net, paid: [{ id, amount, placeId, date, at, receiptNo, by, byName }] }], approvedAt?, at, by, byName } }`; the lines are fixed when it is approved | `PUT /api/admin/books/payroll/:month`, `…/approve`, `…/reopen`, `…/pay` | the ledger (`pr-<month>-<employeeId>`, `sal-<paidId>`), the payslips, «مرتبي» |
| `assets` | `[{ id, name, cost, scrap, lifeMonths, date?, from: { placeId } \| { partyId } (absent with `opening: true` and `spent`: what was spread before the start), receiptNo?, disposed?: { date, price, placeId?, receiptNo?, at, by, byName }, void?, createdAt, by, byName }]` | `POST /api/admin/books/assets`, `…/:id/dispose`, `DELETE …/:id` (void), `PUT /api/admin/books/opening` (`opening: true` ones) | the ledger (`as-<id>`, `dep-<id>-<YYYY-MM>`, `asx-<id>`), the partners page, the receipts |
| `books.yearClosed` | `['YYYY', …]`: the years closed into 3300 (D-53) | `PUT /api/admin/books/year-close`, `DELETE …/:year` | `ledger.build` (the `yc-<year>` entry) |
| `books.restartedAt`, `books.restartedBy` | when and by whom the books were started again | `POST /api/admin/books/start-again` | the activity log says it too |
| `books.morningSent` | the last day the morning message went | the morning message | the same (never twice a day, even with two copies of the site) |
| `books.receiptSeq` | `{ in, out }`: the last number of each series | `acct-receipts.assignMissing` | the same |

Fields added in stage 2: `receiptNo` on `orders[].payment.received[]`, `orders[].refunds[]`, `expenses[]` (or `expenses[].paid.receiptNo` when paid later), `supPayments[]`, `cashMoves[]` (not counts), `boxMoves[]`, `boxExpenses[]`, `manualReceipts[]`; stage 3: `cheques[]`; stage 4: `advances[]` and `payrolls[month].lines[].paid[]`; stage 5: `assets[]` (bought from a place) and `assets[].disposed` (sold for a price).

Fields added to existing records:

| Record | Field | Meaning |
|---|---|---|
| `orders[].payment.received[]` | `id` | Each recorded transfer's own id (a one-time migration in `acct-routes.mount` gives old ones an id). Ledger and cash-book rows use it instead of the position, which shifted when one was taken back. |
| `expenses[]`, `supPayments[]`, `supReturns[]`, `cashMoves[]` | `void: { at, by, byName, why? }` | Taken back (D-2). |
| `expenses[]` | `by`, `byName`, `approvedBy`; `paid: { date, placeId, at, by, byName }`; `monthly 'YYYY-MM'` | Who recorded it; «اتدفع» for one typed with no place; the month a monthly expense was confirmed for. |
| `cashMoves[]` (capital, drawings) | `partnerId 'ezzat' \| 'sherif'` | Whose capital or drawing (§5.4; older ones: D-10). |
| `bills[].lines[]` | `account` | The account of a line with no material (named, or from the line's `kind` sent by the form: 5100 / 5110 / 5150; with neither, the books put it on 5110 flagged «من غير نوع», D-73). |

## 4. Routes (`src/acct-routes.js`; permissions in `src/roles.js` `ROUTES`)

| Method and path | Permission | Takes | Answers |
|---|---|---|---|
| `GET /api/admin/books/home` | `books.view` | – | `{ started, startDate, money: { places, boxes, total }, month: { revenue, sales, costTotal, gross, expenses, salaries, net, partners }, waiting: [a place below zero first (`kind: 'negative'`, D-60), box requests and reviews (a closed box's waiting spends too, D-61), cheques, salaries (only a month with someone to pay, from the books' start month, D-62), monthly due…], review, cheques, balanced, counts }` («خلاصة الفلوس») |
| `GET /api/admin/books/report` | `books.view` | `kind` income \| balance \| trial \| ledger, `period` month \| lastMonth \| year \| all \| custom, `from`, `to`, `account?`, `party?` | `{ kind, startDate, from, to, report }` |
| `GET /api/admin/books/lines` | `books.view` | `account`, the period, `party?` | one account's lines with the running balance, each with `src: { kind, label, go, receiptNo? }` (where it opens; a line that came with a receipt shows its number and opens it, D-64) |
| `GET /api/admin/books/accounts` | `books.view` | – | `{ accounts (the chart), partners }` |
| `GET /api/admin/books/excel` | `books.view` | the period | the `.xlsx` (salaries as one total for anyone without `payroll`) |
| `GET /api/admin/books/setup` | `books.setup` | `start?` (a date to work out the opening for) | start date, lock, opening typed and worked out with its check, places, parties, partners, categories, monthly list, manual entries, the chart, the approval limit |
| `PUT /api/admin/books/opening` | `books.setup` | `{ startDate, places: { id: amount }, owedToUs: [{ name, amount }], parties: { id: amount }, capital: { ezzat, sherif }, other? }` | `{ ok, startDate, check }`; `409 openingUnbalanced { diff }` (D-18) |
| `PUT /api/admin/books/categories` | `books.setup` | `{ categories: [{ id?, name, archived?, monthly? }] }` | `{ categories }` (D-15) |
| `PUT /api/admin/books/lock` | `books.setup` | `{ closedThrough: 'YYYY-MM' \| null }` | `{ closedThrough }` (D-3) |
| `POST /api/admin/books/manual` | `books.setup` | `{ date, memo, lines: [{ account, debit?, credit?, party? }] }` (balanced) | the entry saved |
| `DELETE /api/admin/books/manual/:id` | `books.setup` | – | `{ ok }` (voided, kept) |
| `POST /api/admin/books/monthly/:id/confirm` | `expenses.edit`, approval over the limit | `{ amount?, placeId?, date? }`; `id` is `<categoryId>:<YYYY-MM>` | the expense made (D-16) |
| `POST /api/admin/books/monthly/:id/skip` | `books.setup` | – | `{ ok }` |
| `POST /api/admin/expenses/:id/paid` | `expenses.edit`, approval over the limit | `{ placeId, date? }` | the expense with `paid` («اتدفع», §5.3) |
| `GET /api/admin/books/receipts` | `books.view` | `chip` all \| in \| out \| manual \| waiting, `q` (an amount in any digits, with or without «٬» / «,», «٫» or «.»; the number in any digits or as IN- / OUT-: `receiptMatches`, D-64), `page`, the period | `{ counts, total, page, pages, receipts: [{ no, dir, date, who (a partner's `{ en, ar }`, D-58), what, placeId?, boxId?, fromBox?, amount, photos, manual?, void?, waiting?, by (a name, or `{ en: 'Management', ar: 'الإدارة' }` for the shared password), source }], placeNames, payLimit }` |
| `GET /api/admin/books/receipts/:no` | `books.view` | – | `{ receipt, photos: [{ n, at }], entry: [lines], placeName }` |
| `POST /api/admin/books/receipts` | `books.edit`, approval over the limit | `{ dir, date, placeId, account, party?, amount, text }` | the receipt with its number |
| `DELETE /api/admin/books/receipts/:no` | Management | – | `{ ok }` (a manual receipt voided: it keeps its number) |
| `POST /api/admin/books/receipts/:no/photos` | signed in; checked: `books.edit`, or the holder of the box it belongs to | the image (raw, ≤ 6 MB; JPEG, PNG or WebP) | `{ n }`; at most 5 (`409 photoMax`) |
| `GET /api/admin/books/receipts/:no/photos/:n` | the same check | – | the JPEG (`Cache-Control: private, no-store`) |
| `DELETE /api/admin/books/receipts/:no/photos/:n` | the same check | – | `{ ok }` (the file is removed too) |
| `GET /api/admin/books/boxes` | `books.view` | `id?` (one box in full, a closed one too), `closed=1?` | `{ boxes, totals, box?, limit, staff (Management), places (each with its `balance` in the books, D-60), categories, review }` |
| `POST /api/admin/books/boxes` | `boxes.review` | `{ holderStaffId, job?, amount, placeId, date? }` | the box (its first money is a `fund` move with an out receipt) |
| `POST /api/admin/books/boxes/:id/refill` | `boxes.review` | `{ amount? (default: approved since the last refill), placeId?, date? }` | the box |
| `POST /api/admin/books/boxes/:id/close` | `boxes.review` | `{ placeId? }` | `{ ok }` (what is left goes back, in receipt); `409 boxWaitingOne` / `boxWaitingMany` while a spend waits for review or a request for a decision (D-61) |
| `POST /api/admin/books/box-expenses/:id/approve` | `boxes.review` | – | `{ ok }` |
| `POST /api/admin/books/box-expenses/:id/reject` | `boxes.review` | `{ why }` (required) | `{ ok }` (a request over the limit becomes `refused`) |
| `POST /api/admin/books/box-expenses/:id/decide` | `boxes.review` | `{ way 'main'\|'refill', placeId }` (no place needed for `refill` when the box already holds enough: paid from the box, `way: 'box'`, D-63) | `{ ok }` (D-30) |
| `GET /api/admin/books/cheques` | `books.view` | `dir` in \| out, `id?` | `{ dir, list, totals: { in, out }, counts, due (within 3 days), one?, bank, places (with `balance`), parties, accounts, payLimit }` |
| `POST /api/admin/books/cheques` | `books.edit`, approval over the limit for one we pay | `{ dir, no, bank, name, partyId? \| account?, amount, date, dueDate, note? }` | the cheque, with its receipt number |
| `POST /api/admin/books/cheques/:id/status` | `books.edit` | `{ status, date, placeId? }` (a bank for deposited, cleared, cashed) | the cheque; `400 chequeStatus` when that move isn't allowed |
| `GET /api/admin/books/mybox` | signed in (their own box only) | – | `{ box: { …numbers, owed, expenses } \| null, limit, categories }` |
| `POST /api/admin/books/mybox/expenses` | signed in (their own box only) | `{ amount, categoryId, text, date? }` | the expense (`waiting`, or `request` over the limit; `409 boxNotEnough` when the box lacks it within the limit) |
| `GET /api/admin/books/payroll` | `payroll` (Management) | `month? 'YYYY-MM'` (default this month) | `{ month, status, approvedAt, approvedBy, lines: [{ …the line, name, job, pay, phone, login, payPlaceId, paidAmount, advancesLeft, advances: [{ …, schedule }] }], totals, months, employees, staff, places (with `balance`) }` (a draft's lines are worked out on each read) |
| `POST /api/admin/books/employees` | `payroll` | `{ name, job?, phone?, staffId?, pay: { kind, base \| rate }, payPlaceId? }` | the employee (`400 staffLinked` when that login already has one) |
| `PUT /api/admin/books/employees/:id` | `payroll` | the same, `active?` | the employee |
| `POST /api/admin/books/advances` | `payroll` | `{ employeeId, amount, date, placeId, plan: { kind 'next' } \| { kind 'months', months } }` | the advance with its `receiptNo` and `schedule` |
| `PUT /api/admin/books/payroll/:month` | `payroll` | `{ typed: { employeeId: { units?, extra?, extraWhy?, otherDeduct?, otherWhy?, advanceBack?, owedBack? } } }` (any digits) | the month (`409 payrollApproved` once approved) |
| `POST /api/admin/books/payroll/:month/approve` | `payroll` | – | the month, approved (its lines fixed; the books count it); `409 payrollFuture` for a month that hasn't come, `409 payrollEarlier` while an earlier month with someone to pay waits (D-70) |
| `POST /api/admin/books/payroll/:month/reopen` | `payroll` | – | the month, a draft again (`409 payrollPaid` once anyone was paid) |
| `POST /api/admin/books/payroll/:month/pay` | `payroll` | `{ employeeId \| all: true, placeId?, date?, amount? }` (default: what is left, from the person's usual place or the cash) | the month; each payment gets an out receipt (`409 payrollNotApproved`, `400 overNet`) |
| `GET /api/admin/books/payroll/:month/slip/:employeeId.pdf` | `payroll` | `x-lang` | the payslip PDF |
| `POST /api/admin/books/payroll/:month/slip/:employeeId/link` | `payroll` | `{ lang }` | `{ url, expiresAt, whatsapp (wa.me with the worker's number and the message), text }` (D-47) |
| `GET /api/admin/payslip` | none: the signed token `t` (30 days) | `t` | the PDF; `404 slipGone` for a changed token, `410 slipOld` after 30 days (D-47) |
| `GET /api/admin/books/myslips` | signed in (their own only) | – | `{ employee \| null, slips: [{ month, …line, paid }], advancesLeft, rejected }` («مرتبي») |
| `GET /api/admin/books/myslips/:month.pdf` | signed in (their own only) | – | the person's own payslip PDF |
| `GET /api/admin/books/partners` | `books.setup` (Management) | – | `{ today, startDate, yearClosed, partners: [{ id, name, share, startCapital, moves: [{ kind 'capital'\|'drawings', date, amount, receiptNo }], months: [{ month, profit, share, partial }], fromYears, balance }], equity (the balance sheet's partners' share: the two balances add up to it), assets: [{ …, monthly, spent, value, gone, done, months }], assetTotals, places (with `balance`), suppliers }` |
| `POST /api/admin/books/assets` | `books.setup` | `{ name, cost, scrap?, lifeMonths \| years, date, placeId \| partyId }` | the machine with its numbers and `receiptNo` (from a place); `400 assetBeforeStart` before the start day |
| `POST /api/admin/books/assets/:id/dispose` | `books.setup` | `{ date, price?, placeId? }` | the machine, sold (an in receipt) or thrown away |
| `DELETE /api/admin/books/assets/:id` | `books.setup` | – | `{ ok }` (voided; only before any month was spread: `409 assetUsed`) |
| `PUT /api/admin/books/year-close` | `books.setup` | `{ year }` | `{ yearClosed, net }`; `400 yearBad`, `409 yearOpenMonths` (its months not closed), `yearBefore` (the year before it not closed), `yearDone` |
| `DELETE /api/admin/books/year-close/:year` | `books.setup` | – | `{ yearClosed }` (only the last closed year: `409 yearNotLast`) |
| `POST /api/admin/books/start-again` | `books.setup` | `{ word: 'ابدأ من جديد' \| 'start again', startDate? }` | `{ ok, backup, removed: { collection: count }, startDate }` after the backup; `400 startWord`, `409 backupBusy`, `500 startBackup` (nothing wiped) |

"Approval over the limit": a team member's change up to the limit Management set (`finSettings.payLimit`,
5,000 by default) goes through at once; above it, it waits in «الموافقات» like today's money changes. The checks are
`approvalChecks` in `src/acct-routes.js`, added to `APPROVAL_CHECKS` in `src/app.js`.

Every change writes a line to the activity log (`res.locals.summary`, in both languages).

## 5. How posting works

`ledger.build(db)` runs the rules in this order: orders (with their wallet moves), payables and stock, the cash
book and expenses, manual entries, then the rules later stages add (`addRule`). Each record makes its entry dated
by its own Cairo day (`finance.dayOf`). Then the start date splits them (section 1).

### Customers and orders (`postOrders`; plan §4 table 1)

For each order, its events are put in time order: wallet moves for it, transfers recorded, the marked-paid (no
amount typed), refunds, the cancel, the shipment. Two running amounts are kept per order: what it holds in 2300
(paid ahead) and what it is owed back in 2320 (cancelled, not refunded yet).

| Event | Entry |
|---|---|
| Credit used at order (wallet `spent`) | Dr 2310 / Cr 2300 |
| A transfer recorded (`payment.received[]`) | Dr the place (its `placeId`, else the place for the method) / Cr 2300 |
| Marked paid with no amount | Dr the place for the method / Cr 2300, flagged `noAmount` («من غير مبلغ متسجل») |
| Extra kept as credit (`overpaid`), part paid moved to credit at expiry (`partNotCompleted`), credit given back (`creditBack`, `cancelBack`) | Dr 2300 / Cr 2310 |
| A transfer taken back after its extra went to credit (`paymentFix`) | Dr 2310 / Cr 2300 |
| Cancelled while it still holds money | Dr 2300 / Cr 2320 for what it holds (D-13) |
| Refund: after a cancel / before shipping / after shipping | Dr 2320 (then 2300) / Dr 2300 / Dr 4400; Cr the place |
| Shipped | Dr 2300 (what it holds, up to its total), Dr 4300 discount, Dr 4400 refunded before shipping, Dr 1350 anything unpaid (D-12) / Cr 4100 sales, Cr 4200 delivery; then Dr 5300 / Cr 2500 for the courier's cost |
| Management's credit by hand (`manual`) | ± Dr 6950 «تعويض عميل» / Cr 2310 |

**Worked example.** Order POD-1001: items 300, coupon −20, delivery 50, total 330, paid by Vodafone Cash.

| Day | Event | Lines |
|---|---|---|
| 2 Dec | transfer 330 recorded to Vodafone Cash (1103) | Dr 1103 330 · Cr 2300 330 |
| 4 Dec | shipped | Dr 2300 330 · Dr 4300 20 · Cr 4100 300 · Cr 4200 50 |
| 4 Dec | courier's usual cost 40 | Dr 5300 40 · Cr 2500 40 |
| 9 Dec | refund 50 after delivery from Vodafone Cash | Dr 4400 50 · Cr 1103 50 |

### Suppliers, printers & workshops, stock (`postPayables`; plan §4 table 2)

| Record | Entry |
|---|---|
| Purchase bill (not void) | Dr the material's kind's stock account (1310 blank, 1330 production supply, 1340 packaging; D-73) for lines with a material; Dr the line's `account` for the others, with none 5110 flagged `noKind` / Cr the party (2100 supplier, 2150 printer or workshop, sub-ledger by `partyId`) |
| Payment to a party (`supPayments`) | Dr the party / Cr the place |
| Return with goods back | Dr the party (amount) / Cr the goods' stock account (what they cost), the difference to their cost account (5100 / 5110 / 5150) |
| Return without goods (a discount) | Dr the party / Cr the named material's cost account, else 5110 flagged `noKind` |
| Job charge (`jobCharges`, priced) | Dr 1320 «شغل تحت التنفيذ» / Cr 2150 on its day; Dr 5200 (5500 for a gift copy) / Cr 1320 on the day its order ships or is cancelled (`job-<id>-done`, flagged `cancelledOrder` when cancelled: the house did the work, so it stays owed); straight to 5200 when already shipped (D-57, #184). Stock used for an order item goes the same way through 1320 to its cost account. |
| Stock used (`stockMoves` `use`) | Dr its kind's cost account (5100 blank, 5110 production supply, 5150 packaging; the move's own `account` when it names one; 5500 when `note: 'gift'`) / Cr its kind's stock account at its FIFO cost. Production supplies handed to a printer or workshop (a `use` with `houseId`): Dr 5110 / Cr 1330 that day, named after the house (D-73) |
| Waste, count shortage | Dr 5400 / Cr its kind's stock account |
| Count surplus (a `count` lot) | Dr its kind's stock account / Cr 5400 |

**A returned made item (D-73, 3 Dec evening).** Kept by Management: a lot `source: 'readyReturn'` (a stock item of
kind `ready`, `itemId`, `orderNo`, optional `costLines`) posts `rr-<lotId>`: Dr 1345 its full cost / Cr what that cost
was booked to (`ledger.itemCostLines(db, itemId)`: its stock uses' cost accounts and its houses' charges, 5200; a gap
to 5100). Example: blank 95 + DTG 70 → Dr 1345 165 / Cr 5100 95 / Cr 5200 70. «هالك» instead: a return note's line
`{ to: 'waste', made: true }` posts `rw-<noteId>-<i>`: Dr 5400 / Cr the same. Used again, the piece is a stock use
(Dr 1320 then 5100; a gift 5500).

**The stock group (D-73).** A stock item's kind is `warehouse.kindOf` (read once per build);
its accounts come from `src/material-kinds.js` (`stockAccount`, `usedAccount`): never copy the numbers. Rules in other
files use `ledger.stockAccountOf(db, materialId)` / `ledger.usedAccountOf(db, materialId)`; a line one of them still
posts to 1300 for a stock item lands on that item's kind's account. 1300 is a group (`ledger.GROUPS`): `totals` gives
it its members' sum (`group: true`, its own lines in `own`), the trial balance lists only the accounts lines are
posted to (1300 only for an old line typed to it), the balance sheet shows 1300 once with its kinds under it
(`parent`), and its ledger opens every member's lines, each with its `account`.

A voided bill makes no entry; its lots leave stock (`stock.voidLots`) and the moves that used them are priced again,
so the books follow. Pieces used with nothing in stock are costed at the zero-stock price until a lot settles them
(`stock.settleOwed`); the ledger always uses the move's cost as it is now.

**Worked example.** Bill F-12 from «مصنع الأمل» (supplier): 100 mugs at 18 (material) and delivery 50 (no material):
Dr 1310 1,800 (blank mugs) · Dr 5110 50 «من غير نوع» · Cr 2100 (مصنع الأمل) 1,850. A payment of 1,000 from the bank:
Dr 2100 1,000 · Cr 1102 1,000. Ten mugs used for an order: Dr 5100 180 · Cr 1310 180. Two DTF film rolls (a production
supply, 300 each) handed to «مطبعة النور»: Dr 5110 600 · Cr 1330 600 that day.

### The cash book and expenses (`postCash`; plan §4 table 3)

| Record | Entry |
|---|---|
| Transfer between places | Dr to-place (amount − fee), Dr 6600 fee / Cr from-place |
| Deposit: capital / income / other | Dr the place / Cr 3100 or 3200 (by `partnerId`, D-10) / 4500 / 6950 |
| Withdrawal: drawings / fees / other | Dr 3110 or 3210 / 6600 / 6950 / Cr the place |
| Count (the difference) | short: Dr 6995 / Cr the place; over: Dr the place / Cr 4500 (D-11 for a first count) |
| Expense with a place | Dr the category's account / Cr the place («شحن» settles 2500: D-9) |
| Expense with no place | Dr the category's account / Cr 2500; when «اتدفع»: Dr 2500 / Cr the place |

**Worked example.** Rent 12,000 paid from the cash box: Dr 6100 12,000 · Cr 1101 12,000. Sherif puts 5,000 in the
bank as capital: Dr 1102 5,000 · Cr 3200 5,000.

### Sub-boxes and manual receipts (`src/acct-boxes.js`, `src/acct-receipts.js`; plan §4 "New records")

| Record | Entry |
|---|---|
| Money given to a box (opened, refilled) | Dr the box (1150 + its index) / Cr the place |
| A box expense spent (waiting for review) | Dr 1450 «مصروفات صناديق مستنية المراجعة» / Cr the box, on the day spent (D-28) |
| …approved | Dr the category's account / Cr 1450, on the day approved (D-29) |
| …rejected | Dr 1410 «مبالغ على العاملين» (sub-ledger: the holder) / Cr 1450 |
| Over the limit, "pay from the main cash box" | Dr the category / Cr the place chosen (the box untouched; the receipt names the box) |
| Over the limit, "refill first" | a refill of what the box lacks (Dr box / Cr place), then the expense from the box, approved at once |
| A box closed | Dr the place / Cr the box, for what is left |
| A receipt by hand, in / out | Dr the place / Cr the account chosen; out: the reverse |

**Worked example.** Ahmed's box gets 8,000 from the cash box: Dr 1150 8,000 · Cr 1101 8,000 (receipt ص-…). He records
«بنزين» 320: Dr 1450 320 · Cr 1150 320 (receipt ص-…, «مستني مراجعة»). Management approves it two days later: Dr 6800
320 · Cr 1450 320. He records «غدا للفريق» 350 and Management rejects it: Dr 1410 (Ahmed) 350 · Cr 1450 350, taken from
his salary in stage 4. He asks for 5,800 of vinyl (over the 5,000 limit) with 1,300 left; Management chooses «زوّد
الصندوق الأول»: Dr 1150 4,500 · Cr 1101 4,500, then Dr 1450 5,800 · Cr 1150 5,800 and Dr 5100 5,800 · Cr 1450 5,800.

### Cheques (`src/acct-cheques.js`; plan §4)

| Record | Entry |
|---|---|
| Received (held) | Dr 1200 «شيكات تحت التحصيل» / Cr the account chosen (a party, 1350, 4500…) |
| Deposited | nothing (a status; the bank is noted) |
| Cleared | Dr the bank / Cr 1200 |
| Bounced (received) | Dr the account again / Cr 1200 |
| Paid (issued) | Dr the account (a supplier, a printer or workshop, an expense…) / Cr 2200 «شيكات تحت الدفع» |
| Cashed | Dr 2200 / Cr the bank |
| Bounced or cancelled (paid) | Dr 2200 / Cr the account again |

**Worked example.** شركة الندى gives us a cheque of 15,000 for their orders, due in 6 days: Dr 1200 15,000 · Cr 1350
(الندى) 15,000 (receipt س-…). Three days before the date it is on «مستني منك» and in the morning message. Finance
deposits it in the bank, then marks it cleared: Dr 1102 15,000 · Cr 1200 15,000. Had it bounced: Dr 1350 15,000 · Cr
1200 15,000 (they owe it again).

The morning message (D-38): every 15 minutes the site checks whether it is past 8:00 in Cairo and today's message has
not gone; it then lists the cheques due within 3 days, marks them `remindedAt`, and sends one email (via
`notify.emailTo`) and one WhatsApp (the same CallMeBot settings as Management's other alerts). It runs only where timers
run (`cleanupEvery`).

### Payroll (`src/acct-payroll.js`; plan §4 "Advance given", "Payroll month", "A salary paid")

| Record | Entry |
|---|---|
| An advance given | Dr 1400 «سلف العاملين» (the person) / Cr the place (an out receipt) |
| A month approved, per person | Dr 6300 «مرتبات» the gross / Cr 2400 «مرتبات مستحقة» (the person); then Dr 2400 / Cr 1400 the advance taken back, and Dr 2400 / Cr 1410 «مبالغ على العاملين» a rejected box expense taken back. Dated the month's last day, or the day it was approved when that is earlier (D-49) |
| A salary paid | Dr 2400 (the person) / Cr the place (an out receipt) |

**Worked example** (the picture's payslip). أحمد فوزي, monthly 5,000, took an advance of 500 on 8 November to be
taken all from the next salary (Dr 1400 500 · Cr 1101 500, receipt ص-…). A box expense of 350 was rejected on 25
December (Dr 1410 350 · Cr 1450 350, stage 2). December's month approved on 31 December: Dr 6300 5,000 · Cr 2400 5,000;
Dr 2400 500 · Cr 1400 500; Dr 2400 350 · Cr 1410 350. The net is 4,150. Paid from the cash on 31 December: Dr 2400
4,150 · Cr 1101 4,150 (receipt ص-…). 2400, 1400 and 1410 for him are now zero; the month's salaries are 5,000 in the
income statement.

**What Finance sees.** For anyone without `payroll`, `ledger.redactBooks` folds every entry that touches 6300 or 2400
(and the payroll sources) into one entry a month, «مرتبات <الشهر>», with no names (D-19); receipts that pay a salary or
an advance say «مرتبات» with no name (D-40); the cash book says «مرتبات» or «سلفة» (D-41). The payroll routes refuse
them (`payroll`). `test/acct-payroll.test.js` scans every answer Finance can get for the employees' names.

### Machines and the year close (`src/acct-assets.js`, `src/ledger.js` `yearCloses`; plan §4)

| Record | Entry |
|---|---|
| A machine paid from a place | Dr 1500 «الماكينات والأجهزة» (the machine) / Cr the place (an out receipt) |
| A machine bought on credit | Dr 1500 / Cr 2100 the supplier (on their statement) |
| A machine owned on the start day | inside the opening: Dr 1500 its cost / Cr 1590 «مجمع الإهلاك» what was spread before |
| Each month (worked out, up to the current month) | Dr 6990 «الإهلاك» / Cr 1590, (cost − scrap) ÷ life, dated the month's last day; the last month takes the rest |
| Sold or thrown away | Dr 1590 what was spread, Dr the place the price / Cr 1500 the cost; a gain Cr 4500, a loss Dr 6950 (nothing spread in that month) |
| A year closed | one entry on 31 December: every income, cost and expense account's balance of the year to 3300 «أرباح محتجزة» |

**Worked example** (the pictures). The DTF machine, 60,000 over 5 years, owned on 1 December with 1,000 already
spread: the opening has Dr 1500 60,000 · Cr 1590 1,000 (value 59,000). On 31 December: Dr 6990 1,000 · Cr 1590 1,000;
the partners page shows «اتحسب لحد دلوقتي (٢٬٠٠٠)» and «قيمته النهارده ٥٨٬٠٠٠». A laptop of 1,200 over 12 months,
bought in November and sold on 1 December for 1,500: November spread 100, then Dr 1590 100 · Dr 1101 1,500 · Cr 1500
1,200 · Cr 4500 400 (a gain of 400).

**The partners page.** Each partner's balance = his capital account − his drawings + his share of each month's profit
not closed yet + his share of 3300. The two balances add up to «حق الشركاء» on the balance sheet (the test checks it).
«+ سحب» and «+ رأس مال» use today's cash move with `partnerId` (§5.4), so they get a receipt and show in the cash book.

### Stored entries

- **The opening** (one entry dated the start date): the lines Management typed plus the worked-out ones (D-8). It
  must balance to be saved (D-18).
- **Manual entries** («قيد يدوي», Management only): balanced, at least two lines, each line a debit or a credit.

## 6. The reports (`src/ledger.js`)

- `totals(books, { from, to })`: per account, the movement before the period, its debits and credits in it, and
  after it; a group (1300) is its members' sum, `group: true`, its own lines in `own` (D-73).
- `incomeStatement`: income (on its credit side; discounts and refunds are minus lines), cost of sales, gross profit,
  expenses (largest first), net profit, each partner's 50 %.
- `balanceSheet({ to })`: assets, liabilities and equity on the day, plus the profit not yet closed into 3300; it
  says whether what we have equals what we owe plus the partners' share (it always should).
- `trialBalance`: every account with movement, its opening, debits, credits and closing on its side.
- `accountLedger(code, { from, to, party, redact })`: the general ledger of one account: the opening, each line with
  its source and running balance, the closing. With `redact`, the salaries' accounts are one line per day (D-19, D-55).
- `moneyNow`: each cash place and box with its balance in the books («الفلوس فين؟»).

## 7. Common changes

- **Add a collection to `store.db`** (anywhere in the site): place it in `src/acct-reset.js`, in `WIPE_A` / `WIPE_B`
  or in `KEEP` with its reason; `test/acct-reset.test.js` fails until it is placed.
- **Add an expense category:** Management does it in «إعداد الدفاتر» (it gets the next 69xx). In code, the default
  list is `DEFAULT_CATEGORIES` in `src/ledger.js`; never change an `id` or a `code` once used.
- **Add a posting rule:** write a function `(db, out, ctx)` that pushes `entry(id, date, at, source, memo, lines)`
  with a stable `id` per record and balanced `dr()` / `cr()` lines; for a new stage call `ledger.addRule(fn)` from its
  module; add a test with a small shop that checks exactly the lines, and add the record to the generated shop of
  the always-balanced test; describe it in section 5 here and in `decisions.md` if a choice was made.
- **Add a report column:** add it in the report function (`src/ledger.js`), in the Excel sheet
  (`src/acct-excel.js`, `W` holds the words) and on the screen; the Excel test reads it back.
- **Add a permission:** add it to `PERMS` (and to a role in `ROLE_PERMS`) in `src/roles.js` and
  `public/js/admin-roles.js`, list each route in `ROUTES`, and describe it in section 4 here.
- **Add a route:** in `src/acct-routes.js`; list it in `src/roles.js` `ROUTES` (a route not listed is the owner's);
  money-changing routes for Finance get `approve: true` and a check in `approvalChecks`; describe it in section 4
  (the docs test fails otherwise).

## 8. The wiring in shared files (`// acct:`; for the main chat to review)

Every line is marked `// acct:` (or `/* acct: */` inside a line), in commits titled `Wiring (main chat to review): …`.

### `src/app.js` (stage 1)

| Where | Change | Why |
|---|---|---|
| top, `require` | `const acctRoutes = require('./acct-routes')` | the books' routes |
| after `whoStamp` (finance section) | `const acct = acctRoutes.mount(app, { store, guard: requireAdmin, HttpError, express, dataDir, finSettings, whoStamp, enAr, moneyIn, langOf })` and `Object.assign(APPROVAL_CHECKS, acct.approvalChecks)` | mounts every books route after the money helpers exist; Finance's monthly confirm and «اتدفع» over the limit wait for Management like today's money changes |
| `recordPayment` | each new `payment.received[]` entry gets `id: crypto.randomUUID()` | §5.1 (old entries: a one-time migration in `acct-routes.mount`) |
| `POST /api/admin/expenses` | categories from `acct.categoryIds()`; `acct.lockCheck(expense.date)`; `...whoStamp(req)` on the record | §3, §2, §5.3 |
| `DELETE /api/admin/expenses/:id`, `/supplier-payments/:id`, `/supplier-returns/:id`, `/cash/moves/:id` | `acct.voidRecord(kind, id, req)` instead of `splice` / `filter`; `acct.lockCheck(record.date)` first; a voided record is "already gone" (404) | §5.2, §2 |
| `DELETE /api/admin/bills/:id` | `acct.lockCheck(bill.date)` | §2 |
| `saveBill`, `savePayment`, `saveReturn`, `saveCashMove` | `acct.lockCheck(date)` after the record is read | §2 |
| `paidToday`, `returnedToday`, `takenToday`, `putToday`, `countedToday`, `placeNow`, the cash list's `counted`, the expense delete's approval check | skip `void` records | §5.2: a voided record counts nowhere |
| `refundCheck` | the limit is `accounting.cashPaid(order) − refunded` instead of `order.total − refunded` | §5.7: **a rule change**: credit from the wallet is given back to the wallet, never as money |
| `POST /api/admin/orders/:orderId/refunds` | `acct.lockCheck(today)` | §2 |
| the mount (stage 2) | `staff: staffList` added to the mount's deps | the sub-boxes need the team list (who can hold a box) |
| the mount (stage 3) | `timers: Boolean(cleanupEvery)` added to the mount's deps | the morning message runs only where the site's other timers run (not in tests) |
| the mount (stage 4) | `linkKey: auth.statementKey, siteUrl: notify.siteUrl` added to the mount's deps | the payslip's WhatsApp link is signed with a key made from the site's statement key (never stored, never sent) and starts with the site's address |
| `GET /api/admin/accounts` | `categories` from the data list (ids, archived ones left out), and `categoryList` (with names) | §3 |

### `public/js/admin.js` (stage 1)

| Where | Change |
|---|---|
| `reset` on signing out (~236) | `AdminBooks.reset()` |
| `show` of a tab (~3242) | while a books tab is open, «الحسابات» shows `AdminBooks.show({ auto })` instead of `AdminAccounts.show` |
| `onLang` (~3304) | `AdminBooks.onLang()` |
| `init` (~4663) | `AdminBooks.init({ api, ask, toast, can, access, go, sentForApproval })` |

Stage 5 adds no wiring: «ابدأ الدفاتر من جديد» makes its backup with its own `Backups` (src/backup.js) on the same data
folder (a backup already being made, by the backups screen or another copy of the site, answers `backupBusy`).

### `src/app.js` (the testers' fixes, #198: for the main chat to add)

The books' approval checks give a waiting change its words (`about`, `changes`; D-69). The gate reads them:

```diff
-    const about = approvalAbout(key, req);
+    const about = checked.about || approvalAbout(key, req); // acct: #198 the books' cards in words
@@ const a = { … }
       ...(raw ? { file: `${id}.bin`, bytes: req.body.length } : { body: req.body === undefined ? null : req.body }),
+      ...(Array.isArray(checked.changes) ? { shownChanges: checked.changes } : {}), // acct: #198
@@ const changesOf = (a) => {
+    if (Array.isArray(a.shownChanges)) return a.shownChanges; // acct: #198
```

Receipt numbers need no line in the money routes: `src/acct-routes.js` wraps `store.mutate` once so that every write
numbers the money records it made, under the lock and in the same write (D-24).

No change to `public/js/editor.js` or `public/js/i18n.js`. The server words of the books' refusals are added to
`src/i18n.js` MESSAGES from `src/acct-routes.js` itself (`WORDS`), so that shared file is not edited (D-20).

## 8b. The testers' fixes of 2 Dec (#185 to #194)

The day the books went live, the testers filed ten issues; each fix is a decision (D-58 to D-65), tested in
`test/acct-qa-2dec.test.js` (the server), `test/acct-books-ui.test.js` (the screens' helpers and rules) and
`test/e2e/acct-qa-2dec.e2e.js` (the screens in Chromium).

- **A partner's receipt** (#185, D-58): `receiptList` keeps the partner's name as `{ en, ar }`; every screen and the Excel
  print it in the reader's language (`k.tr`, `nm`), and the signer (`by`) is a name or «الإدارة» / "Management"
  (`byOf`; on the screens `k.whoName`, also for a cheque's and a manual entry's «who»).
- **Below zero** (#187, D-60): the books' routes that feed a form send each place with its `balance` (`placesWithBalance`);
  before money leaves a place, `k.placeOk(places, placeId, amount)` asks «الخزنة (كاش) فيها ١٥ ج.م. بس، متأكد؟» when it
  would go below zero (a drawing, a machine, an advance, a salary, a new box, a refill, a request decided, a cheque
  cashed, a receipt by hand out, a monthly expense). «خلاصة الفلوس» shows such a place in red and first on «مستني منك»
  (`kind: 'negative'`), opening its lines.
- **An amount too large** (#188, D-64): `amountProblem` says 'big' over the server's limit, and the forms say «المبلغ كبير
  أوي: أقصى حاجة …» (`k.amountErr`).
- **Receipt numbers in the ledger** (#189, D-64): `sourceInfo` labels a line with its receipt number (and opens the
  receipt) when it has no other label; a line that opens elsewhere (an order) carries `receiptNo` beside its label.
- **The receipts' search** (#190, D-64): `receiptMatches` turns Arabic and Persian digits into 0-9, «٫» into «.», drops
  «٬» / «,», and reads «IN-» / «OUT-» as «س-» / «ص-».
- **Closing a box** (#191, D-61): refused while a spend waits; a closed box's waiting spends stay on «مستني منك» and are
  decided in the box (it opens closed) or from the receipt.
- **The salaries' reminder** (#192, D-62): a month is listed only from the books' start month and only with someone to
  pay (`payroll.draftLines`), counting them.
- **Refill first with enough in the box** (#194, D-63): the option reads «ادفع من الصندوق: فيه كفاية (…)», asks no place,
  makes no refill (`way: 'box'`).
- **Phones** (#186, #193, D-59, D-65): `foldRow1()` in `public/js/admin-books.js` adds the folded row-1 line
  (`.bk-fold1`, `aria-expanded`) and the classes `bk-folded` / `bk-unfolded`; the lead sits in `.bk-leadbox` behind «ⓘ»
  (`[data-bk-info]`). The books' tables carry `bk-cards` and each cell its label (`data-l`) and role (`c-in`, `c-head`,
  `c-amt`, `c-full`, `c-sm`, `c-half`, `c-acts`, `none`); `public/css/admin-books.css` turns them into cards at 600 px
  or less. All of it is inside `@media (max-width: 600px)`: the computer and tablets are unchanged. Toolbar buttons keep
  their words on one line (`white-space: nowrap`) and wrap to a second row.

- **The second batch** (#195 to #200, D-66 to D-71): «+ أصل» and every link button in a books table on one line; «صندوقي»
  says a photo that failed and lets the holder add it from «آخر مصروفاتي» (`[data-bk-myaddph]`), and Management's box
  table marks «من غير صورة»; the printed box statement (`.bk-print-head`, `.bk-print-only`, the print rules in
  `public/css/admin-books.css`); the approval cards' words (`approvalCard`; the gate's three lines in §8); salaries
  approved in order and never ahead (`payrollEarlier`); the payslip's amounts with a point the font has (`moneyText`).

## 9. Tests

`npm test` runs `test/acct-ledger.test.js` (every posting rule, start date and opening, manual entries, the lock,
the reports, the redaction, the always-balanced generated shops cross-checked with the cash book, stock, wallets and
statements, the two profit views, the biggest case, the Excel read back), `test/acct-routes.test.js` (the routes
through the real app), `test/acct-books-ui.test.js`, `test/acct-docs.test.js`, and each stage's own (`test/acct-boxes.test.js`,
`test/acct-cheques.test.js`, `test/acct-payroll.test.js` with the Finance privacy scan, `test/acct-assets.test.js`,
`test/acct-reset.test.js` with the every-key test, `test/acct-qa-2dec.test.js` for the testers' issues of 2 Dec,
`test/acct-blanks-supplies.test.js` for blanks vs production supplies, D-73), and `test/acct-final.test.js` (the whole check and the biggest case).
`PREVIEW_LOCK=off npm run test:e2e` runs `test/e2e/acct-books.e2e.js`, `acct-boxes`, `acct-cheques`, `acct-payroll`,
`acct-partners` and `acct-qa-2dec`.
