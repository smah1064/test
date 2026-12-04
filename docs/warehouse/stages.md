# «المخزن» Stages: what each did, its commits, its tests, what is left

The plan's §6, built on the Warehouse chat's branch (`claude/eloquent-gauss-4nkp9k`, started from the live branch
`ccr-ca2b0d23-u6zfx5` on 2 Dec 2026) and handed over once, at the end.

| Stage | What | State |
|---|---|---|
| 0 | Pictures of the 9 screens (§5), Management's yes | Drawn 2 Dec 2026; approved by Management 3 Dec 2026 (#202) |
| 1 | Items, variants, places, role and ticks, the move into «المخزن», the first count | Server and screens built and tested (2–3 Dec 2026) |
| 2 | Receipt notes and bill matching, reservations, issue, bulk issue, «to buy», «مستني الخامة» | Server and screens built and tested (2–3 Dec 2026) |
| 3 | Workshop hand-over slips, returns, the gap decision | Server and screens built and tested (2–3 Dec 2026) |
| 4 | Blind counts, waste with a photo, customer returns, ready-made pieces, approvals | Server and screens built and tested (2–3 Dec 2026) |
| 5 | QR labels and scanning | Server and screens built and tested (2–3 Dec 2026) |
| 6 | Reports | Server and screens built and tested (2–3 Dec 2026) |

## Stage 0: pictures
- **What:** the 9 screens of plan §5 drawn inside the real dashboard (signed in as Management on a test shop),
  Arabic and English, 1366 and 360 px: 36 pictures in `pictures/` (`wh-<n>-<screen>-<lang>-<width>.png`).
