# Design QA: «اعملها تاني» by piece (#337, from QA #330)

QA reviewer, UI/UX account, 5 Dec 2026. Read: brief, source-issue-337, ux-spec, ds-check, ds-consistency, notes G/F/H (with
their fix rounds), rulings 1–14, review-checklist, standards, writing-guide, CLAUDE.md. Opened all 85 frames (contact sheets,
then zoomed on every dialog, card, e-mail and message). Context7 was unavailable (proxy 403); not needed: nothing here turns
on a library's behaviour.

## Verdict: PASS WITH FIXES

All three pictures are drawn, Arabic and English, 360 and 1366. The journeys J1–J3 can be walked from their entry points
to the end, and so can the ways back. The BEFORE frames are today's screens: r1's note matches `prb.remakeNote`, r10's legend
is `help.which`, and r15's intro is `q.help.back` at f4ae39f. No owner rule is broken. Prepayment only («مفيش حاجة تدفعها»).
«المطبعة/الورشة» is used for the maker and «مورد» does not appear in any new word. «خامة سادة» is used for the blank. Operations
gets no «علينا إحنا» and no charge (r5). The default payer is the printer or workshop.

Seven must-fixes stand before Management sees it: wrong or contradictory words, a question not in yes/no form, and one
undefined state. None needs a redesign.

## How I checked (measurements)
- **Playwright** (Chromium, the live `styles.css`, `admin-shell.css` and `admin-orders.css` at f4ae39f, plus the shared
  `pieces-shared.css/.js`). I built a `dialog.ask-form.pieces-fit` with the 10 sample lines, the two radios, the charge note,
  the blank-short note and the buttons. Results:
  - **360 × 780:** page scrollWidth 360 and dialog 328/328 (nothing sideways). Every stepper button is at least 44 × 44. The
    dialog is 756 px tall and scrolls (1,025 px of content). The rows box is 312 px and scrolls (775 px). The sticky foot is
    73 px. «اعمل قطعة واحدة تاني» is 192 × 44 on one line.
  - **1366 × 900:** dialog 460 px, rows box 360 px. Both buttons are on one line.
  - **Tab order:** I pressed Tab 40 times through the whole dialog at both widths. No focused control ended up under the
    sticky foot or outside the rows box (WCAG 2.4.11 met).
- **Contrast** (computed): «من ٤» 5.35; hints 7.96; total 15.0; charge 6.86; blank-short 7.61; band pills 8.79; error
  5.62; accent button 5.01. **`.jl-redo` amber on white: 4.2, which fails 4.5:1** (issue 19).
- **Error wiring:** `.ask-form-msg` and `.help-err` carry `role="alert"`. In the mock the focus goes to the first «+».
  Each row is a `role="group"` named by its line, and each − / + has a name («واحدة أقل: أسود M»).
- **Truth:** I checked every count, total, payer, date and time against the story (POD-1001: 23 shirts in 10 lines, a mug,
  2 × 100 cards; her pick black M ×1) and across the frames. Issues 5, 6, 12–15 are the contradictions.

## Issues

### Must-fix
1. **ux-spec §6 Q2.** The question is "a or b", not yes/no. Recast it as yes/no: «يختاروا الأسامي أو الصور نفسها؟ (لأ = العدد بس
   دلوقتي، والأسامي في الملاحظة)». The recommendation stays yes, effort large (no: small). Add "a picture follows before
   any code if yes": no frame shows a names list (owner's picture-first rule). *Why:* the brief asks for each question as a
   yes/no with a recommendation and an effort. **UX designer.**
2. **ux-spec §3 J3.4 and §4, "remake found faulty again at the check".** It is undefined which rows the step shows when the
   piece under check is itself a remake, and up to what count. The rows should be only the remade lines, capped at the
   remade count: black M «من ١», not «من ٤». Add that sentence. Then have H draw one frame (r18b, ar 360) or state that r18
   stands for it. *Why:* without the cap, Operations can send 4 black M shirts back when only 1 came back. This is one of the
   states the brief asks for. **UX designer** (spec), **designer H** (frame).
3. **r9-refused-ar-360, ux-spec §5 (server `problemPieces`).** The server refusal uses the inline words «اختار قطعة واحدة على
   الأقل.». See point 6 below. **UX designer** (key), **designer G** (re-shoot).
