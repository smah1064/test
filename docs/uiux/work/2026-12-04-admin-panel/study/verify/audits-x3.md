# Cross-check x3: the serious findings of three audits, tried again

Task `2026-12-04-admin-panel`. Design QA reviewer, for the chief of staff, 4 Dec 2026 (afternoon, Cairo).
Checked: every finding of severity high and every finding of kind "fault" in `study/area-warehouse.md` (WH-01 to
WH-05), `study/area-backoffice.md` (BO-01 to BO-03) and `study/visual.md` (VS-01 to VS-05). The reports are not
edited; use this record beside them.

## Result

**13 findings checked. None is wrong and none failed to reproduce as a whole. 5 confirmed as written, 8 confirmed
with a correction.** No "he approved it", no "already built or in flight". No two of the thirteen are the same
problem; three overlap in part (see "same as").

By the task's scale **four stay high** (WH-01, WH-03, WH-04, VS-04); the other nine are medium.
Seven are real faults (broken behaviour or a build that differs from the picture he approved); they are listed
after the table.

What to change before any of this is drawn for the owner:
- **WH-04 says the returned piece's card "shows no picture".** It shows a 64 px picture of the design. Do not
  propose "add a picture"; the picture is small, which is another matter.
- **WH-04 says 3.6 screens down.** On the final test data it is 2.4 screens at 360 (y 1,852). The 4 screens on
  the «المخزن» (Warehouse) home is right (y 3,149).
- **WH-02's first claim (the job row still shows the shelf line after the send) was not seen**, in two roles, on
  two orders, 1.5 seconds after the send and after a reload. And the report does not say the storekeeper's home
  does carry a to-do with «سلّم» (hand over) for the waiting slip.
- **VS-03 names the wrong cause and one wrong role.** The receipt form is not wider than the screen. One line
  that does not wrap, in the bill-matching table that only Management and Finance see, makes the page wide. The
  storekeeper's «استلام» (Receive) is fine. The proposed fix (stack the form) would not cure it.
- **VS-02's "14 above and 9 in a card" is not wording.** The two numbers count different things (one includes
  pieces not paid yet): a counting fault for the main chat, not for the words specialist.
