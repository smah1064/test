# Check of the order's process map, before it is drawn for the owner

Task `2026-12-04-admin-panel`. Design QA reviewer, for the chief of staff, 4 Dec 2026.
The map checked: `docs/uiux/work/2026-12-04-admin-panel/study/process-order.md` (835 lines, written this morning
against commit `384824a`). The map itself is not edited; its corrections are in section F.

**How to read the sources.** "Today's code" is `src/` and `public/` at the live commit `13c7d58` (branch
`uiux/design-work` at `1ac0803` holds the same code; 63 code files changed since `384824a`). `app.js` is
`src/app.js`, `roles.js` is `src/roles.js`, `notify.js` is `src/notify.js`, `admin.js` is `public/js/admin.js`;
the `i18n…` and `admin-…` files are under `public/js/`. Line numbers are today's. W1 to W5 are the logs of my
five walks on a local copy: `/tmp/claude-0/s/648517087483/scratchpad/admin/process-check/walk.log`, `walk2.log`,
`walk3.log`, `walk4.log`, `walk5.log` (the scripts and 21 pictures sit beside them). Icons in front of labels
are left out of the quotes. Makers are written "printer or workshop" («المطبعة / الورشة»), never "supplier".

---

## A. Verdict, and what was tested

**Verdict: reliable after corrections.** The map's structure, its roles, its exceptions and its hand-offs are
right. It is not safe to draw from as it stands, because the releases of this morning (#257, #259, #260, #261,
all live at 08:27 Cairo) changed the middle of the flow: how our blanks leave with a job, how a spoiled blank is
charged, and what «المراجعة» ("Review") shows. Section B is the flow to draw.

**Counts.** 103 statements tested: 78 hold, 20 are out of date since this morning, 4 are wrong, 1 is unclear.
- The main line: all 15 lines of section 7, all 19 detailed steps of section 1, and 11 of the 20 "things that
  move" of section 2. Of these 45: 34 hold, 8 out of date, 2 wrong, 1 unclear.
- Exceptions: 20 of 28 (all ten the task names). 15 hold, 4 out of date, 1 wrong.
- Hand-offs: 16 of 16. 13 hold, 3 out of date.
- Section 5: 22 of 23 items. 16 hold, 5 out of date, 1 wrong.
- The 4 wrong rows are 3 facts: the number of things that message the team; the «لزقها لي» words (said twice);
  the number of open questions.

