# UX spec: «شوفه في مكانك» / “View in your room” (#323)

UX designer, 5 Dec 2026. Six pilot products: `poster`, `canvas`, `canvaswide`, `calligraphypanel` (wall), `prayermat` (floor), `mug` (table). Every other product: nothing changes.

## 1. Users, moments, entry places

**Who:** a customer on a phone (most), sometimes a computer, often arriving from Instagram, Facebook or TikTok. The doubt: “how big is this on my wall, and will it fit?” before paying in advance for a piece made only for them.

| Entry | Today | What is added |
|---|---|---|
| A. Editor, live-preview window, 3D tab | Window `#pv` (`public/editor.html:446-470`), tabs `:450-456`, footer `#pv-foot`: hint, «دوران تلقائي», «حفظ الصورة» (`:464-467`). Opened from `#preview-open` (`:172`) and `#preview-open-m` (`:402`); `editor.js:9802` sends no `sizeId` | AR button in the footer (3D tab only), size lines, the choices row, a new tab «في أوضة» |
| B. Ready-design page `/design` | `#dp-preview` «معاينة ثلاثية الأبعاد» on the picture (`design.html:76-78`) opens the same window (`design.js:582-586`, window copy `design.html:110-128`); colour `:85`, size chips `:89` | A second button on the picture, next to `#dp-preview`; same window additions |
| C. Product page `/product` | Photo `#pp-img` + «✏️ عدّل التصميم ده» (`product.html:75`), gallery `:76`, sizes as text `:83`, start choices `:103-120`. No import map, no `preview.js` (`:139-154`): **no 3D today** | The button under the photo; it opens the window with two tabs only, «ثلاثي الأبعاد» and «في أوضة» |

Product page design: the one in the main photo (`poster`, `canvas`: `img/lifestyle/index.json`), else the «بتصميم جاهز» picture's (`canvaswide`, `prayermat`, `mug`: `img/designed/index.json`), else the first ready design in the grid (`calligraphypanel`, 12 designs). Size: the first; colour: the photo's.

## 2. Journeys

**One button, two names, never a false promise.** The page knows the phone before showing anything (`canActivateAR`, plus the in-app check).
- Can do AR: «شوفه في مكانك» / “View in your room”.
- Cannot (phone or computer): «شوفه في أوضة» / “See it in a room” (opens «في أوضة»).
- In-app browser: the button stays; it opens the in-app message.

**Android Chrome with AR (WebXR, in the page)**
1. Tap the button (B, C: window opens on «ثلاثي الأبعاد» with size lines; A: already there).
2. «شوفه في مكانك» in the footer → loading with progress → the browser may ask for the camera.
3. Moving hint for the surface → the piece appears at the chosen size; size chip at the top.
4. Drag to move. No pinch resize (fixed scale); size chips change it in place (Q2).
5. Wall lost → message; found → it hides.
6. «✕» or phone Back → the window, strip «رجعت من الكاميرا», choices row open, «بصّ تاني».

