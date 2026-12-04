# Tonight's sheet: how designer 2's pictures were made (C7, C2, C13, C10, C11)

UI designer 2, 4 Dec 2026, evening. Method as `../2026-12-04-owner-questions/notes.md` §Method: a copy of the final
golden data (`scratchpad/admin/ui2/data`), `PREVIEW_LOCK=off PORT=4472 … node server.js` from the repository root,
Playwright Chromium, Arabic, signed in as **mona (Management)** through the sign-in form, `deviceScaleFactor` 2, touch
at 360. The window is made 3,000 px tall so the fixed bottom bar stays outside every crop (the layout at 360 wide is
the same). AFTER = the same page, same session and data, changed at run time only (`page.evaluate`, `page.addStyleTag`).
Blue ring `#1d4ed8` drawn on the picture afterwards (sharp, SVG overlay), same spot in BEFORE and AFTER. WebP, each
under 120 KB. Scripts: `scratchpad/admin/ui2/c7.js`, `c2.js`, `c13.js`, `c10.js`, `c11.js` (shared `lib.js`).
No page errors on any page used.

---

## C7. Management's «اليوم»

**Files:** `img/c7-before-1.webp` (y 0 to 1,360), `img/c7-before-2.webp` (y 1,350 to 1,717, the last five cards),
`img/c7-after.webp` (y 0 to 1,257).

**BEFORE:** `/admin`, «اليوم» (the landing page), mona, 360. Cards are `.na-needs > .na-need`. Ring on the 13th card
«تحويلات مستنية مراجعة».

**Measured on the BEFORE (confirms the card):** 18 cards under «محتاج منك دلوقتي»; the page is **2,841 px** high =
**3.6 phone screens** (780 px); transfers are the **13th card** (y 1,182). The cards end at y 1,701.

**AFTER (run time):**
- «الأرقام» line untouched.
- «محتاج منك دلوقتي» keeps only two of today's cards, moved, unchanged: «موافقات مستنياك ٦» and «مرتجعات مستنية
  قرارك ١». The other 16 cards are removed and redrawn as queue lines (N1) under two new `.na-h2` headings:
  - «شغل الفريق» (11 lines, in the order of the work): طلبات جديدة ١٠ · تحويلات مستنية مراجعة ٢ · تصميمات مستنية
    مراجعتك ٢ · مستني يتبعت ٩ · عينات وصلت ١ · متأخرة عند المطابع والورش ١ (red) · معادها بعد معاد العميل ٣ (red) ·
    رجعت ومستنية الفحص ٢ · طلبات جاهزة للشحن ٢ · طلبات متأخرة ١ (red) · مشاكل من العملاء ١ (red).
  - «المخزن والفلوس» (5 lines): خامات سادة قربت تخلص ٢ · مستلزمات إنتاج قربت تخلص ٤ · تغليف قرب يخلص ١ ·
    موردين ومطابع وورش ليهم فواتير فات ميعادها ٦ (red) · شغل من غير سعر ٢.
- Every line's words are today's card title; the count is today's card number.
- «نظرة سريعة», «آخر الطلبات», «اختصارات» untouched below (outside the crop).

**Parts:** `.na-need` (unchanged, two cards), `.na-h2`, `.na-list`, N1 queue line drawn as ds.md §3 says (grid
title / count / chevron, 44 px min, padding 10 × 12, title 15 px / 700, border-top `--line`, count `.na-tag`, red
`.na-tag.red` for late or a problem, chevron «‹» 22 px `--ink-3`). Titles wrap to two lines instead of an ellipsis
(the long «موردين ومطابع وورش ليهم فواتير فات ميعادها» would otherwise be cut); that line is 63 px, the others 44 px.

**Numbers the AFTER shows:** the decision block holds 2 cards; 16 lines in the two blocks; the whole «محتاج منك»
area ends at y 1,241 instead of 1,701 (**460 px shorter**); the page would be about 2,380 px = **3.1 screens**
(estimate: 2,841 − 460). Transfers move from the 13th card (y 1,182) to the 2nd line of «شغل الفريق» (y 511, the
first phone screen).

