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

## Redraw of 5 Dec (after ds-consistency-2 part 1, ux-spec-2 "Changes after the first drawing" and rulings 19 to 24)
All b*/c* files redrawn under the same names (both languages); no g* file touched. New files: `b04b-1-summary`, `-2-front`, `-3-back`, `-4-decision` (`-ar-360.webp`, `-en-360.webp`); the full `b04b-proof-black` frame is kept (360 x 3100).
| # | What changed | Measured |
|---|---|---|
| 1 | b04b: the three views sit in `.proof-art-box.is-dark` (`#1f2329`) boxes 128 px high, the card contained (`max-height: 100%`); "Gloss only" on white with the whole frame visible; the side's name once (the caption's name is hidden, the one above the group stays). | no sideways scroll (scrollWidth 360) |
| 3 | Print-area label drawn in `--ink-2` (`#4a5160`) in every black picture (I patch the canvas text colour in the page only; the build must do it for any paper). | 7.96:1 on the stage |
| 4 | EN card text starts at 222 (was 206) so the name's tint keeps its distance from the logo's tint. | gap name tint to logo tint: EN 6.8 mm, AR 12.9 mm (rule 2 mm) |
| 5 / ruling 22 | b02a: `black.back` is the first sheet's inside note: `.gloss-inside-note` (top 60 px, 13 px / 400, `--ink-2`, no box), same rule as g09c. c01b keeps the white card of the meter (named here: "card on the stage": meter, banner). | |
| 6 | See 5: c01b stays the white card, as ruling 22 says. | |
| 7 | b04a: band core 70%, width 10% (two bands), rims 1 px .9 and .25; glossed shapes are the border and the logo disc only (name and phone stay plain). The proof (b04b) and b03 gloss name and logo as before. | |
| 8 | b00: way 2's zoomed edge is black to the rim (no strip). | |
| 9 | b03: one number, 26% in both languages (the border's thickness is solved so the drawn shapes count 25.9%): AR border 4.75 units, EN 6.3 units (about 0.4 mm thicker in English). | 25.9% / 25.9% |
| 10 | b02b: the locked row is a real `li.locked` row: closed lock in the accent colour, same lock column as the other rows; grip and ✕ spaces empty. | |
| 11 | c02a/c02c buttons: `styles.css:2471-2475` gives `.pod-ask-btns .btn { flex: 1 1 140px }` in a 288 px box (dialog 328 minus padding 40): two buttons need 290 px, so they wrap and stack at 360. Kept as drawn (the real part's behaviour; g05 shows them side by side only because its labels are shorter at the same flex basis in its width). | 288 px available, 2 x 140 + 10 gap = 290 |
| 12 | c01a: the tag is under the card's name, in the flow, never over the thumbnail. | |
| 13 | b04b four crops, each at most 360 x 780: summary 488, front 776, back 777, decision 599 (the group's dimensions caption is outside the front and back crops). | |
| ux-spec-2 §1 | c02c: title «نشيل لمعة الوش الخلفي؟» / "Remove the back's gloss?", body `gloss.front.body.two` (AR) / `.other` (EN) with the front sentence and «السعر هيبقى ٣٨٠ ج.م.» / "The price becomes EGP 380." (200 + 180), first button «شيل لمعة الوش الخلفي» / "Remove the back's gloss", second «سيبها» / "Keep it". Behind it the page still shows 430 (the change is not made yet). | |
Not fixed: none. 14 (b03 busy) left as accepted; 15 to 22 are build-file or sheet notes.

## After the QA verdict (5 Dec)
- Finding 3: c02c AR body now ends «السعر هيبقى ٣٨٠ ج.م.» (one full stop; the template no longer adds its own). English unchanged.
- Finding 4: English `black.help.print` is "Black printed on white card. Any design works. The cut edges may show a thin white line." Redrawn: b00-en, b01a-en. The old line is not in any other picture or script (searched `mock/c-*.js`).
- Finding 5: b04a ar/en: the name is in the shine mask again (glossed like b03 and b04b); one band crosses it (AR centre .74, EN .56, width 10%, core 70%). Over white ink it hardly shows, as the finding expects; the border and logo disc still carry the glints.
- Finding 7: b04b spec rows: «الورق: أسود مطفي» / "Paper: Matte black" (the item's own name), lamination row «السلوفان» / "Lamination". Full frame and the four crops redrawn.

## Ruling 30 (Management: no help line under the paper choices)
b01a ar/en redrawn: only the name line with the price and the four swatches; the sheet closes up under the swatches. `black.help.print` is shown nowhere else in a customer's screen (only b00, which is an explaining picture).
