# «الحسابات» Full accounting: the plan

Approved by Management on 1 Dec 2026: the decisions on issue **#142** (read all its comments) and the pictures
in `pictures/`. Studied and drawn by the main chat. Built by the «accounting» chat on the second account: its
brief is `docs/handoff/accounting.md`.

The pictures are the agreed look. Their numbers are examples, and they add up across pictures. The words in
them are in `mockup/pages.js` (with `mockup/css.js`); reuse those words. Anything beyond the pictures is drawn
first and shown to Management before code (CLAUDE.md, "picture first").

| Picture | What it shows |
|---|---|
| `pictures/acc-1-home.png` | «خلاصة الفلوس»: totals, where the money is (places and sub-boxes), «مستني منك», the month in a few lines, cards for the parts |
| `pictures/acc-2-subboxes.png` | Sub cash boxes: the 5,000 rule, the boxes, one box open (expenses with photos, approve / reject, refill), the over-5,000 request with its two choices |
| `pictures/acc-2-subboxes-phone.png` | A staff member's own box on the phone («صندوقي»): left, waiting, owed, add an expense with a photo |
| `pictures/acc-3-receipts.png` | Receipts: the numbered list (made by the system or by hand), one printed receipt, its photos and its entry |
| `pictures/acc-4-cheques.png` | Cheques received and paid, statuses, the 3-day reminders, one cheque with both sides |
| `pictures/acc-5-salaries.png` | Payroll (Management only): monthly / daily / per piece, advances in full or spread, deductions, paying, payslips by account or WhatsApp PDF |
| `pictures/acc-5-payslip-phone.png` | A payslip in the person's own «مرتبي» |
| `pictures/acc-6-partners.png` | Partners Ezzat and Sherif 50 / 50; machines and their monthly depreciation |
| `pictures/acc-7-reports.png` | The four reports, periods, Excel for the accountant, a line opened down to its receipts |
| `pictures/acc-8-setup.png` | «إعداد الدفاتر»: opening balances, the approval limit, expense categories and the monthly ones, «ابدأ الدفاتر من جديد» |

## 1. Management's decisions (1 Dec 2026, #142)

1. **A full system** that runs by itself. The team records things as today (orders, payments, expenses, bills,
   payments to suppliers and to printers & workshops, transfers, stock). The system makes the entries, and
   nobody types debit or credit. Reports: income statement, balance sheet, general ledger, trial balance. Every
   number opens down to its receipt or record.
2. **The outside accountant uses Excel.** No VAT now (maybe in a few months), no tax.
3. **Opening balances are entered once**, as of a start date. **Management sets the date later** in
   «إعداد الدفاتر», when entering the real balances. Before launch Management tests, then uses **«ابدأ الدفاتر
   من جديد»**.
4. **Receipts:** every money movement gets a numbered receipt by itself; one can also be written by hand.
5. **Sub cash boxes («صناديق فرعية»)** for **any staff member Management chooses**.
   - The person spends without asking, entering each expense with what it was for, its category and a photo.
   - **Management approves or rejects each one afterwards.** It **counts as an expense once approved**.
   - **A single expense over 5,000 (a limit Management can change) needs approval before it is paid.** When
     the box lacks the money, Management chooses one of **two ways**: «ادفع من الخزنة الرئيسية» or «زوّد
     الصندوق الأول». Either way **the receipt names the box it was taken from**.
   - **A rejected expense becomes money the person owes, taken from their salary.**
   - Management refills a box with the approved total.
   - The main cash box and the bank stay under Management's rule: over 5,000, approved before paying.
6. **Cheques** received and paid, post-dated too, with a **reminder 3 days before the due date**. **The
   accounting team (Finance) records them** and moves them through their statuses.
7. **Photos:** up to 5 per receipt (both sides of a cheque, the receipt, the invoice), seen by Management and
   Finance only.
8. **Payroll:** about 10 people now, more later. Monthly, daily or per piece. Advances and deductions, no social
   insurance. Paid by cash, bank or wallet.
   - **Payroll is prepared and paid by Management only** (salaries private). Finance sees **only the salaries
     total** in the reports and the Excel, never names or payslips.
   - **Advances: both ways**, chosen per advance: taken back in full from the next salary, or spread over N
     months.
   - **Payslips: both ways.** A person with a dashboard login sees theirs in «مرتبي»; a worker without one gets
     a PDF by WhatsApp.
9. **Expense categories:** the suggested list. Management can add and rename them. Recurring expenses (rent…)
   are proposed each month and confirmed.
