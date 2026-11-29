# ebda3.me: the look of the site as a system, and its accessibility

Visual / brand and accessibility review. Phone (360 x 740) in Arabic first, then English, then computer (1366 x 800).

- Numbers: `LAB/audit/visual-data.json` (measured from the real pages of the local copy: 17 phone scenes in each
  language, the 4 launch-wording copies, 6 computer scenes in each language, plus extra checks).
- Scripts and close-up pictures: `LAB/audit/visual-work/` (`measure.js`, `probe.js`, `aggregate.js`, `closeup-*.png`,
  `focus-*.png`).
- "Before" pictures named below are in `LAB/before/` unless the name starts with `visual-work/` or `before-prepay/`.
- Counts are "visible pieces of text" or "visible controls" on the Arabic phone pages unless said otherwise.
- Nothing here touches the owner's refused list. The two buttons on product cards stay; I only ask that they look
  the same everywhere.

---

## 1. The design system as it is

**In four words: tidy, friendly, anonymous, cramped.** The pages are clean and the photos are warm, but nothing on
the page except the logo says "ebda3". Take the logo away and it could be any shop template.

### Fonts and type

| | What the code asks for | What is really drawn |
|---|---|---|
| Arabic | `Cairo` for everything | Cairo, self-hosted. **Only two files exist: 400 and 700.** The CSS asks for 400, 500, 600, 700, 800 and 900. Measured (`extraChecks.cairoWeightsReallyDrawn`): 300-500 draw as regular, 600-900 all draw as the same bold. |
| English | `ui-sans-serif, system-ui, …` (no brand font) | Whatever the device has: Roboto on Android, San Francisco on iPhone, Segoe on Windows (Inter on the test machine). The language button is always Cairo. |
| Numerals | Arabic-Indic digits in Arabic (٢٥٠ ج.م.), consistently; Latin digits only inside codes (A5, 3XL, phone numbers) | Cairo's own digits |

Type scale really in use (shop pages without the editor, 890 pieces of text):

- **18 font sizes**: 11, 12, 12.5, 13, 13.5, 14, 14.5, 15, 16, 17, 18, 19, 20, 22, 24, 26, 28, 32 px.
- 13 px = 277 pieces (31%), 14 px = 259 (29%). **41% of all text is 13 px or smaller, 71% is 14 px or smaller.**
  Only 19% is 16 px or more.
- **70% of text is bold** (626 of 890 ask for 600-900, which all draw as 700). The single most used style on the
  site is 13 px bold (209 uses: chips, small buttons).
- 13 line heights. Arabic body 1.45; headings 1.15 (hero 1.12). English body has **no line height set**
  ("normal" on 575 of 887 pieces).
- Page titles come in 5 sizes (22, 24, 26, 28, 32), section titles in 8 (14 to 24). Most are the
  browser's defaults: `styles.css` has no heading scale.

### Colour

| Token | Hex | Used for | Contrast |
|---|---|---|---|
| `--ink` | #171a21 | main text, dark chips, active states | 17.4:1 on white |
| `--ink-2` | #4a5160 | secondary text, labels | 8.0:1 |
| `--ink-3` | #7b8394 | "muted" text everywhere | **3.8:1 on white, 3.55:1 on the page grey: fails** |
| `--line` | #e3e6ec | card and field borders | 1.25:1 on white |
| `--bg` | #f6f7f9 | page background (cool blue-grey, hue 220°) | |
| `--card` | #ffffff | cards, header | |
| `--accent` | #ca3d1a | main buttons, links, selected option, progress, payment box border | white on it 5.0:1 |
| `--accent-soft` | #fff0eb | tints | |
| `--ok` / `--warn` / `--bad` | #138a4a / #b26b00 / #c62828 | states | green and amber fail on their own tints (see V7) |
| footer | #16181d | dark footer | |
| hero | #ffe7dc → #fff4ec → #eef7f4 → #e6f1fb | home banner gradient (peach to mint to sky) | |
| **logo** | **#231F20 + #EC008C** | lettering + magenta corner marks | magenta appears nowhere else on the site |

