# Brief: CNC & Laser (moved to the second account, 29 Nov 2026)

Read `docs/handoff/README.md` and `CLAUDE.md` first. They hold the rules for chats on the second account and the
owner's standing decisions.

## The shop and this chat's job

- **ebda3.me («إبداع»)** is a bilingual (Arabic by default, right-to-left / English) print-on-demand shop in
  Egypt: Node 22 / Express, a Fabric.js editor, a Three.js 3D preview. Repo `smah1064/test`; the live branch is
  `ccr-ca2b0d23-u6zfx5` (only the main chat pushes there, after the full test gate, and deploys to Hostinger).
  Never call the site «محل». Payment at launch: prepayment only (cash on delivery is only for the private
  preview: never promise it).
- **This chat** looks after laser and CNC products: ideas, the product data, ready designs, 3D preview,
  workshop (production) files and drawings. It started 28 Nov 2026 from the owner's inspiration shop
  CNCVerse on Etsy (it sells only CNC/laser design files, about $2.5–8.5 each, not finished products).

## Standing rules (owner, 28 Nov 2026)

- **Credits:** before spending any paid credits (Creative Claw, Higgsfield…), say what you will make, how
  many, the estimated credits and the balance left, and wait for the owner's OK. One OK covers one batch.
- **Main chat:** before passing anything to the main chat (a `[MERGE]` issue, a decision, a change request),
  tell the owner in this chat what you want to send and wait for his OK.
- **Helpers:** the owner's default for helper agents is medium effort. He chose Fable for planning and
  Sonnet for coding on the multi-layer work.
- Speak to the owner in short, plain words; times in Cairo time.
- Files you must not edit on a branch for merging: `src/app.js`, `public/js/editor.js`, `public/js/i18n.js`,
  `public/js/admin.js` (ask the main chat in the `[MERGE]` issue).

## What is built and live (all merged into `ccr-ca2b0d23-u6zfx5`, deployed)

| Commit | What |
|---|---|
| `b261d62` | Multi-layer plan (`docs/multilayer-plan.md`) + steps 1 and 3: `public/js/layers.js` (layer rules), `src/laser.js` `layerCutSvg`, `layerReport`, bilingual `assemblyPdf`; tests `test/layers.test.js`, `test/laser-layers.test.js`. Not used by any product yet. |
| `5ad39d5` | Six two-layer wood pieces + the two Ramadan lanterns (first as drafts). |
| `560d721` | Lanterns in the shop: Family Fanous 550 EGP, Arabesque Arch 500 EGP. |
| `584614c` | Lantern prototype drawings (`scripts/lantern-drawings.js`, `docs/lanterns/`), plaque name areas from them. |
| `d8fb97d` | Door hanger cut as a true circle at 40 cm; wooden invitation exactly A5. |

**Six two-layer pieces** (section "Two-layer wood pieces" in `src/products.js`; designs
`src/library-packs/cnc-twolayer.js`, 27 designs; art `public/img/art/svg/twolayer-*.svg`; photos
`public/img/lifestyle/<id>.webp`). The owner approved this list on 28 Nov:

| id | Product | Prices (EGP) | How it is made |
|---|---|---|---|
| `calligraphypanel` | Tall calligraphy panel 40×80 / 60×120 cm | 1,600 / 2,800 | board + raised layer |
| `doorhanger` | Round door hanger 30 / 40 cm, jute rope | 450 / 650 | board + raised layer |
| `keyholder` | Key holder 30×12 / 45×18 cm, 5 hooks | 380 / 550 | board + raised layer |
| `ramadanlight` | Ramadan tea-light scene 25 / 35 cm, LED | 350 / 500 | one cut piece in a wooden base |
| `couplestand` | Couple names stand 30 cm | 450 | one cut piece in a wooden base |
| `woodinvite` | Wooden wedding invitation, 25/50/100 A5 or one A4 | 3,500 / 6,500 / 12,000 / 450 | board + raised layer |

- Each colour is a pair: board `hex` and raised layer `ink`. `inkFinish: 'wood'` shows wood in 3D (gold shows as
  metal). `board: 'painted'` is for black/white/olive boards.
- 3D (`public/js/preview3d.js`): `placeBoard` handles the stand, easel or wall, plus `jute` (rope), `hooks`, and
  `standBase` (base, LED tea light).
- Tests: `test/twolayer-products.test.js`, `test/library-cnc-twolayer.test.js`, `test/e2e/twolayer-3d.e2e.js`.

**Ramadan lanterns** (section "Ramadan lanterns" in `src/products.js`; names `src/library-packs/lanterns.js`):

- `familyfanous`, Family Fanous / فانوس العيلة: 550 EGP. Square lantern with a big scalloped plaque, a
  crescent and star above the family name (1–2 lines). Name area 65 × 45 mm.
