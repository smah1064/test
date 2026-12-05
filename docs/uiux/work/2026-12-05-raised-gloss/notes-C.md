# Notes C: second sheet, pictures b00 to b04, c01, c02 (3D raised gloss, #306), phone 360 px

Designer C, 5 Dec 2026. Real editor (`/editor.html?product=bizcards`, local copy on port 4493, `public/css/*.css`, real fonts); only new parts injected with Playwright. Nothing under `src/` or `public/` touched. 360 x 780, deviceScaleFactor 2, light. All `.webp` in `img/`, 19 KB to 204 KB (limit 350). No existing file overwritten.

Scripts: `mock/c-lib.js` (open, build the sample card on the black paper), `mock/c-parts.js` (marks on black: copy of a-parts.js with `#b07cf0`), `mock/c-text.js`, `mock/c-pictures.js` (b01 to b03, c01, c02), `mock/c-b04.js` (3D preview and proof), `mock/c-b-inpage.js` (copy of b-inpage.js: black shine), `mock/c-b00.js`, `mock/c-run.js` (renders all; `NODE_PATH=/opt/node-tools/node_modules node c-run.js`), `mock/gloss-C.css`, `mock/logo-light.png` (the MH logo inverted: light disc, dark letters, so it exists on black).

## Files (each in `-ar-` and `-en-`, `-360.webp`)
`b00-two-ways` (360 x 337 / 358, not a screen) · `b01a-black-chip`, `b01b-black-toast` · `b02a-print-black-back`, `b02b-print-black-layers`, `b02c-ink-warning` · `b03-gloss-on-black` · `b04a-preview-black`, `b04b-proof-black` (a tall page, 360 x 3330) · `c01a-library-tag`, `c01b-ready-banner` · `c02a-turn-off-confirm`, `c02b-turn-off-toast`, `c02c-both-to-front`.
Naming: the row's frames are a, b, c (so `b01-black-chip` is `b01a` and `b01b`). `b02` has three frames: the spec's frame A needs the tabs (sheet closed) AND the layers list (sheet open); at 360 the two cannot be on screen together (the phone hides the tabs while the sheet is open), so A is split: `b02a` (tabs and `black.back`) and `b02b` (print layer and layers list).

