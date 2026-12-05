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
