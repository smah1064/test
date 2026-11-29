# Judge's verdict: today's site and three redesign directions

Judged 28 Nov 2026 from the four picture sets in `LAB/judge/shots/{before,a,b,c}/` and their `report.json`,
then the three write-ups, the audits and the designers' code (read only). Picture names below are relative to
`LAB/judge/shots/<set>/`.

**How I looked.** Every picture in the four sets, scene by scene, before any write-up. The phone sheets in
`judge/shots` are 180 px per slice, not the 360 px the brief describes (they were halved twice), so text in them
cannot be read. I read the same pictures at full size from their source, `LAB/final/<set>/*.full.png`, cut into
360 x 740 screens with the four sets side by side. I also ran two small probes through the browser lock
(`judge/work/probe.js`, `probe2.js`) to settle one doubt (see "Capture problems" at the end).

---

## 1. The pick

**B, «علامات القص» (Crop marks): 77.3 / 100.** Runner-up C (72.0), then A (71.5); today's site 45.8.

1. B is the only one whose phone home page shows real products with prices, a search box and a way to browse
   on the first screen, and whose product page shows price, sizes, delivery cost, how to pay and the guarantee
   before any scrolling.
2. Its look comes straight from the logo (black ink, magenta corner marks), so it is the one a customer would
   remember, and it is the cleanest on the rule check.
3. Its order page is the only complete "what happens next" first screen with no unfinished note in it.
4. It is also the dearest and riskiest to build of the three, and it has one real gap (no way to the sections
   from a product page on a phone) that must be closed first.
5. A and C are level within my margin of error. A is the cheap, safe fallback; C is a different bet (a gift
   shop) that only the owner can make.

---

## 2. Scores (0 to 10, weighted)

| # | Criterion | Weight | Today | A | B | C |
|---|---|---|---|---|---|---|
| 1 | Clear on a phone, in Arabic | 25 | 4 | 7 | 8.5 | 7 |
| 2 | The journeys | 20 | 4 | 7.5 | 8 | 7.5 |
| 3 | Safe to pay in advance | 15 | 3.5 | 7.5 | 7.5 | 8 |
| 4 | Brand and craft | 15 | 4 | 6.5 | 8 | 7 |
| 5 | Easy for everyone to use | 10 | 3.5 | 7 | 8 | 8.5 |
| 6 | Cost and risk to build | 10 | 10 | 7.5 | 5 | 5 |
| 7 | Fits the whole range | 5 | 6 | 7 | 7.5 | 7 |
| | **Weighted total / 100** | | **45.8** | **71.5** | **77.3** | **72.0** |

Arithmetic (score x weight / 10): today 10 + 8 + 5.25 + 6 + 3.5 + 10 + 3 = 45.75; A 17.5 + 15 + 11.25 + 9.75 +
7 + 7.5 + 3.5 = 71.5; B 21.25 + 16 + 11.25 + 12 + 8 + 5 + 3.75 = 77.25; C 17.5 + 15 + 12 + 10.5 + 8.5 + 5 + 3.5
= 72.0. Halves rounded up.

### Evidence for every cell

**1. Clear on a phone, in Arabic (25)**

| | Score | Evidence |
|---|---|---|
| Today | 4 | `home.m360.ar.sheet1.png`: the first screen is a text card with two stacked buttons and no product or price (products start on screen 3); on `product-mug.m360.ar.sheet1.png` the price is cut by the bottom edge and there is no action. |
| A | 7 | `home.m360.ar.sheet1.png`: season line, what the shop is, two buttons side by side and two price pills (T-shirts from 450, mugs from 250) on screen 1, but products only on screen 2, and names are set thin beside bold prices. |
| B | 8.5 | `home.m360.ar.sheet1.png`: search box, Christmas band, headline, two buttons and three products with names and prices (450, 250, 950) all on screen 1; `product-mug.m360.ar.sheet1.png` shows name, price, sizes, delivery, payment and guarantee before scrolling. |
| C | 7 | `home.m360.ar.sheet1.png`: calm and easy to read, occasions with counts and "from" prices on screen 1, but it never says you can design it yourself and shows no product price until screen 2; `designs.m360.ar.sheet1.png` cuts design names with "…". |

**2. The journeys (20)**

