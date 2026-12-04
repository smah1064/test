# Lens: EASIER. The work takes fewer steps and nobody has to remember

Task 2026-12-04-admin-panel. UX designer, 4 Dec 2026. Read only: `brief.md`, `study/decisions-digest.md`,
`study/findings-all.md` (all 313 findings with their cross-check), `study/verify/process-order.md` §B and §D,
`study/verify/process-stock-money.md` §1B, §1D, §2B, §2D, and section 2 (the jobs tables) of `area-orders.md`,
`area-production.md`, `day-ops.md` (with its busy day §3 and hand-offs §4), `day-office.md` (same), `area-warehouse.md`,
`area-money.md`, `area-books.md`, `area-backoffice.md`, and `ia.md` §3 (the depth table). `words.md` and `visual.md` have
no jobs table. Nothing here is new: every number is quoted from a report, with its finding id or job id. No server
was started and nothing was photographed.

How to read the ids: a finding is `XX-nn` (table in `findings-all.md`). A job is named by its report and its own id:
OR J2 = `area-orders.md` job J2; PR = `area-production.md` (its rows have no ids: named by their words); DO O3 =
`day-ops.md`; DF J-F1 = `day-office.md`; WH SK2 = `area-warehouse.md`; MO J5 = `area-money.md`; BK F2 =
`area-books.md`; BO = `area-backoffice.md` (named by words); IA J05 = `ia.md` depth table. "x-check" = the
cross-check's verdict in `findings-all.md`; where it corrected a number, the corrected number is the one I use.

---

## 1. Today's numbers, job by job

All on a phone (360 × 780, Arabic) unless said. **How often is my estimate in every row** (no report measured it),
from the process maps and the busy-day sections; "(said)" where a report says it. Counting rules differ between
reports: IA counts taps without typing and from «اليوم»; PR and DO count typing as taps; DF counts fields apart.
So two reports' counts for one job are compared only where the rule is the same, and the row says which I trust.
"Busy day" = where it gives way at ten times today's work (DO §3, DF §3), or the hard spot the walker saw.

### 1.1 Operations (and Management doing Operations' work)

