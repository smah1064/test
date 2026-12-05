# Several orders in one send: how the pictures were made

All frames: real dashboard page (Production > pick panel) on my own local server (port 4494, copy of the golden data, Operations sign-in), Playwright, scale 2, Arabic and English, 360 and 1366 (s5 phone only, s2b 360 only). Scripts in `mock/`, pictures in `img/<id>-<lang>-<width>.png`. Nothing in `src/` or `public/` was touched. The signed-in first name is replaced by the role in every frame.

## Frames
- s1a-before: the real refusal from today's server when pieces of two orders are ticked (server answers 400, so the console shows one 400 line: expected).
- s1b-after: same ticks, the new bar and panel.
- s2-panel: real panel for POD-1029 + POD-1030 with the new restructure injected: sub line, one list per order under a heading (order number, "· N pieces" muted, express tag where it applies).
- s2b-panel-four-orders (360): four order lists; sub line gives the count only: AR «٤ طلبات», EN "4 orders" (existing `q.orders.few` form; no list).
- s3-files, s4a/s4b/s4c (day same / differ / warning), s6-blanks, s8-express-late: same panel under data cases made by patching order days and speed in my local data copy (`mock/scn.js`), server restarted per case.
- Extra: s6b-blanks-nothing, s8b-express-late-day.
- s5-message: WhatsApp message drawn as a phone bubble, composed from real one-order messages plus the spec's total line (4 pieces from 2 orders, not 5/2). Blue rings mark the new lines.
- s7-sent: result card after a real send; the "From 2 orders" line is injected (new `pq.pick.doneFrom.*`).
- s7b-at-houses: two real single sends to two different printers/workshops (POD-1029 is DTG, so it cannot go to the DTF printer; stand-ins used).

## What the build must add
- Per-order heading line inside the pick list (order number, muted piece count, amber express tag) using existing `.q-pick-fh`, `.na-list`, `.na-sku`, `.na-tag.amber`; no per-row `.na-sku` when 2+ orders.
- Warning as `p.notice.warn.small`.
- Result card: `.na-card.film-done` plus a `<small class="muted">` for the "From N orders" line; the `.film-done` grid is keyed to `#film-sent` in today's CSS, so a class selector is needed.
- New words: `pq.pick.orders.two/few/many`, `pq.pick.custEarliest`, `pq.pick.afterOrder`, `pq.pick.doneFrom.*`, message total line.

## Spec vs real page
- No greyed state (R3a) exists in today's code.
- The real sub line lists orders in queue order (POD-1030, POD-1029), not ascending.
- Date input shows the browser placeholder (mm/dd/yyyy) in the capture when empty.

## Fixes after the consistency check (rulings 6 to 8)
Re-shot, ar and en, every width the frame has: s2, s2b (360), s3, s4a, s4b, s4c, s6, s6b, s7, s8, s8b. Not changed: s1a, s1b, s5, s7b.
- Every two-order frame now shows the same sub line with the count prefix («طلبين: POD-1029، POD-1030» / "2 orders: POD-1029 · POD-1030"), and 1029 comes before 1030 in the headings, file groups, slip rows and result line. s2b lists POD-1010, 1019, 1029, 1030.
- Order numbers inside sentences are `<bdi class="na-sku">` (day line, warning, «من طلبين» line), and "(طلب POD-1030)" / "(order POD-1030)" is kept together so the closing bracket does not drop alone.
- s6 now uses the per-order heading lines like s2. s2b: the day or the express tag sits on its own line under the count for all four orders, so the headings read the same.
- s7 result buttons: today's CSS (`styles.css:141` `.row > * { flex: 1 }`) gives every button a zero basis, so the `flex-wrap` rule at `admin-orders.css:515` never wraps them; the real card squeezes three columns at 360, which is what the frame shows. Not redrawn. If Management wants full-width buttons, the build adds `flex: 1 1 auto` (or `flex-basis: 100%` at 360) to those buttons.
- s5 blue rings are my markers, not part of the message.
- Build notes: (1) sort the ticked pieces by order number before building the sub line, lists, file groups, slip rows, result line and message; (2) put `na-sku` on every order number inside a sentence (`pq.pick.custEarliest`, `pq.pick.afterOrder`, `pq.pick.doneFrom.*`); (3) give `.na-card.film-done` its grid by class in the pick panel (today only under `#film-sent`).
- Mock detail: the scripts now share `mock/s-inj.js`; the restructure must run after the date is set, because setting the date re-renders the panel.
