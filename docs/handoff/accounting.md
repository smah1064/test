# Brief: Accounting (second account)

Read `docs/handoff/README.md` and `CLAUDE.md` first, then the full plan `docs/accounting/README.md` and its
pictures `docs/accounting/pictures/` (their words are in `docs/accounting/mockup/pages.js`). This chat builds
the books inside the «الحسابات» menu item of ebda3.me («إبداع»), a bilingual print-on-demand site in Egypt
(Arabic default, English). Started 1 Dec 2026. The plan, the decisions and the pictures were approved by
Management on 1 Dec (issue #142, read every comment): build what they show; anything new beyond them is drawn
first and shown to Management before code.

## Getting the code
The site's code is on the live branch `ccr-ca2b0d23-u6zfx5`, not `main`. Start your assigned branch from it:
`git fetch origin ccr-ca2b0d23-u6zfx5 && git checkout -B <your assigned branch> FETCH_HEAD`, and after each
stage merge it in again (`git fetch origin ccr-ca2b0d23-u6zfx5 && git merge FETCH_HEAD`) so the main chat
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

**The shared big files (`src/app.js`, `public/js/admin.js`).** All five stages go live together at the end
(Management, 1 Dec 2026), so you must test the whole thing working, wiring included. You may therefore make the
wiring in `src/app.js` and `public/js/admin.js` yourself, on your branch only, under these limits:
- only the wiring listed below, nothing else in those files;
- each change as small as possible, marked with a `// acct:` comment, and kept in commits of its own titled
  `Wiring (main chat to review): …`, so the main chat can read every line before merging;
- after each stage, merge the live branch in (`git fetch origin ccr-ca2b0d23-u6zfx5 && git merge FETCH_HEAD`)
  and fix any conflict in those files right away, keeping the live branch's lines and re-adding yours.
Never edit `public/js/editor.js` or `public/js/i18n.js` (none expected; say so in the `[MERGE]` issue if you
need them). The wiring:
- `src/app.js`: require and mount `acct-routes`; the §5 fixes that live in app.js: an `id` on each
  `payment.received[]` entry (and the one-time migration), the `DELETE` routes for expenses, supplier payments,
  supplier returns and cash moves calling your void function instead of `splice`, the expense route keeping
  `by` / `byName` and the new «اتدفع», capital and drawings requiring `partnerId`, the refund limit checking
  money received; the month lock check (`ledger.locked(db, day)`) on every money route; taking a receipt number
  when a money record is made (`receipts.take(db, dir)`); your routes' approval checks, exported from
  `acct-routes.js` (`approvalChecks(deps)`) and added to `APPROVAL_CHECKS`.
- `public/js/admin.js`: the hooks for `AdminBooks` (as for AdminStats and AdminMarketing: reset ~238, show
  ~3252, onLang ~3290, init ~4659), and the second tab row inside «الحسابات».

## Order of work: five stages on your branch, one release at the end (Management, 1 Dec 2026)
Build stages 1 → 5 of §10 in the plan, one after the other, all on your branch. **Nothing goes live until all
five are finished and tested together.** Stage 1: the §5 fixes, the chart, posting today's records, start date
and opening balances, month lock, manual entry, the four reports with drill-down and Excel, the two tab rows,
«خلاصة الفلوس», categories as data.

At the end of every stage:
1. Merge the live branch in (above), then run the full `npm test` and `PREVIEW_LOCK=off npm run test:e2e`; all
   must pass, the old tests as well as yours.
2. Check every screen of the stage against its picture at 1366 and 360 px, in Arabic and English, as the
   person who may see it and as one who may not (Management, Finance, a box holder, Operations).
3. Bring the documentation up to date (below): `how-it-works.md`, `decisions.md`, `stages.md`,
   `glossary.md` and the comments in the code.
4. Push the stage to your branch (so nothing is lost) and tell Management in your own chat what the stage
   does, what you tested and what you saw. No issue, no `[MERGE]` yet.

After stage 5, run the whole check again across all five stages (the "always balanced" test with a big
generated shop, the biggest case, the Finance privacy scan, start again), then ask Management to open
**one** issue: `[MERGE] <your branch>: Accounting stages 1–5 (the books)`, with the exact commit SHA to merge,
the commits, what changes for the team, the tests and their results, screenshots of every screen compared with
the approved pictures, the list of the `Wiring (main chat to review)` commits, and the four documents of
«Documentation» below (with what changed in them since stage 1). The main chat reviews the
wiring line by line, merges that exact commit, runs its full test run, releases once, checks the live site and
comments `Live at <commit>` on your issue and on #142.

Tests to write with each stage are in §11 of the plan; the "always balanced" test, the place / stock / wallet /
party cross-checks and the Finance privacy scan come with stage 1 and grow with each stage.

## Documentation (Management's rule, 1 Dec 2026): part of the work, not an extra
Management's words: "every thing the accounting in other chat does to code to be documented very well. So other
human beings later can understand how its built and the reasoning behind it". Write it for a developer or an
accountant who joins later, knows nothing of these chats, and has only the repository. Plain English, short
sentences, the Arabic words in brackets where the screens use them. Keep it up to date in the same commit as
the code it describes: a stage is not finished until its documentation is.

1. **`docs/accounting/how-it-works.md`, the guide to the code.** It covers:
   - the big picture, with a simple diagram: the shop's records → `src/ledger.js` → the entries → the
     reports, screens and Excel;
   - every file you add or change: what it does, its main functions, and who calls them;
   - every new `store.db` collection: its fields, their meaning, who writes them and who reads them;
   - every route: its method and path, who may call it (permission), what it takes and what it answers;
   - how the posting works, step by step, with one worked example per kind of record (a real-looking order,
     refund, bill, box expense, cheque, payroll month), showing the debit and credit lines it makes;
   - how to do the common changes: add an expense category, add a posting rule, add a report column, add a
     permission;
   - the wiring in `src/app.js` and `public/js/admin.js`: each `// acct:` change, where it is and why.
2. **`docs/accounting/decisions.md`, why it is built this way.** One short entry per decision, numbered
   (D-1, D-2…), each with: the date; who decided (Management on #142, or this chat); the question; the options
   considered; the choice; the reason; and what it costs or rules out. Include the plan's big choices (the
   books worked out from the records instead of typed; void instead of delete; the month lock; the two profit
   views; prepayment only) and every choice you make while building, small or large (a field name, a rounding
   rule, how a corner case is posted). When you change your mind, add a new entry that replaces the old one;
   never erase the history.
3. **`docs/accounting/stages.md`, what each stage did.** For each stage: what was built, the files, the
   tests added, what was checked by hand and on which screens, what is known to be missing or limited, and
   anything left for a later stage.
4. **`docs/accounting/glossary.md`, the words.** Every accounting term in Arabic and English as the screens use
   it, with its meaning in one plain line (مدين / debit, دائن / credit, قيد / entry, ميزان المراجعة / trial
   balance, إهلاك / depreciation, سلفة / advance…), and every account code of the chart.
5. **In the code itself:**
   - every new file starts with a comment that says what it is for and points to its section in
     `how-it-works.md`;
   - every posting rule has a comment giving the rule in words, the plan section (for example `§4 refunds`) and
     the decision number when one applies;
   - anything not obvious says *why*, not only what (for example why a cancelled order's printer charge stays
     owed);
   - every test says in its title what it proves.
6. **A check:** `test/acct-docs.test.js` fails when any `src/ledger.js`, `src/acct-*.js` or
   `public/js/admin-books*.js` file has no opening comment, is missing from `how-it-works.md`, or when a
   `store.db` collection or route added by you is not described there. The main chat will not merge without
   the documentation, and reviews it with the code.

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
  everyone who makes the work, «الموردين» / "suppliers" only for sellers of blanks and production supplies.
- **Blanks ≠ production supplies (owner's rule, 3 Dec 2026, #202; D-73):** «خامات سادة» / "blanks" and «مستلزمات
  إنتاج» / "production supplies" are two things everywhere, never one word «خامات» for both; packaging is its own
  kind; a ready-made piece is only a returned made item Management kept (1345 at its full cost, D-73). In the books
  each kind has its stock and cost account from `src/material-kinds.js` (1310 / 5100, 1330 /
  5110, 1340 / 5150; 1300 «المخزون» is their group): post with `ledger.stockAccountOf` / `usedAccountOf`, never a
  number. Supplies handed to a printer or workshop are spent that day (5110). An old line typed to 1300 stays there;
  the old expense type `materials` reads as `blanks`.
  Layouts work at 360 px, mirrored in RTL, no sideways scroll, buttons at least 44 px.
- Protected Management accounts (ezzat and sherif, `src/owners.js`) stay untouched; never push to
  `ccr-ca2b0d23-u6zfx5`, never deploy, never change Hostinger.
