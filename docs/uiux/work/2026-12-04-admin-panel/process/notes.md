# The life of an order: notes on the picture

Source: only `study/verify/process-order.md` sections B (flow), C (exceptions), D (hand-offs) and E (questions).
Look: the core tokens and the tone pairs of `docs/uiux/reference/design-system.md` §1.1 and §1.2, and the Cairo font
loaded from `public/fonts/files/` (local files). Nothing new was added to the design system.

Built by `/tmp/claude-0/s/648517087483/scratchpad/admin/process-draw/build.js` (writes `index.html`) and
`render.js` (Playwright, 390 px wide, deviceScaleFactor 2, one PNG per sheet). Checked by the script: no console
or loading errors, no sideways scroll (scroll width 390), smallest text 14 px, every sheet under 2,300 px.

## The pictures

Four pages, seven pictures: pages 1, 2 and 3 are each too long for one picture and are split in two. Each picture
says "Page N of 4 · part n of 2" at the top, so the page numbers the owner reads stay 1 to 4 (and "pages 5 and 6"
for stock and money still fits).

| Picture | Page | What it shows | Height (CSS px) |
|---|---|---|---|
| process-01.png | 1, part 1 | Under the title: "How an order runs today, on the dashboard as it is now. Nothing here is a proposal." The role legend; steps 1–8: Paid (1–3), Reviewed (4–5), Sent to a printer or workshop (6–8). Step 1 introduces the hold; step 8 says who does it today (Management) and that Operations is refused by fault. | 2139 |
| process-02.png | 1, part 2 | Step 9 (Sent, continued), steps 10–16: Back and checked, Gathered, Shipped, After delivery. Ends "Reply with the step number". | 2103 |
| process-03.png | 2, part 1 | Exception cards A–J | 2223 |
| process-04.png | 2, part 2 | Exception cards K–T; ends "Reply with the card letter, e.g. card F is wrong" and points F, J, O, S to Q1–Q4. | 2286 |
| process-05.png | 3, part 1 | What the dashboard tells the team (five things), the storekeeper's list; hand-offs H1–H8 | 2284 |
| process-06.png | 3, part 2 | Hand-offs H9–H16; the confirmation box "Is this how the work runs today?" (reply "pages 1 to 3: yes"; this yes changes nothing; weak points come as pictures); ends "Reply with the hand-off, e.g. H9 is wrong". | 2283 |
| process-07.png | 4 | "Four open decisions": the box "A plain yes does not answer them…"; Q1–Q4, each "We recommend: YES" and "Reply Qn yes / Qn no"; the foot "Stock and money come next, as pages 5 and 6." | 1661 |

Each step: its number, role chips (Customer, Finance, Operations, Printer or workshop, Storekeeper, Management;
"Whoever takes returns" in a plain chip for step 16, as the record says), one line of what happens, and the screen
with its Arabic names in «». The coloured line on the left groups the steps into stages.

