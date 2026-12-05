/*
 * Admin → «أضف هدية» / "Add a gift" (Gifts, release 1; owner's design of 29 Nov 2026, screen "1b. Adding a gift"):
 * the dialog Management opens from an order to add a free gift before it ships (public/js/admin-gifts.js). English and
 * Egyptian Arabic; the people who run the shop are «الإدارة» / "Management"; the site is never «محل»; in Arabic the list
 * separator is «، » (never "·" next to digits). A stock item's units and quantities are the stock screen's own words
 * (fin.unit.*, fin.u.* in i18n-admin-finance.js).
 */
Object.assign(window.POD_STRINGS, {
  // ---------- The dialog ----------
  // (The order number as the dashboard writes it: «#١٠١٦» kept in its own direction inside the Arabic line.)
  'giftDlg.title': ['Add a gift to order {no}', 'أضف هدية للطلب ⁦#{no}⁩'],
  'giftDlg.lead': ['Free for the customer, made and packed with the order', 'مجانًا للعميل، بتتعمل وتتغلف مع طلبه'],
  'giftDlg.kind': ['What kind of gift?', 'نوع الهدية'],
  'giftDlg.k.copy': ['Another copy of an item', 'نسخة تانية من قطعة'],
  'giftDlg.k.copyNote': ['The same design, made again', 'نفس التصميم، بيتعمل تاني'],
  'giftDlg.k.extra': ['A plain extra', 'حاجة زيادة من المخزون'],
  'giftDlg.k.extraNote': ['A sticker pack, a keychain, a card…', 'باكو استيكرز، ميدالية، كارت…'],
  'giftDlg.k.design': ['The customer\'s design on another product', 'تصميم العميل على منتج تاني'],
  'giftDlg.k.ready': ['A ready design', 'تصميم جاهز'],
  'giftDlg.soon': ['Coming soon', 'قريبًا'],
  // A copy of an item
  'giftDlg.item': ['Which item?', 'أنهي قطعة؟'],
  // (Two cards that read the same, two mugs: each says its number in the order. QA #99, G-10.)
  'giftDlg.itemNo': ['Item {n} in the order', 'القطعة {n} في الطلب'],
  // (Every piece made already: the copy has to be made, so the order waits for it again. QA #99, G-10.)
  'giftDlg.remake': ['Every piece of this order is ready. The gift has to be made first, so the order goes back to waiting until it is.', 'الطلب ده كل قطعه جاهزة. الهدية هتتعمل الأول، فالطلب هيرجع «مستني» لحد ما تخلص.'],
  'giftDlg.firstSize': ['In its first colour and size', 'بأول لون ومقاس فيها'],
  'giftDlg.notCopyable': ['Name lists, photo sets, books, gang sheets and gifts can\'t be copied.', 'قايمة الأسامي ومجموعة الصور والكتب وشيتات الطباعة والهدايا ماينفعش يتعمل منها نسخة.'],
  'giftDlg.noCopyable': ['No item in this order can be copied as a gift.', 'مفيش قطعة في الطلب ده ينفع يتعمل منها نسخة هدية.'],
  'giftDlg.qtyCopy': ['How many?', 'كام قطعة'],
  'giftDlg.qtyHint': ['From 1 to 20', 'من ١ لـ ٢٠'],
  'giftDlg.less': ['One less', 'واحدة أقل'],
  'giftDlg.more': ['One more', 'واحدة زيادة'],
  // A plain extra from stock
  'giftDlg.material': ['What to give?', 'هتدي إيه؟'],
  'giftDlg.left': ['{qty} left', 'فاضل {qty}'],
  'giftDlg.leftNeg': ['Below zero: {qty}', 'بالسالب: {qty}'],
  'giftDlg.qtyExtra': ['How many?', 'الكمية'],
  'giftDlg.qtyHintDec': ['A number like 1 or 0.5', 'رقم زي ١ أو ٠٫٥'],
  'giftDlg.qtyHintLeft': ['From 1 to {n}', 'من ١ لـ {n}'],
  // (W-95, the owner's rule of 3 Dec 2026: a gift from stock is a blank, never production supplies or packaging.)
  'giftDlg.noMats': ['Nothing can be given from stock yet. In Stock, tick “Can be given as a gift” on the blanks you give.', 'لسه مفيش حاجة من المخزون تنفع هدية. من «المخزون» علّم على «ينفع هدية» في الخامات السادة اللي بتديها.'],
  'giftDlg.goMats': ['Open Stock', 'افتح «المخزون»'],
  'giftDlg.matsLoading': ['Getting the blanks…', 'بنجيب الخامات السادة…'],
  'giftDlg.matsFailed': ['The blanks didn\'t load.', 'الخامات السادة ماتحمّلتش.'],
  'giftDlg.retry': ['Try again', 'جرّب تاني'],
  // The message and the surprise
  'giftDlg.message': ['A message for the customer (optional)', 'رسالة للعميل (اختياري)'],
  'giftDlg.messageHint': ['Shown on the gift card in the box and on the order page after delivery', 'بتظهر على كارت الهدية في العلبة وفي صفحة الطلب بعد الاستلام'],
  // («مفاجأة» unticked: the hints follow it. QA #99, G-10.)
  'giftDlg.messageHintNow': ['Shown on the gift card in the box and on the order page straight away', 'بتظهر على كارت الهدية في العلبة وفي صفحة الطلب على طول'],
  'giftDlg.messagePh': ['e.g. Thank you for ordering with us', 'مثلًا: شكرًا إنك طلبت مننا'],
  'giftDlg.chars': ['{n} of {max} characters', '{n} من {max} حرف'],
  'giftDlg.surprise': ['Surprise: the customer sees it only after delivery', 'مفاجأة: العميل يشوفها بعد الاستلام بس'],
  'giftDlg.notSurprise': ['Not a surprise: the customer sees it on their order page straight away', 'مش مفاجأة: العميل هيشوفها في صفحة طلبه على طول'],
  // What it costs
  'giftDlg.cost': ['It costs you about {cost}; the customer: free', 'هتكلفك حوالي {cost}، والعميل: مجانًا'],
  'giftDlg.costUnknown': ['The cost isn\'t known yet', 'التكلفة لسه مش معروفة'],
  'giftDlg.save': ['Add the gift', 'أضف الهدية'],
  'giftDlg.tooLate': ['This order has shipped or was cancelled: a gift can go with their next order.', 'الطلب ده اتشحن أو اتلغى: الهدية ممكن تروح مع طلبهم الجاي.'],
  'giftDlg.failed': ['The gift wasn\'t added. Try again.', 'الهدية ماتضافتش. جرّب تاني.'],
  // Checked before it is sent
  'giftDlg.e.kind': ['Choose what kind of gift.', 'اختار نوع الهدية.'],
  'giftDlg.e.item': ['Choose the item.', 'اختار القطعة.'],
  'giftDlg.e.review': ['This item is still in Review: add its copy once it is approved.', 'القطعة دي لسه في المراجعة: ضيف نسختها بعد ما تتوافق.'],
  'giftDlg.inReview': ['Still in Review', 'لسه في المراجعة'],
  'giftDlg.inReviewHint': ['A copy can be added once it is approved.', 'تقدر تضيف نسخة بعد ما تتوافق.'],
  'giftDlg.e.material': ['Choose what to give.', 'اختار هتدي إيه.'],
  'giftDlg.e.pieces': ['How many: a whole number from 1 to 20.', 'العدد رقم صحيح من ١ لـ ٢٠.'],
  // (More than 20: the server's own words for it, giftQtyMost. QA #99, G-10.)
  'giftDlg.e.readyLeft': ['Only {n} of this returned piece is left.', 'فاضل {n} بس من القطعة المرتجعة دي.'],
  'giftDlg.e.most': ['A gift takes {n} pieces at most. For more, add it again.', 'الهدية الواحدة أقصاها {n} قطعة. لو عايز أكتر، ضيفها مرة تانية.'],
  'giftDlg.e.qty': ['The quantity is a number like 1 or 0.5 (up to 3 decimals).', 'الكمية رقم زي ١ أو ٠٫٥ (لحد ٣ أرقام بعد العلامة).'],
  'giftDlg.e.message': ['The message can be up to 200 characters.', 'الرسالة لحد ٢٠٠ حرف.'],
});