`styles.css` holds 135 different hex colours. Four tokens are used but never defined (`--muted`, `--danger`,
`--ok-soft`, `--bg-2`). The browser tab colour and favicon use a warm paper white (#FAFAF7); the page itself is
cool grey.

### Shapes, buttons, cards, chips

- **Corner radius: 18 different values on screen.** 8 px (213 uses), 12 (138), pill (124), 10 (100), circles, 14,
  18, 22, 6, 16, plus one-sided mixes. The token `--radius: 12px` exists but the file hard-codes 10 px 55 times and 8 px 26 times.
- **Shadows: 16 different.** One does almost all the work (the soft card shadow, 110 uses); the rest are one-offs.
- **Main (orange) button: 6 looks.** Heights 40, 44, 48, 51; radius 8, 10, 12; text 13, 14, 15, 16 px.
- **Plain (white) button: 26 looks.** Heights 28, 33, 40, 44, 46, 51.
- **Chips: 12 looks.** Pills and 8 px rectangles; heights 37, 38, 44, 73; text pure black #000 (chips never set a
  colour) while everything else is #171a21.
- **Cards: 24 looks.** Radius 10, 12, 14, 16, 22; 15 different paddings (10/12, 12, 14, 14/16, 16, 16/18, 18, 20…);
  with border, with shadow, with both, with neither.
- **Fields:** 12 looks; the checkout's are 40 px tall with 14 px text, search boxes 44 px with 16 px text.
- **Control heights in all:** 25 different, from 15 to 127 px. Of 435 controls, 231 are exactly 44 px and 124
  are lower (some of those have a larger invisible tap area).
- **Spacing:** 21 different gaps (8 px 314 times, 6 px 173 times, then 2, 12, 4, 1, 5, 20, 10, 14…); sections end
  with 28, 30, 40 or 44 px.

### Icons and pictures

- **Icons:** a good, consistent set of line icons drawn in the page (2 px stroke, round ends, accent or ink
  colour). Beside it, **11 different emoji used as icons** on customer pages: ✏️ (51 times), ⚡, 🚚, 💵, ✨, ✅, 🧾,
  📏, 🧵, 🔍, 🔒, and 🛡️ at launch. Characters as icons too: ‹ › ← → ✓ ✕ ▾ + ⋯.
