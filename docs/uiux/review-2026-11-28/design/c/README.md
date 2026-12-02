# Direction C · «هدية معمولة مخصوص» (Gift studio)

Files: `revamp.css`, `revamp.js`, pictures in `out/` (drawn with `--prepay --mod`), numbers in `out/report.json`.
Pictures named `x-…` are extra first-screen and opened-state shots made with `work/shot.js` (same shop, same way
of laying the files over the pages, same browser lock). `work/plain/` holds today's pages with launch wording for
the four scenes that `before-prepay/` does not have (T-shirt, ready designs, empty cart, account, editor).
`audit/create.md` arrived after the work was done; it was read, and nothing here touches the editor's findings.

## 1. The idea

The shop becomes the place where you make a gift for someone: the home page asks "what's the occasion?" and "who
is it for?" with the shop's own themes and photos, then leads to ready designs for that occasion or to a product
to personalise. Everything is calm ivory paper with one deep-green action colour, so the logo's magenta marks
stand out, and paying in advance is treated as a quiet, explained step instead of a red box.

It speaks first to people buying for someone else or for an occasion. People who want a T-shirt for themselves or
print for a business are kept one tap away on every page (header chips «تيشيرتات» and «للأعمال», the «الأقسام»
map, the product row with prices).

## 2. The system

**Colours**

| Token | Hex | Use | Contrast |
|---|---|---|---|
| ink | #2B2330 | all text, dark chips, footer | 15.2:1 on white, 13.6:1 on ivory |
| ink-2 | #4C4352 | second text | 9.4:1 white, 8.4:1 ivory |
| ink-3 | #635A68 | quiet text (refined from #6B6270 for tinted grounds) | 6.6:1 white, 5.9:1 ivory, 5.4:1 sand |
| ivory | #F7F2EA | the page | |
| white | #FFFFFF | cards, fields, bars | |
| paper / sand | #FBF8F3 / #EFE7DA | behind mock-ups / photo frames and quiet panels | ink on sand 12.4:1 |
| action green | #1F4D43 | every button that acts, chosen-state edge, icons | white on it 9.5:1; on white 9.5:1 |
| sage | #E4EBE1 | chosen (chips, delivery card, payment method), done | ink on it 12.5:1 |
| blush | #FBE9F1 | the guarantee's ground only | ink on it 13.0:1 |
| magenta | #EC008C | logo marks, the marks on the headline word, keyboard ring | 3.8:1 on ivory (non-text only) |
| magenta-ink | #C4006F | guarantee shield, "new" badge text, cart count | 5.9:1 white, 5.0:1 blush; white on it 5.9:1 |
| field line | #8E8478 | field borders, tick and radio outlines | 3.7:1 on white |
| error | #A3241C | error words and borders | 7.4:1 on white |
| line | #E7DFD3 | hairlines (decoration) | |

**How the colours relate (V5).** Green means "you act": solid green pill = the page's action, green outline = the
other way. Green never colours a sentence. Magenta is the shop's own voice: the logo, its four corner marks around
one word of the home headline, the guarantee's shield, the keyboard focus ring. Sage means chosen or done.

**Success and guarantee, apart from the green buttons.** "Done" is ink text with a line tick (order placed: a tick
in a sage circle; «✓ تصميم جاهز»: ink on sand). The guarantee is always ink text on blush with a magenta-ink
shield, on the design page, at checkout and on the order page. Neither can be mistaken for a button: buttons are
solid dark pills, states are pale panels with an icon.

**Fonts** (all already self-hosted and loaded by the pages' `fonts.css`; 169 KB for the four families).
Arabic: El Messiri bold for headings of 18 px and up (20 to 30 px in the pictures), Tajawal regular and bold for
everything else. English: Playfair Display bold headings, Montserrat text. Tajawal draws smaller than Cairo, so
sizes were raised.

**Type scale.** Meant as six steps: 13 small print · 14.5 second text · 16 text, fields · 17 main buttons ·
20/22 section titles · 26 to 30 page titles. Honest count of the mock-up's CSS: 15 px is also used for labels,
chips and second buttons, and 13.5 / 14 px appear in a few places; a real build should snap these to the six.
Line height 1.65 Arabic, 1.55 English (V10). Bold is kept for titles, prices and buttons; chips and descriptions
are regular (V2).

**Shapes.** Pills for buttons and chips (999 px). Cards 20 px, large panels 24 to 28 px, inner boxes 14 to 16 px.
Photos: arch-topped frames for occasions and the hero, 20 px corners elsewhere. Almost no shadows: only the bars
and sheets that float.

**Buttons.** 52 px for a page's main action, 44 px for all others (also on phones' small buttons). Solid green,
green outline, or an underlined ink link (44 px box). One shape everywhere (V4).

