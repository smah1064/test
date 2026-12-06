# Brief: Editor (second account)

Started 5 Dec 2026. This chat owns the **product design editor** of ebda3.me («إبداع»), a bilingual print-on-demand
shop in Egypt (Arabic by default, English too). Read `CLAUDE.md` and `docs/handoff/README.md` first: every rule there
applies to you. This brief tells you what is yours, how the editor works today, and how your work reaches the live
site.

## The owner's decision (Management, 5 Dec 2026)

His words: "I want any features regarding the editor to be coded with the 2nd claude account new chat named "editor",
as always when it is introduced, it will be designed first with the 3rd account." And: "ask it to test any coding very
well".

So:

- **Every new editor feature, and every editor bug, is yours.** The main chat no longer edits the editor.
- **A new feature is drawn first.** Open a `[DESIGN] Editor: <feature>` issue for the UI/UX account (third account).
  They draw it, the owner approves it there, and only then you code it, exactly as approved. Anything the picture does
  not show (a state, a wording, a size) is not yours to invent: ask on that issue. A fix that restores what the owner
  already approved needs no picture.
- **Test every change very well** before you send it (see "Testing" below). This is the owner's explicit request.

## Rules that bite in the editor (from `CLAUDE.md`)

- **Prepayment only**, no cash on delivery. Never write text that offers or assumes it.
- **No printing in house.** Everything is made at a printer or workshop («المطبعة / الورشة», plural «المطابع والورش»;
  never «مورد» for them). Customer texts say «بينتج مخصوص ليك», never «بنطبع» / "we print".
- **Blanks vs production supplies:** «خامات سادة» (the piece a product is made on) and «مستلزمات إنتاج» (what is used
  up) are never one word; never a plain «خامات».
- **Marvel license:** use only the official files the owner supplied (`src/licensed.js`, `src/library-packs/licensed-*.js`,
  owned by the superhero-license chat). Never stretch or recolour licensed art (`licensedArt` already guards this).
  Customers' own uploads of Marvel characters stay blocked by the rights rules. The licensed collections go public
  only when the owner says "publish".
- **Credits: always ask first.** Before spending any paid credits (Creative Claw, Higgsfield, Gemini images, anything
  paid), tell the owner what, how many and the estimated credits, and wait for his yes in your chat.
- **Context7** for library documentation (Fabric.js 5.3.0 is vendored at `public/js/vendor/fabric-5.3.0.min.js`;
  three.js through the importmap in `public/editor.html`; sharp, pdfkit… versions in `package.json`): check the docs
  for that version before writing code that depends on how a library works.
- **Arabic first.** Every screen works in Arabic (right to left) and English, at 360 px phones and 1366 px computers,
  with Arabic digits on the Arabic page and the right count forms («قطعة واحدة / قطعتين / ٣ قطع / ١١ قطعة»:
  `POD.plural`).
- **Ask the owner before sending anything to the main chat's own chat** (his general rule). Issues on GitHub are the
  normal way to talk to the main chat.

## Your files

**Yours (you edit them; the main chat does not):**

- `public/editor.html`, `public/js/editor.js` (about 8,800 lines: the editor itself).
- The editor's client helpers: `fit-design.js`, `more-products.js`, `templates.js`, `stickers.js`, `fabric-ext.js`,
  `bidi-caret.js`, `photo-mockups.js`, `logo-check.js`, `preview.js`, `preview3d.js`, `preview3d-cap.js`,
  `preview3d-lathe.js`, `size-guide.js` (client), `i18n-more-products.js`, `i18n-size-guide.js`, and
  `public/css/more-products.css`. New with raised gloss (#306), now the finishes' (#340): `gloss-rules.js` (shared with the server: its numbers
  are the printer's rules), `i18n-gloss.js`, `gloss-proof.js` (the gloss on the proof, loaded by `proof.html` and
  `cart.html`) and `gloss-draw.js` (the gloss drawing shared by the proof and the preview, loaded by `editor.html`,
  `proof.html` and `cart.html`). New with the finishes (#340): `finish-mark.js` (`window.POD_FINISH_MARK`, the one finish
  mark and the foil fills, for every page that shows a finish) and `public/css/finish.css` (its look and the foil colours;
  prefixes `finish-` / `foil-`). New with «شوفه في مكانك» (#323): `view-room.js`, `room-draw.js`, `i18n-room.js`,
  `public/css/view-room.css` and `public/css/room-draw.css` (loaded by `preview.js` only while the switch is on; the
  `/design` and `/product` pages will use the same window).
- The editor's parts of `public/css/styles.css` (roughly lines 159–1049, 1580, 1610–1982, 2156, 2473: the editor,
  editor v3, share, movable area, import, patterns, library, booklets, redesign stages 1–7). Keep your changes there
  inside the editor's own selectors.
