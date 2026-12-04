# Review of the process picture, pages 5 and 6 (stock and money), before the owner sees them (round 2)

Task `2026-12-04-admin-panel`. Design QA reviewer, for the chief of staff, 4 Dec 2026, 14:18 to 14:40 Cairo.

Reviewed: the nine pictures `process/process-08.png` to `process-16.png` as redrawn at 14:17 Cairo (page 5, stock,
parts 1 to 4; page 6, money, parts 1 to 4; and the new picture of the four questions), their source
`process/stock-money.html` and the UI designer's `process/notes-stock-money.md`.
Checked against: `study/verify/process-stock-money.md` sections 1B to 1E and 2B to 2E, called "the record" below;
`process/process-01.png` and `process-02.png` and the text of pages 1 to 4 in `process/index.html` (unchanged since
13:51: the same text, the same pictures pixel for pixel); `CLAUDE.md`; `brief.md`; round 1 of this review.
Nothing was edited. Round 1's full text is kept at
`/tmp/claude-0/s/648517087483/scratchpad/admin/qa-stock-money/r2/round1-record.md`; its 22 issues are listed
below, one by one.

---

## Verdict: pass with fixes. Two one-line changes on these nine pictures; no third round.

All seven must-fix issues of round 1 are fixed, and the fixes broke nothing.

What his answer means is now safe. The yes on the description is asked once, in its own box at the end of page 6
("Reply 'pages 5 and 6: yes'… This yes changes nothing on the dashboard"). The four questions are on their own
picture, under their own codes (Q5 to Q8), under the line "A plain yes does not answer them… A yes means we draw
it and show you first. Nothing is built from this page." All recommended answers are now "yes" (Q8 was turned);
Q7 asks a fact and recommends nothing. Q5 and Q6 say what he already decided. The parcel coming back is drawn in
page 1's order.

What is left:
- **On the nine pictures: two should-fix lines, both new** (issues 23 and 24): one sentence of S3 lost its "if",
  and Q7 sits under a heading and a box that do not fit it. One clause each. A look at the two changed lines is
  enough afterwards.
- **Not on the nine pictures: four points for the chief of staff** (next section): page 2's card M and page 1's
  step 7 still say something else than page 5; the record still carries six lines the pictures were corrected
  away from; one yes is asked for eight pictures.
- **Cosmetic: 10 rows.** None changes what his yes means.

