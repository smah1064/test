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
- **Replaced by W-82** (3 Dec 2026: the warehouse can be more than one place).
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
- **Changed 3 Dec 2026 (W-93, «no printing in house», N-3, picture `ni-w4a`):** the printer or workshop pays **by
  default**, booked as the return is saved, with no decision to wait for; Management alone can make it ours (whole or
  piece by piece). A gap saved before then still waits for him.
- **Test:** stage 3: `test/wh-house.test.js`, `test/wh-workshops.test.js` (how: W-42 to W-47).

### W-11. Printing supplies and packaging: issued in bulk
- **Date / who:** 2 Dec 2026, Management (#202, answer 11).
- **Choice:** a roll, a box or a bundle handed to the printing room or the packing table is used.
- **Test:** stage 2.

### W-12. Ready-made products: internal only
- **Changed 3 Dec 2026 (W-94): ready-made pieces only as returned items** («منتج جاهز (مرتجع)»); none made ahead.
- **Date / who:** 2 Dec 2026, Management (#202, answer 12).
- **Choice:** customers see nothing different; a ready piece fills a matching paid item.
- **Test:** stage 4: `test/wh-control.test.js` «a ready-made piece…», `test/wh-control-routes.test.js` (how: W-52).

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
- **Test:** stage 4: `test/wh-control.test.js` «counts…», «a blind count…»; `test/wh-control-routes.test.js` (how: W-48,
  W-49).

### W-17. The first count is the opening
- **Date / who:** 2 Dec 2026, Management (#202, answer 17).
- **Choice:** a full count on the day stage 1 goes live; every size × colour starts from real numbers.
- **Test:** stage 1: `test/wh-stock.test.js` «the first count (W-17)…» and «the first count finds more…», `test/wh-routes.test.js` «the first count (W-17): a storekeeper's waits…». Its differences in the books: W-79.

### W-18. QR labels, scanned with a phone
- **Date / who:** 2 Dec 2026, Management (#202, answer 18).
- **Test:** stage 5: `test/wh-reports.test.js` «QR labels…», `test/wh-reports-routes.test.js` (how: W-54, W-55); the
  label sheet and the camera with the screens. The camera on every phone, iPhones too: W-80.

### W-19. Finance's «الخامات والمخزون» moves into «المخزن»
- **Date / who:** 2 Dec 2026, Management (#202, answer 19).
- **Choice:** Finance keeps bills, prices and the stock value.
- **Test:** stage 1: `test/wh-routes.test.js` «Management adds a blank…» (Finance sees prices, the others quantities only) and «Finance's older materials screen keeps…»; the menu item with the stage 1 screens.

### W-20. Customer returns
- **Date / who:** 2 Dec 2026, Management (#202, answer 20).
- **Choice:** back to stock (plain or unused) or waste (printed).
- **Test:** stage 4: `test/wh-control.test.js` «a customer return…», `test/wh-control-routes.test.js` (how: W-51).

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

### W-32. Goods before their bill: account 2120, at the supplier's listed price
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 2), from W-7 and plan §3.8 ("propose a code, e.g. 2120").
- **Choice:** a new liability **2120 «بضاعة وصلت ولم تصل فاتورتها» / "Goods received, bill not entered"**, per
  supplier, between 2100 and 2150, kept by the system (in the books' automatic opening, never typed). Pieces counted
  in with no bill come in at the **receipt price**: the supplier's listed price for the item, else the zero-stock price
  (the highest listed, else the last paid): Dr 1300 / Cr 2120 on the note's day. Matched to a bill: Dr 2120 / Cr 1300,
  the same amount; the bill itself posts as always (Dr 1300 / Cr 2100 at its price).
- **Why:** the plan's own proposal; the listed price is the best guess before the bill and the one the zero-stock rule
  already uses; 2120 shows Finance, per supplier, what arrived and wasn't billed yet.
- **Test:** `test/wh-receive.test.js` «more counted than billed…», «goods before their bill…»; `test/wh-out.test.js`
  «goods before their bill…».

### W-33. The warehouse runs an item from its first count; a bill's pieces then wait on the way
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 2), from W-7 and W-17.
- **Choice:** for an item whose first count is done, a bill's pieces go to a place of their own for that supplier,
  **«في الطريق»** (`w-<partyId>`): ours (1300), not on our shelf, never used for an order, and the bill is on the
  storekeeper's «to receive» list until he counts them in with a receipt note. An item not counted yet: the bill puts
  it on our shelf as before. Receipt notes are only for items already counted (400 `whNotOpened`).
- **Why:** "the storekeeper counts what arrived; Finance's bill is matched to it" (W-7): the shelf must show only what
  was counted in, and every item starts from real numbers first (W-17). Until an item is counted nothing about it
  changes, so the shop keeps working the day this goes live.
- **Test:** `test/wh-receive.test.js` «a bill for an item the warehouse runs waits on the way…».

### W-34. A receipt note against a bill: what is counted moves to the shelf; fewer or more is shown, never blocked
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 2), from W-7 and W-21.
- **Choice:** counted against a bill, each line takes that bill's pieces on the way (a transfer to the size × colour
  counted, at the bill's price, no entry). Fewer than billed: the rest stays on the way and the bill stays on the list
  («ناقص عن الفاتورة»); a later note can take it, or Finance enters a supplier return, which then takes from what is on
  the way. More than billed: the extra comes in with no bill (W-32), «زيادة عن الفاتورة». Every line names its size ×
  colour; a note is numbered IN-…, in the storekeeper's name.
- **Why:** "differences are flagged" (W-7): shown on both lists for Finance and Management, not refused, so goods are
  never kept off the shelf by paperwork.
- **Test:** `test/wh-receive.test.js` «received against the bill…», «a supplier return…»; `test/wh-out.test.js` «a bill
  received against…».

### W-35. Matching a bill to a note: by Finance on the bill, or by the storekeeper from the note
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 2), from W-7 and plan §3.3.1 ("put right to the bill's price
  when matched").
- **Choice:** Finance names the receipt note when entering the bill (`receiptId`), or the storekeeper matches a waiting
  note to a bill already entered. For each item on the bill, its pieces on the way cover the note's pieces with no bill,
  oldest first; a lot covered only in part is cut in two. Each piece covered is put right to the bill's price, with the
  pieces already used or moved on from it (as owed pieces are put right, owner's decision of 29 Nov), and 2120 is
  cleared on the later of the bill's day and the note's (today when that month is locked).
- **Why:** after the match, the books and the stock are exactly what they would be had the bill come first; the person
  who sees the mismatch first can fix it.
- **Test:** `test/wh-receive.test.js` «goods before their bill…», «a bill covering only part of a note…»;
  `test/wh-out.test.js` «goods before their bill…».

### W-36. A bill cancelled: what was counted in stays on the shelf, with no bill
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 2).
- **Choice:** before a bill's lots leave (Finance's «لغي الفاتورة»), the pieces matched to it go back to having no bill
  (their receipt price, in 2120 again), and the pieces counted in against it become pieces with no bill of their own
  (the note's receipt price). Only what was still on the way leaves with the bill. Re-entered and matched, all comes
  right again.
- **Why:** a bill is cancelled to fix a mistake on paper; the goods the storekeeper counted are still on the shelf.
- **Test:** `test/wh-receive.test.js` «a bill cancelled after it was matched…», «a bill cancelled after it was counted
  in against it…».

### W-37. Reserved and available, worked out each time
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 2), from plan §3.4.
- **Choice:** every paid, not cancelled order's item that is waiting or printing and has taken nothing reserves what
  its product's recipe takes, per size × colour (exactly what it would take when done: one rule, `planForItem`, and the
  pieces worked out once, moved out of the item-done step unchanged). A line the workshop brings reserves nothing.
  Available = on our shelf − reserved. Never stored.
- **Why:** the plan: "worked out from the orders, not stored, so it cannot drift".
- **Test:** `test/wh-issue.test.js` «reserved per size × colour…»; `test/wh-out.test.js` «a paid order reserves…».

### W-38. «مستني الخامة»: the shelf to the oldest orders first, on the warehouse's list and the production card
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 2), from W-21 and plan §3.4.
- **Choice:** the shelf of each size × colour is given to the paid items oldest order first; an item whose share isn't
  there waits, with how many pieces it is short. The production list's items carry it (`waitingStock`); the item can
  still be issued or made (owed).
- **Why:** first come, first served is what the customers were promised; never a block (W-21).
- **Test:** `test/wh-issue.test.js` «reserved per size × colour…»; `test/wh-out.test.js` «bulk issue; «مستني الخامة»…».

### W-39. Issue notes, and «اتصرف بدون إذن»
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 2), from W-8 and plan §3.3.2.
- **Choice:** an issue (OUT-…) takes the same moves the item would take when done, now, in the issuer's name; when the
  item is done nothing more is taken. Only a paid, not cancelled order's item. Set back by mistake (no reason) it stays
  issued (its pieces are with production); remade (a reason) the first pieces become waste and the item takes again
  when done. An item done with nothing issued still takes its materials (printing never stops) and is listed as
  «اتصرف بدون إذن», for items the warehouse runs and since it started running them, until the storekeeper confirms it
  with an OUT note after the fact.
- **Why:** "every piece out has a name on it" (W-8), without ever stopping production.
- **Test:** `test/wh-issue.test.js` «issued…», ««اتصرف بدون إذن»…»; `test/wh-out.test.js` «a paid order reserves…»,
  «bulk issue…».

### W-40. Bulk issue
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 2), from W-11.
- **Choice:** BLK-…: lines of any stock item (a size × colour for an item kept that way), to the printing room or the
  packing table; used at once at first-in-first-out cost (owed when there is none): Dr 5100 / Cr 1300; packaging Dr
  5150 (W-22). An order's cost keeps using its recipe (blanks); the month-end count puts the supplies' total right.
- **Test:** `test/wh-issue.test.js` «bulk issue…»; `test/wh-out.test.js` «bulk issue…».

### W-41. The «to buy» list
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 2), from W-9, W-13 and plan §3.4.
- **Choice:** a line is on it when it is bought per order and paid orders need more than the shelf has (`perOrder`), or
  stocked and short for paid orders (`short`), or stocked and at or under its warning level (`low`); with how many paid
  orders need beyond the shelf, which orders, and the usual supplier (the newest bill's, else the cheapest listed),
  grouped by supplier. No quantity to order is suggested: ordering happens outside the system (W-13).
- **Test:** `test/wh-issue.test.js` «reserved per size × colour…», «bulk issue…»; `test/wh-out.test.js` «bulk issue…».

### W-42. A hand-over is an issue to a workshop: who makes it
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 3), from W-10, W-15 and plan §3.3.4 («made with the job's send
  panel»).
- **Choice:** a hand-over slip (WS-…) is made for one paid order's item (and the job of its work plan) by the
  storekeeper with the tick «يسلّم للورش ويستلم منها», by Management, or by the Operations person covering the
  storekeeper: the cover's one tick («may issue», W-15) brings hand-overs and returns with it (`src/roles.js`
  `COVER_WITH`).
- **Why:** the job's send panel is Operations' screen, and the picture Management saw shows Operations (Karim) handing
  over (WS-0019); a hand-over is an issue whose pieces go to a workshop instead of the printing room.
- **Test:** `test/wh-workshops.test.js` «a hand-over from the job's panel…» (403 without the cover, 201 with it).

### W-43. Only what our shelf holds is handed over
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 3).
- **Choice:** a line asking for more than our shelf holds is refused (`whNotOnShelf`, with how many the shelf shows):
  receive what arrived first (a receipt note) or count it. Production never waits for it: a job is sent to a workshop
  without a slip as before, and its item takes its blanks when it is done (shown «اتصرف بدون إذن»), W-21.
- **Why:** the workshop signs for the pieces on the slip; pieces the system doesn't have can't be moved to the
  workshop's place (a transfer moves real lots at their cost), and a slip for pieces we never had would make a gap out
  of nothing.
- **Test:** `test/wh-house.test.js` «hand-over: checked…»; `test/wh-workshops.test.js` (400 `whNotOnShelf`).

### W-44. An item with a hand-over takes only the rest
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 3), from W-8 and W-37.
- **Choice:** what is still at a workshop for an item, and the good pieces a workshop gave back for it, count as given
  to it. It reserves, is issued and takes when it is done only what is left of what it takes; fully handed over, it
  isn't issued again (`whHandedOver`). Remade (its first pieces spoiled), the made pieces become waste and it takes
  again. A work plan's job: the slip suggests its part's pieces, never more than the item still takes; the pieces of a
  later step are the order's pieces already made, not our blanks, and stay with Operations' job tracking.
- **Why:** one piece is never counted twice: the shelf, the reservation and the item's cost each see it once.
- **Test:** `test/wh-house.test.js` «an item with a hand-over reserves…», «back from the workshop…» (remade);
  `test/wh-workshops.test.js` (not issued again; done, nothing more taken).