10. **Partners Ezzat and Sherif** are tracked separately (capital, drawings, share of profit), **50 / 50**.
11. **Machines and equipment** are spread over their life (straight-line depreciation).
12. **Menu:** «الحسابات» and the new books are **one** menu item, «الحسابات», with two rows of tabs. Row 1,
    «البيع والمصاريف», holds today's parts: الأرباح والطلبات · الأسعار والتكاليف · المصروفات · إعدادات التوصيل
    والدفع. Row 2, «الدفاتر», holds the new parts: خلاصة الفلوس · الصناديق الفرعية · الإيصالات · الشيكات ·
    المرتبات (الإدارة بس) · الشركاء والأصول (الإدارة بس) · التقارير · إعداد الدفاتر (الإدارة بس). **On a
    phone:** the 4 most used, then «المزيد».
13. **A staff member's own box and payslip:** two cards on their «اليوم», «صندوقي» and «مرتبي». No new menu
    items.
14. **«ابدأ الدفاتر من جديد» wipes A + B.**
    - **A:** the new books (entries made by hand, receipts and their photos, cheques, sub-boxes and their
      expenses, payroll and payslips, advances, partner movements, assets' entries, opening balances).
    - **B:** today's money screens' test entries (cash / bank / wallet movements and counts, supplier and printer
      / workshop bills and payments and returns, materials stock lots, movements and counts, expenses).
    - **Never wiped:** orders, customers, products, designs, coupons, team, settings (and the list of materials,
      recipes, suppliers, printers & workshops, cash places, employees).
    - A full backup is made first, and Management types «ابدأ من جديد» to confirm.

Standing rules (CLAUDE.md) that apply: prepayment only (Vodafone Cash / InstaPay; never build on cash on
delivery), the wording rules (below), the two protected Management accounts, one answer per decision (post
Management's answers on #142), picture first.

## 2. How the books work (the core idea)

**The ledger is worked out from the records, not typed.** A pure module turns the shop's own records (orders,
payments, refunds, expenses, bills, payments to suppliers and printers / workshops, cash moves, stock moves,
and the new records below) into journal entries, every time, with a stable id per source record. So:
- the books always match the screens (an edited or cancelled record changes its entry; nothing goes out of
  step);
- every line of every report opens down to its source record (`source: { type, id }`);
- debits equal credits by construction (each rule writes balanced entries; a test checks every rule and a random
  shop).

Only what has no other home is stored as an entry: opening balances, the rare manual adjustment («قيد يدوي»,
Management only), year-end closing. Speed: the entries are worked out once per store change and cached
(keyed by the store's file stamp, `store.sync`). A year of 5,000 orders must report in under a second (a test
with a generated shop).

**Month lock.** Management can close a month in «إعداد الدفاتر» (`closedThrough: 'YYYY-MM'`). After that,
any record dated in a closed month is refused by the server (expense, bill, payment, cash move, receipt,
cheque, box expense, payroll), unless Management reopens the month. This keeps worked-out books stable.

**Books start date.** Only records dated on or after `startDate` make entries. Everything before is summed up
by the opening balances. While no start date is set, the books screens show a card «حدد تاريخ بداية الدفاتر»
(linking to «إعداد الدفاتر»), and the reports stay empty.

**Two views of profit, both kept.** Today's «الأرباح والطلبات» (by order date, with costs per product,
`src/accounting.js report()`) stays as it is: it is Management's quick view. The books follow accounting rules:
a sale counts when the order is shipped, and costs count when they happen (material used, printer / workshop
charge, courier cost). The reports say so in one line under the title, so nobody is surprised that the two
differ.

## 3. Chart of accounts (codes fixed; names in both languages; Management can add sub-accounts and expense categories)

