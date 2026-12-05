# Design-system check before drawing: the team's fee form and the checkout's delivery words (#306)

Design-system specialist, 5 Dec 2026. Reading only. Read: `brief.md`, `ux-spec.md`, `admin.html`, `admin-accounts.js`, `admin-shell.css`, `admin-accounts.css`, `cart.html`, `styles.css`, `notify.js`. Light only; weights 400 and 700; Arabic digits through the page's own `boxNum` / `POD.num`.

## Picture 1: the fee form (1366; p1e at 360)

Copy the delivery form exactly: `form.na-card.na-form.acc-dlv#acc-dlv` (`admin.html:430-435`). Nothing new is needed.

| Frame | Existing part · file:line · values |
|---|---|
| p1a before | delivery card as it is. It is the first card of `.acc-two` (`admin-accounts.css:161-163`: 2 columns, gap 16, `align-items: start`), next to the payment card (visible to Management only). |
| p1b new card | `.na-card` (`admin-shell.css:94`: white, 1 px `--line`, radius 14, padding 16; inside `.acc-two` padding 16, margin 0) + `.na-form` (`:174`: grid, gap 12). Title `h2.na-h2` (`:68`: 18 px, margin-bottom 4 in `.acc-two`); help `p.acc-sub` (`admin-accounts.css:164`: 14 px, `--ink-2`, line-height 1.7). Label over box: `.na-form label` (`:175`: 14 px / 700, gap 4); box `.na-form input` (`:175`: 44 px high, 15 px, padding 8 x 12, 1 px `--line`, radius 10, `dir="ltr"`, `inputmode="decimal"`, `data-num data-need data-min="0" data-max`). Button `.btn.btn-primary` in `.acc-form-end` (`admin-accounts.css:166-167`: flex, end-aligned, gap 10, button 44 px). Third child of `.acc-two`: it lands under the delivery card in the same column. |
| p1c Finance | button label «ابعت للموافقة» (`acc.send`, same button); waiting line = `.na-note.warn.acc-wait-line` (`admin-shell.css:167-168`: `#fff8e6`, text `#6b4a00`, border `#f1d28a`, radius 10, 14 px) with `.btn.btn-sm` «اسحب الطلب» (`admin-accounts.css:171-172`: 40 px, 44 at phone `:249`). View-only: box `disabled`, button `hidden` (as `renderSettings`, `admin-accounts.js:861-870`): the disabled look is the browser's/shell's own, nothing drawn extra. |
| p1d errors | empty / negative: the browser-style message from `setCustomValidity` / `reportValidity` (`saveDelivery`, `:873`), not a drawn red line; draw it as the delivery form's own error, same place and size. Zero dialog: `H.ask` (`:880`) with `acc.dlv.zeroTitle`-style title, note, two buttons; same dialog the delivery form opens. |
| saved toast (p1b/p1c) | `.na-toast` (`admin-shell.css:185`: fixed, bottom 24, centred, `max-width: calc(100vw - 32px)`; on phones `bottom: calc(76px + safe area)`, `:142`), button inside 44 px. |
| p1e phone | `.acc-two` becomes one column, gap 14 (`admin-accounts.css:246`); `.acc-form-end .btn { flex: 1 1 0 }` (button full width, `:247`). |

**What the spec asks for that does not exist today:** nothing as a component. Two things differ from "same as delivery": (1) the delivery form puts its unit only in the label text; `gfee.label` already says «(ج.م)» / "(EGP)", so no unit next to the box; (2) the route, setting and `res.locals.summary` are new code, not design.

## Picture 2: the checkout (360)

| Frame | Existing part · file:line · values |
|---|---|
| p2a before | `.delivery-pick .dlv-opt` (`cart.html:65-68`: min-height 56, padding 12 x 14, radius 12, 14.5 px, radio 22 px, margin-bottom 8; chosen = `--accent` border + `--accent-soft`, `styles.css:1114-1116`); title `<strong>` + time; date line `span.dlv-by.small` (`styles.css:1118`: block, `--ink-2`; `.small` 13 px), text `delivery.by` filled at `cart.html:1489-1491`; fee `.dlv-fee` (16 px, 800 in the cart, right/end). |
| p2b, p2c after | the same `.dlv-opt` and `.dlv-by.small`: only the line's text changes (`delivery.byApproval`); chosen / unchosen states as today. Title, time («عادي · خلال ٥ أيام عمل») and fee unchanged. |
| p2c hint | one line under the two choices: `.muted.small` (13 px, `--ink-2`, `styles.css:102-103`; never `--ink-3`). No box, no icon. |
| p2d email | the order mail's bold delivery paragraph: `<p style="margin:12px 0 0;font-weight:700">🚚 {text}</p>` (`notify.js:288`) inside the mail's 560 px card (`:277`; body 15 px / 1.6). Only the text changes (`mail.deliveryAfterApproval`); Arabic dir rtl, English ltr. |

**What does not exist:** no new part; the spec's "counted from the day you approve" is the same line style as `delivery.afterPayment` (`order.html:443-444`).

## Easy to get wrong

1. **Spacing under the delivery form:** the new card is a grid child, so the space is the grid gap (16 px desk, 14 px phone), not a margin; do not add a section heading or a divider. It also sits in the delivery card's column; with the payment card beside it (Management only) the rows do not stretch (`align-items: start`).
2. **Unit and digits:** no unit beside the box; the unit is in the label (Arabic «(ج.م)»). The box is `dir="ltr"`, so its text aligns left even in the Arabic page (the real look; copy it). Show the value with the page's digits: ٥٠ in Arabic, 50 in English; the messages use Arabic digits too («اكتب ٠ أو أكتر»).
3. **Field text size:** the dashboard field is **15 px** (`admin-shell.css:175`), 44 px high; the 16 px rule (`styles.css:99`) applies to the shop pages and excludes the dashboard. Draw 15, not 16 (the checkout's inputs are not in these frames). A build note, not a drawing: on an iPhone 15 px zooms on focus.
4. **44 px:** the box and the primary button are 44; «اسحب الطلب» is 40 on desk and 44 at 360; the toast's button is 44; the radios and delivery options are 22 and 56 px. At 360 the primary button is full width.
5. **The date line stays a small grey line** (`.dlv-by`, 13 px `--ink-2`) under the choice, not a badge or a coloured box; the hint is one plain `.muted.small` line.

## Do not
No new component, no unit chip, no "per product" table column, no `.na-*` classes in the shop checkout, no red outline drawn on the box (the error is the browser's message), no number of days for gloss anywhere, nothing that reads as cash on delivery.
