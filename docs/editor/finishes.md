# Finishes on letterheads and folders: spot UV, raised gloss, raised foil, hot foil; the black folder (#340)

The finishes a printer adds on top of the print, chosen part by part in the editor: **flat spot UV** («سبوت يو في»),
**3D raised gloss** («لمعة بارزة 3D»), **raised foil** in 5 colours and **hot foil** («بصمة فويل») in 6 colours.
Only on **letterheads** («ورق مراسلات») and **folders** («فولدرات شركات»), only **from 1,000 copies**, plus the
**black folder** (a real black card, no ink, words in hot foil only).

Built by the «editor» chat in stages F1–F9 (below), on the same engine as 3D raised gloss (#306, note
[raised-gloss.md](raised-gloss.md)), which this feature replaces wherever they differ.

**State: being built, switched off for customers** (the main chat's one switch, `FINISHES=on` /
`createApp({ finishes: true })`; production has it off). F1 and F2 are done (`601b7d37`, `9f54028a`, `7accefba`); F3–F9
come next.

## Management's decisions

- **The rule (5 Dec 2026, #339; `CLAUDE.md`, `docs/finishes/plan.md`).** His words: "Letter heads and folders can have
  spot uv, raised gloss spot uv, raised foil. Raised foil colors: gold, silver, rose gold, holographic, and glitter.
  Minimum quantity for any of the 3 above is 1000. … Black paper is available, not black printed on white. Spot uv, raised
  gloss spot uv, raised foil must show well in editor and in preview." His answers the same day: finishes mixed on one
  design, several foil colours, each priced on its own; hot foil in the same 5 colours plus white; from 1,000 only
  (greyed below that, with the reason); no finishes and no black paper on business cards, none on folded cards; black
  paper on folders only, "No ink on black paper. Words and text can be done in hot foil only"; "let our team place it"
  removed everywhere.
- **The pictures (6 Dec 2026).** The UI/UX account's design for #340 (branch `uiux/design-work` at `5580b92b`, folder
  `docs/uiux/work/2026-12-05-finishes-letterheads-folders/`: the two editor handoff files, the mock, the pictures, the UX
  spec and the rulings). Management in the «editor» chat: **"Yes and do recommended for all"**, i.e. the pictures as drawn,
  and the recommended answer to every open question in them.
- **#340 only (6 Dec 2026):** "Post to #340 without asking me again." Any `[MERGE]` still waits for his OK.
- **Finishes over a photo (6 Dec 2026, in the «editor» chat; posted on #340):** "Gloss OK, foil stopped". Part 6 stopped any
  finish-only part over a photo, while Part 1's `finish.onePicture` tells a customer whose design is one picture to draw
  the parts she wants finished, which always sit over it. So flat gloss and 3D raised gloss over a photo pass with no check
  and no warning; raised foil and hot foil (any colour) over a photo are a stop, `finish.check.photo` as written.

## The switch and the data (agreed with the main chat on #340)

The main chat owns the switch, the products' data and what the server refuses: `src/finishes.js` (live at `9486abd4`,
switched off). With the switch off nothing of this exists: no `finishes` on any product, no pack of 1,000 and more, no
black card; every finish is refused (`finishOff`).

- **13 passes** (`finishes.PASSES`, in this order): `spotuv`, `raisedgloss`, `raisedfoil-<gold|silver|rosegold|holo|glitter>`,
  `hotfoil-<gold|silver|rosegold|holo|glitter|white>`. A pass is one run at the printer: each foil colour is its own pass.
  Names: `finishes.passName(pass)` ("Hot foil, gold" / «بصمة فويل ذهبي»), the same words as the `pass.*` keys.
- **`product.finishes`** (served on letterheads and folders only, only while the switch is on):
  `{ passes, notOn, min: 1000, maxPasses, lamination, prices, blackCard? }`.
  - `notOn`: papers a kind can't go on (folders: raised gloss and raised foil not on `gloss` or `kraft`).
  - `lamination`: folders `{ option: 'lamination', value: 'matte', kinds: ['spotuv','raisedgloss','raisedfoil'] }`: these
    kinds need matte lamination, and the lamination is inside their price (it adds nothing). Letterheads: `null`.
  - `prices[pass][sizeId]`: the price of a pass for a pack (samples until a printer quotes; e.g. letterhead spot UV
    600 / 1,000 / 2,200 for 1,000 / 2,000 / 5,000; folders spot UV 1,800 / 3,200 for 1,000 / 2,000).
  - `blackCard`: folders `'blackcard'`, the colour id of the black card (`#1b1b1d`, `finishOnly: true`).
  - The packs of 1,000 and more are `sizes[]` with `finishOnly: true`.
- **A part with a finish** (an object of the design): `finish: '<pass>'`; a part with nothing printed under it (drawn on
  the Finishes layer) also `finishOnly: true`. Never saved as `false` or empty, so a design without finishes is byte for
  byte what it was before #340.
- **A finish layer** (stored by the server as a side): `{ id: 'fin-<pass>-<side>', on: <side>, pass, process: 'finish',
  parts, widthIn, heightIn, bleedIn }`, with its mask `fin-<pass>-<side>-print.png`. One per pass per side.
- **The item's copies** are all its quantity lines together (500 + 500 is 1,000).
- **Price of a pass:** the pack's own price when the copies are exactly a pack, otherwise the largest pack at or under the
  copies, at its rate per copy, rounded to piastres; nothing under the minimum. Each pass is charged once per item,
  whatever the number of parts and sides. The editor (`POD_GLOSS.passPrice`) and the server (`src/finishes.js`) give the
  same number (tested against the cart quote).

## The stages

| Stage | What | State |
|---|---|---|
| F1 | The server's side on the one switch: `src/gloss.js`, `gloss-rules.js`, the wiring (old raised-gloss option removed) | Done |
| F2 | The editor on `product.finishes`: parts saved with `finish`, one mask per pass per side, the price; #306's tests moved to letterheads and folders | Done |
| F3 | Looks: the finish's tint per kind and colour, the one finish mark, text styles (parts 1 and 7) | Done |
| F4 | The Finishes layer and pill, the product sheet's row and the packs, under 1,000 (greyed, ask, go to 1,000), kept parts (parts 1, 2, 3, 12) | Done |
| F5 | The finish cards and foil colours (phone strip, computer panel), paper and lamination rules, the limit (part 4); the close-up on a small part (part 8) | Done |
| F6 | The list, the chip, the meter (part 5: F6a); the checks before the cart, the server's recheck `finishCheck` (part 6: F6b) | Done |
| F7 | The black folder card (part 11): the paper, the move, the way back, save and add to cart (F7a); new parts on black, the finish row, the photo and AI tools, a ready design, dark mode, the biggest case (F7b) | F7a done |
| F8 | The live preview: Realistic, the 3D shine, the chips, the finishes tab (part 9) | |
| F9 | The proof's views, after payment, the full gate; `[MERGE 2]` (part 10) | |

## F1: the server's side (done)

`src/gloss.js` keeps its names (the routes and the job sheet call them) and now means the finish layers:

- `enabled(o)` is `finishes.enabled(o)`: the one switch. `RAISED_GLOSS` and `createApp({ raisedGloss })` mean nothing now.
- `isGlossId(id)` / `isGlossSide(sd)`: a `fin-…` id / a stored side with `process: 'finish'`.
- `withoutGlossSides(design)`: the design without its finish layers and without `ink: false` sides (the black card has
  no print file), for the print-file checks.
- `proofSides(design)`: the printed sides. `proofSide(design, sd, urlOf)` → `{ finishes: [{ id, pass, name, maskUrl,
  parts, coveragePct? }] }`, the finish layers on that side in the passes' order (`{}` when none).
- `fileTag(pass)`: the mask file's tag, `pass.toUpperCase()` (`1047-letterhead-front_HOTFOIL-GOLD.pdf`), `FINISH` for
  anything else.
- `jobText(design, lang, …)`: the job sheet's line: «<finish> (<side>)» joined by « + », one black K100 mask page per
  finish named after it, the order of work (print, or «من غير طباعة: كارت أسود» → matte lamination only where needed → the
  passes → cut and fold), the edge band and, on folders, the spine band.
- `finishCheck(product, editorBySide, { paper })`: the check the design route will call before it stores a design. **A
  stub that returns `null` until F6** (then: `null` or `{ side, ids: [object indexes] }`).