**How it was tested.**
- Code: each claim read again in today's code; `git show 384824a:<file>` where the two had to be compared.
- The running dashboard: a copy of the golden data on my own port (4445), 4 Dec 2026 between 12:35 and 13:20
  Cairo, stopped afterwards. Five scripted walks with real clicks, Arabic, 1366 px wide, signed in as
  Management, Operations (أحمد), Finance (سارة) and the storekeeper (حسن). One test blank was added (as
  Management, through the dashboard's own routes) so the send form had something to hand over. One job
  (POD-1016) was really sent by Operations with its slip, handed over by the storekeeper, and returned with one
  spoiled blank. The WhatsApp window was stopped before it left the machine; no email or WhatsApp was sent.
- The owner's decisions: `CLAUDE.md`; `docs/no-inhouse/plan.md` §1 and §2; `study/decisions-digest.md`;
  rows of `study/ledger-history.md` found by search (sections 2 and 3); the 4 Dec `owner-decisions.md`;
  `docs/warehouse/decisions.md` W-51, W-93 to W-99; the comments of issues #30, #120, #202, #240, #261 (read only).

### A1. The 15-line flow (the map's section 7)

| # | The map's line | Mark | The right statement | Source |
|---|---|---|---|---|
| 1 | Orders and pays in advance by Vodafone Cash or InstaPay; held 24 hours | holds | As said. The hold is a setting: 24 hours unless Management changed it (1 to 240). The test data uses 240. | `app.js:4896-4897`, `5290-5294`; W3 |
| 2 | Screenshot; Finance records what arrived; less waits, more is credit, nothing cancels | holds | As said. Add: an amount more than 5% over, typed by a team member, waits for Management in «الموافقات» ("Approvals") and the order stays unpaid meanwhile. | `app.js:5306`, `8590`; W3, W5 (POD-1026) |
| 3 | Operations reviews the design, before or after the payment | unclear | Only a design with a reason goes to «المراجعة»: a failed print check, a list of names, embroidery, a picture brought in, a licensed design, a warning the customer went past, 50 copies or more, a sample asked. Any other goes straight to «مستني يتبعت» ("Waiting to be sent") once paid. Paid ones are listed first. | `app.js:1383-1400`, `1613-1617`; `admin.js:4083-4084`; W2 |
| 4 | A paid, approved job waits; Operations picks, agrees a day, sends; several pieces on one DTF film | holds | As said. Add: sending a film works for Management only today (a fault, B4). | W2, W3, W4 |
| 5 | Our blank goes with the job; if they bring it, nothing leaves our shelf | holds | As said. It is now one step inside the send form (step 8 below). | W2, W4 |
| 6 | They never use the dashboard; we ask, and move the steps by hand | holds | As said. | W2 |
| 7 | Back and checked; fine goes on the shelf; a problem is made again at their cost unless Management says ours | holds | As said. | W2; `app.js:10150-10156` |
| 8 | Every piece on the shelf: pack, ship, mark delivered by hand | holds | As said. An order of one piece gets no shelf. | W2 |
| 9 | A problem can be reported from shipping until 7 days after delivery; the customer keeps the piece | holds | As said. | `app.js:474`; `i18n-help.js:19`; W3 |
| 10 | A piece that comes back: plain to stock, made waits for Management | holds | As said, and only for what the order took from our stock. | W3; `src/warehouse-routes.js:147` |
| 11 | Cancel until it ships; a team member's cancel waits; the refund is separate and nobody is reminded | holds | As said. | `app.js:6935`; `roles.js:177`, `179`; `admin-accounts.js:256`; W2, W5 |
| 12 | Only four things send the team a message | wrong | Five: a new order, a customer's new version, a rights request, a transfer to check, a customer's problem. The map's own section 4 says five. | `notify.js:447`, `482`, `506`, `536`, `568` |
| 13 | Where the work rests on memory | holds | As said. Add two: the storekeeper's «سلّم» ("Hand over") for a slip that waits, and telling Operations that a blank came back spoiled. | W4, W5 |
| 14 | Decided and not built: the slip with the send, the charge at once, the paid mark, the print words | out of date | All four are live since this morning. What is still not built is in F, item 13. | W2, W4, W5; issues #257, #259, #261 (closed) |
| 15 | Six questions are open | wrong | Four. One was already answered by his rule; one is not needed now (section E). | section E |

### A2. The 19 detailed steps (the map's section 1)

| Step | Mark | The right statement | Source |
|---|---|---|---|
| 1. Order placed | holds | As said. | `app.js:4896-4912` |
| 2. Screenshot | holds | As said. Uploading it does not move the hold's end. | `app.js:5399-5430` |
| 3. Finance records | out of date (one line) | As said, but the "wording to fix" is fixed: the message is «اتسجل: الطلب اتدفع ومستني يتبعت.» ("Recorded: the order is paid and waits to be sent"). Add: Finance has no «الإنتاج» ("Production") in its menu; its tile «تحويلات مستنية مراجعة» ("Transfers to check") opens «كل الطلبات» ("All orders"), then «افتح الطلب». | `i18n.js:2352`; W2, W3 |
| 4. Review | out of date | Each card shows «مدفوع» ("Paid") or «مستنية الدفع» ("Waiting for payment"); the list is «المدفوع الأول، وبعده الأقدم.» ("Paid first, then oldest"). The buttons are as the map says. | `app.js:1613-1617`; `admin.js:4083-4084`, `4099`; `i18n-admin-shell.js:202`; W2 |
| 5. The customer answers the proof | holds | As said: an approval or a refusal tells nobody. | `app.js:1637-1675` |
| 6. How the piece is made | holds | As said. | W1, W2 |
| 7a. The send | out of date | The form is inside the job's card. It now ends with the block «الخامة السادة اللي رايحة معاها» ("The blanks going with it"). The button reads «إرسال وتسليم الخامة السادة (…)» ("Send and hand over the blanks") for a sender who has the hand-over tick, and «إرسال مع إيصال الخامة السادة (…)» ("Send with the blanks' slip") for one who has not. The slip is checked before the message goes. By WhatsApp the server still records only "opened". | `admin.js:1274`; `app.js:12025-12028`, `12113-12117`; W2, W4 |
| 7b. A DTF film | holds | As said: Operations sees the button and gets 403 on a real click. Missing from the map: the list offers, already ticked, the pieces of unpaid and of cancelled orders; the send then refuses the whole film («الطلب ده اتلغى.») without naming the piece. | `roles.js:218`, `542`; `app.js:12198-12205`, `12313-12322`; W3 |
| 8. Our blanks go with the job | out of date | Today: (1) The slip is made with the send. A sender with the tick hands over at once. Without it the slip waits, and the storekeeper presses «سلّم». (2) The old way is still offered beside it: «اصرف» ("Issue") on the job's card and in «المخزن» → «صرف», which gives a made piece's blank to an Operations person. (3) A job done with no slip is flagged «اتسلّم للمطبعة/الورشة من غير إيصال» ("Handed over with no slip"), with «أكّد: اعمل الإيصال بعد كده» or «مش من رفنا». Our pieces left at a printer or workshop by a cancelled order are counted first for the next job there. | W4; `i18n-admin-warehouse.js:141-156`; `src/wh-noslip.js:8-20`; `docs/warehouse/decisions.md` W-96 to W-99 |
| 9. Following the job | holds | As said. | W2 |
| 10. The piece comes back | holds | As said. | W2, W4 |
| 11. Our blanks come back | out of date | The part is «المطابع والورش» ("Printers & workshops") and the note «استلام من مطبعة أو ورشة» ("Back from a printer or workshop"). A spoiled or missing blank is charged to the printer or workshop as the note is saved; nothing waits. Management can change it in «الموافقات»: «خليها علينا» ("Make it ours") or «كل قطعة لوحدها» ("Piece by piece"). | W5; `src/wh-house.js:22-27`; `i18n-admin-warehouse-ws.js:88`, `106`, `138` |
| 12. Our check | holds | As said. | W2; `app.js:10150-10165` |
| 13. A plain item | holds (code only) | As said; not seen on screen (no plain item was waiting in the test data). «اتصرف بدون إذن» ("Used without a note") now lists only pieces that never went to a printer or workshop. | `src/wh-noslip.js:11-13` |
| 14. The shelf | holds | As said. | W2 |
| 15. Packing | holds | As said, with the correction of E23. | W2 |
| 16. Shipping | holds | As said. | `app.js:6848`, `6869`, `6875`; W2 |
| 17. Delivered | holds | As said. | `app.js:474`; W2 |
| 18. After delivery | holds | As said. | E19 to E21 below |

### A3. The things that move (the map's section 2): 11 of 20

| Thing | Mark | The right statement | Source |
|---|---|---|---|
| 2. Payment | holds | As said. | W2, W3 |
| 5. Trip at a printer or workshop | holds | As said. | W2 |
| 7. DTF film | holds | As said. | W3 |
| 9. Hand-over, return, gap | out of date | A slip can also be «مستني يتسلّم» ("waiting to be handed over"). A gap is «عليهم» ("charged to them") at once; «مستني الإدارة» is only for gaps saved before today. | `i18n-admin-warehouse-ws.js:71`, `124-126`; W4, W5 |
| 10. Issue note; "used without a note" | out of date | As steps 8 and 13. | as there |
| 11. Shelf | holds | As said («الرفوف المستخدمة: ٢ من ٢٠»). | W2 |
| 12. Shipment | holds | As said: two marks only. | W2 |
| 13. Problem report | holds | As said. | W3 |
| 17. Approval request | holds | As said. | W3, W5 |
| 18. Customer return note | holds | As said. | W3 |
| 20. Management's gift | holds | The button «أضف هدية» seen for Management; not pressed. | W2 |

### A4. The exceptions (the map's section 3): 20 of 28

| # | Mark | The right statement | Source |
|---|---|---|---|
| E1. The money never arrives | out of date (one line) | The lapse is as said. Review now shows which orders are paid. | W3 (POD-1003); step 4 |
| E2. A screenshot, no money | holds | The box says «اتقال للعميل «لسه ما وصلش»» ("The customer was told"); nothing is sent. | W3 (POD-1025) |
| E3. Less than due | out of date (words) | As said. The hint now reads «…الطلب لسه مش هيتبعت لمطبعة أو ورشة، والعميل معاه {h} ساعة جديدة يكمّل.» | `i18n.js:2341`; W3 |
| E4. More than due | holds | As said. | W3, W5 (POD-1026) |
| E5. Late, or no screenshot | holds | As said: three buttons on a lapsed order. | W3 (POD-1003) |
| E6. Recorded by mistake | holds | «شيل التسجيل» seen, for Management. | W3 (POD-1022) |
| E8. Sent back to Review | holds (in part) | Allowed while waiting and while at a printer or workshop. The card's «في مشكلة في الملف ده؟» seen, not pressed. | `app.js:1712`; W2 |
| E9. A sample first | holds (the team's side) | «محتاج عينة» on the send form, «ضيف صورة العينة», «مستنيين نقول إن العينة تمام» seen. The customer's side not tested. | W2 |
| E10. Late at a printer or workshop | holds | As said; no message to the customer exists. | W1, W2; `notify.js` |
| E12. A problem at our check | out of date | The dialog is as said. Today a spoiled blank is charged to the printer or workshop at once, when the storekeeper records it on the return note. Still true: with no slip nothing records it; and the card's choice and the storekeeper's count are two separate records. After "1 spoiled" was saved, the job's row still read "out since today" and offered «اصرف ١» again. | W2, W5; `app.js:12128-12136` |
| E13. Blanks spoiled or missing | out of date | As step 11. | W5 |
| E14. No blank on our shelf | holds (code only) | As said. | `i18n-admin-warehouse.js:143` |
| E16. One piece holds the order | holds | As said («مستني ٦ قطع من يومين»). | W2 (POD-1008); `app.js:6875` |
| E17. Cancel | holds | The warning about the printer or workshop and the tick are on the form. | W2; `roles.js:177-178`; `app.js:6935`, `7139` |
| E19. Refund | holds | One total in «الحسابات», no list, no tile. | `admin-accounts.js:256`; `admin-today.js:113-118`; W2 |
| E20. A problem after delivery | holds | «اعملها تاني» asks nothing about who pays and says the blanks become our waste. | W3 (POD-1005) |
| E21. A piece comes back | holds | As said. | W3; `src/warehouse-routes.js:147` |
| E23. «لزقها لي» ("Stick it on for me") | wrong (in part) | The wrap's line does carry «لزقها لي على كوباية من نفس الأوردر» on the gather card, the packing list and the order's panel (it did at `384824a` too). What is missing: nothing on the glass's line, nothing says which glass, the tick is not saved, nothing records that it was done. | W2; `git show 384824a:public/js/admin.js`, lines 1747-1756 |
| E27. The hold ends while a screenshot waits | holds (code only) | As said. | `app.js:5399-5430`, `5767` |
| E28. The courier could not deliver | holds (in part) | Two marks only, seen. Sending again not tried. | W2 |

Not tested again: E7, E11, E15, E18, E22, E24, E25, E26.

### A5. The hand-offs (the map's section 4): 16 of 16

| # | Mark | The right statement | Source |
|---|---|---|---|
| 1. Customer → Finance | holds | As said. | W1, W3 |
| 2. Finance → Operations | out of date | Still no message. A design still in «المراجعة» now shows «مدفوع» and moves to the top. | W2 |
| 3. Operations → customer | holds | As said. | `notify.js:719` |
| 4. Customer → Operations | holds | As said. | `app.js:1637-1675` |
| 5. Operations → the printer or workshop | holds | As said. | W4 |
| 6. Operations ↔ storekeeper | out of date | The slip is made with the send. The storekeeper learns of it in «المخزن» → «مطلوب النهارده» ("To do today"): «إيصال اتعمل مع الإرسال، مستني يتسلّم» → «سلّم». The slip names the order and the printer or workshop. Still open: the old «اصرف» beside it; Operations is not told when the blanks were handed over. | W4 |
| 7. Printer or workshop → Operations | holds | As said. | W2 |
| 8. Printer or workshop → us → check | holds | As said. | W2, W4 |
| 9. Storekeeper → Management → the account | out of date | The gap is charged at once. Management is not asked; it can change it. The storekeeper's count does not reach the job's card. | W5 |
| 10. Check → whoever packs | holds | As said, with E23's correction. | W2 |
| 11. Shipping → courier → customer | holds | As said. | W2 |
| 12. A cancel | holds | As said. | W2, W5 |
| 13. A customer's problem | holds | As said. | W3 |
| 14. A returned piece | holds | As said. | W3; `admin-today.js:115` |
| 15. Anything that needs approval | holds | As said. | W3, W5 |
| 16. A job with no price | holds | As said. | `admin-today.js:117` |

### A6. Decided not built, built not decided (the map's section 5): 22 of 23

| Item | State today | Source |
|---|---|---|
| A1. The warehouse side of "no printing in house" | **Out of date: mostly built** (#261). Seen built: the blanks on one slip with the send (1), who hands over shown on the form (2), the slip going to the storekeeper when the sender has no tick (15), done with no slip (7), the names of the tick and the part (15, 16), the charge at once (9). Built by the code and the issue's text, not looked at here: 4, 10, 12, 13. Not built: several jobs in one send (3: no `send-batch` route), the slip's picture with the WhatsApp message (5: the slip has its own «واتساب» button), «صرف» for packing only (8), one decision for the redo and the gap (9). | W4, W5; W-99 |
| A2. The printer or workshop pays for its mistake | **Out of date** in one half: the spoiled blank is charged at once, through the return note. Still needs a slip, and the card's choice does not record it. | E12 |
| A3. The paid mark in Review | **Built** (#257). | W2 |
| A4. The print words | **Built** (#259). Four texts outside the approved 14 still speak of printing: «مدفوع · مستني الطباعة», «مدفوع · بيتطبع دلوقتي» (`i18n-admin-warehouse-out.js:14-15`), «وافق على الطباعة» (`i18n-review.js:139`), «مفيش حاجة اتطبعت» (`i18n.js:2361`). | W2, W3 |
| A5. Sales and profit only once paid | **Built** (#260, commit `b7cb117`). Not checked by sight. | issue #260 |
| A6. A returned made piece whose blank was not ours | Holds: still refused. | `src/warehouse-routes.js:147` |
| A7. Paying by card | Holds. | `app.js:4896` |
| B1. A cancelled order's made pieces "can be sold again" | Holds: the tick is on the form. | W2; `admin.js:3387`; `i18n.js:1446` |
| B2. Editing guards go by status | Holds for sending back to Review; the file-swap guard not read again. | `app.js:1712` |
| B3. A remake after a customer's report is always our waste | Holds. | W3 |
| B4. Sending a film is Management-only by accident | Holds: 403 on a real click as Operations. | W3; `roles.js:542` |
| B5. The hold runs while a screenshot waits | Holds. | E27 |
| B6. Credit the customer cannot reach | Not tested. | — |
| B7. «ما وصلش» says the customer was told | Holds. | W3 |
| B8. «لزقها لي» | **Wrong in part**, as E23. | W2 |
| B9. A refusal of a proof tells nobody | Holds. | `app.js:1637-1675` |
| B10. A refund due tells nobody | Holds. | E19 |
| B11. An undelivered parcel has no state | Holds. | W2 |
| B12. No message for a late order | Holds. | E10 |
| B13. A film is followed piece by piece | Holds: the screen lists jobs one by one. | W2 |
| B14. No "packed" state | Holds. | W2 |
| B15. A hand-set "paid" with no amount | Holds: the row is still there. | `roles.js:172` |
| B16. Two older documents are overtaken | Holds. | `docs/no-inhouse/plan.md` §2 |

### A7. Seen on the way: faults on the built dashboard that the map does not have

These are in the main chat's or the Warehouse chat's code. The chief of staff decides what to do with them;
passing anything to the main chat needs the owner's OK. The UX designer carries the design side into the picture.

| # | Where | The problem, and what it should be | Severity |
|---|---|---|---|
| 1 | «فيلم DTF», the list of pieces, Management, Arabic, 1366 px | It offers, already ticked, pieces of an unpaid order (POD-1025) and of a cancelled one (POD-1003). The send then refuses the whole film with «الطلب ده اتلغى.» and names no piece. The list should hold only paid orders that are not cancelled. `app.js:12313-12322` against `12198-12205`; W3 | medium |
| 2 | «الإنتاج», a job's row, Management | Two ways to move our blank for one job: «اصرف ١» on the row and the slip in the send form. A job already at a workshop still offers «اصرف ١» (POD-1012). After the storekeeper recorded a blank as spoiled, the row of that job (still out) offered «اصرف ١» again and said nothing of the spoiled blank (POD-1016). Decided: one way (W-93, proposals 8 and 9). W1, W5 | medium |
| 3 | «اليوم», Management | «مستني يتبعت» has two numbers on one screen: ١١ in the «الأرقام» card and ٦ in the tile. One name, one number; or two names. W4 | medium |
| 4 | The order's panel, the payment box, Management | «الطلب مستني يتبعت. ميعاد التوصيل بيتحسب من الدفع…» shows on an order whose pieces are all finished (POD-1017) and on a delivered one (POD-1002). It should stop once nothing waits to be sent. W2, W3 | low |
| 5 | The order's panel, Operations | It says «الدفع: تحويل مستني مراجعتك» ("a transfer waiting for your check") to a person who cannot check it. W2 | low |
| 6 | «الإنتاج» against «كل الطلبات» | The same order (POD-1026) reads «تحويل للمراجعة» in one and «مستني موافقة الإدارة» in the other. One state, one pill. W2, W3 | low |

### A8. Not checked

- Nothing at 360 px, nothing in English, no dark setting: this was a check of the process, not of the look.
- No real email or WhatsApp (the local copy has no keys; the WhatsApp window was stopped).
- The customer's pages: their texts were read in the code, not walked.
- A plain item, a work plan in parts, a kids' book, a gift, a second send, a full shelf: not walked.
- The money side (a printer's or workshop's invoice, the books) and the stock side beyond the slip: the other two maps.
- #260 (sales and profit) by sight. Whether my message selector missed a short message after a save: I do not claim "no message was shown" anywhere.
- The test blank I added has no cost, so the charged gap showed 0 EGP; the amounts were not checked.

---

## B. The flow as it should be drawn

Sixteen lines. Lines 2 and 3 (the money) and lines 4 and 5 (the design) run side by side; a job is sent only
when both are done. The printer or workshop never opens the dashboard.

| # | Who | Does what | Dashboard screen today | What the customer sees or gets |
|---|---|---|---|---|
| 1 | Customer | Orders on the site. Payment is in advance only, by Vodafone Cash or InstaPay. | Not on the dashboard. The order appears in «كل الطلبات» and in «الإنتاج» under «مستني الدفع» ("Waiting for payment"). | The order page says where to send the money and «الطلب محجوز {h} ساعة» ("We hold your order for {h} hours": 24 unless Management changed it). An email, if they gave one. |
| 2 | Customer | Sends the money outside the site and uploads a screenshot. | «اليوم» ("Today"): tile «تحويلات مستنية مراجعة» for Finance and Management. One WhatsApp message and one email go to Management's number and address. | «بنراجع التحويلات خلال ساعات قليلة» ("We check transfers within a few hours"). |
| 3 | Finance (or Management) | Checks the money on the phone, types what arrived and confirms. Full: paid. Less: the order waits for the rest. More: the extra becomes credit; more than 5% over waits for Management. Nothing by the end of the hold: the order cancels itself. | «كل الطلبات» → «افتح الطلب» → the payment box: «المبلغ اللي وصل», «سجّل تحويل وصل», «ما وصلش». «الموافقات» for the 5% case. | An email: paid, or part paid with what is left. The delivery day is counted from this payment. The piece reads «هنبدأ فيه قريب» ("Starting soon"). |
| 4 | Operations (or Management) | Reviews the designs that need a look (not every design), and approves, asks the customer for changes, or fixes the file. | «المراجعة»: «مستنية مراجعتك», paid orders first with the mark «مدفوع»; then «مستنية العميل». | An email with a proof to approve or the changes asked. With no email, the team sends the link by hand. |
| 5 | Customer | Approves the proof, refuses it, or sends a new version. | A new version comes back to «المراجعة» and Management gets a message. An approval or a refusal tells nobody. | The proof page. |
| 6 | Operations (or Management) | Takes a paid, approved job, picks the printer or workshop, agrees the day with them by phone, and sends the files by WhatsApp or email. Our blank goes on a hand-over slip made in the same step. If they bring the blank, nothing leaves our shelf. | «الإنتاج» → «مستني يتبعت» → «إرسال للمطبعة/الورشة» → «الخامة السادة اللي رايحة معاها» → «إرسال وتسليم الخامة السادة» or «إرسال مع إيصال الخامة السادة». | The piece reads «بنجهّزه» ("Being made"). |
| 7 | Storekeeper | Hands the blanks over when the sender could not: one press on the slip that waits. | «المخزن» ("Warehouse") → «مطلوب النهارده»: «إيصال اتعمل مع الإرسال، مستني يتسلّم» → «سلّم». | Nothing. |
| 8 | Operations (today: Management only) | DTF pieces of several orders go together on one film to a DTF printer. When the film is back, each piece's pressing is sent to a workshop as in line 6. | «فيلم DTF» → «ابعت الفيلم للمطبعة». | «بنجهّزه». |
| 9 | Operations | Follows the job: asks them on WhatsApp, moves the job's steps by hand, reminds them when late, looks at the photo of the first piece when a sample was asked. | «عند المطابع والورش» ("At printers & workshops"): «اسألهم», «غيّر المعاد», «ضيف صورة العينة». Tiles «متأخرة عند المطابع والورش», «عينات وصلت». | Nothing, also when the job is late. |
| 10 | Operations, then the storekeeper | Operations takes the piece in. The storekeeper counts our blanks that came with it: good, spoiled, missing, unused. A spoiled or missing blank is charged to the printer or workshop at once; Management can make it ours. | «استلمناها» ("It came back") on the job. «المخزن» → «المطابع والورش» → «استلام من مطبعة أو ورشة». «الموافقات» → «خليها علينا». | Nothing. |
| 11 | Operations | Checks the piece against the approved design. Fine, or a problem: made again at the printer's or workshop's cost unless Management says the mistake was ours; then back to line 6. | «الإنتاج» → «رجعت ومستنية الفحص» ("Back, to check"): «سليمة ✓» or «فيه مشكلة: يتعاد». | «جاهز، وبنغلّفه» ("Ready, packing") when fine. |
| 12 | Operations | Puts the finished piece on the order's shelf; the dashboard names the shelf. A plain item with nothing to make comes straight here. | «الإنتاج» → «تجميع وشحن الطلبات» ("Gather and ship"). Tiles «طلبات جاهزة للشحن», «طلبات مستنية قطعة». | Nothing new. |
| 13 | Operations | When every piece is there: packs with the packing list (a «لزقها لي» wrap is stuck on its glass here, by us), books the courier outside the dashboard, types the courier and the tracking number, marks it shipped. | «قائمة التعبئة», then «سجّل الشحن (شركة ورقم التتبع)» → «سجّل إنه اتشحن». | The email «طلبك في الطريق» ("On its way") with the tracking number. With no email, the team sends it by WhatsApp or phone. |
| 14 | Operations | Marks the order delivered by hand, once we hear it arrived. | The order's shipping box: «سجّل إنه اتسلّم». | From shipping until 7 days after this mark they can report a problem. |
| 15 | Customer, then Operations; Finance or Management for money | A problem report with photos. We answer, make the piece again, or give money back. The customer keeps the faulty piece. | «مشاكل العملاء» ("Customer problems"): «رد على العميل», «اعملها تاني», «رجّع فلوس», «اقفلها من غير إجراء». | The answer on the order page and by email; a new piece is shipped on its own. |
| 16 | Whoever takes returns, then Management | A piece that comes back: a plain one returns to stock; a made one waits for Management, kept as «منتج جاهز (مرتجع)» ("Ready-made, returned") for a matching paid order or a gift, or written off. | «المخزن» → «استلام» → «مرتجع من عميل». Tile «مرتجعات مستنية قرارك»; the decision is in «الموافقات». | Nothing by itself. |

---

## C. When something goes wrong

Line numbers are section B's. "Not walked" means read in the code only, or not tested again.

1. **Paid less** (line 3). Finance records the amount as it is. The order stays out of production; the customer
   gets an email and a fresh hold counted from the first payment. Completed: on as paid. Never completed: the
   order cancels itself and the part paid becomes the customer's credit.
2. **Paid more** (line 3). Up to 5% over: paid, and the extra is credit. More than 5% over, typed by a team
   member: it waits for Management in «الموافقات»; the order stays unpaid and its hold keeps running.
3. **The money never arrives** (after line 1). Nobody acts. One reminder email 6 hours before the end, then
   the order cancels itself; the customer sees «الطلب اتلغى» and «اطلبه تاني» ("Order again"). It ends there.
4. **A screenshot, but no money** (line 3). Finance presses «ما وصلش» ("Not received"). The order waits until
   the hold ends. Nothing is sent to the customer; their page says «مالقيناش التحويل لسه». Then 3.
5. **Money with no screenshot, or late** (line 3). Finance records it from the same box. If the order already
   cancelled itself: «رجّع الطلب وسجّل التحويل» brings it back as paid, or Management alone saves it as credit.
   Someone must recognise the sender.
6. **The screenshot waits and the hold ends** (between lines 2 and 3). The order cancels itself like any
   unpaid one and the customer gets the cancel email. Finance must find it and bring it back (5). Question 1.
7. **An amount typed wrong** (line 3). It cannot be corrected. Management alone presses «شيل التسجيل»; the order
   waits for its money again with a fresh hold.
8. **Changes to the design** (lines 4 and 5). Operations asks, or the customer refuses the proof; the customer
   edits and sends again; back to line 4. No reminder goes to a customer who does not answer. (Not walked.)
9. **A sample first** (lines 6 to 9). The printer or workshop sends a photo of the first piece outside the
   dashboard; Operations adds it and answers. «استلمناها» stays grey until the sample is fine.
10. **Late at a printer or workshop** (line 9). It shows on «اليوم» and on the job. Operations reminds them and
    can change the day. Nobody tells the customer. Question 4.
11. **A problem at our check** (line 11). «فيه مشكلة: يتعاد»: the reason, and who pays (the printer or workshop
    by default; "ours" only by Management). The job returns to line 6 and is sent again by hand; the second
    trip is free at the same printer or workshop.
12. **Our blank spoiled or missing there** (line 10). The storekeeper records it; it is charged to them at once;
    Management can make it ours. It is not joined to 11: Operations is not told.
13. **No blank on our shelf** (line 6). Never a stop: it is issued anyway and goes on the buying list. (Not walked.)
14. **One piece holds the order** (line 12). The order waits on its shelf and says since when. No part shipment.
15. **Cancelled** (any line before 13). Operations or Management, with a reason; a team member's cancel waits
    for Management. Paid: Finance must refund (16). At a printer or workshop: we phone them to stop, and the job
    stays on «عند المطابع والورش» until «استلمناها». A piece already made: question 2. The customer has no
    cancel button.
16. **Refund** (after a cancel, or from a problem report). Finance records it in the order's panel; a team
    member's refund waits for Management; the money is sent outside the dashboard; the customer gets an
    email. After a cancel nobody is told that a refund is due.
17. **A customer's problem after delivery** (line 15). Management's number gets a message. Operations answers,
    makes it again (back to line 6; today always at our cost), or closes it; Finance or Management gives
    money back.
18. **A piece comes back** (line 16). Recorded in «المخزن», only for what the order took from our stock. Plain:
    to stock. Made: Management decides. A kept piece can fill a matching paid order, which then skips lines 6
    to 11.
19. **The courier could not deliver** (after line 13). There is no state for it: the order stays "shipped",
    then shows late. It can only be recorded as a return (18). Question 3. (Sending again not walked.)
20. **Sent back to Review after the customer approved** (lines 6 to 9). Operations, from the job's card, also
    while the job is out; they must tell the printer or workshop to stop, by phone. Back to line 4. (Not walked.)

---

## D. Hand-offs

The system messages the team for five things only, always to Management's one number and one address: a new
order, a customer's new version, a rights request, a transfer to check, a customer's problem. Everything else
is a number on a screen. A person who is only a storekeeper gets no tiles on «اليوم»: his list is «المخزن» →
«مطلوب النهارده».

| # | From → to | What passes | How the next person learns of it | What rests on memory, or is outside |
|---|---|---|---|---|
| 1 | Customer → Finance | The transfer and its screenshot | The message to Management. Finance: tile «تحويلات مستنية مراجعة», which opens «كل الطلبات». | The money is on the phone. A transfer with no screenshot must be recognised. Checking before the hold ends. |
| 2 | Finance → Operations | A paid order | No message. The job appears in «مستني يتبعت»; a design still in «المراجعة» shows «مدفوع» and moves up. | Nothing says "just paid". |
| 3 | Operations → customer | A proof, or changes asked | Email only. With no email the team copies the link. | Chasing a customer who does not answer. |
| 4 | Customer → Operations | The answer | New version: a message, and back in «المراجعة». Approval: no message; the job appears in «مستني يتبعت» once paid. Refusal: no message; it stays under «مستنية العميل». | A refusal looks like waiting. |
| 5 | Operations → printer or workshop | The job: files, count, day | The message: an email the server sends, or a WhatsApp message the person must send. | Agreeing the day by phone. Pressing send in WhatsApp. Telling them what was wrong, or to stop. |
| 6 | Operations → storekeeper | Our blanks for the job | The slip made with the send: «إيصال اتعمل مع الإرسال، مستني يتسلّم» → «سلّم». It names the order and the printer or workshop. | Operations is not told when the blanks left. The old «اصرف» is still offered beside it. |
| 7 | Printer or workshop → Operations | Progress, the sample, "ready" | Nothing arrives by itself. We ask and move the steps. Tiles «متأخرة عند المطابع والورش», «عينات وصلت». | Asking. Moving the steps. |
| 8 | Printer or workshop → us | The made piece | «استلمناها», pressed by whoever takes it in; then the tile and the group «رجعت ومستنية الفحص». | Who collects it. A film's pieces, one by one. |
| 9 | Storekeeper → their account | Blanks back, and the gap | The return note charges the gap at once. Management sees it in «الموافقات» as "not waiting" and can change it. | Operations is not told a blank was spoiled: the job's row does not change. |
| 10 | Check → whoever packs | A finished piece and its shelf | The shelf is named once; then the order's card in «تجميع وشحن الطلبات» and the tile «طلبات جاهزة للشحن». | «لزقها لي»: only words on the wrap's line. "Packed" has no state. |
| 11 | Shipping → courier → customer | The parcel | The customer: the email, or nothing with no email. The team: nothing comes back from the courier. | Booking and the label. Learning it arrived, or came back. Pressing «سجّل إنه اتسلّم». |
| 12 | A cancel: Operations → Management → printer or workshop → storekeeper → Finance | An order to stop, then money to give back | The cancel waits in «الموافقات». The shelf to empty shows in «تجميع وشحن الطلبات». A job still out stays marked on «عند المطابع والورش». | Phoning them to stop. Finance is told nothing of the refund due. |
| 13 | Customer's problem → Operations → Finance or Management | A report with photos | The message to Management. Tile «مشاكل من العملاء» for Operations, Finance and Management. | A team member's refund waits for Management. |
| 14 | Returned piece → Management | The piece, and the decision | Tile «مرتجعات مستنية قرارك», Management only. A kept piece is offered on a matching job by itself. | Nobody is told a kept piece exists until a matching order comes. |
| 15 | Anyone → Management → back | An action that needs approval | Management: tile «موافقات مستنياك» and the menu count. The asker: «طلباتي للموافقة» ("My requests"). | No message either way. |
| 16 | Operations → Finance | A job sent with no price | Finance's tile «شغل من غير سعر». | The rest is the money map. |

---

## E. Questions for the owner

Searched for an answer to each: `CLAUDE.md`; the ledger's sections 2 and 3; `study/decisions-digest.md`; the
4 Dec `owner-decisions.md`; the approved payment record of 28 Nov; `docs/warehouse/decisions.md`; the comments
of #30, #120, #202 and #240. Before any of the four below goes to him, the chief of staff checks that no other
chat has asked it since.

### Kept: four

1. **A customer paid and uploaded the screenshot, but we did not check it before the hold ended.** Today the
   order cancels itself and the customer gets a "cancelled" email. Should the order wait for Finance's answer
   instead? **Recommendation: yes.** The customer did their part; the clock starts again only if Finance
   answers «ما وصلش». (The map's question 3. Not answered: his decision of 28 Nov is a 24-hour hold "for now"
   and transfers checked "within a few hours".)
2. **An order is cancelled after one of its pieces was already made.** Should that piece wait for your
   decision, like a piece a customer sent back (keep it for a matching order or a gift, or write it off), and
   should the old tick on the cancel form, «القطع اللي اتعملت ترجع الرف كمان (ينفع تتباع تاني)» ("…they can be
   sold again"), go? **Recommendation: yes.** (The map's question 2. Not answered: his decision of 3 Dec, as
   recorded on #202, covers "a made item a customer sends back"; this piece never left us.)
3. **The courier could not hand a parcel over (nobody home, a wrong address) and it comes back to us.** Should
   we send it again once at our cost, after reaching the customer, and bring a second failure to you (give
   the money back, or try again)? **Recommendation: yes.** (The map's question 4. One part is already decided: a
   made piece "refused at the door" is a returned piece (his answers of 3 Dec, as recorded on #202). The
   second trip and when to stop are not answered.)
4. **We know an order will miss its promised day.** Should the dashboard give the team a ready message to
   tell the customer, as soon as we know? **Recommendation: yes.** Today the customer finds out alone. (The
   map's question 5. Not answered: N-5 only keeps the promised days.)

### Dropped: two

- **The map's question 1: a remake after a customer's report, when the fault is the printer's or workshop's.**
  Already answered by his rule: "A house's mistake is charged to the house by default" (`CLAUDE.md`, 3 Dec);
  N-3: "The printer or workshop pays by default… Management can switch one case to 'our loss'"
  (`docs/no-inhouse/plan.md:17`); ledger row 91; #240, comment of 3 Dec 22:28 Cairo: "Remakes: the printer or
  workshop pays by default". What is left is not a question but a gap to draw: «اعملها تاني» in «مشاكل العملاء»
  asks the same «على حساب مين؟» as the check does. He says yes or no to that picture.
- **The map's question 6: a customer's order sent to someone else as a gift.** Not answered, and not needed
  now: the map itself recommends doing nothing, and nothing in the team's work depends on it. The only record
  is that such a gift is paid by the sender (`CLAUDE.md`, the prepayment rule). It should not be put to him.

The map's own list "not asked, because already answered" holds as far as I checked it: delivered is marked
by hand (#93, 30 Nov); the customer keeps a faulty piece; express is 2 working days; Finance confirms
payments ("Finance role is enough", #68); the 5% rule; no stock jobs; «لزقها لي» is ours at packing.

---

## F. Corrections for the map's author (the UX designer)

Each is a change to `study/process-order.md`. Severity is for the picture the owner will confirm.

| # | Where in the map | What to change | Severity |
|---|---|---|---|
| 1 | The header, and every `file:line` | The map is against `384824a`; today's code is `13c7d58`. Every line number moved (for example `PAY_WAYS` `app.js:4871` → `4896`; the 5% limit `5280` → `5306`; the fall to "Management only" `roles.js:534` → `542`). Run the reference check again. | medium |
| 2 | Step 8; section 4 hand-off 6; section 2 thing 10 | Rewrite for today, as A2 step 8 and A5 row 6: the slip with the send, the storekeeper's «سلّم», done with no slip, and the old «اصرف» still beside it. | high |
| 3 | Step 11; E13; hand-off 9; thing 9 | A gap is charged to the printer or workshop as the return is saved; Management can make it ours («خليها علينا»). The names: «المطابع والورش», «استلام من مطبعة أو ورشة». | high |
| 4 | E12; section 5 A2 | The spoiled blank is charged at once through the return note. Keep: nothing with no slip; the card's choice and the storekeeper's count are two records, and Operations is not told. | high |
| 5 | Step 4; hand-off 2; E1; section 5 A3 | Review shows «مدفوع» / «مستنية الدفع» and lists paid first. | high |
| 6 | Step 7a | The send form's new block and the two names of its button; the slip is checked before the message goes. | medium |
| 7 | Step 7b | Add: the film list offers pieces of unpaid and cancelled orders, and the send refuses the whole film. | medium |
| 8 | Section 5 A1 | Say what is built and what is left: several jobs in one send, the slip's picture with the WhatsApp message, «صرف» for packing only, one decision for the redo and the gap. | high |
| 9 | Section 5 A4, A5 | Built. List the four print texts that are left (A6 above). | low |
| 10 | E23; section 5 B8; step 15 | The wrap's line carries the words on the gather card, the packing list and the order's panel. Say what is really missing: the glass's line, which glass, a saved tick. | medium |
| 11 | Step 3; E3 | Take out "wording to fix"; quote today's hint. Add Finance's way in («اليوم» → «كل الطلبات»), since Finance has no «الإنتاج». | low |
| 12 | Section 7, line 12 | Five things message the team, not four: add the rights request. | medium |
| 13 | Section 7, line 14 | Replace with what is still not built: several jobs in one send; the slip's picture with the WhatsApp message; one way to move a blank; one decision for the redo and the gap; the printer or workshop charged for a remake after a customer's report; Finance told of a refund due. | high |
| 14 | Section 7, line 15; section 6 | Four questions, not six, as section E: drop 1 and 6; say in question 4 that a piece refused at the door is already a return (his answers of 3 Dec, #202). | high |
| 15 | Section 7, line 3 | Only designs with a reason are reviewed; the others go straight on once paid. | medium |
| 16 | Section 7, line 2 | Add: more than 5% over waits for Management. | low |
| 17 | Section 7, lines 5, 7, 13, 14 | Write "the printer or workshop", not "the house", in the lines the owner reads. | low |
| 18 | Step 13; thing 10 | «اتصرف بدون إذن» is now only for pieces that never went to a printer or workshop. | low |
| 19 | Section 7, line 1 | "24 hours, unless Management changed it." | low |
| 20 | Section 8 | The screens are now walked (this record, W1 to W5): cite it, and keep what is still not checked (A8). | low |
