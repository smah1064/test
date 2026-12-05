# Design-system check before drawing, the dashboard's side: finishes on letterheads and folders (#340)

Design-system specialist, 5 Dec 2026. Read: `brief.md`, `names.md`, `ux-spec-dashboard.md` (all), `ux-spec-customer.md`
(sections 4.7, 5, 8.1, 8.8, 9), `docs/finishes/plan.md`, `design-system.md`, the admin-panel direction
(`2026-12-04-admin-panel/status.md`, cards 4, 5, 10 and their follow-ups), the checks of #337, of the several-orders
send and of the three small pictures, and today's code in this working tree (lines are its lines).

Not checked: no page was opened in a browser (sizes are the rules' own, widths at 360 are worked out from them, not
measured); contrast is computed by the WCAG formula; Context7 does not connect from here (proxy 403) and nothing
below depends on it. Light only, two weights (400 and 700), no size under 12 px (design-system D1, D2, section 1.3).

**Reconciled with the customer's-side check** (`ds-check-customer.md`, read when it appeared at the end of this
work; not edited). The dashboard uses **its** finish mark (its section 2.1, the 16 px key: sparkle for the two
glosses, a dot in the foil's fill for the two foils, a lifted disc for the raised ones), **its** six foil fills (its
section 2.2, `--foil-gold`, `--foil-silver`, `--foil-rose`, `--foil-white`, `--foil-holo`, `--foil-glitter`) and
**its** shared files (`mock/finish.css`, `mock/finish-draw.js`, `mock/finish-data.js`, owned by its Lot A), linked
and never copied, as its section 2.4 asks. My own foil dot is withdrawn (1.11 d). Three things between the two
checks are still open and are the chief of staff's to settle before either Lot A writes a shared file (section 2.5):
a class-name clash with the finance screens, one line of that check that contradicts another, and the sample order.

The short answer: seven of the nine parts are built from parts that exist. Four small things are new (1.11). The spec
names the wrong part in nine places (section 4), and two of those change where things sit on a phone.

---

## 1. Part by part

Content width at 360: side panel 360 − 24 (body) − 32 (card) = **304 px**; `dialog.ask-form` 328 − 40 = **288 px**;
`dialog.plan-dlg` 336 − 40 − 26 (fieldset) = **270 px**.

### 1.1 The job card: several passes, one file per pass (d01 to d08)

| Element | Use (existing) | Where |
|---|---|---|
| Panel, head, body, foot | `.na-panel`, `.na-panel-head`, `.na-panel-body`, `.na-actions` | `admin-orders.css:9-23`; `jobPanelHtml` `admin.js:2828` |
| “5 finishes”, “Black card · no printing” | `.pill.proc-tag` (neutral, outlined, 12 px / 700; `#374151` on `#f3f4f6`, 9.5:1), beside today's `procTag` | `styles.css:2485`; `admin.js:1928` |
| «الورق», «الخامة السادة» rows | `dl.spec` `dt` / `dd`; second line `.muted.small` inside the `dd` | `admin-orders.css:49-54`; `spec()` `admin.js:929` |
| «ترتيب الشغل» | **new: `ol.pass-lines`** (1.11 a) inside the `dd` | |
| «ملفات التشطيب: الأمام» block, its help line | `.print-files-block`; heading as today (`.small.muted`, 700); help `.muted.small` | `styles.css:582`; `admin.js:1022-1107` |
| One row per pass | `.na-row` rows inside the card, as the several-pieces panel already does (`.na-row.q-pick-row`): picture · `b` (number and full name) + `small` lines · `.na-acts` (the two buttons, which drop under and stretch at ≤ 999 px) | `admin-shell.css:160-164`, `:188`; `admin-orders.css:516-518` |
| The mask's small picture | **new: `.pass-thumb`** (1.11 b), opens `.na-zoom` through today's `data-zoom-open` | |
| The file's name | **new: `.na-sku.is-file`** (1.11 c): `.na-sku` is `white-space: nowrap` and 46 characters are about 345 px, wider than the 240 px it gets | `admin-shell.css:256` |
| Coverage | `small` in the row; «٪» / “%” as `sendCard` writes it today | `admin.js:1249` |
| Download buttons | `.print-files` > `.btn.btn-sm`, the mask PDF `.btn-primary` (40 px, 44 at ≤ 999 px) | `admin-orders.css:59-60`, `:286` |
| “No print file…” on a black folder | `.na-note` (neutral: it is information) | `admin-shell.css:167` |
| The mask opened large (d06) | `.na-zoom`: the pass name in `.bar b`, the file name in `.more` as `<bdi dir="ltr">`; the picture already sits on white | `admin-orders.css:115-124` |
| A row's states (making, failed, no shape) | in the row's `.na-acts` slot, same height as the buttons: `.spinner` + text; failed and no shape in `--tone-bad-ink` with their words + `.btn.btn-sm` «جرّب تاني» / today's `rv.shopEdit`, `back.open` buttons. **Not** a `.na-note` per row: five notes would bury the list | `styles.css` `.spinner`; design-system 3.8 |