- **VS-01 counts 28 filled buttons; there are 32** (27 orange, 5 dark), and only 5 of the 23 rows carry two
  filled buttons, for Management only. Operations never sees two. The storekeeper has no «الإنتاج» (Production)
  screen. He approved "Buttons as now" for these rows this morning (#251), so dropping «التفاصيل والملفات»
  (details and files) changes what he approved: ask, do not assume.
- **VS-05 lists Finance.** Finance has no shipping form in the order panel. And «سجّل تحويل وصل» (record a
  transfer) does not "look disabled": it is disabled until an amount is typed.
- **BO-03 reads as if every product counted its own stock.** The count is off by default («من غير عدّ مخزون», no
  stock count) and no product in the test data uses it.
- **VS-04 is stronger than written.** In the picture he approved (`docs/warehouse/pictures/ni-w4a-misprint-ar-1366.png`,
  3 Dec) both buttons are outlined; the build made «خليها علينا» (make it ours) dark. One tap on it moves the cost
  to us with no question and no Undo.

Known slip in the digest, seen again: line 31 gives the storekeeper's phone bar as «اليوم», «المخزن», «الإنتاج».
On screen it is «اليوم», «المخزن», «المزيد» (Today, Warehouse, More).

## How

Code: `src/`, `public/` and `server.js` are the live commit `13c7d58` (`git diff 13c7d58 HEAD` on them is empty).
Data: two fresh copies of the final golden data, my own server on port 4453, never the live site. Playwright
(Chromium), real clicks and taps only, waits of 60 s. Widths 360 × 780 (phone, touch) and 1366 × 800; Arabic, and
English where the finding is about English. Sign-ins: Management, Finance, Operations, Catalogue, Marketing and
the storekeeper. Where the report used one role, width or order, I used another when I could. Numbers were
measured once by me (`getBoundingClientRect`, page height, `scrollWidth` against `clientWidth`).
Scripts, logs and pictures: `/tmp/claude-0/s/648517087483/scratchpad/admin/x3/` (`a1` to `a4b`, `b1` to `b3`,
`shots/`). The server is stopped and the browser closed.

## The table

| id | The finding in one line | What I did | Verdict | The corrected statement | Severity now | Same as |
|---|---|---|---|---|---|---|
| WH-01 | The old «صرف» (Issue) still takes the blanks of made jobs, beside the hand-over slip, and the badge and home row push it daily. | Storekeeper and Management at 360: the tab says «صرف ٦»; the home row «٦ قطعة مدفوعة مستنية صرف للإنتاج · اصرف»; six cards under «على كارت الإنتاج». Storekeeper tapped «اصرف ١» on POD-1030, then «سجّل الصرف»: «✓ اتسجل الصرف: OUT-0008», no question. Operations then sent the job: the panel says «خامتها السادة اتصرفت قبل كده: مفيش حاجة تتحط على إيصال.» and the job went out with no slip. A job already at a printer (POD-1019) was issued too (OUT-0009). Read `src/warehouse-routes.js:985-1060`, `docs/no-inhouse/plan.md` §3.2, picture `ni-w3-out-ar-360.png` (W-93). | confirmed | The report names POD-1014; on fresh data the six cards are POD-1013 (×3), 1016, 1019 (two), 1029, 1030. No double count was found (after a slip the card leaves; after an issue the send has no slip). The harm is the other way: blanks reach a printer with no slip, so his rule "a house's mistake is charged to the house" cannot be applied to them. | high | none; the dark «اصرف» in VS-01 is this |
| WH-02 | After a send with a slip, three places disagree: the job row, «آخر الإيصالات» (latest slips), the tab's count. | Operations sent POD-1029 (360) and POD-1013 (1366) with the blanks block. Read the row at 1.5, 3 and 6 s and after a reload, as Operations and as Management. Storekeeper looked at the home, «صرف» and «المطابع والورش» (Printers & workshops). Read `public/js/admin-warehouse.js:43-52`. | confirmed with a correction | Two of three hold: the list shows the waiting slip as a done hand-over («تسليم لمطبعة أو ورشة … −١») while the card above says «مستني حسن يسلّمه» and the piece is still on the shelf; the tab has no count. Not seen: the job row keeping its shelf line (it reads «…، طباعة، برّه من النهارده · التفاصيل والملفات · استلمناها» at once). Missing from the report: the home has a to-do «⏳ إيصال اتعمل مع الإرسال، مستني يتسلّم · سلّم», and «صرف» drops by the slip's pieces. | medium | none |
| WH-03 | Nothing tells the storekeeper a job came back from a printer or workshop. | Full walk at 360: Operations sent POD-1029 with a slip, storekeeper tapped «سلّم», Operations tapped «استلمناها» then «سليمة ✓» (the order shows ready to ship). Then read the storekeeper's «اليوم», home, tab and list, and the server's answer. `src/warehouse-routes.js:404-477`. | confirmed | As written. After the order is ready to ship the slip is still open (1 piece "at the workshop", due 8 Dec); the home says «٢ قطعة بتوعنا عند المطابع والورش … و٠ ميعادهم لحد النهارده»; no row, no badge. The due-day count only starts on the slip's day. | high | none (earlier record: `process-stock-money.md` H5) |
| WH-04 | The returned piece's decision is far down two pages, has no picture, and «هالك» (waste) is one tap with no question. | Management at 360: measured the card on the «المخزن» home, tapped the «اليوم» card «مرتجعات مستنية قرارك», measured where it lands, then tapped «هالك». Also measured at 1366. `public/js/admin-warehouse-decide.js:341-361`. | confirmed with a correction | Position: y 1,852 at 360 (2.4 screens, not 3.6; the page opens at the top) and y 1,343 at 1366; on the «المخزن» home y 3,149 (4.0 screens). The card has a picture (64 px, the design's front). «هالك»: one tap, no question, the toast «✓ RT-0001: هالك» has no Undo, the card is gone; the server has no route to take it back. | high (for the one-tap «هالك»; the position alone is medium) | position part: BO-01 |
| WH-05 | A receipt, an issue, a supplies or packaging note, a house return and a customer return cannot be cancelled or edited. | Listed every write route in `src/warehouse-routes.js` and `src/roles.js`: cancel exists only for a transfer, a hand-over and a count. Storekeeper at 1366: read every button in «استلام», «صرف», «المطابع والورش», «التقارير»: none cancels or edits. In the walks, «✓ اتسجل الصرف» offered no Undo. `docs/warehouse/decisions.md` W-66 is the Warehouse chat's choice, not his words. | confirmed | As written. Severity is my call: nothing I saw is lost for good (a bill that does not match shows a difference to decide; a count can correct a shelf), but I did not test those ways round. | medium | none |
| BO-01 | On «الموافقات» (Approvals) the team's requests start 2.9 screens down, under the warehouse block; the chips filter only the team part. | Management at 360 and 1366: measured the headings, chips, first team card and first «وافق». Tapped the chip «الكل» at 1366 and counted cards before and after. | confirmed | Same numbers: first team card y 2,254 (360) and 1,649 (1366); chips y 2,194 / 1,599; the first card is «فرق مطبعة/ورشة … مش مستني قرار». «الكل» changed the team cards 4 → 12 and left the warehouse cards as they were. W-53 and W-71 put the cards on this page and say nothing of their order; no picture of the whole page was approved. | medium | WH-04 (position part) |
| BO-02 | The pause question tells a team member the product or coupon stops now; nothing changes until Management approves. | Catalogue at 1366 paused «تيشيرت كلاسيك»; Marketing at 360 paused the coupon FREESHIP (the report used 360 and Finance). Read the dialog, pressed the main button, read the toast and the row, asked the shop's product list. `public/js/admin-products.js:757-779`, `public/js/admin.js:3939`. | confirmed | As written. Product: «هيختفي من الموقع فترة…», button «إيقاف مؤقت»; then the toast «اتبعت للإدارة للموافقة…», the row «على الموقع · تعديلك مستني الإدارة», and the product is still in the shop. Coupon: «العملاء مش هيقدروا يستخدموه…», «وقّفه مؤقتًا»; then the row «شغال · مستني موافقة الإدارة · اسحب الطلب». The toast and the row put it right within seconds, so I rate it lower. Finance was not re-run. | medium | none |
| BO-03 | Each product keeps its own count of «القطع اللي في المخزن» (pieces in the warehouse), unrelated to the warehouse's blanks; at 0 the product leaves the shop. | Management at 1366 opened «كاب» (cap) in the editor, chose «عدد واحد للمنتج كله», typed 0, pressed «حفظ», then asked the shop. Read `src/catalog.js:255`, `src/app.js:4136`, the editor's texts. Searched the issues and the digest. | confirmed with a correction | It is off by default («من غير عدّ مخزون») and no product in the test data counts stock (the filter reads «المخزون قليل أو خلص (٠)»). When turned on it works as said: the product left the shop (404) with the note «متعلّم «على الموقع» بس العملاء مش شايفينه: مش ظاهر: المخزون خلص», while the blank «كاب سادة» is a separate item in «المخزن». The label «القطع اللي في المخزن» is what clashes with his rules. No decision of his and no open issue covers it: a question for him. | medium | none |
| VS-01 | «الإنتاج» rows carry up to three buttons, two filled; 28 filled buttons; the label wraps on three lines at 360; no button column at 1366. | Counted every button in the 23 job rows as Management and as Operations at 360 and 1366; measured the orange label and the x of each button. Read #251 and W-93. | confirmed with a correction | 32 filled buttons on the page as Management (27 orange, 5 dark), 25 of them in job rows; two filled in 5 of 23 rows only. Operations: 22, never two in a row, no «اصرف». The storekeeper has no such screen. The orange label is 3 lines in 5 rows and 2 lines in 4 at 360. «التفاصيل والملفات» sits at 9 different x at 1366. He approved "Buttons as now" for these rows (#251, 4 Dec). | medium | the dark «اصرف»: WH-01 |
| VS-02 | «اليوم» shows 18 equal cards in tints fixed by kind; «الأرقام» comes first at 1366; «مستني يتبعت» is 14 above and 9 in a card. | Management, Operations and Finance at 360 and 1366: counted the cards and tints, measured the page and «الأرقام». Read `public/js/admin-today.js:115-118`, `src/app.js:9780`, `src/stats.js:501`. | confirmed with a correction | 18, 13 and 10 are each role's full set, all live only because the test data holds every state (cards at zero fold away). Tints are fixed per kind (Management: 6 red, 7 amber, 5 plain). 3.64 screens at 360; «الأرقام» at y 158, 309 px high, at 1366. 14 against 9 is a counting fault: the line counts pieces not paid yet, the card and «الإنتاج» count paid ones (9 + 5 waiting for payment = 14). | medium | none |
| VS-03 | «المخزن › استلام» scrolls sideways at 360 in both languages; three English pages too. | Opened each page myself in fresh sessions, as Management, Finance and the storekeeper; measured the width, swiped, and found the element that sticks out. `public/js/admin-warehouse-in.js:446`. | confirmed with a correction | Arabic 360, Management and Finance: 453 px wide, the page lands shifted 92 px and the bottom bar is laid out wider than the screen. English 360, Management: 619 px. Cause: one line that does not wrap, «اتقرر النهارده …: المورد هيبعت الباقي», in the bill-matching table, present only when such a decision exists. The storekeeper's page is not wide. English: «الإحصائيات» 388 px at 360 and 1,455 at 1366 (one bold note); «التقارير» 1,512 at 1366 (the value table); the item card 388 at 360 for the storekeeper (the tag "waits for Management"), not for Management's first item. Arabic at 1366 is fine. | medium | none |
| VS-04 | On the card «فرق مطبعة/ورشة» the only filled button is the override «خليها علينا». | Management at 360 and 1366: read each button's style and place; tapped «خليها علينا» at 1366; compared with the approved picture `ni-w4a-misprint-ar-1366.png`. `public/js/admin-warehouse-decide.js:250-262`. | confirmed with a correction | Right, and more: in the approved picture both buttons are outlined; the build's is dark (`btn btn-dark`). One tap: no question, the toast «✓ WR-0002: ٢٨ ج.م. هالك علينا.» has no Undo, and the card leaves «الموافقات». I did not find where to change it back. | high | none |
| VS-05 | On an order waiting for payment the panel's strongest button is «سجّل إنه اتشحن» (mark shipped), which cannot succeed. | POD-1028 as Management (360, 1366), Operations (360, 1366) and Finance: read every button's style and state, then pressed «سجّل إنه اتشحن» and «سجّل إنه اتسلّم». | confirmed with a correction | The press is refused with a red line: «لسه ما خلصش: تيشيرت كلاسيك (في الانتظار). بيتشحن لما كل قطعة ترجع من المطبعة أو الورشة وتتفحص («سليمة ✓»).» It does not mention the payment. «سجّل تحويل وصل» is disabled until an amount is typed. Operations has no payment box: the shipping form is its only main action. Finance has no shipping form. Nothing is lost, so I rate it lower. | medium | none |

