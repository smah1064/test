# Brief: Accounting (second account)

Read `docs/handoff/README.md` and `CLAUDE.md` first, then the full plan `docs/accounting/README.md` and its
pictures `docs/accounting/pictures/` (their words are in `docs/accounting/mockup/pages.js`). This chat builds
the books inside the «الحسابات» menu item of ebda3.me («إبداع»), a bilingual print-on-demand site in Egypt
(Arabic default, English). Started 1 Dec 2026. The plan, the decisions and the pictures were approved by
Management on 1 Dec (issue #142, read every comment): build what they show; anything new beyond them is drawn
first and shown to Management before code.

## Getting the code
The site's code is on the live branch `ccr-ca2b0d23-u6zfx5`, not `main`. Start your assigned branch from it:
`git fetch origin ccr-ca2b0d23-u6zfx5 && git checkout -B <your assigned branch> FETCH_HEAD`, and before each
`[MERGE]` merge it in again (`git fetch origin ccr-ca2b0d23-u6zfx5 && git merge FETCH_HEAD`) so the main chat
gets no conflicts. `npm install`, then `npm test` and `PREVIEW_LOCK=off npm run test:e2e` (Playwright's Chromium
is preinstalled in cloud sessions).

## Read before writing code
- `src/finance.js`: cash places, `placeBalances`, `balanceOf` (suppliers, printers & workshops), `dayOf` (Cairo
  day), bills, payments, returns, cash moves.
- `src/accounting.js`: today's profit report (`report()`), the expense categories (`EXPENSE_CATEGORIES`).
- `src/stock.js`: FIFO lots, `use` / `waste` / `count` moves, `stockOf`, `settleOwed`.
- `src/app.js`: orders' `payment` (`received[]`, `refunds[]`, `toCredit`, `creditUsed`), wallets
  (`walletMove`), `jobCharges`, the money routes (expenses ~10678, bills ~11076, supplier payments and returns
  ~11095, cash moves ~11182, refunds `refundCheck`). Read only: you never edit it.
- `src/roles.js`: `ROUTES`, `withoutAmounts`, `PAY_SHOWN`. The approval rules for Finance (`APPROVAL_CHECKS`,
  the limit `overPayLimit`) are in `src/app.js` ~8461.
- `public/js/admin-accounts.js`, `admin-finance.js`, `admin-today.js`, `admin-stats.js` (the pattern for a tab
  module), `src/merge-data.js` (`zipStore`, for the Excel file), `src/backup.js`, `src/notify.js`.

## Your files
New, yours. Note that `src/books.js` already exists (it is the children's books product): do not use that name.
- `src/ledger.js`: the pure part. Chart of accounts, the posting rules (§4 of the plan) turning `store.db` into
  entries, the cache by store stamp, the four reports, drill-down. No Express, no file system.
- `src/acct-*.js` as needed: `acct-receipts.js` (numbers, photos), `acct-boxes.js`, `acct-cheques.js`,
  `acct-payroll.js` (and the payslip PDF with `pdfkit`), `acct-assets.js`, `acct-excel.js` (SpreadsheetML in a
  ZIP with `zipStore`), `acct-reset.js` («ابدأ الدفاتر من جديد»).
- `src/acct-routes.js`: `mount(app, deps)` with every new route (like `src/marketing-routes.js` and
  `src/words-routes.js`); `deps` gives what you need from app.js (store, requireAdmin, roles, activity log,
  backup, notify).
- `public/js/admin-books.js` (`window.AdminBooks` with init / show / onLang / reset, like `admin-stats.js`), split
  into `admin-books-*.js` files if it grows; `public/js/i18n-admin-books.js`; `public/css/admin-books.css`; the
  «صندوقي» and «مرتبي» cards (`public/js/admin-mybox.js`, or inside admin-books.js).
- Tests: `test/acct-*.test.js`, `test/e2e/acct-*.e2e.js`.

You may edit with care (small, clearly marked changes, each with a test):
- `src/finance.js`, `src/accounting.js`, `src/stock.js`: the fixes of §5 that live there (void instead of
  delete, `by` on expenses, `partnerId`, a bill line's `account`, categories as data with today's ids kept).
- `src/roles.js`: the new permissions (§7) and your routes in `ROUTES`.
- `src/backup.js`: include `receipts/` (the photos) in backups.
- `public/js/admin-accounts.js`, `admin-finance.js`, `admin-today.js` (the two cards), `admin-roles.js`
  (`TAB_PERM`), `i18n-admin-accounts.js`, `i18n-admin-finance.js`, `public/admin.html` (the second tab row, your
  script and style tags).

Coordinate with the marketing chat: its stage 3 adds two fields (`channel`, `campaign`) to the expense form in
`admin-finance.js`. Merge the live branch in before you change that form, and keep its fields.

Never edit (say what you need in your `[MERGE]` issue; the main chat wires it): `src/app.js`,
`public/js/admin.js`, `public/js/editor.js`, `public/js/i18n.js`. What the main chat will wire for you:
- `src/app.js`: require and mount `acct-routes`; the §5 fixes that live in app.js: an `id` on each
  `payment.received[]` entry (and the one-time migration), the `DELETE` routes for expenses, supplier payments,
  supplier returns and cash moves calling your void function instead of `splice`, the expense route keeping
  `by` / `byName` and the new «اتدفع», capital and drawings requiring `partnerId`, the refund limit checking
  money received; the month lock check (`ledger.locked(db, day)`) on every money route; taking a receipt number
  when a money record is made (`receipts.take(db, dir)`); your routes' approval checks, which you export from
  `acct-routes.js` (`approvalChecks(deps)`) for the main chat to add to `APPROVAL_CHECKS`.
- `public/js/admin.js`: the hooks for `AdminBooks` (as for AdminStats and AdminMarketing: reset ~238, show
  ~3252, onLang ~3290, init ~4659), and the second tab row inside «الحسابات».
- `public/js/i18n.js`: only if a word is needed outside the dashboard (none expected).
Give the exact function names, their arguments, and the line each call goes after, so wiring is mechanical.

## Order of work
Releases R1 → R5 in §10 of the plan (R1: the §5 fixes, the chart, posting today's records, start date and
opening balances, month lock, manual entry, the four reports with drill-down and Excel, the two tab rows,
«خلاصة الفلوس», categories as data). One `[MERGE]` issue per release:
`[MERGE] <your branch>: Accounting R<n> (<what>)`, with the exact commit SHA to merge, the commits, what changed
for the team, the tests run and their results (full `npm test` and `PREVIEW_LOCK=off npm run test:e2e` on your
branch), screenshots at 1366 and 360 px in Arabic and English compared with the approved pictures, and the
wiring list above. The main chat merges that exact commit, wires, runs the full test run, releases, and comments
`Live at <commit>` on your issue and on #142. Start the next release from the live branch after that.

Tests to write with each release are in §11 of the plan; the "always balanced" test with a generated shop, the
place / stock / wallet / party cross-checks and the Finance privacy scan come with R1 and grow with each
release.

## Rules
- **Ask Management before opening a `[MERGE]` issue or sending anything to the main chat** (his rule of 28 Nov):
  say in your own chat what you want to send and wait for his OK.
- **One answer per decision:** his answers are on #142 (read its comments first); post any new answer of his
  there, with the date. Questions go to him in your own chat, not in an issue.
- **Prepayment only:** Vodafone Cash and InstaPay transfers (a card later); never build on cash on delivery.
  Old `cod` orders are dated before 1 Dec and fall before the books' start date.
- **Privacy:** payroll is Management's only. Finance sees salaries as one total per month, never a name or a
  payslip, in any screen, answer, Excel or PDF. Operations sees no amounts. Receipt and cheque photos are for
  Management and Finance only, never public URLs. No secrets in code, issues or chat; no customers' data in
  issues.
- **Never lose money records:** void, never delete; a receipt number is never reused. «ابدأ الدفاتر من جديد»
  makes a backup first and wipes exactly lists A and B of §9.
- **Paid credits** (Creative Claw, Higgsfield…): none needed; ask Management first if that changes.
- **Wording:** friendly Egyptian Arabic and plain English, every text in both (§12). «الموقع», never «محل» or
  «المتجر»; «العميل», never «الزبون»; «الإدارة» / "Management"; «المطابع والورش» / "printers & workshops" for
  everyone who makes the work, «الموردين» / "suppliers" only for sellers of blank products and materials.
  Layouts work at 360 px, mirrored in RTL, no sideways scroll, buttons at least 44 px.
- Protected Management accounts (ezzat and sherif, `src/owners.js`) stay untouched; never push to
  `ccr-ca2b0d23-u6zfx5`, never deploy, never change Hostinger.
