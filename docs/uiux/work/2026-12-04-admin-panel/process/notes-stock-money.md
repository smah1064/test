# Stock and money (pages 5 and 6): notes on the pictures

Source: only `study/verify/process-stock-money.md` sections 1B, 1C, 1D, 1E (stock) and 2B, 2C, 2D, 2E (money).
Look: the style block of pages 1 to 4 copied as it is (same Cairo font files, sizes, role chips, step cards, stage
line, exception cards, question cards). Nothing new was added to the design system. Pages 1 to 4
(`index.html`, `process-01.png` to `process-07.png`) were not touched.

Built by `/tmp/claude-0/s/648517087483/scratchpad/admin/process-draw-2/build.js` (writes `stock-money.html`; the
style is read from `css.txt` in the same folder, extracted unchanged from the first designer's script) and
`render.js` (Playwright, 390 px, deviceScaleFactor 2, one PNG per sheet, from process-08). Checked by the script:
no console or loading errors, scroll width 390 (nothing sideways), smallest text 14 px, no text cut inside a box.

## The pictures

Each page needed four pictures, not two: the twelve steps alone are about 3,350 px tall, over the 2,300 px limit.
The top label says "Page 5 · Stock · part n of 4" and "Page 6 · Money · part n of 4".

| Picture | Page | What it shows | Height (CSS px) |
|---|---|---|---|
| process-08.png | 5, part 1 | Role legend; S1–S2 (Set up), S3–S7 (Buy and receive) | 1880 |
| process-09.png | 5, part 2 | S8–S10 (Out to a printer or workshop), S11 (Back and counted, with the note "Same order as page 1, step 10. Which comes first is question 6."), S12 (Counts and returns) | 1705 |
| process-10.png | 5, part 3 | When something goes wrong: cards A–J | 2090 |
| process-11.png | 5, part 4 | What rests on memory (4 hand-offs) and Please confirm: questions 5 and 6 | 1608 |
| process-12.png | 6, part 1 | Role legend; M1 (Set up), M2–M3 (Money in), M4–M5 (What we owe, and paying it) | 1652 |
| process-13.png | 6, part 2 | M6–M9 (the same group, continued), M10 (Money back), M11–M12 (The books and the month) | 1946 |
| process-14.png | 6, part 3 | When something goes wrong: cards A–I | 1913 |
| process-15.png | 6, part 4 | What rests on memory (5 hand-offs); questions 7 and 8; the closing "Reply “yes” … (for example S4 or M7)." | 1772 |

Steps are S1–S12 and M1–M12 in the same black circles as pages 1–4. Who does it: the same role chips; where the
record names no person, a plain chip ("The dashboard" for S3 and M3; "Not decided: question 5" for S4). S11 shows
Operations → Storekeeper → Management, in page 1's order, as the task asked; question 6 asks which comes first.
Exception cards are lettered per page (A–J stock, A–I money). The green outcome line is used only where the record
states an outcome; amber where it leads to a question or the record says it is not worked out. Question 8 is the
one "We recommend: NO" (same chip as YES), with "“8 no” means it waits for you", because "yes" there would
mean Finance may do it alone.

## Wording choices

- No accounting words: "what we owe them", "their statement" (as the record's own line names it), "counted in the
  month's sales and profit", "the books". The record's "becomes the customer's credit" (2C.1) is written "stays
  with us as the customer's balance"; 2C.7's "days of credit" is "days to pay".
- "The house" never used; "printer or workshop" throughout; "supplier" only for blanks, production supplies and
  packaging. "Transfer" between stock places is "a move between places".
- The record's "page 4" (the order map's check) is page 1, step 11 in the drawn document.

## Left out, and why

- The "What it leads to" column of 1B and 2B as its own line: folded into the step's one line only where it changes
  who acts next or where the thing goes (S2 "cannot be received or handed over before", S5 the storekeeper's list,
  M4 «مستني موافقة الإدارة», M6 the no-price flag, M10 the approval). Dropped: S6 "pieces are on the shelf", S7
  "difference leaves Finance's list" (kept as card A's outcome), S9 "slip printed or sent by WhatsApp with its day
  back", S10 "cost is on that printer's or workshop's work the same day", S11 "good pieces used for the order",
  S12 "numbers change only after Management decides", M2 "shows in Vodafone Cash or InstaPay by itself", M3 "Finance
  and Management read the month", M7 "jobs marked as matched", M9 "the place's balance drops", M10 "leaves its place".
- Long screen paths cut to the main path: S5 (the storekeeper's row «فاتورة بضاعتها لسه متاستلمتش» shortened to its
  button «استلم وعِدّ»), S7 (the storekeeper can also tie goods to a bill already entered: kept in card B).
- 1C card E: "(the map's X7; read by the map, not run here)" and card H "(Read, not run.)": method notes. 1C's "supplier
  is late exists only as nothing happens" note: it is card C.
- 1D, kept only the hand-offs where the next person is not told: 3, 5, 6, 8. Left out: 1, 2, 4, 7 (each is a row on
  the next person's screen) and 9 (one blank, two ways out: «اصرف» beside the slip; it is a double path, not an
  untold hand-off; page 1's hand-off 6 already mentions the old «اصرف»).
- 2D, kept 4, 5, 7, 8, 9. Left out 1 (Customer → Finance: a tile and a message), 2 (Finance → Management: the count
  on «الموافقات»; its "no deadline" is card D), 3 (Management → Finance: «طلباتي للموافقة»), 6 ("page 5, hand-off 2",
  told by a card).
- 1E and 2E: the dropped questions and the questions moved to the study (proposals), and every "Not answered:" source
  line (internal references). 2E's "D-10 covers a deposit with no partner named": internal.
- Sections 1A, 1F, 1G, 2A, 2F, 2G and Part 3: not used, as the task says.

## For the chief of staff

- Eight pictures, not four: send them in order 08 to 15, after 01 to 07.
- If he answers question 6 "yes", page 1 step 10 and S11 both need redrawing to "storekeeper, then Operations".
