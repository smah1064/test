# The photo's DPI badge kept off the size label (#361)

Fixed by the «editor» chat, 6 Dec 2026. A fault in the editor, not a new feature, so no picture was needed. The UI/UX
account reported it with Management's OK (6 Dec 2026, his words: "Yes and do recommended for all").

## The fault

On a phone, a selected photo at the top of the print area had its green DPI pill drawn on the size label
«منطقة الطباعة، ٢١ × ٢٩٫٧ سم», so neither could be read. The report measured 18 cases:

- **Products and screens:** letterhead, mug and T-shirt, Arabic, 360 × 780 and 360 × 640.
- **Where it happened:** with the photo on the right, and often in the centre.
- **Proof:** `uiux/design-work`, `docs/uiux/work/2026-12-06-editor-dpi-badge/`.

## What it does now

The two are drawn in the editor's `after:render` handler in `public/js/editor.js`.

- **The label** comes from `areaLabel()`, a function of its own now: the same words, place and font as before. It also
  gives the box the label takes.
- **The badge** keeps its old place, 22 px above the photo's top-left corner, unless that would meet the label. Then it
  goes to the first of these that is clear:
  1. inside the photo, under its top edge, past the corner handle (when the photo is big enough to hold it);
  2. under the selection box, past the corner handle;
  3. if neither is clear, inside the photo (or its old place when the photo is too small).

The gloss mark (#306, switched off) already moves to the photo's bottom-left corner while the photo is selected, so the
badge inside the top edge does not meet it.

For the tests, `st.dpiBadgeBox` and `st.areaLabelBox` hold the two boxes as last drawn (canvas units), and
`window.__editor.area` is the print area.

## Not part of this fix

- **The «حافة» tag** that can cover the same label comes from the raised-gloss code (switched off in the shop). It is
  named in the finishes' build file on #340.
- **The selection's own handles** can cross the label while a piece at the top of the area is selected. They are
  Fabric's handles and go when nothing is selected; nothing was changed there.

## Tests

`test/e2e/editor-dpi-badge-361.e2e.js` (8 tests):

- the report's 18 cases (letterhead, mug, T-shirt; Arabic at 360 × 780 and 360 × 640; right, centre and left): the
  badge never meets the label, stays on the canvas, and clears the corner handle when it moves inside;
- the report's worst case: it is reproduced at the old place, and the badge moves;
- a photo too small to hold the badge: it goes under the selection box;
- a photo lower down: the badge stays exactly where it always was;
- English at 1366 (the label on the left).

All 8 fail with the badge put back in its old place.
