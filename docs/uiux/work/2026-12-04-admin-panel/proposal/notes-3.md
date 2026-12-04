# Tonight's sheet: how designer 3's pictures were made (C6, C5, C3, C12)

UI designer 3, 4 Dec 2026, evening. Method as `../2026-12-04-owner-questions/notes.md` §Method and `notes-2.md`: a copy
of the final golden data (`scratchpad/admin/ui3/data`), `PREVIEW_LOCK=off PORT=4473 … node server.js` from the
repository root, Playwright Chromium, Arabic, signed in through the sign-in form as the card's role,
`deviceScaleFactor` 2, touch at 360. Window 3,000 px tall so the fixed bottom bar stays outside the crops. AFTER = the
same page, same session and data, changed at run time only (`page.evaluate`, `page.addStyleTag`). Blue ring `#1d4ed8`
drawn on the picture afterwards (SVG overlay). WebP, each under 120 KB. Scripts: `scratchpad/admin/ui3/c6.js`,
`c5.js`, `c3.js`, `c12.js` (shared `lib.js`, a copy of designer 2's).

**One write to the data copy, before any picture:** POD-1014's job at مطبعة السلام was marked back with us
(«استلمناها», `POST /api/admin/items/<item>/house-back` as mona) so that the one slip of our blanks at a printer or
workshop (WS-0003, mug 440 ml ×1) has its work back. Without it the golden data has **no** job that left with a slip
of our blanks and is back, so C6's card 2 would be at 0 and C5 would show a form for work still out. The golden
data itself is untouched.

---

## C6. The storekeeper's «اليوم»

**Files:** `img/c6-before.webp` (y 0 to 493), `img/c6-after.webp` (y 0 to 864).

**BEFORE:** `/admin`, «اليوم» (the landing page), hassan, 360. Only three cards (`.na-card`): «صندوقي», «مرتبي»,
«آخر تعديلاتك»; no «محتاج منك دلوقتي» heading, no `.na-need` at all. Ring on «صندوقي» (the first thing under the
greeting).

**AFTER (run time):** a new block inserted before «صندوقي» (`[data-bk-today]`): `.na-h2` «محتاج منك دلوقتي», a
`.na-needs` grid of three `.na-need` buttons in the order of his day, then one N1 queue line; «صندوقي», «مرتبي»,
«آخر تعديلاتك» untouched below. Ring on card 1.
1. «رجعت من المطابع والورش: عِدّ خاماتنا السادة» **١** (title lengthened after the final review: blanks are never plain «خامات»; the card grew one line, 166 → 188 px, the row-mate grew with it as the page's grid does; picture now y 0 to 886, queue line at y 438), `.urgent` (the most waiting one), hint «إيصال WS-0003 · POD-1014 ·
   مطبعة السلام».
2. «بضاعة مستنية استلام» **٢**, hint copied from today's «مطلوب النهارده» line «الحسابات سجّلت الفاتورة: عِدّ اللي وصل».
3. «تحويلات في الطريق» **١** (`.odd`, full width; the data has four places), hint «TR-0002، من المخزن لـغرفة التغليف
   والشحن».
4. N1 queue line «ناقصين: الحسابات هي اللي بتطلبهم» with neutral `.na-tag` **٢٦** and chevron «‹».
Counts are today's: «استلام ٢», «في الطريق: TR-0002», «قائمة الشراء ٢٦» / «قرب يخلص ٢٦» on «المخزن».

**Parts:** `.na-h2`, `.na-needs` > `.na-need` (`.urgent`, `.odd`, `.n`, `b`, `small`) exactly as `admin-today.js`
draws them; N1 drawn with the same CSS as designer 2's C7 (grid title / count / chevron, 44 px, padding 10 × 12, title
15 px / 700, count `.na-tag`, chevron «‹» 22 px `--ink-3`) inside `.na-list`. Codes in `<bdi>` with no break.

**Numbers the pictures show:** BEFORE: 0 work cards; the content ends at y 477. AFTER: 3 cards + 1 queue line, all in
the first phone screen (the last at y 416 to 460); the page ends at y 848 (still one screen and a bit). On «المخزن»
(hassan, 360, measured): «مطلوب النهارده» starts at y 550, the block «بتوعنا عند المطابع والورش» (where the slip
WS-0003 is listed) at **y 2,249** of a 4,118 px page; the slip's «استلم منهم» is on the «المطابع والورش» tab.

**Differences from the spec (ux.md C6):**
1. **Card 1 «إيصالات مستنية تسليم» is not drawn: 0 in this data.** Hand-overs are made from «إرسال للمطبعة/الورشة» in
   «الإنتاج» (the tab says so) and all three slips (WS-0001 to 0003) are already handed over. The card's number
   "the slip waiting for his «سلّم» is 1,149 px down «المخزن»" (IA-05) **cannot be shown** with this data: there is no
   slip waiting for «سلّم»; the nearest measure is the block of our items at printers and workshops at y 2,249.
   Suggest the card drops "1,149 px" or says "the block with our blanks at printers and workshops is 2,249 px down
   «المخزن»" (measured here, not cross-checked).
2. **Card 2 needed the one data write above** (the golden data has no job back that left with our blanks).
3. **Card 5 «جرد الأسبوع مستنيك» is not drawn:** the weekly count was done on 1 Dec (CNT-0003); nothing says it is
   due. Today's «المخزن» does list «١ جرد لسه مخلصش» (a spot count left open), which is not in the spec; not drawn.
   The chief of staff may add it as a card in the warehouse's own words.
4. Paid pieces to issue («٦ قطعة مدفوعة مستنية صرف للإنتاج» on «المخزن») are left out, as the spec says (F4, C20).
   «١٦ سطر تحت حد مكانهم» / «اقتراحات التحويل» and «٢ مستني الإدارة» (on today's «مطلوب النهارده») are not in the
   spec either; not drawn.
5. The «({n})» of the key texts is drawn as the card's big number `.n`, per ds.md rule 3 (no brackets in the title).
6. The «✓ كل ده تمام» state is not drawn (cards are not at 0 together).
No page errors.

---
## C5. "Everything came back fine" in one tap

**Files:** `img/c5-before-1.webp` (y 0 to 780, the first phone screen), `img/c5-before-2.webp` (y 998 to 1,795, the
form), `img/c5-after-1.webp` (y 0 to 1,252, the form as it opens), `img/c5-after-2.webp` (y 0 to 1,360, after the
tap).

**BEFORE:** `/admin` → bottom bar «المخزن» → tab `.whm .part` «المطابع والورش» → «استلم منهم» on WS-0003 (POD-1014,
مطبعة السلام, mug 440 ml ×1). hassan, 360. The slip `.wcard.ws-slip` (y 333 to 996, 663 px) fills the rest of the
first screen; the form `.wcard.ws-back` starts at **y 1,010** (screen 2). Its boxes: «اتسلموا ١ / سليم ٠ / بايظ ٠ /
ناقص ٠» and, per line, four inputs `.ws-in` «سليم / بايظ / ناقص / ما اتستخدمش», **empty** (placeholder «٠»).
Ring on the slip (before-1) and on the first empty «سليم» box (before-2, y 1,337).

**AFTER (run time):**
1. The slip `.ws-slip` is replaced by `details.na-fold` (closed) with the summary «إيصال WS-0003 · ١ صنف · اتسلّم ٣٠
   نوفمبر ◂» (y 333, 52 px). Its print, WhatsApp and «الغي التسليم ده» stay inside the fold (not drawn open).
2. Right under the form's «📍 هيتسجل في: المخزن», a plain warehouse `.btn` (white, `--line`, 44 px, full width, 700)
   «كله رجع سليم». Ring on it (after-1).
3. After-2 = the state after the tap: «سليم» of the line filled with ١ **through the page's own input** (so the
   page's own boxes and rule updated by themselves: «سليم ١» and «✓ القطعة السليمة بتكمل على الطلب.»), plus the hint
   `.whm .rule.ok` «اتملت باللي اتسلّم. غيّر بس السطر اللي فيه مشكلة.» under the button. Ring on the filled box.
4. The main button is untouched.

**Parts:** `details.na-fold` + summary, warehouse `.btn` (plain), `.whm .rule.ok`, the page's own `.ws-in`, boxes and
rule. Nothing new.

**Numbers the pictures show:** the form starts at y 1,010 today (second screen) and at **y 411** after (first
screen); the «سليم» box moves from y 1,337 to y 794 (after-1); the save button from y 1,726 to y 1,183. Taps for this
slip: today one typed box («سليم» ١) per line; after: one tap «كله رجع سليم» for all lines. With **one line** in this
slip the tap saving is one box; no count of taps is quoted (as the spec says).

**Differences from the spec (ux.md C5, ds.md C5):**
1. **The main button is accent, not dark.** Today's button is «سجّل الاستلام», `.btn.btn-primary.btn-block` (the
   accent `#ca3d1a`), not the warehouse's dark fill that ruling K5 / ds.md assume. Kept as the page has it; nothing
   added in accent. The spec's «سجّل» is today's «سجّل الاستلام».
2. **The boxes are empty, not "all at 0":** the per-line inputs carry a «٠» placeholder only (the summary boxes do
   read ٠). Each line has **four inputs, and they are «سليم / بايظ / ناقص / ما اتستخدمش»**; «اتسلم» is read-only text,
   not a box. The card's «اتسلموا / سليم / بايظ / ناقص» should read «سليم / بايظ / ناقص / ما اتستخدمش».
3. "Under a slip that fills the first screen": confirmed (slip 663 px; the form begins at y 1,010).
4. The slip in this data has **one line**, so "change only the lines with a problem" is not shown with a second line;
   the problem-line state (step 3 of the AFTER, `.rule.warn`) is not drawn.
5. The data needed the one write at the top (the job marked back), else the work was still out.
6. The fold's arrow: redrawn after the design-system check (ds-check.md) as «▾» right after the title, nothing at the far end, as cards 2 and 10 draw `details.na-fold` (ds.md §1 rule 9); the spec wrote «▸».
No page errors.

---
## C3. After you save, the next one is right there (1366)

**Files:** `img/c3-before.webp`, `img/c3-after.webp`, both 360 × 320 CSS px (scale 2): the panel's head line (POD-1027) down to just under the new button, the same region in both.
**Redrawn for phone reading:** the panel was opened at 1366, then the browser window was narrowed to 360 (no touch), so the panel's own layout fills 360 (payment box 336 px wide); nothing was shrunk. Ring on the payment box.

**BEFORE:** sara (Finance), 1366, Arabic. Side menu «كل الطلبات» → row POD-1027 (سلمى الشناوي, 375 EGP, «تحويل
للمراجعة») → «افتح الطلب» → panel `aside.na-panel.na-panel-order` → payment box `.dpay` «الدفع: تحويل مستني
مراجعتك» → typed 375 in «المبلغ اللي وصل» → «سجّل تحويل وصل» → dialog `dialog.ask-form` «متأكد إن اللي وصل ٣٧٥
ج.م.؟» with «الفلوس وصلت فين» (already on «فودافون كاش») → «أيوه، وصل ٣٧٥ ج.م.». Picture = the panel after the save:
`.dpay.dpay-paid` «✓ اتدفع ٣٧٥ ج.م. بالتحويل», «الطلب مستني يتبعت…», «٣٧٥ ج.م.، أكّده: سارة…», the screenshot.
Nothing about the next transfer; no toast was seen. Ring on the payment box.

**AFTER (run time, redrawn to match cards.md card 3):** inside the same `.dpay-paid`, under the «أكّده» line, only
one `.btn.btn-primary` (44 px) «التحويل اللي بعده (فاضل ١) ←»; no added «اتسجّل» line (the page's «✓ اتدفع ٣٧٥ ج.م. بالتحويل» says it). Ring on the payment box.

**Parts:** `.dpay` / `.dpay-paid` (as the page draws it), `.btn.btn-primary`. No other filled button on the panel.

**Numbers the pictures show / measured:** 2 transfers waiting at the start (the list's banner «الدفع: تحويلين
للمراجعة»), so **1 left** after POD-1027. Taps measured for one transfer from the menu: «كل الطلبات» (1) · «افتح
الطلب» (2) · the amount box and typing (3) · «سجّل تحويل وصل» (4) · «أيوه، وصل» (5); the place is already chosen
(a 6th tap only to change it). Screens: the list, the panel, and the dialog. That is **5 taps (6 with the place), 2
screens and a dialog**, not the card's "6 taps, 3 screens and a dialog" (DF-16, not cross-checked).

**Differences from the spec (ux.md C3, ds.md C3):**
1. Taps and screens as above: the card's "6 taps, 3 screens" is not what this route measures; suggest "5 or 6 taps and
   a dialog" or drop the number.
2. **The second transfer is POD-1026** (هاني لطفي, 725 EGP, paid more than due): its payment is "checking" but its
   row in «كل الطلبات» reads «مستني موافقة الإدارة», not «تحويل للمراجعة»; only POD-1027 reads «تحويل للمراجعة».
   POD-1026 is also the **older** one, so "oldest first" would have opened it before POD-1027. The banner's «اعرضهم»
   filter lists 7 orders (awaiting payment and cancelled ones too), not only the two transfers.
3. The spec's «({n} فاضلين)» with n = 1 reads «(١ فاضلين)», which is wrong Arabic; drawn as the spec says. Suggest
   «(فاضل ١)» or a singular form for 1. Not changed by me.
4. «اتسجّل: وصل ٣٧٥ ج.م.» repeats the page's own result title «✓ اتدفع ٣٧٥ ج.م. بالتحويل» just above it; the UX
   designer may keep only the button under today's title.
5. The `.dpay-paid` box renders white with a green title on this panel (not the green tint ds.md quotes); drawn as
   the page has it. The states "none left" and "save failed" are not drawn (one picture each side).
6. The «تحويل للمراجعة» row is the money state of a "new" order; the BEFORE's save writes to my data copy only.
No page errors.

---
## C12. Ask once, and let a mistake be taken back

**Files:** `img/c12-before.webp` (y 2,680 to 3,200), `img/c12-after-1.webp` (y 2,680 to 3,271), `img/c12-after-2.webp`
(one phone screen, 700 px, scrolled to the receipt, dialog open), `img/c12-after-3.webp` (the older receipt IN-0004,
y 2,538 to 3,209; drawn first, kept).

**A receipt recorded on my copy for the picture (second round, at the coordinator's request).** On my data copy only
(`scratchpad/admin/ui3/data`, never the golden data), signed in as hassan, through the page's own form «المخزن» →
«استلام»: supplier «مورد مستلزمات الطباعة (تجريبي)» (test data), bill INV-S-2207 left selected, the other two lines
removed, **2 reels of «خيط تطريز أحمر (بكرة)»** → «سجّل الاستلام». It became **IN-0005**, «النهارده ٤:٤٢ م», by حسن,
tagged «٢ مستني فاتورة» (the page's toast said «٢ من غير فاتورة لسه»): made today, not matched by Finance. No
question was asked by the form.

**BEFORE:** hassan, 360. «المخزن» → tab `.whm .part` «استلام» → «آخر أذونات الاستلام» (`.wcard`, starts at
**y 2,692** of the page) → IN-0005, the newest row. Its only buttons: 🖨️ «اطبع» and 🏷️ «اطبع ملصقات»; nothing to
take it back. Ring on the IN-0005 row.

**AFTER (run time):**
- **after-1:** in the same row, under the print buttons and a 1 px `--line` rule, one plain warehouse `.btn`
  «الغي الإذن» (white, `--line`, 44 px, 700, full width). Ring on the row (71 px taller).
- **after-2:** the page's own `POD.ask` called with the spec's words: text «تلغي IN-0005؟ الكميات هترجع زي ما
  كانت.», «الغيه» drawn by POD.ask as `.btn.btn-primary` (K8), «لا، سيبه» as plain `.btn`; the focus starts on
  «لا، سيبه» (measured). The dialog sits over the receipt (viewport 360 × 780, scrolled to IN-0005; the crop stops at
  700 so the bottom bar is outside). Ring on the dialog.
- **after-3:** the older receipt IN-0004 (27 Nov): «الغي الإذن» greyed (`.btn[disabled]`), the reason «ده من يوم
  تاني» under it in 13.5 px `--ink-2`, then a plain `.btn` «اطلب تصحيح» (44 px).

**Parts:** `.whm .btn` plain, `.btn[disabled]`, `POD.ask` (`.pod-ask`, `.btn-primary` + `.btn`). No accent added
on the row, no dark button (K5); the only accent is the dialog's «الغيه», as K8 says.

**Numbers the pictures show:** the receipt list starts 2,692 px down «استلام» (screen 4 at 780 px); 5 receipts
(IN-0001 to 0005), none with a cancel today. After: the cancel is **1 tap + 1 answer** on the row of today's note.
On «المطابع والورش» the hand-over slip **does** have «✕ الغي التسليم ده» (seen in C5's before-1), matching the
card's "only a hand-over, a transfer and a count can".

**Differences from the spec (ux.md C12):**
1. The card's IN-0005 (WH-05) does not exist in the golden data; the IN-0005 in these pictures is the receipt I
   recorded on my copy (above), not WH-05's.
2. The question has no title line: the spec gives one sentence, drawn as POD.ask's text.
3. The toast «اتلغى …», «الحسابات طابقته مع الفاتورة» and «التصحيح مستني الإدارة» are not drawn (the toast and
   the waiting state by instruction; for "matched" I could not tell from the screen which older receipt Finance
   has matched).
4. Noticed, not on the card: the quantity shows as «٢+» / «١٢+» (the plus sign on the wrong side in Arabic) in
   every row; for the faults list if not already there.
No page errors.

---

## Server and clean-up

C6 and C5 were taken on the first copy (after the one house-back write). A first C3 run saved POD-1027 on that copy
without pictures, so the copy was refreshed from the golden data, the same house-back write redone, and C3 and then
C12 were taken on it. For C12's second round, receipt IN-0005 was recorded on that same copy (see C12). Server stopped and browser closed at the end.

---

## Hand-over pictures (cards 3, 5, 6, 12; after the owner's yes)

**Files** (`img/handoff/`): `c03-after-1366-ar`, `c03-after-360-en`; `c05-after-1-1366-ar`, `c05-after-1-360-en`,
`c05-after-2-1366-ar`, `c05-after-2-360-en`; `c06-after-1366-ar`, `c06-after-360-en`; `c12-after-1-1366-ar`,
`c12-after-1-360-en`, `c12-after-2-1366-ar`, `c12-after-2-360-en`, `c12-after-3-1366-ar`, `c12-after-3-360-en`
(all `.webp`, scale 2, each under 80 KB).

**How made:** the same data copy and the same run-time changes as the approved pictures (scripts `h3.js`, `h5.js`,
`h6.js`, `h12.js`, helper `lib2.js` in `scratchpad/admin/ui3/`). 1366 = desktop window, no touch, Arabic; 360 = phone
with touch, English set through the page's own `pod-lang` switch. Existing words are the page's own English; new words
from the Words tables of `handoff/c03.md`, `c05.md`, `c06.md`; card 12 from `ux.md` C12 (no `handoff/c12.md` yet).
Data in hints stays as stored (house name «مطبعة السلام», customer and supplier names are Arabic-only test data).
C3 at 360 English: opened at 1366, then the window narrowed to 360, as for the approved picture. No page errors.

**Forced choices at 1366 (not seen by the owner):**
- C3: the panel stays the page's 620 px side panel over the list; the button sits at the start side at its own width
  (as on the phone), not full width. The list's banner behind now reads «تحويل واحد للمراجعة» (POD-1027 is paid on
  this copy).
- C5: at 1366 the page sets the slip and the form side by side; the folded slip line takes the slip's own column
  (right), the form stays in the left column; «كله رجع سليم» is full width of the form, like its own «سجّل الاستلام».
- C6: the three cards sit in one row of three (the page's own `.na-needs` grid, cards 264 px; number beside the
  title as `.na-need` does on a computer); no `.odd` full-width card; the quiet line spans the full content width.
- C12: the receipts are a real table; «الغي الإذن» goes in the actions cell under the print and labels buttons
  (not a new row); for the older receipt the greyed button, the reason «ده من يوم تاني» and «اطلب تصحيح» stack in
  that same cell; the question is `POD.ask` centred on the screen.

**English supplied:** card 12 has no hand-over Words table: used `ux.md` keys `wh.note.cancel` "Cancel this note",
`cancelAsk` "Cancel IN-0005? The quantities go back to what they were.", `cancelYes` "Cancel it", `cancelNo` "No,
keep it", `oldDay` "This is from another day", `fix` "Ask for a correction". C3's arrow is "→" in English. C5's
date "30 Nov" (as `wh.ws.slipLine` says).

**Seen, not ours:** C3 English, the page's own line reads "EGP 375 · confirmed by 4 · سارة Dec 2026, 4:38 pm" (the
Arabic name breaks the date's order: a bidi fault of today's page).
