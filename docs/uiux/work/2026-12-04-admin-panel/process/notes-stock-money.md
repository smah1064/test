# Stock and money (pages 5 and 6): notes on the pictures

Source: only `study/verify/process-stock-money.md` sections 1B, 1C, 1D, 1E (stock) and 2B, 2C, 2D, 2E (money).
Look: the style block of pages 1 to 4 as it stands since their 13:51 redraw, copied as it is (same Cairo font files,
sizes, role chips, step cards, stage line, exception cards, hand-off and question cards, the `.final` confirmation box
and the `.decide` box, and `--ink-3:#646b7a`). One line added after it: `.ex-l` grows to fit two letters (SA, MF),
the same way page 3's `.ho-n` grows for H10 to H16. Nothing new was added to the design system. Pages 1 to 4
(`index.html`, `process-01.png` to `process-07.png`) were not touched.

Built by `/tmp/claude-0/s/648517087483/scratchpad/admin/process-draw-2/build.js` (writes `stock-money.html`; the
style is read from `css.txt` in the same folder; round 1's script kept as `build-round1.js`, round 1's style as
`css-old.txt`) and `render.js` (Playwright, 390 px, deviceScaleFactor 2, one PNG per sheet, from process-08).
Checked by the script: no console or loading errors, scroll width 390 (nothing sideways), smallest text 14 px, no
text cut inside a box. Every picture was opened and read after rendering.

## The pictures (correction round 3)

| Picture | Label | What it shows | Height (CSS px) |
|---|---|---|---|
| process-08.png | Page 5 · Stock · part 1 of 4 | "How stock runs today … Nothing here is a proposal."; role legend; S1–S2 (Set up), S3–S7 (Buy and receive) | 1992 |
| process-09.png | Page 5 · Stock · part 2 of 4 | S8–S10, S11 (note: "Same order as page 1, steps 10 and 11. Which should come first is Q6."), S12 | 1750 |
| process-10.png | Page 5 · Stock · part 3 of 4 | When something goes wrong: cards SA–SJ | 2198 |
| process-11.png | Page 5 · Stock · part 4 of 4 | What rests on memory: H17–H20 (they follow page 3's H1–H16) | 997 |
| process-12.png | Page 6 · Money · part 1 of 4 | "How money runs today … Nothing here is a proposal."; legend; M1–M5 | 1697 |
| process-13.png | Page 6 · Money · part 2 of 4 | M6–M12 | 1946 |
| process-14.png | Page 6 · Money · part 3 of 4 | When something goes wrong: cards MA–MI | 2000 |
| process-15.png | Page 6 · Money · part 4 of 4 | What rests on memory: H21–H25; then the box "Is this how stock and money run today? Reply “pages 5 and 6: yes” …" (not under any question) | 1222 |
| process-16.png | Pages 5 and 6 · open decisions | "Four more open decisions": the box "A plain yes does not answer them … (Q5 to Q8) …", then Q5, Q6, Q7, Q8 | 1941 |

The questions now have a picture of their own, as page 4 (process-16.png is new; there was no process-16 before).
Its label "Pages 5 and 6 · open decisions" is mine: the chief of staff decides where the four questions sit and what
the label says.

## Round 3 (QA record, two issues for the UI designer; nothing else changed)

- S3 (process-08.png): the condition is back: "If a blank is not on our shelf, the order is still taken and paid as
  usual and its job waits («مستني الخامة السادة»): card SD."
- Questions' picture (process-16.png): the line under the title is now "Three things nobody has decided yet, and one
  thing only you know (Q7). Each is a yes or no."; the box adds, after "…and show you first.": "Q7 is different:
  nothing is drawn or built for it; your answer is the days." (Words for the chief of staff to confirm.) The title
  "Four more open decisions" was not named by the record and is unchanged.
- Not mine, left as they are: page 2 card M and page 1 step 7 (pages 1 to 4, read only for me), the record's six
  lagging lines (QA reviewer), the part-by-part answer (chief of staff).

## What changed in round 2 (QA record `study/verify/process-picture-stock-money.md`)

1. Two boxes, as pages 1 to 4: the confirmation box at the end of page 6 (its own box, after H25, words as asked,
   with codes "S4", "M7", "card MF", "H21" as the examples of what is wrong); the "A plain yes does not answer them"
   box at the top of the questions' picture, with "Your yes on how stock and money run today is asked at the end of
   page 6." (the same second line as page 4). The old "Please confirm" grey label and the closing pink line are gone.
2. Codes: Q5–Q8 ("Reply Q5 yes / Q5 no"); hand-offs H17–H25; cards SA–SJ and MA–MI. Cross references follow:
   S4's chip "Who orders: see Q5", the note over S11 "Q6", card SC "See Q5", card MG "See Q7", M11 "see Q8", H24
   "Money card MB", the question heads ("Step S4, card SC"; "Steps M7 and M9, money card MG"). Each picture's foot
   now ends with the reply line in page 1 to 3's form ("Wrong somewhere? Reply with the step, e.g. “S4 is wrong”",
   the same for cards), except where it says what comes next.