**Differences from the spec (ux.md C7):**
1. The spec's «شغل الفريق» lists 7 queues; today's page has **11 team cards**. The four the spec leaves out
   («طلبات جديدة», «عينات وصلت», «معادها بعد معاد العميل», «طلبات متأخرة») are drawn as lines too, so nothing is
   dropped silently. The spec's «مستنية مراجعة التصميم» is today's card title «تصميمات مستنية مراجعتك» (kept, the
   cards' words stay).
2. The spec says "the two running-low lines"; today there are **three** running-low cards (blanks, production
   supplies, packaging: kept apart by his rule). Three lines drawn. «شغل من غير سعر» (not in the spec) is drawn in
   «المخزن والفلوس».
3. The spec's item 5 «✓ كل ده تمام دلوقتي (N)» does not appear today: no card is at 0 in this data, so there is
   nothing to fold. Not drawn in either picture.
4. Which cards are "only Management can act on": I kept only «الموافقات» and «مرتجعات مستنية قرارك». The chief of
   staff may move another (for example «تصميمات مستنية مراجعتك») into the decision block.
5. Noticed, not on the card: «الأرقام» says «١٤ مستني يتبعت» while the card says «٩ مستني يتبعت» (two counts for
   one name on one screen; visible in both pictures). Possibly a fault or two different counts (pieces vs orders);
   for the faults list, not this card.

---

## C2. «الموافقات»

**Files:** `img/c2-before-1.webp` (y 0 to 1,300: the top and the warehouse block), `img/c2-before-2.webp`
(y 1,290 to 2,648: end of the warehouse block, returns, the chips, the first team request), `img/c2-after-1.webp`
(y 0 to 971), `img/c2-after-2.webp` (y 961 to 2,007: team requests 3 and 4, returns), `img/c2-after-3.webp`
(y 1,995 to 3,228: the warehouse block and the fold).

**BEFORE:** `/admin`, menu entry `[data-tab=approvals]` («المزيد» → «الموافقات» on a phone), mona, 360.
Section `#tab-approvals`: `.apv-lead`, then the warehouse block `.whm.whd` (four `.whd-card`), then the chips
`.apv-toolbar .na-chips` («مستنية ٤ · الكل»), then `.apv-list > .apv-card` ×4. Ring: the first team request.

**Measured on the BEFORE (confirms the card):** the chips sit at y 2,194 and the first team request at
**y 2,254 = 2.9 phone screens** down, under the warehouse block (1,995 px high). Page 3,714 px.

**AFTER (run time):**
- The chip row moved to the top, under the lead line, its chips replaced by four `.na-chip` with a `small` count:
  «الكل ٧» (on) · «طلبات الفريق ٤» · «مرتجعات ١» · «المخزن ٢».
- `.na-h2` «طلبات الفريق», then the four `.apv-card`, **oldest first** (سارة 7:00 م, أحمد 7:10, ندى 7:30, كريم 7:45;
  today newest first). First card's top at **y 273** (spec: by y 400).
- Then the returned piece's card (moved out of the warehouse block into its own `.whm.whd` wrapper; its own title
  «مرتجعات مستنية قرارك» is the section heading).
- Then the warehouse block as today («المخزن: مستني قرارك» + «فرق تحويل» + «هالك»).
- The printer-difference card («فرق مطبعة/ورشة», marked «مش مستني قرار» today) folded at the bottom in a
  `details.na-fold` «للعلم بس (١) ▾» (shown closed).
- The «مستني» tag removed from every card (ds.md C2 row and K9). Nothing else in the cards changed (words, buttons,
  the decision pairs, «خليها علينا» dark).

**Parts:** `.na-chips`/`.na-chip` + `small` (44 px high; widths 69, 120, 90, 81 px), `.na-h2`, `.apv-card`
unchanged, the warehouse `.whm .whd-card` unchanged, `details.na-fold`.

**Numbers the AFTER shows:** first team request at y 273 (was 2,254): from 2.9 screens down to the first screen.
Nothing removed: 4 team requests + 1 returned piece + 2 warehouse cards + 1 folded = the same 8 cards.

**Differences from the spec / things to say on the card:**
1. At 360 the four chips are 384 px wide with gaps, so the row scrolls sideways (as `.na-chip` rows do on phones):
   the 4th chip «المخزن ٢» is cut at the left edge in `c2-after-1`. True to the phone; the card should not claim all
   four chips are visible.
2. The spec's fold arrow «▸» drawn as «▾» (ds.md rule 9: folds use ▾ / ▴; «▸» would point backwards in Arabic).
3. «الكل ٧» counts what waits (4 + 1 + 2). Today's «الكل» means "including decided ones"; the AFTER's chips no
   longer offer «مستنية / الكل» (waiting vs decided history). The spec does not say where decided requests go;
   to decide (for example a «اللي اتقرر» line in the fold).
