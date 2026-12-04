# «المخزن» Warehouse: the full plan

Studied by the main chat; the decisions are Management's answers in the interview of 2 Dec 2026 (main chat), kept on the
issue #202 (`[DECISION] Warehouse`). Built by the «Warehouse» chat on the second account (its
brief: `docs/handoff/warehouse.md`).

**Where it stands** (kept up to date by the Warehouse chat; each stage in `stages.md`): every stage (1–6) is built,
server and screens, documented and tested on the Warehouse chat's branch. The pictures of the 9 screens
(`pictures/`, drawn 2 Dec 2026) were approved by Management on 3 Dec 2026 ("Yes to ur recommendations for now ( i might
change chanfe decisionn later)", #202); the built screens are in `screens/` and follow them (where they differ, W-72 says
why). The four screens not in the pictures were approved on 3 Dec 2026 (W-75), and Management answered the two open
questions the same day: packaging used in bulk on its own account 5150 (W-77, #205) and a bill's difference as a line
in the books' «مستني منك» (W-76). Handed over to the main chat on 3 Dec 2026, with Management's OK ("Yes"): `[MERGE]` issue #209.

**Changed by the owner's rule of 3 Dec 2026 (W-95, #202):** blanks «خامات سادة» and production supplies «مستلزمات إنتاج»
are two different things everywhere; packaging «تغليف» is its own kind; a ready-made piece is only a customer's return
Management kept (no stock jobs). So the stock items have three kinds, saved, never guessed; a recipe takes blanks only; production supplies
go to a printer or workshop by name (spent that day, on its work) and what it gives back comes into stock; there is no
printing room. Where the decisions below say otherwise, W-95 stands (`how-it-works.md` §11).

## 1. What exists today (build on it, do not start again)

Finance's «الخامات والمخزون» (`#tab-materials` in `public/js/admin-finance.js`, server `src/stock.js`, routes
`src/app.js` ~11384–11480, owner's decisions of 29 Nov):

- `db.materials`: `{ id, name, unit (UNITS), lowAt, suppliers: [{ partyId, price }], note, archived, gift }`.
- Stock in from purchase bills (`src/finance.js` bills, a line with `materialId` → `stock.addLot`, source `bill`),
  first in first out in lots (`db.stockLots`: `{ id, materialId, qty, left, unitCost, date, source, billId, partyId }`).
  A cancelled bill's lots leave (`voidBillLots`).
- Stock out: `db.stockMoves` `{ kind: 'use'|'waste'|'count'|'return', qty, cost, lots[], owed, owedUnit, itemId,
  orderNo, by }`. `stock.useForItem` is called when an item is marked done (`src/app.js` ~10016): its product's
  recipe (`db.recipes[productId]`, blanks only, per piece) is taken; a redo turns the first use into waste
  (`itemBack`).
- Nothing ever stops printing: with no stock the piece is still used (owed) at the highest listed price and put
  right when the next bill comes (`settleOwed`).
- Counts (`db.stockCounts`, `countStock`): a shortage is waste, a surplus comes in. Management may take back a
  count or a waste entry (`undoCount`, `undoWaste`). Low stock is a warning only (`lowStock`).
- The books (`src/ledger.js`): 1300 materials stock, 1320 work in progress, 5100 materials used, 5400 waste and
  stock differences, 5500 gifts. The month lock (`ledger.locked`) applies to stock routes. Opening stock per
  material is in «إعداد الدفاتر».
- Product codes (`src/sku.js`): product-colour-size, e.g. `1001-02-02`, fixed, kept on each order item.
- Printers & workshops jobs are tracked per item (`houseJob`, trips `away`/`back`, split jobs by parts × steps,
  `src/app.js` ~6430–6710); their charges are `db.jobCharges`.
- Roles (`src/roles.js`): fixed permission lists per role (`ROLE_PERMS`); `stock` is held by Finance and Operations.
  There is no per-role tick screen yet.

**Missing:** sizes × colours; a storekeeper and signed hand-overs; what arrived vs the bill; items bought per order
or brought by the workshop; our blanks held at workshops; packaging, printing supplies used in bulk; ready-made
pieces; customer returns; QR labels and scanning.

## 2. Management's decisions (2 Dec 2026)

1. **What is kept:** blank products, printing supplies, packaging, ready-made products. (W-95: blanks, production
   supplies and packaging; ready-made pieces only as returns Management kept.)
2. **Where:** our warehouse, plus our own blanks and materials handed to printers & workshops. Phase 2 (3 Dec 2026,
   W-82 … W-92, `places-plan.md`): several warehouses of ours, with transfers between them.
3. **Who:** a new storekeeper role «المخزن» (أمين المخزن).
4. **Goals:** count everything in (from purchase bills) and out (to orders); never run out; know what we have; stop
   loss and theft; track our blanks at workshops.
5. **Not everything is stocked.** Each stock item has a supply mode: **we stock it** / **buy per order** / **the
   workshop brings it**. Set **on each stock item**, and it may differ per size × colour; every product using
   the item follows it.
6. **Blanks are counted per size × colour.**
7. **Receiving:** the storekeeper counts what arrived (a receipt note); Finance's bill is matched to it;
   differences are flagged.
8. **Out for an order:** the storekeeper issues it; every piece out has a name on it.
9. **Bought per order:** a «to buy» list.
10. **Our blanks at a printer or workshop:** counted back on return; good / spoiled / missing; a gap is charged to
    the printer or workshop (taken off what we owe it) by default, and Management alone can make it our waste (W-93).
11. **Printing supplies and packaging:** issued in bulk (a roll, a box, a pack handed to the printing room or the
    packing table is used). (W-95: production supplies to a printer or workshop by name; packaging for our packing; no
    printing room.)
12. **Ready-made products: internal only.** Customers see nothing different; the warehouse uses a ready piece to
    fill an order when one fits.
13. **Reordering:** a warning only; ordering happens outside the system.
14. **The storekeeper's permissions: Management ticks and unticks each one.** Starting ticks: quantities only (no
    prices); count differences need approval; waste needs approval; may receive before the bill is entered.
