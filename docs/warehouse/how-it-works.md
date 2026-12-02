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
- **Where stock is** is now a size × colour at a place: our warehouse (`main`) or a printer or workshop holding our
  goods (its party id, `h-…`). Pieces at a workshop are still ours (account 1300) but not on our shelf.
- **Nothing old changes.** A lot, move or count from before has no size × colour and no place: it reads as the single
  line (`''`) in our warehouse, exactly as before. There is no migration (W-26). The first count (W-17) moves each
  item's stock onto the sizes × colours counted, at its own cost, and the books see only the count's difference.
- **The storekeeper** («أمين المخزن», role `warehouse`) has permissions Management ticks and unticks (W-14). Finance
  keeps the prices and the stock value (W-19); Operations sees quantities (W-24).
- **Zero stock never blocks** (W-21): a warning, never a refusal.

## 2. Files

### New files (ours)
| File | What |
|---|---|
| `src/warehouse.js` | Pure rules: kinds and modes, a product's sizes × colours (`gridOf`), an item's lines (`linesOf`), places (`placesOf`, `byPlace`), the item as the screens show it (`itemRow`), saving an item (`cleanItem`, `modesOf`, `relinkBlocked`), notes and their numbers (`addNote`, `nextNo`), the first count (`cleanOpening`, `applyOpening`). |
| `src/warehouse-routes.js` | The routes (§4), mounted by `src/app.js`; its own server messages (`WORDS`, added to `src/i18n.js` MESSAGES when it loads); takes quantities and money out of every answer for a person without the tick; the approval check of the first count. |
| `test/wh-stock.test.js` | Stock per size × colour and place, transfers, the first count, the books. |
| `test/wh-items.test.js` | Stock items, sizes × colours, codes, modes, warning levels, places, the ticks. |
| `test/wh-routes.test.js` | Everything through the real app: roles, ticks, cover, prices hidden, items, modes, the first count with its approval. |

### Changed files (with care, each change marked `wh:`)
| File | What changed |
|---|---|
| `src/stock.js` | Slots: `variantId` / `placeId` on lots, moves and counts (absent = `''` / `main`); `lotsOf`, `stockOf`, `consume`, `countStock`, `addLot` take a slot; `settleOwed` settles an owed piece only from its own size × colour and place; `voidLots` takes moved pieces with their lot; new `transfer`; `useForItem` takes each size × colour from its own line and nothing for «الورشة بتوفّره»; `lowStock` looks at our shelf. Every older caller (no slot) behaves as before. |
| `src/roles.js` | Role `warehouse` («المخزن»); permissions `wh`, `wh.count`, `wh.waste` and the ticks `wh.*`; `WH_TICKS` (the ticks, their names and where they start); `permsOf(roles, ctx)` reads Management's saved ticks (`db.rolePerms.warehouse`) and the Operations cover (`staff[].extraPerms`); `rolePermsOf`, `permCtx`, `warehouseTicks`; Finance and Operations get their warehouse permissions; the routes of §4. |
| `src/ledger.js` | A `transfer` move is never posted (it has a `value`, never a `cost`, and is skipped by name too). |
| `src/acct-reset.js` | «ابدأ الدفاتر من جديد» wipes `stockNotes` with the stock records; keeps `rolePerms` and `stockNoteNos` (a note number is never given twice). |
| `public/js/admin-roles.js` | The page's copy of the roles: `warehouse`, the `wh.*` permissions, Finance's and Operations' new ones, the role card's lines. |
| `public/js/i18n-admin-roles.js` | The role's name, its one-line help and its card's lines, Arabic and English. |
| `test/admin-roles.test.js`, `test/acct-reset.test.js` | Their fixed lists now include the new role and `stockNotes`. |

## 3. Data (`store.db`)

| Where | What |
|---|---|
| `materials[]` | Each stock item. New, all optional: `kind` (`blank`/`supply`/`packaging`/`ready`; absent: a blank if a recipe uses it, else a supply), `mode` (`stock`/`perOrder`/`house`; absent: `stock`), `productId` (a blank or ready-made piece linked to a product), `designId` (a ready-made piece's design), `variants: [{ id, colorId, sizeId, mode?, lowAt? }]` (the product's whole grid, saved when the item is saved or first counted; `mode`/`lowAt` only where Management set one). |
| `stockLots[]`, `stockMoves[]`, `stockCounts[]` | May have `variantId` (a size × colour, `"white\|M"`; absent = `''`, the single line) and `placeId` (absent = `main`). A lot moved by a transfer: `source: 'transfer'`, `fromLot`, the same `unitCost`, `date`, `billId`. A transfer: a move `{ kind: 'transfer', qty, value, from, to, parts, noteId? }`. A first count's counts: `opening: true, noteId`. |
| `stockNotes[]` | The warehouse's notes: `{ id, no, type, lines, date, at, by, status, opening?, approvedBy? }`. Stage 1 writes the first count's (`type: 'count'`, `opening: true`, lines `{ materialId, variantId, counted, diff, systemBefore?, valueBefore?, valueAfter?, unsplit? }`). |
| `stockNoteNos` | The counters: `{ CNT: 2, … }`. Never reset. |
| `rolePerms` | `{ warehouse: ['wh.qty', …] }`: Management's ticks for the storekeeper (absent: the starting ticks). |
| `staff[].extraPerms` | `['wh.issue']` on an Operations person Management ticked to issue when the storekeeper is away. |

