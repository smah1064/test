# Review of the process picture, before the owner sees it (round 2)

Task `2026-12-04-admin-panel`. Design QA reviewer, for the chief of staff, 4 Dec 2026, 13:52 to 14:10 Cairo.

Reviewed: the seven pictures `process/process-01.png` to `process-07.png` as redrawn at 13:51 Cairo (pages 1 to 4
of "The life of an order"), their source `process/index.html` (281 lines) and the UI designer's `process/notes.md`
("Round 2").
Checked against: `study/verify/process-order.md` sections B (flow), C (exceptions), D (hand-offs), E (questions),
called "the record" below; round 1 of this review; `CLAUDE.md`; `brief.md`.
Round 1 (22 issues, "pass with fixes") is kept in git:
`git show c3c94bc:docs/uiux/work/2026-12-04-admin-panel/study/verify/process-picture.md`. Its issue numbers are
kept here; new ones go on from 23.
Nothing was edited: the picture, its page and the notes are as the UI designer left them.

---

## Verdict: pass. It can go to the owner as it is.

Both must-fix issues are fixed, and so are the ten should-fix issues that were on the drawing (3 to 12).

A plain "yes" now has one meaning: "pages 1 to 3 describe the work as it runs today". The picture says so itself,
and says that this yes changes nothing on the dashboard. The four questions are on their own page, under their own
codes (Q1 to Q4), and the page says that a yes to one of them means "we draw it and show you first".

The fixes broke nothing: the pictures are exactly what the page draws, nothing is cut or overlapping, every number
and cross-reference lands, and the Arabic is the same 86 pieces in the same order as in round 1.

What is left does not change what his yes means:
- 16 cosmetic rows: 9 from round 1 that were not passed on to the UI designer, 7 new. None needs fixing first.
- Five points for the chief of staff that are not on the picture (next section).

No third round is needed. If cosmetic rows are redrawn, a look at the changed lines is enough.

| | Round 1 | Now |
|---|---|---|
| Must fix | 2 | 0 (both fixed) |
| Should fix | 11 | 0 on the picture (10 fixed; issue 13 is fixed as far as a drawing can, the rest is a choice: point 2 below) |
| Cosmetic | 9 | 16 (the same 9, and 7 new: 23 to 29) |

---

## For the chief of staff: not on the picture

1. **Send the seven pictures, in order 01 to 07, not the page.** `index.html` is fixed at 390 px and scrolls
   sideways on a 360 px phone (issue 21). All seven go together: cards F, J, O and S point to page 4.
