# Brief: finishes on letterheads and folders (issue #340)

**From:** the main chat's `[DESIGN]` #340, by Management's decision of 5 Dec 2026 (#339).
**Rule:** `CLAUDE.md`, "Finishes on paper" (5 Dec 2026). **Plan:** `docs/finishes/plan.md` (read all of it; section 4 step 1 is ours).
**Our branch:** `uiux/design-work`, only `docs/uiux/…`. We never edit `src/` or `public/`.

## What Management decided (his words)

"1. I dont want spot raised uv on business cards. 2. Letter heads and folders can have spot uv, raised gloss spot uv,
raised foil. Raised foil colors: gold, silver, rose gold, holographic, and glitter. Minimum quantity for any of the 3
above is 1000. 3. Option to have a team member do it is not available, only in the editor. 3. Black paper is
available, not black printed on white. 4. Spot uv, raised gloss spot uv, raised foil must show well in editor and in
preview."

His answers the same day are the table in `docs/finishes/plan.md` section 1. They are decided: do not ask them again.

## What we deliver

Pictures for his yes, before any code, in Arabic and English, at 360 and 1366. Seven groups, as #340 lists them:

1. **The finishes in the editor** (letterheads and folders): pick a part of the design, give it plain, flat spot UV,
   raised gloss, raised foil + colour (gold, silver, rose gold, holographic, glitter) or hot foil + colour (those five
   plus white). Several finishes and several foil colours on one design, each priced on its own.
2. **How each finish looks on the canvas**, so she can tell them apart (his rule 4).
3. **The preview**, Realistic and 3D, each finish showing well, with movement on the 3D view.
4. **Under 1,000 copies:** the finishes greyed with the reason, and the way to a 1,000+ pack.
5. **A black folder** (real black card): no ink tools; text and shapes in hot foil (6 colours) or another finish; a
   design made on white moved onto black; the 1,000 minimum.
6. **The cart line, the proof page, the order page and the invoice** with several finishes and colours.
7. **The dashboard:** the printer's or workshop's job card and send panel (one file per finish and per foil colour),
   the Review card, the price list per finish at «المطابع والورش», and «الحسابات»' cost lines per finish.

## Who builds what (for the build files later)

- Editor and preview parts (groups 1 to 5 inside the editor): the **«editor» chat** (owner's rule, 5 Dec).
- Everything else (cart, checkout, proof, order, invoice, emails, dashboard, server): the **main chat**.

## Starting point

Our own approved raised-gloss work, where it still fits: `docs/uiux/work/2026-12-05-raised-gloss/` (both sheets, the UX
spec, the build files on #306) and `docs/uiux/work/2026-12-05-gloss-third-sheet/`. Kept ideas: the gloss layer, the
tint, the coverage meter, the no-gloss edge band, the three proof views, the checks list. Replaced wherever the new
rule differs. In the code today: `public/js/gloss-rules.js`, `gloss-draw.js`, `gloss-proof.js`, `i18n-gloss.js`,
`src/gloss.js`, `preview.js`, `preview3d.js`; products `letterhead` and `folders` in `src/products.js`.

## Not wanted (decided)

- No finishes on business cards, folded cards or any other product. No black business cards.
- Black is a real black card, on folders only, from 1,000. No ink on black: words and text in hot foil only (the
  other finishes are allowed too).
- No "let our team place it" anywhere. Everything about it in our earlier sheets is dead (team proof, team fee, the
  delivery date counted from her approval of a team proof).
- No printing in house: every finish is done at a printer or workshop («المطبعة / الورشة», «المطابع والورش»).
- Blanks («خامات سادة») and production supplies («مستلزمات إنتاج») never under one word. The black folder card is a
  blank. Foil is the printer's, not ours.
- Prepayment only. Nothing made without a customer's order.
- Prices and pack sizes above 1,000 are samples until a printer quotes: mark them as samples in the pictures.
- No days added for a finish unless the printer's quote says so.

## Open (plan section 5): to settle in the pictures or ask Management once

- Folders: only the outside front today. Can the back, the inside or the pocket take finishes?
- Any other question goes in one numbered list, each with a recommendation, after checking `CLAUDE.md`, #339, the
  plan and #306's comments for an answer already given.

## How we work

UX spec → design-system check → UI pictures → design-system consistency → QA verdict → the chief of staff looks at
every picture → Management's sheet (numbered yes/no cards, before and after, recommendation, effort). His yes approves
the design only; the build files go on #340 only after he also says "send it".

Keep today's look. Words: «الإدارة», «العميل», «الموقع». Egyptian Arabic for the interface, plain English beside it.
No secrets, no customers' data, no Marvel art in any picture.
