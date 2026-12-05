# QA verdict: r30–r38, the piece step in today's two other «فيها مشكلة» dialogs (#337, ux-spec §12)

Design QA reviewer, 5 Dec 2026.

## Verdict: pass with fixes

- The frames do what cards R1 and R0 (c) say, in both places, with today's titles, buttons and toasts kept.
- Operations sees no «علينا إحنا» and no charge line.
- A plan's job shows only its part's lines.
- The two forced notes are true, word for word as in §12.3, and they are the only new words.
- Nothing is broken on a main action.
- What is left:
  - Six states of §12.4 are neither drawn nor listed as "not drawn" (issue 1).
  - Two small spec and words points (issues 2 and 3).

**Designer's open question (r36, one mug):** keep it as drawn, with the radio only and no charge line.
- R4 put the charge line in "the step" and in the check's step. A mug has no step.
- r6, the one mug at «اعملها تاني», already shows the radio with no charge line, so r36 matches it.
- R0 says one piece gets "nothing new".
- §12.4's one-piece row and §12.5's r36 already say the radio only. §12.2's general order is the line to fix (issue 2).

**Owner's card: is anything here a change he has not approved in words?** No, beyond the two forced notes.
- Who pays at «عند المطابع والورش» is R0 (c), and it covers the one-mug case too. Nothing is added there except the radio, which is already chosen, so it costs no tap.
- Operations' radio holds the maker only (R0, "Operations gets the same step without «علينا إحنا»").
- "The rest count as fine" is R1's "the 21 good shirts count as done".
- The part's lines only follow from R1's "in a work plan's part".
- One thing the card must say plainly, but not as a question: names lists and photo sets at these two places follow from R1 and R2 together.
  - R2's yes was for "Management's step", and R2 promised a picture first.
  - These places are not drawn for names (issue 1).
  - So the card should say "the same names field as r24, not drawn here", rather than imply it is pictured.

## Issues