Rulings:
1. **«موصى به» once, not five times.** The card has one recommended file by rule (`admin.js:1087`, QA #99 L-4; and
   Management's 1 Dec ruling on 32 «موصى به»). The mask PDF is the row's primary button; the word “recommended” goes
   in the block's help line, not on each row.
2. **Numbers are text** (`POD.num(n)` + “. ” inside the `b`), never CSS list numbers: they must be Arabic digits in
   Arabic and match the `_02_` of the file's name.
3. **360:** row = picture 52 + gap 12 + text 240. «٦. بصمة فويل هولوجرام» is about 150 px at 15.5 px; “5. Raised
   foil, rose gold” about 185 px: one line. The file's name breaks after an underscore into two lines
   (`<wbr>` after each `_`). Two buttons side by side, 148 px each, only if they read «⬇ ماسك PDF» and «⬇ ماسك PNG»
   (with «· موصى به» they wrap: ruling 1). One row is then about 155 px; five rows about 835 px with the heading, a
   little over one screen. Do not fold the rows (`details.pages-files` folds files that are **not** the ones to use).
   Thirteen passes would be about 2,000 px: if the UX designer wants it shorter, the precedent is the lantern's pack
   («كل ملفات الورشة» as one ZIP, `admin.js:1076-1085`), which is a feature for the main chat, not a new look.
4. The picture's place keeps its size before it loads: 52 × 52, `#f1f3f6` (as `.rv-thumb`, `.q-pick-row img`).
5. Masks and mock-ups never mirror in Arabic (design-system rule 6). An Arabic folder's front is the left half of
   the piece laid flat; the mask shows it as it is.

### 1.2 The send panel: file list and states (d09 to d14, d22)

| Element | Use (existing) | Where |
|---|---|---|
| Panel, fields | `.send-panel`, `.field`, `.send-grid` | `admin-orders.css:68-71`; `sendPanel` `admin.js:1256` |
| «لمين؟» cards | `.sc-list` > `label.sc` (`.sc-h`, `.sc-g` cells, `.sc-t` tags) | `admin-orders.css:478-489`; `sendCard` `admin.js:1239` |
| A maker that lacks a pass, not selectable | **today's line**, `p.muted.small[data-send-others]` (`pr.s.others` «بتعمل المنتج ده بس مش…»), one line per maker | `admin.js:1232` |
| “Nobody does all of it” + «ضيف مرحلة» | `p.notice.warn.small` (this panel's own warning, `#8a2312` on `#fff3f0`, about 8:1) + `.btn.btn-sm`. **Not `.na-note.warn`**: the several-orders check already ruled that this panel keeps its own tone | `admin-orders.css:381`; `admin.js:1296` |
| Two group headings | `p.q-pick-fh` over each group, 10 px between groups (`.q-pick-files + .q-pick-files`): the approved card 4 pattern, live | `admin-orders.css:519-520`; `admin.js:1435` |
| Print files' ticks | `.send-files` > `label.check-chip` (40 px, 44 at ≤ 999 px) | `styles.css:861-870`; `admin-orders.css:70`, `:378` |
| Finish files, no ticks | **`ol.pass-lines`** (1.11 a): number, full name, the file's tail | |
| Muted lines «بيتبعت مع المرحلة ٢» / «اتعمل في المرحلة ١» | the same list, the line in `--ink-3` (5.35:1) **with its words**; never `opacity` | |
| The count line | `.small`, `--ink-2`, under the two groups | |
| The days hint | a second `small.muted.send-custday` under the date field | `admin-orders.css:380`; `admin.js:1289` |
| Blanks block | `.whm .whs-block` as it is | `admin-warehouse-ws.css:68-81` |
| Errors beside the button | `span.small.send-msg`, today's place | `admin.js:1301` |

Rulings:
6. **The price cell.** The sum stays the cell's `b` (15 px). The split “(printing … + finishes …)” and “No price in
   their list for: …” must **not** go in the cell's note slot: `.sc-g i` is 11.5 px in `#9aa0ab`, **2.6:1 on white**
   (a known gap, listed in 2.4). Draw them as one full-width line under the card's grid, 13 px: the split in `--ink-2`,
   the missing price in `--tone-warn-ink` (`#6b4a00`, 7.9:1) carrying its words. Both belong to the price cell, so
   they show only to roles with amounts (the server sends no price to the others): Operations' frames (d10, d11)
   show neither.
7. **“Ticked and locked”** (the folding guide on a black folder) has no existing look: a disabled chip is
   `.chip-radio.is-off` at .55 opacity, which reads “not available”. Draw the guide as the first line of the
   no-tick list (a file that always goes), not as a locked tick.
8. **In the list, the file's tail** (`…_02_SPOTUV.pdf`) in a plain `.na-sku` (17 to 26 characters, 130 to 195 px,
   fits without wrapping) rather than the whole name: it is the same tail the message quotes. The whole name stays on
   the job card, where it is downloaded.
9. **360:** `.sc-list` is one column at 304 px. Five finish lines of two short lines each are about 230 px. Nothing
   scrolls sideways. A maker card's radio keeps its 18 px box inside a card that is itself the target (well over 44).

### 1.3 The WhatsApp message (d15 to d17, d23)

Not a dashboard part. Draw it as card 21 (`c4b-2-message`) and #337's r14 were drawn: a phone's message bubble built
from the **real** text of `src/dispatch.js` (`whatsappText`) with the new lines marked by dashed marks and a legend
outside the bubble. No dashboard class applies.

10. **Right to left: the file's tail reorders.** In an Arabic line «الملف اللي آخره _02_SPOTUV» the digits after an
    Arabic letter become Arabic-numbers for the bidi algorithm, and the line is **shown as `SPOTUV_02_`**. Today's
    message already fixes the same thing for codes and thread colours with a left-to-right mark before the Latin text
    (`dispatch.js:300`, `:370`). The pass line needs it too, and the mock-up must put it in, or the picture shows a
    tail that matches no file. «لمعة بارزة 3D» and «K100» are safe as they are.

### 1.4 The work plan: the step kind «تشطيبات», several passes in one visit (d18 to d21)

| Element | Use (existing) | Where |
|---|---|---|
| Plan card, default text, buttons | `section.na-card.plan-card`, `p.muted.small`, `.plan-start` | `admin-orders.css:346-349`; `planCard` `admin.js:2658` |
| A step's name and what it does | **`.plan-step`** (`b` + `small`): today the `small` already lists the step's sides | `admin-orders.css:351-352`; `admin.js:2677` |
| A job's box: where, state, buttons | `.plan-cell` + `.pill` states + `.plan-acts` | `admin-orders.css:353-357`; `planCell` `admin.js:2623` |
| The editor | `dialog.ask-form.plan-dlg`, `fieldset.plan-ed-steps`, `.plan-ed-step` (number, `select`, «على:» chips, ✕) | `admin-orders.css:361-374`; `admin.js:2697-2734` |
| **Pass chips in a step (several on)** | **`label.check-chip` with its tick box**, the same part as today's «على:» chips beside it (40 px, 44 at ≤ 999 px) | `admin-orders.css:370`, `:378` |
| The step's kind | one more `option` in today's `select`; its word is `fin.hp.m.<kind>` through `stepWord` | `admin.js:2593`, `:2725` |
| Errors | `p.na-note.bad[data-pe-msg]`, `role="alert"`, above the buttons | `admin.js:2734` |
| Makers' four finish ticks (d38) | `.pr-kinds` > `label.check-chip`, with a `.pr-lbl` line over the four | `admin-printers.js:73-75` |

Rulings:
11. **`.na-chips` is the wrong part here.** `.na-chip` is the one-of-many filter chip (on = `.on`), and at ≤ 999 px
    the row does **not** wrap: it becomes one line that scrolls sideways (`admin-shell.css:187`). “Six pass chips
    wrap to three rows at 360” cannot happen with it. Several-can-be-on is `label.check-chip` everywhere in the
    dashboard (plan sides, makers' kinds, send files).
12. **Passes taken by another step are not repeated as greyed chips.** With 5 passes and 3 steps that is 15 chips, 10
    of them dimmed with their reason inside the dimmed label (about 4:1; the three-small-pictures check already
    warned against that). Each step shows chips only for its own passes and the ones still free; the others are one
    `.muted.small` line under the step («في مراحل تانية: لمعة مسطّحة (١)، …»).
13. **360:** a chip is about 140 px wide, so one or two a row in 270 px; 5 chips take 3 to 4 rows of 50 px in the step
    that has them. The dialog has no height limit or fixed buttons of its own (the browser's modal scrolls as a
    whole); the error line sits right above the buttons, so they are seen together. Acceptable; see 1.9 for the
    dialog rule shared with #337.
14. **A waiting box is `.plan-cell.wait` at .65 opacity.** `--ink` stays 5.4:1 there; `--ink-2` falls to about
    3.3:1. Pass names shown for a waiting step therefore live in `.plan-step` (not dimmed), not inside the cell.
15. **The plan card at 360** stacks (`admin-orders.css:375`): the step header, then its boxes, each box tagged
    «المرحلة ٢» (`.plan-cell-tag`). The pass names in `.plan-step small` wrap freely.

### 1.5 The Review card: the finishes block, coverage, accepted warnings (d24 to d31)

| Element | Use (existing) | Where |
|---|---|---|
| Why it is here | `ul.rv-reasons` > `li.rv-reason`, the plain amber one (`#8a5300` on `#fff4e5`, 5.8:1). Not `.rv-r-gloss`: violet was the team's gloss, which is removed | `review.css:44-47`; `admin.js:4522` |
| “5 finishes” on the list row | **`.pill.proc-tag`**, the same pill as the job card's head, in the `.rv-line` beside the product. Not `.na-tag`: this screen has none, and the same fact must look the same on both screens | `review.css:42-43` |
| Facts line, paper line | `dl.rv-facts` (`dt` / `dd`) | `review.css:68-71`; `admin.js:4554` |
| The block's heading | `figure.rv-art` > `figcaption b`, as «ملف الطباعة: الأمام» today | `review.css:80`; `rvArtwork` `admin.js:4585` |
| Two rows of chips (view; finish), one on in each | `.na-chips` > `.na-chip` / `.on`, each row a `role="group"` with its label; 36 px, **44 px and one scrolling line at ≤ 999 px**, the chosen chip scrolled into view | `admin-shell.css:155-158`, `:187` |
| The picture, opening large | `.rv-board` (no checkerboard: the views are full pictures) with today's `data-zoom` | `review.css:81-82` |
| The passes (number, mark, name, coverage) | **`ol.pass-lines`** (1.11 a) with the customer's-side **finish mark** (1.11 d), in a box of its own, `section.rv-box` | `review.css:95` |
| Accepted warnings | `.rv-checks-box`, `.rv-check`, `.rv-lv` as today | `review.css:101-107`; `rvChecks` `admin.js:4625` |
| Black card note | `.na-note` | |
| Loading, failed | the picture's place at its final size with `.spinner` and the line; failed: the line in `--tone-bad-ink` + `.btn.btn-sm` | |

Rulings:
16. **On a phone the decision comes before the proof.** At ≤ 900 px `.rv-aside` (checks, then the buttons) is moved
    above `.rv-proof` (`review.css:170-173`, approved A10). A block placed “after today's artwork” would sit **under
    the approve button**, behind the facts, the mock-ups and the artwork: the reviewer could approve before seeing
    what the reason asks them to check. So the passes list is a `section.rv-box` in the aside, right after the checks
    box (first on a phone, beside the picture on a computer); the picture with its two rows of chips stays in the
    proof column. d25 to d28 must be drawn in that order.
17. **Not `.fin-table`.** That table belongs to the money screens; «المراجعة» has its own (`.rv-history`), whose
    phone form is four label lines a row: 20 lines for 5 passes. A numbered list is smaller and is the same line the
    job card, the send panel and «الحسابات» use.
18. **The colour is said once.** “Raised foil, gold” already names the colour, and a foil's mark is already its
    colour; the row is mark + full name, with no colour column and no second dot (the customer's check rules the
    same for the site's lists).
19. `.rv-lv` (11 px / 800) and the reasons' raw ambers are today's; reused as they are, listed in 2.4.
20. **360:** a row «٦. بصمة فويل هولوجرام» + «٣٪ من الورقة» fits one line (about 260 of 296 px); a folder's
    «وش الفولدر ٥٪ · ضهر الفولدر ٢٪» drops under the name. Six finish chips scroll in one line.

### 1.6 The price list per finish and per foil colour per pack (d32 to d38)

| Element | Use (existing) | Where |
|---|---|---|
| The card, its head, the “new” button, the note | `.na-card.fin-prices-card`, `.fin-st-head` (`h2.na-h2` + `.btn.btn-sm`), `p.muted.small.fin-card-note`, inside the page's `details.na-fold.fin-fold` (card 10) | `admin-finance.css:74`, `:95`, `:127`; `pricesHtml` `admin-finance.js:1194`; `foldHtml` `:1257` |
| The table | `table.fin-table.fin-prices`, the row's first cell a `button.fin-link` (opens the line) | `admin-finance.css:81-98`; phone cards `:337-345` |
| Groups by product and pack | **`.na-chips` in the card's head** (one group shown, its count in the chip's `small`), the pattern the finance heads already allow | `admin-finance.css:347`; design-system 3.5 |
| The form | **`dialog.fin-dlg`** from `modal()` with `.na-form`: two `select`s in a `row`, a `select` for the colour shown by the form's `live` hook (as sizes follow the product today), an amount field `.fin-in`, a text field with `.hint` | `admin-finance.css:267`; `admin-finance.js:831-852`, `:2062-2110` |
| The form's error | **one** `p.na-note.bad[data-err]` above the buttons, focus moved to the field | `admin-finance.js:859` |
| Empty | `p.muted.fin-allpaid` (today's «لسه مفيش أسعار» look in this card), not `.na-empty` (a dashed box inside a card inside a fold) | `admin-finance.js:1204` |

Rulings:
21. **No fold inside a fold.** The price list is already a fold of the page (card 10, live). Six `details.na-fold`
    cards inside it would be cards in a card in a fold, which the system does not have. Chips filter the one table.
22. **Inside a group the table has four cells, which is exactly today's phone card:** finish (bold) · colour or
    «أي لون» (small) · price for the pack · extra days with its label (`data-l`). Product and pack are the chip, not
    columns. Nothing new in the CSS.
23. `.fin-link` is 32 px high (`admin-finance.css:88`) and is the only way into a line: **under 44 px on a phone**, a
    known gap. Draw the phone row with the name's target at 44 px and note it for the build file (1.11 f).
24. The colour is a native `select`: its open list is drawn by the phone, not by us. d35 shows the field closed on
    its choice, and the six options are written beside the frame. Names only; no swatch can sit in a `select`.
25. **360:** a group has at most 13 lines of about 62 px (800 px). The form scrolls inside itself
    (`max-height: calc(100vh − 32px)`), so six fields are fine.

### 1.7 «الحسابات»: cost lines per pass (d39 to d44)

| Element | Use (existing) | Where |
|---|---|---|
| The item's line and its parts line | `.acc-cost-line` > `.acc-cost-what` + `small`; « + تشطيبات {v}» is more text in that `small` | `admin-accounts.css:75-78`; `costBox` `admin-accounts.js:319` |
| The fold «تكلفة التشطيبات (٥)» | `details.na-fold` (44 px summary), a sibling right under the item's line, closed | `admin-shell.css:171-173` |
| A line per pass | **`ol.pass-lines`** (1.11 a): name · maker (`<bdi>`) · amount at the end, `tabular-nums`, `white-space: nowrap` | |
| Where the amount came from | plain text in `--ink-2`, as today's `(acc.src.*)` in the `small`: not a tag | `admin-accounts.js:323` |
| «من غير سعر: حدده», «اتعادت: مش محسوبة تاني», «اتعادت» | today's tags: `.na-tag.amber`, `.na-tag.red`, `.na-tag` | `admin-finance.js:1215-1217` |
| «حدده» as a way in | a separate `.link-btn` beside the tag (44 px at ≤ 999 px). A tag is a state; it is never the button | `styles.css` `.link-btn` |
| A maker's job row | `button.na-row.fin-jrow` as today, with one more `small` («طباعة + ٥ تشطيبات») | `admin-finance.js:1226` |
| The job's lines and their fields | **inside the job's own dialog**, which the row already opens: `dl.fin-dl` for the read lines, one `.fin-in` field a line, the total in the dialog's `.fin-live` line (`aria-live`) | `jobDialog` `admin-finance.js:2150-2180`; `admin-finance.css:280-287` |

Rulings:
26. **The job row cannot open into a fold.** It is a `button` whose tap already opens the job's dialog to put the
    amount right; a `details` cannot live inside a button, and one tap cannot mean two things. The lines per pass go
    in that dialog (d44 is redrawn as the row + the open dialog).
27. Amounts sit at the line's end in both directions (`text-align: end`), as `.fin-amt`; money through
    `POD.money`.
28. **360:** each line is two lines (name and maker · amount and tag). Ten lines (a remake) are about 520 px inside
    the open fold: fine, it is closed by default.

### 1.8 The warehouse: the black folder card as a blank (d45 to d48)

Everything is the warehouse's own family (design-system fact 3): `.whm .wchips` > `.wchip` («خامات سادة»),
`.wrows` > `.wrow.wh-it-row` with `kit.tag(…, 'amber')` for «قرب يخلص», the page `.wcard.wh-it-page` with `.whead`,
`.wnums` > `.wnum`, the supply-mode card `.wh-it-modes`, and `kit.rule(icon, html)` → `.whm .rule` for the linked
product line and the foil line (`admin-warehouse.css:14-57`; `admin-warehouse.js:141`;
`admin-warehouse-items.js:512`, `:570`, `:712`, `:1292`, `:1317`). **Nothing new, no `na-*` part inside «المخزن».**
The foil line is a neutral `.rule` (information). Focus in this family is the `--ink` ring, as today. The blanks,
production supplies and packaging chips stay three chips.

### 1.9 The check when it comes back, and the problem form (d49 to d54)

| Element | Use (existing) | Where |
|---|---|---|
| «رجع… محتاج فحص» | `.pill.pay-check` in `.house-line`, in the head, as today | `houseLine` `admin.js:1963` |
| The check block | a **`section.na-card` first in the panel's body**, heading `h3`; count, printing, edges, fold, black card and packing lines as plain lines; one **`.na-row`** a pass with the same `.pass-thumb` as the files card (`b` = the pass, `small` = what to look at) | `admin-orders.css:24-25` |
| «سليمة ✓» / «فيه مشكلة: يتعاد» | `.na-actions`, the panel's foot (always in view, 44 px, the primary twice as wide) | `admin-orders.css:21-23`; `houseButtons` `admin.js:1997` |
| The problem form | `askForm()` → `dialog.ask-form`: reason `textarea`, `paysField` radios (`.ask-radios` / `.ask-radio`, 44 px), `.ask-form-msg` | `admin.js:3194-3230`; `admin-shell.css:298-302` |
| «إيه اللي هيتعاد؟» (one of two) | the same radio field type as `paysField` | |
| «المشكلة في إيه؟» (several) | **new askForm field type `checks`** (1.11 e): a `fieldset` of `label.check-chip` | |

Rulings:
29. **The check lines cannot stay in the head.** Today's two gloss lines are in `houseLine`, which is in
    `.na-panel-head`, and the head does not scroll (`flex: 0 0 auto`, `admin-orders.css:11`). Nine lines with
    pictures there would fill a 640 px phone and leave no body. The pill stays in the head; the lines become the
    first card of the body. This replaces the place approved for the gloss lines on #306, so d49 shows it and his
    yes on that picture covers it.
30. **The pass is the row's title.** With the name in `b`, the sentence in `small` drops its «{pass}:» start and
    keeps the colour in words («لون الفويل ذهبي، في مكانه، …»). “Two lines at most” does not hold otherwise: the
    English hot-foil line is 84 characters, three lines in 240 px.
31. **The form is the same dialog #337 is changing** («اعملها تاني» by piece: the pieces field, the who-pays words
    that depend on whose blank it was, and “the dialog keeps to the screen, its two buttons stay at the foot”).
    d52 to d54 are drawn on that dialog, not on today's, and reuse that one rule. Here it is needed for its own
    reason: 8 chips (about 250 px) + reason + two radio groups + buttons are about 800 px in a 640 px screen.
32. In `dialog.ask-form` every `input` is stretched to 100% (`styles.css:2332`); the chips' tick boxes need the
    plan editor's 18 px rule, and the chips their 44 px at ≤ 999 px (today that rule is scoped to the send panel
    and the plan editor only).

### 1.10 Touch, focus, contrast, direction (all parts)

- **44 px:** every control above is 44 px at ≤ 999 px by an existing rule, except: `.fin-link` (32 px, ruling 23),
  check chips inside `dialog.ask-form` (ruling 32), and the new `.pass-thumb` (52 × 52 by its own rule). Pills, tags,
  dots and lines are not controls.
- **Focus:** the dashboard ring is `outline: 2px solid var(--accent); outline-offset: 2px` (rule 12). `.btn`,
  `label.check-chip`, `label.sc` and `.na-chip` have no ring of their own today (design-system 5 row 15): each lot
  shows the ring in one frame on its new control (the thumb; a pass chip; a finish chip in Review). In `.na-zoom` it
  is white; in «المخزن» it is `--ink`.
- **Contrast (computed):** `--ink-3` on white 5.35; `--tone-warn-ink` on white 7.9; `.pill.proc-tag` 9.5;
  `.rv-reason` 5.8; send-panel warning about 8; `--ink` at .65 opacity 5.4. **Fails to keep away from:**
  `.sc-g i` 2.6 (ruling 6); `--ink-2` inside `.plan-cell.wait` about 3.3 (ruling 14); any reason written inside a
  dimmed chip (ruling 12).
- **Never colour alone:** a pass is always its number and full name; a foil colour always has its name beside the
  mark; muted lines carry their words.
- **Right to left:** logical properties only; the picture at the row's start, amounts and coverage at its end; file
  names, tails and order numbers in `<bdi dir="ltr">` or `.na-sku`; digits through `POD.num`, «٪» in Arabic; Arabic
  pass names have no comma, English ones do («فويل بارز ذهبي» / “Raised foil, gold”).
- **Dark mode:** none (D1). Nothing here may use a transparent surface or a system colour.

### 1.11 What is new (proposed, task 340; I add them to `design-system.md` when the design is approved)

| | Part | Why nothing existing fits | States, both directions |
|---|---|---|---|
| a | **`ol.pass-lines`**: a numbered line a pass. Grid `auto minmax(0,1fr) auto`: number (`--ink-2`, `tabular-nums`) · name (700, `--ink`, the 16 px finish mark before it, optional second line 13.5 px `--ink-2`) · end slot (coverage, amount, tag, file tail). 1 px `--line` between lines, no border around, inherits the host's size. At ≤ 999 px the end slot drops under the name when it does not fit | `.na-row` needs a leading picture and is a 12 × 16 padded list row (too heavy inside a `dd`, a fold or a dialog); `.rv-check` is badge + text; `.acc-cost-line` is text + a 120 px field; `dl.spec` and `.fin-dl` are label and value, not ordered lines. Used in 1.1, 1.2, 1.5, 1.7: one look for “a pass as a line” | normal; muted (`--ink-3`, with words); no hover (not a control). Mirrors by itself; the end slot is `text-align: end` |
| b | **`.pass-thumb`**: a `button` 52 × 52 holding the mask picture (`object-fit: contain`, white, 1 px `--line`, radius 8), `aria-label` from `job.finFile.zoom` | `.na-shot` is the 240 to 300 px picture; `.na-pages-grid button` is a 64 px page tile with a number under it; `.na-row > img` is not a button | empty (`#f1f3f6`, same size); loaded; hover border `#c9ced8`; focus ring 2 px accent; no disabled state. Never mirrored |
| c | **`.na-sku.is-file`**: the code look that may wrap: `display: block; white-space: normal; overflow-wrap: anywhere; background: none; padding: 0; color: var(--ink-2)` (the products table already strips the chip the same way, `admin-products.css:223`) | `.na-sku` is `nowrap`; a file name is wider than a phone row | one state. Always left to right, isolated |
| d | **Not ours: the customer's-side finish mark** (its `.fin-mark`, 16 px: a white disc with a 1.5 px ring; violet sparkle for the two glosses; an 8 px dot in the foil's fill with a 1 px `--ink-2` stroke for the two foils; a dark crescent at the lower right for the raised ones) with its six foil tokens. Drawn by its one script, linked from `mock/finish.css` and `mock/finish-draw.js`. It goes before a pass's name wherever the dashboard names one on a page: the order of work, the file rows, the send list, the Review list, the cost fold, the job dialog, the check rows, the price table's first cell. **Withdrawn: my `.foil-dot`** (14 px, `--ink-3` ring, my own six values) | The same finish must look the same on the site and in the dashboard; a second dot would be the copied rule #337 warned about | as that check lists them. In the dashboard it is never a control, is always followed by the pass's full name, sits only on white, and is not in the message (text) or in a `select` (names only) |
| e | **askForm field type `checks`**: `fieldset` + `legend` + `label.check-chip` items, with `.ask-form .check-chip input { width: 18px }` and 44 px at ≤ 999 px; empty-choice error through today's `check:` → `.ask-form-msg` | `askForm` has text, textarea, select, radio and one `check` only (`admin.js:3201-3212`) | chip off / on (the tick box), focus ring on the chip. Wraps; mirrors |
| f | Two one-line rules, no new look: `.fin-prices .fin-link { min-height: 44px }` at ≤ 999 px; a focus ring for `label.check-chip` and `label.sc` (`:has(:focus-visible)`) | known gaps met by this work | |