| Job | How often (est.) | Taps | Screens | Scroll | Fields | Where it breaks on a busy day; which number I trust |
|---|---|---|---|---|---|---|
| Morning look at «اليوم» (DO O1) | daily | 0 | 1 | 2,301 px (3 screens), 13 cards | 0 | 3 of 13 cards are stock he cannot act on (DO-15); «١٤» above «٩» for one name (DO-06, x-check: 5 unpaid pieces) |
| Find an order from a WhatsApp code (OR J1; IA J10) | many / day | 2 | 2 | 0 | 1 | the list stays filtered to one order afterwards (OR-09) |
| Approve one design (PR; DO O2; IA J02) | many / day | 3 | 2 | 2 scrolls (PR) / 0 (IA) | 0 | the card vanishes; nothing leads on to send it (DO-20, PR-13). All three agree on 3 taps |
| Ask the customer for changes (PR) | daily | 4 | 2 | 2 scrolls | 1 note | the button is in the bottom bar, the note box two screens up (PR-13) |
| **Send one job** (PR; DO O3; WH OP1; IA J01) | many / day (the most repeated job) | 4 + close (PR, DO); 5 (WH); 2 to reach the panel (IA) | 3 + WhatsApp | DO 4,772 px; WH ≈4,100 px; x-check DO-03: **4,682 px at 360, 3,416 at 1366** | 1 (the day) | every choice in the form throws the card back to its top (DO-03 x-check); the foot's main button folds the form (DO-04). 30 sends = 120 taps, 30 dates, 30 WhatsApp trips, ~143,000 px (DO §3). I trust the x-check's scroll; IA's 2 taps stop before the form |
| Send with the blanks slip (PR) | many / day | 4 + close | 2 | as above | 1 | works (#261); the row then still says «جاهز للصرف» (DO-16; WH-02 x-check did not see it: §6) |
| Send a DTF film (DO O4; PR; IA J09) | daily (est.) | 2 + 3 + 1 field, then refused (Ops) | 2 | 3.4 screens (IA) | 1 | Operations is refused at the end (DO-02 = PR-06); Management is refused twice for pre-ticked cancelled / unpaid pieces (PR-01 = DO-01) |
| Move a job's steps by hand (PR; DO O6) | many / day | 7 (PR, from the menu); 4 (DO) | 3 | 3 scrolls (PR) | 0 | the board is behind «المزيد» (DO-17); one tap and one save per step (PR-11) |
| Chase a late job (PR; DO O5; IA J03) | daily | 5 (PR, DO); 3 (IA) | 2–3 + WhatsApp | 0.5 screens (IA) | 1 | the card opens the board on «الكل» (DO-05, IA-02); the day dialog opens on the old day (DO-21). 10 late jobs: acceptable (DO §3) |
| Look at a sample (PR; DO O7; IA J11) | weekly (est.) | 2 + close (PR); 3 (DO, IA) | 2–3 | **2,697 px** (DO); 2,735 px at 360 after a reload (DO-05 x-check) | 0 | after any chip the counted job is not on screen at all (DO-05) |
| Piece back «استلمناها» (PR; IA J04) | many / day | 1 (PR, on the row); 2 (IA) | 1–2 | 2.9 screens (IA) | 0 | 40 pieces back = 40 taps, each redrawing the list; no "took all this house brought" (DO-12) |
| Check fine «سليمة ✓» (PR; DO O8; IA J05) | many / day | 1 (PR); 5 with the way in (DO); 2 (IA) | 2 | IA J05 7.1 screens; x-check IA-02: **7.0 screens (6.1 of scrolling) at 360, 3.9 at 1366** | 0 | 40 back + checks = 80 taps (DO §3). The card opens «الإنتاج» at its top (DO-07) |
| Check with a problem (PR; DO O9) | daily | 2 + 1 field, then a full second send (4 + 1) (PR); 3 (DO) | 2 | **5,589 px** (DO-07) | 1 | the same action is «فيه مشكلة: يتعاد» here and «فيها مشكلة» on the board (DO-08) |
| Pack and ship a ready order (OR J8; PR; DO O10; IA J06) | many / day | 5 from search (OR); 4 + close (PR, DO); 2 + 3 (IA) | 2–3 (+ a tab) | 400 px (DO); 0.2 screens (IA); the gather card 6,165 px down «الإنتاج» (OR J8) | 2 (courier, tracking) | the ship box refuses from a stale copy until a reload (PR-02); 10 orders: acceptable (DO §3) |
| Try to ship an order not done (OR J9) | daily (est.) | 3 | 2 | 0 | 1 | the main button invites it (OR-02) |
| Mark delivered (OR J10; DO O11; IA J07) | many / day | 3 (OR); 4 (DO, IA) | 2–3 | chip 471 px off screen (DO-18) | 0–1 | no list of "shipped, not marked delivered" (DO-19); 20 orders = 80 taps after finding each (DO §3). OR J10 starts in an open order; I trust 4 |
| A three-piece order, paid → shipped (PR, POD-1010) | daily (est.) | **26**, + 5 after a refused ship = 31 | 3 job cards + order panel twice + a reload | 14 scrolls (x-check: 13) | 5 | three sends, three WhatsApp messages to the same printer (PR-03) |
| An eight-piece order, paid → shipped (PR, POD-1008) | weekly (est.) | ≈52 *computed* (x-check: computed, not walked); 21 + 5 walked for the rest | same | 9 scrolls | 10 | its pieces sit in four groups; 11 screens to answer "what is next" (PR-04) |
| Pack with «قائمة التعبئة» (PR) | many / day | 1 + ticks | a dialog (a new tab, DO O10) | — | 0 | «لزقها لي» only in the wrap's size text (PR-14) |
| Answer a customer problem (OR J12; DO O12; IA J08) | daily | 3 | 2–3 | 0 | 0–1 | opening the order from it loses the problem (OR-14) |
| A call in the middle of a send (DO O13) | daily (said: "the other daily interruption", DO §3) | 6 to answer + ~5 and 1 typed and ~1,500 px to get back | 4 | ~1,500 px + the send panel again | 1 + 1 | the half-done send is lost (DO-11) |
| Cancel an order (OR J6) | weekly (est.) | 6 via list, 4 via search (Mgmt); 5 (Ops, waits) | 2–3 | button at y 1,600–2,070 in the panel | 2 | after Ops' request the order shows nothing (OR-04) |
| Add a team note (OR J11) | daily | 2 | 0 | at the panel's end | 1 | fine |
| A customer's orders from their account (OR J13) | weekly (est.) | 4 | 3 | — | 1 | the filter stays on the list after (OR-09) |
| Answer a rights request (IA J12; BO) | rare (est.) | 3 (+ note) | 1–3 | 2 scrolls (BO) | 1 | Operations must ask Management to pause the design (BO-10) |

### 1.2 Finance

| Job | How often (est.) | Taps | Screens | Scroll | Fields | Where it breaks on a busy day; which number I trust |
|---|---|---|---|---|---|---|
| **Confirm a transfer** (OR J2; DF J-F1; IA J13) | many / day (the first step of the whole work) | 7, 5 without the picture (OR); 6 (DF); 4 without typing (IA) | 3 + dialog | the "done" line 1.3 screens below (OR-10) | 1 | the card opens all 7 unpaid, 2 cancelled, newest first (DF-03, IA-04); no "next" after saving (DF-16). 30 transfers = 180 taps + hunting, ~11,000 px of list (DF §3). OR and DF agree within the picture tap |
| Paid less (OR J3) | daily (est.) | 6 | 2 | result out of sight | 1 | the box says «العميل لسه ما رفعش صورة تحويل» above the screenshot (OR-11) |
| Paid more, over 5% (OR J4) | weekly (est.) | 4 + 2 (Mgmt) | 2 + 2 | Mgmt's card at y 3,258 (OR-21) | 1 | the order only says «مستني موافقة الإدارة» |
| Money arrived, no screenshot (OR J5) | weekly (est.) | 4 | 2 | — | 1 | clean |
| Refund after a cancel (OR J7; IA J17) | weekly (est.) | 8 (OR); 4 (IA) | 3 | ~1 screen | 2 | nothing tells her a refund is due (OR-05, DF-07, IA-15); the chip needed «شيل الفلاتر» first (OR J7) |
| Record an expense (DF J-F2; MO J2; IA J14) | daily | 6 (DF); 8 (MO); 1 + form (IA) | 2 | form's first field 838 px down (IA) | 2 + type + place | "1,5" saved as 1.50 with no question (MO-01); Management's card says «أخرى» (DF-02). DF and MO counted picks differently; both are walked |
| Pay a printer or workshop / supplier (DF J-F3; MO J6; IA J16) | weekly (said, MO-27) | 4 (DF, MO); 3 (IA) | 2–3 | 0.5 (IA) | 1–3 | one row at a time; 30 bills = 30 dialogs, each amount typed though shown above (DF §3) |
| Price a job sent with no price (DF J-F4; MO J8) | daily (est.) | ≥ 4 (DF); 6 (MO) | 3–4 | the printer's page is 3,113 px (DF) | 1 | DF walked to the row only; I trust MO's 6 |
| Record a supplier's bill (DF J-F5; MO J5; IA J15) | weekly (est.) | ≥ 3 to open (DF, IA); 9 (MO) | 2–3 | form 2,172 px (MO) | 3+ | a 33-row item list and a second «الصنف» box (MO-18) |
| Match a printer's or workshop's invoice (MO J7) | monthly (est.) | 6 | 4 | — | 2 | the period starts last month: 4 of 7 jobs ticked (MO-07) |
| A return or discount from a supplier (MO J9) | monthly (est.) | 4 to open | 3 | — | 2–4 | all 33 stock items, not this supplier's (MO-20) |
| A statement for another period (MO J10) | monthly (est.) | 6 | 3 | — | 2 | good |
| Change a product's cost (MO J3) | weekly (est.) | 4 | 2 | — | 4 | the real price is on another screen (MO-05) |
| Propose a delivery price (MO J4) | rare | 3 | 2 | — | 1 | clear |
| See paid and unpaid (MO J1) | daily | 1 (+1) | 1 (+1) | first figure at 490 px (MO-14) | 0 | the link says 5 and opens 7 (MO-06) |
| Move money between places (DF J-F6; BK F5; IA J18) | weekly (est.) | 5 (DF); 9 with a fee (BK); 2 to the dialog (IA) | 1 + dialog | 0 | 1–2 + picks | more than a place holds: no question, InstaPay −700 (BK F8, BK-21) |
| What the books wait for: cheques, bill differences (DF J-F8; BK F1) | daily | 2–3 + scroll | 2 | «مستني منك» at y 986 | 0 | nothing on «اليوم»: a 9,018 EGP difference and a cheque 5 days late wait there only (DF-06, BK-03) |
| Record a received cheque (BK F2) | weekly (est.) | **14** | 2 + form | — | 6 + a pick of 57 | the list of 57 has no customer (BK-04) |
| Cheque deposited, cleared, bounced (BK F3, F3x) | weekly (est.) | 7; 5 | 2 | — | 0 | smooth |
| A receipt by hand (BK F4) | weekly (est.) | 6 (8 to change the account) | 2 | — | 2 | no "from whom": the receipt prints «استلمنا من: —» (BK-08) |
| Count the cash place (BK F6) | weekly (est.) | 4 | 1 | — | 1 | fine |
| Find one customer's payment (BK F7) | weekly (est.) | 4 | 2 | the cash list is 10.7 screens, no search (BK-07) | 1 | only «الإيصالات» has a search |
| Excel for the accountant (BK F9) | monthly | 4 | 2 | — | 0 | fine |
| A withdrawal over the limit (BK F10) | rare | 8 | 1 | — | 1 + picks | fine |
| Her requests and their answers (DF J-F7; BO) | daily | 1 (DF, from the card); 3 or 0 (BO) | 1–2 | — | 0 | no message either way (BO-08) |
| Pause a coupon (BO) | rare | 4 | 1 + dialog | 2 scrolls | 0 | the question promises an effect that waits (BO-02) |

### 1.3 Storekeeper

| Job | How often (est.) | Taps | Screens | Scroll | Fields | Where it breaks on a busy day; which number I trust |
|---|---|---|---|---|---|---|
| See today's work (WH SK1) | daily | 1 | 2 («اليوم» → «المخزن») | first to-do at y 604, its button under the bar | 0 | «اليوم» holds nothing for him (IA-05, DF-04, WH-07) |
| Receive a bill's goods (WH SK2; DF J-W1; IA J22) | daily (est.) | 6 (WH, DF for 3 lines); 3 (IA) | 2 | 2.4 screens (IA) | 1 per line | success lands inside a new «مسودة» (WH-13); no field for damaged pieces (WH-12) |
| Hand a slip over «سلّم» (WH SK3; IA J23) | many / day | 3 | 2 | the row at 1,149 px on the home (IA-05 x-check) | 0 | the tab has no count (WH-02); only the home row says it waits |
| Count our blanks back from a printer or workshop (WH SK4; DF J-W3) | many / day | 5 (+1 strip) (WH); 5 + 1–3 per line (DF) | 2 | the four fields ~1.5 screens down (WH-10) | 1–3 per line | nothing tells him it came back (WH-03); every box starts at 0 (DF-15): 12 slips ≈ 72 taps (DF §3) |
| Issue to packing (DF J-W2) | daily | 4 | 1 | success line 2,554 px down (DF-19) | 0 (1 choice) | the same button takes blanks of jobs about to be sent (DF-01, WH-01) |
| Give production supplies to a printer or workshop (WH SK5) | daily (est.) | 9 | 2 | form ~3 screens down «صرف» (WH-09) | 1 | 13 supplies for every house (WH-19) |
| This week's count (WH SK6; DF J-W4; IA J24) | weekly (said) | 8 (+1 strip) for 5 lines (WH); 7 (DF); 3 to the form (IA) | 1–2 | 2.1 (IA) | 1 per line | «جرد» is tab 7 of 10, off screen (WH-06); after saving, his «اليوم» says nothing waits (DF-08) |
| Record waste with us (WH SK7) | weekly (est.) | ≈9 (not saved) | 2 | at y 1,642 of «جرد» (WH-18) | 2 + photo | — |
| A customer's return (WH SK8) | weekly (est.) | ≈6 (opened) | 2 | ~2 screens down «استلام» | 1 | — |
| How many of X on the shelf (WH SK9) | daily (est.) | 5 | 3 | — | 1 | 38 × 29 px cells (WH-17) |
| Send the to-buy list (WH SK10) | weekly (est.) | 3 (+1 strip) | 2 | the list is 7.8 screens (WH-15) | 0 | nobody named to order (1D hand-off 3) |
| The top search (DF interruptions) | daily (est.) | — | — | — | — | finds nothing for him, shows nothing (DF-09, IA-16) |

### 1.4 Management

| Job | How often (est.) | Taps | Screens | Scroll | Fields | Where it breaks on a busy day; which number I trust |
|---|---|---|---|---|---|---|
| Morning look (DF J-M1) | daily | 0 | 1 | **2,841 px, 3.6 screens, 18 cards** | 0 | his decisions sit among Operations' and Finance's cards (DF-13, IA-12, VS-02) |
| Approve a team request (DF J-M2; BO; IA J19) | many / day | 2 | 1–2 | DF y 3,712 of 5,518; BO **y 2,254 (2.9 screens), 6 scrolls**; IA 3.6 screens | 0–1 | the warehouse block comes first (BO-01, DF-05). 40 warehouse lines ≈ 13,000 px above the team's requests (DF §3). I trust BO's numbers: the x-check measured y 2,254 again |
| Refuse with a note (BO) | daily | 3 | 1 + dialog | 0 | 1 | the card shows only the new text (BO-05) |
| Warehouse count differences (DF J-M3; WH M2) | weekly | 2–3 | 1 | — | 0 | «اعتمد الكل» asks nothing (DF-22) |
| **Decide a returned piece** (DF J-M4; WH M1; IA J20) | weekly (est.) | 2 | 1–2 | DF 5 screens (y 3,323); WH 3.6 screens; IA ≥2.2; **x-check WH-04: 2.4 screens (y 1,852)** | 0 | «هالك» is one tap, no question, no Undo (WH-04). I trust the x-check |
| Late printer or workshop (DF J-M5) | daily | 3 | 2 | board on «الكل», 14 jobs, 5,975 px | 0 | card 1, board 4 (DF-12; x-check: 1 late + 3 at risk) |
| Sample photo (DF J-M6) | weekly (est.) | 4 | 2 | — | 0 | board not filtered |
| Design review (DF J-M7) | daily | 2 | 2 | — | 0 | fine |
| Change a selling price (IA J21) | weekly (est.) | 3 (+ typing) | 2 | **7.4 screens** to the first field | 1+ | a 4,467 px list; search not focused |
| Review two box spends (BK M1) | weekly (est.) | 8 | 3 | spends 2 screens below the landing (BK-09) | 1 | not on «اليوم», not in «الموافقات» (BK-03) |
| Open a sub-box (BK M2) | rare | 10 | 2 | — | 2 + pick | fine |
| December payroll (BK M3) | monthly | 10 | 2 | — | 2 | the question says 12,500; 17,980 booked (BK-02; x-check: only within 0.7 s) |
| Give an advance (BK M4) | monthly (est.) | 11 | 2 | form at the bottom of 4 screens (BK-26) | 1 + 2 picks | 20 px radios |
| A partner takes money (BK M5) | rare | 7 | 2 | — | 1 | two places for it (BK-14) |
| Lock a month (BK M6) | monthly | 5 | 2 | 5 screens down «إعداد الدفاتر» | 0 | locks at once, no question (BK-19) |
| Cancel a receipt made by mistake (BK M7) | rare | 7 | 2 | — | 1 | «الغي الإيصال» / «إلغاء» (BK-25) |
| Add a monthly expense (BK M8) | rare | 11 | 2 | 4 screens down | 2 + pick | — |
| Any books job on his phone (BK §2) | daily (est.) | **4 taps of travel first** | — | — | — | «الحسابات» is not on his bar (approved, #67) |
| Change the payment hold (MO J12) | rare | 4 | 2 | 4 scrolls | 1 | under delivery prices |
| Approve Finance's expense (MO J13) | daily | 2 to «الموافقات» | 2 | as above | 0 | type shown as «أخرى» (DF-02) |
| Find who changed a product (BO) | weekly (est.) | 3 | 1 | 2 scrolls | 0 | 475 lines, no "what" filter (BO-13) |
| Turn a member off; add one (BO) | rare | 4; 5 | 1 + dialog | 4; 3 scrolls | 0; 2 | the screen is 8.2 phone screens (BO-12) |
| Backup; make the site private (BO) | rare | 4; 4 | 1 | 2 | 0 | fine |
| Correct a wallet (OR J14) | rare | 6–7 | 2 + form | — | 2 | the two buttons on all 13 rows (OR-24) |

### 1.5 Catalogue and Marketing

| Job | How often (est.) | Taps | Screens | Scroll | Fields | Where it breaks; which number I trust |
|---|---|---|---|---|---|---|
| Catalogue's morning look (DO C1) | daily | 0 | 1 | 1,154 px | 0 | a refused change shows «اترفض» with no reason (DO-26) |
| New product (DO C2; IA J25) | weekly (est.) | 2+ (DO); 1 (IA) | 2–3 | 0.5 | 1+ | not walked past the chooser |
| Pause a product (DO C3; BO) | weekly (est.) | 4 (DO); 3 (BO) | 1–2 | 897 px (DO) | 0–1 | the dialog promises it disappears; it only waits (BO-02). DO counts the bar tap, BO does not: same job |
| Change a description and send it (BO) | weekly (est.) | 3 | 2 | 2 scrolls | 2 | two sections = two requests (BO-09) |
| Pause a ready design (BO) | weekly (est.) | 2 | 1 | 2 | 1 | Management sees it with no picture (BO-06) |
| Propose a selling price (BO) | weekly (est.) | — (impossible) | — | — | — | «كلّم الإدارة», outside the dashboard (BO-07) |
| Add one ready design (DO C4; BO) | daily (est.) | 2 + the shop's editor | 2 + the shop | 1 | 3 + 2 selects + a pasted link | copy and paste through the shop (DO-24, BO-20) |
| Bring paused designs back (DO C6) | weekly (est.) | 3–4 | 2 | — | 0 | works well (the approved bulk action) |
| Read Management's answer (DO C7; BO) | daily | 3 | 3 | 1 | 0 | the reason is 3 taps from where he sees «اترفض» (DO-26) |
| Marketing: read the week (DF J-K1) | weekly | 1 | 1 | 1,871 px | 0 | fine |
| Marketing: abandoned carts (DF J-K2) | daily (est.) | 2 | 1 | — | 0 | nothing on «اليوم» (DF-14) |
| Marketing: campaign link (DF J-K3; BO) | weekly (est.) | 5 (DF); 4 (BO) | 1 | 3 scrolls (BO) | 1 | tab 5 of 7 behind the arrow (BO) |
| Marketing: offer message (DF J-K4; BO) | weekly (est.) | 4 + 1 per customer; 2 from an occasion (BO) | 1 | 1 | 0–1 | WhatsApp one by one: approved (#139) |
| Marketing: a coupon (DF J-K5; BO; IA J26) | weekly (est.) | 4 (DF); 3 (BO); 2 (IA) | 1–2 | 0–1 | 2 | fine; the button says where it goes |

---

## 2. The hand-offs: where work passes, and what tells the next person

From the three checked flows (process-order §D, stock §1D, money §2D), with what the day walks (DO §4, DF §4) saw.
"Signal" is what the next person meets without looking for it. The flows say it plainly: the system sends a
message for five things only, always to Management's one number (§D), and "everything else is a number on a screen".

| # | From → to | What passes | Signal to the next person today | Kind | What rests on memory (finding ids) |
|---|---|---|---|---|---|
| H1 | Customer → Finance | transfer + screenshot | card «تحويلات مستنية مراجعة»; a message to Management | «اليوم» card | the card opens all unpaid and cancelled orders (DF-03, IA-04) |
| H2 | Finance → Operations | a paid order | the job appears in «مستني يتبعت»; in «المراجعة» it shows «مدفوع» and moves up | a list | nothing says "just paid"; the «الأرقام» line counts unpaid pieces (DO-06) |
| H3 | Operations → customer → Operations | a proof, then the answer | a new version: a message, back in «المراجعة»; approval or refusal: nothing | a list / nothing | a refusal looks like waiting (§D 4) |
| H4 | Operations → printer or workshop | files, count, day | an email the server sends, or a WhatsApp message the person must send | outside | pressing send in WhatsApp (PR-16); agreeing the day by phone |
| H5 | Operations → storekeeper | our blanks, on a slip | a row on «المخزن» → «مطلوب النهارده», 1,149 px down; no card on his «اليوم», no count on the tab | a list (one screen in) | IA-05, DF-04, WH-07, WH-02; Operations' row still says «جاهز للصرف» (DO-16) |
| H6 | Operations → Management | a DTF film Operations built | nothing: refused at the last button | nothing | DO-02, PR-06 |
| H7 | Printer or workshop → Operations | progress, sample, "ready" | nothing arrives; tiles for late and samples only | «اليوم» card (two cases) | moving the steps by hand (PR-11); the board is not on his bar (DO-17) |
| H8 | Printer or workshop → us | the made piece | «استلمناها», then the group «رجعت ومستنية الفحص» and its card | a list + card | who collects it; a film's pieces one by one (§D 8) |
| H9 | Work back → storekeeper | our blanks to count | **nothing** | nothing | WH-03 (x-check: nothing on his «اليوم», home, tab or list) |
| H10 | Storekeeper (gap) → Management, Finance | a charge to the printer or workshop | a «الموافقات» card that does not wait; Finance: a statement line «مرتجع / خصم» | approvals card / nothing | Operations is not told a blank was spoiled (§D 9) |
| H11 | Storekeeper (count, waste) → Management → storekeeper | a difference | «الموافقات» card; the storekeeper's «اليوم» says nothing waits | approvals card / wrong | DF-08 |
| H12 | Storekeeper (receipt) → Finance | a difference with the bill | a card in «المخزن» → «استلام»; the books' «مستني منك» | a list (two screens in) | not on Finance's «اليوم» (DF-06, BK-03) |
| H13 | Finance (bill) → storekeeper | goods to receive | «المخزن» home row «فاتورة بضاعتها لسه متاستلمتش» | a list | not on his «اليوم» (DF-04) |
| H14 | To-buy list → whoever orders | a line to buy | nothing; nobody named | nothing | ordered twice or never (1D 3) |
| H15 | Anyone → Management | a request over a limit | the count on «الموافقات» and the card «موافقات مستنياك» | badge + card | requests under the warehouse block (BO-01, DF-05); no age shown (2D 2); three numbers for "waiting" (BO-04) |
| H16 | Management → the asker | the answer | «طلباتي للموافقة»; Finance and Catalogue have «تعديلاتك مستنية الإدارة» / «آخر تعديلاتك»; Operations nothing | a list | BO-08, DO-14, DO-26 |
| H17 | A cancel: Operations → Management → printer or workshop → Finance | stop, then money back | the cancel waits in «الموافقات»; the order shows nothing (OR-04); Finance: **nothing** | nothing | the refund is forgotten (OR-05, DF-07, IA-15; 2D 8) |
| H18 | Operations → Finance | a job with no price | Finance's card «شغل من غير سعر» | «اليوم» card | works (DO §4) |
| H19 | Check → whoever packs | a finished piece and its shelf | the shelf named once in the toast; the gather card; the card «طلبات جاهزة للشحن» | toast + list + card | «لزقها لي» is only words on the wrap's line (PR-14) |
| H20 | Courier → us | delivered, or not | nothing comes back | nothing | marking delivered rests on memory (DO-19) |
| H21 | Customer's problem → Operations → Finance or Management | a report | a message to Management; card «مشاكل من العملاء» | message + card | works for the reply |
| H22 | Returned piece → Management → Operations | the piece and the decision | card «مرتجعات مستنية قرارك» (Management only); a kept piece offered on a matching job by itself | «اليوم» card | the card opens «الموافقات» at its top (WH-04, DF-03) |
| H23 | Printer or workshop → Finance | their invoice | outside the dashboard | nothing | nothing reminds that an invoice has not come (2D 5) |
| H24 | Management → the accountant | the month | the Excel file | nothing | no "the month is ready" step (BK-20, 2D 9) |
| H25 | One blank, two ways out | the storekeeper's «اصرف» and the send's slip | both offered | two lists | a piece issued the old way can no longer go on a slip (DF-01, WH-01; 1D 9) |

**Count.** Of 25 hand-offs: 4 have a signal that works (H7 for its two cases only, H18, H19, H21); 5 have a card
or badge that lands on the wrong place or shows the wrong number (H1, H2, H11, H15, H22); 7 are a list one screen
or more inside another screen, which the person must remember to open (H3, H5, H8, H12, H13, H16, H25); 9 have
nothing at all, or only something outside the dashboard (H4, H6, H9, H10, H14, H17, H20, H23, H24).
The roles with no «اليوم» set at all are the storekeeper and Marketing (IA-05, IA-14; `admin-today.js:115-128`
as cited there), so every hand-off TO them is at best a list.

---
## 3. The causes

Eight causes. Each finding is placed under ONE cause (its main one); where it also feeds another, that is said in
the text. 247 of 313 findings are placed; 66 fit none (section 4). Counts per cause: C1 20, C2 12, C3 58, C4 27,
C5 32, C6 64, C7 23, C8 11. The order is the order of the work's cost, not of the counts: C1, C2, C4 and C5 are
where the measured taps, scroll and forgetting are biggest on the daily jobs; C3 and C6 are wider but each finding
costs less.

### C1. A way in does not land on what it counts (20 findings)

**In one line:** an «اليوم» card, a shortcut, a link or a search opens the whole list at its top, or with whatever
filter was used last, instead of the thing it named.

**Findings:** DF-03, DO-05, IA-02, IA-04, DO-07, BK-09, MO-06, IA-06, OR-09, MO-04, MO-26, DF-11, IA-01, OR-21,
WH-04, IA-23, MO-21, IA-26, DF-09, IA-16.

**Roles and screens:** Operations, Finance, Management, storekeeper. «اليوم» → «الإنتاج», «عند المطابع والورش»,
«كل الطلبات», «الموافقات», «الحسابات», the hidden «المخزون»; the books' «راجعهم»; the header search.

**Today's numbers:**
- Check a piece that came back: the card opens «الإنتاج» at the top; «سليمة ✓» is 7.0 phone screens down (6.1 of
  scrolling) at 360, 3.9 at 1366 (IA-02 x-check; IA J05 said 7.1); «فيه مشكلة: يتعاد» 5,589 px down (DO-07).
- Transfers: «تحويلات مستنية مراجعة (2)» and «طلبات لسه ما اتدفعتش (3)» open the same 7 orders, 2 of them
  cancelled (DF-03, IA-04 x-check).
- Late and sample cards open the board on «الكل», 14 jobs, 5,975 px (DF J-M5); after any chip, on that chip: the
  counted job is not on screen at all (DO-05); the sample is 2,735 px down at 360 after a reload (DO-05 x-check).
- «مرتجعات مستنية قرارك» opens «الموافقات» at the top: the piece 2.4 screens down (WH-04 x-check).
- «راجعهم» opens the sub-boxes at their top, the spends 2 screens lower (BK-09).
- The "running low" cards open the old hidden «المخزون», a second stock place (IA-01, DF-11).
- Shortcut «ابعت شغل لمطبعة أو ورشة» opens the list of printers and workshops, where nothing can be sent (IA-06).
- The link «شوف الطلبات» says 5 and opens 7 (MO-06). Chips and filters stay from last time, off screen on a phone
  (MO-04: 6 of 10 rows, pressed chip at x −399; OR-09).
- The storekeeper's search finds nothing and shows nothing (DF-09, IA-16).
- IA's depth table: "Landings that are not filtered" are the first of its three reasons (J03, J05, J11, J13, J19,
  J20, J21).

**Busy day:** 30 transfers among 40 unpaid ≈ 11,000 px of list, with no transfer filter and no "oldest first"
(DF §3). 40 pieces to check from a card that lands 7 screens above them. Every card's count is a promise the list
then breaks, so people stop trusting the cards and scroll.

**Direction of the fix:** every card, shortcut and link carries its own filter (or part, or anchor), and opens with
the first matching row in view; lists open on «الكل» unless a card asked otherwise, and a pressed chip is always in
view with «شيل الفلتر». Missing chips are added: «تحويلات للمراجعة», «متأخر», «العينة وصلت», «لازم يرجع». The
"running low" cards open «المخزن › الأصناف».

**What it touches of what he approved:** none changed. It **restores** "cards that open the filtered list" (#67
body, 29 Nov). IA-01 finishes the move of W-19 (2 Dec). The chips' existence is #67; adding chips adds, it does not
change.

### C2. You lose your place: after a choice, a save or an interruption the screen does not stay where the work goes on (12 findings)

**In one line:** the panel jumps back to its top when you pick something, a save leaves the result off screen,
and a search or a phone call takes you somewhere else with no way back to the half-done job.

**Findings:** DO-03, PR-05, DO-11, DF-10, OR-14, IA-17, OR-06, DF-16, WH-13, DF-19, OR-10, DO-20.

**Roles and screens:** Operations (the send panel, «المراجعة», «مشاكل العملاء»), Finance (the payment box),
Management («الموافقات»), storekeeper («استلام», «صرف»).

**Today's numbers:**
- Send one job: every choice in the form (the printer or workshop, the day, each file tick) throws the card back to
  its top (360: 800 → 0, 1,476 → 0, 1,155 → 0); 4,682 px of scroll for one send at 360, 3,416 at 1366 (DO-03
  x-check; first measured 4,772 / 2,773). The cause since #261 this morning: the blanks block's redraw (PR-05 x-check).
- A call during a send: 6 taps to answer, then about 5 taps, 1 field typed and ~1,500 px plus the whole send panel
  again to get back; the printer or workshop and the day chosen are lost (DO-11, DO O13).
- Management in «الموافقات» at y 3,280, a search, then back: the page opens at y 0, four screens again (DF-10).
- After a payment is recorded the "done" line is 1.3 screens below (OR-10) and the next transfer must be hunted
  in the list (DF-16). After «سجّل الصرف» the success line is 2,554 px down (DF-19). After a receipt the success
  sits inside a fresh «مسودة» for the next bill (WH-13).
- After approving a design: only a toast; to send it he goes to «الإنتاج» and finds the row (DO-20).
- From a problem, «افتح الطلب» closes the problem; Back lands on «كل الطلبات» (OR-14). The screenshot viewer:
  Back closes the order under it (OR-06).

**Busy day:** 30 sends × ~4,700 px ≈ 143,000 px, about 185 phone screens (DO §3, before the x-check's small
correction). 30 transfers: each one closed and the next hunted (DF §3).

**Direction of the fix:** a choice never moves the page; a panel opened for an action opens at that action; the
result of a save shows where the eye is, with the next item offered («التالي»); an interruption (search, call)
opens on top and closing it returns to the half-done job with what was typed kept.

**What it touches of what he approved:** the job card as a side panel with a fixed foot stays (#67 decision 2,
29 Nov). Phone Back between dashboard screens is card 13 e, approved and in flight (digest §6): IA-17 is placed here
but is not raised again. Nothing else.

### C3. Screens, menus and bars are in a fixed order that is not the order of today's work (58 findings)

**In one line:** every screen shows everything, always in the same order, so the part needed now sits several
screens under parts not needed now, and a daily screen sits behind «المزيد» while rare ones are on the bar or the
menu's first lines.

**Findings (the page):** PR-04, PR-12, DO-13, BO-01, DF-05, DF-13, IA-12, VS-02, OR-08, OR-12, OR-07, BK-07, BK-18,
MO-12, MO-13, MO-14, MO-15, VS-11, WH-06, WH-08, WH-09, WH-10, WH-15, BO-12, BO-13, BO-14, VS-10, PR-18, BK-26,
BK-12, BO-18, VS-19, WH-22, WH-23, OR-23, OR-24, DO-18, PR-19, IA-20, BK-11, BK-29, BO-17, BO-22, WH-18, BO-19,
VS-22. **(The menu and the phone bars):** IA-07, IA-13, IA-11, IA-27, IA-28, IA-29, BO-26, DO-17, MO-27, DF-25,
DO-27, IA-18.

**Roles and screens:** all six roles. Worst: «الإنتاج», «الموافقات», «اليوم» for Management, «كل الطلبات», the
order panel, «المخزن» parts, «الخزنة والبنوك», «إعداد الدفاتر».

**Today's numbers:**
- «الإنتاج»: 8,389 px at 360, 10.8 screens; «تجميع وشحن الطلبات» starts 7.3 screens down; one order's pieces in
  four groups; 11 screens to answer "what is next" for POD-1008 (PR-04 x-check); 101 things to tap (PR-12); no
  search and no printer or workshop filter of its own (DO-13).
- «الموافقات»: the team's requests start at y 2,254 at 360 (2.9 screens) and 1,649 at 1366, under a warehouse
  block that opens with a card «مش مستني قرار» (BO-01 x-check); DF-05 measured y 3,712 of 5,518 with more data.
- Management's «اليوم»: 18 cards, 2,841 px, 3.6 screens, in no order of the work (DF-13, IA-12, VS-02).
- «كل الطلبات»: 13.7 phone screens, 2.4 orders a screen, finished orders first (OR-08, VS-10). The order panel: 2.1
  to 3.1 screens in every state, the same order whatever the state (OR-12).
- «المخزن»: the first item at y 598–778 under title, part name, place line, chips and a 10-tab strip (VS-11); his
  daily «المطابع والورش» and «جرد» are tabs 6 and 7, off screen (WH-06); the supplies form ~3 screens down «صرف»
  (WH-09); the count fields ~1.5 screens down the return form (WH-10); the to-buy list 7.8 screens (WH-15).
- «الخزنة والبنوك»: every movement since 5 Oct, 8,348 px (BK-07). «إعداد الدفاتر» 6.4 screens of once-only,
  monthly and setting parts (BK-18). «الفريق والصلاحيات» 8.2 screens (BO-12); «سجل النشاط» 55.7 screens (BO-13).
- Bars and menu: «عند المطابع والورش», used all day by Operations, only in «المزيد» (DO-17); «الموافقات», Management's
  daily inbox, is the first entry of the last menu group, among backups (IA-07); every books job starts with 4 taps of
  travel on Management's phone (BK §2); «المزيد» of the storekeeper and Catalogue holds two entries that would fit on
  their bars (DF-25, DO-27).

**Busy day:** «الإنتاج» at ten times the rows ≈ 80,000 px, about 100 phone screens (DO §3). 40 warehouse lines put
≈ 13,000 px above the team's money requests (DF §3).

**Direction of the fix:** each screen opens on "what waits for you now", in the order of the work, and folds the
rest (done, settings, history) behind one line; the order of an order's pieces is reachable from the top; each
role's bar holds the screens that role uses daily. One pattern for long tab strips on a phone.

**What it touches of what he approved — this cause changes approvals, mark each:**
- The group order of «الإنتاج»: **changes what he approved** (the three group names and their order, #240 C2, 3 Dec;
  gathering, #42, 28 Nov; «مستني الدفع» last, #67 decision 3, 29 Nov). And it sits on an open conflict between two
  of his decisions (digest §7.1, card 13 b): show both, do not pick.
- «الأرقام» first on «اليوم» at 1366: **changes what he approved** (`8a828da`, 30 Nov).
- The phone bars: **changes what he approved** for Management, Operations, Catalogue (#67 body and C1, 29 Nov) and
  Finance (#75, 29 Nov). The storekeeper's and Marketing's bars were never shown to him (digest SH).
- «المخزن» in «أدوات الإنتاج» (IA-11): **changes what he approved** (picture wh-1, #202 C3, 3 Dec, though the menu
  was not the question he was asked). Group names of the menu: #67 body, 29 Nov.
- Long tab strips on a phone: two approved answers (#183 / #229 arrows; #229 point 4 / #186 three tabs and
  «المزيد»): making one pattern **changes one of them** (digest §7.3).
- «الموافقات» holding the warehouse cards is approved (W-53, W-71, 3 Dec); their ORDER is not.
- «الحسابات» not on Management's bar: approved (#67); moving it changes that.

### C4. One piece at a time, and every box starts empty (27 findings)

**In one line:** nothing can be done to several rows at once, the boxes do not start with what is almost always
true, pick lists are long and unfiltered, and some jobs leave the dashboard to fetch something it already has.

**Findings:** PR-03, DO-12, DF-15, DO-23, PR-11, MO-07, DO-22, PR-17, DF-20, BK-04, BK-08, MO-18, WH-19, MO-20,
BO-20, DO-24, BO-07, PR-09, BK-31, MO-17, DO-21, WH-24, BO-09, MO-09, OR-15, BO-05, BO-06.

**Roles and screens:** Operations (send, «استلمناها», «سليمة ✓», steps), storekeeper (return from a printer or
workshop, supplies), Finance (cheques, receipts, bills, payments, invoice matching), Catalogue (ready designs,
prices), Management (approval cards).

**Today's numbers:**
- A three-piece order, paid → shipped: 26 taps, 5 typed, three WhatsApp messages to one printer (PR-03 x-check);
  eight pieces ≈ 52 taps (computed). Steps on the board: one tap and one save each, 3 taps to "ready" (PR-11).
- Busy-day sends: 30 × 4 taps + 30 dates + 30 WhatsApp trips = 120 taps (DO-12); 40 pieces back = 80 taps (DO-12).
- The storekeeper's return from a printer or workshop: four boxes per line start at 0; 12 slips ≈ 72 taps of typing
  «سليم» (DF-15, DF §3).
- A received cheque: 14 taps, 9 fields, a list of 57 accounts with no customer (BK F2, BK-04 x-check). A purchase
  bill: 9 taps, a 33-row item list then a second «الصنف» box (MO J5, MO-18). Invoice matching starts last month:
  4 of 7 jobs ticked (MO-07). 13 supplies offered to every printer or workshop (WH-19); 33 items to the packaging
  supplier (MO-20).
- Only one printer or workshop makes the product: still not picked (DO-23); «الإيميل (مفيش إيميل)» ticked before a
  choice (DO-22, PR-17); the day dialog opens on the old, past day (DO-21); the amount due is grey, not filled
  (DF-20); paying: the dialog says «علينا ٢٬٠٤٠» and the box is empty (DF J-F3).
- A ready design: make it in the shop's editor, «مشاركة», copy, come back, paste, name it twice (DO-24, BO-20). A
  price proposal: «كلّم الإدارة», outside the dashboard (BO-07). Approval cards with no "before" or picture send
  Management to open the product (BO-05, BO-06). A change in two sections is two requests (BO-09).

**Busy day:** this is where the taps multiply with the work: 120 + 80 taps for Operations' two biggest repeated
jobs (DO §3), 72 for the storekeeper's returns, 30 dialogs for a week's bills (DF §3).

**Direction of the fix:** tick several jobs of one order or one printer or workshop and send them with one day and
one message; one «استلمناها» for what one trip brought; one «كله سليم» per slip; boxes start with the usual answer
(the only printer or workshop, the amount due, this month, the right account kind); pick lists filtered by the
party; a price proposal and a design added from inside the dashboard.

**What it touches of what he approved:** acting on several jobs is a new way of working, so a question for him
(PR-03 x-check), not a fault. The DTF film already does it for DTF (approved, N-4 / #240 C2). Marketing's WhatsApp
one by one is approved (#139) and not touched. The bulk actions in «تصميمات جاهزة» are approved (#67 small call H)
and are the model to copy.

### C5. Nobody is told it is their turn: «اليوم» is not each role's to-do list (32 findings)

**In one line:** two roles have no «اليوم» at all, several hand-offs send nothing, the asker never hears the answer,
and the cards that do show are partly other roles' work.

**Findings:** IA-05, DF-04, WH-07, WH-03, DF-07, OR-05, IA-15, BK-03, DF-06, BO-08, DO-14, DO-26, DF-08, BO-11,
DF-14, IA-14, DO-19, OR-04, WH-02, DO-16, BK-10, BO-10, DO-15, IA-22, VS-18, DF-23, BO-15, BO-24, BK-20, PR-16,
IA-30, PR-14.

**Roles and screens:** storekeeper and Marketing («اليوم» empty); Finance (refunds, the books' «مستني منك»);
Management (box spends, monthly expenses, the month end); Operations (his own requests, delivered, WhatsApp sends).

**Today's numbers:**
- The storekeeper's «اليوم» shows «صندوقي», «مرتبي», «آخر تعديلاتك» only; his work (2 bills to receive, 6–7 pieces
  to issue, the weekly count, slips to hand over, 2 waiting Management) is on «المخزن» › «مطلوب النهارده», the slip
  row 1,149 px down, three taps (IA-05 x-check, DF-04, WH-07). Work back from a printer or workshop: nothing tells him
  at all (WH-03, H9).
- A paid order cancelled: nothing tells Finance; the only sign «لسه لازم يرجع ٤٨٠» is at y 1,357 of the order's
  panel (OR-05, DF-07, IA-15, H17).
- The books wait for a 9,018 EGP difference and a cheque 5 days late; Finance's 10 cards and Management's 18 show
  none (BK-03 x-check, DF-06). Box spends to review: not on «اليوم», not in «الموافقات» (BK M1).
- Answers: Operations has no card for his own requests (DO-14); a refusal's reason is 3 taps from «اترفض» (DO-26);
  after a count with 5 differences his «اليوم» says nothing waits (DF-08); a cancel request leaves the order looking
  untouched and the job was sent meanwhile (OR-04 x-check).
- Marketing's «اليوم»: nothing, while Christmas ads start 15 Dec (DF-14, BO-11, IA-14).
- Delivered: no list of shipped, not yet marked; it rests on memory until the order turns late (DO-19).
- "Sent" is recorded when WhatsApp was only opened (PR-16). «لزقها لي» only inside the wrap's size text (PR-14).
- Others' work on «اليوم»: 3 of Operations' 13 cards are stock he cannot buy (DO-15); Finance's numbers line is
  production (IA-22, VS-18, DF-23); Finance reads «مستني مراجعتك» with no buttons (BK-10); Finance sees the board's
  red badge and cannot move a job (IA-30).
- The hand-off table (section 2): 9 of 25 hand-offs have no signal, 7 more are a list inside another screen.

**Busy day:** the cost is not taps but things forgotten: a refund, a blank charged late, a delivered mark, an
invoice never asked for. Each grows with the number of orders and nobody's screen shows it.

**Direction of the fix:** «اليوم» becomes each role's to-do list, one card per thing waiting for THAT role, each
opening the item (C1): the storekeeper's «مطلوب النهارده» lines, Marketing's dated work, Finance's refunds due and
the books' «مستني منك», Management's spends and month end, everyone's answered requests. Cards of other roles' work
leave a role's «اليوم». A hand-off that today has nothing gets a card (work back → storekeeper; cancel paid →
Finance; shipped N days → Operations).

**What it touches of what he approved:** «اليوم» as each role's home with "needs you now" cards that open the
filtered list is approved (#67 body, 29 Nov): this cause fills it in. "No new menu items" (#142 C4, 1 Dec) is kept:
cards, not entries. Two "running low" cards (#202 C17, 3 Dec): taking them off Operations' «اليوم» **changes what
he approved** (for whom they show is not in the record; mark it). Finance's cards (`7a7a972`, 29 Nov) and the
«الأرقام» card (`8a828da`, 30 Nov) on Finance's «اليوم»: changing what it counts **changes what he approved**. The
storekeeper's and Marketing's «اليوم» were never shown to him (digest SH): nothing to change.

### C6. One thing has several names, numbers and places, so the person must remember which to trust (64 findings)

**In one line:** the same count shows two numbers, the same state three words, the same job can be done in two
places under two rules, and a sentence on the screen is not true for this order, so people check twice or ask.

**Findings (numbers):** DO-06, IA-03, DF-12, PR-07, WH-11, BO-04, MO-02, MO-11, BK-05, BK-16, DF-21, IA-09.
**(States and words):** OR-03, WD-02, OR-13, WD-06, WD-07, WD-08, WD-15, WD-16, WD-18, IA-10, WD-24, WD-25, BO-23,
DO-28, IA-24, WD-37, PR-08, WD-17, MO-05, WD-12, OR-17, BK-23, MO-24, VS-06, PR-23, WD-09, WD-36, WD-39, WD-33,
WD-26, WD-05, WH-14, DF-18. **(Two places for one job):** PR-10, DO-08, IA-08, BK-06, BK-13, BK-14, BO-16, MO-08,
PR-15, IA-21, OR-16, DF-01, WH-01. **(A sentence not true here):** OR-01, WD-01, DO-09, DF-17, OR-11, DF-02.

**Roles and screens:** everyone who sees orders; «اليوم», «الإنتاج», «عند المطابع والورش», «الموافقات», the order
panel, «المخزن», «الحسابات» and the books, «الخزنة والبنوك».

**Today's numbers:**
- «مستني يتبعت» 14 on «الأرقام», 9 on the card under it (5 unpaid pieces counted: DO-06 x-check). Late 1 on the
  card, 4 on the board and the badge (1 late + 3 at risk: IA-03 x-check). Approvals 6 on the badge, 7 on the page
  (IA-03 x-check; BO-04 said 9 / 9 / 7). Running low: 7 items, 10 items, 26 lines (IA-01 x-check, WH-11).
  «١١ طلب مدفوع، ١١ قطعة» over rows summing 100 pieces (MO-02).
- An order «جاهزة للشحن» in search and «قيد التنفيذ» once opened; a piece's words differ in every screen (OR-03,
  WD-02 x-check: high for the order's words). The customer's day has four names (WD-06).
- The same jobs in «الإنتاج» and on the board: 12 against «١٤ برة», «فيه مشكلة: يتعاد» against «فيها مشكلة»
  (PR-10, DO-08). Four places carry «المطابع والورش» (IA-08). Money boxes in three places with two totals (BK-05,
  IA-09). The approval limit set from three screens (BK-13). A blank can leave by «اصرف» or by the slip, and the
  first kills the second (DF-01, WH-01, H25).
- Every paid order says «الطلب مستني يتبعت», delivered ones too (OR-01, WD-01, DO-09); «العميل لسه ما رفعش صورة
  تحويل» above the screenshot (DF-17, OR-11); an expense typed «كهربا ومية ونت» reaches Management as «أخرى» (DF-02).

**Busy day:** every mismatch costs a check: open the other screen, count, ask a colleague. With more orders the
numbers drift further apart (14 against 9 grows with each unpaid order).

**Direction of the fix:** one name and one count for one thing, the same on the card, the chip, the pill and the
panel, in both languages; where two counts really differ, two labels. One place to do each job, the other place
linking to it. A sentence shows only while it is true.

**What it touches of what he approved:** the chips' words are #67's: the words specialist's «في الشغل» for
«قيد التنفيذ» **changes what he approved** (#67, 29 Nov; WD-02 x-check). The three group names (#240 C2, 3 Dec) are
the base, not changed. «الطلب مستني يتبعت» is his yes of this morning (card 4 row 4, live #259): hiding it once the
pieces are sent changes none of his words (WD-01 x-check); rewording it **changes what he approved**. The title
«مين يطبع كل منتج» is the 29 Nov picture's (digest §7.4). DF-01's fix restores what he approved (W-93 picture 3,
3 Dec; W-95 point 4 reads differently: show both). The two views of profit are approved and stay (D-4).

### C7. The strongest button is not the next step (23 findings)

**In one line:** a button that cannot work now is shown as the main action, a role is shown a form it may not send,
and the real next step is a plain or pale button among many, so the person learns at the end, by a refusal.

**Findings:** PR-01, DO-01, DO-02, PR-06, OR-02, VS-05, DO-10, PR-02, DO-04, BO-02, DO-25, MO-19, OR-19, VS-01,
VS-12, VS-04, VS-13, OR-25, VS-08, PR-13, VS-09, IA-19, BO-21.

**Roles and screens:** Operations (the order panel, the send panel's foot, «فيلم DTF», the job panel), Finance (the
payment box), Management (the DTF film, «الموافقات»), Catalogue, Marketing (pause dialogs), a new team member (the
set-up link).

**Today's numbers:**
- «سجّل إنه اتشحن» is the red main button on all 12 unshipped orders, and the server refuses each press; the payment's
  own button is pale until an amount is typed (OR-02, VS-05, DO-10 x-checks).
- The send panel's foot «📤 إرسال للمطبعة/الورشة», in the main colour, folds the form; the real send is a plain
  «إرسال» at the form's end (DO-04 x-check).
- The DTF film: Operations fills it and is refused at the last button (DO-02, PR-06); Management is refused twice
  because cancelled and unpaid pieces are ticked by default, and the refusal does not name the order (PR-01).
- The ship box refuses an order just completed, from a stale copy, until a reload that wipes the courier typed
  (PR-02 x-check: also one-piece orders).
- «الإنتاج»: 32 filled buttons as Management (27 orange, 5 dark) (VS-01 x-check); the job panel's next step is the
  fourth of six (VS-12); five yes / no styles on «الموافقات» (VS-13); the override «خليها علينا» is the only filled
  button on the printer's or workshop's difference card (VS-04).
- Pause dialogs promise an immediate effect and the button says pause, then it waits for Management (BO-02, DO-25).
- The bill reader's red button with no reader set up (MO-19); an expired set-up link shows the whole form until two
  passwords are typed (IA-19).

**Busy day:** each refusal costs the steps already taken and a reload or a call to Management; on «الإنتاج» the
filled buttons grow with the rows (32 for 23 rows today), so no single next step stands out.

**Direction of the fix:** one main action per state and role, and only where it can succeed; others are hidden or
greyed with the reason («اختار مطبعة أو ورشة الأول»); a role sees the button it may press, or «ابعت للإدارة» where
its change waits; the panel's foot is the real send.

**What it touches of what he approved:** "one side panel with all its real buttons" (#67 small call A, 29 Nov):
every button stays, each shown only in the state where it works: **changes what he approved** in how they show
(OR-02, VS-05). The #251 rows, "Buttons as now" (4 Dec): **changes what he approved** (VS-01). The dark «اصرف»
(wh-4, W-69, 3 Dec): **changes what he approved**. VS-04 **restores** his picture (ni-w4a, 3 Dec: both outlined).
Who may send a DTF film was never decided (PR-06 x-check): a question for him.

### C8. A mistake is easy to make and hard to take back (11 findings)

**In one line:** some money and stock actions save at once with no question, some save the wrong amount silently,
and most stock notes cannot be cancelled afterwards.

**Findings:** MO-01, WH-05, BK-19, DF-22, BK-21, MO-28, OR-18, BK-02, MO-25, BK-25, WH-12.

**Roles and screens:** Finance («المصروفات», «الخزنة والبنوك», payments), Management («إعداد الدفاتر», «الموافقات»,
payroll), storekeeper (every «المخزن» note).

**Today's numbers:**
- "1,5" saved as 1.50 EGP with no «قصدك ١٫٥٠ ج.م.؟» in the expense, an order's real delivery cost and the delivery
  prices; the cash book does ask (MO-01 x-check).
- A receipt, an issue, a supplies or packaging note, a printer's or workshop's return and a customer's return have
  no cancel and no edit (WH-05; 1C).
- Locking a month: one tap, no question (BK-19). «اعتمد الكل» approves a count with a −47 reels line (658 EGP) with
  no question (DF-22). «هالك» on a returned piece: one tap, final (WH-04, placed in C1). «خليها علينا»: one tap, no
  question, no Undo (VS-04, placed in C7).
- A place driven to −700 with no question (BK-21, BK F8). 9,000 paid against 2,040 owed: no line says it is far more
  (MO-28; 2C: 6,000 against 900 taken as a normal request).
- More than the bill enters silently at list price; no field for damaged pieces (WH-12).

**Busy day:** the faster people work, the more of these slip through, and each needs Management to put right.

**Direction of the fix:** one question before anything final or unusual (a comma amount, a lock, a waste, a total
far over what is owed, a place below zero); a same-day «الغي» on one's own note, else a «تصحيح» that waits for
Management; Undo in the toast where the action allows it (as «سليمة ✓» already does).

**What it touches of what he approved:** it **restores** "a money box never saves 1,5 silently" (#76 C2, 29 Nov).
The approval limit (EGP 5,000, #75) stays. The warehouse's no-cancel rule is the Warehouse chat's choice (W-66), not
his words (WH-05 x-check).

---
## 4. Findings that fit none of my causes (66)

They are real, but they do not add taps, screens, scroll, typing or memory to a job; they belong to the "cleaner"
and "more organized" readings, or are faults of a figure.

- **His wording rules (printer or workshop; the three kinds; plain «خامة»; formal Arabic; quotes; the shop):**
  BK-01, WD-03, WD-04, PR-20, PR-21, PR-22, WH-20, WH-21, DF-24, WD-34, MO-16, BO-25, WD-21, WD-28, WD-29, WD-31,
  WD-35, WD-19, WD-20, WD-27, WD-38, WH-25, BK-24, BK-27, BK-28, WD-22, PR-24, WD-32 (a cash-on-delivery leftover,
  code only).
- **Words for the programmer shown to staff:** PR-26, WD-23, BO-28.
- **Accountant words:** BK-17.
- **Load failure, empty and loading lines** (card 13 c is in flight for "couldn't load, try again"): BK-15, MO-22,
  OR-26, WH-26, WD-13, WD-14, WD-30.
- **Look: one component drawn several ways, tags, boxes in boxes, repeats:** VS-07, VS-14, VS-15, VS-16, VS-20,
  VS-21, VS-23, VS-24, BK-22, IA-25, VS-25, WH-16.
- **Size and fit on a phone (one thumb: they do belong to "easier", but as a standard, not a cause of lost steps):**
  OR-22, MO-23, BK-30, VS-17, WH-17, BO-27, PR-25, WD-10, WD-11, OR-27, VS-03, OR-20.
- **Faults or rules of a figure:** MO-03 (a first count read as profit for the year), BO-03 (a product's own stock
  count against his rules), MO-10 («مرتبات» as an expense type anyone may pick).

## 5. Where the reports contradict each other

| # | What | Report A | Report B | What the cross-check supports |
|---|---|---|---|---|
| 1 | Scroll to send one job | DO O3: 4,772 px at 360, 2,773 at 1366; the form ~800 px down | PR: the form 976 px down; WH OP1: ≈ 4,100 px | DO-03 x-check: 4,682 px at 360, 3,416 at 1366, form 977 / 793 px down; every choice resets to the top (PR-05 x-check: the blanks block's redraw since #261). Use the x-check |
| 2 | Where «سليمة ✓» is from the card | IA J05: 7.1 screens | DO-07: 5,589 px | IA-02 x-check: 7.0 screens (6.1 of scrolling) at 360, 3.9 at 1366 |
| 3 | The returned piece's card in «الموافقات» | WH M1 / WH-04: 3.6 screens; DF J-M4: y 3,323, 5 screens | IA J20: ≥ 2.2 screens | WH-04 x-check: 2.4 screens (y 1,852) on fresh data. Different data copies explain the spread |
| 4 | Where the team's requests start in «الموافقات» | BO-01: y 2,254 (2.9 screens) | DF-05: y 3,712 of 5,518; IA J19: 3.6 screens | BO-01 x-check measured y 2,254 again. DF had more warehouse cards in its copy |
| 5 | Does the returned-piece card show a picture? | WH M1, WH-04: no picture | — | WH-04 x-check: wrong, a 64 px picture of the design |
| 6 | The job row after a send with a slip | DO-16: still «📦 على الرف … · جاهز للصرف» (V8sent) | WH-02 x-check: not seen, two roles, two orders, after reload | Unresolved: both are measurements. Keep both, test again before drawing it |
| 7 | Is the storekeeper's waiting slip signalled? | IA-05: "signalled nowhere he looks first" | DF-04, WH SK3: it is on «المخزن» home | IA-05 x-check: on the home, 1,149 px down, three taps; not on «اليوم», no count on the tab |
| 8 | 14 against 9 «مستني يتبعت» | IA-03: pieces against jobs | DO-06: the line counts unpaid pieces | DO-06 and IA-03 x-checks: both count pieces; the 5 extra are pieces of unpaid orders |
| 9 | How many "waiting for approval" numbers | BO-04: 9 / 9 / 7 | IA-03: 6 against chip 4 | IA-03 x-check: the page holds 7 (4 team + 3 warehouse); the badge goes 6 → 7 after opening. Different moments, not a contradiction of fact |
| 10 | "Running low" counts | IA-01: four ways | WH-11: three numbers | IA-01 x-check: three numbers (7 items, 10 items, 26 lines) |
| 11 | Can anything be acted on several at once in «الإنتاج»? | PR-03: "nowhere" | DO-12: the two biggest jobs | PR-03 x-check: wrong for DTF, «فيلم DTF» ticks several and sends one film |
| 12 | The eight-piece order | PR: ≈ 52 taps | — | PR-03 x-check: computed, not walked. The walked part: 21 + 5 for the rest |
| 13 | Filled buttons on «الإنتاج» | VS-01: 28 | — | VS-01 x-check: 32 as Management; Operations never sees two on a row |
| 14 | Cards that do not open what they count | IA-02: nine | DF-03, DO-05: three to five named | IA-02 x-check: eight; «مستني يتبعت» is harmless |
| 15 | Is «الطلب مستني يتبعت» approved? | OR-01: "no" | WD-01: yes, card 4 row 4, #259 | OR-01 x-check: WD-01 is right |
| 16 | DF-01 and his warehouse records | DF-01: narrows what he approved (#202 C3) | — | DF-01 x-check: the fix restores W-93 picture 3; W-95 point 4 reads otherwise: show both records |
| 17 | Sales count, pieces | MO-02: 11 against 100 and against 107 in «الإحصائيات» | — | MO-02 x-check: 107 is another base (all 16 orders); the two cannot match until someone decides what the statistics count |
| 18 | Is phone Back between screens a finding? | IA-17 raises it | DO §3, DF §3: card 13 e, in flight, not raised | Digest §6: card 13 e approved and not built. Do not raise it again |
| 19 | Counting rules for one job | OR J2: 7 taps; DF J-F1: 6; IA J13: 4 (confirm a transfer). Same for ship, deliver, expense, pay | — | Not a contradiction of fact: IA counts no typing and starts at «اليوم», PR and DO count typing. Compare within one report only |
| 20 | A sent piece "printing at our place" | WD-05: «مستني الطباعة» says printing | WD-05 x-check: the words do not say "at our place"; they are the old printing words | Stands as wording; it sits on the rows DF-01's fix removes |
| 21 | The month's money | IA-03: «١١١٬٧٦١» against «١١١٬٩٧٦» | — | IA-03 x-check: wrong pair, two labels, the sub-box of 215 named on screen |
