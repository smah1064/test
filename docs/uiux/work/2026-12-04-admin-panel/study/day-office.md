# A working day of Finance, the storekeeper, Management and Marketing (audit DF)

Task 2026-12-04-admin-panel, audit DF (UX designer), 4 Dec 2026, about 13:00 to 14:30 Cairo.

**What was run.** A copy of the final golden data (`/tmp/claude-0/s/648517087483/scratchpad/admin/day-office/data`) on
port 4432, the dashboard code of the live branch `13c7d58` (no difference in `src/` or `public/` against today's
`uiux/design-work` HEAD `8e59a4c`). Each job was walked once with real taps (Playwright `tap()` at 360 × 780,
`click()` at 1366 × 800), signed in as `sara` (Finance), `hassan` (storekeeper, 13 ticks), `mona` (Management),
`nada` (Marketing), and once as `ahmed` (Operations) to check a hand-off. Scripts and step logs:
`/tmp/claude-0/s/648517087483/scratchpad/admin/day-office/*.js` and `out/*.log`. Pictures: `shots/day-office/`
(names below are relative to that folder). "y" = how far down the page, in CSS px; one phone screen is about 650 px of
content between the header and the bottom bar.

**Read first.** brief, `decisions-digest.md`, lab README and accounts, the flow sections of `process-money.md` and
`process-stock.md`, research §3, `src/roles.js`. The atlas did not exist yet when I worked (folder empty), so every
measure here is my own.

**Not covered.** English (no job walked in English). Payroll, partners, the month's close, cheques by hand, the
returned-piece decision pressed to the end, a customer return, a waiting slip «سلّم» (no waiting slip in the data; the
stock map walked it, S18), pricing an unpriced job and a supplier bill to the end (opened, not saved). The busy day is
estimated from the measured row heights times the number of rows, not seeded.

---

## 1. Each role's day

### Finance «الحسابات» (sara)

Phone bar: «اليوم», «الطلبات», «الحسابات», «الخزنة والبنوك», «المزيد». «اليوم» at 360: 2,202 px, 11 cards
(`01-today-top-fin.m360.ar.webp`).

| Job | Trigger: how she learns | How often |
|---|---|---|
| Confirm a customer's transfer | «اليوم» card «تحويلات مستنية مراجعة»; the customer's WhatsApp | many a day (every order) |
| Chase unpaid orders | «اليوم» card «طلبات لسه ما اتدفعتش» | daily |
| Record an expense | a bill or receipt in hand; shortcut «سجّل مصروف» on «اليوم» | daily |
| Follow her own requests | «اليوم» card «تعديلاتك مستنية الإدارة» | daily |
| Pay a supplier or a printer / workshop | «اليوم» card «موردين ومطابع وورش ليهم فواتير فات ميعادها» | weekly |
| Price a job sent with no price | «اليوم» card «شغل من غير سعر» | as they come |
| Enter a supplier's bill; a printer's monthly invoice | the paper or WhatsApp from outside (nothing on the dashboard) | weekly / monthly |
| Settle a receipt that differs from its bill; cheques due | only in «الحسابات» › «خلاصة الفلوس» › «مستني منك» (nothing on «اليوم») | weekly |
| Move money between places, count a place | her own routine | weekly |
| Send a refund after a paid order is cancelled | nothing on the dashboard (process-money H9) | rare |

### Storekeeper «المخزن» (hassan)

Phone bar: «اليوم», «المخزن», «المزيد» («المزيد» holds only «طلباتي للموافقة» and «سجل النشاط»,
`02-more-sheet-wh.m360.ar.webp`). His «اليوم» holds «صندوقي», «مرتبي», «آخر تعديلاتك» and nothing of his work
(`01-today-top-wh.m360.ar.webp`). His work list is «المخزن» › «الرئيسية» › «مطلوب النهارده», 4,118 px
(`60-wh-home-wh.m360.ar.webp`).

| Job | Trigger | How often |
|---|---|---|
| Receive goods (with or before the bill) | a delivery at the door; «المخزن» home «فاتورة بضاعتها لسه متاستلمتش» | a few a week |
| Issue blanks to our packing table | «صرف» badge (7) and the home row «قطعة مدفوعة مستنية صرف» | daily |
| Hand over a slip made by Operations' send («سلّم») | «المخزن» home row only (nothing on «اليوم») | each send by Operations |
| Take work back from a printer / workshop and count it | the printer at the door; a due-day row | daily |
| Production supplies and packaging out | a printer asks; packing runs low | daily |
| Weekly count; waste with us | «جرد» badge; something broken | weekly |
| Customer return | a parcel back | rare |
| Labels | new stock | weekly |

### Management «الإدارة» (mona)

Phone bar: «اليوم», «الإنتاج», «المراجعة», «الطلبات», «المزيد» (the sheet lists 19 more entries). «اليوم» at 360:
2,841 px, 18 cards then numbers, latest orders and shortcuts (`70-`, `71-mg-today-scroll*-mgmt.m360.ar.webp`).