| | Score | Evidence |
|---|---|---|
| Today | 4 | Audits: J1 6 taps plus the phone's 101-line picker; J2 2 taps but an automatic 5.3-screen jump into an empty editor; `order.m360.ar.sheet1.png` puts payment 2 screens down. |
| A | 7.5 | J1 4 taps (season line on `home.m360.ar.sheet1.png`, «مج» chip on `designs.m360.ar.sheet1.png`, add bar on `design.m360.ar.sheet1.png`); J2 2 taps with no jump; J3 still 7 taps; hides "order again" on `order.m360.ar.sheet1.png`. |
| B | 8 | J1 4 taps and J2 2 taps starting from a T-shirt card that is on screen 1 (`home.m360.ar.sheet1.png`); numbered steps in `checkout.m360.ar.sheet1.png`; but `product-mug.m360.ar.sheet1.png` has no way to the sections except logo, search or Back. |
| C | 7.5 | J1 4 taps from the Christmas tile (`home.m360.ar.sheet1.png`); J3 has the best aid, a bar that names what is still missing (`checkout.m360.ar.sheet1.png`); J2 starts from a header chip that is half cut at the screen edge. |

Claimed counts checked: all three claim J1 6 → 4 taps, J2 2 → 2, J3 7 → 7. Each step's control is on a first
screen in the pictures, so I accept them. None shortens checkout; all three say so honestly.

**3. Safe to pay in advance (15)**

| | Score | Evidence |
|---|---|---|
| Today | 3.5 | `checkout.m360.ar.sheet1.png`: a red-bordered box that reads as a warning, a button with no amount, the guarantee as a small line under the button; payment is not on the first screen of `order.m360.ar.sheet1.png`. |
| A | 7.5 | `checkout.m360.ar.sheet1.png`: calm box, three ways to pay, "you pay 625 now, nothing for the courier", three guarantee points, amount on the button; `design.m360.ar.sheet1.png` is the only one to show "+ delivery 75" beside the price; but `order.m360.ar.sheet1.png` carries a note addressed to the owner. |
| B | 7.5 | `product-mug.m360.ar.sheet1.png` states delivery, payment and guarantee on screen 1 and `order.m360.ar.sheet1.png` is the most complete first screen (payment, now, delivery day, guarantee); at the pay step in `checkout.m360.ar.sheet1.png` the guarantee is one line only. |
| C | 8 | `checkout.m360.ar.sheet1.png`: three guarantee points directly above the pay button and a bar that ends with "all set: review and pay"; `order.m360.ar.sheet1.png` puts payment first; marked down for the two "shows here" placeholder lines. |

No direction names a gateway, a number, a card form or a link. All three put "pay 625" on the button, which the
design brief allowed, although nothing in the shop collects money yet.

**4. Brand and craft (15)**

| | Score | Evidence |
|---|---|---|
| Today | 4 | Emoji used as icons and a blue-grey look unrelated to the logo (`product-mug.m360.ar.sheet1.png`); on `product-mug.m360.en.sheet1.png` the "Ready designs on this product" title overlaps its sub-line. |
| A | 6.5 | Tidy and consistent (`home.desk.ar.p1.png`, `checkout.desk.ar.p1.png`), but it is today's shop on warmer paper: the orange-red button still sits beside a magenta logo and nothing is memorable. |
| B | 8 | `home.desk.ar.p1.png` and `product-mug.m360.ar.sheet1.png`: the logo's black and its magenta corner marks become the whole system (photo corners, selected card, active tab); marked down for the colour circles wrapping on `product-tshirt.m360.ar.sheet1.png` and uneven buttons on `home.m360.en.sheet1.png`. |
| C | 7 | `home.desk.ar.p1.png`: the most polished and gentle look (arches, pills, green), but the blocky logo sits apart from it, three accent colours compete (green, pink, magenta), and names are clipped on `designs.m360.ar.sheet1.png`. |

**5. Easy for everyone to use (10)**

| | Score | Evidence |
|---|---|---|
| Today | 3.5 | `report.json`: 12 to 37 controls under 44 px on every phone page; 40 px fields and pale grey text in `checkout.m360.ar.sheet1.png`; white on green WhatsApp button on `order.m360.ar.sheet1.png`. |
| A | 7 | `report.json`: 1 to 8 small controls per phone page; the language button is 36 px tall in every phone picture (`home.m360.ar.sheet1.png`); fields 48 px. |
| B | 8 | `report.json`: 0 small controls on every phone page except the cart's tick boxes; fields 50 px with bold labels (`checkout.m360.ar.sheet1.png`); English and computer layouts sound apart from the uneven buttons on `home.m360.en.sheet1.png`. |
| C | 8.5 | `report.json`: 0 small controls on every phone page, the only set to manage it; fields 48 px, large tick boxes (`checkout.m360.ar.sheet1.png`), an eye to show the password (`account.m360.ar.sheet1.png`). |

Sideways scroll is 0 and page errors are 0 in all four sets, all 17 scenes.