Not new, though the spec asks: no new table, no new chip, no new note, no new fold, no new dialog, no new colour.

---

## 2. Conflicts

### 2.1 Need Management's yes

1. **M1 to M4 of the spec.** M1 (a finish at a different workshop) decides whether **nine frames exist at all**:
   d12's way out, d18 to d23, and the “what has to be made again” half of d53 and d54. Either ask M1 first (it is a
   yes/no about how the work runs, with no screen to judge) or draw those frames last.
2. **The work plan he designed on 30 Nov changes in two ways:** a new step kind «تشطيبات», and a remake that reopens
   earlier steps (today a remake is one job). Both ride on M1 and M3; the card must say so under “your yes also
   covers”.
3. **Is the black folder card a blank?** `plan.md` section 2 and the brief say «خامة سادة». #337's ruling 15(f),
   the same day, says “cards made on paper are production supplies, not blanks”. His rule is that the two never mix.
   If the chief of staff can point to his own words for the black card, it is one line on the sheet (“the black
   folder card is counted as a blank, as you decided”); if not, it is one question, asked once.
4. **The return check replaces the gloss lines approved on #306 and moves out of the panel's head** (ruling 29): on
   the sheet as part of d49, not a question of its own.
5. **Only if the UX designer chooses it:** a piece with finishes that may not be ticked into the several-pieces send
   (card 4, approved and live) would take something away from what he approved. Listing its finish files in that
   panel instead needs no yes (section 4 point 9).

