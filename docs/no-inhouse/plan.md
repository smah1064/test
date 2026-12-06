# No printing in house: the plan

Management, 3 Dec 2026 (main chat): **"There is no print in house. All products are done either at printhouse(s) or
workshop(s)."** ebda3 owns no printers or machines. Every product that needs making is made by a printer or workshop
(«المطابع والورش»). The finished pieces come back to us. We check them, pack them and ship them.

Studied across the whole site (production, warehouse, books, customer pages, roles, docs, tests) on 3 Dec. Picture first
(CLAUDE.md): stage 0 is the pictures, and code starts only after Management's yes. The one exception is the bug fix in
§4.1, which restores what was already approved.

## 1. Management's answers (3 Dec 2026)

| # | Question | Answer |
|---|---|---|
| N-1 | Where do finished pieces go? | **Back to us**, then we check, pack and ship. Packaging stays with us. |
| N-2 | Who provides the blanks? | **Per product, as set.** Either we buy and keep them and hand them over with a slip, or the printer or workshop brings its own (its price includes it). |
| N-3 | A piece spoiled by the printer's or workshop's mistake | **The printer or workshop pays by default.** The job is redone free, and our spoiled blank is charged to its account. Management can switch one case to "our loss". |
| N-4 | The «فيلم DTF» tab | **Kept, as a film sent to a DTF printer.** One send covers every item on the film, and each is marked as at that printer. |
| N-5 | Delivery promises | **Standard 5 and express 2 working days, kept for now.** Change later if the real turnaround shows they are too tight. |
| N-6 | What customers are told | **"Made for you."** Keep "printed just for you". Drop the lines about our own press and "not batched / one by one". Never name the printers. |
| N-7 | When a job's price is booked | **When sent, corrected on return** (as today: 1320 until the order ships, D-57). |
| N-8 | Work at our place | **Only checking for now** (with packing and shipping, N-1). We will own some equipment in the future, so the books keep an equipment account. |

## 2. Settled by the main chat (the same spirit; Management may change any at the pictures)

- **Item steps.** The stored steps stay (`queued`, `printing`, `printed`, `shipped`), but they get new meanings:
  - `queued` means "not sent yet";
  - `printing` means "at a printer or workshop", set by the send itself;
  - `printed` means "back and checked good".
  The «ابدأ» / «خلص» buttons and «اعمل عينة واحدة الأول» go. A made item can be marked done only from «استلمناها ← سليمة ✓» (or a plan with every job back).
  Two exceptions are done directly, with no printer: a plain item (`kind: 'blank'`) and a ready-made piece from stock.
- **The customer's steps** (order page, account, emails): «بنجهّزه» / "Being made" from the day it is sent, «جاهز، وبنغلّفه» / "Ready, packing" once checked good, then «اتشحن» / "Shipped".
  The order counts as «في التنفيذ» as soon as one job is sent. Today it reads «استلمنا الطلب» until someone presses «ابدأ».
- **A sample** («محتاج عينة») is the printer's or workshop's sample, as it already is on the send panel.
- **Remakes** (N-3): «فيه مشكلة: يتعاد» opens the house-gap choice with "the house pays" ticked. The item goes back to "not sent yet" and must be sent again. The problem report's remake ("our waste") stays for our own mistakes (wrong file, wrong address).
- **The printer's or workshop's invoice** is matched against our open job charges, as the warehouse matches a supplier's bill. It is not typed as a new bill, which would count the work twice.
  - The expense type «طباعة» is archived: a printer or workshop is paid from its own account.
  - «خامات» as an expense stays for small buys.