**6. Cost and risk to build (10)**

| | Score | Evidence |
|---|---|---|
| Today | 10 | By definition. |
| A | 7.5 | Same blocks, same font, same action colour; its first stage is styling only and already gives the look of `account.m360.ar.sheet1.png` and most of `checkout.m360.ar.sheet1.png`; page work is needed for the home order, the bars and the checkout grouping. |
| B | 5 | Everything A needs, plus a new phone header and bottom bar with a sections sheet (`home.m360.ar.sheet1.png`), a second menu row on computers (`home.desk.ar.p1.png`), five font families, and testing of fixed bars on real phones. |
| C | 5 | Everything A needs, plus the occasion tiles on `home.m360.ar.sheet1.png`, which need a small new summary from the server and a photo per occasion (the Christmas tile loads a 2.9 MB file today), a sections sheet, four font families and a new headline. |

In all three the three ways to pay are not sent with the order and the payment state on the order page does not
exist; both need new work in the shop's server whatever the look.

**7. Fits the whole range (5)**

| | Score | Evidence |
|---|---|---|
| Today | 6 | Neutral, so nothing is excluded, and nothing is helped: categories are 5 screens down on `home.m360.ar.sheet1.png`. |
| A | 7 | Twelve category tiles with counts on screen 2 of `home.m360.ar.sheet1.png` cover everything evenly; its season line only knows Christmas. |
| B | 7.5 | The 11 sections with photo, count and lowest price on `home.m360.ar.sheet1.png` and as a menu row on `home.desk.ar.p1.png` serve business print, clothes and gifts equally; the heavy black type is less tender for wedding and baby pieces. |
| C | 7 | Occasions on `home.m360.ar.sheet1.png` suit gifts, weddings, kids and every coming season best, but business print and "a T-shirt for me" are pushed behind a gift headline. |

---

## 3. Page by page

| Page | Winner | Why |
|---|---|---|
| Home | B | Products, prices, search and the Christmas link on the first phone screen; C's "what's the occasion?" row is the best single idea to borrow. |
| Product | B | Name, price, sizes, delivery, payment and guarantee before scrolling, both ways to start fixed at the bottom, design cards with their two buttons side by side; needs the colour-circle fix. C is close and the shortest page. |
| Ready designs | B | Product picture tiles and one row of themes above the first cards, count beside the title; C adds "on <product>" under each price, worth taking. |
| One design | A | The fixed bar shows the price with "+ delivery 75" beside "add to cart": the only one that answers "what will it cost" at the decision. |
| Cart and checkout | C | The bar says what is still missing, then "all set"; three guarantee points sit right above the pay button; shortest on a computer; no control under 44 px. |
| Order | B | The only first screen with thanks, number, total, payment, what happens now, delivery day and guarantee and no unfinished note; "order again" moved down, not removed. |
| Account | C | Same form, plus "forgot password" beside its label and an eye to show the password; shortest. |
| Header and navigation | B | A real search box and a thumb-reach bottom bar on phones, a full sections row on computers; but only with a way to the sections added on product, design and cart pages. |

---

## 4. Rule check

No direction has sideways scroll, broken RTL, cash on delivery, invented reviews or numbers, a gateway name,
account number, card form or "you will get a link", a changed logo, the word «محل», WhatsApp help on the order
page, one-button product cards, starter designs, a fuller footer or reworded paper sizes. Arrows point the right
way in Arabic in all three. Delivery prices and days shown are the ones the pages already state.

**A: FAIL on two small points (each a one-line fix).**
- A real control is hidden: the "order again" button does not show on the page right after ordering
  (`a/order.m360.ar.sheet1.png`; the designer says so). It returns on later visits. B and C moved it down instead.
- A control A restyled is still under 44 px: the language button, 36 px tall, on every phone picture
  (e.g. `a/home.m360.ar.sheet1.png`; `report.json` lists `.btn 70x36` on all nine Arabic phone pages). The
  write-up claims a 44 px tap area; I found nothing in its styles that gives one.
- Not counted: colour circles are 40 px as today with a larger tap area already in the shop's styles; cart tick
  boxes are 22 px as today.

**B: PASS.**
- Only small controls left on phones are the cart's tick boxes and delivery radios, 22 px drawn boxes as today
  (`b/checkout.m360.ar.sheet1.png`).
- To say plainly, though it is a design choice and not a listed breach: on phones the menu chips are gone from
  every page, and on product, design and cart pages the bottom bar is the page's own action, so the sections
  cannot be reached there except by the logo, search or Back (`b/product-mug.m360.ar.sheet1.png`). The owner
  accepted today's header on 26 Nov.