4. The ring is on "the first team request" in both: in BEFORE that is كريم's (newest first today), in AFTER سارة's
   (oldest first). Same spot on the page, different card.
5. The returned piece and the printer difference live inside the warehouse block in the code (one `.whm.whd`); the
   AFTER splits them out, so the build touches the warehouse decision list too (effort "medium" stands).

---

## C13. «المنتجات»: calmer rows

**Files:** `img/c13-before.webp`, `img/c13-after.webp` (both y 0 to 1,300, the same crop). Ring: the first row
(«تيشيرت كلاسيك»).

**BEFORE:** `/admin`, menu entry `[data-tab=products]`, mona, 360. Rows `#pm-rows > .pm-row` (built by
`admin-products.js` `rowHtml`). First page: 50 of 121 products.

**Measured on the BEFORE:**
- 50 rows; **147 visible buttons** in the list (per row a dark «تعديل», an outlined «إيقاف مؤقت» (one paused row has
  «اظهره على الموقع» instead), and «⋯»; one row has no «⋯»). The spec's "150" is 147 here.
- «على الموقع» (green) on **48** rows (confirms VS-07). Other tags: «من غير تكاليف» ×40 (amber), «موقوف مؤقتًا،
  المخزون خلص» ×1, «راجع يوم ٥ يناير ٢٠٢٧» ×1, «تعديل مستني موافقتك» ×1 (blue), «صفحة خاصة» ×1: 92 tags in all.
- Rows **131 px** (151 with two tags lines), average 140 px; list 7,005 px; page 7,675 px = **9.84 phone screens**
  (confirms VS P9).
- Today the «⋯» already exists on every row and already holds «وقف البيع» (red), «شوفه على الموقع ↗» and
  «منتج جديد من ده».

**AFTER (run time):**
- Row buttons removed («تعديل», «إيقاف مؤقت», «اظهره على الموقع»); only «⋯» stays, 44 × 44, at the row's end
  (left in Arabic). The whole row is the tap target (`cursor: pointer`; today the picture already opens the editor).
- «إيقاف مؤقت» added to the «⋯» list just above «وقف البيع» (for the paused row: «اظهره على الموقع» added instead).
  List items 44 px high (K10; today 40). The first row's list is drawn open (it covers rows 2 and 3 in the picture).
- Green «على الموقع» removed from every row. «موقوف مؤقتًا، المخزون خلص» redrawn as neutral «موقوف» (table T).
  «من غير تكاليف» (amber) and the rest kept.
- Row grid at 360: picture / name + price / «⋯» (`52px 1fr 44px`), price under the name in `--ink-2`.
- «+ منتج جديد» stays the one filled button.

**Parts:** `.pm-row` in `#pm-rows.na-list`, `.pm-dots`, `.pm-menu`, `.pm-menu-item`, `.pm-menu-danger`, `.na-tag`
pairs. Even-row shade and `.is-off` fade kept.

