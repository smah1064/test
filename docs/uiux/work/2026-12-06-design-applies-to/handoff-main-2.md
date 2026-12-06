# Build file 2 of 2 for the main chat: the subject, the product's side, many at once, the list, «الموافقات», the shop and the server (#350)

**For:** the main chat (account 1). **Its pair:** `handoff-main-1.md` (the design's own screen, the rules of a product list, the parts and tokens). `handoff-editor.md` is the «editor» chat's small part.
**Branch:** `uiux/design-work`. **Folder:** `docs/uiux/work/2026-12-06-design-applies-to/` (the long version is `ux-spec.md`; the rulings are `rulings.md`; Management's answers `owner-answers.md` and `source-issue-350.md`; the part rulings `ds.md`).
**Pictures:** under `img/` in that folder, named below by their full path. Only the pictures this file names are current.
**Written:** 6 Dec 2026, UX designer, UI/UX account. Nothing here edits `src/` or `public/`.

## 1. What this is

The other ways of choosing which products a ready design applies to, and everything that must obey the list: **a subject's screen** (S8: edit one subject's list, e.g. all football designs), **a product's side** (S9, and S9b for single designs), **many designs at once** (S10), the **list's new filters and tags** (S11), the **«الموافقات» cards** (S12), and **the shop and the server** (S13: every place in the shop that must respect the list, the server's refusals, the checkout re-check of answer 51). Rules 1 to 20 are the design's own and are built with file 1; they are repeated here because these screens use them. The parts (N1 to N7) and tokens are in file 1 §8: this file uses the same group header, row, summary and sheet. Phones first.

**Day one changes nothing for customers:** every design keeps exactly the products it has today (the categories' lists start as today's code table, the 57 designs that add or remove products by hand keep them, own lists stay own). Nothing changes in the shop until someone edits a design's products, a subject's list, or a product's side.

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

**J2 Per category.** 1 List, with a category chosen in the filter, shows `da.e.subjectLine`; or the row «شوف منتجات كل قسم» under the chips. 2 Screen 8: 34 categories with counts → one category. 3 Tick or untick products (same groups as screen 1; each shows how many designs it would change). 4 Summary sheet: "changes 22 designs, 2 stay (why), 40 have their own list". 5 Save as in J1.

**J3 Per product.** 1 «المنتجات» → a product's «⋯» → «تصميماته الجاهزة» (or the list with a product filter: `da.e.productLine`). 2 Screen 9: its categories (only those with a list) with "n of m", a switch each and a row that opens S9b (that subject's designs on this product, one tick each); «ضيف تصميم»; designs with a list of their own. 3 Switching a category on shows how many designs join and how many stay off (don't fit). 4 «احفظ» opens the summary sheet (6b), then save as in J1. Products that take only their own designs show one line and nothing else.

**J4 Many at once.** 1 Tick tiles (or «علّم على الكل») → the bottom bar → «المنتجات…». 2 Screen 10 sheet: «ضيف» / «شيل» / «الأقسام»; pick products. 3 The summary updates as you pick. 4 «ضيف على ٧ تصميمات» / «ابعت للموافقة»; the list shows the result and the ticks stay for another action.

**Biggest case.** 731 designs selected → one request of about 731 ids, one card with counts and a list opened on demand (first 30, then «كمان»). 69 products on a phone: eight folded groups, never one flat list; a group of 18 (للأعمال) scrolls inside the page, not inside the group; colours open only inside a ticked product. A category of 67 designs: the effect sheet shows counts first, design names only on tap.

### S8 Categories: list and one category — sample «رمضان» (64 designs)
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/db-s8-ar-360-a-1.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s8-ar-360-a-2.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s8-ar-360-b-1.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s8-ar-360-b-2.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s8-ar-360-b-3.png`
**List:** title `da.sj.title`, one line `da.sj.intro`, search (placeholder `da.sj.search` «دوّر على قسم»), 34 rows (name, «٦٤ تصميم»), no groups. The licensed category shows «التصميمات المرخّصة قايمتها لوحدها.» and no list. **One category:** header with name and counts; a **summary line** `da.sj.on` («معروض على ٢٧ منتج من ٦٩», its own key, not the design's); **three count lines** (`da.sj.follow`, `da.sj.changed`, `da.sj.own` with `rd.n.*`): «١٣ تصميم بتتبع القايمة دي», «١١ تصميم ليها تعديلاتها لوحدها», «٤٠ تصميم قايمتها لوحدها (مش هتتأثر)» (13 + 11 + 40 = 64 **[real]**); the same eight product groups (27 products ticked of the 69, all 27 takers **[real]**); each row shows after a change how many designs it moves (`da.sj.moves`, «هيظهر على ٢٢ تصميم»); the panel footer; **a live preview card** of the same parts as 6b inside the page (title `da.sum.title`, اتضاف, ⚠ rows, `da.sum.result`); the footer's «احفظ» opens the sheet 6b (rule 17b). Sample change: add «نتيجة مكتب (ستاند)»: «بتتغيّر ٢٢ تصميم، وتصميمين مش هيتغيّروا: «مش هتبان على ألوانه» (`up.why.inkClash`)» (the 2 are `fa-ram-neon-nights`, `fa-ram-shahr-el-kheir`; 12 of 13 followers and 10 of 11 with own changes change **[real]**). The list becomes 28 products **[sum]**; the summary line then reads «معروض على ٢٨ منتج من ٦٩». «شوف التصميمات اللي هتتأثر» opens the first 30 names. States in words: **a removal** counts the designs that have it from the category, and designs that added it by hand keep it; **empty category list** `da.sj.empty` «القسم ده مفيهوش منتجات: تصميماته مش هتظهر على أي منتج.» with confirm; **Catalogue** as S7; **error / stale / offline** as S1.

### S9 A product's side — sample «مج سيراميك» (`mug`)
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/db-s9-ar-360-1.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s9-ar-360-2.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s9-ar-360-3.png`
Entry from «المنتجات». Header: ✕, product name, `da.pr.title`. **Counts line** `da.pr.shown`, live: **«٣٩٧ تصميم جاهز معروض»** saved = 396 designs in the 33 subjects that have a list + 1 licensed design **[real]**.
**Categories section** `da.pr.sub`: **33 rows, not 34.** Only a subject that has a list gets a switch; the licensed subject has none (all its designs keep their own list), so it is **not** in the switch list; its mug design (`lic-sm-mug`) sits under «تصميمات قايمتها لوحدها». A row = name, a count `da.pr.count` of its designs on the mug (جمل مضحكة ٥٠ من ٥٤, رمضان ٢٢ من ٦٤ because 40 have their own lists, كورة ١٨ من ٢٠ **[real]**), the **switch** (on = the subject's list includes the mug) and the row's own open area (accessible name `da.pr.openSub`, left-pointing arrow in Arabic), which opens **S9b**. Two 44 px targets per row.
**Numbers** **[real, sum]**: the section's tag `da.pr.count` counts only subjects that have a list: saved **«٣٢ من ٣٣»** («أطفال» is the one that is off). After «أطفال» is switched on (preview, nothing saved): tag **«٣٣ من ٣٣»**; the «أطفال» row **«١٥ من ٢٩»** (29 designs: 13 keep their own list, 16 follow, 15 of those fit); counts line **«٤١٢ تصميم جاهز معروض»** (397 + 15); two lines: `da.pr.join` **«هينضم ١٥ تصميم.»** and `da.pr.stay` **«تصميم واحد مش مناسب وهيفضل مقفول: ضيفه من التصميم نفسه.»**; footer «● تغيير واحد». «احفظ» opens 6b (اتضاف: القسم أطفال على المنتج). **By hand section** `da.pr.byHand`: «تصميمات قايمتها لوحدها (٥)»: 4 of «تحفيز» (`wb-superheroes-mental-health-pink`, `-lilac`, `wb-phone-restart-script`, `wb-phone-restart-hills`) and 1 licensed **[real]**, each opens S1/S3/S4; «ضيف تصميم»: a search that ticks designs (greyed ones show their reasons as in S2; locked designs are not offered). The panel footer; the save button opens 6b. States in words: **a product that takes only its own designs** (e.g. «لوحة كاليجرافي طولية خشب»): one line `da.pr.noGeneral`, no list; **manager-made product** `da.pr.follows`; **empty** (product on no subject): `da.pr.empty`; **many designs** (the T-shirt: 475) the by-hand list shows 30 then `rd.more`.

### S9b One subject's designs on this product — sample «كورة» on «مج سيراميك» (answer 2: single designs)
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/db-s9b-ar-360-1.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s9b-ar-360-2.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s9b-ar-360-sheet.png`
Opens from a subject's row on S9 (in the same panel; ✕ goes back to S9 and **keeps** what was changed: S9's footer counts it; one request in all). **Header:** ✕, title `da.pr.subTitle` «تصميمات كورة على مج سيراميك». **Count line:** `da.pr.count` «١٨ من ٢٠» with `da.pr.of` «تصميم من القسم ده على المنتج ده». **Rows** (the S1 row part: tick, name, code `rd.code` on its own line, tag, ⚠ line; 20 designs of «كورة», in the library's order **[real]**): ticked (18): الكورة حياتي (`kora-hayaty`), الكابتن (`captain`), جووون (`goooal`), ملك الملعب ١٠ (`number-10`), اتولدت عشان ألعب (`born-to-play`), طقم فريق باسم ورقم (`hb-kit-name-number`), طقم فريق إنجليزي (`hb-kit-en`), شارة الكابتن (`hb-captain-armband`), حارس المرمى محدش هيعدي (`hb-goalkeeper`), حارس رقم ١ (`hb-gk-safe-hands`), الكورة حياتي مقوسة (`hb-kora-hayaty-arch`), يوم الماتش (`hb-match-day`), النهارده ماتش متكلمنيش (`hb-match-today`), دوري خماسي (`hb-khomasy`), مشجع درجة أولى (`hb-first-class-fan`), شعار الفريق بالسنة (`hb-team-crest`), أكل نوم كورة (`hb-eat-sleep-football`), الهداف ٩ (`hb-striker-9`). **Greyed (2, colour):** الكورة حياتي نيون (`hb-kora-hayaty-neon`) and الحكم ظالمني (`hb-referee`), each «⚠ مش هتبان على ألوانه» (`up.why.inkClash`); tapping one asks the S2 question. **Picture's moment:** «الكابتن» unticked: tag «اتشال يدوي», count «١٧ من ٢٠», footer «● تغيير واحد» + «احفظ» / «سيب التغييرات»; «احفظ» opens 6b with اتشال (١): الكابتن, and `da.sum.resultD` «من ١٨ لـ١٧ تصميم». Unticking is the design's own «اتشال يدوي» (rule 4); ticking an off design is its own «اتضاف يدوي». **Footer:** the panel's own. States in words: **subject off for this product** (e.g. «أطفال» before it is switched on): all rows off and the line `da.pr.subOff`; **a subject of 64 designs** shows 30 then `rd.more`; **a design with its own list** appears with `da.tag.own`; **waiting request, error, offline, stale** as S1.

### S10 Many at once — 12 ticked designs
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/db-s10-ar-360-a.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s10-ar-360-a-fold.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s10-ar-360-b-1.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s10-ar-360-b-2.png`
Sample selection **[real]**: 4 «كورة» (`kora-hayaty`, `captain`, `goooal`, `number-10`), 4 «أصحاب» (`ev-el-shella`, `ev-sa7by-akhoya`, `ev-bff-best`, `ev-bff-friends`), 3 «جمل مضحكة» (`mesh-fady`, `coffee-first`, `sleep-best`), 1 exact-shape (`cnc2-panel-alhamdulillah`). The bar's new button «المنتجات…» opens the sheet `da-sheet` (full height on 360). **Top:** `da.b.title` «منتجات ١٢ تصميم», then a **segmented control** (a radio group, not tabs with panels) «ضيف» / «شيل» / «الأقسام». **Body:** the product groups (the S1 component; here a tick means "include in this action"), search. **Footer: a compact two-line summary** (live) above the button; line 1 «هيتغيّر ٧ تصميمات» (`da.b.s1`), line 2 «٤ تصميمات عندهم أصلًا، تصميم واحد اتخطّى (شكل واحد)» (`da.b.k.already`, `da.b.k.skipped`, joined with the site's «،» separator, never «·»; the 4 «كورة»; 4 + 7 + 1 = 12 **[sum]**); a zero is left out. Every count uses the four forms (`rd.n.*`). The **full rows** (`da.b.changes`, `da.b.already`, `da.b.skipped`, `da.b.misfit`) are in the summary sheet 6b. **Button** `da.b.go.add` «ضيف على ٧ تصميمات» / «ابعت للموافقة»: it **opens 6b** (rule 17b); the two footer lines are only a preview. The amber dot on a group head in this sheet has the spoken name `da.g.dot` and the sheet's footer carries its legend line («● تغيير واحد»). A second sample in words: adding «ماوس باد كبير» shows «١١ تصميم مش مناسب» on line 2 (`da.b.k.misfit`, words only, not drawn) (and the full row «مش مناسب (هيفضل مقفول): ١١» in 6b) and a switch `da.b.force` «ضيفه عليهم كمان، مع التحذير» (off by default; on = the 11 are added with the shape warning recorded in the card). The «الأقسام» option adds or removes a category for all; removing a category's effect is counted the same way. States in words: **nothing picked** button disabled with `da.b.pickFirst`; **all skipped** «كل التصميمات دي مرسومة لشكل واحد: مفيش حاجة هتتغير.»; **731 selected** works, the summary counts only; **a request over the limit** is split nowhere: refused with `da.x.tooMany` (2000); **error / offline / stale** as S1; **result**: the list shows a toast «اتضاف على ٧ تصميمات ✓» (Management) or «اتبعت للموافقة ✓» (Catalogue) and the ticks stay.

### S11 The list with the new filters and tags
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/db-s11-ar-360.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s11-ar-360-b.png`
Tiles: `sq-not-lazy` (waiting + status), `ramadan-fanous` (status + «معدّلة يدوي»), `cnc2-panel-alhamdulillah` (status + «شكل واحد»).
New state chips after the existing ones (they scroll sideways as today): «معدّلة يدوي ٥٧» (`da.f.adjusted`; the 57 designs with hand differences **[real]**: a **different** 57 from the one on no product, overlap 0 **[real]**; the sheet says so), «مش على أي منتج ٥٧» (existing `rd.f.none`; see the note below the chips), «تعديلها مستني ١» (`da.f.waiting`; shown only when > 0), «برّه الترخيص ٠» (`da.f.licence`; shown only when > 0). Tiles gain one line `da.t.on` «على ٢٦ منتج» (or «على منتج واحد»; its count is `rd.p.*`, so four forms) and **at most three tags**, in this order: waiting (`rd.tagWaitTeam` for Catalogue / `rd.tagWaitMine` for Management), status, «شكل واحد» (exact-shape), «معدّلة يدوي» (`da.t.adjusted`, only on a design whose **saved state has differences of its own**: sample `ramadan-fanous` «فانوس رمضان كريم», which has «سجادة صلاة باسمك» added by hand **[real]**; `sq-not-lazy` has none, so its tile carries only waiting + status); the last is also a filter chip and shows in the bigger picture. The picture shows three tiles: `sq-not-lazy` (waiting + status), `ramadan-fanous` (status + «معدّلة يدوي»), an exact-shape design (status + «شكل واحد»). The tile's «⋯» menu gets «المنتجات…» as its second item.
**The bulk bar at 360:** row 1 «المتعلّم عليه: ١٢ تصميم» + «شيل العلامات»; row 2 holds **three buttons at most**, in this order: «المنتجات…» (a plain button; hidden in the deleted view and without library edit rights), then pause / show, then «امسح» (red) last. When four would show (a mixed selection), pause and show fold into one 44 px «⋯» button (accessible name «المزيد», `da.b.more`; the menu's own name is `da.b.moreMenu`) that opens the existing menu above the bar; pause and show keep today's words, with the short form «اظهرهم (٢)» (`rd.pick.showShort`). At 1000 px and up all show, no fold. A chosen category shows the line `da.e.subjectLine` («رمضان: ٦٤ تصميم. عدّل منتجاته»); a chosen product shows `da.e.productLine` («مج سيراميك: ٣٩٧ تصميم. عدّل تصميماته»). The product filter's right edge is cut at 360 today (study): the new row must not repeat that. **The chip «مش على أي منتج» (answer 53 A):** it counts designs whose list shows **no product in the shop** after the text-only switch and after hand ticks. Today's **57** are text-only designs hidden by Management's own text-only switch, which is **on** in a fresh copy **[real]**; with the switch off, **no design is on no product (0)**. Under 53 A a hand tick wins, so ticking one product on such a design takes it out of the chip. States in words: **empty filter** `rd.none` + `rd.clear`; **waiting chip** counts designs with a waiting request (Catalogue: its own; Management: all).

### S12 «الموافقات» cards (Management's view; Catalogue sees its own, with «اسحب الطلب» here and nowhere else)
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/db-s12-ar-360-1.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s12-ar-360-2.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s12-ar-360-3.png`
Cards A, B, C; card D (third picture): warnings, colours row, `apv.changedSince`.
Same card as today (head, summary, the labelled rows as today's `dl`, note field, «وافق» / «ارفض»). **The head shows the role name only** («المنتجات والتصميمات»), no person; the note field's placeholder is today's `apv.notePh` with the role. **The summary carries the design's name** (the subject's name for kind C). **Kind A one design:** summary `da.ap.one` «منتجات تصميم جاهز: مش كسلان…»; rows **التصميم** «مش كسلان…»; **اتضاف (٢)** كارت تهنئة، كروت بوستال وكروت شكر; **اتشال (١)** مج سحري; **النتيجة** «من ٢٦ لـ٢٧ منتج». **Kind B many:** summary `da.ap.many` «منتجات ١٢ تصميم»; **التصميمات** «١٢ تصميم» (any list of names shows **6 then «+n كمان»**, `rd.more`); **اتضاف** لوحة كانفاس (طولية); **النتيجة** «هيتغيّر ٧، عندهم أصلًا ٤، اتخطّى ١». **Kind C category:** summary `da.ap.subject` «منتجات قسم: رمضان»; **القسم** رمضان; **اتضاف** نتيجة مكتب (ستاند); **النتيجة** «بتتغيّر ٢٢ تصميم، وتصميمين مش هيتغيّروا». **Warnings row** (when any): «⚠ شغّال رغم التحذير: بانر فليكس بحلقات (الشكل)»; «⚠ برّه قائمة الترخيص: ماوس باد كبير» with the licence line first and strongest (today's `.na-note.bad` look); a row that fails the shape too carries **both** lines (the mouse pad: «⚠ شكلها مش مناسب للمنتج ده» and the licence line). Colours row: «ألوان: تيشيرت كلاسيك ٤ من ٧». Any other list of names does the same (6, then «+n كمان»). States in words: **changedSince** the existing mark (to be built for these routes, rule 18); **already decided** `approvalDecidedBy`; **withdrawn** `approvalWithdrawn`; **failed on approval** the existing failed state with its reason.

### S13 Customer side (360, Arabic) — sample `sq-not-lazy` after «مج سحري» is switched off
Pictures: `docs/uiux/work/2026-12-06-design-applies-to/img/db-s13-ar-360-a-1.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s13-ar-360-a-2.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s13-ar-360-b-1.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s13-ar-360-b-2.png`, `docs/uiux/work/2026-12-06-design-applies-to/img/db-s13-ar-360-b-3.png`
Cart picture: two real items, «مج سحري» (blocked) and «تيشيرت كلاسيك»: ٤٥٠ + shipping ٧٥ = ٥٢٥ (the T-shirt's only), «مختار ٢ من ٢». The checkout picture hides the local copy's payment block (not part of this feature).
**13a design page:** product switcher shows only allowed products; colour dots only allowed colours (4 on the T-shirt after S5), no greyed dots. **13b old link** to «مج سحري»: the line `da.c.notOn` above the switcher and the first allowed product selected. **13c cart** (rule 25, read from today's `cart.html`). Sample cart of **two** items: the customer's earlier order of this design on **«مج سحري»** (blocked) and an ordinary **«تيشيرت كلاسيك»**. The blocked item: picture, name and price as today; badge `cart.blocked`; a red box `.cart-unavail` with `da.c.cartReason` and today's hint `cart.blockedHint` («شيله أو احفظه لبعدين عشان تطلب الباقي.»; `cart.blockedHintOnly` if it were the only item); **tick kept** as today, out of the sums; no proof slot; actions row: **«غيّر المنتج»** (`da.c.changeProduct`, first), **«احفظه لبعدين»** (`cart.saveLater`), **«حذف»** (`cart.remove`, red); today's «شارك» and «⋯» **stay** on the real page (the picture leaves the two small buttons out; nothing is removed from the cart except «تعديل التصميم» on this item). **Numbers (as the real page shows them):** the line above the items `cartSel.chosen` **«مختار ٢ من ٢»** (the blocked item stays ticked); subtotal, delivery and total are **those of the T-shirt alone** (the mug's price is in none of them; read from the real page); the place button shows `pay.placeAmount` with that total; above it `checkout.blockedOne` «فيه منتج مش متاح للطلب دلوقتي. شيله أو احفظه لبعدين.» + `checkout.blockedGo` «وريني»; pressing the button sends nothing: the page goes to the mug and says why (red toast). Only item in the cart: total 0, no delivery. **13d colour:** the same, reason `da.c.colourReason`, button «غيّر اللون» (`da.c.changeColour`) instead of «غيّر المنتج». **13e saved designs:** the card shows the same badge (`saved.unavailable` stays for a product the shop stopped selling) and `da.c.savedReason`. **13f at the moment of paying:** if the item became not allowed after checkout opened, the server answers `designNotOnProduct` or `designNotOnColour` (409); today the cart asks for fresh prices only for answers that end in «Unavailable», so the build adds these two. Then: nothing is ordered and nothing is charged; the cart draws again with the item blocked as in 13c; the page scrolls to it; a red toast shows the server's own words; the line above the button reads `checkout.blockedOne`. States in words: **no product left** `dp.noProducts` (existing); **a paid order** shows nothing new; **English** the same lines; **offline** the existing offline page.

**The summary sheet 6b** (opened by every save press) is drawn in file 1: `docs/uiux/work/2026-12-06-design-applies-to/img/da-s6-ar-360-b.png` (Catalogue) and `docs/uiux/work/2026-12-06-design-applies-to/img/da-s6-ar-360-c.png` (Management, every section).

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

The server enforces rules 21 and 22 for every role, including Management. Customers and anonymous visitors only read lists that are allowed; they never change one.

## 7. The words

Prefix `da.` is new (checked: no key starts with `da.` today). New server words are in `src/i18n.js` with the other server answers. Reused keys are named. English quotes “…”, Arabic «…».

**5.1 Reused as they are:** `rd.n.*`, `rd.p.*`, `rd.more` («+{n} كمان»), `rd.category` («القسم»), `rd.allCats`, `rd.product`, `rd.close`, `rd.loading`, `rd.saving`, `rd.picCant`, `rd.none`, `rd.clear`, `rd.f.none`, `rd.st.live/paused/none`, `rd.code`, `rd.pickAll`, `rd.picked`, `rd.pick.showShort`, `apv.notePh`, `rd.unpick`, `rd.undo`, `rd.undone`, `rd.askTeam`, `rd.teamLine`, `rd.tagWaitMine`, `rd.tagWaitTeam`, `rd.waitTeam.*`, `rd.waitMine.*`, `rd.myRequests`, `ap.waitingHere`, `rd.settingName`, `apv.withdraw`, `apv.changedSince`, `apv.approve`, `apv.reject`, `up.why.inkClash`, `pm.proc.*`, `dp.licensed.draft`, `dp.noProducts`, `cart.blocked`, `cart.remove`, `checkout.blocked*`, `checkout.blockedGo`, server `tooManyMine`, `approvalDecidedBy`, `approvalWithdrawn`, `noPermission`, `notFound`.

**5.5 Category screen, product side (S8, S9)**
| key | English | Arabic |
|---|---|---|
| da.sj.title | Products of each category | منتجات كل قسم |
| da.sj.intro | Pick a category to edit its products. Designs that follow it change with it. | اختار القسم اللي عايز تعدّل منتجاته. التصميمات اللي بتتبعه بتتغيّر معاه. |
| da.sj.search | Find a category | دوّر على قسم |
| da.sj.on | On {what} out of {total} | معروض على {what} من {total} |
| da.sj.follow | {what} follow this list | {what} بتتبع القايمة دي |
| da.sj.changed | {what} with changes of their own | {what} ليها تعديلاتها لوحدها |
| da.sj.own | {what} with a list of their own (not affected) | {what} قايمتها لوحدها (مش هتتأثر) |
| da.sj.moves | Shows on {what} | هيظهر على {what} |
| da.sj.effect | Changes {a}; {b} stay as they are: {why} ({a}, {b} are `rd.n.*` phrases) | بتتغيّر {a}، و{b} مش هيتغيّروا: {why} |
| da.sj.see | See the designs it affects | شوف التصميمات اللي هتتأثر |
| da.sj.empty | This category has no products: its designs won't show on any product. | القسم ده مفيهوش منتجات: تصميماته مش هتظهر على أي منتج. |
| da.sj.licensed | Licensed designs keep their own lists. | التصميمات المرخّصة قايمتها لوحدها. |
| da.pr.title | Ready designs on this product | التصميمات الجاهزة على المنتج ده |
| da.pr.sub | Categories shown on {product} (only those that have a list) | الأقسام اللي بتظهر على {product} (اللي ليها قايمة بس) |
| da.pr.openSub | Designs of {name} on this product (the row's accessible name) | تصميمات {name} على المنتج ده |
| da.pr.subTitle | Designs of {name} on {product} | تصميمات {name} على {product} |
| da.pr.of | designs of this category are on this product | تصميم من القسم ده على المنتج ده |
| da.pr.subOff | This category is off for this product: its designs aren't shown here. Switch it on first, or tick a design to add it by hand. | القسم ده مقفول على المنتج ده: تصميماته مش معروضة. شغّله الأول، أو علّم على تصميم تضيفه يدوي. |
| da.pr.shown.one / two / few / many | 1 ready design shown / 2 ready designs shown / {n} ready designs shown / {n} ready designs shown | تصميم جاهز واحد معروض / تصميمين جاهزين معروضين / {n} تصميمات جاهزة معروضة / {n} تصميم جاهز معروض |
| da.pr.count | {a} of {b} (also the section's tag) | {a} من {b} |
| da.pr.join.one / two / few / many | 1 design joins. / 2 designs join. / {n} designs join. / {n} designs join. | هينضم تصميم واحد. / هينضم تصميمين. / هينضم {n} تصميمات. / هينضم {n} تصميم. |
| da.pr.stay.one / two / few / many | 1 design doesn't fit and stays off: add it from the design. / 2 designs don't fit and stay off: add them one by one from the design. / {n} designs don't fit and stay off: add them one by one from the design. / (same as few) | تصميم واحد مش مناسب وهيفضل مقفول: ضيفه من التصميم نفسه. / تصميمين مش مناسبين وهيفضلوا مقفولين: ضيفهم واحد واحد من التصميم نفسه. / {n} تصميمات مش مناسبة وهتفضل مقفولة: ضيفهم واحد واحد من التصميم نفسه. / {n} تصميم مش مناسبين وهيفضلوا مقفولين: ضيفهم واحد واحد من التصميم نفسه. |
| da.pr.byHand | Designs with a list of their own ({n}) | تصميمات قايمتها لوحدها ({n}) |
| da.pr.add | Add a design | ضيف تصميم |
| da.pr.noGeneral | {product} takes only its own designs. | {product} بياخد تصميماته هو بس. |
| da.pr.follows | Made from {base}: it shows the same designs. | متعمل من {base}: بيعرض نفس تصميماته. |
| da.pr.empty | No category shows on this product yet. | مفيش قسم بيظهر على المنتج ده لسه. |
| da.pr.entry | Ready designs | تصميماته الجاهزة |

**5.6 Many at once, filters, entries (S10, S11)**
| key | English | Arabic |
|---|---|---|
| da.b.bar | Products… | المنتجات… |
| da.b.title | Products for {what} | منتجات {what} |
| da.b.add / da.b.remove / da.b.cats | Add / Remove / Categories | ضيف / شيل / الأقسام |
| da.b.changes | Will change: {what} | هيتغيّر: {what} |
| da.b.already | Already have it: {what} | عندهم أصلًا: {what} |
| da.b.skipped | Skipped, drawn for one shape: {what} | اتخطّى، مرسوم لشكل واحد: {what} |
| da.b.misfit | Don't fit, stay off: {what} | مش مناسب وهيفضل مقفول: {what} |
| da.b.force | Add to those too, with the warning | ضيفه عليهم كمان، مع التحذير |
| da.b.s1 | {what} will change | هيتغيّر {what} |
| da.b.k.already | {what} already have it | {what} عندهم أصلًا |
| da.b.k.skipped | {what} skipped (one shape) | {what} اتخطّى (شكل واحد) |
| da.b.k.misfit | {what} don't fit | {what} مش مناسب |
| da.b.more | More (the «⋯» button's accessible name) | المزيد |
| da.b.moreMenu | More actions (the menu's name) | إجراءات تانية |
| da.b.go.add | Add to {what} | ضيف على {what} |
| da.b.go.remove | Remove from {what} | شيل من {what} |
| da.b.pickFirst | Pick a product first | اختار منتج الأول |
| da.b.nothing | Nothing will change: these designs are all drawn for one shape. | مفيش حاجة هتتغيّر: التصميمات دي كلها مرسومة لشكل واحد. |
| da.b.done | Done for {what} ✓ | اتعمل على {what} ✓ |
| da.f.adjusted | Changed by hand | معدّلة يدوي |
| da.f.waiting | Change waiting | تعديلها مستني |
| da.f.licence | Outside the licence list | برّه الترخيص |
| da.t.on | On {what} (tile line; {what} is `rd.p.*`) | على {what} |
| da.t.lock | One shape | شكل واحد |
| da.t.adjusted | Changed by hand | معدّلة يدوي |
| da.e.subjectLine | {cat}: {what}. Edit its products | {cat}: {what}. عدّل منتجاته |
| da.e.productLine | {product}: {what}. Edit its designs | {product}: {what}. عدّل تصميماته |
| da.e.allCats | See the products of every category | شوف منتجات كل قسم |

**5.7 Approvals (S12).** Labels: `da.ap.one` “Products of a ready design: {name}” «منتجات تصميم جاهز: {name}»; `da.ap.many` “Products of {what}” «منتجات {what}» ({what} is `rd.n.*`); `da.ap.subject` “Products of a category: {name}” «منتجات قسم: {name}». Table fields: `da.apf.design` “Design” «التصميم»; `da.apf.designs` “Designs” «التصميمات»; `da.apf.subject` “Category” «القسم»; `da.apf.added` “Added” «اتضاف»; `da.apf.removed` “Removed” «اتشال»; `da.apf.colours` “Colours” «الألوان»; `da.apf.cats` “Categories” «الأقسام»; `da.apf.result` “Result” «النتيجة»; `da.apf.warn` “Warnings” «تحذيرات»; `da.apf.stay` “Stay as they are” «مش هيتغيّروا». (`da.apf.n` dropped: a long list shows 6 names then `rd.more`.)
**5.8 Customer (S13).** `da.c.notOn` “This design isn't offered on {product}. Pick one of the products below.” «التصميم ده مش معروض على {product}. اختار منتج من اللي تحت.»; `da.c.cartReason` “This design is no longer offered on this product.” «التصميم ده مبقاش معروض على المنتج ده.»; `da.c.colourReason` “This design is no longer offered in this colour on this product.” «التصميم ده مبقاش معروض باللون ده على المنتج ده.»; `da.c.changeProduct` “Change the product” «غيّر المنتج» (also the cart item's first button); `da.c.changeColour` “Change the colour” «غيّر اللون»; `da.c.savedReason` “Your design is kept here. Pick another product to order it.” «تصميمك محفوظ هنا. اختار منتج تاني عشان تطلبه.»

**5.9 Plurals** (four Arabic forms each, `.one/.two/.few/.many`; lists are joined with the site's «،», never «·»): `da.chg`, `da.sum.result`, `da.pr.shown`, `da.pr.join`, `da.pr.stay` above, and every `{what}` that is a `rd.n.*` or `rd.p.*` phrase; `da.sub.one/two/few/many` “1 category / 2 categories / {n} categories / {n} categories” «قسم واحد / قسمين / {n} أقسام / {n} قسم».

**5.11 Sentences the pictures must show (each with its right form)**
| Where | Sentence |
|---|---|
| S8b effect | «بتتغيّر ٢٢ تصميم، وتصميمين مش هيتغيّروا: مش هتبان على ألوانه» (note the «و») |
| S12 card C | «بتتغيّر ٢٢ تصميم، وتصميمين مش هيتغيّروا» |
| S12 card D | «النتيجة: من ١ لـ٣ منتجات» (`da.sum.result.few`) |
| S12 card A | «من ٢٦ لـ٢٧ منتج» (many) |
| S8 summary | «معروض على ٢٨ منتج من ٦٩» |
| S9 | «هينضم ١٥ تصميم.» and «تصميم واحد مش مناسب وهيفضل مقفول: ضيفه من التصميم نفسه.» |
| S9b result | «من ١٨ لـ١٧ تصميم» |
| S10 | «هيتغيّر ٧ تصميمات» · «٤ تصميمات عندهم أصلًا، تصميم واحد اتخطّى (شكل واحد)» · «ضيف على ٧ تصميمات» |
| Tiles | «على ٢٦ منتج», one product «على منتج واحد» |
| Digits in names | Arabic-Indic inside product names on Arabic screens: «طقم كوستر (٤)» (only codes like `A5` stay Latin) |

**5.10 Server words** (`src/i18n.js`, new; `designChanged` already exists in `src/i18n.js` with another meaning, so this one is `designListChanged`): `designNotOnProduct` “This design isn't offered on this product.” «التصميم ده مش معروض على المنتج ده.»; `designNotOnColour` “This design isn't offered in this colour on this product.” «التصميم ده مش معروض باللون ده على المنتج ده.»; `designLocked` “This design is drawn for one shape: it can't go on this product.” «التصميم ده مرسوم لشكل واحد: ما ينفعش يتحط على المنتج ده.»; `productTakesOwnOnly` “This product takes only its own designs.” «المنتج ده بياخد تصميماته هو بس.»; `colourNeeded` “Keep at least one colour, or turn the product off.” «سيب لون واحد على الأقل، أو شيل المنتج.»; `designListChanged` “Someone changed this design. Open it again.” «حد غيّر التصميم ده. افتحه تاني.»

**Keys shared with file 1** (also in `handoff-main-1.md`):

| key | English | Arabic |
|---|---|---|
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
| da.chg.one / two / few / many | 1 change / 2 changes / {n} changes / {n} changes | تغيير واحد / تغييرين / {n} تغييرات / {n} تغيير |
| da.d.save | Save | احفظ |
| da.d.send | Send for approval | ابعت للموافقة |
| da.d.discard | Drop the changes | سيب التغييرات |
| da.d.leave | Leave without saving? Your changes will be lost. | تخرج من غير حفظ؟ تعديلاتك هتضيع. |
| da.ok.saved | Saved ✓ Added {a}, removed {r} | اتحفظ ✓ اتضاف {a} واتشال {r} |
| da.ok.sent | Sent for approval ✓ | اتبعت للموافقة ✓ |
| da.x.noProducts | No product ticked: this design won't show in the shop. Save anyway? | مفيش منتج متعلّم عليه: التصميم ده مش هيظهر على الموقع. تحفظ برضه؟ |
| da.x.openFail | Couldn't open this design. Try again. | مقدرناش نفتح التصميم ده. جرّب تاني. |
| da.x.fail | Couldn't save. Nothing changed. Try again. | ماتحفظش. مفيش حاجة اتغيّرت. جرّب تاني. |
| da.x.offline | No connection. Your changes stay on this screen: try again when it is back. | مفيش نت. تعديلاتك لسه على الشاشة: جرّب تاني لما يرجع. |
| da.x.stale | Someone changed this design while you were editing. Open it again to see it. | حد غيّر التصميم ده وانت بتعدّل. افتحه تاني تشوفه. |
| da.x.tooMany | Too many designs at once (the limit is 2,000). | تصميمات كتير مرة واحدة (الحد ٢٠٠٠). |
| da.why.shape | The shape doesn't suit this product | شكلها مش مناسب للمنتج ده |
| da.why.names | This design has name fields and this product doesn't take name lists | التصميم ده فيه أسماء من قايمة والمنتج ده مبياخدش قوايم أسماء |
| da.why.licence | Outside the licence list | برّه قائمة الترخيص |
| da.w.title | Turn it on anyway? | تشغّله رغم كده؟ |
| da.w.body | {product} has a problem with this design: | {product} فيه مشكلة مع التصميم ده: |
| da.w.licence | The licence covers only the products on its list. Management will see this when approving. | الترخيص بيغطي المنتجات اللي في قايمته بس. الإدارة هتشوف ده وهي بتوافق. |
| da.w.licence.mgmt | The licence covers only the products on its list. The design will carry the mark “outside the licence list”. | الترخيص بيغطي المنتجات اللي في قايمته بس. التصميم هيتعلّم بعلامة «برّه قائمة الترخيص». |
| da.w.yes / da.w.no | Turn on anyway / Leave it off | شغّله برضه / سيبه مقفول |
| da.col.min | Keep at least one colour, or turn the product off. | سيب لون واحد على الأقل، أو شيل المنتج. |
| da.sum.title | This will change | الحاجات اللي هتتغيّر |
| da.sum.added | Added ({n}) | اتضاف ({n}) |
| da.sum.removed | Removed ({n}) | اتشال ({n}) |
| da.sum.colours | Colours | الألوان |
| da.sum.cats | Categories | الأقسام |
| da.sum.warn | Warnings | تحذيرات |
| da.sum.result.one / two / few / many | From {a} to 1 product / From {a} to 2 products / From {a} to {b} products / From {a} to {b} products | من {a} لمنتج واحد / من {a} لمنتجين / من {a} لـ{b} منتجات / من {a} لـ{b} منتج |
| da.sum.resultD.one / two / few / many | From {a} to 1 design / From {a} to 2 designs / From {a} to {b} designs / From {a} to {b} designs | من {a} لتصميم واحد / من {a} لتصميمين / من {a} لـ{b} تصميمات / من {a} لـ{b} تصميم |
| da.sum.back | Go back | ارجع |

## 8. Parts and tokens (from `ds.md`)

Same parts as file 1 (N1 group header, N2 row, N3 footer, N4 summary, N6 sheet; S10 is `.is-full` at 360). The S8 card and the S10 footer lines are only live previews: the save press opens sheet 6b. **New here, from existing parts:** S9 row = two 44 px targets (open area with a left-pointing arrow in Arabic, and the switch); S10 segmented control «ضيف / شيل / الأقسام» (a radio group); bulk bar at 360: three buttons at most on row 2 («المنتجات…», pause / show, «امسح» last), four fold pause and show into one 44 px «⋯» (`da.b.more`) opening today's menu above the bar; the S11 row «شوف منتجات كل قسم» sits after the filters, before the shown line (not a toolbar button); the approval card is today's `dl`, six names then `rd.more`.

**Colour pairs and tokens:** see `handoff-main-1.md` §8 (the same table).

## 9. For the build

(Numbers as in the spec; the points for the design screen are in file 1.)
1. **Row arrows point left in Arabic** (S8a rows, S9 rows, the S11 row «شوف منتجات كل قسم»): today's `.na-qline` glyph points right (fault #368); the pictures show it as it will be after that fix.
2. `.na-panel-body` is a grid: add `grid-auto-rows: max-content`, or a short panel overlaps the next card.
3. `--rd-live` (the switch's track) is defined only inside the library tab; define it for the panels too.
4. The bulk bar's **«⋯» menu is new** (four buttons would show): it opens above the bar and uses today's pause / show words (`rd.pick.showShort`).
5. The toast shows above the panel's footer; the phone's Back with unsaved changes asks first; panels close with ✕.
6. Group tick: dash rule and tap rule (common rules). Screen readers: every row's description must carry its tag and reason lines (today only greyed rows have `aria-describedby`); the amber dot is `role="img"` named by `da.g.dot` («اتغيّر في المجموعة دي: تغيير واحد»), also in the S10 sheet, whose footer carries the legend; each colour dot on the design page gets its colour name; the `<input role=switch>` inside a switch label needs a name check.
7. **Cart (S13c):** no change to the cart's selection or sums (a blocked item keeps its tick, as today); only its reason line in today's red box and «غيّر المنتج» in place of «تعديل التصميم»; «احفظه لبعدين», «حذف», «شارك» and «⋯» stay. **Paying (13f):** add `designNotOnProduct` and `designNotOnColour` to the answers that make the cart ask for fresh prices (today only «…Unavailable» and a few more do, `cart.html:2028`).
8. Today's shop parts below the rules, found on S13a: the design page's product-switcher names are 11 px, its colour dots 40 × 40, `.saved-state` 11 px (raise to 12 / 44). The product filter cut at the left edge at 360 (S11) is today's own, not ours.
9. `apv.notePh` with a role name reads «ملاحظة لـالمنتجات والتصميمات»: draw and build «ملاحظة للمنتجات والتصميمات (لو حابب)» (a role name starting with «ال» takes «لـ» without the dash).
11. `changedSince` for the new routes (rule 18), body limits above 1 KB (rule 20), the `exactShape` mark (open point 3).

**What was not checked:** the zip review screen walked live; the cart and checkout code (only their words); whether the editor lets a customer change product with a ready design loaded; the live shop's data.

## 10. Open points for the builder, and what is decided

**Open (our recommendation first):**
1. **Question 54, waiting** (rules 7 and 11, S9, S10): the 52 products that take only their own designs are offered to no ordinary and no licensed design. *Build as written (recommendation to him: yes).*
2. **One request for a product's side** (a category change plus design changes) may be long: *the card shows counts first and names behind «كمان»* (decided; nothing to ask).
3. **A request over 2000 designs** is refused with `da.x.tooMany`; *recommend* no splitting.
4. **The pickers «ضيف تصميم» (S9) and «ضيف قسم» (file 1, S6a)** are not drawn: *recommend* a searchable list in the same sheet with the same rows.
5. **The editor's picker** is the «editor» chat's part (`handoff-editor.md`); the server's mark check (rule 21) comes from this file and must exist first.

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

Rulings 6 and 7: a blocked cart item keeps **today's** behaviour; only the reason line and «غيّر المنتج» are new (S13c).

## 11. One acceptance check per screen

1. **S8:** «رمضان» shows «معروض على ٢٧ منتج من ٦٩» and 13 + 11 + 40 = 64; adding «نتيجة مكتب (ستاند)» shows «هيظهر على ٢٢ تصميم» and «بتتغيّر ٢٢ تصميم، وتصميمين مش هيتغيّروا: مش هتبان على ألوانه»; the licensed subject shows only «التصميمات المرخّصة قايمتها لوحدها.».
2. **S9:** «مج سيراميك» lists **33** subjects (no licensed one), tag «٣٢ من ٣٣», counts line «٣٩٧ تصميم جاهز معروض»; switching «أطفال» on shows «٣٣ من ٣٣», «١٥ من ٢٩», «٤١٢ تصميم جاهز معروض», «هينضم ١٥ تصميم.» and the one-design line; the save press opens the sheet.
3. **S9b:** «كورة» on «مج سيراميك» shows «١٨ من ٢٠»; unticking «الكابتن» gives «اتشال يدوي», «١٧ من ٢٠» and, in the sheet, «من ١٨ لـ١٧ تصميم»; ✕ returns to S9 keeping the change.
4. **S10:** 12 designs: «هيتغيّر ٧ تصميمات» and «٤ تصميمات عندهم أصلًا، تصميم واحد اتخطّى (شكل واحد)»; the button «ضيف على ٧ تصميمات» opens the sheet first; with four buttons the bar folds into «⋯».
5. **S11:** chips «معدّلة يدوي ٥٧» and «مش على أي منتج ٥٧» (two different sets; the second is 0 with the text-only switch off); tiles carry at most three tags in order; the row «شوف منتجات كل قسم» has a left-pointing arrow in Arabic.
6. **S12:** Management sees the head with the role name only, the summary with the design's name, 6 names then «+n كمان», the warnings row, and `apv.changedSince` when the effect is no longer true.
7. **S13:** after «مج سحري» is switched off for `sq-not-lazy`, the design page offers no mug and four T-shirt colours; an old `?product=` link shows `da.c.notOn`; the cart item shows the badge, the reason, «غيّر المنتج», «احفظه لبعدين», «حذف», is out of the total, and the order button sends nothing and shows why; a refusal at paying (409) redraws the cart the same way.
