/* Strings of «شوفه في مكانك» / "View in your room" (issue #323): the button, the camera view's words, the code card's and the
 * sheet's words, the colour note, and the tab «في أوضة» / "In a room" (the room, its size words, its caption and the labels of the
 * things of known size). [English, Arabic]. Loaded after /js/i18n.js and before the files that use the keys
 * (public/js/room-draw.js now; the window, the pages and the editor later). The keys and the words are Management's approved
 * design (his yes, 5 Dec 2026: "A. Yes for all…", V3 b the cream wall), the "Words" table of the editor's build notes, letter
 * for letter; three dots are the one character "…" and English never uses «…» (the English colour note says “{tab}”).
 *
 * Wording rules: a piece is «بتتعمل مخصوص ليك» / "made just for you" (never «بينتج» here: that stays in the five texts of
 * #246 only); a printer or workshop is «المطبعة / الورشة», never «مورد»; the shop takes prepayment only, so there is no word
 * here about paying on delivery. Numbers go through POD.num / POD.t (Arabic digits in Arabic, «سم» last); a placeholder is the
 * syntax POD.t fills ({p}, {size}, {product}, {tab}); every dimension is put inside <bdi> by the code that shows it.
 *
 * The four keys at the end of the block are the drawing's own, not in the approved table: the unit words and the dimension
 * line the drawing needs ("45 cm", "40 × 60 cm", "325 ml") so no word has to live inside the code (editor chat, #323).
 * ar.thing.* are whole labels with their numbers, as the table has them. */
