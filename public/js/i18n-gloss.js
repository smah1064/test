/* Strings for the 3D raised gloss («لمعة بارزة 3D», issue #306), stage B1: the option row, the Print | Gloss switch,
 * the Gloss layer, the tick row and the layer tags in the editor. [English, Arabic]. Loaded after /js/i18n.js and before
 * /js/editor.js (public/editor.html). The keys and words are the approved build file's "Wording" table (owner's yes,
 * 5 Dec 2026), grouped the way that table groups them; only the keys the editor needs for these parts are here. The
 * later stages (the coverage meter, the checks, the preview, the proof) add their own keys in their own block.
 *
 * Wording rules (build file point 14): «بينتج مخصوص ليك» never "we print"; a printer or workshop is «المطبعة / الورشة»,
 * never «مورد»; no word about cash on delivery (prepayment only); no word about extra days (Management 5 Dec, his "B":
 * raised gloss adds no delivery time, so `gloss.days` says only «بينتج مخصوص ليك.»). `gloss.name`, `gloss.nameSub`,
 * `gloss.help` and `gloss.choice.*` are also served with the product's option (src/gloss.js); they are repeated here
 * only so a screen that has the product but not its option text can still read them.
 *
 * Stage B2 adds the meter, the zone labels and legend, the checks and the stop toast (the block at the end).
 * Reused, not repeated: `emb.print` (the Print half), `cp.undo` (the toast's Undo), `check.nothing`.
 * Where the editor puts these: public/js/editor.js, section "Raised gloss (#306)". */
