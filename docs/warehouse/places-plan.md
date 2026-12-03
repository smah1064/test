# «المخزن»: several warehouses (phase 2): the plan

Management, 3 Dec 2026 (main chat): **"The warehouse can be more than 1 place."** This replaces W-2's "one warehouse of ours
for now" (record it as a new decision that names W-2; W-2 stays, marked replaced). Built by the «Warehouse» chat **after**
its current fix batch (#202 comments of 3 Dec: #211–#227, #230, #231, #229 points 1–2, the iPhone QR fallback) is live, so
the two never collide. Picture first (CLAUDE.md): stage 0 is the pictures, code only after Management's yes.

## 1. Management's answers (3 Dec 2026)

1. **What:** another warehouse of ours (a second store room at another address), more later. Management adds and names
   them in the screen; today's `main` is renamed by him (e.g. «المخزن الرئيسي»).
2. **Who:** each storekeeper works in the place(s) Management ticks for him; he sees and moves stock only there.
   Management and Finance see every place. (The Operations cover, W-15, is per place too.)
3. **Orders:** one place is the **production place** (Management chooses it; `main` to start). Orders are reserved and
   issued from it. When it is short and another place has the piece, the system suggests a transfer (never a block, W-21).
4. **Transfers between our places:** two steps. Place A sends (a transfer slip `TR-…`, the pieces show «في الطريق» to
   B), place B counts them on arrival. Any gap (missing, broken) goes to Management, as the workshops' returns do (W-10).
5. **Low stock and «to buy»:** both. Each place may have its own minimum per item (or size × colour): a place under it
   gets a **refill** warning that suggests a transfer from a place that has spare. The «to buy» list looks at **all
   places together**, so we never buy what another warehouse holds.
6. **Receiving:** goods go to the place that counts them in (the storekeeper picks his place; default his own). The bill
   is unchanged.
7. **Counting:** each place is counted separately, with today's rules (blind; month end + weekly spot checks), by its own
   storekeeper; differences to Management's approval as now.

## 2. The rest, settled by the main chat (the same rules as today; Management may change any at the pictures)

- **Waste, customer returns, bulk issue:** at the place where they happen (the storekeeper's place).
- **Workshops:** a hand-over slip goes out from any of our places; the return comes back to any of them (default: the
  place that sent it).
- **Ready-made pieces:** may sit in any place. The production card's «فيه قطعة جاهزة» says where. One outside the
  production place is offered with a transfer.
- **«مستني الخامة»** (W-38): counts the production place's shelf, then says «فيه في <مكان تاني>» when another place has it.
- **QR labels:** the label names the item and its size × colour (the same in every place); the shelf/bin `location` is
  kept **per place**.
- **Reports:** every report can be filtered by place, with «كل الأماكن» as the default for Management and Finance. Stock
  value shows each place and the total. The count sheet is per place.
- **The books:** unchanged. 1300 is all our stock wherever it sits (our places, workshops, on the way between places).
  A transfer is never in the books (W-27), and in transit it still counts in 1300. A transfer's gap is decided like a
  workshop's: our waste (5400). There is no third party to charge.
- **Approvals:** every card names its place.
- **A new place starts empty.** Its stock arrives by transfer or by receiving. A place can also have its own first
  count (W-17/W-28 per place) if goods are already there.
- **Archiving a place:** only when it holds nothing and nothing is on the way to or from it.
- **Existing data:** nothing rewritten (W-26 holds). Every record with no `placeId` is in `main`, which simply gets the
  name Management gives it.
- **Phone:** a storekeeper with several places has a place switcher at the top of «المخزن». With one place there's no
  switcher: the screens look as today.

## 3. Data (a proposal; the chat may refine it and say so in its [MERGE])

- `db.whPlaces = [{ id, name: { ar, en }, address?, production?: true, archived?, createdAt }]`. `main` exists without
  a record until Management names it; ids `p-<uuid>`. The existing kinds stay: `h-<houseId>` (a workshop) and `w-<partyId>`
  (on the way from a supplier).
- **In transit between our places:** a place `t-<transferId>` (like `w-`), so stock on the way is still counted, valued
  and shown «في الطريق من … إلى …».
- **Staff:** `staff[].whPlaces = [placeIds]` (empty = every place, for Management and Finance); the ticks screen gets a
  «الأماكن» row per storekeeper.
- **Minimums per place:** `materials[].minAt = { [placeId]: n }` (and per variant), next to today's `lowAt` (the
  company-wide one used by «to buy»).
- **Notes:** a new type `transfer` (`TR-…`), sent → received (good / spoiled / missing), each line per size × colour,
  using `stock.transfer` (W-27) twice (A → `t-`, `t-` → B).

## 4. Screens (stage 0: draw them first, Arabic and English, 1366 and 360)

1. «المخزن» home with the place switcher, and each place's to-dos (to receive, to issue, transfers to send/receive,
   refills, counts).
2. «الأماكن» (Management): add, rename, set the production place, archive; who works where.
3. The item page: stock per place (rows) × size × colour, with each place's minimum.
4. A transfer: send (pick items and sizes, from → to), on the way, receive (count, gaps).
5. Refill suggestions: «المخزن التاني محتاج ١٢ تيشيرت أسود M: فيه ٤٠ في الرئيسي» → one tap to a transfer.
6. Reports with the place filter; stock value per place and total.
7. The storekeeper's ticks with «الأماكن».

## 5. Stages

0. **Pictures** of §4, shown to Management in the Warehouse chat; code only after his yes.
1. **Places and who works where:** `whPlaces`, the switcher, the ticks, every list and screen filtered by place; nothing
   changes for a company with one place.
2. **Transfers:** send / on the way / receive / gaps to Management; refill suggestions.
3. **Every flow per place:** receiving, issue (from the production place, with the transfer suggestion), bulk issue,
   waste, returns, workshops (out from / back to), counts per place, ready-made, «مستني الخامة».
4. **Minimums and «to buy»:** per place minimums and refills; «to buy» over all places.
5. **Reports and labels:** the place filter, per-place value, count sheets; `location` per place.

**Tests:** every rule above, with two places, in Arabic and English, 1366 and 360, as the storekeeper of one place, of
two places, Finance and Management.
- **Must hold:** one place behaves exactly as today; the books are unchanged; 1300 equals the stock value with goods in
  transit; nothing scrolls sideways.
- **Then:** the full `npm test` and `npm run test:e2e`, the docs (`decisions.md`, `how-it-works.md`, glossary) updated, and
  one `[MERGE]` at the end after asking Management.
