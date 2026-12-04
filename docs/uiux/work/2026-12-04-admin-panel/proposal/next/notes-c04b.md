# Card 4, second picture: how the pictures were made (UI designer 1)

4 Dec 2026, evening. Spec: `c04b-ux.md`. Same method and data copy as the approved card 4 pictures (`../notes-1.md`):
`scratchpad/admin/ui1/data`, server on port 4471, Playwright Chromium, signed in as **ahmed (Operations)** through the
form, Arabic, 360 wide, touch, `deviceScaleFactor` 2, window 3,000 px tall. Run-time changes only; nothing was sent
(no send button was pressed; no message left the copy). Scripts: `scratchpad/admin/ui1/c4b.js` (1a, 1b),
`c4b2.js` (2), `c4b3.js` (3). Blue ring `#1d4ed8` drawn afterwards.

## What POD-1010's data has (checked by opening each piece's send panel)

- All three pieces offer the same six file chips, with the same two ticked by default: «PDF معاينة · تصميم
  العميل» and «فيلم DTF · PNG معكوس».
- Blanks: **كاب**: «خامتها السادة اتصرفت قبل كده» (already issued); **تيشيرت بولو** and **تيشيرت كورة**:
  «مفيش حاجة من مخزننا رايحة مع الشغلانة دي» (the printer or workshop brings it, or it is already with them).
  So **no ticked piece has a blank going on a slip**: no table, no «سلّم الخامة السادة…» tick, no slip is made.
- «مطبعة النخبة DTF (تجريبي)» has a test e-mail and a test WhatsApp number. Once picked, both «الإرسال عبر»
  chips are open and WhatsApp is chosen (its preference). (Correction to card 4's notes, done in `../notes-1.md`:
  the chips were greyed there only because nothing was picked yet.)
- The order is standard, not express; customer's day «الأحد، ٦ ديسمبر».

## 1. `img/c4b-1a-panel.webp` and `img/c4b-1b-panel.webp` (the panel, split after the file groups)

The approved panel (title «ابعت ٣ قطع لمطبعة أو ورشة واحدة», «POD-1010، ٣ من ٣ منتجات», «القطع المتعلّمة», the
single piece's cards hidden, the panel's foot «📤 … · ✂ خطة الشغل» hidden as the spec says), then:
- **Real clicks first:** the place picked (its radio), the agreed day typed (5 Dec 2026). Then the DOM changes.
- «لمين؟»: help line → «المطابع والورش اللي بتعمل كل القطع دي» (`pq.pick.whoHelp`); the "others" line
  («بيتعمل المنتج ده بس مش DTF…», `pr.s.others`) removed. The place card is today's.
