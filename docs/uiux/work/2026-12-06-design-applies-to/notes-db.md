# Notes, lot `db-` (#350): screens S8 to S13, Arabic at 360

UI designer, 6 Dec 2026. Mock only; nothing here is code for the site. Not committed. Only `mock/db-*` and this file were written.

## Re-shoot (one command)
```
S=/tmp/claude-0/s/813987471960/scratchpad/db        # scratch: env.sh with ADMIN_PASSWORD and MOCK_MGMT_PW (made-up, never in the repository)
bash docs/uiux/work/2026-12-06-design-applies-to/mock/db-serve.sh $S 4821       # local copy of the site on scratch data; makes the «الإدارة» account once
cd /home/user/test && . $S/env.sh && export NODE_PATH=/opt/node-tools/node_modules
node docs/uiux/work/2026-12-06-design-applies-to/mock/db-shoot.js [s8 s9 s10 s11 s12 s13]      # about 3 minutes; checks every picture, writes mock/db-measure.json
kill "$(cat $S/server.pid)"                                                      # stop it by its own number only
```
After a wording change in `ux-spec.md`: `node mock/db-words-build.js` (words from the spec's tables; it stops if a sentence quoted from the prose is no longer in the spec). After a data change: `NODE_PATH=<site packages>:/opt/node-tools/node_modules node mock/db-data-build.js` (the 69 products, 34 subjects, counts, read from `src/library.js` and `src/products.js`; `DB_DEPS` for the site's packages folder). The pages are today's real dashboard and shop pages (real stylesheets, Cairo, the library's 731 real designs and their real pictures); new parts are drawn over them by `db-parts.js` with `db.css` (the N1 to N7 of ds.md, same class names).

