# Design-system check: pieces of several orders in one send (5 Dec 2026)

Read: `ux-spec.md`, `rulings.md`, `pickPanelHtml` and `pickBlanks` (`public/js/admin.js:1389-1468`), `admin-orders.css`, `admin-shell.css`, `admin-warehouse-ws.css`. Result: every place has an existing part. One thing is missing from the design system (an order heading inside a list); use the stand-in in (2). No new colour, size or component; nothing needs a proposed addition.

## The seven places
1. Sub line. `.na-job-sub > span` (`admin-orders.css:17`): flex, wrap, gap 4px 12px, 14.5px, `--ink-2`. Today's code already joins the order numbers there (`admin.js:1412`). New: the count first («طلبين: POD-1010 · POD-1012»). Wrap each number in `<bdi>` (the `.na-sku` rule, `admin-shell.css:256`, isolates direction the same way); without it «POD-1010 · POD-1012» reorders inside the Arabic line.
2. Order heading inside the list of pieces. No group heading exists inside `.na-list` (`.na-group`, `admin-shell.css:24`, is a side-menu label: 12px/700, `--ink-3`, margin for the menu). Use this, which needs no new CSS: one `.na-list` per order, each under a heading line in the style of `.q-pick-fh` (14px/600, margin 0 0 4px, `admin-orders.css:520`), with a 10px gap between orders (as `.q-pick-files + .q-pick-files`, `:519`). Heading content: `.na-sku` (the order number) + «· قطعتين» in `.muted`; express as `.na-tag.amber` (`admin-shell.css:166`, 13px/700); other orders' day as `.muted` text («العميل لازم يستلم …»). Because the number is then in the heading, drop each row's own `.na-sku` for 2+ orders (else it shows three times: heading, row, file group). One order: exactly today's.
3. File groups. `.q-pick-files > p.q-pick-fh` (`admin-orders.css:519-520`) with `<span class="na-sku">POD-1012</span>` before today's `pieceSaid` text. Chips below are `.check-chip` (40 px, 44 under 1000 px, `:70, 378`). Nothing else changes.
4. Day lines. Earliest-day line: the same element as today's, `<small class="muted send-custday">` (display block, `admin-orders.css:380`). Warning: `p.notice.warn.small` (`admin-orders.css:381`: border #e7a59a, bg #fff3f0, text #8a2312, about 8:1). Put it where `houses.afterCustomer` sits today (after the note, before the button, `admin.js:1450`); the order number inside the sentence in `<bdi>`. It is a notice, not a block; keep the button active. Not `.na-note.warn`: that is another tone set; use the one this panel uses today.
5. The WhatsApp message. Not a dashboard part. Card 21's `c4b-2-message` is a picture of the printer's or workshop's phone (a message bubble), drawn outside the design system; draw it the same way. The `*bold*` marks show as bold; the order blocks are separated by a blank line. No dashboard class applies.
6. Blanks table and slip. `.whm .whs-block` (1.5px `--ink` border, radius 14, padding 12/14), heading `.whs-h` (14.5/800), table `table.wt.whs-t`, the order column `td.whs-o` (nowrap), all in `admin-warehouse-ws.css:68-81`. Per-line order column exists; nothing new. The «nothing / issued» lines are `p.muted.small` (`admin.js:1394`): put the number first as `.na-sku`.
7. Result card. `.na-card.film-done` (`admin-tools.css:78`, grid gap 10): bold line, `<small class="muted">`, `<span class="small">`. The new «من طلبين: …» line is one more `<small class="muted">` directly under the bold line, same as `film.sentWa`. Numbers in `<bdi>`.

## Asked by the spec but not in the design system
- Order heading inside a list: missing; stand-in in (2). If the designer prefers one list with a heading row, that is a new part (`.na-row`-like divider): not recommended.
- Cap state (`pq.pick.tooMany`): not drawn now (ruling 2). If ever built, the bar's button would use `.btn[aria-disabled="true"]` from the three-small-pictures check, not a new look.
- A truncated order list («+٧ كمان»): no pattern exists; avoid it (see crowding).

## Contrast and 44 px
- Nothing new is a control: headings, lines, tags and the result line are text. Existing controls keep 44 px (chips, «إرسال», result buttons).
- Text: `.muted` (`--ink-3`) about 5.2:1; `.na-sku` neutral tone; `.na-tag.amber` existing; the warning about 8:1. No text under 12 px (`.na-sku` is 12.5).

## Crowding at 360 with long order lists
- Biggest risk: the sub line lives in `.na-panel-head`, which is fixed (`flex: 0 0 auto`, `admin-orders.css:11`), not scrolled. Ten order numbers can take about 4 lines (about 80 px) on top of a 1 to 2 line title (20px/1.3): around 200 px of a 700 px phone screen frozen. Suggest to the UX side: from 4 orders up, the sub line says only the count («٥ طلبات»); the numbers are already in the order headings below. Draw 2 orders (full list) and 5+ orders (count only).
- Scroll length: three places repeat per piece (list row about 76 px, file group heading plus wrapping chips). 10 pieces can run past 3 screens. Keep one heading per order (not per piece) in the list, as above.
- Result card: the order list line wraps on 2 to 3 lines; fine.
- English: «POD-1010 · POD-1012» is LTR and fits; the longer English day sentences wrap to 2 lines at 360.

## Easy mistakes
- A tinted order heading or a new pill colour per order: order numbers are neutral (`.na-sku`).
- Using `.na-group` (menu label) for the heading.
- Showing the number in the row, heading and file group together.
- Forgetting `<bdi>` around order numbers inside Arabic sentences.
