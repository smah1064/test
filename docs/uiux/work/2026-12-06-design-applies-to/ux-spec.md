# UX spec: which products each ready design applies to (#350)

Task 2026-12-06-design-applies-to. Inputs: `source-issue-350.md` (his 8 answers, 5 Dec), `owner-answers.md` (51 A, 52 yes, 53 A),
`study.md`, `questions.md`. Draw Arabic at 360 first; only screen 1 has a 1366 twin. Every number marked **[real]** was computed from the
shop's own data on the local copy (starter designs, `src/library.js` and `src/products.js` as they are today, no customer data);
**[sum]** adds up by hand. Words in `«…»` Arabic, “…” English. Role names only: Catalogue («المنتجات والتصميمات»), Management («الإدارة»).

## 1. Users and goals
- **Catalogue** does this daily, on a phone first: set where a design shows, quickly, for one design or many. Their change waits in «الموافقات».
- **Management** does the same (goes live at once) and approves Catalogue's changes: wants to see what a card really changes, and the warnings.
- **The customer** (screen 13 only) sees only designs on products and colours that are allowed, and a clear line if something in the cart no longer is.
- Nobody else (Operations, Finance, Marketing, Warehouse) has these screens: they have no library access (`roles.js`).
- The biggest case: 731 designs, 34 categories (design subjects), 69 products that take designs in 8 product groups, a category of 64 to 67 designs.

## 2. The rules (numbered, each testable)

