# Notes H (#337): queue row and check card (r13, r15-r18)

Designer H, 5 Dec 2026. Real page from the live copy at f4ae39f (own server, port 4498, own data copy `scratchpad/remake/h-data`
from G's seed). Frames are the real dashboard with the new parts injected by scripts in `mock/` (h-r13.js, h-r15.js, h-r16.js,
h-r18.js, h-r18b.js; words in h-inj.js; styles in h-check.css; helpers h-lib.js, h-api.js). BEFORE frames are untouched.
Signed in as Management; the sign-in's first name is replaced by «الإدارة» / "Management". scrollWidth = screen width in every frame.

## Frames (img/)
| File | What | How |
|---|---|---|
| r13-before-ar-360 | today's row after a whole-item remake: «يتعاد: رجع فيه مشكلة» + all 10 chips | real: remake pressed (PATCH as the dashboard does) |
| r13-ar-360, r13-en-1366 | row «يتعاد: أسود M ×١ من ٢٣» | the `.jl-redo` text replaced; chips cut to the remade line |
| r15-before-ar-360, -ar-1366 | today's check card: 23 pieces, 10 chips, nothing about a remake | real (sent to Cairo Print House, house-back by the API) |
| r16-check-{ar,en}-{360,1366} | check card with the remake band, one chip, «من أصل ٢٣ قطعة» | band injected |
| r17-second-en-1366, -ar-360 | second remake: «علينا إحنا», «بعد الفحص», «إعادة رقم ٢» | band injected |
| r18-before-ar-360 | today's «فيه مشكلة: يتعاد» dialog, no piece choice | real |
| r18-step-ar-360, -en-1366 | the same dialog with G's shared stepper (black M ×٢ ticked), total «هتتعمل تاني: قطعتين من ٢٣» | `PiecesMock.build`, inserted before «على حساب مين؟» |
| r18-card-ar-360, -en-1366 | afterwards, the item's queue row: «يتعاد: أسود M ×٢ من ٢٣» and «سليم ٢١ من ٢٣، والباقي بيتعاد» | row injected |

## The band (r16/r17), per ds-check 2b
`.na-note` neutral box (class `remake-band`), no amber or red. Order: bold title (remake.check.one), the pieces, «السبب: …»
(`<bdi dir="auto">`), then info-tone pills (`--tone-info-bg/-ink`): who pays («على حساب» + house in `<bdi>` / «علينا إحنا»),
the source, and «إعادة رقم ٢» from the second. «من أصل ٢٣ قطعة» is `.muted.small` under the chip. No amount anywhere.
Nothing new in colour or token; h-check.css only sets display/gap and applies the info tokens to the pills.

## Decisions the spec did not settle
1. **Chips on the queue row (r13, r18-card):** cut to the remade line only (×١ / ×٢), like the check card; the order line keeps «٢٣ قطعة».
   If Management prefers all 10 chips with the remade one marked, say so.
2. **Today's check card has no pill «رجع من المطبعة/الورشة: محتاج فحص»** in the live code at f4ae39f (the card shows just the buttons);
   I did not add it; the band alone says it is a remake.
3. **Live queue row is `.jl-where` / `.jl-redo` (amber bold), not `.house-line` + `.pill`** as ds-check assumed. The pieces replace
   today's «رجع فيه مشكلة» inside the same amber span; house, process and reason stay as today.
4. **r18 buttons:** the OK button stays «فيه مشكلة: يتعاد» (the spec gives no new key). The reason box stays above the pieces.
5. **r18 on a phone:** with the stepper, the dialog is taller than a 780 px screen (shared `.ap-rows` 40vh is not enough, because
   of the reason box and the radios). I used ds-check 3.5's other way: dialog max-height, scrolls, buttons sticky, rows area 30vh
   (`.h-fit` in h-check.css). This is not in the live code: the main chat must build it (same known gap).
6. **r18 data:** the check card is the same 23-shirt item (data was not rewound to a first making); the story reads as a check that
   finds 2 bad shirts (black M ×٢). «سليم ٢١ من ٢٣» is the queue row afterwards (spec table, queue row, «others still being made»).
7. **Reasons are data and stay as typed:** r16 uses the Arabic reason from the customer's note in the English frames too (as the real
   page would show it); r17 uses «الطباعة باهتة على الصدر» / "Print is faint on the chest".
8. **Second remake (r17)** is drawn only; the data was not truly remade twice (injected text).

## Could not do / to know
- PIECES-READY did not appear before I needed it; I used G's `pieces-shared.js/.css` as they were (not edited).
- Sticky page header slightly cuts the filter chips at the top of the 360 row frames (real page, scroll position).
- Context7 not used (proxy failed); nothing here depends on a library.
- Local data changed only through the real API (remake, send, house-back). No data file was patched. Server stopped by PID.

