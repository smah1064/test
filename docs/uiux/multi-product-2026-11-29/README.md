# One design on more products (APPROVED by the owner, 29 Nov 2026: "yes for all")

Owner's request: "if a user makes a design and needs to apply it on different products, the best journey, UI, UX".
Overview page for the owner: `overview.html` (published as an artifact). Pictures: `pictures/`. Drawn over a copy of
the live branch (ccr-ca2b0d23-u6zfx5 at fc92d42) with `draw.js` (overlay `mock.js`, `mock.css`).

## Today
- Only way: cart → "⋯" → «نسخة أخرى» → editor → product drop-down (112 products) → Add to cart, once per product.
- Fault: `changeProduct()` in public/js/editor.js remaps the design from the previous product's print area with
  min(w, h) scaling, so a chain of switches shrinks it for good (16 switches: a dot; back to the kids' T-shirt: empty).
  Picture: `pictures/0-today-shrinks.webp`. Fix: always fit from the original placement, not the previous product.
- `changeProduct()` also uses the browser's `confirm()` when a side has no room (msg.noRoomConfirm).

## Approved journey
1. Editor: second button under Add to cart, «نفس التصميم على منتجات تانية».
2. Sheet: products with the design already fitted on each (the editor's own placement), "Suggested" + the shop's
   categories, tick several, total in the bottom bar. Products that fail the editor's checks (e.g. cake topper: cut in
   7 pieces) offer «ظبّطه في المحرر» instead of a tick; engraved ones say «حفر بلون واحد».
3. Check step: each product, colour, size (clothes), remove; notes: own copy each, arrive together, team checks.
4. Cart: one line «نفس التصميم على N منتجات» over them, toast with Undo; each a normal cart item.
5. Cart after adding one item: «حطّ تصميمك كمان على» with 4 suggestions; "+ ضيف" opens step 3 with it.
   Cart "⋯" «نسخة أخرى» → «على منتج تاني», opening the same sheet.

Rules: fit from the original, never stretch; licensed art unchanged with © lines and only on licensed products;
front only for one-sided products; start on a colour the design shows on; photo-quality and laser checks from the
editor; only products that can take it (no books, photo prints, fabric by the metre, booklets, paused/retired;
embroidery designs only on embroidery products); each its own cart item; nothing depends on the payment method.

Owner's decisions (29 Nov, "yes for all"): 1) steps 1–4 as drawn: yes. 2) step 5 cart suggestions: yes.
3) fix the shrinking now, on its own, first: yes. 4) "Suggested" = a short fixed list per kind of design that he
approves (birthday: mug, cushion, tote bag, poster, T-shirt, notebook, water bottle, keychain), later the products
customers order together. Lists for other kinds come to him first; until then every design uses the birthday eight.
Sent to the main chat as a [UX] issue with these pictures (his OK: "yes for all" to "once you decide, I'll send it").
