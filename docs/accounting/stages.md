# «الدفاتر» The books: what each stage did

The five stages of the plan (`README.md` §10), built one after the other on the accounting chat's branch and
released together once stage 5 is finished (Management, 1 Dec 2026). For each stage: what was built, the files, the
tests, what was checked by hand and on which screens, what is known to be missing, and what is left for later.

## Stage 1: the books (in progress)

**To build (plan §10.1):** the fixes of §5; the chart of accounts; the posting rules for today's records (§4 tables
1–3); the start date and opening balances; the month lock; manual entries; the four reports with drill-down and the
Excel; the menu's two rows of tabs (phone: four and «المزيد»); «خلاصة الفلوس» with what exists so far; the expense
categories as data and the monthly ones.

**Done so far:**
- `src/ledger.js`: the chart, every posting rule of §4 tables 1–3, the start date with the worked-out opening (D-8),
  the opening and manual entries, the month lock, the four reports, drill-down, the salaries' redaction (D-19), void.
- `src/acct-routes.js`: the routes of section 4 of `how-it-works.md`, the one-time payment-id migration, the
  approval checks.
- `src/acct-excel.js`: the accountant's workbook.
- §5 fixes in `src/finance.js` and `src/accounting.js` (void skipped, payment ids, «اتدفع», a bill line's account,
  categories as data); the permissions in `src/roles.js` and `public/js/admin-roles.js`.
- The four documents and `test/acct-docs.test.js`.

**Still to do in stage 1:** the wiring in `src/app.js` (mount, void instead of delete, `by` on expenses, partner on
capital and drawings, refund limit by money received, the month lock on the money routes, the approval checks, the
categories in the expense form); the screens (`public/js/admin-books.js`, its words and styles, the second row of
tabs, the setup, the reports, the home); the tests of every rule, the always-balanced generated shop, the
cross-checks, the biggest case, Finance's privacy scan, the browser tests; the check of each screen against its
picture at 1366 and 360 px in both languages.
