# Notes E: cart, proof, order page, email and dashboard frames (third sheet; ids h1, h2 (non-editor part), h5 (cart line), h6)

Pictures: `img/h1*`, `h2a-cart…`, `h2b-cart…`, `h2c-proof…`, `h2d…`, `h2e…`, `h5a…`, `h6*` (PNG, scale 2, `<id>-ar|en-360|1366.png`). The `h2a-chip`, `h2b-chip`, `h4*` files in the same folder are the editor designer's, not mine. Scripts in `mock/` (prefix e-): `e-lib.js`, `e-parts.js`, `e-words.js` (all words, letter for letter from ux-spec.md), `e-orders.js`, `e-q1cart.js`, `e-q1order.js`, `e-q1dash.js`, `e-q1email.js`, `e-reopen.js`, `e-q6.js`, `e-gloss.css` (one rule, see Q6). Nothing under `src/` or `public/` was touched.

## Method
Own server (port 4492, `RAISED_GLOSS=on PREVIEW_LOCK=off`, own copy of the data folder, private-preview lock and payment details set in that copy only, stopped by its PID). A real business card with front gloss was made in the real editor, put in the real cart, ordered and paid locally (test customer, no real names). All "before" frames are the real pages. "After" frames are the same pages with the item line's text replaced (text nodes only: `· الأمام ·` becomes `· لمعة بارزة 3D · الأمام ·`, plus the team part where the frame says so) and, for team items, the sums +50 (fee). No class, no pill, no colour: plain text, as ds-check.md says. The dashboard frames sign in as Management; the side menu's sign-in label is replaced with «الإدارة» / "Management" and the local copy's warning banners are hidden.

