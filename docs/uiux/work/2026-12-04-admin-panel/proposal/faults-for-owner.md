# Faults found by the study, not yet sent to the main chat (for the owner)

Put together by the chief of staff, 4 Dec 2026, word for word from `study/summary.md` §6 (each confirmed by a
cross-check or found by a checker) and from the UI designers' notes of this evening (`proposal/cards.md`, "For the
faults list": seen while drawing, not cross-checked). F7, F8 and F10 are not here: they went to the main chat as
issue #279 with the owner's yes of this afternoon. **Nothing below is sent without his OK.**

## Broken behaviour, most harmful first (25)

- F1 (new, checker x4 §3.1, high, no finding id). In «المرتبات», typing in one box wipes the other workers' saved days, pieces, extras and deductions. To see it: «الحسابات» › «المرتبات», December: type days for one worker, pieces for another and an extra for a third (total 15,580); open November in «الشهور اللي فاتت», come back to December and type in one box only. A second later the others are gone (total 12,584). If that month is then approved, the wiped pay is booked as nothing.
- F2 (new, checker x5 fault 1, high). A count on the old hidden «المخزون» screen adds stock and money. As Finance: «اليوم» → «خامات سادة قربت تخلص» → chip «الكل» → «مج سيراميك سادة» («٨٢ قطعة») → «جرد» → type 82 (it says «مظبوط») → save. The row now says 125 pieces, its value goes from 2,296 to 3,500 EGP, and December's profit moves by 1,204.
- F3 (MO-03, high; checker stock-money Part 3 item 1). The first stock count shows as profit, against W-79 (3 Dec). «الحسابات» › «السنة دي»: «أصناف مخزون هالكة أو ناقصة: −١٠٧٬١٩٤» and a net profit of 97,865 on a gross profit of 25,953; «اليوم» showed +3,840 in the check. The books follow W-79; these two screens do not.
- F4 (DF-01 = WH-01, high; order check A7.2). «صرف» still issues a made job's blank, and the job then leaves with no hand-over slip, so the blank is never counted back. As the storekeeper: «المخزن» › «صرف» › «اصرف ١» on a paid job › «سجّل الصرف»; as Operations, send that job: «مفيش حاجة تتحط على إيصال». This goes against W-93 (picture ni-w3, 3 Dec). In the same family: after a blank was recorded as spoiled, the row of that job (still out) offers «اصرف ١» again (POD-1016).
- F5 (WH-03, high). A slip stays open after its job is back and checked fine, and nothing asks the storekeeper to count, so a spoiled or missing blank is never charged to the printer or workshop. To see it: send with the slip → «سلّم» → «استلمناها» → «سليمة ✓». The order is ready to ship, but his list still says the piece is at the workshop.
- F6 (MO-01, high; checker x4 §3.3). "1,5" is saved as 1.50 EGP with no «قصدك ١٫٥٠ ج.م.؟», against #76 (29 Nov): in «المصروفات», in an order's real delivery cost and in «أسعار التوصيل». The books' forms answer the same keys with a wrong message, «اكتب مبلغ أكبر من صفر».
- F9 (PR-06 = DO-02, high). Operations is given «جهّز فيلم DTF» and its send button, then is refused at the last press. The fix waits for question 9 (who sends a film).
- F11 (VS-04, high). «خليها علينا» in «الموافقات» is built dark, while the picture he approved (ni-w4a, 3 Dec) has both buttons outlined. One tap moves the cost to us, with no question and no Undo.
- F12 (DO-06 = IA-03 pair 1; order check A7.3). On «اليوم», the «الأرقام» line says «١٤ مستني يتبعت» and the card below says 9: the line counts pieces of unpaid orders (`src/stats.js:501`), against prepayment only. Open «اليوم» as Management or Operations.
- F13 (WD-01 = OR-01, high). The payment box says «الطلب مستني يتبعت» on shipped, delivered and cancelled orders. «كل الطلبات» › chip «اتسلّمت» › POD-1001.
- F14 (OR-03, the order's part of WD-02, high; order check A7.6). One order has two names. Chip «جاهزة للشحن»: its rows say «قيد التنفيذ». POD-1026 reads «تحويل للمراجعة» in «الإنتاج» and «مستني موافقة الإدارة» in «كل الطلبات».
- F15 (DF-02; checker x4 §3.2). An expense's type reads «أخرى» on Management's card, in the sender's toast and in «سجل النشاط». Six of the form's fourteen types are missing from the server's list. As Finance: «المصروفات» › «سجّل مصروف» › type «مواصلات» › «ابعته للموافقة».
- F16 (WH-02; checker stock-money Part 3 item 6). A slip not yet handed over is listed under «آخر الإيصالات» as a done hand-over, «−٣», while its own card says it waits; the tab «المطابع والورش» of «المخزن» shows no count.
- F17 (IA-01 / x5 fault 4, high). The three running-low cards open the old hidden «المخزون», with the three kinds mixed. The card says 2 blanks are low, while «المخزن» shows 5 (one of them white XL at 0).
- F18 (DF-03 / IA-04 / x5 fault 5). The two payment cards (2 and 3) open the same list of 7 orders, 2 of them cancelled.
- F19 (DO-05). The late and sample cards open «عند المطابع والورش» on the last chip pressed there. To see it: chip «جاهزة للاستلام» → «اليوم» → card «متأخرة عند المطابع والورش»: it shows two ready jobs and no late one.
- F20 (x5 fault 3 / IA-03 pair 4). The approvals badge changes from ٦ to ٧ once «الموافقات» has been opened, and stays ٧ beside the card's ٦.
- F21 (IA-06, now low). The shortcut «ابعت شغل لمطبعة أو ورشة» opens the list of printers and workshops, where nothing can be sent.
- F22 (status item 7; atlas §2). When Operations opens an order, the payment screenshot is requested and refused (403), leaving a broken picture area (three orders, both widths).
- F23 (VS-03). «المخزن › استلام» is wider than a 360 phone for Management and Finance (one line of the bill-matching table does not wrap). Three English pages are also wider than the screen: «الإحصائيات» at both widths, «المخزن › التقارير» at 1366, and the storekeeper's first item at 360.
- F24 (MO-02; checker x4 §3.5). «١١ طلب مدفوع، ١١ قطعة» counts order lines, while the rows below sum 100 pieces. «الإحصائيات» puts «١٦ طلب» and «١٠٧ قطعة», which include 5 unpaid orders, beside the sales of the 11 paid ones.
- F25 (BK-02). The «اعتمد الشهر» question in «المرتبات» names the old total when it is pressed within about 0.7 s of the last key (12,500 shown, 17,980 booked).
- F26 (OR-27). At 360, the header search's answer is wider than its box: the stage is off screen, and the mobile number loses one to three digits.
- F27 (order check A7.5). The order panel tells Operations «الدفع: تحويل مستني مراجعتك», a check Operations cannot do.
- F28 (OR-20). In English, the day jumps in front of an Arabic name in the payment's confirmation line (POD-1001).

## Texts that break a written rule of his

- Texts that break a written rule of his (words, not behaviour): W1 (BK-01, high; Part 3 item 2) a payment to a printer or workshop is tagged «مورد» in «الخزنة والبنوك». W2 (WD-03, high) eight texts name only the printer where workshops are meant, for example «بتطبع ٨ منتجات» on a workshop's card. W3 (WD-04, high) plain «خامة» in two server texts. W4 (WD-05) «مستني الطباعة» and «بيتطبع دلوقتي» in «صرف». W5 (WD-32, code only, cannot show today) a cash-on-delivery leftover, «مفيش تحصيل عند الاستلام»: his rule says to point out every such line. W6 (x5) the old stock screen's hint «قطعة باظت واتعملت تاني؟ سجّلها هنا هالك.» ignores his rule that a mistake by the printer or workshop is charged to them.

## Seen this evening while drawing the cards (not cross-checked; some repeat a fault above)

(not on any card)

1. Two counts for «مستني يتبعت» on Management's «اليوم»: the «الأرقام» line says ١٤, the card says ٩ (mona, 360;
   `c7-before-1`, also `c7-after`).
