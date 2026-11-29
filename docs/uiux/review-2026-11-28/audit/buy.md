# Buying and after: cart, checkout, order page, account, guarantee, small pages

Audit of the launch version (prepayment only: card, Vodafone Cash, InstaPay). Phone 360 x 740 in Arabic first,
then English, then computer 1366 x 800.

- Pictures named `before/…` and `before-prepay/…` are the lab's. Pictures named `buy-shots/…` are mine, in
  `LAB/audit/buy-shots/` (68 pictures, all looked at; numbers beside them in `.json` files with the same name).
  Made with `LAB/audit/buy-tools/shots.js`, always through the browser lock, on the local throwaway shop.
- Code lines are from `/home/user/test` (read only, nothing changed).
- "Screen" = 740 px of a 360 px wide phone.
- Not seen, so not judged: the pages with the shop's WhatsApp number set (the local shop has none), a signed-in
  customer's checkout, real emails, and any real payment screen (none exists in these pages, see B1).

---

## 1. The journey as it is (launch version, phone, Arabic, guest)

Case drawn: two ready designs in the cart (tote 300 + mug 250), standard delivery, no discount code, no email.

| # | Screen | What the customer reads, types or decides | Taps / fields | Where doubt or drop-off is likely | Picture |
|---|---|---|---|---|---|
| 0 | Design page, "أضف إلى السلة" | Lands on the cart with the note «اتضاف للسلة». | 1 tap (before my area) | The note sits on top of the «شوف تفاصيل البروفة» link for a few seconds. | `buy-shots/empty-submit.m360.ar.1-cart-open.png` |
| 1 | Cart, first screen | Header and category chips (110 px, stuck to the top the whole way), title, «مختار ٢ من ٢ · شيل الاختيار من الكل», first item (80 px picture, name, price, colour and size, print side, quantity, four buttons), its proof card, bottom bar «الإجمالي (منتجين) ٦٢٥ ج.م. · كمّل الطلب». | Decide: are these the right items and quantities | Nothing on this screen about paying or the guarantee. The bar's 625 is 550 of items + 75 shipping, and nothing says so until 2.9 screens down. | same |
| 2 | Cart, items | Two items take 850 px (1.15 screens): each is an item block plus a green proof card that shows the same picture again. Then four lines of small grey help text. | 0 | Long before any form field. | `before-prepay/cart.m360.ar.sheet1.png` |
| 3 | Tap «كمّل الطلب» | Page jumps to «بيانات التوصيل», the name field is focused, the bottom bar disappears. | 1 tap | From here no total and no button on screen for 1.6 screens of form. | `buy-shots/empty-submit.m360.ar.2-after-bar-tap.png` |
| 4 | Delivery details | «عندك حساب؟ سجّل دخول…» (a link out), then: الاسم بالكامل, رقم الموبايل, البريد الإلكتروني (اختياري) with a hint, المحافظة (list) + المدينة / المنطقة, العنوان, ملاحظات للتوصيل (اختياري). | 5 required (4 typed + 1 list), 2 optional. About 4 field taps + 1 choice in the list | A wrong phone number is not flagged when leaving the field (see B4). | `before-prepay/checkout.m360.ar.sheet1.png` |
| 5 | «عندك كود خصم؟» | Optional link; opens a field + «تطبيق». A wrong code says «كود الخصم ده غير صحيح» under the field. | optional | Fine. | `buy-shots/coupon.m360.ar.1-coupon-open.png`, `…2-coupon-wrong.png` |
| 6 | Delivery | Two cards: «عادي · خلال ٥ أيام عمل · الاستلام المتوقع: الخميس، ٣ ديسمبر · ٧٥ ج.م.» (chosen) and «⚡ سريع · خلال يومين عمل · … · ١٧٥ ج.م.». | 1 decision, 0 or 1 tap | Clear. Express shows as 175 on the card but as «الشحن ٧٥» + «التوصيل السريع ١٠٠» in the sums. | `buy-shots/coupon.m360.ar.3-express-chosen.png` |
| 7 | Sums | المجموع الفرعي (منتجين) 550, الشحن 75, الإجمالي 625, then «فاضل ٩٥٠ ج.م. وياخد طلبك شحن مجاني» with a bar and the link «ضيف منتج تاني ‹». | 0 | A link that leaves the page, placed between the total and the payment box. | `buy-shots/empty-submit.m360.ar.3-at-place-order.png` |
| 8 | Payment box | Red-bordered box: «الدفع مقدّمًا وقت الطلب / مفيش حاجة تدفعها للمندوب لما الطلب يوصلك. / ادفع بالكارت أو فودافون كاش أو إنستاباي.» | 0 taps, nothing to choose | **The main doubt of the whole journey: how, where and when do I pay?** | same |
| 9 | Own designs only | One tick «شفت المعاينة ومتأكد إن التصميم زي ما عايزه» + «تفاصيل». Clothing adds a second tick about sizes. | +1 or +2 taps | The picture being approved is over 2 screens above, 72–80 px wide. | `buy-shots/own-mug.m360.ar.2-tick-by-button.png`, `buy-shots/own-tshirt.m360.ar.2-two-ticks.png` |
| 10 | «تأكيد الطلب (منتجين)» | The button is 3.3 screens from the top of the page. Under it: «🛡️ ضمان استرجاع الفلوس لو المطبوع مش زي التصميم». | 1 tap | The button does not say "pay" and shows no amount. | `buy-shots/empty-submit.m360.ar.3-at-place-order.png` |
| 11 | Order page, first screen | Green box: «شكرًا! طلبك اتسجّل.», طلب رقم ١٠٠١, الإجمالي ٣٢٥ ج.م., delivery day, "keep this page's link", green button «ابعت رابط الطلب على واتسابي», «انسخ الرابط», a line about email. It opens straight after the tap: no screen in between. | 0 | **Not one word about payment on this screen.** The customer has paid nothing and is thanked. | `buy-shots/after.m360.ar.1-first-screen.png` |
| 12 | Order page, rest (3.0 screens) | Order number again, «تم استلام الطلب…», «الفاتورة» / «اطلبه تاني», tracking (5 steps) with «دلوقتي: استلمنا طلبك، والطباعة هتبدأ قريب.», the item «في قائمة الطباعة», sums, delivery day again, green box «الدفع مقدّمًا: ٣٢٥ ج.م. / مفيش حاجة تدفعها للمندوب…» (2.1 screens down), guarantee card (2.3), «احفظ طلباتك في حساب 🔒» folded (2.6). | 0 | The only payment line is 2.1 screens down and says neither "paid" nor what to do. | `before-prepay/order.m360.ar.sheet1.png` |
| 13 | «الفاتورة» | «الدفع: الدفع مقدّمًا · لم يُدفع بعد», «المبلغ المطلوب ٣٢٥ ج.م.», and «شكرًا لطلبك! كل قطعة في الطلب ده اتطبعت مخصوص عشانك.» | 1 tap | Contradicts step 12 ("printing starts soon") and uses the past tense for printing. | `buy-shots/after.m360.ar.4-invoice.png` |

