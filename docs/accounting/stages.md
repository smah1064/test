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

## Stage 2: receipts and sub-boxes (built 2 Dec 2026)

**What was built (plan §10.2):**
- Receipt numbers for every money record from the books' start date (D-24, D-25): «س-» in, «ص-» out, one series each,
  never reused, a voided record keeps its number; existing records get theirs at start-up. Receipts written by hand
  (in or out of a place, against an account; Finance's over the limit waits for Management; cancelled by Management
  only, kept as «ملغي»). Photos: up to 5 per receipt, JPEG ≤ 1600 px, for Management and Finance (and a box holder
  their own box's), behind the sign-in; in every backup.
- Sub-boxes: Management opens a box for a team member with money from a place; the holder records expenses from
  «صندوقي» on «اليوم» with photos from the camera; Management approves (it counts as an expense then) or rejects with
  a reason (owed by the person: 1410, taken from the salary in stage 4); an expense over the limit waits before it is
  paid and is decided «ادفع من الخزنة الرئيسية» or «زوّد الصندوق الأول» (the receipt names the box); refill with the
  approved total; close. The new account 1450 holds what waits for review (D-28).
- Screens: «الصناديق الفرعية» (acc-2), «صندوقي» (acc-2 phone), «الإيصالات» (acc-3); «خلاصة الفلوس» shows the boxes, what
  waits for review, the requests over the limit and the cards; the opening takes each box's money; the Excel gets the
  «الإيصالات» sheet.

**Files:** new `src/acct-receipts.js`, `src/acct-boxes.js`, `public/js/admin-books-boxes.js`,
`public/js/admin-books-receipts.js`; changed `src/acct-routes.js`, `src/ledger.js` (1450, the boxes in the opening,
the collections), `src/acct-excel.js` (receipts sheet), `src/roles.js` (the routes), `src/backup.js` (comment),
`public/js/admin-books.js` (the parts registry, photos, the home's stage-2 parts), `public/js/admin-today.js`
(«صندوقي»), `public/js/i18n-admin-books.js`, `public/css/admin-books.css`, `public/admin.html` (the two scripts); wiring
in `src/app.js`: the team list passed to the mount.

**Tests added:** `test/acct-boxes.test.js` (11: numbering, every box rule, the balanced shop with boxes and manual
receipts, and the routes with their permissions); `test/e2e/acct-boxes.e2e.js` (4: «صندوقي» on a phone with a photo and
a request over the limit, Management's review both ways and the refill, the receipts with a voucher, a photo and a
receipt by hand, the phone layout in both languages). The stage-1 tests now expect five tabs (four and «المزيد» on a
phone).

**Checked by hand:** «الصناديق الفرعية», «الإيصالات» with a receipt open, «صندوقي» opened from «اليوم», and «خلاصة الفلوس»,
in Chromium at 1366 and 360 px, Arabic and English, against acc-2, acc-2-phone and acc-3. Found and fixed: the
numbers were taken only on the next write (now also at start-up and before the list is read); the review buttons were
36 px on a phone; a box now opens under the list by itself (the one with a request, else the most waiting), as in the
picture.

**Known limits:** a holder can't take back a photo once sent (Management or Finance can); the box statement is the
browser's print of the box (D-27). Salaries taking back what is owed come with stage 4.

## Stage 3: cheques (built 2 Dec 2026)

**What was built (plan §10.3):** cheques received and paid, post-dated ones too, against a party or an account (D-34),
each with its receipt when recorded (D-35); their statuses in order (D-36) with the bank named; their posting rules; the
supplier's statement and the cash book following them (D-37); front and back photos (Management and Finance); the
reminder 3 days before (and late ones) on «مستني منك», on the cheques' strip and in the morning message to Management
(D-38); «خلاصة الفلوس» gets the fourth tile («٢ شيك ميعادهم خلال ٣ أيام») and the cheques' card; the screen «الشيكات»
(acc-4).

**Files:** new `src/acct-cheques.js`, `public/js/admin-books-cheques.js`; changed `src/acct-routes.js` (routes,
receipts, home, morning message), `src/finance.js` (statement and cash book), `src/roles.js`, `src/ledger.js`
(collections), `public/js/admin-books.js` (the tab, the home), `public/js/admin-books-receipts.js` (a cheque's receipt,
opened from the cheque), `public/js/admin-finance.js` and its words (a cheque's line), `public/js/i18n-admin-books.js`,
`public/css/admin-books.css`, `public/admin.html`; wiring in `src/app.js`: `timers` passed to the mount.

**Tests added:** `test/acct-cheques.test.js` (9), `test/e2e/acct-cheques.e2e.js` (3); the tab lists of the earlier
tests now include «الشيكات».

**Checked by hand:** «الشيكات» (received and paid, one opened with its photo), the home's reminder, at 1366 and 360 px,
Arabic and English, as Finance and Management.

**Known limits:** the morning message's WhatsApp mirrors notify.js's sender (D-38). A cheque from a customer for an order
is noted, not linked to the order.

## Stage 4: payroll (built 2 Dec 2026)

**What was built (plan §10.4):** the employees' own list, each paid monthly, by the day or by the piece, linked to a
dashboard login when they have one (D-45); advances taken back all next month or over N months (D-42); the month's
draft (days, pieces, extra, deductions typed in the table), approved, then paid per person or all at once, each payment
with its out receipt (D-43, D-48); a rejected box expense taken from the next salary (D-44); the payslip as a PDF
(D-46), sent by WhatsApp through a signed link valid 30 days (D-47), and «مرتبي» on «اليوم» for a person with a login;
the posting rules (advance, month approved, salary paid; D-49 for the day); «خلاصة الفلوس» gets the month's payroll on
«مستني منك» (Management only) and the payroll card; the screen «المرتبات» (acc-5).

**Privacy:** the payroll routes need `payroll` (Management only). Finance sees one «مرتبات <الشهر>» line a month in the
reports, the lines and the Excel (D-19), «مرتبات» or «سلفة» with no name on receipts and in the cash book (D-40, D-41),
and never a payslip. `test/acct-payroll.test.js` scans every answer Finance can get for the employees' names.

**Files:** new `src/acct-payroll.js`, `src/acct-payslip.js`, `public/js/admin-books-payroll.js`; changed
`src/acct-routes.js` (routes, home, the signed link, «مرتبي»), `src/roles.js`, `src/ledger.js` (collections),
`public/js/admin-books.js` (the tab, the home), `public/js/admin-today.js` («مرتبي»), `public/js/i18n-admin-books.js`,
`public/css/admin-books.css`, `public/admin.html`; wiring in `src/app.js`: `linkKey` and `siteUrl` passed to the mount.

**Tests added:** `test/acct-payroll.test.js` (6, with the Finance privacy scan), `test/e2e/acct-payroll.e2e.js` (3); the
tab lists of the earlier tests now include «المرتبات».

**Checked by hand:** «المرتبات» (a draft, approved, paid), the payslip PDF in both languages, «مرتبي» on a phone, at
1366 and 360 px, Arabic and English, as Management, Finance (no tab) and a person with a linked login.

**Known limits:** no social insurance or tax (Management: none for now). A payslip link forwarded by the worker opens
for anyone for 30 days (D-47). An employee who leaves is turned off (`active: false`), never removed.

## Stage 5: partners, assets, year close, start again (built 2 Dec 2026)

**What was built (plan §10.5):** «الشركاء والأصول» (acc-6): Ezzat and Sherif side by side (capital, capital added,
drawings with their receipts, 50 % of each month's profit, balance today; the two add up to the partners' share on the
balance sheet), «+ سحب» and «+ رأس مال»; the machines (bought from a place, on credit, or in the opening; D-50) spread
over their life month by month (D-51), sold or thrown away (D-52); the machines in the opening balances (acc-8); the
year close (D-53); «ابدأ الدفاتر من جديد» with the backup first, lists A and B, the typed word (D-54); «خلاصة الفلوس»
gets the partners' card.

**Files:** new `src/acct-assets.js`, `src/acct-reset.js`, `public/js/admin-books-partners.js`; changed
`src/acct-routes.js` (routes, the opening's machines, receipts), `src/ledger.js` (the `assets` collection, the year
close, the cache knows the month), `src/finance.js` (statement and cash book), `src/roles.js`,
`public/js/admin-books.js` (the tab, setup's machines, year close and start again), `public/js/admin-finance.js` and its
words, `public/js/i18n-admin-books.js`, `public/css/admin-books.css`, `public/admin.html`. No wiring in `src/app.js`.

**Tests added:** `test/acct-assets.test.js` (5), `test/acct-reset.test.js` (2, with the every-key test),
`test/acct-final.test.js` (2: the whole check and the biggest case), `test/e2e/acct-partners.e2e.js` (3); the fixture
gets `everything()` (boxes, receipts, cheques, payroll, machines on a generated shop).

**The whole check (after stage 5):** a generated shop with every record kind, three seeds: every entry balanced, the
balance sheet on any day, and the books equal to every screen; the biggest case (5,000 orders, 2,000 expenses, 300
bills, 50 boxes, 12 payroll months) in about 0.35 s; the Finance privacy scan (`test/acct-payroll.test.js`); start
again (`test/acct-reset.test.js`).

**Checked by hand:** «الشركاء والأصول» and «إعداد الدفاتر» (machines, year close, start again) at 1366 and 360 px, Arabic
and English, as Management and Finance (no tab).

**Known limits:** a machine bought on credit is typed on the partners page, not in the bills' screen (D-50). Start again
keeps the receipt counters (D-54).

## Screenshots for the [MERGE] issue (2 Dec 2026)

`docs/accounting/screens/`: every books screen with made-up example data (the same as the preview script), at 1366 px
in Arabic and English and at 360 px in Arabic, plus «اليوم» with «صندوقي» and «مرتبي» on a phone. Compare each with its
approved picture in `docs/accounting/pictures/`. Taking them found one bug, fixed before the merge: moving straight from
one books tab to another drew the new tab once with the last tab's data (a page error); a browser test now walks every
tab both ways.


## After the release: the testers' issues of 2 Dec 2026 (#185 to #194)

The day the books went live, the testers filed ten issues; all fixed the same day (decisions D-58 to D-65; how-it-works
§8b): a partner's receipt named «[object Object]» and signed «owner» (#185); «الحسابات» on a phone (row 1 folded, the lead
behind «ⓘ», toolbar buttons on one line; Management's approved picture, #186); a place going below zero asked first and
shown in red on «مستني منك» (#187); an amount too large with its own words (#188); receipt numbers on the ledger's lines
(#189); the receipts' search in any digits (#190); a box not closed while a spend waits, a stuck one decided from
«الإيصالات» (#191); the salaries' reminder only for a month with someone to pay (#192); the books' tables as cards on a
phone (#193); "refill first" with enough in the box (#194).

A second batch came the same afternoon (#195 to #200, D-66 to D-71): «+ أصل» broken in two; «صندوقي»'s failed photo
hidden and no way to add it; the printed box statement with buttons and empty states; approval cards with raw fields;
salaries approved out of order or ahead; the Arabic payslip's decimal mark printed as a box. #192's later comment (a
month before the start date reminded after starting again) was covered by D-62.

**Tests added:** `test/acct-qa-2dec.test.js` (10), six in `test/acct-books-ui.test.js`, `test/e2e/acct-qa-2dec.e2e.js`
(10); `test/acct-boxes.test.js` closes its box after deciding the spend left waiting.

**Left for the main chat:** the older cash book forms in «الخزنة والبنوك» don't ask before a place goes below zero (their
balances don't include the books' opening, D-60); the shared `badAmount` words in `src/i18n.js` name 10,000,000 as the
most while the money routes take up to 100,000,000 (D-64); the approval gate's three lines that show the books' cards in
words (how-it-works §8, D-69).
