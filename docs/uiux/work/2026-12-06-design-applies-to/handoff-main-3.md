# Build file 3 of 3 for the main chat: the words, for files 1 and 2 (#350)

**For:** the main chat (account 1). **Its pair:** `handoff-main-1.md` (carries its own words) and `handoff-main-2.md` (its screens, rules and states). `handoff-editor.md` is the «editor» chat's small part.
**Branch:** `uiux/design-work`. **Folder:** `docs/uiux/work/2026-12-06-design-applies-to/` (the long version is `ux-spec.md`; the rulings are `rulings.md`; Management's answers `owner-answers.md` and `source-issue-350.md`; the part rulings `ds.md`).
**Pictures:** under `img/` in that folder, named below by their full path. Only the pictures this file names are current.
**Written:** 6 Dec 2026, UX designer, UI/UX account. Nothing here edits `src/` or `public/`.

## 1. What this is

The words of file 2's screens (S8 to S13) and the keys shared with file 1, copied from the spec's tables by script, never retyped. File 1 carries its own words (§7 there); a key used by both is in both. Prefix `da.` is new (checked: no key starts with `da.` today); the new server words go in `src/i18n.js`. English quotes “…”, Arabic «…». Four plural forms where the key says so. **Day one changes nothing for customers:** every design keeps exactly the products it has today (the categories' lists start as today's code table, the 57 designs that add or remove products by hand keep them, own lists stay own). Nothing changes in the shop until someone edits a design's products, a subject's list, or a product's side.

## 2. Management's approval

**Management approved this design on 6 Dec 2026 at 06:28 Cairo time.** Asked the sheet's three questions (54: the 52 products that take only their own designs are offered to no ordinary design and to no licensed one; 55: is this the design; 56: send the build file to the main chat on #350, with the editor's small part addressed to the «editor» chat), each with our recommendation "yes", his words: **"Ok for 54 to 56"**. The sheet he saw: `sheet-part1.png` to `sheet-part4.png` in the task folder (its box "Decided for you" has ten lines, the last on licensed designs keeping their own list).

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
- **6 Dec 2026, 06:28 Cairo time, "Ok for 54 to 56":** 54 yes (the 52 own-design products are offered to no ordinary and no licensed design: rules 7 and 11 stand as written), 55 yes (this is the design), 56 yes (this file is sent with his OK). Each yes covers only its own thing.

## 3. The words

**3.1 Reused as they are:** `rd.n.*`, `rd.p.*`, `rd.more` («+{n} كمان»), `rd.category` («القسم»), `rd.allCats`, `rd.product`, `rd.close`, `rd.loading`, `rd.saving`, `rd.picCant`, `rd.none`, `rd.clear`, `rd.f.none`, `rd.st.live/paused/none`, `rd.code`, `rd.pickAll`, `rd.picked`, `rd.pick.showShort`, `apv.notePh`, `rd.unpick`, `rd.undo`, `rd.undone`, `rd.askTeam`, `rd.teamLine`, `rd.tagWaitMine`, `rd.tagWaitTeam`, `rd.waitTeam.*`, `rd.waitMine.*`, `rd.myRequests`, `ap.waitingHere`, `rd.settingName`, `apv.withdraw`, `apv.changedSince`, `apv.approve`, `apv.reject`, `up.why.inkClash`, `pm.proc.*`, `dp.licensed.draft`, `dp.noProducts`, `cart.blocked`, `cart.remove`, `checkout.blocked*`, `checkout.blockedGo`, server `tooManyMine`, `approvalDecidedBy`, `approvalWithdrawn`, `noPermission`, `notFound`.

**3.5 Category screen, product side (S8, S9)**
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

**3.6 Many at once, filters, entries (S10, S11)**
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

