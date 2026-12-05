# Three small pictures: notes (5 Dec 2026, redraw after the consistency check and the QA verdict)

Made on a local copy of the real pages (golden test data, Operations sign-in, today's code); CSS/DOM injected by `mock/t-p1.js` (Picture 1) and `mock/t-p23.js` (Pictures 2, 3A, 3B; helper `mock/t-lib.js`). Nothing in `src/` or `public/` touched. PNGs in `img/`, scale 2, `<id>-<ar|en>-<1366|360>.png`. The side-menu footer name is replaced by the role name (the English footer therefore reads "Operations / Operations"); the receiver name in the hand-over block of q3a-before is replaced by the role. Every frame was opened in both languages and both widths: no sign-in first name, nothing cut, no sideways scroll except the tile row; no console errors.

Kept as drawn before (not redrawn): q2a-before, q3a-before, q3b-before.

## Picture 1 (ruling 7: two groups, no split line)
- q1b-after: the real «الكل» page; the real group is split in two. «مستني الدفع» keeps today's lead line and the unpaid rows; right after it «تحويلات للمراجعة» (`pay.checkTitle`) with `pay.checkHelp` and the transfer rows, the amber pill «تحويل للمراجعة» removed from those rows. Tiles: «مستني الدفع ٣» and the new neutral `#stats .stat` tile «تحويلات للمراجعة ٢» (accent number through `.has`). The second group is a copy of the first group's markup (no new class).
- q1b2-after-first-screen (360 only): the tile row at its start position; both payment tiles are off the first screen (no edge cue exists; known gap, not drawn).
- q1c-zero-transfers: only «مستني الدفع» (second group and its tile not shown). q1c-zero-unpaid: only «تحويلات للمراجعة» (first group and the «مستني الدفع» tile not shown).
- q1d-filter-check: made by pressing the real «مستني الدفع» tile (the page's own filter state), then swapping to the new tile (`.on`, pink ring, as the other filters) and the line «بتعرض: **التحويلات اللي للمراجعة بس** (طلبين)» / "Showing: **transfers to check only** (2 orders)" with «اعرض الكل ✕» / "Show all ✕"; only the second group shown.
- Tiles are 36 px high at 1366, 44 px at 360 (as today).

## Picture 2
- q2b-after (1366): list scrolled to «مستني يتبعت» behind the single panel, the other piece (POD-1016) still ticked and visible. The note is `.na-note` (neutral, `role="status"`), grid item of the panel's head, `grid-column: 1 / -1`, so it spans the same 588 px text column as the order line and the lines below (ds-consistency medium 4). Product name in `<bdi>`. Words: `pq.pick.alone`, the spec's final text. At 360 the panel covers the list, so see q2c.
- q2c-after-closed (360 only): panel closed after the first piece went; made by unticking POD-1013 with the page's own tick and hiding its row (it would have left the list when sent), so the real bar says «قطعة واحدة متعلّمة» / "1 ticked" with «ابعتهم مع بعض»; POD-1016 still ticked.
- q2d-after-three: POD-1013, POD-1016, POD-1019 ticked, the first opened alone, the same sentence; the two others still ticked in the list at 1366.

## Picture 3A
- q3a-after / q3a-after-focus: list scrolled so POD-1029 and POD-1030 (two orders) are ticked above the bar. One `role="status"` line holds both sentences («دلوقتي بس قطع طلب واحد تتبعت مع بعض.» then `pq.pick.oneOrderWay`). 1366: boxed `.na-note`, first child of the bar (`flex: 1 1 100%`), then the count and the two buttons. 360: two rows: the count with the sentences under it as `.muted.small`, then «شيل العلامات» and «ابعتهم مع بعض» side by side at `flex: 1 1 0` (155 px each, 44 px high; the English «Send them together» wraps to two lines inside the 44 px button). Bar about 149 px at 360 (was 108 today).
- «ابعتهم مع بعض» has `aria-disabled="true"` and `aria-describedby` the sentence; look = opacity .5. Focus frame: opacity .75 and the 2 px accent ring, offset 2, via real keyboard focus (`:focus-visible` true).

## Picture 3B
- q3b-after: «الإيميل» chip `.chip-radio.is-off` (opacity .55, input disabled), the reason `<span class="muted">(واحدة واحدة بس)</span>` placed after the `</label>`, outside the dimmed chip (full `.muted` contrast); WhatsApp checked; `.muted.small` sentence under the chips. Left of the e-mail chip in Arabic at 360 (RTL order).

## CSS the build must add (ds-consistency.md, exact)
```css
.btn[aria-disabled="true"] { opacity: .5; cursor: not-allowed; }
.btn[aria-disabled="true"]:focus-visible { opacity: .75; outline: 2px solid var(--accent); outline-offset: 2px; }
.q-pickbar { flex-wrap: wrap; }   /* admin-orders.css, next to :511 */
```
Also: the press handler must do nothing while `aria-disabled="true"` (the mock removed `data-pick-send` from the greyed button; the build keeps the handler and checks the attribute). At 360 the bar's count and the sentence are each `flex: 1 1 100%`, the two buttons `flex: 1 1 0`. Picture 1 build: the second group needs its own id and list, the first group's rows exclude `checking` (not waiting for approval); the amber pill is not drawn in «الإنتاج».

## Notes for the build
- The reason of `houses.noEmail` (admin.js:1423) still sits inside the dimmed chip in today's code; not touched here.
- Dimmed chip label and the zero tile text are about 4:1 (below 4.5); the sentence carries the meaning at full contrast.
