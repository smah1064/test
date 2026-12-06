# Build file for the «editor» chat, part 1 of 2: the layer, the choosing, the checks and the close-up (#340)

**For:** the «editor» chat (second account). **Part 1 of 2:** this file stands on its own; the other part is
`handoff-editor-2.md`. The main chat's file is `handoff-main-customer.md`.
**Branch:** `uiux/design-work`. **Folder:** `docs/uiux/work/2026-12-05-finishes-letterheads-folders/` (the specs
`ux-spec-customer.md`, `ds-check-customer.md`, `names.md` are there; this file is the short version).
**Pictures:** all under `img/` in that folder. Only the pictures this file names are current; do not use the others.
**Written:** 6 Dec 2026, UX designer, UI/UX account. Nothing here edits `src/` or `public/`.

## 0. Management's approval

6 Dec 2026, 02:43 Cairo time. He was shown the pictures with questions 22 to 34 (each drawn as recommended) and
question 35. His words: **"Yes and do recommended for all"**.

- **The pictures: yes.** The design is approved as drawn. At 02:46 he added: "Send it when finished and checked" (6 Dec 2026). So this file goes to you.
- **22 to 34: as recommended.** The ones this file builds: 22 the names; 23 the
  greyed finishes switch under 1,000; 24 asking first when the quantity drops under 1,000; 25 the text style
  «تدرّج ذهبي (طباعة)»; 26 the design comes close on a small part by itself (option B); 27 after payment finishes
  move or grow, none added or removed; 28 matte lamination on folders inside the finish's price. Question 29 is the
  main chat's; 30 to 34 are the dashboard's and the main chat's.
- **35: yes.** The DPI badge covering the size label is reported on its own as #361 (it shows on today's code alone). The «حافة» tag is the switched-off raised-gloss code of #306: it is fixed here (fact 2 in section 1 C below).
- His standing words of 5 Dec (CLAUDE.md, "Finishes on paper"): "Spot uv, raised gloss spot uv, raised foil must
  show well in editor and in preview."
- **Part 2 of 2** has: the live preview (Realistic and 3D, the chips, the close-up per finish, the true shine), the
  proof's views, and the black folder card.

## 1. Read this first (said plainly)

**A. His test.** "Must show well in editor and in preview" is the test. The mock's pictures are drawings; on white
the preview is weak (part 2 of 2, section 1 A, says how and what the build must do). In the **editor** the test is
met by the finish looks, the marks, and the close-up of part 8 below. The build is tested on real phones (an Android and an iPhone, 360 px wide) before it goes live: his own test (part 2 of 2, open point 1).

**B. Built switched off until tested; replaces #306.** Every part is behind one switch, off in production, until
the tests pass and Management says so. It **replaces #306's raised-gloss plans wherever they differ** (the plan
`docs/finishes/plan.md` and CLAUDE.md say so; the flag `RAISED_GLOSS` in `src/gloss.js` is renamed for all
finishes). Switch off means: no row, no pill, no black swatch, no packs of 1,000 and more, nothing about finishes
on any page.

