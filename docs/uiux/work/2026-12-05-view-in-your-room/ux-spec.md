# UX spec: «شوفه في مكانك» / “View in your room” (#323)

UX designer, 5 Dec 2026. Six pilot products: `poster`, `canvas`, `canvaswide`, `calligraphypanel` (wall), `prayermat` (floor), `mug` (table). Every other product: nothing changes.

## 1. Users, moments, entry places

**Who:** a customer on a phone (most), sometimes a computer, often arriving from Instagram, Facebook or TikTok. The doubt: “how big is this on my wall, and will it fit?” before paying in advance for a piece made only for them.

| Entry | Today | What is added |
|---|---|---|
| A. Editor window, 3D tab | `#pv` (`editor.html:446-470`), tabs `:450-456`, footer: hint, «دوران تلقائي», «حفظ الصورة» (`:464-467`); opened by `#preview-open` `:172`, `#preview-open-m` `:402`; `editor.js:9802` sends no `sizeId` | AR button in the footer (3D tab only), size lines, choices row, tab «في أوضة» |
| B. `/design` | `#dp-preview` «معاينة ثلاثية الأبعاد» (`design.html:76-78`) opens the same window (`design.js:582-586`; copy `design.html:110-128`); colour `:85`, sizes `:89` | A second button beside `#dp-preview`; same window additions |
| C. `/product` | Photo + «✏️ عدّل التصميم ده» (`product.html:75`), gallery `:76`, sizes as text `:83`, choices `:103-120`; no `preview.js`, no import map (`:139-154`): **no 3D today** | Button under the photo; window with «ثلاثي الأبعاد» and «في أوضة» only |

Product-page design: the main photo's (`poster`, `canvas`), else the «بتصميم جاهز» picture's (`canvaswide`, `prayermat`, `mug`), else the grid's first (`calligraphypanel`); first size, the photo's colour (`img/lifestyle/`, `img/designed/index.json`).

## 2. Journeys

**One button, two names, never a false promise** (the page checks `canActivateAR` and the in-app browser first): «شوفه في مكانك» where AR works; «شوفه في أوضة» (opens «في أوضة») elsewhere; in an in-app browser the button opens the in-app sheet.

**Android Chrome (WebXR, in the page).** 1. Button (B, C: window opens on «ثلاثي الأبعاد» with size lines). 2. «شوفه في مكانك» in the footer → loading with progress → camera prompt. 3. Moving hint → piece at the chosen size, size chip on top. 4. Drag to move; no pinch resize; size chips change it in place (Q2). 5. Lost → message. 6. «✕» or Back → window, strip `ar.back`, choices open, «بصّ تاني».

