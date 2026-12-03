/*
 * Admin → «المخزن» → «قائمة الشراء»: the words of js/admin-warehouse-buy.js (picture wh-7, approved by Management on
 * 3 Dec 2026, #202; docs/warehouse/mockup/pages.js "7. the «to buy» list"). [en, ar]. «مورد» / "supplier" here is
 * right: the list goes to sellers of blanks and materials (never to a printer or a workshop).
 */
Object.assign(window.POD_STRINGS, {
  'wh.lead.buy': ['What we need to buy: everything bought per order for a paid order, and every stocked item at or under its warning level. Ordering from the supplier happens outside the system; this is a list to send or print.', 'اللي محتاجين نشتريه: كل حاجة بتتشترى مع الطلب لطلب مدفوع، وكل صنف المتاح بتاعه وصل لحد التنبيه. الطلب من المورد بيحصل برّه السيستم؛ دي قايمة تبعتها أو تطبعها.'],
  'wh.buy.all': ['All', 'كله'],
  'wh.buy.paid': ['For paid orders', 'لطلبات مدفوعة'],
  'wh.buy.low': ['Running low', 'قرب يخلص'],
  'wh.buy.print': ['Print', 'اطبع'],
  'wh.buy.usual': ['The usual supplier · last price and last purchase with Finance', 'المورد المعتاد، وآخر سعر وآخر شراء عند الحسابات'],
  'wh.buy.noSupplier': ['No usual supplier yet', 'من غير مورد معتاد'],
  'wh.buy.noSupplierSub': ['Finance adds the supplier to the item, or its first bill sets it', 'الحسابات بتضيف المورد للصنف، أو أول فاتورة بتحدده'],
  'wh.buy.wa': ['Send the list on WhatsApp', 'ابعت القايمة واتساب'],
  'wh.buy.why': ['Why', 'ليه'],
  'wh.buy.why.perOrder': ['Bought per order', 'بيتشترى مع الطلب'],
  'wh.buy.why.short': ['Reserved beyond stock', 'محجوز أكتر من الموجود'],
  'wh.buy.why.low': ['Low', 'قرب يخلص'],
  'wh.buy.shortSub': ['Shelf {shelf} · reserved {res}', 'على الرف {shelf}، محجوز {res}'],
  'wh.buy.needSub': ['Short {n} for paid orders', 'ناقص {n} للطلبات المدفوعة'],
  'wh.buy.lowSub': ['Available {n}', 'متاح {n}'],
  'wh.buy.warnAt': ['warn at {at}', 'الحد {at}'],
  'wh.buy.qtyOf': ['How many “{name}” to buy', 'هنشتري كام من «{name}»'],
  'wh.buy.nothing': ['Nothing to buy now: no paid order is waiting for something we don\'t have, and nothing is at its warning level.', 'مفيش حاجة محتاجين نشتريها دلوقتي: مفيش طلب مدفوع مستني حاجة مش عندنا، ومفيش صنف وصل لحد التنبيه.'],
  'wh.buy.nothingHere': ['Nothing under this filter.', 'مفيش حاجة تحت الاختيار ده.'],
  'wh.buy.rule': ['The quantity starts as what the orders need + enough to pass the warning level, and you can change it before sending. Once it arrives and is counted in “Receive”, the line goes away by itself, and what was bought for an order stays kept for that order.', 'الكمية بتتكتب أول مرة = اللي ناقص للطلبات + لحد ما يعدّي حد التنبيه بشوية، وتقدر تغيّرها قبل ما تبعت. لما الحاجة توصل وتتعِد في «استلام»، السطر بيختفي لوحده، واللي اتشترى لطلب بيفضل محجوز للطلب ده.'],
  'wh.buy.waHello': ['Hello, we\'d like to order:', 'السلام عليكم، محتاجين نطلب:'],
  'wh.buy.waThanks': ['Please confirm the price and when it can arrive. Thank you.', 'ياريت تأكدلنا السعر وميعاد التسليم. شكرًا.'],
});