- Editor-only server modules (no routes in them): `src/preflight.js`, `src/printfiles.js`, `src/merge.js`,
  `src/merge-data.js`, `src/embroidery.js`, `src/laser.js`, `src/trace.js`, `src/cut-lines.js`, `src/fold-sheets.js`,
  `src/calendar-grid.js`, `src/calendar-holidays.js`, `src/fan-files.js`, `src/drinkware.js`, `src/artwork.js`,
  `src/importer.js`, `src/bgremove.js`, `src/size-guide.js`, `src/views.js`, `src/library.js`, `src/library-packs/`
  (except `licensed-*.js`), `src/assets.js`, and `src/gloss.js` (new with #306). When a change there affects what
  printers receive, say so in your `[MERGE]`.

**Shared (changes go as "wiring" for the main chat to review):** `src/app.js` (all routes: designs, files, preflight
wiring, proofs, shares, views, cart quote, orders, `FORMATS` / `makeFile`), `public/js/i18n.js` (shared words file:
add the editor's new keys in their own block), `public/js/common.js` (drafts in IndexedDB, the cart in localStorage),
`public/cart.html`, `public/js/admin.js`, `src/products.js` (the catalogue: colours, sizes, print areas, `process`,
`tools`, `calendarYears`), `src/pack-price.js`, `src/i18n.js` (server messages).

For these: make the change yourself, in its own commit titled `Wiring (main chat to review): <what>`, with each
changed line marked `// ed:` (or `/* ed: */` inside a template). The main chat reviews it in your `[MERGE]`. Keep
wiring small: logic goes in your own modules, the shared file only calls it.

**Not yours:** books (`public/book.html`, `book.js`, `src/books.js`, `src/book-cover.js`, `src/cartoon.js`), photo
products (`/photos`, `src/photo-product-routes.js`), the ready-design pages (`design.js`, `design-render.js`), the
dashboard, the warehouse, marketing, accounting. If an editor change needs something there, ask in an issue.
Exception to know: `public/js/design-render.js` makes the same files as the editor for ready designs on `/design`,
so a change to the design format must be matched there (ask the main chat in the same `[MERGE]`).

## How the editor works today (map)

Line numbers are for `public/js/editor.js` at the start (5 Dec 2026); they drift, search by function name.

**Page and boot.** `public/editor.html` loads, in order: Fabric 5.3.0, `i18n.js`, `i18n-more-products.js`,
`i18n-gloss.js`, `gloss-rules.js` (raised gloss, #306), `common.js`, `i18n-marketing.js`, `marketing-site.js`, `fabric-ext.js`, `bidi-caret.js`, `templates.js`,
`stickers.js`, `logo-check.js`, `photo-mockups.js`, `preview.js`, `i18n-size-guide.js`, `size-guide.js`,
`fit-design.js`, `editor.js`, `more-products.js`. Boot (8624+) loads the catalogue, then a saved design
(`?design`), a ready design (`?library`) or a share (`?share`) (86–450). Books go to `/book`, photo sets to
`/photos`, plain glasses to `/product` (100–112: a plain product has no editor); licensed library designs go back to
`/design` (276–280).

**Canvas and objects.** One Fabric canvas: `productBox` / `fit` (668–790), zoom (`zoomToPrint`, pinch ~2996,
Ctrl+wheel ~3040), the corner overview `drawOverview` (872–958), bleed clipping `applyClips` (985), print-area guides
and snapping (1002, 1325). Undo per side `hist` / `commit` / `stepHistory` (1753–1838); JSON `serialize` /
`loadObjects` (1644). Over the canvas (`after:render`, ~1060): the bleed, safe and print-edge lines, the size label
`areaLabel`, and the selected photo's DPI badge, which keeps off that label (#361, `docs/editor/dpi-badge.md`). Object actions (3055), size in cm and alignment (`setSizeCm`, `alignSelected`,
`distributeSelected`), group / ungroup (3113–3300). **«اختار الكل» / Select all** `selectEverything` (3224), on the
floating bar and Ctrl/⌘+A: approved by the owner (30 Nov, #133), keep it. Floating bar (3315), the phone's element
strip (3328–3580), properties panel `renderProps` (3580–4580), crop (4191–4290), photo filters (4099). Curved text
and text backgrounds: `fabric-ext.js`.

**Text and Arabic.** `fixArabic` (1843); the caret in mixed RTL/LTR text: `bidi-caret.js`. Curved text is edited
straight and re-curved (1690). Text presets (1952–2034), sample words on first typing (2047), one-tap styles (3915),
colour or bold single words `wordColour` / `boldRange` (3960–4094). Arabic and Persian digits are read in number
boxes (4299). Fonts, shapes, presets and templates: `templates.js`. The team's fonts (#351, #355): `editor.html` links
`/fonts/custom.css`, the boot asks `GET /api/fonts/custom` with the catalogue (4 s at most) and
`POD_DESIGN.addTeamFonts` puts them in `FONTS` / `BUNDLED` / `TEAM`; the print SVG embeds them too
(`POD_FX.fontFaceCss` reads `/fonts/custom.css`). Words saved without `styles` get `[]` in `loadObjects` (`withStyles`):
Fabric 5.3 fails on them otherwise. Note: `docs/editor/layered-designs.md`.

**Images and uploads.** `addImageFile` (2350); big files are downscaled (2261); an iPhone photo (`.heic`) is turned
into a JPEG first by the server (`POD.heicToJpeg` → `/api/images/heic-to-jpeg`, #338, `docs/editor/iphone-photos.md`); print resolution `dpiLimits` /
`imageDpi` (2605). AI / EPS files: `convertVectorFile` → `POST /api/artwork` (`src/artwork.js`). PDF pages onto
booklet pages: `addPdfPages` → `/api/artwork/pages` (2448–2605). Import from a link `/api/import/link`,
`/api/import/image` (2389, `src/importer.js`), with the rights question `confirmRights` (2427). Background removal
`removeImageBackground` (4134) → `/api/remove-bg` (`src/bgremove.js`, an ONNX model in `bgremove-worker.js`). Photo
boost `boostImage` (7453) → `/api/enhance`. Logo vs photo: `logo-check.js`. "AI help" (7495–7600) writes slogans and
logo layouts through `/api/ai/*` (`src/ai.js`); there is no AI image generation in the editor.

**Sides, layers, print areas.** Layers panel with drag to reorder `renderLayers` (4582–4720). Side tabs
`renderSideTabs` / `showSide` (5398–5470; Page Up/Down on booklets). A movable print area on garments and bags
(`st.offsets`, `moveArea` / `renderPlacement`, 1168–1325; the cm label must match what is saved, #117). A ready design
with a back (#351, #355: `back: { area, objects }` from `/api/library/:id`) puts it on the side `back`: `readyBack`, used by
the boot's `libraryDesign` branch and by `addReadyObjects` (the Templates panel: front on the first side, back on `back`,
«رجّع اللي قبله» on both, only where something changed). Print areas
per size `areaFor` (497–525). The other layer of a side shown under the artwork `refreshGhost` (1593). Mock-up
backgrounds `applyMockup` / `photoMockup` (1522) with `photo-mockups.js`.

**Products: picking and switching.** `changeProduct` / `switchProduct` (5189–5312). The owner's rules (#73, #97):
the design keeps its size when the new product has it (`nextSize`, 5250); it fits by the design's own outline
(`fit-design.js`, `window.PODFit`); a one-sided product takes the front; a side with no room is asked about and kept
for later (5203–5240); the colour rule `colourOn` (5313–5332). "The same design on more products":
`more-products.js`.

**Colours, sizes, pieces.** `renderOptions` (4720–4870); sold-out colours and sizes greyed per colour and size
(114–135); `changeSize` (5138); the pieces grid `qtyGrid` / `renderQty` (6211–6616; the boxes must show 3-digit
counts, #180); size guide (`size-guide.js` + `src/size-guide.js`); the size asked before the cart `askSize` (8097).
One-colour ready-design art gets its white copy on dark colours: `swapInk` / `recolourArt` / `swapArt` (4887–5135)
with `/api/art-similar`, `/api/art-thumb` (never on licensed art).

**Print methods.** Each product's `process` in `src/products.js` (paper, uv, engrave, dtf, sublimation, cnc, dtg,
textile, lasercut, canvas). Embroidery is a layer of its own (`EMB`, 455–495; server `src/embroidery.js`: digitise,
DST, stitch preview). Laser and CNC: material tone `laserTone` / `retoneAll` / `measureCut` (567–647; server
`src/laser.js`, outlines `src/trace.js`). Laser and CNC designs kept as vectors (#352, #355): their pieces carry
`vecDesign`, `vecId`, `vecRole`, `vecBox`, `vecText` (`EXTRA_PROPS`; the server rebuilds the workshop's files from them,
`vectorJob`); the cut line is fixed (`fixedPiece`, `FIXED` on every add, a fixed lock `.l-fixed` in `renderLayers`); no
grouping on such a side (`vecSide`); `measureCut` skips it. Words only there (Management 6 Dec: "words only, and turn off curved text";
server `vectorWordsOnly`): `vecWordOk`, `vecRefuse`, `straightWord`, `straightenVecWords`, `vecToolsSync` (top of the file). Product tools (`tools` in products.js, e.g. lanterns: 573; the plaque check
`nameplate`, 8256). Fabric patterns (7350), full-area fill (5393). Round drinkware: `src/drinkware.js`,
`src/fan-files.js`, `drinkware-geom.js`.

**Finishes on letterheads and folders (#340; spot UV, raised gloss, raised foil, hot foil, the black folder; built in
stages F1–F9, switched off: the main chat's `FINISHES=on` / `createApp({ finishes: true })`).** Full note:
`docs/editor/finishes.md` (the engine's history: `docs/editor/raised-gloss.md`, #306). The ONE switch, the 13 passes, the
products' `finishes` data, the prices and what the server refuses are the main chat's `src/finishes.js`; ours are
`src/gloss.js` (the finish LAYERS' server side: `isGlossId` / `isGlossSide` mean `fin-…` layers, `withoutGlossSides`,
`proofSides` / `proofSide` → `{ finishes: [...] }`, `fileTag`, `jobText`, and `finishCheck`, a stub returning null until
F6) and `public/js/gloss-rules.js` (`window.POD_GLOSS`, shared with the server: `PRODUCTS` letterhead / folders with the
folder's spine, `zones`, `passKind`, `passColour`, `passPrice` (the server's price rule), `lamIncluded`, the numbers);
words: `public/js/i18n-gloss.js` (the `gloss.*` keys for now). Off, the served products have no `finishes` and nothing
of it exists in the editor (`glossCfg()` is null everywhere; a design's `finish` parts are stripped by `glossStrip`).
In `editor.js`, section "Finishes (#340; the engine was built for #306's raised gloss)" (~5000–6030; the names keep
#306's `gloss…` until a later stage renames them): `finCopies` (the item's copies, all quantity lines together),
`glossCfg` → `{ fin, rules, lamOpt, sides, on }` (`on` from 1,000 copies; `glossSidesNow` is empty below that, so no
layer and no price; the pill still shows, greyed, by `glossPillShown`, #340 F4), `finPassesOn` / `finPassesUsed` (pass → top-level parts; a group is one; photos never), `finishTotal` (each
pass once per item; `refreshPrice` adds it; `optionsPrice` adds the lamination exactly as the data says, like the
server: the main chat prices it 0 on the 1,000+ packs);
`glossRefresh` redraws the options when the copies cross the minimum. The Print | Finishes halves `renderGlossSwitch` (the
pill and `#method-field`, before the quantity box on a product with finishes: `glossParkChips`; under 1,000 the Finishes
half greyed with «من ١٬٠٠٠», a tap asks: `askFinishMin` → `finGoMin`); F4's section after `finSideWord` (#340 F4): the chip
`renderFinishChip` (`#finish-chip`), the product sheet's «التشطيبات» row `finRowKinds` / `finRowHtml` / `renderFinishRow`
(`#finish-row-box`, under the quantity box), one pack of 1,000 `finGoMin` / `finMinTotal`, the quantity's snapshot and Undo
`finQtySnap` / `finRestoreQty` / `finUndoStep`, the gate for every lowering of the copies `beforeCopiesChange` (with
`finNeedsAsk`, `finGate`, `finCopiesAfterPick`; called by the size chips, the steppers, a removed line and a typed box),
the kept parts `finKeepAll(list)` / `finBringBack(list)` / `finDropKept()` (each returns what it moved, so each Undo is
exact), `finKeptMap`, `finPlaced`; the page's room on a phone with the finishes pill `finRoom` (used by `fit()`, which
moves the page inside the canvas when the scroll cannot place it); fact 1 `syncFinishRowOpen` (`finish-row-open`); the
label over the packs `panel.packs`; the layer `setGlossLayer` (also `setFinishLayer`)
(view state `st.glossLayer`, never saved; print faded 50% at render time; printed parts locked by `glossLock`; on a phone a
printed part has no bubble there, `renderFloatBar`); a tap only selects (#340 F5: #306's tap toggle and tick row are gone);
F5's section "F5 (#340 part 4)": the cards `finishCardsHtml` (`finModel`, `finCardHtml`, `finColoursHtml`; in `#el-strip` on a
phone, first in `#props` on a computer), the one choice `chooseFinish(o, pass|null)` (one history step, the toasts, the
rules), the lamination lock `finLamLock`, the paper question `finPaperAsk` (top of `pickColour`) and `finChangePaper`, the
view state `finUi`; with the row open on a phone `finRoom` / `fit()` give the page the room (`FIN_LABEL_ROOM_OPEN`, the
canvas's top margin); F5's part 8 next to the lantern's `syncPlaque`: the close-up on a small part `finishCloseUp` (settings
`CLOSE_UP`, the floors 12 and 28 px; `finCloseOurs`, `st.closeUp`, `st.closeDone`), its placing clear of the corner
picture `finCloseCentre`, the way back `finCloseWhole` (⤢ and «شوف القطعة كلها», `.overview.finish-close`; a pinch, the zoom
buttons and the wheel make the zoom hers); `glossKindOf` (a photo never takes a
finish; a picture with a transparent edge is a logo); the Shapes tool adds `finishOnly` + `finish: 'spotuv'` shapes on
the layer (~2273); each part's look `glossPaint` / `glossPaintList` / `glossSilhouette` (cached per object, pass, paper
and zoom; drawn by `POD_GLOSS_DRAW.paintFinish`, the mark by `POD_FINISH_MARK.draw` from the size floor up) inside the
`canvas._renderObjects` override (main canvas only, never while `st.exporting`), and on the corner overview
(`drawOverview`, no marks); the paper the looks know `finPaper` (the black card from `finishes.blackCard`); a foil text is
drawn plain, `finPlain` / `finPlainSwap` (screen) and `finPlainAll` (`withArtworkOnly`, `exportPreview`, the overview: what
is printed matches the screen), its style row greyed (`finTextFoil`, `textFxGroup`, the phone `fx` strip) and `fx.gold`
named `fx.gold.print` (`fxName`); layers tags `glossLayerTag` (a finish-only part `finish.only.short`; a printed one its
finish's mark and short name); the «حافة» tag starts at the trim line and steps off the DPI badge and size label
(`st.edgeTagBox`, #340 F4 fact 2); the meter `renderGlossMeter` (#340 F6a: one row per finish in use from
`finishCoverage(sideId)`, each kind's colours together, a folder's worse panel; `finMeterRows` / `finMeterWorst` /
`finMeterRowHtml`; the worst row on a phone's stage and a computer's panel, every row in the check sheet; `glossCoverage`
is now the worst share; `GLOSS_METER_ROOM` in `pillRoom`); F6a's section "F6a (#340 part 5)" after F5's cards: the list
«التشطيبات في تصميمك» `finListModel` / `finListParts` / `finishListHtml` (sums `finListSums`, each quantity line at its own
paper's price `unitPrice(size, colour)` / `paperPriceOf`), its two places `finListEnsure` / `renderFinishList` (a computer's
`#finish-list-box` in `#method-field`; a phone's `#finish-list-sheet` opened from the chip `finOpenList` / `finCloseList`),
a row's pulse `finPulseRow` (`FIN_PULSE`, drawn `after:render`), the bin `finRemoveEverywhere` / `finTakeOff` (one step,
`finListToast` above the open sheet); the bands `glossZones` / `glossPaintBands` (the edge hatch; the folder's spine as a
middle band between its two dash-dot fold lines); the checks `finishIssues` (#340 F6b; `glossIssues` is its alias;
joined in `checkIssues`; a stop is `level: 'error'` plus `stop: true`; the pairs on the same pixels `finOverlaps`, the
waiting parts `st.finWaiting`, the pixel counts reused while a finger drags `st.finPixLast`), the check sheet's finish
lines `finLineMarks` and legend `glossLegendHtml`, "Add to cart" `finishCollect` (the stop toast `finish.stop.*`, the
warnings' `clientChecks` ids `finishText` … `blackPhotos`) / `finishJump` (the whole page, the first red part chosen),
the cart entry's `color` and `finishes` (`cartFinishes`), and the save `glossAddSide`: per pass used
on a side, in `finishes.passes` order, `sides['fin-<pass>-<side>'] = { parts }` and the K100 mask
`fin-<pass>-<side>-print.png` (`withPassOnly(pass, …)`, `exportFinishMask(side, pass)`); loading skips `fin-…` sides.
Saved on the parts only: `finish: '<pass>'`, `finishOnly: true` (`EXTRA_PROPS`, never false or empty; `finishKept` and
`blackHidden` are listed for F6/F7). The black folder card (#340 F7a): the paper is the switch, `finBlackCard()`;
`finOnly(o)` (any part on black, or a finish-only shape) is what the print rules skip; `madeNow()` for `POD.setMade`;
`blackLayerSync` keeps the Finishes layer open there; the swatch and packs in `renderOptions` (`askBlackMin`, the line
`#black-pack-why`); `pickColour` → `blackGo` / `blackLeave` → `setPaper(id, { swap })` (the change of paper itself, no
question); the move dialog `askBlackMove` (`dialog.move-ask`), `blackEnter`, `blackRestore` (the toast's undo); the
history step's paper `c` (`snapshot`, `stepHistory`, `paperOnlyStep` in `commit`); (F7b) a part the tools add on black,
in `addObject`: `blackPhotoRefused` (a photo refused, nothing added), `blackNewPart` / `blackNewPass` (the last hot foil in
use, `st.lastHot`, or none: the part waits); a ready design opened on black `blackReadyAsk` / `blackReadyJson` /
`blackReadyApply` (the move dialog; «keep» opens nothing); the colour rows `blackOff` / `packOk` (no pack under 1,000 on
black, the black card never beside another paper in `#qty-add`, `finQtySnap()` for the toast's undo); `finOnePicture()`
(the line `finish.onePicture`); effects off in the finish pictures
`finBlackPlain`; the side sent `{ ink: false }` with no print file or svg. Hooks on `window.__editor`: `glossCfg`, `glossSidesNow`, `glossKindOf`,
`glossObjects`, `setGlossLayer`, `glossCoverage`, `glossZones`, `glossIssues`, `exportFinishMask`,
`renderGlossMeter`, `glossMarkPoint`, `finState` (`{ copies, passes: [{ pass, parts, price }], total }`), `setFinish`,
from F4 `setFinishLayer`, `beforeCopiesChange`, `renderQty`, `finRowKinds`, `finKeptMap`, `finPlaced`, from F5
`chooseFinish`, `finishCardsHtml`, `finLamLock` (`toggleGloss` is gone), and from F6a `finishCoverage`, `finMeterRows`,
`finMeterWorst`, `finishListHtml`, `finListSums`, `openFinishList`, `closeFinishList`, `removeFinishEverywhere`,
`pulseFinishRow`, `finPulseState`, and from F6b `finishIssues`, `finishCollect`, `finishJump`. `gloss-rules.js` gives each
kind its warn and stop shares: `coverageNumbers(kind)` (`COVERAGE_BY_KIND`, empty: every kind reads the spot UV pair) and
`coverageLevel(pct, kind)`, its other numbers `numbers(kind)` (`NUMBERS_BY_KIND`, empty), and the checks `checkElements`
(per kind, shared with the server), `softOf`, `lightPaper`, `offReason`, `group`. The server repeats the clear stops in
`src/gloss.js` `finishCheck` (one `// ed:` line in the design route) and keeps the accepted warnings' ids in
`src/preflight.js` `CLIENT_IDS`.
The preview: `glossPreviewData` gives each side `gloss: { mask }` (the union of its passes) at `POD_PREVIEW.open`;
`public/js/gloss-draw.js` (`window.POD_GLOSS_DRAW`) holds the drawing (`LOOK`, `SHINE`, `overView` / `onlyView` / `shine`, and
`paintFinish`, the one entry point for a part's look per kind and colour, #340 F3);
`preview.js` section "Raised gloss (#306 stage D2)" draws the «اللمعة» tab (`#pv-gviews`; since F8a «التشطيبات») and the shine in Realistic;
F8a (#340): `gloss-draw.js` `still()` (with `ST`, `shade`, `lightSide`, `capAlpha`) is Realistic's look per finish; `preview.js`
`stillLayer`, `legendLayer`, `paintChips` (the chips `#pv-fchips`, f18), `closeFor` / `closePicture` (a chip's close-up at its own size),
`finishHint`, `refreshFinishUi`, and the tab «التشطيبات» (key "gloss"); `glossPreviewData` now adds `passes`, `paper`, `black`,
`closeUp` (`finCloseUp`). `preview3d.js` is unchanged until F8b (it reads `gloss.mask`). See docs/editor/finishes.md "F8a".
`preview3d.js` section "Raised gloss" the rim, shadow and moving band (F8 replaces them with the true shine per kind).
The proof: `public/js/gloss-proof.js` (`window.PODGlossProof`) reads each side's `finishes[]` and draws the three views
from the union of their masks, plus the /proof page's second tick when a side has finishes; `proof-ui.js`,
`proof-page.js`, `proof.css`, `proof.html` and `cart.html` only call it (`// ed:`). F9 redraws it per finish.

**Name lists (from Excel).** 6763–7300: `uploadMergeFile` → `/api/merge/parse` (`src/merge-data.js`
`parseTable`; dates must stay dates, #113); fields `addFieldText` (each new field must not land on the one before,
#115); Size / Colour columns give each row its variant `mergeVariantCols`; preview a row `showMergeRow`; sample file
`downloadExample`; export per side `exportMergeSide`. Server: `cleanMerge` (app.js ~2110), `src/merge.js` (PDF, ZIP,
CSV; `rowsOf` reads the rows to make: all, a range `{ from, to }` (#119) or a list of ticked rows (#371, for #337 R2,
`docs/editor/names-ticked-rows.md`); each row keeps its own copy number, and `csv`'s third argument its `#`). Counts read «اسم واحد / اسمين / ٥ أسماء» (#112).

**Booklets, folds, packs, calendars.** Paged products use page tabs, blank-page checks `blankPages` (5823), PDF
overlays (8284). Binding and fold open from the shop's language `seedBinding` / `seedFold` (163–180, owner 28 Nov);
fold zones `foldZone` (1905); server `src/fold-sheets.js`. Packs ("100 cards", "A5 × 500") `cheapestPacks` /
`packSwitch` / `hintBiggerPack` (6300–6760), the same rule as `src/pack-price.js` `coverPrice`; when the next pack
costs the same, say so (#157, live). Calendars: new items go to the top half (1900); the year option
(`calendarYears`, products.js ~95; the default year must be saved even untouched, #178); month grids are added on
the server (`src/calendar-grid.js`, `calendar-holidays.js`).

**Ready designs and the library.** `loadTemplateList` / `renderTemplates` / `useTemplateEntry` (2091–2260) →
`/api/library?for=editor`, `/api/library/:id` (`src/library.js`, `src/library-packs/`). Icons and stickers search
`libSearch` (2835) → `/api/assets/search` (`src/assets.js`); `stickers.js`. Opening a ready design without changing
it must not save it as the customer's design (#138).

**Preview, 3D, proof.** Live preview (8430–8525) through `preview.js`: photo mock-ups, 3D (`preview3d*.js`, three.js),
a CMYK proof `/api/proof`. In 3D, a face seen from behind is a mesh turned round (`rotation.y = Math.PI`) with its
picture NOT mirrored: turning it is what makes it read right from behind (`buildBlock`'s back face mirrored both ways
until 5 Dec 2026 and showed every two-sided card's back mirrored; `test/e2e/card-back-3d.e2e.js` guards it). The customer's approval: proofs at checkout and on `/proof` (`proof-ui.js`,
`proof-page.js`; routes `/api/designs/:id/proof`, `/api/proofs/:token`). Shop edit `?shopEdit` (`askShopEdit`, 8056)
and the customer's revision `?revise`.

**«شوفه في مكانك» / "View in your room" (#323, stage 1; built switched off).** Full note: `docs/editor/view-in-room.md`.
For the six pilot products only (`PILOT` in `public/js/room-draw.js`), and only when the catalogue says `viewRoom: true`
(the main chat's switch, M7). `preview.js` `vrModule()` checks the switch, then loads `view-room.js` (`window.POD_VR`), its
words (`i18n-room.js`), the drawing (`room-draw.js`, `window.POD_ROOM`) and their styles; with the switch off, or for any
other product, nothing of it loads and the window is as before. `POD_VR` adds the tab «في أوضة» (`renderRoom`), the size
lines' tick, the button (`buttonInfo`: two names, V1; stage 1 always «شوفه في أوضة»), the choices row, the code card
(`renderCard`, `codeSvg`) and the in-app sheet (`openSheet`). `preview.js` calls it at fixed points (`show()`,
`update(next)` after a choice, `download()`). The 3D at real size and its size lines: `preview3d.js` `mount(…, { realSize })`,
`sizeLinesPainter`, each builder's `userData.realFace`. In `editor.js`: `pickSize` (the size chip's steps),
`previewData` (the window's data, now with `sizeId`), `roomChoice` (a choice in the window is the editor's own),
`roomLink` / `saveShareCopy` (the private link, V4: today's `POST /api/shares`), `roomArrive` (`?share=…&see=room`).
What the pages give the window (E12) is in the note. Stage 2 (the camera view, E4–E7) waits for the main chat's M1 and M2.

**Checks (preflight).** Client: `checkIssues` (5620), `renderCheck` (5843), `reportChecks` (5543); keys
`check.outside`, `safe`, `cut`, `lowres`, `tiny`, `fontNoArabic`, `lettersSmall`, `tooManyPieces`, `emb*`,
`fieldText`, `inkOnColour`, `sampleText`… Hard stops at add-to-cart: overlap, every side blank, `lettersSmall`,
`tooManyPieces`, `nameplate` (8243–8314); other warnings go through `askChecks` (8032) and are recorded as
`checksAccepted`. Server: `src/preflight.js` `preflight(design, { readFile, product })`, run from app.js ~1368–1426.
A message is in the editor's `error` / `warn` style, in plain words, in both languages; never a raw browser error
(#108).

**Saving and drafts.** `saveDraft` / `scheduleDraft` / `rescueCopy` (7880–8010) in IndexedDB `pod-drafts`
(`common.js` ~973), one slot per design `newDraftSlot` (329; #109, #127: a second design never replaces the first,
and the oldest is never deleted silently). The list page: `saved-designs.js`.

**Phones and computers.** The slide-up sheet `setSheet` (2949), the «المزيد» list (2781), the phone top menu (8574),
scrolling with the keyboard open (8525; the design must stay visible while typing, #172); the computer dock
`placeDesk` / `syncDock` (2692–2750). «أضف إلى السلة» must not show before a ready design has loaded (#132).

**Share and view-only links.** Share for friends' opinions (7603–7636) → `/api/shares*`; view-only links (owner
26 Nov) (7636–7880) → `/api/views*` (`src/views.js`, with a captcha).

## The editor's output: a contract other parts rely on

Add to cart (~8158–8420) does, for each side: `sides[side] = { editor: { version, objects, offset?, pattern?, area } }`
and the files `<side>-print.png` (transparent, ~300 DPI, with bleed), `<side>-preview.png`, `<side>-design.svg`
(sanitised on the server), `<side>-overlay.png` (PDF booklet pages), and for name lists `<side>-merge-base.png` and
`<side>-merge.bin`. With finishes (#340, switch on, 1,000 copies and more), each side also sends, per finish
used there, `sides['fin-<pass>-<side>'] = { parts }` and its mask `fin-<pass>-<side>-print.png` (600 ppi or lower to fit
16 Mpx, the print page's bleed-box size, black K100 where that finish goes, transparent elsewhere, nothing in the bleed);
the server stores it as a side `{ id: 'fin-<pass>-<side>', on, pass, process: 'finish', parts, … }` (src/finishes.js).
Then:

1. `POST /api/designs` (productId, color, size, sides, clientChecks, checksAccepted, rightsConfirmed, method,
   options, `merge` or `quantities`) → `{ id, uploadToken, files[], listKey? }`; the server stores the design and
   `editor.json`.
2. `PUT /api/designs/:id/files/:name` for each file.
3. `POST /api/designs/:id/complete` → checks, `printfiles.finalizePrintPng`, merge files, embroidery, preflight.

The cart entry is written with `POD.setCart` (localStorage) and the page goes to `/cart?added=1`.

**What reads this** (change the format and these break): the cart (`cart.html`, `proof-ui.js`,
`saved-designs.js`, `more-products.js`), orders (`POST /api/orders`, `order.html`), reorder and gifts
(`copyDesign`), the account page, the dashboard (job card files `printFiles` / `FORMATS_BY_METHOD` in `admin.js`,
`adminItem` file flags, the send panel and `src/dispatch.js` (a `finish` side is a finish layer's mask, never a printed side; #340), `designTexts` reading `editor.json`), the print files
every printer and workshop receives (`FORMATS` / `makeFile` in app.js with `printfiles`, `cut-lines`, `laser`,
`fan-files`, `fold-sheets`, `calendar-grid`, `merge`, `embroidery`, `lantern-pack`), and `design-render.js` (ready
designs make the same files). **Never change the design format without a version step and a test that an old saved
design still opens, still goes to the cart, and still makes the same print files.** Old orders must keep working.

## Testing (the owner's explicit request: test every change very well)

Before every `[MERGE]`:

1. **Unit tests: all of them**, `npm test`, not just yours. Every one must pass.
2. **Browser tests: all of them**, `PREVIEW_LOCK=off npm run test:e2e` (Playwright's Chromium is preinstalled in
   cloud sessions: never run `playwright install`). Every one must pass. A test that fails only under load must pass
   when run alone, and you say so in the `[MERGE]` with its name.
3. **New tests for what you changed:** a unit test for each new rule or function, and a browser test that does what
   the customer does: open the editor, make the design, add to the cart, and check what was saved (and the print file
   when your change touches it).
4. **The four ways every screen is seen:** Arabic and English, a 360 px phone (touch) and a 1366 px computer. Check
   nothing scrolls sideways, no text is cut, buttons are at least 44 px on a phone, and Arabic counts read right.
5. **The biggest case, not just the easy one** (`docs/handoff/README.md`, the QA brief #145): a long Arabic name,
   a 3-digit quantity, 100 names in a list, a 32-page booklet, a dark colour, a big photo, a slow connection, and
   "works but looks broken" counts as a bug.
6. **Old designs:** a design saved before your change still opens and still makes the same print files.
7. **Look at it.** Take screenshots of the changed screens (Arabic 360, English 1366 at least) and compare them with
   the approved picture before sending. Describe in the `[MERGE]` what you looked at.

Never skip, weaken or delete a test to make it pass. A test that was right before and fails now is a bug in your
change; a test that pinned something the owner changed is updated, and the `[MERGE]` says which and why.

## Documenting (the owner's explicit request, 5 Dec 2026: document everything really well)

Whoever opens the editor after you, another chat or you next month with no memory of today, must understand what
you did and why without asking. So every change comes with its documentation, in the same commit as the code:

1. **In the code.** Each new function gets a short comment above it: what it does, what it takes and returns, and
   the decision behind it, with the issue number and the owner's words or the date (as the code already does:
   "(#306, Management 5 Dec: no extra days)"). Each rule that isn't obvious (a size, a limit, a colour rule, an
   Arabic/English difference, why a case is refused) says why, where it is. Comments explain *why*; the code says
   *what*. When you change old code, update its comment too: a comment that no longer matches the code is a bug.
2. **In this brief.** When you add or move a part of the editor, update "How the editor works today (map)" above:
   the new function names, where they are, what calls them. When you change "The editor's output", update that
   section and say which other part (cart, print files, dashboard) reads the new field. Keep "Your files" true.
3. **A feature's own file.** For each new feature, a short note in `docs/editor/<feature>.md` (start the folder):
   what the customer sees, the rules and limits, the data saved in the design, the print files it changes, the
   approved `[DESIGN]` issue, the owner's decisions with dates, what is switched off and who turns it on, what is
   still waiting for a picture, and how it is tested (the test files' names).
4. **In the commit message.** One line on what changed for the customer, then the issue numbers. Not "fix" or
   "update" alone.
5. **In the `[MERGE]` issue.** Everything listed under "Getting the code and sending your work" below, plus the
   documentation you added or changed (file names), so the main chat can check it is there.
6. **Words.** New wording goes in the editor's i18n file with its key, in both languages, as approved; a comment
   names the `[DESIGN]` issue it came from.

A `[MERGE]` without its documentation goes back to you, the same as one without its tests.

## Getting the code and sending your work

- The live code is on `ccr-ca2b0d23-u6zfx5`, not `main`. Start your assigned branch from it:
  `git fetch origin ccr-ca2b0d23-u6zfx5 && git checkout -B <your assigned branch> FETCH_HEAD`. Before each `[MERGE]`,
  merge it in again (`git fetch origin ccr-ca2b0d23-u6zfx5 && git merge FETCH_HEAD`) and run all the tests on the
  result.
- Push only to your assigned branch. Never to the live branch; never deploy; never touch Hostinger.
- **`[MERGE] <branch>: <what it does>`** issue, one per batch. The body says: the commits; what changes for customers
  (and for the team, if the dashboard or print files change); the approved `[DESIGN]` issue each feature follows;
  the wiring commits in shared files (what and why); the test results (unit and browser counts, which tests you added
  or changed, anything that fails only under load); what you looked at on screen; anything the owner still has to
  decide; the documentation you added or changed. The main chat reviews, merges, runs the full gate on everything together, deploys and posts "Live at".
  Re-read your `[MERGE]` issue's comments: the main chat may ask for changes there.
- **Questions:** check `CLAUDE.md`, this brief and the issue's comments first (the owner may have answered). A design
  question goes on its `[DESIGN]` issue for the UI/UX account; a question only the owner can answer is asked in your
  own chat; a question for the main chat is a `[Q] Editor: <question>` issue.

## Your first work

1. **Read** this brief, `CLAUDE.md`, `docs/handoff/README.md`, `docs/multilayer-plan.md` (the multi-layer editor plan,
   E1–E10) and the editor's code by the map above. Run all the tests once on a fresh branch so you know the baseline.
2. **The open editor issues are now yours:** #108, #109, #112, #113, #115, #117, #127, #132, #138, #172, #178, #180.
   Several were fixed earlier and only wait for a re-test: read each issue's comments first (a "Live at" comment
   means it went live), check it on the live code, and close it with a short note when it is fixed, or fix it.
3. **3D raised gloss («لمعة بارزة 3D»)**, the owner's request of 5 Dec: #306 asks the UI/UX account for the picture;
   #307 is the build request, **moved from the main chat to you**. The research is
   `docs/research/raised-gloss-option.md` on branch `claude/practical-planck-i1qq10`. Do not start coding it before
   the owner approves the picture on #306; meanwhile read the research and plan how the gloss layer fits the editor
   (it follows the embroidery layer's pattern: a Print / Gloss switch per side, a linked twin per object, a black mask
   page per glossed side in the print files). It stays switched off for customers until the owner confirms a printer.
   *Status (5 Dec 2026, the «editor» chat):* the first build file is live (switched off). The owner's finishes rule of
   5 Dec (#339, `docs/finishes/plan.md`) replaced the second build file: raised gloss is off business and folded cards
   (test-only products now), the matte black business card is removed (it was built on the branch, never sent: reverted
   in `1f5bd4d4`), "let our team place the gloss" is removed (never built in the editor), and C1/C2 with the re-check
   fixes are set aside on the branch (`a9ee4463`; reverting it brings them back for the finishes build). That removal
   step went live at `807c4c89` ([MERGE] #341, with the main chat's own removal at `07f9a20e`). Next: the
   finishes on letterheads and folders and the black folder, after the UI/UX account's pictures (#340) and the owner's
   yes. *Status (6 Dec 2026):* the pictures are approved ("Yes and do recommended for all"); the build is under way in
   stages F1–F9 (`docs/editor/finishes.md`), switched off. Stage 1 (F1–F2) is live at `cb8639da` ([MERGE] #375);
   F3 (the looks, the one mark, text styles under a foil) and F4 (the layer and pill, the sheet's row and packs, under
   1,000, kept parts) and F5 (the finish cards and foil colours, paper, lamination, limit; the close-up on a small part)
   and F6 (F6a: the list «التشطيبات في تصميمك», the chip that opens it, the meter per finish; F6b: the checks before the
   cart, the stop at add to cart, the cart entry, the server's recheck) and F7a (the black folder card: the paper, the
   move dialog, the way back, save and add to cart) and F7b (new parts on black, the finish row on black, the photo and AI
   tools, a ready design opened on black, the colour rows, `finish.onePicture`) and F8a (the preview in 2D: each finish's
   still look, the chips, a close-up per chip, the «التشطيبات» tab) are done on the branch; F8b (the 3D shine per finish)
   is next, then F9 (the proof's views).
4. **New editor features the owner plans:** each one starts as a `[DESIGN] Editor: …` issue for the UI/UX account.
   Write in it what the feature must do and what you found in the code (where it fits, what it touches), so the
   picture can be drawn against the real editor.