4. **r3/r3b/r4/r7/r8/r9/r18 English, key `remake.total`.** "Made again: 1 piece of 23" is past tense. The Arabic
   «هتتعمل تاني» says what will happen. Use "To be made again: 1 piece of 23". *Why:* the twins must say the same thing.
   An English reader thinks it has already happened. **UX designer**, then **G** and **H** re-shoot the English frames.
5. **r12-report-one/many (ar, en), item card under the report.** Under all ten lines and «٢٣ قطعة», the item's status reads
   «بنعملها تاني دلوقتي» / "WE ARE MAKING IT AGAIN". On the one-piece frame that reads as the whole T-shirt being remade,
   which is exactly #330's complaint. The status line needs the pieces: «بنعمل تاني: أسود M ×١» / "Making again: Black M ×1".
   That is a new key (`help.again.lineMaking`). The report card in r12 also drops the «القطع: …» line that r11-card shows.
   Put it back. **UX designer** (key), **designer F** (re-shoot).
6. **Customer form, r11-* (ar, en, 360, 1366).** «أنهي قطعة؟» (which item) is followed straight away by «أنهي قطع؟» (which
   pieces). In English it is "Which item?" then "Which pieces?". The two questions differ by one letter, stacked on a phone.
   Use «كام واحدة فيها المشكلة؟» / "How many have the problem?" with today's hint. For one line and for packs, keep
   «كام واحدة؟» / «كام باكو؟». *Why:* she will read the same question twice and wonder what is new. **UX designer**,
   **designer F** (re-shoot).
7. **ux-spec §6 and §7, what Management is told beyond Q1–Q4.** The changes that follow from his 5 Dec decision are not in
   any question or "your yes also covers". Name them in one short box, "follows from your decision; say if not":
   - Only the remade pieces' blanks become waste and are taken again. Today all 23 are.
   - Packs are remade whole. That is the brief's assumption, not his words.
   - Under Q1, «عند المطابع والورش» starts asking who pays. That is a money change; keep it named.

   *Why:* ruling 3 and ruling 4 say these go on the sheet. Today the spec lists packs only under "Not asked". **UX designer**,
   **chief of staff** (sheet).

### Should-fix
8. **r9-none-ar-360 (and the total key).** At zero the total reads «هتتعمل تاني: ٠ قطعة من ٢٣». The Arabic «٠» is a dot,
   and «٠ قطعة» has no count form. Show «لسه ما اخترتش ولا قطعة من ٢٣» / "None chosen yet (of 23)". **UX designer**, **G**.
9. **Key `remake.cost.house`.** «هتعملهم تاني ببلاش» / "makes them again" is shown for one piece (r3, r7). Give it count
   forms: «هتعملها تاني ببلاش» / "makes it again free" for one. **UX designer**.
10. **Packs row, r7-packs-ar-360 and r11-packs-*.** «١٠٠ كارت من ٢» reads as "100 cards of 2". Show «باكو ١٠٠ كارت» with
    «من ٢ باكو» / "Pack of 100 cards, of 2 packs". **UX designer**, **G**, **F**.
