# Cross-check x4: the serious findings of two audits, tried again by a sceptic

Task 2026-12-04-admin-panel. Reports checked: `study/area-money.md` (MO) and `study/area-books.md` (BK).
Checked: every finding of severity high and every finding of kind "fault": MO-01 to MO-04 and BK-01 to BK-04 (8 findings).

How: my own copy of the final golden data on port 4454 (`/tmp/claude-0/s/648517087483/scratchpad/admin/x4/data`), Playwright
with real clicks, taps and keys, Arabic unless said; the code read at today's commit of `uiux/design-work` (the dashboard
files are those of the live commit `13c7d58`). Where the report worked on a phone I worked on a computer, and the other
way round, and I signed in as the other role where two roles see the screen. Every number was measured again. The
server's own figures were read through the API only to compare with the screen.

**Result: 8 checked. Confirmed 2 (BK-01, BK-03). Confirmed with a correction 6 (MO-01, MO-02, MO-03, MO-04, BK-02, BK-04).
Not reproduced 0. Wrong 0. Approved by him 0. Already built or in flight 0.**
Severity after the check: high 3 (MO-01, MO-03, BK-01), medium 5 (MO-02, MO-04, BK-02, BK-03, BK-04).
One new fault was seen on the way and it is serious: section 3, item 1.

