# Discover and choose: audit of the home page, header, search, product pages and ready designs

Scope: home, header and its chips row, header search, product pages (mug, T-shirt, calligraphy board), ready-designs
page, one ready design's page. Phone Arabic (360 x 740) first, then phone English, then desktop (1366 x 800).

How to read the evidence:

- `before/…` and `before-prepay/…` are the lab's pictures (LAB/before, LAB/before-prepay). "Slice 1" is the leftmost
  column of a phone sheet. `y=` is the distance from the top of the page in px; one phone screen is 740 px.
- `x/…` are extra pictures I drew: folder `LAB/audit/discover-shots/`. `x/crops/…` are enlarged cut-outs of the lab's
  pictures. Measurements are in `x/extra-notes.json` and `x/extra2-notes.json` (scripts `extra.js`, `extra2.js`,
  `extra3.js`, all run through the browser lock; `data.js`, `data2.js` read the local shop's lists without a browser).
- Shop facts used (from the local shop's own lists): 119 products in 11 categories (home 28, business 23, laser 17,
  gifts and occasions 16, apparel 13, accessories 5, school 5, textiles 5, stationery 3, kids' books 2, photo prints 2);
  607 ready designs in 33 themes (32 with designs); shipping 75 EGP, free from 1,500 EGP, express +100 EGP,
  second printed side +100 EGP.
- "Sure" = seen in a picture or in the code. "Inferred" = my reading of what a customer would do; marked where it applies.

---

## 1. Journeys as they are today (phone, Arabic)

### Journey (a): "I want a mug with a ready Christmas design", home page to "added to cart"

The route the pages signpost (ready designs first):

| # | Screen | What she has to notice or decide | Taps | Vertical scroll | Where she can get lost | Picture |
|---|---|---|---|---|---|---|
| 1 | Home, first screen (page is 6,284 px = 8.5 screens) | Decision 1: "تسوّق كل المنتجات" or "تصميمات جاهزة" (white button at y≈440-490, or the 2nd chip in the header) | 1 | 0 | Nothing on the screen says Christmas, although the designs page already treats 1 Nov to 7 Jan as the season. The magnifier is the other obvious door, and it is a dead end (see D1). A "مجات" chip exists but is off-screen to the left with no cue (D7). | `x/crops/home.ar.fold.png`; `before/home.m360.ar.sheet1.png` slice 1 |
| 2 | Ready designs, top (4,089 px = 5.5 screens, 24 of 607 shown) | Title, two-line intro, search box, "اعرض التصميمات على: كل المنتجات", one row of theme chips, "٦٠٧ تصميمات"; first cards start at y=473 and are two Christmas *greeting cards* "يبدأ من ٦٠ ج.م.". Decision 2: narrow by theme, by product or by typing. Decision 3: which product in the list. | 3 (open the product list, pick "مج سيراميك", tap "الكريسماس") | 0 | Theme first: "الكريسماس" is the 13th of 33 chips, about 720 px to the left, no fade (2 to 3 sideways swipes). Product first: it becomes the 4th chip and is in view. The product list is the phone's own picker with 101 products in 9 groups. Typing "مج كريسماس" in this page's box returns one greeting card (D6). | `before/designs.m360.ar.sheet1.png` slice 1; `x/x-designs-q-mug-christmas.m360.ar.png` |
| 3 | Filtered list: "٣٢ تصميم على مج سيراميك" (24 shown, then "اعرض تصميمات أكتر (فاضل ٨)") | Decision 4: which design. Cards: the mug, a two-line name, "يبدأ من ٢٥٠ ج.م.", "الكريسماس" repeated on every card. | 1 | about 1.3 screens to compare the first 8 (rows are 298 px); 4.1 screens for the first 24 | Names are near-identical ("شجرتين كريسماس بفيونكات كاروهات / بالهولي والكاروهات / بفيونكات كبيرة / خضرا ومربعات"). Pictures are drawn on the phone one at a time; undrawn ones are empty grey boxes. | `x/x-designs-christmas-mug.m360.ar.png` |
| 4 | The design's page (1,413 px = 1.9 screens) | First screen: picture, theme link, name, a strip of 29 products (mug already chosen). Below: colour (white only), size "٣٢٥ مل" chosen / "٤٤٠ مل +٦٠ ج.م.", price ٢٥٠ at y=980, "أضف إلى السلة" at y=1,029. Decision 5: size. Decision 6: add, or edit first. | 1 | 0.5 screen (the button is not on the first screen) | The button she came for is out of sight on arrival. The product strip invites choosing again. Shipping (75 EGP) is not mentioned until the cart. | `before/design.m360.ar.sheet1.png` |
| 5 | Cart | Done. | | | | `before/cart.m360.ar.sheet1.png` |

**Totals (a): 6 taps, plus 0 to 3 sideways swipes and scrolling inside the phone's product picker; about 1.8 screens
of vertical scrolling (0.6 at the very least, 4.6 if she looks through the first 24 designs); 6 decisions; 4 pages.**

Other doors and what happens behind them:

- **Search first (inferred to be common for a seasonal need).** Magnifier, type "كريسماس": "مالقيناش حاجة بالاسم ده.",
  then four best-sellers and three unrelated designs (بحبك, ست الحبايب, عيد ميلاد سعيد) and a link to all designs that
  drops her word (`x/x-header-search-christmas.m360.ar.png`). "مج كريسماس" also finds nothing. 36 Christmas designs exist.
- **Product first.** "تسوّق كل المنتجات" (1 tap, the page jumps 5.3 screens), scroll 0.7 screen to the mug (6th card),
  "التفاصيل" (1; the red "ابدأ التصميم" on the same card opens an empty editor, the wrong door for this goal), on the mug
  page scroll about 1.5 screens to the first ready designs (heading at y=1,144, a 261-px cloud of theme chips, first
  card at y=1,500), optional "الكريسماس" chip (1), "اطلبه كده" (1), design page, scroll 0.5, "أضف إلى السلة" (1).
  5 to 6 taps, about 2.7 screens, 6 decisions, 5 pages.

### Journey (b): "I want my own T-shirt, I don't know where to start", home page to the editor opening

| # | Screen | What she has to notice or decide | Taps | Vertical scroll | Where she can get lost | Picture |
|---|---|---|---|---|---|---|
| 1 | Home, first screen | Decision 1: which of the two buttons. She wants her own, so "تسوّق كل المنتجات". | 1 | 0 | The page jumps 3,896 px (5.3 screens) on its own. Everything written for her is skipped: "إزاي بتشتغل" (y=980) and the tile "مش عارف تبدأ منين؟ اختار تصميم جاهز" (y≈1,590). A "تيشيرتات" chip exists in the header but is off-screen. | `x/crops/home.ar.fold.png` |
| 2 | "كل المنتجات" (y=4,014): heading, "الأسعار تشمل الطباعة على وجه واحد", a second search box, 4 of 12 category chips, first row of cards | "تيشيرت كلاسيك، يبدأ من ٤٥٠ ج.م." is the first card. Decision 2: this T-shirt (a search for "تيشيرت" lists 6 products). Decision 3: "ابدأ التصميم" (red) or "التفاصيل" (white). | 1 | 0 | The red button skips the product page: its 7 colours, sizes S to 3XL (2XL +50, 3XL +75), size guide, embroidery (+150) and 141 ready designs are never seen. | `x/x-home-after-shopall.m360.ar.png` |
| 3 | Editor, white classic T-shirt, empty: "ابدأ تصميمك: اكتب هنا، أو اختار أداة"; bottom bar "٤٥٠ ج.م. · أبيض، اختار المقاس · أضف إلى السلة" | End of the journey. | | | A customer who "doesn't know where to start" is handed an empty canvas two taps in. (What the editor does next is the editor specialist's area.) | `x/x-editor-from-card.m360.ar.png` |

**Totals (b): 2 taps, 0 screens scrolled by hand (one automatic jump of 5.3 screens), 3 decisions, 2 pages.**

Careful variant ("التفاصيل" instead): product page, first screen shows only the photo and the name; scroll 0.7 screen
to the three ways to start (y=914 to 1,232), decide colour and way (scratch / embroidery / ready design), tap "صمّم من
الصفر". 3 taps, 0.7 screen, 5 decisions, 3 pages (`before/product-tshirt.m360.ar.sheet1.png`).

Reading: journey (b) is short, almost too short; journey (a) is where customers are lost, mostly in search and filters.

---

## 2. Findings, most harmful first

### D1. The search on every page only knows products, and says "nothing found" for themes · HIGH
- **Page:** header search (all pages), and the home page's full results.
- **What is wrong:** the dropdown searches the 119 products only. A theme word ("كريسماس", "مج كريسماس") gets
  "مالقيناش حاجة بالاسم ده.", four best-sellers, three unrelated ready designs and "شوف كل التصميمات الجاهزة" that
  goes to `/designs` without her word. Pressing Enter gives a second "nothing" page whose red button is "امسح البحث";
  the useful one ("دوّر على «كريسماس» في التصميمات الجاهزة") is the white, two-line one. When products are found, at
  most 5 show and there is no "see all" line ("تيشيرت": 5 of 6; "مج": 5 of 13). On `/designs` the header box (products)
  sits right above the page's own box (designs): two boxes, two different reaches.
- **What the customer loses:** she concludes the shop has no Christmas (or birthday, Ramadan, football…) items, while
  36 Christmas designs exist. With about 600 designs, themes are how people search.
- **Evidence:** `x/x-header-search-christmas.m360.ar.png` (whole picture); `x/x-home-q-christmas.m360.ar.png`;
  `x/x-header-search-tshirt.m360.ar.png`; code `public/js/site-search.js` lines 383-397 and 430-436. Sure.
- **Fix idea:** one search with two groups in the dropdown: "منتجات" (as now) and "تصميمات جاهزة" (3 best matches with
  pictures and "شوف الـ٣٦ تصميم لـ«كريسماس» ←" to `/designs?q=…`); a "شوف كل النتايج (١٣)" line; never "nothing found"
  while either group has results; on the no-result page make the design search the main button and show its count.
- **Effort:** medium (the design search exists in `designs.js`; it needs the design list, or a small search answer from
  the server, in the header).
- **Owner rules:** none touched.

### D2. 119 products with no way to browse by category until 5.4 screens down · HIGH
- **Page:** home (phone), "كل المنتجات".
- **What is wrong:** the only category control is a row of chips at about y=4,160 of 6,284. It shows 4 of 12 chips; the row
  is 1,188 px wide for a 328-px window. Order is not by size or demand: "أدوات مكتبية" (3 products) is 5th, "للأعمال"
  (23) is 8th, "حفر وقص ليزر" (17) is last, about 860 px off-screen. The list shows 8 products, then "اعرض كل المنتجات
  (١١٩)" lists all 119 at once: 20,040 px = 27 screens (the page becomes 24,957 px). One category of 28 ("المنزل") is
  6.5 screens. The chips and the search box do not stay in view, so changing category means scrolling all the way back.
  The hero's main button and the header's "المنتجات" chip both throw the customer to this list in catalogue order.
- **What the customer loses:** no overview of what the shop sells; whole families (laser, business, home textiles)
  are found only by swiping a chip row or by searching for a word she has to know.
- **Evidence:** `before/home.m360.ar.sheet1.png` slice 3 bottom and slice 4; `x/x-home-after-shopall.m360.ar.png`;
  `x/x-home-cat-home.m360.ar.png`; numbers in `x/extra-notes.json` (`home.cats`, `catHomeAll`, `allShown`). Sure.
- **Fix idea:** (1) a "تسوّق حسب القسم" block high on the home page: 11 picture tiles with the product count, using the
  shop's own photos; (2) the chips and search stick under the header while the list is on screen, biggest categories
  first; (3) "show more" in steps of 24 instead of all 119; (4) optionally a real catalogue page (`/products?cat=…`)
  instead of an anchor on the home page.
- **Effort:** medium (large with a separate catalogue page).
- **Owner rules:** cards keep their two buttons (not changed). The home rows were redone on 27 Nov; this adds to them.

### D3. Product page: nothing to act on in the first screen, and no action that stays · HIGH
- **Page:** product (phone).
- **What is wrong:** the photo (328 px square) and its thumbnails fill the first screen. The name is at y=600, the
  price at y=723 (the bottom edge of a 740 screen), the ways to start at y=891 to 1,114 (mug) or 914 to 1,232
  (T-shirt). The page is 7.7 to 7.9 screens long (24 ready designs, 2 per row); once she scrolls into them, "design it
  yourself" is gone and there is no bar that stays.
- **What the customer loses:** she does not see what to do without scrolling, and loses it again while browsing.
- **Evidence:** `before/product-mug.m360.ar.sheet1.png` slice 1; `x/crops/mug.ar.info.png`; `x/extra-notes.json`
  (`product_mug`, `product_tshirt`). Sure.
- **Fix idea:** name and price directly under a shorter photo (4:3, swipe between views); a bottom bar that stays with
  the two starts ("صمّم بنفسك" · "تصميمات جاهزة (١٠٦)"), as the editor already keeps its price and button in view.
- **Effort:** medium.
- **Owner rules:** none (this is the product page, not the product cards).

### D4. The first 2.3 screens of the home page explain the service before showing one product or price · HIGH
- **Page:** home (phone).
- **What is wrong:** hero (to y=753), four points (781), "إزاي بتشتغل" (980 to 1,338), three picture tiles (1,368),
  and only then the first product row (1,721; first product photo at about y=1,790, first price at about y=2,040,
  which is 2.8 screens down). No price in the first two screens. The
  first row then opens with "ستيكر لف UV DTF لكوباية إزاز ١٦ أونصة" and a 1,500 EGP wooden board; the T-shirt (450) and
  the mug (250) are 5th and 6th in that row, two swipes away. In 5 seconds a newcomer gets "design, print" (clear) but
  not "what exactly, and from how much".
- **What the customer loses:** the quickest reassurance a shop can give, a familiar product with a price she can afford.
- **Evidence:** `before/home.m360.ar.sheet1.png` slices 1-2; `x/crops/home.ar.rows.png`; code `public/index.html`
  line 610 (four new products first, then best-sellers). Sure; the 5-second reading is inferred.
- **Fix idea:** put T-shirt, mug, hoodie and cards first in the first row, new products after; add one price anchor to
  the hero using existing prices ("تيشيرت بتصميمك من ٤٥٠ ج.م."); on phones show "إزاي بتشتغل" as one line of three
  numbered words that opens on tap (saves about 250 px).
- **Effort:** small.
- **Owner rules:** the place of "إزاي بتشتغل" right after the points was the owner's OK on 27 Nov (code comment,
  `index.html` line 97): keep the place, only make it shorter; ask before moving it.

### D5. "يبدأ من" everywhere, but what adds to the price is not said where she chooses; shipping first appears in the cart · HIGH
- **Page:** home, product, ready designs, design.
- **What is wrong:** none of these pages mention shipping (75 EGP), free shipping from 1,500 EGP, or that the second
  side costs +100. The line shown everywhere, "⚡ توصيل سريع خلال يومين عمل", is the dearer option (+100, 175 in the cart);
  the ordinary 5 business days is not said today (the launch tiles do say "أو ٥ أيام للعادي", still without the cost).
  The product page lists sizes without their extras ("المقاسات: ٣٢٥ مل، ٤٤٠ مل"; S to 3XL), although 440 ml is +60,
  2XL +50 and 3XL +75; those appear only on the design page and in the editor. "الأسعار تشمل الطباعة على وجه واحد" is
  said once, 5.4 screens down the home page.
- **What the customer loses:** a 250 EGP mug becomes 325 in the cart (+30 %). Surprise costs at the last step are a
  well-known reason to leave; with prepayment only there is no "I'll see at the door" cushion. (Effect inferred.)
- **Evidence:** `x/crops/mug.ar.info.png`; `before/checkout.m360.ar.sheet1.png` slice 2 (the delivery cards and "فاضل
  ٩٥٠ ج.م. وياخد طلبك شحن مجاني"); `product.js` lines 228-246; no shipping text in `index.html`, `product.js`,
  `design.js`, `designs.js`. Sure.
- **Fix idea:** one small line under the price on product and design pages: "الشحن ٧٥ ج.م. · مجاني من ١٬٥٠٠ ج.م. · عادي ٥
  أيام عمل، سريع يومين (+١٠٠)"; size extras next to the sizes; "السعر لوجه واحد، الوجه التاني +١٠٠". All numbers come
  from the shop's settings, as the cart already reads them.
- **Effort:** small.
- **Owner rules:** uses only facts the shop already shows; nothing depends on cash on delivery.

### D6. On the designs page, "مج كريسماس" finds one greeting card instead of the 32 Christmas designs for the mug · MEDIUM
- **Page:** ready designs.
- **What is wrong:** the page only treats a product word as "show on this product" when no design matches all the
  words. One card ("كارت كريسماس سعيد (كوباية هوت شوكليت)") matches both, so the answer is "تصميم واحد": a 60 EGP card.
- **What the customer loses:** the most natural wording of journey (a) gives a wrong, single result.
- **Evidence:** `x/x-designs-q-mug-christmas.m360.ar.png`; `designs.js` lines 421-430; counts in
  `x/extra2-notes.json` ("كريسماس" alone: 36). Sure.
- **Fix idea:** when the words include a product, always offer the split above the results ("٣٢ تصميم كريسماس على مج
  سيراميك ←"), or prefer it when it finds more.
- **Effort:** small.
- **Owner rules:** none.

### D7. Header on a phone: three of the six chips are hidden with no cue, and none of them is a category · MEDIUM
- **Page:** header (phone, all pages).
- **What is wrong:** the chips are المنتجات, تصميمات جاهزة, طباعة صور, كتب الأطفال, تيشيرتات, مجات. At 360 px the first
  three fit exactly (the third ends 4 px from the edge), so nothing looks cut and nothing fades: the other three are
  invisible. (At 412 px a cut chip gives the cue; in English too.) The row mixes two sections, two special services
  and two single products, and offers none of the 11 categories. "المنتجات" is dark on the home page even at the top,
  and tapping it jumps 5.3 screens. On a product page the row is scrolled to its far end, so "المنتجات" and "تصميمات
  جاهزة" are gone. The header is 111 px and stays: 15 % of the screen. "السلة" is a grey word, the faintest item in the bar.
- **What the customer loses:** the one permanent navigation shows half of itself and no map of the shop.
- **Evidence:** `x/crops/home.ar.header.png`; `before/product-mug.m360.ar.sheet1.png` (top of slice 1);
  `x/x-home-fold.px7.ar.png`; `x/extra-notes.json` (`home.navChips`: row 668 px in a 360 window). Sure.
- **Fix idea:** make the row a map: "كل الأقسام" (opens a sheet with the 11 categories and counts), "تصميمات جاهزة", then
  the biggest categories; the same end fade the home category row already has; the chips row slides away on scroll
  down and returns on scroll up (gives back 55 px); a cart icon with the count.
- **Effort:** medium.
- **Owner rules:** chips stay 44 px. The owner accepted this header height on 26 Nov; hiding the row while scrolling
  does not change it at rest.

### D8. Ready designs: 32 themes in one swipe row, chips under thumb size, and a 101-line product list · MEDIUM
- **Page:** ready designs (phone).
- **What is wrong:** the theme row (33 chips with "الكل") is 3,246 px wide (9 screen widths), has no fade, and its
  chips are 37 px tall (the rule is 44). Order is fixed: "رمضان" is the 2nd theme in late November, "الكريسماس" the
  12th, although the page already puts two Christmas designs first in season (`designs.js` line 340). The product
  filter is the phone's own picker with 101 products. The first design starts at y=473, after the title, intro,
  search, filter and chips. Cards do not say which product the price is for (a design shown on shorts says "يبدأ من
  ٤٥٠ ج.م."). While a search is on, every chip stays, including themes with no result (`designs.js` line 435).
- **What the customer loses:** time; most themes are never seen.
- **Evidence:** `before/designs.m360.ar.sheet1.png` slice 1; `x/x-designs-q-birthday.m360.ar.png`;
  `x/extra-notes.json` (`designs`). Sure.
- **Fix idea:** 44 px chips with the fade; seasonal and occasion themes first (the season rule exists); a "كل المواضيع"
  button that opens every theme as a grid with counts; replace the picker with six picture chips (تيشيرت، مج، هودي، كارت،
  شنطة، خدادية) plus "منتج تاني…"; hide chips with no result during a search.
- **Effort:** medium.
- **Owner rules:** brings these chips up to the 44 px rule.

### D9. One ready design's page: "أضف إلى السلة" is a screen and a half down · MEDIUM
- **Page:** design (phone).
- **What is wrong:** the button is at y=1,029 (mug) and y=1,129 (T-shirt); the price sits under the options at y=980.
  The product strip has 29 products with 11 px labels (`styles.css` line 698). On the T-shirt the 7th colour drops alone
  to a second line and the sizes take two lines. "اطلبه كده" on the product page promises an order and opens this
  second choosing page.
- **What the customer loses:** the price and the button are not visible when she arrives or while she picks a size.
- **Evidence:** `before/design.m360.ar.sheet1.png`; `x/x-design-tshirt.m360.ar.png`; `x/x-design-tshirt-sizeask.m360.ar.png`
  (the size question itself is good). Sure.
- **Fix idea:** a bottom bar that stays (price + the add button), as in the editor; picture no taller than about 45 %
  of the screen; when she comes from a product page, fold the product strip to "على: مج سيراميك · غيّر".
- **Effort:** medium.
- **Owner rules:** at launch keep the guarantee line beside the button (rule 4). Nothing depends on cash on delivery.

### D10. Ready designs on a product page: a 261-px cloud of chips, no search, a third pattern for the same control · MEDIUM
- **Page:** product (phone).
- **What is wrong:** 16 theme chips wrap into 6 lines (261 px, 35 % of a screen) before the first design; they are 37 px
  tall. Tapping "اختار تصميم جاهز" lands on a screen that is mostly chips. There is no search inside 106 (mug) or 141
  (T-shirt) designs. The same control behaves three ways: home (one row, fade, 44 px), designs page (one row, no fade,
  37 px), product page (wrapped, 37 px). The mug has no "عيد ميلاد", "حب", "رمضان" or "العيلة" themes (for example "بحبك"
  is offered on the couple mugs, not this mug) and the page gives no pointer to where those are. On the calligraphy
  board the row is "الكل" plus one theme, which filters nothing.
- **Evidence:** `x/x-product-mug-after-ready-tap.m360.ar.png`; `before/product-mug.m360.ar.sheet1.png` slice 1 bottom;
  `before/product-calligraphy.m360.ar.sheet1.png`; `x/extra-notes.json` (`product_mug.chipsH`). Sure; which themes a
  product gets is the shop's choice, I only report that the page does not explain it.
- **Fix idea:** the home page's row (one line, fade, 44 px) everywhere; a small "دوّر في تصميمات المج" box; hide the row
  when there is one theme; at the end "مواضيع تانية على منتجات تانية ←" to the designs page.
- **Effort:** small to medium.
- **Owner rules:** brings these chips up to the 44 px rule. Two designs per row stays (done today).

### D11. "شوف الكل" on a home row opens a list without most of what the row showed · MEDIUM
- **Page:** home.
- **What is wrong:** "هدايا بتفرّح" shows 21 products; its "شوف الكل" opens "هدايا ومناسبات", where only 5 of them are
  (the mugs, name art and engraved gifts live under المنزل and ليزر). "كروت تتحفظ": 5 of 8, and it opens the same
  category as the gifts row. "البس تصميمك": 7 of 9.
- **What the customer loses:** the magic mug she just saw under gifts is not in "all gifts".
- **Evidence:** `public/index.html` lines 611-614 against the product list (`x/data2.js` output); rows in
  `before/home.m360.ar.sheet1.png` slices 2-3. Sure.
- **Fix idea:** "شوف الكل" opens the same set as the row (products already carry occasions), or the button names its
  real target ("قسم هدايا ومناسبات ←").
- **Effort:** small to medium.
- **Owner rules:** none.

### D12. At launch the product page has no reassurance: no ways to pay, no guarantee · MEDIUM
- **Page:** product; also ready designs.
- **What is wrong:** with launch wording the home page has four points (pay in advance, 7-day guarantee, delivery days,
  proof) and the design page has the guarantee line under the button. The product page, where she decides, has only the
  express-delivery pill; `product.html` has no launch element at all.
- **What the customer loses:** with prepayment only, the doubt "what if it comes out wrong?" is unanswered at the
  moment it arises. (Inferred.)
- **Evidence:** `x/crops/mug.prepay.info.png` against `x/crops/design.prepay.buy.png` and
  `x/crops/home.prepay.trust.png`; `public/product.html` lines 78-119. Sure.
- **Fix idea:** a three-item strip under the price, shown with the launch switch: "كارت، فودافون كاش، إنستاباي" · "ضمان ٧
  أيام ←" (to the guarantee page) · "بتشوف شكل المطبوع قبل ما نطبع".
- **Effort:** small.
- **Owner rules:** follows rules 3 and 4 as written; no cash on delivery.

### D13. While the lists load, pages are blank, then jump · MEDIUM
- **Page:** home, product, ready designs.
- **What is wrong:** home: hero words without the photo, and the page is 2,369 px tall, then grows to 6,284 when the
  product list arrives (tiles and five rows appear above what she may be reading). Product page: empty between header
  and footer. Designs page: title, search and an empty filter box. No spinner, no placeholder cards. Product and design
  pages wait for the whole product list (379 KB) and the whole design library (416 KB); that is about 63 + 60 KB if
  the server compresses them (the local copy does not; I could not check the live server). Ready-design pictures are
  drawn on the phone one at a time; undrawn ones are empty boxes.
- **Evidence:** `x/x-home-loading.m360.ar.png`, `x/x-product-loading.m360.ar.png`, `x/x-designs-loading.m360.ar.png`
  (lists held back 6 s on purpose); empty cards in `before/designs.m360.ar.sheet1.png` slice 2 bottom. Sure about the
  states; how long they last on a real phone is not measured.
- **Fix idea:** placeholders with the final heights (hero photo box, row and card outlines, product photo and title
  lines), a soft shimmer on undrawn design cards; let the product page paint its photo, name and price before the
  design library arrives.
- **Effort:** medium.
- **Owner rules:** none.

### D14. Arabic wording and right-to-left details · LOW to MEDIUM
- **Page:** several.
- "أضف إلى السلة" (design page, editor) is formal next to "اطلبه كده", "ضيف", "شوف الكل": use "ضيف للسلة" (rule 2).
- "بتشوف البروفة" (home point; "البروفة" is print-shop language): the FAQ already says it plainly, "هشوف التصميم قبل ما
  يتطبع؟". Suggest "بتشوف شكل المطبوع قبل ما نطبع".
- "صمّم من الصفر … على منتج فاضي" stresses emptiness to someone who does not know where to start: "صمّم بنفسك".
- Inside a category the button says "اعرض كل المنتجات (٢٨)", which reads like leaving the category: "اعرض الباقي (٢٠)".
- At 412 px the headline breaks as "صمّمها. اطبعها. وفرّح / بيها.", splitting the coloured phrase
  (`x/x-home-fold.px7.ar.png`); keep "وفرّح بيها." on one line.
- Design names read like file labels: 180 of 607 Arabic names carry brackets or a colon ("كارت كريسماس سعيد (صندوق
  بريد أحمر)", "مش كسلان، أنا في وضع توفير الطاقة (كسلان)"), up to 62 characters, three lines on a card. Short display
  names; keep the long ones for search.
- "إزاي بتشتغل" as a heading can be read as "how do you work?"; "بنشتغل إزاي؟" or "إزاي تطلب؟" is clearer. (My judgement;
  a native reader should confirm.)
- Right: arrows and "→ كل المنتجات" point the correct way, prices and counts use Arabic digits, no sideways scroll on
  any of my pages, and «محل» appears nowhere in the customer texts (`i18n.js`).
- **Effort:** small. **Owner rules:** rule 2. Paper sizes are not touched.

### D15. Controls still under 44 px on these pages · LOW to MEDIUM (owner rule 1)
- Theme chips on the designs page and on product pages: 37 px. Design page: "كبّر على التصميم" and "معاينة ثلاثية
  الأبعاد" 33 px, "عدّله في المحرر" 40 px, the theme link 24 px. Product page: "→ كل المنتجات" 24 px, "📏 دليل المقاسات"
  16 px tall (the link that matters most now that clothes are prepaid and made to order). Footer links 26 px.
- **Evidence:** `before/report.json` (`smallExamples` for designs, product-tshirt, design); `styles.css` has thumb rules
  for `#cats` and `#dp-sizes` but none for `#pp-cats` or `.design-cats`. The colour circles already have a larger
  invisible area. Sure for the chips; the report itself warns that some boxes have bigger tap areas.
- **Fix idea:** the same 44 px treatment already used on the home page. **Effort:** small. **Owner rules:** rule 1;
  the footer's content is not changed.

### D16. The red button on a product card opens an empty editor · LOW (no change to the cards proposed)
- **Page:** home, "كل المنتجات".
- The stronger of the two buttons skips the product page (journey b). In the rows above, the same product is a plain
  card that opens its page, so one product behaves two ways on one page. Each card is 306 px tall with its two 44 px
  buttons, which is what makes the full list 27 screens.
- **Evidence:** `x/x-home-after-shopall.m360.ar.png`; `index.html` lines 786-792.
- **Fix idea:** none on the card. The cure is around it: a product page that works on its first screen (D3) and
  categories that shorten the list (D2).
- **Owner rules:** touches "cards keep their two buttons": respected, nothing proposed against it.

### D17. English version · LOW
- On the product page the heading "Ready designs on this product" wraps to two lines and the help line under it is
  pulled up 6 px into it; they touch (`x/crops/mug.en.ready.png`; `product.html` line 125).
- The price line wraps with a dangling dot: "From EGP 250 Sizes: 11 oz (325 ml) · / 15 oz (440 ml)"
  (`before/product-mug.m360.en.sheet1.png` slice 1).
- Long literal names take three lines on cards ("UV DTF Wrap for a 16 oz Glass Can", "Tall panel: family name with a
  house (English)") (`before/home.m360.en.sheet1.png`, `before/designs.m360.en.sheet1.png`).
- Everything in D1 to D13 applies equally. English is plain and short as the owner asks, and mirrors correctly.
- **Effort:** small. **Owner rules:** none.

### D18. Desktop · LOW to MEDIUM
- The header has four links and a magnifier, no category menu for 119 products, about 450 px of empty bar, and no
  visible search box although there is room (`before/home.desk.ar.p1.png`).
- Home: the first product is at about y=1,300 (1.6 screens of 800). Each row shows 4.15 cards of 267 x 334 px, so five
  rows take about 2,600 px for 20 visible products (`before/home.desk.ar.p2.png`). "كل المنتجات" shows 8, then all 119
  at once; the FAQ is a narrow column with the left third of the page empty (`before/home.desk.ar.p4.png`).
- Product page: the photo is 537 x 645 px; ready designs begin below the first screen
  (`before/product-mug.desk.ar.p1.png`).
- The design page is good: everything, including the add button, is on the first screen (`before/design.desk.ar.p1.png`).
- **Fix idea:** a "المنتجات" menu with the 11 categories and counts; a search box in the bar; 5 to 6 squarer cards per
  row; a category column beside "كل المنتجات". **Effort:** medium. **Owner rules:** none.

### D19. "الأكثر طلبًا" and "اللي الناس بتطبعه دلوقتي" are fixed lists, not sales · LOW (owner's call)
- The badge and the row's subtitle come from two lists written in the page (`index.html` lines 604-610). The shop has
  not opened, so they state something not yet true. Suggest "الأشهر" or "اختياراتنا" until sales exist.
- **Effort:** small. **Owner rules:** in the spirit of rule 8 (no invented facts).

---

## 3. What works well and should be kept

- The hero's line and lead: "صمّمها. اطبعها. وفرّح بيها." plus the list of product kinds is clear and warm at 360 px.
- The lifestyle photos: consistent, real-looking, and the best asset on these pages.
- The product search itself is forgiving (spellings, plurals, both languages, colours, sizes, occasions): "هدية عيد
  ميلاد" finds the mug, T-shirt and cushion (`x/extra2-notes.json`).
- The ready-design page shows the design on the real product, with the size extras on the chips ("٤٤٠ مل +٦٠ ج.م.")
  and a clear "أنهي مقاس؟" sheet before adding clothes.
- Ready designs can be shown on a chosen product, and the count says so ("٣٢ تصميم على مج سيراميك").
- Coming back from a product or a design returns to the same place and the same filters (in the code on all three pages).
- The no-result state on the home page offers something to do (best-sellers, ready designs, the design search).
- The home category row's fade and its 44 px chips: the pattern to copy to the other chip rows.
- Launch wording is ready on the home page and the design page (ways to pay, 7-day guarantee, real delivery days).
- No sideways scroll on any of my pages in either language (`report.json`); mirroring is correct.

## 4. Top 5 opportunities for a redesign in this area

1. **One search for the whole shop**, products and ready designs together, with counts and never a false "nothing
   found" (D1, D6). Medium.
2. **A map of the shop**: category tiles high on the home page, a "كل الأقسام" entry in the header (phone sheet,
   desktop menu), and a list whose filters stay in view and load in steps (D2, D7, D18). Medium to large.
3. **Product and design pages that work on their first screen**: name and price up, a bar that stays with the
   action, and the launch reassurance (ways to pay, guarantee, shipping cost) beside the price (D3, D5, D9, D12). Medium.
4. **One theme-and-product filter for ready designs**, used the same way on the designs page and on product pages:
   one row, 44 px, season first, all themes one tap away, product as picture chips (D8, D10, D15). Medium.
5. **A home page that shows products and prices sooner**: familiar products first, a price anchor in the hero,
   "how it works" in one line on phones, rows whose "see all" matches the row, and placeholders while loading
   (D4, D11, D13). Small to medium.
