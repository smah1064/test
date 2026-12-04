# Check of the stock and money process maps, before they are drawn for the owner

Task `2026-12-04-admin-panel`. Design QA reviewer, for the chief of staff, 4 Dec 2026 (Cairo).
The maps checked: `docs/uiux/work/2026-12-04-admin-panel/study/process-stock.md` (404 lines) and
`study/process-money.md` (400 lines), both written against commit `13c7d58`. They become pages 5 and 6 of the
picture the owner confirms. The maps are not edited; their corrections are in sections 1G and 2G.

**How to read the sources.** "Today's code" is `src/` and `public/` at `13c7d58` (nothing under them changed up to
`8e59a4c`, the branch's head when this was written). `roles` is `src/roles.js`, `app` is `src/app.js`; other files
by their path. "Digest" is `study/decisions-digest.md`. L1 and L2 are the logs of my two walks on a local copy,
`/tmp/claude-0/s/648517087483/scratchpad/admin/process-check2/check.log` and `check2.log`; L3 is `q-results.txt`
beside them (three small route checks). The scripts (`check.js`, `check2.js`, `q.js`, `q2.js`, `q3.js`) and nine
pictures sit in the same folder. Icons in front of labels are left out of the quotes. Makers are written "printer or
workshop" («المطبعة / الورشة»), never "supplier".

**How it was tested.**
- Code: each claim read again in today's code.
- His decisions: `CLAUDE.md`, the digest, `docs/no-inhouse/plan.md` (N-1 to N-8), `docs/warehouse/decisions.md`,
  `docs/accounting/decisions.md`, the 4 Dec answers (`../2026-12-04-owner-questions/owner-decisions.md`), and issue
  #202 with its comments (read only).
- The running dashboard: a copy of the golden data on my own port (4446), 4 Dec 2026, 13:00 to 13:20 Cairo, stopped
  afterwards. Arabic, 360 px wide, signed in as Management, Finance (سارة), Operations (أحمد) and the storekeeper
  (حسن). The set-up went through the server's routes as the role the map names; the buttons under test were pressed
  on the screens: Management's «وافق» ("approve") on a first count, an expense and a refund; the storekeeper's «سلّم»
  ("hand over") on a waiting slip; Finance's «عدّل البيانات» ("edit details") on a printer's account. One job
  (POD-1013) was sent by Operations with its slip, handed over by the storekeeper and returned with one spoiled
  blank. No email or WhatsApp could leave: the copy has no keys, and outside requests were blocked in the browser.

**Counts.** 107 statements tested: 89 hold, 12 are wrong, 6 are unclear or incomplete.
- Stock, 54: all 15 lines of the short flow, 20 detailed steps, 10 exceptions, 8 hand-offs and the roles' line on
  the storekeeper. 44 hold, 7 wrong, 3 unclear.
- Money, 53: the 2 roles' rows, all 12 lines of the short flow, 21 detailed steps, 9 exceptions, 8 hand-offs and the
  opening line of the questions. 45 hold, 5 wrong, 3 unclear.

**The owner's rules, read against every step of both maps.** Blanks, production supplies and packaging are kept as
three kinds (stock items, bill lines, expense types). A ready-made piece exists only as a returned item and only
Management decides on it. Production supplies handed to a printer or workshop count as spent that day. A printer's
or workshop's mistake is charged to it. Nothing can be handed over without a customer's order (S19). Sellers are
suppliers, makers are printers and workshops, in both maps. No step depends on cash on delivery. Operations sees no
amount on any of nine screens. No step of either map breaks a rule. Two places where the built dashboard goes
against a decision of his are in Part 3 (points 1 and 2).

---

# Part 1. Stock (`study/process-stock.md`)

## 1A. Verdict, and what was tested

**Verdict: reliable after corrections.** The steps, the things that move and the owner's rules are right. Three
things would be drawn wrong as the map stands:
1. **How our blanks leave with a job** (flow lines 8 and 9). The map draws "the blanks go with the send" as the rule
   and "the slip waits" as the exception. It is the other way round: Operations has no hand-over permission as the
   roles start, and the storekeeper cannot send a job.
2. **Who does three steps** (S14, S17, S20): the storekeeper, not Finance, ties early goods to a bill; the
   storekeeper never sends a job; Finance cannot give out production supplies.
3. **The first count** (flow line 3): as the ticks start, the storekeeper's first count waits for Management.

### 1A.1 The 15-line flow (the map's section 7)

| # | The map says | Result | The right statement | Source |
|---|---|---|---|---|
| 1 | Finance adds a supplier and each stock item, saying its kind | holds | Finance or Management. The storekeeper cannot add an item as his ticks start (refused). The kind is one of three; a ready-made piece is refused by hand. | L1 A1, A2; `roles:301`, `:336` |
| 2 | For each blank, Finance says who brings it | holds (read) | Finance or Management. Three ways: «بنخزّنه» ("we keep it"), «بيتشترى مع الطلب» ("bought with the order"), «المطبعة/الورشة بتوفّره» ("the printer or workshop brings it"). | `roles:338`; N-2 |
| 3 | The storekeeper counts everything once; from then on the warehouse runs that item | unclear | Incomplete. As his ticks start, his first count waits for Management's «وافق» in «الموافقات» ("Approvals"); until then the item is not open. Seen: the card «الجرد الأول (رصيد البداية) … اتجرد ٣٢ (السيستم كان فيه ٠)», «وافق» pressed, the item opened. | L1 A3, K1, M1 |
| 4 | Paid orders hold the blanks they need; short or low shows on the to-buy list | holds | Seen: the slip says «٣ منهم محجوزين ليه» ("3 of them are held for it"); «قائمة الشراء» ("to-buy list") had 34 lines. | L1 O1, F1 |
| 5 | Someone sends the list by WhatsApp; the dashboard does not record the order | holds | «ابعت القايمة واتساب» and «اطبع» show to Finance and to the storekeeper alike. Nobody is named: question 1. | L1 F1, K2; W-13 |
| 6 | Finance enters the bill; the storekeeper counts without seeing the bill's numbers | holds | Seen: the form says «عِد اللي قدامك، مش اللي في الفاتورة. أرقام الفاتورة مش بتظهر هنا.» Finance cannot receive: «استلام البضاعة لأمين المخزن، أو للي الإدارة تعلّم له على «يستلم بضاعة».» | L1 C1, C2, F1, K2 |
| 7 | Any difference shows to Finance, who settles it with the supplier | holds | Seen: Finance's card «ناقص ٢ · ٢ لسه عند المورد» with «كلّم المورد على الناقص» and «عدّل الفاتورة». | L1 F1 |
| 8 | When Operations sends a job, our blanks go with it on one slip | wrong | The slip is made with the send, but nothing leaves the shelf: it waits for the storekeeper. Seen: Operations' panel says «ابعت إيصال الخامة السادة مع الإرسال، وأمين المخزن يسلّمه» · «بيسلّم: حسن»; the send made slip WS-0001, waiting. | L1 O1; L2 S2 |
| 9 | If the sender has no hand-over permission, the slip waits for «سلّم» | holds | True, but it is the rule, not the exception: Operations has no hand-over tick, and the storekeeper cannot send. Blanks go at once only when Management sends, or an Operations person Management ticked as cover. Seen: «سلّم» pressed, the slip went out, «سلّم: حسن (اتطلب مع الإرسال من أحمد)». | L2 K3; `roles:77`, `:60-65` |
| 10 | Production supplies go to a named printer or workshop and count as used that day; what comes back returns | holds | By run: one metre of film given out by the storekeeper is in the month's figures the same day, as 40 EGP of production supplies used. Who: the storekeeper or Management only (S20). | L1 B; L3 |
| 11 | When the work comes back, the storekeeper counts it: good, unused, spoiled, missing | holds | Seen: the form «استلام من مطبعة أو ورشة»; return WR-0001 with 2 good, 1 spoiled. Nothing tells him it came back (H5). | L2 K3, S4 |
| 12 | Spoiled or missing pieces are charged at once; only you can make one our loss | holds | Seen: Management's card «مش مستني قرار: اتسجل على المطبعة/الورشة، والإدارة تقدر تغيّره … ٩٥ ج.م. اتخصمت من اللي علينا». The change is refused to Finance, Operations and the storekeeper. | L2 M3; L1 B |
| 13 | A job done with no slip is flagged for the storekeeper | holds (read) | Not run again (the map's own walk ran it). The routes need the hand-over tick. | `roles:369-373`; W-96 |
| 14 | Counts and damage with us go to you when the ticks say so; packaging goes to our packing | holds | Seen: the storekeeper's waste report waits; Management's «المخزن: مستني قرارك» with «اعتمد الهالك» / «ارفض». Two unrelated things in one line: split them. | L1 E, K4, M2 |
| 15 | A printed piece a customer returns waits for you | holds (read) | The decision is refused to the three other roles. | L1 B; `roles:377-378` |

### 1A.2 The roles' line and 20 detailed steps (the map's sections 0 and 1)

| # | Result | The right statement, or what was seen | Source |
|---|---|---|---|
| §0 (and B4) | wrong | The map says the storekeeper opens «اليوم» and «المخزن» only, and that his phone bar lists «الإنتاج». His bar reads «اليوم», «المخزن», «المزيد» ("Today", "Warehouse", "More"): the bar drops what a role cannot open. He also has «طلباتي للموافقة» ("My requests"). | picture `k3-keeper-home.jpg`; L2 line 12; `public/js/admin.js:474`; L1 K1 |
| S1 | holds | The kind reads «مورد (خامات سادة ومستلزمات إنتاج وتغليف)» on the screen; the map's quote is cut. | L1 A1, F2 |
| S2 | holds | Finance added three items of three kinds; the storekeeper was refused. | L1 A2 |
| S4 | holds (read) | Recipes only on the older «المخزون»; the link «شاشة المخزون القديمة (الوصفات)» shows only to who may open that screen. | `public/js/admin-warehouse.js:632` |
| S7 | holds (read) | 13 ticks, Management only. | `roles:41-58`, `:339-341` |
| S8 | unclear | Incomplete. Besides his «اليوم» line, «طلباتي للموافقة» lists the count with «اسحب الطلب» ("withdraw"). His «المخزن» home does not say it waits: it still reads «٣ أصناف لسه متجردش أول مرة · اجردهم». | L1 K1 |
| S9 | holds | Seen: Finance's «اليوم» folds «خامات سادة قربت تخلص · مستلزمات إنتاج قربت تخلص» under «كل ده تمام دلوقتي» ("all fine now") while «المخزن» shows «٣٤ قرب يخلص»; the storekeeper's «اليوم» has no stock card. | L1 F1, K1; L2 F3 |
| S10 | holds | As flow line 5. | L1 F1, K2 |
| S11 | holds | A 900 EGP bill by Finance saved at once; over the limit it waits (read). | L1 C1; `app:8592-8604` |
| S12 | holds | Receipts against the bill and with no bill (the early tick) both saved. «مستني منك» is in the books, which are not started in the test data: there Finance learns from «المخزن» only. | L1 C2, C3, F1; L2 S1 |
| S14 | wrong (who, in part) | «طابق على فاتورة» ("match to a bill") is the storekeeper's or Management's: Finance is refused, and the button is on the storekeeper's card, not on Finance's. Finance has «سجّل الفاتورة» (it ties the note by itself on saving) and the choice on a shortage. Cutting the bill is a supplier return: over the limit it waits for Management. | L1 B, F1, K2; `roles:366`; `public/js/admin-warehouse-in.js:499-511` |
| S15 | holds | Seen: «مستني الخامة السادة · على الرف ٠، في قائمة الشراء». | L1 F1 |
| S16 | wrong (a reference) | "(section 5, B5)" should be D4. And the main line leaves out what the screens show: the home asks «٣ قطعة مدفوعة مستنية صرف للإنتاج · اصرف» for made T-shirt jobs, one already at a printer («بيتطبع دلوقتي»). | L1 K2, F1 |
| S17 | wrong (who) | The storekeeper cannot send a job: the send and the production list are refused to him. Who hands over at the send: Management, or an Operations person ticked as cover. | L1 B |
| S18 | holds | Seen with a real click. The screen says it itself: «التسليم بيتعمل من «إرسال للمطبعة/الورشة» في الإنتاج، وإيصاله بيظهر هنا.» | L2 K3 |
| S19 | holds (read) | A hand-over is always for an open order's item. | `src/warehouse-routes.js:1430-1452` |
| S20 | wrong (who) | Finance has no tick for it and is refused. The storekeeper (tick on at the start) or Management. | L1 B, F1; `roles:73-74`, `:373` |
| S21 | holds | WR-0001, charged by default. | L2 S4 |
| S22 | holds | Refused to the three other roles; the card seen. | L1 B; L2 M3 |
| S25 | holds | The storekeeper's waste waits; Management's card seen. | L1 E, K4, M2 |
| S27 | holds (read) | Management only. | `roles:377`; L1 B |

### 1A.3 Ten exceptions (the map's section 3)

| # | Result | The right statement, or what was seen | Source |
|---|---|---|---|
| X1 less than the bill | holds | Add: cutting the bill is a supplier return, which waits for Management over the limit. | L1 F1; `app:11192-11206` |
| X2 more, or before the bill | holds | Who ties the note to a bill already entered: the storekeeper. | L1 C3, K2 |
| X3 supplier late or never | holds | A fact, not a cycle: no order was recorded, so nothing can be late. | W-13 |
| X4 bill over the limit | holds (read) | | `app:8592-8604` |
| X5 no blank for a paid order | holds | | L1 F1 |
| X6 short at the send | holds | The slip can carry only what is on the shelf: a send that asks for more is refused, «الرف عندنا عليه ٠ بس … استلم اللي وصل الأول (إذن استلام)، أو اجرده.» | L1 D |
| X9 printer or workshop spoils or loses | holds | | L2 S4, M3 |
| X11 printer or workshop late | unclear | Management and Operations do see the late job on «اليوم»: «متأخرة عند المطابع والورش». What nobody else is told is that our blanks are still out; the storekeeper's slip says «ميعادها النهارده» on its day. | L1 M2; L2 K3 |
| X17 count difference | holds | The storekeeper's waited. | L1 A3 |
| X18 damage with us | holds | | L1 E, M2 |

### 1A.4 Eight hand-offs (the map's section 4)

| # | Result | The right statement, or what was seen | Source |
|---|---|---|---|
| H1 | holds | Seen: «١ فاتورة بضاعتها لسه متاستلمتش · الحسابات سجّلت الفاتورة: عِدّ اللي وصل · استلم وعِدّ». | L1 K1 |
| H2 | holds | No message: Finance must open «المخزن». | L1 F1 |
| H3 | holds | | L1 F1, K2 |
| H4 | holds | | L2 K3 |
| H5 | holds (read) | The home's list has no "came back" row. | `src/warehouse-routes.js:404-477` |
| H6 | holds | | L2 M3 |
| H8 | wrong | The storekeeper sees his waiting report in three places: the home row «١ مستني الإدارة» ("1 waiting for Management"), «اليوم» under «آخر تعديلاتك», and «طلباتي للموافقة» (the first count). | L1 K1, K4; L2 K5 |
| H11 | holds (first half) | The supplies are in the month's figures the same day. What the printer still holds of them was not checked. | L3 |

**Not checked:** S23 (no slip) was not run again; S26 to S29 (returns, kept pieces, gifts) by permissions only; S31
(several places: the copy has one); English; 1366 px; the printed slip; the QR camera.

## 1B. The flow as it should be drawn

Twelve lines. Lines 8 and 9 are one hand-off drawn as two steps on purpose: it is where work can stop.

| # | Who | Does what | Dashboard screen today | What it leads to |
|---|---|---|---|---|
| 1 | Finance (or Management) | Adds each supplier, and each stock item with its kind: blank, production supply or packaging. For a blank, says who brings it: we keep it, we buy it per order, or the printer or workshop brings it. | «الموردين والمطابع والورش» ("Suppliers, printers & workshops") → «مورد جديد»; «المخزن» ("Warehouse") → «الأصناف» → «صنف جديد» | The item waits for its first count. It cannot be received or handed over before. |
| 2 | Storekeeper, then Management | The storekeeper counts every size and colour once. As his permissions start, Management approves that first count. | «المخزن» → «جرد» → «أول جرد كامل»; Management: «الموافقات» ("Approvals") → «وافق» | The warehouse runs the item from then on. |
| 3 | Nobody (the dashboard) | Paid orders hold the blanks they need. What is short or running low goes on the to-buy list. | «المخزن» → «قائمة الشراء»; the job in «الإنتاج» ("Production") says «مستني الخامة السادة» | An order is never stopped for a missing blank. |
| 4 | Not decided who (question 1) | Sends the list to the supplier by WhatsApp, or prints it. The order itself is made outside the dashboard and nothing records it. | «المخزن» → «قائمة الشراء» → «ابعت القايمة واتساب» / «اطبع» | The line stays on the list until the goods are counted in. |
| 5 | Finance | Enters the supplier's bill. Over Management's limit it waits for Management. | «الموردين والمطابع والورش» → «فاتورة شراء» | The storekeeper's list shows «فاتورة بضاعتها لسه متاستلمتش» with «استلم وعِدّ». |
| 6 | Storekeeper | Counts what arrived, without seeing the bill's numbers or any price. He may also receive goods that came before their bill. | «المخزن» → «استلام» → «إذن استلام» | The pieces are on the shelf. A difference shows to Finance. |
| 7 | Finance | Settles a difference with the supplier: the supplier sends the rest, or the bill is cut to what came. Enters the bill of goods that came without one (the storekeeper can also tie them to a bill already entered). | «المخزن» → «استلام» → «مطابقة الفاتورة على الاستلام» | The difference leaves Finance's list. |
| 8 | Operations | Sends a paid job to a printer or workshop. The send makes the slip for our blanks; nothing leaves the shelf yet. | «الإنتاج» → the job → «إرسال للمطبعة/الورشة» → «الخامة السادة اللي رايحة معاها» | The storekeeper's list shows «إيصال اتعمل مع الإرسال، مستني يتسلّم». |
| 9 | Storekeeper | Hands the blanks over and presses «سلّم». Only then do they count as being at the printer or workshop. (When Management sends, or an Operations person Management chose as cover, they go at once.) | «المخزن» → «الرئيسية» → «مطلوب النهارده», or «المطابع والورش» → «إيصالات مستنية تتسلّم» → «سلّم» | The slip is out with its day back, printed or sent by WhatsApp. |
| 10 | Storekeeper | Gives production supplies to a named printer or workshop: they count as used that day, and what comes back returns to stock. Gives packaging to our packing table. | «المخزن» → «صرف» → «صرف مستلزمات إنتاج وتغليف» | The cost is on that printer's or workshop's work the same day. |
| 11 | Storekeeper, then Management | When the work is back, counts our blanks: good, unused, spoiled, missing. A spoiled or missing one is charged to the printer or workshop at once; Management alone can make it our loss. (Operations checks the print itself: page 4.) | «المخزن» → «المطابع والورش» → the slip → «استلام من مطبعة أو ورشة»; Management: «الموافقات» | Good pieces are used for the order; unused ones are back on the shelf; the charge comes off what we owe. |
| 12 | Storekeeper, then Management | Counts (month end and weekly), damage with us, and a customer's return. The storekeeper's count differences and waste wait for Management. A returned made piece always waits for Management: keep it (for a matching paid order or a gift) or waste it. | «المخزن» → «جرد»; «استلام» → «مرتجع من عميل»; Management: «الموافقات», and «اليوم» → «مرتجعات مستنية قرارك» | The numbers change only after Management decides. |

## 1C. When something goes wrong

1. **The supplier sends less than the bill.** Counted as it is. Finance chooses: the supplier sends the rest (the
   bill waits), or the bill is cut to what came (over the limit, Management approves the cut).
2. **Goods come before their bill, or more than the bill.** The storekeeper receives them at the supplier's listed
   price. Finance enters the bill later, or the storekeeper ties them to a bill already entered.
3. **The supplier is late or never comes.** The dashboard knows nothing: no order was recorded, so nobody is
   reminded. The line stays on the to-buy list.
4. **No blank for a paid order.** Never a stop: the job says «مستني الخامة السادة» and the line is on the to-buy
   list. But blanks that are not on the shelf cannot go on a slip: the goods must be received or counted first.
5. **The slip waits and nobody presses «سلّم».** The job is at the printer or workshop; on the dashboard its
   blanks are still on our shelf. Only the storekeeper's list says so. If the job ends or the order is cancelled
   first, the slip can only be cancelled (the map's X7; read by the map, not run here).
6. **The printer or workshop spoils or loses a blank.** Charged to it when the storekeeper counts the return;
   Management alone can make it our loss. The job is made again free.
7. **The printer or workshop is late.** Management and Operations see the late job on «اليوم». The storekeeper's
   slip shows its day. Nobody is told that our blanks are still out.
8. **The order is cancelled while its blanks are at the printer or workshop.** The pieces become free there; the
   next job at the same place uses them first; «اطلب رجوعهم» asks for them back. (Read, not run.)

**Cycles his rule asks for ("less, more, late, missing, cancelled") that the map does not have:**
- **A note saved wrong.** Only a hand-over, a transfer and a count can be cancelled (`roles:354`, `:388`, `:402`).
  A receipt, an issue, a supplies or packaging note, a printer's return and a customer's return have no cancel and
  no edit. The map does not say what the storekeeper does then.
- **A supplier's bill cancelled after part of it was counted.** Neither map traces what happens to the pieces.
- **The supplier is late** exists only as "nothing happens" (X3). That is today's fact, by his decision that
  ordering is outside the system; it should be drawn as a gap, not as a cycle.

## 1D. Hand-offs

A person who is only a storekeeper gets no cards on «اليوم»: his list is «المخزن» → «مطلوب النهارده». Nothing in
this map sends a message; every hand-off is a row on a screen.

| # | From → to | How the next person learns | Where work can fall between two people today |
|---|---|---|---|
| 1 | Finance (bill) → storekeeper | His list: «فاتورة بضاعتها لسه متاستلمتش» with «استلم وعِدّ». | Goods before the bill need his early tick (on as the ticks start). |
| 2 | Storekeeper (count) → Finance | A card on «المخزن» → «استلام», and a row on Finance's «المخزن» home: «إذن استلام مستني فاتورته». In the books' «مستني منك» only once the books are started. | Finance must open «المخزن»; a difference sits until she does. |
| 3 | The to-buy list → whoever orders | Nothing. Nobody is named, and nothing records an order. | Ordered twice, or never. |
| 4 | Operations (send) → storekeeper | His list: «إيصال اتعمل مع الإرسال، مستني يتسلّم» with «سلّم»; the panel told Operations «بيسلّم: حسن». | The job is at the printer or workshop while its blanks are still on our shelf. No reminder beyond the row. |
| 5 | The work comes back → storekeeper | Nothing. Operations marks the job back in «الإنتاج»; the storekeeper's slip only shows its day. | The blanks stay "out" until he counts; a spoiled one is charged only then. |
| 6 | Storekeeper (a gap) → Management, Finance | Charged at once; a card in «الموافقات» that does not wait. Finance is not told: the account's statement shows a line «مرتجع / خصم». | A wrong charge is undone only if Management looks. |
| 7 | Storekeeper (first count, a difference, waste) → Management | Cards in «الموافقات». The storekeeper sees «مستني الإدارة» on his list, on «اليوم» and in «طلباتي للموافقة». | While a first count waits, his list still says the items were never counted. |
| 8 | Storekeeper (a returned made piece) → Management → Operations | «مرتجعات مستنية قرارك»; then a line on a matching paid order. (Read.) | The piece sits undecided; Operations may still send the job out. |
| 9 | One blank, two ways out | The storekeeper's list asks «اصرف» ("issue") for paid made jobs, while the send makes a slip for the same blanks. | A piece issued the old way can no longer go on a slip. |

## 1E. Questions for the owner

### Kept: two

1. **Is it Finance who orders blanks, production supplies and packaging from the supplier?** (The storekeeper only
   says what is short.) **Recommendation: yes.** Finance already enters the bill, sees the prices and pays; the
   storekeeper sees no prices. Why it is needed: line 4 of the flow has no person, and both of them can send the
   list today. Not answered: his answer 13 on #202 (2 Dec) says "Reordering: a warning only"; who orders is not said
   in `CLAUDE.md`, the digest, the plan or the 4 Dec answers.
2. **When a parcel comes back from a printer or workshop, does the storekeeper count our blanks before the pieces go
   to Operations for the check?** **Recommendation: yes.** His count is what charges a spoiled or missing blank to
   the printer or workshop. Why it is needed: two people act on the same parcel on two screens and neither is told
   of the other. Not answered: N-1 says "back to us, then we check, pack and ship"; answer 10 on #202 says "counted
   back"; who takes the parcel first is not said. Page 4 (the order map's check, flow line 10) draws "Operations,
   then the storekeeper": ask once, and draw both pages the same way.

### Dropped: one

- **The map's question 4, recipes in «المخزن».** Already answered: "Finance's «الخامات والمخزون» moves into
  «المخزن»" (2 Dec 2026, #202 answer 19, W-19; digest, SH). It is his decision, not finished: proposal S4.

### Moved to the study: three

The map's questions 1, 2 and 3 change the dashboard; they are proposals S1, S2 and S3.

## 1F. Proposals for the study

| # | Proposal | The map's evidence | His approvals |
|---|---|---|---|
| S1 | Mark a to-buy line as ordered: from whom, when, by whom. | S10, H3, X3: nothing records an order; the buttons are open to Finance and the storekeeper alike (seen). | **Changes what he approved** (W-13, #202 answer 13, 2 Dec 2026: ordering is outside the system; the list is to send or print). |
| S2 | Tell the storekeeper when a job with a slip comes back. | H5, B5: his list has no such row; a gap is charged only when he counts. | None found. Depends on question 2. |
| S3 | One low-stock rule for «اليوم» and «المخزن», opening the to-buy list, shown to the storekeeper too. | S9, B1. Seen: «اليوم» says all fine while «المخزن» shows 34 lines running low; the cards open the older «المخزون». | **Touches what he approved** (the running-low cards on «اليوم», #202 C17, 3 Dec): the cards stay, how they count and where they open would change. |
| S4 | Finish his decision: recipes inside «المخزن». | S4, B2: recipes only on the older «المخزون». | His decision (W-19). Not a change. |
| S5 | One way out for a made job's blank: the list's «اصرف» and the «صرف» cards still offer the old issue. | D4 (decided in the plan, not built); seen on the storekeeper's and Finance's screens. | His plan (no printing in house, 3 Dec). Not a change. |
| S6 | Say on the storekeeper's list that his first count is waiting. | From this check (L1 K1). | None found. |
| S7 | A way to put right a receipt or an issue saved wrong. | From this check (section 1C). | None found. |
| S8 | Two screens are both named «المطابع والورش»: the menu's, and the part of «المخزن». | From this check. | **Touches what he approved**: "Keep the ui/ux wording" (#261 C1, 4 Dec). |

## 1G. Corrections for the map's author (the UX designer)

Severity is for the picture the owner will confirm.

| # | Where in the map | What to change | Severity |
|---|---|---|---|
| 1 | Section 7, lines 8 and 9; S17, S18 | Swap rule and exception: Operations sends, the slip waits, the storekeeper presses «سلّم». At once only for Management or an Operations person ticked as cover. | high |
| 2 | S17 "who" | Remove the storekeeper: he cannot send a job. | high |
| 3 | S20 "who" | Remove Finance: she is refused. | high |
| 4 | S14 "who" | «طابق على فاتورة» is the storekeeper's or Management's; Finance has «سجّل الفاتورة» and the choice on a shortage. Add that cutting the bill waits for Management over the limit. | medium |
| 5 | Section 7, line 3; S8 | Add Management's approval of the storekeeper's first count. Add what he sees («طلباتي للموافقة», «اسحب الطلب») and that his list does not say it waits. | medium |
| 6 | Section 0, last paragraph; B4 | The storekeeper's bar is «اليوم», «المخزن», «المزيد». He also opens «طلباتي للموافقة». Delete B4. | medium |
| 7 | H8 | Replace "sees only the row leave his home" with the three places in 1A.4. | medium |
| 8 | Section 3 | Add the two missing cycles of section 1C. Reword X11 as in 1A.3. | medium |
| 9 | Section 6 | Two questions as in 1E; question 4 dropped with his answer; questions 1 to 3 become proposals. | medium |
| 10 | S16 | "(section 5, B5)" → D4. Say in the main line that the list still asks «اصرف» for made jobs. | low |
| 11 | S1 | Quote the kind as on the screen: «مورد (خامات سادة ومستلزمات إنتاج وتغليف)». | low |
| 12 | S12 "Told" | «مستني منك» shows only once the books are started (not in the test data). | low |
| 13 | Section 7, line 14 | Two things in one line: counts and damage; packaging. Packaging belongs with line 10. | low |
| 14 | Section 8 | "No browser" is no longer true: the screens of this check are in L1 and L2. | low |

---

# Part 2. Money (`study/process-money.md`)

## 2A. Verdict, and what was tested

**Verdict: reliable after corrections.** Who may do what, what saves at once and what waits, and what Operations
never sees are right; the central rule of flow line 4 held on every record I saved. What must change before it is
drawn:
1. **The questions.** One of the five is already answered by him (refunds wait, 28 Nov), two more change what he
   approved, and the business fact under question 1 is asked the wrong way round.
2. **Three facts:** a printer's or workshop's days of credit can be typed today (X17); «الخزنة والبنوك» does not ask
   before a place goes below zero (M14, X11); a charged gap reads «مرتجع / خصم» on the statement (M25).
3. **Two lines of the short flow:** "once a month" (line 6) is nobody's rule; "partners are Management's alone"
   (line 11) is not true in the cash book.

### 2A.1 The roles' table

| # | The map says | Result | What was seen | Source |
|---|---|---|---|---|
| R1 | Finance: bills, payments, returns, cash moves up to the limit at once; every expense and refund, anything over the limit or more than 45 days back, waits | holds | By run. Saved at once: a 900 bill, payments of 100 and 70, a return of 50, a transfer of 100, a deposit of 200. Waited: an expense of 50, a refund of 50, a payment of 6,000, a withdrawal of 6,000, the first count of a place, a payment of 10 dated 50 days back. | L1 C1; L2 P; L3 |
| R2 | Operations never sees an amount | holds | No amount on nine screens: «اليوم», «الإنتاج», the send panel, «عند المطابع والورش», «المطابع والورش», «كل الطلبات», «الإحصائيات», «المخزن», «المخزون». The money routes, a printer's price list, a refund and a cash move are refused. | L1 O1, B; L3 |

### 2A.2 The 12-line flow (the map's section 7)

| # | The map says | Result | The right statement | Source |
|---|---|---|---|---|
| 1 | Management sets the transfer details, delivery prices, selling prices and the limit | holds | Finance proposes delivery prices and costs, which wait; selling prices are refused to Finance. | `roles:175`, `:285-291`, `:428`; `src/acct-routes.js:362` |
| 2 | The customer transfers; Finance checks and records; it lands in Vodafone Cash or InstaPay | holds | More than 5% over waits for Management (seen in «طلباتي للموافقة»). | L1 F1; L2 F3; `src/finance.js:264-279` |
| 3 | Only paid orders count as sales and profit | holds | Seen in the month's totals: 6 paid orders in sales, 5 unpaid on their own line. (The profit line is also moved by a first stock count: Part 3.) | L3; D-74 |
| 4 | Up to the limit Finance's records count at once, except expenses and refunds | holds | By run, as R1. | L2 P |
| 5 | A job sent is on the account at its price-list price that day | holds | Seen: «لما تبعتلها شغل، تكلفته بتتسجل على حسابها من القايمة دي لوحدها، وتقدر تعدلها لما الشغل يرجع.» | L1 F2; N-7 |
| 6 | Once a month their invoice is matched to those jobs | unclear | "Once a month" is nobody's rule: «سجّل فاتورتهم» takes any period, and no word of his says how often they invoice. Draw "when their invoice comes". Question 1. | D-72; `docs/no-inhouse/plan.md:36` |
| 7 | If the printer or workshop spoils our blanks, they pay by default | holds | By run: 95 EGP came off what we owe the workshop. | L2 S4, M3; L3 |
| 8 | Finance pays from the right place; the oldest bill first | holds | By run. Nothing stops paying from a place with no money in it. | L2 P, F3 |
| 9 | A refund: sent back outside, then recorded; the customer gets an email | holds | Incomplete: Finance's record waits for Management; on «وافق» it is saved and leaves its place. Only on a paid order. Seen with a real click. | L2 P, M4, F3; L3 |
| 10 | Cheques and receipts by Finance; petty cash by Management | holds (read) | The books are not started in the test data: not run. | `src/acct-routes.js:1444-1483` |
| 11 | Salaries, partners and machines are Management's alone | unclear | The page «الشركاء والأصول» is. But Finance can record a partner's money in «الخزنة والبنوك» → «إيداع / سحب», and it saves at once (seen: 100 EGP). The map says so itself in M27 and B4. Question 2. | L3; `src/finance.js:378-387` |
| 12 | Management checks, sends Excel, locks the month. Operations never sees an amount | holds | The lock by reading; Operations as R2. | `src/acct-routes.js:44`, `:226-228` |

### 2A.3 Twenty-one detailed steps (the map's section 1)

| # | Result | The right statement, or what was seen | Source |
|---|---|---|---|
| M1 | holds (read) | | `roles:175` |
| M2 | holds (read) | | `roles:291`; digest, MD |
| M3 | holds | 121 products without costs, seen. | L1 F1; `app:8590-8833` |
| M4 | holds | Finance opens a printer's price list; Operations and the storekeeper are refused. | L1 F2, B |
| M5 | wrong (a quote) | Line 200 of the books' words reads «أي مصروف لوحده فوق» ("any single expense above"), not «حد الموافقة قبل الدفع». The rest holds. | `public/js/i18n-admin-books.js:200` |
| M7 | holds | By run: Finance's first count of «البنك» waited. | L3 |
| M8 | holds | Cards «تحويلات مستنية مراجعة» (2) and «طلبات لسه ما اتدفعتش» (3), and the 5% card, seen. | L1 F1; L2 F3 |
| M9 | holds | | L3 |
| M10 | holds | Refused on an unpaid order: «الاسترجاع بيكون على طلب مدفوع بس.» Operations is refused. | L2 P, M4 |
| M12 | holds | An expense of 50 waited; approved, it left «الخزنة (كاش)». | L2 P, M4, F3 |
| M14 | wrong (one line) | «الخزنة والبنوك» does not ask before a place goes below zero; only the books' forms ask, as D-60 says itself. Seen: «الخزنة (كاش)» at −170 with no question; the screen only notes «…ممكن مكان يبان بالسالب لحد ما الفلوس اللي دخلته تتسجل.» The rest holds. | L2 P, F3; D-60 |
| M18 | holds | | L1 C1 |
| M19 | holds | | L2 P |
| M20 | holds | | L2 P |
| M22 | holds | «شغل من غير سعر» (2) and «من غير سعر: حدده», seen. | L1 F1, F2 |
| M23 | holds (read) | The button «سجّل فاتورتهم» seen; not run. | L1 F2; D-72 |
| M24 | holds | | L2 P |
| M25 | wrong (the label) | The statement does not say «خامات على الورشة». The line reads «مرتجع / خصم» ("return / discount") and then «WR-0001 POD-1013 تيشيرت قطن سادة (QA) × 1»: the screen has no words for a gap. The amount is right (95 off: 850 → 755). | L3; `public/js/admin-finance.js:1085` |
| M27 | holds | Finance's deposit in a partner's name saved at once. | L3 |
| M28 | holds | «وافق» pressed twice; Finance then reads «اتوافق عليه من الإدارة، ٤ ديسمبر، ١:١١ م». | L2 M4, F3 |
| M29 | holds (read) | No list exists. | |

### 2A.4 Nine exceptions (the map's section 3)

| # | Result | The right statement, or what was seen | Source |
|---|---|---|---|
| X2 a paid order cancelled | holds (read) | No card for it on Finance's «اليوم». | `public/js/admin.js:2972-2977`; L1 F1 |
| X3 a refund recorded wrong | holds (read) | | `roles:183` |
| X4 a record typed wrong | holds (read) | | `roles:295`, `:311-314` |
| X8 a job with no price | holds | | L1 F1, F2 |
| X9 our blanks spoiled | holds | | L2 S4 |
| X10 costs missing | holds | Margin 97.9%, seen. | L3 |
| X11 money does not match | wrong (one line) | "Below zero: asked first" is not true on «الخزنة والبنوك» (as M14). | L2 F3; D-60 |
| X14 over the limit, or far back | holds | A 6,000 payment waited: a row «مستني موافقة الإدارة», counted in no balance. | L2 P, F3; L3 |
| X17 a printer or workshop looks late the day a job is sent | unclear | Incomplete. Its days of credit can be typed today: the account → «عدّل البيانات» → «أيام الآجل (٠: كاش)» ("days of credit, 0: cash"). Seen with real clicks: after 30, the row changed from «متأخر ١٠ أيام» to «مستحق ٢٤ ديسمبر». What is not built is counting the days from their invoice. | L1 F2; picture `f2-house-edit.jpg`; `app:11032` |

### 2A.5 Eight hand-offs (the map's section 4), and the questions' opening line

| # | Result | The right statement, or what was seen | Source |
|---|---|---|---|
| H1 | holds | | L1 F1; `app:5426` |
| H2 | holds | | L2 M4 |
| H3 | holds | | L2 F3 |
| H4 | holds (read) | | `src/notify.js:700-701` |
| H5 | holds | | L1 F1 |
| H6 | holds (read) | | |
| H8 | holds | The label as M25. | L2 M3; L3 |
| H9 | holds (read) | | as X2 |
| Section 6: "None is answered there" | wrong | Question 3 is already decided: a team member's cancel or refund waits for Management (28 Nov 2026, #9 comment 2, recorded there as "as the owner decided"). Question 4 touches what he approved (#75, 29 Nov: the limit sits behind «حدود الموافقة») and does not say so. | digest, OR and BK; `study/ledger-history.md` row 63 |

**Not checked:** cheques, receipts, monthly expenses, petty cash, payroll and the month's lock (the books are not
started in the test data); the bill reader; a printer's invoice matched; the morning message; paying more than we
owe (see 2C); English; 1366 px.

## 2B. The flow as it should be drawn

Twelve lines. Operations appears once, in line 6, and sees no amount there or anywhere.

| # | Who | Does what | Dashboard screen today | What it leads to |
|---|---|---|---|---|
| 1 | Management | Sets where customers transfer (the Vodafone Cash number, the InstaPay address), the selling prices, the places money is kept and the approval limit (5,000 EGP today). Finance proposes delivery prices and product costs; they wait for Management. | «الحسابات» ("Accounts") → «الإعدادات», «الأسعار والتكاليف»; «الخزنة والبنوك» ("Cash & banks") → «حدود الموافقة» | Everything below uses them. |
| 2 | Customer, then Finance | The customer transfers and sends the screenshot. Finance checks it and records what arrived. More than 5% over what is due waits for Management. | «اليوم» → «تحويلات مستنية مراجعة» → the order in «كل الطلبات» | The order is paid and can be made. The money shows in Vodafone Cash or InstaPay by itself. |
| 3 | Nobody (the dashboard) | Counts an order in sales and profit only once it is paid. Unpaid orders are on their own line. | «الحسابات» → «الأرباح والطلبات»; «اليوم» → «نظرة سريعة» | Finance and Management read the month. |
| 4 | Finance | Records the daily money: supplier bills, payments, returns and discounts, moves between places. Up to the limit they count at once. Over the limit, or dated more than 45 days back, they wait. | «الموردين والمطابع والورش»; «الخزنة والبنوك» | Balances change. A record that waits shows as «مستني موافقة الإدارة» and counts nowhere. |
| 5 | Finance, then Management | Every expense, of any amount, waits for Management. | «الحسابات» → «المصروفات» → «سجّل مصروف» → «ابعته للموافقة»; Management: «الموافقات» | Counted only after «وافق». Finance reads the answer in «طلباتي للموافقة». |
| 6 | Operations (no amount shown) | Sends a job to a printer or workshop. Its cost goes on that account by itself, at the price-list price, that day. A job with no price is flagged for Finance. | «الإنتاج» → «إرسال للمطبعة/الورشة»; Finance: «اليوم» → «شغل من غير سعر» | Finance sets the missing price: «من غير سعر: حدده». |
| 7 | Finance | When the printer's or workshop's invoice comes, matches it to those jobs. A difference is a price put right, an extra charge, or «مش موافقين على الفرق» ("we do not agree"). | «الموردين والمطابع والورش» → the account → «سجّل فاتورتهم» | The jobs are marked as matched. What the invoice adds over the limit waits for Management. |
| 8 | Storekeeper, then Management | A blank the printer or workshop spoiled or lost comes off what we owe it at once. Management alone can make it our loss. | Counted in «المخزن» → «المطابع والورش»; decided in «الموافقات» | Finance sees a line on that account's statement. |
| 9 | Finance | Pays suppliers, printers and workshops. The oldest bill or job is paid first. | «الموردين والمطابع والورش» → «ادفع» | The place's balance drops. Nothing here stops a place going below zero. |
| 10 | Finance, then Management | A refund: the money is sent back outside the dashboard first. Then Finance records it on the paid order, and it waits for Management. | «كل الطلبات» → the order → «سجّل استرجاع فلوس»; Management: «الموافقات» | On «وافق» it is saved and leaves its place. The customer gets an email, if they gave one. |
| 11 | Finance; Management | Finance records cheques and receipts. Management alone opens and checks petty cash boxes, runs salaries (Finance sees one total), the partners' page and machines. Finance can still record a partner's money in or out in the cash book (question 2). | «الحسابات» → «الشيكات», «الإيصالات», «الصناديق الفرعية», «المرتبات», «الشركاء والأصول»; «الخزنة والبنوك» → «إيداع / سحب» | The books of the month. |
| 12 | Management | At the month's end reads the reports, sends the Excel file to the accountant and locks the month. No list says what must be done first. | «الحسابات» → «التقارير»; «إعداد الدفاتر» → «قفل الشهور» | A locked month refuses any record dated in it. |

## 2C. When something goes wrong

1. **A transfer is less, more, late or missing.** Page 4 (the order). The money side: more than due becomes the
   customer's credit; more than 5% over waits for Management; a part payment whose order lapses becomes credit.
2. **A paid order is cancelled.** The money is owed back. Nobody is told and no list shows which orders: Finance
   learns only by opening the order. Closed when the refund is approved.
3. **A money record typed wrong.** Finance cannot take it back. Only Management removes a payment, a return, a cash
   move or a refund; deleting an expense waits for Management. A closed month refuses it.
4. **Over the limit, or dated far back.** It waits, shown as «مستني موافقة الإدارة» and counted nowhere. No deadline,
   and no message to Management beyond the count on «الموافقات».
5. **A job with no price.** Booked at zero and flagged «شغل من غير سعر». Profit is approximate until it is set.
6. **The printer's or workshop's invoice does not match our jobs.** A price is put right, an extra charge is named,
   or «مش موافقين على الفرق»: the difference stays on their account until a corrected invoice.
7. **A printer or workshop looks late the day a job is sent.** Each job is due the day it is sent unless that
   account has days of credit. In the test data 5 of 6 show late before any invoice came. Typing the days moves the
   due day (seen). Counting from their invoice is not built.
8. **The money in a place does not match, or goes below zero.** «جرد» saves the difference; over the limit it
   waits; the first count of a place by Finance always waits. «الخزنة والبنوك» does not ask before a place goes
   below zero; the books' forms do.

**A cycle his rule asks for that the map does not have: paying more than we owe.** The route took a 6,000 EGP
payment against 900 owed as a normal request (it waited only because of the limit), and I found no words that
refuse or name an over-payment. The map should say what happens; I did not run it to the end.

## 2D. Hand-offs

The only message in this map goes to Management when a customer sends a transfer. Everything else is a number on a
screen.

| # | From → to | How the next person learns | Where work can fall between two people today |
|---|---|---|---|
| 1 | Customer → Finance | «اليوم» → «تحويلات مستنية مراجعة». Management also gets a message. | A customer with no screenshot; checking before the hold ends (page 4). |
| 2 | Finance → Management | The count on «الموافقات» and «اليوم» → «موافقات مستنياك». | No message. «اليوم» does not show how long a request has waited. A refund the customer is waiting for sits with the rest. |
| 3 | Management → Finance | «طلباتي للموافقة»: «اتوافق عليه من الإدارة» with the time. | No message: Finance must look. |
| 4 | Operations → Finance | Nothing, unless the job has no price: «شغل من غير سعر». | A wrong price from an old list is seen only when the invoice comes. |
| 5 | Printer or workshop → Finance | Their invoice comes outside the dashboard. | Nothing reminds that an invoice has not come. |
| 6 | Storekeeper → Finance | Goods counted against the bill: a card in «المخزن» → «استلام». | Page 5, hand-off 2. |
| 7 | Storekeeper → Management (→ Finance) | A gap at a printer or workshop is charged by itself; Management has a card. | Finance is not told. The statement calls it «مرتجع / خصم». |
| 8 | Operations or Management → Finance | A paid order is cancelled: nothing tells Finance. | The refund is forgotten. |
| 9 | Management → the accountant | The Excel file from «التقارير». | No "the month is ready" step. |

## 2E. Questions for the owner

### Kept: two

1. **Do your printers and workshops give you time to pay, for example one invoice a month, paid some days later?**
   **Recommendation: yes, and we type each one's days today** (its account → «عدّل البيانات» → «أيام الآجل»), so
   «متأخر» means really late. Why it is needed: with no days typed, every job is due the day it is sent; in the
   test data 5 of 6 printers and workshops show late, 6,425 EGP, before any invoice came. Not answered: N-7 decides
   when a job is booked, D-72 that the invoice is matched; when a job is due and how often they invoice is not
   said. (The map's question 1 asked him to change the rule; that part is proposal M1.)
2. **May Finance record, by herself, money a partner puts in or takes out?** **Recommendation: no: it should wait
   for you, like an expense.** Today she can, from «الخزنة والبنوك» → «إيداع / سحب» («الإدارة حطت فلوس: …»), and up
   to the limit it saves at once (seen), while the partners' page is yours alone. Not answered: D-10 covers a
   deposit with no partner named; who may record one is not said. (The map's B4.)

### Dropped: one

- **The map's question 3, Finance's refunds up to the limit saved at once.** Already decided: a team member's
  cancel or refund waits for Management (28 Nov 2026, #9 comment 2, recorded there as "as the owner decided";
  digest, OR; ledger row 63: "Keep the wait"). If the study still wants it, it is a proposal that changes what he
  decided, and must say so.

### Moved to the study: four

The rule in the map's question 1, and its questions 2, 4 and 5: proposals M1, M2, M4 and M5.

## 2F. Proposals for the study

| # | Proposal | The map's evidence | His approvals |
|---|---|---|---|
| M1 | A printer's or workshop's job is due from its matched invoice, plus that account's days of credit. | X17, B1; seen (2C, 7). | None found on when a job is due. Depends on question 1. |
| M2 | Finance's expenses up to the limit saved at once. | B2. By run: an expense of 50 waited while a payment of 100 saved at once. | **Changes what he approved** (#67 money design, 29 Nov; and the rule in the digest that a team member's money change waits in «الموافقات», 25 to 28 Nov). |
| M3 | Finance's refunds up to the limit saved at once. | M10, B2. | **Changes what he decided** (28 Nov, #9 comment 2). Listed so that it is not raised as new. |
| M4 | One place to set the limit, shown elsewhere as words. | M5, B5: one number, changed in four places. | **Touches what he approved** (#75, 29 Nov: the limit sits behind «حدود الموافقة» on «الخزنة والبنوك»). |
| M5 | A short month-end list on «خلاصة الفلوس». | M29, B6, H12. | None found. |
| M6 | Tell Finance when a paid order is cancelled: a card, and a list of refunds due. | X2, H9, A3. The same as the order map's B10: one proposal, not two. | None found. |
| M7 | Words for a charged gap on a printer's or workshop's statement. | From this check: it reads «مرتجع / خصم». | None found. |
| M8 | «الخزنة والبنوك» asks before a place goes below zero, as the books' forms do. | X11, B3; seen −170. D-60 left it out because the cash book's balances start empty: the two starts (B3) come first. | D-60 is the main chat's choice, not his words. |
| M9 | «اليوم» shows how long a request has waited. | H2. | None found. |

## 2G. Corrections for the map's author (the UX designer)

| # | Where in the map | What to change | Severity |
|---|---|---|---|
| 1 | Section 6 | Two questions as in 2E. Question 3 dropped with his answer. Questions 2 and 4 carry "changes what he approved". The opening line "None is answered there" goes. | high |
| 2 | X17, B1, question 1 | Days of credit can be typed per printer or workshop today; what is not built is counting from the invoice. | high |
| 3 | Section 7, line 6; M23 "monthly" | "When their invoice comes", not "once a month". | medium |
| 4 | Section 7, line 11 | Add that Finance can record a partner's money in the cash book (the map's own M27 and B4). | medium |
| 5 | M14, last bullet; X11 | «الخزنة والبنوك» does not ask before a place goes below zero; the books' forms do. | medium |
| 6 | M25; H8 | On the statement the gap reads «مرتجع / خصم» and the note's number, not «خامات على الورشة». | medium |
| 7 | Section 7, line 9 | Add: it waits for Management; the email goes when it is approved. | medium |
| 8 | Section 3 | Add the missing cycle of 2C (paying more than we owe), after tracing it. | medium |
| 9 | M5 | `bk:200` reads «أي مصروف لوحده فوق». | low |
| 10 | Section 8, "Not checked" | A bill, payments, an expense and a refund saved and then approved, the first count of a place and a back-dated payment were run in this check (L1, L2, L3). | low |

---

# Part 3. Seen on the way, outside the two maps

Not faults of the maps. For the chief of staff to route; nothing was sent anywhere.

1. **A first stock count shows as profit in the daily figures.** After first counts worth 3,840 EGP (32 blank
   T-shirts at 95 and 20 m of film at 40), «صافي الربح (تقريبي)» on «اليوم» read 20,435 EGP against 16,985 paid in,
   and the month's totals carry "losses" of −3,840 (L1 F1; L3). He decided on 3 Dec that the first count must not
   show as the month's profit (W-79). The books follow it; «الأرباح والطلبات» and «اليوم» do not:
   `src/accounting.js:518-520` takes a count's surplus off the losses with no exception for a first count. It will
   show on the day the real first count is made (his answer 17 on #202). It reads as a fault in the code against
   W-79, for the main chat to judge (his rule: ask him before anything is sent there).
2. **A payment to a workshop is tagged «مورد» ("supplier")** in the list of «الخزنة والبنوك»: «دفعة لـ ورشة الأمل
   للطباعة والكبس (تجريبي)» · «مورد» (L2 F3). Every payment to an account gets that one tag, supplier or not
   (`public/js/admin-finance.js:2680`; `public/js/i18n-admin-finance.js:358`). It breaks his wording rule of 30 Nov.
   For the words audit: `study/words.md` says no «مورد» for a printer or workshop is left (its lines 58, 110, 254).
3. **The digest repeats the map's mistake:** it gives the storekeeper's bar as «اليوم», «المخزن», «الإنتاج»
   (`study/decisions-digest.md:31`). On the screen it is «اليوم», «المخزن», «المزيد».
4. **A stale line in a source both maps cite:** `docs/no-inhouse/plan.md:42` still says ready-made pieces are made
   "as a stock job", on a slip "that isn't tied to an order". His later words (3 Dec) say a ready-made piece exists
   only as a returned item and nothing is made without a customer's order; today's code agrees with him. Neither map
   repeats the line; whoever draws from the plan might.
5. **The storekeeper's receiving screen says** «الأسعار والمطابقة عند الحسابات والإدارة» ("prices and matching are
   with Finance and Management") while it gives him «طابق على فاتورة» (L1 K2). Words.
6. **A slip still waiting for «سلّم» already shows «−٣»** under «آخر الإيصالات» on «المخزن» → «المطابع والورش»,
   though nothing has left the shelf (L2 K3). Seen, not judged.
