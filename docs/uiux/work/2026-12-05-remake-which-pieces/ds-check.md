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

---

## R2: names lists and photo sets (design-system check, 5 Dec, before drawing)

Read: ux-spec §11, rulings 14-17, `pieces-shared.css/js` (after the consistency fixes), and today's CSS/JS in the working tree. Context7 not used (not needed). Light only, weights 400/700, ink-3 on white 5.35:1.

### 1. Part by part
| New part | Existing piece to use (file) | What must be new | 44 px / focus / contrast / RTL |
|---|---|---|---|
| **Tick-box row (a name)** | The row grid `.ap-row` (`pieces-shared.css`); tick look from `.q-tick > input` (22 px, `accent-color:var(--accent)`, `admin-orders.css:510`) and `.na-form label:has(> input[type=checkbox])` (a 44 px row, 22 px box, `admin-shell.css:177-178`). Customer's "picked" look: `.help-pick-item:has(input:checked)` (accent border + 2 px `--accent-soft` ring, `help.css:105`). **Not** `.check-chip` (`styles.css:862-870`): a pill about 32 px tall, wraps like a tag, not a list row. | One class on `.ap-row`: `.ap-tick` = the whole row is a `<label>`; box at the row's start; text; a ticked row gets `--accent-soft` fill (`ink` on it 15.7:1, `ink-2` 7.2, `ink-3` 4.8) and its name is bold 700 and unclamped | Row `min-height:44px` and the whole row is the target (box itself 22 px is fine inside it). Focus: `input:focus-visible` ring on the row (`outline:2px solid var(--accent)`, as `help.css:106`). Mirrors with logical properties; name `<bdi dir="auto">`; «#١٢» muted `--ink-3` 13 px, Arabic digits, `unicode-bidi:isolate`; size/colour muted `--ink-3` 13 px. |
| **Photo row** | Same `.ap-tick` row. Thumbnail: `.help-pick-item img` (52 px, radius 8, `object-fit:contain`, `#f1f3f6`, `help.css:108`). Copies stepper: the shared `.qty-step` (`<output>`, 44 × 44). | `.ap-thumb` (52 px) in `pieces-shared.css`: the dashboard does not load `help.css`, so G copies that one rule into the shared file; F links it and drops the dependency | Stepper only for rows with copies > 1, on its own line under the text, appearing when ticked; «من ٣» as today under it. **Do not** reuse the editor's `.ph-step` (38 px, an `<input>`, `photos.css:76`) or `.ph-num` badge (`photos.css`, absolute on a card). |
| **Search with a visible label** | The askForm text field pattern: `label.field > span + input` (`styles.css` `.ask-form .field`, global `input[type=text]` look `styles.css:115`, focus ring `:123`). Not `.na-search` (`admin-shell.css:40`: icon + placeholder, the dashboard header's). | `.ap-search` = that label + input, `min-height:44px`, **16 px** font (no iOS zoom, as `help.css:134`), `inputmode="search"` for names and `"numeric"` for photos; no `type="search"` (its clear icon mirrors badly in RTL). Photo search must accept Arabic digits («٧» = 7) | Label above the box (not placeholder), `--ink` 14 px 700. Ticks survive filtering (state in the shared JS, not the DOM). No match: `.ap-hint` line, `--ink-2`. |
| **«اعرض ٥٠ كمان»** | `.btn.btn-block` (`styles.css:93-108`), neutral, last item inside the rows box | class `.ap-more` for the margin only | 44 px; `{n}` = the smaller of 50 and what is left («اعرض ١٠ كمان»). Focus stays on the button; the first new row gets `aria-live` announcement via the chosen line. |
| **"You chose … / شيل الكل"** | `.na-note` neutral (the total's own look, `admin-shell.css:167`, `role="status"`) + `.link-btn` for «شيل الكل» (`admin-books.css:238` shows the 44 px rule for it) | `.ap-chosen` (the note) and `.ap-clear` (the link-button at 44 px) | Names inside `<bdi>`, cut to 3 then «و٤ كمان». |
| **«كلهم فيهم المشكلة»** | `.btn` neutral, beside the search (below it at 360) | none | 44 px; disabled while the search has text. After it, the chosen line reads «اخترت الـ٦٠ كلهم». |
| **Failed thumbnail** | `.help-pic-none` (`help.css:108`): the same 52 px box, no picture, today's fallback (`i18n-help.js:325`) | copy into `.ap-thumb.is-none` (same reason as the thumbnail) | The number is already in the row's text («الصورة ٢١»): the box stays empty, no second label. Still tickable. `<img alt="">`, swap on `error`. |
| **Two-line long name** | `-webkit-line-clamp:2` is already used (`admin-shell.css:136`, `styles.css:1302`) | `.ap-tick .ap-name{display:-webkit-box;-webkit-line-clamp:2}` | See conflict 3: a ticked row shows the full name. |

### 2. Sixty names in the `pieces-fit` dialog at 360
Stays in view: the dialog's title, the sticky foot (the two buttons, `pieces-shared.css:47-52`), and, because they sit outside the rows box, the legend, hint, search, «كلهم فيهم المشكلة» and the chosen line. Scrolls: the rows box alone (`.ap-rows`, 40vh, `overscroll-behavior:contain`), and the dialog as a whole for what is under it (who pays, the charge). Same two-level scroll as the counters (approved); the box holds 50 rows then «اعرض ٥٠ كمان» as its last item. At 360 the box shows about five 44-56 px rows: that is the reason the search and the chosen line must be outside it.

### 3. Conflicts (all ours to rule)
1. **Ruling 14 (customer's rows do not scroll on their own) vs 60 names.** Ruling for tick lists only: on the customer's sheet the rows box scrolls by itself (max-height 50vh) with the search, «كلهم» and the chosen line above it, outside the box, so they never scroll away. Counter fields (up to ten lines) keep ruling 14. Without this a 50-row list is about 2,600 px of sheet and the chosen line is lost.
2. **Spec 11.2 «64 px thumbnail».** The system has 52 (`help.css:108`); at 360 a row with tick (22), thumb, stepper (128) and gaps leaves under 90 px for text at 64. Use **52**; the stepper on a second line.
3. **Spec 11.2 «the full name … shows when tapped».** A tap on the row ticks it; there is no tap-to-reveal on a phone. Ruling: clamp to two lines until the row is ticked; a ticked row shows the full name; `title` on a computer only.
4. **Spec 11.3 total line + the chosen line.** Management's dialog would say the same thing twice («هتتعمل تاني: اسمين من ٦٠» and «اخترت اسمين…»). Ruling: in Management's step one note: the total, with the names after it, muted; «شيل الكل» on it. The customer's form has the chosen line only (no total, ruling 14).
5. **Ruling 14, «no total line on the customer's form»** is not broken by the chosen line: it is the one place she can see ticks the search hides; say so in the frame note.
6. **Weights:** a ticked row's name 700, others 400; no 600. **Amounts:** none in this section; the charge line stays Management's.
7. Nothing conflicts with R0, R1, R3, R4 or the design-system file. The existing `help.css` is not loaded in the dashboard: that is why G, not F, owns every new rule.

### 4. Fixes the UX designer makes before drawing
1. §11.2: «64 px» → «52 px»; the photo stepper on a second line, shown when ticked.
2. §11.2: replace «shows when tapped» with «two lines until ticked, full when ticked».
3. §11.3: one note for Management (total + names + «شيل الكل»), as conflict 4.
4. §11.2/§11.4: say the search and chosen line sit outside the rows box, and that on the customer's sheet a tick list scrolls by itself (conflict 1).
5. §11.2: the photo search accepts Arabic and Latin digits; names search matches any cell.
6. §11.5: `help.showMore` uses the smaller of 50 and the rest; add `help.searchLabel` is not needed (the two search keys are the labels).
7. §11.9: r22 must show a row with copies > 1 ticked (second line) and one not ticked; r29 shows the clamp (unticked) against the full name (ticked).

### 5. Who draws what, and what G adds first
- **Designer G** (owner of `pieces-shared.css/js`; Management's side r24-r29) adds to the shared files **before F starts**: `.ap-tick` row; `.ap-thumb` (+ `.is-none`); `.ap-search`; `.ap-more`; `.ap-chosen` with `.ap-clear`; `.ap-all` (the «كلهم» button); the name clamp; the tick-list scroll rule for the customer sheet (50vh) and `.help-sheet .ask-pieces` override list; and in `pieces-shared.js` a `PiecesMock.buildTicks({ rows, kind:'names'|'photos', ticks, lang, onChange })` returning the same `{ el, counts, total, reveal, set }` as `build` plus `ticked()`; it holds ticks outside the DOM, filters by search, paginates 50, builds the chosen line and the failed-thumbnail swap. G writes `PIECES-READY-R2` when done.
- **Designer F** (customer's side, r20-r23) links those parts, adds no CSS of its own except sheet spacing in `f-pieces.css`, and draws after `PIECES-READY-R2`.
- G also draws r24-r29 on the same parts, so F and G cannot diverge.
- Order: (1) UX fixes above; (2) G adds the shared parts; (3) F and G draw in parallel; (4) I check the frames for consistency (as `ds-consistency.md`).
