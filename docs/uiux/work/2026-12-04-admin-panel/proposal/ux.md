# Tonight's sheet: the card list and the spec per card (UX designer)

Task 2026-12-04-admin-panel, step 4 (`proposal/brief.md`). UX designer, UI/UX account, 4 Dec 2026, evening.
Sources read: `study/summary.md` (whole), `owner-answers.md`, `study/ia.md` §6, `study/visual.md` §2.1 to §3,
`study/decisions-digest.md`, `lab/README.md` (top), `lab/accounts.md`; single findings looked up by id in
`study/findings-all.md` (IA-02, BO-01, DF-05, DF-15, DF-16, DO-20, PR-03, WH-03, IA-05, IA-12, DF-13, OR-02, OR-05,
VS-13, OR-03, WD-06, IA-08, BO-14, VS-07, VS-09, IA-04, IA-07, DO-17, BK-21, DF-22, WH-05, VS-01, BK-19, WH-06,
PR-04, DF-01, WH-01, OR-17); `i18n*.js` searched for existing words. No dashboard was run, no atlas picture opened.

**How to read a card.** Numbering is continuous (C1 to C21) so he can answer "Yes for 2, 3, 6". Part 1 is C1 to
C13, Part 2 is C14 and C15, Part 3 is C16 to C21. Every new interface word is a draft. Sign-ins: `lab/accounts.md`
(mona Management, sara Finance, ahmed Operations, karim Catalogue, hassan storekeeper, nada Marketing). Data: the
final golden data (`lab/README.md`), copied, never run on directly.

**Numbers.** Each number on a card carries its source. "Cross-checked" = one of the 54 findings a second specialist
re-tested (the corrected value is used). "Measured, not cross-checked" = a walker measured it once; the QA reviewer
keeps it only if the BEFORE picture shows it, else drops it from the card. The designer never adds a number the
AFTER does not show.

**Faults stay off the cards.** Where a BEFORE happens to show a fault, the card carries the small print
"This picture also shows a fault (Fn); it is on the separate list of faults."

**Theme 9 has no Part 1 card (my choice, reported).** Its whole content is fault F4 (a made job's blank still
leaves by «صرف», no slip) and conflict 5 (C20): a yes/no card would either ask him to approve a repair or pick a
side of the conflict. The one design part, «صرف» opening on production supplies and packaging, follows his answer
to C20.

---

## Part 1: changes (C1 to C13)

### C1. A card on «اليوم» opens exactly what it counts

- **Question he answers:** "When you tap a card on «اليوم», should it open only those items, with the first one
  already on screen?"
- **Theme and settles:** theme 1. Settles IA-02, IA-23, IA-26, DO-07, OR-09, MO-04, MO-06, MO-26, BK-09, DF-09,
  DF-11, IA-16, OR-21, PR-07, WH-11, BO-04 (the landings); the count and wrong-target items DO-05, DO-06, IA-01,
  IA-03, IA-04, DF-03, DF-12, IA-06, WH-04 are faults F12, F17 to F21 and go on the fault list.
- **Who gains:** Operations and Management (checking work that came back, many times a day). Number: from the card
  «رجعت ومستنية الفحص», the first «سليمة ✓» ("Fine ✓") is **7.0 phone screens** below where the card lands
  (cross-checked, IA-02, corrected from 7.1; measured as Management).
- **BEFORE:** Management (mona), 360, Arabic. «اليوم» → tap the card «رجعت ومستنية الفحص» ("Back, to check").
  Picture = where it lands: the top of «الإنتاج» ("Production"), filter «الكل» ("All") pressed, no back job in view.
- **AFTER (same role, width, data):** «الإنتاج» opens with the existing top filter «رجعت ومستنية الفحص (N)»
  pressed (the filter buttons are his, `e3a5fb4`, 30 Nov). Under the filters, one quiet line:
  «بتشوف: رجعت ومستنية الفحص · اعرض الكل». Only that group's rows are listed; the first row, with its
  «سليمة ✓» / «فيها مشكلة» buttons, is in the first screen (its top by y 400). Rows are #251's rows, unchanged.
  - Empty (all were checked meanwhile): «مفيش حاجة رجعت ومستنية الفحص دلوقتي. ✓» and «اعرض الكل».
  - Loading and failed: today's lines (the "couldn't load" state is card 13 c, drawn on its own).
  - Opened from the menu instead of a card: «الإنتاج» starts on «الكل», never on the last filter someone pressed.
- **New words:**

  | key | English | Arabic |
  |---|---|---|
  | `pq.f.showing` | Showing: {name} · Show all | بتشوف: {name} · اعرض الكل |
  | `pq.f.emptyOne` | Nothing in “{name}” right now. ✓ | مفيش حاجة في «{name}» دلوقتي. ✓ |
  | `of.chip.toCheck` (new chip, «كل الطلبات») | Transfers to check | تحويلات للمراجعة |
  | `of.chip.owedBack` (new chip, «كل الطلبات») | Money to give back | فلوس لازم ترجع |
  | `hj.chip.late` (new chip, the board, if no chip exists) | Late | متأخرة |

  Reused: `sh.n.houseBack` «رجعت ومستنية الفحص», `pm.sku.all` pattern «اعرض الكل».
- **The rule his yes also covers:** every card, badge and shortcut opens its own filter with the first matching
  row in view; a list opened from the menu starts clean; one counting rule per name, or two names where the counts
  really differ; the missing filters are added (transfers to check, late, sample arrived, money to give back).
  Where else: «مستني يتبعت» and «طلبات مستنية قطعة» → «الإنتاج»; «متأخرة عند المطابع والورش», «معادها بعد معاد
  العميل», «عينات وصلت» → the board on their chip; «مرتجعات مستنية قرارك» → the returned piece in «الموافقات»;
  «منتجات من غير تكاليف» → the prices; Finance's two payment cards → «كل الطلبات» on two different filters; the
  running-low cards → «المخزن» (not the old hidden «المخزون»).
- **What it changes of what he approved:** nothing. It restores "cards that open the filtered list" (#67 body,
  29 Nov). The running-low cards' new target finishes W-19 (2 Dec).
- **Small print:** none of the BEFORE shows a fault. (The «١٤ / ٩» count, the two payment cards opening the same
  7 orders, the running-low cards' target, the late card opening the last chip and the badge 6 → 7 are faults F12,
  F17 to F20 on the separate list.)
- **Recommendation:** yes.
- **Effort:** medium (each card gets its filter; three or four new chips).

### C2. «الموافقات» opens on what the team is waiting for

- **Question:** "Should «الموافقات» (Approvals) show the team's requests first, then returned pieces, then the
  warehouse's counts, with chips that filter the whole page?"
- **Theme and settles:** theme 2. Settles BO-01, DF-05; the rule also covers OR-08, OR-12, OR-07, VS-10, BO-12,
  BO-13, BK-07, BK-12, BK-26, WH-08 to WH-10, WH-15, WH-22, WH-23, VS-11 (where they do not move an approved part,
  see below).