**What a design's product list is**
1. A design **follows** its categories. Its list = (union of its categories' lists + products added by hand) minus products removed by hand.
2. A category's list starts as today's code table (`FITS`: list, `cats`, `not`). From day one it is data that Catalogue and Management edit (screen 8).
3. **Several categories** (answer 4): the design shows under each and gets the union. The first one is the main one: it decides the product the design is pictured on (first product of the main category's `shownOn`, else the T-shirt, else the first on).
4. A design remembers **only its own differences**, per product (added by hand / removed by hand). Everything else keeps following the categories when their lists change (answer 1). «رجّعه لقائمة القسم» deletes all of that design's product differences (not its colours).
5. A removal by hand beats every category. An addition by hand beats the automatic checks and the text-only switch.
6. **Automatic checks** (shape, colour, name lists: the library's `fitsShape`, `fitsColour`, `hasNameFields`) never remove a product silently any more: a product that fails shows **greyed with its reasons**, starts off, and can be turned on after one warning (answer 3). A product turned on stays on even if the checks change later; it carries the tag «شغّال رغم التحذير».
7. **Products that take no general designs (52)** never appear in an ordinary design's list. They appear only as candidates for an exact-shape design (rule 9).
8. **Text-only switch** (answer 53 A): the switch removes only products nobody ticked. A product added by hand always shows. A product that comes from a category and is cut by the switch shows the tag «مخفي بسبب إعداد العرض» and a tick turns it into "added by hand" (it then shows).
9. **Exact-shape designs** (answers 5 and 52): the 223 starter-pack designs with their own list that are not licensed (183 laser, CNC, UV, lantern; 40 others: 5x7 cards, mouse pads, business cards, letterhead, folder, envelopes, banner, cap, polo…) **[real]**, and any design made by the laser / vector upload. Their list is their own and never follows a category. **Candidates** = products with the same making way (`process`, shown with the `pm.proc.*` words) whose shape passes the same shape test, plus the design's own product(s). Any other product is not shown at all. Greyed reasons still apply inside the candidates. Their categories can change (for finding them in the shop) without changing their products.
10. **Own-list designs that are not exact-shape** (the 13 licensed ones, and zip-uploaded designs on the live shop): the list is the design's own and does **not** follow its category (day one stays as it is); the screen says so and offers «خليه يتبع القسم» (not for licensed: their category has no list).
11. **Licensed designs** (answer 6): not locked. Any product that takes general designs can be turned on. A product outside the collection's product list (`COLLECTIONS[...].products`, 12 products today) carries the warning «برّه قائمة الترخيص» **in addition to** any shape or colour reason. The other licence rules stay (official art unchanged, © lines, draft until Management says "publish"; the design page still offers only name and age).
12. **Colours** (answer 7): per design and per product, optional. Default = every colour (as today). A limit is a list of at least one colour; unticking all colours means unticking the product. A product's limit is dropped when the product is unticked. The colour check offers a suggestion (one tap), never applies it alone. Sizes are never limited.
13. **A design on no product** (all unticked, or a category list empty): it leaves the shop (list, design page, editor picker, search) and the dashboard shows «مش ظاهر على الموقع» / «مش على أي منتج» (existing `rd.st.none`, `rd.f.none`). Saving it that way asks once (`da.x.noProducts`).
14. **A manager-made product** (it has a base product) follows its base's designs as today. Its product screen says so (`da.pr.follows`). Detaching it is **not** in this build (open point 4).
15. **Day one changes nothing** for customers (the **57 designs on no product** today are text-only designs hidden by Management's own text-only switch, on in a fresh copy; with it off none is on no product): category lists = today's `FITS`; the 57 designs with `alsoProducts` / `notProducts` **[real]** get them as hand differences; own lists stay own (rules 9 and 10); the licensed category's list is empty (each licensed design keeps its own product).

**Who and how it is approved**
16. Catalogue and Management may change a design's products, categories and colours, a category's list, a product's categories and designs, and many designs at once. No other role.
17. **Management:** goes live at once, toast with «تراجع» (`rd.undo`). **Catalogue:** one save = **one request = one card** in «الموافقات» (all or nothing); nothing changes until Management approves. Three kinds: one design, many designs, one category. A product's side (screen 9) is saved as a category change plus design changes in **one** request.
18. The request is kept as sent and run again unchanged on approval (as every catalogue change today). The card shows the effect **counted when it is sent**; when Management opens it and it is no longer true, the existing «اتغير بعد ما الطلب ده اتبعت» mark (`apv.changedSince`) shows. (Today that mark is computed only for product, coupon and price requests, `app.js:8465`: the builder adds it for the new routes.)
19. **A waiting request behaves as waiting edits do today** (ruling 2; the design is **not** locked). For Catalogue: the tile carries the blue tag `rd.tagWaitTeam` (Management sees `rd.tagWaitMine`); the top of the design's screen shows today's amber note «تعديل واحد مستني الإدارة» (`rd.waitTeam.*`) with «شوف طلباتي» (`rd.myRequests`), which opens «الموافقات»; the panel's footer shows the blue line «اتبعت للموافقة: مستني الإدارة» (`ap.waitingHere`) and **Save is off until a new change**; the ticks show what was typed (the person's waiting changes laid over the live list). «اسحب الطلب» (`apv.withdraw`) exists only in «الموافقات». Management is never blocked.
19b. **A second change while the first waits** (what really happens today: `holdForApproval`, `app.js:9006-9090`): a different change is a **second request and a second card**; the same change pressed twice is one request («الطلب ده مستني فعلًا»). Each request carries only what it adds, removes or limits (never the whole list), so approving one never undoes the other. If they contradict (the second adds what the first removed), they apply in the order Management approves them, the last one wins, and the second card shows `apv.changedSince`. Up to 50 waiting per person (`tooManyMine`).
20. Existing limits stay: 50 waiting requests per person (`tooManyMine`), the same request pressed twice is one, a bulk may hold up to 2000 designs. The new routes need bigger body limits than today's 1 KB (builders).

**What the server refuses** (words in section 5.10)
21. Saving a design from a ready design (`library` mark) on a product that is not in its list: `designNotOnProduct` (409). On a colour not allowed: `designNotOnColour` (409). Adding a product to an exact-shape design that is not a candidate: `designLocked` (400). A product that takes only its own designs for an ordinary design: `productTakesOwnOnly` (400). A colour list with none left: `colourNeeded` (400). A change based on an older state: `designChanged` (409). Unknown design or product: `notFound`. Not allowed: `noPermission`. Too many waiting: `tooManyMine`.
22. The server recomputes the list; the screen's greying is advice, the server never trusts the client's idea of a reason. A product turned on after a warning is accepted (rule 6); one that is not a candidate (rule 9) is not.
23. Placed orders never change (answer 51 A). Carts and saved designs are checked again (rule 25).

**What the shop does** (every place; `POD.designFor` is the one client function four pages share and now also takes the colour)
24. Offers a design only where it is allowed: product page's ready-design grid and its «designed» photo (`product.js:70, 174`); `/designs` product filter (`designs.js:85`); the design page's product switcher (`design.js:78`) and its colour dots (only allowed colours, never greyed); the editor's ready-design picker and search (`editor.js:2197, 2911`) and, while a ready design is on the canvas, the editor's colour choice; search "designs to try" (`site-search.js:334`); the dashboard filters and counts. A design on no product is not listed. **The design page no longer falls back to every ordinary product** (`design.js:79`).
25. **Checkout re-check (51 A):** every cart item and saved design made from a ready design (`fromLibrary`) is checked again when the cart or checkout opens and when paying. An item that is no longer allowed gets the existing badge «مش متاح للطلب دلوقتي» (`cart.blocked`), a reason line and a button «غيّر المنتج» (or «غيّر اللون»); it cannot be paid until changed or removed; the other items can (`checkout.blocked*`). Orders already placed are untouched.
26. An old link `?product=…` to a product a design is no longer on shows a calm line (`da.c.notOn`) and the products it is on.

## 3. Journeys
**J1 Per design.** 1 List → tile «⋯» → «المنتجات…» (also «المنتجات…» in the bigger picture). 2 Screen 1 opens full screen; ✕ or phone Back closes it (asks if there are unsaved changes). 3 Open a group, tick or untick products or the whole group; greyed ones ask once (screen 2). 4 Optional: «الألوان» of a ticked product (screen 5); «غيّر الأقسام» (screen 6). 5 The bar shows the number of changes; «احفظ» (Management) or «ابعت للموافقة» (Catalogue); a summary sheet lists what changes (screen 6b) before the first save. 6 Management: toast «اتحفظ ✓» with «تراجع»; Catalogue: «اتبعت للموافقة ✓», banner and tile tag. 7 Way back: «سيب التغييرات», Back, close. 8 Entry also from «اليوم» approvals link and from search (the design opens in the list first, then step 1).
**J2 Per category.** 1 List, with a category chosen in the filter, shows `da.e.subjectLine`; or the row «شوف منتجات كل قسم» under the chips. 2 Screen 8: 34 categories with counts → one category. 3 Tick or untick products (same groups as screen 1; each shows how many designs it would change). 4 Summary sheet: "changes 22 designs, 2 stay (why), 40 have their own list". 5 Save as in J1.
**J3 Per product.** 1 «المنتجات» → a product's «⋯» → «تصميماته الجاهزة» (or the list with a product filter: `da.e.productLine`). 2 Screen 9: its categories with "n of m", a switch each; «ضيف تصميم»; designs with a list of their own. 3 Switching a category on shows how many designs join and how many stay off (don't fit). 4 Save as in J1. Products that take only their own designs show one line and nothing else.
**J4 Many at once.** 1 Tick tiles (or «علّم على الكل») → the bottom bar → «المنتجات…». 2 Screen 10 sheet: «ضيف» / «شيل» / «الأقسام»; pick products. 3 The summary updates as you pick. 4 «ضيف على ٧ تصميمات» / «ابعت للموافقة»; the list shows the result and the ticks stay for another action.
**Biggest case.** 731 designs selected → one request of about 731 ids, one card with counts and a list opened on demand (first 30, then «كمان»). 69 products on a phone: eight folded groups, never one flat list; a group of 18 (للأعمال) scrolls inside the page, not inside the group; colours open only inside a ticked product. A category of 67 designs: the effect sheet shows counts first, design names only on tap.

## 4. Screens (360, Arabic first)
Common: one main column, 16 px sides, tap targets ≥ 44 px, nothing sideways. Product rows are a tick + name (+ tag + reason lines). A tick is a **checkbox** (`role=checkbox`, `aria-checked`; the group tick is `mixed` (a dash) whenever some but not all of the group's products are on, **also when the rest are greyed**, and a full tick only when the count equals the total; a **tap on a dash** turns on every product of the group that can be turned on (greyed rows stay off), and when none is left to turn on it turns the group off; `aria-pressed` stays for chips only); a greyed row is **not** `disabled` (it must be tappable to be warned) but looks lighter and always carries ⚠ and its words; meaning is never colour alone. The save bar is the panel's own footer (the full-screen panel covers the phone's bottom bar), so it sits at the screen's bottom. **Questions** (yes/no: S2, «رجّعه لقائمة القسم», leaving with unsaved changes, saving a design on no product) are a **centred dialog**; the **sheet** (S5, S6a, S6b, S10) is the new `dialog.da-sheet`: from the bottom at 360, centred 480 px from 1000 px up. **Two build points:** the toast always shows **above the panel's footer** (never under it); the phone's Back with unsaved changes **asks first** («تخرج من غير حفظ؟», `da.d.leave`) and only then leaves. Product-group headers are the shop's own product-category names («ملابس», «المنزل», «إكسسوارات», «أدوات مكتبية», «هدايا ومناسبات», «المدرسة», «للأعمال», «طباعة صور»; the others that take no general designs are «كتب أطفال», «أقمشة ومفروشات», «حفر وقص ليزر»), never shortened. **Panels close with ✕** (the panel's own `.na-x`, no back arrow). A group head that holds an unsaved change carries a small **amber dot**, `role="img"`, whose spoken name is that group's change line (`da.g.dot`); the footer's «● ٣ تغييرات» is its legend.

### S1 Design screen (ordinary design) — sample `sq-not-lazy`
Top to bottom: **Header** ✕ close (inline-end), name (`dir=auto`), state pill (`rd.st.live`; a design in a draft collection carries `rd.st.none` instead, see S4). **Identity**: small picture of the design on its pictured product, code line (`rd.code`), «القسم: جمل مضحكة» with the categories as neutral tags (not removable here) and «غيّر الأقسام» (S6a). **Summary** `da.d.on` («معروض على ٢٦ منتج من ٦٩»). **Tools row**: product search «دوّر على منتج», switch «المعروضة بس». **Eight folded groups**; header = group name, «٨ من ١٣» (`da.d.groupOf`), group tick (tri-state: a dash whenever some but not all are on, a full tick only when all are; the tick skips greyed rows; the tap rule is in the common rules), amber dot when changed, chevron (the panel's own thin chevron, turned when open). First group closed on open; groups holding the tags stay as the person left them. **Rows** inside a group: tick, product name, a tag **only where the row differs from what the categories give** (`da.tag.added` «اتضاف يدوي», `da.tag.removed` «اتشال يدوي», `da.tag.forced` «شغّال رغم التحذير», plus `da.tag.hidden`, `da.tag.own`); **a plain ticked row carries no tag** (no «من القسم»), reason lines when greyed, and for a ticked product with more than one colour a line «الألوان: كلها (٧)» (opens S5) **under the name at both widths**; it is a 44 px target. **Footer**: «رجّعه لقائمة القسم» only when the design has differences. **Footer** (the panel's own, always visible): «٣ تغييرات» + «احفظ» / «ابعت للموافقة» + «سيب التغييرات»; with a waiting request the blue line and Save off (rule 19).
Actions: tick, group tick, search, open colours, subjects, back-to-category (asks, `da.d.backAsk`), save, discard.
States (words only): **loading** `rd.loading` with the header already shown; **partly loaded** (list ready, one picture not): the picture shows `rd.picCant`; **error on open** «مقدرناش نفتح التصميم ده. جرّب تاني.» (`da.x.openFail`); **save failing** `da.x.fail`, nothing lost; **offline** `da.x.offline`; **stale** `da.x.stale`; **waiting for approval** (rule 19): editable, top note, blue footer line, Save off until a new change (rule 19b for a second one); **no permission** the screen is not reachable (the tile has no «المنتجات…»); **design deleted or paused**: allowed, the pill says so; **no product** `da.x.noProducts` line under the summary; **text-only design hit by the switch**: tag «مخفي بسبب إعداد العرض» (rule 8); **own list** notice with «خليه يتبع القسم» (rule 10); **exact-shape**: screen 3; **empty search** `rd.none`.
Numbers: 8 groups; ملابس 8/13, المنزل 9/14, إكسسوارات 4/5, أدوات مكتبية 2/3, هدايا ومناسبات 0/11, المدرسة 3/4, للأعمال 0/18, طباعة صور 0/1 **[real, sum 26 / 69]**. Group ticks: ملابس, المنزل, إكسسوارات (with its one greyed), أدوات مكتبية (with its one greyed) show a **dash**; the empty ones are empty. Picture's moment: three unsaved changes: + «كارت تهنئة», + «كروت بوستال وكروت شكر», − «مج سحري» → «معروض على ٢٧ منتج من ٦٩» (26 + 2 − 1 **[sum]**), bar «٣ تغييرات»; «هدايا ومناسبات ٢ من ١١» and «المنزل ٨ من ١٤» **[sum]** (the magic mug is in المنزل; the greeting and post cards in هدايا ومناسبات), both with the amber dot.

### S2 A group with greyed products and the one-time warning
Group «للأعمال» open, 18 rows: 3 greyed, 15 plain off **[real]**. Greyed rows (sample): «ظروف شركات DL», «كوبونات هدايا (جيفت فاوتشر)», «بانر فليكس بحلقات», each «⚠ شكلها مش مناسب للمنتج ده». A greyed row in another group: «ماوس باد كبير (ديسك مات)» (إكسسوارات), «فواصل كتب» (أدوات مكتبية), «كروت أسامي المعازيم (ستاند)» (هدايا ومناسبات): six greyed in all **[real]**. Tapping «بانر فليكس بحلقات» opens a **centred dialog** (a question): title `da.w.title`, product name, the reasons as lines (each with ⚠), buttons «شغّله برضه» (primary) / «سيبه مقفول». After yes the row is ticked, tag «شغّال رغم التحذير», reasons stay under it, the bar count +1 (→ «٤ تغييرات» if started from S1's three). A second warning is asked again for each product (never remembered). The group tick never turns a greyed row on. A colour reason uses `up.why.inkClash`; a names reason `da.why.names`. Several reasons = several lines. States in words: **warning on the phone Back**: closes the dialog only; **a licensed design**: the licence line joins (S4).

### S3 Exact-shape design — sample `cnc2-panel-alhamdulillah` («لوحة طولية: الحمد لله باسم العيلة», category «عبارات إسلامية», aspect 0.5)
Header and identity as S1. **Notice card** (`da.d.lock`): «التصميم ده مرسوم لشكل واحد: تقدر تغيّر منتجاته بس بين المنتجات اللي بنفس طريقة الصنع (حفر وقص CNC) وشكلها مناسب.» **Flat list, no groups**: «لوحة كاليجرافي طولية خشب» ticked, tag «منتجه الأساسي»; «لوحة كاليجرافي خشب طبقات» and «علّاقة باب مدوّرة بالاسم» offered (unticked) **[real]**. Footer line `da.d.lockHidden`: «٦ منتجات CNC تانية شكلها مختلف: مش معروضة.» (9 CNC products − 1 own − 2 offered = 6 **[sum]**). No «رجّعه لقائمة القسم» (not applicable). Summary: «معروض على منتج واحد من ٣».
Colours per product as S1 (4 wood colours each, **[real]**). States in words: **no other candidate** (e.g. a pen design, aspect 7): the list shows the own product only and `da.d.lockNone` «مفيش منتج تاني بنفس الشكل وطريقة الصنع.»; **unticking the only product** asks once (rule 13); **a candidate that fails the colour check** is greyed as S2; the rest as S1.

### S4 Licensed design — sample `lic-sm-invitation` («دعوة عيد ميلاد سبايدر مان», category «عيد ميلاد سبايدر مان (مرخّص)», own product «كروت دعوة»)
As S1 (the pill is `rd.st.none`, «مش ظاهر على الموقع», not `rd.st.live`, because the collection is still a draft) plus: **draft banner** (`dp.licensed.draft`, existing) while the collection is a draft; **licence card** `da.d.licence` («الترخيص بيغطي منتجات معينة. أي منتج برّها بتتحط عليه علامة «برّه قائمة الترخيص»، والإدارة بتشوفها وهي بتوافق.»). The category has no list: «كروت دعوة» is "added by hand" (own list notice rule 10 not shown for licensed; instead the licence card). Rows (sample, the groups are the same eight): «كروت دعوة» ticked; «مج سيراميك» (in the licence list, shape fits) plain off with no warning; «تيشيرت كلاسيك» off with one line «⚠ برّه قائمة الترخيص»; «ماوس باد كبير (ديسك مات)» off with **two** lines «⚠ شكلها مش مناسب للمنتج ده» and «⚠ برّه قائمة الترخيص» **[real: aspect 0.71; the desk mat's ratio 3.19 is outside 0.5 to 2.25]**. Turning one on: the S2 sheet with the licence sentence `da.w.licence` on top, in the same style as other reasons but first. Summary on save lists "outside the licence list: 1" in the sheet and on the approval card. The 52 products that take no general designs are not offered (rule 7, open point 1). A licensed design in a Catalogue request: nothing else differs. States in words as S1.

### S5 Colours of one product (the sheet `da-sheet` over S1's screen) — drawn sample `ce-18-kebert` («١٨ كبرت خلاص») on «هودي»
Title `da.col.title`; the design was made on black, the hoodie has 6 colours: أسود، رمادي، كحلي، نبيتي، زيتي، كريمي **[real]**. **Drawn before the button is pressed:** all six ticked, the switch «كل الألوان» (`da.col.all`) on (= no limit), hint `da.col.hint` «التصميم ده اتعمل على أسود.», suggestion line `da.col.sugg` «مقترح: أسود، كحلي، نبيتي، زيتي» (the 4 dark ones of 6 **[real]**) and the button `da.col.use` «استخدم الألوان المقترحة»; «تمام» (`da.col.done`) closes. After the button: switch off, those four ticked, line `da.d.colours` «٤ من ٦». Rows: swatch + name + tick (a sold-out colour is still listed). Never fewer than one: unticking the last shows `da.col.min` and keeps it. **The all-fine case is words only:** `sq-not-lazy` on «تيشيرت كلاسيك» (7 colours, white copy exists): `da.col.allFine`, no suggestion button; this is the case S6b, S12 and S13 quote («تيشيرت كلاسيك: ٤ من ٧» after four were ticked by hand). States in words: **product with one colour** (mug, deskmat): the line is not shown; **loading** none (local); **error** at save as S1.

### S6 Categories of a design, and the summary before saving — sample `sq-not-lazy`, from the saved state
**6a sheet «أقسام التصميم»** (`da-sheet`): the design's categories as **list rows** (name, tag «الأساسي», a 44 px «شيل» button; not chips with ×); «ضيف قسم» opens a searchable list of the other 33 categories (with their design counts); picking «تحفيز» adds a row (its button's accessible name «شيل قسم تحفيز»). A live line `da.sb.effect`: «بالقسم ده هيبقى على ٣٢ منتج بدل ٢٦: كارت تهنئة، بلاك أكريليك للصور، لوحة كانفاس (طولية)، لوحة كانفاس (عرضية)، كروت بوستال وكروت شكر، نتيجة مكتب (ستاند)» (+6 **[real]**). The main one can be changed (a row's «خليه الأساسي»). Removing the last category: refused `da.sb.last`. The sheet closes with «تمام» (`da.sb.done`, its own key).
**6b summary sheet** (`da-sheet`; the **full rows**; shown before every save, from S1, S8, S9, S10): title `da.sum.title`; sections only when non-empty: **اتضاف (٢)** names; **اتشال (١)**; **الألوان** «تيشيرت كلاسيك: ٤ من ٧»; **الأقسام**; **تحذيرات** (greyed ones turned on, licence); result line «من ٢٦ لـ٢٧ منتج»; buttons «احفظ» / «ابعت للموافقة» and «ارجع». For Catalogue the line `rd.askTeam` sits above the button. Nothing hidden: more than 6 names fold behind «كمان».

### S7 After saving
Management: back on S1 with no bar, toast `da.ok.saved` («اتحفظ ✓: اتضاف ٢ واتشال ١») and «تراجع» (`rd.undo`, 10 seconds; undone toast `rd.undone`). Catalogue: the waiting look of rule 19 (top note, blue footer line, Save off); toast `da.ok.sent` «اتبعت للموافقة ✓»; the tile in the list gets `rd.tagWaitTeam`. States in words: **same request again** the existing "already waiting" answer → «الطلب ده مستني فعلًا»; **too many waiting** `tooManyMine`; **someone approved meanwhile** the note and footer line go and the screen reloads; **a second change** rule 19b.

### S8 Categories: list and one category — sample «رمضان» (64 designs)
**List:** title `da.sj.title`, one line `da.sj.intro`, search (placeholder `da.sj.search` «دوّر على قسم»), 34 rows (name, «٦٤ تصميم»), no groups. The licensed category shows «التصميمات المرخّصة قايمتها لوحدها.» and no list. **One category:** header with name and counts; a **summary line** `da.sj.on` («معروض على ٢٧ منتج من ٦٩», its own key, not the design's); **three count lines** (`da.sj.follow`, `da.sj.changed`, `da.sj.own` with `rd.n.*`): «١٣ تصميم بتتبع القايمة دي», «١١ تصميم ليها تعديلاتها لوحدها», «٤٠ تصميم قايمتها لوحدها (مش هتتأثر)» (13 + 11 + 40 = 64 **[real]**); the same eight product groups (27 products ticked of the 69, all 27 takers **[real]**); each row shows after a change how many designs it moves (`da.sj.moves`, «هيظهر على ٢٢ تصميم»); the panel footer; a summary of the same parts as 6b drawn inside the page (title `da.sum.title`, اتضاف, ⚠ rows, `da.sum.result`). Sample change: add «نتيجة مكتب (ستاند)»: «بتتغيّر ٢٢ تصميم، وتصميمين مش هيتغيّروا: «مش هتبان على ألوانه» (`up.why.inkClash`)» (the 2 are `fa-ram-neon-nights`, `fa-ram-shahr-el-kheir`; 12 of 13 followers and 10 of 11 with own changes change **[real]**). The list becomes 28 products **[sum]**; the summary line then reads «معروض على ٢٨ منتج من ٦٩». «شوف التصميمات اللي هتتأثر» opens the first 30 names. States in words: **a removal** counts the designs that have it from the category, and designs that added it by hand keep it; **empty category list** `da.sj.empty` «القسم ده مفيهوش منتجات: تصميماته مش هتظهر على أي منتج.» with confirm; **Catalogue** as S7; **error / stale / offline** as S1.

### S9 A product's side — sample «مج سيراميك» (`mug`)
Entry from «المنتجات». Header: product name, `da.pr.title`. **Counts line** `da.pr.shown` «٣٩٧ تصميم جاهز معروض» **[real]** (four forms). **Categories section** `da.pr.sub`: 34 rows, each name, a count in the `da.pr.count` form («٥٠ من ٥٤») (designs on the mug of the category's designs, e.g. جمل مضحكة ٥٠ من ٥٤, رمضان ٢٢ من ٦٤ because 40 have their own lists, كورة ١٨ من ٢٠ **[real]**) and a switch: on = the category's list includes the mug. 33 of 34 on; «أطفال» off **[real]**; the section's own tag is `da.pr.count` («٣٣ من ٣٤»; it reads «٣٤ من ٣٤» at the moment «أطفال» has just been switched on, while the counts line above stays the saved «٣٩٧»). Switching «أطفال» on: two lines, `da.pr.join` «هينضم ١٥ تصميم.» and `da.pr.stay` «تصميم واحد مش مناسب وهيفضل مقفول: ضيفه من التصميم نفسه.» (16 follow it: 15 + 1 **[real]**; each line has its four forms, so one design reads «هينضم تصميم واحد.»). **By hand section** `da.pr.byHand`: «تصميمات قايمتها لوحدها (٥)»: 4 designs of «تحفيز» and 1 licensed **[real]**, each opens S1/S3/S4; «ضيف تصميم»: a search that ticks designs (greyed ones show their reasons as in S2; locked designs are not offered). The panel footer, summary 6b. States in words: **a product that takes only its own designs** (e.g. «لوحة كاليجرافي طولية خشب»): one line `da.pr.noGeneral`, no list; **manager-made product** `da.pr.follows`; **empty** (product on no category): `da.pr.empty`; **many designs** (the T-shirt: 475) the by-hand list shows 30 then «كمان».

### S10 Many at once — 12 ticked designs
Sample selection **[real]**: 4 «كورة» (`kora-hayaty`, `captain`, `goooal`, `number-10`), 4 «أصحاب» (`ev-el-shella`, `ev-sa7by-akhoya`, `ev-bff-best`, `ev-bff-friends`), 3 «جمل مضحكة» (`mesh-fady`, `coffee-first`, `sleep-best`), 1 exact-shape (`cnc2-panel-alhamdulillah`). The bar's new button «المنتجات…» opens the sheet `da-sheet` (full height on 360). **Top:** `da.b.title` «منتجات ١٢ تصميم», then a **segmented control** (a radio group, not tabs with panels) «ضيف» / «شيل» / «الأقسام». **Body:** the product groups (the S1 component; here a tick means "include in this action"), search. **Footer: a compact two-line summary** (live) above the button; line 1 «هيتغيّر ٧ تصميمات» (`da.b.s1`), line 2 «٤ تصميمات عندهم أصلًا، تصميم واحد اتخطّى (شكل واحد)» (`da.b.k.already`, `da.b.k.skipped`, joined with the site's «،» separator, never «·»; the 4 «كورة»; 4 + 7 + 1 = 12 **[sum]**); a zero is left out. Every count uses the four forms (`rd.n.*`). The **full rows** (`da.b.changes`, `da.b.already`, `da.b.skipped`, `da.b.misfit`) are in the summary sheet 6b. **Button** `da.b.go.add` «ضيف على ٧ تصميمات» / «ابعت للموافقة». A second sample in words: adding «ماوس باد كبير» shows «١١ تصميم مش مناسب» on line 2 (`da.b.k.misfit`, words only, not drawn) (and the full row «مش مناسب (هيفضل مقفول): ١١» in 6b) and a switch `da.b.force` «ضيفه عليهم كمان، مع التحذير» (off by default; on = the 11 are added with the shape warning recorded in the card). The «الأقسام» option adds or removes a category for all; removing a category's effect is counted the same way. States in words: **nothing picked** button disabled with `da.b.pickFirst`; **all skipped** «كل التصميمات دي مرسومة لشكل واحد: مفيش حاجة هتتغير.»; **731 selected** works, the summary counts only; **a request over the limit** is split nowhere: refused with `da.x.tooMany` (2000); **error / offline / stale** as S1; **result**: the list shows a toast «اتضاف على ٧ تصميمات ✓» (Management) or «اتبعت للموافقة ✓» (Catalogue) and the ticks stay.

### S11 The list with the new filters and tags
New state chips after the existing ones (they scroll sideways as today): «معدّلة ٥٧» (`da.f.adjusted`; the 57 with hand differences **[real]**), «مش على أي منتج ٥٧» (existing `rd.f.none`; see the note below the chips), «تعديلها مستني ١» (`da.f.waiting`; shown only when > 0), «برّه الترخيص ٠» (`da.f.licence`; shown only when > 0). Tiles gain one line `da.t.on` «على ٢٦ منتج» (or «على منتج واحد»; its count is `rd.p.*`, so four forms) and **at most three tags**, in this order: waiting (`rd.tagWaitTeam` for Catalogue / `rd.tagWaitMine` for Management), status, «شكل واحد» (exact-shape), «معدّلة»; the last is also a filter chip and shows in the bigger picture. The tile's «⋯» menu gets «المنتجات…» as its second item.
**The bulk bar at 360:** row 1 «المتعلّم عليه: ١٢ تصميم» + «شيل العلامات»; row 2 holds **three buttons at most**, in this order: «المنتجات…» (a plain button; hidden in the deleted view and without library edit rights), then pause / show, then «امسح» (red) last. When four would show (a mixed selection), pause and show fold into one 44 px «⋯» button (accessible name «المزيد», `da.b.more`; the menu's own name is `da.b.moreMenu`) that opens the existing menu above the bar; pause and show keep today's words, with the short form «اظهرهم (٢)» (`rd.pick.showShort`). At 1000 px and up all show, no fold. A chosen category shows the line `da.e.subjectLine` («رمضان: ٦٤ تصميم. عدّل منتجاته»); a chosen product shows `da.e.productLine` («مج سيراميك: ٣٩٧ تصميم. عدّل تصميماته»). The product filter's right edge is cut at 360 today (study): the new row must not repeat that. **The chip «مش على أي منتج» (answer 53 A):** it counts designs whose list shows **no product in the shop** after the text-only switch and after hand ticks. Today's **57** are text-only designs hidden by Management's own text-only switch, which is **on** in a fresh copy **[real]**; with the switch off, **no design is on no product (0)**. Under 53 A a hand tick wins, so ticking one product on such a design takes it out of the chip. States in words: **empty filter** `rd.none` + `rd.clear`; **waiting chip** counts designs with a waiting request (Catalogue: its own; Management: all).

### S12 «الموافقات» cards (Management's view; Catalogue sees its own, with «اسحب الطلب» here and nowhere else)
Same card as today (head, summary, the labelled rows as today's `dl`, note field, «وافق» / «ارفض»). **The head shows the role name only** («المنتجات والتصميمات»), no person; the note field's placeholder is today's `apv.notePh` with the role. **The summary carries the design's name** (the subject's name for kind C). **Kind A one design:** summary `da.ap.one` «منتجات تصميم جاهز: مش كسلان…»; rows **التصميم** «مش كسلان…»; **اتضاف (٢)** كارت تهنئة، كروت بوستال وكروت شكر; **اتشال (١)** مج سحري; **النتيجة** «من ٢٦ لـ٢٧ منتج». **Kind B many:** summary `da.ap.many` «منتجات ١٢ تصميم»; **التصميمات** «١٢ تصميم» (any list of names shows **6 then «+n كمان»**, `rd.more`); **اتضاف** لوحة كانفاس (طولية); **النتيجة** «هيتغيّر ٧، عندهم أصلًا ٤، اتخطّى ١». **Kind C category:** summary `da.ap.subject` «منتجات قسم: رمضان»; **القسم** رمضان; **اتضاف** نتيجة مكتب (ستاند); **النتيجة** «بتتغيّر ٢٢ تصميم، وتصميمين مش هيتغيّروا». **Warnings row** (when any): «⚠ شغّال رغم التحذير: بانر فليكس بحلقات (الشكل)»; «⚠ برّه قائمة الترخيص: ماوس باد كبير» with the licence line first and strongest. Colours row: «ألوان: تيشيرت كلاسيك ٤ من ٧». Any other list of names does the same (6, then «+n كمان»). States in words: **changedSince** the existing mark (to be built for these routes, rule 18); **already decided** `approvalDecidedBy`; **withdrawn** `approvalWithdrawn`; **failed on approval** the existing failed state with its reason.

### S13 Customer side (360, Arabic) — sample `sq-not-lazy` after «مج سحري» is switched off
**13a design page:** product switcher shows only allowed products; colour dots only allowed colours (4 on the T-shirt after S5), no greyed dots. **13b old link** to «مج سحري»: the line `da.c.notOn` above the switcher and the first allowed product selected. **13c cart:** the item keeps its picture and name; badge «مش متاح للطلب دلوقتي» (`cart.blocked`); reason line `da.c.cartReason`; buttons «غيّر المنتج» (opens the design page for that design) and «حذف» (today's `cart.remove`); the reason sits inside today's red unavailable box; checkout shows `checkout.blocked*` and a «وريني» (`checkout.blockedGo`). **13d colour:** reason `da.c.colourReason`, «غيّر اللون». **13e saved designs:** the card shows the same badge and `da.c.savedReason`. States in words: **no product left** `dp.noProducts` (existing); **a paid order** shows nothing new; **English** the same lines; **offline** the existing offline page.

### S14 1366 twin of S1
The design screen opens as a wide panel over the list (not a new page; Esc and ✕ close). Left column (about 360 px): picture, name, code, categories, summary, «رجّعه لقائمة القسم». Right: search, then the eight groups **open together in two columns**, each row single-line with tag and reasons on the same row where they fit. The save bar is the panel's own footer. The colours line sits **under the name** (the columns are about 310 px wide, so it does not fit on the name's line); colours open in the centred sheet (480 px), **no popover**. The sheets (S5, S6a, S6b) and the question dialogs are centred.

## 5. The words
Prefix `da.` is new: **checked, no key starts with `da.` today** (`public/js/i18n*.js`, `src/i18n.js`). Reused keys are named. English quotes “…”, Arabic «…». Counts in four forms use the existing `rd.n.*` (designs) and `rd.p.*` (products) and only the new ones below.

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
| da.sum.result.one / two / few / many | From {a} to 1 product / to 2 products / to {b} products / to {b} products | من {a} لمنتج واحد / لمنتجين / لـ{b} منتجات / لـ{b} منتج |
| da.sum.back | Go back | ارجع |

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
| da.pr.sub | Categories shown on {product} | الأقسام اللي بتظهر على {product} |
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
| da.f.adjusted | Changed by hand | معدّلة |
| da.f.waiting | Change waiting | تعديلها مستني |
| da.f.licence | Outside the licence list | برّه الترخيص |
| da.t.on | On {what} (tile line; {what} is `rd.p.*`) | على {what} |
| da.t.lock | One shape | شكل واحد |
| da.t.adjusted | Changed by hand | معدّلة |
| da.e.subjectLine | {cat}: {what}. Edit its products | {cat}: {what}. عدّل منتجاته |
| da.e.productLine | {product}: {what}. Edit its designs | {product}: {what}. عدّل تصميماته |
| da.e.allCats | See the products of every category | شوف منتجات كل قسم |

**5.7 Approvals (S12).** Labels: `da.ap.one` “Products of a ready design: {name}” «منتجات تصميم جاهز: {name}»; `da.ap.many` “Products of {what}” «منتجات {what}» ({what} is `rd.n.*`); `da.ap.subject` “Products of a category: {name}” «منتجات قسم: {name}». Table fields: `da.apf.design` “Design” «التصميم»; `da.apf.designs` “Designs” «التصميمات»; `da.apf.subject` “Category” «القسم»; `da.apf.added` “Added” «اتضاف»; `da.apf.removed` “Removed” «اتشال»; `da.apf.colours` “Colours” «الألوان»; `da.apf.cats` “Categories” «الأقسام»; `da.apf.result` “Result” «النتيجة»; `da.apf.warn` “Warnings” «تحذيرات»; `da.apf.stay` “Stay as they are” «مش هيتغيّروا». (`da.apf.n` dropped: a long list shows 6 names then `rd.more`.)
**5.8 Customer (S13).** `da.c.notOn` “This design isn't offered on {product}. Pick one of the products below.” «التصميم ده مش معروض على {product}. اختار منتج من اللي تحت.»; `da.c.cartReason` “This design is no longer offered on this product.” «التصميم ده مبقاش معروض على المنتج ده.»; `da.c.colourReason` “This design is no longer offered in this colour on this product.” «التصميم ده مبقاش معروض باللون ده على المنتج ده.»; `da.c.changeProduct` “Change the product” «غيّر المنتج»; `da.c.changeColour` “Change the colour” «غيّر اللون»; `da.c.savedReason` “Your design is kept here. Pick another product to order it.” «تصميمك محفوظ هنا. اختار منتج تاني عشان تطلبه.»
**5.9 Plurals** (four Arabic forms each, `.one/.two/.few/.many`; lists are joined with the site's «،», never «·»): `da.chg`, `da.sum.result`, `da.pr.shown`, `da.pr.join`, `da.pr.stay` above, and every `{what}` that is a `rd.n.*` or `rd.p.*` phrase; `da.sub.one/two/few/many` “1 category / 2 categories / {n} categories / {n} categories” «قسم واحد / قسمين / {n} أقسام / {n} قسم».
**5.10 Server words** (`src/i18n.js`, new, no clash found): `designNotOnProduct` “This design isn't offered on this product.” «التصميم ده مش معروض على المنتج ده.»; `designNotOnColour` “This design isn't offered in this colour on this product.” «التصميم ده مش معروض باللون ده على المنتج ده.»; `designLocked` “This design is drawn for one shape: it can't go on this product.” «التصميم ده مرسوم لشكل واحد: ما ينفعش يتحط على المنتج ده.»; `productTakesOwnOnly` “This product takes only its own designs.” «المنتج ده بياخد تصميماته هو بس.»; `colourNeeded` “Keep at least one colour, or turn the product off.” «سيب لون واحد على الأقل، أو شيل المنتج.»; `designChanged` “Someone changed this design. Open it again.” «حد غيّر التصميم ده. افتحه تاني.»

## 6. The sample story (one world for all pictures)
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
| S9 | «مج سيراميك», switch «أطفال» on | ٣٩٧ designs; 33 of 34 categories; +١٥, ١ stays off; ٥ own-list designs |
| S10 | 12 ticked, add «لوحة كانفاس (طولية)» | ٧ + ٤ + ١ = ١٢ |
| S11 | Go-live list (text-only switch on) | معدّلة ٥٧, مش على أي منتج ٥٧ (٠ with the switch off), تعديلها مستني ١ (the S7 request), licence 0 hidden |
| S12 | Three cards: S7's request, S10's bulk, S8's category | counts as above |
| S13 | `sq-not-lazy` after S7 («مج سحري» is off) and the T-shirt's 4 colours | T-shirt colours ٤ من ٧; the magic mug no longer offered; cart item on «مج سحري» blocked |
| S14 | S1 at 1366 | same as S1 |
Note for S13: the cart item is the customer's earlier order of this design on «مج سحري» (the product S7 removed); the numbers are those of S1 and the T-shirt's colours.
**How [real] was made:** a script loaded `src/library.js` and `src/products.js` and used `productsFor`, `fitsColour`, `productShape` and `noGeneralDesigns` (shape test copied from `fitsShape`, which is not exported); a "sum" is hand addition.

## 7. The editor's part (goes to the «editor» chat, not the main chat)
Today the editor adds a ready design from its picker without telling the server which one (only a design opened from its page, `?library=`, carries the mark `library`, `editor.js:387, 9325`). To make rules 21 and 24 hold for the picker: (1) the picker's design is saved with the same `library` mark; (2) the picker and its search use `POD.designFor` with colours; (3) while a marked ready design is on the canvas, the colour choice offers only the allowed colours for that product, and a colour the design isn't allowed in is refused with the words `da.c.colourReason`; (4) opening the editor with a `?library=` for a product the design isn't on shows `da.c.notOn`. A customer's own drawing carries no mark and is never checked. The main chat builds the server check and the shared client function; the editor chat only wires these four points (`// ed:` commit, "Wiring (main chat to review)").

## 8. Open points for the chief of staff (recommendation first)
1. **Licensed designs on the 52 "own designs only" products** (laser, CNC, UV, books, blanks): not offered, one line says why (rule 11). His answer 6 says any product, so this is **asked to Management as question 54 on the sheet** (ruling 1). Draw it as written.
2. **"Licence list" = the collection's 12 products** (`src/licensed.js`), not each design's one product. **Recommend: yes** (otherwise every product but one would carry the warning).
3. **Zip-uploaded and editor-published designs** are ordinary (not exact-shape), own-list at first (rule 10). **Recommend: yes**; the builder needs an `exactShape` mark on the 223 starter designs and on laser / vector uploads.
4. **Detaching a manager-made product**: out (ruling 1); the product's screen only says it follows its base.
5. **One request for a product's side** (a category change plus design changes) may be long; **recommend** the card shows counts first and names behind «كمان».
6. **The bulk bar at 360**: settled in S11 (three buttons at most on row 2; pause and show fold into «⋯»).
7. **Where the «شوف منتجات كل قسم» entry lives** (under the chips, not a new toolbar button; the toolbar is full at 360): **recommend as written.**
8. **Rule 19** (read-only lock) is withdrawn (ruling 2): a waiting request behaves as today's waiting edits.
**New parts for the design system to rule on:** (a) the **tri-state group header with count** (folded group, tick with the dash rule, amber dot, «٨ من ١٣»); (b) the **product row with tag and reason lines** (tick, tags only where a row differs from its category: `اتضاف يدوي` / `اتشال يدوي` / `شغّال رغم التحذير`, ⚠ reasons; tappable but looking lighter); (c) the **panel footer with a change count** (Management and Catalogue variants, with today's blue waiting line); (d) the **summary** in two forms (compact two lines in a footer, full rows in 6b); (e) the **colour-choice rows** (swatch + name + checkbox) in the new `da-sheet`; (f) the `da-sheet` itself (ruled in `ds.md`). Existing parts reused: question dialog, segmented control, tags, the approvals card (`dl`), the tile menu.

## 9. What I checked in the code
`src/library.js:251-300, 333-411` (lists, checks, `productsFor`); `src/licensed.js:19-34` (the collection's 12 products); `src/app.js:2490-2498, 2737-2765` (saving a design and `/api/library`; `fromLibrary` at 2537); `src/app.js:9323-9395` (library routes accept only `hidden`, `deleted`); `src/app.js:8900-8915, 8240-8246` and `src/roles.js:266-278` (approvals kept as sent, checked when sent); `public/js/common.js:683` (`designFor`); `design.js:78-79` (fallback); `product.js:70,174`; `designs.js:85`; `editor.js:2197, 2911, 387, 9325`; `admin-library.js:46-86, 730-780`; `i18n-admin-library.js` (all `rd.*`); `i18n.js:2470-2490` (`cart.blocked`, `checkout.blocked*`, `saved.unavailable`, `dp.*`); `i18n-admin-products.js:277-290` (`pm.proc.*`). **Not checked:** the zip review screen walked live; the cart and checkout code (only their words); whether the editor lets a customer change product with a ready design loaded; the live shop's data.

## 10. Build points (for the builder; each seen while drawing the two lots)
1. **Row arrows point left in Arabic** (S8a rows, the S11 row «شوف منتجات كل قسم»): today's `.na-qline` glyph points right (fault #368); the pictures show it as it will be after that fix.
2. `.na-panel-body` is a grid: add `grid-auto-rows: max-content`, or a short panel overlaps the next card.
3. `--rd-live` (the switch's track) is defined only inside the library tab; define it for the panels too.
4. The bulk bar's **«⋯» menu is new** (four buttons would show): it opens above the bar and uses today's pause / show words (`rd.pick.showShort`).
5. The toast shows above the panel's footer; the phone's Back with unsaved changes asks first; panels close with ✕.
6. Group tick: dash rule and tap rule (common rules); the amber dot is `role="img"` with its spoken name `da.g.dot`.
7. Cart (S13c): `da.c.cartReason` sits inside today's red `.cart-unavail` box; the button is today's «حذف»; today's «⋯» row under a blocked item is hidden.
8. Today's shop parts below the rules, found on S13a: the design page's product-switcher names are 11 px, its colour dots 40 × 40, `.saved-state` 11 px (raise to 12 / 44).
9. `apv.notePh` with a role name reads «ملاحظة لـالمنتجات والتصميمات»: the Arabic needs «للـ» handling for names that start with «ال».
10. `.link-btn` (accent) on `--bg` and on tinted notes measures 4.51 to 4.73 : 1: the design-system specialist to rule.
11. `changedSince` for the new routes (rule 18), body limits above 1 KB (rule 20), the `exactShape` mark (open point 3).
