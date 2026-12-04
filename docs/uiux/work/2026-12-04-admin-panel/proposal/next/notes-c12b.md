# Card 12, «اطلب تصحيح»: how the three pictures were made (UI designer 3)

4 Dec 2026, evening. Spec: `c12b-ux.md` (§b words, §c pictures); approved base: `../handoff/c12.md`, `../img/c12-after-3.webp`.
Same data copy as the approved card 12 pictures (`scratchpad/admin/ui3/data`: receipt IN-0005 recorded there earlier;
IN-0004 untouched). Local server on that copy; Playwright Chromium, phone 360, touch, scale 2, Arabic. Everything new
is added at run time (`page.evaluate`, `page.addStyleTag`); nothing was sent to the server, no request exists in the
data. Script `scratchpad/admin/ui3/c12b.js` (helper `lib3.js`). Blue ring `#1d4ed8` drawn afterwards. No page errors.

## Files (`next/img/`)

| File | Size (CSS px) | What it shows |
|---|---|---|
| `c12b-1.webp` | 360 × 780 (one phone screen) | The storekeeper, «المخزن» › «استلام», scrolled to IN-0004 (row as after-3), the form «تصحيح IN-0004» open over it. Ring on the dialog. |
| `c12b-2.webp` | 360 × 780 | The IN-0004 row while the request waits, with the toast «اتبعت للإدارة للموافقة: …» at the bottom. Ring on the row. |
| `c12b-3-1.webp` | 360 × 265 | Management, «الموافقات» top: the four chips with «طلبات الفريق» pressed (٥), «الكل» ٨, «مرتجعات» ١, «المخزن» ٢, and the heading «طلبات الفريق». |
| `c12b-3-2.webp` | 360 × 438 | The storekeeper's request card, the last (oldest first, newest at the end) of the five team cards. Ring on the card. |

**Picture 3 is split in two** (`-1`, `-2`): the card is the fifth team card, 1,661 px down; one picture from the
chips to the card would be about 2,050 px tall (the limit is about 1,400). Not the single `c12b-3.webp` the brief names.

## How each was made

1. **The form.** The row's actions part as after-3 (greyed «الغي الإذن», «ده من يوم تاني», «اطلب تصحيح»). The dialog
   is built with **askForm's own markup** (`dialog.ask-form` > `form`, `h3`, `p.muted`, `label.field` + `input`/`textarea`,
   `.ask-form-msg`, `.ask-form-btns` with `.btn-primary` and the plain close button «إلغاء» = `me.cancel`), copied from
   `public/js/admin.js:2837`, because `askForm` is private to `admin.js` and not callable on «المخزن» (spec e.6).
   Values: the number box shows «١٠» (typed over the prefilled 12; Arabic digits as the page's own boxes show them), the
   textarea «عدّيت كرتونة مرتين، ووصل ١٠ بس». The focus was taken off so no caret shows.
2. **The waiting row.** Actions part: `.btn[disabled]` «الغي الإذن», reason «ده من يوم تاني» (13.5 px `--ink-2`), the
   amber tag `.whm .tg.amber` «التصحيح مستني الإدارة» in place of «اطلب تصحيح», then a plain `.btn` «اسحب الطلب».
   The row's own «١٢ مستني فاتورة» stays. The toast is the page's own `POD.toast` with the `ap.sent` words.
3. **Management's card.** «الموافقات» rearranged exactly as designer 2's card 2 script does (`ui2/c2.js`: toolbar under
   the lead, heading «طلبات الفريق», team cards oldest first, no «مستني» tag), then the chip «طلبات الفريق» set
   `.on` and the warehouse and returns blocks hidden (the filter). Counts as the copy gives them plus this request:
   team 4 + 1 = ٥, all 7 + 1 = ٨. The card is a **clone of today's team card** (the transfer request card, the one
   with the note line), its texts replaced: head «حسن» · «المخزن» · «اتبعت ٤ ديسمبر، ٥:١٠ م»; summary; the changes
   list `.apv-dl` («زمزمية مياه سادة · أبيض 750 مل:» «١٢ ← ١٠»; «الغلط:» «عدّيت كرتونة مرتين، ووصل ١٠ بس»); the note
   line; the note box «ملاحظة لـحسن (لو حابب)»; «وافق» `.btn-primary` and «ارفض» plain `.btn` with their icons, as today.

## Where I differ from the spec, and why

1. **Picture 3 is two files** (above).
2. **The «لو وافقت» line** is drawn as a plain grey `.na-note` (the spec: "as today's transfer note (`apv-pay`,
   `.na-note`)"). Today's transfer note is `.na-note.warn` (amber), because it warns of an overpayment; this line only
   says what a yes does, so I used the plain note. If the transfer note's amber is meant, it is a one-class change.