### Totals

- **Pages:** 2 (cart with checkout on it; order page). Payment screens: 0.
- **Fields:** 7 shown, 5 required (4 typed + 1 list), 2 optional; the discount code is behind a link.
- **Taps, shortest path:** about 7 (bar button, phone, governorate, its choice, city, address, «تأكيد الطلب»).
  Own design: 8. Own design on clothing: 9.
- **Decisions offered:** 1 (delivery speed). Payment method: none offered.
- **Scrolling:** cart + checkout is 3.9 screens (2,884 px); the order button sits 3.3 screens down; from the name
  field to the button is 1.6 screens. The order page is 3.0 screens (2,229 px); its payment line is 2.1 screens
  down. (`buy-shots/empty-submit.m360.ar.json`, `buy-shots/after.m360.ar.json`.)

### What the pages tell the customer about HOW and WHEN they pay (launch version)

Everything the pages say, in order:

1. Checkout box: «الدفع مقدّمًا وقت الطلب. مفيش حاجة تدفعها للمندوب لما الطلب يوصلك. ادفع بالكارت أو فودافون كاش
   أو إنستاباي.» (`public/cart.html:239`, `public/js/i18n.js:1272-1273` and `131`).
2. The button: «تأكيد الطلب» (`i18n.js:1274`, `i18n-cart.js` `cartSel.place`).
3. Order page: «شكرًا! طلبك اتسجّل.» then, far below, «الدفع مقدّمًا: ٣٢٥ ج.م. — مفيش حاجة تدفعها للمندوب»
   (`public/order.html:341`, `:404`; `i18n.js:1364`).
