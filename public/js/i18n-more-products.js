/* Strings for «نفس التصميم على منتجات تانية» (one design on more products: owner's approved journey, 29 Nov 2026,
 * issue #73 stages B and C): the editor's button, the product sheet (choose, then check), the cart's group line, its
 * toast with Undo, the suggestions under an item just added and the "⋯" menu's «على منتج تاني». [English, Arabic].
 * Loaded after /js/i18n.js on the editor and the cart (js/more-products.js uses them). */
(function () {
  'use strict';
  const S = window.POD_STRINGS || (window.POD_STRINGS = {});
  Object.assign(S, {
    // Step 1: the editor's button under Add to cart.
    'mp.entry': ['Same design on more products', 'نفس التصميم على منتجات تانية'],
    'mp.entryShort': ['More products', 'منتجات تانية'], // (phones: the floating button over the design)
    // Step 2: choose the products.
    'mp.title': ['Your design on more products', 'نفس التصميم على منتجات تانية'],
    'mp.sub': ['Pick the products. We place your design on each one to fit.', 'اختار المنتجات، وإحنا هنحط التصميم على كل واحد بالمقاس المناسب.'],
    'mp.yours': ['Your design', 'تصميمك'],
    'mp.madeOn': ['Made on: {product}, {colour}', 'معمول على: {product}، {colour}'],
    'mp.chips': ['Kinds of products', 'أنواع المنتجات'],
    'mp.suggested': ['Suggested', 'مقترحة'],
    'mp.all': ['All', 'الكل'],
    'mp.oneTone': ['Engraved in one tone', 'حفر بلون واحد'],
    'mp.needs': ['Needs a change: {reason}', 'محتاج تظبيط: {reason}'],
    'mp.cutPieces.one': ['the cut comes out in {n} pieces', 'القص هيطلع {n} حتت'],
    'mp.cutPieces.two': ['the cut comes out in 2 pieces', 'القص هيطلع حتتين'],
    'mp.cutPieces.few': ['the cut comes out in {n} pieces', 'القص هيطلع {n} حتت'],
    'mp.cutPieces.many': ['the cut comes out in {n} pieces', 'القص هيطلع {n} حتة'],
    'mp.adjust': ['Adjust in the editor', 'ظبّطه في المحرر'],
    'mp.frontOnly': ['Front only', 'الوش بس'],
    // «محتاج تظبيط: …»: the editor's own checks on the design fitted on that product.
    'mp.reason.blurry': ['the photo would print blurry at this size', 'الصورة هتطلع مش واضحة على المقاس ده'],
    'mp.reason.tiny': ['some text would print too small to read', 'في كلام هيطلع صغير أوي'],
    'mp.reason.edge': ['part of it comes too close to the edge', 'جزء منه هييجي قريب أوي من الحافة'],
    'mp.none': ['None of the other products can take this design.', 'مفيش منتجات تانية تنفع للتصميم ده.'],
    'mp.picked.one': ['1 product', 'منتج واحد'],
    'mp.picked.two': ['2 products', 'منتجين'],
    'mp.picked.few': ['{n} products', '{n} منتجات'],
    'mp.picked.many': ['{n} products', '{n} منتج'],
    'mp.pickNone': ['Tick the products you want', 'علّم على المنتجات اللي عايزها'],
    'mp.next': ['Next: check them', 'التالي: راجعهم'],
    'mp.close': ['Close', 'اقفل'],
    // Step 3: check before adding.
    'mp.reviewTitle': ['Check before adding', 'راجعهم قبل ما تضيفهم'],
    'mp.reviewSub': ['This is how each one will be printed. Pick a colour and size where there is one.', 'كده هيتطبع كل واحد. اختار اللون والمقاس لو فيه.'],
    'mp.colour': ['Colour', 'اللون'],
    'mp.labelled': ['{label}: {name}', '{label}: {name}'],
    'mp.current': ['The one you’re designing now', 'اللي بتصممه دلوقتي'],
    'mp.max': ['Up to {n} products at a time', 'لحد {n} منتجات في المرة'],
    'mp.size': ['Size', 'المقاس'],
    'mp.remove': ['Remove', 'شيل'],
    'mp.removeOne': ['Remove {product}', 'شيل {product}'],
    'mp.note1': ['Each product is its own copy. To change one, use Edit design on it in the cart; the others stay as they are.', 'كل منتج نسخة لوحده. لو عايز تظبط واحد، دوس «تعديل التصميم» عليه في السلة، والباقي مش هيتغير.'],
    'mp.note2': ['They all arrive together, in the same order.', 'كلهم هيوصلوا مع بعض في نفس الطلب.'],
    'mp.note3': ['Our team checks each piece before printing.', 'فريقنا هيراجع كل قطعة قبل الطباعة.'],
    'mp.back': ['Back', 'رجوع'],
    'mp.add': ['Add {n} to cart · {sum}', 'ضيف {n} للسلة، {sum}'],
    'mp.adding': ['Preparing {i} of {n}…', 'بنجهّز {i} من {n}…'],
    'mp.failed': ['{product} wasn’t added: {msg}', '{product} ماتضافش: {msg}'],
    'mp.rowFailed': ['Not added: {msg}', 'ماتضافش: {msg}'],
    'mp.retry': ['Try again: add {n} · {sum}', 'حاول تاني: ضيف {n}، {sum}'],
    'mp.tooMany': ['You’ve added a lot of designs just now. Wait a few minutes, then try again.', 'ضفت تصميمات كتير في وقت قصير. استنى كام دقيقة وحاول تاني.'],
    'mp.partly': ['The others are in your cart.', 'الباقي اتضاف للسلة.'],
    // Step 4: the cart, after adding.
    'mp.group.two': ['Same design on 2 products', 'نفس التصميم على منتجين'],
    'mp.group.few': ['Same design on {n} products', 'نفس التصميم على {n} منتجات'],
    'mp.group.many': ['Same design on {n} products', 'نفس التصميم على {n} منتج'],
    'mp.groupSub': ['Each one can be edited on its own', 'كل واحد تقدر تعدّله لوحده'],
    'mp.added.one': ['1 product added to your cart', 'اتضاف منتج واحد للسلة'],
    'mp.added.two': ['2 products added to your cart', 'اتضافوا منتجين للسلة'],
    'mp.added.few': ['{n} products added to your cart', 'اتضافوا {n} منتجات للسلة'],
    'mp.added.many': ['{n} products added to your cart', 'اتضافوا {n} منتج للسلة'],
    'mp.undo': ['Undo', 'تراجع'],
    'mp.undone': ['Taken out of your cart', 'اتشالوا من السلة'],
    // Step 5: under an item just added.
    'mp.suggest': ['Also put it on', 'حطّ تصميمك كمان على'],
    'mp.allProducts': ['All products', 'كل المنتجات'],
    'mp.plus': ['Add', 'ضيف'],
    'mp.plusOne': ['Add {product}', 'ضيف {product}'],
    // The cart's "⋯" menu (was «نسخة أخرى» / "Duplicate"), and the help line under the items that named it.
    'mp.cartMenu': ['On another product', 'على منتج تاني'],
    'mp.cartNote': [
      'Change how many with <strong>−</strong> and <strong>+</strong>. Other sizes or colours of the same design? Use <strong>Edit design</strong> and set the quantities under the product; the price covers every piece. <strong>On another product</strong> (in “⋯”) puts the same design on other products, each one its own copy.',
      'غيّر العدد بـ <strong>−</strong> و<strong>+</strong>. محتاج مقاسات أو ألوان تانية من نفس التصميم؟ اضغط <strong>تعديل التصميم</strong> واكتب الكميات تحت المنتج؛ السعر بيشمل كل القطع. و<strong>على منتج تاني</strong> (في «⋯») بيحط نفس التصميم على منتجات تانية، كل واحد نسخة لوحده.',
    ],
  });
})();
