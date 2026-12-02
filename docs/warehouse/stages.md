# «المخزن» Stages: what each did, its commits, its tests, what is left

The plan's §6, built on the Warehouse chat's branch (`claude/eloquent-gauss-4nkp9k`, started from the live branch
`ccr-ca2b0d23-u6zfx5` on 2 Dec 2026) and handed over once, at the end.

| Stage | What | State |
|---|---|---|
| 0 | Pictures of the 9 screens (§5), Management's yes | Drawn 2 Dec 2026; waiting for his yes |
| 1 | Items, variants, places, role and ticks, the move into «المخزن», the first count | Server rules and routes built and tested (2 Dec 2026, Management's "start coding"); screens wait for his reply on the pictures |
| 2 | Receipt notes and bill matching, reservations, issue, bulk issue, «to buy», «مستني الخامة» | Server rules and routes built and tested (2 Dec 2026); screens wait for his reply on the pictures |
| 3 | Workshop hand-over slips, returns, the gap decision | Not started |
| 4 | Blind counts, waste with a photo, customer returns, ready-made pieces, approvals | Not started |
| 5 | QR labels and scanning | Not started |
| 6 | Reports | Not started |

## Stage 0: pictures
- **What:** the 9 screens of plan §5 drawn inside the real dashboard (signed in as Management on a test shop),
  Arabic and English, 1366 and 360 px: 36 pictures in `pictures/` (`wh-<n>-<screen>-<lang>-<width>.png`).
- **Source:** `mockup/pages.js` (the words, in both languages, and the example numbers, which add up across
  pictures), `mockup/css.js` (the pictures' own styles), `mockup/render.js` (run `node docs/warehouse/mockup/render.js
  [screen…]`).
- **Checked:** at 360 px nothing goes sideways and every button is at least 44 px (the sub-tab strip scrolls
  inside itself).
- **Questions opened:** #205 (packaging account, W-22).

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
- **Left for stage 1:** the screens (the «المخزن» menu item, Finance's «الخامات والمخزون» moved into it, the item grid,
  the first count screen, the storekeeper's ticks in «الفريق والصلاحيات») with their browser tests, after Management's
  reply on the pictures.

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
- **Left for stage 2:** the screens (the receipt note, the bill match as Finance sees it on the bill form, issue to
  production on the production card and the warehouse's list, bulk issue, «to buy», «مستني الخامة» on the card) with
  their browser tests, after Management's reply on the pictures.