**Fields.** 48 px tall, 16 px text, 1.5 px visible border, 15 px bold label above (V8). Ticks and radios are drawn
22 px marks inside 44 px boxes. Focus: green border with a sage ring; keyboard focus on buttons and links: a
2.5 px magenta ring (V9).

**Cards.** White on ivory with a hairline, no shadow. **Chips.** One chip: 44 px pill, ink text; chosen = sage
with a green edge and bold. The same row pattern (one swiped line with a fade) on the header, home, ready designs
and product pages (D8, D10, D15).

**Icons.** One line set (24 px grid, 1.8 px round strokes). The script swaps the emoji in the pages' texts for
them (✏️ ✨ 🧵 📏 ⚡ 🚚 🛡️ 🔒 🔍 🧾) (V6).

**Photos.** The lifestyle photos lead: arches on the home page, 4:3 full-width on product pages, 4:5 in rows.
Ready-design mock-ups sit on warm paper instead of the grey gradient (V11).

## 3. Page by page

**Header (all pages).** Ivory bar; cart is a bag icon with a count; language button and logo link are 44 px
boxes. The chips row is a map: «الأقسام» (pinned at the row's start, opens a sheet with the 11 categories, their
counts and "from" prices, plus «كل المنتجات (١١٩)» and «تصميمات جاهزة (٦٠٧)»), then «تصميمات جاهزة»,
«تيشيرتات», «للأعمال», «مجات», «طباعة صور», «كتب الأطفال», with a fade where the row continues. On computers
«المنتجات» opens the same map. Answers D7, D2, D18. Pictures: `x-cats-sheet.m360.ar.png`, `x-cats-sheet.desk.ar.png`.

**Home.** First screen (`x-home-fold.m360.ar.png`): headline «هدية معمولة [مخصوص]» with the logo's marks, one
line of what the shop prints, two buttons («كل المنتجات», «تصميمات جاهزة»), then «المناسبة إيه؟»: arch tiles
for the shop's own themes (Christmas first in season, then birthday, wedding, new baby, love, Ramadan, Eid,
family), each with its real count and lowest price («٣٦ تصميم، من ٦٠ ج.م.»), then «الهدية لمين؟» chips (mum, dad,
your love, teacher, new baby, graduate) that open the shop's existing gift search. Just under the fold: «أو ابدأ
بالمنتج», the 11 categories as picture tiles with counts and "from" prices, then the first product row with
T-shirt, mug, hoodie and business cards first. The four launch points are a compact 2 x 2, "how it works" is one
card of three numbered titles whose sentences open on a tap, the three old picture tiles are gone, the category
chips above "all products" stay in view while the list is on screen. First price on the page: y=578 (today about
2,040). Answers D2, D4, D7, V3, V11, V12. Page 5,756 px against 6,007.

**Product (mug, T-shirt).** First screen (`x-product-mug-fold…`, `x-product-tshirt-fold…`): 4:3 photo with the
way back and the other views laid over it, name, description, price, sizes with what each adds («٤٤٠ مل +٦٠
ج.م.», «2XL +٥٠ ج.م.»), the size guide as a 44 px link, and a short list: shipping 75 and free from 1,500,
5 business days or 2 express (+100), the three ways to pay, the 7-day guarantee (link). A bar stays at the
bottom with the page's own two links: «صمّم بنفسك» and «تصميمات جاهزة (١٠٦)». Embroidery and name lists keep
their cards in the page. Ready designs: themes in one swiped row (season first), cards with their two buttons
side by side in Arabic (stacked in English), a link to all ready designs at the end. Answers D3, D5, D10, D12,
D14 ("صمّم بنفسك"), D15, V3, V6. Mug page 4,784 px against 5,722.

