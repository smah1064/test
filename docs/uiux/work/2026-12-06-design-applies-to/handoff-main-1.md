# Build file 1 of 2 for the main chat: the dashboard: the design's own screen (#350)

**For:** the main chat (account 1). **Its pair:** `handoff-main-2.md` (the subject, the product's side, many at once, the list, «الموافقات», the shop and the server). `handoff-editor.md` is the «editor» chat's small part.
**Branch:** `uiux/design-work`. **Folder:** `docs/uiux/work/2026-12-06-design-applies-to/` (the long version is `ux-spec.md`; the rulings are `rulings.md`; Management's answers `owner-answers.md` and `source-issue-350.md`; the part rulings `ds.md`).
**Pictures:** under `img/` in that folder, named below by their full path. Only the pictures this file names are current.
**Written:** 6 Dec 2026, UX designer, UI/UX account. Nothing here edits `src/` or `public/`.

## 1. What this is

In «التصميمات الجاهزة» a ready design today lists its products read-only and nothing changes them after publishing. This feature lets **Catalogue** and **Management** choose, for each ready design, which products it applies to, by product group («ملابس» and so on), with its subjects, with warnings when a product doesn't fit, and optionally which colours. This file is the **design's own screen** (S1 to S7 and the 1366 twin S14), the rules of a design's product list, the parts and the words of that screen. File 2 has the other ways of choosing and everything the shop and server must do with the list; **rules 21 to 26 below are built in file 2's part**. Phones first (Arabic first, English switch).

**Day one changes nothing for customers:** every design keeps exactly the products it has today (the categories' lists start as today's code table, the 57 designs that add or remove products by hand keep them, own lists stay own). Nothing changes in the shop until someone edits a design's products, a subject's list, or a product's side.

- **Catalogue** does this daily, on a phone first: set where a design shows, quickly, for one design or many. Their change waits in «الموافقات».
- **Management** does the same (goes live at once) and approves Catalogue's changes: wants to see what a card really changes, and the warnings.
- **The customer** (screen 13 only) sees only designs on products and colours that are allowed, and a clear line if something in the cart no longer is.
- Nobody else (Operations, Finance, Marketing, Warehouse) has these screens: they have no library access (`roles.js`).
- The biggest case: 731 designs, 34 categories (design subjects), 69 products that take designs in 8 product groups, a category of 64 to 67 designs.

## 2. Management's approval

APPROVAL: (waiting: his words and the time go here)

His earlier answers, in his words:

- **5 Dec 2026** (issue #350 records the day, not the hour), his request: "i need a way in the admin panel, that choose the design is applicable on which product(s), category, etc in a complete way." and his eight answers:
  1. Per design: the subject's list plus adjustments; a design not adjusted follows its subject's list when that list changes.
  2. Four ways, all wanted: per design (also a whole product category such as «ملابس» at once), per subject, per product (open a product and choose which subjects/designs show on it), many designs at once.
  3. Fit checks: warn, allow (a product that fails shape or colour shows greyed with its reason and can still be turned on after a warning).
  4. A design can belong to several subjects (shows under each, gets each one's products, adjustable per design).
  5. Designs drawn for one exact shape: their list changes only among products of the same making way and shape.
  6. Licensed (Marvel) designs: his words "fully allow with warning, license can change later to allow indeed": any product, with a warning that it is outside today's licence list; the rest of the licence rule stays.
  7. Colours yes, sizes no: per design and product the admin may limit colours (the colour check suggests them); sizes stay all.
  8. Who and enforcement: Catalogue and Management change it (Catalogue through «الموافقات»); the server enforces it: a design can't be saved or ordered on a product or colour it isn't allowed on.
- **6 Dec 2026, 04:56 Cairo time**, his words: **"51. A, 52. YES. 53. A"**. 51 A: the shop checks again at checkout (carts and saved designs; orders already placed never change). 52 yes: about 40 more designs drawn for one product's shape follow the same lock (the 13 licensed ones are not part of it). 53 A: a product ticked by hand for a text-only design always shows; his text-only switch works only on products nobody ticked.
- **Sent to him on the sheet, 6 Dec 2026, 06:17 Cairo time, answer waiting:** question 54 (52 products take only their own designs, so no ordinary and no licensed design is offered on them; our recommendation: yes), 55 (is this the design; yes), 56 (send this build file to the main chat; yes). **Question 54 is marked "waiting" wherever a rule depends on it** (rules 7 and 11, S4, S9). Build as written; if he says no, only those lines change.

## 3. The design, screen by screen

Common: one main column, 16 px sides, tap targets ≥ 44 px, nothing sideways. Product rows are a tick + name (+ tag + reason lines). A tick is a **checkbox** (`role=checkbox`, `aria-checked`; the group tick is `mixed` (a dash) whenever some but not all of the group's products are on, **also when the rest are greyed**, and a full tick only when the count equals the total; a **tap on a dash** turns on every product of the group that can be turned on (greyed rows stay off), and when none is left to turn on it turns the group off; `aria-pressed` stays for chips only); a greyed row is **not** `disabled` (it must be tappable to be warned) but looks lighter and always carries ⚠ and its words; meaning is never colour alone. The save bar is the panel's own footer (the full-screen panel covers the phone's bottom bar), so it sits at the screen's bottom. **Questions** (yes/no: S2, «رجّعه لقائمة القسم», leaving with unsaved changes, saving a design on no product) are a **centred dialog**; the **sheet** (S5, S6a, S6b, S10) is the new `dialog.da-sheet`: from the bottom at 360, centred 480 px from 1000 px up. **Two build points:** the toast always shows **above the panel's footer** (never under it); the phone's Back with unsaved changes **asks first** («تخرج من غير حفظ؟», `da.d.leave`) and only then leaves. Product-group headers are the shop's own product-category names («ملابس», «المنزل», «إكسسوارات», «أدوات مكتبية», «هدايا ومناسبات», «المدرسة», «للأعمال», «طباعة صور»; the others that take no general designs are «كتب أطفال», «أقمشة ومفروشات», «حفر وقص ليزر»), never shortened. **Panels close with ✕** (the panel's own `.na-x`, no back arrow). A group head that holds an unsaved change carries a small **amber dot**, `role="img"`, whose spoken name is that group's change line (`da.g.dot`); the footer's «● ٣ تغييرات» is its legend.

**J1 Per design.** 1 List → tile «⋯» → «المنتجات…» (also «المنتجات…» in the bigger picture). 2 Screen 1 opens full screen; ✕ or phone Back closes it (asks if there are unsaved changes). 3 Open a group, tick or untick products or the whole group; greyed ones ask once (screen 2). 4 Optional: «الألوان» of a ticked product (screen 5); «غيّر الأقسام» (screen 6). 5 The bar shows the number of changes; «احفظ» (Management) or «ابعت للموافقة» (Catalogue); a summary sheet lists what changes (screen 6b) before the first save. 6 Management: toast «اتحفظ ✓» with «تراجع»; Catalogue: «اتبعت للموافقة ✓», banner and tile tag. 7 Way back: «سيب التغييرات», Back, close. 8 Entry also from «اليوم» approvals link and from search (the design opens in the list first, then step 1).

### S1 Design screen (ordinary design) — sample `sq-not-lazy`
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/da-s1-ar-360-1.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/da-s1-ar-360-2.png`
Top to bottom: **Header** ✕ close (inline-end), name (`dir=auto`), state pill (`rd.st.live`; a design in a draft collection carries `rd.st.none` instead, see S4). **Identity**: small picture of the design on its pictured product, code line (`rd.code`), «القسم: جمل مضحكة» with the categories as neutral tags (not removable here) and «غيّر الأقسام» (S6a). **Summary** `da.d.on` («معروض على ٢٦ منتج من ٦٩»). **Tools row**: product search «دوّر على منتج», switch «المعروضة بس». **Eight folded groups**; header = group name, «٨ من ١٣» (`da.d.groupOf`), group tick (tri-state: a dash whenever some but not all are on, a full tick only when all are; the tick skips greyed rows; the tap rule is in the common rules), amber dot when changed, chevron (the panel's own thin chevron, turned when open). First group closed on open; groups holding the tags stay as the person left them. **Rows** inside a group: tick, product name, a tag **only where the row differs from what the categories give** (`da.tag.added` «اتضاف يدوي», `da.tag.removed` «اتشال يدوي», `da.tag.forced` «شغّال رغم التحذير», plus `da.tag.hidden`, `da.tag.own`); **a plain ticked row carries no tag** (no «من القسم»), reason lines when greyed, and for a ticked product with more than one colour a line «الألوان: كلها (٧)» (opens S5) **under the name at both widths**; it is a 44 px target. **Footer**: «رجّعه لقائمة القسم» only when the design has differences. **Footer** (the panel's own, always visible): «● ٣ تغييرات» (a live preview) + «احفظ» / «ابعت للموافقة» (opens the summary sheet 6b, rule 17b) + «سيب التغييرات»; with a waiting request the blue line and Save off (rule 19).
Actions: tick, group tick, search, open colours, subjects, back-to-category (asks, `da.d.backAsk`), save, discard.
States (words only): **loading** `rd.loading` with the header already shown; **partly loaded** (list ready, one picture not): the picture shows `rd.picCant`; **error on open** «مقدرناش نفتح التصميم ده. جرّب تاني.» (`da.x.openFail`); **save failing** `da.x.fail`, nothing lost; **offline** `da.x.offline`; **stale** `da.x.stale`; **waiting for approval** (rule 19): editable, top note, blue footer line, Save off until a new change (rule 19b for a second one); **no permission** the screen is not reachable (the tile has no «المنتجات…»); **design deleted or paused**: allowed, the pill says so; **no product** `da.x.noProducts` line under the summary; **text-only design hit by the switch**: tag «مخفي بسبب إعداد العرض» (rule 8); **own list** notice with «خليه يتبع القسم» (rule 10); **exact-shape**: screen 3; **empty search** `rd.none`.
Numbers: 8 groups; ملابس 8/13, المنزل 9/14, إكسسوارات 4/5, أدوات مكتبية 2/3, هدايا ومناسبات 0/11, المدرسة 3/4, للأعمال 0/18, طباعة صور 0/1 **[real, sum 26 / 69]**. Group ticks: ملابس, المنزل, إكسسوارات (with its one greyed), أدوات مكتبية (with its one greyed) show a **dash**; the empty ones are empty. Picture's moment: three unsaved changes: + «كارت تهنئة», + «كروت بوستال وكروت شكر», − «مج سحري» → «معروض على ٢٧ منتج من ٦٩» (26 + 2 − 1 **[sum]**), bar «٣ تغييرات»; «هدايا ومناسبات ٢ من ١١» and «المنزل ٨ من ١٤» **[sum]** (the magic mug is in المنزل; the greeting and post cards in هدايا ومناسبات), both with the amber dot.

### S2 A group with greyed products and the one-time warning
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/da-s2-ar-360-1.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/da-s2-ar-360-2.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/da-s2-ar-360-warn.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/da-s2-ar-360-after.png`
Group «للأعمال» open, 18 rows: 3 greyed, 15 plain off **[real]**. Greyed rows (sample): «ظروف شركات DL», «كوبونات هدايا (جيفت فاوتشر)», «بانر فليكس بحلقات», each «⚠ شكلها مش مناسب للمنتج ده». A greyed row in another group: «ماوس باد كبير (ديسك مات)» (إكسسوارات), «فواصل كتب» (أدوات مكتبية), «كروت أسامي المعازيم (ستاند)» (هدايا ومناسبات): six greyed in all **[real]**. Tapping «بانر فليكس بحلقات» opens a **centred dialog** (a question): title `da.w.title`, product name, the reasons as lines (each with ⚠), buttons «شغّله برضه» (primary) / «سيبه مقفول». After yes the row is ticked, tag «شغّال رغم التحذير», reasons stay under it, the bar count +1 (→ «٤ تغييرات» if started from S1's three). A second warning is asked again for each product (never remembered). The group tick never turns a greyed row on. A colour reason uses `up.why.inkClash`; a names reason `da.why.names`. Several reasons = several lines. States in words: **warning on the phone Back**: closes the dialog only; **a licensed design**: the licence line joins (S4).

### S3 Exact-shape design — sample `cnc2-panel-alhamdulillah` («لوحة طولية: الحمد لله باسم العيلة», category «عبارات إسلامية», aspect 0.5)
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/da-s3-ar-360.png`
Header and identity as S1. **Notice card** (`da.d.lock`): «التصميم ده مرسوم لشكل واحد: تقدر تغيّر منتجاته بس بين المنتجات اللي بنفس طريقة الصنع (حفر وقص CNC) وشكلها مناسب.» **Flat list, no groups**: «لوحة كاليجرافي طولية خشب» ticked, tag «منتجه الأساسي»; «لوحة كاليجرافي خشب طبقات» and «علّاقة باب مدوّرة بالاسم» offered (unticked) **[real]**. Footer line `da.d.lockHidden`: «٦ منتجات CNC تانية شكلها مختلف: مش معروضة.» (9 CNC products − 1 own − 2 offered = 6 **[sum]**). No «رجّعه لقائمة القسم» (not applicable). Summary: «معروض على منتج واحد من ٣».
Colours per product as S1 (4 wood colours each, **[real]**). States in words: **no other candidate** (e.g. a pen design, aspect 7): the list shows the own product only and `da.d.lockNone` «مفيش منتج تاني بنفس الشكل وطريقة الصنع.»; **unticking the only product** asks once (rule 13); **a candidate that fails the colour check** is greyed as S2; the rest as S1.

### S4 Licensed design — sample `lic-sm-invitation` («دعوة عيد ميلاد سبايدر مان», category «عيد ميلاد سبايدر مان (مرخّص)», own product «كروت دعوة»)
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/da-s4-ar-360-1.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/da-s4-ar-360-2.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/da-s4-ar-360-3.png`
As S1 (the pill is `rd.st.none`, «مش ظاهر على الموقع», not `rd.st.live`, because the collection is still a draft) plus: **draft banner** (`dp.licensed.draft`, existing) while the collection is a draft; **licence card** `da.d.licence` for Catalogue («الترخيص بيغطي منتجات معينة. أي منتج برّاها عليه علامة «برّه قائمة الترخيص»، والإدارة بتشوفها وهي بتوافق.»), `da.d.licence.mgmt` for Management (the mark stays on the saved design). The category has no list: «كروت دعوة» is the design's own product and carries `da.tag.own` («منتجه الأساسي»), the same tag as an exact-shape design's (S3), **not** «اتضاف يدوي» (own list notice rule 10 not shown for licensed; instead the licence card). Rows (sample, the groups are the same eight): «كروت دعوة» ticked; «مج سيراميك» (in the licence list, shape fits) plain off with no warning; «تيشيرت كلاسيك» off with one line «⚠ برّه قائمة الترخيص»; «ماوس باد كبير (ديسك مات)» off with **two** lines «⚠ شكلها مش مناسب للمنتج ده» and «⚠ برّه قائمة الترخيص» **[real: aspect 0.71; the desk mat's ratio 3.19 is outside 0.5 to 2.25]**. Turning one on: the S2 dialog with the licence sentence on top (`da.w.licence` for Catalogue, `da.w.licence.mgmt` for Management, who approves nothing), in the same style as other reasons but first. Summary on save lists "outside the licence list: 1" in the sheet and on the approval card. The 52 products that take no general designs are not offered (rule 7, open point 1). A licensed design in a Catalogue request: nothing else differs. States in words as S1.

### S5 Colours of one product (the sheet `da-sheet` over S1's screen) — drawn sample `ce-18-kebert` («١٨ كبرت خلاص») on «هودي»
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/da-s5-ar-360.png`
Title `da.col.title`; the design was made on black, the hoodie has 6 colours: أسود، رمادي، كحلي، نبيتي، زيتي، كريمي **[real]**. **Drawn before the button is pressed:** all six ticked, the switch «كل الألوان» (`da.col.all`) on (= no limit), hint `da.col.hint` «التصميم ده اتعمل على أسود.», suggestion line `da.col.sugg` «مقترح: أسود، كحلي، نبيتي، زيتي» (the 4 dark ones of 6 **[real]**) and the button `da.col.use` «استخدم الألوان المقترحة»; «تمام» (`da.col.done`) closes. After the button: switch off, those four ticked, line `da.d.colours` «٤ من ٦». Rows: swatch + name + tick (a sold-out colour is still listed). Never fewer than one: unticking the last shows `da.col.min` and keeps it. **The all-fine case is words only:** `sq-not-lazy` on «تيشيرت كلاسيك» (7 colours, white copy exists): `da.col.allFine`, no suggestion button; this is the case S6b, S12 and S13 quote («تيشيرت كلاسيك: ٤ من ٧» after four were ticked by hand). States in words: **product with one colour** (mug, deskmat): the line is not shown; **loading** none (local); **error** at save as S1.

### S6 Categories of a design, and the summary before saving — sample `sq-not-lazy`, from the saved state
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/da-s6-ar-360-a.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/da-s6-ar-360-b.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/da-s6-ar-360-c.png`
**6a sheet «أقسام التصميم»** (`da-sheet`): the design's categories as **list rows** (name, tag «الأساسي», a 44 px «شيل» button; not chips with ×); «ضيف قسم» opens a searchable list of the other 33 categories (with their design counts); picking «تحفيز» adds a row (its button's accessible name «شيل قسم تحفيز»). A live line `da.sb.effect`: «بالقسم ده هيبقى على ٣٢ منتج بدل ٢٦: كارت تهنئة، بلاك أكريليك للصور، لوحة كانفاس (طولية)، لوحة كانفاس (عرضية)، كروت بوستال وكروت شكر، نتيجة مكتب (ستاند)» (+6 **[real]**). The main one can be changed (a row's «خليه الأساسي»). Removing the last category: refused `da.sb.last`. The sheet closes with «تمام» (`da.sb.done`, its own key).
**6b summary sheet** (`da-sheet`; the **full rows**; **opened by every press of the save button, from S1, S8, S9, S9b and S10**, rule 17b): title `da.sum.title`; sections only when non-empty: **اتضاف (٢)** names; **اتشال (١)**; **الألوان** «تيشيرت كلاسيك: ٤ من ٧»; **الأقسام**; **تحذيرات** (greyed ones turned on, licence); result line «من ٢٦ لـ٢٧ منتج»; the **final button**: «احفظ» (Management; the toast and «تراجع» follow) or «ابعت للموافقة» (Catalogue, with `rd.askTeam` above it), and «ارجع». **Management's variant carries every section** that applies: «اتضاف», «اتشال», «الألوان», «تحذيرات». For S9b the result line is `da.sum.resultD` (designs, not products). Nothing hidden: more than 6 names fold behind «كمان».

### S7 After saving
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/da-s7-ar-360-mgmt.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/da-s7-ar-360-cat.png`
Management: back on S1 with no bar, toast `da.ok.saved` («اتحفظ ✓: اتضاف ٢ واتشال ١») and «تراجع» (`rd.undo`, 10 seconds; undone toast `rd.undone`). Catalogue: the waiting look of rule 19 (top note, blue footer line, Save off); toast `da.ok.sent` «اتبعت للموافقة ✓»; the tile in the list gets `rd.tagWaitTeam`. States in words: **same request again** the existing "already waiting" answer → «الطلب ده مستني فعلًا»; **too many waiting** `tooManyMine`; **someone approved meanwhile** the note and footer line go and the screen reloads; **a second change** rule 19b.

### S14 1366 twin of S1
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/da-s14-ar-1366-1.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/da-s14-ar-1366-2.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/da-s14-ar-1366-3.png`
The design screen opens as a wide panel over the list (not a new page; Esc and ✕ close). Left column (about 360 px): picture, name, code, categories, summary, «رجّعه لقائمة القسم». Right: search, then the eight groups **open together in two columns**, each row single-line with tag and reasons on the same row where they fit. The save bar is the panel's own footer. The colours line sits **under the name** (the columns are about 310 px wide, so it does not fit on the name's line); colours open in the centred sheet (480 px), **no popover**. The sheets (S5, S6a, S6b) and the question dialogs are centred.

## 4. The rules (each can be tested)

**What a design's product list is**
1. A design **follows** its categories. Its list = (union of its categories' lists + products added by hand) minus products removed by hand.
2. A category's list starts as today's code table (`FITS`: list, `cats`, `not`). From day one it is data that Catalogue and Management edit (screen 8).
3. **Several categories** (answer 4): the design shows under each and gets the union. The first one is the main one: it decides the product the design is pictured on (first product of the main category's `shownOn`, else the T-shirt, else the first on).
4. A design remembers **only its own differences**, per product (added by hand / removed by hand). Everything else keeps following the categories when their lists change (answer 1). «رجّعه لقائمة القسم» deletes all of that design's product differences (not its colours). A single design is also unticked from a **product's side** (S9b): that is the same design's own «اتشال يدوي».
5. A removal by hand beats every category. An addition by hand beats the automatic checks and the text-only switch.
6. **Automatic checks** (shape, colour, name lists: the library's `fitsShape`, `fitsColour`, `hasNameFields`) never remove a product silently any more: a product that fails shows **greyed with its reasons**, starts off, and can be turned on after one warning (answer 3). A product turned on stays on even if the checks change later; it carries the tag «شغّال رغم التحذير».
7. **Products that take no general designs (52)** never appear in an ordinary design's list. They appear only as candidates for an exact-shape design (rule 9).
8. **Text-only switch** (answer 53 A): the switch removes only products nobody ticked. A product added by hand always shows. A product that comes from a category and is cut by the switch shows the tag «مخفي بسبب إعداد العرض» and a tick turns it into "added by hand" (it then shows).
9. **Exact-shape designs** (answers 5 and 52): the 223 starter-pack designs with their own list that are not licensed (183 laser, CNC, UV, lantern; 40 others: 5x7 cards, mouse pads, business cards, letterhead, folder, envelopes, banner, cap, polo…) **[real]**, and any design made by the laser / vector upload. Their list is their own and never follows a category. **Candidates** = products with the same making way (`process`, shown with the `pm.proc.*` words) whose shape passes the same shape test, plus the design's own product(s). Any other product is not shown at all. Greyed reasons still apply inside the candidates. Their categories can change (for finding them in the shop) without changing their products.
10. **Own-list designs that are not exact-shape** (the 13 licensed ones, and zip-uploaded designs on the live shop): the list is the design's own and does **not** follow its category (day one stays as it is); the screen says so and offers «خليه يتبع القسم» (not for licensed: their category has no list).
11. **Licensed designs** (answer 6): not locked. Any product that takes general designs can be turned on. A product outside the collection's product list (`COLLECTIONS[...].products`, 12 products today) carries the warning «برّه قائمة الترخيص» **in addition to** any shape or colour reason. The other licence rules stay (official art unchanged, © lines, draft until Management says "publish"; the design page still offers only name and age).
12. **Colours** (answer 7): per design and per product, optional. Default = every colour (as today). A limit is a list of at least one colour. **The last colour cannot be unticked** (the screen shows `da.col.min` and keeps it; the server answers `colourNeeded`); **to take a product off, untick the product**, never its colours. A product's limit is dropped when the product is unticked. The colour check offers a suggestion (one tap), never applies it alone. Sizes are never limited.
13. **A design on no product** (all unticked, or a category list empty): it leaves the shop (list, design page, editor picker, search) and the dashboard shows «مش ظاهر على الموقع» / «مش على أي منتج» (existing `rd.st.none`, `rd.f.none`). Saving it that way asks once (`da.x.noProducts`).
14. **A manager-made product** (it has a base product) follows its base's designs as today. Its product screen says so (`da.pr.follows`). Detaching it is **not** in this build (open point 4).
15. **Day one changes nothing** for customers (the **57 designs on no product** today are text-only designs hidden by Management's own text-only switch, on in a fresh copy; with it off none is on no product): category lists = today's `FITS`; the 57 designs with `alsoProducts` / `notProducts` **[real]** get them as hand differences; own lists stay own (rules 9 and 10); the licensed category's list is empty (each licensed design keeps its own product).

**Who and how it is approved**
16. Catalogue and Management may change a design's products, categories and colours, a category's list, a product's categories and designs, and many designs at once. No other role.
17. **Management:** goes live at once, toast with «تراجع» (`rd.undo`). **Catalogue:** one save = **one request = one card** in «الموافقات» (all or nothing); nothing changes until Management approves. Three kinds: one design, many designs, one category. A product's side (screen 9) is saved as a category change plus design changes in **one** request.
17b. **One rule for every save (all screens):** pressing the save button («احفظ» for Management, «ابعت للموافقة» for Catalogue) **always opens the summary sheet 6b** with the full rows and the final button (Management «احفظ», Catalogue «ابعت للموافقة»); nothing is saved or sent by the first press. What a page shows before that (S8's summary card, S9's lines, S10's two footer lines, S1's «٣ تغييرات») is **only a live preview**.
18. The request is kept as sent and run again unchanged on approval (as every catalogue change today). The card shows the effect **counted when it is sent**; when Management opens it and it is no longer true, the existing «اتغير بعد ما الطلب ده اتبعت» mark (`apv.changedSince`) shows. (Today that mark is computed only for product, coupon and price requests, `app.js:8465`: the builder adds it for the new routes.)
19. **A waiting request behaves as waiting edits do today** (ruling 2; the design is **not** locked). For Catalogue: the tile carries the blue tag `rd.tagWaitTeam` (Management sees `rd.tagWaitMine`); the top of the design's screen shows today's amber note «تعديل واحد مستني الإدارة» (`rd.waitTeam.*`) with «شوف طلباتي» (`rd.myRequests`), which opens «الموافقات»; the panel's footer shows the blue line «اتبعت للموافقة: مستني الإدارة» (`ap.waitingHere`) and **Save is off until a new change**; the ticks show what was typed (the person's waiting changes laid over the live list). «اسحب الطلب» (`apv.withdraw`) exists only in «الموافقات». Management is never blocked.
19b. **A second change while the first waits** (what really happens today: `holdForApproval`, `app.js:9006-9090`): a different change is a **second request and a second card**; the same change pressed twice is one request («الطلب ده مستني فعلًا»). Each request carries only what it adds, removes or limits (never the whole list), so approving one never undoes the other. If they contradict (the second adds what the first removed), they apply in the order Management approves them, the last one wins, and the second card shows `apv.changedSince`. Up to 50 waiting per person (`tooManyMine`).
20. Existing limits stay: 50 waiting requests per person (`tooManyMine`), the same request pressed twice is one, a bulk may hold up to 2000 designs. The new routes need bigger body limits than today's 1 KB (builders).

**What the server refuses** (words in section 5.10)
21. Saving a design from a ready design (`library` mark) on a product that is not in its list: `designNotOnProduct` (409). On a colour not allowed: `designNotOnColour` (409). Adding a product to an exact-shape design that is not a candidate: `designLocked` (400). A product that takes only its own designs for an ordinary design: `productTakesOwnOnly` (400). A colour list with none left: `colourNeeded` (400). A change based on an older state: `designListChanged` (409). Unknown design or product: `notFound`. Not allowed: `noPermission`. Too many waiting: `tooManyMine`.
22. The server recomputes the list; the screen's greying is advice, the server never trusts the client's idea of a reason. A product turned on after a warning is accepted (rule 6); one that is not a candidate (rule 9) is not.
23. Placed orders never change (answer 51 A). Carts and saved designs are checked again (rule 25).

**What the shop does** (every place; `POD.designFor` is the one client function four pages share and now also takes the colour)
24. Offers a design only where it is allowed: product page's ready-design grid and its «designed» photo (`product.js:70, 174`); `/designs` product filter (`designs.js:85`); the design page's product switcher (`design.js:78`) and its colour dots (only allowed colours, never greyed); the editor's ready-design picker and search (`editor.js:2197, 2911`) and, while a ready design is on the canvas, the editor's colour choice; search "designs to try" (`site-search.js:334`); the dashboard filters and counts. A design on no product is not listed. **The design page no longer falls back to every ordinary product** (`design.js:79`).
25. **Checkout re-check (51 A):** every cart item and saved design made from a ready design (`fromLibrary`) is checked again when the cart opens, when checkout opens and when paying. A blocked item (today's `blocked` in `cart.html`, read only): shows the badge `cart.blocked` («مش متاح للطلب دلوقتي»), a red box with the reason (`da.c.cartReason` / `da.c.colourReason`) and today's hint `cart.blockedHint`; **keeps today's behaviour unchanged** (ruling 6): it keeps its tick and its place in «مختار n من n», it is out of the subtotal, delivery and total, and pressing the order button with it ticked sends nothing (the page goes to the item and says why, `cart.html:1952`). This feature adds only the reason line and the button «غيّر المنتج» (`da.c.changeProduct`, new, opens the design page for that design) **in place of** «تعديل التصميم» (the editor would reopen it on the same product); «احفظه لبعدين» (`cart.saveLater`, a real button on a blocked item, `cart.html:1137`) and «حذف» (`cart.remove`) stay as today. The checkout line above the place button is today's `checkout.blockedOne` / `checkout.blocked.*` with `checkout.blockedGo` «وريني». Orders already placed are untouched. **Build:** no change to the cart's selection or sums.
26. An old link `?product=…` to a product a design is no longer on shows a calm line (`da.c.notOn`) and the products it is on.

## 5. The sample data

(one world for all pictures)
Today's shop, saved state, from the local copy: **`sq-not-lazy`** «مش كسلان، أنا في وضع توفير الطاقة (كسلان)», category «جمل مضحكة» (54 designs; the category's list has 27 products), pictured on «تيشيرت كلاسيك» (white), on **26** of **69** products **[real]**. **6 greyed** (shape): ماوس باد كبير، ظروف شركات DL، كوبونات هدايا، فواصل كتب، بانر فليكس بحلقات، كروت أسامي المعازيم; **37 off** with no problem (not in the category's list) **[real]**; 26 + 6 + 37 = 69 **[sum]**. No colour failures for this design (its artwork has a white copy).
| Screen | The moment | Numbers on the picture |
|---|---|---|
| S1 | Unsaved: + كارت تهنئة, + كروت بوستال وكروت شكر, − مج سحري | معروض على ٢٧ من ٦٩; ٣ تغييرات; groups 8/13 → المنزل ٨ من ١٤, هدايا ومناسبات ٢ من ١١, others as saved |
| S2 | Group للأعمال open (0 of 18; 3 greyed); sheet for «بانر فليكس بحلقات» | bar still ٣ تغييرات (٤ after yes) |
| S3 | `cnc2-panel-alhamdulillah` | ١ من ٣; ٦ تانية مش معروضة |
| S4 | `lic-sm-invitation` | invitations ticked; mug plain; tshirt 1 reason; desk mat 2 reasons |
| S5 | `ce-18-kebert` on «هودي» (drawn); words only: S1's design on the T-shirt | ٦ ألوان، المقترح ٤ منها؛ T-shirt ٤ من ٧ |
| S6 | Saved state, add «تحفيز» (29-product list) | ٢٦ ← ٣٢ (+٦ named) |
| S7 | S1's three changes saved | Management «اتضاف ٢ واتشال ١»; Catalogue banner |
| S8 | «رمضان», add «نتيجة مكتب (ستاند)» | ٦٤ = ١٣ + ١١ + ٤٠; ٢٢ change, ٢ stay; list ٢٧ → ٢٨ |
| S9 | «مج سيراميك», switch «أطفال» on | 33 subjects with a list: ٣٢ من ٣٣ ← ٣٣ من ٣٣; ٣٩٧ ← ٤١٢ designs; +١٥, ١ stays off; ٥ own-list designs |
| S9b | «كورة» on «مج سيراميك», «الكابتن» unticked | ١٨ من ٢٠ ← ١٧ من ٢٠; 2 greyed (colour); ١ تغيير |
| S10 | 12 ticked, add «لوحة كانفاس (طولية)» | ٧ + ٤ + ١ = ١٢ |
| S11 | Go-live list (text-only switch on) | معدّلة ٥٧, مش على أي منتج ٥٧ (٠ with the switch off), تعديلها مستني ١ (the S7 request), licence 0 hidden |
| S12 | Three cards: S7's request, S10's bulk, S8's category | counts as above |
| S13 | `sq-not-lazy` after S7 («مج سحري» is off) and the T-shirt's 4 colours | T-shirt colours ٤ من ٧; the magic mug no longer offered; cart of 2: «مج سحري» blocked, «مختار ٢ من ٢», total = the T-shirt's |
| S14 | S1 at 1366 | same as S1 |
Note for S13: the cart item is the customer's earlier order of this design on «مج سحري» (the product S7 removed); the numbers are those of S1 and the T-shirt's colours.
**How [real] was made:** a script loaded `src/library.js` and `src/products.js` and used `productsFor`, `fitsColour`, `productShape` and `noGeneralDesigns` (shape test copied from `fitsShape`, which is not exported); a "sum" is hand addition.

## 6. Rights

Role names only. **Catalogue** («المنتجات والتصميمات») and **Management** («الإدارة») may change a design's products, categories and colours, a subject's list, a product's side, and many designs at once; **no other role** (Operations, Finance, Marketing, Warehouse have no library access and see none of these screens or buttons). **Management:** saves go live at once, with a toast and «تراجع». **Catalogue:** one save is **one request and one card** in «الموافقات» (all or nothing); nothing changes until Management approves; while it waits the screen behaves as today's waiting edits do (blue tag on the tile, amber note with «شوف طلباتي», blue footer line, Save off until a new change; «اسحب الطلب» only in «الموافقات»). Customers see only what the list allows (file 2 §3, S13). Printers and workshops are never "suppliers" in any word.

## 7. The words

Prefix `da.` is new (checked: no key starts with `da.` today). Reused keys are named. English quotes “…”, Arabic «…». Four plural forms where the key says so.

**5.1 Reused as they are:** `rd.n.*`, `rd.p.*`, `rd.more` («+{n} كمان»), `rd.category` («القسم»), `rd.allCats`, `rd.product`, `rd.close`, `rd.loading`, `rd.saving`, `rd.picCant`, `rd.none`, `rd.clear`, `rd.f.none`, `rd.st.live/paused/none`, `rd.code`, `rd.pickAll`, `rd.picked`, `rd.pick.showShort`, `apv.notePh`, `rd.unpick`, `rd.undo`, `rd.undone`, `rd.askTeam`, `rd.teamLine`, `rd.tagWaitMine`, `rd.tagWaitTeam`, `rd.waitTeam.*`, `rd.waitMine.*`, `rd.myRequests`, `ap.waitingHere`, `rd.settingName`, `apv.withdraw`, `apv.changedSince`, `apv.approve`, `apv.reject`, `up.why.inkClash`, `pm.proc.*`, `dp.licensed.draft`, `dp.noProducts`, `cart.blocked`, `cart.remove`, `checkout.blocked*`, `checkout.blockedGo`, server `tooManyMine`, `approvalDecidedBy`, `approvalWithdrawn`, `noPermission`, `notFound`.

**5.2 Design screen (S1 to S3, S7)**
| key | English | Arabic |
|---|---|---|
| da.d.edit | Products… | المنتجات… |
| da.d.title | Products for this design | المنتجات اللي التصميم ده عليها |
| da.d.subjects | Categories | الأقسام |
| da.d.main | main | الأساسي |
| da.d.makeMain | Make it the main one | خليه الأساسي |
| da.d.change | Change categories | غيّر الأقسام |
| da.d.on | On {what} out of {total} | معروض على {what} من {total} |
| da.d.search | Find a product | دوّر على منتج |
| da.d.onlyOn | Only the ones it is on | المعروضة بس |
| da.d.groupOf | {a} of {b} | {a} من {b} |
| da.d.groupTick | Tick the whole group: {name} | علّم على المجموعة كلها: {name} |
| da.g.dot | Changed in this group: {what} (the amber dot's spoken name; {what} is the `da.chg` form) | اتغيّر في المجموعة دي: {what} |
| da.tag.added | Added by hand | اتضاف يدوي |
| da.tag.removed | Removed by hand | اتشال يدوي |
| da.tag.forced | On despite the warning | شغّال رغم التحذير |
| da.tag.hidden | Hidden by the display setting | مخفي بسبب إعداد العرض |
| da.tag.own | Its own product | منتجه الأساسي |
| da.d.coloursAll | Colours: all ({n}) | الألوان: كلها ({n}) |
| da.d.colours | Colours: {a} of {b} | الألوان: {a} من {b} |
| da.d.back | Back to the category's list | رجّعه لقائمة القسم |
| da.d.backAsk | Clear what was added or removed by hand for this design? It will follow its categories again. | تمسح اللي اتضاف واتشال يدوي للتصميم ده؟ هيرجع يتبع أقسامه. |
| da.d.lock | This design is drawn for one shape. You can change its products only among those made the same way ({way}) with a shape that suits it. | التصميم ده مرسوم لشكل واحد: تقدر تغيّر منتجاته بس بين اللي بنفس طريقة الصنع ({way}) وشكلها مناسب. |
| da.d.lockHidden | {what} other {way} products have a different shape: not offered. | {what} تانية ({way}) شكلها مختلف: مش معروضة. |
| da.d.lockNone | No other product has the same shape and making way. | مفيش منتج تاني بنفس الشكل وطريقة الصنع. |
| da.d.ownList | This design keeps a list of its own and does not follow its category. | التصميم ده قايمته لوحده ومش بيتبع القسم. |
| da.d.follow | Make it follow the category | خليه يتبع القسم |
| da.d.licence.mgmt | The licence covers only some products. Any other product is marked “outside the licence list” on the saved design. | الترخيص بيغطي منتجات معينة. أي منتج برّاها عليه علامة «برّه قائمة الترخيص» على التصميم بعد ما تحفظ. |
| da.d.licence | The licence covers only some products. Any other product is marked “outside the licence list”, and Management sees it when approving. | الترخيص بيغطي منتجات معينة. أي منتج برّاها عليه علامة «برّه قائمة الترخيص»، والإدارة بتشوفها وهي بتوافق. |
| da.chg.one / two / few / many | 1 change / 2 changes / {n} changes / {n} changes | تغيير واحد / تغييرين / {n} تغييرات / {n} تغيير |
| da.d.save | Save | احفظ |
| da.d.send | Send for approval | ابعت للموافقة |
| da.d.discard | Drop the changes | سيب التغييرات |
| da.d.leave | Leave without saving? Your changes will be lost. | تخرج من غير حفظ؟ تعديلاتك هتضيع. |
| (dropped) da.d.pending | (the lock banner of the old rule 19: not used; see rule 19 and the reused keys in 5.1) | |
| da.ok.saved | Saved ✓ Added {a}, removed {r} | اتحفظ ✓ اتضاف {a} واتشال {r} |
| da.ok.sent | Sent for approval ✓ | اتبعت للموافقة ✓ |
| da.x.noProducts | No product ticked: this design won't show in the shop. Save anyway? | مفيش منتج متعلّم عليه: التصميم ده مش هيظهر على الموقع. تحفظ برضه؟ |
| da.x.openFail | Couldn't open this design. Try again. | مقدرناش نفتح التصميم ده. جرّب تاني. |
| da.x.fail | Couldn't save. Nothing changed. Try again. | ماتحفظش. مفيش حاجة اتغيّرت. جرّب تاني. |
| da.x.offline | No connection. Your changes stay on this screen: try again when it is back. | مفيش نت. تعديلاتك لسه على الشاشة: جرّب تاني لما يرجع. |
| da.x.stale | Someone changed this design while you were editing. Open it again to see it. | حد غيّر التصميم ده وانت بتعدّل. افتحه تاني تشوفه. |
| da.x.tooMany | Too many designs at once (the limit is 2,000). | تصميمات كتير مرة واحدة (الحد ٢٠٠٠). |

**5.3 Warnings and colours (S2, S4, S5)**
| key | English | Arabic |
|---|---|---|
| da.why.shape | The shape doesn't suit this product | شكلها مش مناسب للمنتج ده |
| da.why.names | This design has name fields and this product doesn't take name lists | التصميم ده فيه أسماء من قايمة والمنتج ده مبياخدش قوايم أسماء |
| da.why.licence | Outside the licence list | برّه قائمة الترخيص |
| (reused) up.why.inkClash | hard to see on its colours | مش هتبان على ألوانه |
| da.w.title | Turn it on anyway? | تشغّله رغم كده؟ |
| da.w.body | {product} has a problem with this design: | {product} فيه مشكلة مع التصميم ده: |
| da.w.licence | The licence covers only the products on its list. Management will see this when approving. | الترخيص بيغطي المنتجات اللي في قايمته بس. الإدارة هتشوف ده وهي بتوافق. |
| da.w.licence.mgmt | The licence covers only the products on its list. The design will carry the mark “outside the licence list”. | الترخيص بيغطي المنتجات اللي في قايمته بس. التصميم هيتعلّم بعلامة «برّه قائمة الترخيص». |
| da.w.yes / da.w.no | Turn on anyway / Leave it off | شغّله برضه / سيبه مقفول |
| da.col.title | Colours of {product} | ألوان {product} |
| da.col.hint | This design was made on {colour}. | التصميم ده اتعمل على {colour}. |
| da.col.all | All colours | كل الألوان |
| da.col.allFine | Every colour of this product suits the design. | كل ألوان المنتج ده مناسبة للتصميم. |
| da.col.sugg | Suggested: {list} | مقترح: {list} |
| da.col.use | Use the suggested colours | استخدم الألوان المقترحة |
| da.col.min | Keep at least one colour, or turn the product off. | سيب لون واحد على الأقل، أو شيل المنتج. |
| da.col.done | Done | تمام |

**5.4 Categories and summary (S6)**
| key | English | Arabic |
|---|---|---|
| da.sb.title | Categories of this design | أقسام التصميم |
| da.sb.add | Add a category | ضيف قسم |
| da.sb.remove | Remove the category {name} (the row button's accessible name) | شيل قسم {name} |
| da.sb.removeBtn | Remove | شيل |
| da.sb.done | Done | تمام |
| da.sb.last | A design needs at least one category. | التصميم لازم يبقى في قسم واحد على الأقل. |
| da.sb.effect | With this category it is on {b} products instead of {a}: {list} | بالقسم ده هيبقى على {b} منتج بدل {a}: {list} |
| da.sum.title | This will change | الحاجات اللي هتتغيّر |
| da.sum.added | Added ({n}) | اتضاف ({n}) |
| da.sum.removed | Removed ({n}) | اتشال ({n}) |
| da.sum.colours | Colours | الألوان |
| da.sum.cats | Categories | الأقسام |
| da.sum.warn | Warnings | تحذيرات |
| da.sum.result.one / two / few / many | From {a} to 1 product / From {a} to 2 products / From {a} to {b} products / From {a} to {b} products | من {a} لمنتج واحد / من {a} لمنتجين / من {a} لـ{b} منتجات / من {a} لـ{b} منتج |
| da.sum.resultD.one / two / few / many | From {a} to 1 design / From {a} to 2 designs / From {a} to {b} designs / From {a} to {b} designs | من {a} لتصميم واحد / من {a} لتصميمين / من {a} لـ{b} تصميمات / من {a} لـ{b} تصميم |
| da.sum.back | Go back | ارجع |

**5.9 Plurals** (four Arabic forms each, `.one/.two/.few/.many`; lists are joined with the site's «،», never «·»): `da.chg`, `da.sum.result`, `da.pr.shown`, `da.pr.join`, `da.pr.stay` above, and every `{what}` that is a `rd.n.*` or `rd.p.*` phrase; `da.sub.one/two/few/many` “1 category / 2 categories / {n} categories / {n} categories” «قسم واحد / قسمين / {n} أقسام / {n} قسم».

## 8. Parts and tokens (from `ds.md`)

The full ruling is `ds.md` in the task folder; the parts, short. **No new token** is added. Frame: 16 px page sides; full-screen `.na-panel` at 360 (covers the bottom bar); 1366: the panel at the inline-end, 620 px, or `.da-wide` for the design screen. Scale, type and pairs as the dashboard's.

- **N1 tri-state group header** (new variant): tick + a toggle (name, count tag «٨ من ١٣», chevron); a dash whenever some but not all are on, full tick only at count = total; tap on a dash ticks every row that can be turned on, else unticks the group; a group with an unsaved change shows an 8 px amber dot named by `da.g.dot`; the group stays as left.
- **Tick `.da-tick`** (shared by groups, rows, colours): 44 × 44 hit, 24 × 24 box, border `--ink-3`; ticked, mixed (dash) and greyed-off (dashed) differ by glyph, not colour; `role="checkbox"`, `aria-checked` true/false/mixed.
- **N2 product row `.da-row`:** the tick and the name are one 52 px target; under it a tags line, ⚠ reason lines and (ticked, with colours) the 44 px colours line. **Tags only where a row differs from what the categories give**: «اتضاف يدوي» (blue), «اتشال يدوي», «شغّال رغم التحذير» (amber), «مخفي بسبب إعداد العرض», «منتجه الأساسي»; a plain ticked row has none. Greyed row: `--bg` fill, dashed tick, never `disabled`, never `opacity`; its tags and reasons are in the row's accessible description.
- **N3 save bar:** the panel's own footer; the unsaved line `da.chg` with its dot; Management «احفظ» + «سيب التغييرات»; Catalogue «ابعت للموافقة» + today's `pm.sendHint` line; the waiting blue line `ap.waitingHere` with Save off.
- **N4 summary `.da-sum`:** `dl` rows with count tags; two-line compact form in a footer (S10), full rows in the sheet 6b.
- **N5 colour rows:** swatch + name + tick in the sheet; «كل الألوان» switch on top.
- **N6 `dialog.da-sheet`** (new): bottom sheet ≤ 999 px (grabber, radius 18, max 92vh; `.is-full` full height), centred 480 px from 1000; head / scrolling body / footer; native `<dialog>`; Esc and phone Back close only it. Used for S5, S6a, S6b, S10. Yes/no questions use today's centred `dialog.ask-form`.
- **N7 `.da-wide`:** from 1200 px, two columns (identity left, groups right).
- **Existing, reused:** waiting banner and tag, toast, switch, chips, segmented control, tile tags (at most three, in this order: waiting, status, «شكل واحد», «معدّلة يدوي»), approval card `dl`, tile menu, `.rd-bar`.
- **Rules both lots followed:** one scroller per screen; 69 products are always 8 folded groups, never a flat list; warnings are ⚠ + a sentence (red only for failure); Arabic digits via `POD.num`; plural nouns through the four forms; codes in LTR islands; no word broken; every target 44 px; the toast above the panel's footer; logical properties only.

**Colour pairs (measured; use these):**

| Pair (text on ground) | Ratio | Use in this feature |
|---|---|---|
| `--ink` #171a21 on white | 17.41 | names, counts, group titles |
| `--ink-2` #4a5160 on white / on `--bg` #f6f7f9 | 7.96 / 7.43 | helper lines, a greyed row's name |
| `--ink-3` #646b7a on white / `--bg` | 5.35 / 4.99 | chevrons, tick border (non-text needs 3), hints |
| `.na-tag` neutral #2b3140 on #eef1f6 | 11.48 | «من القسم», «اتشال يدوي», counts |
| `.na-tag.blue` #1f3a8a on #e7ecff | 8.79 | «اتضاف يدوي», the waiting tag |
| `.na-tag.amber` #6b4a00 on #fff1c2 | 7.15 | «شغّال رغم التحذير», «مخفي بسبب إعداد العرض», misfit counts |
| `.na-tag.red` #9b1c12 on #fde4e1 | 6.76 | not used here (nothing is an error) |
| `--tone-warn-ink` #6b4a00 on white / `--bg` / note #fff8e6 | 8.06 / 7.52 / 7.61 | ⚠ reason lines, the count line, `.na-note.warn` |
| `--tone-bad-ink` #9b1c12 on note #fde9e6 | 7.00 | `.na-note.bad` (save failed) |
| white on `--accent` #ca3d1a (and the reverse on white) | 5.01 | «احفظ», «ابعت للموافقة», focus ring (3 needed) |
| `.rd-danger` #b3261e on white | 6.54 | «امسح» in the bar |
| toast: white on `--ink` / action #ffd27a on `--ink` / white on `--bad` | 17.41 / 12.23 / 5.62 | `toast()`, `.toast-action` |

**Do not use** (measured): `#aeb5c2` tick border (2.06, `.rd-tick span`; `.up-tick` #c3c9d4 is 1.66): the new tick border is `--ink-3`.
The pale focus ring `#ffc6b8` (1.4, `rd-` files): use `2px solid var(--accent)`, offset 2. `--rd-live` #138a4a as text (4.41 on white, 3.89 on its tint).
`opacity` to grey a row (it drops text under 4.5): grey with a fill (`--bg`) and `--ink-2`. Borders of tints (1.2 to 1.5) are decoration; the word carries the meaning.

## 1. Screen by screen (existing parts first; "N#" = a new part ruled in §2)

**S1 design screen, 360.** `aside.na-panel.da-panel[role=dialog][aria-modal][aria-labelledby]` + `.na-scrim.na-panel-scrim` (built as `#hj-panel`,;
`body.na-panel-open` stops page scroll,. Head `.na-panel-head`: `h2` name (`dir=auto`), state `.na-tag` (`libPill`,: green «على الموقع» 6.94),
close `.na-x` 44×44. Body, in order, each a `.na-card` (14, padding 16, margin 0 inside the panel): **identity** (96 px picture as `.apv-pic img`,; code line `rd.code` + `<bdi class="rd-id" dir="ltr">`;
categories as `.na-tag` neutral + «غيّر الأقسام» `.link-btn` with `min-height:44px`, as `.pm-chg .link-btn` at phones,; **summary** `da.d.on` 15/700 and, under it, one `.na-note.warn` when it is on no product;
**tools**: `.na-find` (full row at phones,; input 44 high, 15 px: the dashboard's known <16 px field gap) and the switch «المعروضة بس» as `.rd-switch` (44×26, 44 hit,;
**8 groups** = N1 inside one `.na-list` (radius 14, rows separated by `border-top` 1 as `.na-row` with N2 rows; footer link «رجّعه لقائمة القسم» `.link-btn` 44 (opens `dialog.ask-form`, `da.d.backAsk`).
Footer `.na-actions` (see N3). History: `pushState` + the product page's leave question for Back with unsaved changes.
**S2 warning.** A question, so `dialog.ask-form` centred, not a sheet (§5 item 1): `h3` 18/700, the product name in `<b>`, reasons as lines with ⚠ (13 px `--tone-warn-ink`),
`.ask-form-btns` two 44 px buttons: «شغّله برضه» `.btn-primary`, «سيبه مقفول» `.btn` (focus starts on the safe one, as `ask()`. Licence line first. After yes: row ticked, tag amber, reasons stay under it.
**S3 exact-shape.** Same panel; notice `.na-note` (grey) with `da.d.lock`; one flat `.na-list` of N2 rows (no N1); footer line `da.d.lockHidden` in `--ink-2` 13.5; own-product tag «منتجه الأساسي» neutral.
**S4 licensed.** S1 + draft note `.na-note.warn` (the existing `dp.licensed.draft`) + licence card `.na-note` grey; N2 rows with up to two ⚠ lines; licence sentence first in S2.
**S5 colours.** `dialog.da-sheet` (N6) + N5 rows; the toggle «كل الألوان» is `.rd-switch`; the count `da.d.colours` is a 14 px line `role=status`; «استخدم الألوان المقترحة» a 44 px `.btn` under an `.na-note`.
**S6a categories.** `dialog.da-sheet`; the design's categories as `.na-row` rows (name, tag «الأساسي» neutral, a 44 px «شيل» `.btn`; not chips with ×: no such chip exists and a × inside a chip is under 44); «ضيف قسم» opens the 33 as a `.na-find` + list of 44 px rows with the count in `.na-tag`;
the live effect line is `.na-note` (grey) `role=status`. **S6b summary.** `dialog.da-sheet` with N4 (`.da-sum`) and «احفظ / ابعت للموافقة» + «ارجع»; for Catalogue `rd.askTeam` as `.pm-hint` look (13, `--ink-2`) above the button.
**S7 after saving.** `toast(msg, '', {label:'تراجع', run})`: 6 s with an action, 10 s at most; the toast root floats above the footer, §4); Catalogue: the waiting banner of §3 point 8 and the tile tag.
**S8 categories list/one.** List = `.na-find` + `.na-list` of `.na-qline`-like 52 px rows (button, name `b` 15, count `.na-tag`, chevron `›`:; the licensed row is a plain `.na-row` with the line, not a button.
One category = `.na-panel` as S1: three count lines as `.na-row` (`b` number 15/700 + label), the 8 groups as N1/N2 (the tick means "in the list"), each changed row adds a `.na-tag.blue` «هيظهر على ٢٢ تصميم».
**S9 a product's side.** `.na-panel`; counts line; the 34 categories as `.na-row` with `.rd-switch` (44) and «٥٠ من ٥٤» as `.na-tag`; the effect line `.na-note`; by-hand list as `.na-row` (picture 52, name, «⋯» `.btn` 44 as `.pm-dots`); «ضيف تصميم» = `.btn` opening a `da-sheet` search.
**S10 many at once.** `dialog.da-sheet.is-full` (360: full height). Head `h3` + `.na-x`; the three tabs as `.pm-seg`, 44 high at phones `:525`, `role=radiogroup`); body = `.na-find` + N1/N2 (a tick = "include in the action");
footer = the compact summary (N4, two lines at 360) + one `.btn-primary` full width + «ارجع». Switch «ضيفه عليهم كمان، مع التحذير» = `.rd-switch`, off by default. Zero-rows hidden. Bar entry: §3 point 6.
**S11 list.** New chips = more of `.na-chip` (+ `small` count) in `#lib-chips`, drawn only when > 0 like «جديد الأسبوع» and «مش على أي منتج»; the line under chips: §3 point 7; tile: one more `.rd-line2` line «على ٢٦ منتج»;
tile tags: `.rd-pills .na-tag` (wraps inside the tile,; the tile's «⋯» `.rd-menu` (`:145`, 44 high at phones) gets «المنتجات…» as its second item (after «أكبر»).
**S12 approvals card.** Today's card as is (`cardHtml`,: `.na-card.apv-card`; head (who, role, when); `.apv-sum` 16/700; **the "table" is a `dl.apv-dl`** (flex-wrap `dt:` / `dd`, 14.5,, not a table;
then `.apv-decide` (note field + «وافق» `.btn-primary` + «ارفض» `.btn`, 44; wraps to a full-width field and two buttons ≤ 999). Rows: التصميم / اتضاف / اتشال / النتيجة as `.apv-dl` items; warnings as `.na-note.warn` lines inside the body (like `.apv-pay`); a long list shows 6 names then `.link-btn` «+٢٤ كمان» (44).
**S13 customer.** Not the dashboard: the shop's `.cart-item` badge `cart.blocked` and `.btn` (shop buttons 44 ≤ 820,. I did not read the cart's CSS (out of scope here); reuse what `cart.blocked` already looks like and add only the reason line (13.5, `--ink-2`) and two `.btn`.
**S14 1366.** `.na-panel.da-wide` (N7) with two columns; groups open together in two columns inside the right one; the colours open as the centred `da-sheet` 480, **not a popover** (§5 item 8); sticky bar = the panel's own `.na-actions`.

## 9. For the build

(Numbers as in the spec; the points for the other screens are in file 2.)
2. `.na-panel-body` is a grid: add `grid-auto-rows: max-content`, or a short panel overlaps the next card.
3. `--rd-live` (the switch's track) is defined only inside the library tab; define it for the panels too.
5. The toast shows above the panel's footer; the phone's Back with unsaved changes asks first; panels close with ✕.
6. Group tick: dash rule and tap rule (common rules). Screen readers: every row's description must carry its tag and reason lines (today only greyed rows have `aria-describedby`); the amber dot is `role="img"` named by `da.g.dot` («اتغيّر في المجموعة دي: تغيير واحد»), also in the S10 sheet, whose footer carries the legend; each colour dot on the design page gets its colour name; the `<input role=switch>` inside a switch label needs a name check.
10. `.link-btn` (accent) on `--bg` and on tinted notes measures 4.51 to 4.73 : 1; the blue tag means «اتضاف يدوي» on `da-` and «هيظهر على ٢٢ تصميم» on `db-`: the design-system specialist rules (recommend a plain line for the second).
11. `changedSince` for the new routes (rule 18), body limits above 1 KB (rule 20), the `exactShape` mark (open point 3).
12. **Where the lots differ, which is right:** row ticks share the group tick's column (`da-` right, `db-` redraws); sheets have a grabber and ✕ at 16 px (`da-` right); the summary heading is the sheet's bold h2 (`da-` right); card D's mouse pad carries both lines (shape and licence); the licence line is strongest (`.na-note.bad`); sample dates on S12 cards must not be later than 6 Dec 2026.
13. **Answer 53 A, in words (not drawn):** a text-only design the switch hides, with one product ticked by hand: that row is ticked with `da.tag.added`; the products the switch would remove show `da.tag.hidden` and are off; one tap on such a row ticks it and turns the tag into «اتضاف يدوي».

**What was not checked:** the zip review screen walked live; the cart and checkout code (only their words); whether the editor lets a customer change product with a ready design loaded; the live shop's data.

## 10. Open points for the builder, and what is decided

**Open (our recommendation first):**
1. **Question 54, waiting.** The 52 products that take only their own designs (laser, CNC, UV, books, blanks…) are offered to no ordinary and no licensed design (rules 7 and 11, S4). *Build as written: our recommendation to him is yes.* If he says no, only those lines change.
2. **The editor's picker** is wired by the «editor» chat (`handoff-editor.md`). Until it is, a design started from the editor's picker is not checked on the server (the lock on ordering has that hole; told to Management). *Recommend: build the server check in file 2 first, so the editor can wire to it.*
3. **The two pickers «ضيف قسم» (S6a) and «ضيف تصميم» (file 2, S9) are not drawn.** *Recommend:* a searchable list of the same rows as the rest of the screen, in the same sheet; ask on the issue if a state is unclear.
4. **Exact-shape designs need a mark in the data** (the 223 starter designs and the laser/vector uploads). *Recommend: yes, as written (rule 9).*

**Decided, for information (not asked again):** the later ruling wins where two differ.
1. Designs uploaded as a zip and designs published from the editor keep their own list and do not follow the category until someone presses «خليه يتبع القسم».
2. The first category of a design is its main one.
3. Unticking a product on one design beats every category.
4. «رجّعه لقائمة القسم» clears the products but not the colours.
5. A design on no product leaves the shop, and the list shows it.
6. «برّه قائمة الترخيص» means outside the collection's 12 products.
7. One save is one request and one card in «الموافقات», all or nothing; Management's own changes go live at once, with «تراجع».
8. The shop's check at checkout (answer 51 A) starts working for carts and saved designs as soon as this is live; a blocked item in the cart behaves as today's unavailable item already does (keeps its tick, out of the total, the order button sends nothing and shows why), with the new reason line and «غيّر المنتج»; a design added from the editor's picker is checked only once the «editor» chat adds the mark.
9. «معدّلة يدوي ٥٧» and «مش على أي منتج ٥٧» are two different sets of 57; the second is text-only designs hidden by his own switch (0 when it is off).
10. Not drawn: English, 1366 except the design screen, dark mode, the two pickers («ضيف قسم», «ضيف تصميم»), the Catalogue footer of the many-at-once sheet.

Rulings 1 to 7 are in `rulings.md`; where they differ from the first spec, the later one is already in this file (waiting request as today's waiting edits; group dash rule; the save press opens the summary sheet; the last colour can't be unticked; a blocked cart item keeps today's behaviour).

## 11. One acceptance check per screen

1. **S1:** open `sq-not-lazy` as Management: 8 groups, one open; «معروض على ٢٦ منتج من ٦٩»; group ticks show a dash where some are on; tick two products and untick one: «● ٣ تغييرات» and the summary «معروض على ٢٧ منتج من ٦٩»; Catalogue sees «ابعت للموافقة».
2. **S2:** tap a greyed row: a centred question with every reason; «شغّله برضه» ticks it with «شغّال رغم التحذير» and the count goes up; «سيبه مقفول» changes nothing; the group tick never turns a greyed row on.
3. **S3:** `cnc2-panel-alhamdulillah` shows a flat list of 3 (1 own, 2 offered), «٦ منتجات CNC تانية شكلها مختلف: مش معروضة», no «رجّعه لقائمة القسم»; a product of another making way can't be added (server refuses `designLocked`).
4. **S4:** `lic-sm-invitation` shows `rd.st.none` while the collection is a draft, the licence card, «كروت دعوة» tagged «منتجه الأساسي», and a product outside the 12 carries «برّه قائمة الترخيص» (a second ⚠ line where the shape also fails).
5. **S5:** `ce-18-kebert` on «هودي» shows all 6 colours on, the hint, «مقترح: أسود، كحلي، نبيتي، زيتي» and «استخدم الألوان المقترحة»; pressing it leaves 4 on and the line «٤ من ٦»; the last colour can't be unticked.
6. **S6:** adding «تحفيز» shows «بالقسم ده هيبقى على ٣٢ منتج بدل ٢٦»; the last category can't be removed; the summary sheet opens at every save press, with اتضاف, اتشال, الألوان, الأقسام, تحذيرات and «من ٢٦ لـ٢٨ منتج» for the full example.
7. **S7:** Management sees «اتحفظ ✓» with «تراجع» above the footer; Catalogue sees the amber note, the blue footer line, Save off, the blue tag on the tile; the same request pressed twice says «الطلب ده مستني فعلًا».
8. **S14:** at 1366 the design opens as a wide panel, groups in two columns, the colours line under the name, sheets centred.