- **Photography:** 119 product photos, all 960 x 1200 (plus 3 wide banner photos), one consistent style (light oak, soft daylight, a few
  props). This is the strongest brand asset on the site. Ready designs are shown on flat mock-ups over a cool grey
  gradient (#f1f3f6 → #e8ebf0), a different world from the photos.
- **Picture shapes on screen:** 4:5 (rows, product page), 4:3 (home grid, the same photos cropped), 16:10 (banner,
  tiles), 1:1 (ready designs, product photo frame on phones), 5:6 (product photo on computers).

### What the logo asks of the page

The logo is heavy black hand-cut lettering inside four magenta corner marks. The marks are a printer's crop marks,
and #EC008C is the printer's process magenta. So the logo says: **bold, made by hand, a real print shop.** It asks
the page for four things it does not get today:

1. **Its magenta, or at least its marks, somewhere beyond the header.** Today the only magenta on any page is a few
   pixels in the logo, next to large orange-red buttons 48° away on the colour wheel.
2. **Confidence in black and white:** big clear headings and strong contrast, not 13 px bold grey.
3. **Its paper:** the favicon sits on warm paper white; the pages sit on blue-grey.
4. **Some edge:** the logo is angular; every shape on the page is a soft pill or a rounded card.

---

## 2. Findings, ranked by impact

Severity is for a phone customer reading Arabic. Effort: small = a few CSS rules; medium = a pass over several
pages; large = new assets or layout.

### V1. Grey text is too pale to read (high, small)
- **Where:** every page. Product descriptions, the lines under "صمّم من الصفر / اختار تصميم جاهز", sizes next to the
  price, design categories, helper lines in checkout, the editor's hints.
- **What:** one token, `--ink-3` #7b8394, gives 3.81:1 on white and 3.55:1 on the page grey. The minimum for normal
  text is 4.5:1. **159 of 1,077 pieces of text (15%) on 14 of 17 pages fail because of it**, almost all at 11-14 px.
- **Cost:** the explanations that help a first-time customer decide are the hardest text to read, worst outdoors on
  a phone.
- **Shows it:** `product-mug.m360.ar.sheet1.png` (grey lines in the two choice cards),
  `visual-work/closeup-arabic-specimen.png` (the same sentence in #7b8394 and in #646b7a).
- **Fix:** change the one token to #646b7a (5.35:1 on white, 4.99:1 on grey). The home page already uses #5f6368
  for pack sizes for this reason.

### V2. Arabic type is small, and nearly everything is bold (high, medium)
- **Where:** everywhere; worst on product pages (66 pieces of 13 px bold on one page) and in card lists.
- **What:** 41% of text is 13 px or smaller. 70% of text is bold, because Cairo has only regular and bold on the
  site, and every "600" (the semi-bold meant for buttons, chips and labels) falls to full bold. Names, prices,
  buttons, chips, labels and badges all carry the same weight, so nothing leads. 18 sizes, many half a pixel
  apart (12, 12.5, 13, 13.5, 14, 14.5).
- **Cost:** slower reading, a flat page where the eye has no first stop, and a "small print" feel that works
  against trust. Arabic needs more size than Latin for the same ease.
- **Shows it:** `visual-work/closeup-row-card.ar.png` and `closeup-grid-card.ar.png` (name, price and both buttons
  all the same bold), `designs.m360.ar.sheet1.png`.
- **Fix:** a six-step scale for Arabic: 12.5 (legal only), 14 (secondary), 16 (body, buttons, fields), 18 (card
  titles), 22 (section titles), 28-32 (page titles). Line height 1.6 for body, 1.3 for headings. Use the two
  weights on purpose: bold for titles, prices and the main button only; regular for chips, second buttons, labels
  and descriptions. (Cairo is published in 500 and 600 too; adding one file is an option if the owner wants a
  middle weight.)

### V3. First screens: the product and its price arrive late, the action later (high, medium)
Measured positions on a 740 px screen (`extraChecks.firstScreenPhoneArabic`). The header alone is 111 px, 15% of
the screen, on every page.

| Page | Biggest thing on the first screen | Name | Price | First main action | Verdict |
|---|---|---|---|---|---|
| Home | title 32 px at 192 | - | - | 378 | Works. The photo (the proof) starts at 547 and is cut; only 25% of the screen is picture. |
| Product (mug, T-shirt) | photo frame 326 px + thumbnails 88 px | 600 | 717 (cut by the fold) | **891** | Photo is 56% of the screen with its thumbnails. No way to start is visible. |
| One ready design | preview card about 400 px | about 600-630 | about 1,020 | **about 1,070** | Add to cart is 1.4 screens down. |
| Ready designs | title 32 px at 143 | - | - | first design at 474 | 43 pieces of text and 48 controls before one full row of designs. |
| Cart | title 32 px at 143 | | | | A 32 px "سلة التسوق" takes about 90 px before the first item. |
| Photo prints | title 28 px | 127 | 226 | 409 | Right order, but 19 pieces of text in **14 different text styles** on one screen. |
| Kids' book | cover picture | 755 | 2,190 | 2,239 | Name below the first screen; price three screens down. |
| Account | reasons box | no page title | | 529 | Fine. |

- **Cost:** on the pages where people decide, the first screen is a photo and a menu. Name, price and action are
  the three things a buyer looks for.
- **Shows it:** `product-mug.m360.ar.sheet1.png`, `design.m360.ar.sheet1.png`, `book.m360.ar.sheet1.png`.
- **Fix (visual side only; the page-flow reviewers own the layout):** name and price above or over the photo; a
  4:3 photo frame on phones (about 245 px) with the thumbnails as dots; one page-title size (24-26 px on phones)
  so titles stop costing 100 px; fewer text styles per screen.

### V4. The same part looks different from page to page (high, medium)
- **Where:** all pages. Counts in section 1: main button 6 looks, plain button 26, chips 12, cards 24, fields 12,
  radii 18, shadows 16, page-title sizes 5.
- **Examples a customer meets in one visit:**
  - Main button: 51 px / radius 12 / 16 px text on the home banner; 44 / 10 / 14 on the home grid; 44 / 8 / 13 on
    product pages; **40 / 10 / 14 for "تسجيل الدخول", "ابعت الطلب", "ابدأ التصميم" in the empty cart and "روح
    للمتجر"**.
  - The base button is 40 px tall and the small one 33 px, both under the owner's 44 px rule. Each page is patched
    one by one (the CSS has "thumb-size buttons, step 1, step 2"). Still short on phones: cart "تعديل التصميم /
    حذف / شارك / ⋯" 33 px, order page buttons 40 px, product and ready-design category chips 37 px, photo-print
    option chips 38 px, "كبّر على التصميم" 33 px. (Some may have a larger invisible tap area; the visible size is
    what was measured.)
  - Category chips: one swiped row at 44 px on the home page, one swiped row at 37 px on Ready designs, and on
    product pages 17 chips wrapped over six rows (about 265 px of chips before the first design).
  - Cards on the home page alone: radius 22 (banner, tiles), 18 (row pictures), 16 (steps), 14 (trust points and
    grid pictures), 12 (everything else).
- **Cost:** the site feels assembled, not designed; customers must re-learn what is tappable on each page.
- **Shows it:** `home.m360.ar.sheet1.png`, `product-mug.m360.ar.sheet1.png`, `checkout.m360.ar.sheet1.png`,
  `account.m360.ar.sheet1.png`.
- **Fix:** write the system down as tokens and use them. Radius 8 / 12 / 20 / pill. Three button sizes (52 main
  action, 44 default, 36 compact with a 44 px tap area), one radius, one text size each. One chip (44 px on phones,
  ink text). Two cards (flat with border; raised with shadow), one padding scale. Make 44 px the base button
  height on phones instead of patching pages.

### V5. Two reds that do not belong together, and the action colour looks like an error (high, medium; needs an owner decision)
- **Where:** every page (logo against buttons); cart and checkout (links and boxes).
- **What:** the logo's magenta #EC008C (hue 324°) and the accent #ca3d1a (hue 12°) are close enough to clash and too
  far apart to match; their contrast with each other is 1.18:1. The magenta is used nowhere else, so the logo
  reads as pasted on. The accent is also 12° from the error red #c62828: in the cart the link "شيل الاختيار من
  الكل" (accent) and the button "حذف" (error red) look the same colour, and the payment box (2 px accent border on
  a pink tint) looks like a warning. With the launch wording that box says "الدفع مقدّمًا وقت الطلب", the last place
  for an alarm look.
- **Cost:** no brand memory (trust), and false alarm at the moment of paying.
- **Shows it:** `visual-work/closeup-home-first-screen.ar.png`, `checkout.m360.ar.sheet1.png`,
  `before-prepay/checkout.m360.ar.sheet1.png`.
- **Fix:** depends on the direction chosen (section 4). In every case: keep orange-red off informational boxes and
  off plain links (links in ink with an underline; the payment box calm and neutral, as the launch order page
  already is), and give the logo's marks or magenta a second home (focus ring, "new" badge, corner marks on the
  banner photo, favicon). Magenta passes 3:1 for outlines and large type (4.25:1 on white) but not for small text.