**Ready designs.** Title, search, then one row of themes with «كل المواضيع» pinned first (opens every theme as
a grid with counts, `x-themes-sheet…`), occasions before styles, then «على:» with picture chips for the six
products that carry most designs and the full list as the last chip. First design at y=381 (today 473). Cards
say which product the price is for («على مج سيراميك»), names keep to two lines. Answers D8, D15, V4.
`x-designs-christmas-mug.m360.ar.png` shows Christmas on a mug: 32 designs, two taps from the home page.

**One ready design.** The picture fills its frame (290 px), then theme, name, the chosen product as one line
(«على مج سيراميك · غيّر المنتج» when the customer came with a product), colour, size, shipping and payment
lines, the editor button, the guarantee on blush. The price and the page's own add button («ضيف للسلة») stay in
a bar at the bottom. Answers D9, D5, D12, D14.

**Cart and checkout.** The header drops its chips. Each item is one compact block (picture, name and price,
details, − 1 +, «تعديل التصميم», share, ⋯, «حذف» set apart); a ready design's proof is one sand line with
"see proof details". "… more for free shipping" moves up under the items, in ink and green. The form is two
cards: «بيانات التوصيل» (6 fields shown, the delivery note behind a link, delivery as two two-line cards) and
«ملخّص الطلب» (sums, the discount link beside them, total, payment, guarantee, button). Payment is a neutral box:
the page's own words, the three stated ways as cards to choose from, «هتدفع ٦٢٥ ج.م. دلوقتي…», and a dashed
place-holder line where the real payment step would show. The guarantee is three short points on blush above the
button. The button says «أكّد الطلب وادفع ٦٢٥ ج.م.». The bottom bar stays through the whole form with «الإجمالي
بالشحن» and what is still missing («فاضل: الاسم بالكامل», then «كله تمام: راجع وادفع»), and steps aside only when
the real button is on screen. On computers the summary, payment and button stay beside the items on the first
screen. Answers B3, B5, B6, B8, B9, B11, B12, V5, V7, V8; B1 only as far as the look can.

**Order.** One status card: «شكرًا! طلبك اتسجّل.», number and total, then payment first (with a dashed
"payment status shows here" line), what happens now, the delivery day, and the page's own guarantee card folded
to one blush line that opens. Keeping the link comes after, as two quiet buttons (the WhatsApp-green button with
1.98:1 text is gone). «احفظ طلباتك في حساب» moves up under the card; the repeated title and «اطلبه تاني» move
down. Answers B2, V7. Payment line at y=247 (today 1,583).

**Account.** Same fields and tabs in the system; "forgot password" sits on the password label's line; an eye
shows the password (B10, in part).

