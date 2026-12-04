# Tonight's sheet: the parts each card is drawn with (design-system specialist)

Task 2026-12-04-admin-panel, step 4b. 4 Dec 2026, evening. Sources: `proposal/brief.md`, `proposal/ux.md`,
`reference/design-system.md` (cited below as DS §n), `study/visual.md` §2.1 and P1 to P12. Lines were found with
`grep` in `public/css/`, `public/admin.html`, `public/js/admin*.js` on 4 Dec 2026; if a line has moved, search the
selector. Nothing in `src/`, `public/` or the reference file was edited. Light mode only (DS D1); Arabic weights 400
and 700 only (DS D2); nothing under 12 px; no new colour code.

How to read the per-card lists: **Part** = name in DS, then the class, then file:line to copy. "Gap" = a raw value
that should become a token later; the designer still copies the raw value, never invents another.

---

## 0. For the chief of staff: where a card contradicts the DS or another card

| # | Card | Element | The conflict | Recommendation |
|---|---|---|---|---|
| K1 | C1 | the pressed filter in «الإنتاج» | The page's pressed filter carries a pink ring `box-shadow: 0 0 0 3px #e64980` (`admin-orders.css:143`), a one-off colour (DS §5 #6). C1's AFTER shows a pressed filter, so the ring would be drawn. Every other pressed chip in the dashboard is plain ink (`.na-chip.on`, `admin-shell.css:157`). | Draw C1 as the page really is (ring included): the filter buttons are his (`e3a5fb4`, 30 Nov) and C1 does not ask to restyle them. Add the ring to the list of gaps. Do not copy the ring to any other card. |
| K2 | C1 | the line «بتشوف: … · اعرض الكل» | The spec lists it as a new key (`pq.f.showing`), but the part already exists: `.q-showing` (`admin-orders.css:147-148`, drawn by `admin.js:2063-2070`, today «بتشوف … (N شغل) · اعرض الكل» with a 5 px ink stripe). | Not a new part. Draw it with `.q-showing` exactly (white, 1 px `--line`, 5 px ink start stripe, radius 12, 15 px, link on the end side at 44 px). The card says the line is today's and only the words are new. |
| K3 | C1, C2, C6, C11 | where a count sits | Two count habits exist: in «الإنتاج» the count comes **before** the label (`#stats .stat b`, `admin-orders.css:137-138`); in `.na-chip` it comes **after** the label in `small` (`admin-shell.css:158`). The spec writes «(N)» inside the label for both. | One rule (section 1, rule 3): in a `.na-chip` the count is the `small` after the label, no brackets. «الإنتاج» keeps its own `.stat` as it is (K1). The «({n})» in the key texts is the i18n form; the picture shows `small`. |
| K4 | C4 vs C13 vs DS rule 2 | filled button on rows | C4 adds a filled bar button «ابعتهم مع بعض» while every unsent row in «الإنتاج» already carries a filled «📤 إرسال للمطبعة/الورشة» (approved: #240, 3 Dec, DS §4 rule 2). C13's rule says "no filled button repeated on rows", but C13 says «الإنتاج» is "not raised at all". | Keep both as approved: C4 does not restyle the row buttons; the bar's button is the one filled button of the **bar** (a decision). C13's rule is drawn only on «المنتجات». The cards must not say or show that «الإنتاج» rows lose their filled button. |
| K5 | C5, C8, C12 | the filled button inside «المخزن» | «المخزن» uses a dark fill as its action (DS P4: «استلم منهم», «اصرف», «استلم»), approved 3 Dec. C8's rule would turn the dark «اصرف» into outlined, and C8 says «one filled = accent». C5 and C12 are drawn inside «المخزن». | C5 and C12 keep the warehouse's own dark action as it is today and add only outlined buttons («كله رجع سليم», «الغي الإذن»). No card draws a warehouse button accent. C8 says "if the rule reaches «المخزن»" and that stays a sentence, not a picture. |
| K6 | C10 | what the "page" is | The spec says "one page" of a printer or workshop. In the code it is a **dialog sheet**: `dialog.fin-dlg.fin-sheet` + `.fin-sheet-head` (`admin-finance.css:191-193`, DS #86), "the side panel's look, but a native dialog". | Draw it as that sheet (full screen on a phone). Say "page" only in the owner's words. |
| K7 | C10, C8, C1 | the red for "late" | Two reds mean late: `.pill.late-pill` `#fde2e1 / #b42318` (`styles.css:2459`) and `.na-tag.red` `#fde4e1 / #9b1c12` (`admin-shell.css:166`); the board uses red numbers `#c92a2a` (`admin-house-jobs.css:21`). | Tags: `.na-tag.red` only. A late **date** is plain text in `#9b1c12`. No `late-pill` in any AFTER. |
| K8 | C12 | the filled «الغيه» | A confirm can be drawn three ways: `.btn-primary` (accent), `.btn-danger.ask-danger` (red fill, `styles.css:2288`), `.btn-dark` (the shop's `POD.ask` danger, `common.js:714`); DS §5 #21. The spec says only "filled". | Yes/no in the dashboard: `POD.ask` / `askForm`; «الغيه» = `.btn-primary` (the quantities come back: not a loss), «لا، سيبه» = plain `.btn`. Red fill only for what cannot be undone; none of tonight's cards needs it. |
| K9 | C13, C2 | tags on every row | C13 says "no tag for the normal state" and C2 keeps the «مستني» tag off the approvals cards. The «المنتجات» page draws its tags with its own `.pm-pill-*` (`admin-products.css:8-18`, raw values), not `.na-tag`. | Draw the abnormal tags as `.na-tag` pairs (section 1, table T). Gap: `.pm-pill-live/-warn/-bad` repeat the same meanings in slightly different raw codes. |
| K10 | C13 | the height of the «⋯» list | `.pm-menu-item` is `min-height: 40px` (`admin-products.css:97`); the owner's rule is 44 px (`SCREENS-BRIEF.md`, 29 Nov, as quoted in C13). | Draw the menu items at 44 px and say so on the card as part of the 44 px rule (a one-number change to a part the owner did not draw). |
| K11 | C6, C7 | the "quiet line" | C6 item 6 («ناقصين …») and C7's block «شغل الفريق» both need a one-line row with a count that opens a list. No such part exists (closest: `.na-allgood`, but it is a fold toggle; `.na-need.zero`, but it is a "nothing" card). If each designer draws it, the sheet shows two. | One NEW part, **Queue line** (section 3, N1), used by C6 item 6, C7 «شغل الفريق» and C7 «المخزن والفلوس». |

Nothing else contradicts: C9 and C14 to C21 introduce no part; C11's group names are text.

---

## 1. Shared by all cards (the same for all three designers)

Draw on the real dashboard page, in its real fonts and colours; change only text, order and CSS in the browser.

1. **One filled button per screen, panel or dialog.** Filled = `.btn-primary` (accent `#ca3d1a`, `styles.css:69`) or,
   inside «المخزن» only, the warehouse's dark action as it is today (K5). Everything else is a plain `.btn` (white,
   `--line` border, 10 px radius, `styles.css:60-67`). In a panel the filled button is in `.na-actions` and grows
   twice as wide (`admin-orders.css:21-23`). In a list, a filled button repeated on rows is not drawn by any card
   except where it already exists and is approved (K4). A button that cannot work is not drawn; or it is a
   `.btn[disabled]` (opacity .5, `styles.css:68`) with its reason in one `small` line under it in `--ink-2` (never
   `--ink-3`: 4.86:1 at best on the page).
2. **Rows and targets.** A list is `.na-list` > `.na-row` (`admin-shell.css:159-164`): radius 14, `--line` borders,
   padding 12 × 16 (12 × 12 on phones, `:187`), title `b` 15.5 px / 700, `small` 13.5 px `--ink-2`, one tag at most
   after the title. Every thing a thumb touches is **at least 44 × 44 px** at 360 (rows with a whole-row tap are
   44 px high or more; chips 44, `admin-shell.css:187`; tick boxes 44 × 44 around a 22 px box, `.tl-tick`
   `admin-tools.css:27-28`; "⋯" 44 × 44). Nothing under 12 px: tags are 13 px (`.na-tag`), captions 13.5 px.
3. **Where a count sits.** In a chip: the `small` after the label, no brackets (`.na-chip small`, `admin-shell.css:158`).
   In a one-line queue: a neutral `.na-tag` at the end of the line, before the chevron (N1). On an «اليوم» card:
   the big number `.n` at the start (`.na-need`, `admin-shell.css:70-72`). In a section heading: «(N)» as text,
   regular 400, `--ink-2`. Never two counts for one name on one screen.
4. **The "⋯" control.** A plain `.btn.btn-sm` with the three dots, 44 × 44, no label, radius 10, `aria-haspopup`
   (copy: `.pm-dots`, `admin-products.js:587`; the list `.pm-menu` / `.pm-menu-item`, `admin-products.css:94-99`:
   white, `--line`, radius 12, shadow level 2, items 44 px high (K10), the dangerous item in `#b3261e`,
   `.pm-menu-danger`). It opens at the row's end side. It holds only rare actions, never the one the row is for.
   Right to left: the dots sit at the left end of the row; left to right at the right end (logical properties).
5. **Empty state.** One bordered dashed block `.na-empty` (`admin-shell.css:169-170`): a bold line (`b`, 17 px, `--ink`)
   saying what is empty, then one sentence with the next step, then at most one button. Inside a list that is
   only "nothing waiting", the quieter `.na-need.zero` form (dashed, `✓`, one line, 44 px,
   `admin-shell.css:75`, `:133`) is used. The ✓ is `--ink-3`, the words `--ink-2`.
6. **Phone bar unchanged.** `#na-bottom` (5 buttons, 60 px, `admin-shell.css:120-123`) is drawn exactly as the
   page shows it for the role; no card adds, moves or relabels a button. A fixed bar of a card (C4's) sits above
   it with `--na-bottom-h` and `env(safe-area-inset-bottom)` (`.na-savebar`, `admin-shell.css:179`, `:191`).
7. **Notes and messages.** A line that stays on the screen: `.na-note` (grey), `.na-note.warn` (amber), `.na-note.ok`
   (green), `.na-note.bad` (red, `role="alert"`) (`admin-shell.css:167-168`). A result with nothing to answer:
   a toast (`POD.toast`, `styles.css:108-115`, dark pill, sits above the bottom bar). A question: `POD.ask` or
   `askForm` (DS §3.2); errors inside the open dialog.
8. **Chips.** Dashboard filters are `.na-chips` > `.na-chip` (`admin-shell.css:155-158`): round, 14 px / 700,
   chosen = ink fill with white text (`.on`). On a phone one scrolling line. The shop's `.chip` (used in «كل الطلبات»,
   DS §5 #8) is drawn only where that page already uses it.
9. **Folds.** `details.na-fold` (`admin-shell.css:171-173`): white, `--line`, radius 14, summary 44 px, 700;
   in a panel with «▾ / ▴» (`admin-orders.css:61-62`). A fold shows its count and its headline in the summary.
10. **Numbers, dates, digits.** Money and counts through `POD.money` / `POD.num`; Arabic digits on the Arabic page;
    order numbers «POD-1004» and phones isolated left to right (`.na-sku` look, `admin-shell.css:253`; `<bdi>`).
11. **Type and space (tokens).** Sizes from the working scale 12 / 13 / 14 / 15 / 17 / 20 / 26 (+16 for phone
    fields); gaps 4, 6, 8, 10, 12, 16; radius 10 (buttons, notes), 12 (search, `.q-showing`), 14 (cards, lists),
    16 (dialogs), 999 (chips, tags). Text `--ink` / `--ink-2`; hint `--ink-3` only for non-essential words.
12. **Mirroring.** Forward arrows and chevrons mirror (›/‹); ticks, clocks and codes do not. Stripes and padding use
    `border-inline-start` / `padding-inline`.

**T. The tag colour pairs (copy exactly; each tag carries its word).** At most three pairs on a screen
(`visual.md` target: neutral, amber, red; green and blue only where they carry a decision).

| State shown | Class | Background / text | Used by the cards for |
|---|---|---|---|
| normal, on, working | no tag | | C13 (the «على الموقع» ×48 goes) |
| off, paused, for the record, cancelled | `.na-tag` neutral (`admin-shell.css:165`) | `#eef1f6` / `#2b3140` | «موقوف», «للعلم بس» count, a count in a queue line |
| waiting, needs a look | `.na-tag.amber` (`:166`) | `#fff1c2` / `#6b4a00` | «من غير تكاليف», «محتاجة نظرة», «التصحيح مستني الإدارة» |
| problem, late, refused | `.na-tag.red` (`:166`) | `#fde4e1` / `#9b1c12` | «متأخر», a late queue line, «مشاكل العملاء» count |
| done, ready, back fine | `.na-tag.green` (`:166`) | `#dcf3e4` / `#0f5c2e` | only in a decision or a result (C3 paid result, C5 hint) |
| information | `.na-tag.blue` (`:166`) | `#e7ecff` / `#1f3a8a` | not needed tonight |

Inside «المخزن» the same pairs are `.whm .tg` (+`.red/.amber/.green`, `admin-warehouse.css:14-15`, 12.5 px; gap:
the blue differs, `#2a44b8`).
Notes use their own tints (`#fff8e6` amber, `#eaf7ef` green, `#fde9e6` red) with the same text colours.

---

## 2. Per card

### C1. A card on «اليوم» opens exactly what it counts (designer 1; Management, 360)

| Element of the AFTER | Part (DS) | Class and where to copy |
|---|---|---|
| The filters row of «الإنتاج», the pressed one «رجعت ومستنية الفحص» | Production filter buttons (DS #81) | `#stats .stat` (`.has`, `.on`, `.zero`), `admin-orders.css:136-146`; markup `admin.html:204` (`#stats`). Pressed = `.on` (ink fill, white text, pink ring: K1). Count `b` before the label (K3) |
| «بتشوف: … · اعرض الكل» | Showing line | `.q-showing` + `.q-all` link, `admin-orders.css:147-148`; `admin.html:205`; `admin.js:2063-2070` (K2) |
| The listed rows with «سليمة ✓» / «فيها مشكلة» | Production rows (DS #81) | `.queue-row`, `.queue-actions`, `admin-orders.css:153-163`; `#back-list` `admin.html:215`. Unchanged |
| Empty: «مفيش حاجة … ✓» + «اعرض الكل» | Empty block | `.na-empty` (section 1 rule 5) with the `.q-all` link as its one button |
| New chips «تحويلات للمراجعة», «فلوس لازم ترجع» in «كل الطلبات» | Order filters (DS #84) | the page's own `.of-chips .chip` (`admin-order-filters.css:8`), not `.na-chip` (K-note in rule 8) |
| New chip «متأخرة» on the board | Filter chips | `.na-chip` in `.hj-toolbar .na-chips` (`admin-house-jobs.css:27-31`) |

Tokens left open: the "quiet line" colours are the real ones (white, `--line`, ink stripe). No tag colour new.
Phone: filters stay one scrolling line; the first row's top by y 400.

### C2. «الموافقات» opens on what the team is waiting for (designer 2; Management, 360)

| Element | Part | Class and where |
|---|---|---|
| One chip row at the top with counts | Filter chips | `.na-chips` > `.na-chip` + `small` count, `admin-shell.css:155-158`; phone: one scrolling line, 44 px (`:187`). The page's own bottom chips are `.ap-chips` (`admin-roles.css:114`, the shop `.chip` look); replace by `.na-chip` in the AFTER |
| Request / returned / warehouse blocks | Approval card | `.apv-card` (`admin-approvals.css:12-36`; markup list `.apv-list`, `:11`), head `.apv-head` with `.na-tag`, `.apv-sum` 16 px / 700, `.apv-dl`. Unchanged |
| Block headings | Section heading | `.na-h2` (`admin-shell.css:68`, 18 px) |
| «للعلم بس (N) ▸» | Fold | `details.na-fold`, summary text + count (section 1 rule 9) |
| Empty page / empty chip | Empty block | `.na-need.zero` for «مفيش حاجة مستنياك.»; `.na-empty` for an empty chip |
| «مستني» tag on every card | none | removed (C13's rule; table T) |

Tokens: the card tint stays `#fff` with `--line`; the decision pair is C8's rule (filled recommended + outlined).
The pending 4 px amber start stripe of `.ap-item` (`admin-roles.css:117`) belongs to the old list: do not mix it with
`.apv-card`.

### C3. After you save, the next one is right there (designer 3; Finance, 1366)

| Element | Part | Class and where |
|---|---|---|
| The payment box with the result line | Payment box | `.dpay` + `.dpay-paid` (`styles.css:2331-2335`; in the order panel `admin-orders.css:82-84`): 4 px start stripe, radius 10, green `#f2fbf5` / border `#9fd8b3`, title `#15803d` (gap: raw greens) |
| «اتسجّل: وصل {amount}.» | line `p` inside `.dpay` (`styles.css:2332`) | amount via `POD.money` |
| «التحويل اللي بعده (N فاضلين) ←» | the one filled button | `.btn.btn-primary` inside the box (like `.dpay-read .btn`, `styles.css:2338`); 44 px; the arrow mirrors |
| None left | the same box, text `.muted`, no button | |
| Save failed | `.na-note.bad` in the same place | `admin-shell.css:168` |

Panel foot: no second filled button on that screen (rule 1). Width 1366: panel 620 px (`admin-orders.css:9`).

### C4. Send several pieces in one go (designer 1; Operations, 360)

| Element | Part | Class and where |
|---|---|---|
| Tick box at the start of each row | Tick row | `.na-row.tl-tick`: `input` 22 px with 11 px margin = 44 px, `accent-color: var(--accent)`, `admin-tools.css:27-29`, the same pattern the DTF film already uses (N-4, #240 C2). In the queue row the grid is `auto minmax(0,1fr) auto` (`admin-orders.css:153`): add one `auto` column at the start |
| Bar at the foot: «{n} متعلّمين · ابعتهم مع بعض» + «شيل العلامات» | Sticky bar | `.na-savebar` (`admin-shell.css:179`): sticky, `#f3f4f7`, top `--line` border, buttons at the end, above the bottom bar on phones. Text on the start side 14 px `--ink`; «ابعتهم مع بعض» = `.btn-primary`; «شيل العلامات» = plain `.btn`. Both 44 px |
| The send panel with the ticked list at its top | Side panel + job rows | `.na-panel`, `.na-panel-head`, `.na-panel-body`, `.na-actions` (`admin-orders.css:9-26`); the ticked pieces as `.na-list` > `.na-row` (52 px picture, product + size + quantity, order number as `.na-sku`) inside `.na-card` |
| Comparison of printers and workshops | existing send panel content | unchanged (#261) |
| Toast «اتبعتت {n} قطع لـ {house}.» | Toast | `POD.toast`, normal 2.8 s |
| «مفيش مطبعة أو ورشة بتعمل كل دول…» | Note | `.na-note.warn` + the pieces grouped in `.na-list` per group, each group with an `h3` (15 px / 700 / `--ink-2`, as `.na-panel .na-card h3`, `admin-orders.css:25`) |
| Refusal naming a piece | Note | `.na-note.bad`, `role="alert"` |

Conflict K4 applies: the rows' own filled sends stay as drawn today.

### C5. "Everything came back fine" in one tap (designer 3; storekeeper, 360)

| Element | Part | Class and where |
|---|---|---|
| Slip folded to one line «إيصال … ▸» | Fold | `details.na-fold` (same look as `.whm .wcard`: white, `--line`, radius 14), `admin-shell.css:171-173` |
| «كله رجع سليم» | outlined button | warehouse `.btn` (`.whm .btn`, 44 px, `admin-warehouse.css:24`) in plain (white) form, full width on the phone; not dark, not accent |
| Hint «اتملت باللي اتسلّم…» | Rule line | `.whm .rule` (`admin-warehouse.css:57-59`; `.rule.ok` green once filled) |
| The four boxes per line | Count field | `.ws-in` (`admin-warehouse-ws.css:7-9`, 44 px, radius 10; problem state `.ws-in.bad`, `:9`) |
| A line with a problem + note that the gap is charged to the house | Rule line / tag | `.whm .rule.warn` + `.whm .tg.amber` on the line |
| Main button «سجّل» | the warehouse's own dark action | unchanged (K5) |
| Error | `.na-note.bad` | |

Do not add a tag that mixes blanks, production supplies and packaging (DS #95).

### C6. The storekeeper's «اليوم» shows his work (designer 3; storekeeper, 360)

| Element | Part | Class and where |
|---|---|---|
| Heading «محتاج منك دلوقتي» | Section heading | `.na-h2` (`admin-shell.css:68`); `admin-today.js:343` |
| The five cards with counts | «اليوم» card | `.na-need` (`.n` 34 px accent, `b` 15.5, `small` 13.5 `--ink-2`), `.na-needs` grid, `admin-shell.css:69-72`; drawn by `admin-today.js:290-291`; phone `.na-need.odd` full width (`:134`). All white (no `.urgent` tint) except that the single most waiting one may take `.urgent` (`#fff0eb`, border `#f0b8a6`, `:73`) |
| Item 6 «ناقصين (N): … → قائمة الشراء» | Queue line (N1) | NEW part, section 3 |
| «صندوقي», «مرتبي», «آخر تعديلاتك» | existing cards | `.na-cols` > `.na-card` (`admin-shell.css:93-94`) |
| Nothing waiting | all-clear | `.na-allgood` (`:78-88`), «✓ كل ده تمام دلوقتي (N)» |
| Bottom bar «اليوم، المخزن، المزيد» | `#na-bottom` | unchanged |

Number in the card: only the two the spec quotes (1,149 px; nothing tells him to count).

### C7. Management's «اليوم» (designer 2; Management, 360)

| Element | Part | Class and where |
|---|---|---|
| «الأرقام» line | Number tiles | `.na-nums` > `.na-num` (`admin-shell.css:90-92`), as today (one line on phones, #129); `admin-today.js:344` |
| «محتاج منك دلوقتي» + decision cards | `.na-h2` + `.na-need` | as C6; the cards only for his decisions |
| «شغل الفريق», «المخزن والفلوس» | `.na-h2` + a list of Queue lines (N1) | one `.na-list` per block; a queue at 0 is not drawn |
| «مفيش حاجة مستنية قرارك. ✓» | quiet "nothing" form | `.na-need.zero` (`admin-shell.css:75`, `:133`) |
| «✓ كل ده تمام دلوقتي (N)» | all-clear | `.na-allgood` |

Late or problem lines take the red count tag (table T); the others neutral. No row tint.
"What it changes of what he approved" stays the card's (this card changes the look of the team's cards).

### C8. The big button is only the next step that can work (designer 1; Operations, 360)

| Element | Part | Class and where |
|---|---|---|
| The panel and its foot | Side panel | `.na-panel` (`.na-panel-order`), `.na-actions` at the foot (`admin-orders.css:9-26`; built `admin.js:2523-2532`) |
| Shipping fields folded to one grey line «الشحن بيفتح لما كل القطع تتفحص (x من n خلصوا)» | Note | `.na-note` (grey, `admin-shell.css:167`); replaces `.ship-fields` (`admin-orders.css:87-89`) while not allowed |
| «سجّل تحويل وصل» when not paid | the filled button | `.btn.btn-primary` in `.na-actions` |
| Operations: «مستني الدفع: الحسابات بتراجعه» | Payment box, grey | `.dpay.dpay-off` (`styles.css:2335`: `#f4f5f7`, `--line`), text only, no button |
| «سجّل إنه اتشحن» when allowed / «سجّل إنه اتسلّم» | the filled button | `.btn-primary`, with the shipping fields open above (`.ship-fields`, two columns, one on phones `admin-orders.css:289`) |
| Delivered, cancelled, paid-in-work | no foot | do not draw an empty `.na-actions` |
| A decision pair elsewhere (rule) | filled + outlined | `.btn-primary` for the recommended, plain `.btn` for the override |

Small print fault F22 (the broken payment picture) may show in `.dpay-shot` (`styles.css:2340`); do not repair it.

### C9. One name for the customer's day (designer 1; Management, 360)

No new part. Real parts: the sort `select` inside `.of-card` (`admin-order-filters.css`) and the order cards
(`table.orders` turned to cards on phones, `admin-shell.css:233-245`; `styles.css:271-278`). Change only the words.
The line «معاد العميل: …» keeps the row's `small` look (13.5 px, `--ink-2`).

### C10. One page for each printer or workshop (designer 2; Management, 360)

| Element | Part | Class and where |
|---|---|---|
| The sheet | Money sheet | `dialog.fin-dlg.fin-sheet`, `.fin-sheet-head` (`admin-finance.css:191-193`, K6); phone: full screen |
| Head: name, kind, phone, «واتساب» | sheet head + WhatsApp button | `.fin-sheet-head`; `.btn-whatsapp` (`styles.css:626-630`, green `#25d366`, the only coloured plain button) |
| Section blocks | Fold + card | `details.na-fold` per section (open: «شغل عندهم»; folded: «بيعملوا إيه», «الأسعار», «الحساب» as the spec says), inside `.fin-sheet` body |
| Job lines | `.na-row` | order number `.na-sku`, product, agreed day; late = `.na-tag.red` (K7) |
| «افتحه في …» | link | `.link-btn` (`styles.css:861`) at 44 px |
| «أيام الآجل: ٣٠ يوم» | `dl.spec` line | `dl.spec` (`admin-orders.css:49-52`, 116 px label column, `dd` 600→700) |
| «أيام الآجل: مش متحددة» + «حددها» | line + plain `.btn.btn-sm` | field exists: `fin.sup.terms`, `admin-finance.js:1783` |
| Bills, «كشف حساب», «ادفع» | rows + buttons | existing `.fin-party` / money rows (`admin-finance.js:998`, `.fin-table` `admin-finance.css:81-82`); one `.btn-primary` on the sheet at most («ادفع» is not repeated per bill) |
| Empty: «مفيش شغل عندهم دلوقتي.» | `.na-need.zero` | |

Small print on the card (spec): the AFTER sets 30 days on that printer in the designer's own copy.

### C11. The menu (designer 2; Management, 1366)

| Element | Part | Class and where |
|---|---|---|
| Side menu | Side menu (DS #60) | `.na-side` > `.na-nav` > `.na-group` (12 px / 700 `--ink-3`, `admin-shell.css:23-24`) + `.na-link` (`:25-28`, current = ink fill); markup `admin.html:118-150` |
| «الموافقات ٦» pinned | `.na-link` + `.na-badge` | `admin-shell.css:31`; no heading above it, directly under «اليوم» |
| Group of one (المخزن) | `.na-link` alone | no `.na-group` |
| New headings «العملاء», «التقارير والإعداد» | `.na-group` | text only |
| Phone «المزيد» order | `.na-sheet` | `admin-shell.css:126-128`, same order; not drawn at 1366 |

Both options drawn as the same screen with only the groups changed; no new colour; the badge as today.

### C12. Ask once, and let a mistake be taken back (designer 3; storekeeper, 360)

| Element | Part | Class and where |
|---|---|---|
| The note | warehouse card | `.whm .wcard` (`admin-warehouse.css:16`) |
| «الغي الإذن» | outlined button | warehouse plain `.btn` (K5), 44 px |
| «تلغي {no}؟ …» | yes/no | `POD.ask` / `askForm` (DS §3.2); «الغيه» `.btn-primary` (K8), «لا، سيبه» plain; focus starts on "no" |
| Toast «اتلغى {no}.» | Toast | `POD.toast` |
| Disabled button + reason | disabled `.btn` + `small` | `.btn[disabled]` + `.rule` or `small.muted` in `--ink-2` |
| «اطلب تصحيح» | plain `.btn` | |
| «التصحيح مستني الإدارة» | tag | `.whm .tg.amber` |

### C13. Calmer rows (designer 2; Management, 360)

| Element | Part | Class and where |
|---|---|---|
| The product list | List and row | `#pm-rows.na-list` > `.pm-row` (`admin-products.css:70-77`; 52 px picture, name `.pm-row-title strong` 15.5 px, price, `.pm-id` code); markup built `admin-products.js:567-590`. The whole row is the tap target (no `.btn` on it) |
| «⋯» + «إيقاف مؤقت» / «وقف البيع» | "⋯" control | `.pm-dots`, `.pm-menu`, `.pm-menu-item`, `.pm-menu-danger` (section 1 rule 4, K10); markup `admin-products.js:569-588` |
| Tags only when not normal | Tag | table T: «موقوف» neutral, «من غير تكاليف» and «محتاجة نظرة» amber; max three pairs (K9) |
| «+ منتج جديد» | the one filled button | `.na-toolbar .na-main` + `.btn-primary` (`admin-shell.css:153`) |
| Row height | measured | the designer measures it |

Keep today's even-row shade `#f5f6f8` (`admin-products.css:76`) and `.is-off` fade (`:78`).

### C14 to C21 (pictures only where the spec asks)

- **C14** (optional, designer 1): the foot of the film panel in «فيلم DTF» (`tl-*`, `film-*`, `admin-tools.css`),
  today's button only: `.btn.btn-primary` in the panel foot (`.na-actions`). "If no" variant: same button, other label.
- **C15**: no picture.
- **C16** (two pictures, designer 1): today's «الإنتاج» top (parts of C1) and a mock-up with the «مستني الدفع» group
  first: that group is `#awaiting-pay` (`admin.html:222`, `h2.q-h`), its rows `.queue-row` (`admin-orders.css:153-163`),
  the customer's name as an extra line in `.muted` 13.5 px under the title. No new part.
- **C17, C20, C21**: no picture.
- **C18** (optional, phone 360): «المخزن»'s sliding row is `.whm .part` (`admin-warehouse.css:9-12`, dark when chosen,
  44 px, with side arrows). «three tabs + المزيد» **does not exist as one part**: the books use scrolling underlined
  tabs `#bk-root .ac-tabs` (`admin-books.css:9-12`) and «الحسابات» has `.acc-part` (`admin-accounts.css:19`). Draw
  it with the same `.whm .part` boxes (three) and a fourth «المزيد» box, labelled "mock-up" (see N2).
- **C19** (optional): Finance's top of «اليوم»: `.na-nums` line (`admin-shell.css:90-92`); the "money only" variant keeps
  the same tiles with the amount tiles only.

---

## 3. Things the spec needs that do not exist

**N1. Queue line (NEW; C6 item 6, C7 «شغل الفريق» and «المخزن والفلوس»).** Closest existing: `.na-row` and `.na-latest .row`
(`admin-shell.css:96`, a four-column row for the recent orders, not clickable as a whole). Proposed values, all from
existing tokens: a `button` (or `a`) in `.na-list`, `display: grid`, columns `minmax(0,1fr) auto auto` (title,
count, chevron), `min-height: 44px`, padding `10px 16px` (12 on phones), border-top 1 px `--line`, title `b` 15 px / 700
`--ink`, optional `small` 13.5 px `--ink-2` (one line, ellipsis), count = neutral `.na-tag` (red when late or a
problem), chevron 18 px `--ink-3` mirrored, hover border `--ink-3` like `.na-need:not(.zero):hover`
(`admin-shell.css:76`), focus 2 px `--accent` offset 2. A queue at 0 is not drawn. Same in both directions.
Dark mode: none (DS D1).

**N2. "Three tabs and «المزيد»" row (NEW, mock-up only; C18).** Closest existing: `.whm .part` (44 px boxes). Proposed:
three `.part` boxes + a fourth «المزيد» `.part` with a `▾`, same radius 12, 14.5 px / 700, chosen = ink fill; opens a
`.na-sheet` or a small list like `.pm-menu`. The study says the books are said to have a folding first row
(#229 point 4); I did not find that part in `admin-books.css`/`admin-accounts.css`, so it is drawn as a mock-up and
the card says so.

**N3. Row tick inside the production row (small addition, not a new look).** `.tl-tick` exists only in
`admin-tools.css` (DTF film list); the queue row needs it as a first column (C4). Same values as `.tl-tick`;
named so the card can tell the owner the production row gets one extra column.

Nothing else is new. Not new (looks new, is existing): C1's «بتشوف» line (K2); C2's chip row (`.na-chip`); C3's result box
(`.dpay-paid`); C5's hint (`.whm .rule`); C12's confirm (`POD.ask`).

---

## 4. What should enter `design-system.md` later (not edited tonight)

1. Rules 1 to 12 of section 1 (the shared rules), as the dashboard's "list pattern" additions to §3.5 and §4.
2. The tag table T as the §1.2 "tag pairs" with the class for each, once the tone tokens are built.
3. N1 Queue line, as proposed (task 2026-12-04-admin-panel), if the owner says yes to C6/C7.
4. A note that `.q-showing` is the dashboard's "showing" line (DS #81 mentions it only as a 5 px stripe).
5. `.tl-tick` as the dashboard tick row (DS lists `.check` only).
6. The two "⋯" implementations (`.pm-dots` `admin-products.js:587`, `.rd-dots` `admin-library.js:492`) as a §5 inconsistency,
   and `.pm-menu-item` 40 px under the 44 px rule.
7. Gaps found: the pink ring `#e64980` (`admin-orders.css:143`); `.pill.late-pill` against `.na-tag.red` (K7); the
   `.dpay-paid` raw greens `#9fd8b3 / #f2fbf5 / #15803d` (`styles.css:2333-2334`); `.pm-pill-*` raw pairs
   (`admin-products.css:8-18`); `.ap-chips` using the shop's chip look in «الموافقات» (`admin-roles.css:114`).

## 5. What I could not find or check

- The class of the warehouse's dark action button: `grep` found no `.whm .btn.dark` rule; DS names the dark fill
  `.btn-dark` (`styles.css:71`) and P4 lists it as the warehouse's action. I did not open the warehouse JS to confirm
  the class; the designer copies it from «استلم منهم» on the page.
- The 29 Nov pictures (the 207) were not opened: whether the pink ring, «الاستلام المتوقع» or the product row's buttons
  were drawn that way is not checked here (the spec's own open points on C9 and C13 stand).
- `.na-chip` count `small` has `opacity: .7` (`admin-shell.css:158`): on a pressed chip that is white at 70 percent on ink
  (contrast not measured tonight).
- «three tabs and المزيد» (N2) not found in code.
- No dashboard was run; every line number comes from `grep`/`sed` of the files, not from a screenshot.