**C. Facts for the build** (from the reviews; row numbers are `qa-final.md`'s, ruling numbers `rulings.md`'s)**.**
1. *Row 18.* On a 360 × 640 phone with the finish row open the page is 36 × 51 px today. The editor must give the
   row's space back: while the row is open the undo, more-products and preview buttons and the meter step aside and
   return when it closes (the toast's «تراجع» and the «عادي» card are the ways back); the close-up of part 8
   makes the chosen part readable. Picture: `img/f04-ar-360-640.png`.
2. *Row 7 and ruling 32 a (question 35).* The «حافة» tag (`gloss.zone.edge`, `i18n-gloss.js`) and the DPI badge
   (editor.js, near 1086) are drawn over the size label above the page; «حافة» also lands on the area label and on
   the folder's spine band. Fix: none covers another; label, tag and badge each keep their own place at 360.
3. *Ruling 26 d.* `styles.css:578` hides the words of every `.check-chip` at 820 px and below. The dashboard's tick
   chips (send panel, plan editor in `admin.js`) use that class and show as empty boxes. Scope the rule to
   `#check-chip` (it is in your range of `styles.css`).
4. *Ruling 32 c, rows 8 and 9 (samples).* Figures in the pictures are samples until the printer's quote: coverage
    warn 30% and stop 50% for every finish; the letterhead's band is 4% of the sheet; the black folder's raised
    gloss is 5% of its front; text in hot foil "best 10 pt or more"; raised gloss text stop 10 pt, warn 12 pt;
    edge 6.4 mm; fold band 6 mm. Every number is a setting per finish (`gloss-rules.js`), never typed in a screen.
    «28 px» in the pictures is the size floor, a setting too.


## 2. What to build (numbered parts)

Sizes and looks: `mock/finish.css` and `finish-draw.js` are the reference for the design-system specialist's looks;
class prefix `finish-` / `foil-`, never `fin-`. One finish mark (`.finish-mark`, 16 px) drawn by **one script**
loaded by the editor, the proof, the cart, the order page and the invoice: no page draws its own dot (a foil's mark
is a dot in its own colour). The main chat calls your script. Words: part 14.

### Part 1. The Finishes layer and the pill (S2)

The pill «طباعة | تشطيبات» (`#method-pill`) on the design area, chips in `#method-field` on a computer. The print
becomes a 50% ghost under the layer; printed parts cannot be tapped or moved there. A finish is a linked twin of
its part (follows moves and edits; delete removes both; Undo brings both back, one step each). Photos never take a
finish; a logo with a transparent background takes any finish as its whole solid shape; finish-only shapes and text
(`finish.only`, tag `finish.only.short` in the layers list) take any finish.

| State | What she sees |
|---|---|
| Switch off, other products | Nothing. |
| 1,000 or more, Print layer | Pill on «طباعة»; right after the sheet closes `finish.printNote`. |
| Finishes layer, nothing used | Ghost, edge band (folder: spine band too) labelled then faded, `finish.empty` alone on a phone (`finish.follows` on a computer under the switch). |
| Finishes layer, some used | Each finished part in its look at full strength; chip `finish.chip` at the far end of the pill's row; no note on a phone. |
| Print layer, some used | Print at full strength; finished parts keep their look and mark. |
| Under 1,000 | «تشطيبات» half greyed, tag `finish.from` («من ١٬٠٠٠»), still focusable (`aria-disabled`); tapping opens the dialog of part 3. |
| Part too small to tap (a 9 pt line is 2 to 3 px) | The layers list is the 44 px way: on this layer a tap on a part's row selects it and opens the finish row. |
| Size floor (by the part's shorter side on screen) | 28 px and more: full look and mark; 12 to 27 px: full look, no mark; under 12 px: outline and flat fill only. |
| Biggest case | 5,000 sheets, five finishes: chip reads «٥ تشطيبات، +١٧٬٠٠٠ ج.م.» on one line at 360; if it cannot fit, the count only. |

The look of each finish on the canvas: flat gloss = violet tint with hatch, outline and halo (as #306, unchanged);
raised gloss = the same plus the **lift edge** (its outline once more, 2 px right and down, `rgba(23,26,33,.6)`;
on black `rgba(255,255,255,.35)`); raised foil = solid metal, light rim, plus the lift edge; hot foil = solid metal,
no lift edge, a 1 px pressed-in line inside the top and left (light papers); holographic = banded rainbow;
glitter = speckles; white hot foil = white with a thin outline. Never colour alone: each has its mark and name.
Pictures: `img/s1-ar-360.png`, `img/f03-ar-360.png`, `img/f16-ar-360.png`, `img/s2-ar-360.png`.

### Part 2. The product sheet's row and the packs (S1)

Letterhead packs 100, 250, 500 and new 1,000, 2,000, 5,000; folder packs as today and new 1,000, 2,000 (the
catalogue and prices are the main chat's part 1; you show what the server gives). Under the packs, the row
«التشطيبات»: **what she can do first**: label; `finish.kept` if any; the button `finish.go` («اختار الأماكن على
التصميم», plain 44 px; the sheet's one primary stays the buy bar); then four **information rows** (not controls):
mark, name with its trade name under it, the price at the line's end (foils «+{price} للّون»); then `finish.sum`,
`finish.rowHelp`, `gloss.days`. A finish in use: under its name `finish.inDesign` («في تصميمك: جزئين»; a foil: its
colours), at the end what it adds now; the rows add up to `finish.sum`. A toast that says a price sits above the
buy bar, never on it.

| State | What she sees |
|---|---|
| 1,000 or more, nothing used | Four rows with prices, the button. |
| Some used | Same, with `finish.inDesign` and the sums. |
| A pack with no price for a finish | That row shows `finish.noPrice`. |
| Several quantity lines (500 + 500) | The count is the item's total; 1,000 in total opens the finishes. |
| Switch off / another product | No row. |
| Revise after paying | Only the finishes the order has; no prices; `finish.paid`. |
| View-only share link | Finishes drawn; list names only; no row, no pill. |
| Offline / server fails | Today's `msg.network` / `msg.requestFailed`. |

Fault to fix with it (today's): six packs make the quantity table wider than its box at 360 (378 in 332 px, last
column cut); the label over the packs says «المقاس» / "Size" for quantities.
Pictures: `img/f01-ar-360.png`, `img/f11-ar-1366.png` (computer panel).

### Part 3. Under 1,000: greyed, asking, going to 1,000 (S1, S2, S3 strip)

1. Under 1,000 the four rows keep their look; the price gives place to the tag «من ١٬٠٠٠» (`finish.from`; never
   struck through). Under them `finish.minWhy.*`, then a full-width button `finish.minGo.*` with the new total: it
   acts at once and shows toast `finish.minDone.*` with «تراجع». The quantity becomes one pack of 1,000 (her other
   quantity lines are replaced).
2. The pill's greyed half and the greyed black swatch open a `POD.ask` dialog: title `finish.minAsk.title.*`, the
   reason, `finish.minGo.*`, and «مش دلوقتي» (`finish.minAsk.no`; Escape, Back, tap outside = the same). Nothing
   changes by itself.
3. **Lowering under 1,000 with finishes placed: ask first** (`finish.less.title`, `finish.less.body.*`,
   `finish.less.only.*` if some parts are finish-only, buttons `finish.less.yes` / `finish.less.no.*`). `{have}` is
   in the product's own unit («٥٠٠ ورقة»). Yes: the order is made without finishes; finishes leave the canvas and the
   price; foil parts go back to their print colour; finish-only parts are hidden; **their places are kept**; toast
   `finish.less.done` with «تراجع».
4. Back to 1,000: nothing returns by itself. The row shows `finish.kept` with `finish.kept.back` (the one primary:
   «رجّعها +{price}») and `finish.kept.drop`, stacked at 360, 44 px each; toasts `finish.kept.backDone` /
   `.dropDone`, with «تراجع».
5. Pack chips under 1,000 stay greyed while the black card is chosen (`black.packWhy`).

No picture of 3 and 4 is current (f26, f27 use the old row order): build from these words. Current: `img/f22-ar-360.png`
(under 1,000), `img/f23-ar-360.png` (the dialog), `img/f24-ar-360.png` (after), `img/fb-s3-ar-360.png` (the strip).

### Part 4. Choosing a finish and a foil colour (S3)

Phone: in `#el-strip` under the element bar. Computer: top of the properties panel, cards in two columns. Title
`finish.pick` («{name}»); five **finish cards** (one radio group): «عادي» (chosen), flat gloss, raised gloss,
raised foil, hot foil; the name on line 1, mark and price alone on line 2; phone three columns by two rows, about
158 px high. The row does not scroll sideways (this row and the preview's chips only). One part has one finish.
No "switch it on" step: **a finish or a colour joins the price when first used and leaves with its last part**, its
price shown before she taps.

| State | What she sees and can do |
|---|---|
| A clear finish tapped | Applied at once. First use: toast `finish.added` with «تراجع»; the total moves. Later: no toast. |
| A foil tapped | The colours **take the cards' place** at the same height: back link `finish.back` (`finish.back.aria`), title `foil.title` («فويل بارز: +١٬١٠٠ ج.م. للّون»), then named colour cards (28 px disc, name under it; five for raised foil, six for hot foil with white). Nothing applied until a colour is tapped; `foil.pick`. |
| A colour already in the design | Ticked disc, accessible name `finish.inUse`; chosen and applied at once, no extra cost; `foil.tickNote`. |
| One line under the colours | `foil.pick`, then `finish.logoFoil` for a logo, else `foil.tickNote`, else `finish.foilNote`. Each one line at 360. |
| Already used finish | Card shows `finish.inUse.short`; accessible name `finish.inUse`. |
| A colour priced differently | Title names it while focused: `foil.title.one`. |
| Back to «عادي» | The finish leaves; print colour and text style return. Last part: toast `finish.gone`. |
| Photo | Whole grid greyed (dashed look, `aria-disabled`), `finish.photo`. |
| Finish-only part | No «عادي» card; a bin card with today's delete word instead (an action, outside the radio group). |
| Part waiting for its finish | Stop outline with a light red fill `rgba(214,69,31,.08)`; `finish.pickOne` is the first line under the cards. |
| Finish does not go with the paper (printer's setting) | Card greyed (dashed look), tag `finish.tag.paper.<paper id>`; `finish.notWith` with `finish.changePaper` (44 px link). Choosing a paper that some finishes do not go with asks first (`finish.paperAsk.*`, `.one` or `.many`). |
| Folder needs matte lamination | First use sets matte; price not added; toast `finish.lamChanged` with «تراجع» (undo returns lamination and finish together); other laminations greyed with `finish.tag.not`. |
| Limit reached (`maxPasses`, none until given) | Unused cards and colours greyed, tag `finish.tag.max`, `finish.max.*` under them. |
| Keyboard and screen reader | Cards one radio group named `finish.pick`; colours a second group named `foil.colour`; focus to the first colour when they open, back to the foil's card from the back link. |

Hot foil goes on every paper of both products. The other three per paper are the printer's test (data, not a guess).
Pictures: `img/f04-ar-360.png`, `img/f05-ar-360.png`, `img/f06-ar-360.png`, `img/s2-ar-360.png`, `img/f11-ar-1366.png`.

### Part 5. The list, the chip and the meter (S4, 6.1)

- **List «التشطيبات في تصميمك»** (`finish.list`): phone a bottom sheet from the chip (at most 62dvh, scrolls inside,
  the total stays at its foot); computer a section of the panel under the switch. Rows: the pack and its price; a
  paper with its own price (the black card) right under it; one row per finish or foil colour (mark, name,
  `finish.parts.*`, price); on a folder `gloss.included` («سلوفان مط: داخل في السعر»); the total. Fixed order: flat
  gloss, raised gloss, raised foil colours, hot foil colours. Tapping a row pulses its parts twice (outline only
  under reduced motion). At each row's end one 44 px bin button named `finish.removeAll` + the finish: toast
  `finish.removedAll` with «تراجع». At most 13 rows. Empty: `finish.empty`.
- **Meter:** one row per finish in use (a foil's colours counted together), starting with the finish's mark; whole
  percent, never 0% for a finish in use (under 1% reads 1%); 0%: no tag; up to the warn number «تمام»
  (`gloss.meter.ok`); then `finish.meter.warnTag`; over the stop number `finish.meter.stopTag`. Phone: the worst row
  only, at the foot of the design area, away while the finish row is open; computer: the worst row sticky at the
  top of the panel; all rows in the check sheet. Folder: each panel counted by itself, one row per finish naming the
  worse panel. `—` while dragging or loading.
Picture: `img/f07-ar-360.png` (four finishes, chip, one meter row), `img/f11-ar-1366.png`.
(No current picture of the list sheet: f08 is out of date. Build from these words.)

### Part 6. The checks before the cart (S5, S6)

Each finish has its own numbers (printer's; settings in `gloss-rules.js`). The sheet shows: the meter rows, the
list (each line starts with its mark), the legend (`finish.legend.none`, then one entry per finish in use). A stop
blocks «أضف إلى السلة»: the Finishes layer opens, the first red part is selected, red toast `finish.stop.*`, chip
red. Warnings go to the dialog `checkAsk.*` with the lines, and travel with the design. First three of a kind, then
`gloss.check.more`.
Accepted warnings travel with the design, one id per kind, the finish named: pf.finishText, pf.finishGap, pf.finishMix, pf.finishBig, pf.finishCover, pf.finishWhite, pf.blackPhotos (the same sentences as the table, numbers as numbers).

| Check | Level | Words |
|---|---|---|
| Text under the stop size (own floor for Arabic) / between stop and good | stop / warning | `finish.check.textStop` / `.textWarn` |
| Line thinner than stop / good width | stop / warning | `finish.check.lineStop` / `.lineWarn` |
| Two areas of one finish too close | warning | `finish.check.gap` |
| Different finishes or two foil colours too close (new) | warning (printer may make it a stop) | `finish.check.mixGap` |
| Two finishes on top of each other (new; printer may allow a named pair) | stop | `finish.check.overlap` |
| In the edge band or outside the trim | stop | `finish.check.edge` |
| In the fold band (folder: the spine and `{mm}` each side) | stop | `finish.check.fold` |
| Big solid area | warning | `finish.check.big` |
| Gradient, shadow or see-through part under a finish | stop | `finish.check.soft` (with `finish.what.*`) |
| Finish-only part over a photo | stop | `finish.check.photo` |
| Coverage over the warn / stop number | warning / stop | the meter's lines |
| White foil on white or cream (new) | warning | `finish.check.white` |
| A finish no longer offered in an old draft | stop | `finish.check.off` |
| More finishes than the printer takes | picker greys; stop in an old draft | `finish.max.*`, `finish.stop.*` |
| Black card: hidden photos (new) | warning | `black.check.photos.*` |
| A part still waiting for its finish (new) | stop | `finish.check.waiting` |

State words: nothing yet `check.nothing`; all clear `check.ok` («جاهز للطباعة»), on the black card `check.ok.make`
(«جاهز للتنفيذ»). Faults to fix with it (today's): on a phone the legend shows before the list (`styles.css` 1778
beats 2613); the sticky meter in the computer's panel lets content show above it; a toast covers the meter row;
the meter's warning says «الكروت» (`i18n-gloss.js` 72): these are sheets and folders; the gloss drawing is skipped
while the corner picture is made (editor.js near 5574), so a foil-only part would be missing from it.
Pictures: `img/f28-ar-360.png`, `img/f29-ar-360.png`.

### Part 7. Text styles and finishes (question 25)

A styled text given a **foil**: the style is switched off while it has the foil (comes back when removed); the
style row is greyed with `finish.fxOff`; nothing is asked. A styled text given a **clear gloss**: styles that are
letters only (outline, sticker) stay; styles with a gradient or shadow are the stop `finish.check.soft` (list them
from `TEXT_FX`). **On letterheads and folders the style «ذهبي» is renamed «تدرّج ذهبي (طباعة)» / “Gold gradient
(print)”** (`fx.gold.print`, in place of `fx.gold`), so a printed gold is never taken for foil. The foil is
«ذهبي» everywhere (`foil.gold`); products.js says «دهبي» in 19 places: the main chat's note. Picture:
`img/f16-ar-360.png` and its crops `img/f16-ar-360-fx.png`, `img/f16-ar-360-fxoff.png`.

### Part 8. The design comes close on a small part (question 26, option B)

Phone only (820 px and under), on the Finishes layer and on the black card: when a part is chosen and the finish row
is open and she has not zoomed herself, the view comes close until the part's **shorter side is 28 px on screen**
(full look and mark); never so close that its longer side passes the screen's width less 48 px; never past the
editor's ceiling (800%). It moves only if the part is under a floor (12 or 28 px) and would grow by a quarter or
more (on the sample, the company name comes close; the logo, band and 1 mm line stay). Use the lantern's rule
(`syncPlaque`, `setZoom`, `st.closeUp`), but **the finish row is the element strip, not a sheet**, so the rule
"not while a sheet is open" must not stop it.

| State | What happens |
|---|---|
| Another part chosen (also from the layers list) | The view moves to it by the same rule. |
| Way back | Nothing chosen (empty paper, row closed, phone Back): the whole sheet again, if the zoom is still the editor's. The corner picture shows the whole sheet with a frame; its button «شوف القطعة كلها» (`bar.wholeItem`, size it 12 px, 44 px target) brings the whole sheet back with the part still chosen. |
| She pinches while close | The zoom is hers; no change until she is back at the whole sheet. |
| She had zoomed before | Nothing moves. |
| A finger down, a finish-only shape dragged | Nothing moves until it lifts. |
| A sheet, the preview or add to cart opens | The close-up is dropped. |
| Print layer, under 1,000, view-only, computer | None. |
| Paid order | The same close-up; changes nothing in the order. |
| Reduce motion | The zoom changes at once (no animation). |
| Screen reader | Nothing to operate or announce. |

The numbers (28 px, 48 px, a quarter) are settings you may tune. No new words (option A's `finish.zoomHint` stays
unused). Picture: `img/f07-ar-360-pair.png` (a: fit size; b: close on the name).

### Part 12. Removed: "let our team place it"

Nothing of «سيب فريقنا يحط اللمعة» («the team places the gloss»), its fee, its team proof and any third choice beside
Print and Finishes may appear in the editor. Also off business cards and folded cards: raised gloss, and «أسود مطفي»
(black printed on white). Only letterheads and folders take finishes. Do this first, as `// ed:` work, if it is not
already done (plan section 4).

### Part 13. Wiring (main chat to review)

Your own files do the work (`editor.js`, `editor.html`, `gloss-rules.js`, `gloss-draw.js`, `src/gloss.js`, one new finish-mark script). Shared files, in
their own commit titled "Wiring (main chat to review): finishes", each changed line marked `// ed:`:

1. `public/js/i18n.js`: the editor's keys of part 14, in their own block.
2. `src/app.js`: the routes call your finish rules module (the same numbers the editor uses) for a saved design, the
   cart quote and the print files (one file per finish and per foil colour, named with the pass's readable name:
   `src/printfiles.js`, `FORMATS` / `makeFile`); it passes the design's finishes through. The refusals' words are
   the main chat's.
3. `public/js/common.js`: the draft and the cart item carry the finishes (each part's pass id and colour) and the
   black card as a paper.
4. `src/products.js`: only the editor-side per-product settings, if the main chat's catalogue part has not put them
   there; the catalogue itself (packs, papers, prices) is the main chat's.
5. `public/css/styles.css`, `#check-chip` scope (section 1 C, fact 3).

Agree the shape of the data with the main chat on issue #340 before you write it (see open point 1).

### Part 14. The words

New and changed keys go to `public/js/i18n.js`; the English and the Arabic below are final. Numbers through
`POD.num`, money through `POD.money` («١٬٥٠٠ ج.م.» / “EGP 1,500”); counted texts in four forms (one, two, few,
many). The mock holds the same words in `mock/finish-words.js` (reference: do not copy it by hand).

**The names** (`names.md`), the foil colours and the thirteen passes:

| Key | English | Arabic |
|---|---|---|
| `finish.spotuv` | Flat gloss | لمعة مسطّحة |
| `finish.spotuv.sub` | Spot UV | سبوت يو في |
| `finish.spotuv.help` | A clear flat shine on the parts you choose. | لمعة شفافة مسطّحة على الأجزاء اللي تختارها. |
| `finish.raisedgloss` | 3D raised gloss | لمعة بارزة 3D |
| `finish.raisedgloss.sub` | Raised spot UV | سبوت يو في بارز |
| `finish.raisedgloss.help` | A clear raised shine you can feel. | لمعة شفافة بارزة بتحسّها بإيدك. |
| `finish.raisedfoil` | Raised foil | فويل بارز |
| `finish.raisedfoil.sub` | 3D foil | فويل 3D |
| `finish.raisedfoil.help` | Raised shiny metal in the colour you pick; you can feel it. | معدن لامع بارز باللون اللي تختاره، بتحسّه بإيدك. |
| `finish.hotfoil` | Hot foil | بصمة فويل |
| `finish.hotfoil.sub` | Foil stamping | هوت فويل |
| `finish.hotfoil.help` | Flat shiny metal pressed into the paper, in the colour you pick. | معدن لامع مسطّح مبصوم على الورق، باللون اللي تختاره. |
| `finish.plain` | Plain | عادي |
| `finish.plain.help` | Printed only, no finish. | طباعة بس، من غير تشطيب. |
| `finish.spotuv.short` | Flat gloss | لمعة مسطّحة |
| `finish.raisedgloss.short` | Raised gloss | لمعة بارزة |
| `finish.raisedfoil.short` | Raised foil | فويل بارز |
| `finish.hotfoil.short` | Hot foil | بصمة فويل |
| `finish.from` | From {n} | من {n} |
| `finish.from.sheets` | From {n} sheets | من {n} ورقة |
| `finish.from.folders` | From {n} folders | من {n} فولدر |
| `finish.withColour` | {finish}, {colour} | {finish} {colour} |
| `foil.colour` | Foil colour | لون الفويل |
| `foil.glitter` | Glitter | جليتر |
| `foil.gold` | Gold | ذهبي |
| `foil.holo` | Holographic | هولوجرام |
| `foil.rosegold` | Rose gold | روز جولد |
| `foil.silver` | Silver | فضي |
| `foil.white` | White | أبيض |
| `paper.blackcard` | Black card | كارت أسود |
| `pass.hotfoil-glitter` | Hot foil, glitter | بصمة فويل جليتر |
| `pass.hotfoil-gold` | Hot foil, gold | بصمة فويل ذهبي |
| `pass.hotfoil-holo` | Hot foil, holographic | بصمة فويل هولوجرام |
| `pass.hotfoil-rosegold` | Hot foil, rose gold | بصمة فويل روز جولد |
| `pass.hotfoil-silver` | Hot foil, silver | بصمة فويل فضي |
| `pass.hotfoil-white` | Hot foil, white | بصمة فويل أبيض |
| `pass.raisedfoil-glitter` | Raised foil, glitter | فويل بارز جليتر |
| `pass.raisedfoil-gold` | Raised foil, gold | فويل بارز ذهبي |
| `pass.raisedfoil-holo` | Raised foil, holographic | فويل بارز هولوجرام |
| `pass.raisedfoil-rosegold` | Raised foil, rose gold | فويل بارز روز جولد |
| `pass.raisedfoil-silver` | Raised foil, silver | فويل بارز فضي |
| `pass.raisedgloss` | 3D raised gloss | لمعة بارزة 3D |
| `pass.spotuv` | Flat gloss | لمعة مسطّحة |

**The editor's words** (part 2 of 2 has the black card's, the preview's and the proof's):

| Key | English | Arabic |
|---|---|---|
| `finish.added` | {finish}: +{price} {for}. | {finish}: +{price} {for}. |
| `finish.back` | Finishes | التشطيبات |
| `finish.back.aria` | Back to the finishes | ارجع للتشطيبات |
| `finish.changePaper` | Change the paper | غيّر الورق |
| `finish.check.big` | A big solid area of {finish} ({w} × {h} mm): printers and workshops advise against it. Split it up or add a pattern. | مساحة كبيرة مصمتة من {finish} ({w} × {h} مم): المطابع والورش بتنصح تتجنّبها. قسّمها أو اعمل فيها شكل. |
| `finish.check.edge` | {name} is too close to the edge. Keep {mm} mm from the edge free of finishes. | {name} قريب من الحافة. سيب {mm} مم من الحافة من غير تشطيبات. |
| `finish.check.fold` | {name} is on the fold. Keep {mm} mm next to the fold free of finishes. | {name} على الطيّة. سيب {mm} مم جنب الطيّة من غير تشطيبات. |
| `finish.check.gap` | The gap between {a} and {b} is small ({mm} mm). Leave {min} mm so they don't join. | الفاصل بين {a} و{b} صغير ({mm} مم). سيب {min} مم على الأقل عشان ما يلزقوش في بعض. |
| `finish.check.lineStop` | The line of {name} is too thin for {finish} ({mm} mm). It must be at least {min} mm. | خط {name} رفيع أوي على {finish} ({mm} مم). لازم {min} مم على الأقل. |
| `finish.check.lineWarn` | The line of {name} is a little thin for {finish} ({mm} mm). {min} mm or more is best. | خط {name} رفيع شوية على {finish} ({mm} مم). الأفضل {min} مم أو أكتر. |
| `finish.check.mixGap` | {a} and {b} have different finishes and are very close ({mm} mm). Leave {min} mm between them. | {a} و{b} بتشطيبين مختلفين وقريبين أوي من بعض ({mm} مم). سيب {min} مم بينهم. |
| `finish.check.off` | {finish} isn't available now. Pick another finish for {parts}. | {finish} مش متاح دلوقتي. اختار تشطيب تاني لـ {parts}. |
| `finish.check.overlap` | {a} and {b} are on top of each other with two finishes. One spot takes one finish: move one of them. | {a} و{b} فوق بعض بتشطيبين. المكان الواحد بياخد تشطيب واحد: حرّك واحد منهم. |
| `finish.check.photo` | {name} is over a photo. Photos can't take a finish. | {name} فوق صورة. الصور مش بتاخد تشطيبات. |
| `finish.check.soft` | {name} has {what}. A finish is always solid, so make it one flat colour with no {what}. | {name} فيه {what}. التشطيب دايمًا كامل، فخلّيه لون واحد من غير {what}. |
| `finish.check.textStop` | {name} is too small for {finish} ({pt}). It must be at least {min} to go on. | {name} صغير أوي على {finish} ({pt}). لازم يبقى {min} على الأقل عشان تكمّل. |
| `finish.check.textWarn` | {name} ({pt}) may not come out clear in {finish}. {min} or more is best. | {name} ({pt}) ممكن مايطلعش واضح بـ {finish}. الأفضل {min} أو أكتر. |
| `finish.check.tooMany.few` | This design has more than {n} finishes. Remove one to go on. | التصميم ده فيه أكتر من {n} تشطيبات. شيل واحد عشان تكمّل. |
| `finish.check.tooMany.many` | This design has more than {n} finishes. Remove one to go on. | التصميم ده فيه أكتر من {n} تشطيب. شيل واحد عشان تكمّل. |
| `finish.check.waiting` | {name} has no finish yet. Pick one, or delete it. | {name} لسه من غير تشطيب. اختار واحد أو امسحه. |
| `finish.check.white` | {name} is white foil on {paper}: it will hardly show. | {name} فويل أبيض على {paper}: مش هيبان تقريبًا. |
| `finish.chip` | {count} · +{price} | {count}، +{price} |
| `finish.count.few` | {n} finishes | {n} تشطيبات |
| `finish.count.many` | {n} finishes | {n} تشطيب |
| `finish.count.one` | 1 finish | تشطيب واحد |
| `finish.count.two` | 2 finishes | تشطيبين |
| `finish.empty` | No finishes yet. Tap any word, shape or logo. | لسه مفيش تشطيبات. دوس على أي كلمة أو شكل أو لوجو. |
| `finish.foilNote` | Foil takes the place of the print colour on this part. | الفويل بياخد مكان لون الطباعة على الجزء ده. |
| `finish.follows` | A finish follows its part if you change or move it. | التشطيب بيمشي مع الجزء لو غيّرته أو حرّكته. |
| `finish.for.folders` | for {n} folders | لـ {n} فولدر |
| `finish.for.sheets` | for {n} sheets | لـ {n} ورقة |
| `finish.fxOff` | Text styles don't show under foil. The style comes back if you remove the foil. | شكل النص مش بيبان تحت الفويل. هيرجع لو شلت الفويل. |
| `finish.go` | Choose where on the design | اختار الأماكن على التصميم |
| `finish.gone` | No {finish} on your design now: −{price}. | مفيش {finish} في تصميمك دلوقتي: −{price}. |
| `finish.inDesign` | In your design: {what} | في تصميمك: {what} |
| `finish.inUse` | In use, no extra cost | مستخدم، من غير زيادة |
| `finish.inUse.short` | In use | مستخدم |
| `finish.kept` | The finishes you placed earlier are kept ({count}). | التشطيبات اللي حطّيتها قبل كده محفوظة ({count}). |
| `finish.kept.back` | Bring them back +{price} | رجّعها +{price} |
| `finish.kept.backDone` | Your finishes are back. | تشطيباتك رجعت. |
| `finish.kept.drop` | Delete them | امسحها |
| `finish.kept.dropDone` | The kept finishes are deleted. | التشطيبات المحفوظة اتمسحت. |
| `finish.lamChanged` | We changed the lamination to matte for {finish}. | خلّينا السلوفان مط عشان {finish}. |
| `finish.layer` | Finishes | تشطيبات |
| `finish.layerName` | {side} finishes | تشطيبات {side} |
| `finish.layerNote` | Tap any word, shape or logo to give it a finish. Your print stays visible underneath. | دوس على أي كلمة أو شكل أو لوجو عشان تدّيه تشطيب. الطباعة بتفضل ظاهرة تحته. |
| `finish.legend.none` | No finishes here | ممنوع التشطيبات هنا |
| `finish.less.body.folders` | Finishes are made from {n} folders up. With {have}, your design is made without finishes. We keep where you put them in case you go back to {n}. | التشطيبات بتتعمل من {n} فولدر وطالع. بـ {have} تصميمك هيتعمل من غير تشطيبات. هنفتكر أماكنها لو رجعت لـ {n}. |
| `finish.less.body.sheets` | Finishes are made from {n} sheets up. With {have}, your design is made without finishes. We keep where you put them in case you go back to {n}. | التشطيبات بتتعمل من {n} ورقة وطالع. بـ {have} تصميمك هيتعمل من غير تشطيبات. هنفتكر أماكنها لو رجعت لـ {n}. |
| `finish.less.done` | The finishes are off your order. We keep them if you go back to {n}. | التشطيبات اتشالت من الطلب. هنفتكرها لو رجعت لـ {n}. |
| `finish.less.no.folders` | Keep {n} folders | خلّيها {n} فولدر |
| `finish.less.no.sheets` | Keep {n} sheets | خلّيها {n} ورقة |
| `finish.less.only.few` | {n} parts are a finish only, so they will not show. | {n} أجزاء تشطيب بس، فمش هيبانوا. |
| `finish.less.only.many` | {n} parts are a finish only, so they will not show. | {n} جزء تشطيب بس، فمش هيبانوا. |
| `finish.less.only.one` | 1 part is a finish only, so it will not show. | جزء واحد تشطيب بس، فمش هيبان. |
| `finish.less.only.two` | 2 parts are a finish only, so they will not show. | جزئين تشطيب بس، فمش هيبانوا. |
| `finish.less.title` | Go under {n}? | تقلّل العدد عن {n}؟ |
| `finish.less.yes` | Go on without finishes | كمّل من غير تشطيبات |
| `finish.list` | Finishes on your design | التشطيبات في تصميمك |
| `finish.logo` | This logo has a transparent background: its whole solid shape takes the finish. | اللوجو ده بخلفية شفافة: الشكل كله هياخد التشطيب. |
| `finish.logoFoil` | The whole logo becomes foil in one colour. | اللوجو كله هيبقى فويل بلون واحد. |
| `finish.max.few` | One design takes up to {n} finishes. Each foil colour counts as one. | التصميم الواحد بياخد لحد {n} تشطيبات. كل لون فويل بيتحسب تشطيب. |
| `finish.max.many` | One design takes up to {n} finishes. Each foil colour counts as one. | التصميم الواحد بياخد لحد {n} تشطيب. كل لون فويل بيتحسب تشطيب. |
| `finish.meter` | {finish} covers {pct}% of the {side} | {finish} على {pct}٪ من {side} |
| `finish.meter.busy` | {finish} covers — of the {side} | {finish} على — من {side} |
| `finish.meter.stop` | Too much {finish}. It must be under {pct}% to go on. | {finish} كتير أوي. لازم أقل من {pct}٪ عشان تكمّل. |
| `finish.meter.stopTag` | Too much | كتير أوي |
| `finish.meter.warn` | A lot of {finish} on the {side}. Use less so it comes out well. | {finish} كتير على {side}. قلّل عشان يطلع مظبوط. |
| `finish.meter.warn.gloss` | A lot of {finish}: the copies can stick together. Use less. | {finish} كتير: النسخ ممكن تلزق في بعض. قلّل منها. |
| `finish.meter.warnTag` | A lot | كتير |
| `finish.minAsk.no` | Not now | مش دلوقتي |
| `finish.minAsk.title.folders` | Make it {n} folders? | تخلّيها {n} فولدر؟ |
| `finish.minAsk.title.sheets` | Make it {n} sheets? | تخلّيها {n} ورقة؟ |
| `finish.minDone.folders` | Now {n} folders. Finishes are open. | بقت {n} فولدر. التشطيبات اتفتحت. |
| `finish.minDone.sheets` | Now {n} sheets. Finishes are open. | بقت {n} ورقة. التشطيبات اتفتحت. |
| `finish.minGo.folders` | Make it {n} folders for {price} | خلّيها {n} فولدر بـ {price} |
| `finish.minGo.sheets` | Make it {n} sheets for {price} | خلّيها {n} ورقة بـ {price} |
| `finish.minWhy.folders` | Finishes are made from {n} folders up. | التشطيبات بتتعمل من {n} فولدر وطالع. |
| `finish.minWhy.sheets` | Finishes are made from {n} sheets up. | التشطيبات بتتعمل من {n} ورقة وطالع. |
| `finish.noPrice` | Not available for this quantity | مش متاح للعدد ده |
| `finish.notWith` | {finish} doesn't work with {paper}. | {finish} مش مع {paper}. |
| `finish.onePicture` | Your design is one picture, so its parts can't be tapped. Draw the shapes or type the words you want with a finish. | تصميمك صورة واحدة، فمش هينفع تدوس على أجزائه. ارسم الأشكال أو اكتب الكلام اللي عايزه بتشطيب. |
| `finish.only` | Finish only, no print | تشطيب بس، من غير طباعة |
| `finish.only.short` | Finish only | تشطيب بس |
| `finish.paid` | This order is paid with these finishes. You can move or resize them, not add or remove one. | الطلب ده مدفوع بالتشطيبات دي. تقدر تحرّكها أو تكبّرها، بس مش هينفع تزوّد أو تشيل تشطيب. |
| `finish.paperAsk.body.many` | {list} don't work with {paper}. They leave your design if you change. | {list} مش مع {paper}. هيتشالوا من تصميمك لو غيّرت. |
| `finish.paperAsk.body.one` | {finish} doesn't work with {paper}. It leaves your design if you change. | {finish} مش مع {paper}. هيتشال من تصميمك لو غيّرت. |
| `finish.paperAsk.no` | Keep {paper} | خلّيه {paper} |
| `finish.paperAsk.title` | Change to {paper}? | تغيّر الورق لـ {paper}؟ |
| `finish.paperAsk.yes` | Change the paper anyway | غيّر الورق برضه |
| `finish.parts.few` | {n} parts | {n} أجزاء |
| `finish.parts.many` | {n} parts | {n} جزء |
| `finish.parts.one` | 1 part | جزء واحد |
| `finish.parts.two` | 2 parts | جزئين |
| `finish.perColour` | +{price} per colour | +{price} للّون |
| `finish.photo` | Photos can't take a finish. Use a logo with a transparent background, or a shape. | الصور مش بتاخد تشطيبات. استخدم لوجو بخلفية شفافة أو شكل. |
| `finish.pick` | Finish for {name} | تشطيب {name} |
| `finish.pickOne` | Pick a finish for this part. | اختار تشطيب للجزء ده. |
| `finish.printNote` | Tap Finishes to give a part of your design gloss or foil. | دوس تشطيبات عشان تدّي جزء من تصميمك لمعة أو فويل. |
| `finish.removeAll` | Remove from every part | شيله من كل الأجزاء |
| `finish.removedAll` | We removed {finish} from {parts}. | شيلنا {finish} من {parts}. |
| `finish.rowHelp` | Make parts of your design shine or stand out: gloss or foil, only where you choose. Each finish you use has its own price. | خلّي أجزاء من تصميمك تلمع أو تبرز: لمعة أو فويل، على الأجزاء اللي تختارها بس. كل تشطيب تستخدمه له سعره. |
| `finish.shapeHint` | Shapes and text you add here are a finish only, with no print under them. | الأشكال والكلام اللي بتضيفه هنا تشطيب بس، من غير طباعة تحته. |
| `finish.show` | Show on the design | ورّيني على التصميم |
| `finish.side.back` | back | ضهر الفولدر |
| `finish.side.front` | front | وش الفولدر |
| `finish.side.outside` | outside | الفولدر من بره |
| `finish.side.sheet` | sheet | الورقة |
| `finish.stop.few` | {n} things about the finishes on the {side} must be fixed before you add to cart. | في {n} حاجات في تشطيبات {side} لازم يتصلّحوا قبل ما تضيف للسلة. |
| `finish.stop.many` | {n} things about the finishes on the {side} must be fixed before you add to cart. | في {n} حاجة في تشطيبات {side} لازم يتصلّحوا قبل ما تضيف للسلة. |
| `finish.stop.one` | One thing about the finishes on the {side} must be fixed before you add to cart. | في حاجة واحدة في تشطيبات {side} لازم تتصلّح قبل ما تضيف للسلة. |
| `finish.stop.two` | Two things about the finishes on the {side} must be fixed before you add to cart. | في حاجتين في تشطيبات {side} لازم يتصلّحوا قبل ما تضيف للسلة. |
| `finish.sum` | Finishes ({count}): +{price} | التشطيبات ({count}): +{price} |
| `finish.tag.max` | Limit reached | وصلت للحد |
| `finish.tag.not` | Not with {finish} | مش مع {finish} |
| `finish.tag.paper.cream` | Not on cream | مش على كريمي |
| `finish.tag.paper.gloss` | Not on glossy | مش على لامع |
| `finish.tag.paper.kraft` | Not on kraft | مش على كرافت |
| `finish.tag.paper.matte` | Not on matte | مش على مطفي |
| `finish.tag.paper.white` | Not on white | مش على أبيض |
| `finish.total` | Total | الإجمالي |
| `finish.what.clear` | see-through parts | شفافية |
| `finish.what.gradient` | a gradient | تدرّج |
| `finish.what.shadow` | a shadow | ظل |
| `finish.zoomHint` | This part is small on screen. Pinch to zoom in and see its finish. | الجزء ده صغير على الشاشة. كبّر بالإصبعين عشان تشوف التشطيب. |
| `foil.pick` | Pick a foil colour to apply it. | اختار لون الفويل عشان يتحط. |
| `foil.tickNote` | A ticked colour is already in use: no extra cost. | اللون اللي عليه صح مستخدم قبل كده: من غير زيادة. |
| `foil.title` | {finish}: +{price} per colour | {finish}: +{price} للّون |
| `foil.title.one` | {finish}: +{price} | {finish}: +{price} |
| `fx.gold.print` | Gold gradient (print) | تدرّج ذهبي (طباعة) |
| `finish.words` | Finishes | التشطيبات |
| `black.check.photos.one` | 1 photo is hidden: photos are not made on the black card. | صورة واحدة متخبّية: الصور مش بتتعمل على الكارت الأسود. |
| `black.check.photos.two` | 2 photos are hidden: photos are not made on the black card. | صورتين متخبّيين: الصور مش بتتعمل على الكارت الأسود. |
| `black.check.photos.few` | {n} photos are hidden: photos are not made on the black card. | {n} صور متخبّيين: الصور مش بتتعمل على الكارت الأسود. |
| `black.check.photos.many` | {n} photos are hidden: photos are not made on the black card. | {n} صورة متخبّيين: الصور مش بتتعمل على الكارت الأسود. |
| `black.tag` | Not on black | مش على الأسود |
| `black.packWhy` | The black card is made from {n} folders up. Pick another paper for fewer. | الكارت الأسود بيتعمل من {n} فولدر وطالع. اختار ورق تاني لو عايز أقل. |
| `black.minWhy` | The black card is made from {n} folders up. | الكارت الأسود بيتعمل من {n} فولدر وطالع. |

**Today's words reused, not changed:**

| Key | English | Arabic |
|---|---|---|
| `bar.wholeItem` | See the whole item | شوف القطعة كلها |
| `check.nothing` | Nothing to check yet | لسه مفيش حاجة تتفحص |
| `check.ok` | Ready to print | جاهز للطباعة |
| `check.ok.make` | Ready to make | جاهز للتنفيذ |
| `checkAsk.add` | Add to cart anyway | أضف للسلة برضه |
| `checkAsk.fix` | Go back and fix | ارجع أصلّح |
| `checkAsk.title` | Please check before ordering | من فضلك راجع قبل الطلب |
| `cp.undo` | Undo | تراجع |
| `draft.fullLater` | Not now | مش دلوقتي |
| `emb.print` | Print | طباعة |
| `fx.gold` | Gold | ذهبي |
| `gloss.check.more` | and {n} more like this. | و{n} حاجة تانية زي دي. |
| `gloss.days` | Produced for you. | بينتج مخصوص ليك. |
| `gloss.included` | Matte lamination is included in the price. | السلوفان المط داخل في السعر. |
| `gloss.meter.ok` | Good | تمام |
| `gloss.pt.few` | {n} pt | {n} نقط |
| `gloss.pt.many` | {n} pt | {n} نقطة |
| `gloss.pt.one` | 1 pt | نقطة واحدة |
| `gloss.pt.two` | {n} pt | نقطتين |
| `gloss.what.paper` | the paper to matte | الورق مط |
| `gloss.zone.edge` | Edge | حافة |
| `gloss.zone.fold` | Fold | طيّة |
| `qty.copies.few` | {n} copies | {n} نسخ |
| `qty.copies.many` | {n} copies | {n} نسخة |
| `qty.copies.one` | 1 copy | نسخة واحدة |
| `qty.copies.two` | 2 copies | نسختين |
| `qty.copiesFor.few` | for {n} copies | لـ {n} نسخ |
| `qty.copiesFor.many` | for {n} copies | لـ {n} نسخة |
| `qty.copiesFor.one` | for 1 copy | لنسخة واحدة |
| `qty.copiesFor.two` | for 2 copies | لنسختين |

Reused as today: the site's «made» twins (`.make`) on a black folder, `msg.network`, `msg.requestFailed`, `POD.ask`.

## 3. Open points and known limits

1. **Data shape.** The spec says what she sees, not the fields. Recommendation: each part carries `{ pass, colour }`;
   the cart item carries a list of `{ pass, parts }`; the server prices from that list and the quantity, never from
   the client's total. Settle it with the main chat on #340 before either of you codes.
2. **Numbers are samples** (fact 4) until the printer's quote; so are the pack prices; no days are added.
3. **Not checked in the design:** a phone set to dark; widths 390 and 412; cream and kraft with the new looks;
   English twins other than f11; focus order, visible focus, accessible names and Escape (the mock was not opened as
   a page); library documentation (Context7 was not reachable; read Fabric.js 5.3.0's before you code).
4. **No current picture of:** the list sheet (f08), lowering to 500 with finishes and bringing them back (f26, f27),
   the finish that does not go with the paper (f30), the limit reached. Build from the words.
5. **Out of scope here:** the preview, the proof's views and the black folder card (`handoff-editor-2.md`); the
   dashboard; the main chat's parts (catalogue, prices, server rules, cart, order page, invoice, emails):
   `handoff-main-customer.md`.
6. Nothing here changes `CLAUDE.md`: prepayment only; nothing printed in house (every finish is done at a
   «المطبعة / الورشة»; «بينتج مخصوص ليك»); foil is the printer's, not ours.
