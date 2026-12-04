# Cards 24 and 26: sameness check (design-system specialist, 4 Dec 2026)

Read: `design-system.md` (§1 rule 9 folds, §3 rows 23, 63, 73), `ds.md`, `ds-check.md`, `handoff/c10.md`, `handoff/c11.md`,
`admin-shell.css`, `admin-orders.css`, `admin-finance.css`, `admin.js` `openSheet()`, and the pictures. Nothing new needed on
either card: no new component, no new token, nothing for Management to approve.

## Card 24 (finishes card 10)

| Part | Existing component and tokens | Matches? | Correction |
|---|---|---|---|
| Fold «رجع منهم (n)» | `details.na-fold` (`admin-shell.css:171-173`: white, `--line`, radius 14, summary 44 px, 700); arrow «▾/▴» after the title, count in brackets, as card 2 and card 10's other folds. Rows are today's `.fin-jrow`; note is `.na-note` (`fin.j.note`) | yes | Builder: the arrow rule `.na-panel details.na-fold > summary::after` (`admin-orders.css:61-62`) is scoped to the side panel and the page is in the tab, so the arrow will not appear by itself. Add the same two lines scoped to the finance page (e.g. `.fin details.na-fold`). Do not use `.fin-br-names` (own chevron) or `.abk-fold` (svg). Fold sits after the jobs card, outside it, as drawn. |
| Fold's amber «من غير سعر (n)» + opens by itself | `.na-tag.amber` (`:163`); `open` attribute, as `admin-backup.js:118` and `admin-accounts.js:351` do | not drawn (spec only) | none; put the tag between title and arrow |
| Days line when not set | Card 10's line is plain 15 px `--ink-2` text with a bold value. Closest existing: `.na-tag.amber` (waiting / needs a look, `design-system.md` row 73) | partly: the picture makes the whole sentence «أيام الآجل: مش متحددة» a tag, so the line reads differently from «أيام الآجل: ٣٠ يوم» | Smallest fix: keep the label as plain text exactly like card 10 («أيام الآجل:») and make only the value the amber tag «مش متحددة». Same words, same line shape in all three states. If the picture is not redrawn, the builder does this. |
| Hint «لحد ما تتحدد…» | plain `small`, `--ink-2`, 13.5 px | yes | none |
| «حددها» | `.link-btn` (`styles.css:879`), 44 px high like `.fin-limit .link-btn` (`admin-finance.css:29`), opens today's «عدّل البيانات» | yes | Builder: put hint and button in one wrapping row (gap 6 px 10 px), not three stacked lines; the picture's airy blank space is a drawing artefact, not a rule. |
| Open-line tag «لسه ملهاش ميعاد» | neutral `.na-tag` (no modifier); today's line already uses the neutral tag for a far due date (`admin-finance.js:1122`) | yes | The 4 px top margin in the picture is only for the blue ring; builder adds nothing. |
| Tile without «متأخر من…», not red | `.na-num` as today | yes | none |
| «حددها» window | today's `fin.sup` dialog (`admin-finance.js:1783`, `.fin-sheet`), unchanged | yes | none. (The «(:٠ كاش)» ordering seen in the label is today's, not new.) |

**Forced choices.**
- Amber tag against plain amber text: a tag is the right existing pattern for a "not set" state (`.na-tag.amber` = waits for a look; a tag always carries its word). Plain amber text would be a new colour use. But apply it to the value only (row 3), so card 10's line keeps one shape.
- Fold arrow: right pattern (the one fold look on the sheet), with the scoping note above.
- 4 px tag margin: picture artefact; ignore.

**Verdict card 24: consistent with notes for the builder** (arrow rule scoped to the finance page; amber tag on the value only; hint and button on one row). No redraw needed; if the designer wants the picture exact, redraw `c10b-2-account` with the value-only tag.

## Card 26 (finishes card 11)

