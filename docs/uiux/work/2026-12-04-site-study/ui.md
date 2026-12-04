# How ebda3.me looks today: visual audit (task 2026-12-04-site-study, part: visual)

UI designer, 4 Dec 2026. A study only: nothing here is a new design, and nothing in the site was changed.

## How it was done

- A local copy of the site (branch `uiux/design-work`, same code as the live site) on port 4313 with its own data:
  4 orders (one of 10 size-and-colour lines × 75 pieces, one waiting for payment, two in review), a team of four, one
  customer account, a cart of two items. The live site was not touched.
- Playwright (Chromium), phone 360 × 780 (touch) and computer 1366 × 800, Arabic and English: 29 to 30 screens and states
  in each = 118 captures, each with an automatic check (sideways scroll, text sizes, contrast by the WCAG formula, tap
  sizes, cut or squeezed text, picture sharpness) and then looked at by eye.
- Checked against `review-checklist.md` and `standards.md`. Dashboard pictures are signed in as a Management team
  member.
- Measured values are in `measurements.md`; pictures in `shots-ui/` (49 files).

**Not covered** (say so rather than guess): the dialogs (`ask-form`, share, size guide, preview window), the kids'
book and photo-prints pages, the invoice, emails, the «المراجعة» crop dialog, the bill reader, the biggest-case
booklet and calendar, real phones (iPhone Safari was not run: the iPhone zoom in F2 is the known behaviour for
fields under 16 px, not something seen here), and the inventory's rows 4, 12, 13, 25, 29 (undefined `--muted`,
dialog looks, overlays, reduced motion, `theme-color`).

**The short answer.** The site looks finished and consistent at first sight: one accent colour, real product
photos, clean cards, correct right-to-left mirroring, and no sideways scroll on any of the 118 captures. The
dashboard is better on phones than the shop for touch sizes (almost every control is 44 px). The weak points are
small and repeated: grey hint text that is too pale, controls in the shop that are under 44 px on phones, a focus
ring that cannot be seen on fields, and the dashboard's filter chips and tabs drawn five different ways.

---

## 1. Screen by screen

Ratings: good / fair / weak. "F" numbers point to the findings in section 3.

### Shop

