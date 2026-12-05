# UX spec: three small dashboard pictures (5 Dec 2026)

Brief: `brief.md` in this folder. Nothing here is built until Management says yes to each picture. Nothing is drawn by this file (layouts and colours are the UI designer's). Words follow `docs/uiux/reference/writing-guide.md`; makers are «المطبعة / الورشة», «مورد» is not used; prepayment only.

Who sees these screens: «الإنتاج» and its ticks need the right `production` (`src/roles.js:76`: Operations has it; `src/roles.js:73`: Finance does not). So in practice **Operations and Management**. Finance does not see these three pictures. Only `payments` (Management, Finance) gets «راجع الدفع» (`public/js/admin.js:2298`).

---

## Picture 1. «الإنتاج»: the «مستني الدفع» tile counts two things as one

### 1. Today
- The tile counts distinct orders in `q.awaitingPayment`: `public/js/admin.js:2328` (`pay: new Set(...orderId).size`), label `admin.now.pay` «مستني الدفع» (`public/js/i18n.js:1822`). The server puts into that list every unpaid prepaid order, including one whose customer sent a transfer (`src/app.js:9730`, `waitsForPayment` at `src/app.js:4950`).
- «كل الطلبات» splits the same orders: `check` = payment status `checking` and not waiting for Management's approval; `waiting` = all the rest (`src/app.js:9812-9814`), said with `dpay.lineWaiting` and `dpay.lineCheck` (`public/js/i18n.js:2322-2329`), drawn at `public/js/admin.js:3393`: «٣ طلبات مستنية الدفع، تحويلين للمراجعة».
- Each row in the group already carries the pill «تحويل للمراجعة» (`dpay.pill.check`) or «مستني موافقة الإدارة» (`dpay.pill.approval`) (`public/js/admin.js:2294`). The row's own data has what is needed (`payment.status`, `payment.approval`), so no server change is needed.
- Result today: 5 on the tile, 3 + 2 in «كل الطلبات».

### 2. Proposed change
**Recommended: split the tile in two, for everyone who sees «الإنتاج».** Same kind of tile as today's, in the same filter line:
- «مستني الدفع» counts the orders nobody has paid (the customer's move). Same rule as «كل الطلبات»'s «طلبات مستنية الدفع», so the two screens agree. An order waiting for Management's approval of an overpayment stays here (as `src/app.js:9810` does).
- «تحويلات للمراجعة» counts the orders with a transfer waiting for a check (Management's or Finance's move).
- Placed right after «مستني الدفع» in the line. Pressing it filters the page to those rows, exactly as the other filters do (the group stays one group, today's `#awaiting-pay`, and keeps its heading `pay.waitingTitle`).
- Under the group's help line, one split line for those who open the page on «الكل»: «٣ طلبات مستنية الدفع، تحويلين للمراجعة» (today's two keys, joined as at `public/js/admin.js:3393`). It lets the group be read without the tiles.
- Why also for Operations: they cannot check a payment, but they are the ones the customer phones; knowing whose move it is (the customer's or the team's) is the point of the split.

**Alternative (small, less clear):** keep one tile and rename it «مستني فلوسها» ("Waiting for money"), with the split line under the group's heading only. One filter fewer, but the number still joins two different moves.

### 3. Words (key · English · Arabic · where)
| key | English | Arabic | Where |
|---|---|---|---|
| `admin.now.pay` (kept) | Waiting for payment | مستني الدفع | tile label (unchanged) |
| `admin.now.check` NEW | Transfers to check | تحويلات للمراجعة | second tile label, like `admin.now.printing` is a fixed plural label with the number above it |
| `q.what.check` NEW | transfers to check only | التحويلات اللي للمراجعة بس | the «بتعرض:» line when the filter is on (next to `q.what.pay` «الطلبات المستنية الدفع بس») |
| `q.showing`, `q.orders.*`, `q.showAll`, `q.nothingNow` (kept) | Showing: · {n} orders · Show all · Nothing here now. | بتعرض: · طلب/طلبين/{n} طلبات/{n} طلب · اعرض الكل · مفيش حاجة هنا دلوقتي. | the filter's "showing" line (unit `q.orders`: one «طلب واحد», two «طلبين», 3–10 «{n} طلبات», 11+ «{n} طلب») |
| `dpay.lineWaiting.*` (kept) | 1 order waiting for payment · 2 … · {n} … | طلب واحد مستني الدفع · طلبين مستنيين الدفع · {n} طلبات مستنية الدفع · {n} طلب مستني الدفع | split line, first half |
| `dpay.lineCheck.*` (kept) | 1 transfer to check · 2 … · {n} … | تحويل واحد للمراجعة · تحويلين للمراجعة · {n} تحويلات للمراجعة · {n} تحويل للمراجعة | split line, second half |
| `dpay.pill.check`, `dpay.pill.approval`, `dpay.open` (kept) | Transfer to check · Waiting for Management's approval · Check the payment | تحويل للمراجعة · مستني موافقة الإدارة · راجع الدفع | row (unchanged) |

Separator in the split line: «، » in Arabic, " · " in English (`public/js/admin.js:3393`).

### 4. States to draw
| State | What shows |
|---|---|
| Before (today), «الكل» | One tile «٥ مستني الدفع»; group below with 5 rows. |
| After, «الكل» (3 unpaid, 2 transfers) | Tiles «٣ مستني الدفع» and «٢ تحويلات للمراجعة»; the split line under the help line; the same 5 rows, pills as today. |
| Transfers 0 | Second tile is left out, as the «مستني الدفع» tile is today at 0 (`public/js/admin.js:2336`: hidden unless its filter is on). The split line says only «٣ طلبات مستنية الدفع». |
| Unpaid 0, transfers 2 | Only «٢ تحويلات للمراجعة»; split line «تحويلين للمراجعة». |
| Both 0 | No tiles, group hidden, page opens with «مستني يتبعت» (as today). |
| Filter «تحويلات للمراجعة» on | Only that tile marked; the group shows only the rows with the pill; «بتعرض: التحويلات اللي للمراجعة بس (٢ طلب)…»; «اعرض الكل ✕». |
| Count 1 / 2 | «طلب واحد مستني الدفع» / «طلبين مستنيين الدفع»; tile shows the digit only. |
| Operations | Both tiles and the split line; rows with name, no amount, no «راجع الدفع» (as today). |
| Management | Same, plus the amount and «راجع الدفع» on each row. |
| Finance | Not drawn: has no «الإنتاج». |
| Phone 360 | Tiles slide sideways in the filter line as today; the new tile sits fourth, so it is off the first screen (as «مستني الدفع» is today, card 16). Split line wraps on two lines in English. |
| Computer 1366 | Filters wrap on two lines; both tiles in view above the group. |
| Keyboard | Two tiles are real buttons, tab order left to right, today's marked-state and focus ring; a tile at 0 is not shown, so no disabled one to draw. |

### 5. The question for Management
**"In «الإنتاج», shall «مستني الدفع» show only the orders nobody has paid, and a new tile «تحويلات للمراجعة» show the transfers waiting for a check?"** Recommendation: yes. Effort: small (one more tile, one more filter value, one line; no server change).

### 6. Does not change
Card 16's order of the page (the group stays first, with the customer's name); the row, its pills and «راجع الدفع» (only for those who may check payments); the rule that an unpaid order offers nothing to start making it; «كل الطلبات» and its sentence; the count of the «مستني مراجعتك» and other tiles. One open point carried from card 16 (not solved here): whether the «مستني الدفع» count moves first in the line.

---

## Picture 2. «مستني يتبعت»: the send panel opens for one piece only, with no word why

### 1. Today
- «ابعتهم مع بعض» with two or more ticked asks the warehouse once (`pickSlipMode`); if the blanks are not one of the two approved cases (`c04c.md`), it opens today's single send for the **first** ticked piece, and the others stay ticked: `public/js/admin.js:1506-1517` (comment at `:1315-1316`). No line says why.
- The bar is under the list (`public/js/admin.js:1340`, `.q-pickbar`); the panel covers it on a phone and sits at the side on a computer.

### 2. Proposed change
**Recommended: one line at the top of the panel that opened, under its title, only when two or more were ticked.** It names the piece opened, says the blanks are why, and says the others stay ticked and how to continue. The ticks of the others are not touched (as built, and as `c04c.md` approved: "the others stay ticked"). After this piece is sent, its row leaves «مستني يتبعت», the bar says the rest («٢ متعلّمين»), and «ابعتهم مع بعض» opens the next piece the same way, with the same line while two or more remain. When one is left, no line (one ticked opening alone is expected).

**Alternative (2 lines):** do not open the panel at all; show the same line in the bar and leave the ticks. The team learns before a panel opens, but it changes what card 23 approved ("opens today's single send"), so Management would need to say yes to that.

### 3. Words
| key | English | Arabic | Where |
|---|---|---|---|
| `pq.pick.alone` NEW | Opened “{product}” on its own: the blanks of these pieces can't go in one send yet. The rest stay ticked: send them one at a time. | فتحنا «{product}» لوحدها: الخامة السادة بتاعة القطع دي مش بتتبعت مع بعض دلوقتي. الباقي لسه متعلّم: ابعتهم واحدة واحدة. | a notice line (the existing `.notice` kind, `role="status"`) directly under the single panel's title and order line; shown only when 2+ were ticked. {product} glued with the site's isolating helper, as `pq.pick.done` does |

One sentence covers all four reasons (a mix, short at the place, free at the printer, a sender who may hand blanks over themselves, `c04c.md`), because the person can do the same thing in all four: send one at a time. «خامة سادة» is the owner's word for blanks; no plain «خامات».

### 4. States to draw
| State | What shows |
|---|---|
| Before | Single panel for the first piece, no line; bar gone (panel over it). |
| After, 2 ticked | Same panel with the line at the top; list behind: both rows still ticked. |
| After, 3 ticked, first sent | Panel closes (result as today); list: 2 ticked, bar «٢ متعلّمين» (`pq.pick.count.two` «قطعتين متعلّمين»); press «ابعتهم مع بعض»: next piece, line again. |
| 1 ticked | Single panel, no line, as today. |
| Panel closed without sending | Ticks stay; bar stays. |
| Roles | Operations, Management only (ticks need `production`). Management who can hand blanks over gets the line too (it is one of the four cases). |
| Phone 360 | Line is 2 to 3 lines of text between the title block and the first card; Arabic and English both fit without scroll sideways. |
| Computer 1366 | Same line inside the 620 px side panel. |
| Keyboard | Nothing new to focus; the line is read once when the panel opens (`role="status"`); focus goes where it goes today. |

### 5. The question for Management
**"When «ابعتهم مع بعض» has to open one piece alone because of the blanks, shall the panel say so in one line, and keep the other pieces ticked?"** Recommendation: yes. Effort: small (one line in the panel, no server change).

### 6. Does not change
Which blanks cases go together (cards 21 and 23); the ticks of the pieces left out; the single send; the bar's words; the server.

---

## Picture 3. «مستني يتبعت»: the two refusals come only after «إرسال»

### 1. Today
- Ticks of two orders are not stopped (`pickedNow` at `public/js/admin.js:1326`; the panel then just lists the order numbers, `:1411-1412`). «إرسال» then answers `sendManyOrders` in red beside the button: «دلوقتي بس قطع طلب واحد تتبعت مع بعض.» (`src/i18n.js:176`, thrown at `src/app.js:12397`).
- The chips «الإرسال عبر» (`houses.via`, `public/js/admin.js:1423-1430`) offer e-mail when the place has an e-mail. If its preferred way is e-mail, it is chosen on picking the place (`:1478-1479`). «إرسال» then answers `sendManyEmail` (`src/i18n.js:178`, `src/app.js:12404`): «القطع مع بعض بتتبعت على الواتساب دلوقتي؛ على الإيميل ابعتهم واحدة واحدة.»

### 2. Proposed change
**Recommended (two small parts, each stops the refusal before the work):**
- **A. Two orders ticked:** the bar shows the sentence above its buttons and «ابعتهم مع بعض» is switched off (`aria-disabled`, so keyboard users can still reach it and hear why; it does nothing when pressed). «شيل العلامات» works as today. Nothing is unticked for the team (an automatic untick would be a surprise).
- **B. Several pieces, e-mail:** in the panel the «الإيميل» chip is greyed with a short reason after it (the way «(مفيش إيميل)» is shown today), WhatsApp is chosen whatever the place prefers, and under the chips the existing sentence is shown in muted small text. The server's refusals stay as they are, as a backstop.

**Alternative (2 lines):** for A, untick the other orders' pieces when a piece of a different order is ticked. It is the fewest taps, but it removes ticks the person made.

### 3. Words
| key | English | Arabic | Where |
|---|---|---|---|
| `pq.pick.oneOrder` NEW | Pieces of one order only can be sent together for now. | دلوقتي بس قطع طلب واحد تتبعت مع بعض. | line in the bar, above the count and buttons, shown while ticks span 2+ orders. Same words as `sendManyOrders` (`src/i18n.js:176`), word for word |
| `pq.pick.emailOne` NEW | (one at a time only) | (واحدة واحدة بس) | suffix after the greyed «الإيميل» chip, in `.muted`, where `houses.noEmail` sits today |
| `pq.pick.waOnly` NEW | Several pieces go by WhatsApp for now; by e-mail, send them one at a time. | القطع مع بعض بتتبعت على الواتساب دلوقتي؛ على الإيميل ابعتهم واحدة واحدة. | muted small line under the chips; same words as `sendManyEmail` (`src/i18n.js:178`), word for word |
| `pq.pick.count.*`, `pq.pick.clear`, `pq.pick.send` (kept) | {n} ticked · Untick all · Send them together | قطعة واحدة متعلّمة / قطعتين متعلّمين / {n} متعلّمين (3–10, 11+) · شيل العلامات · ابعتهم مع بعض | the bar (unchanged) |
| `houses.byEmail`, `houses.byWhatsApp`, `houses.via`, `houses.noEmail`, `houses.noWhatsApp` (kept) | as today | as today | chips |

### 4. States to draw
| State | What shows |
|---|---|
| Before (A) | Two orders ticked: bar with count and active «ابعتهم مع بعض»; panel opens; error only after «إرسال». |
| After (A) | Two orders ticked: the sentence above the bar's buttons; «ابعتهم مع بعض» greyed (aria-disabled), count and «شيل العلامات» normal. Untick one order's pieces: the line goes, the button turns on. |
| One order, any number ticked | Bar as today, no line. |
| 0 ticked | No bar. |
| Before (B) | Place that prefers e-mail, 2 pieces: «الإيميل» chosen; red line after «إرسال». |
| After (B) | «الإيميل» greyed with «(واحدة واحدة بس)», «واتساب» chosen, the muted line under the chips; «إرسال» works. |
| B, place with no WhatsApp number | «واتساب» greyed with `houses.noWhatsApp` as today, both chips off; the rest of the panel as today (the button's rule is not changed; not re-checked here). |
| B, one piece only | Not this panel (single send, today's chips). |
| Roles | Operations, Management. |
| Phone 360 | The bar's line wraps; bar gets taller (finding 1 of the re-check already shows the buttons wrapping at 360, the UI designer should keep buttons at 44 px and put the line above them). Chips wrap as today. |
| Computer 1366 | The line sits in the bar's row above the buttons; chips on one line. |
| Keyboard | The greyed «ابعتهم مع بعض» stays in the tab order with `aria-describedby` pointing to the line; Enter or Space do nothing. The greyed e-mail chip is skipped by arrow keys, as `houses.noEmail` is today, its reason being visible text. Focus ring for the greyed bar button: the same 2 px accent, offset 2, as the re-check's fix 4 and 5. |

### 5. The question for Management
**"Shall the team be told before «إرسال» when they tick pieces of two orders (the bar says so and waits) or choose e-mail for several pieces (e-mail is greyed and WhatsApp is chosen)?"** Recommendation: yes. Effort: small (client only; the server's answers stay as a backstop).

### 6. Does not change
The panel's parts and order; the files, day, sample tick, blanks block and the note; the one WhatsApp message; the server's rules and answers; sending several pieces of several orders or by e-mail (still not offered: that remains for a later picture, as card 21 and `c04b.md` say).

---

## Where two earlier decisions pull against each other
- Card 23 said a case not drawn "keeps today's single send" (Picture 2's reason line is built on that), while the first card said a ticks-and-bar that leads to a panel that cannot send is "a dead end"; the line in Picture 2 is the least that makes the single send readable as an answer, not a dead end. No change to either decision.
- Management's 4 Dec rule that ticking pieces of several orders is "the owner's rule under Your yes also covers" (card 4) is not yet drawn; Picture 3 A stops it for now and does not decide it either way.

## What I checked in the code
`public/js/admin.js:1323-1345, 1400-1432, 1470-1530, 2288-2300, 2326-2340, 3393`; `public/js/i18n.js:1822, 1897-1915, 2076, 2322-2336`; `public/js/i18n-admin-tools.js:108-125`; `src/i18n.js:176-178`; `src/app.js:4950, 9720-9730, 9805-9814, 12397-12404`; `src/roles.js:66-76`; `public/css/admin-orders.css:509-513`. Not walked in a browser: this is a lean spec, the pictures come next.

---

## Changes after the first drawing

These win over what is above (rulings 5 to 10 of `rulings.md`, `qa-verdict.md`, `ds-consistency.md`). Everything not named here stays.

### Picture 1 (ruling 7): two groups, not one group and a split line
- In «الكل» the page has two groups, in this order: «مستني الدفع» (orders nobody paid; first, as card 16) and right after it «تحويلات للمراجعة» (the customer sent a transfer, nobody has confirmed it yet). No group holds the other kind. **The split line is dropped** (and with it the order question of ruling 5); `dpay.lineWaiting` and `dpay.lineCheck` stay used only by «كل الطلبات».
- Which group a row is in: transfer to check = payment status `checking` and not waiting for Management's approval (`src/app.js:9812`); everything else unpaid, an overpayment waiting for Management's approval included, is in «مستني الدفع». Same rule as the tiles.
- A group with nothing in it is not shown (heading and lead line included), as `#awaiting-pay` is today (`public/js/admin.js:2290`). Unpaid 0 and transfers 2: only the second group. Both 0: neither; the page opens with «مستني يتبعت».

| key | English | Arabic | Where |
|---|---|---|---|
| `pay.checkTitle` NEW | Transfers to check | تحويلات للمراجعة | heading of the second group (same look as `pay.waitingTitle`); same words as the tile `admin.now.check` |
| `pay.checkHelp` NEW | The customer sent a transfer and Finance has not confirmed it yet: it is not sent to a printer or workshop until it is confirmed. | العميل بعت التحويل والحسابات لسه ماأكّدتوش: مش هيتبعت لمطبعة أو ورشة غير لما يتأكّد. | the group's lead line (muted small, under the heading), in the shape of `pay.waitingHelp` |
| `pay.waitingHelp` (kept) | Paid in advance and not paid yet: not sent to a printer or workshop until you mark the money received. | طلبات بالدفع المقدّم لسه ماتدفعتش: مش هتتبعت لمطبعة أو ورشة غير لما تعلّم إن الفلوس وصلت. | first group's lead line. **No word needs changing now**: it was never about transfers (its words are "not paid yet"), and "mark the money received" is still what ends the wait. Management and Finance can also confirm a transfer; the new line names Finance as the usual one, as `role.finance.does.transfers` does |
| `q.what.check` NEW | transfers to check only | التحويلات اللي للمراجعة بس | the «بتعرض:» line when the new tile is on |

- **Tile pressed.** «مستني الدفع» shows only its own group (the second group hidden); «تحويلات للمراجعة» shows only its own group (the first hidden). «الإنتاج» has the line `q.showing` + `q.what.<filter>` + count + «اعرض الكل ✕» (`public/js/admin.js:2354-2358`), so for the new tile: «بتعرض: **التحويلات اللي للمراجعة بس** (طلبين)» / "Showing: **transfers to check only** (2 orders)". The count uses `q.orders.*` (`public/js/i18n.js:1912-1915`): 1 «طلب واحد», 2 «طلبين», 3–10 «{n} طلبات», 11+ «{n} طلب»; English "1 order", "2 orders", "{n} orders". The existing line for «مستني الدفع» (`q.what.pay`) now counts only unpaid orders; its words stay.
- **Rows.** The first group keeps its pill «مستني موافقة الإدارة» where it applies (it is the only thing that tells that row apart). The second group **drops** the amber pill «تحويل للمراجعة»: every row in it is one, and the heading says so; keeping it would repeat the same tag on every row. (This also means `dpay.pill.check` is no longer drawn in «الإنتاج»; it stays in «الطلبات» and the order's panel.) Rows otherwise as card 16: number, customer's name, way of paying, amount for those who may see it, «مستني لحد …», «راجع الدفع» for those who may check payments.
- **States to redraw:** «الكل» with both groups (3 and 2); unpaid 0 (only the second group); transfers 0 (only the first); each tile on, with its own line; 360 and 1366, Arabic and English; Operations (no amount, no button) and Management.

### Picture 2: does the note say the next step?
Yes, add a clause: QA is right that a person may close the panel and look for the other row's own button. One sentence for every count (no count forms): «ابعتهم مع بعض» is the button's name, so it reads right whether one or several are left, and «الباقي» ("the rest") is one piece or many.

| key | English | Arabic | Where |
|---|---|---|---|
| `pq.pick.alone` (replaces the first text) | Opened “{product}” on its own: the blanks of these pieces can't go in one send yet. The rest stay ticked: after this one, press “Send them together” again. | فتحنا «{product}» لوحدها: الخامة السادة بتاعة القطع دي مش بتتبعت مع بعض دلوقتي. الباقي لسه متعلّم: بعد دي اضغط «ابعتهم مع بعض» تاني. | same place: top of the single panel, only when 2+ were ticked, `role="status"` |

Frames: 2 ticked (line, one left) and 3 ticked, first opened alone (same line, two left; the list behind with the ticks visible).

### Picture 3A (ruling 9): a second sentence for the way out
Yes, one short second sentence, in the same line (one `role="status"` element, so both are announced); the first sentence stays word for word. It names the action; no new control.

| key | English | Arabic | Where |
|---|---|---|---|
| `pq.pick.oneOrder` (kept) | Pieces of one order only can be sent together for now. | دلوقتي بس قطع طلب واحد تتبعت مع بعض. | first sentence (unchanged) |
| `pq.pick.oneOrderWay` NEW | Untick the pieces of the other orders to go on. | شيل علامات قطع الطلبات التانية عشان تكمّل. | straight after the first, same line and style |

I did not point to «شيل العلامات»: it clears every tick, which is not "go on". At 360 (count with the sentences under it as small muted text, then the two buttons side by side): the two sentences are about 90 characters and wrap to two or three short lines under the count; they still read in order (rule, then what to do), because each stands on its own and the buttons come after them. No change to the focus rule for the greyed button.

### Picture 3B (ruling 10)
No change in the words. The reason «(واحدة واحدة بس)» only moves outside the dimmed chip (markup, no wording).
