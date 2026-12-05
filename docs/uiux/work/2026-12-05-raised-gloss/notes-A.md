# Notes A: pictures 1 to 6 (3D raised gloss, #306), phone 360 px

Designer A, 5 Dec 2026. All pictures are the REAL editor (`/editor.html?product=bizcards`, local copy, `public/css/*.css` and real fonts), 360 x 780, deviceScaleFactor 2, light. The real editor was driven through its own tools (text tool, image upload through `#file-input`). Only the new parts were added, by injecting CSS and DOM with Playwright. Nothing under `src/` or `public/` was touched.

Files (all in this folder):
- Pictures: `img/g01-option-off-{ar,en}-360.webp`, `g02-option-on-{en,ar}-360.webp`, `g03-gloss-layer-{ar,en}-360.webp`, `g04-stop-{ar,en}-360.webp`, `g05-warn-{en,ar}-360.webp`, `g06a-photo-{ar,en}-360.webp`, `g06b-logo-{ar,en}-360.webp`. All under 120 KB.
- Extra frames (not asked, needed to show what a sheet or a dialog hides): `g02b-option-on-paper-{en,ar}-360.webp` (the paper swatches greyed), `g04b-stop-list-{ar,en}-360.webp` (the check sheet with the three stop lines), `g05b-warn-canvas-{en,ar}-360.webp` (the canvas behind the warning dialog).
- Proof crop for picture 3: `img/g03x-tint-on-black.webp` (same tint, same halo, on a black card).
- Shared CSS: `mock/gloss-A.css`. Page script (marks drawn at the canvas's real scale): `mock/a-parts.js`. Wording of ux-spec §5: `mock/a-text.js`. Drivers: `mock/a-lib.js`, `mock/a-pictures.js`, `mock/a-run.js` (`NODE_PATH=/opt/node-tools/node_modules node mock/a-run.js`, needs the local shop on port 4491).

Sample content (fixed): «منة حسن» / "Menna Hassan", «مصممة جرافيك» / "Graphic designer", 0100 000 0000, round "MH" logo (transparent PNG) and a small portrait photo, off-white card with dark text. 100 cards EGP 150; Front +120, Both +160, 3 working days (samples; no "sample" label inside any screen; the sheet's text must say "sample numbers, not a quote").

## What is real and what I added

| Pic | Real (today's editor) | Added by me (new parts of ds-check §2) |
|---|---|---|
| 1 | header, tool row, canvas with the card, the product sheet (`.panel`, 36dvh scroll), size, lamination row, buy bar | row «لمعة بارزة 3D» with sub-name, three chips (price on each chip), help line (A, part of the row) |
| 2 | same, price in the buy bar, real `POD.toast` with `.toast-action` | chosen "Both sides" chip, days line, lamination chips greyed with tag (A) and the "why" line, matte chosen, "included" line, toast «غيّرنا السلوفان لمط عشان اللمعة. تراجع» |
| 3 | header, element bar for the selected name (Done / Font / Size...), side tabs, real `#method-pill`, real `#check-chip` (OK), canvas, selection frame, stage controls, buy bar | print ghost at 35% (B), no-gloss edge band, tint + sparkle on name and logo (C), gloss-only border with the "no ink" mark (C), switch row on the element (F), coverage meter 18% "Good" (E) |
| 4 | as 3, real check chip (red), real `POD.toast` error | stop state: panel (gloss-only big shape), red dashed outlines (copy of `editor.js:1048-1056`), zone outlined red, meter 56% red, chip text «٣ للمراجعة» |
| 5 | real `#check-ask` dialog (title, two buttons, order and primary button as in the code) | meter amber 38%, ⚠ items text, chip amber |
| 6 | element bars for a photo and for a logo, DPI tag | switch row disabled with its line (A frame), switch on with the logo line (B frame) |

## Per picture: choices, and what I could not draw

**1 (AR).** Chips are in a 3-column grid with the price on a second line of the chip (name over price). Reason: at 360 px "الوجهين +١٦٠ ج.م." does not fit on one line with two other chips, and a wrapped third chip on its own row looked broken. Choice between two readings of ds A ("price on the same line" vs "wraps to two lines at 360"): I took the second, but as a stacked label, not as an accident of wrapping. The sheet shows the row at the top of its scroll area; the sheet is today 36dvh, so the lamination row sits partly below.

**2 (EN).** The real toast sits low and is two lines because `#toast-root` is `left: 50%` (shrink-to-fit); I widened it (`left/right: 8px`) so it is one line at 360. That is a fix the build needs. I also put the toast just above the sheet, not above the buy bar, because above the buy bar it covers the greyed lamination chips (the sheet is only about 280 px high). It covers the bottom of the card on the canvas instead. The build can choose; I recommend this position while the product sheet is open. Lamination chips: «بدون سلوفان» and «سلوفان لامع» greyed with the tag; «سلوفان مط» is chosen and its price is dropped from the chip because the matte film is included (`gloss.included`). The "why" line sits under the lamination row; the same sentence under the paper swatches is in `g02b`. In the swatch version the tag is in `title` / `aria-label` only (ds A), the ring is dashed, no diagonal stroke. Pearl shimmer is not on `bizcards`, so it is not drawn here (it is on picture 10, designer B).

**3 (AR).** Reading choices:
- Meter position: ds E says "bottom of the stage on a phone". With a selected element and its switch row the free space is directly under the card, so the meter sits there (never over the canvas, never over the stage buttons). It is placed from the canvas's own geometry.
- The switch row: ds says "in `.float-bar`'s properties row". On a phone the real `.float-bar` is the small floating action bar (edit / duplicate / delete) over the card; a row inside it would cover the card. I put the tick line in the existing white `#el-strip` under the element bar (44 px row, `accent-color: var(--ok)`). I hid the floating action bar in the picture so it does not cover the border and the phone line; today it shows in the real editor.
- Tint is drawn over the print at 100% strength of the hatching and under the selection frame, from a scan of the real ink (tight box), 3 px padding, so it sits exactly on the glyphs and on the logo's circle.
- The gloss-only border: 1.25 mm wide band (5 canvas units), outlined violet, marked with the "no ink" ring. Its layer-row tag «شكل لمعة بس» (G) is not on this screen (the layer list is a separate sheet); not drawn.
- Zone labels («حافة») are not drawn: ds D says they fade after the layer opens, and the legend (in the check sheet, `g04b`) keeps them.
- `g03x-tint-on-black.webp`: crop of the same marks on a black card (mockup recoloured to `#171a21`, text white). The white halo and the sparkle disc read on black; the stripes alone would be 2.7:1 (the ds figure).

**4 (AR).** One screen cannot hold the chip, the meter, the outlines, the toast AND the list. The phone hides the side tabs, the pill and the chip while the check sheet is open (`styles.css:1781`). So `g04` is the moment after "Add to cart": chip red, meter red, outlines, toast, first red element selected (the title, as the list's first item). The ⛔ list is in `g04b` (the check sheet, meter first, list, then the legend with the two new items). Reordering the sheet (legend after the list) is my recommendation: with five legend lines first, the list falls below the fold. The toast covers the stage buttons (Live preview, undo): the meter and the toast cannot both fit above them. The stop causes drawn: title inside the edge band, phone line 8 pt, coverage 56%. The big "gloss-only shape" that makes 56% is only there to make the number believable.

**5 (EN).** The real dialog covers the whole card at 360 px, so `g05b` shows the same moment without the dialog (amber chip, amber meter, red dashed outlines on the two warned items, the near-touching tint boxes). Warned items are outlined red dashed because that is what the editor does for every issue, warning or stop (`issueObjs`); ds §3 says red is for problems only, so I kept to what the code does. Order and primary button of the dialog are the real ones (add anyway is the plain button, "Go back and fix" is primary).

**6 (AR).** Frame A (`g06a-photo`): photo selected, tick off and the row at 50% opacity (ds F), the line `gloss.photo` in `--ink-2` under it, no tint on the photo. Frame B (`g06b-logo`): logo selected, tick on, `gloss.logo` line, the logo's circle tinted. The real DPI tag overlaps the logo's top left corner next to the sparkle; that is the editor's own tag.

## Things I changed in the content to keep the real editor quiet
- The title «مصممة جرافيك» / "Graphic designer" is in the editor's own list of sample texts and triggers "Still says…". I added an invisible zero-width character so it counts as the customer's text. Same visible text.
- Every placeholder flag was cleared so the chip reads "Ready to print" where the spec's state says it is fine.
- EN name is 26 units and AR 36, so both stay inside the safe line.

## Measured sizes of the new controls (360 px, CSS px)

| Control | Size | Note |
|---|---|---|
| Gloss option chips (pic 1, 2) | 105.3 x 44 each | 3 columns, grid gap 8 |
| Lamination chips (pic 2) | 105.3 x 44 to about 66 | taller when the name wraps to two lines and the tag sits under it (EN) |
| Greyed tag `.gloss-tag` | 92 x 22, 12 px / 400 | not a control; `#2b3140` on `#eef1f6` about 11:1 |
| Paper swatches (g02b) | 34 x 34, hit area 44 x 44 | the real `.swatch::before { inset: -5px }` |
| Switch row «اللمعة على ده» | 336 x 44, box 20 x 20 | whole row is the target; label 14 px / 700 |
| Print / Gloss pill halves | 54.7 x 44 and 52 x 44 | the real pill |
| Check chip | 115 x 44 | the real chip |
| Coverage meter | 344 x 56 | not a control; bar 320 x 10, tag 41 x 22 |
| Sparkle / no-ink mark | 16 x 16 | not a control (ds C), hidden below 28 px element width |
| Toast «تراجع» | text button, 32 px high | real `.toast-action { min-height: 32px }`: under 44, needs the fix in the build |

Contrast: tags and meter tags use the ds pairs (`#0f5c2e` on `#dcf3e4`, `#6b4a00` on `#fff1c2`, `#9b1c12` on `#fde4e1`), all above 4.5:1. The disabled switch label at 50% opacity is about 3.4:1 (disabled controls are exempt; the line under it is `--ink-2`, 7.96:1).

## Anything not satisfactory
- The tint on the gloss layer covers the faded print; small text under it (the phone line) is hard to read at 35% plus hatching. That is the intent of the ghost, but QA should look at it.
- Picture 4 is busy: panel, tint, outlines, marks, edge band. It is correct to the spec, but I would not show it to Management without picture 4b.
- English meter says "of the front" (lowercase) where the spec writes `{side}`; the tab says "Front". The build should pass the lowercase name.
- Phone numbers in Arabic sentences are wrapped in a left-to-right isolate so the digits do not reverse; the build must do the same for names.

## Fix of 5 Dec, 04:15 Cairo: one price story

- The card is now designed on both sides in every picture: the back has the round "MH" logo centred with the name under it (added through the real editor, `mock/a-lib.js`).
- Base read from the real page (100 cards, matte white, both sides designed, no lamination): **EGP 200** (Arabic page: ٢٠٠ ج.م.). Same number as the other designer's.
- g01 (gloss off): 200 (the real total). Every other picture of mine (g02, g02b, g03, g04, g04b, g05, g05b, g06a, g06b, both languages): 200 + 160 = **360**; matte lamination is included, so nothing is added for it. Chips keep +120 / +160.
- The line under the total ("Matte white, 100 cards") and the product pill at the top are the real ones and agree with the state.
- g03x (a crop) shows no price. Files redrawn under the same names; g07 to g12 untouched.

## Redraw round of 5 Dec after QA

Pictures redrawn on the real editor (local copy, port 4491), same file names, `img/*.webp`, all under 130 KB. Scripts: `mock/a-parts.js` (marks, meter maths), `mock/a-text.js` (new wording), `mock/a-pictures.js`, `mock/a-run.js`, `mock/gloss-A.css`. g07 to g12 untouched. Nothing in `src/` or `public/`.

New frames: `g00-today-{ar,en}-360` (the real product sheet, nothing added, same card and same scroll position as g01, total 200); `g02c-1-print-{ar,en}-360` (gloss on, Print layer, pill with `gloss.printNote` under it, chip "Nothing to check yet"); `g02c-2-gloss-empty-{ar,en}-360` (Gloss layer empty: ghost 50%, «حافة» / "Edge" label, meter 0% via `gloss.meter.none`, `gloss.empty` + `gloss.follows`, chip "Nothing to check yet").

Prices on every picture: Front +180, both sides +230, base 200 read from the real `#price`; g00 and g01 total 200, all others 430. The chosen matte lamination chip carries no price.

### How the meter is made now
The percentage is no longer typed. `GL.coverage()` rasterises the drawn gloss shapes (union, 2 px per canvas unit) over the 360 x 220 trim and `GL.finishMeter()` writes the number, the state (ok up to 30, warn above 30 to 50, stop above 50), the tag and the bar from that count. Measured numbers (AR / EN): g02c-2 0%; g03 21 / 19 (Good); g04 and g04b 58 / 58 (Too much gloss); g05 and g05b 37 / 36 (A lot of gloss); g06a 21 / 19; g06b 21 / 19. Same drawn shapes give the same number in every picture that shows them (g03 = g06a = g06b).

### QA verdict (designer A rows)
| # | Result |
|---|---|
| 1 g02c | Done, both languages, two frames. |
| 7 g05 / g05b | Done. Meter 37 / 36, counted from the shapes. The gloss-only shape is now on the right, between the subtitle and the phone number, 218 units wide, clear of the photo. |
| 8 g03 EN | Done. EN name font shrinks until it ends at x 394; gap from the name tint to the gloss-only border is 3.5 mm (rule: 2). The border was also moved out 2 units so the logo disc keeps 2.2 mm from it. |
| 9 English quotes | Done: “Graphic designer”, “0100 000 0000”, “Menna Hassan” on g04b, g05. |
| 15 g06a / g06b | Done. The gloss-only border of g03 is back, meter 21 / 19, same as g03. |
| 16 g04b | Done. Same canvas as g04 behind the sheet: tint, big gloss shape, red outlines, ghost 50%. |
| 17 g04 | Done. Big shape is 53 x 47 mm: added the ⚠ `gloss.check.big` item (list on g04b), chip and count are 4. The toast still says 3 (the three stops). g10 is B's. |
| 19 zone label | Done on g03, g02c-2, g05, g05b, g06a, g06b: «حافة» / "Edge". Not on g04 (busy with the red outline) and g03x. |
| 22 g02b | Done. Swatch ring 2 px dashed `--ink-3` (5.3:1 on white), no wash, no stroke. `gloss.whyPaper` under the swatches. Arabic uses the spec's own string «الأبيض اللامع والكرافت»; the page itself writes «أبيض لامع» and «كرافت» (the UX designer may want to align). |
| 24 g02 AR | Done: «خلّينا السلوفان مط عشان اللمعة.» |
| 25 pt forms | Done: «٨ نقط», «١٠ نقط», «١١ نقطة», «١٢ نقطة»; English "8 pt". |
| 27 side words | Done: «الوش الأمامي» / "front" in the meter, toast, check lines and the note; «الأمام» / "Front" only on tabs, chips and as the dialog prefix. |
| 28 g03x | Done. Hatch and trim line `rgba(255,255,255,.8)`. |
| 29 g05 dialog | Done. Each line starts with the side name («الأمام: …» / "Front: …"). |
| 32 g02 toast | Done. One width in both languages (full width, 8 px each side), «تراجع» / Undo 44 px high. |
| 33 g05b AR | Done. Name and subtitle tints have a visible 1 mm gap. The ink is measured per element (neighbours hidden), which also fixed the overlapping boxes. |
| 34 to 36 | Not mine (build file). |

### Design-system consistency (designer A rows)
| # | Result |
|---|---|
| 5 | Done. g02 now keeps the REAL lamination row (same flow as g01: two chips on the first row, one on the second); the three chips change in place: chosen matte without price, the other two greyed with the tag under the label inside the chip. The three-column name-over-price look stays for the gloss row only (phone only, say it in the build file). |
| 8 | Done. Halo is a 3.5 px white stroke under the 1.5 px violet line = 1 px outside. |
| 10 | Done. No ⓘ; plain 13 px / 400 line, `role="status"`. |
| 15 | Both readings allowed; A now shows the label on the pictures listed above. The sheet text should say the label fades after a moment on the real page. |
| Ghost | 50% opacity on every picture of the Gloss layer. |
| Other values | Tags nowrap / 12 px / 1.5; meter gap 8 px; toast 8 px sides and 44 px action; chips 44 px; swatch hit area 44 x 44; no-ink mark with one slash. |

### Things to know
- The sample card is the same on every picture, with one small change: the photo is 66 units wide at top 344 (was 70 at 350) so the gloss-only border keeps 2.7 mm from it and never touches it. B should use the same numbers on g07, g11, g12 (a few pixels).
- g02: the sheet is scrolled 34 px so the three gloss chips, the days line and the lamination row show; the label «لمعة بارزة 3D» is scrolled off and the why-line under lamination sits at the bottom edge (it shows in full in English, partly in Arabic). The sheet is only 36% of the screen high.
- Selection handles and the green "150 DPI" badge on g06 are the real editor.
- The old numbers in the earlier sections of this file (+120, +160, 360, ghost 35%) are superseded by this round.

- g02 redrawn again (chief of staff): the sheet now starts at the row title «لمعة بارزة 3D» / "3D raised gloss" and ends right under the lamination chips (sheet height fitted to the content, no half line); the lamination why-line is left to g02b. This replaces the "scrolled 34 px" note above.

## Last fixes of 5 Dec
- 42 (g02c-2): at 0% the meter has no tag, only the text and the empty bar.
- 43 (g05, g05b): the gloss-only rectangle now sits at least 2.5 mm below the subtitle tint and above the phone tint (computed from the measured ink); width solved from the real count. Meter now 35% AR / 40% EN, matching what is drawn.
- 47 (g06a, g06b): the editor's small green DPI badge is not drawn on these pictures (only the selected object's type name is changed for the screenshot), so it no longer reads as a blob under the border. The real editor still draws it; the build needs the badge kept clear of gloss borders or nothing to do if it is accepted.
- 48 (g03, g06a, g06b): the «حافة» / "Edge" label is shown only where nothing is selected (g02c-2, g05, g05b).
- Paper why-line (spec change): business cards now «أبيض لامع وكرافت مش مع اللمعة: …» (g02b AR); English unchanged.
