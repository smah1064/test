# Team fee and delivery date: the text of cards P1, P2 and questions Q1 to Q4 (#306)

UX designer, 5 Dec 2026. Written against `brief.md`, `rulings.md` (1 to 4), `ux-spec.md`, `ds-check.md`, `notes.md`
and the pictures in `img/` (p1c, p1d and p1e are being redrawn with the form under the delivery card; the words do not
change). Everything between the two lines below is what the owner reads.

---

**You approved the second gloss sheet with "Yes for all except that the team work is only for 50 egp not 100 (ofcourse
can be changed from admin panel)". Two things you will see were never drawn; you said "Go ahead do them".**
**Reply with "yes for all", or a no for any of them by its number (P1, P2, Q1 to Q4).**
**A yes approves the design only. After it, the build note goes to the main chat (neither is the editor's own file),
once you say "send it".**
**The pictures are in Arabic; each has an English twin.**

## Two pictures (P1, P2)

### P1. Is this where you change the team's fee?

- **Today:** Accounts → «إعدادات التوصيل والدفع» / "Delivery and payment settings" has the delivery prices and the
  payment settings. There is no place for the team's fee.
- **After:** under «أسعار التوصيل للعملاء», a small form of the same kind, «شغل فريقنا في اللمعة» / "The team's gloss
  work": one box «أجر وضع اللمعة (ج.م)» / "Fee for placing the gloss (EGP)" holding ٥٠, and «حفظ» / "Save". Its line:
  «بيظهر للعميل على اختيار «سيب فريقنا يحط اللمعة». مبلغ واحد للقطعة الواحدة، من غير علاقة بالكمية أو عدد الأوجه.»
  After saving: «اتحفظ الأجر، والموقع بيستخدمه دلوقتي.» / "The fee is saved: the site uses it now."
  1. **A Finance member** types 60 and presses «ابعت للموافقة» / "Send for approval"; the form then shows «فيه تغيير
     مستني موافقة الإدارة: أجر اللمعة: ٥٠ ج.م. ← ٦٠ ج.م.» / "A change waits for Management: Gloss fee: EGP 50 → EGP 60" with «اسحب الطلب» / "Withdraw" (rule: Q4).
  2. **Someone who may only look** sees the number, greyed, with no button.
  3. **Wrong values:** an empty box says «اكتب الأجر (٠ لو مفيش)» / "Type the fee (0 if there is none)"; a negative
     number says «اكتب ٠ أو أكتر» / "Type 0 or more". A fee of 0 asks first: «شغل فريقنا في اللمعة يبقى ببلاش؟» with «احفظ وهو ببلاش» /
     "Save: it is free" and «إلغاء» / "Cancel" (rule: Q3).
  4. **On a phone** the same form sits under the delivery prices and above the payment settings, with a full-width button.
- **Your yes also covers:** after a change, the customer's choice shows the new fee at once («سيب فريقنا يحط اللمعة
  +٥٠ ج.م.»). A cart holding the old fee is repriced, with today's line «الأسعار اتحدّثت لأسعار النهارده.» / "Prices
  were updated to today’s prices." Orders already placed keep their fee. Every change is written in the activity log.
- **Not covered:** one fee or one per product (Q1).
- **Changes something you approved?** No. It adds one form next to the delivery prices, in the same tab.
- **We recommend:** yes. It works exactly like the delivery prices you already use.
- **Effort:** small.
- **Pictures:** `p1a-before-ar-1366.webp` BEFORE: the tab today, no fee · `p1b-stacked-ar-1366.webp` AFTER: the fee
  under the delivery prices, saved · `p1c-finance-send-ar-1366.webp` AFTER: a Finance member sends a change ·
  `p1c-finance-waiting-ar-1366.webp` AFTER: the change waits for you · `p1c-view-only-ar-1366.webp` AFTER: may look,
  not change · `p1d-zero-ar-1366.webp` AFTER: a fee of 0 asks first · `p1d-empty-ar-1366.webp` AFTER: the box left
  empty · `p1d-negative-ar-1366.webp` AFTER: a negative number · `p1e-phone-ar-360.webp` AFTER: on a phone.

### P2. Is this what the checkout says about the delivery date for a team item?

- **Today:** each delivery choice shows a date counted from today, «الاستلام المتوقع: …» / "Expected by …". For an item
  our team places the gloss on, that date would not be true.
