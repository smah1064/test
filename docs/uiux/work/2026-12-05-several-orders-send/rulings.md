# Rulings (chief of staff), several orders in one send, 5 Dec 2026

1. The design is the spec's recommended one: the same panel, steps and button, with the orders named where they matter. #329 R3a's greyed state and its sentences go when this is built.
2. One question for Management (may Operations send pieces of different orders to one printer or workshop in one send). The 10-piece cap is not asked: no cap is shown; the server's 50 stays; the card says under "Your yes also covers" that the main chat tests a long message on a real phone before it goes live and comes back only if it fails.
3. «استلمناها» for what one trip brought waits for its own picture.
4. Blanks at two places stay single sends, as card 23 approved for one order.
5. After the design-system check: inside the panel, one list of pieces per order under a heading line (the order number, how many pieces, the express tag), using the files-group heading style; the per-row order number is dropped when there are two or more orders. The panel's sub line names the orders for two or three orders; from four orders up it gives the count only (the headings name them), so the fixed head stays short on a phone.

## Rulings after the consistency check (5 Dec, evening)

6. The sub line under the panel's title reads the same in every two-order frame: «طلبين: POD-1029، POD-1030» / "2 orders: POD-1029, POD-1030", with the count prefix, in ascending order number. The headings, file groups, blanks slip, the result card's «من طلبين…» line and the message follow that order. Build note: the real page lists in queue order, so the build sorts the ticked pieces by order number.
7. An order number never breaks across lines: `<bdi class="na-sku">` in `pq.pick.custEarliest`, `pq.pick.afterOrder`, `pq.pick.doneFrom.*`.
8. The empty date field's «mm/dd/yyyy» is the browser's own and stays as today.
9. Customers' names in the pictures are the local copy's made-up sample customers; the signed-in name is replaced by the role in every frame (checked by me on the Arabic frames).

## Rulings after the QA verdict (pass with fixes, no must-fix; 5 Dec, evening)

10. **Not drawn, on purpose** (QA item 10): Management handing blanks over (single sends, unchanged from card 23); a piece refused as today (`sendManyAway`: nothing is sent, today's message, unchanged); the one-order message (exactly today's). None is new, so none has a frame.
11. **s7 at 360 stays as drawn** (three buttons side by side): it is today's real card. The card for Management says nothing about how those buttons sit; the build note offers full-width buttons on phones to the main chat as a suggestion only.
12. **A late order always warns and never blocks** (QA item 3): the spec and the card say so in one sentence each.
13. **QA items 1, 2, 6, 7 go to the UI designer** (the «عند المطابع والورش» frame after a mixed send; the chosen day visible with its warning; equal headings in two-order frames; the message's markers with a legend). **Items 3, 4, 5, 9, 11 go to the UX designer** (spec edits).
14. English sub line: the frames show "2 orders: POD-1029 · POD-1030" (a middle dot, the site's usual separator in English); the Arabic keeps «،» as in ruling 6. The card quotes the frames. In the message picture the new lines are marked with dashed dark outlines and a legend under the phone (not blue rings). In s4c and s8b the blanks-slip box is unticked so the day, the day line and the warning fit in one phone frame; the button there reads «إرسال».

## After the build note's check (5 Dec 2026, 19:25 Cairo time)

Verdict on handoff.md: ready with fixes (handoff-check.md, 14 points). All are accepted. Rulings on the ones left to me:

A. **Arabic separator next to a number is «،», never « · »** (the writing guide and `admin.js` 9-13), on the
   dashboard's headings and "nothing" lines AND in the new several-orders message's per-order lines: « · ٣ قطع»
   reads as «٣٠ قطع». This corrects one mark in the frames Management saw; he is told in one line. English keeps
   " · ". The express tag follows the row's pill: «⚡ سريع، يوصل…».
B. **Today's one-order message line «*الطلب:* POD-1010 · ٣ قطع» (card 21, live) has the same fault.** It is outside
   this design: it is listed in the note's "outside this design" part only after Management says so, as a fault to
   send to the main chat.
C. **The real limit today is 20 pieces in one send** (the warehouse's check, `src/warehouse-routes.js` 1614), not
   the 50 the card named. The note says 20 as today's fact, makes the biggest case 20, adds "21 ticked", and leaves
   raising the limit as a point for the main chat and the Warehouse chat. Management is told in one line.
D. **"One order at a time, as today"** is quoted from the card as he read it; our reading (today's real fallback is
   one piece at a time) is labelled as ours, with every fallback case the code has.
E. Everything in "does NOT cover" beyond the card's own item, the new activity-log sentence and "orders with no day
   are left out" are labelled as ours.
F. The post opens with his OK to send (filled in only when he gives it) and quotes card S1 in full, as the earlier
   follow-ups on #286 did.
