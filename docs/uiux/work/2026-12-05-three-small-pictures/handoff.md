Build note: three small fixes on «الإنتاج» (R1, R2, R3a with R3b), Management's yes of 5 Dec

**For the main chat.** These are dashboard changes, not the editor's. Files: `public/admin.html`, `public/js/admin.js`, `public/js/i18n.js`, `public/js/i18n-admin-tools.js`, `public/css/admin-orders.css`. There are three parts, and each can be built on its own. The code was read on `uiux/design-work` (live branch merged in, HEAD `08692e01`). In this folder, the order of authority is: this file > `cards.md` > `rulings.md` (later rulings win) > `ux-spec.md` (its last section, "Changes after the first drawing", wins) > `ds-consistency.md` > `ds-check.md` > `notes.md`.

**What he approved.** On 5 Dec 2026 he got a sheet of four yes/no questions (R1, R2, R3a, R3b), each recommended yes. His answer, word for word: "Yes for all". His yes approves the design only; he is asked "send it?" before this goes to the main chat. Who sees all three: «الإنتاج» and its ticks need `production` (`src/roles.js:78` Operations; Management has every right). Finance has no «الإنتاج».

**Pictures.** All are in `img/` as `.png` (`cards.md` names them `.webp`). Each comes in `-ar-` and `-en-`, at 360 and 1366, except `q1b2` and `q2c`, which are 360 only. The "before" frames are today's screens.

---

## Part R1. Two tiles and two groups: «مستني الدفع» and «تحويلات للمراجعة»

**Approved:** "Should «الإنتاج» show the orders nobody paid and the transfers to check as two tiles and two lists?" Yes.

| Picture | Shows |
|---|---|
| `q1a-before` | today: one tile «٥ مستني الدفع», one mixed list |
| `q1b-after` | «الكل»: tiles «٣ مستني الدفع» and «٢ تحويلات للمراجعة»; group «مستني الدفع», then group «تحويلات للمراجعة» |
| `q1b2-after-first-screen` (360) | the first phone screen: both payment tiles are further along the sliding row, not on the first screen |
| `q1d-filter-check` | the new tile pressed: «بتعرض: **التحويلات اللي للمراجعة بس** (طلبين)», «اعرض الكل ✕», only the second group |
| `q1c-zero-transfers` · `q1c-zero-unpaid` | only the first group and its tile · only the second group and its tile |

**Today in the code**
- One group, `section#awaiting-pay` with `#awaiting-pay-list` (`public/admin.html:212-216`), filled by `renderAwaitingPay` (`public/js/admin.js:2288-2303`).
- Each row has the pill «تحويل للمراجعة» or «مستني موافقة الإدارة» (`:2297`).
- The tile counts every unpaid order: `pay: new Set(...).size` (`:2328`). Its label is `admin.now.pay` (`i18n.js:1822`). It is shown only above 0 or while its filter is on (`:2336`).
- The filter line is built at `:2354-2360`. The group is hidden by filter at `:2366`. `Q_PARTS` is at `:2314`.
- The server sends every item of an unpaid prepaid order as `awaitingPayment` (`src/app.js:9730`). Each row's `payment` carries `status` and `approval: true` when an overpayment waits for Management (`:9721`).
- «كل الطلبات» splits the same orders: check = `status === 'checking' && !approvalWaiting`, waiting = the rest (`src/app.js:9809-9813`). It says so at `admin.js:3393`.

**Build**
1. **One rule, client side, no server change.** An order is a *transfer to check* when `payment.status === 'checking' && !payment.approval`. Every other unpaid order is *waiting for payment*, including one whose overpayment waits for Management's approval. This is the rule of `src/app.js:9812`, applied to the rows' own fields.
2. **Counts.** `counts.pay` = distinct orders waiting for payment. New `counts.check` = distinct orders with a transfer to check. Each number matches its own group.
3. **Tiles.**
   - Add the key `check` right after `pay` in the tile list. In Arabic it sits to the left of «مستني الدفع».
   - Label: `admin.now.check`.
   - It follows the same show rule as `pay`: shown above 0 or while its filter is on.
   - Look: the same `.stat` pill (`admin-orders.css:135-146`), with the accent count through `.has` and no colour of its own.
   - Add `Q_PARTS.check = ['check']` and keep `pay: ['pay']`. Add `check` to the filters counted in `q.orders` (`:2360`).
