# Tonight's sheet: how designer 1's pictures were made (C1, C8, C4, C9, C16)

UI designer 1, 4 Dec 2026, evening. Method as `../2026-12-04-owner-questions/notes.md` §Method: a copy of the final
golden data (`scratchpad/admin/ui1/data`), `PREVIEW_LOCK=off PORT=4471 … node server.js` from the repository root,
Playwright Chromium, Arabic, signed in through the sign-in form as the card's role, `deviceScaleFactor` 2, touch at
360. The window is 3,000 px tall so the fixed bottom bar stays outside every crop (the layout at 360 wide is the same;
a crop of 780 px = one phone screen, of which the bottom bar would cover the last 60 px on a real phone). AFTER = the
same page, same session and data, changed at run time only (`page.evaluate`, `page.addStyleTag`). Blue ring `#1d4ed8`
drawn on the picture afterwards (SVG overlay), same rectangle in BEFORE and AFTER. WebP, each under 120 KB. Scripts:
`scratchpad/admin/ui1/c1.js`, `c8.js`, `c4.js`, `c9.js`, `c16.js` (shared `lib.js`, a copy of designer 2's).

---

## C1. A card on «اليوم» opens exactly what it counts

**Files:** `img/c1-before.webp`, `img/c1-after.webp` (both y 0 to 780, the first phone screen).

**BEFORE:** mona (Management), 360. `/admin` → «اليوم» → tap the card `.na-need` «رجعت ومستنية الفحص» (٢). It lands
on «الإنتاج» (`#tab-queue`) at the top, filter «الكل» pressed (`#stats .stat-all.on`), the first group «مستني يتبعت»
with its rows. No row that came back is in view. Ring: the filter row and the first rows (y 116 to 562).

**Measured on the BEFORE (confirms the card):** the first «سليمة ✓» is at **y 5,517** = **7.1 phone screens** of
780 px (5,517 / 780 = 7.07; the study's corrected 7.0 used another screen height; either way "about 7 screens").
The page is 8,766 px high and lists 23 rows before the filter.

**AFTER (run time):**
- The real, existing filter «رجعت ومستنية الفحص ٢» pressed by a click on `#stats [data-q-filter="back"]` (today's
  behaviour: only its group shows). The filter row scrolled sideways so the pressed button is in view (today it is
  off the screen at the end of the line, sixth of nine; the card's change must bring it into view).
- Redrawn (coordinator, after cards.md card 1): **no text changed**. `.q-showing` shows today's own words when that filter is pressed: «بتعرض: **الشغل اللي رجع ومستني الفحص بس** (شغلانتين)» · «اعرض الكل ✕».
  With that two-line box, the first row's top is at **y 443** (not 391) and the first «سليمة ✓» at **y 553**, still in the first screen. The spec's "by y 400" is missed by 43 px.
- Rows unchanged (`.queue-row` in `#back-list`).
- Ring lengthened in both pictures (coordinator): now y 116 to 612 (was 562), so in the AFTER it closes under the first row's «سليمة ✓» buttons; same rectangle in the BEFORE.

**Parts:** `#stats .stat.on` (pressed filter, pink ring kept: K1), `.q-showing` + `.q-all`, `.queue-row`,
`.queue-actions`. Nothing new.

**Numbers the AFTER shows:** 2 rows listed (instead of 23 across all groups); the first row's top at **y 443**
(spec: by y 400, missed by 43 px); the first «سليمة ✓» at **y 553**, in the first screen. From 7 screens down to 0 (one tap, as
today).

**Differences from the spec:**
1. Today the whole AFTER already exists one tap away: pressing the filter «رجعت ومستنية الفحص» gives exactly this
   screen (the line too, word for word). The card's change is that the «اليوم» card presses it for you. The card
   should not suggest the filter or the line are new.
2. On a 360 phone the pressed filter is out of view in the scrolling line unless the line scrolls to it; the AFTER
   shows it scrolled into view. That scroll is part of what the yes covers.
3. The empty state and «opened from the menu starts on الكل» are not drawn (not in this data's state).

---

## C8. The big button is only the next step that can work

**Files:** `img/c8-before.webp` (951 CSS px: the panel from «مراحل الطلب» to its end), `img/c8-after.webp`
(477 CSS px: the same start, to the panel's end; shorter because the folded part is shorter).

**BEFORE:** ahmed (Operations), 360. `/admin` → «كل الطلبات» (`[data-tab=orders]`) → the row POD-1008 → its panel
(`.na-panel.na-panel-order`, the `[data-ship-box]`), cropped from «مراحل الطلب» (y 1,207) to the panel's end
(y 2,158). Shows the four shipping fields (`.ship-fields`: «شركة الشحن», «رقم التتبع», «لينك التتبع», «الاستلام
المتوقع»), the e-mail hint, and `.ship-actions` «حفظ» · red «سجّل إنه اتشحن» · «سجّل إنه اتسلّم». Ring: from the
fields to the buttons.

**State of the order (seen in the panel):** paid (Vodafone Cash), «قيد التنفيذ», 8 pieces: 2 «خلص», 5 «بيتعمل»,
1 «في الانتظار». Steps: «تم الطلب», «بدأ التنفيذ» done; «خلص», «اتشحن», «اتسلّم» «لسه».

**AFTER (run time):**
- `.ship-fields` replaced by one `p.na-note` (grey): «الشحن بيفتح لما كل القطع تتفحص (٢ من ٨ خلصوا)» (2 of 8 from
  the order's own count «طلب ١٠٠٨: ٢ من ٨ خلصوا» on the «الإنتاج» rows).
- Removed: «حفظ» (saves the folded fields), the red «سجّل إنه اتشحن», «سجّل إنه اتسلّم» (cannot work before
  shipping), and so the whole `.ship-actions` box (no empty foot, ds.md C8).
- Removed with the fields: the shipping hint «إرسال الإيميل مش متظبط… الشحن: ابعتله رقم التتبع واتساب أو تليفون.»
  (it only explains the fields; it comes back with them).
- Kept unchanged: «مراحل الطلب», «إلغاء الطلب», «ملاحظات الفريق» + «ضيف ملاحظة», everything above the crop.

**Parts:** `.na-note` (grey), the panel's existing cards. Nothing new.

**Numbers the pictures show:** BEFORE 3 buttons and 4 fields in the shipping part, 1 filled (red); AFTER 0 buttons,
1 grey line; the crop shrinks from 951 to 477 CSS px (about 474 px less to scroll in this panel). The «all 12
unshipped orders» number was not re-counted here; the pictures show one order only.

**Differences from the spec / notes:**
1. The spec does not say what happens to «حفظ», «سجّل إنه اتسلّم» and the shipping hint; I removed them with the
   fields (none of them works while shipping is closed). The card should say "the shipping fields and their three
   buttons fold to one line".
2. Fault F22 is present: the payment screenshot in the payment box (above the crop) loads as a broken picture for
   Operations (403 in the console). Not in either crop; the small print applies only if the sheet shows the top of
   the panel.
3. The table of other states (not paid, shipped, delivered) is not drawn: one order, one state, as the card's
   picture.

---

## C4. Send several pieces of one order in one go

**Files:** `img/c4-before-1.webp`, `img/c4-after-1.webp` (the list, one phone screen 780 px with the bottom bar, as
a phone shows it); `img/c4-before-2.webp`, `img/c4-after-2.webp` (the send panel, y 0 to 1,240).

**The order found:** **POD-1010**, three pieces all in «مستني يتبعت», all three offered only **«مطبعة النخبة DTF
(تجريبي)»** in the send panel's comparison: «كاب» (كحلي، مقاس واحد), «تيشيرت بولو» (أبيض، L), «تيشيرت كورة»
(أحمر، M). So the card can say "three pieces" (it matches the study's three-piece order). Checked for every row of
«مستني يتبعت» (9 rows): POD-1008 → the CNC workshop; POD-1013/1016/1029 → «ورشة الأمل…» (three different orders);
POD-1019/1030 → «مطبعة السلام…».

**BEFORE-1:** ahmed (Operations), 360, window 780 (bottom bar in view). «الإنتاج» → filter «مستني يتبعت»
(`#stats [data-q-filter="print"]`), scrolled so the three POD-1010 rows are on the screen (y 90 to 604). Each row has
its own filled «📤 إرسال للمطبعة/الورشة». Ring: the three rows.

**AFTER-1 (run time):** every `.queue-row` in `#up-next` gets a 44 × 44 tick (`label.tl-tick` + 22 px checkbox,
accent) as a first column (`grid-template-columns: 44px auto minmax(0,1fr)`; actions span the row); the three POD-1010
rows ticked, the others not; a `.na-savebar` fixed above the bottom bar (`bottom: var(--na-bottom-h)`):
«٣ متعلّمين» on the start side, «شيل العلامات» (plain `.btn`), «ابعتهم مع بعض» (`.btn-primary`), all 44 px.
The rows' own filled send buttons are kept (K4).

**BEFORE-2:** the same, tap the «كاب» row's «📤 إرسال للمطبعة/الورشة» → the job panel (`#na-panel`) opens for that
one piece: head «كاب … POD-1010، منتج ١ من ٣», then its picture and specs, the print files, and only then «لمين؟»
(the comparison starts at y 1,016). Ring: the head (one piece).

**AFTER-2 (run time):** the same panel: head title → «ابعت ٣ قطع لمطبعة أو ورشة واحدة» (`pq.pick.title`), the
piece's tags removed, sub-line «POD-1010، ٣ من ٣ منتجات»; a new first `.na-card` «القطع المتعلّمة» with a `.na-list` of
three `.na-row`s (52 px picture, product, colour/size, «١ قطعة», order number as `.na-sku`); the single piece's
picture/spec card, files card, «خطة الشغل», «العميل والعنوان» and «في مشكلة في الملف ده؟» hidden. The send card (#261)
below is unchanged: «لمين؟» starts at y 465. Ring: head + the list.

**Parts:** `.tl-tick` pattern (N3), `.na-savebar`, `.btn` / `.btn-primary`, `.na-card` + `h3`, `.na-list` /
`.na-row`, `.na-sku`. The tick column (N3) is the named new part.

**Numbers the pictures show:** today 3 filled send buttons for one order's 3 pieces, and a panel that names one
piece; after: 3 ticks, 1 filled «ابعتهم مع بعض», and a panel listing the 3 pieces. The comparison moves up from
y 1,016 to y 465 (the single piece's picture and files are not shown). The study's "26 taps, 5 typed fields,
three WhatsApp messages" is not shown by these pictures.

**Differences from the spec / things the card must not claim:**
1. CORRECTED (card 4b, later): «مطبعة النخبة DTF (تجريبي)» **has** a test e-mail and a WhatsApp number. Both «الإرسال عبر»
   choices are greyed in the approved picture only because no printer or workshop is picked yet (today's behaviour);
   once it is picked, both open and WhatsApp is chosen (see `next/img/c4b-1a-panel.webp`).
2. The comparison's words stay singular («المطابع والورش اللي بتعمل المنتج ده»): today's text, not reworded.
3. The files to send («الملفات المرسلة») are still those of the one piece (the cap); per-piece files for several
   pieces are not designed by the spec. The blanks slip block («الخامة السادة اللي رايحة معاها») below the crop
   is the cap's only («اتصرفت قبل كده»). The spec's single blanks slip for all pieces is not drawn.
4. The bar is drawn fixed above the bottom bar (that is where `.na-savebar` sits on phones); not sticky inside the
   list as on the computer.
5. The toast, the "no printer makes all of them" and the refusal states are not drawn (not in the data's state).

---

## C9. One name for the customer's day

**Files:** `img/c9-before.webp`, `img/c9-after.webp` (both y 0 to 975: the top of «كل الطلبات» and the first two
order cards).

**BEFORE:** mona (Management), 360. «كل الطلبات» (`[data-tab=orders]`), the sort (`.of-sort select`) set to «ميعاد
التسليم، الأقرب الأول» (value `due`, a real choice made in the page). A native list cannot be photographed open,
so the picture shows the sort closed with that choice in it. Rows: `tr.order-row` as cards; the line «الاستلام
المتوقع: …» is `.oc-order .muted`. Two rings (same spots in both): the sort, and the first card's date line.

**AFTER (run time):** the option's text → «معاد العميل، الأقرب الأول»; every «الاستلام المتوقع» in the order cards →
«معاد العميل» (33 lines changed, one per order). Nothing else.

**Parts:** none new; words only.

**Numbers the pictures show:** two names in the BEFORE («ميعاد التسليم» in the sort, «الاستلام المتوقع» on the cards),
one in the AFTER («معاد العميل» in both). The spec's "four names" is not shown by these pictures (the board's and
the payment box's names are on other screens); the card can say "two of the four names are on this screen".

**Differences from the spec / notes:**
1. On a 360 phone the sort box is cut: «ميعاد التسليم، الأق…» today, «معاد العميل، الأقر…» after (the box is
   149 px wide). The new name is shorter by two letters but still cut. True to the page; not changed.
2. Two rings instead of one (the word changes in two places).
3. Noticed, not this card's: the sort "soonest first" puts cancelled POD-1003 first (day 27 Nov, past), and a
   cancelled order still shows its customer's day. POD-1004 shows both «اتلغى» and the tag «مستنية الدفع». For the
   faults list if not already there (the spec's "a sentence shows only while it is true").

---

## C16. Where «مستني الدفع» sits in «الإنتاج» (two pictures, neither better)

**Files:** `img/c16-a.webp` (as built today: «مستني الدفع» last), `img/c16-b.webp` («مستني الدفع» first); both
y 0 to 1,140. Ring on the same rectangle in both: the first group under the filters (y 176 to 506).

**c16-a:** mona (Management), 360. «الإنتاج» as it opens (filter «الكل»). The first group is «مستني يتبعت»
(9 rows). «مستني الدفع» (`#awaiting-pay`) is the **last** group, at **y 7,854** of an 8,766 px page (about 10 phone
screens down), 5 orders: POD-1022, 1025, 1026, 1027, 1028 (two with «تحويل للمراجعة»). Its count is the
filter «٥ مستني الدفع», fourth in the scrolling filter line, **off the screen to the left** at 360 in both pictures
(only «الكل», «مستني مراجعتك ٢», «متأخر ١» are in view).

**c16-b (run time):** `#awaiting-pay` moved to just under `#q-showing` (above «مستني يتبعت»), unchanged; under each
order number one line with the customer's name (`div.muted`, 13.5 px; names taken from the same orders' cards in
«كل الطلبات», all made-up test names). The group is 951 px high, so the whole first phone screen is «مستني الدفع»;
«مستني يتبعت» starts at y 1,151 (just below the crop). The rows are the page's own `.card.pay-row` (not
`.queue-row` as ds.md says), each with its filled «راجع الدفع» (approved, unchanged). Not marked as better.

**Parts:** `#awaiting-pay`, `h2.q-h`, `.pay-row`, `.muted`. Nothing new.

**Numbers the pictures show:** a: «مستني الدفع» not on the first screen (10 screens down); b: on the first screen,
and «مستني يتبعت» moves down by about 950 px (from y 176 to about y 1,151).

**Differences / notes:**
1. ds.md says the rows are `.queue-row`; they are `.card.pay-row`.
2. Noticed, for the faults list: «الإنتاج» counts **٥** «مستني الدفع» while «كل الطلبات»'s payment line says
   «٣ طلبات مستنية الدفع، تحويلين للمراجعة» (5 = 3 + 2: two counts for one name on two screens).
3. The card's second picture must carry "changes what he approved (decision 3, 29 Nov, #67)" on the sheet; it is
   not drawn on the picture.

---

## All pictures

No page errors on any page used. The one console error is fault F22 (C8's order panel, a 403 for the payment
picture, outside the crop). No invitation code or link in any picture; all names, phones and e-mails are the golden
data's made-up ones. Server on port 4471 stopped at the end.

---

## Hand-over pictures (after the owner's yes for cards 1, 4, 8, 9)

Same data copy, same roles and states as the approved phone Arabic pictures; computer = 1366 × 900, Arabic; phone
English = 360 wide, the dashboard in English (`pod-lang` = `en`). Each picture is the whole window (one screen), ring
drawn afterwards as before. Scripts: `scratchpad/admin/ui1/lib2.js`, `h1.js`, `h4.js`, `h8.js`, `h9.js`. Files in
`img/handoff/`:

| Card | Files | How |
|---|---|---|
| 1 | `c01-after-1366-ar.webp`, `c01-after-360-en.webp` | the real filter pressed (from the «اليوم» card), no text changed. English line: "Showing: **work back and waiting to be checked only** (2 jobs)" · "Show all ✕" |
| 4 | `c04-after-1-1366-ar.webp`, `c04-after-1-360-en.webp`, `c04-after-2-1366-ar.webp`, `c04-after-2-360-en.webp` | as `c4.js`; English from `handoff/c04.md` |
| 8 | `c08-after-1366-ar.webp`, `c08-after-360-en.webp` | as `c8.js`; panel scrolled to «مراحل الطلب»; English `ship.waitPieces` from `handoff/c08.md` |
| 9 | `c09-after-1366-ar.webp`, `c09-after-360-en.webp` (980 high, like the approved crop) | as `c9.js`, but the line of an order showing a courier's day (POD-1006, 1031, 1032, 1033) keeps «الاستلام المتوقع» / "Expected by" (QA 9.6, `handoff/c09.md` point 4); 29 lines changed |

**Choices the computer width forced (the owner has not seen these):**
1. C1: at 1366 the nine filters wrap onto two lines, so the pressed filter is in view without any scrolling.
2. C4 list: at 1366 each row is one line (tick, picture, text, then the two buttons at the end); the tick is a
   fourth column at the start.
3. C4 list: at 1366 the bar «٣ متعلّمين · شيل العلامات · ابعتهم مع بعض» sits under the list in the content column,
   sticky at the window's foot (`.na-savebar`'s desktop place), not across the side menu; on the phone it sits above
   the bottom bar.
4. C4 panel: at 1366 the panel is today's side panel (620 px, on the left in Arabic) over the dimmed «الإنتاج»;
   behind it only the cap's row is marked open (today's single-row marking), not all three.
5. C4 panel: the panel's foot «📤 إرسال للمطبعة/الورشة» · «✂ خطة الشغل» shows in both new pictures (a one-screen
   window); the approved phone crop stopped above it.
6. C8: at 1366 the order panel is the same 620 px side panel; «مراحل الطلب» shows its five steps in one row.
7. C9: at 1366 «كل الطلبات» is a table; the sort sits beside «فلاتر أكتر» with a «الترتيب» label; the changed line is
   in the «الطلب» column. A shipped order with a courier's day (POD-1006) is in view and keeps «الاستلام المتوقع».

**English I had to supply (not in the word tables):** C4 panel sub-line "POD-1010 · 3 of 3 items" (Arabic
«٣ من ٣ منتجات», drawn on the approved picture but not in `handoff/c04.md`), and the row's "· 1 piece" (Arabic
«١ قطعة»). Tick label (aria only): "Tick".

Note: the approved Arabic phone picture of C9 changed every line, including the four courier-day lines; none of
those is inside its crop, so the picture is unaffected, but the build should follow point 4 of `handoff/c09.md`.

**Card 16, picture b (the owner's later decision stands):** `c16-after-1366-ar.webp` (1366 × 900) and
`c16-after-360-en.webp` (360 × 1140, the approved crop's height; the phone bar shows at its foot). Script `h16.js`:
as `c16.js` (b), `#awaiting-pay` moved under `#q-showing`, customer's name under each order number (made-up test
names, taken from «كل الطلبات»). No words supplied: the group, the rows and the buttons are the page's own English
("Waiting for payment", "Check the payment", "Transfer to check"); the names are Arabic test names in both languages,
as the page shows them. Ring: the group's first two rows, as in `c16-b.webp` (on the phone it ends across the second
row, as in the approved picture).
Forced choices at 1366: (1) the filters wrap onto two lines, so «مستني الدفع ٥» is in view above the group; (2) each
order is one wide row with «راجع الدفع» at the row's end, as `.pay-row` is laid out on the computer today; (3) the
whole group (5 orders) fits on the first screen and «مستني يتبعت» starts just below it.
