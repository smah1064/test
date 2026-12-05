# QA verdict: 3D raised gloss, first sheet (#306)

Design QA reviewer, 5 Dec 2026. Read: brief, rulings, #306 (copy in the scratchpad), the research file (read only), ux-spec, ds-check, notes-A, notes-B, and all 41 pictures in `img/`, each opened and zoomed. Measurements were made on the picture pixels with small scripts in the scratchpad (`qa/crop.py`, `qa/px.py`, `qa/cov.py`, `qa/cr.py`). There is no HTML in this folder, so every size and colour below was measured on the image. Phone pictures are 720 px wide at 2x, so 2 image px = 1 CSS px.

## Verdict: FAIL (fixable in one redraw round)

Reasons:
- A state is missing: "on, with nothing glossed yet". #306 point 10 and the brief ask for it. Without it, the step where a first-time customer finds the Gloss half has no picture.
- The 3D preview (g11b) does not show the raised shine. Answers point 7 of #306 badly.
- The fold band on g09 is drawn the same width as the edge margin. A drawn gloss shape sits where a true 6 mm band would stop it.
- Several pictures contradict each other on price, percentage or rules (g08, g10 AR, g05b, g03 EN).

Must-fix count: designer A 5 · designer B 7 · UX designer 2 (shared with B or A) · chief of staff 2 (sheet text).

## Findings

Seriousness: **M** = must fix before Management sees it · **S** = should fix · **N** = note for the build file.

