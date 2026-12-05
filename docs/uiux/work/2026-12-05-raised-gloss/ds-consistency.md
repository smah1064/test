# Consistency check after drawing: 3D raised gloss (#306)

Design-system specialist, 5 Dec 2026. Read: both CSS files, the drawing scripts (hatch, halo, mark values), notes A and B, ds-check.md, and 26 of the 41 pictures (every kind of frame, both languages; the AR/EN twins of a frame share one script). Nothing under `src/` or `public/` touched.

## Verdict: consistent with fixes

The two sets are one design where it matters: the same violet `#6b2fb3` and `#f3e8ff`, the same 45 deg hatch (5.5 px period, 1.5 px line, 16% tint), the same grey -45 deg no-gloss hatch (6 px period, 1 px, `rgba(70,74,82,.6)`), the same sparkle disc (16 px, 1.5 px ring), the same zone label pill, the same meter (white card, radius 12, 10 px bar, track `#e3e6ec`, fill `--ok` / `--warn` / `--bad`, ticks 1 x 14 at 30% and 50%, tag pairs of ds-check 1.2), the same grey tag (`#eef1f6` / `#2b3140`), the same legend swatches. Nothing is on the "Do not" list (no strike-through, no new toggle or tab bar, no dark mode, weights 400 and 700 only, no text under 12 px except `.proof-cap`). There are 5 things to fix before Management sees the sheet (findings 1 to 5), the rest is for the build file.

## Findings

Seriousness: **M** = must fix before Management sees it; **B** = fix in the build file only; **N** = note.