## Fixes after the consistency check (5 Dec)
1. r18-step (ar 360, en 1366): only the true hint remains («دول بس اللي هيرجعوا للإنتاج وللمطبعة/الورشة.»); no «متعبّية من اختيار العميل».
2. r18-step uses G's `PiecesMock.fit(dlg)` (class `pieces-fit`); the three `h-fit` lines are gone (h-check.css is now only a comment).
   Rows are 40vh as in r3; «فيه مشكلة: يتعاد» is on one line at 360.
3. The band is now the existing `.na-note` + `.pill` with the info-tone tokens; `.remake-band` and `.rb-*` no longer exist. The grid gap, bold
   title and pill tokens are inline styles in h-r16.js; the look is the same. Re-shot: r16 (4), r17 (2), r18-step (2), r18-card (2).
   The «سليم ٢١ من ٢٣…» line is a plain `.jl.small.muted`.
4. Queue row unchanged (`.jl-where` / `.jl-redo`). r13, r15 and r18-before are unchanged (not re-shot).
Sign-in: passwords only from `MOCK_MGMT_PW` / `MOCK_OPS_PW` (h-lib.js); none in any file of mock/. Every re-shot frame: scrollWidth = its width, no console errors. Server stopped by PID.

## Fixes after the QA verdict (ux-spec 10, rulings 15 and 16)
Re-shot (same names; each opened; scrollWidth = width; no console errors): r16-check-{ar,en}-{360,1366}, r17-second-en-1366,
r17-second-ar-360, r18-step-ar-360, r18-step-en-1366, r18-card-ar-360, r18-card-en-1366. New: r18b-ar-360 (the row afterwards) and
r18b-step-ar-360 (the step, bonus). Scripts: mock/h-band.js (shared band), h-r16.js, h-r18.js, h-r18b.js.
1. **r16:** «٢٣ قطعة» removed from the order line (only «من أصل ٢٣ قطعة» remains); the intro is `q.help.back`: «افحص كل قطعة: السليمة تروح
   للتغليف، واللي فيها مشكلة تتعاد.» / "Check each piece: the good ones go to packing, and one with a problem is made again."
   The band says remake no. 1 (no nth pill), house pays, «بعد مشكلة من العميل». **Dating:** the card prints no date; I set the
   dashboard's clock to Mon 7 Dec 2:00 pm (Cairo) for r16, r18 and r18b, and Tue 8 Dec 1:00 pm for r17, so nothing contradicts the
   timeline. A date on the card itself would need a new key; none is in the spec.
2. **r17:** black M ×1, «على حساب Cairo Print House» (a house's mistake is the house's), reason «الطباعة باهتة على الصدر» / "print is faint on
   the chest", «بعد الفحص», «إعادة رقم ٢».
3. **r18 (step and card):** the faulty-again case: one row, black M «من ١» ×1; English total "To be made again: 1 piece of 1"; hint
   only `remake.whichHint` (no `customerPick`); Management's charge line «الحساب: مفيش، Cairo Print House هتعملها تاني ببلاش» /
   "Charge: none, Cairo Print House makes it again free" (neutral `.na-note` under the total; Operations would not see it);
   `pieces-fit`; the card behind is r16's. The card frame: «يتعاد: أسود M ×١ من ٢٣» with no «سليم …» line. Decision: «من ٢٣» there is the
   item's total, as in r13; the spec gives no other number for a remade row. The English frame shows the reason typed in English.
4. **r18b (ar 360), caption for the card writer (not in the frame):** «لو ده حصل في أول فحص» / "if this happened at the first check".
   Shows «يتعاد: أسود M ×٢ من ٢٣» and «سليم ٢١ من ٢٣، والباقي بيتعاد». r18b-step-ar-360 is the step with every line capped at its ordered count,
   black M ×٢, total «هتتعمل تاني: قطعتين من ٢٣», charge line for two pieces. No English twin.
5. **Band:** shows who pays as a label only (10.10); r13 unchanged (no payer on the row).
Could not do: a visible date on the check card (no key); the data was not truly remade twice (r16/r17/r18 text is injected on the same
item). Server stopped by PID; passwords only from `MOCK_MGMT_PW` / `MOCK_OPS_PW`.
- **Total reworded (ux-spec 10.14):** r18-step-ar-360 and r18-step-en-1366 now read «هتتعمل تاني: القطعة دي» / "To be made again: this piece"
  (`remake.totalRemade.oneOfOne`), passed from h-r18.js through the field's `total` option; G's files untouched. New English phone twin:
  r18-step-en-360.png. r18b-step-ar-360 keeps `remake.total`. All three opened; scrollWidth = width; no console errors. No process of mine is left running.
