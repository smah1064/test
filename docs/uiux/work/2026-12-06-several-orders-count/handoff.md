# Build note: how a send of several rows is counted (a «شغلانة» / "job" per ticked row), Management's yes of 6 Dec 2026

**Management's OK to send:** given on 6 Dec 2026, 00:42 Cairo time. Asked "When that note is written and I've checked it, send it to the main chat on #286?" (question 19), his word: "Yes".

## For the main chat

The send panel and the WhatsApp message said «قطعتين» for two ticked rows that hold 4 physical pieces (3 T-shirts and 1 mug): "piece" meant a ticked row in the title, the headings, the result line and the message, and a real piece in the row's own line, the «الكمية», the blanks and the slip. The rule: in a send, each ticked row is a «شغلانة» / "job", and «قطعة» / "piece" is said only for what is counted by hand. It changes words only: no new key (the counted forms are the live `q.jobs.*`), no layout, right, limit or record, and no total of pieces is added.

## What Management approved

His yes on the picture (6 Dec 2026, 00:40 Cairo time, "17. Yes"), a yes on the picture; his "send it" followed at 00:42 (above). It covers:

1. One order with several rows gets the same words (the title, bar, result line and message lines are shared).
2. The words of cards 4, 21 and S1 change in the panel's title and list heading.
3. The activity log, the refusal `sendManyFew` and one word of the e-mail sentence follow the rule (that sentence was approved in #329).

## The words

Counted forms, the same everywhere below:

| | 1 | 2 | 3 to 10 | 11 and more |
|---|---|---|---|---|
| Arabic | شغلانة واحدة | شغلانتين | {n} شغلانات | {n} شغلانة |
| English | 1 job | 2 jobs | {n} jobs | {n} jobs |

| Place | Key | Before | After |
|---|---|---|---|
| Bar over the ticked rows | `pq.pick.count.one` / `.two` (Arabic only) | «قطعة واحدة متعلّمة» · «قطعتين متعلّمين» | «شغلانة واحدة متعلّمة» · «شغلانتين متعلّمين». `.few`, `.many` («٣ متعلّمين») and English (“2 ticked”) have no noun: unchanged |
| Panel title | `pq.pick.title.*` | «ابعت قطعتين / {n} قطع / {n} قطعة لمطبعة أو ورشة واحدة» · “Send 2 pieces / {n} pieces to one printer or workshop” | «ابعت شغلانتين لمطبعة أو ورشة واحدة» · «ابعت {n} شغلانات لمطبعة أو ورشة واحدة» · «ابعت {n} شغلانة لمطبعة أو ورشة واحدة» (`.one`, never shown: «ابعت شغلانة واحدة لمطبعة أو ورشة واحدة») · “Send 1 job / 2 jobs / {n} jobs to one printer or workshop” |
| List heading | `pq.pick.list` | «القطع المتعلّمة» / “Ticked pieces” | «الشغلانات المتعلّمة» / “Ticked jobs” |
| Order heading (several orders) | `wh.ws.pc.*` becomes `q.jobs.*` | «POD-1013، قطعة واحدة» / “POD-1013 · 1 piece” | «POD-1013، شغلانة واحدة» · «POD-1010، ٣ شغلانات» / “POD-1013 · 1 job” |
| Result card, bold line | `pq.pick.done` (sentence unchanged; what fills it changes) | «اتبعتت قطعتين لـ{house} ✓» / “2 pieces sent to {house} ✓” | «اتبعتت شغلانتين لـ{house} ✓» · «اتبعتت ٥ شغلانات لـ{house} ✓» · «اتبعتت ٢٠ شغلانة لـ{house} ✓» / “2 jobs sent to {house} ✓” |
| Message, total line | `T.ordersTotal` | «\*المجموع:\* قطعتين من طلبين» / “\*Total:\* 2 pieces from 2 orders” | «\*المجموع:\* شغلانتين من طلبين» · «\*المجموع:\* ٥ شغلانات من ٣ طلبات» · «\*المجموع:\* ٢٠ شغلانة من ١١ طلب» / “\*Total:\* 2 jobs from 2 orders” (orders' forms as today) |
| Message, order line (one order too) | `T.orderPieces` | «\*الطلب:\* POD-1013، قطعة واحدة» / “\*Order:\* POD-1013 · 1 piece” | «\*الطلب:\* POD-1013، شغلانة واحدة» · «…، شغلانتين» · «…، ٣ شغلانات» · «…، ١١ شغلانة» / “\*Order:\* POD-1013 · 1 job” · “… · {n} jobs” |
| Message, numbering (one order too) | `T.pieceOf` | «\*القطعة ١ من ٢: تيشيرت كلاسيك\*» / “\*Piece 1 of 2: Classic T-Shirt\*” | «\*الشغلانة ١ من ٢: تيشيرت كلاسيك\*» / “\*Job 1 of 2: Classic T-Shirt\*” |
| Outside the picture: «سجل النشاط» | `src/app.js` (the send route's log line) | «اتبعت قطعتين من طلبين (#A، #B) إلى {house}» · one order «اتبعت 2 قطع من الطلب #A إلى {house}» / “2 pieces of 2 orders (#A, #B) sent to {house}” · “2 pieces of order #A sent to {house}” | «اتبعت شغلانتين من طلبين (#A، #B) إلى {house}» · one order «اتبعت شغلانتين من الطلب #A إلى {house}», both with the four forms and Arabic digits / “2 jobs of 2 orders (#A, #B) sent to {house}” · “2 jobs of order #A sent to {house}” |
| Outside the picture: refusal | `sendManyFew` | «علّم قطعتين أو أكتر عشان تبعتهم مع بعض.» / “Tick two pieces or more to send them together.” | «علّم شغلانتين أو أكتر عشان تبعتهم مع بعض.» / “Tick two jobs or more to send them together.” |
| Outside the picture: e-mail sentence | `pq.pick.waOnly` and `sendManyEmail` (the same sentence, one word) | «القطع مع بعض بتتبعت على الواتساب دلوقتي؛ على الإيميل ابعتهم واحدة واحدة.» / “Several pieces go by WhatsApp for now; by e-mail, send them one at a time.” | «الشغلانات مع بعض بتتبعت على الواتساب دلوقتي؛ على الإيميل ابعتهم واحدة واحدة.» / “Several jobs go by WhatsApp for now; by e-mail, send them one at a time.” |

The title says «شغلانتين» / “2 jobs” even when every row is one piece: one word for a row in every case. Check the title still takes two lines at 360.

## What does not change

- Each row's own quantity («٣ قطع»، «قطعة واحدة», a pack product's copies) in «مستني يتبعت», in the panel and in «عند المطابع والورش».
- The message's «\*الكمية:\*» line and every other line of a job's block; the day, note, sample and links lines; the single message (one row), character for character.
- The blanks and the slip: the send button's bracket, the block, the slip, its result line (all `wh.sd.*`), every warehouse word. «خامة سادة» stays the blank.
- The orders' counts («طلبين: …»، «٤ طلبات»، «من طلبين: …»), the day lines and the warning.
- The one-order sub line «POD-1010، ٣ من ٣ منتجات» / “3 of 3 items”.
- Three sentences with no number that stay true read as real pieces: `pq.pick.whoHelp`, `pq.pick.alone`, `sendManyAway`.
- The bar's English and its 3-and-more Arabic, «شيل العلامات», «ابعتهم مع بعض».
- Layout, parts, order of steps, rights, limits, records. «المطبعة / الورشة» everywhere.
- Other places that still say «قطعة» for an order's line («القطعة ١ في الطلب», «مستني قطعة واحدة»): not touched.

## Cases to test

| Case | Bar | Panel | Message | Slip and result |
|---|---|---|---|---|
| One row of one piece | «شغلانة واحدة متعلّمة» (was «قطعة واحدة متعلّمة») | single send, unchanged | single message, unchanged | unchanged |
| One row of many (23 T-shirts) | «شغلانة واحدة متعلّمة» over a row that says «٢٣ قطعة» | single send, unchanged | unchanged («\*الكمية:\* ٢٣») | unchanged |
| Several rows of one each (2 mugs, 2 orders) | «شغلانتين متعلّمين» | «ابعت شغلانتين…»; headings «…، شغلانة واحدة»; rows «قطعة واحدة» | «\*المجموع:\* شغلانتين من طلبين»; «\*الشغلانة ١ من ٢…\*»; «\*الكمية:\* ١» | button «(قطعتين)»; «اتبعتت شغلانتين لـ… ✓»; slip «قطعتين» |
| Mixed (3 T-shirts + 1 mug, 2 orders) | «شغلانتين متعلّمين» | «ابعت شغلانتين…»; «POD-1013، شغلانة واحدة» over «رمادي، L، ٣ قطع»; «POD-1019، شغلانة واحدة» over «…قطعة واحدة» | total «شغلانتين من طلبين»; «\*الشغلانة ١ من ٢: تيشيرت كلاسيك\*» with «\*الكمية:\* ٣» | button «(٤ قطع)»; «اتبعتت شغلانتين لـ… ✓»; slip line «٤ قطع» |
| One order, 3 rows | «٣ متعلّمين» (unchanged) | «ابعت ٣ شغلانات…»; sub line «POD-1010، ٣ من ٣ منتجات» (unchanged) | «\*الطلب:\* POD-1010، ٣ شغلانات»; «\*الشغلانة ١ من ٣…\*» | «اتبعتت ٣ شغلانات لـ… ✓» |
| 20 rows of 11 orders | «٢٠ متعلّمين» (unchanged) | «ابعت ٢٠ شغلانة لمطبعة أو ورشة واحدة»; «١١ طلب»; headings «شغلانة واحدة», «شغلانتين», «٨ شغلانات» | «\*المجموع:\* ٢٠ شغلانة من ١١ طلب»; «\*الشغلانة ٢٠ من ٢٠…\*» | «اتبعتت ٢٠ شغلانة لـ… ✓»; «من ١١ طلب: …»; the slip's own total |

Also: run each case in Arabic and in English. The existing test that pins «القطعة ١ من ٢» (`test/send-batch-286.test.js`) changes with the words.

## Pictures

Branch `uiux/design-work`: `docs/uiux/work/2026-12-06-several-orders-count/sheet-count.png`, `img/count-panel-ar-360.png`, `img/count-sent-ar-360.png`. The "before" halves are the night review's pictures. On the result card, the day and the slip number were set to match the "before", so the pair differs only in the counted words. The WhatsApp message, before and after, is text on the sheet.

## Open points

1. The pack-count fault (two packs of 10 pens read «قطعتين» in the panel's row, while «مستني يتبعت» and the message say the copies): confirmed on the designer's local copy, not fixed. Sent separately on #286 on 6 Dec (Management's yes, 18). Not part of this note; no new word.
2. The message's opening line «من فضلك اطبعوا الشغل ده» for several jobs and for workshops that do not print: not part of this note. Recommendation: its own look later.
3. The activity log, the refusal and the e-mail sentence can be left out without breaking the rest. Recommendation: build them in the same build, so the panel has one word.
