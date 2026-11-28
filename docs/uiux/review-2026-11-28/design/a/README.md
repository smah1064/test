# Direction A · «ورشة دافية» (Warm workshop)

Evolution, lowest risk. Mock-up laid over the real pages with `--prepay` (launch wording).

| File | What |
|---|---|
| `revamp.css` (762 lines) | The whole look. Tokens first, then components, then page by page. |
| `revamp.js` (716 lines) | The small page changes (add, move, relabel). Safe on every page, does nothing in the editor. |
| `out/` | The required pictures and `report.json` (17 pictures, final run). |
| `out-extra/` | 14 phone pictures of states the lab's scenes do not draw (first screens, filters used, the bar while scrolling, the search line, the themes sheet). |
| `before-prepay/` | Today's pages with launch wording for the scenes the lab folder did not have (T-shirt, designs, empty cart, account, editor, the three English pages). Drawn without the mod. |
| `work/` | My scripts: `probe.js`, `extras.js`, `measure.js` (+ `measure.json`, the positions quoted below), `contrast.js`. |

---

## 1. The idea in two sentences

The shop the owner already knows, on warm paper instead of blue-grey, with one type scale, one button, one chip,
one field and one card, and with the thing the customer came to do kept within thumb reach on every page. Nothing
is re-invented: the same blocks, in a better order, with the missing facts (price extras, shipping, how to pay, the
guarantee) put where the decision is made.

It speaks to the same broad mix the pages address today (gifts, clothes, cards, business print), mostly on a phone,
in Arabic. The promise to the owner: clearly better, quick and safe to build. About half of what the pictures show
is CSS only (section 5).

---

## 2. The system

### Colours

| Token | Hex | Used for | Contrast |
|---|---|---|---|
| `--bg` paper | `#FAF7F2` | the page | |
| `--bg-2` paper, deeper | `#F3EEE6` | header chips, picture placeholders, mock-up backgrounds, wells | |
| `--card` | `#FFFFFF` | cards, fields, bars | |
| `--ink` | `#1D1B19` | text; **chosen states** (dark chip, tick, radio, selected card border, tracking dots) | 17.2:1 on white, 16.1:1 on paper |
| `--ink-2` | `#57524B` | second text | 7.7:1 white, 7.2:1 paper, 6.7:1 deeper paper |
| `--ink-3` | `#6E6860` | quiet text (was `#7B8394`, 3.8:1) | 5.5:1 white, 5.2:1 paper, 4.8:1 deeper paper |
| `--line` | `#E6E0D6` | card borders, dividers | decorative |
| `--line-2` | `#8F877B` | field and plain-button borders | 3.5:1 on white (was 1.25:1) |
| `--accent` | `#CA3D1A` (unchanged) | **the one action colour**: main buttons, the product page's main choice | white on it 5.0:1 |
| `--accent-2` | `#B23314` | its hover; accent-coloured text on a tint | 5.6:1 on the tint |
| `--accent-soft` | `#FFF0EB` | tint (ready-designs tile, search line) | |
| `--ok` | `#0F6B3A` | success and guarantee text | 6.6:1 white, 5.9:1 on its tint `#EAF5EE` |
| `--warn` / `--bad` | `#8A5300` / `#B3261E` | "few left" / field errors | 5.8:1 on `#FFF4E0` / 6.5:1 on white |
| `--mark` (logo magenta) | `#EC008C` | **brand marks only**: focus ring, crop marks round the banner photo, the dot on "new", the corner by the banner's kicker | 4.25:1 on white (passes 3:1 for outlines; never used for small text) |
| footer | `#1D1B19`, text `#D9D3C9` | | 11.5:1 |

The settled rule for V5: **orange-red = do, ink = chosen, magenta = the brand's mark, green = safe/guaranteed, red =
error.** Plain links are ink with an underline. The payment box, the free-shipping bar, the selected delivery card and
the selection tick no longer use orange-red, so nothing next to a field error looks like one. "Remove" in the cart is
a quiet underlined word set apart at the end of the row, not red text beside "Edit design".

