# «شوفه في مكانك» / "View in your room" (#323): stage 1, the window without the camera

Built by the «editor» chat, 6 Dec 2026, from the approved design of #323 (Management's yes, 5 Dec 2026). **Built switched
off:** nothing of it reaches a customer until the main chat's switch (M7) exists and Management says it goes live.

## Management's decisions

- On #323, before the design: "1. Yes build it in house , but need it to be best quality and rich. 2.keep the 6 pilot
  products for now, will add more later. 3. Yes" and "Yes include all 5" (size lines, change and look again, a room for
  every phone, the code for computers, the product page).
- On the cards V1 to V4 (5 Dec 2026, 19:02 Cairo): "A. Yes for all and make the sample photo room".
  - **V1:** the button has two names: «شوفه في مكانك» / "View in your room" where the phone can show the piece through
    its camera, «شوفه في أوضة» / "See it in a room" everywhere else.
  - **V2:** on Android, the size can be changed inside the camera view (stage 2).
  - **V3 b:** the drawn rooms with the warm cream wall. Photo rooms (c) are **not** approved.
  - **V4:** the editor's code and «انسخ رابط تصميمك» save a private link, the same one «مشاركة» makes.
- The same evening (19:56 Cairo), "1 to 7 do all the recommended". It is built switched off and stays hidden from
  customers until it passes the tests on real phones; he says when it goes live.

The approved design is on the UI/UX branch `uiux/design-work`, in `docs/uiux/work/2026-12-05-view-in-your-room/`. The
build notes are `handoff.md`: part E is the editor's, part M the main chat's. The pictures are in `img/`; the ones
checked here are v4, v14-warm, v15, v16, v17, v17b, v20, v21, v22a and v4-mug440.

## The six pilot products

The poster (`poster`), the canvas (`canvas`), the wide canvas (`canvaswide`), the calligraphy panel
(`calligraphypanel`), the prayer mat (`prayermat`) and the mug (`mug`). They are one table, `PILOT` in
`public/js/room-draw.js`, with the real size of every size in cm. A product is added later by adding a row; a new kind of
room needs its picture first.

Real sizes not yet measured with a tape (part 1, "Three numbers"), shown as the design says until they are:

- **The poster frame's outside size and depth.** Every size shown is the picture's (30 × 40, 45 × 60). The frame is an
  unlabelled band of about 2 cm (`POSTER_BAND_IN` in `preview3d.js`, `band` in `PILOT`).
- **The 440 ml mug.** No size lines on 3D and no tick. The button reads «شوفه في أوضة» with `ar.mug440cam`. The desk
  draws the 325 ml mug with `ar.mug440`.

## What the customer sees (stage 1)

Only for the six products, only while the switch is on. Otherwise the window is exactly as before (tested).

- **The tab «في أوضة» / "In a room"** comes right after «ثلاثي الأبعاد».
  - It shows a room drawn at true scale next to things of known size, each labelled: the living room and the bedroom for
    wall pieces, the prayer corner for the mat, the desk for the mug.
  - Her own design is on the piece (an outline first while it is made).
  - Under the drawing: the caption, and `ar.noAr` on a phone that cannot open the camera view.
  - The drawing zooms by a tap (phones) or the mouse (computers), as today's pictures do.
- **On «ثلاثي الأبعاد»:**
  - the piece at its chosen size, with size lines on its front face (`45 cm`, `30 cm`) that follow it as it turns;
  - the tick «خطوط المقاس» beside «دوران تلقائي»;
  - the button with a cube icon. In stage 1 it always reads «شوفه في أوضة» and opens the room tab.