| | Round 1 | Now |
|---|---|---|
| Must fix | 7 | 0 (all seven fixed) |
| Should fix | 11 | 2 on the nine pictures (both new: 23, 24); 4 not on them (10 and 11 on pages 1 and 2; 18, a choice; 25, the record). 8 fixed, and 10 fixed as far as page 5 goes. |
| Cosmetic | 4 | 10 (round 1's 19 to 22, still open in whole or in part; 6 new: 26 to 31) |

---

## For the chief of staff: not on the nine pictures

1. **Page 2, card M, still says the opposite of page 5 (round 1's issue 10).** `process-04.png`, card M, "At step
   6 · No blank on our shelf": "Never a stop: the blank is issued anyway and goes on the buying list. → Step 6
   goes on." Page 5 now says one thing in S3 and card SD: the job waits («مستني الخامة السادة»), and "It can be
   sent with our blank only after the blank is received (S6) or counted." He is asked for a yes on both pages.
   What each rests on: page 5's line was seen on the running copy (the send was refused: «الرف عندنا عليه ٠ بس …
   استلم اللي وصل الأول (إذن استلام)، أو اجرده», record 1A.3; the refusal is in `src/wh-house.js:366`). Card M
   rests on words read in the code, never walked; those words belong to the storekeeper's older «اصرف» list
   (`public/js/i18n-admin-warehouse.js:143`: "issued anyway, and on the 'to buy' list"), not to the slip that
   step 6 makes. So card M is the one to change, by the designer of pages 1 to 4. If you want it settled by eye
   first: one walk (a paid job whose blank is at 0, press «إرسال للمطبعة/الورشة») shows whether the send is
   refused or goes without the blank. Settle it before the sixteen pictures go together: it is the one place
   where two yeses would confirm two different things.
2. **Page 1, step 7, still tells the rule as the exception (round 1's issue 11).** `process-01.png`: "Hands the
   blanks over when the sender could not". Page 5 (S8, S9): Operations sends, nothing leaves the shelf, the
   storekeeper hands over; the blanks go at once only when Management or a chosen cover sends. Step 7 is not
   false, but the two pages give opposite pictures of the usual day, and the new menu is to follow these pages.
   Words for step 7: "Hands the blanks over: one press on the waiting slip. (They go at once with the send only
   when Management or a chosen cover sends: page 5, S9.)" For the designer of pages 1 to 4.
3. **The record still carries six lines that the pictures were corrected away from (issue 25).** The pictures are
   right; `process-stock-money.md` lags: 1C.6 "The job is made again free" (card SF); 1B line 3 and 1C.4 "never
   a stop" beside "cannot go on a slip" (S3, card SD); 2C.6 "the difference stays on their account" (card MF);
   2B line 11 "machines" (M11); 2E.1 "Recommendation: yes, and we type each one's days today" (Q7); 2E.2, asked
   so that the recommended answer is "no" (Q8). Until it is corrected, the next person who compares the two will
   find six differences. The correction is the QA reviewer's, in a task that names that file.
4. **One yes is asked for eight pictures (round 1's issue 18).** Pages 5 and 6: 24 steps, 19 cards, 9 hand-offs,
   17.7 phone screens of 780 px (20.1 with the questions' picture, about 3,300 words in all). Every picture of
   steps and cards now ends with its own reply line and every part has its own code, so he can answer part by
   part. Say so in the
   message that goes with the pictures, and count as confirmed only what he names. No redraw is needed.
5. **To confirm, as the UI designer asks** (`notes-stock-money.md`): Q6's words and Q8 turned are the words round
   1 proposed, and they read as meant on the picture; they differ from the record's 1E.2 and 2E.2 on purpose
   (point 3). The label of `process-16.png` ("Pages 5 and 6 · open decisions") is fine as a label; issue 27.
6. **Reading his reply.** As for pages 1 to 4: only an answer with a Q code answers a question. "Yes", "Yes for
   all" or "Yes for 5 and 6" is at most the yes on the description. A "Q7 yes" without the days changes nothing:
   it only opens the question "how many days, for each one".
7. **Send the nine pictures in order, 08 to 16, after 01 to 07, not the page.** `stock-money.html` is fixed at
   390 px and scrolls sideways on a 360 px phone (issue 22).

Searched again at 14:22 Cairo for an answer of his to the four questions: none (details at the end).

---

## The eight checks

| # | Check | Result |
|---|---|---|
| 1 | Every step, role, screen name and exception is in the record, in the same order; nothing of the two flows is missing | **Met.** 24 of 24 steps (S1 to S12 = 1B lines 1 to 12; M1 to M12 = 2B lines 1 to 12), in the record's order, with the record's people; S11 has Operations in front and after, as the task asks (check 8). A script set each step's Arabic screen names beside the record's column: all 24 steps carry the record's names in the record's order; S5 and M6 add one name each from the record's next column («استلم وعِدّ», «من غير سعر: حدده»). 10 stock cards (SA to SH = 1C 1 to 8, SI and SJ = the two missing cycles) and 9 money cards (MA to MH = 2C 1 to 8, MI = the missing cycle), same order. 9 hand-offs: 1D rows 3, 5, 6, 8 and 2D rows 4, 5, 7, 8, 9, in order, under a line that says they are a choice (issue 21). The lines round 1 found wrong (S11's order, stock hand-off 4, stock card F, money cards F and I) now say what is true. Where the pictures knowingly differ from the record's words: the six lines of point 3 above, S11's people, and Q6's wording; each is a correction round 1 asked for. Every changed line was read against the record (a line-by-line comparison of round 1's text with round 2's: no change outside the UI designer's list). |
| 2 | Arabic names spelled as in the record, in the right order | **Met.** 128 Arabic pieces, 67 different (round 1: 124, the same 67). All 128 are letter for letter in the record's sections 1B to 1E and 2B to 2E. 66 of 67 are in today's dashboard files letter for letter; the last is the quote with "…" («الإدارة حطت فلوس: …»). Each piece is its own right-to-left unit, on one line (none breaks), with « on its left and » on its right (measured for all 128). On every line with several names, they stand left to right in the order the record gives them (measured: 81 pairs in 47 lines, none out of order; M11's eight names looked at in a close-up). |
| 3 | The owner's rules | **Met.** "Supplier" 14 times, each a seller of blanks, production supplies or packaging (each read in its sentence); «مورد» only inside the screen names «الموردين والمطابع والورش» and «مورد جديد». Makers are "printer or workshop" / "printers and workshops" all 28 times; never "printer" or "workshop" alone; never "the house". Blanks, production supplies and packaging are named apart everywhere; "supplies" never stands alone now (5 uses, all "production supplies"). "Nothing is made in house" under page 5's title; packaging goes to "our packing table". "Payment is in advance only" twice on page 6; no cash on delivery. "Management" 45 times, "owner" 0. Only paid jobs are sent (S8); nothing is made ahead. A returned made piece: "Management alone keeps it (for a matching paid order or a gift) or wastes it" (S12), and H20 says Management is told. "Machines" is now "the equipment list" (M11). His decisions of 2 and 3 Dec are told as his decisions (S4, Q5, Q6). |
| 4 | A non-technical reader understands each line | **Met, except two lines.** No code, file, field, issue or decision numbers (searched: 0). No accounting words (searched: "account", "credit", "booked", "ledger" and six more: 0). Round 1's seven unclear lines are reworded. New: S3's third sentence has lost its condition (issue 23); Q7 does not fit the heading and the box above it (issue 24). |
| 5 | It reads on a phone | **Met.** Measured below. No text under 14 px. No contrast under 4.5:1: the joining words "or", "then", "and" are 5.35:1 now (round 1: 3.81:1). Nothing outside its card, cut or overlapping; the two-letter codes (SA, MF, H17 to H25, Q5 to Q8) each sit on one line in their box. Pictures are 997 to 2,198 px tall (1.3 to 2.8 phone screens of 780 px), under pages 1 to 4's tallest (2,286 px). |
| 6 | Questions 5 to 8 are yes/no, each with a recommendation, none already answered; the two that touch something he decided say so | **Met, with one thing to accept knowingly.** All four are yes/no and each has its chip "Reply Q5 yes / Q5 no". Q5, Q6 and Q8 carry "We recommend: YES". **Q7 carries no recommendation, on purpose** (round 1's issue 4): it asks a fact only he knows; in its place it says what follows from a yes ("tell us each one's days and Finance types them… Nothing needs to be built for this"). None is answered: looked again at 14:22 (list at the end). The two beside a decision of his say so in plain words: Q5 "You decided on 2 Dec that ordering stays outside the dashboard and the to-buy list is only to send or print. Who orders was not said."; Q6 "You decided that made pieces come back to us to be checked (3 Dec) and that our blanks are counted back (2 Dec). Who takes the parcel first was not said." Both dates and both decisions were read again in `docs/warehouse/decisions.md` (W-13, W-10) and `docs/no-inhouse/plan.md` (N-1); issue 30 is a small point on Q5's words. |
| 7 | A "yes" cannot be read as approving a change to the dashboard; the pictures describe today | **Met.** Under each title: "How stock runs today, on the dashboard as it is now. Nothing here is a proposal." (the same for money). The confirmation is its own box after H25, not under a question: "Is this how stock and money run today? Reply 'pages 5 and 6: yes', or tell us what is wrong: 'S4', 'M7', 'card MF', 'H21'. This yes changes nothing on the dashboard. It means the description is right, not that the weak points are fine: their fixes come to you as pictures." The questions' picture opens with "A plain yes does not answer them: answer each by its own code (Q5 to Q8). A yes means we draw it and show you first. Nothing is built from this page." No number is shared any more: pages are 5 and 6, questions Q5 to Q8, cards SA to SJ and MA to MI, hand-offs H17 to H25, steps S and M. Q8's "yes" is now the recommended answer, so "yes for all" cannot give Finance the partners' money. Q6 ends "If yes, both pages are redrawn with the storekeeper first": a redraw, not a build. Leftover: issue 24 (Q7 under "A yes means we draw it"). |
| 8 | Same document as pages 1 to 4; the parcel coming back in page 1's order | **Met.** The style block is the one of `index.html` as it stands, line for line, plus one added line (the card's code box grows for two letters). Same header, chips, cards, boxes, colours and foot lines; pages 1 and 5, and page 4 and the questions' picture, were set side by side and looked at. The two boxes carry pages 3 and 4's words with only the page names and codes changed. S11: chips "Operations then Storekeeper then Operations and Management (a loss)"; "Operations takes the piece in (page 1, step 10). The storekeeper counts our blanks… Operations then checks the print (page 1, step 11)"; the note above it: "Same order as page 1, steps 10 and 11. Which should come first is Q6." Page 1 draws exactly that: step 10 "Operations then Storekeeper", step 11 "Operations". Q6 states the same three parts. Where the two parts still differ, it is on pages 1 and 2 (points 1 and 2 above) or cosmetic (issues 19, 27). |

---

## Round 1's 22 issues, one by one

| # | Was | What it was | What the pictures show now | Status |
|---|---|---|---|---|
| 1 | must fix | A plain "yes" could be read as yes to the four questions; one pink box under question 8 | `-15`: the confirmation in its own box after H25, in page 3's words. `-16`: the questions on their own picture, "Four more open decisions", with page 4's box "A plain yes does not answer them…" and "Your yes on how stock and money run today is asked at the end of page 6." The grey label "Please confirm" and the old pink line are gone. | fixed |
| 2 | must fix | 5 and 6 were pages and questions; card letters and hand-off numbers repeated | Q5 to Q8 with "Reply Q5 yes / Q5 no"; H17 to H25 ("They follow page 3's H1 to H16"); cards SA to SJ and MA to MI. Every cross reference lands (S4 "Who orders: see Q5"; the note over S11 and Q6; SC → Q5; MG → Q7; M11 → Q8; H24 → card MB; SF → page 2 cards L and K; MA → page 2 cards A to F; MB → M10; M8 → S11; SD → S6; SB → S7; the four question heads). Reply lines close `-09`, `-10`, `-13` and `-14`. | fixed (26 is its small leftover) |
| 3 | must fix | Question 8 was the one whose recommended answer was "no", in the green chip | "Should money a partner puts in or takes out wait for you, like an expense, when Finance records it?" · We recommend: YES · "No keeps it as it is today." | fixed |
| 4 | must fix | Question 7 recommended a fact and promised "we type each one's days today" | No recommend chip. It explains "days to pay" first, asks the fact, then: "If yes: tell us each one's days and Finance types them (their page → «عدّل البيانات» → «أيام الآجل»), so «متأخر» (late) means really late. Nothing needs to be built for this." "In our test copy (not your real numbers)". | fixed (24 is new, beside it) |
| 5 | must fix | S11 put the print check before the storekeeper's count; page 1 puts it after | As check 8. Q6: "Should the parcel go to the storekeeper first, to count our blanks, before Operations takes the pieces for the check?" | fixed |
| 6 | must fix | Money card F said we go on owing a difference we refused | Card MF: "With «مش موافقين على الفرق», only our jobs are matched. The difference shows on their page, outside what we owe them, until a corrected invoice comes." It agrees with the dashboard's own words (`public/js/i18n-admin-finance.js:858`, `:875`, read in round 1). | fixed |
| 7 | must fix | Questions 5 and 6 did not say what he had decided on 2 and 3 Dec | As check 6; S4: "(your decision of 2 Dec)". | fixed |
| 8 | should fix | Stock hand-off 4 claimed Management is not told of a returned piece | H20: "Management is told («مرتجعات مستنية قرارك»). Until Management decides, Operations may still send the matching job out." | fixed (28 is cosmetic) |
| 9 | should fix | Stock card F: "The job is made again, free" | Card SF: "The job goes on as it is (page 2, card L). If the piece must be made again, Operations marks it at the check (page 2, card K); the second trip is free there." It agrees with page 2's cards K and L. | fixed |
| 10 | should fix | "Never a stop" beside "cannot go on a slip"; page 2's card M says "issued anyway" | Page 5: one statement, in S3 and card SD. Page 2's card M: unchanged. | page 5: fixed (23 is new, in S3). Page 2: **open**, point 1 above |
| 11 | should fix | Page 1's step 7 tells the hand-over as the exception | Not on these pictures. Unchanged. | **open**, point 2 above |
| 12 | should fix | "or", "then", "and" between the chips: 3.81:1 | `#646b7a`, 5.35:1, 11 pieces (measured). | fixed |
| 13 | should fix | "machines" (M11) | "the partners' page and the equipment list". | fixed |
| 14 | should fix | Money card I told our test as his business, and said more than the record | Card MI: "In our test, a 6,000 EGP payment against 900 owed was taken as a normal request and waited only because of the limit. We found nothing that refuses or names an over-payment. → Not followed to the end yet." | fixed |
| 15 | should fix | "the refund is forgotten" | H24: "the refund can be forgotten." | fixed |
| 16 | should fix | Nothing at the top said the pages describe today | As check 7. | fixed |
| 17 | should fix | Seven lines of plain words (a to g) | (a) card SI "a note of blanks given out («صرف»), a production-supplies or packaging note"; (b) S4 "The buying itself is agreed outside the dashboard"; (c) card SG "the day the work is due back"; (d) M2 "…the order is then paid and can be made. If more than 5% over what is due arrived, it waits for Management and the order stays unpaid until then." (as page 2's card B); (e) card MA "cancels itself"; (f) S5 "Management's approval limit (5,000 EGP today)"; (g) card MG and Q7 "In our test copy (not your real numbers)". | fixed, all seven (29 is a small point on f) |
| 18 | should fix | What one yes is asked to cover | Reply lines and codes on every part. The ask is still one yes. | drawing: fixed; the choice: open, point 4 above |
| 19 | cosmetic | One thing, two names, across the pages | Unchanged. | open |
| 20 | cosmetic | Nine small points of labels and layout (a to i) | (i) "tell us": fixed. (f) the title repeated on a part's second picture: pages 1 to 4 do the same, so the point is dropped. The rest: open, listed below. | open in part |
| 21 | cosmetic | 9 of the record's 18 hand-offs are drawn | Unchanged; the line above them says it is a choice. | open (to accept) |
| 22 | cosmetic | The page scrolls sideways at 360 px | Unchanged (scroll width 390 at 360). | open: point 7 above |

---

## Open issues

Severity: **must fix** (do not send before it is fixed), **should fix** (fix in the same pass), **cosmetic**.
Pictures are named by their file number: `-08` is `process-08.png`. Numbers 1 to 22 are round 1's; 23 to 31 are new.

| # | Picture and place | What is wrong, and what it should be | Severity | Who fixes |
|---|---|---|---|---|
| 23 | `-08`: step S3, the third sentence | New, from the fix of issue 10. "Paid orders hold the blanks they need. What is short or running low goes on the to-buy list. **The order is taken and paid as usual and its job waits («مستني الخامة السادة»).**" The sentence has no condition: read as it stands, every paid order's job waits for its blank. It is true only when the blank is not on our shelf (the record's line 3 and 1C.4; card SD has it right, under its title "No blank for a paid order"). His yes on S3 should not cover it as a rule. **Should be:** "If a blank is not on our shelf, the order is still taken and paid as usual and its job waits («مستني الخامة السادة»): card SD." | should fix | UI designer |
| 24 | `-16`: the line under the title, the first box, and Q7 | New, from the fix of issue 4. The picture opens "Four things nobody has decided yet. Each is a yes or no." and the box says "A yes means we draw it and show you first." Q7 is neither: it asks how his printers and workshops are paid (a fact), and its own last line says "Nothing needs to be built for this." A reader meets "we draw it" above and "nothing needs to be built" below, and "Q7 yes" has no drawing to wait for. The UI designer's note says so too. **Should be:** under the title: "Three things nobody has decided yet, and one thing only you know (Q7). Each is a yes or no." In the box, after "…and show you first.": "Q7 is different: nothing is drawn or built for it; your answer is the days." | should fix | UI designer; the chief of staff confirms the words |
| 10 | `process-04.png` (page 2), card M; against `-08` S3 and `-10` card SD | Point 1 above. Page 2: "the blank is issued anyway… → Step 6 goes on." Page 5: "It can be sent with our blank only after the blank is received (S6) or counted." **Should be**, on page 2: the same statement as page 5, for example "The order is taken and paid as usual and its job waits («مستني الخامة السادة»); the line goes on the to-buy list. → Step 6 can send our blank only after it is received or counted (page 5, card SD)." If the older «اصرف» still gives a blank out with none on the shelf, say that it is the older way. | should fix | The chief of staff decides; the UI designer of pages 1 to 4 |
| 11 | `process-01.png` (page 1), step 7; against `-09` S8 and S9 | Point 2 above. | should fix | UI designer of pages 1 to 4; chief of staff |
| 25 | `study/verify/process-stock-money.md`: 1B line 3, 1C.4, 1C.6, 2B line 11, 2C.6, 2E.1, 2E.2 | Point 3 above: the record's words, not the pictures', are the ones to correct. | should fix (not on the pictures) | QA reviewer, in a task that names that file |
| 18 | Pages 5 and 6 as a whole | Point 4 above. No redraw. | should fix (a choice) | chief of staff |
| 19 | One thing, two names, across the pages | "the customer's credit" (page 2, cards A, B, E) and "the customer's balance" (`-14` card MA). "writes it off" (page 1, step 16; page 4, Q2) and "wastes it" (`-09` S12). "the buying list" (page 2, card M) and "the to-buy list" (page 5). "Whoever takes returns" (page 1, step 16) and "Storekeeper" (S12). "Finance or Management" (page 1, step 3) and "Finance" (`-12` M2). "a line «مرتجع / خصم» on what we owe them" (`-11` H19) and "their statement" (`-13` M8, `-15` H23), for the same line. "the printer's or workshop's account" (page 3, H9) and "what we owe them" / "their page" (pages 5 and 6). Pick one of each for the whole document. | cosmetic | chief of staff picks; UI designers of both parts |
| 20 | Labels and layout (round 1's a to e, g, h) | (a) The hand-off cards show a bare "S4", "M6" under the title, where the cards say "At S4" and page 3 says "Steps 2–3 · The transfer…". (b) `-08`: the legend shows "Customer" and "Printer or workshop", which no step of page 5 uses; `-12`: "Printer or workshop" is unused. (c) `-14` card MG says "At M6 and M9"; `-16` Q7 says "Steps M7 and M9, money card MG". (d) `-09` S11: the Screen line has no screen for Operations, now the first and third chip (page 1's step 10 names «استلمناها»). (e) Six words give the roles a gender from the test people: "his list" (S5; the box on `-11`), "Nothing tells him… until he counts" (H18), "His count" (Q6), "by herself" (Q8). (h) 14 px is the smallest text (556 of 843 pieces); on a 360 px phone a picture shows at 0.92 of its size, so 12.9 px, as on pages 1 to 4. | cosmetic | UI designer |
| 21 | `-11` and `-15`: which hand-offs are drawn | 4 of the record's 9 stock hand-offs and 5 of its 9 money hand-offs. Two left-out lines say something the pictures say nowhere else: stock 2 ("Finance must open «المخزن»; a difference sits until she does") and stock 7 ("while a first count waits, his list still says the items were never counted"). | cosmetic | chief of staff accepts, or the UI designer adds the two lines |
| 22 | `process/stock-money.html` | Fixed at 390 px: at 360 px the page scrolls sideways. Send the pictures. | cosmetic | chief of staff |
| 26 | `-11`, `-15`, `-16`: small leftovers of the new codes | `-11` ends "Money comes next, as page 6." and has no reply line for its hand-offs (the box on `-15` does name "H21"). "Money card MB" (H24) and "money card MG" (Q7) carry the word "money"; "card SC" (Q5) does not carry "stock": the letters already say which page. | cosmetic | UI designer |
| 27 | The page labels of the sixteen pictures | Pictures 01 to 07 say "Page 1 of 4" to "Page 4 of 4"; then come "Page 5 · Stock", "Page 6 · Money" and "Pages 5 and 6 · open decisions", a page with no number after "of 4". **Should be:** one count for the whole (for example "Page 5 of 7", "Page 6 of 7", "Page 7 of 7 · open decisions on stock and money", and "of 7" on pictures 01 to 07), or no "of" anywhere. | cosmetic | chief of staff decides; UI designers of both parts |
| 28 | `-11`: H20, under "the hand-offs where the dashboard does not tell the next person" | The card opens "Management is told". The one who is not told is Operations; the card says it only by what follows. **Should be:** "Management is told («مرتجعات مستنية قرارك»); Operations is not. Until Management decides, Operations may still send the matching job out." | cosmetic | UI designer |
| 29 | `-08` S5 and `-12` M1: "(5,000 EGP today)" | 5,000 is the value the dashboard starts with (`src/acct-routes.js:362`) and the one in our test copy; Management can change it (M1 says so), and the live setting was not looked at. Page 1 has a form for this: "24 hours (unless Management changed it)". **Should be:** "(5,000 EGP, unless Management changed it)". | cosmetic | UI designer |
| 30 | `-16`: Q5, "You decided on 2 Dec that ordering stays outside the dashboard and the to-buy list is only to send or print." | The sentence is the decision record's (`docs/warehouse/decisions.md`, W-13, "Choice"); his own words on the issue were "Reordering: a warning only." The meaning is the same; "only" is ours. Closer to him: "You decided on 2 Dec: reordering is a warning only. Ordering itself stays outside the dashboard; the to-buy list is to send or print." | cosmetic | UI designer; chief of staff |
| 31 | `-09`: S11's chips; `-16`: Q6, "Pages 1 and 5 draw today's order" | (a) The chips wrap after the second "then": the second row reads "Operations and Management (a loss)", as if the two acted together; in the sentence Management's part comes before the check. (b) "today's order" says more than is known: nothing on the dashboard fixes whether the count or the check comes first (H18: "Nothing tells him"); the pages draw one order. The note over S11 already says the order is open. **Should be:** (a) keep "Management (a loss)" right after "Storekeeper", then "then Operations"; (b) "Pages 1 and 5 draw it in this order: …". | cosmetic | UI designer |

---

## Did the fixes break anything? No.

- **The pictures are the page.** A fresh picture of each of the nine sheets: 0 pixels different from
  `process-08.png` to `process-16.png` (also true for 01 to 07 and `index.html`).
- **Nothing changed that was not meant to.** Round 1's text and round 2's were compared line by line: every
  changed line is in the UI designer's list of 18 changes; no other sentence, number or name moved.
- **Layout.** No console or loading errors; nothing outside its sheet or card, nothing clipped, no two blocks
  overlapping, no Arabic name wider than its card or broken over two lines (0, 0, 0, 0). The new two-letter codes
  fit their boxes on one line. S11's four chips wrap to two rows without touching.
- **Numbers and references.** Steps S1 to S12 and M1 to M12, cards SA to SJ and MA to MI, hand-offs H17 to H25,
  questions Q5 to Q8: each series whole, in order, used once. Every cross reference lands on the right step,
  card, question or page (read one by one, also the ones into pages 1 and 2: steps 10 and 11, cards A to F, K
  and L).
- **Arabic.** The same 67 different names as in round 1; 4 more uses (in S3, card SI, card MF's green line and
  H20); all in the record, all in order.
- **Two new sentences do not read as meant:** issues 23 and 24. One new look-alike: issue 31a.

---

## What I checked, and how

**Read.** `brief.md`; the record's sections 1B to 1E and 2B to 2E; round 1 of this review; the UI designer's
`notes-stock-money.md` (the 18 changes, and what was left to the chief of staff); the full text of the nine
sheets and of the seven sheets of pages 1 to 4, taken from the pages by the browser; the order review's round 2
(`study/verify/process-picture.md`: its verdict and its points for the chief of staff).

**Looked.** All nine pictures at full size (780 px wide), cut into 25 pieces. Page 1 beside page 5 and page 4
beside the questions' picture, set side by side. Page 1's steps 9 and 10 (`process-02.png`, top). The questions'
picture at a 360 px phone's size. A close-up of M11's eight names. `process-01.png` and `process-02.png` are the
13:51 pictures round 1 looked at in full (the same pixels); this round I looked at their top parts again and read
all their text.

**Compared with the record.** Each step's people, sentence and screens (a script set each step's Arabic names
beside the record's "Dashboard screen today" column); the 19 cards against 1C and 2C; the two yellow boxes and the
9 hand-offs against 1D and 2D; Q5 to Q8 against 1E and 2E. Then each of round 1's 22 issues against the new text
and the new pictures.

**Compared with pages 1 and 2.** The send and the hand-over (page 1 steps 6 and 7; S8, S9), the parcel coming back
(steps 10 and 11; S11, Q6), a customer's return (step 16; S12; H14 and H20), the transfer (steps 2 and 3, cards A
to F; M2, card MA), a missing blank (card M; S3, card SD), a spoiled blank (cards K and L; card SF), money back
(card P; M10, card MB). The two boxes against page 3's and page 4's, word for word.

**Measured** (Playwright 1.63, Chromium, `stock-money.html` at 390 and 360 px; `index.html` at 390 px beside it):
- Heights: 1,970, 1,750, 2,198 and 997 px (page 5); 1,697, 1,946, 2,000 and 1,222 px (page 6); 1,894 px (the
  questions). 15,674 px in all, 20.1 phone screens of 780 px (round 1: 14,566 px in eight pictures). The pictures
  are twice that (780 × 1,996 to 780 × 4,398). With pages 1 to 4 (14,979 px): 16 pictures, 30,653 px, 39 screens.
- 843 pieces of text: 14 px (556), 15 px (224), 16 px (40), 17 px (4), 18 px (9), 19 px (1), 24 px (9). None
  under 14 px.
- Contrast: 39 different text styles, none under 4.5:1. Lowest: 5.01:1 (the logo; the white codes Q5 to Q8 on
  their red circles), then 5.35:1 (the joining words), then 6.63:1 and up. Pages 1 to 4 measure the same three
  lowest values.
- Style: the style block of `stock-money.html` is that of `index.html` line for line, plus one line (`.ex-l`
  grows for two letters).
- Fonts: Cairo from the local files (Latin 400 and 700, Arabic 700); no Arabic text is regular weight.
- At 360 px the page itself scrolls sideways (issue 22).
- Tap targets, focus and dark mode do not apply: these are pictures to read, with nothing to press.

**The owner's rules.** Counts of the words the rules ask for and a search for the ones they forbid (row 3 of the
checks); then every "supplier" (14), every "printer" and "workshop" outside the pair (none) and every "supply /
supplies" (5) read in its sentence.