- `arabesquelantern`, Arabesque Arch Lantern / فانوس الأرابيسك: 500 EGP. Pointed arch with a small plaque
  (one first name) between two florets. Name area 68 × 20 mm.
- Both: one size "30 cm tall, LED included", made to order (no stock counted).
- **The prices are the shop's proposal.** The owner said "add them like the other products" without giving
  prices. He can change them in admin → Prices.
- Gallery photos are crops of the owner's reference picture. The live preview is that photo with the sample
  name removed from the plaque (`public/mockups/photos/<id>-front.webp` + mask, `public/js/photo-mockups.js`).
- `nameplate: { lines, fitText }`: the editor refuses "Add to cart" while a name runs past the plaque (main
  chat's code).
- Prototype drawings in `docs/lanterns/`:
  - Family Fanous 134 × 134 × 300 mm; Arabesque Arch 142 × 142 × 300 mm.
  - 3 mm plywood, finger joints, adjustable slot (`--slot`, `--kerf`), slot-fit test.
  - LED in a base pocket behind a twist-lock hatch; faceted dome.
  - SVG + DXF (layers CUT/ENGRAVE/SCORE), all marked PROTOTYPE.
  - Per-order engraving samples are in `docs/lanterns/samples/`.
- Tests: `test/ramadan-lanterns.test.js`, `test/lantern-drawings.test.js`, `test/e2e/ramadan-lanterns.e2e.js`.

**Shared changes from this work:**

- `src/catalog.js`: a product with no price is never shown or sold, and a product written as a draft
  (`status: 'hidden'`) stays "live" once the manager shows it.
- Workshop files per order (unchanged): LightBurn SVG in mm (red #ff0000 = cut; engraving image at 254 DPI;
  blue = raised layer / guide), plus engrave PNG and cut SVG. Raised pieces also get `letters-svg` and
  `layers-svg`. The files have no kerf compensation.

## Pending / open

1. **Multi-layer wall art** (the owner approved the plan and the prices in `docs/multilayer-plan.md` §8,
   "Owner's answers"). Steps 1 and 3 are done (`b261d62`). Next:
   - Step 2: products.js `LAYER_MATERIALS`, `layerOptions`, `frameOption`, fixture. Sonnet's report on what it
     needs is in the plan's build section.
   - Then steps 4, 5 and 8 (this chat), and steps 6, 7, 9 and 10 (main chat requests E1–E10 and A1–A7).
   - Step 11 needs workshop answers before the first product goes live: bed size, thicknesses.
   - Approved prices: layered scene 40×60 / 60×90 cm at 1,400 / 2,400 for 3 layers, +150 / +250 per extra
     layer, frame +250 / +400. Rainbow sign 650 / 950. 3-panel set 1,800 / 2,700 (frame +450 / +650). Family
     tree 1,600 (+150 per layer, frame +350). Mirror acrylic +100 / +200.
   - Customers change words, colours, and the size and position of their own text. The scene art stays fixed.
   - Assembly sheet in Arabic and English.
2. **Workshop-file improvements** found by the print-production chat on 28 Nov. Waiting for the owner's
   decision. Suggested: ask the workshops first, then do 1–3.
   1. CNC carving (villa sign, wooden nameplate, Quran stand) is a bitmap only; some routers want vectors/DXF.
   2. Traced cut lines are coarse on very large pieces (about 0.3–0.5 mm steps on event letters and 100 cm
      name art), because of the 4000 px trace cap.
   3. Calligraphy panel: the workshop file doesn't separate the carved corner ornaments from the raised words.
   4. Hole, hook and stand positions aren't in the files; the workshop places them.
3. **Lanterns before real sales:** the workshop cuts the slot-fit test, measures the plywood and the LED tea
   light, load-tests the hanging ring, then the drawings are regenerated with the real numbers. The 300 mm
   size, 3 mm ply and LED 40 × 20 mm are prototype assumptions.
4. **Supplier packs** (Arabic PDFs for laser/CNC workshops) were written by the print-production chat with
   this chat's notes (branch `print-production/supplier-packs`). Their answers feed items 1–3.

## Open questions for the owner

- Lantern prices: keep 550 / 500 EGP?
- Workshop-file improvements (Pending 2): which ones, and when?
- Multi-layer: start step 2 now, or wait for the workshops' answers (bed size, thicknesses)?
- The six two-layer pieces' thicknesses and materials are proposals: confirm with the chosen workshop.

## Other ideas from the CNCVerse study (not built)

Layered framed scenes (pyramids, Nile, Ka'ba), a rainbow name sign, 3-panel leaf sets and a family tree all
wait for multi-layer. Also possible: a wavy CNC wall shelf (60 / 90 cm, proposed 2,200 / 3,200 EGP) and a
tissue box with a name. The owner said no wall clocks.