3. **The hint under «إيه الغلط؟»** is not something askForm can draw today (askForm has title, one note, fields, the
   error line and buttons). Drawn as a `p.muted.small` between the textarea and the error line. **Not an existing
   part of askForm**: the builder adds a hint option (or the warehouse's own dialog).
4. The sent time «٤ ديسمبر، ٥:١٠ م» is invented (no request exists in the data).
5. The typed number is «١٠» in Arabic digits, as the page shows numbers in its own boxes; the box is `dir="ltr"`.

## Fit and reading

- **Toast (c12b-2):** «IN-0004» breaks across the two lines as «IN-» / «0004» at 360 (the toast wraps the long
  summary). Drawn as the page's toast draws it; it reads badly. Suggest the code number be kept unbroken (`<bdi>` /
  no-break) in toasts, or a shorter toast.
- **Toast redrawn:** «IN-0004» is now wrapped in a no-break `<bdi>` inside the page's toast (words unchanged), so it stays whole: the toast reads «اتبعت للإدارة للموافقة: تصحيح إذن استلام:» / «IN-0004، مورد المجات والزجاج (تجريبي)، ٢٧ نوفمبر». The builder should keep codes unbroken in real toasts too.
- **Form label (c12b-1):** «زمزمية مياه سادة · أبيض 750 مل: اتسجل ١٢، والصح كام؟» wraps, leaving «كام؟» alone on the
  second line. Readable; drawn as specified.
- **Form note:** «… لحد كده الإذن زي ما هو.» leaves «هو.» alone on its third line. Readable.
- Everything else fits; no sideways scroll; tap targets 44 px.

## Hand-over pictures

Made after the owner's yes to card 22, on the same local copy, signed in as the same roles (storekeeper for
c12b-1 and c12b-2, Management for c12b-3), same data and states as the approved pictures; nothing added.
Run-time changes only; blue ring as before; «IN-0004» kept whole in every picture.

Files (`img/handoff/`):

- `c12b-1-1366-ar.webp`, `c12b-2-1366-ar.webp`, `c12b-3-1366-ar.webp` (computer, Arabic, 1366 wide).
  **3-1 and 3-2 are one picture on the computer** (`c12b-3-1366-ar.webp`, 1366 × 1291): the heading, chips and all
  five team requests fit together, the new request last, ringed.
- `c12b-1-360-en.webp`, `c12b-2-360-en.webp`, `c12b-3-1-360-en.webp`, `c12b-3-2-360-en.webp` (phone, English, 360).

Choices the computer width forced (following the page as built):

1. **c12b-2:** the receipts list is a table at 1366, so the greyed «الغي الإذن ده», its reason line, the amber tag
   «التصحيح مستني الإدارة» and «اسحب الطلب» are stacked in the row's last cell, under the print and label buttons.
   (On the phone they sit in a full-width part at the bottom of the card, as approved.)
2. **c12b-1:** the page's own form dialog, centred, 460 px wide, over the dimmed receipts table.
3. **c12b-2 toast:** one line, bottom centre (the page's toast at computer width).
4. **c12b-3:** team request cards run the full content width (1090 px), as the page lays them out; the chips sit in
   one row with no scroll. The side menu's «الموافقات» count shows ٧ because the drawn request isn't in the data; the
   built page would show ٨.

English supplied (new parts from the words table in `c12b-ux.md`; the rest is the page's own English). Words I had
to derive, not taken word for word from a table:

- Dates and times in the page's English format: "27 November", "Sent 4 December, 5:10 pm".
- Typed number "10" and the change "12 → 10".
- Toast summary: "Sent to Management for approval: Correction of a receipt note: IN-0004, <supplier>, 27 November"
  (the request's label + its "about" line, joined as the page does).
- Role under the name: "Warehouse"; reply box: "A note for <name> (optional)"; "Withdraw"; "Cancel" (the page's own).
- Chips "All / Team requests / Returns / Warehouse" (from card 2's English).
- Test data stays as stored, in Arabic: the supplier, the Arabic part of the item name, the storekeeper's name and
  the typed reason.

Reads badly in English (for the builder; not changed):

- Arabic test data inside English lines (toast, request summary, form intro) gets mixed right-to-left order, e.g.
  the toast reads "IN-0004, مورد … (تجريبي), 27 November" with pieces out of place. Real English data won't have
  this; wrapping each data value in `<bdi>` would fix it either way.
- "Send to Management" wraps to two lines in the 360 dialog (button still 44 px plus, readable).
- The Arabic reason wraps under "What went wrong:" in the approvals card, leaving «بس ١٠» on its own line.