**Read again in the project's files** (not run): the refusal of a slip for a blank that is not on the shelf
(`src/warehouse-routes.js:104`, `src/wh-house.js:366`) and the older list's words "issued anyway"
(`public/js/i18n-admin-warehouse.js:143`), for point 1; where 5,000 comes from (`src/acct-routes.js:362`), for
issue 29; W-13 and W-10 (`docs/warehouse/decisions.md:68`, `:88`) and N-1 (`docs/no-inhouse/plan.md:15`), for the
two "You decided…" lines.

**The four questions, for an earlier answer** (14:22 Cairo, read only). The record says where it looked. I looked
again at `CLAUDE.md`; the 4 Dec `owner-decisions.md` (unchanged since this morning; a search for the four
subjects: nothing); the 25 issues updated last (none on the four subjects); the comments on #202 since 13:30
Cairo (one, of 13:47: his answer on #267, the cost of a kept return) and on #2 (none). None of Q5 to Q8 is
answered, and no other chat has asked them.

**Library documentation.** The measuring script is round 1's, whose Playwright calls were checked for version
1.63 through the Context7 connector; this round added no call of another kind (the same element pictures and
page reads), so nothing new was looked up.

Scripts, results and the cut pictures:
`/tmp/claude-0/s/648517087483/scratchpad/admin/qa-stock-money/r2/` (`measure.js`, `cmp.js`, `slice.js`,
`order.js`, `text.py`; `out/sm-w390.json`, `out/sm-w390-text.txt`, `out/ord-w390-text.txt`; `slices/`).

## Not checked

- Whether the record itself is right: it was checked in its own round, and I did not walk the dashboard. These
  lines of the pictures rest on the code only (the record's "read", "not run"): M7 (their invoice matched), M11
  (cheques, receipts, petty cash, salaries), M12 (the month's lock), stock card SE (its amber line) and card SH,
  H20, money cards MF and MI. The pictures do not say so, except MI ("Not followed to the end yet").
- Point 1 was not walked: which of the two statements about a missing blank holds at the send is argued from the
  stock check's walk and from the code, not from a new run.
- "5,000 EGP today" on the live site (this account never opens it): issue 29.
- The pictures on a real phone, and inside the app he reads them in (how it shows a picture up to 5.6 times
  taller than wide, and in which order it lists sixteen of them).
- Pictures 03 to 07 by eye this round (their text was read from the page, which they match pixel for pixel).
- English only: the pictures are in English with the Arabic screen names, as pages 1 to 4.
