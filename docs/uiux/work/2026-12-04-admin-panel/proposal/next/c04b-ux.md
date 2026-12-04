# Card 4, second picture: the bottom half of "send several pieces together" (UX spec)

Task 2026-12-04-admin-panel · follow-up to card 4 (approved 4 Dec, issue #286, "building waits for a second picture").
Reads with `../handoff/c04.md` (what is approved) and `../notes-1.md` (how the approved pictures were made).

**Users:** Operations (and Management), on a phone mostly, in «الإنتاج» › «مستني يتبعت», with an order whose several
pieces go to the same printer or workshop. They know today's single send panel well (#143, #261). Goal: one send,
one message to the printer or workshop, one hand-over slip for the blanks, then the pieces show under «عند المطابع
والورش». Storekeepers see the slip's outcome in «المخزن» as today.

## (a) The question the owner answers

**Arabic (as it goes on the card):** لما نبعت ٣ قطع من طلب واحد مع بعض: المطبعة أو الورشة يوصلها **رسالة واحدة**
فيها القطع الـ٣ وتحت كل قطعة ملفاتها، و**إيصال تسليم واحد** للخامة السادة بتاعتهم، وبعد الإرسال القطع الـ٣ تروح
«عند المطابع والورش» مع بعض؟

**English:** When we send 3 pieces of one order together, does the printer or workshop get **one message** listing the
3 pieces, each with its own files, and **one hand-over slip** for their blanks, with the 3 pieces then moving to
“At printers & workshops” together?

**We recommend: yes.** One WhatsApp tap can open only one WhatsApp window (the browser blocks a second one: today's
send opens the window before it asks the server for this reason, `public/js/admin.js:1352`), so "one message per
piece" would mean the team sending, coming back and sending again three times: what card 4 set out to end. The
printer gets one list to work from, and today's slip already carries several pieces (#202, picture ni-w1b).

## (b) Screens and states

All on POD-1010 unless said. Screens:

- **S1** «مستني يتبعت» with ticks and the bar (approved; only new states here).
- **S2** The send panel for the ticked pieces, from «لمين؟» down (the approved top part, unchanged, is not repeated).
- **S3** What the printer or workshop receives (WhatsApp text; the e-mail carries the same, as today's e-mail does).
- **S4** The panel after the send.

Words are listed in the table in (b.5); in the screens below they are named by key.

### b.1 S1, the list: states not drawn in the approved pictures

| State | What it shows |
|---|---|
| Nothing ticked | As approved: empty tick boxes, no bar. |
| One ticked | The bar with `pq.pick.count.one` «قطعة واحدة متعلّمة» · «شيل العلامات» · «ابعتهم مع بعض». «ابعتهم مع بعض» opens **exactly today's single send** for that piece (as the approved handoff's states table proposed). No new words. |
| Several ticked, one order | As approved. |
| A piece of **another order** ticked while pieces of one order are ticked | The ticks move to the new order: the earlier order's ticks are cleared, the new row is ticked, and for 6 seconds the bar's start side shows `pq.pick.moved` instead of the count («القطع اللي بتتبعت مع بعض لازم تكون من طلب واحد: شلنا علامات POD-1010.»), then the count again. One tap re-ticks. No dialog. (Why one order: see b.6.) |
| A ticked piece leaves the list (someone else sent it; the list refreshes) | Its tick goes with it; the count drops; with none left, the bar goes. No words (the list itself shows it gone). |
| No permission (not `can('production')`) | No tick boxes, no bar (as approved). |
| Empty group, loading, error, offline | As today («مستني يتبعت» empty line, loading, the list's error; offline: today's `msg.network`). Ticks are kept in memory across a refresh of the same rows. |

### b.2 S2, the send panel (from «لمين؟» down), in order

Top part as approved: title `pq.pick.title`, «POD-1010، ٣ من ٣ منتجات», card «القطع المتعلّمة» with the three rows.
Each row's small picture opens today's picture zoom (that is how the job card's picture shows for several pieces;
the single piece's picture-and-specs card stays hidden, as approved).

Then, top to bottom (each is today's part unless marked NEW):

1. **«لمين؟»** (`pr.s.who`), today's comparison (#143), one card per printer or workshop, nothing picked.
   - Line above the cards: `pq.pick.whoHelp` NEW «المطابع والورش اللي بتعمل كل القطع دي» (replaces the singular
     `pr.s.whoHelp` in this panel only).
   - Which ones: those set for **every** ticked product (a product with none set adds no limit, as for one piece today,
     where it lists everyone).
   - Each card's price cell: label `pq.pick.price` NEW «سعر القطع دي»; value the sum of each piece's price from that
     place's list; note under it `pq.pick.priceNote` NEW «مجموع ٣ قطع». If one piece has no price there: value «—»,
     note `pq.pick.noPriceOf` NEW «مفيش سعر لـتيشيرت كورة في قايمتها». The other cells (`pr.s.out`, `pr.s.onTime`,
     `pr.s.last`) and the tags («الأرخص»، «بيتأخر»، «جديدة») are today's, per place.
   - `pr.s.others` (places that make some of them but not this kind) is not shown in this panel (it is per product).
   - `pr.s.equal` under the cards, as today, until one is picked.
2. **«الإرسال عبر»** (`houses.via`): today's two chips, with today's greyed reasons (`houses.noEmail`,
   `houses.noWhatsApp`) and today's notices (`houses.addWhatsApp`, `houses.emailOff` / `houses.emailOffTeam`).
3. **«الملفات المرسلة»** (`houses.files`), now **one group per ticked piece**, in the order of the list:
   - a small heading per group: the piece as on its row: «كاب · كحلي، مقاس واحد» (product, then colour and size; no
     new words);
   - under it, **today's file chips for that piece** (`sendFormats`), ticked as today's single send ticks them
     (`sendDefaults`: e.g. the DTF film file for a DTF piece);
   - a group with no chip ticked shows under it `pq.pick.noFiles` NEW «اختار ملف واحد على الأقل لـتيشيرت بولو.» and
     the send button stays off.
4. **«هتبقى جاهزة يوم (المعاد المتفق عليه)»** (`houses.due`): **one** day for all, as approved; under it
   `houses.custDay` «العميل لازم يستلم …» (one order, one customer day). Day after it: `houses.afterCustomer`. Empty:
   `houses.dueNeeded`; a past day: `houses.duePast`.
5. **«محتاج عينة…»** (`houses.needsSample`): one tick for the send; ticked, every piece's trip asks for a sample and the
   message says so once (S3).
6. **«الخامة السادة اللي رايحة معاها»** (`wh.sd.title`), today's block (#202, ni-w1a / ni-w1b), asked **once for all
   the ticked pieces** (it already takes a list: `send-slip?jobs=a,b,c`):
   - tick `wh.sd.tick` «سلّم الخامة السادة مع الإرسال، على إيصال واحد» (or `wh.sd.tickKeeper` for whoever sends without
     handing over), «من» (`wh.sd.from`, the place the blanks leave from) and «بيسلّم» (`wh.sd.by`), as today;
   - the table: **one line per blank of every ticked piece**, columns as today (`wh.col.order`, `wh.sd.col.blank`,
     `wh.sd.col.need`, `wh.sd.col.at`, `wh.sd.col.on`; and `wh.sd.col.house` when the printer holds free pieces of
     ours). The order column reads POD-1010 on each line: kept, it is the approved table;
   - **a piece with no blank of ours** (the printer or workshop brings it, or it is already with them): it has no
     line; under the table `wh.sd.nothingFor` NEW «كاب: مفيش خامة سادة من مخزننا رايحة معاها (المطبعة/الورشة
     بتجيبها، أو هي عندهم أصلًا).» If **no** ticked piece has a blank of ours: today's `wh.sd.nothing` in place of the
     table;
   - **a piece whose blank was already issued**: no line; under the table `wh.sd.issuedFor` NEW «تيشيرت كورة: خامتها
     السادة اتصرفت قبل كده، مش هتتحط على الإيصال.»;
   - **blanks in two of our places** (the sending place is short and another place has them free): today's stage-2
     rule and choice, unchanged: `wh.sd.shortAt` + `wh.sd.hasThere`, then the two cards `wh.sd.coverThere` («{place}
     تسلّمهم بنفسها», by default) / `wh.sd.coverStock` («تحويل لـ{here} الأول»). Result: one slip from the sending place
     and one from the other place waiting for its storekeeper (S4). Never a stop;
   - the line under it: today's `wh.sd.oneSlip` «إيصال تسليم واحد لـ{house}: {pieces}، من غير أسعار.» (or
     `wh.sd.noSlip`, `wh.sd.noSlipHouse`, `wh.sd.waitsFor`).
   - Whoever has no warehouse access does not see the block (as today).
7. **«ملاحظة للمطبعة/الورشة (اختياري)»** (`houses.note`): one note for the whole message.
8. **The send button** (filled, the panel's only one): today's words: `pr.s.pickFirst` «اختار مطبعة أو ورشة الأول»
   until one is picked; then `houses.sendNow` «إرسال», or with a slip `wh.sd.sendAnd` «إرسال وتسليم الخامة السادة
   ({pieces})» / `wh.sd.sendAndAsk`. Off while: no place, no way to send, a piece with no file, no day. While sending:
   `houses.sending` «جارٍ الإرسال…». The single panel's «📤 إرسال للمطبعة/الورشة» · «✂ خطة الشغل» foot is not shown
   (the plan is per piece; planned pieces cannot be ticked).

**S2 states**

| State | What it shows |
|---|---|
| Loading the comparison | `pr.s.loading` «بنجيب المقارنة…» until every ticked piece's answer is in. |
| Comparison failed | As today: everyone listed, with `pq.pick.noneSet`'s wording (below). |
| No printers or workshops at all | Today's `houses.none` + `houses.goSetup`. |
| None set for any ticked product | `pq.pick.noneSet` NEW «لسه مفيش مطبعة أو ورشة متحددة للقطع دي. دي كلهم:» + `pr.s.setUp`, then every place (today's single-piece rule, in the plural). |
| **No printer or workshop makes all of them** | In place of the cards: `pq.pick.none` NEW «مفيش مطبعة أو ورشة بتعمل كل القطع دي. ابعت كل مجموعة لوحدها:», then one line per place that makes some: «**مطبعة النخبة DTF**: كاب، تيشيرت بولو» with a plain button `pq.pick.only` NEW «ابعت دول بس» (keeps those ticked, unticks the rest, the panel redraws for them; the others stay waiting in the list). A piece nobody makes: `pq.pick.nobody` NEW «تيشيرت كورة: مفيش مطبعة أو ورشة متحددة ليه.» + `pr.s.setUp`. The rest of the panel (files, day, slip, note, button) is hidden until a group is chosen. A group of one opens today's single send. |
| Picked, no way to send (test data) | As today: both chips greyed with their reasons; button off. |
| Ready | Button on. |
| Sending | Button `houses.sending`, off; the rest read-only. For WhatsApp, the window opens at the tap, as today. |
| **A piece refused by the server** (assumed all-or-nothing: nothing is sent) | Red line over the button: `pq.pick.refused` NEW «مفيش حاجة اتبعتت. تيشيرت كورة: الشغلانة دي لسه مش جاهزة للطباعة: محتاجة مراجعة أو موافقة العميل على الملفات الحالية.» (the reason is the server's own words: `notApproved`, `fileBeingReplaced`, `jobMoved` for one sent meanwhile, `whIssued`), with a plain button `pq.pick.drop` NEW «شيلها وكمّل بالباقي» (unticks it; the panel stays for the rest; nothing typed is lost). A cancelled or unpaid order refuses the whole send with today's `orderCancelled` / `notPaidYet` (one order: it is all its pieces), and no «شيلها» button. The WhatsApp window opened at the tap closes. |
| **Sending fails** (e-mail down, no connection) | Red line: the server's words (`houseEmailFailed` «معرفناش نبعت الإيميل. جرّب تاني أو ابعت على واتساب.») or `msg.network`. Nothing was sent, nothing recorded; ticks, choices and note kept; button back on. |
| The slip refused before sending (the shelf changed) | As today: the send is refused with the slip's words (e.g. `whNotOnShelf`), nothing sent. |
| The slip refused after sending | As today (`after()` → `slipError`): the send stands; the block's red line says why; the slip is made from «المخزن» → «الورش». |
| Biggest case | An order of 12 pieces, each with 3 files: the panel's list and file groups grow (the panel scrolls; nothing is cut); title uses `.many` «ابعت ١٢ قطعة لمطبعة أو ورشة واحدة». The message grows with it (see e). |

### b.3 S3, what the printer or workshop receives

**One** message for all the ticked pieces (WhatsApp text, or one e-mail). It is today's message (`src/dispatch.js`
`whatsappText` / `emailBody`) with the order said once and one block per piece. Arabic, for POD-1010 (lines in
`*…*` are bold in WhatsApp):

```
أهلًا مطبعة النخبة DTF،
من فضلك اطبعوا الشغل ده لـ إبداع:

[*⚡ طلب سريع: …*                      only an express order, as today]
[*🧪 عينة الأول: …*                     msg.sampleMany, only with the sample tick]
*📅 مطلوب تبقى جاهزة يوم: …*

*الطلب:* POD-1010 · ٣ قطع                (msg.orderPieces NEW)

*القطعة ١ من ٣: كاب*                     (msg.pieceOf NEW)
*الكود:* …
*اللون / المقاس:* كحلي، مقاس واحد
*طريقة الطباعة:* …
*أماكن الطباعة:* …
*الكمية:* …
*الملفات:*
• <file words>: <link>

*القطعة ٢ من ٣: تيشيرت بولو*
… (same lines)

*القطعة ٣ من ٣: تيشيرت كورة*
… (same lines)

*ملاحظة:* …                              (only with a note)

روابط التحميل شغالة لحد …
شكرًا!
```

- Each piece's lines are today's (`jobLines`) without its «الطلب» line, which is said once at the top.
- E-mail: subject `msg.subjectMany` NEW «شغل طباعة POD-1010 · ٣ قطع»; the body is the same, each piece as today's
  table with its own file list; files attached when all of them together fit (today's 10 MB rule, now for the sum),
  else links only, as today.
- The message words live in `src/dispatch.js` (T.en / T.ar), not in `public/js/i18n*.js`; keys below are named
  `msg.*` for this spec only.

### b.4 S4, the panel after a good send

In place of the button row, a result card (the «فيلم DTF» result card's parts, `.na-card film-done`):

1. `pq.pick.done` NEW «اتبعتت ٣ قطع لـمطبعة النخبة DTF ✓» (bold).
2. Under it, how and the day: today's `film.sentWa` «على الواتساب · هتبقى جاهزة {date}» or `film.sentEmail`.
3. For WhatsApp, today's `houses.sentWhatsApp` «اتفتح واتساب برسالة لـ {house}: اضغط إرسال هناك.» and the button
   `houses.openWhatsApp` «افتح واتساب تاني».
4. The slip lines, from today's block: `wh.sd.made` «اتعمل إيصال التسليم WS-… مع الإرسال: {pieces} لـ{house}.» with
   «🖨️ اطبع» (`wh.ws.print`); a second place's slip: `wh.sd.madeWait` «… من {place}، مستني {who} يسلّمهم.».
5. Buttons: `film.seeHouses` «شوف «عند المطابع والورش»» (filled) and «اقفل» (today's panel close).

At the same time: a toast with `pq.pick.done` (e-mail; for WhatsApp the window is the signal, as today); the ticks
and the bar are cleared; on the list's refresh the three rows leave «مستني يتبعت» and show under «عند المطابع والورش»,
each its own row with the same agreed day (one trip each, one «استلمناها» per trip is card 4's other picture).

### b.5 Words

| key | English | Arabic | |
|---|---|---|---|
| `pq.pick.count.one` | 1 ticked | قطعة واحدة متعلّمة | from the approved handoff (not drawn) |
| `pq.pick.moved` | Pieces sent together must be from one order: {order} was unticked. | القطع اللي بتتبعت مع بعض لازم تكون من طلب واحد: شلنا علامات {order}. | NEW |
| `pq.pick.whoHelp` | The printers & workshops that make all these pieces | المطابع والورش اللي بتعمل كل القطع دي | NEW |
| `pq.pick.price` | Price of these pieces | سعر القطع دي | NEW |
| `pq.pick.priceNote` | Total for {pieces} | مجموع {pieces} | NEW ({pieces} = `wh.ws.pc.*`, four forms) |
| `pq.pick.noPriceOf` | No price for {product} in their list | مفيش سعر لـ{product} في قايمتها | NEW |
| `pq.pick.noneSet` | No printer or workshop is set for these pieces yet. These are all of them: | لسه مفيش مطبعة أو ورشة متحددة للقطع دي. دي كلهم: | NEW |
| `pq.pick.none` | No printer or workshop makes all these pieces. Send each group on its own: | مفيش مطبعة أو ورشة بتعمل كل القطع دي. ابعت كل مجموعة لوحدها: | NEW (rewords the first spec's `pq.pick.none`) |
| `pq.pick.only` | Send just these | ابعت دول بس | NEW |
| `pq.pick.nobody` | {product}: no printer or workshop is set for it. | {product}: مفيش مطبعة أو ورشة متحددة ليه. | NEW |
| `pq.pick.noFiles` | Choose at least one file for {product}. | اختار ملف واحد على الأقل لـ{product}. | NEW |
| `pq.pick.refused` | Nothing was sent. {product}: {why} | مفيش حاجة اتبعتت. {product}: {why} | NEW ({why}: the server's own words) |
| `pq.pick.drop` | Take it out and send the rest | شيلها وكمّل بالباقي | NEW |
| `pq.pick.done` | {pieces} sent to {house} ✓ | اتبعتت {pieces} لـ{house} ✓ | NEW ({pieces} = `wh.ws.pc.*`) |
| `wh.sd.nothingFor` | {product}: nothing from our stock goes with it (the printer or workshop brings the blank, or it is already with them). | {product}: مفيش خامة سادة من مخزننا رايحة معاها (المطبعة/الورشة بتجيبها، أو هي عندهم أصلًا). | NEW |
| `wh.sd.issuedFor` | {product}: its blanks were already issued, so they are not on the slip. | {product}: خامتها السادة اتصرفت قبل كده، مش هتتحط على الإيصال. | NEW |
| `msg.orderPieces` (dispatch) | *Order:* {order} · {pieces} | *الطلب:* {order} · {pieces} | NEW; {pieces} in four forms: 1 piece / 2 pieces / {n} pieces · قطعة واحدة / قطعتين / {n} قطع / {n} قطعة |
| `msg.pieceOf` (dispatch) | *Piece {i} of {n}: {product}* | *القطعة {i} من {n}: {product}* | NEW (Arabic digits in Arabic) |
| `msg.subjectMany` (dispatch) | Print job {order} · {pieces} | شغل طباعة {order} · {pieces} | NEW (same four forms) |
| `msg.sampleMany` (dispatch) | 🧪 Sample first: print ONE piece of each item first and send us a photo of each. Print the rest only after we confirm. | 🧪 عينة الأول: اطبعوا قطعة واحدة بس من كل منتج الأول وابعتولنا صورها، والباقي يتطبع بعد ما نأكد عليكم. | NEW |

Reused unchanged (keys as found): `pr.s.who`, `pr.s.loading`, `pr.s.equal`, `pr.s.setUp`, `pr.s.pickFirst`,
`pr.s.out`, `pr.s.onTime`, `pr.s.last`, `houses.via`, `houses.byEmail`, `houses.byWhatsApp`, `houses.noEmail`,
`houses.noWhatsApp`, `houses.addWhatsApp`, `houses.emailOff`, `houses.emailOffTeam`, `houses.files`, `houses.due`,
`houses.custDay`, `houses.afterCustomer`, `houses.dueNeeded`, `houses.duePast`, `houses.needsSample`, `houses.note`,
`houses.sendNow`, `houses.sending`, `houses.sentWhatsApp`, `houses.openWhatsApp`, `houses.sentEmail`, `houses.none`,
`houses.goSetup`, `film.sentWa`, `film.sentEmail`, `film.seeHouses`, `wh.sd.*` (block as today), `wh.ws.print`,
`wh.ws.pc.*`, `msg.network`; server words `orderCancelled`, `notPaidYet`, `notApproved`, `fileBeingReplaced`,
`jobMoved`, `whIssued`, `houseEmailFailed`; message words `hello`, `intro`, `express`, `due`, `sku`, `colour`,
`method`, `sides`, `qty`, `files`, `note`, `attached`, `expires`, `thanks` (`src/dispatch.js:106-135`).

Note: today's label `houses.files` reads «الملفات المرسلة» (`public/js/i18n.js:1752`), not «الملفات اللي هتتبعت» as the
brief recalled; the spec keeps today's words.

### b.6 One order, or several? One order.

Keep the ticks to **one order**, as the card says. The server would not stop several orders (the slip already takes
jobs of several orders, `src/warehouse-routes.js:1484-1560`; each job charge carries its own order,
`src/app.js:12125-12140`), but the panel and the message are built round one order: the express banner and the
customer's day are per order (`src/dispatch.js` `isExpress(order)`; `houses.custDay` / `houses.afterCustomer`,
`public/js/admin.js:1250-1252`), cancelled / unpaid are per order (`src/app.js:11999-12000`), the slip's sending place
defaults to the first order's (`src/warehouse-routes.js:1488`, `:1604`), and the approved sub-line reads «POD-1010، ٣ من
٣ منتجات». Several orders would need each of these said per piece and its own picture (it is listed as such in the
handoff). With one order, a cancelled or unpaid order refuses the whole send cleanly, and the message says the order
once.

## (c) Pictures for the UI designer (360 px, Arabic, ahmed / Operations, POD-1010's three pieces, «مطبعة النخبة DTF (تجريبي)» picked)

Made as the approved ones (`../notes-1.md`): run-time changes on a local copy, today's parts only.

1. **`img/c4b-1-panel.webp`: the send panel below «لمين؟», place picked.** From the picked card down: «الإرسال عبر»
   (greyed, test data, as in the approved pictures), «الملفات المرسلة» with three groups (each piece's heading and
   its chips, today's defaults ticked), one agreed day with «العميل لازم يستلم …», the sample tick, «الخامة السادة
   اللي رايحة معاها» for the three pieces (if POD-1010's data has a piece with no blank of ours, show
   `wh.sd.nothingFor` for it; if not, show the three lines and say so in the notes), the note, the filled button.
   Ring: the three file groups and the slip block.
2. **`img/c4b-2-message.webp`: the WhatsApp message as the printer receives it**, the S3 text for POD-1010 in a plain
   phone chat bubble (the text the builder would put in the link; the test printer has no number, so this is drawn,
   not sent; say so in the small print). Ring: «الطلب: POD-1010 · ٣ قطع» and the three «القطعة … من ٣» heads.
3. **`img/c4b-3-sent.webp`: the panel after the send** (S4): «اتبعتت ٣ قطع لـمطبعة النخبة DTF ✓», «على الواتساب ·
   هتبقى جاهزة …», «افتح واتساب تاني», one slip line with «🖨️ اطبع», «شوف «عند المطابع والورش»». Ring: the result card.

Not drawn (described above): no place makes all, a piece refused, sending fails, two places' slips, one ticked,
another order ticked.

## (d) What changes of what he approved

Nothing approved is removed or restyled. Added to what he approved:
- In this panel only, the comparison (#143, 1 Dec) reads in the plural (`pq.pick.whoHelp`) and its price cell shows the
  sum for the pieces (`pq.pick.price`, `pq.pick.priceNote`); `pr.s.others` is not shown here. The single send is
  unchanged. "Nothing ticked before you pick" is kept.
- The files block (#67, 29 Nov; send panel #143) shows one group per piece.
- The blanks block (#202, 3 Dec, live #261) is asked once for all the pieces (its several-pieces table, ni-w1b, is
  already approved) and gains two lines (`wh.sd.nothingFor`, `wh.sd.issuedFor`).
- The message to the printer or workshop (today's text) gains a several-pieces form; the one-piece message is
  unchanged.

## (e) Depends on the main chat (questions 1 to 6 on #286, not answered yet)

- **Q1, one send:** designed as **one new route, all-or-nothing** (every piece checked, and the slip dry-checked,
  before any file is made or message sent; then all pieces recorded together). If the main chat calls the single
  route once per piece instead, "one message" cannot hold and the refusal state changes (some sent, some not): this
  spec would need redoing.
- **Q2, the message:** assumes one WhatsApp link can carry the whole text. A long order (10+ pieces with Arabic text
  and links) makes a very long link; the main chat to say where it stops working. If there is a limit, the simpler
  answer is a cap on pieces per send (the bar says so), not several messages. E-mail: today's 10 MB rule applied to
  the sum.
- **Q3, the slip:** assumes `handOverForSend` gets all the ticked jobs at once, as it already allows
  (`jobs: [...]`, one sending place, stage-2 cover from another place). The per-piece lines
  `wh.sd.nothingFor` / `wh.sd.issuedFor` read the `send-slip` answer as it is today (a job with no lines; `issued: true`
  per job, `src/warehouse-routes.js:1534`). Today one piece already issued refuses the whole slip (`whIssued`,
  `:1590`): the main chat to say whether the others' slip can still be made, else that piece is refused as in S2.
- **Q4, the comparison:** assumes the panel asks today's per-piece comparison for each piece and keeps the places
  common to all, adding their prices. A server answer for the lot would do the same.
- **Q5, several orders:** not used (b.6).
- **Q6, rows without the send button:** assumed not tickable (planned items, plain blank items, items in review), as
  in the approved handoff. A planned item therefore never reaches this panel, so «خطة الشغل» and steps are not here.
- **"Already sent" meanwhile:** today's single route re-sends a piece that is already away (`src/app.js:12023`,
  `:12153`). For several, this spec assumes the new route refuses a piece no longer waiting, with `jobMoved`.

## (f) Not designed here

- Ticking pieces of several orders for one printer or workshop (its own picture).
- One «استلمناها» for what one trip brought (its own picture).
- Planned items (steps, parts) sent together.
- Sending several pieces from the job card (#67) itself; only from the list's bar.
- The computer width and English pictures (the builder's set, after his yes).
- The faults on the same screens (F4, F5, F10, F21; #279, #282).

## What I checked in the code

- Single send route, checks and order of work: `src/app.js:11981-12168` (refusals 11996-12026; slip dry check 12028;
  files 12039-12070; message 12088-12106, e-mail attach ≤ 10 MB at 12095; slip made, charges, trip, status 12111-12165).
- Film send, the several-pieces model (one message, all pieces checked first, one `store.mutate`): `src/app.js:12180-12290`;
  its panel and result card: `public/js/admin.js:202-270`.
- Message builders and their words: `src/dispatch.js:106-135` (T), `:377` `whatsappText`, `:400` `emailBody`, `jobLines`.
- Send panel parts and order: `public/js/admin.js:1192` `loadCompare`, `:1205` `sendChoices`, `:1237` `sendPanel`
  (files 1266-1268, day and sample, slip block, note, button), `:1352` WhatsApp window opened at the tap.
- File choices and defaults: `public/js/admin.js:1118` `sendFormats`, `:1147` `sendDefaults`, `:2277` `sendFileWords`.
- Comparison route (one item): `src/app.js:11879-11898`.
- Blanks block, several jobs, short lines and cover: `public/js/admin-warehouse-send.js:1-330` (`html` at 237,
  `wh.sd.nothing` at 267, `label` at 313); `send-slip` route `src/warehouse-routes.js:1484-1560`; `handOverForSend`
  `:1582-1650`.
- Words: `public/js/i18n.js:1721-1767 (and 1737 emailOffTeam)` (houses.*), `:2284-2288` (film.*), `:363` msg.network; `public/js/i18n-admin-tools.js:108-127`
  (pr.s.*); `public/js/i18n-admin-warehouse-send.js` (wh.sd.*); `public/js/i18n-admin-warehouse-ws.js:27-30` (wh.ws.pc.*);
  server refusals `src/i18n.js:20, 172-176, 280, 284, 297, 419, 435-437`.
- The dashboard was not run for this spec (not needed for the brief).
