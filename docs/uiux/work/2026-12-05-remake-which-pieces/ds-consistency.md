# Consistency check of the finished frames (#337)

Design-system specialist, 5 Dec 2026. Checked: contact sheets of all 85 frames, then zoomed on the pieces field in the three
places (r3/r3b/r4/r5/r7/r8/r9 = G, r11 = F, r18 = H), the band (r16/r17), the queue rows, the e-mails and the WhatsApp frame; the
mock CSS (`pieces-shared.css`, `f-pieces.css`, `h-check.css`); the injected words. Contrast was computed. No browser was run
by me; the frames are the designers' own screenshots. Context7 was not used (proxy 403; not needed).

## Verdict: CONSISTENT WITH FIXES
The three designers drew one part and it reads as one part: same stepper (− n +, 44 × 44, `dir="ltr"` on the stepper only), same
colour group header, same «من ٤» under the name on a phone, same disabled look. The band is built from existing tokens, no amber or
red. Nothing new in colour. Four must-fixes below, none large.

## 1. The pieces field in three places: differences and rulings
| What | Customer (F) | Management (G) | Check (H, r18) | Ruling |
|---|---|---|---|---|
| Rows scroll | no own scroll (`max-height:none`, F override 1) | own scroll 40vh + sticky head | G's, but H re-wrote it as `.h-fit` with **30vh** and a second sticky-foot rule | Customer: **fine, deliberate** (the sheet already scrolls its body; two scroll areas trap a thumb; ds-check 3.8). Check: **must be one part with G** (see 7) |
| «من ٤» on a computer | beside the name (override 2) | own column under «اتطلب» | G's | **Fine, deliberate**: the customer's rows have no column heads and her sheet is 560 wide. Keep 360 identical (under the name, all three). One caution: at 1366 her stepper sits at the far row end, a long gap from the name; acceptable, but cap `.ap-row` width on the sheet at about 420 px if F redraws |
| `.qty-dot` | rule copied into `f-pieces.css` (override 4) | not needed (dashboard loads `quantities.css`) | not needed | **Replace**: put the 5-line `.qty-dot` rule once in `pieces-shared.css` (scoped `.ask-pieces .qty-dot`); delete F's copy. A copy that drifts is the exact inconsistency this check exists to stop |
| Hint colour | `--ink-3` (F) | `--ink-2` (G) | `--ink-2` | **Make one: `--ink-2`** (7.96:1 on white against 5.35 for `--ink-3`; it is an instruction, not a footnote). Delete F's override |
| Legend weight | inherits sheet (`.help-sheet legend`, 800 → draws 700) | shared CSS says **600** | same as G | `font-weight:600` breaks D2 (two weights): change to **700** in the shared CSS |
| Error | inside the field, under the hint, red border on the rows, `.help-err` | in the sticky foot above the buttons, `.ask-form-msg` | not drawn | **Fine, deliberate** (each is where the thumb is: ds-check 4.2). Same words, same `--bad` (5.62:1 on white). Do not copy the red border into the dashboard dialog |
| Total line | none (spec gives none) | `.na-note` neutral | same as G | **Fine**: the total is Management's; the customer's counts are in the steppers. Optional later: a quiet «٣ قطع» under the field |
| Focus ring on − / + | added by F | none in the shared CSS | none | **Must be one**: move F's `:focus-visible` rule into `pieces-shared.css` (G). Today's `.btn` has no ring on these dashboard buttons either; keyboard users on the dashboard need it too |
| Zero state | `٠` in `--ink-3`, 400 | same | same | **Should fix** (see 2) |
| Columns head «تتعمل تاني» | none | sticky | sticky | Fine: only where there is a column to name |
| Hint wording «متعبّية من اختيار العميل» | n/a | yes | **also yes** | Wrong at the check (see 1) |