2. «كل الطلبات» sorted «الأقرب الأول» puts the cancelled POD-1003 first, with a past day (27 Nov); a cancelled order
   still shows a customer's day (mona, 360; `c9-before`).
3. POD-1004 shows both «اتلغى» and the tag «مستنية الدفع» (mona, 360; «كل الطلبات», `c9` pictures).
4. «الإنتاج» counts ٥ «مستني الدفع» while «كل الطلبات» says «٣ طلبات مستنية الدفع، تحويلين للمراجعة» (mona, 360;
   `c16-a` and the top of «كل الطلبات»).
5. The quantity shows as «١٢+», the plus sign on the wrong side in Arabic, on every receipt row of «آخر أذونات
   الاستلام» (hassan, 360; «المخزن» → «استلام»; the `c12` pictures).
6. Operations sees a broken picture for the payment screenshot in an order's payment box (the server refuses it):
   ahmed, 360, POD-1008's panel, above the part `c8` shows.
7. Possibly already listed: POD-1026 is counted in «تحويلين للمراجعة» but its row reads «مستني موافقة الإدارة», and the
   banner's «اعرضهم» lists 7 orders (unpaid and cancelled too), not the 2 transfers (sara, 1366; «كل الطلبات»).

## Notes

- Broken behaviour, not design, most harmful first. Each was confirmed by a cross-check or found by a checker. They go to the owner as ONE list; nothing goes to the main chat without his OK.
- Record slips (not dashboard faults): the digest's line 31 gives the storekeeper's phone bar as «اليوم، المخزن، الإنتاج»; on screen it is «اليوم، المخزن، المزيد» (x3, x5). `docs/no-inhouse/plan.md:42` still mentions ready-made pieces made "as a stock job", against his 3 Dec words.