**3.7 Approvals (S12).** Labels: `da.ap.one` “Products of a ready design: {name}” «منتجات تصميم جاهز: {name}»; `da.ap.many` “Products of {what}” «منتجات {what}» ({what} is `rd.n.*`); `da.ap.subject` “Products of a category: {name}” «منتجات قسم: {name}». Table fields: `da.apf.design` “Design” «التصميم»; `da.apf.designs` “Designs” «التصميمات»; `da.apf.subject` “Category” «القسم»; `da.apf.added` “Added” «اتضاف»; `da.apf.removed` “Removed” «اتشال»; `da.apf.colours` “Colours” «الألوان»; `da.apf.cats` “Categories” «الأقسام»; `da.apf.result` “Result” «النتيجة»; `da.apf.warn` “Warnings” «تحذيرات»; (`da.apf.n` dropped: a long list shows 6 names then `rd.more`.)
**3.8 Customer (S13).** `da.c.notOn` “This design isn't offered on {product}. Pick one of the products below.” «التصميم ده مش معروض على {product}. اختار منتج من اللي تحت.»; `da.c.cartReason` “This design is no longer offered on this product.” «التصميم ده مبقاش معروض على المنتج ده.»; `da.c.colourReason` “This design is no longer offered in this colour on this product.” «التصميم ده مبقاش معروض باللون ده على المنتج ده.»; `da.c.changeProduct` “Change the product” «غيّر المنتج» (also the cart item's first button); `da.c.changeColour` “Change the colour” «غيّر اللون»; `da.c.savedReason` “Your design is kept here. Pick another product to order it.” «تصميمك محفوظ هنا. اختار منتج تاني عشان تطلبه.»

**3.9 Plurals** (four Arabic forms each, `.one/.two/.few/.many`; lists are joined with the site's «،», never «·»): `da.chg`, `da.sb.effect`, `da.sum.result`, `da.sum.resultD`, `da.pr.shown`, `da.pr.join`, `da.pr.stay` above, and every `{what}` that is a `rd.n.*` or `rd.p.*` phrase.

**3.11 Sentences the pictures must show (each with its right form)**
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

**3.10 Server words** (`src/i18n.js`, new; `designChanged` already exists in `src/i18n.js` with another meaning, so this one is `designListChanged`): `designNotOnProduct` “This design isn't offered on this product.” «التصميم ده مش معروض على المنتج ده.»; `designNotOnColour` “This design isn't offered in this colour on this product.” «التصميم ده مش معروض باللون ده على المنتج ده.»; `designLocked` “This design is drawn for one shape: it can't go on this product.” «التصميم ده مرسوم لشكل واحد: ما ينفعش يتحط على المنتج ده.»; `productTakesOwnOnly` “This product takes only its own designs.” «المنتج ده بياخد تصميماته هو بس.»; `colourNeeded` “Keep at least one colour, or turn the product off.” «سيب لون واحد على الأقل، أو شيل المنتج.»; `designListChanged` “Someone changed this design. Open it again.” «حد غيّر التصميم ده. افتحه تاني.»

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
| da.sb.effect.one / two / few / many | With this category it is on 1 product instead of {a}: {list} / on 2 products instead of {a}: {list} / on {b} products instead of {a}: {list} / on {b} products instead of {a}: {list} | بالقسم ده هيبقى على منتج واحد بدل {a}: {list} / على منتجين بدل {a}: {list} / على {b} منتجات بدل {a}: {list} / على {b} منتج بدل {a}: {list} |
| da.sum.title | This will change | الحاجات اللي هتتغيّر |
| da.sum.added | Added ({n}) | اتضاف ({n}) |
| da.sum.removed | Removed ({n}) | اتشال ({n}) |
| da.sum.colours | Colours | الألوان |
| da.sum.cats | Categories | الأقسام |
| da.sum.warn | Warnings | تحذيرات |
| da.sum.result.one / two / few / many | From {a} to 1 product / From {a} to 2 products / From {a} to {b} products / From {a} to {b} products | من {a} لمنتج واحد / من {a} لمنتجين / من {a} لـ{b} منتجات / من {a} لـ{b} منتج |
| da.sum.resultD.one / two / few / many | From {a} to 1 design / From {a} to 2 designs / From {a} to {b} designs / From {a} to {b} designs | من {a} لتصميم واحد / من {a} لتصميمين / من {a} لـ{b} تصميمات / من {a} لـ{b} تصميم |
| da.sum.back | Go back | ارجع |