| Part | Existing component and tokens | Matches? | Correction |
|---|---|---|---|
| The list, entries, badges, headings, «✕» | `.na-sheet`, `.na-link`, `.na-group`, `.na-badge`, `.na-sheet-x` (`admin-shell.css:24-31, 124-128`; `admin.js openSheet()`) | yes: same parts as today, only order and the two new heading words differ | none |
| Space above the first entry (31 px) when no heading comes first | No existing rule: today the first heading supplies the space (`.na-group` margin 10 px; grab 5 px + margins 4 and 10; sheet padding-top 8 px). The «✕» is absolutely placed (top 10, 44 px high) | the problem is real (without it «✕» covers the first badge) | Builder: one rule in the phone block of `admin-shell.css`, e.g. `.na-sheet .grab + .na-link { margin-top: 31px; }` (entry then starts 58 px under the sheet's top, under the «✕» row). Applies only when an entry follows the grab, so headed lists are unchanged. Spacing, not a token; no new component. |
| 16 px gap above «المخزن» with no heading | Already decided in `handoff/c11.md` line 53 ("a group of one: no heading, 16 px of space above it"); 16 is on the spacing scale | yes | Builder: `openSheet()` needs to know the entry starts a headless group (e.g. a class on that `na-link` with `margin-top: 16px`); today's code gives no gap without a heading. |
| Heading over one entry («التقارير والإعداد», «العملاء») | same `.na-group` | yes; designer's own "reads badly" note stands | none (Management chose option A) |
| Finance's «المخزن» between «العملاء» and «الفلوس» | | 16 px is the smallest gap that still separates; a heading would add a group Management did not approve | none; leave as a question for him only if he raises it |
| Pictures: bar added under the sheet, blue rings | picture device only; on the phone the open sheet covers the bar | n/a | none |

**Verdict card 26: consistent with notes for the builder** (the 31 px rule is a plain spacing rule on the first entry; the 16 px gap needs a small class set from `openSheet()`; Catalogue's «طلبات الحقوق» badge to be checked after card 15). No redraw.

## Card 25 (finishes card 6): the hand-back order when a parcel holds blanks of ours

Read also: `handoff/c06.md`, `notes-c06b.md`, `admin-house-jobs.js` (`TONE`, `pill`, `stateOf`), `admin-house-jobs.css`,
`admin-warehouse-ws.js:559`. No new component, no new token.

| Part | Existing component and tokens | Matches? | Correction |
|---|---|---|---|
| Form line «بعد ما تسجّل، شغل … بيروح للإنتاج يتفحص.» (picture 1) | `<p class="muted small ws-rest">` as «اللي مش مكتوب بيفضل…» (`admin-warehouse-ws.js:559`) | yes | none; reuse the same class, placed just above «سجّل الاستلام» |
| Saved toast (pictures 1 and 3) | `POD.toast` | yes | none |
| Pill «رجعت، مستنية عدّ الخامات السادة» (picture 3) | `pill(TONE[state])` = `.na-tag.hj-tag` (`admin-house-jobs.js:158, 296`). Today: `sent` and `sample` («مستني تأكيدهم», «مستني العينة») are **amber** = waiting; `back` is **green** = ready for you to act. Long words wrap by the existing `.hj-step .hj-tag` rule (`admin-house-jobs.css:73`) | yes: amber is the right tone. The job waits for someone else (the storekeeper), as the other amber pills do; green would look ready to check (and show the check buttons). Confirmed. | Builder: add a state to `TONE` (`backCount: 'amber'`); the bar stays as for `back`. Keep the board's chip and tile counts as the spec says. |
| Row line «مستنية حسن يعِدّ خاماتنا السادة» (picture 3) | `.hj-ord` style: 12.5 px, `--ink-2`, in `.hj-what` under the order line (`admin-house-jobs.css:68`) | yes | Where: as drawn (in the job block, under «طلب … ، العميل», above the bar and pill) is an existing place and fine; the pill keeps its place on every other row. Builder: keep the 5 px gap `.hj-step` already gives so the line does not touch the bar. No check buttons on this row (spec). |
| Row line «في العدّ: … بايظ و… ناقص، على …» (picture 2) | same `.hj-ord` line, same place | yes | Muted, not red: red `.hj-custday` is for the customer's day at risk; the charge is already made and the row keeps «فيها مشكلة» for the person who checks. One line, wraps; the house name in `<bdi>` as elsewhere. |
| History line «حسن عدّ الخامات السادة (WR-0003): …» (picture 2, the job's «اللي حصل») | existing story list: dot, text, time and name (`hj.log.*`) | yes | none; the three steps removed from the drawer follow the spec |
| Storekeeper's «اليوم» card (picture 3) | `.na-need.urgent` as card 6 | yes | none |

**Verdict card 25: consistent with notes for the builder** (new `TONE` entry, amber; reuse `.muted.small.ws-rest` for the form line and `.hj-ord` for the two row lines; the 5 px gap above the bar). No redraw.