## 2. Reuse (question 2): everything else reuses existing parts
- Reused as they are: `askForm` / `dialog.ask-form`, `paysField` radios, `.na-note` (+ `.warn` for blank short), `.ask-form-msg`,
  `prb-failed`, `.pill` with info tokens, `.jl-redo` amber line (H found the live queue row is `.jl-where`/`.jl-redo`, not
  `.house-line`: **my ds-check row for the queue was wrong; H's reading is right**), `qtyGroups` chips + `.na-sku`, `help-sheet`, `.help-err`,
  the real e-mail builders, `.help-again` and the tracking box. The WhatsApp frame uses dashed marks and a legend; earlier sheets
  use dashed marks too (found by search; I did not re-open those frames), so the convention holds.
- New, not in the design system, to add under "proposed (task 337)": (a) `.ask-pieces` field type with `.ap-rows`, `.ap-head`,
  `.ap-grp`, `.ap-row`, `.ap-of`, `.ap-total` (G); (b) `.remake-band` (H) = `.na-note` + `.rb-pill`: **should be replaced by existing classes**: it is `.na-note` +
  `.pill` with `--tone-info-bg/-ink`; keep one small class only for the grid gap; (c) the dialog that keeps to the screen with a sticky
  foot (`max-height:100dvh-24px`): one rule, shared (see 7).
- Pills in the band wrap one per line at 360 in r16 but side by side in r17: fine (flex-wrap), but r16 also puts «على حساب Cairo Print House» and «بعد مشكلة من العميل» each on its own line because the house name is long; ok.

**Should fix (G): zero in Arabic is a dot.** At 0 the Arabic digit «٠» in `--ink-3`, weight 400, reads as a speck beside the − (visible in r3, r11, r7). Keep 0 at weight 700 in `--ink-2` (only the − button dims). Latin "0" is fine.

## 3. Direction, digits, targets, contrast, focus
- RTL/LTR: stepper `dir="ltr"` in both languages, row text mirrored, «من ٤» / "of 4" start-aligned. Correct in r3, r11, r18.
- Digits: Arabic in Arabic frames (including «١٠٠ كارت»); Latin in English. r18-en frames show an Arabic reason (data, correct).
- 44 px: steppers, radios, buttons: yes. The customer's `.help-chip` and picks already 44.
- Contrast computed: `--ink-3` on white 5.35, on `#eceef3` 4.61; `--bad` on white 5.62, on `#fde9e6` 4.81; `--tone-info-ink` on `--tone-info-bg` 8.79; `--ink-2` on `#eceef3` 6.86. All pass 4.5:1.
- Focus: only F's frames show a ring (r11-error). See table.
- Button wraps: r18's «فيه مشكلة: يتعاد» wraps onto two lines at 360 (today's look, but G fixed the same problem for «اعمل…»: `nowrap`, size to words). Use G's button rule at r18 (should-fix, H).

