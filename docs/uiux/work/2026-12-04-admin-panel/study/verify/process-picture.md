# Review of the process picture, before the owner sees it (round 1)

Task `2026-12-04-admin-panel`. Design QA reviewer, for the chief of staff, 4 Dec 2026, 13:00 to 13:50 Cairo.

Reviewed: the seven pictures `process/process-01.png` to `process-07.png` (pages 1 to 4 of "The life of an order"),
their source `process/index.html` and the UI designer's `process/notes.md`.
Checked against: `study/verify/process-order.md` sections B (flow), C (exceptions), D (hand-offs), E (questions),
called "the record" below; `CLAUDE.md`; `brief.md`; `docs/uiux/reference/review-checklist.md`, `standards.md`,
`writing-guide.md`; `docs/uiux/README.md`.
Nothing was edited: the picture, its page and the notes are as the UI designer left them.

---

## Verdict: pass with fixes. Do not send it as it is.

Pages 1 to 3 say what the record says: the 16 steps in the record's order, the 20 exceptions, the 16 hand-offs,
all 52 Arabic names. No owner rule is broken. Nothing is cut, squeezed or on top of other text.

What stops it is page 4. **A plain "yes" can be read as a yes to the four questions, and each of the four changes
how the work or the dashboard runs.** Two must-fix items (1 and 2), both about what his answer would mean. They
are changes of words and labels, not of the drawing. After them and the "should fix" rows that touch truth
(3 to 9), the picture can go. Round 2 can be limited to page 4 and the changed lines.

Counts: 2 must fix, 11 should fix, 9 cosmetic.

---

## The seven checks

