# Cross-check x1: the serious findings of two audits, tried again

Task `2026-12-04-admin-panel`. Design QA reviewer, for the chief of staff, 4 Dec 2026 (afternoon, Cairo).
Checked: every finding of severity high and every finding of kind "fault" in `study/area-production.md` (PR-01 to
PR-06) and `study/day-ops.md` (DO-01 to DO-06). The reports are not edited; use this record beside them.

## Result

**12 findings checked. None is wrong and none failed to reproduce. 4 confirmed as written, 8 confirmed with a
correction.** No "not reproduced", no "wrong", no "he approved it", no "already built" (PR-04 overlaps two design
tasks in flight). The twelve are **nine problems**: PR-01 = DO-01, PR-06 = DO-02, PR-05 = DO-03 + DO-04.
Six of the nine are real faults (broken behaviour); three are design questions (PR-03, PR-04, DO-04).
By the task's scale, **three problems stay high** (PR-01, PR-02, PR-06); the other six are medium.

What to change before any of this is drawn for the owner (each is in the table):
- PR-03 says "nowhere can several pieces be ticked". «فيلم DTF» ticks several, and the report's example order is
  three DTF pieces. Do not use that sentence or that order as the "before".
- PR-04 says Operations "scrolls 11 screens or opens each piece". A chip and an «اليوم» card open the order's view
  in one tap, and that view lists every piece with who has it.
- PR-05 and DO-03 read as if the send form were placed far down the job card. The card opens at the form and is
  thrown back to its top: a fault, part of it new since #261 went live this morning.
- DO-01 says the film list "breaks prepayment today". The server refuses the send. The preview film is the part
  that carries unpaid work.
- PR-01 says the red message "covers the send button". Only when the button sits at the bottom of the screen.
- DO-04 is listed as a fault. The code does it on purpose: a design question.

## How