- «الإرسال عبر»: today's chips, as the page draws them after the pick (WhatsApp chosen).
- «الملفات المرسلة»: three groups, each a heading «كاب · كحلي، مقاس واحد», «تيشيرت بولو · أبيض، L», «تيشيرت كورة ·
  أحمر، M» and a copy of today's chip set with today's defaults (the data's own, identical for the three).
- The day «12/05/2026» (the phone's own date field shows Latin digits, as today) with «العميل لازم يستلم الأحد، ٦
  ديسمبر»; the sample tick, unticked.
- «الخامة السادة اللي رايحة معاها»: today's block; its one line replaced by three: `wh.sd.issuedFor` for كاب and
  `wh.sd.nothingFor` for the two shirts (the data's truth).
- The note, empty; the button «إرسال» (`houses.sendNow`: no slip, so not `wh.sd.sendAnd`), on.
- 1a: «لمين؟» to the end of the file groups (1,298 CSS px); ring on the three file groups. 1b: the day to the button
  (650 CSS px); ring on the blanks block.

## 2. `img/c4b-2-message.webp` (the WhatsApp message as received)

The S3 text, built from today's message for each piece (I ran `whatsappText` in `src/dispatch.js` on the data
copy for each of the three items, reading only, and took each piece's lines): greeting, intro, «📅 مطلوب تبقى جاهزة
يوم: السبت، ٥ ديسمبر», «الطلب: POD-1010 · ٣ قطع», then per piece «القطعة ١ من ٣: كاب» with الكود، اللون / المقاس،
طريقة الطباعة، أماكن الطباعة، الكمية، الملفات (the two default files), then «روابط التحميل شغالة لحد الجمعة، ١١
ديسمبر.» and «شكرًا!». No sample line, no express line, no note (none in this state). Links drawn as «https://…»
(not real links). The bubble is a plain received chat bubble (white, on the start side, a top bar with «إبداع» and a
time «٨:١٥ م»), Cairo font. **Not an existing part** of the design system: a drawing of the printer's phone, made in
plain HTML for this picture only. Ring: «الطلب: …» and the three «القطعة … من ٣» heads. Drawn, not sent.

## 3. `img/c4b-3-sent.webp` (after a good send)

The same panel; the button row replaced by the result card (`.na-card film-done`, the film send's parts: bold line,
`small.muted`, a `.row` of buttons; display grid, gap 10, copied from `#film-sent .film-done`): «اتبعتت ٣ قطع
لـمطبعة النخبة DTF (تجريبي) ✓», «على الواتساب · هتبقى جاهزة السبت، ٥ ديسمبر», «اتفتح واتساب برسالة لـ مطبعة النخبة
DTF (تجريبي): اضغط إرسال هناك.», then «شوف «عند المطابع والورش»» (filled), «افتح واتساب تاني», «إقفل». The fields
above are drawn read-only (greyed). Crop: from the blanks block to the panel's end (700 CSS px). Ring: the result card.

## Where the pictures differ from the spec, and why

1. **No slip anywhere** (1b, 2, 3): POD-1010 has no blank of ours going with any piece (the cap's was issued; the
   shirts' come from the printer or workshop). So no slip table, no «سلّم…» tick, no «إرسال وتسليم الخامة السادة»,
   no «اتعمل إيصال التسليم WS-…» line with «🖨️ اطبع» in picture 3 (the spec's (c)3 lists one). "One hand-over
   slip for their blanks" (the card's question) **cannot be shown with this order**; another order would be needed,
   which I did not invent.
2. Blanks block: the spec says that if no piece has a blank of ours, today's `wh.sd.nothing` replaces the table. Here
   one piece's blank exists but was issued, and two have none of ours, so I drew one line per piece
   (`wh.sd.issuedFor` + `wh.sd.nothingFor` ×2) instead of the single `wh.sd.nothing`. The spec does not settle this
   mix; the UX designer should say which.
3. Price cell: the spec gives «سعر القطع دي» / «مجموع ٣ قطع». This place has no price list for these products, so
   today's card shows **no price cell**; none drawn (no «—» either, as today's card has none).
4. The house's name in the data is «مطبعة النخبة DTF (تجريبي)», so the done line and the message carry «(تجريبي)».
5. «إقفل»: the spec's word; today's panel close is the «✕» button.
6. In picture 3 the result card's three buttons do not fit on one line at 360: drawn on two lines (the filled one
   full width, then «افتح واتساب تاني» and «إقفل»).
7. «اتبعتت ٣ قطع لـمطبعة النخبة DTF (تجريبي) ✓» wraps onto two lines at 360 (the name is long); drawn as is.
8. The file groups make picture 1a long (1,298 CSS px for three pieces, six chips each, one per line at 360).

Not drawn (as the spec says): no place makes all, a piece refused, sending fails, two places' slips, one ticked,
another order ticked, the e-mail.

Redrawn (UX designer's correction): in `img/c4b-3-sent.webp` the plain button now reads «اقفل» (not «إقفل»); nothing else changed. Point 5 above refers to the old spelling.

## Hand-over pictures (after the owner's yes to card 21)

Same data copy, role (ahmed), state and run-time changes as the approved pictures. Scripts
`scratchpad/admin/ui1/h4b.js` (panel and after-send, both sizes) and `h4b2.js` (English message). Window 3,000 px
tall; crops as the approved ones. Files in `next/img/handoff/`:

| Approved | Computer, Arabic, 1366 | Phone, English, 360 |
|---|---|---|
| `c4b-1a-panel`, `c4b-1b-panel` | `c4b-1-panel-1366-ar.webp` (**one picture**: 1a and 1b fit in 1,434 CSS px at the panel's width) | `c4b-1a-panel-360-en.webp`, `c4b-1b-panel-360-en.webp` (same split) |
| `c4b-2-message` | none (see below) | `c4b-2-message-360-en.webp` |
| `c4b-3-sent` | `c4b-3-sent-1366-ar.webp` | `c4b-3-sent-360-en.webp` |

**The message:** today's builder has an English form: the message follows the language of the dashboard that sends
(`x-lang` header, `src/app.js:12035`; words `T.en` in `src/dispatch.js`). The English picture uses today's English
lines for each piece (from `whatsappText(…, lang: 'en')` run read-only on the data copy) plus the spec's new lines
`msg.orderPieces` "*Order:* POD-1010 · 3 pieces" and `msg.pieceOf` "*Piece 1 of 3: Baseball Cap*". No 1366 message
picture: the message is read on the printer's or workshop's phone; the dashboard's width does not change it (the
Arabic phone picture stands). The chat's top bar keeps «إبداع» (the contact's name on their phone) and the
printer's Arabic name is set apart from the English text (as the dashboard does), so it reads in its own direction.

**Choices the computer width forced (not seen by the owner), following the page as built today:**
1. The panel is today's 620 px side panel on the left (Arabic), over the dimmed «الإنتاج»; the picture shows the
   whole window width, scrolled with the panel.
2. «الإرسال عبر»: the two chips side by side; file chips several on a line (two or three), so each piece's group is
   three lines instead of five.
3. The day and the sample tick sit side by side (today's two-column `.send-grid` on the computer).
4. The comparison card's facts wrap inside the card as today («الأربعاء، ٢ ديسمبر» on two lines).
5. After the send, the result card's three buttons fit on one line.

**English I supplied (not in the spec's table nor on today's page):** "3 of 3 items" (the sub-line, as for card 4),
"· 1 piece" (each row, as for card 4), "Close" for the spec's «اقفل» (today's panel close is labelled "Close",
`sh.close`), "By WhatsApp · ready on Sat 5 Dec" (`film.sentWa` with the page's own date form). From the spec's table:
`pq.pick.title`, `pq.pick.list`, `pq.pick.whoHelp`, `wh.sd.issuedFor`, `wh.sd.nothingFor`, `pq.pick.done` ("3 pieces
sent to … ✓", {pieces} = `wh.ws.pc.few`), `msg.orderPieces`, `msg.pieceOf`. Everything else is the page's own English.