### 2.2 Ours to rule (ruled above)

Chips: `label.check-chip` for several, `.na-chips` for one of many (11). The warning tone inside the send panel (the
table in 1.2). One pill for “5 finishes” on both screens (1.1, 1.5). The Review passes list in the aside (16), not
`.fin-table` (17). No fold inside a fold (21). The job row's lines inside its dialog (26). The check block in the
body (29, shown to him). «موصى به» once (1). The locked tick (7). Taken passes not repeated (12). Row states inline
(1.1). Words' homes: the step's kind is `fin.hp.m.*` (section 4 point 2).

### 2.3 CLAUDE.md's rules

- **Supplier vs printer / workshop:** every new sentence says «المطبعة / الورشة», «المطابع والورش»; «مورد» appears
  only for who sells the black card. No conflict. The screen's name «الموردين والمطابع والورش» is today's and right.
- **Blanks, production supplies, packaging:** kept apart everywhere; foil is nobody's stock. One open point: 2.1
  point 3. One wording point: `house.paysHouse` says “our spoiled blank on its account” for every item, also a
  letterhead whose paper is the printer's; #337 is already fixing that sentence, which is why d52 to d54 are drawn
  on #337's dialog (31).
- **No printing in house:** nothing here assumes it. Two leftovers would **say “printing” on a black folder**, which
  takes no ink: the head's `procTag` reads «طباعة» (`proc.print`, `admin.js:1928-1931`) and the `admin.method` row
  reads “Paper printing. Use the PDF with crop marks…” (`process.paper`, `i18n.js:2145`). The spec must say what both
  show there (section 4 point 4).