Code: `src/`, `public/` and `server.js` are the live commit `13c7d58` (`git diff 13c7d58 HEAD` on them is empty).
Data: two fresh copies of the final golden data (`x1/data` for scripts A and B, `x1/data2` for the walk C), my
server on port 4451, stopped at the end. Real taps at 360 × 780, real clicks at 1366 × 800, Arabic. Everything is
in `/tmp/claude-0/s/648517087483/scratchpad/admin/x1/`:
- **A** `a-read.js` → `a-read.log`: measurements that write nothing (both widths, Operations and Management).
- **B** `b-write.js` → `b-write.log`: the buttons pressed (B1 film as Operations, B2 film as Management, B3 ship,
  B4 the job card's scroll sampled every frame, the board after a reload).
- **C** `c-walk.js` → `c-walk.log`: the three-piece order POD-1010 from paid to shipped, as Operations on a phone.
- `texts/` (what each screen said), `shots/` (29 pictures; the ones cited below were looked at).
`app.js` = `src/app.js`, `roles.js` = `src/roles.js`, `stats.js` = `src/stats.js`, `admin.js` = `public/js/admin.js`;
the other `admin-…` files are in `public/js/`. Line numbers are today's. Each report's numbers were measured again once.
Severity scale used (the task's): high = it stops the work, loses money or stock, misleads a decision or breaks one
of his rules; medium = it costs time every day; low = it is untidy.

## The table

| id | the finding in one line | what I did | verdict | the corrected statement, if any | severity now | same as |
|---|---|---|---|---|---|---|
| PR-01 | «فيلم DTF» lists pieces of a cancelled order (POD-1003) and an unpaid one (POD-1025) as «في الانتظار», ticked; the send is then refused whole, without naming the piece; the red message covers the button | B2, Management, phone: sent as offered (5 of 5) → refused «الطلب ده اتلغى.»; unticked POD-1003 → refused «الطلب ده لسه ماتدفعش: علّمه مدفوع الأول.»; unticked POD-1025 → sent, film F2, POD-1010's three pieces. Pressed «شوف الفيلم PDF» with 5 of 5. Asked the preview by the API for three sets. Read `app.js:12313-12330`, `:12198-12205`, `:12396-12419`; `admin.js:171-174` | confirmed with a correction | All of it stands except the last clause. (1) The message covers the button only when the button sits at the bottom of the screen (the report's picture [68]); with the page at its end it does not (button at 550 to 594 px, message at 662 to 704 px; `shots/film-send-B2-1-all-five.jpg`). It stays about 6 s. (2) Added: the preview has no such check. «شوف الفيلم PDF» with the default ticks gave a 40 cm film; the three paid pieces alone are 29 cm; a film of only the cancelled and the unpaid piece is built too (3.79 in). So the film the screen offers by default carries work nobody paid for; only the dashboard's own send stops it. (3) Read in the code, not watched: a cancelled order's piece never leaves the list (its state stays "waiting") and the ticks live in the page's memory, so it is ticked again in every new session | high | DO-01 (keep PR-01) |
| PR-02 | After the last piece is checked «سليمة ✓» the card offers «سجّل الشحن», but the ship is refused «لسه ما خلصش…» from an old copy of the order; after a reload it ships | Another order, role and width first: B3, Management, 1366, POD-1018 (one piece). Then the report's way: C, Operations, 360, POD-1010. Watched the requests. Read `admin.js:107`, `:152-166`, `:3031`, `:3116-3123`, `:3190`, `:3201`; issue #245 | confirmed | Stands as written. It is wider than reported: (1) a one-piece order too: POD-1018, toast «طلب ١٠١٨ جاهز للشحن», card «✓ خلص», then «لسه ما خلصش: كروت دعوة (بيتعمل)…». (2) The whole order panel opened from «الإنتاج» is the old copy: POD-1010 showed «جديدة» and all three pieces «في الانتظار» after they were sent, received and checked; the refusal sat on screen with the message «طلب ١٠١٠ كمل: ٣ من ٣، جهّزه للشحن» (`shots/walk-ship-refused.jpg`). It tells the person to press «سليمة ✓», which was just pressed. (3) The page refuses by itself: no request reaches the server, which already has every piece done. (4) Waiting does not clear it (36 s, two refreshes). A reload clears it (and wipes the courier and tracking number just typed: both were typed again in the walk), and so does a visit to «كل الطلبات» and back. (5) It came with the fix of #245 (live 3 Dec, 22:56): before, the box asked «ship anyway?»; now it "saves nothing". «سجّل إنه اتسلّم» passes through the same check (read only) | high | none |
| PR-03 | Every action is one piece at a time: a three-piece order took 26 taps, 5 fields, 14 scrolls and three WhatsApp messages to one house; eight pieces about 52 taps; nowhere can several pieces be ticked | C: walked POD-1010 again on a fresh copy. Counted the ticks in «الإنتاج» and on the board (B4). Sent the same three pieces as Management through «فيلم DTF» (B2). Read `app.js:11981`, `:12180` | confirmed with a correction | The count stands: 26 taps, 5 of them typed fields, three WhatsApp tabs to the same printer; the next control was off screen 13 times in my walk (the report: 14); 31 with the refused ship, as reported. No tick anywhere in «الإنتاج» (22 rows) or on the board. But "nowhere" is wrong for DTF pieces: «فيلم DTF» ticks several and sends them as one film, one message, one day (pre-filled), and POD-1010 is three DTF pieces. Operations cannot press that send (PR-06), which is why the walk went piece by piece. For every other making method the sentence holds. "About 52 taps" for eight pieces is computed, not walked, and leaves out closing each card; counted like the 26 it is 61. The code line is `app.js:11981` (the report cites `:11946`). Sending several pieces at once is a new way of working: it goes to him as a question (the report's question 2), never as a fault | medium | DO-12, which is outside the twelve (medium in its own report; read, not walked; its counts per piece agree with my walk: 4 taps and one typed day a send, one WhatsApp tab a send, 2 taps a piece back). Keep PR-03 and fold DO-12 into it; DO-12's "no way to act on several at once" needs the same DTF correction |
| PR-04 | One order's pieces are spread over four groups; the order view is about 8 phone screens down; to see "what is next and who has it" for POD-1008 Operations scrolls 11 screens or opens each piece | A: measured «الإنتاج» at 360 (Operations) and 1366 (Management). Then tried three short ways: the chip «طلبات مستنية قطعة», the «اليوم» card of that name (B4), the order number on a row | confirmed with a correction | The spread and the distances stand: page 8,389 px (10.8 screens); «تجميع وشحن الطلبات» starts at 5,721 px (7.3 screens) and POD-1008's card at 6,528 px (8.4); POD-1008 is in «مستني يتبعت» (1 row), «عند المطابع والورش» (4), «رجعت ومستنية الفحص» (1) and its order card. At 1366: 5,046 px, the group at 3,330. The last clause is overstated. (1) The chip «١ طلبات مستنية قطعة» leaves only POD-1008's card, and that card lists all eight pieces with where each is and which printer or workshop has it since when. On a phone the chip is the last of nine, about 930 px off the screen to the side; at 1366 it is in view. (2) The «اليوم» card «طلبات مستنية قطعة» lands on the group's heading; POD-1008's card starts 936 px down that screen, under the two ready orders. (3) The order number on a row opens the order's panel in place, but it only says «خلص / بيتعمل / في الانتظار» per piece, with no printer or workshop: that is card 13 a. What no view gives together: the step at the printer or workshop, the lateness and the next button. The proposal changes the approved group order, as the report says, and overlaps card 13 a and 13 b (digest §6, §7): draw it with them | medium | none (overlaps card 13 a and 13 b, in flight) |
| PR-05 | The send form opens 976 px down the job card; the foot button with the send's name closes the form (typed values kept); the real send is a plain «إرسال» at the form's end | Other jobs than the reports': POD-1029 (Operations, 360), POD-1013 (Management, 1366) in A; POD-1016 (Operations, 360) in B4 with the card's scroll read every frame. Read `admin.js:1319-1330`, `:1292`, `:1407`, `:2169-2201` | confirmed with a correction | The numbers stand: the form's top is 977 px down the card at 360 (793 px at 1366); one press of the foot button and the form is gone, a second brings it back with the printer and the day kept. The cause is different. The card is built to open AT the form (`admin.js:1328`) and it does: 79 ms after the tap its scroll is 977. At 131 ms the blanks block of #261 gets its answer and redraws the card from its top (`admin.js:1292`): scroll 0 at 167 ms. So the first half is broken behaviour, new since this morning; the second half is built on purpose (`admin.js:1323`: "in the card, the button folds it"). The report's lines `1316-1318` are the warehouse slip; the fold is `1319-1330` | medium | DO-03 (first half) and DO-04 (second half): keep those two, drop PR-05 |
| PR-06 | Operations see the film form and «ابعت الفيلم للمطبعة» but are refused; the same DTF pieces also sit in «مستني يتبعت» with «إرسال», and nothing on their row says "goes on a film" | B1, Operations at 1366 (the reports used 360): «فيلم DTF» is in his menu, the button is live, one click. Then the three routes by the API as Operations. Read `roles.js:4-5`, `:195`, `:217-218`; `admin-roles.js:50`; `admin-today.js:104`, `:116`; `docs/no-inhouse/plan.md:18`, `:65-70` | confirmed with a correction | Stands: one click → «الدور بتاعك مش فيه الحاجة دي. اسأل الإدارة.», the list unchanged; as Operations the list answers 200, the preview film 200, the send 403. Two details. The row of a DTF piece says only «طباعة», but its card carries one line about a film, inside the method note: «نقل حراري DTF. اطبع ملف الفيلم المعكوس، أو ضيف القطعة لفيلم DTF مشترك.», with no link to «فيلم DTF». The rule is `roles.js:217-218` and the "not listed" rule at `:4-5` (the report cites `:534`). Nothing in the digest or the no-printing-in-house plan says who sends a film, so this is not an approved limit; the fix needs his answer (the reports' question 1) | high | DO-02 (keep PR-06) |
| DO-01 | The film's list holds pieces of an order that cancelled itself for not paying and of an unpaid order, all ticked («٥ من ٥ مختارة»); "breaks prepayment and nothing made without an order today" | As PR-01. Also read the list by the API on my copy and the two orders in the data: POD-1003 cancelled by the system, reason not paid; POD-1025 payment awaiting | confirmed with a correction | The list and the ticks stand (5 of 5: POD-1003 × 1, POD-1010 × 3, POD-1025 × 1). "Breaks prepayment today" is too strong: the server refuses to send a cancelled or unpaid piece (`app.js:12203-12204`), so none reaches a printer through the dashboard's send. What does go against the rule is the preview film, built with those pieces (PR-01, point 2) | high | PR-01 |
| DO-02 | Operations is offered the film and its send button (also the «اليوم» shortcut «جهّز فيلم DTF»), fills it and is refused at the end; nobody is told a film is waiting | As PR-06. On «اليوم» for Operations at 360 the shortcut is there (A); it is in no other role's shortcuts (`admin-today.js:113-118`) | confirmed | Stands. The refusal is a plain "no permission" (`code: noPermission`): nothing is kept and nothing reaches «الموافقات» | high | PR-06 |
| DO-03 | The form «لمين؟» starts about 800 px below the panel's top; choosing the house redraws the panel back to the top (885 → 0); 4,772 px of scroll per job at 360, 2,773 at 1366 | As PR-05. For each control: the card's scroll before, at the control, 120 ms and 800 ms after | confirmed with a correction | Wider, and it is a fault, not a "shorten". Every choice in the form throws the card back to its top, not only the printer or workshop: at 360 the printer (800 → 0), the day (1,476 → 0), each file tick (1,155 → 0); at 1366 the same (598 → 0, 1,085 → 0, 945 → 0) (`admin.js:1407`). And the card first opens at the form, then jumps to its top when the blanks block loads (PR-05). Scroll for one send, measured the report's way: 4,682 px for POD-1029 and about 4,000 px for each DTF piece of the walk at 360; 3,416 px at 1366 (POD-1013). The card is 3,185 px with 542 px in view at 360, as reported. The code means to keep the place (`admin.js:2196`) and to open at the form (`:1328`); two redraws "from the top" undo both | medium | PR-05, first half (keep DO-03) |
| DO-04 | The foot's main-coloured button «📤 إرسال للمطبعة/الورشة» does not send: it opens or closes the form | As PR-05, both widths (`shots/send-ahmed-360-3-after-foot.jpg`) | confirmed with a correction | The behaviour stands. The kind does not: it is not broken, the code does it on purpose (`admin.js:1323`). It is a design question, so it is not in the faults list below. The job card and its fixed foot are approved (#67 decision 2, 29 Nov); a proposal that makes the foot button the real send keeps both and changes only what the button does while the form is open: say so on the sheet | medium | PR-05, second half (keep DO-04) |
| DO-05 | The «اليوم» cards «عينات وصلت», «متأخرة عند المطابع والورش» and «معادها بعد معاد العميل» open «عند المطابع والورش» with whatever chip was pressed last; after «مستني تأكيد» the sample counted on the card is not on the screen | Both roles and widths, and another chip: Operations at 360 after «مستني تأكيد», Management at 1366 after «جاهزة للاستلام», each of the three cards (A); then after a reload (B4). Read `admin-today.js:44-47`; `admin.js:616-649`; `admin-house-jobs.js:557-564`, `:898-900` | confirmed | Stands, for Management too: after «جاهزة للاستلام», the card «١ متأخرة عند المطابع والورش» opens two ready jobs and no late one (`shots/do05-mona-1366-4-late-after-ready.jpg`). With no chip touched, or after a reload (it keeps the screen and forgets the chip), the board opens on «الكل» and the sample job is 2,735 px down at 360, 1,290 px at 1366. He approved cards that "open the filtered list" (#67 body, 29 Nov), so the fix restores what he approved. Two cautions for it: the board's chip «متأخر (٤)» also holds the three jobs "after the customer's day" while the card says «١» (PR-07), and there is no chip for «معادها بعد معاد العميل» alone | medium | none (DO-07 is the same pattern for another card, not checked here) |
| DO-06 | Two numbers for «مستني يتبعت» on «اليوم»: «١٤» in the «الأرقام» line, «٩» on the card (the line counts unpaid pieces) | A: Operations at 360 and Management at 1366, and the answer behind the screen (`counts.toMake` 9, `numbers.now.toSend` 14). Counted the data. Read `stats.js:481-503`, `app.js:9780` | confirmed | Stands, for Management at 1366 too: the «الأرقام» card says «١٤ مستني يتبعت», the card under «محتاج منك دلوقتي» says «٩», and so does the chip in «الإنتاج». 14 = 9 paid pieces not sent + 5 pieces of unpaid orders (POD-1022, 1025, 1026, 1027, 1028). The same card's «٢٤ طلب مفتوح» counts those five orders too. #260 (this morning) took unpaid orders out of sales, costs and profit, not out of these counts; the no-printing-in-house plan says this card "follows the same split" as «الإنتاج» (`docs/no-inhouse/plan.md:62`), so 9 is the number meant | medium | none |

### Why these severities

- **High, PR-01 (with DO-01):** as offered, every film is refused while one cancelled or unpaid DTF piece is in the
  list, and the refusal does not say which; the preview film carries unpaid work (prepayment; nothing made without
  an order).
- **High, PR-02:** a finished order cannot be shipped from the screen where it was finished, and the reason shown is
  untrue. Shipping is the last step of every order.
- **High, PR-06 (with DO-02):** the film is the approved way to send DTF work (N-4, 3 Dec). Today only Management can
  press it, while the dashboard gives it to Operations as a daily shortcut and refuses him at the last press, with
  nobody told. Weigh this: Operations can still send each DTF piece alone (the walk did, three times), so DTF work
  is slowed and sent the long way, not stopped outright.
- **Medium, DO-03, DO-04, PR-03, PR-04, DO-05, DO-06:** nothing stops and nothing is lost. DO-03 costs about five
  phone screens of scroll on every send, the most repeated job; DO-05 and DO-06 confuse at every visit to «اليوم».
  The reports rated these high on the brief's scale ("stops or misleads a daily job"); on the task's scale they
  are daily time costs.

## Confirmed faults (broken behaviour, not design), with the shortest way to see each

1. **PR-02. A finished order cannot be shipped from «الإنتاج».** «الإنتاج» → «سليمة ✓» on the last piece of an order
   (one piece is enough: POD-1018 in the test data) → «سجّل الشحن» on its card → «سجّل إنه اتشحن»: «لسه ما خلصش…».
   A reload, or a visit to «كل الطلبات», lets it ship.
2. **PR-01 (= DO-01). «فيلم DTF» lists and ticks pieces of cancelled and unpaid orders.** As Management: «فيلم DTF» →
   «ابعت الفيلم للمطبعة»: «الطلب ده اتلغى.», with no order named. «شوف الفيلم PDF» builds the film with them.
3. **PR-06 (= DO-02). Operations is given «فيلم DTF» and its send button, and is refused at the last press.** As
   Operations: «اليوم» → «جهّز فيلم DTF» → «ابعت الفيلم للمطبعة». The fix needs his answer: who sends a film.
4. **DO-03 (= PR-05, first half). The job card jumps back to its top.** «الإنتاج» → «📤 إرسال للمطبعة/الورشة» on any
   row: the form is not on the screen (it was, for a tenth of a second; new since #261 this morning). Scroll to
   «لمين؟» and choose the printer or workshop: the card is at its top again; the same after the day.
5. **DO-05. Three «اليوم» cards open «عند المطابع والورش» on the last chip pressed there.** «عند المطابع والورش» →
   chip «جاهزة للاستلام» → «اليوم» → card «متأخرة عند المطابع والورش»: two ready jobs, no late one.
6. **DO-06. «مستني يتبعت» is «١٤» in «الأرقام» and «٩» on the card below it.** Open «اليوم» as Management or Operations.

Not in this list, because they are how the dashboard was built, not broken: PR-03 (one piece at a time), PR-04
(where the order's view sits), DO-04 (the foot button folds the form).

## What I could not check, and why

- **English:** none of the twelve was tried in English.
- **The live site and a slow connection:** not allowed. The first jump of the job card depends on when the blanks
  block's answer arrives (0.13 s on the local copy); on a phone network the form would stay in view longer before
  it is thrown back. Not measured.
- **«سجّل إنه اتسلّم» blocked by the same old copy** (PR-02): read in the code only (`admin.js:3201`).
- **The eight-piece order** (PR-03's "about 52 taps"): computed in the report; I did not walk it either.
- **PR-01's message over the button:** seen in the report's picture, not in my run; it depends on where the button
  sits on the screen.
- **A cancelled piece staying in the film list for good, and its tick coming back in a new session:** read in the
  code (`app.js:12318`, `admin.js:124-125`, `:174`); each new sign-in did show 5 of 5 ticked, but I did not untick
  and reload in one browser.
- **Whether Management means to keep the film send to itself:** no record either way (digest; N-4; plan §3.1.7).
  Only he can say.
- **When the redraw after each choice (`admin.js:1407`) was written:** the history in this copy starts on 3 Dec,
  10:25. The blanks-block redraw (`admin.js:1292`) is from 3 Dec, 21:29 (`df52f102`, part of #261); the other is older.
- **Real WhatsApp sending:** the new tabs were closed unopened (no outside site). Three were asked for in the walk.
- **A search of the issues** (`shipReady`, «لسه ما خلصش», `dtf-film`, the today cards, the two counts) found no
  report of these six faults; #245 is the fix PR-02 grew out of. The search reads titles and bodies, so a mention
  inside a long comment could have been missed.
