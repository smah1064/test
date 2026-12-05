# Notes B: pictures 7 to 12 (designer B)

All CSS of the new parts: `mock/gloss-B.css`. Scripts: `mock/b-*.js` (`b-lib`, `b-inpage`, `b-p07-08`, `b-p09-10`, `b-p09c`, `b-p11`, `b-p12`). Images: `img/g07..g12` (webp, all under 350 KB). Light mode only.

## Common method
Real editor (`/editor.html?product=...`) and real proof page, with sample content added through the editor's own canvas. New parts are overlays and injected markup from `gloss-B.css`. The canvas marks are placed from the canvas zoom, so they sit on the elements at the real scale. Violet hatch 45 deg, 1.5 px lines, 5.5 px period; "no gloss" zones hatched grey -45 deg. The fold band is 6 mm at the real scale, labelled, with a red title outline when the title is on it; the edge margin is a different band.

## Per picture
- **7 (bizcards, Gloss layer, AR, 1366):** real dock, pill, canvas, chips. Added: option row, switch under it, meter (A lot / Good), check list, gloss tint and marks, zone labels. Two readings for the dock height (the scroll area is about 470 px): the switch and meter sit under the option row, and a bottom slice shows the list. Not drawn: nothing.
- **8 (Back tab, EN, 1366):** greyed chips (dashed border, reason line with the info mark) as in 7, Back tab active.
- **9 (foldedcards cover, AR, 360):** fold band on the right edge in Arabic, title on the band in red, check sheet (g09b), Inside tab with its one-line reason (g09c). Three frames because one phone screen cannot hold them.
- **10 (foldedcards, EN, 1366):** Cover choice, greyed Pearl shimmer and Kraft, switch as chips, fold band on the left, meter at warning; g10b shows the papers slice. The heart/title overlap tweak was not applied; the heart is kept clear of the gloss disc as drawn.
- **11 (preview, AR/EN, 360):** 11a «لمعة» tab with the three views, guide line; 11b the real 3D canvas with a raised shine overlay. The shine is an overlay (homography on the detected card quad), not a renderer result: it shows the intent only on glossed parts.
- **12 (proof, EN/AR, 1366):** real proof page, order data mocked. Choice: with a gloss group the two sides stack in one column so each of the three views is about 235 px wide (side by side at 122 px they did not read). The existing two pictures stay; the «بروفة اللمعة» group adds Artwork, Gloss only, Gloss over the artwork, each with a caption, then the guide line. Two ticks in one `.approve-box`. The real approve button says «موافق، اطبعوه» in Arabic and "Approve for printing" in English (existing wording; the spec's English for this button is not defined).

## Measured sizes (CSS) of the new controls
Phone: chips and pill halves, preview tabs, view tabs, `.pv-sides` min-height 44 px. Swatches and chips 44 x 44 or taller. Gloss marks are 16 px circles (decoration on canvas, not tap targets). Tick boxes are the existing 20 px inputs inside a full-row label.

## Not satisfied
- 11b sheen is a mock overlay.
- Pic 10 title/heart/disc spacing is acceptable but tight.
- Sizes above come from the CSS rules, not from a final per-element measurement run.

## Redraws of 5 Dec, 04:15 Cairo
- **g10 (ar/en):** the big disc is gone. Three separate things: the title (glossed, print faded to 80% so it reads through the tint), the small heart (glossed), and one gloss-only band across the lower third (172 x 80 units, no overlap with either). The meter number is computed from what is drawn (title tint + 72% of the heart box + band = 31% of the cover, warning). The frame was dropped from this picture because a 5 mm frame crosses the fold band. Fold band 6 mm against the product's own edge margin (0.15 in = 3.8 mm, kept real, not faked to 3 mm), with its «طيّة» / "Fold" label and a solid inner line. ds-check part D gives no separate hatch for the fold, so it uses the same grey hatch as the edge band.
- **g11b (ar/en):** the glossed parts keep their own colour (dark logo, name ink). Only a soft diagonal white streak (max 42%) and a 4% film run over the glossed shapes; the silver emboss filters are removed. g11a is unchanged in drawing.
- **g12 (ar/en):** "Gloss only" is now solid violet #6b2fb3 shapes (filled logo disc, filled letters, border as a filled line) on white. "Gloss over the artwork" keeps the editor's tint (45 deg violet hatch over 16% tint, violet outline, white halo).
- **Prices (one story):** base read from the real editor, bizcards, 100 cards, Matte white, both sides designed, no lamination: EGP 200 (150 front only, +50 for the back). Gloss on both sides: 200 + 160 = EGP 360 (matte lamination included, nothing added; no "add second side" line). g07/g08 now show 360 and have both sides designed. Folded cards, 25 cards + envelopes, Matte white, no gloss: EGP 480; with Cover gloss +90 = EGP 570 (g09, g09c, g10 unchanged).

## Redraw round of 5 Dec after QA
Files redrawn (same names): g07, g08, g09, g09b, g09c, g10, g10b, g11a, g11b, g12 (ar and en); new extra g07b (check legend and list slice). Nothing of g01 to g06 or g02c touched.
Fold band measured (CSS px, true scale 6 mm; the card is 105 mm wide): **g09 (360): fold band 11.9 px (about 24 image px) against the edge margin 7.6 px (3.8 mm); g10 (1366): 16.9 px against 10.7 px.** The ds-check estimate of 22 / 42 px assumed an 89 mm card; the cover is 105 mm, so true scale gives these numbers.

QA findings (designer B):
- 2 g11b: done (ds-check addendum 3: colours kept 100%, rim top-left and soft shadow bottom-right on name, logo and border, white band 30 deg, 8% width, soft edges, clipped to the glossed shapes, no violet). Forced choice: the sample card has the logo top-left and the name right, so one band at 58% cannot cross both; a second identical band at 20% crosses the logo. The border is only visible by rim and shadow (white on the off-white card).
- 3 g09/g09b fold band: done, 6 mm true scale; no gloss-only frame in these pictures; the title in the band is the stop (red dashed outline, chip 1).
- 4 g09b wording: done («سيب ٦ مم جنب الطيّة»).
- 5 g08 lamination chip: done (no price; why-line and "included" line under the group).
- 6 g10 AR: done, both languages 36%.
- 10 one sample card: done (A's front: logo top-left, photo bottom-left, name, job, phone; back: logo centred, name under). EN name 22 so it keeps clear of the border.
- 11 proof summary: done (3D raised gloss: Both sides; Lamination: Matte (included)).
- 14 g09c chip: done ("This side is fine · check: Cover").
- 17 g10 big area: done, extra warn line `gloss.check.big` (86 x 42 mm), chip counts 2.
- 18 fold band look: done (flat #e3e6ec at 85%, dash-dot fold line, label stays, legend line "Fold: no gloss").
- 20, 27 side names: done (lowercase front/back/cover in sentences; «الوش الأمامي» etc).
- 21 order: done (meter, list, legend, on g09b and the dock).
- 22 greyed papers: ring 2 px dashed --ink-3 (5.3:1), why-line names the papers (`gloss.whyPaper`).
- 23 outline: hugs the glyphs (1.5 px violet plus 1 px white halo outside), mask now drawn with the same call as the artwork so it sits exactly.
- 26 sideWhy: done. 30 g07: option row, switch and meter now in the shot; list and legend in g07b. 31 g12: side name above each group.
DS findings (designer B): 1 done; 2 ghost 50% everywhere; 3 fold lines removed (no black, no inner line); 4 layer tags on a second line, names keep 10 characters; 6 meter tag nowrap, no wrap; 7 ring token; 9 no-ink mark is one ring with one slash; 10 no ⓘ; 11 greyed chips hug content, tag under the label (the chip still fills the row when it wraps: left as A does); 12, 13, 14 CSS values taken from A; 16 solid "Gloss only" recorded in ds-check addendum 4; 17 quantity row cut is the real editor.
Prices: base 200, Front +180, both sides +230, total 430 (g07, g08); folded 480 + 90 = 570.
Not done: QA 28/34/35/36 (not mine). The 3D shine remains a drawing, not renderer output.

## Last fixes of 5 Dec
- 37 g11b: bands now follow the parts: one over the name (centre 47% EN, 62% AR, 14% of the card's width, crossing most letters), one over the logo (centre 13%, 10% wide), both 70% white, ink kept at 100%, rim and shadow kept. No violet.
- 38 photo: designer A's card exactly (66 wide, top 344): 2.7 mm clear of the gloss border on g07, g07b, g11a, g11b, g12.
- 39 g10 AR, g10b AR: AR title 25 and moved so its tint ends about 7 units before the fold band; chip stays 2; this is the warning picture, not a stop.
- 40 g09c: the check chip sits on its own row under the tabs (EN and AR), the note below it; the card is lowered so the note keeps clear of the print-area label.
- 41 g08: back logo moved down (top 256) and the name (top 350): both keep at least 2 mm from the gloss border.
- 44 g10: «السلوفان المط داخل في السعر.» / "Matte lamination is included in the price." back under the days line.
- 45 g10b: panel scrolled so both "Opens" chips show, the chosen one included.
- 46 g07 AR: ٢١٪ like g03.
- 54 g08: no price on the greyed "Glossy lamination" chip.
- Spec change: the paper why-line uses the page's own names («أبيض لامع وكرافت», «لؤلؤي لامع وكرافت»), on g08 and g10b.
- Looked at every redrawn picture in both languages (g07, g07b, g08, g09, g09b, g09c, g10, g10b, g11a, g11b, g12). Open point: the white band is faint on the off-white border in g11b; the border reads by its rim and shadow.