## 4. Wording (writing guide, CLAUDE.md)
- No «مورد», plain «خامات», cash on delivery or in-house printing anywhere in the words; «خامة سادة» used (blank short); «المطبعة/الورشة» in the radio (today's key). Quotes: Arabic «» and English “” correct.
- **r14 legend (F, Arabic): «والمطبعة هي اللي بتتحمل»** should be «والمطبعة/الورشة هي اللي بتتحمل» (a workshop may be the maker; writing guide).
- r14 English message: «Colour / size: Black · M ×1» and «Quantity: 1» repeat the count; fine as the real message's layout, not new.
- E-mail Arabic: «عملنالك ٣ قطع … واتشحنوا» is Egyptian and plural-correct; subject English “news about the problem you reported” is today's, fine.

## 5. Numbered findings
1. **r18-step-ar-360, r18-step-en-1366 (H): MUST-FIX.** The field's hint still says «متعبّية من اختيار العميل، وتقدر تغيّرها» / "Filled in from the customer's choice…". At the check there is no customer's pick; the lines are the remade pieces. Drop that hint line there (the spec's J3 step 4 says "filled in with the remade pieces"); keep «دول بس اللي هيرجعوا…».
2. **`pieces-shared.css` (G): MUST-FIX.** Add `:focus-visible` ring on `.qty-step .btn` (F's rule moves here; remove from `f-pieces.css`), so all three places have it.
3. **`f-pieces.css` (F): MUST-FIX.** Remove the copied `.qty-dot` rule (and the two `.help-sheet .ask-pieces .qty-dot` lines); G adds one `.ask-pieces .qty-dot` rule to the shared CSS.
4. **`h-check.css` (H) and `pieces-shared.css` (G): MUST-FIX.** r18 uses a second copy of "dialog keeps to the screen, sticky foot, rows 30vh" (`dialog.ask-form.h-fit`) while G's step uses 40vh. One rule, G's, applied to every dialog that holds `.ask-pieces`; re-shoot r18 with it (rows then look as in r3).
5. `pieces-shared.css` (G): SHOULD-FIX: legend 600 → 700 (D2).
6. `pieces-shared.css` (G) and `f-pieces.css` (F): SHOULD-FIX: hint `--ink-2` in both; delete F's `--ink-3` override.
7. `pieces-shared.css` (G): SHOULD-FIX: zero in `--ink-2`, 700 (the Arabic zero is a dot); re-shoot r3, r3b, r7, r11, r18 only if the zero is visible.
8. r18-step-ar-360 (H): SHOULD-FIX: OK button on one line (size to words, as G's buttons).
9. r14-message-ar-360, `f-r14.js` (F): SHOULD-FIX: «المطبعة» → «المطبعة/الورشة» in the legend.
10. r16-check-*, r17-second-* (H): SHOULD-FIX: replace `.remake-band` by `.na-note` + `.pill` (+ a one-line gap utility) in the notes, so the design system gets no new class; the frames stay as they are.
11. r11-form-ar-1366 (F): NICE: cap the row width so the stepper is not at the far end of a 560 px sheet.
12. Notes (G, F, H): list the new part names once, under "proposed (task 337)", so I can add them to `design-system.md` when the design is approved.

## Hand-back
Verdict: consistent with fixes. Must-fix: 1 (H), 2 (G), 3 (F), 4 (H and G). I did not edit frames, mock files, `src/`, `public/`, and did not commit.

---

## R2 frames (names lists and photo sets: r20-r29), 5 Dec evening

Checked: the frames listed in the request (each opened; the 360 ones zoomed), `pieces-shared.css/js`, `f-pieces.css`, notes R2 of G and F, ds-check "R2", ruling 18. Contrast computed. Frame times were compared with the shared files' times (`pieces-shared.js/.css` last written 17:17:40).

### Verdict: CONSISTENT WITH FIXES
It is one part on both sides: same `.ap-tick` row (box 22 px at the start, ticked row `--accent-soft`, bold name, muted «#١٢»), same `.ap-thumb` 52 px with the empty failed box, same stepper on a second line under a ticked photo, same search + «كلهم فيهم المشكلة» + one chosen note + 50-row box + «اعرض ١٠ كمان». F adds no CSS of its own (`f-pieces.css` last changed 15:03, before R2); only G's `.help-sheet .ask-pieces:has(.ap-tick) .ap-rows` rule is on her sheet. The 50vh box and the sticky foot hold with 60 names (r20-scrolled, r24-end, r29-more). Management has one note above the box, as ruled. One contrast failure and stale F frames are the must-fixes.

### Checked and fine
- **Shared, not redefined:** `.ap-thumb` copies `help.css:108` once (ruled in my R2 check); `.qty-step`, `.na-note`, `.btn`, `.btn-block`, `.ask-form-msg`, `prb` pills, the band and the amber queue line are today's. Nothing redefined in `f-pieces.css`.
- **44 px:** tick rows 44-64 px (whole row is the label), search 44, «كلهم» 44, «شيل الكل» 44, «اعرض كمان» 44, stepper buttons 44.
- **RTL:** in the frames made after the fix «#١٢» reads `#١٢` (r24, r25, r27-r29); Arabic comma «،» between names and details in r24/r25/r29; the photo detail reads «١٣ × ١٨ سم، ٣ نسخ» in r25, not «· ٣ نسخ».
- **Contrast:** `--ink-3` on `--accent-soft` 4.82:1; `--ink` on it 15.7:1; `--ink-2` on `.na-note` 6.86:1; the error `--bad` on white 5.62:1.
- **Same as approved frames:** the dialog buttons sized to their words, the sticky foot and the charge line are as r3/r4/r18; the band is r16's (`.na-note` + info pills); the legend, hint lines and total pattern are r3's; her sheet is r11's (search and chosen line outside the box, 50vh box only for ticks, ruling 14 kept for counters).

### Numbered fixes
1. **MUST-FIX, designer F: re-shoot `r20-ar-360`, `r20-ar-360-scrolled`, `r21-en-360`, `r21-en-360-scrolled`, `r22-ar-360`, `r22-ar-360-scrolled`** (and `r23` if rows show) with the current shared files. They were shot at 17:16, before the last shared change: they still show «١#» (reversed) and «سم · ٣ نسخ» / «سم · نسختين» with the middle dot that reads as a zero beside Arabic digits. G's r25 (17:17:50) is right.
2. **MUST-FIX, designer G, `pieces-shared.css` `.ap-clear`:** «شيل الكل» is `--accent` 14 px bold on the `.na-note` fill `#eceef3`: **4.31:1**, under 4.5. Use `--ink` (15:1) with the same underline, on both sides (on white `--accent` is 5.01:1, but one rule is simpler). F re-shoots r20-r22 with it (one re-shoot with fix 1).
3. **SHOULD-FIX, designer G, `pieces-shared.js` chosen line:** r21 shows Arabic names inside an English sentence breaking mid-name («… منى» / «سامي, …»). Put each name in `<bdi>` (short names `white-space:nowrap`), and show the list on its own line (`.ap-chosen-list{display:block}`) when the page language differs from the names' script; keep «، » in Arabic and ", " in English. Same for the queue line in `r28-row-ar-360` (G, `g-r2.js`): «يتعاد: اسمين من ٦٠ (منى / سامي، يوسف عادل)» splits «منى سامي» across two lines; wrap each name in `<bdi>`.
4. **SHOULD-FIX, designers G (JS option) and F (frames):** on her sheet the chosen line is plain text, on Management's it is a `.na-note` box. `.na-note` lives in `admin-shell.css`, which the order page does not load, so it cannot style it. Use her sheet's existing note, `.help-about` (`help.css:111`: padding, radius 12, `--bg` fill), through a class option on `buildTicks`, so she also sees a boxed note. Re-shoot r20-r22 once with fixes 1-4.
5. **NICE, designer G, `pieces-shared.css`:** after «اعرض ٥٠ كمان» the focus is set by code, so `:focus-visible` is false and today's global `input:focus` ring (`styles.css:123`) draws on the checkbox only (r29-more) while keyboard focus rings the row. Either is visible; make it one: `.ap-tick:has(input:focus)` ring on the row, and `input:focus{outline:none}` inside `.ap-tick`.
6. **NICE, designer F, `f-pieces.css`:** the older `.ap-rows{max-height:none; overflow:visible}` still sits in the file and loses to G's `:has(.ap-tick)` rule only by specificity. Keep, but add a comment pointing to G's rule so nobody removes it (the counters need it).

### G's own wording choices, only as they touch parts and patterns
- **Legend «أنهي أسامي فيها المشكلة؟» on Management's step (reusing `help.whichNames`):** the counters' Management step asks «أنهي قطع تتعمل تاني؟» (what to make again); the ticks ask what has the problem. Same slot, two questions. Pattern should be one: ask the UX designer for `remake.whichNames` / `remake.whichPhotos` («أنهي أسامي تتعمل تاني؟»). Not a component issue; the frames stay.
- **Photos hint «العميل اختار: ٧، ١٢»:** the counters' hint shows what she chose with its count («أسود M ×١»). The photo hint drops the copies (12 with 1 of 3), so it says less than her pick. Ask for «٧، ١٢ (نسخة واحدة)» in the same pattern as the chosen line («(نسختين)»).
- **Button «اعمل اسمين تاني» / «اعمل صورتين تاني»:** same pattern as `prb.remakeOkN` with a counted noun; fine. Photos are counted in photos while the total adds the copies in brackets: consistent with the chosen line.
- **«هتتعمل تاني: الـ٦٠ كلهم»:** parallels `help.tickedAll`; fine.
- **Band title «إعادة: افحص الاسمين دول بس»:** `remake.check.two` counted in names, same band; fine.
- **The note above the rows box:** as ruled (ds-check R2, conflict 4); fine, it never scrolls away.
- **«كلهم» on photos ticks every copy:** sets each stepper to its maximum, not 1 (ruling 18 f starts a single tick at 1). Acceptable if «شيل الكل» resets them to 1; say it in the notes.

I did not edit the mock, the frames, `src/` or `public/`; no commit, push or post.

---

## r30–r38 (the piece step in «عند المطابع والورش» and a plan's part), 5 Dec

Checked: all frames r30–r38 (contact sheets, then zoomed), ux-spec §12, rulings 23a/24, notes-G "r30–r38", `g-r30.js` and the shared `pieces-shared.css/js`. Contrast from tokens.

### Verdict: CONSISTENT
No frame needs a fix. They use the same parts as r18 and r3, in the same order and look, and G invented nothing: the pieces field (`.ask-pieces` through `PiecesMock.build`, `pieces-fit` dialog, sticky head «تتعمل تاني», `.na-note` total), the `.ask-radios` / `.ask-radio` «على حساب مين؟» (44 px rows, accent radio), the charge line (`.na-note` neutral, Management only), `.ask-form-msg` for errors, `.btn` / `.btn-primary` buttons sized to their words. Today's titles, notes, reason fields and buttons are left as they are. The only new words are the two forced notes (`hj.bad.notePieces`, `hj.bad.notePlanPieces`), which are plain text in today's note slot.

### Answers
- **Radio drawn into dialog A in today's radio markup: acceptable.** It is the same markup `askForm` already makes for a `type:'radio'` field (`admin.js:3174`, `.ask-radios` / `.ask-radio`, `admin-shell.css:298-302`). In the build, A only needs `paysField(...)` added to its `fields` (as «مشاكل العملاء» and B already do) and the frame is what you get. Nothing is invented; the hand-made ids (`askf-9-*`) are a mock detail.
- **Operations (r32):** radio shows the maker only, no «علينا إحنا», no charge line: same as r5.
- **Plan's part (r33, r34, r35):** rows capped at that part's counts («من ٨» navy, red, heather; «من ١٥» white and black), total «قطعة واحدة من ٨»: same field, fewer lines.
- **Contrast:** `--bad` error on white 5.62:1; `--ink-3` «من ٤» on white 5.35:1; note text `--ink` / `--ink-2` on `#eceef3` 15.0 / 6.86:1. No new colour.
- **44 px:** stepper buttons, radio rows, both footer buttons ≥ 44. **Focus:** none left on in any frame; the stepper has today's ring from `pieces-shared.css`; one ring only (no double ring on the radios).
- **Direction:** RTL right in all, LTR in r38 (stepper `dir="ltr"` only); Arabic digits in Arabic, Latin in English; no «·» beside Arabic digits; «المطبعة/الورشة» in the radio.
- **r37, two errors in one message line:** both sentences sit in the one `.ask-form-msg` (`role="alert"`) above the buttons, in the sticky foot, as in r9: reason's sentence first (its field is first), then `remake.pickOne`. Fine. For the build: focus goes to the first failing field (the reason box), as today's check does.

### Differences between the two dialogs that the build note should settle (not frame fixes)
1. **Reason field:** A is a textarea (300 chars), B a one-line field. Today's; leave. The pieces field and the radio come after it in both.
2. **Titles and button words** are three different families: A «إيه المشكلة؟» / «رجّعها للإنتاج» (plan: «رجّعها تتبعت تاني»), B «فيها مشكلة» / «فيها مشكلة», check card «إيه المشكلة فيه؟» + house / «فيه مشكلة: يتعاد». Today's; leave, but list them in the build note so nobody "fixes" one without the others.
3. **One piece (r36, mug):** the radio is added, no pieces field and **no charge line**. This matches the approved r6 (the mug dialog had no charge line either), so keep it. The gap is real though: with «علينا إحنا» chosen on a one-piece job, Management sees no «+٤٥»; say in the build note whether the charge line should show for one piece too (a one-line change; I recommend it for Management only, and it needs a one-piece variant of `remake.cost.*`).
4. **Charge line in A and B** appears only when the pieces field does (r30, r31, r33, r34); same rule as r3.
5. **Radio maker's name** breaks inside the brackets at 360 («(Cairo Print / House)»): today's `paysField`, as in r18; already on the list for the main chat with Management's OK.

### Nice-to-have (no re-shoot)
- r35 (1366): the panel under the dialog is today's page; nothing to change.
- `r32-top-ar-360`: shows the dialog opened mid-scroll (the reason box cut at the top); fine as a "top" shot but a caption "scrolled" would help the card writer.

I did not edit the mocks, frames, `src/` or `public/`; no commit, push or post; I started no servers.
