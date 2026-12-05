Build note for #306: the team's gloss fee in the dashboard, and the checkout's delivery line for a team item (owner's yes, 5 Dec)

**For the main chat.** None of this is in the editor's own files: `public/cart.html`, `public/js/i18n.js`, `public/js/admin-accounts.js`, `public/admin.html`, `src/app.js`, `src/roles.js`, `src/notify.js` are the main chat's or shared (`docs/handoff/editor.md`). It adds to the second gloss build file (`../2026-12-05-raised-gloss/handoff-2.md`) and fills two of its "Not in this file (picture first)" lines: the dashboard field for the team's fee, and the checkout line for F8. Code read at `d0ec0fbe` merged into `uiux/design-work` (now `fc2767d0`); M7 and M9 as the main chat built them (commit `9b7ac213`, its note on #306).

## What Management approved

On 5 Dec 2026, to the sheet of two pictures (P1, P2) and four questions (Q1 to Q4), each recommended yes, his answer word for word: "Yes for all". Asked "Send it to the main chat?", his answer: "Yes for 1 and 2" (5 Dec).

| Card | Approved |
|---|---|
| P1 | The fee is changed in Accounts → «إعدادات التوصيل والدفع», a small form stacked under «أسعار التوصيل للعملاء» |
| P2 | At checkout a team item's date reads «بتتحسب من يوم ما توافق على بروفة اللمعة» |
| Q1 | One fee for all products |
| Q2 | A cart with a team item and other things ships together, counted from her approval of the gloss proof |
| Q3 | Saving a fee of 0 asks first |
| Q4 | A Finance member's change waits for Management's approval; Management's change saves at once |

Order of authority: this file > `cards.md` > `rulings.md` > `ux-spec.md` (its "Changes after the drawing" wins) > `ds-check.md` > `qa-verdict.md`.

## Pictures (in `img/`, `-ar-` and `-en-` twins)

| Picture | Shows |
|---|---|
| `p1a-before` (1366) | BEFORE: the tab today, no fee |
| `p1b-stacked` (1366) | AFTER: the fee card under the delivery card, Management, ٥٠, «حفظ», toast `gfee.saved`. (`p1b-after`, the grid version, is **not** approved) |
| `p1c-finance-send` · `p1c-finance-waiting` · `p1c-view-only` (1366) | Finance sends 60; the waiting line with «اسحب الطلب»; someone who may only look (disabled, no button) |
| `p1d-empty` · `p1d-negative` · `p1d-zero` (1366) | empty box; a negative number; the zero dialog |
| `p1e-phone` (360) | the card on a phone, under the delivery card, above the payment card, full-width button |
| `p2a-before` (360) | BEFORE: «الاستلام المتوقع: …» |
| `p2b-team-only` (360) | AFTER: only a team item; standard chosen |
| `p2c-mixed` (360) | AFTER: a team item and another card, express, with the hint |
| `p2d-email` · `p2d-email-express` (360) | the order email's delivery line |

## P1: the fee's form

**Place.** Accounts → «إعدادات التوصيل والدفع» (`acc.settings`, `public/js/i18n-admin-accounts.js:16`; a member without the full tab sees «أسعار التوصيل», `acc.settingsTeam`, :17, and the fee card shows there too). In `public/admin.html:427-437` (`#acc-settings` > `.acc-two` > `#acc-dlv`, then `#acc-pay`): wrap `#acc-dlv` and the new form in **one `<div>`**, so `.acc-two` keeps two children (that column and the payment card). For Finance (no payment card) the wrapper is the only column. On a phone the order is delivery card, fee card, payment card.

**It copies the delivery-prices form** in every part:
- Markup: the `<form class="na-card na-form">` of `admin.html:429-435` (title, help line, a wait slot, one labelled box `data-num data-need data-min="0"`, `.acc-form-end` with one button).
- Client: `renderSettings` and `saveDelivery` in `public/js/admin-accounts.js:863-906` (help line by `owner()`, button `acc.save` / `acc.send`, disabled without `costs.edit`, the waiting line with «اسحب الطلب», `H.checkNum`, the zero `H.ask`, toast, `H.sentForApproval`); the load at `:171`; the waiting map at `:96`.
- Server: copies of `GET` and `PUT /api/admin/delivery-prices` (`src/app.js:10893-10907`), e.g. `/api/admin/gloss-team-fee`; roles copied from `src/roles.js:294-295` (`accounts.view` to see; `costs.edit`, `approve: true` to change), label «أجر اللمعة» / "Gloss fee"; the approval hooks beside the delivery ones (`app.js:8382` value before, `:8668` summary, `:8902` check); the route name beside `'delivery-prices'` at `app.js:668`.

