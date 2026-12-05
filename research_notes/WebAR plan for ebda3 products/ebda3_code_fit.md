# WebAR for ebda3.me: how the shop's own code fits ("view it in your room" / «شوفه في مكانك»)

Scope: a code study of the LIVE branch `origin/ccr-ca2b0d23-u6zfx5` at commit `a8485530` (read with `git show` / `git grep`, nothing checked out or changed), plus library facts checked with Context7 and the three.js r160 source. Date: 5 Dec 2026.
Link convention: `GH` links point to that commit in the shop's private repository (smah1064/test); line numbers are from that commit.
Library facts: Context7 `/mrdoob/three.js` (it had no r160-specific index and served current docs, so the r160 facts were checked in the r160 tag's source files on raw.githubusercontent.com), Context7 `/websites/modelviewer_dev` and `/google/model-viewer`.

## 1. How the current 3D preview is built

### Takeaway
The 3D preview is the shop's own three.js code: three.js **r160**, vendored as a single file (not from npm), with every product shape built in code from boxes, cylinders, extrusions, lathes and planes, **in inches**, with the customer's design laid on as a `CanvasTexture` cut from the editor's design layer, side by side (front / back / wrap). There are **no 3D mesh files at all** (no GLB, GLTF, OBJ, USDZ, FBX or STL anywhere in the repository), and **no AR, WebXR or `<model-viewer>` code** exists yet.

### Cited Findings
- three.js is vendored at `public/vendor/three/three.module.min.js` (670,681 bytes), header "Copyright 2010-2023 Three.js Authors", and the file's first constant is `const t="160"` (the REVISION), i.e. three.js r160 — [GH public/vendor/three/three.module.min.js](https://github.com/smah1064/test/blob/a8485530/public/vendor/three/three.module.min.js). The only other three.js files vendored are `OrbitControls.js` (30,973 B) and `RoomEnvironment.js` (3,735 B) — [GH public/vendor/three/](https://github.com/smah1064/test/tree/a8485530/public/vendor/three). They came in with commit `215b1157` "Print guides, live 3D/realistic previews, and print-ready export formats" (git log of that folder).
- `package.json` has no `three` (or `@google/model-viewer`) dependency; dependencies are `express ^5.3.0`, `sharp ^0.35.6`, `pdfkit ^0.21.0`, `onnxruntime-node`, `@okathira/ghostpdl-wasm`, AI SDKs and iconify sets — [GH package.json](https://github.com/smah1064/test/blob/a8485530/package.json).
- The bare specifier `three` is mapped by an inline import map on the two pages that can show 3D: `<script type="importmap">{ "imports": { "three": "/vendor/three/three.module.min.js" } }</script>` in `public/editor.html` line 55 and `public/design.html` line 29 — [GH editor.html#L55](https://github.com/smah1064/test/blob/a8485530/public/editor.html#L55), [GH design.html#L29](https://github.com/smah1064/test/blob/a8485530/public/design.html#L29). `public/product.html` has no import map and does not load the preview — [GH product.html](https://github.com/smah1064/test/blob/a8485530/public/product.html).
- The 3D code: `public/js/preview3d.js` (3,049 lines, an ES module importing `three`, `OrbitControls`, `RoomEnvironment`, `preview3d-lathe.js`, `preview3d-cap.js`), `public/js/preview3d-lathe.js` (291 lines, turned drinkware from a measured profile) and `public/js/preview3d-cap.js` (368 lines, the baseball cap). Header comment: "Units are inches, so every product is shown at its real proportions with the customer's design mapped onto the printed surface. Mugs and bottles are wrapped cylinders; posters, mouse pads, phone cases, notebooks, cushions and caps are modelled; clothing and totes turn as a curved front/back panel built from the realistic mockups." — [GH preview3d.js#L1-L11](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L1-L11).
- It is loaded lazily by the live-preview window `public/js/preview.js` (1,375 lines): `mod = await import('/js/preview3d.js')` then `three = mod.mount($('pv-3d'), { product, color, textures, spin, viewScale, options, sizeId })` — [GH preview.js#L1016-L1032](https://github.com/smah1064/test/blob/a8485530/public/js/preview.js#L1016-L1032). The window's tabs are Realistic, On a model, Flip, **3D** and Print-colour proof (`data-pv-tab="3d"`) — [GH editor.html#L440-L462](https://github.com/smah1064/test/blob/a8485530/public/editor.html#L440-L462).
- `mount()` makes one `WebGLRenderer({ antialias, alpha, preserveDrawingBuffer: true })`, `NoToneMapping` ("a print preview must show the artwork's true colours"), a PMREM environment from `RoomEnvironment`, a hemisphere light and two directional lights, picks a builder by `product.model`, centres the object, adds a contact-shadow plane, and fits a `PerspectiveCamera(32°)` with `OrbitControls` (auto-rotate, no pan). It returns `{ setSpin, snapshot, dispose }` and exposes `container.__pod3d = { camera, controls, ready, scene, envRT }` "for tests and debugging" — [GH preview3d.js#L2878-L3049](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L2878-L3049) (the `__pod3d` line is 3012). (The `scene` handle is what an exporter would be handed.)
- Builder dispatch, in order: laser products (`m.material === 'laser' || product.laser`) go to `buildLaser`; drinkware with a measured `profile` goes to `buildLathe`; then `mug` (a set of mugs side by side when the product has several sides), `bottle`, `frame`, `pad`, `tent`, `deskcal`, `wallcal`, `banner`, `bookmark`, `block`, `foldcard`, `canvas`, `cloth`, `case`, `notebook`, `pillow`, the cap (`m.shape === 'cap'`), and otherwise `buildCard` — [GH preview3d.js#L2905-L2940](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L2905-L2940). `buildLaser` further dispatches `layered`, `puzzle`, `cutout`, `pad`, `tray`, `frame`, `cardholder`, `pen`, `wallet`, `lantern`, else `laserBlock` (which uses `raisedBlock` for raised lettering and `placeBoard` for a wooden stand, an easel, a jute rope or hooks) — [GH preview3d.js#L2842-L2861](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L2842-L2861), [GH preview3d.js#L1470-L1500](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L1470-L1500).
- Shapes are built in code, e.g. the mug: an open `CylinderGeometry` body carrying a 2048-px wrap canvas, an inner `BackSide` cylinder, `CircleGeometry` base and inside bottom, a `TorusGeometry` rim and a half-torus handle (behind the print for an all-round wrap), plus an optional lid — [GH preview3d.js#L80-L131](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L80-L131). Flat items use `slab()`, an `ExtrudeGeometry` of a rounded rectangle with the texture on its front face (material array `[front, side]`) — [GH preview3d.js#L71-L78](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L71-L78); `buildBlock` adds a printed or plain back face, a roll-up stand, or clear acrylic via `clearBlock` (`MeshPhysicalMaterial`, transparent, clearcoat, ink printed on the back of the sheet) — [GH preview3d.js#L201-L295](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L201-L295); `buildFrame` is a paper `PlaneGeometry` inside four `BoxGeometry` bars and a back board — [GH preview3d.js#L167-L187](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L167-L187); `buildCanvas` is a gallery-wrapped canvas with the artwork wrapping round the 4 sides — [GH preview3d.js#L537-L621](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L537-L621); `buildCloth` is a folded `PlaneGeometry(80×60 segments)` of the repeated pattern — [GH preview3d.js#L505-L536](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L505-L536).
- Clothing, totes, aprons, paper bags etc. (`card`) are not real garment meshes: `buildCard` takes the realistic 2-D mockup render (`tex[side].real`, its `cutout`) and puts it on a gently bent panel, front and back (the back is the plain product mirrored for one-sided products), with "Real-world size from the render's pixels-per-inch" (`w = firstImg.width / first.pxPerIn`) — [GH preview3d.js#L775-L800](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L775-L800).
- The cap is modelled (six-panel crown, curved visor, design wrapped on the front panels at its real print size) since the owner's report of 30 Nov 2026 — [GH preview3d-cap.js#L1-L15](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d-cap.js#L1-L15). Measured glasses are turned on a lathe from `profile:[[yIn, rIn]...]`, the print in `band:{ y0In, y1In, phi }`, UVs so a tapered body narrows like the fan print file — [GH preview3d-lathe.js#L1-L15](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d-lathe.js#L1-L15).
- How the design is applied: the preview window passes per side `{ design, wrap, pattern, designScale, rects, hasDesign, real, plain, baseImg, layers }` — [GH preview.js#L1016-L1023](https://github.com/smah1064/test/blob/a8485530/public/js/preview.js#L1016-L1023). The editor builds `design: withGhost(exportDesignLayer(3), 3)` (the Fabric.js design layer at 3× the 500×600 mockup space, embroidery drawn over it), `wrap` (the bleed area, for canvas prints), and for fabric the repeated pattern tile — [GH editor.js#L8473-L8511](https://github.com/smah1064/test/blob/a8485530/public/js/editor.js#L8473-L8511). In 3D, `designCrop()` cuts the trimmed print area out of that layer, `faceCanvas()` lays it over the product colour, and `texture()` wraps it in a `THREE.CanvasTexture` (sRGB, max anisotropy) — [GH preview3d.js#L22-L51](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L22-L51). Two-sided items put the back design on a mirrored back face — [GH preview3d.js#L281-L294](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L281-L294).
- Materials used by the builders: `MeshStandardMaterial` (35 uses in preview3d.js), `MeshPhysicalMaterial` (8, plus 1 in the lathe; one with `transmission: 0.6` for clear block edges, line 251), `MeshBasicMaterial` (7, e.g. the contact shadow), `bumpMap` (7: fabric, wood, leather looks), `InstancedMesh` (2: stitches at line 1793, cake pearls at line 2320); no `ShaderMaterial` or `onBeforeCompile` (grep counts on [GH preview3d.js](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js)).
- Some builders are asynchronous (laser cut-outs trace the design's outline first with `trace.js`, layered art loads `layers.js`); `mount` handles a promise and exposes `ready` — [GH preview3d.js#L3001-L3011](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L3001-L3011), [GH preview3d.js#L2338](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L2338).
- The 3D tab is hidden for a product whose model has `no3d` (the four lanterns: "a lantern shown as its name plaque only: QA 28 Nov"; owner 28 Nov: "disable it, will take about that later") — [GH preview.js#L1302](https://github.com/smah1064/test/blob/a8485530/public/js/preview.js#L1302), [GH products.js#L3663-L3665](https://github.com/smah1064/test/blob/a8485530/src/products.js#L3663-L3665).
- No 3D files exist: `git ls-tree -r --name-only` of the branch (2,651 files) has nothing matching `.glb|.gltf|.obj|.usdz|.fbx|.stl|.hdr|.ktx2`. `public/mockups/` holds only photo mockups (`.webp` + `-mask.png`, e.g. `photos/mug-front.webp`, `models/hoodie-man-t045.webp`) and two lantern JSON files — [GH public/mockups](https://github.com/smah1064/test/tree/a8485530/public/mockups).
- No AR code: `git grep -i` over `src`, `public/js`, `public/*.html`, `server.js` and `docs` for `model-viewer|webxr|navigator.xr|immersive-ar|quick-look|quicklook|rel="ar"|usdz|GLTFExporter|USDZExporter|scene-viewer|ARButton` and `.glb` finds nothing (only a binary PNG matched), and there are no texts "view in your room" / «في مكانك» / «الواقع المعزز» — [GH repository tree](https://github.com/smah1064/test/tree/a8485530).

#### Every `model` type and the product ids that use it (121 products in `src/products.js`)
Counted by loading `src/products.js` from the branch in Node (`PRODUCTS.length === 121`) — [GH src/products.js](https://github.com/smah1064/test/blob/a8485530/src/products.js):

| model type → builder | n | product ids |
|---|---|---|
| `card` → buildCard (photo mockup on a bent panel) | 16 | tshirt, kidstee, hoodie, sweatshirt, tote, polo, oversized, ziphoodie, denim, apron, onesie, kidshoodie, shorts, jersey, tablecloth, paperbags |
| `card` + `shape: 'cap'` → buildCap | 1 | cap |
| `card` + `shape: 'pouch'` → bag walls | 1 | pencilcase |
| `card` + `shape: 'softbox'` → bag walls | 1 | lunchbag |
| `mug` → buildMug (cylinder, handle, lid) | 4 | mug, magicmug, couplemugs (two mugs side by side), tumbler (no handle, lid) |
| `mug` + `profile` → buildLathe (measured glass) | 8 | uvwrap16, uvwrap20, uvwraptumbler, uvwraptaper, glasscan16, glasscan20, glasstumbler20, glasstaper |
| `bottle` → buildBottle | 1 | bottle |
| `frame` → buildFrame | 1 | poster |
| `canvas` → buildCanvas | 2 | canvas, canvaswide |
| `pad` → buildPad (rounded slab, tilted) | 12 | mousepad, coasters, prayermat, deskmat, stickersheet, namelabels, letterhead, logostickers, notepads, labels, windowstickers, uvdtf |
| `block` → buildBlock (slab / clear acrylic / stand) | 29 | eidenvelopes, invitations, plaque, sign, keychain, bizcards, flyers, dlenvelopes, rollup, invoicebook, idcards, certificates, storybook, coloringbook, photoprints, postcards, giftvouchers, brochures, menus, folders, booklets, photobook, magnets, acrylicnameplate, shield, quranbox, glassaward, qrstand, favourtags |
| `foldcard` → buildFoldCard | 2 | greetingcard, foldedcards |
| `tent` → buildTent | 2 | tablenumbers, placecards |
| `deskcal` → buildDeskCal | 1 | deskcalendar |
| `wallcal` → buildWallCal | 1 | calendar |
| `banner` → buildBanner | 1 | banners |
| `bookmark` → buildBookmark | 1 | bookmarks |
| `cloth` → buildCloth (pattern by the metre) | 6 | fabric, upholstery, bedsheet, duvetcover, curtains, wrappingpaper |
| `case` → buildCase | 1 | phonecase |
| `notebook` → buildNotebook | 1 | notebook |
| `pillow` → buildPillow | 1 | cushion |
| laser `block` → laserBlock / raisedBlock / placeBoard | 10 | engrplaque, doorsign, calligraphy, villasign, woodnameplate, rehal, calligraphypanel, doorhanger, keyholder, woodinvite |
| laser `block` + `shape: 'arch'` (easel) | 1 | weddingsign |
| laser `cutout` → laserCutout (traced outline) | 6 | caketopper, ramadandecor, nameart, eventletters, ramadanlight, couplestand |
| laser `pad` → laserCoasters | 1 | engrcoasters |
| laser `tray` | 1 | engrtray |
| laser `frame` | 1 | engrframe |
| laser `cardholder` | 1 | engrcardholder |
| laser `pen` | 1 | engrpen |
| laser `wallet` | 1 | engrwallet |
| laser `puzzle` | 1 | namepuzzle |
| laser `lantern` (`no3d: true`, 3D tab hidden) | 4 | familyfanous, arabesquelantern, mashrabiyalantern, mihrablantern |
| laser `layered` → buildLayered | 0 | (builder exists at preview3d.js line 2709; no product in `src/products.js` has this type) |

Sum: 16+1+1+1+4+8+1+1+2+12+29+2+2+1+1+1+1+6+1+1+1+10+1+6+1+1+1+1+1+1+1+4 = 121.

### Inferences
- Because every shape is generated in code at real size from the product data, the shop already has a "3D model of the customer's own product" for almost every item, at the moment the customer looks at the 3D tab. AR does not need new 3D assets for most products; it needs an **export** of that same scene.
- Garments are the exception: what looks 3D is a photo on a bent card, which in AR would show as a standing cut-out, not a garment on a body.

### Gaps
- Whether admin-made products ("New product from photo" clones of `mug`/`tumbler`, `src/photo-product-routes.js`) or catalogue edits stored in the live shop's data add, hide or change products: that data is not in the repository, so the live shop's real product count may differ from 121.

## 2. The full product list (121 products)

### Takeaway
121 products in 11 categories. Sizes are stored as **inches** for print areas (`side.printWidthIn`, height from the print-area aspect or `size.printHeightCm`), multiplied per size by `size.printScale`; model dimensions are inches (`diameterIn`, `heightIn`, `depthIn`, `outerIn`...); a few sizes carry `cm` arrays (photo prints, fabrics); garments carry `chestCm`. The table below gives the print area per size in cm as computed by the shop's own `printWidthFor()` / `printHeightFor()`.

### Cited Findings
- Catalogue rules: "printArea is the printable rectangle in mockup coordinates and printWidthIn is its physical width in inches; the physical height follows from the rectangle's aspect ratio" — [GH products.js#L10-L21](https://github.com/smah1064/test/blob/a8485530/src/products.js#L10-L21). Categories: apparel, home, accessories, stationery, occasions, school, business, kids, textiles, photos, laser — [GH products.js#L29-L41](https://github.com/smah1064/test/blob/a8485530/src/products.js#L29-L41).
- `printWidthFor(product, side, sizeId)` = `side.printWidthIn × size.printScale`; `printHeightFor` = `size.printHeightCm / 2.54` if given, else `printWidthIn × printArea.h / printArea.w × printScale` — [GH products.js#L4014-L4025](https://github.com/smah1064/test/blob/a8485530/src/products.js#L4014-L4025). The public product JSON adds `printHeightIn` to every side (`publicProduct`) — [GH app.js#L352-L354](https://github.com/smah1064/test/blob/a8485530/src/app.js#L352-L354).
- Garment sizes are chest widths (`APPAREL_SIZES`: S 48 … 3XL 68 cm) and the print stays the same size — [GH products.js#L60-L67](https://github.com/smah1064/test/blob/a8485530/src/products.js#L60-L67).
- Laser, CNC and glass model specs are kept in tables further down (e.g. `engrplaque … model: { type: 'block', depthIn: 0.2, … base: 'wood' }` at line 3542; glasses `glassModel(GLASSES.can16)` at lines 3670-3677) — [GH products.js#L3542-L3546](https://github.com/smah1064/test/blob/a8485530/src/products.js#L3542-L3546), [GH products.js#L3670-L3677](https://github.com/smah1064/test/blob/a8485530/src/products.js#L3670-L3677).
- The table (generated by loading the branch's `src/products.js` in Node; "line" = where the product's `id` is defined; for the 8 glasses, the row of the `GLASSES` table) — [GH src/products.js](https://github.com/smah1064/test/blob/a8485530/src/products.js):

| # | id | name (EN) | category | model type (3D builder) | print area per size (W×H cm, from printWidthFor/printHeightFor) | model dims given in code | line |
|---|---|---|---|---|---|---|---|
| 1 | tshirt | Classic T-Shirt | apparel | card | S…3XL: 30.5×40.6 (2 sides) | photoChestCm 52 | 168 |
| 2 | kidstee | Kids T-Shirt | apparel | card | 2-4…10-12: 22.9×30.5 (2 sides) | photoChestCm 36 | 181 |
| 3 | hoodie | Pullover Hoodie | apparel | card | S…3XL: 26.7×26.7 (2 sides) | photoChestCm 52 | 200 |
| 4 | sweatshirt | Crewneck Sweatshirt | apparel | card | S…3XL: 30.5×40.6 (2 sides) | photoChestCm 52 | 241 |
| 5 | cap | Baseball Cap | apparel | card / shape cap | one: 11.4×8 | — | 270 |
| 6 | mug | Ceramic Mug | home | mug | 11oz: 21.9×8.9; 15oz: 24.6×9.9 | diameter 8.3 cm; height 9.7 cm | 295 |
| 7 | cushion | Throw Pillow | home | pillow | 40: 39.9×39.9; 50: 49.8×49.8 (2 sides) | width 40.6 cm; height 40.6 cm | 309 |
| 8 | poster | Framed Poster | home | frame | 30x40: 30×40; 45x60: 45×59.9 | — | 336 |
| 9 | bottle | Water Bottle | home | bottle | 750: 9.1×11.4 | diameter 7.4 cm; height 25.9 cm | 368 |
| 10 | tote | Canvas Tote Bag | accessories | card | one: 27.9×34.9 (2 sides) | — | 395 |
| 11 | phonecase | Slim Phone Case | accessories | case | iphone16: 7.5×17.9; iphone16pro: 7.5×18; iphone16promax: 8.2×19.6; galaxys25: 7.4×17.7; galaxya55: 8.1×19.4 | — | 416 |
| 12 | mousepad | Mouse Pad | accessories | pad | std: 24×19 | — | 454 |
| 13 | notebook | Spiral Notebook | stationery | notebook | lined/dotted/blank: 14.7×21.1 (2 sides) | — | 475 |
| 14 | polo | Polo Shirt | apparel | card | S…3XL: 10.2×10.2 (2 sides) | photoChestCm 52 | 537 |
| 15 | oversized | Oversized T-Shirt | apparel | card | S…3XL: 35.6×45.7 (2 sides) | photoChestCm 52 | 550 |
| 16 | ziphoodie | Zip Hoodie | apparel | card | S…3XL: 10.2×10.2 (2 sides) | photoChestCm 52 | 563 |
| 17 | denim | Denim Jacket | apparel | card | S…3XL: 27.9×27.9 | photoChestCm 52 | 595 |
| 18 | apron | Kitchen Apron | home | card | one: 25.4×30.5 | — | 624 |
| 19 | onesie | Baby Onesie | apparel | card | 0-3…12-18: 15.2×15.2 | photoChestCm 24 | 648 |
| 20 | kidshoodie | Kids Hoodie | apparel | card | 4-6…10-12: 20.3×20.3 (2 sides) | photoChestCm 38 | 675 |
| 21 | shorts | Jogger Shorts | apparel | card | S…3XL: 10.2×10.2 | photoChestCm 52 | 718 |
| 22 | jersey | Football Jersey | apparel | card | kids…3XL: 27.9×34 (2 sides) | photoChestCm 52 | 754 |
| 23 | magicmug | Magic Mug | home | mug | 11oz: 21.9×8.9 | diameter 8.3 cm; height 9.7 cm | 770 |
| 24 | couplemugs | Couple Mugs (pair) | occasions | mug | 11oz: 21.9×8.9 (2 sides) | diameter 8.3 cm; height 9.7 cm | 780 |
| 25 | tumbler | Travel Tumbler | home | mug | 20oz: 9.1×14.3 | diameter 7.4 cm; height 19.3 cm | 794 |
| 26 | coasters | Coaster Set (4) | home | pad | set4/set6: 10×10 | depth 0.6 cm | 817 |
| 27 | tablecloth | Ramadan Tablecloth | home | card | 140x180: 140×179.9 | — | 830 |
| 28 | prayermat | Personalised Prayer Mat | occasions | pad | 65x115: 65×114.9 | depth 0.8 cm | 840 |
| 29 | eidenvelopes | Eid Money Envelopes | occasions | block | 10/25/50: 9×16.5 | depth 0.1 cm | 859 |
| 30 | greetingcard | Greeting Card | occasions | foldcard | A6: 10.5×14.8; A5: 14.8×20.9 | — | 873 |
| 31 | invitations | Invitation Cards | occasions | block | 13x18: 13×18.2 (2 sides) | depth 0.1 cm | 887 |
| 32 | plaque | Acrylic Photo Plaque | occasions | block | 13x18: 13×18; 18x25: 18×25; 30x40: 28.9×40.1; 40x60: 43.3×60.1 | depth 0.5 cm | 908 |
| 33 | sign | Welcome Sign | occasions | block | A2: 42×59.4; A1: 59.4×84.1 | depth 0.5 cm | 934 |
| 34 | deskmat | Desk Mat XL | accessories | pad | 80x35: 80×35.1 | depth 0.3 cm | 955 |
| 35 | keychain | Acrylic Keychain | accessories | block | 1/5/10: 3.6×4.8 | depth 0.5 cm | 965 |
| 36 | stickersheet | Sticker Sheet | school | pad | A5: 14.8×20.9; A4: 21×29.7 | depth 0.1 cm | 987 |
| 37 | namelabels | School Name Labels | school | pad | 40/80: 5.5×4 | depth 0.1 cm | 1000 |
| 38 | lunchbag | Kids Lunch Bag | school | card / shape softbox | one: 20.3×20.9 | depth 15 cm | 1013 |
| 39 | pencilcase | Pencil Case | school | card / shape pouch | one: 20×12.1 | depth 5.6 cm | 1031 |
| 40 | bizcards | Business Cards | business | block | 100…1000: 9×5.5 (2 sides) | depth 0.1 cm | 1069 |
| 41 | flyers | Flyers | business | block | A5-100/A5-500/A5-1000: 14.8×20.9; A4-100/A4-500: 21×29.7 (2 sides) | depth 0.1 cm | 1096 |
| 42 | letterhead | Letterhead Paper | business | pad | 100/250/500: 21×29.7 | depth 0.1 cm | 1111 |
| 43 | dlenvelopes | Company Envelopes (DL) | business | block | 100/250/500: 22×11 | depth 0.1 cm | 1121 |
| 44 | logostickers | Round Logo Stickers | business | pad | 100…1000: 5×5 | depth 0.1 cm | 1131 |
| 45 | rollup | Roll-up Banner | business | block | 85x200: 85×200 | depth 0.1 cm | 1141 |
| 46 | paperbags | Paper Shopping Bags | business | card | 50/100/250: 19.1×21.1 | depth 9.9 cm | 1159 |
| 47 | invoicebook | Invoice / Receipt Book | business | block | 1/5/10: 14.8×20.9 | depth 1.5 cm | 1177 |
| 48 | idcards | Employee ID Cards | business | block | 1/10/25: 5.4×8.6 (2 sides) | depth 0.1 cm | 1190 |
| 49 | certificates | Certificates | business | block | A4: 29.7×21; A3: 42×29.7 | depth 0.1 cm | 1204 |
| 50 | storybook | Story Book: My Space Adventure | kids | block | soft/hard: 20.3×20.3 | depth 0.6 cm | 1228 |
| 51 | coloringbook | Colouring Book with My Photo | kids | block | soft/hard: 20.3×20.3 | depth 0.5 cm | 1243 |
| 52 | photoprints | Photo Prints | photos | block | 10x15…20x30: 10×12.7 | depth 0 cm; size.cm: 10x15=10×15 cm, 13x18=13×18 cm, 15x20=15×20 cm, 20x30=20×30 cm | 1269 |
| 53 | canvas | Canvas Print (portrait) | home | canvas | 30x45: 30×45; 40x60: 40×60; 60x90: 60×90 | depth 4 cm | 1328 |
| 54 | canvaswide | Canvas Print (landscape) | home | canvas | 30x45: 45×30; 40x60: 60×40; 60x90: 90×60 | depth 4 cm | 1343 |
| 55 | fabric | Printed Fabric by the Metre | textiles | cloth | 1m…10m: 30×30 | size.cm: 1m=145×100 cm, 2m=145×200 cm, 3m=145×300 cm, 5m=145×500 cm, 10m=145×1000 cm | 1421 |
| 56 | upholstery | Upholstery Fabric by the Metre | textiles | cloth | 1m…10m: 30×30 | size.cm: 1m=140×100 cm, 2m=140×200 cm, 3m=140×300 cm, 5m=140×500 cm, 10m=140×1000 cm | 1439 |
| 57 | bedsheet | Printed Bed Sheet | textiles | cloth | single/double/king: 30×30 | size.cm: single=160×260 cm, double=240×260 cm, king=270×280 cm | 1456 |
| 58 | duvetcover | Printed Duvet Cover | textiles | cloth | single/double/king: 30×30 | size.cm: single=140×200 cm, double=200×200 cm, king=220×240 cm | 1474 |
| 59 | curtains | Printed Curtains (pair) | textiles | cloth | 140x250/140x270/200x270: 30×30 | size.cm: 140x250=280×250 cm, 140x270=280×270 cm, 200x270=400×270 cm | 1492 |
| 60 | engrplaque | Engraved Acrylic Plaque | laser | block (laser builder) | 13x18: 13×18; 18x25: 18×25 | depth 0.5 cm | 1530 |
| 61 | engrcoasters | Engraved Coasters | laser | pad (laser builder) | set4/set6: 10×10 | depth 0.5 cm | 1552 |
| 62 | engrtray | Engraved Engagement Tray | laser | tray (laser builder) | 35x25: 25×15; 45x32: 32.1×19.3 | outer 35.1×25 cm; rim 3.6 cm; wall 1 cm | 1577 |
| 63 | engrframe | Engraved Wooden Photo Frame | laser | frame (laser builder) | 13x18: 19×8.1; 20x25: 29.2×12.5 | outer 22×29 cm; window 13×18 cm; windowTop 2.3 cm; depth 1.5 cm | 1599 |
| 64 | engrcardholder | Engraved Leather Card Holder | laser | cardholder (laser builder) | one: 6×3.5 | outer 10×7 cm; depth 0.5 cm | 1621 |
| 65 | caketopper | Cake Topper with a Name | laser | cutout (laser builder) | 15: 15×12; 20: 20×16 | depth 0.3 cm | 1644 |
| 66 | weddingsign | Engraved Wedding Welcome Sign | laser | block / shape arch (laser builder) | 40x60: 40×60; 50x75: 50×75 | depth 0.5 cm | 1673 |
| 67 | doorsign | Door Name Sign | laser | block (laser builder) | 30x15: 30×15; 40x20: 40×20 | depth 0.6 cm | 1699 |
| 68 | ramadandecor | Ramadan Decoration with a Name | laser | cutout (laser builder) | 25: 25×25; 35: 35×35 | depth 0.3 cm | 1721 |
| 69 | namepuzzle | Kids’ Wooden Name Puzzle | laser | puzzle (laser builder) | 30x10: 30×10; 45x15: 45×15 | depth 0.9 cm | 1747 |
| 70 | engrpen | Engraved Pen | laser | pen (laser builder) | 1…50: 4.5×0.6 | length 14.2 cm; diameter 1.1 cm | 1775 |
| 71 | engrwallet | Engraved Leather Wallet | laser | wallet (laser builder) | 1/5/10: 7×4 | outer 11×9 cm; depth 1.1 cm | 1808 |
| 72 | postcards | Postcards & Thank-you Cards | occasions | block | 1…500: 10×15 (2 sides) | depth 0.1 cm | 2118 |
| 73 | foldedcards | Folded Cards Printed Inside (packs) | occasions | foldcard | 1…100: 10.5×14.8 (2 sides) | — | 2134 |
| 74 | giftvouchers | Gift Vouchers | business | block | 1…250: 21×10 (2 sides) | depth 0.1 cm | 2172 |
| 75 | bookmarks | Bookmarks | stationery | bookmark | 1…250: 5×15 (2 sides) | depth 0.1 cm | 2193 |
| 76 | brochures | Tri-fold Brochures | business | block | 1…1000: 29.7×21 (2 sides) | depth 0.1 cm | 2212 |
| 77 | menus | Restaurant & Café Menus | business | block | A4-1…A4-50: 21×29.7; A3-1/A3-10/A3-25: 29.7×42 (2 sides) | depth 0.1 cm | 2234 |
| 78 | notepads | Notepads (50 sheets) | stationery | pad | A6-1/A6-5/A6-10: 10.5×14.8; A5-1/A5-5/A5-10: 14.8×21 | depth 0.6 cm | 2255 |
| 79 | folders | Presentation Folders | business | block | 1…250: 44×31 | depth 0.1 cm | 2268 |
| 80 | booklets | Booklets & Catalogues (A5, stapled) | business | block | 8-1…32-100: 14.8×21 (32 sides) | depth 0.3 cm | 2287 |
| 81 | labels | Product Labels | business | pad | 50x30-100…50x30-1000: 5×3; 75x45-100/75x45-250/75x45-500: 7.5×4.5; 100x60-100/100x60-250/100x60-500: 10×6 | depth 0.1 cm | 2327 |
| 82 | wrappingpaper | Custom Wrapping Paper | occasions | cloth | 5…50: 30×30 | size.cm: 5=50×70 cm, 10=50×70 cm, 25=50×70 cm, 50=50×70 cm | 2357 |
| 83 | windowstickers | Window & Glass Stickers | business | pad | 20: 20×20; 30: 30×30; 50: 50×50; 70: 70×70 | depth 0.1 cm | 2385 |
| 84 | calendar | Wall Calendar (A3) | home | wallcal | 1…100: 29.7×42 | depth 0.2 cm | 2408 |
| 85 | deskcalendar | Desk Calendar (tent) | home | deskcal | 1…100: 10.5×14.8 | depth 0.1 cm | 2421 |
| 86 | photobook | Photo Album with Your Cover | photos | block | 100: 20×25; 200: 24×30 | depth 3 cm | 2434 |
| 87 | magnets | Fridge Magnets | home | block | 60x90-1/60x90-100: 6×9; 80x120-1/80x120-100: 8×12; 100x150-1/100x150-100: 10×15 | depth 0.1 cm | 2446 |
| 88 | banners | Vinyl Banners with Eyelets | business | banner | 100x50: 100×50; 150x75: 150×75; 200x100: 200×100 | depth 0.1 cm | 2473 |
| 89 | tablenumbers | Table Numbers (tent cards) | occasions | tent | 15x10: 15×10 (2 sides) | depth 0.1 cm | 2489 |
| 90 | placecards | Place Cards (tent) | occasions | tent | 9x5: 9×5 (2 sides) | depth 0.1 cm | 2505 |
| 91 | calligraphy | Layered Calligraphy Wall Art | home | block (laser builder) | 40: 40×40; 50: 50×50 | depth 1.8 cm | 2539 |
| 92 | villasign | Villa & House Sign | home | block (laser builder) | 40x30: 40×30; 50x35: 50×37.5 | depth 1.8 cm | 2567 |
| 93 | acrylicnameplate | Acrylic Desk Nameplate | business | block | 20x7: 20×7; 25x8: 25×8.8 | depth 1.5 cm | 2595 |
| 94 | woodnameplate | Wooden Desk Nameplate | business | block (laser builder) | 20x6: 20×6; 25x7: 25×7.5 | depth 2 cm | 2626 |
| 95 | shield | Acrylic Honour Shield | business | block | 15x20: 16×20; 20x25: 20×25; 25x30: 24×30 | depth 1 cm | 2661 |
| 96 | quranbox | Quran Gift Box with a Printed Lid | occasions | block | 20x28: 20×28; 25x35: 25×35 | depth 6.1 cm | 2704 |
| 97 | nameart | Arabic Name Art on a Plate | home | cutout (laser builder) | 40x20: 40×20; 60x30: 60×30; 80x40: 80×40; 100x50: 100×50 | depth 0.3 cm | 2729 |
| 98 | rehal | Personalised Quran Stand | occasions | block (laser builder) | 30: 12×6 | depth 0.8 cm | 2762 |
| 99 | glassaward | Crystal Glass Award | business | block | 15: 10×15; 20: 13.3×20; 25: 16.7×25 | depth 1.9 cm | 2784 |
| 100 | qrstand | Acrylic Menu & QR Table Stand | business | block | 1…20: 10.5×14.8 | depth 0.3 cm | 2807 |
| 101 | favourtags | Acrylic Favour Tags | occasions | block | 25/50/100: 5×5 | depth 0.3 cm | 2825 |
| 102 | uvdtf | UV DTF Sticker Sheet | school | pad | A5: 14.8×20.9; A4: 21×29.7; A3: 29.7×42 | depth 0.1 cm | 2847 |
| 103 | eventletters | Giant Event Letters | occasions | cutout (laser builder) | 60: 150×60; 90: 225×90 | depth 2 cm | 2864 |
| 104 | calligraphypanel | Tall Calligraphy Wall Panel | home | block (laser builder) | 40x80: 40×80; 60x120: 60×120 | depth 1.8 cm | 2920 |
| 105 | doorhanger | Round Door Hanger with a Name | home | block (laser builder) | 30: 30×30; 40: 40×40 | depth 0.6 cm | 2948 |
| 106 | keyholder | Key Holder with a Family Name | home | block (laser builder) | 30x12: 30×12; 45x18: 45×18 | depth 1.2 cm | 2977 |
| 107 | ramadanlight | Ramadan Tea-Light Scene with a Name | laser | cutout (laser builder) | 25: 25×25; 35: 35×35 | depth 0.4 cm | 3006 |
| 108 | couplestand | Couple Names Stand | laser | cutout (laser builder) | 30: 30×30 | depth 0.4 cm | 3034 |
| 109 | woodinvite | Wooden Wedding Invitation | laser | block (laser builder) | A5-25/A5-50/A5-100: 14.8×21; A4-1: 21×29.8 | depth 0.3 cm | 3059 |
| 110 | familyfanous | Family Fanous | laser | lantern (laser builder) no3d | 30: 6.5×4.5 | — | 3225 |
| 111 | arabesquelantern | Arabesque Arch Lantern | laser | lantern (laser builder) no3d | 30: 6.8×2 | — | 3255 |
| 112 | mashrabiyalantern | Mashrabiya Lantern | laser | lantern (laser builder) no3d | 30: 4.4×3 | — | 3292 |
| 113 | mihrablantern | Mihrab Lantern | laser | lantern (laser builder) no3d | 30: 7×1.6 | — | 3339 |
| 114 | uvwrap16 | UV DTF Wrap for a 16 oz Glass Can | home | mug (lathe) | 16oz: 21.5×11 | diameter 7 cm; height 13 cm | 3474 |
| 115 | uvwrap20 | UV DTF Wrap for a 20 oz Glass Can | home | mug (lathe) | 20oz: 23.1×13 | diameter 7.5 cm; height 15 cm | 3476 |
| 116 | uvwraptumbler | UV DTF Wrap for a 20 oz Glass Tumbler | home | mug (lathe) | 20oz: 23.1×19 | diameter 7.5 cm; height 20 cm | 3478 |
| 117 | uvwraptaper | UV DTF Wrap for a Tapered Glass Cup | home | mug (lathe) | 12oz: 25.3×9 | diameter 8.5 cm; height 12 cm | 3480 |
| 118 | glasscan16 | Glass Can 16 oz with Bamboo Lid & Straw | home | mug (lathe) | 16oz: 21.5×11 | diameter 7 cm; height 13 cm | 3484 |
| 119 | glasscan20 | Glass Can 20 oz with Bamboo Lid & Straw | home | mug (lathe) | 20oz: 23.1×13 | diameter 7.5 cm; height 15 cm | 3486 |
| 120 | glasstumbler20 | Glass Tumbler 20 oz with Lid & Straw | home | mug (lathe) | 20oz: 23.1×19 | diameter 7.5 cm; height 20 cm | 3488 |
| 121 | glasstaper | Tapered Glass Cup 12 oz | home | mug (lathe) | 12oz: 25.3×9 | diameter 8.5 cm; height 12 cm | 3490 |

- Counted by `category` (computed from the branch catalogue in Node): apparel 13, home 28 (incl. the 8 glasses and wraps), accessories 5, stationery 3, occasions 16, school 5, business 23, kids 2, textiles 5, photos 2, laser 19 = 121. (Not every laser/CNC-made product is in the `laser` category: e.g. calligraphy, villasign, doorhanger are `home`.) — [GH src/products.js](https://github.com/smah1064/test/blob/a8485530/src/products.js).

Products sold plain (`blank: true`, no editor): glasscan16, glasscan20, glasstumbler20, glasstaper — [GH products.js#L3484-L3490](https://github.com/smah1064/test/blob/a8485530/src/products.js#L3484-L3490), [GH product.js#L1-L5](https://github.com/smah1064/test/blob/a8485530/public/js/product.js#L1-L5).

### Inferences
- Size data is present for every product, but in mixed forms: inches in the model and print areas, a `printScale` factor per size, `cm` arrays on some sizes, chest cm on garments. An AR export should take its size from the built 3D object (already inches) times 0.0254, corrected by the chosen size where the builder used the standard size (section 3).

### Gaps
- Real outer sizes are not always the print area: e.g. `engrframe` prints a 19×8.1 cm band but the frame is `outerIn [8.66, 11.4]` (22×29 cm); `buildFrame` adds bars `max(0.8 in, 5% of width)` round the poster's paper; T-shirt real size comes from the photo's px-per-inch, not from a stored garment measurement. For AR the exported object's bounding box (in the 3D scene) is the trustworthy real size, not the print area alone.

## 3. What a WebAR feature needs from the code

### Takeaway
Real-world size is already there (inches throughout; × 0.0254 = metres), but non-laser builders build the **standard size** and show other sizes only by camera distance, so an AR export must rescale by the chosen size. The vendored three.js r160 has **no exporters vendored**; r160's own `GLTFExporter` (GLB, `CanvasTexture` supported) and `USDZExporter` (USDZ for iOS Quick Look, `MeshStandardMaterial`/`MeshPhysicalMaterial` only, textures capped at 1024 px) exist in the r160 tag and would be vendored next to it. `<model-viewer>` can instead take the GLB and generate the USDZ itself, but it bundles its own three.js (or needs the three version it was tested with).

### Cited Findings
- Units: "Units are inches" (preview3d.js header) — [GH preview3d.js#L1-L2](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L1-L2); the cap and lathe modules also state "Units are inches, y up" — [GH preview3d-cap.js#L8-L10](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d-cap.js#L8-L10).
- Size per chosen size, two paths in the code today:
  - Laser builders and canvases use the real size at the chosen size: `printSize(side, t)` = trimmed rect ÷ `rects.u` ("The print area's real size in inches at the chosen size (k: how much bigger than the standard size)") — [GH preview3d.js#L1298-L1305](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L1298-L1305); `buildCanvas` uses `U = t.rects.u || r.w / side.printWidthIn // mockup units per inch at this size` — [GH preview3d.js#L542-L550](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L542-L550). The editor's sized side multiplies `printWidthIn` by `size.printScale` ("Sizes that print bigger or smaller (posters, cards, signs): same drawing area, different inches") — [GH editor.js#L553-L562](https://github.com/smah1064/test/blob/a8485530/public/js/editor.js#L553-L562).
  - Other builders read `product.sides[0].printWidthIn` / `printHeightIn` of the product as served (the standard size): e.g. `buildFrame`, `buildPad`, `buildBlock`, `buildFoldCard` — [GH preview3d.js#L167-L170](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L167-L170), [GH preview3d.js#L242-L247](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L242-L247). Smaller sizes are shown by `viewScale` ("A smaller size of the product (viewScale < 1) stays as far away as the biggest one: it looks smaller"; never below 0.6, owner 26 Nov) — [GH preview3d.js#L2992-L2996](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L2992-L2996); `POD.sizeView` = `size.printScale / max printScale` (or chest ratio for garments) — [GH common.js#L1409-L1421](https://github.com/smah1064/test/blob/a8485530/public/js/common.js#L1409-L1421). Example (computed with the branch's functions): `poster` base side is 45×60 cm while its first size is 30×40 cm (`printScale 0.6667`); `sign` base A2 42×59.4 cm, A1 59.4×84.1 cm; `plaque` 13×18 up to 43.3×60.1 cm; `banners` 100×50 up to 200×100 cm.
  - The editor's call `POD_PREVIEW.open({ product: shown, color, sides, startSide, viewScale, flip })` passes no `sizeId` — [GH editor.js#L8520](https://github.com/smah1064/test/blob/a8485530/public/js/editor.js#L8520); the ready-design page passes `sizeId` only for layered products — [GH design.js#L586](https://github.com/smah1064/test/blob/a8485530/public/js/design.js#L586).
- Presentation poses are baked into the objects: e.g. `g.rotation.y = -0.35` on the mug (line 130), `mesh.rotation.x = -1.05` on pads, tilted towards the camera (line 197), `rotation.y = -0.3` on blocks (lines 274, 278, 292), `g.rotation.y = d * 0.62; g.rotation.x = 0.22` on the fold card (lines 654-655) — [GH preview3d.js#L130](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L130), [GH preview3d.js#L197](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L197), [GH preview3d.js#L654-L655](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L654-L655). The scene also holds lights, an environment map and a `MeshBasicMaterial` contact-shadow plane — [GH preview3d.js#L2863-L2876](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L2863-L2876).
- three.js r160 `GLTFExporter` (examples/jsm/exporters/GLTFExporter.js at tag r160): public `parse(input, onDone, onError, options)` and `parseAsync(input, options)`; defaults `binary: false, onlyVisible: true, maxTextureSize: Infinity, trs: false`; canvas images are drawn to a canvas and, in binary mode, written with `toBlob`; WebP becomes PNG; writes `KHR_materials_transmission`, `_volume`, `_ior`, `_specular`, `_clearcoat`, `_iridescence`, `_sheen`, `_anisotropy`, `_emissive_strength`, `KHR_materials_unlit`, `KHR_lights_punctual`, `EXT_materials_bump`, `EXT_mesh_gpu_instancing`, `KHR_texture_transform`, `KHR_mesh_quantization`; a multi-material mesh needs geometry groups (each group becomes a primitive) else it is skipped; imports `decompress` from `../utils/TextureUtils.js` — [three.js r160 GLTFExporter.js](https://raw.githubusercontent.com/mrdoob/three.js/r160/examples/jsm/exporters/GLTFExporter.js). Current docs: "binary: Export in binary (.glb) format, returning an ArrayBuffer" — [three.js docs GLTFExporter (Context7)](https://github.com/mrdoob/three.js/blob/dev/docs/pages/GLTFExporter.html).
- three.js r160 `USDZExporter` (tag r160): only `async parse(scene, options = {})` (no `parseAsync` in r160; current docs show `parseAsync` and a `maxTextureSize` option, so the API changed after r160); returns `zipSync(files, { level: 0 })` via `../libs/fflate.module.js`; defaults `quickLookCompatible: false`, `ar.anchoring.type: 'plane'`, `ar.planeAnchoring.alignment: 'horizontal'`; textures downscaled to 1024 px on the longer side (hard-coded); exports only `MeshStandardMaterial` and subclasses (`MeshPhysicalMaterial` adds clearcoat, clearcoatRoughness, ior), any other material is skipped with "Unsupported material type (USDZ only supports MeshStandardMaterial)"; texture images must be `HTMLImageElement`, `HTMLCanvasElement`, `OffscreenCanvas` or `ImageBitmap` (so `CanvasTexture` works); maps: map, emissive, normal, AO, roughness, metalness, alpha — [three.js r160 USDZExporter.js](https://raw.githubusercontent.com/mrdoob/three.js/r160/examples/jsm/exporters/USDZExporter.js); current API — [three.js docs USDZExporter (Context7)](https://github.com/mrdoob/three.js/blob/dev/docs/pages/USDZExporter.html).
- `<model-viewer>`: `ar-modes` default "webxr scene-viewer quick-look"; "Including quick-look here without an ios-src (our default) will generate a USDZ on the fly rather than downloading a separate ios-src file"; "USDZ generation is not perfect, for instance animations are not yet supported" — [modelviewer.dev docs](https://modelviewer.dev/docs/). `ar-scale="fixed"` "prevent[s] the user from scaling the object in AR, applying to all three AR modes"; `ar-placement` "defaults to floor, but using wall gives a different AR placement experience"; "WebXR mode requires the page be served on HTTPS and if enclosed in an iframe, that iframe must allow your origin the xr-spatial-tracking policy"; the AR button "will only be visible on AR-capable devices"; DOM overlays work only in WebXR, not in Scene Viewer or Quick Look ("native apps") — [modelviewer.dev AR examples](https://modelviewer.dev/examples/augmentedreality/).
- `<model-viewer>` and three.js versions: "three.js is a peer dependency … `<model-viewer>` requires the version of three.js we test on … We strongly recommend you keep your three.js version locked to `<model-viewer>`'s" — [model-viewer README](https://github.com/google/model-viewer/blob/master/packages/model-viewer/README.md); "three.js is contained in the model-viewer bundle" (the standard `model-viewer.min.js`), and add-ons use "the module version of `<model-viewer>`" with an import map for three — [modelviewer.dev scenegraph example](https://modelviewer.dev/examples/scenegraph/), [modelviewer.dev postprocessing](https://modelviewer.dev/examples/postprocessing/).
- The page's design textures are big: the design layer is exported at 3× the 500×600 mockup space (`exportDesignLayer(3)`), faces are drawn at 1,400–2,048 px wide (`faceCanvas(…, 1600, …)`, mug wrap `canvas(2048, …)`) — [GH editor.js#L8502-L8505](https://github.com/smah1064/test/blob/a8485530/public/js/editor.js#L8502-L8505), [GH preview3d.js#L85](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L85), [GH preview3d.js#L249](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L249).

### Inferences
- Export recipe that fits the code (inferred, not built): after `mount(...).ready`, take `container.__pod3d.scene`'s product object (not the lights, env map or contact shadow), wrap it in a group scaled by **0.0254** (inches → metres, glTF's unit) and by the chosen size's factor where the builder used the standard size (`size.printScale`, or `printWidthFor/printHeightFor`), reset the presentation rotations so the product stands upright (or lies flat for floor items, back to the wall for wall items), then `GLTFExporter.parseAsync(obj, { binary: true, maxTextureSize: 2048 })` → GLB `Blob`, and r160 `USDZExporter.parse(obj, { quickLookCompatible: true })` → USDZ `Blob` for iOS.
- Files to vendor next to `three.module.min.js` from the same r160 tag (to keep versions matched): `examples/jsm/exporters/GLTFExporter.js`, `examples/jsm/exporters/USDZExporter.js`, `examples/jsm/libs/fflate.module.js`, `examples/jsm/utils/TextureUtils.js` (paths as imported by the two exporters). Optionally r160's `examples/jsm/webxr/ARButton.js` for an in-browser WebXR session using the shop's own renderer (not verified with Context7).
- Export fidelity per material: `MeshStandardMaterial` parts (mugs, slabs, frames, canvases, wood/leather looks) export cleanly to both formats; `MeshBasicMaterial` parts are skipped by USDZ (only the contact shadow and some helpers, which should be left out anyway); clear acrylic (`MeshPhysicalMaterial` with transparency/transmission) and the glass lathe will look different in Quick Look/Scene Viewer than in the shop's renderer; `bumpMap` is written as `EXT_materials_bump` (likely ignored by AR viewers); `InstancedMesh` (stitching, cake pearls) is written with `EXT_mesh_gpu_instancing` in GLB but r160's USDZExporter only handles `Mesh`, so instances are probably not expanded (unverified).
- `<model-viewer>` vs own code: `<model-viewer>`'s standard bundle carries its own three.js, so it can sit beside the vendored r160 without a version clash, at the cost of a second copy of three.js on the page; its module build would need the three.js version model-viewer was tested with, which may not be r160 (I did not check which three version a current model-viewer release pins). With `<model-viewer>`, the shop exports only a GLB (blob URL as `src`) and lets it generate the USDZ; with its own code it exports both.
- Generate in the browser: the design textures exist only as canvases in the customer's browser (Fabric.js editor), the 3D scene is built there, and the server has no three.js or WebGL. So GLB/USDZ should be made client-side from the live preview.

### Gaps
- Not checked: whether a `blob:` GLB URL can be opened by Android **Scene Viewer** (an external app). My inference is that it cannot (the intent hands a file URL to another app), so Android would rely on WebXR in Chrome, or the browser would upload the GLB to a short-lived https URL on the shop for Scene Viewer. Needs a device test.
- Not checked: the exact three.js version current `<model-viewer>` releases require, and the size of `model-viewer.min.js`.
- Not checked on devices: USDZ produced by r160 from these builders in iOS Quick Look (scale, upright orientation, colour accuracy without the shop's NoToneMapping).

## 4. Where a "View in your room" / «شوفه في مكانك» button would go, and existing AR code

### Takeaway
Two pages already build the customer's 3D model and are the natural homes: the **editor's live-preview window** (3D tab) and the **ready-design page** (`/design`, its "3D and more views" button). The **product page** (`/product`) has no 3D at all today (a photo and gallery), so AR there would need the preview code added first. No AR, WebXR or `<model-viewer>` code exists anywhere.

### Cited Findings
- Editor: the toolbar button `#preview-open` ("Live preview" / «معاينة حية», cube icon) and the phone footer button `#preview-open-m` open the live-preview window — [GH editor.html#L169-L171](https://github.com/smah1064/test/blob/a8485530/public/editor.html#L169-L171), [GH editor.html#L396-L398](https://github.com/smah1064/test/blob/a8485530/public/editor.html#L396-L398), [GH i18n.js#L1190](https://github.com/smah1064/test/blob/a8485530/public/js/i18n.js#L1190). Its click handler builds the sides' textures and calls `POD_PREVIEW.open(...)` — [GH editor.js#L8431-L8521](https://github.com/smah1064/test/blob/a8485530/public/js/editor.js#L8431-L8521).
- The live-preview window markup (`#pv`): tabs `real`, `model`, `flip`, `3d`, `proof`; body `#pv-body`; footer `#pv-foot` with the hint, the "Auto-rotate" checkbox (`#pv-spin-wrap`, shown only on the 3D tab) and "Save image" (`#pv-download`) — [GH editor.html#L440-L462](https://github.com/smah1064/test/blob/a8485530/public/editor.html#L440-L462); the same window is in `design.html` — [GH design.html#L110-L125](https://github.com/smah1064/test/blob/a8485530/public/design.html#L110-L125). The 3D tab's spin checkbox visibility is set in `show()` (`$('pv-spin-wrap').hidden = tab !== '3d'`) — [GH preview.js#L951](https://github.com/smah1064/test/blob/a8485530/public/js/preview.js#L951). Texts: `pv.3d` "3D" / «ثلاثي الأبعاد», `pv.drag`, `pv.no3d` "3D preview isn't supported on this device." — [GH i18n.js#L1194-L1228](https://github.com/smah1064/test/blob/a8485530/public/js/i18n.js#L1194-L1228).
- Ready-design page (`/design?id=…`, "pick the product, colour and size, see it on the real photo, and add it to the cart without opening the editor"): button `#dp-preview` with the cube icon and text `design.preview3d` "3D and more views" / «معاينة ثلاثية الأبعاد», hidden for `no3d` products, opens the same window with the chosen size's `viewScale` — [GH design.js#L1-L2](https://github.com/smah1064/test/blob/a8485530/public/js/design.js#L1-L2), [GH design.html#L75-L78](https://github.com/smah1064/test/blob/a8485530/public/design.html#L75-L78), [GH design.js#L475](https://github.com/smah1064/test/blob/a8485530/public/js/design.js#L475), [GH design.js#L582-L587](https://github.com/smah1064/test/blob/a8485530/public/js/design.js#L582-L587), [GH i18n.js#L776](https://github.com/smah1064/test/blob/a8485530/public/js/i18n.js#L776).
- Product page: `#pp-img` photo in `.pp-photo` with `#pp-edit-this`, `#pp-gallery`, then the choices `#pp-choices` (start from scratch `#pp-scratch`, ready designs…) — [GH product.html#L73-L120](https://github.com/smah1064/test/blob/a8485530/public/product.html#L73-L119). It loads Fabric, `design-render.js` (places a ready design on any product without the editor and makes "the design layer for the live previews") and `product.js`, but not `preview.js`, `preview3d.js` or an import map — [GH product.html#L135-L154](https://github.com/smah1064/test/blob/a8485530/public/product.html#L135-L154), [GH design-render.js#L1-L5](https://github.com/smah1064/test/blob/a8485530/public/js/design-render.js#L1-L5). The photo is the lifestyle photo first (`public/img/lifestyle/index.json`) — [GH product.js#L158-L216](https://github.com/smah1064/test/blob/a8485530/public/js/product.js#L158-L216).
- The share/view page (`/view?id=…`) is view-only (no 3D window) — [GH view-page.js#L1-L6](https://github.com/smah1064/test/blob/a8485530/public/js/view-page.js#L1-L6).
- No existing AR code (see section 1: the `git grep` for model-viewer / WebXR / Quick Look / USDZ / exporters found nothing).

### Inferences
- Editor: an AR button inside the live-preview window's footer (`#pv-foot`, next to "Save image"), shown only on the 3D tab and only on AR-capable phones, reuses the scene already mounted (`three` handle / `__pod3d.scene`) with the customer's own design — the cheapest place. A second entry could sit next to `#preview-open-m` on phones.
- Ready-design page: the same window opens from `#dp-preview`, so the same AR button works there with a ready design at the chosen size and colour.
- Product page: an AR button would need the import map, `preview.js`/`preview3d.js`, and a texture (the lifestyle photo's ready design via `design-render.js`, or a plain product) — more work; better as a later step.

### Gaps
- Exact wording, icon and placement are the UI/UX account's to design (see section 6); the names «شوفه في مكانك» / "View in your room" are from the request, not from the code.

## 5. Hosting: static files, caching, compression, MIME types, where files are made

### Takeaway
Static files are served by Express's `express.static` with custom `Cache-Control`; no compression middleware; Express 5's `mime-types` already maps `.glb` and `.usdz`. Strict CSP (`script-src 'self'`) means any AR library must be **vendored** under `/vendor`, not loaded from a CDN. Generated GLB/USDZ belong in the browser as `blob:` URLs (already allowed by CSP); only a Scene Viewer fallback would need a server upload route.

### Cited Findings
- Server entry: `server.js` calls `createApp(...)` from `src/app.js` and listens on `PORT` — [GH server.js](https://github.com/smah1064/test/blob/a8485530/server.js).
- Static serving: `app.use('/fonts', express.static(..., { maxAge: '30d', immutable: true }))` — [GH app.js#L12500](https://github.com/smah1064/test/blob/a8485530/src/app.js#L12500); the main `express.static(publicDir, { extensions: ['html'], setHeaders })` sets JS/CSS to `public, max-age=31536000, immutable` when the URL has `?v=` and `no-cache` otherwise ("unversioned ones (ES module imports) revalidate"), `/mockups/` to `public, max-age=3600, no-transform` ("The photo and its mask must arrive exactly as stored (no CDN resizing or recompression)"), `/img/art/` and the OG picture `public, max-age=3600, no-transform` (the hosting's CDN shrank a 3598 px design to 800 px, owner 26 Nov); everything else gets Express's defaults — [GH app.js#L12679-L12695](https://github.com/smah1064/test/blob/a8485530/src/app.js#L12679-L12695).
- Compression: no `compression` middleware; the only gzip is a hand-rolled one for admin JSON over 4 KB — [GH app.js#L885-L900](https://github.com/smah1064/test/blob/a8485530/src/app.js#L885-L900).
- MIME: the lockfile pins `mime-types 3.0.2` / `mime-db 1.54.0`, used by `send 1.2.1` / `serve-static 2.2.1` — [GH package-lock.json#L1638-L1650](https://github.com/smah1064/test/blob/a8485530/package-lock.json#L1638-L1650). Checked against the (older) `mime-db 1.52.0` in the local `node_modules`: `glb → model/gltf-binary` (compressible), `gltf → model/gltf+json`, `usdz → model/vnd.usdz+zip` (not compressible) — [mime-db db.json (jshttp/mime-db)](https://github.com/jshttp/mime-db/blob/master/db.json).
- Security headers on every response: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-site`, and `Permissions-Policy: camera=() …` on shop pages (`camera=(self)` only on `/admin`, for the warehouse QR scanner); `xr-spatial-tracking` is not listed — [GH security.js#L67-L87](https://github.com/smah1064/test/blob/a8485530/src/security.js#L67-L87).
- Page CSP: `default-src 'self'; script-src 'self' <hashes of inline scripts, incl. import maps>; img-src 'self' data: blob:; connect-src 'self' data: blob:; worker-src 'self' blob:; media-src 'self' blob:; object-src 'none'; frame-ancestors 'none'` — [GH security.js#L16-L44](https://github.com/smah1064/test/blob/a8485530/src/security.js#L16-L44). Third-party libraries are vendored (`public/vendor/fabric-5.3.0.min.js`, `jsQR-1.4.0.js`, `qrcode-generator-1.4.4.js`, `three/…`) — [GH public/vendor](https://github.com/smah1064/test/tree/a8485530/public/vendor).
- Service worker: steps in only for page navigations when offline; "every other request (files, the shop's answers) goes to the network as if the worker weren't there" — [GH sw.js#L1-L45](https://github.com/smah1064/test/blob/a8485530/public/sw.js#L1-L45).
- An existing pattern for "browser makes a picture, server answers": the proof tab POSTs a PNG to `/api/proof` — [GH preview.js#L999-L1013](https://github.com/smah1064/test/blob/a8485530/public/js/preview.js#L999-L1013); share links store per-side PNGs on the server (`shareFile(sh.id, `${sd.id}.png`)`) — [GH app.js#L3133-L3134](https://github.com/smah1064/test/blob/a8485530/src/app.js#L3133-L3134).
- Hosting is Hostinger (Node.js app, domain ebda3.me, repository smah1064/test), deployed after each push to `ccr-ca2b0d23-u6zfx5` — [GH CLAUDE.md](https://github.com/smah1064/test/blob/a8485530/CLAUDE.md).

### Inferences
- No MIME work is needed for `.glb`/`.usdz` static files (mime-db already knows them; the 1.54 lock version should too — inferred, I only checked 1.52). If pre-made models are ever stored (e.g. the plain glasses), put them under `/mockups/` or another `no-transform` path so the CDN cannot alter them; generated per-customer files never touch the static server (blob URLs).
- A vendored `<model-viewer>` or the r160 exporters fit the CSP as-is (`script-src 'self'`, `blob:` allowed in `img-src`/`connect-src`/`worker-src`). Loading `<model-viewer>` from a CDN would be blocked by the CSP.
- `Permissions-Policy: camera=()` should not affect Quick Look or Scene Viewer (native apps). Whether it blocks Chrome's in-page WebXR `immersive-ar` session is unverified (WebXR uses its own `xr-spatial-tracking` feature, default `self`); needs a device test, and possibly adding `xr-spatial-tracking=(self)` explicitly.
- A Scene Viewer fallback (if `blob:` does not work there) would need a small upload route like `/api/proof` that keeps the GLB for a few minutes at an https URL, with the same rate limits as the other upload routes.

### Gaps
- Whether Hostinger's CDN compresses or rewrites `model/*` responses: not visible in the code.

## 6. Owner's rules in CLAUDE.md that apply

### Takeaway
AR is a new customer-facing feature: it needs a picture approved through a `[DESIGN] <feature>` issue to the UI/UX account first, then the main chat writes all the code; Context7 before any library code; no paid credits without the owner's per-batch approval; ask before sending anything to the main chat. No AR issue exists yet.

### Cited Findings
- "Show a picture first, code only after approval … For anything new he will see (a feature, a screen, a change to how something looks or works): study it, then show him a picture or mock-up … and wait for his yes before writing the code" (owner, 30 Nov 2026) — [GH CLAUDE.md](https://github.com/smah1064/test/blob/a8485530/CLAUDE.md).
- "UI/UX on its own (third) Claude account (owner's decision, 4 Dec 2026)": every new feature's picture comes from the UI/UX account; "Other chats ask for it with a `[DESIGN] <feature>` issue and wait for the approved design there"; "All code stays with the main chat: the UI/UX account delivers approved HTML designs and specs, never edits `src/` or `public/`" — [GH CLAUDE.md](https://github.com/smah1064/test/blob/a8485530/CLAUDE.md), [GH docs/handoff/uiux.md#L65-L81](https://github.com/smah1064/test/blob/a8485530/docs/handoff/uiux.md#L65-L81).
- "Parallel helpers … Keep changes to the shared big files (`src/app.js`, `public/js/editor.js`) in the main session" — [GH CLAUDE.md](https://github.com/smah1064/test/blob/a8485530/CLAUDE.md). (AR would touch `public/js/preview.js`, `public/js/preview3d.js`, `public/editor.html`, `public/design.html`, `public/vendor/three/`, maybe `src/security.js` and `src/app.js`.)
- "Context7 for library documentation (owner's setup, 3 Dec 2026) … Before writing or fixing code that depends on how a library … works … check its current documentation with Context7 … for the version in package.json (or the vendored file)" — [GH CLAUDE.md](https://github.com/smah1064/test/blob/a8485530/CLAUDE.md). The vendored three.js is r160 (Context7 has no r160-specific index; it served current docs, which differ from r160 for `USDZExporter`).
- "Credits: always ask first (owner's rule, 28 Nov 2026) … Before spending any paid credits (Creative Claw, Higgsfield or any other paid service), tell the owner what you want to make, how many items, and the estimated credits … then wait for the owner's approval" — [GH CLAUDE.md](https://github.com/smah1064/test/blob/a8485530/CLAUDE.md). (Relevant if anyone thought of AI image-to-3D tools for garment meshes, e.g. Creative Claw `image_to_3d` or Higgsfield `generate_3d` listed in this session's tools: these are paid.)
- "Ask the owner before sending anything to the main chat (owner's general rule, 28 Nov 2026)" — [GH CLAUDE.md](https://github.com/smah1064/test/blob/a8485530/CLAUDE.md).
- "One answer per decision across chats … Before asking him anything, check the issue's comments and this file for an answer he already gave" — [GH CLAUDE.md](https://github.com/smah1064/test/blob/a8485530/CLAUDE.md). A GitHub issue search (`gh api search/issues`, repo smah1064/test, `is:issue`) found no issue with "AR" in the title; the newest related design issues are #306 "[DESIGN] 3D raised gloss («لمعة بارزة 3D») … (owner's request, 5 Dec)" and #307/#319 its [MERGE] — [GitHub issue #306](https://github.com/smah1064/test/issues/306).
- "Marvel license … keep the art itself unchanged (no stretching or recolouring) and keep the © lines printed on it" — [GH CLAUDE.md](https://github.com/smah1064/test/blob/a8485530/CLAUDE.md).
- "Start the Hostinger deploy after each push … (only after all tests passed)" — [GH CLAUDE.md](https://github.com/smah1064/test/blob/a8485530/CLAUDE.md).
- Tests: the suite is `node --test test/*.test.js` and `test/e2e/*.e2e.js` — [GH package.json](https://github.com/smah1064/test/blob/a8485530/package.json).

### Inferences
- Order of work under these rules: (1) this study → (2) a `[DESIGN] «شوفه في مكانك» / View in your room` issue (with the owner's request, the product list and the button places) for the UI/UX account → (3) owner approves the picture → (4) main chat vendors the r160 exporters (or model-viewer) after checking Context7, builds, tests, deploys. Posting the issue or anything to the main chat needs the owner's OK first.
- Licensed (Marvel) designs shown in AR are the same artwork on the same product, so no new rights question arises; the texture must not be stretched (the exporter keeps the same UVs).
- Real garment meshes (for a T-shirt "on a body" in AR) would need either purchased/made 3D assets or paid AI 3D generation: both are owner decisions (paid credits rule).

### Gaps
- Whether the owner has already said which products he means by "some of the products": not found in CLAUDE.md or in issue titles (issue comments not searched).

## 7. Ranking the product families for AR, and the first products

### Takeaway
Easiest are flat wall and floor pieces (one textured slab or plane at a known size); next rigid table-top blocks and boxes; then cylinders (mugs, glasses: already real 3D); soft goods (cushion, bags, cap) next; garments on a body are hardest (no garment mesh exists). Recommended first 15: **poster, canvas, canvaswide, calligraphy, calligraphypanel, nameart, villasign, doorsign, doorhanger, sign, weddingsign, banners, calendar, prayermat, mug**.

### Cited Findings
- Wall/floor items are built as slabs/planes at their print size: `buildFrame` (paper plane + bars), `buildCanvas` (box with wrapped edges), `buildPad` (`slab` with `depthIn`, prayermat `depthIn 0.3`, 65×115 cm), `buildBanner`, `buildWallCal`, laser `laserBlock`/`raisedBlock` with `placeBoard` (rope `doorhanger`, hooks `keyholder`, easel `weddingsign`) — [GH preview3d.js#L167-L203](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L167-L203), [GH preview3d.js#L396-L463](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L396-L463), [GH preview3d.js#L1470-L1541](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L1470-L1541).
- Real-size data for these (from the table in section 2): poster 30×40 / 45×60 cm; canvas 30×45, 40×60, 60×90 cm × 4 cm deep (`depthIn 1.575`); calligraphy 40 / 50 cm square, 1.8 cm deep with 0.5 cm raised letters; calligraphypanel 40×80 / 60×120 cm; nameart 40×20 up to 100×50 cm; villasign 40×30 / 50×35 cm; doorsign 30×15 / 40×20 cm; doorhanger 30 / 40 cm round; sign A2 / A1; weddingsign 40×60 / 50×75 cm arch on an easel; banners 100×50 up to 200×100 cm; calendar A3; prayermat 65×115 cm; mug 8.3 cm Ø × 9.7 cm (11 oz), wrap 21.9×8.9 cm — [GH src/products.js](https://github.com/smah1064/test/blob/a8485530/src/products.js).
- Mug: cylinder + torus handle, all `MeshStandardMaterial`, real inches (`diameterIn 3.25, heightIn 3.8`) — [GH preview3d.js#L80-L131](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L80-L131), [GH products.js#L295-L308](https://github.com/smah1064/test/blob/a8485530/src/products.js#L295-L308).
- Garments: photo-on-a-card only, sized by the photo's px-per-inch and `photoChestCm` (e.g. tshirt 52) — [GH preview3d.js#L775-L800](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L775-L800), [GH preview.js#L416](https://github.com/smah1064/test/blob/a8485530/public/js/preview.js#L416).
- Laser cut-outs (nameart, eventletters, caketopper…) build asynchronously from a traced outline; lanterns have no 3D (`no3d`) — [GH preview3d.js#L2338-L2392](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L2338-L2392), [GH products.js#L3663-L3665](https://github.com/smah1064/test/blob/a8485530/src/products.js#L3663-L3665).

### Inferences
Ranking (easiest first; my judgement from the builders, sizes and exporter limits above):
1. **Flat wall pieces, one textured slab at known size, `ar-placement="wall"`**: poster, canvas, canvaswide, calligraphy, calligraphypanel, villasign, doorsign, doorhanger, keyholder, nameart (async outline), sign, banners, calendar, windowstickers (glass), plaque (wall or table; clear acrylic is a fidelity risk), ramadandecor (hangs). Highest value: customers want to know how big it looks on their wall, and sizes go from 30 cm to 2 m.
2. **Floor / large flat textiles**: prayermat (flat on the floor, 65×115 cm), rollup (85×200 cm on its stand), eventletters (150×60 cm cut letters, async), weddingsign (easel), tablecloth / curtains / bedsheet / duvetcover (flat plane only; real drape would be faked).
3. **Table-top rigid objects (box/slab)**: quranbox, photobook, storybook, coloringbook, acrylicnameplate, woodnameplate, shield, glassaward, qrstand, deskcalendar, tablenumbers, placecards, greetingcard / foldedcards, engrframe, engrtray, couplestand, ramadanlight, caketopper (comes with its own cake), rehal. Clear acrylic/glass ones (shield, glassaward, qrstand, plaque, acrylicnameplate, favourtags, keychain) export with transparency that AR viewers render differently.
4. **Cylinders / drinkware (true 3D already)**: mug, magicmug, couplemugs, tumbler, bottle, and the measured glasses glasscan16/20, glasstumbler20, glasstaper with their wraps uvwrap16/20/uvwraptumbler/uvwraptaper. Easy geometry, but the value of AR for a 9 cm mug is mostly "see my design on it", and glass looks different outside the shop's renderer.
5. **Soft goods and small items**: cushion (puffed pillow), tote/lunchbag/pencilcase/paperbags/apron (photo panels or bag walls), cap (modelled), phonecase, notebook, mousepad, deskmat, coasters; stationery/paper (bizcards, flyers, envelopes, labels, stickers, magnets, bookmarks) — technically easy slabs but little reason to see them life-size.
6. **Hardest: garments on a body** (tshirt, kidstee, hoodie, sweatshirt, polo, oversized, ziphoodie, denim, onesie, kidshoodie, shorts, jersey): only a photo on a bent card exists; a real result needs garment meshes (to buy, make, or generate with paid AI 3D tools, owner's approval) and is closer to "virtual try-on" than "view in your room".

First 10–15 product ids I would put AR on (all already have a size-true 3D model built in code, no new assets): **poster, canvas, canvaswide, calligraphy, calligraphypanel, nameart, villasign, doorsign, doorhanger, sign, weddingsign, banners, calendar, prayermat, mug**. Next wave: keyholder, plaque, rollup, eventletters, windowstickers, quranbox, cushion, magicmug, couplemugs, tumbler, glasscan16, glasscan20, glasstumbler20, glasstaper.

### Gaps
- Which products sell most or are hidden/paused in the live shop (data not in the repo) — that would change the first list.
- How the laser async cut-outs (nameart, eventletters) and raised lettering (calligraphy) export (vertex count, texture count) has not been measured; a quick device test per family is needed.