| Job | Trigger | How often |
|---|---|---|
| Decide the team's requests (expense, coupon, price, cancel, overpayment) | badge on «الموافقات»; «اليوم» «موافقات مستنياك» | many a day |
| Decide warehouse differences (count, gap, transfer, waste) | the same list | daily |
| Decide a returned made piece (keep or waste) | «اليوم» «مرتجعات مستنية قرارك» | rare |
| Review designs | «اليوم» «تصميمات مستنية مراجعتك»; bar «المراجعة» badge | daily |
| Chase a late printer; check a sample photo | «اليوم» «متأخرة عند المطابع والورش», «عينات وصلت» | daily |
| Everything Operations and Finance do (covering) | the same cards | daily |
| Books, payroll, month end | his own calendar | monthly (not walked) |

### Marketing «التسويق» (nada)

Phone bar: «اليوم», «التسويق», «الكوبونات», «المزيد». «اليوم» holds only «آخر تعديلاتك» (her coupon requests and their
answers, `01-today-top-mkt.m360.ar.webp`). «التسويق» has seven inner tabs.

| Job | Trigger | How often |
|---|---|---|
| Read the week (visitors, sources, paid orders) | her own routine | daily |
| Remind abandoned carts | nothing on «اليوم»; tab «السلات والعملاء» | daily |
| Make a campaign link | an ad or a post to publish | weekly |
| Send an offer message | an occasion (tab «المواسم»: Christmas ads start 15 Dec) | weekly |
| Ask for a coupon | a campaign; answer shows on her «اليوم» | weekly |

---

## 2. The jobs table (walked at 360 × 780)

Taps count every tap from the screen where the trigger is seen to the end; typing a field counts the field, not the
tap into it. "Switches" = moving from one menu screen to another.