### W-45. Back from a workshop: good, spoiled, missing, and unused
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 3), from W-10.
- **Choice:** a return (WR-…) against a hand-over, in one go or several, never more than is still out. Each line:
  **good** (the order's pieces, made: used for its item there and then, from the workshop's place, through 1320 until
  the order ships), **spoiled** and **missing** (the gap: left at the workshop's place for Management), and **unused**
  (spares handed over and not needed: back on our shelf). The hand-over is closed when nothing of it is out. A
  hand-over made by mistake is cancelled while nothing came back (its pieces back on the shelf).
- **Why:** the picture shows good / spoiled / missing; «unused» is added because a workshop is often given a spare or
  two, and a spare that comes back untouched is neither the order's piece nor a loss. The screen shows it after
  Management's reply on the pictures.
- **Test:** `test/wh-house.test.js` «back from the workshop…», «a hand-over made by mistake…»;
  `test/wh-workshops.test.js`.

### W-46. The gap: Management's alone; the workshop pays (2150) or our waste (5400)
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 3), from W-10 and plan §3.8.
- **Choice:** the gap waits for Management alone (the `approvals` permission; no tick changes it). His card in
  «الموافقات» (`GET /api/admin/warehouse/gaps`) decides the whole gap at once or each line's pieces shared between the
  two: **the workshop pays**: Dr 2150 with its party / Cr 1300 at the pieces' cost (first in, first out at its place),
  and a line «خامات على الورشة» on its statement, off what we owe it; **our waste**: Dr 5400 / Cr 1300. The decision is
  made on the card itself, not as a held request approved as it was asked: the choice is his.
- **Why:** W-10; and the books' rule of plan §3.8.
- **Changed 3 Dec 2026 (W-93, picture `ni-w4a`):** a gap saved since is booked to the printer or workshop at once
  (`decision.byDefault`), the same moves as his «تتحمّل»; his card shows it as «اتسجل: المطبعة/الورشة تدفع», not
  waiting and not in the badge, while its month is open, with «خليها علينا» and «كل قطعة لوحدها» (POST
  `/gaps/:id/change`). A change flips the moves between `charge` and `waste`, each keeping its cost and its day. The
  older card stays for gaps saved before.
- **Test:** `test/wh-house.test.js` «a gap saved before … waits for Management…» (`test/helpers/wh-gap-before.js`)
  and «no printing in house (picture ni-w4a)…»; `test/wh-workshops.test.js` (403 for the storekeeper and Operations;
  the statement, 2150 and 5400 after each change; photos closed once he changed it).

### W-47. Photos on a note
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 3), from the picture of the return («صور البايظ») and plan
  §3.3.6 (waste with a photo, stage 4).
- **Choice:** a return from a workshop (and, in stage 4, a waste note) takes up to six photos, kept as JPEG (at most
  1600 px) in `data/whphotos/<note>/`; shown on Management's gap card.
- **Test:** `test/wh-workshops.test.js` (201 on the return, 400 on a slip, the photo served).

### W-48. Counts: blind; the month's, the week's, or chosen lines
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 4), from W-16 and plan §3.3.7.
- **Choice:** a count (CNT-…) is one of three: **the month's full count** (every line of every stock item the
  warehouse runs: first counted, not archived; a «الورشة بتوفّره» line only while it holds pieces), on the home's
  to-dos from 3 days before the month's end until it is done; **the week's spot check**: 5 lines picked at random,
  weighted 1 + the line's moves in the 30 days before the week began (at most 20) + 5 × its count differences in the
  90 days before it (at most 3), seeded by the week, so the list is the same all week (Monday to Sunday, ISO weeks);
  **lines the person chooses**. The month's and the week's count not finished yet (to count, or waiting for
  Management) is given back rather than started twice; a line is in one count at a time (W-61).
  **Blind:** the person counting never sees the system's number on the count, not before saving a line and not after
  (so a line counted again is still blind): only what they counted and whether it matched. Management sees the
  system's number, the difference and its value, to decide. The system's number is read when the line is saved.
- **Why:** plan §3.3.7 ("the expected number is never shown"). The item's own screen still shows the shelf to whoever
  has «يشوف الكميات» (W-14): Management unticks it for a storekeeper who should count fully blind.
- **Test:** `test/wh-control.test.js` «weeks…», «counts…», «a blind count…»; `test/wh-control-routes.test.js` (blind
  for the storekeeper once saved).

### W-49. A count's difference: put in at once, or waiting for Management: approve, count again, reject
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 4), from W-14 and plan §3.3.7.
- **Choice:** a line that matches is done. A difference is put in at once, as Finance's counts always were: a shortage
  at its first in, first out cost, Dr 5400 / Cr 1300; a surplus a lot at the zero-stock price, Dr 1300 / Cr 5400. When
  the person's «فرق الجرد محتاج موافقة» is ticked (a storekeeper's starting tick; Management, Finance and Operations
  have no such flag), the line waits, with its value, on Management's card: per line or all at once, **approve** (the
  difference put in now, against the shelf as it is then, so pieces in and out meanwhile stay), **count again** (the
  line is open again, its try kept), or **reject** (nothing moves). The count is done when no line is open or waiting.
- **Why:** «count again» is a choice no held request can make (an approval replays the request as asked), so the
  decision is made on the card itself, as the gap's (W-46).
- **Test:** `test/wh-control.test.js` «a blind count…»; `test/wh-control-routes.test.js` (403 for the storekeeper;
  Management's own count at once; 1300 = the stock's value).

### W-50. Waste: a reason, lines and photos; at once or once approved
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 4), from W-14 and plan §3.3.6.
- **Choice:** a waste note (WST-…) has lines from our shelf, a reason (required) and up to six photos (W-47). Taken at
  once at first in, first out cost (Dr 5400 / Cr 1300); when the person's «الهالك محتاج موافقة» is ticked it waits
  with its value and the pieces stay on the shelf until Management approves (taken then) or rejects (nothing moves,
  with his reason if he gives one).
- **Test:** `test/wh-control.test.js` «waste…»; `test/wh-control-routes.test.js` (the photo; 403 for the storekeeper).

### W-51. A customer return: what the item used, back at its own cost
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 4), from W-20 and plan §3.3.5.
- **Choice:** a return (RT-…) is against an order's item, once the order shipped or was cancelled (its cost is then out
  of 1320), and only for what the item used (its use moves, less what already came back). Each line goes **back to
  stock** (plain or unused: a lot on our shelf at the piece's own average cost, `source: 'custReturn'`, Dr 1300 / Cr
  the account its use went to: 5100, 5500 for a gift extra, or its bulk account), **waste** or **kept as a sample**
  (printed: recorded only, its cost stays used).
- **Why:** a returned blank is worth what it cost; a printed piece was already a cost of the sale.
- **Test:** `test/wh-control.test.js` «a customer return…»; `test/wh-control-routes.test.js` (refused before the order
  ships or is cancelled; nothing left the second time).

### W-52. A ready-made piece fills a matching paid item
- **Stays (W-94, 3 Dec 2026):** fed only by returned pieces Management kept as «منتج جاهز (مرتجع)».
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 4), from W-12 and plan §3.5.
- **Choice:** a ready stock item (`kind: 'ready'`) names its product and its design (`designId`: the library design it
  is printed with). A paid item to be made whose design is that library design added unchanged (`readyFrom`, the
  shop's own rule for a ready design), of the same product, with every size × colour it takes on our shelf, is listed
  (`GET /api/admin/warehouse/ready`); issuing the piece (an OUT note marked `ready`, by whoever may issue) takes it from
  the shelf as the item's materials (through 1320 until the order ships), and the item takes nothing more when done.
  Customers see nothing different.
- **Test:** `test/wh-control.test.js` «a ready-made piece…»; `test/wh-control-routes.test.js` (none for a design of the
  customer's own).

### W-53. The warehouse's approvals in one list
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 4), from plan §5 (screen 6).
- **Choice:** `GET /api/admin/warehouse/approvals` (Management) lists what waits for him: workshops' gaps, count
  differences, waste; each is decided on its own card (W-46, W-49, W-50). The home's to-dos count what waits
  (`gapsWaiting`, `countsWaiting`, `wasteWaiting`), the open counts, and whether the month's count and the week's spot
  check are due.
- **Test:** `test/wh-control-routes.test.js`.

### W-54. What a QR label holds
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 5), from W-18 and plan §3.7.
- **Choice:** a label shows the stock item's name, its size × colour, its code (the product code for a blank or a
  ready-made piece) and a QR holding `WH1:<stock item id>:<size × colour id>` (each part URI-encoded). Labels for chosen
  stock items (each line, as many copies as asked, up to 50) or for a receipt note (one per piece that arrived, up to 50
  a line). A «الورشة بتوفّره» line holding nothing gets none.
- **Why:** short, so it reads from a small sticker; read only by the warehouse's own screens, which open the camera
  (plan §3.7), so it needs no web address; the version prefix lets a later label change its form and still read the
  old ones. Drawing the QR and the camera's reader are the screens' (after Management's reply on the pictures; the
  reader: W-80).
- **Test:** `test/wh-reports.test.js` «QR labels…»; `test/wh-reports-routes.test.js`.

### W-55. A scan, a code or a name: one lookup
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 5), from plan §3.7 ("search by name or code works everywhere").
- **Choice:** `GET /api/admin/warehouse/scan?q=` reads a label's QR (its line), else a product code (every stock
  item's line with it: a blank and a ready-made piece may share one), else a stock item's name or code in part (two
  letters at least; Arabic read without diacritics, أ/إ/آ as ا, ى as ي, ة as ه, Arabic digits as English). Archived
  items only by their label. Twenty at most.
- **Test:** `test/wh-reports.test.js` «QR labels…»; `test/wh-reports-routes.test.js`.

### W-56. The stock's value: for whom sees prices
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 6), from plan §6 ("stock value (Finance, Management)") and W-14.
- **Choice:** `GET /api/admin/warehouse/reports/value` needs «يشوف الأسعار وقيمة المخزون» (`wh.prices`: Finance,
  Management, a storekeeper only when ticked). Every stock item and line: on our shelf, at printers & workshops, on the
  way, all; by kind; the whole, which is what account 1300 holds (pieces owed count against it).
- **Test:** `test/wh-reports.test.js` «the stock's value…» (= 1300); `test/wh-reports-routes.test.js` (403 for the
  storekeeper).

### W-57. Moves per item
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 6), from plan §6.
- **Choice:** one stock item over a period: every piece in (a bill, a receipt, a count's surplus, a customer return…),
  out (used, waste, a count's shortage, a supplier return, a workshop's gap it pays) and moved (between places or sizes
  × colours: still ours, so it changes nothing), with its note's number, order and who; what we held before the period,
  after each move and at its end (every place). A cancelled bill's lot and a move taken back are listed, marked, and
  count for nothing. Prices only with the prices tick (W-14).
- **Test:** `test/wh-reports.test.js` «one item's moves…» (its end = the stock); `test/wh-reports-routes.test.js`.

### W-58. Losses per workshop
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 6), from plan §6 and W-10.
- **Choice:** per printer & workshop over a period (by the hand-over's and the return's day): handed over, back good,
  unused, spoiled, missing, still out now; the gaps the workshop paid and our waste (pieces and cost) and those waiting
  for Management; the loss rate: (spoiled + missing) ÷ what came back. The most spoiled and missing first.
- **Test:** `test/wh-reports.test.js` «losses per workshop…».

### W-59. Slow-moving lines
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 6), from plan §6.
- **Choice:** lines on our shelf not used (for an item, in bulk, or handed to a workshop) for the days asked (60 by
  default, 7 to 365), and in stock since before then; with the day last used, what is on the shelf and its value, the
  most value first.
- **Test:** `test/wh-reports.test.js` «slow-moving lines…».

### W-60. The month-end count sheet
- **Date / who:** 2 Dec 2026, the Warehouse chat (stage 6), from plan §6 and W-48.
- **Choice:** every line the month's count covers, to print and fill in: the kind (blanks first), the name, the code,
  the unit, and nothing the system expects (blind). For whoever may count (`wh.count`).
- **Test:** `test/wh-reports.test.js` «… the count sheet…»; `test/wh-reports-routes.test.js`.

### W-61. A line in one count at a time; a difference never cut at zero
- **Date / who:** 2 Dec 2026, the Warehouse chat, from the independent review of stages 3–6.
- **Choice:** a line still to count, to count again or waiting for Management in one count is in no other: the month's
  count and the week's spot check leave it to the count it is in; chosen lines that hold one are refused
  (`whCountBusy`, naming that count). A waiting difference Management approves after the line was counted again
  somewhere else since (Finance's older count) is out of date: the line goes back to be counted again (its try kept,
  `stale`), nothing put in. An approved difference moves the shelf by exactly that many pieces from where it is now,
  even below zero (pieces owed): it is never cut at zero.
