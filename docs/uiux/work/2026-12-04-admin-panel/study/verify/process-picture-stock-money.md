# Review of the process picture, pages 5 and 6 (stock and money), before the owner sees them (round 1)

Task `2026-12-04-admin-panel`. Design QA reviewer, for the chief of staff, 4 Dec 2026, 13:40 to 14:25 Cairo.

Reviewed: the eight pictures `process/process-08.png` to `process-15.png` (page 5, stock, parts 1 to 4; page 6,
money, parts 1 to 4), their source `process/stock-money.html` and the UI designer's `process/notes-stock-money.md`.
Checked against: `study/verify/process-stock-money.md` sections 1B to 1E and 2B to 2E, called "the record" below;
`process/process-01.png` and `process-02.png` (page 1, the order's 16 steps) and the text of pages 2 to 4 in
`process/index.html`; `CLAUDE.md`; `brief.md`. The review of pages 1 to 4 is `study/verify/process-picture.md`,
called "the order review" below: where the same fault is on pages 5 and 6, this record asks for the same fix.
Nothing was edited: the pictures, the page and the notes are as the UI designer left them.

---

## Verdict: pass with fixes. Do not send it as it is.

The two flows are drawn as the record states them: 12 stock steps and 12 money steps, in the record's order, with
the record's people and screens; 19 exception cards in the record's order; all 124 Arabic names letter for letter.
No owner rule is broken. Nothing is cut, squeezed or on top of other text.

What stops it is what his answer would mean, and three lines that are not true as drawn. **Seven must-fix items.**
Four are about the answer: a plain "yes" can be read as a yes to questions 5 to 8 (issue 1); "5" and "6" are both
pages and questions (issue 2); question 8 is the one whose recommended answer is "no", in the green chip
(issue 3); question 7 puts "we recommend: yes" on a fact and promises that "we type each one's days today"
(issue 4). Three are about truth: S11 puts the print check before the storekeeper's count, page 1 puts it after
(issue 5); money card F says we go on owing a difference we refused, and the dashboard says the opposite (issue 6);
questions 5 and 6 do not say what he already decided on 2 and 3 Dec (issue 7).

All are changes of words and labels, not of the drawing. Round 2 can be limited to `process-09` (S11), `-11`,
`-14` (cards F and I), `-15` and the changed lines.

Counts: 7 must fix, 11 should fix, 4 cosmetic.

---

## The eight checks

| # | Check | Result |
|---|---|---|
| 1 | Every step, role, screen name and exception is in the record, in the same order; nothing of the two flows is missing | **Met for the flows, with four wrong lines.** 24 of 24 steps (S1 to S12 = 1B lines 1 to 12; M1 to M12 = 2B lines 1 to 12), same order; 23 of 24 with the record's people, and S11 with Operations added in front, as the task asked. Every step's screen names are the record's, in the record's order (a script compared them; S5 and M6 add one name each from the record's "what it leads to" column). 10 stock cards (A to H = 1C 1 to 8, I and J = the two missing cycles) and 9 money cards (A to H = 2C 1 to 8, I = the missing cycle), same order. Not as the record: S11's order (issue 5), money card F (issue 6), stock hand-off 4 (issue 8), stock card F's outcome (issue 9), money card I (issue 14). The hand-offs are a choice of 9 from the record's 18 (issue 21). The record's column "what it leads to" is folded in or left out (`notes-stock-money.md` lists each): that makes his yes cover less, not more. |
| 2 | Arabic names spelled as in the record, in the right order | **Met.** 124 Arabic pieces, 67 different. All 124 are letter for letter in the record's matching sections. 66 of the 67 are also in today's dashboard files letter for letter; the last is a quote with "…" («الإدارة حطت فلوس: …»), whose words are there. Every piece is its own right-to-left unit on one line (none breaks), with « on its left and » on its right, as on pages 1 to 4. I read each one on the pictures, also the mixed ones («إرسال للمطبعة/الورشة», «مرتجع / خصم», «إيداع / سحب», «من غير سعر: حدده», «استلم وعِدّ») and the longest list (M11: six names over four lines, in the record's order). |
| 3 | The owner's rules | **Met, with two wording points.** "Supplier" 14 times, each time a seller of blanks, production supplies or packaging; «مورد» only inside the two screen names «الموردين والمطابع والورش» and «مورد جديد». Makers are "printer or workshop" / "printers and workshops" all 27 times, never "printer" or "workshop" alone, never "the house". Blanks, production supplies and packaging are named apart everywhere ("three different things" under the title); "supplies" alone once (issue 17a). "Nothing is made in house" under page 5's title; packaging goes to "our packing table". "Payment is in advance only: Vodafone Cash or InstaPay" twice on page 6; no cash on delivery. "Management" 34 times, "owner" 0. Jobs are sent only when paid (S8); nothing is made ahead. A returned made piece: "Management alone keeps it (for a matching paid order or a gift) or wastes it" (S12). The two points: "machines" in M11 (issue 13); his decision of 2 Dec drawn as a gap (issue 7). |
| 4 | A non-technical reader understands each line | **Mostly.** No code, file, field, issue or decision numbers (searched: 0). No accounting words: "account" became "what we owe them" / "their page", "credit" became "balance", "booked" became "counted". That rewording made one line untrue (issue 6). Unclear lines: question 7's "With no days typed" (issue 4), and the seven of issue 17. |
| 5 | It reads on a phone | **Met, except three small words.** Measured below. Contrast fails only on "or" / "then" / "and" between the role chips (issue 12). Smallest text 14 px. Nothing outside its card, cut or overlapping. Each picture is 1,608 to 2,090 px tall (2.1 to 2.7 phone screens of 780 px), under pages 1 to 4's tallest (2,217 px). |
| 6 | Questions 5 to 8 are yes/no, each with a recommendation, none already answered; the two that touch something he approved say so | **Not met.** All four are yes/no and none is answered in what the record searched or in what I looked at again (list at the end). But: question 7 recommends a fact (issue 4); question 8 recommends "no" in the green chip (issue 3); and the two that sit next to an answer of his, 5 and 6, do not say so (issue 7): the record's four "Not answered: …" lines were left out as internal. |
| 7 | A "yes" cannot be read as approving a change to the dashboard; the pictures describe today | **Not met.** The 24 steps, 19 cards and 9 hand-offs describe today and propose nothing. The answer does not hold: issues 1, 2, 3 and 4 (must fix), 16 (should fix). |
| 8 | Same document as pages 1 to 4; the parcel coming back in page 1's order | **Look: met. The parcel: not met.** The style block is the one of `index.html` (identical but for one blank line); same font files, header, chips, cards, colours; two small additions (14 px for the S and M numbers in the circles; a grey label over the questions). The role chips of S11 are in page 1's order, but its sentence is not (issue 5). Four more places where pages 5 and 6 and pages 1 and 2 say different things about the same case: issues 9, 10, 11 and 19. |

---

## Issues

Severity: **must fix** (do not send before it is fixed), **should fix** (fix in the same pass), **cosmetic**.
Pictures are named by their file number: `-08` is `process-08.png`.

| # | Picture and place | What is wrong, and what it should be | Severity | Who fixes |
|---|---|---|---|---|
| 1 | `-11` and `-15`: the grey label "PLEASE CONFIRM" over the questions; `-15`: the pink box at the end | The box says: 'Reply "yes" if this is how it works, or tell me the step that is wrong (for example S4 or M7).' It sits right under question 8, on pictures that carry the chips "We recommend: YES / NO". He answers briefly: "Yes for all", "Yes for 1 to 3" (his words of 4 Dec, `../2026-12-04-owner-questions/owner-decisions.md`). A plain "yes" can be read, by him or by us, as yes to questions 5 to 8. Three of the four lead to a change: 6 changes who takes a parcel first, and both pages; 7 carries "we type each one's days today"; 8 changes what Finance may do on the dashboard ("it waits for you"). Nothing says what a plain yes covers, or that a change to the dashboard comes to him as a picture first (his rule of 30 Nov). The questions also have no line of their own, as page 4 has ("…nobody has decided yet. Each is a yes or no"): they hang under a small grey label below the hand-offs, on pictures titled "What rests on memory". This is the order review's issue 1 again. **Should be:** the same two asks, in the same words as page 4 will get. (a) The confirmation alone: "Is this how stock and money run today? Reply 'pages 5 and 6: yes', or tell us what is wrong. This yes changes nothing on the dashboard." (b) Above the questions: "Four open decisions. A plain yes does not answer them: answer each by its own code. A yes means we draw it and show you first. Nothing is built from this page." | must fix | UI designer; the chief of staff settles the words of the ask, once for pages 4, 5 and 6 |
| 2 | `-11` and `-15`: the red numbers 5 to 8 and the chips "Reply 5 yes / 5 no"…; all eight: the pill "Page 5 · Stock", "Page 6 · Money"; `-10`, `-14`: the card letters; `-11`, `-15`: the hand-off numbers | 5 and 6 are both pages and questions. "Yes for 5 and 6", his usual form, is either "pages 5 and 6 are right" or "Finance orders, and the storekeeper counts first". The cards are lettered A to J and A to I again: with page 2's A to T the document has three cards C, and page 6's card A itself points to "page 2, cards A to F". The hand-offs are 1 to 4 and 1 to 5 again (page 3 has 1 to 16). Only the steps got their own series (S, M), "so they never mix". **Should be:** as the order review's issue 2: questions Q5 to Q8 ("Reply Q5 yes / Q5 no"); cards and hand-offs carry the page's letter (for example SA to SJ and MA to MI; SH1 to SH4 and MH1 to MH5); the cross references follow (S4's chip, stock card C, money cards B and G, M11, the four question heads, the note over S11). | must fix | UI designer |
| 3 | `-15`: question 8 | The only question of the eight whose recommended answer is NO. "We recommend: NO" sits in the same green chip as the seven "We recommend: YES" before it, beside "Reply 8 yes / 8 no", one line above 'Reply "yes" if this is how it works'. "Yes for all" would be read as "8 yes": Finance may record a partner's money alone. That is the opposite of the recommendation, on the partners' money. The line '"8 no" means it waits for you' does not prevent it. **Should be:** turn the question so that the recommended answer is yes, like the other seven: "Should money a partner puts in or takes out wait for you, like an expense, when Finance records it?" · "We recommend: YES" · "Today Finance can save it alone up to the limit, from «الخزنة والبنوك» → «إيداع / سحب». 'No' keeps it as it is today." With issue 1: a yes means the change is drawn and shown first. | must fix | UI designer; the chief of staff confirms the turned question (the record's 2E.2 asks it the other way) |
| 4 | `-15`: question 7 | (a) It asks a fact about his printers and workshops ("Do your printers and workshops give you time to pay…?") and carries "We recommend: YES". A fact cannot be recommended. (b) "And we type each one's days today": who is "we"? This account never changes the dashboard or what is typed in it; the days are typed by Finance on each printer's or workshop's page (the record saw Finance do it). And a "yes" does not give the days. So "7 yes" approves an action that nobody can carry out as written. "Today" can also be read as "this very day". (c) The card opens "With no days typed" before the reader knows which days. **Should be:** "Today every job counts as due the day it is sent, unless days to pay are typed on that printer's or workshop's page (their page → «عدّل البيانات» → «أيام الآجل»). In our test copy 5 of 6 showed late before any invoice came. **Do your printers and workshops give you time to pay, for example one invoice a month, paid some days later?** If yes: tell us each one's days and Finance types them, so «متأخر» (late) means really late. Nothing needs to be built for this." In place of the green chip: "If yes" (or no chip). | must fix | UI designer; the QA reviewer corrects the record's 2E.1 ("Recommendation: yes, and we type each one's days today") |
| 5 | `-09`: step S11 and the note above it; `-11`: question 6 | S11 reads "Operations takes the piece in **and checks the print (page 1, step 11)**. The storekeeper counts our blanks…", under the chips "Operations then Storekeeper then Management" and the note "Same order as page 1, step 10". Page 1 draws: Operations takes the piece in, the storekeeper counts (step 10), then Operations checks (step 11). So page 5 puts the check before the count, and page 1 puts it after. The record's line 11 gives no such order: it says only "(Operations checks the print itself: page 4)". Question 6 then says "Pages 1 and 5 draw: Operations takes the piece in, then the storekeeper counts", and ends "Pages 1 and 5 will then show the same order", as if they did not today. What "6 yes" changes depends on which page he reads; and the dashboard's new order is to follow these pages. **Should be:** S11: "Operations takes the piece in (page 1, step 10). The storekeeper counts our blanks: good, unused, spoiled, missing. … Unused blanks go back on the shelf. Operations then checks the print (page 1, step 11)." Question 6: "Pages 1 and 5 draw: Operations takes the piece in, the storekeeper counts, then Operations checks the print." and, in place of the last sentence, "If yes, both pages are redrawn with the storekeeper first." | must fix | UI designer |
| 6 | `-14`: card F ("The invoice does not match our jobs"), the green line | "→ The difference stays on what we owe them until a corrected invoice comes." Not true, and not what the record says ("the difference stays on their account", for the third choice only). The dashboard's own words for «مش موافقين على الفرق»: «رصيدهم مش بيتغيّر، وفرق الـ… بيفضل ظاهر في حسابهم لحد الفاتورة المصحّحة» ("their balance does not change; the difference stays shown on their page until the corrected invoice") and «مش محسوب في رصيدهم» ("it is not in their balance") (`public/js/i18n-admin-finance.js:858`, `:875`). The picture tells him we go on owing an amount we refused. It came from replacing "account" by "what we owe them": right in M6, M8 and S11, wrong here. **Should be:** "→ With «مش موافقين على الفرق», only our jobs are matched. The difference shows on their page, outside what we owe them, until a corrected invoice comes." | must fix | UI designer |
| 7 | `-11`: questions 5 and 6; with `-08` step S4, `-10` card C and `-11` hand-off 1 | Check 6: a question that touches something he decided says so in plain words. The record gives the line for each question ("Not answered: …"); all four were left out as internal (`notes-stock-money.md`). Two of them matter. **Question 5:** he decided on 2 Dec that ordering stays outside the dashboard and the to-buy list is only to send or print (#202 answer 13; `docs/warehouse/decisions.md` W-13). S4 ("nothing records it"), card C ("no order was recorded, so nobody is reminded") and hand-off 1 ("it can be ordered twice, or never") tell that as a gap and never as his decision (the brief: approved is not a fault). **Question 6:** he decided that our blanks are counted back (2 Dec, #202 answer 10, W-10) and that made pieces come back to us and are checked (3 Dec, `docs/no-inhouse/plan.md` N-1). Page 4 does this for its questions 2, 3 and 4. **Should be:** question 5: "You decided on 2 Dec that ordering stays outside the dashboard and the to-buy list is only to send or print. Who orders was not said." S4: "…outside the dashboard (your decision of 2 Dec); nothing records it." Question 6: "You decided that made pieces come back to us to be checked (3 Dec) and that our blanks are counted back (2 Dec). Who takes the parcel first was not said." | must fix | UI designer (the words are in the record's 1E) |
| 8 | `-11`: hand-off 4 ("A returned made piece → Management → Operations") | It stands under "These are the hand-offs where the dashboard does not tell the next person" and says "until Management looks". The record's row (1D, 8): Management is told, by «مرتجعات مستنية قرارك» ("returns waiting for your decision"), which S12's own Screen line names; then a line shows on a matching paid order. The card claims a gap that is not there. **Should be:** out of this list; or as the record: "Management is told («مرتجعات مستنية قرارك»). Until Management decides, Operations may still send the matching job out." | should fix | UI designer |
| 9 | `-10`: card F ("The printer or workshop spoils or loses a blank"), the green line; against `process-04.png`, card L | "→ The job is made again, free." Page 2's card L, the same case: "Operations is not told" and "→ The job goes on; its row does not change". The count of a spoiled blank does not start a remake: Operations does, at the check, with «فيه مشكلة: يتعاد» (page 2, card K; `study/process-stock.md` X9), and the second trip is free at the same printer or workshop. One yes cannot confirm both. **Should be:** "→ The job itself does not change (page 2, card L). If the piece must be made again, Operations marks it at the check (page 2, card K); the second trip is free there." | should fix | UI designer; the QA reviewer corrects the record's 1C.6 ("The job is made again free") |
| 10 | `-10`: card D; `-08`: step S3, last sentence; against `process-04.png`, card M | Page 5: "Never a stop… But a blank that is not on the shelf cannot go on a slip. → It must be received (S6) or counted first." Page 2's card M, the same case: "Never a stop: the blank is issued anyway and goes on the buying list. → Step 6 goes on." The stock check saw the send refused («الرف عندنا عليه ٠ بس … استلم اللي وصل الأول (إذن استلام)، أو اجرده», record 1A.3, X6); page 2's card M rests on the code only (the order record: "not walked"). And on page 5 itself "An order is never stopped for a missing blank" (S3) beside "cannot go on a slip" (card D) reads as a contradiction. **Should be:** one statement on both pages, for example: "The order is taken and paid as usual and its job waits («مستني الخامة السادة»). It can be sent with our blank only after the blank is received or counted." If the old «اصرف» still gives a blank out with none on the shelf, say that this is the old way. | should fix | The chief of staff decides the one statement; UI designer (page 5); the UI designer of pages 1 to 4 (page 2, card M) |
| 11 | `-09`: steps S8 and S9; against `process-01.png`, step 7 | Page 5, from the stock check: Operations sends, the slip waits, the storekeeper hands over. That is the rule; the blanks go at once only when Management or a chosen cover sends. Page 1's step 7 says "Hands the blanks over **when the sender could not**": the same fact told as the exception. The stock record's first correction was this very point ("it is the other way round"). **Should be:** page 1, step 7: "Hands the blanks over: one press on the waiting slip. (They go at once with the send only when Management or a chosen cover sends: page 5, S9.)" | should fix | UI designer of pages 1 to 4; chief of staff |
| 12 | `-08` S1, S2; `-09` S11 (twice), S12; `-12` M2, M5; `-13` M8, M10, M11: the small words between the role chips | "or" (once), "then" (8 times) and "and" (once) are 14 px regular `#7b8394` on white: **3.81:1**, under the 4.5:1 for text (measured). "then" says who acts first. `#7b8394` is the old hint grey; he approved the darker one today (#258, live: `--ink-3: #646b7a`, `public/css/styles.css:4`). **Should be:** `#646b7a` (5.35:1 on white), one value in the style of both pages. The order review's issue 10. | should fix | UI designer |
| 13 | `-13`: step M11, "the partners' page and machines" | On a sheet that opens "Nothing is made in house", "machines" reads as our own printing machines (his rule of 3 Dec: never assume them). The screen says «الأجهزة والمعدات» ("the equipment and devices", `public/js/i18n-admin-books.js:688`, `:690`), and his own word is "equipment" (`docs/no-inhouse/plan.md` N-8: "We will own some equipment in the future"). **Should be:** "…the partners' page and the equipment list." | should fix | UI designer (the word comes from the map and the record's 2B line 11) |
| 14 | `-14`: card I ("Paying more than we owe") | (a) "A 6,000 EGP payment against 900 owed went in as a normal request": told as if it had happened in his business. It was our test. (b) "Nothing refuses or names an over-payment" and "→ What should happen is not worked out yet" say more than the record: it found no words that refuse it, and did not run it to the end. What is missing is what happens, not what should happen. **Should be:** "In our test, a 6,000 EGP payment against 900 owed was taken as a normal request and waited only because of the limit. We found nothing that refuses or names an over-payment. → Not followed to the end yet." | should fix | UI designer |
| 15 | `-15`: hand-off 4, "A paid order is cancelled and nothing tells Finance: the refund is forgotten." | The record has it under "where work can fall": a risk. Drawn as a fact. **Should be:** "…the refund can be forgotten." | should fix | UI designer |
| 16 | `-08` and `-12`: the line under each title | Nothing at the top says that these pages describe the work as it runs on the dashboard today; only the last foot says "as we understand it". Many lines are weak points told as plain facts: stock cards C, E, G, I and J; M9 "Nothing here stops a place going below zero"; M12 "No list says what must be done first"; the nine hand-offs. His yes could later be quoted as approval of them. The order review's issue 3. **Should be:** "How stock runs today, on the dashboard as it is now. Nothing here is a proposal." (the same for money), and in the confirmation box: "Yes means the description is right, not that the weak points are fine: their fixes come to you as pictures." | should fix | UI designer |
| 17 | Plain words, in these places | Lines that can mislead a reader outside the team. (a) `-10` card I: "A receipt, an issue, a supplies or packaging note": "an issue" reads as "a problem", and "supplies" stands alone → "a receipt, a note of blanks given out («صرف»), a production-supplies or packaging note". (b) `-08` S4: "The order itself is placed outside the dashboard": "order" is the customer's order everywhere else → "The buying itself is agreed outside the dashboard". (c) `-10` card G: "The storekeeper's slip shows its day" → "the day the work is due back" (S9's "with its day back" was left out). (d) `-12` M2: "…more than 5% over what is due waits for Management. The order is paid and can be made." reads as if the 5% case were paid too; page 2's card B says that order stays unpaid → put the 5% case last, in brackets. (e) `-14` card A: "a part payment whose order lapses" → "whose order cancels itself", page 2's words. (f) `-08` S5: "Over Management's limit": the limit is explained only on page 6 → "(the approval limit: page 6, M1)". (g) `-14` card G and `-15` question 7: "In the test data" → "In our test copy (not your real numbers)". | should fix | UI designer |
| 18 | Pages 5 and 6 as a whole: what one yes is asked to cover | 8 pictures, 14,566 px in all (18.7 phone screens of 780 px), 56 cards (24 steps, 19 cards, 9 hand-offs, 4 questions), about 2,800 words. With pages 1 to 4: 15 pictures, 37 screens, 112 cards, for one "yes". The cards will be skimmed, and the yes would still cover them. The order review's issue 13. **Should be:** ask the yes for the 24 steps; offer the cards and hand-offs as "tell us if anything here is wrong"; or let him answer page by page with the labels of issue 2. | should fix | chief of staff |
| 19 | One thing, two names, across the pages | "the customer's credit" (page 2, cards A, B, E) and "the customer's balance" (`-14` card A). "writes it off" (page 1, step 16) and "wastes it" (`-09` S12). "the buying list" (page 2, card M) and "the to-buy list" (page 5). "Whoever takes returns" (page 1, step 16) and "Storekeeper" (S12). "Finance or Management" (page 1, step 3) and "Finance" (`-12` M2). "their statement" (M8; page 6, hand-off 3) and "a line on what we owe them" (`-11` hand-off 3). Pick one of each for the whole document. | cosmetic | chief of staff picks; UI designers of both parts |
| 20 | Labels and layout | (a) `-11`, `-15`: the hand-off cards show a bare "S4", "M6", "Card B" under the title; the exception cards say "At S4". (b) `-08`: the legend shows "Customer" and "Printer or workshop", which no step of page 5 uses; `-12`: "Printer or workshop" is unused. (c) `-14` card G says "At M6 and M9"; `-15` question 7 says "Steps M7 and M9, card G". (d) `-09` S11: the Screen line has no screen for Operations, the first chip. (e) "by herself" (question 8, twice), "his list", "his count", "Nothing tells him": the roles get a gender from the test people. (f) `-09`: the three-line title is repeated in full. (g) Pages 1 to 4 still say "Page 1 of 4"; pages 5 and 6 say "Page 5 · Stock". (h) 14 px is the smallest text (565 of 816 pieces); when a picture fills a 360 px phone it shows at 12.9 px, as on pages 1 to 4 (the order review's issue 20). | cosmetic | UI designer |
| 21 | `-11` and `-15`: which hand-offs are drawn | 4 of the record's 9 stock hand-offs and 5 of its 9 money hand-offs, under a line that says it is a choice ("the hand-offs where the dashboard does not tell the next person"). Left out: stock 1, 2, 4, 7, 9; money 1, 2, 3, 6. Nothing untrue follows, but the task asked for exactly the record: accept it knowingly. Two left-out lines say something the pictures say nowhere else: stock 2 ("Finance must open «المخزن»; a difference sits until she does") and stock 7 ("while a first count waits, his list still says the items were never counted"). Stock 9 (the old «اصرف» beside the slip) is on page 3, hand-off 6. | cosmetic | chief of staff accepts, or the UI designer adds the two lines |
| 22 | `process/stock-money.html` | The sheet is a fixed 390 px: at 360 px the page scrolls sideways (scroll width 390). Send the pictures, not the page. | cosmetic | chief of staff |

**Lines of the record (`process-stock-money.md`) that need the same correction**, so that the next picture is not
drawn from them again: 2E.1 "Recommendation: yes, and we type each one's days today" (issue 4); 2E.2, asked so
that the recommended answer is "no" (issue 3); 2C.6 "the difference stays on their account" (issue 6: shown on
their page, not in what we owe); 1C.6 "The job is made again free" (issue 9); 1C.4 and 1B line 3 "never a stop"
beside "cannot go on a slip", and the order record's C13 "issued anyway" (issue 10); 2B line 11 "machines"
(issue 13). They are the QA reviewer's to correct, in a task that says so; I wrote only this record.

---

## What I checked, and how

**Read.** `brief.md`; the record's sections 1B to 1E and 2B to 2E (and 1A and 2A, to see which lines were run and
which only read); `process/notes-stock-money.md` and `notes.md`; `process/stock-money.html` (its text, through the
browser, and its markup); the order record's sections B to E; the order review; `status.md`.

**Looked.** All eight pictures, cut into 24 pieces at full size (780 px wide), and `process-01.png` and
`process-02.png` in 6 pieces. Close-ups of the Screen lines of S1 and M11. The quote marks of one line printed as
dots, to be sure which way they point. Two parts shown at a 360 px phone's size (`-09` from S9 to S11, `-15` from
hand-off 5 to question 8). Pictures 03 to 07 were not opened: their text was read from `index.html`.

**Compared with the record, line by line.** S1 to S12 against 1B and M1 to M12 against 2B (people, sentence,
screens; a script also set each step's Arabic names beside the record's Screen column); cards A to J against 1C
and A to I against 2C; the two yellow boxes and the 9 hand-offs against 1D and 2D; questions 5 to 8 against 1E and
2E. The stage names, the "At S…" lines of the cards, the green and amber "next" lines of stock cards A, B, C and D
and the step numbers on the hand-off cards are the UI designer's, not the record's: all follow from the record,
except the lines in issues 6, 8, 9 and 14.

**Compared with pages 1 and 2.** Each case that both parts draw: the send and the hand-over (page 1 steps 6 and
7; S8, S9), the parcel coming back (steps 10 and 11; S11), a customer's return (step 16; S12), the transfer
(steps 2 and 3; M2), a missing blank (page 2 card M; card D), a spoiled blank (cards K and L; card F), money back
(card P; M10 and money card B), credit (cards A, B, E; money card A).

**Arabic.** A script took every Arabic piece out of `stock-money.html` and searched the record's sections and the
dashboard's files (`public`, `src`) for it, letter for letter: 124 pieces, 67 different; 124 of 124 in the record;
66 of 67 in the files (the 67th is the quote with "…"). Each piece has `dir="rtl"` and `lang="ar"` and sits on one
line.

**Measured** (Playwright 1.63, Chromium, `stock-money.html` at 390 and 360 px; `index.html` at 390 px beside it):
- The eight pictures are exactly what the page draws now: a fresh picture of each sheet, 0 pixels different
  (also true for pictures 01 to 07).
- No console or loading errors. Cairo loaded from the local files (Latin 400 and 700, Arabic 700; no Arabic text
  is regular weight).
- 816 pieces of text: 14 px (565), 15 px (193), 16 px (35), 17 px (7), 18 px (8), 24 px (8). None under 14 px.
- Contrast: 36 different text styles. One fails: the joiners, 3.81:1 (issue 12). The next lowest are 5.01:1 (the
  logo; the white numbers on the red question circles); everything else is 6.6:1 or more. The green chip
  "We recommend: YES / NO" is 6.94:1.
- Nothing outside its sheet or its card's padding, nothing clipped, no two blocks overlapping, no Arabic name
  wider than its card or broken over two lines (0, 0, 0, 0).
- Heights: 1,880, 1,705, 2,090 and 1,608 px (page 5); 1,652, 1,946, 1,913 and 1,772 px (page 6). The pictures are
  twice that (780 × 3,218 to 780 × 4,182). On a 360 px phone a picture shows at 0.92 of its size: 15 px text at
  13.8 px, 14 px text at 12.9 px.
- At 360 px the page itself scrolls sideways (issue 22).
- Tap targets, focus and dark mode do not apply: these are pictures to read, with nothing to press.

**The owner's rules.** A search of the pictures' text for the words the rules forbid and a count of the words
they ask for (row 3 of the checks), then each use of "supplier", "printer", "workshop", "blank", "supplies",
"made", "pay" and "Management" read in its sentence.

**The three lines I read again in the dashboard's files** (not run): the words for a refused difference
(`public/js/i18n-admin-finance.js:849`, `:858`, `:875`; issue 6); the words of «الشركاء والأصول»
(`public/js/i18n-admin-books.js:688` to `:690`; issue 13); the refund form asks «رجّعت كام؟» ("how much was given
back?", `public/js/i18n.js:1464`), which agrees with M10's "sent back outside the dashboard first".

**The four questions, for an earlier answer.** The record says where it looked (`CLAUDE.md`, the digest, the
plan, the warehouse and accounting decisions, the 4 Dec answers, #202 with its comments). I looked again at
`CLAUDE.md`, the 4 Dec `owner-decisions.md` (a search for the four subjects: nothing), the 38 issues updated today
(titles, read only, 13:55 Cairo) and the last 12 comments of #202: the newest, of 13:47 Cairo, is his answer on
#267 (the cost of a kept return), not on any of the four. None is answered. The three questions of the maps that
the record dropped or moved (refunds up to the limit; expenses up to the limit; one place for the limit) are not
on the pictures, and M5 and M10 state what he decided ("every expense… waits", a refund "waits for Management").

**Library documentation.** The Playwright calls of the measuring script (an element's picture, the viewport and
the picture scale) were checked for version 1.63 through the Context7 connector, as `CLAUDE.md` asks.

Scripts, results and the cut pictures: `/tmp/claude-0/s/648517087483/scratchpad/admin/qa-stock-money/`
(`measure.js`, `cmp.js`, `slice.js`, `out/sm-w390.json`, `out/sm-w390-text.txt`, `slices/`).

## Not checked

- Whether the record itself is right: it was checked in its own round, and I did not walk the dashboard again.
  These lines of the pictures rest on the code only (the record's "read", "not run"): M7 (their invoice matched),
  M11 (cheques, receipts, petty cash, salaries), M12 (the month's lock), stock cards E (its amber line) and H,
  stock hand-off 4, money cards F and I. The pictures do not say so.
- "5,000 EGP today" (M1) is the limit seen on the test copy and in his plan of 29 Nov; I did not look at the live
  site, which this account never opens.
- The pictures on a real phone, and inside the app he reads them in (how it shows a picture 5.4 times taller than
  wide, and in which order it lists fifteen of them).
- Pictures 03 to 07 by eye, and whether the order review's fixes for pages 1 to 4 are in: they were not redrawn
  when I looked (the files are of 13:29 Cairo).
