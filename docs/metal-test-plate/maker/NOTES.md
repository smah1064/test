# How the test plate was made (30 Nov 2026)

Scratch tools, kept for a later version of the plate. They ran from a scratch folder next to a copy of the
first test sheet (`src/metal-pack.js` `testCutZip()` → `test-cut.svg`), so paths in them point there.

- `render.html` (served by `serve.js` next to `public/`): draws a lettering window as the site does (laserTone outline,
  links from `public/js/metal-rules.js`), with every link drawn from pixel centre to pixel centre and reaching 1 mm
  into what it joins, repeated until the window is one piece at full detail.
- `build.js`: the plate (rows 1–6 from the first sheet, 7–15 new), cut files through `src/laser.js` `metalCut`,
  `dxfOfLoops` and `svgOfLayers`; checks every lettering window is one piece.
- `docs.js`: the guide (Arabic, English), the 1:1 drawing and the preview, rendered in Chromium.

What to do with the workshop's results: `docs/metal-calligraphy-plan.md` (the three levels).