**Editor.** Layout untouched. It only inherits the colour tokens (green button, warm greys); the guarantee line
there is ink instead of green. Both scenes draw as today (same small-target counts as today's launch version).

## 4. The three journeys (phone, Arabic), measured by walking them in the mock-up (`work/job-journeys.json`)

| | Today (audits) | Direction C |
|---|---|---|
| **J1** home → mug with a ready Christmas design → in cart | 6 taps, plus 0 to 3 sideways swipes and the phone's 101-line picker; 1.8 screens of scrolling (0.6 to 4.6); 6 decisions; 4 pages | **4 taps** (Christmas arch on the first screen → «مج» chip → a design → «ضيف للسلة» in the bar); 0 swipes, no picker; **0 screens** at the least (two mug designs and the add button are on the first screens), 1.1 screens to compare the first 8; **4 decisions** (occasion, product, design, add or edit; size keeps its default); 4 pages |
| **J2** home → my own T-shirt → editor opens | 2 taps, one automatic jump of 5.3 screens, 3 decisions, 2 pages, lands in an empty editor without seeing the product page (careful way: 3 taps, 0.7 screen, 5 decisions, 3 pages) | **2 taps** («تيشيرتات» in the header → «صمّم بنفسك» in the bar), 0 scrolling, no jump, 2 decisions, 3 pages; on the way she sees price, size extras, size guide, shipping, payment, guarantee and "ready designs (141)" on one screen |
| **J3** item in cart → order placed, knows what happens next | 2 pages; 7 fields shown, 5 required; about 7 taps; 1 decision (delivery); payment method not offered; cart + checkout 3.9 screens (2,884 px), button 3.3 screens down, no total or button in view for the 1.6 screens of form; order page 3.0 screens, payment line 2.1 screens down, guarantee 2.3, "save your orders" 2.6 | 2 pages; **6 fields shown**, 5 required; 7 taps (8 if she changes the way to pay); 2 decisions, both with a default (delivery, way to pay); cart + checkout **3.8 screens (2,832 px)**, button 3.3 screens down (y=2,463), name field to button 2.0 screens but **the bar with total and "what is missing" stays in view all the way**; order page **2.8 screens**, payment line **0.3 screen down (first screen)**, what happens next y=409, guarantee y=552, "save your orders" 1.2 |

Business cards, as a check on the named risk: home → «الأقسام» → «للأعمال» → card, or swipe the header row once
to «للأعمال»; from the home page's second screen the «للأعمال» tile (23 products, from 25 EGP) and the first
product row («كروت شخصية يبدأ من ١٥٠ ج.م.», 4th card) lead there too.

## 5. What it takes to build

(a) CSS only · (b) the page's HTML/JS · (c) the main chat's files (`src/app.js`, `public/js/i18n.js`,
`public/js/editor.js`) · (d) new data or backend.

| Page | Changes | Effort |
|---|---|---|
| All pages | (a) tokens, type, buttons, fields, chips, cards, ticks and radios, focus ring. (b) emoji → line icons in the pages' markup; (c) the same in `i18n.js` strings. | medium (one pass over `styles.css`; the mock-up's `revamp.css` is 780 lines) |
| Header | (b) chips row and the categories sheet, best built once in `common.js` for all pages; cart icon. (c) new words in `i18n.js`. | medium |
| Home | (a) hero, compact points, compact "how it works", sticky category chips. (b) occasion tiles, "who" chips, category tiles, first-row order, removal of the three tiles. (c) headline and new words in `i18n.js`; (d) a small per-theme summary (count, lowest price) from the server instead of loading the whole design list on the home page, and one small picture per theme. | medium |
| Product | (a) photo shape, overlays, price block, one-row themes, card buttons. (b) size extras, the list under the price (reads the catalogue's settings), the bottom bar, the count. (c) words. | medium |
| Ready designs | (a) look. (b) theme order, "all themes" sheet, product chips, "on product" line. (c) words, short product names. | medium |
| One design | (a) look. (b) bottom bar, folded product line, list under the sizes. (c) «ضيف للسلة». | small to medium |
| Cart + checkout | (a) compact items, proof line, delivery cards, payment box look. (b) the form in two blocks (and the two-column computer layout), moved discount link and free-shipping note, folded note, the bar's rule and its "still needed" word, amount on the button, guarantee points. (c) words. (d) the chosen way to pay saved with the order, and the payment step itself (owner's decision). | medium without payment, large with it |
| Order | (a) status card look. (b) order of blocks in the page's `render()`, folded guarantee. (d) a real payment state. | medium |
| Account | (a) look; (b) eye on password fields. | small |
| Editor | (a) colour tokens only. | small, needs the editor's own tests |

Order of stages: 1 tokens and components (CSS only, whole shop, behind a check of every page) → 2 header and
categories sheet → 3 product and design pages (first screen, bars, launch lines) → 4 cart, checkout and order
structure → 5 home page → 6 ready-designs filters → 7 the payment step when the owner has decided → search
(D1, D6), which this mock-up does not touch.

## 6. Faked in the mock-up

1. The three payment cards are not saved or sent; the order is created exactly as today. «خطوة الدفع بتظهر هنا»
   and «حالة الدفع بتظهر هنا» are place-holders, not features.
2. Theme counts and "from" prices are worked out in the browser from the full design list (416 KB, loaded on the
   home page only for this); the Christmas tile uses the design's full-size artwork file (2.9 MB). A build needs
   the small summary and a small picture.
3. Which photo stands for which theme or category, the order of occasions and the "season first" rule are tables
   in `revamp.js`.
4. Every rearrangement (bars, moved blocks, folded lines, the sheets, new chips, relabelled buttons) is done by a
   script after the page has drawn itself. All of them use the pages' real controls, and the checkout and order
   scenes pass by clicking them, but in the shop they belong in the pages' own HTML.
5. «على مج سيراميك» on design cards is filled by the script from the design list.
6. Search across products and designs (D1, D6) is not built and not shown; only the dropdown's look follows the
   system. Loading states (D13) are not designed.
7. Short product names on the filter chips («تيشيرت», «مج»…) and all new wording live in the script, not in
   `i18n.js`.

