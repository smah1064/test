# Design-system check before drawing: «اعملها تاني» by piece (#337)

Design-system specialist, 5 Dec 2026. Read against the live copy at `f4ae39f` (`scratchpad/live`, lines are its lines).
Context7 failed to connect (proxy 403): nothing here depends on it; everything is read from the code. Not looked at in a
browser: the dialog's scrolling below is from the CSS, and the 44 px figures are from the rules, not measured.
Light only, weights 400 and 700 only (design-system D1, D2).

## 1. Reuse map (screen by screen)

| Element | Use | Where |
|---|---|---|
| Management dialog shell | `askForm()` → `dialog.ask-form`, `.ask-form-btns`, `.ask-form-msg` (hidden `<p role=alert>`) | `admin.js:3168-3205`; look `admin-orders.css:209-213` (460 px, radius 16); base `styles.css:2328-2337` |
| Title, hint line | `h3` (18) + `p.muted` from `title` / `note` | `admin.js:3173` |
| Who pays | `paysField(house)` radio, `.ask-radios` / `.ask-radio` (44 px rows, wraps) | `admin.js:3161-3167`; `admin-shell.css:298-302` |
| Piece rows | **No existing part fits** (see 2a). Group header = colour: swatch `.qty-dot` + bold name, as `qtyGroups` / `.qty-grp` | `admin.js:813`, `841`; `quantities.css:3,59-66` (loaded by `admin.js:782-785`, not in `admin.html`) |
| Line words in rows | `qtyLineWords`, `sizeName(l)`, `POD.num` | `admin.js:841`, `2564`, `2698` |
| Charge line | `.na-note` neutral, one line (amounts only with `orders.amounts`) | `admin-shell.css:167` |
| Blank-short line | `.na-note.warn` (`--tone-warn-note/-ink/-line`) | `admin-shell.css:168` |
| «اتعملت تاني قبل كده» | `.muted.small` line under the total, no tone | `styles.css` `.muted`, `.small` |
| Error: none picked | `.ask-form-msg` through `check:` (red `--bad`, local, the dialog stays open) | `admin.js:3197-3199`; `styles.css:2335` |
| Error: server refusal | `p.prb-failed[role=alert]` **in the report panel**, after the dialog has closed (`ctx.failed`) | `admin-problems.js:250`; `admin-problems.css:131` |
| Queue row «يتعاد: …» | `.house-line` + `.pill.pay-check` + `.muted.small` + `<bdi>` for house and reason; the pieces go in that same muted span | `admin.js:1948`; `styles.css:2384`, `2428` |
| Check card | job card with `.house-line` + `.pill.pay-check` («رجع… محتاج فحص»), chips from `qtyGroups` (`.qty-sum .qty-grp .qty-chip`) | `admin.js:1950`, `841` |
| Pay / source / nth tags | `.pill` (neutral `.pill.queued` look) | `styles.css:288-289` |
| Order numbers, codes | `<bdi>`; codes `.na-sku` | `admin-shell.css:256` |
| Customer form | `dialog.help-sheet` (sticky head and foot, body scrolls), `fieldset`/`legend`, `.help-pick-item` rows, `.help-err` (`role=alert`), `.help-hint` | `help.css:77-137`; `i18n-help.js:318-354` |
| Customer report card | `.help-msg` / existing facts lines | `i18n-help.js:250` |

## 2. The two proposed parts

### 2a. A stepper in the dashboard dialog: `.qty-step` is close but NOT usable as it is
It is loaded (`styles.css` is on every page; `.qty-step` at `1069`, `1654-1657`, 44 px at `1697`). What differs:
1. **44 px only at ≤ 820 px** (`styles.css:1697`, inside the 820 block). On desktop `.btn` gives about 38 px. Fine for a
   mouse, but the 36 px override in the cart is scoped to `.cart-qty` (`2017`), so it does not leak here.
2. **The number is an `<input class="qty-n">` in the shop** (`cart.html:1026`). In `dialog.ask-form`,
   `.ask-form textarea, .ask-form input { width: 100% }` (`styles.css:2333`) would stretch it across the row. Use a
   non-input (`<output class="qty-n">`) with `aria-live`, or add `.ask-form .qty-step .qty-n { width: 40px }`.
