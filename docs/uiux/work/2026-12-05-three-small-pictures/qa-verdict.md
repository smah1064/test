# QA verdict: three small dashboard pictures (5 Dec 2026)

**Verdict: pass with fixes.** Findings: 1 must-fix, 7 should-fix, 4 notes. No owner rule is broken, no journey is broken, no text differs from ux-spec.md.

Checked against: brief.md, ux-spec.md, rulings.md, ds-check.md, notes.md, mock/*.js (the injected sentences), all Arabic frames at 360 and 1366, English frames for words and overflow, and the build files of cards 4, 21, 23, 16 for what must not be undone.

## What was checked, and how
- **Words:** every sentence injected by mock/t-p1.js and mock/t-p23.js was compared with ux-spec.md, Arabic and English, one by one: identical. The frames match the scripts. Arabic count forms in the split line (طلب واحد / طلبين / {n} طلبات, تحويل واحد / تحويلين / {n} تحويلات) are the spec's. English reads naturally. Wording rules: no «محل», no «مورد» for makers, «الخامة السادة» and "blanks" used correctly, no plain «خامات», nothing about cash on delivery (the existing "Vodafone Cash or InstaPay" rows are prepayment).
- **Contrast** (pixel sampling of the 2x frames, darkest text against its own background): new note text in Picture 2 about 7.0:1; split line in Picture 1 about 7.4:1; greyed «الإيميل» chip with its reason about 2.7:1 (see 8); disabled «ابعتهم مع بعض» about 2.3:1 (exempt as a disabled control, see 12).
- **Targets and overflow at 360:** tiles, bar buttons and chips are 44 px high in the frames; nothing runs off the screen except the tile row that scrolls today; no console errors reported.
- **Cards not undone:** card 16 (group first, customer's name on each row): kept. Card 23 (a case not drawn opens today's single send, the others stay ticked): kept, the line only explains it. Cards 4 and 21 (ticks, bar, one WhatsApp message for one order): kept; the server's refusals stay as backstop. The disabled bar button for two orders is the one place that goes beyond today; the spec already says it does not decide card 4's several-orders rule (see 11).

## Per picture, at a glance
1. **Picture 1:** the split into two tiles and the split line answers the brief, and the numbers now agree with «كل الطلبات» (3 + 2). Understandable by Operations at a glance, but the group heading below still says «مستني الدفع» over 5 rows (see 2).
2. **Picture 2:** the note says why and what to do (send one at a time), not red, placed under the title. The frame does not show that the other piece stays ticked (see 1).
3. **Picture 3:** A (sentence above the buttons, button greyed but focusable, focus ring drawn) and B (e-mail greyed with reason, WhatsApp chosen, sentence under the chips) both answer the brief and keep the panel unchanged. The A frame does not show the two orders ticked (see 1); B's greyed chip is too faint (see 8).

## Findings

| # | Frame | Expected | Seen | Severity | Who fixes |
|---|---|---|---|---|---|
| 1 | q2b-after-ar/en-360 and -1366; q3a-after, q3a-after-focus (ar/en, 360 and 1366) | The pictures are about ticks: Picture 2 promises "the other piece stays ticked" and the brief asks "what happens to the tick of the piece left out"; Picture 3A is "pieces of two orders ticked". The ticked rows should be visible: Picture 2 with the list behind the panel (or a frame of the list after closing, bar «قطعتين متعلّمين», both rows ticked); Picture 3A scrolled so the two ticked pieces of two different orders sit above the bar. | Q2: at 360 the panel covers everything, at 1366 only a corner of the bar shows behind the dimmed page. Q3a: the bar is scrolled to the end of the page, so behind it are the «مستني الدفع» payment rows, not ticked pieces. Management cannot see the thing the picture is about. The spec's state "after, 2 ticked: list behind both rows still ticked" and "after, 3 ticked, first sent" are not drawn. | must-fix | UI designer |
| 2 | q1b-after (ar/en, 360 and 1366); q1c-zero-unpaid | The group under the tiles should not contradict them. Tile «مستني الدفع» says 3, the group titled «مستني الدفع» shows 5 rows, 2 of them transfers, and its help line says «لسه ماتدفعتش … لما تعلّم إن الفلوس وصلت». In q1c-zero-unpaid the unpaid tile is gone but the group is still titled «مستني الدفع» and holds only transfers. The split line (muted, small) and the amber pill resolve it, but only for a reader who finds them. Decide: keep the heading, or give the group a name that covers both (for example «مستني الدفع والتحويلات») and say what Management is asked about it; and say what the «مستني الدفع» tile filters to (3 rows or all 5). The spec only defines the filter for the new tile. | Heading and tile share one name for different counts; filter result of the unpaid tile unspecified. | should-fix | UX designer (words and flow); UI designer redraws |
| 3 | q1 frames | The spec's state «Filter "تحويلات للمراجعة" on» (only that tile marked, group shows the pill rows only, «بتعرض: التحويلات اللي للمراجعة بس (٢ طلب)…», «اعرض الكل ✕») is not drawn. It is the one place the new key `q.what.check` is used, and the heading question in 2 shows there most. | No frame. | should-fix | UI designer |
| 4 | q1b-after, notes.md | The spec says the split line is "today's two keys, joined as at admin.js:3393", but the real code lists transfers first; the frames list unpaid first (declared in notes.md). Building as drawn is a change to that join, which the spec does not say. Also the line is 14 px muted text a few pixels under the help line: easy to miss at 360. | Spec and frame disagree with the code; line is quiet. | should-fix | UX designer (state in the spec that the order changes, or draw the code's order); UI designer for emphasis if wanted |
| 5 | q2b-after (ar/en, 360 and 1366) | The note should sit on the panel's own edges, like the title block above and the pill below. | The note is inset by an arbitrary `margin:10px 16px 0` and does not span the width: at 360 its edge is about 16 px inside the title block's edge; it reads as a stray box. | should-fix | UI designer |
| 6 | q2b-after, ux-spec Picture 2 wording | "Does the note tell the person what to do next?" Mostly yes: send one at a time. Gaps: it does not say that after sending this piece the bar's «ابعتهم مع بعض» opens the next one, so a person may close the panel and hunt for the other row's own button; with two ticked, "the rest" is one piece, but the text says «ابعتهم» / "send them". | Next step implied, not stated. | should-fix | UX designer (a short added clause, or accept as is and tell Management), wording stays in the guide's tone |
| 7 | q3a-after, q3a-after-focus; spec Picture 3A | A screen-reader user ticking a piece of a second order hears nothing: the sentence appears on screen, and `aria-describedby` helps only when the button is focused. Give the sentence `role="status"` as Picture 2's line has. Also the sentence states the rule but not the way out; the words are fixed to the server's sentence, so say in the spec that «شيل العلامات» (right beside it) is the action, or add a clause for Management to approve. | Not announced; action implicit. | should-fix | UX designer |
| 8 | q3b-after (ar/en, 360 and 1366) | Contrast and meaning: the reason «(واحدة واحدة بس)» sits inside the greyed label. Measured about 2.7:1 (notes.md says about 4:1, which is wrong). The sentence under the chips carries the meaning at about 5:1, which is why this is not must-fix, but the reason is the one thing the chip adds. Keep it out of the dimmed label (full ink), or lift the dimming for that suffix. Never dimming alone: the disabled radio and the suffix text already carry it. | Reason text too faint. | should-fix | Design-system specialist (rule), UI designer (frame) |
| 9 | q1b2-after-first-screen (ar/en, 360); q1b-after-360 | On the first screen at 360 neither payment tile shows (the row scrolls, no edge cue). Same as today for «مستني الدفع»; no regression; spec and notes already say so. Management should hear it with the question. | The new tile is off the first screen in both languages. | note | UX designer (say it in the question) |
| 10 | whole set | Management frame (amount and «راجع الدفع» on each row) not drawn; the spec and rulings say it differs only by those, drawn from card 16. Fine. Finance rightly not drawn (no «الإنتاج»). | Not drawn, by ruling. | note | none |
| 11 | q3a-after | The disabled «ابعتهم مع بعض» for two orders: if Management later approves card 4's several-orders rule, this state is removed. Say so in the question so a yes now is not read as a no then. Already in the spec's last section. | Fine. | note | UX designer (question wording) |
| 12 | q3a-after-ar/en-360 | The bar is three rows at 360 (sentence, count with «شيل العلامات», «ابعتهم مع بعض» alone), about 150 px of a 780 px screen with the nav under it: acceptable, buttons stay 44 px, nothing off screen, the sentence is full contrast. The greyed button is about 2.3:1 (exempt for a disabled control; meaning is in the sentence, not in the dimming). Focus ring (2 px accent, offset 2) is visible on it in q3a-after-focus. A tile with count 1 or 2 reads «١ تحويلات للمراجعة» as a fixed plural label with the digit, the same as the other tiles today: not changed here. | Acceptable. | note | none |

## States asked for
- Before and after for all three pictures, 360 and 1366, Arabic and English: present. Zero counts for each half of Picture 1: present. Keyboard focus on the disabled button: present (q3a-after-focus). Missing: the ticked list for Pictures 2 and 3A (finding 1) and the filter-on state (finding 3).
- The four q3a-before frames are being re-shot and were not judged.

---

## Re-confirmation (5 Dec)

Checked: ruling 7 to 10, the spec's last section, notes.md, the mock scripts' sentences, and the Arabic 360 frames q1b, q1b2, q1c-zero-unpaid, q1d-filter-check, q2c, q2d, q3a-after, q3b-after and the English q3a-after-focus (words and the wrapped button), plus 1366 twins of q1b-en, q2d.

### 1. Earlier findings
- Finding 1 (must-fix, ticks not visible): **fixed.** q3a-after (ar/en, 360 and 1366) shows POD-1029 and POD-1030 ticked above the bar; q2d-after-three-ar-1366 shows the three ticks behind the panel and the bar «٣ متعلّمين»; q2c-after-closed-ar-360 shows the other piece ticked with the bar. At 360 the panel itself covers the list (q2b, q2d), so the ticks are seen only in q2c and the 1366 twins: accepted, as long as the card's caption says so (cards Row 3 and Row 4).
- Finding 2 (group heading against tile): **fixed.** q1b-after-ar-360 and -en-1366: two groups, «مستني الدفع» (3 rows) and «تحويلات للمراجعة», each with its own lead line; q1c-zero-unpaid shows only the second group.
- Finding 3 (filter-on state): **fixed.** q1d-filter-check-ar-360: tile pressed, «بتعرض: التحويلات اللي للمراجعة بس (طلبين)», «اعرض الكل ✕», only the second group.
- Finding 4 (split line): **fixed by ruling 7**: the line is gone.
- Finding 5 (note box inset): **fixed.** q2d-after-three-ar-360 and -1366: the note spans the panel's text column.
- Finding 6 (next step in the note): **fixed.** The clause «بعد دي اضغط «ابعتهم مع بعض» تاني» is on q2d, word for word with the spec.
- Finding 7 (announcement and way out): **fixed in words**: q3a-after-ar-360 and q3a-after-focus-en-360 carry both sentences in one block; `role="status"` is stated in notes.md and cannot be seen in a PNG, so the builder must keep it.
- Finding 8 (greyed chip contrast): **fixed.** q3b-after-ar-360: the reason sits outside the dimmed chip at full contrast.
- Notes 9 to 12: **carried unchanged** (both payment tiles off the first phone screen, q1b2-after-first-screen; Management frame not drawn by ruling; card 4's rule; the 360 bar is now two rows, about 149 px, buttons 44 px or taller, the English «Send them together» wraps to two lines inside its button and stays legible, q3a-after-focus-en-360).

### 2. cards.md against the frames
Every quoted sentence in R1, R2, R3a and R3b (the group lead lines, the filter line, the note, the bar's two sentences, the e-mail reason and the sentence under the chips) is word for word on a frame in Arabic, and the English twins match mock/t-p1.js and mock/t-p23.js. The numbers 3 and 2 match q1b (tiles and rows); the bar counts match q2c («قطعة واحدة متعلّمة»), q2d-1366 («٣ متعلّمين») and q3a («قطعتين متعلّمين»). All frames named exist, **except that the cards name them as `.webp` and the folder holds `.png`**: fine only if the publishing step converts them; otherwise the names are wrong (decision for the chief of staff, no row). What is wrong:

### Row 1. cards.md
R2 promises "closing the panel without sending keeps every tick", which no frame shows (q2c is after sending).
OLD:
```
  more remain. Closing the panel without sending keeps every tick. With one piece ticked, no line.
```
NEW:
```
  more remain. With one piece ticked, no line. (Closing the panel without sending keeps every tick: not drawn.)
```

### Row 2. cards.md
R2 quotes the bar «قطعتين متعلّمين» / "2 ticked" after the first piece is sent, but the frame (q2c) shows one piece left and the bar «قطعة واحدة متعلّمة».
OLD:
```
/ "2 ticked") and the button opens the next one
```
NEW:
```
/ "2 ticked", or «قطعة واحدة متعلّمة» / "1 ticked" as in the picture) and the button opens the next one
```

### Row 3. cards.md
Caption of q2c says "panel closed, the pieces still ticked"; the frame is a simulation of the first piece sent, with one other piece still ticked.
OLD:
```
AFTER: panel closed, the pieces still ticked
```
NEW:
```
AFTER: the first piece sent (a simulation), the other piece still ticked, the bar «قطعة واحدة متعلّمة»
```

### Row 4. cards.md
Caption of q2d: on the phone frame the panel covers the three ticks; they are seen only in the computer twin.
OLD:
```
AFTER: three ticked, the first opened alone.
```
NEW:
```
AFTER: three ticked, the first opened alone (the three ticks are seen in the computer picture; on the phone the panel covers them).
```

### Row 5. cards.md
The owner's line says each picture has a computer twin; q1b2-after-first-screen and q2c-after-closed are phone only.
OLD:
```
each has an English twin and a computer twin.
```
NEW:
```
each has an English twin, and all but two have a computer twin.
```

### Row 6. cards.md
R3a: "Untick them, and the button turns on" is a behaviour no frame shows.
OLD:
```
Untick them, and the button turns on.
```
NEW:
```
Untick them, and the button turns on (not drawn).
```

### 3. New in the redraw that Management could misread (not card rows; UI designer or design-system specialist)
- **Should-fix.** The two groups do not look alike: in q1b-after-ar-360 and q1b-after-en-1366 the «مستني الدفع» rows sit in one card with dividers, while the «تحويلات للمراجعة» rows (q1c-zero-unpaid-ar-360, q1d-filter-check-ar-360) are separate cards. Same kind of list, two shapes: use the first group's markup for both.
- **Note.** q3b-after-ar-360: the reason «(واحدة واحدة بس)» now floats at the far side of the row, away from the greyed chip, and may read as stray text; keep it beside the chip.
- **Note.** Both payment tiles are off the first phone screen with no edge cue (q1b2); the R1 card says so.

Ready for Management: **yes, after Rows 1 to 6 are applied** (the `.webp` against `.png` naming and the group-card shape are for the chief of staff and the UI designer to settle; neither changes what Management is asked).