| Screen | Hierarchy and readability | Spacing and alignment | RTL / LTR | Pictures | Touch (360 px) |
|---|---|---|---|---|---|
| **Home** `home.*` | Good. One clear headline (32 px), one accent button, trust tiles, then rows with 22 px titles. Section sub-lines in pale grey (F1). Every product card in the lower grid has its own accent button (F5) | Good: 16 px side margins, 12 px gaps, cards on one grid. The hero's two buttons have different widths (179 and 157 px), start-aligned: fine | Good. Rows scroll the right way, arrows mirrored, the peeking card shows there is more | Good: sharp at 2× and 3× phones (served width ÷ needed width ≥ 0.8 for all 41 pictures), same oak-desk style | Fair: header icons 44 × 44, category chips 44; language button 58 × 28 and logo 52 × 34 (F3) |
| **Ready designs (list)** `designs.*` | Good. Title, search, product picker, filter chips, count, grid of 2 (phone) or 4 (computer) | Good. Card titles run 1 to 3 lines, so prices in a row do not line up; acceptable | Good | Good; design previews are drawn in the browser and are sharp | Weak: filter chips 36.8 px (AR) / 34 px (EN) high (F3) |
| **Search** `search.m360.ar` | Good: results with picture, name, price; the "nothing found" state offers products and designs to try. Prices in pale grey 13.5 px (F1) | Good; long names cut with "…" at the price side | Good | Good | Good: rows ≥ 44 px |
| **Product page** `product.*` | Good at the top (photo, name, price, colours, three ways to start). Description is 16 px pale grey: the main descriptive text of the page fails contrast (F1). The "ready designs" grid gives every tile an accent button: 4 to 6 accent buttons on one phone screen (F5) | Good on phones. At 1366 the photo is 672 px tall and the text column ends about 120 px above it, leaving an empty block (F16) | Good | Good; ready-design tiles are blank grey for about 0.4 to 1.5 s after scrolling, with no loading look (F14) | Weak: filter chips 36.8 / 34 px; size-guide link 16 px high; swatches 40 × 40 (F3) |
| **Ready-design page** `design.m360.ar` | Good: preview, product strip, colour, size, price, one accent button | Seven 40 px swatches wrap with one alone on a second line at 360 px (F17) | Good; product strip scrolls correctly | Good | Fair: zoom and 3D buttons 32.8 / 30 px high; product names 11 px |
| **Editor** `editor.*`, `editor-sheet.m360.ar` | Good. Phone: top bar, 5 tools, canvas, buy bar with one accent button. Computer: tools, options, canvas, order panel. Smallest text on the site is here: 10 px effect names, 10.5 px tool labels (F10) | Good. On phones the guarantee line under the buy bar is cut with "…" in both languages (F10) | Good; the canvas stays left to right as intended. At 1366 in Arabic the two divider lines sit on the screen's outer edges instead of between the columns (F18) | Good | Good on phones: tools 71 × 47, buttons 44 to 48. In the text sheet the sliders are 16 px and tick lines 22 px high (F3) |
| **Cart** `cart.*` | Good: free-shipping bar, items, sticky total bar. Item details in pale grey (F1) | Good. Header (111 px) plus the total bar (57 px) keep 21.5% of a 780 px screen (F15) | Good | Good | Weak: item actions 32.8 / 30 px high, share 36 × 30, "⋯" 36 × 33 (F3) |
| **Checkout** (lower part of the cart page) `checkout.m360.ar`, `checkout-error.m360.ar` | Good: delivery details, delivery choice, total, "pay in advance" box, payment choice, size check, one large accent button (51 px). The size-check reminder is clear (amber box, the field ringed) | Good | Good; phone field stays left to right | n/a | Weak: fields 40.3 px (AR) / 37 px (EN) high with 14 px text (F2) |
| **Order page, waiting for payment** `order-pay.*` | Good, the clearest screen in the shop: amber box, numbered steps, amount / wallet / InstaPay each with its own Copy button. The disabled "I have sent it" is white on faded accent, 2.29:1 (F12) | Good | Good; numbers to copy stay in Latin digits inside the Arabic page (question 3) | n/a | Fair: Copy buttons 44; "Invoice" and "Order again" 40.3 / 37 px |
| **Order page, tracking** `order-track.m360.ar` | Good: five steps, the current one filled accent, plain sentence of "now". Step times in 12 px pale grey (F1) | Good; at 1366 the steps run in one line | Good | Customer's design thumbnails | Fair: "Order this again" 32.8 / 30 px |
| **Account** `account-signin.m360.ar`, `account.m360.ar` | Good: reasons to sign in, two tabs, short form; empty state with one button | The four account tabs wrap at 360 px in Arabic, leaving «كلمة المرور» alone on a second line (F11) | Good | n/a | Weak: fields and the main button 40.3 / 37 px; "forgot password" link 15 px high (F2, F3) |

### Dashboard

| Screen | Hierarchy and readability | Spacing and alignment | RTL / LTR | Touch (360 px) |
|---|---|---|---|---|
| **«اليوم»** `adm-today.*` | Good: greeting, numbers, "needs you now" with large accent counts, a quiet "all clear" line. The best hierarchy in the dashboard | In English on phones the cards are 336.8 px wide in a 328 px column and stick out past the margin (F7). In the two-card row the numbers sit at different heights (F13) | Good | Good: all ≥ 44 |
| **«كل الطلبات»** `adm-orders.*` | Good on phones (each order a card). At 1366 the order and customer columns are 144 and 125 px, so a date and a name break over 3 to 4 lines while the 514 px products column is mostly empty (F9) | Filter chips here are the shop's square chip (radius 8), unlike every other dashboard list (F6) | Good; codes and phones stay left to right | Good: all 44 |
| **An order's panel** `adm-order-panel.*` | Good: state pills in the head, payment first, then items with codes, address, stages, shipping | Good; 620 px panel on computers, full screen on phones | Good: opens from the correct side in both languages | Good |
| **«الإنتاج»** `adm-queue.*` | Good: filter line with counts, short explanation, job rows; the 10-line T-shirt job shows sizes and codes as tidy small boxes. Every row has its own accent "send" button: 5 accent buttons on one screen (F5). Codes are 10.5 px (F10) | The chosen filter has a pink ring found nowhere else (F6) | Good | Good: 44 to 48 |
| **Job panel** `adm-job-panel.*` | Good: large picture, facts, files, actions fixed at the foot with the main one widest. Two accent buttons at once (the recommended file and "send") | Good | Good | DTG / DTF switch 40 px high |
| **«المخزن»** `adm-warehouse.*` | Clear and calm (the look approved on 3 Dec is not reviewed here) | Two text links show as the browser's grey default button (F8) | Good | Tabs 44; the two links 21 to 22 px high |
| **«الحسابات»** `adm-accounts.*` | Fair. Figures are clear (two large numbers, then lines). At 1366 the sub-sections are 14 square tabs in three rows above a second row of round period chips: a lot before the first number | Good | Good | Good: all 44 |
| **«الفريق والصلاحيات»** `adm-staff.*` | Good: avatar, name, role tag, state tag, last sign-in; then what each role sees and does | Good | Good; sign-in names stay left to right | Good |
| **«المراجعة»**, **«المزيد» sheet** `adm-review.m360.ar`, `adm-more.m360.ar` | Good | Good | Good | Good |