(function () {
  'use strict';
  const S = window.POD_STRINGS || (window.POD_STRINGS = {});
  Object.assign(S, {
    // ---- The option row (build file point 1) ----
    'gloss.name': ['3D raised gloss', 'لمعة بارزة 3D'],
    'gloss.nameSub': ['Raised spot UV', 'سبوت يو في بارز'],
    'gloss.help': ['A clear raised shine you can feel, only on the parts you choose: a name, a logo or a border.', 'لمعة شفافة بارزة بتحسّها بإيدك، على الأجزاء اللي تختارها بس: اسم أو لوجو أو إطار.'],
    'gloss.choice.none': ['No gloss', 'من غير لمعة'],
    'gloss.choice.front': ['Front', 'الأمام'],
    'gloss.choice.both': ['Both sides', 'الوجهين'],
    'gloss.choice.cover': ['Cover', 'الغلاف'],
    // (Management 5 Dec, "B": no extra days. The old line said "+3 working days"; it is not shown.)
    'gloss.days': ['Produced for you.', 'بينتج مخصوص ليك.'],

    // ---- Turning it on: what changes and what is greyed (point 2) ----
    'gloss.why': ['The shine shows best, and sticks best, on a matte surface.', 'اللمعة بتبان وبتلزق أحسن على السطح المط.'],
    'gloss.whyPaper': ['{papers} don\'t work with gloss: the shine shows best, and sticks best, on a matte surface.', '{papers} مش مع اللمعة: اللمعة بتبان وبتلزق أحسن على السطح المط.'],
    'gloss.tag': ['Not with gloss', 'مش مع اللمعة'],
    'gloss.included': ['Matte lamination is included in the price.', 'السلوفان المط داخل في السعر.'],
    'gloss.changed': ['We changed {what} for the gloss.', 'خلّينا {what} عشان اللمعة.'],
    'gloss.what.paper': ['the paper to matte', 'الورق مط'],
    'gloss.what.lam': ['the lamination to matte', 'السلوفان مط'],
    'gloss.what.both': ['the paper and the lamination to matte', 'الورق والسلوفان مط'],

    // ---- Sides and the Print | Gloss switch (points 3 and 4) ----
    // ({side} in a sentence: the Arabic «الأمام» / «الخلف» stay on tabs and chips only.)
    'gloss.side.front': ['front', 'الوش الأمامي'],
    'gloss.side.back': ['back', 'الوش الخلفي'],
    'gloss.side.cover': ['cover', 'الغلاف'],
    'gloss.side.inside': ['inside', 'الوش اللي من جوه'],
    'gloss.noSide': ['This side can\'t take gloss: {why}.', 'الوش ده مش بياخد لمعة: {why}.'],
    'gloss.sideWhy.fold': ['it is the inside page', 'ده الوش اللي من جوه'],
    'gloss.layer': ['Gloss', 'لمعة'],
    // (The panel heading on a computer; English uses the side's tab name: "Front gloss". Arabic: «لمعة الوش الأمامي».)
    'gloss.layerName': ['{side} gloss', 'لمعة {side}'],
    'gloss.printNote': ['Gloss is on for the {side}. Tap Gloss to choose what shines.', 'اللمعة شغالة على {side}. دوس لمعة عشان تختار إيه اللي يلمع.'],
    'gloss.empty': ['Nothing shines yet. Tap any word or logo.', 'لسه مفيش حاجة بتلمع. دوس على أي كلمة أو لوجو.'],
    'gloss.follows': ['The gloss follows a word if you change or move it.', 'اللمعة بتمشي مع الكلمة لو غيّرتها أو حرّكتها.'],
    'gloss.layerNote': ['Tap any word, shape or logo to make it shine. Your print stays visible underneath.', 'دوس على أي كلمة أو شكل أو لوجو عشان يلمع. الطباعة بتفضل ظاهرة تحتها.'],

    // ---- Choosing what shines (point 5) and the layers panel ----
    'gloss.toggle': ['Gloss on this', 'اللمعة على ده'],
    'gloss.only': ['Gloss-only shape', 'شكل لمعة بس'],
    'gloss.ltag': ['Gloss', 'لمعة'],
    'gloss.photo': ['Photos can\'t take raised gloss. Use a logo with a transparent background, or a shape.', 'الصور مش بتاخد لمعة بارزة. استخدم لوجو بخلفية شفافة أو شكل.'],
    'gloss.logo': ['This logo has a transparent background: its whole solid shape will shine.', 'اللوجو ده بخلفية شفافة: الشكل كله هيلمع.'],

    // ---- Stage B2 (#306 build file points 7 to 10): the meter, the no-gloss zones, the checks and the stop on add to cart ----
    // The coverage meter. `gloss.meter.busy` is ours (the build file says «—» and an empty bar while drawing, without a key: the
    // «٪» of `gloss.meter` would sit after a dash, so the sentence has its own form).
    'gloss.meter': ['Gloss covers {pct}% of the {side}', 'اللمعة على {pct}٪ من {side}'],
    'gloss.meter.busy': ['Gloss covers — of the {side}', 'اللمعة على — من {side}'],
    'gloss.meter.ok': ['Good', 'تمام'],
    'gloss.meter.warnTag': ['A lot of gloss', 'لمعة كتير'],
    'gloss.meter.stopTag': ['Too much gloss', 'لمعة كتير أوي'],
    'gloss.meter.warn': ['A lot of gloss: the cards can stick together. Use less.', 'لمعة كتير: الكروت ممكن تلزق في بعض. قلّلها.'],
    'gloss.meter.stop': ['Too much gloss. It must be under {pct}% to go on.', 'لمعة كتير أوي. لازم تبقى أقل من {pct}٪ عشان تكمّل.'],
    // The legend (in the print check) and the labels on the bands.
    'gloss.legend': ['No gloss here', 'ممنوع اللمعة هنا'],
    'gloss.legendGloss': ['Gloss', 'لمعة'],
    'gloss.legendFold': ['Fold: no gloss', 'طيّة: ممنوع اللمعة'],
    'gloss.zone.edge': ['Edge', 'حافة'],
    'gloss.zone.fold': ['Fold', 'طيّة'],
    // A text size in points, counted like the other counted words (one / two / 3 to 10 / 11 and more; English: one / other).
    'gloss.pt.one': ['1 pt', 'نقطة واحدة'],
    'gloss.pt.two': ['{n} pt', 'نقطتين'],
    'gloss.pt.few': ['{n} pt', '{n} نقط'],
    'gloss.pt.many': ['{n} pt', '{n} نقطة'],
    // The checks (the list in the print check and the "please check" dialog).
    'gloss.check.textStop': ['{name} is too small for gloss ({pt}). It must be at least {min} to go on.', '{name} صغير أوي على اللمعة ({pt}). لازم يبقى {min} على الأقل عشان تكمّل.'],
    'gloss.check.textWarn': ['Gloss on {name} ({pt}) may look unclear. {min} or more is best.', 'اللمعة على {name} ({pt}) ممكن تطلع مش واضحة. الأفضل {min} أو أكتر.'],
    'gloss.check.gap': ['The gap between {a} and {b} is small ({mm} mm). Leave {min} mm so the two shines don\'t join.', 'الفاصل بين {a} و{b} صغير ({mm} مم). سيب {min} مم على الأقل عشان اللمعتين ما يلزقوش في بعض.'],
    'gloss.check.edge': ['{name} is too close to the edge. Gloss must stay {mm} mm from the edge.', '{name} قريب من الحافة. اللمعة لازم تبعد {mm} مم عن الحافة.'],
    'gloss.check.fold': ['{name} is on the fold. Keep {mm} mm next to the fold free of gloss.', '{name} على الطيّة. سيب {mm} مم جنب الطيّة من غير لمعة.'],
    'gloss.check.big': ['Printers advise against big solid gloss areas ({w} × {h} mm). Split it up or add a pattern.', 'المطابع بتنصح تتجنّب مساحات اللمعة الكبيرة المصمتة ({w} × {h} مم). قسّمها أو اعمل فيها شكل.'],
    'gloss.check.more': ['and {n} more like this.', 'و{n} حاجة تانية زي دي.'],
    // The red toast when a stop blocks "Add to cart" (counts the stops only; the chip counts stops and warnings).
    'gloss.stop.one': ['One thing about the gloss on the {side} must be fixed before you add to cart.', 'في حاجة واحدة في اللمعة على {side} لازم تتصلّح قبل ما تضيف للسلة.'],
    'gloss.stop.two': ['Two things about the gloss on the {side} must be fixed before you add to cart.', 'في حاجتين في اللمعة على {side} لازم يتصلّحوا قبل ما تضيف للسلة.'],
    'gloss.stop.few': ['{n} things about the gloss on the {side} must be fixed before you add to cart.', 'في {n} حاجات في اللمعة على {side} لازم يتصلّحوا قبل ما تضيف للسلة.'],
    'gloss.stop.many': ['{n} things about the gloss on the {side} must be fixed before you add to cart.', 'في {n} حاجة في اللمعة على {side} لازم يتصلّحوا قبل ما تضيف للسلة.'],

    // ---- The preview (point 11) and the proof (point 12, "The proof page and the printer's file"), stage D ----
    // (Also loaded by public/cart.html and public/proof.html, which show the proof. The proof's gloss row uses `gloss.name`
    // as its label and the chosen choice's own name as its value.)
    'gloss.pv.tab': ['Gloss', 'اللمعة'],
    'gloss.view.art': ['Artwork', 'التصميم'],
    'gloss.view.only': ['Gloss only', 'اللمعة بس'],
    'gloss.view.over': ['Gloss over the artwork', 'اللمعة فوق التصميم'],
    'gloss.pv.note': ['The preview is a guide, not an exact replica. Fine details, small text and the amount of gloss may look different.', 'المعاينة للتوضيح، مش نسخة طبق الأصل. التفاصيل الصغيرة والكلام الصغير وكمية اللمعة ممكن يبانوا مختلفين.'],
    'gloss.pv.turn': ['Turn the card to see the shine.', 'لفّ الكارت عشان تشوف اللمعة.'],
    'gloss.pv.none': ['Nothing shines yet.', 'لسه مفيش حاجة بتلمع.'],
    'gloss.proof.title': ['Gloss proof', 'بروفة اللمعة'],
    'gloss.proof.lam': ['Lamination', 'السلوفان'],
    'gloss.proof.lamValue': ['Matte (included)', 'مط (داخل في السعر)'],
    'gloss.proof.ok': ['I\'ve previewed the design and the gloss, and I approve where the gloss goes.', 'شفت التصميم واللمعة في المعاينة ووافقت على مكان اللمعة.'],

    // ---- The gloss warnings the customer accepted, on the proof and in the dashboard (point 10: "The warnings go with the design in
    // clientChecks"). The editor sends one id per kind (src/preflight.js CLIENT_IDS); the sentences are the editor's approved ones
    // (gloss.check.*, gloss.meter.warn) with the numbers as numbers, the way every `pf.*` line is written (pf.tinyText: «{pt} نقطة»).
    'pf.glossText': ['Gloss on “{name}” ({pt} pt) may look unclear. {min} pt or more is best.', 'اللمعة على «{name}» ({pt} نقطة) ممكن تطلع مش واضحة. الأفضل {min} نقطة أو أكتر.'],
    'pf.glossGap': ['The gap between the gloss on “{a}” and “{b}” is small ({mm} mm). {min} mm or more keeps the two shines apart.', 'الفاصل بين لمعة «{a}» و«{b}» صغير ({mm} مم). {min} مم على الأقل عشان اللمعتين ما يلزقوش في بعض.'],
    'pf.glossBig': ['A big solid gloss area ({w} × {h} mm): printers advise against it.', 'مساحة لمعة كبيرة مصمتة ({w} × {h} مم): المطابع بتنصح تتجنّبها.'],
    'pf.glossCover': ['A lot of gloss ({percent}% of the side): the cards can stick together.', 'لمعة كتير ({percent}٪ من الوش): الكروت ممكن تلزق في بعض.'],
    // #340 F6b (Management, 6 Dec 2026: "Yes and do recommended for all"): the finish warnings she accepted, one id per kind, the finish named (words of the
    // customer's page when she added to cart, as `name` is), numbers as numbers. The same sentences as the editor's `finish.check.*` / `finish.meter.*`. The four
    // `pf.gloss*` above stay: an order saved before #340 keeps its line.
    'pf.finishText': ['“{name}” ({pt} pt) may not come out clear in {finish}. {min} pt or more is best.', '«{name}» ({pt} نقطة) ممكن مايطلعش واضح بـ {finish}. الأفضل {min} نقطة أو أكتر.'],
    'pf.finishGap': ['The gap between “{a}” and “{b}” in {finish} is small ({mm} mm). Leave {min} mm so they don\'t join.', 'الفاصل بين «{a}» و«{b}» في {finish} صغير ({mm} مم). سيب {min} مم على الأقل عشان ما يلزقوش في بعض.'],
    'pf.finishMix': ['“{a}” and “{b}” have different finishes and are very close ({mm} mm). Leave {min} mm between them.', '«{a}» و«{b}» بتشطيبين مختلفين وقريبين أوي من بعض ({mm} مم). سيب {min} مم بينهم.'],
    'pf.finishBig': ['A big solid area of {finish} ({w} × {h} mm): printers and workshops advise against it.', 'مساحة كبيرة مصمتة من {finish} ({w} × {h} مم): المطابع والورش بتنصح تتجنّبها.'],
    'pf.finishCover': ['A lot of {finish} ({percent}% of the {panel}). Use less so it comes out well.', '{finish} كتير ({percent}٪ من {panel}). قلّل عشان يطلع مظبوط.'],
    'pf.finishWhite': ['“{name}” is white foil on a white or cream paper: it will hardly show.', '«{name}» فويل أبيض على ورق أبيض أو كريمي: مش هيبان تقريبًا.'],
    'pf.blackPhotos': ['Photos are not made on the black card: {n} hidden.', 'الصور مش بتتعمل على الكارت الأسود: {n} متخبّي.'],
    // #340 F8a (Management, 6 Dec 2026, "Yes and do recommended for all"; build file part 14, copied): the preview's chips, the «التشطيبات» tab, the hints.
    // (`finish.words`, `black.pv.note`, `pv.no3d`, `pv.drag` and `gloss.view.art` are already in i18n.js / above.)
    'finish.view.all': ['All', 'الكل'],
    'finish.view.only': ['Finishes only', 'التشطيبات بس'],
    'finish.view.over': ['Finishes over the artwork', 'التشطيبات فوق التصميم'],
    'finish.pv.tab': ['Finishes', 'التشطيبات'],
    'finish.pv.note': ['The preview is a guide, not an exact replica. Fine details, small text and how strong the shine is may look different.', 'المعاينة للتوضيح، مش نسخة طبق الأصل. التفاصيل الصغيرة والكلام الصغير وقوة اللمعة ممكن يبانوا مختلفين.'],
    'finish.pv.inkOnly': ['This view shows the print colours only, without the finishes.', 'المعاينة دي بتورّي ألوان الطباعة بس، من غير التشطيبات.'],
    'finish.pv.closer': ['Tap a finish to see it up close.', 'دوس على تشطيب عشان تشوفه عن قرب.'],
    'finish.pv.turn.sheet': ['Turn the sheet to see the finishes catch the light.', 'لفّ الورقة عشان تشوف التشطيبات في النور.'],
    'finish.pv.turn.folder': ['Turn the folder to see the finishes catch the light.', 'لفّ الفولدر عشان تشوف التشطيبات في النور.'],
    'finish.pv.to3d': ['See it move in 3D', 'شوفها بتتحرك في ثلاثي الأبعاد'],
    'finish.pv.no3d': ['The Realistic view shows your finishes.', 'المعاينة الواقعية بتورّيك التشطيبات.'],
    'finish.more.one': ['and 1 more', 'وواحد كمان'],
    'finish.more.two': ['and 2 more', 'واتنين كمان'],
    'finish.more.few': ['and {n} more', 'و{n} كمان'],
    'finish.more.many': ['and {n} more', 'و{n} كمان'],
  });
})();
