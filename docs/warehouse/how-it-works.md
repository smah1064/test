# «المخزن» The warehouse: how it works

For whoever changes this code next. The plan is `README.md` (Management's decisions of 2 Dec 2026, issue #202); every
choice made while building it, with its reason, is in `decisions.md` (W-1…); the words in both languages are in
`glossary.md`; what each stage did is in `stages.md`. Kept up to date at every stage.

## 1. The big picture

- The stock itself was already there (Finance's «الخامات والمخزون», 29 Nov 2026): materials, lots bought on bills,
  first in first out, pieces used with none in stock still taken ("owed") and put right by the next bill, counts and
  waste, a recipe per product taken when an item is done. **The warehouse builds on it; it does not start again.**
- **Stock items** («أصناف») are those same materials, with a few new fields: a kind (blank, printing supply,
  packaging, ready-made), a supply mode (we stock it / bought per order / the workshop brings it) and, for a blank
  linked to a product, its **sizes × colours** (the product's colours × sizes, each with its product code).
- **Where stock is** is now a size × colour at a place: our warehouse (`main`), a printer or workshop holding our
  goods (its party id, `h-…`), or **on the way** from a supplier (`w-<partyId>`: billed, not counted in yet; stage 2).
  Pieces at a workshop or on the way are still ours (account 1300) but not on our shelf.
- **Nothing old changes.** A lot, move or count from before has no size × colour and no place: it reads as the single
  line (`''`) in our warehouse, exactly as before. There is no migration (W-26). The first count (W-17) moves each
  item's stock onto the sizes × colours counted, at its own cost, and the books see only the count's difference.
- **The warehouse runs an item from its first count.** Until then a bill puts it on our shelf and an item done takes
  it, as before. From then on (stage 2): a bill's pieces wait on the way until the storekeeper counts them in (a
  receipt note); goods may come before their bill (Dr 1300 / Cr 2120 until the bill is matched); what paid orders need
  is reserved, then issued with a note, or shows as «اتصرف بدون إذن» when it was taken without one.
- **Our blanks at printers & workshops** (stage 3): a hand-over slip (WS) moves them from our shelf to the workshop's
  place, still ours; they come back good (the order's pieces, made: used for its item), unused (back on the shelf),
  spoiled or missing (the gap). Management alone decides each gap: the workshop pays (off what we owe it) or our waste.
- **The storekeeper** («أمين المخزن», role `warehouse`) has permissions Management ticks and unticks (W-14). Finance
  keeps the prices and the stock value (W-19); Operations sees quantities (W-24).
- **Zero stock never blocks** (W-21): a warning («مستني الخامة», the «to buy» list), never a refusal.

## 2. Files

### New files (ours)
| File | What |
|---|---|
| `src/warehouse.js` | Pure rules: kinds and modes, a product's sizes × colours (`gridOf`), an item's lines (`linesOf`), places (`placesOf`, `byPlace`, `WAY`/`isWay`), the item as the screens show it (`itemRow`: shelf, reserved, available, at workshops, on the way), saving an item (`cleanItem`, `modesOf`, `relinkBlocked`), notes and their numbers (`addNote`, `nextNo`), the first count (`cleanOpening`, `applyOpening`). |
| `src/wh-receive.js` | Stage 2, receiving: where a bill's pieces wait (`billPlace`), the receipt price, a receipt note (`cleanReceipt`, `applyReceipt`), matching a bill to a note (`matchNote`), a bill cancelled (`unmatchBill`), what the screens show (`receiptView`, `billView`, `toReceive`, `waitingNotes`), a supplier return's place (`returnPlace`), and the books' rule for 2120. |
| `src/wh-issue.js` | Stage 2, stock out: what paid items reserve (`reservations`), «مستني الخامة» (`waitingItems`), issuing (`issueItem`), «اتصرف بدون إذن» (`usedWithoutNote`, `confirmUsed`), bulk issue (`cleanBulk`, `applyBulk`, `BULK_ACCOUNT`), the «to buy» list (`toBuy`, `usualSupplier`). |
| `src/wh-house.js` | Stage 3, our blanks at printers & workshops: hand-overs (`cleanHandover`, `applyHandover`, `cancelHandover`), what came back (`cleanBack`, `applyBack`, `linesLeft`), Management's decision on a gap (`cleanDecision`, `applyDecision`), what counts as given to an item already (`heldFor`, `planLeft`), the lists (`openHandovers`, `waitingGaps`, `handoverView`), a gap's value (`costAt`). |
| `src/warehouse-routes.js` | The routes (§4), mounted by `src/app.js`; its own server messages (`WORDS`, added to `src/i18n.js` MESSAGES when it loads); takes quantities and money out of every answer for a person without the tick; the approval check of the first count; `waitingMap()` for the production list. |
| `test/wh-stock.test.js` | Stock per size × colour and place, transfers, the first count, the books. |
| `test/wh-items.test.js` | Stock items, sizes × colours, codes, modes, warning levels, places, the ticks. |
| `test/wh-routes.test.js` | Stage 1 through the real app: roles, ticks, cover, prices hidden, items, modes, the first count with its approval. |
| `test/wh-receive.test.js` | Stage 2 receiving: on the way, receipt notes, goods before the bill, matching (whole and in part), a bill cancelled, supplier returns, `splitLot`; 1300 = the stock's value at every step. |
| `test/wh-issue.test.js` | Stage 2 stock out: reservations, «مستني الخامة», «to buy», issuing, set back and remade, «اتصرف بدون إذن», bulk issue in the books. |
| `test/wh-out.test.js` | Stage 2 through the real app: receipts and Finance's bill matched, issuing, the production list's flag, bulk, to buy, who may do what, the books. |
| `test/wh-house.test.js` | Stage 3: hand-overs checked and applied (never in the books), an item with a hand-over reserving and taking only the rest, returns in one go or several (good, unused, the gap), a remade item, Management's decision whole or piece by piece (2150 with its statement, 5400), a hand-over cancelled. |
| `test/wh-workshops.test.js` | Stage 3 through the real app: the slip's suggested lines, the Operations cover handing over, not issued again, the return and its photo, done taking nothing more, the gap in «الموافقات» for Management alone, the workshop's statement, a hand-over cancelled, the due-today to-do. |

### Changed files (with care, each change marked `wh:`)
| File | What changed |
|---|---|
| `src/stock.js` | Slots: `variantId` / `placeId` on lots, moves and counts (absent = `''` / `main`); `lotsOf`, `stockOf`, `consume`, `countStock`, `addLot` take a slot; `settleOwed` settles an owed piece only from its own size × colour and place; `voidLots` takes moved pieces with their lot; new `transfer` (stage 2: only one bill's pieces, `billId`, and extra fields on the moved lots); `useForItem` takes each size × colour from its own line and nothing for «الورشة بتوفّره», and (stage 2) works from `planForItem` and takes a `noteId`, (stage 3) a `plan` (what is left once the workshops' pieces are counted) and ignores the good pieces a workshop gave back (`tookFor`); `itemBack` leaves an issued item's pieces issued when it is set back by mistake; `lowStock` looks at our shelf; stage 2 adds `repriceLot`, `familyOf`, `splitLot`. Every older caller (no slot) behaves as before. |
| `src/roles.js` | Role `warehouse` («المخزن»); permissions `wh`, `wh.count`, `wh.waste` and the ticks `wh.*`; `WH_TICKS` (the ticks, their names and where they start); `permsOf(roles, ctx)` reads Management's saved ticks (`db.rolePerms.warehouse`) and the Operations cover (`staff[].extraPerms`); `rolePermsOf`, `permCtx`, `warehouseTicks`; Finance and Operations get their warehouse permissions; the routes of §4. Stage 3: the cover's tick brings hand-overs with it (`COVER_WITH`, W-42). |
| `src/ledger.js` | A `transfer` move is never posted. Stage 2: account 2120 «بضاعة وصلت ولم تصل فاتورتها» (liability, per supplier; kept by the system, so in `AUTO_OPENING`), account 5150 «التغليف المستخدم» (cost; W-22), and a stock move may name its account (`account`: a bulk issue of packaging). Stage 3: a `charge` move (a workshop's gap it pays for) is Dr 2150 with its party / Cr 1300. |
| `src/finance.js` | Stage 3: a workshop's statement lists the gaps charged to it (`kind: 'gap'`, a credit: off what we owe it), in the screen and the CSV («خامات على الورشة»). |
| `src/acct-routes.js`, `public/js/i18n-admin-books.js` | Stage 2: a books line from a warehouse note (`source.type: 'stockNote'`) shows its number and opens the stock item; its name «إذن مخزن» / "Warehouse note". |
| `src/acct-reset.js` | «ابدأ الدفاتر من جديد» wipes `stockNotes` with the stock records; keeps `rolePerms` and `stockNoteNos` (a note number is never given twice). |
| `docs/accounting/glossary.md` | The accounts 2120 and 5150. |
| `public/js/admin-roles.js` | The page's copy of the roles: `warehouse`, the `wh.*` permissions, Finance's and Operations' new ones, the role card's lines. |
| `public/js/i18n-admin-roles.js` | The role's name, its one-line help and its card's lines, Arabic and English. |
| `test/admin-roles.test.js`, `test/acct-reset.test.js` | Their fixed lists now include the new role and `stockNotes`. |

## 3. Data (`store.db`)

| Where | What |
|---|---|
| `materials[]` | Each stock item. New, all optional: `kind` (`blank`/`supply`/`packaging`/`ready`; absent: a blank if a recipe uses it, else a supply), `mode` (`stock`/`perOrder`/`house`; absent: `stock`), `productId` (a blank or ready-made piece linked to a product), `designId` (a ready-made piece's design), `variants: [{ id, colorId, sizeId, mode?, lowAt? }]` (the product's whole grid, saved when the item is saved or first counted; `mode`/`lowAt` only where Management set one). |
| `stockLots[]` | May have `variantId` (a size × colour, `"white\|M"`; absent = `''`, the single line) and `placeId` (absent = `main`; `h-…` a workshop; `w-<partyId>` on the way from a supplier). A lot moved by a transfer: `source: 'transfer'`, `fromLot`, the same `unitCost`, `date`, `billId`; `noteId` (the note that moved it); `receivedIn` (counted in against a bill by that receipt note). Stage 2: a lot counted in with no bill: `source: 'receipt'`, `noteId`, `receipt: { noteId, partyId, price, date, at, afterBill? }`; matched to a bill: `matched: { billId, lotId, date, at }` (`unmatched: […]` once that bill was cancelled); a bill's lot on the way that a note's pieces covered: `matchedOut`; a lot cut in two: `splitFrom`; a lot that stayed when its bill was cancelled: `wasBill`, `wasFromLot`. |
| `stockMoves[]`, `stockCounts[]` | May have `variantId` and `placeId` as lots. A transfer: a move `{ kind: 'transfer', qty, value, from, to, parts, noteId? }`. A first count's counts: `opening: true, noteId`. Stage 2: a use issued with a note: `noteId`; a bulk issue: `kind: 'use'`, `note: 'bulk:printing'` or `'bulk:packing'`, `bulk`, `noteId`, `account` (`5150` for packaging). Stage 3: the good pieces a workshop gave back: `kind: 'use'`, `itemId`, `placeId` (the workshop), `workshop` (its party id), `noteId` (the WR); a gap the workshop pays: `kind: 'charge'`, `partyId`, `noteId`; a gap that is our waste: `kind: 'waste'`, `noteId`. |
| `stockNotes[]` | The warehouse's notes: `{ id, no, type, lines, date, at, by, status, … }`. First count: `type: 'count'`, `opening: true`, lines `{ materialId, variantId, counted, diff, systemBefore?, valueBefore?, valueAfter?, unsplit? }`, `approvedBy?`. Receipt (IN): `partyId`, `billId?`, `note?`, lines `{ materialId, variantId, qty, price, fromBill, early }`. Issue (OUT): `itemId`, `orderNo`, `moveIds`, lines `{ materialId, variantId, qty, owed? }`; confirmed after the item took its materials: `afterUse: true`, `usedAt`. Bulk (BLK): `to`, `note?`, lines `{ materialId, variantId, qty, moveId, owed? }`. Hand-over (WS): `partyId` (`h-…`), `houseId`, `itemId`, `orderNo`, `jobId?`, `due?`, `note?`, lines `{ materialId, variantId, qty, moveId }`, `status` `out`/`back`/`cancelled` (`cancelled: { at, date, by }`). Back from a workshop (WR): `handoverId`, `handoverNo`, `partyId`, `houseId`, `itemId`, `orderNo`, `note?`, lines `{ materialId, variantId, good, spoiled, missing, unused, goodMoveId?, unusedMoveId? }`, `status` `waiting` (a gap) or `done`, `gap: { lines: [{ materialId, variantId, spoiled, missing, cost }], pieces, cost }`, `decision: { date, at, by, lines: [{ materialId, variantId, charged, wasted, chargedCost, wastedCost, chargedMoveId?, wastedMoveId? }], chargedCost, wastedCost }`, `photos: [{ n, at, by }]` (the files in `data/whphotos/<note id>/<n>.jpg`). |
| `stockNoteNos` | The counters: `{ CNT: 2, IN: 5, OUT: 9, BLK: 1, … }`. Never reset. |
| `bills[].matched` | Stage 2: `[{ materialId, qty }]` when Finance matched the bill to a receipt note on entering it. |
| `rolePerms` | `{ warehouse: ['wh.qty', …] }`: Management's ticks for the storekeeper (absent: the starting ticks). |
| `staff[].extraPerms` | `['wh.issue']` on an Operations person Management ticked to issue when the storekeeper is away. |

## 4. Routes (`src/warehouse-routes.js`; permissions in `src/roles.js` `ROUTES`)

| Route | Who | What |
|---|---|---|
| `GET /api/admin/warehouse` | `wh` | The home: `me` (the person's warehouse permissions), `todo` (stage 2: bills to receive, notes waiting for a bill, items to issue, items used without a note, items waiting for stock, lines to buy), kinds, modes, units, places, every stock item with its lines (with what is reserved), the low lines, the first count's state (`opening`), products (to link), parties. |
| `GET /api/admin/warehouse/items/:id` | `wh` | One item: its row, its product's grid, its moves, lots (a lot's bill: with the prices tick only), counts and notes. |
| `POST /api/admin/warehouse/items` | `wh.items` | A new stock item (the material's fields + kind, product, design, mode, variants). Without `wh.prices` its suppliers' prices are not taken (Finance adds them); without `wh.mode` its mode must be «بنخزّنه». |
| `PUT /api/admin/warehouse/items/:id` | `wh.items` | Changes an item; what isn't sent stays. Without `wh.prices` the prices stay as they are; without `wh.mode` the modes must not change (403 `whNoMode`); relinking to another product while it holds stock per size × colour: 409 `whHasStock`. |
| `PUT /api/admin/warehouse/items/:id/modes` | `wh.mode` | The supply mode alone: `{ mode?, variants?: [{ id, mode }] }` (each size × colour with its own mode; one left out follows the item's). |
| `GET /api/admin/warehouse/ticks` | Management | The ticks (on / where they start), the storekeepers, the Operations people for the cover. |
| `PUT /api/admin/warehouse/ticks` | Management | `{ on: [tick ids] }`. Takes effect on the storekeeper's next request (no new sign-in). The activity line names what was ticked and unticked. |
| `PUT /api/admin/warehouse/cover/:staffId` | Management | `{ issue: true/false }` for an Operations person (400 `whCoverRole` otherwise; 403 for a protected Management account). |
| `POST /api/admin/warehouse/opening` | `wh.count` | The first count: `{ lines: [{ materialId, variantId, counted }] }`, every line of each item counted, once per item. A storekeeper with «فرق الجرد محتاج موافقة» ticked: 202, waits for Management (the card lists each item's count and what the system had); anyone else: 200 `{ note }`. The month lock applies. |
| `GET /api/admin/warehouse/receipts` | `wh` | Stage 2: the last 200 receipt notes (each with what still has no bill), the bills with pieces on the way (`toReceive`: billed, on the way, the notes that took from it; no money), the notes waiting for a bill, the parties. |
| `POST /api/admin/warehouse/receipts` | `wh.receive` | Stage 2: a receipt note `{ partyId, billId?, lines: [{ materialId, variantId, qty }], note? }` → 201 `{ note }`. Without `billId` it also needs «يستلم قبل ما الفاتورة تتسجل» (403 `whNoEarly`). Only items already first-counted (400 `whNotOpened`). The month lock applies. |
| `POST /api/admin/warehouse/receipts/:id/match` | `wh.receive` | Stage 2: the note's pieces with no bill matched to `{ billId }` (the same supplier's): `{ note, matched }`; nothing to match: 409 `whNothingToMatch`. 2120 is cleared on the later of the bill's day and the note's (today when that month is locked). |
| `POST /api/admin/bills` (Finance's) | `payables` | Stage 2 (wiring): `receiptId` (optional) matches the new bill to that receipt note of the same supplier (400 `whReceiptGone` otherwise); the answer's `bill.matched` says how many pieces. |
| `GET /api/admin/warehouse/out` | `wh` | Stage 2: the paid items not yet issued, oldest order first (each with what it takes and, when its share isn't on the shelf, `waiting`), the items used without a note, the last 200 issue and bulk notes, where bulk goes. |
| `POST /api/admin/warehouse/issue` | `wh.issue` | Stage 2: `{ itemId }` → 201 `{ note }` (OUT-…). 404 `whItemGone`; 409 `whOrderCancelled`, `whNotPaid`, `whIssued`, `whNothingToIssue`. |
| `POST /api/admin/warehouse/issue/confirm` | `wh.issue` | Stage 2: `{ itemId }`: an item that took its materials without a note, confirmed with an OUT note after the fact; 404 `whNotUsed`. |
| `POST /api/admin/warehouse/bulk` | `wh.bulk` | Stage 2: `{ to: 'printing'\|'packing', lines: [{ materialId, variantId, qty }], note? }` → 201 `{ note }` (BLK-…). |
| `GET /api/admin/warehouse/tobuy` | `wh` | Stage 2: the «to buy» lines (`why`: `perOrder`, `short` or `low`; `need`; the orders; the usual supplier), the same grouped by supplier, and the items' names and lines. |
| `GET /api/admin/queue` (production's) | as before | Stage 2 (wiring): an item waiting for stock carries `waitingStock: [{ materialId, variantId, short }]` («مستني الخامة»). |
| `GET /api/admin/warehouse/workshops` | `wh` | Stage 3: the hand-overs out (the one due first first; `overdue`, `dueToday`), each with its lines (what came back, what is left) and its returns; the gaps waiting for Management; the last 200 WS and WR notes; what each printer & workshop holds of ours now (`places`). The home's `todo` adds `workshopsDue` and `gapsWaiting`. |
| `GET /api/admin/warehouse/handover/plan?itemId=&jobId=` | `wh` | Stage 3: the slip's suggested lines for an item (or its work plan's job: its part's pieces, never more than the item still takes): what it still takes from our shelf, each with its name, product code and what the shelf holds; the workshop the job is at and the day agreed. 400 `whJob`. |
| `POST /api/admin/warehouse/handovers` | `wh.workshop` | Stage 3: `{ itemId, jobId?, houseId, due?, lines: [{ materialId, variantId, qty }], note? }` → 201 `{ note }` (WS-…). The item: a paid order's, not cancelled (404 `whItemGone`, 409 `whOrderCancelled`, `whNotPaid`). 400 `whHandoverHouse`, `whHandoverEmpty`, `whNotOpened`, `whHouseBrings`, `whNotOnShelf` (`{ name, have }`), `whVariant`, `badQty`, `badDate`. `due` absent: the day agreed when the job was sent to that workshop. The month lock applies. |
| `POST /api/admin/warehouse/handovers/:id/cancel` | `wh.workshop` | Stage 3: a hand-over made by mistake, before anything came back: its pieces back on our shelf. 404 `whHandoverGone`; 409 `whHandoverCancelled`, `whHandoverBack`. |
| `POST /api/admin/warehouse/handovers/:id/back` | `wh.workshop` | Stage 3: `{ lines: [{ materialId, variantId, good, spoiled, missing, unused }], note? }` → 201 `{ note (WR-…), handover }`. 400 `whBackEmpty`, `whBackTooMany` (`{ name, left }`), `whVariant`, `badQty`; 409 `whHandoverCancelled`. |
| `GET /api/admin/warehouse/gaps` | `approvals` (Management) | Stage 3: the workshops' gaps waiting (each with its hand-over's lines, its value, its photos) and the latest 50 decided: the card in «الموافقات». |
| `POST /api/admin/warehouse/gaps/:id` | `approvals` (Management) | Stage 3: Management's decision `{ pays: 'house'\|'waste' }` or `{ lines: [{ materialId, variantId, house, waste }] }` (each line's spoiled + missing shared out) → `{ note }`. 404 `whGapGone`; 409 `whGapDecided`; 400 `whGapLines`. |
| `POST /api/admin/warehouse/notes/:id/photos` | `wh`, and `wh.workshop` for a return (`wh.waste` for a waste note, stage 4) | Stage 3: an image (the request's body, up to 15 MB) → 201 `{ photos }`: kept as a JPEG of at most 1600 px; six at most (429 `whTooManyPhotos`); on another kind of note 400 `whPhotoNote`. |
| `GET /api/admin/warehouse/notes/:id/photos/:n` | `wh` | Stage 3: the photo. |

**What a person sees:** every answer passes through `view()`: without `wh.prices` the money keys (`value`, `stockValue`,
`suppliers`, `unitCost`, `cost`, `price`, …) are taken out; without `wh.qty` the quantities (`shelf`, `available`,
`reserved`, `atWorkshops`, `onTheWay`, `counted`, `diff`, `noBill`, `need`, stage 3's `good`, `spoiled`, `missing`,
`unused`, `pieces`, `charged`, `wasted`, …; stage 3's money: `chargedCost`, `wastedCost`, a gap's `cost`, a place's
`value`). The adminGate's own amount rule does not
apply to these routes (their permissions are not in its list): the warehouse's ticks decide. A bill on the warehouse's
lists carries no amount at all.

## 5. The rules

### Stock per size × colour and place (`src/stock.js`)
- A **slot** is `{ variantId, placeId }`; in a filter, `variantId: undefined` = any size × colour, `placeId:
  undefined` = any place. `stockOf(db, id)` with no slot = everything (every place: all of it is ours, in 1300);
  `consume` always takes from one place (ours unless named) and from the size × colour named (any, oldest first,
  when none is: an older caller, a gift extra, a supplier return).
- A piece used with none in its slot is **owed** at the zero-stock price and put right by the next lot **of that
  slot** (a black L never settles a white M). A move that named no size × colour settles from any.
- **Transfer** (`stock.transfer`): pieces move between slots lot by lot, oldest first; each lot taken from is split,
  the moved part becoming a lot of its own with the same price, day, bill (`fromLot` names its parent). Only what is
  there moves. No entry in the books. A cancelled bill or a count taken back voids the moved parts too.
- **An item done** (`useForItem`, from `planForItem`): a stock item with sizes × colours gives each of the item's sizes
  and colours from its own line (an item of several sizes shares its pieces between them); a size × colour the stock
  item doesn't list takes its single line; a line «الورشة بتوفّره» takes nothing. Already issued: nothing more.
- **A lot's price changed** (`repriceLot`): the pieces already used from it are put right to the new price, as owed
  pieces are. `familyOf` is a lot and everything moved on from it; `splitLot` cuts a lot's last pieces off into a lot
  of their own (from what is left, then its newest uses, then what was moved on), with no change in value.

### Stock items (`src/warehouse.js`)
- An item's **lines**: one per size × colour of its product (the product's grid, so a colour added to the product
  shows at once), each with its mode and warning level (its own, else the item's); a line no longer on the product
  that still holds stock is shown (`gone`); an item with no product has one line, `''`.
- Each line: on our shelf, reserved, available (shelf − reserved), at workshops, on the way.
- A line is **low** («قرب يخلص») when its mode is «بنخزّنه», it has a warning level, and what is available is at or
  under it.
- Stock still on the single line of an item that has sizes × colours shows as its own line («لسه ماتقسمش», `unsplit`)
  until the first count.

### The first count (W-17; `applyOpening`)
For each item: (1) pieces owed on the single line are put right first from what was found; (2) the single line's
stock moves to the sizes × colours counted, oldest first, at its own cost (transfers); (3) each size × colour is
counted as any count is (a shortage is waste at first-in-first-out cost, Dr 5400 / Cr 1300; a surplus comes in at the
zero-stock price, Dr 1300 / Cr 5400); (4) what is left on the single line is counted as 0. So the books see the item's
one difference and nothing else, and 1300 = the stock value (tested on a busy month). One note `CNT-…` for the whole
count. Each item once. **From then on the warehouse runs the item** (stage 2's receiving applies to it).

### The ticks (W-14) and the cover (W-15) (`src/roles.js`)
- The storekeeper's permissions = `wh`, `wh.count`, `wh.waste` + Management's ticks (`db.rolePerms.warehouse`, else
  where they start: `WH_TICKS[].start`, plan §3.6).
- Two ticks are **flags**, not permissions: «فرق الجرد محتاج موافقة» (`wh.countNeedsOk`) and «الهالك محتاج موافقة»
  (`wh.wasteNeedsOk`): when on, the storekeeper's count differences (stage 1: the first count) and waste wait for
  Management. Management never holds them.
- `staff[].extraPerms = ['wh.issue']` counts only on a person with the Operations role, and only `wh.issue`.
- Everyone's permissions are worked out on every request from the data, so a change of ticks or cover needs no new
  sign-in; an approval waiting is re-checked against the person's permissions when Management approves it.

### Receiving (stage 2; `src/wh-receive.js`; W-32 to W-36)
- **A bill for an item the warehouse runs** puts its pieces **on the way** (`w-<partyId>`, at the bill's price, in
  1300 as the bill posts). They are not on our shelf, never used for an order, and the bill is on the warehouse's «to
  receive» list. An item not run yet: on our shelf, as before.
- **A receipt note against a bill** moves what is counted from that bill's pieces on the way to the sizes × colours
  counted (a transfer: no entry). Counted fewer: the rest stays on the way (the bill stays on the list: «ناقص عن
  الفاتورة»); a second note can take it, or Finance enters a supplier return (taken from what is on the way). Counted
  more: the extra comes in with no bill.
- **Goods with no bill** (a note with no bill, or the extra): a lot of their own at the **receipt price** (the
  supplier's listed price for the item, else the zero-stock price), posted **Dr 1300 / Cr 2120** (the supplier) on the
  note's day. Pieces can be used and moved meanwhile.
- **Matching** (Finance on the bill, `receiptId`; or the storekeeper from the note): for each item on the bill, its
  pieces on the way cover the note's pieces with no bill, oldest first; a lot covered only in part is cut. Each piece
  covered is put right to the bill's price (with the pieces already used or moved from it), leaves the bill's pieces on
  the way, and 2120 is cleared at the receipt price (**Dr 2120 / Cr 1300**) on the later of the two days. So 1300
  holds the bill's amount, as it would with no note.
- **A bill cancelled**: pieces matched to it go back to having no bill (receipt price, 2120 again); pieces counted in
  against it become pieces with no bill of their own (the note's receipt price, `receipt.afterBill`); its pieces still
  on the way leave with it. Nothing on the shelf moves.
- Always: **1300 = the stock's value**; 2120 = what came in with no bill (tested at every step, `test/wh-receive.test.js`).

### Stock out (stage 2; `src/wh-issue.js`; W-37 to W-41)
- **Reserved**: every paid, not cancelled order's item that is waiting or printing and has taken nothing holds what
  its product's recipe takes (`planForItem`), per size × colour; a line «الورشة بتوفّره» holds nothing. Worked out on
  each request from the orders. **Available = on our shelf − reserved.**
- **«مستني الخامة»**: the shelf goes to the oldest orders first; an item whose share isn't on our shelf waits
  (`waitingItems`). Shown on the warehouse's list and on the production card (`waitingStock`); never a block.
- **Issue** (OUT): the storekeeper (or the Operations cover) issues an item: the same moves as when it is done, now,
  with a note in their name; the item then takes nothing more when it is done. Set back by mistake: it stays issued;
  remade (with a reason): the first pieces are waste and the item takes again when done.
- **«اتصرف بدون إذن»**: an item that took its materials when it was done with nothing issued, for an item the
  warehouse runs, since it started running it. The storekeeper confirms it (an OUT note after the fact).
- **Bulk issue** (BLK): printing supplies and packaging handed to the printing room or the packing table are used at
  once, first in first out (owed when there is none): Dr 5100 / Cr 1300; packaging Dr 5150 «التغليف المستخدم» (W-22,
  `BULK_ACCOUNT`).
- **To buy**: every line bought per order that paid orders need beyond the shelf (`perOrder`), every stocked line short
  for paid orders (`short`) or at or under its warning level (`low`); with the orders and the usual supplier (the
  newest bill's, else the cheapest listed). Ordering happens outside the system.

### Our blanks at printers & workshops (stage 3; `src/wh-house.js`; W-42 to W-47)
- **Hand-over** (WS): for one paid order's item (and the job of its work plan), from the job's send panel, by the
  storekeeper (tick «يسلّم للورش ويستلم منها»), Management, or the Operations cover (W-42). Each line is a transfer
  from our shelf to the workshop's place (`h-<houseId>`): at cost, never in the books. Only what our shelf holds
  (W-43). Due back: the day typed, else the day agreed when the job was sent to that workshop.
- **An item with a hand-over** (W-44): what is still at a workshop for it, and the good pieces a workshop gave back for
  it, count as given (`heldFor`). It reserves, is issued and takes when it is done only the rest (`planLeft`, used by
  `reservations`, `issueItem` and the item-done step); fully handed over, issuing says `whHandedOver`. Remade (its
  first pieces spoiled), the good pieces become waste and the item takes again.
- **Back** (WR, W-45): against a hand-over, in one go or several, never more than is still out. Good: used for its
  item there and then, from the workshop's place (`kind: 'use'`, `workshop`), through 1320 until the order ships, as
  any item's materials. Unused (spares): back on our shelf. Spoiled and missing: the gap, left at the workshop's place,
  `status: 'waiting'`, valued at the pieces' cost (first in, first out at that place). The hand-over is `back` once
  nothing of it is out. A hand-over made by mistake is cancelled before anything came back.
- **The gap** (W-46): Management's alone (`approvals`; no tick changes it), in «الموافقات» as a card of its own (not a
  held request: the choice is his to make, not a change to approve as asked). The whole gap at once, or each line's
  pieces shared between the two: the workshop pays (a `charge` move: Dr 2150 with its party / Cr 1300; a credit line on
  its statement, off what we owe it) or our waste (Dr 5400 / Cr 1300).
- **Photos** (W-47): on a return (the spoiled pieces), six at most, JPEG; the same route takes a waste note's (stage 4).

## 6. The wiring in shared files (`// wh:`; for the main chat to review)

### `src/app.js` (stage 1)
| Where | What |
|---|---|
| top, after `acctRoutes` | `require('./warehouse-routes')`, `require('./warehouse')`. |
| `whoOf` | `roles.permsOf(rs, roles.permCtx(store.db, u))`: the ticks and the cover in every request's permissions. |
| `adminGate`, an approved change run again | the same, for the person who asked. |
| `GET /api/admin/staff` | each role's permissions with `roles.rolePermsOf(id, store.db.rolePerms)` (the storekeeper's saved ticks). |
| `PATCH /api/admin/staff/:id` | the waiting changes a person's new roles can't make: with their ticks and cover. |
| `POST /api/admin/approvals/:id/approve` | the person's permissions now: with their ticks and cover. |
| after the books' mount (`acct`) | `warehouseRoutes.mount(app, { … })` and `Object.assign(APPROVAL_CHECKS, whRoutes.approvalChecks)`. |
| `saveMaterial` (Finance's older screen) | keeps the warehouse's fields (`warehouse.keepOf(cur)`), which that screen doesn't send. |

### `src/app.js` (stage 2)
| Where | What |
|---|---|
| top | `require('./wh-receive')` (as `whIn`; its book rule is added when it loads). |
| the mount | three more deps: `orders`, `waitsForPayment`, `useArgsOf: whUseArgs`. |
| `whUseArgs(o, it)` (new, before `GET /api/admin/queue`) | what an item takes (pieces with packs, printed sides, printed at a house), moved unchanged out of the item-done step so the warehouse reserves and issues exactly what the item takes. |
| the item-done step (`PATCH /api/admin/items/:itemId`, `printed`) | `stock.useForItem(…, { ...whUseArgs(o, it), … })`: the same as before; an item already issued takes nothing more. |
| `GET /api/admin/queue` | `waitingStock` on an item whose share of the shelf isn't there (`whRoutes.waitingMap()`). |
| `saveBill` | a bill line's lot goes to `whIn.billPlace(…)` (on the way for an item the warehouse runs); `receiptId` matches the bill to that receipt note (`whIn.matchNote`), refused when it isn't the supplier's. |
| `saveReturn` | a supplier return takes from that supplier's pieces on the way when they hold enough (`whIn.returnPlace`). |
| `DELETE /api/admin/bills/:id` | `whIn.unmatchBill` before `stock.voidBillLots`: what was counted in stays on the shelf with no bill. |

### `src/app.js` (stage 3)
| Where | What |
|---|---|
| top | `require('./wh-house')` (as `whHouse`). |
| `whJobArgs(o, it, jobId)` (new, after `whUseArgs`) | a work plan's job: its part's pieces as an item of their own (`plans.partLines`) and what they take, for the hand-over slip of that job. |
| the mount | three more deps: `jobArgsOf: whJobArgs`, `dataDir` (the notes' photos), `sharp`. |
| the item-done step | `plan: whHouse.planLeft(…)`: an item takes only what was not handed over to a workshop for it or given back made. |

### `public/js/admin.js`
Nothing yet: the «المخزن» menu item and screens come after Management's yes on the pictures.

## 7. Known points for the main chat
- Prices put right after the fact (an owed piece settled, a bill matched to a note) change the cost of pieces already
  used, on the day they were used, as the stock rules already did for owed pieces (owner's decision of 29 Nov,
  `src/stock.js` top). A locked month is changed only by that.
- The older «الحسابات» profit report (`src/accounting.js`) counts an order's materials from its item's moves; bulk
  issues (supplies, packaging) are in the books (5100 / 5150), not in that older report, as stocked supplies never
  were before. A workshop's gap it pays for is not a loss there (its waste is).
- Finance's older material history (`public/js/admin-finance.js` `matHistory`) shows any move that isn't waste or a
  supplier return as «used»: transfers (stage 1–3) and a workshop's `charge` too. That screen moves into «المخزن»
  (W-19), whose item screen lists every move by its kind; until then the stage 1 screens put `matHistory` right.
- «ابدأ الدفاتر من جديد» wipes the notes; the photos of returns stay in `data/whphotos/` (a few files, nothing reads them).
- A job sent to a workshop without a hand-over slip still works as before: the item takes its blanks from our shelf
  when it is done (and shows as «اتصرف بدون إذن»).

## 8. Tests
`node --test test/wh-*.test.js` (with the full `npm test`). What each proves is in its first lines and test names;
`stages.md` lists them per stage.