- **The two protected Management accounts:** nothing here touches «الفريق والصلاحيات».
- **Rights per role:** amounts only where the role has them (ruling 6). **One conflict:** the price list's “they
  aren't set to do any finish yet” line links to the product's makers form, which needs `houses.edit`; Finance, who
  owns the price list, has no `houses.*` right (`src/roles.js:74`). The line shows to all; the link only to roles with
  `houses.edit` (Operations, Management). Ours to rule.
- **Prepayment only; nothing made without an order:** no conflict.

### 2.4 Known gaps met on the way (listed for `design-system.md`, not for these pictures)

`.sc-g i` `#9aa0ab` at 11.5 px (2.6:1); raw colours in `.sc`, `.plan-cell.*`, `.pill.plan-ok`, `.rv-reason`,
`.send-panel .notice.warn`; `.rv-lv` at 11 px; `.plan-cell.wait` dimmed by opacity; `.fin-link` 32 px;
`dialog.ask-form` with no height limit (already listed by #337); `.rv-history th` in capitals at 11 px.

### 2.5 Between the two design-system checks (the chief of staff settles; I did not edit the other file)

1. **A class-name clash.** The customer's check proposes `.fin-mark`, `.fin-opt` and `.fin-row`. `fin-` is the
   finance screens' prefix, and **`.fin-opt` exists today** (`admin-finance.css:170-173`, the option rows of the
   payment forms; `.fin-rows` and `.fin-row-del` are there too). The dashboard loads the site's `styles.css`
   (`admin.html:19`) and must show the mark, so the two would meet on one page: a finish card's rule would restyle
   finance's option rows, and finance's rule would reach the finish card. Proposed: the finish parts take the
   `finish-` prefix, which is free in the code and which that check already uses for `.finish-lines`, `finish.css`
   and `finish-draw.js` (`.finish-mark`, `.finish-opt`, `.finish-row`). Until it is settled this file says “the
   finish mark”.
