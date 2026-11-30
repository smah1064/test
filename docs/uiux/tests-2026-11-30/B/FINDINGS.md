# Tester B (30 Nov 2026, 00:58–01:35 UTC): gifts from Management, credit hidden until the mobile is confirmed (#57)

Live6 = 1262e0a, local copy. Pictures in out/. Scripts in this folder. Verified by the UI/UX chat in the code
(src/app.js lines below) and in the pictures c3-*, c1-salma-*.

No OTP exists in this build (src/app.js ~5004: "No code (OTP) is sent yet, so no account is confirmed"). A confirmed
account was simulated by setting `phoneConfirmedAt`, as test/transfer-pay.test.js `confirmPhone` does. B-1 and B-2 are
therefore dormant on the live site until codes are built, but they must be fixed with the code.

## Credit (#57)
- B-1 HIGH security (dormant): the confirmed mark is not tied to the number. `phoneConfirmed(me)` = phone && phoneConfirmedAt
  (~5010); `PUT /api/account` (~4167) changes `phone` and keeps `phoneConfirmedAt`. A confirmed account types another mobile,
  no code asked, sees that wallet (c3-change-mobile, c3-wallet-of-other) and spends it (POD-1019 paid 225 from another 500).
  Fix: store the confirmed number (or clear the mark and ask a new code whenever the mobile changes; same for Google/Facebook
  accounts adding a mobile).
- B-2 HIGH money (dormant): credit spent from the account's phone (`walletMove(db, me.phone, -credit)` ~4817) is given back
  to the order's delivery phone on cancel (~6307) and on expiry (~5361). Moves credit between numbers. Fix: give it back to
  the wallet it came from (store it on the order).
- B-3 MEDIUM (live today): the order page and emails promise «الزيادة اتحفظت رصيد لطلبك الجاي», but nobody can confirm, so the
  account shows no wallet and checkout takes nothing (c1-salma-order, c1-salma-account; notify.js ~839/~869/~902/~913).
  In payChoice mode `creditFor` needs prepayOnly (~5013), so even a confirmed account never uses it. Until codes exist:
  say «الزيادة محفوظة رصيد ليك: كلّمنا على واتساب وهنخصمها من طلبك الجاي» or show "credit waiting, confirm your mobile".
- B-5 MEDIUM: first sign-up keeps the mobile; the real owner gets «في حساب بالرقم ده» and reset is by email only
  (c3-owner-blocked). Needs the code flow to let a confirmed owner take the number back.
- B-6 MEDIUM staff: Customer accounts shows no «الموبايل لسه ماتأكدش» on a row whose wallet and «طلباته» belong to someone
  else (c2-stranger-row, c2-stranger-orders).
- B-7 LOW: «اتخصم من طلب» with no order number (walletMove 'spent' without orderNo, ~4817).
Holds: unconfirmed accounts see no wallet anywhere (ar/en, 360/Pixel 7); same mobile refused in every spelling; Finance
adding credit 403; Operations sees no wallet; a confirmed account sees and uses credit.

## Gifts
- G-1 MEDIUM: a gift copy of an item in review or «مطلوب تعديلات» is queued for printing with review "done"
  (`giftCopyable` ~6151 has no status check; review set done ~6208). Picture g7-copy-of-changes-requested.panel.desk.ar.
- G-2 MEDIUM: an unpaid order that cancels itself keeps its gift extras out of stock (expireUnpaid ~5343 calls stockBack but
  not the extras' undoMove that the hand cancel does ~6314). g6-material-sheet, g6-cancelled-unpaid-panel.
- G-3 LOW/MED: a hidden surprise gift pulls the customer's timeline back («تمت الطباعة: لسه») (orderStatus ~323,
  orderTimeline ~514 count hidden gifts). g3-1007-surprise-waiting.
- G-4 LOW: "order again" shows the gift line like any item and charges it when ticked, unsaid (g4-reorder-pick-gift).
- G-5 LOW: material history shows the raw word "gift" (note:'gift' ~6226/~6341).
- G-6 LOW: Accounts lists a gift copy with unknown cost as ٠ ج.م.
- G-7 LOW: the CSV counts gift copies as products in order rows.
- G-8 LOW: invoice gift line "× 1" repeats the quantity and wraps on Pixel 7 English.
- G-9 LOW: the card message only in a hover tooltip (unreadable on phones), no way to edit it.
- G-10 LOW: hint says «بعد الاستلام» when not a surprise; two identical cards for two mugs; qty 21 says «أكبر من صفر»;
  adding a copy to a fully made order sends it back to «٢ من ٣ مستني» with no warning.
Works well: «ينفع هدية» tick; in-page dialogs only; cost shown; stock out and back; roles (403 for Operations/Finance);
too late after shipping/cancel (409); «هدية» on job/gather/packing; gift card prints alone; surprise hidden then shown;
total unchanged; HTML in the message shown as text; activity log.

## Side note
- S-1 MEDIUM (launch switch): with PREPAY_ONLY on, existing cash-on-delivery orders read «الدفع مقدّمًا… مفيش حاجة تدفعها
  للمندوب» and the invoice "Payment in advance – Not paid yet" (order.html ~476 uses the shop switch, not the order's method).