## Sample card and prices (sums written from what is on each picture)
Base 200 for 100 cards (read from the real page). Black +40 (in the name line «الورق: أسود مطفي +٤٠ ج.م.»). Gloss: front +180, both sides +230, matte lamination included. Matte lamination alone +60 (real page).
| Picture | What is chosen | Total shown |
|---|---|---|
| b01a, b01b, b02a, b02b, b02c | black, gloss off, both sides designed | 200 + 40 = **240** |
| b03, b04a, b04b | black, gloss both sides | 200 + 40 + 230 = **470** (b04b has no price on the page) |
| c01a, c01b | white matte, gloss off, ready design just opened (banner says 230 extra) | **200** |
| c02a, c02c | white matte, gloss both sides (dialog open) | 200 + 230 = **430** |
| c02b | after "turn gloss off": gloss off, matte lamination stays | 200 + 60 = **260** (the toast says paper and lamination stay, so the 60 stays; this is the one total that differs from the first sheet's 200) |
Chips on c02: Front +180, Both +230 (same as first sheet). No line about extra days anywhere: under the gloss option when on it reads «بينتج مخصوص ليك.» / "Produced for you." (c02a, c02c). No "sample" label inside any screen.

## Per picture: what is real, what I added, forced choices
- **Black card (all b pictures):** real editor, the black swatch added to the product's colour list in the page (`#1a1a1a`, name «أسود مطفي» / "Matte black") and chosen by a real click: the real canvas, product pill, price line label, ink swap all follow. Text colours set by me: name `#f4f5f7`, title and phone `#d4d8e0`, back name `#f4f5f7`; logo is the inverted file (ink on black is believable: nothing dark).
- **b00:** drawn plainly (own HTML with the site's `styles.css` type and colours; two `.col` cards, two SVG cards with a zoomed cut edge). The lines are `black.help.print` and `black.help.solid` exactly; I added no titles or numbers. Way 1: white strip at the edge, orange colour at full strength; way 2: black to the edge, the same colour very faint. Not a screen, no price.
- **b01a:** product sheet scrolled to the paper row; four swatches (white, glossy white, kraft, black chosen with the real 2 px ring); name line with price span (opacity .7, as a chip's price); `black.help.print` as `.gl-why` (13 px, `--ink-2`). **b01b:** toast `black.bgOn` + «تراجع» (44 px, sheet-1 rule), sheet closed so the black canvas shows.
- **b02a:** Back tab with an empty back (I removed the back's objects for this frame only); the real empty-canvas hint; `black.back` in the note slot under the tabs. **b02b:** layers list scrolled to the end; the locked row is the real `li` markup with a closed lock, no ✕ (space kept) and no grip; text «خلفية سودا» / "Black background". Layer names «صورة», «اللوجو» typed by me (the real list shows the file name). **b02c:** real check sheet; one warn item `black.check.ink` with the name in quotes; red dashed outline on the dark word (`#2a2f3a`), chip «١ للمراجعة» as the real count. The check as coded does not run on cards (ds-check-2 §2 build note).
- **b03:** marks of ds-check-2 §1 at the canvas's real scale: lilac `#b07cf0` outline 1.5 px, fill `.35`, 45 deg hatch 5.5 px, white halo 1 px outside, sparkle disc unchanged, no-gloss hatch white .8 at -45 deg with no outline, «حافة» / "Edge" pill (at x 150 so it does not meet the selection's rotate handle), ghost 50%, selected name with its «اللمعة على ده» row, meter. **Meter counted from the drawn shapes: 26% (AR), 27% (EN), "Good"** (the white-ink boxes are a little bigger than the first sheet's dark-ink boxes, so it is not 21).
- **b04a:** the real preview window, real 3D card (it renders the black as charcoal under the lights, about `#303030`), shine drawn over it at the card's measured corners: pale rim top-left white .9, bottom-right white .25 (replaces the shadow), one band core .55, border/name/logo masks. `black.pv.note` takes its own row in the foot (the long line squeezed to 5 lines beside the spin box; layout is my suggestion). The real hint «لفّ الكارت…» is replaced by the black note. **Weak on purpose:** white ink under a white band cannot show more white; the gloss reads on the gloss-only border and the logo. **b04b:** the real `proof.html` with mocked data; three views per side in `.proof-art-box.is-dark` (artwork and gloss-over-artwork), "Gloss only" is `#6b2fb3` on white; the printed black background is drawn in the artwork export (way 1's locked layer); `black.edge` as `.muted.small` above the ticks; two ticks; spec rows «لمعة بارزة 3D: الوجهين» and «السلوفان: مط (داخل في السعر)». Sides stacked. No third tick, no days.
- **c01a:** the real Templates panel, tag `.gl-ltag` «لمعة بارزة» / "Raised gloss" on two cards (absolute, top inline-start). **c01b:** `.notice`-like banner under the tabs (own class `.gl-ready`: white, `--line` border, radius 12), price 14 px / 700 («٢٣٠ ج.م.» = both-sides price), two stacked 44 px buttons, primary «شغّلها». The stage is pushed down by 215 px so the banner covers nothing of the card (the build must push the stage too). Banner text has no days (`gloss.ready.banner` of spec 2).
- **c02a/c02c:** real `POD.ask` dialog (`dialog.pod-ask`, buttons 44 px, one primary). **c02c wording is mine:** the spec says only "the same confirm, naming the Back"; I wrote «اللمعة اللي على الوش الخلفي (حاجتين) هتتشال من طلبك…» / "The gloss on the back (2 parts) leaves your order but is kept…" (UX designer to confirm). c02a uses `gloss.off.body.few` with 3. **c02b:** toast `gloss.off.done` + «تراجع».

## Measured sizes (CSS px)
Swatch hit area 44 x 44 (real `::before`, chosen ring real); toast «تراجع» 44 high; banner buttons 328 x 44; dialog buttons 44 high; nothing scrolls sideways (proof page scrollWidth 360); text 12 px or more except the real `.proof-cap`.

## Findings for the chief of staff / build
1. **Print-area label is unreadable on black:** the editor draws it in `#f1f2f4` on dark paper (`editor.js:1129`) but it sits on the light stage above the card, so it nearly vanishes (visible as a pale smudge above every black card). Needs a dark colour whenever it is outside the card. I did not hide it (it is the real editor).
2. **Proof "Artwork" for black needs the printed ground:** the art export has no black unless the locked layer exists (I drew it so).
3. **Raised gloss over white ink on black shows little** (b04a); the shine reads on dark areas (borders, shapes). A real limit of the idea, not of the drawing.
4. Layer names in the list are file names for uploads (`photo`, `logo-light`); I renamed them for the picture only.
5. `c02b` shows 260, not 200: lamination stays matte (+60).

## Not satisfied with
- b04a: the shine is faint (by spec value .55 and white-on-black), and the proof is one very tall frame (b04b); the owner may want a cropped version.
- b03: the white edge hatch, white halo and lilac hatch together are busy at 360 (contrast is right, calm is not).
- b02a shows an empty back, not the designed one (the sample card has both sides; the note belongs to an empty back).
- No dark word frame on the back, no way-2 frames (not requested).
