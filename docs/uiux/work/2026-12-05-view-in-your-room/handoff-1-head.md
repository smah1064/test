Build notes for #323, part 1 of 3: the head and what both chats share

Part 2 (`handoff-2-editor.md`) is for the «editor» chat: Part E with the states, the words, the parts and the tests. Part 3 (`handoff-3-main.md`) is for the main chat: Part M. Steps E1 to E13 are in part 2 and steps M1 to M8 in part 3; the shared tables ("States, screen by screen", "Words", "Parts and tokens", "Accessibility the build must meet", "Test list, with the hardest cases per phone family") are in part 2, once.

**Management's OK to send:** given on 5 Dec 2026, 19:56 Cairo time. Asked "Send the view-in-your-room notes?" (question 4 of 7), his words: "1 to 7 do all the recommended".

# Approved design for #323: «شوفه في مكانك» / “View in your room” for the six pilot products (Management's yes, 5 Dec 2026)

**Addressed to two chats.** **Part E** is for the «editor» chat (second Claude account). **Part M** is for the main chat. Management's rule of 5 Dec 2026, his words: "I want any features regarding the editor to be coded with the 2nd claude account new chat named "editor", as always when it is introduced, it will be designed first with the 3rd account." The live preview window is the editor's own (`public/js/preview.js`, `public/js/preview3d.js`; `docs/handoff/editor.md`), and the ready-design page and the product page open that same window, so most of this build is Part E. Changes the editor needs in a shared file go as `// ed:` wiring in a commit titled "Wiring (main chat to review): …"; everything goes live through a `[MERGE]` issue, as that brief says.

**Approved by Management:** "A. Yes for all and make the sample photo room" (5 Dec 2026, 19:02 Cairo), in answer to cards V1 to V4 (`docs/uiux/work/2026-12-05-view-in-your-room/sheets/`, 33 pages; their text is `cards.md`), each with our recommendation. The question put to him: "V1, V2, V4 yes or no; V3 a, b or c", recommended "Yes to all three; b for V3".

| Card | Management's decision | What it means for the build |
|---|---|---|
| V1 | Yes: two names for the button | «شوفه في مكانك» / “View in your room” where the phone can show the piece through its camera; «شوفه في أوضة» / “See it in a room” everywhere else |
| V2 | Yes: change the size inside the camera view on Android | Size buttons inside the camera view (Android with Chrome only); other choices one tap out |
| V3 | **b**: the drawn rooms with the warmer cream wall | Build the drawn rooms with the cream wall. **"b now, c later" stays open:** c (photo rooms) is **not approved** |
| V4 | Yes: the editor's code and «انسخ رابط تصميمك» save a private link, like «مشاركة» | A second way into today's «مشاركة» link; «مشاركة» itself unchanged |
| "make the sample photo room" | One sample picture approved (the living room, up to three tries, up to 36 credits, that batch only) | **Nothing to build.** It was made for him to look at (`photo-room-sample.md`, 1 try, 12 credits). See "What his yes does not cover" (part 1) |

**Three more answers, the same evening (5 Dec 2026, 19:56 Cairo).** Asked with our recommendation for each, his words: "1 to 7 do all the recommended". (1) **The button on the product page on a computer goes under the two choices** («صمّم من الصفر», «اختار تصميم جاهز»), where it is seen at once (`img/v1-alt-ar-1366.png`, `img/v1-alt-en-1366.png`); phones stay as he approved, under the small photos. (2) **Built switched off at first: yes.** It stays hidden from customers until it passes the tests on real phones; he says when it goes live. (3) **Send the build notes: yes.**

His earlier words on #323, which this design answers: "1. Yes build it in house , but need it to be best quality and rich. 2.keep the 6 pilot products for now, will add more later. 3. Yes" and "Yes include all 5" (the five rich items: size lines, change and look again, a room for every phone, the code for computers, the product page).