4. Tracking: «استلمنا طلبك، والطباعة هتبدأ قريب.»; the item: «في قائمة الطباعة» (`i18n-aftercare.js:28`,
   `i18n.js:1358`).
5. Invoice: «الدفع مقدّمًا · لم يُدفع بعد · المبلغ المطلوب ٣٢٥ ج.م.» (`public/js/invoice.js:160-163`,
   `i18n-invoice.js:15, 18, 28`).
6. Guarantee page: money comes back «بنفس الطريقة اللي دفعت بيها (كارت أو فودافون كاش أو إنستاباي)»
   (`i18n.js:150`).

**Missing:** where and how the money is actually paid (no method to choose, no card form, no wallet number or
InstaPay address, no hand-over to a payment page), by when, what happens to the order until it is paid, any
"we received your payment", any receipt. The code says so itself: "Only the wording changes: orders are still
created and marked paid as before (the way to pay in advance is built separately)" (`src/payment-wording.js:17-19`).

**Contradictory:**
- "Pay when you order", yet ordering asks for no payment.
- Order page "printing starts soon / in the print queue" against the invoice "not paid yet, amount due 325".
- The invoice thanks for pieces that "were printed" on an order placed one minute ago.
- In the code only (not in my pictures, the local shop has no WhatsApp number): when the shop's number is set,
  the order page also shows «أكّد طلبك معانا على واتساب…» with a «تأكيد على واتساب» button
  (`public/order.html:409`, `i18n.js:750-753`). "Confirm your order" right after "your order is registered"
  would read as "it is not confirmed yet". The lead should check whether this block is meant to be there at
  launch at all, given the owner's "no WhatsApp help on the order page".

**Cash-on-delivery texts still showing in the launch version: none found.** I read the text of the cart, order
page, invoice, account, guarantee, privacy, rights, not-found, empty cart, home, a ready design, a product and
the photos page, in Arabic and English, with the switch on, and searched for the cash-on-delivery words: no hit
(`buy-shots/cod-scan.m360.ar.json`, `…en.json`, field `hits`). Each cash-on-delivery text in the code has a
launch twin that replaces it: `i18n.js:25/29`, `75-78`, `120-121`, `746-747`, `752-753`, `1270-1273`,
`1363-1364`; `i18n-invoice.js:16/19`, `27/28`; `i18n-photos.js:62/64`; emails `src/notify.js:69/81`, `78/81`,
`95/106`. What is left is not a text but the shape of the flow, which is still the cash-on-delivery one (B1).

---

## 2. Findings, ranked by impact

### B1 · high · checkout, order page, invoice · The customer is told to pay in advance and is never asked to

- **What is wrong:** see the section above. A customer who presses «تأكيد الطلب» lands on "thank you" having
  paid nothing, with no instruction. The next thing they open (the invoice) says "not paid yet".