## Frames
| Id | What | Sizes |
|---|---|---|
| h1a / h1b | cart item line, before / after (she places it) | ar, en 360 |
| h1c | cart item line, team places it («… · فريقنا هيحطها») | ar, en 360 |
| h1d | the cart's open proof, «المقاس» row, before / after | ar, en 360 |
| h1e | order page item line before / after; h1f team after | ar, en 360; en also 1366 (the English line that had "Front" twice) |
| h1g | dashboard Production queue row (the job's title line), before / after; row 1 plain, row 2 team | ar, en 1366 |
| h1h | order email (real `emailHtml` of notify.js fed the real local order; before, after, team-after) | ar, en 360 |
| h2a / h2b | team item in the cart: today («✓ جاهز للطباعة») / the spec's `cart.proofLine.team` | ar, en 360 |
| h2c | team item's open proof: head «جاهز للطباعة» / «الفحص تمام» (`.pf-box.pf-pass`) with the new size row | ar, en 360 |
| h2d | first proof on the order page: today's hint / `item.awaitingHint.team` | ar, en 360 |
| h2e | after a change: `item.awaitingHint.teamAgain` (after only: today's words for it are h2d-before) | ar, en 360 |
| h5a | cart line, both sides, team places the front («لمعة بارزة 3D · الوجهين · فريقنا هيحط الوش الأمامي») | ar, en 360 |
| h6a / h6b / h6c | team's card: unpaid / change asked (first) / second change with the fee line | ar, en, each at 1366 and 360 |

## What the build must add or know
1. `withOptions` (one place) gives every line in h1: cart, proof row, order page, dashboard (queue row AND the Review card's «اللون · المقاس» row, h6), email. No other place needs a change; it all showed the new line in the real pages.
2. Cart's proof line for a team item (h2b): the real line is `.proof-line` = status span + `.proof-line-sep` « · » + «شوف تفاصيل البروفة». With the longer sentence the dot is left alone at the line's end at 360 (seen in a first try), so the frame hides the separator. Build: hide `.proof-line-sep` when the status is a sentence, and let the link go on its own line (it already wraps there).
3. The tick is dropped from `cart.proofLine.team` (the spec has «✓ …»; ds-check.md: a tick means ready, which is what we remove). The class is none (neutral `.proof-line-st`, bold, default colour). The sentence's words are exactly the spec's. Say if Management wants the tick back.
4. Proof head (h2c): only the word changes (`strong.pf-head` in `.pf-box.pf-pass`); the line under it («الفحص التلقائي ما لقاش…») stays. I did not add a `.pf-review` note: the spec gives no "not placed yet" sentence.
5. First-proof boxes (h2d, h2e): on the order page the box is `.item-proof-state.awaiting_approval` with the button «راجع البروفة ووافق عليها» (recipe of the approved t03c). The new hint already says "your order then goes to the printer or workshop", so the separate line «الطلب بيروح للمطبعة أو الورشة بعد ما توافق…» of t03c is dropped in the "after" frame (it would say it twice). The "before" frame is today's `item.awaitingHint` words plus that line, as t03c drew it.
6. Review card, phone (h6b, h6c): the real CSS puts `.rv-decide` at `order: 3` on phones (admin-orders.css:315), so her words box (`.rv-box` with `h3` = `rv.glossTeam.changeNote`) needs `order` lower than 3 to sit above the decision, as drawn. The fee line (`.rv-hint`) is the first thing inside the decision box, under its «القرار» heading.
7. h6a: the edit button is `.btn:disabled`; its reason (`rv.glossTeam.waitPay`) is a `.muted.small` span OUTSIDE the button (flex-wrap, same pattern as «وافق على الطباعة» with `rv.glossTeam.noApprove`), so the reason reads at full contrast. The pill is the real `.pill.pay-pending` «مستنية الدفع».
8. The violet reason chip in h6 is the approved N4 rule (`.rv-reason.rv-r-gloss`, second sheet). It is not in `public/css` yet if the second sheet's build is not merged; `e-gloss.css` holds its one rule. Nothing new.
9. Help line under the edit button (h6): «بيفتح تصميم العميل في تاب جديد. لما تحفظ، ابعته للعميل يوافق عليه.» (without «أو اطبعه من غير ما تسأله»): the clause cut that the second sheet already asked for (forced choice 6 of notes-D).

## Decisions and things that did not fit
- Sentences at 360: every sentence fits (nothing was shortened). The longest, `rv.glossTeam.round2` and `item.awaitingHint.team`, take three lines; the team cart line takes two lines in Arabic, three in English (h1c-en, h5a-en four lines in the cart's grey line). No sideways scroll on any frame (page scroll width checked at 360).
- Prices: team items show +50 (fee, EGP 50): 380 item, 455 with shipping 75; h5a (both sides, team places the front, she places the back) is a real two-sided card from the local cart (print line «الطباعة: الأمام + الخلف، طباعة على الورق» / "Printed: Front + Back · Paper print"): 150 + 230 gloss both sides + 50 second printed side = 430 (the real cart's number), + 50 team fee = 480; with shipping 75, 555 (505 + 50). Made by `mock/e-q5.js`. At 360 the grey option line takes three lines in both languages plus two for the print line; it fits, no sideways scroll. The plain gloss item is the real 330 / 405.
- The "before" of a team item in the cart (h2a) is today's real look for a gloss item («✓ جاهز للطباعة»). The spec (section 3) says today a team item reads «⚠ فريقنا هيراجعه قبل الطباعة» because `review.needed` is set; that cannot be shown here because the team option is not built, and the approved t02b also showed the «✓ جاهز للطباعة». I drew the real one.
- h1e/h1f: the order page ends the line with the print side again («… · سلوفان مط · الأمام» / "… · Matte lamination · Front"), as the spec says; after the change the gloss side and the print side read differently (name first). The cart has the print side on its own line.
- The proof's own page (`/proof`) is not drawn separately: the cart's open proof uses the same `proof-ui.js` rows and head, so h1d and h2c stand for both.
- The email crop: pictures are cut to 720 x 570 px (the card and its top margin). The email's own text sizes are the real template's (13 to 15 px, smaller than the site's 16 px; unchanged).
- The card artwork in the pictures is the sample card of the earlier approved sheets (a made-up name), and the test customer on the pages is «عميل تجريبي» / "Test Customer".
- Not drawn, as the rulings say: the editor's frames (other designer), the order email's opening, Operations' view of Review. No undo toast in the cart (ds-check: that message is drawn in the editor).

## Where the spec was off against the real pages
- Spec 3: "a team item reads ⚠ فريقنا هيراجعه قبل الطباعة in the cart" is true only once the team option sets `review.needed`; the real local cart reads «✓ جاهز للطباعة» (see above).
- Spec 1 names `cart.html:507,514,690`: the cart text and the open proof both come from the same label, confirmed. The dashboard's job title line (Production queue row) and the Review card's «اللون · المقاس» row both take the label too: the spec lists only `admin.js:4507`.
- Spec 6 (C2) says "same as `.rv-hint` is not used for her words": drawn as `.rv-box` per ds-check; the fee line as `.rv-hint`.
- On phones the Review card's decision box is not under the proof but near the top and its buttons stick to the bottom of the screen (the real page); the 360 frames show that sticky bar over the lower part of the decision box.

## Fixes after the QA verdict
- Item 1 (must fix), `h1h-email-team-after` ar and en: the delivery line is now `mail.deliveryAfterApproval` as the team-fee sheet approved it (ux-spec.md there, lines 89-90, and its p2d email picture): «🚚 توصيل عادي خلال ٥ أيام عمل من موافقتك على بروفة اللمعة» / "🚚 Standard delivery within 5 business days of your approval of the gloss proof". Done in `mock/e-q1email.js` (the line replaces the real template's «حتى الخميس، ١٠ ديسمبر» line in the team frame only; before and plain-after keep the real order-counted line, correct for an ordinary item).
- Other team frames checked for a date counted from the order: `h1f-order-team-after` (ar 360, en 360, en 1366) showed the tracker's "Expected Thursday…" and the totals card's «🚚 … الاستلام المتوقع» line: both now hidden, as in the approved T3 (her order page shows no date before approval). `h2d` and `h2e` already hid them (re-shot with the same script, no visible change). The cart frames (h1c, h2a, h2b, h5a) are scrolled to the item and show no delivery line; the checkout's delivery choices below them are the team-fee sheet's own pictures (p2a to p2c). The dashboard frames carry no date.
- h1e frames were re-shot by the same script: the local order had meanwhile been sent back to Review (to draw h6), so the real order page now shows the item as being checked by our team instead of "Starting soon"; only the item line matters in those frames. Still visible in h1f (not a date): the page's own «الطباعة هتبدأ قريب» / "Printing starts soon." banner above the item, which a team item should not show (the same build note as forced choice 3 of notes-D).
- Item 4 (should fix), `h6b-change-asked` and `h6c-second-change` (ar and en, 360 and 1366): the proof box reads «نسخة ٢» / "Version 2" (h6b) and «نسخة ٣» / "Version 3" (h6c); h6a stays «نسخة ١» / "Version 1". Done in `mock/e-q6.js`.
- Re-shot frames: h1h-email-team-after (ar, en); h1f-order-team-after (ar 360, en 360, en 1366); h1e-order-before and -after (ar 360, en 360, en 1366); h2d-first-proof-before and -after, h2e-after-change-after (ar, en); h6a, h6b, h6c (ar, en, 360 and 1366; h6a only the state is unchanged).
