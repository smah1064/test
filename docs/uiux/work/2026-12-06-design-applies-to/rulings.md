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

## Ruling 3 (6 Dec 2026, 05:33 Cairo time): after my look at lot `da-` (the design's own screen)

The lot is close. Back to the UI designer, one round:
- a) **The group tick is a dash whenever some but not all of the group's products are on** (the count is under the
  total), also when the ones left are greyed: a full tick beside «٤ من ٥» reads as a fault. A tap on a dash turns on
  every product that can be turned on; when none is left to turn on, it turns the group off.
- b) **S5 shows the case with a suggestion** (his answer 7: the colour check suggests): the spec's second sample,
  `ce-18-kebert` on «هودي», with «مقترح: …» and «استخدم الألوان المقترحة». The all-colours-fine case is words only.
- c) **S4: a design of a draft collection does not carry «على الموقع»**: today's `rd.st.none` («مش ظاهر على الموقع»).
- d) **The amber dot on a group** (unsaved changes inside) is never the only sign: it has a name for a screen reader
  and the footer's «● ٣ تغييرات» is its legend; kept as drawn.
Accepted as drawn (notes-da.md): ✕ in the header (the panel's own close); the shop's real group names («هدايا
ومناسبات», «طباعة صور»): both lots use them and the spec's tables are corrected; no «من القسم» tag on plain rows (a
tag only where a row differs from its subject); «تمام» closes S6a; S6b as the Catalogue variant; S7 as drawn; at 1366
the colours line under the name (the columns are 310 px); the accent link on tinted grounds (4.51 to 4.73, passes);
names at 700; the stand-in picture on S4 (the repository holds no official art; said on the sheet).

## Ruling 4 (6 Dec 2026, 05:40 Cairo time): after my look at lot `db-` (S8 to S13)

The lot is close. Back to its UI designer, one round:
- a) **Group names are the shop's real ones** («هدايا ومناسبات», «طباعة صور»), as in lot `da-`.
- b) **The fold arrow on a group head is lot `da-`'s chevron**, not a solid triangle: one part, one look (ds.md N1).
- c) **Row arrows point left in Arabic** (the subjects' rows in S8a, «شوف منتجات كل قسم» in S11): the pictures copied
  today's wrong-way arrow (the fault reported as #368). Drawn as it will be once #368 is fixed; the build note says so.
Accepted as drawn (notes-db.md): Arabic plurals by the rule («٧ تصميمات», «٢٢ تصميم»); S9 at the moment after «أطفال»
is switched on; S10's second sample in words only; the chips slid to the new ones; the design's name on the approval
card; S13 with the magic mug and today's «حذف»; the extra pictures (the four-button bar, the fourth approval card).
`db-s10-ar-360-b.png` is a superseded one-piece shot: not used on the sheet (kept; no file is deleted without asking).
The UX designer brings the spec in line with both lots: the group names, no «من القسم» tag on plain rows, the group
tick rule of ruling 3, S5's sample, S4's pill, the plural forms, and a key for every word the lots had to borrow.

**A correction owed to Management:** the "57 designs on no product" I told him about are text-only designs hidden by
his own text-only switch, which is on in a fresh copy; with the switch off no design is on no product. Told plainly
with the sheet.