## 7. Risks and open questions for the owner

1. **Payment (B1).** How and when is the money taken, what does the button do, what does the order page say
   until it is paid? The design leaves two marked places for the answer. Should a way to pay be pre-chosen?
2. **Headline.** «هدية معمولة مخصوص» replaces «صمّمها. اطبعها. وفرّح بيها.» Is the shop happy to lead with gifts?
3. **"How it works"** moves under the first product row and shows three titles (sentences one tap away). Its place
   was the owner's OK on 27 Nov, so this needs his word. The three picture tiles are removed.
4. **Green instead of orange-red** for every action, magenta kept for the logo's marks, the guarantee and focus.
5. **Fonts.** Four families instead of one (169 KB in all); El Messiri only at 18 px and up.
6. **Occasions.** Which themes lead and when; Christmas has no lifestyle photo, so its tile shows the artwork.
7. «الأكثر طلبًا» still claims sales the shop has not had yet (D19): unchanged, owner's call.
8. Left as today: "see all" opening a different set (D11), checks on leaving a field and two ticks at once (B4),
   the tick far from its picture (B7), lost-link pages (B13), privacy and guarantee page wording (B6, B14),
   «✓ وافقت عليها» on a ready design (B15).
9. The delivery note and the quantity label are folded or hidden to keep the page short; easy to bring back.

## 8. Self-check

`out/report.json`, against `before-prepay/` (or `work/plain/` = today with launch wording, or `before/` where
neither exists):

| Picture | Height today → C (px) | Sideways | Errors | Small targets today → C |
|---|---|---|---|---|
| home.m360.ar | 6,007 → 5,756 | 0 | 0 | 12 → 0 |
| product-mug.m360.ar | 5,722 → 4,784 | 0 | 0 | 22 → 0 |
| product-tshirt.m360.ar | 5,839 → 4,972 | 0 | 0 | 29 → 0 |
| designs.m360.ar | 4,089 → 4,083 | 0 | 0 | 37 → 0 |
| design.m360.ar | 1,462 → 1,423 | 0 | 0 | 10 → 0 |
| cart-empty.m360.ar | 740 → 740 | 0 | 0 | 5 → 0 |
| checkout.m360.ar | 2,884 → 2,832 | 0 | 0 | 28 → 0 |
| order.m360.ar | 2,229 → 2,085 | 0 | 0 | 9 → 0 |
| account.m360.ar | 858 → 839 | 0 | 0 | 8 → 0 |
| editor / editor-text.m360.ar | 740 → 740 | 0 | 0 | 3 → 3 / 15 → 15 |
| home.m360.en | 6,581 → 6,139 | 0 | 0 | 12 → 0 |
| product-mug.m360.en | 5,876 → 5,444 | 0 | 0 | 22 → 0 |
| checkout.m360.en | 2,931 → 2,914 | 0 | 0 | 29 → 0 |
| home.desk.ar | 5,686 → 5,558 | 0 | 0 | 56 → 6 |
| product-mug.desk.ar | 3,589 → 3,520 | 0 | 0 | 77 → 8 |
| checkout.desk.ar | 1,613 → 1,521 | 0 | 0 | 38 → 6 |

No page is longer than today. Also drawn to check nothing broke (in `work/sanity/`): guarantee, header search,
photo prints, kids' book, page not found, calligraphy board, "all products" with a category: no sideways scroll,
no errors.

Defects I know are still in a picture:

1. Long lists of ready designs show empty paper boxes for designs not drawn yet (bottom of
   `designs.m360.ar.sheet1.png`): the shop draws them one at a time, as today.
2. In whole-page pictures the bottom bars sit about 670 px down the first slice, over the content (the capture).
3. A chip sliding under the pinned «الأقسام» or «كل المواضيع» button shows as a cut pill beside it
   (`x-product-mug-fold.m360.ar.png`).
4. Long design names end in «…» after two lines; short display names need data (D14).
5. English occasion tiles break their second line («36 designs · / from EGP 60»).
6. The editor's guarantee line keeps its emoji shield (the editor's markup is not touched).
7. `x-cart-fold.m360.ar.png`: the shop's own «اتضاف للسلة» message covers the second item's buttons for a few
   seconds, as today.
8. Type sizes are not yet snapped to six steps (see section 2).