## 4. Routes (`src/warehouse-routes.js`; permissions in `src/roles.js` `ROUTES`)

| Route | Who | What |
|---|---|---|
| `GET /api/admin/warehouse` | `wh` | The home: `me` (the person's warehouse permissions), kinds, modes, units, places, every stock item with its lines, the low lines, the first count's state (`opening`: opened, to count, its notes), products (to link), parties. |
| `GET /api/admin/warehouse/items/:id` | `wh` | One item: its row, its product's grid, its moves, lots (a lot's bill: with the prices tick only), counts and notes. |
| `POST /api/admin/warehouse/items` | `wh.items` | A new stock item (the material's fields + kind, product, design, mode, variants). Without `wh.prices` its suppliers' prices are not taken (Finance adds them); without `wh.mode` its mode must be «بنخزّنه». |
| `PUT /api/admin/warehouse/items/:id` | `wh.items` | Changes an item; what isn't sent stays. Without `wh.prices` the prices stay as they are; without `wh.mode` the modes must not change (403 `whNoMode`); relinking to another product while it holds stock per size × colour: 409 `whHasStock`. |
| `PUT /api/admin/warehouse/items/:id/modes` | `wh.mode` | The supply mode alone: `{ mode?, variants?: [{ id, mode }] }` (each size × colour with its own mode; one left out follows the item's). |
| `GET /api/admin/warehouse/ticks` | Management | The ticks (on / where they start), the storekeepers, the Operations people for the cover. |
| `PUT /api/admin/warehouse/ticks` | Management | `{ on: [tick ids] }`. Takes effect on the storekeeper's next request (no new sign-in). The activity line names what was ticked and unticked. |
| `PUT /api/admin/warehouse/cover/:staffId` | Management | `{ issue: true/false }` for an Operations person (400 `whCoverRole` otherwise; 403 for a protected Management account). |
| `POST /api/admin/warehouse/opening` | `wh.count` | The first count: `{ lines: [{ materialId, variantId, counted }] }`, every line of each item counted, once per item. A storekeeper with «فرق الجرد محتاج موافقة» ticked: 202, waits for Management (the card lists each item's count and what the system had); anyone else: 200 `{ note }`. The month lock applies. |

**What a person sees:** every answer passes through `view()`: without `wh.prices` the money keys (`value`, `stockValue`,
`suppliers`, `unitCost`, `cost`, …) are taken out; without `wh.qty` the quantities (`shelf`, `available`, `reserved`,
`atWorkshops`, `counted`, `diff`, …). The adminGate's own amount rule does not apply to these routes (their
permissions are not in its list): the warehouse's ticks decide.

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
- **An item done** (`useForItem`): a stock item with sizes × colours gives each of the item's sizes and colours from
  its own line (an item of several sizes shares its pieces between them); a size × colour the stock item doesn't list
  takes its single line; a line «الورشة بتوفّره» takes nothing.

### Stock items (`src/warehouse.js`)
- An item's **lines**: one per size × colour of its product (the product's grid, so a colour added to the product
  shows at once), each with its mode and warning level (its own, else the item's); a line no longer on the product
  that still holds stock is shown (`gone`); an item with no product has one line, `''`.
- A line is **low** («قرب يخلص») when its mode is «بنخزّنه», it has a warning level, and what is available (on our
  shelf − reserved) is at or under it. Reserved is filled in by stage 2 (0 until then).
- Stock still on the single line of an item that has sizes × colours shows as its own line («لسه ماتقسمش», `unsplit`)
  until the first count.

### The first count (W-17; `applyOpening`)
For each item: (1) pieces owed on the single line are put right first from what was found; (2) the single line's
stock moves to the sizes × colours counted, oldest first, at its own cost (transfers); (3) each size × colour is
counted as any count is (a shortage is waste at first-in-first-out cost, Dr 5400 / Cr 1300; a surplus comes in at the
zero-stock price, Dr 1300 / Cr 5400); (4) what is left on the single line is counted as 0. So the books see the item's
one difference and nothing else, and 1300 = the stock value (tested on a busy month). One note `CNT-…` for the whole
count. Each item once.

### The ticks (W-14) and the cover (W-15) (`src/roles.js`)
- The storekeeper's permissions = `wh`, `wh.count`, `wh.waste` + Management's ticks (`db.rolePerms.warehouse`, else
  where they start: `WH_TICKS[].start`, plan §3.6).
- Two ticks are **flags**, not permissions: «فرق الجرد محتاج موافقة» (`wh.countNeedsOk`) and «الهالك محتاج موافقة»
  (`wh.wasteNeedsOk`): when on, the storekeeper's count differences (stage 1: the first count) and waste wait for
  Management. Management never holds them.
- `staff[].extraPerms = ['wh.issue']` counts only on a person with the Operations role, and only `wh.issue`.
- Everyone's permissions are worked out on every request from the data, so a change of ticks or cover needs no new
  sign-in; an approval waiting is re-checked against the person's permissions when Management approves it.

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

### `public/js/admin.js`
Nothing yet: the «المخزن» menu item and screens come after Management's yes on the pictures (stage 1 screens).

## 7. Tests
`node --test test/wh-*.test.js` (with the full `npm test`). What each proves is in its first lines and test names;
`stages.md` lists them per stage.
