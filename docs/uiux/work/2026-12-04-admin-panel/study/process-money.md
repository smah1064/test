Written on 4 Dec 2026 against commit 13c7d58

# The process of money: who does what with money on the dashboard

Task 2026-12-04-admin-panel, the money map (UX designer). A map of people's work on screens, not of the
accounting: account numbers appear only where a person must know them. The payment step itself is in
`study/process-order.md` (Steps 2 and 3, exceptions E1 to E6, E17, E19, E27); this map links to it and does not repeat it.

**Sources, short names.** `roles` = `src/roles.js`; `app` = `src/app.js`; `acct` = `src/acct-routes.js`;
`fin` = `public/js/i18n-admin-finance.js`; `acc` = `public/js/i18n-admin-accounts.js`; `bk` = `public/js/i18n-admin-books.js`;
`sh` = `public/js/i18n-admin-shell.js`; `i18n` = `public/js/i18n.js`; D-nn = `docs/accounting/decisions.md`;
W-nn = `docs/warehouse/decisions.md`; N-n = `docs/no-inhouse/plan.md` §1; "order map" / "stock map" =
`study/process-order.md` / `study/process-stock.md`. **(walk)** = seen on the local copy (golden-1 data, port 4442),
pictures in `shots/process-money/`. **Limit** = Management's approval limit, 5,000 EGP today (`acct:362`, walk).

**Who may touch money (`roles:79-103`):**

| Role | Money screens in the menu (walk) | May do alone | Waits for Management |
|---|---|---|---|
| Management (الإدارة) | all, plus «الموافقات» | everything | — |
| Finance (الحسابات) | «الحسابات», «الموردين والمطابع والورش», «الخزنة والبنوك», «حسابات العملاء» (read), «الإحصائيات», «طلباتي للموافقة» | confirm transfers up to 5% over; bills, payments, returns, cash moves, receipts, paid cheques, invoices matched, all **up to the limit**; price lists of printers and workshops; cheque statuses | every expense, refund, product cost, delivery price, actual cost; anything over the limit or dated more than 45 days back (`app:8590-8640`, `src/house-invoice-routes.js:157-160`) |
| Operations (التشغيل) | none of them | — | — (never sees an amount: below) |
| Catalogue, Marketing, storekeeper | none (Marketing: coupons) | — | — |

**What Operations must never see:** amounts. Every order answer is stripped of totals and payment amounts for anyone
without `orders.amounts`; only the payment's status, method and times stay (`roles:555-575`, `app:7333-7377`).
(walk) as Operations: the money routes answer 403 (`/api/admin/parties`, `/accounts`, `/books/home`, `/cash`), the
menu has no money screen, «اليوم», «كل الطلبات» and «الإحصائيات» show no «ج.م.», orders show only «مستنية الدفع» /
«مدفوع». Salaries are Management's alone: Finance gets one nameless total a month, cut on the server (D-19, D-40).

---

## 1. The process as numbered steps

### A. Set up (once, then when something changes)

**M1. Payment details customers transfer to** — Management only. «الحسابات» → «الإعدادات» → «إعدادات الدفع بالتحويل»
(«Settings for paying by transfer»): Vodafone Cash number, InstaPay address, «الطلب اللي ما اتدفعش يتلغى بعد (ساعة)»
(`acc:168-176`; `roles:175` owner-only). Also says who confirms transfers: «الإدارة، وأي حد دوره «الحسابات»».
Finance's row 1 shows «التوصيل» in its place (walk). Told: nobody; the checkout shows the new details at once.

**M2. Delivery prices for customers** — Finance proposes, Management saves. «الحسابات» → «التوصيل» / «الإعدادات» →
«أسعار التوصيل للعملاء»: flat price, free from, express fee. Finance's button is «ابعت للموافقة»
(walk; `roles:291` approve, no check: always waits).

**M3. Product prices and costs** — «الحسابات» → «الأسعار والتكاليف» («Prices and costs»). Selling price: Management
only («أسعار البيع للإدارة بس.», `acc:100`). Costs per piece (blank, «سعر المطبعة/الورشة (أول وش)», extra side,
embroidery, «تغليف وأخرى») and the usual courier cost: Finance types, «ابعت للموافقة» (`roles:285`, `288`).
Needs to know: what the blank and the house really cost. (walk) 121 of 121 products «من غير تكاليف».
Next: each order keeps the costs of its day; until costs exist, profit says «تقريبي» (X10).