2. **One line against another in that check.** Its section 1.4 ends: the dot in the list, the legend and the cart
   is the named swatch at 12 px “as `.qty-dot`”, with a `--ink-3` ring. Its section 2.4 says no page draws its own
   dot and the cart's foil lines use the mark, whose dot has a `--ink-2` stroke. The dashboard follows 2.4 (the
   mark, everywhere). One of the two lines should go.
3. **The sample order** (section 4 point 1): `finish-data.js` will hold the customer's spec's order; the
   dashboard's biggest case must be a second order in that same file, not a different #1042.

---

## 3. The 54 frames

**S** = on Management's sheet (31). **B** = for the build file only (23): the other language, the other width, and the
loading and error states. The sheet is read on a phone (#337 ruling 17): its frames are the 360 ones.

| Strip | On the sheet | Build file only |
|---|---|---|
| 1. Job card, the biggest case | d02 | d01, d03, d04; d05 + d06 (states and the large mask) |
| 2. Job card, black folder | d07 | d08 |
| 3. Send panel | d10 + d09* (without and with amounts) | d11, d13 |
| 4. Nobody does all of it | d12 | |
| 5. Send, black folder with its blank | d14 | |
| 6. The message | d15 + d17 | d16 |
| 7. Plan: default → two steps → editor | d18 + d19* + d20 | d21 |
| 8. Sending step 2 and its message | d22 + d23 | |
| 9. Review: list → card → one pass alone | d31 + d25 + d27 | d24, d26, d30 |
| 10. Review, black folder | d28 | d29 |
| 11. Prices: makers' ticks → list → form | d38 + d33 + d35 | d32, d34, d36, d37 |
| 12. Costs on the order: sent, not sent yet | d40 + d42 | d39, d41 |
| 13. Black folder's costs with a remake; the maker's job | d43 + d44* | |
| 14. The black card in the warehouse | d45 + d46* + d48 | d47 |
| 15. The check when it comes back | d49 + d51 | d50 |
| 16. The problem form | d52 + d53 | d54 |

\* d09, d19, d44 and d46 are the only frame of their state and are 1366 wide: each needs a 360 Arabic twin for the
sheet (section 4 point 12).

**Three lots, no overlap.** Frame files keep their ids (`d01-…`); each lot's mock scripts and styles carry its
prefix. **Only lot A edits the shared files**; B and C ask A for a change, they never override (the lesson of #337:
a copied dot rule and a second sticky rule).

| Lot | Prefix | Frames | Owns |
|---|---|---|---|
| **A: the job card family** (19) | `da-` | d01 to d14, d22, d49 to d51 | **the shared seed** (the order, the two makers, the pass list with numbers, names, coverage, file names) and **the shared `d-shared.css` / `d-shared.js`**: `ol.pass-lines`, `.pass-thumb`, `.na-sku.is-file`, the “5 finishes” pill (the finish mark and the foil fills are linked from the customer's side's `mock/finish.css` and `mock/finish-draw.js`, never redrawn). Its own: the files card, the send panel (whole and one step), the check card |
| **B: plan, Review, forms, messages** (18) | `db-` | d15 to d21, d23 to d31, d52 to d54 | the plan card and editor (pass chips), the Review block (chip rows, picture, passes box), the `checks` field and the problem form, the four message frames |
| **C: money and stock** (17) | `dc-` | d32 to d48 | the finish price table, its chips and form, the makers' ticks; the cost fold; the job dialog's lines; the warehouse item |

Order: the customer's-side Lot A writes `mock/finish.css`, `finish-draw.js` and `finish-data.js` first (its check,
section 4.1, has them reviewed before any other lot starts). Our A then publishes the dashboard's seed, built on
`finish-data.js` and not a second copy of the order, and `d-shared.css` / `d-shared.js`; B and C start from those.
The prefixes do not meet: the customer's side has `fa-`, `fb-`, `fc-`, `fd-` and frames f01 to f54; ours are `da-`,
`db-`, `dc-` and d01 to d54. Until the mark exists our lots may draw a pass's line with a 16 px marked stand-in in
its place (the line is sized for it), and B's Review pictures with a marked stand-in picture; nothing else waits.

