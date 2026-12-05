# Design-system check, customer's side: finishes on letterheads and folders, the black folder (#340)

Task `2026-12-05-finishes-letterheads-folders`. Written 5 Dec 2026, before any picture is drawn.
Checked against: `ux-spec-customer.md` (the spec), `names.md`, `docs/finishes/plan.md`, `design-system.md`,
the approved #306 checks (`ds-check.md`, `ds-check-2.md`, `ds-consistency.md`, `ds-consistency-2.md`,
`rulings.md` 1 to 31) and today's code, read only.

Words used here: "proposed" always means **proposed (task 2026-12-05-finishes-letterheads-folders)**: a part
that does not exist in the code, named here so every designer draws the same one. Nothing in `src/`, `public/`
or `design-system.md` was changed. Line numbers are today's (`public/css/styles.css` has 2,640 lines; the line
numbers inside `design-system.md` have drifted and are not used here).

**How this was checked.** The CSS and JS were read. The editor was opened in Chromium (Playwright) on a local copy
of today's code, in Arabic, and measured at 360 × 780, 360 × 640 and 1366 × 768 for the letterhead and the
folder. The widths of the new words (finish names, colour names, prices, button words) were measured in the
editor's own fonts, Arabic and English, at 12, 13 and 14 px. Contrast figures are computed (WCAG). **Not checked:** the Finishes layer itself on these two products
(the feature is off for them today; `public/js/gloss-rules.js` 65-88 knows only business cards and folded
cards), so sizes on that layer are worked out from `fit()` and the room rule in `public/js/editor.js` 744-797,
not measured. Context7 could not be reached from this session (proxy 403), so no library documentation was
consulted; nothing here depends on a library.

---

## 0. The six findings that change the pictures

1. **The phone finish row does not fit as the spec describes it.** A grid of two columns and three rows with
   the foil swatches opening under it is about 274 px high. At 360 × 780 the editor has 576 px for the strip
   and the design area together, and the design area keeps 240 px free round the product for the pill. That
   leaves the letterhead about 60 px high. Section 1.3 gives the layout that fits; spec fix 1.
2. **The letterhead is the hard case, not the folder.** An A4 sheet is tall. Measured today (Print layer, no
   pill) it is 306 × 432 px at 360 × 780 (1.46 px per mm). With the pill it becomes about 244 × 344; on the
   Finishes layer with the meter on the design area about 193 × 272 (0.92 px per mm); with a strip open as
   well, about 135 × 190. A 22 pt company name is then about 7 px high and a 9 pt address line 2 to 3 px. The
   marks, the meter and the row all have to be planned for that size (sections 1.3, 1.8 and 2.1).
3. **Four finishes need two cues, not four colours.** The fill says the material (clear gloss: the approved
   violet hatch; foil: solid metal of its colour). The edge says the height (flat: nothing; raised: a dark
   "lift edge" at the lower right). Both survive grey scale. Section 2.
4. **No new colour codes are needed for the foils.** Gold, silver, rose gold, holographic and glitter can all
   be built from values already in the code. Section 2.2. They become six proposed foil tokens.
5. **No foil colour reaches 3:1 against white, cream and kraft by itself** (gold on kraft is 1.08). Every foil
   shape on a light paper therefore carries a 1.5 px `--ink-2` outline; on the black card the metal carries
   itself (base colours 7.5 to 16.9 : 1). Section 2.3.
6. **The offer to go to 1,000 must be a dialog, not a toast.** A toast is for a result with one "Undo"
   (`design-system.md`, toasts); it leaves by itself. An action that changes the order's quantity and price
   must wait for her. Spec fix 4.

---

## 1. Each part of the spec: what to use

### 1.1 The layer and the pill (S2)

| Part | Use (existing) | File | Note |
|---|---|---|---|
| Pill «طباعة \| تشطيبات» | `#method-pill.method-pill` with two `.side-tab` halves | `public/css/styles.css` 2026-2036; `public/editor.html` 154; `public/js/editor.js` 4868-4881 | `top: 60px; inset-inline-start: 8px`; halves are 44 px high today. No change. |
| The same choice in the panel (desk) | `#method-field` with `.chips .chip` | `public/editor.html` 338 | As approved. |
| Greyed half under 1,000 | **Variant of `.side-tab`, proposed:** `aria-disabled="true"`, text `--ink-2` at weight 400, and the existing `.gloss-tag` (styles.css 2552, `#2b3140` on `#eef1f6`, 11.48 : 1) reading «من ١٬٠٠٠» | | Not 50% opacity (the text would fall under 4.5 : 1) and not a dashed border (a dashed line inside the white pill reads as a broken pill). It stays focusable and tappable: the tap gives the reason. |
| Note under the pill | `.gloss-note` (white card, 14 px, radius 12) for `finish.printNote`; `.gloss-inside-note` (plain 13 px `--ink-2`) for `black.layerNote` | styles.css 2573-2582; editor.html 156-157 | Ruling 22 stands: a line that replaces the pill is the plain one. |
| The chip `finish.chip` («٤ تشطيبات، +٣٬٤٠٠ ج.م.») | The look of `.check-chip` (styles.css 523-526): white pill, 44 px, 13 px / 700, shadow | | **Place: the pill's row, at the far end** (`top: 60px; inset-inline-end: 8px`), under the check chip (which is at `top: 8px`, styles.css 1803), not "beside the meter". Measured words at 13 px / 700: Arabic biggest case 131 px, English 152 px; with the chip's padding about 160 and 180 px. The pill is about 135 px: 8 + 135 + 8 + 180 + 8 = 339, so it fits 360 in both languages with no mark inside the chip. Beside the meter it would need room the letterhead does not have. Spec fix 16. |
| Print as a ghost, lock on printed parts, labels that fade | As built for #306 | editor.js 5024-5068, 5548 | No change. |
| Edge band, fold band, their labels | As built | editor.js 5469-5547 | The folder's spine band (8 mm + 6 mm each side) is about 15 px wide at 360; the edge band about 5 px on the folder and 9 px on the letterhead. The label «حافة» must sit inside the sheet, not in the band. |

Touch and focus: both halves 44 px; focus ring `outline: 2px solid var(--accent); outline-offset: 2px` as
everywhere. RTL: the pill sits at the inline start (right in Arabic); the chip at the inline end. The canvas
itself never mirrors.

### 1.2 The row in the product sheet (S1)

