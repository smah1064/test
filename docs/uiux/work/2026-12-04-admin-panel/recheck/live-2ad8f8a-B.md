# Re-check B of commit 2ad8f8a (warehouse batch, first live at a132f9a): cards 5, 6 + 25, 12 + 22, 20

Local copy only (port 4498, own copy of the golden data; server stopped after). Roles: the storekeeper, Management, Operations. 360 and 1366, Arabic; English for the words of card 5 and the «صرف» page. Scripts and screenshots: scratchpad `rc2/`.

Made in my local copy: marked POD-1014 back as Operations (so the slip waits for the count), then saved the storekeeper's return (all fine); one transfer by the storekeeper; three same-day receipt notes (one cancelled, one left); one correction on IN-0004 sent and approved by Management.

## Verdicts

| Card | Issue | Verdict |
|---|---|---|
| 5 | #287 | Differs, explained (one low) |
| 6 + 25 | #288 | Matches, with one medium finding (Operations' count) |
| 12 + 22 | #294 | Matches |
| 20 | #300 | Matches (one low) |

## Card 5 (#287)
Checked and matching: slip folded to one line at the top (45 px at 360, closed), «كله رجع سليم» plain white 44 px full width under «📍 هيتسجل في: المخزن», boxes start empty with «٠»; one tap fills «سليم» (1) and shows the green «اتملت باللي اتسلّم. غيّر بس السطر اللي فيه مشكلة.»; the other three boxes stay empty; the form starts at y 513 at 360 (first screen); «سجّل الاستلام» unchanged; no sideways scroll at 360 or 1366. English: "All came back fine", "Filled with what was handed over. Change only a line with a problem.", "Slip WS-0003 · 1 item · handed over 30 Nov". Visible focus on the button: 1 px amber ring at 360, dark at 1366 (programmatic focus).

| # | Where | Expected | Seen | Severity |
|---|---|---|---|---|
| 1 | Hand-back form, folded line, Arabic | «إيصال WS-0003 · ١ صنف · اتسلّم ٣٠ نوفمبر» | «إيصال WS-0003، ١ صنف، اتسلّم ٣٠ نوفمبر» (commas). Differs, explained: comment in `i18n-admin-warehouse-ws.js` (no «·» by an Arabic number). English keeps «·». English summary wraps to 2 lines (83 px) at 360. | Low |