3. **RTL:** the shop forces `dir="ltr"` on the group (`cart.html:1023`, `editor.js:7831`): « − n + » reads the same in
   Arabic, and numerals stay Arabic via `POD.num`. Keep `dir="ltr"` on the stepper only; the row label stays RTL.
4. It has no max/«من ٤» / zero state: `.btn:disabled` at `.3` opacity (`1656`) is the only disabled look. Keep it (at 0 the
   − is disabled; at max the + is).
5. `askForm` cannot hold it: its fields are text, select, radio, check only (`admin.js:3174-3181`). **Spec §9 correction:**
   the plan editor's rows (`plan-ed-row`, `plan-ed-table`) are all scoped to `dialog.plan-dlg` (`admin-orders.css:363-403`)
   and use text inputs, not steppers; they do not apply inside `ask-form`. So the part to build is: **a new askForm
   field type** (e.g. `type: 'pieces'`, rows of line + «من ٤» + `.qty-step`) with one new class `.ask-pieces`
   for the row grid, the colour group header and the total line. (The only existing way to add DOM to the dialog is
   `dressCloseDialog`, `admin-problems.js` ~690: after-the-fact; do not copy it.)
   Row: `display:grid; grid-template-columns: minmax(0,1fr) auto auto; gap 8px; min-height 44px`; line words
   `overflow-wrap:anywhere`; «من ٤» `--ink-3` 13 px (4.61:1 on `#eceef3`, 7.6:1 on white); stepper buttons 44 × 44 at every width
   in this dialog (add `.ask-pieces .qty-step .btn { min-width:44px; min-height:44px }`, not only ≤ 820).
   Group header = colour name bold 700 `--ink` with `.qty-dot`, like `.qty-grp > b`.
   Total line below the rows: bold, `--ink`, **`.na-note` neutral** («هتتعمل تاني: قطعة واحدة من ٢٣»).
   Customer form: the same `.qty-step` with no input stretch problem (`.help-sheet` has no input rule for it; use `<output>`
   there too so both screens match); 44 px already at ≤ 820.

### 2b. The remake band on the check card
Build it from **`.na-note` (neutral)**, not `.warn` and not `.bad`. The card already carries an amber `.pill.pay-check`
(«محتاج فحص»); an amber or red band would double the alarm and read as a fault. Recipe, all existing tokens:
- Box: `.na-note` as it is: `#eceef3` fill, `1px --line` border, radius 10, 14 px, text `--ink-2` (6.86:1).
- First line (the title «إعادة: افحص القطعة دي بس»): bold 700, `--ink` on `#eceef3` (15.0:1).
- Fact chips in the band (`على حساب …` / `بعد مشكلة من العميل` / `إعادة رقم ٢`): `.pill` with `--tone-info-bg #e7ecff` and
  `--tone-info-ink #1f3a8a` (8.79:1). Info tone exists as pill tokens only; it has **no `-note` / `-line` token**, so do not
  make the whole band blue unless Management approves adding them (proposed below, not needed).
- «من أصل ٢٣ قطعة»: `.muted.small`, `--ink-3` (4.61:1 on the band).
- Reason line: `<bdi dir="auto">`, `--ink-2`.
No new colour, no new token. Optional, **proposed (task 337)**: `.na-note.info` = `--tone-info-ink` on a new
`--tone-info-note #f4f6ff` (9.59:1) with `--tone-info-line #c3cffa`, if Management wants the band tinted; not recommended now.
States: one variant only; «إعادة رقم ٢» is a pill, the band does not change shape. Both directions: no physical left/right
(`gap`, `margin-inline`); dark: none (D1).

## 3. Rules the designers keep
1. **44 px touch** on phones: steppers, radios (`.ask-radio` is 44 already), both dialog buttons (`admin-orders.css:213`),
   the customer's `.help-sheet-foot .btn` (48). Rows at least 44 px tall.
