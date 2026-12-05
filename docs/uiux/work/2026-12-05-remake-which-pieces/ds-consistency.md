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
