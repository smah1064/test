# «المخزن» The warehouse: how it works

For whoever changes this code next. The plan is `README.md` (Management's decisions of 2 Dec 2026, issue #202); every
choice made while building it, with its reason, is in `decisions.md` (W-1…); the words in both languages are in
`glossary.md`; what each stage did is in `stages.md`. Kept up to date at every stage.

## 1. The big picture

- The stock itself was already there (Finance's «الخامات والمخزون», 29 Nov 2026): materials, lots bought on bills,
  first in first out, pieces used with none in stock still taken ("owed") and put right by the next bill, counts and
  waste, a recipe per product taken when an item is done. **The warehouse builds on it; it does not start again.**
- **Stock items** («أصناف») are those same materials, with a few new fields: a kind (W-95: blank «خامة سادة»,
  production supplies «مستلزمات إنتاج» or packaging «تغليف»; saved with every item, never guessed), a supply mode (we stock it / bought per order / the workshop brings it) and, for a blank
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
  spoiled or missing (the gap). The printer or workshop pays the gap (off what we owe it) by default; Management alone can make it our waste (W-93).
- **The storekeeper** («أمين المخزن», role `warehouse`) has permissions Management ticks and unticks (W-14). Finance
  keeps the prices and the stock value (W-19); Operations sees quantities (W-24).
- **Zero stock never blocks** (W-21): a warning («مستني الخامة السادة», the «to buy» list), never a refusal.
- **Blanks and production supplies are two things** (W-95, the owner's rule of 3 Dec 2026): a product's recipe takes
  blanks only; production supplies go to a printer or workshop by name, spent that day on its work; packaging is for our
  own packing. A ready-made piece is only a customer's return Management kept (no stock jobs). See §11.

## 2. Files

### New files (ours)
| File | What |
|---|---|
| `src/warehouse.js` | Pure rules: kinds and modes, a product's sizes × colours (`gridOf`), an item's lines (`linesOf`), places (`placesOf`, `byPlace`, `WAY`/`isWay`), the item as the screens show it (`itemRow`: shelf, reserved, available, at workshops, on the way), saving an item (`cleanItem`, `modesOf`, `relinkBlocked`), notes and their numbers (`addNote`, `nextNo`), the first count (`cleanOpening`, `applyOpening`). |
| `src/wh-receive.js` | Stage 2, receiving: where a bill's pieces wait (`billPlace`), the receipt price, a receipt note (`cleanReceipt`, `applyReceipt`), matching a bill to a note (`matchNote`), a bill cancelled (`unmatchBill`), what the screens show (`receiptView`, `billView`, `toReceive`, `waitingNotes`), a supplier return's place (`returnPlace`), and the books' rule for 2120. W-76: a bill's difference for the books' «مستني منك» (`billGaps`) and «المورد هيبعت الباقي» (`cleanWait`, `applyWait`). |
| `src/wh-issue.js` | Stage 2, stock out: what paid items reserve (`reservations`), «مستني الخامة السادة» (`waitingItems`), issuing (`issueItem`), «اتصرف بدون إذن» (`usedWithoutNote`, `confirmUsed`), bulk issue (W-95: `cleanBulk`, `applyBulk` to a printer or workshop or our packing; `givenTo`, `suppliesOut`, `cleanBulkBack`, `applyBulkBack` for what a house gives back, and the books' rule for it; `BULK_ACCOUNT`), the «to buy» list (`toBuy`, `usualSupplier`). |
| `src/wh-noslip.js` | Done with no slip (W-96): the jobs that went to a printer or workshop and took blanks with no slip (`list`), the shelf right after (`shelfAfter`), «أكّد» (`confirm`), «مش من رفنا» (`notOurs`). Tests: `test/wh-noslip*.test.js`, `test/wh-ui-noslip.test.js`, `test/e2e/wh-noslip.e2e.js`. |
| `src/wh-house.js` | Stage 3, our blanks at printers & workshops: hand-overs (`cleanHandover`, `applyHandover`, `cancelHandover`), what came back (`cleanBack`, `applyBack`, `linesLeft`), Management's decision on a gap (`cleanDecision`, `applyDecision`), what counts as given to an item already (`heldFor`, `planLeft`), the lists (`openHandovers`, `waitingGaps`, `handoverView`), a gap's value (`costAt`). |
| `src/wh-control.js` | Stage 4, control: counts (`countableLines`, `spotPick`, `monthCount`, `startCount`, `saveCount`, `decideCount`, `countView`, `waitingCounts`, `weekOf`), waste (`cleanWaste`, `applyWaste`, `decideWaste`, `waitingWaste`), customer returns (`returnable`, `cleanReturn`, `applyReturn`, and the books' rule for a return to stock), ready-made pieces (`readyFor`, `useReady`). |
| `src/wh-labels.js` | Stage 5, QR labels: what a label's QR holds (`qrText`, `readQr`), labels for stock items or a receipt note (`labelsFor`), a scan, a code or a name looked up (`lookup`, with `fold` for Arabic). |
| `src/wh-reports.js` | Stage 6, reports: the stock's value (`stockValue`), one item's moves (`movesOf`), losses per workshop (`houseLosses`), slow-moving lines (`slowLines`), the month-end count sheet (`countSheet`), a period asked (`periodOf`). |
| `src/warehouse-routes.js` | The routes (§4), mounted by `src/app.js`; its own server messages (`WORDS`, added to `src/i18n.js` MESSAGES when it loads); takes quantities and money out of every answer for a person without the tick; the approval check of the first count; `waitingMap()` for the production list. |
| `test/wh-stock.test.js` | Stock per size × colour and place, transfers, the first count, the books. |
| `test/wh-items.test.js` | Stock items, sizes × colours, codes, modes, warning levels, places, the ticks. |
| `test/wh-routes.test.js` | Stage 1 through the real app: roles, ticks, cover, prices hidden, items, modes, the first count with its approval. |
| `test/wh-receive.test.js` | Stage 2 receiving: on the way, receipt notes, goods before the bill, matching (whole and in part), a bill cancelled, supplier returns, `splitLot`; 1300 = the stock's value at every step. W-76: a bill's difference (short, over, decided, ended). |
| `test/wh-billgaps.test.js` | W-76 through the routes: the books' «مستني منك» lines for Finance and Management (not the storekeeper), «المورد هيبعت الباقي». |
| `test/wh-issue.test.js` | Stage 2 stock out: reservations, «مستني الخامة», «to buy», issuing, set back and remade, «اتصرف بدون إذن», bulk issue in the books. |
| `test/wh-out.test.js` | Stage 2 through the real app: receipts and Finance's bill matched, issuing, the production list's flag, bulk, to buy, who may do what, the books. |
| `test/wh-house.test.js` | Stage 3: hand-overs checked and applied (never in the books), an item with a hand-over reserving and taking only the rest, returns in one go or several (good, unused, the gap), a remade item, Management's decision whole or piece by piece (2150 with its statement, 5400), a hand-over cancelled. |
| `test/wh-control.test.js` | Stage 4: ISO weeks; what a count covers; the month's, the week's and chosen counts; blind; a difference at once or waiting (approve, count again, reject) and the books; waste at once or once decided; a customer return (only once shipped, only what was used, at its own cost: 1300 / 5100); a ready-made piece. |
| `test/wh-control-routes.test.js` | Stage 4 through the real app: the storekeeper's blind count waiting for Management (his alone), Management's own count at once, waste with its photo waiting, a customer return once the order is cancelled, no ready-made piece for a customer's own design, the home's to-dos, the activity lines, 1300 = the stock's value. |
| `test/wh-reports.test.js` | Stages 5 and 6: a label's QR read back, labels for items and for a receipt note, a scan, a code and a name looked up; the stock's value (= 1300), one item's moves (its end = the stock), losses per workshop, slow-moving lines, the count sheet. |
| `test/wh-reports-routes.test.js` | Stages 5 and 6 through the real app: labels and a scan for the storekeeper, the stock's value only with the prices tick, the reports with prices taken out. |
| `test/wh-workshops.test.js` | Stage 3 through the real app: the slip's suggested lines, the Operations cover handing over, not issued again, the return and its photo, done taking nothing more, the gap in «الموافقات» for Management alone, the workshop's statement, a hand-over cancelled, the due-today to-do. |

### The screens' files (ours; section 9)
| File | What |
|---|---|
| `public/js/admin-warehouse.js` | The core: the «المخزن» tab, the row of parts with their numbers, «الرئيسية», the shared `kit` (server, words, numbers, tags, the scan sheet, printing, WhatsApp, the home's data), `register(id, part)`. |
| `public/js/admin-warehouse-items.js` | «الأصناف»: the list, one item (the four numbers, the size × colour grid, the supply mode and its editor, its moves), the new / edit form (picture wh-2). |
| `public/js/admin-warehouse-in.js` | «استلام»: the receipt note, the bill match, notes waiting for a bill, the bills still to receive, the latest notes; «مرتجع من عميل» (picture wh-3). |
| `public/js/admin-warehouse-buy.js` | «قائمة الشراء» (picture wh-7). |
| `public/js/admin-warehouse-out.js` | «صرف»: the cards, the issue note (several orders), «اتصرف بدون إذن», bulk issue; and the production card's line (`window.AdminWarehouseOut`; picture wh-4). |
| `public/js/admin-warehouse-noslip.js` | Done with no slip (picture ni-w2, W-96): the home's to-do row and card with «أكّد» and «مش من رفنا», a stock item's moves «من غير إيصال» (`window.AdminWarehouseNoSlip`); words `js/i18n-admin-warehouse-noslip.js`, styles `css/admin-warehouse-noslip.css`. |
| `public/js/admin-warehouse-ws.js` | «المطابع والورش»: ours at each printer & workshop, the hand-over slip, what came back (picture wh-5); `AdminWarehouseWs.handover()` for the job's send form. |
| `public/js/admin-warehouse-count.js` | «جرد»: the counts (blind), the first count, waste (picture wh-6). |
| `public/js/admin-warehouse-decide.js` | Management's cards (count difference, workshop gap, waste) in «الموافقات» and «جرد». |
| `public/js/admin-warehouse-qr.js` | «ملصقات QR»: the label sheet (A4 or a label printer), scanning (picture wh-9). |
| `public/js/admin-warehouse-rep.js` | «التقارير»: the stock's value, moves, workshops' losses, slow-moving lines, the count sheet. |
| `public/js/i18n-admin-warehouse*.js` | The words, English and Egyptian Arabic, one file per part (`POD_STRINGS`). |
| `public/css/admin-warehouse*.css` | The styles, every rule under `.whm`, `#wh-root` or `.wh-` (nothing reaches other screens). |
| `public/js/admin-staff.js` (its `wh:` part) | The storekeeper's ticks, the Operations cover, who holds the role (picture wh-8), under the role cards. |
| `public/vendor/qrcode-generator-1.4.4.js` | The QR on labels (MIT, Kazuhiko Arase; `qrcode-generator-LICENSE.txt` beside it). |
| `public/vendor/jsQR-1.4.0.js` | W-80: reads a label's QR from the camera where the browser has no reader of its own (iPhones, computers); npm `jsqr@1.4.0` unchanged (Apache-2.0, `jsQR-LICENSE.txt` beside it); loaded by the scan sheet only when the camera opens there. |
| `test/wh-ui*.test.js` | The screens' pure helpers and words (every key used has both languages, the same placeholders, the wording rules). |
| `test/wh-scan-camera.test.js` | W-80: every label the screens draw read back by jsQR to its exact text; the file pinned; the dashboard's camera policy and every other page's. |
| `test/e2e/wh-*.e2e.js` | Each part in a real browser against a real server: home, items, ticks, in, buy, out, card, ws, count, decide, qr, rep, books (W-76), scan-camera (W-80: full Chromium with a stand-in camera showing a label). `WH_SHOTS=<dir>` saves their pictures. |

### Changed files (with care, each change marked `wh:`)
| File | What changed |
|---|---|
| `src/stock.js` | Slots: `variantId` / `placeId` on lots, moves and counts (absent = `''` / `main`); `lotsOf`, `stockOf`, `consume`, `countStock`, `addLot` take a slot; `settleOwed` settles an owed piece only from its own size × colour and place; `voidLots` takes moved pieces with their lot; new `transfer` (stage 2: only one bill's pieces, `billId`, and extra fields on the moved lots); `useForItem` takes each size × colour from its own line and nothing for «الورشة بتوفّره», and (stage 2) works from `planForItem` and takes a `noteId`, (stage 3) a `plan` (what is left once the workshops' pieces are counted) and ignores the good pieces a workshop gave back (`tookFor`); `itemBack` leaves an issued item's pieces issued when it is set back by mistake; `lowStock` looks at our shelf; stage 2 adds `repriceLot`, `familyOf`, `splitLot`. Every older caller (no slot) behaves as before. |
| `src/roles.js` | Role `warehouse` («المخزن»); permissions `wh`, `wh.count`, `wh.waste` and the ticks `wh.*`; `WH_TICKS` (the ticks, their names and where they start); `permsOf(roles, ctx)` reads Management's saved ticks (`db.rolePerms.warehouse`) and the Operations cover (`staff[].extraPerms`); `rolePermsOf`, `permCtx`, `warehouseTicks`; Finance and Operations get their warehouse permissions; the routes of §4. Stage 3: the cover's tick brings hand-overs with it (`COVER_WITH`, W-42). Stage 4: the routes. Stages 5 and 6: the routes (the stock's value with `wh.prices`, labels with `wh.labels`, the count sheet with `wh.count`). W-81 (#226): cancelling a count, with `wh.count`. |
| `src/ledger.js` | A `transfer` move is never posted. Stage 2: account 2120 «بضاعة وصلت ولم تصل فاتورتها» (liability, per supplier; kept by the system, so in `AUTO_OPENING`), account 5150 «التغليف المستخدم» (cost; W-22), and a stock move may name its account (`account`: a bulk issue of packaging). Stage 3: a `charge` move (a workshop's gap it pays for) is Dr 2150 with its party / Cr 1300. Stage 4: `FIXED_CODES` exported (a customer return goes back to the account its use went to; the rule itself is in `src/wh-control.js`). W-79: a count lot or move from the warehouse's first count (`opening`) posts to 3300 «أرباح محتجزة» instead of 5400, with its own words («زيادة أول جرد», «عجز أول جرد»). |
| `src/finance.js` | Stage 3: a workshop's statement lists the gaps charged to it (`kind: 'gap'`, a credit: off what we owe it), in the screen and the CSV («خامات على الورشة»). |
| `src/acct-routes.js`, `public/js/i18n-admin-books.js` | Stage 2: a books line from a warehouse note (`source.type: 'stockNote'`) shows its number and opens the stock item; its name «إذن مخزن» / "Warehouse note". W-76: the books' home adds a `billGap` line to «مستني منك» per bill whose counted pieces differ from it (`whIn.billGaps`), for `payables` only, with the supplier's and the items' names. |
| `public/js/admin-books.js` | W-76: a `billGap` line in «مستني منك» is drawn by `AdminWarehouseIn.booksRow` (`public/js/admin-warehouse-in.js`). |
| `src/acct-reset.js` | «ابدأ الدفاتر من جديد» wipes `stockNotes` with the stock records (and `whBillWaits`, W-76); keeps `rolePerms` and `stockNoteNos` (a note number is never given twice). |
| `docs/accounting/glossary.md` | The accounts 2120 and 5150. |
| `public/js/admin-roles.js` | The page's copy of the roles: `warehouse`, the `wh.*` permissions, Finance's and Operations' new ones, the role card's lines. |
| `public/js/i18n-admin-roles.js` | The role's name, its one-line help and its card's lines, Arabic and English. |
| `test/admin-roles.test.js`, `test/acct-reset.test.js` | Their fixed lists now include the new role and `stockNotes` (and `whBillWaits`, W-76). |
| `test/wh-out.test.js`, `test/wh-workshops.test.js` | Stage 4: "today" is Cairo's day, as the warehouse's (they failed between midnight in Cairo and midnight UTC). |

## 3. Data (`store.db`)

| Where | What |
|---|---|
| `materials[]` | Each stock item. `kind` (W-95: `blank`/`supply`/`packaging`, required on a new item on both screens; an item saved before with none, or with `ready`, is read by a guess (`ready`: a blank; else a blank if a recipe uses it, else a supply), flagged `kindGuessed` on the screens and listed in «صنّف الأصناف دي» until sorted; the guess is never saved). New, optional: `mode` (`stock`/`perOrder`/`house`; absent: `stock`), `productId` (a blank or ready-made piece linked to a product), `designId` (a ready-made piece's design), `variants: [{ id, colorId, sizeId, mode?, lowAt? }]` (the product's whole grid, saved when the item is saved or first counted; `mode`/`lowAt` only where Management set one). |
| `stockLots[]` | May have `variantId` (a size × colour, `"white\|M"`; absent = `''`, the single line) and `placeId` (absent = `main`; `h-…` a workshop; `w-<partyId>` on the way from a supplier). A lot moved by a transfer: `source: 'transfer'`, `fromLot`, the same `unitCost`, `date`, `billId`; `noteId` (the note that moved it); `receivedIn` (counted in against a bill by that receipt note). Stage 2: a lot counted in with no bill: `source: 'receipt'`, `noteId`, `receipt: { noteId, partyId, price, date, at, afterBill? }`; matched to a bill: `matched: { billId, lotId, date, at }` (`unmatched: […]` once that bill was cancelled); a bill's lot on the way that a note's pieces covered: `matchedOut`; a lot cut in two: `splitFrom`; a lot that stayed when its bill was cancelled: `wasBill`, `wasFromLot`. Stage 4: a customer return to stock: `source: 'custReturn'`, `noteId`, `itemId`, `orderNo`, `account` (where its use went). |
| `stockMoves[]`, `stockCounts[]` | May have `variantId` and `placeId` as lots. A transfer: a move `{ kind: 'transfer', qty, value, from, to, parts, noteId? }`. A first count's counts: `opening: true, noteId`. Stage 2: a use issued with a note: `noteId`; a bulk issue: `kind: 'use'`, `note: 'bulk:house'` or `'bulk:packing'` (`'bulk:printing'` on moves before W-95), `bulk`, `noteId` (W-95: no `account` of its own; the books pick it by the item's kind, src/ledger.js D-73: `5110` for production supplies, `5150` for packaging; older moves may still name one), and to a house `partyId` (`h-…`) and `houseId`. Supplies given back: a lot `source: 'houseBack'`, `fromMove` (the bulk move it came from), `unitCost` (that move's), `account`, `partyId`, `houseId`, `noteId`. Stage 3: the good pieces a workshop gave back: `kind: 'use'`, `itemId`, `placeId` (the workshop), `workshop` (its party id), `noteId` (the WR); a gap the workshop pays: `kind: 'charge'`, `partyId`, `noteId`; a gap that is our waste: `kind: 'waste'`, `noteId`. Stage 4: a count's difference: a count (`stockCounts[]`) with `noteId`; waste from a WST note: `kind: 'waste'`, `noteId`; a ready-made piece: `kind: 'use'`, `itemId`, `noteId`. |
| `stockNotes[]` | The warehouse's notes: `{ id, no, type, lines, date, at, by, status, … }`. First count: `type: 'count'`, `opening: true`, lines `{ materialId, variantId, counted, diff, systemBefore?, valueBefore?, valueAfter?, unsplit? }`, `approvedBy?`. Receipt (IN): `partyId`, `billId?`, `note?`, lines `{ materialId, variantId, qty, price, fromBill, early }`. Issue (OUT): `itemId`, `orderNo`, `moveIds`, lines `{ materialId, variantId, qty, owed? }`; confirmed after the item took its materials: `afterUse: true`, `usedAt`. Bulk (BLK): `to` (`house`/`packing`; `printing` before W-95), `partyId`/`houseId` (to a house), `note?`, lines `{ materialId, variantId, qty, moveId, owed? }`; given back by a house: `to: 'house'`, `back: true`, `partyId`, `houseId`, lines `{ materialId, variantId, qty, lotIds }`. Hand-over (WS): `partyId` (`h-…`), `houseId`, `itemId`, `orderNo`, `jobId?`, `due?`, `note?`, lines `{ materialId, variantId, qty, moveId }`, `status` `out`/`back`/`cancelled` (`cancelled: { at, date, by }`). Back from a workshop (WR): `handoverId`, `handoverNo`, `partyId`, `houseId`, `itemId`, `orderNo`, `note?`, lines `{ materialId, variantId, good, spoiled, missing, unused, goodMoveId?, unusedMoveId? }`, `status` `waiting` (a gap) or `done`, `gap: { lines: [{ materialId, variantId, spoiled, missing, cost }], pieces, cost }`, `decision: { date, at, by, lines: [{ materialId, variantId, charged, wasted, chargedCost, wastedCost, chargedMoveId?, wastedMoveId? }], chargedCost, wastedCost }`, `photos: [{ n, at, by }]` (the files in `data/whphotos/<note id>/<n>.jpg`). Stage 4: a count (CNT, not the first): `kind` `month`/`spot`/`free`, `month?`, `week?` (`2026-W49`), `status` `open`/`waiting`/`done`, lines `{ materialId, variantId, status (open, recount, ok, applied, waiting, rejected), counted?, system?, diff?, value?, countedAt?, countedBy?, decided?: { decision, at, date, by }, tries?: [{ counted, system, diff, countedAt, countedBy, decided }] }`. Waste (WST): `reason`, `note?`, `status` `done`/`waiting`/`rejected`, lines `{ materialId, variantId, qty, value? (while waiting), moveId?, cost?, owed? }`, `decided?: { approve, at, date, by, why? }`, `photos`. Customer return (RT): `itemId`, `orderNo`, `reason?`, lines `{ materialId, variantId, qty, to (stock/waste/sample), lotId?, unitCost? }`. A ready-made piece: an issue note (OUT) with `ready: true`. |
| `stockNoteNos` | The counters: `{ CNT: 2, IN: 5, OUT: 9, BLK: 1, … }`. Never reset. |
| `bills[].matched` | Stage 2: `[{ materialId, qty }]` when Finance matched the bill to a receipt note on entering it. |
| `whBillWaits[]` | W-76: «المورد هيبعت الباقي» recorded on a bill's item: `{ id, billId, materialId, onTheWay, at, by }` (one per bill and item, the newest). It takes the line off the books' «مستني منك» while no more than `onTheWay` is still missing. |
| `rolePerms` | `{ warehouse: ['wh.qty', …] }`: Management's ticks for the storekeeper (absent: the starting ticks). |
| `staff[].extraPerms` | `['wh.issue']` on an Operations person Management ticked to issue when the storekeeper is away. |

## 4. Routes (`src/warehouse-routes.js`; permissions in `src/roles.js` `ROUTES`)

| Route | Who | What |
|---|---|---|
| `GET /api/admin/warehouse` | `wh` | The home: `me` (the person's warehouse permissions), `todo` (stage 2: bills to receive, notes waiting for a bill, items to issue, items used without a note, items waiting for stock, lines to buy), kinds, modes, units, places, every stock item with its lines (with what is reserved), the low lines, the first count's state (`opening`), products (to link), parties (with a supplier's or workshop's WhatsApp number, else its phone: W-70). |
| `GET /api/admin/warehouse/items/:id` | `wh` | One item: its row, its product's grid, its moves, lots (a lot's bill: with the prices tick only), counts and notes. |
| `POST /api/admin/warehouse/items` | `wh.items` | A new stock item (the material's fields + kind, product, design, mode, variants, and optionally its own `code` and `location`, W-68; 400 `whItemCode`, `whItemCodeUsed`). Without `wh.prices` its suppliers' prices are not taken (Finance adds them); without `wh.mode` its mode must be «بنخزّنه». Changed (`PUT …/items/:id`) without `wh.qty`: the warning levels are kept as they are (never shown, so never sent). #230 (W-81): a second blank (not archived) for the same product: 409 `whBlankLinked` (`{ product, name }`, the answer carries the other `itemId`). #214: a blank linked to a product whose recipe has no blank: the recipe takes it, 1 per piece (said in the activity). The row carries `recipeUse: { state: this\|other\|add, from }`. |
| `PUT /api/admin/warehouse/items/:id` | `wh.items` | Changes an item; what isn't sent stays. Without `wh.prices` the prices stay as they are; without `wh.mode` the modes must not change (403 `whNoMode`); relinking to another product while it holds stock per size × colour: 409 `whHasStock`. #230 and #214 as on a new item (W-81); a blank already linked to the product saves as it is. |
| `PUT /api/admin/warehouse/items/:id/modes` | `wh.mode` | The supply mode alone: `{ mode?, variants?: [{ id, mode }] }` (each size × colour with its own mode; one left out follows the item's). |
| `GET /api/admin/warehouse/ticks` | Management | The ticks (on / where they start), the storekeepers, the Operations people for the cover. |
| `PUT /api/admin/warehouse/ticks` | Management | `{ on: [tick ids] }`. Takes effect on the storekeeper's next request (no new sign-in). The activity line names what was ticked and unticked. |
| `PUT /api/admin/warehouse/cover/:staffId` | Management | `{ issue: true/false }` for an Operations person (400 `whCoverRole` otherwise; 403 for a protected Management account). |
| `POST /api/admin/warehouse/opening` | `wh.count` | The first count: `{ lines: [{ materialId, variantId, counted }] }`, every line of each item counted, once per item. A storekeeper with «فرق الجرد محتاج موافقة» ticked: 202, waits for Management (the card lists each item's count and what the system had); anyone else: 200 `{ note }`. The month lock applies. |
| `GET /api/admin/warehouse/receipts` | `wh` | Stage 2: the last 200 receipt notes (each with what still has no bill), the bills with pieces on the way (`toReceive`: billed, on the way, the notes that took from it; no money), the notes waiting for a bill, the parties (with their numbers, W-70). |
| `POST /api/admin/warehouse/receipts` | `wh.receive` | Stage 2: a receipt note `{ partyId, billId?, lines: [{ materialId, variantId, qty }], note? }` → 201 `{ note }`. Without `billId` it also needs «يستلم قبل ما الفاتورة تتسجل» (403 `whNoEarly`). Only items already first-counted (400 `whNotOpened`). The month lock applies. |
| `POST /api/admin/warehouse/receipts/:id/cancel` | `wh.receive` | #294: one's own receipt note, the same day, not matched by Finance, none of it used. Refused in a closed month. |
| `POST /api/admin/warehouse/receipts/:id/fix` | `wh.receive`, approve | Card 22: a correction of one's own older note `{ lines: [{ materialId, variantId, qty }], why }`, waiting for Management; his yes cancels it and records the right numbers. |
| `POST /api/admin/warehouse/bills/:id/wait` | `payables` | W-76: «المورد هيبعت الباقي» on a bill's item `{ materialId }` → `{ ok, billId, materialId }`: the line leaves the books' «مستني منك»; the bill stays to receive. A bill gone or cancelled: 404 `whBillGone`; nothing short on it for that item (nothing counted yet, or all in): 409 `whNothingShort`. |
| `POST /api/admin/warehouse/receipts/:id/match` | `wh.receive` | Stage 2: the note's pieces with no bill matched to `{ billId }` (the same supplier's): `{ note, matched }`; nothing to match: 409 `whNothingToMatch`. 2120 is cleared on the later of the bill's day and the note's (today when that month is locked). |
| `POST /api/admin/bills` (Finance's) | `payables` | Stage 2 (wiring): `receiptId` (optional) matches the new bill to that receipt note of the same supplier (400 `whReceiptGone` otherwise); the answer's `bill.matched` says how many pieces. |
| `GET /api/admin/warehouse/out` | `wh` | Stage 2: the paid items not yet issued, oldest order first (each with what it takes and, when its share isn't on the shelf, `waiting`), the items used without a note (with who marked them done, `by`), the paid items whose blank the workshop brings (`house`, W-67), who may take the pieces (`takers`: Operations), the last 200 issue and bulk notes, where bulk goes (`bulkTo`: `house`, `packing`), W-95: the printers and workshops (`houses`) and what each holds of our production supplies (`suppliesOut: [{ partyId, materialId, variantId, qty }]`). |
| `POST /api/admin/warehouse/issue` | `wh.issue` | Stage 2: `{ itemId }`, or `{ itemIds: [..] }` (1 to 50 on one note, W-67), with `to` (`printing`/`packing`) and `takenBy` (a taker's id) when said → 201 `{ note }` (OUT-…; several: `items`). 404 `whItemGone`; 409 `whOrderCancelled`, `whNotPaid`, `whIssued`, `whNothingToIssue`; with several, the same codes ending `Order` name the order; 400 `whIssueMany`, `whTaker`. |
| `POST /api/admin/warehouse/issue/confirm` | `wh.issue` | Stage 2: `{ itemId }`: an item that took its materials without a note, confirmed with an OUT note after the fact; 404 `whNotUsed`. |
| `POST /api/admin/warehouse/bulk` | `wh.bulk` | W-95: `{ to: 'house', houseId, lines, note? }` (production supplies to that printer or workshop) or `{ to: 'packing', lines, note? }` (packaging) → 201 `{ note }` (BLK-…). 400 `whBulkTo`, `whBulkHouse`, `whBulkBlank` (a blank: it goes with an order), `whBulkSupplyOnly`, `whBulkPackOnly`. |
| `POST /api/admin/warehouse/bulk/back` | `wh.bulk` (the main chat adds it to `src/roles.js`; until then Management) | W-95: `{ houseId, lines, note? }`: production supplies a printer or workshop gives back → 201 `{ note }` (BLK-…, `back`). 400 `whBulkHouse`, `whBulkSupplyOnly`, `whBulkBackTooMany` (more than it holds from us). |
| `PUT /api/admin/warehouse/items/:id/kind` | `wh.items` (the main chat adds it to `src/roles.js`; until then Management) | W-95 «صنّف الأصناف دي»: `{ kind }` → `{ item }`; only the kind changes. 400 `whItemKind`, `whItemProduct` (linked to a product: a blank only), `whKindInRecipe` (a recipe takes it: a blank only); 409 `whBlankLinked`. |
| `GET /api/admin/warehouse/tobuy` | `wh` | Stage 2: the «to buy» lines (`why`: `perOrder`, `short` or `low`; `need`; the orders; the usual supplier), the same grouped by supplier (each with the supplier's number, W-70), and the items' names and lines. |
| `GET /api/admin/queue` (production's) | as before | Stage 2 (wiring): an item waiting for stock carries `waitingStock: [{ materialId, variantId, short }]` («مستني الخامة»). |
| `GET /api/admin/warehouse/workshops` | `wh` | Stage 3: the hand-overs out (the one due first first; `overdue`, `dueToday`), each with its lines (what came back, what is left) and its returns; the gaps waiting for Management; the last 200 WS and WR notes; what each printer & workshop holds of ours now (`places`). The home's `todo` adds `workshopsDue` and `gapsWaiting`. |
| `GET /api/admin/warehouse/handover/plan?itemId=&jobId=` | `wh` | Stage 3: the slip's suggested lines for an item (or its work plan's job: its part's pieces, never more than the item still takes): what it still takes from our shelf, each with its name, product code and what the shelf holds; the workshop the job is at and the day agreed. 400 `whJob`. |
| `POST /api/admin/warehouse/handovers` | `wh.workshop` | Stage 3: `{ itemId, jobId?, houseId, due?, lines: [{ materialId, variantId, qty }], note? }` → 201 `{ note }` (WS-…). The item: a paid order's, not cancelled (404 `whItemGone`, 409 `whOrderCancelled`, `whNotPaid`). 400 `whHandoverHouse`, `whHandoverEmpty`, `whNotOpened`, `whHouseBrings`, `whNotOnShelf` (`{ name, have }`), `whVariant`, `badQty`, `badDate`. `due` absent: the day agreed when the job was sent to that workshop. The month lock applies. |
| `POST /api/admin/warehouse/handovers/:id/cancel` | `wh.workshop` | Stage 3: a hand-over made by mistake, before anything came back: its pieces back on our shelf. 404 `whHandoverGone`; 409 `whHandoverCancelled`, `whHandoverBack`. |
| `POST /api/admin/warehouse/handovers/:id/back` | `wh.workshop` | Stage 3: `{ lines: [{ materialId, variantId, good, spoiled, missing, unused }], note? }` → 201 `{ note (WR-…), handover }`. 400 `whBackEmpty`, `whBackTooMany` (`{ name, left }`), `whVariant`, `badQty`; 409 `whHandoverCancelled`. |
| `GET /api/admin/warehouse/gaps` | `approvals` (Management) | Stage 3: the workshops' gaps waiting (saved before 3 Dec; each with its hand-over's lines, its value, its photos), `charged` (W-93: booked to the printer or workshop by default and not changed, their month open, newest first, 30 at most) and the latest 50 decided: the cards in «الموافقات». |
| `POST /api/admin/warehouse/gaps/:id` | `approvals` (Management) | Stage 3: Management's decision on a gap waiting `{ pays: 'house'\|'waste' }` or `{ lines: [{ materialId, variantId, house, waste }] }` (each line's spoiled + missing shared out) → `{ note }`. 404 `whGapGone`; 409 `whGapDecided` (also for a gap charged by default: change it instead); 400 `whGapLines`. |
| `POST /api/admin/warehouse/gaps/:id/change` | `approvals` (Management) | W-93 (picture `ni-w4a`): a decided gap changed, the same body (`{ pays: 'waste' }` is «خليها علينا») → `{ note }` with `decision.changes`. The return's month and today's must be open (the books' lock); 409 `whGapNotDecided`, `whGapSame` (nothing changes); 400 `whGapLines`, `whWhole`. |
| `POST /api/admin/warehouse/notes/:id/photos` | `wh`, and `wh.workshop` for a return (`wh.waste` for a waste note, stage 4; `wh.receive` for a receipt note, W-70) | Stage 3: an image (the request's body, up to 15 MB) → 201 `{ photos }`: kept as a JPEG of at most 1600 px; six at most (429 `whTooManyPhotos`); on another kind of note 400 `whPhotoNote`. |
| `GET /api/admin/warehouse/notes/:id/photos/:n` | `wh` | Stage 3: the photo. |
| `GET /api/admin/warehouse/counts` | `wh` | Stage 4: the month's count (`month`, `due`, `noteId`, `status`, `done`), the week's spot check (`week`, `from`, its 5 lines, `noteId` once started), the counts open or waiting, the last 30 done, and every line a count may cover (for a count of chosen lines), each named with its code. |
| `GET /api/admin/warehouse/counts/:id` | `wh` | Stage 4: one count. |
| `POST /api/admin/warehouse/counts` | `wh.count` | Stage 4: `{ kind: 'month'\|'spot'\|'free', lines? (free): [{ materialId, variantId }] }` → 201 `{ note }` (CNT-…; the month's or the week's open count comes back as it is). 400 `whCountKind`, `whCountEmpty`, `whCountLine`. |
| `POST /api/admin/warehouse/counts/:id/lines` | `wh.count` | Stage 4: `{ lines: [{ materialId, variantId, counted }] }` → `{ note }`. A difference is put in at once, or waits for Management when the person's «فرق الجرد محتاج موافقة» is ticked (W-49). 404 `whCountGone`; 400 `whCountEmpty`, `whCountLine`, `badQty`; 409 `whCountClosed`, `whCountSaved`. The month lock applies. #222 (W-81): the line expects the shelf less the waste waiting on it (`wasteHeld`, `wasteNos`). #216: pieces whole (`whWhole`). A cancelled count: 409 `whCountCancelled`. |
| `POST /api/admin/warehouse/counts/:id/decide` | `approvals` (Management) | Stage 4: `{ all: 'approve'\|'again'\|'reject' }` or `{ lines: [{ materialId, variantId, decision }] }` → `{ note }`. 409 `whCountDecided`; 400 `whCountDecision`. |
| `POST /api/admin/warehouse/counts/:id/cancel` | `wh.count` | #226 (W-81): cancels a count while nothing of it waits for Management (409 `whCountWaits`): the lines still to count become `cancelled` and free; the lines saved stay. A month or week count cancelled can be started again. |
| `GET /api/admin/warehouse/waste` | `wh` | Stage 4: the waste waiting and the last 100 waste notes. |
| `POST /api/admin/warehouse/waste` | `wh.waste` | Stage 4: `{ lines: [{ materialId, variantId, qty }], reason, note? }` → 201 `{ note }` (WST-…), done or waiting (the person's «الهالك محتاج موافقة»); its photos next (the photos route). 400 `whWasteReason`, `whWasteEmpty`, `whNotOpened`, `whHouseBrings`, `whVariant`, `badQty`. The month lock applies. #222 (W-81): waste that will wait holds its pieces; more than the shelf holds: 409 `whWasteNotOnShelf`; pieces another waste holds: 409 `whWasteHeld` (as for an issue, a bulk issue and a hand-over). |
| `POST /api/admin/warehouse/waste/:id/decide` | `approvals` (Management) | Stage 4: `{ approve: true\|false, why? }` → `{ note }`. 404 `whWasteGone`; 409 `whWasteDecided`; 400 `badRequest`. #222 (W-81): approving checks the shelf still has the pieces (409 `whWasteShort`); the reason of a rejection is shown to the storekeeper (#225). |
| `GET /api/admin/warehouse/returns?itemId=` | `wh` | Stage 4: what an order's item used and can still come back (named, with its unit cost), whether the order shipped (or was cancelled), its earlier returns. |
| `POST /api/admin/warehouse/returns` | `wh.returns` | Stage 4: `{ itemId, lines: [{ materialId, variantId, qty, to: 'stock'\|'waste'\|'sample' }], reason? }` → 201 `{ note }` (RT-…). 409 `whReturnNotShipped`; 400 `whReturnEmpty`, `whReturnNothing`, `whReturnLine`, `whReturnTo`, `whReturnTooMany` (`{ name, left }`), `badQty`. The month lock applies. |
| `GET /api/admin/warehouse/ready` | `wh` | Stage 4: the paid items to be made whose ready-made piece is on our shelf, each with its lines. |
| `POST /api/admin/warehouse/ready` | `wh.issue` | Stage 4: `{ itemId }` → 201 `{ note }` (OUT-…, `ready: true`). 409 `whNoReady`, `whIssued`, `whOrderCancelled`, `whNotPaid`; 404 `whItemGone`. |
| `GET /api/admin/warehouse/labels` | `wh.labels` | Stage 5: `?materialId=…` (one or more) `&variantId=…` (only those lines) `&copies=` (1–50), or `?noteId=` (a receipt note: one per piece; another note: `copies` each), `&lang=en` → `{ labels: [{ materialId, variantId, name, line, code, unit, kind, qr }] }` (500 at most). 400 `whLabelsEmpty`; 404 `materialGone`, `whNoteGone`. |
| `GET /api/admin/warehouse/scan?q=` | `wh` | Stage 5: a label's QR, a product code, or a name or code in part → `{ matches: [{ materialId, variantId, name, line, code, how: 'qr'\|'code'\|'name' }] }` (20 at most). #231 (W-81): every word typed must match (name, code, colour, size, a ready-made piece's `design`, a code's start); `{ matches (20 at most), total, more }`. |
| `GET /api/admin/warehouse/reports/value` | `wh.prices` | Stage 6: every stock item and line, `main` / `houses` / `way` / `all` each `{ qty, value }`; `byKind` and `total` per place kind `{ value, units: [{ unit, qty }] }`, the quantities per unit, pieces first (#218, W-81; `total.all.value` = account 1300). |
| `GET /api/admin/warehouse/reports/moves?materialId=&from=&to=` | `wh` | Stage 6: `{ heldBefore, totalIn, totalOut, heldAfter, moves: [{ type: 'in'\|'out'\|'moved', kind, date, qty (signed), pieces, held, noteNo, orderNo, by, placeId, variantId, from?, to?, void?, undone?, cost? / unitCost? }] }`. 400 `badDate`; 404 `materialGone`. |
| `GET /api/admin/warehouse/reports/workshops?from=&to=` | `wh` | Stage 6: `{ houses: [{ partyId, partyName, handovers, handed, good, unused, spoiled, missing, stillOut, charged, wasted, chargedCost, wastedCost, gapWaiting, gapWaitingCost, lossRate }] }`. |
| `GET /api/admin/warehouse/reports/slow?days=` | `wh` | Stage 6: `{ days, lines: [{ materialId, name, variantId, code, kind, qty, value, lastUsed, since }] }` (days 7–365, 60 by default). |
| `GET /api/admin/warehouse/reports/count-sheet` | `wh.count` | Stage 6: `{ month, due, noteId, lines: [{ materialId, variantId, kind, name, unit, code }] }`, blind. |
| `GET /api/admin/warehouse/approvals` | `approvals` (Management) | Stage 4: what waits for him (W-53): `gaps`, `charged` (W-93: not waiting, not in the badge; he may change them), `counts` (with the system's number, the difference and its value), `waste` (with its value and photos). The home's `todo` adds `countsOpen`, `monthCountDue`, `spotDue`, `countsWaiting`, `wasteWaiting`. |

**What a person sees:** every answer passes through `view()`: without `wh.prices` the money keys (`value`, `stockValue`,
`suppliers`, `unitCost`, `cost`, `price`, …) are taken out; without `wh.qty` the quantities (`shelf`, `available`,
`reserved`, `atWorkshops`, `onTheWay`, `counted`, `diff`, `noBill`, `need`, stage 3's `good`, `spoiled`, `missing`,
`unused`, `pieces`, `charged`, `wasted`, …; stage 3's money: `chargedCost`, `wastedCost`, a gap's `cost`, a place's
`value`; stage 4's `system`; stage 6's `held`, `heldBefore`, `heldAfter`, `totalIn`, `totalOut`, `handed`, `stillOut`,
`gapWaiting`, `lossRate`, and money `gapWaitingCost`). On a count, the system's number, the difference, the value and the earlier tries are for
Management alone, whatever the ticks (blind, W-48). The adminGate's own amount rule does not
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
counted as any count is (a shortage leaves at first-in-first-out cost; a surplus comes in at the zero-stock price);
(4) what is left on the single line is counted as 0. So the books see the item's one difference and nothing else, on
3300 «أرباح محتجزة» (W-79: what was there before the books, not that month's profit): a shortage Dr 3300 / Cr 1300
«عجز أول جرد», a surplus Dr 1300 / Cr 3300 «زيادة أول جرد» (the lot and the move carry `opening`, the note's id; every
later count stays on 5400), and 1300 = the stock value (tested on a busy month). One note `CNT-…` for the whole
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
- **A bill's difference in the books (W-76):** once a note counted something of a bill, each of its items with pieces
  still on the way (at the bill's price), and each piece counted against it beyond the bill with no bill yet (at the
  receipt price), make one line per bill in the books' «مستني منك» for Finance and Management. The rest arriving, the
  bill cut or cancelled, or a bill for the extra ends it; so does «المورد هيبعت الباقي» (`whBillWaits`), while no more
  goes missing. The storekeeper never sees it.
- Always: **1300 = the stock's value**; 2120 = what came in with no bill (tested at every step, `test/wh-receive.test.js`).
- **A receipt note cancelled or corrected** (#294, card 22, Management's yes of 4 Dec 2026; W-104): whoever recorded a
  note can cancel it the same day while Finance hasn't matched a bill to it: the bill's pieces go back on the way,
  pieces with no bill leave the books (the note's day in an open month), the transfers it made are taken back, and the
  note stays in the list as «اتلغى». After that day, if it is not matched and none of it was used (taken, issued,
  moved, handed over), they ask for a correction (the right number per line and what went wrong). It waits in
  «الموافقات»; Management's yes cancels the note and records a new one with the right numbers in the storekeeper's
  name, against the same bill (if it still stands), dated the old note's day (today if that month is closed); all
  zeros make no new note. One correction waits per note at most; whoever asked can withdraw it. The server checks it
  all again when it runs (`cancelReceipt`, `receiptState`).

### Stock out (stage 2; `src/wh-issue.js`; W-37 to W-41)
- **Reserved**: every paid, not cancelled order's item that is waiting or printing and has taken nothing holds what
  its product's recipe takes (`planForItem`), per size × colour; a line «الورشة بتوفّره» holds nothing. Worked out on
  each request from the orders. **Available = on our shelf − reserved.**
- **«مستني الخامة السادة»**: the shelf goes to the oldest orders first; an item whose share isn't on our shelf waits
  (`waitingItems`). Shown on the warehouse's list and on the production card (`waitingStock`); never a block.
- **Issue** (OUT): the storekeeper (or the Operations cover) issues an item: the same moves as when it is done, now,
  with a note in their name; the item then takes nothing more when it is done. Set back by mistake: it stays issued;
  remade (with a reason): the first pieces are waste and the item takes again when done.
- **«اتصرف بدون إذن»**: an item that took its materials when it was done with nothing issued, for an item the
  warehouse runs, since it started running it. The storekeeper confirms it (an OUT note after the fact). Since W-96
  only for an item that never went to a printer or workshop (a plain blank sold unprinted).
- **«اتسلّم للمطبعة/الورشة من غير إيصال»** (done with no slip; `src/wh-noslip.js`; picture ni-w2, proposal 7, W-96): a
  job that went to a printer or workshop (`houseDone`, `houseTrips`, or a job of its work plan) and was marked «سليمة ✓»
  with no hand-over slip still takes its blanks from the sending place's shelf (nothing stops). It is flagged on the
  home's «مطلوب النهارده» («N قطع اتسلّموا للمطبعة/الورشة من غير إيصال», «راجعهم»), in a card beside it (each job:
  where it went and when, who marked it, the shelf it was taken from with «قبل ← بعد» for whoever sees quantities), and
  on the stock item's moves («من غير إيصال»). Two buttons, for whoever has «يسلّم للمطابع والورش ويستلم منها» (wh.workshop) and
  works where the blanks were taken (Management always):
  - **«أكّد: اعمل الإيصال بعد كده»** (`POST …/noslip/confirm { itemId }`): a hand-over slip WS-… made after the fact
    (`afterUse`, `done`, to that printer or workshop, the use moves on its lines and their `noteId`), in the person's
    name. Nothing moves again; it never counts as pieces still at the printer (`liveSlip`). The moves say «بعد التسليم».
  - **«مش من رفنا»** (`POST …/noslip/not-ours { itemId, place? }`): the printer or workshop used its own blanks (the
    use moves undone, the pieces back on the shelf, nothing in the books), or, with several places, they went from
    another of ours (undone here, taken there and its slip after the fact made from there, in one step; the person
    works there too). Refused while a month the pieces were taken in is closed (409 `whNsClosed`): «أكّد» still works.
  - The order's card in «كل الطلبات» says it under the item («⚠ اتسلّم للمطبعة/الورشة من غير إيصال · أمين المخزن
    هيأكّدها»): the orders list carries `noSlip` `{ houseId, houseName: { en, ar }, at }` (mount's `noSlipAll()`, once
    per list; `noSlipOf(itemId)` for one item). In «المطابع والورش», a slip made after the fact is tagged «بعد التسليم».
- **Bulk issue** (BLK, W-95): «صرف مستلزمات إنتاج», production supplies handed to a printer or workshop by name, are
  spent that day on its work, first in first out (owed when there is none), on 5110 «مستلزمات إنتاج مستخدمة» (src/
  material-kinds.js `USED_ACCOUNT.supply`), the move naming the house; «صرف تغليف», packaging for our packing, on 5150
  (W-77). Blanks are never issued in bulk. «رجوع مستلزمات»: what a house gives back of what it holds from us comes into
  stock at the cost it went out at (the newest hand-out first), on its day: Dr stock / Cr the account it went out on.
- **To buy**: every line bought per order that paid orders need beyond the shelf (`perOrder`), every stocked line short
  for paid orders (`short`) or at or under its warning level (`low`); with the orders and the usual supplier (the
  newest bill's, else the cheapest listed). Ordering happens outside the system.

### Our blanks at printers & workshops (stage 3; `src/wh-house.js`; W-42 to W-47)
- **Hand-over** (WS): for one paid order's item (and the job of its work plan), from the job's send panel, by the
  storekeeper (tick «يسلّم للمطابع والورش ويستلم منها»), Management, or the Operations cover (W-42). Each line is a transfer
  from our shelf to the workshop's place (`h-<houseId>`): at cost, never in the books. Only what our shelf holds
  (W-43). Due back: the day typed, else the day agreed when the job was sent to that workshop.
- **With the send** (no printing in house, picture `ni-w1a`, W-99): the job's send panel in «الإنتاج» has «الخامة اللي
  رايحة معاها» (`public/js/admin-warehouse-send.js`, GET `/api/admin/warehouse/send-slip`) for whoever has the tick:
  what the job still takes, what the sending place's shelf has free and what of it is reserved for it, and «على
  الإيصال» (by default what the shelf has). The send carries `slip: { place, lines }`; the slip is checked before the
  files and the message (a refusal stops the send) and made inside the send's save (`handOverForSend`). Short at the
  place: said, never a stop. **One slip for several jobs** going to the same printer or workshop (`cleanSlip` /
  `applySlip`, also POST `…/handovers` with `jobs`): the note has `jobs` and each line its `itemId` / `orderNo`;
  reserved, held, returned, cancelled and taken back per job; printed with an order column.
- **A slip that waits for «سلّم»** (stage 2, W-97): whoever sends without the tick, or from a place they don't work
  in, makes the slip with `status: 'pending'` and `waits: 'keeper'`: nothing moves. The sending place short and
  another of ours has it free (`slip.cover`): `how: 'there'` makes that place's own slip (`waits: 'there'`), `how:
  'stock'` a slip at the sending place for the rest (`waits: 'stock'`, after a transfer). A waiting slip is left out of
  everything that counts pieces at a printer or workshop (`liveSlip`), reserves its lines at its own place
  (`pendingSlips` in `reservations`), and its item isn't issued (`whSlipWaiting`). POST `…/handovers/:id/hand` («سلّم»,
  the place's people with the tick) checks the shelf, moves the pieces at that moment and keeps `asked` (who sent it,
  when); its job done or cancelled first, it can only be cancelled (nothing moved). Listed under «مطلوب النهارده»
  (`toHand`) and at the top of «المخزن» → «المطابع والورش» (`pending`, with `keepers` and `stale`).
- **Free at the printer or workshop** (stage 3, W-98): what is still there on a live slip for an order that was
  cancelled (`freeAtHouse`). The send panel (`house=`) counts it first (`takeFree`: `houseFree`, `fromHouse`,
  `takesHouse` per line); the send with `slip.fromHouse` records `asides` on that slip (`setAside`): no move. A slip's
  rows (`rowsOf`, used by `linesLeft`) give the new job its row (`asideIn`) and take it off the cancelled one's
  (`asideOut`), so what is held for each job, returned and closed follows. Such a slip isn't cancelled
  (`whHandoverAside`). The item page's `atHouse` rows list them, the free ones with the printer's number.
- **An item with a hand-over** (W-44): what is still at a workshop for it, and the good pieces a workshop gave back for
  it, count as given (`heldFor`). It reserves, is issued and takes when it is done only the rest (`planLeft`, used by
  `reservations`, `issueItem` and the item-done step; less what it took already, W-62); fully handed over, issuing
  says `whHandedOver`. Remade (its first pieces spoiled), the good pieces become waste and the item takes again. Once
  issued, taken or done, it is not handed over (`whIssued`). Done while pieces were out: what comes back to our shelf
  (unused, or a cancelled hand-over) is taken by it as far as it still takes (`takeBack`, W-63).
- **Back** (WR, W-45): against a hand-over, in one go or several, never more than is still out. Good: used for its
  item there and then, from the workshop's place (`kind: 'use'`, `workshop`), through 1320 until the order ships, as
  any item's materials. Unused (spares): back on our shelf. Spoiled and missing: the gap, valued at the pieces' cost
  (first in, first out at that place) and, since 3 Dec 2026, charged to the printer or workshop as the return is saved
  (below). The hand-over is `back` once
  nothing of it is out. A hand-over made by mistake is cancelled before anything came back. Both are checked against
  what the workshop's place holds before anything moves (`whNotAtHouse`, W-66).
- **Count first** (#288, card 25, Management's yes of 4 Dec 2026; W-103): saving a return (WR) writes a `counted`
  line in the story of each job it counted whose trip is at that printer or workshop (`{kind:'counted', no, noteId,
  good, spoiled, missing, unused}`). A job with nothing of its blanks still out there on a live slip (`jobOut`) goes on
  to the check: its trip becomes `back` with «رجعت عندنا، مستنية الفحص», and the answer gives `moved`. A job waiting for
  its sample is not moved (unless its order was cancelled), and a slip waiting for «سلّم» never makes a job wait. The
  list's `out` rows carry `goes` (`[{itemId, jobId?, orderNo, moreOut}]`), for whoever sees quantities. When
  «استلمناها» comes first, the main chat asks `whRoutes.countFirst` and sets `countFirst` on the trip; until the count
  is saved the job waits (`countWait`, `countWaits`), and its gap line reads `countGaps`.
- **The tab and «اليوم»** (#288 card 6, #282 F5 and F16): the home's `wsBack` lists open slips with blanks still out
  for a job that came back or was already checked (`backSlips`, `cameBack`). `wsTab` counts each slip once if it is
  due, waiting for «سلّم», or in `wsBack`; the «المطابع والورش» badge shows it. `whRoutes.todayCounts(db, who)` gives
  «اليوم» its warehouse counts, each by the person's ticks and places (`whSlips`, `whBack`, `whReceive`,
  `whTransfers`, `whCount`, `whShort`). A slip waiting for «سلّم» shows «—» and its amber tag, never «−N».
- **The form** (#287, card 5): beside the return form the slip folds to one line («إيصال WS-0003، ٣ أصناف، اتسلّم ٣٠
  نوفمبر») and opens on a tap; it opens by itself after «سلّم» or a hand-over, and from «الإيصال». «كله رجع سليم»
  (only for whoever sees quantities) fills each line with what is left out. Under the form, one line says what the save
  does to the job: it goes to «الإنتاج» to be checked, or waits for the rest from the printer or workshop.
- **The gap** (W-46, changed by W-93 on 3 Dec 2026, «no printing in house», picture `ni-w4a`): the printer or
  workshop pays **by default, as the return is saved** (`applyBack` books it as Management's «تتحمّل» would: a `charge`
  move from its place, Dr 2150 with its party / Cr 1300; a credit line on its statement, off what we owe it; the note is
  `done` with `decision.byDefault`). Nothing waits. Only Management changes it (`approvals`; no tick does), from his
  card in «الموافقات» (`charged`, while the return's month is open): «خليها علينا» (our waste, Dr 5400 / Cr 1300) or
  piece by piece, and back again. A change flips the moves' kind (`charge` ↔ `waste`; a move carved in two with
  `stock.splitMove` when only some of its pieces change), so each keeps its pieces, its cost and its day; that day's
  month must be open (`lockCheck`). `decision.changes` keeps who changed what, when; once changed it is his decision
  (`decidedByMg`): off the list, its photos closed (#227). A gap saved before 3 Dec still waits (`status: 'waiting'`)
  for his decision on the older card (the whole gap or each line's pieces shared between the two).
- **Photos** (W-47): on a return (the spoiled pieces), six at most, JPEG; the same route takes a waste note's (stage 4).

### Control (stage 4; `src/wh-control.js`; W-48 to W-53)
- **What a count covers:** every line of every stock item the warehouse runs (first counted, not archived), at our
  shelf; a «الورشة بتوفّره» line only while it holds pieces; a line the product no longer lists while it holds pieces.
- **The month's count** covers them all; on the home's to-dos from 3 days before the month's end until it is done.
  **The week's spot check:** 5 lines, picked by a random number seeded by the ISO week (`2026-W49`), each line weighted
  1 + its moves in the 30 days before the week's Monday (at most 20) + 5 × its count differences in the 90 days before
  it (at most 3, the first count aside): the same list all week. **A count of chosen lines** takes any of them. One
  month's count and one week's spot check not finished at a time; a line in one count at a time (W-61: the month's and
  the week's leave out a line another count holds; chosen lines holding one are refused, `whCountBusy`).
- **Saving lines** (W-48, W-49): the system's number is read then (our shelf); a match is `ok`; a difference is put in
  at once (`stock.countStock` with the note's id: a shortage at first in, first out cost, Dr 5400; a surplus at the
  zero-stock price, Cr 5400) or, with the person's «فرق الجرد محتاج موافقة», waits with its value. Management:
  approve (the difference moved from the shelf as it is then, never cut at zero; counted again instead when the line
  was counted elsewhere since, W-61), count again (the line open again, blind, its try kept in `tries`), reject. A line
  saved can't be saved again unless Management asks for it.
- **Blind:** `countView` drops the system's number from a line not counted; the routes (the count screens and the stock
  item's page) drop it, the difference, the value and the tries for everyone but Management (`approvals`).
- **Waste** (W-50): lines from our shelf, a reason, photos; taken at once (Dr 5400 / Cr 1300, first in first out; owed
  when the shelf has none), or, with the person's «الهالك محتاج موافقة», waiting with its value (the pieces stay) until
  Management approves or rejects. #222 (W-81): waiting waste holds its pieces (`whHouse.wasteHeld`, `heldCheck`): a
  line's «متاح» leaves them out, and a new waste, an issue, a bulk issue or a hand-over may not use them; a count
  expects the shelf less them; approving checks the shelf still has them, a rejection frees them. No photo once
  decided (#227).
- **Cancelling a count** (#226, W-81): while nothing of it waits for Management; lines still to count become
  `cancelled` and free; lines saved stay.
- **Whole pieces** (#216, W-81; `whHouse.qtyFor`, `wholeOnly`): an item counted in pieces (or with no unit) takes whole
  numbers in every warehouse quantity; other units keep decimals.
- **Customer returns** (W-51): what an order's item used (its `use` moves) less what came back already, once the order
  shipped or was cancelled. Back to stock: a lot at the piece's average cost (`custReturn`), Dr 1300 / Cr the account its
  use went to; waste or a sample: recorded only. The item set back afterwards: its returned pieces stay used
  (`custBack`), neither put back again nor made waste (W-65).
- **Ready-made pieces** (W-52): a `ready` stock item of the item's product and of its ready design's library design
  (`designId` = the design's `readyFrom`), holding every size × colour the item takes (`stock.itemLines`): issued as an
  OUT note with `ready: true`; the item then takes nothing more (`stock.tookFor`). Not for an item with pieces at a
  workshop (W-64).

### QR labels (stage 5; `src/wh-labels.js`; W-54, W-55)
- **A label's QR** holds `WH1:<stock item id>:<size × colour id>`, each part URI-encoded (`white|M` → `white%7CM`); a
  line with no size × colour ends with `:`. The label also shows the name, the colour and size (in the screen's
  language) and the code.
- **Which lines:** a stock item's lines its product lists, but a «الورشة بتوفّره» line holding nothing.
- **Lookup order:** the QR; else a product code exactly (all stock items with it); else the name or the item's code in
  part, Arabic folded. Archived items only by their label.

### Reports (stage 6; `src/wh-reports.js`; W-56 to W-60)
- **Value:** from the lots left (at their own cost) less the pieces owed (at the zero-stock price), per place kind: our
  shelf (`main`), a workshop (`h-…`), on the way (`w-…`). Its whole is account 1300.
- **Moves:** lots in (not a transfer's own lots) and moves out; a transfer listed once, as moved; `held` runs over every
  place, so it ends at the item's stock. A count's lot or move finds its note through the count record. Who (`by`) on
  every line: a lot takes it from its note, its count, or the bill on the way (#213, W-81).
- **Losses per workshop:** from the WS and WR notes (a cancelled WS left out); `stillOut` is now, whatever the period.
  A row per workshop and unit (`unit`): metres and pieces are never added (#218, W-81).
- **Quantities of different units** are never one number: the value's `total` and `byKind` give them per unit (#218).
- **Slow-moving:** "used" is a use move (an item or a bulk issue) or a hand-over from our shelf to a workshop.
- **Count sheet:** `countableLines` (as the month's count), sorted by kind (blank, supply, packaging; W-95), name,
  code.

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

### `src/app.js` (stage 4)
| Where | What |
|---|---|
| `whReadyOf(o, it)` (new, before `whJobArgs`) | the library design an item's ready design was added from, unchanged (the shop's own `readyDesign`), else null. |
| the mount | one more dep: `readyOf: whReadyOf`. |

### `src/app.js` (the screens)
| Where | What |
|---|---|
| `approvalCounts(w)` | Management's waiting count adds `whRoutes.waitingDecisions()` (count differences, workshop gaps, waste waiting: W-71), so the badge and «اليوم» show them. |

### The camera on the dashboard (W-80)
No wiring of this chat's any more: the main chat's `src/security.js` `permissionsFor` (`7cdf0bc`, on the live branch)
sends `/admin` `camera=(self)` and every other page and file `camera=()`; this chat's own copy of the same was dropped
when the live branch was merged in. `test/wh-scan-camera.test.js` checks the headers either way.

### `public/admin.html`
The menu item «المخزن» (`data-tab="warehouse"`, after the printers & workshops), its section `#tab-warehouse` with
`#wh-root`, and the screens' styles, words and scripts (each line `<!-- wh: -->`; the words before the scripts; the QR
library before the label part).

### `public/js/admin.js`
| Where | What |
|---|---|
| the main role, the menu | `warehouse` among the roles; «المخزن» under the production tools; «الخامات والمخزون» hidden beside it (W-19, one link away for the recipes). |
| `showTab`, `refresh`, the language switch, sign-out | the tab shown and hidden, `AdminWarehouse.show({ auto })`, `onLang()`, `reset()`. |
| the end (init) | `AdminWarehouse.init({ api, ask, toast, can, access, go, sentForApproval })`. |
| `let whOut`, the queue's refresh | the cards' warehouse lines, read with the queue (`AdminWarehouseOut.data()`) for people with `wh`. |
| `whEntry` / `whLine` / `whActs`, `row(item)`, `jobPanelHtml` | the warehouse line and its button under each piece and in the job card (picture wh-4, W-69). |
| `whSlipBtn`, `sendPanel` | «📦 إيصال تسليم خامات سادة» beside «ابعت» (with `wh.workshop`; picture wh-5). |
| the page's click handler | the card's buttons (issue / use the ready piece, then the list again) and the slip button (`AdminWarehouseWs.handover`). |
| `goTo` | W-76: `{ tab: 'warehouse', wh: 'in', bill, party }` (the books' «مستني منك» line) opens «المخزن» → «استلام» on that bill's match (`AdminWarehouse.open`). |

### `public/js/admin-approvals.js`
The warehouse's cards (`AdminWarehouseDecide.draw`) in a box of the tab for Management, counted on the badge, and
«مفيش حاجة مستنية موافقتك» hidden while they show (W-71); `reset()` on sign-out. The box comes above the chips
(«الكل / مستنية…»), which filter only the list under them (#224, W-81; commit "Wiring (main chat to review):
«الموافقات»…").

### `public/js/admin-finance.js` (#219, W-81)
| Where | What |
|---|---|
| `billForNote(n)` (exported) | «سجّل الفاتورة» on a receipt note waiting for its bill: the purchase bill form with the note's supplier and one line per stock item and price, then «الموردين». |
| `saveBill` | `receiptId` sent with the bill only while the supplier chosen is still the note's, so the bill is matched to it. |

### `public/js/admin-roles.js`, `public/js/admin-staff.js`
The role and its card (stage 1); the ticks' section under the role cards (picture wh-8).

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
- Finance's older count and waste (`POST /api/admin/stock/count`, `POST /api/admin/stock/waste`, permission `stock`)
  still work as before: with no note and without the warehouse's flags. They move into «المخزن» with the stage 1
  screens (W-19); whether the old routes then go is the main chat's call.
- A count is blind on its own screen; the item's screen still shows the shelf to whoever has «يشوف الكميات» (W-48).
- The month's count is a to-do from 3 days before the month's end; locking the month (Finance's) does not wait for it.
- A customer return's cost is fixed when it comes back (the item's average cost then): a price put right later on the
  item's pieces (an owed piece settled) is not carried to the returned lot.
- A job sent to a workshop without a hand-over slip still works as before: the item takes its blanks from our shelf
  when it is done (and shows as «اتصرف بدون إذن»).
- `store.mutate` does not undo what its function changed when the function throws (only a failed write is undone).
  Every warehouse change checks everything first and changes nothing until all is well (the review of 2 Dec found
  none that change and then refuse); new code in the shared files should keep to that.
- Finance's older count (`POST /api/admin/stock/count`) is not stopped by a warehouse count in progress (W-61): a
  difference waiting for Management on a line Finance counted since is counted again rather than put in.
- A bulk issue takes production supplies (to a printer or workshop) and packaging (for us) only (W-95, replacing W-40's
  "any stock item"): an order's blanks are issued with the order or handed over on a slip.
- «سجّل الفاتورة» on a note waiting for its bill opens Finance's suppliers screen: Finance's bill form has no way in
  with the note picked yet (`POST /api/admin/bills` already takes `receiptId`); Finance enters the bill and matches it.
- «مرتجع من عميل»: the storekeeper (no `orders.view`) finds an order's pieces through the warehouse's own notes (its
  issue notes, one order or several (W-67), and the pieces used without a note), which is every piece that took stock.
- `test/e2e/admin-staff-s5.e2e.js` (another chat's) now expects the sixth role card, «المخزن».
- Other chats' browser tests follow the menu of W-19 (`// wh:`): «المخزن» after the printers & workshops and no menu
  item «الخامات والمخزون» in `admin-roles`, `admin-shell` and `finance` (`.e2e.js`); the storekeeper's role card in
  `admin-roles`; `test/e2e/helpers.js` `goTab(page, 'materials')` opens the older screen from «المخزن»'s link; and
  `admin-gifts.e2e.js` finds the gifts' stylesheet with its `?v=…`, so it uses the real wiring (whose way to
  «الخامات والمخزون» still works) instead of its own stand-in.
- W-76 adds a kind of line to the books' «مستني منك» (`billGap`, `src/acct-routes.js` books home; drawn by
  `AdminWarehouseIn.booksRow` through `public/js/admin-books.js`) and a way into «المخزن» from the books
  (`public/js/admin.js` `goTo` with `tab: 'warehouse'`). The accounting chat's screen; the line is only for `payables`.
- W-79 changes where the warehouse's first count posts in `src/ledger.js` (3300 instead of 5400, only for lots and
  moves marked `opening`); Finance's older count and every later count are as before.
- W-81 (#230): `src/app.js` `saveMaterial` (the older «الخامات والمخزون») refuses a blank brought back from the
  archive while another blank is linked to its product. #214: saving a blank linked to a product whose recipe has no
  blank writes the recipe (`db.recipes`, the older screen's), 1 per piece; a recipe with another blank is left alone.
  Still open (#214): moving a blank to another product, or archiving it, leaves the old product's recipe pointing at
  it (the item's page says so); there is no link straight to one product's recipe on the older screen (it would need
  `public/js/admin.js` `goTo`).
- W-81 (#222): an item marked done with nothing issued still takes from the shelf in `src/app.js` (`stock.useForItem`)
  and may use pieces that waiting waste holds; approving that waste then says the shelf is short (`whWasteShort`).
  A full fix needs the item-done step to call `whHouse.heldCheck` (main chat's file).
- W-80 needs the dashboard alone to use the camera (`Permissions-Policy: camera=(self)`, the main chat's
  `src/security.js` `permissionsFor`, `7cdf0bc`); until then every phone refused it there. Another screen of the dashboard that wants the
  camera later has it too; the shop's pages keep it off. The scan's browser test runs full Chromium
  (`channel: 'chromium'`): the headless shell the other tests use has no camera, not even a stand-in.
- When «المخزن» goes live: Management (or Finance) does the first count (W-17, «جرد» → «أول جرد كامل») before the
  storekeeper starts receiving, and sets the storekeeper's ticks (W-14); until an item's first count, it works as before.

## 8. Tests
`node --test test/wh-*.test.js` (with the full `npm test`). What each proves is in its first lines and test names;
`stages.md` lists them per stage.

## 9. The screens
Management approved the pictures on 3 Dec 2026 ("Yes to ur recommendations for now ( i might change chanfe decisionn later)",
#202). The screens follow them (`pictures/wh-1` … `wh-9`); where they differ, W-72 says why. Pictures of the built
screens: `screens/` (Arabic and English at 1366 px, Arabic at 360 px), saved by the browser tests
(`WH_SHOTS=<folder> PREVIEW_LOCK=off node --test test/e2e/wh-*.e2e.js`, then made JPEG as `<part>-<width>-<lang>.jpg`):

| Pictures | Screen |
|---|---|
| `home-*` | «الرئيسية»: the numbers, the to-dos, low stock, at the workshops, the latest notes |
| `items-list-*`, `items-item-*`, `items-new-*`, `items-edit-*`, `items-modes-*` | «الأصناف»: the list, an item's page, the new / edit form, the supply modes |
| `ticks-*` | the storekeeper's ticks in «الفريق والصلاحيات» |
| `in-*`, `in-saved-*`, `in-ret-*` | «استلام»: a receipt note, saved, and «مرتجع من عميل» |
| `buy-*` | «قائمة الشراء» |
| `out-*`, `card-*` | «صرف», and the warehouse line on the production card |
| `ws-*` | «المطابع والورش»: hand-over slips and returns |
| `count-*`, `waste-*` | «جرد», and the waste form |
| `approvals-*` | Management's warehouse cards in «الموافقات» |
| `qr-*` | «ملصقات QR» |
| `rep-*` | «التقارير»: the stock value, an item's moves, the count sheet |

- **One tab, its parts.** «المخزن» (`public/js/admin-warehouse.js`) draws the row of parts, each with the number
  waiting in it (from the home's to-dos), and «الرئيسية». Every other part is its own file that registers itself
  (`AdminWarehouse.register('<id>', { load, html, after, click, input, change, keydown, submit, busy, reset })`); a
  part whose file isn't on the page, or that the person may not open (labels need `wh.labels`), is left out.
- **The kit.** What a part may use of the core: `api`, `send` (a change: the answer, or null after saying why, or
  that it waits for Management), words (`t`), numbers in the person's digits (`num`, `money`, `lines`), days in
  Cairo's time, tags and rows in the pictures' style, `scan()` (the shared sheet: a label's QR with the phone's camera,
  read by the browser's own reader or else jsQR (`qrReader`, W-80), or a name or code typed), `print()`, `whatsapp()`,
  `ltr()` (a code, a note's number or something typed, kept left to right inside a sentence: the isolates U+2066 …
  U+2069, W-91), the home's data (`items`, `itemOf`, `lineName`, `partyName`),
  `open(part, opts)` and `refresh()`.
- **Who sees what.** The server already takes quantities out without `wh.qty` and money without `wh.prices`; the
  screens hide a button the person may not use (`kit.has('wh.receive')` …). A count is blind on its screen for
  everyone (W-48); its differences are Management's (W-49).
- **Every screen, both languages, phone and desk.** Words in `public/js/i18n-admin-warehouse*.js` (`[en, ar]`);
  tables stack into cards at 360 px; nothing goes sideways; buttons are at least 44 px where the pictures say so.
- **Outside the tab.** The production card's line and the send form's slip button (`public/js/admin.js`, W-69);
  Management's cards in «الموافقات» (`public/js/admin-approvals.js`, W-71); the ticks in «الفريق والصلاحيات»
  (`public/js/admin-staff.js`).
- **Tests.** `test/wh-ui*.test.js` (no page: the helpers and the words), `test/e2e/wh-*.e2e.js` (a real browser
  against a real server, per part: Management, the storekeeper with only the «المخزن» role, Finance where it
  matters; both languages; a phone at 360 px; no page or console errors).


## 10. Phase 2: several places of ours (W-82 … W-92)
Management, 3 Dec 2026: "The warehouse can be more than 1 place." The plan is `places-plan.md`; the pictures are
`pictures/pl-*` (drawn by `mockup-places/`), approved in W-90; what was built and the choices inside it, W-92. **One
place behaves exactly as before:** every new field, route answer and screen part appears only once there are two.

**«مكان التسليم» (W-93, picture `ni-w6a`):** the place called «مكان الإنتاج» / "the production place" below is shown as
«مكان التسليم» / "the sending place" since 3 Dec 2026 (nothing is made in house; our blanks go from it to printers &
workshops). Only the words changed: the code, the routes and the data still say `production`.

### Files
| File | What it holds |
|---|---|
| `src/wh-places.js` | Our places: `list`, `liveIds`, `several`, `production` / `setProduction` / `productionAt` / `orderPlace` (the production place, with its log `db.whProductionLog`), `add`, `change`, `archive`, `nameOf`, who works where (`scopeOf`, `resolve`, `worksIn`, `setStaffPlaces`), `isOurs`, `isTransit`, `TRANSIT` (`t-`). |
| `src/wh-transfers.js` | Stage 2: a transfer `TR-…` sent (`cleanSend`, `applySend`), cancelled, counted in (`cleanReceive`, `applyReceive`: good / damaged / missing) and its gap decided (our waste, 5400). |
| `src/wh-minimums.js` | Stage 4: each place's minimum (`minAt`), the company-wide level (`levelOf`, by hand: `lowHand`), the minimums sheet (`cleanSheet`, `applySheet`), what is on the way to a place (`incoming`), the refill suggestions (`refills`). |
| `src/warehouse.js`, `wh-receive.js`, `wh-issue.js`, `wh-house.js`, `wh-control.js`, `wh-labels.js`, `wh-reports.js` | Stage 3: every flow takes the place it happens at (`placeId`); stage 4: `itemRow` gives each place's numbers (`perPlace`), `toBuy` looks at every place; stage 5: `locationOf(m, placeId)`, the reports and labels per place. |
| `public/js/admin-warehouse-places.js` | «الأماكن» (Management): add, rename, address, the production place, archive, who works where. |
| `public/js/admin-warehouse-tr.js` | «التحويلات»: send, on the way, count in, the refill suggestions on top. |
| `public/js/admin-warehouse-items.js` | An item's page per place (picture pl-3a: a row per place with its shelf, on the way, at printers & workshops, the total) and «حدود الأماكن» (pl-3b: each place's minimum, the company-wide level automatic or by hand); the form's shelf per place. |
| `public/js/admin-warehouse-buy.js` | «قائمة الشراء» over every place (pl-5b): «لمين», what transfers cover instead. |
| `public/js/admin-warehouse-rep.js` | «التقارير» per place (pl-6a, pl-6b): the value of each place and the total, a count sheet per place. |
| `public/js/admin-warehouse.js` | The place switcher, and the kit's `where()`, `withPlace(url)`, `placeBody()`, `atLine()`, `ourName(id)` for every part. |

### Data
- `db.whPlaces = [{ id: 'p-…', name: { en, ar }, address?, production?, archived?, createdAt }]`; `main` gets a record only
  once named. `staff[].whPlaces = [placeId]`.
- A note carries `placeId` (none = `main`). A transfer note: `{ type: 'transfer', no: 'TR-…', from, to, status: 'sent' |
  'waiting' | 'received' | 'cancelled', lines, received? }`; its pieces sit at `t-<id>` while on the way.
- An item (or a size × colour): `minAt: { [placeId]: n }`, `lowHand: true` when the company-wide level `lowAt` was typed
  by hand (else `lowAt` is the places' minimums added up, kept as saved). `locationAt: { [placeId]: text }`: the shelf in
  each place other than `main` (whose shelf stays `location`).
- `db.whProductionLog = [{ at, placeId, before, by? }]`: when each place became the production place (kept on a reset).

### Routes (`src/warehouse-routes.js`; permissions in `src/roles.js`)
| Route | Permission | What |
|---|---|---|
| `GET/POST /api/admin/warehouse/places`, `PUT …/places/:id`, `POST …/places/:id/production`, `POST …/places/:id/archive`, `PUT …/places-of/:staffId` | Management | «الأماكن» and who works where. |
| `GET …/transfers`, `GET …/transfers/:id` | `wh` | The transfers of the places shown. |
| `POST …/transfers`, `POST …/transfers/:id/cancel` | `wh.issue` (in the sending place) | Send, cancel. |
| `POST …/transfers/:id/receive` | `wh.receive` (in the receiving place) | Count it in. |
| `POST …/transfers/:id/decide` | `approvals` | A transfer's gap: our waste. |
| `GET …/refills` | `wh` | The refill suggestions of the places shown (`routes`, with `canSend` and `senders`; `short`). |
| `PUT …/items/:id/minimums` | `wh.items` (and `wh.qty`) | The minimums sheet. |

Every other warehouse route takes `?place=<id>` (a GET: the places shown; none = the person's places, every place for
Management and Finance) or `place` in the body (a change: where it happens; none = the person's first place, or the
production place). A place the person doesn't work in: 403 `whPlaceNotYours`.

### The rules
- **Who sees what:** Management and Finance see every place; a storekeeper or the Operations cover only the places
  ticked for them (none ticked: the production place, so nothing changed for anyone from before).
- **Orders (W-84):** reserved and issued at the production place of the day the order was paid; short there with spare
  elsewhere: a transfer is suggested, never a block.
- **A transfer (W-85):** never in the books; on the way it is still in 1300 at its cost. A gap (damaged, missing) waits
  for Management, then is our waste (Dr 5400 / Cr 1300).
- **Minimums and refills (W-86):** as W-92 says; «قائمة الشراء» counts every place and what is on the way.
- **Reports (W-90 point 12):** every report follows the switcher; «قيمة المخزون» shows each place, on the way between
  them, at printers & workshops, on the way from suppliers and the total (= 1300); the count sheet is one per place with
  its shelves.

### The wiring in shared files (`// wh:`; for the main chat to review)
- `src/roles.js`: the routes above (534c675, 53fea64, c0197d6).
- `src/acct-reset.js`: `whPlaces` and `whProductionLog` kept on a reset (534c675, 87e8af4).
- `src/stock.js`: `useForItem` takes from the order's production place (in 7bb9202, marked `// wh:`); `lowStock` adds
  every open place of ours (c0197d6).
- `public/admin.html`: the places and transfers files (2526350, 105b32c).
- `public/js/admin-staff.js`: the places ticked per person in «الفريق والصلاحيات» (176b35a).

### Tests
`test/wh-places*.test.js`, `test/wh-transfers*.test.js`, `test/wh-minimums*.test.js`, `test/wh-reports-places.test.js`,
`test/wh-ui-places.test.js`, `test/wh-ui-ticks-places.test.js`, `test/wh-ui-tr.test.js`, `test/wh-ui-refill.test.js`,
`test/wh-ui-items-places.test.js`, `test/wh-ui-rep-places.test.js`; in a browser `test/e2e/wh-places*.e2e.js`,
`test/e2e/wh-ticks-places.e2e.js`, `test/e2e/wh-tr.e2e.js`, `test/e2e/wh-refill.e2e.js`,
`test/e2e/wh-items-places.e2e.js`, `test/e2e/wh-rep-places.e2e.js`. Each says what it proves in its
first lines.

## 11. Blanks and production supplies (W-95, the owner's rule and answers of 3 Dec 2026, #202)

The picture `docs/blanks-supplies/board.html` (approved) and the decision in `decisions.md` W-95. The one table of the
kinds, their words and their accounts is `src/material-kinds.js` (`KINDS`, `WORDS`, `STOCK_ACCOUNT`, `USED_ACCOUNT`):
nothing here copies its numbers.

- **Three kinds anyone adds, saved, never guessed** (the fourth, «منتج جاهز (مرتجع)», only from a return, below). `src/stock.js` `cleanMaterial` takes `kind` and, for a new item (`needKind`),
  requires it: the warehouse's «صنف جديد» (`cleanItem`) and Finance's older screen («المخزون», `POST
  /api/admin/materials`, once `src/app.js` passes `needKind: !cur`). A change that sends no kind keeps the item's.
- **Items saved before:** `src/warehouse.js` `kindOf` still reads them (a `ready` one as a blank; else a blank when a
  recipe takes it, else production supplies) so nothing breaks, `kindGuessed` flags them, `unsorted()` lists them, and
  the items screen shows «صنّف الأصناف دي» over the list (for «يضيف ويعدّل الأصناف»): the three kinds per item, `PUT
  …/items/:id/kind`. The list is gone once every item has its kind. An unsorted item opens its form with no kind picked.
  A `ready` item keeps the W-52 ready flow (`src/wh-control.js` reads the saved `ready`) until it is sorted.
- **A recipe takes blanks only:** `cleanRecipe` refuses any other saved kind (`recipeBlanksOnly`), and an item not
  sorted yet unless a recipe already takes it (`recipes`, passed by the route). An item a recipe takes can't be made
  anything else (`whKindInRecipe`). Finance's recipe dialog offers blanks only (`recipeChoices`).
- **Production supplies to a printer or workshop by name** («صرف مستلزمات إنتاج», `POST …/bulk { to: 'house', houseId }`,
  the houses as the hand-over slips pick them): spent that day, Dr 5110 / Cr 1330 by the item's kind (src/ledger.js,
  D-73), the move naming the house (`partyId`, `houseId`) for the books and the house's statement. «صرف تغليف» (`to: 'packing'`) on 5150. Blanks never in bulk.
  What a house gives back («رجوع مستلزمات», `POST …/bulk/back`): only what it holds of ours, back at its cost
  (`source: 'houseBack'` lots; the books' rule in `src/wh-issue.js`: Dr the item's stock account,
  `ledger.stockAccountOf` / Cr the account it went out on, else `ledger.usedAccountOf`). A hand-over slip refuses production supplies (`whHandoverSupply`).
- **No printing room:** an issue note's «استلم» is a production person or our packing table (`ISSUE_TO`); old notes'
  `printing` still reads («الطباعة (قبل ٣ ديسمبر)»).
- **Gifts:** the gift picker offers blanks and returned ready-made pieces (and items not sorted yet), never production
  supplies or packaging.
- **Returned ready-made pieces** (the owner's correction of 3 Dec 2026, picture `docs/blanks-supplies/returns.html`):
  `src/wh-control.js` `madeItem` (an item whose design is not a plain blank), `cleanReturn` / `applyReturn` (a made
  item's lines wait, `to: 'decide'`, the note `status: 'waiting'`, `made`, with each line's blank cost and the printer's
  or workshop's part from `db.jobCharges`, `houseCostOf`), `waitingReturns` / `returnsWaiting` (for «اليوم»),
  `returnCost`, `decideReturn` (keep: a new material `kind: 'ready'`, `returned: { noteId, noteNo, orderNo, itemId,
  designId }`, `designId` = the library design a new order matches, `gift: true`, lots `source: 'readyReturn'` at
  the full cost with `itemId`, `orderNo` and `costLines` [{ account, amount }]; waste: the note's lines become `{ to:
  'waste', made: true, itemId, costLines }`) and `wasteReady` (a kept piece
  made waste later: a WST note done at once, `returnedReady`). The books post both (src/ledger.js `postReturnedMade`,
  D-73): kept Dr 1345 / Cr the `costLines` accounts (5100, 5200); waste Dr 5400 / Cr the same; a kept piece made waste
  later is a 'waste' move, Dr 5400 / Cr 1345. Routes: `POST …/returns/:id/decide { keep }` and
  `POST …/items/:id/ready-waste` (Management: not in `src/roles.js`, so «owner-only»); the returns on `GET
  …/approvals` and the home's `todo.returnsWaiting`. `readyFor` matches only returned pieces. Screens: the return box
  (`admin-warehouse-in.js`), the cards (`admin-warehouse-decide.js`, drawn on the home for Management), the chip and
  row (`admin-warehouse-items.js`), production's line (`wh.out.readyOn`).
- **Tests:** `test/wh-kinds-w95.test.js` (through the real app), and the UI helpers in `test/wh-ui-items.test.js`,
  `test/wh-ui-out.test.js`, `test/admin-finance.test.js`, `test/admin-gifts.test.js`; in a browser
  `test/e2e/wh-out.e2e.js` (the three bulk choices), `test/e2e/finance.e2e.js` (the kind on a new item, blanks-only
  recipe).