2. **Nothing wider than 360:** dialog width is `min(460px, 100vw - 32px)` = 328 px of content less 40 padding = **288 px**. A row
   must fit line text + «من ٤» + a 3-part stepper (44 + 40 + 44 = 128 px) in 288: the line text gets about 100 px, so it **wraps**
   (allowed, `overflow-wrap:anywhere`); put «من ٤» under the line name, not beside it, on 360.
3. **Digits:** Arabic digits in Arabic, Latin in English, through `POD.num` / `POD.date`; never typed in the mock-up by hand.
   Money `money()`, with the unit «ج.م.» in Arabic.
4. **No broken order numbers or codes:** `<bdi>` for `{n}`, house names, reasons; `.na-sku` for codes (`white-space:nowrap`,
   `direction:ltr`). `{house}` isolated as `paysField` does (`⁨…⁩`).
5. **Ten lines on a 360 phone:** today's `ask-form` has **no max-height, no inner scroll, no sticky buttons**: it is the browser's
   default modal (scrolls as a whole, buttons go off with the content). Ten rows of 44 px + the other parts is about 700 px,
   taller than a 640 px phone screen, so **this is a gap**: draw the new field with a scrolling rows area
   (`.ask-pieces { max-height: 40vh; overflow-y: auto }`) so the title, «على حساب مين؟» and the buttons stay in view, or make the
   dialog a flex column with the buttons last. Mark it "new, part of `.ask-pieces`" (it is the one change to dialog behaviour). Rows grouped by colour (`.qty-grp` look).
6. **Amounts** (the charge line, `+٧٠ ج.م.`, any price): only with `orders.amounts` (Management, Finance). Operations and the
   customer never. Operations also lacks «علينا إحنا» (`admin.js:3164`).
7. Weights 400 / 700; radius 10 (rows, notes) and 16 (dialog); no new shadow; no raw colour that has a `--tone-*`.

## 4. Conflicts and rulings
1. **Spec §9 plan-editor rows:** not reusable (scoped to `dialog.plan-dlg`). Ruling: one new field type `.ask-pieces` (above), borrowing
   the plan editor's look (bold `--ink-2` 13 px header row, `1px --line` top border per row), not its code.
2. **`prb-failed` is not in the dialog.** It is in the report panel (`admin-problems.js:250`). The dialog closes on «اعمل…»
   (`admin.js:3187-3199`) and the server answer comes after. Ruling: draw **none picked** as `.ask-form-msg` in the open dialog
   (r9, left), **server refusal** as `prb-failed` in the report panel, dialog gone (r9, right). Do not draw a server error
   inside the dialog.
3. **r1/r15 "BEFORE" and r6 "one mug: today's dialog":** keep exactly `askForm` with `paysField` and no piece field.
4. **Check-card chips:** `qtyGroups` chips are `.qty-sum` ones (`quantities.css:58-67`). Showing only the remade lines needs
   the same markup with fewer groups: no new chip. «من أصل ٢٣ قطعة» is `.muted.small`, not a chip.
5. **«الباكو الجديد» / packs:** no stepper for one pack or one piece (spec J1), as drawn; a pack stepper counts packs, same part.
6. **Spec §4 row «the dialog body scrolls, its buttons stay»:** true only after the change in section 3 rule 5; say it in the frame notes.
7. **The «من ٤» word `help.ofN` in the customer form and `remake.col.*` headers:** two screens, same look: the line name, then «من ٤»
   in `--ink-3`, stepper at the row end. Do not draw a different stepper per screen.
8. **Customer form scrolling:** the sheet already scrolls its body with sticky head and foot (`help.css:77-94`): no change.

## 5. For `design-system.md` (proposed, task 337; I will add it when the design is approved)
- Component: askForm field `pieces` (`.ask-pieces`) with `.qty-step`, rows, group header, total note, own scroll area.
- Rule: a stepper's number is an `<output>` inside dialogs (inputs stretch there); `dir="ltr"` on the stepper only.
- Known gap: `dialog.ask-form` has no max-height or sticky buttons.
- Known gap: info tone has no `-note` / `-line` token (only pill tokens).