## Pictures (`img/`, Arabic, 360 wide, scale 2)
| File | Shows |
|---|---|
| `db-s8-ar-360-a-1`, `-a-2` | S8 list: «منتجات كل قسم», the intro, search, 34 subjects with counts («٦٧ تصميم» …), the licensed one with its own line |
| `db-s8-ar-360-b-1` to `-b-3` | S8 «رمضان»: 64 = 13 + 11 + 40; «معروض على ٢٨ منتج من ٦٩»; 8 folded groups, المنزل open (١٢ من ١٤, amber dot) with «نتيجة مكتب (ستاند)» ticked and the blue «هيظهر على ٢٢ تصميم»; the effect sentence + «شوف التصميمات اللي هتتأثر»; the summary card (اتضاف ١, ⚠ مش هتبان على ألوانه: تصميمين, ٤٠ قايمتها لوحدها, من ٢٧ لـ٢٨ منتج); footer «تغيير واحد» + «احفظ» + «سيب التغييرات» |
| `db-s9-ar-360-1` to `-3` | S9 «مج سيراميك» at the moment after «أطفال» is switched on: «٤١٢ تصميم جاهز معروض»; tag «٣٣ من ٣٣»; 33 rows (the licensed subject is not in the list), each = open area (name, «n من m», left arrow) + its own switch; «أطفال» «١٥ من ٢٩»; two lines «هينضم ١٥ تصميم.» and «تصميم واحد مش مناسب وهيفضل مقفول: ضيفه من التصميم نفسه.»; «تصميمات قايمتها لوحدها (٥)» with real pictures and codes; «ضيف تصميم»; footer «● تغيير واحد» |
| `db-s9b-ar-360-1`, `-2` (new) | S9b «كورة» on «مج سيراميك»: header ✕ + «تصميمات كورة على مج سيراميك», «١٧ من ٢٠ تصميم من القسم ده على المنتج ده», 20 real rows (tick, name, code, tag, ⚠): 17 ticked, «الكابتن» unticked with «اتشال يدوي», 2 greyed «⚠ مش هتبان على ألوانه»; footer «● تغيير واحد», «احفظ», «سيب التغييرات» (`-3` is an older cut of the same picture, unused) |
| `db-s9b-ar-360-sheet` (new, extra) | S9b's «احفظ»: sheet 6b «الحاجات اللي هتتغيّر»: «اتشال (١)» الكابتن, «من ١٨ لـ١٧ تصميم» |
| `db-s10-ar-360-a` | S10 list: the bar of ds.md §3 point 6 with 12 ticked, three buttons «المنتجات…» + «إيقاف مؤقت (١٢)» + «امسح (١٢)» (the 4 «كورة» tiles are visible and ticked; the other 8 are in other subjects) |
| `db-s10-ar-360-a-fold` | extra: a mixed selection (10 shown + 2 paused): four would show, so «⋯» (المزيد) opens the menu above the bar |
| `db-s10-ar-360-b-1`, `-b-2` | S10 sheet `da-sheet.is-full`: «منتجات ١٢ تصميم», «ضيف / شيل / الأقسام», search, 8 groups (المنزل open, «لوحة كانفاس (طولية)» ticked), footer «هيتغيّر ٧ تصميمات» / «٤ تصميمات عندهم أصلًا، تصميم واحد اتخطّى (شكل واحد)», «ضيف على ٧ تصميمات», «ارجع». (`db-s10-ar-360-b.png` is an older one-piece shot of the same sheet: superseded, I may not delete files.) |
| `db-s11-ar-360` | S11: chips slid to the new ones (معدّلة ٥٧, مش على أي منتج ٥٧, تعديلها مستني ١), the row «شوف منتجات كل قسم», tiles with the new line «على ٢٦ منتج» and tags: waiting + status + معدّلة; status + شكل واحد |
| `db-s11-ar-360-b` | extra: «رمضان» chosen: the row «رمضان: [٦٤ تصميم]. عدّل منتجاته» |
| `db-s12-ar-360-1` to `-3` | «الموافقات»: card A one design, B many designs (6 names then «+٦ كمان»), C a subject (with the ⚠ line), and D (extra): licence + forced warnings, colours row, «اتغير بعد ما الطلب ده اتبعت» |
| `db-s13-ar-360-a-1`, `-a-2` | S13 design page after the magic mug is off: the calm line `da.c.notOn`, the switcher without the magic mug, 4 colour dots |
| `db-s13-ar-360-b-1`, `-b-2` | S13 cart: the item with the shop's own «مش متاح للطلب دلوقتي», the reason, «غيّر المنتج» + «حذف»; checkout's line «فيه منتج مش متاح للطلب دلوقتي …» with «وريني» |

