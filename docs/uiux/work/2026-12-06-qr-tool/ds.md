# Design-system pass: the QR code tool (#343), before the UI designer draws

Task 2026-12-06-qr-tool. Light only, Arabic 400 / 700 only, phone 360 first, one computer twin (S10). Nothing here is a final screen.
Read and checked in code: `editor.html:105-137` (tool rail), `:209-219` (More list), `:474-508` (rights and check-ask dialogs), `styles.css`
(lines below), `editor.js` (`elItems` 3612, `renderElBar` 3640, `confirmRights` 2691, `askChecks` 9542, `checkIssues` 6985, canvas guides 1160-1200),
`view-room.css`, `admin.js:2308` (`importInfo`), `proof-ui.js`, `proof-page.js:71`. Opened pictures: the four `today-*.png` and my own
`img/ds-text-sheet.png` (text tool's bottom sheet, 360 x 780) and `img/ds-desk-text.png` (computer, 1366). Measured at 360 x 780 (Arabic):
canvas area 232 px tall; text sheet = head 62 + scroll 281 (36dvh) + buy bar 87; fields 48 tall, 16 px text; ✕ button 44 x 44.
Tokens are now in the code (`styles.css:1-47`): `--ink` `#171a21`, `--ink-2` `#4a5160`, `--ink-3` `#646b7a` (changed from the reference file), `--line`, `--bg`,
`--accent` `#ca3d1a`, `--accent-soft`, `--ok`, `--warn`, `--bad`, `--tone-*` pairs, `--radius-sm` 8, `--radius` 12, `--radius-lg` 14, `--radius-xl` 16, `--shadow`.

## 1. Screen by screen (reuse first; "new" = see section 2)

| # | Existing parts (class / function / file) | Tokens and sizes | New |
|---|---|---|---|
| S1 More row | `.more-row` + `.more-ic` + `.more-txt b/small` + `.more-chev` (`styles.css:1841-1851`; markup `editor.html:211-218`; shown by `tool-more` click handler `editor.js:3046`). Hint on empty design: `.stage-hint` (`:198`). Desk: a rail `.tool` + docked `.flyout` (same as Shapes) | icon square 40 r10 `--bg`; name 15 / 700; line 13 `--ink-3`; row min 56; sheet scrolls (flyout max 62dvh, r18 top, `:512`) | the icon (rule 3.1) |
| S2 Type chooser | The same flyout with five `.more-row`s (`.fly-head h4` + `.fly-close`). Current type: see M1 | as S1; 5 rows ~ 300 px of 483 at 360 | M1 (a state only) |
| S3 WhatsApp form | Phone: the props sheet the text tool uses (`body.sheet-props`, `.sheet-head` + `#sheet-title` + ✕, `.panel-scroll` 36dvh `:483`; `setSheet('props')` `editor.js:3221`). Boxes: `label` + `input` (`styles.css:114-123`), `.field` 14 gap, `input[type=tel]` is already left-to-right (`:121`). Text-tool picture: `ds-text-sheet.png`. Button: `.btn.btn-primary` | label 13 / 700 `--ink-2`; box 48 tall, 16 px, r10, `--line`; focus 2 px `--accent` (`:123`); help `small muted` 13 `--ink-3` | N1 (tile + line) |
| S4 Location | As S3: one `input[type=url]` (precedent: `#imp-url dir="ltr"` in `.imp-row`, `editor.html:244`, `styles.css:1046`); error line = `.ask-form-msg` look (`--bad`, `role="alert"`) | same | N1 |
| S5 Contact | As S3, three boxes (name `dir="auto"`, mobile `type=tel`, email `type=email dir=ltr`). «املا من كلام الكارت» = `.btn.btn-sm` (min-height 44) in a `.field` | same | N1 |
| S6 Wi-Fi | As S3. Password box + toggle | same; toggle 44 x 44 min | N2 |
| S7 Link, biggest | As S3. Warning row = `.check-list li.warn` (`:538`); refusal = error line | `li` 13 / 1.4, r10, padding 8 x 10 | N1 (dense / too long states) |
| S8 Code selected | Strip: `elItems` gets a case, `renderElBar` draws `.el-done` 48 min + `.el-btn` (`:1885-1886`: 44 x 52 min, icon 22, label 11 / 700); colour dot uses `--dot` (set from `o.fill`, which a code has not: the builder passes the code colour). Floating bar `.float-bar` copy / delete (`styles.css:591`, light on phones `:1909`; `FB.dup`, `FB.del` `editor.js:3585`). Line under canvas: `.stage-hint` | strip height ~ 61 px; handles as today (see `today-bizcards-shape-added.png`) | N3 (outline) |
| S9 Colour and checks | Colour: `strip-dots` with `PALETTE` (`editor.js:3860`; dots 34, gap 12, `:1898`) and «+» `strip-more` 44 round, or the `colours` group in the sheet (`fillControls`). Result in words: one `.check-list li` (`ok` / `warn` / `error`, `:536-539`), in the strip under the dots. Review list: `#check-list` rows, chip `.check-chip` (`:525`) | see rule 3.5 for the colours | none |
| S10 Computer twin | `.props-dock` 300 wide, padding 16, border `--line` (`styles.css:1943`; picture `ds-desk-text.png`). Tool = a rail `.tool` (icon 22 + label) between Shapes and Names. Canvas keeps the code: `body.dock-open .stage` padding 316 | dock content width 268; fields 15 / 14 px as the panel's | N1 at 120 px |
| S11 Live preview | `#pv .pv-modal > .pv-box` (`styles.css:550`, `preview.js`). Per code, a card like the room's code card `.ar-qr` (`view-room.css:96-104`: `.card`, h4 17 / 700, code on white never under 192 px, p 13 `--ink-3`, `.btn` min 44, `.notice`). Notes line: `.vr-under` (`view-room.css:37-47`) | card 312 wide on a computer, full width on 360 | none |
| S12 Tick | `#rights` pattern: `.pv-modal > .card.rights-box[role=dialog][aria-modal][aria-labelledby]`, `h3`, `p.small` (1.7), `label.check`, `.row` with `.btn` + `.btn.btn-primary[disabled]`, `confirmRights()` (`editor.html:474-485`, `editor.js:2691`) | `.rights-box` max 460, padding 20 (`:1054`); tick line must reach 44 px (as `cart.html:59-60`, `.pack-items .check` `:2453`) | none |
| S13 Switch product, cart stop | Ask-and-keep: `#size-ask` / `#check-ask` pattern (`editor.html:486-508`: h3, `p.small.muted`, `.row` buttons, plain `.btn` first, `.btn-primary` last). Cart stop: the existing toast error (`stops` `editor.js:9829`) plus the ⛔ check row | as S12 | none |
| S14 Team card | `section.na-card` (`admin-shell.css:94`, r14, padding 16) beside `importInfo`'s card (`admin.js:2980`, `3016`); `h3` as `.na-panel .na-card h3` (15 / 700 `--ink-2`, `admin-orders.css:25`); a row per code: `.na-tag` (type) + `small` line + `.na-acts` with `.btn.btn-sm`; password as `.na-sku` chip (`admin-shell.css:256`) with the N2 toggle; tick date as `importInfo`'s `.muted` line; `dl.spec` (`admin-orders.css:49`) for facts. Pill: M2. «اطلب تعديل في الكود» = `.btn`, the review note box is `#rv-note-<id>` (`admin.js:4944`) | `.na-row` text 14.5, `b` 15.5, `small` 13.5 `--ink-2`; 44 px on phones (`admin-shell.css:191`) | N2 (display variant) |
| S15 Proof block | New block in `PodProofUI.html` in the style of `.proof-names` (h4 14 / 700 + `p.muted.small`) and the `.pf-box ul li` list (`proof.css:15-20`); tick = `.approve-box > label.approve-check` (`proof-page.js:71`, `proof.css:85-89`: 20 px box, 14 / 700, accent `--ok`) with the new sentence | `.approve-check` 22 px + text; add min-height 44 as the cart does | N2 (display variant) |

## 2. New parts (as few as honesty allows)

**N1. Live code tile with its plain-words line (the sheet, the dock).** Nothing in the editor shows a code inside a form; the nearest, `.ar-qr`
(`view-room.css:96`), is a 312 px card for the room tab. Built from: white `#fff` tile, 1 px `--line`, `--radius-sm` 8, padding = the code's own 4-module border;
the code ink is the chosen colour; the empty / waiting state copies `.ar-qr-empty` (dashed `--line`, white, `view-room.css:100`). The line: 13 px / 1.5 `--ink-2`,
`dir="auto"`, links inside `<bdi dir="ltr">`, long links wrap (`overflow-wrap: anywhere`), cut with «…» after 70 characters as `importInfo` does.
Layout: tile and line side by side, tile at the start of the line (right in Arabic), **pinned at the top of the sheet's scroll, above the first box**.
States: empty (dashed, line says nothing), made, dense (tile shown + `li.warn` row under it), refused (dashed tile, error line, never keep a stale code that looks real), loading
(`.spinner` small in the dashed tile). Sizes: 72 x 72 at 360 (sheet room is 281 px: tile 72 + box 48 + help 36 + button 48 fits one box; WhatsApp's two boxes scroll about 20 px);
120 x 120 in the 268 px dock at 1366. **The sheet's tile is a picture, not a scanner**: a 57-module code is about 1 px a square there. Scanning is done in the preview's card (S11, 192 px minimum, same rule as `.ar-qr`).
Right to left: the code is never mirrored (canvas rule, `styles.css:171`); the tile sits at the inline start; the line reads right to left with its link isolated.

**N2. Secret box with show / hide.** The site has no show / hide anywhere (checked: `admin.js:5727`, `account.html`, `order.html` are plain `type=password dir=ltr`).
Input variant (S6): the `.imp-row` pattern (flex, gap 6, input `flex:1; min-width:0`, `styles.css:1046`) + a `.btn.btn-sm` with the word «اظهر» / «اخفي» (a word, not an eye icon; `aria-pressed`;
min 44 x 44, set it explicitly: the phone 44 px rule excludes `.editor-page`, `styles.css:129`); `type=password` becomes `type=text`; `dir="ltr"`, `autocomplete="off"`, `spellcheck="false"`,
`autocapitalize="off"` so no password manager or auto-correct touches it. Display variant (S14, S15): `<bdi dir="ltr">••••••</bdi>` (dashboard: in a `.na-sku` chip; shop pages do not load `admin-shell.css`, so one small rule
for a monospace LTR chip is needed on the proof page) + the same `.btn.btn-sm`. Shown state keeps the button text «اخفي». No colour change; no animation. Same in both directions (the box is left to right).

**N3. Clear-zone guide on the canvas.** The editor already draws its guides in `editor.js:1160-1200` (bleed solid blue, safe zone green dotted 3/3 only while something is moved or flagged,
trim grey dashed 6/4 `rgba(70,74,82,.6)`, red dashed 4/3 for a problem). Add one line of the same kind: **the trim grey, dotted 2/3, 1 px, around the code plus 4 modules, shown only while the code is selected or moved**,
and on a dark product the same switch to `rgba(255,255,255,.8)` the trim line already uses (`darkSurface`). Not printed. A legend row in `#check-legend` only when a code exists (`.lg` swatch: 22 px, `border-top: 2px dotted` the same grey). Something inside it turns the code's problem outline red (the existing `st.issueObjs` dash). Canvas is left to right: nothing to mirror. Size follows the code (a 2.6 cm tile is about 57 px on an invitation, 91 px on a business card at 360).

**Modifiers (no new part).**
- M1 current type in the chooser: `.more-row` with `--accent-soft` background and a ✓ in place of the chevron (not colour alone), `aria-current="true"`.
- M2 the «كود QR» pill: `.pill` (12 / 700, `styles.css:288`) with `--tone-info-bg` / `--tone-info-ink` (no pink: `.import-pill` `#fff0f6` is a raw colour, do not copy it), one class `qr-pill` like `import-pill`; sits in the job header (`admin.js:2972`, `3010`).
- Left-to-right box inside a right-to-left form: **exists.** `input[type=tel]` (`styles.css:121`, with `bidi-override`: numbers only, never for text that may hold Arabic), `#imp-url dir="ltr"`, `me-cur` password `dir="ltr"`. Use `dir="ltr"` for number, link, email, password; use `dir="auto"` (rule at `:135`) for **network name, message and contact name**, which may be Arabic.

## 3. Rules for the UI designer

1. **Icons.** There is no icon file: icons are inline SVG in `editor.html` (rail, More rows) and `editor.js` (`FB` 3585, `EL_ICON` 3600, `ICON` 3951). All: `viewBox 0 0 24 24`, `fill="none"`,
   `stroke="currentColor"`, **stroke-width 2, round caps, round joins**, shown at 22 x 22 (rail, strip, More rows inside a 40 x 40 square; 17-18 px in bars), rect corner `rx` 1.5 to 3, small dots `r` 1.3-1.8 `fill=currentColor stroke=none`,
   no brand colours. No QR, pin, chat, card, chain or Wi-Fi icon exists; draw them in this style (sketches for the designer to refine, 24-grid):
   tool QR = three squares + modules (`<rect x=3 y=3 w=7 h=7 rx=1.5/>` x3 at the corners, `<path d="M14 14h3v3M21 14v.01M14 21h3M21 17v4"/>`); Location = pin (`M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z` + `circle r=2.5`);
   WhatsApp = a plain chat bubble (not the logo; `--whatsapp` green stays for the dashboard's button only); Contact = `rect rx=2` + `circle` + two lines; Link = two chain arcs; Wi-Fi = three arcs + a dot. «غيّر الكود» strip icon: take `FB.edit` (pencil).
2. **Phone sheet rule.** Forms use the text tool's sheet (`setSheet('props')`: 36dvh, 281 px of scroll at 360 x 780); lists (type chooser) use the flyout (max 62dvh). The editor's height is frozen while a field has focus (`editor.html:40-43`), so the keyboard
   **covers the lower part and does not resize anything**. So: tile + line first, **the first box directly under it**, help and button below; last box `enterkeyhint="done"` and Enter presses the main button (the button can sit under the keyboard); design never jumps. Real-phone check needed (open point 1).
3. **Targets.** 44 px minimum for every button, row, toggle and tick line; boxes 48; row gaps as `.more-row` (56 min). In the editor the 44 px rule is not automatic (it excludes `.editor-page`): set `min-height: 44px` on every `.btn-sm`.
4. **Focus.** Boxes: 2 px `--accent`, offset 1 (`styles.css:123`). Buttons and rows have no ring of their own (`.btn`, `.chip`, `.el-btn`): use 2 px `--accent`, offset 2, the dashboard's ring (`admin-shell.css:29`), on every new button, toggle and row. Never the pale `#ffc6b8`.
5. **Check rows.** Copy `#check-list` exactly: **stop** = `li.error`, `#fdecec` fill, `#8a1c1c` text, ⛔ first; **warning** = `li.warn`, `#fff8eb`, `#7a4a00`, ⚠ first; fine = `li.ok`, `#e7f6ee`, `--ok`, ✓. Each carries its word and symbol (never colour alone). The chip: `.check-chip.bad / .warn / .ok`. A stop is also drawn as the red dashed outline on the code. Raw colours: a known gap, do not introduce `--tone-*` here, so the rows match today's.
6. **Dialogs.** Editor: `.pv-modal > .card.rights-box` with `role="dialog" aria-modal="true" aria-labelledby="<h3 id>"`; focus moves to the safe button (`check-ask-fix`, `size-ask`) or the box; Escape and a tap outside answer "no". Dashboard: `<dialog class="ask-form">` with an `h3`. Sheets: `#sheet-title` is the label; ✕ is a 44 px round button.
7. **Digits and direction.** Phone, link, network name as typed (Latin, left to right, `<bdi>`); sizes in cm through `POD.num`; ground and code never mirrored. Text 12 px minimum; two weights only.

## 4. Open points for the chief of staff

1. **Keyboard on a real phone.** I cannot open the keyboard in a test browser. Recommend: the builder tries S3, S5 and S6 on one Android and one iPhone before the picture is called final; the pinned tile + first box layout is my safe guess.
2. **Cart.** Rule 27 says the cart shows nothing new, but `cart.html` loads `proof-ui.js` and shows each item's proof with its tick: the new "codes on your design" block (S15) will appear there too. Recommend: let it, it is the same block and the same tick sentence; say so in the spec.
3. **S14 button and the note box live in two places.** The note box is on the review card (`#rv-note-<id>`, `admin.js:4944`), the card of S14 is in the job panel. Recommend: the button writes the suggested note into `rvNote[item.id]` and opens the review card (builder's wiring); draw the button as a plain `.btn`.
4. **Network name and message boxes: `dir="auto"`, not `ltr`** (spec section 5 says all `ltr`): an Arabic network or message would show badly in a forced left-to-right box. Recommend `auto` for those three, `ltr` for number, link, email, password.
5. **Plain-words line on the canvas (S8)** reuses `.stage-hint` (dark pill, no taps). It cannot hold «افتحه هنا». Recommend: the button lives only in the sheet and the preview.

## 5. To add to `docs/uiux/reference/design-system.md` later (not done in this pass)

- §1.1: `--ink-3` is now `#646b7a`; §1.2: the `--tone-*`, `--scrim`, `--whatsapp` and `--radius-sm/-lg/-xl/-pill` tokens now exist in `styles.css:1-47`.
- §2.2: the editor's phone sheet (`sheet-props`, `.sheet-head`, `.panel-scroll` 36dvh), `.el-bar` / `.el-strip` and `.more-list` rows; the check rows `#check-list` (stop / warning / fine); the `.imp-row` link box; `#rights` / `#check-ask` dialog pattern; the canvas guide lines.
- After build: N1, N2, N3 and modifiers M1, M2 as "proposed (task 2026-12-06-qr-tool)" until built; the QR icon set.
- §5: the `.pill.import-pill` pink (`#fff0f6`, `#a61e4d`) and the check rows' raw reds and ambers as known gaps.