### V6. Emoji used as icons (medium, small)
- **Where:** product pages (✏️ on all 24 "عدّل" buttons and on the choice card, ✨, 🧵, 📏, ⚡), ready design (🔍, ✏️),
  checkout (⚡, 🚚), order (🚚, 🔒), photo prints (⚡, 💵), today's home page (⚡ ✅ 💵 🧾), guarantee lines at launch
  (🛡️).
- **What:** emoji are drawn by the phone, so they look different on Samsung, iPhone and Windows, cannot take the
  brand colour, and sit beside a clean line-icon set. Today's home page has two "why us" strips, one with line
  icons and one with emoji, saying partly the same thing. (The emoji strip, with 💵 for cash on delivery, goes away
  with the launch wording; the other emoji stay.)
- **Cost:** a hobby look exactly where the page asks for money and trust.
- **Shows it:** `visual-work/closeup-benefits-emoji.ar.png` next to `visual-work/closeup-trust-strip.ar.png`;
  `product-mug.m360.ar.sheet1.png`.
- **Fix:** replace each with a line icon from the same set (pencil, bolt, truck, shield, lock, ruler, needle,
  magnifier, sparkle). About 12 icons.

### V7. Green and amber text fail on their tints; the WhatsApp button is unreadable (medium, small)
- "✓ تصميم جاهز" #138a4a on #e3f5ea: 3.89:1. "✓ جاهز للطباعة" on #f6fbf8: 4.22:1. "✓ وافقت عليها…" on white:
  4.41:1 (12.5 px). All under 4.5:1. These lines confirm the proof, which is the shop's main promise. Amber
  #b26b00 on its tint #fff4e0 is 3.86:1 (worked out from the stylesheet: the "only a few left" tag and the
  print-check chip; not on the scenes measured).