## Measured (script on every picture, in the page; `mock/db-measure.json`)
All 11 shots pass: `scrollWidth` = 360 on every one; no console error, no failed request; no clipped text; no word, name, tag or code broken across lines (the 33-character code `wb-superheroes-mental-health-pink` sits on its own full-width line so it fits); text at least 12 px (smallest in my parts 12 px, in the dashboard 13); every button, tick, switch, chip, row, «⋯» and link in my parts at least 44 px high and 44 wide (smallest measured 44); contrast at least 4.67 : 1 (S8b) on my parts, amber and red text only in `--tone-warn-ink` / the red ink pair, the accent only as `.link-btn` and the primary button (5.01); no `opacity` greying in my parts; right-to-left correct (ticks and names at the start, tags and chevrons at the end; chevron `‹` as today's «اليوم»).
| Picture | CSS height | Parts | Targets checked | Smallest target |
|---|---|---|---|---|
| s8-a / s8-b | 1737 / 2040 | 2 / 3 | 35 / 35 | 44 |
| s9 | 2860 | 3 | 43 | 44 |
| s10-a / fold / sheet | 860 / 860 / 1543 | 1 / 1 / 2 | 4 / 6 / 41 | 44 |
| s11 / s11-b | 1180 / 1180 | 1 / 1 | 4 / 4 | 44 |
| s12 | 2609 | 3 | 13 | 44 |
| s13-a / s13-b | 1401 / 2819 (two clips) | 2 / 2 | 0 / 3 | 44 |
Numbers on the pictures add up (the script stops otherwise): 13 + 11 + 40 = 64; 7 + 4 + 1 = 12; mug: the 34 subjects' «n من m» sum to 397 and total 731; 27 + 1 = 28 products, groups 7 + 12 + 1 + 1 + 4 + 0 + 3 + 0 = 28; 26 → 27 on card A. Counts of designs per subject, products per group and per subject are the shop's own data (`src/library.js`), not typed.

**Today's shop parts I did not touch and that miss the rules (S13a, found by the same script):** the product switcher's names are 11 px, the colour dots are 40 × 40, today's `.saved-state` badge is 11 px (I raised it to 12 in `db.css`; the build decides). Not part of this feature; for the build and QA.

## What I could not draw as written (closest drawn; nothing improvised silently)
1. **Product-group names** are the shop's real ones («هدايا ومناسبات», «طباعة صور»), read from the shop's own categories (ruling 4 a). The spec's table still says «مناسبات» and «صور»: the UX designer corrects it.
2. **The 34-row lists (S8a, S9) are cut into parts** (-1, -2, -3) at row boundaries, as the brief said (taller than 2,400 px at 2x).
3. **S8 summary.** The spec says «summary 6b» for the category; 6b is the other lot's. I drew the same summary parts (N4: title `da.sum.title`, اتضاف, ⚠ rows, result `da.sum.result`) inside the page below the effect sentence. No word for «٤٠ … قايمتها لوحدها» row other than `da.sj.own`; used it.
4. **S8 summary line** `da.d.on` («معروض على ٢٨ منتج من ٦٩») is a design-screen word; reused for the subject's list because nothing else says "n of 69". Needs a word if it should differ.
5. **Search words missing.** S8a's search has no placeholder in the spec: I used the shop's `rd.category` («القسم»). S8b/S10 use `da.d.search` («دوّر على منتج»).
6. **S9 «33 of 34».** The saved state is 33 of 34 subjects on; the picture's moment has «أطفال» just switched on, so the section tag says «٣٤ من ٣٤» and the footer «تغيير واحد». The counts line «٣٩٧ تصميم جاهز معروض» is the saved one (no key; sentence from the spec's prose). The section tag uses `da.d.groupOf` (no key for "subjects on").
7. **S9 «هينضم ١٥ تصميم. ١ مش مناسب …»** is the spec's sample sentence (singular); the table's key `da.pr.join` has only the plural form, so the sentence is quoted from the spec's prose. A key with a singular form is needed.
8. **Plural forms.** The spec's sample strings say «٧ تصميم», «٤ تصميم», «٧ تصميم»; ds.md rule 4 says four forms through `POD.plural`, so the pictures say «٧ تصميمات», «٤ تصميمات», «تصميم واحد», «تصميمين». The separator `POD.sep()` in Arabic is «،», not «·» (the spec's S10 line 2 used «·»).
9. **S10 «ضيفه عليهم كمان، مع التحذير» switch** and the 11 misfit rows (adding «ماوس باد كبير») are not drawn (the spec gives them in words only; the brief asked for the 12 = 7 + 4 + 1 moment). Also not drawn: «شيل» and «الأقسام» tabs' bodies, the empty/all-skipped/731/2000 states.
10. **S10a: only 4 of the 12 ticked tiles are in view** (the list shows 50 of 731; the tiles of the «كورة» subject are on screen, the other 8 are ticked in other subjects). The bar says 12. I moved the four ticked tiles to the top of the page's own list.
11. **Bulk bar with four buttons** is drawn as ds.md §3 says (fold into «⋯»); the menu's «اظهرهم (٢)» uses today's short form `rd.pick.showShort`. The menu's position is a picture only (build decides).
12. **S11 chips slide sideways** as today, so the picture shows the row slid to the end: the new three are visible, «الكل» and the others are off screen to the right. The licence chip (٠) is not drawn (shown only when > 0). Tags: «تعديل مستني موافقتك» is drawn (Management); a Catalogue person sees «تعديلك مستني الإدارة». Tiles of the design on no product («مش ظاهر على الموقع» + معدّلة) are not drawn: no design is on no product on today's data.
13. **S11 tile line** is «على ٢٦ منتج»: the spec gives `rd.p.*` («٢٦ منتج») and the word «على» from the sample; «على» is typed in the mock script, not a key.
14. **S11 row with a category chosen**: the sentence `da.e.subjectLine` has `{what}` in the middle; the count sits in a tag there, so the full stop follows the tag («رمضان: [٦٤ تصميم]. عدّل منتجاته»). Reads fine in the picture; the product line (`da.e.productLine`) is the same pattern, not drawn.
15. **S12 summary line.** The spec's «منتجات تصميم جاهز: جمل مضحكة…» names the subject; the design's name is «مش كسلان…» (جمل مضحكة is its subject). I put the design's name after the label. The spec's row «التصميم» «مش كسلان…» is drawn with the full name and the code. Head «who»: the role name «المنتجات والتصميمات» only (no person); the note field's placeholder therefore reads «ملاحظة لـالمنتجات والتصميمات» (today's pattern with a role).
16. **S12 licence warning «first and strongest»**: drawn first, same `.na-note.warn` look as the other (no stronger style exists in the system). The three asked cards are A, B, C; D is extra, to show warnings, colours and the changed-since mark.
17. **S13: «المنتج اللي اتشال» is the magic mug** (spec §6), not the plain mug of the brief's title. The cart button reads «حذف» because the real key `cart.remove` says «حذف», not the spec's «شيله». `da.c.cartReason` sits inside today's red `.cart-unavail` box (its look today) instead of a grey 13.5 px line; one change of mine: the two buttons under it (44 px) and «وريني» made 44 px. No «غيّر اللون» (13d), saved-designs (13e) or English picture (words only in the spec).
18. **Build points seen while drawing:** (a) `.na-panel-body` is a grid: a child with `overflow:hidden` (`.na-list`, `.na-card`) shrinks and overlaps the next one when the panel is short; needs `grid-auto-rows: max-content` (in `db.css`). (b) `--rd-live` (switch track) is defined only inside the library tab; panels need it too (set in `db.css`). (c) The cart's real item and today's «⋯» actions row are hidden in the picture for the blocked item (today it shows them under the box).

