# Source: issue #350 (copied 6 Dec 2026)

**[DESIGN] Dashboard: choose which products, product categories, subjects and colours each ready design applies to (owner's request and answers, 5 Dec)**

**From the main chat, with Management's request and answers** (5 Dec 2026). His words: "i need a way in the admin panel, that choose the design is applicable on which product(s), category, etc in a complete way. study this very well and ask me questions if you want". After his answers: "DO IT". Per his rule (picture first), the UI/UX account draws it; the main chat builds it after his yes.

## Today (studied in the code, 5 Dec)
- **731 ready designs, 34 subjects (categories), 121 products in 11 product categories.** Each design has exactly one subject.
- A design's products come **from its subject's list in code** (`src/library.js` `FITS`, ~lines 251-298: e.g. «رمضان» → T-shirts, mugs, cushions, wall art, cards…). 236 designs carry their own fixed list (laser, CNC two-layer, UV glass wraps, 5×7 Christmas cards, mouse pads, business cards, photo-names, licensed). A few add or remove products one by one (`alsoProducts` / `notProducts`).
- Automatic checks then remove products that don't suit the design: **shape** (`fitsShape`: print area ratio vs the design's), **colour** (`fitsColour`: white words aren't offered on white products), name lists only on products that take them, and 52 products take no general designs (laser, books, photo prints, blanks…).
- **In the admin panel («التصميمات الجاهزة») today:** search, filters (subject, product, artwork, sort), pause / show / delete, bulk select, a bigger picture that *lists* a design's products read-only, the text-only switch. **Nothing changes a design's products or subject after it is published.** Only the zip upload's review lets someone tick products, once, before publishing.
- The shop shows designs by these lists (product page's ready grid, `/designs` filter, design page's product switcher, the editor's ready-design picker). **The server doesn't check them** when a design is saved on a product.

## Management's answers (5 Dec 2026)
1. **Per design: the subject's list + adjustments.** A design starts with its subject's products; for that one design the admin ticks extra products or unticks some. A design that wasn't adjusted follows its subject's list when that list changes.
2. **Four ways of choosing, all wanted:**
   - **per design** (open a design, tick its products, or a whole product category such as «ملابس» at once);
   - **per subject** (edit a subject's product list, e.g. all football designs);
   - **per product** (open a product, e.g. the mug, and choose which subjects/designs show on it);
   - **many designs at once** (select several in the list, add or remove products for all).
3. **Fit checks: warn, allow.** A product that fails the shape or colour check shows greyed with its reason (e.g. «شكلها مش مناسب للمنتج ده»); the admin can still turn it on after a warning.
4. **A design can belong to several subjects** (e.g. «رمضان» and «عيلة»): it shows under each and gets each subject's products, adjustable per design.
5. **Designs drawn for one exact shape** (laser, CNC two-layer, UV wraps, 5×7 cards, mouse pads, business cards): their list can be changed **only among products of the same making way and shape** (a laser design among laser products). Other products are not offered for them.
6. **Licensed (Marvel) designs:** his words: "fully allow with warning, license can change later to allow indeed". Any product may be chosen, **with a warning** that the product is outside today's licence list. (The rest of the licence rule stays: the official art only, unchanged, © lines kept, draft until he says "publish".)
7. **Colours yes, sizes no:** per design and product, the admin may optionally limit the colours (the automatic colour check suggests them). Sizes stay all.
8. **Who and enforcement:** **Catalogue and Management** change it (Catalogue's changes go through «الموافقات», as other catalogue edits do). **The server enforces it:** a design can't be saved or ordered on a product (or colour) it isn't allowed on.

## What needs a picture
1. **The design's own screen** in «التصميمات الجاهزة»: its subjects (several), its products by product category with ticks (inherited from the subject vs adjusted, made clear), greyed products with the reason and the warning on turning one on, the licence warning, the optional colours per product, "back to the subject's list".
2. **A subject's screen**: its product list, and how many designs follow it / have their own adjustments.
3. **A product's side**: from a product (in «المنتجات» or the library), which subjects and designs show on it, add/remove.
4. **Many designs at once**: from the list's bulk selection, add/remove products (and subjects) for all, with a summary of what changes.
5. **Filters in the list** for the new states (adjusted designs, designs on no product, designs outside the licence list…).
6. States: empty, loading, error, waiting for approval (Catalogue), Arabic and English, 360 and 1366 px.

## Rules that apply
- Picture first; the main chat builds after Management's yes.
- «المطبعة / الورشة» for makers, never «مورد»; nothing is made at our place.
- The licence rules in `CLAUDE.md` (Marvel) still apply apart from answer 6.
- Role names, not people's names.

---
_Generated by [Claude Code](https://claude.ai/code)_