| # | Check | Result |
|---|---|---|
| 1 | Every step, role, screen name and exception is in the record; nothing of the main line missing or reordered | **Met, with four small corrections.** 16 of 16 steps, same order, same roles. 20 of 20 exceptions (cards A to T = C1 to C20, each with the record's step). 16 of 16 hand-offs. Missing from the main line: the hold (issue 6). Three lines say more than the record (issues 7, 8, 9). The record's column "what the customer sees" is left out on purpose (`notes.md`): that makes his yes cover less, not more. |
| 2 | Arabic names spelled as in the record, in the right order | **Met.** 86 Arabic pieces, 52 different. 51 are letter for letter the record's names; one is a cut of the record's name (issue 14). All 52 are also in today's dashboard code, letter for letter. Every piece is its own right-to-left unit on one line; I read each one on the pictures (also the mixed ones: «فيلم DTF», «إرسال للمطبعة/الورشة», «سليمة ✓», «منتج جاهز (مرتجع)», and the two-line tick text of question 2). |
| 3 | The owner's rules | **Met.** No "supplier" and no "the house" for a maker; no "owner", "shop", "store", "materials", «محل», «مورد», cash on delivery or stock job anywhere. The makers are "printer or workshop" all 22 times. Page 1 opens with "Nothing is made in house"; «لزقها لي» is "stuck on its glass here, by us" (step 13). "Pays in advance only: Vodafone Cash or InstaPay" (step 1). "Management" 35 times. Blanks are "blanks" only. |
| 4 | A non-technical reader understands each line | **Partly.** No code, file, field, issue or order numbers. But: "the server", "state" (twice), "row", "the gap", "tile" unexplained, and a few lines only the team can read (issue 11); the hold is never introduced (issue 6); step 8's chip is unexplained (issue 5). |
| 5 | It reads on a phone | **Met, except five small words.** Measured below. Contrast fails only on "or" / "then" between role chips (issue 10). Smallest text 14 px. Nothing outside its card, cut or overlapping. Each picture is 1,516 to 2,217 px tall (1.9 to 2.8 phone screens), under this morning's sheets (up to 2,492 px), which he read and answered. |
| 6 | Questions are yes/no, each with a recommendation, none already answered | **Met in form.** Four questions, each "We recommend: YES" and "Reply N yes / N no". Questions 2 and 3 each carry more than one decision (issue 12). None is answered in what I searched (list at the end). Question 3 says which part he already decided. |
| 7 | A "yes" cannot be read as approving a change; the picture describes today | **Not met.** Issues 1 and 2 (must fix), 3, 4, 5 (should fix). |

---

## Issues

Severity: **must fix** (do not send before it is fixed), **should fix** (fix in the same pass), **cosmetic**.

| # | Page and place | What is wrong, and what it should be | Severity | Who fixes |
|---|---|---|---|---|
| 1 | Page 4 (`process-07.png`): the pink box at the end; the title "Please confirm"; the line under it | The box says: 'Reply "yes" if this is how it works, or tell me the step number that is wrong.' It closes the page of questions, right under four chips "We recommend: YES", on a page titled "Please confirm". He answers briefly: "Yes for all", "Yes for 1 to 3" (his words of 4 Dec, `../2026-12-04-owner-questions/owner-decisions.md`). A plain "yes" here can be read, by him or by us, as yes to the four questions. Each of the four is a change: 1 the hold rule, 2 the cancel form's tick, 3 a second delivery at our cost, 4 a new message in the dashboard. Nothing on the picture says what a plain yes covers, that it changes nothing, or that a yes to a question means "draw it for me first" (his rule: a picture first). **Should be:** two separate asks. (a) The confirmation in its own box, away from the questions (first on page 4, or closing page 3): "Is this how the work runs today? Reply 'pages 1 to 3: yes', or tell us what is wrong. This yes changes nothing on the dashboard." (b) Above the questions: "Four open decisions. A plain yes does not answer them: answer each by its own code. A yes means we draw it and show you first. Nothing is built from this page." (c) Title "Four open decisions", not "Please confirm". | must fix | UI designer; the chief of staff settles the words of the ask |
| 2 | All pictures: the numbers on pages, steps, hand-offs and questions | Four things use the same digits: pages 1 to 4 (the pill "Page 4 of 4"), steps 1 to 16, hand-offs 1 to 16 (`process-05`, `-06`), questions 1 to 4 (`process-07`). The chips say "Reply 1 yes / 1 no"; the closing box asks for "the step number". An answer in his usual form cannot be read for sure: "Yes for 1 to 3" is pages 1 to 3 (the process is right) or questions 1 to 3 (three changes approved); "7 is wrong" is step 7 or hand-off 7. The exception cards were lettered A to T for this very reason (`notes.md`); the hand-offs and the questions were not. Pages 2 and 3 also give no way to correct a card or a hand-off: only page 1 has "Reply with the step number". **Should be:** one series each: steps 1 to 16, cards A to T, hand-offs H1 to H16, questions Q1 to Q4 ("Reply Q1 yes / Q1 no"). A reply line on pages 2 and 3 like page 1's ("card F is wrong", "hand-off H9 is wrong"). | must fix | UI designer |
| 3 | Page 1 part 1 (`process-01.png`): the line under the title | Nothing says these pages describe the work as it runs on the dashboard today. "Today" is written only in step 8, card Q and the questions. Many lines are weak points told as plain facts: cards F, J, L, P, Q, S and the grey boxes of page 3 ("Operations is not told", "Nobody tells the customer", "nobody is told a refund is due"). Under the brief's rule "approved is not a fault", his yes could later be quoted as approval of them. **Should be:** "How an order runs today, on the dashboard as it is now. Nothing here is a proposal." And in the confirmation box of issue 1: "Yes means the description is right, not that the weak points are fine: their fixes come to you as pictures." | should fix | UI designer |
| 4 | Page 2 part 2 (`process-04.png`): card Q, "(today always at our cost)" | The one line where today's dashboard goes against a rule of his: a printer's or workshop's mistake is charged to it by default (`CLAUDE.md`, 3 Dec; `docs/no-inhouse/plan.md` N-3). The record keeps it as "a gap to draw" (section E, "Dropped"). The card gives no sign of that, so his yes confirms it. **Should be:** "(today always at our cost, also when the mistake was the printer's or workshop's; your rule says they pay, and the fix will be drawn for you)". | should fix | UI designer |
| 5 | Page 1 part 1 (`process-01.png`): step 8, the role chip | "Operations (today: Management only)", in Operations' blue, with no explanation. What is true today (record A2 step 7b, A6 B4): only Management can send a film; Operations sees the button and is refused, by accident. The reader cannot tell which one is meant to be right, and a yes can be read either way (one way is a change of permissions). **Should be:** the chip says who does it today ("Management"), and one line says "Operations sees the button but is refused: a fault, to be reported". | should fix | UI designer; chief of staff for how the fault is reported |
| 6 | Page 1 part 1 (`process-01.png`): steps 1 and 3. Felt on page 2 cards A to G and question 1 | The hold is never introduced. Page 1 does not say that an unpaid order is held (24 hours unless Management changed it) and cancels itself when no payment is confirmed in time. Both are in the record's main line (B, lines 1 and 3). "Hold" is then used 8 times from card A on, and question 1 turns on it. It is the one fact left out on purpose (`notes.md`) that the later pages need. **Should be:** one sentence in step 1: "The order is held 24 hours (unless Management changed it); with no confirmed payment it cancels itself (page 2, cards A to G)." | should fix | UI designer |
| 7 | Page 1 part 2 (`process-02.png`): step 13, last sentence | "The customer gets «طلبك في الطريق»." The record (B line 13, D row 11): it is an email with the tracking number; a customer with no email gets nothing unless the team sends it by WhatsApp or phone. Hand-off 11 on page 3 says so; step 13 claims more. **Should be:** "A customer who gave an email gets the email «طلبك في الطريق» with the tracking number." | should fix | UI designer |
| 8 | Page 3 part 1 (`process-05.png`): the yellow box at the top | (a) "The dashboard sends a message for five things only": the record says it "messages the team" for five things. As drawn it is untrue: the same pictures show emails to the customer (cards A, C, F, P; hand-off 3) and to the printer or workshop (hand-off 5). (b) "(a tile on «اليوم»)" was added to "a number on a screen". It is not in the record and not true for all: hand-off 6 is the storekeeper's list, 12 is marks on three other screens, 15 has the menu count and «طلباتي للموافقة». **Should be:** "The dashboard tells the team about five things only…"; "Everything else is a number on a screen (most are tiles on «اليوم»)". | should fix | UI designer |
| 9 | Page 2 part 1 (`process-03.png`): card E, the green line | "→ On as paid." The card's own second case ("Management alone saves it as credit") does not go on as paid. The line is not in the record. **Should be:** "→ On as paid, or kept as the customer's credit." | should fix | UI designer |
| 10 | `process-01.png` steps 3, 4, 6; `process-02.png` steps 10, 15: the small words between the role chips | "or" (4 times) and "then" (once) are 14 px regular `#7b8394` on white: **3.81:1**, under the 4.5:1 for text (measured). They say who does the step. `#7b8394` is the old hint grey; he approved the darker one today (#258, live: `--ink-3: #646b7a`, `public/css/styles.css:4`). **Should be:** `#646b7a` (5.35:1 on white). | should fix | UI designer |
| 11 | Plain words, in these places | Lines a reader outside the team will not follow. (a) `process-05` hand-off 5: "An email the server sends" → "an email the dashboard sends by itself". (b) `process-04` card S: "There is no state for it"; `process-06` hand-off 10: '"Packed" has no state' → "the dashboard has nowhere to mark it" / "nothing records that an order was packed". (c) `process-04` card L: "its row does not change" → "the job's line on the screen shows nothing". (d) `process-06` hand-off 9: "the gap" (twice) → "the spoiled or missing blanks". (e) `process-03` card E: "from the same box": no box was named → "in the order's payment box". (f) "tile": 11 times from step 2 on, explained only on page 3 → explain it at step 2. (g) `process-05` hand-off 8: "A film's pieces, one by one." → "Each piece of a DTF film is marked back one by one." (h) `process-06` hand-off 10: "«لزقها لي» is only words on the wrap's line." → "Only a line of text on the wrap reminds the packer to stick it on; nothing records that it was done." (i) `process-04` card R: "only for what the order took from our stock": say what it means. (j) `process-03` card A: "Never paid: … the part paid becomes…" → "Rest never paid: …". These words came from the record, which was written for us; the record can stay as it is. | should fix | UI designer |
| 12 | Page 4 (`process-07.png`): questions 2 and 3 | Each asks more than one thing under one yes. **Question 2:** (1) the piece waits for his decision, and (2) the old tick goes. The sentence is cut by the Arabic block and ends '("…can be sold again"), go?', which is hard to read. Should be: one question ("Should that piece wait for your decision, like a piece a customer sent back?") and a plain line after it ("If yes, this tick leaves the cancel form:" + the Arabic). **Question 3:** one yes carries four things, among them who pays ("at our cost"), the part most likely to get another answer (a wrong address is the customer's). Should be: the cost on its own line or in bold ("Who pays the second delivery: us (we recommend)"). The tick was not his decision (built from QA #50, 29 Nov; his yes there was on coupons), so question 2 needs no "changes what he approved" mark. | should fix | chief of staff, with the UX designer for the words; UI designer redraws |
| 13 | The whole picture: what one yes is asked to cover | 7 pictures, 14,104 px in all (18 phone screens of 780 px), 56 cards, about 2,800 words, for one "yes". Each picture alone is no longer than this morning's, but these are all text. Pages 2 and 3 (36 cards) will be skimmed, and the yes would still cover them. **Should be:** ask the yes for page 1 (the 16 steps); offer pages 2 and 3 as "tell us if anything here is wrong"; or let him answer page by page with the labels of issue 2. | should fix | chief of staff |
| 14 | Page 1 part 2 (`process-02.png`): step 13, the Screen line | «سجّل الشحن» is a cut of the button's name. The record and the dashboard have «سجّل الشحن (شركة ورقم التتبع)» (`public/js/i18n.js:1926`). Write the whole name, or take the «» off. | cosmetic | UI designer |
| 15 | Page 1 part 2 (`process-02.png`): step 15, the role chips | "Customer → Operations → Finance or Management" reads as if every report goes on to Finance or Management. The record: "Finance or Management for money". Add "(for money back)". | cosmetic | UI designer |
| 16 | Page 1 part 1 (`process-01.png`): steps 1, 2 and 5, the label "Screen" | Under a Customer chip, "Screen" shows dashboard screens, as if the customer used them. The record's "Not on the dashboard. The order appears in…" was dropped from step 1. "On the dashboard" as the label reads right. Step 5 says twice that a new version returns to Review. | cosmetic | UI designer |
| 17 | `process-02`, `-04`, `-06` (each "part 2"): the top | They carry the title only. Opened alone, `process-06` does not explain "They learn" and "On memory / outside", and the role colours are explained only on `process-01`. Repeat the one-line explanation. | cosmetic | UI designer |
| 18 | Page 1 part 1 (`process-01.png`): step 8 | "to a DTF printer" can be read as a machine, on a page that opens with "Nothing is made in house". "to a printer that does DTF" keeps it a business. | cosmetic | UI designer |
| 19 | Pages 1 (`process-01`, `-02`): the coloured stage lines | They reuse the role colours with another meaning. REVIEWED is the Storekeeper's violet and SHIPPED is Management's red, while PAID (Finance's green), SENT (amber) and BACK AND CHECKED (Operations' blue) happen to match their roles. Match all, or use one neutral colour. The seven stage names are ours (from the brief), not the record's: fine, but his yes does not approve them as an order for the menu. | cosmetic | UI designer |
| 20 | All pictures: text size | 14 px is the smallest (the Screen lines with the Arabic names, chips, card labels, the green lines, the "why" lines). When a picture fills a 360 px phone it shows at 12.9 px. Above the design system's floor (12 px), but this morning's sheet kept 16 px. If there is room after the cuts of issue 13, 15 px for the Screen lines. | cosmetic | UI designer |
| 21 | `process/index.html` | The sheet is a fixed 390 px: at 360 px the page scrolls sideways (scroll width 390). Send the pictures, not the page. | cosmetic | chief of staff |
| 22 | `process-06` hand-off 16; all pages | (a) "The rest is on the money page" sits under "On memory / outside" and points to a page he does not have yet. (b) "card" means both this picture's cards ("Card O") and the dashboard's ("the job's card", "the order's card"). | cosmetic | UI designer |

---

## What I checked, and how

**Read.** `brief.md`; the record's sections B to E (and A, for steps 3, 8 and the cancel tick); `process/notes.md`;
`process/index.html` (all 273 lines); the checklist, the standards, the writing guide, `docs/uiux/README.md`.

**Looked.** All seven pictures, cut into 24 pieces at full size (780 px wide), plus close-ups of the lines that
mix Arabic and English.

**Compared with the record, line by line.** Steps 1 to 16 against B; cards A to T against C1 to C20 (text, step
and where the order goes next); the yellow box and hand-offs 1 to 16 against D; questions 1 to 4 against E. The
step numbers on the hand-off cards and the green "next" lines of cards B, E, I, L, M, N and P are the UI
designer's, not the record's: all follow from the record except card E's (issue 9).

**Arabic.** A script took every Arabic piece out of `index.html` and searched the record's sections B to E and
today's code (`public/js`, `src`, `public/admin.html`) for it, letter for letter: 86 pieces, 52 different, 51
exact, 1 a cut (issue 14), 52 of 52 in the code. No Arabic outside its own right-to-left unit except the logo.

**Measured** (Playwright, Chromium, `index.html` at 390, 360 and 412 px):
- The seven pictures are exactly what the page draws now: a fresh picture of each sheet, 0 pixels different.
- No console or loading errors. Cairo loaded from the local files (Latin 400 and 700, Arabic 700; no Arabic text
  is regular weight).
- 562 pieces of text: 14 px (289), 15 px (196), 16 px (57), 17 px (6), 18 px (7), 24 px (7).
- Contrast: 70 different text styles. One fails: the joiners, 3.81:1 (issue 10). The next lowest are 5.01:1
  (the logo; the white numbers on the red question circles); everything else is 6.6:1 or more.
- Nothing outside its sheet or its card's padding, nothing clipped, no two blocks overlapping (0, 0, 0).
- Heights: 2,196, 1,822, 2,201, 2,130, 2,217, 2,024 and 1,516 px. Tallest card: question 2, 380 px. Longest
  Arabic piece: 342 px (the tick text, on two lines in its own block).
- With the phone set to dark the page stays light: 0 pixels different.
- At 360 px the page itself scrolls sideways (issue 21).

**The owner's rules.** A search of the picture's text for the words the rules forbid (row 3 of the checks), then
each use of "printer", "workshop", "blank", "made", "pay" and "Management" read in its sentence.

**The four questions, for an earlier answer.** `CLAUDE.md`; `study/decisions-digest.md`; the 4 Dec
`owner-decisions.md`; `docs/no-inhouse/plan.md`; `docs/uiux/payment-step-2026-11-28/`; issues #50, #61, #161 and
#202 with their comments; seven searches of the issues and the 45 most recently updated ones (read only, 13:40
Cairo). None of the four is answered, and no other chat has asked them. Two things to keep in mind:
- Question 4 sits next to the delivery promise, on which Management said "Please don't ask again" (#161, 2 Dec)
  and "No … Don't ask again" (question 7, 4 Dec). It is fine as drawn, because it asks only about telling the
  customer. It must not grow into a question about the days.
- The reminder email, 6 hours before the hold ends, also goes to a customer who already uploaded a screenshot
  (#61). It supports the recommendation on question 1; it is not on the picture and need not be.

Scripts, logs and the cut pictures: `/tmp/claude-0/s/648517087483/scratchpad/admin/process-qa/` (`measure.js`,
`measure.log`, `measure.json`, `arabic.js`, `tiles/`).

## Not checked

- Whether the record itself is right: it was checked in its own round, and I did not walk the dashboard again.
  Cards H, M, S and T rest on the code only (the record's "not walked"); the picture does not say so.
- The pictures on a real phone, and inside the app he reads them in (how it shows a picture 5.6 times taller
  than wide, and in which order it lists seven of them).
- Pages 5 and 6 (stock and money): not drawn yet.