## Confirmed faults (broken behaviour, not design)

Each with the shortest way to see it on a copy with the golden data.

1. **«المخزن › استلام» is wider than a phone for Management and Finance** (VS-03). Management, 360, Arabic:
   «المخزن» → «استلام»: the page opens shifted and «المخزن» is cut. In English the page is 619 px wide. Cause:
   `small.in-waited` does not wrap (`public/js/admin-warehouse-in.js:446`).
2. **Three English pages are wider than the screen** (VS-03). Management, English: «الإحصائيات» at 360 and 1366;
   «المخزن › التقارير» at 1366. Storekeeper, English, 360: «الأصناف» → the first item.
3. **«اليوم» counts unpaid pieces as «مستني يتبعت» (waiting to be sent)** (VS-02). Management, 1366, «اليوم»: the
   «الأرقام» line says ١٤, the card below says ٩. `src/stats.js:501` has no payment filter; `src/app.js:9780` has.
   Prepayment only is his rule, so 9 is the right number.
4. **A slip not handed over yet is listed as a hand-over with −N, and the tab has no count** (WH-02). Operations
   sends POD-1029 with the blanks block; the storekeeper opens «المطابع والورش»: under «آخر الإيصالات» WS-0004
   reads «تسليم لمطبعة أو ورشة … −١» while its card says «مستني … يسلّمه».
