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
  the system keeps by itself (1300, 2300, 2310, 2320) becomes their worked-out opening; everything else is the
  opening Management typed (D-6, D-8).
- **The cache**: `build(db, { stamp: store.stamp })` keeps the last answer until the data file changes.

## 2. Files

### New files (ours)

| File | What it is for | Main functions | Called by |
|---|---|---|---|
| `src/ledger.js` | The pure part: chart of accounts, posting rules, start date and opening, month lock, the four reports, drill-down, redaction of salaries, void. No Express, no file system. | `build`, `chart`, `trialBalance`, `incomeStatement`, `balanceSheet`, `accountLedger`, `moneyNow`, `cleanOpening`, `openingCheck`, `autoOpeningFor`, `cleanManual`, `cleanCategories`, `categoriesOf`, `locked`, `voidRecord`, `redactBooks`, `periodRange`, `addRule` | `src/acct-routes.js`, `src/acct-excel.js`, the tests |
| `src/acct-routes.js` | Every new route (`mount(app, deps)`, like `src/marketing-routes.js`); the month lock check; the approval checks for Finance's money changes; the one-time migration giving each recorded transfer an id. | `mount`, `monthlyList`, `sourceInfo` | `src/app.js` (wiring) |
| `src/acct-excel.js` | «⬇ Excel للمحاسب»: a real `.xlsx` (Office Open XML, written with `zipStore` from `src/merge-data.js`; no new dependency), Arabic and right to left for the Arabic dashboard. | `workbook(books, { lang, from, to })`, `xlsx(sheets)` | the route `GET /api/admin/books/excel` |
| `public/js/admin-books.js` | The screens of the second row of tabs, «الدفاتر», inside «الحسابات» (`window.AdminBooks`): the row itself (tabs by permission; on a phone the four most used and «المزيد»), «خلاصة الفلوس», «التقارير» with drill-down, «إعداد الدفاتر». Pure helpers at the top (no page): `viewsFor`, `phoneSplit`, `openingSums`, `manualSums`, `closableMonths`, `periodQuery`, `amountOf`. | `init(host)`, `show({ auto })`, `onLang()`, `reset()`, `open(view)`, `leave()`, `active()`, `row()` | `public/js/admin.js` (wiring), `public/js/admin-accounts.js` (`leave`, `row`, `active`) |
| `public/js/i18n-admin-books.js` | Every word of those screens, English and Egyptian Arabic, from the approved pictures (`bk.*` keys). | | `public/admin.html` |
| `public/css/admin-books.css` | The screens' styles: the approved mock-up's own rules (`docs/accounting/mockup/css.js`, scoped to `#bk-root`), then the rows, cards, drill-down, phones (one column, 44 px controls) and print (only the report). | | `public/admin.html` |
| `test/acct-fixture.js` | A generated shop (seeded random orders, payments, wallets, refunds, cancels, bills, stock, cash moves, expenses) for the tests and screenshots. | `generated(seed, { orders, days, start })` | the tests |
| `test/acct-books-ui.test.js` | The screen's pure helpers and its words (both languages, the same placeholders, the wording rules, every key used has words). | | `npm test` |
| `test/e2e/acct-books.e2e.js` | The screens in Chromium: Management sets the opening (refused unbalanced), the home, a monthly expense confirmed, the reports' drill-down, row 1 ↔ row 2, Finance without setup, Operations without «الحسابات», a phone in both languages (nothing sideways, 44 px). `BOOKS_SHOTS=<dir>` saves screenshots. | | `npm run test:e2e` |
| `test/acct-ledger.test.js` | Every posting rule, the always-balanced generated shop, the cross-checks, the reports, the opening, the month lock. | | `npm test` |
| `test/acct-routes.test.js` | The routes through the real app: permissions, Finance never sees a person's pay, Operations sees no amounts, voids, the lock, the Excel read back. | | `npm test` |
| `test/acct-docs.test.js` | Fails when a books file has no opening comment, or a file, collection or route is not described here. | | `npm test` |

### Changed files (with care, each change marked `acct:`)

| File | Change | Why |
|---|---|---|
| `src/finance.js` | `entriesOf` and `cashMoves` skip voided supplier payments, returns, expenses and cash moves; a customer payment's cash-book row id uses the payment's own `id`; an expense typed with no place and paid later («اتدفع») leaves its place on the day it was paid; `cleanBill` takes an optional `account` on a line without a material. | §5.1, §5.2, §5.3, §5.5 |
| `src/accounting.js` | `report()` skips voided expenses and cash moves; `cleanExpense(body, { categories })` accepts the categories as data. | §5.2, §3 |
| `src/roles.js` | The new permissions `books.view`, `books.edit`, `boxes.review`, `payroll`, `books.setup`; Finance gets `books.view` and `books.edit`; every new route in `ROUTES`. | §7 |
| `public/js/admin-roles.js` | The same permissions on the dashboard side. | §7 |
| `public/js/admin-accounts.js` | Row 1 steps aside while a books tab is open (`renderFrame` asks `AdminBooks.active()`; `switchPart` calls `AdminBooks.leave()`); `frame()` exported; the expense form's categories and the expenses list take their names from the categories' data (`catName`). | §8, §3 |
| `public/js/admin-finance.js`, `public/js/i18n-admin-finance.js` | «إيداع أو سحب»: capital and drawings are chosen per partner («الإدارة حطت فلوس: عزت»), sent with `partnerId`; the cash book's rows name the partner. | §5.4 |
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

Fields added to existing records:

