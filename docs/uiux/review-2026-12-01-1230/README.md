# UX review, 1 Dec 2026 12:30 UTC (live `9c53edb`, local copy)

Checked: Today fold (Catalogue Arabic and English, Management English, 360 px), Statistics «زي …» notes (Operations phone,
Management computer English), product codes #136 (products list computer and phone, a product's codes card, the printers'
board, the top search and its «شوف كل الطلبات» link), the customer's product page with a saved design (Pixel 7, Arabic),
the unpaid-order reminder email text (#61). No page errors, nothing sideways.

Confirmed: #134 (all four points), #135.

Top fixes (1 and 2 approved by the owner 1 Dec ~21:00 Cairo, sent as https://github.com/smah1064/test/issues/150; 3 not sent):
1. HIGH: a product code written into Arabic text shows backwards (1001-02-02 → 02-02-1001): the printer's WhatsApp
   message (`dispatch.js` jobLines, «*الكود:* …», also the plain-text copy), the accountant's Arabic file
   (`accounting.js` reportCsv «name [code]»), the search's «شوف كل الطلبات لـ«…»» link. Cause: digits after Arabic letters
   become Arabic numbers; the hyphen between them then reads right-to-left. Fix: wrap each code in U+2066…U+2069 (or put
   U+200E before it) wherever it goes into text; the file could give the code its own column. The chips (`dir="ltr"`) are fine.
2. MEDIUM: the top search lists orders for a code, but «شوف كل الطلبات» opens «كل الطلبات» with «مفيش طلبات مطابقة»: the
   orders list's own search doesn't match codes.
3. LOW: the top search's order rows don't show which item or code matched.

Picture: `review-1dec-afternoon.webp`.