| # | Where | Problem and what it should be | Severity | Who fixes |
|---|---|---|---|---|
| 1 | ux-spec §12.5 and notes-G "r30–r38" | §12.4 states with no frame and no "not drawn" line: B (a plan's part in «الإنتاج») as Operations; B nothing chosen; all chosen (A and B); names list / photo set (A and B); faulty again (A and B); server refusal (A and B). Each reuses a part drawn elsewhere (r18 faulty again, r9 refusal, r24/r29 names, r32 and r37 for A). Add a "Not drawn" line to §12.5 naming each state and the frame it borrows from, so the card says it honestly. Drawing them is not needed. | medium | UX designer (spec); designer G (one line in the note) |
| 2 | ux-spec §12.2, first paragraph | It says the charge line always follows «على حساب مين؟», which contradicts §12.4 and §12.5 (r36: radio only). It should say the charge line shows only with the pieces field, as at «اعملها تاني» (r6). | low | UX designer |
| 3 | r33-ar-360, r38-plan-en-360 (A, a plan's job): the pieces field's hint under «أنهي قطع تتعمل تاني؟» | The hint says «دول بس اللي هيرجعوا للإنتاج وللمطبعة/الورشة.» / "Only these go back to Production and to the printer or workshop.", just under the note «… هترجع لخطة الشغل عشان تتبعت تاني …». It is not false (the plan is in Production and the piece goes to a maker), but it reads as two different places. Either keep it and say so in §12.3, or hide the hint for a plan's job. A new sentence would be a third forced word and must be shown to Management. Also note: `hj.bad.notePlanPieces` says what happens to the rest of the plan, but not to the unchosen pieces of this part. If they count as fine, as in `notePieces`, the UX designer should say so in §12.3 (no new words needed if the answer is "stays as today"). | low | UX designer |

**Notes (no fix):**
- r35's background shows today's page as it is:
  - The details header «الكود · العدد × المقاس».
  - The nav «الموردين والمطابع والورش».
- At 360 the maker's name in the radio breaks as «(Cairo Print / House)». That is today's paysField, as in r18.

## Each check, and what I saw

**Against R1 and R0 (c)**
- **A, a plain item:**
  - r30: the reason, black M at 2 of 4, `notePieces`.
  - r31: the radio with the maker chosen, «الحساب: مفيش، Cairo Print House هتعملهم تاني ببلاش», «رجّعها للإنتاج».
- **A, a plan's job:**
  - r33: navy, red and heather only, «قطعة واحدة من ٨» (2+2+2+2), `notePlanPieces`, the charge line names Lotus Lane Print Workshop with «هتعملها», «رجّعها تتبعت تاني».
- **B, a plan's part in «الإنتاج»:**
  - r34 at 360 and r35 at 1366: white and black only, «قطعتين من ١٥».
  - Title and button «فيها مشكلة»; note «فيها إيه؟ هتتبعت تاني.»; one-line reason field as today.
  - At 1366 the «اتطلب» / «تتعمل تاني» columns show.

**Operations (r32, r32-top)**
- The radio has one option, the maker.
- There is no «علينا إحنا», no charge line and no amount anywhere.
- The note is `notePieces`.

**States drawn:**
- One mug (r36): today's note, the radio, no pieces field.
- Nothing chosen and no reason (r37, r37-top):
  - `remake.none` «لسه ما اخترتش ولا قطعة من ٢٣».
  - Both messages in today's message place, the reason's first: «اكتب المشكلة الأول.» then «اختار قطعة واحدة على الأقل.».
  - The OK button keeps «رجّعها للإنتاج»; no charge line.
- The two forced notes in English (r38, r38-plan): word for word as in §12.3.

**Words**
- **Untouched:** «إيه المشكلة؟», «المشكلة», «رجّعها للإنتاج», «رجّعها تتبعت تاني», «فيها مشكلة», «فيها إيه؟ هتتبعت تاني.».
  - Checked against `public/js/i18n-admin-house-jobs.js:198-204` and the frames.
  - No toast is shown, and none is changed.
- **The two forced notes:**
  - Arabic and English match §12.3 and the mock's `NEW` table.
  - `notePlanPieces` reuses today's `hj.bad.notePlan` («الدفعة دي … باقي الخطة زي ما هو»), and «دفعة» is the site's word for a part (`plan.part`).
  - Both are true:
    - Only the chosen pieces go back.
    - The rest count as fine (R1).
    - The rest of the plan is untouched.
  - One piece keeps today's note (r36).
- **The owner's word rules:**
  - «المطبعة/الورشة» throughout.
  - No «مورد» in our parts.
  - «،» in Arabic.
  - No « · » beside Arabic digits in our parts.
  - Prepayment untouched; no in-house printing implied.
  - Blanks: «الخامة السادة» in the radio, as today.

**Phones and access**
- **Width and layout:**
  - All 17 shots are 720 px wide (360 at 2x) or 2732 px (1366 at 2x), and nothing sticks out sideways.
  - Right to left is right.
  - Rows scroll inside their box with a sticky head, as r18.
  - The bottom buttons stay in view.
- **Not re-measured here:**
  - Tap sizes, contrast and focus are the components measured in the first QA (r3, r18: steppers, `.ask-radio`, `.na-note`). They are used unchanged here, and A's radio is askForm's own markup.
  - I did not re-run Playwright on these frames.
  - notes-G reports 44 px or more, no sideways scroll and no console errors.
- Context7 is unreachable through this session's proxy; it was not needed.

## Re-confirmation after the fixes (5 Dec 2026)

**Verdict: pass.** All three issues are fixed, and the card for Management says nothing that the frames and the spec do not.

**The three issues**
- **Issue 1, states with no frame: fixed.**
  - §12.5 now has a "Not drawn" table covering all six states.
  - Each state names the frame it borrows from: r32, r37, r30/r34, r24/r25/r29, r18/r27 and r9.
  - Ruling 26d records it.
- **Issue 2, the charge line: fixed.**
  - §12.2 says the charge line shows "only when the pieces field shows".
  - One piece (r36) gets the radio only, as r6 does.
  - The design-system idea of a one-piece «+٤٥» line is marked "not part of this design".
  - §12.6 and ruling 26a say the same.
- **Issue 3, the hint and the part's other pieces: fixed.**
  - In r33 and r33-end (Arabic) and in r38-plan and r38-plan-end (English), the hint under «أنهي قطع تتعمل تاني؟» is gone in A for a plan's job.
  - The note now reads «… باقي الدفعة يتحسب سليم، وباقي الخطة زي ما هو.» / "… The rest of this part counts as fine; the rest of the plan stays as it is."
  - The note matches §12.3 and the mock's table word for word, and it fits in four lines at 360.
  - Nothing else in the re-shot frames moved: «من ٨», Lotus Lane «هتعملها», «رجّعها تتبعت تاني».
  - §12.2 says what happens to the unchosen pieces.

**The card, cards-r1b.md and sheet-r1b-part1/2.png**
- **The four steps match the frames:**
  1. r30: black M ×2, «قطعتين من ٢٣».
  2. r31: the radio and «الحساب: مفيش، Cairo Print House هتعملهم تاني ببلاش».
  3. r33, the re-shot one: navy, red and grey, «قطعة واحدة من ٨».
  4. r34: «فيها مشكلة», «قطعتين من ١٥».
- The two new notes are quoted as in §12.3, and the card marks them as new words.
- **"Good to know" matches the spec:**
  - No «علينا إحنا» and no charge line for Operations.
  - A mug gets the who-pays question only.
  - Names lists and photo sets use R2's ticks, "not drawn again" (ruling 26e).
- Nothing on the card promises more than is drawn or specified.

**Left over (low, no need to send it back)**
- The caption «لو ده حصل في أول فحص» appears once, in the card's "After" line, not on each of the four pictures as the card's own sheet note asks.
- If the card writer re-builds the sheet, put the caption on each picture; otherwise it can go as is.
- Who fixes: whoever builds the card's sheet.
