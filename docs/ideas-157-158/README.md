# Pictures for ideas #157 and #158 (for the owner's yes / no; no code changed)

Drawn on the real pages: a real server with throwaway data, the real screen opened in a browser, the new design put
on top of it in the page, then photographed (`shots.js`). Nothing in `public/` or `src/` was changed.

## #158 «مين يطبع كل منتج» folded (dashboard → «المطابع والورش»)

Test data: 3 printers / workshops; Apparel, Fabric and Laser all set, Home 20 of 28, Business 18 of 23,
Accessories 4 of 5, the rest none yet: 121 products, 42 without a printer or workshop.

- `A0-today-phone-ar.png`: today's list on a 390 px phone, first screen only. Today the page is 24,309 px tall (about 29 screens).
- `A1-desktop-ar.png`: the new design on a computer (1366, Arabic), whole tab. «محتاجين مطبعة أو ورشة (٤٢)» first with 8 rows and «اعرض الباقي (٣٤)», then every group folded to one line with its count and a green tick or a «… من غير مطبعة أو ورشة» count; «إكسسوارات» shown opened. Page 2,767 px (today 10,844).
- `A2-phone-ar.png`: the same on a 390 px phone, whole page. 4,905 px, about 6 screens (today 24,309, about 29). (The phone's bottom bar is left out of the full-page picture.)
- `A3-desktop-en.png`: the same in English on a computer. Page 2,776 px (today 10,894).

The note under the search bar says that searching or picking a group shows the full list, as it does today.

## #157 «same price, more copies» (customer side)

Real prices from the shop: 400 business cards = EGP 400 (packs of 100 + 300: 150 + 320, capped at the 500 pack's price);
500 cards = EGP 400 (one pack of 500). Today nothing is said for 400 cards.

- `B1-cart-phone-ar.png`: the cart on a 390 px phone, 400 cards. Under the − / +: «بنفس السعر تاخد ٥٠٠ كارت بدل ٤٠٠.» and «خليها ٥٠٠ كارت», in the look of the existing tip.
- `B2-editor-phone-ar.png`: the editor's quantity box on a 390 px phone (the same design, 1 × 100 + 1 × 300 = 400), with the same tip under «الإجمالي ٤٠٠ نسخة».
- `B3-cart-desktop-en.png`: the cart on a computer in English: "For the same price you get 500 cards instead of 400. Make it 500 cards".

Re-make them: `flock -w 3600 <scratchpad>/browser.lock node docs/ideas-157-158/shots.js` (`ONLY=A` or `ONLY=B` for one set).
