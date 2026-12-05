Build notes for #323, part 2 of 3: for the «editor» chat (Part E, with the states, the words, the parts and the tests)

Part 1 (`handoff-1-head.md`) is the head for both chats: Management's decisions, the six products, who builds what, what his yes covers, the measurements and the pictures. Part 3 (`handoff-3-main.md`) is for the main chat: Part M.

**Where things named here are.** Steps M1 to M8 are in part 3. In part 1: "The six pilot products", "Which phone gets what" (with what [R] and [S] mean), "Who builds what", "Three numbers to measure with a tape before the build", "Pictures" (with "Pictures that differ from these notes"), "Our readings (not on the cards)" and "Open technical points". Pictures are in `docs/uiux/work/2026-12-05-view-in-your-room/img/` on the branch `uiux/design-work`. Line numbers are today's live code (`ccr-ca2b0d23-u6zfx5` at `61318fa5`).

# Part E, for the «editor» chat

## E1. What the window gains

**Screen:** the live preview window `#pv`, for the six pilot products only.
**Today:** `public/editor.html:446-469`: tabs `:450-456` («واقعية» `:451`, «على موديل» `:452`, «قلّب الصفحات» `:453`, «ثلاثي الأبعاد» `:454`, «ألوان الطباعة» `:455`, «اللمعة» `:456`), «✕» `:458`, the view `#pv-body` `:463`, the footer `.pv-foot` `:464-468` (hint `#pv-hint` `:465`, «دوران تلقائي» `:466`, «حفظ الصورة» `:467`). `/design` has its own copy of the markup (`public/design.html:110-130`, four tabs `:115-118`); `/product` has none. `preview.js` `show()` `:1045-1162` draws a tab; `open(data)` `:1420-1438`.
**New** (`v4-ar-360.png`, `v4-en-360.png`, `v4-ar-1366.png`, `v4-en-1366.png`, `v4-tabs7-ar-360.png`):
1. **A tab «في أوضة»** (`ar.roomTab`) right after «ثلاثي الأبعاد» (E9). The editor has six tabs today (three of them hidden unless the product has them), so it can show seven: they wrap onto two rows at 360 (`v4-tabs7`; that picture un-hides tabs only to show the wrap).
2. **In the footer, on the «ثلاثي الأبعاد» tab only:** a tick «خطوط المقاس» (`ar.lines`) beside «دوران تلقائي», on by default; the button (E2), with the same 16 px cube icon `#dp-preview` has (`design.html:76`); «حفظ الصورة». The hint stays `pv.drag`.
   - Phone: the hint on its own line; the two ticks on one line (each 44 px high); then the button (it fills the row) beside «حفظ الصورة». On `/product` a fourth row: «اطلبه بالمقاس ده», full width (M4, part 3).
   - Computer: one row, as today, with the new tick and button.
3. **Under the view, in this order:** the view, a strip when one shows (E7), the colour note, the choices row, the footer.
4. **The colour note** (`ar.colourNote`): a small grey line under the view on the 3D tab and the room tab: «ده بيوريك المقاس والمكان. النور بيغيّر الألوان، فشوف الألوان في «ألوان الطباعة».», the tab's name in bold. The name is the tab's real name on that page: `pv.proof`, or `pv.proof.make` «الألوان النهائية» for the panel (today `POD.setMade` picks it; it is called only in `editor.js` and `design.js`). It hides while a strip shows, while loading, and on an error. On `/product` see "Our readings" 1 (part 1).
5. **The choices row** `#pv-choices`: size chips, then the product's colour swatches, built exactly as `/design` builds them today (`public/js/design.js:441-464`: label `design.size`; label `design.color` or the product's `colorLabel`, followed by the chosen colour's name; the chip is the size's label plus `POD.sizeNote`, `public/js/common.js:492-497`, **not** `size.extra`; sold-out chips and swatches as the page shows them). The prayer mat shows no choices row. No canvas depth choice exists (always 4 cm).
   - A tap changes the piece in the view at once, and **is the page's choice**: the page's own size or colour changes, and its price with it (E12 says how the page is told). In the editor that means the editor's own size and colour change (`changeSize`, `editor.js:6364`, and its colour change), with everything they already do.
6. **Phone header:** the title and «✕» share the first line; the tabs take their own line and wrap.
7. **Small phones:** the view keeps at least 240 px; when what is under it does not fit, the window's box scrolls under the view and the footer stays at the bottom (`v12-scrolled-ar-360.png`).
8. **44 px:** up to 820 px wide every button, tick line, chip, tab and the «✕» inside the window is at least 44 px high (swatches 40 px with a 44 px touch area). The editor page is left out of the site-wide rule today (`public/css/styles.css:128`), so the window needs its own rule there. The phone rules for chips and swatches are tied to the pages' ids today (`#dp-sizes .chip` `:2074`; `#pp-swatches, #dp-colors` `:2062-2069`): give the window's own ids the same values, in the window's own rules (the pages' rules are not edited).

**One copy, not three (our advice):** the window's markup is copied per page today. Let `preview.js` add the new parts itself, so the three pages cannot drift and the main chat adds no window markup for this.

**States:** loading the window: today's «بنجهّز المعاينة…» (`preview.js:1088`), unchanged. A size or colour change redraws the view; while it redraws the old picture stays (no blank flash). Failure of the window itself: today a plain grey line with no way on (`preview.js:1160`); for the pilot products give it the same text + «جرّب تاني» (`net.retry`) the pages use. Other products: as today.

## E2. The button and its two names (V1), in the editor

**Screen:** the window's footer on «ثلاثي الأبعاد», opened by «معاينة حية» (`#preview-open` `editor.html:172`, `#preview-open-m` `:402`; handlers `editor.js:9711-9803`, `:9805`). The editor page itself gets no button: the window's footer is the place.
**Today:** no such button. The editor opens the window without the chosen size (`editor.js:9802` sends `viewScale` but no `sizeId`).
**New:** the editor passes the chosen size. The button is the window's one primary button (accent), named by the table in "Which phone gets what" (part 1):
- «شوفه في مكانك» (`ar.btn`): starts E4 (loading), then E5 (Android) or E6 (iPhone).
- «شوفه في أوضة» (`ar.btnRoom`): opens the tab «في أوضة» (E9).
- In an in-app browser: reads «شوفه في مكانك» and opens the sheet (E8).
- **440 ml mug chosen:** reads «شوفه في أوضة», with the line `ar.mug440cam` «الكاميرا متاحة لمج الـ ٣٢٥ مل دلوقتي. اختار ٣٢٥ مل عشان تشوفه على ترابيزتك.» under the buttons, full width, small grey; no size lines and no «خطوط المقاس» tick (`v4-mug440-ar-360.png`, `v4-mug440-en-360.png`). Choosing 325 ml brings the camera name back at once.
- On `/product` the button is plain white, because «اطلبه بالمقاس ده» is that window's one primary (M4, part 3).

**Pictures:** before `v1-ar-360.png`; after `v4-ar-360.png` (phone, camera name), `v4-ar-1366.png` (computer, room name).

## E3. Real size: the models and the size lines

