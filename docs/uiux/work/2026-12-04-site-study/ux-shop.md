# Site study, customer side (shop): ebda3.me as it is on 4 Dec 2026

Task `2026-12-04-site-study`, part: shop. Author: UX designer. This is a study, not a redesign: it says what the
customer meets today, where it works and where it breaks or confuses. Nothing here is a design.

## 0. How it was studied

- A local copy of branch `uiux/design-work` (same code as the live site) on port 4311 with its own empty data folder.
  Nothing was done on ebda3.me. The server was stopped at the end.
- Playwright, phone 360 × 780 first, then computer 1366 × 800; Arabic and English at both widths.
- Walked end to end: home → product → editor → cart → checkout → order placed → transfer screenshot sent → payment
  recorded (from the local dashboard) → order page paid; and a second order cancelled. Two test orders (1001, 1002).
- To see the transfer steps I saved **made-up** payment details on the local copy (a test wallet number and a test
  InstaPay address). A fresh copy has none, which is itself a state the customer can meet (step F below).
- Every finding was seen on the running copy, or read in the code (file and line given). Where I only read the code,
  it says "read in code".
- Checked against `CLAUDE.md`, `docs/handoff/uiux.md` §6, `docs/uiux/review-2026-12-04-0030` and the reference
  documents. Items already reported as fixed are not repeated; older points that are still there are marked "still true" with
  where they were first written. Corrected after the QA review (`qa.md` §8, S1 to S9) and the owner's answers of
  4 Dec (`owner-decisions.md`).