---

## 4. Fixes the UX designer must make to the spec before drawing

1. **One order, two contents.** The customer's spec makes order #1042's letterhead the main case (1,000 sheets, four
   finishes, EGP 4,900; its section 9.3). This spec makes #1042's item A the biggest case (5,000 sheets, five
   passes). Give the biggest case its own order number, or agree one content with the customer's side; file names
   follow.
2. **The plan's words and parts.** A step's name is `fin.hp.m.<kind>` («طباعة على الورق»), not `process.paper`
   (that key is the instruction sentence in the job card) and not «طباعة ورق»; so the new keys are `fin.hp.m.*`. A
   step's passes are written in `.plan-step`, not `.plan-cell`.
3. **Chips.** Passes in the plan editor and «المشكلة في إيه؟» are `label.check-chip`; `.na-chips` only for the
   Review block's two rows. Drop “wrap to three rows” for `.na-chips` (ruling 11). Passes taken by another step:
   ruling 12.
4. **A black folder says “printing” twice today** (the head's «طباعة» tag, the method row's crop-marks sentence):
   say what each shows.
5. **The return check:** a card in the body, not `houseLine` (ruling 29); the pass as the row's title and the
   sentence without «{pass}:» (ruling 30); and where a **plan step's** check lines sit (its buttons are in the plan
   box, not the panel's foot), with a frame for it.