- "ابعت رابط الطلب على واتسابي": white on #25d366 is **1.98:1**, the first button on the thank-you page.
- **Shows it:** `checkout.m360.ar.sheet1.png`, `order.m360.ar.sheet1.png`.
- **Fix:** green text #0f6b3a (5.8-6.6:1; the guarantee styles already use it); amber text #8a5300 (5.8:1); on the
  WhatsApp green use dark text #171a21 (8.8:1) and keep the green.

### V8. Checkout and account fields are small and faint (medium, small)
- **What:** 16 fields are 40 px tall with 14 px text. An iPhone zooms the whole page when a field under 16 px is
  tapped (the stylesheet already fixes this in the editor and for names, not here). Field borders are #e3e6ec on
  white, 1.25:1, so an empty field is almost invisible; labels are 13 px.
- **Cost:** the form where the order is placed is the least comfortable one.
- **Shows it:** `checkout.m360.ar.sheet1.png`, `account.m360.ar.sheet1.png`, `rights.m360.ar.sheet1.png`.
- **Fix:** fields 48 px tall, 16 px text, border #868e9e (3.3:1), labels 14 px.

### V9. Keyboard use on computers: possible, but slow and plain (medium, small)
- **No "skip to content" link.** Nine stops in the header on every page. On the home page every card of every
  swiped row is a stop (rows of 10, 9, 21, 8 and 21 cards): 45 presses of Tab reach only the third row, far from
  "كل المنتجات".
