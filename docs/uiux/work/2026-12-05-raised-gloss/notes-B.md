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
