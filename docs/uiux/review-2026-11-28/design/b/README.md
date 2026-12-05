# Direction B · «علامات القص» (Crop marks)

Folder: `LAB/design/b/`. Mock-up laid over the real pages with `revamp.css` + `revamp.js`, always with `--prepay`.

| What | Where |
|---|---|
| Required pictures (17 scenes) and `report.json` | `out/` |
| The three journeys walked with real taps, one picture per first screen, and the measurements | `journeys/` (`journey.json`) |
| Extra first screens the lab tool has no scene for (sheets, search, soft products, focus ring) | `extras/` |
| My scripts (`journey.js`, `extra.js`, `probe.js`, `crop.py`) and scratch crops (safe to delete) | `work/` |

---

## 1. The idea

**A real print shop with attitude: ink on paper white, and the logo's magenta corner marks used as the one
signature** (round the main photo, on whatever is selected, as the keyboard focus on a card, round the active
tab). **Built for speed on a phone: products and prices on the first screen, the shop's sections always under
the thumb in a bottom bar, and on every deciding page the main action fixed at the bottom of the screen.**

It speaks to young buyers, creators and small businesses first. It is kept quiet enough for gifts, wedding cards
and kids' pieces: magenta never fills a button or a box, it only marks corners, underlines links and colours one
line of the banner; everything else is black type on paper. `extras/x-designs-wedding`, `x-design-wedding`,
`x-design-kids` and `x-product-invitations` show it on soft products.

## 2. The system

### Colours