5. **The old issue still takes a made job's blank, and the job then goes out with no slip** (WH-01). Storekeeper:
   «المخزن» → «صرف» → «اصرف ١» on POD-1030 → «سجّل الصرف». Operations: «الإنتاج» → send POD-1030: «مفيش حاجة
   تتحط على إيصال». The picture he approved (W-93, `ni-w3-out-ar-360.png`) has «صرف» for packing only and no
   «اصرف» on a made job.
6. **A slip stays open after its job is back and checked fine** (WH-03). After fault 4's send: storekeeper «سلّم»,
   Operations «استلمناها» → «سليمة ✓». The order is ready to ship; the storekeeper's list still says the piece is
   at the workshop until 8 Dec, and nothing asks him to count it.
7. **«خليها علينا» is built dark; the approved picture has it outlined** (VS-04). Management: «الموافقات», the card
   «فرق مطبعة/ورشة», beside `docs/warehouse/pictures/ni-w4a-misprint-ar-1366.png`.

Not faults, design or wording questions: WH-04 («هالك» with no question; the card's place), WH-05, BO-01, BO-02,
BO-03, VS-01, the rest of VS-02, VS-05.

## What I could not check, and why

- **WH-05:** whether a count or the bill's difference really corrects a wrong receipt or issue. I read the routes
  and the buttons; I did not walk those ways round. I did not open each old note's own page.
- **VS-04:** where Management can change the decision back after «خليها علينا». It is not on «الموافقات» or in
  «التقارير»; I did not look in the printer's or workshop's account or on the slip's page.
- **VS-03:** a real phone. In Chromium's phone mode the English page is 619 px wide but my swipe did not move
  `scrollX` (that mode pans the view instead; I did not measure the pan). The Arabic page did land shifted.
  Management's item card in English at 360 was not wide for the first item; the atlas flagged another item.
- **WH-02:** a stale job row in a second session left open during the send. In the sender's own session and after
  a reload the row is right.
- **BO-02:** Finance. Catalogue and Marketing were run; the code uses one text for every role.
- **BO-03:** the mode «عدّ لكل لون ومقاس» (per colour and size), and how many blanks of «كاب» were on the shelf at
  that moment.
- **WH-01:** money in the books after an issue with no slip. I read the stock and the screens only.
- Dark mode and widths between 360 and 1366: not part of these findings. The live site: never opened.