1. **M, designer B.** `g08-desktop-back-en-1366` (lamination row): the chosen chip reads "Matte lamination +EGP 60". ds-check / A / B's own price story: matte lamination is included when gloss is on, so the price is dropped from the chip (A: `g02-*`, line "Matte lamination is included in the price"). Two values: B shows +EGP 60, A shows none. Follows ds-check and A: no price. Check `g07-*` for the same.
2. **M, designer B.** `g10-folded-desktop-en-1366` against `g09-folded-cover-en-360` / `-ar-` (same product, same cover): print ghost at 80% in g10 (title reads dark), 35% in g09, g07, g08 and in all of A's pictures. ds-check B: 35%. Follows ds-check: 35%. If the title must stay readable, that is a new ruling, not a drawing choice.
3. **M, designer B.** Fold band: `g09`, `g09b`, `g10`, `g10b` (ar/en) draw, besides the grey hatch, a solid grey inner line (`rgba(70,74,82,.9)` 1.5 px) and a solid near-black fold line (`#171a21` 2.5 px, a hard-coded colour). ds-check D: the fold band is the same grey hatch as the edge band, nothing else. The black line reads as a heavy bar and is a new part. Follows ds-check: hatch plus "Fold" label only. If the chief wants a fold line, it needs its own proposed part and a token; until then B removes both lines.
4. **M, designer B.** `g08-desktop-back-en-1366` and `g07-desktop-ar-1366` (layers list): the tag «Gloss-only shape» / «شكل لمعة بس» leaves the name 2 to 5 characters ("B…", "«منة ح…", "0100 000 00…"), so the layer cannot be told apart. ds-check G: a 12 px tag at the end of the row. Fix: tag under the name on its own line, or the shorter wording if the UX designer allows; names truncate with an ellipsis only after at least about 10 characters. Not a CSS difference between A and B (A draws no layer list).
5. **M, designer A.** `g01-option-off-en/ar-360` against `g02-option-on-en/ar-360` (lamination row): in g01 the real chips flow inline with the price on the same line (3 chips on 2 rows, ds-check "price on the same line"); in g02 the same row becomes a 3-column grid with the name over the tag. One row changes shape when gloss is chosen, and the new gloss row above it (stacked name over price) is a third look. Two values: A g01 inline wrap, A g02 grid of 105 x 44 to 66. Fix: draw g02's lamination row the way g01 and the real editor flow it (tag drops under the label inside the chip when it does not fit). The stacked name-over-price for the three-option gloss row only is accepted (A's note), but it must be said in the build file as "phone only".
6. **B, designer B (build: take A's structure).** Meter header: B has `flex-wrap: wrap`, so the tag drops under the text when the line is long (`g10-folded-desktop-en-1366`: "A lot of gloss" on its own row; in `g07-*` it sits on the row). A never wraps (tag `flex: none`, text wraps). One meter, two shapes. Follows A: no wrap on the tag.
7. **B, designer B.** Greyed paper swatch ring. A: `opacity 1`, border `2px dashed #9aa1b0` (hard-coded, a new colour), plus a wash `rgba(243,244,246,.55)` in an extra `<i>`. B: `opacity .6`, border `2px dashed var(--ink-3)`. ds-check A: ring dashed `--line` 2 px, no stroke. Neither follows it exactly; `--line` is too pale on `#fff` to read (the chip uses it with a fill, the round swatch has none). Build: B's token (`--ink-3`), no opacity, no wash element; ds-check A is updated to say `--ink-3`. Pictures `g02b-*` (A) and `g10b-*` (B) are close enough to keep.
8. **B, designer A.** Halo around a tint outline: A draws a white stroke 2.5 px centred 1.75 px outside the shape, so about 2.25 px of white shows outside the violet line (`g03`, `g04`, `g05b`, `g06b`, `g03x`). B draws a 3.5 px white stroke centred on the line, so 1 px shows outside (`g07`, `g10`, `g12`). ds-check C: 1 px outside. Follows B (and the spec). A's pictures keep working; the build uses 1 px.
9. **B, designer B.** "No ink" mark (gloss-only shape): A = one ring (r 7.25) with a diagonal slash across the disc (`g03`, `g04`); B = outer 16 px ring plus an inner ring r 3.6 plus a slash (`g08`, `g09`, `g10`, `g07`), so a double ring. ds-check C: "empty violet circle with a diagonal line". Follows A. The sparkle itself is the same geometry (four points, 4.8 / 5 tip, 1.2 to 1.3 inset); no change.
10. **B, designer B.** Why-line: B adds a "ⓘ " before the line when `role="status"` (`g10b-folded-papers-ar-1366`); A has none (`g02`, `g02b`). ds-check A: plain 13 px / 400 `--ink-2` line. Follows A (and ds-check): drop the `::before`.
11. **B, designer B.** `g08-desktop-back-en-1366` lamination row: the greyed "No lamination" chip is inline with its tag, while the greyed "Glossy lamination" chip is stretched across the row (287 px) with the tag centred under the label. Same part, two shapes in one row. Fix: both chips hug their content (the tag may drop under the label, left-aligned like the label), as in A's g02.
12. **B, build only.** Line heights: tags 1.5 (A) against 1.4 (B) for `.gloss-tag`, meter tag and layer tag. ds-check gives no value; the text rows around use 1.5. Take 1.5 (A); keep B's `white-space: nowrap`, `flex: none` and `vertical-align: middle`. Heights: tag 22 px (A) against 21 px (B).
13. **B, build only.** Meter inner spacing: A has `gap: 8px` between the text row, bar and message; B has 8 px under the row, `margin: 2px` on the track and 6 px above the message (about 4 px less between bar and message). Take A (one rhythm, no margins on the track).
14. **B, build only.** Legend swatch: A adds `margin-inline-end: 8px`; B has `flex: none` and relies on the list's gap. Take both (margin from A, `flex: none` from B). Swatch size, border, hatch angle and pitch are identical (22 x 10, 1.5 px violet; grey 1 px, `-45deg`, 6 px).
15. **N, designer A.** Zone label: ds-check D says the label shows when the Gloss layer opens, then fades. B shows «حافة» / "Edge" / «طيّة» in every picture of the layer (`g07`, `g08`, `g09`, `g10`); A shows none in `g03` (A's note: it has faded). Both readings are allowed; the sheet's text should say the label fades after a moment. The two label styles are identical (white, 1 px `--line`, radius 999, 2 x 10, 12 px / 700, `--ink`).
16. **N, designer B.** `g12-proof-*`: "Gloss only" is solid violet on white; ds-check H says violet hatched fill on white (the hatch is what says "this part gets ink" in the editor and the preview). B's note says the change was deliberate. Also the sides now stack in one column (`.proof-sides:has(.gloss-proof)`), not three views in the existing 120 px auto-fit row. Both are changes to the existing proof page; the build file must list them, and the chief decides whether Management sees solid (clearer to read) or hatched (the same as everywhere else).
17. **N, designer B.** `g07-desktop-ar-1366`: in the dock the quantity row is cut at the left edge ("1000 كا") and shows four empty `0` boxes. It looks like the real editor, not the new parts; B to confirm it is not caused by the injected CSS, otherwise leave it.
18. **N.** Naming: A uses `.gl-*` (`.gl-meter`, `.gl-bar`, `.gl-ltag`, `.gl-zone-label`), B uses `.gloss-*`, `.gm-*`, `.gl-tag`, `.zone-label`. Same meaning, different names; the build uses one set (table below). `.gloss-off` / `.gloss-tag` / `.lg-gloss` / `.lg-nogloss` already match.

## Arabic / English (item 3)

- Mirroring is right in every frame I opened: meter fill grows from the start (right in Arabic, left in English), tag at the end, ticks at 30% and 50% of the track from the start in both; chips and pill halves swap sides; the canvas never mirrors (marks always at the canvas left corner, hatch angles unchanged).
- Fold band: right edge in Arabic (`g09`, `g10b`), left edge in English (`g09-en`, `g10`), as ds-check D. Its label is rotated the same way in both languages.
- Numerals: Arabic pages use Arabic digits for money, percent (١٨٪) and counts; phone numbers stay Latin, isolated. English uses Latin. No mix found, except A's own note that the build must isolate names and phones.
- Truncation: only finding 4 (layer names) and the product title in the top bar (real editor, already so). Tags, chips, the meter text and the why-lines do not overflow at 360 in either language; the long English meter line wraps (finding 6).
- `g11a-preview-views-ar-360`: two stacked tab strips plus the views strip are all centred or start-aligned differently (the top strip is start-aligned, the side and view strips are centred). Build: align the two lower strips like the top one (start). Designer B, **N**.

## Sizes at 360 (item 4)

| Control | Size | Source | Verdict |
|---|---|---|---|
| Gloss option chips (3) | 105.3 x 44 | A CSS `.gl-field .chips .chip` `min-height: 44px` | ok |
| Greyed lamination chips | 105.3 x 44 to 66 | A | ok |
| Paper swatch (greyed) | 34 x 34, hit 44 x 44 | real `.swatch::before` / `::after` `inset: -5px`; kept by both files | ok |
| Switch row «اللمعة على ده» | 336 x 44, box 20 | A | ok |
| Print / Gloss pill halves | 54.7 and 52 x 44 | real pill | ok |
| Preview tabs, view tabs, side tabs | 44 | B CSS (`min-height: 44px`, 820) | ok |
| Sparkle and no-ink marks | 16 x 16 | not controls | ok |
| Meter | 344 x 56 | not a control | ok |
| Toast «تراجع» | 32 high | A's note, real `.toast-action` | **below 44: B-file fix** (`min-height: 44px` on the action at 820) |
| Gloss option chips and chip rows in B's own rows | not set in `gloss-B.css`; notes B say 44, the CSS only sets `.side-tab` | B | **below 44 (36.8 real): build must add A's `min-height: 44px` rule to all gloss chips** |
| Proof ticks (two `.approve-check`) | row height not measured; drawn at 1366 only | B | **N: not shown at 360; build sets `min-height: 44px` on the row** |
| Layer-row tag rows | drawn at 1366 only | B | **N: 44 px row on phones (ds-check G) not shown** |

## One merged stylesheet (item 5)

| Part | Take from | Notes |
|---|---|---|
| Option row: label, sub-line, help, days line (`.gl-sub` / `.gloss-sub`, `.gl-days` / `.gloss-days`, `.gl-help`) | A | same values; one set of names (`gloss-sub`, `gloss-days`, `gloss-help`); B's `margin: -2px 0 6px` dropped for A's `gap: 2px` |
| Three-chip gloss row (3 columns, name over price, 44 px) | A | only at 820 or less; on desk B (plain `.chips`, price inline) |
| `.chip.gloss-off` | A = B (identical) | no line-through, `--ink-2`, dashed `--line`, weight 400 |
| `.gloss-tag` | A for `line-height: 1.5`; B for `vertical-align: middle` | colours, 12 px / 400, padding 2 x 8 identical |
| `.swatch.gloss-off` | B (`--ink-3` ring), without opacity or wash | A's `#9aa1b0` and `<i>` wash dropped; keep `::before { content: none }` from A so the diagonal sold-out stroke never shows |
| Why-line | A (no icon) | `role="status"` stays |
| Tint, outline, halo (canvas, drawn in JS) | pattern from both (identical); halo from B (1 px) | A's script `a-parts.js` halo changes from 2.5 px stroke at 1.75 offset to 3.5 px stroke on the line |
| Sparkle and no-ink mark | A (SVG disc, single ring) | B's CSS `.gloss-mark` is the same 16 px; no-ink with one ring |
| Zone label | B (`.zone-label` with the `.rot` variant) | A's `.gl-zone-label` is the same without the transform |
| Fold band and edge band hatch | B (hatch) | without the inner and the black fold line (finding 3) |
| Meter | A structure, B class names | `.gloss-meter.ok/.warn/.stop` on the container (A), `.gm-*` or `.gloss-meter-*` for the parts; tag `flex: none`; line-height 1.5; no track margins; on the phone `.stage-wrap > .gloss-meter.on-stage` `inset-inline: 8px; bottom: 72px` (both files agree) |
| Layer-row tag | B (`white-space: nowrap`, `flex: none`) with 1.5 line-height | `.gloss-ltag` |
| Switch row on the element (F) | A only | `.gl-switch`, 44 px row, `accent-color: var(--ok)`, `.is-off` at 50% |
| Legend swatches | A margin + B `flex: none` | sizes identical |
| Check-list "and N more" row | A | `.check-list li.gl-more` |
| Preview: «لمعة» tab and view tabs (`.pv-views`, 44 px at 820, head wrap) | B only | A has no preview picture |
| Proof (`.gloss-proof`, three views, stacked sides) | B only | see finding 16 for the open point |
| Inside-page note (`.gloss-inside-note`) | B only | same slot as the pill |
| Toast width fix (`#toast-root` `left/right: 8px`) and `.toast-action` 44 px | A (the fix) + the 44 px rule from this check | A's note: needed in the build |

All new colours in the build: only `#6b2fb3`, `#f3e8ff`, the tag pairs of ds-check 1.2, `rgba(107,47,179,.16)`, `rgba(70,74,82,.6)`; no `#9aa1b0`, no `#171a21` fold line.
