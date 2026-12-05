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
| Under 1,000 | The same rows; the price is replaced by `.gloss-tag` «من ١٬٠٠٠». Reason: `.gloss-why` (13 px `--ink-2`). Button: `.btn`, full width | styles.css 2534, 2552 | Never struck through (that is "sold out", styles.css 1554-1559). Reason text in `--ink-2` (`--ink-3` is `#646b7a` since 4 Dec, 5.35 : 1 on white, so it passes too; `--ink-2` stays the rule for reasons). |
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
| Marks and lines on black | The dark-paper values approved in `ds-check-2.md`: lilac `#b07cf0` for the clear-gloss outline **and hatch** (5.61 : 1 on the card) over the tint `rgba(176,124,240,.35)`; white at .8 for the no-finish hatch only; fold band `#e3e6ec` at full strength (13.5 : 1), as today's code (corrected 5 Dec, review A1 and A7) | The code already switches on `luminance < 0.3` (editor.js 1067, 5511). |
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
| Cart | `.cart-item` with `.meta` (13 px) then `.finish-lines` | styles.css 270-275; `public/cart.html` 507-545 | The `.meta` line is `--ink-3` (`#646b7a` since 4 Dec, 5.35 : 1: passes). The block's own text is `--ink-2`. |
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
| **Metal** (the print does not show) | Hot foil «بصمة فويل»: solid foil fill, outline, a pressed-in shade at the top and left | Raised foil «فويل بارز»: solid foil fill, outline, a light rim **plus the lift edge** |

- **The fill says the material.** Clear: `GLOSS_LOOK` exactly as approved (editor.js 5192; gloss-draw.js 24):
  tint `rgba(107,47,179,.16)`, hatch at 45° in `#6b2fb3`, line 1.5 px every 5.5 px, outline 1.5 px, white halo
  2.5 px at .95. Metal: the foil's fill (2.2), opaque.
- **The edge says the height.** Flat: nothing more. Raised: the **lift edge**, the shape's own outline drawn
  once more 2 px to the right and 2 px down, under the shape, in `rgba(23,26,33,.6)` (`--ink` at 60%); on the
  black card in `rgba(255,255,255,.35)` (corrected 5 Dec, review A2: at .7 it merged with the metal). It is on the same side as the approved shine's shadow (rim at −1, −1
  and shadow at +1, +1 in `gloss-draw.js` 199-233), so the editor and the preview agree. The canvas never
  mirrors, so the lift is at the lower right in Arabic and in English.
- Hot foil's pressed-in shade (corrected 5 Dec, review A9): on light papers a 1 px line just inside the **top and
  left** edges only, `rgba(23,26,33,.35)`; on the black card nothing (the solid metal is the look). Raised foil's
  rim is the same 1 px band in light, `rgba(255,255,255,.9)` (the approved `SHINE.rim`): light when raised, dark
  when pressed in.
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
| Lift edge `rgba(23,26,33,.6)` | 4.55 | 4.23 | 3.35 | (white .35: 3.21) |
| No-finish hatch `rgba(70,74,82,.6)` (today) | 3.11 | **2.85** | **2.17** | |
| The same at alpha .9 (proposed on cream and kraft) | 6.70 | 5.58 | 3.38 | |

What follows.

1. **On white, cream and kraft no foil colour reaches 3 : 1 by itself.** Every foil shape and every foil disc
   carries a 1.5 px (canvas) or 1 px (disc) `--ink-2` outline. It passes on all three papers, and against each
   fill: 3.79 against gold, 4.54 against silver, 3.54 against rose gold. One outline colour for every foil:
   the earlier idea of a tinted edge per metal was dropped (the gold edge `#7a5a10` is 2.81 on kraft).
2. **On the black card every foil carries itself** (base colours 7.5 to 16.9 : 1; the deepest stop of any gradient 5.18). No outline there; `--ink-2` would be
   2.12 and is not used. The clear glosses use the lilac outline and hatch approved in `ds-check-2.md`.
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
| Hot foil | None; on light papers the 1 px shade inside the top and left edges | Yes; the fill goes from deep to light as the band passes | The foil |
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
have drifted; the red, green and blue canvas lines fail on kraft; the no-finish hatch fails on cream and kraft;
`.swatch` border is 1.61 : 1 on white; the dashed border of `.chip.gloss-off` is `--line` (1.25 : 1 on white).

---

## 7. Review of the shared look (Lot A step 1)

5 Dec 2026. Reviewed: `mock/finish.css`, `finish-draw.js`, `finish-data.js`, `finish-words.js`, `finish-art.js`,
`finish-parts.js`, `notes-fa.md`, and the pictures `img/fa-00-parts-*`, `f14-*`, `f15-*`. Against sections 1 and 2
above, `rulings.md` 1 to 16, and the approved #306 look (`2026-12-05-raised-gloss/ds-check-2.md` and
`ds-consistency-2.md`).

**How.** The files were read. The parts sheet was opened in Chromium (Playwright) at 360 in Arabic and English
and measured (sizes, colours, targets, roles). Every colour pair was computed (WCAG). The questions about hot
foil and the lift on black were tried in a scratch copy of `finish-draw.js` (outside the repository; the mock
files were not touched) and looked at in colour and in grey scale: `img/ds-review-hotfoil-lift.png` shows today's
drawing beside the proposed one. The preview look (`still()`), which no picture of the designer's shows yet, was
drawn the same way and looked at. **Not done:** Safari and Firefox; the dashboard's use of the files; Context7
(proxy 403), so nothing was checked against library documentation.

### 7.1 Verdict: use after fixes

The parts, the tokens, the names and the two cues are right and can be built on. **Three fixes change the
drawing and must go in before Lots B, C, D and the dashboard shoot anything**, because every one of their
pictures carries it: F1 (hot foil), F2 (the lift on the black card), F3 (the same two in the preview look). They
are a few lines in one file. The rest (F4 to F12) are small and can ride with step 2. After F1 to F3 Lot A
re-shoots f14 and f15; I look at those two again, not the whole set.

Two of the three are my own check's values, which the designer followed faithfully: the pressed-in line and the
lift colour on black were wrong in section 2.1. They are corrected there now.

What passed, measured:

| Thing | Result |
|---|---|
| Tokens | `--foil-gold`, `--foil-silver`, `--foil-rose`, `--foil-white`, `--foil-holo`, `--foil-glitter`, `--card-black`: the values of section 2.2, the same in the CSS and the script (the shoot checks it) |
| Names | Prefix `finish-` and `foil-`; no `fin-`. None of the new classes or custom properties exists in `public/css` or the pages (`.is-open`, `.on-dark`, `.on-black` exist only joined to other classes: no clash) |
| Size tiers | 28 px and more: full look and mark; 12 to 27: full look; under 12: outline and flat fill, 1 px lift. As section 2.1 |
| Clear gloss, light papers | Today's numbers unchanged (`#6b2fb3`, tint .16, hatch 1.5 / 5.5 at 45°, outline 1.5, halo 2.5 at .95) |
| Fit at 360 | No sideways scroll in either language; no name, price or tag cut; cards 109.3 × 56 px |
| Targets | Every control 44 px or more (cards 109 × 56, back link 44, fold button 44, bin 44 × 44, chip 44, pill halves 44, dialog buttons 152 × 48) |
| Text | 12 px or more everywhere; weights 400 and 700 only |
| Direction | Logical properties, except F8; the mark and the canvas do not mirror; prices at the line's end |
| Contrast, text | `--ink` and `--ink-2` on white and on `#f3f4f6`: 7.2 or more. Tags `#2b3140` on `#eef1f6`: 11.48. Links `--accent` on white: 5.01 |
| Contrast, signs | Dashed `--ink-3` line of a greyed card: 5.35 on white, 4.86 on its own ground. Mark rings: 7.8 and 8.0. Lift on white: 4.55. Disc ring `--ink-3`: 5.35. Lilac on the card: 5.61. No-finish hatch: 3.11 white, 5.58 cream, 3.38 kraft, 11.15 black |
| Roles | Radio groups named; every card's name carries its price state; "in use" is in the swatch's name; marks are `aria-hidden` |
| Rulings 1 to 16 | 2 (prefix), 3 (one mark, no page's own dot), 4 (orders #1042 and #1047 in one file), 6 (`black.help` in no part), 11 (`fx.gold.print`), 12 (samples marked on the sheet, not inside a screen), 13 to 16 («عادي» greyed on black with hot foil chosen; gold preselected in the move dialog; photos "hidden"): met |
| Wording rules | No "supplier" for a printer or workshop, no plain «خامات», no team offer, no days line in the data, words or parts |

### 7.2 Answers to the designer's eleven points

**A1. Clear gloss on the black card: the lilac stands. Accept.** `#b07cf0` outline and hatch over
`rgba(176,124,240,.35)`, with the white halo, is what Management approved on #306 (`ds-check-2.md` section 1).
My row in 1.7 said "white at .8 for the hatch" and meant the no-finish hatch; it read as the gloss hatch. Row
corrected. White .8 is the no-finish band only.

**A2. Raised clear gloss on black, "the lift is the halo once more, shifted": accept the construction, change
the colour (F2).** The halo is the outermost edge there, so the lift has to come from it. But at
`rgba(255,255,255,.7)` (my value) the lift is `#bbbbbb`: 1.75 : 1 against the halo, and against a foil it is
worse: 1.09 against silver, 1.10 against gold. It passes against the card (8.78) and fails against the very
shape it belongs to, so in grey scale a raised silver word on black is only a fatter word. Rule: **on the black
card the lift is `rgba(255,255,255,.35)`** (`#6c6c6c`): 3.21 : 1 on the card, 4.77 against the halo, 2.99
against silver, 2.50 against gold. It reads as a hard grey shadow, the same idea as on light papers. .35 is the
floor: anything dimmer drops under 3 : 1 on the card. One rule for raised gloss and raised foil.

**A3. The mark as one CSS-drawn `<i>`: accept.** It takes the tokens, prints (`print-color-adjust`), has no ids
to clash, and the reason for `<i>` is real (`.layers li span`, styles.css 253, stretches a span). The site's
rules on a bare `i` are all scoped (`.laser-swatch i`, `.ed-saved i`, `.send-panel .sc-g i`): none reaches it.
Two conditions: it stays `aria-hidden` with the name beside it, always (met); and F7 (forced colours).

**A4. A greyed card with a reason; the tag alone on the second line; the row grows to 65 px: accept, with one
request to the UX designer.** Never clip and never shrink the text, so growing is the right fallback, and the
grid keeps the row's cards the same height (measured 64.8 px, in both languages). Leaving the mark out of a
greyed card is right: tag (87 px) and mark do not fit 97 px, and the name is there. But on a black folder
«عادي» is greyed **every** time the row opens, so there this is the normal state, not a rare one. A tag that fits
one line keeps the row at 56: at most 85 px of text at 12 px («مش على الأسود» / "Not on black" would do; the
words are the UX designer's). The paper tag («مش مع كرافت») already fits one line. The slot name `{finish}`
holding a paper's name is the UX designer's to fix with a key of its own.

**A5. The legend's band swatch on cream, kraft and black (`.lg.lg-nogloss.on-tint`, `.on-dark`): accept.** It is
a variant of today's `.lg-nogloss` (styles.css 2620) that shows the band as it is on her paper: the paper's
colour inline from the product (as every swatch gets its colour), hatch .9 on cream and kraft, white .8 on
black, a 1 px `--card-black` edge so the black swatch has an edge on the white page. Added to the list of
proposed parts (1.11, row 8 b). Folder frames also need today's `.lg.lg-fold` entry for the spine band.

**A6. The tick on a colour in use, a dark badge (`--ink`) with a white tick and a 1 px white ring: accept.** It
is the better of the two readings: it shows on every disc (white, silver, gold) and on a greyed card. 12 px,
tick 17.4 : 1 on the badge. It sits at the inline end and mirrors, which is right (it is interface, not a
picture of the product). The full sentence is in the accessible name (measured: «فضي, مستخدم، من غير زيادة»).

**A7. The folder's spine band as today's fold band; a light bar on black: accept.** Today's code draws `#e3e6ec`
at full strength with the dash-dot fold lines (`editor.js` 5522), and section 1.1 says "as built". My ".85" in
1.7 was an old number; corrected. On black the bar is 13.5 : 1 and is the brightest thing on the canvas,
brighter than her foils. It is a guide and leaves in the preview. It is first seen whole in f38: if it is too
heavy there, the question comes back to me before anyone changes it.

**A8. Three more shared files: fine as shared, and all Lot A's (customer's side).** They are exactly what ruling
5 is for: one copy of the words, the two designs and the markup. Ownership:

| File | Owner | Who may change it |
|---|---|---|
| `finish-words.js` | Lot A owns the generator; **the words are the UX designer's** | Never typed by hand. A wording change goes into the spec, then Lot A runs `fa-words-build.js` |
| `finish-art.js`, `finish-parts.js` | Lot A | Lot A only; others ask |
| `finish-data.js` | Lot A | Lot A only; the dashboard sends its order #1047 to Lot A |
| `fa-fonts.css` | Lot A | Every lot may link it as it is (the site's font by relative path) |

The chief of staff should add the three names to ruling 5 so nobody reads it as "three files only".

**A9. Hot foil: yes, there is a better cue (F1).** The fault is mine: a line 1.5 px *inside* the edge, all the
way round, is a second contour, so thin letters look double-lined, and on black (no outline) the dark line eats
the letter. Tried four ways (`img/ds-review-hotfoil-lift.png`): today's; nothing; a shade on one side; a shade
and a light on opposite sides. The rule, inside the two-cue rule:

- **Hot foil is the foil's fill to its edge.** On light papers: the 1.5 px `--ink-2` outline every foil has,
  and **one** 1 px shade just inside the **top and left** edges only, `rgba(23,26,33,.35)`. It is the very band
  raised foil's rim uses (the shape minus itself moved 1 px right and down), dark where the rim is light: lit
  from the top left, a pressed-in shape is shaded inside its top-left edge and a raised one is lit there.
- **On the black card: the fill alone. No shade, no line.** A dark line on a black card cannot show; it only
  thins the letter. Solid metal on black is the strongest look on the sheet, and hot foil is what every word on
  a black folder gets.
- Under 12 px: flat fill, no shade (as now).
- Against raised foil in grey scale: raised has the lift outside the lower right (and the light rim); hot foil
  has nothing outside. That is the same difference that tells flat gloss from raised gloss, which the designer
  found readable from 12 px.

The shade-and-light version was rejected: on black its light edge is mistaken for the raised lift.

**A10. Under 12 px: the tier is honest and stays; "must show well" is not met by the fit-size phone canvas
alone, and the pictures must say so.** At 10 px a word cannot carry a hatch, a rim and a lift; drawing them
would be noise. What the canvas shows at fit size is where a finish is and whether it is gloss or metal (and
gold or rose gold); it cannot show flat from raised, nor silver from holographic from glitter.

What the editor offers today, nothing invented:

| Today | Where | Enough? |
|---|---|---|
| Pinch to zoom, up to 800% | `editor.js` 3035-3077; `setZoom` 801 | At 200% the name is 20 px (full look); at 300% it has its mark. But two fingers only, and nothing on screen says so |
| Zoom buttons (− + fit) | `.zoom-group`, styles.css 350-354 | Desk only: hidden on a phone's design area (styles.css 1795) |
| "Zoom to the print area" in the ⋯ menu | `editor.html` 94; `zoomToPrint`, `editor.js` 833 | No use here: a letterhead's print area is the whole sheet |
| The close-up while a part is chosen | The lantern only: `syncPlaque`, `editor.js` 851-864, made because "the name was about 12 px tall" | The nearest precedent: the same problem, already solved once |
| The finish row, the list, the layers list | Sections 1.3 and 1.5 | They **name** a part's finish; they do not show it |
| The preview: Realistic, 3D, the «التشطيبات» tab; the proof's views | Section 1.9 | Shows the look, but the letterhead is about 219 × 310 px there too |

So on a phone "shows well" rests on zooming, and there is no one-finger way to zoom and no hint. **Questions for
the UX designer** (a behaviour, so theirs, then Management's on the sheet):

1. On the Finishes layer on a phone, when a part is chosen and the finish row is open, should the design come
   close up on that part, as the lantern's plaque does today (at most 300%, back to the whole sheet when
   nothing is chosen), so the part she is deciding on is drawn in its full look?
2. Does the Finishes layer on a phone need a one-finger zoom (today's `.zoom-group` buttons, which a phone
   hides), since pinch has no single-finger equal?

**For the pictures now (Lot A, step 2):** f07 and f15 show the phone at fit size **and** the same letterhead at
300% beside it (pinch, today's feature), captioned as such. Without the second picture the sheet undersells the
look; without the first it oversells it.

**A11. Silver, holographic and glitter the same under 12 px: accept.** 3 px bands and 1 px grains on a 2 px
stroke are noise, and a pale flat tone in their place would be a difference of colour alone at about 1.1 : 1.
The name tells them (finish row, list, legend, cart), the 28 px disc and the mark keep the texture, and zoom
brings it back on the canvas. Condition: nowhere is a holographic or glitter part identified by the canvas
alone; the list's row is always one tap away. (It is so in the spec.)

### 7.3 Fixes, with file and line

Must go in before the other lots and the dashboard build on the files:

| # | File and line | Now | Change to |
|---|---|---|---|
| **F1** | `mock/finish-draw.js` 353-356 (the `else` of `if (p.raised)` in `paint()`) | `ring = minus(eroded(ink, …, pressIn), eroded(ink, …, pressIn + pressLine))`, filled `pressDark` or `press` | `if (!dark) x.drawImage(filled(minus(ink, shifted(ink, w, h, k, 1, 1), w, h, k), w, h, k, LOOK.press), 0, 0, w, h);` and nothing on black. Line 41: drop `pressDark`, `pressIn`, `pressLine`; keep `press: 'rgba(23,26,33,.35)'` |
| **F2** | `mock/finish-draw.js` 39; `mock/finish.css` 55 | `liftDark: 'rgba(255,255,255,.7)'`; `.finish-mark.on-black { --finish-lift: rgba(255, 255, 255, .7); }` | `.35` in both. (Lines 312, 319 and 243 then follow by themselves.) |
| **F3** | `mock/finish-draw.js` 394 (`still()`, hot foil) | a 1 px ring all round, `pressDark` on black | The same rule as F1: the top-left band on light papers, nothing on black |

Small, with step 2:

| # | File and line | What | Change to |
|---|---|---|---|
| F4 | `mock/finish-draw.js` 48 | `bandAlphaDark: 0.55`, citing `ds-check-2.md` | `0.70`: the .55 cap was withdrawn on #306 as too faint (`ds-consistency-2.md` row 7). .70 is the ceiling (section 2.5) |
| F5 | `mock/finish-draw.js`, `still()`; for Lot D | Flat gloss on the black card is **invisible** when `light` is null (seen in my render) | Realistic is always drawn with the band at rest (`light: SHINE.bandAt`), never null. Whether flat gloss on black also needs a faint body is decided on f42's first picture, by me, before the value is fixed. **`still()` is not approved by this review**: no picture of the designer's shows it yet |
| F6 | `mock/finish.css` 33 and 43 | `#6b2fb3` typed twice | One custom property at the top, proposed `--finish-gloss: #6b2fb3`, used by both. (Not `--tone-review-ink`, styles.css 37: same value, another meaning.) |
| F7 | `mock/finish.css` after 39 | In forced-colours mode the mark, the discs and the tick lose their fills | `.finish-mark, .finish-mark::before, .foil-sw .fs-disc, .fs-disc::after, .foil-disc { forced-color-adjust: none; }` (pictures of the product) |
| F8 | `mock/finish.css` 134-135 | `.finish-bin` margin by side, then a `[dir="rtl"]` twin | `margin-block: -4px; margin-inline: 0 -6px;` and drop line 135. Note: inside `.layers li` the bin's colour is `--ink-3`, from `.layers li button` (styles.css 254), not the `--ink-2` written here; 5.35 : 1, fine, but line 134's colour is dead there |
| F9 | `mock/finish-parts.js` 107 | The block's heading typed as a pair | The key `finish.words` from `finish-words.js` |
| F10 | `mock/finish-parts.js` 52-55 | The delete card sits inside `role="radiogroup"` | Outside the group's element (section 1.3: "outside the radio group"), same grid by a wrapper |
| F11 | `mock/fa-shoot.js` 40 | The check compares the foil tokens only | Also `--finish-lift` against `LOOK.lift` and `LOOK.liftDark`, and `--finish-gloss` against `LOOK.violet` |
| F12 | `mock/fa-key.js` 15 and 55 (Lot A's own) | "Rawafed" fills its tile edge to edge; the halo and the lift are cut at the edge | English, 360: one column for this section (or a 6 px inset): the look must not touch the tile |

For the build files, not the mock (noted so they are not lost): the radios are all tab stops (one stop and
arrows in the build); `.finish-more` needs `aria-controls`; a colour greyed by the limit needs its reason in
its name; `.finish-opts` could take `repeat(auto-fill, minmax(100px, 1fr))` so the columns follow the panel's
width (three in the phone strip, two in the 300 px dock) without the 821 px rule, which guesses at widths
between 821 and 1199.

### 7.4 Rules this review adds to sections 1 and 2

1. **A foil named without a colour shows the gold dot** (the finish card and the product sheet's row before any
   colour is in use); once a colour is in use the mark shows that colour (the first in the names file's order).
2. **A greyed card's dashed line is `--ink-3`**, as `.swatch.gloss-off`, not `--line` as `.chip.gloss-off` has
   today (1.25 : 1): the dashed line is the sign, so it has to be seen.
3. **A card may grow, never clip**: a row of cards takes the height of its tallest card.
4. **1.11, row 8 b (proposed):** `.lg.lg-nogloss.on-tint` and `.on-dark`, the legend's band swatch on the
   paper. States: white (today's), cream and kraft, black. Does not mirror. No dark mode.

### 7.5 Corrections made to this check in the same pass

| Where | Was | Now |
|---|---|---|
| 1.7, marks on black | "white at .8 for the hatch"; fold band ".85" | Lilac outline and hatch; white .8 for the no-finish hatch only; fold band at full strength |
| 2.1, the lift on black | `rgba(255,255,255,.7)` | `rgba(255,255,255,.35)` |
| 2.1 and 2.5, hot foil | A 1 px line 1.5 px inside the outline, all round | A 1 px shade inside the top and left edges on light papers; nothing on black |
| 2.3, table | "white .7: 8.78" | "white .35: 3.21" |
| 1.2, 1.10, section 6 | `--ink-3` as 3.81 : 1 | `--ink-3` is `#646b7a` since 4 Dec (#258): 5.35 : 1 on white. The cart's `.meta` line is no longer a gap |

### 7.6 For the UX designer (from this review)

1. A shorter `black.tag` for the card: one line, at most 85 px at 12 px (A4).
2. A key of its own for a card greyed by the paper (today `finish.tag.not` is used with a paper's name in a slot
   named `{finish}`).
3. The two zoom questions of A10.
4. The designer's note 16: a used finish's row in the product sheet reads «مستخدم، من غير زيادة» beside its real
   price; the two contradict each other on one line.


### 7.7 Second look after the fixes (5 Dec 2026)

**Verdict: the shared look is approved for the lots.** F1 to F12 and ruling 19 are in as asked. Nothing left
blocks Lots B, C, D or the dashboard. Four small things remain (7.7.5); none changes a picture already shot,
except one 11 px tag on Lot A's own key sheet.

Looked at: `img/f14-ar-360-1-four`, `-2-colours`, `-3-sizes`, `-4-legend` and the English four,
`img/f15-ar-360-colour` and `-grey`, `img/fa-00-parts-ar-360`; the shared files as they stood at 17:58
(`finish-draw.js` 17:49, `finish.css` and `finish-parts.js` 17:58). I also drew the four finishes myself from
the real `mock/finish-draw.js` (opened by `file://` in a scratch page, nothing in `mock/` touched) at exactly
28 px and 12 px, on the four papers, in colour and grey scale, at three device pixels and at one:
`img/ds-second-look-pairs.png`. The preview look, drawn the same way: `img/ds-second-look-preview.png`.

#### 7.7.1 The three blocking fixes

| Fix | In the file | As drawn |
|---|---|---|
| F1, hot foil | `finish-draw.js` 43 (`press: 'rgba(23,26,33,.35)'`; `pressDark`, `pressIn`, `pressLine` and `eroded()` gone) and 345-351: one 1 px shade inside the top and left edges on light papers, nothing on the black card | **Right.** Solid metal on all four papers; no double line in the letters; on black it is the fill alone and reads as stamped foil, not as an outline |
| F2, the lift on black | `finish-draw.js` 40 (`liftDark: 'rgba(255,255,255,.35)'`), `finish.css` 58 (the mark's `--finish-lift` on black), and the shoot now checks one against the other (`fa-shoot.js` 42-45) | **Right.** A hard grey edge to the right and below: 3.22 : 1 on the card, 2.99 against silver, 2.49 gold, 2.33 rose gold, 4.75 against the gloss halo. It no longer melts into the metal |
| F3, the preview rule | `finish-draw.js` 392: `still()` draws hot foil by the same rule (shade on light papers, nothing on black) | **Right in the file and in my render.** No picture of Lot A shows the preview yet, so this is checked in code and in `ds-second-look-preview.png` only. `still()` as a whole stays **not approved** until f42 (ruling 20); see 7.7.5, point 3 |

#### 7.7.2 Do the pairs differ, at 28 px and at 12 px, in colour and in grey scale?

**Yes, on all four papers, at both sizes, in colour and in grey scale**, for words and for plain bars.

| Pair | What tells them apart | Weakest case |
|---|---|---|
| Flat gloss against raised gloss | The lift edge only (the fill is the same violet hatch, as it should be: same material) | A word at 12 px on the black card: the halo is the outermost edge there, so the lift is a grey crescent outside a white line. It still reads at one device pixel. Kept as it is |
| Hot foil against raised foil | The lift edge, and inside the shape a light rim (raised) against a shade (hot) at the top and left | Hot foil against raised foil in rose gold on the black card (lift 2.33 : 1 against the metal): the edge is told from the card (3.22 : 1), not from the metal. Reads in the pictures |
| Clear gloss against foil | Hatch against solid fill; in grey scale dark hatch against a light fill on the light papers, and striped against plain on black | None |

Under 12 px (the third tier) flat and raised differ by a 1 px edge only, as section 2.1 says: the row and the list
name the finish there. In `f15-ar-360-grey` the phone at fit size shows exactly that (the 10 px name is a
smudge), and the same letterhead at 300% shows the logo and the name in their full look, with the logo's mark.
That is what ruling 19 asked the picture to say.

#### 7.7.3 F4 to F12

All as asked.

| Fix | Where it is now | Result |
|---|---|---|
| F4 | `finish-draw.js` 51, `bandAlphaDark: 0.7` | Done |
| F5 | `finish-draw.js` 374: with `light` left out the band rests at `SHINE.bandAt` (0.58); never drawn without it | Done. Not approved with it (ruling 20) |
| F6 | `finish.css` 20, `--finish-gloss: #6b2fb3`; the mark's ring and star use it (34, 46); `--tone-review-ink` is named in a comment only | Done |
| F7 | `finish.css` 42, `forced-color-adjust: none` on the mark, its drawing and the discs | Done |
| F8 | `finish.css` 142: `margin-block: -4px; margin-inline: 0 -6px;`, no right-to-left twin. The one `[dir="rtl"]` rule left (68) turns the back arrow, which is right | Done. The bin's colour computes to `--ink-3` (5.35 : 1) through `.layers li button`, as noted |
| F9 | `finish-parts.js` 121: the heading comes from `finish.words` | Done |
| F10 | `finish-parts.js` 66 and `finish.css` 90-94: the delete card is outside the group; the four finishes are in `.finish-group` | Done, with the note of 7.7.4 for the build |
| F11 | `fa-shoot.js` 42-45: `--finish-lift` (both papers) and `--finish-gloss` checked against the script's numbers | Done |
| F12 | `fa-key.js` 56 and `fa.css` 24: the English first section is one 344 px column | Done; no mark touches a neighbour |

Measured again on the parts sheet, both languages, 360 wide: 40 finish cards, all 109.3 x 56 px, none taller,
no text cut; swatch cards 56 px; nothing under 44 px; no text under 12 px; weights 400 and 700 only; 13 radio
groups, all named; marks `aria-hidden`; no sideways scroll; no console error. Lot A's open point 4 ("+EGP 17,000"
on a card), measured: the price line with its mark is 92.7 px of the 97.3 px inside the card in English and 73.6
px in Arabic. It fits on one line.

#### 7.7.4 Lot A's open point 1: `display: contents` on the radio group

**The build gives the group a box of its own. It does not carry `display: contents` on the element that has
`role="radiogroup"`.**

Why: an element with `display: contents` has no box, and browsers have more than once dropped such elements, or
their role, from what a screen reader is told. The reports I found (WebKit's bug list and an accessibility
writer's tests, 2022 to 2024) say Chrome and Firefox are sound today and that Safari was the one that kept
breaking, with a 2024 report of exactly this case on the iPhone: content not read when the element has both a
role and `display: contents`. I found no statement that it is closed. Most of our customers are on phones. The
group's role and name («تشطيب «…»», four choices) are the only thing that element is for, so it should not rest
on this. (Context7 was unreachable, proxy 403; this comes from a web search, not from documentation. Not tested
by me on an iPhone.)

What the build file carries instead (three rules; the page looks the same):

```css
/* the four finishes: a real box that repeats the parent's columns, laid over the parent's first row */
.finish-opts > .finish-group { display: grid; grid-template-columns: inherit; gap: inherit; grid-column: 1 / -1; grid-row: 1; min-width: 0; }
.finish-opts > .finish-group > :first-child { grid-column-start: 2; }   /* the first cell is the delete card's */
.finish-opts > .finish-opt.is-delete { grid-column: 1; grid-row: 1; align-self: start; position: relative; z-index: 1; }
```

Tried in a scratch page against the mock's own markup and CSS: every card lands on the same pixel as with
`display: contents`, at 360 in Arabic and in English (three columns) and at 1366 (two columns); the delete card
still takes the tap (it is raised above the group's empty first cell); Chromium reports a button «حذف» and then a
named radio group of four. The order in the page stays delete, then the group, so Tab reaches them in the order
they are seen. One limit: if a card in the first row grows (a tag that wraps), the delete card stays 56 px.

For the mock: nothing to shoot again. Lot A may leave `finish.css` 94 as it is and change the comment at 90-93
to point here, or put the three rules in; the pictures do not change either way. The build file's line: "the
radio group has its own box (ds-check-customer 7.7.4); test with VoiceOver on an iPhone and TalkBack on Android
that the group is announced with its name and '1 of 4'."

#### 7.7.5 What is left (none blocking)

| # | File and line | What | What it should be |
|---|---|---|---|
| 1 | `mock/finish.css` 90-94 | `display: contents` on the radio group | The build note of 7.7.4; the mock may stay |
| 2 | `mock/fa.css` 34 | The tag inside a sample tile on the key («مش على الكارت الأسود», f14 section 3) is 11 px | 12 px, as every text the owner sees. With the new `black.tag` it takes two lines of the 80 px tile and still fits. On Lot A's next shoot |
| 3 | `mock/finish-draw.js` 368-445, `still()`; for Lot D's f42 | Two things to look at on the first preview picture, both seen in `ds-second-look-preview.png`: (a) flat gloss on the black card shows only where the band crosses it, so on a whole folder a glossed part away from the band is invisible in Realistic; (b) hot foil in gold or rose gold on kraft has no outline in the preview and the metal is almost the paper's tone (1.08 : 1 and 1.01 : 1): the word holds only by its 1 px shade and the band | Decided on f42, as ruling 20 says. Not for the other lots now |
| 4 | `mock/fa-f15-editor.js` 109-131; for f07 (b) | At 300% the corner picture is an empty sheet, and its button is today's (11 px, 20 px high) | The corner picture shows the letterhead (7.7.6); the button takes the size below |
| 5 | `mock/fa-00-parts.html` 76 | The "change paper" link borrows `.finish-more` for its 44 px height; it folds nothing | In the build a plain `.link-btn` with a 44 px target and no `aria-expanded`. Nothing to change in the picture |

#### 7.7.6 The corner picture's button on a phone (ruling 24): **proposed (task 2026-12-05-finishes-letterheads-folders)**

A change to an existing part, `.overview` / `.overview-all` (`public/css/styles.css` 1373-1380, `public/editor.html`
189-191), on phones only (the rule at 1380). Why: as the way back from a close-up it is a control she must hit
with a thumb, and today it is 11 px text in a 20 to 22 px high box, with weight 600, which is not one of the two
weights.

| Thing | Today (phone) | Proposed (phone) |
|---|---|---|
| Text | 11 px, weight 600 | **12 px, weight 700**, one line, `--ink` on `#f2f1ee` (15.4 : 1) |
| Button | 105 x 22 px (Arabic), padding 3 px 6 px | **44 px high** (`min-height: 44px; padding: 0 8px`), the card's full inner width: 117 px Arabic, 127 px English. Radius 6 px and ground as today |
| Gap, picture to button | 6 px | 4 px |
| The picture | At most 96 px on its longer side (`editor.js` 923) | **At most 80 px**, so the card does not grow: a letterhead is 57 x 80 |
| The card | 115 x 134 px (Arabic), 123 x 132 (English) | **127 x 138 px (Arabic), 137 x 138 (English)**. With the picture left at 96 it would be 154 px high |
| Focus | None of its own | The site's ring: `outline: 2px solid var(--accent); outline-offset: 2px` on `:focus-visible` |
| Place | Inline start, 14 px in; top 112 px under the pill | The same |

States: rest; hover (`--line` ground, as today); focus (the ring); hidden while a sheet is open, in the preview
and when nothing is zoomed (as today). Direction: the card sits at the inline start (right in Arabic, left in
English); the picture inside never mirrors (`direction: ltr` today). No dark mode. The computer keeps its 12 px
button and 150 px picture; its weight 600 becomes 700 when the rule is next touched. `--bg-2` is not defined in
`:root` (the rule falls back to `#f2f1ee`): a known gap, noted for `design-system.md`. Today against proposed:
`img/ds-corner-card-size.png`.

For Lot A's f07 (b), at 360 wide: the card is the box x 219 to 346 (Arabic) or 14 to 151 (English), y 112 to 250
from the top of the design area. Two things follow, and both are placement, so they go to the UX designer
through the chief of staff, not ruled here:

1. **The chosen part and its mark keep 8 px clear of the card.** A part wider than the room beside the card
   (about 187 px in Arabic) has to sit under it, from y 258. The spec's "middle of the room above the row" should
   count the room from under the card. In English the card is on the mark's side (a mark sits at its part's
   top-left corner in both languages), so the same rule covers the mark.
2. **A short phone (360 x 640) may have no room under the card once the finish row is open.** I did not measure
   the editor with the row open. Lot A checks it when f07 (b) is drawn; if the part and the card cannot both fit,
   which one gives way is the UX designer's answer.

The corner picture is a picture of the whole piece, so in f07 (b) it shows the letterhead, not an empty sheet. At
that scale every part is under the 12 px floor: foil parts as a flat fill of their colour, clear gloss parts as
their print. One fact for the «editor» chat: today's gloss drawing is skipped while the corner picture is made
(`editor.js` 5574), so a part that is foil only (every word on the black folder) would be missing from it unless
the finishes are drawn into that picture too.

#### 7.7.7 Not checked in this pass

No library documentation (Context7: proxy 403); the `display: contents` answer rests on a web search. Safari and
Firefox were not run: everything here was seen in Playwright's Chromium. f15 was not shot again by me (no server
started; I read Lot A's pictures). The words on the cards were not judged (they were being generated again). The
finish row open on a phone, with the corner card, was not measured.

## 8. Consistency of the four lots (6 Dec 2026)

### 8.1 The preview: what `still()` must do (ruling 25)

**Decision: today's `still()` is replaced.** It does not pass Management's test on white, for one plain reason: it
shows gloss by adding white light, and white light on white paper is nothing. The proposed look below was drawn
in a scratch copy of `finish-draw.js` (nothing in `mock/` touched) and shot beside today's. The whole function,
ready for Lot A, is `ds-still-proposed.js` in this folder (checked: it drops into `finish-draw.js` in place of
today's `still()` and the file parses).

Proof pictures (today's above, proposed below, three places of the light):

| Picture | Shows |
|---|---|
| `img/ds-still-key-white.png` | Every finish on white: a 28 px word, a 12 px word, a 14 px bar; light away, at rest, on the part |
| `img/ds-still-key-black.png` | The same on the black card |
| `img/ds-still-white.png` | The sample letterhead whole, 270 px wide (f18's size) |
| `img/ds-still-white-close.png` | The same letterhead at 280%, as a 360 px phone shows its head and its foot |
| `img/ds-still-white-biggest.png` | The biggest case, 310 px wide (f19's size), with the holographic seal and the raised silver line |
| `img/ds-still-black.png` | The black folder whole, 310 px wide (f42's size), and its front at 200% |

**The rules** (all numbers are screen pixels at the size shown, as today):

| Thing | Today | Proposed |
|---|---|---|
| **The light** | One narrow band (8% of the piece's width) at 30°. A part it does not cross shows nothing | **A row of three lamps**: the same band at `light`, and again at `light` − 0.42 and + 0.42 of the piece's width at 0.6 strength, so every part lies in or beside a sweep wherever the light is, and any part wider than 0.42 of the sheet always carries a streak. Each lamp is a **wide soft sweep** (34% of the width, at least 48 px) with the **narrow streak** (8%, at least 12 px; 1.6 times wider on a foil) in its middle |
| **Where the light comes from** | Fixed: lit edge up-left, shadow down-right | **Follows `light`**: under 0.34 from the left (lit edge up-left, shadow 1.2 px right and 1 px down); 0.34 to 0.66 from above (lit edge on top, shadow 1.2 px straight down); over 0.66 from the right (mirror of the first). This is what makes the three stills differ |
| **Clear gloss on light papers, the body** | Nothing | **A wet film**: `rgba(31,42,68, a)` running from the corner that faces the light to the far corner, flat .05 to .13, raised .08 to .18 (it shows on blank paper and pale print); and a white sheen from the lit corner fading out at 60% of the way, flat .14, raised .10 (it shows on dark ink) |
| **Clear gloss on the black card, the body** | White .10, even | White, brighter toward the light: flat .16 to .05, raised .24 to .07 |
| **Clear gloss, the light on it** | Streak .45 flat, .70 raised | Sweep white .30 flat, .42 raised (black card .14, .20); streak .60 flat, .65 raised (black card .45, .75). The streak is held under .7 on light papers so it never wipes out small text in the still at rest |
| **Flat against raised gloss** | A 1 px rim and a 15% shadow | Flat has **no edge at all**: the film, the sheen and the light. Raised adds the three things in the "raised" row. That is the whole difference, as in the editor (edge = height) |
| **Raised, any material** | Rim white .9 up-left; shadow `rgba(0,0,0,.15)`, 1 px, blur .5 (on black a pale rim .25 on the far side) | **Shadow** on the far side, light papers only: `rgba(16,24,40,.38)`, 1.2 px, blur .6. **Lit rim** outside the edge that faces the light, 1 px: white .9 (black card .5). **Bevel inside**, only when the part's shorter side is 20 px or more: 1 px lit (white .75 on gloss, .9 on foil) on the light's side and 1 px shade on the far side (`rgba(16,24,40,.28)`; on the black card `rgba(0,0,0,.4)`). Under 20 px the inside is left alone, so small text keeps its ink |
| **Hot foil** | 1 px shade `rgba(23,26,33,.35)` inside the top and left edges on light papers; nothing on black | The same shade, on the edge that faces the light. No shadow, no rim: pressed in, where raised is lifted |
| **A metal (gold, silver, rose gold)** | Fill mid to dark; streak in the metal's light tone at .85 | The same fill. Under each lamp: the light tone at .55 (sweep) and .90 (streak), with **a dark flank each side** (`rgba(16,24,40,.16)` at 0.2 and 0.8 of one and a half sweeps). Light beside dark is what makes silver read as metal on white and not as grey ink |
| **Holographic** | Hard pastel bands every 3 px, alternating with silver: at the seal's size it is a silver ring | **A smooth run of five stronger tints**, `#f4a39a`, `#f2cf5b`, `#7fd3a0`, `#8fa6f5`, `#c39af0`, one full run every 30 px along 60°, sliding one and a half runs as `light` goes from 0 to 1; streak white .60. **Proposed token `--foil-holo-shine`** (preview only; the editor keeps `--foil-holo`) |
| **Glitter** | Grains turn into 2 px white points inside the band | The same, inside the wide sweep of each lamp |
| **White foil** | Flat white | Unchanged; no light on it |
| **Kraft** | Foil keeps the editor's outline (`previewLine`) | Unchanged |

**Can the four be told apart without the key?** At 28 px and at 12 px, on white and on black: yes, see the two
key pictures. Flat gloss is a film with a streak and no edge; raised gloss has a shadow (white) or a lit rim
(black); hot foil is flat metal; raised foil is metal with a shadow or rim, and a bevel from 20 px.

**What it does not solve, said plainly.** On a whole A4 at 270 px the sample's parts are small: the company name
is 11 px high and the silver line is 1.3 px thick. The proposed look makes the name's raised gloss a shadow and a
passing streak, the band at the foot a glossy strip, the silver line a line with light and dark along it, and the
seal a ring of colours; the gold logo is clear. That is better than today and the three stills now differ, but a
1.3 px line cannot be made to look like foil by any drawing, and flat gloss on small dark text away from a lamp
is only a faint sheen. So ruling 25 d is needed as well: the 3D view should open nearer the finished parts or
offer the close-up. `img/ds-still-white-close.png` shows that at 280% all four read at a glance.

**Change list for Lot A** (`mock/finish-draw.js`, one pass):

1. Replace `still()` (374 to 456) with `ds-still-proposed.js`. Its `ST` table holds every number
   above; put it beside `SHINE`.
2. `SHINE`: keep `bandDeg` (30) and `bandAt` (0.58). `rim`, `shadow`, `rimDark`, `edge`, `blur`, `bandWidth`,
   `bandAlpha`, `bandAlphaFlat`, `bandAlphaDark` and `sheenDark` are no longer read by `still()`; remove the ones
   nothing else reads.
3. `finish.css`: add `--foil-holo-shine` (the five tints) beside `--foil-holo`, and let `fa-shoot.js` check it
   against `ST.holoShine` as it does the other foils.
4. The function's comment: `light` is the middle lamp's place at mid-height of the piece; the streaks lean 30°, so
   at the head of a sheet they sit further along and at the foot further back (Lot D found this by trial); the
   side the light comes from changes at 0.34 and 0.66. Remove "NOT APPROVED YET" once the re-shot f18 and f42 have
   been looked at.
5. Then Lot D shoots f17 to f21 and f42 again. For f18 pick three places of the light on three sides (for example
   0.2, 0.5, 0.8), so the shadow is seen to turn.

**For the build file (a fault of today's site, not of the design):** today's 3D model of a letterhead lies back
and small, draws no shine of its own, and lights the design's picture 1.82 times brighter (a flat grey of 110
comes out 145; the folder's scene 1.18), so foils wash out (Lot D's measure, `notes-fd.md`). Lot D's stills tilt
the sheet to the eye and darken the picture by that measure. The build needs a real shine in that scene and a
pose that brings the sheet to the eye; a baked picture alone will not "show well". Today's Realistic picture is
1,000 px wide, soft when zoomed on a phone at 2x: fine foil lines need more.

Not checked for 8.1: the proposed look was not put through the real preview (no server started; Lot D's stills
map the picture on today's 3D model, mine are flat pictures at the same sizes). Cream and kraft were not shot
with it. Drawn in Playwright's Chromium only.

### 8.2 The lots against each other (the light look Management asked for)

Judged from the four notes files and one sheet per lot (`img/s1-ar-360.png`, `fb-s3-ar-360.png`,
`fc-s6-ar-360.png`, `f47-ar-360*.png`), not from every picture. Only what Management would see on a sheet.

**The same thing shown two ways: who follows whom**

| # | Thing | Two ways | Follows |
|---|---|---|---|
| 1 | The sum line, the meter's row, the list, the folder's border | Lot B still draws its own copies (`.fb-sum` in `fb.css`, `FB.meter` in `fb-stage.js`, its own list, its own border frame in `fb-frames.js`). In its meter row the mark sits inside the words; in the shared one beside them, and its border is not counted in the meter | **Lot B follows Lot A**: `FINISH_PARTS.sum`, `.meterRow`, `.list`, `FINISH_ART.folder({ border: true })`. Lot C already did |
| 2 | The greyed black swatch under 1,000 | Lot C writes the name and «من ١٬٠٠٠» at the end of the paper's name line; Lot B says it only in the tooltip and the accessible name | **Lot B follows Lot C**: a greyed thing shows its reason where a thumb sees it (7.4). The reason is the site's `.gloss-tag` (12 px, `#2b3140` on `#eef1f6`), the same tag the greyed half of the pill carries in Lot B's own f23 |
| 3 | Where «كارت أسود» (+2,000) sits in the list | Lot C has it under the finish rows (the shared part's `extra` slot); it reads better right under the pack | **Lot A gives the shared list a paper line** after the pack's line (pack, paper, finishes, what is included, total); Lot C then uses it, and Lot D's black folder lines follow the same order |
| 4 | A finish's name on one screen | Lot D's filter chips say «لمعة بارزة», the summary and the legend beside them say «لمعة بارزة 3D» (seen in f47) | One name for one finish on one screen. The words are the UX designer's: my recommendation is the full name on the chips too (they wrap to two lines already). **Lot D follows his answer** |
| 5 | The sample order with the biggest letterhead and the black folder | Lot D made up order 1051 for f53; the shared data has 1042 and 1047 only | **Lot A adds a third sample order to `finish-data.js`; Lot D follows** |
| 6 | The sheets' own furniture | Titles read «شريط S1: …» (A), «الشريط S3: …» (B), «شريط S6 · …» (C). Lot A sets each frame's caption above its phone; B, C and D below it. The "numbers are samples" line is under the title in A and at the foot in B | One form: title «شريط S3: الاسم»; the samples line right under the title; each frame's caption **under** its phone (three lots do; **Lot A follows**), id and name in bold, one grey line. B drops «الـ»; C takes the colon |

**Looks a lot had to choose: passed or replaced**

| Lot | Look | Ruling |
|---|---|---|
| A | The greyed text-style chip, `.fx-chip[aria-disabled="true"]` (seen in s1, f16's crop) | **Passed.** It is the greyed recipe of the finish card (`#f3f4f6`, 1 px dashed `--ink-3`, `--ink-2` words, the reason on one line under the row) |
| A | The strip steps from 171 px (cards) to 197 px (colours), so the sheet jumps when she taps a foil | **For the build file, pictures stay:** the one line under the cards keeps its 26 px room whether it has words or not, so both states are 197 px |
| B | A finish-only part that waits for its finish shows only the red dashed outline (f29) | **A fill is added, no new colour:** `rgba(214,69,31,.08)` inside the outline, the value the corner picture's frame already uses (`styles.css` 1377). The outline stays as drawn |
| C | 1. The greyed AI row in the "more" list (`--ink-2` words, the tag at the row's end, no arrow) | **Passed** |
| C | 2. The greyed AI tool button on a computer (`#f3f4f6`, 1 px dashed `--ink-3`) | **Passed**: the same greyed recipe |
| C | 3. The hidden photo's tag in the layers list, in the neutral pair, not the gloss purple | **Passed**: `#2b3140` on `#eef1f6` (11.48 : 1). "Hidden" is not a finish |
| C | 4. The black card's price in the paper's name line at `opacity: .7` | **Replaced:** 12 px, weight 400, `color: var(--ink-2)`. Opacity is not a colour and changes with the ground |
| C | 5. A white shield above the sticky meter in the computer's panel (Lot A drew the same band) | **Stays in the mock**, the panel's own ground and the height of its top padding. The cause is today's site (8.4, point 3) |
| C | The spine band `#e3e6ec` at full strength on the black card (f38; seen in fc-s6): a white stripe down a black card | **Replaced on the black card:** the same colour at 40%, `rgba(227,230,236,.40)`, which is a mid grey there (3.2 : 1 on the card); the dashed fold line and the «طيّة» label as drawn. Not shot by me: to be confirmed on the re-shot f38. The band is drawn by Lot A's `FINISH_ART.bands` |
| D | The captions over the proof's three views are today's `.proof-cap`, 11.5 px | **12 px in the pictures**, weight 400, `--ink-2`: they now carry new words the owner reads. Today's rule goes on the build list |

### 8.3 Verdict per lot, and the fixes in order

| Lot | Verdict | Fixes, in this order |
|---|---|---|
| **A** | Consistent after fixes | 1. `still()` as 8.1 (with `--foil-holo-shine`). 2. The spine band on the black card at 40% in `FINISH_ART.bands`. 3. A paper line in `FINISH_PARTS.list`. 4. A third sample order in `finish-data.js`. 5. The phone number in the Arabic sample address kept left to right as one piece (Lot D's point 7). 6. Captions under the phones on its sheets |
| **B** | Consistent after fixes | 1. The shared sum, meter row, list and border in place of its own copies. 2. The greyed black swatch's reason in the name line, as Lot C. 3. The waiting part's fill. 4. The sheet title's form |
| **C** | Consistent after fixes | 1. The price in the name line in `--ink-2`, no opacity. 2. Shoot the black folder's frames again after Lot A's fixes 2 and 3 (f38, f39 and the strips that show the spine). 3. The sheet title's form |
| **D** | Consistent after fixes | 1. Shoot f17 to f21 and f42 again after Lot A's fix 1. 2. The proof captions at 12 px. 3. f53 on the shared third order. 4. The chips' names after the UX designer's answer |

Lot A goes first: three of the other lots' fixes wait for its shared files.

### 8.4 Faults of today's site, for the build file (not fixes for the lots)

1. The 3D letterhead model lies back and small, draws no shine, and lights the design 1.82 times brighter (folder
   1.18); the Realistic picture is 1,000 px wide (8.1; `notes-fd.md`).
2. The check sheet on a phone shows the legend before the list: `body.sheet-check #sec-check { display: block }`
   (`styles.css` 1778) beats `#sec-check.gloss-order { display: flex }` (2613). Found by Lots B and C.
3. The sticky meter in the computer's panel (`.gloss-meter.in-panel`) lets the panel's content show above it.
4. Under 44 px on a phone: the "please check" dialog's buttons (40 px); the corner picture's button (7.7.6).
   Under 12 px: `.proof-cap` (11.5 px), `.overview-all` (11 px, weight 600). `--bg-2` is used and never defined.
5. The quantity table with six packs is wider than its box at 360 (378 px in 332) and its last column is cut.
6. The label over the pack chips reads «المقاس» / "Size" for quantities; the area label and the check sheet's
   title say "printing" on a card that takes no ink (words: the UX designer's).
7. The area label turns white on a dark paper and is nearly unseen on the light stage; the «حافة» label lands on
   the area label and on the folder's spine band; the DPI badge covers the end of the area label.
8. The folder's lamination has no price for the packs of 1,000 and 2,000.
9. On a phone a toast covers the meter row; at 360 x 640 with the finish row open the undo and preview buttons
   float over the foot of the sheet.
10. The gloss drawing is skipped while the corner picture is made (`editor.js` 5574), so a foil-only part would be
    missing from it; the preview's gloss tab follows `gloss-rules.js`, whose list is now empty.

### 8.5 Not checked in section 8

Only one sheet per lot was looked at, by Management's change of plan; the other pictures were not, so a
difference that shows only in them is not in 8.2. No lot's CSS was measured again. The spine band's 40% and the
waiting part's fill were not shot. The proposed `still()` was not run through the real preview or on cream and
kraft. No library documentation (Context7: proxy 403). Chromium only. No server was started in this pass.

## 9. The preview look, second round: proven on the real f18 (ruling 29)

**Files:** `mock/finish-draw.js` (`ST` v3 block, new `shade()`, `still()` branches for light papers), `mock/finish-art.js` (`draw()`: inks, then `shade`, then finishes, in the preview's still on a light paper), `mock/fd-preview.js` (close-ups). The black card's numbers are v2's, untouched (f42 reads as before). Shot on the real frame: `img/f18-ar-360-1..6`, `f18-ar-360`, `f42-ar-360-*`. f07, f47, f50 use `paint()`, not `still()`: not re-shot.

**The look now (rules for the builder, light papers)**
1. **The sheet is not white.** Multiply the whole card by a soft cool grey: x0.985 at the light's place, falling to x0.80 along the streaks' lean (30 degrees) over 0.78 of the card's width. The light's place differs per angle, so the three angles differ by where the paper is brightest. Without this a highlight has nothing to be brighter than.
2. **Clear gloss = deep film + crisp streak between dark flanks.** Film `rgba(8,14,32)` .12 to .22 flat, .20 to .34 raised. Per lamp (three, 0.34 of the width apart, weights .8/1/.8): dark flanks (.26 flat, .34 raised), a soft sweep (.16 flat, .36 raised), a streak with a flat plateau (.9 flat, 1.0 raised; wider on raised), and a thin twin streak beside it at .55. Dark ink must stay dark: lightening it reads as grey, not shine.
3. **Raised** adds a hard shadow on the side away from the light: `rgba(12,18,34,.62)`, 1.5 px, blur .5; the lit rim shows now because the paper beside it is grey.
4. **Metal** (silver, gold, rose gold): fill veiled dark (silver .5, gold .1, rose .14), streak near-white at 1.0 with a plateau, dark flanks (silver .5, gold .24). Silver swings white, dark, white along its length.
5. **Printed ink with no finish** gets only the paper's shade, no streak.

**Close-ups are drawn, not scaled:** the scene's box is made s times larger (the scene redraws at device scale 2) and the picture is drawn at the close-up's size. In this mock only, the editor's export is asked for 3 x s px per unit (a route rewrite in the browser; nothing on the site changed). Today's preview gives the scene 3 px per mockup unit (720 px across the sheet): a build must give a close-up a picture at its own size.

**Tried and failed:** (a) shade x0.74 at the far side: the sheet read as grey card, not paper; (b) the v2 sweep (.42 white) on dark ink: the name goes grey-blue, not glossy; (c) scaling the canvas with CSS: soft.

**Not met, said plainly:** on a whole A4 at 360 the company name (11 px high, strokes under 2 px) shows raised gloss only as dark letters with a hard shadow and a passing lit streak; it is not unmistakable, and its close-up (f18-4) is no better. A stroke that thin cannot show gloss by drawing. Needed: the view opening closer by default, or a real 3D scene with a specular response (clearcoat on a gloss mask, an anisotropic metal map) so the highlight moves with the turn, not a baked streak. A real scene must also: light the picture 1.0, not 1.82; light from a lamp that moves with the drag; draw gloss from a mask as its own roughness layer.

**Not checked:** Context7 (proxy 403); only Chromium with software GL; f19 (English, biggest case) is not re-shot and its light places (-0.3, 1.25) would now leave the sheet mostly in shade.

**9.1 Second round (name's close-up only).** Ruling 27 b stands: the whole A4 at 360 is accepted as drawn; the close-up by the finish's chip carries the name. In `still()`, a raised clear gloss on a light paper drawn at a close-up's size (card 400 px or wider) is now crisp: a 0.8 px dark outline all round, a hard 1.4 x narrow shadow with no blur on the side away from the light, the bright rim towards it, and one hard-edged bluish-white band (.95, with a thin twin) laid across the word itself (25 to 75% along, by `light`), clipped to the letters. The soft sweep drops to .12. Flat gloss and the whole-A4 drawing keep the earlier numbers. Failed first try: a band at the lamps' places missed the name (it sat off the word). For the build: a close-up needs the picture at its own size; f19's light places (-0.3, 1.25) leave the sheet mostly in shade and must be re-chosen when it is re-shot.
Third try (band over dark ink): the band's body is a steel tint of the ink (`rgba(110,132,176,.55)`, wide), so every letter stays darker than the paper; white is only a thin hard glint line (.95) with a finer twin, clipped to the letters. The earlier white band (.95, 28 px) turned letters as light as the paper and cut them out.
Result read on `img/f18-ar-360-4-close-name.png`: every letter is whole; the steel band and glint read as shine, though still modest at this size.