- **What the customer loses:** they do not know whether they have an order. Some will wait for a call, some
  will keep cash for the courier, some will think the site is broken or unsafe and leave. For a shop that prints
  only after payment, this is the whole sale.
- **Pictures:** `before-prepay/checkout.m360.ar.sheet1.png`, `buy-shots/after.m360.ar.1-first-screen.png`,
  `buy-shots/after.m360.ar.3-later-visit.png`, `buy-shots/after.m360.ar.4-invoice.png`.
- **Fix idea** (how the money is taken is the owner's decision and is not invented here; this is only where it
  must show):
  1. In the payment box the customer picks one of the three decided methods (three tappable cards, like the
     delivery cards).
  2. The button says what it does and how much: «ادفع ٦٢٥ ج.م. وأكّد الطلب».
  3. The first line of the next page is the payment's state: received, or still waiting with the one thing to do.
  4. The invoice, the tracking line and the item's state say the same thing as that line.
  5. Until the real step exists, the launch wording should not be switched on as it is: it promises a step the
     pages do not have.
- **Effort:** large (the payment step itself); small for the wording and the status line around it.

### B2 · high · order page · The first screen after ordering answers the wrong question

- **What is wrong:** the thank-you box fills the first screen with the order number, the total, the delivery
  day and "keep this link"; its one coloured button is «ابعت رابط الطلب على واتسابي». Payment comes 2.1 screens
  down, the guarantee 2.3, "save your orders" 2.6. The order number is shown twice within 400 px (box, then the
  page title), the total three times, the delivery day twice.
- **What the customer loses:** under prepayment the first question is "did my money arrive and what happens
  now?". The page makes them scroll three screens and still does not answer it.
- **Pictures:** `buy-shots/after.m360.ar.1-first-screen.png`, `before-prepay/order.m360.ar.sheet1.png`,
  `before-prepay/order.desk.ar.p1.png` (same order on a computer: payment is under the fold there too).
- **Fix idea:** make the box a status card: payment state and amount; "what happens next" in one line (printing,
  then the delivery day); the guarantee in one line with its link. Keep-the-link actions second and quieter. On
  the first visit drop the repeated title and the «اطلبه تاني» button (nobody reorders a minute after ordering).
  Bring «احفظ طلباتك في حساب» up, right under the box.
- **Effort:** medium.

### B3 · high · checkout · The payment box looks like a warning and gives nothing to do

- **What is wrong:** a 2 px red border on a pink fill (`public/css/styles.css:337`), the same colour family as
  the field errors next to it (accent `#ca3d1a`, error `#c62828`, `styles.css:9, 14`). Three lines of text, the
  methods only as words in a sentence, no choice. The order page already uses a calm green box for the same
  subject (`styles.css:343`); checkout does not. The button below says «تأكيد الطلب» with no amount.
- **What the customer loses:** at the one moment they must trust the shop with money, the page shows something
  that looks like an alert and does not show the familiar names (Vodafone Cash, InstaPay, card) as things they
  can pick.
- **Pictures:** `buy-shots/empty-submit.m360.ar.3-at-place-order.png`; next to error fields:
  `buy-shots/empty-submit.m360.ar.5-all-errors.png`.
- **Fix idea:** a neutral box titled «طريقة الدفع» with the three methods as cards; one line «هتدفع ٦٢٥ ج.م.
  دلوقتي، ومفيش حاجة للمندوب»; the guarantee line inside the same box, above the button; amount on the button.
  No invented logos or security badges: names and plain icons only.
- **Effort:** small for the look and wording, medium with the method choice.

### B4 · high · checkout · A mistake costs a trip up and down the page, sometimes three times