- **Under the view:**
  - the colour note (`ar.colourNote`: «ده بيوريك المقاس والمكان. النور بيغيّر الألوان، فشوف الألوان في «{tab}».», with
    the print-colours tab's name in bold);
  - the choices row: the size chips and the colour swatches, as on `/design`.
  - A tap there is the editor's own choice: the editor's size, price, quantities and design all change, exactly as a tap
    on the editor's own chip. The 3D keeps its picture until the new one is ready (no loading flash).
- **On a computer, the code card beside the room:**
  - «امسح الكود بموبايلك وشوف قطعتك على حيطتك» with «اعمل الكود».
  - The tap saves her design as a private link (V4) and shows its QR code. A phone that scans it opens the editor with a
    copy of the design, its size and colour, and the window by itself.
  - When the design changes, the card goes back to «اعمل الكود». A size or colour change keeps the same link (they travel
    in the address).
- **«حفظ الصورة»:** on the room tab it saves the drawing; on 3D it saves the piece with its size lines when they show.
- **The in-app sheet (E8):** inside Instagram, Facebook or TikTok, «افتحها في Chrome عشان تشوفه في مكانك», with
  «انسخ رابط تصميمك» and «شوفه في أوضة». It is built and tested, but reached only once the camera view exists: until then
  the button reads «شوفه في أوضة» everywhere.

## The files

All are the editor's own; no shared file is touched in stage 1.

| File | What it holds |
|---|---|
| `public/js/view-room.js` (new) | The window's new parts, `window.POD_VR`: which phone gets what (`ability()`), the button's name (`buttonInfo`, `button`), the tab, the tick, the choices row, the room tab (`renderRoom`, the piece's front `pieceOf`), the code card (`renderCard`, `makeCode`, `codeSvg`), the in-app sheet (`openSheet`), «حفظ الصورة» on the room (`download`). |
| `public/css/view-room.css` (new) | Its styles: every rule under `#pv.vr-on` or `.vr-sheet`; three names on `.pv-modal` (`--room-wall`, `--scrim-cam`, `--amber-on-dark`), no new colour or size. |
| `public/js/room-draw.js` (new) | The drawn rooms, `window.POD_ROOM`: the `PILOT` table, `realSize`, the size words and the caption, `draw` (SVG) and `toCanvas` (the same room for «حفظ الصورة»). A port of the approved mock `mock/b-room.js`. |
| `public/css/room-draw.css` (new) | The drawing's label pills. |
| `public/js/i18n-room.js` (new) | Every `ar.*` word of the feature, in Arabic and English (the "Words" table of part 2, letter for letter, plus four words the drawing needs: the units and the dimension line). |
| `public/js/preview.js` | Loads the five files above only when the catalogue says `viewRoom` (`vrModule()`), and only uses them for the six products. It calls `POD_VR` at fixed points of `show()` and `update()`. `POD_PREVIEW.roomButton` / `roomTap` serve the pages. |
| `public/js/preview3d.js` | `mount(…, { realSize })`: the model at its chosen size (the poster at the size's `printScale`, with its 2 cm band) and the size lines, drawn on a 2D canvas over the 3D one from the front face's corners (`realFace`, `sizeLinesPainter`). It also adds `setLines(on)`, `realBox()`, and the lines in `snapshot()`. Without `realSize` nothing changes. |
| `public/js/editor.js` | `pickSize` (the size chip's steps as a function), `previewData` (the preview's data as a function; it now also gives `sizeId`), `roomChoice`, the private link `roomLink` / `saveShareCopy`, the arrival `roomArrive` (`see=room`). |

## The switch

`viewRoom: true` in `GET /api/products` turns it on. **The main chat builds it (M7):** one switch, read by the server at
start and sent to the pages, off by default, as the raised-gloss one is.

Until that exists, nothing of this loads anywhere: `preview.js` checks the catalogue before it loads a single new file.
The tests turn it on by answering `/api/products` with `viewRoom: true`.

## What the pages give the window (E12, for the main chat's M3 and M4)

These are posted on #323 so the main chat can build `/design` and `/product`. On top of today's fields, `POD_PREVIEW.open(data)`
takes:

| Field | Who gives it | What it is |
|---|---|---|
| `sizeId` | every page | The chosen size (always). |
| `onChoice({ sizeId } \| { colorId })` | every page | The page makes the choice its own (price, picture, address) and answers with a promise of the window's new data (same shape as `open`'s), or `null` when nothing changed. |
| `link({ sizeId, colorId })` | `/design`, `/product` | The page's own address, for the code and the sheet. |
| `privateLink: { made(choice), make(choice), capBox }` | the editor | The private link (V4): `made` gives the address already made for this design or `null`; `make` makes it (throws with the words to show); `capBox` is the robot check's box. |
| `order({ sizeId, colorId })` | `/product` | The address of «اطلبه بالمقاس ده» (the window's primary button there). |
| `tabs: ['3d', 'room']` | `/product` | Only these tabs. |
| `startTab: '3d' \| 'room' \| 'auto'` | all | `'auto'`: the camera tab where the phone can show the camera view, else the room. |

Two more functions are for the pages:

- `POD_PREVIEW.roomButton(product, sizeId)` gives a promise of the button's name and mode, or `null` (switch off, or not
  one of the six). The page shows its button only with an answer.
- `POD_PREVIEW.roomTap(data, opener)` does what a tap on a page's button does: the sheet, or the window on the right tab.

**The link marker is `see=room`** on `/design`, `/product` and `/editor`. The editor's private link is
`/editor?share=<id>&size=<size>&color=<colour>&see=room` (with `&lang=en` in English).

## The private link (V4, E11)

- It is today's `POST /api/shares`, with today's robot check for a guest, its limits and its messages: nothing new on
  the server (M5). The payload is the same as «مشاركة»'s (`saveShareCopy`).
- The size and the colour are not part of the saved design's signature: they travel in the address. So a new size or
  colour keeps the same link, and only a change to the design itself (its objects, offsets, options) needs a new one.
- The last link is kept in `localStorage` (`pod-room-link:<product>`: `{ id, sig, at }`) for 100 days. Links are removed
  after 120.
- With nothing designed, «اعمل الكود» says `msg.addFirst` before any call to the server.

## The code

- It uses `qrcode-generator` 1.4.4 (`/vendor/`, already on the site), error level M.
- It is drawn as our own SVG: ink `#171a21` on white, a quiet border of 4 modules, every module a whole number of
  pixels, the code 224 px (smaller in a short window, never under 192).
- The empty square before «اعمل الكود» has the size of the code to come, so nothing jumps.

## Stage 2 (not built yet): the camera view, E4 to E7

It waits for the main chat's M1 (the camera library and the piece's file) and M2 (the camera permission header). Then
`CAMERA_BUILT` in `view-room.js` turns on. The button then reads «شوفه في مكانك» where the phone can do it, and the
in-app sheet is reached. Screenshots of the six pieces go on #323 before that `[MERGE]`.

## Findings to know

- **The size lines fade out when the piece turns its back** (a label would read backwards). This is not in the pictures.
- **The prayer mat's model measures 114.87 cm, not 115**, from the catalogue's print area (`src/products.js`, the main
  chat's). The lines and words show 115 (the size's own number); the 3D model is 0.13 cm short.
- **The prayer corner's size labels** sit beside the mat, outside their lines. The mock centred each label on its line,
  which put it over the mat's edge, and the build notes say no label touches the piece.
- **The editor now always gives the window its size.** That also tells the layered wall pieces their true size; before,
  they guessed it from the print scale (the same answer whenever only one size has that scale).

## Tests

- `test/e2e/view-room-323.e2e.js` (10 tests): switch off as before; products outside the six as before; the six products
  in Arabic at 360 and English at 1366; the choices row driving the editor; the 440 ml mug; the code card (nothing
  designed, too many tries (429), a network failure, busy, the code itself, same link after a size change, back to
  «اعمل الكود» after a design change, the link opening on a phone with its size, colour and window); the link with the
  switch off; the in-app sheet (words, focus, Escape, copy, Back, the room); «حفظ الصورة».
- `test/e2e/room-draw.e2e.js` (6) and `test/room-draw.test.js` (15): the drawing's scale, every thing's size, right to
  left, the words, the caption, `toCanvas`.
- `test/e2e/preview3d-realsize.e2e.js` (15): `realBox()` of the six at every size; the poster at its chosen size; the
  lines while loading, off and on; on a browser without canvas `roundRect`; the mug's silhouette; «حفظ الصورة» with and
  without the lines; without `realSize`, every product drawn pixel for pixel as before.
- Screenshots: `SHOTS=1 SHOT_DIR=<folder>` with the first and third files.