- **After:**
  1. **Only a team item in the cart:** the choices' titles, times and prices stay as they are («عادي · خلال ٥ أيام
     عمل», «⚡ سريع · خلال يومين عمل»); only the date line reads «بتتحسب من يوم ما توافق على بروفة اللمعة» / "Counted
     from the day you approve the gloss proof". 150 + 180 + 50 = 380, with 75 shipping = 455 ج.م.
  2. **A team item with other things:** the same line, and under the choices «طلبك كله بيتشحن مع بعض بعد ما توافق على
     بروفة اللمعة. عايز الحاجات التانية توصل قبل كده؟ اطلبها في طلب لوحده.» / "Your whole order ships together, after
     you approve the gloss proof. Want the other items sooner? Order them separately." (rule: Q2). With express:
     530 + 75 + 100 = 705 ج.م.
  3. **The order email:** one line in place of the date, «🚚 توصيل عادي خلال ٥ أيام عمل من موافقتك على بروفة اللمعة» /
     "Standard delivery within 5 business days of your approval of the gloss proof" (express: «⚡ توصيل سريع خلال يومين
     عمل من موافقتك على بروفة اللمعة»).
- **Your yes also covers:** no days are added for gloss; the times are the site's own, now counted from her approval.
  Unticking the team item in the cart brings the normal dates back at once. She still pays in advance, as on every
  order.
- **Changes something you approved?** No. It draws what you said yes to in F8.
- **We recommend:** yes.
- **Effort:** small.
- **Pictures:** `p2a-before-ar-360.webp` BEFORE: the date counted from today · `p2b-team-only-ar-360.webp` AFTER: a
  team item only · `p2c-mixed-ar-360.webp` AFTER: a team item with another card, express · `p2d-email-ar-360.webp`
  AFTER: the email's line · `p2d-email-express-ar-360.webp` AFTER: the same, express.

## Four rules (Q1 to Q4)

### Q1. One team fee for all products, not one per product?

- **We recommend:** yes. Two products take gloss now, and the fee pays for the same staff work on either. A fee per
  product can be added later if ever needed.
- **Effort:** none (one per product would be medium).

### Q2. A cart with a team item and other things: does the whole order count from her approval and ship together?

- **We recommend:** yes. An order has one delivery, one parcel and one shipping fee; the line under the choices tells
  her she can order the other things separately to get them sooner.
- **Effort:** none (splitting would be large: two deliveries, two fees).

### Q3. Saving a fee of 0 asks first, as "free delivery" does?

- **We recommend:** yes. It stops a slip from giving the work away.
- **Effort:** tiny.

### Q4. A Finance member's change of the fee waits for your approval, while Management saves at once?

- **We recommend:** yes, the same as the delivery prices today.
- **Effort:** none (it copies the delivery prices).

## What these pictures cannot tell you

- The times on the delivery choices («خلال ٥ أيام عمل», «خلال يومين عمل») and their prices are the site's own; nothing
  is added for gloss.
- The email is redrawn by hand from its template, not sent.
- In the Finance frames the side menu around the form is still the test copy's Management menu; the form and its tab are as a Finance member sees them.
- No upper limit for the fee is built from this sheet (it was not drawn).
- The test copy: the customer and orders are test ones.

## Not drawn yet

- A fee that is too big (the upper limit's message).
- The order page after she approves (already approved in T3: the normal date comes back).

---

## Notes for the chief of staff

1. **Pictures I opened** (before the redraw of p1c, p1d, p1e): p1b-stacked, p1c-finance-waiting, p1d-zero, p2c-mixed,
   p2d-email (Arabic). Not opened: every English twin, p1a, p1c-finance-send, p1c-view-only, p1d-empty, p1d-negative,
   p1e, p2a, p2b, p2d-email-express. Captions follow the spec and notes.md.
2. **Words still to confirm (ruling 4):** "Leave it" for «سيبه» and the waiting line «أجر اللمعة: ٥٠ ← ٦٠» are quoted
   as drawn. Checked in `public/js/i18n.js`: `num.min` (:1594) "Type {min} or more" / «اكتب {min} أو أكتر»;
   `cart.pricesUpdated` (:373) "Prices were updated to today’s prices."; `delivery.by` (:1316) "Expected by {date}".
3. **p1d-zero (old version) shows the fee form under the payment card**, not under the delivery card; the redraw is
   meant to fix it. P1 says "under «أسعار التوصيل للعملاء»" (ruling 2).
4. **The phone frame:** notes.md says the card sits under the payment card on a phone (one column). I said so in P1
   step 4; check the redraw, since ruling 2 stacks it under the delivery card on a computer.
5. **The order email's own opening** reads «هنبدأ نعمل كل قطعة مخصوص ليك» (today's template). It is not part of this
   design and is left off the sheet, but "نعمل" may read as if we make it ourselves; worth a separate look with his OK.
6. **The checkout's payment box** in p2c reads «مفيش حاجة تدفعها للمندوب لما الطلب يوصلك.» (today's prepayment
   text); fine.
7. **Effort lines are mine.** Q1 to Q4 come from ux-spec.md's "Questions for Management", in its order; each asked
   once; P1 and P2 point to them.
8. **p1b-after** (the grid version) is not shown, per ruling 2.
