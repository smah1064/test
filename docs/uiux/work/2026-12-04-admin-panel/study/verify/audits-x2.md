# Cross-check x2: the serious findings of three audits, tried again by a sceptic

Task 2026-12-04-admin-panel. Reports checked: `study/area-orders.md` (OR), `study/words.md` (WD), `study/day-office.md` (DF).
Checked: every finding of severity high and every finding of kind "fault": OR-01 to OR-05, OR-20, OR-27, WD-01 to WD-05,
DF-01 to DF-03 (15 findings).

How: my own copy of the final golden data on port 4452 (`/tmp/claude-0/s/648517087483/scratchpad/admin/x2/data`), Playwright with
real clicks, phone 360 × 780 unless said, Arabic unless said; the code read at today's commit of `uiux/design-work` (the
dashboard files are those of the live commit `13c7d58`). Scripts, logs and pictures:
`/tmp/claude-0/s/648517087483/scratchpad/admin/x2/` (`a1.js` … and `*.log`, `shots/`). Nothing in a picture is a real person's.

**Status: being written as the checks run. Rows marked "to do" are not checked yet.**

## 1. The findings, one by one

| id | the finding in one line | what I did | verdict | the corrected statement, if any | severity now | same as |
|---|---|---|---|---|---|---|
| OR-01 | Every paid order's payment box says «الطلب مستني يتبعت», shipped and delivered too; the date after «بيتحسب من الدفع:» is the delivery day | Management (mona), 360: opened 17 orders from the list (`a1.log`). Five I chose myself: POD-1001 (delivered), POD-1005 (delivered), POD-1002 (delivered, part refunded), POD-1006 (shipped), POD-1033 (shipped today). Also English as Finance on POD-1001 (`shots/a2-en-confirm-POD-1001-m360-en.png`). Code: `public/js/admin.js:2713-2714`, `i18n.js:2358` | confirmed with a correction | All five say «الطلب مستني يتبعت. ميعاد التوصيل بيتحسب من الدفع: {day}» under «تم التسليم» / «تم الشحن»: the line is drawn for every paid order that has a delivery day, whatever its stage (`admin.js:2714` has no test of the stage). The date is `delivery.by`, the delivery day (POD-1008: paid 28 Nov, line says «الجمعة، ٤ ديسمبر»). **Correction:** the report says "changes what he approved? no". It does: the sentence is card 4 row 4, his yes of 4 Dec, live as #259 (`../2026-12-04-owner-questions/ux.md:105`, `owner-decisions.md:37`). Before this morning it read «الطلب دخل قائمة الطباعة», a past event that stayed true; the new words state a present that stops being true once the job is sent. So: the words are his; showing them on a sent, shipped or delivered order is the fault. The date half is an unclear sentence, not a fault (the same sentence was in the picture he approved). | high (a false state on every shipped and delivered order, in a text approved this morning) | WD-01 (same line, same cause). Keep **WD-01**: it carries the approval mark. |
| WD-01 | The same: «الطلب مستني يتبعت» forever | as OR-01 | confirmed | The report's own statement stands, with its mark "changes what he approved: card 4 row 4, 4 Dec, #259". A fix that only hides the first sentence once the order's pieces are sent changes no approved word. | high | OR-01 |
| OR-02 | «سجّل إنه اتشحن» is the red main button on every unshipped order; the server refuses; unpaid orders show two red buttons; the four shipping fields (335 px) show in every state, greyed for Finance | Management: 12 unshipped orders measured (`a1.log`). Operations (ahmed) pressed the button on POD-1028 (unpaid), POD-1023 (in review), POD-1011 (two pieces at a printer), POD-1016 (paid, nothing sent) (`a2.log`, `shots/a2-ahmed-*`). Finance (sara) opened POD-1021. Code: `admin.js:2946-2957` | confirmed with a correction | The button is `btn-primary` (background `rgb(202, 61, 26)`) and live on all 12, at y 1,215 to 1,987 of a panel 715 px high. Pressed: POD-1028, 1011, 1016 answer beside the button «لسه ما خلصش: … بيتشحن لما كل قطعة ترجع من المطبعة أو الورشة وتتفحص» (the unpaid one is not told it is unpaid); POD-1023 first asks «لسه مفيش رقم تتبع. تسجّل إنه اتشحن برضه؟» and only after «أيوه» refuses with «الشغلانة دي لسه مش جاهزة للطباعة…» (a wasted question, and a "printing" word). Nothing was shipped. Shipping fields: 335 px on every order; Finance: all four disabled and no ship buttons. **Corrections:** "two red buttons" is Management's and Finance's view only, and the second, «سجّل تحويل وصل», is off (faded) until an amount is typed; Operations sees one. It is a design that follows #67 small call A ("all its real buttons", 29 Nov) and the built rule #245: a change to what he approved, as the report says, not a fault. | medium (a wasted tap and a refusal on most orders, every day; nothing is lost because the server refuses) | — |
| OR-03 | Two sets of stage words for one order: rows and panel «جديدة / قيد التنفيذ», chips and search «جاهزة للشحن»… | Management: read every chip, pressed each, read the pills of the rows it lists (`a1.log`). Finance at 360: header search «1021» and «1017», picked the result with a click (`a2.log`). Code: `admin.js:2646-2648`, `:2573`, `:3022`; `admin-order-filters.js:152-184`; `src/app.js:9733` | confirmed with a correction | Seen: chip «جاهزة للشحن ٢» lists POD-1021 and POD-1017, both rows say «قيد التنفيذ»; the search says «جاهزة للشحن» and the panel it opens says «قيد التنفيذ». Chips «اتشحنت ٤» / «اتسلّمت ٣» / «اتلغت ٢» list rows that say «تم الشحن» / «تم التسليم» / «اتلغى». **One more the report missed:** chip «مستنية العميل ١» lists POD-1009, whose row says «محتاجة مراجعة»: the row names the wrong side (the order waits for the customer, not for us). «جديدة ١٠» holds 4 unpaid, 1 waiting for Management, 3 paid with nothing sent and the remake POD-1013. | high (the row and the panel can name the wrong turn: ours instead of the customer's; "in production" for an order ready to ship) | WD-02, the order's part |
| OR-20 | English: the confirmation line runs together: «EGP 375 · confirmed by 4 · سارة Dec 2026» | Finance in English, 360: POD-1022 and POD-1001 (two other orders); read each character's place on the screen and looked at the picture (`a2.log`, `shots/a2-en-confirm-POD-1001-m360-en.png`). Code: `admin.js:2711`, `i18n.js:2356` | confirmed | Drawn left to right: «EGP 300 · confirmed by 2 · سارة Dec 2026, 5:30 pm» and «EGP 575 · confirmed by 21 · سارة Nov 2026, 12:05 pm»: the day jumps in front of the name whenever the name is written in Arabic. English only; the Arabic line is right. | low | — |
| OR-27 | Header search results at 360: the mobile loses its first digit and the stage pill is out of the box | Finance (sara), 360: searched «1021», «1017», «هدير»; measured each part of each result row (`a2.log`, `shots/a2-search-sara-1021-m360-ar.png`). Styles: `public/css/admin-shell.css:47-58` | confirmed with a correction | The result row is 346 px wide inside a results box 237 px wide (the box is as wide as the search field). The pill «جاهزة للشحن» sits at x −56 to 33, outside the box (its edge is at x 51) and partly outside the screen: it cannot be read unless the box is dragged sideways. The mobile starts at x 43 (name «نورهان عادل») or x 32 («هدير مصطفى»): **one digit is lost for the first, about three for the second**: it depends on the name's length. The picture reads «POD-1021 نورهان عادل 1000000107». | medium (the search is the fast way to an order; on a phone its answer hides the stage and shows a wrong mobile number) | — |
| OR-04 | to do | | | | | |
| OR-05 | to do | | | | | |
| WD-02 | to do | | | | | |
| WD-03 | to do | | | | | |
| WD-04 | to do | | | | | |
| WD-05 | to do | | | | | |
| DF-01 | to do | | | | | |
| DF-02 | to do | | | | | |
| DF-03 | to do | | | | | |

## 2. The real faults I confirmed (broken behaviour, not design)

(written at the end)

## 3. What I could not check, and why

(written at the end)