- **Source:** `mockup/pages.js` (the words, in both languages, and the example numbers, which add up across
  pictures), `mockup/css.js` (the pictures' own styles), `mockup/render.js` (run `node docs/warehouse/mockup/render.js
  [screen…]`).
- **Checked:** at 360 px nothing goes sideways and every button is at least 44 px (the sub-tab strip scrolls
  inside itself).
- **Questions opened:** #205 (packaging account, W-22; answered 3 Dec 2026: W-77).

## Stage 1: items, sizes × colours, places, the storekeeper, the first count
- **Started:** 2 Dec 2026, after Management's words in this chat: "Can you start coding and when i reply back you do
  the changes?" then "Yes do so" (posted on #202). The server rules first (the parts the pictures' feedback won't
  change); the screens after his reply on the pictures.
- **Server (done):**
  - `src/stock.js`: stock per size × colour and per place, transfers at cost, owed pieces per line, an item done taking
    each size × colour from its own line and nothing for «الورشة بتوفّره» (W-25 to W-29).
  - `src/warehouse.js`: stock items (kind, mode, product, sizes × colours with codes, warning levels), places, notes and
    their numbers, the first count (W-17, W-28).
  - `src/roles.js`: the role «المخزن» with Management's ticks (W-14, W-23), the Operations cover (W-15), Finance's and
    Operations' warehouse permissions (W-24).
  - `src/warehouse-routes.js`: the routes of `how-it-works.md` §4, prices and quantities taken out per the ticks (W-31),
    the first count's approval card.
  - The books: transfers never posted; the reset wipes the notes and keeps their counters and the ticks.
  - Wiring in `src/app.js` (`// wh:`, listed in `how-it-works.md` §6).
- **Tests:** `test/wh-stock.test.js` (10), `test/wh-items.test.js` (7), `test/wh-routes.test.js` (7); the full
  `npm test` passes (the fixed lists of `test/admin-roles.test.js` and `test/acct-reset.test.js` now include the new
  role and `stockNotes`).
- **Screens:** done 3 Dec 2026 ("The screens" below).

## Stage 2: in and out
- **Started:** 2 Dec 2026, right after stage 1's server, under the same words of Management's (server first, screens
  after his reply on the pictures).
- **Server (done):**
  - `src/wh-receive.js`: a bill's pieces on the way for an item the warehouse runs; receipt notes against a bill or
    before it (W-32 to W-34); matching a bill to a note, whole or in part, by Finance on the bill or by the storekeeper
    from the note (W-35); a bill cancelled (W-36); a supplier return of pieces never delivered; the books' rule (2120).
  - `src/wh-issue.js`: reservations, «مستني الخامة», issue notes, «اتصرف بدون إذن» and its confirmation (W-37 to W-39),
    bulk issue with packaging on 5150 (W-22, W-40), the «to buy» list (W-41).
  - `src/stock.js`: `planForItem` (what an item takes; `useForItem` now uses it), `repriceLot`, `familyOf`,
    `splitLot`; an issued item set back by mistake stays issued.
  - `src/warehouse.js`: «في الطريق» shown apart from «عند المطابع والورش»; reserved on each line.
  - The books: accounts 2120 and 5150 (with `docs/accounting/glossary.md`), 2120 kept by the system, a warehouse
    note's line named «إذن مخزن» and opening the stock item.
  - Routes (`how-it-works.md` §4) and wiring in `src/app.js` (`// wh:`, listed in `how-it-works.md` §6, stage 2).
- **Tests:** `test/wh-receive.test.js` (10), `test/wh-issue.test.js` (4), `test/wh-out.test.js` (5); the full
  `npm test` passes (2005).
- **Screens:** done 3 Dec 2026 ("The screens" below).

## Stage 3: our blanks at printers & workshops
- **Started:** 2 Dec 2026, right after stage 2's server, under the same words of Management's (server first, screens
  after his reply on the pictures).
- **Server (done):**
  - `src/wh-house.js`: hand-over slips (WS) from a job's send panel, by the storekeeper, Management or the Operations
    cover (W-42), only what our shelf holds (W-43); an item with a hand-over reserving, issued and taking only the rest
    (W-44); returns (WR), in one go or several: good used for the item, unused back on the shelf, spoiled and missing
    the gap (W-45); a hand-over cancelled; Management's decision on a gap, whole or piece by piece: the workshop pays or
    our waste (W-46).
  - `src/warehouse-routes.js`: the routes of `how-it-works.md` §4 (stage 3), the gap's card for «الموافقات», photos on a
    note (W-47), the home's `workshopsDue` and `gapsWaiting`.
  - `src/stock.js` (`tookFor`, `useForItem`'s `plan`), `src/wh-issue.js` (reservations and issuing from `planLeft`),
    `src/roles.js` (the routes; the cover's tick brings hand-overs with it).
  - The books: a gap the workshop pays is Dr 2150 with its party (`src/ledger.js`); its statement lists it
    (`src/finance.js`).
  - Wiring in `src/app.js` (`// wh:`, listed in `how-it-works.md` §6, stage 3).
- **Tests:** `test/wh-house.test.js` (5), `test/wh-workshops.test.js` (2).
- **Screens:** done 3 Dec 2026 ("The screens" below).

## Stage 4: control
- **Started:** 2 Dec 2026, right after stage 3's server, under the same words of Management's (server first, screens
  after his reply on the pictures).
- **Server (done):**
  - `src/wh-control.js`: blind counts: the month's full count, the week's spot check of 5 lines picked by the system,
    lines chosen (W-48); a difference put in at once or waiting for Management: approve, count again, reject (W-49);
    waste with a reason and photos, at once or once approved (W-50); customer returns back to stock at their own cost
    (W-51); ready-made pieces for a matching paid item (W-52).
  - `src/warehouse-routes.js`: the routes of `how-it-works.md` §4 (stage 4), the system's number on a count for
    Management alone, Management's list of what waits (W-53), the home's to-dos for counts and waste.
  - `src/roles.js` (the routes), `src/ledger.js` (`FIXED_CODES` exported; a return to stock is Dr 1300 / Cr the
    account its use went to, the rule in `src/wh-control.js`).
  - Wiring in `src/app.js` (`// wh:`, listed in `how-it-works.md` §6, stage 4).
- **Tests:** `test/wh-control.test.js` (6), `test/wh-control-routes.test.js` (2); `test/wh-out.test.js` and
  `test/wh-workshops.test.js` now take "today" as Cairo's day.
- **Screens:** done 3 Dec 2026 ("The screens" below).

## Stage 5: QR labels and scanning
- **Started:** 2 Dec 2026, right after stage 4's server, under the same words of Management's.
- **Server (done):** `src/wh-labels.js`: what a label's QR holds (W-54), labels for stock items or a receipt note, one
  lookup for a scan, a code or a name (W-55); the routes `labels` and `scan`.
- **Tests:** `test/wh-reports.test.js` («QR labels…»), `test/wh-reports-routes.test.js`.
- **Screens:** done 3 Dec 2026 ("The screens" below). The camera on every phone: W-80 ("After the hand-over").

## Stage 6: reports
- **Started:** 2 Dec 2026, right after stage 5's server.
- **Server (done):** `src/wh-reports.js`: the stock's value for whom sees prices (W-56), moves per item (W-57), losses
  per workshop (W-58), slow-moving lines (W-59), the month-end count sheet (W-60); the routes under
  `/api/admin/warehouse/reports/`.
- **Tests:** `test/wh-reports.test.js`, `test/wh-reports-routes.test.js`.
- **Screens:** done 3 Dec 2026 ("The screens" below).

## Review of stages 3–6 (server)
- **When:** 2 Dec 2026, an independent review of the server for stages 3 to 6, before the screens.
- **What it found and what was done (W-61 to W-66):** a count's difference cut at zero (a shortage turned into a
  surplus); a line counted in two counts at once (both differences put in); a hand-over after the item was issued
  (the same piece moved twice); a ready-made piece for an item at a workshop; a done item whose spares came back, or
  whose hand-over was cancelled, never taking them; a set back after a customer return putting the returned pieces
  back twice; Finance's older undo taking back a warehouse note's waste or count; a hand-over cancelled for pieces the
  workshop no longer held; a count's system number on the stock item's page; labels worked out again for every line.
  Each is fixed, with a test of the case it found.
- **Tests:** `test/wh-fixes.test.js` (one test per finding); `test/wh-workshops.test.js` «review, 2 Dec…»;
  `test/wh-control.test.js` and `test/wh-control-routes.test.js` (a line in one count at a time; blind on the item's
  page).

## The screens (stages 1–6)
- **Started:** 3 Dec 2026, on Management's words in this chat: "Yes to ur recommendations for now ( i might change
  chanfe decisionn later) beside the open the question i will answer later" (his yes to the 36 pictures; posted on #202).
  Earlier the same day he had agreed to coding before his reply ("Can you start coding and when i reply back you do
  the changes?" → "Yes do so"), so the core was started before it.
- **Built:** the core and «الرئيسية»; «الأصناف» and the storekeeper's ticks (wh-2, wh-8); «استلام» with customer
  returns and «قائمة الشراء» (wh-3, wh-7); «صرف» and the production card (wh-4); «الورش» and the slip from the send
  form (wh-5); «جرد», waste and Management's cards in «الموافقات» (wh-6); «ملصقات QR» (wh-9); «التقارير». The parts
  were written by helpers working in their own files, each reviewed against its picture, tested and committed by the
  Warehouse chat; the shared files (`public/js/admin.js`, `public/admin.html`, `public/js/admin-approvals.js`,
  `src/app.js`) were changed only in this chat, in the «Wiring (main chat to review)» commits.
- **Server changes the screens needed (each with its test):** W-67 (one issue note for several orders, who took
  them, the workshop's blanks on the card), W-68 (an item's own code and where it sits), W-70 (photos on a receipt;
  the suppliers' numbers on the warehouse's lists), W-71 (the warehouse's decisions on the approvals badge); a
  workshop's number and the product's name on its hand-overs; warning levels kept for a storekeeper without
  quantities; three ticks named as in the picture.
- **Commits:** `2c12215` (core), `dc95f8a` (wiring: menu, tab, files, roles), `5224e9a` (QR, reports), `1659a9e`
  (issue), `06d8d41` (workshops), `79edd31` (wiring: production card, slip button), `aa1a3d8` (items, ticks),
  `4e84746` (receiving, to buy), `0cf0975` (counts, waste, decisions), `4093c69` (wiring: approvals badge); three
  snapshots of work in progress (`ada3515`, `8408aa6`, `ac137a2`) saved while helpers worked.
- **Tests:** `test/wh-ui.test.js`, `test/wh-ui-items.test.js`, `test/wh-ui-in.test.js`, `test/wh-ui-out.test.js`,
  `test/wh-ui-ws.test.js`, `test/wh-ui-count.test.js`, `test/wh-ui-qr.test.js`; browser tests `test/e2e/wh-home`,
  `wh-items`, `wh-ticks`, `wh-in`, `wh-buy`, `wh-out`, `wh-card`, `wh-ws`, `wh-count`, `wh-decide`, `wh-qr`, `wh-rep`
  (`.e2e.js`); `test/e2e/admin-staff-s5.e2e.js` now expects the «المخزن» role card; other chats' menu tests follow
  W-19 (how-it-works.md §7).
- **QA of 3 Dec 2026:** six findings, all fixed with tests (W-74, and W-72's «·» rule in lines put together in code).
- **Pictures of the built screens:** `screens/`.
- **Not in the pictures, shown to Management at the end for his OK or changes:** the reports, the waste form, the
  customer-return form, the new / edit item form. Approved 3 Dec 2026: "1 is ok" (W-75).

## Management's answers of 3 Dec 2026
- **W-76** (answers W-73, "2. ب"): a bill whose counted pieces differ from it is a line in the books' «مستني منك»
  for Finance and Management, from the day it is counted until it is decided; «سجّل» opens the bill's match, where
  «المورد هيبعت الباقي» is now recorded (it was only a message before). Server: `billGaps`, `cleanWait`, `applyWait`
  (`src/wh-receive.js`), `POST /api/admin/warehouse/bills/:id/wait`. Screens: the line (`AdminWarehouseIn.booksRow`),
  the match card's «اتقرر …», opened from the books on that bill. Wiring (main chat to review): `src/acct-routes.js`,
  `src/acct-reset.js`, `src/roles.js`, `public/js/admin-books.js`, `public/js/admin.js`.
  Tests: `test/wh-receive.test.js` «W-76: …», `test/wh-billgaps.test.js`, `test/e2e/wh-books.e2e.js`.
- **W-77** (answers W-22, "3. ا"): packaging used in bulk stays on its own cost account 5150, as built; only the
  comments and docs changed.
- **W-79** (answers W-78, "1. ب", a question found while drawing #205's picture): the first count's differences go
  to 3300 «أرباح محتجزة», not that month's «هالك وفروق جرد». `src/warehouse.js` `applyOpening` marks them; wiring in
  `src/ledger.js`. Tests: `test/wh-stock.test.js`.
- Management's answers were posted on #202 and #205 (closed) with his OK ("2. Yes").

## The hand-over
- **3 Dec 2026:** the live branch merged in again (`deb090e`, no conflicts); `npm test` 2,137 of 2,137;
  `PREVIEW_LOCK=off npm run test:e2e` 857 of 858 (the one, another chat's `marketing-messages.e2e.js`, failed on a
  busy machine and passed twice on its own; none of its files differ from the live branch).
- With Management's OK ("Yes"), one issue opened for the main chat: `[MERGE] claude/eloquent-gauss-4nkp9k: Warehouse
  «المخزن» (stages 1–6)`, #209.

## After the hand-over (#209)
- **W-80** (the main chat's request on #202, Management's "Yes", 3 Dec 2026): the camera reads a label's QR on every
  phone. The dashboard alone may now open the camera (`camera=(self)`; `camera=()` had refused it on every phone);
  where the browser has no QR reader of its own (iPhones), jsQR 1.4.0 from `public/vendor` reads the frames, loaded
  only then. The camera policy: the main chat's own change on the live branch (`7cdf0bc`), kept; this chat's copy of it
  dropped. Tests: `test/wh-scan-camera.test.js`,
  `test/e2e/wh-scan-camera.e2e.js`.
- **W-81** (the main chat's QA batch on #202, Management's "Yes", 3 Dec 2026): #211–#227, #230, #231 and the UI/UX
  review's points 1–2 (#229), each with a test that fails before its fix. Wiring (main chat to review):
  `public/js/admin-approvals.js` (#224), `public/js/admin-finance.js` (#219).

## Phase 2: several places of ours (W-82 … W-92, `places-plan.md`)
Management, 3 Dec 2026 (#202): "The warehouse can be more than 1 place." Pictures `pl-*` approved ("Looks fine to me",
W-90); built once the QA batch (#234) was live. One place behaves exactly as before.

| Stage | What | Commits (main ones; wiring in its own) |
|---|---|---|
| 0 | 14 pictures (7 screens, Arabic and English, 1366 and 360) | `docs/warehouse/pictures/pl-*`, `mockup-places/` |
| 1 | Places and who works where; the switcher; the ticks | dd7168f, 68c7405, 88f21fc, 35a7ed3, a132a8e; wiring 534c675, 2526350, 176b35a |
| 2 | Transfers: send, on the way, count in, gaps; «التحويلات» | 4927339, 5054f21, 49fd506, dc72c44; wiring 53fea64, 105b32c |
| 3 | Every flow at its place (receive, issue, bulk, waste, returns, workshops, counts, ready-made, «مستني الخامة») | 7bb9202, 8f2425e; wiring 87e8af4 |
| 4 | Minimums per place, refills, «to buy» over all places; the item page per place and «حدود الأماكن» | a45c99b, 778135a, 37a4633, 4b34451, 112b7fe, 0c93d0b, b4e4013, f701e2b, 2d98620; wiring c0197d6 |
| 5 | Reports, count sheets and labels per place; the shelf per place | 35267d4, cdfccec, 566984d, 259aba6 (and the item form's shelves in f701e2b) |

Tests: `how-it-works.md` §10.