**M4. A printer's or workshop's price list** — Finance or Management, saved at once. «الموردين والمطابع والورش» →
the house's «كشف حساب» → «قايمة أسعارها» → «سعر جديد» (`fin:120`; `roles:420`, no approval). The lead says:
«لما تبعتلها شغل، تكلفته بتتسجل على حسابها من القايمة دي لوحدها» (walk). Next: every job sent is costed from it (E1).

**M5. Where money is kept, and the limit** — Management only. «الخزنة والبنوك» → «أماكن الفلوس» (default: «الخزنة (كاش)»,
«البنك», «فودافون كاش», «إنستاباي»; `roles:320`). The limit: «حدود الموافقة» → «غيّر الحد» (`fin:431-432`,
`roles:428`). The same one number is also changed in «الصناديق الفرعية» («غيّر الحد») and «إعداد الدفاتر»
(«حد الموافقة قبل الدفع», `bk:200`, `public/js/admin-books.js:881`) (walk: four places show it).

**M6. Start the books** — Management only. «الحسابات» → «الدفاتر» → «إعداد الدفاتر» («Books setup»): «يوم البداية», the
money in each place, machines, what customers owe us, what we owe suppliers and houses, the partners' capital
(«✓ متوازن» check), expense types («بنود المصروفات», «+ بند جديد»), «بتتكرر كل شهر» (monthly expenses),
«قفل الشهور» (walk; `roles:488-494`). **Before** (today's test data, walk): «خلاصة الفلوس», «الإيصالات», «التقارير»
and «الشركاء والأصول» show only «حدد تاريخ بداية الدفاتر»; Finance reads «الإدارة بتحدده من «إعداد الدفاتر».»,
Management gets «افتح «إعداد الدفاتر»». «الصناديق الفرعية», «الشيكات» and «المرتبات» work. **After** (read, not run):
«خلاصة الفلوس» shows «الفلوس كلها النهارده», «مكسب {month} لحد النهارده», «مستني منك», «الفلوس فين؟» and the month
in a few lines (`bk:42-60`); receipts are numbered from that day (stage 2).

**M7. The first count of each place** — «الخزنة والبنوك» → «جرد». (walk) all four places «لسه ما اتجردتش» and the
total is 0. A first count is the place's starting amount («أول جرد {place}: ده المبلغ اللي بدأنا بيه.», `fin:419`)
and is Management's: from Finance it waits (`app:8632-8634`).

### B. Money in from customers

**M8. Confirm a customer's prepayment** — Finance or Management, many times a day. **The whole step is order map
Steps 2-3** (`process-order.md` lines 59-98; exceptions E1-E6, E27). Added here:
- Finance's way in is «اليوم» → «تحويلات مستنية مراجعة» («Transfers to check», `sh:134`; walk: 2) and «طلبات لسه ما
  اتدفعتش» (walk: 3).
- The money lands by itself in the place of the method chosen at checkout («فودافون كاش» or «إنستاباي») unless
  another place is picked (`src/finance.js:274-279`, `:295-299`). Nobody moves it by hand.
- Over 5% more than due waits for Management (walk: «طلباتي للموافقة» → «سجّل دفعة: ٨٠٠ ج.م. للطلب POD-1026 …
  مش هيتحسب غير لما الإدارة توافق.»).

**M9. Sales and profit count an order only once it is paid** (D-74, #260, live this morning) — read by Finance and
Management in «الحسابات» → «الأرباح والطلبات» → «المبيعات والربح», on «اليوم» → «نظرة سريعة» and in «الإحصائيات».
An order not marked paid is out of sales, costs and profit; it shows on its own line «لسه ما اتدفعش — {n} طلبات، {n}
قطع، مش محسوبين في المبيعات ولا في الربح» (`acc:28`, `:35`; `public/js/admin-accounts.js:274`; `src/accounting.js:
424-426`). (walk) «٦ طلبات مدفوعة، ٦ قطع ١٦٬٩٨٥» and «لسه ما اتدفعش ٥ طلبات … ٢٬٨٢٥». Money that did arrive still
counts in «اتدفع الشهر ده — فلوس دخلت فعلًا». The books (row 2) count a sale on the day it ships, at the typed cost
estimate until the real cost arrives (D-4, D-75). Two views, both decided.

**M10. A refund** — Finance records, Management approves; rare. Order panel («كل الطلبات») → «سجّل استرجاع فلوس»,
shown only on a paid order (`public/js/admin.js:2977`): «رجّعت كام (ج.م)؟», the place it left from, a note
(`i18n:1449-1466`). **The money itself is sent outside the dashboard first** (by the way the customer paid, within 7
days: `i18n:124-125`). The amount is at most the money received less earlier refunds (`app:6938-6944`). Finance's
refund always waits (`roles:179`; its check only validates, `app:8815`); approved, it is saved, leaves its place in the
cash book and the customer is emailed (`app:7184-7200`). Management alone can «شيله» (`roles:183`). See order map E19.

**M11. A customer's credit (wallet)** — the system, and Management by hand. Credit is added by itself for money over
the amount due, a part payment when the order lapses, and credit used on an order that is cancelled (`app:5317-5327`,
`5785-5788`; order map row 16). By hand: «حسابات العملاء» → «ضيف أو صحّح الرصيد», Management only (`roles:189`;
`public/js/admin-customers.js:131`). Finance sees «المحفظة: {amount}» with each line (walk: «+ ١٠٠ ج.م. زيادة في
تحويل الطلب رقم ١٠٠٥»). The customer cannot spend it until their mobile is confirmed, and no code is sent yet
(order map B6; `app:5328-5336`).

### C. The daily and weekly money jobs

**M12. An expense** — Finance (waits) or Management (saved); daily. «الحسابات» → «المصروفات» → «سجّل مصروف»: date, type
(14: «إيجار» … «خامات سادة», «مستلزمات إنتاج», «أخرى»), description, amount, «اتدفع من» a place or «مش من الخزنة
والبنوك» (walk). Finance's button: «ابعته للموافقة» for every amount (`roles:294`; check only validates,
`app:8826-8829`; `acc:18`). «طباعة» is closed: «حساب المطبعة/الورشة بيتدفع من حسابها» (D-72; walk). An expense typed
with no place is paid later with «اتدفع» (`roles:495`, limit). Next: the place's balance and the profit drop.

**M13. Monthly expenses** — they come by themselves on their day to «خلاصة الفلوس» → «مستني منك»: «أكّد» (Finance or
Management; Finance's over the limit waits) or «فوّت الشهر ده» (Management only) (`bk:72-79`; `roles:493-494`;
`acct:1448-1458`). Not seen run (books not started).

**M14. The cash book** — Finance or Management, daily to weekly. «الخزنة والبنوك»: a card per place, «كل الحركة» with
chips per place and «داخل» / «خارج», three buttons (walk):
- «تحويل بين مكانين» (e.g. Vodafone Cash → bank): saved at once; a fee over the limit waits (`fin:362`; walk: «التحويل
  بين أماكننا مش بيستنى؛ الرسوم لو أكبر من الحد بتستنى.»).
- «إيداع / سحب»: «الإدارة حطت فلوس: عزت / شريف», «دخل مش من طلب», «الإدارة سحبت فلوس: …», «رسوم بنك أو محفظة»,
  «سحب تاني»; over the limit waits (`app:8635-8637`).
- «جرد»: the money really there; the difference is saved; over the limit waits (`app:8632-8634`).
- Lines that arrive by themselves: customers' payments and refunds, supplier and house payments, expenses with a place
  (`src/finance.js:280-310`). A place going below zero is asked first and shown red (D-60).

**M15. Receipts** — by themselves for every money record from the books' start, «س-» in and «ص-» out, never reused
(D-24, D-25). By hand: «الإيصالات» → a receipt in or out against an account; Finance's over the limit waits; cancelled by
Management only, kept as «ملغي»; up to 5 photos (`roles:499-503`; `acct:1460-1466`; stages.md stage 2).

**M16. Cheques** — Finance records and moves them; as they come. «الشيكات» → «+ شيك جديد», tabs «اللي استلمناها» /
«اللي دفعناها», states «في إيدنا», «اتودع ومستني يتصرف», «مرتجع», «دفعناها ولسه متصرفتش» (walk). A cheque we pay over
the limit waits; one received never does (`acct:1469-1474`; D-39). Told: 3 days before its date it is on «مستني منك»
and in Management's morning message (D-38).

**M17. Sub-boxes (petty cash)** — Management opens and reviews; a team member spends. «الصناديق الفرعية» → «+ صندوق
جديد» gives money from a place to a person (Management only, `roles:506-511`). The holder spends from «صندوقي» on
«اليوم» with a photo (`bk:365`; `roles:540`); Management reviews **after** the spend (owner, #142 point 4): approve, or
reject (then the person owes it, taken from the next salary, D-44). A single spend over the limit asks first
(«عايز توافق قبل ما يدفع», `bk:264`). Finance sees the screen, cannot review. Not run (no box in the data).

### D. What we owe suppliers (blanks, production supplies, packaging)

**M18. A purchase bill** — Finance or Management; weekly. «الموردين والمطابع والورش» → «فاتورة شراء» («فاتورة شراء جديدة»,
`fin:200-232`): supplier, number, date, lines (stock item, or «نوعها» with none), «هتدفعها إزاي؟» «كلها دلوقتي» /
«آجل، ميعاد الدفع» / «جزء دلوقتي», «اتدفع من». Over the limit (with that supplier's other bills that day, even on credit)
the button becomes «ابعت للإدارة» (`app:8592-8604`). Or **the bill reader**: «صوّر الفاتورة» / «ارفع صورة أو PDF» →
«اقرا الفاتورة» fills the form; amber boxes «راجع»; a bill entered before or a return is said first; nothing saves until
«احفظ الفاتورة» (`fin:697-760`; `public/js/admin-bill-reader.js:1-25`). Not run: no supplier in golden-1 (walk: «موردين … ٠»).
Next: the goods are received, counted and matched to the bill by the storekeeper and Finance: **stock map S11-S14**.

**M19. Pay a supplier** — Finance or Management. The row's «ادفع» or the account's: «دفعة لـ {name}», «علينا {amount}
دلوقتي.», amount, «اتدفعت من», date, «رقم التحويل أو الشيك», note; it settles the oldest bills first; over the limit
with that day's other payments waits (`fin:273-287`; `app:8606-8613`; walk).

**M20. A return or discount from a supplier** — «مرتجع / خصم»: amount, «إيه اللي رجع أو اتخصم», goods sent back
(optional); over the limit waits (`fin:288-298`; `app:8615-8622`).

**M21. A statement** — «كشف حساب»: period chips, «اطبع / PDF», «واتساب», «Excel»; «فواتير لسه ما اتدفعتش كلها» with
«ادفع» per bill (walk).

### E. Printers and workshops

**M22. A job's cost is on the house's account the day it is sent** (N-7, D-57). Operations sends (order map Step 7);
Finance does nothing. The price comes from the house's list (M4). With no price: «من غير سعر: حدده» on the job
(`fin:173`, `194`) → the amount; a raise over the limit waits (`roles:421`; `app:8641-8647`). Told: «اليوم» →
«شغل من غير سعر» (Finance and Management, `sh:33`; walk: 2), the list chip «شغل من غير سعر» and «الأرباح والطلبات»
«اتعمل ومفيش حساب للمطبعة/الورشة» (D-72; `acc:136`).

**M23. Their invoice, matched to our jobs** — Finance or Management; monthly. The house's account → «سجّل فاتورتهم»
(D-72; walk, picture 33): «رقم فاتورتهم», «تاريخها», «الشغل من … لحد», «إجمالي فاتورتهم», photo. Jobs sent in that period
are ticked by themselves («متعلّمين لوحدهم»), later ones not; the footer compares «فاتورتهم · شغلنا المتعلّم · الفرق».
A difference is one of «صلّح سعر شغلانة», «مصاريف زيادة على الفاتورة», «مش موافقين على الفرق» (`fin:837-849`). Saving
writes «اتطابقت مع فاتورة رقم …» on each job: «مفيش فاتورة جديدة بتتعمل … رصيدهم مش بيتغيّر.» (walk). What the
invoice adds over the limit waits; its jobs are held meanwhile (D-72).

**M24. Pay a printer or workshop** — the same «ادفع» as M19 (walk: same dialog).

**M25. A house's mistake is charged to the house** (N-3; W-46 changed by W-93). When our blanks come back short or
spoiled, the gap is booked to the house at once («اتسجل: المطبعة/الورشة تدفع»), on its statement as «خامات على
الورشة»; Management alone may switch it to «خليها علينا» or split it, on its card in «الموافقات» (`roles:390-393`).
A remake for the house's fault is free (order map A2, E12, E13). Finance only sees the result on the statement.

### F. People and owners (Management only)

**M26. Payroll** — monthly. «المرتبات» («الإدارة بس», walk): «+ موظف», «+ سلفة», the month's draft, «اعتماد», pay each
or all (each with its receipt), payslip PDF by WhatsApp link (30 days), «مرتبي» on «اليوم» for a person with a login
(stage 4; `roles:517-527`; D-42 to D-49, D-70). Finance never sees the page; it sees «مرتبات <الشهر>» as one line.

**M27. Partners and assets** — «الشركاء والأصول»: each partner's capital, «+ سحب», «+ رأس مال», 50 % of each month's
profit; machines bought, spread over their life, sold or thrown away (stage 5; `roles:533-538`). Note: Finance can
also record a partner's money in or out from «الخزنة والبنوك» → «إيداع / سحب» (walk; X-section B4).

### G. Approvals, month end, reports

**M28. Approvals** — Management, daily. «اليوم» → «موافقات مستنياك» (`sh:132`; walk: 4) → «الموافقات»: each held
request as sent, approve or refuse. Finance follows its own in «طلباتي للموافقة» («مستنية», «اتردّ عليها»; walk) and
«اليوم» → «تعديلاتك مستنية الإدارة» (`sh:150`). Nothing counts until approved (`app:8840-8880`).

**M29. The month's end** — monthly; **no checklist on the dashboard**. What exists, in no set order: confirm the monthly
expenses (M13); match each house's invoice (M23); count each place (M14); approve and pay salaries (M26); read
«التقارير»: «قائمة الدخل (الأرباح والخسائر)», «الميزانية», «دفتر الأستاذ», «ميزان المراجعة», «اطبع / PDF», «Excel للمحاسب»
(walk) for the outside accountant (#142 point 2); then Management «قفل الشهور» → «اقفل لحد {month}» in «إعداد الدفاتر»
(walk). A locked month refuses any money record dated in it: «الشهر ده مقفول في الدفاتر … الإدارة تقدر تفتحه من «إعداد
الدفاتر».» (`acct:44`, `226-228`). Year close the same place (D-53).

---

## 2. The things that move, and the life of each

| # | Thing | States, in order | Who moves it |
|---|---|---|---|
| 1 | Customer payment | order map row 2: «مستنية الدفع» → «تحويل للمراجعة» → «وصل {got}، فاضل {left}» → «مدفوع»; or «ملغي: ما اتدفعش» | customer, Finance, system |
| 2 | Paid order in the figures (D-74) | «لسه ما اتدفعش» (out of sales) → in «المبيعات والربح» (order date) → a sale in the books (ship date, D-4) | system |
| 3 | Refund | typed → «مستني موافقة الإدارة» (Finance) → saved «اترجع {amount} يوم {date}» → (Management) removed | Finance, Management |
| 4 | Wallet credit | entry + (over-payment, lapse, cancel, «من الإدارة») → spent «اتخصم من طلب» | system, Management |
| 5 | Expense | typed → waits (Finance) → saved, paid from a place or «مش من الخزنة» → «اتدفع» → voided, never deleted | Finance, Management |
| 6 | Monthly expense | due → «أكّد» (→ waits if over limit) or «اتفوّت الشهر ده» | Finance, Management |
| 7 | Cash move | transfer / deposit / withdrawal / count → saved or waits → voided by Management only (`roles:314`) | Finance, Management |
| 8 | Receipt | numbered at the record → photos added → «ملغي» (hand-written, Management) | system, Finance |
| 9 | Cheque | in: «في إيدنا» → «اتودع» → «اتصرف» or «رجع»; out: issued → «اتصرف» / «رجع» / cancelled (D-36) | Finance |
| 10 | Purchase bill | saved (or waits) → goods on the way → received and matched (stock map) → part paid → paid; cancelled with a copy | Finance, storekeeper |
| 11 | Job charge at a house | sent with a price, or «لسه من غير سعر» → priced → «اتطابقت مع فاتورة رقم …» → paid (oldest first) | Operations, Finance |
| 12 | House invoice | typed → waits (over limit) → matched; difference fixed, extra, or «مش موافقين» → corrected | Finance, Management |
| 13 | Gap at a house | booked to the house by default → Management may flip to our waste or split | storekeeper, Management |
| 14 | Box spend | spent → «مستني مراجعة» → approved, or rejected (owed, off the salary); over limit: asked first | holder, Management |
| 15 | Payroll month | draft → approved → paid (each / all); reopen (in order, D-70) | Management |
| 16 | Approval request | «مستني» → approved / refused / withdrawn («اسحب الطلب») | Finance, Management |
| 17 | Month | open → locked («اقفل لحد») → reopened by Management | Management |
| 18 | The books | not started → started (start date, opening) → «ابدأ الدفاتر من جديد» (backup first, D-54) | Management |

---

## 3. The exceptions, each as a whole cycle

**X1. A transfer is less, more, late, missing, or recorded wrong.** Order map E1-E6 and E27 (the hold runs out while
a screenshot waits). Money side only: a part payment that lapses becomes wallet credit by itself (`app:5785`).

**X2. A paid order is cancelled.** The panel shows «لسه لازم يرجع: {amount}» (`i18n:1631`); «الأرباح والطلبات» lists it
under «الطلبات اللي اتلغت» as «مدفوع ولسه ما رجعش» (`acc:70`); the books keep it as owed to the customer (D-13).
Nobody is told; no tile on «اليوم», no list of which orders (order map E19, B10). Finance learns only by opening the order.
Closed when M10 is approved.

**X3. A refund recorded wrong.** Only Management «شيله» (`roles:183`); in a locked month it is refused (D-56). Finance
must ask Management outside the dashboard.

**X4. An expense, payment or cash move typed wrong.** Finance cannot undo: deleting an expense waits for Management
(`roles:295`); payments, returns and cash moves are «شال …» by Management only (`roles:311-314`). Always voided, kept
(stage 1). Locked month: refused (`acct:44`).

**X5. A supplier bill wrong or entered twice.** The reader warns «الفاتورة دي اتسجلت قبل كده» with «افتحها» / «دي
فاتورة تانية» (`fin:751-757`). A wrong bill: cancel (waits for Management, `roles:309`) and save the copy; until he
approves both are on the account (`fin:238`).

**X6. The goods are short of the bill, or come with no bill.** Stock map S14 and its exceptions: «المورد هيبعت الباقي»
or a return off the bill.

**X7. A house's invoice does not match our jobs.** In M23: price fixed (the job, optionally the list), an extra charge
named, or «مش موافقين على الفرق»: only our jobs are matched, the difference stays on their account until a corrected
invoice («فاتورة مصحّحة», `roles:427`). Over the limit: waits, and those jobs cannot go in another invoice.

**X8. A job has no price.** Booked at 0, «من غير سعر: حدده»; «اليوم» tile; the books use the product's typed estimate at
shipping, then the real price when set (D-75). If neither exists, profit counts 0 for it (X10).

**X9. The house spoils or loses our blanks.** M25: charged to the house by default, Management may flip. **Our** fault
(wrong file, address): «our waste» via the problem report (order map E12, E20).

**X10. Costs missing.** «الربح تقريبي: {n} قطعة اتباعت من غير تكاليف متسجلة، فتكلفتها محسوبة صفر.» with «سجّل التكاليف»
(`acc:56`); «اليوم» «منتجات من غير تكاليف» (walk: 121). (walk) margin «٩٧٫٩٪»: the profit shown is close to the sales.

**X11. The money in a place does not match.** «جرد» saves the difference; over the limit it waits (`app:8632-8634`).
Below zero: asked first, then red and first on «مستني منك» (D-60). (walk) a never-counted place shows 0 while 16,985
EGP was confirmed this month: see B3.

**X12. A cheque bounces.** Status «رجع»: the party's statement and the cash book follow it (D-37); on «مستني منك»
when late (D-38). What happens next with the person is outside the dashboard.

**X13. A box spend is rejected.** The person owes it; it is taken from their next salary, all of it (D-44).

**X14. Over the limit, or dated far back.** Any of Finance's money records over the limit, or dated more than 45 days
back, waits; «المبلغ أكبر من {limit} (الحد اللي الإدارة حددته)…» is said before saving (`fin:284-285`). Nothing counts
until approved; there is no deadline and no message to Management beyond the badge.

**X15. A record in a closed month.** Refused with «الشهر ده مقفول في الدفاتر ({month})» (`acct:44`). Only Management reopens.

**X16. The books not started.** Finance sees «حدد تاريخ بداية الدفاتر» on four tabs and can do nothing about it (M6).

**X17. A house's jobs look late the day they are sent.** A house has no credit days by default, so each job is due the
day it is sent (`src/finance.js:215-216`, `termsDays` 0). (walk) 5 of 6 houses «متأخر ٢ to ١٣ يوم», «اليوم» «موردين
ومطابع وورش ليهم فواتير فات ميعادها ٥», «متأخر عن ميعاده ٦٬٤٢٥ ج.م.», before any invoice came. Question 1.

---

## 4. The hand-offs between people

| # | From → to | What | How the second learns | What can fall between |
|---|---|---|---|---|
| H1 | Customer → Finance | the transfer screenshot | «اليوم» «تحويلات مستنية مراجعة»; Management also by email/WhatsApp (`app:5426`) | order map H1, E27 |
| H2 | Finance → Management | every expense, refund, cost, delivery price; anything over the limit | «الموافقات» badge, «اليوم» «موافقات مستنياك» | no message; no age shown on «اليوم»; a refund the customer waits for sits with the rest |
| H3 | Management → Finance | the answer | «طلباتي للموافقة» status | no message: Finance must look |
| H4 | Finance → customer | paid / part paid / refunded | email (`app:5675-5676`, `7199`) | a customer with no email hears nothing (order map E26) |
| H5 | Operations → Finance | a job sent = a cost on the house's account | nothing unless unpriced («شغل من غير سعر») | a wrong price from an old list goes unseen until the invoice |
| H6 | House → Finance | their invoice | outside (paper, WhatsApp); typed in «سجّل فاتورتهم» | nothing reminds that a month's invoice has not come |
| H7 | Storekeeper → Finance | goods received vs the bill | stock map H-rows («مستني منك», the receipt note) | stock map |
| H8 | Storekeeper → Management | a gap at a house | booked by itself; Management's card | Finance not told; sees it on the statement |
| H9 | Operations / Management → Finance | a paid order cancelled → money to give back | nothing (X2) | the refund is forgotten |
| H10 | Box holder → Management | a spend with its photo | «مستني مراجعتك» on «خلاصة الفلوس» | Management only; Finance cannot help |
| H11 | System → Management | cheques due, morning message | WhatsApp / email after 8:00 (D-38) | Finance, who moves cheques, gets no message |
| H12 | Management → outside accountant | the month's books | «Excel للمحاسب» from «التقارير» | no "month ready" step (M29) |

---

## 5. Decided but not built, and built but not decided

**Decided, not built (or not yet):**
- **A1. The bill reader for expenses, supplier payment slips and customers' transfer screenshots** (#103, approved 30
  Nov). Today only purchase bills are read (`roles:305` is the only read route).
- **A2. Card payment** ("a card later", CLAUDE.md). Not built; nothing to design yet.
- **A3. A refund list and a tile when a paid order is cancelled.** Not decided either: order map B10.

**Built, not decided (the owner never chose it, or it follows from separate choices):**
- **B1. A house's job is due the day it is sent** (X17). N-7 decided when the cost is *booked*, not when it is *due*.
  The result is that almost every printer and workshop looks overdue. Question 1.
- **B2. Two rules for Finance:** a supplier or house payment up to 5,000 saves at once (owner's plan, 29 Nov), but an
  expense of 50 always waits (approved #67 money design, 29 Nov: «أي تعديل منك على … المصروفات … بيتبعت للإدارة»,
  `acc:18`), and so does a refund (`roles:179`). Questions 2 and 3.
- **B3. The cash book's balances start empty.** Places count only from their first «جرد»; until then «الخزنة والبنوك»
  and Management's «اليوم» «الفلوس في الخزنة والبنك والمحافظ» show 0 while 16,985 EGP was confirmed this month (walk;
  in test data the cash book's start was today, `fin.cash.start`). The books have their own start date and opening
  money (M6): two starts for the same money. To check against D-41 and D-60 before proposing.
- **B4. Partners' money from the cash book.** «الشركاء والأصول» is Management's, but Finance can record «الإدارة حطت
  فلوس: …» / «سحبت فلوس: …» from «إيداع / سحب» (walk; over the limit waits). Built by plan §5.4 ("capital and drawings name the partner"); who may record them was not asked.
- **B5. One limit, four places** to change it (M5). A design point, not an owner's.
- **B6. No month-end steps** (M29). Question 5.
- **B7. A hand-set "paid" with no amount** is still on the server: order map B15.

---

## 6. Questions for the owner

Checked first: CLAUDE.md, `docs/no-inhouse/plan.md`, D-1 to D-75, W-46/W-93, #142, #30 (comments), #67, #198. None is
answered there.

1. **A printer's or workshop's jobs: due when their invoice is matched, not the day they are sent?** So «متأخر» means
   really late. **Recommendation: yes**, with each house's credit days counted from its invoice. (X17, B1.)
2. **Finance's expenses up to the limit saved at once, like payments to suppliers?** Over the limit still waits.
   **Recommendation: yes**: one rule for every payment. *Changes what he approved (#67 money design, 29 Nov:
   expenses go to Management).* (B2.)
3. **Finance's refunds up to the limit saved at once?** The customer is waiting and the money has already been sent.
   Management can still take one back. **Recommendation: yes.** (M10, B2.)
4. **One place to set the approval limit** («إعداد الدفاتر»), shown elsewhere as words only? **Recommendation: yes.** (B5.)
5. **A short month-end list on «خلاصة الفلوس»** (monthly expenses confirmed, houses' invoices matched, places counted,
   salaries paid, then «اقفل الشهر»)? **Recommendation: yes**: today nothing says a month is ready. (M29, B6.)

**Not asked, already answered:** prepayment only; the 5% rule; Finance confirms transfers; payroll Management only and
Finance sees one total; sub-boxes approved after spending (#142); a job booked when sent (N-7); the house pays for its
mistake by default (N-3, W-93); sales and profit only once paid (D-74); the books take the typed estimate (D-75);
blanks, production supplies and packaging apart (D-73).

---

## 7. The flow in 12 lines (for the owner)

1. Management sets the transfer details, delivery prices, selling prices and the limit (5,000).
2. The customer transfers; Finance checks the screenshot and records what arrived; it lands in Vodafone Cash or InstaPay.
3. Only paid orders count as sales and profit; unpaid ones show on their own line.
4. Finance types expenses, supplier bills, payments and cash moves; up to the limit they count at once, except
   expenses and refunds, which always wait for Management.
5. A job sent to a printer or workshop is on its account at its price-list price that day.
6. Once a month their invoice is matched to those jobs; a difference is fixed, added or disputed.
7. If the printer or workshop spoils our blanks, they pay by default; Management can change it.
8. Finance pays suppliers, printers and workshops from the right place; the oldest bill is paid first.
9. A refund: the money is sent back outside, then recorded; the customer gets an email.
10. Cheques and receipts are recorded by Finance; petty cash boxes are opened and checked by Management.
11. Salaries, partners and machines are Management's alone; Finance sees one salary total.
12. At the month's end Management checks the reports, sends Excel to the accountant and locks the month.
    Operations never sees an amount.

---

## 8. What I checked by running, what I only read, what I did not check

**Run** (local copy, golden-1 data copied to `scratchpad/admin/process-money2/data`, port 4442, stopped after; three
scripts `walk.js`, `walk2.js`, `walk3.js`, logs beside them): as Finance (سارة) and Management at 360 px Arabic, and
Management at 1366 px: the menu of each; «اليوم»; «الحسابات» row 1 (all four parts) and row 2 (every books tab,
including «المزيد»: Finance 5 tabs, Management 8); «إعداد الدفاتر»; the expense form; «الموردين والمطابع والورش» list,
a house's account, «سجّل فاتورتهم», «ادفع», «مرتجع / خصم»; «الخزنة والبنوك» and its transfer and deposit forms;
«حسابات العملاء»; «طلباتي للموافقة». As Operations: the menu, «اليوم», «كل الطلبات», «الإحصائيات» (no amount) and four
money routes (403). Pictures: `shots/process-money/` (01-40 at 360, 60 at 1366; WebP).

**Read only:** every Finance approval rule (`app:8590-8830`, `acct:1447-1483`, house invoices); refunds, wallet,
cash book lines (`app`, `src/finance.js`); payroll, boxes, cheques, receipts, partners, month lock (D-nn, stages.md,
`roles`); the books **after** they are started (no start date in the test data); D-74 in `src/accounting.js`.

**Not checked:** a supplier's bill, the bill reader and goods matching (no supplier in golden-1: the final data has
them); a payment, refund, expense or cheque actually saved and then approved; the morning message; monthly expenses
coming due; a locked month refusing a record; payroll and payslips; «المطابع والورش» as Operations (whether any price
shows there); English; desktop beyond one picture.
