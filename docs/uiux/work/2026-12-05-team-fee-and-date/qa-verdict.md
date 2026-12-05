# QA verdict: the team's fee (P1) and the delivery date for a team item (P2), #306

Design QA reviewer, 5 Dec 2026. Read: brief.md, ux-spec.md (its "Changes after the drawing" wins), ds-check.md,
rulings.md, notes.md, cards.md, and the code the frames copy (`public/admin.html:426-440`,
`public/js/admin-accounts.js:190-210` and `:861-899`, `i18n-admin-accounts.js:10-20` and `:117-167`, `i18n.js:1316-1319`).
I converted all 30 webp files to PNG and opened every frame in both languages. The Arabic and English twins of each
frame were viewed side by side. p1b-after is the alternative and is not shown.

## Verdict: fail as it stands; one redraw and four card lines away from a pass

The reason for the fail: **one state is not drawn.** `p1d-empty` shows the box holding ٥٠ / 50 next to the message
"Type the fee (0 if there is none)". Every other frame meets the brief, the spec and the owner's rules.

**Must be done before Management sees it:** fixes 1 to 5 below. Fixes 6 to 10 are recommended.

## Issues

| # | Where | Problem → what it should be | Sev. | Who fixes it |
|---|---|---|---|---|
| 1 | `p1d-empty`, AR and EN, 1366, the fee box | The box shows ٥٠ / 50, but the state is "box left empty", so the picture contradicts its own message and its caption. → The box must be empty, keeping the red ring and the bubble «اكتب الأجر (٠ لو مفيش)» / "Type the fee (0 if there is none)". | high | UI designer |
| 2 | cards.md P1, After 1 (the waiting line) | The quote drops the money; the picture and spec change 2 show it on both sides. OLD: «فيه تغيير مستني موافقة الإدارة: أجر اللمعة: ٥٠ ← ٦٠» → NEW: «فيه تغيير مستني موافقة الإدارة: أجر اللمعة: ٥٠ ج.م. ← ٦٠ ج.م.» / "A change waits for Management: Gloss fee: EGP 50 → EGP 60" | medium | UX designer |
| 3 | cards.md P1, After 3 (the zero dialog) | The second button is «إلغاء» / "Cancel" in the spec and in both pictures. OLD: `and «سيبه» / "Leave it" (rule: Q3).` → NEW: `and «إلغاء» / "Cancel" (rule: Q3).` | medium | UX designer |
| 4 | cards.md P1, After 4 (the phone) | p1e shows the form under the delivery card and above the payment card. OLD: "**On a phone** the same form sits under the payment card, with a full-width button." → NEW: "**On a phone** the same form sits under the delivery prices and above the payment settings, with a full-width button." | medium | UX designer |
| 5 | The Finance frames `p1c-finance-send` and `p1c-finance-waiting`, AR and EN, the tab row; cards.md "What these pictures cannot tell you" | (a) The real page names the tab «أسعار التوصيل» / "Delivery prices" for anyone who is not Management (`acc.settingsTeam`, admin-accounts.js:201) and shows today's team line (`acc.teamNote`). The frames show «إعدادات التوصيل والدفع» with no team line. (b) The card's note is no longer true, because the Management-only tabs were hidden. Preferred fix: redraw the three Finance-side frames (`p1c-finance-send`, `p1c-finance-waiting`, and `p1c-view-only` if it is a member's view) with the real tab name and line. Minimum fix: correct the card. OLD: "The Finance frames change only the form's part; the tabs and side menu around them are Management's view." → NEW: "In the Finance frames the Management-only tabs are hidden, but the side menu is still Management's. A Finance member sees the tab named «أسعار التوصيل» / "Delivery prices", with today's line that her changes go to you for approval." | medium | UI designer (redraw) or UX designer (card) |
| 6 | `p2d-email-express`, AR and EN, the totals | The express email still totals 380 + 75 = 455 with no express row. The cards say so, but it shows a wrong total. → Add «التوصيل السريع ١٠٠ ج.م.» / "Express delivery EGP 100" and the total ٥٥٥ / 555, or crop the totals out. If fixed, drop the card's sentence "its totals still show the standard figures". | medium | UI designer (UX designer for the card line) |
| 7 | `p1a-before` against `p1b-stacked`, both languages | "Before" is scrolled 86 px further than "after": no «الحسابات» title or lead line. → Same scroll, so the two compare at a glance. | low | UI designer |
| 8 | `p2c-mixed`, AR and EN, the express choice | The chosen option shows a second outer ring (a focus ring); p2b's chosen option has none. → Draw both the same, without the ring. In the same frame, `delivery.mixedHint` runs into "Business days…" with no gap. That is acceptable, but a small gap would read better. | low | UI designer |
| 9 | Build note (notes.md, "Added") | The copied input carries `data-max="1000"`, but ruling 3 builds no upper limit. → State one: leave out `data-max`, or keep it, with the limit named in the build note. | low | design-system specialist |
| 10 | `p2d-email*`, AR and EN, the email's opening | Today's template says «هنبدأ نعمل كل قطعة مخصوص ليك» / "will make each item just for you". It reads as if we make it ourselves ("no printing in house"; the owner chose «بينتج»). It is outside this design (cards note 5); raise it only with his OK. | low | UX designer (raise separately) |

## The brief and the owner's words: each criterion met or not
- **"…only for 50 egp not 100 (ofcourse can be changed from admin panel)":** met. The fee is ٥٠ / 50 in p1b, p1c-view-only and p1e; it can be changed in Accounts; the waiting line reads 50 → 60.
- **Where, one fee or many, who may change it, wrong values, what the customer sees:** met in the text and the pictures, except the empty value (issue 1).
- **F8, the date counts from her approval:** met. Both choices read «بتتحسب من يوم ما توافق على بروفة اللمعة» / "Counted from the day you approve the gloss proof"; the email reads "within 5 business days of your approval of the gloss proof".
- **"B", no days for gloss:** met. The titles and times are unchanged («عادي · خلال ٥ أيام عمل», «⚡ سريع · خلال يومين عمل»), and so are the fees (٧٥ / ١٧٥).
- **Mixed cart:** met (p2c, with the hint).
- **The email:** met. Its express total is wrong (issue 6).
- **Before and after; Arabic and English:** met, all 30 files.

## How I checked
- **Wording, against the spec:**
  - Every key in both languages matches: gfee.title, help, helpTeam, label, empty, saved toast, zeroTitle, zeroNote, zeroOk, «إلغاء» / "Cancel", waiting line with ج.م. / EGP on both sides, `num.min` «اكتب ٠ أو أكتر» / "Type 0 or more", delivery.byApproval, mixedHint and both email lines.
  - Arabic digits are used in Arabic frames, Latin digits in English ones.
- **Against the real delivery form:**
  - It has the same card, h2, help line and label over the box (unit in the label), the same 44 px box with `dir="ltr"`, the same primary button and the same Send button for Finance.
  - The waiting line sits under the help with «اسحب الطلب» / "Withdraw", as `#dlvp-wait`.
  - In the view-only frame the box is disabled with grey text (measured #454754 against #131313 for editable), and there is no button. That matches `renderSettings`.
  - The form is stacked under the delivery card in all eight 1366 frames and on the phone.
- **Phone, p1e at 360:**
  - Card width 326 px. Box and both buttons 44 px high, full width.
  - Nothing runs sideways; the search box cut-off is today's.
  - The field's 15 px text follows ds-check; the iPhone zoom on focus is a build note.
- **Checkout, p2 at 360:**
  - Option rows are at least 85 px high, with 22 px radios.
  - The hint measures 6.3:1 (grey #5e6064 on white); the date line is dark (notes 8).
  - Errors are not shown by colour alone: a red ring plus a bubble with an icon and text.
- **Numbers:**
  - P1: 50 in every frame, with 60 in the Finance send and waiting frames. 0 and −5 appear only in their own error states.
  - P2: 150 + 180 + 50 = 380, plus 75 = 455 (p2b, p2d). 380 + 150 = 530, plus 75 and 100 = 705 (p2c). p2a: 150 + 75 = 225.
  - The twins agree, except the express email's total (issue 6).
- **Owner's rules:**
  - Prepayment only: «الدفع مقدّمًا وقت الطلب» in the cart and «الإجمالي (الدفع مقدّمًا)» in the email.
  - The menu names printers and workshops «المطابع والورش». Nothing new reads as printing in house; issue 10 is in today's template.
  - The protected accounts and the team list are not shown. The menu has no sign-in name, only a letter avatar. The only customer is the test customer «منة» / "Menna".
- **cards.md:**
  - The six questions (P1, P2, Q1 to Q4) are each asked once, each with "We recommend" and "Effort".
  - The tab's name is right: «إعدادات التوصيل والدفع».
  - The sums are right.
  - "Leave it", the phone sentence and the waiting line are fixed by issues 2 to 4.
  - The Finance note is fixed by issue 5.
  - The p1d-empty caption is true once the picture is redrawn (issue 1).

## Re-confirmation (5 Dec)

I checked only the five must-fixes, in the current img/ files, cards.md and sheets/card-P1-a/b/c and card-P2-b.

1. **Empty box: fixed.**
   - `p1d-empty`, Arabic and English: the box is empty, with the red ring and the bubble «اكتب الأجر (٠ لو مفيش)» / "Type the fee (0 if there is none)".
   - The same frame shows in card-P1-b.
2. **Waiting line: fixed.**
   - cards.md P1, point 1 now reads «… أجر اللمعة: ٥٠ ج.م. ← ٦٠ ج.م.» / "Gloss fee: EGP 50 → EGP 60".
   - It is rendered that way in card-P1-a, and the frame in card-P1-b matches it.
3. **Zero dialog: fixed.**
   - cards.md P1, point 3 now reads «إلغاء» / "Cancel".
   - card-P1-b shows it, and the dialog in card-P1-c has «إلغاء».
4. **Phone sentence: fixed.**
   - cards.md P1, point 4 now reads "under the delivery prices and above the payment settings".
   - card-P1-c shows it above the phone frame, where the form is under the delivery card.
5. **Finance frames: fixed.**
   - `p1c-finance-send`, `p1c-finance-waiting` and `p1c-view-only`, Arabic and English, all show:
     - the tab «أسعار التوصيل» / "Delivery prices";
     - the team line «أي تعديل منك … أسعار البيع للإدارة بس.» / "Your changes to costs …";
     - the fee card under the delivery card.
   - The Management-only tabs are gone.
   - The card's note now says only that the side menu is Management's, which is true.
- **Extra, from the recommended fixes:** `p2d-email-express` (in card-P2-b) now follows the template. Shipping is «الشحن (⚡ توصيل سريع)» ١٧٥ ج.م., the total is ٥٥٥, and both languages agree.

**Ready for Management.**
