# UX spec, the customer's side: finishes on letterheads and folders, and the black folder (#340)

UX designer, 5 Dec 2026. Branch `uiux/design-work`. Reading and writing only: no code changed, no server run, nothing
on the live site. Names are in `names.md` (same folder); this file uses them and never renames them.

**Corrected 5 Dec 2026, 19:10 Cairo**, after the design-system check (`ds-check-customer.md`, its 17 fixes), the
chief of staff's rulings and Management's four answers of 19:02 (`rulings.md`). Section 14 lists what changed. Where
this file and the check differ on a size, a look or a part's name, the check stands (ruling 1).

**Added 5 Dec 2026, 19:55 Cairo, after the first pictures** (f14, f15, the parts sheet; the check's section 7;
rulings 17 to 21): section 15. Three wordings changed and one new question (13).

**Added 6 Dec 2026, 00:45 Cairo, after the four lots' pictures** (`notes-fa.md` to `notes-fd.md`, rulings 22 to 25):
section 16. No new question for Management.

**Decided, not asked again** (`CLAUDE.md` "Finishes on paper", `docs/finishes/plan.md`, #339): only letterheads and
folders; four finishes (flat gloss, 3D raised gloss, raised foil in 5 colours, hot foil in 6), mixed on one design,
several foil colours; each finish and each foil colour priced on its own; from 1,000 copies of the item in total;
below that the finishes are greyed with the reason; black is a real black card, folders only, from 1,000, no ink on
it; no "let our team place it"; nothing made in house; prepayment only; no days added for a finish.

**Decided by Management on 5 Dec 2026, 19:02 Cairo** (`rulings.md` 13 to 16; his words: "B. 1. Yes. 2.yes. 3.yes.
4.yes"): words on a black folder may take any of the four finishes, hot foil preselected; folders take finishes on
the outside only, front and back alike at one price, never on the spine, nothing inside or on the pocket for now;
no "switch it on" step (a finish or a foil colour joins the price when first used and leaves with its last part,
its price shown before she taps); a white design moved onto black becomes hot foil in one colour she picks (gold
preselected), photos hidden, not deleted, back if she returns to another paper.

**Numbers.** Every number in this file (`{min}`, `{pt}`, `{mm}`, `{pct}`, `{price}`, `{n}`) is a setting. Where a
number is the printer's or workshop's to give, the row says **printer's number**. The pictures use the approved #306
placeholders and sample prices, said to be samples in the sheet's text, never drawn as a label inside a screen.

---

## 1. Users and goal

- **Who:** an office manager, a secretary or a small-business owner ordering stationery for a company. Mostly on a
  phone (360 px), Arabic first; larger orders are often finished on a computer (1366 px). She knows foil and gloss
  from business cards she has held («فويل دهبي», «سبوت»), not the trade's words for them.
- **Goal:** make the logo, the company name or a line shine or stand out, in the colour she wants; see it before
  paying, as it will really look; know what each finish adds to the price before she taps it; not be refused at the
  end.
- **She already knows** (from today's editor): the paper swatches, the pack chips, tapping a part, the
  «طباعة | تطريز» pill, the check chip and its list, the preview's tabs, the proof's tick.
- **A black folder:** she wants a black folder with a gold or white logo. She does not know that nothing is printed
  in ink on black card. The screen must say so once, plainly, and then let her work.
- **Others who read her choices:** Operations and the printer or workshop (the dashboard's side, another spec).
- Paying in advance only; the total is on screen at every step. The customer reads «بينتج مخصوص ليك».

---

## 2. What carries over from the approved raised-gloss design, and what changes

| Approved for #306 (both sheets) | Here |
|---|---|
| A layer of its own, reached by the pill on the design area (`#method-pill`) and chips in the panel (`#method-field`) | **Kept.** The halves read «طباعة \| تشطيبات» / “Print \| Finishes”. |
| The print shown as a 50% ghost under the layer; printed parts can only be tapped there, never moved | **Kept.** |
| A finish is a linked twin of its part: it follows the part when she edits or moves it; delete removes both; Undo brings both back | **Kept**, for every finish. |
| Tapping a part turns gloss on or off (one finish) | **Changed:** tapping a part selects it and opens the **finish row** (five choices; a foil then asks its colour). One part has one finish. |
| The tick row «اللمعة على ده» in `#el-strip` (phone) / top of the properties panel (computer) | **Becomes the finish row**, in the same two places. |
| An option row with side chips (Front / Both sides) that she turns on first, priced by side | **Replaced.** No "turn on" step: **the price follows use**. A finish (or a foil colour) is added to the price the moment its first part gets it, and leaves the price when its last part loses it. Its price is on its choice before she taps. |
| Photos never take gloss; a logo with a transparent background shines as its whole solid shape | **Kept**, for every finish. |
| Gloss-only shapes and text (no ink under them) | **Kept**: "finish only" shapes and text, any finish. |
| Violet tint with hatch, outline, white halo, sparkle mark | **Kept for the two clear glosses**, unchanged; 3D raised gloss gains a **lift edge** so it is told from flat gloss; foils show their own metal colour. Section 5. |
| Coverage meter (text, tag, bar with two ticks; «—» while dragging) | **Kept as the component**; one row per finish in use, the worst row where there is room for one only. Section 6. |
| No-finish edge band, fold band, labels that show then fade, the legend | **Kept**; the folder adds its spine band. |
| Checks: text size, line, gap, edge, fold, big solid area, gradient or shadow, over a photo, coverage; first three of a kind then "and {n} more" | **Kept, applied per finish**; three new ones (two finishes too close, two finishes on top of each other, too many finishes). Section 6. |
| A stop blocks "Add to cart" (jump to the side, red toast); warnings go to the "please check" dialog and travel with the design | **Kept.** |
| Preview: sheen in Realistic and 3D, a tab with three views | **Kept**; the tab reads «التشطيبات», with a filter to see one finish at a time. Section 4.5. |
| Proof: three views per side, a second tick | **Kept**; the tick names the finishes and their colours. |
| Matte paper and matte lamination needed for gloss; matte lamination included in the gloss price | **A setting per finish and per paper** (printer's facts). Hot foil goes on every paper (decided). Section 6.3. |
| Turning it off hides the gloss, never deletes it; nothing is priced silently | **Kept** as the rule for going under 1,000 and coming back. |
| The black business card (black printed on white, a locked black background layer) | **Dead.** The black folder is real black card: no background layer, no ink at all. Section 4.6. |
| "Let our team place the gloss", the fee, the team proof | **Dead.** Nothing of it appears anywhere. |
| Extra days line | **None** (his "B", and the plan). The line under the row is «بينتج مخصوص ليك.» only. |

Existing components reused (named so nothing new is invented): pack chips and option chips (`.chip`), the
greyed-by-another-choice chip (`.chip.gloss-off` + `.gloss-tag`: dashed, a word, never struck through), paper
swatches (`.swatch`, `.gloss-off`), the pill (`#method-pill .side-tab`) and its one-line note slot (`#gloss-note`),
`#method-field` chips, the element strip (`#el-strip`), the meter (`.gloss-meter`: `gm-row`, `gm-tag`, `gm-track`),
the check chip and sheet (`#sec-check`), the legend in the print check, the toast with an action
(`toast(text, …, { label, run })`), the confirm dialog (`POD.ask`), the "please check" dialog (`checkAsk.*`), the
preview's tabs and view strip (`.pv-tabs`, `#pv-gviews`), the proof's summary (`dl.proof-spec`) and view group, the
quantity chips (`.qty-chip`), the invoice's sub-rows (`tr.inv-sub`). The cart's colour dot (`.qty-dot`) is **not**
used for a finish: every page shows the one finish mark (ruling 3).

New, and why it cannot be avoided (all proposed; the class names are the design-system check's, prefix `finish-`,
never `fin-`, which is the finance screens'): the **finish mark** (`.finish-mark`, one 16 px mark per finish, the
same on every page); the **finish row** of five **finish cards** (`.finish-opt`) and the **named foil colours**
(`.foil-sw`); the **information rows** in the product sheet (`.finish-row`); the **list of finishes in the design**
with prices; the **black-card move dialog** (`dialog.move-ask`); the **finishes block** under an item in the cart
and the order page (`.finish-lines`); the preview's legend (`.pv-legend`); the greyed half of the pill; one more
sub-row kind on the invoice.

---

## 3. Journeys

Ways in (all customer): product page → editor; a ready design; a saved draft; «عدّل» from the cart; the revise link
after an order; a view-only share link. Search and notifications do not open the editor. «اليوم» is the dashboard's.
Way back at every step: the phone's Back closes the open sheet, dialog or preview first, then leaves the editor with
the draft kept; Undo and Redo cover every finish change (one step each).

### Journey A. A letterhead with four finishes (phone 360, Arabic)

1. She opens «ورق مراسلات (ليترهيد)» with her design: a logo, the company name, a thin line, a band at the foot,
   the address.
2. She opens the product sheet. Paper «أبيض». Packs: «100 ورقة», «250 ورقة», «500 ورقة», and the new
   «1000 ورقة», «2000 ورقة», «5000 ورقة». She picks 1,000.
3. Under the packs, the row «التشطيبات»: the four finishes as a quiet list, each with what it adds for this
   quantity («لمعة مسطّحة +٦٠٠ ج.م.», «فويل بارز +١٬١٠٠ ج.م. للّون»…), the help line, and the button
   «اختار الأماكن على التصميم».
4. She taps the button. The sheet closes; the pill «طباعة | تشطيبات» is on the design area with «تشطيبات»
   chosen. The print fades to a ghost; the edge band is drawn; the line under the pill says nothing has a finish
   yet.
5. She taps the logo. It is selected; the finish row opens under the element bar: five cards in three columns
   by two rows, the name on one line and its mark and price under it: «عادي» (chosen), «لمعة مسطّحة» +٦٠٠ ج.م.,
   «لمعة بارزة 3D» +٩٠٠ ج.م., «فويل بارز» +١٬١٠٠ ج.م., «بصمة فويل» +٨٠٠ ج.م. The meter steps aside while this
   row is open.
6. She taps «فويل بارز». The five colours take the cards' place, at the same height, under the title «فويل
   بارز: +١٬١٠٠ ج.م. للّون» and a back link «التشطيبات»: five named cards, ذهبي، فضي، روز جولد، هولوجرام، جليتر.
   Nothing is applied yet; one line: «اختار لون الفويل عشان يتحط.»
7. She taps «ذهبي». The logo turns raised gold on the canvas. A toast: «فويل بارز ذهبي: +١٬١٠٠ ج.م. لـ ١٬٠٠٠
   نسخة.» with «تراجع». The total in the buy bar goes from ١٬٥٠٠ to ٢٬٦٠٠. A chip appears at the far end of the
   pill's row: «تشطيب واحد، +١٬١٠٠ ج.م.». One line under the row: «اللوجو كله هيبقى فويل بلون واحد.»
8. She taps the company name → «لمعة بارزة 3D». The name keeps its navy ink and gets the raised clear shine.
   Toast with its price; total ٣٬٥٠٠.
9. She taps the thin line → «بصمة فويل» → «فضي». Six colours here (white is the sixth). Total ٤٬٣٠٠.
10. She taps the band at the foot → «لمعة مسطّحة». Total ٤٬٩٠٠. Chip: «٤ تشطيبات، +٣٬٤٠٠ ج.م.».
11. She taps a second word and gives it «فويل بارز»: the card says «مستخدم», and «ذهبي» carries a tick (one
    line under the colours says a tick means no extra cost) and is already chosen. No toast; the total does not
    move.
12. She taps the chip. The sheet «التشطيبات في تصميمك» lists: the pack and its price, each finish with its parts
    and its price, and the total. She taps «فويل بارز ذهبي»: its two parts pulse on the canvas.
13. The check chip says «٢ للمراجعة». She opens it: the meter rows (all four here), then the list (a 9 pt address she gave hot
    foil: a warning; the band too close to the edge: a stop). She taps each; the part is selected; she fixes them.
14. She taps the preview: Realistic shows each finish in its look. «ثلاثي الأبعاد»: the sheet turns slowly and
    the light runs over the gloss and the foil. The tab «التشطيبات» shows three views and lets her see one finish
    alone.
15. «أضف إلى السلة». No stop left: the item goes to the cart with its finishes listed under it.
16. Checkout: she must approve the proof (two ticks), then pays by transfer as today.

### Journey B. Under 1,000 (phone 360, Arabic)

1. She has 500 sheets chosen. In the product sheet the row «التشطيبات» shows the four finishes as plain rows,
   each with the tag «من ١٬٠٠٠» where its price would be, one reason line, and the button «خلّيها ١٬٠٠٠ ورقة بـ
   ١٬٥٠٠ ج.م.».
2. On the design area the pill is there; its «تشطيبات» half is greyed with the same tag. Tapping it opens a
   dialog: the title «تخلّيها ١٬٠٠٠ ورقة؟», the reason, and two buttons, «خلّيها ١٬٠٠٠ ورقة بـ ١٬٥٠٠ ج.م.» and
   «مش دلوقتي».
3. She taps the first button. The quantity becomes one pack of 1,000 (her other quantity lines are replaced). Toast:
   «بقت ١٬٠٠٠ ورقة. التشطيبات اتفتحت.» with «تراجع». The row and the pill half are live.
4. Later, with four finishes placed, she picks the 500 pack again. A dialog asks first («تقلّل العدد عن ١٬٠٠٠؟»),
   says the design will be made without finishes and that their places are kept. «كمّل من غير تشطيبات» or
   «خلّيها ١٬٠٠٠ ورقة».
5. She confirms. The finishes leave the canvas and the price; foil parts go back to their print colour; parts that
   were a finish only are hidden. Toast with «تراجع».
6. She goes back to 1,000. Nothing is added by itself. The row says her earlier finishes are kept, with
   «رجّعها +٣٬٤٠٠ ج.م.» and «امسحها».

### Journey C. A folder moved onto the black card (phone 360, Arabic)

1. She opens «فولدرات شركات» with a design made on «أبيض مطفي»: a colour logo, the company name in green, a
   tagline, a photo of a building, a green band, the address on the back half.
2. 250 folders chosen: in the paper row the swatch «كارت أسود» is greyed with «من ١٬٠٠٠»; the finishes rows carry
   the same tag. A tap on the greyed swatch opens the dialog: the reason, «خلّيها ١٬٠٠٠ فولدر بـ ١٢٬٠٠٠ ج.م.» and
   «مش دلوقتي». She takes it.
3. She taps «كارت أسود». Her design has parts, so a dialog opens before anything changes: no colour printing on
   black; her 6 words, shapes and logos become hot foil in one colour (she picks it here: gold is preselected);
   her 1 photo is hidden, not deleted; gradients and shadows become solid; what it adds to the price.
4. «انقله على الأسود». The canvas is black. Every part is hot foil gold. The pill is gone: in its place one line
   says everything here is a finish. Toast «اتنقل على الكارت الأسود.» with «تراجع» (one step back to white with
   everything as it was).
5. She taps the tagline: the finish row shows the four finishes; «عادي» is greyed («مش على الأسود»).
   She picks «بصمة فويل» → «أبيض». Toast with its price.
6. She taps the band → «لمعة بارزة 3D». A line: clear gloss on black has no colour; it shows when the folder
   moves in the light.
7. She tries the Image tool with a photo: refused with a line; a logo with a transparent background is taken and
   becomes one finish. No colour button, no text styles: one line at the top of the properties says why.
8. The check list has one warning: «صورة واحدة متخبّية…», so the check chip reads «١ للمراجعة». Once she deletes
   the hidden photo (or nothing else is left to review) it reads «جاهز للتنفيذ», never «جاهز للطباعة».
9. Preview, proof, cart as in Journey A. The pack chips under 1,000 are greyed while black is chosen.

### Journey D. Back from black to a white paper

1. She taps «أبيض مطفي». No dialog (nothing is lost; one Undo returns).
2. The canvas is white. Her finishes stay as they are (foil stays foil, still priced). The hidden photo is back.
   The pill «طباعة | تشطيبات» is back, on «طباعة»; the ink tools are back.
3. Toast: «رجعنا لـ أبيض مطفي. تشطيباتك زي ما هي، والصور المخبّية رجعت.» with «تراجع».
4. A part she now sets to «عادي» takes the print colour it had before black; a part made on black takes the
   editor's usual ink for that paper.

### Journey E. Folder on a white paper, computer 1366, English

1. He opens Presentation Folders, Matte white, 1,000 folders. The panel is docked. The finishes row is under the
   packs; under it the Print | Finishes chips.
2. He chooses Finishes. The canvas shows the whole outside: the back panel on the left, the front on the right, the
   spine between them. The edge band and the spine band are drawn and labelled ("Edge", "Fold").
3. He taps the logo on the front; the finish row is at the top of the properties panel. Raised foil → Gold.
4. He drags a gloss-only border across the spine: it turns red; the list says it is on the fold. He moves it.
5. He taps a title on the back panel → Raised foil: the card says "In use" and Gold carries a tick (no extra
   cost); it is chosen at once.
6. He chooses Glossy white paper: 3D raised gloss and raised foil do not work with it (printer's setting), so the
   paper is not changed; a dialog (`POD.ask`, `finish.paperAsk.*`) names what would be lost and offers "Change the
   paper anyway" or "Keep Matte white".
7. The panel lists the finishes with prices; the meter at the top of the panel shows the worst row only, naming
   its panel ("front" or "back"); every row is in the check section. Preview in 3D. Add to cart.

### Journey F. After the editor: cart, proof, order page, invoice

1. **Cart.** Under the item's line («أبيض، ١٬٠٠٠ ورقة») a block «التشطيبات»: the first three, each with its
   price, then «وواحد كمان». Tapping it opens the rest. The item's total as today.
2. **Checkout.** Every item's proof must be approved (existing). The proof shows the summary with a row
   «التشطيبات» (every finish, never folded: she signs for them), then per side three views (design · finishes only ·
   finishes over the design) with chips to see one finish alone. Two ticks; «موافق» as today. Transfer as today.
3. **Order page.** The same block under the item, names only, folded past three as in the cart. Statuses, proof
   state and dates as today.
4. **Invoice.** The item's row with its total, then one sub-row for the pack and one sub-row per finish, each with
   its amount. Every finish is listed; nothing is folded on a bill.

---

## 4. Every state

Screens: **S1** product sheet / docked panel · **S2** design area (pill, canvas, note, chip, meter) · **S3** finish
row · **S4** list «التشطيبات في تصميمك» · **S5** check chip and list · **S6** add to cart · **S7** preview ·
**S8** cart · **S9** proof page · **S10** order page · **S11** invoice. "Phone" 360, "desk" 1366.

### 4.1 The row in the product sheet (S1)

| State | What she sees | What she can do |
|---|---|---|
| Switch off (the feature is not live) | No row, no pill, no black swatch. Nothing about finishes on any page. | As today. |
| Another product | No row. | |
| 1,000 or more, nothing used | Label «التشطيبات». The four finishes as **information rows** (`.finish-row`: no border, not a control, not tappable): the finish's mark, the name with the trade name under it, and at the line's end the price it adds for this quantity (foils: `finish.perColour`, «+{price} للّون»; the row has the room). `finish.rowHelp`. Button `finish.go` (a plain button, 44 px; the sheet's one primary stays the buy bar). Under it «بينتج مخصوص ليك.» (`gloss.days`, reused). | Tap the button (closes the sheet on a phone, opens the Finishes layer). |
| 1,000 or more, some used | Same rows. A used finish's row: under its name, in the trade name's place, `finish.inDesign` with what it is on («في تصميمك: جزئين»; a foil: its colours, «في تصميمك: ذهبي، فضي»); at the line's end its price as it stands in her total, with the plus sign as in the list and the total line (a foil: the sum of its colours). The rows' prices add up to the total line `finish.sum` under them. Never `finish.inUse` here (section 15.3). The button reads the same. | Tap the button, or open the list (S4). |
| Under 1,000 | The same four information rows, unchanged in look; the price gives place to the tag «من ١٬٠٠٠» (`finish.from`). Never a chip look and never struck through (that is "sold out"). Under the rows the reason `finish.minWhy.*`, then the button `finish.minGo.*` with the new total, full width. | Tap the button (it acts at once: she is looking at the reason and the price; toast `finish.minDone.*` with «تراجع»). The rows are not tappable. |
| Under 1,000, finishes kept from before | As above, plus `finish.kept` («تشطيباتك… محفوظة»). | Go to 1,000, or leave them. |
| 1,000 or more, finishes kept from before | The live rows, plus a notice with `finish.kept` and two buttons: `finish.kept.back` («رجّعها +{price}», the one primary here) and `finish.kept.drop`; at 360 they stack, each full width and 44 px. Nothing is priced until she says so. | Bring back (toast, undo), or delete (toast, undo). |
| A pack with no price for a finish (data gap) | That finish's row shows the tag `finish.noPrice` where its price would be. | Pick another quantity. |
| Quantity changes at 1,000 or more | Every price in the row, the list and the buy bar updates at once. | |
| Several quantity lines (500 + 500) | The count is the item's total copies; 1,000 in total opens the finishes. Prices are for the total. | |
| Loading the product | Today's skeleton; the row appears with the packs. | |
| Server refuses on save (`finishMin`, `finishNotHere`, `foilColour`, `finishOff`) | Red toast with the server's sentence (section 8.9); the editor stays as it is. | Fix, or remove the finishes. |
| Offline | Editing works. Saving with no connection shows today's `msg.network` («مفيش اتصال بالإنترنت…»); a save the server fails with a status shows today's `msg.requestFailed`. | Retry. |
| The order inside the row (phone and computer) | What she can do comes first, what she reads after: the label; the notice `finish.kept` if there is one; the button (`finish.go`, or under 1,000 the reason and `finish.minGo.*`); the four rows; `finish.sum`; `finish.rowHelp`; `gloss.days`. The row is longer than one view of the sheet on a phone, so the button must not be at its foot (section 16.2). | |
| A toast that says or changes a price (`finish.added`, `finish.gone`, `finish.minDone.*`, `finish.removedAll`, the kept finishes' toasts) | It sits above the buy bar, never on it: the new total is in view while the toast says why it changed (as built for #306 with the product sheet open). A refusal (red) keeps today's place. | |
| Revise link after paying / the team's edit of her item | The row shows only the finishes the order has; no prices, no way to add or remove one (the order is paid). Parts can be moved or made bigger to clear a check. Line `finish.paid`. | Fix and send. |
| View-only share link | The finishes are drawn; the list shows names only; no row, no pill. | Look. |

### 4.2 The pill, the layer and the canvas (S2)

| State | What she sees | What she can do |
|---|---|---|
| Under 1,000 | Pill «طباعة \| تشطيبات»; the second half greyed (still focusable and tappable, `aria-disabled`) with the tag «من ١٬٠٠٠». | Tap it: a **dialog** (`POD.ask`), not a toast and not a message that leaves by itself: title `finish.minAsk.title.*`, text `finish.minWhy.*`, buttons `finish.minGo.*` and `finish.minAsk.no`. Escape, Back and a tap outside = «مش دلوقتي»: nothing changes. Yes: the quantity becomes one pack of the minimum; toast `finish.minDone.*` with «تراجع». |
| 1,000+, Print layer, nothing used | Pill with «طباعة» chosen. Right after the sheet closes, `finish.printNote` in the note slot. | Tap «تشطيبات». |
| Finishes layer, nothing used | Print as a 50% ghost. Edge band (and spine band on a folder) drawn, labels shown then faded. `finish.empty` in the note slot (alone on a phone: two lines at most; on a computer `finish.follows` after it, under the switch). No chip, no meter tag. Check chip: `check.nothing`. | Tap a part; or add a finish-only shape or text. |
| A part tapped | Selected; the finish row opens (S3). Printed parts cannot be moved here (approved lock). | Choose. |
| Finishes layer, some used | Each finished part in its look (section 5) at full strength over the ghost. The chip `finish.chip` sits **in the pill's row, at its far end** (under the check chip), not beside the meter: the letterhead has no room there. No note line on a phone (the meter and the chip take its place, as approved). | Tap the chip (S4), tap parts. |
| Print layer, some used | The print at full strength; finished parts keep their look and mark, so she always sees where they are. Foil parts show the foil, not the ink under it. | Edit as usual; the finish follows. |
| Part edited, moved, resized | Its finish follows. | |
| Part deleted | Its finish goes with it. If it was the last part of a finish: toast `finish.gone` with the amount and «تراجع». Otherwise today's delete, no toast. | Undo. |
| Finish-only shape or text (added with Shapes or Text while on the Finishes layer) | Opens the finish row at once to choose its finish (preselected: the last finish she used, if it is still in use, so no silent cost; otherwise none, and the part shows with **the stop outline, as any problem part** (it is a stop in the checks; no second dashed style), with `finish.pickOne` as the one line under the cards (first in that line's order; the note slot is off the design area while the row is open), until she chooses). Tagged `finish.only.short` in the layers list (`finish.only` in full is its accessible name). Free to move and resize. | Choose, move, delete. |
| Photo tapped | Selected; the finish row is greyed with `finish.photo`. | Pick another part. |
| A part too small to tap (a 9 pt line on a letterhead is 2 to 3 px high on a phone) | It cannot be a touch target. The **layers list** is the 44 px way to pick it: on the Finishes layer a tap on a part's row there selects the part and opens the finish row. Pinch-zoom works as today. | Pick it from the layers list, or zoom in. |
| A small part chosen on a phone, the finish row open | **Question 13, drawn as recommended:** the design comes close on that part (until its shorter side is 28 px on the screen), so it is drawn in its full look while she decides, and goes back to the whole sheet when nothing is chosen. Section 15.4 has the states. | Tap the empty paper or «شوف القطعة كلها» for the whole sheet. |
| A small part on screen | Under 28 px on its shorter side: its look, no mark. Under 12 px: its outline and a flat fill only (section 5, the size floor). The finish row, the list (which marks a finish's parts when its row is tapped) and zooming in are what tell flat from raised there. | |
| Logo with a transparent background | Takes any finish as its whole solid shape. Line `finish.logo`; with a foil, `finish.logoFoil`. | |
| The whole design is one uploaded picture | Nothing to tap but the picture. Line `finish.onePicture`. No team offer. | Draw finish-only shapes or text over it. |
| Side with no finishes allowed | Not on these two products today (one side each). Kept as data for later. | |
| Loading (design still drawing) | Meter «—»; today's `ed.designLoading` if she presses add to cart. | Wait. |
| Dragging a finish-only shape | Meter «—» and an empty bar (approved). | |
| Biggest case | 5,000 sheets, five finishes, a long Arabic company name: the chip reads «٥ تشطيبات، +١٧٬٠٠٠ ج.م.» on one line at 360 (the price never wraps away from its sign; if it cannot fit, the chip shows the count only and the price stays in the buy bar). | |

### 4.3 The finish row (S3): phone in `#el-strip` under the element bar, desk at the top of the properties panel

The parts (proposed, named by the design-system check): the **finish card** `.finish-opt`, the **named foil
colour** `.foil-sw`, the mark `.finish-mark`. Sizes and looks are the check's (its 1.3 and 1.4).

| State | What she sees | What she can do |
|---|---|---|
| A printed part, plain | Title `finish.pick` with the part's name. Five **finish cards**, one chosen («عادي»): the name alone on the first line; the finish's mark and its price state on the second («عادي» has one line). **Phone:** three columns by two rows (five cards and an empty sixth place), the strip about 158 px high. **Desk:** the same cards in two columns. | Tap one. |
| Nothing sideways | This strip does not scroll sideways, and the preview's chips (4.5) do not. The rule is for these two; the editor's other strips (fonts, text styles, colours) scroll sideways today and stay as they are. | |
| The meter while this strip is open (phone) | The meter leaves the design area, so the sheet keeps its size; it is back the moment the strip closes, and it is always in the check sheet. | |
| Price state on a card | Not used yet in this design: **the price alone**, `+{price}`, in both languages, for a foil too ("per colour" is said in the colours' title and in the card's accessible name, `finish.perColour`). Already used: `finish.inUse.short` («مستخدم»); the accessible name says `finish.inUse` in full. A price is one unbroken run and never wraps away from its sign. | |
| A clear finish chosen (flat gloss, raised gloss) | Applied at once. First use: toast `finish.added` with «تراجع»; the total moves. Later uses: no toast. | Undo. |
| A foil chosen, no colour yet | **Phone: the colours take the cards' place**, at the same height: the back link `finish.back`, the title `foil.title` («فويل بارز: +١٬١٠٠ ج.م. للّون»), then the colours three by two (five for raised foil, one place empty; six for hot foil). **Desk:** the colours open under the cards, two columns (the dock scrolls; the canvas is not touched). Each colour is a **named card** the size of a finish card: a 28 px disc with its name under it; the card is the target, not the disc. If a colour of that foil is already in the design, it is chosen and applied at once (no extra cost). Otherwise nothing is applied and `foil.pick` shows under the colours. | Tap a colour; or the back link (the five cards again, nothing changed). |
| A colour already in the design | A small tick on its disc (its price state does not fit as a third line); its accessible name says `finish.inUse` in full. | |
| A colour priced differently from the others (if the printer's quote says so) | The title names that colour and its price while it is focused or chosen (`foil.title.one`). | |
| A foil colour chosen | Applied; its card takes the chosen look. First use of that colour: the toast. The colours stay on screen. | Another colour; the back link to change the finish or go back to «عادي». |
| The one line under the colours (phone: one at a time) | `foil.pick` until a colour is chosen; then `finish.logoFoil` for a logo; else `foil.tickNote` when a colour other than the chosen one carries a tick; else `finish.foilNote`. On a desk every line that applies may show. | |
| Back to «عادي» | The finish leaves the part; its print colour (and its text style, 6.4) shows again. Last part of that finish: toast `finish.gone`. | Undo. |
| A part with a text style takes a finish | Section 6.4. | |
| A finish that does not work with the paper (setting) | Its card greyed (the dashed look of a greyed chip and a tag, never half strength). The tag is the paper's own short word, `finish.tag.paper.*` («مش على كرافت»; one line, section 15.2). The reason `finish.notWith` under the cards, with `finish.changePaper` as a 44 px link (opens the sheet at the paper row): on a phone when she taps the greyed card, on a desk always. Nothing changes by itself. | Change the paper, or pick another finish. |
| A finish that needs matte lamination (folders; setting) | On first use the lamination is set to matte, its price is not added, and the toast `finish.lamChanged` says so with «تراجع» (undo puts back the lamination and the finish together). In the sheet the other laminations are greyed with `finish.tag.not`. | Undo. |
| Limit reached (`maxPasses`, printer's number; no limit until given) | Cards and colours not yet in use are greyed; a greyed finish card carries the tag `finish.tag.max` («وصلت للحد»); a greyed colour has no room for a tag and says the reason in its accessible name; `finish.max` under them. Those in use stay free to use. | Use one already in the design, or remove one. |
| Photo | The whole grid greyed the same way (dashed look, `aria-disabled`), `finish.photo` under it. | |
| Finish-only part | No «عادي» card (it has no print): in its place a card of the same size with the bin and today's delete word. It is an action, outside the radio group. | |
| On the black card | «عادي» greyed with `black.tag` («مش على الأسود», one line: the row of cards stays 56 px high); hot foil shows six colours; a clear finish shows `black.clearNote` in the one line. Section 4.6. | |
| Paid order (revise, the team's edit) | Only the finishes of the order; `finish.paid`. | Move the finish between parts of the order's finishes; no new one. |
| 360 × 640 | The row holds only if the editor keeps the pill's room above the sheet alone while a strip is open (a build note for the «editor» chat, not a design question). Frame f04 carries one crop at 360 × 640 marked so. | |
| Keyboard and screen reader | The cards are one radio group named by `finish.pick`; arrows move, Space chooses; the colours are a second radio group named `foil.colour`; each option's name includes its price state in full. The back link is a button named `finish.back.aria`. Focus moves to the first colour when the colours open and back to the foil's card on the back link; it returns to the part's entry in the layers list when the row closes. | |

### 4.4 The list «التشطيبات في تصميمك» (S4): phone a bottom sheet opened from the chip; desk a section of the panel under the switch

| State | What she sees | What she can do |
|---|---|---|
| Nothing used | `finish.empty`. | Close. |
| Some used | First row: the pack and its price («١٬٠٠٠ ورقة ١٬٥٠٠ ج.م.»). A paper with its own price (the black card) is the next row, right under the pack («كارت أسود +٢٬٠٠٠ ج.م.»), so the rows add up to the total. Then one row per finish or foil colour: its mark (a foil's mark is its colour; no second dot), its name, `finish.parts.*` under it, its price at the line's end. A folder using matte lamination for a finish: a row «سلوفان مط: داخل في السعر». Last row: the total (bold). The order is fixed: flat gloss, raised gloss, raised foil colours, hot foil colours (the names file's order), so the list never jumps. | Tap a row: its parts pulse twice on the canvas (outline only under reduced motion) and the row stays marked. At the row's end **one 44 px icon button** (a bin), named `finish.removeAll` + the finish's name. Not a menu: a menu with one item is a tap for nothing. |
| Remove from every part | Toast `finish.removedAll` with «تراجع»; the price drops. | Undo. |
| Biggest case | 13 rows at most (2 + 5 + 6): the sheet is at most 62dvh and scrolls inside; the total row stays at its foot. | |
| Loading / dragging | Prices as last counted; no «—» here. | |

### 4.5 Checks and add to cart (S5, S6), and the preview (S7)

| State | What she sees | What she can do |
|---|---|---|
| Check sheet, finishes in use | The meter rows (one per finish in use, section 6.1), then the list (each finish line starts with its mark), then the legend (the no-finish bands, then one entry per finish in use: mark + name): the approved order. | Tap an item: its part is selected, on its layer. |
| Warnings only | Today's dialog «من فضلك راجع قبل الطلب» with the finish lines. | «ارجع أصلّح» / «أضف للسلة برضه». |
| A stop | No dialog. The Finishes layer opens, the first red part is selected, red toast `finish.stop.*`, chip red. | Fix, press again. |
| Nothing wrong | Chip `check.ok` («جاهز للطباعة»); on the black card `check.ok.make` («جاهز للتنفيذ»). | |
| More than three of a kind | Three lines, then `gloss.check.more` (reused). | |
| Preview, no finishes | As today; no «التشطيبات» tab. | |
| Preview loading | Today's `pv.loading`. | |
| Realistic | The sheet or folder as today, every finish in its look (section 5), still. One slow pass of light when it opens (none under reduced motion). Under it the finishes in use as **chips** («الكل» + one per finish: mark + name; the same part as the «التشطيبات» tab's), which are also the legend, and `finish.pv.to3d`. A finish's chip brings the picture close on that finish's parts (today's zoom of this picture); «الكل» shows the whole piece. Today's tap-to-zoom stays; today's button «كبّر على التصميم» is not shown while the chips are (section 16.5). | Tap a chip; tap the picture; open 3D. |
| 3D | The piece turns by itself (today's `pv.spin`); the light band crosses every finished part; foils change brightness with the angle; holographic shifts its colours with the angle; glitter sparkles point by point; raised finishes throw a small shadow that moves; flat ones do not. It opens on the whole piece, «الكل» chosen. Under it the same chips: a finish's chip brings the view close on that finish's parts and the full turn gives way to a slow rock from side to side, so the light crosses them again and again; «الكل» goes back to the whole piece and the turn (section 16.5). Hint: `finish.pv.closer` while «الكل» is chosen, `finish.pv.turn.*` while a finish is; then today's `pv.drag`. | Tap a chip, drag, pinch, stop the turning. |
| 3D with "reduce motion" | No turning by itself; the hint asks her to drag. | Drag. |
| 3D not supported | Today's `pv.no3d` + `finish.pv.no3d`; Realistic still shows everything. | |
| Tab «التشطيبات» | View strip: «التصميم» · «التشطيبات بس» · «التشطيبات فوق التصميم». A second strip of chips: «الكل» and one chip per finish in use (mark + name); choosing one shows only that finish in the two finish views and brings the picture close on its parts, as the same chip does in Realistic and 3D. **The chips are this tab's legend:** no separate legend under them. `finish.pv.note`. | Switch. The chips wrap onto at most two lines at 360; past that a last chip `finish.more.*` opens the rest in place (`aria-expanded`). These chips do not scroll sideways, and the picture stays on a 360 × 640 screen. |
| Print colours tab | As today (ink only), with one line `finish.pv.inkOnly` when finishes are in use. | |
| Black card in the preview | The piece is black; foils carry the picture; clear gloss shows only where the light band is. `black.pv.note`. It must not look brighter than real gloss on black. | |
| Preview failed | Today's message; the editor is untouched. | Close, retry. |

### 4.6 The black card (folders)

| State | Screen | What she sees | What she can do |
|---|---|---|---|
| Under 1,000 | S1 | Swatch «كارت أسود» greyed (dashed ring, `aria-disabled`, tag «من ١٬٠٠٠» in its name line). | Tap: the same **dialog** as the pill's greyed half (`POD.ask`): title `finish.minAsk.title.folders`, text `black.minWhy`, buttons `finish.minGo.folders` and `finish.minAsk.no`. Yes changes the quantity only (toast with «تراجع»); the swatch is then live and she taps it. |
| 1,000+, not chosen | S1 | A fourth swatch after kraft; its name line shows `paper.blackcard` and its price («+{price}») when chosen, as a paper with a price does. | Tap. |
| Sold out (the blank) | S1 | Today's sold-out swatch and «خلصان». | Another paper. |
| Chosen, empty design | S1, S2 | Canvas black at once (no white flash while loading). No line under the paper choices (ruling 6). Toast `black.on`. No pill; `black.layerNote` in its slot (one line beside the chip in Arabic: «كارت أسود: تشطيبات بس»). Pack chips under 1,000 greyed with «من ١٬٠٠٠» and `black.packWhy`. | Add text, shapes, a logo. |
| Chosen, design has parts | dialog (`dialog.move-ask`, not `POD.ask`: it holds a choice) | `black.move.*`: what becomes of each kind of part (counts), the starting foil colour (the six named colours, `.foil-sw`, gold preselected; a colour she already uses for hot foil is preselected instead), the two prices. Focus on the dialog's title; Escape and Back = «خلّيه {paper}». | «انقله على الأسود» / «خلّيه {paper}». |
| After the move | S2 | Every word, shape and logo that had no finish is hot foil in the starting colour. Parts that had a finish keep it. Photos hidden (kept). Effects off. Toast `black.moved` + «تراجع». | Undo (one step restores the paper and every part). |
| Text or shape added | S2, S3 | It is hot foil in the last colour used (already priced). If no finish is in use yet: the finish row opens and it waits for her choice (the stop outline, as any problem part, with `finish.pickOne` as the one line under the cards), so no cost is added silently. | Choose. |
| Finish row on black | S3 | «عادي» greyed (`black.tag`). The four finishes; hot foil with six colours (white is there). A clear finish: `black.clearNote`. | |
| Where the colour button, text styles, gradient and opacity were | S2 | Not shown. The text tools that stay: font, size, format (bold, italic, alignment, spacing) and "more". One line at the top of the properties, above the finish row: `black.noInk`. | Use the finish row. |
| Image tool | S2 | A logo with a transparent background is taken and becomes one finish (the row opens). A photo is refused: `black.photo`. | Pick another file. |
| Stickers and library art | S2 | Taken as one solid shape in one finish (as a logo is). | Undo if it does not read well. |
| The AI tool («المساعد الذكي»: slogans, and a logo from a name) | S2 | **Not greyed.** Slogans are text: one she takes lands as any text added on black (hot foil in the last colour used). Only the tab «لوجو من اسمك» is greyed inside the tool, with the tag `black.tag`, until the «editor» chat confirms its logos come with a transparent background; then it is let in as any logo is (one finish). | Tapping the greyed tab shows `black.photo`. |
| A ready design opened on black | S2 | Converted the same way, with the dialog. | |
| Hidden photos | layers, S5 | Row in the layers list with the tag `black.hidden`; one warning `black.check.photos.*` until she deletes them or accepts it at add to cart. | Delete, or leave. |
| Lamination on black | S1 | As the setting says (printer's fact); drawn as today's row. | |
| Back to a white paper | S1, S2 | Journey D. Toast `black.off` + «تراجع». | Undo. |
| Back to white, then under 1,000 | | The under-1,000 dialog (4.1) as for any design. | |
| Server refuses (`blackMin`, `blackInk`) | S6 | Red toast with the sentence. | Fix. |
| Phone set to dark | | The page stays light; only the card is black. | |
| Biggest case | | 2,000 black folders, hot foil gold + white + raised gloss, long Arabic company name across the front panel: prices with separators in Arabic digits; the list three rows; the move dialog fits 360 × 640 with its buttons in view (the lines scroll inside). | |

### 4.7 Cart, proof, order page, invoice (S8 to S11)

| State | Screen | What she sees | What she can do |
|---|---|---|---|
| No finishes | all | As today. | |
| One to three finishes | S8 | Meta line as today, **without** the finishes («أبيض، ١٬٠٠٠ ورقة»). Under it the block «التشطيبات» (`.finish-lines`): a small heading, then one line each: the finish's mark (the same mark as everywhere; a foil's mark is its colour), the name, and its price at the line's end. | |
| Four or more | S8, S10 | **The fold exists in the cart and the order page only.** The first three, then the button `finish.more.*` («وواحد كمان», «واتنين كمان»…, 44 px, `aria-expanded`). Open: all lines; the button's word becomes `finish.fewer`, focus stays on it, nothing above it moves. The item's total is always visible without opening. | Open, close. |
| Cart loading | S8 | Today's skeleton; the block comes with the item (stored with it), not after a second request. | |
| Price changed since she added it / a finish switched off | S8 | Today's "price changed" handling for the item; a finish no longer offered: the server's `finishOff` on checkout, with «عدّل». | Edit the design. |
| Proof loading / failed | S9 | Today's states. | Retry. |
| Proof | S9 | Summary rows as today, then **«التشطيبات»** across the full width (one line each, mark + name; **every finish, never folded**: she signs for these), and on a folder that used it «السلوفان: مط (داخل في السعر)» (approved row). Per side: the two pictures as today, then the group of three views with the finish chips («الكل» + one per finish). The guide line `finish.pv.note`. The existing tick, then the second tick `finish.proof.ok`. | Tick both; approve; or ask for a change (existing). |
| Proof, second tick empty | S9 | `finish.proof.needOk`, focus on the box. | Tick. |
| Proof, black card | S9 | Paper row «كارت أسود»; under the summary `black.proof.note`. "Design" view: the black card with its foils. "Finishes only": the shapes on white, each in its legend look. The status head reads «جاهز للتنفيذ» (`proof.st.pass` has a `.make` twin today; if not, a new one). | |
| Proof, warnings she accepted | S9 | Today's list of accepted warnings, with the finish lines (`pf.finish*`). | |
| Order page | S10 | Meta line without the finishes; the same block as the cart, names only (first three, then the fold). Status labels, proof state and dates unchanged. No word about days. | |
| A black folder in the cart, the proof, the order page, the invoice and the emails | S8 to S11 | It is a piece that is made, not printed: every sentence takes the site's own "made" twin (`.make`: `proof.st.pass.make` «جاهز للتنفيذ», `proof.method.make`, `proof.sides.make`, `proof.printFile.make`, `proofPage.intro.make`, `proofPage.approve.make`, `track.placed.hint.make`, `item.*.make`, `invoice.thanks.make`), as engraved and laser-cut pieces do today. The grey line is paper and pack only («كارت أسود، ١٬٠٠٠ فولدر»): no «الطباعة: …» line and no sides text. The proof's method row reads `black.proof.method`. The picture «ملف التنفيذ» shows the finishes alone on white, each in its legend look. Section 16.4. | |
| Invoice | S11 | Head row: the product and the item's total in bold. Sub-row 1: paper and pack («أبيض، ١٬٠٠٠ ورقة»; on black «كارت أسود، ١٬٠٠٠ فولدر») with its amount. Then one sub-row per finish (mark + name) with its amount: **every finish, never folded** (a bill lists every line, and it is printed; the mark prints). The sub-rows add up to the head row. At 360 the quantity and unit columns are hidden as today; name and amount stay on one line each, the name wrapping under itself, never under the amount. | Print, save. |
| Invoice, several packs | S11 | Today's pack sub-rows first, then a small heading row `invoice.finish.head` and the finish rows (priced for the total copies). | |
| Biggest case | S8 to S11 | 5,000 letterheads with five finishes next to a black folder with three, in one order of 8 items: in the cart and on the order page each block folds on its own; the proof and the invoice list all eight finishes; nothing sideways at 360. | |
| Emails | | The same names, one per line under the item (the main chat's; no picture asked here). | |

---

## 5. How each finish is told apart (words for the UI designer; the look itself is theirs)

Rule 4 is Management's: "must show well in editor and in preview". Never colour alone: every finish has a **mark**
(a small badge with its own shape) and its **name** in the legend and the list.

| Finish | What must read at 360 px | On the Finishes layer | In Realistic and 3D |
|---|---|---|---|
| Plain | Ink as today. | 50% ghost. | Paper, as today. |
| Flat gloss | A clear shine, **flat**: the ink under it keeps its colours. | The approved violet tint family (hatch, outline, white halo). No shadow. | A soft light band inside the shape; no rim, no shadow. |
| 3D raised gloss | The same clear shine, **raised**. | The same violet look, plus a **lift edge**: the shape's own outline once more, dark, at its lower right. (Not a different hatch: two hatches of one colour are not told apart on a 7 px word.) | The approved shine: rim, soft shadow, the moving band. |
| Raised foil + colour | **Metal of its colour, raised.** The ink under it does not show. | Solid metal look of the colour, a light rim, plus the same lift edge. | Metal that brightens and darkens as it turns; a moving shadow edge. |
| Hot foil + colour | **Metal of its colour, flat**, pressed into the paper. | Solid metal look, no lift edge, a thin pressed-in line inside. | Metal that brightens and darkens; no shadow. |
| Holographic (either foil) | Rainbow that is clearly not a print gradient. | A banded rainbow fill. | The colours shift with the angle. |
| Glitter (either foil) | Sparkle grains, not a flat grey. | A speckled fill. | Grains that catch the light one by one. |
| White (hot foil) | Flat white; on white or cream paper it would vanish. | White with a thin outline; on white and cream paper the outline is what carries it. | Flat opaque white. |

Two cues, both safe in grey scale (the check's finding 3): **the fill says the material** (clear gloss: the violet
hatch; foil: solid metal) and **the edge says the height** (flat: nothing more; raised: the lift edge).

Requirements, whatever the values:

1. Four marks, one per finish, different in **shape**, 16 px, the same on every page (ruling 3: no page draws its
   own dot). The two glosses share the sparkle; the two foils share a dot; the raised one of each pair has a lifted
   disc. **The foil's mark is the dot**, in the foil's own colour: there is no second dot beside it.
2. Flat gloss against raised gloss, and raised foil against hot foil, must be told apart **in grey scale at 360 px**
   without reading a word, **down to the size floor** (7).
3. One look in the editor, the finish cards, the list, the meter rows, the check lines, the legends, the preview's
   chips, the proof, the cart, the order page and the invoice.
4. On white, cream, kraft and the black card each look keeps 3:1 against the paper through its outline or its mark
   (no foil colour does so alone on a light paper: the check's 2.3).
5. The legend (print check, Realistic and 3D, proof): `finish.legend.none` («ممنوع التشطيبات هنا», the bands), then
   one entry per finish in use: mark + name. Not the eleven foil passes when unused. In the preview's «التشطيبات»
   tab the filter chips are the legend.
6. The canvas never mirrors in Arabic; the panel and the row do.
7. **The size floor.** By the part's shorter side on screen: 28 px or more, the full look and the mark; 12 to
   27 px, the full look and no mark; under 12 px, the outline and a flat fill only (tint without hatch for the
   glosses, solid for the foils, holographic and glitter as flat silver). On a phone most words of a letterhead
   are under 12 px: there the canvas alone does not tell flat from raised and must not pretend to. The finish row,
   the list (it marks a finish's parts when its row is tapped) and zooming in do. A part that small is not a
   touch target either: the layers list is the 44 px way to pick it (4.2).

---

## 6. The checks, per finish

### 6.1 The meter

- The approved component, **one row per finish in use** (at most four: a foil's colours are counted together,
  unless the printer limits each colour). Text `finish.meter`, tag, bar with two ticks.
- **Phone:** at the foot of the design area, one row only: the finish with the worst level (stop, then warning,
  then the highest percentage). It leaves the design area while the finish row is open (4.3). The check sheet
  shows all the rows.
- **Desk:** the same single worst row, sticky at the top of the panel (four sticky rows would take about 190 px
  of a 487 px panel for good); all the rows are in the check section.
- Every row starts with its finish's mark. The bar's colour shows the level, never the finish.
- A whole percent, rounded; a finish in use never reads 0%: anything under 1% reads 1%.
- 0%: no tag. Up to the warning number: «تمام». Up to the stop number: `finish.meter.warnTag` and the sentence.
  Over it: `finish.meter.stopTag`, a stop.
- Counted as the approved meter counts: the union of that finish's shapes over the trim, per side. Letterhead: the
  sheet. Folder: **each panel is counted by itself** (front, back), so a full front is not hidden by an empty
  back, and it is **shown as one row per finish, naming the worse panel** («{finish} على {pct}٪ من وش الفولدر»),
  not as two rows per finish.
- The warning and stop numbers are **printer's numbers, per finish** (settings `coverageWarnPct`,
  `coverageStopPct`); a finish with no limit shows its percentage with no ticks and no tag. Pictures: 30 and 50 for
  both glosses (the #306 placeholders), the same for the foils, said to be samples.

### 6.2 The list of checks

"Carried" = approved for raised gloss on #306. Every number is one setting **per finish** (and Arabic text may have
its own floor, as today). Level in brackets where the printer may change it.

| Check | Level | Carried? | Flat gloss | Raised gloss | Raised foil | Hot foil | Setting |
|---|---|---|---|---|---|---|---|
| Text smaller than the stop size | stop | carried | printer's number | 10 pt (placeholder) | printer's number | printer's number | `textStopPt`, `textStopPtArabic` |
| Text between the stop and the good size | warning | carried | printer's | 12 pt (placeholder) | printer's | printer's | `textWarnPt` |
| Line thinner than the stop width | stop | carried (not built yet) | printer's | 0.5 mm | printer's | printer's | `lineStopMm` |
| Line thinner than the good width | warning | carried (not built) | printer's | 1 mm | printer's | printer's | `lineWarnMm` |
| Two areas of the **same** finish closer than the gap | warning | carried | printer's | 2 mm | printer's | printer's | `gapWarnMm` |
| Two areas of **different** finishes (or two foil colours) closer than the gap | warning (printer may make it a stop) | **new** | one number for every pair: printer's | | | | `mixGapMm` |
| Two finishes on top of each other | stop (printer may allow a named pair, such as raised gloss over hot foil) | **new** | printer's rule | | | | `overlapPairs` |
| In the edge band, or outside the trim | stop | carried | 3 mm or the product's safe line, whichever is larger (letterhead and folder: 0.25 in = 6.4 mm today) | same | printer's | printer's | `edgeMm` |
| In the fold band (folder: the spine and `{mm}` each side of it) | stop | carried (6 mm, our ruling) | printer's | 6 mm (placeholder) | printer's | printer's | `foldBandMm` |
| Big solid area | warning | carried | printer's | 25 × 25 mm | printer's | printer's | `bigSolidMm` |
| A gradient, shadow or see-through part under a finish | stop | carried | all four: a finish is always solid | | | | none |
| A finish-only shape or text over a photo | stop | carried | printer's rule per finish (drawn as a stop for all) | | | | `overPhoto` |
| Coverage over the warning / stop number | warning / stop | carried | 6.1 | | | | 6.1 |
| White foil on white or cream paper | warning | **new** | | | | "hardly shows" | none |
| A finish no longer offered (old draft) | stop | **new** | all | | | | from the catalogue |
| More finishes than the printer takes in one design | the picker greys (4.3); a stop if an old draft has more | **new** | printer's number; none until given | | | | `maxPasses` |
| Black card: hidden photos | warning | **new** | | | | | none |
| A finish-only part still waiting for its finish | stop | **new** | | | | | none |

Not carried: "gloss is on but nothing shines" (there is no "on" any more) and "paper or lamination no longer matte"
(replaced by 6.3).

### 6.3 Paper and lamination (settings, not guesses)

- **Hot foil: every paper of the two products** (Management's answer).
- **The other three on each paper** (letterhead white and cream, 100 gsm, no lamination; folder matte white,
  glossy white, kraft, black card): the printer's test decides. As data: per finish, the papers it does not work
  with, and the laminations it needs. The pictures draw the #306 rule for folders (3D raised gloss and raised foil
  not with glossy white or kraft; matte lamination set and included) **as a sample of the greyed state**, and no
  greying on the letterhead.
- She never loses a finish silently: a finish that does not go with the paper is greyed in the row with the
  reason; choosing a paper that some of her finishes do not go with asks first (`finish.paperAsk`), naming them.

### 6.4 Text styles and finishes

The text-style row «شكل النص» (plain, shadow, neon, 3D, retro, outline, sticker, sunset, gold, ocean) is ink. A
finish is one solid shape.

| Case | What happens |
|---|---|
| A styled text takes a **foil** (any paper) | The foil takes the place of the fill, so the style has nothing to show: it is switched off for as long as the part has the foil, and comes back when the foil is removed. The style row is greyed while the foil is on, with one line `finish.fxOff`. Nothing is asked; Undo is one step. |
| A styled text takes a **clear gloss** | The gloss is a solid shape over the letters. A style that is only letters in ink (outline, sticker) stays. A style with a gradient or a shadow (shadow, neon, 3D, retro, sunset, gold, ocean) is the approved stop `finish.check.soft`: she makes it one flat colour or picks another style. Which styles count is the «editor» chat's to list from `TEXT_FX`. |
| On the black card | No text styles at all (4.6). |
| The text style «ذهبي» beside a real gold foil | A printed gold gradient that looks like foil on screen and is ink on paper. On these two products it is renamed «تدرّج ذهبي (طباعة)» / “Gold gradient (print)” (`fx.gold.print`), so a printed gold is never taken for foil. Question 12; drawn as recommended. |

One spelling: the foil is «ذهبي» everywhere (the names file). Product colours in `src/products.js` say «دهبي»
(19 places); that is noted for the main chat, not changed here.

---

## 7. Folders: the back, the inside, the pocket (recommendation)

**Decided by Management, 5 Dec 2026, 19:02 Cairo: yes** (`rulings.md` 14). What follows is now the rule.

What the code has today: the folder is designed as **one piece, the whole outside** (22 × 31 cm closed, 44 cm
across open): the right half is the front, the left half the back (the other way round for an Arabic folder), the
spine between them. The inside and the pocket are not designed in the editor at all.

Recommendation:

1. **Front and back panels: yes, both.** They are one sheet and one run at the printer or workshop, so a finish
   may sit on either panel and is priced once for the whole outside (no "back" price). The meter counts each panel
   by itself.
2. **The spine: no finish.** A band (the spine plus the fold number each side) is drawn and labelled «طيّة»; a
   part in it is a stop. The number is the printer's.
3. **The inside and the pocket: no, not now.** They carry no design today; a finish there would be a new side, a
   second run, and a glued, folded flap. It needs its own picture, its own price and the printer's word first.
4. Black folder: the same. (Whether a black folder is black inside is the blank's fact; no sentence promises it
   until the blank is chosen.)

Not verified in the code: whether the pocket flap's outer face is inside the 44 × 31 cm design area. If it is,
that strip gets a no-finish band like the spine.

---

## 8. Wording (key · English · Arabic)

Egyptian Arabic; «…» in Arabic, “…” in English; numbers through `POD.num`; money through `POD.money`
(«١٬٥٠٠ ج.م.» / “EGP 1,500”); counted texts in four forms. `{finish}` is a name from `names.md` section 3 (with its
colour for a foil). `{name}`, `{a}`, `{b}` are a part's name, in quotes of the language. `{side}` uses 8.1.
Sentences avoid a verb that would have to agree with `{finish}` (the names are of both genders).
The names themselves (`finish.*`, `foil.*`, `paper.blackcard*`, `finish.from*`) are in `names.md` and not repeated.

### 8.1 Sides and counts

| Key | English | Arabic |
|---|---|---|
| `finish.side.sheet` | sheet | الورقة |
| `finish.side.outside` | outside | الفولدر من بره |
| `finish.side.front` | front | وش الفولدر |
| `finish.side.back` | back | ضهر الفولدر |
| `finish.count.one` | 1 finish | تشطيب واحد |
| `finish.count.two` | 2 finishes | تشطيبين |
| `finish.count.few` | {n} finishes | {n} تشطيبات |
| `finish.count.many` | {n} finishes | {n} تشطيب |
| `finish.parts.one` | 1 part | جزء واحد |
| `finish.parts.two` | 2 parts | جزئين |
| `finish.parts.few` | {n} parts | {n} أجزاء |
| `finish.parts.many` | {n} parts | {n} جزء |
| `qty.copies.*`, `qty.copiesFor.*` (existing) | {n} copies / for {n} copies | {n} نسخة / لـ {n} نسخة |
| `gloss.pt.*` (existing) | {n} pt | {n} نقطة |

### 8.2 The row in the product sheet

| Key | English | Arabic |
|---|---|---|
| `finish.words` (names file) | Finishes | التشطيبات |
| `finish.rowHelp` | Make parts of your design shine or stand out: gloss or foil, only where you choose. Each finish you use has its own price. | خلّي أجزاء من تصميمك تلمع أو تبرز: لمعة أو فويل، على الأجزاء اللي تختارها بس. كل تشطيب تستخدمه له سعره. |
| `finish.perColour` (the product sheet's rows, the colours' title, accessible names; **not** on the finish card, where the price stands alone) | +{price} per colour | +{price} للّون |
| `finish.inUse` (**only** the full accessible name of a finish card or a foil colour already in the design; never in the product sheet's rows) | In use, no extra cost | مستخدم، من غير زيادة |
| `finish.inDesign` (the product sheet's row of a finish in use, under its name; `{what}` is `finish.parts.*`, or for a foil its colours joined with the language's comma) | In your design: {what} | في تصميمك: {what} |
| `finish.inUse.short` (on the finish card) | In use | مستخدم |
| `finish.go` | Choose where on the design | اختار الأماكن على التصميم |
| `gloss.days` (existing) | Produced for you. | بينتج مخصوص ليك. |
| `finish.sum` | Finishes ({count}): +{price} | التشطيبات ({count}): +{price} |
| `finish.minWhy.sheets` | Finishes are made from {n} sheets up. | التشطيبات بتتعمل من {n} ورقة وطالع. |
| `finish.minWhy.folders` | Finishes are made from {n} folders up. | التشطيبات بتتعمل من {n} فولدر وطالع. |
| `finish.for.sheets` | for {n} sheets | لـ {n} ورقة |
| `finish.for.folders` | for {n} folders | لـ {n} فولدر |
| `finish.minGo.sheets` | Make it {n} sheets for {price} | خلّيها {n} ورقة بـ {price} |
| `finish.minGo.folders` | Make it {n} folders for {price} | خلّيها {n} فولدر بـ {price} |
| `finish.minAsk.title.sheets` (the dialog from the pill's greyed half) | Make it {n} sheets? | تخلّيها {n} ورقة؟ |
| `finish.minAsk.title.folders` (the same, and from the greyed black swatch) | Make it {n} folders? | تخلّيها {n} فولدر؟ |
| `finish.minAsk.no` (the dialog's second button; the words of today's `draft.fullLater`) | Not now | مش دلوقتي |
| `finish.minDone.sheets` | Now {n} sheets. Finishes are open. | بقت {n} ورقة. التشطيبات اتفتحت. |
| `finish.minDone.folders` | Now {n} folders. Finishes are open. | بقت {n} فولدر. التشطيبات اتفتحت. |
| `finish.noPrice` | Not available for this quantity | مش متاح للعدد ده |
| `finish.kept` | The finishes you placed earlier are kept ({count}). | التشطيبات اللي حطّيتها قبل كده محفوظة ({count}). |
| `finish.kept.back` | Bring them back +{price} | رجّعها +{price} |
| `finish.kept.drop` | Delete them | امسحها |
| `finish.kept.backDone` | Your finishes are back. | تشطيباتك رجعت. |
| `finish.kept.dropDone` | The kept finishes are deleted. | التشطيبات المحفوظة اتمسحت. |
| `finish.paid` | This order is paid with these finishes. You can move or resize them, not add or remove one. | الطلب ده مدفوع بالتشطيبات دي. تقدر تحرّكها أو تكبّرها، بس مش هينفع تزوّد أو تشيل تشطيب. |
| `cp.undo` (existing) | Undo | تراجع |

### 8.3 Going under the minimum

| Key | English | Arabic |
|---|---|---|
| `finish.less.title` | Go under {n}? | تقلّل العدد عن {n}؟ |
| `finish.less.body.sheets` | Finishes are made from {n} sheets up. With {have}, your design is made without finishes. We keep where you put them in case you go back to {n}. | التشطيبات بتتعمل من {n} ورقة وطالع. بـ {have} تصميمك هيتعمل من غير تشطيبات. هنفتكر أماكنها لو رجعت لـ {n}. |
| `finish.less.body.folders` | Finishes are made from {n} folders up. With {have}, your design is made without finishes. We keep where you put them in case you go back to {n}. | التشطيبات بتتعمل من {n} فولدر وطالع. بـ {have} تصميمك هيتعمل من غير تشطيبات. هنفتكر أماكنها لو رجعت لـ {n}. |
| `finish.less.only.one` | 1 part is a finish only, so it will not show. | جزء واحد تشطيب بس، فمش هيبان. |
| `finish.less.only.two` | 2 parts are a finish only, so they will not show. | جزئين تشطيب بس، فمش هيبانوا. |
| `finish.less.only.few` | {n} parts are a finish only, so they will not show. | {n} أجزاء تشطيب بس، فمش هيبانوا. |
| `finish.less.only.many` | {n} parts are a finish only, so they will not show. | {n} جزء تشطيب بس، فمش هيبانوا. |
| `finish.less.yes` | Go on without finishes | كمّل من غير تشطيبات |
| `finish.less.no.sheets` | Keep {n} sheets | خلّيها {n} ورقة |
| `finish.less.no.folders` | Keep {n} folders | خلّيها {n} فولدر |
| `finish.less.done` | The finishes are off your order. We keep them if you go back to {n}. | التشطيبات اتشالت من الطلب. هنفتكرها لو رجعت لـ {n}. |

`{have}` is the count she chose, from `qty.copies.*`.

In `finish.less.body.*`, `{have}` is the count in the product's own unit, as its pack chip reads («٥٠٠ ورقة» / “500
sheets”, «٢٥٠ فولدر» / “250 folders”), never `qty.copies.*` («نسخة»).

### 8.4 The pill, the layer, the finish row

| Key | English | Arabic |
|---|---|---|
| `emb.print` (existing) | Print | طباعة |
| `finish.layer` | Finishes | تشطيبات |
| `finish.layerName` | {side} finishes | تشطيبات {side} |
| `finish.printNote` | Tap Finishes to give a part of your design gloss or foil. | دوس تشطيبات عشان تدّي جزء من تصميمك لمعة أو فويل. |
| `finish.empty` | No finishes yet. Tap any word, shape or logo. | لسه مفيش تشطيبات. دوس على أي كلمة أو شكل أو لوجو. |
| `finish.follows` | A finish follows its part if you change or move it. | التشطيب بيمشي مع الجزء لو غيّرته أو حرّكته. |
| `finish.layerNote` | Tap any word, shape or logo to give it a finish. Your print stays visible underneath. | دوس على أي كلمة أو شكل أو لوجو عشان تدّيه تشطيب. الطباعة بتفضل ظاهرة تحته. |
| `finish.pick` | Finish for {name} | تشطيب {name} |
| `finish.back` (the back link over the colours, with a back arrow that mirrors) | Finishes | التشطيبات |
| `finish.back.aria` | Back to the finishes | ارجع للتشطيبات |
| `foil.title` (over the colours) | {finish}: +{price} per colour | {finish}: +{price} للّون |
| `foil.title.one` (a colour priced differently, while focused or chosen) | {finish}: +{price} | {finish}: +{price} |
| `foil.pick` | Pick a foil colour to apply it. | اختار لون الفويل عشان يتحط. |
| `foil.tickNote` (shortened after the lots' pictures: one line at 360) | A ticked colour is already in use: no extra cost. | اللون اللي عليه صح مستخدم قبل كده: من غير زيادة. |
| `finish.fxOff` | Text styles don't show under foil. The style comes back if you remove the foil. | شكل النص مش بيبان تحت الفويل. هيرجع لو شلت الفويل. |
| `finish.foilNote` | Foil takes the place of the print colour on this part. | الفويل بياخد مكان لون الطباعة على الجزء ده. |
| `finish.logo` | This logo has a transparent background: its whole solid shape takes the finish. | اللوجو ده بخلفية شفافة: الشكل كله هياخد التشطيب. |
| `finish.logoFoil` | The whole logo becomes foil in one colour. | اللوجو كله هيبقى فويل بلون واحد. |
| `finish.photo` | Photos can't take a finish. Use a logo with a transparent background, or a shape. | الصور مش بتاخد تشطيبات. استخدم لوجو بخلفية شفافة أو شكل. |
| `finish.onePicture` | Your design is one picture, so its parts can't be tapped. Draw the shapes or type the words you want with a finish. | تصميمك صورة واحدة، فمش هينفع تدوس على أجزائه. ارسم الأشكال أو اكتب الكلام اللي عايزه بتشطيب. |
| `finish.only` (the tag's accessible name; the hint's words) | Finish only, no print | تشطيب بس، من غير طباعة |
| `finish.only.short` (the tag in the layers list) | Finish only | تشطيب بس |
| `finish.shapeHint` | Shapes and text you add here are a finish only, with no print under them. | الأشكال والكلام اللي بتضيفه هنا تشطيب بس، من غير طباعة تحته. |
| `finish.pickOne` | Pick a finish for this part. | اختار تشطيب للجزء ده. |
| `finish.added` | {finish}: +{price} {for}. | {finish}: +{price} {for}. |
| `finish.gone` | No {finish} on your design now: −{price}. | مفيش {finish} في تصميمك دلوقتي: −{price}. |
| `finish.notWith` | {finish} doesn't work with {paper}. | {finish} مش مع {paper}. |
| `finish.changePaper` | Change the paper | غيّر الورق |
| `finish.paperAsk.title` | Change to {paper}? | تغيّر الورق لـ {paper}؟ |
| `finish.paperAsk.body.one` (one finish; `{finish}` is its pass name) | {finish} doesn't work with {paper}. It leaves your design if you change. | {finish} مش مع {paper}. هيتشال من تصميمك لو غيّرت. |
| `finish.paperAsk.body.many` (two or more; `{list}` joined with the language's “and”) | {list} don't work with {paper}. They leave your design if you change. | {list} مش مع {paper}. هيتشالوا من تصميمك لو غيّرت. |
| `finish.paperAsk.yes` | Change the paper anyway | غيّر الورق برضه |
| `finish.paperAsk.no` | Keep {paper} | خلّيه {paper} |
| `finish.lamChanged` | We changed the lamination to matte for {finish}. | خلّينا السلوفان مط عشان {finish}. |
| `gloss.included` (existing) | Matte lamination is included in the price. | السلوفان المط داخل في السعر. |
| `finish.tag.not` (on a lamination or paper choice greyed by a finish in use; `{finish}` is a finish's name, never a paper's) | Not with {finish} | مش مع {finish} |
| `finish.tag.paper.white` (the tag of a finish card greyed by the paper; letterhead «أبيض») | Not on white | مش على أبيض |
| `finish.tag.paper.cream` (letterhead «كريمي») | Not on cream | مش على كريمي |
| `finish.tag.paper.matte` (folder «أبيض مطفي») | Not on matte | مش على مطفي |
| `finish.tag.paper.gloss` (folder «أبيض لامع») | Not on glossy | مش على لامع |
| `finish.tag.paper.kraft` (folder «كرافت») | Not on kraft | مش على كرافت |
| `finish.zoomHint` (question 13, **only if Management picks (a)**; drawn on the (a) half of f07's pair) | This part is small on screen. Pinch to zoom in and see its finish. | الجزء ده صغير على الشاشة. كبّر بالإصبعين عشان تشوف التشطيب. |
| `bar.wholeItem` (existing; the button on the corner picture while the design is close up) | See the whole item | شوف القطعة كلها |
| `finish.tag.max` (the tag of a finish card greyed by the limit) | Limit reached | وصلت للحد |
| `finish.max.few` | One design takes up to {n} finishes. Each foil colour counts as one. | التصميم الواحد بياخد لحد {n} تشطيبات. كل لون فويل بيتحسب تشطيب. |
| `finish.max.many` | One design takes up to {n} finishes. Each foil colour counts as one. | التصميم الواحد بياخد لحد {n} تشطيب. كل لون فويل بيتحسب تشطيب. |

In `foil.title`, `{finish}` is the foil's own name without a colour («فويل بارز: +١٬١٠٠ ج.م. للّون» / “Raised foil:
+EGP 1,100 per colour”); in `foil.title.one` it is the pass name with its colour.
`{for}` in `finish.added` is `finish.for.sheets` or `finish.for.folders`, in the product's own unit as its pack chip reads («لـ ١٬٠٠٠ ورقة» / “for 1,000 sheets”; never «نسخة»). Example: «فويل بارز ذهبي:
+١٬١٠٠ ج.م. لـ ١٬٠٠٠ ورقة.» / “Raised foil, gold: +EGP 1,100 for 1,000 sheets.”

### 8.5 The list, the chip, the meter, the legend

| Key | English | Arabic |
|---|---|---|
| `finish.list` | Finishes on your design | التشطيبات في تصميمك |
| `finish.chip` | {count} · +{price} | {count}، +{price} |
| `finish.show` | Show on the design | ورّيني على التصميم |
| `finish.removeAll` | Remove from every part | شيله من كل الأجزاء |
| `finish.removedAll` | We removed {finish} from {parts}. | شيلنا {finish} من {parts}. |
| `finish.total` | Total | الإجمالي |
| `finish.meter` | {finish} covers {pct}% of the {side} | {finish} على {pct}٪ من {side} |
| `finish.meter.busy` | {finish} covers — of the {side} | {finish} على — من {side} |
| `gloss.meter.ok` (existing) | Good | تمام |
| `finish.meter.warnTag` | A lot | كتير |
| `finish.meter.stopTag` | Too much | كتير أوي |
| `finish.meter.warn.gloss` | A lot of {finish}: the copies can stick together. Use less. | {finish} كتير: النسخ ممكن تلزق في بعض. قلّل منها. |
| `finish.meter.warn` | A lot of {finish} on the {side}. Use less so it comes out well. | {finish} كتير على {side}. قلّل عشان يطلع مظبوط. |
| `finish.meter.stop` | Too much {finish}. It must be under {pct}% to go on. | {finish} كتير أوي. لازم أقل من {pct}٪ عشان تكمّل. |
| `finish.legend.none` | No finishes here | ممنوع التشطيبات هنا |
| `gloss.zone.edge` (existing) | Edge | حافة |
| `gloss.zone.fold` (existing) | Fold | طيّة |

(`finish.meter.warn.gloss` keeps the approved reason for the two glosses; the reason for the foils is the
printer's to give, so `finish.meter.warn` says none.)

### 8.6 The checks

| Key | Level | English | Arabic |
|---|---|---|---|
| `finish.check.textStop` | stop | {name} is too small for {finish} ({pt}). It must be at least {min} to go on. | {name} صغير أوي على {finish} ({pt}). لازم يبقى {min} على الأقل عشان تكمّل. |
| `finish.check.textWarn` | warning | {name} ({pt}) may not come out clear in {finish}. {min} or more is best. | {name} ({pt}) ممكن مايطلعش واضح بـ {finish}. الأفضل {min} أو أكتر. |
| `finish.check.lineStop` | stop | The line of {name} is too thin for {finish} ({mm} mm). It must be at least {min} mm. | خط {name} رفيع أوي على {finish} ({mm} مم). لازم {min} مم على الأقل. |
| `finish.check.lineWarn` | warning | The line of {name} is a little thin for {finish} ({mm} mm). {min} mm or more is best. | خط {name} رفيع شوية على {finish} ({mm} مم). الأفضل {min} مم أو أكتر. |
| `finish.check.gap` | warning | The gap between {a} and {b} is small ({mm} mm). Leave {min} mm so they don't join. | الفاصل بين {a} و{b} صغير ({mm} مم). سيب {min} مم على الأقل عشان ما يلزقوش في بعض. |
| `finish.check.mixGap` | warning | {a} and {b} have different finishes and are very close ({mm} mm). Leave {min} mm between them. | {a} و{b} بتشطيبين مختلفين وقريبين أوي من بعض ({mm} مم). سيب {min} مم بينهم. |
| `finish.check.overlap` | stop | {a} and {b} are on top of each other with two finishes. One spot takes one finish: move one of them. | {a} و{b} فوق بعض بتشطيبين. المكان الواحد بياخد تشطيب واحد: حرّك واحد منهم. |
| `finish.check.edge` | stop | {name} is too close to the edge. Keep {mm} mm from the edge free of finishes. | {name} قريب من الحافة. سيب {mm} مم من الحافة من غير تشطيبات. |
| `finish.check.fold` | stop | {name} is on the fold. Keep {mm} mm next to the fold free of finishes. | {name} على الطيّة. سيب {mm} مم جنب الطيّة من غير تشطيبات. |
| `finish.check.big` | warning | A big solid area of {finish} ({w} × {h} mm): printers and workshops advise against it. Split it up or add a pattern. | مساحة كبيرة مصمتة من {finish} ({w} × {h} مم): المطابع والورش بتنصح تتجنّبها. قسّمها أو اعمل فيها شكل. |
| `finish.check.soft` | stop | {name} has {what}. A finish is always solid, so make it one flat colour with no {what}. | {name} فيه {what}. التشطيب دايمًا كامل، فخلّيه لون واحد من غير {what}. |
| `finish.what.gradient` / `.shadow` / `.clear` (**new keys**: approved as words on #306, but not in the code today; only `gloss.what.paper`, `.lam`, `.both` exist) | | a gradient / a shadow / see-through parts | تدرّج / ظل / شفافية |
| `finish.check.photo` | stop | {name} is over a photo. Photos can't take a finish. | {name} فوق صورة. الصور مش بتاخد تشطيبات. |
| `finish.check.white` | warning | {name} is white foil on {paper}: it will hardly show. | {name} فويل أبيض على {paper}: مش هيبان تقريبًا. |
| `finish.check.off` | stop | {finish} isn't available now. Pick another finish for {parts}. | {finish} مش متاح دلوقتي. اختار تشطيب تاني لـ {parts}. |
| `finish.check.tooMany.few` | stop | This design has more than {n} finishes. Remove one to go on. | التصميم ده فيه أكتر من {n} تشطيبات. شيل واحد عشان تكمّل. |
| `finish.check.tooMany.many` | stop | This design has more than {n} finishes. Remove one to go on. | التصميم ده فيه أكتر من {n} تشطيب. شيل واحد عشان تكمّل. |
| `finish.check.waiting` | stop | {name} has no finish yet. Pick one, or delete it. | {name} لسه من غير تشطيب. اختار واحد أو امسحه. |
| `gloss.check.more` (existing) | | and {n} more like this. | و{n} حاجة تانية زي دي. |
| `finish.stop.one` | toast | One thing about the finishes on the {side} must be fixed before you add to cart. | في حاجة واحدة في تشطيبات {side} لازم تتصلّح قبل ما تضيف للسلة. |
| `finish.stop.two` | toast | Two things about the finishes on the {side} must be fixed before you add to cart. | في حاجتين في تشطيبات {side} لازم يتصلّحوا قبل ما تضيف للسلة. |
| `finish.stop.few` | toast | {n} things about the finishes on the {side} must be fixed before you add to cart. | في {n} حاجات في تشطيبات {side} لازم يتصلّحوا قبل ما تضيف للسلة. |
| `finish.stop.many` | toast | {n} things about the finishes on the {side} must be fixed before you add to cart. | في {n} حاجة في تشطيبات {side} لازم يتصلّحوا قبل ما تضيف للسلة. |
| `checkAsk.title`, `checkAsk.fix`, `checkAsk.add`, `check.ok`, `check.ok.make`, `check.nothing` (existing) | | as today | as today |

The warnings she accepts travel with the design as the approved `pf.gloss*` lines do, one id per kind, with the
finish named: `pf.finishText`, `pf.finishGap`, `pf.finishMix`, `pf.finishBig`, `pf.finishCover`, `pf.finishWhite`,
`pf.blackPhotos` (the same sentences as above, numbers as numbers).

### 8.7 The black card

| Key | English | Arabic |
|---|---|---|
| `paper.blackcard` | (names file) | (names file) |
| `black.minWhy` | The black card is made from {n} folders up. | الكارت الأسود بيتعمل من {n} فولدر وطالع. |
| `black.packWhy` | The black card is made from {n} folders up. Pick another paper for fewer. | الكارت الأسود بيتعمل من {n} فولدر وطالع. اختار ورق تاني لو عايز أقل. |
| `black.on` | Black card. Words and shapes you add are hot foil; you can change the finish. | كارت أسود. الكلام والأشكال اللي تضيفها بصمة فويل، وتقدر تغيّر التشطيب. |
| `black.layerNote` (shortened after the lots' pictures: one line beside the chip) | Black card: finishes only | كارت أسود: تشطيبات بس |
| `black.proof.method` (the value of the proof's row «طريقة التنفيذ» on a black folder) | Finishes on black card | تشطيبات على كارت أسود |
| `black.tag` (changed after the first pictures: one line on a finish card; also the tag of a finish card greyed by the black card, and of the AI picture row) | Not on black | مش على الأسود |
| `black.noInk` (at the top of the properties, above the finish row) | No colour printing on the black card. Pick a finish instead. | مفيش طباعة ألوان على الكارت الأسود. اختار تشطيب. |
| `printArea.make` (existing: the site's own «made» twin of `printArea`, as for engraved and laser-cut pieces; **the label over the black card**, in place of «منطقة الطباعة»; decided 6 Dec 2026 for the final review's row 6) | Design area · {w} × {h} cm | منطقة التصميم، {w} × {h} سم |
| `black.clearNote` | Clear gloss has no colour. On black it shows when the folder moves in the light. | اللمعة الشفافة ملهاش لون. على الأسود بتبان لما الفولدر يتحرك في النور. |
| `black.photo` | Photos can't go on the black card. Upload a logo with a transparent background: it becomes one finish. | الصور مش بتتحط على الكارت الأسود. ارفع لوجو بخلفية شفافة وهيبقى تشطيب واحد. |
| `black.hidden` | Hidden on the black card | متخبّي على الكارت الأسود |
| `black.move.title` | Move this design onto the black card? | تنقل التصميم ده على الكارت الأسود؟ |
| `black.move.noInk` | There is no colour printing on the black card. Every part becomes a finish in one colour. | مفيش طباعة ألوان على الكارت الأسود. كل جزء بيبقى تشطيب بلون واحد. |
| `black.move.parts.one` | 1 part becomes {finish}. | جزء واحد هيبقى {finish}. |
| `black.move.parts.two` | 2 parts become {finish}. | جزئين هيبقوا {finish}. |
| `black.move.parts.few` | {n} parts become {finish}. | {n} أجزاء هيبقوا {finish}. |
| `black.move.parts.many` | {n} parts become {finish}. | {n} جزء هيبقوا {finish}. |
| `black.move.change` | You can change the finish and colour of each part after. | تقدر تغيّر تشطيب ولون كل جزء بعد كده. |
| `black.move.kept.one` | 1 part keeps the finish it has. | جزء واحد هيفضل بتشطيبه. |
| `black.move.kept.two` | 2 parts keep the finish they have. | جزئين هيفضلوا بتشطيبهم. |
| `black.move.kept.few` | {n} parts keep the finish they have. | {n} أجزاء هيفضلوا بتشطيبهم. |
| `black.move.kept.many` | {n} parts keep the finish they have. | {n} جزء هيفضلوا بتشطيبهم. |
| `black.move.photos.one` | 1 photo can't go on the black card. We hide it; it comes back if you return to another paper. | صورة واحدة مش بتتحط على الكارت الأسود. هنخبّيها، وهترجع لو رجعت لورق تاني. |
| `black.move.photos.two` | 2 photos can't go on the black card. We hide them; they come back if you return to another paper. | صورتين مش بيتحطوا على الكارت الأسود. هنخبّيهم، وهيرجعوا لو رجعت لورق تاني. |
| `black.move.photos.few` | {n} photos can't go on the black card. We hide them; they come back if you return to another paper. | {n} صور مش بيتحطوا على الكارت الأسود. هنخبّيهم، وهيرجعوا لو رجعت لورق تاني. |
| `black.move.photos.many` | {n} photos can't go on the black card. We hide them; they come back if you return to another paper. | {n} صورة مش بيتحطوا على الكارت الأسود. هنخبّيهم، وهيرجعوا لو رجعت لورق تاني. |
| `black.move.fx` | Gradients, shadows and see-through parts become one solid colour. | التدرّجات والظلال والأجزاء الشفافة هتبقى لون واحد كامل. |
| `black.move.start` | Start with this foil colour | ابدأ بلون الفويل ده |
| `black.move.price` | Black card +{paper} · {finish} +{price} | الكارت الأسود +{paper}، و{finish} +{price} |
| `black.move.yes` | Move it onto black | انقله على الأسود |
| `black.move.no` | Keep {paper} | خلّيه {paper} |
| `black.moved` | Moved onto the black card. | اتنقل على الكارت الأسود. |
| `black.off` | Back to {paper}. Your finishes stay; hidden photos are back. | رجعنا لـ {paper}. تشطيباتك زي ما هي، والصور المخبّية رجعت. |
| `black.check.photos.one` | 1 photo is hidden: photos are not made on the black card. | صورة واحدة متخبّية: الصور مش بتتعمل على الكارت الأسود. |
| `black.check.photos.two` | 2 photos are hidden: photos are not made on the black card. | صورتين متخبّيين: الصور مش بتتعمل على الكارت الأسود. |
| `black.check.photos.few` | {n} photos are hidden: photos are not made on the black card. | {n} صور متخبّيين: الصور مش بتتعمل على الكارت الأسود. |
| `black.check.photos.many` | {n} photos are hidden: photos are not made on the black card. | {n} صورة متخبّيين: الصور مش بتتعمل على الكارت الأسود. |
| `black.pv.note` | On black, clear gloss shows mostly as the folder moves in the light. | على الأسود، اللمعة الشفافة بتبان أكتر لما الفولدر يتحرك في النور. |
| `black.proof.note` | Real black card. Nothing is printed in colour on it: what you see is foil and gloss. | كارت أسود حقيقي. مفيش طباعة ألوان عليه: اللي شايفه فويل ولمعة. |

In `black.move.price`, `{paper}` is the black card's price for the pack and `{price}` the starting foil's.

`black.help` (a line under the paper choices) is **withdrawn** (ruling 6): not drawn, not built, not asked. The
toast `black.on`, the line in the pill's slot (`black.layerNote`) and `black.noInk` say it where she is looking.

### 8.8 The preview, the proof, the cart, the order page, the invoice

| Key | English | Arabic |
|---|---|---|
| `finish.pv.tab` | Finishes | التشطيبات |
| `gloss.view.art` (existing) | Artwork | التصميم |
| `finish.view.only` | Finishes only | التشطيبات بس |
| `finish.view.over` | Finishes over the artwork | التشطيبات فوق التصميم |
| `finish.view.all` | All | الكل |
| `finish.pv.note` | The preview is a guide, not an exact replica. Fine details, small text and how strong the shine is may look different. | المعاينة للتوضيح، مش نسخة طبق الأصل. التفاصيل الصغيرة والكلام الصغير وقوة اللمعة ممكن يبانوا مختلفين. |
| `finish.pv.to3d` | See it move in 3D | شوفها بتتحرك في ثلاثي الأبعاد |
| `finish.pv.closer` (Realistic and 3D, while «الكل» is chosen) | Tap a finish to see it up close. | دوس على تشطيب عشان تشوفه عن قرب. |
| `finish.pv.turn.sheet` | Turn the sheet to see the finishes catch the light. | لفّ الورقة عشان تشوف التشطيبات في النور. |
| `finish.pv.turn.folder` | Turn the folder to see the finishes catch the light. | لفّ الفولدر عشان تشوف التشطيبات في النور. |
| `finish.pv.no3d` | The Realistic view shows your finishes. | المعاينة الواقعية بتورّيك التشطيبات. |
| `finish.pv.inkOnly` | This view shows the print colours only, without the finishes. | المعاينة دي بتورّي ألوان الطباعة بس، من غير التشطيبات. |
| `pv.realistic`, `pv.3d`, `pv.proof`, `pv.spin`, `pv.drag`, `pv.loading`, `pv.no3d` (existing) | as today | as today |
| `finish.more.one` | and 1 more | وواحد كمان |
| `finish.more.two` | and 2 more | واتنين كمان |
| `finish.more.few` | and {n} more | و{n} كمان |
| `finish.more.many` | and {n} more | و{n} كمان |
| `finish.fewer` | Show fewer | اعرض أقل |
| `finish.proof.title` | Finishes proof | بروفة التشطيبات |
| `gloss.proof.lam`, `gloss.proof.lamValue` (existing) | Lamination · Matte (included) | السلوفان · مط (داخل في السعر) |
| `finish.proof.ok` | I've previewed the design and its finishes, and I approve where each finish goes and its colour. | شفت التصميم والتشطيبات في المعاينة، وموافق على مكان كل تشطيب ولونه. |
| `finish.proof.needOk` | Tick the second box to approve the finishes. | علّم على المربع التاني علشان توافق على التشطيبات. |
| `invoice.finish.head` | Finishes | التشطيبات |
| `proof.product`, `proof.size`, `proof.copiesTotal`, `proofPage.needOk` (existing) | as today | as today |

`finish.more.*` and `finish.fewer` are used in the cart and on the order page only (and as the last chip of the
preview's filter). The proof and the invoice never fold.

Cart, order and invoice lines use the pass names of `names.md` section 3 as they are, with the price after them.
Examples, 360 px:

- Arabic, cart: «التشطيبات» then «لمعة مسطّحة +٦٠٠ ج.م.» · «لمعة بارزة 3D +٩٠٠ ج.م.» · «فويل بارز ذهبي +١٬١٠٠ ج.م.»
  then the button «وواحد كمان».
- English, cart: “Finishes” then “Flat gloss +EGP 600”, “3D raised gloss +EGP 900”, “Raised foil, gold +EGP 1,100”,
  then “and 1 more”.

### 8.9 What the server answers (for `src/i18n.js`; shown in today's red toast)

| Key | When | English | Arabic |
|---|---|---|---|
| `finishMin` | finishes on fewer copies than the minimum | Finishes are made from {n} copies up. Choose {n} or more, or remove the finishes. | التشطيبات بتتعمل من {n} نسخة وطالع. اختار {n} أو أكتر، أو شيل التشطيبات. |
| `finishNotHere` | a finish on another product | Finishes aren't available on this product. | التشطيبات مش متاحة على المنتج ده. |
| `foilColour` | a foil colour not on the list (white on raised foil…) | That foil colour isn't available. Pick another. | لون الفويل ده مش متاح. اختار لون تاني. |
| `finishOff` | the switch is off, or a finish was turned off after she chose it | Finishes aren't available right now. Remove them to order, or try again later. | التشطيبات مش متاحة دلوقتي. شيلها عشان تطلب، أو جرّب بعدين. |
| `finishPaper` | a finish on a paper it does not work with | One of your finishes doesn't work with this paper. Open the design and change it. | في تشطيب في تصميمك مش مع الورق ده. افتح التصميم وغيّره. |
| `finishCheck` | a stop the editor should have caught | Something about the finishes must be fixed. Open the design and look at the check list. | في حاجة في التشطيبات لازم تتصلّح. افتح التصميم وشوف قايمة الفحص. |
| `blackMin` | black card under the minimum | The black card is made from {n} folders up. | الكارت الأسود بيتعمل من {n} فولدر وطالع. |
| `blackInk` | an ink layer sent for the black card | There is no colour printing on the black card. Open the design and give each part a finish. | مفيش طباعة ألوان على الكارت الأسود. افتح التصميم وادّي كل جزء تشطيب. |
| `badOption` (existing) | anything else | That option isn't available for this product. | as today |

### 8.10 The text style's name on these two products (question 12)

| Key | English | Arabic |
|---|---|---|
| `fx.gold.print` (in place of `fx.gold` «ذهبي» on letterheads and folders, once finishes are live) | Gold gradient (print) | تدرّج ذهبي (طباعة) |

---

## 9. Sample data for the pictures

Made-up companies (no real brand is meant; change a name if it turns out to be a real one). No Marvel art, no
customer's data. **Every price and every pack of 1,000 and more is a sample**, said so in the sheet's text, never
drawn inside a screen.

### 9.1 The letterhead: «روافد للاستشارات الهندسية» / “Rawafed Engineering Consultants”

Paper «أبيض» / White. A4. Navy ink `#1f2a44`.

| Part | Print | Finish in the main pictures |
|---|---|---|
| Logo: three wavy lines in a ring (transparent background) | navy | Raised foil, gold |
| Company name, 22 pt | navy | 3D raised gloss |
| Tagline «نصمّم اللي يعيش» / “Built to last”, 11 pt | grey | plain |
| Thin line under the header, 1 mm | none (finish only) | Hot foil, silver |
| Band at the foot, 12 mm high, a pattern of the three lines | pale blue | Flat gloss |
| Address, phone and site, 9 pt | grey | plain (in the check frame: hot foil silver, to show the text-size warning) |

Sample packs and prices: 100 sheets EGP 300 · 250 EGP 600 · 500 EGP 850 (today's) · **1,000 EGP 1,500 · 2,000
EGP 2,700 · 5,000 EGP 6,000 (samples)**.

| Finish (sample prices) | 1,000 sheets | 5,000 sheets |
|---|---|---|
| Flat gloss | +600 | +2,200 |
| 3D raised gloss | +900 | +3,400 |
| Raised foil, each colour | +1,100 | +4,200 |
| Hot foil, each colour | +800 | +3,000 |

- Main case, 1,000 sheets: 1,500 + 600 + 900 + 1,100 + 800 = **EGP 4,900** (finishes +3,400).
- Step by step for the price pictures: 1,500 → 2,600 → 3,500 → 4,300 → 4,900.
- Biggest case (the plan's), 5,000 sheets, five finishes: flat gloss 2,200 + raised gloss 3,400 + raised foil gold
  4,200 + raised foil silver 4,200 + hot foil holographic 3,000 = +17,000; with the pack **EGP 23,000**. (Silver:
  the line. Holographic: a round seal «معتمد» / “Approved” at the foot.)
- Under 1,000: 500 sheets, EGP 850; the button reads «خلّيها ١٬٠٠٠ ورقة بـ ١٬٥٠٠ ج.م.».
- Meter samples: raised gloss 4% «تمام»; flat gloss 34% «كتير» (the band made taller, for the warning frame).

### 9.2 The folder: «بيت الياسمين للتطوير العقاري» / “Bayt Al Yasmin Developments”

A4 folder, the whole outside as one piece (Arabic folder: the front is the left half). Green ink `#1f5c4a`.

| Part | On «أبيض مطفي» | After the move onto «كارت أسود» |
|---|---|---|
| Logo: a jasmine flower of five petals (transparent background), front | green and gold print | Hot foil, gold |
| Company name, 30 pt, front | green | Hot foil, gold |
| Tagline «بيوت تتعاش» / “Homes to live in”, 14 pt, front | grey | Hot foil, white (she changes it) |
| Photo of a building, front, lower third | photo | hidden |
| Band of petals along the foot, both panels | pale green with a gradient | 3D raised gloss, solid (she changes it) |
| Address, phone, site, 11 pt, back | grey | Hot foil, gold |
| Small logo, back | green | Hot foil, gold |

Move dialog counts for this design: 6 parts become hot foil, gold; 0 keep a finish; 1 photo hidden; gradients
become solid.

Sample packs and prices: 25 folders EGP 750 · 50 EGP 1,200 · 100 EGP 1,950 · 250 EGP 3,950 (today's) · **1,000
EGP 12,000 · 2,000 EGP 22,000 (samples)**. Black card **+2,000 per 1,000 (sample)**.

| Finish (sample prices) | 1,000 folders |
|---|---|
| Flat gloss | +1,800 |
| 3D raised gloss (matte lamination included, as approved on #306) | +2,600 |
| Raised foil, each colour | +3,200 |
| Hot foil, each colour | +2,400 |

- Black folder, 1,000: 12,000 + 2,000 + hot foil gold 2,400 + hot foil white 2,400 + raised gloss 2,600 =
  **EGP 21,400**.
- Right after the move (gold only): 12,000 + 2,000 + 2,400 = EGP 16,400. The dialog's price line: «الكارت الأسود
  +٢٬٠٠٠ ج.م.، وبصمة فويل ذهبي +٢٬٤٠٠ ج.م.».
- Under 1,000: 250 folders, EGP 3,950; the button reads «خلّيها ١٬٠٠٠ فولدر بـ ١٢٬٠٠٠ ج.م.».
- White-paper folder for Journey E (English, 1366): Matte white, 1,000: logo raised foil gold, a border flat gloss:
  12,000 + 3,200 + 1,800 = EGP 17,000.

### 9.3 Order data for the cart, order page and invoice

Order number 1042 (made up). Customer «منى السيد» / “Mona El Sayed” (made up). Two items: the letterhead (main
case, EGP 4,900) and the black folder (EGP 21,400). Shipping as the site shows it today. Paid by transfer
(InstaPay), as the page words it today.

This order stays as it is. The dashboard's biggest case is a **second order with its own number** (the dashboard's
designer picks it), in the same shared file `mock/finish-data.js` (ruling 4): the same names, prices and makers on
both sides.

Prices on a finish card are the price alone: in these samples the longest is “+EGP 4,200” / «+٤٬٢٠٠ ج.م.». Lot A
also tests a five-figure run (“+EGP 17,000”) in the card's 77 px beside the mark: it must fit on one line or the
check is told before the cards are drawn.

---

## 10. Frames for the UI designers

Width · language · lot · kind · state. The ids did not change. Sample data from section 9 (in the shared
`mock/finish-data.js`, Lot A's). Lots, strips, crops and twins are grouped as the design-system check's section 4
groups them.

**The four lots** (no frame in two lots; file names `<prefix>-<frame id>-<short name>.html`):

| Lot | Prefix | What it is | Frames | Count |
|---|---|---|---|---|
| A | `fa-` | The look and the core of the editor | f02 to f07, f09 to f16 | 14 |
| B | `fb-` | Quantity, the list, the checks | f01, f08, f22 to f30, f43, f54 | 13 |
| C | `fc-` | The black folder in the editor | f31 to f41 | 11 |
| D | `fd-` | The preview and after the editor | f17 to f21, f42, f44 to f53 | 16 |

Lot A writes the shared files (`mock/finish.css`, `finish-draw.js`, `finish-data.js`, the parts sheet
`fa-00-parts.html`) and the two key frames f14 and f15 first; the other lots link them and ask Lot A for a change
(ruling 5).

**Kinds.**

- **Hand-drawn, at true size (26):** f01, f04, f05, f06, f07, f08, f11, f14, f15, f17, f18, f19, f20, f22, f26, f28,
  f33, f34, f35, f38, f42, f44, f47, f48, f50, f52.
- **Strips** (several states on one sheet): S1 = f02 + f03 + f16 (A); S2 = f04 + f05 + f06 (A; three phones, each
  drawn in full); S3 = f22 + f23 + f24 (B); S4 = f26 + f27 (B); S5 = f31 + f32 (C); S6 = f35 + f36 (C);
  S7 = f37 + f41 (C).
- **Crops** (the changed region and enough round it to place it): f13, f21, f29, f30, f43, f54. The long pages
  f47, f48, f49, f52, f53 also come as crops of at most 360 × 780, as on the #306 sheets.
- **Twins by script** from the Arabic or 360 frame, then checked by eye for wrapping, the price runs and
  mirroring (11): f09, f10, f12, f25, f39, f40, f45, f46, f49, f51, f53. f19 is drawn, not a twin.

| Id | Width | Lang | Lot | Kind | Screen and state |
|---|---|---|---|---|---|
| f01 | 360 | AR | B (`fb-`) | Hand-drawn | Letterhead, product sheet, 1,000 sheets: the four finishes as information rows (mark, name, trade name, price; the foils say "per colour"), the help line, the button `finish.go`; nothing used |
| f02 | 360 | AR | A (`fa-`) | Strip S1 | Design area, Print layer: the pill and `finish.printNote` |
| f03 | 360 | AR | A (`fa-`) | Strip S1 | Finishes layer, nothing used: ghost, edge band with its label, the empty line |
| f04 | 360 | AR | A (`fa-`) | Hand-drawn, strip S2 | Logo selected: the finish row in `#el-strip`, five finish cards in three columns by two rows (the name; under it the mark and the price alone); the meter stepped aside. With it **one extra crop at 360 × 640**, marked "needs the room rule changed" |
| f05 | 360 | AR | A (`fa-`) | Hand-drawn, strip S2 | «فويل بارز» chosen: the colours in the cards' place at the same height: the back link, the title with the price per colour, five named colour cards, `foil.pick`; nothing applied yet |
| f06 | 360 | AR | A (`fa-`) | Hand-drawn, strip S2 | Gold applied: the toast with the price and «تراجع», total 2,600, the chip at the far end of the pill's row, `finish.logoFoil` |
| f07 | 360 | AR | A (`fa-`) | Hand-drawn | Four finishes placed: canvas (small parts at the size floor), chip «٤ تشطيبات، +٣٬٤٠٠ ج.م.», the one meter row; the same letterhead at 300% beside it (ruling 19). With it **one extra pair, (a) and (b) side by side, for question 13**: the company name chosen and the finish row open, (a) at fit size with `finish.zoomHint`, (b) close up at 280% with the corner picture and «شوف القطعة كلها» (section 15.4) |
| f08 | 360 | AR | B (`fb-`) | Hand-drawn | The list sheet «التشطيبات في تصميمك»: pack, four rows (mark, name, parts, price, the bin button), total; one row tapped (its parts marked) |
| f09 | 360 | EN | A (`fa-`) | Twin by script | Twin of f07 |
| f10 | 360 | EN | A (`fa-`) | Twin by script | Twin of f04 + f05 (hot foil: six colours; the card says "In use", a tick on gold, `foil.tickNote`) |
| f11 | 1366 | AR | A (`fa-`) | Hand-drawn | Finishes layer, docked panel: switch; the one worst meter row sticky at the top; finish cards in two columns with the colours open under them; the list with prices; all meter rows in the check section |
| f12 | 1366 | EN | A (`fa-`) | Twin by script | Twin of f11 |
| f13 | 360 | AR | A (`fa-`) | Crop | A photo selected: the grid greyed (dashed look) with `finish.photo`; beside it the layers list with a finish-only line tagged «تشطيب بس», a small part picked from the list |
| f14 | 1366 | AR | A (`fa-`) | Hand-drawn (first) | The key: one word in each of the thirteen passes and plain, on **all four papers** (white, cream, kraft, black card), at the three sizes of the size floor, with the marks and the legend, including the no-finish band's entry on cream and kraft |
| f15 | 360 | AR | A (`fa-`) | Hand-drawn (first) | The same key at phone scale, with a grey-scale copy beside it |
| f16 | 360 | AR | A (`fa-`) | Strip S1 | Print layer with the four finishes in place (their look stays; marks). With it **one extra crop**: the text-style row with «تدرّج ذهبي (طباعة)» in place of «ذهبي», and the row greyed with `finish.fxOff` for a word in foil (question 12, section 6.4) |
| f17 | 360 | AR | D (`fd-`) | Hand-drawn | Preview, Realistic: letterhead, four finishes, the chips («الكل» + four; they are the legend), `finish.pv.closer`, `finish.pv.to3d` |
| f18 | 360 | AR | D (`fd-`) | Hand-drawn | Preview, 3D: three stills (section 16.5): the whole sheet turning with «الكل» chosen; close on the company name with «لمعة بارزة 3D» chosen, the light crossing it; close on the foot band with «لمعة مسطّحة» chosen |
| f19 | 1366 | EN | D (`fd-`) | Hand-drawn (not a twin) | Preview, 3D, biggest case (five finishes, with holographic): three stills |
| f20 | 360 | AR | D (`fd-`) | Hand-drawn | Preview, «التشطيبات» tab: the three views, the chips (mark + name) as the only legend, one finish chosen |
| f21 | 360 | AR | D (`fd-`) | Crop | Preview states: loading, 3D not supported, reduce motion |
| f22 | 360 | AR | B (`fb-`) | Hand-drawn, strip S3 | Under 1,000: product sheet at 500 sheets: the same four rows with the tag «من ١٬٠٠٠» in place of the price, the reason, the full-width button |
| f23 | 360 | AR | B (`fb-`) | Strip S3 | Under 1,000: the pill's greyed half tapped: the dialog (title, reason, «خلّيها ١٬٠٠٠ ورقة بـ ١٬٥٠٠ ج.م.», «مش دلوقتي») |
| f24 | 360 | AR | B (`fb-`) | Strip S3 | After «خلّيها ١٬٠٠٠ ورقة»: toast with «تراجع», the rows and the pill half live |
| f25 | 1366 | EN | B (`fb-`) | Twin by script | Under 1,000 in the docked panel (folder, 250) |
| f26 | 360 | AR | B (`fb-`) | Hand-drawn, strip S4 | Lowering to 500 with four finishes: the dialog |
| f27 | 360 | AR | B (`fb-`) | Strip S4 | After it: canvas without finishes, toast; and back at 1,000: `finish.kept` with its two buttons, stacked |
| f28 | 360 | AR | B (`fb-`) | Hand-drawn | Checks: the sheet with all the meter rows (each with its mark), a warning (9 pt in hot foil), a stop (edge), two finishes too close, the legend |
| f29 | 360 | AR | B (`fb-`) | Crop | A stop at add to cart: red toast, the part in the stop outline; a part waiting for its finish in the same outline with `finish.pickOne` as the line under the cards; beside it the "please check" dialog for warnings only |
| f30 | 360 | AR | B (`fb-`) | Crop | Greyed in the row: a finish card that does not go with kraft (dashed look and the tag «مش على كرافت», `finish.tag.paper.kraft`; `finish.notWith`, «غيّر الورق»); the limit reached |
| f31 | 360 | AR | C (`fc-`) | Strip S5 | Folder, 250: the black swatch greyed with «من ١٬٠٠٠», tapped: the dialog (title, `black.minWhy`, two buttons) |
| f32 | 360 | AR | C (`fc-`) | Strip S5 | Folder, 1,000, design on «أبيض مطفي» (before) |
| f33 | 360 | AR | C (`fc-`) | Hand-drawn | The move dialog: counts, the six named starting colours, the price line, two buttons |
| f34 | 360 | AR | C (`fc-`) | Hand-drawn | After the move: black canvas, hot foil gold, toast with «تراجع», `black.layerNote` in the pill's slot; no line under the paper choices |
| f35 | 360 | AR | C (`fc-`) | Hand-drawn, strip S6 | Tagline selected on black: the cards with «عادي» greyed (tag «مش على الأسود», one line); then hot foil's six colours in the cards' place, white chosen |
| f36 | 360 | AR | C (`fc-`) | Strip S6 | The band in raised gloss on black with `black.clearNote`; the properties without colour tools, `black.noInk` at their top |
| f37 | 360 | AR | C (`fc-`) | Strip S7 | Image tool refusing a photo (`black.photo`); the AI tool open on black with its logo tab greyed and tagged (the tool itself is live); the layers list with the hidden photo; the warning in the check list |
| f38 | 1366 | AR | C (`fc-`) | Hand-drawn | Black folder, whole outside: both panels, spine band and edge band labelled; the panel with the list and the one worst meter row naming its panel; the AI tool's button live |
| f39 | 1366 | EN | C (`fc-`) | Twin by script | Twin of f38 |
| f40 | 360 | EN | C (`fc-`) | Twin by script | Twin of f33 and f35 |
| f41 | 360 | AR | C (`fc-`) | Strip S7 | Back to «أبيض مطفي»: toast with «تراجع», the photo back, the pill back |
| f42 | 360 | AR | D (`fd-`) | Hand-drawn | Black folder preview: Realistic, and 3D in three stills (`black.pv.note`) |
| f43 | 1366 | EN | B (`fb-`) | Crop | Folder on Matte white (Journey E): a border across the spine in red with its check; the paper question (`finish.paperAsk`) |
| f44 | 360 | AR | D (`fd-`) | Hand-drawn | Cart: the letterhead with four finishes, the block with marks: closed (three + «وواحد كمان») and open (with prices) |
| f45 | 360 | EN | D (`fd-`) | Twin by script | Cart: biggest case, five finishes on 5,000 sheets, and the black folder under it |
| f46 | 1366 | AR | D (`fd-`) | Twin by script | Cart, both items |
| f47 | 360 | AR | D (`fd-`) | Hand-drawn, also crops | Proof, letterhead: summary with all four finishes listed (never folded), the three views with the chips, the two ticks |
| f48 | 360 | AR | D (`fd-`) | Hand-drawn, also crops | Proof, black folder: paper row, `black.proof.note`, the views |
| f49 | 1366 | EN | D (`fd-`) | Twin by script, also crops | Proof, letterhead; and the second tick left empty (`finish.proof.needOk`) |
| f50 | 360 | AR | D (`fd-`) | Hand-drawn | Order page: both items with their blocks (mark + name), folded past three, one open |
| f51 | 1366 | EN | D (`fd-`) | Twin by script | Order page, both items |
| f52 | 360 | AR | D (`fd-`) | Hand-drawn, also crops | Invoice: head row and sub-rows for both items; every finish its own line (mark, name, amount), none folded |
| f53 | 1366 | EN | D (`fd-`) | Twin by script, also crops | Invoice of the second sample order (#1047, the shared file's own): the biggest letterhead, all five finishes listed. No made-up order number |
| f54 | 360 | AR | B (`fb-`) | Crop | Refusals: `finishMin`, `blackInk`, `finishOff` toasts; offline on save |

54 frames: 42 at 360 and 12 at 1366; 42 Arabic and 12 English. With the strips, about 44 sheets. The two extra
crops (in f04 and f16) and the pair for question 13 (in f07) ride on their frames and add no id. `black.help` is in no frame (ruling 6). Every price and
every pack above 1,000 is marked as a sample on the sheet's text (ruling 12).

---

## 11. Questions for Management

Checked first: `CLAUDE.md`, #339 and the plan, #306's answers (`owner-answers.md`), and `rulings.md` (Management's
answers of 5 Dec 2026, 19:02 Cairo). The numbers did not change. **Still to ask: 1, 4, 5, 9, 10, 11, 12, 13.** Every
open question is drawn as recommended (ruling 7).

| # | Question (yes or no) | We recommend | Status |
|---|---|---|---|
| 1 | The names: «لمعة مسطّحة» (under it «سبوت يو في») for flat spot UV, «فويل بارز» for raised foil, «بصمة فويل» (under it «هوت فويل») for hot foil, «عادي» for a part with no finish, «كارت أسود», and the colours «ذهبي، فضي، روز جولد، هولوجرام، جليتر، أبيض»? («لمعة بارزة 3D» stays as you approved it.) | Yes | Open |
| 2 | No "switch it on" step: a finish, or a foil colour, is added to the price when its first part gets it and leaves the price when its last part loses it, with its price shown on the choice before she taps? | Yes | **Decided by Management, 5 Dec 2026, 19:02: yes.** Not asked again; shown as "you decided, drawn" |
| 3 | Folders: finishes on the outside only, front and back panels alike (one price for the whole outside), never on the spine; nothing on the inside or the pocket for now? | Yes | **Decided by Management, 5 Dec 2026, 19:02: yes.** Not asked again |
| 4 | When she lowers the quantity under 1,000 with finishes placed: we ask first, then the order is made without finishes, their places are kept, and they come back (at their price) only if she says so? | Yes | Open |
| 5 | Under 1,000, the design area also shows the «تشطيبات» half of the pill, greyed with «من ١٬٠٠٠» (tapping it asks, with the reason and the button to 1,000), not only the rows in the product sheet? | Yes | Open |
| 6 | A design moved from a white paper onto the black card: every word, shape and logo becomes hot foil in one colour she picks in the same step (gold preselected); photos are hidden, not deleted, and come back if she returns to another paper? | Yes | **Decided by Management, 5 Dec 2026, 19:02: yes.** Not asked again |
| 7 | On the black card, words may take any of the four finishes (hot foil preselected), as shapes and logos may? | Yes, with the text-size check | **Decided by Management, 5 Dec 2026, 19:02: yes.** Not asked again |
| 8 | (One line under the paper choices while the black card is chosen.) | | **Withdrawn by the chief of staff, ruling 6.** Not drawn, not asked |
| 9 | Folders: when 3D raised gloss, flat gloss or raised foil is used, matte lamination is set and its price is inside the finish's price, as you approved for raised gloss on #306, until the printer's quote says otherwise? | Yes | Open |
| 10 | In the cart and on the order page the finishes are a list under the item (each with its price in the cart), and more than three are folded behind «واتنين كمان»; the proof and the invoice always list every finish, each on its own line? | Yes | Open |
| 11 | After she has paid (a revise link, or the team fixing a file): finishes can be moved or made bigger to clear a check, but none is added or removed? | Yes | Open |
| 12 | On letterheads and folders, the text style «ذهبي» (a printed gold gradient) is renamed «تدرّج ذهبي (طباعة)» / “Gold gradient (print)”, so a printed gold is never taken for foil? | Yes | Open (new: the check's conflict 7, ruling 11). Drawn as recommended, on f16's crop |
| 13 | On a phone, when she picks a small part to give it a finish (the company name on a letterhead is about 10 px high on the screen), the design comes close on that part by itself, until it is big enough to show its finish, so she sees the finish well while she chooses; it goes back to the whole sheet when she lets go of the part, and «شوف القطعة كلها» is always there? (The other way: the design stays as it is and one line tells her to zoom with two fingers.) | Yes: it comes close by itself | Open (new: rulings 19; a new part, so it needs his yes and a picture). Shown on f07 as (a) and (b) side by side |

Not in this list: whether the black folder card is a blank or a production supply is the chief of staff's own
question on the sheet (ruling 8).

---

## 12. Notes for the chief of staff (not Management's)

1. **Printer's numbers the pictures stand on** (Research chat): for each finish the text and line floors, the two
   gaps, the edge and fold bands, the coverage numbers, the big-area size, which papers and laminations each finish
   works with (the letterhead's 100 gsm paper has no lamination at all), whether two finishes may overlap, how many
   finishes one design may carry, and whether holographic and glitter cost the same as the other colours.
2. **Go-live order:** if the packs of 1,000 and more go live before the finishes switch, the greyed state does not
   exist yet (no row, no word). The greyed state appears with the switch.
3. **The quantity of several lines:** the minimum is the item's total copies (plan), so 500 + 500 opens the
   finishes; a finish's price then follows the total, by the same "cheapest packs that make at least as many" rule
   the packs use (`packCover`). The main chat should confirm the price table can answer that.
4. **Where the finishes are stored with the item** decides whether the cart can list them without a second request
   (today the options ride inside `size.label`). The main chat's to design; the spec only asks that the list comes
   with the item.
5. **Emails** were not in the brief's groups 1 to 6; they should carry the same names, one per line.
6. **Wording of the under-1,000 dialog** says «هيتعمل» ("is made"), not «هيتطبع», so it never says or implies who
   prints.
7. **For the main chat, not changed here:** product colours in `src/products.js` spell gold «دهبي» (19 places,
   for example 864, 1691, 1768); the foil and the text style say «ذهبي». One spelling is wanted once the finishes
   are live.
8. **For the «editor» chat (build notes from the check, not design questions):** at 360 × 640 the finish row holds
   only if the pill's room is kept above the sheet alone while a strip is open (the check's 1.3); which text
   styles count as "a gradient or a shadow" for the clear-gloss stop (section 6.4) is theirs to list from
   `TEXT_FX`.
9. **Five-figure prices on a finish card** (“+EGP 17,000” in 77 px) are Lot A's to measure on the parts sheet
   before the cards are drawn; the samples of section 9 stay under five figures on a card.
10. **The second button of the two "go to 1,000" dialogs** uses a new key `finish.minAsk.no` with the words of
    today's `draft.fullLater` (“Not now” / «مش دلوقتي»). The main chat may reuse that key in its place; the words
    are what matter.

---

## 13. What I checked in the code, and what I did not

Read on this branch (`uiux/design-work` at `6f878c71`), 5 Dec 2026. Nothing was run.

- `src/products.js`: `letterhead` 1151-1158 (papers white and cream, packs 100 / 250 / 500, one side, no options);
  `folders` 2310-2327 (papers matte, glossy, kraft; lamination option; packs 1 to 250; one side «من بره» that is
  the whole outside, `FOLDER` 2024, `FOLDER_ZONES` 2032, `FOLDER_SPINE` 2033); `laminationOption` 2144-2153;
  `qty()` 1060; `PAPER_FINISH` 1061-1065; `BIZCARD_PAPERS` 1073-1076; `GLOSS_TEAM_FEE` 1084; `glossOption`
  1090-1103; business cards 1107-1133; model and safe lines 3652 (letterhead: `pad`, safe 0.25 in, bleed 0), 3670
  (folders: `block`, safe 0.25 in, bleed 0.12 in).
- `public/js/gloss-rules.js`: `SETTINGS` 38-56; `PRODUCTS` 65-88; `edgeMm` 116-122; `zones` 145-163;
  `coverageLevel` 178-183; `checkElements` 206-256; `group` 262-279.
- `src/gloss.js`: `enabled` 28-30; `forShop` 38-44; `problem` 57-70; `sideRecord` 100-113; `jobText` 136-157;
  `proofSides` / `proofSide` / `proofSummary` 185-197.
- `public/js/editor.js`: the gloss section 4765-5900: `glossCfg` 4786-4795; the pill and chips 4872-4881; the
  option row and greyed chips 4887-4958; `glossChoose` 4981-5005; the locks and `setGlossLayer` 5025-5068;
  `glossKindOf` and the logo test 5077-5116; `toggleGloss` and the tap 5123-5155; the tick row 5163-5170; the look
  5196-5330; `glossCoverage` 5429-5463; `glossIssues` 5632-5681; the meter 5689-5750. Product sheet: swatches
  5923, options 5927-5935, pack chips 5943-5948. Price: `refreshPrice` 7314-7340, the price note 7391-7405,
  `unitPrice` and `optionsPrice` 7510-7529, `packCover` 7277-7291, `qtyLines` 7488, `copiesIn` 7560. Confirm
  dialog `POD.ask` 6465.
- `public/editor.html`: the notes 155-157, the meter 196-197, the paper reason 330, the pack chips 334, the price
  line 392-399, the preview's tabs 451-462, the tools 105-135.
- `public/js/gloss-draw.js` 1-28 (the look and the shine in one place); `public/js/gloss-proof.js` (three views,
  summary rows 85-95, second tick 97-110); `public/js/preview3d.js` 80-185 (the moving band), `buildPad` 300-311,
  `buildBlock` 353-410, `pv.*` words `public/js/i18n.js` 1190-1235.
- `public/js/i18n-gloss.js` (all 122 lines); `public/js/i18n.js` 211-273, 480-492, 884-892, 1020, 1099-1100,
  1144, 1176-1180, 1587, 2555-2556; `public/js/i18n-proof.js` 6-10, 57, 144, 157, 181.
- The item's line: `withOptions` `src/app.js` 4362-4366 (used at 2594, 2598, 3477, 5159, 6244); cart
  `public/cart.html` 507-520, 546-559, 711-726; order page `public/order.html` 255-281, 536-551; proof
  `public/js/proof-ui.js` 122-149; proof page `public/js/proof-page.js` 25-27, 75, 202-205; invoice
  `public/js/invoice.js` 80-120 (item row), 122-160 (sub-rows).
- For the corrections of 19:10: `POD.ask({ title, text, yes, no, danger })` `public/js/common.js` 712;
  `ask.yes` / `ask.no` `public/js/i18n.js` 985-986; `draft.fullLater` 940 (“Not now” / «مش دلوقتي»); the text
  styles `TEXT_FX` `public/js/editor.js` 3962 and their words `public/js/i18n.js` 883-893 (`fx.gold` 892, «ذهبي»;
  `fx.none` is «عادي», the same word as `finish.plain`); `public/js/i18n-gloss.js` 37-39 holds only
  `gloss.what.paper`, `.lam`, `.both`; «دهبي» 19 times in `src/products.js`, never in `public/js/i18n.js`.
- For section 15 (19:55): the editor's zoom `setZoom` `public/js/editor.js` 800-803 (50% to 800%); the + and −
  buttons zoom round the middle of the print area 887-888 (`centerOnPrint` 822-831); `zoomToPrint` 833-841; the
  lantern's close-up `syncPlaque` 851-864 with `st.closeUp`, called at 1736, 1740, 1744 and 3007, dropped when a
  sheet opens 3004; two-finger pinch 3035-3077; Ctrl + wheel 3079-3090; the corner picture `drawOverview` 916-921
  (96 px on a phone; not while a sheet is open) and `#overview` / `#overview-all` `public/editor.html` 189-191,
  `bar.wholeItem` `public/js/i18n.js` 565; the zoom buttons `.zoom-group` `public/editor.html` 159-164, hidden on a
  phone's design area `public/css/styles.css` 1795; the corner picture's place under the pill 2036 and its button
  at 11 px 1380; a double tap selects a word 2086; the preview's one-finger zoom `zoomable`
  `public/js/preview.js` 1191-1285, used by the Realistic and gloss tabs 1095-1112, words `pv.zoomTap`,
  `pv.zoomDesign` `public/js/i18n.js` 1223-1226; papers `src/products.js` 45, 55, 61 and 2316.

Not checked:

- **Library documentation:** Context7 could not be reached from here (the proxy answers 403), so nothing was
  checked against Fabric's or three.js's current documentation: whether the vendored three.js can draw a colour
  shift for holographic foil and a sparkle for glitter, and how a metal look is best drawn on the 2D canvas, are
  for the «editor» chat to confirm before it builds.
- How a revise or a team edit treats options today (whether a paid item's options are locked in the editor or only
  refused by the server).
- Whether the folder's pocket flap is inside the designed area (section 7).
- Which library art and stickers turn into a readable one-colour shape on the black card.
- How the cart handles an item whose price changed after it was added.
- No screen was opened in a browser: the spec is from the code and the approved #306 pictures.
- The sizes this file now repeats (109 × 56 px cards, the 28 px disc, 158 px strip, 77 px beside the mark, the
  12 and 28 px floors) are the design-system check's measurements, not mine.

### Today's code against the plan (for the build files, nothing to fix here)

1. Business cards still carry raised gloss, the team fee and «أسود مطفي» (`src/products.js` 1073-1076, 1084,
   1097-1100, 1115-1118), and folded cards still carry raised gloss (1101-1103, 2176-2177). The plan removes all of
   it.
2. `public/js/gloss-rules.js` 65-88 knows only business cards and folded cards; the letterhead and the folder have
   no entry, so today no finish can be placed on either.
3. "Let our team place it" is still in the cart (`public/cart.html` 546-559, 789-790), the order page
   (`public/order.html` 255-281, 543), the proof page (`public/js/proof-page.js` 25-27, 110, 126, 203), the words
   (`public/js/i18n.js` 1321) and the server (`src/gloss.js` 38-44).
4. The letterhead stops at 500 sheets (`src/products.js` 1157) and the folder at 250 (2321): no pack reaches the
   1,000 the finishes need. The folder has no black paper (2316).
5. One finish only: one `gloss: true` flag per part (`public/js/editor.js` 5123-5134), one mask per side with
   process `spot-uv` (`src/gloss.js` 100-113), one option priced by the sides it covers (`src/products.js`
   1090-1103). The plan needs a finish and a colour per part, one mask per finish and per foil colour, a price per
   finish used.
6. One set of numbers for everything (`gloss-rules.js` 38-56); the plan's four finishes each need their own.
7. The server refuses gloss unless the paper is matte and the lamination matte (`src/gloss.js` 57-70). The
   letterhead has no lamination and no "matte" paper; hot foil is decided for every paper.
8. `withOptions` (`src/app.js` 4362-4366) puts every option's name into the size label, joined with « · »: with
   five finishes the cart, proof, order page, invoice and emails would show one very long line, and a gloss
   choice's name is only its side («الأمام»).
9. The letterhead's 3D model is `pad` (`src/products.js` 3652) and `buildPad` (`public/js/preview3d.js` 300-311)
   draws no shine at all; only `buildBlock` and the folded card do. A letterhead's finishes would not show in 3D.
10. The meter's warning says «الكروت ممكن تلزق في بعض» / "the cards" (`public/js/i18n-gloss.js` 72); these are
    sheets and folders.
11. The order page and the invoice add the printed-sides text to every item (`public/order.html` 549,
    `public/js/invoice.js` 86): a black folder has no print.
12. The switch is still named `RAISED_GLOSS` (`src/gloss.js` 28-30); the plan renames it for all finishes.
13. `check.ok` and `proof.st.pass` say «جاهز للطباعة» for every item; a black folder is not printed.

---

## 14. Changes after the design-system check

5 Dec 2026, 19:10 Cairo. From `ds-check-customer.md` section 5 (fixes 1 to 17) and `rulings.md`. All 17 applied.

| Fix | What changed | Where |
|---|---|---|
| 1 | Phone finish row: five finish cards, **three columns by two rows** in `#el-strip` (was two by three). A foil's colours **take the cards' place** at the same height, with the back link `finish.back` and the title `foil.title`. The meter leaves the design area while the strip is open | 4.3, Journey A 5 to 6, 6.1, f04, f05 |
| 2 | "Nothing scrolls sideways" is for the finish row and the preview's chips only; the editor's other strips scroll sideways today and stay | 4.3, 4.5 |
| 3 | Product sheet: the four finishes are **information rows**, not chips, not tappable, the same in both states; under 1,000 the tag «من ١٬٠٠٠» stands where the price was. "Tapping a greyed row shows the reason" is gone | 4.1, Journey A 3, B 1, f01, f22 |
| 4 | The offer to go to 1,000 from the pill's greyed half and from the greyed black swatch is a **`POD.ask` dialog**: title `finish.minAsk.title.*`, the reason, `finish.minGo.*`, and «مش دلوقتي» (`finish.minAsk.no`). The button in the product sheet still acts at once | 4.1, 4.2, 4.6, Journeys B and C, 8.2, f23, f31 |
| 5 | The list's "row menu" is **one 44 px icon button** named `finish.removeAll` + the finish | 4.4, f08 |
| 6 | Desk meter: the **worst row only**, sticky at the top of the panel; all rows in the check section. Folder: one row per finish **naming the worse panel**, not two rows per finish | 6.1, Journey E 7, f11, f38 |
| 7 | «التشطيبات» tab of the preview: no legend; the filter chips (mark + name) are the legend | 4.5, section 5, f20 |
| 8 | A part waiting for its finish shows **the stop outline, as any problem part** (no dashed outline) | 4.2, 4.6, f29 |
| 9 | New keys: `finish.inUse.short`, `foil.tickNote`, `finish.only.short`, `finish.back`, `finish.back.aria`, `foil.title`, `foil.title.one`, `finish.minAsk.title.sheets`, `finish.minAsk.title.folders`, `finish.minAsk.no`, `finish.fxOff`, `fx.gold.print`. `gloss.what.gradient` / `.shadow` / `.clear` were not in the code: now the new keys `finish.what.gradient` / `.shadow` / `.clear` | 8.2, 8.4, 8.6, 8.10 |
| 10 | **The size floor**: 28 px and more, look and mark; 12 to 27 px, look, no mark; under 12 px, outline and flat fill. Flat against raised is then told by the row, the list and zooming. The **layers list** is the 44 px way to pick a small part. "The foil's mark is the dot." Raised gloss is told by **a lift edge**, not a different hatch | 5, 4.2, f07, f13, f14, f15 |
| 11 | New section on text styles: a foil switches the part's text style off while it has the foil (it comes back), with `finish.fxOff`; a clear gloss on a gradient or shadow style is the existing stop. One spelling, «ذهبي»; the products' «دهبي» noted for the main chat | 6.4, 4.3, note 7 |
| 12 | **The fold exists in the cart and the order page only.** The proof and the invoice list every finish | 4.7, Journey F, 8.8, question 10, f44, f47, f50, f52, f53 |
| 13 | f14 shows all four papers (white, cream, kraft, black card), the three sizes, and the legend's no-finish band on cream and kraft | 10 |
| 14 | AI picture tool on black: phone, its row in the "more" list greyed with the tag; desk, the tool's button greyed with the word in its tooltip and name | 4.6, f37, f38 |
| 15 | A foil colour is a **28 px disc in a named card** the size of a finish card, three by two; the price is said once, in the title; "in use" is a tick on the disc, the full sentence its accessible name | 4.3, Journey A 6 and 11, f05, f10 |
| 16 | The chip `finish.chip` sits in the pill's row at its far end, not beside the meter | 4.2, Journey A 7, f06 |
| 17 | The finish card shows **the price alone** in both languages; `finish.perColour` stays in the product sheet's rows, the colours' title and the accessible name. A five-figure price is tested by Lot A | 4.3, 8.2, 9.3, note 9 |

Also from the check (not numbered there): greyed cards and the photo's grid use the dashed look, never half
strength; the move to black is `dialog.move-ask`; every page shows the one finish mark (the cart's `.qty-dot` is not
used); `black.noInk` sits at the top of the properties; the desk's finish cards are in two columns.

From the rulings:

- Class prefix `finish-` (and `foil-`), never `fin-` (ruling 2). One finish mark everywhere (ruling 3).
- `black.help` is withdrawn: out of 4.6, the wording and the frames; **question 8 is marked withdrawn**, numbers
  unchanged (ruling 6).
- **Question 12 is new** (the text style «ذهبي» renamed «تدرّج ذهبي (طباعة)» / “Gold gradient (print)” on these two
  products), drawn as recommended on f16's crop (ruling 11).
- Order #1042 stays as it is; the dashboard's biggest case is a second order with its own number in the same
  shared file (ruling 4).
- **Questions 2, 3, 6 and 7 are decided by Management** (5 Dec 2026, 19:02 Cairo, rulings 13 to 16): marked in
  section 11, said at the top, and section 7 is now the rule.
- The frames list carries each frame's lot (`fa-`, `fb-`, `fc-`, `fd-`) and kind (hand-drawn, strip, crop, twin by
  script). The ids and the count (54) did not change.

---

## 15. After the first pictures

5 Dec 2026, 19:55 Cairo. From the design-system review of the shared look (`ds-check-customer.md` 7.2 A4 and A10,
7.6), the designer's notes (`notes-fa.md`, "Where I differ", points 5, 6 and 16), rulings 17 to 21, and the pictures
`img/f14-ar-360-1-four.png`, `img/f15-ar-360.png`, `img/fa-00-parts-ar-360.png`. The tables of section 8 carry the
new words; `finish-words.js` is made again from them.

**Measured** (mine): Chromium through Playwright, a local page, no server; the site's font (Cairo) at 12 px,
weight 400, as the tag is drawn. The slot on a finish card is 85 px of text (97 px inside the card, less the tag's
6 px each side). English is drawn in the phone's own font on the site, so each English width is given as the
widest of three fonts tried here; a phone may differ by a few pixels.

### 15.1 The tag of a card greyed on the black folder: one line

`black.tag` changes, everywhere it is used (the «عادي» card, a finish card the black card does not take, the AI
picture row in the "more" list, the tool button's tooltip): one key, one wording.

| Key | English | Arabic | Width at 12 px |
|---|---|---|---|
| `black.tag` (was “Not on the black card” / «مش على الكارت الأسود»: 115 px in Arabic, two lines) | Not on black | مش على الأسود | 81 px Arabic, 72 px English |

The row of cards stays 56 px high on a black folder, where «عادي» is greyed every time the row opens. The card's
accessible name is the card's name and the tag («عادي، مش على الأسود»). The rule "a card may grow, never clip"
(the check's 7.4) stays as the fallback for a translation that runs long.

### 15.2 The tag of a card greyed by the paper: its own keys

`finish.tag.not` keeps its one meaning: a lamination or paper choice greyed **by a finish** («مش مع لمعة بارزة
3D»); its slot is a finish's name. A finish card greyed **by the paper** takes the paper's own short word. One
key per paper, not one key with a slot, because the folders' paper names are too long for the card («مش مع أبيض
لامع» is 94 px, “Not on Glossy white” 114 px).

| Key | Paper (product) | English | Arabic | Width at 12 px, Arabic / English |
|---|---|---|---|---|
| `finish.tag.paper.white` | «أبيض» / White (letterhead) | Not on white | مش على أبيض | 72 / 72 |
| `finish.tag.paper.cream` | «كريمي» / Cream (letterhead) | Not on cream | مش على كريمي | 82 / 77 |
| `finish.tag.paper.matte` | «أبيض مطفي» / Matte white (folder) | Not on matte | مش على مطفي | 83 / 73 |
| `finish.tag.paper.gloss` | «أبيض لامع» / Glossy white (folder) | Not on glossy | مش على لامع | 71 / 78 |
| `finish.tag.paper.kraft` | «كرافت» / Kraft (folder) | Not on kraft | مش على كرافت | 79 / 67 |
| `black.tag` | «كارت أسود» / Black card (folder) | Not on black | مش على الأسود | 81 / 72 |

- All fit one line. The papers are named as on their swatches, without «الـ» (with it, kraft, cream and matte
  pass 85 px: 86, 89 and 90).
- «على» ("on"), as in `black.tag`: a finish goes on a paper. The designer's «مش مع كرافت» becomes «مش على كرافت».
- The key's last part is the paper's id in the product (`white`, `cream`, `matte`, `gloss`, `kraft`:
  `src/products.js` 45, 55, 61, 2316). A paper added later gets its own key; until it has one the card shows
  `finish.notWith` under the cards and no tag.
- The full sentence stays `finish.notWith` under the cards («فويل بارز مش مع كرافت.») with «غيّر الورق», and the
  card's accessible name is its name and the tag.

### 15.3 A finish already in use, in the product sheet's row

The fault: «مستخدم، من غير زيادة» beside «+٩٠٠ ج.م.» says "no extra cost" and a cost on one line. "No extra cost"
is true of **using it again on another part**, which is what a finish card and a foil colour offer; it is not true
of the row, which says what the finish costs her.

The row of a finish in use reads as its row in the list «التشطيبات في تصميمك» reads, so the same finish is never
said two ways:

| Part of the row | Not used yet | In use |
|---|---|---|
| Name | «لمعة بارزة 3D» | the same |
| Under the name | the trade name («سبوت يو في بارز») | `finish.inDesign`: «في تصميمك: جزئين» / “In your design: 2 parts”. A foil names its colours: «في تصميمك: ذهبي، فضي» / “In your design: gold, silver” |
| At the line's end | what it would add: «+٩٠٠ ج.م.» (a foil: «+١٬١٠٠ ج.م. للّون») | what it adds now: «+٩٠٠ ج.م.» (a foil: the sum of its colours, «+٢٬٢٠٠ ج.م.») |

- The plus sign stays: it is the amount on top of the pack, as in the list, the chip and the total line. The rows
  in use add up to `finish.sum` under them («التشطيبات (٤): +٣٬٤٠٠ ج.م.»), so the words and the numbers agree.
- A row in use carries no tag: the line under the name says it.
- `finish.inUse` («مستخدم، من غير زيادة») is now only the accessible name of a finish card or a foil colour
  already in the design; the card shows `finish.inUse.short` («مستخدم») and the colour a tick, as before.
- What one more foil colour costs is said where she adds one: the colours' title in the finish row
  (`foil.title`).

### 15.4 Seeing a finish well on a phone (question 13)

Management's words: "Spot uv, raised gloss spot uv, raised foil must show well in editor and in preview." At a
phone's fit size the letterhead is about 235 × 332 px: the logo 26.5 px, the company name 10 px, the band 13.5 px,
the line 1.5 px (the designer's measures). Under 12 px a part can carry its outline and a flat fill only, so the
name's raised gloss and a flat gloss differ by a 1 px lift. The size floor is honest and stays; the question is how
she gets past it.

**What the editor has today** (read in the code, nothing run):

| Today | Where | For this |
|---|---|---|
| Two-finger pinch, 50% to 800%, keeping the spot under the fingers | `public/js/editor.js` 3035-3077, `setZoom` 800-803 | Works: at 280% the name is 28 px and has its full look and mark. But it needs two fingers, and nothing on the screen says it exists |
| Zoom buttons − % + and "fit" | `public/editor.html` 159-164 | Hidden on a phone's design area (`public/css/styles.css` 1795). And + and − zoom round the middle of the print area (`editor.js` 887-888), which on a letterhead is the empty middle of the sheet |
| "Zoom to the print area" in the ⋯ menu | `editor.html` 94, `zoomToPrint` `editor.js` 833-841 | No use here: the print area is the whole sheet |
| A close-up by itself while a part is chosen | The lantern only: `syncPlaque`, `editor.js` 851-864, made because the name on the plaque "was about 12 px tall". Chosen: the view goes close; nothing chosen: back to the whole piece; her own zoom is left alone | The same problem, solved once, and approved |
| The whole piece in the corner while zoomed in, with «شوف القطعة كلها» | `drawOverview` `editor.js` 916-921 (96 px on a phone), `editor.html` 189-191; already placed under the pill (`styles.css` 2036) | The way back from any close-up, one finger |
| Double tap | Selects a word for typing (`editor.js` 2086) | Taken: cannot mean "zoom" |
| The preview: tap the picture to zoom, drag to move, tap again; the button «كبّر على التصميم» | `zoomable`, `public/js/preview.js` 1191-1285; on the Realistic tab and on today's gloss tab (1095-1112) | A one-finger close-up exists in the preview. 3D zooms by pinch only (`pv.drag`) |

So the **preview** needs nothing new: the Realistic tab and the «التشطيبات» tab keep today's tap-to-zoom and its
button. One build note: that zoom stretches the picture it has (2 to 5 times), so the picture must be drawn with
enough pixels for each finish to keep its full look when stretched. The **editor** is where a phone falls short:
its only zoom needs two fingers and is not announced. A two-finger gesture with no one-finger way to the same
result also fails WCAG 2.2, 2.5.1 (pointer gestures), which `standards.md` holds us to.

**The ways considered:**

| Way | What it is | For | Against |
|---|---|---|---|
| (a) Nothing new, one line | The design stays at fit size. When the chosen part is under 28 px, the one line under the cards says `finish.zoomHint` («…كبّر بالإصبعين عشان تشوف التشطيب.») | No new behaviour | Still two fingers only; she must zoom, find the part and zoom back for every part; many will never do it, and then the finish she pays for is a 10 px smudge while she chooses it |
| **(b) The design comes close on the chosen part** | The lantern's rule, on the Finishes layer of these two products | One finger, nothing to learn, no new control and no new words; the part changes its look in front of her, at full size, the moment she taps a finish. Uses what is built: `setZoom`, `st.closeUp`, the corner picture and its button | The other parts leave the screen while one is close: one more tap (the empty paper, or «شوف القطعة كلها») to pick a part that is out of view |
| (c) Zoom buttons on the phone's Finishes layer | Today's − % + "fit", shown on a phone | One finger, general | Four more 44 px buttons on a design area that already holds the pill, the chip, the check chip, the meter, undo and the preview button; + zooms into the empty middle of the sheet, so she still has to drag to the part; manual for every part |
| A small close-up picture inside the finish row | A second, magnified picture of the part in the strip | Nothing moves | A new part in a strip that is already full (158 px); two pictures of one thing; the canvas itself still does not "show well" |
| A "zoom to this part" button in the row | (b) on demand | No surprise | One more control in the full strip; she has to know to press it |

**Recommended: (b).** It is the smallest change that makes the finish show well without asking her to do
anything, and it is a rule the editor already follows for one product. It is a change to how the editor behaves,
so it is question 13 for Management, with a picture.

**States of (b)** (phone only, 820 px and under; the numbers are settings the «editor» chat may tune):

| State | What happens |
|---|---|
| When | On the Finishes layer (or on the black card, where everything is a finish), a part is chosen and the finish row is open, and the design is at its fit size (she has not zoomed herself) |
| How close | Given as a size, not a percent (corrected in 16.1): the view comes close until the part's shorter side is 28 px on the screen (its full look and its mark); never so close that the part's longer side passes the screen's width less 48 px; never past the editor's own ceiling (800% today). The part sits in the middle of the room above the row |
| Only when it helps | The view moves only if the zoom takes the part over a floor it is under (12 px: its full look; 28 px: its mark), and never when the part would grow by less than a quarter. On the sample letterhead (sizes at the fit without the row; with the row open they are smaller and the rule is the same): the company name comes to 28 px; the logo stays (26.5 px: 106% would be a jump for nothing); the band stays (13.5 px, already in its full look; its width allows 149% at most, which is 20 px and no mark); the 1 mm line stays (2 px even at 149%: a hairline shows no height on any screen; the row and the list name its finish) |
| A finish or a colour tapped | The part takes its look in place, at this size |
| Another part in view tapped | It is chosen; the view moves to it by the same rule |
| The way back | Nothing chosen (a tap on the empty paper, the row closed, the phone's Back): the whole sheet again, if the zoom is still the one the editor set. The corner picture shows the whole sheet with a frame round what is on screen, and its button «شوف القطعة كلها» (`bar.wholeItem`, existing) brings the whole sheet back with the part still chosen |
| She pinches while close | The zoom is hers from then on: the editor does not change it again until she is back at the whole sheet (the lantern's rule) |
| She had zoomed before choosing | Nothing moves |
| A finger is down, a finish-only shape is being dragged | Nothing moves until the finger lifts |
| A sheet opens (the product sheet, the list, the checks), the preview, add to cart | The close-up is dropped and the whole sheet shows behind, as today for the lantern (`editor.js` 3004) |
| A part picked from the layers list | The same: it is chosen, the row opens, the view goes to it. This is how a part too small to tap is reached and then seen |
| The Print layer | Unchanged from today: no close-up |
| Under 1,000, view-only link | No Finishes layer, so none |
| Paid order (revise, the team's edit) | The same close-up; it changes nothing in the order |
| Computer | Nothing: the zoom buttons and Ctrl + wheel are there |
| Reduce motion | The zoom changes at once today (no animation), and stays so |
| Loading | Not until the design is drawn |
| Screen reader, keyboard | Nothing to operate and nothing announced: the view moves, the selection does not. The corner picture's button keeps its name |
| Biggest case | A long Arabic company name across the sheet: the width cap keeps all of it on screen at a lower zoom, in its full look if it reaches 12 px |

**Words.** (b) needs no new words: `bar.wholeItem` is there. (a) needs one line, `finish.zoomHint` (8.4), shown as
the last choice of "the one line under the cards" (4.3) when the chosen part is under 28 px on the screen. With
(b), the hint is not shown.

**Build notes for the «editor» chat** (not design questions): the finish row is the element strip, not a sheet,
so the lantern rule's "not while a sheet is open" must not stop it; the corner picture's button is 11 px and under
44 px high on a phone today (`styles.css` 1380): as the way back from a close-up it needs 12 px and a 44 px
target, the design-system specialist's to size.

**The question for Management (13)**, as in section 11: on a phone, when she picks a small part to give it a
finish, does the design come close on that part by itself (up to 300%), and go back when she lets go? Recommended:
yes.

**The picture.** Frame **f07** (Lot A, hand-drawn, on Management's sheet) gains one pair, two phones side by side,
Arabic, 360, at the same moment (Journey A step 8: the company name chosen, the finish row open, «لمعة بارزة 3D»
just tapped):

- **(a)** the design at fit size, the name 10 px high in its outline and flat fill, the line `finish.zoomHint`
  under the cards;
- **(b)** the design close on the name at 280%, the name in its full look with its mark, the corner picture of
  the whole sheet with «شوف القطعة كلها».

Until he answers, the other frames stay as they are (parts chosen at fit size); only this pair shows (b). If he
says yes, f35 and f40 (the tagline chosen on the black folder) and f13 (a small part picked from the layers list)
are shot again close up.

### 15.5 Frames whose content changes

| Frame | What changes | From |
|---|---|---|
| f07 (A) | Gains the (a) / (b) pair for question 13; the 300% picture beside it is ruling 19's | 15.4 |
| f30 (B) | The greyed card's tag reads «مش على كرافت» (`finish.tag.paper.kraft`), not «مش مع كرافت» | 15.2 |
| f35 (C), f40 (C, its twin) | «عادي» reads «مش على الأسود» / “Not on black” on one line; the row of cards is 56 px, not 65 | 15.1 |
| f37 (C) | The AI picture row's tag reads «مش على الأسود» | 15.1 |
| f38, f39 (C) | The AI tool button's tooltip and name take the new `black.tag` (not seen in a still) | 15.1 |
| f11, f12 (A), and f38, f39 where the panel shows the sheet's rows | A finish in use reads «في تصميمك: …» under its name, with its price; no «مستخدم، من غير زيادة» in a row | 15.3 |
| The parts sheet `fa-00-parts` (A) | The greyed «عادي» card, the card greyed by the paper, the used row | 15.1 to 15.3 |

No id changes; 54 frames. Questions still to ask: 1, 4, 5, 9, 10, 11, 12, 13.

---

## 16. After the lots' pictures

6 Dec 2026, 00:45 Cairo. Settles what the four lots asked (`notes-fa.md`, `notes-fb.md`, `notes-fc.md`,
`notes-fd.md`) and ruling 25 d. Checked against `CLAUDE.md` ("Finishes on paper"), `rulings.md` 1 to 25 and
`brief.md`. The words that change are already in the tables of section 8; Lot A makes `finish-words.js` again.
Looked at: `img/f07-ar-360-pair.png`, `img/f18-ar-360.png`, `img/f29-ar-360.png`. Measured (mine, Chromium, the
site's font, a local page, no server) where a width is given. **No new question for Management.**

### 16.1 Lot A

| Point | Decision |
|---|---|
| Question 13's numbers | The rule is a size, not a percent: **the view comes close until the chosen part's shorter side is 28 px on the screen**; never so close that its longer side passes the screen's width less 48 px; never past the editor's own ceiling (800% today). "300%" and "280%" are withdrawn (they were counted from the fit without the row; with the row open the same size is about 600%). It moves only if the part crosses a floor it is under (12 or 28 px) and grows by a quarter or more. 15.4 and question 13's sentence are corrected. The pair on f07 stands as drawn |
| (b) in English stops at 20.5 px | Accepted. Keeping the whole chosen part in view wins over reaching 28 px: at 20.5 px the name has its full look; its mark is on the chosen card and in the list. No change to the rule |
| The strip's height between f04 (cards, 171 px) and f05 (colours and one line, 197 px) | **The step stands.** Each state keeps the sheet as big as it can, as every strip of today's editor does; holding the strip at 197 px would make the sheet smaller in the state where she looks at it most. What must not happen is a second line: every sentence that can sit under the cards or the colours fits one line at 360 in both languages. `foil.tickNote` was the one that did not: shortened (270 px Arabic, 287 px English at the line's 13 px, in about 328) |
| 360 × 640 | A build note for the «editor» chat, not a design question: on a screen that short, while the finish row is open the undo, more-products and preview buttons step aside with the meter and come back when the row closes; the toast's «تراجع» and the «عادي» card are the ways back meanwhile. The crop on f04 says so in its caption. Question 13's close-up is what makes the part readable there |
| `finish.empty` on three lines | On a phone the note shows `finish.empty` alone (two lines at most). `finish.follows` is shown on a computer only, under the switch. Words unchanged |
| A finish under 1% | Confirmed as drawn: whole percents, and a finish in use never reads 0%; under 1% reads 1% (6.1) |
| The greyed text-style chip and the corner button's phone size (Lot A's point 12) | Looks: the design-system specialist's to pass. Nothing of mine changes |

### 16.2 Lot B

| Point | Decision |
|---|---|
| f29, the part waiting for its finish | **2b.** `finish.pickOne` is the one line under the cards, first in that line's order; the note slot is off the design area while the row is open. Same on a computer (under the cards). A waiting finish-only part shows the stop outline alone: no new look |
| f54, offline | `msg.network` when there is no connection; `msg.requestFailed` when the server fails with a status. Both shots stand. 4.1 is corrected |
| Where `finish.kept` goes | First in the row, above the four rows, as drawn (under 1,000 too) |
| `finish.paperAsk.body` with one finish | Two forms: `finish.paperAsk.body.one` (“{finish} doesn't work with {paper}. It leaves your design if you change.” / «{finish} مش مع {paper}. هيتشال من تصميمك لو غيّرت.») and `.many` (the old sentence). The old key is gone |
| `finish.less.body.*` saying «نسخة» | `{have}` is the count in the product's own unit, as its pack chip reads («بـ ٥٠٠ ورقة»). The sentence is unchanged |
| The row longer than one view of the product sheet; `finish.go` below the fold | **What she can do comes first:** label; `finish.kept` if any; the button (`finish.go`, or under 1,000 the reason and `finish.minGo.*`); then the four rows; `finish.sum`; `finish.rowHelp`; `gloss.days`. Same order on a computer. With the label at the top of the view the button and the first rows are in sight |
| The toast after going to 1,000 covering the new total | A toast that says or changes a price sits above the buy bar, never on it (4.1): the total is what the toast is about. The same for `finish.added`, `finish.gone`, `finish.removedAll` and the kept finishes' toasts. A red refusal keeps today's place |
| No tag word for a card greyed by the limit | `finish.tag.max`: “Limit reached” / «وصلت للحد» (53 px Arabic, 77 px English in the 85 px slot). A greyed colour has no tag; the reason is in its name and in `finish.max` under the colours. f30 needs no new shot (no card is greyed there) |
| `finish.layerName` “Outside finishes” | Stands |

### 16.3 Lot C

| Point | Decision |
|---|---|
| The check chip while the photo is hidden | Lot C is right: «١ للمراجعة» while the warning stands, «جاهز للتنفيذ» when nothing is left. Journey C step 8 is corrected |
| f41, white foil back on white | Right as drawn: the tagline keeps its white hot foil, `finish.check.white` warns, the chip reads «١ للمراجعة». The toast `black.off` does not repeat it |
| Greying the AI tool also removes slogans | Not meant. The tool stays live on black: a slogan is text and lands as any text added there (hot foil, the last colour used). Only its tab «لوجو من اسمك» is greyed and tagged `black.tag`, until the «editor» chat confirms those logos have a transparent background; then they are let in as any logo. The check's fix 14 (the greyed row and button) now applies to that tab, not to the tool |
| Which text tools stay on black | As drawn: font, size, format (bold, italic, alignment, spacing) and "more" stay; colour, text styles, gradient and opacity are not shown |
| `black.layerNote` on two lines | Shortened: “Black card: finishes only” / «كارت أسود: تشطيبات بس» (141 px Arabic at the note's 14 px: one line beside the chip; English may take two with a long chip). "No colour printing" is said by `black.on` and `black.noInk` |
| The greyed black swatch: «من ١٬٠٠٠» in the name line or in a tooltip | **In the name line** (4.6, Lot C's way): a phone has no tooltip, and she should see why before she taps. Lot B's swatch follows |
| The list on a computer: a row for the black card | Yes: a paper with its own price is a row right under the pack's row, before the finishes, so the rows add up (4.4). The lamination line is today's `gloss.included` |
| The move dialog's lines reading as one paragraph | A spacing matter between Lot C and Lot A; the words stand |

### 16.4 Lot D

| Point | Decision |
|---|---|
| The black folder still says "print" on the proof and the order page | A black folder is **made, not printed**, and the site already has the words: every sentence takes its `.make` twin, chosen as it is today for engraved and laser-cut pieces (`public/js/i18n-proof.js` 13-196, `public/js/i18n.js` 2521-2539, `i18n-aftercare.js` 28-35). So «طريقة التنفيذ», «اللي هيتنفذ», «ملف التنفيذ», the page's intro and approve button in their `.make` form, and on the order page `track.placed.hint.make` («…التنفيذ هيبدأ قريب»). No sentence is retyped. One new value: the method row reads `black.proof.method`, “Finishes on black card” / «تشطيبات على كارت أسود». A letterhead or a white folder with finishes is printed and keeps the print words |
| What «ملف الطباعة» shows on a black folder | It is «ملف التنفيذ» there, and shows the finishes alone on white, each in its legend look (what goes to the printer or workshop is one shape per finish; the three views under it show each alone) |
| The cart's proof line «جاهز للتنفيذ» and the grey "printing" line removed | **Confirmed**, and now in the spec (4.7): paper and pack only, no «الطباعة: …» line, no sides text, in the cart, the order page, the invoice and the emails |
| f53's made-up order 1051 | No third order. f53 is the invoice of the second sample order, **#1047** (the biggest letterhead, all five finishes), which the shared file already holds; f52 keeps #1042 with both items |
| The proof's captions (11.5 px) | Today's own part: the design-system specialist's to size. The three names stand |
| Chips with the short gloss names, legend with the full ones | Stands; with 16.5 the chips are the legend in every view, so the short names are what she reads there |

### 16.5 Seeing a finish in the preview (ruling 25 d)

**The 3D view opens on the whole piece, as today, and offers a close-up of each finish. It does not open nearer.**
Why not nearer: she first has to see that it is her sheet or folder; and on the sample letterhead the finishes are
at the head and at the foot, so "nearer the finished parts" is the whole sheet again. Why a close-up per finish:
one close-up cannot hold the head and the foot, and the thing she wants to judge is one finish at a time.

**The control is the chips she already has in the «التشطيبات» tab**, now under all three views: «الكل» and one chip
per finish in use (mark + name). They take the legend's place in Realistic and 3D, so nothing is added to the
foot. One meaning everywhere: **a finish's chip means "show me this finish"**.

| View | «الكل» | A finish's chip |
|---|---|---|
| Realistic | The whole piece | The picture comes close on that finish's parts (today's zoom of this picture, `zoomable`, jumping to those parts in place of the print area). Tap-to-zoom stays. Today's button «كبّر على التصميم» is not shown while the chips are: on a letterhead it jumps to the empty middle of the sheet |
| 3D | The whole piece, turning by itself | The view comes close on that finish's parts, the piece tilted toward the eye, and the full turn gives way to a slow rock from side to side, so the light crosses those parts again and again. Drag and pinch work as today; her own move stops the rock until she taps a chip |
| «التشطيبات» | All finishes, the whole piece | That finish alone in the two finish views (as specified), and the picture close on its parts |

States:

| State | What happens |
|---|---|
| How close | Until that finish's parts fill about two thirds of the view's width; never closer than the picture stays sharp. A finish whose parts are far apart (a foil on the logo and on a word at the foot) is shown as close as holds them all |
| One chip at a time | Toggle buttons (`aria-pressed`), in a group named `finish.words`; «الكل» chosen when the preview opens and on every change of tab |
| Many finishes | As in the tab: the chips wrap onto two lines at most at 360, then `finish.more.*` |
| Auto-rotate unticked, or "reduce motion" | No rock and no turn: the view comes close and stays still; the hint asks her to drag |
| 3D not supported | The chips work in Realistic; `finish.pv.no3d` as before |
| Loading | The chips are there (the foot does not jump) and act once the picture is drawn |
| Black folder | The same; `black.pv.note` stays |
| No finishes in the design | No chips, no change from today |
| Computer | The same chips; the picture is bigger, so the close-up matters less |

Words: one new line, `finish.pv.closer`, “Tap a finish to see it up close.” / «دوس على تشطيب عشان تشوفه عن قرب.»,
shown while «الكل» is chosen; while a finish is chosen the line is `finish.pv.turn.*` in 3D. Today's `pv.drag`
follows in 3D as now. «الكل» is `finish.view.all`.

Build notes (for the main chat and the «editor» chat, through the chief of staff): today's 3D camera cannot move
its target (`controls.enablePan = false`, `public/js/preview3d.js` 3077) and comes no nearer than 0.45 of the fit
(3087), so the close-up needs a target on the parts and a nearer limit; the Realistic picture is 1,000 px wide
today and the 3D picture of the design needs enough pixels to stay sharp close up; the letterhead's 3D model draws
no shine (section 13, point 9). The look of each finish in the stills is the design-system specialist's, as
ruling 25 c says.

### 16.6 Words that changed in this pass (all in section 8)

| Key | Was | Now (English / Arabic) |
|---|---|---|
| `foil.tickNote` | A tick on a colour means it is already in your design: no extra cost. | A ticked colour is already in use: no extra cost. / اللون اللي عليه صح مستخدم قبل كده: من غير زيادة. |
| `finish.paperAsk.body` | one sentence, plural | `.one`: {finish} doesn't work with {paper}. It leaves your design if you change. / {finish} مش مع {paper}. هيتشال من تصميمك لو غيّرت. `.many`: the old sentence |
| `finish.tag.max` | (new) | Limit reached / وصلت للحد |
| `black.layerNote` | Black card: everything here is a finish. There is no colour printing. | Black card: finishes only / كارت أسود: تشطيبات بس |
| `black.proof.method` | (new) | Finishes on black card / تشطيبات على كارت أسود |
| `finish.pv.closer` | (new) | Tap a finish to see it up close. / دوس على تشطيب عشان تشوفه عن قرب. |

Used differently, words unchanged: `finish.pickOne` (under the cards), `finish.empty` (alone on a phone),
`finish.follows` (computer only), `{have}` in `finish.less.body.*` (the product's unit), `msg.network` (offline),
the site's `.make` twins on a black folder.

### 16.7 What is shot again

| Lot | Frames | Why |
|---|---|---|
| A (`fa-`) | The words file and the parts sheet | The new words; a card greyed by the limit with its tag |
| A | f03 | `finish.empty` alone in the note |
| A | f10 | `foil.tickNote`'s new words |
| A | f04 (the 640 crop) and f07: captions only | The foot buttons step aside; the size rule in place of a percent. The pictures stand |
| A | f06, f11, f12: only if it applies | f06 if its toast sits on the buy bar; f11 and f12 if the top of the «التشطيبات» row is in view (the button comes first) |
| B (`fb-`) | f01, f22, f27, f24 (its rows shot) | The row's order: the button first |
| B | f24 | The toast above the buy bar |
| B | f25 | The greyed black swatch says «من ١٬٠٠٠» in its name line; the row's order |
| B | f26 | «بـ ٥٠٠ ورقة» in the dialog |
| B | f29 | 2b stays, 2a goes |
| B | f43 (shot 2) | `finish.paperAsk.body.one` |
| C (`fc-`) | f34, f35, f36, f37, f40 | `black.layerNote`'s new words |
| C | f37, f38, f39 | The AI tool live, its logo tab greyed and tagged; in f38 and f39 also the black card's row under the pack once the shared list has it |
| D (`fd-`) | f17, f18, f19, f20, f21, f42 | The chips under every view and the close-ups (after the design-system specialist's change to the look, ruling 25 c, so they are shot once) |
| D | f48 | The black folder's proof in the "made" words, the method row, «ملف التنفيذ» |
| D | f50, f51 | The black folder's line on the order page in the "made" words |
| D | f53 | Order #1047 |

Not shot again: f05, f13, f28, f30, f31, f32, f33, f41, f44 to f47, f49, f52, f54.

### 16.8 Questions for Management

None added. Still to ask: 1, 4, 5, 9, 10, 11, 12, 13. Question 13's sentence no longer names a percent.
