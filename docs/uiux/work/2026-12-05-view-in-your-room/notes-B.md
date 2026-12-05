# Designer B notes: the rooms (N3) and the QR panel, «شوفه في مكانك» (#323)

UI designer B, 5 Dec 2026. Frames in `img/`, scripts in `mock/` (prefix `b-`). Nothing in `src/` or `public/` was touched.

## Frames made

| File | What | Product, size, room |
|---|---|---|
| `v14-ar-360.png`, `v14-en-360.png` | No-AR phone, «في أوضة» | poster 30 × 40, black frame, «الصالة» |
| `v14b-ar-360.png` | Largest portrait canvas against the sofa | canvas 60 × 90, «الصالة» |
| `v14c-ar-360.png` | Landscape canvas against the sofa | canvaswide 90 × 60, «الصالة» |
| `v15-en-360.png`, `v15-ar-360.png` | Bedroom | calligraphypanel 60 × 120, walnut, «أوضة النوم» |
| `v16-ar-360.png`, `v16-en-360.png` | Prayer corner, plan from above | prayermat 65 × 115 |
| `v17-ar-360.png`, `v17-en-360.png` | Desk | mug 440 ml (capacity only, no cm) |
| `v18-ar-360.png` | No WebGL: shot in a browser started with WebGL turned off (`--disable-3d-apis --disable-webgl`); the room still draws | canvas 40 × 60, «الصالة» |
| `v21-ar-1366.png`, `v21-en-1366.png` | `/design` window: room + QR panel | poster 45 × 60 |
| `v26-en-1366.png`, `v26-ar-1366.png` | `/product` computer: window (tabs «ثلاثي الأبعاد» and «في أوضة» only), room + QR, «اطلبه بالمقاس ده» | canvas 30 × 45 (the product page's first size) |

Every phone frame also has a `…-whole.png` (same layout, a taller viewport), because on phones the window scrolls under the drawing (see "Layout decision" below). The `…-360.png` file is what the phone shows first.

## How they were made

- My own local copy: `PREVIEW_LOCK=off PORT=4488` on a fresh copy of `data/` in my scratch space. The copied data had the private preview on, so I set `preview.on = false` in that copy only. The server is stopped.
- `mock/b-frames.js` opens the real `/design?id=…` page, opens the real window, and adds «في أوضة» and its contents. For `/product` it opens the real `/product?id=canvas&color=wrap` page and copies the window's markup from `public/design.html`, as the build will.
- Designer A's shared parts are used as they are (`win-shared.js` / `.css`): the room tab, the choices row, the colour note, the footer and the `.ar-pill` label pill. My own parts are in `b-room.js`, `b-room.css`, `b-win.js`, `b-win.css`, `b-qr.js` and `b-qr.css`.
- The browser contexts use `bypassCSP: true`, because the mock adds its script inline and puts the pictures in as `data:` URLs. The build ships `b-room` as a file and uses real image URLs, so nothing in the CSP changes.
- Console errors: none in any frame (checked with `pageerror` plus console `error`).

## The room component (`mock/b-room.js`)

`bRoom({ product, sizeId, room, lang, width, height, colour, flat, lines })` returns one SVG string. `caption()` returns `ar.roomCaption`, letter for letter.

- **One scale.** Every shape is computed from centimetres and multiplied by k (px per cm). k comes from the height, so heights are never cropped and the sides are cropped at narrow widths:
  - wall rooms: k = H / 316 (12 cm of ceiling slab, the 270 cm wall, 34 cm of floor band);
  - prayer corner: k = H / 204;
  - desk: k = min(H / 46, W / 52).
- The SVG carries `data-k`, and each known-size thing carries `data-cm`.
- **Tokens only** (ds-check 9):
  - wall `--bg`, floor `--line`;
  - furniture `--tone-neutral-bg` with a 2 px `--ink-3` outline; soft parts (cushions, mattress, pillows, lamp shade, switch plate) `--card` with the same outline; that layering is the only depth;
  - inner seams 1.5 px; round joins and caps throughout;
  - rulers, tile lines and size lines `--ink-2` (size lines 1.5 px over a 3 px white under-stroke, 6 px end ticks, as A's).
- No perspective, no shadows on furniture, no new colours.
- **The piece** is its own front picture with the `--shadow` values (as an SVG filter) and a 1 px `rgba(0,0,0,.2)` edge. Each front picture was captured from the site's own renderer (`POD_RENDER.designLayer`, cropped to the product's trim area) into `mock/b-flat/`, so it is flat and exactly the print area. A's `a-cut/` pictures are slightly turned 3D views, so I did not use them for true scale.
  - Poster: the picture is drawn at its size, inside a 2 cm frame band drawn in the frame colour. The band is for looks only: its width is not measured (ruling 8) and nothing labels it. The size lines measure the picture.
  - Panel: a walnut board (`#6b4a2e`, the product's colour) with the light-wood letters layer on it.
  - Mug: the wrap print (21.9 × 8.9 cm, from the renderer's units) is projected onto the 8.3 cm cylinder seen from the front.
- **Labels** are A's N2 `.ar-pill` in a `<foreignObject>`. Numbers are in the page's digits through `Intl` `ar-EG` (`٦٫٦`), and every dimension is inside `<bdi>`.
  - Ruler numbers are plain 12 px 700 `--ink-2` text on the wall (7.43:1) rather than pills: seven pills down the edge crowded the 360 view.
  - The labels of floor furniture sit on the floor band.
- **Right to left mirrors the drawing.** The ruler is on the inline-start side; the side table, bedside table, light switch and mug handle are on the inline-end side. The piece's height line is on the inline-end side and its width line is under it, matching A's 3D size lines. Exception: the mug's width line is above it, because the desk is below.
- **Placement** follows the spec: centred over the sofa or bed, bottom edge 25 cm above its top, centre never below 150 cm. The mat lies 8 cm from the wall with its short side to the wall; the slippers lie beside its foot.

## Scale check (output of `mock/b-scale-check.js` on the frames report)

Boxes were measured in the DOM of each frame. Sofa width ÷ 200 equals the piece's px ÷ its cm to within a hundredth of a pixel:

```
v14-ar-360  k=1.329  sofa 265.82 px / 200 cm = 1.329 px/cm | poster 39.87×53.16 px (= 30×40 cm × 1.329)
v14-en-360  k=1.329  sofa 265.82 px / 200 cm = 1.329 px/cm | poster 39.87×53.16 px
v14b-ar-360 k=1.329  sofa 265.82 px / 200 cm = 1.329 px/cm | canvas 79.75×119.62 px (= 60×90 cm)
v14c-ar-360 k=1.329  sofa 265.82 px / 200 cm = 1.329 px/cm | canvas 119.62×79.75 px (= 90×60 cm)
v15-*-360   k=1.329  bed 212.66 px / 160 cm = 1.329 px/cm | panel 79.75×159.49 px (= 60×120 cm)
v16-*-360   k=2.059  slippers 57.64 px / 28 cm = 2.059 px/cm | mat 133.82×236.76 px (= 65×115 cm)
v17-*-360   k=6.923  can 45.69×79.61 px / 6.6×11.5 cm = 6.923, 6.923 px/cm | mug body 9.30 cm wide (= 8.3 × 1.12, see below); the box includes the handle
v18-ar-360  k=1.329  sofa 265.82 px / 200 cm = 1.329 px/cm | canvas 53.16×79.75 px (= 40×60 cm)
v21-ar-1366 k=1.538  sofa 307.59 px / 200 cm = 1.538 px/cm | poster 69.21×92.28 px (= 45×60 cm)
v21-en-1366 k=1.582  sofa 316.46 px / 200 cm = 1.582 px/cm | poster 71.20×94.94 px
v26-en-1366 k=1.538  sofa 307.59 px / 200 cm = 1.538 px/cm | canvas 46.14×69.21 px (= 30×45 cm)
v26-ar-1366 k=1.503  sofa 300.64 px / 200 cm = 1.503 px/cm | canvas 45.09×67.64 px
```

The first run found the slippers 1.967 px/cm instead of 2.059: the heel curve stopped 1.25 cm short. I fixed it, and the run above is after the fix.

## Other checks

- **Sideways scroll at 360:** page `scrollWidth` 360 and window box 360 in every phone frame.
- **Touch targets on phones:** every button, tab, room chip, size chip, «حفظ الصورة» and ✕ is at least 44 px. The swatches are 40 px with a 44 px hit area, A's ds-check rule (`::before`, `inset: calc(50% - 22px)`).
- **Contrast** (`mock/b-contrast.js`, WCAG formula):

  | Text or line | Ratio |
  |---|---|
  | N2 pill text `--ink-2` on white .94, over wall, floor, furniture or cushion | 7.88 to 7.96 |
  | The same pill over the walnut board / black frame | 7.26 / 7.06 |
  | Own-piece pill `--accent` (the 440 ml pill, on the desk wall) | 5.00 |
  | Ruler numbers `--ink-2` on the wall | 7.43 |
  | `ar.noAr` `--ink-2` on white | 7.96 |
  | Caption + `ar.roomNote` `--ink-3` on white | 5.35 |
  | QR modules | 17.41 |
  | QR line | 5.35 |
  | Tile lines (non-text) | 6.37 |
  | Furniture outline on the wall (non-text) | 4.99 |
  | Furniture outline on the floor (non-text) | 4.28 |

  The accent pill would be 4.44 over the black frame, so it is never placed there. A white piece on the wall is 1.07:1 without the edge, which is why every piece has the 1 px edge.
- **QR decodes:** all four computer PNGs were decoded with the site's vendored `public/vendor/jsQR-1.4.0.js` (`mock/b-check-qr.js`):
  - v21 ar and en: `http://localhost:4488/design?id=ph-poster&product=poster&color=black&size=45x60` (version 5, 37 modules × 6 px = a 222 px code, plus a 24 px quiet zone each side);
  - v26 ar and en: `http://localhost:4488/product?id=canvas&color=wrap&size=30x45` (version 4, 33 × 6 = 198 px).
- **No real names.** The sample designs are A's `samples.json` ones; for canvaswide and mug I followed A's change. The panel template shows the family name «عائلة محمود», which the shop's own template ships as its sample text: it is not a customer's. The mat shows «ماما / ست الحبايب», the mug «بكرة أحلى أكيد». No Marvel art.
- **Context7** could not be used: its server failed to connect (proxy 403). The QR API was read directly in the vendored file (`createSvgTag`, `public/vendor/qrcode-generator-1.4.4.js:495`).

## The QR panel (`mock/b-qr.js`, `b-qr.css`), for A's v22 too

- `Q.panel({ lang, titleKey, url, state })` gives a `.card.ar-qr` (312 px wide; 20 px padding; 17 px 700 title; the code; a `.muted.small` 13 px line). `state` is one of:
  - `ready`: the code and `ar.qr.line`;
  - `make`: an empty dashed square of the code's size, «اعمل الكود» `.btn.btn-primary` and `ar.qr.makeNote`;
  - `making`: the same button disabled, with `.spinner-sm` + `ar.qr.making` and `aria-busy`;
  - `error`: adds `.notice role=alert`, by default `tooFast`.
- The code is drawn with the vendored library: `qrcode(0, 'M')`, `createSvgTag({ cellSize: 1, margin: 4, scalable: true })`, then sized to whole pixels per module so the code is 192 to 224 px. Modules are `#171a21` (`--ink`) on `#fff`, with `shape-rendering: crispEdges`; no logo, no tint.
- The title follows the product: `ar.qr.titleFloor` for the mat, `ar.qr.titleTable` for the mug.
- On computers the panel sits on the inline-end side of the room, inside the view. It does not follow the room's zoom.

## Layout decision to confirm (not in the spec)

On a 360 × 800 phone the window's head, room chips, words, choices row and footer leave the drawing about 300 px. At that size a 30 × 40 poster would be about 29 × 39 px. Instead, in the room tab on phones:

- the drawing keeps a fixed 420 px height (k = 1.33, so a 30 × 40 poster is 40 × 53 px);
- the window scrolls under it (`.pv-box { overflow-y: auto }`);
- the footer stays at the bottom (`position: sticky`).

This is a new combination, not a new token: `mock/b-win.css`. The `…-whole.png` frames show the scrolled part (the words, the choices row). If the chief of staff prefers no scrolling, set `roomH` to null in `b-frames.js` and the drawing shrinks to fit.

## What the build must add

1. **Room drawing:** `b-room.js` as a client module of the window, plus `.b-room-lbl`. The site's `.ar-pill` comes from the N2 proposal.
   - The front picture should come from `POD_RENDER.designLayer(st, …)`, cropped to `st.R.trim`, as `mock/b-flat/` shows. The panel board is drawn in the colour's hex. The mug needs the cylinder projection: about 20 lines, as in my capture script.
   - «حفظ الصورة» must draw the room to a canvas. `foreignObject` labels can taint or lose fonts there, so for the saved PNG draw the pills with canvas `fillText` (same values).
2. **Room chips** (`#pv-sides`, the poster family only) switch `room`. A size or colour change in the choices row redraws the room with the new size: same k, the piece's px change.
3. **Words under the drawing:** `ar.noAr` (no-AR phones only), then one paragraph `ar.roomCaption` + `ar.roomNote`, then A's colour note, then the choices row. The footer hint reuses `pv.zoomTap` on phones and `pv.zoomHover` on computers (existing keys).
4. **QR panel:** computers only, beside the room, with the vendored qrcode library and level M. The link is the page with `id`, `product`, `color`, `size`; the editor's link comes after «اعمل الكود» (Q4).
5. **No WebGL:** the room tab works unchanged (v18 was shot with WebGL off). The «ثلاثي الأبعاد» tab keeps today's `pv.no3d` message.
6. **Measurements before the build:** the poster frame's outside size and the 440 ml mug's outside size (ruling 8).

## Things that did not fit, and what I did

- **The 440 ml mug (v17).** I drew it at the site's print scale 1.12 (9.3 × 10.9 cm). The real size waits for a tape measure. No centimetres are labelled for it, only «٤٤٠ مل», and its size lines are off. But `ar.roomCaption` still says «مرسومة بنفس مقياس الكانز (٦٫٦ × ١١٫٥ سم)» for an estimated size. For the chief of staff: either keep the caption until it is measured, or show only the capacity for 440 ml.
- **Caption grammar.** `ar.roomCaption` says «مرسومة» (feminine). That fits «لوحة», «سجادة» and «بوستر بإطار»… but not «مج سيراميك» (masculine: «مرسوم»). I kept the spec's words letter for letter; the UX designer may want `ar.roomCaption` in two forms.
- **New words in the drawing** (not in the spec; for the UX designer to confirm). The labels of the known-size things:
  - «كنبة ٢٠٠ سم», «الضهر ٨٥ سم», «القعدة ٤٥ سم», «ترابيزة ٥٠ سم», «مفتاح النور ١٢٠ سم», «٢٧٠ سم» (ceiling);
  - «سرير ١٦٠ سم», «ضهر السرير ١١٠ سم», «المرتبة ٥٥ سم», «كومودينو ٥٥ سم», «أباجورة ٤٠ سم»;
  - «بلاطة ٦٠ × ٦٠ سم», «شبشب ٢٨ سم», «كانز ٣٣٠ مل، ٦٫٦ × ١١٫٥ سم», «قلم رصاص ١٧٫٥ سم»;
  - the English equivalents are in `b-room.js` `L`.

  The {thing} of the caption is «الكنبة / السرير / البلاط / الكانز».
- **Ruler and switch.** The spec lists the height ruler for the living room only; I drew it in the bedroom too (same wall, it helps read heights). The light switch sits on the inline-end side, so its label never covers the piece.
- **Furniture widths not given by the spec:** side table 40 cm, bedside table 40 cm, can label. These widths are not labelled; only the sizes the spec names are labelled.
- **Designer A's files:** used unchanged; nothing in them was wrong for my frames. Two remarks for A:
  - `win-shared.js`'s `BASE` default is A's port. I ran with `BASE=http://localhost:4488`.
  - A's `samples.json` `flat` points at `a-cut/` (3D views turned slightly). For true-scale rooms use `mock/b-flat/` (flat, trim-exact).
- **Scratch space:** early on I created `data/`, `server.log` and `server.pid` at the top of the shared scratch folder (`/tmp/claude-0/s/648517087483/scratchpad/`), with `rm -rf` on `data/` first. If another session used those names, they were replaced. Since then all my work is in `scratchpad/b-room/`.

## Scripts

- `b-room.js` (N3)
- `b-room.css`, `b-win.js`, `b-win.css` (the tab)
- `b-qr.js`, `b-qr.css` (the panel)
- `b-frames.js` (shoots every frame and writes the measurements)
- `b-scale-check.js`, `b-contrast.js`, `b-check-qr.js` (checks)
- `b-test-room.js` (every room in both languages, a test sheet)
- `b-flat/` (front pictures)

## Fixes after the consistency check (5 Dec 2026)

This section supersedes the earlier notes wherever they disagree: the 440 ml mug drawn at 1.12 scale and the old label and caption wording are gone.

What changed (ux-spec section 11, ds-consistency items 5, 7 and 9, plus the coordinator's 44 px rule):
- Captions now follow `ar.roomCaption`: «{product} {size}، بنفس مقياس {thing} ({thingSize}).» plus `ar.roomNote` «رسم بالمقاس الحقيقي، مش صورة لبيتك.». The English captions match. No gendered «مرسومة».
- Labels follow the `ar.thing.*` list word for word (الكنبة، الضهر، القعدة، الترابيزة، مفتاح النور، السرير، ضهر السرير، المرتبة، الكومودينو، الأباجورة، البلاطة، الشبشب، كانز، قلم رصاص). Long labels break into two lines after the colon (`.b-room-lbl.is-two`, 48 px); a dimension never breaks (`bdi` nowrap).
- Desk: the 325 ml mug is always the one drawn. When 440 ml is chosen, the caption is replaced by `ar.mug440`.
- QR: modules are whole pixels (6 px: v21 37 × 6 = 222 px, v26 33 × 6 = 198 px), ink `#171a21` on white, 4-module quiet zone, code at least 192 px. v21 and v26 decode with jsQR in both languages.
- Busy button (v22b): full accent, not dimmed; white spinner (`.spinner.spinner-sm`) beside the label; `aria-busy`, no pointer.
- Every button, tab, chip and tick inside the window is at least 44 px tall. Swatches are 40 px with a 44 px hit area; the close button is 44 × 44.
- Warm wall: `#pv.b-warm { --room-wall: var(--tone-warn-note); }`. The name `--room-wall` is a proposal for the design-system specialist; v14 stays the main frame.

Frames re-shot: v14-ar-360, v14-en-360, v14b-ar-360, v14c-ar-360, v15-en-360, v15-ar-360, v16-ar-360, v16-en-360, v17-ar-360 and v17-en-360 (now the 325 ml mug), v18-ar-360, v21-ar-1366, v21-en-1366, v26-en-1366, v26-ar-1366, and v22a, v22b and v22c (A's `a-window.js` unchanged, run with my fixed b-qr). The `-whole` twin of every phone frame was re-shot too.

New frames: v17b-ar-360 and its -whole (440 ml chosen: same drawing plus the `ar.mug440` line); v14-warm-ar-360 and its -whole.

Checks:
- Scale holds in every frame (sofa, can and piece give the same px per cm).
- No sideways scroll at 360 or 1366, and no console errors.
- I looked at every re-shot frame: no label overlaps furniture, the piece or another label at 360, and the captions fit.
- Arabic frames show Arabic digits and English frames show Latin digits.

## Fixes after the QA verdict (5 Dec 2026)

This section follows qa-verdict.md and ux-spec section 12. Where it disagrees with an earlier section of these notes, this one stands: the floor band is now 60 cm, so k changed.

- **S1, v16 tile line.** The line now spans exactly one tile: it runs from the row line at 60 cm to the row line at 120 cm, which is 247 px at scale 2 (2.059 px per cm). It stands 8 px beyond the mat's inline-start side, with «البلاطة: ٦٠ × ٦٠ سم» outside it. The mat's own 115 cm line stays on its inline-end side. The old line ran from the mat's width line to the tile line and was about 51 cm long; it is gone.
- **S2, the can label (v17, v17b).** The markup is already «عرض <bdi>٦٫٦</bdi>، طول <bdi>١١٫٥ سم</bdi>», with the comma outside and after the `bdi`. I measured the glyph positions in the real window with `mock/b-bidi-probe.js`:
  - «عرض» sits at x 309–328;
  - the number «٦٫٦» at x 290–306;
  - «،» at x 288, to the left of the number, which is after it in right-to-left reading;
  - then «طول».
  So the order is right. What looks wrong is a Cairo quirk: its decimal mark «٫» looks like a comma, so «٦٫٦،» can read as «،٦٫٦». I kept the spec's wording; the UX designer may want to know. Every other two-number label (the tile, the caption sizes) is a single `<bdi>`.
- **S3, width labels on small pieces.** If a width line is shorter than its pill + 16 px, the pill moves off it, so both ends of the line show:
  - wall pieces: the pill goes beside the line on the inline-start side, 6 px beyond the height line (v14 30 cm, v18 40 cm);
  - the mug: the pill goes 20 px above its 8.3 cm line, away from the mug.
  The wall pieces' height line and its pill moved to the inline-start side (the ruler's side). The inline-end side is now left to the light switch and its label.
- **S4, the floor band.** The band is now 60 cm deep, so k = H / 342 (1.228 px per cm at 360). It holds two label rows:
  - row 1, 18 px under the floor line: the sofa or bed width line and its pill;
  - row 2, 34 px lower: «الترابيزة» or «الكومودينو».
  The pills are 6 px apart, and the lower one is 8 px from the bottom edge at 360. At 360 the side table now shows whole (it was cut to about 39 px).
- **S5, the light switch (v22a–c, and every living room).** The two-line pill now sits 6 px above the switch, so the switch shows. It is clear of the piece, including the 90 cm landscape canvas in v14c.
- **S6, computer sizes.** My 44 px rules now apply only up to 820 px wide, like A's `win-shared.css`. At 1366 I measured with `mock/b-measure.js`:
  - header 66 px; tabs 31; «✕» 30 × 30; size chips 33; swatches 30; «حفظ الصورة» 33.
  - This matches A's table in notes-A. My footer is 58 px against A's 65 because the computer room tab has no AR button.
  - The chips have their space back («٤٥ × ٦٠ سم +٢٥٠ ج.م.»). The 44 px rule's `inline-flex` had removed that space; the phone rule now uses a 4 px gap.
- **S8 and section 12 point 3, v17b.** `ar.mug440` now stands alone, without `ar.roomNote`. v17 (325 ml) keeps the caption and the note.
- **S11 and section 12, v16.** There is no choices row: the mat has one size and no colours. This is unchanged and now matches the spec.
- **Notes.**
  - The size in v16's caption no longer breaks: `bdi` is nowrap in the caption.
  - v16-ar-360-whole and v16-en-360-whole now exist: every phone frame gets its -whole twin.
  - The "Fixes after the consistency check" list said v15 was 1366; it is 360. Corrected there.

Frames re-shot, all with their -whole twin where they have one:
- v14 ar and en, v14b, v14c, v14-warm;
- v15 ar and en, v16 ar and en;
- v17 ar and en, v17b, v18;
- v21 ar and en, v26 en and ar;
- v22a, v22b and v22c (A's `a-window.js`, unchanged).

Checks:
- The scale check passes in every frame (sofa, bed, slippers, can and piece give the same px per cm).
- v21 and v26 decode in both languages.
- No console errors, and no sideways scroll at 360 or 1366.
- I looked at every re-shot frame: no pill touches another pill, the piece or the furniture; numbers read in the right order; nothing is cut at 360.

## Photo room sample (V3 option c, for comparison only)

**Frames.**
- `img/v14-photo-ar-360.png` and `img/v14-photo-en-360.png`, each with its -whole twin.
- `img/v14-compare-ar-360.png`: b (v14-warm) above c, each tagged.

Script: `mock/b-photo.js`. The only picture used is `img/photo-room/living-sample-try1.jpg`. Nothing was generated or fetched.

**Placement and scale.** I measured the 2048 px photo again:
- ceiling line at y 140; wall meets floor at y 1859;
- so 270 cm = 1719 px, which is 6.37 px per cm on the wall plane;
- at 360 css the whole square photo is shown, so k = 1.119 css px per cm (the drawn rooms: 1.228).

The photo stays whole, not cropped: the light switch, the table and the whole sofa all show. In Arabic the photo is mirrored, as the drawn room is: table, switch and ruler sit on the same sides as in v14-warm. The photo has no text, and its light then comes from the front right.

The poster:
- 30 × 40 cm with its 2 cm frame band, laid on the wall at k;
- centred over the sofa's wall-plane middle (x 1280), its middle at 150 cm;
- that leaves its bottom 53 cm above the back's top as the photo shows it, so the 25 cm rule holds;
- a soft shadow falls down and away from the light (two drop shadows, a warm dark tone at .28 and .18).

The size lines and pills follow the drawn rule. The height line is on the inline-start side. The 30 cm pill sits beside its line, because the line is short. The ruler 0–270 cm has white haloes so it reads on the photo. The pills are today's `.ar-pill` (white .94).

**What does not line up, and what I did.**
- **Sofa width.** Its front corners measure about 212 cm, but the front is about 90 cm nearer the camera: the feet sit 97 px below the wall line, so it shows about 1.10 times bigger. At the wall, the arms' back corners measure x 640 to 1920, which is 201 cm.
  - So «الكنبة: عرض ٢٠٠ سم» is true there, and its line runs just above the back cushions between those corners.
  - It therefore looks a little narrower than the sofa's front. That is correct, not a mistake.
- **Light switch.** It is at about 113 cm on the wall, not 120. «على ارتفاع ١٢٠ سم» would be untrue next to the ruler (8 px off), so I left the switch's label off. The switch still shows in the photo.
- **Sofa back.** About 75–77 cm by the wall's scale, not 85.
- **Seat.** About 41 cm, not 45.
- Those two labels would be untrue, so I left them off too. (The QA note's "87 cm from its own feet" mixes the front plane and the wall plane.)
- **Side table.** About 47–50 cm, which holds, so «الترابيزة: ارتفاع ٥٠ سم» stays. At 360 there is no free wall or floor between the ruler and the sofa's arm for its pill. So it sits in a 40 px `--line` band under the photo, as in the drawn rooms' floor band.
- An option if c is ever chosen: show the photo's own measured numbers (113, 77, 41). That would change the fixed words, so it needs the UX designer.

**Words.** The caption keeps `ar.roomCaption`. Its last sentence is a proposed new key, `ar.roomNotePhoto`, written on the `ar.roomNote` pattern:
- «صورة أوضة نموذج والقطعة بمقاسها الحقيقي، مش صورة لبيتك.»
- "A sample room photo with the piece at its real size, not a photo of your home."

`ar.noAr` above it still says «فرسمنالك أوضة» ("so we drew you a room"), which is not true of a photo. If c were chosen, the UX designer would need a photo form of it.
