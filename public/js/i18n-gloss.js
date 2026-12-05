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
  });
})();