**Not walked (say if a second pass is wanted):** the proof approval page (`/proof`), share and view links (`/s/…`,
`/view`), names lists, the embroidery path, "Order again", reporting a problem, the order page after production,
shipping and delivery (it needs the dashboard's whole production flow), emails and WhatsApp messages, Google and
Facebook sign-in, a working discount code, wallet credit, widths 390 and 412, real phones (speed was measured on a
fast computer only). There is no dark mode to study (`design-system.md`, fact 2).

**Journeys that do not exist today:** a gift sent to someone else, and a party or birthday-kit page. "Gifts" in the
code are free items Management adds to an order (`public/js/i18n-gifts.js:1-8`); the party page is a mock-up only
(`docs/handoff/uiux.md` §6 D).

Screenshots: `shots-shop/NN-name.webp` (35 files). Most are several phone screens side by side, read right to left
in Arabic sets in the order the steps happened (left to right as captured).

---

## 1. Journey map

For each step: what the customer sees, the states found, and wording problems. "OK" means I found nothing wrong.

### A. Landing on the home page (`/`)

Shots: `01-home-360-ar-top`, `02-home-360-ar-full`, `27-home-product-1366-ar`.

1. Header: logo, search, account, cart, language button; under it a row of section chips (Products, Ready designs,
   Photo prints, Kids' books, T-shirts, Mugs) that scrolls sideways on a phone.
2. Hero: «صمّمها. اطبعها. وفرّح بيها.», two buttons («تسوّق كل المنتجات», «تصميمات جاهزة»), the express line.
3. Four trust tiles (pay in advance, 7-day guarantee, delivery, proof), "How it works" in three steps, three banners.
4. Rows that scroll sideways: new and most ordered, clothes, gifts, cards, business.
5. "All products": a search box, category chips, 8 products, then «اعرض كل المنتجات (١٢١)».
6. Six questions people ask, footer.

| State | What shows |
|---|---|
| Success | As above. 6,007 px tall at 360 (about 8 screens); nothing sideways; one `h1`; every picture has a name. |
| Loading | The hero and tiles show at once; the delivery tile is an empty box and the product rows are simply absent until the products arrive (`23-loading-offline-360-ar`, first screen). No placeholder. |
| Error (products can't load) | The page stays as in "loading" for good: no products, no message, no «جرّب تاني» (`22-load-failures-360-ar`, first screen). |
| Empty | Not reachable (the catalogue always has products). A category with none says «مفيش منتجات هنا لسه» (`i18n.js:139`). |
| Offline | The app's own page: «مفيش اتصال بالإنترنت … السلة والتصميمات اللي حفظتها لسه موجودة» in both languages with «جرّب تاني» (`23-…`, last screen). Good. |

Wording: the delivery tile says «توصيل خلال يومين» while the hero line under the buttons says «يومين عمل» (still
true from handoff §6 C4). The proof tile says «قبل ما نطبع» / "before we print" (see finding 11).

### B. Finding a product

Shots: `24-home-products-search-360-ar`, `25-back-search-faq-mug-360`, `18-designs-list-360-ar`.

1. **Header search** (any page): opens a panel, suggests products with picture and price as you type. It forgives
   spelling («تيشرت» finds «تيشيرت»). No match: «مالقيناش حاجة بالاسم ده.» plus four popular products and three
   ready designs. Good.
2. **"All products" on the home page**: its own search box and category chips; the address keeps the choice
   (`?cat=…`, `?q=…`). No match: a card with «امسح البحث» and «دوّر على "…" في التصميمات الجاهزة», then «جرّب دول».
3. **Section chips** in the header go to Ready designs, Photo prints, Kids' books, and the T-shirt and mug pages.

| State | What shows |
|---|---|
| Success | Suggestions or a filtered grid with a count («١٧ منتج لـ "كارت"»). |
| Empty (no match) | Both searches offer a way on. Good. |
| Back (phone) | With the header search open, Back does **not** close it: the page jumps back in its history and the panel stays open (`25-…`, first screen). Finding 6. |
| Error | Header search: not tested with the server down. |

Wording: Arabic uses straight quotes "…" round the searched word here, but «…» on the designs page; English uses
straight quotes too (finding 16).

### C. Product page (`/product?id=…`)

Shots: `03-product-tshirt-360-ar`, `27-home-product-1366-ar`, `25-…` (mug, English).

1. Photos (three), with «✏️ عدّل التصميم ده» on a photo that shows a ready design.
2. Name, one-line description, «يبدأ من ٤٥٠ ج.م.», sizes, size guide link, the express chip, colours.
3. Three choices as cards: «صمّم من الصفر», «اعمله تطريز (+١٥٠ ج.م.)», «اختار تصميم جاهز» (other products show
   «اطبع قائمة أسماء» instead of embroidery).
4. «تصميمات جاهزة على المنتج ده»: category chips, 24 designs shown on the chosen colour, each with «اطلبه كده» and
   «✏️ عدّل», then «اعرض تصميمات أكتر (فاضل ١١٨)».

| State | What shows |
|---|---|
| Success | As above; 5,927 px at 360. Design pictures are drawn as they come into view (about 1 second a screen on a fast computer); until then a plain grey box. |
| Not found | «المنتج ده مش موجود» with «شوف كل المنتجات» and ready designs. Good. |
| Error | «مفيش اتصال. مقدرناش نحمّل الصفحة. اتأكد من النت وجرّب تاني.» with «جرّب تاني» (`22-…`, second screen). Good. |
| Biggest case | 142 designs on the T-shirt: shown 24 at a time. OK. |

Notes: the page does not say how you pay or mention the guarantee (the home page, the design page, the editor and
the cart do). Kids' books and photo prints have their own pages and their product links go there.

### D. The editor (`/editor?product=…`)

Shots: `04-editor-text-360-ar` … `07-editor-product-sheet-360-ar`, `08-add-to-cart-360-ar`, `31-editor-360-en`,
`28-editor-1366-ar`, `29-preview-empty-add-1366-ar`, `33-editor-cart-1366-en`, `26-editor-other-products-360-en`.

Phone, T-shirt:
1. Top: logo (home), the product and colour (opens the product sheet), «⋯» menu. Tools: نص، صورة، قوالب، ملصقات، المزيد.
2. On the product: side tabs (الأمام / الخلف), طباعة / تطريز, the check chip («لسه مفيش حاجة تتفحص» → «✓ جاهز للطباعة»),
   the print area with its size in cm, «ابدأ تصميمك», undo and redo, «معاينة حية».
3. Bottom bar: price, «أبيض، اختار المقاس», «أضف إلى السلة», the guarantee line.
4. **Text**: a sheet with styles, the text box, font, size, bold, colours; then a small bar on the element
   (edit, copy, delete) and a top bar (font, size, colour, shape, format, more) with «تم».
5. **Templates** (ready designs with search and chips), **Image** (upload, remove background, import from a link),
   **Stickers**, **More** (shapes, library, layers, print position).
6. **«⋯» menu**: cart, account, products, language, send the design to someone, zoom, hide print lines, save to my
   designs, clear the side.
7. **Add to cart**: with nothing on the product → «ضيف كلام أو صورة أو شكل الأول»; with no size → the sheet
   «أنهي مقاس؟» with the size guide and the extra price of 2XL and 3XL; then the cart opens.

| State | What shows |
|---|---|
| Success | All of the above worked in both languages; the design saves itself («اتحفظ» / "Saved"). Phone Back closes an open sheet first. |
| Empty | «ابدأ تصميمك. اكتب هنا، أو اختار أداة». Good. |
| Loading | A bare frame for as long as the catalogue takes: empty product name, an orange button with no words, no "loading" sign (`23-…`, second screen). |
| Error (catalogue can't load) | The same bare frame for good, plus a red message in raw English, "Failed to fetch", in the Arabic page; no way to retry (`22-…`, last screen; `public/js/editor.js:87-93`). Finding 1. |
| Offline while working | Not walked beyond the start. The editor has its own Arabic and English message for a dropped connection (`editor.js:3896`, `msg.network`). |
| Biggest case | Booklet: a different, tighter phone layout (finding 9). Calendar: the "Start your design" words sit on top of the month pad (finding 23). Business cards, name labels, the calligraphy board, the mug: fine. |

Computer: tools on one side, the product in the middle, product, colour, size, quantity, method and price on the
other; «حفظ», «أضف إلى السلة», «نفس التصميم على منتجات تانية». Live preview opens as a dialog with four views. Fine in
both languages.

Wording: the sheet that holds product, colour, size and quantity is titled «المنتج والطبقات» ("Product and layers");
the guarantee line is cut with "…" at 360 in both languages (finding 21).

### E. Ready designs (`/designs`, `/design?id=…`)

Shots: `18-designs-list-360-ar`, `17-designs-to-cart-360-ar`, `34-order-design-1366-en`.

1. List: search, «اعرض التصميمات على» (a list of every product), category chips, «٦٦١ تصميم», cards with picture,
   name, «يبدأ من …» and category; 24 at a time.
2. Design page: big picture with zoom and 3D preview, the products it fits as picture tiles, colour, size, price,
   «أضف إلى السلة», «✏️ غيّر الكلام في المحرر», the guarantee line and «كل قطعة بتنتج مخصوص ليك بعد ما تطلب. والدفع
   مقدّمًا وقت الطلب.»
3. Add with no size → the size sheet; here one tap on a size adds it at once (in the editor you pick, then press add).

| State | What shows |
|---|---|
| Success | Added, cart opens; the cart marks it «✓ تصميم جاهز». |
| Empty (no match) | «مفيش تصميمات فيها «zzzqqq». جرّب كلمة تانية، أو دوّر في كل الأقسام والمنتجات.» + «امسح البحث». Good. |
| Loading | Title and tools, an empty product list, then the footer straight under them until designs arrive (`23-…`, third screen). |
| Error | «مفيش اتصال … جرّب تاني» (`22-…`, third screen). Good. |
| Biggest case | 661 designs, about 110 products in one flat list, 32 chips in one sideways row (finding 10). |

### F. Cart and checkout (one page, `/cart`)

Shots: `09-cart-pay-not-set-360-ar`, `10-checkout-ticks-first-360-ar`, `11-checkout-field-errors-360-ar`,
`21-cart-8-items-360-ar`, `35-cart-delete-undo-360-ar`, `30-cart-8-items-1366-ar`, `32-checkout-360-en`.

1. Free-delivery bar («فاضل ١٬٠٥٠ ج.م. وياخد طلبك شحن مجاني» → «✓ طلبك شحنه مجاني»).
2. Items: a tick to order it now, picture, name, options, how it is made, quantity, «تعديل التصميم», «حذف», share,
   «⋯» (on another product, save for later), «✓ جاهز للطباعة» or «✓ تصميم جاهز», «شوف تفاصيل البروفة».
3. A sticky bar on phones: total and «كمّل الطلب» (jumps to the delivery details).
4. Delivery details: name, mobile, email (optional), governorate, city, address, notes, offers tick, discount code.
5. Delivery: standard (5 working days, with the expected day) or express (2 working days, +100).
6. Totals, then the notice «الدفع مقدّمًا وقت الطلب. مفيش حاجة تدفعها للمندوب لما الطلب يوصلك. ادفع بتحويل فودافون كاش
   أو إنستاباي.», the one way to pay, «كل قطعة بتتعمل مخصوص ليك، فمفيش إلغاء بعد الدفع.»
7. Two ticks: the size guide (clothes only) and «شفت المعاينة ومتأكد إن التصميم زي ما عايزه»; then
   «تأكيد الطلب: ٥٢٥ ج.م.» and the guarantee badge.

| State | What shows |
|---|---|
| Empty | «السلة فاضية. صمّم قطعة مميزة وهتظهر هنا.» with «ابدأ التصميم». Good. |
| Success | The order page opens with «شكرًا! طلبك اتسجّل.» (about 3 seconds locally). |
| Error: fields | Under each field, in red, with the fix: «من فضلك اكتب: الاسم بالكامل», «اكتب رقم موبايل مصري من ١١ رقم، مثلًا ٠١٠١٢٣٤٥٦٧٨», «اختار المحافظة»; the page scrolls to the first one and puts the cursor in it. Good. |
| Error: order of checks | Pressing «تأكيد الطلب» with empty fields first asks for the ticks at the bottom («علّم هنا الأول ✓»); only after ticking does it send the customer back up to the name (finding 3). |
| Error: discount code | «كود الخصم ده غير صحيح» under the box. OK. |
| Error: offline | «مفيش اتصال بالإنترنت. اتأكد من الاتصال وحاول تاني.»; what was typed stays. Good. |
| Payment not set up | «الدفع لسه مش متاح. جرّب تاني بعد شوية.» in place of the way to pay, at the very end of the form (`09-…`). Seen because a fresh copy has no payment details; on the live site it shows only if the details are missing. |
| Delete | Gone at once, with «اتحذف من السلة. رجّعه» (undo). Good. |
| Biggest case | 8 different items: 5,488 px at 360 (7 screens); the delivery form starts at 3,357 px and the order button is at 5,071 px (finding 8). Nothing sideways, nothing cut. |
| Signed in | Not walked at checkout (the account was made after the orders). |

No cash on delivery anywhere: I searched every customer text and page for it and found none.

### G. Order placed, paying, following the order (`/order?id=…&k=…`)

Shots: `12-order-new-360-ar`, `13-order-upload-proof-360-ar`, `14-order-paid-invoice-cancelled-nokey-360`,
`34-order-design-1366-en`.

1. Green card: «شكرًا! طلبك اتسجّل.», the number and total.
2. Amber card «مستنيين تحويل ٥٢٥ ج.م.»: step 1, the amount, the Vodafone Cash number and the InstaPay address, each
   with «انسخ»; step 2, «اختار الصورة» then «بعتّ التحويل»; «الطلب محجوز ٢٤ ساعة …» with the exact time it waits until.
3. The delivery promise, «رابط الصفحة دي هو طريقك لمتابعة الطلب … وحفظناه كمان على الجهاز ده», «ابعت رابط الطلب على
   واتساب», «انسخ الرابط».
4. Invoice, «اطلبه تاني», the five tracking steps with a "now" line, each item with its state, totals, the guarantee
   card, and (first visit) «احفظ طلباتك في حساب 🔒».

| State | What shows |
|---|---|
| Waiting for the transfer | As above. |
| Screenshot chosen | The file's name beside the button; no picture of it. |
| Screenshot sent | «بنراجع الدفع بتاعك. بنراجع التحويلات خلال ساعات قليلة، والصفحة دي هتقولك.» and «حوّلت تاني؟ ارفع صورته كمان». Good. |
| Paid | «✓ اتدفع ٥٢٥ ج.م. بالتحويل. الطباعة هتبدأ قريب.» and the expected day. Good. |
| Cancelled | «الطلب ده اتلغى … مفيش حاجة هتتعمل أو تتبعت، ومفيش حاجة تدفعها.» Good. |
| Opened without its key (another phone) | «افتح طلبك من اللينك بتاعه», why, and two buttons. Good. |
| In production, shipped, delivered, late, part paid, expired, a problem reported | Not walked. |

Wording: the line under the title starts «تم استلام الطلب» (formal, finding 17); the InstaPay address breaks in the
middle of the word at 360 (finding 18); the item line says «✓ وافقت عليها … (النسخة ١)» (for a ready design too:
read in code, still true from handoff §6 C6, finding 15); two date styles on one page in English (finding 24).

### H. Account (`/account`)

Shots: `15-account-signin-errors-360-ar`, `16-account-after-signup-360-ar`.

1. Signed out: «ليه تعمل حساب؟» (follow your orders from any device, order again, saved designs everywhere), tabs
   «تسجيل الدخول» / «حساب جديد», Google and Facebook when set up, «نسيت كلمة المرور؟», and «طلبات من الجهاز ده».
2. Signed in: «أهلًا، منى», tabs «طلباتي», «تصميماتي المحفوظة», «البيانات والعنوان», «كلمة المرور» (with delete account).

| State | What shows |
|---|---|
| Empty | «لسه مفيش طلبات.» / «لسه مفيش تصميمات محفوظة. أي تصميم تبدأه بيتحفظ هنا لحد ما تخلّصه…» with «ابدأ التصميم». |
| Error | Wrong sign-in: «رقم الموبايل / الإيميل أو كلمة المرور غلط»; bad mobile at sign-up: «اكتب رقم موبايل مصري صحيح…». Both only as a red message near the bottom of the screen, over the device-orders card; the field itself is not marked (finding 5). |
| Forgot password | Asks for the mobile or email; an unknown one gets the same answer plus «نقدر نساعدك تسترجعها على واتساب.» |
| Success (new account) | Straight into «طلباتي». |
| **Just ordered as a guest, then made an account here** | «لسه مفيش طلبات.» although order 1001 was placed on this phone with the same mobile minutes before; and the «طلبات من الجهاز ده» card is no longer shown (finding 2). |

### I. Photo prints (`/photos`)

Shot: `19-photos-360-ar`.

Pick up to 100 photos at once → paper, border, one size for all or per photo → each photo with its size, copies,
turn and crop → a bottom bar with the count, total and «أضف للسلة» → cart. The page states price from, delivery,
«الدفع مقدّمًا وقت الطلب: فودافون كاش أو إنستاباي».

| State | What shows |
|---|---|
| Empty | «اختار الصور», «أو اسحبها هنا، لحد ١٠٠ صورة»; the bar says «لسه مفيش صور». Good. |
| Loading | A progress bar with the time left (in the page; not captured). |
| Success | 4 photos → «٤ صور، ٤ نسخ، ٦٠ ج.م.» → one cart line. |
| Warning | A small photo is flagged in the cart's proof: «صورة رقم ٣ دقتها قليلة على مقاسها، وممكن تطلع مش واضحة.» with its picture. Good. |
| Error | Not forced. |

### J. Kids' books (`/book`)

Shot: `20-book-360-ar`.

Two books (a story, a colouring book). Sample pages to flip → the child's photo (fit the face in an oval, zoom, turn)
→ questions (name, boy or girl, birthday, city, parents, favourite fruit and animal, best friend, dedication) →
cover → «اعرض كتابي» → add to cart. Privacy line: the photo is used for this book only and deleted 30 days after
shipping (7 if not ordered).

| State | What shows |
|---|---|
| Empty | The sample book and «دي صفحات نموذج…». Good. |
| Error | Pressing with no name: a red message «من فضلك اكتب: اسم الطفل» and the page scrolls to the field. |
| Making the book | A busy panel with a note, the time and cancel (in the page; not walked to the end). |
| Language | «الكتاب مطبوع بالإنجليزي: اكتب الأسماء بحروف إنجليزي (مثلًا Nour مش نور).» (finding 14). |

---

## 2. Findings

Severity: **high** = stops or scares a customer on the way to paying or following a paid order; **medium** = slows,
confuses or breaks a written rule; **low** = polish. Effort: small (a text or a few lines), medium (one screen's
behaviour), large (a rework or new content). Customer = everyone, both languages, unless said.

| # | Severity | Finding | Evidence | Who | Effort |
|---|---|---|---|---|---|
| 1 | High | **The editor dead-ends when the products list can't load.** A bare frame, an orange button with no words, and a red message in raw English ("Failed to fetch") on the Arabic page. No retry, no way on except the logo. Every other page has «مفيش اتصال … جرّب تاني». | `22-load-failures-360-ar` (last screen); `public/js/editor.js:87-93` (`toast(e.message)` then stop) | Phone customers on a weak connection, at the moment they start designing | Small |
| 2 | High | **A guest who orders and then makes an account sees "No orders yet".** Signing up or in on `/account` does not pick up the orders made on this phone, and once signed in the «طلبات من الجهاز ده» card is hidden. The page had just promised «تتابع طلباتك من أي موبايل». The order still opens from its link, but a customer who paid in advance sees an empty list. (Only the offer on the order page itself attaches them.) | `16-account-after-signup-360-ar`; `public/js/account.js:468`; `src/app.js:4349-4366` (sign-up claims nothing), `:4506-4510` (list by account only), `:5814-5842` (the order-page offer does attach) | Customers who order first and register after. **Decided by the owner, 4 Dec 2026: yes, attach them** (`owner-decisions.md`, 3); waiting for his OK to send | Medium |
| 3 | Medium | **Checkout checks the ticks before the fields.** «تأكيد الطلب» with an empty form first says «علّم هنا الأول ✓» at the bottom; after ticking, the next press throws the customer back up to the name. Two round trips for one mistake. Still true since 28 Nov: the whole-site review described the same failed presses (`review-2026-11-28/audit/buy.md:149-153`); not a new point. | `10-checkout-ticks-first-360-ar`, `11-checkout-field-errors-360-ar` (first screen: scrolled to 498 px, cursor in the name) | Customers who press the button early | Small |
| 4 | Medium | **No loading or failure state on the home page and the lists.** While products load, the home page shows an empty delivery tile and no product rows; the designs page shows the footer under an empty filter; the editor shows a blank frame. If the load fails, the home page stays like that silently. | `23-loading-offline-360-ar` (screens 1-3), `22-load-failures-360-ar` (screen 1) | Phone customers on slow connections | Small to medium |
| 5 | Medium | **Sign-in and sign-up errors are a passing red message, not at the field.** It lands over the device-orders card; the field is not marked. Checkout already does this well (under the field, with the fix). | `15-account-signin-errors-360-ar`, `16-…` (first screen) | Customers signing in or up | Small |
| 6 | Medium | **Phone Back does not close the header search.** With the panel open, Back moves the page back in its history (to the top) and leaves the panel open. The rule is "Back closes the open panel first". #141 (live) made Back close the editor's sheets, the dialogs and the size guide through `POD.backStep`; the header search is a place it missed. | Seen in the walk: before Back the address was `/?q=zzzqqq#products`, after it `/` at the top, panel still open (`25-back-search-faq-mug-360`, first screen, shows the result; a still cannot show the press). Code: `public/js/site-search.js` never calls `POD.backStep` and has no `popstate` or history call (0 matches); the helper is at `public/js/common.js:1541-1608` | Phone customers | Small |
| 7 | Medium | **Tap targets under 44 px on phones.** The same finding as `ui.md` F2 and F3, measured in `measurements.md` §1 (buttons, small buttons, chips and fields); known since 28 Nov (`review-2026-11-28/audit/visual.md:167`). Extra here only: the quantity box 56×36; the text links (size guide 107×16, «نسيت كلمة المرور؟» 106×15); the editor's guarantee link, 18 px high; the language button 58×28. | `measurements.md` §1; section 6 below for the extras; `09-…`, `21-…` | Phone customers; English more | Small |
| 8 | Medium | **The cart is one very long page with a full order.** 8 items = 5,488 px at 360; each item 257-277 px with four buttons and a proof link; a photo-prints item with a warning opens its proof by itself (1,030 px). The delivery form starts 3,357 px down and the order button is at 5,071 px. The sticky «كمّل الطلب» helps to jump, but the totals and the ticks are far from the items they refer to. | `21-cart-8-items-360-ar`; measured | Customers with big orders (businesses, events) | Medium |
| 9 | Medium | **Booklet editor on phones is a different, tighter layout** (still true, handoff §6 C7): nine icon buttons in rows on the page with a lone red delete, a page strip, and the start hint over the page; no floating bar as on other products. | `26-editor-other-products-360-en` (second screen) | Customers making booklets on a phone | Large |
| 10 | Medium | **Ready designs are hard to narrow down.** «اعرض التصميمات على» is one flat list of about 110 products (no groups); 32 category chips sit in one sideways row; the first screen mixes cards, T-shirts, door signs and shorts. | `18-designs-list-360-ar`; page text | Customers browsing 661 designs | Medium |
| 11 | Low | **Noted, not a fault: eleven customer texts say "we print".** «قبل ما نطبع» / "before we print" (home tile), «ومش بنطبع غير اللي وافقت عليه» (home question), «نطبعهالك تاني» (guarantee page), «هنطبعه أول ما توافق» (order page), «إحنا بنطبع الملف ده بالظبط» (proof page), «علشان نطبع» (new proof), «واحنا نطبعهولك» (view page), «وإحنا هنطبعه مكانه» (name sheet), «بنطبع الصور بس», «بنطبع بس التصاميم اللي ملكك», «عشان نطبع طلبك» (privacy). **Management approved keeping these**: the plan's "what stays as is" lists "we print what you approved", the design check before printing and the guarantees (`docs/no-inhouse/plan.md` §3.4, 3 Dec, #240), and #246 limits «بينتج» to five texts. My first version called this a broken rule, following the writing guide's line "never that we print … it ourselves"; that line goes further than the plan and is the thing to correct (after `qa.md` §7 Q4). Nothing to change or send now. | `i18n.js:86, 96, 110, 426, 449, 771`; `i18n-aftercare.js:55-56`; `i18n-proof.js:132, 175`; `i18n-view.js:21`; `i18n-photos.js:34` | Everyone | None now |
| 12 | Low | **«بيتطبع مخصوص ليك»: already issue #253; one line left over.** The design page's «بيتطبع مخصوص ليك» under the price and the home lead's «بتتطبع مخصوص ليك» are #253 (open, filed at the owner's request on 4 Dec): not raised again. New here only: the size guide's «كل قطعة بتتطبع مخصوص ليك», which #246's last comment lists as «بيتعمل»; it can be added to #253 with his OK. («بينتج» stays in the five texts of #246 only.) | #253; #246; `i18n.js:36, 739`; `i18n-size-guide.js:32`; `17-designs-to-cart-360-ar` (fourth screen) | Everyone | Small |
| 13 | Medium | **Payment not set up shows only at the end of checkout.** «الدفع لسه مش متاح. جرّب تاني بعد شوية.» appears after the customer has filled in everything, and "try again later" gives no other way (no WhatsApp, no reason). Rare on the live site, costly when it happens. | `09-cart-pay-not-set-360-ar`; `i18n.js:2072`; `src/app.js:4882-4884` (`payWayOff`) | Customers, if the details are ever missing | Small |
| 14 | Medium | **The kids' book is printed in English only**, and the Arabic page asks the parent to type names in English letters. It is said honestly, but only inside the form, after the parent chose the book. **Decided by the owner, 4 Dec 2026: an Arabic edition is planned, and meanwhile the card says "printed in English"** (`owner-decisions.md`, 2); the card line waits for his OK to send. | `20-book-360-ar`; `i18n.js:2230` | Arabic-speaking parents | Large (content) or small (say it earlier) |
| 15 | Low | Order page says «✓ وافقت عليها … (النسخة ١)» for every item, ready designs too, while the cart says «✓ تصميم جاهز» (still true, handoff §6 C6; read in code for the ready-design case). | `public/order.html:402`; `12-order-new-360-ar` | Customers | Small |
| 16 | Low | Quotes: Arabic search texts use "…" instead of «…»; English ones use "…" instead of “…”. | `i18n.js:134-142`; `24-home-products-search-360-ar` (screens 3-4) | Everyone | Small |
| 17 | Low | Formal Arabic left in: «تم استلام الطلب», «تم الشحن», «تم التوصيل», «هيتم تسجيل الخروج من الأجهزة التانية». | `i18n.js:1430, 1433, 727`; `i18n-aftercare.js:136`; `14-…` | Arabic readers | Small |
| 18 | Low | The InstaPay address breaks in the middle of the word at 360 («ebda3test@ins / tapay»); a longer real address will too. The amount to copy shows as «525» on the Arabic page (likely on purpose, for pasting). | `12-order-new-360-ar`, `13-…` | Phone customers paying | Small |
| 19 | Low | After choosing or sending the transfer screenshot the customer sees only a file name, never the picture, so can't tell if the right one went. | `13-order-upload-proof-360-ar` | Customers paying | Small |
| 20 | Low | Home delivery tile «توصيل خلال يومين» against «يومين عمل» everywhere else (still true, handoff §6 C4). | `01-home-360-ar-top`, `02-…`; `i18n.js:89` | Everyone | Small |
| 21 | Low | The editor's guarantee line is cut with "…" at 360 in both languages; the promise that matters most is the part cut. | `04-editor-text-360-ar`, `31-editor-360-en` | Phone customers | Small |
| 22 | Low | Still true since 28 Nov (`review-2026-11-28/audit/discover.md:172-175`): header section chips at 360 in Arabic: three fit exactly, so nothing hints that Kids' books, T-shirts and Mugs are further along (English shows a cut chip). | `01-home-360-ar-top` | Arabic phone customers | Small |
| 23 | Low | Calendar editor: "Start your design" sits on top of the month pad's coloured header. | `26-…` (third screen) | Customers making calendars | Small |
| 24 | Low | Dates: two styles on one English order page ("4 December 2026 at 04:25 am", "4 Dec 2026, 4:25 am"); the book's birthday field shows the browser's own "mm/dd/yyyy" on the Arabic page. | `34-order-design-1366-en`; `20-book-360-ar` | Everyone | Small |
| 25 | Low | Computer: the cart uses about 800 of 1366 px and the delivery form is a 240 px column (governorate and city side by side, tight); the order page is a 540 px column. Nothing broken; room is wasted. | `30-cart-8-items-1366-ar`, `34-…` | Computer customers | Medium |
| 26 | Low | Noted, not a fault: product and design cards carry two full-width buttons each («ابدأ التصميم» + «التفاصيل»; «اطلبه كده» + «✏️ عدّل»), so two cards take about 340 px and the lists run long (T-shirt page 5,927 px). The two buttons on every tile were approved by the owner (#3, before and after, 28 Nov); only the page length is the observation. | `03-product-tshirt-360-ar`, `02-home-360-ar-full` | Phone customers | None now |
| 27 | Low | The size sheet behaves two ways: in the editor pick a size then press «أضف إلى السلة»; on the design page one tap on a size adds at once. | `08-add-to-cart-360-ar`, `17-…` (fourth screen) | Customers | Small |
| 28 | Low | The cart's help paragraph is one dense block of four ideas («غيّر العدد بـ − و+. محتاج مقاسات… وعلى منتج تاني…»). | `09-…`; `i18n.js:1283` | Customers | Small |
| 29 | Low | «اختار طريقة الدفع» / "Choose how to pay" heads a list of one (still there: shown on 2 Dec, `review-2026-12-02-0030`, point 3, not approved for sending; not new). The sheet for product, colour and size is titled «المنتج والطبقات». «اطلبه تاني» sits beside the invoice on a brand-new unpaid order. | `10-…`, `07-editor-product-sheet-360-ar`, `12-…` | Customers | Small |
| 30 | Low | Two different searches on the home page (the header's, with suggestions; the "All products" one 3,600 px down), and the hero's main button jumps 3,618 px down to that grid, past all the rows. | `24-…`; measured | Customers | Medium |
| 31 | Low | The product page says nothing about paying in advance or the guarantee; the customer first meets them on the home page, the design page, the editor or the cart. | `03-product-tshirt-360-ar` | Customers arriving on a product link | Small |

Totals: **2 high, 10 medium, 19 low** (31 findings; 11 and 26 are notes, not faults).

### Wording problems, gathered (both languages)

| Where (key) | Today (Arabic / English) | Problem |
|---|---|---|
| `hm.trust2.proofS` and the ten others in finding 11 | «قبل ما نطبع» / “before we print” | Not a fault: kept by the approved plan (§3.4). Noted only; the neutral form «قبل ما يتطبع» exists if the owner ever asks. |
| `design.priceNote`, `hm.lead`, `sg.noReturn` | «بيتطبع / بتتطبع مخصوص ليك» / “Printed just for you” | The first two are #253 (open). Only `sg.noReturn` is new (#246 lists it as «بيتعمل»). |
| `home.found.*`, `home.noMatch`, `home.searchDesigns` | «… لـ "{q}"» / ‘… for "{q}"’ | Straight quotes in both languages. |
| `order.received`, `order.shipped`, `order.delivered`, `acct.changeNote` | «تم استلام الطلب»، «تم الشحن»، «تم التوصيل»، «هيتم تسجيل الخروج…» | Formal; the tracking steps beside them already say «استلمنا الطلب»، «اتشحن»، «وصل». |
| `hm.days.two` in the delivery tile | «توصيل خلال يومين» | Elsewhere «يومين عمل». |
| `item.approvedOn` on a ready design | «✓ وافقت عليها…» | The cart says «✓ تصميم جاهز». |
| `pay.closed` | «الدفع لسه مش متاح. جرّب تاني بعد شوية.» / “Paying is not open yet…” | No reason and no other way to reach the shop. |
| `pay.chooseWay` | «اختار طريقة الدفع» / “Choose how to pay” | One choice only (still there since 2 Dec, not new). |
| The editor's start-up error | “Failed to fetch” | The browser's own English, not the shop's `msg.network`. |
| The cart's help line (`i18n.js:1283`) | one long paragraph | Four ideas in one block. |

Checked and clean: no «محل»; no cash on delivery; no plain «خامات» / "materials" for two kinds; no «مورد» /
"supplier"; no "(s)" plurals; no «» in English; no «·» after an Arabic digit; numbers show as Arabic digits on
Arabic pages; no "one at a time" / «قطعة قطعة».

---

## 3. The top 10, in order

1. **Finding 1** (high, small): give the editor a real "can't load, try again" state in the customer's language.
2. **Finding 2** (high, medium): orders made on this phone should be there when the customer makes or opens an account
   (owner, 4 Dec: yes).
3. **Finding 3** (medium, small): check the fields first, the ticks last; one trip, top to bottom.
4. **Finding 4** (medium, small to medium): loading and failure states for the home page and the lists.
5. **Finding 5** (medium, small): account errors at the field, as checkout does.
6. **Finding 6** (medium, small): Back closes the search panel.
7. **Finding 7** (medium, small): 44 px targets on phones, the cart row and English first (with `ui.md` F2, F3).
8. **Finding 8** (medium, medium): a shorter cart for big orders.
9. **Finding 10** (medium, medium): narrowing 661 ready designs.
10. **Finding 13** (medium, small): say why and offer another way when payment is not set up.

Next after these: finding 9 (booklet editor, large; waiting since handoff §6 C7). Finding 2 is decided by the
owner (attach the orders) and finding 14 too (an Arabic edition is planned; the card says "printed in English"
meanwhile). Findings 11 and 12 are not in this list: 11 is approved wording, 12 is already #253.

---

## 4. What works well and should not change

- **Nothing goes sideways** at 360 or 1366 in either language on any page walked; right-to-left mirrors correctly;
  every picture has a name; every field has a label; one `h1` a page.
- **The phone editor**: tools in reach, sheets from the bottom, the print area with its real size, the check chip
  («✓ جاهز للطباعة»), saving by itself, Back closing a sheet, the size sheet with the size guide and extra prices.
- **Paying in advance is said early and often**, in the same words: home tile and question, the design page, the
  photos page, the checkout notice, the order page. No cash on delivery anywhere.
- **Checkout field errors**: under the field, in red, with the fix and an example; the page scrolls and focuses.
- **The order page while waiting for the transfer**: numbered steps, copy buttons, the exact time the order is held
  until, and plain words after sending («بنراجع الدفع بتاعك … والصفحة دي هتقولك»).
- **The order link**: kept on the device, one tap to WhatsApp, and a clear private page when opened without its key.
- **Search**: forgiving spelling, and an empty result always offers products, ready designs and a way to clear.
- **Undo instead of "are you sure?"** when removing from the cart.
- **Honest warnings**: the low-quality photo flagged with its picture; the book's privacy and AI lines; the
  guarantee stated in the editor, the cart and the order page.
- **The offline page** in both languages, promising the cart and designs are still there.
- **Cancelled and "not found" pages** say what happened and what to do next.
- **Arabic digits, money and dates** are consistent on Arabic pages.

---

## 5. Questions: what is decided, what is left

1. **"We print" in eleven customer texts (finding 11): withdrawn as a recommendation.** Management approved
   keeping them (`docs/no-inhouse/plan.md` §3.4, 3 Dec, #240), and #246 limits «بينتج» to five texts. It is one
   low-priority question at most, asked by the chief of staff with that history (`qa.md` §7 Q4); until then the
   texts stay and nothing is sent. The writing guide's line that led me to it is to be corrected after that answer.
2. **Express "within 2 working days" on every product: already decided, never to be asked again.** The owner
   decided it on #161 (2 Dec: "keep 2 business days for everything and everywhere", then "Please don't ask
   again"), it is in the plan (N-5, 3 Dec), and he confirmed it again on 4 Dec (`owner-decisions.md`, 1). I should
   not have raised it: I checked `CLAUDE.md` and `docs/uiux/` but not the issues, as the "one answer per decision"
   rule requires.
3. **Kids' books in English only: decided.** Owner, 4 Dec 2026: an Arabic edition is planned, and meanwhile the
   book's card says "printed in English" (`owner-decisions.md`, 2). Waiting for his OK to send.
4. **Guest orders and accounts: decided.** Owner, 4 Dec 2026: yes, guest orders attach to the new account when
   someone signs up on the same phone with the same mobile (`owner-decisions.md`, 3). Waiting for his OK to send.
5. **A second pass** on the parts not walked (proof page, share links, names lists, embroidery, order again,
   reporting a problem, the order page after shipping)? Recommendation: yes, with a data folder that already holds
   orders at each stage (the dashboard specialist may have one).
6. **Live payment details: a check, not a question to the owner.** I could not see the live setting from a local
   copy. The chief of staff looks at the live checkout, view only, to confirm it shows the transfer option and not
   «الدفع لسه مش متاح». Never asked of the owner (the payment-company rule of 29 Nov, `docs/uiux/README.md`).

---

## 6. What I checked in the code

| What | Where |
|---|---|
| Pages are served by name; unknown addresses get the shop's own 404 | `src/app.js:12576-12582`, `:12603-12610` |
| Payment is in advance only; the ways are `transfer`, `wallet`, `instapay` | `src/app.js:829`, `:4871` |
| No payment details saved → `payWayOff`; details come from the dashboard | `src/app.js:4872`, `:4882-4884`, `:5258-5271` |
| The pages are told whether transfer details exist | `src/app.js:1331-1332` |
| The order is held for `holdHours` (24) | `src/app.js:4872`, `:4887` |
| An order opens only with its key or its account | `src/app.js:4889-4893` |
| Sign-up does not attach existing orders | `src/app.js:4349-4366` |
| "My orders" lists by account only | `src/app.js:4506-4509` |
| The order page's offer attaches this browser's orders with the same mobile | `src/app.js:5814-5840` |
| Device orders are hidden once signed in | `public/js/account.js:468` |
| The editor's start-up: catalogue fails → the browser's message, then stop | `public/js/editor.js:87-93` |
| The editor's own network message exists for later requests | `public/js/editor.js:3896-3905`; `i18n.js:363` |
| Language: Arabic unless the customer chose English (or the link says so) | `public/js/common.js:17-20` |
| Delivery days: standard 5, express 2, one figure for every product | `src/products.js:4201` |
| The item's "approved" line on the order page | `public/order.html:402`; `i18n-proof.js:191` |
| Gifts are free items from Management, not a gift journey | `public/js/i18n-gifts.js:1-8` |
| Kids' book: English only | `public/js/i18n.js:2230` |
| All 3,331 customer texts scanned for the wording rules | `public/js/i18n*.js` (not the `i18n-admin-*` files) |

Sizes measured on the pages at 360 (width × height, px): cart «تعديل التصميم» 106×33, «حذف» 48×33, share 36×30,
«⋯» 36×33, quantity box 56×36, tick boxes 22×22 (their labels are 44 high); header language button 58×28 (Arabic),
56×33 (English); size-guide link 107×16; «نسيت كلمة المرور؟» 106×15; guarantee link in the editor 336×18; chips 37
high in Arabic, 34 in English; English buttons and fields 37 high; photos page chips 38 high. Editor tools, sheet
buttons, size chips in the size sheet and the quantity steppers are 44 or more.

Page heights at 360, Arabic: home 6,007; T-shirt page 5,927; designs 4,089; design page 1,562; cart with one item
2,873, with eight 5,488; order page (new) 2,661; book 2,669; photos 1,268.
