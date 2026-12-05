# Several pieces in one send: one word for a ticked row, one for a physical piece (UX spec)

Task `2026-12-06-several-orders-count` · UX designer, UI/UX account · 6 Dec 2026.
Source: the night review's top 3, number 2 (`../2026-12-05-review-night/review.md`), pictures
`../2026-12-05-review-night/img/s1-panel-express-ar-360.png` and `s1-sent-express-ar-360.png`. Management's yes to
propose words and show a small before-and-after picture: `owner-answers.md` (6 Dec, question 12).
**Every wording here is a draft for Management.** Nothing changes on the site before his yes on the picture and his
"send it".

**Who and what for.** Operations (and Management) on a phone, Arabic first, in «الإنتاج» → «مستني يتبعت»: they tick
rows, press «ابعتهم مع بعض» and send one WhatsApp message to one printer or workshop. The printer or workshop reads
that message and counts what arrives. Both must read the same number for the same thing. Today "piece" is a ticked
row in the title, the headings, the result line and the message's total, and a physical piece in the row's own
line, the message's «الكمية», the blanks and the slip: «ابعت قطعتين» over 3 T-shirts and 1 mug, slip «٤ قطع».

## 1. Today: every place a count shows in the send

Sample used all through (the review's made-up orders): POD-1013, one row, Classic T-Shirt, 3 pieces; POD-1019, one
row, Ceramic Mug, 1 piece, express. "Row" = one row of «مستني يتبعت»: one product of one order, whatever its quantity.

| # | Place | Key / source | Says today (Arabic / English) | It counts |
|---|---|---|---|---|
| 1 | Bar over the ticked rows | `pq.pick.count.*` (`public/js/i18n-admin-tools.js:111-114`, `admin.js:1345`) | «قطعة واحدة متعلّمة» · «قطعتين متعلّمين» · «٣ متعلّمين» · «١١ متعلّمين» / “1 ticked” · “2 ticked” · “{n} ticked” | **rows** (the noun shows only for 1 and 2, Arabic only) |
| 2 | Each row of «مستني يتبعت» | `countText` (`admin.js:794`, `:847`) | a pill «٣ قطع» (nothing for one; a pack product says its copies) | physical |
| 3 | Panel title | `pq.pick.title.*` (`i18n-admin-tools.js:129-132`, `admin.js:1444`) | «ابعت قطعتين لمطبعة أو ورشة واحدة» / “Send 2 pieces to one printer or workshop” | **rows** |
| 4 | Sub line | several orders `pq.pick.orders.*`, `q.orders.*`; one order `pq.pick.of` (`admin.js:1428-1430`) | «طلبين: POD-1013، POD-1019» · one order «POD-1010، ٣ من ٣ منتجات» / “POD-1010 · 3 of 3 items” | orders · the order's rows, called «منتجات» / “items” |
| 5 | List heading | `pq.pick.list` (`:135`) | «القطع المتعلّمة» / “Ticked pieces” | names the **rows** (no number) |
| 6 | Order heading (several orders) | `wh.ws.pc.*` with the order's ticked rows (`admin.js:1439`) | «POD-1013، قطعة واحدة» / “POD-1013 · 1 piece” | **rows** of that order |
| 7 | Row inside the panel | `wh.ws.pc.*` with `piecesOf` (`admin.js:1432`, `:789`) | «رمادي، L، ٣ قطع» · «أبيض، ٣٢٥ مل، قطعة واحدة» | physical (see the note under the table) |
| 8 | Send button when a slip goes | `wh.sd.sendAndAsk` (`i18n-admin-warehouse-send.js:59`) | «إرسال مع إيصال الخامة السادة (٤ قطع)» | blanks, physical |
| 9 | The blanks block and its slip | `wh.sd.*` | one slip row per blank, each with its number | blanks, physical |
| 10 | Result card, bold line | `pq.pick.done` filled with `wh.ws.pc.*` (`admin.js:1470`) | «اتبعتت قطعتين لـ{house} ✓» / “2 pieces sent to {house} ✓” | **rows** |
| 11 | Result card, orders line | `pq.pick.doneFrom.*` | «من طلبين: POD-1013، POD-1019» | orders |
| 12 | Result card, slip line | `wh.sd.madeWait` (`:57`) | «اتعمل إيصال التسليم WS-0005 مع الإرسال: ٤ قطع لـ…» | blanks, physical |
| 13 | Message, total line (several orders) | `T.ordersTotal` (`src/dispatch.js:124`, `:142`) | «\*المجموع:\* قطعتين من طلبين» / “\*Total:\* 2 pieces from 2 orders” | **rows**, orders |
| 14 | Message, order line (one order and several) | `T.orderPieces` (`:122`, `:141`) | «\*الطلب:\* POD-1013، قطعة واحدة» / “\*Order:\* POD-1013 · 1 piece” | **rows** of that order |
| 15 | Message, numbering | `T.pieceOf` (`:125`, `:143`) | «\*القطعة ١ من ٢: تيشيرت كلاسيك\*» / “\*Piece 1 of 2: Classic T-Shirt\*” | **rows**, through the message |
| 16 | Message, quantity | `T.qty` + `quantityText` (`:237`, `:389`) | «\*الكمية:\* ٣» / “\*Quantity:\* 3” (packs: «٢٠٠ نسخة (باكوين، كل باكو ١٠٠)») | physical |
| 17 | «سجل النشاط» | `src/app.js:12518-12520` | several orders «اتبعت قطعتين من طلبين (#POD-1013، #POD-1019) إلى {house}» · one order «اتبعت 2 قطع من الطلب #POD-1010 إلى {house}» / “2 pieces of 2 orders (…) sent to {house}” | **rows** |
| 18 | «عند المطابع والورش» | `hj.col.job`, `hj.col.qty`, `hj.pieces.*` (`admin-house-jobs.js:280-285`) | column «الشغلانة», quantity «٣ قطع» | one row per sent row · physical |
| 19 | A refusal with a number | `sendManyFew` (`src/i18n.js:176`) | «علّم قطعتين أو أكتر عشان تبعتهم مع بعض.» | **rows** |
| 20 | Sentences with the word and no number | `pq.pick.waOnly` = `sendManyEmail`, `pq.pick.whoHelp`, `pq.pick.alone`, `sendManyAway` | «القطع مع بعض بتتبعت على الواتساب دلوقتي…» · «…بتعمل كل القطع دي» · «الخامة السادة بتاعة القطع دي…» · «قطعة من دول عند مطبعة أو ورشة فعلًا…» | the rows, loosely |

So nine places put a number on "piece" meaning a row (1, 3, 6, 10, 13, 14, 15, 17 and 19), next to four that put
a number on real pieces (7, 8, 12, 16). The one-order send of cards 4 and 21 has the same clash: it shares the
title, the bar, the result line and the message's lines 14 and 15.

Note on row 7 (read in the code, not seen on a screen): the panel's row counts `piecesOf`, which for a product sold
in packs is the number of packs, and words it as pieces. Two packs of 100 cards would read «قطعتين» there, while
their row in «مستني يتبعت» and the message say the copies.

## 2. The proposal

**The rule, in one sentence:** in a send, each ticked row is a «شغلانة» / “job”, and «قطعة» / “piece” is said only
for what is counted by hand (the row's own quantity, the message's «الكمية», the blanks and the slip).

**Why this word and not a new one.** The dashboard already calls a row of «الإنتاج» a «شغلانة» / “job”, with all four
counted forms: «الإنتاج»'s own count line (`q.jobs.*`, `i18n.js:1910-1913`, used at `admin.js:2418`), its help line
«ابعت كل شغلانة» (`q.help.print`), the review count («شغلانتين مستنيين مراجعة», added on 26 Nov because rows were
being called orders, `i18n.js:1326`), the single send («سعر الشغلانة دي», «…إن الشغلانة تبقى جاهزة فيه», «مع الشغلانة
دي»), and «عند المطابع والورش» (column «الشغلانة», «شغلانتين برة»). The printers and workshops already read it from us:
the follow-up WhatsApp says «بخصوص شغلانة طلب {n} ({item}، {qty})» (`hj.waMsg.ask`), a job and its quantity side by
side, which is exactly the pair needed here. «قطعة» stays what the warehouse, the slip and the remake-by-piece
design mean by it.

**No new key and no new word.** Counted forms, the same everywhere below (`q.jobs.*`, already live):

| | 1 | 2 | 3 to 10 | 11 and more |
|---|---|---|---|---|
| Arabic | شغلانة واحدة | شغلانتين | {n} شغلانات | {n} شغلانة |
| English | 1 job | 2 jobs | {n} jobs | {n} jobs |

**Place by place** (numbers as in section 1; ★ = shows in the picture)

| # | Place | Before | After |
|---|---|---|---|
| 1 ★ | Bar, `pq.pick.count.one` / `.two` (Arabic only) | «قطعة واحدة متعلّمة» · «قطعتين متعلّمين» | «شغلانة واحدة متعلّمة» · «شغلانتين متعلّمين». `.few`, `.many` («٣ متعلّمين») and English (“2 ticked”) have no noun: unchanged |
| 3 ★ | Title, `pq.pick.title.*` | «ابعت قطعتين / {n} قطع / {n} قطعة لمطبعة أو ورشة واحدة» · “Send 2 pieces / {n} pieces to one printer or workshop” | «ابعت شغلانتين لمطبعة أو ورشة واحدة» · «ابعت {n} شغلانات لمطبعة أو ورشة واحدة» · «ابعت {n} شغلانة لمطبعة أو ورشة واحدة» (`.one`, never shown: «ابعت شغلانة واحدة لمطبعة أو ورشة واحدة») · “Send 1 job / 2 jobs / {n} jobs to one printer or workshop” |
| 5 ★ | List heading, `pq.pick.list` | «القطع المتعلّمة» / “Ticked pieces” | «الشغلانات المتعلّمة» / “Ticked jobs” |
| 6 ★ | Order heading | «POD-1013، قطعة واحدة» / “POD-1013 · 1 piece” (`wh.ws.pc.*`) | «POD-1013، شغلانة واحدة» · «POD-1010، ٣ شغلانات» / “POD-1013 · 1 job” (`q.jobs.*` in its place) |
| 10 ★ | Result bold line, `pq.pick.done` (sentence unchanged; what fills it changes) | «اتبعتت قطعتين لـ{house} ✓» / “2 pieces sent to {house} ✓” | «اتبعتت شغلانتين لـ{house} ✓» · «اتبعتت ٥ شغلانات لـ{house} ✓» · «اتبعتت ٢٠ شغلانة لـ{house} ✓» / “2 jobs sent to {house} ✓” |
| 13 ★ | Message total, `T.ordersTotal` | «\*المجموع:\* قطعتين من طلبين» / “\*Total:\* 2 pieces from 2 orders” | «\*المجموع:\* شغلانتين من طلبين» · «\*المجموع:\* ٥ شغلانات من ٣ طلبات» · «\*المجموع:\* ٢٠ شغلانة من ١١ طلب» / “\*Total:\* 2 jobs from 2 orders” (orders' forms as today) |
| 14 ★ | Message order line, `T.orderPieces` (one order too) | «\*الطلب:\* POD-1013، قطعة واحدة» / “\*Order:\* POD-1013 · 1 piece” | «\*الطلب:\* POD-1013، شغلانة واحدة» · «…، شغلانتين» · «…، ٣ شغلانات» · «…، ١١ شغلانة» / “\*Order:\* POD-1013 · 1 job” · “… · {n} jobs” |
| 15 ★ | Message numbering, `T.pieceOf` (one order too) | «\*القطعة ١ من ٢: تيشيرت كلاسيك\*» / “\*Piece 1 of 2: Classic T-Shirt\*” | «\*الشغلانة ١ من ٢: تيشيرت كلاسيك\*» / “\*Job 1 of 2: Classic T-Shirt\*” |
| 17 | «سجل النشاط» | «اتبعت قطعتين من طلبين (#A، #B) إلى {house}» · one order «اتبعت 2 قطع من الطلب #A إلى {house}» / “2 pieces of 2 orders (#A, #B) sent to {house}” · “2 pieces of order #A sent to {house}” | «اتبعت شغلانتين من طلبين (#A، #B) إلى {house}» · one order «اتبعت شغلانتين من الطلب #A إلى {house}», both with the four forms and Arabic digits / “2 jobs of 2 orders (#A, #B) sent to {house}” · “2 jobs of order #A sent to {house}” |
| 19 | Refusal `sendManyFew` | «علّم قطعتين أو أكتر عشان تبعتهم مع بعض.» / “Tick two pieces or more to send them together.” | «علّم شغلانتين أو أكتر عشان تبعتهم مع بعض.» / “Tick two jobs or more to send them together.” |
| 20 | `pq.pick.waOnly` and `sendManyEmail` (the same sentence, one word) | «القطع مع بعض بتتبعت على الواتساب دلوقتي؛ على الإيميل ابعتهم واحدة واحدة.» / “Several pieces go by WhatsApp for now; by e-mail, send them one at a time.” | «الشغلانات مع بعض بتتبعت على الواتساب دلوقتي؛ على الإيميل ابعتهم واحدة واحدة.» / “Several jobs go by WhatsApp for now; by e-mail, send them one at a time.” |
| 7 | Row inside the panel, pack products only (check on a local copy first) | the packs counted as «قطع» | the count its row in «مستني يتبعت» shows (`countText`, e.g. «٢٠٠ نسخة»); clothes, mugs and every piece product unchanged («٣ قطع», «قطعة واحدة») |

Rows 1 to 15 are the fault. Rows 17, 19 and 20 are the same rule where the picture does not reach (the activity
log, a refusal the page rarely shows, the e-mail sentence): one word each, recommended in the same build so the
panel has one word; they can be left out without breaking the rest.

**Where each count shows.** Jobs: the bar, the title, the order headings, the result line, the message's total,
order lines and numbering, the activity log. Pieces: each row's own line, «الكمية», the send button's bracket, the
blanks block, the slip and its result line, «عند المطابع والورش». **No total of pieces is added** to the title or
the message: quantities come in pieces, copies and packs and do not add up, and the slip already totals the blanks.

**States.** No state is added or removed; S1's table (`../2026-12-05-several-orders-send/handoff.md`, "States, all
in one table") stands. The changed words sit in: the bar with 1 or 2 ticks; the panel's head and list in every
state it opens in (also "no printer or workshop set up"); the result card (success); the refusal beside the button
(row 19, error). Loading, no right, no connection and the 21-ticked fallback show no changed word.

## 3. The cases

| Case | Bar | Panel | Message | Slip and result |
|---|---|---|---|---|
| One row of one piece (one tick) | «شغلانة واحدة متعلّمة» (was «قطعة واحدة متعلّمة») | the single send opens, unchanged | the single message, unchanged | unchanged |
| One row of many (one tick, 23 T-shirts) | «شغلانة واحدة متعلّمة», over a row that says «٢٣ قطعة» | the single send, unchanged | unchanged («\*الكمية:\* ٢٣») | unchanged |
| Several rows of one each (2 mugs, 2 orders) | «شغلانتين متعلّمين» | «ابعت شغلانتين…»; headings «…، شغلانة واحدة»; rows «قطعة واحدة» | «\*المجموع:\* شغلانتين من طلبين»; «\*الشغلانة ١ من ٢…\*»; «\*الكمية:\* ١» | button «(قطعتين)»; «اتبعتت شغلانتين لـ… ✓»; slip «قطعتين» |
| Mixed (3 T-shirts + 1 mug, 2 orders) | «شغلانتين متعلّمين» | «ابعت شغلانتين…»; «POD-1013، شغلانة واحدة» over «رمادي، L، ٣ قطع»; «POD-1019، شغلانة واحدة» over «…قطعة واحدة» | total «شغلانتين من طلبين»; «\*الشغلانة ١ من ٢: تيشيرت كلاسيك\*» with «\*الكمية:\* ٣» | button «(٤ قطع)»; «اتبعتت شغلانتين لـ… ✓»; slip line «٤ قطع» |
| One order, 3 rows (cards 4 and 21) | «٣ متعلّمين» (unchanged) | «ابعت ٣ شغلانات…»; sub line «POD-1010، ٣ من ٣ منتجات» (unchanged); flat list | «\*الطلب:\* POD-1010، ٣ شغلانات»; «\*الشغلانة ١ من ٣…\*» | «اتبعتت ٣ شغلانات لـ… ✓» |
| 20 rows of 11 orders (the biggest) | «٢٠ متعلّمين» (unchanged) | «ابعت ٢٠ شغلانة لمطبعة أو ورشة واحدة»; «١١ طلب»; headings «شغلانة واحدة», «شغلانتين», «٨ شغلانات» | «\*المجموع:\* ٢٠ شغلانة من ١١ طلب»; «\*الشغلانة ٢٠ من ٢٠…\*» | «اتبعتت ٢٠ شغلانة لـ… ✓»; «من ١١ طلب: …»; the slip's own total, for example «٤٧ قطعة» |
| 21 ticked | «٢١ متعلّمين» | the first opens alone with today's line, unchanged | | |

The title is «شغلانتين» / “2 jobs” even when every row is one piece: one word for a row in every case, so the
title never has to change its word by what is inside.

## 4. What does not change

- **Each row's own quantity:** «٣ قطع», «قطعة واحدة», a pack product's copies; in «مستني يتبعت», in the panel
  (except the pack case of row 7) and in «عند المطابع والورش».
- **The message's «\*الكمية:\*» line** and every other line of a job's block; the day, note, sample and links
  lines; the single message (one row), character for character.
- **The blanks and the slip:** the send button's bracket, the block, the slip, its result line (all `wh.sd.*`),
  every warehouse word. «خامة سادة» stays the blank.
- **The orders' counts:** «طلبين: …», «٤ طلبات», «من طلبين: …», the day lines and the warning.
- **The one-order sub line** «POD-1010، ٣ من ٣ منتجات» / “3 of 3 items”: «منتجات» is the order's own word for its
  lines, and no piece count sits against it.
- **Three sentences with no number that stay true read as real pieces:** `pq.pick.whoHelp` («…بتعمل كل القطع دي»),
  `pq.pick.alone` («الخامة السادة بتاعة القطع دي…»), `sendManyAway` («قطعة من دول عند مطبعة أو ورشة فعلًا…»).
- **The bar's English and its 3-and-more Arabic** (no noun), «شيل العلامات», «ابعتهم مع بعض».
- Layout, parts, order of steps, rights, limits, records: nothing. «المطبعة / الورشة» everywhere; no «مورد».
- Outside the send, the dashboard still says «قطعة» for an order's line in places (for example «القطعة ١ في الطلب»,
  `giftDlg.itemNo`; «مستني قطعة واحدة», `gather.waitOne`). Not touched: no count of real pieces sits beside them.

## 5. Frames for the before-and-after picture (360, Arabic)

Use the review's sample (POD-1013, 3 T-shirts; POD-1019, 1 mug, express), so its two pictures are the BEFORE as
they stand. Mark each changed word; mark the piece counts "stays".

1. **The send panel's top** (BEFORE = `s1-panel-express-ar-360.png`). AFTER: title «ابعت شغلانتين لمطبعة أو ورشة
   واحدة»; heading «الشغلانات المتعلّمة»; «POD-1013، شغلانة واحدة» over the row «رمادي، L، ٣ قطع»; «POD-1019، شغلانة
   واحدة» over «أبيض، ٣٢٥ مل، قطعة واحدة». Check the title still takes two lines.
2. **The result card** (BEFORE = `s1-sent-express-ar-360.png`). AFTER: «اتبعتت شغلانتين لـورشة الأمل للطباعة والكبس
   (تجريبي) ✓»; the slip line keeps «٤ قطع».
3. **The bar, small** (BEFORE = `s1-bar-two-ar-360.png`, two ticks): «قطعتين متعلّمين» → «شغلانتين متعلّمين». Can be
   dropped if two frames are enough.

**The WhatsApp message, as text** (only the lines that differ are marked →; the rest is today's):

```
BEFORE                                          AFTER
أهلًا ورشة الأمل…،                                (the same)
من فضلك اطبعوا الشغل ده لـ إبداع:                  (the same)

*المجموع:* قطعتين من طلبين                    →  *المجموع:* شغلانتين من طلبين

*📅 مطلوب تبقى جاهزة يوم: السبت، ٥ ديسمبر*        (the same)

*الطلب:* POD-1013، قطعة واحدة                 →  *الطلب:* POD-1013، شغلانة واحدة

*القطعة ١ من ٢: تيشيرت كلاسيك*                →  *الشغلانة ١ من ٢: تيشيرت كلاسيك*
*اللون / المقاس:* رمادي، L ×٣                     (the same)
*أماكن الطباعة:* …                                (the same)
*الكمية:* ٣                                       (the same)
*الملفات:* …

*الطلب:* POD-1019، قطعة واحدة                 →  *الطلب:* POD-1019، شغلانة واحدة
*⚡ طلب سريع: لازم يوصل للعميل لحد الثلاثاء، ٨ ديسمبر*   (the same)

*القطعة ٢ من ٢: مج سيراميك*                   →  *الشغلانة ٢ من ٢: مج سيراميك*
*اللون / المقاس:* أبيض، ٣٢٥ مل                    (the same)
*أماكن الطباعة:* …                                (the same)
*الكمية:* ١                                       (the same)
*الملفات:* …

روابط التحميل شغالة لحد …                         (the same)
شكرًا!
```

English after: “\*Total:\* 2 jobs from 2 orders” · “\*Order:\* POD-1013 · 1 job” · “\*Job 1 of 2: Classic T-Shirt\*”
· “\*Quantity:\* 3”.

## 6. Open questions

**For Management: none beyond his yes on the picture.** The picture's small print must say two things, because
they change words he approved:

- The words «قطعتين / ٣ قطع» in the title, the result line and the message were in the pictures he approved for
  cards 4 and 21 (4 Dec) and S1 (5 Dec). They were approved as part of those designs; no rule of his names them.
  Checked: `CLAUDE.md` (nothing on “piece” against “job”; its blanks rule calls blanks "the pieces a product is
  made on", which this keeps), the S1 folder's `rulings.md`, `owner-answers.md` and `handoff.md` (reading 3 there
  is ours, not his), and this folder's `owner-answers.md`.
- **One order with several jobs gets the same words**, though S1's card told him "one order alone looks and sends
  exactly as today (message included)". The title, the bar, the result line and the message's two lines are shared,
  and the clash is the same there. Recommended: yes, both; otherwise the same panel says “3 pieces” for one order
  and “3 jobs” for two.

**For the chief of staff:**

1. Rows 17, 19 and 20 (activity log, one refusal, the e-mail sentence): in the same build, named under "your yes
   also covers"? Recommended: yes. Row 20 changes one word of the R3b sentence he approved in #329.
2. Row 7, pack products: read in the code only. Recommended: confirm it on a local copy with a pack product in a
   several-jobs send; if it shows, add it to this note as one line (no new word), not as a separate fault.
3. Seen, not proposed here: the message opens «من فضلك اطبعوا الشغل ده» / “Please print the following job” for
   several jobs and for workshops that do not print (the review's older note). It needs its own look.

## 7. Checked in the code (working tree, the merged code of `77bc0b44`; read only)

- The bar, the panel, the result card: `public/js/admin.js:1326-1347`, `:1414-1499` (title `:1444`, sub line
  `:1428-1430`, headings `:1434-1441`, rows `:1432`, result `:1469-1476`); `piecesOf` `:789`, `countText` `:794`;
  «الإنتاج»'s own count line `:2418`.
- Words: `public/js/i18n-admin-tools.js:109-137`; `q.jobs.*`, `q.orders.*` `public/js/i18n.js:1910-1917`; the note
  on rows as jobs `:1326`; `wh.ws.pc.*` `i18n-admin-warehouse-ws.js:27-30`; `wh.sd.*` `i18n-admin-warehouse-send.js`;
  `hj.*` `i18n-admin-house-jobs.js:38-50`, `:86-89`, `:227`.
- The message: `src/dispatch.js:107-145` (strings), `:203` (`arPieces`), `:237-267` (`quantityText`), `:393-478`
  (`whatsappText`, `whatsappTextMany`). The several-orders text in section 5 was produced by calling
  `whatsappTextMany` with made-up orders, in both languages.
- The route, its refusals and the activity line: `src/app.js:12457-12531`; `src/i18n.js:176-178`.
- «عند المطابع والورش»: `public/js/admin-house-jobs.js:280-285`, `:337-338`.
- A test pins today's words and will change with them: `test/send-batch-286.test.js:90` («القطعة ١ من ٢»).

Not done: no local server was started and nothing was walked with Playwright for this note; the screens are the
night review's pictures of the same code. Context7 did not connect and was not needed (no library fact is used).
No secret, sign-in name or customer's data is in this file; the names are the local copy's samples.