| Record | Field | Meaning |
|---|---|---|
| `orders[].payment.received[]` | `id` | Each recorded transfer's own id (a one-time migration in `acct-routes.mount` gives old ones an id). Ledger and cash-book rows use it instead of the position, which shifted when one was taken back. |
| `expenses[]`, `supPayments[]`, `supReturns[]`, `cashMoves[]` | `void: { at, by, byName, why? }` | Taken back (D-2). |
| `expenses[]` | `by`, `byName`, `approvedBy`; `paid: { date, placeId, at, by, byName }`; `monthly 'YYYY-MM'` | Who recorded it; «اتدفع» for one typed with no place; the month a monthly expense was confirmed for. |
| `cashMoves[]` (capital, drawings) | `partnerId 'ezzat' \| 'sherif'` | Whose capital or drawing (§5.4; older ones: D-10). |
| `bills[].lines[]` | `account` | The account of a line with no material (default 5100). |

## 4. Routes (`src/acct-routes.js`; permissions in `src/roles.js` `ROUTES`)

| Method and path | Permission | Takes | Answers |
|---|---|---|---|
| `GET /api/admin/books/home` | `books.view` | – | `{ started, startDate, money: { places, boxes, total }, month: { revenue, sales, costTotal, gross, expenses, salaries, net, partners }, waiting: [monthly due…], review, cheques, balanced, counts }` («خلاصة الفلوس») |
| `GET /api/admin/books/report` | `books.view` | `kind` income \| balance \| trial \| ledger, `period` month \| lastMonth \| year \| all \| custom, `from`, `to`, `account?`, `party?` | `{ kind, startDate, from, to, report }` |
| `GET /api/admin/books/lines` | `books.view` | `account`, the period, `party?` | one account's lines with the running balance, each with `src: { kind, label, go }` (where it opens) |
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
| Purchase bill (not void) | Dr 1300 for lines with a material; Dr the line's `account` (default 5100) for the others / Cr the party (2100 supplier, 2150 printer or workshop, sub-ledger by `partyId`) |
| Payment to a party (`supPayments`) | Dr the party / Cr the place |
| Return with goods back | Dr the party (amount) / Cr 1300 (what the goods cost), the difference to 5100 |
| Return without goods (a discount) | Dr the party / Cr 5100 |
| Job charge (`jobCharges`, priced) | Dr 5200 (5500 for a gift copy) / Cr 2150; flagged `cancelledOrder` when its order was cancelled (the house did the work, so it stays owed) |
| Stock used (`stockMoves` `use`) | Dr 5100 (5500 when `note: 'gift'`) / Cr 1300 at its FIFO cost |
| Waste, count shortage | Dr 5400 / Cr 1300 |
| Count surplus (a `count` lot) | Dr 1300 / Cr 5400 |

A voided bill makes no entry; its lots leave stock (`stock.voidLots`) and the moves that used them are priced again,
so the books follow. Pieces used with nothing in stock are costed at the zero-stock price until a lot settles them
(`stock.settleOwed`); the ledger always uses the move's cost as it is now.

**Worked example.** Bill F-12 from «مصنع الأمل» (supplier): 100 mugs at 18 (material) and delivery 50 (no material):
Dr 1300 1,800 · Dr 5100 50 · Cr 2100 (مصنع الأمل) 1,850. A payment of 1,000 from the bank: Dr 2100 1,000 · Cr 1102
1,000. Ten mugs used for an order: Dr 5100 180 · Cr 1300 180.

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

### Stored entries

- **The opening** (one entry dated the start date): the lines Management typed plus the worked-out ones (D-8). It
  must balance to be saved (D-18).
- **Manual entries** («قيد يدوي», Management only): balanced, at least two lines, each line a debit or a credit.

## 6. The reports (`src/ledger.js`)

- `totals(books, { from, to })`: per account, the movement before the period, its debits and credits in it, and
  after it.
- `incomeStatement`: income (on its credit side; discounts and refunds are minus lines), cost of sales, gross profit,
  expenses (largest first), net profit, each partner's 50 %.
- `balanceSheet({ to })`: assets, liabilities and equity on the day, plus the profit not yet closed into 3300; it
  says whether what we have equals what we owe plus the partners' share (it always should).
- `trialBalance`: every account with movement, its opening, debits, credits and closing on its side.
- `accountLedger(code, { from, to, party, redact })`: the general ledger of one account: the opening, each line with
  its source and running balance, the closing. With `redact`, the salaries' accounts are one line per month (D-19).
- `moneyNow`: each cash place and box with its balance in the books («الفلوس فين؟»).

## 7. Common changes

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
| `GET /api/admin/accounts` | `categories` from the data list (ids, archived ones left out), and `categoryList` (with names) | §3 |

### `public/js/admin.js` (stage 1)

| Where | Change |
|---|---|
| `reset` on signing out (~236) | `AdminBooks.reset()` |
| `show` of a tab (~3242) | while a books tab is open, «الحسابات» shows `AdminBooks.show({ auto })` instead of `AdminAccounts.show` |
| `onLang` (~3304) | `AdminBooks.onLang()` |
| `init` (~4663) | `AdminBooks.init({ api, ask, toast, can, access, go, sentForApproval })` |

No change to `public/js/editor.js` or `public/js/i18n.js`. The server words of the books' refusals are added to
`src/i18n.js` MESSAGES from `src/acct-routes.js` itself (`WORDS`), so that shared file is not edited (D-20).

## 9. Tests

`npm test` runs `test/acct-ledger.test.js` (every posting rule, start date and opening, manual entries, the lock,
the reports, the redaction, the always-balanced generated shops cross-checked with the cash book, stock, wallets and
statements, the two profit views, the biggest case, the Excel read back), `test/acct-routes.test.js` (the routes
through the real app), `test/acct-books-ui.test.js` and `test/acct-docs.test.js`. `PREVIEW_LOCK=off npm run
test:e2e` runs `test/e2e/acct-books.e2e.js`.