**Q1, one field and today's store.** The main chat stores the fee per product: `glossTeamFee: GLOSS_TEAM_FEE` (50) on `bizcards` and `foldedcards` (`src/products.js:1084`, `:1096`, `:2156`), read with `glossTeamFee(product)` (`:4153`), and Management's amount in `store.db.glossTeamFees[productId]` laid over it in `syncCatalog` (`src/app.js:974-981`). Keep that. The one field maps onto it:
- `PUT` writes the **same amount** into `glossTeamFees[id]` for **every product that has a default** (`glossTeamFeeDefault`, today the two), then runs `syncCatalog` so the shop uses it at once.
- `GET` returns that one amount (`{ fee, saved, default: 50 }`); with nothing saved it returns 50. If the stored amounts ever differ, show the first product's; saving makes them equal.
- The PUT also keeps the amount as one stored value (`store.db.glossTeamFee`); `syncCatalog` gives it to every product with a default and no amount of its own, so a product that takes gloss later gets it with no new save.
- Note: the comment at `src/products.js:1080-1082` still says the amount is stored in `pricing[productId].glossTeamFee` (`accounting.applyPricing`); the code reads `glossTeamFees`. Correct the comment.

**Q3.** Empty → `gfee.empty`, nothing sent. Not a number → `num.bad`; below 0 → `num.min` («اكتب ٠ أو أكتر»); nothing sent. 0 → asked first with `H.ask` (as `acc.dlv.zeroTitle`, `admin-accounts.js:897`): `gfee.zeroTitle`, `gfee.zeroNote`, buttons `gfee.zeroOk` and «إلغاء» (the dialog's default, no `cancel` text passed). The server refuses an empty, negative or non-number value with today's `badCost` (`src/i18n.js:47`). **No upper limit** (not drawn).

**Q4.** Management saves at once: toast `gfee.saved`, the box shows the saved value. A Finance member (`costs.edit` without Management) sees `gfee.helpTeam` and «ابعت للموافقة»; after sending, the wait slot shows `gfee.waiting` with «اسحب الطلب» (`acc.wd.btn`); Management approves it in «الموافقات» like a delivery-price change. Someone with `accounts.view` only: box disabled, no button, `gfee.help`.

**After a change.** The editor's chip «سيب فريقنا يحط اللمعة +{fee}» reads `product.glossTeamFee`, so it shows the new amount. A cart holding the old fee is repriced as for every price change, with today's «الأسعار اتحدّثت لأسعار النهارده.» (`cart.pricesUpdated`, `i18n.js:373`; shown at `cart.html:1721`; the stop at «تأكيد الطلب» (`checkout.place`) at `:1992`). An order already placed keeps its fee. Each change is one line in the activity log, through `res.locals.summary` as at `app.js:10904`: `gfee.log`.

## P2: the checkout, the mixed cart, the email

A cart "has a team item" when a **ticked** item (`chosen()`) carries the team choice (a design with `glossTeam.sides` not empty, the field the main chat named on #306). Unticking it brings today's dates back at once.

**Delivery choices** (`public/cart.html:237-245`, filled at `:1489-1491`): titles, times and fees stay («عادي · خلال ٥ أيام عمل» ٧٥ ج.م., «⚡ سريع · خلال يومين عمل» ١٧٥ ج.م.). Only the line `#dlv-by-standard` / `#dlv-by-express` changes: `delivery.byApproval` in place of `delivery.by` («الاستلام المتوقع: {date}»), on both choices. It needs no quote, so it shows at once.

**Mixed cart (Q2):** the same, plus `delivery.mixedHint` as a `.muted.small` line under the two choices and above «أيام العمل: من الأحد للخميس.» (`cart.html:245`). One order, one delivery, one shipping fee: nothing is split. The summary rows stay as today (المجموع الفرعي, الشحن, التوصيل السريع, الإجمالي; p2b: 150 + 180 + 50 = 380, with 75 shipping 455; p2c: 530 + 75 + 100 = 705; p2d express email: 380 + 175 = 555).

**Order email** (`src/notify.js`): the totals stay as built today, with one shipping row and express folded into it: «الشحن (⚡ توصيل سريع)» ١٧٥ ج.م. (`:285`). Only the line under the totals (`:288`, «🚚 …» from `deliveryText`, `:206-211`) changes: for an order with a team item, `deliveryAfterApproval(d)` in place of `deliveryAfterPay` / `deliveryLine`, in the customer's order email: the HTML (`:288`) and the plain text (`:307` when it is not `forAdmin`), whether it is paid or not (she pays first, then approves). The staff's WhatsApp (`:245`) and the staff copy of the text (`:307` with `forAdmin`) stay as today: «موافقتك» is the customer's word. Do not change `deliveryText` for them. Add it beside `deliveryAfterPay` in both languages (`:97`, `:121`), with the same Arabic counts (`arCount`).
- Standard: «🚚 توصيل عادي خلال ٥ أيام عمل من موافقتك على بروفة اللمعة» / "🚚 Standard delivery within 5 business days of your approval of the gloss proof".
- Express: «🚚 ⚡ توصيل سريع خلال يومين عمل من موافقتك على بروفة اللمعة» / "🚚 ⚡ Express delivery within 2 business days of your approval of the gloss proof".

**Server.** The order's delivery carries `afterApproval: true` and no `by` for such orders (as `afterPayment`, `app.js:554`). Both places that set `by` leave it out for a team order: placing the order (`app.js:5106`) and confirmed payment (`app.js:5415`, `fromPayment`). The order page keeps today's `delivery.afterPayment` text (`order.html:443`) until its own build; at her approval (or the staff approval for her) `by` is set from that moment with today's days (`deliveryFor`). No days are added for gloss. This replaces the main chat's answers 4 and 5 ("nothing new at checkout", "emails as today") now that P2 is approved.

## Wording (only words on the approved pictures)

| Key | English | Arabic |
|---|---|---|
| `gfee.title` | The team's gloss work | شغل فريقنا في اللمعة |
| `gfee.help` | Shown to the customer on “Let our team place the gloss”. One amount per item, whatever the quantity or the number of sides. | بيظهر للعميل على اختيار «سيب فريقنا يحط اللمعة». مبلغ واحد للقطعة الواحدة، من غير علاقة بالكمية أو عدد الأوجه. |
| `gfee.helpTeam` | Shown to the customer on “Let our team place the gloss”. One amount per item, whatever the quantity or the number of sides. A change from you waits for Management's approval. | بيظهر للعميل على اختيار «سيب فريقنا يحط اللمعة». مبلغ واحد للقطعة الواحدة، من غير علاقة بالكمية أو عدد الأوجه. أي تغيير منك بيستنى موافقة الإدارة. |
| `gfee.label` | Fee for placing the gloss (EGP) | أجر وضع اللمعة (ج.م) |
| `gfee.empty` | Type the fee (0 if there is none) | اكتب الأجر (٠ لو مفيش) |
| `gfee.saved` | The fee is saved: the site uses it now. | اتحفظ الأجر، والموقع بيستخدمه دلوقتي. |
| `gfee.zeroTitle` | Make the team's gloss work free? | شغل فريقنا في اللمعة يبقى ببلاش؟ |
| `gfee.zeroNote` | The fee is 0: customers pay nothing for our team's time. | الأجر مكتوب فيه صفر: العميل مش هيدفع حاجة مقابل وقت فريقنا. |
| `gfee.zeroOk` | Save: it is free | احفظ وهو ببلاش |
| `gfee.waiting` | A change waits for Management: {what} | فيه تغيير مستني موافقة الإدارة: {what} |
| `gfee.log` (server text with `enAr`: the activity line at `app.js:10904`, and the approval's summary at `:8668` that the waiting line shows as `{what}`; the old amount comes from `:8382`) | Gloss fee: EGP {old} → EGP {new} | أجر اللمعة: {old} ج.م. ← {new} ج.م. |
| `delivery.byApproval` | Counted from the day you approve the gloss proof | بتتحسب من يوم ما توافق على بروفة اللمعة |
| `delivery.mixedHint` | Your whole order ships together, after you approve the gloss proof. Want the other items sooner? Order them separately. | طلبك كله بيتشحن مع بعض بعد ما توافق على بروفة اللمعة. عايز الحاجات التانية توصل قبل كده؟ اطلبها في طلب لوحده. |
| `deliveryAfterApproval` (notify.js, both languages) | {Standard / ⚡ Express} delivery within {n} business days of your approval of the gloss proof | {توصيل عادي / ⚡ توصيل سريع} خلال {n} عمل من موافقتك على بروفة اللمعة |

Reused as they are: `acc.save` «حفظ», `acc.send` «ابعت للموافقة», `acc.wd.btn` «اسحب الطلب» (`i18n-admin-accounts.js:117`, `:119`, `:153`); `me.cancel` «إلغاء»; `num.bad`, `num.min` (`i18n.js:1592-1594`); `cart.pricesUpdated`; `badCost`. Money in the site's format (`moneyIn` on the server, `POD.money` in the page), Arabic digits in Arabic.

## States

| State | Shows |
|---|---|
| Never saved | box ٥٠ (the default), «حفظ» |
| Saved (Management) | toast `gfee.saved`; box keeps the value |
| Sent (Finance) | «ابعت للموافقة»; then `gfee.waiting` «أجر اللمعة: ٥٠ ج.م. ← ٦٠ ج.م.» with «اسحب الطلب» |
| View only | box disabled, no button, `gfee.help` |
| Empty / negative / not a number | red ring and the box's message; nothing sent |
| Zero | the dialog; «إلغاء» sends nothing |
| Phone (360) | one column: delivery, fee, payment; full-width button |
| Loading / failed save | box disabled until loaded; today's red toast; the typed value stays |
| Checkout: team item only / mixed / team item unticked / express | `delivery.byApproval` / plus `delivery.mixedHint` / today's dates / same words, express fee as today |

## What to test

1. Management saves 60: the toast; the editor's chip and a new quote show +٦٠; both products read 60 (`glossTeamFees.bizcards` and `.foldedcards`).
2. A cart priced at 50, the fee changed to 60, then «تأكيد الطلب»: stopped with «الأسعار اتحدّثت لأسعار النهارده.»; a placed order keeps 50.
3. Finance sends 60: waiting line with the old and new amounts; «اسحب الطلب» removes it; Management's approval applies it and writes `gfee.log`.
4. A role with `accounts.view` only: disabled, no button; the server refuses its PUT.
5. Empty, `-5`, `abc`: no request; the same values sent by hand get 400 `badCost`. `0`: the dialog; «إلغاء» sends nothing; «احفظ وهو ببلاش» saves 0 and the site uses 0 (how the chip reads at 0 is not drawn).
6. Arabic and English, 1366 and 360: the card under the delivery card, above the payment card on a phone; no sideways scroll.
7. Checkout with only a team item, a mixed cart, then unticking the team item; standard and express.
8. Order email (and the plain-text email) for a team order, standard and express, Arabic and English: one shipping row, the approval line; an order without a team item unchanged.
9. Gloss switched off: the fee card still shows (no picture hides it) and saves; customers see no team choice, so no checkout line changes.

## The payment-confirmed email for a team order (Management's yes, 5 Dec)

Asked with "send it?": "The "payment confirmed" email for a team order: use the same line there?" His answer, word for word: "Yes for 1 and 2".

- The payment-confirmed email (`notify.js:850`) for a team order uses the same approved line as the order email (`deliveryAfterApproval`, the words on `p2d-email` and `p2d-email-express`). Today's text would say "of confirmed payment", which is untrue for a team order.
- Nothing else in that email changes.

## Not in this file (picture first)

- An upper limit for the fee and its message (ruling 3).
- The summary line `delivery.afterApproval` from `ux-spec.md`: the checkout has no summary line for it (`delivery.line` is not used in `cart.html`), and it is on no picture.
- The order page's date before and after her approval (already approved in the second sheet's T3).
- The order email's opening «هنبدأ نعمل كل قطعة مخصوص ليك» (today's text) for a team order.
- A fee per product.
- How the editor's chip reads when the fee is 0.