- **Transport to and from the printers and workshops:** a general expense (6800 «مواصلات») for now, not part of an item's cost.
- **"Making" costs on the price screen** become "the expected price at the printer or workshop". They are filled in from its price list when one exists (the lowest of a product's printers), and can still be typed.
- **Goods from suppliers** are always received at our place for now. Delivery straight to a printer can come later if Management asks.
- **Ready-made pieces** (W-12, W-52) are made by a printer or workshop as a stock job. They go out with a hand-over slip that isn't tied to an order, and come back into our stock.

## 3. What changes, by area

### 3.1 Production (main chat: `src/app.js`, `public/js/admin.js` and the shared screens)

1. **The status route** (`src/app.js` ~9989–10105):
   - refuses `printing` by hand;
   - allows `printed` only after a trip that came back good (or a plan with every job done);
   - the exceptions are plain items and ready-made pieces;
   - the undo toast keeps working.
2. **Send** (`POST /items/:id/send`, ~11878) sets the item to `printing`. A plan's first sent job does the same.
3. **The «الإنتاج» screen and job card** (`admin.js` ~684, 1595–1603, 1826, 2357):
   - an unsent item has one main action, «إرسال للمطبعة/الورشة» (or «خطة شغل»);
   - Done comes only from «استلمناها»;
   - «إرجاع للقائمة» becomes «رجّعها: متبعتتش».
4. **The lists and counts** (`/api/admin/queue` ~9574, «اليوم» ~9721–9730, filters, empty texts):
   - «مستني يتبعت» counts what hasn't been sent;
   - «عند المطابع والورش» counts what is out (`tripsOut`);
   - «رجعت ومستنية الفحص» counts what is back and waiting to be checked;
   - the «الأرقام» card follows the same split.
5. **The order stage and timeline** (`orderStatus` ~354, `orderTimeline` ~580, `admin-order-filters.js`, `order.html`, `account.js`): production starts at the first send.
6. **Edit guards** (file swap ~1817/1903, book redraw ~9979, reopen ~1709) check `tripsOut(item)` as well as the status. A file can't be swapped while the job is at a printer.
7. **«فيلم DTF»** (~12064–12174, `admin.js` 166–199) becomes a film sent to a DTF printer:
   - pick the DTF printer, build the film PDF as today, and send it by the send panel's own channel (email or WhatsApp);
   - every item on it gets the trip, marked `F#`;
   - pressing on the garment, if a workshop does it, is a second step (plans).
   - Items already out are not offered.
8. **Process notes** (`process.*` in `i18n.js`) are rewritten as notes for the printer or workshop, not for our own operator.

### 3.2 Warehouse (the «Warehouse» chat, folded into its places work, §5)

1. **Blanks leave by the hand-over slip** (`wh-house.js`), not when the item is marked done.
   - When good pieces come back, the blanks are used at the house (`applyBack`, as today).
   - Done with no slip takes from our shelf as a fallback, flagged «اتسلّم للمطبعة/الورشة من غير إيصال» (never blocks, W-21).
2. **The send panel** offers the slip in the same step (W-69's two steps become one when Management agrees at the picture).
   - One slip can carry several items, like the issue note (W-67).
   - "No hand-over once issued" (W-62) goes.
3. **«إذن صرف» (OUT)** stays only for plain items and ready-made pieces going to packing.
   - The production takers and `to: 'printing'` go.
   - The bulk issue is for packing only (5150): «غرفة الطباعة» goes. (Changed by the owner's rule of 3 Dec 2026, W-95:
     «صرف تغليف» for our packing (5150), and «صرف مستلزمات إنتاج» to a printer or workshop by name (5110); see point 4.)
4. **The kinds (replaced by the owner's rule of 3 Dec 2026, #202; W-95):** «خامات سادة» / "blanks" and «مستلزمات إنتاج» / "production supplies" are two different things everywhere, never one word «خامات» for both; packaging «تغليف» is its own kind; a ready-made piece only as a customer's return Management kept («منتج جاهز (مرتجع)»). So «مستلزمات طباعة» becomes «مستلزمات إنتاج» (not «خامات بنبعتها…»): handed to a printer or workshop by name, they count as spent that day on its work (5110), and what it gives back comes into stock. A new item not linked to a product defaults to «مستلزمات إنتاج»; every item's kind is saved, never guessed (the items saved before are sorted once: «صنّف الأصناف دي»). The table: `src/material-kinds.js`.
5. **A misprint is a house gap** (W-10/W-46, N-3), not our shelf's waste. Our own waste is storage and transport damage only (the «طباعة غلط» reason goes).
6. **Ready-made pieces:**
   - a hand-over that isn't tied to an order;
   - a return of finished pieces into our stock.
7. **The places plan:** "production place" becomes **«مكان التسليم» / "the sending place"**: orders are reserved from it, and blanks go to printers and workshops from it.
   - «مستني الخامة» and «قرب يخلص» also count our pieces already at the house the job goes to.
8. **Decisions to update:** W-1, W-8, W-11, W-15, W-39, W-40, W-42, W-43, W-50, W-52, W-62, W-63, W-67, W-69, W-84, W-90.2.
   - Record N-1 to N-8 as a new decision naming them.
   - Update README §2.11, §3.3, §3.6, how-it-works §5 and §7, and the glossary.

### 3.3 The books (main chat: `src/accounting.js`, `src/ledger.js`, `src/stock.js`, `public/js/admin-finance.js`)

1. **Bug, now:** an embroidered item's embroidery is counted twice in «الأرباح والطلبات» and the statistics (`accounting.js` ~261–271). A house's charge replaces only the typed print cost, while the workshop's embroidery job is one of those charges.
   - Fix: once an item has a priced job, all its making (print, embroidery, other) comes from the jobs. Only the blank and the packaging stay from the typed costs.
2. **The old per-side materials path** (`stock.planForItem` per-side lines, `atHouse`, `recipeCost`, `admin-finance.js` ~409/2653/2662/2999) goes. New per-side lines are already refused, so it only affects old saved lines.
3. **Made but no charge:** an item marked done with no priced job is flagged in «الأرباح والطلبات» as «اتعمل ومفيش حساب للمطبعة/الورشة». Plain and ready-made items are exempt.
4. **The printer's or workshop's invoice** is matched to its open job charges (§2). The «طباعة» expense type is archived.
5. **Wording:**
   - 1500 «الماكينات والأجهزة» becomes «الأجهزة والمعدات» (kept for future equipment, N-8), with examples that aren't a DTF printer;
   - 6500 becomes «أجهزة ومكتب»;
   - 1300 and 5100 become «القطع السادة والخامات»;
   - the price screen's «الطباعة (أول وش)» becomes «سعر المطبعة/الورشة (أول وش)»;
   - «الطلب بيتطبع عادي» becomes «الطلب بيتعمل عادي».
6. **Docs:** `docs/accounting/README.md:185` (D-57 goes through 1320); D-50 to D-52 and decision 11 are reworded for equipment.

### 3.4 What customers read (main chat: `public/js/i18n*.js`, `src/notify.js`)

- **The home page:**
  - «نطبعه قطعة قطعة… دورها على ماكينة الطباعة. مفيش إنتاج بالجملة» / "its own turn on the press, nothing batched" becomes "made for you" without the press or "not batched" (`home.step2`, `home.lead`);
  - the same for «بتتطبع واحدة واحدة» (`i18n-aftercare.js` 46–47).
- **The item steps** on the order page and in emails (§2): `item.queued/printing/printed` and their `.make` versions.
- **The proof email:** "Message from the print shop" becomes "Message from ebda3" (`notify.js:762`).
- **What stays as is:** "printed just for you", "we print what you approved", the design check before printing, and the guarantees ("we make it again"). The privacy page already names the printer or workshop that makes the item.
- **Changed later (owner, 4 Dec 2026, #259):** the customer texts that say "we print" (eighteen: the proof, home, guarantee, photo, rights, privacy, calendar and change-needed email texts) now say it neutrally («قبل ما يتطبع» / "before it's printed"; the guarantee «نعملهالك تاني»). "Printed / made just for you" follows #246 and #253. The dashboard's "print queue" texts now say «مستني يتبعت» / "waiting to be sent".

### 3.5 Roles, team and docs

- **Operations' texts:** «مراجعة وتنفيذ وشحن» becomes «مراجعة، وبعت للمطابع والورش، وفحص، وشحن», and «ينفّذ الشغل» becomes «يبعت الشغل ويستلمه». There is no printer-operator role to remove.
- **Warehouse ticks:**
  - «يصرف للإنتاج» merges into «يسلّم للمطابع والورش»;
  - «يصرف للتشغيل» becomes «يصرف للتغليف».
- **Docs:**
  - the project README (the "one item on the press" dashboard text; "printing houses" becomes "printers & workshops");
  - `docs/uiux/order-gathering-2026-11-28` (the "in-house" answer is replaced by N-1);
  - `docs/research/product-additions.md` (the heat-press notes).
- **CLAUDE.md:** one owner-decision line, "No printing in house (3 Dec 2026)".
- **Also found:** the project README still says cash on delivery (line ~122). Prepayment only; it goes.

## 4. Stages

0. **Pictures** (main chat), Arabic and English, 1366 and 360:
   - the «الإنتاج» screen and job card without Start/Done;
   - «اليوم»'s new counts;
   - «فيلم DTF» sent to a DTF printer;
   - the customer's order page steps;
   - the send panel with the hand-over slip in it (from the Warehouse chat's screens);
   - matching a printer's invoice.
   Code only after Management's yes.
1. **Bug fix now** (no picture: it restores the approved books): the embroidery double count (§3.3.1), with a test.
2. **Production** (§3.1, points 1–6, 8), the customer's steps and texts (§3.4), roles' texts (§3.5).
3. **«فيلم DTF»** sent to a DTF printer (§3.1.7).
4. **The books** (§3.3, points 2–6).
5. **Warehouse** (§3.2), by the Warehouse chat as part of its places stages, with its own pictures. It uses stage 2's "sent" and "back good" events.
6. **Docs and CLAUDE.md** (§3.5), then the full gate and release.

**Tests.** Many tests mark an item done by hand (`status: 'printed'`), so they get a helper that sends it and brings it back good. Every rule above is tested in Arabic and English, at 1366 and 360.
- **Must hold:** a plain item and a ready-made piece still go straight to packing; the books balance; nothing scrolls sideways.