**C: PASS.**
- Two "shows here" placeholder lines are inside customer boxes (`c/checkout.m360.ar.sheet1.png`,
  `c/order.m360.ar.sheet1.png`). The design brief allowed a neutral line there; they must not ship.
- The home headline is replaced by «هدية معمولة مخصوص». Not a rule breach, but it changes what the shop says it
  is and needs the owner's word.
- "Who is the gift for?" uses the occasions the products already carry and the existing product search, so it
  is not an invented feature.

---

## 5. Defects seen, per direction

Not counted for anyone: empty cards far down the long design lists (same places in all four), and the blank
T-shirt card in A's and C's phone home pictures (see "Capture problems").

**A**

| File | What | Severity |
|---|---|---|
| `order.m360.ar.sheet1.png` | Dashed note inside the customer's status card that speaks to the owner («مكان حالة الدفع… هتتحدد مع صاحب الموقع»). | medium |
| `order.m360.ar.sheet1.png` | "Order again" hidden right after ordering. | medium |
| `home.m360.ar.sheet1.png` (and every phone picture) | Language button 36 px tall. | medium |
| `home.m360.ar.sheet1.png`, `product-mug.m360.ar.sheet1.png`, `designs.m360.ar.sheet1.png` | Product and design names in thin type beside bold prices, so the name is the weakest thing on the card; some design names cut with "…". | low |
| `checkout.m360.ar.sheet1.png` | «فودافون كاش» breaks onto two lines in its payment tile. | low |
| `checkout.m360.en.sheet1.png` | English delivery cards take three lines each; one link is 43 px. | low |
| `product-tshirt.m360.ar.sheet1.png` | The embroidery icon is a rough drawing. | low |

**B**