---

## 2. Measured values

The full table is in `measurements.md` (so the design-system specialist can lift it). The ones that matter most:

| What (360 px) | Arabic | English |
|---|---|---|
| `.btn` in the shop | 40.3 px high | 37 px |
| `.btn-sm` in the shop | 32.8 px | 30 px |
| `.btn` / `.btn-sm` in the dashboard | 44 px | 44 px |
| `.chip` (shop filters) | 36.8 px | 34 px |
| `.na-chip` | 44 px (36 px at 1366) | 44 px |
| `.na-row` | padding 12 × 12; title 15.5 px; secondary 13.5 px | same |
| Bottom bar | 61 px; 5 buttons of 72 × 60; label 12 px / 700 | same |
| Body text | `body` 16 px; running text 14 and 16 px (shop), 14 to 14.5 px (dashboard) | same |
| Smallest text | 10 px (editor effect names); 10.5 px (editor tool labels; dashboard product codes) | same |
| Main text contrast | 16.24 on the shop page, 17.41 on cards, 15.83 on the dashboard page | same |
| Hint text `#7b8394` | 3.81 on white, 3.55 on the shop page, 3.46 on the dashboard page: fail | same |
| Field focus ring `#ffc6b8` | 1.50 on white, 1.36 on the dashboard page: fail | same |

All MEASURED with Playwright (`getBoundingClientRect`, `getComputedStyle`); contrast by the WCAG formula.

---

## 3. Findings

Severity: **high** = many customers or team members meet it and it costs them reading or tapping; **medium** =
visible, slows or looks wrong; **low** = polish. Effort is for the main chat's build: small (a rule or two),
medium (several files or one picture for approval first), large.