## Round 2 (ruling 4, 6 Dec 2026)
- a) Group names: the shop's real ones on S8b and S10b (read by `db-data-build.js` from the shop's categories).
- b) The fold arrow on a group head is lot `da-`'s own thin chevron (the SVG path `M6 9l6 6 6-6`, 18 px, stroke 2.4, `--ink-3`, turned 180° when open: copied from `da.css`), not a triangle.
- c) Row arrows point left in Arabic (S8a rows, the S11 row «شوف منتجات كل قسم», the extra S11-b row): an inline SVG (`M15 6l-6 6 6 6`), checked in the PNGs. **Drawn as it will be once #368 is fixed** (today's `.na-qline` glyph points right in Arabic); for the build: today's `.na-qline` must get the same arrow.
- d) Group tick rule (ruling 3 a): the check script now compares every group head's tick (`aria-checked`) with its count (a dash whenever 0 < a < b, a full tick only when a = b, empty at 0) on every picture: all groups pass (S8b 8, S10b 8).
- Re-shot all 11 pictures; all pass; every changed picture opened and looked at. Measurements as before: `scrollWidth` 360 everywhere, no console error, text at least 12 px, targets at least 44 px, no word or code broken. `db-s10-ar-360-b.png` kept, not used.

## Round 3 (rulings 5 and 6, final review; 6 Dec 2026)
Words rebuilt from the spec's tables (`db-words-build.js` now also checks the new sentences; the result lines `da.sum.result.*` / `resultD.*` take their four forms; plural forms come from `POD.pluralForm`).
- **A. S9:** 33 rows (the licensed subject has no switch and is not listed; its mug design stays under «تصميمات قايمتها لوحدها (٥)»). Each row = two separate 44 px targets: the open area (name, «n من m», left arrow; accessible name `da.pr.openSub`) and its switch. At the moment: tag «٣٣ من ٣٣», «أطفال» «١٥ من ٢٩», «٤١٢ تصميم جاهز معروض», both lines, footer «● تغيير واحد».
- **B. S9b new** (`db-s9b-ar-360-1`, `-2`, and the extra sheet): as the spec's S9b says. Sums checked by the script: 20 rows, 18 − 1 = 17 ticked, 2 greyed.
- **C. S13c:** the cart is made by the real page from two real items (the real design page adds «مج سحري» and «تيشيرت كلاسيك»). Only the shop's price answer is replaced (route in `db-shoot.js`): for the mug it says unavailable with `da.c.cartReason`; the other fields are a second real quote for the T-shirt alone, as the real server answers for an item it can't make. Everything else is today's page: badge, red box with the reason and today's hint, tick kept, «مختار ٢ من ٢», subtotal ٤٥٠ + shipping ٧٥ = total ٥٢٥ (the T-shirt's; the mug's ٣٥٠ is in none), the line «فيه منتج مش متاح للطلب دلوقتي…» + «وريني», the order button «تأكيد الطلب: ٥٢٥ ج.م.». The blocked item's buttons: «غيّر المنتج» (in place of «تعديل التصميم», first), «احفظه لبعدين», «حذف»; I removed today's «شارك» and «⋯» there (the spec lists three buttons: the spec writer should confirm that «شارك» goes too). No customer name, phone or address (the form is not in the pictures; its fields are empty). I hid the payment-way block and its «الدفع لسه مش متاح» notice: the local copy has no way to pay set up, it is not part of this feature.
- **D. Plurals** as §5.11: S8b «بتتغيّر ٢٢ تصميم، وتصميمين مش هيتغيّروا: مش هتبان على ألوانه» (the script stops if it differs from the spec's sentence), S12 C, S12 D «من ١ لـ٣ منتجات», S9 «هينضم ١٥ تصميم.», S9b result «من ١٨ لـ١٧ تصميم», S10 sentences, tiles «على ٢٦ منتج».
- **E. S11 tiles:** `sq-not-lazy` waiting + status; `ramadan-fanous` status + «معدّلة يدوي»; `cnc2-panel-alhamdulillah` status + «شكل واحد». The chip «معدّلة يدوي ٥٧» is whole in the picture (the row slides so it shows).
- **F. Digits:** Arabic-Indic inside product names on every picture («طقم كوستر (٤)», «بلوك نوت (٥٠ ورقة)»; `A3` stays).
- **G.** S12 note placeholder «ملاحظة للمنتجات والتصميمات (لو حابب)»; card D's mouse pad carries the licence line first (today's `.na-note.bad` look), then «شكلها مش مناسب للمنتج ده», then the forced line; sample dates «٥ ديسمبر»; S8a search «دوّر على قسم»; row ticks share the group tick's column (da.css values: 44 px hit, 24 px box, 12 px from the edge); sheets have the grabber (also the full one) and head padding as da.css; the live summary card's heading is a bold h2 (18 px, 700, as da-'s sheet title; the sheets themselves keep da-'s h3, copied as is).
- **Build fixes found:** the shoot script's viewport grew with the previous panel and left blank space under S9b: `grow()` now resets the height first (S9b is two parts now; `db-s9b-ar-360-3.png` is a stale file from before, kept, unused).

## What I looked at
Every final picture was opened and looked at; fixes after the first look: collapsed lists in the panels (18a), switches without track colour (18b), a code breaking across lines (S9), the bar's buttons out of order (S10), tiles not ticked (S10), the doubled «حذف» and the proof line in the cart (S13).
Not done: English, 1366, dark mode (not asked); Context7 not used (unreachable; nothing here depends on a library beyond `<dialog>.showModal()`, `position: fixed` and grid).
