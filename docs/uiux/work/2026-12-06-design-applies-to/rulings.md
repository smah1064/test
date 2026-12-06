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

## Ruling 5 (6 Dec 2026, 05:54 Cairo time): after the one final review (`qa-final.md`: pass with fixes, 7 must fix)

- **Issue 1 (S9, the licensed subject):** a subject whose designs all keep their own list has no switch on a product's
  side: it is not in the switch list, and its designs sit under «تصميمات قايمتها لوحدها». The UX designer sets the
  counts that follow (the tag "n of n" counts only subjects that have a list).
- **Issue 2 (S13, answer 51):** a blocked item is never ticked, never in the total, and the order cannot be confirmed
  with it: the cart and checkout follow what today's unavailable item already does, plus the reason line and
  «غيّر المنتج». The checkout line names only actions the item offers. The UX designer reads today's behaviour and
  writes it; lot `db-` redraws.
- **Issue 3 (the summary before saving):** one rule everywhere: pressing the save button always opens the summary
  sheet (6b) with the full rows and the final button; what a page shows before that (S8's card, S10's two lines in the
  footer) is only a live preview. Lot `da-` draws one more picture: the sheet with every section («اتضاف», «اتشال»,
  «الألوان», «تحذيرات»), Management's variant.
- **Issues 4, 5, 6:** as the reviewer says (plurals; «معدّلة» only on a tile whose saved design has its own
  differences; Arabic digits in «طقم كوستر (٤)»).
- **Issue 7 (colours):** the last colour cannot be unticked (`da.col.min`, `colourNeeded`); to take a product off,
  untick the product. Rule 12 is corrected.
- **A single design on a product's side (his answer 2: "choose which subjects/designs show on it"):** it must be
  possible there, not only from the design: a subject's row on S9 opens that subject's designs on this product, each
  with a tick; unticking one is that design's own «اتشال يدوي». One more picture from lot `db-`.
- **Question 54** is worded for the 52 products as a whole: they take only their own designs, so they are offered
  to no ordinary design and to no licensed one.
- The 13 build-note items go into the spec's build points (UX designer); the 4 notes stand.

## Ruling 6 (6 Dec 2026, 05:59 Cairo time): the blocked item in the cart, after the UX designer read today's code

Ruling 5 said two things at once ("never ticked" and "as today's unavailable item"). Today's cart already has one way
for an item that cannot be ordered: it keeps its tick and its place in «مختار n من n», it is out of the subtotal,
the delivery and the total, and pressing the order button with it ticked sends nothing: the page goes to the item and
says why. **That stays, unchanged**: one way for every blocked item, and no change to the cart's sums. This feature
adds only the reason line («التصميم ده مبقاش معروض على المنتج ده.») and the button «غيّر المنتج» in place of
«تعديل التصميم»; «احفظه لبعدين» and «حذف» stay as today. The UX designer corrects rule 25 and S13c; lot `db-`
draws a cart of two items as the real page shows it.
Also: S9b's result line counts designs (`da.sum.resultD` stays); the tag «هيظهر على ٢٢ تصميم» stays as drawn.

## Ruling 7 (6 Dec 2026, 06:14 Cairo time): after my look at the redraw; the design is ready for Management's sheet

All seven must-fix items of the final review are done and seen by me (S9 without the licensed subject; S9b; the cart
of two items as today's page treats a blocked item; the full summary sheet with a sum that adds up, 26 + 3 − 1 = 28;
the plurals; the tiles' tags; Arabic digits; the colours rule). No second review (the lean rule: one).
- **The blocked item keeps today's «شارك» and «⋯»**: this feature removes nothing from the cart except «تعديل
  التصميم» on that item, replaced by «غيّر المنتج». The picture leaves the two small buttons out; the build note says they stay.
- The checkout picture hides the payment block of the local copy (no payment way is set up there): not part of this feature.
- Unused, kept: `db-s10-ar-360-b.png`, `db-s9b-ar-360-3.png`.

## Ruling 8 (6 Dec 2026, 06:26 Cairo time): after the one check of the build files (`qa-handoff.md`: pass with fixes)

All must-fix and nice-to-fix items go to the UX designer as the reviewer routed them, with these rulings:
- `apv.notePh` is reused as it is (every role shares it). Its Arabic with a role name («لـالمنتجات…») is today's own
  small fault: named in the build note as such; the pictures show it as it should read.
- Detaching a manager-made product and the exact-shape mark are "Decided", not open points (ruling 1, points 3 and 4).
- Question 54 is marked "waiting" at each rule and screen it touches, only in the file that holds that screen.
- **Told to Management as one more "decided for you" line:** a licensed design keeps its own product list, so it is
  changed from the design itself or with many at once, not from its subject's list or a product's subject switches.
  Added to the sheet's box (part 4 re-shot) and said to him in the chat.

## Ruling 9 (6 Dec 2026, 06:31 Cairo time): the build files' fix round, accepted; sent

The four files (`handoff-main-1.md` to `-3.md` for the main chat, `handoff-editor.md` for the «editor» chat) carry
Management's "Ok for 54 to 56" (06:28) and go to #350 as four comments. No second check (the lean rule: one).
