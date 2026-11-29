/*
 * Admin → «مشاكل العملاء» / "Customer problems" (Get help, owner's option B, 29 Nov 2026; the "Management" screen of the
 * approved design): what a customer reported about an order they received, and Management's answer (a reply, make it
 * again, a refund, or solved). English and Egyptian Arabic; the people who run the shop are «الإدارة» / "Management";
 * the site is never «محل»; in Arabic the list separator is «، » (never "·" next to digits). The refund dialog borrows
 * the Orders screen's own words (ord.refund…, public/js/i18n.js).
 */
Object.assign(window.POD_STRINGS, {
  // ---------- The list ----------
  'prb.lead': ['Problems customers reported with an order they received: their photos next to the design they approved, a reply, and making it again or a refund.', 'المشاكل اللي العملاء بلّغوا عنها في طلبات وصلتهم: صورهم جنب التصميم اللي وافقوا عليه، رد عليهم، واعملها تاني أو رجّع الفلوس.'],
  'prb.chips': ['Show', 'اعرض'],
  'prb.chip.open': ['Open', 'مفتوحة'],
  'prb.chip.solved': ['Solved', 'اتحلت'],
  'prb.st.new': ['New', 'جديدة'],
  'prb.st.looking': ['Looking into it', 'بنراجعها'],
  'prb.st.solved': ['Solved', 'اتحلت'],
  'prb.end.remade': ['Made again', 'اتعملت تاني'],
  'prb.end.refunded': ['Refunded', 'رجّعنا الفلوس'],
  'prb.end.none': ['Nothing to do', 'مفيش حاجة تتعمل'],
  'prb.kind.print': ['The print doesn\'t match the design', 'الطباعة مش زي التصميم'],
  'prb.kind.damaged': ['Arrived broken or damaged', 'وصلت مكسورة أو فيها عيب'],
  'prb.kind.wrong': ['Wrong size or colour', 'مقاس أو لون غلط'],
  'prb.kind.missing': ['A piece is missing', 'قطعة ناقصة'],
  'prb.kind.other': ['Something else', 'حاجة تانية'],
  'prb.wholeOrder': ['The whole order', 'الطلب كله'],
  'prb.none.open': ['No open problems', 'مفيش مشاكل مفتوحة'],
  'prb.none.openHint': ['When a customer reports a problem with an order they received, it shows here.', 'لما عميل يبلّغ عن مشكلة في طلب وصله، هتظهر هنا.'],
  'prb.none.solved': ['No solved problems yet', 'مفيش مشاكل اتحلت لسه'],
  'prb.pick': ['Choose a problem from the list to see it here.', 'اختار مشكلة من القائمة عشان تشوفها هنا.'],
  'prb.loading': ['Loading…', 'بيحمّل…'],
  'prb.loadFailed': ['Couldn\'t load the problems. Try again.', 'معرفناش نحمّل المشاكل. جرّب تاني.'],

  // ---------- One problem ----------
  'prb.title': ['Problem with order {n}', 'مشكلة في الطلب {n}'],
  'prb.reported': ['Reported {when}', 'العميل بلّغ عنها {when}'],
  'prb.d.order': ['Order', 'الطلب'],
  'prb.d.customer': ['Customer', 'العميل'],
  'prb.d.item': ['Item', 'القطعة'],
  'prb.d.delivered': ['Delivered', 'اتسلّم'],
  'prb.openOrder': ['Open the order', 'افتح الطلب'],
  'prb.within': ['Within the 7 days', 'لسه جوه الـ٧ أيام'],
  'prb.past': ['More than 7 days ago', 'عدّى عليه أكتر من ٧ أيام'],
  'prb.notDelivered': ['Delivery not recorded yet', 'لسه متسجلش إنه اتسلّم'],
  'prb.what': ['What happened', 'اللي حصل'],
  'prb.noNote': ['The customer wrote no note.', 'العميل مكتبش ملاحظة.'],
  'prb.design': ['The design they approved', 'التصميم اللي وافق عليه'],
  'prb.photos': ['The customer\'s photos', 'صور العميل'],
  'prb.noPhotos': ['The customer sent no photos.', 'العميل مبعتش صور.'],
  'prb.photoAria': ['Open photo {n} large', 'كبّر الصورة {n}'],
  'prb.thread': ['Messages', 'الرسايل'],
  'prb.noNotes': ['No messages yet.', 'مفيش رسايل لسه.'],
  'prb.fromShop': ['Us', 'إحنا'],
  'prb.reply': ['Reply to the customer', 'رد على العميل'],
  'prb.replyHint': ['Shows on the customer\'s order page.', 'هيظهر للعميل في صفحة طلبه.'],
  'prb.replyPh': ['Write your reply…', 'اكتب ردك…'],
  'prb.send': ['Send the reply', 'ابعت الرد'],
  'prb.replyEmpty': ['Write the reply first.', 'اكتب الرد الأول.'],
  'prb.steps': ['What happened since', 'اللي حصل بعدها'],
  'prb.h.new': ['Reported', 'العميل بلّغ'],
  'prb.h.looking': ['Looking into it', 'بنراجعها'],
  'prb.h.solved': ['Solved: {end}', 'اتحلت: {end}'],
  'prb.readOnly': ['You can see this problem; answering it is for those who work on orders.', 'تقدر تشوف المشكلة بس، الرد عليها للي شغالين على الطلبات.'],

  // ---------- What Management does ----------
  'prb.a.wa': ['Reply on WhatsApp', 'رد على واتساب'],
  'prb.a.remake': ['Make it again', 'اعملها تاني'],
  'prb.a.refund': ['Refund', 'رجّع فلوس'],
  'prb.a.none': ['Solved, nothing to do', 'اتحلت، مفيش حاجة تتعمل'],
  'prb.noWa': ['The customer\'s phone isn\'t a WhatsApp number.', 'رقم العميل مش رقم واتساب.'],
  'prb.waText': ['Hello {name}, about the problem you reported with order {n} ({item}): ', 'أهلًا {name}، بخصوص المشكلة اللي بلّغت عنها في طلبك {n} ({item}): '],
  'prb.remakeAsk': ['Make {item} of order {n} again?', 'نعمل {item} من الطلب {n} تاني؟'],
  'prb.remakeNote': ['It goes back to Production, the spoiled materials are recorded as waste, and the problem is marked solved.', 'هترجع للإنتاج، والخامات اللي باظت هتتسجل هالك، والمشكلة هتتعلّم إنها اتحلت.'],
  'prb.remakeOk': ['Make it again', 'اعملها تاني'],
  'prb.itemPrice': ['This item: {amount}', 'سعر القطعة دي: {amount}'],
  'prb.refundNote': ['Customer problem: {kind}', 'مشكلة عميل: {kind}'],
  'prb.done.reply': ['Reply sent ✓', 'الرد اتبعت ✓'],
  'prb.done.remade': ['Sent back to Production; the problem is solved ✓', 'رجعت للإنتاج والمشكلة اتحلت ✓'],
  'prb.done.refunded': ['Refund recorded; the problem is solved ✓', 'الاسترجاع اتسجّل والمشكلة اتحلت ✓'],
  'prb.done.none': ['Marked solved ✓', 'اتعلّمت إنها اتحلت ✓'],

  // ---------- Today's card ----------
  'prb.today.title': ['Customer problems', 'مشاكل من العملاء'],
  'prb.today.hint': ['New reports from customers about an order they received', 'بلاغات جديدة من عملاء عن طلبات وصلتهم'],
});