4. **Groups.**
   - After `#awaiting-pay`, add a second section with the same markup: `section#awaiting-check` > `h2.q-h` `pay.checkTitle` > `p.muted.small` `pay.checkHelp` > `div.queue-list#awaiting-check-list`.
   - `renderAwaitingPay` fills each list with its own orders, in the same row markup.
   - A group with no rows is hidden, heading and lead line included, as `#awaiting-pay` is today (`:2290`).
   - With filter `pay`, only the first group shows; with filter `check`, only the second; with «الكل», both. Extend `:2366`: `#awaiting-pay` is hidden unless `parts` includes `pay` and it has rows; `#awaiting-check` unless `parts` includes `check` and it has rows; any other filter hides both.
   - The «راجع الدفع» click handler (`:2304-2307`) is attached to both lists.
5. **Rows.**
   - The first group keeps «مستني موافقة الإدارة» where it applies.
   - The second group **drops the amber pill** «تحويل للمراجعة»: its heading says it, so it is not repeated on every row. The pill stays in «الطلبات» and the order's panel.
   - Everything else stays as card 16: number, customer's name, way of paying, amount for those with `orders.amounts`, «مستني لحد …», and «راجع الدفع» only with `payments`.
   - Operations sees no amount and no button; Management sees both.

**CSS: one look for both groups without sharing an id.** Today the group's look is keyed to the id (`admin-orders.css:129`, `:197-203`, `:302`). Give both sections the class `q-pay-group` and change those selectors from `#awaiting-pay` to `.q-pay-group`:
```css
body.na #tab-queue .q-h, body.na .q-pay-group .q-h { margin: 12px 0 0; font-size: 18px; }              /* :129 */
body.na .q-pay-group { display: grid; gap: 8px; }                                                      /* :197-203 */
body.na .q-pay-group[hidden] { display: none; }
body.na .q-pay-group > p { margin: 0; color: var(--ink-2); font-size: 14px; }
body.na .q-pay-group .queue-list { gap: 0; background: #fff; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
body.na .q-pay-group .pay-row { margin: 0; border: 0; border-top: 1px solid var(--line); border-radius: 0; box-shadow: none; padding: 12px 16px; }
body.na .q-pay-group .pay-row:first-child { border-top: 0; }
body.na .q-pay-group .btn { min-height: 40px; }
/* :302, inside the max-width: 999px block */ body.na #tab-queue .notice .btn, body.na .q-pay-group .btn { min-height: 44px; }
```
The JavaScript keeps using the ids (`$('awaiting-pay')`, `$('awaiting-check')`).

**Words**

| Key | English | Arabic |
|---|---|---|
| `admin.now.check` (new, `i18n.js` beside :1822) | Transfers to check | تحويلات للمراجعة |
| `pay.checkTitle` (new, beside :2076) | Transfers to check | تحويلات للمراجعة |
| `pay.checkHelp` (new) | The customer sent a transfer and Finance has not confirmed it yet: it is not sent to a printer or workshop until it is confirmed. | العميل بعت التحويل والحسابات لسه ماأكّدتوش: مش هيتبعت لمطبعة أو ورشة غير لما يتأكّد. |
| `q.what.check` (new, beside :1902) | transfers to check only | التحويلات اللي للمراجعة بس |

Kept as they are: `admin.now.pay`, `pay.waitingTitle`, `pay.waitingHelp`, `q.what.pay` (it now counts unpaid orders only; its words stay), `q.showing`, `q.showAll`, `q.orders.*` (1 «طلب واحد», 2 «طلبين», 3–10 «{n} طلبات», 11+ «{n} طلب»), `dpay.pill.approval`, `dpay.open`.

**States:**
- «الكل» with both groups (3 and 2).
- No transfers to check: only the first tile and group.
- Nothing unpaid: only the second tile and group.
- Both 0: no tiles; the page opens with «مستني يتبعت».
- Each tile pressed, with its own line.
- Operations and Management.
- Phone: the tiles slide sideways as today. Both payment tiles sit off the first screen, and there is no edge cue (a known gap; none is added).