**iPhone (Safari, Chrome; Apple's AR Quick Look).** 1. As Android to loading (includes making Apple's file). 2. Apple's screen, in the phone's language, its own hint and close; we add nothing. 3. On tap our window already shows `ar.iosAfter` (no event says when Apple's screen closed). 4. Back: change, «بصّ تاني».

**No AR** (no ARCore, Huawei without Google, any Android browser but Chrome in the pilot). «شوفه في أوضة» → «في أوضة» + `ar.noAr`, room chips, choices. «ثلاثي الأبعاد» stays; with no WebGL (`pv.no3d`) the room still works.

**In-app browser (Instagram, Facebook, TikTok, Google app on iPhone).** A sheet: open in Safari / Chrome, how, «نسخ الرابط», «شوفه في أوضة». B, C: the link carries product, colour, size (`design.js:143`). A: the draft lives only in that app's browser, so «انسخ رابط تصميمك» makes a private link (as «شارك»; `?share=`, `editor.js:303-311`) (Q4).

**Computer.** «شوفه في أوضة» → room + QR panel. B, C: code at once; A: «اعمل الكود» first (Q4). The phone opens the same piece, size and colour.

## 3. States and words

New keys `ar.*`, written `key` · English · Arabic. `{w}`, `{h}` in the page's digits through `POD.num`; dimensions inside `<bdi>`.

Inside Android AR only: hints, placed, size chip, lost, not found. iPhone strip: under the 3D view. Colour note: 3D tab, room tab, strips.

| State | Key · English · Arabic |
|---|---|
| Button (AR) | `ar.btn` · View in your room · «شوفه في مكانك» |
| Button (no AR) | `ar.btnRoom` · See it in a room · «شوفه في أوضة» |
| Sub-line under the button (B, C phone) | `ar.btnSub` · See your piece at its real size before you order. It's made just for you. · «شوف قطعتك بمقاسها الحقيقي قبل ما تطلبها. بتتعمل مخصوص ليك.» |
| Loading | `ar.loading` · Getting your piece ready at its real size… {p}% · «بنجهّز قطعتك بمقاسها الحقيقي… {p}٪» |
| Camera asked | `ar.camera` · Allow the camera when your browser asks, to see the piece in your room. · «اسمح بالكاميرا لما المتصفح يسألك، عشان تشوف القطعة في مكانك.» |
| Hint, wall | `ar.hint.wall` · Move your phone slowly and point it at the wall · «حرّك موبايلك ببطء ووجّهه على الحيطة» |
| Hint, floor (mat) | `ar.hint.floor` · Move your phone slowly and point it at the floor · «حرّك موبايلك ببطء ووجّهه على الأرض» |
| Hint, table (mug) | `ar.hint.table` · Move your phone slowly and point it at the table · «حرّك موبايلك ببطء ووجّهه على الترابيزة» |
| Placed | `ar.placed` · Drag it to move it. This is its real size. · «اسحبها بصباعك عشان تحركها. ده مقاسها الحقيقي.» |
| Size chip | `ar.sizeNow` · {size} · «{size}» (the size words below) |
| Wall lost | `ar.lost.wall` · Lost the wall. Point your phone back at it slowly. · «تهنا عن الحيطة. رجّع الموبايل عليها ببطء.» (`ar.lost.floor` «…عن الأرض…» / “…the floor…”, `ar.lost.table` «…عن الترابيزة…» / “…the table…”) |
| Not found after 15 s | `ar.hard` · A plain wall is hard to find. Turn on more light or point at a frame or a switch. · «الحيطة السادة صعب نلاقيها. نوّر الأوضة أكتر أو وجّه على برواز أو مفتاح نور.» |
| Back from AR | `ar.back` · Back from the camera. Change the size or colour here and look again. · «رجعت من الكاميرا. غيّر المقاس أو اللون هنا وبصّ تاني.» |
| iPhone strip | `ar.iosAfter` · When you're done, change the size or colour here and look again. · «لما تخلص، غيّر المقاس أو اللون هنا وبصّ تاني.» |
| Look again | `ar.again` · Look again · «بصّ تاني» |
| Error, AR failed (camera refused, AR would not start: one message, the phone does not say which) | `ar.failed` · The camera didn't open. If your browser asked about the camera, allow it and try again, or see it in a room. · «الكاميرا مافتحتش. لو المتصفح سألك عن الكاميرا اسمح بيها وجرّب تاني، أو شوفها في أوضة.» + `net.retry` «جرّب تاني» + `ar.btnRoom` |
| Error, piece not prepared | `ar.prepFailed` · We couldn't get your piece ready. Try again. · «معرفناش نجهّز قطعتك. جرّب تاني.» + `net.retry` |
| Offline | reuse `msg.network` · No internet connection… · «مفيش اتصال بالإنترنت…» + `net.retry` |
| No-AR line | `ar.noAr` · Your phone can't open the camera view for this, so here is a room at the real size. · «موبايلك مش بيفتح الكاميرا للقطع دي، فرسمنالك أوضة بالمقاس الحقيقي.» |
| In-app sheet title | `ar.inapp.title` · Open in Safari to see it in your room · «افتحها في Safari عشان تشوفها في مكانك» (Android: `ar.inapp.titleAndroid` “…in Chrome…” «…في Chrome…») |
| In-app how | `ar.inapp.how` · Tap ⋯ at the top, then “Open in browser”. Or copy the link and paste it there. · «دوس على ⋯ فوق واختار “Open in browser”، أو انسخ الرابط وحطه هناك.» |
| Copy link | reuse `share.copy` · Copy link · «نسخ الرابط»; done reuse `share.copied` |
| Copy design link (A) | `ar.inapp.copyDesign` · Copy a link to your design · «انسخ رابط تصميمك» |
| QR title | `ar.qr.title` · Scan with your phone to see your piece on your wall · «امسح الكود بموبايلك وشوف قطعتك على حيطتك» (`ar.qr.titleFloor` «…على الأرض» / “…on your floor”, `ar.qr.titleTable` «…على ترابيزتك» / “…on your table”) |
| QR line | `ar.qr.line` · Same design, size and colour. A phone that can't open the camera view shows a room instead. · «نفس التصميم والمقاس واللون. الموبايل اللي مش بيفتح الكاميرا هيوريك أوضة بدالها.» |
| QR, editor | `ar.qr.make` · Make the code · «اعمل الكود»; `ar.qr.makeNote` · This saves a private link to your design. · «ده بيحفظ رابط خاص لتصميمك.» |
| QR making | `ar.qr.making` · Making the code… · «بنعمل الكود…» |
| QR errors | existing `tooFast`, `captchaFailed`, `captcha.noLoad`, `msg.network` |
| Colour note | `ar.colourNote` · This shows the size and the place. Light changes colours, so check them in «{tab}». · «ده بيوريك المقاس والمكان. النور بيغيّر الألوان، فشوف الألوان في «{tab}».» (`{tab}` = `pv.proof` «ألوان الطباعة» / “Print colours”, or `pv.proof.make` «الألوان النهائية» / “Final colours” for the panel) |
| Size lines tick | `ar.lines` · Size lines · «خطوط المقاس» |
| Room tab | `ar.roomTab` · In a room · «في أوضة» |
| Room chips | `ar.room.living` Living room «الصالة» · `ar.room.bedroom` Bedroom «أوضة النوم» · `ar.room.prayer` Prayer corner «ركن الصلاة» · `ar.room.desk` Desk «المكتب» |
| Product page link | `ar.orderThis` · Order this size · «اطلبه بالمقاس ده» (to `/design?id&product&color&size`) |

**Size words** (on the size lines, the AR chip, the room caption): the product's own size label (`src/products.js`), plus:
- `poster`: «٤٥ × ٦٠ سم» (the picture). The frame's outside size is shown once the house measures it.
- `canvas`, `canvaswide`: + `ar.depth` «عمق ٤ سم» / “4 cm deep”.
- `calligraphypanel`: + `ar.thick` «سُمك ١٫٨ سم» / “1.8 cm thick”.
- `prayermat`: «٦٥ × ١١٥ سم».
- `mug`: «٣٢٥ مل، عرض ٨٫٣ سم، طول ٩٫٧ سم من غير الودن» / “325 ml, 8.3 cm wide, 9.7 cm tall without the handle” (15 oz: waits for measured numbers).

## 4. The five rich items

1. **Size lines.** In «ثلاثي الأبعاد», thin lines along one width and one height edge, labels «٦٠ سم», «١٢٠ سم»; tick «خطوط المقاس» beside «دوران تلقائي», on by default. Same in A, B, C (one window). Every phone with 3D; not inside AR (Android shows the size chip; iPhone shows nothing of ours).
2. **Change and look again.** A choices row under the view in the 3D and room tabs: size chips (with the `size.extra` price, as on `/design`) and colour swatches; a change here is the page's choice and price. C adds «اطلبه بالمقاس ده». Android: size also changes inside AR (Q2), other choices via «✕» and «بصّ تاني». iPhone: always out of Apple's screen, change, one tap back in.
3. **A room for every phone.** Tab «في أوضة» (section 5), tap to zoom as in «واقعية»; «حفظ الصورة» saves it. A, B, C; every phone and computer.
4. **QR panel.** Beside the room at 1366: code, title, line. B, C at once; A after «اعمل الكود» (Q4). Computers only.
5. **Product page.** Button under the photo; window with 3D and room (section 1).

Real choices per product (`src/products.js`): `poster` 30×40 / 45×60 cm, frame black, white, oak, walnut (`:336-366`); `canvas` 30×45 / 40×60 / 60×90, `canvaswide` 45×30 / 60×40 / 90×60, edges image wrap, mirror, white, black (`:1349-1396`); depth fixed at 4 cm (`:3580`): **there is no depth choice**. `calligraphypanel` 40×80 / 60×120, four board + letters pairs (`:2962-2985`). `prayermat` one size, one colour (`:840-856`): its row shows only the design note. `mug` 325 / 440 ml, white only (`:295-307`).

## 5. Sample rooms (drawn in code, free)

**Recommendation: flat front-on drawings (SVG / CSS), a plan from above for the mat, not a three.js room.**
- More honest: one scale, no perspective, so heights and widths compare exactly.
- Less work: simple shapes plus the piece's own front picture, and it works on phones with no 3D at all.

| Product | Rooms (first = default) | Known-size things (drawn and labelled) | Where the piece goes |
|---|---|---|---|
| `poster`, `canvas`, `canvaswide`, `calligraphypanel` | «الصالة», «أوضة النوم» (chips, `.side-tabs`) | **Living room:** wall 270 cm floor to ceiling, height ruler every 50 cm; 3-seat sofa 200 cm wide, back 85 cm, seat 45 cm; side table 50 cm high; light switch at 120 cm. **Bedroom:** double bed 160 cm wide, headboard 110 cm, mattress top 55 cm; bedside table 55 cm high with a 40 cm lamp | Centred over the sofa or bed, bottom edge 25 cm above its top. Never below 150 cm centre height |
| `prayermat` | «ركن الصلاة» (one) | Plan from above: floor tiles 60 × 60 cm, a wall line, a pair of slippers 28 cm long | Lying on the tiles, short side to the wall |
| `mug` | «المكتب» (one) | Front view of a desk top: a 330 ml can 6.6 × 11.5 cm, a pencil 17.5 cm lying | On the desk next to them; drawn at 325 ml (section 11) |

- Phones (360): the room is cropped at the sides around the piece. Heights stay whole; labels stay readable.
- The chosen size is said in the caption (`ar.roomCaption`, section 11).
- Size lines stay on the piece in the room too.

## 6. What stays as today

- Every tab of the window: «واقعية», «على موديل», «قلّب الصفحات», «ثلاثي الأبعاد», «ألوان الطباعة», «اللمعة».
- «دوران تلقائي», «حفظ الصورة», the drag hint (`pv.drag`), the close button.
- `#dp-preview` «معاينة ثلاثية الأبعاد» and everything else on `/design`.
- The product page photo, gallery, «✏️ عدّل التصميم ده», start choices, ready grid; prices, guarantee and «بيتعمل مخصوص ليك» lines.
- Every non-pilot product (no button, no room tab); the lanterns' hidden 3D (`preview.js:1430`); clothing.

## 7. What cannot be done on which phone

Sources: [D] modelviewer.dev docs, [X] modelviewer.dev AR and scene-graph examples, [S] model-viewer source `ar.ts` (all via Context7, current docs; no 4.4.0-only index), [R] the research report.

| Limit | Phones | Source |
|---|---|---|
| Anything of ours inside AR (hint, chip, size change, lost message) | Android Chrome (WebXR) only; DOM “cannot flow into SceneViewer or QuickLook, as these are native apps” | [X] |
| Lost / found (`ar-tracking`), placed (`ar-status`) | WebXR only | [D] |
| Knowing when Apple's screen closed | Not documented (`quick-look-button-tapped` is only for an action button on a ready-made `ios-src` file) | [D] |
| Size change inside AR | WebXR only | [X] |
| Customer's design in Scene Viewer | Lost (it downloads the original file again) | [X] |
| Pinch resize | Blocked in all modes by `ar-scale="fixed"` (wanted) | [X] |
| AR button | Only where `canActivateAR`; never in the Google app on iPhone | [S] |
| Instagram / Facebook on iPhone | AR breaks while reporting it works (WebKit 240117) | [R] |
| Cheap 4G Android without ARCore, Huawei without Google, computers | No AR | [R] |
| Camera on shop pages | Unknown: `camera=()` (`src/security.js:73`); phone test | code |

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
| v17 | Desk, mug 325 ml (440 ml chip available) | ar 360 |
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
| Inside the window: AR button, loading, AR overlay, strips, size lines, choices row, «في أوضة» and rooms, colour note, QR panel (`preview.js`, `preview3d.js`, `editor.html`) | «editor» chat |
| Editor: passing the size; «اعمل الكود», «انسخ رابط تصميمك» (`editor.js`) | «editor» chat |
| `/design`: second button, window copy in `design.html`, `sizeId` (`design.js`) | main chat |
| `/product`: button, loading the window, the design used, «اطلبه بالمقاس ده» | main chat |
| Stored `<model-viewer>`, camera permission (`src/security.js`), share route (`src/app.js`), shared words (`i18n.js`; the editor's as wiring) | main chat |
| Measuring the frame and the 15 oz mug | Management / staff |

## Checked in the code

The file:line references above; plus `preview.js:1066,1083,1145-1157,1501`, `preview3d.js:191-241,3003`, `products.js:3603-3697,3947-3995`, `i18n.js:368,736-741,1190-1235`, `src/i18n.js:76,195,204`, `src/app.js:3033,3169`. The poster model is always built at 45 × 60 (`preview3d.js:278-298`); 30 × 40 is only drawn farther away (`:3117-3119`). Walked with Playwright: `/product` (all six), `/design` poster and its 3D tab, 360 and 1366 px, Arabic.

## 11. Changes after the first drawing (5 Dec; wins over older lines)

**Room caption, no gender.** `ar.roomCaption` · {product} {size}, to the same scale as the {thing} ({thingSize}). · «{product} {size}، بنفس مقياس {thing} ({thingSize}).» Then, same paragraph, `ar.roomNote` «رسم بالمقاس الحقيقي، مش صورة لبيتك.» / “A drawing at true scale, not a photo of your home.” {size}: dimensions only.

| Product (room) | English | Arabic |
|---|---|---|
| `poster` (living) | Framed Poster 30 × 40 cm, to the same scale as the sofa (200 cm wide). | «بوستر بإطار ٣٠ × ٤٠ سم، بنفس مقياس الكنبة (عرضها ٢٠٠ سم).» |
| `canvas` (living) | Canvas Print (portrait) 60 × 90 cm, to the same scale as the sofa (200 cm wide). | «لوحة كانفاس (طولية) ٦٠ × ٩٠ سم، بنفس مقياس الكنبة (عرضها ٢٠٠ سم).» |
| `canvaswide` (living) | Canvas Print (landscape) 90 × 60 cm, to the same scale as the sofa (200 cm wide). | «لوحة كانفاس (عرضية) ٩٠ × ٦٠ سم، بنفس مقياس الكنبة (عرضها ٢٠٠ سم).» |
| `calligraphypanel` (bedroom) | Tall Calligraphy Wall Panel 60 × 120 cm, to the same scale as the bed (160 cm wide). | «لوحة كاليجرافي طولية خشب ٦٠ × ١٢٠ سم، بنفس مقياس السرير (عرضه ١٦٠ سم).» |
| `prayermat` | Personalised Prayer Mat 65 × 115 cm, to the same scale as the floor tiles (60 × 60 cm). | «سجادة صلاة باسمك ٦٥ × ١١٥ سم، بنفس مقياس البلاط (٦٠ × ٦٠ سم).» |
| `mug` (325 ml) | Ceramic Mug 325 ml, to the same scale as the can (6.6 × 11.5 cm). | «مج سيراميك ٣٢٥ مل، بنفس مقياس الكانز (٦٫٦ × ١١٫٥ سم).» |

{thingSize} is fixed per room (so its gender is too).

**Mug.** The desk always draws the 325 ml mug with its size lines (measured: 8.3 cm wide, 9.7 cm tall without the handle). The 440 ml chip stays. Chosen before it is measured, the caption is replaced by `ar.mug440` · The drawing shows the 325 ml mug; the 440 ml one is a little bigger. · «الرسم بيوري مج الـ ٣٢٥ مل، ومج الـ ٤٤٠ مل أكبر منه شوية.» (then `ar.roomNote`). This line and this case go away once the 440 ml mug is measured: it is then drawn and captioned like the 325 ml.

**Known-size labels** (`ar.thing.*`; `{n}` in the page's digits, dimension in `<bdi>`). «ارتفاع» / “high” always means from the floor; «عرض» / “wide” is across.

| Key | English | Arabic | The number is |
|---|---|---|---|
| `ar.thing.sofa` | Sofa: 200 cm wide | «الكنبة: عرض ٢٠٠ سم» | width |
| `ar.thing.sofaBack` | Back: 85 cm high | «الضهر: ارتفاع ٨٥ سم» | top of the sofa back, from the floor |
| `ar.thing.seat` | Seat: 45 cm high | «القعدة: ارتفاع ٤٥ سم» | seat top, from the floor |
| `ar.thing.sideTable` | Side table: 50 cm high | «الترابيزة: ارتفاع ٥٠ سم» | table top, from the floor |
| `ar.thing.switch` | Light switch: 120 cm up | «مفتاح النور: على ارتفاع ١٢٠ سم» | switch centre, from the floor |
| `ar.thing.ceiling` | 270 cm | «٢٧٠ سم» (top of the ruler) | ceiling, from the floor |
| `ar.thing.bed` | Bed: 160 cm wide | «السرير: عرض ١٦٠ سم» | width |
| `ar.thing.headboard` | Headboard: 110 cm high | «ضهر السرير: ارتفاع ١١٠ سم» | top of the headboard, from the floor |
| `ar.thing.mattress` | Mattress: 55 cm high | «المرتبة: ارتفاع ٥٥ سم» | mattress top, from the floor |
| `ar.thing.bedside` | Bedside table: 55 cm high | «الكومودينو: ارتفاع ٥٥ سم» | top, from the floor |
| `ar.thing.lamp` | Lamp: 40 cm tall | «الأباجورة: طولها ٤٠ سم» | the lamp's own height, standing on the bedside table |
| `ar.thing.tile` | Floor tile: 60 × 60 cm | «البلاطة: ٦٠ × ٦٠ سم» | both sides |
| `ar.thing.slippers` | Slippers: 28 cm long | «الشبشب: طوله ٢٨ سم» | length, heel to toe |
| `ar.thing.can` | 330 ml can: 6.6 cm wide, 11.5 cm tall | «كانز ٣٣٠ مل: عرض ٦٫٦، طول ١١٫٥ سم» | width, and its own height on the desk |
| `ar.thing.pencil` | Pencil: 17.5 cm long | «قلم رصاص: طوله ١٧٫٥ سم» | length, lying |

**Ruled by the chief of staff.** On phones the room drawing keeps a fixed height of about 420 px; the window scrolls under it and the footer stays at the bottom, so a small piece stays readable. The height ruler shows in the bedroom too (section 5's living-room-only line is replaced).
