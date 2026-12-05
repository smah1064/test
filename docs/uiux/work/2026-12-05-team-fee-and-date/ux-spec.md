# UX spec: the team's fee in the admin panel, and the checkout's delivery words for a team item (#306, second sheet)

UX designer, 5 Dec 2026. Reading and writing only. Source: `brief.md` (Management: the fee is EGP 50, changeable from the admin panel; F8: the date counts from her approval). Two screens, not a feature. Management's "B": no extra days for gloss anywhere. The delivery options' own times (standard, express) are the site's and stay.

---

## Picture 1: the fee in «إعدادات التوصيل والدفع»

### Users
Finance and Management open Accounts (`accounts.view`, roles.js:294). Both may change it (`costs.edit`, roles.js:20, :73); Management saves at once, a Finance member's change waits for Management (`approve: true`, roles.js:295). Others who may see Accounts see the number and cannot change it. Mostly on a computer; the page also works on a phone, so 360 px is drawn.

### Where it sits, and why
**A small form of its own, copying the delivery-prices form** (`public/admin.html:430-435`, `admin-accounts.js:861-899`, route `src/app.js:10835-10848`, roles `src/roles.js:294-295`), placed right under it in the same section. Why:
- The fee is **one flat amount**, not a number per product. The product table's columns (`KEYS`, admin-accounts.js:471-479) are per product, and each needs its own `has(p)` rule; a column that is the same on every row would be noise on a table that already has seven columns.
- The delivery form already has everything needed: a labelled box (`data-num data-need data-min`), one save button, «ابعت للموافقة» for a member, a waiting line with «اسحب الطلب», a zero check, a toast, the one-line change in the activity log (the route's `res.locals.summary`, app.js:10843, is the mechanism that already exists; nothing is added to it).
- Nothing new is drawn: same card, same label-over-box, same button.
It needs one more setting and one more pair of routes (GET and PUT, copies of `/api/admin/delivery-prices`), not a new component.

### One fee or one per product (Management, Q1)
**One fee for all products** (recommend yes). Two products take gloss now, and the fee pays for staff time, which is the same work on either. If it ever must differ, a per-product column can be added then.

### Wording
| Key | English | Arabic |
|---|---|---|
| `gfee.title` | The team's gloss work | شغل فريقنا في اللمعة |
| `gfee.help` | Shown to the customer on “Let our team place the gloss”. One amount per item, whatever the quantity or the number of sides. | بيظهر للعميل على اختيار «سيب فريقنا يحط اللمعة». مبلغ واحد للقطعة الواحدة، من غير علاقة بالكمية أو عدد الأوجه. |
| `gfee.helpTeam` | …(same) A change from you waits for Management's approval. | …(نفسه) أي تغيير منك بيستنى موافقة الإدارة. |
| `gfee.label` | Fee for placing the gloss (EGP) | أجر وضع اللمعة (ج.م) |
| `gfee.empty` | Type the fee (0 if there is none) | اكتب الأجر (٠ لو مفيش) |
| `gfee.saved` | The fee is saved: the site uses it now. | اتحفظ الأجر، والموقع بيستخدمه دلوقتي. |
| `gfee.zeroTitle` | Make the team's gloss work free? | شغل فريقنا في اللمعة يبقى ببلاش؟ |
| `gfee.zeroNote` | The fee is 0: customers pay nothing for our team's time. | الأجر مكتوب فيه صفر: العميل مش هيدفع حاجة مقابل وقت فريقنا. |
| `gfee.zeroOk` | Save: it is free | احفظ وهو ببلاش |
| `gfee.waiting` | A change waits for Management: {what} | فيه تغيير مستني موافقة الإدارة: {what} |
| `gfee.log` (activity line, same mechanism as :10843) | Gloss fee: EGP {old} → EGP {new} | أجر اللمعة: {old} ج.م. ← {new} ج.م. |

Reused as they are: `acc.save` / `acc.send` (i18n-admin-accounts.js:117-119), `acc.wd.btn` (:153), `num.bad`, `num.min` (i18n.js:1592-1597). The first number is the default **EGP 50**, shown before anything is saved (the way `defaults` are returned for delivery, app.js:10835).

### States
| State | What is shown |
|---|---|
| Never saved | Box holds ٥٠ (the default); button «حفظ» |
| Empty | Box empty, red message `gfee.empty` under it; nothing sent |
| Zero | Allowed, but asked first (`H.ask`, as `acc.dlv.zeroTitle`, admin-accounts.js:880): `gfee.zeroTitle`, `gfee.zeroNote`, buttons `gfee.zeroOk` / «إلغاء» (the dialog's default, as the delivery zero dialog) |
| Negative or not a number | Existing messages (`num.min` «اكتب ٠ أو أكتر» / `num.bad`); no request. The server refuses too (400 with the field, like `cleanDeliveryPrices`, app.js:10825) |
| Saved by Management | Toast `gfee.saved`; box shows the saved value |
| Member with `costs.edit` | Button «ابعت للموافقة»; `gfee.helpTeam`; after sending the waiting line `gfee.waiting` with «اسحب الطلب» |
| May see, not change | Box disabled, no button, `gfee.help` only |
| Loading / offline | Box empty and disabled until loaded; failed save shows the usual red toast; typed value stays |

### What the customer sees after a change, and carts that hold the old fee
- The chip «سيب فريقنا يحط اللمعة +٥٠ ج.م.» reads the saved fee, so a customer opening the editor after the change sees the new number. No new screen.
- **A cart that holds the old fee follows what the site does for every price change:** the cart asks the server for today's prices and takes them (`public/cart.html:918-928`, `:1684-1692`); if the total changes at the moment she orders, the order is stopped with «الأسعار اتحدّثت لأسعار النهارده.» and she checks the new total and presses again (`cart.html:1992`, `:2026`; `cart.pricesUpdated` i18n.js:373; server `priceChanged`, src/i18n.js:45). Nothing new. An order already placed keeps the fee it was placed with.

### Frames (Arabic and English twins)
| # | Width | Frame |
|---|---|---|
| p1a | 1366 | BEFORE: Accounts → «إعدادات التوصيل والدفع», delivery form only |
| p1b | 1366 | AFTER: new card under it, Management, box ٥٠, «حفظ» |
| p1c | 1366 | AFTER, Finance: «ابعت للموافقة», then the waiting line with «اسحب الطلب»; and a view-only member (disabled, no button) |
| p1d | 1366 | Errors: empty, negative (`num.min`), and the zero dialog |
| p1e | 360 | AFTER: the card on a phone (Management) |
Any earlier picture that shows the team fee as +١٠٠ ج.م. / +EGP 100 changes to ٥٠ and its totals (t01, t02, t04 and the cart line).

---

## Picture 2: the checkout's delivery words for a cart with a team item

### What exists
- Each delivery choice shows its own time and a line `delivery.by` «الاستلام المتوقع: {date}» filled from the quote (`cart.html:240-244`, `:1489-1491`; i18n.js:1316). For a team item that date is untrue.
- The site already has the pattern "counted from something else": an unpaid order shows «خلال {days} من تأكيد الدفع» instead of a date (`delivery.afterPayment`, i18n.js:2067; order.html:443-444; order data `{ by: null, afterPayment: true }`, app.js:541; email `deliveryAfterPay`, notify.js:97, :121, :206-210). The team variant copies it, with "approval of the proof" in place of "confirmed payment". It is one delivery per order (`order.delivery`), not per item.

### The words on each delivery choice (cart has a team item)
The choice's own title and time stay: «عادي · خلال ٥ أيام عمل», «⚡ سريع · خلال يومين عمل», and their fees. Only the date line changes:

| Key | English | Arabic |
|---|---|---|
| `delivery.byApproval` (replaces `delivery.by` on both choices) | Counted from the day you approve the gloss proof | بتتحسب من يوم ما توافق على بروفة اللمعة |
| `delivery.afterApproval` (replaces `delivery.line` in the summary; copy of `delivery.afterPayment`) | {speed} delivery: within {days} of your approval of the gloss proof | توصيل {speed}: خلال {days} من موافقتك على بروفة اللمعة |
| `delivery.mixedHint` (mixed cart only, under the choices) | Your whole order ships together, after you approve the gloss proof. Want the other items sooner? Order them separately. | طلبك كله بيتشحن مع بعض بعد ما توافق على بروفة اللمعة. عايز الحاجات التانية توصل قبل كده؟ اطلبها في طلب لوحده. |

No days are added for gloss; «خلال ٥ أيام عمل» is the site's standard time, now counted from her approval.

### The mixed cart (Management, Q2)
One rule: **the whole order counts from her approval of the gloss proof, and ships together.** The order has one delivery (app.js:541), one parcel and one fee, and the dispatch screen packs per order. Splitting would mean two deliveries and two fees. The hint tells her how to get the others sooner. Only ticked items count: unticking the team item brings the normal dates back at once (cart ticks, `chosen()`, cart.html).

### The email
In place of the date, one line (copy of `deliveryAfterPay`):
- Arabic: «توصيل عادي خلال ٥ أيام عمل من موافقتك على بروفة اللمعة» (express: «⚡ توصيل سريع خلال يومين عمل من موافقتك على بروفة اللمعة»).
- English: “Standard delivery within 5 business days of your approval of the gloss proof” (express: “⚡ Express delivery within 2 business days of your approval of the gloss proof”).
Key `mail.deliveryAfterApproval`, with the same Arabic count forms as `deliveryAfterPay`. It wins over «من تأكيد الدفع» for these orders (she pays first, then approves). Payment stays in advance; nothing here says otherwise. Her order page shows no date before approval (T3, already drawn); after approval it shows the date as usual.

### States
| State | Choices show |
|---|---|
| Normal cart | Date line as today |
| Team item only | `delivery.byApproval` on both choices; summary `delivery.afterApproval` |
| Mixed (team item ticked) | Same, plus `delivery.mixedHint` |
| Team item unticked | Normal dates |
| Express chosen | Same words; the express fee as today |
| Quote loading or failed | The approval line needs no quote and shows at once; fees follow the existing loading/error behaviour |
| Phone set to dark | Page stays light (no change) |

### Frames (Arabic and English, 360)
| # | Frame |
|---|---|
| p2a | BEFORE: delivery choices with «الاستلام المتوقع: {date}» |
| p2b | AFTER: team item only, standard chosen |
| p2c | AFTER: mixed cart, express chosen, with the hint |
| p2d | The email's delivery line (as a block of the email, 360) |

---

## Questions for Management (yes or no)
1. **One team fee for all products, not one per product?** Recommend yes.
2. **A cart that mixes a team item with ordinary items: the whole order counts from her approval and ships together** (with the hint to order the rest separately)? Recommend yes.
3. **Saving a fee of 0 asks first** (like "free delivery")? Recommend yes.
4. **Finance may send a change of the fee for approval; Management saves it at once** (as delivery prices today)? Recommend yes.

## Keys (summary)
`gfee.title`, `gfee.help`, `gfee.helpTeam`, `gfee.label`, `gfee.empty`, `gfee.saved`, `gfee.zeroTitle`, `gfee.zeroNote`, `gfee.zeroOk`, `gfee.waiting`, `gfee.log`; `delivery.byApproval`, `delivery.afterApproval`, `delivery.mixedHint`, `mail.deliveryAfterApproval`. Server: a setting `glossTeamFee` (default 50) with GET and PUT routes copied from delivery prices; `afterApproval: true` on the order's delivery for such orders.

## What I checked
`public/admin.html:430-435`; `public/js/admin-accounts.js:469-479`, `:861-899`; `src/app.js:10765-10813`, `:10825-10848`, `:541`; `src/roles.js:20`, `:73`, `:289-295`; `public/js/i18n.js:373`, `:1316`, `:1592-1597`, `:1650-1658`, `:2067`; `public/js/i18n-admin-accounts.js:117-167`; `public/cart.html:240-244`, `:918-928`, `:1487-1491`, `:1684-1692`, `:1992`, `:2026`; `public/order.html:443-444`; `src/notify.js:97`, `:121`, `:202-210`; `src/i18n.js:45`. Not verified: that the dispatch screen packs one parcel per order; that the editor's chip reads a setting at load.

---

## Changes after the drawing (5 Dec)

1. **The tab.** The delivery-prices form is in Accounts → «إعدادات التوصيل والدفع» (`acc.settings`, i18n-admin-accounts.js:16; section `#acc-settings` holding `#acc-dlv`, public/admin.html:426-429). Every "الأسعار والتكاليف" for the fee above now reads «إعدادات التوصيل والدفع». That tab is where the fee is built; the product table's tab is not touched. (A member without the full tab sees it as `acc.settingsTeam` «أسعار التوصيل», :17; the fee card shows there too.)
2. **Two wordings, checked against the delivery form.**
   - Zero dialog, second button: the delivery zero dialog passes no `cancel` text (admin-accounts.js:895), so the dialog's default shows: **«إلغاء» / "Cancel"** (`me.cancel`, i18n-admin-roles.js:27; admin.js:3152). **Not «سيبه» / "Leave it".** Use «إلغاء» / "Cancel". First button stays `gfee.zeroOk`.
   - Activity line: the delivery route writes `Delivery prices: delivery 50 → 60` / `أسعار التوصيل: التوصيل ٥٠ ← ٦٠` with money in the site's format (`moneyIn`, app.js:10838-10843). Same pattern for the fee: **«أجر اللمعة: ٥٠ ج.م. ← ٦٠ ج.م.» / "Gloss fee: EGP 50 → EGP 60"** (the money written on both sides, as `moneyIn` does). The table's `gfee.log` is corrected.
3. **Layout.** The fee card is stacked under the delivery-prices card in the same column: **one wrapper `<div>` around the two cards inside `.acc-two`** (so the grid still has two children: that wrapper and the payment card), not a third grid child. For Finance (no payment card) the wrapper is simply the first column.
4. **"Too big"** row removed: no upper limit is built from this sheet. The box checks only empty, not a number, and below 0.