(function () {
  'use strict';
  const S = window.POD_STRINGS || (window.POD_STRINGS = {});
  Object.assign(S, {
    // ---- The button, the loading and the camera view (the window and the pages; the camera view is the main chat's and the window's) ----
    'ar.btn': ['View in your room', 'شوفه في مكانك'],
    'ar.btnRoom': ['See it in a room', 'شوفه في أوضة'],
    'ar.btnSub': ['See your piece at its real size before you order. It\'s made just for you.', 'شوف قطعتك بمقاسها الحقيقي قبل ما تطلبها. بتتعمل مخصوص ليك.'],
    'ar.loading': ['Getting your piece ready at its real size…', 'بنجهّز قطعتك بمقاسها الحقيقي…'],
    'ar.pct': ['{p}%', '{p}٪'],
    'ar.camera': ['Allow the camera when your browser asks, to see the piece in your room.', 'اسمح بالكاميرا لما المتصفح يسألك، عشان تشوف القطعة في مكانك.'],
    'ar.hint.wall': ['Move your phone slowly and point it at the wall', 'حرّك موبايلك ببطء ووجّهه على الحيطة'],
    'ar.hint.floor': ['Move your phone slowly and point it at the floor', 'حرّك موبايلك ببطء ووجّهه على الأرض'],
    'ar.hint.table': ['Move your phone slowly and point it at the table', 'حرّك موبايلك ببطء ووجّهه على الترابيزة'],
    'ar.placed': ['Drag it to move it. This is its real size.', 'اسحبها بصباعك عشان تحركها. ده مقاسها الحقيقي.'],
    'ar.sizeNow': ['{size}', '{size}'],
    'ar.lost.wall': ['Lost the wall. Point your phone back at it slowly.', 'تهنا عن الحيطة. رجّع الموبايل عليها ببطء.'],
    'ar.lost.floor': ['Lost the floor. Point your phone back at it slowly.', 'تهنا عن الأرض. رجّع الموبايل عليها ببطء.'],
    'ar.lost.table': ['Lost the table. Point your phone back at it slowly.', 'تهنا عن الترابيزة. رجّع الموبايل عليها ببطء.'],
    'ar.hard': ['A plain wall is hard to find. Turn on more light or point at a frame or a switch.', 'الحيطة السادة صعب نلاقيها. نوّر الأوضة أكتر أو وجّه على برواز أو مفتاح نور.'],
    'ar.back': ['Back from the camera. Change the size or colour here and look again.', 'رجعت من الكاميرا. غيّر المقاس أو اللون هنا وبصّ تاني.'],
    'ar.iosAfter': ['When you\'re done, change the size or colour here and look again.', 'لما تخلص، غيّر المقاس أو اللون هنا وبصّ تاني.'],
    'ar.again': ['Look again', 'بصّ تاني'],
    'ar.failed': ['The camera didn\'t open. If your browser asked about the camera, allow it and try again, or see it in a room.', 'الكاميرا مافتحتش. لو المتصفح سألك عن الكاميرا اسمح بيها وجرّب تاني، أو شوفه في أوضة.'],
    'ar.prepFailed': ['We couldn\'t get your piece ready. Try again.', 'معرفناش نجهّز قطعتك. جرّب تاني.'],
    'ar.noAr': ['Your phone can\'t open the camera view for this, so here is a room at the real size.', 'موبايلك مش بيفتح الكاميرا للقطع دي، فرسمنالك أوضة بالمقاس الحقيقي.'],
    'ar.inapp.title': ['Open in Safari to see it in your room', 'افتحها في Safari عشان تشوفه في مكانك'],
    'ar.inapp.titleAndroid': ['Open in Chrome to see it in your room', 'افتحها في Chrome عشان تشوفه في مكانك'],
    'ar.inapp.how': ['Tap ⋯ at the top, then “Open in browser”. Or copy the link and paste it there.', 'دوس على ⋯ فوق واختار «Open in browser»، أو انسخ الرابط وحطه هناك.'],
    'ar.inapp.howAndroid': ['Tap ⋮ at the top, then “Open in browser”. Or copy the link and paste it there.', 'دوس على ⋮ فوق واختار «Open in browser»، أو انسخ الرابط وحطه هناك.'],
    'ar.inapp.copyDesign': ['Copy a link to your design', 'انسخ رابط تصميمك'],
    'ar.qr.title': ['Scan with your phone to see your piece on your wall', 'امسح الكود بموبايلك وشوف قطعتك على حيطتك'],
    'ar.qr.titleFloor': ['Scan with your phone to see your piece on your floor', 'امسح الكود بموبايلك وشوف قطعتك على الأرض'],
    'ar.qr.titleTable': ['Scan with your phone to see your piece on your table', 'امسح الكود بموبايلك وشوف قطعتك على ترابيزتك'],
    'ar.qr.line': ['Same design, size and colour. A phone that can\'t open the camera view shows a room instead.', 'نفس التصميم والمقاس واللون. الموبايل اللي مش بيفتح الكاميرا هيوريك أوضة بدالها.'],
    'ar.qr.make': ['Make the code', 'اعمل الكود'],
    'ar.qr.makeNote': ['This saves a private link to your design.', 'ده بيحفظ رابط خاص لتصميمك.'],
    'ar.qr.making': ['Making the code…', 'بنعمل الكود…'],
    'ar.colourNote': ['This shows the size and the place. Light changes colours, so check them in “{tab}”.', 'ده بيوريك المقاس والمكان. النور بيغيّر الألوان، فشوف الألوان في «{tab}».'],
    'ar.colourNote.short': ['This shows the size and the place. Light changes colours.', 'ده بيوريك المقاس والمكان. النور بيغيّر الألوان.'],
    'ar.lines': ['Size lines', 'خطوط المقاس'],
    'ar.orderThis': ['Order this size', 'اطلبه بالمقاس ده'],
    // ---- The tab «في أوضة»: its name, the rooms, the size words and the caption (this file's drawing, public/js/room-draw.js) ----
    'ar.roomTab': ['In a room', 'في أوضة'],
    'ar.room.living': ['Living room', 'الصالة'],
    'ar.room.bedroom': ['Bedroom', 'أوضة النوم'],
    'ar.room.prayer': ['Prayer corner', 'ركن الصلاة'],
    'ar.room.desk': ['Desk', 'المكتب'],
    'ar.depth': ['4 cm deep', 'عمق ٤ سم'],
    'ar.thick': ['1.8 cm thick', 'سُمك ١٫٨ سم'],
    'ar.size.mug325': ['325 ml, 8.3 cm wide, 9.7 cm tall without the handle', '٣٢٥ مل، عرض ٨٫٣ سم، طول ٩٫٧ سم من غير الودن'],
    'ar.roomCaption.living': ['{product} {size}, to the same scale as the sofa (200 cm wide).', '{product} {size}، بنفس مقياس الكنبة (عرضها ٢٠٠ سم).'],
    'ar.roomCaption.bedroom': ['{product} {size}, to the same scale as the bed (160 cm wide).', '{product} {size}، بنفس مقياس السرير (عرضه ١٦٠ سم).'],
    'ar.roomCaption.prayer': ['{product} {size}, to the same scale as the floor tiles (60 × 60 cm).', '{product} {size}، بنفس مقياس البلاط (٦٠ × ٦٠ سم).'],
    'ar.roomCaption.desk': ['{product} {size}, to the same scale as the can (6.6 × 11.5 cm).', '{product} {size}، بنفس مقياس الكانز (٦٫٦ × ١١٫٥ سم).'],
    'ar.roomNote': ['A drawing at true scale, not a photo of your home.', 'رسم بالمقاس الحقيقي، مش صورة لبيتك.'],
    'ar.mug440': ['The drawing shows the 325 ml mug; the 440 ml one is a little bigger.', 'الرسم بيوري مج الـ ٣٢٥ مل، ومج الـ ٤٤٠ مل أكبر منه شوية.'],
    'ar.mug440cam': ['The camera view is for the 325 ml mug for now. Choose 325 ml to see it on your table.', 'الكاميرا متاحة لمج الـ ٣٢٥ مل دلوقتي. اختار ٣٢٥ مل عشان تشوفه على ترابيزتك.'],
    // ---- The labels of the things of known size (the label pills in the drawing) ----
    'ar.thing.sofa': ['Sofa: 200 cm wide', 'الكنبة: عرض ٢٠٠ سم'],
    'ar.thing.sofaBack': ['Back: 85 cm high', 'الضهر: ارتفاع ٨٥ سم'],
    'ar.thing.seat': ['Seat: 45 cm high', 'القعدة: ارتفاع ٤٥ سم'],
    'ar.thing.sideTable': ['Side table: 50 cm high', 'الترابيزة: ارتفاع ٥٠ سم'],
    'ar.thing.switch': ['Light switch: 120 cm up', 'مفتاح النور: على ارتفاع ١٢٠ سم'],
    'ar.thing.ceiling': ['270 cm', '٢٧٠ سم'],
    'ar.thing.bed': ['Bed: 160 cm wide', 'السرير: عرض ١٦٠ سم'],
    'ar.thing.headboard': ['Headboard: 110 cm high', 'ضهر السرير: ارتفاع ١١٠ سم'],
    'ar.thing.mattress': ['Mattress: 55 cm high', 'المرتبة: ارتفاع ٥٥ سم'],
    'ar.thing.bedside': ['Bedside table: 55 cm high', 'الكومودينو: ارتفاع ٥٥ سم'],
    'ar.thing.lamp': ['Lamp: 40 cm tall', 'الأباجورة: طولها ٤٠ سم'],
    'ar.thing.tile': ['Floor tile: 60 × 60 cm', 'البلاطة: ٦٠ × ٦٠ سم'],
    'ar.thing.slippers': ['Slippers: 28 cm long', 'الشبشب: طوله ٢٨ سم'],
    'ar.thing.can': ['330 ml can: 6.6 cm wide, 11.5 cm tall', 'كانز ٣٣٠ مل: عرض ٦٫٦، طول ١١٫٥ سم'],
    'ar.thing.pencil': ['Pencil: 17.5 cm long', 'قلم رصاص: طوله ١٧٫٥ سم'],
    // ---- The drawing's own unit words (not in the approved table; see the header) ----
    'ar.cm': ['{n} cm', '{n} سم'],
    'ar.ml': ['{n} ml', '{n} مل'],
    'ar.dims': ['{w} × {h} cm', '{w} × {h} سم'],
    'ar.sizeJoin': ['{dims}, {more}', '{dims}، {more}'],
  });
})();