| Token | Hex | Use | Contrast |
|---|---|---|---|
| paper | `#FAFAF7` | page (the favicon's paper; answers V11) | |
| card | `#FFFFFF` | fields, cards, bars | |
| quiet panel | `#F3F1EB` | photo placeholders, "you pay now", the free-shipping line | |
| ink | `#231F20` (the logo's black) | text, **main buttons**, rules, selected chips, footer | 15.6:1 on paper, 16.3:1 on white; white on ink 16.3:1 |
| ink 2 | `#4A4546` | second text | 9.0:1 |
| quiet text | `#6B6667` | meta, hints, counts (replaces `#7b8394`, V1) | 5.4:1 on paper, 5.6:1 on white, 5.0:1 on the quiet panel |
| hairline | `#E3E0D9` | lines between things | decorative |
| control border | `#8A8586` | fields, unselected chips and option cards | 3.5:1 on paper, 3.6:1 on white (V8) |
| magenta | `#EC008C` (the logo's) | crop marks, link underlines, focus ring, the banner's third line and the three step numerals (40 px and up) | 4.1:1 on paper, 4.25:1 on white: marks and large type only |
| magenta dark | `#C4006F` | the only small magenta: cart count (white on it), "pick your size" | 5.9:1 |
| yellow | `#FFD400` | tags and the season strip, always with ink text | 11.4:1 |
| cyan | `#00AEEF` | one square in the banner's four-ink colour bar, decoration only | |
| green | `#0F6B3A` on `#EDF5EF` | guarantee, "ready to print", done | 6.6:1 on white, 5.9:1 on its tint (V7) |
| red | `#B3261E` | errors and "Remove" only | 6.5:1 |

The action colour is ink, so the orange-red that sat 12° from the error red and 48° from the logo is gone (V5).
Links are ink with a magenta underline. The WhatsApp button is ink on white (V7).

### Type

- Arabic: headings **Changa 700**, the banner line only **Lalezar**, text **Tajawal 400/700**.
  English: headings **Oswald 700** (banner in capitals), text **Montserrat 400/700**. All already self-hosted in
  `public/fonts/` and declared in `fonts.css`, which every shop page loads (V10: English now has its own faces).
- Scale (phone): 12.5 tags and bar labels · 13.5 meta · 14.5 secondary, chips, small buttons · 16 text, fields,
  buttons · 18 card and step titles · 22 section titles · 26 to 28 page titles · 40 banner (up to 72 on a
  computer). Text line height 1.6, headings 1.3, balanced wraps on headings. Bold is kept for headings, prices,
  names and buttons. The mock-up still uses a few in-between sizes (15, 15.5, 17): the build should snap them to
  this scale.
- Prices are set in Changa 700 at 16 px or more, so «٣٠٠ ج.م.» is no longer a row of small dots (V13).

### Shapes and parts (one of each, V4)

- **Radius** 4 on controls, 2 on photos, 6 on cards. No shadows: thin rules instead. A 1.5 px ink rule opens
  each section and closes the header.
- **Crop marks**: four corner brackets drawn in CSS (one rule, three knobs: offset, length, thickness). On: the
  banner photo, the product photo, the design preview, the selected delivery card, the selected way to pay, the
  selected product on the design page, the thank-you card, the empty cart, the active tab, and, with an ink
  outline, the focused product or section card (`extras/x-focus-ring`). Everything else focuses with a 3 px
  magenta ring (V9). A reduce-motion rule is included.
- **Buttons**: main = ink fill, white Changa 700, 48 px (52 for the page's main action, 56 for "pay"); second =
  white with a 1.5 px ink border; small = 44 px. One radius, one family.
- **Fields**: 50 px tall, 16 px text, 1.5 px `#8A8586` border, labels 14.5 px bold (V8).
- **Chips**: 44 px, white with a 1 px border, selected = ink. Every chip row is one swiped line with a fade at its
  end edge (the home page's pattern, now also on product pages and the designs page: D8, D10, D15).
- **Cards**: white, hairline border, no shadow; on phones most blocks sit flat on the paper between rules.
- **Tags**: yellow with ink text ("new", the season strip); "best seller" ink with white text.
- **Icons**: the shop's own 2 px line style everywhere. The 13 emoji used as icons (✏️ ⚡ 🚚 ✨ 📏 🧵 🔍 🔒 🛡️ 📋
  ✅ 🧾 💵) are replaced by line icons (V6): the shop's own drawings where they exist (truck, shield, lock, card,
  eye, magnifier, person, cube), the rest drawn to match (pencil, bolt, ruler, thread, sparkle, list, bag, home,
  grid, picture, printer, phone, transfer).
- **Photos**: lifestyle photos lead, 4:5 in rows, square on product pages and section tiles, 2 px corners, crop
  marks on the page's main photo only. Ready-design mock-ups sit on a paper-toned tile; on the design page the
  frame is exactly the picture, so no band of another grey shows beside it.

## 3. Page by page

**Header and navigation (all pages)**: D7, D2, D18, V3
- Phone: one 60 px row (was 111 px): logo, a search box that looks like one (opens today's search), cart icon
  with its count, language. Thumb-size everywhere (`.brand`, language button were 34 and 28 px).
- Phone bottom bar: الرئيسية · الأقسام · تصميمات جاهزة · حسابي. «الأقسام» opens a sheet with the 11 sections,
  a photo and the product count each, then "all products" and "ready designs" (`extras/x-sections-sheet`).
- Pages with their own action bar (product, one design, cart) show that bar instead of the section bar.
- Computer: a visible search box in the bar and a strip of the 11 sections under it.
- Search (D1, partly): the list now opens with «دوّر على «كريسماس» في التصميمات الجاهزة ›», a working link to
  the designs search, so "nothing found" is never a dead end (`extras/x-search-christmas`, `x-search-mug`).

**Home**: D2, D4, D11 (partly), V3, V12
- First screen at 360 x 740 (`journeys/j1-1-home.png`): season strip, the banner (headline, small photo in crop
  marks, one-line lead, the two buttons), then «جديد والأكثر طلبًا» with **T-shirt 450, mug 250, hoodie 950**:
  names and prices above the bottom bar (first price at y=648; today the first price is at about y=2,040).
- The familiar products lead that row (T-shirt, mug, hoodie, cards), the new ones follow (D4).
- In season, a yellow strip «موسم الكريسماس: ٣٦ تصميم جاهز · شوفها ←» leads to the Christmas designs; it uses the
  same season rule the designs page already has.
- «تسوّق حسب القسم»: a map of the shop at y=789, 11 photo tiles with the product count and the lowest price,
  plus "all 119" (D2: today the only category control is 5.4 screens down).
- Why order here: one ruled list of four lines. "How it works" stays, right after it, as three numbered words
  on phones with the full lines one tap away (`extras/x-home-how-open`); on computers the full text shows.
- Of the three picture tiles only "not sure where to start? pick a ready design" stays (the other two repeat
  the map). All products: the chip row stays under the header while the list is on screen; card buttons line up.

**Product page**: D3, D5, D12, D10, D15, D17, V3
- First screen (`journeys/j2-2-product.png`, `out/product-mug`): square photo in crop marks with its views as a
  side column, name (y=389), price, **sizes with what each adds** («٤٤٠ مل +٦٠ ج.م.», «2XL +٥٠ ج.م.»), the size
  guide as a 44 px link, then shipping 75 / free from 1,500 / standard 5 days, express 2 (+100), "pay in
  advance: card, Vodafone Cash, InstaPay", "7-day guarantee" (link), and on two-sided products "second side
  +100". All numbers come from the shop's settings.
- The "express in 2 days" pill is not shown: the delivery line above says both speeds and what express adds.
- A bottom bar that stays all the way down: «صمّم بنفسك» · «تصميمات جاهزة (١٠٦)». The cards for the ways to
  start (scratch, embroidery, a list of names, ready design) stay in the page, with line icons.
- Ready designs: one chip row (Christmas first in season), cards with their **two buttons side by side**
  («اطلبه كده» · «عدّل»), a link to search all ready designs at the end. The page is 6.8 screens (was 7.7).

**Ready designs**: D8, D15, V3
- "On what?" is a row of picture chips (all, T-shirt, mug, hoodie, card, tote, cushion) and «منتج تاني» which
  opens the full list. Themes: one 44 px row, the season's theme first, and «كل المواضيع (٣٢)» opens every theme
  as a grid with counts (`extras/x-themes-sheet`). The count sits beside the title. First designs at y=389
  (today 473) with the filters above them now usable. On phones the two-line intro under the title is not shown.

**One ready design**: D9, D5, D14
- Price and «ضيف للسلة» fixed at the bottom of the screen (the page's own button, y=682 of 740). The picture is
  smaller and framed by crop marks. Coming from a product or a filtered list, the 29-product strip folds to
  «مطبوع على: مج سيراميك · غيّر المنتج». The guarantee line stays as written; shipping and how to pay under it.

**Cart and checkout**: B1, B3, B5, B8, B9, B11, B12, V5, V8
- Items: both fit on the first screen (`out/checkout`): 96 px picture, name and price, quantity, one row of 44 px
  buttons with «حذف» set apart; the ready-design proof is one green line with its link. The free-shipping line
  moved up under the items; the four lines of help fold behind their own question.
- The form reads as three numbered steps: ١ بيانات التوصيل (delivery note behind a link), ٢ التوصيل (the selected
  card wears crop marks), then the sums with the discount link, ٣ الدفع مقدّمًا وقت الطلب: the three stated ways
  to pay as cards, «هتدفع دلوقتي ٦٢٥ ج.م.», the page's own "nothing to pay the courier" line, the guarantee, and
  the button **«ادفع ٦٢٥ ج.م. وأكّد الطلب»**. No red box, nothing that looks like a warning.
- One bottom bar for the whole page: «الإجمالي بالشحن (منتجين) ٦٢٥ ج.م. · كمّل الطلب». It stays through the form
  and leaves only while the real pay button is on screen.
- Computer (B9): items and the delivery form in the wide column, the sums, payment and pay button in a side box
  that is whole on the first screen and stays in view (`out/checkout.desk.ar.p1.png`).

**Order page**: B2, B1 (its place), V7
- First screen = a status card in crop marks: «شكرًا! طلبك اتسجّل», number and total, then four lines: payment in
  advance and the amount, "now: we received your order, printing starts soon", the delivery day, the guarantee
  with its link (y=170 to 479; today the payment line is 2.1 screens down). Keep-the-link actions below, quiet.
- «احفظ طلباتك في حساب» comes right after the card. Invoice and "order again" move to the end. The repeated
  number, delivery day and payment line lower down are not shown twice.

**Account, empty cart**: V4, V8. One field, tab and button style; the reasons as a ruled list with line ticks.

**Editor**: layout untouched. Paper background, the ink button and magenta-dark hints only (confirmed against the
editor drawn with launch wording and no mod: same positions, same sizes).

## 4. The three journeys (phone, Arabic), today → this direction

Counted as in the audits; mine are measured by `work/journey.js` with real taps (`journeys/journey.json`).

| | Today | Direction B |
|---|---|---|
| **J1** home → mug with a ready Christmas design → in cart | **6 taps**, 0 to 3 sideways swipes plus the phone's 101-line picker, about **1.8 screens** scrolled (0.6 to 4.6), **6 decisions**, 4 pages | **4 taps** (season strip → «مج» picture chip → the design → «ضيف للسلة»), **0 sideways swipes**, **0 screens** at the least and **1.1** to compare the first 8 designs, **5 decisions**, 4 pages. Out of season: 5 taps (bottom bar → theme → product → design → add) |
| **J2** home → my own T-shirt → editor open | **2 taps**, 0 by hand but an automatic jump of 5.3 screens, **3 decisions**, 2 pages; lands in an empty editor without seeing sizes or extras | **2 taps** (the T-shirt card on the first screen → «صمّم بنفسك» in the bottom bar), **no scrolling, no jump**, **2 decisions**, 3 pages; on the way she sees the price, sizes with extras, the size guide, shipping and how to pay |
| **J3** item in cart → order placed, "I know what happens next" | 2 pages, **7 fields** shown (5 required), about **7 taps**, **1 decision**, page 3.9 screens (2,884 px), no total or button on screen for 1.6 screens of form; order page: **payment line 2.1 screens down**, nothing about payment on its first screen | 2 pages, **6 fields** shown (5 required; the note behind a link), **7 taps** (8 if she changes the way to pay), **2 decisions** (delivery, way to pay), page 3.8 screens (2,831 px), **the total and the next step on screen all the way**; order page: payment, "now", delivery day and guarantee **on the first screen** (y=170 to 479) |

J3 is not shorter in taps: with prepayment the gain is that the form is numbered, the amount is on the button,
and the next page answers "did it go through". The pay step is 0.3 screen longer than today because it now
holds a choice.

## 5. What it takes to build

(a) CSS only · (b) page HTML/JS · (c) needs the main chat's files (`src/app.js`, `i18n.js`, `editor.js`) ·
(d) new data or backend.

| Page | Changes | Effort |
|---|---|---|
| System | tokens, type scale, buttons, fields, chips, cards, tags, crop-mark rule, focus ring, reduce-motion (a); emoji out of the texts and line icons into the markup (c: `i18n.js`, b) | medium: one pass over `styles.css` |
| Header | phone row, search box look, cart icon (b: the header is repeated in each page, plus `common.js`); bottom bar and sections sheet (b: `common.js`, built from `/api/products`); computer section strip (b); new labels (c: `i18n.js`) | medium |
| Home | banner layout (a); first-row order and tiles (b: two lines in `index.html`); section map (b); "how it works" toggle (b); season strip (b, plus c/d: the number of designs needs a small count from the server instead of loading the whole library) | medium |
| Product | photo and views layout (a); size extras, shipping/pay/guarantee lines, bottom bar, count on the bar (b: `product.js`) | medium |
| Ready designs | picture chips, themes sheet, season-first, count beside the title (b: `designs.js`) | medium |
| One design | fixed price and button, folded product strip (b: `design.js`), rest (a) | small |
| Cart, checkout | item layout, proof line, steps, bar (b: `cart.html`), two-column computer layout (b); the three ways to pay as a real choice sent with the order (c: `src/app.js`) and **the payment step itself (d, the owner's decision)** | medium for the look, large for payment |
| Order | status card, order of blocks (b: `order.html`); a real payment status line (c, d) | small to medium |
| Account | (a) | small |
| Editor | tokens (a); selection handles are drawn in `editor.js` and stay orange (c) | small |
| Search over products and designs (D1, D6) | (c/d) | medium, separate |

Order of stages: (0) owner decisions below; (1) system, CSS only, shop pages; (2) header, bottom bar, sections
sheet; (3) product and design pages; (4) home; (5) ready-designs filters; (6) checkout regrouping and the order
status card (wording now, payment when decided); (7) computer layouts; (8) one search.

## 6. Faked in the mock-up

1. **Payment**: the three ways to pay are radio buttons that are not saved or sent; the button's words are
   changed by script and it places the order exactly as today (nothing is collected). The status card's payment
   line repeats the page's own «الدفع مقدّمًا: ٣٢٥ ج.م.»; there is no "received / waiting" state.
2. **Search**: still products only. The new first line is just a link to `/designs?q=…`.
3. Everything `revamp.js` moves at run time and the real pages would have in their own markup: the checkout
   form's two groups, the free-shipping line, the folded note and help, the order page's status card (assembled
   from texts already on the page), the first row's order, the folded product strip, the fixed price bar.
4. Sections sheet, section map and computer strip: real counts and lowest prices, computed in the browser from
   `/api/products`; each links to today's `/?cat=…#products` list (still 8 products, then "show all").
5. Season strip: the count comes from loading the whole design library on the home page (too heavy for real).
6. Picture chips for "on what?" drive the page's hidden select; "all themes" presses the page's own chips. The
   product page's design count is read from its "show more" button.
7. Emoji are taken out of the texts by script; shortened or changed wording is set by script (list in section 7).
8. The header search box is today's button restyled; typing still happens in the panel it opens.
9. Photo prints and kids' books got the colours and type only and keep their own bottom bars; I checked one
   screen of each, not their flows.

## 7. Risks and open questions for the owner

1. **How is the money collected?** The mock-up gives it three places: step ٣ (choice and amount), the pay
   button, and the first line of the order page's card. What happens between them is not drawn.
2. **Ink buttons, magenta only as marks**: this retires the orange. OK?
3. **Phone header 111 → 60 px with a bottom bar** instead of the chips row (the 111 px header was accepted on
   26 Nov). On product, design and cart pages the bar is the page's action, so the sections are reached by the
   logo or Back there.
4. **"How it works"** moves below the first product row and the section map and shows three words on phones
   (its place was approved on 27 Nov). Two of the three picture tiles are dropped in favour of the map.
5. New or changed wording, both languages, to approve: «صمّم بنفسك» / "Design it yourself" (for «صمّم من الصفر»),
   «ضيف للسلة», the short lead «تيشيرتات ومجات وكروت وهدايا بتصميمك. من قطعة واحدة.», «موسم الكريسماس: ٣٦ تصميم
   جاهز», «تسوّق حسب القسم», «على إيه؟», «كل المواضيع», «مطبوع على … غيّر المنتج», «هتدفع دلوقتي», «ادفع … وأكّد
   الطلب», «الإجمالي بالشحن», «+ ملاحظة للتوصيل (اختياري)», «الشحن ٧٥ ج.م. · مجاني من ١٬٥٠٠ ج.م.», «السعر لوجه
   واحد · الوجه التاني +١٠٠ ج.م.», bar labels «الرئيسية، الأقسام، حسابي».
6. "الأكثر طلبًا" before any sale (D19) is unchanged: his call.
7. Other seasons (Ramadan, Eid, Mother's Day) need dates for the strip and the first chip.
8. Fonts: five families (about nine font files) on shop pages instead of Cairo's two; preload the two text
   weights.
9. Tajawal's Arabic comma is small; lists read better with «و» or «·».
10. Testing: the boldest change, so a pass on real phones (iPhone safe area under the bottom bars, Samsung) is
    needed before launch.

## 8. Self-check

`out/report.json`, 17 scenes: **sideways scroll 0 everywhere, page errors 0, no failed scene.**

| Scene | Height px (screens) today → B | Controls under 44 px, today → B |
|---|---|---|
| home, phone ar | 6,007 (8.1) → 5,939 (8.0) | 12 → **0** |
| product-mug, phone ar | 5,722 (7.7) → 5,006 (6.8) | 22 → **0** |
| product-tshirt, phone ar | 5,839 (7.9) → 5,272 (7.1) | 29 → **0** |
| designs, phone ar | 4,089 (5.5) → 4,151 (5.6) | 37 → **0** |
| design, phone ar | 1,462 (2.0) → 1,356 (1.8) | 10 → **0** |
| cart-empty, phone ar | 740 → 740 | 5 → **0** |
| checkout, phone ar | 2,884 (3.9) → 2,831 (3.8) | 28 → **4** |
| order, phone ar | 2,229 (3.0) → 2,449 (3.3) | 9 → **0** |
| account, phone ar | 858 (1.2) → 961 (1.3) | 8 → **0** |
| home / product-mug / checkout, phone en | 6,581 / 5,876 / 2,931 → 6,159 / 5,196 / 2,888 | 12 / 22 / 29 → **0 / 0 / 4** |
| home / product-mug / checkout, computer ar | 5,686 / 3,589 / 1,613 → 5,725 / 3,608 / 1,797 | 56 / 77 / 38 → 16 / 6 / 9 |
| editor / editor-text, phone ar | 740 → 740 | 2 / 14 → 3 / 15 |

("Today" is `before-prepay` where it exists, else `before`.)

- The 4 left at checkout are the item ticks and the two delivery radios (22 px boxes inside 44 px and 64 px
  labels, as today). The editor's +1 is the launch guarantee line (336 x 36), which the editor has with launch
  wording without my files too (I drew it to check); the "before" editor pictures are without launch wording.
- The order page is 0.3 screen longer in total (larger type and fields), with its answers moved to the top.

Known defects and limits still in the pictures:

1. On the designs page with a product chosen, the count beside the title wraps to two lines
   (`journeys/j1-3-designs-christmas-mug.png`): it fits, but it is tight at 360 px.
2. In whole-page pictures the fixed bottom bar is drawn once, about 680 px down the first slice, over the
   content (the capture, as the brief says).
3. Ready-design mock-up photos keep their own grey studio backdrop; "paper white" behind them needs the photos
   re-rendered, which is not in this mock-up.
4. The cart note about a ready design «✓ وافقت عليها…» on the order page (B15) and long design names (D14) are
   content issues I did not touch.
5. In the mock-up the bottom bars sit one layer under the header (z-index 19 against 20). With a higher value
   the lab's whole-page capture drew the header and bar one screen too low; on a phone either value looks the
   same.
