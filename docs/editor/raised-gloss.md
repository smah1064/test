# 3D raised gloss («لمعة بارزة 3D»)

A clear, raised shine you can feel (raised spot UV), on the parts of a card the customer chooses: a name, a logo, a
border. Built by the «editor» chat from the approved build file on #306 ("Approved design for #306…", 5 Dec 2026),
with the owner's decisions in the two comments before it. Build request: #307.

**State: built switched off for customers.** No printer in Egypt is confirmed to make it yet (the research on #306).
Management decides when it goes live; until then customers see nothing of it and the server refuses it.

> This note is written while the feature is built in stages (A: rules and server; B1: the editor's option, layer and
> tint; B2: the meter, zones and checks, and the mask files; C: the printer's files and job text; D: preview and
> proof). A section marked *(stage X, being built)* is updated when that stage is committed.

## The owner's decisions (Management, 5 Dec 2026)

| What | His words or choice | What it means here |
|---|---|---|
| The design (G1) | "Yes for all except , G3" (about 05:15 Cairo) | Built as the build file says |
| Both sides of a business card (G2) | yes, from day one | Business cards: «من غير لمعة» · «الأمام» · «الوجهين» |
| Extra days | **"B"** (about 05:25 Cairo): no extra days | The line under the option says only «بينتج مخصوص ليك.»; no days setting exists |
| Name (G6) | «لمعة بارزة 3D», with «سبوت يو في بارز» under it | Option name and its second line |
| Soft-touch lamination (G5) | later, after the printer's test | Matte only now; the allowed laminations are data (`gloss-rules.js`) |
| Matte black card (G3) | "from launch", but its picture comes first | **Not built.** Waiting for its picture |
| "Let our team place the gloss" (G4) | yes, picture first | **Not built.** Waiting for its picture |
| Switched off until a printer is confirmed | (comments before the build file) | One switch, off by default (below) |
| Editor features are coded by the «editor» chat | his rule of 5 Dec (about 05:50 Cairo) | Shared files come as `// ed:` wiring for the main chat to review |

## The switch

One setting, read at start, **off by default**: `RAISED_GLOSS=on` in the server's environment, or
`createApp({ raisedGloss: true })` in tests (`src/gloss.js` `enabled()`). No dashboard control: that would be a new
screen, which needs a picture first (build file question 1, answered on #306).

- **Off:** `/api/products` sends the products without the `gloss` option and without `raisedGloss`, so no page can
  show any word of it (`gloss.forShop`). The design route and the share route refuse a gloss choice (`badOption`) and
  any gloss layer (`unknownSide`), so an old link or a hand-made request cannot order it. Old designs and orders are
  byte-for-byte unchanged: the option has no `keepDefault`, so «من غير لمعة» is never saved.
- **On:** the editor shows the option on the products that have it (the editor itself has no switch: if the served
  product has no `gloss` option, nothing about gloss exists in the editor).

## Products and their data

Per-product settings are **data**, in `public/js/gloss-rules.js` `PRODUCTS` (adding a product = an entry there, the
option in `src/products.js`, and its approved picture; never a new code path):

| | Business cards (`bizcards`) | Folded cards (`foldedcards`) |
|---|---|---|
| Choices | none · front · both (`both` = front + back, one chip, its TOTAL price) | none · cover (= the `front` side) |
| Sides that never take gloss | none | the Inside (`back`): «الصفحة اللي جوه» never shines |
| Papers greyed with gloss | glossy white, kraft (switched to matte) | pearl, kraft (switched to matte) |
| Lamination with gloss | matte only, chosen for the customer, **included in the gloss price** | none to choose |
| Fold band | none | 6 mm each side of the fold (build file ruling 1) |

**Prices are SAMPLES** from the pictures (business cards per pack: front 100 → 180, both 100 → 230…; folded cards per
pack: cover 25 → 90…), not real prices. Management sets the real ones from the printer's quote before go-live
(`src/products.js`, `GLOSS_BIZCARDS` / `GLOSS_FOLDEDCARDS`). While gloss is chosen, matte lamination's own price is not
added (`optionsPrice`, server and editor), so the total is base + gloss price: 100 business cards, both sides designed,
200 → **430** with gloss on both sides.

## The rules and their numbers

Every number is in one place, `SETTINGS` in `public/js/gloss-rules.js`, shared by the editor (its warnings) and the
server, so they can never disagree. They are the build file's placeholders; the chosen printer's test may change any of
them without changing the design.

| Rule | Number | Source |
|---|---|---|
| Gloss text: stops / warns under | 10 pt / 12 pt (Arabic too, for now: open point, the research says 12) | request #306; research |
| Two gloss areas closer than | 2 mm: warns (they would join) | request and research |
| Edge band (no gloss) | the larger of 3 mm and the side's own safe line (business cards 3.05 mm, folded cards 3.81 mm) | request 3 mm vs research "the safe line": open, we take the larger |
| Fold band | 6 mm | build file ruling 1 |
| Coverage of a side | over 30 %: warns (cards can stick together); over 50 %: stops | request and research |
| One solid gloss area bigger than | 25 × 25 mm: warns | request and research |
| Same kind of check listed | 3, then "and n more" | UX spec 4.4 |
| Thin lines (0.5 / 1 mm) | in SETTINGS, **check not built yet** (not drawn) | request and research |
| Mask file | 600 ppi, one colour (K100) | research |

## What the customer sees *(stages B1, B2 and D, being built)*

Filled in when the editor stages are committed: the option row, the Print | Gloss switch, choosing what shines, the
meter and zones, the checks and stops at add to cart, the preview's «اللمعة» tab and the proof's second tick.

## The data saved in a design

- `options.gloss` = `{ id: 'front' | 'both' | 'cover', name, … }` (absent when none was chosen).
- Each glossed side gets a **gloss layer**, stored like embroidery's layer:
  `{ id: 'gloss-front', name: { en: 'Front gloss', ar: 'لمعة الأمام' }, on: 'front', widthIn, heightIn, bleedIn,
  process: 'spot-uv' }` (`src/gloss.js` `sideRecord`), plus `folds: true` when the product folds, and `coveragePct`
  (the gloss share of the trim, counted by the server at `/complete`). Its size and bleed are the printed side's own (not the
  research's `bleedIn: 0`), because the mask page must be the print page's exact size and boxes; nothing is drawn in
  the bleed.
- A gloss layer is **no printed side**: it adds no side charge, is not in the cart's or the customer's list of sides,
  and the automatic print-file checks (`preflight`) skip it (`gloss.withoutGlossSides`). A gloss layer alone is no
  design (`designAtLeastOne`).
- Its only file is `gloss-<side>-print.png`: the mask (600 ppi, the bleed-box size, solid black where the gloss goes).
  The server keeps it as sent, without the colour profile printed sides get.
- On the canvas *(stage B1, being built)*: a glossed element carries `gloss: true`, a shape that only shines carries
  `glossOnly: true`, on the same object (so editing, moving, deleting and Undo carry the gloss with it).

## The printer's files

The research's spec (#306, "The printer gets one black mask page per glossed side"), unchanged by the design:

- **The mask page** (`src/printfiles.js` `glossMaskPdf`): one page per glossed side, exactly the print page's size and
  boxes (BleedBox, TrimBox, ArtBox as the print PDF without marks), so the two pages stack. Its only content is a 1-bit
  **stencil image painted in DeviceCMYK 0 0 0 1**: pure 100 % K, hard edges, no grey, no transparency. Not an RGB
  picture, because a printer turns RGB black into a four-colour mix (`src/pdf-slug.js` says the same for crop marks).
  **No crop marks, no slug, no label**: on a mask any black is read as gloss. Ghostscript reads it as C = M = Y = 0.
- **Which pixels are gloss** (`glossBits`, shared by the PDF and the coverage figure): alpha ≥ 128 and dark (mean of
  R, G, B < 128). Everything in the bleed is forced empty, whatever the file holds. A mask whose shape is not the print
  page's (more than 1 % off) is refused at upload (`badImage`): it would be stretched and miss the print.
- **Coverage**: `/complete` counts the gloss share of the trim from the server's own copy of the mask and stores it as
  `coveragePct` on the gloss layer.
- **Page order**: gloss layers are stored after every printed side (Print Front, Print Back, Gloss Front, Gloss Back:
  the research's order).
- **Downloads** (`makeFile`, dashboard buttons): a gloss layer's `gloss-pdf` (also `pdf` and `pdf-marks`: a mask never
  has marks) is the mask PDF, cached as `gloss-<side>-mask.pdf`; `png` is the mask as uploaded; any other format is
  "not found". Names end `_GLOSS`: `1042-bizcards-front_GLOSS.pdf`. The dashboard shows a gloss layer's buttons as
  «ماسك اللمعة PDF» (recommended) and PNG (`FORMATS_BY_METHOD['spot-uv']`). The production files still need the
  customer's approval, as for any item.
- **The printer's job text** (`src/gloss.js` `jobText`, called by `src/dispatch.js` for the WhatsApp and e-mail text): a line «لمعة بارزة 3D (سبوت يو في)»
  after the options: the glossed sides; one K100 mask page per side named `_GLOSS`, the same size and position as the
  print page; the order of work: print → matte lamination (only where the product has it: folded cards have none) →
  raised gloss on the flat sheet → then cut (and fold); standard height, about 50 µm; no gloss within 3 mm of the edges
  (and 6 mm of the fold). "Print areas" no longer lists the masks.
- **Sending to a printer**: a gloss layer always goes as its mask PDF, once, whatever formats were chosen.
  *(Being wired into the new send code of #286 after the merge with the live branch.)*
- **The return check** (dashboard, when the item is back from the printer: plain lines, no new control):
  «اللمعة: في مكانها بالظبط (±٠٫٢ مم)، مفيش شروخ على الطية، مفيش لمعة على الحواف المقصوصة، والقطع مش لازقة في بعض.», and
  when the piece folds (the stored layer's `folds`) or a side's gloss covers more than 30 %: «في التغليف: حط ورقة بين
  القطع عشان اللمعة ماتلزقش.» (research point 10).
- **Counts**: a gloss layer is no printed side anywhere money or work is counted: the side charge, the staff's job cost
  (also inside a planned step), the books' printed-side count (`src/accounting.js`), the order e-mails' list of sides.
- **No separate plan step.** The gloss goes on the flat sheet before cutting, so the same printer prints, laminates,
  glosses and cuts; a step of its own would bring the sheets back to us cut or uncut between steps. The order of work is
  in the job text instead (research point 8, read as a job-sheet step).

## Not built (each needs its picture first)

The matte black card (G3); "let our team place the gloss" (G4); everything under "Not drawn yet" in the build file
(a ready design with gloss placed; turning gloss off with parts glossed; gloss-only text; the thin-line, shadow and
"gloss over a photo" checks; holes, tassels, staples, spines; folders; soft-touch; the other 17 products); the
view-only share link shows the design as printed, without the tint, until it has its own picture (answered on #306).

## Where the code is

| File | What it holds |
|---|---|
| `public/js/gloss-rules.js` | Every number (`SETTINGS`), the per-product data (`PRODUCTS`), and the pure rules shared by the editor and the server: `config`, `sidesFor`, `edgeMm`, `foldEdge`, `zones`, `textPt`, `coverageLevel`, `checkElements`, `group` |
| `src/gloss.js` | The switch (`enabled`), the shop's copy (`forShop`), the refusals (`problem`), the sides a choice covers (`glossSides`), the stored layer (`sideRecord`, `sideIdOf`, `isGlossId`, `isGlossSide`, `withoutGlossSides`), the printer's job-text line (`jobText`) |
| `src/products.js` | The option and its sample prices; `raisedGloss: true`; lamination not added while gloss is on (`// ed:` wiring) |
| `src/app.js` | The switch in `createApp`; the product list; the design, complete and share routes; the mask downloads (`makeFile`), the side counts (`// ed:` wiring) |
| `src/printfiles.js` | The printer's mask page (`glossMaskPdf`), the coverage (`glossCoverage`), their shared pixel rule (`glossBits`) |
| `src/dispatch.js` | Calls `gloss.jobText` for the printer's gloss line; "Print areas" without the masks (`// ed:` wiring) |
| `src/accounting.js`, `src/notify.js` | Printed-side count and the order e-mails' sides without the masks (`// ed:` wiring) |
| `public/js/admin.js`, `public/js/i18n.js` | The dashboard's mask buttons and the return-check lines (`glossCheckLines`) (`// ed:` wiring) |

## How it is tested

| Test file | What it guards |
|---|---|
| `test/gloss-rules.test.js` | Every rule and number of `gloss-rules.js` (16 tests) |
| `test/gloss-server.test.js` | Switched off: nothing served, everything refused; on: the stored layers (and `folds`), the prices, the refusals, a mask of the wrong shape, the order e-mails' sides (5 tests) |
| `test/gloss-printer.test.js` | The mask PDF (size, boxes, one K100 stencil, nothing in the bleed, Ghostscript: black ink only and not flipped), the coverage, the page order, the downloads and their names, the job text (Arabic and English, with and without a fold), the counts, the return-check lines (12 tests) |
| `test/options.test.js` | Lamination's own prices are unchanged (it now finds lamination by id) |