| Code | Account (Arabic / English) | Kind | Notes |
|---|---|---|---|
| 1101… | الخزنة / Cash box, البنك / Bank, فودافون كاش, إنستاباي + each custom place | Asset | One sub-account per cash place (`finance.places`); codes 1101, 1102… in place order |
| 1150… | صندوق <name> / <name>'s box | Asset | One per sub-box |
| 1200 | شيكات تحت التحصيل / Cheques to collect | Asset | Received cheques not cleared |
| 1300 | المخزون / Stock (D-73) | Asset (group) | The group of 1310, 1330, 1340, 1345: its balance is theirs added up = stock lots left × cost (FIFO, `src/stock.js`). Not picked for a new entry; an old line typed to it by hand stays on it, inside the group |
| 1310 | مخزون خامات سادة / Blanks in stock (D-73) | Asset, in 1300 | Stock items of kind `blank` (`src/material-kinds.js`) |
| 1330 | مخزون مستلزمات إنتاج / Production supplies in stock (D-73) | Asset, in 1300 | Stock items of kind `supply` |
| 1340 | مخزون تغليف / Packaging in stock (D-73) | Asset, in 1300 | Stock items of kind `packaging` |
| 1345 | منتجات جاهزة (مرتجعة) / Ready-made (returned) (D-73) | Asset, in 1300 | A made item a customer returned and Management kept (a `readyReturn` lot), at its full cost: Dr 1345 / Cr what its cost was booked to (5100, 5200…) |
| 1350 | لينا عند الغير / Owed to us | Asset | Opening balances, other receivables |
| 1400 | سلف العاملين / Staff advances | Asset | Sub-ledger per employee |
| 1410 | مبالغ على العاملين / Owed by staff | Asset | Rejected box expenses until taken from salary |
| 1500 | الأجهزة والمعدات / Equipment and devices (D-72: kept for equipment we may own, N-8) | Asset | At cost, per asset |
| 1590 | مجمع الإهلاك / Accumulated depreciation | Asset (minus) | |
| 2100 | الموردين / Suppliers | Liability | Sub-ledger per supplier (`parties` kind supplier) |
| 2150 | المطابع والورش / Printers & workshops | Liability | Sub-ledger per house (`h-<houseId>`) |
| 2200 | شيكات تحت الدفع / Cheques to pay | Liability | Issued cheques not cashed |
| 2300 | دفعات مقدمة من العملاء / Customers' advance payments | Liability | Paid, not shipped yet |
| 2310 | أرصدة العملاء (المحفظة) / Customers' wallet credit | Liability | `db.wallets` |
| 2320 | مبالغ مستحقة للعملاء / Refunds due to customers | Liability | Paid then cancelled, not refunded yet |
| 2400 | مرتبات مستحقة / Salaries to pay | Liability | |
| 2500 | مصروفات مستحقة / Other amounts to pay | Liability | An expense typed with no place (not paid yet) |
| 3100 / 3110 | رأس مال عزت / Ezzat's capital; مسحوبات عزت / Ezzat's drawings | Equity | |
| 3200 / 3210 | رأس مال شريف / Sherif's capital; مسحوبات شريف / Sherif's drawings | Equity | |
| 3300 | أرباح محتجزة / Retained profit | Equity | Year-end close; split 50 / 50 on the partners page |
| 4100 | المبيعات / Sales | Income | Items' prices |
| 4200 | التوصيل اللي اتحصّل / Delivery charged | Income | `order.shipping` (includes the express fee) |
| 4300 | الخصومات / Discounts | Income (minus) | Coupons |
| 4400 | مرتجعات ومبالغ اترجعت / Refunds after delivery | Income (minus) | |
| 4500 | إيرادات تانية / Other income | Income | Cash move reason `income`, a count surplus of cash |
| 5100 | خامات سادة مستخدمة / Blanks used (D-73) | Cost of sales | `use` moves of blanks, and expenses of category `blanks` (the old `materials` reads as it) |
| 5110 | مستلزمات إنتاج مستخدمة / Production supplies used (D-73) | Cost of sales | `use` moves of production supplies (handed to a printer or workshop: spent that day), expenses of category `supplies`, bill lines with no stock item and no kind (flagged) |
| 5200 | الطباعة والتنفيذ عند المطابع والورش / Printers & workshops | Cost of sales | `jobCharges`, and expenses of category `printing` |
| 5300 | تكلفة الشحن / Courier cost | Cost of sales | `order.actualShipping ?? accountSettings.shippingCost` at shipping; expenses of category `shipping` |
| 5400 | هالك وفروق جرد / Waste and stock differences | Cost of sales | Stock `waste` and count moves |
| 5500 | تكلفة الهدايا / Gifts | Cost of sales | Stock used for gift extras (note `gift`) and gift copies' charges |
| 6xxx | المصروفات حسب البند / Expenses by category | Expense | One account per category: إيجار 6100، كهربا ومية ونت 6200، مرتبات وأجور 6300، إعلانات 6400، أجهزة ومكتب 6500 (D-72)، مصاريف بنك ودفع 6600، حكومة 6700، مواصلات 6800، ضيافة 6900، تغليف 6910، أخرى 6950. New categories get the next free 69xx |
| 6990 | الإهلاك / Depreciation | Expense | |
| 6995 | فروق الخزنة / Cash differences | Expense | Non-start counts (minus = expense, plus = 4500) |

The existing `EXPENSE_CATEGORIES` (`src/accounting.js`) map to these accounts (`blanks` 5100 and `supplies` 5110, D-73, in place of `materials`; `printing`
5200, `shipping` 5300, `marketing` 6400, `rent` 6100, `salaries` 6300, `equipment` 6500, `other` 6950). The
categories become data: `db.expenseCategories [{ id, code, name {en, ar}, monthly? { amount, day, placeId } }]`,
seeded from today's list plus the picture's (utilities 6200, bank fees 6600, government 6700, transport 6800,
hospitality 6900, packaging 6910). Management adds and renames them; an id never changes.

## 4. The posting rules: what each record makes (all dated by the record's Cairo day, `finance.dayOf`)

Notation: Dr = debit (مدين), Cr = credit (دائن). "place" = the cash place's account; "party" = the supplier's
or printer / workshop's sub-ledger.

