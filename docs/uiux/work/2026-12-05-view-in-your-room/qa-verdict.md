# QA verdict: «شوفه في مكانك» / "View in your room" (#323)

Design QA reviewer, 5 Dec 2026. I read source-issue-323, brief, ux-spec (section 11 wins), rulings 1–22, ds-check, ds-consistency, notes-A, notes-B and cards. I opened all 65 PNGs in img/ and zoomed crops where it mattered. I measured contrast from frame pixels using the WCAG formula. I measured touch targets and scale from pixel rows (scale 2, so 88 px in a frame is 44 CSS px). Mock scripts not rerun (they need the designers' local servers).

## Verdict: pass with fixes

All five "rich" items are drawn, and only the six pilot products appear. The camera layer, the strips, the rooms and the QR panel are honest and readable. Each fix from the consistency check was done (list below). Eight things must change before Management sees the cards (M1–M8). None of them needs a new design: each is a re-shoot of one frame or a sentence.

## What I checked, with numbers

- **Width:** every phone PNG is 720 px wide (360 CSS) and every computer PNG is 2732 (1366). Nothing runs sideways.
- **44 px targets at 360 (pixel rows):**
  - camera chips: 1364–1452 in v9, so 44;
  - «✕»: 24–112 in v9, so 44;
  - strip button «بصّ تاني»: 780–868 in v12, so 44;
  - choice chips: 1066–1154 in v4, so 44;
  - «نسخ الرابط»: 800–888 in v19, so 44;
  - room chips (v14): 44;
  - swatches: 40 px drawn, with the 44 px hit area from the notes.
- **Contrast (sampled from frames):**

  | Text | Ratio |
  |---|---|
  | camera hint pill (v6) | 14.5 |
  | wall-lost pill (v10a) | 13.9 |
  | price inside a white camera chip (v9) | 6.6 |
  | price on the active ink chip | 9.1 |
  | neutral strip text (v12) | 11.6 |
  | room label pills (v14, v16, v17) | 8.0–8.2 |
  | ruler numbers on the wall | 7.43 |
  | ruler numbers on the warm wall | 7.52 |
  | `ar.noAr` | 8.1 |
  | caption, QR line | 5.43 |

  All pass AA. Meaning never rests on colour alone:
  - the active chip has a white ring as well as its fill;
  - "wall lost" has «⚠» and words beside the amber border;
  - errors carry words.
- **Scale in the rooms (checked by pixels against B's numbers):** k = 2.658 px/cm at scale 2.
  - The ruler marks are 133 px apart per 50 cm.
  - The sofa is 534 px = 201 cm.
  - The sofa back is at 84.6 cm and the seat at 44.8 cm.
  - The switch is at 120.8 cm.
  - The panel's bottom is at 135 cm, which is the headboard (110) + 25.
  - The prayer tiles are 247 px = 60 cm, and the mat sits 8 cm from the wall.
  - The can is about 11.5 cm.
  - The true-scale claims hold, except for S1 below.
- **Focus and screen reader** (from the spec and notes, not running code): chips `aria-pressed` with the price inside; progress bar `role="progressbar"` + `aria-valuenow`; busy button `aria-busy`; QR errors `role="alert"`; «✕» labelled `bar.close`; dimensions in `<bdi>`. Missing: the QR code's accessible name and focus in the in-app sheet (S12).
- **Consistency check fixes:**

  | Fix | Status |
  |---|---|
  | 1. Neutral strip | Done (v12, v13) |
  | 2. 3D view at least 240 px | Done (v12 about 255 px; v12-scrolled; v25 scrolls) |
  | 3. Buttons under the photo at 360 | Done in v23. Not carried into v19 (M3). The new v23-1366 brings a new error (M1) |
  | 4. Two-line loading | Done (v5) |
  | 5. Busy button not dimmed | Done (v5, v22b) |
  | 6. Radius 12 on the two-line pill | Done (v8) |
  | 7. Warm-wall frame | Done (v14-warm) |
  | 8. «⚠» first | Done (v10a) |
  | 9. QR panel | Done |
  | 10. «حفظ الصورة» hidden on the error | Done: the whole footer is hidden (v11) |

## Issues

### Must fix (before Management sees it)

| # | Where | What is wrong → what it should be | Who |
|---|---|---|---|
| M1 | v23-ar-1366, v23-en-1366: the second button in the photo's corner | A computer shows «شوفه في مكانك» / "View in your room". That promises the camera on a device that has none, and it breaks the spec's "one button, two names, never a false promise". v4-1366 correctly says «شوفه في أوضة». It should read «شوفه في أوضة» / "See it in a room" on computers. Re-shoot both. | UI designer A |
| M2 | The words of v11 and v19 (`ar.failed`, `ar.inapp.title`) | Gender. The buttons are masculine («شوفه»), but v11 shows «…أو شوفها في أوضة» right beside the «شوفه في أوضة» button, and the sheet title says «…عشان تشوفها في مكانك» above a «شوفه في أوضة» button. **Ruling:** keep «افتحها» (it means the page or link), and change the piece's pronoun to agree with the button: «افتحها في Safari عشان تشوفه في مكانك» (Chrome the same), and «…اسمح بيها وجرّب تاني، أو شوفه في أوضة.». Inside the camera, «اسحبها… مقاسها» refers to «القطعة» on a screen with no «شوفه» button, so it stays. Update the spec, re-shoot v11 and v19, and change V1 steps 5 and 8 on the card. | UX designer, then A, then the card writer |
| M3 | v19-ar-360 (behind the sheet) | Shot at 14:08, before fix 3. Behind the sheet the sub-line sits right under the photo (the old corner-button layout), which contradicts v23 and V1's small print. It is a main V1 picture. **Re-shoot** with the stacked buttons (`designButtons(page,'ar',360)`) and the M2 title. v20 does not need a re-shoot: the editor window behind it is unchanged in anything that shows, and its wording is the Android/English one. | UI designer A |
| M4 | Card V3, "Your yes also covers": "hangs … 25 cm above it, never lower than eye height" | The frames contradict "25 cm above it". The 30×40 poster hangs 45 cm above the sofa back (v14, v14-warm), the 40×60 canvas 35 cm (v18) and the 90×60 canvas 35 cm (v14c), because the 150 cm centre rule lifts them. Should read: "centred over the sofa or bed, 25 cm above it, or higher so that its middle is never below 150 cm (eye height)". | Card writer |
| M5 | Card V1, "Effort: small" | V1's "After" describes the whole feature (loading, camera, iPhone, in-app sheet, product page), so "small" reads as the effort for all of it. The Research chat's estimate for the pilot is about 2–3 weeks. Should read: "the two names: small; the whole pilot (V1–V4 together): about 2–3 weeks, the Research chat's estimate". | Card writer |
| M6 | Card V1: "The product page uses … its first size"; frames v25-ar-360, v25-en-360, v25-ar-1366, v25-en-1366 | v25 opens the canvas window with **40 × 60 chosen**. The first size is 30 × 45, which v26 shows. Re-shoot v25 at 30 × 45. Changing the card instead would mean adding a state ("after she picked 40 × 60"), so re-shoot. | UI designer A |
| M7 | States with words but no frame and no stated reason | `ar.camera` ("Allow the camera…", shown before the browser's prompt), `ar.prepFailed` and offline (`msg.network`). They use v11's pattern, so either draw one frame (v11b) or add them to the card's "Not drawn" with that reason. The same applies to the **440 ml mug in the camera view**, which nothing defines: the camera claims "This is its real size", and 440 ml is not measured. The UX designer decides: either Android and iPhone place the 325 ml mug with the `ar.mug440` line, or the camera button is off for 440 ml until it is measured. The card says which in one line. | UX designer, then the card writer |
| M8 | Cards: the request's quality must-haves | The request listed "real-looking materials" (canvas weave and edges, the frame's moulding, the panel's wood grain, the mat's fabric, the mug's glaze, a contact shadow) and "sharp print". Neither is drawn and neither is listed. The frames use today's 3D models. Add to "Not drawn": "finer materials and the sharpest print are build quality on today's 3D models; the pictures don't show them yet". Otherwise his "best quality" yes looks covered when it isn't. | Card writer (UX designer to confirm) |

### Should fix

| # | Where | What is wrong → what it should be | Who |
|---|---|---|---|
| S1 | v16-ar/en-360, the tile's dimension line beside «البلاطة: ٦٠ × ٦٠ سم» | The vertical line runs from the mat's width line (y 817) to the tile line (1027). That is 210 px, about **51 cm**, labelled as a 60 cm tile. It should span one whole tile edge (785 to 1032 = 60 cm), or be dropped: the tile grid already shows the size. | UI designer B |
| S2 | v17-ar-360, v17b-ar-360, can label | Bidi: it shows «عرض **،٦٫٦** طول ١١٫٥ سم» (the comma before the number). It should be «عرض ٦٫٦، طول ١١٫٥ سم»: put the Arabic comma outside and after the `<bdi>`. Check the same pattern in every `ar.thing.*` with two numbers. | UI designer B |
| S3 | v14 (30 cm), v17 (8.3 cm), and partly v18 (40 cm): width labels | When the piece is narrower than its pill, the pill hides its own size line completely (zoomed v14 and v17: only a ghost shows through the white .94). Rule: if the line is shorter than the pill plus 16 px, put the pill under the line, not on it. | UI designer B (A's 3D lines use the same rule) |
| S4 | Floor band at 360: v14, v14-warm, v14b, v14c, v18 («الكنبة» / «الترابيزة»); v15-ar/en («السرير» / «الكومودينو») | The two pills touch (0–1 px, with the shadows overlapping), and the lower one almost touches the drawing's bottom edge. In v14 the side table is cropped to about 39 px yet still carries a full label. Keep a 6 px gap. If the table is mostly cropped, keep its label within the visible table or drop it at 360. | UI designer B |
| S5 | v22a, v22b, v22c (1366) | The «مفتاح النور» pill covers the switch it labels; v21 and v26 place it correctly. | UI designer B (frames run by A) |
| S6 | Computer windows by B (v21, v26) vs A's (v25-1366, v22) | B's chips read «سم+٢٥٠» / "cm+EGP 300" with no space, while A's have the space. B's header and chips at 1366 are also taller (the 44 px phone rule applied on a computer), where A kept today's computer sizes. One rule for both. | UI designer B; design system to confirm |
| S7 | ux-spec section 3, `ar.loading` | It still carries `{p}%`, but the frames use the fix-4 two-line form. Update the spec key so the build follows the frames. | UX designer |
| S8 | v17b | After `ar.mug440`, `ar.roomNote` says «رسم بالمقاس الحقيقي», but the chosen 440 ml mug is not at its real size. For this case, drop the roomNote or say «الرسم بالمقاس الحقيقي لمج الـ ٣٢٥ مل.». | UX designer, then B |
| S9 | v20-en-360, `ar.inapp.how` on Android | "Tap ⋯ at the top": Android in-app browsers show ⋮. Use ⋮ in `ar.inapp.how` on Android. | UX designer |
| S10 | v24-ar/en-360 | The button and its two-line sub-line now sit between the main photo and its thumbnails, so the gallery is cut off from its photo. Consider putting the button under the thumbnails. A judgement call, not a blocker. | UX designer, then A |
| S11 | v16 | The spec says the mat's row "shows only the design note", but v16 shows no row at all. Draw the note, or change the spec. | B or UX designer |
| S12 | Spec | Not specified: the QR code's accessible name (`role="img"` plus the title as its name) and focus in the in-app sheet (focus to the title on open; back to the button that opened it on close). | UX designer |

### Notes
- v5 shows spinner and bar together (fine). v12-en: last swatches under the sticky footer (scroll state). v16-ar caption breaks inside «(٦٠ × ٦٠ / سم)». Poster frame band (2 cm) is for looks, unmeasured.
- v16-ar-360-whole is missing; notes-B says v15 "1366" (files are 360); cards name `.webp`, img/ has PNG only. Background «بينتج…», «نرجعلك فلوسك» and the canvas label «اللون: لفّ الصورة» are today's live pages.

## Judgement on "rich" (for the chief of staff, not a blocker)

The rooms are honest, exact and readable. As a picture, though, they read as a **technical drawing** (grey line furniture on a grey-white wall), not as "best quality and rich". Next to the product page's own lifestyle photo in v24 (oak desk, daylight, plant), the «في أوضة» tab looks like a plan. Where the feature does feel rich is in the camera view, the size lines and the live change of size.

**v14-warm helps.** The cream wall makes the room read as a home rather than a diagram. The piece still stands out, and contrast is unchanged (ruler 7.52). I would not recommend **a** as firmly as the card does. Instead I would show both walls side by side and say plainly: "both are calm drawings on purpose, so that the sizes are exact; neither looks like a photo". That way his "rich" is answered honestly, not assumed.

Cheap, honest richness with no new colour: the piece's own depth shadow and real frame or wood colour (already there), a skirting line, a window outline at a known height. Photo-like rooms would need his credits approval.

## Card check (every sentence a frame contradicts)

1. V3: "25 cm above it" → contradicted by v14, v14-warm, v14c and v18 (M4).
2. V1: "its first size" → contradicted by v25 at 360 and 1366 (M6).
3. V1 small print: "under the picture on a phone" → contradicted by v19, which still has the old layout behind the sheet (M3).
4. V1 step 7 and the spec's two names: v23-1366 says "View in your room" on a computer (M1).
5. V1 steps 5 and 8: the gender mismatch shows in v11 and v19 (M2; the card quotes the words correctly).
6. V3 step 4, the can: right on the card, but drawn with the misplaced comma in v17 and v17b (S2).

Everything else matches the frames and rulings: one yes/no each (V3 + a/b), recommendation and effort on each, no code words, builders named («editor» chat inside the window and editor; main chat for the pages, camera permission, model-viewer, share route), no paid tool, tape measure said once (V3).

## Owner's rules
All met: nothing offers cash on delivery or easy returns; no in-house printing; no makers named; no Marvel art; only the shop's own sample texts («عائلة محمود», «ماما / ست الحبايب», «بكرة أحلى»); signed-in places show «حسابي», never a name; QR codes point to a test copy, as the card says; «بتتعمل مخصوص ليك» is the only "made for you" form in new words; Arabic digits in Arabic frames, Latin in English.

## "Your yes also covers": additions Management must be told

1. **Effort:** the pilot as a whole is about 2–3 weeks of building (Research estimate), across the «editor» chat and the main chat (M5).
2. **The 440 ml mug in the camera view:** until it is measured, say what happens: the 325 ml mug shown with a line, or no camera view for 440 ml (M7, once the UX designer decides).
3. **The poster's frame:** "real size" is the picture's size. In the room and in the camera view the frame is drawn at a width nobody has measured yet. The same tape measure settles it.
4. **Quality not yet in the pictures:** finer materials (canvas weave, wood grain, glaze, the mat's fabric) and the sharpest print are build work on today's 3D models (M8).
5. **Placement:** pieces hang with their middle at eye height (150 cm) at least, so small pieces sit higher than 25 cm above the sofa (M4).
6. **The rooms are drawings, not photos:** both wall a and wall b are line drawings; a photo-like room would need his OK on a credits estimate.

## Re-confirmation after the fixes (5 Dec, evening)

**Verdict: confirmed, pass with fixes.** All 8 must-fix items from the first verdict are done, and the should-fix items are done or settled by a ruling. One new must-fix is on the sheet (R1), plus three small should-fix items. None of them changes a design.

**How I checked.** I opened the re-shot frames (v5, v11, v14, v14b, v14c, v14-warm, v15 ar/en, v16, v17, v17b, v18, v19, v20 ar/en, v21, v22a, v23 at 360 and 1366, v24, v25, v26, v4-mug440). I measured scale and the hanging height from pixels: k = 2.456 at 2×, the 30 × 40 poster centred at 150 cm, the panel's bottom at 135 cm, the tile line 247 px = 60 cm. I read cards.md and the text of index.html, and looked at all 32 sheet pages.

**First verdict, item by item**
- **Must-fix items:**
  - M1: done. v23-1366 reads «شوفه في أوضة» / "See it in a room".
  - M2: done in v11, v19, v20-ar, spec 12.1 and card V1 steps 5 and 9.
  - M3: done. v19 is re-shot over the stacked buttons.
  - M4: done. The card's hanging rule matches v14, v14c and v18.
  - M5: done. Effort is split into "names: small; pilot: about 2–3 weeks".
  - M6: done. v25 opens at 30 × 45.
  - M7: done. The three states are under "Not drawn" with a reason. The 440 ml mug is settled: camera for 325 ml only, `ar.mug440cam`, frame v4-mug440, and the card says so in V1 step 2.
  - M8: done. Materials and the sharpest print are under "Not drawn".
- **Should-fix items:**
  - S1: done (the tile line spans exactly one tile).
  - S3: done (width pills sit off short lines: v14, v17, v18).
  - S4: done (the floor band has two rows and the side table shows whole).
  - S5: done (the switch shows under its label, v22a).
  - S6: done (1366 sizes match today's site; chips have their space back).
  - S7 and S12: done in spec 12.5.
  - S8: done (v17b has no "true scale" line).
  - S9: done (⋮ on Android).
  - S10: done (v24, the button under the thumbnails).
  - S11: done (the mat shows no choices row).
- **S2, the can label: accepted. My ruling: B is right.** At pixel level the order is «عرض ٦٫٦، طول». Cairo's decimal mark «٫» is what looked like a comma. No change needed.

**Remaining items**

| # | Where | What is wrong → what it should be | How serious | Who |
|---|---|---|---|---|
| R1 | Sheets card-V4-a and card-V4-b: the main pictures v21-ar-1366, v22a-ar-1366 and v22b-ar-1366 | The whole 1366 frame is shrunk to the phone width. The QR title, «اعمل الكود», «بنعمل الكود…» and the room labels can't be read on a phone, and these are the evidence for V4's question. Crop them to the room and the QR panel, as card V1 already does for its computer picture. Shrinking the frames under "More pictures" is fine. | Must fix | Card writer / sheet assembler |
| R2 | v19-ar-360 and v20-ar-360, the how-to line | The guillemets point the wrong way round "Open in browser": they show as »Open in browser«, reversed compared with every other «…» on the site (for example «ألوان الطباعة» in v4). Put the marks outside a `<bdi>` that holds only the English, or use plain “Open in browser” as the spec first had it. | Should fix | UI designer A |
| R3 | Card V3, option c | It is not said that replying "c" is not itself the approval to spend credits. Add one line: "Choosing c is not the approval to spend: we bring you the exact estimate and make nothing until you approve that batch." Also say the balance is as of 5 Dec. The rest is fair: "less exact", nothing made, the sample only on "yes, make the sample", and its cost (up to 36 credits) stated. | Should fix | Card writer |
| R4 | index.html, the `alt` of the v19 picture | The alt text is cut at the inner quote (it reads "AFTER: inside Instagram, the "). The visible tag is right. | Note | Sheet assembler |

**Cards against the frames.** No card sentence is contradicted by a frame now:
- V1 steps 1–10 match v4, v5, v4-mug440, v6, v9, v10a, v11, v13, v14, v23-1366, v19 and v25.
- V2 matches v9, v12 and v12-scrolled.
- V3 matches v14, v14-warm, v15, v16, v17 and v17b, including the hanging rule and the 440 ml line with no "true scale".
- V4 matches v20, v21, v22 and v26.
- Every "Your yes also covers" and "Not drawn" line I checked is true.

**Sheets.** Each picture is under the right step, and the BEFORE/AFTER tags are right: v1, v2 and v3 are BEFORE; everything else is AFTER. Nothing is cut except the 1366 frames that are cropped on purpose (V1 step 8 is cropped well). Phone frames show at about 0.95× and are readable. The only legibility problem is R1.

**Owner's rules.** Still all met: prepayment only, no in-house printing, no maker wording, no Marvel art, sample names only, «حسابي» instead of a name. No credits were spent, and option c and the sample both wait for his approval in the chat.