- **Why:** counted in two counts, both differences went in (the shelf moved twice); and a shortage of 1 approved
  while the shelf was at −2 became a surplus of 2.
- **Test:** `test/wh-fixes.test.js` «finding 1…», «finding 2…»; `test/wh-control.test.js` «counts…»;
  `test/wh-control-routes.test.js`.

### W-62. What an item took counts in what it still takes; no hand-over once it was issued
- **Date / who:** 2 Dec 2026, the Warehouse chat, from the review.
- **Choice:** what an item still takes (`planLeft`, W-47) is its recipe less what is at a workshop for it, the good
  pieces made there, and what it took already (issued, or taken when it was done). An item whose materials were issued
  or taken, or that is done, is not handed over to a workshop (`whIssued`): its pieces are with production.
- **Why:** a hand-over after the issue moved the same piece twice: once to production, once to the workshop.
- **Test:** `test/wh-fixes.test.js` «finding 3…»; `test/wh-workshops.test.js` «review, 2 Dec…».

### W-63. Pieces back on our shelf for a done item
- **Date / who:** 2 Dec 2026, the Warehouse chat, from the review.
- **Choice:** an item done while pieces were at a workshop for it took less from our shelf (they were counted as
  given to it). When some come back to our shelf (unused, or the hand-over cancelled), what the item still takes of
  them is taken at once, as when it is done (`use`, no note: «اتصرف بدون إذن»). Spoiled and missing pieces stay the
  gap, Management's (W-10); they are not taken again.
- **Why:** the item's materials went missing from its cost and the pieces stayed on the shelf.
- **Test:** `test/wh-fixes.test.js` «finding 5…»; `test/wh-workshops.test.js` «review, 2 Dec…».

### W-64. No ready-made piece for an item at a workshop
- **Date / who:** 2 Dec 2026, the Warehouse chat, from the review.
- **Choice:** an item with pieces handed over to a workshop for it, or made there, is being made: no ready-made piece is
  offered or issued for it (`whReadyHanded`).
- **Test:** `test/wh-fixes.test.js` «finding 4…».

### W-65. Set back after a customer return
- **Date / who:** 2 Dec 2026, the Warehouse chat, from the review.
- **Choice:** an item set back to be made after some of its pieces came back from the customer (RT, W-51): those
  pieces are settled by their return (back on the shelf through their own lot, thrown away, or kept as a sample).
  They are neither put back on the shelf again (set back by mistake) nor made waste (remade): their use stays, marked
  `custBack`, split from a move that took more. The item takes its materials again when it is done again.
- **Why:** a returned piece was put back twice (21 on a shelf of 20).
- **Test:** `test/wh-fixes.test.js` «finding 6…».

### W-66. Notes are changed only through the warehouse; a workshop gives back only what it holds
- **Date / who:** 2 Dec 2026, the Warehouse chat, from the review.
- **Choice:** Finance's older «undo» of waste and of a count (`DELETE /api/admin/stock/waste/:id`, `…/counts/:id`)
  leaves a move or a count made by a warehouse note alone (404): its note would still say it happened. A hand-over
  cancelled, or what comes back from a workshop, is checked against what the workshop's place holds before anything
  moves (`whNotAtHouse`). A count's lines are blind on the stock item's page too (W-48). Labels: each item's lines are
  worked out once, and the sheet stops at 500.
- **Test:** `test/wh-fixes.test.js` «finding 7…», «finding 9…»; `test/wh-control-routes.test.js`.

### W-67. One issue note for several orders; who took the pieces; the workshop's blanks on the card
- **Date / who:** 3 Dec 2026, the Warehouse chat, building picture wh-4 (approved by Management on 3 Dec 2026).
- **Choice:** the picture's issue note OUT-0188 carries three orders, so `POST /api/admin/warehouse/issue` takes
  `{ itemIds: [..] }` (1 to 50) as well as `{ itemId }`: one note, `items: [{ itemId, orderNo }]`, each line with its
  order, each order's own moves under the one note. Every item is checked before anything changes (store.mutate keeps
  no copy to undo); with several, the error names the order («طلب POD-…: …»). «استلم» is kept: `takenBy` (one of the
  production people, Operations, listed as `takers` by `GET /out`) and `to` (the printing room or the packing table).
  «اتصرف بدون إذن» says who marked the piece done (`by`; kept as `usedBy` on the confirming note). The paid items whose
  blank the workshop brings (mode «الورشة بتوفّره») are listed by `GET /out` as `house`, so the card says «مفيش صرف»
  for the storekeeper too. Pack sizes («ربطة ٥٠ كرتونة») are not kept on stock items: a bulk issue is typed in the
  item's unit.
- **Test:** `test/wh-out.test.js` «W-67…».