- **Who gains:** Management. Number: the team's first request sits **2.9 phone screens** down (y 2,254), under the
  warehouse block (cross-checked: BO-01, high; the x-check supports BO's figure). The chips «مستنية / الكل» sit
  under that block and filter only the lower half (BO-01).
- **BEFORE:** Management (mona), 360, Arabic. «المزيد» → «الموافقات». First screen: all warehouse cards.
- **AFTER:** the same cards, reordered; nothing removed.
  1. One chip row at the top, filtering the whole page, each chip with its count: «الكل · طلبات الفريق ·
     مرتجعات · المخزن».
  2. «طلبات الفريق» first: what a customer or a team member waits on (cancel or refund, a payment over 5%, an
     expense, a price, a coupon), oldest first. The first card's top by y 400.
  3. «مرتجعات مستنية قرارك»: the returned piece(s), kept or waste.
  4. «المخزن»: count differences and gaps.
  5. Cards that are «مش مستني قرار» (only for the record) fold behind one line at the bottom:
     «للعلم بس (N) ▸».
  - Empty page: «مفيش حاجة مستنياك.» (existing `bk.home.nothing`). Empty chip: «مفيش {name} مستنية دلوقتي.»
  - The cards themselves (words, buttons, the decision pair) are not changed by this card (the decision pair is
    C8's rule; «خليها علينا» built dark is fault F11).
- **New words:**

  | key | English | Arabic |
  |---|---|---|
  | `ap.chip.team` | Team requests ({n}) | طلبات الفريق ({n}) |
  | `ap.chip.returns` | Returned pieces ({n}) | مرتجعات ({n}) |
  | `ap.chip.stock` | Warehouse ({n}) | المخزن ({n}) |
  | `ap.fyi` | For the record only ({n}) | للعلم بس ({n}) |
  | `ap.chip.empty` | No {name} waiting right now. | مفيش {name} مستنية دلوقتي. |

- **The rule his yes also covers:** each screen opens on "what waits for you now", in the order of the work;
  finished records, settings and history fold behind one line; on a phone the first useful row starts by y 400,
  and a page holds about three phone screens before «اعرض أكتر». Where else: «كل الطلبات» (13.7 phone screens for
  33 orders, finished orders first: VS-10, OR-08, measured, not cross-checked) opens on orders still in work;
  «سجل النشاط» (55.7 screens) opens on today; «الخزنة والبنوك», «إعداد الدفاتر», «الفريق والصلاحيات» fold their
  set-up parts. **Not covered by this yes:** the group order of «الإنتاج» (that is C16) and the place row and part
  order of «المخزن» (#202 C3, #229, W-82, W-90, 3 Dec), which stay as they are.
- **What it changes of what he approved:** nothing. The warehouse cards were put in «الموافقات» by W-53 and W-71
  (3 Dec); their order there was never decided.
- **Recommendation:** yes.
- **Effort:** medium.

### C3. After you save, the next one is right there

- **Question:** "After Finance confirms a transfer, should the order's panel offer the next transfer waiting,
  instead of sending her back to the list?"
- **Theme and settles:** theme 3. Settles DF-16; the rule covers DO-20, DF-10, OR-14, DF-19, WH-13, OR-06, IA-17,
  OR-10, PR-13, DO-11.
- **Who gains:** Finance (30 transfers on a busy day). Number: confirming one transfer takes **6 taps, 3 screens
  and a dialog**, and after it nothing leads to the next one (DF J-F1, DF-16: measured, not cross-checked).
- **BEFORE:** Finance (sara), 1366, Arabic (Finance works on a computer). «كل الطلبات» → an order whose payment
  reads «تحويل للمراجعة» → its panel → «سجّل تحويل وصل» → confirm. Picture = the panel after the save: the paid
  order, nothing about the next transfer. The golden data has 2 transfers to check.
- **AFTER:** the same panel after the same save. At the payment box (where her eye is), the result line in place
  and one button:
  «اتسجّل: وصل {amount}.» · «التحويل اللي بعده ({n} فاضلين) ←». The button opens the next order with a transfer to
  check, oldest first, in the same panel.
  - None left: «مفيش تحويلات تانية مستنية. ✓» and no button.
  - Save failed: today's refusal, in the same place, the typed amount kept.
- **New words:**

  | key | English | Arabic |
  |---|---|---|
  | `dpay.saved` | Recorded: {amount} received. | اتسجّل: وصل {amount}. |
  | `dpay.next` | Next transfer ({n} left) | التحويل اللي بعده ({n} فاضلين) |
  | `dpay.nextNone` | No other transfers waiting. ✓ | مفيش تحويلات تانية مستنية. ✓ |

- **The rule his yes also covers:** a choice never moves the page; the result of a save shows where the eye is,
  with the next item; a look-up opens on top, and closing it returns to the half-done job with what was typed kept.
  Where else: «المراجعة» after «✓ وافق على الطباعة»: the toast carries «ابعتها دلوقتي» (DO-20); «الموافقات» after a
  search reopens where it was (DF-10); «صرف» and «استلام» show «اتسجّل» in view, not 2,554 px down (DF-19); a phone
  call in the middle of a send no longer loses the chosen printer or workshop and day (DO-11).
- **What it changes of what he approved:** nothing. The job card stays a side panel with a fixed foot (#67
  decision 2, 29 Nov). Phone Back between screens is card 13 e (4 Dec), drawn on its own.
- **Small print:** the send panel jumping to its top after every choice is fault F10, on the separate list.
- **Recommendation:** yes.
- **Effort:** small for the example; medium for the rule everywhere.

### C4. Send several pieces of one order in one go

- **Question:** "Should Operations be able to tick several pieces and send them to one printer or workshop with
  one day and one WhatsApp message?"
- **Theme and settles:** theme 4 (first half). Settles PR-03, DO-12; the rule covers DO-22, PR-11, PR-17, DF-20.
- **Who gains:** Operations. Number: a three-piece order, paid to shipped, took **26 taps, 5 typed fields and three
  WhatsApp messages to the same printer** (cross-checked, PR-03). One send alone: 4 taps and close.
- **BEFORE:** Operations (ahmed), 360, Arabic. «الإنتاج» → filter «مستني يتبعت» → an order with two or more pieces
  waiting, made by the same printer or workshop → the send panel of one of them. **The designer first finds such
  an order on the local copy** (not checked here; POD-1008 has pieces in four groups, PR-04). If none exists, the
  card is drawn on a two-piece order and says "two pieces".
- **AFTER:**
  1. In «مستني يتبعت», each row gets a tick box (44 px) at its start. Nothing is ticked at first.
  2. Ticking shows a bar at the foot: «{n} متعلّمين · ابعتهم مع بعض» and «شيل العلامات».
  3. «ابعتهم مع بعض» opens today's send panel (#261), with at its top the list of the ticked pieces (product, size,
     quantity, order number). Below: the comparison of printers and workshops lists only those set for every
     ticked product; one agreed day; one note; one blanks slip («إرسال مع إيصال الخامة السادة») listing every
     ticked piece's blank; one WhatsApp message naming all the pieces.
  4. After the send: toast «اتبعتت {n} قطع لـ {house}.»; the rows move to «عند المطابع والورش».
  - One ticked: exactly today's single send.
  - No printer or workshop makes all of them: «مفيش مطبعة أو ورشة بتعمل كل دول. ابعت كل مجموعة لوحدها.» and the
    pieces grouped by who can make them.
  - A ticked piece refused by the server (for example, its order was cancelled meanwhile): nothing is sent, and the
    refusal names the piece in today's words («لسه ما خلصش: …»).
  - Still none ticked before you pick a printer or workshop (#143, 1 Dec).
- **New words:**

  | key | English | Arabic |
  |---|---|---|
  | `pq.pick.bar` | {n} ticked · Send them together | {n} متعلّمين · ابعتهم مع بعض |
  | `pq.pick.clear` | Untick all | شيل العلامات |
  | `pq.pick.title` | Send {n} pieces to one printer or workshop | ابعت {n} قطع لمطبعة أو ورشة واحدة |
  | `pq.pick.none` | No printer or workshop makes all of these. Send each group on its own. | مفيش مطبعة أو ورشة بتعمل كل دول. ابعت كل مجموعة لوحدها. |
  | `pq.pick.done` | {n} pieces sent to {house}. | اتبعتت {n} قطع لـ {house}. |

- **The rule his yes also covers:** work on several jobs of one order, or of one printer or workshop, at once:
  one send with one day and one message, and one «استلمناها» for what one trip brought (each piece is still
  checked on its own). The model is «فيلم DTF», which already ticks several (N-4, #240 C2).
- **What it changes of what he approved:** nothing is removed. It is a new way of working, added to the send panel
  he approved today (#261, 4 Dec). "None ticked before you pick" (#143, 1 Dec) is kept.
- **Recommendation:** yes.
- **Effort:** large.

### C5. "Everything came back fine" in one tap

- **Question:** "When work comes back from a printer or workshop, should the storekeeper fill the whole count with
  one button «كله رجع سليم», and change only the lines with a problem?"
- **Theme and settles:** theme 4 (second half: boxes that start empty). Settles DF-15; the rule covers BK-04,
  BK-08, MO-18, WH-19, MO-07, DO-23 (only its "filtered pick list" half, see below), BK-31, MO-17.
- **Who gains:** the storekeeper. Number: each line has four boxes «اتسلموا / سليم / بايظ / ناقص», **all at 0**,
  under a slip that fills the first screen (DF-15: seen on screen, not cross-checked). No count of taps is quoted.
- **BEFORE:** storekeeper (hassan), 360, Arabic. «المخزن» → «المطابع والورش» → a slip whose work is back → «استلم
  منهم» ("Receive back"). The golden data has hand-overs and returns at printers and workshops.
- **AFTER:** the same form.
  1. The slip folds to one line at the top: «إيصال {no} · {n} أصناف · اتسلّم {date} ▸» (tap to open it).
  2. Right under it, an outlined button «كله رجع سليم». It fills «سليم» on every line with what was handed over;
     «بايظ» and «ناقص» stay 0. Then a hint: «اتملت باللي اتسلّم. غيّر بس السطر اللي فيه مشكلة.»
  3. He changes a line with a problem; that line shows today's note that a gap is charged to the printer or
     workshop (approved, N-3, #261). The main button stays «سجّل».
  - Nothing is filled until he presses the button: the count stays his act.
  - Error: today's refusal, the typed lines kept.
- **New words:**

  | key | English | Arabic |
  |---|---|---|
  | `wh.ws.allOk` | All came back fine | كله رجع سليم |
  | `wh.ws.allOkHint` | Filled with what was handed over. Change only a line with a problem. | اتملت باللي اتسلّم. غيّر بس السطر اللي فيه مشكلة. |
  | `wh.ws.slipLine` | Slip {no} · {n} items · handed over {date} | إيصال {no} · {n} أصناف · اتسلّم {date} |

- **The rule his yes also covers:** where the answer is almost always the same, one tap gives it, or the box
  starts with it when nothing is being counted (the amount due in a payment, this month in a period); pick lists
  are filtered by the party (a received cheque offers the customers first, not 57 accounts: BK-04). Blind counts
  and blind receiving stay blind (must stay, summary §5 item 9). **Not covered:** picking the only printer or
  workshop in advance in the send panel, which would change "none ticked before you pick" (#143, 1 Dec); it is not
  on tonight's sheet.
- **What it changes of what he approved:** adds one button to the hand-back form drawn in the no-printing-in-house
  pictures ("Yes, approved", #202 C14, W-93, 3 Dec); the slip folds to one line. Nothing is removed.
- **Recommendation:** yes.
- **Effort:** small.

### C6. The storekeeper's «اليوم» shows his work

- **Question:** "Should the storekeeper's «اليوم» list what waits for him: slips to hand over, work back to count,
  goods to receive?"
- **Theme and settles:** theme 5 (first half). Settles IA-05, WH-07, WH-03, IA-14 (storekeeper part), DF-04.
- **Who gains:** the storekeeper. Numbers: his «اليوم» shows only «صندوقي», «مرتبي» and «آخر تعديلاتك»; the slip
  waiting for his «سلّم» is **1,149 px down «المخزن»** and on nothing he opens first (cross-checked, IA-05, corrected);
  when work comes back from a printer or workshop, **nothing tells him to count our blanks** (cross-checked, WH-03).
- **You said yes to this today (Q6, about 15:00):** the parcel from a printer or workshop goes to the storekeeper
  first, to count our blanks, before Operations takes the pieces for the check. This card shows how it would look
  on his home. (Q5's half that touches him is here too: he only says what is short; Finance's side is drawn next.)
- **BEFORE:** storekeeper (hassan), 360, Arabic. Sign in → «اليوم».
- **AFTER:** «اليوم» for the storekeeper, built from the rows of «مطلوب النهارده» (his model, must stay), in the order
  of his day. Each card has its count and opens the item in «المخزن» (C1's rule):
  1. «إيصالات مستنية تسليم ({n})» → the slip, with «سلّم».
  2. «رجعت من المطابع والورش: عِدّ خاماتنا ({n})» → «استلم منهم» (C5's form). Once he saves, the pieces go on to
     Operations' «رجعت ومستنية الفحص».
  3. «بضاعة مستنية استلام ({n})» → «استلام».
  4. «تحويلات في الطريق ({n})» (only where there are two places or more).
  5. «جرد الأسبوع مستنيك» when the weekly count is due.
  6. A quiet line, not a card: «ناقصين ({n}): الحسابات هي اللي بتطلبهم» → «قائمة الشراء».
  Then «صندوقي», «مرتبي», «آخر تعديلاتك» as today. Nothing waiting: «✓ كل ده تمام دلوقتي ({n})» (existing
  `sh.allClear`). His phone bar «اليوم، المخزن، المزيد» does not change.
  - Paid pieces "to issue" by «صرف» are NOT a card here: that is the old way out (fault F4) and depends on C20.
- **How Q6 reads on screen (my reading, to confirm):** jobs that left with a slip of our blanks come back through
  him (card 2), and his save raises Operations' check. Jobs with no blank of ours stay as today: Operations presses
  «استلمناها».
- **New words:**

  | key | English | Arabic |
  |---|---|---|
  | `sh.n.whSlips` | Slips to hand over ({n}) | إيصالات مستنية تسليم ({n}) |
  | `sh.n.whBack` | Back from printers and workshops: count our blanks ({n}) | رجعت من المطابع والورش: عِدّ خاماتنا ({n}) |
  | `sh.n.whReceive` | Goods to receive ({n}) | بضاعة مستنية استلام ({n}) |
  | `sh.n.whTransfers` | Transfers on the way ({n}) | تحويلات في الطريق ({n}) |
  | `sh.n.whCount` | The weekly count is due | جرد الأسبوع مستنيك |
  | `sh.n.whShort` | Running short ({n}): Finance orders them | ناقصين ({n}): الحسابات هي اللي بتطلبهم |

- **The rule his yes also covers:** every hand-off raises a card for the person who receives it: a slip to hand
  over, work back to count, money owed back, an answer to a request, shipped but not yet delivered. Where else:
  Finance's «فلوس لازم ترجع (N)» when a paid order is cancelled (OR-05, cross-checked: today the only sign is at
  y 1,357 of the order's panel); Operations' «اتشحنت ومستنية تتسلّم»; the answer to a team member's request
  («طلباتي للموافقة»); Marketing's «اليوم» (DF-14) is drawn next.
- **What it changes of what he approved:** nothing. He never saw the storekeeper's «اليوم» (the bar came with the
  role). "No new menu items" (#142 C4, 1 Dec) is kept: cards, not entries. It builds on his yes to Q6 today.
- **Recommendation:** yes.
- **Effort:** medium.

### C7. Management's «اليوم»: your decisions first, the team's work as short lines

- **Question:** "Should your «اليوم» show first only what waits for your decision, and the team's queues below as
  one short line each?"
- **Theme and settles:** theme 5 (second half). Settles IA-12, DF-13, VS-02; touches IA-22 only for Management.
- **Who gains:** Management. Numbers: **18 cards over 3.6 phone screens (2,841 px)**; transfers, the first step of
  the work, are the 13th card (IA-12, DF-13, VS §2.2: measured by three walkers, not in the cross-check).
- **BEFORE:** Management (mona), 360, Arabic. «اليوم», scrolled through (two or three pictures stacked, or the
  first screen with "18 cards" marked).
- **AFTER:**
  1. «الأرقام» line as today (one line on phones, #129).
  2. «محتاج منك دلوقتي» (existing heading) holds only his decisions, each a card as today: «الموافقات ({n})»,
     «مرتجعات مستنية قرارك ({n})», and any card only Management can act on.
  3. A new block «شغل الفريق»: one line per queue, in the order of the work, each with its count and opening its
     filter (C1): «تحويلات مستنية مراجعة · مستنية مراجعة التصميم · مستني يتبعت · متأخرة عند المطابع والورش ·
     رجعت ومستنية الفحص · جاهزة للشحن · مشاكل العملاء». A queue at 0 is not listed.
  4. A block «المخزن والفلوس»: the two running-low lines and the money lines, one line each.
  5. «✓ كل ده تمام دلوقتي (N)» as today.
  - Nothing waiting for him: the «محتاج منك دلوقتي» block shows «مفيش حاجة مستنية قرارك. ✓».
- **New words:**

  | key | English | Arabic |
  |---|---|---|
  | `sh.blk.team` | The team's work | شغل الفريق |
  | `sh.blk.stockMoney` | Stock and money | المخزن والفلوس |
  | `sh.needsNone` | Nothing waits for your decision. ✓ | مفيش حاجة مستنية قرارك. ✓ |

  Reused: `sh.needs` «محتاج منك دلوقتي», `sh.allClear`, the cards' own titles.
- **The rule his yes also covers:** one «اليوم» per role, in that role's order of work; cards only for what waits
  for that role; other roles' work as quiet lines. Where else: Operations' 13 cards put in the order of the work.
  **Not covered:** Finance's «الأرقام» line (that is C19).
- **What it changes of what he approved:** CHANGES WHAT HE APPROVED: the «اليوم» card sets (#67 body, 29 Nov; after
  no printing in house, #240 C2, 3 Dec); the two running-low cards become lines (#202 C17, 3 Dec); the look of the
  team's cards becomes lines (#67). The cards' words stay.
- **Recommendation:** yes.
- **Effort:** medium.

### C8. The big button is only the next step that can work

- **Question:** "In an order's panel, should the main button change with the order's state, so «سجّل إنه اتشحن»
  shows only once every piece is checked?"
- **Theme and settles:** theme 6. Settles OR-02, VS-05, DO-10, OR-19, OR-25; the rule covers DO-04, VS-12, VS-13,
  VS-08, IA-19, OR-18, BO-02, DO-25, MO-19 (PR-01, DO-01, DO-02, PR-06, PR-02, VS-04 are faults F7 to F9, F11).
- **Who gains:** Operations, Management, Finance. Number: «سجّل إنه اتشحن» ("Mark shipped") is the red main button
  on **all 12 unshipped orders, and the server refuses every press** (cross-checked, OR-02: "a design question,
  not a fault").
- **BEFORE:** Operations (ahmed), 360, Arabic. «كل الطلبات» → an order with pieces still at a printer or workshop
  (for example POD-1008) → its panel, scrolled to the shipping block and the red button.
- **AFTER:** the same panel, same order.
  - No red main button. The four shipping fields fold to one grey line with the reason:
    «الشحن بيفتح لما كل القطع تتفحص ({done} من {n} خلصوا)».
  - Every other button stays, each in the state where it works:

    | Order state | Main button (filled) | Who sees it |
    |---|---|---|
    | Not paid | «سجّل تحويل وصل» | Finance, Management. Operations sees «مستني الدفع: الحسابات بتراجعه» and no button |
    | Paid, pieces in work | none | all |
    | Every piece checked | the shipping fields open, «سجّل إنه اتشحن» | Operations, Management (Finance never sees the shipping fields) |
    | Shipped | «سجّل إنه اتسلّم» | Operations, Management |
    | Delivered, cancelled | none | all |

  - The piece rows stay as today: where each piece is (card 13 a) is drawn on its own sheet.
- **New words:**

  | key | English | Arabic |
  |---|---|---|
  | `ship.waitPieces` | Shipping opens once every piece is checked ({done} of {n} done) | الشحن بيفتح لما كل القطع تتفحص ({done} من {n} خلصوا) |
  | `dpay.waitFinance` | Waiting for payment: Finance checks it | مستني الدفع: الحسابات بتراجعه |

  Reused: `ship.markShipped` «سجّل إنه اتشحن».
- **The rule his yes also covers:** one main action per state and role, and only where it can succeed; others
  hidden, or greyed with the reason («اختار مطبعة أو ورشة الأول»); in a decision the recommended answer is filled
  and the override outlined; a panel's foot button really does the action. Where else: the send panel's foot
  «📤 إرسال للمطبعة/الورشة», which today only folds the form (DO-04); the five yes/no styles in «الموافقات» become one
  pair (VS-13); the pause dialogs; the set-up link. «فيلم DTF» follows C14.
- **What it changes of what he approved:** CHANGES WHAT HE APPROVED in how the buttons show: "one side panel with
  all its real buttons" (#67 small call A, 29 Nov). Every button stays; each shows only in the state where it works.
  If the rule reaches «المخزن», the dark «اصرف» (wh-4, W-69, 3 Dec) becomes outlined: also a change.
- **Small print:** if the order has a payment screenshot, Operations sees a broken picture there: fault F22.
- **Recommendation:** yes.
- **Effort:** medium.

### C9. One name for the customer's day

- **Question:** "Should the day we promised the customer have one name everywhere in the dashboard: «معاد العميل»?"
- **Theme and settles:** theme 7. Settles WD-06; the rule covers WD-07, WD-08, WD-15, WD-16, WD-18, IA-10, WD-24,
  WD-25, OR-13, OR-17, VS-06, PR-08 and the other wording findings that change no word he approved.
- **Who gains:** everyone who reads dates. Number: the customer's day has **four names**: «الاستلام المتوقع» (each
  order row), «ميعاد التسليم» (the sort), «معاد العميل» (the late cards and the board), «ميعاد التوصيل» (the payment
  box); and «تسليم» also means the hand-over to a printer or workshop (WD-06: read in the code and on screen, not
  cross-checked).
- **BEFORE:** Management (mona), 360, Arabic. «كل الطلبات» with the sort open («ميعاد التسليم، الأقرب الأول») and the
  first rows («الاستلام المتوقع: …»).
- **AFTER:** the same screen: the sort reads «معاد العميل، الأقرب الأول», the rows read «معاد العميل: …». The board
  and the cards already say «معاد العميل» and do not change.
- **Changed words (team texts only; the customer's pages keep theirs):**

  | key | English today → new | Arabic today → new |
  |---|---|---|
  | `ship.eta` | Expected delivery → Customer's day | الاستلام المتوقع → معاد العميل |
  | `of.sort.due` | Due date, soonest first → Customer's day, soonest first | ميعاد التسليم، الأقرب الأول → معاد العميل، الأقرب الأول |
  | `sh.n.lateHint` | Past their expected day → Past the customer's day | عدّت ميعاد الاستلام المتوقع → فات معاد العميل |

  «ميعاد التوصيل» inside `dpay.paidFrom` («الطلب مستني يتبعت…») is NOT changed: that sentence is his yes of this
  morning (card 4 row 4, #259).
- **The rule his yes also covers:** one table of names, in the order of the work, used by every chip, pill, card,
  tab and menu entry, in both languages; a sentence shows only while it is true; his wording rules everywhere.
  Where else: «تسليم» kept for the hand-over only (English "Handed over", not "Sent"); the order number written one
  way, «POD-1004» (his rule, #77, 29 Nov). **Not covered by this yes (each changes a word he approved):** «قيد
  التنفيذ», «الطلب مستني يتبعت», «إيصال», the title «مين يطبع كل منتج», the «الإنتاج» group names.
- **What it changes of what he approved:** nothing, as far as the records show. Not checked: whether «الاستلام
  المتوقع» on the order rows came from the 29 Nov pictures (the 207 pictures were not opened).
- **Small print:** the order's two stage names (F14), «الطلب مستني يتبعت» on shipped orders (F13) and the eight
  texts that call workshops printers (W2) are on the separate lists.
- **Recommendation:** yes.
- **Effort:** small.

### C10. One page for each printer or workshop, with its days to pay

- **Question:** "Should each printer or workshop have one page with everything about it (its jobs now, what it
  makes, its prices, what we owe and its days to pay), opened from wherever its name appears?"
- **Theme and settles:** theme 8. Settles IA-08, MO-08, PR-15, OR-16; the rule covers PR-10, DO-08, BK-05, BK-06,
  BK-13, BK-14, BK-16, IA-09, IA-21, DF-21, MO-11, BO-03, BO-15, BO-16, BO-17.
- **Who gains:** Operations, Finance, Management. Number: one printer or workshop is spread over **three screens in
  two menu groups** (jobs on the board, what it makes and its prices in «أدوات الإنتاج», what we owe in «الفلوس»)
  (IA-08, MO-08, PR-15: two walkers agree; not cross-checked). In the test copy **5 of 6 accounts show «متأخر»,
  6,425 EGP**, though nobody set their days to pay (summary Q7).
- **You said yes to this today (Q7, about 15:00):** "each supplier give us different time to pay so this must be
  set up". Read as: every account we owe (suppliers, printers and workshops) has its own days to pay, and
  «متأخر» counts from them. The field exists today: «أيام الآجل (٠: كاش)» (`fin.sup.terms`). This card shows it
  on the page.
- **BEFORE:** Management (mona), 360, Arabic. «الموردين والمطابع والورش» → one printer (for example «مطبعة النخبة
  DTF») → its page: money only, «متأخر» on its bills.
- **AFTER:** the same printer's page, sections in this order:
  1. Head: name, kind of work («طباعة / حفر / قص ليزر / CNC / تطريز»), phone and «واتساب».
  2. «شغل عندهم دلوقتي ({n})»: one line per job (order number, product, agreed day, late in red as on #251 rows),
     and «افتحه في عند المطابع والورش».
  3. «بيعملوا إيه»: the products set for it (#143), folded after five, linking to «المطابع والورش» to change.
  4. «الأسعار»: folded, opening the price list (`0fb2bcb`).
  5. «الحساب» (Finance and Management only): what we owe, «أيام الآجل: {n} يوم», the bills with «متأخر» only after
     those days, «كشف حساب», «ادفع».
  - Days not set: «أيام الآجل: مش متحددة» and, for Finance, «حددها» (opens «عدّل البيانات»). Until set, «متأخر»
    is not shown (to confirm: today 0 = cash, so every bill counts late from day one).
  - For the AFTER the designer sets 30 days on that printer in their own copy, so its «متأخر» clears; the card
    says so in small print.
  - No jobs now: «مفيش شغل عندهم دلوقتي.» Operations sees sections 1 to 4 with no amounts.
  - The name on a job row still opens the board (#251, approved this morning).
- **New words:**

  | key | English | Arabic |
  |---|---|---|
  | `hp.jobsNow` | Their jobs now ({n}) | شغل عندهم دلوقتي ({n}) |
  | `hp.jobsNone` | No jobs with them right now. | مفيش شغل عندهم دلوقتي. |
  | `hp.openBoard` | Open in “At printers & workshops” | افتحه في «عند المطابع والورش» |
  | `hp.makes` | What they make | بيعملوا إيه |
  | `hp.prices` | Prices | الأسعار |
  | `hp.account` | Account | الحساب |
  | `hp.terms` | Days to pay: {n} days | أيام الآجل: {n} يوم |
  | `hp.termsNone` | Days to pay: not set | أيام الآجل: مش متحددة |
  | `hp.termsSet` | Set them | حددها |

- **The rule his yes also covers:** one home per thing; every other mention is a one-line summary that links there.
  Where else: one place for balances and one list of money movements (today 80+ rows twice, 10.7 screens: BK-06);
  one editor per price (product editor and «الأسعار والتكاليف»); the approval limit set in one place (BK-13, which
  changes #75, 29 Nov: drawn next, not covered by this yes).
- **What it changes of what he approved:** CHANGES WHAT HE APPROVED: the house's page in «الموردين والمطابع
  والورش» grows from money only to the whole house (`780817d`, 29 Nov: «الفلوس» holds payables and stays reachable
  there). Kept as they are: the board as its own entry (#122, 30 Nov), the list «مين يطبع كل منتج» by product
  (#157, #158), «المخزن»'s tab «المطابع والورش» (#261 C1, 4 Dec). Q7 is his yes of today.
- **Recommendation:** yes.
- **Effort:** large.

### C11. The menu: in the order of the work (two options)

- **Question:** "Which menu: A (in the order of the work) or C (today's menu, a few moves)? Or keep today's?"
- **Theme and settles:** theme 10. Settles IA-07, IA-13, IA-11, IA-27, IA-28, BO-26, BO-28, WD-23, OR-23, PR-26,
  MO-25; IA-29 (where «طلبات الحقوق» sits) follows C15.
- **Who gains:** Management first (his daily inbox), everyone finding things. Number: «الموافقات» is the first
  entry of the last menu group, **below the fold at 1366** and **below the first screen of «المزيد»** on a phone
  (22 entries, 1,347 px) (IA-07: measured, not cross-checked). Honest note for the card: the menu alone changes
  few tap counts (`ia.md` §6, "common to all three"); it is about where things are.
- **BEFORE:** Management (mona), 1366, Arabic: the side menu as today (groups «الطلبات», «أدوات الإنتاج»,
  «الكتالوج», «التسويق», «الفلوس», «الإدارة والإعدادات»).
- **AFTER, option A (by the order of the work), Management, 1366:**

  ```
  اليوم
  الموافقات ٦                (pinned under «اليوم», with its badge)
  [الطلبات]   كل الطلبات · المراجعة · الإنتاج · عند المطابع والورش · فيلم DTF
  [العملاء]   مشاكل العملاء · طلبات الحقوق · حسابات العملاء
  المخزن                     (a group of one shows no heading)
  [الفلوس]    الحسابات · الخزنة والبنوك · الموردين والمطابع والورش
  [الكتالوج]  المنتجات · تصميمات جاهزة
  [التسويق]   التسويق · الكوبونات
  [التقارير والإعداد]  الإحصائيات · المطابع والورش · الفريق والصلاحيات · سجل النشاط · الافتتاح الخاص · النسخ الاحتياطي
  ```

- **AFTER, option C (smallest change), Management, 1366:**

  ```
  اليوم
  الموافقات ٦                (pinned under «اليوم» on a computer; first in «المزيد» on a phone)
  [الطلبات]   كل الطلبات · المراجعة · الإنتاج · عند المطابع والورش · مشاكل العملاء · طلبات الحقوق · حسابات العملاء · الإحصائيات
  [أدوات الإنتاج]  فيلم DTF · المطابع والورش
  المخزن                     (own group)
  [الكتالوج]  المنتجات · تصميمات جاهزة
  [التسويق]   التسويق · الكوبونات
  [الفلوس]    الحسابات · الموردين والمطابع والورش · الخزنة والبنوك
  [الإدارة والإعدادات]  الفريق والصلاحيات · سجل النشاط · الافتتاح الخاص · النسخ الاحتياطي
  ```

  In both, each role sees only its entries (`src/roles.js`); the phone's «المزيد» sheet lists the same order; the
  bars do not change. Every name stays.
- **New words (group headings only):**

  | key | English | Arabic |
  |---|---|---|
  | `nav.g.customers` (A) | Customers | العملاء |
  | `nav.g.reportsSetup` (A) | Reports and set-up | التقارير والإعداد |

  Reused: «الطلبات», «الفلوس», «الكتالوج», «التسويق», «أدوات الإنتاج», «الإدارة والإعدادات».
- **The rule his yes also covers:** daily things first, set-up and reports last, in the menu and «المزيد»;
  Management's inbox right under «اليوم». **Not covered:** the phone bars (the board on Operations' bar, DO-17,
  changes #67: drawn next) and the order of the tab rows of «الحسابات» and «المخزن» (they change #67 small calls
  C and F, #202 C3 and #229; drawn after his answer to C18).
- **What it changes of what he approved:** CHANGES WHAT HE APPROVED.
  - A: the menu groups and their order (#67 body, 29 Nov; «التسويق», #139 C1, 1 Dec; the board second, #122,
    30 Nov); «أدوات الإنتاج» disappears; «المخزن» leaves «أدوات الإنتاج» (picture wh-1, #202 C3, 3 Dec);
    «الموافقات», «طلبات الحقوق» and «المطابع والورش» leave «الإدارة والإعدادات» / «أدوات الإنتاج»; «الإحصائيات» moves.
  - C: «المخزن» gets its own group (wh-1, #202 C3); «طلبات الحقوق» moves; the order inside «الطلبات» (#122);
    «الموافقات» pinned (29 Nov menu).
- **Recommendation:** option A. Same cost and the same tap counts as C (`ia.md` §6), and it is the only one where
  the menu reads in the order of the work, which is what "more organized" means here (task brief, yardsticks).
- **Effort:** small for either (reordering the menu); the landings it relies on are C1.

### C12. Ask once before anything final, and let a mistake be taken back the same day

- **Question:** "Should the storekeeper be able to cancel his own stock note the same day, and ask Management for a
  correction after that?"
- **Theme and settles:** theme 11. Settles WH-05; the rule covers BK-19, DF-22, BK-21, MO-28, BK-25, WH-12 (MO-01,
  "1,5" saved as 1.50, is fault F6).
- **Who gains:** the storekeeper, Finance. Number: **a receipt, an issue, a supplies or packaging note, a return
  from a printer or workshop and a customer's return cannot be cancelled or edited**; only a hand-over, a transfer
  and a count can (cross-checked, WH-05: "confirmed").
- **BEFORE:** storekeeper (hassan), 360, Arabic. «المخزن» → «استلام» → his recent receipt note (the golden data has
  receipts; WH-05 used IN-0005): no cancel, no edit.
- **AFTER:** the same note.
  - His own note, made today, not yet matched by Finance: an outlined «الغي الإذن». It asks once: «تلغي {no}؟
    الكميات هترجع زي ما كانت.» with «الغيه» (filled) and «لا، سيبه». After: toast «اتلغى {no}.»
  - Matched by Finance, or older than today: «الغي الإذن» greyed with the reason «الحسابات طابقته مع الفاتورة»
    (or «ده من يوم تاني»), and «اطلب تصحيح», which sends a correction to «الموافقات» and shows on the note
    «التصحيح مستني الإدارة».
  - Error: today's refusal, in place.
- **New words:**

  | key | English | Arabic |
  |---|---|---|
  | `wh.note.cancel` | Cancel this note | الغي الإذن |
  | `wh.note.cancelAsk` | Cancel {no}? The quantities go back to what they were. | تلغي {no}؟ الكميات هترجع زي ما كانت. |
  | `wh.note.cancelYes` | Cancel it | الغيه |
  | `wh.note.cancelNo` | No, keep it | لا، سيبه |
  | `wh.note.cancelled` | {no} cancelled. | اتلغى {no}. |
  | `wh.note.matched` | Finance matched it to the bill | الحسابات طابقته مع الفاتورة |
  | `wh.note.oldDay` | This is from another day | ده من يوم تاني |
  | `wh.note.fix` | Ask for a correction | اطلب تصحيح |
  | `wh.note.fixWaiting` | The correction waits for Management | التصحيح مستني الإدارة |

- **The rule his yes also covers:** one question before anything final or unusual; a same-day cancel on one's own
  note, then a correction that waits for Management; Undo in the toast where the action allows it. Where else:
  locking a month in «إعداد الدفاتر» asks once (BK-19); «اعتمد الكل» on a count with a large line asks once (DF-22:
  a −47 reels line, 658 EGP); a money move that would take a place below zero asks once (BK-21: InstaPay −700);
  «هالك» on a returned piece asks once (WH-04).
- **What it changes of what he approved:** nothing. The no-cancel rule for stock notes is the Warehouse chat's
  choice (W-66), not his words. The approval limit (EGP 5,000, #75) stays.
- **Recommendation:** yes.
- **Effort:** medium.

### C13. Calmer rows: the row opens the item, rare buttons behind «⋯»

- **Question:** "In «المنتجات» (Products), should a tap on the row open the product, with «إيقاف مؤقت» and «وقف
  البيع» behind «⋯», and a tag only when something is not normal?"
- **Theme and settles:** theme 12. Settles BO-14, VS-09, VS-07 («المنتجات» part); the rule covers VS-01 (outside
  «الإنتاج»), OR-24, BO-21, VS-22 to VS-25, WD-10, BK-22, BK-24, MO-16, WD-11, VS-14 to VS-17, VS-20, VS-21, IA-25,
  BO-19, BO-27, BK-15, BK-30, MO-22, MO-23, OR-22, OR-26, PR-18, PR-25, WH-17, WH-26, WD-13, WD-14, WD-30.
- **Who gains:** Catalogue and Management. Numbers: **150 buttons on a page of 50 products** (BO-14); the normal
  state tagged on every row, «على الموقع» **×48** (VS-07); about 130 px a product, 9.84 phone screens for 50 (VS P9)
  (all measured, not cross-checked).
- **BEFORE:** Management (mona), 360, Arabic. «المنتجات», first screen: each row with a dark «تعديل», an outlined
  «إيقاف مؤقت» and a tag «على الموقع».
- **AFTER:** the same 50 products.
  - The whole row opens the product editor (as today's «تعديل» does). No button on the row.
  - At the row's end, «⋯» (44 px) with «إيقاف مؤقت» and «وقف البيع» (as he approved on 29 Nov).
  - No tag for the normal state. Tags only for what is not normal: «موقوف», «من غير تكاليف», «محتاجة نظرة». At most
    three colour pairs on the screen.
  - «+ منتج جديد» stays the one filled button on the screen.
  - The designer measures the new row height on the AFTER and quotes it; no other number.
- **New words:** none (all reused: `pm.pause` «إيقاف مؤقت», the existing «وقف البيع», «موقوف», «من غير تكاليف»,
  «محتاجة نظرة»).
- **The rule his yes also covers:** no filled button repeated on rows; the row opens its panel, rare actions go
  behind «⋯»; a tag only for what is not normal; one part per job (tabs, chips, tiles, a decision pair, one
  failed / empty / loading line with a next step); nothing under 12 px; every target 44 px; no page wider than its
  screen. Where else: «تصميمات جاهزة» («على الموقع» ×51), «الفريق والصلاحيات» («شغال»), «الموافقات» («مستني» on every
  card), «الكوبونات». **Not covered (each changes an approval, drawn next if he wants):** «افتح الطلب» on every order
  row (#67, #74, 29 Nov) and the «مدفوع» tag (#30 C2, 28 Nov) in «كل الطلبات»; the dark «اصرف» (wh-4, 3 Dec). **Not
  raised at all:** the «الإنتاج» rows (#251, live this morning).
- **What it changes of what he approved:** it restores #67 small call B (29 Nov: «وقف البيع» in the row's «⋯») and
  his 44 px rule (`SCREENS-BRIEF.md`, 29 Nov). One reading (BO-14) says the 29 Nov stage 4 row had «تعديل» and
  «إيقاف مؤقت» on it; if so, this CHANGES WHAT HE APPROVED (#67 stage 4, 29 Nov). The digest supports the "restores"
  reading; the card shows the second reading in small print until the 29 Nov picture is checked.
- **Recommendation:** yes.
- **Effort:** medium.

---

## Part 2: two new questions (C14, C15)

Short cards, one picture each only where it helps.

### C14. May Operations send a DTF film themselves?

- **Question:** "May Operations send a DTF film to the printer themselves, as they send every other job?"
- **Settles:** PR-06, DO-02 (fault F9 waits on this answer); theme 6.
- **Today:** only Management can send a film. Operations is given «جهّز فيلم DTF» and fills the film, then is
  refused at the last button «ابعت الفيلم للمطبعة». Never decided (N-4 and the plan are silent).
- **If yes:** Operations' button works as it does for Management. **If no:** Operations' last button becomes «ابعت
  للإدارة توافق», and the film waits in «الموافقات».
- **Picture (optional):** Operations (ahmed), 360, «فيلم DTF», the foot of the film with today's button; no AFTER.
- **New words (only if no):** `dtf.askMgmt` · Send to Management to approve · ابعت للإدارة توافق.
- **Changes what he approved:** nothing either way («فيلم DTF» as a film sent to a DTF printer, N-4, #240 C2, stays).
- **Recommendation:** yes.

### C15. Who answers a rights request: Operations or Catalogue?

- **Question:** "When someone says a design uses their work, who handles it: Operations (as today) or Catalogue?"
- **Settles:** BO-10, IA-29, IA-30 (and where «طلبات الحقوق» sits in the menu, C11).
- **Today:** Operations handles it and must ask Management to pause the design. Never decided.
- **If Catalogue:** the request goes to Catalogue, who looks after the designs; the pause still waits for
  Management; Management sees every request. **If Operations:** as today.
- **Picture:** none needed.
- **Changes what he approved:** nothing.
- **Recommendation:** Catalogue, with the request visible to Management.

---

## Part 3: where two of his own decisions pull against each other (C16 to C21)

Each card shows both decisions with dates and sources, what each leads to on the screen, and asks which stands.
**No side is picked** (CLAUDE.md, "One answer per decision across chats"). The question form for all six: "Which
stands: the first or the second?"

### C16. Where «مستني الدفع» sits in «الإنتاج»

- **First:** 29 Nov, decision 3 (#67 body): "«مستني الدفع» sits at the end of Production, with its count in the top
  row jumping to it". Built that way (`admin.html:202-222`).
- **Second:** 4 Dec, card 13 b: yes to the design task "«الإنتاج» shows waiting-for-payment first, with the
  customer's name". That card showed only a BEFORE picture and did not say "last" was his own decision.
- **On the screen:** first → today's page: five groups, «مستني الدفع» last, its count a chip at the top. Second →
  «مستني الدفع» first, each row with the customer's name, the other four groups below.
- **Pictures:** two, Management (mona), 360: today's top of «الإنتاج», and a mock-up with «مستني الدفع» first. The
  second carries "changes what he approved (decision 3, 29 Nov, #67)".
- **Settles:** themes 2 and 5 for «الإنتاج»; PR-04, PR-12 depend on it.

### C17. Attaching a guest's orders to an account

- **First:** 28 and 29 Nov (#38 body and C1): attach "by phone only together with the SMS check", "neither interim
  change".
- **Second:** 4 Dec (site-study answer 3): yes to attaching on the same browser with the same mobile; live this
  morning as #254.
- **On the screen:** first → no attaching until the SMS check exists. Second → as live today. Nothing may widen it
  (for example by mobile alone) without his answer.
- **Picture:** none (the change is on the customer's side).
- **Note for the card:** the record does not show that he was reminded of the first answer on 4 Dec.

### C18. Long rows of tabs on a phone

- **First:** the open tab slides into view with arrows (Marketing, #183, 2 Dec; the warehouse, #229, 3 Dec).
- **Second:** three tabs and «المزيد», with a folding first row (the books, #229 point 4, 3 Dec, which replaced
  D-22's "four"; #186, 2 Dec).
- **On the screen:** first → every long row slides («الحسابات» would slide too). Second → every long row shows three
  tabs and «المزيد» («المخزن» and «التسويق» would change). Today both exist, so one pattern changes one of them.
- **Pictures (optional):** one phone picture of each, «المخزن» (hassan) and «الحسابات» (sara), at 360.
- **Settles:** the tab-row part of themes 10 and 12 (IA-20, WH-06, BK-11, VS P6).

### C19. Finance's home: "only money" or the production counts?

- **First:** 29 Nov (#67 body): Finance's «اليوم» shows only money.
- **Second:** 30 Nov (`8a828da`): the «الأرقام» line, with production counts and no amounts, for everyone who sees
  orders; one line on phones (#129, 1 Dec).
- **On the screen:** today Finance's home opens with production counts (VS-18, DF-23, IA-22). First → Finance's
  «الأرقام» shows money only. Second → as today.
- **Picture (optional):** Finance (sara), 360, the top of «اليوم».

### C20. May «صرف» still take a made job's blank?

- **First:** 3 Dec, W-93 (#202 C14, picture ni-w3): «صرف» for packing only, no «اصرف» on a made job; a made job's
  blank leaves only on the hand-over slip.
- **Second:** 3 Dec, «صرف» approved "as drawn" (#202 C3), and W-95 point 4 (the Warehouse chat's later note) still
  lets a production person take a note.
- **On the screen:** first → «صرف» lists only production supplies, packaging and plain or returned pieces, the
  supplies form first; the badge «صرف ٦» and the home row «٦ قطعة مدفوعة مستنية صرف للإنتاج» go. Second → as
  today, with both ways out for a blank.
- **Small print:** today a blank issued by «صرف» leaves with no slip and is never counted back: fault F4, on the
  separate list whichever way he answers.
- **Settles:** theme 9 (DF-01, WH-01, WH-02, DO-16, WD-05, WH-14, DF-18 follow the answer).

### C21. Team money that waits, and team money that does not

- **First:** every expense recorded by a team member waits for Management, whatever the amount (#67 money design,
  29 Nov; 25 to 28 Nov).
- **Second:** money moves and payments up to the limit (EGP 5,000) save at once (#75, 29 Nov).
- **On the screen:** in the money check, an expense of 50 waited while a payment of 100 saved at once.
- **Question (different from the five above):** "Is this difference meant?" It may well be; we do not judge it.
- **Note:** the summary says to ask only if proposal M2 goes to him; the brief lists all six, so it is here,
  marked "shown, not judged". The chief of staff may drop it.

---

## Drawn next (his yeses of this afternoon that fit no card tonight)

| His yes | Why not tonight | Where it will be drawn |
|---|---|---|
| Q1: an order with an uploaded screenshot waits for Finance instead of cancelling itself (touches the 24-hour hold "for now", #30 C1, 28 Nov) | Its screen (the order's payment box and the customer's email) is not the example of any theme | The order panel's payment box, Finance |
| Q2: a made piece of a cancelled order waits for his decision like a returned piece; the old tick leaves the cancel form (touches 3 Dec) | It would fit C2's «مرتجعات» block, but the test data has no such piece, so the AFTER would claim more than the BEFORE shows | «الموافقات» and the cancel form |
| Q3: a failed delivery is sent again once at our cost; a second failure comes to him | New flow with its own screens | The order panel after «سجّل إنه اتشحن» |
| Q4 (his way): the customer is shown a newer delivery date with the reason that the order is running late; nobody types a message | Customer-side screen; open points: who sets the new date, where the customer sees it | The board's «غيّر المعاد» and the customer's order page |
| Q5: Finance orders from the supplier; the storekeeper only says what is short | The storekeeper's half is in C6; Finance's side (a card or line on her «اليوم», «قائمة الشراء» for her) is not drawn | Finance's «اليوم» and «قائمة الشراء» |
| Q8: money a partner puts in or takes out waits for him when Finance records it | Its form («الخزنة والبنوك» → «إيداع / سحب») is not tonight's theme 11 example | «الخزنة والبنوك», Finance |

Folded tonight: Q6 into C6, Q7 into C10 (and Q5 in part into C6).

Also drawn next (not his yeses, but named on tonight's cards as "not covered"): the board on Operations' bar
(DO-17), the order of the tab rows of «الحسابات» and «المخزن» (after C18), the approval limit in one place (BK-13),
Marketing's «اليوم» (DF-14), «كل الطلبات» rows (#67, #74, #30 C2), picking the only printer or workshop in advance
(#143).

---

## The split for three UI designers (Part 1)

By screen area, with as few sign-ins as possible.

| Designer | Cards | Area | Sign-ins | Widths |
|---|---|---|---|---|
| 1 | C1, C4, C8, C9 | Orders and production: «الإنتاج», the send panel, the order panel, «كل الطلبات» | mona, ahmed | 360 |
| 2 | C2, C7, C10, C11, C13 | Management's own screens: «الموافقات», «اليوم», a printer's page, the menu, «المنتجات» | mona only | 360 (C11 at 1366) |
| 3 | C3, C5, C6, C12 | Warehouse and money desk: the payment box, «المخزن» parts, the storekeeper's «اليوم» | sara, hassan | 360 (C3 at 1366) |

Designer 2 has five cards, but one sign-in and two of them (C11, C13) need no new state. Part 2 and Part 3
pictures (C14 optional, C16 two pictures, C18 and C19 optional) go to whoever finishes first; C16 needs mona at
360 and sits naturally with designer 1.

---

## What I could not do, or chose

**Not done, and why:**
- I opened no atlas picture and ran no dashboard (the brief's economy rule and the 30 minutes). Every BEFORE is a
  route to reach, not a checked picture: the designer confirms it shows what the card says.
- C4: not checked that the golden data has an order with two or more pieces waiting to be sent to the same printer
  or workshop. The card says what to draw if not.
- C6: not checked how many of each storekeeper card the golden data fills; a card at 0 is not listed.
- Numbers for C3, C5, C7, C9, C10, C11, C13 come from findings that were not cross-checked; they are labelled so,
  and the QA reviewer keeps a number only if the BEFORE picture shows it.
- New i18n key names were checked against the `public/js/i18n*.js` words I searched, not against every key.
- Theme 9 has no Part 1 card (see the top); its content is C20 and fault F4.

**Where I chose between two readings:**
1. **C9, the one name.** WD-06 proposed «ميعاد التوصيل» / "delivery date" (and his Q4 answer says "delivery date",
   for the customer). I chose «معاد العميل» / "customer's day" for the team's texts, because it is already the word
   on the board and the cards he approved (#122, #123) and on the must-stay list; the customer's pages keep their
   own words. The chief of staff may swap it; the card then changes the approved card title «معادها بعد معاد
   العميل» and must say so.
2. **C6, Q6 on screen.** "The parcel goes to the storekeeper first" read as: jobs that left with a slip of our
   blanks come back through his count, and his save raises Operations' check; jobs with no blank of ours stay with
   Operations' «استلمناها». To confirm with him on the card.
3. **C10, Q7 "each supplier".** Kept the chief of staff's reading (every account we owe, printers and workshops
   included). Open: with days not set, «متأخر» is hidden (my draft) or counted from day one as today (0 = cash).
4. **C13, the «المنتجات» row.** BO-14 reads the change as against #67 stage 4; VS-09 and the digest as restoring
   #67 small call B. The card says "restores", with the other reading in small print until the 29 Nov picture is
   checked.
5. **C21.** Kept as the sixth conflict because the brief asks for six, though the summary would ask it only with
   proposal M2.