### Customers and orders (prepayment only)
| Event (where it lives today) | Entry |
|---|---|
| Wallet credit used at order (`order.creditUsed`, app.js:5034) | Dr 2310 / Cr 2300 |
| A transfer recorded (`payment.received[]`, app.js:5293; place = `placeId` or `placeForMethod`) | Dr place / Cr 2300 |
| Marked paid with no amount (`status: 'paid'`, no `received`, a team member's paid-by-button) | Dr `placeForMethod` / Cr 2300 for `payment.amount`, flagged «من غير مبلغ متسجل» in the ledger |
| Extra sent, kept as credit (`walletMove 'overpaid'`) | Dr 2300 / Cr 2310 |
| **Shipped** (`order.shipment.shippedAt`; all items) | Dr 2300 order total; Dr 4300 discount; Cr 4100 sum of items' prices; Cr 4200 shipping. Then Dr 5300 / Cr 2500 for the courier cost |
| Expired, part paid moved to credit (`payment.toCredit`, `expireUnpaid` app.js:5677) | Dr 2300 / Cr 2310 |
| Credit given back on cancel or expiry (`creditBack`, `cancelBack`) | Dr 2300 / Cr 2310 |
| Cancelled after payment, not refunded yet | Dr 2300 / Cr 2320 (the money still to give back) |
| Refund (`order.refunds[]`, `placeId`): before shipping | Dr 2320 (or 2300) / Cr place |
| Refund after shipping | Dr 4400 / Cr place |
| Owner's manual wallet change (`walletMove 'manual'`, `paymentFix`) | + : Dr 6950 «تعويض عميل» / Cr 2310; − : the reverse |
| A transfer taken back by the owner (`receivedRemoved[]`) | Its entry disappears (the record is gone from `received`); the removal shows in the activity log |
| Legacy `cod` orders | Before the start date (they predate 1 Dec): no entries. If one falls after the start date: Dr cash box / Cr 2300 when marked paid |

### Suppliers, printers & workshops, stock
| Event | Entry |
|---|---|
| Purchase bill (`db.bills`, not void): lines with a material | Dr the material's kind's stock account (1310 / 1330 / 1340, D-73) / Cr party (2100 or 2150) |
| Bill lines without a material | Dr the line's account (optional `account`, or `kind` → 5100 / 5110 / 5150); with neither, 5110 flagged «من غير نوع» (D-73) / Cr party |
| Bill voided (`void`) | No entry (as if it never was); its lots leave stock (`voidLots`) |
| Payment to a supplier or printer / workshop (`db.supPayments`) | Dr party / Cr place |
| Return or discount from a supplier (`db.supReturns`): goods back | Dr party / Cr the goods' stock account (the lot cost moved) and Dr or Cr their cost account (5100 / 5110 / 5150) for the difference (D-73) |
| Return without goods (a discount) | Dr party / Cr the named material's cost account, else 5110 flagged «من غير نوع» (D-73) |
| Printer / workshop charge (`db.jobCharges`, priced; 0 makes nothing until priced) | On the day it is sent: Dr 1320 «شغل تحت التنفيذ» / Cr 2150 party; on the day its order ships or is cancelled: Dr 5200 (5500 if the item is a gift copy) / Cr 1320. Already shipped when typed, or no order item: Dr 5200 / Cr 2150 that day (D-57) |
| Their invoice matched to the charges («سجّل فاتورتهم», `db.houseInvoices`) | No entry: the charges are already there (D-72). A charge's price fixed on it changes that charge's entries; «مش موافقين على الفرق» makes nothing |
| An extra charge on their invoice («مصاريف زيادة على الفاتورة») | Dr 5200 / Cr 2150 party, on the invoice's day (D-72) |
| Stock used (`stockMoves kind 'use'`) | Dr its kind's cost account (5100 blank, 5110 production supply, 5150 packaging; 5500 when `note: 'gift'`) / Cr its kind's stock account at the FIFO cost; owed pieces at their cost now (`settleOwed` re-prices; the worked-out books follow). Supplies handed to a printer or workshop (`houseId`): Dr 5110 / Cr 1330 that day (D-73) |
| Waste (`kind 'waste'`), count shortage (`kind 'count'` move) | Dr 5400 / Cr its kind's stock account |
| Count surplus (a `count` lot) | Dr its kind's stock account / Cr 5400 |

### Cash places, expenses
| Event | Entry |
|---|---|
| Transfer between places (`cashMoves kind 'transfer'`) | Dr to-place (amount − fee), Dr 6600 fee / Cr from-place |
| Deposit `capital` | Dr place / Cr 3100 or 3200 (**new field `partnerId`**, required for capital and drawings) |
| Withdrawal `drawings` | Dr 3110 or 3210 / Cr place |
| Deposit `income`; withdrawal `fees`; `other` | Dr place / Cr 4500; Dr 6600 / Cr place; ± 6950 |
| Count (`kind 'count'`, not `start`) | the difference: Dr 6995 / Cr place (short) or Dr place / Cr 4500 (over) |
| Start count (`start: true`) | None once the books have opening balances (the opening balance is the start) |
| Expense (`db.expenses`) with a place | Dr the category's account / Cr place |
| Expense without a place | Dr category / Cr 2500, and when paid later (new «اتدفع» action: a place and a day) Dr 2500 / Cr place |

### New records (this plan)
| Event | Entry |
|---|---|
| Money given to a sub-box (open or refill) | Dr box / Cr place |
| Box expense **approved** | Dr category / Cr box |
| Box expense **rejected** | Dr 1410 (sub-ledger: the person) / Cr box |
| Box expense waiting review | No entry; the box shows it as «مستني مراجعة» |
| Over-5,000 request approved, "pay from the main box" | Dr category / Cr the chosen place; the receipt reads «من: صندوق <name> · اتدفع من الخزنة الرئيسية» |
| Over-5,000 request approved, "refill first" | A refill (Dr box / Cr place) then the expense (Dr category / Cr box) |
| Box closed | What is left: Dr place / Cr box |
| Manual receipt in («إيصال استلام نقدية» by hand) | Dr place / Cr the chosen account (a party, 1350, 4500, a partner's capital…) |
| Manual receipt out | Dr the chosen account / Cr place |
| Cheque received | Dr 1200 / Cr the chosen account (a party paying us back, 1350, 4500, 2300 for an order) |
| Cheque received: deposited | No entry (status only, its bank place noted) |
| Cheque received: cleared | Dr bank / Cr 1200 |
| Cheque received: bounced | Dr the original account / Cr 1200 (reverses) |
| Cheque paid (issued) | Dr the party (or account) / Cr 2200 |
| Cheque paid: cashed | Dr 2200 / Cr bank |
| Cheque paid: bounced or cancelled | Dr 2200 / Cr the party |
| Advance given | Dr 1400 (person) / Cr place |
| Payroll month approved by Management | Dr 6300 gross / Cr 2400; then Dr 2400 / Cr 1400 for advances taken back; Dr 2400 / Cr 1410 for rejected box expenses taken back |
| A salary paid | Dr 2400 / Cr place |
| Machine bought (new asset) | Dr 1500 / Cr place or party |
| Depreciation, each month from the purchase month (worked out, not typed) | Dr 6990 / Cr 1590, cost ÷ months of life (minus the scrap value), until fully spread |
| Asset sold or thrown away | Dr 1590 (spread so far), Dr place (price) / Cr 1500 (cost), and the difference to 4500 or 6950 |
| Opening balances (one entry dated `startDate`) | Dr every asset / Cr every liability and each partner's capital. It must balance; the screen shows «متوازنة ✓» or the difference, and refuses to save while unbalanced |
| Year close (Management, from «إعداد الدفاتر», once the year's months are closed) | Income and expense accounts to 3300. The partners page shows each partner's 50 % of the year's profit |

## 5. Fixes needed first (stage 1; small, careful, each with a test)

The inventory of today's money records found gaps that would make the books wrong. Fix them before posting:
1. **`payment.received[]` entries get an `id`** (a one-time migration gives the old ones ids). Cash-book row ids
   and receipt numbers use it, not the position (today `pay-<orderId>-<index>` shifts when one is taken back).
2. **Void, never delete.** Expenses, supplier payments, supplier returns and cash moves are deleted for good
   today (`splice`). Make them `void: { at, by, byName, why }` like bills. Lists hide voided ones by default;
   receipts keep their number and show «ملغي». The routes stay the same (`DELETE …`), only the effect changes.
3. **Expenses record who:** `by`, `byName`, `approvedBy` (as bills do), and get an «اتدفع» action when typed
   without a place.
4. **Capital and drawings name the partner:** `partnerId` (`ezzat` | `sherif`, from `src/owners.js`), required
   for those two reasons.
5. **Bill lines without a material may name an account** (`account`) or a kind (`kind`, D-73); with neither, 5110
   flagged «من غير نوع» (it was 5100 before D-73).
6. **A cancelled order's printer / workshop charges stay owed** (the house did the work) but are flagged in the
   ledger «طلب ملغي». Nothing else changes there.
7. **The refund limit checks money received** (`cashPaid`), not the order total (`refundCheck` app.js:6818).
   Name it in the `[MERGE]` issue: it is a rule change in `src/app.js`, made in a `Wiring (main chat to review)` commit.

## 6. Data (store.db; every list record has `id`, `createdAt`, `by`, `byName`, and `approvedBy` when approved)

```
books            { startDate, closedThrough, opening: { at, by, lines: [{ account, party?, amount, side }] },
                   manual: [{ id, date, memo, lines: [{ account, party?, debit, credit }] }],
                   yearClosed: ['2027'] , receiptSeq: { in: 0, out: 0 } }
expenseCategories [{ id, code, name { en, ar }, archived?, monthly?: { amount, day, placeId } }]
monthlyDue       [{ id, categoryId, month 'YYYY-MM', amount, status 'due'|'confirmed'|'skipped', expenseId? }]
boxes            [{ id, holderStaffId, name, limit?, placeId (refills from), closedAt? }]
boxMoves         [{ id, boxId, kind 'fund'|'refill'|'close', amount, placeId, date }]
boxExpenses      [{ id, boxId, date, amount, categoryId, text, photos: [n], status 'waiting'|'approved'|'rejected',
                   review: { at, by, byName, why? }, bigRequest?: { way 'main'|'refill', placeId }, receiptNo }]
manualReceipts   [{ id, dir 'in'|'out', date, placeId, account, party?, amount, text, receiptNo }]
receiptPhotos    { '<receiptNo>': [{ n, at, by }] }   files: DATA_DIR/receipts/<receiptNo>/<n>.jpg (≤ 5, ≤ 5 MB each)
cheques          [{ id, dir 'in'|'out', no, bank, name, account, party?, amount, issueDate, dueDate,
                   status in: 'held'|'deposited'|'cleared'|'bounced'; out: 'issued'|'cashed'|'bounced'|'cancelled',
                   placeId?, photos: [n], history: [{ status, at, by, byName }] }]
employees        [{ id, name, staffId?, phone, job, pay { kind 'monthly'|'daily'|'piece', base?, rate? },
                   payPlaceId, active, from }]
advances         [{ id, employeeId, date, amount, placeId, plan { kind 'next' } | { kind 'months', months },
                   back: [{ month, amount }] }]
payrolls         { 'YYYY-MM': { status 'draft'|'approved', approvedAt?, lines: [{ employeeId, units?, base,
                   extra, extraWhy?, advanceBack, owedBack, otherDeduct, otherWhy?, net,
                   paid: [{ at, amount, placeId, by }] }] } }
assets           [{ id, name, cost, scrap, lifeMonths, date, from { placeId } | { party }, disposed?: { date, price, placeId } }]
```
Receipt numbers: «س-٠٠٠٠١» in, «ص-٠٠٠٠١» out, one series each, taken under the store lock when a money
record is made (any record that moves a place or a box: customer transfers, refunds, expenses, supplier
payments, cash moves, box moves and expenses, manual receipts, cheque clearing, salary payments, advances).
A number is never reused; a voided record keeps its number («ملغي»).

## 7. Who sees and does what (new permissions in `src/roles.js`)

| Permission | Owner (Management) | Finance | Others |
|---|---|---|---|
| `books.view`: «خلاصة الفلوس», receipts, cheques, reports, ledger, Excel | ✓ | ✓ (salaries as one total, no names) | – |
| `books.edit`: manual receipts, cheques and their statuses, photos | ✓ | ✓ (over the limit: approval, as today) | – |
| `boxes.review`: approve / reject box expenses, refill, open / close boxes, the over-5,000 requests | ✓ | – | – |
| own box (`boxHolder`): add expenses to my box, see my box («صندوقي» card) | any staff member who holds a box | | |
| `payroll`: employees, advances, payroll, payslips | ✓ only | – | – |
| own payslip («مرتبي» card, read only) | any staff member linked to an employee | | |
| `books.setup`: start date, opening balances, categories, monthly ones, month lock, manual entry, year close, «ابدأ من جديد» | ✓ only | – | – |
| partners and assets page | ✓ only | – | – |

People without `orders.amounts` (Operations) never see any of it. `roles.withoutAmounts` keeps working for
the shared answers. Finance's ledger rows for 6300 and 2400 show «مرتبات <الشهر>» as one line per day (D-55; it was per month), never a
person (the server leaves the people out for anyone without `payroll`). Every new route goes in `src/roles.js`
`ROUTES` (unknown routes are owner-only). Money-changing routes for Finance use `approve: true` with checks like
today's (`APPROVAL_CHECKS` and the 5,000 limit `overPayLimit`, both in `src/app.js`). The activity log gets every change.

## 8. Screens (each one matches its picture; Arabic first, English mirrored; 1366 px and 360 px)

- **The menu:** the existing «الحسابات» item. Its page gets the two tab rows (`data-acc-view` today: overview,
  prices, expenses, settings; new `data-books-view`: home, boxes, receipts, cheques, payroll, partners, reports,
  setup). Tabs the person may not see are left out. Phones show 4 + «المزيد» (a sheet with the rest).
- **«خلاصة الفلوس»** (acc-1): the totals (all the money, this month's profit by the books, waiting for review,
  cheques due in 3 days); where the money is (places + boxes); «مستني منك» (box reviews, over-5,000 requests,
  monthly expenses to confirm, cheques due, payroll to approve or pay) with buttons; the month in a few lines;
  the cards to each part.
- **«الصناديق الفرعية»** (acc-2): the rule line with «غيّر الحد»; the boxes table; one box open (given, spent,
  left, waiting, approved but not refilled); its expenses with photo thumbnails and ✓ / ✗ (reject asks why);
  «زوّد الصندوق بـ <approved since last refill>»; the over-5,000 request card with its two choices.
- **«صندوقي»** (acc-2 phone): a card on the holder's «اليوم»; opening it shows left / waiting / owed and the
  add form (amount with the shared amount reader `amount-text.js`, what for, category chips, a photo from the
  camera or gallery, compressed in the browser to ≤ 1600 px). Over 5,000: the form says it will wait for
  Management first.
- **«الإيصالات»** (acc-3): the list (number, day, in / out, who and what for, place, photos, «تلقائي» / «يدوي»),
  search and filters; one receipt in the voucher look (print, PDF, WhatsApp link); its photos (up to 5); its
  entry (the lines). «+ إيصال بإيدك».
- **«الشيكات»** (acc-4): tabs received / paid; totals per status; the reminder strip (due within 3 days); the
  table with status chips; one cheque with front and back pictures and its history; «+ شيك».
- **«المرتبات»** (acc-5, Management only): month picker; totals; the table (type, base, extra, advance taken
  back, deductions incl. a rejected box expense, net, how paid, paid ✓ / «ادفع»); «في حسابه ✓» or «من غير حساب» +
  «ابعت القسيمة واتساب (PDF)»; «+ سلفة» (all from the next salary, or over N months, showing the months);
  «+ موظف»; «اعتمد الشهر» then «ادفع».
- **«مرتبي»** (acc-5 phone): a card on the person's «اليوم»; their payslips by month, PDF.
- **«الشركاء والأصول»** (acc-6, Management only): Ezzat and Sherif side by side (capital, drawings, 50 % of this
  year's profit, balance); machines (cost, monthly depreciation, spread so far, value now), «+ أصل».
- **«التقارير»** (acc-7): tabs قائمة الدخل · الميزانية · دفتر الأستاذ · ميزان المراجعة; period chips (this
  month, last month, this year, from–to); «⬇ Excel للمحاسب»; every amount opens the ledger lines and each line
  its source (an order, a receipt, a bill…).
- **«إعداد الدفاتر»** (acc-8, Management only): the start date; opening balances (cash per place, boxes, stock per
  material with a unit cost, machines, owed to us, owed to suppliers and to printers & workshops, each partner's
  capital) with the balance check; the approval limit (today's `finSettings.payLimit`); the expense categories
  (add, rename, archive) and the monthly ones (amount, day, place); the month lock; the year close; the
  «ابدأ الدفاتر من جديد» zone (lists A, B and kept, the backup first, type «ابدأ من جديد»; the red button stays off
  until then).
- **Excel for the accountant:** one `.xlsx` with sheets: القيود (every entry line), ميزان المراجعة, قائمة الدخل,
  الميزانية, دفتر الأستاذ (account by account), الإيصالات, الشيكات (and, for Management only, المرتبات). Built
  with the small ZIP writer already in the code (`zipStore` in `src/merge-data.js`) and SpreadsheetML: no new
  dependency. Arabic sheet names and right-to-left sheets when the person's language is Arabic.
- **Payslip PDF:** `pdfkit` (already a dependency), the shop's header, Arabic shaped as the invoice is. The
  WhatsApp way sends a signed link valid 30 days (like the statement link, app.js:10855) by `wa.me` with the
  worker's number; the link opens the PDF.

## 9. «ابدأ الدفاتر من جديد» (Management only, owner role, one click after the typed word)

1. Make a full backup (`src/backup.js`), and stop if it fails.
2. Under the store lock, empty: A = `books` (but keep `startDate: null`), `monthlyDue`, `boxMoves`,
   `boxExpenses`, `manualReceipts`, `receiptPhotos` (and their files), `cheques`, `advances`, `payrolls`,
   `assets` (re-entered with the opening balances); B = `cashMoves`, `expenses`, `bills`, `supPayments`,
   `supReturns`, `jobCharges`, `stockLots`, `stockMoves`, `stockCounts`, `billReads`.
3. Keep: orders (their payments stay, dated before the next start date), customers, wallets, products, designs,
   coupons, staff, `materials`, `recipes`, `parties`, `printHouses`, `housePrices`, `cashPlaces`, `employees`,
   `boxes` (closed and empty), `expenseCategories`, settings.
4. Write one activity line, and show «الدفاتر اتمسحت، حدد تاريخ البداية وأرصدة أول المدة».
A test lists every key of `store.db` and checks each is either wiped or kept on purpose (so a new collection
added later must be placed in one list).

## 10. Stages (built and tested one by one on the accounting chat's branch; all five go live together)

Management's decision (1 Dec 2026): the five stages are built and tested thoroughly on the branch, and the main
chat releases them **at one time, once stage 5 is finished**. One `[MERGE]` issue at the end, then the main
chat's review, full test run, one release and the live check. The steps per stage are in the brief.

1. **The books (stage 1):** the fixes of §5; the chart; the posting rules for today's records (§4 tables 1–3); start
   date and opening balances; month lock; manual entry; the four reports with drill-down and the Excel; the
   menu's two tab rows (phone «المزيد»); «خلاصة الفلوس» with what exists so far; categories as data and the
   monthly ones.
2. **Receipts and sub-boxes (stage 2):** receipt numbers for every money record, manual receipts, photos; boxes,
   box expenses, review after spending, the over-5,000 request with its two ways, refill, owed by staff;
   «صندوقي» on «اليوم».
3. **Cheques (stage 3):** both directions, statuses, photos, the 3-day reminder (on «مستني منك» and the morning
   message to Management, using `src/notify.js`).
4. **Payroll (stage 4):** employees, advances (both ways), payroll month, approval, paying, deductions (incl. owed by
   staff), payslips («مرتبي», PDF, the WhatsApp link); Finance sees the total only.
5. **Partners, assets, year close, start again (stage 5):** partners page, assets and depreciation, year close,
   «ابدأ الدفاتر من جديد».

**Documentation (Management's rule, 1 Dec 2026):** everything built is documented so that people who join later
understand how it is built and why: `how-it-works.md` (the guide to the code), `decisions.md` (every decision
with its reason), `stages.md` (what each stage did), `glossary.md` (the words), and comments in the code. The
details are in the brief (`docs/handoff/accounting.md`, «Documentation»). A stage is not finished until its
documentation is.

## 11. Tests (with every stage; full `npm test` and `PREVIEW_LOCK=off npm run test:e2e` at the end of each stage and before the `[MERGE]`)

- **Documentation** (`test/acct-docs.test.js`): every new file has its opening comment and is described in
  `how-it-works.md`, with every new collection and route.
- **Every posting rule** (one unit test per row of §4): a small shop with that record → exactly the expected
  lines, dated right, linked to its source.
- **Always balanced:** a generated shop (random orders, payments, refunds, cancels, expiries, wallets, bills,
  payments, returns, charges, stock, cash moves, expenses, boxes, cheques, payroll, assets) → debits = credits
  for every entry and in total; assets = liabilities + equity + this period's profit; the stock account equals
  `stock.stockOf` value; each place account equals `finance.placeBalances`; 2310 equals the wallets' total;
  2150 / 2100 per party equal `finance.balanceOf`.
- **The two profit views** differ only by timing on a fixed example, and the test says by how much and why.
- **Edits and voids:** changing or voiding a record changes the books on the next read; a voided record keeps
  its receipt number; a closed month refuses new and changed records (and Management can reopen it).
- **Permissions:** Finance never receives a name or a payslip in any answer (scan every answer for the
  employees' names); Operations gets no amounts; the box holder sees only their own box; the protected accounts
  untouched.
- **Start again:** the backup exists first; exactly lists A and B are empty; the kept list is intact; the
  every-key test of §9.
- **Excel:** the file opens (a test unzips it and reads the sheets back), the totals match the screens, Arabic
  is right-to-left.
- **Browser (both languages, 1366 and 360, no sideways scroll, 44 px buttons):** each screen against its
  picture; the phone «المزيد»; «صندوقي» adding an expense with a photo; Management approving and rejecting;
  the over-5,000 request both ways; a cheque through its statuses; a payroll month to payslip; start again
  with the typed word.
- **Biggest case** (the testers' rule, #145): a year with 5,000 orders, 2,000 expenses, 300 bills, 50 boxes,
  12 payroll months: reports under 1 second, the receipts list paged, nothing squeezed or repeated.

## 12. Wording (both languages, every text)

Friendly Egyptian Arabic and plain English. «الموقع», never «محل» or «المتجر»; «العميل», never «الزبون»;
«الإدارة» / "Management"; «المطابع والورش» / "printers & workshops" for everyone who makes the work, «الموردين» /
"suppliers" only for sellers of blank products and materials. Accounting words in plain Arabic first, the
technical word after it when useful: «قائمة الدخل (الأرباح والخسائر)», «الميزانية (اللي لينا واللي علينا)»,
«مدين / دائن» only in the ledger and the Excel. Amounts as «٤٬٥٠٠ ج.م.» with Arabic-Indic digits in Arabic,
typed amounts read by `amount-text.js` (commas, Arabic digits).