**Numbers the AFTER shows (the designer's measurement, as the spec asks):** row height **76 to 77 px** without a
tag, **95 px** with one (average 97 px, was 140); list 4,873 px; page 5,542 px = **7.1 phone screens** (was 9.84);
buttons in the list **49** (one «⋯» per row, was 147); tags 44 (was 92). First screen shows 9 rows' tops instead of 6
(in the 1,300 px crop).

**Differences from the spec:**
1. 147 buttons, not 150 (see above).
2. «وقف البيع» is **already** behind «⋯» today (so #67 small call B is already in place); the change is that
   «تعديل» and «إيقاف مؤقت» leave the row. The card's line "restores #67 small call B" should read "keeps".
3. The spec's «محتاجة نظرة» is not a row tag here: it is the filter line above the list («محتاجة نظرة: من غير
   تكاليف ١١١»). Not changed.
4. «من غير تكاليف» stays on 40 of the 50 rows (it is "not normal"), so most rows still carry one amber tag. The
   colour pairs on the screen: amber, neutral, and the blue «تعديل مستني موافقتك» (kept: it carries a decision).
5. Not a fault, but noted: the open «⋯» list hangs over the next two rows (as it does today).

---

## C10. One page for each printer or workshop

**Files:** `img/c10-before-1.webp` (y 0 to 1,320: head, buttons, tiles, prices, jobs sent),
`img/c10-before-2.webp` (the bills block «فواتير لسه ما اتدفعتش كلها»), `img/c10-after-1.webp` (y 0 to 1,200),
`img/c10-after-2.webp` (the same bills block after the 30 days). Ring: the tile «علينا ليها دلوقتي» (BEFORE, with
«متأخر من ٢٥ نوفمبر»); in AFTER the same tile plus the line «أيام الآجل: ٣٠ يوم» under the tiles.

**Which house:** «ورشة المعادي لليزر والـCNC (تجريبي)», not the spec's example «مطبعة النخبة DTF»: النخبة has
one job out and no late one; المعادي has two jobs out, one of them late (POD-1007), so the "late in red" line can
be shown truthfully.

**BEFORE:** `/admin` → menu `[data-tab=parties]` («الموردين والمطابع والورش») → the house's name `.fin-name` → its
page (in the same tab, `#tab-parties .fin`; **not a dialog**). mona, 360.

**What the BEFORE really shows (differs from the spec, see below):** head (name, «مطبعة/ورشة», «واتساب 2010…» as
text), the money buttons («سجّل فاتورتهم» filled, «ادفع», «مرتجع / خصم», «عدّل البيانات»), four tiles («٨٢٠ ج.م.
علينا ليها دلوقتي، متأخر من ٢٥ نوفمبر»), **«قايمة أسعارها» (3 prices)**, **«شغل اتبعتلها» (3 jobs: #1021 رجعت,
#1008 عندها, #1007 عندها, with cost)**, «كشف الحساب», and three bills each tagged red «ميعادها عدّى …» (days to pay
0 = cash, so every bill is late from its first day). Page 2,386 px.

**AFTER (run time, plus one data change in my own copy):**
- Data: `PUT /api/admin/parties/h-55610cab…` with `termsDays: 30` (what «عدّل البيانات» → «أيام الآجل (٠: كاش)»
  saves). Result: «متأخر من ٢٥ نوفمبر» leaves the tile; the bills read «ميعادها ٢٥ ديسمبر», «ميعادها ٣١ ديسمبر»,
  «ميعادها ١ يناير ٢٠٢٧» (neutral) instead of red «ميعادها عدّى». **Small print for the card: the AFTER has 30 days
  to pay set on this workshop.**
- Head: kind of work «حفر ليزر وقص CNC» (from the house's own note) next to the phone, and a green «واتساب» button
  (`.btn-whatsapp`, 44 px).
- «شغل عندهم دلوقتي (٢)»: today's «شغل اتبعتلها» card, retitled, the returned job (#1021) left out, the two jobs out
  each with the agreed day from the board («المعاد الاثنين ٣٠ نوفمبر» in `#9b1c12` with `.na-tag.red` «متأخر ٤ أيام»;
  «المعاد الأحد ٦ ديسمبر» with today's «عندها»), and the link «افتحه في «عند المطابع والورش» ‹» (`.link-btn`, 44 px)
  in place of the note about remade work.
- «بيعملوا إيه (٥)» (`details.na-fold`, open): the five products set for it in «المطابع والورش» (#143 data:
  اسم كاليجرافي على لوح · اسم مكتب خشب · بلاك أكريليك محفور · يافطة اسم للباب · توبر تورتة بالاسم) and
  «غيّرها في «المطابع والورش» ‹».
- «الأسعار (٣)» (`details.na-fold`, closed): today's «قايمة أسعارها» card moved inside.
- `.na-h2` «الحساب»: the four tiles, the line «أيام الآجل: ٣٠ يوم», then the money buttons (still one filled:
  «سجّل فاتورتهم»), then «كشف الحساب», the bills and «حدود الموافقة» as today.

**Parts:** the page's own `.fin-head`, `.fin-tiles .na-num`, `.fin-jobs-card` / `.fin-jrow`, `.fin-prices-card`,
`.fin-open-card`; `.btn-whatsapp`; `details.na-fold`; `.link-btn`; `.na-tag.red`; `.na-h2`. The days-to-pay line is
plain text (15 px, `--ink-2`, value bold), not `dl.spec` (that class only lays out inside the order panel; drawn
there it stacked label over value).

**Numbers the AFTER shows:** two jobs out (one late, 4 days); 5 products it makes; 3 prices (folded); bills no longer
late with 30 days. Page 2,320 px (was 2,386): about the same length, the order changes.

**Differences from the spec (important for the card's text):**
1. **The page is not "money only" today.** It already shows the price list («قايمة أسعارها») and the jobs sent
   («شغل اتبعتلها», with their state and cost), on the same page. The claim "spread over three screens in two
   menu groups" is only partly true: prices and jobs are here already; what is elsewhere is the **agreed day /
   lateness** of each job (the board «عند المطابع والورش») and **what it makes** («المطابع والورش» → «بتطبع ٥ منتجات»).
   Days to pay exist only inside «عدّل البيانات». The card should say "money first, jobs without their dates,
   no list of what it makes, no days to pay on the page".
2. **K6 does not hold:** the house's page is a page inside «الموردين والمطابع والورش» (with «ارجع للموردين والمطابع
   والورش»), not `dialog.fin-sheet`. Drawn as the page it is.
3. «متأخر» count in the test copy: on the list I see **5 of 6 printers and workshops** marked «متأخر» (الهرم ٢٬٠٤٠،
   المعادي ٨٢٠، السلام ٧٨٧، الأمل ٤٢٥، النخبة ٣٥ = **4,107 EGP**), plus one seller «مورد مستلزمات الطباعة» ٢٬٠٢٠
   (6 accounts, 6,127 EGP balance in all). The spec's "5 of 6 accounts, 6,425 EGP" does not match these list
   figures (the list shows balances, not only the late part); the card should quote "5 of the 6 printers and
   workshops show «متأخر»" and drop the amount, or the QA reviewer re-checks it.
4. Head: the spec's "kind of work («طباعة / حفر / قص ليزر / CNC / تطريز»)" has no field today; I used the house's
   note. A kind-of-work field would be new.
5. Today every house already shows «واتساب» as text with the number; the AFTER makes it the green button.

**Fix (coordinator, 4 Dec):** the ring on `c10-after-1.webp` was redrawn on the same capture (x 180 to 356, y 924 to 1,142 CSS px) so «أيام الآجل: ٣٠ يوم» sits fully inside it with air; nothing else changed.

---

## C11. The menu (1366)

**Files:** `img/c11-before.webp`, `img/c11-after-a.webp`, `img/c11-after-c.webp`. Each is the side menu column only
(x 1,106 to 1,366, y 0 to 1,241 CSS px; 520 × 2,482 px at scale 2): a full 1,366-wide crop would make the menu
unreadable on his phone, so the crop is the menu with 24 px of the page beside it. Ring: «الموافقات ٦» in all three.

**BEFORE:** `/admin`, mona, 1366 wide, «اليوم» open (current = ink fill). Window 1,300 px tall so the whole menu
shows (the side menu scrolls inside a 768 px window). Menu `#na-nav` as the page renders it (`applyShell` puts
«المخزن» after «المطابع والورش»).

**Measured on the BEFORE (confirms the card):** at 1366 × 768 «الموافقات» sits at **y 976**, below the bottom of
the screen (768): the first entry of the last group «الإدارة والإعدادات». 24 entries visible to Management in 6 groups.
(The phone «المزيد» number, 22 entries / 1,347 px, was not re-measured: the card asks for the computer only.)

**AFTER (run time):** the `.na-group` headings removed and re-made (clones of an existing `.na-group`, new text),
the `.na-link` buttons moved in `#na-nav`, nothing renamed, badges as they are.
- **A:** اليوم · الموافقات ٦ · [الطلبات] كل الطلبات · المراجعة · الإنتاج · عند المطابع والورش · فيلم DTF ·
  [العملاء] مشاكل العملاء · طلبات الحقوق · حسابات العملاء · المخزن (no heading) · [الفلوس] الحسابات · الخزنة والبنوك ·
  الموردين والمطابع والورش · [الكتالوج] المنتجات · تصميمات جاهزة · [التسويق] التسويق · الكوبونات ·
  [التقارير والإعداد] الإحصائيات · المطابع والورش · الفريق والصلاحيات · سجل النشاط · الافتتاح الخاص · النسخ الاحتياطي.
- **C:** اليوم · الموافقات ٦ · [الطلبات] كل الطلبات · المراجعة · الإنتاج · عند المطابع والورش · مشاكل العملاء ·
  طلبات الحقوق · حسابات العملاء · الإحصائيات · [أدوات الإنتاج] فيلم DTF · المطابع والورش · المخزن (no heading) ·
  [الكتالوج] … · [التسويق] … · [الفلوس] الحسابات · الموردين والمطابع والورش · الخزنة والبنوك ·
  [الإدارة والإعدادات] الفريق والصلاحيات · سجل النشاط · الافتتاح الخاص · النسخ الاحتياطي.
- «المخزن», a group of one with no heading, gets 16 px above it (otherwise it reads as part of the group above it).
  That gap is the only CSS added.

**Parts:** `.na-nav`, `.na-group`, `.na-link`, `.na-badge`; two new heading words in A («العملاء»,
«التقارير والإعداد»).

**Numbers the AFTER shows:** «الموافقات» at **y 108** in both A and C (was 976), the second entry, on the first
screen; the menu's length is the same (ends at y 1,225 in all three); every name and badge kept.

**Differences from the spec:** none in the order. Note for the card: in C, «المخزن» without a heading under
«أدوات الإنتاج» needs the gap to read as its own group; the spec says "(own group)" without saying whether it has a
heading. The pictures do not show the 768 px screen edge (only the ring); the card's text must say "below the
screen at 1366 × 768".

---

## Server and clean-up

During C10 a first attempt was re-run: the data copy was refreshed from the golden data and the server restarted
before the final C10 pictures, so the C10 BEFORE has no days to pay set (the AFTER's 30 days were set once, through
the API, after the BEFORE was taken). C7, C2 and C13 were taken before any write. C11 was taken after the C10 write (30 days on one workshop),
which does not touch the menu. Server stopped and browser closed at the end.

---

## Hand-over pictures (4 Dec, after the owner's yes to 2, 7, 10, 13 and 11 option A)

**Files** (`img/handoff/`): `c02-after-1|2|3-1366-ar`, `c02-after-1|2|3-360-en`, `c07-after-1366-ar`,
`c07-after-360-en`, `c10-after-1|2-1366-ar`, `c10-after-1|2-360-en`, `c11-after-a-1366-en` (the 1366 Arabic one is
the approved `c11-after-a.webp`; no phone «المزيد»), `c13-after-1366-ar`, `c13-after-360-en` (all `.webp`).

**How made:** the same run-time changes as the approved pictures, put into one script per card that takes the
width and the language (`scratchpad/admin/ui2/h2.js`, `h7.js`, `h10.js`, `h11.js`, `h13.js`, shared `hlib.js`). The
English is the dashboard switched to English (`pod-lang` = `en`, locale en-GB), with mona signed in. Page elements
are found by key or class, not by Arabic text (C7 by `data-need`, C2 by `data-whd-charged` / `.whd-ret`). Fresh
copy of the golden data. C10 sets 30 days to pay on «ورشة المعادي» as before; it was run last. No rings. The 1366
crops are full width, page top to the end of the same area. English for new words comes from `handoff/c02.md`,
`c07.md` and `c10.md`. C11 uses `ux.md` («Customers», «Reports and set-up»). C13 uses the page's own «Paused» /
«Pause».

**Forced choices (not in the approved pictures):**
- C07 1366: the two decision cards sit in today's card grid (two cards of a four-column row; the rest of the row
  is empty). The queue lists run the full width of the content. «الأرقام» shows open, as today on a computer.
- C02 1366: all four chips fit on one line, so there is no scrolling. The team cards are today's wide layout
  (note box and buttons in one row).
- C10 1366: today's two-column «fin-two» (prices beside the jobs) goes away; the jobs, «بيعملوا إيه» and
  «الأسعار» sections are stacked at full width. The four tiles are in one row. The days-to-pay line sits under the
  tiles at the start side. The buttons are in one row.
- C10 both: once days to pay are set, **today's head already shows them** («آجل ٣٠ يوم» / "30 days' credit" after
  the WhatsApp number). The approved picture did not show that (my first script rewrote the head line), so it is
  left out here too, to match. The builder must choose: keep today's fact in the head as well, or only the line in
  «الحساب».
- C10 EN: the agreed day on a job row is written in full ("Due Monday 30 November", like the Arabic «المعاد الاثنين
  ٣٠ نوفمبر»), while the bills below say "Due 25 Dec" for a payment date: two meanings of "Due" on one page.
- C10 EN: the kind of work is the house's own Arabic note («حفر ليزر وقص CNC»), shown as typed (data, not translated).
- C13 1366: the desktop row keeps today's five columns (picture, name, price, tags, actions); the actions column
  shrinks from 252 px to 44 px (only «⋯»). The tags column stays empty where no tag is shown. The open «⋯» list
  hangs at the row's end (left in Arabic), as today.
- C11 EN: «Warehouse» on its own, with the same 16 px gap above it; the headings use today's English group names
  plus the two new ones.
