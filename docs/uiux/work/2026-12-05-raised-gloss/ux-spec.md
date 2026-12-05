# UX spec: 3D raised gloss in the design editor (#306)

Written by the UX designer, 5 Dec 2026. Branch `uiux/design-work`. Reading and writing only: no code, no server run, no live site.
Sources: the brief, issue #306, the Research chat's file (read only, not copied), and the editor as it is today.

Numbers in this file ({n}, {pt}, {mm}, {pct}, {days}, {price}) are placeholders. They are the strict end of printers' published rules and may change after the printer's test. No picture or text may be built around one number. Sample numbers for pictures are in Question 3.

---

## 1. What exists today (facts, so nothing new is invented where a pattern exists)

| # | Fact | Where |
|---|---|---|
| 1 | Embroidery is a layer of its own on the side it is stitched on: an extra side with id `emb`. The print is the front itself. Each shows under the other as a "ghost". | `public/js/editor.js:455-460`, `:486-495` |
| 2 | One embroidery layer per product. Layers are listed by `allSides()`; drafts keep every layer in `keptSides()`. | `editor.js:474-476` |
| 3 | The layer gets its name from its side: "Front embroidery" / «تطريز الأمام». Gloss can reuse this: "Front gloss" / «لمعة الأمام». | `editor.js:507` |
| 4 | The Print / Embroidery switch: on a computer as chips in the options panel (`#method-field`), on a phone as a pill on the design area (`#method-pill`, next to the check chip). The pill exists because embroidery went unseen when it was only in the product sheet (owner's go 26 Nov). | `editor.js:4751-4764`; `public/editor.html:154`, `:332` |
| 5 | Pressing a half of the switch moves nothing and deletes nothing: each layer keeps its own design and the other stays visible. History is re-seeded for the new layer, so Undo works per layer. | `editor.js:4787-4806` |
| 6 | The ghost: a bitmap of the other layer drawn under the artwork, both directions (print under embroidery and embroidery under print). Print and embroidery overlapping is an error. Gloss must overlap print on purpose, so this check is not reused. | `editor.js:661`, `:1598-1640`, `:5758-5772` |
| 7 | Product options are chip groups. Each choice shows its extra price ("+EGP 60"); a help line sits under the group. Prices can be per pack (`price: { 100: 60, 200: 100 … }`). | `editor.js:4731-4736`, `:6268-6275`; `src/products.js:1078-1087` |
| 8 | Business-card lamination today: none / matte / glossy. Paper colours (`PAPER_FINISH`): matte white, glossy white, kraft. | `src/products.js:1061-1065`, `:1078-1087` |
| 9 | Folded cards have no lamination option. Paper (`CARD_STOCK`): matte white, pearl shimmer, cream, kraft. | `src/products.js:2098-2102`, `:2134-2143` |
| 10 | There is no way for one choice to grey out another. The only greyed look is "sold out": dashed chip or struck-through swatch, a small grey tag, `aria-disabled`. Gloss needs the same look with its own tag and a reason line. | `editor.js:4727`, `:4746`; `public/css/styles.css:1521-1526` |
| 11 | `FOLD_OPTION` («بيتفتح» / "Opens": from the right or from the left) is on `greetingcard`, `foldedcards` and the brochures. It decides which edge of the cover is the fold. | `src/products.js:78-87`; `editor.js:1557-1561`, `:1905-1912` |
| 12 | The editor draws: bleed (blue, solid), safe line (green, dashed, always on printed paper) and print edge (grey, dashed). Elements with a problem get a red dashed outline. A legend explains the lines. | `editor.js:972-984`, `:1020-1061`, `:5866-5869` |
| 13 | `checkIssues()` returns `error` and `warn` items. The check chip says "{n} to check" (red if any error, amber if only warnings). The list shows ⛔ for error and ⚠ for warn; tapping an item selects its element. | `editor.js:5620-5816`, `:5843-5880`; `public/js/i18n.js:1101-1108` |
| 14 | What really stops "Add to cart" today is only: `stops` (too many letters, letters too small) shown as a red toast, and the print/embroidery overlap, which jumps to the side with the problem. Other `error` items (such as "outside the print area") only go to the "Please check before ordering" dialog, with «ارجع أصلّح» / «أضف للسلة برضه». So a gloss stop must be added to `stops` to block. | `editor.js:8248`, `:8302-8314`, `:8317-8322`, `:8032-8055`; `i18n.js:1176-1180` |
| 15 | Warnings are kept with the design (`clientChecks`) and shown on the proof. | `editor.js:5543-5581`, `:8239`, `:8262` |
| 16 | The editor's preview overlay ("Live preview") has tabs: Realistic, On a model, Flip pages, 3D, Print colours. | `public/editor.html:444-449`; `public/js/preview.js:968`, `:999`; `i18n.js:1190-1229` |
| 17 | Mock-up types (`model.type`): `bizcards` = `block`; `foldedcards` and `greetingcard` = `foldcard`; `bookmarks` = `bookmark`; `placecards` = `tent`. Paper material is matte (roughness .85). No clear-coat on paper today. | `src/products.js:3594`, `:3608`, `:3622`, `:3624`, `:3639`; `public/js/preview3d.js:15-19`, `:2926-2932` |
| 18 | The proof page the customer approves: one tick («راجعت البروفة دي: المنتج، المقاس…»), then «موافق، اطبعوه». Not ticked: «علّم على المربع…». Checkout asks for every item's proof to be approved. | `public/js/proof-page.js:56-76`, `:194-195`; `public/js/i18n-proof.js:114`, `:124-126`, `:144` |
| 19 | Ready designs open from `?library=…` or the Templates panel. Their pieces are marked `tplPiece`; a second design replaces the first with a toast and an "undo" action. | `editor.js:275`, `:2114-2205` |
| 20 | Phone ≤ 820 px (`MOBILE`); computer with docked panels ≥ 1200 px (`DESK`). 1366 px is a computer. | `editor.js:79`, `:84` |
| 21 | The server answers a wrong option with `badOption`: "That option isn't available for this product." | `src/i18n.js:294`; `src/app.js:2355`, `:3264`, `:3331` |
| 22 | `foldedcards` sides: Cover and Inside (two tabs). `greetingcard` has one side only, Cover (blank inside). `bizcards`: Front and Back. | `src/products.js:2144-2168`, `:884`, `:1090-1093` |
| 23 | Safe lines (inches): bizcards 0.12 (3.0 mm), greetingcard and foldedcards 0.15 (3.8 mm), bookmarks 0.12, placecards 0.1 (2.5 mm), certificates 0.3 (7.6 mm). | `src/products.js:3594`, `:3596`, `:3608`, `:3622`, `:3624`, `:3639` |
| 24 | On a folded cover the printed area is the cover only. The fold is the cover's left edge (opens from the left) or right edge (opens from the right). | `src/products.js:1891-1911` |

**Reused as it is:** option chips with "+price", the pill on the design area, the "layer keeps its own work" rule, the ghost, check chip and list, red outlines, `checkAsk` dialog, toast with undo, proof tick, `badOption`.
**New (cannot be avoided):** a "greyed because of another choice" chip with a reason; gloss twins linked to elements; gloss tint; coverage meter; no-gloss zones on the canvas; a "Gloss" tab with three views; the second proof tick; a new place in `stops`.

---

## 2. Users and goal

- Customers, mostly on phones (360 px), Arabic first. Many have never heard of spot UV. They know the finish as «لمعة» or «سبوت».
- Goal: make a name, logo or border shine and feel raised, see it before paying, and not be surprised by a refusal at the end.
- They already know: choosing paper and lamination, tapping elements, the Print / Embroidery pill, the check chip.
- Staff (Operations) will read the gloss on the job sheet and the proof. That is later and not part of this picture.
- Prepayment only; the price is shown up front. Nothing here says or implies cash on delivery. The gloss is made at a printer: customers read «بينتج مخصوص ليك».

---

## 3. The customer's journey (first picture)

### Why `foldedcards`, not `greetingcard`
`foldedcards` has two tabs, Cover and Inside. That shows, in one product, a side that can take gloss and a side that cannot, and a paper chip row with kraft and pearl shimmer to grey out. `greetingcard` has one side only and no inside page to show. Both have the «بيتفتح» choice, so the fold band moves with it in either product (`products.js:78-87`, `:873-885`, `:2134-2170`).

### Ways in (customer side)
Product page → editor; a ready design (`?library=`); a saved draft; "edit" from the cart; a revise link from the shop (`editor.js:275`, `:8350-8376`). Search and notifications do not reach the editor. «اليوم» is the staff dashboard: not applicable in this step.

### Journey A: business card, both sides, phone 360 px, Arabic
1. She opens the business cards. Front tab, Print layer. Nothing about gloss is on the canvas yet.
2. She opens the product sheet (colour, size, quantity, options). The option row «لمعة بارزة 3D» (with «سبوت يو في بارز» under it) sits with the other options. Chips: «من غير لمعة» (chosen), «الأمام +…», «الوجهين +…». The price shows on each chip.
3. She taps «الوجهين». At once: the days line; paper becomes matte; lamination becomes matte; kraft, glossy white, "no lamination" and glossy lamination turn grey with a tag; one line says why. A toast says what was changed, with «تراجع». The top bar price updates.
4. She closes the sheet. A pill «طباعة | لمعة» now sits on the design area, next to the check chip. A hint on the canvas: nothing shines yet.
5. She taps «لمعة». The print fades to a ghost. The no-gloss margin is drawn. The coverage meter reads 0%.
6. She taps her name: it gets the gloss tint. She taps the logo (transparent background): the whole solid shape gets the tint, and one line says so. She taps her photo: nothing happens, and a line says photos cannot shine.
7. She draws a gloss-only border with the Shapes tool. It is marked as gloss-only.
8. She taps the Back tab. It stays on the Gloss layer (the layer type is kept when the side changes) with its own tint and its own meter.
9. The chip says «2 للمراجعة». She taps the first item: the element is selected. She fixes it.
10. She taps Preview: sees the sheen on the card; opens the «لمعة» tab for the three views.
11. She taps «أضف للسلة». Warnings: the existing dialog, with «ارجع أصلّح» or «أضف للسلة برضه». A stop: no dialog; the editor jumps to the side with the problem and selects the first red element, with a red message.
12. In the cart the option and its price are on the line. At checkout she must approve the proof: three views per side and two ticks.

Way back at every step: phone Back and closing the sheet leave the design as it is (draft kept, `editor.js:476`). Undo and Redo cover gloss on / off (the same history as other changes, `:4798`). Turning the option off asks first when something is glossed (state 17).

### Journey B: folded card, computer 1366 px, English
1. He opens the folded cards. The options panel is docked on the side. Paper chips: Matte white, Pearl shimmer, Cream, Kraft. «Opens»: From the left (English) is chosen.
2. In the panel, a new row "3D raised gloss": No gloss (chosen) · Cover +price. (No "Both" here: the inside page cannot take gloss.)
3. He chooses Cover. Kraft and Pearl shimmer grey out with the tag. Matte white stays chosen. The days line appears. No lamination row exists on this product, so nothing else changes. One line: matte lamination is included in the price.
4. The Print | Gloss switch appears as chips in the panel (the embroidery model, `editor.js:4757`). He chooses Gloss on the Cover tab.
5. The canvas shows the Cover with the fold band drawn on its left edge and the 3 mm margin on the other three edges.
6. He taps the title: it shines. He drags the title into the fold band: it turns red and the list says why. He drags it out.
7. He changes «Opens» to "From the right": the band jumps to the right edge. A title already placed near that edge is now in the band and turns red. Nothing is moved for him.
8. He opens the Inside tab. No Gloss half in the switch; a one-line reason.
9. Preview, 3D: the folded card with sheen on the cover only. Add to cart.

---

## 4. Every state (screens × states)

Layers: **S1** product sheet / options panel · **S2** design area (canvas, pill, meter) · **S3** check chip and list · **S4** add to cart (dialog, toast, jump) · **S5** preview overlay · **S6** proof page · **S7** ready designs panel.
"Phone" means 360 px; "desk" means 1366 px.

### 4.1 The option and the choices

| State | Screen | What the customer sees | What she can do |
|---|---|---|---|
| Option off (default) | S1 | Row «لمعة بارزة 3D» / "3D raised gloss" with «سبوت يو في بارز» under it. "No gloss" is chosen. Other choices show "+price". Help line under the chips. No pill, no meter, no gloss on canvas. | Choose a side (or both). |
| Product cannot take gloss | S1 | The row is not shown (same as a product with no lamination option). | Nothing. |
| Turning on (nothing had to change) | S1, S2 | Chip chosen; price on the chip and in the top bar; the days line («بينتج مخصوص ليك…»); matte is already chosen, so only the grey tags appear on the blocked chips, and one "why" line. The pill appears on the design area. | Go on, or choose "No gloss". |
| Turning on (paper or lamination had to change) | S1 | As above, plus a toast: what was changed, with «تراجع». | Undo restores paper, lamination and the option together. |
| Greyed chips | S1 | Kraft, glossy white, pearl shimmer (see Q2), "no lamination", glossy lamination: dashed chip with the tag «مش مع اللمعة» / "Not with gloss". Not struck through (struck through means sold out). The "why" line is under the group. | Tapping a greyed chip shows the "why" line as a message and changes nothing. |
| Paper cannot take gloss (paper chosen first) | S1 | Same as above. Turning gloss on switches the paper to matte white; the toast says so. | Undo. |
| Page that cannot take gloss (foldedcards Inside; booklet inside pages) | S2 | No Gloss half in the switch on that tab. A one-line reason under the tabs. | Switch tab. |
| Option on, side choices | S1 | Only the sides the product allows (Front, Back, Both; Cover; both faces of a tent card). The price on "Both" is the total, not the second side alone. | Change the choice. Fewer sides: see 4.6. |
| Server refuses (option, paper or product) | S4 | Existing red toast `badOption` (and a new line for gloss on a bad paper). The editor stays as it is. | Pick matte, or turn gloss off. |

### 4.2 The Print | Gloss switch and the Gloss layer

| State | Screen | What the customer sees | What she can do |
|---|---|---|---|
| Print layer, gloss on, nothing glossed | S2 | Pill «طباعة | لمعة», «طباعة» chosen. Note under it: "Gloss is on for the {side}. Tap Gloss to choose what shines." No tint. | Tap «لمعة». |
| Print layer, some glossed | S2 | Glossed parts show a light tint and a small gloss mark, so she sees where the shine will be. | Edit as usual. Tint is not selectable. |
| Gloss on, sheet just closed (frame g02c, first half) | S2 | Pill «طباعة \| لمعة» appears; «طباعة» chosen; `gloss.printNote` under it; no tint; chip «Nothing to check yet». | Tap «لمعة». |
| Gloss layer, nothing glossed yet (frame g02c, second half) | S2, S3 | Print as a faint ghost. No-gloss zones drawn. Meter at 0%. Hint: "Nothing shines yet. Tap any word or logo." One line: the gloss follows a word if you change or move it. The check chip shows "Nothing to check yet". | Tap an element; or add a gloss-only shape. |
| Tap an element (text, shape, logo) | S2 | It gets the tint (hatching or see-through tint; UI designer decides). The meter updates at once. In the element's properties a switch «اللمعة على ده» shows on. | Tap again to turn off. |
| Un-gloss | S2 | The tint goes; the meter drops. | Undo / Redo. |
| Linked twin | S2 | Edit the text, move or resize the logo: the gloss follows. The layer list marks twins. | Edit freely. |
| Delete a printed element that has gloss | S2 | The element and its gloss go. Toast: "Its gloss was removed too." with «تراجع». | Undo. |
| Gloss-only shape | S2 | Added from the usual Shapes tool while on the Gloss layer. Tinted, no ink, listed as "Gloss-only shape". Hint when the tool opens: shapes added here shine only. | Move, resize, delete. |
| Gloss-only text | S2 | The Text tool on the Gloss layer adds text that shines with no ink. Same marking. | As text. |
| Photo | S2 | Tapping does nothing to the gloss. The switch «اللمعة على ده» is disabled; one line: "Photos can't take raised gloss…". | Choose another element. |
| Logo with transparent background | S2 | Can be glossed. One line: "This logo has a transparent background: its whole solid shape will shine." | Gloss it or not. |
| Picture with no transparent background | S2 | Counts as a photo. Line: "This picture has no transparent background, so it counts as a photo." | Use a logo with a transparent background. |
| Upload on the Gloss layer | S2 | Only logos with a transparent background. A photo is refused with the same photo line. | Cancel or pick another file. |
| Whole design is one uploaded picture | S2 | Nothing to tap. Line: "Your design is one picture, so its parts can't be tapped. Draw the shapes you want to shine." (With decision 3 = yes, adds: or let our team place it.) | Draw gloss-only shapes. |
| Change side tab | S2 | The layer type stays (Gloss stays Gloss). | Press «طباعة» to go back. |
| Loading (design or gloss layer still drawing) | S2 | Meter shows «—». Existing `ed.designLoading` if she presses "Add to cart" (`editor.js:8158-8165`). | Wait; the press is kept. |
| Offline | S4 | Nothing new is needed for editing. Saving shows the existing `msg.requestFailed`. | Retry. |
| Staff edit, view-only share link | S2, S6 | Staff edit works the same. A friend's view-only link must show the tint with no switch (new work for the view page; to confirm when building). | None on the link. |

### 4.3 Coverage meter and blocked areas

| State | Screen | What the customer sees | What she can do |
|---|---|---|---|
| Meter at 0% | S2 | Text and empty bar only. No tag at all (no «تمام» / "Good"). | Tap an element. |
| Meter fine (over 0%, up to {warnAt}%) | S2 | "Gloss covers {pct}% of the {side}" and the tag "Good". | Go on. |
| Meter warning (over {warnAt}%, up to {stopAt}%) | S2, S3 | Meter amber. Text: a lot of gloss, cards can stick together. One ⚠ item in the list. | Use less, or go on (existing dialog). |
| Meter stop (over {stopAt}%) | S2, S3, S4 | Meter red. ⛔ item. | Must use less before "Add to cart". |
| Meter on a folded cover | S2 | Counts the cover only ("of the Cover"). | As above. |
| Meter on folders | later | Stop at {folderAt}% of the front panel. Not in the first sheet. | |
| Blocked: edge margin | S2 | The {mm} mm inside the trim drawn as a no-gloss band. Nothing may be in the bleed. | Move gloss inside. |
| Blocked: fold band | S2 | A band {n} mm (6 in the pictures) from the fold edge on the cover, at the canvas's true scale, clearly different from the edge margin (look: design-system addendum), labelled "Fold" / «طيّة», label always on screen. It moves with «بيتفتح». | Move gloss out; or change «بيتفتح». |
| Blocked: holes, staples, spine, hinge, write-in space | S2 | Each zone drawn and labelled («خرم»، «مكان الكتابة بالإيد»…). Per product. | Move gloss out. |
| Legend | S2 | One more legend item: "No gloss here". | |
| Zone labels | S2 | Show when the Gloss layer opens, then fade; legend stays. | |

### 4.4 Checks (#306 point 6): each is a warn or a stop in the existing list

| Check | Level | Where it shows | Fix offered |
|---|---|---|---|
| Gloss text under {stopPt} pt | stop | list ⛔, red outline | Tap the item: element selected; make it bigger. |
| Gloss text {stopPt} to {goodPt} pt | warn | list ⚠ | Same. |
| Gloss line under {stopMm} mm | stop | list ⛔ | Thicker line. |
| Gloss line {stopMm} to {goodMm} mm | warn | list ⚠ | Same. |
| Gap between two gloss areas under {gapMm} mm | warn | list ⚠ (names both) | Move apart. |
| Gloss in a blocked zone (edge, fold, hole…) | stop | list ⛔, zone and element outlined | Move out. |
| Solid gloss area over {bigW} × {bigH} mm | warn | list ⚠ | Split or add a pattern. |
| Gloss on gradient, shadow or see-through | stop | list ⛔ | Make it one flat colour. |
| Gloss shape or text over a photo (added 5 Dec, QA finding 7; the photo itself can never be glossed) | stop | list ⛔, the gloss element outlined red | Move it off the photo. |
| Coverage over {warnAt}% / {stopAt}% | warn / stop | list, meter | Use less gloss. |
| Added by UX (not in #306): gloss is on but nothing shines | warn | list ⚠; also at "Add to cart" | Choose something, or turn gloss off. |
| Added by UX: paper or lamination no longer matte at "Add to cart" (old draft, edited link) | stop | list ⛔; toast | Pick matte, or turn gloss off. |
| More than three of the same kind | | One line + "and {n} more like this" | |
| Biggest case | | Long Arabic names glossed small on many pieces, 1000 cards, both sides: grouped items; price with thousands separator and Arabic digits; `clientChecks` is capped at 50 (`editor.js:8329`). | |

### 4.5 Add to cart, preview, proof

| State | Screen | What the customer sees | What she can do |
|---|---|---|---|
| Warnings only | S4 | Existing dialog "Please check before ordering" lists the gloss lines with the side name. | «ارجع أصلّح» / «أضف للسلة برضه». |
| A stop | S4 | No dialog. The editor jumps to the first side with a stop (as the overlap check does, `editor.js:8302-8307`), selects the first red element, shows a red toast: "{n} things about the gloss on the {side} must be fixed…". The chip shows red. | Fix, then press again. |
| Stop and the other side also has problems | S3 | Existing "This side is fine · check: {sides}" (`i18n.js:1105`). | Switch side. |
| Preview, option off | S5 | As today. | |
| Preview, gloss on, nothing glossed | S5 | As today, plus a note: "Nothing shines yet." | |
| Preview, glossed (Realistic, On a model, 3D) | S5 | A light sheen on the glossed parts only. In 3D the sheen moves with the turn. Hint: turn the card to see the shine. | Turn, zoom (existing). |
| Preview, new «لمعة» tab | S5 | Three views of the side: Artwork · Gloss only · Gloss over artwork. The line: the preview is a guide, not an exact replica. | Switch views and sides. |
| Preview on a computer that cannot draw 3D | S5 | Existing preview behaviour; the three views still work (flat). | |
| Proof page, gloss item | S6 | Three views per glossed side. The guide line. The existing tick, then a second tick «شفت التصميم واللمعة…». «موافق، اطبعوه» as today. | Tick both, approve; or ask for changes (existing). |
| Proof, one tick missing | S6 | Existing error `proofPage.needOk` for the first tick; a gloss line for the second. | Tick. |
| Checkout | | Existing rule: every item's proof must be approved first. | |
| Item with no gloss | S6 | Unchanged: one tick only. | |

### 4.6 Ready designs, turning it off, other products

| State | Screen | What the customer sees | What she can do |
|---|---|---|---|
| Ready design with gloss placed, option off | S7, S1 | The card in the Templates panel has a small tag «لمعة بارزة». After opening it: a banner "This design has raised gloss (+price, about {days}). Turn it on?" The gloss twins are in the design, hidden. | «شغّلها» (turns on as in 4.1, sets matte, shows price and days) or «لأ، من غير» (design opens as plain print; gloss kept hidden). Nothing is priced silently. |
| Ready design with gloss, option already on | S2 | Opens with the gloss tinted. Toast as today ("Tap any words to change them."). | Edit. |
| Ready design with gloss on a product that has no gloss | S7 | Not listed on that product. | |
| Ready design replaced by another | S7 | Existing toast with undo (`editor.js:2197`); its gloss goes with it. | Undo. |
| Ready design opened on kraft or glossy paper | S1 | If she says «شغّلها», paper changes to matte with the toast and «تراجع». | |
| Turn the option off, nothing glossed | S1 | Off at once. Greyed chips come back. Paper and lamination stay matte. | Undo. |
| Turn the option off, {n} things glossed | S1 | A confirm: "Turn gloss off? The gloss on {n} parts leaves your order but is kept…". Buttons «اقفل اللمعة» / «سيبها». After: toast "Gloss is off. We keep your choices if you turn it on again." with «تراجع». Gloss twins are hidden, never deleted. | Confirm, keep, or undo. |
| Turn it on again | S1 | Toast: "Your earlier gloss choices are back." | |
| Change from "Both" to "Front" after glossing the back | S1 | Same confirm as above, naming the Back. The Back gloss layer is kept hidden. | |
| Switch to a product with no gloss | S1 | The same confirm before the switch. | |
| Change «بيتفتح» after glossing | S2 | The band moves. Gloss now in the band turns red. Nothing is moved for her. | Move it. |
| Change size or quantity | S1 | Price and days update. Percent of cover does not change by quantity. | |
| Team places the gloss (only if decision 3 = yes) | S1, S2 | A second choice under the chips: "I'll place it myself" (default) / "Let our team place the gloss", with a note box. When chosen on a side: no tint, no meter, no Gloss half for that side; the note is required. | Write the note. Empty note at "Add to cart": a stop with a field message. |

### 4.7 Generic states

| State | Covered by |
|---|---|
| Empty | 4.2 "Gloss layer, nothing glossed" |
| Loading / partly loaded | 4.2 "Loading"; meter «—» until drawn |
| Error | 4.1 (server), 4.4 (checks), 4.5 (stop) |
| Success | Toasts in 4.1 and 4.6; the cart line shows the option and price |
| Nothing allowed | 4.1 (option hidden); 4.2 (photo, inside page); staff edit and view-only link in 4.2 |
| Offline | 4.2 |
| Biggest case | 4.4 last row |

---

## 5. Wording (key · Arabic · English)

Rules kept: Egyptian Arabic; «…» in Arabic, “…” in English; Arabic digits through `POD.num`; counted texts come in four Arabic forms; never «مورد» for a printer; nothing about cash on delivery; «بينتج مخصوص ليك». The first six rows reuse the owner's words from #306. A second option name (decision 5) changes only `gloss.name` and `gloss.nameSub`.

Sentence names for `{side}` (new): in a sentence use the words in `gloss.side.*`; keep «الأمام» / «الخلف» only on tabs and chips. English sentences use lowercase.

| Key | Arabic | English |
|---|---|---|
| `gloss.side.front` | الوش الأمامي | front |
| `gloss.side.back` | الوش الخلفي | back |
| `gloss.side.cover` | الغلاف | cover |
| `gloss.side.inside` | الوش اللي من جوه | inside |

Counted unit `{pt}` (new, four Arabic forms like the other counted keys):

| Key | Arabic | English |
|---|---|---|
| `gloss.pt.one` | نقطة واحدة | 1 pt |
| `gloss.pt.two` | نقطتين | {n} pt |
| `gloss.pt.few` (3 to 10) | {n} نقط | {n} pt |
| `gloss.pt.many` (11 and more) | {n} نقطة | {n} pt |

### 5.1 The option

| Key | Arabic | English |
|---|---|---|
| `gloss.name` | لمعة بارزة 3D | 3D raised gloss |
| `gloss.nameSub` | سبوت يو في بارز | Raised spot UV |
| `gloss.help` | لمعة شفافة بارزة بتحسّها بإيدك، على الأجزاء اللي تختارها بس: اسم أو لوجو أو إطار. | A clear raised shine you can feel, only on the parts you choose: a name, a logo or a border. |
| `gloss.choice.none` | من غير لمعة | No gloss |
| `gloss.choice.front` | الأمام | Front |
| `gloss.choice.back` | الخلف | Back |
| `gloss.choice.both` | الوجهين | Both sides |
| `gloss.choice.cover` | الغلاف | Cover |
| `gloss.choice.faces` | الوجهين الخارجيين | Both outer faces |
| `gloss.days` | بينتج مخصوص ليك، واللمعة البارزة بتزوّد حوالي {days}. | Produced for you. Raised gloss adds about {days}. |
| `gloss.daysShort.one` | يوم شغل | 1 working day |
| `gloss.daysShort.two` | يومين شغل | (English uses `.other`) |
| `gloss.daysShort.few` | {n} أيام شغل | |
| `gloss.daysShort.many` | {n} يوم شغل | {n} working days (`.other`) |
| `gloss.why` | اللمعة بتبان وبتلزق أحسن على السطح المط. | The shine shows best, and sticks best, on a matte surface. |
| `gloss.tag` | مش مع اللمعة | Not with gloss |
| `gloss.included` | السلوفان المط داخل في السعر. | Matte lamination is included in the price. |
| `gloss.changed` | خلّينا {what} عشان اللمعة. | We changed {what} for the gloss. |
| `gloss.what.paper` | الورق مط | the paper to matte |
| `gloss.what.lam` | السلوفان مط | the lamination to matte |
| `gloss.what.both` | الورق والسلوفان مط | the paper and the lamination to matte |
| `gloss.undo` | تراجع | Undo |
| `gloss.noSide` | الوش ده مش بياخد لمعة: {why}. | This side can't take gloss: {why}. |
| `gloss.sideWhy.inside` | الورق الداخلي رفيع | the inside paper is too thin |
| `gloss.sideWhy.fold` | ده الوش اللي من جوه | it is the inside page |
| `gloss.whyPaper` | {papers} مش مع اللمعة: اللمعة بتبان وبتلزق أحسن على السطح المط. ({papers} = the greyed papers, named exactly as the page shows them: bizcards «أبيض لامع وكرافت» / “Glossy white and kraft”; foldedcards «لؤلؤي لامع وكرافت» / “Pearl shimmer and kraft”) | {papers} don't work with gloss: the shine shows best, and sticks best, on a matte surface. |
| `gloss.badPaper` | اللمعة البارزة مش بتشتغل على الورق ده. اختار ورق مط أو شيل اللمعة. | Raised gloss doesn't work on this paper. Pick matte paper or turn the gloss off. |

### 5.2 The switch and the layer

| Key | Arabic | English |
|---|---|---|
| `emb.print` (existing) | طباعة | Print |
| `gloss.layer` | لمعة | Gloss |
| `gloss.layerName` | لمعة {side} | {side} gloss |
| `gloss.printNote` | اللمعة شغالة على {side}. دوس لمعة عشان تختار إيه اللي يلمع. (with {side} = «الوش الأمامي»; frame g02c, first half) | Gloss is on for the {side}. Tap Gloss to choose what shines. (with {side} = front) |
| `gloss.layerNote` | دوس على أي كلمة أو شكل أو لوجو عشان يلمع. الطباعة بتفضل ظاهرة تحتها. | Tap any word, shape or logo to make it shine. Your print stays visible underneath. |
| `gloss.meter.none` | اللمعة على ٠٪ من {side} (frame g02c, second half: the meter shows «—» or 0%) | Gloss covers 0% of the {side} |
| `gloss.empty` | لسه مفيش حاجة بتلمع. دوس على أي كلمة أو لوجو. | Nothing shines yet. Tap any word or logo. |
| `gloss.follows` | اللمعة بتمشي مع الكلمة لو غيّرتها أو حرّكتها. | The gloss follows a word if you change or move it. |
| `gloss.toggle` | اللمعة على ده | Gloss on this |
| `gloss.twinGone` | شيلنا اللمعة بتاعته كمان. | Its gloss was removed too. |
| `gloss.only` | شكل لمعة بس | Gloss-only shape |
| `gloss.onlyText` | كلام لمعة بس | Gloss-only text |
| `gloss.onlyHelp` | بيلمع من غير حبر تحته. | It shines with no ink under it. |
| `gloss.shapeHint` | الأشكال والكلام اللي بتضيفه هنا بيلمع بس، من غير طباعة. | Shapes and text you add here shine only, with no print. |
| `gloss.photo` | الصور مش بتاخد لمعة بارزة. استخدم لوجو بخلفية شفافة أو شكل. | Photos can't take raised gloss. Use a logo with a transparent background, or a shape. |
| `gloss.logo` | اللوجو ده بخلفية شفافة: الشكل كله هيلمع. | This logo has a transparent background: its whole solid shape will shine. |
| `gloss.notLogo` | الصورة دي من غير خلفية شفافة، فبتتحسب صورة. | This picture has no transparent background, so it counts as a photo. |
| `gloss.noUpload` | على اللمعة تقدر تضيف بس لوجو بخلفية شفافة أو أشكال. | On Gloss you can add only a logo with a transparent background, or shapes. |
| `gloss.onePicture` | تصميمك صورة واحدة، فمش هينفع تدوس على أجزائه. ارسم الأشكال اللي عايزها تلمع. | Your design is one picture, so its parts can't be tapped. Draw the shapes you want to shine. |

### 5.3 Meter and blocked areas

| Key | Arabic | English |
|---|---|---|
| `gloss.meter` | اللمعة على {pct}٪ من {side} | Gloss covers {pct}% of the {side} |
| `gloss.meter.ok` | تمام | Good |
| `gloss.meter.warn` | لمعة كتير: الكروت ممكن تلزق في بعض. قلّلها. | A lot of gloss: the cards can stick together. Use less. |
| `gloss.meter.stop` | لمعة كتير أوي. لازم تبقى أقل من {pct}٪ عشان تكمّل. | Too much gloss. It must be under {pct}% to go on. |
| `gloss.legend` | ممنوع اللمعة هنا | No gloss here |
| `gloss.zone.edge` | حافة | Edge |
| `gloss.zone.fold` | طيّة | Fold |
| `gloss.zone.hole` | خرم | Hole |
| `gloss.zone.write` | مكان الكتابة بالإيد | Space for writing |
| `gloss.zone.other` | دبوس أو كعب أو مفصلة | Staple, spine or hinge |

### 5.4 Checks ({pt} and {min} for text sizes use `gloss.pt.*`; name = the element's name; a stop reads «لازم», a warn reads «الأفضل»)

| Key | Level | Arabic | English |
|---|---|---|---|
| `gloss.check.textStop` | stop | {name} صغير أوي على اللمعة ({pt}). لازم يبقى {min} على الأقل عشان تكمّل. | {name} is too small for gloss ({pt}). It must be at least {min} to go on. |
| `gloss.check.textWarn` | warn | اللمعة على {name} ({pt}) ممكن تطلع مش واضحة. الأفضل {min} أو أكتر. | Gloss on {name} ({pt}) may look unclear. {min} or more is best. |
| `gloss.check.lineStop` | stop | خط {name} رفيع أوي على اللمعة ({mm} مم). لازم {min} مم على الأقل. | The line of {name} is too thin for gloss ({mm} mm). It must be at least {min} mm. |
| `gloss.check.lineWarn` | warn | خط {name} رفيع شوية ({mm} مم). الأفضل {min} مم أو أكتر. | The line of {name} is a little thin ({mm} mm). {min} mm or more is best. |
| `gloss.check.gap` | warn | الفاصل بين {a} و{b} صغير ({mm} مم). سيب {min} مم على الأقل عشان اللمعتين ما يلزقوش في بعض. | The gap between {a} and {b} is small ({mm} mm). Leave {min} mm so the two shines don't join. |
| `gloss.check.edge` | stop | {name} قريب من الحافة. اللمعة لازم تبعد {mm} مم عن الحافة. | {name} is too close to the edge. Gloss must stay {mm} mm from the edge. |
| `gloss.check.fold` | stop | {name} على الطيّة. سيب {mm} مم جنب الطيّة من غير لمعة. | {name} is on the fold. Keep {mm} mm next to the fold free of gloss. |
| `gloss.check.photo` | stop | {name} فوق صورة. الصور مش بتاخد لمعة. | {name} is over a photo. Photos can't take gloss. |
| `gloss.check.hole` | stop | {name} قريب من الخرم. ابعد {mm} مم. | {name} is too close to the hole. Keep {mm} mm away. |
| `gloss.check.zone` | stop | {name} على مكان ماينفعش فيه لمعة: {zone}. | {name} is on a place where gloss isn't allowed: {zone}. |
| `gloss.check.big` | warn | المطابع بتنصح تتجنّب مساحات اللمعة الكبيرة المصمتة ({w} × {h} مم). قسّمها أو اعمل فيها شكل. | Printers advise against big solid gloss areas ({w} × {h} mm). Split it up or add a pattern. |
| `gloss.check.soft` | stop | {name} فيه {what}. اللمعة دايمًا كاملة، فخلّيه لون واحد من غير {what}. | {name} has {what}. Gloss is always solid, so make it one flat colour with no {what}. |
| `gloss.what.gradient` | | تدرّج | a gradient |
| `gloss.what.shadow` | | ظل | a shadow |
| `gloss.what.clear` | | شفافية | see-through parts |
| `gloss.check.cover` | warn / stop | uses `gloss.meter.warn` / `gloss.meter.stop` | same |
| `gloss.check.nothing` | warn | اخترت اللمعة البارزة بس مفيش حاجة بتلمع. هتدفع {price} زيادة من غير ما تشوف أثر. | Raised gloss is on, but nothing shines. You would pay {price} extra for no effect. |
| `gloss.check.more` | | و{n} حاجة تانية زي دي. | and {n} more like this. |
| `gloss.stop.one` | stop toast | في حاجة واحدة في اللمعة على {side} لازم تتصلّح قبل ما تضيف للسلة. | One thing about the gloss on the {side} must be fixed before you add to cart. |
| `gloss.stop.two` | | في حاجتين في اللمعة على {side} لازم يتصلّحوا قبل ما تضيف للسلة. | (English: `.other`) |
| `gloss.stop.few` | | في {n} حاجات في اللمعة على {side} لازم يتصلّحوا قبل ما تضيف للسلة. | |
| `gloss.stop.many` | | في {n} حاجة في اللمعة على {side} لازم يتصلّحوا قبل ما تضيف للسلة. | {n} things about the gloss on the {side} must be fixed before you add to cart. |

### 5.5 Preview and proof

| Key | Arabic | English |
|---|---|---|
| `gloss.pv.tab` | اللمعة | Gloss |
| `gloss.view.art` | التصميم | Artwork |
| `gloss.view.only` | اللمعة بس | Gloss only |
| `gloss.view.over` | اللمعة فوق التصميم | Gloss over the artwork |
| `gloss.pv.note` | المعاينة للتوضيح، مش نسخة طبق الأصل. التفاصيل الصغيرة والكلام الصغير وكمية اللمعة ممكن يبانوا مختلفين. | The preview is a guide, not an exact replica. Fine details, small text and the amount of gloss may look different. |
| `gloss.pv.turn` | لفّ الكارت عشان تشوف اللمعة. | Turn the card to see the shine. |
| `gloss.pv.none` | لسه مفيش حاجة بتلمع. | Nothing shines yet. |
| `gloss.proof.title` | بروفة اللمعة | Gloss proof |
| `gloss.proof.ok` | شفت التصميم واللمعة في المعاينة ووافقت على مكان اللمعة. | I've previewed the design and the gloss, and I approve where the gloss goes. |
| `proof.ok`, `proofPage.needOk` (existing) | unchanged | unchanged |
| `gloss.proof.needOk` | علّم على المربع التاني علشان تأكد مكان اللمعة. | Tick the second box to confirm where the gloss goes. |

### 5.6 Ready designs, turning off, team

| Key | Arabic | English |
|---|---|---|
| `gloss.tag.lib` | لمعة بارزة | Raised gloss |
| `gloss.ready.banner` | التصميم ده معمول فيه لمعة بارزة ({price} زيادة، حوالي {days}). تشغّلها؟ | This design has raised gloss ({price} extra, about {days}). Turn it on? |
| `gloss.ready.on` | شغّلها | Turn it on |
| `gloss.ready.skip` | لأ، من غير لمعة | No, without gloss |
| `gloss.off.title` | نقفل اللمعة؟ | Turn gloss off? |
| `gloss.off.body.one` | اللمعة على حاجة واحدة هتتشال من طلبك بس هنحتفظ بيها. لو شغّلتها تاني هترجع زي ما كانت. الورق والسلوفان المط هيفضلوا زي ما هم. | The gloss on one part leaves your order but is kept. Turn it on again and it comes back as it was. The matte paper and lamination stay. |
| `gloss.off.body.two` | اللمعة على حاجتين هتتشال… (نفس الباقي) | (`.other`) The gloss on {n} parts… |
| `gloss.off.body.few` | اللمعة على {n} حاجات هتتشال… | |
| `gloss.off.body.many` | اللمعة على {n} حاجة هتتشال… | |
| `gloss.off.confirm` | اقفل اللمعة | Turn gloss off |
| `gloss.off.keep` | سيبها | Keep it |
| `gloss.off.done` | اللمعة اتقفلت. هنفتكر اختياراتك لو شغّلتها تاني. | Gloss is off. We keep your choices if you turn it on again. |
| `gloss.on.back` | اختياراتك القديمة للمعة رجعت. | Your earlier gloss choices are back. |
| `gloss.team.choice.me` (decision 3) | هحط اللمعة بنفسي | I'll place the gloss myself |
| `gloss.team.choice.team` (decision 3) | سيب فريقنا يحط اللمعة | Let our team place the gloss |
| `gloss.team.note` (decision 3) | قولنا إيه اللي يلمع | Tell us what should shine |
| `gloss.team.ph` (decision 3) | مثلًا: الاسم واللوجو بس، من غير الإطار. | For example: the name and the logo only, not the border. |
| `gloss.team.help` (decision 3) | هنحدد اللمعة ونبعتلك بروفة توافق عليها قبل ما الطلب يتنفّذ. | We place the gloss and send you a proof to approve before your order is made. |
| `gloss.team.needNote` (decision 3) | اكتب إيه اللي يلمع الأول. | Write what should shine first. |

Counted keys follow the four Arabic forms; English uses one / other. The `.two` and some `.few` / `.many` rows above show the first words only to keep this table short: the writing step fills them in the same pattern.

---

## 6. Where the issue and the research file give different numbers (listed, not picked)

| # | Issue #306 | Research file | Effect on the design |
|---|---|---|---|
| 1 | Arabic text: no special rule. Gloss text under 10 pt stops, 10 to 12 warns. | Table: same, stop under 10, warn 10 to 12. Text above the table says "Arabic: 12 pt is also the hard floor". | Stop at 10 or at 12 for Arabic is open. Wording is the same: only {stopPt} changes. |
| 2 | "3 mm inside the trim". | "3 mm inside the trim, or the product's own safe line if larger." Code safe lines: foldedcards and greetingcard 3.8 mm, certificates 7.6 mm, placecards 2.5 mm (`products.js:3594`, `:3596`, `:3622`, `:3639`). | The edge band is not one width on every product. The meter and the legend show {mm}. |
| 3 | Wave 1 "front and back (certificates: front only)". Invitations are in that line. | Invitations: "Front (back allowed)". | Whether Back has a gloss layer on invitations is open. |
| 4 | "A 6 mm band on each fold". | "3 mm clear on each side (a 6 mm band)". Same number, but on a one-panel cover only 3 mm lies on the card (see Question 1). | |
| 5 | Turning gloss on "sets matte lamination". | "On products with no lamination option (invitations, postcards, greeting cards), matte lamination is built into the price." | On those products there is nothing to set; the design shows the "included" line instead. |
| 6 | Time "+3 working days". | Abroad 3 to 5 days; "+3 until the printer confirms". | Not a mismatch for the design. Shown as {days}. |
| 7 | Proof tick "Design previewed and approved". | Same. The site already has one tick with other words (`proof.ok`). | The design adds a second tick, only on gloss items. |
| 8 | Gloss on kraft, glossy paper, glossy lamination is off. | Same. Neither file mentions "pearl shimmer", a paper on `foldedcards`, `invitations` and others (`products.js:2100`). | Question 2. |

Everything else matched: 12 / 10 pt, 1 / 0.5 mm, 2 mm, 25 × 25 mm, 30% / 50%, folders 10%, 19 products, three waves.

---

## 7. Management's five decisions: how the design works with either answer

| # | Decision | If yes | If no | Recommendation |
|---|---|---|---|---|
| 1 | Both sides of a business card from day one | Chips: none · Front · Both. Each side tab has its own pill, layer and meter. | Chips: none · Front. Back tab: no Gloss half, one line "Gloss is on the front only". Nothing else changes. | Both sides: same switch per side, same picture; the main chat judges the extra build. |
| 2 | A black card | One more paper swatch «أسود مط». On black, tint and zone lines must be light (the editor already does this for the print edge, `editor.js:1043`). Its own picture. | No swatch. | Not in the first sheet; ask after the printer's test. |
| 3 | "Let our team place the gloss" | Second choice under the chips with a note box (4.6). Needs a proof round and staff time. | Customers who upload one picture can only draw gloss-only shapes (4.2). | Yes, for uploaded designs only, and count the staff time in the price. |
| 4 | Soft-touch lamination later | Lamination gets one more chip, allowed with gloss; "gloss sets matte" becomes "sets matte or soft-touch". | Matte only. | Later, after the printer's test. Not drawn now. |
| 5 | The Arabic name | Use his name. | «لمعة بارزة 3D» with «سبوت يو في بارز» under it. | Keep the working name. One key changes it. |

---

## 8. Questions for the chief of staff (answered by rulings 1, 2 and 6, 5 Dec; kept for the record)

1. **(Answered, ruling 1: 6 mm from the fold edge, a {n} value.)** **Fold band on a one-panel cover.** The print area of a folded cover is the cover only, and the fold is its edge (`products.js:1891-1911`). A band 3 mm on each side of the fold puts only 3 mm on the card, the same as the edge margin, so the fold would look like any other edge. Should the band be drawn as 6 mm from the fold edge on the cover? *Recommendation: yes, 6 mm from the fold edge, labelled "Fold", with the other three edges at the edge margin. Research and the printer confirm the number later.*
2. **(Answered, ruling 2: greyed out.)** **Pearl shimmer paper** (on `foldedcards`, `invitations` and others) is not in #306 or the research file. Grey it out like glossy white? *Recommendation: grey it out until the printer says it works; the chip row is the same either way.*
3. **(Answered, ruling 6: new samples.)** **Sample prices for the pictures.** 100 business cards: Front **+180**, both sides **+230**; with both sides designed the total is 200 + 230 = **430**. Folded cards, 25 cards: Cover **+90**, total 480 + 90 = **570**. Days: 3. These prices include matte lamination (EGP 60 today on business cards), so the gloss itself is +120 / +170 in the samples. The words "sample numbers, not a quote" are on the sheet's text, not drawn inside a screen.

---

## 9. For the UI designer: pictures for the first sheet (12, plus g02c by ruling 10)

All use today's editor look (design-system.md): chips, pill, check chip, red dashed outlines, toast, dialog. The UI designer picks tint, hatching and colours. Touch targets 44 px on a phone. Light only.

| # | Product | State | Language | Width |
|---|---|---|---|---|
| 1 | bizcards | Product sheet, option off (the row with its sub-name, chips, prices) | Arabic | 360 |
| 2 | bizcards | Option on, "Both" chosen (chosen lamination chip «سلوفان مط» with no price; `gloss.why` then `gloss.included` under it; `gloss.whyPaper` names the greyed papers): price, days line, greyed chips with tags and the "why" line, toast "we changed the paper…" | English | 360 |
| g02c | bizcards | Gloss on, nothing glossed yet. First half: Print layer, sheet closed, pill «طباعة \| لمعة» with `gloss.printNote` under it. Second half: Gloss layer empty: print as a faint ghost, edge band with its «حافة» / "Edge" label, meter «—» / 0%, `gloss.empty` and `gloss.follows`, chip "Nothing to check yet". Same sample card as every picture. | Arabic and English | 360 |
| 3 | bizcards | Gloss layer, working: pill, ghost, no-gloss margin, name and logo tinted, gloss-only border, meter 18% "Good", selected element with its switch | Arabic | 360 |
| 4 | bizcards | Add to cart stopped: meter red, red outlines, ⛔ list, stop toast, chip red | Arabic | 360 |
| 5 | bizcards | Warning: meter amber, ⚠ items (small text, gap), "Please check before ordering" dialog | English | 360 |
| 6 | bizcards | Photo selected: switch disabled with its line (frame A); transparent logo selected with its line (frame B) | Arabic | 360 |
| 7 | bizcards | Gloss layer on a computer: docked panel with the option, meter and check list beside the canvas | Arabic | 1366 |
| 8 | bizcards | Same screen, English (mirrored layout), Back tab, with the "greyed chips" visible in the panel | English | 1366 |
| 9 | foldedcards | Cover, Gloss layer: fold band 6 mm from the right fold edge (opens from the right), title in the band in red, Inside tab with its one-line reason | Arabic | 360 |
| 10 | foldedcards | Computer: panel with Cover choice, greyed Pearl shimmer and Kraft, switch as chips, fold band on the left, coverage at the warning level | English | 1366 |
| 11 | bizcards | Preview overlay: the «لمعة» tab with the three views (frame A) and the 3D card with sheen (frame B) | Arabic | 360 |
| 12 | bizcards | Proof page with three views per side, the guide line, two ticks, «موافق، اطبعوه» | English | 1366 |

Second sheet, after Management's yes (not now): ready design banner and library tag; turn-off confirm and toast; "Let our team place it" with the note box; black card; soft-touch chip; folder meter. Each language is complete in section 5; the UI designer swaps the text to check the other language of every picture.

---

## 10. What I checked in the code

- Embroidery layer, switch, pill, ghost: `public/js/editor.js:455-495`, `:501-511`, `:661`, `:1598-1640`, `:4751-4806`, `:5758-5792`; `public/editor.html:151-154`, `:332`.
- Options, prices, greying: `editor.js:4720-4736`, `:6268-6275`; `src/products.js:78-87`, `:1061-1094`, `:2098-2102`, `:2134-2170`; `public/css/styles.css:1521-1526`. No dependency between options exists (searched).
- Checks and stops: `editor.js:5543-5581`, `:5620-5816`, `:5843-5880`, `:8032-8055`, `:8157-8329`; `public/js/i18n.js:1101-1108`, `:1175-1180`.
- Fold and zones: `editor.js:972-984`, `:1020-1061`, `:1557-1561`, `:1905-1927`; `src/products.js:1889-1911`, `:3594-3639`.
- Preview, mock-ups, proof: `public/editor.html:444-449`; `public/js/preview.js:968`, `:999`; `public/js/preview3d.js:15-19`, `:2926-2932`; `public/js/proof-page.js:56-76`, `:194-195`; `public/js/i18n-proof.js:114`, `:124-126`, `:144`.
- Ready designs: `editor.js:275`, `:2114-2205`.
- Server error: `src/i18n.js:294`; `src/app.js:2355`.
- Not found: any gloss code (searched `raisedGloss`, `spot-uv` in `src/`: none), a `check.gloss*` key, or a `lamination` rule tied to paper. Whether the shared view page can show gloss, and what `tpl.bringBack` says, were not checked.
- No conflict with `CLAUDE.md`: no printing in house (the text says "produced for you"); «المطبعة / الورشة», never «مورد» (not used at all); prepayment only; nothing is made without an order; picture first, code after approval; the Research file is not copied into the repository.

---

## Changes of 5 Dec, 04:40 Cairo (after the QA verdict and rulings 6 to 11)

Apply these without re-reading the file. Old text first, then new.

| Key / place | Old | New |
|---|---|---|
| New frame `g02c` (§9, §4.2) | none | Gloss on, nothing glossed yet, Arabic and English, 360: first half Print layer with the pill and `gloss.printNote`; second half Gloss layer empty (ghost, «حافة» label, meter «—» / 0%, `gloss.empty`, `gloss.follows`, chip "Nothing to check yet"). |
| `gloss.printNote` | `{side}` = «الأمام» | `{side}` = «الوش الأمامي» / "front": «اللمعة شغالة على الوش الأمامي. دوس لمعة عشان تختار إيه اللي يلمع.» / "Gloss is on for the front. Tap Gloss to choose what shines." |
| `gloss.side.front` / `.back` / `.cover` / `.inside` (new) | sentences used «الأمام» / «الخلف» | «الوش الأمامي» / «الوش الخلفي» / «الغلاف» / «الوش اللي من جوه»; English lowercase "front", "back", "cover", "inside". «الأمام» and «الخلف» stay on tabs and chips only. Applies to `gloss.meter`, `gloss.printNote`, `gloss.stop.*`, `gloss.noSide`, `gloss.off.*`. |
| `gloss.meter.none` (new) | none | «اللمعة على ٠٪ من {side}» / "Gloss covers 0% of the {side}" |
| `gloss.check.fold` | «{name} على الطيّة. سيب {mm} مم من كل ناحية من الطيّة من غير لمعة.» / "{name} is on the fold. Keep {mm} mm on each side of the fold free of gloss." | «{name} على الطيّة. سيب {mm} مم جنب الطيّة من غير لمعة.» / "{name} is on the fold. Keep {mm} mm next to the fold free of gloss." ({mm} is the value 6, measured from the fold edge on the cover, ruling 1.) |
| `gloss.check.photo` (new, stop) | none | «{name} فوق صورة. الصور مش بتاخد لمعة.» / "{name} is over a photo. Photos can't take gloss." |
| `gloss.changed` | «غيّرنا {what} عشان اللمعة.» | «خلّينا {what} عشان اللمعة.» (English unchanged) |
| `gloss.what.paper` | «الورق لمط» | «الورق مط» |
| `gloss.what.lam` | «السلوفان لمط» | «السلوفان مط» |
| `gloss.what.both` | «الورق والسلوفان لمط» | «الورق والسلوفان مط» |
| `gloss.sideWhy.fold` | «هو صفحة داخلية» / "it is an inside page" | «ده الوش اللي من جوه» / "it is the inside page" (so the line reads «الوش ده مش بياخد لمعة: ده الوش اللي من جوه.») |
| `gloss.whyPaper` (new) | only `gloss.why` | «{papers} مش مع اللمعة: اللمعة بتبان وبتلزق أحسن على السطح المط.» / "{papers} don't work with gloss: the shine shows best, and sticks best, on a matte surface." Business cards {papers} = «الأبيض اللامع والكرافت» / "Glossy white and kraft"; folded cards «اللؤلؤي والكرافت» / "Pearl shimmer and kraft". Names exactly as the page shows them. Under the paper group; `gloss.why` stays under the lamination group. Greyed paper rings must reach 3:1. |
| `gloss.pt.one` / `.two` / `.few` / `.many` (new) | «({pt} نقطة)» | «نقطة واحدة» / «نقطتين» / «{n} نقط» (3 to 10) / «{n} نقطة» (11 and more); English "{n} pt" |
| `gloss.check.textStop` | «…({pt} نقطة). لازم يبقى {min} نقطة على الأقل عشان تكمّل.» | «{name} صغير أوي على اللمعة ({pt}). لازم يبقى {min} على الأقل عشان تكمّل.» ({pt}, {min} through `gloss.pt.*`); English «({pt} pt)» now «({pt})» with the same unit text |
| `gloss.check.textWarn` | «…({pt} نقطة) ممكن تطلع مش واضحة. الأفضل {min} نقطة أو أكتر.» | «اللمعة على {name} ({pt}) ممكن تطلع مش واضحة. الأفضل {min} أو أكتر.» |
| `gloss.check.zone` stop on one-picture design | unchanged | unchanged |
| §4.4 | no photo row | Row added: gloss shape or text over a photo, stop, red outline on the gloss element. |
| §4.3 fold band | "A band on the fold edge" | A band {n} mm (6 in the pictures) from the fold edge on the cover at true scale, clearly unlike the edge margin (look: design-system addendum), label «طيّة» always on screen. |
| Sample prices (§8 Q3, §9) | business cards Front +120, both +160; folded Cover +90 | Business cards Front **+180**, both sides **+230**, total with both sides **430** (200 + 230); folded cards Cover **+90**, total **570** (480 + 90). Chosen lamination chip carries no price (included). The samples include matte lamination (EGP 60 today), so the gloss itself is +120 / +170. |
| §8 Q1, Q2, Q3 | open | answered by rulings 1, 2 and 6. |
| Check-sheet order (finding 21) | not stated | Meter, then list, then legend, on every picture. |
| Dialog lines (finding 29) | not stated | Each gloss line names its side, as today's dialog already prefixes the side name (`editor.js:8247`). |

Kept against the verdict: nothing. Every string the verdict gave was better Egyptian Arabic than mine, so I took them all. The only added step is `gloss.whyPaper` using `{papers}`, so one key serves both products. Findings that are pure picture or sheet-text fixes (2, 3, 5, 6, 8 to 21, 23, 28 to 33, 12, 13) are not in the spec and are left to the designers and the chief of staff.

### Second block, 5 Dec (QA re-verdict, findings 42 and 60)

| Place | Old | New |
|---|---|---|
| §4.3 meter at 0% (and frame g02c) | "Good" tag shown whenever not warn or stop | At 0% the meter shows its text and the empty bar only, with no tag. The tag «تمام» / "Good" starts above 0%. |
| §4.5 stop toast, `gloss.stop.*` | not said what it counts | It counts stops only. The check chip («{n} للمعة للمراجعة» / `check.issues`) counts everything, stops and warnings, so the two numbers may differ. Both are right; the toast says "must be fixed", the chip says "to check". |
| `gloss.whyPaper` {papers}, business cards | «الأبيض اللامع والكرافت» | «أبيض لامع وكرافت», the page's own paper names («أبيض لامع», «كرافت»). Kept this form: with the page's names the line reads naturally and the customer finds the same words on the chips. |
| `gloss.whyPaper` {papers}, folded cards | «اللؤلؤي والكرافت» | «لؤلؤي لامع وكرافت» (page name «لؤلؤي لامع»). English unchanged: "Glossy white and kraft", "Pearl shimmer and kraft". |