Refined against `visual.md` (direction A): I added `--line-2` (the audit asked for a visible field border), a
second paper tone, and `--accent-2`; chosen states are ink instead of accent; the "new" tag is a white tag with a
magenta dot (white text on magenta is 4.25:1 and fails at 12.5 px). The four tokens the old file used but never
defined (`--muted`, `--danger`, `--bg-2`, `--ok-soft`) are defined.

### Fonts

- Arabic: **Cairo**, the two weights the site really has (400, 700), used on purpose. Bold only for titles, prices,
  the main button and the chosen tab. Chips, second buttons, labels, names in lists and descriptions are regular.
  No new font file.
- English: **Montserrat** 400 / 700 (already in `public/fonts/fonts.css`, already loaded by every page), line
  height 1.5. Arabic line height 1.6 for text, 1.3 for headings (1.25 for the banner line).
- Digits and wording as today. `text-wrap: pretty / balance` stops lone last words where the browser supports it.

### Type scale (six sizes instead of 18)

| px | Use |
|---|---|
| 12.5 | captions only: pack sizes, hints under fields, counts, "+60 EGP" next to a size |
| 14 | second text, chips, compact buttons, labels |
| 16 | body, buttons, fields, names and prices in lists |
| 18 | card titles, totals, prices in the bottom bars |
| 22 | section titles, the product page's price, the design page's name |
| 28 | page titles, the banner line on phones (34 to 48 on computers, banner only) |

English buttons are 15 px (Latin letters run wider); everything else shares the scale.

### Shapes and parts

- **Radius**: 12 for cards, buttons and fields; pill for chips and the language button; 20 for the banner and the
  sheet; 8 to 10 for small pictures inside a card. (Was 18 different values.)
- **Buttons**: 52 px main action (`.btn-lg`), 44 px default, 44 px compact on phones (36 to 40 on computers).
  Main = orange-red, bold. Plain = white, 1 px `--line-2` border, regular weight. One radius. (Was 6 + 26 looks.)
- **Chips**: one pill, 44 px tall on phones (40 on computers), 14 px regular, ink text; chosen = ink fill. Rows of
  chips are one swiped row with a fade at the end edge, everywhere (header, home categories, product page themes,
  designs page themes and products). (Was 12 looks, three behaviours.)
- **Fields**: 48 px tall, 16 px text, 1 px `--line-2` border, 14 px label above, 12.5 px hint below; the mobile
  number is right-aligned in Arabic like every other field, digits in typed order.
- **Cards**: flat white on the paper with a 1 px line. A shadow only on things that float (the bottom bars, menus,
  the sheet).
- **Bottom bar** (phones): one pattern on three pages. Product: the two ways to start. One design: price + add to
  cart. Cart: total + continue.
- **Icons**: the page's own line-icon set (2 px stroke, round ends) extended by 12; all emoji used as icons on
  these pages are replaced (pencil, bolt, truck, shield, lock, ruler, embroidery, magnifier, grid, list).
- **Focus**: one ring for every control: 2 px magenta, 2 px offset. A reduce-motion rule is added.
- **Photos**: the lifestyle photos set the mood; placeholders and mock-up backgrounds are warm paper instead of
  the blue-grey gradient; rows keep 4:5; the banner photo carries the logo's crop marks.

---

## 3. Page by page (finding ids in brackets)

### Header and footer (every page)
- Cart is an icon with its count instead of a grey word. Chips are 44 px, regular weight, sized so the fourth
  chip is cut at 360 px, with a fade: the row visibly goes on. [D7, V4]
- "Products" (chip and computer menu) opens the **category map** on the home page (`/#shop`), not the long list
  five screens down. [D2, D7, D18]
- In the cart, the chips row steps aside while there is an order to finish (52 px back, six ways out removed). [B5]
- **Search**: under the product results, or under "no product with that name", one line says how many ready
  designs match and opens them («٣٦ تصميم جاهز لـ«كريسماس»»). «مالقيناش حاجة» became «مفيش منتج بالاسم ده.», which
  is what the box really knows. Picture: `out-extra/search-christmas.m360.ar.png`. [D1, partly; see section 6]
- Footer: same one line; the dangling "·" is gone; links are 44 px tall. Nothing added. [V13, D15]

