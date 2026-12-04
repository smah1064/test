# «الدفاتر» The books: decisions and their reasons

Every decision about how the books are built, numbered. Each one says when, who decided, the question, the options
considered, the choice, the reason, and what it costs or rules out. Management's decisions are on issue #142 (read
all its comments); the plan is `README.md`; the code is explained in `how-it-works.md`.

A decision that changes gets a **new** entry that names the one it replaces ("Replaces D-n"); the old entry stays,
marked "Replaced by D-m". Nothing here is ever erased.

---

## Management's decisions (the plan's big choices)

### D-1. The books are worked out from the records, not typed
- **Date / who:** 1 Dec 2026, Management (#142, answer 1), drawn up by the main chat (plan §2).
- **Question:** Does the team type journal entries (debit / credit), or does the system make them?
- **Options:** (a) a separate journal the team types; (b) entries made and stored when each record is saved;
  (c) entries worked out from the records every time they are read.
- **Choice:** (c). `src/ledger.js` turns the shop's records into entries on every read (cached until the data
  file changes). Only what has no other home is stored: the opening balances, a manual entry, the year close.
- **Reason:** nobody types debit or credit (Management's words: "the system makes the entries itself"); the books
  can never drift from the screens, because an edited or voided record changes its entry on the next read; every
  line keeps a link to its source record, so every number opens down to its receipt.
- **Cost:** the rules run again after every change to the data file. They are kept fast (a test: a year of 5,000
  orders reports in under a second) and cached by the file's stamp. A rule changed in the code changes past
  entries too; the month lock (D-3) and the year close keep closed periods from moving unnoticed.

### D-2. Void, never delete
- **Date / who:** 1 Dec 2026, plan §5.2 (Management approved the plan).
- **Question:** What happens when a money record (an expense, a payment to a supplier, a return, a cash
  movement) is taken back?
- **Options:** (a) delete it (what the screens did before); (b) mark it `void` and keep it.
- **Choice:** (b): `void: { at, by, byName, why? }`, as bills already had. Lists hide voided records; the books
  skip them; a receipt keeps its number and shows «ملغي».
- **Reason:** a receipt number is never reused and the history of money is never lost; the activity log and the
  books can always explain what happened.
- **Cost:** every place that reads these lists must skip `void` ones (done in `src/finance.js`,
  `src/accounting.js`, `src/ledger.js` and the limit checks in `src/app.js`).

### D-3. The month lock
- **Date / who:** 1 Dec 2026, plan §2.
- **Question:** How do the worked-out books stay stable once a month has been handed to the accountant?
- **Choice:** Management closes months in «إعداد الدفاتر» (`books.closedThrough: 'YYYY-MM'`). The server refuses
  any money record dated in a closed month (new, changed or voided) with `409 monthClosed`, until Management
  reopens it.
- **Reason:** D-1 means an old record changed would change old reports; the lock makes that impossible by mistake.
- **Cost:** a late bill for a closed month needs Management to reopen the month (or to date it in an open one).

### D-4. Two views of profit, both kept
- **Date / who:** 1 Dec 2026, plan §2.
- **Choice:** today's «الأرباح والطلبات» (by order date, costs per product) stays as it is; the books follow
  accounting rules (a sale counts when the order ships, costs when they happen). The reports say so in one line.
- **Reason:** Management uses the quick view daily; the accountant needs the rule-based one. Neither replaces the
  other.

### D-5. Prepayment only
- **Date / who:** 1 Dec 2026, owner's standing rule (CLAUDE.md).
- **Choice:** nothing in the books depends on cash on delivery. Old `cod` orders predate 1 Dec; one marked paid
  after the start date would post to the cash box like a transfer (plan §4), but none is expected.

### D-6. A books start date and opening balances, set by Management later
- **Date / who:** 1 Dec 2026, Management (#142, "last four answers", 4).
- **Choice:** only records dated on or after `books.startDate` make entries; everything before is summed up by the
  opening balances, entered once in «إعداد الدفاتر». Until a start date is set, the books' screens show «حدد تاريخ
  بداية الدفاتر» and the reports stay empty.

### D-7. Who sees what
- **Date / who:** 1 Dec 2026, Management (#142; plan §7).
- **Choice:** new permissions `books.view`, `books.edit` (Management and Finance), `boxes.review`, `payroll`,
  `books.setup` (Management only). Finance never sees a person's pay: salaries are one line per month for anyone
  without `payroll`, in every screen, answer and Excel. Operations sees no amounts.

---

## Decisions made while building (this chat)

### D-8. Records dated before the start date
- **Date / who:** 1 Dec 2026, the accounting chat (stage 1).
- **Question:** What happens to an order paid before the start date and shipped after it? To stock bought before?
- **Options:** (a) leave every record of an "old" order out of the books, whatever its date; (b) every event
  counts by its own date, and the opening balance holds what the earlier events left.
- **Choice:** (b). Each event (a payment, a refund, a shipment, a stock movement…) counts by its own Cairo day.
  Events before the start date make no entries; for the four accounts the system keeps by itself (materials stock
  1300, customers' advance payments 2300, wallet credit 2310, refunds due 2320) the opening amount is worked out
  from those earlier events and shown greyed in «إعداد الدفاتر», the way the picture shows the stock. Everything
  else (cash per place, machines, owed to us, owed to suppliers and printers & workshops, the partners' capital)
  is typed.
- **Reason:** money is real: a transfer that arrives after the start date must be in the cash place, and an order
  shipped after it is a sale of that period. With (a) the cash in the books would differ from the cash book, and
  the always-balanced cross-checks (place = cash book, 2310 = wallets, 1300 = stock) would not hold. Orders
  shipped before the start date are not sales in the books, as Management said.
- **Cost:** an order placed before the start date and shipped after it counts as a sale after it. With
  «ابدأ الدفاتر من جديد» before launch, only test orders are in that position.

### D-9. The courier's cost is counted once
- **Date / who:** 1 Dec 2026, the accounting chat (stage 1).
- **Question:** The plan counts the courier's cost when an order ships (Dr 5300 / Cr 2500), and also lists expenses
  of the category «شحن» under 5300. Both together count the same courier twice.
- **Options:** (a) both, as written; (b) only the expenses; (c) the cost at shipping, and an expense «شحن» is the
  courier being paid (it settles 2500).
- **Choice:** (c). An expense of a category whose account is 5300 posts Dr 2500 / Cr the place.
- **Reason:** the owner complained on 29 Nov that the courier's invoice paid as "shipping" was counted twice in
  «الأرباح والطلبات»; that screen now leaves those expenses out of the profit. The books do the same, and every
  order carries its courier cost at shipping (its `actualShipping`, else the usual cost).
- **Cost:** if the courier's real invoices differ from the costs at shipping, 2500 shows the difference; the
  accountant settles it with a manual entry.

### D-10. A capital deposit or drawing with no partner
- **Date / who:** 1 Dec 2026, the accounting chat (stage 1).
- **Question:** Capital and drawings now name the partner (`partnerId`, plan §5.4). What about the ones recorded
  before that field existed?
- **Choice:** shared 50 / 50 between Ezzat and Sherif (their agreed shares), and flagged `noPartner` in the ledger.
- **Reason:** the shares are 50 / 50 (#142, answer 9); nothing else is known about them.

### D-11. A first count of a place after the start date
- **Date / who:** 1 Dec 2026, the accounting chat (stage 1).
- **Question:** The cash book treats a place's first count as its starting amount. The plan says it posts nothing
  once the books have opening balances. What if a place is counted for the first time after the start date (a
  new place)?
- **Choice:** it posts like any count: money found is other income (4500), money short is a cash difference
  (6995), flagged «أول جرد». Before the start date it posts nothing (the opening balance covers it).
- **Reason:** the place's balance in the books must stay equal to the cash book's (the cross-check); the flag
  tells the accountant to move it to capital with a manual entry if that is what it was.

### D-12. An order shipped with less money held than its total
- **Date / who:** 1 Dec 2026, the accounting chat (stage 1).
- **Question:** At shipping the plan takes the order's total out of 2300. What if part of the money was already
  given back before shipping, or the order was not fully paid?
- **Choice:** the shipment takes what the order holds in 2300 (up to its total). The rest is a refund before
  shipping (4400) up to what was refunded, and anything still missing is owed to us (1350, named with the order).
- **Reason:** 2300 stays the real money held for each order, never negative; the difference is explained.

### D-13. A cancelled order's money still to give back
- **Date / who:** 1 Dec 2026, the accounting chat (stage 1), following plan §4.
- **Choice:** at the cancel, whatever the order still holds in 2300 (after its credit went back to the wallet,
  which is written a moment later and is applied first) moves to 2320 «مبالغ مستحقة للعملاء». Later refunds
  take from 2320.
- **Reason:** what the customer paid in money stays visible until it is refunded (as «لسه هيترجع» in today's
  screen), and credit that went back to the wallet is not counted twice.

### D-14. Account codes for places and boxes follow their order
- **Date / who:** 1 Dec 2026, the accounting chat (stage 1), from plan §3.
- **Choice:** the cash places are 1101, 1102… in the order of `finance.placesOf` (archived places keep their slot);
  sub-boxes are 1150, 1151… in the order of `db.boxes`. Typed lines (opening, manual) store the code.
- **Reason:** places and boxes are archived, never removed, so the order and the codes stay put.
- **Cost:** reordering the places in «الخزنة والبنوك» would renumber them; the screen there never reorders
  (new places are added at the end).

### D-15. Expense categories as data, today's ids kept
- **Date / who:** 1 Dec 2026, plan §3.
- **Choice:** `db.expenseCategories [{ id, code, name { en, ar }, archived?, monthly? }]`. Until Management saves
  the list, the default (today's ids `materials printing shipping marketing rent salaries equipment other`
  plus the picture's `utilities bankFees government transport hospitality packaging`) is used. A new category
  gets the next free 69xx code and the id `c<code>`. A category is archived, never removed (old expenses keep it).
- **Names:** the picture's words: إيجار، كهربا ومية ونت، مرتبات، إعلانات، شحن، تغليف، أجهزة وصيانة، مصاريف بنك
  ودفع، حكومة، مواصلات، ضيافة، خامات، طباعة، أخرى.

### D-16. Monthly expenses are proposed, then confirmed
- **Date / who:** 1 Dec 2026, Management (#142, answer 8) and plan §6.
- **Choice:** a category may carry `monthly: { amount, day (1–28), placeId?, rough? }`. Each month, from its day,
  «مستني منك» shows it with «أكّد» (it becomes an ordinary expense, the amount can be changed) or «فوّت»; seven
  days before, it shows as coming. What was done is kept in `db.monthlyDue`. The last three months are shown.
- **Reason:** "recurring expenses are recorded each month and confirmed": nothing counts until a person says so.
- **Why days 1–28:** every month has them.

### D-17. Rounding
- **Date / who:** 1 Dec 2026, the accounting chat (stage 1).
- **Choice:** every line is rounded to piastres (2 decimals) when an entry is made, and an entry whose two sides
  differ by more than half a piastre is a programming error (it throws). A 50 / 50 split gives the first partner
  the amount rounded down and the second the rest, so they add up exactly.

### D-18. The opening must balance before it is saved
- **Date / who:** 1 Dec 2026, plan §4 (opening balances).
- **Choice:** the server refuses an unbalanced opening (`409 openingUnbalanced` with the difference). The partners'
  capital is normally what makes it balance (what we have − what we owe).

### D-19. Salaries are redacted on the server, not hidden on the screen
- **Date / who:** 1 Dec 2026, the accounting chat (stage 1), for D-7.
- **Choice:** for anyone without `payroll`, the server answers with the salaries' lines (6300, 2400 and the payroll
  records) folded into one line per month, with no name: `ledger.redactBooks` and `accountLedger(…, { redact })`.
- **Reason:** what the browser never receives cannot leak (a test scans every answer for the employees' names).

### D-20. The books' server words live in the books' own file
- **Date / who:** 1 Dec 2026, the accounting chat (stage 1).
- **Question:** The refusals (`monthClosed`, `openingUnbalanced`…) need words in both languages. They belong in
  `src/i18n.js` MESSAGES, which is shared and not one of the files this chat may change.
- **Choice:** `src/acct-routes.js` keeps them in `WORDS` and adds them to `MESSAGES` when it loads.
- **Reason:** every books word stays in one place, and the shared table is untouched (nothing for the main chat to
  merge by hand).

### D-21. A tab shows only once its stage is built
- **Date / who:** 1 Dec 2026, the accounting chat (stage 1).
- **Choice:** the second row lists all eight tabs of the picture in `VIEWS`, each with its stage; only built ones show
  (`BUILT` in `public/js/admin-books.js`). The «خلاصة الفلوس» tiles and cards likewise show only what exists.
- **Reason:** a tab that opens onto nothing would look broken; all five stages go live together anyway, so the full
  row is what the team will see at release.

### D-22. Where the books' parts sit on a phone
- **Date / who:** 1 Dec 2026, the accounting chat (stage 1), from Management's answer "the 4 most used, then
  «المزيد»" (#142).
- **Choice:** the four first are «خلاصة الفلوس», «الصناديق الفرعية», «الإيصالات», «التقارير» (the daily ones); the rest
  are in the «المزيد» sheet; the tab chosen always shows in the row. On a phone every button and box of the books is
  at least 44 px tall and nothing scrolls sideways (the browser test checks both).

### D-23. Expense categories show their data names everywhere
- **Date / who:** 1 Dec 2026, the accounting chat (stage 1), following D-15.
- **Choice:** the expense form and the expenses list in «المصروفات» name a category from the data list (so a rename in
  «إعداد الدفاتر» shows at once); the page's old words are used only if the data has no name.
- **Cost:** today's old names («خامات ومنتجات», «إيجار وفواتير»…) become the picture's («خامات»، «إيجار»…).

### D-24. Receipt numbers are taken in the write that saves the record, by one wrapper
- **Date / who:** 1 Dec 2026, the accounting chat (stage 2).
- **Question:** The plan says a number is taken under the store's lock when a money record is made. There are a dozen
  money routes in `src/app.js` (payments, refunds, expenses, bills, supplier payments, cash moves…).
- **Options:** (a) a line in each money route; (b) number the records on read; (c) one wrapper around `store.mutate`
  that, after each change, numbers every money record that has none, in the order they were made.
- **Choice:** (c), in `src/acct-routes.js` (`assignMissing` in `src/acct-receipts.js`).
- **Reason:** every write already holds the lock, so the number is taken in the same locked write as the record (never
  twice, never reused); no money route needs a change, so a new money route can't forget it; (b) would make numbers
  that could change. Records are numbered only from the books' start date.
- **Cost:** the money records are scanned on every write (a few milliseconds for a year of orders; the biggest-case
  test covers it).

### D-25. Which records get a receipt
- **Date / who:** 1 Dec 2026, the accounting chat (stage 2), from plan §6.
- **Choice:** in: a transfer recorded on an order, a deposit, money back from a closed box, a receipt by hand in; out:
  a refund, an expense paid from a place (when it was paid, for one typed with no place), a payment to a supplier or a
  printer / workshop, a withdrawal, a transfer between places (one receipt, out of the place it left), money given to
  a box, a box expense, a receipt by hand out. No receipt: a count (no money changes hands), an order marked paid with
  no amount typed (nothing was counted), a box expense over the limit until it is paid.

### D-26. A receipt's number shown in English
- **Date / who:** 1 Dec 2026, the accounting chat (stage 2).
- **Choice:** stored as «س-00214» / «ص-00132» (one form in the data); the Arabic page shows «س-٠٠٢١٤», the English page
  "IN-00214" / "OUT-00132"; the search finds either.

### D-27. Print and PDF from the browser; WhatsApp as a message
- **Date / who:** 1 Dec 2026, the accounting chat (stage 2).
- **Question:** The pictures show «اطبع», «PDF» and «واتساب» on a receipt, and «كشف الصندوق (PDF)» on a box.
- **Choice:** print and PDF use the browser's print (which saves a PDF), showing only the voucher or the box; WhatsApp
  opens a message with the receipt's words (number, day, who, amount, what for). No file is sent outside.
- **Reason:** the voucher is already drawn exactly; a server-made PDF with Arabic shaping comes with the payslips
  (stage 4), where a file must reach a worker without a login.

### D-28. A box expense waiting for review sits in 1450, not in the box
- **Date / who:** 1 Dec 2026, the accounting chat (stage 2).
- **Question:** The plan posts nothing while a box expense waits for review. But the money has left the box: its
  balance in the books would then be higher than what is in it, and the balance sheet picture shows «مصروفات صناديق
  مستنية المراجعة ٢٬٧٦٠» as a line of its own.
- **Choice:** a new asset account 1450 «مصروفات صناديق مستنية المراجعة». Spent: Dr 1450 / Cr the box. Approved: Dr
  the category / Cr 1450. Rejected: Dr 1410 / Cr 1450.
- **Reason:** the box in the books always equals the money in it (a test checks it), the expense still counts only
  once approved (Management's answer 2), and the balance sheet reads as the picture.

### D-29. An approved box expense counts on the day it was approved
- **Date / who:** 1 Dec 2026, the accounting chat (stage 2), from Management's answer 2 ("counts as an expense once
  approved").
- **Cost:** an expense spent on 30 Nov and approved on 2 Dec is December's expense; its receipt keeps 30 Nov.

### D-30. "Refill first" refills by what the box lacks, and the expense is approved at once
- **Date / who:** 1 Dec 2026, the accounting chat (stage 2), from the picture («يتحول ٤٬٥٠٠ ج.م. من الخزنة للصندوق
  (إيصال تزويد)، وبعدين يدفع الـ ٥٬٨٠٠ منه»).
- **Choice:** the refill is the expense less what is left in the box (nothing if it has enough); the expense is then
  paid from the box and approved in the same step, since Management said yes before it was paid.

### D-31. Photos before a number
- **Date / who:** 1 Dec 2026, the accounting chat (stage 2).
- **Question:** A request over the limit has no receipt number until it is paid, but the picture shows its photo (the
  supplier's quote).
- **Choice:** its photos are kept under `x-<the expense's id>`; when it gets its number they move to it.

### D-32. Who sees receipt photos
- **Date / who:** 1 Dec 2026, Management's decision 7 (#142), with the holder's own box (the «صندوقي» picture shows the
  holder's own photos).
- **Choice:** Management and Finance (`books.edit`) see and add every receipt's photos; a box holder sees and adds the
  photos of their own box's expenses only; nobody else, and never through a public address (`private, no-store`). The
  server keeps each photo as a JPEG of at most 1600 px without its hidden details (camera, place).

### D-33. A box expense within the limit must fit in the box
- **Date / who:** 1 Dec 2026, the accounting chat (stage 2).
- **Choice:** an expense within the limit larger than what is left is refused («الصندوق فيه … بس»); Management then
  refills the box. Over the limit, Management's two ways cover a box that lacks the money.
- **Reason:** the box can't pay what it doesn't hold, and its balance never goes below zero.

### D-34. A cheque is against an account or a supplier, printer or workshop
- **Date / who:** 2 Dec 2026, the accounting chat (stage 3).
- **Choice:** a cheque names a party (a supplier or a printer / workshop: its account 2100 or 2150 and its statement)
  or an account of the chart (owed to us 1350, other income 4500, an expense, a partner's capital…); never a place, a
  box or the cheques' own accounts. A cheque from a customer for an order is recorded against 1350 or 4500 with the
  order in its note (orders are paid by transfer: D-5).

### D-35. A cheque's receipt is made when it is recorded
- **Date / who:** 2 Dec 2026, the accounting chat (stage 3), from the receipts picture (a cheque's receipt «س-…» into
  «شيكات تحت التحصيل»).
- **Choice:** one receipt per cheque, when it is received (in) or written (out). Clearing or cashing it is a status,
  with no second receipt; the bank's movement shows in the cash book and the books.

### D-36. The order of a cheque's statuses
- **Date / who:** 2 Dec 2026, the accounting chat (stage 3).
- **Choice:** received: held → deposited → cleared or bounced (held may go straight to cleared or bounced; deposited may
  go back to held, a deposit typed by mistake). Paid: issued → cashed, bounced or cancelled. Cleared, cashed, bounced and
  cancelled are final: a new cheque is recorded for a new attempt. A bank is required for deposited, cleared and cashed.

### D-37. Cheques on the supplier's statement and in the cash book
- **Date / who:** 2 Dec 2026, the accounting chat (stage 3).
- **Question:** a cheque paid to a supplier changes what we owe them; one cleared changes the bank. Today's screens
  («الموردين والمطابع والورش», «الخزنة والبنوك») didn't know cheques.
- **Choice:** `src/finance.js` lists them: on the party's statement (paid like a payment, a refund cheque from them the
  reverse, bounced or cancelled ones count for nothing) and in the cash book (cleared in, cashed out).
- **Reason:** the books and the screens must agree (the cross-checks test it).

### D-38. The morning message, and how it is sent
- **Date / who:** 2 Dec 2026, the accounting chat (stage 3), for decision 5 ("a reminder 3 days before the due date")
  and plan §10.3 ("the morning message to Management, using src/notify.js").
- **Question:** `src/notify.js` has no daily message and doesn't export its WhatsApp sender; it isn't one of the files
  this chat may change.
- **Choice:** the message is sent from `src/acct-routes.js`: the email with `notify.emailTo` to `ADMIN_EMAIL`, the
  WhatsApp with the same CallMeBot settings and address notify.js uses for Management's alerts (`CALLMEBOT_PHONE`,
  `CALLMEBOT_APIKEY`). Once a day after 8:00 Cairo time; `books.morningSent` keeps it to one even with two copies of the
  site; each cheque listed is marked `remindedAt` (shown as «التنبيه: اتبعت … ✓»).
- **Cost:** a second copy of the CallMeBot call (six lines). If the main chat prefers, notify.js can export a small
  `adminMessage(text)` and this calls it instead: said in the `[MERGE]` issue.

### D-39. Who records and moves cheques
- **Date / who:** 1 Dec 2026, Management (#142, answer C): Finance records cheques and moves them through their
  statuses; Management sees everything and gets the same reminders.
- **Choice:** `books.edit` (Finance and Management) records and moves them; a cheque we pay over the limit waits for
  Management like any payment; one received never waits (no money leaves). Their photos are for Management and Finance.

### D-40. Receipts that pay a salary name no one for Finance
- **Date / who:** 2 Dec 2026, the accounting chat (found by stage 2's full test run, fixed in stage 3), for D-7 and
  D-19.
- **Question:** the receipts list (and the Excel's «الإيصالات» sheet) showed each money record's description, and an
  expense typed under «مرتبات» often names the person paid.
- **Choice:** for anyone without `payroll`, a receipt that pays a salary (an expense whose category's account is 6300;
  stage 4's salaries and advances) shows «مرتبات <الشهر>» and no name, in the list, the one receipt, the search and the
  Excel. Management sees them in full.

### D-41. «الخزنة والبنوك» lists the books' own money moves
- **Date / who:** 2 Dec 2026, the accounting chat (stage 3).
- **Question:** stage 2's boxes and receipts by hand (and stage 4's advances and salaries) move money in and out of
  the places, but the cash book screen only knew today's records: its balances would differ from «خلاصة الفلوس».
- **Choice:** `finance.cashMoves` lists them too (with their own row words: «فلوس لصندوق فرعي»، «إيصال بالإيد»،
  «مرتبات»). A salary or an advance shows only «مرتبات <الشهر>» or «سلفة» with no name (Finance sees this screen).

### D-42. An advance: all from the next salary, or over N months
- **Date / who:** 1 Dec 2026, Management (#142, answer 7), built by the accounting chat (stage 4).
- **Question:** how is an advance («سلفة») taken back?
- **Choice:** Management chooses per advance: all from the next month's salary, or in N equal parts (2 to 24) starting
  the month after it was given. The parts are worked out in piastres and the last takes what is left (1,000 over 3:
  333.33, 333.33, 333.34), so they always add up to the advance. The card shows the months before saving. A month never
  takes back more than is still owed; Management may type a different amount for one month in the draft.

### D-43. Salaries are counted when the month is approved, paid separately
- **Date / who:** 1 Dec 2026, the accounting chat, from plan §4 and Management's decision 8.
- **Question:** when do salaries enter the books, and how are advances and deductions shown?
- **Choice:** approving a month records each person's gross as an expense owed to them (Dr 6300 / Cr 2400); what is
  taken back from the salary (an advance: Cr 1400; a rejected box expense: Cr 1410) comes off what is owed. Paying is a
  separate step per person (Dr 2400 / Cr the place, with an out receipt), so a month approved and partly paid shows
  exactly what is left to pay in 2400. "Other deductions" lower the gross itself (a penalty is not an expense).
- **Cost:** one entry per person per month, plus one per payment; the profit counts salaries in their month even when
  they are paid early next month.

### D-44. A rejected box expense is taken from the next salary, all of it
- **Date / who:** 1 Dec 2026, Management (#142, decision 5c), built in stage 4.
- **Question:** a rejected sub-box expense is money the holder owes (1410, stage 2). How is it collected?
- **Choice:** the next month approved takes all of it from the person's salary (the employee is found through their
  login, which holds the box). The payslip says «خصم: مصروف اترفض»; «مرتبي» lists the rejected expenses and why.
  Management may type a smaller amount for that month; the rest waits for the next.

### D-45. Employees are their own list, linked to a login when they have one
- **Date / who:** 1 Dec 2026, Management (#142, answer 5: about 10 people, most without a dashboard login), the
  accounting chat.
- **Question:** the team list («الفريق والصلاحيات») holds dashboard logins; most workers have none.
- **Choice:** `employees` is a list of its own in the books (name, job, phone, how paid). An employee may be linked to
  one login (`staffId`, one employee per login): that person then sees «مرتبي», and their box's rejected expenses are
  theirs to repay. The protected accounts and the team list are not touched. Only Management (`payroll`) sees or edits
  the list.

### D-46. The payslip as a PDF made on the server
- **Date / who:** 1 Dec 2026, Management (#142, answer 5: a worker without a login gets it by WhatsApp as a PDF);
  picture acc-5-payslip-phone.
- **Choice:** one A5 page made with pdfkit (already used for the calendars) and the Cairo font, laid out with
  `calendar-grid.drawText` (pdfkit does not order right-to-left text). Arabic-Indic digits in Arabic. Cairo has no
  Arabic thousands mark «٬», so the PDF uses a plain comma, as the picture does («٥,٠٠٠»). A receipt number is printed
  without its hyphen and leading zeros («ص 132») because the mixed direction otherwise reverses it.

### D-47. The WhatsApp link: signed, 30 days, under /api/admin/
- **Date / who:** 1 Dec 2026, the accounting chat, for answer 5.
- **Question:** how does a worker with no login open their payslip, without making salaries public?
- **Choice:** «ابعت القسيمة واتساب» makes a link with a token (the month, the employee, the language, an expiry 30 days
  on) signed with HMAC-SHA256 under a key derived from the site's statement key (the same way the customers' statement
  links are signed). A changed token answers 404, an old one 410; nothing lists them. The route is
  `GET /api/admin/payslip` so that it opens during the private preview (that prefix stays open; the dashboard's own data
  there still needs a sign-in). The message opens WhatsApp with the worker's number (Egyptian 01… made 201…).
- **Cost:** anyone the worker forwards the link to can open it for 30 days; the payslip holds only that person's month.

### D-48. Approve, pay, reopen
- **Date / who:** 1 Dec 2026, the accounting chat, for Management's decision 8 (salaries prepared and paid by
  Management only).
- **Choice:** a month is a draft until «اعتمد الشهر»: the days, pieces, extra and deductions are typed in the table and
  kept as a draft; its lines are worked out again on each read. Approving fixes the lines (later changes to an employee
  do not change an approved month). Paying is allowed only on an approved month, never more than a person's net. An
  approved month nobody was paid in may be reopened to put something right; once anyone is paid it may not (a payment
  has its receipt). Every payroll route needs `payroll`, which only Management has; there is no approval step because
  Management is the one doing it.

### D-49. The day a month's salaries go in the books
- **Date / who:** 2 Dec 2026, the accounting chat (found by stage 4's tests).
- **Question:** dated the month's last day, a month approved and paid on the 28th showed «مرتبات مستحقة» upside down
  (paid before owed) until the 31st, and the reports up to today did not show that month's salaries yet.
- **Choice:** the month's entry is dated its last day, or the day it was approved when that is earlier (never before
  the month's first day). A month approved after it ended (the usual case, early next month) is still dated its last
  day, so the profit counts salaries in their month. The month lock checks that same day.

### D-50. How a machine comes into the books
- **Date / who:** 2 Dec 2026, the accounting chat (stage 5), for Management's decision 11 and picture acc-6.
- **Question:** the picture's note says a machine is chosen as «أصل» when its purchase bill is typed, but the bills'
  form (owned by the money screens) has no such choice, and changing it is outside this work.
- **Choice:** three ways. «+ أصل جديد» on the partners page, paid from a place (Dr 1500 / Cr the place, with an out
  receipt, in the cash book) or bought on credit from a supplier (Dr 1500 / Cr 2100, on that supplier's statement like
  a bill); and the machines owned on the start day typed with the opening balances (acc-8). The page's note says
  «لما تشتري ماكينة، دوس «+ أصل جديد» واكتب تمنها وعمرها» instead of the bill. A machine bought before the start day
  can only go in the opening (`assetBeforeStart`).
- **Cost:** a machine bought on credit is typed on the partners page, not in the bills' screen. A bill line on account
  1500 (possible through the server since stage 1) still counts as a machine's cost but has no life: if the bills'
  form gets a «أصل» choice later, it can create the asset from the line.
- **Management's decision (2 Dec 2026, in the main chat, posted on #142):** keep «+ أصل جديد» as built, **and** the
  main chat adds «ده أصل (ماكينة)» to the bills' form after the release. Done: a line with no material ticked «ده أصل
  (ماكينة)», with «عمره كام سنة؟» (1 to 50 years), goes to 1500 naming the machine (`party: a-<id>`); saving the bill makes
  the machine in «الشركاء والأصول» with `from: { billId, partyId }`, its cost the line's total, spread from the bill's
  month. It has no purchase entry of its own and is not listed again on the supplier's statement (the bill is), so its
  cost is counted once. Cancelling the bill voids the machine with it; the machine alone can't be taken back
  (`assetFromBill`). Tests: `test/acct-bill-asset-d50.test.js`, `test/e2e/bill-asset-d50.e2e.js`.

### D-51. Depreciation worked out, month by month, up to the current month
- **Date / who:** 2 Dec 2026, the accounting chat, for decision 11 (straight line) and plan §4.
- **Choice:** (cost − scrap) ÷ life in months, cut to the piastre; the last month takes what is left so the parts add up
  exactly. From the month it was bought (or the start month for one in the opening), each part dated the month's last
  day, worked out on every read (nothing stored, so a change to the machine changes the books at once). Only up to the
  current month: next month's part appears when the month comes (the books' cache knows the month). A report up to
  today leaves the current month's part out until the month ends.

### D-52. Sold or thrown away
- **Date / who:** 2 Dec 2026, the accounting chat, plan §4.
- **Choice:** nothing is spread in the month it goes. Dr 1590 what was spread, Dr the place the price (an in receipt),
  Cr 1500 the cost; a gain to 4500 «إيرادات تانية», a loss to 6950 «أخرى». A machine typed by mistake can be taken
  back (voided) only before any month was spread; after that it is sold or thrown away.

### D-53. The year close
- **Date / who:** 2 Dec 2026, the accounting chat, plan §4 "Year close" and §8 (in «إعداد الدفاتر»).
- **Choice:** Management closes a year once its 12 months are locked (and the year before it is closed). One entry on
  31 December, worked out on every read, moves each income, cost and expense account's balance of the year to 3300.
  The income statement reads a closed year as it was before its close (it leaves that entry out), so last year's
  report still shows its profit; the balance sheet shows it in 3300 and still balances. The partners page counts each
  partner's 50 % of 3300 and of each month not closed. Only the last closed year can be reopened.

### D-54. Start again: what is kept, and the receipt numbers
- **Date / who:** 2 Dec 2026, the accounting chat, for Management's decision 14 and plan §9.
- **Choice:** the backup first (the site's own backup of the whole data folder; nothing is wiped if it fails), then in
  one write lists A and B exactly as the plan says, the receipts' photo files removed, the sub-boxes closed (their
  money is gone), one activity line. The receipt counters are kept: a new receipt never takes a number a test receipt
  already had (Management's rule: a number is never given twice). Everything else is kept on purpose, each collection
  named in `src/acct-reset.js` KEEP with its reason; a test fails when a new collection is in neither list. The typed
  word is «ابدأ من جديد» (or "start again" in English); the new start day is optional.


### D-55. Finance's salaries folded per day, not per month; the opening never folded
- **Date / who:** 2 Dec 2026, the main chat, reviewing the `[MERGE]` (#181) before the release.
- **Question:** D-19 folded every pay entry of a month into one entry dated on the month's last pay date, and the
  opening balances were folded with them when they had a 2400 or 6300 line. Finance's balance sheet on a day in the
  middle of a month then left out advances and salaries already paid (and, with such an opening, the whole opening).
- **Choice:** for anyone without `payroll`, pay entries are folded **per day** (one entry «مرتبات <الشهر>» per date,
  summed per account, no name, no person, no description), and the opening, a year's close and a manual entry are
  **never folded**: they keep their own date and lines; only a name or person on a 6300 / 2400 line is taken off.
  `accountLedger(…, { redact })` folds 6300 and 2400 per day the same way. The cash book (`GET /api/admin/cash`) folds
  salary and advance lines per day and place for anyone without `payroll` (it listed each one with its amount).
- **Reason:** Management's rule is that Finance sees the salaries' total and never a name or payslip (decision 8);
  a total per day keeps that and keeps every date, so Finance's reports equal Management's on any day.
- **Test:** `test/acct-ledger.test.js` (D-19, D-55) and `test/acct-review-181.test.js`.

### D-56. The review's other fixes (#181)
- **Month lock:** also checked when a printer's / workshop's charge is changed (`PATCH /api/admin/job-charges/:id`),
  when waste or a stock count is taken back, and when a customer's payment or a refund is taken back (each on the
  stored record's date).
- **Payroll:** a month with a line below zero (deductions over the pay) is refused at «اعتماد» (`payrollNegative`):
  the books would otherwise take an advance back that nobody was paid.
- **Photos of a salary or advance receipt:** Management only (`payroll`); Finance keeps the others.
- **A photo listed but its file gone:** 404, not a server error.
- **Marketing's ad spend** (`src/marketing.js` `spendSums`) skips a voided «إعلانات» expense (void, never delete,
  §5.2, made it count again).
- **Start again** writes the data exactly as it is to `DATA_DIR/books-start-again/db-before-<time>.json` inside the
  same lock right before the wipe, reads it back and checks it (stops if it differs); that folder is not in the
  backups' clean-up. The full backup is still made first.
- **Left for later (noted, not blocking):** a customer's payment or refund taken back is still removed rather than
  voided (its receipt number goes with it; the activity log and `refundsRemoved` keep it); Finance's new money
  records accept any date in an open month (the older money routes limit a team member to the last 45 days); an
  archived expense category is still accepted by `cleanExpense`; the payslip PDF's unit line uses today's rate.

### D-57. A job's cost follows its sale (work in progress, #184)
- **Date / who:** 2 Dec 2026, Management's decision on #184 ("Yes 1"), built by the main chat.
- **Question:** the books counted a sale on the day its order ships, but a printer's / workshop's charge on the day the
  job is sent. Between the two, and across a month's end, the books showed a loss «الأرباح والطلبات» didn't (the
  tester's example: −6,711 against +35,326 for the same four orders), and the partners' monthly shares moved with it.
- **Choice:** a new asset account **1320 «شغل تحت التنفيذ» / Work in progress**. A job charge for an order's item posts
  Dr 1320 / Cr 2150 the house on its day; on the day the order ships (or is cancelled) Dr 5200 (5500 a gift copy) /
  Cr 1320 (`job-<id>-done`; a cancelled order's flagged «طلب ملغي»). Already shipped or cancelled when the charge is
  typed: straight to 5200 that day, as before. Materials used for an order's item (stock 'use' with its item) do the
  same through 1320 to 5100. 1320 before the start date is carried in the opening by itself, like the stock (1300).
- **Reason:** the cost follows its sale (the usual way), so the books agree with «الأرباح والطلبات» on any day and the
  partners' shares follow the real result.
- **Test:** `test/acct-ledger.test.js` (§4 + #184, and the materials case).

### D-58. A partner's receipt names the partner; Management signs as «الإدارة» (#185)
- **Date / who:** 2 Dec 2026, the testers (#185), fixed by the accounting chat; the wording decided by the main chat.
- **Question:** a drawing's or capital's receipt printed «صرفنا لـ: [object Object]» (the partner's name is `{ en, ar }`)
  and was signed «owner» (the shared password's role).
- **Choice:** `receiptList` keeps the partner's name as `{ en, ar }` and every reader prints it in its language (the
  list, the receipt and its print / PDF / WhatsApp, the search, the Excel in both languages). A receipt's signer is the
  person's name, or «الإدارة» / "Management" for the shared password (`byOf`); never the raw role. The same on a
  cheque's details and the manual entries' list.
- **Test:** `test/acct-qa-2dec.test.js` (#185).

### D-59. «الحسابات» on a phone: row 1 folds, the lead behind «ⓘ», buttons keep their words (#186)
- **Date / who:** 2 Dec 2026, Management approved the UI/UX review's picture (panels 1 and 2, "Send 1 and 2"; branch
  `claude/eloquent-franklin-47zp5q`, `docs/uiux/review-2026-12-02-1230/review-2dec-afternoon.webp`).
- **Choice:** at 600 px or less, while a books tab is open, row 1 «البيع والمصاريف» is one line
  («البيع والمصاريف  الأرباح، الأسعار، المصروفات… ▾», a button with `aria-expanded`) that shows its four tabs on a tap;
  the lead goes behind «ⓘ» next to the open tab's name. The books' toolbar buttons never break their words
  (`white-space: nowrap`) and wrap to a second row instead. The computer and tablets are unchanged.
- **Test:** `test/acct-books-ui.test.js`, `test/e2e/acct-qa-2dec.e2e.js` (the first card in the top third of the screen).

### D-60. A place below zero: asked first, then shown (#187)
- **Date / who:** 2 Dec 2026, the testers (#187); both parts decided by the main chat.
- **Question:** a drawing of 5,000 from a cash box at −985 was saved with no word, and «خلاصة الفلوس» showed −5,985
  like any balance. The sub-boxes refuse (`boxNotEnough`); the main places did not.
- **Options:** (a) refuse; (b) ask to confirm, saying what the place holds; (c) show it afterwards.
- **Choice:** (b) and (c). Before money leaves a place, the books' forms ask «الخزنة (كاش) فيها ١٥ ج.م. بس، متأكد؟»
  (a confirm, not a refusal: a bank can really be overdrawn); the routes behind them send each place's `balance`. A place
  below zero is red on «الفلوس فين؟» and first on «مستني منك» («الخزنة (كاش) بالسالب»), opening its lines.
- **Cost / left:** the older cash book forms in «الخزنة والبنوك» (`public/js/admin-finance.js`) don't ask: their
  balances count from the cash book's own start, not the books' opening, so they would ask wrongly; the home's red line
  catches what they let through.
- **Test:** `test/acct-qa-2dec.test.js` (#187), `test/acct-books-ui.test.js`, `test/e2e/acct-qa-2dec.e2e.js`.

### D-61. A box is not closed while a spend waits; a stuck one can still be decided (#191)
- **Date / who:** 2 Dec 2026, the testers (#191); decided by the main chat (both).
- **Choice:** «اقفل الصندوق» is refused (`409 boxWaitingOne` / `boxWaitingMany`, «فيه ١ مصروف مستني قرارك: اعتمده أو
  ارفضه الأول») while a spend of the box waits for review or a request over the limit waits for a decision. A spend left
  waiting in a box closed before this fix stays on «مستني منك» (its box said «اتقفل»), its box opens closed with ✓ / ✗,
  and its receipt in «الإيصالات» has «اعتمد» / «ارفض» too. A rejection is owed by the person (1410), as always.
- **Test:** `test/acct-qa-2dec.test.js` (#191), `test/acct-boxes.test.js`, `test/e2e/acct-qa-2dec.e2e.js`.

### D-62. The salaries' reminder only for a month with someone to pay (#192)
- **Date / who:** 2 Dec 2026, the testers (#192), the accounting chat.
- **Choice:** «مرتبات <الشهر> لـ … موظفين مستنية اعتمادك» lists last month or this month only when it is not before the
  books' start month and has someone to pay (an employee who had started by then: `payroll.draftLines`), and counts
  those people.
- **Test:** `test/acct-qa-2dec.test.js` (#192).

### D-63. "Refill first" when the box already has enough (#194)
- **Date / who:** 2 Dec 2026, the testers (#194), the accounting chat.
- **Choice:** when the box holds the amount asked, the second way reads «ادفع من الصندوق: فيه كفاية (٦٬٣٠٠ ج.م.)», asks
  for no place, and the server makes no refill; the spend is paid from the box and approved (`review.way: 'box'`). When the
  box lacks some, the words and the refill of exactly what it lacks stay as they were.
- **Test:** `test/acct-qa-2dec.test.js` (#194), `test/e2e/acct-qa-2dec.e2e.js`.

### D-64. Small ones: an amount too large, receipt numbers in the ledger, the search in any digits (#188, #189, #190)
- **Date / who:** 2 Dec 2026, the testers, the accounting chat.
- **Choice:** an amount over the most allowed (100,000,000, the server's `MAX`) says «المبلغ كبير أوي: أقصى حاجة …»
  instead of «اكتب مبلغ أكبر من صفر» (#188). A ledger line that came with a receipt (a drawing, an advance, an expense, a
  salary…) shows the receipt's number and opens it; an order's line keeps its order and carries the number beside it
  (#189). The receipts' search turns what is typed into plain digits («١٬٠٠٠» = 1000, «٢٥٠٫٥» = 250.5) and reads
  «OUT-00002» as «ص-00002» (#190).
- **Left:** the server's own `badAmount` words (src/i18n.js, shared) say "from 0.01 to 10,000,000" while the limit is
  100,000,000; for the main chat to correct.
- **Test:** `test/acct-books-ui.test.js` (#188), `test/acct-qa-2dec.test.js` (#189, #190).

### D-65. The books' tables are cards on a phone (#193)
- **Date / who:** 2 Dec 2026, the testers (#193); decided by the main chat.
- **Choice:** at 600 px or less the receipts list, the boxes list, a box's spends, the cheques, the salaries, the
  machines and the manual entry's (and the opening's machines') lines stack one card per row, each cell with its label,
  as the other dashboard lists do: the number, day and kind first with the amount large, then who / what for, then the
  rest small, the buttons («اعتمد / ارفض», «ادفع») full width. Nothing scrolls sideways; the computer is unchanged.
- **Test:** `test/acct-books-ui.test.js`, `test/e2e/acct-qa-2dec.e2e.js`.

### D-66. «+ …» buttons in the books' tables keep their words (#195)
- **Date / who:** 2 Dec 2026, the testers (#195), the accounting chat.
- **Choice:** a link button inside a books table never breaks its words (`white-space: nowrap`); on a phone the opening's
  «+ أصل» is a full-width row under the machines (the table is cards there, D-65).
- **Test:** `test/acct-books-ui.test.js`, `test/e2e/acct-qa-2dec.e2e.js` (360 and 390 px, both languages).

### D-67. «صندوقي»: a photo that didn't go is said, and can be added later (#196)
- **Date / who:** 2 Dec 2026, the testers (#196), the accounting chat.
- **Question:** the spend is saved first and its photos sent after it; a failed photo's message was covered at once by
  «اتسجل», and nothing let the holder add it again.
- **Choice:** when a photo fails, the holder reads «اتسجل، بس الصورة ماتحفظتش: ضيفها من «آخر مصروفاتي»» (an error, kept);
  each of their spends still waiting (or waiting before paying) has «📷 ضيف صورة» in «آخر مصروفاتي» and says «لسه من غير
  صورة الإيصال» while it has none; Management's box table marks a spend with no photo «من غير صورة». The server still
  takes a spend without a photo (the photo always comes after the spend is saved); Management sees the mark before
  approving.
- **Test:** `test/acct-books-ui.test.js`, `test/e2e/acct-qa-2dec.e2e.js` (the upload cut, then added from the list).

### D-68. The printed box statement (#197)
- **Date / who:** 2 Dec 2026, the testers (#197), the accounting chat.
- **Choice:** «كشف الصندوق (PDF)» prints every spend (whatever chip is on), with a head (whose box, its job, from the
  day it was opened to today, when it was printed), the five numbers, each spend's state in words (a waiting one
  «مستني»), the totals; no buttons, no two-way choice, no chips or "tap a photo" note, no photos.
- **Test:** `test/acct-books-ui.test.js`, `test/e2e/acct-qa-2dec.e2e.js` (print media, both languages).

### D-69. Approval cards in words for the books' changes (#198)
- **Date / who:** 2 Dec 2026, the testers (#198), the accounting chat.
- **Choice:** each books change that can wait for Management (a monthly expense confirmed, «اتدفع», a receipt by hand, a
  cheque we pay) gives its card a sentence and labelled rows (`approvalCard` in `src/acct-routes.js`, returned by its
  approval check as `about` and `changes`): «أكّد مصروف شهري: إعلانات، ديسمبر ٢٠٢٦، ٦٬٠٠٠ ج.م. من البنك»; «النوع:
  إيصال صرف», «الحساب: إيجار (6100)»; «رقم الشيك», «البنك», «ميعاد الصرف». Never a raw field or a code alone.
- **Cost:** the approval gate in `src/app.js` must read them (three lines, how-it-works §8, for the main chat); until
  then the cards stay as they were.
- **Test:** `test/acct-qa-2dec.test.js` (#198).

### D-70. Salaries are approved in order, never ahead (#199)
- **Date / who:** 2 Dec 2026, Management's decision on #199 (option 1), built by the accounting chat.
- **Question:** a month after the current one could be approved, and February approved before January took an
  advance's January instalment twice.
- **Choice:** «اعتمد الشهر» is refused for a month that hasn't come (`409 payrollFuture`, the screen shows «يتعتمد لما
  الشهر يبدأ» instead of the button) and while an earlier month, from the books' start month, with someone to pay is not
  approved (`409 payrollEarlier`, «اعتمد <الشهر> الأول»). Reopening and approving again takes nothing twice.
- **Test:** `test/acct-qa-2dec.test.js` (#199), `test/e2e/acct-qa-2dec.e2e.js`.

### D-71. The Arabic payslip's decimal mark (#200)
- **Date / who:** 2 Dec 2026, the testers (#200); the way decided by the main chat.
- **Question:** «٫» printed as a box: the PDF draws everything but Arabic letters and digits with the Latin Cairo
  (`src/calendar-grid.js`), which has no «٫» (nor «٬»).
- **Choice:** Arabic digits with a plain point and comma, «١,٠٢٧.٥٠ ج.م.», as the thousands already were. The other
  PDFs drawn with Cairo (the calendars) print whole numbers only; none writes «٫» or «٬».
- **Test:** `test/acct-qa-2dec.test.js` (every character of an amount is in the font it is drawn with).

### D-72. A printer's or workshop's invoice is matched to its jobs; «طباعة» closed as an expense type (#240)
- **Partly replaced by D-73:** the words of 1300 and 5100 and «خامات stays for small buys» (blanks and production
  supplies are two things now).
- **Date / who:** 3 Dec 2026, Management's approval of the N-7 pictures on #240, his words **"yes for all"**, with
  additions 4 to 6 (`docs/no-inhouse/plan.md` §2 "The printer's or workshop's invoice", §3.3 points 2 to 5; pictures
  `docs/no-inhouse/pictures/ni-7a-*`, `ni-7b-*`). Management's earlier decision the same day: **"There is no print in
  house. All products are done either at printhouse(s) or workshop(s)."** Built by a helper of the main chat.
- **Question:** a job sent to a printer or workshop is on its account from the day it is sent (D-57: Dr 1320 / Cr
  2150). Their monthly invoice typed with «فاتورة جديدة» counted the same work a second time, with no warning. And an
  expense typed under «طباعة» paid for printing that is now always a printer's or workshop's job.
- **Choice:**
  - **«سجّل فاتورتهم»** replaces «فاتورة جديدة» on a printer's or workshop's account (addition 4); a purchase bill for
    an `h-…` account is refused (`billHouse`), suppliers keep «فاتورة جديدة». Their invoice (number, date, period,
    total, optional photo) is **matched** to their open job charges (`db.jobCharges` not yet `matched`), ticked by the
    period. Each ticked charge is marked `matched: { invoiceId, no }` («اتطابقت مع فاتورة رقم …») and leaves the open
    list. The invoice (`db.houseInvoices`) makes **no entry** of its own: no double count.
  - A difference is one of three: **«صلّح سعر شغلانة»** (the job's amount set, as `PATCH /api/admin/job-charges/:id`
    does, optionally the house's price list too; the difference must then be zero); **«مصاريف زيادة على الفاتورة»**
    (Dr 5200 / Cr 2150 the party on the invoice's day, named: `hinv-<id>`, on their statement as `kind: 'extra'`);
    **«مش موافقين على الفرق»** (addition 5: only our jobs are matched; the difference is kept on the invoice,
    `disputed`, shown on their account until their corrected invoice closes it, `corrected`; no entry).
  - **The limit (addition 6):** what the invoice adds to their account (a price raised, an extra charge; with what their
    invoices added the same day) over Management's limit (5,000) waits for Management, exactly as a payment does
    (`POST /api/admin/house-invoices` is `approve: true`; its check saves at once under the limit). While it waits its
    jobs can't go in another invoice (`hinvJobWaiting`).
  - **Month lock (D-56):** an extra charge on its own day, a fix on the job's day. Matching alone changes no books.
  - **«طباعة»** (`printing`, 5200) is closed for new expenses (`expensePrintingClosed`; always archived and `closed` in
    `ledger.categoriesOf`, whatever «إعداد الدفاتر» saved). What was recorded under it keeps it and is tagged «نوع
    مقفول». The expense form says why, with «افتح المطابع والورش». «خامات» stays for small buys.
  - **§3.3 point 2:** a recipe's old per-printed-side lines are never used (no film or ink of ours).
  - **§3.3 point 3:** «الأرباح والطلبات» flags an item done or shipped with no priced job charge «اتعمل ومفيش حساب
    للمطبعة/الورشة» (`noHouseCharge`); a plain item (`kind: 'blank'`) and a ready-made piece from our shelf (its moves
    marked `ready`) are exempt.
  - **§3.3 point 5, words:** 1500 «الأجهزة والمعدات» (kept for equipment we may own later, N-8); 6500 «أجهزة ومكتب»;
    1300 «المخزون (القطع السادة والخامات)» and 5100 «القطع السادة والخامات المستخدمة»; the price screen's «سعر
    المطبعة/الورشة (أول وش)»; «الطلب بيتعمل عادي».
- **Reason:** the work is counted once, the day it is sent (N-7); the invoice only confirms it. A difference is never
  silent: it is a price put right, a named extra charge, or a difference kept open on their account.
- **Code:** `src/house-invoice.js` (the rules), `src/house-invoice-routes.js` (the routes, mounted by `src/app.js`, the
  `// ni:` lines), `src/ledger.js`, `src/finance.js`, `public/js/admin-finance.js` («سجّل فاتورتهم»).
- **Test:** `test/house-invoice.test.js`, `test/e2e/house-invoice.e2e.js`.

### D-73. Blanks and production supplies are two things in the books (#202)
- **Date / who:** 3 Dec 2026, Management (the owner's rule on #202: "I need to differentiate between 2 things in
  general: مستلزمات انتاج such as threads, paper rolls, etc, and خامات ساده / blank material such as blank t shirt,
  blank mug, etc. That's in general, every where, a rule."), the approved picture `docs/blanks-supplies/board.html`
  (points 5 and 6) and his "Yes for all 3"; his correction the same evening: ready-made pieces exist only as made
  items a customer returned and Management kept. Built by a helper of the main chat.
- **Question:** 1300 «المخزون (القطع السادة والخامات)», 5100 «القطع السادة والخامات المستخدمة» and the expense type
  «خامات» each held both kinds, and a piece's cost put any stock taken for it in «الخامة».
- **Choice:**
  - **Accounts per kind** from `src/material-kinds.js` (never copied): stock 1310 «مخزون خامات سادة», 1330 «مخزون
    مستلزمات إنتاج», 1340 «مخزون تغليف», 1345 «منتجات جاهزة (مرتجعة)»; cost 5100 «خامات سادة مستخدمة», 5110 «مستلزمات إنتاج مستخدمة», 5150
    «التغليف المستخدم» (as it was). A stock item's kind is the warehouse's (`warehouse.kindOf`); a ready-made piece
    used is booked with the blanks (5100). Every rule that posted 1300 or 5100 posts the item's kind's account: bills, counts, uses, waste,
    returns to a supplier, a customer's return, the worked-out opening. Production supplies handed to a printer or
    workshop are spent that day: Dr 5110 / Cr 1330, named after the house (his answer 1).
  - **A made item returned by a customer** (his correction, 3 Dec evening): kept by Management, it comes into stock
    at its FULL cost (a lot `source: 'readyReturn'`): Dr 1345 / Cr the accounts that cost was in, mirroring its own
    postings (`ledger.itemCostLines`: its blank 5100, the printer's or workshop's charge 5200…), or the lot's own
    `costLines`; by hand, blank 95 + DTG 70 → 1345 at 165. Used later for a matching new order it leaves 1345 like
    any stock item (Dr 1320, then 5100 when that order ships); given as a gift, Dr 5500. Management's «هالك»
    instead (a return note's line `{ to: 'waste', made: true }`): Dr 5400 / Cr the same accounts, no 1345. The
    profit report gives the kept piece's cost back on its day («منتجات مرتجعة دخلت المخزن», `totals.readyBack`).
  - **1300 «المخزون» is their group.** Its balance is theirs added up (what the warehouse's report checks). Reports
    show it as the books screens show any account: the balance sheet has one 1300 row with its kinds under it, a step
    in; its ledger opens every member's lines; the trial balance and the general ledger list the accounts lines are
    posted to. It can't be picked for a new manual entry, opening line, receipt or cheque.
  - **Old lines typed to 1300 by hand** (a «قيد يدوي» from before) stay on 1300, never moved to a kind by guess (the
    owner: "there is no guessing"). They count in the group, show in the trial balance as «المخزون: قيود قبل التقسيم
    حسب النوع» and under 1300 on the balance sheet; Management can move them with a new manual entry if he wants.
    A rule in another file that still names 1300 for a stock item lands on that item's kind's account.
  - **Expense types:** `blanks` «خامات سادة» → 5100 and `supplies` «مستلزمات إنتاج» → 5110 replace `materials`.
    An old expense saved as `materials` keeps its id and reads as `blanks` (5100, as before; its old name «خامات
    ومنتجات» meant the pieces and products). A saved list gets the two in its place. `blanks` is already in each
    order's cost (not taken off the profit again, as `materials` was); `supplies` is not, so it comes off the profit.
  - **A bill line with no stock item** may name its kind (`kind`) or account; with neither (every old bill), it is no
    longer read as blanks: 5110, flagged «من غير نوع». A supplier's discount with no goods the same. No profit figure
    changes: 5100 and 5110 are both costs of sales.
  - **A piece's cost:** «الخامة السادة» is its blank only (from stock at its cost, else typed). A production supply
    or packaging moved on an item (old data; a recipe takes blanks only now) is its own part, still in that item's
    cost. «الأرباح والطلبات» shows «مستلزمات إنتاج اتصرفت» for the period on its own line (supplies handed to
    printers & workshops or issued, less what they gave back, `source: 'houseBack'` lots), taken off the net profit.
- **Reason:** his rule, everywhere, and the picture: each kind is its own line, and nothing old is reclassified by
  guess or counted twice.
- **Costs:** an old bill's line with no stock item moves from 5100 to 5110 in the books (flagged), and an old item's
  supply moves become their own part. The profit report needs `materials` and `recipes` (src/app.js); without them it
  reads every use as the piece's blank, as before.
- **Code:** `src/ledger.js` (FIXED, GROUPS, `stockAccountOf`, `usedAccountOf`, the rules, `totals`, the reports,
  the categories), `src/finance.js` (`cleanBill`'s `kind`), `src/accounting.js`, `src/stats.js`, `src/acct-boxes.js`,
  `src/acct-receipts.js`, `src/acct-cheques.js`, `public/js/admin-books.js`, `public/js/admin-accounts.js`, the words.
- **Test:** `test/acct-blanks-supplies.test.js`, `test/acct-ledger.test.js`.

### D-74. Sales and profit count paid orders only (#260)

- **Decision (Management, 4 Dec 2026):** "Sales and profit: count an order only once it is paid?" → yes.
- **Rule:** in «الحسابات» («المبيعات والربح»), «الإحصائيات» and the «الأرقام» card on «اليوم», an order paid in advance
  whose payment is not marked paid (nothing came, or only part) is not a sale: it is out of the sales, the costs, the
  profit and the per-product list, and shows on its own line «لسه ما اتدفعش» under the sales ("not counted in sales or
  profit"); the line is hidden when every order is paid. "Paid" is «التسويق»'s rule: the payment marked paid. Money
  that did come in for it still counts in the money in («فلوس دخلت فعلًا»). Old cash-on-delivery orders read as before.
  Unchanged: the report counts by order date; the books count a sale on the day its order ships (D-4); a job's cost
  follows its sale (D-57).
- **Code:** `src/accounting.js` (`report`: `unpaidOrders`, `unpaidItems`, `unpaidSales`), `src/stats.js` (the average
  over paid orders), `public/js/admin-accounts.js`, `public/js/i18n-admin-accounts.js`.
- **Test:** `test/sales-paid-260.test.js`.

### D-75. The books take the typed estimate at shipping (#249)

- **Decision (Management, 4 Dec 2026, option 1 on #249: "Books take the estimate").**
- **Rule:** on the day an order ships, each item's cost parts with no real cost yet are booked at the cost typed for the
  product, as «الأرباح والطلبات» counts them: a blank with no stock item used (5100), a printer's or workshop's job with
  no charge yet (5200), «أخرى» (5150); a gift copy's at 5500. Dr the cost / Cr **2160 «تكاليف تقديرية لسه ما اتسجلتش»**.
  When the real cost arrives later (a job's charge, a stock blank used for the item), that part's estimate comes back off
  on that day (Dr 2160 / Cr the cost) and the real cost is booked as before (D-57). A charge or stock use dated on or
  before the shipping day replaces the estimate from the start. A cancelled order is no sale: nothing is estimated. An
  item whose cost Management typed by hand (`actualCost`) is left as before.
- **Why:** the books and «الأرباح والطلبات» gave different results for the same month (POD-1001: books 120, the profit
  view 560). Now both say 560, and the same after the real prices come in.
- **Code:** `src/ledger.js` (`postEstimates`, account 2160). **Test:** `test/acct-estimate-249.test.js` (POD-1001 by
  hand).

### D-76. The books take a cost typed by hand (#266)

- **Decision (Management, 4 Dec 2026, option 1 on #266: "yes").**
- **Rule:** a cost Management types by hand for an item in «الأرباح والطلبات» (`actualCost`) is what that screen counts
  for the item, whole. The books now take it too, through the same 2160 as D-75: on the later of the day its order
  ships and the day it was typed (`actualCostAt`, kept from now on; one typed before this has no day and counts from
  the start), the item's estimate is replaced by the typed cost less what is already booked for it for real (its stock
  and its printers' or workshops' charges), on one line Dr 5200 (5500 for a gift) / Cr 2160. A real cost arriving later
  keeps the books on the typed cost, as the report is. So the two always agree. Typing a higher cost never lowers the
  books' cost for the item (QA's case: the tote's 95 estimate becomes 150, not 0).
- **Code:** `src/ledger.js` (`postEstimates`), `src/app.js` (`PATCH /api/admin/items/:itemId/cost` keeps
  `actualCostAt`). **Test:** `test/acct-estimate-249.test.js`.
