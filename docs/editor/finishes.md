# Finishes on letterheads and folders: spot UV, raised gloss, raised foil, hot foil; the black folder (#340)

The finishes a printer adds on top of the print, chosen part by part in the editor: **flat spot UV** («سبوت يو في»),
**3D raised gloss** («لمعة بارزة 3D»), **raised foil** in 5 colours and **hot foil** («بصمة فويل») in 6 colours.
Only on **letterheads** («ورق مراسلات») and **folders** («فولدرات شركات»), only **from 1,000 copies**, plus the
**black folder** (a real black card, no ink, words in hot foil only).

Built by the «editor» chat in stages F1–F9 (below), on the same engine as 3D raised gloss (#306, note
[raised-gloss.md](raised-gloss.md)), which this feature replaces wherever they differ.

**State: being built, switched off for customers** (the main chat's one switch, `FINISHES=on` /
`createApp({ finishes: true })`; production has it off). F1 is done; F2 is built and in its browser tests (its code lands
on the branch once they pass); F3–F9 come next.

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
| F2 | The editor on `product.finishes`: parts saved with `finish`, one mask per pass per side, the price; #306's tests moved to letterheads and folders | Built, in its browser tests |
| F3 | Looks: the finish's tint per kind and colour, the one finish mark, text styles (parts 1 and 7) | Next |
| F4 | The Finishes layer and pill, the product sheet's row and the packs, under 1,000 (greyed, ask, go to 1,000), kept parts (parts 1, 2, 3, 12) | |
| F5 | The finish cards and foil colours (phone strip, computer panel), paper and lamination rules, the limit; the close-up on a small part (parts 4, 8) | |
| F6 | The list, the chip, the meter, the checks before the cart, the server's recheck `finishCheck` (parts 5, 6) | |
| F7 | The black folder card (part 11) | |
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

## F2: the editor on `product.finishes` (built; in its browser tests)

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

## Known limits

- **The masks' resolution** (above): 407 ppi on letterheads, 271 ppi on folders, because the mask is drawn in the
  customer's browser, and one picture there can't pass about 16 million pixels on a phone. Fine for spot UV and foil on
  words of a normal size; very thin lines or small text in foil would show it first. If a printer asks for 600 ppi, a
  later stage can send the mask in two halves (each under the cap) for the server to join. Not decided; not built.

## Notes for the main chat (said in the `[MERGE]`)

- `house.glossCheck` / `house.glossSheets` (the dashboard's words) still say "gloss" and "fold".
- `admin.js` reads `proofOf(item).gloss.bare` (safe: undefined now).
- `glossCheckLines` reads `sd.folds`, which nothing sets now.
- `createApp` still accepts `raisedGloss`; nothing reads it.
- The dispatch "Print areas" line lists the black card's `ink: false` side.
- `FILE_RE` still accepts `gloss-(front|back)-print.png`.
- `app.js` and `notify.js` test both `'spot-uv'` and `'finish'` (harmless).
- A hand-made `options.gloss` is now ignored (201), not refused.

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
  (folders).
- Old designs: a letterhead or folder saved before #340 has none of the new keys and saves byte for byte as before (tested).
