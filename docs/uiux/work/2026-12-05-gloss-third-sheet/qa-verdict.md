# QA verdict: raised gloss, third sheet (#306), 5 Dec 2026

Design QA reviewer. I read brief.md, ux-spec.md, rulings.md 1 to 16, ds-check.md, ds-consistency.md, notes-E.md and notes-C.md.

I opened all 93 PNG files in img/ (the brief said about 118):
- the 30 pairs at 360, Arabic and English side by side;
- the 1366 frames as Arabic above English;
- the "before" frames in one sheet of small pictures.

## Verdict: pass with fixes

The six questions are drawn. All six areas (h1 to h6) are covered, and the words match the spec letter for letter, except where rulings 6, 7, 10 and 12 changed them. The sums are right. Both ds-consistency fixes are applied (details below). Two items must be fixed before Management sees the sheet.

## Issues

| # | Frame | What is wrong → what it should be | How serious | Who fixes it |
|---|---|---|---|---|
| 1 | `h1h-email-team-after`, AR and EN, 360 | The team order's email still reads «🚚 توصيل عادي خلال ٥ أيام عمل (حتى الخميس، ١٠ ديسمبر)» / "Standard delivery within 5 business days (by Thursday 10 December)": a date counted from the order. Management decided (F8, and the fee-and-date sheet) that a team item's date counts from her approval of the proof. Should be the approved `mail.deliveryAfterApproval` line: «🚚 توصيل عادي خلال ٥ أيام عمل من موافقتك على بروفة اللمعة» / "Standard delivery within 5 business days of your approval of the gloss proof". | must fix before Management sees it | designer E |
| 2 | `h5b-mixed-front-ar-1366` and `h5a-mixed-sheet-en-1366` (the side panel) | The panel keeps the switch «لمعة الوش الأمامي: طباعة \| لمعة» / "Front gloss: Print \| Gloss" for the front, which is the team's one-picture side. The spec (§2 B6) and the 360 frame `h5b-mixed-front` show no Gloss half on that side, only `gloss.team.printNote`. The «editor» chat would build two different things from these. Should be: no Print \| Gloss switch for the team's side at 1366 either. | must fix before Management sees it | designer C |
| 3 | `h4a-front-done-ar-1366` | The desktop toast sits on the canvas's zoom bar. Its end covers part of the bar; only «−» shows beside it. Should be: the toast clear of the zoom bar (lift it above the bar), or a build note saying the zoom bar moves aside. | should fix | designer C (or design system as a build note) |
| 4 | `h6b-change-asked` and `h6c-second-change`, AR and EN, 360 and 1366 | After she asks for a change on the team's proof, the proof box still says «نسخة ١» / "Version 1". The team has already sent her at least one proof of its own, so this is version 2 or later. Should be «نسخة ٢» / "Version 2" (h6c: 3, or at least not 1). | should fix | designer E |
| 5 | `h2a-cart-before`, `h2c-proof-before`, `h2d-first-proof-before` | These "before" frames already carry Q1's new line («لمعة بارزة 3D · الأمام · فريقنا هيحطها») and the +50 fee. That is fine for isolating Q2, but they are not today's page. The card should call them "before (with Q1's line)", or ruling 8's "today" sentence should say so. | should fix (a card line) | UX designer |
| 6 | `h1f-order-team-after-en-1366` | After her approval the page shows today's «Now: We've got your order. Printing starts soon.». These are existing words that read as printing (the old QA finding 35), not new here. | note for the build (still waits for Management's OK to raise) | coordinator |
| 7 | `h3a-locked`, AR and EN, 360 | The last list row is visible above the toast only because the frame adds bottom padding to the list (notes-C). Without it the row the customer just tapped sits under the toast. | note for the build: put the padding into the «editor» chat's build note with rulings 13 and 14 | design system |
| 8 | `h1e`, `h1f` (order page) | The order page ends the line with the print side again («… · سلوفان مط · الأمام» / "… · Matte lamination · Front"). With the gloss name first it no longer clashes, but «الأمام» still shows twice. The spec accepts this, so it is a card line, not a fix (see the cards list below). | note | UX designer |

## Confirmed
- **ds-consistency fix 1:** `h5a-cart-mixed-after` is 480 in both languages. The total row is outside the frame; 555 is in notes-E.
- **ds-consistency fix 2:** the toasts of `h3a` and `h4a` at 360 sit directly above the price bar and do not cover «أضف إلى السلة» / "Add to cart".
- **h1, the line:**
  - «لمعة بارزة 3D · الأمام» / "3D raised gloss · Front" appears in the cart (h1b), the proof's size row (h1d), the order page (h1e at 360 and 1366), the dashboard queue row (h1g), the email (h1h) and the Review card (h6).
  - The team line «… · فريقنا هيحطها» / "our team places it" appears in h1c, h1f and h1g row 2.
  - The mixed line «… · الوجهين · فريقنا هيحط الوش الأمامي» appears in h5a-cart.
  - The separator is « · », as ruling 2 says.
- **h2, no «جاهز للطباعة» for a team item:**
  - The chip reads «تمام. فريقنا هيحط اللمعة», neutral and without a tick (h2b-chip, h5b, h5c).
  - The cart line «فريقنا هيحط اللمعة ويبعتلك بروفة» has no tick, and the dot separator is gone (h2b-cart, h5a-cart).
  - The proof head reads «الفحص تمام» / "Checks passed" (h2c).
  - The first-proof hint says «المطبعة أو الورشة» once (h2d, ruling 7).
  - After a change the hint is `teamAgain` (h2e).
  - After the reset, the chip correctly returns to «جاهز للطباعة» (h5d: no team part is left).
- **h3, the black card:**
  - h3a shows `black.locked` with «غيّر الورق» / "Change the paper" as a 44 px action. The row «خلفية سودا» has a focus ring, and its label measures 4.62:1.
  - h3b shows `black.check.logo` in `li.warn` with an icon and words, plus the dashed outline, so the warning is not carried by colour alone.
  - Nothing says the card is black printed on white paper, as Management asked.
- **h4, small editor messages:**
  - The toast `gloss.front.done` with «تراجع» / "Undo" shows at a price of 380 (h4a).
  - h4bb has `shopEdit.noteNeededGloss`, with the buttons «ابعته للعميل يوافق» and «إلغاء».
  - The counter reads «٣٢ من ٥٠٠» / "42 of 500" (h4c). At the limit it reads «وصلت للحد الأقصى» / "That's the limit." in words, and the count stays grey (h4d).
- **h5, one side by the team and one by her:**
  - `helpSides` reads «بس للأوجه اللي صورة واحدة: الوش الأمامي.» / "…: front." (h5a).
  - The front has no pill at 360 (h5b). The back has its pill and the meter at 13% (h5c).
  - The reset toast reads «الوش الأمامي مابقاش صورة واحدة، فرجّعنا لمعته عليك.» (ruling 10), at a price of 430 (h5d).
- **h6, the team's card:**
  - Unpaid: the pill «مستنية الدفع», the edit button disabled, and its reason «لسه ما اتدفعش: ابدأ لما التحويل يتأكد.» outside the button. «وافق على الطباعة» is disabled, also with its reason outside the button (h6a).
  - First change: her words appear under «اللي العميل عايز يتغيّر», with no fee line (h6b).
  - Second change: the `round2` line is at the top of the decision box (h6c).
  - No amounts show.
- **Sums:**
  - plain front 330 / 405 (h1b, h1d, h1e);
  - team front 380 / 455 (h1c, h1f, h2, h4, h1h-team);
  - both sides with the team's front 480 (h5a, h5b, h5c);
  - after the reset 430 (h5d);
  - black 240 (h3).
- **Owner's rules:**
  - prepayment only («الإجمالي (الدفع مقدّمًا)» in the email);
  - «المطبعة أو الورشة» in h2d and in the queue's «إرسال للمطبعة/الورشة»;
  - the team fee is +٥٠ / +EGP 50;
  - no sign-in name (the side menu reads «الإدارة» / "Management");
  - the customer is «عميل تجريبي» / "Test Customer" and the card is the sample «منة حسن»;
  - nothing new implies printing in house.
- **Accessibility at 360:**
  - toast actions 44 px; chips 44 px high; Review buttons 48 px;
  - new grey lines at least 4.5:1 (my own measurements: hint 4.62:1 on the locked row; ds-consistency's table for the rest);
  - the reasons for disabled buttons are full-contrast text beside the buttons;
  - no frame scrolls sideways. The longest English lines (h1c, h5a-cart) wrap to four or five lines and still fit.
- **Rulings 3 and 15:** the email's opening and Operations' view of Review are dropped; the sheet's notes must say so.

## For the cards: what each "your yes also covers" line must say
- **Q1:**
  - The order page still ends with the print side, so «الأمام» shows twice there, now told apart by the gloss name.
  - The proof's size row repeats its own gloss row.
  - The same line shows in the dashboard's Production queue and the Review card, not only the customer's screens.
  - Old orders keep their stored text.
- **Q2:**
  - The team item's cart line and chip have no tick, on purpose (rulings 6 and 12).
  - The proof head reads «الفحص تمام» for a team item.
  - The first-proof box names the printer or workshop once (ruling 7).
  - If she takes the gloss back (Q5), the chip says «جاهز للطباعة» again.
- **Q3:**
  - The «خلفية سودا» row becomes a button that can be tapped and reached by keyboard.
  - Only logos with a see-through background are warned; photos are not.
  - The warning never stops the order.
  - The threshold for "dark" is set in the build.
- **Q4:**
  - On phones the toast sits just above the price bar and briefly covers the bottom rows of the open sheet.
  - The note stops at 500 characters.
- **Q5:**
  - The price is 430 + the team fee 50 = 480 while the team places one side.
  - When the gloss goes back to her, the fee drops (430), with undo, and her note is kept but hidden.
  - A dialog asking first was not chosen.
- **Q6:**
  - Staff cannot open the editor for an unpaid team item. This is new: today the button is always on.
  - The second-change line is a reminder only. Nothing is charged or blocked automatically; extra rounds are agreed with her by message (F4).

## Re-confirmation after the fixes

**Verdict: pass with fixes.** One card line must change before Management sees the sheet (item A); two more lines should change.

**My earlier items**
1. **Team email: fixed.** `h1h-email-team-after` (AR and EN) reads «🚚 توصيل عادي خلال ٥ أيام عمل من موافقتك على بروفة اللمعة» / "…of your approval of the gloss proof", with no date (ruling 17). `h1f` no longer shows a date counted from the order. It shows the approved T3 first state, «فريقنا بيحط اللمعة» with the line from `gloss.team.working` (ruling 24).
2. **No Print | Gloss on the team's side at 1366: fixed.** In `h5a-mixed-sheet-en-1366` and `h5b-mixed-front-ar-1366` the side panel shows only the team note (ruling 18).
3. **Desktop toast over the zoom bar: fixed.** In `h4a-front-done-ar-1366` the toast sits above the zoom bar.
4. **Proof version: fixed.** h6a shows «نسخة ١», h6b «نسخة ٢» and h6c «نسخة ٣» / "Version 3" (ruling 19).
5. **Q2 "before" frames: accepted by ruling 20.** U2's tags read "BEFORE (with U1's line)", and its small print says so.
6. **"Printing starts soon": accepted by ruling 21.** It is listed under "Not drawn".
7. **Locked-row padding:** stays a build note (rulings 13 and 14).
- **New since my verdict:**
  - h6b and h6c show `noApproveAgain` «العميل لسه ما شافش اللمعة بعد التعديل. عدّلها وابعتله البروفة الجديدة الأول.», matching card U6 step 2. h6a keeps the first sentence (ruling 23).
  - The h1e, h2d and h2e order-page frames have no blue "reviewing" box beside the waiting-for-approval box (ruling 24).
- **Sums, checked on the frames:**
  - 330 / 405 (h1b, h1d, h1e);
  - 380 / 455 (h1c, h1f, h2, h1h-team);
  - 480 (h5a to h5c, and h5a-cart, with 555 in notes-E);
  - 430 (h5d);
  - 240 (h3).
- **Owner's rules:**
  - «المطبعة أو الورشة» is used;
  - the fee is +٥٠ / +EGP 50;
  - nothing says the card is black printed on white paper;
  - payment is in advance;
  - nothing new implies printing in house;
  - each card names who builds (the «editor» chat for the editor's parts, the main chat for the rest).
- **Sheet pages:** U1-a to U6-c each end with their question box. Every picture has a BEFORE or AFTER tag, and the U2 BEFORE pictures say "with U1's line". I saw nothing cut and no picture under the wrong step, although I checked the pages only at a reduced size.

**Remaining items**

| # | Where | What and how it should read | How serious | Who fixes it |
|---|---|---|---|---|
| A | cards.md U4, "Small print" | The explanation of the price is wrong. h4a is her own gloss after she changed both sides to the front, not a team item. The 380 is a card printed on both sides (200) plus front gloss (180). OLD: "the price in the first picture is 380 (front, with our team placing it)." NEW: "the price in the first picture is 380 (a card printed on both sides, 200, with gloss on the front, 180)." | must fix before Management sees it | UX designer |
| B | cards.md U5, step 1, English | The quote does not match the frames (h5b, and t02a in the second sheet). OLD: "Our team places the gloss on the front. You see it in a proof first." NEW: "Our team will place the gloss on the front. You'll see it in a proof first." | should fix | UX designer |
| C | cards.md U4, step 3 | The English twin `h4c-count-en` shows "42 of 500", because the English note is longer. OLD: «٣٢ من ٥٠٠» / "32 of 500" NEW: «٣٢ من ٥٠٠» / "42 of 500" (each in its own picture) | should fix | UX designer |

Once A is fixed, the sheet is ready for Management.
