# Rulings of the chief of staff: #350 (which products each ready design applies to)

## Ruling 1 (6 Dec 2026, 05:05 Cairo time): the UX designer's open points after the spec

1. **Licensed designs and the 52 products that take no general designs** (laser, CNC, UV own-design products, books,
   blanks…): drawn as the spec has it (not offered, one line says why). His answer 6 says "any product", so this
   narrowing is not ours to decide silently: it goes to him as a question on the sheet (54), with the reason.
2. **"Outside the licence list"** means outside the collection's 12 products, not outside the design's one product. Yes.
3. **Exact-shape is a mark in the data** (the 223 starter designs; laser and vector uploads). Zip-uploaded and
   editor-published designs are ordinary and keep their own list until someone presses «خليه يتبع القسم». Yes; a
   point for the build note.
4. **Detaching a manager-made product from its base** is not in this design. The product's screen only says it follows its base.
5. **A product's side** (S9) is one request: the approval card shows counts first, names behind «كمان». Yes.
6. **The bulk bar at 360** stays within two rows with the new «المنتجات…» button: the design-system specialist and the UI designer settle how.
7. **The entry to a subject's products** is a row under the chips, not a new toolbar button. Yes.
8. **A design is read-only for Catalogue while its request waits**, with «اسحب الطلب»: kept if it matches how today's
   waiting catalogue edits behave; the design-system specialist checks today's pattern and says.

Lots for drawing (separate files, in parallel): lot `da-` = the design's own screen (S1 to S7 and S14);
lot `db-` = the subject, the product's side, many at once, the list, «الموافقات», the customer side (S8 to S13).

## Ruling 2 (6 Dec 2026, 05:15 Cairo time): after the design-system check (`ds.md`)

- **A waiting request behaves as waiting edits do today** (ds.md §3 point 8; reverses ruling 1 point 8 and the spec's
  rule 19): the design's screen stays editable for Catalogue, the tile carries today's blue tag, the screen shows
  today's top note with «شوف طلباتي» and the footer line «اتبعت للموافقة: مستني الإدارة», Save is off until a new
  change, and «اسحب الطلب» lives only in «الموافقات». One way of waiting across the dashboard; no read-only lock.
- **ds.md §5, points 1, 2 and 4 to 11: accepted as the specialist recommends** (centred `dialog.ask-form` for yes/no
  questions, the new `dialog.da-sheet` for S5, S6a, S6b and S10; the panel's own footer as the save bar; the approval
  card as a `dl` with 6 names then «+n كمان»; `role=checkbox` everywhere; the colours line under the name at 360 and
  on the name's line at 1366; at most three tags on a tile; no popover; list rows instead of chips with ×; the
  compact two-line summary in the footer; a segmented control, not tabs).
- **The bulk bar at 360:** as ds.md §3 point 6 (three buttons at most on row 2; pause and show fold into «⋯» when four would show).
- The UX designer corrects the spec for all of the above before drawing starts; the words follow the spec.
