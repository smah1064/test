# Brief: metal calligraphy editor with a 3D preview

For the CNC & Laser chat, from the Research chat, 30 Nov 2026. The owner asked for this and read it before it was sent.

## What the owner wants

A new product, **metal Islamic calligraphy wall art**, with its own editor and a 3D preview. The customer picks a verse or types a family name, chooses a style, shape, size and colour, and sees the finished metal panel hanging on a wall in 3D before paying. The editor stops any design the workshop can't cut.

The owner chose this product from the research report "Trending CNC and laser products" (item 4; `docs/research/cnc-laser-products.md` on branch `claude/practical-planck-i1qq10`). The research found Gulf prices of SAR 199 to AED 380 (about EGP 2,850–5,600) for metal Ayat al-Kursi panels, and no Egyptian shop selling one.

## The product (research suggestions; the owner decides)

| | Suggestion |
|---|---|
| Material | 1.5 mm cold-rolled steel (hot-rolled coats badly). Brushed stainless as a later option |
| Shapes | Round, arch, rectangle |
| Sizes | 60 × 80 cm and 80 × 100 cm |
| Finishes | Powder coat: matte black, gold, bronze (outside supplier, price not known yet) |
| Mounting | 2 cm standoffs, 4 holes |
| Content | Ready verses and phrases (Ayat al-Kursi, Bismillah, Mashallah, Alhamdulillah), or a family name in calligraphy |
| Price | About EGP 1,900–2,500 (60 × 80, black) and 2,800–3,500 (80 × 100, gold), not yet set by the owner |

## What already exists to build on

- **Cut-out products with joined letters.** Products with `laser: { kind: 'cut', pieces: 'one', bridgeMm }` in `src/products.js` already give text a thick outline so letters and Arabic dots join into one piece (`public/js/fabric-ext.js` `laserTone`, used by `public/js/editor.js` and `public/js/design-render.js`).
- **Workshop files and checks.** `src/laser.js`: `cutSvg` (cut paths in mm), `cutReport` (number of pieces, smallest piece) and `layerReport` (thin parts below `minFeatureMm`, floating pieces).
- **3D raised calligraphy.** `public/js/preview3d.js`: `raisedBlock` extrudes the design's traced outline (the layered calligraphy board, product `calligraphy`, shows its words as a raised gold layer). There are metal materials and a `RoomEnvironment`.
- **Layer rules.** `public/js/layers.js` holds the shared rules for multi-layer pieces, if a backing plate is ever wanted.

## What to build

1. **Product data.** A new product (for example `metalcalligraphy`) as a single cut piece in metal, with the shapes, sizes and finishes above. A metal profile: sheet thickness, minimum line width, minimum hole.
2. **Metal rules in the editor.**
   - One connected piece. Everything not joined to the rest falls out: Arabic dots, and the closed inner shapes of letters like و ه ص. Offer ways to connect them: the existing outline join, a frame or base line the letters touch, small bridges.
   - Minimum line width about the sheet thickness (start at 1.5 mm), and holes no smaller than about 1 mm so powder coat doesn't fill them. Confirm both with a test cut.
   - Show the problem spots on the design while the customer works, and block "add to cart" until the design is one piece with no parts too thin.
3. **Mounting holes.** Add 4 holes for the standoffs automatically on solid parts of the design, or on the frame.
4. **3D metal panel preview.**
   - Only the cut-out shape, extruded at its real thickness (1.5 mm), with no board behind it.
   - Powder-coat looks: matte black, gold, bronze.
   - Hanging 2 cm off a light wall, with a soft shadow, using the existing room lighting.
   - The customer can turn it and switch colour and size. It must work on phones.
5. **Workshop files.** A DXF of the cut path in mm (closed outlines, ready for a fibre laser), plus the SVG. A job sheet with size, finish colour and hole positions.
6. **Calligraphy content.**
   - Ready designs from files with a licence for selling products, or from a commissioned calligrapher.
   - For names: calligraphy fonts (Thuluth, Diwani style) whose licence allows products. The current editor fonts are modern Arabic styles.
   - The Quran text has no copyright, but each calligrapher's drawing of it does. Never trace another seller's panel.
7. **Proof step for custom names.** A name drawn by a calligrapher is a premium option. The customer approves a proof before cutting.

## Before launch

- **Test cut.** One dense Ayat al-Kursi on 1.5 mm steel, on the owner's metal cutter or outside (one Alexandria shop advertises fibre cutting at EGP 13 a minute). Use what survives to set the minimum line, dot and hole sizes in the editor.
- **Powder coating.** Get a price from a Cairo supplier for black, gold and bronze. The margin depends on it.
- **Photo.** A product photo in the shop's style needs the owner's OK on credits first.

## Rules that apply

- Don't edit `src/app.js`, `public/js/editor.js`, `public/js/i18n.js` or `public/js/admin.js` on a branch for merging. Ask the main chat in a `[MERGE]` issue, and tell the owner first what you want to send.
- Credits: estimate first and wait for the owner's OK.
- Payment is prepayment only; never promise cash on delivery.
- The Marvel licence doesn't cover this product; no characters, club badges or brand logos.

## Decisions for the owner

- Sizes, shapes and prices.
- Finishes at launch: black only, or black, gold and bronze.
- Cut in-house or outside.
- Standoffs included in the price, or sold separately.
- Custom calligraphy names at launch, or later.