**iPhone (Safari, Chrome; AR Quick Look, Apple's screen)**
1. As Android to loading (progress includes making Apple's file).
2. Apple's screen opens in the phone's language, with its own hint and close button. We add nothing there.
3. On tap, our window already shows a strip under 3D: `ar.iosAfter`. It does not need to know when Apple's screen closed (no event is documented).
4. Back on the page: change a choice, «بصّ تاني».

**Phone that cannot do AR** (no ARCore, Huawei without Google, any Android browser but Chrome in the pilot)
1. «شوفه في أوضة» → the window on «في أوضة» + one kind line (`ar.noAr`), room chips, choices row.
2. «ثلاثي الأبعاد» still there; with no WebGL (`pv.no3d`) the room still works (a drawing, not 3D).

**In-app browser (Instagram, Facebook, TikTok, Google app on iPhone)**
1. The button opens a sheet: open in Safari / Chrome, how, «نسخ الرابط», and «شوفه في أوضة» so nobody is stuck.
2. B, C: the link is the page with product, colour, size (`/design` reads `size`: `design.js:143`).
3. A: a draft lives only in that app's browser, so the plain link loses it. «انسخ رابط تصميمك» makes a private link (as «شارك»; the editor opens `?share=`, `editor.js:303-311`) (Q4).

**Computer**
1. «شوفه في أوضة» → window on «في أوضة», QR panel beside the room.
2. B, C: code at once. A: «اعمل الكود» makes the private link first (Q4).
3. The phone opens the same piece, size and colour, then its own journey.

## 3. States and words

New keys `ar.*`, written `key` · English · Arabic. `{w}`, `{h}` in the page's digits through `POD.num`; dimensions inside `<bdi>`.

| State | Where | Key · English · Arabic |
|---|---|---|
| Button (AR) | footer of 3D tab; B, C picture | `ar.btn` · View in your room · «شوفه في مكانك» |
| Button (no AR) | same | `ar.btnRoom` · See it in a room · «شوفه في أوضة» |
| Sub-line under the button (B, C phone) | under button | `ar.btnSub` · See your piece at its real size before you order. It's made just for you. · «شوف قطعتك بمقاسها الحقيقي قبل ما تطلبها. بتتعمل مخصوص ليك.» |
| Loading | over the 3D view, bar + % | `ar.loading` · Getting your piece ready at its real size… {p}% · «بنجهّز قطعتك بمقاسها الحقيقي… {p}٪» |
| Camera asked | Android, before | `ar.camera` · Allow the camera when your browser asks, to see the piece in your room. · «اسمح بالكاميرا لما المتصفح يسألك، عشان تشوف القطعة في مكانك.» |
| Hint, wall | Android AR, animated | `ar.hint.wall` · Move your phone slowly and point it at the wall · «حرّك موبايلك ببطء ووجّهه على الحيطة» |
| Hint, floor (mat) | | `ar.hint.floor` · Move your phone slowly and point it at the floor · «حرّك موبايلك ببطء ووجّهه على الأرض» |
| Hint, table (mug) | | `ar.hint.table` · Move your phone slowly and point it at the table · «حرّك موبايلك ببطء ووجّهه على الترابيزة» |
| Placed | Android AR, 4 s | `ar.placed` · Drag it to move it. This is its real size. · «اسحبها بصباعك عشان تحركها. ده مقاسها الحقيقي.» |
| Size chip | Android AR, top | `ar.sizeNow` · {size} · «{size}» (the size words below) |
| Wall lost | Android AR | `ar.lost.wall` · Lost the wall. Point your phone back at it slowly. · «تهنا عن الحيطة. رجّع الموبايل عليها ببطء.» (`ar.lost.floor` «…عن الأرض…» / “…the floor…”, `ar.lost.table` «…عن الترابيزة…» / “…the table…”) |
| Not found after 15 s | Android AR | `ar.hard` · A plain wall is hard to find. Turn on more light or point at a frame or a switch. · «الحيطة السادة صعب نلاقيها. نوّر الأوضة أكتر أو وجّه على برواز أو مفتاح نور.» |
| Back from AR | strip over choices | `ar.back` · Back from the camera. Change the size or colour here and look again. · «رجعت من الكاميرا. غيّر المقاس أو اللون هنا وبصّ تاني.» |
| iPhone strip | under 3D after tap | `ar.iosAfter` · When you're done, change the size or colour here and look again. · «لما تخلص، غيّر المقاس أو اللون هنا وبصّ تاني.» |
| Look again | strip button | `ar.again` · Look again · «بصّ تاني» |
| Error, AR failed (camera refused, AR would not start: one message, the phone does not say which) | window, `.notice` | `ar.failed` · The camera didn't open. If your browser asked about the camera, allow it and try again, or see it in a room. · «الكاميرا مافتحتش. لو المتصفح سألك عن الكاميرا اسمح بيها وجرّب تاني، أو شوفها في أوضة.» + `net.retry` «جرّب تاني» + `ar.btnRoom` |
| Error, piece not prepared | | `ar.prepFailed` · We couldn't get your piece ready. Try again. · «معرفناش نجهّز قطعتك. جرّب تاني.» + `net.retry` |
| Offline | | reuse `msg.network` · No internet connection… · «مفيش اتصال بالإنترنت…» + `net.retry` |
| No-AR line | under room | `ar.noAr` · Your phone can't open the camera view for this, so here is a room at the real size. · «موبايلك مش بيفتح الكاميرا للقطع دي، فرسمنالك أوضة بالمقاس الحقيقي.» |
| Room honesty | under room | `ar.roomNote` · A drawing at true scale, not a photo of your home. · «رسم بالمقاس الحقيقي، مش صورة لبيتك.» |
| In-app sheet title | sheet | `ar.inapp.title` · Open in Safari to see it in your room · «افتحها في Safari عشان تشوفها في مكانك» (Android: `ar.inapp.titleAndroid` “…in Chrome…” «…في Chrome…») |
| In-app how | | `ar.inapp.how` · Tap ⋯ at the top, then “Open in browser”. Or copy the link and paste it there. · «دوس على ⋯ فوق واختار “Open in browser”، أو انسخ الرابط وحطه هناك.» |
| Copy link | | reuse `share.copy` · Copy link · «نسخ الرابط»; done reuse `share.copied` |
| Copy design link (A) | | `ar.inapp.copyDesign` · Copy a link to your design · «انسخ رابط تصميمك» |
| QR title | QR panel | `ar.qr.title` · Scan with your phone to see your piece on your wall · «امسح الكود بموبايلك وشوف قطعتك على حيطتك» (`ar.qr.titleFloor` «…على الأرض» / “…on your floor”, `ar.qr.titleTable` «…على ترابيزتك» / “…on your table”) |
| QR line | | `ar.qr.line` · Same design, size and colour. A phone that can't open the camera view shows a room instead. · «نفس التصميم والمقاس واللون. الموبايل اللي مش بيفتح الكاميرا هيوريك أوضة بدالها.» |
| QR, editor | | `ar.qr.make` · Make the code · «اعمل الكود»; `ar.qr.makeNote` · This saves a private link to your design. · «ده بيحفظ رابط خاص لتصميمك.» |
| QR making | | `ar.qr.making` · Making the code… · «بنعمل الكود…» |
| QR errors | | server `tooFast` «محاولات كتير. استنى دقيقة وجرّب تاني.»; `captchaFailed`; `captcha.noLoad`; `msg.network` (all exist) |
| Colour note | 3D tab with AR, room tab, AR strip | `ar.colourNote` · This shows the size and the place. Light changes colours, so check them in «{tab}». · «ده بيوريك المقاس والمكان. النور بيغيّر الألوان، فشوف الألوان في «{tab}».» (`{tab}` = `pv.proof` «ألوان الطباعة» / “Print colours”, or `pv.proof.make` «الألوان النهائية» / “Final colours” for the panel) |
| Size lines tick | 3D footer | `ar.lines` · Size lines · «خطوط المقاس» |
| Room tab | window tabs | `ar.roomTab` · In a room · «في أوضة» |
| Room chips | | `ar.room.living` Living room «الصالة» · `ar.room.bedroom` Bedroom «أوضة النوم» · `ar.room.prayer` Prayer corner «ركن الصلاة» · `ar.room.desk` Desk «المكتب» |
| Product page link | window foot (C) | `ar.orderThis` · Order this size · «اطلبه بالمقاس ده» (to `/design?id&product&color&size`) |

**Size words** (on the size lines, the AR chip, the room caption): the product's own size label (`src/products.js`), plus:
- `poster`: «٤٥ × ٦٠ سم» (the picture). The frame's outside size is shown once the house measures it.
- `canvas`, `canvaswide`: + `ar.depth` «عمق ٤ سم» / “4 cm deep”.
- `calligraphypanel`: + `ar.thick` «سُمك ١٫٨ سم» / “1.8 cm thick”.
- `prayermat`: «٦٥ × ١١٥ سم».
- `mug`: «٣٢٥ مل، عرض ٨٫٣ سم، طول ٩٫٧ سم من غير الودن» / “325 ml, 8.3 cm wide, 9.7 cm tall without the handle” (15 oz: waits for measured numbers).

Room caption: `ar.roomCaption` · {product} {size}, drawn to the same scale as the {thing} ({thingSize}). · «{product} {size}، مرسومة بنفس مقياس {thing} ({thingSize}).»

## 4. The five rich items

| Item | On screen | A editor | B design | C product | Honest per phone |
|---|---|---|---|---|---|
| 1 Size lines | Thin dimension lines along one width and one height edge of the piece in «ثلاثي الأبعاد», labels «٦٠ سم», «١٢٠ سم»; tick «خطوط المقاس» beside «دوران تلقائي» (on by default) | 3D tab | same window | same window | All phones with 3D. Not inside AR (Android shows the size chip instead; iPhone shows nothing of ours) |
| 2 Change and look again | Choices row under the view in 3D and room tabs: size chips (with `size.extra` price as on `/design`), colour swatches. Changing here changes the page's choice and price | size, colour (frame / edges / board + letters) | same | same; then «اطلبه بالمقاس ده» | Android: size also changes inside AR (Q2); other choices: «✕», change, «بصّ تاني». iPhone: always out of Apple's screen, change, one tap back in |
| 3 Room for every phone | Tab «في أوضة»: a flat drawing at true scale (section 5), tap to zoom like «واقعية», «حفظ الصورة» saves it | new tab | new tab | tab | All phones and computers; it is the main view where AR is not possible |
| 4 QR panel | Beside the room at 1366: code, title, line | needs «اعمل الكود» (Q4) | code at once | code at once | Computers only (never on phones) |
| 5 Product page | Button under the photo, window with 3D and room | — | — | new | As B |

Real choices per product (`src/products.js`): `poster` 30×40 / 45×60 cm, frame black, white, oak, walnut (`:336-366`); `canvas` 30×45 / 40×60 / 60×90, `canvaswide` 45×30 / 60×40 / 90×60, edges image wrap, mirror, white, black (`:1349-1396`); depth fixed at 4 cm (`:3580`): **there is no depth choice**. `calligraphypanel` 40×80 / 60×120, four board + letters pairs (`:2962-2985`). `prayermat` one size, one colour (`:840-856`): its row shows only the design note. `mug` 325 / 440 ml, white only (`:295-307`).

## 5. Sample rooms (drawn in code, free)

**Recommendation: flat front-on drawings (SVG / CSS), a plan from above for the mat, not a three.js room.**
- More honest: one scale, no perspective, so heights and widths compare exactly.
- Less work: simple shapes plus the piece's own front picture, and it works on phones with no 3D at all.

| Product | Rooms (first = default) | Known-size things (drawn and labelled) | Where the piece goes |
|---|---|---|---|
| `poster`, `canvas`, `canvaswide`, `calligraphypanel` | «الصالة», «أوضة النوم» (chips, `.side-tabs`) | **Living room:** wall 270 cm floor to ceiling, height ruler every 50 cm; 3-seat sofa 200 cm wide, back 85 cm, seat 45 cm; side table 50 cm high; light switch at 120 cm. **Bedroom:** double bed 160 cm wide, headboard 110 cm, mattress top 55 cm; bedside table 55 cm high with a 40 cm lamp | Centred over the sofa or bed, bottom edge 25 cm above its top. Never below 150 cm centre height |
| `prayermat` | «ركن الصلاة» (one) | Plan from above: floor tiles 60 × 60 cm, a wall line, a pair of slippers 28 cm long | Lying on the tiles, short side to the wall |
| `mug` | «المكتب» (one) | Front view of a desk top: a 330 ml can 6.6 × 11.5 cm, a pencil 17.5 cm lying | On the desk next to them; the size chips switch 325 / 440 ml |

- Phones (360): the room is cropped at the sides around the piece. Heights stay whole; labels stay readable.
- The chosen size is said in the caption (`ar.roomCaption`), e.g. «بوستر بإطار ٤٥ × ٦٠ سم، مرسومة بنفس مقياس الكنبة (٢٠٠ سم)».
- Size lines stay on the piece in the room too.

## 6. What stays as today

- Every tab of the window: «واقعية», «على موديل», «قلّب الصفحات», «ثلاثي الأبعاد», «ألوان الطباعة», «اللمعة».
- «دوران تلقائي», «حفظ الصورة», the drag hint (`pv.drag`), the close button.
- `#dp-preview` «معاينة ثلاثية الأبعاد» and everything else on `/design`.
- The product page photo, gallery, «✏️ عدّل التصميم ده», start choices, ready grid; prices, guarantee and «بيتعمل مخصوص ليك» lines.
- Every non-pilot product (no button, no room tab); the lanterns' hidden 3D (`preview.js:1430`); clothing.

## 7. What cannot be done on which phone

| Limit | Phones | Source |
|---|---|---|
| Our hint, size chip, size change, wall-lost message inside AR | Possible only in Android Chrome (WebXR); DOM content “cannot flow into SceneViewer or QuickLook, as these are native apps” | modelviewer.dev AR examples, “WebXR Demo” (Context7 `/google/model-viewer`) |
| Wall lost / found (`ar-tracking`), placed (`ar-status`) | WebXR only | modelviewer.dev docs, Events (Context7 `/websites/modelviewer_dev`) |
| Knowing when the customer left Apple's screen | Not documented: only `quick-look-button-tapped`, for an action button set on a ready-made `ios-src` file | modelviewer.dev docs, `quick-look-button-tapped`, `ios-src` |
| Changing size inside AR | WebXR only (scale changes in AR “only in WebXR mode”) | modelviewer.dev scene-graph example |
| The customer's design in Google's Scene Viewer | Lost: “downloads the original model again from its URL” | modelviewer.dev FAQ / scene-graph |
| Resizing by pinch | Blocked in all three modes with `ar-scale="fixed"` (wanted: true size) | modelviewer.dev AR example |
| AR button visible | Only where `canActivateAR` is true; the Google app on iPhone is excluded | `ar.ts` `$selectARMode` (Context7 `/google/model-viewer`) |
| AR in Instagram / Facebook on iPhone | Breaks while reporting it works | WebKit bug 240117, via the research report |
| AR on cheap 4G Android (no ARCore), Huawei without Google | None | Google ARCore devices list, via the research report |
| AR on computers | None | research report |
| Camera allowed on shop pages | Unknown: `camera=()` (`src/security.js:73`); needs a phone test | `src/security.js:67-80` |

## 8. Questions for Management

1. **The button's names:** «شوفه في مكانك» / “View in your room” on phones that can open AR, and «شوفه في أوضة» / “See it in a room” everywhere else. Recommend **yes**: one name would promise the camera to the half of phones that can't open it. Effort: small.
2. **On Android, change the size inside the camera view** without leaving it (other choices one tap out, as on iPhone)? Recommend **yes**: “does the bigger one fit?” is the main question. Effort: medium.
3. **Rooms drawn flat in code** (front view; from above for the mat), not 3D rooms or generated photos? Recommend **yes**: exact scale, free, works on every phone. Effort: medium (3D rooms large; photos need a credits estimate first).
4. **Editor only: the QR code and the in-app «انسخ رابط تصميمك» save the customer's design as a private link** on our site, as «شارك» already does (with the robot check for guests)? Recommend **yes**: without it a computer or in-app visitor can't take their own design to the phone. Effort: medium.

**Your yes also covers:**
- Android uses Chrome's in-page AR only for the pilot; other Android browsers get the room.
- The size lines are on by default, with a tick to hide them, and «حفظ الصورة» saves what is shown.
- «في أوضة» is for every phone, AR phones too.
- Choices changed in the window change the page's choice and price.
- The product page shows the photo's design (or the first ready design), first size.
- The colour note points to «ألوان الطباعة».
- The frame's outside size and the 15 oz mug's size are shown once measured.
- The wording here.

## 9. Frames for the designers

Files `<id>-ar|en-360|1366.png`. Sample designs only; no Marvel art, no real names.

| Id | Shows | Lang · width |
|---|---|---|
| v1 | **before**: editor window, 3D tab, poster | ar 360 |
| v2 | **before**: `/design` poster | ar 1366 |
| v3 | **before**: `/product` canvas | ar 360 |
| v4 | 3D tab: size lines, tick, AR button, colour note | ar 360; en 360 (canvaswide) |
| v5 | Loading 40 % | ar 360 |
| v6 | Android AR hint: wall (poster) | ar 360 |
| v7 | Hint: floor (mat) | ar 360 |
| v8 | Hint: table (mug) | en 360 |
| v9 | Placed: size chip + size chips (canvas) | ar 360 |
| v10 | Wall lost; not found after 15 s | ar 360 |
| v11 | Error: camera didn't open | ar 360 |
| v12 | Back from AR: strip, choices, «بصّ تاني» | ar 360; en 360 |
| v13 | iPhone after tap: strip under 3D | ar 360 |
| v14 | No-AR: living room, poster 30 × 40 | ar 360 |
| v15 | Bedroom, panel 60 × 120 | en 360 |
| v16 | Prayer corner, mat | ar 360 |
| v17 | Desk, mug 440 ml | ar 360 |
| v18 | No WebGL: room only | ar 360 |
| v19 | In-app sheet, `/design` | ar 360 |
| v20 | In-app sheet, editor | en 360 |
| v21 | `/design` window: room + QR | ar 1366; en 1366 |
| v22 | Editor QR: «اعمل الكود» → making → `tooFast` | ar 1366 |
| v23 | `/design` phone: two buttons | ar 360 |
| v24 | `/product` phone: button under photo | ar 360 |
| v25 | `/product` window: 3D, choices, «اطلبه بالمقاس ده» | ar 360 |
| v26 | `/product` computer: room + QR | en 1366 |

## 10. Who builds what later

| Part | Who |
|---|---|
| The window's AR button, loading, AR overlay (hints, chip, lost, error), strips, size lines, choices row, «في أوضة» tab and rooms, colour note, QR panel inside the window (`preview.js`, `preview3d.js`, `editor.html`) | «editor» chat |
| Editor: passing the size, «اعمل الكود» / «انسخ رابط تصميمك» from the editor (`editor.js`) | «editor» chat |
| `/design`: the second button, the window copy in `design.html`, passing `sizeId` (`design.js`) | main chat |
| `/product`: button, loading the window and 3D, the design used, «اطلبه بالمقاس ده» | main chat |
| Stored `<model-viewer>` file, camera / XR permission (`src/security.js`), share route if it changes (`src/app.js`), shared words in `public/js/i18n.js` | main chat (editor chat's words as wiring) |
| Measuring the frame and the 15 oz mug | Management / staff |

## Checked in the code

`editor.html:172,402,446-470` · `design.html:29,73-96,110-128` · `product.html:66-154` · `preview.js:1066,1083,1145-1157,1430,1501` · `preview3d.js:191-241,278-309,661-669,3003,3117-3119` · `design.js:143,475,582-586` · `editor.js:303-311,9802` · `products.js:295-366,840-856,1349-1396,2962-2985,3580,3603-3697,3947-3995` · `i18n.js:368,736-741,776,830-831,1190-1235` · `src/i18n.js:76,195,204` · `src/app.js:3033,3169` · `src/security.js:67-80` · `img/lifestyle/index.json`, `img/designed/index.json`. Walked locally with Playwright: `/product` (all six), `/design` poster and its 3D tab, at 360 and 1366 px, Arabic.