**Accessibility:**
- The tiles are the existing `button.stat` with `aria-pressed`, and the filter line keeps `role="status"` (`admin.html:211`).
- Tile height is 36 px at 1366 and 44 px under 1000 px (`admin-orders.css:293`), as today.

**Does not change:**
- Card 16's order (the «مستني الدفع» group first, with the customer's name).
- «كل الطلبات» and its sentence (`dpay.lineWaiting`, `dpay.lineCheck` stay there only).
- The other tiles, and the rule that an unpaid order offers nothing to start making it.

**Test:**
- With 3 orders nobody paid, 2 transfers to check and 1 overpayment waiting for approval (6 unpaid orders): the tiles read 4 and 2, and «كل الطلبات» says the same (`pay.check` 2, `waiting` 4).
- Each tile filters to its own group.
- A group at 0 is gone.
- Operations sees no amounts or buttons.
- Arabic and English, 360 and 1366.
- One `id` per element (no duplicate `awaiting-pay`).

---

## Part R2. The single send panel says why it opened for one piece

**Approved:** "When the send panel opens for one piece only, should it say why and what to do next?" Yes.

| Picture | Shows |
|---|---|
| `q2a-before` | today: the panel with no word why |
| `q2b-after` | the line at the top of the panel; the other piece still ticked behind it (1366) |
| `q2c-after-closed` (360) | the first piece sent (simulated); the other still ticked; the bar «قطعة واحدة متعلّمة» |
| `q2d-after-three` | three ticked, the first opened alone, same line; the two others ticked behind the panel (1366) |

**Today:** with 2+ ticked, «ابعتهم مع بعض» asks `pickSlipMode`. In a blanks case that cannot go together, it opens the single send for the first ticked piece (`openPanel('job', items[0].id, …)`, `public/js/admin.js:1513-1518`), and the others stay ticked. The panel head is in `jobPanelHtml` (`:2796`, head at `:2813`).

**Build:**
- Remember that the single panel was opened from the bar while 2 or more were ticked (for example `aloneFrom = items[0].id` at `:1516`, cleared when that panel closes).
- While it is set, show one line in the panel head, under the title and order line: `<p class="na-note" role="status">` spanning the head's text column (`grid-column: 1 / -1`, full width, edges aligned with the lines below).
- Use neutral `.na-note` (`admin-shell.css:167`); not `.notice`, not a warning tone.
- `{product}` is the piece's product name, isolated with `tIsolated` as `pq.pick.done` does (`:1432`).
- The other ticks are not touched.
- After the piece is sent, its row leaves «مستني يتبعت» and the bar shows the rest. «ابعتهم مع بعض» opens the next piece the same way, with the same line while 2+ are ticked.
- With 1 ticked: no line.

| Key | English | Arabic |
|---|---|---|
| `pq.pick.alone` (new, `i18n-admin-tools.js` beside :108-125) | Opened “{product}” on its own: the blanks of these pieces can't go in one send yet. The rest stay ticked: after this one, press “Send them together” again. | فتحنا «{product}» لوحدها: الخامة السادة بتاعة القطع دي مش بتتبعت مع بعض دلوقتي. الباقي لسه متعلّم: بعد دي اضغط «ابعتهم مع بعض» تاني. |

Kept: `pq.pick.count.*` («قطعة واحدة متعلّمة», «قطعتين متعلّمين», «{n} متعلّمين»), `pq.pick.send`.

**Accessibility:**
- The line is read once when the panel opens (`role="status"`).
- Nothing new to focus; focus goes where it goes today.
- Text is 14 px.

**Does not change:** which blanks cases go together (cards 21, 23); the single send; the bar's words; the server.

**Test:**
- 2 ticked in a case that cannot go together: the line appears and the other piece stays ticked. Send it: the bar reads «قطعة واحدة متعلّمة».
- 3 ticked: the same line; after sending, «قطعتين متعلّمين», and the next piece opens with the line.
- 1 ticked: no line.
- The panel opened from the row's own button: no line.
- Arabic and English, 360 and 1366.

---

## Part R3. Told before «إرسال», not after

### R3a. Pieces of two orders ticked: the bar says so, the button is greyed

**Approved:** "Pieces of two orders ticked: should the bar say so at once, with the button off?" Yes.

