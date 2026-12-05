# Brief: three small pictures for the dashboard (5 Dec 2026)

From the chief of staff, for the UX designer first. Management said "Dont wait for the reset" (5 Dec) to drawing these three now. Each goes to him as a picture first; nothing is built from this folder until his yes.

Keep today's look. Use what the dashboard already has; add no new kind of part unless nothing existing fits. Words: «الإدارة», «العميل», «المطبعة / الورشة» («المطابع والورش») for makers, «مورد» only for sellers; «خامات سادة», «مستلزمات إنتاج», «تغليف» never under one word; prepayment only.

## Picture 1. «الإنتاج»: the «مستني الدفع» tile counts two things as one

- Where it came from: #282, the main chat's note "Seen 4" (comment 7431717390): «الإنتاج»'s «مستني الدفع» counts the orders waiting for payment and the transfers to check together. «كل الطلبات» already splits them: «٣ طلبات مستنية الدفع، تحويلين للمراجعة». The main chat left the choice to us: split the tile, or rename it.
- Card 16 (#299, live) put «مستني الدفع» first in «الإنتاج», each order with its customer's name (build file `../2026-12-04-admin-panel/proposal/handoff/c16.md`).
- What Management should be able to say yes or no to: how the tile (and the list under it) reads so nobody takes a transfer waiting for Finance's check for an order nobody paid. Who acts on each differs: Finance checks a transfer; an unpaid order waits for the customer.
- Draw: before (today), after; Operations, Finance and Management if they differ; phone and computer; Arabic and English; the count at 0 for either half.

## Picture 2. «مستني يتبعت»: the send panel opens for one piece only, with no word why

- Where it came from: our re-check of #286 (report `../2026-12-04-admin-panel/recheck/live-2ad8f8a-A.md`, card 23, and finding 3) and the main chat's own note on #286 (comment 7431331690, answer 2): ticking pieces whose cases cannot go together (seen with POD-1013 and POD-1016) opens today's single send for the first ticked piece; the other stays ticked; nothing tells the team why. The main chat suggests one line.
- Build files of what he approved: `../2026-12-04-admin-panel/proposal/handoff/c04.md`, `c04b.md`, `c04c.md`.
- Draw: before, after; the line's words and place; what happens to the tick of the piece left out; phone and computer; Arabic and English.

## Picture 3. «مستني يتبعت»: the two refusals come only after «إرسال»

- Where it came from: the same re-check (finding 4) and the main chat's note (answers 1 and 5): ticking pieces of two orders is not stopped, and «إرسال» answers «دلوقتي بس قطع طلب واحد تتبعت مع بعض.» in red beside the button, after the team has chosen files and a day. Sending several pieces by e-mail answers with the red line «القطع مع بعض بتتبعت على الواتساب دلوقتي…», also only after «إرسال».
- What Management should be able to say yes or no to: the team learns it before doing the work of the panel. For example at the tick or at the bar for two orders; at the «الإرسال عبر» chips for e-mail. Choose the simplest thing that fits what he approved in cards 4, 21, 23; do not redesign the panel.
- Draw: before, after; phone and computer; Arabic and English.

## Read from the code, do not guess

The code is at the live commit merged into this branch. `public/js/admin.js`, `public/admin.html`, `public/js/i18n.js` and their admin modules hold today's words and keys. Never edit `src/` or `public/`.