| # | Picture(s), language | What is wrong | What it should be | Who | |
|---|---|---|---|---|---|
| 1 | Missing, both languages, 360 | No picture of "gloss on, nothing glossed yet". After g02, the customer closes the sheet. Nothing shows the pill appearing with `gloss.printNote`, or the Gloss layer empty with `gloss.empty`, `gloss.follows`, meter at 0% and the chip "Nothing to check yet". This is the step where a first-time customer gets lost: the pill «طباعة \| لمعة» does not say to tap it. | Add frame **g02c** (AR and EN, 360). Print layer, sheet closed, pill showing. Under the pill: «اللمعة شغالة على الوش الأمامي. دوس لمعة عشان تختار إيه اللي يلمع.» / "Gloss is on for the front. Tap Gloss to choose what shines." A second half of the frame (or g02d) shows the Gloss layer empty: ghost, edge band with its «حافة» label, meter «—»/0%, hint `gloss.empty` + `gloss.follows`. The UX designer adds it to spec §9. | A (picture), UX (§9) | M |
| 2 | g11b AR/EN | The raised shine is not visible at a glance. The glossed name fades from black to grey across "Hassan", so the colour changes. The logo has only a faint streak. The gloss-only border, the most visible gloss on the card, is not drawn at all. Next to the matte subtitle, nothing reads as shiny. | See G1 below for the exact look. | B | M |
| 3 | g09 AR/EN (and g09b) | Fold band measured on the AR picture: fold line x=644, inner edge x=628, so 16 px. Top edge band: 478 to 494, also 16 px. The card is about 4 px/mm, so the fold band is about 4 mm, not the 6 mm of ruling 1. The gloss-only frame is 4.5 mm from the fold. Inside a true 6 mm band it would be a stop, yet the chip says «١ للمراجعة» (title only). | Draw the band at 6 mm from the fold edge (about 24 image px here; g10 is right at 18 px against an 11 px edge band). Then either take the frame off the fold side (as B did on g10), or outline it red and make the chip read 2. | B | M |
| 4 | g09b AR/EN; spec `gloss.check.fold` | "Keep 6 mm on each side of the fold free of gloss" / «سيب ٦ مم من كل ناحية من الطيّة». That makes a 12 mm band, which contradicts ruling 1 (6 mm from the fold edge on the cover) and the research (3 mm each side). On a one-panel cover, "each side" means nothing to a customer. | Spec and picture: «{name} على الطيّة. سيب {mm} مم جنب الطيّة من غير لمعة.» / "{name} is on the fold. Keep {mm} mm next to the fold free of gloss." | UX (spec), B (g09b) | M |
| 5 | g08 AR/EN | The chosen chip reads "Matte lamination +EGP 60" while the total is 360 (200 + 160, no 60 added). g02 (designer A) drops the price and says it is included. The "why" line and `gloss.included` are missing: the help line under lamination is today's "A thin film over the print…". | As g02: chosen chip «سلوفان مط» / "Matte lamination" with no price. Under the group: `gloss.why` and then `gloss.included`. | B | M |
| 6 | g10 AR | The meter reads «٣٠٪» with the amber tag. EN g10 reads 31%. 30% is not "above 30%", so by the rule it is "Good". | «اللمعة على ٣١٪ من الغلاف». | B | M |
| 7 | g05b AR/EN (and the g05 meter) | The meter says 38%, but the tinted area counts **47.9% (EN) / 47.2% (AR)**, the same as g04, which says 56% (48.3% counted). The big gloss-only rectangle also covers the photo, so the photo shines. That breaks the photo rule the sheet shows in g06a, and no check catches it. | Make the gloss-only rectangle about half as tall and keep it clear of the photo, so the count lands at 35 to 45%. The UX designer adds a check for gloss over a photo (stop): «{name} فوق صورة. الصور مش بتاخد لمعة.» / "{name} is over a photo. Photos can't take gloss." | A, UX | M |
| 8 | g03 EN | The gloss on "Menna Hassan" ends 0.4 mm from the gloss-only border (about 3 image px at 7.3 px/mm). That is under the 2 mm gap rule, so it should warn, yet the chip says "Ready to print". AR is fine (2.6 mm). | Shorten the EN name (smaller size) or move it down, so the gap is at least 2 mm. Keep the meter at 18%. | A | M |
| 9 | g04b EN, g05 EN | English uses «Graphic designer», «0100 000 0000», «Menna Hassan». Spec §5 rule: “…” in English (designer B does this right in g09b and g07). | “Graphic designer”, “0100 000 0000”, “Menna Hassan”, “Graphic designer”. | A | M |
| 10 | g07, g11a, g11b, g12 vs g01–g06 | Two different front designs. A's front: logo top-left, photo bottom-left, name right. B's front: no photo, logo right in Arabic, gloss-only border. Management reads the sheet as one journey and sees the card change between editor, preview and proof. | One sample card on every picture. Use A's front (it has the photo, which also shows in the preview and proof that photos stay matte), with the gloss-only border of g03. Back already matches. | B | M |
| 11 | g12 AR/EN | The proof's summary does not mention the gloss: "Printing: Paper print" / «طريقة الطباعة: طباعة على الورق», "Paper: Matte", and no lamination. The customer approves a proof that does not say what extra she is paying for. | Add a field: "3D raised gloss: Both sides" / «لمعة بارزة 3D: الوجهين», and "Lamination: Matte (included)" / «السلوفان: مط (داخل في السعر)». | B | M |
| 12 | Sheet text (all prices) | Ruling 3 says the samples sit inside the research's range (EGP 105 to 190 per 100 cards). But +120 / +160 **include** the matte lamination that is +60 today (g01), so the gloss itself is only +60 / +100, below that range. Management will compare g01 (+60) with g02 (included). | The sheet says so plainly: "Front +120 and Both sides +160 include matte lamination (EGP 60 today); the gloss itself is +60 / +100 in these samples. Sample numbers, not a quote." Or raise the samples. | Chief of staff | M |
| 13 | Sheet text (g03–g12) | Violet appears everywhere the gloss goes. Management may think the finish is violet. | One sentence on the sheet: "Violet only marks where the gloss goes on screen. The real gloss is clear." | Chief of staff | M |
| 14 | g09c AR/EN | The check chip reads «لسه مفيش حاجة تتفحص» / "Nothing to check yet" on the Inside tab while the Cover has a stop (g09). That contradicts g09 and spec §4.5. | Use the existing text: "This side is fine · check: Cover" / the Arabic of `i18n.js:1105` with «الغلاف». | B | S |
| 15 | g06a, g06b AR/EN | The meter says 18%, but the gloss-only border of g03 is gone; the count is 12.3% (g03 counts 21.5%). The same moment is drawn two ways. | Keep the border as in g03 (then 18% holds). | A | S |
| 16 | g04b AR/EN | Behind the check sheet the canvas shows plain print: no tint, no big gloss shape, no red outlines. It contradicts g04 one second earlier, and spec §4.2 ("Print layer, some glossed: tint shows"). | Draw the same canvas as g04 behind the sheet: tint on the glossed parts and the red outlines. | A | S |
| 17 | g04, g10 | Big solid gloss areas with no ⚠: the g04 rectangle is about 53 × 44 mm, the g10 band about 83 × 39 mm, both over the 25 × 25 mm warning. g04 should then count 4, g10 count 2. | Either add the `gloss.check.big` ⚠ item and count, or keep gloss-only shapes under 25 mm on one side. | A (g04), B (g10) | S |
| 18 | g09, g10 | The fold band has the same grey −45° hatch as the edge band. At 360 it is the same width too (finding 3). It reads as "another edge". | See G2 below. ds-check D gets a fold variant. | B, design-system specialist | S |
| 19 | g03–g06 vs g07, g08 | B draws the zone label «حافة» / "Edge" on the canvas; A draws none. A first-time customer (and Management) cannot tell what the grey hatch means on A's pictures. | A draws the «حافة» / "Edge" label on g03 (and g02c) as B does; the legend in g04b already names it. | A | S |
| 20 | g07, g09, g10 EN | "of the Front", "of the Cover" with capitals; A writes "of the front". | Lowercase in the sentence: "of the front", "of the cover". | B | S |
| 21 | g04b vs g09b | Check sheet order differs: A puts meter, then list, then legend; B puts legend, then list, with no meter. | B follows A: meter, list, legend. | B | S |
| 22 | g02b (A), g10b (B) | Greyed paper swatches are marked only by a dashed ring: 2.9:1 on the phone and 2.6:1 on the desk (under 3:1). The tag is hidden in `aria-label`, and the "why" line does not say which papers are off. Sighted users cannot tell what is off or why. | Ring at least 3:1 (for example `#6b7280`, 4.8:1). The why-line names them. Business cards: «الأبيض اللامع والكرافت مش مع اللمعة: اللمعة بتبان وبتلزق أحسن على السطح المط.» / "Glossy white and kraft don't work with gloss: the shine shows best, and sticks best, on a matte surface." Folded cards: «اللؤلؤي والكرافت…» / "Pearl shimmer and kraft…". New key `gloss.whyPaper`. Use the paper names exactly as the page shows them. | UX (key), A, B | S |
| 23 | g11a EN/AR, g12 EN/AR ("Gloss over the artwork") | The violet outline on the name sits off the glyphs, so "Menna Hassan" / «منة حسن» looks printed twice (blurred double). Management may read it as a print fault. | The outline hugs the glyphs exactly, or this view shows the tint without an outline. | B | S |
| 24 | g02 AR; spec `gloss.changed`, `gloss.what.*` | «غيّرنا السلوفان لمط عشان اللمعة.» «لمط» reads as one odd word. | `gloss.changed` «خلّينا {what} عشان اللمعة.»; `what.paper` «الورق مط»; `what.lam` «السلوفان مط»; `what.both` «الورق والسلوفان مط». English unchanged. | UX, A | S |
| 25 | g04b AR, g05 AR; spec §5.4 | Counted units in one form: «(٨ نقطة)», «١٠ نقطة», «١٢ نقطة». Egyptian Arabic says «٨ نقط»; «١٠ نقط» reads better too. | Four forms for `{pt}` like the other counted keys (one «نقطة واحدة», two «نقطتين», 3–10 «{n} نقط», 11+ «{n} نقطة»). | UX | S |
| 26 | g09c AR; spec `gloss.sideWhy.fold` | «الوش ده مش بياخد لمعة: هو صفحة داخلية.» Formal, and the tab beside it says «من جوه». | «الوش ده مش بياخد لمعة: ده الوش اللي من جوه.» | UX, B | S |
| 27 | g03–g10 AR; spec `{side}` | «اللمعة على ١٨٪ من الأمام», «في اللمعة على الأمام». «الأمام» as a noun inside a sentence reads stiffly. | In sentences use «الوش الأمامي» / «الوش الخلفي» / «الغلاف»; keep «الأمام» / «الخلف» on the tabs and chips. | UX | S |
| 28 | g03x | The no-gloss hatch on the black card is about 1.6:1 (hatch `#35383e` on `#161a20`), under 3:1. ds-check D says white at .8 on dark. The trim line is grey too. | Hatch and trim line `rgba(255,255,255,.8)`. Or leave g03x off this sheet: the black card is open decision 2. | A | S |
| 29 | g05 AR/EN | The dialog's gloss lines do not name the side (spec §4.5). | Prefix or suffix the side, for example "Front: Gloss on “0100 000 0000” (11 pt) may look unclear…" / «الأمام: …». | A | S |
| 30 | g07 AR/EN | Spec §9 #7 asks for the option row, meter and check list beside the canvas. The option row and the check list are not visible; notes-B says a bottom slice shows the list, but it is not there. | Scroll the dock so the option row shows above "Front gloss", or add the list slice as g07b. | B | S |
| 31 | g12 AR/EN | The side's name ("Front" / «الأمام») sits under its three gloss views, so the reader learns which side it is only at the end. | Put "Front" / "Back" above each side's group. | B | S |
| 32 | g02 AR vs EN | The same toast is drawn full width in EN and narrow and centred in AR. | One width in both (A's EN choice, `left/right: 8px`). | A | S |
| 33 | g05b AR | The name and subtitle tint boxes overlap, while the warning says the gap is 1 mm. | Leave a visible 1 mm gap (about 7 image px), as in EN. | A | S |
| 34 | g05 AR/EN | The dialog buttons are 36 px high (EN, "Go back and fix") and 39 px (AR). The toast «تراجع» is 32 px. Both are under 44 on a main action. These are today's `pod-ask` and `.toast-action`. | Build file: 44 px for both. | (build) | N |
| 35 | g12 | «موافق، اطبعوه» / "Approve for printing" (today's text) reads as if we print. The proof page already uses «موافق، نفّذوه» for engraving (`proof-page.js:22`). | Ask Management whether to use «موافق، نفّذوه» / "Approve for production" on every proof. Not a gloss change. | (build) | N |
| 36 | g08 | The back's meter is not visible on the desk (below the fold of the dock). | Build file: the meter of the side shown must be visible without scrolling. | (build) | N |

## What I checked and how

**A. Brief and #306, point by point**

| #306 point | State on this sheet |
|---|---|
| 1 Turning it on | Shown (g01, g02, g02b, g08, g10, g10b). Price and days at once: yes. Greying: yes. Price story broken on g08 (finding 5). |
| 2 Gloss layer, Print \| Gloss | Shown (pill g03; chips g07, g10). The step that leads to it is missing (finding 1). |
| 3 Choosing what shines | Shown: tap (g03), photo disabled (g06a), transparent logo (g06b), gloss-only shape (border, layer tag «شكل لمعة بس» g07). Linked twin only in words (`gloss.follows` on g07/g10) and layer tags: acceptable. How to add a gloss-only shape (`gloss.shapeHint`) is not shown: second sheet. |
| 4 Tint and meter | Shown. Meter maths checked: g03 18% drawn, counted 21.5% (fine); g04 56% (48% counted, fine); g10 31% (computed 31.5%, fine); g05b and g06 wrong (findings 7, 15). Ticks at 30% and 50% measured right in both directions (AR fill grows from the right). |
| 5 Blocked areas | Edge shown. Fold shown, wrong width at 360 (finding 3). Holes, staples and write-in spaces are not on these products: second sheet. |
| 6 Checks | Text stop and warn, gap, edge, fold and coverage: shown. Line stop/warn, gradient/shadow and big area: not shown; big area should have fired (finding 17). |
| 7 Preview and proof | Three views, guide line and second tick: shown (g11a, g12). 3D sheen: fails (finding 2). |
| 8 Team places the gloss | Not drawn. Open decision 3: second sheet, must be said. |
| 9 Ready designs | Not drawn, though the brief lists it among the states to cover. Must be said as second sheet. |
| 10 States | Off ✓, nothing glossed ✗ (finding 1), warnings ✓, stop ✓, paper cannot ✓, product cannot (row hidden: nothing to draw) ✓, phone and computer ✓, AR and EN ✓. |

Brief acceptance: Arabic and English ✓; 360 and 1366 ✓; bizcards both sides ✓; folded card with fold band ✓ (but wrong at 360); states list met except "on with nothing glossed" and "ready designs".

Nothing drawn promises more than the research allows, apart from the 3D shine, which is a mock overlay (notes-B says so; the sheet must say so, see below).

**B. The customer's journey (phone, Arabic)**

g01 → g02 → [missing g02c] → g03 → g06a/b → g04/g04b → g05 → g11a/b → g12.

- **Where she gets lost:** after g02 she closes the sheet, and nothing pictured tells her to tap «لمعة» (finding 1).
- **Second weak step:** in g11b she turns the card and sees no shine (finding 2).
- **Fixing a stop:** clear. The red toast, red chip and list items name the element and the rule (g04, g04b).
- **Folded-card journey (g09 → g10):** the «بيتفتح» chip is visible only on g10b, so on the phone pictures the reader cannot see why the fold is on the right in Arabic and on the left in English. The sheet must say it.
- **Back / cancel:** Undo shows on toasts (g02). The turn-off confirm is second sheet.

**C. Wording**

Every string on every picture was compared with ux-spec §5. They match letter for letter except findings 4, 9, 24–27 (and today's strings, which are not in §5).

- «بينتج مخصوص ليك» is present (g02, g08, g10, footer).
- «مورد» does not appear anywhere.
- Cash on delivery does not appear anywhere.
- Nothing says "we print" except today's «اطبعوه» (finding 35).

**D. Numbers**

- Business cards: 200 → 360 on every picture. Chips +120 / +160 ✓.
- Folded cards: 480 → 570, chip +90 ✓.
- +3 working days ✓.
- pt, mm and % values are #306's placeholders ✓.
- Exceptions: g08 (+60 chip, finding 5), g10 AR 30% (finding 6), g05b and g06 meters (findings 7, 15).

**E. Accessibility (measured)**

| Part | Colours or size | Result |
|---|---|---|
| Greyed chip text | about `#4a5160` on `#f3f5f7` | 7.3:1 ✓ |
| Tag | `#2b3140` on `#eef1f6` | about 11:1 ✓ |
| Meter tags | `#0f5c2e`/`#dcf3e4` 6.9 · `#6b4a00`/`#fff1c2` 7.2 · `#9b1c12`/`#fde4e1` 6.8 | ✓ |
| Meter fills on track | ok 3.5, warn 3.4 | ✓ (3:1) |
| Violet on white | | 7.8:1 ✓ |
| Swatch dashed ring | | 2.9 / 2.6 ✗ (finding 22) |
| Hatch on black (g03x) | | 1.6 ✗ (finding 28) |
| Pill halves | 44 px | ✓ |
| Gloss chips | 44 px | ✓ |
| Switch row | 44 px | ✓ |
| Preview tabs and view tabs (g11a) | 88 image px = 44 px | ✓ |
| Dialog buttons (finding 34) | 36 and 39 px | ✗ |
| Toast Undo | 32 px | ✗ |

Colour is never the only sign: tags carry words, zones carry hatch and label, red outlines are dashed. Focus order cannot be judged from images: the build file must ask that the gloss row come right after the side chips, and the switch row right after the element bar.

**F. Picture quality**

Covered in findings 7, 8, 10, 15, 16, 19–23, 32 and 33. Also checked and fine:
- The marks sit on the canvas scale (edge band = safe line on bizcards, measured).
- Text is not cut.
- No sideways overflow at 360.
- The toast covering the card in g02 and the stage buttons in g04 is acceptable and noted by A.

## G. The chief of staff's two questions

**G1. g11b: is the raised shine visible at a glance without changing colour? No.**

The name's ink fades to grey (a colour change), the logo shows a barely visible streak, and the gloss-only border is not drawn.

What it should look like:
- The ink of every glossed part stays exactly its own colour (100%, no fade).
- One clean highlight band crosses the card at about 30°. It is white, about 70% at its core and soft at its edges, about 8% of the card's width, and is clipped to the glossed shapes only. It crosses the name, the logo disc and the border at the same place, so the three light up together.
- Each glossed shape gets a 1 px light rim on its top-left and a 1 px soft shadow (black, about 15%) on its bottom-right, so it reads as raised.
- The gloss-only border shows only by that rim, shadow and highlight: a clear raised line with no ink.
- The matte parts (subtitle, phone, photo) get no highlight. The contrast between matte and shiny is the message.
- Use the same card as the editor (finding 10).

**G2. g09 / g10: is the fold band clearly different from the edge margin at a glance? No.**

- On g09 (360) it is the same width: 16 px against 16 px (finding 3).
- On g10 (1366) it is wider (18 px against 11 px) but has the same grey hatch. Only the label and a thin dark line set it apart, and the green safe line runs inside it.

Recommendation:
- Fill the fold band with a light grey tint (`#e3e6ec`) under the hatch.
- Draw the fold itself as a dash-dot line (the usual fold mark), 1.5 px `--ink-2`.
- Keep the «طيّة» / "Fold" label on screen while the Gloss layer is open; do not fade it.
- Do not draw the safe line inside the fold band.

## What the sheet must say in words

1. Sample prices, not a quote. +120 / +160 include the matte lamination (+60 today), so the gloss itself is +60 / +100 in these samples (finding 12). +3 working days is a placeholder.
2. No printer in Egypt is confirmed for raised gloss yet. The option stays off for customers until one is, and Management's OK is needed before any printer is contacted.
3. Every number (10 / 12 pt, 0.5 / 1 mm, 2 mm, 3 mm edge, 6 mm fold, 30 / 50%, 25 × 25 mm) may change after the printer's test; the design does not depend on any one of them.
4. Violet only marks where the gloss goes on screen; the real gloss is clear (finding 13).
5. The 3D shine in g11b is a drawing of the intended look, not what the editor renders today.
6. Pearl shimmer greyed out is our reading. Neither #306 nor the research covers it; the build file asks the Research chat.
7. Where #306 and the research differ (spec §6), nothing was chosen. The pictures use #306's numbers. The open one that matters most: Arabic text may stop at 12 pt, not 10.
8. The fold band moves with «بيتفتح»: right edge when it opens from the right (Arabic), left when it opens from the left (English).
9. The five open decisions, each as its own yes or no: both sides or front only; black card; "let our team place the gloss"; soft-touch later; the Arabic name.
10. Not on this sheet (second sheet): ready designs with gloss, "let our team place the gloss", turning gloss off, black card, soft-touch, folders and other products' zones.

## For the second sheet

- Ready design with gloss: library tag, banner «شغّلها» / «لأ، من غير لمعة», and the price and days on the banner.
- Turning gloss off with parts glossed (confirm, toast, «تراجع»), and "Both" → "Front" with a glossed back.
- "Let our team place the gloss" with its note box (if decision 3 = yes).
- The design is one uploaded picture (`gloss.onePicture`); adding a gloss-only shape or text (`gloss.shapeHint`).
- Line stop and warn, gradient/shadow stop, big-area warn, gloss over a photo (new check, finding 7).
- Gloss stop when the other side also has problems; the second proof tick missing (`gloss.proof.needOk`).
- Holes, staples, spines and write-in zones (bookmarks, gift vouchers, booklets); folders' 10% meter.
- Black card (with the white hatch of finding 28); soft-touch chip.
- The biggest case: a long Arabic name glossed small, 1000 cards, both sides, grouped list items.
- The «بيتفتح» change moving the band with a title caught in it (journey B step 7).

---

## Re-verdict after the redraw (5 Dec)

QA reviewer, 5 Dec 2026. I opened all 49 pictures again (the 41 old names plus g00, g02c-1, g02c-2 and g07b, both languages) and zoomed the parts in question. Measurements were made on the pixels (scripts in the scratchpad `qa/`). I did not take the notes' word for any fix. g02's scroll position is ignored, as asked.

### Verdict: PASS WITH FIXES

- The four reasons for the first fail are gone. The missing state is drawn (g02c). The fold band is 6 mm and reads unlike the edge. The prices tell one story (200 → 430, 480 → 570). The meters are counted from what is drawn.
- **Still blocking before Management sees the sheet:** 5 picture fixes by designer B (37 to 41) and 2 text fixes in cards.md (49, 50).
- **Should fix:** 42 to 48 and 51 to 56. They can be done now or at the build file, but should be done before the build file goes out.
- **Notes for the build file:** 57 to 60.
- **Designer A:** nothing left that blocks.

### The 36 findings

| # | Status | What I saw |
|---|---|---|
| 1 | Fixed | g02c-1 shows the pill and the note. g02c-2 shows the empty Gloss layer: ghost, «حافة», 0%, hint and `gloss.follows`, chip "Nothing to check yet". New fault in it: 42. |
| 2 | **Not fixed (Arabic)** | EN: the logo shows a clear streak, the border a raised line, and the name only a faint touch on the "a" of "Hassan". AR (the picture cards.md cites): the logo has **no band at all**, only a rim; the name looks chrome. See 37. |
| 3 | Fixed | g09 fold band measured about 24 image px (12 CSS px), about 6 mm, against an edge band of about 15 image px. No gloss-only frame. |
| 4 | Fixed | «سيب ٦ مم جنب الطيّة من غير لمعة» / "Keep 6 mm next to the fold free of gloss". |
| 5 | Fixed | g08: the matte chip has no price; the why-line and the "included" line are there. Leftover: 54. |
| 6 | Fixed | g10: 36% in both languages. My count of what is drawn: 35.6%. |
| 7 | Fixed | g05b: 37% / 36%, and the shape is clear of the photo. New fault in it: 43. |
| 8 | Fixed | g03 EN: the name's gloss is 3.5 mm from the border. |
| 9 | Fixed | English uses “…” on g04b and g05. |
| 10 | **Fixed differently, not acceptable** | One layout everywhere now, but on B's pictures the photo sits lower and **touches the gloss border**. See 38. |
| 11 | Fixed | g12 summary: "3D raised gloss: Both sides" and "Lamination: Matte (included)", in both languages. |
| 12 | Fixed | Ruling 6 sets +180 / +230; cards.md states that the gloss itself is +120 / +170. |
| 13 | Fixed | cards.md: "Violet only marks where the gloss goes…". |
| 14 | Fixed | g09c shows "This side is fine · check: Cover". New fault in it: 40. |
| 15 | Fixed | g06a/g06b have the border back; 21% / 19%, same as g03. |
| 16 | Fixed | g04b shows the same canvas as g04 behind the sheet. |
| 17 | Fixed | g04b has the ⚠ big-area item, chip 4. g10 has chip 2. |
| 18 | Fixed | Flat fill, dash-dot fold line, label that stays, legend "Fold: no gloss". Weakness: 57. |
| 19 | Fixed | «حافة» / "Edge" is on A's pictures. New fault: 55. |
| 20 | Fixed | Sentences use lowercase "front", "cover". |
| 21 | Fixed | g09b order is meter, list, legend. g07b puts the meter in its own dock section above: acceptable. |
| 22 | Fixed | Swatch rings measured `#61626b` / `#646665`, about 5:1. The why-line names the papers in both products. |
| 23 | Fixed differently, acceptable | The outline now hugs the glyphs. At proof size the name still looks heavy (g11a AR, g12 EN "Gloss over the artwork"), but no longer doubled. |
| 24 | Fixed | «خلّينا السلوفان مط عشان اللمعة.» |
| 25 | Fixed | «٨ نقط», «١٠ نقط», «١١ نقطة», «١٢ نقطة». |
| 26 | Fixed | «الوش ده مش بياخد لمعة: ده الوش اللي من جوه.» |
| 27 | Fixed | «الوش الأمامي» in meter, toast and checks; «الأمام» only on tabs and chips. |
| 28 | Fixed | g03x: hatch and trim are white on black. (Still left off the sheet: right.) |
| 29 | Fixed | Each dialog line starts with «الأمام:» / "Front:". |
| 30 | Fixed | g07 shows the option row, switch and meter; g07b shows the legend and list. |
| 31 | Fixed | g12: side name above each group. |
| 32 | Fixed | One toast width in both languages. |
| 33 | Fixed | g05b AR: 1 mm gap visible between name and subtitle. |
| 34 | Note (build) | Unchanged: dialog buttons 36 / 39 px. |
| 35 | Note (build) | Unchanged: «موافق، اطبعوه». cards.md quotes it; the build file asks Management separately. |
| 36 | Note (build) | Unchanged. |

### New findings

| # | Picture(s), language | What is wrong | Exact fix | Who | |
|---|---|---|---|---|---|
| 37 | g11b AR (cited in cards.md G1), EN | AR: the logo disc has no highlight band, only a 1 px rim, so a glossed logo looks matte. EN: the name gets the band only on one letter ("a"), so the name does not read as shiny at a glance. The cards promise "she sees the shine on the glossed parts". | AR: draw the second band (20% of the card's width) across the logo as in EN; it lies on the left in both. Both: widen the band over the name to 14% of the card's width, or place it so it crosses at least three letters of the name. Keep the ink at 100%. | B | **must fix before Management** |
| 38 | g07, g07b, g11a, g11b, g12 (AR, EN) | The photo touches the gloss-only border. g07 EN: photo ends at y=560, border starts at y=561 (0 mm). g11a/g12 "Gloss over the artwork": the border runs over the photo's corner. That is gloss on a photo, the new stop of ruling 10, while the chip says "Ready to print". A's card keeps 2.7 mm (photo 66 wide, top 344). | Use A's numbers: photo 66 units wide, top at 344, so it keeps 2.7 mm from the border on every picture of B. | B | **must fix before Management** |
| 39 | g10 AR, g10b AR | The title «شكراً من القلب» reaches about 7 px (about 2.4 mm) into the fold band on the right (band from x=803, tint to x=810). No red outline; the chip counts only 2 (coverage and big area). A gloss shape in the fold band with no stop says the rule is not kept. EN is fine (3.5 mm clear). | Shorten or move the AR title so its tint ends at least 1 mm before the band, as in EN. Keep the chip at 2. | B | **must fix before Management** |
| 40 | g09c EN | The check chip "This side is fine · check: Cover" overlaps the "Inside" tab, which reads "Insid". | Put the chip on its own row under the tabs (AR fits), or shorten it as today's chip does at 360. Nothing may cover the tab. | B | **must fix before Management** |
| 41 | g08 AR/EN | On the back, the logo disc's top (y≈250) runs over the gloss-only border (inner edge y≈262): two glosses touch (gap 0, under 2 mm), yet the chip says "Ready to print". | Move the logo down so its tint keeps at least 2 mm (about 14 px at this zoom) from the border, as on A's back. | B | **must fix before Management** |
| 42 | g02c-2 AR/EN | At 0% the meter carries the green tag «تمام» / "Good". With +230 paid and nothing shining, "Good" is wrong. | No tag at 0% (meter text and empty bar only). The UX designer adds to spec §4.2: "at 0% the meter shows no tag". | A, UX | should fix |
| 43 | g05b AR/EN | The new gloss-only rectangle sits under 2 mm from other glosses. AR: about 0.7 mm below the subtitle tint and about 1.9 mm above the phone tint. EN: about 1.6 mm above the phone tint. None of these gaps is in the warning list. | Move or shrink the rectangle so it keeps at least 2 mm (about 15 image px) from the subtitle and the phone. Coverage stays 35 to 45%. | A | should fix |
| 44 | g10 AR/EN | The line «السلوفان المط داخل في السعر.» / "Matte lamination is included in the price." was there before and is gone now (spec journey B step 3). | Put it back under the days line, as in the first round. | B | should fix |
| 45 | g10b EN | The "Opens" chip that is chosen ("From the left (English)") is cut off below the panel's edge. Only "From the right (Arabic)", unchosen, shows. This is the one picture that explains why the fold is on the left. | Scroll the panel so both "Opens" chips show, the chosen one included. | B | should fix |
| 46 | g07 AR vs g03 AR | The same front reads ٢٢٪ on g07 and ٢١٪ on g03. (g09 AR ٩٪ / EN 10% is acceptable: different text.) | g07 AR: ٢١٪ (same shapes as g03). | B | should fix |
| 47 | g06a AR, g06b AR/EN | The real DPI badge sits under the gloss border and the «حافة» / "Edge" label. It reads as a green blob with cut text. | For these pictures, hide the zone label (it fades in the real editor), or move the photo/logo selection so the badge is clear. | A | should fix |
| 48 | g03 AR/EN, g06b | The «حافة» / "Edge" pill covers the gloss border's top line and the selection's rotate stem. | Put the label on the band's left third (away from the selection), or show it only on g02c-2, where nothing is selected. | A | should fix |
| 49 | cards.md G1 step 4 | It quotes «اللمعة على ١٨٪ من الوش الأمامي». The picture it cites (g03 AR) shows ٢١٪. | See the cards.md table: OLD/NEW 1. | Chief of staff | **must fix before Management** |
| 50 | cards.md G2 | "it notes that two big online printers began with the front only" misstates the research. It says front only is what Vistaprint and GotPrint **do** (today), not where they began. | OLD/NEW 2. | Chief of staff | **must fix before Management** |
| 51 | cards.md "Not drawn yet" | Lists "big solid areas" as not drawn. g04b and g10 show it. | OLD/NEW 3. | Chief of staff | should fix |
| 52 | cards.md G1 "Not covered" | "they come in two later waves". The 17 others are in all three waves (wave 1 still has postcards, invitations and four more). | OLD/NEW 4. | Chief of staff | should fix |
| 53 | cards.md header and G1 step 2 | The header says the English twin's name "ends in en": it does not (`…-en-360.webp`). Step 2 says greyed papers carry «مش مع اللمعة»: on papers the tag is hidden; the line names them instead. "Also drawn" leaves out g07b. The edge line says the pictures use the request's numbers, but folded cards show the card's own 3.8 mm. | OLD/NEW 5 to 8. | Chief of staff | should fix |
| 54 | g08 AR/EN | The greyed "Glossy lamination" chip still shows "+EGP 60" / «+٦٠ ج.م.»; g02 shows none. | No price on greyed chips, as g02. | B | should fix |
| 55 | g03, g05b, g06 | Covered by 47 and 48. | | A | should fix |
| 56 | cards.md "Notes for the chief of staff" | Notes 1 and 2 are out of date (g00 and g02c exist; prices redrawn). They sit under the owner's text, so they are not read by him. | Delete notes 1 and 2 before sending. | Chief of staff | should fix |
| 57 | g09, g10 (fold band) | The flat fill is `#e7e9ed` on paper `#fbf9f5`, 1.16:1. In the stop state (g09) the band is clear at a glance because of the red outline, the label and flat-against-hatch. In the calm state (g10) it rests on the thin dash-dot line and the label. | Build file: fill at least `#d9dce3` (or `#e3e6ec` at 100% with a 1 px `--line` inner edge), so the calm band reads at 3:1 against the edge hatch. | DS specialist | note for the build file |
| 58 | g09c AR | The chip says «الوجه ده تمام · راجع: الغلاف» (today's string, `i18n.js:1105`), and the line under it says «الوش ده…». Two words for "side" on one screen. | Build file: align today's string to «الوش ده تمام · راجع: الغلاف», with the owner's OK as a change to existing text. | (build) | note for the build file |
| 59 | g11b | The 3D shine is a drawing (two bands). | Build file: the renderer must clip the highlight to the gloss mask, so every glossed part lights at some angle while turning. | (build) | note for the build file |
| 60 | g04 | The chip counts 4 while the stop toast counts 3 (stops only). That is correct by the spec. | Build file: say that the toast counts stops only and the chip counts everything. | (build) | note for the build file |

### Your two questions after the redraw

- **g11b:** partly. EN reads as shiny on the logo and the border; the name barely. AR shows no shine on the logo. Fix 37, then yes.
- **Fold band:** on g09 (phone), yes at a glance. It is 12 CSS px against 7.6 px, a flat band against a hatched one, with the label and the red outline. The designer's 11.9 / 7.6 px is right for a 105 mm cover. On g10 (computer, calm state) it is visible but weak (57). Acceptable for the sheet.

### cards.md: exact changes (8)

| # | OLD | NEW |
|---|---|---|
| 1 (must) | «اللمعة على ١٨٪ من الوش الأمامي» with «تمام». | «اللمعة على ٢١٪ من الوش الأمامي» with «تمام». |
| 2 (must) | The research picks neither; it notes that two big online printers began with the front only, and suggests the second side cost about 30% more than the first. | The research picks neither; it notes that two big online printers (Vistaprint and GotPrint) sell gloss on the front only, and suggests the second side cost about 30% more than the first. |
| 3 | - The other checks: lines too thin, shadows and fades, big solid areas, gloss over a photo. | - The other checks: lines too thin, shadows and fades, gloss over a photo. |
| 4 | the other 17 products that can take gloss (they come in two later waves, each with its own picture) | the other 17 products that can take gloss (they come later, a few at a time, each with its own picture) |
| 5 | **The pictures are in Arabic; each one has an English twin with the same name ending in "en".** | **The pictures are in Arabic; each one has an English twin with the same name, "en" in place of "ar".** |
| 6 | The choices that do not work with gloss (no lamination, glossy lamination, glossy white and kraft paper) turn grey with «مش مع اللمعة», and one line says why: the shine shows best, and sticks best, on a matte surface. | The choices that do not work with gloss turn grey: no lamination and glossy lamination say «مش مع اللمعة», and under the papers one line names glossy white and kraft and says why: the shine shows best, and sticks best, on a matte surface. |
| 7 | `g09c` the inside of a folded card · `g10` and `g10b` the folded card on a computer, greyed papers | `g07b` the check list on a computer · `g09c` the inside of a folded card · `g10` and `g10b` the folded card on a computer, greyed papers |
| 8 | - The edge: the request says 3 mm; the research says 3 mm, or the product's own margin if bigger (folded cards 3.8 mm, certificates 7.6 mm). | - The edge: the request says 3 mm; the research says 3 mm, or the product's own margin if bigger (folded cards 3.8 mm, certificates 7.6 mm). The folded-card pictures show the card's own 3.8 mm, because that margin is already on the page today. |

Everything else in cards.md was checked:
- Every Arabic quote matches the redrawn pictures letter for letter, except change 1.
- Prices 200 / 430 / +180 / +230 / 480 / 570 / +90 ✓. "Gloss itself +120 / +170" ✓ (inside the research's 105 to 190).
- The research claims in G3, G4 and G5 are sourced ✓.
- «مورد» / "supplier": none ✓. Cash on delivery: none ✓. "Made at a printer; we check, pack and ship" ✓. «بينتج مخصوص ليك» ✓. Payment in advance ✓.
- G7 keeps the go-live with Management ✓.
- Plain English throughout; G4's 10 to 20 minutes is marked as our guess ✓.

---

## Final confirmation (5 Dec)

QA reviewer, 5 Dec 2026, about 03:05 UTC. I checked the redrawn pictures (img/ dated 02:40 to 02:58 UTC) and the sheet as rebuilt at 03:00 (sheets/ card-00, card-G1-a to -f, card-G2 to -G8, notes-a, notes-b, and index.html). I did not rely on the notes. Each picture was opened in both languages; parts in doubt were zoomed and measured on the pixels. Every sheet PNG was read top to bottom at full size.

### Verdict: NOT READY. One item blocks, and it is a one-line fix.

| # | Where | What is wrong | Exact fix | Who |
|---|---|---|---|---|
| 61 | Sheet, card G1 part 2 of 6, caption over the g03 picture (cards.md "Pictures" list; index.html `alt`/caption) | The caption reads "name, logo and border shine, bar at 18%". The picture right under it, and the text above it (step 4), both show ٢١٪. This is a number that disagrees with the picture beside it. | cards.md OLD: `` `g03-gloss-layer-ar-360.webp` AFTER: name, logo and border shine, bar at 18% `` → NEW: `` `g03-gloss-layer-ar-360.webp` AFTER: name, logo and border shine, bar at 21% ``. Then rebuild the sheet. | Chief of staff |

Once 61 is fixed and the sheet is rebuilt, the sheet is **READY for Management**. Nothing else blocks.

### Findings 37 to 48 and 54: all fixed (checked on the pictures)

| # | Status | What I saw |
|---|---|---|
| 37 | Fixed | g11b AR and EN: the logo now has its own band in both languages. The name band crosses most letters (AR «منة حسن», EN "nna Ha"). The border reads by its rim and shadow (the designer flags this too; acceptable). |
| 38 | Fixed | The photo no longer touches the gloss border anywhere. Measured: g07 EN/AR 11 px clear at desk zoom (about 1.6 to 2 mm). g11a, g11b and g12 show a clear gap. See 64 for a small difference that is left. |
| 39 | Fixed | g10 AR and g10b AR: the title tint ends at x≈788 and the fold band starts at x≈803. The chip still says 2 (amber). |
| 40 | Fixed | g09c EN and AR: the chip sits on its own row under the tabs, and "Inside" shows whole. |
| 41 | Fixed | g08 AR and EN: the logo's top is at y≈286, well below the border (y≈262). The chip says Ready. |
| 42 | Fixed | g02c-2 AR and EN: at 0% there is no tag, only the text and the empty bar. |
| 43 | Fixed | g05b: the rectangle keeps about 17 image px (about 2.3 mm) from the subtitle and the phone, in both languages. The meter reads 35% AR / 40% EN, the same on g05. New fault in it: 62. |
| 44 | Fixed | g10 AR and EN: «السلوفان المط داخل في السعر.» / "Matte lamination is included in the price." is back under the days line. |
| 45 | Fixed | g10b EN: both "Opens" chips show, and "From the left (English)" is chosen. g10b AR shows «من اليمين (عربي)» chosen. |
| 46 | Fixed | g07 AR reads ٢١٪, the same as g03. |
| 47 | Fixed | g06a and g06b: no DPI blob. |
| 48 | Fixed | The «حافة» / "Edge" label is gone from g03, g06a and g06b, and kept on g02c-2, g05 and g05b. The rotate stem is clear. |
| 54 | Fixed | g08: no price on the greyed "Glossy lamination" chip. |
| Spec | Fixed | Paper why-line uses the page's own names: «أبيض لامع وكرافت مش مع اللمعة: …» (g02b), «لؤلؤي لامع وكرافت…» / "Pearl shimmer and kraft…" (g10b). |

Changed pictures looked over with no new fault: g02b, g02c-2, g03, g05, g06a, g06b, g07, g07b, g08, g09, g09b, g09c, g10, g10b, g11a, g11b and g12. The exception is 62.

The sheet's PNG pages were read the way a phone shows them. Arabic order inside the English sentences is right (step 1 option row, step 3 switch «طباعة | لمعة», prices). Every caption sits under its own picture. No text is cut. cards.md changes 1 to 8 from the re-verdict are in, and notes 1 and 2 are gone. The only fault is 61.

### For the build file (should fix, can wait; none blocks)

- **62 (designer A).** g05b EN: the gloss-only rectangle's top-left corner touches the logo disc (0 mm). The ⊘ handle hides the spot. The list does not name the gap. g05b AR is fine (about 2.9 mm). It is not on the sheet. Fix in the build-file pictures: move the rectangle 2 mm right or down in EN.
- **63 (chief of staff).** In English sentences, Arabic-digit amounts with a plus sign read backwards for an English reader: G2 "front ١٨٠+", G1 step 8 "cover gloss ٩٠+". Write them as "+EGP 180" / "+EGP 90", as the "What these pictures cannot tell you" page already does.
- **64 (designer B).** The photo's gap to the border is still a little smaller on B's pictures than on A's: g07 about 1.6 to 2 mm, g11a EN left side about 1.1 mm, against about 2.4 mm on g03. It is not touching any more, and the difference does not show at sheet size. Use A's numbers exactly in the build-file pictures.
- **65 (chief of staff).** On a phone, the computer pictures (G1 step 9 g07, step 10 g12) and the G6 picture (g01, half width) only read after zooming. The cards' text carries every string, so this does not block. On a later sheet, crop g07 to the side panel and canvas, and crop G6 to the option row.
- **58** stays open (g09c AR chip «الوجه ده» against «الوش ده»; today's string, owner's OK needed). So do **57**, **59** and **60**, and the earlier build notes 34 to 36.