6. **Review:** the passes box in the aside, before the buttons on a phone (ruling 16); a numbered list, not
   `.fin-table`; the list's tag is the job card's pill, not `.na-tag`.
7. **Price list:** the form is `dialog.fin-dlg` (not `dialog.ask-form`) and shows **one** error at a time, so d36
   cannot show three; groups are chips, not folds in the fold; inside a group the columns are finish, colour, price,
   days; the makers-form link only for roles with `houses.edit`.
8. **The maker's job:** its lines per pass live in the job's dialog, not in a fold of the row (ruling 26); d44
   follows.
9. **Send panel:** the warning is this panel's `.notice.warn`; makers that lack a pass are today's `pr.s.others`
   line; the split and the missing-price line belong to the price cell (roles with amounts only); the folding guide
   is a no-tick line, not a locked tick; the list shows the file's tail. **And say what the several-pieces send
   (cards 4, 21, 23, live) shows for a ticked piece that has finishes**: the spec is silent.
10. **The message:** a left-to-right mark before each file tail in Arabic (ruling 10).
11. **The problem form** is drawn on #337's dialog and who-pays words (ruling 31), with the `checks` field.
12. **Frames:** 360 Arabic twins for d09, d19, d44, d46; the biggest cases of 4.4 (a send with amounts and a missing
    price at 360) and 5.5 (a plan of three steps at 360) are in the tables but in no frame; d35's open colour list
    cannot be drawn as ours (ruling 24).
13. **«موصى به»** once in the block's help line (ruling 1); `fmt.mask-pdf` and `fmt.mask-png` stay short so two
    buttons fit side by side at 360.
14. For the build file only: a folder's one side has the id `front`, so its file is `…-folders-front_…` while the
    coverage beside it says “front 5% · back 2%” for the two panels: the same word for two things.

---

## 5. The work plan proposal: is it the smallest change?

**Yes to its idea, and it can be smaller than written.**

- **Agreed:** a step is one visit to one maker, and one new step kind «تشطيبات» is the least that works. Reusing
  «طباعة على الورق» for a workshop that only stamps foil would make the makers' ticks, the price lines and the
  plan's own words untrue, and a black folder has no printing at all.
- **Smaller:** a step **already carries several things**. Today it is `{ process, sides: [...] }`
  (`src/plans.js:83-87`), the editor already has the several-can-be-on chips for them («على:», `admin.js:2726`), the
  plan card already prints them under the step's name (`admin.js:2677`), a step's send already takes only its own
  files (`sendFormats`, `admin.js:1129`), and **today's gloss mask is already one of the item's sides**
  (`process: 'spot-uv'`, `admin.js:1146`, `:1951`). If each pass stays what the gloss mask is today, a layer in the
  item's list of sides, then “a step carries several passes” needs **no new field, no new chip part and no new
  line on the plan card**: the passes are more entries in the list the step already has. What is new is three rules
  (every pass in exactly one step; the order of work kept; printing first) and one word. Five steps at most stays
  enough, because steps are visits, not passes.
- **In the picture:** keep the two labels the spec wants («على:» for the sides, «التشطيبات في المرحلة دي:» for the
  passes) so a phone reads them apart, but both rows are the same `label.check-chip`. How it is stored is the main
  chat's; the picture is the same either way.
- **Not now:** the second new kind «تقطيع وتطبيق». It waits for Research and the main chat (the spec's 12.1 point
  4); until then the message's last line says who cuts. One new kind on Management's sheet, not two.
- **The largest part is not the step kind but the remake “from the first step”** (5.4): it reopens steps that were
  checked and closed, which today's plan never does. It is needed in real life (a started plan cannot be edited),
  but it stands or falls with M1 and M3: draw it last.