3. Q8 turned so the recommended answer is yes: "Should money a partner puts in or takes out wait for you, like an
   expense, when Finance records it?" We recommend: YES; "No keeps it as it is today." For the chief of staff to
   confirm (the record's 2E.2 asks it the other way).
4. Q7: explains days to pay first, asks the fact with no recommend chip (only "Reply Q7 yes / Q7 no"), then "If yes:
   tell us each one's days and Finance types them (their page → «عدّل البيانات» → «أيام الآجل»), so «متأخر» (late)
   means really late. Nothing needs to be built for this." Note: the box above says "A yes means we draw it and show
   you first"; for Q7 the card's own line says what a yes means instead.
5. S11 order: Operations takes the piece in (page 1, step 10) → the storekeeper counts → Operations then checks the
   print (page 1, step 11); chips Operations then Storekeeper then Operations and Management (a loss). Q6 states the
   same three-part order, asks "Should the parcel go to the storekeeper first, to count our blanks, before
   Operations takes the pieces for the check?" and ends "If yes, both pages are redrawn with the storekeeper first."
   For the chief of staff to confirm the question's words.
6. Money card MF: "With «مش موافقين على الفرق», only our jobs are matched. The difference shows on their page,
   outside what we owe them, until a corrected invoice comes."
7. His decisions told: Q5 "You decided on 2 Dec that ordering stays outside the dashboard and the to-buy list is only
   to send or print. Who orders was not said."; Q6 "You decided that made pieces come back to us to be checked
   (3 Dec) and that our blanks are counted back (2 Dec). Who takes the parcel first was not said."; S4 "(your
   decision of 2 Dec)".
8. H20 kept (so the numbers stay H17–H25) but rewritten: "A returned made piece → Management, and Operations":
   "Management is told («مرتجعات مستنية قرارك»). Until Management decides, Operations may still send the matching
   job out."
9. Card SF: "The job goes on as it is (page 2, card L). If the piece must be made again, Operations marks it at the
   check (page 2, card K); the second trip is free there."
10. Card SD and S3, one statement: "The order is taken and paid as usual and its job waits («مستني الخامة
    السادة»)." / "It can be sent with our blank only after the blank is received (S6) or counted." The chief of
    staff decides the one statement; page 2's card M (pages 1 to 4) still says "the blank is issued anyway … Step 6
    goes on" and needs the same words from its designer.
11. Not mine: page 1 step 7 ("Hands the blanks over when the sender could not") is for the designer of pages 1 to 4.
12. Join words ("or", "then", "and") now use `--ink-3:#646b7a`, from the copied style block.
13. M11 "the partners' page and the equipment list".
14. Card MI: "In our test, a 6,000 EGP payment against 900 owed was taken as a normal request and waited only because
    of the limit. We found nothing that refuses or names an over-payment. → Not followed to the end yet."
15. H24: "the refund can be forgotten."
16. Line under each title: "How stock runs today, on the dashboard as it is now. Nothing here is a proposal." (the
    same for money).
17. Plain words: card SI "a note of blanks given out («صرف»), a production-supplies or packaging note"; S4 "The
    buying itself is agreed outside the dashboard"; card SG "the day the work is due back"; M2 reordered ("the order
    is then paid and can be made. If more than 5% over what is due arrived, it waits for Management and the order
    stays unpaid until then."); card MA "cancels itself"; S5 "Management's approval limit (5,000 EGP today)"; card MG
    and Q7 "In our test copy (not your real numbers)".
18. Not mine: one yes for nine pictures (the chief of staff). The confirmation box asks for "pages 5 and 6: yes" or a
    code; offering the cards and hand-offs as "tell us if anything here is wrong" is the chief of staff's call.

## Wording choices (unchanged)

- No accounting words: "what we owe them", "their statement", "counted in the month's sales and profit", "the books".
  The record's "becomes the customer's credit" (2C.1) is "stays with us as the customer's balance"; "days of credit"
  is "days to pay".
- "The house" never used; "printer or workshop" throughout; "supplier" only for blanks, production supplies and
  packaging.

## Left out, and why (unchanged from round 1)

- The "What it leads to" column of 1B and 2B as its own line: kept only where it changes who acts next or where the
  thing goes. Dropped: S6 "pieces are on the shelf", S7 "difference leaves Finance's list" (kept as card SA), S9
  "slip printed or sent by WhatsApp with its day back", S10 "cost is on that printer's or workshop's work the same
  day", S11 "good pieces used for the order", S12 "numbers change only after Management decides", M2 "shows in
  Vodafone Cash or InstaPay by itself", M3 "Finance and Management read the month", M7 "jobs marked as matched", M9
  "the place's balance drops", M10 "leaves its place".
- Long screen paths cut to the main path: S5 (the storekeeper's row shortened to its button «استلم وعِدّ»), S7 (tying
  goods to a bill already entered: kept in card SB).
- 1C method notes ("read by the map, not run here"); 1C's "supplier is late exists only as nothing happens": it is
  card SC.
- 1D, kept only 3, 5, 6, 8. Left out 1, 2, 4, 7 (each is a row on the next person's screen) and 9 (a double path, not
  an untold hand-off; page 1's H6 already mentions the old «اصرف»).
- 2D, kept 4, 5, 7, 8, 9. Left out 1, 2 (its "no deadline" is card MD), 3, 6 (told by a card).
- 1E and 2E: the dropped questions, those moved to the study, and "Not answered:" lines except the two plain decision
  lines now on Q5 and Q6. 2E's "D-10 covers a deposit with no partner named": internal.
- Sections 1A, 1F, 1G, 2A, 2F, 2G and Part 3: not used.

## For the chief of staff

- Nine pictures now: send 08 to 16 in order, after 01 to 07.
- To confirm: Q6's words, Q8 turned, the label of process-16, the one statement for card SD / page 2 card M.
- If he answers Q6 "yes", page 1 steps 10–11 and S11 both need redrawing with the storekeeper first.
