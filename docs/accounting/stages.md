# «الدفاتر» The books: what each stage did

The five stages of the plan (`README.md` §10), built one after the other on the accounting chat's branch and
released together once stage 5 is finished (Management, 1 Dec 2026). For each stage: what was built, the files, the
tests, what was checked by hand and on which screens, what is known to be missing, and what is left for later.

## Stage 1: the books (built 1 Dec 2026)

**What was built (plan §10.1):**
- The fixes of §5: an id on every recorded transfer (and a one-time migration); void, never delete, for expenses,
  supplier payments, returns and cash moves; expenses record who, and «اتدفع» for one typed with no place; capital and
  drawings name the partner; a bill line may name its account; a cancelled order's printer charge stays owed,
  flagged; the refund limit is the money received.
- The chart of accounts; the posting rules of §4 tables 1–3 (`src/ledger.js`); the start date and the opening with
  the worked-out lines (D-8); the month lock; manual entries; the four reports with drill-down; the Excel.
- The two rows of tabs inside «الحسابات»; «خلاصة الفلوس», «التقارير», «إعداد الدفاتر» (pictures acc-1, acc-7, acc-8)
  with what exists so far; the expense categories as data and the monthly ones (proposed, confirmed or skipped).

**Files:** new `src/ledger.js`, `src/acct-routes.js`, `src/acct-excel.js`, `public/js/admin-books.js`,
`public/js/i18n-admin-books.js`, `public/css/admin-books.css`; changed with care `src/finance.js`,
`src/accounting.js`, `src/roles.js`, `public/js/admin-roles.js`, `public/js/admin-accounts.js`,
`public/js/admin-finance.js`, `public/js/i18n-admin-finance.js`, `public/admin.html`; wiring in `src/app.js` and
`public/js/admin.js` (how-it-works.md §8).

**Tests added:** `test/acct-ledger.test.js` (30), `test/acct-routes.test.js` (12), `test/acct-books-ui.test.js` (9),
`test/acct-docs.test.js` (8), `test/e2e/acct-books.e2e.js` (4); the fixture `test/acct-fixture.js`. Five old tests
changed for the partner rule (§5.4). The always-balanced test runs three generated shops and checks every entry,
the trial balance, the balance sheet, each place against the cash book, stock against the lots, 2310 against the
wallets and each supplier, printer and workshop against its statement. The biggest case: 5,000 orders and 2,000
expenses in a year report in well under a second.

**Checked by hand:** «خلاصة الفلوس», «التقارير» (income statement with a line opened, the trial balance, the balance
sheet) and «إعداد الدفاتر» in Chromium at 1366 and 360 px, Arabic and English, as Management, Finance (no setup tab)
and Operations (no «الحسابات»), against acc-1, acc-7 and acc-8: the same parts in the same places; numbers from a
generated shop. Found and fixed on the way: the money cards were too wide on a phone (sideways scroll), some boxes
were under 44 px on a phone, an empty income section showed nothing.

**Known limits, left for later stages:** the receipt numbers, sub-boxes, cheques, payroll, partners and machines,
year close and «ابدأ الدفاتر من جديد» (stages 2–5), so their tabs, tiles and opening lines are not shown yet (D-21).
The morning message (stage 3) and the receipts sheets of the Excel come with their stages.