11. **`prb.remakeNotePieces` and spec §7, packs and supplies.** The note says the blanks «خامتها السادة» become waste.
    Business cards are made by the printer on paper, which is a production supply, not a blank. `stock.itemBack`
    (src/stock.js:459) wastes every material use of the item, whatever its kind. Say in §7, kind by kind (blanks, supplies,
    packaging), what becomes waste for the remade pieces only. Give items with no blank of ours a note without «خامة سادة»
    (owner's blanks-vs-supplies rule). **UX designer**.
12. **r8-short-ar-1366, r8-short(-end)-en-360.** «اتعملت تاني قبل كده مرة: السبت ٢٨ نوفمبر» is impossible, because the order
    was received on 5 Dec (r12 tracking, r1). Use a 5 Dec time between delivery and the report, or say «النهارده». In
    English, lower-case the reason after the comma ("…, the print doesn't match…"). **Designer G**.
13. **r14-message-ar/en-360.** The message is stamped 3:32 pm (٣:٣٢ م), but the report is 4:37 pm and the remake 5:30 pm
    (r12). Stamp it after 5:30 pm. **Designer F**.
14. **r17-second-* and r18-*.** The two frames tell different stories. r18 remakes black M **×٢** for «الطباعة باهتة على
    الصدر» at the printer's cost. r17's second remake has the same reason but checks **×١**, «علينا إحنا». A faint print is the
    printer's mistake, so charging it to us contradicts "a house's mistake is charged to the house by default". Make r17 ×٢
    at the house's cost, or give it a reason that is ours («الملف كان باهت»). **Designer H**.
15. **r12-card-many, r12-report-many, r12-email-*-many.** The "several pieces" sample (black M ×1, XL ×2) still carries her
    note «تيشيرت واحد … والباقي سليم». Mark these frames "sample: three pieces" in the sheet caption, or change the note.
    **Designer F**, **chief of staff** (caption).
16. **E-mail `problemAnswered` many (r12-email-answered-many-ar/en).** It drops the promise that the one-piece e-mail keeps:
    «وهنبعتلك لما تتشحن» / "we will write to you when it ships". Add «وهنبعتلك لما يتشحنوا» / "and we will write to you when
    they ship". «هتلاقي هم فين» is stiff. Use «تقدر تتابعهم من صفحة طلبك». **UX designer**, **F**.
17. **The «القطع الجديدة» card (r12-card-many).** It gives the count («٣ قطع») but not which pieces. Add the list
    («أسود M ×١، XL ×٢») as the e-mail does. Her goal (spec §1) is to see exactly which ones are being remade. **UX designer**, **F**.
18. **Ruling 7 against r16/r17.** Ruling 7 says "Operations never sees «علينا إحنا»". Operations does the check, and the band
    shows «علينا إحنا» (as the brief asks: "who pays" on the check card). Reword ruling 7: "Operations cannot choose «علينا
    إحنا» and sees no amount; the check band may say who pays". Otherwise the main chat will hide the pill from Operations.
    **Chief of staff**.
19. **r13, r18-card, the queue row's `.jl-redo`.** Amber `#b26b00` on white is 4.2:1, which fails AA at body size. It now
    carries the one line the team needs («يتعاد: أسود M ×١ من ٢٣»). Use `--tone-warn-ink` (#6b4a00, 7.6:1+) for that span.
    **Design-system specialist**.
20. **r18-step-* (Management signed in).** There is no charge line, while r3 shows one to Management. Either show it there
    too (Q4) or say in the spec that the check's step has none. **UX designer**, **H**.
21. **r16-check-*, r17-second-*.** The card's order line still says «٢٣ قطعة» above a band that says «افحص القطعة دي بس»,
    and «من أصل ٢٣ قطعة» repeats it. Keep only the muted «من أصل ٢٣ قطعة». The page intro (`q.help.back`) says a faulty
    piece «تتعاد على حساب المطبعة/الورشة», which is untrue next to r17's «علينا إحنا» if Q1 is yes. Reword it to «…تتعاد».
    **Designer H**, **UX designer**.
22. **r13-ar-360 and r13-en-1366.** Spec J2.6 says the queue row shows who pays. r13 shows the process and the house, not
    the payer. Draw it, or drop it from J2.6. **Designer H** or **UX designer**.
23. **r11-one-line-ar/en-360.** The stepper says «من ٥» but the item card above shows one mug with no count (the API was
    changed in the browser only). Show «٥ قطع» on the card, or caption it as a sample. **Designer F**.
24. **r3b-step-ar-360.** Once Management changes her pick, the hint «متعبّية من اختيار العميل» is no longer true, and her
    own pick is no longer visible. Show «العميل اختار: أسود M ×١» as a hint line that does not change. **UX designer**, **G**.

### Low (note for the main chat; not this design)
25. **r1, r3 to r9, r18, ar 360.** Today's radio and r18's title wrap inside «(Cairo Print House)», and the brackets show
    split («Cairo Print (House»). The isolate (`⁨…⁩`) does not include the brackets. This is today's code (#321
    area). Pass it to the main chat as a small fix, outside this design.
26. **ux-spec Q4.** It says "Management and Finance only", but Finance has no `orders.work` and never opens the step.
    Say "Management only". **UX designer**.

## Point 6: r9's server refusal (my ruling)
**It must not read the same as the inline error.** The inline "none picked" can only happen before sending. A server refusal
means something the user could not see: the lines no longer match the order, someone already remade them, the count is more
than is left, or the problem was closed meanwhile. Telling her «اختار قطعة واحدة على الأقل.» when she did pick one blames
her and gives no way forward. Keep today's place (`prb-failed`, `role="alert"`, the dialog closed: ruling 9). Use a new key,
`remake.refused`:
- «ماتعملتش تاني: القطع اللي اخترتها مابقتش مظبوطة، يمكن حد عدّل الطلب أو عملها تاني. افتح «اعملها تاني» واختار من جديد.»
- "Not made again: the pieces you chose no longer match the order (someone may have changed it or remade them). Open
  “Make it again” and choose again."

Keep «اختار قطعة واحدة على الأقل.» only for an empty list (never sent by the UI, so not drawn). Owner: UX designer (key), designer G (re-shoot r9-refused-ar-360).

## The questions for Management
- **Q1** (the same step at the check, at «عند المطابع والورش» and in a plan's part): right, yes/no, recommendation yes,
  effort medium, drawn (r18); fix issue 2 first. Keep the "who pays" change at
  «عند المطابع والورش» named.
- **Q2** (names lists and photo sets): the right question, but not yes/no and not drawn (issue 1).
- **Q3** (the WhatsApp says it is a remake): right, yes/no, recommendation yes, small, drawn (r14).
- **Q4** (show the charge before pressing): right, yes/no, recommendation yes, small, drawn (r3, r4). Drop "Finance"
  (issue 26).
- **Nothing else needs his decision as a question.** Who picks (5 Dec), who pays (#277) and "a short blank never stops
  work" are settled. Three changes go in a "follows from your decision; say if not" box (issue 7), not hidden in a question:
  - Only the remade pieces' blanks become waste (today all 23).
  - Packs are remade whole.
  - «عند المطابع والورش» asks who pays under Q1.

## Must-fix list (for hand-back)
1 (Q2 yes/no) · 2 (faulty-again rows and cap) · 3 (server refusal words) · 4 ("Made again" tense) · 5 (customer's item line
and report card name the pieces) · 6 («أنهي قطعة؟» / «أنهي قطع؟») · 7 (the "follows from your decision" box).

Nothing else edited. No commit.

## Re-confirmation after the fixes (5 Dec, evening)

Read: ux-spec §10, rulings 15–16, notes G/F/H "Fixes after the QA verdict", cards.md. Opened every new and re-shot frame. Pulled the
61 pictures out of index.html and matched each one to its frame file by its pixels. Read all 27 sheet pages at phone width
(390 px).

**Verdict: PASS WITH FIXES.** The design itself is right now. What is left is mostly in the sheet: four must-fixes for the
sheet and one frame glitch.

**My 26 issues.** Done: 1–17, 20, 21, 23, 24, 26. Settled by a ruling: 18 (15d, 10.10), 22 (10.10), 25 (15h, main chat with
Management's OK). Still open: 19 (`.jl-redo` 4.2:1). It is listed for the main chat in the card notes, but the
design-system specialist has not named the token yet; that stays a should-fix.

### R-items
R1. **Sheet, R0 page 15 of 15.** The box "Follows from your decision of 5 Dec; say if not" and "Your decision also covers"
come after 14 pages of pictures. Management will not reach them. Put them on R0's first page, right after the six steps, and
the pictures after. **Sheet assembler / chief of staff. Must-fix.**

R2. **Sheet, R0 "AFTER Operations, no «علينا إحنا», no amount".** The picture is `r5-ops-ar-360`, which is byte-identical to
`r3-step-ar-360` (same md5). It shows the top of the box, with no radio and no charge, so it proves nothing about Operations.
Use `r5-opsend-ar-360`. **Assembler. Must-fix.**

R3. **R4 step 1 "the printer pays, «الحساب: مفيش…»".** The picture is `r3-step-ar-360`, where the charge line is out of view.
Use `r3-stepend-ar-360`. **Card writer, assembler. Must-fix.**

R4. **R4 step 2 `r4-us-ar-1366` (cut).** «الحساب علينا: +٧٠ ج.م.», the point of the card, prints at about 8 px on the sheet. Have G
shoot `r4-usend-ar-360` (Management, «علينا إحنا», scrolled to the foot) and use it. Keep the caption «لو الإدارة اختارت «علينا
إحنا»» on the figure itself, not only in the small print. **Designer G, assembler. Must-fix.**

R5. **`r12-card-shipped-one-ar/en-360` (R0 more pictures).** An injection glitch. "3:00 pmCourier: Bosta" runs together (Arabic
«٣:٠٠ م» + «شركة» reads «مشركة»), and the courier line then shows twice. One sentence, then the muted courier line once.
**Designer F. Must-fix.**

R6. **Computer cuts at about 6–9 px, unreadable on a phone.** `r11-form-ar-1366`, `r2-report-en-1366`, `r13-en-1366`,
`r16-check-ar-1366`, `r17-second-en-1366` (R0 and R1), `r18-card-en-1366`, `r18-step-en-1366`, `r8-short-ar-1366`; `r3-step-ar-1366`
is about 9 px. None of them shows anything the phone frames don't. Take them off the sheet ("the computer twins are in the
folder"). The one exception is r8, which has no phone twin: cut it to the box's lower half (the «مرتين…» line, the blank-short
line, the buttons) or use `r8-shortend-en-360`. **Assembler. Should-fix.**

R7. **R0 length (15 pages, about 36,000 px).** Too long for a phone. Keep these on R0:
- the six steps' BEFORE/AFTER: r10, r11-form, r11-card, r2-report, r1, r3-step, r13-before, r13, r12-item-one, r15, r16;
- four from "More pictures", for the rules they show: r5-opsend (Operations), r7-packs (box b), r9-refused,
  r12-item-many (several pieces, captioned «عينة: ٣ قطع»).

Move everything else into the folder list by name, not as pictures: r11-error, one-line, packs, r2-row, r3b, r6, r8,
r9-none, r12-report, the shipped frames, card-many, email-many, r17-en and every twin. That brings R0 to about 6 pages, and
nothing he must see is lost. **Chief of staff / assembler. Should-fix.**

R8. **Figure captions.** "Sample" and "if" captions live only in the small print. Put them on the figure itself:
- «عينة: ٣ قطع» on the -many figures;
- «لو ده حصل في أول فحص» on the two r18b figures (R1 step 3);
- «عينة: ٥ مجات» on the one-line figure.

**Assembler. Should-fix.**

R9. **r18-step total «هتتعمل تاني: قطعة واحدة من ١» / "1 piece of 1" (question 6).** Reword it. When the step shows only
remade lines, use a key `remake.totalRemade`:
- one of one: «هتتعمل تاني: القطعة دي» / "To be made again: this piece";
- otherwise: «هتتعمل تاني: {pieces} من الـ{of} اللي رجعوا» / "To be made again: {pieces} of the {of} that came back".

Re-shoot r18-step-ar-360 and r18-step-en-1366, and quote the new words in R1 step 2. **UX designer, designer H, card writer.
Should-fix.**

R10. **Box (a), card R0 and spec 10.7.** «كل اللي القطعة خدته من المخزن، من أي نوع» / "what the item took, of any kind" puts
blanks and production supplies under one phrase, and §10.9 itself says a remake touches the item's blanks only. Say
«الخامات السادة بتاعة القطع اللي بتتعاد بس… النهارده بتتسجل كل الخامات السادة بتاعة القطعة هالك (٢٣ تيشيرت سادة عشان تيشيرت
واحد)» / "only the remade pieces' blanks … today every blank of the item (23 blank T-shirts for one shirt)". That follows the
owner's rule of 3 Dec. **UX designer, card writer. Should-fix.**

R11. **R1 "If no".** It says «the printer is charged for all of it when we pay», but we are the ones charged. Write "and when
we pay, we are charged for all of it". **Card writer. Should-fix.**

R12. **R2 "Your yes also covers".** It holds only the "no picture yet" sentence. Move that sentence to the small print and
put the search over 10 and the printer's names list there (as §10.1). **Card writer. Should-fix.**

**The rest is confirmed.**
- **One story, one timeline:** the dates in r1–r18b, r12 and r14 match §10.12. r16/r17/r18 carry no date, and the card
  gives them.
- **Questions:** R1–R4 are clean yes/no questions, each with a recommendation and an effort. R2 says "picture first".
- **BEFORE/AFTER tags:** right on every figure.
- **Owner's rules:** in the new words, the cards have no «خامة سادة» (r7, `house.paysHouseNoBlank`). «المطبعة/الورشة» is used
  throughout. Operations sees no charge (r5-opsend; R4 says so). I found no «مورد», no cash on delivery and no in-house
  printing.