| # | Finding | Severity | Evidence (picture · selector) | Effort |
|---|---|---|---|---|
| F1 | **Pale grey hint text fails contrast across the shop.** `#7b8394` is 3.81:1 on white and 3.55:1 on the page (4.5 needed), at 11 to 16 px. It carries real information: the product description (16 px), cart item details, prices in search results, order-step times, category names on design cards, section sub-lines. 24 uses on the designs list, 19 on the order page, 16 on the product page, 15 in the cart, 47 in the editor's text sheet | high | `product.m360.ar.webp` · `.pp-hero p`; `cart.m360.ar.webp` · `.cart-item .meta`; `order-track.m360.ar.webp` · `.track-when`; `search.m360.ar.webp` · `.site-search-price`; `designs.m360.ar.webp` · `.muted.small` | small (one token value; needs a picture because it is used 127 times) |
| F2 | **Checkout and sign-in fields are small on phones.** Fields are 40.3 px (AR) / 37 px (EN) high with 14 px text; the checklist asks for 44 px, and a field under 16 px makes an iPhone zoom in (known behaviour, not run here). The designs search is already 44 px / 16 px, and all dashboard fields are 44 px / 15 px | high | `checkout.m360.ar.webp`, `cart.m360.en.webp`, `account-signin.m360.ar.webp` · `#name`, `#phone`, `#address`, `#in-login`, `#in-pass` | small |
| F3 | **Shop controls under 44 px at 360 px.** Cart item actions 32.8 / 30 px high (share 36 × 30, "⋯" 36 × 33); filter chips on designs and product pages 36.8 / 34 px; language button 58 × 28; size-guide link 16 px and "forgot password" 15 px high; plain buttons ("Invoice", "Order again", "Start designing", sign-in) 40.3 / 37 px; swatches 40 × 40; editor text-sheet sliders 16 px. Counts: 25 of 50 controls in the cart, 29 of 117 on the product page, 12 of 81 on home. The dashboard has almost none. The cause is one: `.btn`, `.btn-sm` and `.chip` have no minimum height in the shop, and the English font makes each 3 px shorter still | high | `cart.m360.ar.webp` · `#rm-0`, `#share-0`, `#more-0`; `designs.m360.ar.webp` · `.cat-chips .chip`; `home.m360.ar.webp` · `.lang-toggle`; `cart.m360.en.webp` | small to medium |
| F4 | **The focus ring on fields cannot be seen.** Fields get a 2 px `#ffc6b8` ring: 1.50:1 on white, 1.36:1 on the dashboard page (3 needed). Shop fields also turn their border accent, which saves them; the dashboard's top search and list searches keep a grey border, so focus is almost invisible. Buttons and chips have no ring of their own (browser default). Three focus looks in all | medium | `focus-search.desk.ar.webp` · `.na-search input`; `focus-field.desk.ar.webp` · `#tab-customers input`; table in `measurements.md` §5 | small |
| F5 | **Too many accent buttons on one screen.** Product page: every ready-design tile has an accent "اطلبه كده" (4 to 6 on a phone screen). Home's product grid: every card has an accent "ابدأ التصميم". «الإنتاج»: every row has an accent "send" (5 on screen at 1366). Job panel: two. The rule in `design-system.md` §4 row 2 is one accent action per screen; here the accent stops meaning "the next step" | medium | `product.m360.ar.webp` · `#pp-ready .btn-primary`; `adm-queue.desk.ar.webp` · `.queue-row .btn-primary`; `adm-job-panel.desk.ar.webp` | medium (a picture for approval first: question 1) |
| F6 | **Filter chips and section tabs look different on neighbouring dashboard screens.** «كل الطلبات»: square chip, radius 8. Other lists: round `.na-chip`. «الإنتاج»: round, with a 3 px pink ring (`#e64980`) on the chosen one, a colour used nowhere else. «الحسابات»: square tabs radius 10 of a fixed 77.5 px. («المخزن» has its own tabs, approved, not counted.) A team member moving between Orders, Production and Accounts sees three looks for "choose a filter" | medium | `adm-orders.desk.ar.webp` · `#tab-orders .chip`; `queue-chips.desk.ar.webp` · `#stats .stat.on`; `adm-accounts.desk.ar.webp` · `.acc-part`; `adm-today.desk.ar.webp` · `.na-chip` | medium |
| F7 | **English «Today» on phones: cards wider than the page column.** The cards are 336.8 px in a 328 px column (x 16 to 352.8), so they stick out 9 px past the margin the search box and titles keep. Arabic is exact (328). No sideways scroll results | medium | `adm-today.m360.en.webp` · `#tab-today` (grid column computed 336.78 px), `.na-needs`, `.na-allgood` | small |
| F8 | **Two links in «المخزن» show as the browser's grey default button.** «قائمة الشراء كاملة ←» and «شاشة المخزون القديمة» have background `#efefef` and a 2 px outset border: unstyled buttons, not the approved look. Accent on that grey is 4.35:1; on phones they are 21 to 22 px high | medium | `wh-link.desk.ar.webp`, `adm-warehouse.desk.ar.webp` · `button.btn-link` | small |
| F9 | **«كل الطلبات» at 1366: narrow first columns.** Order 144 px and customer 125 px, so «٤ ديسمبر ٢٠٢٦، ٤:١٥ ص» breaks with «ص» alone, the expected-delivery line takes 2 lines and a four-word name 2 lines, while the 514 px products column is mostly empty. Rows become 100 to 125 px tall | medium | `adm-orders.desk.ar.webp` · `table.orders th` | small |
| F10 | **Very small text.** 10 px effect names and 10.5 px tool labels in the editor; 10.5 px product codes in orders and production; 11 px «الإدارة بس» marks and product names in the ready-design strip. On the editor's phone layout the guarantee line (12 px) is cut with "…" in both languages, so the promise is never read in full | medium | `editor.m360.ar.webp` · `.tool span`, `a.guar-line`; `editor-sheet.m360.ar.webp` · `.fx-chip small`; `adm-queue.desk.ar.webp` · `.qty-sku` | small |
| F11 | **Account tabs wrap at 360 px (Arabic and English).** Four tabs, three fit; the last sits alone on a second line under a tab bar made for one line | low | `account.m360.ar.webp` · `.side-tab` (y 212, 212, 212, 258) | small |
| F12 | **Success and warning colours just under the line; faded disabled button.** `--ok` `#138a4a` on white 4.41:1 («✓ تصميم جاهز», approval lines); the "paid" pill 3.89:1 at 12 px; `--warn` `#b26b00` on white 4.20:1. Disabled accent buttons are white on faded accent, 2.29:1 (exempt, but the label is hard to read exactly when the customer is told to wait) | low | `cart.m360.ar.webp` · `.proof-line-st.ok`; `adm-orders.desk.ar.webp` · `.pill.pay-paid`; `order-pay.m360.ar.webp` · `.pay-state .btn-primary[disabled]` | small |
| F13 | **«اليوم»: numbers at different heights in the two-card row.** The urgent card starts its number at the top; the card beside it centres its content, so «٢» and «٣» do not line up | low | `adm-today.m360.ar.webp`, `adm-today.m360.en.webp` · `.na-need` | small |
| F14 | **No loading look for ready-design tiles.** After scrolling, tiles on the product page are flat grey boxes with live buttons under them for 0.4 to 1.5 s on a fast computer (longer on a phone); `standards.md` asks for skeletons | low | `product-tiles-loading.m360.ar.webp` · `#pp-ready .thumb` | small |
| F15 | **The shop's sticky header is 111 px on phones** (logo row plus category row), 14% of a 780 px screen on every page; with the cart's total bar, 21.5%. Not wrong, but the tallest fixed element on the site | low | `cart.m360.ar.webp` · `.site-header` | medium (a picture first) |
| F16 | **Product page at 1366: empty block beside the photo.** The text column ends about 120 px above the foot of the 672 px photo | low | `product.desk.ar.webp` · `.pp-hero` | small |
| F17 | **Ready-design page: one swatch alone on a second line** at 360 px (seven 40 px swatches) | low | `design.m360.ar.webp` · `.swatches` | small |
| F18 | **Editor at 1366 in Arabic: divider lines on the outer edges.** `.tools` (x 1290 to 1366) has its line on the right, the screen edge; `.panel` (x 0 to 320) on the left, the screen edge; nothing separates them from their neighbours. Hardly noticed, but it is the one mirroring slip found | low | `editor.desk.ar.webp` · `.tools`, `.panel` | small |
| F19 | **Buttons and chips are 3 px shorter in English than in Arabic** in the shop (37 against 40.3; 30 against 32.8; 34 against 36.8), because their height comes from the font. Same root as F3 | low | `cart.m360.ar.webp` against `cart.m360.en.webp` | small (solved with F3) |