**Today (measured on a local copy of today's code, 5 Dec):**
- **The poster is always built at 45 × 60**, whatever size is chosen: `buildFrame` reads the catalogue's largest size (`preview3d.js:280-281`) and the smaller size is only drawn farther away (`:3117-3119`). Its outside box is 49.5 × 64.4 × 2.8 cm for both sizes, because the frame bars are a placeholder (`max(0.8 in, 5% of the width)`, `:282`; depth 1.1 in, `:283`).
- The two canvases and the panel already follow the chosen size (`buildCanvas` `:666`, `printSize` `:1424-1430`): the panel measured 80 and 120 cm high, and the posed canvas's box grows with each size (about 47, 63 and 94 cm high for 45, 60 and 90).
- The mug is the same model for both sizes (the catalogue's 8.3 cm body and 9.7 cm height; the same box measured for `11oz` and `15oz`). The mat has one size.
- The models are **posed** for the turning view: the mat is tilted (`:300-310`), the mug and the canvases are turned, and the scene has our own shadow plane (`contactShadow` `:2988`). Units are inches.
- These builders are shared with products outside the pilot (`pad`: mouse pad, coasters, desk mat and others; `mug`: the magic mug, the couple's mugs, the tumbler; `src/products.js:3585-3672`). `buildFrame` itself draws the poster only: the engraved frame is also `type: 'frame'` but it is a laser product (`src/products.js:3587`), so `buildLaser` draws it (`preview3d.js:3035`), as it draws the calligraphy panel and the other laser products. **All of them must look exactly as today.**

**New:**
1. **The model is the chosen size** for all six. Poster: the picture is 30 × 40 or 45 × 60; until the frame is measured keep a band of about 2 cm round it (as the room draws it) and today's depth. Never label the frame.
2. **Size lines** (the first rich item; `v4-ar-360.png`): two thin lines, one along the width and one along the height of the piece's front face, each with a small white label («٤٥ سم», «٦٠ سم»), drawn from the model's real edges and **following the piece while it turns**. In the pictures the width line is under the bottom edge and the height line beside the inline-end edge (left in Arabic). Hidden by the tick, while loading, and on an error. «حفظ الصورة» saves what is shown, lines included (`download()` `preview.js:1164-1177`).
   - **Poster:** the lines measure the **picture** (its 45 and 60 cm edges), not the frame. `v4` draws them round the frame's outer edge: build them on the picture's edges, because the label is the picture's size.
   - **Mug, 325 ml:** width across the body (8.3 cm), height of the body (9.7 cm). **440 ml: no lines, no tick.**
   - A line shorter than its label plus 16 px: the label moves off the line, outward, 6 px clear, so both ends of the line show.
   - Look: lines 1.5 px `--ink-2` over a 3 px white under-stroke, 6 px end ticks; labels are the label pill (N2, under "Parts and tokens", part 2), each dimension inside `<bdi>`, digits through `POD.num`.
   - The designers measured the model through the window's test handle (`container.__pod3d`, `preview3d.js:3141`); the build should expose what it needs properly.
3. **The piece's file for the camera** is made in her browser from this same model, with her design on it: **un-posed** (wall pieces upright with their back flat on the wall; the mat flat on the floor; the mug standing on its base), in metres (inches × 0.0254), without our shadow plane. The file's own box must equal the real-size table in "The six pilot products" (part 1) to the millimetre: test the file's numbers, not the look.
4. **"Best quality and rich" (his words):** real-looking materials on today's models (canvas weave and wrapped edges, the frame's moulding, the panel's wood grain and the raised letters, the mat's fabric, the mug's glaze, a soft shadow on the wall or floor) and the sharpest print the phone can take. The cards told him this is build work that the pictures do not show yet. Today the poster's face is drawn 1400 px wide (`preview3d.js:285`). Before the `[MERGE]`, post screenshots of the six pieces (3D tab, and the camera view on a real phone) on #323 so we can show Management what was built. If a material changes how an approved picture reads, it comes as a picture first.

## E4. Getting the piece ready (loading)

**Screen:** the window on «ثلاثي الأبعاد», after a tap on «شوفه في مكانك» (`v5-ar-360.png`).
**Today:** nothing.
**New:** over the faded view, two centred lines: `ar.loading` «بنجهّز قطعتك بمقاسها الحقيقي…» (no number in it), then a 10 px bar (`role="progressbar"`, `aria-valuenow`) with the percentage in its own `<bdi>` at the bar's inline-end (`ar.pct`: «٤٠٪» / “40%”). The size lines and labels hide. The button keeps its full colour with `aria-busy="true"`, a small white spinner in place of the cube, and takes no taps; it is not dimmed.
- What is being loaded: the camera library (the first time), the piece's file, and on iPhone Apple's own file.
- **No real percentage yet:** the spinner and the sentence, no bar. Never a made-up number.
- **Camera asked:** just before the phone's own question, the sentence becomes `ar.camera` «اسمح بالكاميرا لما المتصفح يسألك، عشان تشوف القطعة في مكانك.» for a moment (not drawn: it is the loading picture with other words).
- **Slow network:** the bar moves with what has really arrived. «✕», the phone's Back or another tab cancels quietly: no error, the button returns.
- **Nothing arrives for 30 seconds, or a step fails:** `ar.prepFailed` (E7). **No internet:** `msg.network` (E7). (30 seconds is our reading.)
- **Success:** the camera view opens (E5 or E6).

## E5. The camera view on Android (Chrome), with the size change (V2)

**Screen:** the camera, full screen, inside our page. Over it only our dark see-through layer (N1, under "Parts and tokens", part 2): never a white card, a bare chip or grey text on the camera picture. The pictures are a **drawn stand-in** for the camera, not a real camera picture.
**Today:** nothing.
**New, in order:**
1. **Looking for the surface** (`v6-ar-360.png` wall, `v7-ar-360.png` floor, `v8-en-360.png` table): at the top the size pill (`ar.sizeNow`, the size words in "Words"), and «✕» at the top inline-end (44 px round, `aria-label` = `bar.close`). At the bottom a pill with a moving-phone icon and `ar.hint.wall` «حرّك موبايلك ببطء ووجّهه على الحيطة» (`ar.hint.floor` for the mat, `ar.hint.table` for the mug). No piece yet. With reduced motion the icon is still.
2. **Placed** (`v9-ar-360.png`, `v9-en-360.png`): the piece appears at the chosen size. A pill `ar.placed` «اسحبها بصباعك عشان تحركها. ده مقاسها الحقيقي.» sits above the size buttons until she has moved the piece once (our reading). She drags it along the surface. No pinch resize.
3. **Size buttons (V2):** a dark bar at the bottom with the product's sizes as chips, each with its price note as on `/design` («٤٠ × ٦٠ سم +٣٠٠ ج.م.»). The chosen chip is dark with a 2 px white ring (the ring is what shows "chosen" on the dark bar: never drop it). A tap changes the piece on the wall at once, the size pill on top with it, and the page's choice and price. Three sizes at most: the bar wraps two and one. A sold-out size looks and behaves as on the page. **The mat has one size: no bar. The mug shows the 325 ml chip only** until the 440 ml mug is measured.
4. **Surface lost** (`v10a-ar-360.png`): the piece fades, the size bar stays, and a pill with an amber edge on its inline-start side and «⚠» first says `ar.lost.wall` «تهنا عن الحيطة. رجّع الموبايل عليها ببطء.» (`ar.lost.floor`, `ar.lost.table`). Found again: the pill goes, the piece is solid.
5. **No wall after 15 seconds** (`v10b-ar-360.png`): the hint pill changes to `ar.hard` «الحيطة السادة صعب نلاقيها. نوّر الأوضة أكتر أو وجّه على برواز أو مفتاح نور.» **Wall pieces only.** For the mat and the mug the moving hint stays (no words were approved for them; see "Our readings" 3, part 1).
6. **Leaving:** «✕» or the phone's Back ends the camera view and returns to the window with the strip of E7. One Back is one step: it must not also close the window (today the window closes on Back through `POD.backStep`, `preview.js:722-731`, `:1436`).
7. **Other choices** (frame colour, edges, board): not inside the camera. One tap out, change, «بصّ تاني».

**States:** no camera support: she never gets here (the button reads «شوفه في أوضة»). Permission refused, or the camera view will not start: E7, one message, because the phone does not say which. The phone rings or she switches apps: the camera view ends; the window shows the strip of E7. The phone is turned on its side: the layer keeps its places by the screen's edges (safe-area insets).

**The build must not read, save or send the camera picture.**

## E6. The camera view on iPhone (Safari, Chrome)

**Screen:** Apple's own camera screen. **Nothing of ours shows inside it:** no size buttons, no words, no hint (Apple shows its own, in the phone's language). Not drawn.
**New:**
1. Tap → loading (E4; it includes making Apple's file with her design, size and colour) → Apple's screen opens.
2. The phone does not tell us when she closed Apple's screen [S]. So at the tap our window, behind it, already shows the strip `ar.iosAfter` «لما تخلص، غيّر المقاس أو اللون هنا وبصّ تاني.» with «بصّ تاني» (`v13-ar-360.png`).
3. She changes the size or colour in the choices row and taps «بصّ تاني»: a new file is made (loading again) and Apple's screen opens again.

**States:** the 440 ml mug, in-app browsers and errors as on Android. If Apple's screen never opens, we are not told: the strip is there with «بصّ تاني», and the tab «في أوضة» is one tap away.

## E7. Back from the camera, and when it goes wrong

**Back (Android)** (`v12-ar-360.png`, `v12-en-360.png`, `v12-scrolled-ar-360.png`): between the view and the choices row, a calm grey strip (not the pink error look): `ar.back` «رجعت من الكاميرا. غيّر المقاس أو اللون هنا وبصّ تاني.» with a small white button «بصّ تاني» (`ar.again`), 44 px. The colour note hides while the strip shows, so the view stays big enough. The choices row shows the size she left the camera with. «بصّ تاني» goes straight back in (loading, then the camera). The strip goes when she taps «بصّ تاني», changes tab or closes the window.

**The camera did not open** (`v11-ar-360.png`): in place of the 3D picture, centred: `ar.failed` «الكاميرا مافتحتش. لو المتصفح سألك عن الكاميرا اسمح بيها وجرّب تاني، أو شوفه في أوضة.», a primary «جرّب تاني» (`net.retry`) and a plain «شوفه في أوضة» (`ar.btnRoom`). The footer's camera button, the colour note and «حفظ الصورة» hide; the choices row stays. Text 14 px in the normal ink, never red only. This one message covers "camera refused" and "the camera view would not start".
- She refused for good (the browser no longer asks): «جرّب تاني» fails again and shows the same message; «شوفه في أوضة» is her way on.

**The piece could not be made ready:** the same layout with `ar.prepFailed` «معرفناش نجهّز قطعتك. جرّب تاني.», «جرّب تاني» and «شوفه في أوضة». Not drawn.

**No internet:** the same layout with today's `msg.network` «مفيش اتصال بالإنترنت. اتأكد من الاتصال وحاول تاني.» and «جرّب تاني» only. Not drawn.

Errors are never toasts here: they stay until she acts.

## E8. Inside Instagram, Facebook, TikTok (the in-app sheet)

**Screen:** a sheet over the page or the window (`v19-ar-360.png` on `/design`, iPhone words; `v20-ar-360.png` and `v20-en-360.png` over the editor's window, Android words).
**Today:** nothing. The only share box is in `editor.html:417-444`.
**New:** the look of today's share box (`.share-dialog`, `styles.css:659-663`; it sits above the window: z-index 70 over 60). Built by the window's code so all three pages get the same sheet.
- Title: `ar.inapp.title` «افتحها في Safari عشان تشوفه في مكانك» on iPhone; `ar.inapp.titleAndroid` «افتحها في Chrome عشان تشوفه في مكانك» on Android.
- How: `ar.inapp.how` «دوس على ⋯ فوق واختار «Open in browser»، أو انسخ الرابط وحطه هناك.» on iPhone; `ar.inapp.howAndroid` with ⋮ on Android. In Arabic the «…» marks and the English words are one unbreakable unit, with only the English words isolated left to right, so the marks face the right way.
- **On `/design` and `/product`:** the link in a field (left to right) with «نسخ الرابط» (`share.copy`), the sheet's one primary. The link is the page's own with the design, product, colour and size (M3 and M4, part 3). Copied: the toast `share.copied` «الرابط اتنسخ».
- **In the editor (V4):** no field; one primary «انسخ رابط تصميمك» (`ar.inapp.copyDesign`). It saves the private link (E11), then copies it. While saving: the button busy with today's `share.creating` «بنعمل الرابط…». If the phone refuses to copy, show the link in the field with «نسخ الرابط», as the share box does today (`editor.js:9121-9129`).
- Under it, a plain full-width «شوفه في أوضة»: closes the sheet and opens the room.
- Focus goes to the title on open and back to the button that opened it on close. Escape and the phone's Back close the sheet (and only the sheet).

**States:** copy done: toast. Private link errors: E11's messages inside the sheet. Empty design in the editor: `msg.addFirst` inside the sheet, no call to the server.

## E9. The tab «في أوضة»: the drawn rooms with the cream wall (V3 b)

**Screen:** the window's new tab, on every phone and computer, on all three pages (`v14-warm-ar-360.png` and `v14-warm-ar-360-whole.png` are **the approved look**).
**Today:** nothing.
**New:** the piece at true scale in a flat drawing, next to things of known size, each labelled. Flat on purpose: one scale, no perspective, no shadows on furniture, so sizes compare exactly. It needs no 3D (it works where «ثلاثي الأبعاد» says `pv.no3d`: `v18-ar-360.png`).

1. **The drawing code exists:** `mock/b-room.js` (`bRoom({ product, sizeId, room, lang, width, height, colour, flat, lines })` returns one SVG; `caption()` returns the caption). Ship it as a module of the window. Its checks are in `mock/` too (`b-scale-check.js`, `b-contrast.js`).
2. **The wall is cream:** `--room-wall: var(--tone-warn-note)` (`#fff8e6`, `styles.css:23`), a named alias so the drawing never uses a `--warn-*` name. It is set on the window's own selector `.pv-modal` (`styles.css:548`), not in `:root` (ruling 30 c). Always on: option a's grey wall is **not** built, and there is no switch between them. Wherever a drawing shows a wall it is cream; floors, tiles and furniture stay as drawn. **Only the living room was drawn with the cream wall:** every other room picture (`v14`, `v14b`, `v14c`, `v15`, `v16`, `v17`, `v17b`, `v18`, `v21`, `v22a` to `c`, `v26`) shows the grey wall and is right in everything else.
3. **One scale per drawing** (px per cm, from the height so heights are never cut; the sides are cropped on narrow phones): wall rooms height ÷ 342 (the 270 cm wall, the ceiling slab, a 60 cm floor band that holds two rows of labels); prayer corner height ÷ 204; desk the smaller of height ÷ 46 and width ÷ 52.
4. **Rooms and what is in them** (labels are the label pill; every number in the page's digits, every dimension inside `<bdi>`):

   | Room | For | Drawn and labelled |
   |---|---|---|
   | «الصالة» / Living room (first) | poster, both canvases, panel | A 270 cm wall with a height ruler every 50 cm; a sofa 200 cm wide, its back 85 cm high, its seat 45 cm high; a side table 50 cm high; a light switch 120 cm up (its label sits 6 px above the switch) |
   | «أوضة النوم» / Bedroom | the same four | The ruler; a bed 160 cm wide, headboard 110 cm high, mattress 55 cm high; a bedside table 55 cm high; a lamp 40 cm tall |
   | «ركن الصلاة» / Prayer corner | mat | Seen from above: 60 × 60 cm floor tiles (the tile's line spans exactly one tile), a wall line, slippers 28 cm long |
   | «المكتب» / Desk | mug | Front view of a desk: a 330 ml can (6.6 cm wide, 11.5 cm tall), a pencil 17.5 cm long lying |

   "High" always means from the floor. The furniture sizes are common standard sizes (he was told so). Widths that carry no label (side table 40 cm, bedside table 40 cm) stay unlabelled.
5. **Room chips** «الصالة» · «أوضة النوم» (the look of the window's side tabs) only for the four wall pieces; the mat and the mug have one room and no chips.
6. **Where the piece hangs:** centred over the sofa or the bed, its **middle at 150 cm** from the floor (eye height). If that leaves less than **25 cm** above the sofa's back (85) or the headboard (110), it goes up until there are 25 cm. So small pieces hang higher than 25 cm above the furniture. The mat lies with its short side to the wall, 8 cm from it, the slippers beside its foot. The mug stands on the desk next to the can and the pencil.
7. **The piece** is its own front picture, flat and exactly the print area (the mock took it from the site's own renderer, `POD_RENDER.designLayer`, cropped to the trim), with the site's soft shadow and a 1 px edge so a white piece shows on the wall. Poster: the picture at its size inside a 2 cm band in the frame's colour; the band is for looks, is not measured and carries no label. Panel: the board in the chosen colour with the letters layer on it. Mug: the wrap print laid round the 8.3 cm body seen from the front.
8. **Size lines stay on the piece** (no tick on this tab). In the wall rooms the height line and its label are on the inline-start side (the ruler's side) and the width line under the piece; a line too short for its label moves the label beside it (`v14` 30 cm, `v18` 40 cm). The mug's width line is above it.
9. **Right to left mirrors the drawing:** ruler on the inline-start side; side table, bedside table, light switch and mug handle on the inline-end side.
10. **A size or colour change redraws the room at once:** same scale, the piece changes.
11. **Under the drawing, in this order:** `ar.noAr` (only on a phone whose button reads «شوفه في أوضة» because the phone cannot open the camera view; not on computers, not for the 440 ml mug); one paragraph: the caption `ar.roomCaption.*` then `ar.roomNote` «رسم بالمقاس الحقيقي، مش صورة لبيتك.»; the colour note; the choices row.
12. **The 440 ml mug:** the desk always draws the 325 ml mug with its lines. With 440 ml chosen the caption is replaced by `ar.mug440` «الرسم بيوري مج الـ ٣٢٥ مل، ومج الـ ٤٤٠ مل أكبر منه شوية.», alone, without `ar.roomNote` (`v17b-ar-360.png`).
13. **Footer:** the hint is today's `pv.zoomTap` on phones and `pv.zoomHover` on computers (tap to zoom as in «واقعية»), and «حفظ الصورة», which saves the room as a picture. For the saved picture draw the labels as canvas text with the same values (labels inside the SVG can lose their font when saved).
14. **Phones:** the drawing keeps a fixed height of about 420 px, so a 30 × 40 poster is still readable; the words and choices scroll under it and the footer stays at the bottom. Each phone picture has a `-whole` twin that shows the scrolled part.

**Pictures:** `v14-warm-ar-360.png`, `v14-warm-ar-360-whole.png` (b, approved); `v14-ar-360.png`, `v14-en-360.png` (poster 30 × 40); `v14b-ar-360.png` (canvas 60 × 90); `v14c-ar-360.png` (landscape 90 × 60); `v15-ar-360.png`, `v15-en-360.png` (bedroom, panel 60 × 120); `v16-ar-360.png`, `v16-en-360.png` (prayer corner, no choices row); `v17-ar-360.png`, `v17-en-360.png` (desk, 325 ml); `v17b-ar-360.png` (440 ml chosen); `v18-ar-360.png` (no 3D).

**States:** loading: the room is drawn in the page, so it shows at once; while the piece's front picture is being made, the room shows with an empty outline of the piece at its size, then the picture (no blank screen). Error making the front picture: the outline stays and the labels still tell the size; no error message (the room is still true). Biggest: 60 × 120 in the bedroom and 90 × 60 over the sofa are drawn; the longest caption is the panel's in English.

## E10. The code for computers

**Screen:** on a computer, inside the tab «في أوضة», a white card on the inline-end side of the room (`v21-ar-1366.png`, `v21-en-1366.png` on `/design`; `v26-ar-1366.png`, `v26-en-1366.png` on `/product`; `v22a-ar-1366.png` to `v22c-ar-1366.png` in the editor). Computers only: a phone opens the button directly.
**Today:** nothing. The site already stores a code library (`public/vendor/qrcode-generator-1.4.4.js`).
**New:**
- Title `ar.qr.title` «امسح الكود بموبايلك وشوف قطعتك على حيطتك» (`ar.qr.titleFloor` «…على الأرض» for the mat, `ar.qr.titleTable` «…على ترابيزتك» for the mug); the code; the line `ar.qr.line` «نفس التصميم والمقاس واللون. الموبايل اللي مش بيفتح الكاميرا هيوريك أوضة بدالها.»
- The code: the stored library, error level M, dark ink (`#171a21`) on white, never the accent, no logo, a quiet border of 4 modules, each module a whole number of pixels, the code at least 192 px (the pictures: 222 px and 198 px). It has `role="img"` and is named by the title. It does not follow the room's zoom.
- **On `/design` and `/product` the code shows at once:** the link is the page's own (the main chat gives it to the window: E12).
- **In the editor** the code needs her design saved first: E11.
- A size or colour change makes a new code (pages), or returns the editor's card to «اعمل الكود» (E11).

**States:** pages: none beyond "shown" (no network is needed to draw a code). Editor: E11.

## E11. The editor's private link (V4): «اعمل الكود» and «انسخ رابط تصميمك»

**Today:** a design in the editor lives only in that browser. «مشاركة» (`#share-open` `editor.html:175`; `editor.js:9051-9067`) makes a private link. For these six products (one side each) it is the "ask a friend" link: `opinionShareNow` (`editor.js:9069-9115`) posts the design to `POST /api/shares` (`:9099`; `src/app.js:3122`), with the robot check for a guest (`editor.js:8960-8970`; `src/app.js:3131`), and the link is `/s/<id>` (`editor.js:8878`). Opening `/editor?share=<id>` loads **a copy** of the design with its size (`editor.js:303-320`), shows the toast `share.loaded` and keeps it as a draft on that device (`:9965`). An empty design is stopped first with the toast `msg.addFirst` (`:9054`). The same design is not saved twice: the last link is reused (`:9069-9115`).
**New:** two more ways into that same private link. «مشاركة» itself does not change.
1. **Computer, the code card** (`v22a-ar-1366.png`): an empty dashed square the size of the code, a primary «اعمل الكود» (`ar.qr.make`) and the line `ar.qr.makeNote` «ده بيحفظ رابط خاص لتصميمك.»
2. **Making** (`v22b-ar-1366.png`): the same button, full colour, with a small white spinner and `ar.qr.making` «بنعمل الكود…», `aria-busy`, no taps. The square does not change size (no jump).
3. **Made:** the code replaces the square, with `ar.qr.line`. The link opens the editor with her design on the phone (a copy, as today) and then the window by itself (point 5).
4. **Phone inside Instagram, Facebook or TikTok:** «انسخ رابط تصميمك» in the sheet (E8) saves the same link and copies it.
5. **The link** is `/editor?share=<id>` plus a marker that says "open the window" (see E12 for the marker; one name on all three pages). On the phone: the editor opens the copy, then the window opens by itself on «ثلاثي الأبعاد» where the phone can show the camera view (she taps «شوفه في مكانك»: the camera never opens without her tap) or on «في أوضة» where it cannot. It must open the size and colour she had on the computer.
6. **The design changed since the code was made** (design, size or colour): the card goes back to «اعمل الكود»; an old code must never stay on screen for a new design. Use the test «مشاركة» already uses. (If you can carry the size and colour in the link instead of saving again, do: fewer saves, fewer robot checks.)

**States and messages** (shown as the pink notice with `role="alert"` inside the card or the sheet; the button comes back):

| Case | Message (existing) |
|---|---|
| Nothing designed yet | `msg.addFirst` «ضيف كلام أو صورة أو شكل الأول.», before any call to the server |
| Too many in a minute or a day (`LIMITS.shares`, `src/app.js:802`: 10 a minute, 60 a day) | `tooFast` «محاولات كتير. استنى دقيقة وجرّب تاني.» (`v22c-ar-1366.png`), or `tooManyWait` «محاولات كتير. جرّب تاني بعد {min}.» when the wait is longer (`src/app.js:981-984`) |
| The robot check failed | `captchaFailed` «من فضلك كمّل خطوة التحقق الأمني وحاول تاني» |
| The robot check did not load | `captcha.noLoad` |
| No internet | `msg.network` |
| Anything else the route answers (`shareEmpty`, `badImage`, `uploadTooLarge` above 15 MB, `badOption`) | the server's own words, as «مشاركة» shows them today |
| Success | the code (card), or the toast `share.copied` (sheet) |

## E12. What the other two pages need from the window

The main chat's pages must be able to: (a) ask which name the button gets, for a product and size, before showing it; (b) call one function when a page button is tapped (it decides: the sheet, the window on «ثلاثي الأبعاد» with loading started, or the window on «في أوضة»); (c) be told when she changes the size or colour inside the window, and answer with the new pictures; (d) give the window the page's link for the code and the sheet; (e) on `/product`, give the link for «اطلبه بالمقاس ده»; (f) limit the tabs to «ثلاثي الأبعاد» and «في أوضة» on `/product`.

Today `POD_PREVIEW.open(data)` takes `product`, `color`, `sides`, `startSide`, `viewScale`, and for some products `options` and `sizeId` (`preview.js:1420-1438`); the export is `preview.js:1510`. **Please post the names you choose as a comment on #323 before the main chat starts M3 and M4 (part 3).** A marker for links was not named in the design: we suggest `see=room` on `/design`, `/product` and `/editor`; choose one name with the main chat.

## E13. Wiring for the main chat to review (`// ed:`)

Expected, each in a "Wiring (main chat to review): …" commit: the `ar.*` words if they go in `public/js/i18n.js` (question E-Q2); anything in `public/js/common.js`; nothing in `src/` unless the "Open technical points" (part 1) need it. `public/design.html`, `public/js/design.js`, `public/product.html` and `public/js/product.js` are the main chat's (Part M, part 3).

## States, screen by screen

| Screen | State | What she sees |
|---|---|---|
| Page buttons (`/design`, `/product`) | name not known yet | The button's place is kept; after 1 second at most the button shows |
| | phone can show the camera view | «شوفه في مكانك» |
| | phone cannot / a computer / 440 ml mug | «شوفه في أوضة» (+ `ar.mug440cam` for the mug) |
| | in-app browser | «شوفه في مكانك», opens the sheet |
| | product outside the six | no button |
| Window, «ثلاثي الأبعاد» | loading the window | today's «بنجهّز المعاينة…» |
| | shown | piece at the chosen size, size lines, tick, colour note, choices, button |
| | 3D not supported | today's `pv.no3d`; the button reads «شوفه في أوضة»; the room works |
| | getting the piece ready | `ar.loading` + bar + percentage; then `ar.camera` for a moment |
| | slow network | the bar moves with real progress; cancel by «✕», Back or another tab |
| | camera refused or would not start | `ar.failed` + «جرّب تاني» + «شوفه في أوضة» |
| | piece not made ready (or 30 s with nothing) | `ar.prepFailed` + «جرّب تاني» + «شوفه في أوضة» |
| | no internet | `msg.network` + «جرّب تاني» |
| Camera view, Android | looking | size pill, «✕», moving hint |
| | placed | the piece, `ar.placed`, size buttons |
| | size changed | the piece and the size pill change at once |
| | surface lost | piece faded, `ar.lost.*` |
| | no wall after 15 s | `ar.hard` (wall pieces) |
| | left | window with `ar.back` + «بصّ تاني» |
| Camera view, iPhone | opened | Apple's screen; ours shows `ar.iosAfter` + «بصّ تاني» behind it |
| «في أوضة» | shown | the room, labels, caption, colour note, choices |
| | phone cannot open the camera view | + `ar.noAr` on top of the words |
| | 440 ml mug | the 325 ml mug + `ar.mug440` |
| | piece's picture not ready / failed | the piece's outline at its size |
| Code card (computer) | pages | the code at once |
| | editor: before | dashed square + «اعمل الكود» + note |
| | editor: making | busy button «بنعمل الكود…» |
| | editor: made | the code + line |
| | editor: error | pink notice with the message (E11) |
| | editor: design changed | back to «اعمل الكود» |
| In-app sheet | pages | title, how, link + «نسخ الرابط», «شوفه في أوضة» |
| | editor | title, how, «انسخ رابط تصميمك» (busy «بنعمل الرابط…»), «شوفه في أوضة» |
| | copied | toast «الرابط اتنسخ» |
| | error | pink notice with the message (E11) |
| Biggest cases | | seven tabs wrapped at 360 (`v4-tabs7`); three sizes with prices in the camera bar (two and one); the English mug size pill on two lines (`v8-en`: radius 12, not a lozenge); 60 × 120 in the bedroom; 90 × 60 over the sofa; the longest link in a code |
| Not allowed | | Nobody is refused: a guest can use all of it. Only the editor's private link asks a guest for the robot check, as «مشاركة» does |

## Words

New keys are `ar.*`; reused keys are marked. Numbers go through `POD.num` (Arabic digits in Arabic, with ٪ and «سم» last); every dimension sits inside `<bdi>`. English never uses «…».

| Key | English | Arabic |
|---|---|---|
| `ar.btn` | View in your room | شوفه في مكانك |
| `ar.btnRoom` | See it in a room | شوفه في أوضة |
| `ar.btnSub` | See your piece at its real size before you order. It's made just for you. | شوف قطعتك بمقاسها الحقيقي قبل ما تطلبها. بتتعمل مخصوص ليك. |
| `ar.loading` | Getting your piece ready at its real size… | بنجهّز قطعتك بمقاسها الحقيقي… |
| `ar.pct` | {p}% | {p}٪ |
| `ar.camera` | Allow the camera when your browser asks, to see the piece in your room. | اسمح بالكاميرا لما المتصفح يسألك، عشان تشوف القطعة في مكانك. |
| `ar.hint.wall` | Move your phone slowly and point it at the wall | حرّك موبايلك ببطء ووجّهه على الحيطة |
| `ar.hint.floor` | Move your phone slowly and point it at the floor | حرّك موبايلك ببطء ووجّهه على الأرض |
| `ar.hint.table` | Move your phone slowly and point it at the table | حرّك موبايلك ببطء ووجّهه على الترابيزة |
| `ar.placed` | Drag it to move it. This is its real size. | اسحبها بصباعك عشان تحركها. ده مقاسها الحقيقي. |
| `ar.sizeNow` | {size} | {size} |
| `ar.lost.wall` | Lost the wall. Point your phone back at it slowly. | تهنا عن الحيطة. رجّع الموبايل عليها ببطء. |
| `ar.lost.floor` | Lost the floor. Point your phone back at it slowly. | تهنا عن الأرض. رجّع الموبايل عليها ببطء. |
| `ar.lost.table` | Lost the table. Point your phone back at it slowly. | تهنا عن الترابيزة. رجّع الموبايل عليها ببطء. |
| `ar.hard` | A plain wall is hard to find. Turn on more light or point at a frame or a switch. | الحيطة السادة صعب نلاقيها. نوّر الأوضة أكتر أو وجّه على برواز أو مفتاح نور. |
| `ar.back` | Back from the camera. Change the size or colour here and look again. | رجعت من الكاميرا. غيّر المقاس أو اللون هنا وبصّ تاني. |
| `ar.iosAfter` | When you're done, change the size or colour here and look again. | لما تخلص، غيّر المقاس أو اللون هنا وبصّ تاني. |
| `ar.again` | Look again | بصّ تاني |
| `ar.failed` | The camera didn't open. If your browser asked about the camera, allow it and try again, or see it in a room. | الكاميرا مافتحتش. لو المتصفح سألك عن الكاميرا اسمح بيها وجرّب تاني، أو شوفه في أوضة. |
| `ar.prepFailed` | We couldn't get your piece ready. Try again. | معرفناش نجهّز قطعتك. جرّب تاني. |
| `ar.noAr` | Your phone can't open the camera view for this, so here is a room at the real size. | موبايلك مش بيفتح الكاميرا للقطع دي، فرسمنالك أوضة بالمقاس الحقيقي. |
| `ar.inapp.title` | Open in Safari to see it in your room | افتحها في Safari عشان تشوفه في مكانك |
| `ar.inapp.titleAndroid` | Open in Chrome to see it in your room | افتحها في Chrome عشان تشوفه في مكانك |
| `ar.inapp.how` | Tap ⋯ at the top, then “Open in browser”. Or copy the link and paste it there. | دوس على ⋯ فوق واختار «Open in browser»، أو انسخ الرابط وحطه هناك. |
| `ar.inapp.howAndroid` | Tap ⋮ at the top, then “Open in browser”. Or copy the link and paste it there. | دوس على ⋮ فوق واختار «Open in browser»، أو انسخ الرابط وحطه هناك. |
| `ar.inapp.copyDesign` | Copy a link to your design | انسخ رابط تصميمك |
| `ar.qr.title` | Scan with your phone to see your piece on your wall | امسح الكود بموبايلك وشوف قطعتك على حيطتك |
| `ar.qr.titleFloor` | Scan with your phone to see your piece on your floor | امسح الكود بموبايلك وشوف قطعتك على الأرض |
| `ar.qr.titleTable` | Scan with your phone to see your piece on your table | امسح الكود بموبايلك وشوف قطعتك على ترابيزتك |
| `ar.qr.line` | Same design, size and colour. A phone that can't open the camera view shows a room instead. | نفس التصميم والمقاس واللون. الموبايل اللي مش بيفتح الكاميرا هيوريك أوضة بدالها. |
| `ar.qr.make` | Make the code | اعمل الكود |
| `ar.qr.makeNote` | This saves a private link to your design. | ده بيحفظ رابط خاص لتصميمك. |
| `ar.qr.making` | Making the code… | بنعمل الكود… |
| `ar.colourNote` | This shows the size and the place. Light changes colours, so check them in “{tab}”. | ده بيوريك المقاس والمكان. النور بيغيّر الألوان، فشوف الألوان في «{tab}». |
| `ar.colourNote.short` | This shows the size and the place. Light changes colours. | ده بيوريك المقاس والمكان. النور بيغيّر الألوان. |
| `ar.lines` | Size lines | خطوط المقاس |
| `ar.roomTab` | In a room | في أوضة |
| `ar.room.living` | Living room | الصالة |
| `ar.room.bedroom` | Bedroom | أوضة النوم |
| `ar.room.prayer` | Prayer corner | ركن الصلاة |
| `ar.room.desk` | Desk | المكتب |
| `ar.orderThis` | Order this size | اطلبه بالمقاس ده |
| `ar.depth` | 4 cm deep | عمق ٤ سم |
| `ar.thick` | 1.8 cm thick | سُمك ١٫٨ سم |
| `ar.size.mug325` | 325 ml, 8.3 cm wide, 9.7 cm tall without the handle | ٣٢٥ مل، عرض ٨٫٣ سم، طول ٩٫٧ سم من غير الودن |
| `ar.roomCaption.living` | {product} {size}, to the same scale as the sofa (200 cm wide). | {product} {size}، بنفس مقياس الكنبة (عرضها ٢٠٠ سم). |
| `ar.roomCaption.bedroom` | {product} {size}, to the same scale as the bed (160 cm wide). | {product} {size}، بنفس مقياس السرير (عرضه ١٦٠ سم). |
| `ar.roomCaption.prayer` | {product} {size}, to the same scale as the floor tiles (60 × 60 cm). | {product} {size}، بنفس مقياس البلاط (٦٠ × ٦٠ سم). |
| `ar.roomCaption.desk` | {product} {size}, to the same scale as the can (6.6 × 11.5 cm). | {product} {size}، بنفس مقياس الكانز (٦٫٦ × ١١٫٥ سم). |
| `ar.roomNote` | A drawing at true scale, not a photo of your home. | رسم بالمقاس الحقيقي، مش صورة لبيتك. |
| `ar.mug440` | The drawing shows the 325 ml mug; the 440 ml one is a little bigger. | الرسم بيوري مج الـ ٣٢٥ مل، ومج الـ ٤٤٠ مل أكبر منه شوية. |
| `ar.mug440cam` | The camera view is for the 325 ml mug for now. Choose 325 ml to see it on your table. | الكاميرا متاحة لمج الـ ٣٢٥ مل دلوقتي. اختار ٣٢٥ مل عشان تشوفه على ترابيزتك. |
| `ar.thing.sofa` | Sofa: 200 cm wide | الكنبة: عرض ٢٠٠ سم |
| `ar.thing.sofaBack` | Back: 85 cm high | الضهر: ارتفاع ٨٥ سم |
| `ar.thing.seat` | Seat: 45 cm high | القعدة: ارتفاع ٤٥ سم |
| `ar.thing.sideTable` | Side table: 50 cm high | الترابيزة: ارتفاع ٥٠ سم |
| `ar.thing.switch` | Light switch: 120 cm up | مفتاح النور: على ارتفاع ١٢٠ سم |
| `ar.thing.ceiling` | 270 cm | ٢٧٠ سم |
| `ar.thing.bed` | Bed: 160 cm wide | السرير: عرض ١٦٠ سم |
| `ar.thing.headboard` | Headboard: 110 cm high | ضهر السرير: ارتفاع ١١٠ سم |
| `ar.thing.mattress` | Mattress: 55 cm high | المرتبة: ارتفاع ٥٥ سم |
| `ar.thing.bedside` | Bedside table: 55 cm high | الكومودينو: ارتفاع ٥٥ سم |
| `ar.thing.lamp` | Lamp: 40 cm tall | الأباجورة: طولها ٤٠ سم |
| `ar.thing.tile` | Floor tile: 60 × 60 cm | البلاطة: ٦٠ × ٦٠ سم |
| `ar.thing.slippers` | Slippers: 28 cm long | الشبشب: طوله ٢٨ سم |
| `ar.thing.can` | 330 ml can: 6.6 cm wide, 11.5 cm tall | كانز ٣٣٠ مل: عرض ٦٫٦، طول ١١٫٥ سم |
| `ar.thing.pencil` | Pencil: 17.5 cm long | قلم رصاص: طوله ١٧٫٥ سم |

Notes on the words:
- **The size words** (the size pill in the camera view, `ar.sizeNow`): the product's own size label, then for the canvases `ar.depth` and for the panel `ar.thick`, joined by a comma: «٤٠ × ٦٠ سم، عمق ٤ سم» (`v9`). Poster: the picture's size only («٤٥ × ٦٠ سم»). Mat: «٦٥ × ١١٥ سم». Mug: `ar.size.mug325`. In the caption `{size}` is the dimensions only («٣٠ × ٤٠ سم»; «٣٢٥ مل» for the mug) and `{product}` is the product's own name.
- **The mug's English chip** reads “11 oz (325 ml)” (the catalogue's label, `src/products.js:303`) while the size pill and the caption say “325 ml”: both are the product's own words; nothing to change.
- **Customers read «بتتعمل مخصوص ليك» / “made just for you”** here (ruling 1): «بينتج» stays in the five texts of #246 only.
- `ar.colourNote` in English uses “…” round the tab's name (the spec's table showed «…» there; the writing guide forbids that in English). `ar.colourNote.short` is ours, for the product page only ("Our readings" 1, part 1): the first two sentences of the approved line.
- The four caption keys replace the spec's one key with `{thing}` and `{thingSize}`: same words, whole sentences, so no gender is built in code.
- Three dots are the one character “…”.

**Reused, unchanged** (`public/js/i18n.js`): `net.retry` `:368` «جرّب تاني»; `msg.network` `:363`; `captcha.noLoad` `:364`; `share.copy` `:830` «نسخ الرابط»; `share.copied` `:831` «الرابط اتنسخ»; `share.creating` `:835` «بنعمل الرابط…»; `msg.addFirst` `:966`; `bar.close` `:997`; `design.size` `:736`; `design.color` `:735`; `pv.3d` `:1196`; `pv.proof` `:1219`; `pv.proof.make` `:1232`; `pv.download` `:1220`; `pv.spin` `:1221`; `pv.drag` `:1222`; `pv.zoomHover` `:1225`; `pv.zoomTap` `:1226`; `pv.no3d` `:1228`. From the server (`src/i18n.js`): `captchaFailed` `:78`, `tooFast` `:197`, `tooManyWait` `:234`, `shareEmpty` `:200`, `badImage` `:30`, `uploadTooLarge` `:34`, `badOption` `:301`. No `ar.*` key exists today.

## Parts and tokens

From `ds-check.md` and `ds-consistency.md`. No new colour and no new size: four new combinations of what the site already has, to be added to `design-system.md` as "proposed (task 2026-12-05-view-in-your-room)".

- **Where the new look lives (ruling 30 c):** everything new stays inside the window. The three new names `--room-wall`, `--scrim-cam` and `--amber-on-dark` are set on the window's own selector `.pv-modal` (`styles.css:548`), **not in `:root`**; the neutral note is `.pv-modal .notice.is-neutral`; the progress bar is the window's own rule. So the «editor» chat edits no shared block for the look, and needs no wiring for it. The camera layer and the room drawing must sit inside `.pv-modal` so the names reach them. If the main chat later wants any of these site-wide, that is theirs.

- **N1, the camera layer** (only this may sit on the camera picture): pills and the size bar on `rgba(22,24,29,.82)` (the value of `.stage-hint`, `styles.css:198`; proposed name `--scrim-cam`, set on `.pv-modal`), white 14 px 700; text pills radius 12, the one-line size pill fully round (radius 12 when it wraps to two lines), max width `calc(100% - 128px)` so it clears the «✕»; «✕» 44 px round on the same dark; the "lost" pill with a 4 px `#ffd27a` inline-start border (proposed `--amber-on-dark`, set on `.pv-modal`; the toast's action colour, `:153`) and «⚠» first; chips white with ink text, the chosen one ink with a 2 px white ring; everything placed with `env(safe-area-inset-*)`, never over the piece's middle. Never the accent on the dark (2.01:1). White on the dark is at least 10:1 over any picture; never let the dark go below .72.
- **N2, the label pill:** white at .94, 12 px 700, `--ink-2` (7.9:1), for size-line labels and the labels of known-size things. The customer's own piece label may be accent text, only on a white pill.
- **N3, the room drawing:** tokens only: wall `--room-wall` (= `--tone-warn-note`; set on `.pv-modal`), floor `--line`, furniture `--tone-neutral-bg` with a 2 px `--ink-3` outline, soft parts `--card`, rulers and lines `--ink-2`; ruler numbers plain 12 px 700 `--ink-2` on the wall. On the cream wall: `--ink-2` 7.52:1, `--ink-3` 5.05:1. Never grey text on the floor band.
- **N4, the progress bar:** the window copies the values of the photo page's bar (`public/css/photos.css:121-122`) into a rule of its own inside `.pv-modal`; `photos.css` is left alone: 10 px, round, fill accent, width `min(240px, 70%)`; on the loading veil the empty track is `var(--line)` with a 1 px inner edge.
- **`.pv-modal .notice.is-neutral`** (proposed; inside the window only, because `.notice` is site-wide, `styles.css:279`): the strip of E7: `--tone-neutral-bg`, `--tone-neutral-ink`, 1 px `--line` border. Pink `.notice` stays for errors only.
- Reused as they are: `.btn`, `.btn-primary`, `.btn-sm`, `.btn-block`, `.chip`, `.swatch`, `.side-tab`, `.check`, `.muted.small`, `.share-dialog`, `.share-link-row`, `.card`, `.spinner-sm`, `POD.toast`.
- One primary button per decision: the camera / room button in the window (plain on `/product`), «اطلبه بالمقاس ده» in the `/product` window, «اعمل الكود» in the code card, the copy button in the sheet, «جرّب تاني» on an error. On the `/design` and `/product` pages the new button is plain.
- A busy button is never dimmed: full colour, spinner, label, `aria-busy="true"`, no taps.
- Logical properties only (no `left` / `right`). Light theme only. Computer sizes inside the window are today's (measured table in `notes-A.md`, S6).

## Accessibility the build must meet

- 44 px touch targets on phones for everything in the window, the sheet and the camera layer (E1 point 8).
- The progress bar has `role="progressbar"` and `aria-valuenow`; the code has `role="img"` and is named by the card's title; «✕» is named `bar.close`; chips say which is chosen (`aria-pressed`), as on `/design`.
- The sheet: focus to its title on open, back to the opener on close; Escape and Back close it. Errors in the card and the sheet have `role="alert"`.
- Size lines are also said in words (the size pill, the caption): no size is told by a line alone. "Lost" is told by words and «⚠», not by colour.
- Reduced motion: the moving-phone icon is still, the bar does not animate, labels do not fade.
- No sideways scroll at 360 px; text never under 13 px (12 px 700 only inside label pills).
- Arabic and English: digits, order and mirroring as in the pictures (every Arabic picture has an English or computer twin).

## Test list, with the hardest cases per phone family

Real phones are needed: none of the camera view can be proved on a computer. Tests and screenshots use the site's own sample designs only: never Marvel or any other licensed art, never a customer's design or name. Our test tolerance (say on #323 if phones cannot meet it): with a tape on the wall next to the placed piece, within 2 cm for pieces up to 60 cm and 3 cm above that.

**Every phone and computer**
- All six products, every size, Arabic and English, 360 px and 1366 px; Arabic digits; no sideways scroll.
- The piece's file: its own box equals the real-size table ("The six pilot products", part 1) to the millimetre, for every size.
- A product outside the six, and the products that share the builders (mouse pad, coasters, magic mug, tumbler; and the engraved frame, which shares the laser builder with the panel): exactly as today.
- Poster 30 × 40 and 45 × 60 really differ in the 3D view, the room and the camera.
- The mat: no choices row anywhere. The mug: 440 ml in every place (button, line, 3D, room, camera bar).
- A sold-out size and a sold-out colour.
- A size change in the window changes the page's size and price (editor and `/design`); on `/product` it changes «اطلبه بالمقاس ده»'s link only.
- «حفظ الصورة»: the 3D with lines on and off; each room (labels keep their font).
- Back: camera, then window, then page: one step each. Escape on a computer: the sheet first, then the window.
- Reduced motion; a screen reader reads the bar, the code's name and the errors.
- The switch off: nothing shows on any of the three pages.

**Android, Chrome, a phone that can (a mid-range phone, and the cheapest one that reports it can)**
- The hardest wall: plain white, evening light. `ar.hard` after 15 seconds, then a frame or a switch helps.
- The largest pieces (60 × 120, 60 × 90, 90 × 60): she must stand back; the piece is not cut by our layer.
- Change 30 × 45 → 60 × 90 → 40 × 60 inside the camera: the piece, the size pill and (after leaving) the page's price all follow.
- Lose the wall and find it again; the phone turned on its side; a phone call in the middle; switching apps and back.
- The camera refused once, then allowed; refused for good.
- Slow mobile data: the bar moves; cancel in the middle leaves no error. Aeroplane mode at the tap.
- The mat on a patterned carpet and on shiny tiles; the mug on a glass or glossy table.
- A design with a large photo, and one with small Arabic text: sharp at arm's length.
- With today's `camera=()` header, and after any change to it (M2, part 3).

**Android that cannot** (no camera feature; Huawei without Google; Samsung Internet, Firefox)
- The button reads «شوفه في أوضة» from the first paint: never the camera name, not even for a moment.
- `ar.noAr` shows; the room at 360 with the smallest piece (30 × 40) and the largest.

**iPhone** (Safari and Chrome; the oldest iPhone you support and a new one)
- Apple's file with her own design: the print is as sharp as in our 3D view; Arabic text unbroken; the mug's print the right way round; the panel's letters stand off the board.
- The piece lands on a wall (not only on the floor) at the right size, for all four wall pieces.
- Pinching does not resize.
- Coming back: the strip is there; change the size, «بصّ تاني»: the new size is the one shown.
- Apple's screen in an Arabic phone and an English phone (it is Apple's: we only check ours is right behind it).

**Inside apps**
- Instagram and Facebook on iPhone: the sheet, always (never Apple's screen, even though the phone says it can).
- TikTok; Instagram on Android; the Google app on iPhone.
- «نسخ الرابط» where the app blocks copying: the link is shown, selected.
- The editor as a guest: «انسخ رابط تصميمك» with the robot check inside the app's browser (if it cannot load: `captcha.noLoad`).
- The copied link opened in Safari / Chrome: the same piece, size and colour, the window open.

**Computer**
- Each code read from the screen by a cheap phone at arm's length; the longest link (the panel, English).
- The editor: «اعمل الكود» as a guest and signed in; the 11th in a minute (`tooFast`); a design with a very large photo; an empty design (`msg.addFirst`); the design changed after the code was made (back to «اعمل الكود»).
- The scanned phone: can show the camera view / cannot / inside an app.
- While the site is open to invited people only, a phone that is not invited gets the closed page: expected before launch; test with an invited phone.

## Questions for the «editor» chat

- **E-Q1.** The window's interface (E12) and the marker's name: post them on #323.
- **E-Q2.** Where the `ar.*` words live: your own file loaded by the three pages (our advice), or `// ed:` in `public/js/i18n.js`?
- **E-Q3.** Can the code and the copied link carry the size and colour without a new save (E11 point 6)?
- **E-Q4.** "Open technical points" 2 to 14 (part 1): tell us which change what she sees. Anything she would see differently from the pictures comes back to us as a picture first.