**Task:** 2026-12-05-view-in-your-room · branch `uiux/design-work` · folder `docs/uiux/work/2026-12-05-view-in-your-room/` (pictures `img/`, the sheet he read `sheets/`, the drawing code `mock/`). Order of authority: `handoff.md` and its three parts > `cards.md` (as he read it) > `owner-answers.md` > `rulings.md` (1 to 30) > `ux-spec.md` section 12, then 11, then 1 to 10 > `qa-verdict.md` > `ds-consistency.md` > `ds-check.md` > `notes-A.md`, `notes-B.md` (in each, the latest "Fixes after…" section wins) > `mock/`. Where a picture and these notes differ, see "Pictures that differ from these notes" (part 1).

**What changes for whom.** A customer deciding on a wall piece, a prayer mat or a mug can see it at its real size before paying in advance for a piece made only for her: through her phone's camera where the phone can do it, and in a drawn room at true scale on every other phone and on computers. She can change the size and look again, and a computer shows a code that opens the same piece on her phone. Nothing changes for staff, the dashboard, the cart, checkout, prices or emails.

**QA verdict:** pass with fixes (`qa-verdict.md`); every must-fix and should-fix item was done and re-confirmed (the verdict's own M1 to M8, S1 to S12 and R1 to R4, ruling 28; those are not the steps M1 to M8 of Part M, part 3).

## The six pilot products

Only these six. Every other product: no button, no «في أوضة» tab, nothing changes. Keep the list and everything in this table as **data** (one place), so a product is added later by data plus its approved picture, never by a new code path.

| Product (`src/products.js`) | Sizes (id: label) | Choices shown in the window | Stands on | Room(s) | 3D builder today (`preview3d.js`) |
|---|---|---|---|---|---|
| `poster` «بوستر بإطار» / Framed Poster (`:336-366`) | `30x40`: 30 × 40 cm · `45x60`: 45 × 60 cm (+250) | size; frame colour (black, white, oak, walnut) | wall | «الصالة», «أوضة النوم» | `buildFrame` `:278-298` |
| `canvas` «لوحة كانفاس (طولية)» / Canvas Print (portrait) (`:1368-1381`) | `30x45` · `40x60` (+300) · `60x90` (+900) | size; edges (image wrap, mirror, white, black: `CANVAS_EDGES` `:1349-1354`) | wall | «الصالة», «أوضة النوم» | `buildCanvas` `:661` |
| `canvaswide` «لوحة كانفاس (عرضية)» / Canvas Print (landscape) (`:1383-1396`) | `30x45`: **45 × 30** · `40x60`: **60 × 40** · `60x90`: **90 × 60** (the ids keep the portrait order; the labels are the truth) | size; edges | wall | «الصالة», «أوضة النوم» | `buildCanvas` |
| `calligraphypanel` «لوحة كاليجرافي طولية خشب» / Tall Calligraphy Wall Panel (`:2962-2985`) | `40x80` · `60x120` (+1200) | size; board + letters (four pairs; label «اللوح + الكتابة» from `colorLabel`) | wall | «الصالة», «أوضة النوم» | `buildLaser` `:2967` |
| `prayermat` «سجادة صلاة باسمك» / Personalised Prayer Mat (`:840-856`) | `65x115` only | none (one size, one colour): **no choices row** | floor | «ركن الصلاة» | `buildPad` `:300-310` |
| `mug` «مج سيراميك» / Ceramic Mug (`:295-307`) | `11oz`: «325 مل» / “11 oz (325 ml)” · `15oz`: «440 مل» / “15 oz (440 ml)” (+60) | size (white only) | table | «المكتب» | `buildMug` `:191` |

Real sizes the model and the room must show (cm):

| Piece | Width × height × depth |
|---|---|
| `poster` | the **picture** is 30 × 40 or 45 × 60. The frame's outside size and depth are **not measured** (see "Three numbers to measure with a tape before the build", part 1) |
| `canvas` | 30 × 45, 40 × 60, 60 × 90; 4 cm deep (`CANVAS_DEPTH_IN`, `src/products.js:3580`) |
| `canvaswide` | 45 × 30, 60 × 40, 90 × 60; 4 cm deep |
| `calligraphypanel` | 40 × 80, 60 × 120; 1.8 cm thick (`depthIn: 0.71`, `:3697`) |
| `prayermat` | 65 × 115; 0.8 cm thick (`depthIn: 0.3`, `:3634`) |
| `mug`, 325 ml | body 8.3 wide, 9.7 tall, without the handle (`diameterIn: 3.25, heightIn: 3.8`, `:3603`) |
| `mug`, 440 ml | **not measured** (see "Three numbers to measure with a tape before the build", part 1) |

## Which phone gets what

One button, two names, never a promise the phone can't keep. Library facts in this table were checked on 5 Dec 2026 against the current documentation by the Research chat (their report on #323) and by us for `ux-spec.md` section 7; they are marked [R] and [S]. Anything else about a library or a browser in these notes is listed under "Open technical points" (part 1) and is **to confirm against current documentation by the builder (Context7)**: we could not reach Context7 while writing this.

| Where she is | The button reads | What it opens |
|---|---|---|
| Android phone, Chrome, a phone that can do it (ARCore) | «شوفه في مكانك» | The camera view inside our page, with our own hints and buttons over it (WebXR; ours can show only here [S]) |
| iPhone, Safari or Chrome | «شوفه في مكانك» | Apple's own camera screen (AR Quick Look). Nothing of ours can show inside it [S] |
| Android in any other browser; Android without the camera feature; Huawei without Google | «شوفه في أوضة» | The tab «في أوضة» with the line `ar.noAr` |
| Inside Instagram, Facebook or TikTok (any phone), or the Google app on iPhone | «شوفه في مكانك» | A sheet: open in Safari / Chrome, copy the link, or «شوفه في أوضة» |
| A computer | «شوفه في أوضة» | The tab «في أوضة» with the code to scan |
| The 440 ml mug chosen, on any phone (until it is measured) | «شوفه في أوضة» + the line `ar.mug440cam` | The tab «في أوضة» with the line `ar.mug440` |
| A phone with no 3D at all (`pv.no3d`) | «شوفه في أوضة» | The room still works (`v18`) |

Rules behind the table:
- **Instagram and Facebook on iPhone break the camera view while the phone reports that it works** (WebKit bug 240117 [R]). So the in-app check comes first, before the phone is asked whether it can.
- **Android never falls back to Google's own viewer (Scene Viewer):** it downloads the model again and loses her design [S]. Where the in-page camera view cannot open, she gets the room.
- **Pinching to resize is off on purpose** in every camera view (`ar-scale="fixed"` [S]): it would no longer be the real size.
- **The name is decided once per page view, before the button shows.** Keep the button's place so the page does not jump. If the check has not answered after 1 second, show «شوفه في أوضة» and keep that name until the next page view (our reading: a name must not change under her finger).
- Nothing new loads with the page except this small check. The library and the model are loaded when she taps.

## Who builds what

| Part | Who | Files |
|---|---|---|
| Everything inside the window, on all three pages: the button in the footer, loading, the camera view and its layer, the strips, the errors, size lines, the choices row, the tab «في أوضة» and the rooms, the colour note, the code panel, the in-app sheet | **«editor» chat** | `public/js/preview.js`, `public/js/preview3d.js`, its own new modules, the window's part of `public/css/styles.css` (the new colours, the neutral note and the progress bar are all set inside the window's own selector `.pv-modal`: no shared block is edited, ruling 30 c), `public/editor.html` |
| The 3D models at their real size, and the piece's file for the camera | **«editor» chat** | `public/js/preview3d.js` (#323 said "the main chat fixes" the poster's size: that file is now the editor's) |
| The editor: passing the size to the window; «اعمل الكود»; «انسخ رابط تصميمك»; opening the window from a scanned code | **«editor» chat** | `public/js/editor.js` |
| The words (`ar.*`) | **«editor» chat** writes them; where they live is question E-Q2 (part 2) | an editor-owned file, or `// ed:` in `public/js/i18n.js` |
| The camera library stored on the site; the page's security rules; the camera permission | **main chat** | `public/vendor/`, `src/security.js` |
| `/design`: the second button, the sub-line, feeding the window, the link | **main chat** | `public/design.html`, `public/js/design.js`, page CSS |
| `/product`: the button, the window for the first time, the design used, «اطلبه بالمقاس ده» | **main chat** | `public/product.html`, `public/js/product.js`, page CSS |
| The private link on the server | **main chat** (nothing new is needed if today's route is reused as designed: M5, part 3) | `src/app.js` |
| The switch that keeps it off until it is tested on real phones | **main chat** (M7, part 3; Management's yes, 5 Dec 2026, 19:56) | `src/app.js` |
| Measuring the poster's frame and the 440 ml mug | Management / staff | a tape measure |

Suggested order, so nobody waits (steps E1 to E13 are Part E, in part 2; steps M1 to M8 are Part M, in part 3): (1) main: M1, M2 and M7 (the library, the security rules, the camera test, the switch); (2) editor: E1 to E3 and E8 to E11 (the window's new parts, real size, the sheet, the rooms, the code, the private link: nothing in them needs the library); (3) editor: E4 to E7 (loading, the two camera views, coming back, errors); (4) main: M3 and M4 once the editor chat has posted the window's interface (E12) on #323.

## What his yes also covers

From the cards as he read them (`cards.md`, "Your yes also covers"):
- **iPhone:** nothing of ours inside Apple's own camera screen. She picks the size and colour before she opens it and changes them after she comes back; the phone does not tell us when she closed it, so the "when you're done" line is already there.
- **Android:** the camera view works in Chrome only for now; other browsers get the room. Phones without the camera feature and Huawei without Google get the room.
- **Instagram and Facebook on iPhone** always get the "open in Safari" sheet.
- **Size lines** on the 3D view, on by default, with the tick «خطوط المقاس»; «حفظ الصورة» saves what is shown.
- **The colour note** under the 3D view and the room.
- **Choosing a size or colour in the window changes the page's choice and price.**
- **The product page** uses its own main photo's design, its first size and that photo's colour.
- **«بتتعمل مخصوص ليك»** / "made just for you".
- **The camera on the shop pages is tested on a real phone before it goes live.**
- **The poster's frame:** "real size" is the picture's size; the frame is drawn at a width nobody has measured yet.
- **Pinching to resize is off on purpose.** On iPhone she always changes the size in our window and taps «بصّ تاني».
- **"Look again" shows:** size and frame colour (poster), size and edges (canvases), size and board (panel), size (mug); the mat shows no choices. No canvas depth choice.
- **On returning, the colour note hides** while the "back" line shows.
- **a and b are drawings on purpose**, exact and free; neither is a photo of her home.
- **Furniture sizes are common standard sizes.**
- **How high pieces hang:** centred over the sofa or the bed, the piece's middle at about 150 cm from the floor, never less than 25 cm above the sofa's back or the headboard.
- **Size lines stay on the piece in the room; a size or colour change redraws the room at once.**
- **On a phone the drawing keeps a fixed height** so a small poster stays readable; the words and choices scroll under it.
- **Two sizes need a tape measure before the build** (his card's words; with the frame's depth they are three numbers: "Three numbers to measure with a tape before the build", part 1).
- **The private link works like «مشاركة»:** only someone with the link can open it; a guest gets the same robot check; too fast or a failed check shows today's messages; the phone opens the same piece, size and colour, and a phone that can't show the camera view shows the room.

## What his yes does not cover

- **Photo rooms (V3 c): not approved.** He chose b. One sample picture of a living room was approved and made for him to look at (`photo-room-sample.md`: one try, 12 credits), and laid out next to the drawn room (`v14-photo-*`, `v14-compare-ar-360`). It is not a design to build, and its proposed words (`ar.roomNotePhoto`) are not approved. "b now, c later" stays open: if he later approves c and its credits, photos would replace only the drawn background, with the drawing kept as the fallback. Build nothing for that now beyond keeping the room's background a separate layer.
- **3D rooms.**
- **Clothing and every product outside the six** (later, as he said; each with its picture).
- **Changing colour inside the camera view** (one tap out).
- **Codes on phones** (a phone opens the button directly).
- **Anything of ours inside Apple's screen.**
- **A choice of canvas depth** (there is none: always 4 cm).
- **A dashboard control, a help text, an email:** none designed.
- **Not drawn, told to him as such:** Apple's own screen; a real camera picture; the mug placed on a table in the camera view; the three messages `ar.camera`, `ar.prepFailed` and no internet (they use the camera-error layout); the real-looking materials and the sharpest print (E3 point 4, part 2).

## Three numbers to measure with a tape before the build

Two things, three numbers: the poster frame's outside size, the poster frame's depth, and the 440 ml mug. Management was told once about the two things (ruling 8, card V3); the frame's depth was added by ruling 29 f. Nobody has measured them; do not invent centimetres.

| Not measured | Until it is measured, the build shows | When the number arrives |
|---|---|---|
| **1. The poster frame's outside size** (the frame's width round the picture) and **2. the poster frame's depth** from the wall (added by ruling 29 f: today's depth is a placeholder too) | "Real size" is the **picture's** size everywhere: the size lines, the size pill and the caption say 30 × 40 or 45 × 60. The frame is a band of about 2 cm with no label, in the 3D view, the camera view and the room | Enter it as data: the frame is drawn at its true width and depth. Whether the outside size is then also said in words is a wording change: ask us |
| **3. The 440 ml mug** (body width, height without the handle) | The camera view is for the 325 ml mug only: with 440 ml chosen the button reads «شوفه في أوضة» with `ar.mug440cam`; the 3D tab shows the mug with no size lines and no tick; the desk draws the 325 ml mug with `ar.mug440`; the camera's size bar shows 325 ml only | Enter it as data: the 440 ml mug is drawn, captioned and shown in the camera like the 325 ml one, and `ar.mug440`, `ar.mug440cam` are no longer shown |

## Pictures

All in `img/`, PNG, scale 2. Phones 360 wide, computers 1366. (`cards.md` names them `.webp`: the files are `.png`.) The sheet he read is `sheets/card-00.png` to `sheets/notes-a.png`.

| File | Shows |
|---|---|
| `v1-ar-360` | BEFORE: the editor's window, 3D tab, poster |
| `v1-alt-ar-1366`, `v1-alt-en-1366` | AFTER, **the pictures to build:** `/product` on a computer, the poster: «شوفه في أوضة» / “See it in a room” in the text column, under the two choices, no sub-line (Management's pick, 5 Dec 2026, 19:56) |
| `v1-ar-1366`, `v1-en-1366` | **Not chosen for the computer: do not build.** The same button under the small photos (shown scrolled to the button). `v1-1366-compare-ar` is the side-by-side he was shown |
| `v2-ar-1366` | BEFORE: `/design`, poster |
| `v3-ar-360` | BEFORE: `/product`, canvas |
| `v4-ar-360`, `v4-en-360`, `v4-ar-1366`, `v4-en-1366` | The 3D tab: size lines, tick, button, colour note, choices |
| `v4-tabs7-ar-360` | Seven tabs wrapped at 360 |
| `v4-mug440-ar-360`, `v4-mug440-en-360` | 440 ml chosen: «شوفه في أوضة» and its line |
| `v5-ar-360` | Getting the piece ready, 40% |
| `v6-ar-360`, `v7-ar-360`, `v8-en-360` | Camera stand-in: the hint for wall, floor, table |
| `v9-ar-360`, `v9-en-360` | Camera stand-in: placed, size pill, size buttons |
| `v10a-ar-360`, `v10b-ar-360` | Wall lost; no wall after 15 seconds |
| `v11-ar-360` | The camera didn't open |
| `v12-ar-360`, `v12-en-360`, `v12-scrolled-ar-360` | Back from the camera: strip, «بصّ تاني», choices |
| `v13-ar-360` | iPhone: our window with the strip |
| `v14-warm-ar-360` (+ `-whole`) | **The approved room (b): cream wall** |
| `v14-ar-360`, `v14-en-360`, `v14b-ar-360`, `v14c-ar-360` (+ `-whole`) | Living room, grey wall (option a): poster 30 × 40, canvas 60 × 90, landscape 90 × 60 |
| `v15-ar-360`, `v15-en-360` (+ `-whole`) | Bedroom, panel 60 × 120 |
| `v16-ar-360`, `v16-en-360` (+ `-whole`) | Prayer corner, the mat, no choices row |
| `v17-ar-360`, `v17-en-360`, `v17b-ar-360` (+ `-whole`) | Desk: 325 ml; 440 ml chosen |
| `v18-ar-360` (+ `-whole`) | A phone with no 3D: the room works |
| `v19-ar-360` | The sheet on `/design`, iPhone words |
| `v20-ar-360`, `v20-en-360` | The sheet over the editor's window, Android words, «انسخ رابط تصميمك» |
| `v21-ar-1366`, `v21-en-1366` | `/design` on a computer: room and code |
| `v22a-ar-1366`, `v22b-ar-1366`, `v22c-ar-1366` | The editor's code: «اعمل الكود», making, too many tries |
| `v23-ar-360`, `v23-en-360`, `v23-ar-1366`, `v23-en-1366` | `/design`: the two buttons |
| `v24-ar-360`, `v24-en-360` | `/product`: the button under the small photos |
| `v25-ar-360`, `v25-en-360`, `v25-ar-1366`, `v25-en-1366` | `/product`: the window, «اطلبه بالمقاس ده» |
| `v26-ar-1366`, `v26-en-1366` | `/product` on a computer: room and code |

**Pictures that differ from these notes (build what the notes say):**
1. Every room picture except `v14-warm` shows the grey wall. He chose the cream wall for all rooms.
2. `v4`: the 3D size lines run round the frame's outer edge. Build them on the picture's edges (E3, part 2).
3. The camera pictures are drawn stand-ins; the codes point to a test copy; `v4-tabs7` un-hides tabs.
4. `v25`, `v26`: the colour note names «ألوان الطباعة», a tab the product page's window does not have ("Our readings" 1, part 1).
5. `v1-ar-1366`, `v1-en-1366` show the computer's button under the small photos: **not chosen for the computer.** He picked the place under the two choices (`v1-alt-ar-1366`, `v1-alt-en-1366`). `v1-1366-compare-ar` only sets the two side by side.
6. `v14-photo-ar-360`, `v14-photo-en-360` (+ `-whole`), `v14-compare-ar-360` and `img/photo-room/living-sample-try1.jpg` are the **sample of option c, made for him to look at only. Do not build from them.**

## Our readings (not on the cards)

Things the cards did not say, or that today's code made us settle. **They are ours, not Management's, except 8 and 14,** which were put to Management and answered on 5 Dec 2026 at 19:56 (ruling 30 f). Six others were put to the chief of staff and ruled the same day (`rulings.md`, ruling 29, a to f): each is marked in the list. The rest are small build readings. Tell us on #323 if any is wrong.

1. **The colour note on the product page.** That window has only «ثلاثي الأبعاد» and «في أوضة», so "check them in «ألوان الطباعة»" would point to a tab that is not there. There the note is its first two sentences only: «ده بيوريك المقاس والمكان. النور بيغيّر الألوان.» / "This shows the size and the place. Light changes colours." (`ar.colourNote.short`). The full line shows on `/design` and in the editor. `v25` and `v26` show the full line. No tab is added to that window. *Ruled by the chief of staff, ruling 29 a.*
2. **The button's name is decided once per page view** (1 second at most, then «شوفه في أوضة»). *Ruled by the chief of staff, ruling 29 d.*
3. **`ar.hard` is for the four wall pieces.** Its words are about walls; for the mat and the mug the moving hint stays. *Ruled by the chief of staff, ruling 29 c.*
4. **`ar.placed` shows until she has moved the piece once.** *Ruled by the chief of staff, ruling 29 d.* The "back" strip stays until she taps «بصّ تاني», changes tab or closes the window (a build reading, not ruled).
5. **Thirty seconds with nothing arriving** counts as "could not get your piece ready". *Ruled by the chief of staff, ruling 29 d.*
6. **The product page's sample design** is one fixed design per pilot product, kept as data, falling back to the first design in the page's ready grid (M4 point 5, part 3): "its own main photo's design" does not resolve for three of the six products in today's catalogue. *Ruled by the chief of staff, ruling 29 b.*
7. **A link from a code or the sheet opens the window by itself**, never the camera; one marker name on the three pages.
8. **`/product` on a computer.** **Management's pick (5 Dec 2026, 19:56 Cairo; his words "1 to 7 do all the recommended"): under the two choices.** Drawn in both places (ruling 30 a) and put to him (rulings 30 e and 30 f). It is the computer's view of the button he approved on a phone in card V1: the same plain white button with the cube, 44 px high, the full width of its column, with no sub-line (the spec gives the sub-line to phones only). On a computer its words are «شوفه في أوضة» / “See it in a room” (card V1 step 8: a computer has no camera view); «شوفه في مكانك» never shows on a computer. Its place: **in the text column, 12 px under the two choices** «صمّم من الصفر» and «اختار تصميم جاهز» (`img/v1-alt-ar-1366.png`, `img/v1-alt-en-1366.png`), where it is in the first view of a 1366 × 768 screen (551 to 595 px in Arabic, 526 to 570 px in English). Phones keep the place under the small photos (`v24`). Which width counts as a computer is a build reading: we take the page's own two-column rule (wider than 760 px, `public/css/styles.css:945-946`).
9. **The editor's code is made again when the design, size or colour changed.** *Ruled by the chief of staff, ruling 29 d.*
10. **Other answers of the share route** are shown in the server's own words.
11. **`ar.noAr` shows only on a phone that cannot open the camera view**, not on computers and not for the 440 ml mug. *Ruled by the chief of staff, ruling 29 d.*
12. **The poster's size lines sit on the picture's edges** (a build reading, not ruled). **The frame's depth joins the two tape measurements.** *Ruled by the chief of staff, ruling 29 f.*
13. **The scanned phone opens a copy** in the editor, with today's toast `share.loaded` under the window, and keeps it as a draft there, as «مشاركة»'s link does today. No new words.
14. **A switch, built off** (M7, part 3). **Management's yes (5 Dec 2026, 19:56 Cairo):** it stays hidden from customers until it passes the tests on real phones, and he says when it goes live. It was not on the cards: we recommended it and he was asked (rulings 30 b and 30 f), so it is no longer only our reading.
15. **A phone with no 3D** gets «شوفه في أوضة»: the piece's file for the camera is made from the 3D model, so without 3D there is no camera view. The spec says only that the room still works there. *Ruled by the chief of staff, ruling 29 d.*
16. **Key changes that keep the approved words:** four whole-sentence caption keys (`ar.roomCaption.living`, `.bedroom`, `.prayer`, `.desk`) in place of one key with `{thing}`; the new key `ar.size.mug325` for the mug's size words; “…” round the tab's name in the English `ar.colourNote`. *Ruled by the chief of staff, ruling 29 e.*

## Open technical points

Each is **to confirm against current documentation by the builder (Context7)** unless marked [R] (checked by the Research chat on 5 Dec) or [S] (checked for the spec on 5 Dec). We state none of the unmarked ones as fact.

1. **Does `Permissions-Policy: camera=()` stop the in-page camera view on Android?** Unknown [S]; a real-phone test (M2, part 3). Does the camera view need any other feature allowed in that header?
2. **The library and three.js.** 4.4.0 asks for three ^0.183; the site stores r160 [R]. Does the library's file carry its own copy (so two load side by side), or must the site's three.js move up? Moving it touches every 3D model on the site: a decision for the two chats, with the full test gate.
3. **Under `script-src 'self'` with no `eval` and no WebAssembly allowance** (on `/editor`, plus the robot check's own host): does the library, and anything it loads, run? Do its decoders need `wasm-unsafe-eval` (if so, the main chat decides)? What does it fetch from other sites by default, and can each be stored here or turned off?
4. **From our model to the camera.** The research's route: make a GLB in the browser from the three.js scene (three's `GLTFExporter`; r160 has it but the site does not store it [R]) and hand it to the library; on iPhone the library makes Apple's file itself when the button is pressed, from what is on screen [R]. Confirm it carries her design, the wrapped mug and the two-layer panel, and that a colour laid over a picture is kept (the research notes one case that is not [R]).
5. **Sharpness on iPhone:** three's own Apple-file exporter cuts pictures to 1024 px by default; the library's own setting has no limit by default [R]. Confirm which applies and what size is safe on older iPhones.
6. **Real size:** the camera views take 1 unit as 1 metre [R]; our models are in inches. Confirm the piece arrives at its real size in both camera views, and that `ar-scale="fixed"` stops resizing in both [R].
7. **Walls:** 4.4.0 fixed wall placement [R]. Confirm the wall setting works in Chrome's in-page view and in Apple's screen, for a piece that hangs (its back on the wall).
8. **Our layer over the camera:** only the in-page view on Android can show it [S]. Confirm how our buttons take taps without moving the piece, and how the size changes inside a running view [S says it can, in that view only].
9. **Events:** "placed", "lost / found" and "failed" exist for the in-page view only [S][R]; nothing tells us Apple's screen closed [S]. Confirm what "failed" covers (refused camera, unsupported phone, both?).
10. **Knowing the name before the button shows,** without loading the whole library with the page, and without trusting a phone that says yes wrongly (Instagram and Facebook on iPhone [R]). How each in-app browser is recognised.
11. **Starting the camera needs her tap** (we assume so): a scanned code can open the window, not the camera.
12. **Back on Android** ends the camera view first: confirm, and that it does not also fire the window's own Back step.
13. **A shadow under the piece** in the camera views, and whether ours must be left out of the file (E3, part 2).
14. **Memory on cheap phones:** the largest picture and file a low-end Android can open without the tab reloading.

## Not in these notes (comes to Management as a picture first)

- Photo rooms (c), if he asks for them after seeing the sample.
- The 440 ml mug in the camera view and the poster's true frame, once measured, if the words change.
- More products (clothing and the others).
- Anything a builder finds that changes what she sees.

**Checked before sending:** the cards are quoted from `cards.md` and his words from `owner-answers.md` and `source-issue-323.md`; every file:line in these notes was read on 5 Dec 2026 in the working tree, whose `src/` and `public/` equal the live branch `ccr-ca2b0d23-u6zfx5` at `61318fa5` (last change to them `231ff6aa`); the models' sizes were measured on a local copy of that code; every picture named exists in `img/`, the five `v1-…-1366` pictures included (checked on the design branch `uiux/design-work` when it stood at `c3dd0b7e`); library facts are marked [R] or [S] where they were checked on 5 Dec, and everything else about a library or a browser is listed under "Open technical points". Context7 could not be reached while writing these notes.
