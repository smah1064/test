# Brief: two small pictures left from #306's second sheet (5 Dec 2026)

**Source.** Management approved the second sheet of #306 with: "Yes for all except that the team work is only for 50 egp not 100 (ofcourse can be changed from admin panel)". Two things he will see were never drawn, so they are not built yet (`../2026-12-05-raised-gloss/handoff-2.md`, "Not in this file"). Asked whether to draw them now, he said: "Go ahead do them" (5 Dec, about 07:17 Cairo).

## Picture 1: where Management changes the team's fee in the admin panel

- The fee for "let our team place the gloss" («سيب فريقنا يحط اللمعة») is EGP 50, flat per item (F3), and Management can change it from the admin panel.
- The dashboard already has Accounts → «الأسعار والتكاليف», where prices and «+ كل وجه إضافي» are edited (`public/js/admin-accounts.js:471-485`, `:654`; `src/app.js:10765-10813`; `src/roles.js:288`). The proposal to check: the fee is edited there, following that screen's own pattern, with nothing new invented.
- To settle: one fee for all products, or one per product (only two products have gloss now); where exactly it sits; who may change it (Management only, as prices are today?); what a wrong value shows (empty, zero, negative); what the customer sees the moment it changes (the chip «+٥٠ ج.م.», carts already holding the old fee).

## Picture 2: what the checkout says about the delivery date for a team item

- F8, his yes: for a team item the delivery date counts from her approval of the proof, and her order page shows no date before it (already drawn, T3).
- Today the checkout's delivery choices show a date counted from now («الاستلام المتوقع: …»; `public/cart.html:1488-1491`, key `delivery.by`). For a cart with a team item that date would be untrue.
- To settle: the words on each delivery choice for such a cart, in Egyptian Arabic and English; a cart that mixes a team item with ordinary items; the order-confirmation email's delivery day. No number of days for gloss anywhere (his "B"); the delivery options' own times are the site's and stay.

## Rules

Keep today's look; existing parts only; Arabic and English at 360 and 1366 as each screen needs; before and after; «الإدارة», «العميل», «الموقع»; makers are «المطبعة / الورشة»; nothing reads as if we print in house; prepayment only. Pictures first: nothing is built until his yes; then the fee's field and the checkout's words go to the main chat as an addition to #306's second build file (neither is the editor's own file).
