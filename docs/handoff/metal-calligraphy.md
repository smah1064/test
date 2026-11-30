# Brief for the CNC & Laser chat: metal calligraphy wall art (from the main chat, 30 Nov 2026)

The owner asked the main chat (30 Nov, Cairo afternoon) to hand this product to the CNC & Laser chat. Read
`CLAUDE.md` and `docs/handoff/cnc-laser.md` first: the standing rules there still apply (credits, the owner's OK
before anything goes to the main chat, the files you don't edit on a branch for merging).

## The owner's instructions for this job (his words, lightly tidied)

> Tell the CNC & Laser chat to build it and test it locally and show it to me before sending back to you. But
> before coding it can ask me questions and show me photos of it.

And his rule from 30 Nov, now in `CLAUDE.md`: **study it, show him a picture or mock-up of how it will look and
work, wait for his yes, then code.** So the order is:

1. Ask him the open questions (below) and show him pictures (mock-ups). No code before his yes.
2. Build it on your own branch, based on the live commit (`375addb` or newer on `ccr-ca2b0d23-u6zfx5`).
3. Test it locally (the full gate: `npm test`, then `PREVIEW_LOCK=off npm run test:e2e`, nothing else running
   beside the browser tests) and show it to him working (screenshots on a computer and a 360 px phone, Arabic and
   English, and the workshop files).
4. Only after his OK, send it to the main chat (a `[MERGE]` issue as before, with the branch, the commits, the
   tests run and the requests for the main chat's files). The main chat reviews it, runs the full gate again,
   publishes and deploys. The product stays a draft (hidden) until he says "publish".

## The product (as the owner described it)

- **Metal calligraphy**: a verse or phrase from the shop's set, or the family name in calligraphy; round, arch
  or rectangle; size; black, gold or bronze.
- **Material**: metal Islamic calligraphy wall art, cut from 1.5 mm steel.
- **Two ways to order**: a quick one (pick a ready design, type a name, see the 3D preview) and a fully
  customised one (the special editor).
- **The editor**: the customer picks a verse or types a family name and sees problem spots marked while
  designing. **Ordering is blocked** if any part would fall out or is too thin to cut. **Holes for hanging are
  added automatically.**
- **The 3D preview**: the panel at its real thickness, hanging on a wall with its shadow. The customer can turn
  it and switch colour and size, on a phone too.
- **Workshop file**: a cutting file ready for a metal laser, plus a job sheet.

## The main chat's study (what exists to build on)

About a third of it exists already:

| Need | Already in the code | Notes |
|---|---|---|
| "Falls apart" (pieces) | `public/js/trace.js` counts pieces (corner-touching pixels are separate pieces), live in the editor (`measureCut`, `st.cutPieces`, the `check.cutPieces` warning for `laser.pieces: 'one'`); `src/laser.js` `cutReport` on the server | Today it is only a **warning**. For metal it must **block** ordering, in the editor and again on the server (the final file), so it can't be bypassed. |
| "Too thin" | `src/laser.js` `layerReport` (`minFeatureMm`, an erode-then-grow "opening": what doesn't come back is too thin) | Not used by any route yet. "Too close" (a gap under the minimum) is the same test on the empty space. |
| Exact cut lines | `src/laser.js` `engraveOutlines`: smooth outlines on the real edge (live since 30 Nov: an 8 mm circle within ~0.01 mm; `test/laser-outlines-smooth.test.js`), DXF R12 in mm | The base for the metal DXF (layers for the outside, the inside cuts, the holes). |
| Joining letters into one piece | `laser.bridgeMm` (a thick outline round the elements so they join: cake toppers, Ramadan décor) | One way to keep the dots of ب ت ن attached. |
| Workshop pack and job sheet | `src/lantern-pack.js` (ZIP with a bilingual README, SVG, DXF), `src/laser.js` `assemblyPdf` (A4 sheet) | Same pattern for the metal pack. |
| 3D cut piece | `public/js/preview3d.js` `laserCutout` (extrudes the traced design at its thickness), `placeBoard` (wall hanging scenes), metal-like materials elsewhere | New: steel at 1.5 mm, black / gold / bronze, hung about 1.5 cm off a wall with its shadow; turn it; switch colour and size inside the viewer, also on a phone. |
| Quick order | The ready-design page (`/design?id=`, `public/js/design.js`): type the name (`#dp-name-0`), see the 3D (the lanterns use it) | Ready designs must all pass the metal rules. |
| Sending to the workshop | Printing houses, now chosen **per product group** with single products set apart (live 30 Nov) | A metal workshop as a printing house. |
| Fonts for a family name | Aref Ruqaa, Amiri, Reem Kufi, Rakkas, Lalezar, Marhey… (`public/fonts`) | No Thuluth / Diwani font: real verse compositions need vector artwork. |

### The main chat's suggested plan (for you to refine with the owner)

- **The metal rules, one module for the browser and the server** (like `public/js/layers.js`): falls out, too
  thin (about 2 mm?), too close (about 2 mm?), checked at the chosen size (a design can pass at 60 cm and fail at
  40 cm: say the smallest size that works). Hanging holes placed automatically: two balanced spots near the top
  with enough solid metal round them; a small tab with a hole when there is no room; the customer can't remove
  them.
- **The editor**: shape, size and colour first; a verse from the set or a family name; problem spots marked in
  red on the design, each with a one-tap fix ("تخين الحروف", "اربطه بالإطار"); add to cart blocked while any red
  spot is left.
- **The workshop pack**: DXF (closed outlines in mm; outside, inside cuts and holes on separate layers), a
  reference SVG, and an A4 job sheet (picture, size, 1.5 mm steel, colour, quantity, hole positions, cut length,
  number of pierces, estimated weight).
- **The order of work**: pictures first; then product data and the rules; the editor; the quick order; 3D; the
  workshop pack; each stage tested and shown to the owner.

### Questions the main chat asked the owner (not answered yet: ask him)

1. Style: letters as metal joined to a frame (the usual style; the main chat's recommendation), or letters cut
   out of a solid sheet?
2. The verse set: where the calligraphy art comes from (vector files from a calligrapher or his own set), checked
   letter by letter. Fonts can't make proper Thuluth compositions, and AI must not draw Quran text (it gets
   Arabic wrong). Which verses and phrases?
3. Sizes and the price of each size and colour.
4. The workshop's limits: minimum stroke and gap, largest sheet, DXF version, hole size, whether wall spacers
   and screws come with it, and which workshop.
5. The finish: powder coat on mild steel? The exact gold and bronze?
6. Shipping: can the courier take an 80 cm flat parcel, and at what cost?

Also: a product photo with Creative Claw needs his OK on the credits first (the credits rule).

## Files

- Yours: the laser / CNC parts of `src/products.js`, `src/laser.js`, new modules (a metal rules file, a metal
  pack file), `public/js/preview3d.js` (tell the main chat before merging), `src/library-packs/` (a new pack),
  tests, `docs/`.
- **The main chat's** (don't edit on your branch; list what you need in the `[MERGE]` issue, with a small ready
  patch where you can): `src/app.js` (routes, the server-side block, the job's files), `public/js/editor.js`
  (the special editor's hooks: a separate module of your own is best, with the smallest hooks in editor.js),
  `public/js/i18n.js` (put new words in your own `i18n-*.js` file), `public/js/admin.js`.
