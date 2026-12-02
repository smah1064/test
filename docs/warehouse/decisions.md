# «المخزن» The warehouse: decisions and their reasons

Every decision about how the warehouse is built, numbered W-1, W-2… Each one says when, who decided, the question,
the options, the choice (with Management's words where he gave them), and the test that proves it. Management's
decisions are on issue #202 (`[DECISION] Warehouse`, read all its comments); questions asked along the way are
`[Q] Warehouse: …` issues; the plan is `README.md`; the code is explained in `how-it-works.md`.

A decision that changes gets a **new** entry that names the one it replaces ("Replaces W-n"); the old entry stays,
marked "Replaced by W-m". Nothing here is ever erased.

The "Test" lines are filled in as each stage is built (stage numbers are the plan's §6).

---

## Management's decisions (interview of 2 Dec 2026, main chat, issue #202)

### W-1. What the warehouse keeps
- **Date / who:** 2 Dec 2026, Management (#202, answer 1).
- **Choice:** blank products, printing supplies, packaging, ready-made products. A stock item has a `kind`:
  `blank` | `supply` | `packaging` | `ready`.
- **Test:** stage 1: `test/wh-items.test.js` «saving a stock item…» (kinds), «an old material reads as one line…» (a blank when a recipe uses it).

### W-2. Where
- **Date / who:** 2 Dec 2026, Management (#202, answer 2).
- **Choice:** one warehouse of ours for now (`main`), plus our own blanks and materials handed to printers &
  workshops, shown per place and still ours (1300). A second place with transfers may come later.
- **Test:** stage 1: `test/wh-stock.test.js` «places: our goods at a workshop are ours…», `test/wh-items.test.js` «places…»; stage 3 (hand-over and return).

### W-3. Who: a storekeeper role «المخزن»
- **Date / who:** 2 Dec 2026, Management (#202, answer 3).
- **Choice:** a new role `warehouse` («المخزن» / Warehouse, the person: أمين المخزن).
- **Test:** stage 1: `test/wh-routes.test.js` «the storekeeper signs in with the starting ticks…», `test/wh-items.test.js` «the storekeeper's ticks…».

### W-4. Goals
- **Date / who:** 2 Dec 2026, Management (#202, answer 4).
- **Choice:** count everything in (from purchase bills) and out (to orders); never run out; know what we have; stop
  loss and theft; track our blanks at workshops. Not everything is stocked (W-5).

### W-5. Supply mode per stock item, may differ per size × colour
- **Date / who:** 2 Dec 2026, Management (#202, answers 4 and 5).
- **Choice:** each stock item has a supply mode, **we stock it** / **bought per order** / **the workshop brings
  it** (`stock` | `perOrder` | `house`), set on the item, and it may differ per size × colour. Every product using
  the item follows it.
- **Test:** stage 1: `test/wh-items.test.js` «saving a stock item…» (each size × colour's own mode), `test/wh-routes.test.js` «the supply mode is Management's or whom it ticks…», `test/wh-stock.test.js` «an item done…» (the workshop brings it: nothing taken); stage 2 (per order → «to buy»).

### W-6. Blanks are counted per size × colour
- **Date / who:** 2 Dec 2026, Management (#202, answer 6).
- **Choice:** a blank linked to a product has one variant per colour × size, each with the product code
  (`src/sku.js`).
- **Test:** stage 1: `test/wh-stock.test.js` «stock per size × colour…», `test/wh-items.test.js` «a blank's sizes × colours…» and «a stock item as the screen shows it…».

### W-7. Receiving: the storekeeper counts, Finance's bill is matched
- **Date / who:** 2 Dec 2026, Management (#202, answer 7).
- **Choice:** a receipt note «إذن استلام» with what was counted; Finance's bill is matched to it line by line;
  differences are flagged to Finance and Management.
- **Test:** stage 2.

### W-8. Out for an order: the storekeeper issues it
- **Date / who:** 2 Dec 2026, Management (#202, answer 8).
- **Choice:** an issue note «إذن صرف»; every piece out has a name on it.
- **Test:** stage 2.

### W-9. Bought per order: a «to buy» list
- **Date / who:** 2 Dec 2026, Management (#202, answer 9).
- **Test:** stage 2.

### W-10. Our blanks at a workshop: counted back; Management decides each gap
- **Date / who:** 2 Dec 2026, Management (#202, answer 10).
- **Choice:** good / spoiled / missing on return; each gap goes to Management: the workshop pays (taken off what
  we owe it) or it is our waste. Always Management's decision (no tick changes this).
- **Test:** stage 3.

### W-11. Printing supplies and packaging: issued in bulk
- **Date / who:** 2 Dec 2026, Management (#202, answer 11).
- **Choice:** a roll, a box or a bundle handed to the printing room or the packing table is used.
- **Test:** stage 2.

### W-12. Ready-made products: internal only
- **Date / who:** 2 Dec 2026, Management (#202, answer 12).
- **Choice:** customers see nothing different; a ready piece fills a matching paid item.
- **Test:** stage 4.

### W-13. Reordering: a warning only
- **Date / who:** 2 Dec 2026, Management (#202, answer 13).
- **Choice:** ordering happens outside the system; the «to buy» list is to send or print.

### W-14. The storekeeper's permissions are ticked by Management
- **Date / who:** 2 Dec 2026, Management (#202, answer 14).
- **Choice:** Management ticks and unticks each permission. Starting ticks: quantities only (no prices); count
  differences need approval; waste needs approval; may receive before the bill is entered (full list: plan §3.6).
- **Test:** stage 1: `test/wh-routes.test.js` «Management's ticks…» (each tick on and off: prices, items, quantities), `test/wh-items.test.js` «the storekeeper's ticks…».

### W-15. Cover when the storekeeper is away
- **Date / who:** 2 Dec 2026, Management (#202, answer 15).
- **Choice:** the Operations people Management ticks may issue, signed in their own name.
- **Test:** stage 1: `test/wh-routes.test.js` «the Operations cover…»; stage 2 (issuing in their own name).

### W-16. Counting: a full count at month end + weekly spot checks picked by the system
- **Date / who:** 2 Dec 2026, Management (#202, answer 16).
- **Test:** stage 4.

### W-17. The first count is the opening
- **Date / who:** 2 Dec 2026, Management (#202, answer 17).
- **Choice:** a full count on the day stage 1 goes live; every size × colour starts from real numbers.
- **Test:** stage 1: `test/wh-stock.test.js` «the first count (W-17)…» and «the first count finds more…», `test/wh-routes.test.js` «the first count (W-17): a storekeeper's waits…».

### W-18. QR labels, scanned with a phone
- **Date / who:** 2 Dec 2026, Management (#202, answer 18).
- **Test:** stage 5.

### W-19. Finance's «الخامات والمخزون» moves into «المخزن»
- **Date / who:** 2 Dec 2026, Management (#202, answer 19).
- **Choice:** Finance keeps bills, prices and the stock value.
- **Test:** stage 1: `test/wh-routes.test.js` «Management adds a blank…» (Finance sees prices, the others quantities only) and «Finance's older materials screen keeps…»; the menu item with the stage 1 screens.

### W-20. Customer returns
- **Date / who:** 2 Dec 2026, Management (#202, answer 20).
- **Choice:** back to stock (plain or unused) or waste (printed).
- **Test:** stage 4.

### W-21. Zero stock never blocks
- **Date / who:** 2 Dec 2026, Management (#202, answer 21; also his decision of 29 Nov).
- **Choice:** a warning, and the item goes on the «to buy» list.
- **Test:** every stage.

## How it is built (the Warehouse chat's choices, stage by stage)

The plan's §4 is "a proposal; the Warehouse chat may refine it and says so in its `[MERGE]` issue". These are the
refinements and the rules the plan left to the build, each with its reason. None changes a decision of Management's.

### W-23. Where the ticks are kept, and the permissions' names
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 1).
- **Plan said:** `db.settings.rolePerms = { warehouse: [...] }`; the cover `staff[].extraPerms = ['stock.issue']`.
- **Choice:** `db.rolePerms.warehouse` (the shop's data has no `settings` collection; a top-level one is kept by the
  books' reset like the other lists) and permission names `wh.*`: `wh` (open «المخزن»), `wh.count`, `wh.waste` (every
  storekeeper), and one per tick (`wh.qty`, `wh.prices`, `wh.receive`, `wh.receiveEarly`, `wh.issue`, `wh.bulk`,
  `wh.workshop`, `wh.returns`, `wh.items`, `wh.mode`, `wh.labels`). The two "needs approval" ticks are **flags**
  (`wh.countNeedsOk`, `wh.wasteNeedsOk`), not permissions: no one else holds them, so Management's own counts never wait.
  The cover is `extraPerms: ['wh.issue']`, counted only on an Operations person.
- **Why:** one family of names for the warehouse, apart from the older `stock` permission (Finance's old screen), so
  the storekeeper never reaches the old count and waste routes, which never wait for approval.
- **Test:** `test/wh-items.test.js` «the storekeeper's ticks…».

### W-24. Finance and Operations in «المخزن»
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 1), from W-19 and the owner's decisions of 29 Nov.
- **Choice:** Finance: open it, quantities, prices and the stock value, stock items, the supply mode, labels, counts,
  waste. Operations: open it, quantities, counts, waste (never prices). Their counts and waste don't wait for approval,
  as in «الخامات والمخزون» (owner, 29 Nov). Receiving, issuing, workshops and returns are the storekeeper's (and
  Management's); an Operations person issues only when Management ticks them (W-15).
- **Why:** W-19 says Finance keeps the bills, prices and the stock value; both roles counted and reported waste in
  the old screen and keep doing it in its new place.
- **Test:** `test/wh-items.test.js` «the storekeeper's ticks…» (Finance, Operations), `test/wh-routes.test.js`
  «Management adds a blank…».

### W-25. A size × colour: its id, and the item's whole grid saved
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 1).
- **Choice:** a size × colour's id is `colorId|sizeId` (`-` for a product with no colours or no sizes), the same pair
  the orders already use. A linked item saves its product's whole grid (`variants`), with a mode or warning level only
  where Management set one. The screens always show the product's grid as it is now; a colour or size added to the
  product later joins the saved list when the item is saved or counted (until then an order for it takes the item's
  single line).
- **Why:** issuing must know every size × colour without the catalogue at hand; the product code comes from
  `src/sku.js`, never stored twice.
- **Test:** `test/wh-items.test.js` «a blank's sizes × colours…», «saving a stock item…».

### W-26. No migration: old records read as the single line in our warehouse
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 1); plan §4 "a one-time migration that changes nothing".
- **Choice:** nothing is rewritten. A record with no `variantId` / `placeId` is the single line (`''`) at `main`, so
  today's stock, its value and the books are exactly what they were. The first count (W-17) is what splits an item into
  its sizes × colours.
- **Test:** `test/wh-stock.test.js` «before the warehouse…» and «the books stay balanced and = the stock value…».

### W-27. A transfer keeps the cost and is never in the books
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 1; used by the first count now, by workshops in stage 3).
- **Choice:** moving pieces between sizes × colours or places splits each lot (same price, day and bill), oldest first,
  and never moves more than is there. It is a stock move `kind: 'transfer'` with a `value`, never a `cost`, and
  `src/ledger.js` skips it by name too. A cancelled bill or a count taken back voids the moved parts as well.
- **Why:** pieces at a workshop are still ours (1300, W-2); first in, first out must follow the pieces.
- **Test:** `test/wh-stock.test.js` «a transfer keeps…», «a cancelled bill takes its pieces…».

### W-28. The first count: how it is applied and who approves it
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 1), from W-14 and W-17.
- **Choice:** a full count (every size × colour of each item counted, 0 said where there is none), each item once,
  one note `CNT-…`. Owed pieces are put right first, then the item's stock moves onto the sizes × colours counted at
  its cost, then each is counted, then the rest of the single line is counted as 0: the books see one difference per
  item. A storekeeper whose «فرق الجرد محتاج موافقة» is ticked: the whole count waits for Management in Approvals (one
  card: each item's count and what the system had); Finance, Operations and Management: saved at once.
- **Why:** «every size × colour starts from real numbers, and their value is the opening in the books» (W-17); the
  starting tick says count differences need approval (W-14).
- **Test:** `test/wh-stock.test.js` «the first count…» (both), `test/wh-routes.test.js` «the first count (W-17)…».

### W-29. «الورشة بتوفّره»: nothing is taken from our stock, from stage 1
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 1), from W-5.
- **Choice:** an item done whose size × colour (or the whole stock item) is «الورشة بتوفّره» takes nothing from our
  stock. «بيتشترى مع الطلب» is still taken (owed) until stage 2 brings the «to buy» list.
- **Test:** `test/wh-stock.test.js` «an item done…».

### W-30. «قرب يخلص» looks at our shelf
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 1), from W-13 and plan §3.4.
- **Choice:** a line is low when it is «بنخزّنه», has a warning level, and what is available on our shelf (less what is
  reserved, from stage 2) is at or under it. Pieces at workshops don't count; lines bought per order or brought by the
  workshop are never low. Finance's older low-stock count looks at our shelf too.
- **Test:** `test/wh-items.test.js` «a stock item as the screen shows it…», `test/wh-stock.test.js` «places…».

### W-31. A storekeeper who can't see prices never changes them
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 1), from W-14 and W-19.
- **Choice:** without «يشوف الأسعار وقيمة المخزون», saving an item keeps its suppliers' prices as they are (a new item
  from them has none: Finance adds them), and the answers leave out every price and value.
- **Test:** `test/wh-routes.test.js` «the supply mode is Management's…» (prices kept), «Management adds a blank…».

## Open questions

### W-22. Packaging used in bulk: its own cost account, or under 5100?
- **Date / who:** asked 2 Dec 2026 by the Warehouse chat, issue #205 (waiting for Management).
- **Options:** (1, recommended) a new cost account 5150 «التغليف المستخدم» / "Packaging used"; (2) under 5100
  «الخامات المستخدمة»; (3) the existing expense item «تغليف» (6910).
- **Meanwhile:** the bulk issue's account is one setting, defaulting to the recommendation.