- **Three focus looks.** Almost everything shows the browser's own thin 1 px dark ring (37 of 45 stops on the home
  page); the search button has a 2 px accent ring; fields get an accent border plus a pale ring (#ffc6b8, 1.5:1).
  About 15 focus rules in 2,172 lines. Cards lift on hover; on focus they get only the browser's thin ring.
- **No "reduce motion" rule** (0 in the stylesheet; with the setting on, transitions are unchanged). Motion itself
  is modest: 0.15 s button transitions, 0.4 s picture zoom on hover, a 0.75 s page flip in the book preview, one
  spinner. Low risk, easy to respect.
- **Good:** every picture has alt text, every field has a label, each page has header / main / footer, live
  regions exist, zoom is allowed, the tab order follows the page, focus is always visible (all 45 stops checked on
  each of five pages showed a ring).
- **Shows it:** `visual-work/focus-home.png`, `focus-product-mug.png`, `focus-look-*.png`;
  `desktop.keyboardFocusWalk` in the data.
- **Fix:** one rule for all controls (2 px ring, 2 px offset, ink or the logo's magenta, which passes 3:1 on white,
  grey and the dark footer); a skip link; arrow keys or one stop per row for the swiped rows; a reduce-motion rule.

### V10. English has no typography of its own (medium, small)
- **What:** no font is chosen, so English looks different on each device and never relates to the heavy "ebda3"
  wordmark. No body line height: 575 of 887 pieces of text use the font's default (about 1.2), while Arabic gets
  1.45. Two-line English headings sit tight on the text under them.
- **Shows it:** `home.m360.en.sheet1.png`, `product-mug.m360.en.sheet1.png` ("Ready designs on this product").
- **Fix:** set line height 1.5 for English; choose one self-hosted Latin family (Montserrat 400/700, or Cairo's own
  Latin letters, which are already loaded, so both languages share one family).

### V11. Warm photos in a cold frame, and three kinds of picture (medium, small to medium)
- **What:** the photos are warm oak and linen; the page, picture placeholders and mock-up backgrounds are blue-grey
  (#f6f7f9, #f1f3f6, #e8ebf0, #ececec); the favicon is warm paper. Ready designs sit on a grey gradient that makes
  white mugs and shirts look dull beside the lifestyle shots. The home grid crops the 4:5 photos to 4:3 and the tiles
  crop them again, so the same T-shirt photo appears three times on the home page at three crops. Five picture shapes in all.
- **Cost:** the best asset (the photography) is not allowed to set the mood, and ready designs look like a
  different, cheaper site.
- **Shows it:** `home.m360.ar.sheet1.png`, `designs.m360.ar.sheet1.png`, `product-mug.m360.ar.sheet1.png`.
- **Fix:** warm the neutrals (page #FAF7F2 or the favicon's #FAFAF7; lines and placeholders to match); put mock-ups
  on the same paper tone, not a gradient; two picture shapes only (4:5 for products, 16:10 for banners).

### V12. Density on a 360 px phone: tight inside, loose outside, no rhythm (medium, medium)
- **What:** 21 different gaps, mostly 6 and 8 px, with 12.5-13 px text inside; but 24 px around the banner text,
  56 px in empty states, 40-44 px between home sections. Design cards have 10 px padding. At launch the four
  trust points hold 12.5 px text on three or four lines in 150 px boxes
  (`before-prepay/home.m360.ar.sheet1.png`). The home page is 8.5 screens, product pages 7.7.
- **Cost:** the page reads as crowded and long at once.
- **Fix:** one spacing scale (4, 8, 12, 16, 24, 32, 48); 16 px inside cards; 32 px between sections on phones;
  trust points as one swiped row or two lines each.

### V13. Right-to-left details (low, small)
- Mirrored correctly: arrows on links and rows, chevrons, the back link, select arrows, badges, sticky bars. No
  sideways scroll on any page measured.
- To tidy: the mobile number sits at the left edge of its field while every other field is right-aligned
  (`checkout.m360.ar.sheet1.png`; align it right and keep the digits' order); the "from one piece" icon holds a
  Latin "1" on the Arabic page (`visual-work/closeup-trust-strip.ar.png`); a stray "·" hangs at the end of the
  footer line on every page; three Arabic labels carry the letter spacing meant for English capitals
  (0.55-0.6 px), which has no place on joined letters.
- To check on a real phone: the book's date field showed "mm/dd/yyyy" in the test browser (`book.m360.ar.sheet1.png`).
- Checked and harmless: the tight letter spacing on Arabic headings changes nothing visible
  (`visual-work/closeup-hero-letterspacing.ar.png`).
- Worth a look: Cairo's zero is a small dot, so a price such as «٣٠٠ ج.م.» is a run of dots and full stops, and
  it often sits next to a "·" separator. Typographic fix only (no rewording): the price in bold at 16 px or more,
  and a space or a new line in place of "·" beside numbers.

### V14. Computers: the width is used, the height is not (low, small)
- The content column is 1,200 px (88% of a 1,366 screen): fine. Home rows show 4.15 cards, grids 4 columns.
- Product page: the photo is 645 px tall and the text column beside it ends about 180 px sooner
  (`product-mug.desk.ar.p1.png`). The questions block is 860 px wide with 300 px empty beside it
  (`home.desk.ar.p4.png`). The cart note runs 116 characters a line in 13 px grey. Buttons are 30-37 px, fine with
  a mouse.

### V15. No shared tokens behind the look (low for customers, medium effort, unlocks V2 and V4)
- 14 tokens in `:root`; 135 hex colours, 26 breakpoints (820, 600, 640, 900, 760…), 4 undefined variables. Each
  new feature has brought its own radius, size and grey. Whatever direction is chosen, start by writing the
  tokens (type, colour, radius, spacing, button sizes) and moving the pages onto them.

---

## 3. What works well and should be kept

- **The lifestyle photography:** 119 photos in one consistent, warm, believable style. Build the look around it.
- **The line icons:** consistent weight and shape. Extend them; retire the emoji.
- **Arabic-first care:** Arabic-Indic numerals throughout, correct mirroring, friendly Egyptian wording, no
  sideways scroll on any page.
- **Accessibility basics:** alt text on every picture, labels on every field, landmarks, live regions, zoom
  allowed, white-on-accent buttons at 5.0:1, main text at 16-17:1.
- **The dark "you are here" chip** in the header row, and dark selected chips: clear and calm.
- **The green thank-you box and the tracking steps** on the order page: the clearest hierarchy on the site.
- **The editor's phone layout:** 44 px controls almost everywhere, one orange button, the product as the hero.
- **Self-hosted fonts**, and a logo that has an idea in it (crop marks).

---

## 4. Three visual directions (the logo stays as it is in all three)

### A. "ورشة دافية" (Warm workshop): today's look, tidied and warmed. Lowest risk.
- **Idea:** keep the layout, the orange-red button and the photos; fix what the numbers show. One type scale, one
  set of shapes, warm paper instead of blue-grey, readable greys.
- **Palette:** paper #FAF7F2, cards #FFFFFF, ink #1D1B19, second text #57524B, quiet text #6E6860 (5.2:1), lines
  #E6E0D6, action #CA3D1A (unchanged), tint #FFF0EB, success #0F6B3A. Logo magenta #EC008C only as small brand
  marks: focus ring, "new" badge, corner marks on the banner photo.
- **Fonts:** Arabic Cairo (regular and bold, used on purpose). English Montserrat.
- **Shapes:** radius 12 for cards and buttons, pill chips, 20 for the banner; one soft shadow.
- **Photography:** as now, larger, on warm paper; mock-ups on the same paper tone.
- **Speaks to:** the same broad mix the pages address today (gifts, clothes, cards, business print).
- **Risk:** it will still look like a well-kept template; magenta and orange keep living side by side, only
  better managed.

### B. "علامات القص" (Crop marks): the print shop, built from the logo. Boldest.
- **Idea:** black, paper white and process magenta. The logo's corner marks become the site's frame: around the
  banner photo, on the selected card, as the focus ring. Small CMYK touches (a row of four dots as a divider, a
  yellow "new" tag).
- **Palette:** paper #FAFAF7, ink #231F20, magenta #EC008C for marks and large type only, magenta-dark #C4006F for
  links and small accents (5.6:1), main buttons in ink with white text (16:1), quiet text #6B6667 (5.4:1), yellow
  #FFD400 with ink text for tags, cyan #00AEEF as decoration only.
- **Fonts:** Arabic headings Changa bold (square and strong, close to the cut-paper logo), Lalezar for the banner
  line only; Arabic body Tajawal. English headings Oswald bold, body Montserrat.
- **Shapes:** square: radius 4 on controls, 0-6 on cards and photos, thin ink rules instead of shadows.
- **Photography:** the lifestyle photos framed with crop marks; ready designs on plain paper white; close-ups of
  print detail where they exist.
- **Speaks to:** young buyers, creators and small businesses who want a real print shop with attitude.
- **Risk:** black and magenta can feel loud for wedding cards and kids' books; magenta fails as small text, so
  discipline is needed; the largest change and the most testing.

### C. "هدية معمولة مخصوص" (Gift studio): calm, roomy, occasion-led. Softest.
- **Idea:** the shop as a place to make a personal gift. Big photos, few boxes, generous space, an elegant heading
  face. The action colour is a deep green, the opposite of magenta on the colour wheel, so the logo's marks stand
  out instead of clashing.
- **Palette:** ivory #F7F2EA, cards #FFFFFF, ink #2B2330, quiet text #6B6270 (5.2:1), action deep green #1F4D43
  (white text 9.5:1), sage tint #E4EBE1, blush tint #FBE9F1 (backgrounds only), lines #E7DFD3.
- **Fonts:** Arabic headings El Messiri bold (18 px and up only), Arabic body Tajawal. English headings Playfair
  Display, body Montserrat.
- **Shapes:** radius 20-28, arch-topped photo frames (the sample artwork already uses arches), pill buttons 52 px,
  almost no borders or shadows.
- **Photography:** full-width 4:5 lifestyle photos, fewer per screen, occasions first (birthday, wedding, new
  baby, Ramadan); products on ivory.
- **Speaks to:** people buying for someone else or for an occasion, who care more about "nice" than "fast".
- **Risk:** longer pages on phones; El Messiri is weak at small sizes; it under-serves business print and
  streetwear T-shirt buyers; a green action colour sits near the green success and guarantee states, which then
  need their own treatment (ink text with an icon).

---

### How sure I am
- Measured, high confidence: font sizes, weights, contrast ratios, button and field sizes, radii, shadows,
  positions on the first screen, focus rings, emoji counts.
- Inferred from the code, not tested on a device: the iPhone zoom on 14 px fields (V8); English showing Roboto or
  San Francisco on real phones (V10).
- Judgement: severity ranking, the four-word description, and the three directions.
