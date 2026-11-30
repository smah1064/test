# Metal calligraphy wall art: build plan

From the CNC & Laser chat, 30 Nov 2026. The owner approved the Research chat's brief
(`docs/research/metal-calligraphy-editor-brief.md` on `claude/practical-planck-i1qq10`) with "Go with the brief",
and asked for it to be studied carefully. This file is the plan the work packages below follow.

## The owner's decisions (30 Nov 2026)

The main chat's handoff (`docs/handoff/metal-calligraphy.md` on `brief/metal-calligraphy`) and this plan were compared
with the owner, who answered:

1. Letters as metal joined to a frame.
2. The shop's free fonts (no calligrapher for now).
3. 60 × 80 and 75 × 100 cm (one shape, 3 : 4).
4. About 2,200 and 3,200 EGP until the workshop's quote.
5. 4 hanging holes in the frame; 20 mm standoffs and screws included in the price.
6. Powder coat on mild steel: matte black, gold, bronze.
7. Conservative limits that work with different workshops: lines, gaps and holes of at least 2 mm, links 2.5 mm
   (the brief had 1.5 mm lines and 1 mm holes; a test cut can relax them later).
8. One-tap fixes («اربطها بالإطار», «تخين الحروف»), not silent changes; big parts on at least 2 links.
9. Two ways to order: the quick order (ready design, type the name, 3D) and the full editor.
10. Courier can take the big flat parcel.
11. **No express delivery** for this product (`noExpress`; the checkout part is the main chat's).
12. Order of work: product and rules, editor, quick order, 3D, workshop files; each shown to him; hidden until
    "publish".

**The verse rule (the owner's words: "Cannot change in a verse at all. They are holy verses. Words cannot be less or
more.").** Every verse is complete and is the Tanzil text exactly, pause marks included, read from `src/quran/` and
never typed by hand; only line breaks are ours. Verses are locked in the editor (the customer can't edit them), the
tests compare them letter for letter, and the server checks every order's verses again before the workshop.

Taken from the main chat's handoff: one rules module for the browser and the server; a "too close" (gap) check;
checks at the chosen size with the smallest size that works; the quick order; the A4 job sheet (picture, size, steel,
colour, quantity, hole positions, cut length, pierces, weight); DXF layers for the outside, the inside cuts and the
holes.

## The product (`metalcalligraphy`, a draft: `status: 'hidden'`)

| | |
|---|---|
| Material | 1.5 mm cold-rolled steel, cut on the owner's fibre laser |
| Finish (the product's colours) | Powder coat: matte black, gold, bronze |
| Shape (an option, `shape`) | Round, arch, rectangle |
| Sizes | 60 × 80 cm and 75 × 100 cm (see below) |
| Mounting | 4 holes on the frame, 20 mm standoffs |
| Prices | Proposals until the workshop's quote: 2,200 and 3,200 EGP |
| Delivery | Standard only, no express |

**Why 75 × 100, not 80 × 100.** One design must fit both sizes, so the sizes must share a shape. 60 × 80 is 3 : 4
and 80 × 100 is 4 : 5: the same design on both would be stretched or cut. 75 × 100 is 3 : 4 (`printScale` 1.25).

**The metal profile** (`product.metal`, in mm): `thicknessMm` 1.5, `minLineMm` 1.5, `minHoleMm` 1, `bandMm` 16
(the frame's width), `holeMm` 5 (standoff screw; the hole sits in the middle of the band, so about 5.5 mm of steel
all round it), `standoffMm` 20. All are starting values: the test cut (below) replaces them.

## How a design becomes one piece of metal

1. **The frame.** Every design has a frame in the chosen shape, a band `bandMm` wide, with the 4 mounting holes in
   the middle of the band. It is a design object the customer can't select (`name: 'metal:frame'`), so the print PNG,
   the server's checks, the cut file and the 3D preview all see it with no special case. It is rebuilt when the
   shape or the size changes (the holes stay `holeMm` at every size). Shapes, in a `W × H` mm panel:
   - **rect:** the panel's outline; holes in the four corners;
   - **arch:** straight sides and bottom, a half circle across the full width on top (as `src/laser.js` archPath);
     holes at the bottom corners and on the arch at 45° from the top;
   - **round:** a ring of diameter `W` at the bottom of the panel, the space above it (`H − W`) open for a crown
     element such as «الله» (the traditional Ayat al-Kursi layout); holes on the ring at 45°, 135°, 225°, 315°.
   Geometry: `public/js/metal-frame.js` (browser and Node, no dependencies).
2. **Joining.** Text is drawn with the existing cut outline (`laser.bridgeMm`, `public/js/fabric-ext.js` laserTone),
   which joins most letters and dots. What is still loose gets a **bridge**: a straight bar `minLineMm × 1.5` wide to
   the nearest point of the piece that holds the frame, drawn in a second locked object (`name: 'metal:bridges'`),
   recomputed after each change. Holes smaller than `minHoleMm` (inside small letters) are **filled** in the same
   object. Customers see exactly what will be cut.
3. **Checks.** Lines thinner than `minLineMm` (erode and grow back by half of it, as `layerReport`) are marked on the
   design with red rings (overlay objects, `excludeFromExport`), with a stop. Other stops: still more than one piece,
   something covering a mounting hole, nothing but the frame. "Add to cart" is blocked while any stop stands.
4. **Server.** `src/preflight.js` checks the uploaded print PNG again: one piece, no thin parts (fail: the item goes
   to Review).

## Work packages (no two edit the same file)

| | Owner | Files | Delivers |
|---|---|---|---|
| A. Foundation | main session (first) | `src/products.js`, `public/js/metal-frame.js`, `test/metal-frame.test.js`, this file | the product (replaces the draft `ayatalkursi`), frame geometry |
| B. Editor module | helper | `public/js/metal.js`, `test/metal.test.js` | pure mask functions (components, bridges, small holes, thin parts) + Fabric glue (frame, bridges, marks, issues) behind `window.POD_METAL` |
| C. Workshop files and server checks | helper | `src/laser.js` (additions), `src/metal-pack.js`, `src/lantern-pack.js` (delegation only), `src/preflight.js`, `test/metal-pack.test.js` | cut DXF + SVG, job sheet, order pack, test-cut pack, metal preflight |
| D. 3D | helper | `public/js/preview3d.js`, `test/e2e/metal-3d.e2e.js` | model `type: 'metalpanel'` |
| E. Editor hooks, strings, ready designs, browser test | main session (last) | patch for `public/js/editor.js` and `public/js/i18n.js` (`docs/patches/`), `public/js/i18n-metal.js`, `public/editor.html`, `src/library-packs/metal-calligraphy.js`, `test/e2e/metal-calligraphy.e2e.js` | the wiring, the words, placeholder ready designs |

### B. `window.POD_METAL` (public/js/metal.js)

Pure functions (also `module.exports` for node tests), on a mask `Uint8Array` (1 = metal) of `w × h` at `ppm`
pixels per mm:
- `components(mask, w, h)` → `{ labels: Int32Array, list: [{ id, area, box }] }` (4-connected);
- `bridges(mask, w, h, { mainId, widthPx, minAreaPx })` → `[{ x1, y1, x2, y2 }]` in px: one bar per loose piece, from
  its pixel nearest to the main piece to that main pixel (multi-source BFS from the main piece);
- `smallHoles(mask, w, h, maxAreaPx)` → `[{ x, y, r }]` in px: enclosed gaps smaller than the limit;
- `thinSpots(mask, w, h, radiusPx)` → `[{ x, y, r }]` clusters of metal that an opening of `radiusPx` removes.

Fabric glue, called by the editor hooks (E):
- `attach({ canvas, product: () => st.product, sizeId: () => st.sizeId, option: (id) => choiceId, area: () => rect,
  renderMask: (ppm) => ({ data, w, h }) })` once;
- `sync()` on every refresh: makes sure the frame object matches the shape and size (cheap when nothing changed),
  keeps the frame at the bottom and the bridges just above it, then schedules `analyse()` (debounced 400 ms);
- `analyse()`: renders the mask without the bridges, computes bridges, small holes and thin spots, replaces the
  bridges object, the marks and `report = { pieces, thinMm2, coveredHoles, emptyDesign }`;
- `issues()` → editor issues `[{ level: 'error', key, params, stop: true }]` from the last report.
Objects it owns are named `metal:frame`, `metal:bridges`, `metal:mark`; all have `selectable: false, evented: false`;
marks also `excludeFromExport: true`.

### C. Workshop files

- `src/laser.js`: `cutDxf(buf, { widthMm, heightMm })` (the cut trace as closed POLYLINEs, R12, mm, layer CUT, y up;
  shares one DXF writer with `engraveOutlines`), `metalReport(buf, { widthMm, heightMm, minLineMm, minHoleMm })` →
  `{ pieces, thinMm2, smallHoles }`.
- `src/metal-pack.js`: `orderPackZip({ png, widthMm, heightMm, color, order, shape, sizeId })` → ZIP with
  `<order>-cut.dxf`, `<order>-cut.svg`, `<order>-preview.png`, `README.txt` (Arabic then English: order, size,
  shape, finish and powder-coat colour, material, hole positions in mm from the top-left and their diameter,
  standoffs, "check one piece before coating"); `testCutZip()` → the calibration sheet (lines 0.8–3 mm, holes
  0.8–3 mm, dot-to-letter gaps), DXF and SVG, with a README.
- `src/lantern-pack.js`: `hasPack(id)` also true for products with `metal`; `orderPackZip(id, …)` and
  `lanternPackZip(id)` hand metal products to `metal-pack.js` (the admin's existing workshop-pack routes then work
  for metal orders with no change to `src/app.js`). The shape comes from the design's options: the pack reads it from
  the same `order`/`color` arguments if present, else from the frame in the PNG is not needed (holes come from
  `metal-frame.js` with the shape).
- `src/preflight.js`: products with `metal`: `metalPieces` (fail) when the print PNG cuts into more than one piece,
  `metalThin` (fail) when thin parts add up to more than 1 mm².

### D. 3D (`type: 'metalpanel'`)

The cut-out (as `laserCutout`: `designOutline` → `extrudeShapes`) at `thicknessMm`, powder-coat materials per
finish (black: roughness 0.7, metalness 0.25; gold and bronze: roughness 0.45, metalness 0.65), 4 standoff
cylinders (Ø 12 mm, `standoffMm` long) at the frame's holes, a light wall plane behind at `standoffMm`, and the soft
shadow with `shadowDecal`. No ring and cord. Must stay smooth on a phone (outline simplification as today).

## The test cut (before the product is shown)

`testCutZip()` from package C, cut on the owner's workshop in 1.5 mm steel and powder-coated. What survives sets
`minLineMm`, `minHoleMm` and the dot gap; the bridge width follows `minLineMm`. Also ask the workshop for the kerf.

## Still with the owner

- The calligraphy for the ready designs: licensed cut-ready files or a calligrapher (never another seller's
  drawing). Until then the ready designs use the free fonts the shop has (Amiri, Aref Ruqaa), Quran text from Tanzil.
- Delivery time: the shop promises express delivery in 2 working days on every product; a cut and coated piece
  needs its own time (a checkout change: the main chat's).
- The powder-coating price.

## The workshop test plate and the three levels (owner, 30 Nov 2026)

The owner asked the laser workshop for its true limits. The test plate (`docs/metal-test-plate/`, 340 × 320 mm, 1.5 mm
steel, one piece) has lines, slots, holes and links from 0.8 to 3 mm, long 106 mm bars, hanging holes Ø4/5/6 in a
16 mm band, sharp tips and notches, and lettering made as the site makes it: 7 and 9 at today's safe settings, 8, 10
and 11 at fine settings (1 mm links, letters as drawn), 15 dots on 1 and 0.8 mm links.

Its result sets the product's limits (`metal` in `src/products.js`: minLineMm, minGapMm, minHoleMm, linkMm), judged
after powder coating:

| Clean after coating | Level | Limits |
| --- | --- | --- |
| 1 mm parts (1.2, 2.2, 12.2, 15.1–15.3) and lettering 8, 10, 11 | Advanced | 1 mm lines and gaps, 1 mm links: fine, crowded designs |
| Only 1.5 mm parts (1.4, 2.4, 12.4, rows 4–5) | Middle | 1.5 mm |
| Only 2 mm and up (1.5, 2.5, lettering 7 and 9) | Safe (today) | 2 mm lines and gaps, 2.5 mm links |

Found while making it: a link drawn at the checks' 2 px/mm only touched the dot it held; in the 300 DPI print file a
hairline was left and the cut file had the dot loose (the job sheet said «2 pieces», the order went to review). The
editor's repairs now reach 1 mm into what they join (`public/js/metal-editor.js`, OVERLAP), and the server's checks
ask one pixel less than the editor (`src/preflight.js`), so what the editor passed is not failed on the print file.

## Real products: how we choose them (owner, 30 Nov 2026)

- The pieces built so far (the six ready designs, the photo) are tests, not the products to sell.
- The owner sends photos of pieces he likes; each is studied (shape, density, line widths, can the workshop cut it at
  the level its test plate gives, price), used as inspiration only, never copied.
- Lettering: free fonts for now (no calligrapher yet).
- A mix of personal designs (the customer's name) and fixed ones (verses, phrases). Verses always from src/quran, exact.
- For each product: a picture first, built only after the owner's yes; its photo with his OK on credits first.
- Nothing goes to the main chat until the owner confirms it (his words, 30 Nov).

## Photos the owner sends (owner, 30 Nov 2026)

The owner's words: everything he sends he owns (his own past products, no files or history left); "don't ask me again".
So a photo he sends is copied as his design, without asking about it. What still applies: verses exactly from
src/quran, and saying plainly when a photo is too small to copy the letters exactly (then the closest faithful redraw:
his shapes traced, the same texts in our fonts).

First one: the tulip (Ayat al-Kursi round the band, the Bismillah in a gold drop, «قُلْ هُوَ ٱللَّهُ أَحَدٌ» in a gold
circle on a stem). The shapes are traced from his photo; the lettering redrawn in Amiri (two interwoven lines in the
band). Al-Ikhlas 1 added to src/quran (112-1.txt).