Exception cards are lettered A–T (not numbered) so they are never confused with step numbers; each says where
("At step N"), what happens, and where the order goes next (green), or which question on page 4 it leads to
(amber). Hand-offs are labelled H1–H16 (section D's order) and questions Q1–Q4, so no two things share a label, each with "They learn" and "On memory / outside".

## Design choices

- Role chips use the dashboard's tone pairs: Customer neutral, Finance green, Operations blue, Printer or workshop
  amber, Storekeeper violet, Management accent tint with the red text.
- Stage lines use the tone inks; the line is on the left because the page is English (left to right).
- Every Arabic fragment is an isolated right-to-left piece (`<bdi dir="rtl" lang="ar">`), kept on one line, so the
  words never jump around a line break. The one long fragment (the old tick on the cancel form, question 2) is a
  right-aligned quoted block of its own, without «», because split guillemets read wrongly.
- Not drawn inside the real dashboard page: this is a reading sheet, not a screen.

## Left out, and why

- The "What the customer sees or gets" column of section B (the order page texts, emails, «بنجهّزه» etc.): it would
  double page 1's length and the owner asked about the process; only the customer facts that steer the work are
  kept (pays in advance only, the «طلبك في الطريق» email, 7 days to report a problem).
- «الطلب محجوز {h} ساعة» (the customer's hold text): same reason. (Round 2: the hold itself, 24 hours unless Management changed it, is now in step 1.)
- The record's "(Not walked)" marks on C8, C13, C19, C20: method notes for us, not for him.
- Sections A (the check of the map) and F (corrections for the map's author): internal.
- Section E's two dropped questions (the remake after a customer's report, a gift sent to someone else): already
  answered or not needed, as the record says. The remake gap («اعملها تاني» not asking who pays) is to be drawn
  later in the proposal, not asked here.
- Some exception outcomes the record does not state were not invented: B ends "It waits for Management's
  decision", L "The job goes on; the job's line on the screen shows nothing" (from hand-off 9), M "Step 6 goes on" ("never a stop").
- Hand-off 16's "The rest is the money map" became "The rest is on the money page".

## For the chief of staff

- Before page 4 goes to him: the record asks the chief of staff to check that no other chat has asked these four
  questions since.
- Pictures are 7, not 4: send them in order 01 to 07.

## Round 2 (4 Dec): the QA reviewer's fixes (`study/verify/process-picture.md`)

Only the issues the chief of staff passed on were changed (1 to 13); the cosmetic rows 14 to 22 were not touched.

| Issue | What changed |
|---|---|
| 1 must fix | Two separate asks. The confirmation is its own box at the end of page 3 (`process-06`), not on the questions page: "Is this how the work runs today? Reply 'pages 1 to 3: yes', or tell us what is wrong: 'step 7', 'card F', 'H9'. This yes changes nothing on the dashboard…". Page 4 is titled "Four open decisions" and opens with "A plain yes does not answer them: answer each by its own code (Q1 to Q4). A yes means we draw it and show you first. Nothing is built from this page.", plus a pointer to page 3 for the other yes. |
| 2 must fix | Hand-offs H1–H16, questions Q1–Q4 ("Reply Q1 yes / Q1 no"), cards' "See question N" became "See Qn on page 4". Reply lines added to pages 2 and 3 (feet of `process-04`, `process-06`). Label boxes widen to fit "H16" and "Q1". |
| 3 | Page 1's line under the title, and "not that the weak points are fine: their fixes come to you as pictures" in the confirmation box. |
| 4 | Card Q: the reviewer's words. |
| 5 | Step 8: chip "Management"; an amber line "Operations sees the button but is refused: a fault, to be reported." |
| 6 | Step 1: the hold sentence, the reviewer's words. |
| 7 | Step 13: the email sentence, the reviewer's words. |
| 8 | Page 3 yellow box: "tells the team about five things only"; "(most are tiles on «اليوم»)". |
| 9 | Card E: "On as paid, or kept as the customer's credit." |
| 10 | The "or" / "then" joiners use `--ink-3 #646b7a` (5.35:1). |
| 11 | Plain words, as the reviewer listed: H5, card S, H10, card L, H9, card E, H8, card A; "tile" explained at step 2 ("the tile (a box with a count)"). Card R: "but only for a piece whose blank or plain item came off our own shelf" is our plain reading of the record's "only for what the order took from our stock": please check it. |
| 12 | Q2: one question, then "If yes, this tick leaves the cancel form:" and the Arabic. Q3: "at our cost" taken out of the question and put on its own line in bold: "Who pays the second delivery: us. This is part of the yes." The words are the reviewer's suggestion; the chief of staff and the UX designer may settle others. |
| 13 | Partly: with the labels the owner can answer page by page. The ask is for pages 1 to 3 together, as issue 1's wording says; whether to ask the yes for page 1 only is the chief of staff's call. (A line "page by page is fine too" was tried and dropped to keep `process-06` under 2,300 px.) |

Layout effects: page 1 now breaks after step 8 (step 9 opens part 2 as "Sent to a printer or workshop (continued)"),
because the new lines made part 1 2,342 px. The closing box on page 3 uses 16 px text (was 17 px on page 4) to fit.
All seven pictures 1,661 to 2,286 px; no console errors; no sideways scroll; smallest text 14 px.

For the chief of staff:
- Card Q (an exception card) and the questions Q1–Q4 share the letter Q. They read differently ("card Q" vs "Q1"),
  and the reply lines always say "card F" for cards, but if you prefer, the questions could be D1–D4 ("decisions").
- Pages 5 and 6 (`stock-money.html`, `process-08` onward) still say "question 5" to "question 8"; to match, they
  would become Q5–Q8. Not changed here: outside this round.