### Home (`home.*`, `out-extra/home-*.png`)
- Order of blocks: season line, banner, **first row**, **categories**, the four points, how it works, the other
  rows, all products, questions. First product photo at y=780 and first price in a card at y=990 (today about
  1,790 and 2,040); two prices are on the first screen (below). [D4]
- Banner: shorter, warm; two buttons side by side; **two price pills** from the shop's own prices («تيشيرتات من
  ٤٥٠ ج.م.», «مجات من ٢٥٠ ج.م.») that open those product pages; the express-only line is gone (the points say both
  speeds); crop marks round the photo. [D4, D5, V5]
- In the Christmas season (the designs page's own rule, 1 Nov to 7 Jan) one line above the banner: «موسم
  الكريسماس · ٣٦ تصميم جاهز», real count, opens the designs page on that theme. [journey 1]
- First row opens with T-shirt, mug, hoodie, business cards; the new products follow. [D4]
- **«تسوّق حسب القسم»**: the 11 categories, biggest first, each with a photo and its real count, plus "ready
  designs (607)". It replaces the three picture tiles (their three targets are among the twelve). Ends at y=1,618;
  today the only category control is at about y=4,160. [D2]
- The four points: one calm list on phones, one line each, line icons. [V12, V6]
- **How it works: kept**, right after the points as approved. On phones it is one card with three numbered words
  that opens to the full three texts on a tap (about 160 px with its title instead of about 360). Computers keep the three cards. [D4]
- All products: the category chips are sorted biggest first and stay under the header while the list is on screen;
  cards keep their two buttons. [D2, D16 respected]
- Not done: "see all" matching its row [D11], loading placeholders [D13], the "best seller" wording [D19].

### Product (`product-mug.*`, `product-tshirt.*`, `out-extra/product-mug-scrolled.m360.ar.png`)
- First screen on a phone: back link, **name at y=153, price at y=191** (today 600 and 723), sizes **with what
  each adds** («٤٤٠ مل (+٦٠ ج.م.)», «2XL (+٥٠ ج.م.)»), size guide as a 44 px link, photo 5:4 with its other views
  as two small squares on it, description. [D3, V3, D5, D15]
- **A bar that stays**: «صمّم بنفسك» + «تصميمات جاهزة (١٠٦)», always in reach, also deep in the 7-screen list. [D3]
- **Facts by the price** (one component, also on the design page): shipping 75 EGP and free from 1,500, standard
  5 business days and express 2 (+100), second side +100 where the product has one, pay when you order (card,
  Vodafone Cash, InstaPay), the guarantee line with a link. All from `/api/products` and existing texts. It
  replaces the express-only pill. [D5, D12]
- The choice cards stay, with line icons; «صمّم من الصفر … على منتج فاضي» became «صمّم بنفسك … على المنتج ده». [V6, D14]
- Ready designs: themes in **one swiped row** (52 px instead of 261), season first, hidden when there is only one
  theme; first design at y=1,283 (today 1,500); buttons 44 px; pencil icon. [D10, D15, V4]

### Ready designs (`designs.*`, `out-extra/designs-*.png`)
- One-line lead; search 48 px. [V3]
- **"Show the designs on"** is a row of picture chips (all, T-shirt, mug, hoodie, card, tote, cushion, "another
  product…" which opens the full list). The 101-line picker is one tap away, not the first thing. [D8]
- **Themes**: one 44 px row with a fade, the season's theme first, and a first chip «المواضيع (٣٢)» that opens
  every theme with its count (a sheet from the bottom). Counts follow the chosen product (32 for mug + Christmas,
  the same number the page then shows). [D8, D15]
- Chosen chips are scrolled into view. First design at y=424 (today 473), two full cards on the first screen.
- Cards: two per row, name on two lines at most, price bold, theme small. Not done: saying which product the
  price is for; "مج كريسماس" typed in this page's box [D6].

### One ready design (`design.*`, `out-extra/design-first-screen.m360.ar.png`)
- **Price and «ضيف للسلة» stay at the bottom of the screen** (they were at y=980 and 1,029), with "+ shipping 75
  EGP" (or "free shipping" from 1,500) under the price. [D9, D5]
- Picture no taller than 300 px; coming with a product already chosen, the strip of 29 products is one line «على
  مج سيراميك · غيّر المنتج». [D9]
- Shipping and payment facts above the page's own guarantee line. Size chips are the one chip. [D12, V4]
- «أضف إلى السلة» became «ضيف للسلة». [D14]

### Cart and checkout (`checkout.*`, `cart-empty.*`, `out-extra/cart-*.png`, `checkout-*.png`)
- An item is 274 px instead of about 425: picture beside name, price and quantity; its four buttons in one 44 px
  row with "remove" set apart; a ready design's proof is one green line. Help text is one line that opens. [B8]
- The form is two cards. **Delivery details**: fields at 48 px, the note for the courier folded behind a link,
  delivery speed as two two-line cards with the price at the end of the first line. **Your order**: sums, the
  discount-code link with the sums, total, payment, button. Free-shipping note moved up to the items, in ink and
  green. [V8, B11, B12]
- **Payment box** [B3, B6]: calm paper box, title as the pages state it, the three stated ways as three cards to
  choose from, one line «هتدفع ٦٢٥ ج.م. دلوقتي، ومفيش حاجة للمندوب.», then the guarantee in the same box: the
  page's own badge plus three points (free reprint or money back; within 7 days of delivery; nothing to send
  back). The button says **«ادفع ٦٢٥ ج.م. وأكّد الطلب»**. No gateway, number, form or fee is shown.
- **The bar stays through the form**, says «الإجمالي بالشحن», its button is 48 px; it goes only while the real
  button is on screen. [B5, B11]
- Computers: items and details in the wide column; the order (sums, payment, button, guarantee) in the narrow
  one, sticky, with the pay button at y=700 to 753 of an 800 px screen (today 1.7 screens down). [B9]
- Empty cart: a second way on, «تصميمات جاهزة».
- Not done: checking a field on leaving it and asking both ticks at once [B4], the design's picture beside its
  tick [B7].

### Order (`order.m360.ar.*`)
- The thank-you box is a **status card**: order number and total; payment (amount, chosen way, "nothing to pay
  the courier") at y=216, on the first screen (today 2.1 screens down); what happens next; the delivery day; the
  guarantee with its link. Then the keep-the-link actions, quieter; the WhatsApp button reads (dark text, was
  white on green at 2:1). [B2, V7]
- No second "Order no." title and no "order again" a minute after ordering; "save your orders" comes right
  under the box; the lower payment box and delivery line are not repeated. [B2, B10]
- Tracking in ink; lock and truck as line icons. No WhatsApp help added.

### Account (`account.m360.ar.*`)
- CSS only: 48 px fields, 52 px button, tabs 44 px, the reasons box calm, "forgot password" 44 px. [V8, V4]
- Not done: errors at the fields, show-password. [B10]

### Editor (`editor.*`, `editor-text.*`)
- Layout untouched (compared with `before-prepay/editor*.png`: same positions, same 3 and 15 small boxes). It gets
  the warmer neutral tokens and the line-icon shield on its guarantee line; nothing else.

---

## 4. The three journeys, phone, Arabic (today → mine)

Counting as in the audits. Screens = 740 px. Positions from `work/measure.json`, heights from `out/report.json`.

### J1. Home → a mug with a ready Christmas design → in the cart

| | Today (discover.md) | Mine |
|---|---|---|
| Route | button → product picker → "مج سيراميك" → theme chip (13th of 33) → design → scroll → add | season line → «مج» chip → design → «ضيف للسلة» |
| Taps | 6 | **4** |
| Sideways swipes | 0 to 3, plus scrolling inside the phone's picker | **0** («مج» and «الكريسماس» are both in view) |
| Vertical scrolling | about 1.8 screens (0.6 at the least) | **0 at the least**; about 1.1 screens to compare the first 8 designs |
| Decisions | 6 | 5 (door, product, design, size, add or edit) |
| Pages | 4 | 4 |
| Button on arrival at the design | no, 0.5 screen down | yes, in the bar |

Search first ("كريسماس"): today "nothing found"; mine one line with 36 designs, 1 more tap.

### J2. Home → my own T-shirt → the editor opens

| | Today | Mine |
|---|---|---|
| Route | "shop all" → (page jumps 5.3 screens) → red button on the card → empty editor | price pill «تيشيرتات من ٤٥٠ ج.م.» → product page → «صمّم بنفسك» in the bar |
| Taps | 2 | 2 |
| Scrolling | 0 by hand, one automatic jump of 5.3 screens | **0, no jump** |
| Decisions | 3 | 2 |
| Pages | 2 | 3 (she now passes the product page) |
| What she saw first | nothing of colours, sizes, extras, guide, ready designs | name, price, size extras, size guide, and "ready designs (141)" beside "design it yourself" |

The old two-tap shortcut (the card's red button) is still there.

### J3. Item in the cart → order placed, and I know what happens next

| | Today (buy.md) | Mine |
|---|---|---|
| Taps, shortest | about 7 | 7 (8 if she changes the way to pay) |
| Fields | 7 shown, 5 required, 2 optional | 6 shown + 1 folded; 5 required |
| Decisions | 1 (delivery) | 2 (delivery, way to pay; the first is pre-chosen) |
| Cart + checkout | 3.9 screens (2,884 px) | 3.8 (2,827 px) |
| Pay button | 3.3 screens down | 3.3 (2,459 px) |
| Name field to button | 1.6 screens | **1.9** (the payment choice and guarantee are in between) |
| Total and next step while typing | nothing on screen | the bar, all the way |
| Order page | 3.0 screens (2,229 px) | 3.1 (2,306 px) |
| Payment on the order page | 2.1 screens down | **first screen**, y=216 |
| Guarantee / save your orders | 2.3 / 2.6 screens down | y=518 / right under the box |

Honest reading: J3 is not shorter in taps or length. It is calmer, says the amount three times less ambiguously,
and answers "what now" on the first screen. Whether the customer knows she has paid still depends on the real
payment step (section 7).

---

## 5. What it takes to build for real

(a) CSS only · (b) page HTML/JS · (c) the main chat's files (`src/app.js`, `public/js/editor.js`,
`public/js/i18n.js`, `public/js/admin.js`) · (d) new data or backend.

| Page | Change | Kind |
|---|---|---|
| All | Tokens, type scale, buttons, chips, fields, cards, focus ring, reduce motion, warm placeholders, footer | (a) |
| All | Emoji → line icons: about 12 places in templates and strings | (b) + (c) for the strings in `i18n.js` |
| Header | Cart icon, fade class on the chips row, "Products" → `/#shop`, footer dot | (b) `common.js` and the header snippet in each page |
| Header | The ready-designs line in search | (b) `site-search.js`; the count needs the designs list (load it when search opens) or a small count from the server (c) |
| Home | Look of banner, crop marks, points as a list, rows, badges, questions, sticky category chips | (a) |
| Home | Order of blocks; 12 category tiles in place of 3; price pills; first-row and chip order; "how it works" as an opening card on phones | (b) `index.html` |
| Home | Season line | (b); its count needs the designs list or one number from the server (c) |
| Product | Name and price above the photo, 5:4 photo with views on it, one row of themes, 44 px buttons, no express pill | (a) (cleaner with two lines moved in `product.html`) |
| Product | Facts by the price, size extras, the bar, season-first themes | (b) `product.js` |
| Designs | 44 px row with fade, cards | (a) |
| Designs | Product picture chips, themes chip and sheet with counts, season first | (b) `designs.js` |
| One design | **The bar is CSS only** (the page's own price and button, fixed); smaller picture | (a) |
| One design | Folded product strip, facts, shipping under the price | (b) `design.js` |
| Cart | Fields, cards, item layout, delivery cards, free-shipping look, computer two-column layout | (a) once the form has its two wrappers |
| Cart | Two wrappers in the form, discount code and free-shipping note moved, folded note and help, one class on a ready design's proof, the bar that stays (3 lines), bar label, amount on the button | (b) `cart.html` |
| Cart | The three ways to pay as a real choice sent with the order | (b) + **(d)** |
| Order | Status card, "save your orders" moved up, no repeated title on the first visit, WhatsApp button colours | (b) `order.html`, colours (a) |
| Order | The payment's state | **(d)** |
| Account | Everything shown | (a) |
| Editor | Tokens and the shield icon | (a) |
| Words | about 45 new or changed strings, both languages, written in `revamp.js` (the main ones in section 7, point 6) | (c) `i18n.js` |

Effort: header and footer small · home medium · product small to medium · designs medium · one design small ·
cart and checkout medium (large with the real payment step) · order small to medium (plus the payment state) ·
account small · editor none.

Order of stages:
1. **The system, CSS only**, on every page. No behaviour changes; the site already looks like the pictures in
   colour, type, buttons, fields, chips.
2. **Product and design pages**: first screen, the two bars, the facts by the price.
3. **Home**: order of blocks, category tiles, price pills, short "how it works".
4. **Ready designs filter** and the search line.
5. **Cart and checkout layout**: two cards, lighter items, the bar that stays, computers.
6. **Payment and the order's status card**, once the owner has settled how the money is collected.

---

## 6. Faked in the mock-up

1. **Nothing is paid.** The three ways to pay are radio buttons kept in the browser tab only; they are not sent
   to the shop. «ادفع … وأكّد الطلب» places the order exactly as today.
2. **Order page payment row**: shows the amount, the chosen way and the existing "nothing to pay the courier"
   line. Under it a dashed note marks the place for the payment's state and the next step. No such state exists.
3. **Search line**: counts ready designs in the browser with a simple match on names and themes, after
   downloading the whole designs list (416 KB). The real one should reuse the designs page's search or a server
   count. It matched for "كريسماس" (36 = 36); multi-word searches such as "مج كريسماس" are not solved [D6].
4. **Home block order** is done with CSS `order`; the reading order for a keyboard or screen reader does not
   follow. In the real page the blocks move.
5. **Season line and the bar's "(106)"**: real numbers, but each costs the mock-up a second download of the
   designs list.
6. **Category tiles**: the photo per category is a short hand-written list in the script.
7. **Short words on the product chips** («تيشيرت», «مج», «شنطة»…) and all new wording live in the script, not in
   `i18n.js`.
8. **Emoji** are swapped by a script that watches the page; a ready design's one-line proof gets its class the
   same way.
9. **Editor**: still says «أضف إلى السلة» while the design page says «ضيف للسلة».
10. `text-wrap: pretty / balance` works in current Chrome and Safari; older browsers wrap as today.

---

## 7. Risks and open questions for the owner

1. **How is the money collected, and when?** Until that exists, "pay" on the button and the status card's payment
   row must not go live. (B1 is a product gap, not a look.)
2. Does the customer choose the way to pay at checkout, and is card the right one to pre-choose?
3. The four points and "how it works" now come after the first row and the categories. Both places were approved
   under the banner on 26 and 27 Nov. OK to move, or keep them directly under the banner (products then start
   about 420 px lower)?
4. "How it works" on phones opens on a tap. Kept, but folded: OK?
5. The three picture tiles are replaced by the twelve category tiles. OK?
6. Wording to approve: «صمّم بنفسك» (was «صمّم من الصفر»), «ضيف للسلة», «ادفع … وأكّد الطلب», «مفيش منتج
   بالاسم ده.», the shorter designs lead, «تسوّق حسب القسم», «موسم الكريسماس», the three guarantee points at
   checkout, «ضيف ملاحظة للمندوب (اختياري)».
7. Shipping 75, free from 1,500, express +100, second side +100 now show on product pages. Are these final?
8. The season line only knows Christmas (the one rule in the code). Who sets the next seasons?
9. "Best seller" and "what people are printing right now" before the first sale [D19]: untouched, still open.
10. Risk of the direction itself: it will still read as a well-kept shop rather than a brand with attitude;
    magenta stays a small mark. If the owner wants the logo to lead, that is direction B.
11. Risk in the build: the old stylesheet has many one-off rules; stage 1 needs a pass over pages I did not draw
    (photos, kids' books, guarantee, privacy, invoice, admin) to check nothing inherits a bad mix.

---

## 8. Self-check

Final run, `out/report.json`. "Today" = `LAB/before-prepay/report.json`; ¹ = my own `before-prepay/` (same
tool, no mod); ² = `LAB/before/` (no launch-wording picture exists).

| Picture | Height px (screens), mine | today | Sideways | Errors | Small targets, mine | today |
|---|---|---|---|---|---|---|
| home.m360.ar | 5893 (8.0) | 6007 (8.1) | 0 | 0 | 1 | 12 |
| product-mug.m360.ar | 5596 (7.6) | 5722 (7.7) | 0 | 0 | 2 | 22 |
| product-tshirt.m360.ar | 5809 (7.8) | 5839 (7.9) ¹ | 0 | 0 | 8 | 29 |
| designs.m360.ar | 4120 (5.6) | 4089 (5.5) ¹ | 0 | 0 | 1 | 37 |
| design.m360.ar | 1451 (2.0) | 1462 (2.0) | 0 | 0 | 2 | 10 |
| cart-empty.m360.ar | 740 (1.0) | 740 (1.0) ¹ | 0 | 0 | 1 | 5 |
| checkout.m360.ar | 2827 (3.8) | 2884 (3.9) | 0 | 0 | 5 | 28 |
| order.m360.ar | 2306 (3.1) | 2229 (3.0) | 0 | 0 | 1 | 9 |
| account.m360.ar | 910 (1.2) | 858 (1.2) ¹ | 0 | 0 | 1 | 8 |
| editor.m360.ar | 740 (1.0) | 740 (1.0) ¹ | 0 | 0 | 3 | 3 |
| editor-text.m360.ar | 740 (1.0) | 740 (1.0) ¹ | 0 | 0 | 15 | 15 |
| home.m360.en | 6208 (8.4) | 6290 (8.5) ¹ | 0 | 0 | 1 | 12 |
| product-mug.m360.en | 5835 (7.9) | 5876 (7.9) ¹ | 0 | 0 | 2 | 22 |
| checkout.m360.en | 2930 (4.0) | 2931 (4.0) | 0 | 0 | 6 | 29 |
| home.desk.ar | 5276 (6.6) | 5686 (7.1) | 0 | 0 | 19 | 56 |
| product-mug.desk.ar | 3450 (4.3) | 3589 (4.5) ² | 0 | 0 | 24 | 77 |
| checkout.desk.ar | 1798 (2.2) | 1613 (2.0) | 0 | 0 | 20 | 38 |

- Sideways scroll 0 on all 17. Page errors and `revamp.js` errors 0 on all 17. No scene failed; `checkout` and
  `order` still add to the cart, fill the form and place the order through the real controls.
- Small targets fell on every shop page, are unchanged in the editor (3 and 15), and grew nowhere. What is left on phones: the language pill (36 px visible,
  44 px tap area), colour circles (40 px, 44 px area), the cart's ticks and radios (22 px boxes inside 44 px
  labels), one inline "Sign in" link at 43 px in English.
- Taller than today: the order page (+77 px), the account page (+52 px, bigger fields), the designs page (+31 px),
  the computer checkout (+185 px overall, because the details sit under the items; its pay button moved up to the
  first screen).
- Rounds: three full draw / look / fix passes over the main set, then single redraws after each late fix.

Defects I know are still in a picture:
1. Ready-design pictures not yet drawn by the shop show as empty paper boxes (`designs.m360.ar` slice 2,
   `product-mug-scrolled`). The shop draws them one at a time [D13]; not addressed.
2. «فودافون كاش» takes two lines in its payment card at 360 px.
3. English delivery cards take three lines each (two in Arabic).
4. The embroidery icon on the T-shirt page is a rough drawing.
5. The dashed "place for the payment's state" note on the order page is a note to the owner, not customer text.
6. Under the sticky category chips on the home page, cards pass with a hard edge
   (`out-extra/home-category-home.m360.ar.png`).
7. In whole-page pictures the bottom bar appears once, about 670 px down the first slice, over the content: the
   capture, as the brief says.
8. One request in my extras run answered 404 (`/api/library/hb-net-fasal`). It is the designs page's own request
   for one design; my script never asks for that address. I did not check it against today's page.