### W-68. A stock item's own code and where it sits, on its label
- **Date / who:** 3 Dec 2026, the Warehouse chat, building picture wh-9 (approved by Management on 3 Dec 2026).
- **Choice:** the picture's labels show «S-DTF-60», «P-CTN-20» and «رف A1»: a roll of film or a carton has no product
  code, and nothing said where an item sits. A stock item may now have its own `code` (up to 24 of A–Z, 0–9, dot,
  dash, underscore; saved upper-case; one item's alone) and `location` (where it sits, up to 24 characters). A label
  shows the product's code for a size × colour, else the item's own, and «رف …» when the location is said; the scan
  finds an item by its code. Both are kept when the older materials screen saves the item. (`shelf` stays the number
  of pieces on the shelf.)
- **Test:** `test/wh-routes.test.js` «W-68…».

### W-69. The warehouse on the production card and in the job's send form
- **Date / who:** 3 Dec 2026, the Warehouse chat, building pictures wh-4 and wh-5 (approved by Management on 3 Dec
  2026).
- **Choice:** in «الإنتاج», under each paid piece the warehouse's line and its button, as on «صرف»'s cards: «جاهز
  للصرف» with the shelf and «اصرف ٢», «مستني الخامة» and «اصرف برضه», a ready piece and «استخدم الجاهزة», «الورشة
  توفّر الخامة» with nothing to issue. Pressed, the piece is issued at once on its own OUT note in the person's name
  (the note for several orders stays on «صرف»). The line shows only for people with «المخزن» (`wh`), the button only
  with «يصرف للإنتاج» (`wh.issue`). In the job's «ابعت للورشة» form, «📦 إيصال تسليم خامات» (with `wh.workshop`)
  opens «المخزن» → «الورش» with a slip for that piece, the place and the day of the form already picked. Sending the
  job and handing its blanks over stay two steps: a job sent without a slip works as before (§7 of how-it-works).
- **Test:** `test/e2e/wh-card.e2e.js`.

### W-70. Photos on a receipt note; the suppliers' numbers for the storekeeper
- **Date / who:** 3 Dec 2026, the Warehouse chat, building pictures wh-3 and wh-7.
- **Choice:** the picture's receipt note has «صورة إذن المورد أو الشحنة (اختياري)»: a receipt note takes photos like
  a workshop's return and a waste note (up to six; with «يستلم بضاعة», `wh.receive`). The picture's «كلّم المورد على
  الناقص» and «ابعت القايمة واتساب» need the supplier's number: the warehouse's own lists (the home, receipts, the
  to-buy list) carry each supplier's and workshop's WhatsApp number (else its phone), so the storekeeper's message
  reaches it. Nothing else of Finance's supplier records (balances, bills, prices) comes with it.
- **Test:** `test/wh-out.test.js` (the photo, the numbers), `test/e2e/wh-in.e2e.js`, `test/e2e/wh-buy.e2e.js`.

### W-71. The warehouse's decisions count on «الموافقات»'s badge
- **Date / who:** 3 Dec 2026, the Warehouse chat, building the cards of pictures wh-5 and wh-6.
- **Choice:** Management decides count differences, workshop gaps and waste on the warehouse's own cards in
  «الموافقات» (W-53). Each card waiting counts on the tab's badge and on «اليوم» like a held request, and «مفيش
  حاجة مستنية موافقتك» is not shown under them. The same cards show in «جرد» for the count differences.
- **Test:** `test/wh-control-routes.test.js` (the badge), `test/e2e/wh-decide.e2e.js`.

### W-72. Where the screens say a little less, or more, than the pictures
- **Date / who:** 3 Dec 2026, the Warehouse chat, building the screens.
- **Choice:**
  - Arabic never puts «·» next to an Arabic number (the Arabic zero «٠» is a dot too): «،» or words instead,
    everywhere, also in lines put together in code (the screens' `dots()`). Latin digits (order numbers such as
    POD-1321, sizes such as 11oz) keep « · », as the pictures.
  - A receipt note's number IN-… is given when it is saved (the server numbers it): before that the note says
    «مسودة» with the date and time.
  - The bill match says the difference stays with Finance and Management until it is decided (the picture said it
    reaches «مستني منك», which only takes held requests: see the open question W-73). Replaced by W-76: it is in
    «مستني منك» now, as the picture said.
  - The «to buy» list says what was bought for an order stays reserved for it (the picture said it «goes straight
    to that order»: receiving doesn't issue it; the order's issue does).
  - For whoever doesn't have «الموافقات», the blind count says the system's number is never shown to them (the
    picture's «لحد ما تسجّل» is Management's: W-48).
  - Words counted by a number take the Arabic forms: «سطر واحد / سطرين / ٧ سطور / ١٢ سطر».
- **Test:** `test/wh-ui.test.js` (the words' rules), the parts' browser tests.

### W-74. The screens' QA of 3 Dec 2026
- **Date / who:** 3 Dec 2026, the Warehouse chat, after a review of the screens' code.
- **Choice:**
  - Four refusals said a quantity (what our shelf or a workshop holds, what is still out, what an item used). For
    whoever doesn't have «يشوف الكميات» they say the same without the number, so a blind storekeeper never learns
    the shelf from an error (`whNotOnShelfBlind`, `whNotAtHouseBlind`, `whBackTooManyBlind`,
    `whReturnTooManyBlind`).
  - Where quantities are hidden, a note's lines are named without «×»: «×٠» would say nothing moved.
  - «مرتجع من عميل» finds an order that left on a note for several orders (W-67), also for the storekeeper.
  - «استلم» on the issue note starts at «اختار…» and must be chosen, so the note never names the wrong person (the
    picture showed it filled in with the first production person).
  - WhatsApp numbers typed with «00» or «+», or in Arabic digits, reach the right number.
- **Test:** `test/wh-workshops.test.js` (the refusals), `test/wh-ui.test.js` (`dots`, WhatsApp numbers),
  `test/e2e/wh-in.e2e.js`, `test/e2e/wh-out.e2e.js`.

### W-75. The four screens without a stage 0 picture: approved
- **Date / who:** 3 Dec 2026, Management, in the «Warehouse» chat: "1 is ok".
- **Choice:** the reports («التقارير»), waste («هالك» in «جرد»), the customer return («مرتجع من عميل» in «استلام»)
  and the new / edit stock item form stay as built. He saw them as pictures with each part's reason (the screens in
  `screens/`: `rep-value-1366-ar.jpg`, `rep-moves-360-ar.jpg`, `waste-1366-ar.jpg`, `in-ret-1366-ar.jpg`,
  `items-new-filled-1366-ar.jpg`, `items-edit-360-ar.jpg`).
- **Test:** the parts' browser tests (`test/e2e/wh-rep.e2e.js`, `wh-count.e2e.js`, `wh-in.e2e.js`, `wh-items.e2e.js`).

### W-76. A bill's difference with the receipt: a line in the books' «مستني منك» (answers W-73)
- **Date / who:** 3 Dec 2026, Management, in the «Warehouse» chat: "2. ب" (option (2) of W-73, «ب» in its picture:
  every difference, from the day it is counted).
- **Choice:** each bill whose counted pieces differ from it is one line in the books' «مستني منك» (Accounts → «الدفاتر»
  → home), for whoever keeps the bills (`payables`: Finance and Management), from the day a receipt note counts
  something of it until it is decided (`src/wh-receive.js` `billGaps`):
  - **short:** an item of the bill with pieces still on the way once something of the bill was counted, valued at the
    bill's price. It ends when the rest is counted in, when the bill is cut to what arrived (a supplier return from
    what is on the way), when the bill is cancelled, or when «المورد هيبعت الباقي» is recorded on the bill's match
    (`POST /api/admin/warehouse/bills/:id/wait`, kept in `whBillWaits`: who and when). Recorded, the bill stays on
    «فواتير بضاعتها لسه ماوصلتش كلها» until the rest is counted, and the match says «اتقرر …: المورد هيبعت الباقي».
    If more is missing later than when it was decided (the bill changed), the line comes back.
  - **over:** pieces counted against the bill beyond it, still with no bill, valued at the receipt price (the
    supplier's listed price, W-32). It ends when a bill takes them (matched).
  - The line: «فاتورة F-0214 من أمل للملابس: ٢٥ قطعة ناقصين، ٢٬٣٧٥ ج.م.», the items (billed and counted) and the
    receipt notes; «سجّل» (something short) or «افتح» (only over) opens «المخزن» → «استلام» on that bill's match.
    The match's note says the difference is also in «مستني منك» (as picture wh-3 said; W-72 no longer applies to it).
  - The storekeeper never sees it (no books, no money). Resetting the books' records (`src/acct-reset.js`) also
    wipes the recorded decisions.
  - Pictures: `screens/books-wait-1366-ar.jpg`, `screens/books-wait-360-ar.jpg` (the lines),
    `screens/in-decided-1366-ar.jpg` (the match once decided).
- **Why:** Management's choice. Finance's own bill and payment screens don't show what was counted, so the line is
  where a bill would otherwise be paid in full for pieces that never came.
- **Wiring (main chat to review):** `src/acct-routes.js` (books home: the `billGap` lines), `public/js/admin-books.js`
  (the row, drawn by `AdminWarehouseIn.booksRow`), `public/js/admin.js` `goTo` (opens the bill's match),
  `src/roles.js` (the new route), `src/acct-reset.js` (`whBillWaits`).
- **Test:** `test/wh-receive.test.js` «W-76: …» (4), `test/wh-billgaps.test.js`, `test/e2e/wh-books.e2e.js`.

### W-77. Packaging used in bulk: its own cost account 5150 (answers W-22)
- **Date / who:** 3 Dec 2026, Management, in the «Warehouse» chat: "3. ا" (option (1) of W-22, «أ» in the picture of
  issue #205: its own cost account).
- **Choice:** as built meanwhile: packaging issued in bulk to the packing table posts Dr 5150 «التغليف المستخدم» /
  Cr 1300, on its own line under the costs in the income statement (`src/wh-issue.js` `BULK_ACCOUNT`,
  `src/ledger.js`). Everything else issued in bulk stays on 5100. Nothing in the code changed; its comments no longer
  say "until Management answers".
- **Why:** Management's choice: what packaging costs a month is seen on its own, apart from the materials used.
- **Test:** `test/wh-issue.test.js` «bulk issue: … (packaging Dr 5150, W-22) …».

### W-79. The warehouse's first count goes to «أرباح محتجزة», not the month's profit (answers W-78)
- **Date / who:** 3 Dec 2026, Management, in the «Warehouse» chat: "1. ب" (option (2) of W-78, «ب» in its picture),
  after the picture of the real income statement (a month with no sales showing 1,200 profit split between the
  partners).
- **Choice:** the differences found by the warehouse's first count (W-17, W-28) post to 3300 «أرباح محتجزة»: a
  surplus Dr 1300 / Cr 3300 «زيادة أول جرد», a shortage Dr 3300 / Cr 1300 «عجز أول جرد», on the count's day. The
  stock's value is the same as before; the month's income statement no longer shows them. Every later count (month
  end, weekly spot) stays on 5400 «هالك وفروق جرد». A first count dated before the books' start date is in the
  opening's 1300, as before.
- **How:** `src/warehouse.js` `applyOpening` marks the lot or move each first-count line makes (`opening`: the note's
  id); `src/ledger.js` posts those to 3300 (wiring, `// wh:`).
- **What Finance may still do by hand:** something bought after the books started and entered as an expense (e.g.
  «تغليف» 6910), then found at the first count, is on both: a hand entry moves it (Dr 3300 / Cr 6910). From the first
  count on, stock items are bought with a supplier's bill.
- **Test:** `test/wh-stock.test.js` «the first count (W-17)…» and «the first count finds more…».

### W-80. The camera reads a label's QR on every phone (iPhones too)
- **Date / who:** 3 Dec 2026. The main chat, reviewing the hand-over (#209), found on #202 that the camera button
  showed only where the browser has its own QR reader (`BarcodeDetector`: Chrome on Android), so not on iPhones, and
  asked for a small free reader kept in the site's own files, the browser's own reader still first. Management: "Yes"
  (3 Dec 2026, in the «Warehouse» chat).
- **Found while building it:** the site sends `Permissions-Policy: camera=()` with every page, the dashboard too
  (`src/security.js`), so the browser refused the camera on every phone, Android included: «الكاميرا مفتحتش» each
  time. The scan never worked with a camera; typing the name or the code did. A bug fix that restores what picture
  wh-9 shows, so no new picture.
- **Choice:**
  - The dashboard alone is sent `camera=(self)`: the camera for our own address only, no other site and nothing
    inside a frame from elsewhere. Every other page and file keeps `camera=()`, and the microphone, location, payment
    and USB stay off everywhere. (First this chat's wiring in `src/security.js` and `src/app.js`; the main chat made
    the same change on the live branch (`7cdf0bc`, `src/security.js` `permissionsFor`), and that one is kept.)
  - «📷 افتح الكاميرا» shows wherever the browser can open a camera. Reading: the browser's own reader first where it
    reads QR codes; else jsQR 1.4.0 (Apache-2.0, `public/vendor/jsQR-1.4.0.js`, unchanged from npm `jsqr@1.4.0`,
    its licence beside it; not a package to install, nothing from another site). jsQR loads only the first time the
    camera opens on such a browser (257 KB, kept by the browser after), never with the dashboard. Every 300 ms a frame
    of at most 800 px a side is read (dark on a white label: no inverted try).
  - Once a label is read, the camera is turned off and its line picked, as before. A camera refused, or a reader
    that couldn't load, says «الكاميرا مفتحتش: اكتب الاسم أو الكود.» and the button comes back; typing always works.
    Closing the sheet turns the camera off.
- **Test:** `test/wh-scan-camera.test.js` (every label the screens draw, as the sheet's SVG too, read back by jsQR
  to its exact text, small, grey and noisy; the file pinned; the dashboard's policy and every other page's);
  `test/e2e/wh-scan-camera.e2e.js` (a real browser without a reader of its own and a stand-in camera showing a
  printed label: read, picked, the camera off; the browser's own reader first, jsQR never loaded; a camera refused;
  Arabic at 360 px, English on a computer).

### W-81. The QA fix batch after the hand-over (#202, 3 Dec 2026)
- **Date / who:** 3 Dec 2026. The main chat's batch on #202 (QA issues #211–#227, #230, #231, and points 1–2 of the
  UI/UX review #229), approved by Management ("Yes", on #202); Management in the «Warehouse» chat: "Yes, start now"
  and "Yes, include it" (#231). Each issue has a test that fails before its fix and passes after. Bug fixes that
  restore what the pictures show; where a fix needed a choice, it is said here.
- **#229 (1), the parts on a phone:** at 360 px the row of 9 parts shows 4, so the open part could be out of sight.
  The open part now slides into view, and «‹» / «›» (44 px) show only on a side with more parts, one part a tap (as
  Marketing's tabs, #183). (`public/js/admin-warehouse.js` `stripFit` / `stripArrows`, `admin-warehouse.css`.)
  Approved by Management: "Yes 1 to 4" on the UI/UX review of 3 Dec.
- **#229 (2), the lead on a phone:** a part's 3–4-line lead waits behind «ⓘ» next to the open part's name (as the
  books', #186): a tap shows it, another hides it; the work starts higher. On a computer nothing changes.
- **#224, «الموافقات»:** the warehouse's cards (gaps, waste, counts) come above the chips («الكل / مستنية…»), so the
  chips filter the list under them, not the warehouse's cards (`public/js/admin-approvals.js`, wiring).
- **#219, «سجّل الفاتورة» on a note waiting for its bill:** it opened only the suppliers' list. Now it opens
  Finance's «فاتورة شراء جديدة» with the note's supplier chosen and one line per stock item and price (the pieces
  with no bill yet, at the receipt's price). Saved, the bill is matched to the note (`receiptId`), so the note leaves
  «وصلت ومستنية فاتورة». **Choice:** if Finance picks another supplier on the form, the bill is saved without the
  note (the server refuses a note of another supplier anyway) and the note keeps waiting.
  (`public/js/admin-finance.js` `billForNote`, wiring; `admin-warehouse-in.js`.)
- **#211, the stock value's total on a phone:** «الإجمالي» is a card like the rows above it, each number under its
  column's label; nothing sideways at 360 and 390 px.
- **#212, kind tags on a phone:** an item's name and its kind tag stay together, the tag a small pill by the name
  (stock value, count sheet, slow items, moves).
- **#213, who on an item's moves:** incoming lines had no name. Each now takes it from its note (first count,
  receipt, customer return), its count (a count's surplus) or, for a bill on the way, who entered the bill
  (`src/wh-reports.js` `movesOf`). A line with no name anywhere stays without one.
- **#217, codes on one line:** a product code under an item's name no longer breaks over two lines on a phone
  («1001-01-» / «01») in «قائمة الشراء» and «مرتجع من عميل».
- **#218, quantities of different units:** the stock value's boxes, kind chips and total added pieces, litres and
  metres into one number. **Choice:** quantities are per unit, pieces first («٢٬١٦١ قطعة، ٢٧ متر، ٤ لتر»); the money
  stays one number. The workshops' losses have a row per workshop and unit. `/reports/value` gives `total.*` and
  `byKind.*` as `{ value, units: [{ unit, qty }] }`; `/reports/houses` rows carry `unit`. The receive form's total
  and its «1» step too («١٢ قطعة، ٣٫٥ متر، سطرين»; the step gives the number only when every line is in pieces).
- **#223, "1 pieces":** a count of pieces takes the forms the count of lines does: "1 piece", «قطعة واحدة»,
  «قطعتين», «٣ قطع», «١١ قطعة» (the receive form, the customer return, the to-buy list sent on WhatsApp); the
  workshops' hand-overs in the reports too.
- **#230, one blank per product (Management's decision, 3 Dec 2026: "A, one blank per product"):** a blank linked
  to a product that already has a blank (not archived) is refused (409 `whBlankLinked`, naming the first; the answer
  carries its `itemId`), on create, edit and the supply-mode save, through the screen and the API, and on the older
  materials screen bringing one back from the archive (`src/app.js` `saveMaterial`, wiring). An archived blank
  doesn't block; ready-made pieces may share a product (W-55), and their labels and scan results now name their
  design. The items form says it as soon as the product is chosen, with a button to the other item. **Choice:** two
  blanks linked before the rule are not locked: each is marked «مربوط مرتين» with a button to the other, and the
  home's to-do counts them («منتج واحد مربوط بأكتر من خامة سادة… سيب واحدة وأرشف التانية»).
- **#214, a linked blank held nothing for its orders:** orders hold and take only what the product's recipe names
  (the older screen's recipes), and linking a blank never wrote it there. **Choice (both of the issue's options):**
  saving a blank linked to a product whose recipe has no blank adds it, 1 per piece (the activity line says so:
  «، واتضاف لوصفة «مج»: ١ لكل قطعة»); a recipe that already takes another blank is never changed (never two blanks a
  piece), and the item's page and the list say «طلبات «…» بتحجز من «…» (وصفة المنتج)، مش من الصنف ده» with
  «افتح الوصفات». Blanks linked before the fix that the recipe doesn't take yet say so, with «عدّل»: saved again,
  the recipe takes them. (`src/warehouse.js` `recipeState`.)
- **#231, the pick box stopped at 20:** the search now takes every word typed: the name or code (in part), the line's
  colour (Arabic or English), its size (exact: "xl" is not 2XL), a ready-made piece's design, or the start of a
  product code («1001-05»). The cap of 20 stays; a list cut says «ظاهر ٢٠ من ٤٢: اكتب اللون أو المقاس أو الكود».
  `GET /scan` gives `{ matches, total, more }`.
- **#215, several sizes × colours on «صرف»:** the card showed the first line only. Its title says how many
  («تيشيرت كلاسيك، ٥ مقاسات وألوان × ١٥»), the shelf and «اصرف N» count every line, «مستني الخامة» names the short
  lines («أبيض S ناقص ٢، …»), and one tap lists each line with its code and pieces; the production card's warehouse
  line too.
- **#222, waste waiting for Management holds its pieces:** two reports of 19 from 27 mugs were both approved (shelf
  −11). Now waste that waits holds its pieces: the line's «متاح» leaves them out; a new waste, an issue, a bulk issue
  or a hand-over that would use them is refused (`whWasteHeld`, naming the line, what is free and held, and the WST
  numbers); a count expects the shelf less the held pieces, and the line to count says «ماتعدّش الهالك المستني موافقة:
  WST-…» (counting them would make a false surplus); Management's card says «على الرف ٣٥، منهم ٥ هالك مستني موافقة».
  Approving checks the shelf still has them (`whWasteShort`; the shelf never goes below zero); a rejection frees them.
  **Choices:** waste that will wait may not be more than the shelf holds (`whWasteNotOnShelf`; waste taken at once
  behaves as before); approving checks the whole shelf, so two waiting reports never block each other.
- **#226, a count can be cancelled:** «إلغاء الجرد» (with a confirm), while nothing of the count waits for Management
  (`whCountWaits` otherwise). Lines still to count are freed; lines saved stay as they were; a cancelled month or
  week count can be started again. `POST /api/admin/warehouse/counts/:id/cancel` (`wh.count`); the activity says who.
- **#227, a photo on a decided waste:** refused once Management approved or rejected it (409 `whPhotoDecided`), as
  on a workshop gap Management decided; waste taken at once still gets its photo.
- **#225, why Management rejected a waste:** the waste list shows «سبب الإدارة: …» under «اترفض», and the activity
  line has the reason.
- **#216, pieces take whole numbers:** an item counted in pieces (or with no unit) takes whole numbers in every
  warehouse quantity (receipts, issues, hand-overs and what comes back, the gap's split, counts, the first count,
  waste, customer returns; `whWhole` names the item); metres, litres, rolls keep decimals. Every screen gives pieces
  the number keypad.
- **#220, refusals name the size × colour:** «الرف عندنا عليه ١٧ بس من «تيشيرت… · أبيض L»», and the workshop by name
  («مطبعة النور معاها …»).
- **#221, workshops on a phone:** a slip's number and its tags wrap together, the number never broken («WR-» /
  «0001»); nothing sideways at 360 and 390 px.
- **Found while checking the batch's screens:** the scan sheet's matches (stage 5) kept the browser's button look,
  narrow and each a different width, the «›» on a line of its own on a phone: now full-width rows like every list.
  Management's count card wrote «آخر حركة: -WST 0002» in Arabic: a note's number is now kept whole. The receive form's
  total per unit and its number keypad (#218, #216 above) were found the same way.
- **Tests:** `test/e2e/wh-fix-phone-tabs.e2e.js` (#229), `test/e2e/wh-decide.e2e.js` (#224),
  `test/e2e/wh-fix-enterbill.e2e.js` (#219), `test/e2e/wh-fix-rep.e2e.js` (#211, #212, #218),
  `test/wh-fix-213.test.js`, `test/e2e/wh-fix-buy.e2e.js` (#217, #223), `test/wh-fix-218.test.js`,
  `test/e2e/wh-fix-in-units.e2e.js` (#218 and #216 on «الاستلام»), `test/wh-fix-223.test.js`, `test/wh-fix-230.test.js`,
  `test/wh-fix-214.test.js`, `test/e2e/wh-fix-items.e2e.js` (#230, #214), `test/wh-fix-231.test.js`,
  `test/e2e/wh-fix-core-wiring.e2e.js` (#231, #230), `test/wh-fix-215.test.js`, `test/e2e/wh-fix-out-lines.e2e.js`,
  `test/wh-fix-222.test.js`, `test/wh-fix-226.test.js`, `test/wh-control-routes.test.js` (#222, #225, #226, #227,
  #216), `test/e2e/wh-fix-count.e2e.js` (#222, #225, #226, #227, #216), `test/wh-fix-216.test.js`,
  `test/wh-fix-220.test.js`, `test/e2e/wh-fix-ws.e2e.js` (#221).

### W-91. Codes inside Arabic sentences are kept left to right (#233)
- **Date / who:** 3 Dec 2026, the Warehouse chat, for the QA issue #233 (main chat's comment on #202, 12:39: "Check
  every warehouse text that has a code in an Arabic sentence (hints, toasts, slips)").
- **What was wrong:** the scan box's hint «مثلًا 1001-02-03 أو تيشيرت» showed «03-02-1001»: in an Arabic line a code
  made of digits and dashes is laid out right to left. A list of note numbers («IN-0001، IN-0002») ran backwards too,
  and so could a shelf or a supplier's bill number someone typed («3-A», «2024-17»).
- **Choice:** the Unicode isolates U+2066 … U+2069 (invisible; a placeholder, a toast or an attribute can't hold
  `<bdi>`), as #150 did elsewhere:
  - the examples of codes in the Arabic words (`wh.scan.placeholder`, `wh.items.f.codeHelp`, `wh.items.err.code`);
  - a typed shelf (`wh.items.loc`, `wh.cnt.loc`, `wh.qr.shelf`);
  - each note number in a list and the supplier's bill number, through the kit's new `ltr()` («استلام», «صرف», the
    books' «مستني منك»).
  English is unchanged.
- **Test:** `test/wh-fix-233.test.js` (no Arabic warehouse text has a code outside isolates; the call sites use
  `ltr()`); `test/e2e/wh-out.e2e.js`, `wh-books.e2e.js`, `wh-items.e2e.js` (the numbers and shelves on screen, isolated).

## Phase 2: several places of ours (Management, 3 Dec 2026)

Management's words in the main chat, 3 Dec 2026 (#202): **"The warehouse can be more than 1 place."** The plan, his 7
answers and the rules the main chat settled are in `places-plan.md`. Built only after the pictures (stage 0) are
approved; the "Test" lines are filled in as each stage is built.

### W-82. Several warehouses of ours (replaces W-2)
- **Date / who:** 3 Dec 2026, Management (main chat, #202; `places-plan.md` §1, answer 1). **Replaces W-2.**
- **Choice:** another warehouse of ours (a second store room at another address), more later. Management adds and
  names them in the screen; today's `main` keeps its stock and only gets the name he gives it (nothing rewritten, W-26).
- **Test:** stage 1 (built, W-92): `test/wh-places.test.js`, `test/wh-places-routes.test.js` (add, rename, address, the
  production place, archive; one place = today); `test/wh-ui-places.test.js`, `test/e2e/wh-places.e2e.js`,
  `test/e2e/wh-places-switcher.e2e.js` (the «الأماكن» screen and the switcher, Arabic and English, 1366 and 360).

### W-83. Who works where
- **Date / who:** 3 Dec 2026, Management (`places-plan.md` §1, answer 2).
- **Choice:** each storekeeper works in the place(s) Management ticks for him and sees and moves stock only there.
  Management and Finance see every place. The Operations cover (W-15) is per place too.
- **Test:** stage 1 (built, W-92): `test/wh-places-routes.test.js` (a storekeeper sees and moves only his places, another
  place is refused 403); `test/wh-ui-ticks-places.test.js`, `test/e2e/wh-ticks-places.e2e.js` (the places ticked per
  person in «الفريق والصلاحيات»).

### W-84. Orders come from one production place
- **Date / who:** 3 Dec 2026, Management (`places-plan.md` §1, answer 3).
- **Choice:** one place is the production place (Management chooses it; `main` to start). Orders are reserved and
  issued from it. When it is short and another place has the piece, the system suggests a transfer, never a block (W-21).
- **Test:** stage 3 (built, W-92): `test/wh-places-flows.test.js`, `test/wh-places-flows-routes.test.js` (reserved and
  issued at the production place; an order paid before a change stays where it was; «فيه في <مكان تاني>»).

### W-85. Transfers between our places: sent, then counted on arrival
- **Date / who:** 3 Dec 2026, Management (`places-plan.md` §1, answer 4).
- **Choice:** two steps. Place A sends (a transfer slip `TR-…`; the pieces show «في الطريق» to B), place B counts them on
  arrival. Any gap (missing, broken) goes to Management, as the workshops' returns do (W-10). Never in the books (W-27);
  on the way it still counts in 1300.
- **Test:** stage 2 (built, W-92): `test/wh-transfers.test.js`, `test/wh-transfers-routes.test.js` (send, cancel, receive
  good / damaged / missing, the gap to Management and our waste 5400, 1300 = the stock value on the way);
  `test/wh-ui-tr.test.js`, `test/e2e/wh-tr.e2e.js` (the «التحويلات» screen).

### W-86. Minimums per place, refills, and «to buy» over all places
- **Date / who:** 3 Dec 2026, Management (`places-plan.md` §1, answer 5).
- **Choice:** both. Each place may have its own minimum per item (or size × colour); a place under it gets a refill
  warning that suggests a transfer from a place with spare. «To buy» looks at all places together, so we never buy what
  another warehouse holds.
- **Test:** stage 4 (built, W-92): `test/wh-minimums.test.js`, `test/wh-minimums-routes.test.js` (each place's minimum,
  the company-wide level automatic or by hand, refills, «to buy» over all places with what is on the way);
  `test/e2e/wh-places-switcher.e2e.js` (the home's refills and each place's low lines).

### W-87. Receiving goes to the place that counts it in
- **Date / who:** 3 Dec 2026, Management (`places-plan.md` §1, answer 6).
- **Choice:** the storekeeper picks his place (default his own); the bill is unchanged.
- **Test:** stage 3 (built, W-92): `test/wh-places-flows-routes.test.js` (a receipt counted in at the place picked, the
  bill unchanged; a place he doesn't work in is refused).

### W-88. Each place is counted on its own
- **Date / who:** 3 Dec 2026, Management (`places-plan.md` §1, answer 7).
- **Choice:** today's rules per place (blind; month end + weekly spot checks), by its own storekeeper; differences to
  Management's approval as now (W-16, W-17).
- **Test:** stage 3 (built, W-92): `test/wh-places-flows-routes.test.js` (a month count and a spot check per place, its
  difference to Management); `test/e2e/wh-places-switcher.e2e.js` (the count form says the place); stage 5:
  `test/wh-reports-places.test.js` (a blind count sheet per place, each with its shelf).

### W-89. The rest: the same rules as today, per place (settled by the main chat; Management may change any at the pictures)
- **Date / who:** 3 Dec 2026, the main chat (`places-plan.md` §2), shown to Management with the stage 0 pictures.
- **Choice:** waste, customer returns and bulk issue at the place where they happen; workshops' slips out from any place
  and back to any (default the sender); ready-made pieces in any place; «مستني الخامة» names another place that has it;
  QR shelf locations per place; reports filterable by place with every place's value and the total; the books unchanged
  (a transfer's gap is our waste, 5400); approvals name their place; a new place starts empty; a place is archived only
  when it holds nothing and nothing is on the way; one place looks exactly as today.
- **Status:** approved by Management with the pictures, 3 Dec 2026 (W-90).
- **Test:** stages 3 and 5 (built, W-92): `test/wh-places-flows*.test.js` (waste, returns, bulk issue, workshops'
  slips, ready-made pieces per place); `test/wh-reports-places.test.js`, `test/wh-reports.test.js` (every report per
  place, the value of each place and the total = 1300, the shelf per place on the labels and count sheets).

### W-90. The places pictures (stage 0) and the Warehouse chat's proposals: approved
- **Date / who:** 3 Dec 2026, Management, in the «Warehouse» chat, after the 14 pictures (`docs/warehouse/pictures/pl-*`,
  drawn by `docs/warehouse/mockup-places/`) and their description: **"Looks fine to me."**
- **Approved with them** (the proposals listed for his yes; each is built as drawn):
  1. «التحويلات» is a new part of «المخزن»; «الأماكن» (Management only) opens from a «⚙️ الأماكن» button next to the
     place switcher.
  2. Changing the production place: reservations already made stay where they are; new ones go to the new place.
  3. A place can't be archived while it holds stock or something is on the way; the production place can't be archived
     until another place takes over.
  4. Places are ticked per person (`staff[].whPlaces`); the role's ticks stay per role. A storekeeper needs at least one
     place; "every place" is only Management and Finance.
  5. The Operations cover (W-15) has his own place ticks.
  6. «قائمة الشراء» uses the company-wide minimum = the places' minimums added up unless typed by hand; pieces on the way
     count at the place they are going to; its quantity starts at what is still short after transfers; one list for the
     whole company.
  7. Minimums are changed by Management or whoever has «يضيف ويعدّل الأصناف».
  8. Sending a transfer: under the sender's minimum = a warning only; pieces reserved for a paid order = asked first, not
     blocked.
  9. Receiving a transfer: the receiver sees what was sent and counts good / damaged / missing (missing worked out);
     a gap has one decision, our waste (5400), and stays «في الطريق» until decided.
  10. Refill suggestions on top of «التحويلات», one transfer per route; the sending place's storekeeper or Management
      taps; the receiving place sees it as information.
  11. The transfer slip prints with a QR and no prices; a transfer's value only for Management and Finance.
  12. Reports follow the place switcher; a place's count sheet lists every line (0 where it doesn't keep it); "all
      places" prints one page per place.
  - And the rules of W-89 (the same as today, per place).
- **Next:** stage 1 starts once the QA fix batch ([MERGE] #234) is live, as `places-plan.md` asks, so the two never
  collide.

### W-92. How the places were built (stages 1–5, the Warehouse chat's choices inside W-82 … W-90)
- **Date / who:** 3 Dec 2026, the Warehouse chat, building what Management approved with the pictures (W-90). Nothing
  here changes a rule of his; these are the details the pictures left open.
- **Data (`places-plan.md` §3, as proposed):** `db.whPlaces` for the places added (today's `main` gets a record only
  when named); `staff[].whPlaces` for who works where; a note (receipt, issue, count, waste, return, slip) carries
  `placeId` (none = `main`, so nothing old is rewritten, W-26); a transfer is a note `TR-…` with `from` and `to`, and its
  pieces sit at `t-<transfer id>` while on the way. `db.whProductionLog` keeps when each place became the production
  place, so an order paid before a change is reserved and issued where it was (W-90 point 2).
- **Who does what:** «الأماكن» and the places ticked per person: Management only. Sending or cancelling a transfer:
  «يصرف» (`wh.issue`) in the sending place; counting it in: «يستلم» (`wh.receive`) in the receiving place; a transfer's
  gap: «الموافقات» (Management). An item's minimums per place: «يضيف ويعدّل الأصناف» (`wh.items`), and only someone who
  sees quantities. Refill suggestions are seen by everyone in «المخزن»; the one-tap transfer is offered to whoever can
  send from that place.
- **Minimums (W-86, W-90 points 6–7):** each place's minimum is kept per item or per size × colour (`minAt`). The
  company-wide level «قائمة الشراء» uses is the places' minimums added up, unless typed by hand («رجوع للتلقائي» undoes
  that). With one place, the place's minimum is today's warning level, so nothing looks different. An item from before
  the places keeps its level as `main`'s minimum.
- **Refills (W-90 point 10):** a place is short when what it has available (on the shelf − reserved − waste held) plus
  what is already on the way to it is under its minimum. Spare = what a place has available above its own minimum, from
  what is on its shelf. The production place's need is covered first, then the biggest; one route per from → to. What no
  place can spare goes to «قائمة الشراء», which starts at what is still short and names the place it is for.
- **Reports (W-90 point 12):** every report follows the switcher. «قيمة المخزون» shows each of our places, on the way
  between them, at printers & workshops, on the way from a supplier, and the total (= 1300); filtered to some places,
  only their shelves. An item's moves: a transfer is out of one place and into the other (all places together it moves
  nothing). The count sheet: one per place, each with its name, address and the shelf at that place.
- **Shelf per place (W-89):** `location` stays main's shelf; the other places' are in `locationAt`. A QR label is the same
  everywhere and carries the shelf of the place it is printed for (the one shown; with «كل الأماكن», the person's first
  place, else the production place).
- **Test:** the files listed under W-82 … W-89; the full `npm test` and `npm run test:e2e` before the [MERGE].

### W-93. No printing in house: the warehouse pictures approved (stage 0)
- **Date / who:** 3 Dec 2026, Management, in the «Warehouse» chat, after the 11 pictures (`docs/warehouse/pictures/ni-w*`,
  drawn by `docs/warehouse/mockup-noinhouse/`; what each shows and the 16 proposals: `noinhouse-pictures.md`) of his
  decision «No printing in house» (#240, `docs/no-inhouse/plan.md` §3.2, the main chat's comment on #202): **"Yes,
  approved"**, all 16 proposals as drawn.
- **Asked the same day:** (1) a new material not linked to a product: the new kind «خامة» or today's «خامة سادة»
  (picture 7a); (2) a stock job of ready-made pieces: in «المخزن» only, as drawn, or also in «الإنتاج».
  - **Both answered 3 Dec 2026; see W-94.** (1) The main chat's 4 kinds stand (his "B" here is replaced; picture
    `ni-w7c-material` withdrawn). (2) No stock job at all (pictures 5, `ni-w8a`, `ni-w8b` and proposal 11 withdrawn);
    ready-made pieces only as returned items.
- **Needs the main chat:** its stage 2 events (send / back good) live; the send route taking several jobs of one
  printer or workshop with the slip (proposals 1, 3); one stored field for the redo / gap decision shared by the job
  card (`ni-2b`) and the warehouse return (proposal 9). (The books of a stock job, proposal 11, are not needed: W-94.)
- **Then:** the code, per the pictures; W-1, W-8, W-11, W-15, W-39, W-40, W-42, W-43, W-50, W-52, W-62, W-63, W-67,
  W-69, W-84 and W-90 point 2 are updated as it is built.
- **Built (the parts that don't wait for the main chat):** 6a, «مكان التسليم» / "the sending place" instead of «مكان
  الإنتاج» on every screen, the server's refusal and the log's summaries (the code still says `production`; the
  cover's line waits for 7b).
  4b, the waste form: «تلف عندنا بس: في التخزين أو النقل», its examples «مقطوع، متبقّع، اتبلّ، اتكسر في النقل…» (no more
  «طباعة غلط»), and the same sentence on the counts' lead (its month-end and weekly lines kept).
  4a, a gap at a printer or workshop charged to it as the return is saved; Management's card in «الموافقات» with
  «خليها علينا» and «كل قطعة لوحدها» (W-10, W-46 changed). Not drawn yet: the card's line «قرار واحد مش اتنين» about the
  job card's «فيه مشكلة: يتعاد» (the main chat's `ni-2b`, not built); the decision is stored on the return
  (`decision`, `decision.changes`) for it to share once the main chat agrees the field (point 2 on #202).
  16 and 15 (4 Dec 2026, Management's "Go ahead"): the part «الورش» / "Workshops" is «المطابع والورش» / "Printers &
  workshops" (its tab, the words that send people there, the docs), and the tick is «يسلّم للمطابع والورش ويستلم منهم»
  / "Hand over to and take back from printers & workshops" (src/roles.js, wiring). Proposal 15's «يصرف للتغليف» is the
  main chat's «يصرف مستلزمات إنتاج وتغليف» (W-95). Proposal 8 («صرف تغليف») and 14 (the kinds) are the main chat's
  W-95 too. Also «الخامة» → «الخامة السادة» in the Warehouse chat's texts (the blanks vs supplies rule).
  The same day (Management's "Yes"): about 60 older warehouse texts that said only «الورشة» / "workshop" where printers
  are meant too say «المطبعة/الورشة» / "printer or workshop" (plural «المطابع والورش»): the gap («فرق عند
  المطبعة/الورشة», «المطبعة/الورشة تتحمّل»), the hand-over («تسليم للمطبعة/الورشة»), «لسه عند المطبعة/الورشة», «المطبعة/الورشة
  بتوفّره», the home's lines, the server's words and four of the warehouse's audit labels (src/roles.js, wiring); the
  send panel is named as the job shows it, «إرسال للمطبعة/الورشة».
  Then (4 Dec 2026, Management: "Keep the ui/ux wording", asked because #256's drafts differed): the words follow the UI/UX
  account's list (#256 row 2, `docs/uiux/work/2026-12-04-owner-questions/ux.md` §1): the tick «يسلّم للمطابع والورش
  ويستلم منها» / "Hand over to and receive back from printers & workshops"; the gap «فرق مطبعة/ورشة» / "A printer’s or
  workshop’s gap" (plural «فروق المطابع والورش»); any one of them «مطبعة أو ورشة» («استلام من مطبعة أو ورشة», «تسليم
  لمطبعة أو ورشة», «إيصال تسليم لمطبعة أو ورشة», «لسه مفيش تسليم لمطابع أو ورش.»); the panel «إرسال للمطبعة/الورشة»
  without «لوحة» / “… form”. The pictures and the notes above keep the words they had.

### W-94. Blanks vs production supplies, no stock jobs, ready-made pieces only from returns
- **Date / who:** 3 Dec 2026, Management, in the «Warehouse» chat, after reading the comments on #202 again: his
  answers in this chat and in the main chat differed on two points, so both were shown to him and he chose (his rule
  "one answer per decision across chats"). His OK to post them on #202: "Yes, post them".
- **Kinds of stock items: the main chat's 4 kinds** (his decision on #202, 3 Dec: «خامة سادة» and «مستلزمات إنتاج»
  never share a word), not his "B" here (a kind «خامة»). A new item not linked to a product (thread, DTF film) is
  «مستلزمات إنتاج». Picture `ni-w7c-material` is withdrawn. The kinds, recipes and the books' accounts are the main
  chat's work; the warehouse doesn't change them meanwhile.
- **Production supplies handed to a printer or workshop are used the day they are handed over** (5110, the main
  chat's answer), not "ours at the printer until used" (picture 7a's line on the DTF film, withdrawn). What they give
  back goes back into stock.
- **No stock job, ever.** His words: "Why an item is produced and not for a customer. It shouldn't." Then: "No, never".
  Nothing is made unless a customer ordered it. Picture 5 (`ni-w5-ready`), `ni-w8a-stockjob-a`, `ni-w8b-stockjob-b`
  and proposal 11 are withdrawn; the main chat's books rule for a stock job (#202, its point 3 of 3 Dec) is not needed.
- ~~**No ready-made pieces: "Remove ready-made pieces".**~~ **Changed the same evening, in the main chat (#202, 3 Dec
  2026, 20:50 and 20:54): ready-made pieces exist ONLY as returned items.** His words: "Ready made products only for
  returned items. An item that is made and returns that is a ready made product."
  - 4 kinds again: «خامة سادة» (1310) / «مستلزمات إنتاج» (1330) / «تغليف» (1340) / «منتج جاهز (مرتجع)» (1345), one
    table in `src/material-kinds.js` (the main chat's).
  - A made piece sent back never goes back to the blanks; Management alone decides: kept as «منتج جاهز» at its full
    cost (the blank + the printer's or workshop's charge), or «هالك» (5400), also later. A plain item sold unprinted
    still goes back to its blank.
  - A kept piece fills a matching new paid order (**W-52 stays**, fed only by returned pieces) or is given as a gift;
    never sold at a discount. Nobody adds or buys one by hand, and nothing is made ahead.
  - Its picture (`docs/blanks-supplies/returned-ready-made-ar.png`, the main chat's) approved the same evening (#202,
    21:00): "Yes", with his addition that Management can make a kept piece «هالك» later, at any time.
  - The main chat builds the kinds, the return decision and its books; until it is live the «Warehouse» chat leaves
    `src/warehouse.js` kinds, `src/stock.js` `cleanMaterial` / `cleanRecipe`, `src/wh-issue.js` bulk issue,
    `src/wh-control.js` returns, `src/ledger.js` and the kind, supply and return words alone, then checks its screens
    against it and sends a [MERGE].
- **Also fixed the same day:** three lines of «مكان التسليم» and «المطابع والورش» said «خاماتنا» for what goes to
  printers & workshops; they say «خاماتنا السادة» now (the English already said "our blanks").

### W-95. Blanks and production supplies are two things; every item's kind saved, never guessed; ready-made pieces only from returns (the owner's rule of 3 Dec 2026)
- **Date / who:** 3 Dec 2026, Management (the owner), #202. His words: "I need to differentiate between 2 things in
  general: مستلزمات انتاج such as threads, paper rolls, etc, and خامات ساده / blank material such as blank t shirt, blank
  mug, etc. That's in general, every where, a rule." The picture `docs/blanks-supplies/board.html`
  (`blanks-vs-supplies-ar.png`) approved, and "Yes for all 3": production supplies handed to a printer or workshop
  count as spent the day they're handed over, on that house's work (5110), anything given back goes back into stock;
  the books get an account per kind; the shop's «الخامة: قطن» becomes «النوع: قطن». The same day: **no stock jobs ever** (nothing made without a customer's
  order), and (his correction that evening, picture `docs/blanks-supplies/returns.html`, approved) **ready-made pieces
  exist only as returned items** («منتج جاهز (مرتجع)», 1345).
- **What changes in the warehouse** (replacing W-1's four kinds, W-40's "a bulk issue takes any stock item", and the
  printing room of W-11 / W-67; answering W-93's open questions: an unlinked item is «مستلزمات إنتاج», and no stock
  job):
  1. Every stock item anyone adds is saved with one of three kinds: «خامة سادة» / blank, «مستلزمات إنتاج» / production supplies,
     «تغليف» / packaging (`src/material-kinds.js`), on both screens (required on a new item; a new item not linked to a
     product starts as production supplies). No guessing: an item saved before with no kind (or as a ready-made piece)
     is still read (a ready-made piece as a blank; else a blank when a recipe takes it, else production supplies),
     flagged, and listed once in «صنّف الأصناف دي» on «الأصناف» to be sorted by whoever may edit items; the list goes
     once all are sorted.
  2. A product's recipe takes blanks only (the server refuses anything else); an item a recipe takes stays a blank.
  3. «صرف مستلزمات إنتاج»: production supplies to a printer or workshop by name (the houses as the hand-over slips pick
     them), spent that day on 5110, the move naming the house. «صرف تغليف»: packaging for our packing (5150). Blanks are
     never issued in bulk. «رجوع مستلزمات»: what a house gives back of what it holds from us comes into stock at the cost
     it went out at. A hand-over slip is for the blanks going with a job: production supplies are refused there.
  4. No printing room: an issue note is taken by a production person or for our packing table.
  5. The words: «مستلزمات إنتاج» (never «مستلزمات طباعة»); a plain «خامة» becomes «خامة سادة», «صنف» or «مستلزمات
     إنتاج» by its meaning; «المخزون» for the screen; «صنف جديد»; «مستني الخامة السادة»; «أصناف تانية من المخزن»;
     «موردين (خامات سادة ومستلزمات)»; «إيصال تسليم خامات سادة»; «المنتجات وخاماتها السادة». The gift picker offers
     blanks only.
  6. **Returned ready-made pieces** (the evening's correction): nobody makes or buys one by hand (the item form,
     Finance's screen, bills and receipts refuse the kind). A made (printed) piece back from a customer never goes back as
     a blank: it waits for Management, who keeps it («احتفظ بيها كمنتج جاهز»: a stock item of its own, at its full cost,
     the blank's and the printer's or workshop's, Dr 1345 / Cr 5100, 5200) or makes it waste («هالك», 5400), and can make
     a kept one waste later, at any time. A kept piece fills a matching paid order (same design, product, colour and
     size: the W-52 flow, now for returned pieces only) or is given as a gift; never sold at a discount. A plain item
     (a blank sold unprinted) goes back to its blank as before. An item saved as 'ready' before, not from a return,
     reads as a blank and is sorted again in «صنّف الأصناف دي».
- **How:** `how-it-works.md` §11. **Tests:** `test/wh-kinds-w95.test.js`; `test/wh-ui-items.test.js`,
  `test/wh-ui-out.test.js`, `test/admin-finance.test.js`, `test/admin-gifts.test.js`; `test/e2e/wh-out.e2e.js`,
  `test/e2e/finance.e2e.js`.

### W-96. Done with no slip (stage 3 of pictures 1a/1b: proposal 7)
- **Date / who:** 3 Dec 2026, the «Warehouse» chat, from Management's "Go ahead" on stages 2 and 3 of the plan
  (picture 2 «خلصت» من غير إيصال, `pictures/ni-w2-noslip-*`, approved with the no-printing-in-house pictures, W-93).
- **Built:** a job that went to a printer or workshop and was marked «سليمة ✓» with no hand-over slip still takes its
  blanks from the sending place's shelf (nothing stops, W-21), and is flagged «اتسلّم للمطبعة/الورشة من غير إيصال»
  instead of «اتصرف بدون إذن»: first on the home's «مطلوب النهارده» with «راجعهم», in a card of its jobs beside it, and
  «من غير إيصال» on the stock item's moves. «أكّد: اعمل الإيصال بعد كده» makes the hand-over slip after the fact (WS-…,
  `afterUse`, `done`; nothing moves). «مش من رفنا» offers «المطبعة/الورشة استعملت خامتها» (the moves undone) or, with
  several places, «راحت من مكان تاني» (undone here, taken there, its slip from there). Both for «يسلّم للورش ويستلم
  منها» at that place (Management always), each in the activity log in both languages (`src/wh-noslip.js`; the routes
  after «issue/confirm»; `public/js/admin-warehouse-noslip.js`). «اتصرف بدون إذن» keeps what never went out.
- **Choices inside the picture:**
  - "Went to a printer or workshop": the item has a trip (`houseDone`, `house`, `houseTrips`) or a job of its work plan
    has one; never a plain blank (`kind: 'blank'`). The printer or workshop on the slip is the trip it was done with,
    else its newest.
  - The pieces counted («٣ قطع», «× ٢») are the order's own count of the item, shown to everyone; the shelf's «١٤ ← ١٢»
    only to whoever sees quantities. It is the shelf right after that job took its pieces (later moves, arrivals and
    transfers put back), so two jobs on one line read 14 → 13 and 13 → 12.
  - One job = one order item (all its lines together). Whoever presses must work at every place its blanks came from.
  - «مش من رفنا» changes the books of the month the pieces were taken in, so a closed month refuses it (409, with the
    month); «أكّد» moves nothing and still works. «راحت من مكان تاني» only lists our open places the person works in.
  - Without the tick, the card says who confirms it («اللي بيسلّم للمطابع والورش هنا هيأكّدها») instead of the buttons.
  - The picture's "New" and "Proposal 7" badges are the picture's own notes and are not built. The rule under the card
    says "as when a piece is done with no note" (the picture's «النهارده» dropped: it isn't about today).
  - The order's card in «كل الطلبات» (picture 2's right half): under the item, «⚠ اتسلّم للمطبعة/الورشة من غير إيصال»
    and «أمين المخزن هيأكّدها», for everyone who sees the order (wiring, `// wh:`: src/app.js adminOrderRows asks
    `noSlipAll()` once per list, not once per item; public/js/admin.js orderFacts). The picture's «اتعمل في مطبعة النور
    · رجعت سليمة النهارده» line isn't on the card today and isn't added. `noSlipOf(itemId)` stays for one item.
  - A slip made after the fact shows in «الورش»'s latest notes and on its own card tagged «بعد التسليم», the card saying
    the job came back good and its blanks were taken then (not «لسه عند الورشة»); in the item's moves with «بعد
    التسليم» and its pieces as used (−), not ⇄.

### W-97. The send panel's slip: stage 2, a slip that waits for the place's «سلّم» (proposals 4 and 15)
- **Date / who:** 3 Dec 2026, the «Warehouse» chat, from Management's "Go ahead for both" (stages 2 and 3 of W-99's
  plan; pictures 1a / 1b and proposals 4 and 15 approved in W-93).
- **Built:**
  - Proposal 15: whoever sends without «يسلّم للمطابع والورش ويستلم منهم» (Operations), or from a place they don't
    work in, sees the block too, with «ابعت إيصال الخامة السادة مع الإرسال، وأمين {place} يسلّمه». The send makes the slip
    with status `pending` («مستني يتسلّم»): nothing leaves the shelf. It shows under «مطلوب النهارده» and at the top
    of «المخزن» → «الورش» for that place, where its people with the tick (and Management) press «سلّم». Only then do
    the pieces leave the shelf, dated that moment, with who asked for it on the paper («اتطلب مع الإرسال من …»).
  - Proposal 4: the sending place short and another of ours has it free: two cards. «{place} تسلّمهم للمطبعة/الورشة»
    (by default): that place's own slip, waiting for its storekeeper. «تحويل لـ{here} الأول»: a slip at the sending
    place, waiting until the transfer arrives (its «سلّم» refuses while the shelf doesn't hold it).
- **Choices inside the pictures:**
  - A waiting slip is not pieces at the printer or workshop: it doesn't count in «بتوعنا عند المطابع والورش», its
    losses or a return. Its lines stay reserved for the order at its own place, so nobody else takes them meanwhile.
  - An item with a slip waiting is not one to issue: «اصرف» refuses (`whSlipWaiting`) and it isn't in «مطلوب
    النهارده»'s pieces to issue.
  - Its job done or its order cancelled before «سلّم»: the slip says so and can only be cancelled. Cancelling a
    waiting slip moves nothing.
  - The sender who sees no quantities: the slip is checked against the shelf only at «سلّم»; whoever sees them, at
    the send too (more than the shelf stops the send, as in stage 1).
  - The panel names who hands over: that place's people with the tick, by name (Management left out), else «أمين
    {place}».
- **Wiring (main chat to review):** the send route returns `slipsMore` beside `slip` when the send made more than one
  slip (`// wh:` in `src/app.js`); `src/roles.js` lets everyone with «المخزن» read the block (`GET …/send-slip`) and
  adds `POST /api/admin/warehouse/handovers/:id/hand` for «يسلّم للمطابع والورش ويستلم منهم».

### W-98. The send panel's slip: stage 3, our free pieces at the printer or workshop count first (proposal 13)
- **Date / who:** 3 Dec 2026, the «Warehouse» chat, from Management's "Go ahead for both" (picture 6b, `ni-w6b`,
  approved in W-93). Proposal 7 of the same stage (a job done with no slip) is W-96.
- **Built:**
  - Pieces of ours still at a printer or workshop for an order that was cancelled are free there. The send panel
    asks the printer or workshop picked (`house=`) and counts them first: «من: {house} · عندهم N بتوعنا فاضيين»,
    a column «عند {house}» («من POD-… اللي اتلغى», «هيتخصص له N»), and only the rest goes on the slip («مفيش إيصال:
    القطع عندهم أصلًا» when nothing is left).
  - With the send (`slip.fromHouse: true`) they are set aside for the job: `asides` on the slip they are on, nothing
    moves, no new slip. The job reserves and takes from our shelf only the rest (they count as at the printer for
    it, like any hand-over), and they come back against the same slip as its pieces.
  - The item page lists every piece of ours at printers & workshops by slip and order («عند المطابع والورش»): the
    free ones marked «فاضيين» with «اطلب رجوعهم» (a WhatsApp message to that printer or workshop), those set aside
    marked «اتخصص». The item's moves report lists each set-aside («اتخصص (مفيش حاجة اتحركت)»).
- **Choices inside the picture:**
  - Free means its order was cancelled. A job done or still open never frees its pieces (a done one's wait for the
    return count).
  - Free pieces count only for the next job going to that printer or workshop, never toward a place's minimum or
    the refills (they are at no place of ours).
  - A slip holding pieces set aside for another order is never cancelled (`whHandoverAside`): they come back on it.
  - Whoever sees no quantities is told a job takes from them (`takesHouse`), without the numbers.
- **Wiring (main chat to review):** `public/js/admin.js` gives the block the printer's or workshop's id; the send
  route answers `slipAside` (`// wh:` in `src/app.js`).

### W-99. The send panel's slip: stage 1 of pictures 1a / 1b (how it was built)
- **Number:** first written as W-95 on the Warehouse branch (and so in its note on #202 of 3 Dec); W-95 is the main
  chat's blanks vs production supplies rule, live on 3 Dec, so this one is W-99.
- **Date / who:** 3 Dec 2026, the «Warehouse» chat, from Management's "Go ahead" on the plan in three stages (this is
  stage 1; stage 2 is the place storekeeper's «سلّم» when the sender has no tick or another place covers a shortfall,
  proposals 4 and 15; stage 3 is our free pieces already at the printer counting first and a job done with no slip
  flagged, proposals 13 and 7).
- **Built:** the block «الخامة السادة اللي رايحة معاها» in the send panel, as picture 1a draws it, for whoever has «يسلّم
  للورش ويستلم منها»; the slip made with the send; the printed slip with an order column for a slip of several
  orders (picture 1b); the return form per order. Without the tick there is no block and the send goes as before.
- **Choices inside the picture:**
  - A refusal (more than the shelf, a piece already issued, a closed month, a place the person doesn't work in) is
    checked before the files and the message, and stops the send with the warehouse's words: nothing goes out.
  - If the shelf changes while the message goes out, the send stands and says the slip wasn't made (`slipError`); it
    is made from «المخزن» → «الورش».
  - Short at the place: a warning with our other places that have it free, never a stop. The slip carries what the
    place has; the rest is transferred from «المخزن» (that place's own slip is stage 2).
  - The «📦 إيصال تسليم خامات» button beside «إرسال» is gone where the block is (one way, not two).
  - The button says what it does: «إرسال وتسليم الخامة السادة (قطعتين)».
- **Not in stage 1:** several jobs in one send (proposal 3's "Send with it" list) needs the main chat's
  `POST /api/admin/send-batch`. The warehouse side is ready: a slip carries several jobs, `handOverForSend` takes
  `jobs`, and «المخزن» can already make one slip for several orders (POST `…/handovers` with `jobs`). The slip's QR and
  its picture going with the WhatsApp message (proposal 5) come later.
- **The hook's shape** differs from the main chat's ask (#202, 3 Dec, 17:46): `whRoutes.handOverForSend(req, db, {
  jobs: [{ order, item, job }], houseId, slip, due, at, dry })`. It needs `req` for who hands over and from where, and
  throws the warehouse's HttpError. The wiring in the send route and the send panel was written by the «Warehouse»
  chat in commits titled "Wiring (main chat to review)", marked `// wh:`.

### W-100. A made piece back from a customer: its cost and where it comes back from (#267, #268)
- **Date / who:** 4 Dec 2026. #267 is Management's decision of 4 Dec 2026 (on the issue); #268 is a QA fault. Built by
  the «Warehouse» chat in the batch Management OK'd with "Yes go ahead" (4 Dec 2026).
- **#267:** a kept piece goes into 1345 «منتجات جاهزة (مرتجعة)» at its blank + the printer's or workshop's charge only.
  «أخرى» (5150) stays a cost of the first order and never comes back.
  - When the charge isn't priced yet, the piece takes the estimate the books took at shipping (D-75: the product's
    typed print and embroidery costs). The return's line is flagged `houseEstimate`.
  - When the charge is priced (`PUT …/job-charges`, a printer's invoice), `whControl.settleHouseCost(db, itemId)` moves
    every flagged line to the real charge: a waiting line takes the new number; a kept piece's lot is repriced
    (1345 ↔ 5200, the same way a bill's price reprices a lot, and pieces already used from it follow); a «هالك» line's
    waste moves with it (5400 ↔ 5200). The decision's `cost` follows.
  - Wiring (main chat to review): two lines in `src/app.js` and `src/house-invoice.js` call it after a charge is priced.
- **#268:** a gift copy's own blank was booked to 5500 «هدايا» (#263), so its return comes back off 5500, kept or made
  waste, never off 5100. The printer's charge for a gift copy comes back off 5500 too.
- **Tests:** `test/wh-fix-267-268.test.js` (the issue's table: priced at the estimate, priced at 35, priced before the
  decision, «هالك» then priced, a gift kept and made waste).

### W-101. #282's warehouse faults (QA, 4 Dec 2026)
- **F11:** «خليها علينا» is outlined (`btn`), as on the approved picture `ni-w4a`; only «حمّلها لهم» is filled.
- **W2:** the kept piece's cost line names the printer or workshop: «تكلفتها … = خامة سادة … + المطبعة/الورشة …».
- **F23 (the reports):** with several places and pieces on the way, the stock value's tables were wider than a 1366
  screen in English (103 px with three places). A report's column names now break between their words, so the tables
  fit first; past that a table scrolls inside its card (screens over 700 px; a phone stacks it; print keeps it whole).
  The stock item's card at 360 in English fits with the same three places (checked in `wh-rep.e2e.js`).
- **The send panel's blanks block (points 1–8 of #282's first comment) and #265:**
  - «لـ» plus a no-break space before a name, an order number or a count, never glued to it.
  - Codes and order numbers never break («POD-» / «1034»); the blank's name and code stack on a phone.
  - One piece reads «قطعة واحدة منهم محجوزة ليه» (and «قطعتين…», «٣ قطع…», «١١ قطعة…»).
  - The «على الإيصال» box starts in the page's digits, has its own width (72 px, never under 64) and shows 4 digits.
  - The shelf is the same number as the item's line in «المخزن» and the job's row in «الإنتاج»: waste waiting for
    Management (#222) stays on the shelf there, so `GET …/send-slip` now answers `shelf` as the line shows it and
    `wasteHeld` apart («قطعة واحدة منهم هالك مستني الإدارة»). Only `shelf − wasteHeld` goes on a slip; more is
    «أكتر من المتاح», and the server still refuses held pieces (`whWasteHeld`).
  - «🖨️ اطبع» sits on its own row under the slip's sentence.
  - English: "the storekeeper at {place}", not "{place}'s storekeeper".

### W-102. «صرف» is for packing only (#300, F4, W4)
- **Date / who:** 4 Dec 2026, #300 (no printing in house: a made job's blanks leave only on the hand-over slip), in the
  batch Management OK'd with "Yes go ahead". Built by the «Warehouse» chat.
- **The rule:** a made job (anything made at a printer or workshop) is never issued from «صرف»: its blanks leave on the
  hand-over slip with «إرسال للمطبعة/الورشة». `whIssue.madeJob(db, item)` says which: everything but a plain item (a
  blank sold as it is). A «لزقها لي» wrap is its own made line; the glass it goes on is a plain line, issued to packing.
- **Server:** `POST …/warehouse/issue` refuses a made job (`whIssueMade`, or `whIssueMadeOrder` on a note of several
  orders), always issues to 'packing' and no longer reads `takenBy`. `GET …/warehouse/out` lists plain items in
  `toIssue` and made jobs in `toSend` (only for the production card's «مستني الخامة السادة» line, with no button);
  `takers` is gone; house rows carry `made`. The home's `todo.toIssue` counts plain items and returned ready pieces,
  `waitingStock` plain items only; the «صرف» badge follows.
- **Screens:** «صرف» is headed «رايحين للتغليف» («القطع السادة والقطع الجاهزة المرتجعة بس»), with the rule that made
  work isn't here and a link to «المطابع والورش». The note says «لفين: ترابيزة التغليف عندنا», with no «استلم».
  F4: a made job's card in «الإنتاج» never has «اصرف», even after a spoiled blank; short, it says only «مستني الخامة
  السادة»; with its blank on the shelf it has no warehouse line. W4: «مستني الطباعة» and «بيتطبع دلوقتي» are gone.
  W2: «استخدمها بدل ما تتبعت لمطبعة أو ورشة».
- **Jobs issued from «صرف» before this change and not sent yet:** they go out on the send with no blank lines on the
  slip (a slip line for them is refused, `whIssued`), take nothing more when done, and are not flagged «من غير
  إيصال». Not counted twice. Their blank isn't tracked as at the printer (it has no slip).
- **Kept as they were:** returned ready pieces keep their own «استخدم القطعة الجاهزة» button (the returns picture
  approved later); the bulk card keeps «صرف مستلزمات إنتاج» to printers and workshops (W-95, the owner's rule of 3 Dec:
  supplies handed to a printer or workshop count as spent that day).
- **Open:** the tick «يصرف للإنتاج» (`wh.issue`, src/roles.js) now gives «صرف» for packing; its new name is asked of
  Management (picture ni-w7b says «يصرف للتغليف», a word W-95's bulk tick already uses).
- **Tests:** `test/wh-issue-packing.test.js` (#300's three checks), and the «صرف» tests updated.

### W-103. Count first: the storekeeper's count sends the job on (#287 card 5, #288 cards 6 and 25, #282 F5, F16)
- **Date / who:** the UI/UX account's cards approved by Management on 4 Dec 2026 (sent by the main chat on #202),
  built by the «Warehouse» chat in the batch OK'd with "Yes go ahead". How it works: `how-it-works.md` §5, «Count
  first», «The tab and «اليوم»», «The form».
- **Choices inside the cards:**
  - The Arabic fold line uses «،», not «·» (no «·» next to an Arabic number); English keeps "·".
  - A storekeeper who doesn't see quantities gets the fold, but no «كله رجع سليم», no line about the job and no
    sentence in the toast. The job still moves.
  - A partial count still writes a `counted` line in the job's story.
  - The «المطابع والورش» badge counts each slip once: due, waiting for «سلّم», or back and still to count (F5).
  - No new row in «مطلوب النهارده»: the ask reaches the storekeeper through «اليوم» and the tab's badge.
- **Wiring for the main chat (not built here):** «استلمناها» asks `whRoutes.countFirst` and sets `trip.countFirst`;
  the check routes refuse while `countWait` isn't null (`hj.waitsCount`); the houseBack counts leave out `countWaits`'
  keys; the board's gap line reads `countGaps` (`hj.countGap` / `hj.countGapOnly`); the jobs drawer shows
  `kind:'counted'` (`hj.log.counted`); `/api/admin/today` adds `todayCounts(store.db, req.admin)`, a card opening one
  slip with `AdminWarehouse.open('ws', {open: id, slip: null})`, several with `{open: null, slip: null, focus: id}`;
  the `hj.*` and `sh.n.*` words, as in the c06 / c06b handoffs.
- **Tests:** `test/wh-countfirst.test.js`, `test/e2e/wh-ws-countfirst.e2e.js` (Arabic and English, 360 and 1366; the
  storekeeper, a storekeeper who doesn't see quantities, Management, Operations).

### W-104. A receipt note cancelled the same day, corrected after with Management's yes (#294, card 22, #282 F23)
- **Date / who:** #294 and card 22 (with c12b's «اطلب تصحيح»), Management's approved designs of 4 Dec 2026 sent by the
  main chat on #202; built by the «Warehouse» chat in the batch OK'd with "Yes go ahead". How it works:
  `how-it-works.md` §5 «Receiving».
- **Screens:** the storekeeper's own notes in «آخر أذونات الاستلام» have «الغي الإذن» (today's note, not matched; one
  question, «لا، سيبه» focused) or, greyed, its reason («الحسابات طابقته مع الفاتورة», «ده من يوم تاني»); an older
  note has «اطلب تصحيح» (one box per line, «إيه الغلط؟», «ابعت للإدارة»), then «التصحيح مستني الإدارة» and «اسحب
  الطلب». A cancelled row stays, dimmed, «اتلغى», its quantity struck, with no print or labels. Management's card in
  «الموافقات» shows each change («١٢ ← ١٠»), what went wrong, and in grey what his yes does.
- **#282 item 5:** a received quantity is `<bdi dir="ltr">`, so «+١٢» reads with its plus first. **F23:** at 360 the
  bill-matching card's lines wrap for Management and Finance; nothing goes sideways.
- **Choices inside the cards (for Management to confirm if he wants otherwise):**
  - "Matched" means a later match by Finance. A note counted against its bill when it was recorded can still be
    cancelled or corrected (c12 point 4 and c12b point 2 suggested counting those as matched too).
  - Management has «الغي الإذن» on his own note the same day, and no «اطلب تصحيح» (no picture for a correction that
    would apply at once); no buttons on other people's notes.
  - The new note is dated the old note's day, or today when that month is closed.
  - A storekeeper who counts blind can cancel the same day; a correction is refused (403).
- **Not built (each needs its own words or picture):** the reasons' own words (a refusal says the general «في حاجة مش
  مظبوطة…» with `refused` in the answer); a who/when line on a cancelled row; cancel or correct for other notes; a
  notice on «اليوم» when Management answers. The «المخزن» home's latest notes still show a cancelled receipt with its
  «+N» (the home's file, next).
- **Wiring (main chat to review):** the two routes in `src/roles.js`; `whFixHtml(a)` and its call in
  `public/js/admin-approvals.js` (marked `// wh:`).
- **Tests:** `test/wh-receive-cancel.test.js`, `test/e2e/wh-in-cancel.e2e.js`.

## Questions asked along the way (each says when it was answered)

### W-22. Packaging used in bulk: its own cost account, or under 5100?
- **Answered 3 Dec 2026 by Management: (1), 5150. See W-77.**
- **Date / who:** asked 2 Dec 2026 by the Warehouse chat, issue #205.
- **Options:** (1, recommended) a new cost account 5150 «التغليف المستخدم» / "Packaging used"; (2) under 5100
  «الخامات المستخدمة»; (3) the existing expense item «تغليف» (6910).
- **Meanwhile:** the bulk issue's account is one setting (`src/wh-issue.js` `BULK_ACCOUNT`), set to the
  recommendation: packaging issued in bulk posts to the new cost account 5150 «التغليف المستخدم» (`src/ledger.js`;
  `docs/accounting/glossary.md`). If Management chooses 5100, the setting is emptied and 5150 removed; if 6910, the
  setting names 6910.

### W-73. A bill's difference with the receipt: in the books' «مستني منك» too?
- **Answered 3 Dec 2026 by Management: (2), every difference from the day it is counted. See W-76.**
- **Date / who:** raised 3 Dec 2026 by the Warehouse chat while building picture wh-3; to ask Management with the
  hand-over (it changes the books' screens, so not decided here).
- **Options:** (1) no: the difference shows on the bill match («المخزن» → «استلام», Management and Finance) and the
  bill stays in «فواتير بضاعتها لسه ماوصلتش كلها» until it is decided, as now; (2) yes: each undecided difference is
  also a line in the books' «مستني منك» from the day it is counted; (3, recommended since 3 Dec 2026) yes, once a
  difference has waited 3 days with nothing decided and the rest not arrived.
- **Why the recommendation changed (3 Dec 2026, drawing the question's picture):** Finance's own bill and payment
  screens don't show what was counted, so a bill could be paid in full for pieces that never came; (3) closes that
  without a line for every delivery that comes in two parts a day apart. Asked with a picture
  (`q1-w73` in the chat: the match today, «مستني منك» today and drawn with the line).
- **Meanwhile:** (1).


### W-78. The warehouse's first count shows as this month's profit
- **Answered 3 Dec 2026 by Management: (2), the first count's differences on «أرباح محتجزة». See W-79.**
- **Date / who:** raised 3 Dec 2026 by the Warehouse chat while drawing the picture of #205; asked Management in the
  «Warehouse» chat with a picture (`q3-first`: the real income statement and the options) the same day.
- **What happens:** when the books started before the warehouse's first count (as they will when «المخزن» goes live
  after the hand-over), what was in the shop before the books (packaging, blanks… never in the books' stock) is a
  count surplus at the first count: Dr 1300 / Cr 5400 «هالك وفروق جرد» on the count's day (`src/ledger.js` §4 count
  surplus). The stock's value is right, but that month's income statement shows it as profit, split between the
  partners (a shortage at the first count shows as a loss the same way).
- **Options:** (1) as now; (2, recommended) the first count's differences only go to 3300 «أرباح محتجزة» (what was
  there before the books), later counts stay on 5400; (3) the first count dated on the books' start date, so it is in
  the opening balances (the opening already entered stops balancing and must be entered again; not possible once a
  month is locked).
- **Meanwhile:** (1), nothing changed.
