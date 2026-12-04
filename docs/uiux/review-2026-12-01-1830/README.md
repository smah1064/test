# UX review, 1 Dec 2026 18:30 UTC (live `20730cf`, local copy)

New brief (#145): the biggest order every review. Built one order with a T-shirt of 10 colour/size lines (front and back,
75 pieces) and a 32-page booklet × 100 copies, a long customer name and address. Looked at: the customer's order page and
invoice (Pixel 7 Arabic, 1366 English), Production list and the T-shirt's job card (1366 and 360, Arabic; list in English),
the send panel (#143, fresh shop: no price lists or history yet), «مين يطبع كل منتج». No page errors, nothing sideways.
The cart pictures are not valid this time (the test cart entries lacked the product details the editor stores).

Already reported by QA, not repeated: the booklet's pages spelled out on the Production row, order page, invoice and emails
(#146); «قطعة واحدة» for a 100-copy booklet in Review (#147); two «موصى به» on a names list (#148).

Works well with the big order: the Production row's size chips (10 lines in two short rows), the job card's colour × size
table, one print line per side, the order page's per-colour size lists, the invoice's 10 priced lines.

Still open from the afternoon (waiting for the owner): codes backwards in Arabic texts (dispatch.js jobLines unchanged at
20730cf), and «شوف كل الطلبات» for a code opening an empty list.

New (approved by the owner 1 Dec ~21:00 Cairo; sent with the afternoon points 1 and 2 as https://github.com/smah1064/test/issues/150):
1. LOW–MEDIUM: on the job card the codes sit in a separate block («الكود: 1001-01-05 1001-01-04 …», 10 codes, 5 rows on a
   phone), not next to their colour and size; the colour × size table has no codes. Proposed: each size chip carries its code
   under it, and the block goes. Picture: `review-1dec-evening.webp`.

Not tested: the send panel's comparison with real price lists and on-time history (no unsent job in the test data with
history), the 13-page calendar, a full kids book, a 100-name list (QA covered it in #148).
