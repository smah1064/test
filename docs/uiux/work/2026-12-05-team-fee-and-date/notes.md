# Notes: team fee (picture 1) and checkout delivery words (picture 2)

Built on the real pages of a local copy (own server, port 4494, own data folder, stopped by PID); the admin and checkout markup is the site's own, extra DOM injected by `mock/f-p1.js` and `mock/f-p2.js` (helpers `f-lib.js`, `f-p2lib.js`). Nothing under `src/` or `public/` was edited. Team fee everywhere: 50 (150 + 180 + 50 = 380; shipping 75 gives 455; mixed cart with express: 530 + 75 + 100 = 705). Arabic digits in Arabic, Latin in English. The test customer only; the test copy's warning banners and the side menu's sign-in name are hidden (the side menu still shows the round letter avatar, no name).

## Picture 1 (1366, phone 360)
Real: the delivery card `form.na-card.na-form.acc-dlv`, the payment card, the tabs, the side menu, the dialog markup (the zero frame opens the delivery form's own `H.ask` dialog and swaps its words), `.na-note.warn.acc-wait-line` with `.btn.btn-sm`, `.na-toast`.
Added (copy of the delivery form's markup and classes): `form.na-card.na-form.acc-dlv#acc-gfee`: `h2.na-h2`, `p.acc-sub`, one `label > span + input` (`dir="ltr"`, `data-num data-need data-min="0" data-max="1000"`, the unit in the label text), `.acc-form-end > .btn.btn-primary`. Third child of `.acc-two`. No divider, no margin.
- p1a: the delivery form as it is today (before).
- p1b-after: Management, box ٥٠ / 50, button «حفظ» / "Save", toast `gfee.saved`.
- p1b-stacked: the same, but the new card sits directly under the delivery card (see forced choice 2).
- p1c-finance-send: Finance, typed 60, button «ابعت للموافقة» / "Send for approval", help `gfee.helpTeam`; the delivery card's help and button follow the same role rules. p1c-finance-waiting: the waiting line `gfee.waiting` with «اسحب الطلب» / "Withdraw". p1c-view-only: box disabled, no button, `gfee.help`.
- p1d-empty (`gfee.empty`), p1d-negative (`num.min`, «اكتب ٠ أو أكتر»), p1d-zero (dialog `gfee.zeroTitle`, `gfee.zeroNote`, buttons `gfee.zeroOk` / «سيبه»).
- p1e-phone: 360, the card under the payment card, one column, full-width button.
Measured: box 503 x 44 (desk, Management), text 15 px, bold label 14 px; button 59 x 44 («حفظ»), 122 x 44 («ابعت للموافقة»); card 537 px wide; grid gap 16 px (stacked variant: gap 16 under the delivery card). Phone: box 294 x 44, button 294 x 44 full width, card 328 px, no sideways scroll (scroll width 360). «اسحب الطلب» button 40 px high on desktop (real class).

## Picture 2 (360)
Real: the cart page, the delivery choices `.dlv-opt`, the date line `span.dlv-by.small` (13 px, colour rgb(74, 81, 96)), totals. Changed per frame by text only: the date line (`delivery.byApproval`), the team item's line and price, totals. The option titles, times («عادي · خلال ٥ أيام عمل», «⚡ سريع · خلال يومين عمل») and fees (٧٥ / ١٧٥) are untouched.
- p2a-before: a normal cart (one card, 150), «الاستلام المتوقع: …» / "Expected by …" counted from now. p2b-team-only: standard chosen, 380 + 75 = 455. p2c-mixed: two items (the team item 380 and an ordinary card 150), express chosen, `delivery.mixedHint` as `.muted.small` (13 px) under the choices, 530 + 75 + 100 = 705.
- p2d-email (standard) and p2d-email-express: the order mail's card (560 px max, padding 20, radius 14, body 15 px): the bold paragraph `<p style="margin:12px 0 0;font-weight:700">🚚 …</p>` carries `mail.deliveryAfterApproval`. Written by hand from `notify.js` lines 268-290 (the template function is not exported); its other texts are the mail's own.
Option heights: 85 px (Arabic) / 92 to 108 px (English), above the 56 px minimum; the radios are 22 px.

## Forced choices and things not drawn as written
1. **Where the form lives.** The brief says Accounts → «الأسعار والتكاليف», but the delivery-prices form is in the tab «إعدادات التوصيل والدفع» / "Delivery and payment settings" (`#acc-settings`); «الأسعار والتكاليف» is the product table. I drew it where the delivery form is.
2. **A hole under the delivery card.** Placed as the third child of `.acc-two` (as asked), the new card goes to row 2 and sits below the taller payment card, so Management sees a blank space of about 319 px under the delivery card (p1b-after). Finance (no payment card) sees it beside the delivery card, as the spec's "under it" is not true for them either (p1c). The fix is one wrapper that holds the delivery card and the new card in the same column (p1b-stacked); this needs a build note. Management decides which.
3. **The error messages (p1d-empty, p1d-negative)** are the browser's own validation bubble (`reportValidity`), which a screenshot cannot capture; I drew a bubble in Chrome's style with the exact message. The box shows the page's own red focus ring (the site's focus style), not an outline added by me.
4. **English for «سيبه»** (the zero dialog's second button) is not in the spec; I wrote "Leave it".
5. **The activity-line wording in the waiting line:** «أجر اللمعة: ٥٠ ← ٦٠» / "Gloss fee: EGP 50 → 60" (the spec gives "EGP {old} → {new}"; I put EGP once).
6. **Too-big value** (`num.max`, limit 1,000): the spec has the limit as a placeholder, no frame drawn.
7. **p1c as a Finance member:** the tab strip and side menu show the Management view of the test copy (tabs marked «الإدارة بس» are visible); only the form area was changed for the role.
8. **The date line's look:** in the real cart the line is bold dark grey (the page's own style for `.dlv-by` inside the choice), not light grey; the spec says "small grey". I kept the real look.
9. The mixed-cart hint is one `.muted.small` paragraph of two sentences (wraps to three lines at 360); it is the spec's wording as written.
10. p2d-email-express changes only the delivery line; its shipping and total rows still read the standard figures (75 and 455), because the spec asks for the line only. Not every picture was opened in both languages: I opened p1a, p1b (ar, en, stacked), p1c-view-only, p1c-waiting ar, p1d-zero ar, p1d-negative en, p1e ar and en, p2a en, p2b ar, p2c ar and en, p2d ar and en. The remaining twins were generated by the same script and not opened one by one.

## After the coordinator's rulings (5 Dec)
- Stacked in every frame: p1c-finance-send, p1c-finance-waiting, p1c-view-only, p1d-empty, p1d-negative, p1d-zero and p1e-phone now hold the fee card directly under the delivery card in the same column (one wrapper, gap 16 px; on the phone the payment card follows). For Finance and view-only there is no payment card, and the fee card is still under the delivery card. p1b-stacked is the "after"; p1b-after (card in row 2 under the payment card, 319 px hole) stays only as the alternative, not shown.
- Finance view (p1c): the tabs marked «الإدارة بس» / "Management only" (Salaries, Partners and assets, Books setup) are hidden on these three frames. Not verified: whether the remaining tabs (Profit and orders, Prices and costs, Expenses, Money summary, Sub cash boxes, Receipts, Cheques, Reports) are all shown to a Finance member; and the side menu still shows the Management menu of the test copy (not changed). 
- Wording: the zero dialog's second button is «إلغاء» / "Cancel" (the dashboard's own default); the waiting line reads «فيه تغيير مستني موافقة الإدارة: أجر اللمعة: ٥٠ ج.م. ← ٦٠ ج.م.» / "A change waits for Management: Gloss fee: EGP 50 → EGP 60". Forced choices 4 and 5 above are replaced by this.
- p1c frames are 1150 px high so the whole fee card shows; opened in both languages: p1c-finance-send (en), p1c-finance-waiting (ar, en), p1c-view-only (ar), p1d-empty (ar), p1d-zero (en), p1e-phone (ar); the other twins come from the same script.

## After the QA verdict
- Finding 1: p1d-empty: the fee box is empty (red focus ring and the bubble kept), both languages.
- Finding 5: p1c-finance-send, p1c-finance-waiting, p1c-view-only: the tab is named «أسعار التوصيل» / "Delivery prices" and today's team line (`acc.teamNote`, the real text, shown where the page puts it, under the tab strip). The Management-only tabs stay hidden; the side menu is still the test copy's Management menu. Tabs shown to a Finance member besides the renamed one are as the real page lists them for this role in the test copy (not independently checked).
- Finding 6 (corrected): p2d-email-express follows the real template (notify.js:285): ONE shipping row «الشحن (⚡ توصيل سريع)» ١٧٥ ج.م. / "Shipping (⚡ Express delivery)" EGP 175 (75 + 100), no separate express row, total ٥٥٥ / 555; the delivery line is the new team-item one.
- Finding 7: p1a-before and p1b-stacked (and the three p1c frames) now use the same scroll: the «الحسابات» title and lead line at the top.
- Finding 8: p2c-mixed: the chosen express option has no outer focus ring (as p2b); an 8 px gap between the hint line and "Business days…".