- Removed (they served the #306 option): `forShop`, `problem`, `glossSides`, `sideRecord`, `sideIdOf`, `proofSummary`,
  `bareSides`.

`public/js/gloss-rules.js` (`window.POD_GLOSS`, shared with the server):

- `PRODUCTS`: `letterhead` (front only, coverage per side) and `folders` (front only; the spine between the fold lines,
  216–224 mm of the 440 mm sheet, with a 6 mm no-finish band each way; coverage per panel). Business and folded cards and
  the test-only switch (`TEST_PRODUCTS`, `useTestProducts`) are gone.
- `zones(product, sideId)`: the edge bands on all four sides (the safe line, 6.35 mm) and, on folders, the spine band
  (`kind: 'fold'`, `edge: 'spine'`).
- New: `passKind(pass)`, `passColour(pass)` (read from the id only; the list of passes is the main chat's),
  `passPrice(prices, sizes, pass, copies, min)` (the server's rule, above), `lamIncluded(finishes, passesUsed)` (the
  lamination is inside the finish price while a pass of a lamination kind is used).
- `SETTINGS.lookFlatUnderPx: 12` (used by F3).

The wiring (`// ed:` lines, commit "Wiring (main chat to review)"): `src/app.js` serves the products through
`finishesMod.forShop` only, drops the old option checks (`gloss.problem`, `badGloss`, the share link's check), names a
finish layer's process `'finish'` and its mask file `<order>-<product>-<side>_<PASS>`, labelled "Finish mask (black K100
PDF)" / «ماسك التشطيب (PDF أسود K100)» (the format id stays `gloss-pdf`); `src/products.js` drops the old gloss option
and the #306 lamination skip; `src/accounting.js`, `src/dispatch.js` and `public/js/admin.js` read `'finish'` where they
read `'spot-uv'`; `public/js/i18n.js` `fmt.gloss-pdf` reads "Finish mask PDF" / «ماسك التشطيب PDF».

## F2: the editor on `product.finishes` (done)

The #306 engine in `public/js/editor.js` (sections "Raised gloss (#306)") now reads `product.finishes` and saves #340's
layers. **The look and the controls are still #306's** (the Print | Gloss pill, the tick row, the tint): F3–F5 replace
them with the pictures'. One finish only can be chosen for now: spot UV (`toggleGloss`); the other passes come with the
cards (F5). The tests set any pass through the hook `setFinish`.

- **Saved on the parts:** `EXTRA_PROPS` has `finish`, `finishOnly`, `finishKept`, `blackHidden` (the last two for F6/F7,
  listed now so drafts stay stable) instead of `gloss`, `glossOnly`.
- **When it shows:** `glossCfg()` is `null` unless the product has `finishes` and `POD_GLOSS` knows it; otherwise
  `{ fin, rules, lamOpt, sides, on }`, where `on` is `finCopies() >= fin.min`. `glossSidesNow()` gives the sides only
  while `on`, so under 1,000 there is no pill and no layer (the greyed state with its reason is F4's). `finCopies()` is
  the item's copies: all quantity lines together, or the chosen pack's copies before the quantity box exists.
- **Passes in use:** `finPassesOn(sideId)` (pass → top-level parts on that side; a group counts once; photos never),
  `finPassesUsed()` (every side: the canvas for the side shown, the saved design for the others).
- **Price:** `finishTotal()` → `{ lines: [{ pass, price }], total }` (`total` is `null` if a price is missing);
  `refreshPrice()` adds it once per item. The matte lamination a finish needs is inside the finish's price (Management's
  question 28): the main chat does that in the data (the lamination has no price on the packs of 1,000 and more), and the
  editor's `optionsPrice()` adds every option exactly as the data says, like the server, with no rule of its own.
  (`POD_GLOSS.lamIncluded` is not used by the price; it is there for the cards' "inside the price" line, F5.)
- **Saving (add to cart):** `glossAddSide()` writes, per pass used on a side, in the passes' order,
  `sides['fin-<pass>-<side>'] = { parts }` and the file `fin-<pass>-<side>-print.png`, the K100 mask of that pass's parts
  only (`withPassOnly(pass, …)`, `exportFinishMask(side, pass)`: the same strips, 600 ppi cap, threshold, bleed box and
  trim clip as #306's). There is no `gloss-<side>` key any more.
- **Loading:** `fin-…` sides are skipped (they are the server's copies, not sides to edit). When the product has no
  finishes (switch off, another product), `glossStrip` drops `finish` / `finishOnly` parts as before.
- **Zones:** the folder's spine band is drawn as a vertical band between two dash-dot fold lines.
- **Removed (the #306 option, gone from the server in F1):** the option row and its chips (`glossRowHtml`,
  `glossChipHtml`, `glossChoose`, `glossUndoChoice`, `glossToastLift`, `glossPlaceChips`…), the greyed lamination and
  papers (`glossLaminationHtml`, `glossPaper*`), the folded card's Inside note, `st.options.gloss`.
- **The mask's size:** 600 ppi, lowered so the picture stays under 16 million pixels (the most a phone's browser can draw in
  one picture; `MAX_PRINT_PIXELS`): an A4 letterhead's mask is about **407 ppi**, a folder's about **271 ppi**. A mask that
  is lowered is rounded down, so it is never over the cap. (Known limit, below.)
- **The phone's note under the pill** (`pillRoom`): the room kept for it is its real height (at least 64 px), so a note that
  wraps to three lines in Arabic on a 360 px letterhead no longer covers the top of the design.
- **The preview** (`glossPreviewData`) gets the union of the side's passes, so it looks as before (F8 draws each kind).
- **The proof** (`public/js/gloss-proof.js`) reads `side.finishes[]` and draws the union of its masks in the same three
  views; the summary rows and the bare-side drawing (from the removed `proof.gloss`) are gone; the second tick shows
  when any side has finishes (F9 redraws the proof per finish).
- **Hooks for the tests** (`window.__editor`): `finState()` → `{ copies, passes: [{ pass, parts, price }], total }`,
  `setFinish(index | object, pass | null)` (one history step), `exportFinishMask(side, pass)`.

## F3: each finish's look, the one finish mark, text styles under a foil (done)

The pictures `img/s1`, `f03`, `s2`, `f16` of the #340 design (build file parts 1 and 7, ds-check-customer section 2) are
the spec; the numbers in the code are the approved design's (`mock/finish-draw.js`, `mock/finish.css`), written as ours.

- **One entry point for a part's look:** `POD_GLOSS_DRAW.paintFinish(ctx, silhouette, pass, { w, h, k, paper, dark, px })`
  in `public/js/gloss-draw.js` → `{ tier, short, box }` (`tier`: `flat` | `full` | `mark`). It draws on its own scratch
  canvas, so its punching out never erases what the caller drew. The editor uses it now; the proof and the preview move to
  it in F8–F9.
  - flat spot UV: #306's look, unchanged (white halo, violet outline, tint, 45° hatch);
  - raised gloss: the same plus the **lift edge** (the outline once more, 2 px right and down, `rgba(23,26,33,.6)`);
  - raised foil: solid metal in its colour, the one `#4a5160` outline (1.5 px), a light rim inside the top and left, the
    lift edge;
  - hot foil: solid metal, the outline, no lift, a 1 px pressed-in line inside the top and left;
  - holographic: hard bands at 60°; glitter: an 8 px tile of grains; white hot foil: white with the outline;
  - **on the black card** (folders' `finishes.blackCard`, read from the data): no outline on a foil, the lift edge turns
    light (`rgba(255,255,255,.35)`), a clear gloss is drawn in lilac.
- **The size floor**, by the part's shorter side on screen (CSS px, read from the shape itself, not its box), numbers in
  `gloss-rules.js` `SETTINGS`: `markHideUnderPx` 28 and more = full look and mark; `lookFlatUnderPx` 12 to 27 = full look,
  no mark; under 12 = outline and a flat fill (holographic and glitter flat silver). The floor now applies on every
  device (#306 hid the mark on phones only).
- **The one finish mark:** new `public/js/finish-mark.js` (`window.POD_FINISH_MARK`; runs in Node for the unit tests) and
  `public/css/finish.css` (prefixes `finish-` and `foil-` only), both loaded by `editor.html`. `parse(pass)`,
  `name(pass, lang)` («بصمة فويل ذهبي» / "Hot foil, gold"; the full name, the same words as the server's `passName`,
  tested for all 13 passes; `{ short: true }` only where a full name cannot fit, names.md), `svg(pass, { size, dark })`, `html(pass, lang)` (one
  `<span class="finish-mark finish-mark--<kind> foil-<colour>" role="img" aria-label="…">`), `draw(ctx, x, y, pass, px)`,
  `foilFill`, `FOILS`. The glyph says the material (a sparkle = a clear gloss, a dot in its colour = a foil); the disc says
  the height (a lift crescent = raised). The proof, the cart, the order page and the invoice will load this same file: no
  page draws its own dot. The CSS rules are two classes deep (`.finish-mark.finish-mark…`) so the site's list rules
  (`.layers li span { flex: 1 }`) never stretch it; a foil's grey ring is two classes deep too, or the base rule's violet
  would win (found in review, tested).
- **The editor** (`editor.js`, section "How a finish shows"): `glossSilhouette` draws each part in its pass's look
  (cached per object, pass, paper and zoom), `glossPaintList` draws the pictures and, from the floor up, the mark at the
  part's top-left (`glossMarkPoint`). Both layers: on the Print layer a finished part keeps its look and mark. Never in an
  export (exports render on another canvas; `ctx === canvas.contextContainer && !st.exporting`). Removed: `GLOSS_LOOK`,
  `glossFilled`, `glossGrown`, `glossMark` (the "no ink" slashed mark of #306 is gone: one mark per kind).
- **The corner overview** ("fault 10" of the build plan; `drawOverview`): it is a `toCanvasElement` picture, where the
  looks never went, so a finished part showed only as its print. The looks are now painted on it at its scale, without
  marks.
- **Zoom:** the silhouette cache stretched the old picture while the zoom moved and asked for a redraw 170 ms later, but
  that redraw found the zoom still different and asked again, for ever (a render every 170 ms, and never the true size).
  It now redraws once the zoom rests; the size floor needs the true size.
- **Text styles under a foil (Part 7, question 25):** only with the switch on, on a side that takes finishes. A text with
  a FOIL is drawn plain while it has the foil: `finPlain` / `finPlainSwap` switch its shadow, stroke and fill to the plain
  style during the draw and put them back after, so its saved `textFx`, shadow and fill never change and removing the foil
  brings the style back. The style row (phone strip and computer panel) is greyed (`finish-fx-off`: dashed chips, plain
  grey samples, none active, `aria-disabled`) with `finish.fxOff` under it, and a tap on it does nothing. A clear gloss
  leaves the styles alone in this stage: its stop is F6's check (`gloss-rules.js` `SOFT_FX` / `LETTER_FX` list them; they
  match `TEXT_FX` exactly, tested).
  - **Plain in what is printed too** (review decision, the «editor» chat): the ink under a foil is printed (the agreed
    data, `knockOut: false`), so a foil text's shadow or glow left in the print file would show beside the foil while the
    screen shows plain letters. `finPlainAll` is applied in `withArtworkOnly` (every print file, finish mask, merge
    picture, SVG and preview layer), `exportPreview` (the cart picture) and the overview. Its mask is therefore the plain
    letters only.
- **The gold style's name:** on letterheads and folders with the switch on, `fx.gold` reads «تدرّج ذهبي (طباعة)» / "Gold
  gradient (print)" (`fxName`), so a printed gold is never taken for foil; «ذهبي» / "Gold" everywhere else.
- **Words** (`public/js/i18n.js`, one block after `fx.ocean`, each line `// ed:`, in the wiring commit): `finish.<kind>`,
  `.sub`, `.short`; `finish.plain`, `finish.withColour`, `foil.<colour>`, `paper.blackcard`, `fx.gold.print`,
  `finish.fxOff`, `finish.only`, `finish.only.short` (the last two for F4's layers list).

## F4: the Finishes layer and pill, the sheet's row and the packs, under 1,000, kept parts (done)

Management's approval (6 Dec 2026, on the #340 pictures): "Yes and do recommended for all", with question 23 (under 1,000
the Finishes half shows greyed) and question 24 (lowering under 1,000 with finishes placed asks first). The spec: the build
file's Parts 1, 2, 3 (points 1 to 4; point 5 is the black card's, F7), 12 and 14, and the pictures `img/s1` (f02, f03,
f16), `f01`, `f11`, `f22`, `f23`, `f24`, `fb-s3` and `f04`. All of it is in `editor.js`, section "F4 (#340)" after
`finSideWord`, and around the pill (`renderGlossSwitch`) and the quantity box (`renderQty`'s listeners).

- **The pill and the layer (Part 1).** `#method-pill` (phone) and `#method-chips` (computer) carry «طباعة | تشطيبات» /
  "Print | Finishes"; the panel's heading is the layer's name per side (`finish.layerName` with `finSideWord`: «تشطيبات
  الورقة» on a letterhead, the folder's side on a folder). The notes: `finish.printNote` once, right after the product
  sheet closes, while nothing is used (`setSheet`; it goes when she picks something); `finish.empty` on the layer with
  nothing used (alone on a phone; on a computer `finish.empty` or `finish.layerNote`, then `finish.follows`, under the
  switch). `setFinishLayer` is the same function as `setGlossLayer` (the old name stays on `window.__editor` for the tests).
- **Under 1,000** (`glossPillShown()`): the pill shows while the product has finishes, at any count; the Finishes half is
  greyed (`finish-grey`, `aria-disabled="true"`, still focusable) with the tag «من ١٬٠٠٠» (`finish.from`). A tap asks
  (`askFinishMin`, `POD.ask`: `finish.minAsk.title.*`, `finish.minWhy.*`, `finish.minGo.*` with the new total,
  `finish.minAsk.no`); Escape, Back and a tap outside are «مش دلوقتي», and nothing changes by itself. No layer, no looks,
  no price under 1,000 (`glossCfg().on` is false), as before.
- **The chip** (`renderFinishChip`, `#finish-chip`, phone only): at the far end of the pill's row while finishes are used,
  «٤ تشطيبات، +٣٬٤٠٠ ج.م.» (`finish.chip`, the count from `finish.count.*` and `finishTotal()`); the count alone when the
  whole text does not fit beside the pill (the biggest case).
- **The product sheet's row (Part 2)** (`finRowHtml` / `renderFinishRow`, in `#finish-row-box` under the quantity box): the
  label «التشطيبات»; `finish.kept` when kept parts exist; the plain 44 px button `finish.go` (closes the sheet, opens the
  layer); four information rows (not controls), one per kind (`finRowKinds`): the mark (`POD_FINISH_MARK.html`), the name
  and its trade name, the price at the end (`POD_GLOSS.passPrice` on `product.finishes.prices`, one per kind; a foil's
  «+{price} للّون»; `finish.noPrice`; under 1,000 the tag «من ١٬٠٠٠», never struck through). A kind in use shows
  `finish.inDesign` (a foil: its colours) and what it adds now; then `finish.sum`, `finish.rowHelp`, `gloss.days`. Revise
  after paying (`st.revise`): only the order's finishes, no prices, `finish.paid`, no pill. A view-only link: no row.
- **The packs (Part 2's fault).** Six packs fit the table at 360 (`qty-many`: fixed layout, narrower cells); the label over
  the packs of a product sold in packs reads `panel.packs` «الكمية» / "Quantity" (it said «المقاس» / "Size"; not
  `qty.title` «العدد», the quantity box's own label right under it: a word of ours, as the build file names none).
- **Under 1,000 in the row (Part 3, point 1).** The rows keep their look (names in regular weight, the tag lighter: f22),
  then `finish.minWhy.*` and the full-width button `finish.minGo.*` with the new total (`finMinTotal`). It acts at once
  (`finGoMin`): the quantity becomes ONE pack of 1,000 (her other lines are replaced), with the toast `finish.minDone.*` and
  «تراجع» giving back every line (`finQtySnap` / `finRestoreQty`).
- **Lowering asks first (Part 3, point 3).** One gate, `beforeCopiesChange(next, { from, snap })` (with `finNeedsAsk`, so a
  change that needs no question stays immediate), called before the change from the size chips (`#sizes`), the steppers,
  a removed line, and a typed box (when its number is finished; the count before is taken at every box entered). The pack
  switch (`packSwitch` / `cheapestPacks`) keeps the copies exactly, so it never lowers them. The question: `finish.less.title`,
  `finish.less.body.*` with `{have}` in the product's unit (`finHave`), `finish.less.only.*` when some parts are finish-only,
  `finish.less.yes` / `finish.less.no.*`. Yes: every part's `finish` moves to `finishKept` (saved; `EXTRA_PROPS` lists it),
  finish-only parts are hidden (places kept; never in a print file: `hideGlossOnly` hides every finish-only part anyway), the
  price drops the finishes, the toast `finish.less.done` with «تراجع». No: nothing changes (a typed box gets its lines back).
- **Kept parts (Part 3, point 4).** Back at 1,000 nothing returns by itself; the row shows `finish.kept` with
  `finish.kept.back` (the one primary, «رجّعها +{price}») and `finish.kept.drop`, stacked at 360, 44 px each. Back:
  `finishKept` → `finish`, finish-only parts shown (`finBringBack`); drop: the memory removed, finish-only parts deleted
  (`finDropKept`); each with its toast and «تراجع». A saved draft or design reopens with them kept.
  - **Each Undo acts on exactly what its step moved** (review): `finKeepAll(list)` and `finBringBack(list)` return the parts
    they moved and take a list, and `finDropKept()` returns its own `undo` (the deleted parts back at their places in the
    stack, the memory back on the others). Before: "go on without" brought back parts kept by an earlier order, «رجّعها»
    kept aside parts placed since, and «امسحها» was the history's step back (it undoes whatever was done last, and the
    history starts again after a pack change).
- **The layers list (Part 1).** A finish-only part is tagged `finish.only.short`; a printed part with a finish shows its
  finish's mark and short name («بصمة فويل ذهبي», `POD_FINISH_MARK.name(pass, lang, { short: true })`; the mark is hidden
  from screen readers there, the name beside it is read once). Review: it read «لمعة» / "Gloss" even on a foil (names.md:
  never a bare «لمعة» or «فويل»). A finish-only part kept aside has no row (it is hidden on the page).
- **The page's room on a phone** (review; `finRoom` and the end of `fit()`). The pill sits under the check chip (top 60,
  44 px) and its note under it (top 112), so #306's equal room above and below (`pillRoom`) left the page's top and its
  size label under the pill row on the Print layer, and under the note on the Finishes layer. With the finishes pill on a
  phone, the room above is the pill row's or the note's foot plus `FIN_LABEL_ROOM` (30 px, the label over the page and a
  gap), the room below the meter's (`GLOSS_METER_ROOM`) or the buttons' row (64). Where the scroll cannot place the page
  (a canvas shorter than the stage is centred whole; a scroll cannot go under 0), the page is moved inside the canvas by
  what remains (`viewportTransform[5]`), never off it. Pictures s1, f03, f16 and f22 show it so.
- **Fact 1** (`syncFinishRowOpen`, `finish-row-open` on `<body>`, `st.finRowOpen`): on a phone with the finish row open in
  the strip (today's tick row; F5's cards take its place and keep this: anything with `data-finish-row` in the strip
  counts), undo, redo, more-products, live preview and the meter step aside, the note goes, and `fit()` gives the design the
  bottom's room (on 360 × 640 the page box is at least 120 px tall). They come back when the row closes.
- **Fact 2** (the «حافة» tag, `st.edgeTagBox`): it starts at the trim line (it sat astride it, into the size label above
  the page), keeps to the middle of a folder's left panel (never on the spine band), and steps down off the DPI badge and
  the size label if they would meet.
- **Fact 3** (wiring, `styles.css` ~580): the rule that hides the check chip's words at 820 px and below is
  `button.check-chip span`; the dashboard's tick chips (labels with the same class) keep their words.
- **Part 12:** nothing of "let our team place it" was left in the editor's files (searched).
- **Words** (`i18n.js`, one block after `finish.only.short`, each line `// ed:`, in the wiring commit): the Part 14 keys
  used here, and `panel.packs`.

## F5, part 4: choosing a finish and a foil colour (done)

Management's approval (6 Dec 2026, on the #340 pictures): "Yes and do recommended for all". The spec: the build file's Part 4
(its states table) and Part 14, the UX spec's line "tapping a part selects it and opens the finish row" (it replaces
#306's tap that turned spot UV on or off) and its story steps 5 to 11, and the pictures `f04`, `f05`, `f06`, `f11`, `f30`,
`f40` and `f04-ar-360-640`. All of it is in `editor.js`, section "F5 (#340 part 4)" where #306's tap and tick row were.

- **A tap selects.** #306's tap that turned spot UV on or off (`toggleGloss`, its `mouse:down/move/up` listeners) and its
  tick row (`glossTickHtml`, `[data-gloss-tick]`) are gone, and `toggleGloss` is gone from `window.__editor`. A tap on a
  part on the Finishes layer only selects it (printed parts stay locked); its cards open.
- **The cards** (`finishCardsHtml(o)` with `finModel`, `finCardHtml`, `finColoursHtml`): in `#el-strip` on a phone, the first
  thing in the properties panel on a computer (`#props > .finish-pick { order: -2 }`, before a text's own settings, which
  styles.css lifts to the top for the Print layer). Title `finish.pick` with the part's name in quotes; one radio group
  named by it: «عادي» (`finish.plain`) and the kinds the product allows, each with its name, and on line 2 its mark and
  its price for the copies now (`+{price}`), or `finish.inUse.short` when another part uses it (accessible name adds
  `finish.inUse`). Phone: three columns by two rows; computer: two columns. A foil card opens its colours (a second radio
  group `foil.colour`, 28 px discs, raised foil 5, hot foil 6 with white last): on a phone they take the cards' place with
  a back link `finish.back` (f05); on a computer they open under the cards, no back link (f11). Nothing is applied until
  a colour is tapped; after it the colours stay with it checked (f06). A colour another part uses carries a tick and
  costs nothing more. The line under the colours: `foil.pick`, then `finish.logoFoil` (a logo), `foil.tickNote` (a tick
  shows) or `finish.foilNote`.
- **One function for every choice, `chooseFinish(o, pass|null)`**: one history step; the hook `setFinish` calls it. Toasts
  with «تراجع» (`finUndoStep`: an inverse step and a new commit): the first use of a pass on the design → `finish.added`
  ({for}: `finish.for.sheets` / `.folders`); the last part of a pass leaving it → `finish.gone`; a change from A to a new B
  → `finish.added`. Refused: a photo, a kind the paper rules out, a new pass past the limit, «عادي» on a finish-only part.
- **Photos**: the whole grid greyed (dashed, `aria-disabled` on the group and the cards), `finish.photo`, a tap does
  nothing. **A finish-only part**: no «عادي»; a bin card (today's delete word and icon, outside the radio group).
- **Paper** (folders' `notOn`): a kind that does not go on the paper is greyed with `finish.tag.paper.<paper>` (regular
  weight, whole, never cut); under the cards `finish.notWith` (the greyed kind tapped last, else the first) and the 44 px
  link `finish.changePaper` (`finChangePaper`: the product sheet on a phone, the swatches on a computer). Choosing a paper
  some USED finishes do not go with asks first (`finPaperAsk`, at the top of `pickColour`): No changes nothing; Yes
  removes those finishes on every side (printed parts back to «عادي», finish-only parts removed) as one step of the side
  shown, then the paper changes.
- **Lamination** (folders' `lamination`): a kind that needs matte, chosen while the lamination is not matte, sets it to
  matte (`st.options`, as a tap on the chip) with the toast `finish.lamChanged`, whose «تراجع» puts back BOTH the
  lamination and the finish. The canvas history does not hold the options, so the main Undo button puts back the finish
  only (said in the code). While such a kind is used the other lamination chips are greyed (`finLamLock`, `aria-disabled`,
  `finish.tag.not`) and a tap on one only shows that tag as a toast.
- **The limit** (`maxPasses`, none in the data yet): counted on the OTHER parts (so a part that alone uses pass A may still
  switch to B at the limit); the unused cards and colours greyed with `finish.tag.max` and the line `finish.max.*`.
- **Keyboard**: a roving tab stop per group; arrows only MOVE the focus (every choice changes the price and shows a toast:
  my reading), Left/Right follow the page's direction, Up/Down by row, Home/End; Space or Enter chooses. The arrows stop
  there (`stopImmediatePropagation`), so they never move the part. The focus goes to the first (or checked) colour when the
  colours open, and back to the foil's card from the back link.
- **The page's room on a phone with the cards open** (#340 fact 1, review of F5): with the 158 px cards a 360 × 640 phone
  kept a page 98 px tall (the approved f04-ar-360-640 has about 125). Fixed in `finRoom` / `fit()`: with the row open the
  label keeps only its line (`FIN_LABEL_ROOM_OPEN` 20 px), the foot keeps an 8 px gap (nothing floats there then), and a
  canvas shorter than the stage is moved down by its top margin so the page sits in the room (the stage's flex centred
  the whole canvas, so the page could not go lower than its edge). Fabric reads the canvas's place on every pointer event
  (`getPointer` → `calcOffset`, read in the vendored 5.3.0 file), so taps land where they are drawn. Now 123 px.
- **The bubble on a phone** (review of F5): on the Finishes layer a printed part shows no floating bubble on a phone (it
  covered the page at 640 px; the phone pictures f04, f06 and f04-ar-360-640 show none; f30 shows copy and delete under a
  printed logo, the only picture that does: I followed the three). A finish-only shape keeps copy and delete; the
  computer keeps its bubble (f11).

Words (in `i18n.js`, each line `// ed:`): `finish.added`, `finish.back`, `finish.back.aria`, `finish.changePaper`,
`finish.foilNote`, `finish.for.folders`, `finish.for.sheets`, `finish.gone`, `finish.inUse`, `finish.inUse.short`,
`finish.lamChanged`, `finish.logoFoil`, `finish.max.few`, `finish.max.many`, `finish.notWith`, `finish.paperAsk.*` (five),
`finish.photo`, `finish.pick`, `finish.tag.max`, `finish.tag.not`, `finish.tag.paper.*` (five), `foil.colour`, `foil.pick`,
`foil.tickNote`, `foil.title`.

## F5, part 8: the design comes close on a small part (done)

Management's approval (6 Dec 2026, on the #340 pictures): "Yes and do recommended for all", so question 26 (13 in the UX
spec) is option B, the close-up. The spec: the build file's Part 8 (its states table) and the UX spec's table for question 13
("States of (b)", which gives the rule in full), and the picture `f07-ar-360-pair` (a: the fit size; b: close on the
company name, the corner picture with «شوف القطعة كلها»). All of it is in `editor.js` next to the lantern's `syncPlaque`.

- **When** (`finishCloseUp()`): a phone, the Finishes layer (or the black card), 1,000 copies or more, ONE part chosen
  (not a group of chosen parts) and the finish row open (`st.finRowOpen`), and the zoom is the editor's (`st.zoom <= 1.01`,
  or a close-up of ours: `st.closeUp` equal to the zoom, `finCloseOurs`). Never on the Print layer, under 1,000, view-only
  or on a computer. The finish row is the element strip, not a sheet, so it does not stop it; a real sheet, the preview
  and the files being made do. It runs from the selection's created / updated / cleared, `mouse:up`, and
  `syncFinishRowOpen` (the row opening or closing, and each redraw of the strip while it stays open).
- **How far** (the settings object `CLOSE_UP = { px: 28, floors: [12, 28], margin: 48, grow: 1.25, max: 8 }`, the build
  file's "settings you may tune"): the zoom at which the part's SHORTER side on screen is 28 px, never so close that its
  longer side passes the stage's width less 48 px, never past 800%. The part's sides are measured at the editor's own fit
  size with the row open (`getBoundingRect(true, true)` × the viewport's scale ÷ `st.zoom`).
- **Only when it helps:** the view moves only when the zoom takes the part's shorter side OVER a floor it is under now,
  12 px (its full look) or 28 px (its mark), and the new zoom is at least 1.25 times the one now. The build file's Part 8
  says only "under a floor (12 or 28 px)"; its examples (the band and the 1 mm line stay) follow the UX spec's fuller rule,
  which is what is built: the band (13.5 px, already in its full look, its width letting it reach 20 px at most: no mark)
  and the 1 mm line (2 px, 3 px at most: a hairline shows no height) stay; a long thin name across the page comes as close
  as its width allows if that takes it over 12 px. (The helper's first build used "under 28 px" alone, and a hairline
  across the page came close: changed in the review.)
- **Where:** in the room the page has (F4's `finRoom`: under the pill row, nothing under it with the row open), clear of
  the corner picture (`finCloseCentre`). The corner picture with «شوف القطعة كلها» shows while close, in the room's top
  corner under the pill, about 155 px high on a phone; a small part centred in the room landed half under it (found
  checking `f07b` against the picture, where the part is clear of it). So the part goes to the room's middle, under the
  corner picture, or beside it, whichever hides the least of it (under the picture or past the room), each place as far
  as the stage can scroll towards it (Chrome counts an RTL stage's `scrollLeft` from 0 down to minus the overflow). The
  corner picture is drawn at once for this (not 250 ms after the render), so its place is known.
- **Another part chosen** (also from the layers list): the same rule from the fit size; back to the fit size if the new
  part needs no close-up and the zoom is still ours.
- **The way back:** nothing chosen (empty paper, the row closed, the phone's Back, which lets the part go through #141's
  `syncBack`) → the fit size if the zoom is still ours. «شوف القطعة كلها» under the corner picture (`#overview-all`,
  `bar.wholeItem`, existing: no new words) and ⤢ share `finCloseWhole`: the whole sheet, the part still chosen, and no
  close-up again for it (`st.closeDone` holds the last part the rule was worked out for) until another part is chosen.
  On the Finishes layer on a phone the button is 12 px text and a 44 px target (`.overview.finish-close`).
- **Her own zoom:** a pinch, the zoom buttons and Ctrl + wheel make the zoom hers (`st.closeUp = null`); nothing moves
  again until she is back at the whole sheet. Zoomed before choosing: nothing moves. The pinch also puts the finger
  "up" (`fingerDown`), since it swallows the finger's own `mouse:up`.
- **A finger down** (or a finish-only shape being dragged): nothing moves until it lifts (the lantern's `fingerDown`).
- **No animation:** `setZoom` has none, so under "reduce motion" the zoom is at its value in the same turn (tested).
- **Not fighting the lantern or `autoFocusPrint`:** `syncPlaque` now returns at once for anything but a lantern (it used to
  clear `st.closeUp` for every other product, which would have wiped ours), and `finishCloseUp` returns for a lantern.
  `fit()`'s deferred `centerOnPrint` skips while a finish close-up of ours is on (it undid the centring a frame later); a
  lantern's plaque close-up keeps it as before. `autoFocusPrint` runs only at load, on a product or side change and after
  a sheet closes, never on a selection, and does nothing on a print area as big as a letterhead's or a folder's.

## F6a, part 5: the list «التشطيبات في تصميمك», the chip that opens it, the meter per finish (done)

Management's approval (6 Dec 2026, on the #340 pictures): "Yes and do recommended for all". The spec: the build file's Part 5,
its Part 14 words and Part 6's "Faults to fix with it" (the meter's three faults), the UX spec's 4.4 (the list's states) and
6.1 (the meter), and the pictures `f07-ar-360` (four finishes, the chip, one meter row), `f11-ar-1366` and `f12-en-1366` (the
computer's panel). There is no current picture of the phone's sheet (`f08` is out of date): it is built from Part 5's words
in the style of the editor's other bottom sheets. All of it is in `editor.js`, section "F6a (#340 part 5)" after F5's cards,
and next to #306's meter.

- **The list's rows** (`finListModel` → `finListParts` → `finishListHtml`): the pack and its price («١٬٠٠٠ ورقة ١٬٥٠٠ ج.م.»,
  `finHave`); a paper with its own price right under it (the black card's, from the product's paper prices: `paperPriceOf`);
  one row per finish or foil colour in the fixed order of `finishes.passes` (flat gloss, raised gloss, raised foil colours,
  hot foil colours), each with its mark (`POD_FINISH_MARK.html`, hidden from screen readers: the name beside it is read
  once), its name, `finish.parts.*` and its price; on a folder whose finishes use the matte lamination, `gloss.included`; the
  total (`finish.total`). At most 13 rows (2 + 5 + 6). With nothing used, `finish.empty` (the sheet's foot goes).
- **The sums** (`finListSums`): the same sums `refreshPrice()` makes (`cappedTotal(qtyLines())` + `finishTotal()`), so the
  total is the price on the page and, with the server's own rule for the finishes, the cart's quote (tested on letterheads
  and folders). The paper row is what the chosen paper adds; the pack row is the rest, so the rows add up to the total.
  *Review:* `unitPrice(size, colour)` now prices each quantity line with ITS OWN paper, as the server's `unit(size, colour)`
  does (src/app.js); before, a line on another paper was priced with the design's (only the black card has a paper price,
  so it can only matter once F7 makes the black folder orderable; the pack-saving hints still use the design's paper: F7).
- **Where it lives** (`finListEnsure`, `renderFinishList`): a computer, a section of the panel under the Print | Finishes
  switch (`#finish-list-box` in `#method-field`), only while a finish is used (the layer's own note says what to do when none
  is); a phone, a bottom sheet (`#finish-list-sheet`: a faint scrim, a dialog card with its head and ✕, a body that scrolls,
  a foot with the total that stays), at most 62dvh. It is redrawn on every change of the design (from `glossRefresh`) and of
  the language, and closes by itself when there is nothing to show it for (a computer's width, under 1,000).
- **The chip** (F4's `#finish-chip`, now a `<button aria-haspopup="dialog">`): a tap opens the sheet (`finOpenList`). The
  sheet holds the focus (Tab goes round its own buttons), Escape, ✕, the scrim and the phone's Back close it
  (`POD.backStep`, as the other sheets), and the focus goes back to the chip (`finCloseList`). On a computer the same hook
  brings the panel's section into view (the chip is a phone's part).
- **A row's tap** (`finPulseRow`): its parts on the side shown pulse twice on the canvas (`FIN_PULSE = { pulses: 2, ms: 600,
  calmMs: 1500, colour }`, the build file's "settings you may tune"; an outline in the finish violet over a white halo, drawn
  `after:render`, never in a file or the preview), and the row stays marked (`st.finListMark`, `aria-current`). Under
  "reduce motion" the outline simply stays for 1.5 s, with no movement.
- **The bin** (`finRemoveEverywhere` → `finTakeOff`): one 44 px button at each finish row's end, named `finish.removeAll` and
  the finish. It takes that finish off every part on every side (a printed part goes back to plain; a finish-only part is
  removed), as ONE history step (one `commit()`), and shows `finish.removedAll` with «تراجع» (`finUndoStep`, as F5's toasts:
  the inverse, saved as one more step); the main Undo takes the one step back too. The sheet stays open (the row goes; with
  the last one it says `finish.empty`) and the focus moves to the next bin. While the sheet is open its toast goes above the
  sheet's card (`finListToast`), so it covers no row (tested).
- **The meter per finish** (`finishCoverage(sideId)`, which replaces #306's one number; `glossCoverage()` now returns the
  worst share, for the old callers): `{ [kind]: { raw, pct, panel } }` for the kinds in use on the side, each kind's colours
  counted TOGETHER (all raised foil colours are one union) and two parts over each other once; on a folder each panel by
  itself (the outside sheet's halves; the front is the right half, on an Arabic page the left, as `newThingArea`), the worse
  one named; `pct` is the whole percent, never 0 for a kind in use (a sliver reads 1%). The numbers are each part's real
  drawing at 4 px per mm over the trim, as #306's. **F6b's checks call `finishCoverage(sideId)` per side for the numbers**
  (only the side shown has live parts; letterheads and folders have one side).
- **The warn and stop numbers per kind** (`gloss-rules.js`, `coverageNumbers(kind)` and `coverageLevel(pct, kind)`; the map
  `COVERAGE_BY_KIND` is empty): F1 gave one pair for every finish (30 and 50, Management's samples, "the same for the foils,
  said to be samples"), so every kind reads the spot UV pair until a printer quotes another; a kind's own pair goes in the
  map, and the server reads the same file.
- **The meter's rows** (`finMeterRows`, `finMeterWorst`, `finMeterRowHtml`, `renderGlossMeter`): one row per finish in use,
  starting with its mark: «لمعة مسطّحة على ٤٪ من الورقة» (`finish.meter`; on a folder «وش الفولدر» / «ضهر الفولدر», the
  worse panel); no tag at 0, «تمام» up to the warn number, `finish.meter.warnTag` («كتير») over it, `finish.meter.stopTag`
  («كتير أوي») over the stop number (a share just over the line never reads the line's own number: 30.4% reads 31%, «كتير»);
  «—» and an empty bar while a part is dragged or a kind is not counted yet (`finish.meter.busy`). A computer's line under a
  warning or a stop: `finish.meter.warn.gloss` for the two clear glosses (the copies can stick together),
  `finish.meter.warn` for the foils, `finish.meter.stop` (sheets and folders: the old `gloss.meter.*` words said «الكروت»).
  A phone's stage and a computer's panel show the WORST row only (a stop, then a warning, then the highest share); the
  check sheet shows every row. With nothing used there is no meter (`glossMeterOn` needs a finish in use; picture `f03`:
  the empty layer shows only the note).
- **Part 6's three faults of the meter, fixed:** (1) the computer's sticky row stuck 16 px under the panel's top and the
  panel showed through above it: a white strip as tall as the padding is painted above it (`styles.css`,
  `.gloss-meter.in-panel::before`); (2) a toast covered the meter row on a phone: the meter is `data-toast-clear`, so the
  toasts go above it (`common.js`'s rule, unchanged); (3) the card words, above.
- **Words** (`i18n.js`, after `finish.pick`, each line `// ed:`, in the wiring commit; copied from Part 14): `finish.list`,
  `finish.meter`, `.busy`, `.stop`, `.stopTag`, `.warn`, `.warn.gloss`, `.warnTag`, `finish.removeAll`, `finish.removedAll`,
  `finish.total`. Existing ones used: `finish.parts.*`, `finish.empty`, `finish.side.*`, `gloss.included`, `gloss.meter.ok`,
  `cp.undo`, `bar.close`.
- **Hooks** on `window.__editor`: `finishCoverage`, `finMeterRows`, `finMeterWorst`, `finishListHtml`, `finListSums`,
  `openFinishList`, `closeFinishList`, `removeFinishEverywhere`, `pulseFinishRow`, `finPulseState`.

## F6b, part 6: the checks before the cart, the stop at add to cart, the cart entry, the server's recheck (done)

Management's approval (6 Dec 2026, on the #340 pictures): "Yes and do recommended for all", and, the same day in the «editor»
chat, **"Gloss OK, foil stopped"** for a finish over a photo (posted on #340). The spec: the build file's Part 6 (the checks
table, the states, the faults), Part 1's states (the stop outline, a part waiting for its finish), Part 14's words, the UX
spec's 4.5 and its checks table, and the pictures `f28-ar-360` (the check sheet) and `f29-ar-360` (a stop at add to cart).

- **The rules, per kind** (`gloss-rules.js`, shared with the server): `checkElements(elements, ctx)` reads each kind's own
  numbers (`numbers(kind)`, the map `NUMBERS_BY_KIND` empty: every kind reads `SETTINGS`, as F6a's `coverageNumbers`). Per
  part: text under its stop size (`finish.check.textStop`, the Arabic floor for Arabic letters) or under the good size
  (`.textWarn`); a shape's line under its stop or good width (`.lineStop` / `.lineWarn`); the edge band or out of the trim
  (`.edge`) and a folder's spine (`.fold`), touching passes; soft looks (`.soft`, with `finish.what.*`: a gradient, a shadow,
  see-through under 0.995; read by `softOf(part, kind)`: under a foil a text is drawn plain, so only its see-through counts;
  under a clear gloss the letters-only styles «إطار» and «ستيكر» keep their looks, `FX_WHAT` names what each other style
  adds); a FOIL finish-only part over a photo (`.photo`; flat and raised gloss over a photo pass with nothing said:
  Management's decision); white foil on a light paper (`.white`, a warning: `lightPaper(hex)`); a big solid area (`.big`, a
  warning). Then a finish no longer offered or not on this paper (`.off`, one stop per finish naming its parts:
  `offReason`), more finishes than the limit (`.tooMany`), each pair: the same finish too close (`.gap`, a warning), two
  finishes too close (`.mixGap`, a warning, the stricter kind's number), two finishes on the same pixels (`.overlap`, a
  stop); then the coverage per kind (`finish.meter.warn` / `.stop`, F6a's numbers). A part **waiting** for its finish (a
  finish-only part with no finish) is one stop, `finish.check.waiting`, and nothing else is checked on it. Where it comes
  from (UX spec 4.6): on the black card, a text or shape added while no finish is in use yet waits for her choice (F7
  builds that); today the Shapes tool gives a new shape flat gloss and the cards never leave a finish-only part without
  one, so only an older or hand-made draft can hold one. `group()` keeps the first
  three of a kind and adds `gloss.check.more`.
- **The editor's side** (`editor.js`, after F6a's section): `finishIssues(sideId)` (the old `glossIssues` is an alias)
  builds the elements from the canvas (its finish, name, kind, Arabic or not, points, box in mm, thinnest line `finLineMm`,
  soft looks `finGradient` / `finShadow`, over a photo), the zones per kind, the coverage (`finishCoverage`) and the pairs on
  the same pixels (`finOverlaps`: the two parts drawn at 4 px/mm over their boxes' overlap only, at most
  `FIN_OVERLAP.maxPairs` pairs, only with two finishes or more in use), runs the rules, and gives the editor's issues
  (`fin: true`, `stop: true` for a stop, the words ready). It also sets `st.finWaiting` (the waiting parts: the stop
  outline with its light red fill, Part 1) and the bands to outline red. The black card's hidden photos (`blackHidden`,
  set by F7) are one more warning, `black.check.photos.*`. *Review:* the pixel work runs on every check, and the check
  runs every frame of a drag; while a finger is down it reuses the last counts (`st.finPixLast`), and `mouse:up` now runs the
  check again once the drag is over (Fabric's `object:modified` runs one still inside the drag), so a part dragged onto
  another finish is stopped as soon as she lets go (tested with a real mouse drag).
- **The check sheet** (Part 6, picture f28): on a phone, the meter rows, then the list, then the legend (Part 6's fault: the
  legend showed before the list; `styles.css` now gives `body.sheet-check #sec-check.gloss-order` its column, as the sheet's
  own rule was more specific). Each finish line starts with its mark (`finLineMarks`: both marks for a pair, the meter row's
  for a share), on the line's first line beside ⛔ / ⚠ (`finish.css`). The legend (`glossLegendHtml`): «ممنوع التشطيبات
  هنا» (`finish.legend.none`), the spine line on a folder, then one entry per finish IN USE (mark and name). The chip's
  words: `check.ok` («جاهز للطباعة»), on the black card `check.ok.make` («جاهز للتنفيذ»).
- **Add to cart** (`finishCollect`, `finishJump`; before `glossCollect` / `glossJump`): a stop blocks it with a red toast
  (`finish.stop.*`, counting the stops before grouping: «في حاجتين في تشطيبات الورقة لازم يتصلّحوا قبل ما تضيف للسلة.»),
  the Finishes layer opens on the first side with a stop, its first red part is chosen (the list's first red line names the
  same one), the chip red; a waiting part chosen shows `finish.pickOne` first under its cards. *Review (picture f29):* the
  jump shows the WHOLE page with the part chosen (`st.closeDone` set, a zoom from before put back): F5's close-up came close
  onto the small part and the page looked empty. Warnings go to today's dialog and, with «أضف للسلة برضه», to the design's
  `clientChecks`, one id per kind, the finish named, numbers as numbers: `finishText`, `finishGap`, `finishMix`,
  `finishBig`, `finishCover`, `finishWhite`, `blackPhotos` (words `pf.finish*`, `pf.blackPhotos` in `i18n-gloss.js`).
- **The cart entry** (promised to the main chat on #340): an item with finishes gets `color: { id }` and `finishes: [{ pass,
  name: { en, ar }, price }]` in the fixed order of the passes (`cartFinishes`, from `finishTotal().lines`: the design's
  answer holds no priced lines); the lines equal the server's quote (`items[0].finishes`, tested). An item without finishes
  gets neither key (byte for byte as before).
- **Words** (`i18n.js`, each line `// ed:`, in the wiring commit; copied from Part 14): `finish.check.*` (17 keys with
  `tooMany.few` / `.many`), `finish.stop.one` / `.two` / `.few` / `.many`, `finish.legend.none`, `finish.what.*` (3),
  `finish.pickOne`, `black.check.photos.*` (4). `pf.finish*` and `pf.blackPhotos` (7) are in `i18n-gloss.js`, beside #306's
  `pf.gloss*` (the proof and the dashboard read them from there).
- **Hooks** on `window.__editor`: `finishIssues`, `finishCollect`, `finishJump` (with `glossIssues` kept).
- **The server's recheck** (`src/gloss.js` `finishCheck(product, editorBySide, { paper })`, called by the design route in
  `src/app.js` right after `finishesMod.problem`, with the switch on; one line, `// ed:`, in the wiring commit): it repeats,
  from the stored editor JSON, only the stops that are clear cases (the code plan: the server only approximates rotation and
  groups, so it keeps to what it can read for certain and never refuses what the editor let through). It returns `null` or
  `{ key, side, name }` of the first stop, and the route answers `400 finishCheck` (words in `src/i18n.js`). A design with no
  finished part returns at once (no cost; old designs are never touched). The stops:
  - `off`: a part's `finish` that the product does not offer (or the old `finish: true`), or that does not go on the paper
    (`finishes.notOn`). The layers themselves, and more finishes than `maxPasses`, are `finishes.problem`'s (F1).
  - `text`: a finished text under its kind's stop size (`rules.numbers(kind)`: `textStopPt`, or `textStopPtArabic` for a text
    with Arabic letters), its points from `fontSize × scaleY` and the side's own pixels per inch (`rules.textPt`).
  - `edge` and `spine`: the part's ROTATED box (its four corners through `angle`, `scaleX/Y`, `originX/Y`; `cornersOf`) out of
    the trim, or overlapping the edge band or a folder's spine band (`rules.zones`), by a separating-axis test
    (`overlapPoly`); touching passes. The editor tests the part's upright bounding box, which is never smaller, so the editor
    is the stricter of the two and a rotated part it lets through always passes here.
  - `soft`: read by the editor's own rule, `rules.softOf(part, kind)`, so the two lines are the same: a gradient fill or
    stroke, a shadow that shows (a blur or an offset; a shadow given as a string is a doubt and passes), an opacity under
    0.995; a text's style is read as the editor reads it (the letters-only styles «إطار» and «ستيكر» keep their looks under a
    clear gloss, Part 7; under a foil a text is drawn plain, so only its opacity counts). *Review:* the first version stopped
    every shadow (the «ستيكر» style has one) and every opacity under 1; fixed, with tests at each line.
  - `cover`: a finish-only part in a FOIL over a photo (an `image` with a JPEG source that is not a logo: `isPhoto`), by
    their rotated boxes (Management, 6 Dec 2026, in the «editor» chat: **"Gloss OK, foil stopped"**: flat gloss and 3D raised
    gloss over a photo pass, with nothing said; posted on #340). The editor's photos (any picture that is not a logo or a
    drawing) are more than the server's (JPEG only), so the server never refuses one the editor let through.
  - Left to the editor only (they need the parts' pixels or are warnings): two finishes on the same pixels (`overlap`), a
    line's width, the coverage per kind, a part waiting for its finish (a finish-only part with no finish prints nothing on
    the server's side, so it does no harm there), and every warning.
- **The warnings the customer accepted** (`src/preflight.js` `CLIENT_IDS`): `finishText`, `finishGap`, `finishMix`,
  `finishBig`, `finishCover`, `finishWhite`, `blackPhotos`, cleaned like every id (numbers stay numbers, strings cut at 100
  characters). The four `gloss*` ids of #306 stay, so an order saved before #340 keeps its line on the proof and the
  dashboard. Their words are `pf.finish*` and `pf.blackPhotos` in `public/js/i18n-gloss.js`.
- **Tests (server):** `test/finish-checks.test.js` (each stop at its line: a text at the stop size passes and a hair under is
  refused, the Arabic and Latin floors each their own; the edge band touching and a hair in; a 45° part whose corner enters
  it; the spine; the soft looks and the same lines as the editor (the sticker style, a shadow that does not show, opacity
  0.997 / 0.995 / 0.99); a foil and a gloss over a photo, beside it, a logo; an unknown pass and one not on the paper;
  groups with no false refusal; through the route: a 6 pt hot foil text and a part on the spine give `400 finishCheck`, a
  clean design 201, the switch off changes nothing; `clientChecks` with the new ids). Mutations, each caught: `>` for `>=`
  at the edge band, the Arabic and Latin floors swapped, the rotation ignored, the switch-off guard removed, "any shadow
  stops", "any opacity under 1 stops".

## F7a, part 11: the black folder card, part one (done)

Management's approval (6 Dec 2026, on the #340 pictures): "Yes and do recommended for all"; his rule of 5 Dec (CLAUDE.md):
black paper is a real black card, **on folders only, from 1,000**, **no ink on black**: words and text in hot foil only (the
other finishes allowed too). The spec: the build file's Part 11 (the states table, the move, the drawing), section 1 C fact
2 (the label `printArea.make`), Part 14's words, the UX spec's 4.6, and the pictures `f34-ar-360` (after the move; the
sheet's paper row; the packs) and `f38-ar-1366`. There is no picture of the move dialog, the photo and AI screens or the way
back to white: they are built from the words. The server's side was F1's (the colour `blackcard`, priced per pack,
`finishOnly: true`; `blackMin` and `blackInk` in `finishes.problem`).

- **The paper is the switch** (`finBlackCard()`, a function declaration so the early code can ask it; it reads the product
  and the paper only). Nothing is saved on the parts for it but what the move does (`finish`, and `blackHidden` on a hidden
  photo). `finOnly(o)` is "finish-only here": a shape that prints nothing (`finishOnly`) or ANY part while the paper is the
  black card, so every rule that skipped a finish-only shape (the print checks, the tint, the meter, the masks, the print
  file, the locks on the Finishes layer, the arrow keys) does the same for every part on black, and the same parts print
  again on a white paper. No fill is ever changed: a part set back to «عادي» on white prints its old colour.
- **The words "made", not "printed"** (`madeNow()` = `POD.isMade(product) || finBlackCard()`, passed to `POD.setMade` at
  load, on a saved or shared design, after the paper is known, on every paper change and product switch): the check
  sheet's title and «جاهز للتنفيذ», and the label over the card `printArea.make` («منطقة التصميم، ٤٤ × ٣١ سم», drawn in dark
  grey, the page's colour, not the card's light one).
- **The swatch** «كارت أسود» comes from the data (after kraft; only while `fin.blackCard` is offered: the switch on, folders).
  Under 1,000 it is greyed (`gloss-off finish-grey`, `aria-disabled`) and the name line says «· كارت أسود من ١٬٠٠٠»; a tap
  (`pickColour` → `askBlackMin`) asks with `POD.ask` (`finish.minAsk.title.folders`, `black.minWhy`, `finish.minGo.folders`,
  `finish.minAsk.no`); yes is F4's go-to-1,000 (`finGoMin`: the quantity only, its toast and «تراجع»). Chosen, the name line
  carries its price «كارت أسود +٢٬٠٠٠ ج.م.» (`paperPriceOf`). Sold out as any paper.
- **The Finishes layer stays open** on black (`blackLayerSync()`, at the top of `renderOptions`, which every change of paper,
  quantity, side or design passes through; `setGlossLayer(false)` cannot close it there). No pill: `renderGlossSwitch` puts
  `black.layerNote` («كارت أسود: تشطيبات بس») in the pill's place on a phone and under the layer's heading on a computer; no
  part is held still (every part is finish-only); the line under the pill is not shown.
- **No ink tools** on black: the bar loses colour and text styles (`elItems`); the properties lose the colour group, the
  text styles, the text background, opacity and shadow, and start with `black.noInk`; font, size, bold, italic, alignment,
  spacing, rotation, flips and "more" stay. «عادي» is greyed in the finish cards and `chooseFinish` refuses it there.
- **The packs** under 1,000 are greyed with «من ١٬٠٠٠» and no price, and one line UNDER the packs says why, `black.packWhy`
  (`#black-pack-why`, made once after `#sizes`; review: the first version put it beside the heading and kept the greyed
  packs' prices, f34's third panel has neither). A fewer copies on black is refused with the reason, never asked
  (`beforeCopiesChange`).
- **Chosen on an empty design** (`blackGo` → `blackEnter(id, null)`): the paper changes with no ink swap
  (`setPaper(id, { swap: false })`: the mockup is the black one, so no white flash), the toast `black.on` with «تراجع».
- **Chosen on a design with parts**: the move dialog (`askBlackMove`, `dialog.move-ask`, not `POD.ask`: it holds a choice;
  a sheet from the foot on a phone, its lines scroll inside so the buttons stay in view): `black.move.title` (focused),
  `.noInk`, `.parts.*` (the words, shapes and logos without a finish, named with the chosen foil), `.kept.*` (parts with a
  finish), `.photos.*`, `.fx`, `.change`, `.start` with the six hot foil colours as radios (gold, or the first hot foil
  colour the design already uses; arrows move the choice, right and left by the page's direction), `.price` (the paper's
  price and the foil's, +0 when the design already pays for that colour), `.yes` / `.no` («خلّيه {paper}»). Escape, a tap
  outside and the phone's Back keep the paper. **Yes** (`blackEnter(id, pass)`): every word, shape and logo without a
  finish takes `pass`; a part with a finish keeps it; a photo gets `blackHidden: true` and is hidden (not deleted; its
  layers row says `black.hidden`); parts kept aside from a bigger order (`finishKept`) are left alone. The toast
  `black.moved` with «تراجع».
- **One step** for the move: the history step on a product with the black card holds the paper (`snapshot()`'s `c`), so
  the toast's «تراجع» (`blackRestore`) and the main Undo (`stepHistory`, which gives the paper back first when a step crosses
  the black card) both restore paper and parts together, and Redo goes onto black again. *Review:* with `c` in every step,
  a change between two white papers became a step of its own (an Undo that changed nothing on screen); `commit()` now
  replaces the top step in place when only the paper differs and neither paper is the black card (`paperOnlyStep`).
- **Back to a white paper** (`blackLeave`): no dialog; the toast `black.off` with «تراجع» (back onto black in one step);
  the finishes stay; the hidden photos come back (`blackHidden` removed); the pill and the ink tools return.
- **Effects off** on black (`finBlackPlain`): a part's shadow and opacity are left out while its finish picture is made
  (the look on screen, the cart picture, the masks), as the dialog's `black.move.fx` says; nothing on the part changes, so
  white gives them back. A gradient is drawn solid by the mask's alpha cut. The soft check is not asked on black, in the
  editor (`finishIssues`) and on the server (`gloss.finishCheck`, `paper === finishes.BLACK_CARD`).
- **The drawing**: the spine band is a see-through veil over the card, `rgba(227,230,236,.40)` (the card's black shows
  through); the pocket under the folder is the black mockup's; the label is dark grey on the page.
- **Save and add to cart**: the black card's side is sent `{ ink: false, editor }`; its files are the preview picture
  (`exportPreview` draws each finish in its look over the card, as the screen shows it) and the finish masks, no print file
  and no svg; the server stores `color.id === 'blackcard'`. A design whose parts are all finish-only counts as designed on
  black (`shows`: on black only a hidden photo is left out). The cart entry carries `color: { id }` and `finishes` on black
  even before a finish is priced. The server's `blackMin` / `blackInk` come back as the red toast with its sentence.
- **Checks on black**: the hidden photos are one warning `black.check.photos.*` (F6b's words; sent as `pf.blackPhotos`
  `{ n }` when accepted), the chip «١ للمراجعة» as f34 draws it. *Review:* the old "words lost on the garment's colour"
  warning (`check.inkOnColour`) also flagged dark words under a foil as «صعب تشوفه على كارت أسود»; it is not asked on black
  now (nothing is printed there).
- **The chip** on a phone (`finish.chip`, F6a) shows its price beside the note; *review:* the note at 14 px bold took its
  room and the chip fell back to the count alone; the note is plain grey 13 px, as f34 draws it.
- **Words** (`public/js/i18n.js`, one block, each line `// ed:`, copied from Part 14): `black.clearNote`, `.hidden`,
  `.layerNote`, `.minWhy`, `.move.change`, `.move.fx`, `.move.kept.one/two/few/many`, `.move.no`, `.move.noInk`,
  `.move.parts.one/two/few/many`, `.move.photos.one/two/few/many`, `.move.price`, `.move.start`, `.move.title`, `.move.yes`,
  `.moved`, `.noInk`, `.off`, `.on`, `.packWhy`, `.photo`, `.pv.note`, `.tag` (32 keys; `.on`, `.tag`, `.photo`, `.clearNote`
  and `.pv.note` are read by F7b and F8). Already there: `paper.blackcard`, `printArea.make`, `check.title.make`,
  `check.ok.make`, `finish.minAsk.title.folders`, `finish.minGo.folders`, `black.check.photos.*`.
- **Styles** (`public/css/finish.css`): `dialog.move-ask` (a sheet from the foot under 820 px), `.finish-black-note` (shown in
  the pill's place by a rule as specific as the single-tab rule of `styles.css` that hid the pill), `.black-noink`,
  `.black-packwhy`.
- **Tests:** `test/e2e/finish-black.e2e.js` (18 browser tests: each group in Arabic 360 × 740 and English 1366 × 768, plus
  the switch off and the words): the switch off, nothing of it; under 1,000 greyed, no / Escape / yes and its «تراجع»; an
  empty design on black (the toast, no pill, the note, the ink tools gone, `black.noInk`, the packs greyed with no price and
  the line under them); the move (the dialog, its six radios, gold or the colour in use preselected, «No» and Escape,
  every part's finish, a kept finish, the photo hidden not deleted, no fill changed, no ink warning, one Undo by the toast
  and by the main button, Redo); back to white; a white-to-white paper change is no step, the move from there is one and
  its Undo gives that paper back; the payload (`ink: false`, the preview and the masks only, `blackPhotos` sent, the cart
  entry, the list total equal to the server's quote, a side forced to carry ink refused 400 `blackInk` with the red toast);
  a design of finish-only parts is designed; the drawing (the veil, the card's black, the label). `test/made-wording.test.js`
  now counts `POD.setMade(madeNow())` (the behaviour moved, nothing weakened). `test/finish-checks.test.js` (server): soft
  looks pass on the black card and are refused on white, the spine and a small text still stop on black. Mutations, each
  caught: photos not hidden; the print file and ink sent; the paper left out of the undo step; a finish-only design
  counted as empty; and, from the review, `paperOnlyStep` removed, the ink warning asked on black, the pack line not made,
  the note back at 14 px bold (the chip loses its price), the server's black-card skip of the soft check removed.

## F7b, part 11: the black folder card, part two (done)

Management's approval (6 Dec 2026, "Yes and do recommended for all") and his rule of 5 Dec: black paper is a real black card, folders only, from
1,000, no ink on it: words and text in hot foil only (the other finishes allowed too). The spec: Part 11 and 14 of the build file, the UX spec's 4.6 and
Part 1's states, pictures `f35`, `f36`, `f34`, `f38`. No picture exists of the photo and AI screens: built from the words.

- **New parts on black** (`addObject`, the one place the tools add a part: text, shapes, upload, stickers, library art, AI slogans; a duplicate is a clone and
  keeps its own finish): `blackNewPart(obj)` gives it `blackNewPass()`: the last hot foil colour used (`st.lastHot`, set by `chooseFinish` and the move) if some
  hot foil is in use (already priced: no new cost), else the hot foil still in use, else NOTHING: the part waits (`finOnly(o) && !finish`, F6b's stop
  `finish.check.waiting`, the stop outline, the row's line `finish.pickOne` now read for every finish-only part, not only the `finishOnly` flag) and the hot
  foil card is the row's first focus stop; nothing is applied until she taps. Never on a load, an undo, a redo or a switch (they do not pass `addObject`).
  The Shapes tool no longer makes a flat-gloss `finishOnly` shape on black (the paper is the switch; white would print it).
- **The finish row on black** (`finishCardsHtml`): five cards, «عادي» greyed (dashed) with `black.tag` on its second line, never the chosen card; no bin card; a
  clear finish (flat gloss, 3D raised gloss) shows `black.clearNote` as the line under the cards. On a phone `black.noInk` is the first line of the strip (`renderStrip`),
  above the title; on a computer the panel already started with it. The bars: `elItems` already dropped colour and text styles; a shape, sticker, group and
  logo have `['done','more']` (+ their own non-ink tools).
- **The image tool**: `blackPhotoRefused` (the editor's own `glossKindOf(o) === 'photo'`) BEFORE `canvas.add`: toast `black.photo`, nothing added, no history step
  (`addObject` returns false and the upload stops). A transparent logo is taken and takes rule 1.
- **The AI tool** is not greyed. Slogans are text. *Reading:* its logos (`src/ai.js`: "built only from text and basic shapes", no picture, no opaque background) are
  not a PNG: they are text and shapes, so the tab «لوجو من اسمك» is NOT greyed and its logos come in part by part, each as a part added on black (rule 1; the
  box some of them draw behind a word, `backgroundColor`, is ink and is left off).
- **A ready design opened on black** (`blackReadyAsk`, `blackReadyJson`, in `addTemplate`, `addReadyObjects` and the ready-design link): the move dialog with
  the incoming parts counted; yes converts as the move does (one step). *Reading of «keep»:* black stays and the design is NOT opened (no change, no step, no
  «loaded» toast), because the button says «keep it black» and the paper before black is not known (a link sets it). A shared design on black is the sender's own
  black design (already converted): loaded as saved.
- **The pieces grid** (folders mix colours and sizes; the black card is one row on its own, never beside another paper): the select «+ نفس التصميم بلون تاني»
  (`#qty-add`) never offers the black card and is not shown at all while the paper is the black card. Choosing the black card with other papers' rows typed keeps
  ONE row, the black card's, with the copies of the paper shown (as `qtyFollow` does); the toast's «تراجع» (`blackRestore`, given `finQtySnap()`) brings the rows back;
  the small-pack check looks only at the rows that follow. The black card is made in packs of 1,000 and more (as the greyed chips show; the server caps a smaller-packs
  order at the 1,000 pack's price), so `blackOff(colour, pack)`: a pack of fewer copies has no box in the grid (`black.packWhy` as its title), `pickColour` refuses
  black over small packs or under 1,000 copies in the row that follows, and the pack-saving hints (`cheapestPacks(total, sizes, colour)`, `packSwitch`, `hintBiggerPack`,
  `hintMoreCopies`, `sameMore`) price the paper of each line and never pick a small pack on black.
- **`finish.onePicture`** (Part 1) was not built by F4 or F5: `finOnePicture()`, the line under the pill on a phone and the layer's note on a computer; on black
  the photo is hidden and the line is `black.photo`.
- **Words:** `finish.onePicture` (one line, `// ed:`). `black.tag`, `.clearNote`, `.noInk`, `.photo` were F7a's.
- **Tests:** `test/e2e/finish-black2.e2e.js` (27 browser tests, each group in Arabic phone 360 x 740 and English computer 1366 x 768: new parts with and
  without hot foil in use, a copy of a waiting part, nothing changed on load / undo / redo, the row's «عادي» with its tag at 56 px, the clear note, `black.noInk`
  first, a shape's bar without colour, a photo refused with no step, a transparent logo taken, the AI tool, a ready design opened on black and kept, white foil
  back on white warns, raised gloss sets matte lamination, the colour rows and the list total against `/api/cart/quote`, a phone set to dark, the biggest case
  (2,000 folders, gold + white + raised gloss, a long Arabic name) at 360 x 640 with the dialog's buttons in view, old white folders and letterheads unchanged)
  and `test/finish-black2.test.js` (5 source rules). Mutations, each caught in both languages: a new part left with no finish while hot foil is in use; a new
  part given a finish while none is (a silent cost); a photo let in on black; «عادي» without its tag. *Review* (the «editor» chat): the first build read
  "folders do not mix colours" (they do, `mix.colors`), so the colour rows could put the black card beside a printed white paper; the editor now never offers it,
  and the main chat's server refuses such an item (`badOption`, #340, 6 Dec); a copy of a waiting part now waits too.
- **Limits:** on a phone the Text tool opens the properties sheet while she types, so a waiting word's finish row shows once the sheet closes; the main Undo
  does not give back other papers' rows removed by the move to black (the toast's «تراجع» does).

## F8a, part 9: the preview in 2D, each finish's look, the chips, the «التشطيبات» tab (done)

Management's approval (6 Dec 2026, on the #340 pictures): "Yes and do recommended for all"; his test of 5 Dec: spot UV, raised
gloss and raised foil "must show well in editor and in preview". The spec: the build file's Part 9 (chips, views, hints, states),
Part 14's words, the UX spec's 8.1 (what Realistic's `still()` does, every number) and 9 (the close-up's crisp raised gloss), and
the pictures `f18-ar-360` (the frame, the chips) and `f42-ar-360` (the black folder). F8 is split: **F8a is the 2D side and the
data (this section); F8b is the 3D scene** (the light, the lamp, the true shine per finish in three.js, the camera's close-up
and rock). `preview3d.js` is NOT changed: the 3D is still #306's band until F8b, and it reads `entry.gloss.mask` as before.

- **The data** (`editor.js`, `glossPreviewData(sd)`): `{ mask, passes: [{ pass, mask, x, y }], paper, black, closeUp }`. `mask` is
  the union (today's 3D reads it). `passes` holds one mask per pass used on the side, in the product's passes order. *Memory:* a
  pass mask is only the trim box of the mockup at 3x, `x` / `y` its offset in the union's pixels (floor / ceil to whole pixels:
  the box `preview.js glossBox()` reads), not another whole-mockup canvas (five whole-box masks were 54 MB on a letterhead).
  `paper` is the paper's id as the looks know it (`finPaper()`), `black` is `finBlackCard()`, `closeUp(box, scale)` is
  `finCloseUp(sd, box, scale)`: for one side and a box in that side's mockup units, `{ design, passes, scale }` drawn at `scale`
  (lowered under `MAX_PRINT_PIXELS`), through the same export gates as the preview's layers (`withArtworkOnly`, `withPassOnly`,
  clipped to the trim); the side is shown first and the shown one comes back, as the preview loop does. A side with nothing
  finished keeps `{ mask }` alone: no new keys, and a design made before F8a opens and previews unchanged.
- **The look** (`gloss-draw.js`): `still(ctx, ink, pass, o)` beside `paintFinish` (exported in `POD_GLOSS_DRAW`), with the `ST`
  table of 8.1's and 9's numbers next to `SHINE` (the three lamps at `light` and at ±0.42 of the width at 0.6, the wide sweep and the
  narrow streak leaning 30°, the wet film and the sheen of a clear gloss on light papers, the body brighter toward the light on black,
  raised = shadow on the far side + lit rim + bevel from 20 px, flat = no edge, hot foil = flat metal pressed in on the light's side,
  metals with dark flanks, holographic's five tints (`ST.holoShine`, the same as the token `--foil-holo-shine` in finish.css),
  glitter grains, white flat, kraft's outline). `lightSide(light)` gives the side the light comes from (changes at 0.34 / 0.66);
  `shade(ctx, o)` is the sheet's soft grey under the light, so a highlight has something to be brighter than (never lighter than the
  plain paper, never below 0.74 of the plain pixel); `capAlpha(cv, max)` holds a clear gloss on the black card to `bandAlpha` 0.7
  of white. A piece drawn 400 px wide or more gets the close-up's crisp raised gloss (section 9). Realistic is always drawn with
  the light at rest (`SHINE.bandAt`), never none. Dark ink stays dark under a gloss (the film is a veil, never a lightening). The
  drawing is from the reference's numbers, not its code.
- **Realistic** (`preview.js`): `realisticFor` draws a finished side with `stillLayer(entry, k)` (every pass in its `still()` look
  over the design, on the paper, on black on the black card) in place of #306's `shine` of the union; a side with only the old gloss
  data keeps `glossDesign(entry, 'shine')`. `legendLayer(entry, look, k, only)` draws the «التشطيبات» tab's two views in the
  legend look.
- **The chips** (`paintChips(tab, sideId)`, `#pv-fwrap` > `#pv-fchips`, between the picture and the foot so the foot does not
  jump; `chipEntry(tab, sideId)` says whether a tab and side have them, `FIN_TABS` = real, 3d, gloss): «الكل» and one chip per pass
  used on the side shown (the mark from `POD_FINISH_MARK` and the full name), toggle buttons with `aria-pressed` in a group named
  `finish.words`. At most two lines: the rest goes behind a `finish.more.*` chip that opens it (inside a 148 px scroll, never a
  sideways scroll). Chips are 44 px high, padding `0 10px`, gap 6 px, mark 16 px, text 14 px (f18): at 360 in Arabic the first line
  holds «الكل» (51 px), «لمعة مسطّحة» (130 px) and «لمعة بارزة 3D» (126 px), the second the foils; a second tap on the chosen chip
  gives «الكل» back, and «الكل» is also back after a tab or side change (`show()` resets `state.fin` when `state.finKey` changes). Not under the print colours
  tab (it shows ink only: `finish.pv.inkOnly`). In 3D a chip calls `focusFinish` and changes the hint; with no WebGL the 3D tab says
  `pv.no3d`, the hint `finish.pv.no3d`, and the Realistic chips still work. `finishHint` gives each tab's hint, `refreshFinishUi`
  repaints chips, hint and the way to 3D (`finish.pv.to3d`, Realistic only).
- **The close-up per chip** (`closeFor(entry, look, pass)`, `closePicture(sideId, look, pass)`, `cropFor(pbox, trim, aspect)`,
  `passBox(entry, pass)`, `partOf(entry, p)`): a chip frames that pass's parts (`passBox`: the box of its mask, found per pass),
  cropped to the body's aspect (`cropFor`), and is drawn at its OWN size by `entry.gloss.closeUp(crop, scale)`, not the 1,000 px
  picture scaled: at most 2,400 px wide (1,800 on touch, and under 5.5 million pixels). `closeUp` lives per side inside `gloss`; a
  photo mockup's close-up is the flat piece. The box of the chosen parts is 66 to 67% of the picture's width (measured: raised
  gloss word 66.9%, gold logo 66.3%, flat band 66.2%). «حفظ الصورة» saves the close-up shown.
- **The «التشطيبات» tab** (`data-pv-tab="gloss"` is kept as the key; the label is `finish.pv.tab`, in `editor.html`): three views
  (`gloss.view.art`, `finish.view.only`, `finish.view.over`), hint `finish.pv.note`; the chips are its legend and a chip shows that
  finish alone, close on its parts.
- **Memory** (5-finish letterhead, Arabic phone): 21.6 MB before F8a, 36.2 MB after (the pass masks cropped to the trim box are
  14.6 MB), 50.9 MB with a close-up open.
- **Words** (`i18n-gloss.js`, 15, copied from Part 14): `finish.view.all`, `.view.only`, `.view.over`, `finish.pv.tab`, `.pv.note`,
  `.pv.inkOnly`, `.pv.closer`, `.pv.turn.sheet`, `.pv.turn.folder`, `.pv.to3d`, `.pv.no3d`, `finish.more.one/two/few/many`. Already
  there: `finish.words`, `black.pv.note`, `pv.drag`, `pv.no3d`, `gloss.view.art`.
- **Styles** (`finish.css`, one block at the end): `--foil-holo-shine`, `.finish-pv`, `.finish-pv-chips`, `.finish-pvchip`
  (and `-more`), `.finish-to3d`, and `.pv-body.finish-chips-on .pv-zoom-btn { display: none }` (a chip is the way to come close).
- **Tests:** `test/finish-still.test.js` (unit, 7: the `ST` numbers, `lightSide` at 0.2 / 0.5 / 0.8 and the rest); browser, each run
  alone: `finish-preview` 23, `finish-closeup` 7, `finish-look` 10, `finish-black` 18, `finish-proof` 6, `preview3d-layered` 14,
  `preview3d-realsize` 15, `admin-preview-s5` 6, `editor-qa` 3; `npm test` 2783 / 0. **Asserts changed** in `finish-preview.e2e.js`
  (behaviour the build file changes; none weakened): the tab's hint `gloss.pv.note` → `finish.pv.note`; its label and the view names
  → the new words; Realistic's "every changed pixel is in or round a glossed shape" → away from the parts only the smooth sheet
  shade (never lighter, never below 0.74 of the plain pixel) plus "near the parts the look adds more than the shade"; "only a small
  share changes" counts strong changes (>120); the 3D hint `gloss.pv.turn` → `finish.pv.closer` then `pv.drag`; the band overlay 1 on
  the folder and 0 on the letterhead (its 3D model has none today: F8b); the gold test stricter (R>170, G>140, B<120, R−G<70); the
  black cap compared with a plain black folder (a clear gloss adds at most 0.7 of white, +6; the gold foil's box left out); the
  close-up's box 55 to 80% of the width. **Mutations, each caught by `finish-preview`:** chips from the first pass only (12 fail);
  the close-up scaled from the 1,000 px picture (5 fail); Realistic without `still()` (4 fail); «الكل» not reset on a tab change (4 fail).
- *Review (6 Dec, against f18 and f42):* two fixes. **The chips' names on a phone:** the two clear glosses take their short names
  («لمعة بارزة», `FM.name(pass, lang, { short: true })` in `chipHtml`, at the editor's phone width, `max-width: 820px`): names.md keeps
  short forms "only where a full name cannot fit (… a 360 px chip)", the pictures draw them so and the mock's `chipName` does the same; a
  foil keeps its full name (its colour is the point); a computer shows every full name. With «لمعة بارزة 3D» the black folder's gold chip
  fell to the second line, unlike f42. (A reading: Part 9's text says "mark + full name"; the approved pictures, names.md and the mock that
  drew them give the short gloss name in a 360 px chip, so the phone follows the pictures and the computer the text.) **The tabs on one line:** on the black card the third tab is the site's made twin «الألوان النهائية»
  (`pv.proof.make`, Part 14: "the site's «made» twins on a black folder"), longer than «ألوان الطباعة», and the row broke in two at 360;
  in `finish.css`, on a phone with «التشطيبات» showing, the tabs share the row's width with 8 px side padding (a narrower phone still wraps,
  styles.css's rule of 26 Nov). Tests: the chips' names (phone: short gloss, full foil, never «لمعة بارزة 3D»; computer: full) and the
  black folder's four tabs on one line with «الألوان النهائية» (both in `finish-preview`). Not changed, as designed: a silver foil goes near
  white under a lamp on a light sheet (ruling 29, the mock's `metalBase` / `metalFlank`), so part of a silver word can fade at that spot.
- **The 3D is still #306's band until F8b.**

## Known limits

- **The masks' resolution** (above): 407 ppi on letterheads, 271 ppi on folders, because the mask is drawn in the
  customer's browser, and one picture there can't pass about 16 million pixels on a phone. Fine for spot UV and foil on
  words of a normal size; very thin lines or small text in foil would show it first. If a printer asks for 600 ppi, a
  later stage can send the mask in two halves (each under the cap) for the server to join. Not decided; not built.
- **The look can sit a pixel off its part on screen** (found in the F4 review): the look is drawn from the part's own
  pixels, and a part with a clip path renders through its own cache in Fabric, whose edges can be softer, so the look's
  edge can land one pixel off the box Fabric reports. The 1.5 px outline covers it; nothing of it reaches a file (files
  never draw looks). Tests read the 1 px bands (the pressed-in line, the rim) on a grid-aligned shape instead.
- **A small phone with the note** (360 × 640, the Finishes layer with nothing used): the room above leaves the page small,
  as it was before F4. Since F6a there is no meter with nothing used (picture `f03`), so the room below is the buttons' row
  only; F4 also counted the meter's room there (about 80 px of page then). Once a part is used the note goes and the page grows.
- **F5: a paper change and kept parts.** `finPaperAsk` looks at the finishes in use, not at parts kept from a bigger order
  (`finishKept`); one brought back later onto a paper its finish does not go on is caught by the checks before the cart
  (F6) and the server (`finishPaper`).
- **F5: the words.** Part 14 gives `finish.max` only its «few» and «many» forms, so 1 to 10 take «few» (no limit is set
  yet). `foil.title.one` (a colour priced differently) is not built: prices are per kind in the data, so it cannot happen.
- **F5: the main Undo and the lamination.** The canvas history does not hold the product's options: the main Undo puts back
  a finish but not the lamination it set; the toast's «تراجع» puts back both.
- **F5: the close-up on the black card** follows the finish row, which F4 opens on the Finishes layer. Since F7a the black
  card IS the Finishes layer (`blackLayerSync`), so the row opens there as on white paper and the close-up works (checked
  in the F7a review on a 360 × 740 phone: a small name comes close, the row open, «عادي» greyed); F7b's tests cover it.
- **F5: the close-up's sizes are those with the row open.** The UX spec's sample numbers are at the fit size without the
  row; with the row open the page is smaller, so a part of the sample can fall on the other side of a floor from the
  spec's numbers. The rule is the same, as the spec says ("with the row open they are smaller and the rule is the same");
  the numbers in `CLOSE_UP` can be tuned if the owner's phone test asks for it.
- **F6a: a row's pulse under the open sheet.** On a phone the sheet covers the lower part of the screen (up to 62dvh with
  13 rows; about half with four), and a part under it pulses out of sight; the UX spec's story (step 12) has the pulse with
  the sheet open, and no picture of the sheet exists. To see it there she closes the sheet (the row stays marked). A way to
  move the page above the sheet, or to lower the sheet, is a design question for the owner's phone test.
- **F6a: the black card's list against the cart.** The list's sums are tested against the server's quote on white paper
  (letterheads and folders) and, since F7a, on the black card (the paper row; `finish-black.e2e.js`). Mixed papers in one
  order and the pack-saving hints beside another paper are F7b's.
- **The price line under the price** (`#price-note`, older than #340): on a pack product it can say «١٠٠٠ ورقة +١٬٢٠٠ ج.م.»
  (the size's surcharge over the base price) next to the list's «١٬٠٠٠ ورقة ١٬٥٠٠ ج.م.»; its comment says packs show their
  price on the chips with no add-on note, but its condition does not test for packs. Not changed here (it is the price
  area's, shared by every pack product); noted for a later fix with a picture if the owner wants it.
- **A foil on a group:** a text style is switched off for a foil TEXT on the canvas's top level. A text inside a group
  that has a foil keeps its style (groups are rare on letterheads; F5's cards decide what a group's finish offers).
- **F6b: a thin line is not sent with the design.** The approved ids for accepted warnings are seven (`pf.finishText`,
  `.finishGap`, `.finishMix`, `.finishBig`, `.finishCover`, `.finishWhite`, `pf.blackPhotos`): a line a little thin for
  its finish (`finish.check.lineWarn`) shows in the list and the dialog but has no id, so the proof and the dashboard do not
  repeat it. An eighth id is a design question (a `pf.finishLine` sentence) if the owner wants it.
- **F6b: the photo sentence.** `finish.check.photo` keeps Part 14's words («الصور مش بتاخد تشطيبات»), as posted on #340
  with Management's decision; it now shows only for a foil (gloss over a photo passes), so a sentence that names the foil
  would read more exactly. A word change for the UI/UX account if the owner wants it.
- **F6b: the server's photos are JPEG pictures.** The server tells a photo from a logo by its stored source (a JPEG that is
  not a logo file); a PNG photo is a photo to the editor (by its pixels) but not to the server. The editor is the stricter
  of the two, so nothing it lets through is refused; a hand-made design with a foil over a PNG photo would pass the server.
- **F7a: what waits for F7b.** `black.on` says words and shapes added on black become hot foil; until F7b a part added there
  has no finish yet and is a waiting part (the stop `finish.check.waiting` at add to cart), not a silent cost. Also F7b's:
  the finish row's `black.tag` and `black.clearNote`, the image tool's `black.photo`, the AI tab, a ready design opened on
  black, dark mode, the move dialog's biggest case at 360 × 640, and the pack-saving hints beside another paper.
- **F7a: the toast's «تراجع» gives back the state before the move as it was.** It is meant for the seconds the toast is up;
  anything changed in between is undone with it (the main Undo steps back one change at a time, as always).
- **F7a: the move dialog's price line says «+٠ ج.م.»** for a foil colour the design already uses (it costs nothing more):
  true, if plain. A wording for that case is a question for the UI/UX account if the owner wants one.
- **F7a: the meter row on black.** On a phone the black card is always on the Finishes layer, so F6a's meter row (one per
  finish in use) shows under the page as it does on white paper's Finishes layer; f34 does not draw it, f07 (F6a's
  approved picture) does.
- **F6b: what waits for F7.** A part waiting for its finish (the black card's new parts, UX spec 4.6) and the black card's
  hidden photos (`blackHidden`) are checked and worded now; F7 makes them happen. `finish.check.tooMany` reads its «few»
  form up to 10 (no limit is set yet: `maxPasses` is null on both products).

## Notes for the main chat (said in the `[MERGE]`)

- `house.glossCheck` / `house.glossSheets` (the dashboard's words) still say "gloss" and "fold".
- `admin.js` reads `proofOf(item).gloss.bare` (safe: undefined now).
- `glossCheckLines` reads `sd.folds`, which nothing sets now.
- `createApp` still accepts `raisedGloss`; nothing reads it.
- The dispatch "Print areas" line lists the black card's `ink: false` side.
- `FILE_RE` still accepts `gloss-(front|back)-print.png`.
- `app.js` and `notify.js` test both `'spot-uv'` and `'finish'` (harmless).
- A hand-made `options.gloss` is now ignored (201), not refused.
- Since the main chat's F3a (`src/finish-work.js`), `gloss.jobText` and `gloss.fileTag` are not called: `src/dispatch.js`
  still requires `./gloss` for `jobText` (its comment says so) and an `app.js` comment (~11429) still names `gloss.fileTag`.
  The editor chat will remove the two functions from `src/gloss.js` once the main chat has dropped the require and the comment.
- F6b's one line in the design route (`gloss.finishCheck`, after `finishesMod.problem`): a design with finishes whose parts
  break a clear stop is refused `400 finishCheck` (its words are already in `src/i18n.js`).

## How it is tested

- **Unit** (`npm test`): `test/finish-rules.test.js` (the shared rules: zones, passes, prices, lamination),
  `test/finish-printer.test.js` (the mask PDF, the file names, the job sheet), `test/finish-server.test.js` (the design
  route with the switch on and off, the stored layers, the proof's view, the old option ignored),
  `test/options-list-322.test.js` (the lamination option).
- **Browser** (`PREVIEW_LOCK=off node --test test/e2e/<file>`, Arabic 360 × 780 and English 1366 × 768), moved from #306's
  business and folded cards (`git mv`, so their history stays): `finish-editor.e2e.js` (the switch off: nothing of it and
  old designs byte for byte; under 1,000 no pill; 500 + 500 offers it; the saved layers and masks; the price against the
  cart quote; a finish-only shape not in the print file; an old draft loads and saves unchanged; two finishes on one side
  (spot UV and hot foil gold): one layer and one mask each, each mask holding only its own parts, each finish priced once,
  the server's quote the same), `finish-checks.e2e.js`
  (the zones, the meter and the checks), `finish-proof.e2e.js`, `finish-dashboard.e2e.js`, `finish-preview.e2e.js`
  (folders), and `finish-look.e2e.js` (F3: each kind's look read from the canvas's pixels (lift edge, bands, white with
  its outline; the 1 px pressed-in line and rim on a grid-aligned shape drawn by `paintFinish`, see the known limits), the
  size floor (flat silver under 12 px, no mark at 20 px, the mark at 30 px), both
  layers; nothing of the looks in the print file or the mask; text styles under a foil in each language (drawn plain,
  the row greyed with `finish.fxOff`, a tap ignored, the style back when the foil goes, the saved JSON unchanged); a foil
  text prints plain and its mask is the plain letters; the mark as HTML (rings, lift, 16 px in the layers list); the black
  card (no outline, a light lift); the corner overview; a pass change redraws the look). Unit: `test/finish-mark.test.js`
  (every pass's name in both languages, the SVG and HTML of each kind and colour, the CSS has a rule for each) and the
  floor settings and style lists in `test/finish-rules.test.js`.
- `finish-layer.e2e.js` (F4, 16 tests): the switch off; every new word in both languages; under 1,000 (the greyed half, the
  dialog, «مش دلوقتي» and Escape, the button leaving one pack of 1,000, Undo giving back both lines); 500 + 500; the row
  (prices from the data, the sum against the price shown); the phone row and the packs (44 px button, four information
  rows, six packs fit, «الكمية»); the pill's notes and the chip (the biggest case); lowering asks (no, Escape, yes: no
  `fin-` layer in the cart, `finishKept` after a reload, the print file unchanged, Undo); the kept row (back, drop, each
  Undo); a typed box; a box left with no change; each Undo exact; revise after paying; the page clear of the pill row,
  its note, the meter and the buttons (letterhead and folders, three states); facts 1, 2, 3.
- `finish-pick.e2e.js` (F5, part 4): the cards (radio group named by the part, «عادي» checked, five cards, 44 px, no sideways
  scroll at 360, the strip's height); the colours (5 and 6, the focus, the back link on a phone); a colour applies its
  pass, the price and `finish.added`, a second part adds 0 with «مستخدم» and the tick; «تراجع» and the main Undo;
  `finish.gone`; a photo; a finish-only part's bin card; kraft folders (greyed, `finish.notWith`, «غيّر الورق», the paper
  question: no / yes); the lamination (set, the toast's Undo restoring both, the other chips greyed); the limit; the
  keyboard (arrows move only, Enter chooses, swapped in Arabic, a finish-only part never moves); saved and reopened, an
  old design's flat gloss checked; no bubble on a printed part on a phone (copy and delete on a finish-only shape), the
  computer's bubble kept and its cards first in the panel; the paper tag whole. `finish-closeup.e2e.js` (F5, part 8; 7 tests
  and one picture test, Arabic 360 × 740): a small name to 28 ± 1 px, in the room and clear of the corner picture (Arabic
  740 and 640, English 740), the 44 px / 12 px button; nothing moves for a part that would grow under a quarter, a band
  wider than the stage, a big logo, the 1 mm line, a 13.5 px band that cannot reach 28 px, while a long thin name comes as
  close as its width allows (over 12 px); the way back (empty paper, the button with the part still chosen and no new
  close-up, another part, the phone's Back); a pinch (tiny, bigger, back to the whole sheet); her own zoom; the Print
  layer, 500 copies (and lowering while close), a computer; the product sheet; "reduce motion". `F5B_SHOTS=<folder>`
  writes `f07a` / `f07b`. `finish-editor.e2e.js` and
  `finish-layer.e2e.js` now choose with the cards (the phone story waits for the first use's toast to go before its next
  tap: with the row open the page reaches the toast's place, as f06 shows; and, since F5's part 8, the small name comes
  close, so it taps «شوف القطعة كلها» first, as the UX spec's "one more tap" to reach a part out of view).
- `finish-list.e2e.js` (F6a, part 5; 6 tests, Arabic phone 360 × 740 and English computer 1366 × 768, the biggest case: four
  finishes, two raised foil colours; letterheads and folders): the list (the fixed order, marks, full names, parts, prices,
  the pack row «١٬٠٠٠ ورقة», `gloss.included` on folders only, no paper row on plain paper, the rows adding up to the total
  and the total the price on the page; the sheet at most 62dvh with the total at its foot, no sideways scroll at 360, 44 px
  bins, Escape closing it and the focus back on the chip); the total against the server's cart quote (letterhead and
  folders) and the empty state; a row's two pulses (one still outline under "reduce motion") and the row kept marked; the
  bin (every part on every side, one step, printed parts left plain, finish-only parts removed, the toast above the open
  sheet, its «تراجع» and the main Undo each bringing back exactly what was there); the meter (per kind, a foil's colours
  together, 1% for a sliver, the tags at the numbers, «—» while dragging, a folder's worse panel); its place (a phone's one
  row, the worst, away while the finish row is open; the computer's sticky row with nothing above it; no toast over it);
  every new word in both languages. `F6_SHOTS=<folder>` writes `list-ar-360`, `meter-ar-360`, `panel-en-1366`,
  `meter-en-1366`. `finish-checks.e2e.js` now reads the meter's new words, and has no meter on the empty layer (`f03`).
- `finish-cart.e2e.js` (F6b, part 6; 11 tests, Arabic phone 360 × 740 and English computer 1366 × 768, letterheads and
  folders): each check at its line per kind, its words in both languages and «first three, then more» (text in points with
  the Arabic floor; line; gap; mixGap; overlap; edge, touching passes; the spine; big; soft, with the letters-only styles and
  a foil text drawn plain; a foil over a photo stops, flat and raised gloss over it pass; white foil; `off` from an old draft
  and on kraft; waiting); a stop at add to cart (the layer, the first red part, the whole page with it in sight, the red
  toast, the chip, nothing sent; fixed, it goes through); the warnings' dialog and `clientChecks` with the `pf.finish*` ids
  and numbers; the check sheet's order on a phone (meter rows, list, legend) and «جاهز للتنفيذ» on the black card; the cart
  entry (`color.id`, `finishes` equal to the server's quote; an item without finishes unchanged); a drag (the last counts
  reused while the finger is down, the overlap caught as she lets go, with a real mouse drag). `F6_SHOTS=<folder>` writes
  `f28-ar-360` and `f29-ar-360`. `finish-checks.e2e.js` reads the new keys and words. Unit: `test/finish-check-rules.test.js`
  (the shared rules per kind, 13) and `test/finish-checks.test.js` (the server's recheck and `clientChecks`, 15 with F7a's).
- `finish-black.e2e.js` (F7a, part 11; 18 tests, Arabic phone 360 × 740 and English computer 1366 × 768, folders): the
  black card's swatch, the move, the way back, save and add to cart, the drawing (the F7a section above lists each).
  `F7_SHOTS=<folder>` writes `f7-move-<lang>`, `f7-after-<lang>` and `f7-empty-<lang>`.
- **Mutation checks:** each guard taken out in turn makes its test fail (see each stage's commit message). F4: copies from
  the first line only, the gate without the dialog, the button keeping her other lines, Undo restoring one colour,
  finish-only parts printed after "yes", each review fix undone, the page's room turned off; and for F3's reads: no
  pressed-in line, no rim, a pressed-in line on the black card, the mark at every size.
  F5 (part 4): the lamination left out of the toast's Undo, a colour tap that applies nothing, an arrow key that also
  chooses; and the review's fixes undone one by one: the bubble kept on a phone, the cards not first on a computer, the
  paper tag cut with an ellipsis, the page's room with the row open (the page back to 98 px at 360 × 640).
  F5 (part 8): the 1.25 rule dropped (test 2), the pinch's `st.closeUp = null` dropped (test 4: its tiny pinch catches it),
  the layer-and-row condition dropped (test 6); and the review's: the floors back to "under 28" alone (the 1 mm line came
  close), only the 28 px floor (the long name stayed), the plain centring (the name half under the corner picture).
  F6b: the edge band's touching counted (editor and server), the Arabic and Latin floors swapped (both), `mixGap` off, a
  warning sent as a stop, the foil condition of the photo stop taken out; on the server the rotation ignored, the switch-off
  guard removed, "any shadow stops", "any opacity under 1 stops", the kind's floors swapped; and the review's: the jump's
  close-up kept (the page empty in f29), the check after a drag left out (the overlap missed as she lets go).
  F7a: listed in its section above (photos not hidden, the print file sent, the move without one undo step, a finish-only
  design counted as empty, and each review fix undone).
- Old designs: a letterhead or folder saved before #340 has none of the new keys and saves byte for byte as before (tested).