| Part | Use | File | Note |
|---|---|---|---|
| Section and label «التشطيبات» | `.panel-section` + `.gloss-field` / `.gloss-sub` | styles.css 229-231, 2531-2535 | |
| The four finishes with their prices | **Info rows, proposed `.finish-row`:** the 16 px mark, the name (14 px / 700) with the trade name under it (12 px `--ink-2`), the price at the line's end (14 px / 700, never wrapping). Values from `.summary .line` (styles.css 277) | | The spec calls them "rows" that are "information, not switches" but then draws the greyed ones in the chip look. A chip is a control. They are plain rows in both states, with no border, so nobody tries to tap them. Spec fix 3. |
| Help line | `.gloss-help` | styles.css 2533 | 13 px `--ink-2`. |
| Button `finish.go` | `.btn` (not primary: the sheet's primary is the buy bar) | styles.css 93 | 44 px on phones (the editor is outside the shop's P4 rule at styles.css 128, so the height is set on this button). |
| «بينتج مخصوص ليك.» | `.gloss-days` | styles.css 2535 | Existing key `gloss.days`. |
| Total line `finish.sum` | `.price-line` values | styles.css 259-260 | |
| Under 1,000 | The same rows; the price is replaced by `.gloss-tag` «من ١٬٠٠٠». Reason: `.gloss-why` (13 px `--ink-2`). Button: `.btn`, full width | styles.css 2534, 2552 | Never struck through (that is "sold out", styles.css 1554-1559). Reason text in `--ink-2`, never `--ink-3` (3.81 : 1). |
| `finish.kept` with its two buttons | `.notice` (styles.css 279) with two `.btn`, one of them `.btn-primary` (`finish.kept.back`) | | This is a decision, so it gets the one primary. At 360 the buttons stack, each full width and 44 px, as on sheet c01b of #306. |
| Greyed black swatch | `.swatch.gloss-off` (2 px dashed `--ink-3` ring) + the word in the name line `#color-name` | styles.css 2555; editor.html 328-330 | As approved for papers on #306. |
| Greyed lamination chips | `.chip.gloss-off` + `.gloss-tag` (`finish.tag.not`) | styles.css 2550-2552 | As approved. |

Fit at 360: four rows of 52 px, help, button and the produced-for-you line are about 330 px; the sheet
(`.panel-scroll`, 36dvh, styles.css 480) scrolls inside. Nothing sideways.

### 1.3 The finish row of five choices (S3)

Nothing existing fits whole: `.gloss-chip` (styles.css 2539-2543) is a name over a price with no mark and was
drawn for two or three side chips; `.fx-chip` (styles.css 610-612) has a picture over a name and no price.

**New, proposed `.finish-opt` ("finish card").** One card per choice, two lines: the name alone on the first
(12 px / 700); the 16 px mark and the price state on the second (12 px, `--ink-2`; `+١٬١٠٠ ج.م.` or «مستخدم»).
«عادي» has one line. Border 1 px `--line`, radius `--radius`, white. Chosen: `--ink` border with an inset 1 px (the look a chosen `.fx-chip` has in a strip,
styles.css 1892). The five cards are one radio group (`role="radiogroup"`, each `role="radio"`, arrows move,
Space chooses), named by `finish.pick`. Each option's accessible name carries its price state in full
(`finish.inUse` in full, not the short word).

**Phone (in `#el-strip`, styles.css 1872-1904).** The height the editor has at 360 × 780 with a part selected:
780 − 56 (top bar) − 87 (buy bar) − 61 (`.el-bar`) = 576 px for the strip and the design area. The design area
keeps 24 + 2 × 108 = 240 px round the product for the pill (`pillRoom()`, editor.js 745), and 312 px when the
meter is on it.