## Cards 6 and 25 (#288)
Storekeeper's «اليوم» (block «محتاج منك دلوقتي», above «صندوقي»): first card «رجعت من المطابع والورش: عِدّ خاماتنا السادة» ١, tinted (urgent), hint «إيصال WS-0003 · POD-1014 · مطبعة السلام…»; second «بضاعة مستنية استلام» ٢ with «الحسابات سجّلت الفاتورة: عِدّ اللي وصل»; then the quiet line «ناقصين: الحسابات هي اللي بتطلبهم» ٢٦ with «‹». Order matches the build file; cards at 0 not shown (with nothing waiting, only «بضاعة مستنية استلام» odd card full width). Card opens the slip's «استلم منهم» form. The form says «بعد ما تسجّل، شغل POD-1014 بيروح للإنتاج يتفحص.»; saved message «اتسجّل WR-0003. شغل POD-1014 راح للإنتاج يتفحص.» (word for word). Operations' «عند المطابع والورش» (before the count): the job reads «رجعت، مستنية عدّ الخامات السادة», line «مستنية حسن يعِدّ خاماتنا السادة», only «افتح», no check buttons; after the count the job goes to the check and the storekeeper's card goes (API count 0). Operations' «اليوم» card «رجعت ومستنية الفحص» and the board chip leave the waiting job out (2).
Not checked: «إيصالات مستنية تسليم», «تحويلات في الطريق» and «جرد الأسبوع» cards (no data I could make for the storekeeper's own places; the transfer I made went the other way), the gap line, a place with no storekeeper.

| # | Where | Expected | Seen | Severity |
|---|---|---|---|---|
| 2 | Operations' «اليوم», summary line «الأرقام» (tile «رجعت ومستنية الفحص»), 360 and 1366 | A job waiting for the count is left out of every count, also «Operations' «اليوم»» (c06b) | The line reads «٣ رجعت ومستنية الفحص» while the card and the board chip read ٢. `src/stats.js` (`back` at about line 501) counts every job in state back, with no `countFirst` test. The job is also in «اللي عند المطابع» nowhere. | Medium |
| 3 | Storekeeper's «اليوم», 360, hint of the first card | Hint on its lines | «POD-1014» breaks at the hyphen («POD-» / «1014») because the house name is long; four lines high | Low |
| 4 | Storekeeper, after saving the return and going back to «اليوم» in the same session | Card gone | The card was still drawn once (stale until reload); the API count was 0. Seen once, not re-tested. | Low |

## Cards 12 and 22 (#294)
Same-day own note (IN-0005/6): «الغي الإذن» enabled, 150 x 44; question «تلغي IN-0006؟ الكميات هترجع زي ما كانت.», «الغيه» primary (the page's accent), «لا، سيبه» plain, focus starts on «لا، سيبه»; «لا، سيبه» closes and nothing changes; «الغيه» gives toast «اتلغى IN-0006.» and the row «اتلغى». Older note IN-0004: greyed «الغي الإذن», «ده من يوم تاني», plain «اطلب تصحيح» (44 px). Older used notes (IN-0002, IN-0003): greyed, no «اطلب تصحيح» (the pointers to «جرد» and to the Accounts are held, as the file says). Management sees no cancel or correction buttons on anyone's note (403 on the server). The server refuses an old note (409) and a used note's correction (409), and a correction by someone who did not record it (403).
Correction form «تصحيح IN-0004»: supplier and day, «الإدارة بتوافق الأول: لحد كده الإذن زي ما هو.», line «زمزمية مياه سادة · أبيض 750 مل: اتسجل ١٢، والصح كام؟» (the box focused with 12 selected, 44 px+), «إيه الغلط؟», the hint about an item that never arrived, «ابعت للإدارة» and «إلغاء». After sending: «التصحيح مستني الإدارة» (replaces «اطلب تصحيح»), «اسحب الطلب» 44 px, greyed «الغي الإذن», toast «اتبعت للإدارة للموافقة: …». Management's «الموافقات»: card with «حسن», «المخزن», «تصحيح إذن استلام: IN-0004، مورد…، ٢٧ نوفمبر», «١٢ ← ١٠», «الغلط: …», «لو وافقت: IN-0004 هيتلغى، ويتسجل مكانه إذن جديد باسم حسن بالعدد الصح.», «وافق» and «ارفض» (143 x 44 at 360). After «وافق», IN-0004 shows «اتلغى». Not tested: «اسحب الطلب» question, refusal, all-zero correction, English.

| # | Where | Expected | Seen | Severity |
|---|---|---|---|---|
| 5 | Receipts list, 1366, print and labels buttons | 44 px targets | 38 x 44 (narrow); 44 at 360. As before the card. | Low |
| 6 | Cancel question, focus on «لا، سيبه» | A visible ring | `outline: none` (3 px width reported); the ring is not an outline, I did not measure the shadow | Low |

## Card 20 (#300)
«صرف» tab has no number (no «٦»); «المخزن» home has no «قطعة مدفوعة مستنية صرف للإنتاج» line. The page opens with «رايحين للتغليف» («القطع السادة والقطع الجاهزة المرتجعة بس…»), «مفيش قطع مدفوعة مستنية تتصرف للتغليف.», the box «الشغل اللي بيتعمل عند المطابع والورش مش هنا: خامته السادة بتخرج مع «إرسال للمطبعة/الورشة» على إيصال تسليم، ومفيش «اصرف» على كارته.» and the link «رايحة للمطابع والورش ←», as picture ni-w3; «إذن صرف OUT-0008», «ترابيزة التغليف عندنا», «مفيش «استلم» من ناس الإنتاج…», «اتصرف بدون إذن», then «صرف مستلزمات إنتاج» and «صرف تغليف». English: "An issue note is for packing only…", "Going to packing", "Work made at printers & workshops sends its blanks on a hand-over slip". No sideways scroll at 360 or 1366. Wording: «خامات سادة», «مستلزمات إنتاج», «تغليف» kept apart; «المطبعة/الورشة» for makers; no «مورد» for a maker. Not tested: a paid made job in the list (none in the data), jobs issued before the change.

| # | Where | Expected | Seen | Severity |
|---|---|---|---|---|
| 7 | «صرف», 360 and 1366, empty «رايحين للتغليف» | Picture ni-w3 shows the box and the link only | An extra paragraph under the link explains «اصرف برضه» and «استخدم القطعة الجاهزة», buttons that are not on the page when the list is empty | Low |

## Counts
High 0 · medium 1 (finding 2) · low 6.

Pictures (recheck/img): `2ad-B-c06-today-360.png`, `2ad-B-c05-after-360.png`, `2ad-B-c12-cancel-ask-360.png`, `2ad-B-c12b-form-360.png`, `2ad-B-c12b-mgmt-360.png`, `2ad-B-c20-issue-360.png`.