By severity: **3 high, 7 medium, 9 low**.

### The design-system inventory's inconsistencies: which ones can be seen

| Inventory row | Seen on screen? |
|---|---|
| 1 No dark mode | Confirmed: the site stays light when the phone is in dark mode. A decision, not a defect (the specialist's Q1) |
| 2, 3, 5 Raw colours, local variable sets, several reds / greens / ambers | Not visible as differences: the shades are too close to tell apart side by side. Maintenance only |
| 6 One-off colours | The pink ring is visible (F6). The blue focus ring was not checked |
| 7, 9, 10 Parallel card / tag / number-tile families | Not noticeable: 0.5 to 1 px differences |
| 8, 11 Three chips, four tab looks | **Visible** (F6) |
| 15 Focus rings | **Visible** to keyboard users (F4) |
| 16 Type sizes | Not noticeable one by one; up to 13 sizes on one phone screen |
| 17 Arabic weights | Visible only by comparison: in Arabic, buttons, chips and labels (600) draw as heavy as titles (700 / 800), so Arabic screens look a little heavier and flatter than English ones. No one would report it |
| 18 Radius | Not noticeable (8, 10, 12, 14 side by side read as "rounded") |
| 19 Breakpoints | No broken width found at 360 or 1366. Widths between were not tested |
| 20 Button height | **Visible** in the shop (F3, F19); already solved in the dashboard |
| 21 Danger buttons | Only the cart's red-text "حذف" was seen; fine |
| 22 Physical borders | Confirmed, barely visible (F18) |
| 27 Field font and no error look | Field size confirmed (F2). The checkout's size-check reminder is clear without a red field |
| 28 Uppercase labels | Not seen on the screens covered |
| 4, 12, 13, 14, 23 to 26, 29 to 31 | Not checked on screen, or not visible by nature (dead styles, class names, comments) |

---

## 4. The top 10, in priority order

1. **F1 Pale grey hint text** (high, small): darken one colour so product descriptions, cart details and order times pass 4.5:1.
2. **F2 Checkout and sign-in fields** (high, small): 44 px and 16 px on phones, as the designs search already is.
3. **F3 Shop controls under 44 px** (high, small to medium): one minimum height for buttons and chips on phones, as the dashboard has; then the few links.
4. **F4 Focus ring on fields** (medium, small): one visible ring everywhere.
5. **F8 Grey default buttons in «المخزن»** (medium, small): a defect on an approved screen, quick to put right.
6. **F7 English «Today» cards past the margin** (medium, small).
7. **F9 Orders table columns at 1366** (medium, small): the team reads this table all day.
8. **F6 Chips and tabs drawn five ways, and the pink ring** (medium, medium).
9. **F5 Accent on every card and row** (medium, medium): needs the owner's view first (question 1).
10. **F10 Very small text and the cut guarantee line in the editor** (medium, small).

Items 1 to 7 and 10 restore what the design already intends (the rules are in `design-system.md` §4); items 8 and 9
change how something looks and would need a picture for the owner first.

---

## 5. What looks good and should not change

- **The product photos**: one style (oak desk, daylight), sharp on 2× and 3× phones, sized by the server. The
  strongest visual asset of the shop.
- **One accent colour** (`#ca3d1a`) on warm white, dark ink for text: main text is 15.8 to 17.4:1 everywhere.
- **Right to left is right**: side menu, panel side, sideways rows, arrows, progress bars, sticky bars and the
  bottom bar all mirror; codes, phone numbers and sign-in names stay left to right inside Arabic; Arabic-Indic
  digits are used consistently. One small slip only (F18).
- **Nothing sideways**: 0 px of sideways scroll on all 118 captures; no squeezed or one-letter-a-line text found.
- **The home page's order**: headline, one button, trust tiles, how it works, then products.
- **The order page while waiting for payment**: numbered steps and a Copy button per value. The clearest screen.
- **The checkout's "pay in advance" box and the size-check reminder**: say what to do in the place it matters.
- **The editor on phones**: top bar, five large tools, canvas, one buy button; all 44 px or more.
- **«اليوم»**: large counts, urgent tint, a quiet "all clear" line. The right amount on one screen.
- **The dashboard on phones**: 44 px buttons and chips throughout, a 61 px bottom bar with 72 × 60 targets and
  readable 12 px labels, tables that become cards.
- **Job rows and the job panel**: sizes and codes for a 10-line order stay tidy; actions fixed at the foot.
- **Status tags**: every tag carries its word, and the tag colours pass contrast (6.6 to 8.8:1).
- **«المخزن»**: approved on 3 Dec; left as it is (only the two unstyled links, F8).

---

## Questions for the chief of staff

1. **F5, accent buttons on every card and row.** Was the accent "اطلبه كده" on every design tile, and "send" on every
   Production row, something the owner approved as it is (the "thumb-size buttons" work)? I found no decision in
   `CLAUDE.md` or `docs/uiux/README.md`. **Recommendation:** treat it as open, and if raised, show the owner one
   picture of a product page and a Production list with a quieter second style before anything changes.
2. **F1, the hint colour.** Darkening `--ink-3` changes 127 places at once. **Recommendation:** ask the design-system
   specialist for the value (it is a token), and show the owner one before / after of the product page and the cart;
   it restores readability rather than adding anything new.
3. **Latin digits inside the Arabic pay box** (amount `685`, the wallet number) next to «٦٨٥ ج.م.» in the heading. I
   read it as deliberate, so a copied value pastes correctly into a banking app, and did not list it as a finding.
   **Recommendation:** leave it; the UX designer can confirm.
4. **Dark mode.** Confirmed absent. **Recommendation:** as the design-system specialist said: take it out of the
   review checklist until the owner is asked once.
5. **Scope of a second pass.** Dialogs, the kids' book, photo prints, the invoice and the biggest-case booklet and
   calendar were not covered. **Recommendation:** fold them into the next 6-hourly review rather than extend this
   study.