- **What is wrong:**
  - Fields are checked only when «تأكيد الطلب» is pressed. A phone number one digit short, or `mona@gmail`,
    gets no message on leaving the field (`buy-shots/bad-phone.m360.ar.json`, `afterBlur: []`; the rule at
    `public/cart.html:1840-1841` re-checks only fields already marked).
  - On pressing, the page jumps 1.6 screens up to the first wrong field. After fixing it the customer scrolls
    1.6 screens back down; the bottom bar is hidden there, so nothing helps them back.
  - With their own design on clothing there are two ticks. Pressing the button asks for the lower one only
    (`cart.html:1855-1863`); after ticking it, a second press asks for the upper one.
- **What the customer loses:** up to three failed presses of the pay button. Each one is a moment to give up.
- **Pictures:** `buy-shots/empty-submit.m360.ar.4-after-empty-press.png`, `buy-shots/bad-phone.m360.ar.1-after-press.png`,
  `buy-shots/own-tshirt.m360.ar.3-pressed-without-ticks.png` (upper tick empty and not marked).
- **Fix idea:** check the phone and the email when the customer leaves the field; mark both ticks at once;
  while any field is wrong keep a bar at the bottom («فاضل: رقم الموبايل» → then «تأكيد الطلب»).
- **Effort:** small.

### B5 · medium · cart and checkout · The bottom bar leaves when it is needed, and the header never does

- **What is wrong:** the bar (total + «كمّل الطلب») hides as soon as any part of the form is on screen
  (`cart.html:2167-2179`). The form is 1,418 px (1.9 screens), so through all the typing there is no total and
  no button. Its button is 100 x 40 px (rule: 44). Meanwhile the header with the six category chips stays stuck
  to the top (110 px, `styles.css:32-36`, `1109-1119`): with the phone's keyboard open that leaves roughly
  330 px of form in view (my estimate, the keyboard cannot be drawn here), and the chips are six ways out of
  checkout.
- **What the customer loses:** sight of what they are paying, a one-tap way to the button, and screen room.
- **Pictures:** `buy-shots/empty-submit.m360.ar.1-cart-open.png` (bar shown), `…2-after-bar-tap.png` (bar gone,
  header still there).
- **Fix idea:** keep the bar through the form; it shows the total and the next thing to do, and becomes the
  order button once the fields are complete; it hides only while the real button is on screen. On this page
  drop the chips row while the form is in view. Make the bar's button 44 px or taller.
- **Effort:** small to medium.

### B6 · medium · checkout, guarantee page · Trust comes last and thin

- **What is wrong:**
  - The guarantee at checkout is one small line under the button, 3.4 screens down; nothing on the cart's first
    screen or in the bar. Tapping it leaves checkout for the guarantee page in the same tab.
  - The guarantee page says "send a photo on WhatsApp or by email (you can reply to the order email)" but shows
    no number and no address; its WhatsApp button appears only if the shop's number is set
    (`public/guarantee.html:90, 99-105`) and it was not in my pictures. Email is optional at checkout, so many
    customers will have no order email to reply to. The page has no way back to the cart or the order.
  - It does not say what happens to the money if the order cannot be printed or is stopped before printing,
    although the shop may ask for changes after payment («فريقنا بيراجع التصميم قبل الطباعة…»,
    `i18n-aftercare.js:50-51`).
  - Nothing on these pages says who is behind the shop. The footer is one line and the owner wants it kept
    that way, so the place for it is the guarantee and privacy pages.
- **What the customer loses:** the reason to believe a prepaid order is safe, at the point of paying, and a
  usable way to claim afterwards.
