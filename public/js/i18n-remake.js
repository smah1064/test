/*
 * #337 «اعملها تاني» by piece (Management, 5 Dec 2026): the dashboard's words for the step «أنهي قطع تتعمل تاني؟», the queue
 * row and the check band, from the UI/UX account's approved build note ("Wording", the area `remake`). The stepper's own
 * words (remake.ofN, remake.less, remake.more, remake.packLine, remake.ofPacks.*, remake.pieces.*, remake.packs.*) are in
 * public/js/i18n.js, shared with the customer's sheet. English and Egyptian Arabic; «المطبعة/الورشة», never «مورد»;
 * «، » beside numbers, never « · ».
 */
Object.assign(window.POD_STRINGS, {
  'remake.which': ['Which pieces to make again?', 'أنهي قطع تتعمل تاني؟'],
  'remake.whichPacks': ['How many packs?', 'كام باكو؟'],
  'remake.whichHint': ['Only these go back to Production and to the printer or workshop.', 'دول بس اللي هيرجعوا للإنتاج وللمطبعة/الورشة.'],
  'remake.packsOnly': ['Packs are made again whole.', 'الباكو بيتعمل تاني كله.'],
  'remake.onePack': ['The whole pack is made again ({copies}).', 'الباكو كله هيتعمل تاني ({copies}).'],
  'remake.customerPick': ['The customer chose: {list}', 'العميل اختار: {list}'],
  'remake.col.ordered': ['Ordered', 'اتطلب'],
  'remake.col.again': ['Again', 'تتعمل تاني'],
  'remake.total': ['To be made again: {pieces} of {of}', 'هتتعمل تاني: {pieces} من {of}'],
  'remake.none': ['None chosen yet, of {of}', 'لسه ما اخترتش ولا قطعة من {of}'],
  'remake.totalRemade.oneOfOne': ['To be made again: this piece', 'هتتعمل تاني: القطعة دي'],
  'remake.totalRemade': ['To be made again: {pieces} of the {of} that came back', 'هتتعمل تاني: {pieces} من الـ{of} اللي رجعوا'],
  'remake.pickOne': ['Choose at least one piece.', 'اختار قطعة واحدة على الأقل.'],
  'remake.before.one': ['Made again once before: {date}, {reason}', 'اتعملت تاني قبل كده مرة: {date}، {reason}'],
  'remake.before.two': ['Made again twice before; last: {date}, {reason}', 'اتعملت تاني مرتين قبل كده، آخرهم: {date}، {reason}'],
  'remake.before.few': ['Made again {n} times before; last: {date}, {reason}', 'اتعملت تاني {n} مرات قبل كده، آخرهم: {date}، {reason}'],
  'remake.before.many': ['Made again {n} times before; last: {date}, {reason}', 'اتعملت تاني {n} مرة قبل كده، آخرهم: {date}، {reason}'],
  'remake.cost.house.one': ['Charge: none, {house} makes it again free', 'الحساب: مفيش، {house} هتعملها تاني ببلاش'],
  'remake.cost.house.two': ['Charge: none, {house} makes them again free', 'الحساب: مفيش، {house} هتعملهم تاني ببلاش'],
  'remake.cost.house.few': ['Charge: none, {house} makes them again free', 'الحساب: مفيش، {house} هتعملهم تاني ببلاش'],
  'remake.cost.house.many': ['Charge: none, {house} makes them again free', 'الحساب: مفيش، {house} هتعملهم تاني ببلاش'],
  'remake.cost.us': ['Charge, at our cost: +{amount} ({n} × {price})', 'الحساب علينا: +{amount} ({n} × {price})'],
  'remake.cost.noPrice': ['{house} has no price for this yet: it is charged once it is priced.', '{house} مالهاش سعر للقطعة دي لسه: الحساب بيتسجل لما تتسعّر.'],
  'remake.costing': ['Working out the charge…', 'بنحسب الحساب…'],
  'remake.blankShort': ['Blanks: {name} is {n} short at the sending place. Sending doesn\'t wait; it goes on the “to buy” list.', 'الخامة السادة: {name} ناقص {n} في مكان التسليم. الإرسال مش بيستنى، وهتدخل قائمة الشراء.'],
  'remake.row': ['To redo: {list} of {of}', 'يتعاد: {list} من {of}'],
  'remake.rest': ['{done} of {all} fine; the rest being made again', 'سليم {done} من {all}، والباقي بيتعاد'],
  'remake.check.one': ['Remake: check this piece only', 'إعادة: افحص القطعة دي بس'],
  'remake.check.two': ['Remake: check these 2 pieces only', 'إعادة: افحص القطعتين دول بس'],
  'remake.check.few': ['Remake: check these {n} pieces only', 'إعادة: افحص الـ{n} قطع دول بس'],
  'remake.check.many': ['Remake: check these {n} pieces only', 'إعادة: افحص الـ{n} قطعة دول بس'],
  'remake.why': ['Why: {reason}', 'السبب: {reason}'],
  'remake.pays.house': ['At {house}\'s cost', 'على حساب {house}'],
  'remake.pays.us': ['At our cost', 'علينا إحنا'],
  'remake.src.customer': ['After a customer problem', 'بعد مشكلة من العميل'],
  'remake.src.check': ['After the check', 'بعد الفحص'],
  'remake.nth': ['Remake no. {n}', 'إعادة رقم {n}'],
  'remake.ofTotal': ['Of {pieces} in all', 'من أصل {pieces}'],
  // (#337 R2: names lists and photo sets.)
  'remake.namesGone': ['The names list could not be opened. Try again.', 'قائمة الأسماء ما اتفتحتش. حاول تاني.'],
  'remake.rowTicks': ['To redo: {pieces} of {of} ({list})', 'يتعاد: {pieces} من {of} ({list})'],
  'house.paysHouseNoBlank': ['The printer or workshop {house}: made again free', 'على حساب المطبعة/الورشة {house}: تتعاد ببلاش'],
  // (the check page's top line: a remake can be at our cost now, so it no longer says "always at the printer's cost")
  'q.help.back': ['Check each piece: the good ones go to packing, and one with a problem is made again.', 'افحص كل قطعة: السليمة تروح للتغليف، واللي فيها مشكلة تتعاد.'],
  'again.titleMany': ['New pieces (made again after a problem)', 'القطع الجديدة (اتعملت تاني بعد مشكلة)'],
});