None of the eight is something he approved, and nothing built or sent this morning touches them (digest sections 1, 5
and 6; the issues searched with `gh api`). Two notes from the digest: the wording of the «… طلبات مدفوعة» line (MO-02) is
listed there as a draft open to the UX designer (#260); #256 and #261 changed other «مورد» texts this morning, not the
tag of BK-01.

## 1. The table

| id | the finding in one line | what I did | verdict | the corrected statement, if any | severity now | same as |
|---|---|---|---|---|---|---|
| MO-01 | `1,5` typed as an expense amount is sent as 1.50 EGP with no «قصدك ١٫٥٠ ج.م.؟» ("did you mean EGP 1.50?"); his rule of 29 Nov is broken | Computer, as Finance (sara) and as Management (mona): «الحسابات» › «المصروفات», typed `1,5`, pressed the form's button. Then the same keys in the cash book («إيداع / سحب») as the contrast, in an order's «تكلفة الشحن الحقيقية» ("real delivery cost") and in «أسعار التوصيل» ("delivery prices"), each put back after. Read `admin-accounts.js:1065`, `admin.js:23-42` and `:2787`, `amount-text.js`, and the comments of #76. Saw: Finance: no question; «اتبعت للإدارة للموافقة: مصروف جديد: ١٫٥٠ ج.م. …», the row waits at «١٫٥٠ ج.م.». Management: no question; «المصروف اتسجل.», 1.5 saved at once. Cash book: the question does come («قصدك ١٫٥٠ ج.م.؟ … كتبت 1,5 وهتتسجل ١٫٥٠ ج.م.»). Order's delivery cost: `1,5` + Enter, «تم الحفظ ✓», 1.5 saved. Delivery prices: `17,5` in the express box, «اتحفظت أسعار التوصيل، والموقع بيستخدمها دلوقتي.», 17.5 saved. | confirmed with a correction | It is wider than the expense form. Every money box of the daily part of «الحسابات» saves a comma amount with no question: the expense amount (a team member's goes to «الموافقات» as 1.50, Management's is saved at once), an order's real cost and real delivery cost, and the delivery prices, which the site uses at once. By the code the prices and costs table and the coupon boxes read amounts the same way (not clicked). His decision's own list (#76, 29 Nov) names refunds, transfers, credit, bills, payments, the cash book, returns and job costs; these boxes are not in that list, but its first line is "one rule for every money box in the dashboard". | high: his rule, and a wrong amount enters the profit or the site's delivery price unasked | none |
| MO-02 | «١١ طلب مدفوع، ١١ قطعة» ("11 paid orders, 11 pieces") counts order lines, not pieces; the rows below sum 100 and «الإحصائيات» says 107 | Computer, as Finance, Arabic and English; the API's totals; counted the test data's pieces; read `src/accounting.js:484` and `i18n-admin-accounts.js:36`. Saw: «١١ طلب مدفوع، ١١ قطعة»; the «حسب المنتج» table 57 + 40 + 2 + 1 = 100; the server's count is 11 order lines. The line under it has the same slip: «٥ طلبات، ٥ قطع» for 5 unpaid orders that hold 6 pieces. English: "11 paid orders · 11 items". «الإحصائيات»: «١٦ طلب», «١٠٧ قطعة». | confirmed with a correction | The count is of order lines and the Arabic word says pieces («قطعة»); the English "items" is not wrong. The 107 of «الإحصائيات» is not the same count gone wrong: it covers all 16 orders placed in the month, the 5 unpaid ones (6 pieces) and the gift (1) included: 100 + 6 + 1 = 107. So "must match «الإحصائيات»" first needs a choice of which orders the statistics count (their money is for the 11 paid orders, their counts for 16). | medium: a wrong number on the profit screen, but no money or step rides on it and the right pieces are in the table under it | none |
| MO-03 | «أصناف مخزون هالكة أو ناقصة: −٧١١» ("stock items spoiled or short: −711") makes the net profit larger (13,320 + 98 − 300 + 711 = 13,829); a count's surplus shows as profit, against W-79 | Computer, as Finance: every period of «الأرباح والطلبات»; the books' income statement for the month and the year; the books' lines on 3300 and 5400; the test data's count lots and moves; `src/accounting.js:518-520`; W-78 and W-79. Saw: December as reported, −711 and net 13,829 (the same 13,829 is on Finance's «اليوم»). The −711 is one waste (56), plus the shortages of the 4 Dec month count (1,814), less what that count found over (2,581). None of it is a first count, and the books show a gain on 5400 for December too (613). With «السنة دي» or «كل الوقت»: the line reads −107,194, net profit 97,865 on a gross profit of 25,953: the first count of 20 Oct (111 lots, 106,483) is in it. The books put that 106,483 on 3300 «أرباح محتجزة», outside the income statement, as he decided. | confirmed with a correction | The December picture does not show a breach of W-79: its −711 is a later count, which W-79 leaves in the month's result, and the books agree. What breaks W-79 is the first count, and it shows when the period holds its day: «السنة دي» reads a net profit of 97,865 where it would be a loss of 8,618 without it. On the live site it will show on the day of the real first count. The "before" picture must be the year (or the first count's month), not December. Apart from that, in every period: a line named "spoiled or short" under «خسائر ورسوم» ("losses and fees") can be negative, and then adds to the profit with nothing saying a count found more. W-79's text names the books; whether the daily profit view must follow it is for him or the main chat to say. | high: a loss shown as a profit, against his decision of 3 Dec | none (also in `verify/process-stock-money.md` part 3, item 1; no issue found) |
| MO-04 | The chip chosen last time stays on when «الموردين والمطابع والورش» is opened again; on a phone it sits out of sight (x = −398); 6 of 10 accounts with nothing saying it is filtered | Phone, as Finance, with taps: chose «متأخر» ("late"), left by the bar to «اليوم», came back by «المزيد»; opened an account and came back; reloaded the page. The same on a computer. Read `admin-finance.js:1010-1022`, `:3551-3556`, `:3777`. Saw: phone, after coming back: 6 rows of 10; the pressed chip «متأخر ٦» at x = −399 to −325; in view only «الكل ١٠», not pressed, and the start of the next chip; no "N of M" line and no «شيل الفلتر». After a reload: «الكل ١٠», 10 rows. Computer: the chip stays too, but all six chips are in view and «متأخر ٦» shows pressed. | confirmed with a correction | It lasts until the page is reloaded or the person signs out, not for ever. The "out of sight" part is the phone only. And on a phone five of the six chips are out of view even at first open, because the second chip, «موردين (خامات سادة ومستلزمات إنتاج وتغليف) ٤», is 329 px wide. | medium: it confuses and costs a search; nothing is lost and one tap on «الكل» ends it | none |
| BK-01 | Every payment to a printer or workshop is tagged «مورد» ("supplier") in «الخزنة والبنوك» | Computer, as Finance (the report used the phone atlas), Arabic and English: read the tag of each of the 75 rows; `admin-finance.js:2680`, `i18n-admin-finance.js:358`. Saw: 6 rows «دفعة لـ …», all tagged «مورد»: 3 to printers or workshops (مطبعة النخبة DTF, ورشة الأمل, مطبعة الهرم) and 3 to sellers. English: "Payment to …" with "Supplier". | confirmed | none | high: his wording rule of 30 Nov, on a list Finance reads every day; small to fix | none (also in `verify/process-stock-money.md` part 3, item 2) |
| BK-02 | After typing days and pieces, the «اعتمد الشهر» ("approve the month") question says 12,500 but 17,980 was booked | Computer, then phone, as Management. Typed in a «الأيام أو القطع» box and pressed «اعتمد الشهر» 0, 0.3, 0.6, 0.9, 1.2, 1.6 and 2.5 s after the last key, reading the question against the server's total each time; pressed «إلغاء» and asked again; approved once on a wrong question. Read `admin-books-payroll.js:93-106` and `:153-161`. Saw: pressed 44, 338 and 629 ms after the last key: the old total (12,500 while the server held 12,540, 12,580, 12,620). Pressed 933 ms or later: the right total, four times of four. After «إلغاء» on a wrong question, the table's total and the next question stayed wrong (still so 6 s later: question 12,780, server 62,780). Approved on a question that said 62,780: 87,500 was booked. Phone: 177 ms wrong, 1.6 s and 3.1 s right. | confirmed with a correction | The fault is real but needs speed: the question is wrong only when «اعتمد الشهر» is pressed within about 0.7 s of the last key. The page keeps typed boxes 0.7 s after typing stops and only then loads the new total; the button saves but does not load. A script is that fast; a person usually is not, so most approvals show the right total. Once it has happened and the person cancels, the table and the question keep the old total until the page next refreshes itself (every 15 s by the code). What is booked is always the true amount, and «افتح الشهر تاني» undoes the approval. | medium: a wrong amount in a money question, but rare at a person's pace and undone in one press | none |
| BK-03 | What the books wait for reaches nobody's «اليوم»: no cheque card for Finance (one cheque 5 days late), nothing for Management about box spends to review or monthly expenses to confirm, and «الموافقات» holds neither | Phone as Finance, computer as Management: read «اليوم», «الموافقات» and «مستني منك» ("waiting for you") on «خلاصة الفلوس»; the server's waiting list; `admin-today.js:348-351`. Saw: the books wait for three things in the test data: 2 box spends to review (785 EGP), a received cheque 5 days late (7,500), a cheque we paid that is due in 2 days (9,000). Finance's «اليوم» (10 cards) and Management's (18 cards) name none of them; «الموافقات» (the test data's 4 requests, my own test expense and the warehouse's decisions) holds none. On Finance's phone «مستني منك» starts 986 px down «خلاصة الفلوس». The home takes two cards from the books, «صندوقي» and «مرتبي», and nothing else. | confirmed | none. (No monthly expense is due in the test data: that part is from the code only.) | medium: nothing is wrong or lost today; it costs a daily look in a second place. The late cheque is the case that could cost money | none |
| BK-04 | «+ شيك جديد» ("new cheque"): 9 fields; «على حساب مين» is a list of 57 (suppliers, printers and workshops, then 47 numbered accounts); no customer; a received cheque defaults to the first supplier; «الاسم (من أو لمين)» asks who again | Phone as Finance with taps, and computer as Management: opened the form from each of the two tabs, counted the fields and the list, read the chosen entry, changed «النوع» inside the form. Read `admin-books-cheques.js:125-149` and the audit's own log. Saw: 9 fields; 57 entries = 4 «(مورد)» + 6 «(مطبعة/ورشة)» + 47 numbered accounts; no customer by name. Opened from «اللي استلمناها» ("received"): the chosen entry is «١٣٥٠ · لينا عند الغير». Opened from «اللي دفعناها» ("paid"): the first supplier. Changing «النوع» inside the form changes neither the chosen entry nor the lead text. On the phone the form is 890 px in a 742 px dialog. | confirmed with a correction | A received cheque does not default to the first supplier. It opens on «١٣٥٠ · لينا عند الغير» ("owed to us by others"), as the code says (`:138`) and as the audit's own log shows (`=a:1350`: the list's text was read as the choice). The first supplier is the default only for a cheque we pay, or when a form opened from the paid tab is switched to "received" inside it, which is BK-31. The rest stands: 9 fields, a list of 57 with account numbers, no customer to pick, the name typed apart from the account. | medium: a long form with an accountant's list, used now and then; no wrong account is chosen for the person | its "default" claim, once corrected, is BK-31 |

## 2. The real faults I confirmed (broken behaviour, not design)

From the eight findings, each with the shortest way to see it:

1. **MO-01 · A comma amount is saved with no question on the money boxes of «الحسابات».** «الحسابات» › «المصروفات», type
   `1,5` in «المبلغ», press the form's button: «١٫٥٠ ج.م.» is saved (Management) or sent to «الموافقات» (the team), with
   no «قصدك ١٫٥٠ ج.م.؟». The same in an order's «تكلفة الشحن الحقيقية» and in «أسعار التوصيل».
2. **MO-02 · «الأرباح والطلبات» calls order lines pieces.** The line «١١ طلب مدفوع، ١١ قطعة» sits above a table whose
   «المباع» column sums 100.
3. **MO-03 · The first stock count shows as profit on «الأرباح والطلبات».** «الحسابات», press «السنة دي»: «أصناف مخزون
   هالكة أو ناقصة: −١٠٧٬١٩٤ ج.م.» and a net profit of 97,865 on a gross profit of 25,953. The books' income statement for
   the same year carries no such amount. (W-79, 3 Dec: the first count is not the month's profit. The books follow it;
   this screen does not.)
4. **BK-01 · «الخزنة والبنوك» tags payments to printers and workshops «مورد».** The row «دفعة لـ مطبعة النخبة DTF
   (تجريبي)» of 1 Dec.
5. **BK-02 · In «المرتبات» the «اعتمد الشهر» question can name the old total.** Type a number in a «الأيام أو القطع» box
   and press «اعتمد الشهر» at once (within 0.7 s): the question names the total from before the typing.

Not faults but design: MO-04 (a state that is not shown; the code does what it was written to do), BK-03 and BK-04.

## 3. Seen on the way, outside the eight findings

For the chief of staff to route. Nothing was sent anywhere.

1. **New, and serious: in «المرتبات», typing one box wipes the other people's saved days, pieces, extras and
   deductions.** In one sitting I typed 10 days for the daily worker, 20 pieces for the piece worker and an extra of
   500 for a monthly one: total 15,580, all kept on the server. Then I looked at November in «الشهور اللي فاتت» and came
   back to December (the boxes still showed 500, 10 and 20), and typed 21 in the pieces box only. A second later the
   server held the 21 alone: the 10 days (2,500) and the extra (500) were gone, the total was 12,584, and their boxes
   were empty. The same after a page reload (typed 22: total 12,588). Nothing says so. If the month is then approved,
   that worker's pay for the month is booked as nothing.
   Cause: the page keeps only what was typed in this visit (emptied on a month change and on every page load:
   `admin-books-payroll.js:22`, `:167`, `:185`), sends that as the whole draft (`:98`), and the server replaces the
   month's draft with it (`src/acct-routes.js:1087-1097`). Not in `area-books.md`; no issue found. Severity high: a
   person comes back to a month's draft on another day by the nature of the job.
   Pictures: `shots/52-payroll-before-one-box.d1366.ar.png`, `shots/53-payroll-after-one-box.d1366.ar.png`; log `t7.log`.
2. **«الموافقات» shows the wrong type on an expense request.** Finance recorded an expense of type «كهربا ومية ونت»;
   the request reads «مصروف جديد: ١٫٥٠ ج.م.، أخرى، …» and «القسم: أخرى», while the expenses list says «كهربا ومية ونت».
   The server's list of names for requests (`src/app.js:8433-8437`) lacks six of the form's fourteen types («كهربا
   ومية ونت», «تغليف», «مصاريف بنك ودفع», «حكومة», «مواصلات», «ضيافة»): they read «أخرى». By the code «إيجار» reads
   «إيجار وفواتير» and «أجهزة ومكتب» reads «معدات» (not clicked). MO-10 touches one case of it.
3. **The books' forms answer `1,5` with «اكتب مبلغ أكبر من صفر» ("type an amount above zero").** Seen on «+ شيك جديد».
   So the same keys are asked about (payments, the cash book, bills, credit), refused with a message that names another
   mistake (the books), or saved unasked (MO-01), depending on the screen.
4. **MO-09's starting point did not reproduce.** «اتدفع من» in the expense form opened on «الخزنة (كاش)» for Finance
   (phone and computer) and for Management, not on «مش من الخزنة والبنوك» (`admin-accounts.js:770`: the cash place
   unless the person touched the box). «مش من الخزنة والبنوك» is the first entry of the list, not the chosen one.
   MO-09 is not one of my eight; it should be looked at again before it is used.
5. **«الإحصائيات» mixes two counts in one row.** «١٦ طلب» and «١٠٧ قطعة» include the 5 unpaid orders, beside sales and
   profit of the 11 paid ones; «متوسط الطلب» 1,701.82 is 18,720 ÷ 11. It bears on MO-02's proposal.

## 4. What I could not check, and why

- BK-03, monthly expenses: none is due in the test data and I did not add one. That «اليوم» and «الموافقات» never show
  it is from the code only.
- MO-01: the prices and costs table and the coupon boxes were not clicked; they use the same reader in the code.
- BK-02: measured on a local server. On the live site the wrong window is 0.7 s plus the time of one save and one
  load, which I could not measure. After «إلغاء» I waited 6 s, not the 15 s after which the code says the page corrects
  itself.
- MO-03: nothing written says whether the daily profit view was meant to follow W-79. The live site has had no real
  first count yet, so nothing shows there today (not looked at, by rule).
- Section 3, item 1: two Management people typing in the same month at the same time were not tried; by the code each
  would wipe the other.
- Widths and languages not covered: MO-04 and BK-04 in Arabic only; BK-01 on a computer only (the report covers the
  phone); BK-03 at one width for each role.
- The reports' own pictures were not opened: I compared texts and numbers from my own runs.

## 5. Where the evidence is

All in `/tmp/claude-0/s/648517087483/scratchpad/admin/x4/` (the scratchpad can be cleared; copy what the proposal needs).

| What | Script and log | Pictures I looked at (`shots/`) |
|---|---|---|
| MO-01 (Finance), MO-02, BK-01, the cash book's question | `t1.js`, `t1.log` | `03-expense-after-submit.d1366.ar.png`, `05-cash-comma-question.d1366.ar.png`, `04-cash-payment-rows.d1366.ar.png` |
| MO-03 by period, the books' income statement, «الإحصائيات» | `t2.js`, `t2.log`; `t6.js`; `db1.js`, `db2.js`, `api1.js`, `api2.js` (the data and the server's figures) | `41-profit-block-year.d1366.ar.png` (it reads 97,863.50: my own test expense of 1.50 is in it) |
| MO-04 both widths, BK-03 (Finance), BK-04 | `t3.js`, `t3.log` | `13-parties-opened-again.m360.ar.png`, `15-cheque-new-received.m360.ar.png` |
| BK-03 (Management), MO-01 (Management), BK-02 against the clock | `t4.js`, `t4.log`; `api3.js` | `23-payroll-question-delay0.d1366.ar.png` |
| MO-01 on two more boxes, MO-02 in English, the cheque form's answer to `1,5`, BK-02 on a phone, the expense form's default place | `t5.js`, `t5.log` | none |
| Section 3, item 1 | `t7.js`, `t7.log` | `52-payroll-before-one-box.d1366.ar.png`, `53-payroll-after-one-box.d1366.ar.png` |

My server is stopped and no browser of mine is left open. Nothing was written outside this record and that folder.