15. **When the storekeeper is away:** the Operations people Management ticks may issue (signed in their name).
16. **Counting:** a full count at month end + a few spot checks each week chosen by the system.
17. **First count:** a full count on the day stage 1 goes live; every size × colour starts from real numbers, and
    their value is the opening in the books.
18. **QR labels** on shelves and boxes, scanned with a phone.
19. **Finance's «الخامات والمخزون» moves into «المخزن».** Finance keeps bills, prices and the stock value.
20. **Customer returns:** back to stock (plain or unused) or waste (printed).
21. **Zero stock never blocks:** a warning, and the item goes on the «to buy» list.

**Answered later:** packaging used in bulk goes to its own cost account 5150 «التغليف المستخدم» (Management, 3 Dec
2026, #205; decisions W-22, W-77).

## 3. How it works

### 3.1 Stock items and variants
- A stock item («صنف») has a `kind`: `blank` | `supply` | `packaging` | `ready`.
- A blank may be linked to a product (`productId`); its variants are that product's colours × sizes, each with
  the product code (`sku.codeOf`). Items without sizes have one variant. A ready-made item is linked to a product,
  a ready design and a variant.
- Each variant has a supply `mode`: `stock` | `perOrder` | `house`, defaulting to the item's.
- `perOrder` items are never on the shelf: a paid order needing one adds a «to buy» line; when received it goes
  straight to that order. `house`: no stock move; the production card shows «الورشة توفّر الخامة».

### 3.2 Places
`main` (our warehouse) and one place per printer / workshop holding our goods. Stock at a workshop stays ours
(1300) and is shown per place.

### 3.3 The notes (every move: a number, a name, a time, a reason)
1. **Receipt «إذن استلام»:** supplier, lines (item, variant, qty counted), optional photo. Matched to Finance's
   bill (line by line); a bill line with no note, or a different quantity, is flagged to Finance and Management.
   Before the bill: the lot comes in at the listed price and is put right to the bill's price when matched.
2. **Issue to production «إذن صرف»:** from the production card or the warehouse list; the variant and quantity
   come from the order item. It replaces today's automatic use when the item is done. An item done with nothing
   issued is still taken (printing never stops) and shows as «اتصرف بدون إذن» until the storekeeper confirms.
3. **Bulk issue «صرف للتشغيل»:** printing supplies and packaging to the printing room or the packing table = used.
   (W-95: «صرف مستلزمات إنتاج» to a printer or workshop named, «صرف تغليف» for us, «رجوع مستلزمات» back into stock.)
   An order's cost uses the product's recipe as an estimate; the month-end count corrects the total.
4. **Hand-over to a printer or workshop «تسليم للمطبعة/الورشة»** (made with the job's send panel, printable and sent
   on WhatsApp) and **its return «استلام من المطبعة/الورشة»:** good / spoiled / missing. A gap is charged to the
   printer or workshop (its account) by default; Management alone can make it our waste (W-93).
5. **Customer return «مرتجع»:** to stock (plain or unused) or to waste / kept as a sample (printed).
6. **Waste «هالك»:** a reason and a photo; waits for approval when the tick says so.
7. **Counts «جرد»:** blind (the expected number is never shown); full at month end before the month lock, and
   about 5 spot items a week chosen by the system (more weight to items that move a lot or had differences).
   Differences wait for approval when the tick says so.

### 3.4 Reserved, available, «to buy»
- A paid, not cancelled order item reserves its blank until issued: **available = on the shelf − reserved**
  (worked out from the orders, not stored, so it cannot drift).
- The low-stock warning, production's «مستني الخامة» and the «to buy» list use the available number.
- «قائمة الشراء»: every per-order need and every stocked variant at or under its warning level, with the
  quantity, the orders, the usual supplier; share to WhatsApp or print.

### 3.5 Ready-made pieces
When a paid item matches a ready piece (product, ready design, variant), the production card offers «فيه قطعة
جاهزة على الرف»; using it issues the piece and the item skips making.

### 3.6 Storekeeper role and the ticks
A new role `warehouse` («المخزن» / Warehouse). For the first time a role's permissions are ticked and unticked by
Management in «الفريق والصلاحيات» (stored as data; the code's list is only the starting ticks). Starting ticks:

| Permission | Start |
|---|---|
| See quantities | ✔ |
| See prices and stock value | ✘ |
| Receive goods | ✔ |
| Receive before the bill is entered | ✔ |
| Issue to production | ✔ |
| Bulk issue | ✔ |
| Hand-over to and return from workshops | ✔ |
| Customer returns | ✔ |
| Add and edit stock items | ✘ |
| Set the supply mode | ✘ |
| Print QR labels | ✔ |
| Count differences need approval | ✔ |
| Waste needs approval | ✔ |

A workshop's gap is always Management's decision. Operations people Management ticks may issue. Finance keeps
bills, prices and the stock value. The protected Management accounts (`src/owners.js`) are untouched.

### 3.7 QR labels and scanning
Labels (A4 sticker sheet or a label printer): item, variant, code, QR. The receipt, issue, return and count screens
open the phone camera (`BarcodeDetector` where the browser has it, else a small reader: jsQR, kept in the site's own
files, W-80); a scan picks the item and variant. Search by name or code works everywhere.

### 3.8 The books (the rules stay those of `docs/accounting/`)
- Receipt before the bill: Dr 1300 / Cr a new liability «بضاعة وصلت ولم تصل فاتورتها» (goods received, bill not yet
  entered; propose a code, e.g. 2120); cleared when the bill is matched.
- Issue for an item: through 1320 to 5100, as today (#184, D-57).
- Bulk issue: 5100 (or the packaging account, if approved).
- At a workshop: still 1300. A workshop charged for a gap: Dr its account (2150, party) / Cr 1300; our waste 5400.
- Customer return to stock: Dr 1300 / Cr 5100 at the piece's own cost.
- The month lock applies to every note. Every new entry kind is added to the books' checks (`stock account = stock
  value`) and to the start-again reset (`src/acct-reset.js`).

## 4. Data (a proposal; the Warehouse chat may refine it and says so in its `[MERGE]` issue)
- `db.materials[]` gains `kind`, `productId`, `designId`, `mode`, `variants: [{ id, colorId, sizeId, mode, lowAt }]`.
  Old materials read as one variant with `mode: 'stock'`.
- `stockLots`, `stockMoves`, `stockCounts` gain `variantId` (absent = the single variant) and `placeId` (absent =
  `main`).
- New `db.stockNotes[]`: `{ id, no, type, lines: [{ materialId, variantId, qty, good, spoiled, missing }], partyId,
  billId, orderNo, itemId, houseId, by, at, date, status: 'done'|'waiting', photo, decision }`; numbered per type.
- Role ticks: `db.settings.rolePerms = { warehouse: [...] }`, read by `roles.js` in place of `ROLE_PERMS.warehouse`;
  the Operations cover: `staff[].extraPerms = ['stock.issue']`.
- A one-time migration that changes nothing for existing stock (test: the books before = the books after).

## 5. Screens (stage 0: draw them first)
1. «المخزن» home: today's to-dos (to receive, to issue, workshops due back, spot checks), low and «to buy», at
   workshops.
2. Items list and one item: the size × colour grid (on the shelf / reserved / available / at workshops), its moves,
   its supply mode.
3. Receipt note; the bill match as Finance sees it.
4. Issue to production (from the production card) and bulk issue.
5. Workshop hand-over slip and the return screen.
6. Count (blind) and the Approvals card for a difference.
7. «To buy» list.
8. The storekeeper's ticks in «الفريق والصلاحيات».
9. The QR label sheet and the scan view on a phone.

Arabic and English, desktop 1366 and phone 360 px, in the style of `docs/accounting/pictures/` (HTML mock-ups in
`docs/warehouse/mockup/`, screenshots in `docs/warehouse/pictures/`). No paid credits are needed.

## 6. Stages
0. **Pictures** of §5, shown to Management in the Warehouse chat; code only after his yes.
1. **Items, variants, places, role:** move «الخامات والمخزون» into «المخزن» (a menu item of its own); variants linked
   to product codes; the supply mode; workshop places; the `warehouse` role with editable ticks and the
   Operations cover; quantities-only views; the first full count as the opening.
2. **In and out:** receipt notes and bill matching (goods before the bill); reservations; issue to production
   (replacing the automatic use, with «اتصرف بدون إذن»); bulk issue; the «to buy» list; «مستني الخامة» on cards.
3. **Workshops:** hand-over slips from the send panel; returns; the gap decision in Approvals.
4. **Control:** blind counts (month end and weekly spot); waste with a photo; customer returns; ready-made pieces;
   approvals for differences.
5. **QR:** labels and scanning on every screen.
6. **Reports:** stock value (Finance, Management), moves per item, at workshops, losses per workshop, slow-moving
   items, the month-end count sheet.

All stages are built on the Warehouse chat's branch and handed over **once, at the end** (Management, 2 Dec 2026),
fully documented (`decisions.md`, `how-it-works.md`, `glossary.md`, `stages.md`, `screens/`, as `docs/accounting/`)
and fully tested (`test/wh-*.test.js`, `test/e2e/wh-*.e2e.js`, the full `npm test` and `npm run test:e2e`). Questions
along the way go to the main chat as `[Q] Warehouse: …` issues; the main chat asks Management and answers there
(details: `docs/handoff/warehouse.md`). The main chat then merges, runs the full gate, releases, and comments
`Live at <commit>`.