| File | What | Severity |
|---|---|---|
| `product-mug.m360.ar.sheet1.png`, `product-tshirt.m360.ar.sheet1.png`, `design.m360.ar.sheet1.png` | No way to the sections on product, design and cart pages on a phone (chips gone, bottom bar replaced by the page's action). | high |
| `product-tshirt.m360.ar.sheet1.png` | Seven colour circles wrap as six plus one alone on a second line. | medium |
| `home.m360.en.sheet1.png` | In "All products" the two buttons of a row sit about 21 px out of level when one name takes two lines (Hoodie / Crewneck Sweatshirt). The write-up says card buttons line up. | medium |
| `checkout.m360.ar.sheet1.png` | At the pay step the guarantee is a single line: no "7 days", no "reprint or refund". | low |
| `home.m360.ar.sheet1.png` | Loose gap of about 50 px between price and buttons on "All products" cards with short text. | low |
| `home.desk.ar.p2.png` | The "not sure where to start?" banner is mostly empty on a computer. | low |
| `checkout.desk.ar.p1.png` | Step ٣ (pay) sits in the side column above step ١, so the numbers read out of order. | low |
| designer's `journeys/j1-3-designs-christmas-mug.png` | With a product chosen, the count beside the title wraps to two lines. | low |

**C**

| File | What | Severity |
|---|---|---|
| `checkout.m360.ar.sheet1.png`, `checkout.desk.ar.p1.png`, `order.m360.ar.sheet1.png` | Dashed placeholder lines «خطوة الدفع بتظهر هنا.» and «حالة الدفع بتظهر هنا.» inside the payment boxes. | medium |
| `designs.m360.ar.sheet1.png`, `product-mug.m360.en.sheet1.png` | Design names cut after two lines with "…", so different cards read the same («كارت كريسماس سعيد (شراب…»). | medium |
| `product-mug.m360.ar.sheet1.png`, `product-tshirt.m360.ar.sheet1.png` | A cut-off chip shows beside the pinned «الأقسام» button in the header row. | low |
| `home.m360.ar.sheet1.png` | The «تيشيرتات» header chip, the door for "my own T-shirt", is half cut at the screen edge. | low |
| `home.m360.en.sheet1.png` | The four reassurance points without frames wrap untidily in English; occasion tiles break their second line. | low |
| `order.m360.ar.sheet1.png` | The "send the link to my WhatsApp" label wraps to two lines inside its pill. | low |
| `product-mug.desk.ar.p1.png` | The guarantee row's arrow sits alone at the far edge of its card. | low |
| `editor.m360.ar.full.png` | The guarantee line keeps its emoji shield (A and B replaced it). | low |

**Today (for comparison):** title overlapping its sub-line on `product-mug.m360.en.sheet1.png`; six rows of theme
chips before the first design on `product-mug.m360.ar.sheet1.png`; emoji as icons throughout.

---

## 6. The best mix

Taking these parts would beat B as drawn. None clashes if drawn in B's own shapes and colours.

1. **From C: the checkout bar that says what is still missing**, then "all set: review and pay". B already has
   the bar; this is wording and a small rule. No clash.
2. **From C and A: the three guarantee points above the pay button** (reprint or refund, within 7 days of
   delivery, nothing to send back), in B's green band, not C's pink box.
3. **From A: "+ delivery 75" under the price** in the fixed bar on the one-design page, in place of B's
   "printed specially for you".
4. **From C: the "what's the occasion?" row**, placed under B's first product row and drawn as B's square
   tiles. It gives gift buyers a door without changing the headline and replaces the Christmas-only band after
   the season. Costs extra: it needs the small summary per occasion and a photo for each.
5. **From C: "on <product>" under the price** on ready-design cards, and the large tick boxes in the cart.
6. **From A: questions in two columns on a computer**, which uses the empty third of the page.

Do not take: C's headline (a separate owner decision), C's pink guarantee box (a third accent colour in B's
system), A's hidden "order again".

---

## 7. What to fix in B before building it

1. Give phones a way to the sections on product, design and cart pages (for example a sections button in the
   header). Today's chips offer that; B removes it.
2. Keep the seven colour circles on one line on the T-shirt page.
3. Level the two buttons in a row of product cards when one name is longer (seen in English, will happen in
   Arabic with long names).
4. Put the three guarantee points at the pay step.
5. Cut the fonts from five families to as few as carry the look, and check the heavy banner lettering with the
   owner on wedding and baby pages.
6. Test the fixed bottom bars on real iPhones and Samsung phones, with the keyboard open in the checkout form.
7. Do not ship "pay … and confirm" on the button, or the three payment tiles, until payment really works.
8. Tighten the loose gap in product cards and the half-empty banner on computers; stop the designs count
   wrapping when a product is chosen.
9. Check the pages that were not drawn (photo prints, kids' books, guarantee, privacy) after the new styles.

---

## 8. What only the owner can decide

1. How and when the money is really collected. Nothing on the site takes a payment today; every direction only
   leaves a place for it. Until this is settled the pay step and the order page cannot be finished.
2. Black buttons with magenta used only as marks, and the orange-red retired (B). Or green (C). Or keep the
   orange-red (A).
3. On phones, a short header with a bottom bar instead of the chips row he accepted on 26 Nov (B).
4. "How it works" moved below the first products and shortened to three words on phones. All three do this;
   its place was approved on 27 Nov.
5. Whether the shop should lead with gifts («هدية معمولة مخصوص», C). If yes, that changes the pick.
6. The new wording: «صمّم بنفسك» for «صمّم من الصفر», «ضيف للسلة», the pay button, the Christmas line.
7. "Best seller" on products before the shop has sold anything. All three left it as today.
8. Which occasion leads after Christmas, and who sets the dates.
9. Whether delivery 75, free from 1,500 and express +100 are final, since they would now show on every
   product page.
10. Whether one way to pay should be chosen for the customer in advance.

---

## 9. How sure I am

Fairly sure of the order at the top: B leads by about five points, more than the two or three points my scores
could move on a second look, and it leads on the two heaviest criteria. I am not sure of second place: A and C
are half a point apart and are different bets, not better and worse.

What would change my mind:
- The owner refuses the bottom bar or black buttons: B loses its structure. Then A if money and time are tight,
  C if most customers buy gifts.
- Fixed bars misbehave on real phones, or five fonts load slowly on Egyptian mobile data: B drops, A rises.
- The owner wants the shop known as a gift shop: C, with B's first-screen products and order page.
- A tight budget before opening: A stage 1 (styles only) is the safest thing to ship, and B can follow later.

---

## Capture problems the lead should know about

1. **Judge phone pictures are half size.** `tools/judgeshots.js` halves sheets that `render.js` had already
   reduced to 360 px, so the judge set has 180 px slices. I judged from `LAB/final/` at full size.
2. **A blank T-shirt card in A's and C's phone home pictures** (best sellers, "wear your design", all products;
   Arabic and English; `LAB/final/a|c/home.m360.*`). It is an artefact of the one-shot full-page picture at 2x:
   the photo is loaded and shows normally when the screen is scrolled to it (`judge/work/x/probe-compare.png`).
   I did not count it. If the owner's report uses those pictures, they should be redrawn, or A and C will look
   broken beside B.
3. My working notes and scripts are in `LAB/judge/work/` (notes.md, montage.py, probe.js, probe2.js).