| Layout of the strip | Strip height | Letterhead left (height) | Verdict |
|---|---|---|---|
| The spec: 2 columns × 3 rows, swatches opening under | about 274 px (350 with the swatches) | about 60 px | Does not fit. |
| **A (recommended): 3 columns × 2 rows** (five cards and an empty sixth place); a foil's colours **take the grid's place**, same height, with a back link «‹ التشطيبات» and the title naming the foil | about 158 px | about 178 px (126 wide) | Fits. Everything is in view, nothing scrolls sideways. Close to what Management approved for #306, where the tick strip left 190 px. |
| B: one row scrolling sideways, in `.strip-scroll` (the editor's own strip pattern: fonts, effects, colours) | about 102 px | about 234 px (165 wide) | Fits better, but the fifth card («بصمة فويل») starts off the screen at 360 and the spec forbids sideways scrolling. |

In both, **the meter leaves the design area while the finish strip is open** (it is back the moment the strip
closes, and it is always in the check sheet). With it the room would be 312 px and the letterhead about 100 px.

Card size in layout A: (360 − 2 × 8 − 2 × 8) / 3 = 109 px wide, 56 px high, 6 px padding at each side: 97 px
for text. Measured widths at 12 px / 700: «لمعة مسطّحة» 74, «لمعة بارزة 3D» 70, "3D raised gloss" 90, "Raised
foil" 61. So every name fits one line **only if the name has the line to itself**; with the mark before it
(20 px more) "3D raised gloss" does not fit at 12 px and nothing long fits at 13 px. That is why the mark sits
on the price line. Second line, mark + price: «+١٬١٠٠ ج.م.» 45 + 20 = 65; "+EGP 1,100" 62 + 20 = 82;
«+١٬١٠٠ ج.م. للّون» 69 + 20 = 89: all fit. **"+EGP 1,100 per colour" is 124 px and does not fit** (spec fix 17).
The desk card (134 px) uses the same two lines.

**At 360 × 640** the same sums leave the letterhead 38 px (layout A) or 94 px (layout B). Nothing holds at that
height while the room is kept equal above and below the product. This is the room rule, not the row. Build
note for the «editor» chat (through the chief of staff, not a design question for Management): when a strip
is open, keep the pill's room above only. That gives back 96 px. The pictures are drawn at 360 × 780 as the
spec asks; frame f04 gets one extra crop at 360 × 640 drawn with the room above only, marked "needs the room
rule changed", so nobody is surprised at build time.

**Desk (top of `.props-dock`, 300 px wide, styles.css 1940-1946).** The same card in a grid of two columns
(134 px each). The swatches may open under the grid there: the dock scrolls and the canvas is not touched.

**States.**

| State | Look |
|---|---|
| Greyed (does not go with the paper, limit reached, «عادي» on black) | The `.chip.gloss-off` look (dashed `--ink-3` border, text `--ink-2`) with a `.gloss-tag`; the reason under the grid in `.gloss-why`; `finish.changePaper` as a `.link-btn` (styles.css 909) set to 44 px. |
| Photo selected | The whole grid greyed the same way, with `finish.photo` under it. Not "50%" as the spec says (4.3): half-strength text fails contrast and the design system greys with the dashed look. Ours to rule. |
| Finish-only part | No «عادي» card; in its place a card with the bin icon and «امسح», same size, outside the radio group (it is an action, not a choice). |
| Focus | 2 px accent ring, 2 px offset, on the card. |

RTL: the grid fills from the inline start, so «عادي» is top right in Arabic and top left in English. The mark
sits at the inline start of the name.

### 1.4 The foil colour picker

`.swatch` (styles.css 233-235; phones 34 px with a 44 px hit area, 1693-1695) is a bare disc whose name shows
only for the chosen one, in a line above. The spec needs every colour named (holographic, glitter and white
cannot be told by a disc alone).

**New, proposed `.foil-sw` ("named swatch").** A button with the footprint of the finish card (109 × 56 px
on phones, 134 px wide on desk), so the colours can take the finishes' place without the strip changing
height: the disc on top, the name under it (12 px, `--ink`, centred).

- Grid: three columns by two rows on phones (six colours fill it; five leave one place empty), two columns on
  desk. Measured names at 12 px: «هولوجرام» 48, «روز جولد» 39, "Holographic" 69, "Rose gold" 56: all fit the
  97 px under the disc. Beside the disc they would not ("Holographic" needs 69 of 63).
- Disc: **28 px**, not "a 44 px swatch" as the spec says. The 44 px is the button, as for every swatch on the
  site (`.swatch` is 34 px in a 44 px hit area). 28 + 2 + 16 for the name = 46 px inside a 56 px card.
  Spec fix 15.
- Ring: 1 px `--ink-3` on every disc (today's `.swatch` border, `rgba(0,0,0,.2)`, is 1.61 : 1 on white; too
  weak to carry a white or silver disc). Chosen: the card takes the `.finish-opt` chosen look (`--ink` border)
  and `aria-checked="true"`; the name turns 700.
- In use (no extra cost): a third line does not fit a 56 px card. A small tick badge on the disc's corner
  (12 px, `--ink` on white, 1 px white ring), the full sentence `finish.inUse` in the accessible name, and one
  line under the grid saying what the tick means (a new key, the UX designer's words). Spec fix 15.
- Fill: the foil tokens of section 2.2.
- Price: said once, in the title of the grid («فويل بارز: +١٬١٠٠ ج.م. للّون»; "Raised foil: +EGP 1,100 per
  colour" is about 195 px and fits the title line), not under each of six discs. A colour whose price differs
  (if the printer prices holographic and glitter higher) is named in that title line when it is focused or
  chosen.
- A second radio group, named `foil.colour`. `foil.pick` is the line under it until one is chosen.

The same part, unchanged, is the "starting colour" row in the move-to-black dialog (1.6) and the dot in the
list, the legend and the cart (there it is the 16 px `.finish-mark` of section 2.1, whose dot is this disc's fill
with the same ring).

### 1.5 The list «التشطيبات في تصميمك» (S4)

| Part | Use | File | Note |
|---|---|---|---|
| Phone sheet | `.flyout` as a bottom sheet, 62dvh, scrolling inside | styles.css 216, 510-512 | The total row is sticky at its foot. |
| Desk | A `.panel-section` under `#method-field` | styles.css 229-231 | |
| Pack row and total row | `.summary .line` and `.summary .total` values | styles.css 277-278 | |
| One row per finish or colour | `.layers li` (styles.css 251-254, phones 1700) with the two-line `.l-name` (styles.css 2567-2569): mark + name, `finish.parts.*` under it (12 px `--ink-2`), price at the end | | The row is a button (tap = show its parts). A marked row takes the `.layers li.active` look. |
| "Remove from every part" | **One 44 px icon button** at the row's end (bin icon, `aria-label` = `finish.removeAll` + the finish's name) | | The spec says "row menu". A menu with one item is a tap for nothing; the site's menus (`.more-btn` / `.more-menu`, `public/cart.html` 110-118) hold several items. Spec fix 5. The removal is undone from the toast, as specified. |
| «سلوفان مط: داخل في السعر» | A `.summary .line` with the text in `--ink-2` and no amount | | Existing key `gloss.included`. |
| Parts pulsing on the canvas | Two pulses of the outline, 0.6 s each, inside `@media (prefers-reduced-motion: no-preference)`; otherwise the outline only | | Precedent: `sec-flash`, 1.6 s (styles.css 1137). |

Fit at 360: a row is 52 px; 13 rows + pack + total = 15 rows = 780 px, so the sheet scrolls; the total row
(52 px) stays put. The price column is fixed to the inline end and never wraps under the name.

### 1.6 Going under 1,000, and the move-to-black dialog

| Message | Use | Why |
|---|---|---|
| The greyed half or greyed black swatch tapped: `finish.minWhy.*` / `black.minWhy` with the button `finish.minGo.*` | **`POD.ask`** (`public/js/common.js` 712; look `dialog.pod-ask`, styles.css 2504-2509): text = the reason, yes = «خلّيها ١٬٠٠٠ ورقة بـ …», no = the existing "not now" word. The yes button is about 190 px in Arabic and 269 px in English, so the two buttons stack at 360 in English (`.pod-ask-btns` wraps, styles.css 2508-2509) | Not a toast: a toast leaves by itself and its action is "Undo" only (`toast()`, common.js 746). Here the button changes the quantity and the price. Spec fix 4. |
| After it: «بقت ١٬٠٠٠ ورقة…» | The toast with «تراجع» (`cp.undo`); on the editor's gloss page the toast is full width with a 44 px action (styles.css 2585-2587) | A result with Undo: right. |
| `finish.less.*` (lowering with finishes placed) | `POD.ask`; yes = `finish.less.yes`, no = `finish.less.no.*`; Escape and a tap outside = no (nothing changes), which is what `POD.ask` does | Focus starts on "no", as built. The body has two sentences and at most one count line; it fits `POD.ask` (text only). |
| `finish.paperAsk.*` | `POD.ask` | Same. |
| Warnings at add to cart | `#check-ask` as built (editor.html 498-504) | No change. |

**The move-to-black dialog is new.** `POD.ask` takes text only; this one holds counts, a colour choice and a
price line. Nearest existing part: `#size-ask` (editor.html 485-492; styles.css 1726-1729 and 1779-1781): a
card, on phones a sheet from the bottom of at most 70% of the height, two buttons of 48 px in a foot.

Proposed `dialog.move-ask`, a native `<dialog>` in that look:

- Title (16 px / 700), then the "what becomes of each part" lines as a short list (14 px; counts in the page's
  digits), then «لون البداية» with the six `.foil-sw` (three by two, section 1.4), then the price line
  (`.price-line` values), then the foot.
- Foot, sticky: `.btn-primary` «انقله على الأسود» and `.btn` «خلّيه {paper}», 48 px high, side by side. Measured
  at 14 px / 700 with 16 px padding: Arabic 136 + 141 + 8 = 285 px, English 157 + 151 + 8 = 316 px, in the
  328 px the sheet has at 360. A longer paper name stacks them (`flex-wrap`, as `.pod-ask-btns`). One primary.
- The lines scroll inside; the swatches, the price and the foot do not. Fit at 360 × 640: 70% = 448 px; title
  44 + colour label and grid 144 + price 40 + foot 80 = 308 px fixed, so 140 px is left for the lines (four
  lines of 24 px need 96). It fits, with little to spare: past five lines they scroll.
- Focus goes to the title (as the spec says); Tab reaches the swatches (one stop, arrows inside), then the
  buttons. Escape and Back = «خلّيه {paper}».

### 1.7 The editor on the black card

| Part | Use | Note |
|---|---|---|
| The card on the canvas | Surface `#1d1d1d` (the existing black-paper value, `src/products.js` 1073-1076), proposed as token `--card-black` | The page, the panel and every sheet stay light (D1). Only the canvas is black. |
| Marks and lines on black | The dark-paper values approved in `ds-check-2.md`: lilac `#b07cf0` for the clear-gloss outline (5.61 : 1 on the card), white at .8 for the hatch; band fill `#e3e6ec` at .85 (10 : 1) | The code already switches on `luminance < 0.3` (editor.js 1067, 5511). |
| No pill | `black.layerNote` in `.gloss-inside-note`, in the pill's slot | Ruling 22. |
| `black.noInk` where the colour tools were | A `.gloss-why` line (13 px `--ink-2`) at the top of the properties, above the finish row | |
| «عادي» greyed in the row | `.finish-opt` greyed + `.gloss-tag` (`black.tag`) | 1.3. |
| AI picture tool greyed | Phone: its `.more-row` (editor.html 211; styles.css 1838-1842) with the `.gloss-tag` at its end. Desk: the tool button (editor.html 126) with `aria-disabled`, the dashed look, and the word in its `title` and `aria-label` (a 76 px tool column has no room for a tag) | Spec fix 14. |
| A photo refused | Today's red toast | |
| Hidden photo in the layers list | `.gloss-ltag` (styles.css 2567) in the neutral pair `#eef1f6` / `#2b3140` | Same shape as the "finish only" tag. |
| Pack chips under 1,000 | `.chip.gloss-off` + `.gloss-tag` | As approved. |
| A part still waiting for its finish | The existing red dashed "problem" outline (it is a stop in the checks, section 6.2 of the spec) with `finish.pickOne` in the note slot | Not a new dashed style. On black the red `#e03131` is 3.74 : 1: passes. Spec fix 8. |

### 1.8 The checks list and the meter

| Part | Use | File | Note |
|---|---|---|---|
| Check chip | `.check-chip` | styles.css 523-526; editor.html 153 | 169 × 44 px measured. |
| List lines, warning and stop | `.check-list li.warn` / `.error` | styles.css 533-537; editor.js 7112 | The finish's mark starts each finish line, so she sees which finish without reading. |
| "and {n} more" | `.check-list li.gl-more` | styles.css 2623 | Existing key `gloss.check.more`. |
| Legend | `.check-legend .lg` with `.lg-nogloss`, `.lg-fold`, then one entry per finish in use (mark + name) | styles.css 527-532, 2618-2621; editor.js 7125-7128 | The single violet `.lg-gloss` square is replaced by the marks. |
| Meter | `.gloss-meter` with `.gm-row`, `.gm-text`, `.gm-tag`, `.gm-track`, `.gm-fill`, `.gm-tick`, `.gm-msg` | styles.css 2591-2605 | One card, up to four rows. Each row starts with the finish's mark. The fill colour stays as approved (it shows the level, not the finish). |
| Meter on the phone's design area | `.on-stage`: one row, the worst | styles.css 2607 | Leaves while the finish strip is open (1.3). |
| Meter on desk | `.in-panel`, sticky: **the worst row only**; all rows in `#sec-check` | styles.css 2609, 2611-2615 | The spec says "all rows at the top of the panel". The panel's scroll area is about 487 px at 1366 × 768 (measured); four sticky rows take about 190 px of it for good. Spec fix 6. On a folder the rows double (each panel by itself): up to eight. |
| Check sheet on phones | `body.sheet-check` | styles.css 1773-1777 | All rows, then the list, then the legend: the approved order. |

Known gap, not this task's: on kraft the red problem outline is 1.96 : 1, the green safe line 1.48 and the
blue bleed line 1.75. Kraft is a folder paper, so f43 (a stop on a folder) should be drawn on matte white as
the spec has it, and the gap goes to the chief of staff's list for the «editor» chat.

### 1.9 The preview (S7)

| Part | Use | File | Note |
|---|---|---|---|
| Tabs | `.pv-tabs .side-tab`; the sixth tab's word becomes «التشطيبات» | styles.css 548-577; editor.html 451-456 | |
| The three views | `#pv-gviews` | editor.html 462; styles.css 2630-2639 | |
| The filter («الكل» + one per finish in use) | `.chips .chip` at 44 px, each with the 16 px mark before its name; chosen = `.chip.active` | styles.css 237-238 | **In this tab the chips are the legend.** A separate legend under them repeats the same marks and names. Spec fix 7. |
| More than two lines of chips | A last `.chip` reading `finish.more.*` that opens the rest in place (`aria-expanded`) | | Two lines of 44 px + gap = 96 px. |
| Legend under Realistic and 3D | **Proposed `.pv-legend`:** a wrapping row of mark + name, 13 px `--ink-2`, in `.pv-foot` above `#pv-hint` | | Nearest: `.check-legend` (styles.css 527-532), which is a column in a panel. |
| `finish.pv.to3d` | `.link-btn` (styles.css 909) set to 44 px | | |
| Notes (`finish.pv.note`, `black.pv.note`, `finish.pv.inkOnly`) | `#pv-hint` | | One line; two at most at 360. |
| The pass of light in Realistic; the pulses | At most 1.2 s, once, and only inside `prefers-reduced-motion: no-preference` | | The shine itself is `POD_GLOSS_DRAW.shine()` (`public/js/gloss-draw.js`), extended per finish in section 2.5. |

Fit at 360 × 640 in the «التشطيبات» tab: head 48 + tabs 44 + views 44 + chips up to 96 + note 40 + foot 56 =
328 px, leaving about 310 px for the picture: a letterhead 219 × 310 or a folder 336 × 237. It holds, but only
with the legend dropped.

### 1.10 After the editor: cart, proof, order page, invoice (S8 to S11)

**New, proposed `.finish-lines`** (the "finishes block"), drawn once and used in the cart and the order page:

- A small heading «التشطيبات» (12 px / 700 `--ink-2`), then one line per finish: the 16 px mark (a foil's mark
  already carries its colour, so no second dot), the name (13 px `--ink-2`), the price at the line's end
  (13 px / 700 `--ink`; cart only). Values from `.qty-break` / `.qty-line` (`public/css/quantities.css` 8-12).
- Folded past three: a `.link-btn` with `aria-expanded` and `aria-controls`, 44 px high, 13 px / 700, the
  values of `.proof-ok-more` (`public/cart.html` 64). Focus ring 2 px accent. Opening moves nothing above it;
  focus stays on the button, whose word becomes `finish.fewer`.
- The item's total stays outside the block, always in view.

| Page | Use | File | Note |
|---|---|---|---|
| Cart | `.cart-item` with `.meta` (13 px) then `.finish-lines` | styles.css 270-275; `public/cart.html` 507-545 | The `.meta` line is `--ink-3` today (3.81 : 1): a known gap. The block's own text is `--ink-2`. |
| Order page | The same block, names only | `public/order.html` 545-551 | |
| Proof, summary | A row of `dl.proof-spec` spanning the full width: `dt` «التشطيبات», `dd` the lines | `public/css/proof.css` 6-11 | **Never folded:** she signs for these. |
| Proof, views | `.gloss-views` / `.gloss-box` (three columns; one column at 560 px and under) with the filter chips of 1.9 above them | proof.css 160-175 | |
| Proof on black | `.proof.on-black`; `.proof-art-box.is-dark` | proof.css 54, 116-117 | The "finishes only" view is on white, each shape in its legend look. |
| Proof, second tick | `label.approve-check.gloss-tick` (`tickHtml`, `public/js/gloss-proof.js` 105-108) | proof.css 86-87, 170 | 44 px row. `finish.proof.needOk` in `.approve-status`. |
| Invoice | `tr.qty-has-sub` head row + `tr.inv-sub` sub-rows with `.qty-sub-item` | `public/js/invoice.js` 122-160; `public/css/quantities.css` 16-23; `public/invoice.html` 59-67 | **Never folded:** a bill lists every line, and it is printed. The mark prints (`print-color-adjust: exact`, as `.qty-dot` already has). One new sub-row kind: the small heading `invoice.finish.head`. |

The fold therefore exists in two places only (cart, order page), not four. Spec fix 12.

RTL: prices sit at the inline end in both languages; a price is one unbroken run («+١٬١٠٠ ج.م.») and never
wraps away from its sign. Digits follow the page's language as everywhere.

### 1.11 What is new, in one list

All **proposed (task 2026-12-05-finishes-letterheads-folders)**; the main chat and the «editor» chat build
them only after the design is approved.

**Names.** The new classes take the prefix `finish-` (and `foil-`), which is free in the code today. `fin-` is
the finance screens' prefix and `.fin-opt` already exists (`public/css/admin-finance.css` 170-173); the
dashboard loads `styles.css` too and shows the same mark, so a `fin-` name would meet finance's rules on one
page. (Found by the dashboard's check, its section 2.5, and settled here.)

| # | Part | Why nothing existing fits | States | RTL | Dark mode |
|---|---|---|---|---|---|
| 1 | `.finish-mark` (the 16 px finish key, inline SVG) | One sparkle exists; four finishes and six colours need a family | 4 shapes × colour; on light and on black | Does not mirror (a picture of the product) | None (light only, D1); has a black-card form |
| 2 | `.finish-opt` (finish card) | `.gloss-chip` has no mark; `.fx-chip` has no price | plain, chosen, greyed, focus | Grid fills from the inline start | None |
| 3 | `.foil-sw` (named swatch) | `.swatch` shows no name | plain, chosen, in use, greyed, focus | Grid fills from the inline start | None |
| 4 | `.finish-row` (info row in the sheet) | No name + sub-name + price row in the panel | priced, in use, under 1,000, no price | Price at the inline end | None |
| 5 | The list rows (`.layers li` reused) with the bin button | Reuse; only the bin button is added | plain, marked, focus | Bin at the inline end | None |
| 6 | `dialog.move-ask` | `POD.ask` is text only | open; long list scrolling | Buttons in reading order, primary first | None |
| 7 | `.finish-lines` (block under an item) | The approved gloss line was one line of text | 1 to 3, folded, open | Price at the inline end | None |
| 8 | `.pv-legend` | `.check-legend` is a column in a panel | 1 to 5 entries, wrapping | Wraps from the inline start | None |
| 9 | `.side-tab[aria-disabled]` with a tag | No greyed half exists | greyed, focus | As the pill | None |
| 10 | Tokens: six foils and `--card-black` (section 2.2) | Raw values today | | | None |

---

## 2. How each finish and each foil colour is marked

### 2.1 Two cues, both safe in grey scale

| | **Flat** | **Raised** |
|---|---|---|
| **Clear** (the print shows through) | Flat gloss «لمعة مسطّحة»: the approved violet look, unchanged | 3D raised gloss «لمعة بارزة 3D»: the same look **plus the lift edge** |
| **Metal** (the print does not show) | Hot foil «بصمة فويل»: solid foil fill, outline, a thin pressed-in line inside | Raised foil «فويل بارز»: solid foil fill, outline, a light rim **plus the lift edge** |

- **The fill says the material.** Clear: `GLOSS_LOOK` exactly as approved (editor.js 5192; gloss-draw.js 24):
  tint `rgba(107,47,179,.16)`, hatch at 45° in `#6b2fb3`, line 1.5 px every 5.5 px, outline 1.5 px, white halo
  2.5 px at .95. Metal: the foil's fill (2.2), opaque.
- **The edge says the height.** Flat: nothing more. Raised: the **lift edge**, the shape's own outline drawn
  once more 2 px to the right and 2 px down, under the shape, in `rgba(23,26,33,.6)` (`--ink` at 60%); on the
  black card in `rgba(255,255,255,.7)`. It is on the same side as the approved shine's shadow (rim at −1, −1
  and shadow at +1, +1 in `gloss-draw.js` 199-233), so the editor and the preview agree. The canvas never
  mirrors, so the lift is at the lower right in Arabic and in English.
- Hot foil's pressed-in line: 1 px, 1.5 px inside the outline, `rgba(23,26,33,.35)`; on black
  `rgba(0,0,0,.5)`. Raised foil's rim: 1 px `rgba(255,255,255,.9)` inside the top and left edge (the approved
  `SHINE.rim`).
- **One change to an approved look:** raised gloss gains the lift edge. Without it flat gloss and raised gloss
  are the same picture. This replaces the spec's idea of "a different hatch" (section 5 of the spec): two
  hatches of one colour at 5 px are not told apart on a 7 px word. Ours to rule; it is said on the sheet.
- If the grey-scale test on f15 still fails for the two glosses, the fallback is a denser hatch for raised
  gloss (3.5 px period). Never a cross-hatch: at this size it closes into a flat tone.

**The mark (`.finish-mark`, 16 px, the same everywhere).** A white disc with a 1.5 px ring, as approved
(editor.js 5287). Two glyphs × two discs:

| Finish | Glyph | Disc |
|---|---|---|
| Flat gloss | The approved four-point sparkle, violet `#6b2fb3` | Flat: ring only |
| 3D raised gloss | The same sparkle | Lifted: a dark crescent at the lower right (the lift edge, 2 px) |
| Hot foil | A filled dot, 8 px, in the foil's fill, with a 1 px `--ink-2` stroke | Flat |
| Raised foil | The same dot | Lifted |

So the glyph's shape says clear or metal, and the disc's shape says flat or raised: four marks, four shapes,
no colour needed. The ring is `--ink-2` for the foils and violet for the glosses on light papers; on the black
card the disc stays white (it is its own background), so the mark is the same on every paper.

**Where the mark sits on the canvas** (by the part's shorter side on screen):

| On-screen short side | Drawn |
|---|---|
| 28 px or more | Full look, and the mark at the part's top corner on the inline-start side of the canvas (top left; the canvas does not mirror) |
| 12 to 27 px | Full look, no mark (the existing 28 px setting) |
| under 12 px | The outline and a flat fill only: tint without hatch for the glosses, solid for the foils; the lift edge at 1 px |

On a phone most words on a letterhead fall in the last row (finding 2). There the canvas alone cannot tell
flat from raised, and it should not pretend to: the finish row, the list (which marks a finish's parts when
its row is tapped) and pinch-zoom do. Spec fix 10.

**The "no ink" slash mark leaves the canvas.** With four marks it would be a fifth. "Finish only" is said in
the layers list by its tag (`.gloss-ltag`), as the spec already has it. Ours to rule.

### 2.2 The foil colours: proposed tokens, all from values already in the code

| Token (proposed) | Light → base → deep | Where the values come from | Fill |
|---|---|---|---|
| `--foil-gold` | `#f7d774` → `#d4af37` → `#b8860b` | The gold text style (editor.js 3995) and `#d4af37` (`src/products.js`, about ten uses, for example 1691) | Gradient at 135° |
| `--foil-silver` | `#eef1f6` → `#bfc4ca` → `#aeb4bb` | `src/products.js` 1692; `#eef1f6` is the `.gloss-tag` ground | Gradient at 135° |
| `--foil-rose` | `#fde4e1` → `#d8a08c` → `#cf8f7a` | `src/products.js` 1693; `#fde4e1` is the error tint | Gradient at 135° |
| `--foil-white` | `#ffffff` | | Flat |
| `--foil-holo` | Hard bands at 60°, 3 px each: `#fde4e1`, `#bfc4ca`, `#fff1c2`, `#bfc4ca`, `#dcf3e4`, `#bfc4ca`, `#e7ecff`, `#bfc4ca`, `#f3e8ff`, `#bfc4ca` | The five state tints already in the design system, with silver between them | Repeating bands |
| `--foil-glitter` | Silver base `#bfc4ca` with fixed grains on an 8 px tile: five white 1 px dots and four `#5b6170` 1 px dots | | Tile |
| `--card-black` | `#1d1d1d` | `src/products.js` 1073-1076 | The canvas surface only |

Notes.

- The gradients are a picture of metal, not text grounds: no text is ever set on a foil fill.
- Holographic uses **hard** bands with silver between the tints so it survives grey scale as stripes and can
  never be taken for a print gradient (which the checks forbid under a finish). The tints against silver are
  only about 1.5 : 1, so the stripes are a texture, and the name beside the disc is what tells it. That is why
  every swatch is named (1.4).
- Glitter is drawn silver-based. Whether the printer's glitter is silver, gold or other is the printer's fact
  (note 1 of the spec's section 12); the token changes, the part does not.
- Under 12 px (2.1) holographic and glitter fall back to flat silver `#bfc4ca` on the canvas; the disc in the
  row and the list keeps the texture.
- One spelling: the text style is «ذهبي» (`fx.gold`) and `names.md` says «ذهبي», but product colours say
  «دهبي» (`src/products.js`). The foil uses «ذهبي» from the names file; the mismatch in product colours is
  noted for the main chat. Spec fix 11.

### 2.3 Contrast on the four papers (WCAG, computed)

Papers: white `#ffffff`, cream `#efe6d2`, kraft `#c8a77a`, black card `#1d1d1d`.

| Colour | White | Cream | Kraft | Black card |
|---|---|---|---|---|
| Gold base `#d4af37` | 2.10 | 1.69 | 1.08 | 8.02 |
| Gold light `#f7d774` | 1.41 | 1.13 | 1.61 | 11.98 |
| Gold deep `#b8860b` | 3.25 | 2.62 | 1.44 | 5.18 |
| Silver base `#bfc4ca` | 1.76 | 1.41 | 1.29 | 9.60 |
| Silver deep `#aeb4bb` | 2.09 | 1.68 | 1.08 | 8.06 |
| Rose gold base `#d8a08c` | 2.25 | 1.81 | 1.01 | 7.49 |
| Rose gold deep `#cf8f7a` | 2.67 | 2.15 | 1.18 | 6.31 |
| White `#ffffff` | 1.00 | 1.24 | 2.27 | 16.86 |
| Holographic tints | 1.13 to 1.21 | 1.03 to 1.10 | 1.87 to 2.01 | 13.9 to 14.9 |
| **Outline `--ink-2` `#4a5160`** | **7.96** | **6.42** | **3.51** | 2.12 |
| Gloss violet `#6b2fb3` | 7.83 | 6.31 | 3.45 | 2.15 |
| Gloss lilac `#b07cf0` (dark papers) | 3.01 | 2.42 | 1.33 | **5.61** |
| Lift edge `rgba(23,26,33,.6)` | 4.55 | 4.23 | 3.35 | (white .7: 8.78) |
| No-finish hatch `rgba(70,74,82,.6)` (today) | 3.11 | **2.85** | **2.17** | |
| The same at alpha .9 (proposed on cream and kraft) | 6.70 | 5.58 | 3.38 | |

What follows.

1. **On white, cream and kraft no foil colour reaches 3 : 1 by itself.** Every foil shape and every foil disc
   carries a 1.5 px (canvas) or 1 px (disc) `--ink-2` outline. It passes on all three papers, and against each
   fill: 3.79 against gold, 4.54 against silver, 3.54 against rose gold. One outline colour for every foil:
   the earlier idea of a tinted edge per metal was dropped (the gold edge `#7a5a10` is 2.81 on kraft).
2. **On the black card every foil carries itself** (base colours 7.5 to 16.9 : 1; the deepest stop of any gradient 5.18). No outline there; `--ink-2` would be
   2.12 and is not used. The clear glosses use the lilac and white-hatch values approved in `ds-check-2.md`.
3. **White foil on white or cream** is the outline and the hatch-free white fill only: 1.00 and 1.24. The
   picture shows it honestly (it "hardly shows"), and the spec's warning says so. On kraft it is 2.27 with the
   outline carrying it; on black it is the strongest of all.
4. **The no-finish band's hatch fails on cream (2.85) and kraft (2.17)** at today's strength. Proposed: alpha
   .9 on those two papers. Cream is a letterhead paper, so this is in scope for the pictures; the value goes
   to the «editor» chat with the build.
5. Requirement 4 of the spec's section 5 (3 : 1 for the outline or the mark on every paper) is met by the
   outline on light papers, by the metal on black, and by the mark's own white disc everywhere.

### 2.4 The same thing looking the same everywhere

One `.finish-mark` and one set of fills, drawn by one script (`finish-draw.js`, section 4), in: the finish card,
the named swatch, the list, the meter rows, the check lines, the legend, the preview's chips, the cart, the
order page, the proof, the invoice, and the dashboard (the dashboard designers import the same file; say so in
their check). No page draws its own dot. The cart's foil lines use the mark, not `.qty-dot`.

### 2.5 The preview's looks (Realistic and 3D), for the shine script

`POD_GLOSS_DRAW.shine()` today draws a rim, a soft shadow and a moving band (`SHINE`, gloss-draw.js 27).
Per finish, the same parts switched on or off, so the editor's two cues carry into the preview:

| Finish | Rim and shadow | Band | Fill |
|---|---|---|---|
| Flat gloss | None | Yes (soft) | The print |
| 3D raised gloss | Yes (as approved) | Yes | The print |
| Hot foil | None; a 1 px inner dark line | Yes; the fill goes from deep to light as the band passes | The foil |
| Raised foil | Yes | The same | The foil |
| Holographic | As its foil | The bands slide with the angle | |
| Glitter | As its foil | Grains light one by one under the band | |

On the black card the clear glosses show only where the band is (the spec's rule); the band's strength there
must not pass the approved `bandAlpha: 0.7`.

---

## 3. Conflicts

### 3.1 Needing Management's yes

Each of these changes something he approved on #306, or brings back something he removed. All but the last two
are already among the spec's eleven questions; the number is the spec's.

| # | What changes | Approved on #306 | Spec's question |
|---|---|---|---|
| 1 | **The price follows use.** No option row to turn on; a finish is priced when its first part takes it | An option row with side chips (Front / Both sides), turned on first, priced by side (`.gloss-chips`, sheets g01, c01) | Q2 |
| 2 | **Matte lamination set and included for three finishes** on folders | Approved for raised gloss only | Q9 |
| 3 | **A list of finishes under the item**, folded past three, in place of the one gloss line | One line in the item's meta (`itemMeta`, `public/cart.html` 507-545) | Q10 |
| 4 | **A greyed half of the pill on the design area** under 1,000 | The pill appeared only when gloss was on | Q5 |
| 5 | **A line under the paper choices** (`black.help`). He removed a line under the papers on #306 (`owner-answers.md`). **Design-system recommendation: do not draw it and do not ask.** The toast `black.on`, the line in the pill's slot (`black.layerNote`) and `black.noInk` in the properties already say it, where she is looking | Removed | Q8 |
| 6 | **The names** and the six colour names | «لمعة بارزة 3D» only | Q1 |
| 7 | **The text style «ذهبي» next to a real gold foil.** The text-style row «شكل النص» already offers «عادي», «ذهبي» and «ثلاثي الأبعاد» (`TEXT_FX`, editor.js 3962): a printed gold gradient that looks like foil on screen and is ink on paper, beside "plain" and "3D", the very words of the finish row. Not in the spec's questions. Recommended question, yes or no: on letterheads and folders, once finishes are live, the text style «ذهبي» is renamed «تدرّج ذهبي (طباعة)» / "Gold gradient (print)" | Not covered | new |

Questions Q3, Q4, Q6, Q7 and Q11 of the spec are product decisions with no design-system side.

### 3.2 Ours to rule (said on the sheets, not asked)

| # | Ruling | Why it is ours |
|---|---|---|
| a | The tick row «اللمعة على ده» becomes the finish row, in the same two places | Same place, same job; the choice grew from two to five |
| b | The approved violet look now belongs to two glosses; raised gloss gains the lift edge | A drawing value; the approved look is kept whole |
| c | The marks: the sparkle stays for the glosses; foils get the dot; the "no ink" slash leaves the canvas | Marks are the design system's |
| d | One meter row per finish; the worst row on the design area; the meter steps aside while the finish strip is open | Layout within the approved component |
| e | The preview tab reads «التشطيبات» and gains filter chips, which are also its legend | Existing chips; less on screen, not more |
| f | `finish.chip` sits in the pill's row, not beside the meter | Fit at 360 |
| g | Greyed choices use the dashed look and a word, never 50% opacity | Existing rule (`.chip.gloss-off`), contrast |
| h | The offer to go to 1,000 is a dialog (`POD.ask`), not a toast | Existing toast rule |
| i | The foil colour is a 28 px disc inside a named card of the finish card's size (the button is the card), not a 44 px disc; "in use" is a tick on the disc | Fit at 360; the 44 px rule is for the target |
| j | The fold exists in the cart and the order page only; the proof and the invoice list every finish | She signs the proof; an invoice is a bill |
| k | Phone finish row: three columns by two rows, the colours taking the grid's place; on the card the name has its own line and the mark sits with the price | Fit at 360 (1.3) |
| l | "Remove from every part" is one icon button, not a menu | One action |

### 3.3 Conflicts inside the design system (no decision needed, to be recorded)

- `design-system.md` says the editor's strips scroll sideways (`.strip-scroll`); the spec says nothing scrolls
  sideways. Layout A keeps both: the strip does not scroll.
- The equal room above and below the product (`pillRoom()`) was approved for business cards, which are wide.
  For an A4 sheet it costs most of the screen. A build note (1.3), not a design conflict.
- `gloss.what.gradient` is called an existing key in the spec's check wording; it was not found in the code.
  Spec fix 9.

---

## 4. The 54 frames

### 4.1 Shared files (written first, by Lot A)

In `docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/`:

| File | Holds | Owner |
|---|---|---|
| `finish.css` | Every proposed part of 1.11 and the tokens of 2.2, on top of the site's own `styles.css`, `proof.css`, `quantities.css` (linked, never copied) | Lot A |
| `finish-draw.js` | The canvas looks and the mark for the four finishes and six colours on the four papers; the preview's stills | Lot A |
| `finish-data.js` | The sample data of the spec's section 9 (two designs, prices, the order), in both languages. The dashboard's biggest case is a second order in this same file (its lots send it to Lot A), not another file | Lot A |
| `fa-00-parts.html` | The parts sheet: every part of 1.11 in every state, both languages, at 360 and 1366 | Lot A |

**Order.** The dashboard's lots (`da-`, `db-`, `dc-`, frames d01 to d54) link the same three files and wait
for the mark only. Lot A writes the three shared files, the parts sheet and the two key frames (f14, f15) first. I
review those (and the grey-scale test) before Lots B, C and D start. After that no lot edits a shared file:
a lot that needs a new state asks Lot A, who adds it for everyone. No lot writes a style for a part it does not
own; lot-only layout goes in the lot's own `<prefix>.css`.

### 4.2 The four lots (no frame in two lots)

| Lot | Prefix | What it is | Frames | Count | Parts it owns |
|---|---|---|---|---|---|
| **A** | `fa-` | The look and the core of the editor | f02, f03, f04, f05, f06, f07, f09, f10, f11, f12, f13, f14, f15, f16 | 14 | Marks, canvas looks, tokens, finish card, named swatch, pill and its greyed half, the chip, the meter rows, the toast |
| **B** | `fb-` | Quantity, the list, the checks | f01, f08, f22, f23, f24, f25, f26, f27, f28, f29, f30, f43, f54 | 13 | Info rows in the sheet, the list sheet, the check lines and legend, the `POD.ask` messages, `finish.kept` |
| **C** | `fc-` | The black folder in the editor | f31, f32, f33, f34, f35, f36, f37, f38, f39, f40, f41 | 11 | The move dialog, the black canvas frames, the greyed tools, the hidden-photo tag |
| **D** | `fd-` | The preview and after the editor | f17, f18, f19, f20, f21, f42, f44, f45, f46, f47, f48, f49, f50, f51, f52, f53 | 16 | The preview legend and filter chips, the finishes block, the proof rows, the invoice rows |

14 + 13 + 11 + 16 = 54. File names: `<prefix>-<frame id>-<short name>.html`, for example
`fa-f04-finish-row.html`.

### 4.3 Must be drawn by hand, at true size (26)

f01, f04, f05, f06, f07, f08, f11, f14, f15, f17, f18, f19, f20, f22, f26, f28, f33, f34, f35, f38, f42, f44,
f47, f48, f50, f52.

These carry a new part, a new look or the fit question. f14 and f15 (the key) decide whether the whole idea
works and are drawn first. **f14 should show all four papers** (white, cream, kraft, black card), not white and
cream only: kraft and black are where the outline and the mark are tested. Spec fix 13.

### 4.4 Strips (several states on one sheet)

| Sheet | Frames | Lot |
|---|---|---|
| Print layer and the empty Finishes layer, and the Print layer with finishes | f02 + f03 + f16 | A |
| Choosing: the row, the colours, the first foil applied | f04 + f05 + f06 (one sheet, three phones, each drawn in full) | A |
| Under 1,000: the sheet, the message, after the button | f22 + f23 + f24 | B |
| Lowering with finishes, and after | f26 + f27 | B |
| The black swatch greyed, and the design before the move | f31 + f32 | C |
| The row on black, and a clear gloss on black | f35 + f36 | C |
| The refused photo and hidden photo, and back to white | f37 + f41 | C |

As crops (the changed region and enough round it to place it): f13, f21, f29, f30, f43, f54. Long pages (f47,
f48, f49, f52, f53) also come as crops of at most 360 × 780, as the spec says.

### 4.5 Twins made by script from the Arabic or 360 frame, then checked by eye

f09, f10, f12, f25, f39, f40, f45, f46, f49, f51, f53. The script swaps language and width; the designer
checks wrapping, the price runs and mirroring. f19 (3D, the biggest case, English, desk) is not a twin: it is
drawn.

With the strips: about 44 sheets in place of 54 separate pictures.

---

## 5. Fixes to the spec before drawing (for the UX designer)

1. **4.3, the phone finish row.** A grid of two columns by three rows with the swatches under it does not fit
   (about 274 px; the letterhead is left about 60 px). Change to: three columns by two rows in `#el-strip`; a
   foil's colours take the grid's place at the same height, with a back link «‹ التشطيبات» (needs a key) and
   the title naming the foil and its price per colour. Say that the meter leaves the design area while this
   strip is open.
2. **4.3 and 4.5, "nothing scrolls sideways".** Keep it for the finish row (fix 1 makes it true). Say that the
   rule is for this row and the preview chips; the editor's other strips scroll sideways today.
3. **4.1, the row in the sheet.** The four finishes are information rows, not chips: no border, not tappable,
   in both states. Under 1,000 the price gives place to the tag «من ١٬٠٠٠»; drop "tapping a greyed row shows
   the reason" (the reason is already on screen under the rows).
4. **4.1, 4.2, 4.6, the offer to go to 1,000** (from the greyed half, and from the greyed black swatch): a
   dialog (`POD.ask`) with the reason, the button `finish.minGo.*` and a "not now" button, not a "message with
   a button". It needs a key for the second button (or reuse the existing cancel word) and a title.
5. **4.4, "row menu".** One icon button per row (`aria-label`: `finish.removeAll` + the finish's name).
6. **6.1, the meter on desk.** The worst row only, sticky at the top of the panel; all rows in the check
   section. On a folder say how the two panels are shown: one row per finish with the worse panel named, not
   two rows per finish.
7. **4.5, the tab «التشطيبات».** Drop "The legend" there: the filter chips (mark + name) are the legend.
8. **4.2 and 4.6, a part waiting for its finish.** Say "the stop outline (as any problem part)", not "a dashed
   outline": no second dashed style.
9. **Wording keys.** Add: a short `finish.inUse.short` («مستخدم» / "In use") for the finish card (the full
   sentence stays the accessible name); one line under the colours saying what the tick on a colour means; a short tag for `finish.only` in the layers list («تشطيب بس» /
   "Finish only"); the back link of fix 1; the dialog words of fix 4. Check `gloss.what.gradient`: it is not in
   the code today, so it is a new key, not an existing one.
10. **Section 5, requirements 1 and 2.** Add the size floor: under 12 px on screen a part shows the outline and
    a flat fill only, and under 28 px no mark. Flat against raised is then told by the row, the list and
    zooming in, and the spec should name the layers list as the 44 px way to pick a small part (a 7 px word is
    not a touch target). Change requirement 1's "a foil's mark carries its colour as a dot with a dark ring" to
    "the foil's mark is the dot" (the mark is the dot; there is no second dot beside it), and section 5's
    "a different hatch" for raised gloss to "a lift edge".
11. **Text styles against finishes.** Say what happens to the text style of a part that takes a foil (the spec
    says effects go off on black; on white papers a foil also replaces the fill, so the style has nothing to
    show). And one spelling: «ذهبي» everywhere (the names file); note the product colours' «دهبي» for the main
    chat.
12. **4.7, the fold.** Only in the cart and the order page. The proof and the invoice list every finish.
13. **Frame f14.** All four papers (white, cream, kraft, black card), and the legend entry for the no-finish
    band on cream and kraft.
14. **4.6, the AI picture tool.** Phone: the row in the "more" list, greyed with the tag. Desk: the tool
    button greyed, the word in its tooltip and name. The spec says "greyed with `black.tag`" for both.
15. **4.3, "each a 44 px swatch with its name under it and its price state".** The colour is a 28 px disc in
    a named card the size of a finish card (109 × 56 px on a phone), three by two. Its price state does not
    fit as a third line: the price is said once in the grid's title, and "in use" is a tick on the disc
    (with the full sentence as its accessible name).
16. **4.2, the chip `finish.chip`.** It sits in the pill's row at the far end, not "beside the meter".
17. **8.2, `finish.perColour` on the finish card.** "+EGP 1,100 per colour" is 124 px at 12 px; the card has
    97 (77 beside the mark). The Arabic fits (89 with the mark). Either the price alone on the card in both
    languages, with "per colour" said in the colours' title and in the accessible name, or a shorter English.
    Test the 5,000-sheet prices the same way: "+EGP 17,000" must fit 77 px.

---

## 6. For `design-system.md` after approval (not written there in this pass)

To add once the pictures are approved and built: the six foil tokens and `--card-black`; `.finish-mark`,
`.finish-opt`, `.foil-sw`, `.finish-row`, `.finish-lines`, `.pv-legend`, `dialog.move-ask`, the greyed `.side-tab`;
the rule "a finish is always named by its mark, drawn by one script"; the rule "the offer of an action that
changes the order is a dialog, never a toast". Known gaps to record now: the line numbers in `design-system.md`
have drifted; `.cart-item .meta` is `--ink-3`; the red, green and blue canvas lines fail on kraft; the
no-finish hatch fails on cream and kraft; `.swatch` border is 1.61 : 1 on white.