| Job | Role | Trigger | Path | Taps | Screens | Fields typed | Switches | Must remember | The hard spot |
|---|---|---|---|---|---|---|---|---|---|
| J-F1 Confirm a transfer | Finance | «اليوم» card (2) | «اليوم» → card → «كل الطلبات» (7 rows) → row «افتح الطلب» → order panel → amount → «سجّل تحويل وصل» → dialog (place) → «أيوه، وصل ٣٧٥» → ✕ | 6 | 3 + dialog | 1 (+1 choice) | 1 | the amount on the screenshot | the card opens all 7 unpaid (2 cancelled), newest first; the transfer is the 2nd row at y 726; the grey «375» in the box looks typed (`10-todaycard-00-fin`, `21-fin-1027-panel-fin`) |
| J-F2 Record an expense | Finance | a bill in hand | «اليوم» → «سجّل مصروف» → form in «المصروفات» (date filled) → type, description, amount, place → «ابعته للموافقة» | 6 | 2 | 2 (+2 choices) | 1 | nothing | always waits for Management; Management's card then shows the wrong type (`78-mg-approvals-expense-mgmt`) |
| J-F3 Pay a printer / supplier | Finance | «اليوم» card (6) | card → «الموردين والمطابع والورش» filtered «متأخر» → «ادفع» → dialog (amount, from, date, ref, note) → «سجّل الدفعة» | 4 | 2 + dialog | 1–2 | 1 | the amount (the dialog says «علينا ٢٬٠٤٠»; the box is empty) | one row at a time; nothing to pay several bills of one week together |
| J-F4 Price an unpriced job | Finance | «اليوم» card (2) | card → list filtered (2) → the printer → its page (3,113 px) → «شغل اتبعتلها» → «من غير سعر: حدده» | ≥ 4 | 3 | 1 | 1 | the printer's price list | walked to the row only |
| J-F5 A supplier bill | Finance | paper / WhatsApp | «المزيد» → «الموردين…» → «فاتورة شراء» → inline form | ≥ 3 | 2 | many | 1 | the bill | opened, not saved |
| J-F6 Move money between places | Finance | her routine | bar «الخزنة والبنوك» → «تحويل بين مكانين» → from, to, amount, fee, date, note → «حوّل» | 5 | 1 + dialog | 1–2 | 0 | the fee | fine |
| J-F7 Her requests | Finance | «اليوم» card | card → «طلباتي للموافقة» | 1 | 2 | 0 | 1 | — | fine |
| J-F8 Receipt differs from its bill; cheques due | Finance | none on «اليوم» | bar «الحسابات» → books row «خلاصة الفلوس» → scroll to «مستني منك» → «افتح» | 3 + scroll | 2 | — | 1 | that she has to look | a 9,018 EGP difference and a cheque 5 days overdue wait here only (`32-fin-books-summary-fin`) |
| J-W1 Receive goods with a bill | Storekeeper | delivery at the door | bar «المخزن» → «استلم وعِدّ» → lines filled from the bill → count each → «سجّل الاستلام» | 3 + 1/line (6 for 3 lines) | 2 | 1 per line | 1 | nothing (bill figures hidden by design) | none; then the next bill opens in the same form (`62-`, `64-wh-receive-*`) |
| J-W2 Issue to packing | Storekeeper | «صرف ٧» | bar «المخزن» → part «صرف» → «حط كل الجاهز للصرف (٦)» → «استلم» (a person) → «سجّل الصرف» | 4 | 1 | 0 (1 choice) | 1 | who takes them | lists jobs that must go to a printer; issuing them stops their send slip (DF-01); the success line is off screen (`65-`, `66-wh-issue-*`, `101-ops-send-blanks-block-ops`) |
| J-W3 Take back from a printer | Storekeeper | printer at the door | bar «المخزن» → part «المطابع والورش» → «استلم منهم» → per line «سليم / بايظ / ناقص» → «سجّل الاستلام» → «→ كل المطابع والورش» | 5 + 1–3/line | 2 | 1–3 per line | 1 | what is in his hands | all four boxes start at 0, even when everything came back fine (`67-wh-back-form-wh`) |
| J-W4 Weekly count | Storekeeper | «جرد ١» | part «جرد» → count each line → «سجّل الجرد» | 2 + 1/line (7 for 5) | 1 | 1 per line | 0 | nothing (blind count) | after saving, his «اليوم» says nothing is waiting, though 5 lines went to Management (`69-wh-count-done-wh`, log wh2 step 23) |
| J-M1 The morning look | Management | «اليوم» | 18 cards over 2,841 px | 0 + 3.6 screens of scroll | 1 | 0 | 0 | which cards are his alone | his decisions sit among Operations' and Finance's cards; approvals at y 1,027 |
| J-M2 A team request (e.g. expense) | Management | badge / card «موافقات مستنياك (8)» | card → «الموافقات» → scroll past the warehouse decisions → the card → «وافق» | 2 + 3,700 px of scroll | 1 | 0–1 note | 1 | — | team requests start at y 3,712 of 5,518; the expense shows «القسم: أخرى» (`78-mg-approvals-expense-mgmt`) |
| J-M3 Warehouse count differences | Management | same | «الموافقات» top → «اعتمد الكل» | 2 | 1 | 0 | 1 | — | one tap approves all lines (one of them −47 reels, 658 EGP) with no question |
| J-M4 Returned piece | Management | card «مرتجعات مستنية قرارك» | card → «الموافقات» at the top → scroll to y 3,323 → «احتفظ بيها كمنتج جاهز» / «هالك» | 2 + 5 screens | 1 | 0 | 1 | — | the card does not open at the piece (`79-mg-approvals-return-mgmt`) |
| J-M5 Late printer | Management | card «متأخرة عند المطابع والورش (1)» | card → «عند المطابع والورش» on «الكل» (14 jobs, 5,975 px) → the late job → «اسألهم» | 3 | 2 | 0 | 1 | which job is late | not filtered; the board says «متأخرة ٤» where the card said 1 (`76-mg-late-mgmt`) |
| J-M6 Sample photo | Management | card «عينات وصلت (1)» | card → board on «الكل» → slide the chips → «العينة وصلت (1)» → the job | 4 | 2 | 0 | 1 | that a sample waits | same board, unfiltered (`75-mg-samples-mgmt`) |
| J-M7 Design review | Management | card (2) | card → «المراجعة», paid first → «افتح ▾» | 2 | 2 | 0 | 1 | — | fine (`74-mg-review-mgmt`) |
| J-K1 Read the week | Marketing | her routine | bar «التسويق» («نظرة عامة») | 1 | 1 | 0 | 1 | — | fine; 1,871 px |
| J-K2 Abandoned carts | Marketing | none on «اليوم» | «التسويق» → tab «السلات والعملاء» → the cart | 2 | 1 | 0 | 1 | to look | the only cart is a guest: «مش معروف: أرقام بس», no button |
| J-K3 Campaign link | Marketing | an ad to post | «التسويق» → slide the tabs → «الحملات والمؤثرين» → destination (a list of 30+) → channel chip → name → «اعمل الرابط» | 5 | 1 | 1 | 1 | — | fine |
| J-K4 Offer message | Marketing | an occasion | tab «الرسائل» → audience chip → way → text → «ابعت لـ ٥ عملاء» → WhatsApp one by one | 4 + 1 per customer | 1 | 1 | 1 | — | WhatsApp one by one is by design (approved #139) |
| J-K5 Coupon | Marketing | a campaign | bar «الكوبونات» → «كوبون» → code, kind, value → «ابعته للموافقة»; the answer shows on «اليوم» | 4 | 1 | 2 | 1 | — | fine |

**Short lines (job, role, taps, screens):** J-F1 confirm a transfer, Finance, 6, 3 · J-F2 expense, Finance, 6, 2 ·
J-F3 pay, Finance, 4, 2 · J-F6 move money, Finance, 5, 1 · J-F8 bill differences, Finance, 3 + scroll, 2 ·
J-W1 receive, storekeeper, 6 (3 lines), 2 · J-W2 issue, storekeeper, 4, 1 · J-W3 back from a printer, storekeeper,
5 + per line, 2 · J-W4 count, storekeeper, 7 (5 lines), 1 · J-M2 team request, Management, 2 + 3,700 px, 1 ·
J-M4 returned piece, Management, 2 + 5 screens, 1 · J-M5 late printer, Management, 3, 2 · J-M6 sample, Management, 4, 2 ·
J-K2 carts, Marketing, 2, 1 · J-K3 campaign link, Marketing, 5, 1 · J-K5 coupon, Marketing, 4, 1.

---

## 3. The busy day and the interruptions

### Ten times the work (estimated from measured heights)

- **Finance, 30 transfers to check.** The card opens every unpaid order, newest first, cancelled ones included (today
  7 rows for 2 transfers). Order rows are 261 to 312 px at 360, so 30 transfers among, say, 40 unpaid orders are about
  11,000 px. There is no chip for «تحويل للمراجعة» (the payment filter is only paid / not paid,
  `public/js/admin-order-filters.js:322`), no "oldest first among transfers", and after one is recorded the panel stays
  on it: she closes it and hunts the next pill. 30 × 6 taps = 180 taps, plus the hunting. **Gives way first: no filter
  for the transfers, no "next".**
- **Finance, a week's bills.** Six overdue accounts today; each «ادفع» is one dialog with an empty amount. Thirty
  bills means thirty dialogs, typing each amount shown just above the box.
- **Storekeeper, forty pieces back at once** (say twelve slips from five printers). Each slip: open «استلم منهم», type
  1 to 3 numbers per line (the boxes start at 0), save, go back to the list: about 12 × (3 + 2 lines × 1.5) = 72 taps.
  Nothing records "all came back fine" in one tap. **Gives way first: typing «سليم» for every line.**
- **Storekeeper, thirty orders to issue.** «حط كل الجاهز للصرف» puts all in one note in one tap (good). But the same
  button also takes the blanks of jobs that are about to be sent to a printer (DF-01), and on a busy day nobody will
  pick them out one by one.
- **Management, forty warehouse lines.** Count cards are 300 to 380 px; forty of them are about 13,000 px above the
  team's requests. «اعتمد الكل» clears one count at once (good, but asks nothing). **Gives way first: the order of the
  list, which puts the team's money requests last.**
- **Marketing.** Thirty abandoned carts: the reminders go one by one on WhatsApp by design (approved); the
  marketing screens hold up (lists are short).

### Interruptions (a customer calls about POD-1008 in the middle of a job)

| Role, job in hand | Finding the order | Getting back | Evidence |
|---|---|---|---|
| Finance, half-typed expense | type «1008» in the top search → one result → the order panel opens (2 taps, fast) | close the panel: she is now on «كل الطلبات»; tap «الحسابات» on the bar; the typed expense is still there (good), scroll back at the top | `85-`, `86-`, `87-int-*-fin`, `88-int-after-fin`; log int-fin |
| Management, in «الموافقات» at y 3,280 | same, 2 taps | close; tap «المزيد» → «الموافقات»; the page opens at y 0: four screens to scroll again | log int-mgmt steps 2 to 7 |
| Storekeeper, counting a receipt | the top search finds nothing for «1008», «POD-1013» or «تيشيرت» and shows nothing at all (no "nothing found") | the typed counts are kept (good) | `86-int-results-wh`; log desk-wh steps 6 to 7 |

Phone Back from an opened search result does not return to the screen she came from (it stays on «كل الطلبات»); that
is task e of card 13 (planned, not built, digest §6), so it is not raised again here.

---

## 4. The hand-offs

| From | To | How the second learns | What can fall between |
|---|---|---|---|
| Customer (transfer) | Finance | «اليوم» card «تحويلات مستنية مراجعة» | the card opens all unpaid orders; a transfer sits among unpaid and cancelled rows (DF-03) |
| Finance (expense, refund, cost, payment over 5%) | Management | badge on «الموافقات»; «موافقات مستنياك» | the request is at the bottom of «الموافقات», under the warehouse decisions (DF-05); its type may read «أخرى» (DF-02) |
| Management (answer) | Finance, Marketing | «طلباتي للموافقة»; Finance's «تعديلاتك مستنية الإدارة» count; Marketing's «آخر تعديلاتك» | no message: each must look (process-money H3) |
| Finance (bill entered) | Storekeeper | «المخزن» home «فاتورة بضاعتها لسه متاستلمتش» | not on his «اليوم» (DF-04) |
| Storekeeper (receipt counted) | Finance | «خلاصة الفلوس» › «مستني منك» | not on Finance's «اليوم»; today a 17-piece, 9,018 EGP difference waits there (DF-06) |
| Paid order | Storekeeper | «صرف» list at once (POD-1027 appeared seconds after I recorded its payment) | works |
| Storekeeper («صرف» to a person) | Operations (send) | the send panel says «خامتها السادة اتصرفت قبل كده: مفيش حاجة تتحط على إيصال.» | the blanks leave without the printer's slip; what the printer holds of ours is no longer tracked (DF-01) |
| Operations (send, slip waits for «سلّم») | Storekeeper | «المخزن» home row | not on his «اليوم»; the job is at the printer while its blanks are still on our shelf (stock map H4) |
| Storekeeper (count difference, waste) | Management | «الموافقات» card and badge | the storekeeper is told nothing waits (DF-08) |
| Storekeeper (returned piece) | Management | «مرتجعات مستنية قرارك» | the card opens the top of «الموافقات», the piece is 5 screens down (DF-03) |
| Operations / Management (cancel a paid order) | Finance (refund) | nothing | the refund is forgotten (DF-07; process-money H9) |
| Marketing (coupon) | Management → Marketing | «الموافقات»; then «آخر تعديلاتك» on her «اليوم» | works |

---

## 5. Findings

| id | screen / part | kind | what (one line) | evidence | roles | severity | effort | changes what he approved? | proposal |
|---|---|---|---|---|---|---|---|---|---|
| DF-01 | «المخزن» › «صرف»; the job's send panel | fault | «صرف» lists the blanks of jobs still to be sent to a printer («مستني الطباعة»), and «حط كل الجاهز للصرف» issues them to a person; the send then makes no hand-over slip («خامتها السادة اتصرفت قبل كده»), so the printer gets our blanks with no slip, no due day, no count back, no gap charged | `65-wh-issue-all-wh`, `66-wh-issue-done-wh` (OUT-0008, 5 orders to «أحمد»), `101-ops-send-blanks-block-ops` (POD-1029 afterwards); `src/wh-issue.js:57-63`, `:217`; `src/warehouse-routes.js:1555`, `:1590` | storekeeper, Operations, Management | high | medium | partly: the «صرف» part was approved with the warehouse pictures (#202 C3, 3 Dec); this narrows what it lists | In «صرف» list only pieces for our packing table (plain pieces, kept returns); a job still to be sent shows «بيتسلّم مع إيصال الإرسال» and no «اصرف»; «حط كل» takes only those |
| DF-02 | «الموافقات», a Finance expense card | fault | An expense typed as «كهربا ومية ونت» reaches Management as «القسم: أخرى»: the card's names know only 10 old types, not the form's 14 | `78-mg-approvals-expense-mgmt`; API `GET /api/admin/approvals` (`details.category: "utilities"`, summary «أخرى»); `src/app.js:8433-8437` | Management, Finance | high | small | no | Name each type on the card as the form names it (the same list as the expense form) |
| DF-03 | «اليوم», the cards' targets | fault | Cards do not open the list they count: «تحويلات مستنية مراجعة (2)» and «طلبات لسه ما اتدفعتش (3)» both open the same 7 unpaid orders (2 cancelled); «متأخرة عند المطابع والورش» and «عينات وصلت» open the board on «الكل» (14 jobs, 5,975 px); «مرتجعات مستنية قرارك» opens «الموافقات» at the top (the piece at y 3,323) | `10-todaycard-00-fin`, `75-mg-samples-mgmt`, `76-mg-late-mgmt`; log d2-fin cards 0 and 2; `public/js/admin-today.js:42`, `:44`, `:47`, `:49`, `:62` | Finance, Management | high | small | no (restores #67: "cards that open the filtered list", 29 Nov) | Give each card its own filter: a «تحويلات للمراجعة» chip (oldest first, no cancelled orders), «متأخر» and «العينة وصلت» chips on the board, and open «الموافقات» at the returned piece |
| DF-04 | Storekeeper's «اليوم» | state | His home shows none of his work; «مطلوب النهارده» (2 bills to receive, 7 to issue, 1 count, waiting slips, 2 waiting Management) lives only in «المخزن» home, 4,118 px; same at 1366 | `01-today-top-wh.m360.ar`, `93-desk-today-wh.d1366.ar`, `60-wh-home-wh.m360.ar`; log wh1 step 3 | storekeeper | medium | small | no (digest §1 SH: no record he saw this role's «اليوم») | Put «مطلوب النهارده» on his «اليوم» as count cards, each opening its part («استلام», «صرف», «سلّم», «جرد») |
| DF-05 | «الموافقات» (Management) | reorder | Warehouse decisions come first and push the team's requests (expense, coupon, price, cancel, payment) to y 3,712 of 5,518 at 360 (1,698 at 1366); the chips «مستنية ٥ / الكل» sit mid-page and filter only the lower half; «اليوم» says 8 waiting, the chip 5 | `72-mg-approvals-mgmt`, `78-mg-approvals-expense-mgmt`; log mg2 step 2; desk-mg step 4 | Management | medium | medium | no (the order was never decided; the cards themselves are W-53, W-71) | One list with a short index at the top («فلوس وطلبات ٥ · المخزن ٧ · مرتجعات ١»), the requests a customer or a team member waits on first, one count that matches «اليوم» |
| DF-06 | Finance's «اليوم» | state | The books' «مستني منك» (a receipt 17 pieces over its bill, 9,018 EGP; a cheque 5 days overdue) has no card on «اليوم»: three taps and a scroll away | `32-fin-books-summary-fin` (first screen of «خلاصة الفلوس»; «مستني منك» is further down); log fin3 step 3; Finance's 11 cards (log d1-fin) | Finance | medium | small | no | A Finance card «مستني منك في الدفاتر (n)» opening «خلاصة الفلوس» at «مستني منك» |
| DF-07 | Finance's «اليوم» | state | When a paid order is cancelled, nothing tells Finance to send the money back | process-money H9; no such card among Finance's 11 (log d1-fin); the waiting «إلغاء طلب» from أحمد in «الموافقات» (log mg2 step 2) | Finance, Management | medium | medium | no | A card «فلوس لازم ترجع للعميل (n)» from the moment a paid order is cancelled until the refund is recorded |
| DF-08 | Storekeeper's «اليوم» › «آخر تعديلاتك» | state | After he saves a count with 5 differences (they go to Management), his home says «مفيش تعديلات مستنية»; he never learns they wait, or the answer | `69-wh-count-done-wh`; log wh2 steps 21 and 23 | storekeeper | medium | small | no | List his counts, waste and gaps waiting for Management under «آخر تعديلاتك», with the answer when it comes |
| DF-09 | Top search, storekeeper | state | For him the search box finds nothing (order numbers, items) and shows nothing, not even "nothing found", though his slips and issue rows are by order number and item | `86-int-results-wh`; log desk-wh steps 6 and 7 | storekeeper | medium | medium | no | Let his search find stock items, slips (IN, OUT, WS, WR) and the order numbers on them; otherwise say «مفيش نتايج في اللي تقدر تشوفه» |
| DF-10 | Coming back after an interruption | other | A search result moves you to «كل الطلبات»; going back to «الموافقات» opens it at the top (was y 3,280), so the decision in hand is four screens away | log int-mgmt steps 2 to 7; int-fin step 6 | Management, Finance | medium | medium | no (separate from card 13 task e, phone Back) | Open the order over the current screen and keep each screen's place (scroll, open part) when you come back to it |
| DF-11 | «اليوم» low-stock cards (Finance, Management) | move | «خامات سادة / مستلزمات إنتاج / تغليف قربت تخلص» open the older «المخزون», hidden from the menu since W-19, with all three kinds mixed (first row an ink, under the blanks card) | log d2-fin cards 5 to 7 (screen `materials`, «قرّبت تخلص ٧»); `public/js/admin-today.js:59-61` | Finance, Management | medium | small | no (W-19, 2 Dec, moved this screen into «المخزن») | Open «المخزن» › «قائمة الشراء» filtered to the card's kind |
| DF-12 | «اليوم» vs «عند المطابع والورش» | standardize | «متأخرة عند المطابع والورش» says 1; the board it opens says «متأخرة ٤» | `76-mg-late-mgmt`; `src/app.js:9784` (counts only jobs away and not ready) | Management, Operations | medium | small | no | One definition of "late at a printer", the same number in both places |
| DF-13 | Management's «اليوم» | disclose | 18 cards over 3.6 phone screens; his own decisions (approvals y 1,027, returns, transfers y 1,182) sit among Operations' cards («طلبات جديدة», «مستني يتبعت», «رجعت…», «جاهزة للشحن») and three low-stock cards | `70-`, `71-mg-today-scroll*-mgmt`; log mg1 step 3 (card y positions) | Management | medium | medium | yes: the cards of «اليوم» (#67 body 29 Nov; #240 C2 3 Dec; #202 C17 3 Dec) | First «محتاج قرارك» (approvals, returns, review, samples, late); the team's queues folded into one line each with its count |
| DF-14 | Marketing's «اليوم» | state | Nothing of her work: no abandoned carts, no occasion to start (Christmas ads start 15 Dec, in 11 days), no coupon ending | `01-today-top-mkt.m360.ar`, `98-desk-today-mkt.d1366.ar`; log mk1 tab 5 | Marketing | medium | small | no (digest: no record he saw this role's «اليوم») | Three cards: «سلات اتسابت (n)», «موسم قرّب: ابدأ الإعلان {day}», «كوبونات بتخلص قريب (n)» |
| DF-15 | «المخزن» › «المطابع والورش» › «استلم منهم» | shorten | Coming back from a printer, the four boxes per line start at 0: he types «سليم» on every line even when all came back fine | `67-wh-back-form-wh` (the slip fills the first screen; the four boxes «اتسلموا / سليم / بايظ / ناقص», all 0, are below it); log wh2 steps 16 and 17 | storekeeper | medium | small | no | A «كله رجع سليم» button filling «سليم» with what was handed over; he changes only the lines with a problem |
| DF-16 | Order panel after «سجّل تحويل وصل» | shorten | After a payment is recorded the panel stays on the paid order; the next transfer must be found in the list again | `23-fin-1027-done-fin`; log fin steps 12 to 14 | Finance | medium | small | no | «التحويل اللي بعده» in the panel while transfers wait, opening the next one oldest first |
| DF-17 | Order panel, payment box of a part-paid order | wording | POD-1022 says «الدفع: العميل لسه ما رفعش صورة تحويل» right above the screenshot he sent on 2 Dec | `91-desk-order-panel-fin.d1366.ar` | Finance, Management | medium | small | no | «وصل ٣٠٠ من ٥٢٥: مستنيين باقي ٢٢٥ (مفيش صورة جديدة)» |
| DF-18 | «المخزن» › «صرف» rows | wording | Rows say «مستني الطباعة» and «بيتطبع دلوقتي», printing words in a team text and as if we print | log wh1 part 3; `61-wh-part3-wh` | storekeeper | low | small | no (the team words are neutral since #259) | «مستني يتبعت» / «عند المطبعة/الورشة», as in «الإنتاج» |
| DF-19 | «صرف», after «سجّل الصرف» | state | The page lands 2,554 px down in the history; the success line «اتسجل الصرف OUT-0008» is off screen | `66-wh-issue-done-wh`; log wh2 step 14 | storekeeper | low | small | no | Keep the place and show the result where the button was (or a toast) |
| DF-20 | Payment box, «المبلغ اللي وصل» | wording | The box shows the amount due in grey («375»): it looks typed, but «سجّل تحويل وصل» stays off until he types it | `21-fin-1027-panel-fin`; log fin step 8; `public/js/admin.js:2718` | Finance, Management | low | small | no | Empty box with «المطلوب ٣٧٥» as a label beside it, and one tap «وصل المبلغ كامل» that fills it |
| DF-21 | «الحسابات», «الأرباح» vs «خلاصة الفلوس» | wording | Two December figures with no word on why they differ: «اتدفع الشهر ده ١٩٬٠٩٥» and the books' «الإيرادات ٢٬١٦٥» / «مبيعات ١٬٩١٠» | logs mg1 step 21 and fin3 step 3 | Finance, Management | low | small | no | One line under the books' figure: what it counts (shipped, in the books) against what was paid |
| DF-22 | «الموافقات» › «اعتمد الكل» (counts) | other | Approves every line of a count at once (one was −47 reels, 658 EGP) with no question and no undo seen | log mg2 steps 6 and 7 | Management | low | small | not known: the cards came with W-71 (3 Dec) | Ask once when a line is large («فيه سطر بفرق ‏٦٥٨ ج.م.‏: اعتمد برضه؟»), or a toast with Undo |
| DF-23 | Finance's «اليوم» › «الأرقام» | remove | Finance's numbers line is production («١٤ مستني يتبعت، ١٢ عند المطابع والورش، ٢ رجعت…»), not her work | `01-today-top-fin.m360.ar` | Finance | low | small | yes: «الأرقام» one line (#129, 1 Dec) | Her line: «اتدفع النهارده، لسه ما اتدفعش، علينا متأخر» |
| DF-24 | «المخزن» › «صرف», supplies notes | wording | One tag «مستلزمات وتغليف» on every BLK note, a packaging one too (BLK-0001 packing goes to «التغليف عندنا») | `66-wh-issue-done-wh` | storekeeper, Finance | low | small | no | Tag each note by its kind: «مستلزمات إنتاج» or «تغليف» |
| DF-25 | Storekeeper's phone bar | remove | «المزيد» holds only «طلباتي للموافقة» and «سجل النشاط»; with three bar entries there is room for them | `02-more-sheet-wh.m360.ar` | storekeeper | low | small | no (no record he saw this role's bar) | Bar: «اليوم», «المخزن», «طلباتي»; «سجل النشاط» in the name menu |

**By severity:** high 3 (DF-01 to DF-03), medium 14 (DF-04 to DF-17), low 8 (DF-18 to DF-25).

---

## 6. What works well and must stay

- **Finance: the payment box in the order panel.** The screenshot, the amount due, the hold time, «ما وصلش», one
  question that says «المبلغ مش بيتغيّر بعد التأكيد» and asks where the money arrived, and a result that says what
  happens next («الطلب مستني يتبعت. ميعاد التوصيل بيتحسب من الدفع») (`21-`, `23-fin-1027-*`). Six taps; keep it.
- **Finance: cards that do filter.** «موردين … فات ميعادها» and «شغل من غير سعر» open their list already on
  «متأخر» / «شغل من غير سعر» (log d2-fin cards 3 and 4). That is the model for DF-03.
- **The top search for an order number**: two taps to the order panel from any screen (Finance, Management), and a
  half-typed form survives the detour (log int-fin step 7).
- **Storekeeper: the receipt** («استلم وعِدّ» filled from the bill's lines, blind count «عِد اللي قدامك»,
  «احفظ مسودة», a result with the note number and print / labels buttons, the next bill ready) and the **one-note
  issue** «حط كل الجاهز للصرف» (once limited to the packing table, DF-01).
- **Management: decision cards that carry everything to decide** (system figure, counted figure, value, who counted,
  the last count of that item; the returned piece's cost split into blank and printer) with the buttons on the card
  (`72-`, `79-mg-approvals-*`). And «المراجعة» from its card: filtered, paid first (`74-mg-review-mgmt`).
- **Marketing: the answer to her own requests on «اليوم»** («آخر تعديلاتك»: «مستني», «اترفض», «اتوافق عليه»).

---

## 7. The five changes that would save each person the most

Savings are from the jobs table (section 2) and the busy day (section 3).

**Finance**
1. A «تحويلات للمراجعة» filter opened by the card, oldest first, no cancelled orders (DF-03): saves the hunt through
   unpaid rows, about 1 screen per transfer today and about 11,000 px on a 30-transfer day.
2. «التحويل اللي بعده» after recording (DF-16): 2 taps and a search per transfer, about 60 taps on a busy day.
3. «وصل المبلغ كامل» beside the amount (DF-20): one field typed per transfer, and the "it looks typed" doubt.
4. A «مستني منك في الدفاتر» card (DF-06): 3 taps and a scroll a day, and nothing missed (today a 9,018 EGP difference
   and an overdue cheque).
5. A refund card when a paid order is cancelled (DF-07): turns a forgotten refund into a counted job.

**Storekeeper**
1. «مطلوب النهارده» on «اليوم» (DF-04): 1 tap and a 4,118 px page every time he checks for work; same at 1366.
2. «كله رجع سليم» on a return from a printer (DF-15): 1 field per line, about 24 typed boxes on a 40-piece day.
3. «صرف» limited to the packing table (DF-01): removes a wrong path that today breaks the printer's slip in 1 tap.
4. Search that finds his items, slips and order numbers (DF-09): answers a phone call without leaving the warehouse
   by hand through «التقارير».
5. His waiting counts and their answers under «آخر تعديلاتك» (DF-08), and the result shown where he pressed
   (DF-19): no second look to know the job is done.

**Management**
1. «الموافقات» with an index and the team's requests first (DF-05): about 3,700 px of scroll (5.7 screens) before
   the first money request; 1,700 px at 1366.
2. Cards that open their list (DF-03): late jobs and samples without the 14-job board (5,975 px), the returned piece
   without 5 screens of scroll.
3. «اليوم» with «محتاج قرارك» first (DF-13): his decisions in the first screen instead of spread over 3.6.
4. Each screen keeps its place when he comes back (DF-10): 4 screens of scroll after each phone call in approvals.
5. Correct expense types on the cards (DF-02): no wrong decision, no second check in «المصروفات».

**Marketing**
1. Three marketing cards on «اليوم» (DF-14): today she must open «التسويق» and two tabs to know anything is due.
2. The occasion's start day on «اليوم» (part of DF-14): the Christmas ads start in 11 days and nothing says so.
3. The abandoned-cart count on «اليوم» (part of DF-14): 2 taps a day, and carts that age unseen.
4. (Kept as is) «آخر تعديلاتك» for her coupon answers.
5. Nothing more found that would save her much: her jobs are 1 to 5 taps.

---

## 8. Questions only the owner can answer

1. **Blanks for a printer leave only with the send's slip?** Should «صرف» stop offering the blanks of a job that is
   still to be sent, so they can leave only on the hand-over slip made with the send (and «صرف» stays for our
   packing table)? **Recommend yes**: today one tap on «حط كل الجاهز للصرف» sends them out with no slip and no count
   back (DF-01).
2. **In «الموافقات», the team's money and order requests first?** Should the requests that a customer or a team
   member waits on (refund, cancel, payment, expense, coupon, price) come before the warehouse's count and waste
   decisions, with a short index at the top? **Recommend yes** (DF-05).
3. **Your «اليوم»: your decisions first?** Should your home show first only what needs you (approvals, returns,
   designs, samples, late printers), with the team's queues folded into one line each? This changes the cards you
   approved on 29 Nov (#67) and 3 Dec (#240, #202). **Recommend yes** (DF-13).