| Picture | Shows |
|---|---|
| `q3a-before` | today: refused only after «إرسال» |
| `q3a-after` | two orders ticked: the line and the greyed «ابعتهم مع بعض»; 360 in two rows, 1366 with the boxed line first |
| `q3a-after-focus` | the greyed button reached from the keyboard: ring readable |

**Today:**
- `renderPickBar` (`public/js/admin.js:1326-1343`) draws the count (`.q-pick-n`, `role="status"`), «شيل العلامات» and «ابعتهم مع بعض». Ticks of several orders are not stopped (`pickedNow`, `:1325`).
- The server refuses on «إرسال» with `sendManyOrders` (`src/app.js:12397`; words `src/i18n.js:176`).

**Build:**
- When the ticked pieces span 2 or more `orderId`s (`renderPickBar` also toggles the class `q-pick-two` on `#pick-bar`, so the phone rules below apply only then and today's one-row bar stays as it is for one order):
  - the bar gets a first child `<p class="na-note q-pick-why" id="pick-why" role="status">` holding both sentences, `pq.pick.oneOrder` then `pq.pick.oneOrderWay`;
  - «ابعتهم مع بعض» gets `aria-disabled="true"` and `aria-describedby="pick-why"`. Do not use `disabled`, so it stays in the tab order and is read with its reason.
- The click handler at `:1505-1507` returns while `aria-disabled="true"`, as it does for `disabled`. Keep `data-pick-send`.
- Nothing is unticked. «شيل العلامات» works as today.
- When the ticks are back to one order, the bar is redrawn as today: no line, button on. That moment is not drawn; nothing extra to build.

**CSS to add (exact)** in `public/css/admin-orders.css` beside `:511`; all four go there (the first two repeat the values of `styles.css:102`'s `.btn:disabled`; `styles.css` itself is not edited):
```css
.btn[aria-disabled="true"] { opacity: .5; cursor: not-allowed; }
.btn[aria-disabled="true"]:focus-visible { opacity: .75; outline: 2px solid var(--accent); outline-offset: 2px; }
.q-pickbar { flex-wrap: wrap; }
.q-pickbar .q-pick-why { flex: 1 1 100%; }
```
**The two-row bar under 1000 px** (q3a-after-360): row 1 is the count with the sentences under it as plain small muted text (no box); row 2 is «شيل العلامات» and «ابعتهم مع بعض» side by side at equal width, 44 px high. The English «Send them together» wraps inside its button. Our reading of `ds-consistency.md` finding 3 and `notes.md`, in today's tokens:
```css
@media (max-width: 999px) {
  .q-pickbar.q-pick-two .q-pick-n { flex: 1 1 100%; order: 0; }
  .q-pickbar.q-pick-two .q-pick-why { order: 1; padding: 0; background: none; border: 0; color: var(--ink-3); font-size: 13px; }
  .q-pickbar.q-pick-two .btn { order: 2; flex: 1 1 0; white-space: normal; }
}
```
At 1366 the line stays boxed (`.na-note`), above the count and buttons, in two rows.

| Key | English | Arabic |
|---|---|---|
| `pq.pick.oneOrder` (new) | Pieces of one order only can be sent together for now. | دلوقتي بس قطع طلب واحد تتبعت مع بعض. |
| `pq.pick.oneOrderWay` (new) | Untick the pieces of the other orders to go on. | شيل علامات قطع الطلبات التانية عشان تكمّل. |

The first sentence matches the server's `sendManyOrders` word for word.

**Accessibility:**
- Both sentences sit in one `role="status"` element, announced when the second order is ticked.
- The greyed button is focusable. Its focus ring is the 2 px accent at offset 2, with the button at opacity .75 while focused (the ring is about 3.2:1; at .5 it would be about 2.1:1).
- The sentence is never dimmed.
- Both buttons stay 44 px.

**Test:**
- Tick pieces of two orders: the line appears and the button is greyed. Enter or Space on it does nothing; a screen reader reads its reason; Tab reaches it with the ring visible.
- Untick one order's pieces: the line goes and the button works.
- One order with many pieces: no line.
- The server's refusal still answers a hand-made request.
- 360: two rows, no sideways scroll, the list above still visible.
- Arabic and English.

### R3b. Several pieces: e-mail greyed with its reason, WhatsApp chosen

**Approved:** "Several pieces to a place that prefers e-mail: should e-mail be greyed and WhatsApp chosen?" Yes.

| Picture | Shows |
|---|---|
| `q3b-before` | e-mail chosen; refused after «إرسال» |
| `q3b-after` | «الإيميل» greyed with «(واحدة واحدة بس)» beside it, «واتساب» chosen, the sentence under the chips |

**Today:**
- In the pick panel (always 2+ pieces) the chips come from `ch()` (`public/js/admin.js:1423`), placed at `:1443`.
- Picking a place sets `ps.channel = h.prefer` (`:1484`).
- The server refuses e-mail with `sendManyEmail` (`src/app.js:12404`; `src/i18n.js:178`).

**Build (pick panel only):**
- When the place has an e-mail, the e-mail chip is `label.chip-radio.is-off` with its input `disabled` and without today's «(مفيش إيميل)» inside it (that text stays only for a place with no e-mail, as today).
- The reason `<span class="muted">` with `pq.pick.emailOne` goes **after `</label>`**, outside the dimmed chip and beside it, not at the far side of the row.
- `ps.channel` stays `whatsapp` whatever the place prefers: at `:1484`, take the place's preference only if it is WhatsApp.
- Under the chips: `<p class="muted small">` with `pq.pick.waOnly`.
- «إرسال» then works as today.
- One piece alone (the single send, `:1265`) keeps e-mail as today.

| Key | English | Arabic |
|---|---|---|
| `pq.pick.emailOne` (new) | (one at a time only) | (واحدة واحدة بس) |
| `pq.pick.waOnly` (new) | Several pieces go by WhatsApp for now; by e-mail, send them one at a time. | القطع مع بعض بتتبعت على الواتساب دلوقتي؛ على الإيميل ابعتهم واحدة واحدة. |

The second matches the server's `sendManyEmail` word for word. Kept: `houses.via`, `houses.byEmail`, `houses.byWhatsApp`.

**Accessibility:**
- The greyed chip is skipped by arrow keys (its input is `disabled`).
- Its reason is visible text at full `.muted` contrast (about 5.2:1), not inside the `.55` opacity.
- The sentence under the chips is `.muted.small`.
- Chips are 44 px under 1000 px (`admin-orders.css:378`).
- No line-through.

**Test:**
- A place that prefers e-mail, 2 or more pieces: WhatsApp is chosen, e-mail is greyed with its reason, and «إرسال» sends by WhatsApp.
- One piece to the same place: e-mail as today.
- Arabic and English, 360 and 1366.

**Does not change (R2, R3a, R3b):**
- Cards 4, 16, 21 and 23 as approved.
- The panel's parts and order; files, day, sample tick, blanks block, note.
- The server's refusals `sendManyOrders` and `sendManyEmail` stay as a backstop.
- Sending pieces of several orders together, or several pieces by e-mail, is still not offered.

---

## Where the design and today's code pull against each other

1. **The two groups' look is keyed to the id** `#awaiting-pay` (`admin-orders.css:129`, `:197-203`, `:302`). The class `q-pay-group` above gives the second group the same look without a duplicate id.
2. **Expired orders: no difference.** An order's payment becomes `expired` only together with `cancelled` (`src/app.js:5849`), and both screens skip cancelled orders (`:9718`, `:9809`). Nothing to change.
3. **«(مفيش إيميل)»** (`houses.noEmail`) in today's single and pick panels still sits inside the dimmed chip (about 2.2:1). It is not touched here. R3b's new reason sits outside.

## Not in this file (picture first)

- Management's own view of R1 (the frames are Operations'; it differs only by the amounts and «راجع الدفع»).
- Card 4's rule for pieces of several orders (still owed as its own picture). If approved later, R3a's greyed state goes.
- Closing the R2 panel without sending (every tick stays: not drawn).
- The R3a button turning on after unticking (not drawn; it follows from today's redraw).
- R3b with a place that has no WhatsApp number, or no e-mail (today's chips; not drawn).
- An edge cue for the sliding tile row on a phone.
- The `.stat.zero` tile text at opacity .55 (about 4:1), shown only when a filter is on at 0.