- **Pictures:** `buy-shots/empty-submit.m360.ar.3-at-place-order.png`, `before-prepay/guarantee.m360.ar.sheet1.png`.
- **Fix idea:** three short points beside the payment box (reprint or refund, your choice; 7 days from
  delivery; no need to send it back), opening the details in place. On the guarantee page: the contact route
  written out, a line on who the shop is (the owner's facts), the answer about money for an order stopped
  before printing (the owner's rule), and a «ارجع لسلتك» button.
- **Effort:** small (needs facts from the owner).

### B7 · medium · cart, checkout · The tick approves a picture that is two screens away and thumb-sized

- **What is wrong:** for the customer's own design the tick «شفت المعاينة ومتأكد إن التصميم زي ما عايزه» sits
  by the button; the preview is at the top of the page at 80 px, repeated at 72 px in the proof card. Even the
  opened proof shows two pictures of about 135 px. This tick is what the guarantee is measured against ("not
  like the design you approved") and why a change of mind is not covered.
- **What the customer loses:** a real last look before paying for something that cannot be returned; later, a
  dispute about what they approved.
- **Pictures:** `buy-shots/own-mug.m360.ar.1-cart.png`, `buy-shots/own-mug.m360.ar.5-proof-open.png`,
  `buy-shots/own-mug.m360.ar.4-tick-details.png`.
- **Fix idea:** put the design's picture next to the tick (one per item), tap to see it full width; make the
  item's own picture larger. Move the colour note's technical wording («RGB») into plain words.
- **Effort:** medium.

### B8 · medium · cart · Each item is heavy, and its buttons are small

- **What is wrong:** one item takes about 425 px (0.57 screen): the item block, then a proof card with the same
  picture and a technical line («طباعة مباشرة على القماش (DTG)», «طباعة سبلميشن», `i18n-proof.js:13, 15`). For
  a ready design the card only says «تصميم جاهز ✓ جاهز للطباعة». The first line of the cart is «مختار ٢ من ٢ ·
  شيل الاختيار من الكل», a rare need in the best spot. Under the items come four lines of grey instructions that
  name «نسخة أخرى», which is hidden inside the ⋯ menu. Tap heights measured on the page: «تعديل التصميم» 33,
  «حذف» 33, «شارك» 33, quantity number 36, «شوف تفاصيل البروفة» 36 px, none extended to 44
  (`buy-shots/measure.m360.ar.json`). «حذف» sits right beside «تعديل التصميم». When the last item is removed,
  the dark "undo" note lands on the dark footer.
- **What the customer loses:** a quick, sure answer to "what am I buying", a full screen of scrolling before the
  form, and safe taps.
- **Pictures:** `before-prepay/cart.m360.ar.sheet1.png`, `buy-shots/cart-item.m360.ar.1-more-menu.png`,
  `buy-shots/cart-item.m360.ar.2-removed-undo.png`.
- **Fix idea:** one larger picture per item; for a ready design fold the proof card into one green line on the
  item; 44 px buttons with «حذف» set apart; one line of help instead of four; the "all items" line smaller.
- **Effort:** medium.

### B9 · medium · computer · The total and the button are off the first screen, beside an empty half page

- **What is wrong:** at 1366 x 800 the form column is 380 px wide and 1,303 px tall; the total is 1.4 screens
  down, the payment box 1.55, the button 1.7 (`buy-shots/desk-errors.desk.ar.json`). There is no bottom bar on
  computers (`cart.html:78-85`), so the first screen shows no total at all. The items column ends after one
  screen and leaves a blank area. The form is "sticky" but taller than the screen, so that does nothing.
- **What the customer loses:** on the screen with the most room, the price and the pay button are hidden.
- **Pictures:** `before-prepay/checkout.desk.ar.p1.png`, `buy-shots/desk-errors.desk.ar.1-first-screen.png`,
  `buy-shots/checkout.desk.en.whole.png`.
- **Fix idea:** items and the delivery form in the wide column; a short summary (sums, payment, button,
  guarantee) in the narrow one, short enough to stay on screen.
- **Effort:** medium.

### B10 · medium · account page, order page · Creating an account: errors flash and vanish

- **What is wrong:** pressing «اعمل حسابي» with a mistake shows a red note that covers the button for a few
  seconds and goes; no field is marked; one mistake at a time (a short phone number is reported, the 3-letter
  password next to it is not, until the next press). On a computer the note appears at the bottom of the
  window, far from the form. No way to see the password being typed. The "forgot password" view leaves neither
  tab selected. Two words for one thing: «كلمة المرور» on the account page, «كلمة سر» in "save your orders"
  (`i18n.js:407-408` against `1339-1340`). The best offer («احفظ طلباتك في حساب»: only a password to type) is
  the last thing on the order page, folded.
- **What the customer loses:** a quick account, which is their safe way back to a prepaid order.
- **Pictures:** `buy-shots/signup.m360.ar.2-pressed-empty.png`, `…3-wrong-values.png`, `…5-forgot.png`,
  `buy-shots/signup.desk.ar.3-wrong-values.png`, `buy-shots/after.m360.ar.2-save-in-account-open.png`.
- **Fix idea:** the same under-the-field messages as checkout; a show/hide eye on passwords; one word for
  password; the offer moved up (see B2).
- **Effort:** small to medium.

### B11 · medium · checkout · Ways out and mixed signals between the total and the pay button

- **What is wrong:** «فاضل ٩٥٠ ج.م. وياخد طلبك شحن مجاني» with its bar and the link «ضيف منتج تاني ‹» sits
  between the total and the payment box; the bar is almost the same red as the errors; 950 more on a 550 cart is not a
  nudge most will take. The discount code link sits between the address and the delivery cards, far from the
  sums it changes. Express costs "175" on its card and "75 + 100" in the sums. The bottom bar's «الإجمالي» does
  not say it includes shipping.
- **What the customer loses:** a straight line from total to payment; a moment of "why 625?".
- **Pictures:** `buy-shots/coupon.m360.ar.4-pay-and-place.png`, `buy-shots/coupon.m360.ar.5-whole.png`.
- **Fix idea:** move the free-shipping line up to the items; put the discount code with the sums; say «الإجمالي
  بالشحن» in the bar; one way of showing the express price.
- **Effort:** small.

### B12 · low to medium · checkout form · Small frictions in the fields

- Inputs are 40 px tall (rule: 44); the governorate list is 48 px next to a 40 px city field, so the pair looks
  uneven (`buy-shots/empty-submit.m360.ar.5-all-errors.png`). The error under the half-width city field wraps
  onto two lines.
- A guest's details are kept for this tab only (`cart.html:1963-1972`): closing the tab means typing all again.
- The form opens with «عندك حساب؟ سجّل دخول عشان تتابع طلباتك», a way out before the first field.
- Email is "optional", yet it is the only channel the pages name for updates and proofs to approve
  (`i18n.js:1297`). The pages name no other. Worth one honest line on what a customer without email gets.
- Phone example is left-aligned in a right-to-left form (`buy-shots/empty-submit.m360.ar.2-after-bar-tap.png`).
- **Fix idea:** 48 px fields of one height; the sign-in line smaller and after the title; keeping a guest's
  details on the phone is the owner's call (privacy). **Effort:** small.

### B13 · low to medium · order not found, page not found · A lost link is a dead end

- **What is wrong:** an order address that does not open says «الطلب ده مش موجود» with one button, «العودة
  للمتجر» (`public/order.html:321`). The shop does keep "orders from this device" on the account page and the
  empty cart, but this page does not point there. The page-not-found card is fine but has the same single exit.
- **What the customer loses:** after paying in advance, "your order does not exist" with no next step.
- **Pictures:** `buy-shots/pages.m360.ar.order-missing.png`, `buy-shots/after.m360.ar.5-account-guest.png`.
- **Fix idea:** first button «طلباتي» (the account page), then the shop. **Effort:** small.

### B14 · low · privacy, rights · Nothing about payment data; questions go to the takedown form

- The privacy page lists what is collected and who sees it, with no word on payment (`i18n.js:457, 465`).
  With card and wallet payments at launch it needs one paragraph, from the owner's facts.
- "Questions about your data: use the form at ebda3.me/rights or message us on WhatsApp" (`i18n.js:471`): the
  address is plain text, not a link; no number is shown; and the form it points to is the rights-holders'
  takedown form (`buy-shots/pages.m360.ar.rights.png`), with fields like "rights holder (brand, club, artist)".
- **Pictures:** `buy-shots/pages.m360.ar.privacy.png`. **Effort:** small.

### B15 · low · Arabic wording and right-to-left

- «✓ وافقت عليها يوم … (النسخة ١)» on the order page for a ready design the customer never ticked
  (`buy-shots/after.m360.ar.3-later-visit.png`, `i18n-proof.js:157`).
- Standard-Arabic words inside an Egyptian page: «البريد الإلكتروني» at checkout but «الإيميل» elsewhere
  (`i18n.js:1218` / `410`); «اختر…» in the governorate list but «اختار المحافظة» in its error (`1220` / `1294`);
  «العودة للمتجر» but «روح للمتجر» (`1366` / `388`); «لم يُدفع بعد» on the invoice.
- The phone error gives its example in Arabic digits (٠١٠١٢٣٤٥٦٧٨) while the field's own example and what the
  keypad types are 0101… (`buy-shots/bad-phone.m360.ar.1-after-press.png`).
- Mirroring is right everywhere I looked; no sideways scroll in any picture.
- **Effort:** small.

### B16 · low · English

- Same gaps as Arabic: "Pay when you order" above "Place order", then "Payment in advance: EGP 325" and an
  invoice "Not paid yet" (`before-prepay/checkout.m360.en.sheet1.png`, `buy-shots/after.m360.en.4-invoice.png`).
- A long name pushes its price to a line of its own ("Canvas Tote Bag / EGP 300") while the next item keeps
  it beside the name (`buy-shots/empty-submit.m360.en.5-all-errors.png`).
- The help text says "Duplicate", which is inside the ⋯ menu; "Your proof" heads a ready design the customer
  did not make; "Every piece was printed just for you" on a new order's invoice.
- **Effort:** small.

---

## 3. What works well and should be kept

- Cart and checkout on one page, no account needed, five required fields.
- Field errors: under the field, in friendly Egyptian Arabic, first wrong field focused, cleared once fixed
  (`buy-shots/empty-submit.m360.ar.5-all-errors.png`). Phone accepts Arabic digits and +20 (`cart.html:1790-1798`).
- Delivery cards: the whole card is the tap area, a real date, the full price on the card.
- Shipping is known before any address is typed; the button counts what is ordered («منتجين»).
- Discount code folded away until wanted, with its message in place.
- Ready designs need no tick; own designs need one, next to the button, with a clear "tick this first".
- "Undo" after removing; "save for later"; typed details survive a trip to the editor and back.
- Thank-you box: order number, total and delivery day together; the order is remembered on the device and
  listed on the account page and the empty cart («طلبات من الجهاز ده»).
- Tracking with one plain "now" sentence; "save your orders" asks for a password only.
- Guarantee page: short, plain, what is covered, how long, how, no sending back.
- No «محل» anywhere in these pages; no cash-on-delivery text left in the launch version; no sideways scroll.

---

## 4. Top 5 opportunities

1. Give prepayment a real place in the flow: choose a method in the payment box, a button that says "pay" with
   the amount, and one agreed payment status on the order page, tracking and invoice. Effort: large (small for
   the wording alone).
2. Rebuild the order page's first screen as a status card: payment, what happens next, delivery day, guarantee,
   then "save your orders". Effort: medium.
3. One bottom bar for the whole checkout (total + next step) plus checks on leaving a field and both ticks
   asked at once. Effort: small to medium.
4. Lighter, clearer cart items: one larger picture, ready-design proof as one line, 44 px buttons, and the
   approval tick shown with the picture it approves. Effort: medium.
5. Put trust where the money is: guarantee in three points beside the payment box, and a guarantee page with a
   written contact route, who the shop is, and a way back to the cart. Effort: small.