2. **The yes is asked for six pictures at once** (pages 1 to 3: 52 cards, about 2,650 words, 17 phone screens).
   Every page now has its own reply line, so he can answer page by page. Say so in the message that goes with the
   pictures ("page 1: yes" is fine too), and count as confirmed only the pages he names. No redraw is needed for
   this. (Round 1's issue 13.)
3. **Reading his reply.** Only an answer with a Q code answers a question. His usual short forms ("Yes", "Yes for
   all", "Yes for 1 to 3": his words of this morning) are at most the yes on pages 1 to 3. Even at its widest, a
   yes on a question means "draw it and show me first" (the picture's own words). Nothing goes to the main chat
   from this picture.
4. **The fault in step 8 and the gap in card Q.** The picture says "a fault, to be reported" and "the fix will be
   drawn for you". His yes on pages 1 to 3 is not his OK to send either to the main chat (his rule of 28 Nov:
   ask first). Ask for that on its own.
5. **When Q1 to Q4 are drawn.** Two of them touch what he decided, and the proposal must say so (brief, rule 2):
   Q1 changes the effect of the 24-hour hold he set on 28 Nov "for now"; Q2 widens his words of 3 Dec, "Ready
   made products only for returned items". The picture itself is fine: it only asks whether to draw them.

The UI designer's two questions in `notes.md`:
- **Card R, "but only for a piece whose blank or plain item came off our own shelf": it holds.** The code takes a
  customer's return only for what the piece itself used from our stock, and refuses it when the piece used
  nothing of ours (`src/wh-control.js:427`, the function `returnable` above it; the message is
  `src/warehouse-routes.js:147`).
- **Card Q and Q1 to Q4 share a letter: leave it** (issue 24).

Searched again at 13:57 Cairo for an answer to the four questions (the record asks for this before they go to
him): none, and no other chat has asked them. Details at the end.

---

## The seven checks

| # | Check | Result |
|---|---|---|
| 1 | Every step, role, screen name and exception is in the record; nothing of the main line missing or reordered | **Met.** 16 of 16 steps in the record's order, with the record's roles (step 8 now shows who does it today, Management, and says Operations is refused by a fault: the record's A2 step 7b). 20 of 20 exceptions (cards A to T = C1 to C20). 16 of 16 hand-offs (H1 to H16 = D1 to D16). The hold, missing in round 1, is in step 1. The three lines that said more than the record (step 13, the yellow box, card E) now say what it says. All 66 changed lines were read against the record. |
| 2 | Arabic names spelled as in the record, in the right order | **Met.** No Arabic piece was added, removed or changed: the same 86 pieces (52 different) in the same order as round 1. 51 are letter for letter the record's names; one is a cut of the record's name (issue 14, cosmetic, open). All 52 are in today's dashboard code, letter for letter. Read again on the pictures, also the mixed ones («فيلم DTF», «إرسال للمطبعة/الورشة», «سليمة ✓», «منتج جاهز (مرتجع)», the two-line tick text of Q2). |
| 3 | The owner's rules | **Met.** No "supplier", "the house", "owner", "shop", "store", "materials", «محل», «مورد», cash on delivery or stock job. "Printer or workshop" 23 times; the two single uses are right ("a DTF printer", "sent to a workshop": issue 18). "Nothing is made in house" opens page 1; «لزقها لي» is stuck on "here, by us". "Pays in advance only: Vodafone Cash or InstaPay." "Management" 36 times; "you" and "your" only where the sheet speaks to him. Card Q now names his rule: a printer's or workshop's mistake is theirs to pay. |
| 4 | A non-technical reader understands each line | **Met.** "The server", "state", "row" and "the gap" are gone (0 uses). "Tile" is explained at its first use (step 2). The hold is introduced in step 1. No code, file, field, issue or order numbers. Small leftovers are cosmetic (16, 17, 22, 26, 27). |
| 5 | It reads on a phone | **Met.** 0 contrast failures (round 1 had one: the "or" / "then" joiners, now 5.35:1). Smallest text 14 px. Nothing outside its card, cut or overlapping. Each picture is 2,103 to 2,286 px tall (2.7 to 2.9 phone screens; page 4 is 1,661 px), still under this morning's tallest sheet (2,490 px). All seven: 14,979 px, 19 phone screens (was 14,104). |
| 6 | Questions are yes/no, each with a recommendation, none already answered | **Met.** Four questions, each one decision, each "We recommend: YES" and "Reply Qn yes / Qn no". Q2's second half is now a consequence line ("If yes, this tick leaves the cancel form"); Q3's cost is on its own line in bold. None is answered in what I searched again today. |
| 7 | A "yes" cannot be read as approving a change; the picture describes today | **Met.** Page 1 opens: "How an order runs today, on the dashboard as it is now. Nothing here is a proposal." The yes is asked in its own box closing page 3: "This yes changes nothing on the dashboard. It means the description is right, not that the weak points are fine: their fixes come to you as pictures." Page 4 is titled "Four open decisions" and opens: "A plain yes does not answer them: answer each by its own code (Q1 to Q4). A yes means we draw it and show you first. Nothing is built from this page." |

---

## Round 1's 22 issues, one by one

| # | Was | What was asked | What the picture shows now | State |
|---|---|---|---|---|
| 1 | must fix | Two separate asks; a plain yes must not answer the questions | `process-06`, closing page 3, its own box: "Is this how the work runs today? Reply 'pages 1 to 3: yes', or tell us what is wrong: 'step 7', 'card F', 'H9'. This yes changes nothing on the dashboard…". `process-07`: title "Four open decisions" (was "Please confirm"); first box "A plain yes does not answer them…" and "Your yes on how the work runs today is asked at the end of page 3." The old pink box under the questions is gone. | fixed |
| 2 | must fix | One series of labels each; a reply line on pages 2 and 3 | Steps 1 to 16, cards A to T, hand-offs H1 to H16, questions Q1 to Q4. Chips "Reply Q1 yes / Q1 no". Cards F, J, O and S end "See Q1 / Q4 / Q2 / Q3 on page 4": each pair is right. Reply lines close `process-02` ("step 7 is wrong"), `-04` ("card F is wrong") and `-06` ("H9 is wrong"). The label boxes hold "H16" and "Q1" on one line (measured). | fixed (24 is its small leftover) |
| 3 | should fix | Say it is today, not a proposal | Under the title of `process-01`, and in the closing box of page 3 (quoted in check 7). | fixed |
| 4 | should fix | Card Q: today's dashboard goes against his rule | "(today always at our cost, also when the mistake was the printer's or workshop's; your rule says they pay, and the fix will be drawn for you)" | fixed |
| 5 | should fix | Step 8: who does it today | Chip "Management"; amber line "Operations sees the button but is refused: a fault, to be reported." "A fault" is right: sending a film is missing from the table of who may do what, so it falls to Management only (`src/app.js:12180`; `src/roles.js:218`, `542`). | fixed (25 is its small leftover) |
| 6 | should fix | The hold, in step 1 | "The order is held 24 hours (unless Management changed it); with no confirmed payment it cancels itself (page 2, cards A to G)." Cards A to G are the seven about paying and the hold. | fixed |
| 7 | should fix | Step 13: the email | "A customer who gave an email gets the email «طلبك في الطريق» with the tracking number." | fixed |
| 8 | should fix | The yellow box of page 3 | "The dashboard tells the team about five things only…"; "(most are tiles on «اليوم»)". | fixed |
| 9 | should fix | Card E's green line | "→ On as paid, or kept as the customer's credit." | fixed |
| 10 | should fix | Contrast of "or" / "then" | `#646b7a` on white, 5.35:1 (measured, all 8 joiners: "or" 4, "then" 1, "→" 3). | fixed |
| 11 | should fix | Plain words, ten places (a to j) | All ten changed as asked: H5, card S, H10, card L, H9 (twice), card E, step 2 ("the tile (a box with a count)"), H8, card R, card A. Card R's reading holds (section above). | fixed (26 and 27 are two of my own wordings, cosmetic) |
| 12 | should fix | Q2 and Q3: one decision each | Q2: one question, then "If yes, this tick leaves the cancel form:" and the Arabic in its own block. Q3: "at our cost" is out of the question and on its own line: "**Who pays the second delivery: us.** This is part of the yes." | fixed |
| 13 | should fix | What one yes is asked to cover | With the labels and the reply lines he can answer page by page. The ask itself is still one yes for pages 1 to 3. That is the chief of staff's choice and needs no redraw (point 2 above). | drawing: fixed; the choice: open |
| 14 to 22 | cosmetic | Nine small things | Not passed on to the UI designer (`notes.md`): none was touched. Listed again below. | open, as they were |

---

## Open issues: all cosmetic

None must be fixed before he sees the picture. "Mine" marks wordings I suggested in round 1.

| # | Page and place | What is wrong, and what it should be | Severity | Who fixes |
|---|---|---|---|---|
| 14 | Page 1 part 2 (`process-02.png`): step 13, the Screen line | «سجّل الشحن» is a cut of the button's name. The record and the dashboard have «سجّل الشحن (شركة ورقم التتبع)». Write the whole name, or take the «» off. | cosmetic | UI designer |
| 15 | `process-02.png`: step 15, the role chips | "Customer → Operations → Finance or Management" reads as if every report goes on to Finance or Management. The record: "Finance or Management for money". Add "(for money back)". | cosmetic | UI designer |
| 16 | `process-01.png`: steps 1, 2 and 5, the label "Screen" | Under a Customer chip, "Screen" shows dashboard screens, as if the customer used them. "On the dashboard" reads right. Step 5 says twice that a new version returns to Review. | cosmetic | UI designer |
| 17 | `process-02`, `-04`, `-06` (each "part 2"): the top | They carry the title only. Opened alone, `process-06` does not explain "They learn" and "On memory / outside", and the role colours are explained only on `process-01`. Repeat the one-line explanation. | cosmetic | UI designer |
| 18 | `process-01.png`: step 8 | "to a DTF printer" can be read as a machine. "to a printer that does DTF" keeps it a business. | cosmetic | UI designer |
| 19 | `process-01`, `-02`: the coloured stage lines | They reuse the role colours with another meaning (REVIEWED is the Storekeeper's violet, SHIPPED is Management's red). Match all, or use one neutral colour. | cosmetic | UI designer |
| 20 | All pictures: text size | 14 px is the smallest (291 of 572 pieces). When a picture fills a 360 px phone it shows at 12.9 px: above the design system's floor (12 px), under this morning's 16 px. | cosmetic | UI designer |
| 21 | `process/index.html` | The sheet is a fixed 390 px: at 360 px the page scrolls sideways (scroll width 390, measured again). Send the pictures, not the page. | cosmetic | chief of staff |
| 22 | `process-06.png` H16; all pages | (a) "The rest is on the money page" sits under "On memory / outside" and points to a page he does not have yet. (b) "card" means both this picture's cards and the dashboard's ("the job's card", "the order's card"). | cosmetic | UI designer |
| 23 | Page 2 part 2 (`process-04.png`): the dark foot. New in round 2 | "Cards F, J, O and S lead to Q1 to Q4 on page 4." reads as F to Q1, J to Q2, O to Q3, S to Q4. The pairs are F and Q1, O and Q2, S and Q3, J and Q4 (each card's amber line and each question's head are right). Should be: "Cards F, O, S and J lead to Q1, Q2, Q3 and Q4 on page 4." | cosmetic | UI designer |
| 24 | `process-04.png` card Q and `process-07.png` Q1 to Q4; `process-03.png` card H and H1 to H16. New in round 2 | Cards and codes share a letter (the UI designer asks about it in `notes.md`). A reply stays readable: a letter with a number is never a card, and the reply lines say "card F". **Leave it.** D1 to D4 would not help: every letter from A to T is a card, D too. | cosmetic (no change advised) | chief of staff |
| 25 | Page 1 part 1 (`process-01.png`): step 8. New in round 2 | The one chip "Management" now stands over both sentences. Only sending the film is Management's alone today; "each pressing is sent to a workshop as in step 6" is done by Operations or Management. The amber line says "the button" without naming it. Should be: "Sending the film: Operations sees the button «ابعت الفيلم للمطبعة» but is refused: a fault, to be reported." (Mine.) | cosmetic | UI designer |
| 26 | Page 3 part 2 (`process-06.png`): H10, "On memory / outside". New in round 2 | "Only a line of text on the «لزقها لي» wrap reminds the packer…" can be read as text printed on the wrap itself. The record: the words are on the wrap's line of the packing list, the gather card and the order's panel. Should be: "Only a line of text beside the wrap on the packing list reminds the packer to stick it on; …". (Mine.) | cosmetic | UI designer |
| 27 | `process-04.png`: card L, the green line. New in round 2 | "the job's line on the screen shows nothing" can be read as an empty line. Should be: "…the job's line on the screen shows no sign of it." (Mine.) | cosmetic | UI designer |
| 28 | Page 4 (`process-07.png`): Q1, the grey line | Q2, Q3 and Q4 each say what he already decided; Q1 does not. The record (E, question 1): on 28 Nov he set the hold at 24 hours "for now", with transfers checked "within a few hours". One more sentence would let him answer knowing it: "Your 28 Nov decision: an unpaid order is held 24 hours, for now. It did not cover a screenshot that waits." Not seen in round 1. | cosmetic | UI designer; chief of staff for the words |
| 29 | `process-07.png`: the pill and the foot | The pill says "Page 4 of 4"; the foot says "Stock and money come next, as pages 5 and 6." Either "of 6" on every pill, or the foot says "…come next, on their own pages." Settle it with pages 5 and 6. Not seen in round 1. | cosmetic | chief of staff, then UI designer |

---

## Did the fixes break anything? No.

- **The pictures are the page.** A fresh picture of each sheet against the file on disk: 0 pixels different, all
  seven. No console or loading errors.
- **Layout.** Nothing outside its sheet or its card's padding, nothing clipped, no two blocks overlapping (0, 0,
  0), the new blocks included: the amber fault line in step 8, the two boxes (closing page 3, opening page 4), the
  extra lines of Q2 and Q3.
- **Numbers.** Steps 1 to 16, cards A to T, H1 to H16, Q1 to Q4: whole and in order. The pills read "Page N of 4 ·
  part n of 2". The "continued" feet name the right ranges (steps 9 to 16, cards K to T, hand-offs H9 to H16).
- **The page break moved.** Page 1 now breaks after step 8 (was after step 9). Step 9 opens `process-02` under
  "Sent to a printer or workshop (continued)". Nothing was lost at the break.
- **Cross-references.** Step 1 to cards A to G; cards F, J, O, S to Q1, Q4, Q2, Q3; the questions' heads back to
  cards F, O, S, J; H12 to card O; page 4's box to "the end of page 3"; the examples "step 7", "card F", "H9" all
  exist.
- **Arabic.** The same 86 pieces in the same order as round 1; each still its own right-to-left unit on one line.
- **Length.** Each picture grew a little (the tallest 2,286 px, was 2,217), the whole by 6% (3,037 words, was
  2,788). No picture is over 2,300 px.

---

## What I checked, and how

**Read.** `brief.md`; the record's sections B to E; round 1 of this review; `process/notes.md`; `process/index.html`
(all 281 lines).

**Compared round 1's page with today's, line by line** (round 1's page is commit `bfc2993`). 66 lines changed or
were added: 24 are labels only (H1 to H16, Q1 to Q4, the four reply chips), 3 are the header that moved with the
page break, 39 are new or reworded sentences. Each of the 39 was read against the record. Every other line is as
round 1 checked it; the 16 steps were compared with section B once more.

**Looked.** All seven pictures, cut into 21 pieces at full size (780 px wide).

**Measured** (Playwright, Chromium, `index.html` at 390, 360 and 412 px):
- 572 pieces of text: 14 px (291), 15 px (202), 16 px (60), 17 px (4), 18 px (7), 19 px (1), 24 px (7).
- Contrast: 78 different text styles, 0 fail. The lowest: 5.01:1 (the logo; the white codes on the red question
  circles), 5.35:1 (the joiners), then 6.63:1. The new blocks: 7.17:1 or more.
- Heights: 2,139, 2,103, 2,223, 2,286, 2,284, 2,283 and 1,661 px. Tallest card: Q2, 380 px. Longest Arabic piece:
  342 px (the tick text, on two lines in its own block).
- The label boxes: "H10" to "H16" 35 px wide, "Q1" to "Q4" 39 px, each on one line.
- With the phone set to dark the page stays light: 0 pixels different.
- At 360 px the page itself scrolls sideways (issue 21); a picture shown full width there scales to 92%.

**Arabic.** The same script as round 1: every Arabic piece taken out of `index.html` and searched, letter for
letter, in the record's sections B to E and in today's code (`public/js`, `src`, `public/admin.html`). And the
list of pieces compared with round 1's: identical.

**The owner's rules.** A search of the picture's text for the words the rules forbid (row 3 of the checks), then
each use of "printer", "workshop", "you", "your" and "today" read in its sentence.

**Two claims of the new text, in the code.** Step 8's "a fault" and card R's reading: both hold (files and lines
in the tables above).

**The four questions, for an earlier answer, again at 13:57 Cairo.** `CLAUDE.md`;
`../2026-12-04-owner-questions/owner-decisions.md` (not changed since 05:46 Cairo); `docs/warehouse/decisions.md`
W-12, W-51, W-52, W-94; `docs/uiux/payment-step-2026-11-28/README.md`; the 20 most recently updated issues and
seven searches of the issues (read only). One thing is new since round 1: a comment on #202 at 13:47 Cairo. It is
about the cost of a kept returned piece (#267), not about any of the four. None of the four is answered, and no
other chat has asked them.

Scripts, logs and the cut pictures: `/tmp/claude-0/s/648517087483/scratchpad/admin/process-qa/r2/` (`measure.js`,
`measure.log`, `measure.json`, `extra.js`, `extra.log`, `textdiff.js`, `r1.txt`, `r2.txt`, `arabic.log`, `tiles/`).

## Not checked

- Whether the record itself is right: it was checked in its own round, and I did not walk the dashboard again.
  Cards H, M, S and T rest on the code only (the record's "not walked"); the picture does not say so.
- The pictures on a real phone, and inside the app he reads them in (how it shows a picture 5.9 times taller than
  wide, and in which order it lists seven of them).
- Pages 5 and 6, stock and money (`process-08` to `process-15`): not part of this review. Their questions are
  still numbered "question 5" to "question 8" (`notes.md`) and need this picture's labels before they follow it.
