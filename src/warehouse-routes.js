'use strict';

/**
 * «المخزن» The warehouse's routes (Management's decisions of 2 Dec 2026, #202; docs/warehouse/how-it-works.md §4).
 * Mounted by src/app.js (the `// wh:` wiring) once its helpers exist:
 *
 *   const wh = require('./warehouse-routes').mount(app, deps);
 *   Object.assign(APPROVAL_CHECKS, wh.approvalChecks);
 *
 * deps: { store, guard (requireAdmin), HttpError, express, products () (the catalogue), getProduct (id), parties ()
 * (suppliers and printers & workshops: finance.partiesOf), lockCheck (day) (the books' month lock), whoName (req),
 * isLocked (staff) (a protected Management account, src/owners.js) }.
 *
 * Who may do what: src/roles.js ROUTES and WH_TICKS. Every answer here leaves out the quantities for a person without
 * «يشوف الكميات» (wh.qty) and the money (prices, the stock value, the suppliers' prices) for a person without «يشوف
 * الأسعار وقيمة المخزون» (wh.prices): the storekeeper starts with quantities only (W-14).
 *
 * Stage 1: the warehouse's home and its stock items (GET), adding and changing a stock item and its supply mode,
 * Management's ticks for the storekeeper and the Operations cover, the first count.
 * Stage 2: receipt notes and matching a bill to one (src/wh-receive.js); what paid orders reserve, «مستني الخامة السادة», issue
 * to packing (#300: plain items only; a made job's blanks leave on the hand-over slip) and «اتصرف بدون إذن», bulk issue,
 * the «to buy» list (src/wh-issue.js).
 *
 * Stage 2 deps: orders () (store.listOrders), waitsForPayment (order), useArgsOf (order, item) ({ pieces, sides,
 * atHouse }: what an item takes, as when it is done).
 * Stage 3: hand-overs to printers & workshops, what comes back, Management's decision on a gap (src/wh-house.js); photos
 * of a note (the spoiled pieces). Deps: jobArgsOf (order, item, jobId) ({ job, item, args }: a work plan's job, its
 * part's pieces, or null), dataDir (where the photos are kept), sharp () (the image library, loaded on first use).
 */
const crypto = require('crypto');
const finance = require('./finance');
const roles = require('./roles');
const stock = require('./stock');
const wh = require('./warehouse');
const whIn = require('./wh-receive');
const whOut = require('./wh-issue');
const mins = require('./wh-minimums');
const whHouse = require('./wh-house');
const whControl = require('./wh-control');
const whLabels = require('./wh-labels');
const whReports = require('./wh-reports');
const places = require('./wh-places');
const trans = require('./wh-transfers');
const fs = require('fs');
const path = require('path');

/** The warehouse's server messages, in both languages (added to src/i18n.js MESSAGES when this file loads). */
const WORDS = {
  whItemKind: { en: 'Choose what kind of stock item it is: a blank, a production supply or packaging.', ar: 'اختار نوع الصنف: خامة سادة ولا مستلزمات إنتاج ولا تغليف.' },
  // (W-95, the owner's rule of 3 Dec 2026: a product's recipe takes blanks only.)
  whKindInRecipe: { en: 'A product\'s recipe takes this item, and a recipe takes blanks only: take it out of the recipe first (Products and their blanks), or keep it a blank.', ar: 'الصنف ده في وصفة منتج، والوصفة بتاخد خامات سادة بس: شيله من الوصفة الأول (المنتجات وخاماتها السادة)، أو خليه خامة سادة.' },
  whItemMode: { en: 'Choose how we get it: we stock it, bought per order, or the printer or workshop brings it.', ar: 'اختار بنوفّره إزاي: بنخزّنه، ولا بيتشترى مع الطلب، ولا المطبعة/الورشة بتوفّره.' },
  whItemProduct: { en: 'Only a blank is linked to a product, and the product must be in the catalogue.', ar: 'الخامة السادة بس هي اللي بتتربط بمنتج، والمنتج لازم يكون في الكتالوج.' },
  whVariant: { en: 'That size and colour isn\'t one of this stock item\'s.', ar: 'المقاس واللون دول مش من مقاسات وألوان الصنف ده.' },
  whNoMode: { en: 'Setting the supply mode is for Management, or for whom it ticks.', ar: 'تحديد طريقة التوفير للإدارة، أو للي الإدارة تعلّم له عليها.' },
  whHasStock: { en: 'This item holds stock per size and colour, so it can\'t be linked to another product. Make a new stock item instead.', ar: 'الصنف ده عليه مخزون بالمقاس واللون، فمينفعش يتربط بمنتج تاني. اعمل صنف جديد بدل كده.' },
  whOpened: { en: 'That stock item already had its first count: count it again from “Counts”.', ar: 'الصنف ده اتعمله الجرد الأول قبل كده: اجرده تاني من «الجرد».' },
  whOpeningEmpty: { en: 'Count at least one stock item.', ar: 'اجرد صنف واحد على الأقل.' },
  whCountAll: { en: 'A first count is a full count: write every size and colour of «{name}», 0 where there is none.', ar: 'الجرد الأول جرد كامل: اكتب كل مقاس ولون من «{name}»، وصفر للي مفيش منه.' },
  whTicks: { en: 'Choose from the list of permissions.', ar: 'اختار من قايمة الصلاحيات.' },
  whCoverRole: { en: 'Only someone in Operations can issue when the storekeeper is away.', ar: 'اللي في التشغيل بس هو اللي يقدر يصرف في غياب أمين المخزن.' },
  // (Stage 2)
  whReceiptParty: { en: 'Choose who the goods came from.', ar: 'اختار البضاعة جاية من مين.' },
  whReceiptBill: { en: 'That bill isn\'t one of this supplier\'s, or it was cancelled.', ar: 'الفاتورة دي مش من فواتير المورد ده، أو اتلغت.' },
  whReceiptEmpty: { en: 'Write at least one line: what arrived and how many.', ar: 'اكتب سطر واحد على الأقل: إيه اللي وصل وكام.' },
  whNotOpened: { en: '«{name}» hasn\'t had its first count yet: count it first, then receive.', ar: '«{name}» لسه ما اتعملوش الجرد الأول: اجرده الأول وبعدين استلم.' },
  whNoEarly: { en: 'Receiving before the bill is entered needs Management\'s tick. Choose the bill, or ask Finance to enter it.', ar: 'الاستلام قبل ما الفاتورة تتسجل محتاج علامة من الإدارة. اختار الفاتورة، أو اطلب من الحسابات تسجلها.' },
  whReceiptGone: { en: 'That receipt note isn\'t there, or it isn\'t this supplier\'s.', ar: 'إذن الاستلام ده مش موجود، أو مش من المورد ده.' },
  whBillGone: { en: 'That bill isn\'t there any more (cancelled or removed).', ar: 'الفاتورة دي مبقتش موجودة (اتلغت أو اتشالت).' },
  whNothingShort: { en: 'Nothing of that on the bill is short now: it all arrived, or the bill was changed.', ar: 'مفيش حاجة ناقصة من ده في الفاتورة دلوقتي: كله وصل، أو الفاتورة اتعدلت.' },
  whNothingToMatch: { en: 'Nothing to match: the note has no pieces waiting for a bill, or the bill has none of them on the way.', ar: 'مفيش حاجة تتطابق: الإذن مفيهوش حاجة مستنية فاتورة، أو الفاتورة مفيهاش منها حاجة في الطريق.' },
  whItemGone: { en: 'That order item isn\'t there any more.', ar: 'القطعة دي مش موجودة في الطلبات.' },
  whOrderCancelled: { en: 'That order was cancelled: nothing to issue.', ar: 'الطلب ده اتلغى: مفيش حاجة تتصرف.' },
  whNotPaid: { en: 'That order isn\'t paid yet: issue it once it is.', ar: 'الطلب ده لسه ما اتدفعش: اصرفه لما يتدفع.' },
  whIssued: { en: 'Its blanks were already issued (or taken when it was done).', ar: 'خاماتها السادة اتصرفت قبل كده (أو اتاخدت لما خلصت).' },
  whNothingToIssue: { en: 'Its product has nothing in stock to issue (no recipe, or the printer or workshop brings it).', ar: 'المنتج بتاعها ملوش حاجة تتصرف من المخزن (من غير مكونات، أو المطبعة/الورشة بتوفّرها).' },
  whNotUsed: { en: 'Nothing was taken for that item without a note.', ar: 'مفيش حاجة اتصرفت للقطعة دي من غير إذن.' },
  whBulkTo: { en: 'Choose where it goes: production supplies to a printer or workshop, packaging to our packing.', ar: 'اختار رايحة فين: مستلزمات الإنتاج لمطبعة أو ورشة، والتغليف للتغليف عندنا.' },
  // (W-95: supplies go to a printer or workshop by name; packaging is ours; blanks and ready-made pieces go with an order.)
  whBulkHouse: { en: 'Choose the printer or workshop.', ar: 'اختار المطبعة أو الورشة.' },
  whBulkBlank: { en: '«{name}» is a blank or a ready-made piece: it goes with an order (an issue note), or to a printer or workshop on a hand-over slip, not in bulk.', ar: '«{name}» خامة سادة أو منتج جاهز: بيتصرف مع الطلب (إذن صرف)، أو للمطبعة/الورشة بإيصال تسليم، مش بالجملة.' },
  // (W-95, the owner's correction of 3 Dec 2026: a ready-made piece only comes from a customer's return Management kept.)
  whReceiveReady: { en: '«{name}» is a ready-made piece: it only comes from a customer\'s return, never from a supplier. If it is a blank, sort it as one in Items.', ar: '«{name}» منتج جاهز: بييجي من مرتجع عميل بس، مش من مورد. لو هو خامة سادة، صنّفه كده من «الأصناف».' },
  billReadyItem: { en: 'A ready-made piece only comes from a customer\'s return, never on a bill. If that item is a blank, sort it as one in the warehouse\'s Items.', ar: 'المنتج الجاهز بييجي من مرتجع عميل بس، مش بفاتورة. لو الصنف ده خامة سادة، صنّفه كده من «الأصناف» في المخزن.' },
  whReturnGone: { en: 'That customer return isn\'t there.', ar: 'المرتجع ده مش موجود.' },
  whReturnDecided: { en: 'That return was already decided.', ar: 'المرتجع ده اتقرر قبل كده.' },
  whNotReturned: { en: 'Only a ready-made piece a customer returned is wasted from here.', ar: 'هنا بيتعمل هالك للمنتج الجاهز المرتجع بس.' },
  whNothingLeft: { en: 'Nothing of it is left in stock.', ar: 'مفيش منه حاجة في المخزون.' },
  whBulkSupplyOnly: { en: 'Only production supplies go to a printer or workshop here. If «{name}» is a production supply, sort it as one in Items.', ar: 'هنا بتتصرف مستلزمات الإنتاج بس لمطبعة أو ورشة. لو «{name}» مستلزمات إنتاج، صنّفه كده من «الأصناف».' },
  whBulkPackOnly: { en: 'Only packaging goes to our packing. If «{name}» is packaging, sort it as packaging in Items.', ar: 'التغليف بس اللي بيتصرف للتغليف عندنا. لو «{name}» تغليف، صنّفه تغليف من «الأصناف».' },
  whBulkBackTooMany: { en: 'More than this printer or workshop holds from us of «{name}»: {left} at most.', ar: 'أكتر من اللي مع المطبعة أو الورشة دي من «{name}» بتوعنا: {left} بالكتير.' },
  whBulkEmpty: { en: 'Write at least one line: what you hand over and how many.', ar: 'اكتب سطر واحد على الأقل: هتسلّم إيه وكام.' },
  // (Stage 3)
  whHandoverHouse: { en: 'Choose the printer or workshop the pieces go to.', ar: 'اختار المطبعة أو الورشة اللي القطع رايحة لها.' },
  whHandoverEmpty: { en: 'Write at least one line: what you hand over and how many.', ar: 'اكتب سطر واحد على الأقل: هتسلّم إيه وكام.' },
  // (No printing in house, picture ni-w1a: the blanks going with the send.)
  whSlipJob: { en: 'That job isn\'t one of those being sent, or it\'s there twice.', ar: 'الشغلانة دي مش من اللي بتتبعت، أو متكررة.' },
  whSlipNoTick: { en: 'Handing the blanks over needs the «Hand over to and receive back from printers & workshops» tick. Send without the slip, and the storekeeper hands them over from «Warehouse».', ar: 'تسليم الخامة السادة محتاج علامة «يسلّم للمطابع والورش ويستلم منها». ابعت من غير الإيصال، وأمين المخزن يسلّمها من «المخزن».' },
  // (Stage 2, proposals 4 and 15: a slip waiting for the place's «سلّم».)
  whSlipWaiting: { en: 'Its blanks are on a slip waiting to be handed over to the printer or workshop: hand it over or cancel it in «Warehouse» → «Printers & workshops».', ar: 'خامتها السادة على إيصال مستني يتسلّم للمطبعة/الورشة: سلّمه أو الغيه من «المخزن» ← «المطابع والورش».' },
  whNotPending: { en: 'That slip was handed over already.', ar: 'الإيصال ده اتسلّم خلاص.' },
  whHandoverNotOut: { en: 'Nothing of that slip is at the printer or workshop: it waits to be handed over, or it was made after the job was done.', ar: 'مفيش حاجة من الإيصال ده عند المطبعة/الورشة: لسه مستني يتسلّم، أو اتعمل بعد ما الشغلانة خلصت.' },
  whSlipPlace: { en: 'Choose one of our places for these pieces.', ar: 'اختار مكان من أماكننا للقطع دي.' },
  whHouseBrings: { en: 'The printer or workshop brings «{name}» itself: nothing of ours to hand over.', ar: 'المطبعة/الورشة بتوفّر «{name}» بنفسها: مفيش حاجة مننا تتسلّم.' },
  whNotOnShelf: { en: 'Our shelf shows only {have} of «{name}». Receive what arrived first (a receipt note), or count it.', ar: 'الرف عندنا عليه {have} بس من «{name}». استلم اللي وصل الأول (إذن استلام)، أو اجرده.' },
  whHandoverGone: { en: 'That hand-over isn\'t there.', ar: 'إيصال التسليم ده مش موجود.' },
  whHandoverCancelled: { en: 'That hand-over was cancelled.', ar: 'إيصال التسليم ده اتلغى.' },
  whHandoverBack: { en: 'Pieces already came back against this hand-over, so it can\'t be cancelled.', ar: 'فيه قطع رجعت على إيصال التسليم ده، فمينفعش يتلغى.' },
  // (No printing in house, stage 3, proposal 13.)
  whHandoverAside: { en: 'Some of its pieces were set aside at the printer or workshop for another order, so it can\'t be cancelled: they come back against it.', ar: 'فيه قطع عليه اتخصصت لطلب تاني عند المطبعة/الورشة، فمينفعش يتلغى: بترجع عليه.' },
  whBackEmpty: { en: 'Write what came back: good, spoiled, missing or unused, for at least one line.', ar: 'اكتب اللي رجع: سليم ولا بايظ ولا ناقص ولا ما اتستخدمش، لسطر واحد على الأقل.' },
  whBackTooMany: { en: 'More than is still out for «{name}»: {left} at most.', ar: 'أكتر من اللي لسه بره من «{name}»: {left} بالكتير.' },
  whGapGone: { en: 'That return isn\'t there.', ar: 'الاستلام ده مش موجود.' },
  whGapDecided: { en: 'That gap was already decided.', ar: 'الفرق ده اتقرر قبل كده.' },
  whGapLines: { en: 'Decide every spoiled or missing piece: the printer or workshop pays, or our waste.', ar: 'قرر كل قطعة بايظة أو ناقصة: المطبعة/الورشة تتحمّل، ولا هالك علينا.' },
  // (No printing in house, picture ni-w4a: Management changes a gap booked to the printer or workshop.)
  whGapNotDecided: { en: 'That gap isn\'t booked yet: decide it first.', ar: 'الفرق ده لسه متسجلش: قرره الأول.' },
  whGapSame: { en: 'Nothing changes: the gap is booked that way already.', ar: 'مفيش حاجة هتتغير: الفرق متسجل كده أصلًا.' },
  whHandedOver: { en: 'What it takes is already with a printer or workshop (a hand-over slip), or came back made.', ar: 'خاماتها السادة متسلّمة لمطبعة أو ورشة (إيصال تسليم)، أو رجعت متعملة.' },
  // (W-95: a slip is for the blanks going with a job.)
  whHandoverSupply: { en: '«{name}» is a production supply: hand it to the printer or workshop from “Production supplies out” (on the Issue page), not on a hand-over slip.', ar: '«{name}» مستلزمات إنتاج: سلّمها للمطبعة أو الورشة من «صرف مستلزمات إنتاج» (في صفحة الصرف)، مش بإيصال تسليم.' },
  whItemCode: { en: 'An item\'s code is up to 24 letters, digits, dots or dashes, e.g. S-DTF-60.', ar: 'كود الصنف لحد ٢٤ حرف إنجليزي أو رقم أو نقطة أو شرطة، مثلًا S-DTF-60.' },
  whItemCodeUsed: { en: 'Another stock item has that code.', ar: 'فيه صنف تاني بالكود ده.' },
  whIssueMany: { en: 'Choose the pieces to issue (50 at most on one note).', ar: 'اختار القطع اللي هتتصرف (٥٠ بالكتير في إذن واحد).' },
  whJob: { en: 'That job isn\'t one of this item\'s work plan.', ar: 'الشغلانة دي مش من خطة الشغل بتاعة القطعة دي.' },
  whPhotoNote: { en: 'Photos go with a receipt, a return from a printer or workshop or a waste note.', ar: 'الصور بتتحط على إذن استلام أو استلام من مطبعة أو ورشة أو إذن هالك.' },
  whTooManyPhotos: { en: 'Six photos at most on one note.', ar: 'ست صور بالكتير على الإذن الواحد.' },
  // (Stage 4)
  whCountKind: { en: 'Choose the count: the month\'s full count, the week\'s spot check, or lines you choose.', ar: 'اختار الجرد: جرد آخر الشهر، ولا الجرد المفاجئ بتاع الأسبوع، ولا سطور إنت تختارها.' },
  whCountEmpty: { en: 'Nothing to count: no stock item has had its first count yet, or no line was chosen.', ar: 'مفيش حاجة تتجرد: مفيش صنف اتعمله الجرد الأول، أو ما اخترتش سطور.' },
  whCountLine: { en: 'That line isn\'t one of this count\'s (or it was sent twice).', ar: 'السطر ده مش من سطور الجرد ده (أو اتبعت مرتين).' },
  whCountGone: { en: 'That count isn\'t there.', ar: 'الجرد ده مش موجود.' },
  whCountClosed: { en: 'That count is closed: every line was counted.', ar: 'الجرد ده اتقفل: كل سطوره اتجردت.' },
  whReadyHanded: { en: 'Pieces were handed over to a printer or workshop for it: it is being made there.', ar: 'اتسلم لمطبعة أو ورشة قطع عشانها: بتتعمل هناك.' },
  whCountBusy: { en: '{name} is being counted already ({no}): it is counted there.', ar: '{name} بيتجرد دلوقتي ({no}): بيتجرد هناك.' },
  // (#220: the workshop named, «{place}», and the line.)
  whNotAtHouse: { en: '{place} holds only {have} of «{name}» from us now: check what it has.', ar: '{place} معاها {have} بس من «{name}» بتوعنا دلوقتي: راجع اللي معاها.' },
  whCountSaved: { en: 'That line was already counted. Management can have it counted again.', ar: 'السطر ده اتجرد قبل كده. الإدارة تقدر تطلب إنه يتجرد تاني.' },
  whCountDecided: { en: 'Nothing of that count waits for a decision.', ar: 'مفيش حاجة في الجرد ده مستنية قرار.' },
  whCountDecision: { en: 'Decide each line waiting: approve, count again, or reject.', ar: 'قرر كل سطر مستني: موافقة، ولا يتجرد تاني، ولا رفض.' },
  whWasteReason: { en: 'Write why it is waste (torn, stained, got wet, broken on the way…).', ar: 'اكتب سبب الهالك (مقطوع، متبقّع، اتبلّ، اتكسر في النقل…).' },
  whWasteEmpty: { en: 'Write at least one line: what is waste and how many.', ar: 'اكتب سطر واحد على الأقل: إيه الهالك وكام.' },
  whWasteGone: { en: 'That waste note isn\'t there.', ar: 'إذن الهالك ده مش موجود.' },
  whWasteDecided: { en: 'That waste was already decided.', ar: 'الهالك ده اتقرر قبل كده.' },
  whReturnNotShipped: { en: 'A customer return is for an order that was shipped (or cancelled).', ar: 'المرتجع بيكون لطلب اتشحن (أو اتلغى).' },
  whReturnEmpty: { en: 'Write what came back: how many of each line, and where it goes.', ar: 'اكتب اللي رجع: كام من كل سطر، ورايح فين.' },
  whReturnNothing: { en: 'Nothing of our stock went into that item, so nothing goes back to stock.', ar: 'القطعة دي ما خدتش حاجة من المخزن، فمفيش حاجة ترجع له.' },
  whReturnLine: { en: 'That line isn\'t one this item used.', ar: 'السطر ده مش من اللي القطعة دي استخدمته.' },
  whReturnTo: { en: 'Choose where each line goes: back to stock, waste, or kept as a sample.', ar: 'اختار كل سطر رايح فين: يرجع المخزن، ولا هالك، ولا يتشال عينة.' },
  whReturnTooMany: { en: 'More than the item used of «{name}»: {left} at most.', ar: 'أكتر من اللي القطعة استخدمته من «{name}»: {left} بالكتير.' },
  whNoReady: { en: 'No ready-made piece of this design and size is on the shelf.', ar: 'مفيش قطعة جاهزة من التصميم والمقاس ده على الرف.' },
  // (Stages 5 and 6)
  // (The same four without the number, for whoever doesn't see quantities: QA of 3 Dec 2026, W-74.)
  whNotOnShelfBlind: { en: 'Our shelf doesn\'t have that many of «{name}». Receive what arrived first (a receipt note), or count it.', ar: 'الرف عندنا مفيهوش العدد ده من «{name}». استلم اللي وصل الأول (إذن استلام)، أو اجرده.' },
  whNotAtHouseBlind: { en: '{place} doesn\'t hold that many of «{name}» from us now: check what it has.', ar: '{place} مش معاها العدد ده من «{name}» بتوعنا دلوقتي: راجع اللي معاها.' },
  whBackTooManyBlind: { en: 'More than is still out for «{name}».', ar: 'أكتر من اللي لسه بره من «{name}».' },
  whReturnTooManyBlind: { en: 'More than the item used of «{name}».', ar: 'أكتر من اللي القطعة استخدمته من «{name}».' },
  whNoteGone: { en: 'That warehouse note isn\'t there.', ar: 'الإذن ده مش موجود.' },
  // #222: waste waiting for Management holds its pieces (QA, 3 Dec 2026). (Each with its version without the number.)
  whWasteHeld: { en: '{held} of «{name}» are held by waste waiting for Management ({nos}): only {free} are free now. Wait for his decision on it.', ar: '{held} من «{name}» محجوزين لهالك مستني موافقة الإدارة ({nos}): المتاح دلوقتي {free} بس. استنى قرار الإدارة عليه.' },
  whWasteHeldBlind: { en: 'Some of «{name}» are held by waste waiting for Management ({nos}): not that many are free now. Wait for his decision on it.', ar: 'جزء من «{name}» محجوز لهالك مستني موافقة الإدارة ({nos}): العدد ده مش متاح دلوقتي. استنى قرار الإدارة عليه.' },
  whWasteNotOnShelf: { en: 'Our shelf shows only {have} of «{name}», and waste waiting for Management can only be pieces on the shelf. Receive what arrived first (a receipt note), or count it.', ar: 'الرف عندنا عليه {have} بس من «{name}»، والهالك اللي مستني موافقة الإدارة لازم يكون من اللي على الرف. استلم اللي وصل الأول (إذن استلام)، أو اجرده.' },
  whWasteNotOnShelfBlind: { en: 'Our shelf doesn\'t have that many of «{name}», and waste waiting for Management can only be pieces on the shelf. Receive what arrived first (a receipt note), or count it.', ar: 'الرف عندنا مفيهوش العدد ده من «{name}»، والهالك اللي مستني موافقة الإدارة لازم يكون من اللي على الرف. استلم اللي وصل الأول (إذن استلام)، أو اجرده.' },
  whWasteShort: { en: 'Our shelf has only {left} of «{name}» left and this waste is {qty}: approved, the shelf would go below zero. Have it counted, or reject it and report what is really spoiled.', ar: 'الرف فاضل عليه {left} بس من «{name}» والهالك ده {qty}: لو اتوافق عليه الرف هيبقى بالسالب. اطلب جرده، أو ارفضه وبلّغ عن التالف فعلاً.' },
  // #216: an item counted in pieces takes whole numbers (litres, metres, rolls keep their decimals).
  whWhole: { en: '«{name}» is counted in pieces: write a whole number.', ar: '«{name}» بيتعدّ بالقطعة: اكتب رقم صحيح من غير كسور.' },
  // #226: a count in progress cancelled.
  whCountCancelled: { en: 'That count was cancelled: start a new one.', ar: 'الجرد ده اتلغى: ابدأ جرد جديد.' },
  whCountWaits: { en: 'A difference of this count waits for Management: it is his to decide, so the count can\'t be cancelled.', ar: 'فيه فرق في الجرد ده مستني الإدارة: القرار ليها، فالجرد مينفعش يتلغي.' },
  // #227: a photo is evidence for Management's decision: none once he decided.
  whPhotoDecided: { en: 'Management already decided on {no}: no more photos can be added to it.', ar: 'الإدارة قررت خلاص في {no}: مينفعش تتحط عليه صور تانية.' },
  whWasteShortBlind: { en: 'Our shelf doesn\'t have this waste\'s pieces of «{name}» any more: approved, it would go below zero. Have it counted, or reject it and report what is really spoiled.', ar: 'الرف مبقاش عليه قطع الهالك ده من «{name}»: لو اتوافق عليه هيبقى بالسالب. اطلب جرده، أو ارفضه وبلّغ عن التالف فعلاً.' },
  whLabelsEmpty: { en: 'Choose the stock items to print labels for.', ar: 'اختار الأصناف اللي هتطبع لها ملصقات.' },
  // #230 (Management, 3 Dec 2026: "A, one blank per product"): a second blank linked to the same product, refused.
  whBlankLinked: { en: '{product} is already linked to “{name}”.', ar: 'المنتج «{product}» مربوط بالفعل بصنف «{name}».' },
  // (Phase 2, several places: src/wh-places.js, W-82 … W-90.)
  whPlaceName: { en: 'Write the place\'s name.', ar: 'اكتب اسم المكان.' },
  whPlaceNameLong: { en: 'A place\'s name is up to 40 letters.', ar: 'اسم المكان لحد ٤٠ حرف.' },
  whPlaceAddressLong: { en: 'An address is up to 120 letters.', ar: 'العنوان لحد ١٢٠ حرف.' },
  whPlaceNameTaken: { en: 'There is already a place named “{name}”.', ar: 'فيه مكان اسمه «{name}» بالفعل.' },
  whPlacesMax: { en: 'Up to {max} places.', ar: 'لحد {max} مكان.' },
  whMinLines: { en: 'The minimums sheet isn\'t complete. Open it again and save.', ar: 'جدول الحد الأدنى مش كامل. افتحه تاني واحفظ.' },
  whMinNoQty: { en: 'Changing the minimums needs “See quantities”.', ar: 'تعديل الحد الأدنى محتاج «يشوف الكميات».' },
  whPlaceUnknown: { en: 'That place isn\'t one of ours, or it was archived.', ar: 'المكان ده مش من أماكننا، أو اتأرشف.' },
  whPlaceNotYours: { en: 'You don\'t work in that place: Management ticks the places for you in “Team & permissions”.', ar: 'إنت مش شغال في المكان ده: الإدارة بتعلّم لك على أماكنك في «الفريق والصلاحيات».' },
  whPlaceProduction: { en: 'This is the sending place: make another place the sending place first.', ar: 'ده مكان التسليم: خلّي مكان تاني مكان التسليم الأول.' },
  whPlaceLast: { en: 'This is our only open place.', ar: 'ده المكان الوحيد المفتوح عندنا.' },
  whPlaceHolds: { en: '“{name}” still holds stock: move it by a transfer, or count it out, before archiving.', ar: '«{name}» لسه فيه بضاعة: حوّلها لمكان تاني، أو اجردها، قبل الأرشفة.' },
  whPlaceOnTheWay: { en: 'A transfer is on the way to or from “{name}”: it must be received before archiving.', ar: 'فيه تحويل في الطريق من أو لـ«{name}»: لازم يتستلم قبل الأرشفة.' },
  whPlacesNone: { en: 'A storekeeper works in one place at least.', ar: 'أمين المخزن لازم يبقى له مكان واحد على الأقل.' },
  whPlacesAll: { en: 'Management and Finance see every place: there is nothing to tick for them.', ar: 'الإدارة والحسابات بيشوفوا كل الأماكن: مفيش حاجة تتعلّم لهم.' },
  // (Phase 2, stage 2: transfers between our places, W-85, W-90.)
  whTrSamePlace: { en: 'Pick two different places: from and to.', ar: 'اختار مكانين مختلفين: من وإلى.' },
  whTrEmpty: { en: 'Write at least one line: what you send and how many.', ar: 'اكتب سطر واحد على الأقل: هتحوّل إيه وكام.' },
  whTrNotThere: { en: '{place} holds only {have} of «{name}».', ar: '«{place}» فيه {have} بس من «{name}».' },
  whTrNotThereBlind: { en: '{place} doesn\'t hold that many of «{name}».', ar: '«{place}» مفيهوش العدد ده من «{name}».' },
  whTrReserved: { en: '{n} of these pieces are reserved for paid orders («{name}»…). Send them anyway?', ar: '{n} من القطع دي محجوزين لطلبات مدفوعة («{name}»…). تبعتهم برضه؟' },
  whTrCancelled: { en: 'This transfer was cancelled.', ar: 'التحويل ده اتلغى.' },
  whTrReceived: { en: 'Transfer {no} was received already.', ar: 'التحويل {no} اتستلم خلاص.' },
  whTrCountAll: { en: 'Count every line of the transfer: good, damaged and missing.', ar: 'عدّ كل سطور التحويل: السليم والتالف والناقص.' },
  whTrCountSum: { en: '«{name}»: good, damaged and missing add up to what was sent ({sent}).', ar: '«{name}»: السليم والتالف والناقص لازم مجموعهم يساوي اللي اتبعت ({sent}).' },
  whTrGone: { en: 'That transfer isn\'t there any more.', ar: 'التحويل ده مش موجود.' },
  // (Phase 2, stage 3: every flow at its own place.)
  // (#300: «صرف» is for packing only; a made job's blanks leave on the hand-over slip with the send.)
  whIssueMade: { en: 'It is made at a printer or workshop: its blanks leave on the hand-over slip with “Send to printer or workshop”, not from “Issue”.', ar: 'دي بتتعمل عند مطبعة أو ورشة: خامتها السادة بتخرج على إيصال التسليم مع «إرسال للمطبعة/الورشة»، مش من «صرف».' },
  whIssueTwoPlaces: { en: 'These orders are issued from two different places. Issue each place\'s orders on their own note.', ar: 'الطلبات دي بتتصرف من مكانين مختلفين. اصرف طلبات كل مكان في إذن لوحده.' },
  whReadyElsewhere: { en: 'The ready-made piece is at {place}. Transfer it here first.', ar: 'القطعة الجاهزة في {place}. حوّلها هنا الأول.' },
  whPlacesRole: { en: 'Places are ticked for the storekeeper and the Operations cover only.', ar: 'الأماكن بتتعلّم لأمين المخزن وبديله من التشغيل بس.' },
};
// (Several orders on one issue note: the error names the order, W-67.)
for (const k of ['whItemGone', 'whOrderCancelled', 'whNotPaid', 'whIssued', 'whNothingToIssue', 'whHandedOver', 'whIssueMade']) WORDS[`${k}Order`] = { en: `Order {no}: ${WORDS[k].en}`, ar: `طلب {no}: ${WORDS[k].ar}` };
const i18n = require('./i18n');
Object.assign(i18n.MESSAGES, WORDS);

/** Quantities and money in the answers (taken out for a person without the tick). */
const QTY_KEYS = new Set(['shelf', 'reserved', 'available', 'atWorkshops', 'byPlace', 'low', 'lowLines', 'lowAt', 'qty', 'left', 'counted', 'diff', 'owed', 'systemBefore', 'lowCount',
  'onTheWay', 'fromBill', 'early', 'noBill', 'billed', 'need', 'short', 'matched',
  'good', 'spoiled', 'missing', 'unused', 'pieces', 'charged', 'wasted', 'held',
  // (Phase 2: what each of our places holds, on the way between them, a transfer's count.)
  'between', 'atPlaces', 'holds', 'damaged', 'sent',
  'system',
  // (Stage 4: each place's minimum and shelf per line, the refills' numbers.)
  'minAt', 'minShown', 'perPlace', 'min', 'spare', 'toAvailable', 'toMin', 'fromAvailable', 'fromShelf', 'fromReserved', 'fromMin', 'byTransfer', 'level',
  'refillLow', 'refillCan', 'refillPieces', 'refillSend',
  'held', 'heldBefore', 'heldAfter', 'wasteHeld', 'totalIn', 'totalOut', 'handed', 'stillOut', 'gapWaiting', 'lossRate',
  // (No printing in house, stage 3, proposal 13: our free pieces at a printer or workshop, and what is set aside of them.)
  'houseFree', 'fromHouse', 'asideOut', 'asideIn', 'take']);
const MONEY_KEYS = new Set(['value', 'blankCost', 'houseCost', 'fullCost', 'valueBefore', 'valueAfter', 'stockValue', 'suppliers', 'unitCost', 'owedUnit', 'cost', 'price', 'parts', 'chargedCost', 'wastedCost',
  'gapWaitingCost']);
function strip(v, keys, depth = 0) {
  if (depth > 12 || v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map((x) => strip(x, keys, depth + 1));
  const out = {};
  for (const [k, x] of Object.entries(v)) if (!keys.has(k)) out[k] = strip(x, keys, depth + 1);
  return out;
}
const L = (en, ar) => ({ en, ar });
const arNum = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]).replace('.', '٫');

function mount(app, deps) {
  const { store, guard, HttpError, express, products, getProduct, parties, lockCheck, whoName, isLocked } = deps;
  const { orders = () => [], waitsForPayment = () => false, useArgsOf = () => ({ pieces: 1, sides: 0, atHouse: false }) } = deps;
  const { jobArgsOf = () => null, dataDir = null, sharp = null, readyOf = () => null } = deps;
  const day = finance.dayOf; // (Cairo's day, as every money record)
  const productOf = (id) => (id ? getProduct(id) || null : null);
  // #230: a ready-made piece's design by name ({ en, ar } or null), so its label and a scan tell apart the pieces of one
  // product. From deps.designOf (id) when given, else the library's own list: its starter designs and the shop's
  // (<dataDir>/library/index.json, read again when it changes).
  const designOf = deps.designOf || (() => {
    const named = (n) => (n && typeof n === 'object' ? { en: String(n.en || n.ar || ''), ar: String(n.ar || n.en || '') } : n ? { en: String(n), ar: String(n) } : null);
    let seed = null;
    let custom = new Map();
    let stamp = null;
    return (id) => {
      if (!id) return null;
      if (!seed) seed = new Map(require('./library').SEED.map((d) => [d.id, d.name]));
      if (dataDir) {
        try {
          const file = path.join(dataDir, 'library', 'index.json');
          const st = fs.statSync(file);
          const now = `${st.mtimeMs}:${st.size}`;
          if (now !== stamp) {
            custom = new Map(((JSON.parse(fs.readFileSync(file, 'utf8')) || {}).custom || []).map((d) => [d && d.id, d && d.name]));
            stamp = now;
          }
        } catch (e) { /* no designs of the shop's own yet, or half-written: the starter ones */ }
      }
      return named(custom.get(id) || seed.get(id));
    };
  })();
  const perms = (req) => (req.adminWho && req.adminWho.perms) || new Set();
  /** An answer as this person may see it (W-14: the storekeeper starts with quantities only). */
  const view = (req, body) => {
    const p = perms(req);
    let out = body;
    if (!p.has('wh.prices')) out = strip(out, MONEY_KEYS);
    if (!p.has('wh.qty')) out = strip(out, QTY_KEYS);
    return out;
  };
  /**
   * An error from the stock modules as an HttpError. Four of them say a quantity (what our shelf or a workshop holds,
   * what is still out, what an item used): for whoever doesn't see quantities they say it without the number, so a
   * blind count stays blind (QA of 3 Dec 2026, W-74).
   */
  const BLIND_ERRORS = { whNotOnShelf: 'whNotOnShelfBlind', whNotAtHouse: 'whNotAtHouseBlind', whBackTooMany: 'whBackTooManyBlind', whReturnTooMany: 'whReturnTooManyBlind',
    whWasteHeld: 'whWasteHeldBlind', whWasteNotOnShelf: 'whWasteNotOnShelfBlind', whWasteShort: 'whWasteShortBlind', whTrNotThere: 'whTrNotThereBlind' };
  const fail = (req, status, r) => {
    const blind = !perms(req).has('wh.qty') && BLIND_ERRORS[r.error];
    if (!blind) return new HttpError(status, r.error, r.params || {});
    const { have, left, free, held, qty, ...rest } = r.params || {};
    return new HttpError(status, blind, rest);
  };
  /** What the screens need to know about the person: their warehouse permissions. */
  const mine = (req) => ({ perms: [...perms(req)].filter((x) => x === 'wh' || x.startsWith('wh.')), storekeeper: Boolean(req.adminWho && (req.adminWho.roles || []).includes('warehouse')) });
  /** Stage 2: the order items to be made (paid, not cancelled, not done), each with what it takes. */
  const openItems = () => {
    const out = [];
    for (const o of orders()) {
      if (o.cancelled || waitsForPayment(o)) continue;
      for (const it of o.items || []) if (it.status === 'queued' || it.status === 'printing') out.push({ order: o, item: it, args: useArgsOf(o, it) });
    }
    return out;
  };
  const reservedNow = () => whOut.reservations(store.db, openItems());
  /** #222: what waste waiting for Management holds (phase 2: at some places), per stock item (wh-house wasteByMaterial). */
  const wasteNow = (at = [wh.MAIN]) => whHouse.wasteByMaterial(whHouse.wasteHeld(store.db, at));
  /**
   * Phase 2: the places a screen shows (`?place=`: an id, 'all', or nothing for the person's own; src/wh-places.js
   * resolve), and what the item rows count there: the reservations of the orders reserved at those places (stage 3:
   * each at the production place of the day it was paid), and the waste waiting for Management reported there.
   */
  const scopeFor = (req) => {
    const r = places.resolve(store.db, req.adminWho, req.query && req.query.place);
    if (r.error) throw new HttpError(r.status || 400, r.error);
    return r;
  };
  const rowsAt = (at, res = reservedNow()) => {
    const shown = { reserved: whOut.reservedAt(res, at), waste: wasteNow(at) };
    // (Stage 4: with several places, each place's own reservations and waste too, for its minimum: wh.itemRow perPlace.)
    if (places.several(store.db)) shown.perPlace = at.map((p) => [p, whOut.reservedAt(res, [p]), wasteNow([p])]);
    return shown;
  };
  /**
   * Phase 2, stage 3: the place a change happens at (`body.place`): one of ours this person works in; nothing sent, the
   * person's first place (Management and Finance: the production place; one place: `main`, as before).
   */
  const actAt = (req, db, asked) => {
    const q = asked == null || asked === '' ? '' : String(asked);
    if (!q) { const scope = places.scopeOf(db, req.adminWho); return scope ? scope[0] : places.production(db); }
    if (!places.liveIds(db).includes(q)) throw new HttpError(404, 'whPlaceUnknown');
    if (!places.worksIn(db, req.adminWho, q)) throw new HttpError(403, 'whPlaceNotYours');
    return q;
  };
  /** A note at a place this person doesn't work in: not theirs to open (Management and Finance: every place). */
  const seesPlace = (req, placeId) => {
    const scope = places.scopeOf(store.db, req.adminWho);
    if (scope && !scope.includes(placeId)) throw new HttpError(403, 'whPlaceNotYours');
  };
  /** A note seen by this person: one at a place they work in (Management and Finance: every note). */
  const notePlace = (n) => (n && n.placeId) || wh.MAIN;
  const inScope = (at) => (n) => at.includes(notePlace(n));
  const rowOf = (m, shown = { reserved: new Map(), waste: wasteNow() }, at = [wh.MAIN]) => {
    const perPlace = shown.perPlace ? Object.fromEntries(shown.perPlace.map(([p, r, w]) => [p, { reserved: r.get(m.id) || {}, waste: w.get(m.id) || {} }])) : null;
    const row = wh.itemRow(store.db, m, m.productId ? productOf(m.productId) : null, { reserved: shown.reserved.get(m.id) || {}, wasteHeld: shown.waste.get(m.id) || {}, at, perPlace });
    // #214: a blank linked to a product: whether its product's recipe (what paid orders hold) takes it.
    const use = wh.recipeState(store.db, m);
    // (W-95: a returned ready-made piece's picture, from the order it came from.)
    const pic = wh.isReturned(m) ? pictureOf(m.returned.itemId) : null;
    return { ...row, ...(use ? { recipeUse: use } : {}), ...(pic ? { picture: pic } : {}) };
  };
  /**
   * «قائمة الشراء» looks at every place together (W-86): the rows over all our places, with every reservation and every
   * place's waiting waste (one place: as before).
   */
  const buyRows = (db, held) => {
    const live = places.liveIds(db);
    const shown = { ...rowsAt(live, held), reserved: held.byMaterial };
    return (db.materials || []).map((m) => rowOf(m, shown, live));
  };
  /**
   * Stage 4 (W-86, W-90 point 6): «قائمة الشراء» over all our places, and the refill suggestions under it. With several
   * places, a stocked line is to buy when what all places have available (with what is on the way between them) is at or
   * under the company-wide level; its quantity starts at what is still short after the transfers (`short`), and it says
   * which place needs it (`forPlace`) and what comes by transfer (`transfers`). One place: as before.
   */
  const buyNow = (db, held) => {
    const rows = buyRows(db, held);
    const live = places.liveIds(db);
    if (live.length < 2) return { rows, lines: whOut.toBuy(db, rows, held), refill: null };
    const inc = mins.incoming(db);
    const production = places.production(db);
    const refill = mins.refills(db, rows, { live, production, inc });
    const more = {
      incoming: (mid, vid) => live.reduce((s, p) => s + mins.comingTo(inc, p, mid, vid), 0),
      line: (mid, vid) => refill.byLine.get(`${mid}|${vid}`) || null,
      production,
    };
    return { rows, lines: whOut.toBuy(db, rows, held, more), refill };
  };
  const toBuyNow = (db, held) => buyNow(db, held).lines;
  const itemFor = (id) => {
    const m = stock.materialOf(store.db, String(id || ''));
    if (!m) throw new HttpError(404, 'materialGone');
    return m;
  };
  /** A stock item's line in words: «تيشيرت سادة أبيض M». */
  const lineName = (m, vid, l) => {
    if (!vid) return m.name;
    const g = m.productId ? wh.gridOf(store.db, productOf(m.productId)).find((x) => x.id === vid) : null;
    const part = g ? [g.color && g.color[l], g.size && g.size[l]].filter(Boolean).join(' ') : vid;
    return `${m.name} ${part}`;
  };
  const NOTE_MORE = ['itemId', 'orderNo', 'to', 'afterUse', 'usedAt', 'partyId', 'billId', 'note',
    'houseId', 'jobId', 'jobs', 'due', 'handoverId', 'handoverNo', 'gap', 'decision', 'photos', 'cancelled',
    // (No printing in house, stage 2: why a slip waits for «سلّم», and who asked for it with the send.)
    'waits', 'asked', 'waited',
    'kind', 'month', 'week', 'reason', 'decided', 'ready', 'items', 'takenBy', 'usedBy', 'back', 'made', 'returnedReady',
    // (Phase 2, stage 2: a transfer's places, its value and pieces, its count, the reserved pieces the sender said yes to.)
    'from', 'value', 'pieces', 'received', 'reservedSent',
    // (Stage 3: the place a note happened at, when not `main`.)
    'placeId'];
  const noteRow = (n) => ({ id: n.id, no: n.no, type: n.type, ...(n.opening ? { opening: true } : {}), date: n.date, at: n.at, by: n.by || null, status: n.status, lines: n.lines || [], ...(n.approvedBy ? { approvedBy: n.approvedBy } : {}),
    ...Object.fromEntries(NOTE_MORE.filter((k) => n[k] !== undefined && n[k] !== null && n[k] !== '').map((k) => [k, n[k]])) });

  // ---------- The warehouse's home and its stock items ----------
  app.get('/api/admin/warehouse', guard, (req, res) => {
    const db = store.db;
    const scope = scopeFor(req);
    const held = reservedNow();
    const shown = rowsAt(scope.at, held);
    const items = (db.materials || []).map((m) => rowOf(m, shown, scope.at));
    // (Stage 4: «قائمة الشراء» over all places and the refills; with several places, the refills of the places shown.)
    const buy = buyNow(db, held);
    const refillTodo = () => {
      if (!buy.refill) return {};
      const at = (p) => scope.at.includes(p);
      const low = new Set();
      const can = new Set();
      let pieces = 0;
      for (const r of buy.refill.routes) {
        for (const l of r.lines) {
          if (!at(r.to)) continue;
          low.add(`${r.to}|${l.materialId}|${l.variantId}`);
          can.add(`${r.to}|${l.materialId}|${l.variantId}`);
          pieces += l.qty;
        }
      }
      for (const x of buy.refill.short) if (at(x.placeId)) low.add(`${x.placeId}|${x.materialId}|${x.variantId}`);
      const send = buy.refill.routes.filter((r) => at(r.from) && places.worksIn(db, req.adminWho, r.from)).reduce((n, r) => n + r.lines.length, 0);
      return { refillLow: low.size, refillCan: can.size, refillPieces: Math.round(pieces * 1000) / 1000, refillSend: send };
    };
    // (Stage 3: the orders reserved at the places shown.)
    // (No printing in house, stage 2: an item whose blanks are on a slip waiting for «سلّم» is not one to issue.)
    // (#300: «صرف» is for packing only: plain items, and the returned ready-made pieces matching an order; a made job's
    // blanks leave on the hand-over slip, so it is never counted here.)
    const here = { ...held, items: held.items.filter((x) => scope.at.includes(x.place) && !whHouse.pendingFor(db, x.item.id).length && !whOut.madeJob(db, x.item)) };
    const readyHere = readyItems(db, scope.at).filter((r) => !here.items.some((x) => x.item.id === r.itemId));
    const opened = wh.openedIds(db);
    // (#282 F16: the number on «المطابع والورش»: the slips waiting there, each once: due back by today, waiting for
    // «سلّم», or holding blanks of a job that came back (card 6, to count: F5).)
    const today = day(new Date().toISOString());
    const wsBack = backSlips(db, scope.at).map((x) => x.ho.id);
    const wsTab = new Set([...whHouse.openHandovers(db).filter(inScope(scope.at)).filter((n) => n.due && n.due <= today).map((n) => n.id), ...whHouse.pendingSlips(db).filter(inScope(scope.at)).map((n) => n.id), ...wsBack]).size;
    res.json(view(req, {
      // (Stage 2: today's to-dos on the home screen.)
      todo: {
        toReceive: whIn.toReceive(db).length, waitingBill: whIn.waitingNotes(db).length,
        toIssue: here.items.length + readyHere.length, usedWithoutNote: whOut.usedWithoutNote(db).filter((x) => scope.at.includes(x.placeId || wh.MAIN)).length,
        // (No printing in house, picture ni-w2: jobs done with no slip at the places shown, and their pieces.)
        ...noSlipTodo(db, scope.at),
        waitingStock: [...whOut.waitingItems(db, held).keys()].filter((id) => here.items.some((x) => x.item.id === id)).length, toBuy: buy.lines.length,
        // (Stage 4: lines under their place's minimum at the places shown, how many can come by transfer, and how many
        // lines this person's places send, W-90 point 10.)
        ...refillTodo(),
        // (Stage 3: hand-overs due back by today, and gaps waiting for Management.)
        workshopsDue: whHouse.openHandovers(db).filter(inScope(scope.at)).filter((n) => n.due && n.due <= day(new Date().toISOString())).length, gapsWaiting: whHouse.waitingGaps(db).length,
        // (No printing in house, stage 2, proposals 4 and 15: slips made with a send, waiting for this place's «سلّم».)
        toHand: whHouse.pendingSlips(db).filter(inScope(scope.at)).length,
        wsBack: wsBack.length, wsTab,
        // (Stage 4: the counts open, what waits for Management, and the month's full count from 3 days before its end.
        // Phase 2: of the places shown.)
        ...countsTodo(db, scope.at),
        // #230: products linked to two blanks or more (before the rule): to merge or archive one.
        blankClash: wh.blankClashes(db).length,
        // (W-95: made pieces back from customers, waiting for Management's decision.)
        returnsWaiting: whControl.returnsWaiting(db),
        // (Phase 2, stage 2: transfers on the way to the places shown, and transfers' gaps waiting for Management.)
        trToReceive: trans.onTheWay(db).filter((n) => scope.at.includes(n.to)).length, trGaps: trans.waitingGaps(db).length,
      },
      me: mine(req),
      // (No printing in house, picture ni-w2: the card «اتسلّم للمطبعة/الورشة من غير إيصال», each job.)
      noSlip: noSlipRows(db, scope.at),
      // (Phase 2: our places, the one shown, and the ones this person works in; null = every place.)
      where: whereFor(req, scope),
      kinds: wh.KINDS, modes: wh.MODES, units: stock.UNITS,
      places: wh.placesOf(db, parties()),
      items,
      low: items.filter((i) => !i.archived).flatMap((i) => i.lines.filter((l) => l.low).map((l) => ({ materialId: i.id, variantId: l.id,
        // (Stage 4: with several places, the places under their own minimum.)
        ...(l.perPlace ? { at: Object.keys(l.perPlace).filter((p) => l.perPlace[p].low) } : {}) }))),
      // (The first count, W-17: which stock items have started from real numbers.)
      opening: { opened: [...opened], toCount: items.filter((i) => !i.archived && !opened.has(i.id)).map((i) => i.id), notes: (db.stockNotes || []).filter((n) => n.type === 'count' && n.opening).map((n) => ({ id: n.id, no: n.no, date: n.date, at: n.at, by: n.by || null, lines: (n.lines || []).length })) },
      products: products().filter((p) => p && p.status !== 'removed').map((p) => ({ id: p.id, name: p.name, lines: wh.gridOf(db, p).length })),
      parties: parties().filter((p) => !p.archived && !p.gone).map((p) => ({ id: p.id, name: p.name, kind: p.kind, ...(p.whatsapp || p.phone ? { phone: p.whatsapp || p.phone } : {}) })),
      // (The screens, 3 Dec: the latest notes of every kind for the home's «آخر الأذونات»; a count's lines blind.)
      latest: (db.stockNotes || []).filter((n) => (n.type === 'transfer' ? trans.touches(n, scope.at) : inScope(scope.at)(n))).slice(-8).reverse().map((n) => (n.type === 'count' ? countRow(n, req) : noteRow(n))),
    }));
  });
  app.get('/api/admin/warehouse/items/:id', guard, (req, res) => {
    const m = itemFor(req.params.id);
    const db = store.db;
    const scope = scopeFor(req);
    const mine2 = (x) => x.materialId === m.id;
    res.json(view(req, {
      me: mine(req),
      where: whereFor(req, scope),
      item: rowOf(m, rowsAt(scope.at), scope.at),
      grid: m.productId ? wh.gridOf(db, productOf(m.productId)) : [],
      moves: (db.stockMoves || []).filter(mine2).slice(-300).reverse(),
      // (Which bill a lot came from: with the money only.)
      lots: (db.stockLots || []).filter(mine2).slice(-300).reverse().map((l) => ({ id: l.id, qty: l.qty, left: l.left, unitCost: l.unitCost, date: l.date, source: l.source, variantId: stock.variantOf(l), placeId: stock.placeOf(l), ...(l.void || l.voided ? { void: true } : {}), ...(perms(req).has('wh.prices') && l.billId ? { billId: l.billId } : {}) })),
      counts: (db.stockCounts || []).filter(mine2).slice(-100).reverse(),
      // (A count's lines blind here too, as on the count screen: review, 2 Dec.)
      notes: (db.stockNotes || []).filter((n) => (n.lines || []).some(mine2)).slice(-100).reverse().map((n) => (n.type === 'count' ? countRow(n, req) : noteRow(n))),
      // (No printing in house, stage 3, proposal 13, picture ni-w6b: every piece of ours at a printer or workshop.)
      atHouse: atHouseRows(db, m.id),
      noSlip: noSlipMoves(db, m.id), // (picture ni-w2: its moves taken with no slip, «من غير إيصال»)
    }));
  });

  // ---------- Adding and changing a stock item ----------
  /** Saved from what was sent; the prices kept as they are for a person who can't see them, the mode for one who can't set it. */
  const saveItem = (req, cur, body) => {
    const p = perms(req);
    const b = { ...(body || {}) };
    // (Without «يشوف الأسعار» the suppliers' prices are not theirs to see or change: kept as they are.)
    if (!p.has('wh.prices')) b.suppliers = cur ? cur.suppliers || [] : [];
    const { item, error } = wh.cleanItem(store.db, b, { parties: parties(), products: products(), cur });
    if (error) throw new HttpError(400, error);
    // (Without «يشوف الكميات» the warning levels are never shown, so never sent: kept as they are, not cleared.)
    if (!p.has('wh.qty') && cur) {
      item.lowAt = cur.lowAt == null ? null : cur.lowAt;
      // (Stage 4: each place's minimum and a hand-typed level likewise.)
      for (const k of ['minAt', 'lowHand']) { if (cur[k] !== undefined) item[k] = cur[k]; else delete item[k]; }
      if (Array.isArray(item.variants)) {
        const was = new Map((cur.variants || []).map((v) => [v.id, v]));
        item.variants = item.variants.map(({ lowAt, minAt, lowHand, ...v }) => {
          const c = was.get(v.id) || {};
          return { ...v, ...(c.lowAt != null ? { lowAt: c.lowAt } : {}), ...(c.minAt ? { minAt: c.minAt } : {}), ...(c.lowHand ? { lowHand: true } : {}) };
        });
      }
    }
    // (The supply mode is Management's, or whom it ticks (W-14): a new item starts as «بنخزّنه» without it.)
    if (!p.has('wh.mode') && wh.modesOf(cur || {}) !== wh.modesOf(item)) throw new HttpError(403, 'whNoMode');
    if (wh.relinkBlocked(store.db, cur, item)) throw new HttpError(409, 'whHasStock');
    // (Everything is checked before anything changes: store.mutate keeps what was changed before a throw.)
    const m = store.mutate((db) => {
      db.materials ||= [];
      if (db.materials.some((m) => m.id !== (cur && cur.id) && !m.archived && m.name.toLowerCase() === item.name.toLowerCase())) throw new HttpError(409, 'materialExists');
      // #230: one blank per product (Management, 3 Dec 2026): a second one is refused, naming the first.
      const other = wh.blankTaken(db, item, cur);
      if (other) throw Object.assign(new HttpError(409, 'whBlankLinked', { product: (productOf(item.productId) || {}).name || item.productId, name: other.name }), { extra: { itemId: other.id } });
      const i = cur ? db.materials.findIndex((x) => x.id === cur.id) : -1;
      if (cur && i < 0) throw new HttpError(404, 'materialGone');
      if (!cur && db.materials.length >= 2000) throw new HttpError(400, 'tooMany');
      const saved = cur ? { ...item, id: cur.id, createdAt: cur.createdAt, updatedAt: new Date().toISOString() } : { id: crypto.randomUUID(), ...item, createdAt: new Date().toISOString() };
      // #214: a blank linked to a product whose recipe has no blank: the recipe takes it, 1 per piece (what paid
      // orders reserve and issue). A recipe that takes another blank is left as it is (never two blanks per piece).
      const add = (wh.recipeState({ ...db, materials: [...db.materials.filter((x) => x.id !== saved.id), saved] }, saved) || {}).state === 'add';
      if (cur) db.materials[i] = saved;
      else db.materials.push(saved);
      if (add) {
        db.recipes ||= {};
        db.recipes[saved.productId] = [...(Array.isArray(db.recipes[saved.productId]) ? db.recipes[saved.productId] : []), { materialId: saved.id, qty: 1, per: 'piece' }];
      }
      return { ...saved, recipeAdded: add };
    });
    const { recipeAdded, ...out } = m;
    return { m: out, recipeAdded };
  };
  /** #214: what the activity line adds when the recipe took the blank. */
  const recipeSaid = (m, added) => {
    if (!added) return L('', '');
    const p = productOf(m.productId);
    const name = p ? p.name : { en: m.productId, ar: m.productId };
    return L(`; added to the recipe of ${name.en || name.ar}: 1 per piece`, `، واتضاف لوصفة ${name.ar || name.en}: ١ لكل قطعة`);
  };
  const kindWord = { blank: L('blank', 'خامة سادة'), supply: L('production supply', 'مستلزمات إنتاج'), packaging: L('packaging', 'تغليف'), ready: L('ready-made (returned)', 'منتج جاهز (مرتجع)') };
  app.post('/api/admin/warehouse/items', guard, express.json({ limit: '16kb' }), (req, res) => {
    const { m, recipeAdded } = saveItem(req, null, req.body);
    const more = recipeSaid(m, recipeAdded);
    res.locals.summary = L(`New stock item: ${m.name} (${kindWord[m.kind].en})${more.en}`, `صنف جديد: ${m.name} (${kindWord[m.kind].ar})${more.ar}`);
    res.status(201).json(view(req, { item: rowOf(m) }));
  });
  app.put('/api/admin/warehouse/items/:id', guard, express.json({ limit: '16kb' }), (req, res) => {
    const cur = itemFor(req.params.id);
    const { m, recipeAdded } = saveItem(req, cur, req.body);
    const more = recipeSaid(m, recipeAdded);
    res.locals.summary = L(`Stock item details: ${m.name}${more.en}`, `بيانات صنف: ${m.name}${more.ar}`);
    res.json(view(req, { item: rowOf(m) }));
  });
  // W-95 (the owner's rule of 3 Dec 2026): «صنّف الأصناف دي», an item's kind alone { kind }, for an item saved before the
  // kinds (or to correct one): nothing else about it changes. A product's recipe takes blanks only, and only a blank or a
  // ready-made piece is linked to a product (src/warehouse.js kindProblem).
  app.put('/api/admin/warehouse/items/:id/kind', guard, express.json({ limit: '1kb' }), (req, res) => {
    const cur = itemFor(req.params.id);
    const kind = String((req.body || {}).kind || '');
    const m = store.mutate((db) => {
      const it = (db.materials || []).find((x) => x.id === cur.id);
      if (!it) throw new HttpError(404, 'materialGone');
      const bad = wh.kindProblem(db, it, kind);
      if (bad) throw new HttpError(400, bad.error);
      const other = wh.blankTaken(db, { ...it, kind }, it);
      if (other) throw Object.assign(new HttpError(409, 'whBlankLinked', { product: (productOf(it.productId) || {}).name || it.productId, name: other.name }), { extra: { itemId: other.id } });
      const was = it.kind;
      Object.assign(it, { kind, updatedAt: new Date().toISOString() });
      return { ...it, was };
    });
    const { was, ...item } = m;
    res.locals.summary = L(`Kind of ${item.name}: ${kindWord[kind].en}${wh.KINDS.includes(was) && was !== kind ? ` (was ${kindWord[was].en})` : ''}`, `نوع ${item.name}: ${kindWord[kind].ar}${wh.KINDS.includes(was) && was !== kind ? ` (كان ${kindWord[was].ar})` : ''}`);
    res.json(view(req, { item: rowOf(item) }));
  });
  // The supply mode alone (W-5), for whom Management ticks «يحدد طريقة التوفير»: { mode?, variants?: [{ id, mode }] }
  // (`variants`: every size × colour with a mode of its own; one left out follows the item's mode).
  const modeWord = { stock: L('we stock it', 'بنخزّنه'), perOrder: L('bought per order', 'بيتشترى مع الطلب'), house: L('the printer or workshop brings it', 'المطبعة/الورشة بتوفّره') };
  app.put('/api/admin/warehouse/items/:id/modes', guard, express.json({ limit: '16kb' }), (req, res) => {
    const cur = itemFor(req.params.id);
    const b = req.body || {};
    if (b.variants !== undefined && !Array.isArray(b.variants)) throw new HttpError(400, 'whVariant');
    const sent = new Map((b.variants || []).map((v) => [v && v.id, v && v.mode]));
    const variants = (cur.variants || []).map((v) => ({ id: v.id, ...(v.lowAt != null ? { lowAt: v.lowAt } : {}), ...(b.variants === undefined ? (v.mode ? { mode: v.mode } : {}) : sent.has(v.id) ? { mode: sent.get(v.id) } : {}) }));
    for (const id of sent.keys()) if (!variants.some((v) => v.id === id)) throw new HttpError(400, 'whVariant');
    const { m, recipeAdded } = saveItem(req, cur, { ...cur, suppliers: cur.suppliers || [], mode: b.mode === undefined ? cur.mode || 'stock' : b.mode, variants });
    const more = recipeSaid(m, recipeAdded);
    res.locals.summary = L(`Supply mode of ${m.name}: ${modeWord[wh.modeOf(m)].en}${(m.variants || []).some((v) => v.mode) ? ' (some sizes and colours differ)' : ''}${more.en}`, `طريقة توفير ${m.name}: ${modeWord[wh.modeOf(m)].ar}${(m.variants || []).some((v) => v.mode) ? ' (فيه مقاسات وألوان مختلفة)' : ''}${more.ar}`);
    res.json(view(req, { item: rowOf(m) }));
  });

  // ---------- Phase 2: our places (Management, 3 Dec 2026; src/wh-places.js; W-82 … W-90) ----------
  /** What a screen needs about the places: all of ours, the production place, the one shown, and this person's. */
  const whereFor = (req, scope) => {
    const db = store.db;
    return { list: places.list(db), production: places.production(db), several: places.several(db), place: scope.place, at: scope.at, mine: places.scopeOf(db, req.adminWho) };
  };
  /** The people who may be ticked to a place (the storekeepers and the Operations people), each with their places. */
  const workers = (db) => (db.staff || []).filter((u) => u.active !== false).map((u) => ({ u, rs: roles.rolesOf(u) }))
    .filter(({ rs }) => !rs.includes('owner') && !rs.includes('finance') && (rs.includes('warehouse') || rs.includes('operations')))
    .map(({ u, rs }) => ({ id: u.id, name: u.name || u.username, storekeeper: rs.includes('warehouse'), cover: (u.extraPerms || []).includes('wh.issue'), places: Array.isArray(u.whPlaces) ? u.whPlaces : [], locked: Boolean(isLocked(u)) }));
  /** «الأماكن» (Management): every place, archived too, what each holds and has on the way, and who works where. */
  const placesAnswer = () => {
    const db = store.db;
    const held = (id) => {
      let pieces = 0;
      let value = 0;
      let items = 0;
      for (const m of db.materials || []) {
        const x = stock.stockOf(db, m.id, { placeId: id });
        if (Math.abs(x.qty) > 1e-9) { items += 1; pieces += x.qty; value += Number(x.value) || 0; }
      }
      return { items, qty: Math.round(pieces * 1000) / 1000, value: Math.round(value * 100) / 100 };
    };
    return {
      list: places.list(db, { archived: true }).map((p) => ({ ...p, holds: held(p.id), onTheWay: places.onTheWayWith(db, p.id).map((n) => ({ id: n.id, no: n.no, from: n.from, to: n.to })) })),
      production: places.production(db),
      workers: workers(db),
      max: places.MAX_PLACES,
    };
  };
  const placeSaid = (p) => L(p.name.en, p.name.ar);
  /** A refusal from src/wh-places.js, a place's name ({ en, ar }) said in the page's language. */
  const placeFail = (req, x) => {
    const lang = i18n.langOf(req);
    const params = Object.fromEntries(Object.entries(x.params || {}).map(([k, v]) => [k, v && typeof v === 'object' && 'ar' in v ? v[lang] || v.ar : v]));
    return new HttpError(x.status || 400, x.error, params);
  };
  app.get('/api/admin/warehouse/places', guard, (req, res) => res.json(view(req, placesAnswer())));
  app.post('/api/admin/warehouse/places', guard, express.json({ limit: '2kb' }), (req, res) => {
    const at = new Date().toISOString();
    const r = store.mutate((db) => {
      const x = places.add(db, req.body, { id: crypto.randomUUID(), at });
      if (x.error) throw placeFail(req, x);
      return x;
    });
    res.locals.summary = L(`New place: ${r.place.name.en}`, `مكان جديد: ${r.place.name.ar}`);
    res.status(201).json(view(req, { ...placesAnswer(), added: r.place.id }));
  });
  app.put('/api/admin/warehouse/places/:id', guard, express.json({ limit: '2kb' }), (req, res) => {
    const at = new Date().toISOString();
    const r = store.mutate((db) => {
      const x = places.change(db, req.params.id, req.body, { at });
      if (x.error) throw placeFail(req, x);
      return x;
    });
    const was = placeSaid({ name: r.before.name });
    res.locals.summary = L(`The place “${was.en}” is now “${r.place.name.en}”${r.place.address ? ` (${r.place.address})` : ''}`, `المكان «${was.ar}» بقى «${r.place.name.ar}»${r.place.address ? ` (${r.place.address})` : ''}`);
    res.json(view(req, placesAnswer()));
  });
  app.post('/api/admin/warehouse/places/:id/production', guard, (req, res) => {
    const at = new Date().toISOString();
    const r = store.mutate((db) => {
      const x = places.setProduction(db, req.params.id, { at, by: whoName(req) });
      if (x.error) throw placeFail(req, x);
      return x;
    });
    res.locals.summary = L(`The sending place is now “${r.place.name.en}”`, `مكان التسليم بقى «${r.place.name.ar}»`);
    res.json(view(req, placesAnswer()));
  });
  app.post('/api/admin/warehouse/places/:id/archive', guard, (req, res) => {
    const at = new Date().toISOString();
    const r = store.mutate((db) => {
      const x = places.archive(db, req.params.id, { at });
      if (x.error) throw placeFail(req, x);
      return x;
    });
    res.locals.summary = L(`The place “${r.place.name.en}” was archived`, `المكان «${r.place.name.ar}» اتأرشف`);
    res.json(view(req, placesAnswer()));
  });
  app.put('/api/admin/warehouse/places-of/:staffId', guard, express.json({ limit: '2kb' }), (req, res) => {
    const ids = (req.body || {}).places;
    const r = store.mutate((db) => {
      const u = (db.staff || []).find((y) => y.id === req.params.staffId && y.active !== false);
      if (!u) throw new HttpError(404, 'notFound');
      // (A protected Management account is never changed from the dashboard: Management's rule, 30 Nov 2026.)
      if (isLocked(u)) throw new HttpError(403, 'staffProtected');
      const x = places.setStaffPlaces(db, u, ids, { rolesOf: roles.rolesOf });
      if (x.error) throw placeFail(req, x);
      return { ...x, who: u.name || u.username };
    });
    const names = (l) => r.places.map((id) => places.nameOf(store.db, id, l)).join(l === 'ar' ? '، ' : ', ');
    res.locals.summary = r.places.length ? L(`${r.who} works in: ${names('en')}`, `${r.who} بيشتغل في: ${names('ar')}`) : L(`${r.who}: the sending place (no place ticked)`, `${r.who}: مكان التسليم (مفيش مكان متعلّم)`);
    res.json(view(req, placesAnswer()));
  });

  // ---------- Phase 2, stage 2: transfers between our places «التحويلات» (W-85, W-90; src/wh-transfers.js) ----------
  const placeLabel = (id) => L(places.nameOf(store.db, id, 'en'), places.nameOf(store.db, id, 'ar'));
  /** A transfer as the screens show it: its lines named, its places named, what is still on the way. */
  const trRow = (n) => ({ ...noteRow(n), lines: named(n.lines), fromName: placeLabel(n.from), toName: placeLabel(n.to),
    ...(n.status === 'sent' || n.status === 'waiting' ? { onTheWay: trans.leftOnTheWay(store.db, n) } : {}) });
  const trFor = (db, id) => {
    const n = trans.noteOf(db, id);
    if (!n) throw new HttpError(404, 'whTrGone');
    return n;
  };
  /** Someone who works in the place (Management and Finance: every place; src/wh-places.js worksIn). */
  const worksHere = (req, db, placeId) => {
    if (!places.liveIds(db).includes(placeId)) throw new HttpError(404, 'whPlaceUnknown');
    if (!places.worksIn(db, req.adminWho, placeId)) throw new HttpError(403, 'whPlaceNotYours');
  };
  /**
   * The reservations of paid orders at a place, per line (wh-house keyOf): what is asked before it is sent (W-90 point
   * 8).
   */
  const reservedLines = (placeId) => {
    const out = new Map();
    for (const [mid, r] of whOut.reservedAt(reservedNow(), [placeId])) for (const [vid, q] of Object.entries(r)) out.set(whHouse.keyOf(mid, vid), q);
    return out;
  };
  const trSaid = (n, l) => `${n.no} ${places.nameOf(store.db, n.from, l)} → ${places.nameOf(store.db, n.to, l)}`;
  // «التحويلات»: the transfers to or from the places shown (?place=), on the way, waiting for Management, and the latest.
  app.get('/api/admin/warehouse/transfers', guard, (req, res) => {
    const db = store.db;
    const scope = scopeFor(req);
    const mineOnly = trans.all(db).filter((n) => trans.touches(n, scope.at));
    const done = mineOnly.filter((n) => n.status === 'received' || n.status === 'cancelled');
    res.json(view(req, {
      where: whereFor(req, scope),
      sent: mineOnly.filter((n) => n.status === 'sent').map(trRow),
      waiting: mineOnly.filter((n) => n.status === 'waiting').map(trRow),
      done: done.slice(-30).reverse().map(trRow),
    }));
  });
  app.get('/api/admin/warehouse/transfers/:id', guard, (req, res) => {
    const n = trFor(store.db, req.params.id);
    const scope = places.scopeOf(store.db, req.adminWho);
    if (scope && !trans.touches(n, scope)) throw new HttpError(403, 'whPlaceNotYours');
    res.json(view(req, { note: trRow(n) }));
  });
  // A transfer sent: { from, to, lines: [{ materialId, variantId, qty }], note?, reservedOk? }. Reserved pieces: asked
  // first (409 whTrReserved with `reserved`: the lines), sent once the sender says yes (`reservedOk`).
  app.post('/api/admin/warehouse/transfers', guard, express.json({ limit: '16kb' }), (req, res) => {
    const b = req.body || {};
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const reserved = reservedLines(typeof b.from === 'string' ? b.from : '');
    const n = store.mutate((db) => {
      worksHere(req, db, typeof b.from === 'string' ? b.from : '');
      const r = trans.cleanSend(db, b, { reserved, productOf });
      if (r.error) {
        const e = r.status === 404 ? new HttpError(404, r.error) : fail(req, r.status || 400, r);
        if (r.extra) e.extra = r.extra;
        throw e;
      }
      return trans.applySend(db, { ...r, date, at, by: whoName(req), newId: uuid });
    });
    res.locals.summary = L(`Transfer ${trSaid(n, 'en')}: ${linesSaid(n.lines, 'en')}${n.reservedSent ? ' (with pieces reserved for orders)' : ''}`, `تحويل ${trSaid(n, 'ar')}: ${linesSaid(n.lines, 'ar')}${n.reservedSent ? ' (فيه قطع محجوزة لطلبات)' : ''}`);
    res.status(201).json(view(req, { note: trRow(n) }));
  });
  // Sent by mistake, before it is counted: its pieces back at the sending place.
  app.post('/api/admin/warehouse/transfers/:id/cancel', guard, (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const cur = trFor(db, req.params.id);
      worksHere(req, db, cur.from);
      const r = trans.cancel(db, cur, { date, at, by: whoName(req), newId: uuid });
      if (r.error) throw new HttpError(409, r.error, r.params || {});
      return r;
    });
    res.locals.summary = L(`Cancelled transfer ${trSaid(n, 'en')}: its pieces are back where they were`, `لغى التحويل ${trSaid(n, 'ar')}: القطع رجعت مكانها`);
    res.json(view(req, { note: trRow(n) }));
  });
  // Received: { lines: [{ materialId, variantId, good, damaged, missing? }], note? }, by the receiving place.
  app.post('/api/admin/warehouse/transfers/:id/receive', guard, express.json({ limit: '16kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const cur = trFor(db, req.params.id);
      worksHere(req, db, cur.to);
      const r = trans.cleanReceive(db, cur, req.body, { productOf });
      if (r.error) throw fail(req, r.status || 400, r);
      return trans.applyReceive(db, cur, { ...r, date, at, by: whoName(req), newId: uuid });
    });
    const sum = (k) => n.received.lines.reduce((x, l) => x + (l[k] || 0), 0);
    res.locals.summary = L(`Received transfer ${trSaid(n, 'en')}: ${sum('good')} good, ${sum('damaged')} damaged, ${sum('missing')} missing${n.gap ? '; the gap waits for Management' : ''}`,
      `استلام التحويل ${trSaid(n, 'ar')}: ${arNum(sum('good'))} سليم، ${arNum(sum('damaged'))} تالف، ${arNum(sum('missing'))} ناقص${n.gap ? '؛ الفرق مستني قرار الإدارة' : ''}`);
    res.json(view(req, { note: trRow(n) }));
  });
  // Management's decision on a transfer's gap: our waste (W-90 point 9), the only one.
  app.post('/api/admin/warehouse/transfers/:id/decide', guard, express.json({ limit: '1kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const r = trans.decide(db, trFor(db, req.params.id), { date, at, by: whoName(req), newId: uuid });
      if (r.error) throw new HttpError(409, r.error, r.params || {});
      return r;
    });
    res.locals.summary = L(`Transfer gap ${trSaid(n, 'en')} decided: our waste EGP ${n.decision.wastedCost}`, `فرق التحويل ${trSaid(n, 'ar')} اتقرر: هالك علينا ${arNum(n.decision.wastedCost)} ج.م.`);
    res.json(view(req, { note: trRow(n) }));
  });

  // ---------- Management's ticks for the storekeeper (W-14) and the Operations cover (W-15) ----------
  const ticksAnswer = () => {
    const db = store.db;
    const on = new Set(roles.warehouseTicks(db.rolePerms));
    const staff = (db.staff || []).filter((u) => u.active !== false);
    return {
      ticks: roles.WH_TICKS.map((t) => ({ id: t.id, name: t.name, start: t.start, on: on.has(t.id), ...(t.flag ? { flag: true } : {}) })),
      saved: Boolean(db.rolePerms && Array.isArray(db.rolePerms.warehouse)),
      storekeepers: staff.filter((u) => roles.rolesOf(u).includes('warehouse')).map((u) => ({ id: u.id, name: u.name || u.username, places: Array.isArray(u.whPlaces) ? u.whPlaces : [] })),
      // (The Operations people Management may tick to issue when the storekeeper is away.)
      cover: staff.filter((u) => roles.rolesOf(u).includes('operations') && !roles.rolesOf(u).includes('owner')).map((u) => ({ id: u.id, name: u.name || u.username, issue: (u.extraPerms || []).includes('wh.issue'), places: Array.isArray(u.whPlaces) ? u.whPlaces : [] })),
      // (Phase 2: our places, for the «الأماكن» ticks of each person.)
      places: places.list(store.db), production: places.production(store.db),
    };
  };
  app.get('/api/admin/warehouse/ticks', guard, (req, res) => res.json(ticksAnswer()));
  app.put('/api/admin/warehouse/ticks', guard, express.json({ limit: '2kb' }), (req, res) => {
    const on = (req.body || {}).on;
    const ids = roles.WH_TICKS.map((t) => t.id);
    if (!Array.isArray(on) || on.length > ids.length || !on.every((x) => ids.includes(x)) || new Set(on).size !== on.length) throw new HttpError(400, 'whTicks');
    const before = new Set(roles.warehouseTicks(store.db.rolePerms));
    store.mutate((db) => { db.rolePerms = { ...(db.rolePerms || {}), warehouse: ids.filter((x) => on.includes(x)) }; });
    const name = (id, l) => roles.WH_TICKS.find((t) => t.id === id).name[l];
    const added = ids.filter((x) => on.includes(x) && !before.has(x));
    const removed = ids.filter((x) => !on.includes(x) && before.has(x));
    const said = (l) => [added.length ? `${l === 'ar' ? 'علّم على' : 'ticked'} ${added.map((x) => name(x, l)).join(l === 'ar' ? '، ' : ', ')}` : '', removed.length ? `${l === 'ar' ? 'شال' : 'unticked'} ${removed.map((x) => name(x, l)).join(l === 'ar' ? '، ' : ', ')}` : ''].filter(Boolean).join(l === 'ar' ? '؛ ' : '; ') || (l === 'ar' ? 'من غير تغيير' : 'no change');
    res.locals.summary = L(`The storekeeper's permissions: ${said('en')}`, `صلاحيات أمين المخزن: ${said('ar')}`);
    res.json(ticksAnswer());
  });
  app.put('/api/admin/warehouse/cover/:staffId', guard, express.json({ limit: '1kb' }), (req, res) => {
    const b = req.body || {};
    if (typeof b.issue !== 'boolean') throw new HttpError(400, 'badRequest');
    const u = store.mutate((db) => {
      const x = (db.staff || []).find((y) => y.id === req.params.staffId);
      if (!x) throw new HttpError(404, 'notFound');
      // (A protected Management account is never changed from the dashboard: Management's rule, 30 Nov 2026.)
      if (isLocked(x)) throw new HttpError(403, 'staffProtected');
      if (!roles.rolesOf(x).includes('operations') || roles.rolesOf(x).includes('owner')) throw new HttpError(400, 'whCoverRole');
      const rest = (x.extraPerms || []).filter((p) => p !== 'wh.issue');
      if (b.issue) x.extraPerms = [...rest, 'wh.issue'];
      else if (rest.length) x.extraPerms = rest;
      else delete x.extraPerms;
      return x;
    });
    const who = u.name || u.username;
    res.locals.summary = b.issue ? L(`${who} may issue when the storekeeper is away`, `${who} يقدر يصرف في غياب أمين المخزن`) : L(`${who} no longer issues for the storekeeper`, `${who} مبقاش يصرف بدل أمين المخزن`);
    res.json(ticksAnswer());
  });

  // ---------- The first count (W-17) ----------
  /** #216: the first count too: an item counted in pieces takes whole numbers (wh-house qtyFor's rule). */
  const wholeOpening = (lines) => {
    for (const l of lines) {
      const m = stock.materialOf(store.db, l.materialId);
      if (whHouse.wholeOnly(m) && !Number.isInteger(l.counted)) return { error: 'whWhole', params: { name: m ? m.name : '' } };
    }
    return null;
  };
  const openingPlan = (req) => {
    const r = wh.cleanOpening(store.db, req.body, { productOf });
    if (r.error) throw new HttpError(r.error === 'materialGone' ? 404 : 400, r.error, r.params || {});
    const w = wholeOpening(r.lines);
    if (w) throw new HttpError(400, w.error, w.params);
    return r;
  };
  const openingSaid = (n) => {
    const items = new Set(n.lines.map((l) => l.materialId)).size;
    return L(`The first count ${n.no}: ${items} stock item${items === 1 ? '' : 's'}, ${n.lines.length} line${n.lines.length === 1 ? '' : 's'}`, `الجرد الأول ${n.no}: ${arNum(items)} صنف، ${arNum(n.lines.length)} سطر`);
  };
  const doOpening = (req) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const r = wh.cleanOpening(db, req.body, { productOf });
      if (r.error) throw fail(req, r.error === 'materialGone' ? 404 : 400, r);
      const whole = wholeOpening(r.lines);
      if (whole) throw new HttpError(400, whole.error, whole.params);
      const w = req.adminWho || {};
      // (Approved by Management: who approved it, kept on the note; signed in with the shared password, 'owner'.)
      return wh.applyOpening(db, r.lines, { date, at, by: whoName(req), newId: () => crypto.randomUUID(), productOf, approvedBy: w.approvalId ? String(w.approvedBy || 'owner') : null });
    });
    req.res.locals.summary = openingSaid(n);
    return { note: noteRow(n) };
  };
  app.post('/api/admin/warehouse/opening', guard, express.json({ limit: '64kb' }), (req, res) => res.json(view(req, doOpening(req))));


  // ---------- Stage 2: receiving (src/wh-receive.js) ----------
  const partyName = (id) => { const p = parties().find((x) => x.id === id); return p ? (typeof p.name === 'object' ? p.name : { en: p.name, ar: p.name }) : { en: id || '', ar: id || '' }; };
  const linesSaid = (lines, l) => {
    const head = lines.slice(0, 3).map((x) => { const m = stock.materialOf(store.db, x.materialId); return `${m ? lineName(m, x.variantId, l) : x.materialId}: ${l === 'ar' ? arNum(x.qty) : x.qty}`; }).join(l === 'ar' ? '، ' : ', ');
    return `${head}${lines.length > 3 ? '…' : ''}`;
  };
  const billRow = (b) => ({ ...b, partyName: partyName(b.partyId) });
  /** Phase 2: « at Nasr City store» / « في مخزن مدينة نصر» for the log, when there are several places (else nothing). */
  const atSaid = (n, l) => (places.several(store.db) ? (l === 'ar' ? ` في ${places.nameOf(store.db, notePlace(n), 'ar')}` : ` at ${places.nameOf(store.db, notePlace(n), 'en')}`) : '');
  app.get('/api/admin/warehouse/receipts', guard, (req, res) => {
    const db = store.db;
    // (Phase 2: the notes of the places shown; a bill's goods may be counted in at any of the person's places, W-87.)
    const scope = scopeFor(req);
    const notes = (db.stockNotes || []).filter((n) => n.type === 'receipt').filter(inScope(scope.at));
    res.json(view(req, {
      me: mine(req),
      where: whereFor(req, scope),
      // (#294, card 22: what the row may offer this person: their own note, today's, matched, used, a correction open.)
      notes: (() => {
        const ix = whIn.noteIndex(db);
        const fixes = openFixes(db);
        const today = day(new Date().toISOString());
        return notes.slice(-200).reverse().map((n) => {
          const f = whIn.noteFacts(db, n, ix);
          const own = ownNote(req, n);
          const fx = own ? fixes.get(n.id) : null;
          return { ...whIn.receiptView(db, n), partyName: partyName(n.partyId), own, sameDay: n.date === today, billMatched: f.billMatched, used: f.used,
            ...(fx ? { fix: { id: fx.id, at: fx.at, summary: fx.summary } } : {}) };
        });
      })(),
      toReceive: whIn.toReceive(db).map(billRow),
      waitingBill: whIn.waitingNotes(db).filter(inScope(scope.at)).map((n) => ({ ...n, partyName: partyName(n.partyId) })),
      // (The bills a note may be counted against: this supplier's with pieces still on the way.)
      parties: parties().filter((p) => !p.archived && !p.gone).map((p) => ({ id: p.id, name: p.name, kind: p.kind, ...(p.whatsapp || p.phone ? { phone: p.whatsapp || p.phone } : {}) })),
    }));
  });
  app.post('/api/admin/warehouse/receipts', guard, express.json({ limit: '64kb' }), (req, res) => {
    const b = req.body || {};
    // (Goods before their bill: only with Management's tick «يستلم قبل ما الفاتورة تتسجل», W-14.)
    if (!b.billId && !perms(req).has('wh.receiveEarly')) throw new HttpError(403, 'whNoEarly');
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      // (Phase 2, W-87: into the place that counts it in, `place`; by default the person's own.)
      const placeId = actAt(req, db, b.place);
      const r = whIn.cleanReceipt(db, b, { parties: parties(), productOf });
      if (r.error) throw fail(req, r.error === 'materialGone' ? 404 : 400, r);
      return whIn.applyReceipt(db, { ...r, date, at, by: whoName(req), byId: (req.adminWho && req.adminWho.id) || null, newId: () => crypto.randomUUID(), placeId });
    });
    const early = n.lines.reduce((x, l) => x + l.early, 0);
    const who = partyName(n.partyId);
    res.locals.summary = L(`Goods received ${n.no} from ${who.en}${atSaid(n, 'en')}${early > 0 ? ` (${early} with no bill yet)` : ''}: ${linesSaid(n.lines, 'en')}`, `استلام بضاعة ${n.no} من ${who.ar}${atSaid(n, 'ar')}${early > 0 ? ` (${arNum(early)} من غير فاتورة لسه)` : ''}: ${linesSaid(n.lines, 'ar')}`);
    res.status(201).json(view(req, { note: { ...whIn.receiptView(store.db, n), partyName: who } }));
  });
  // A receipt note's pieces with no bill matched to Finance's bill (the same supplier's): { billId }.
  app.post('/api/admin/warehouse/receipts/:id/match', guard, express.json({ limit: '1kb' }), (req, res) => {
    const at = new Date().toISOString();
    const out = store.mutate((db) => {
      const note = whIn.noteOf(db, req.params.id);
      if (!note) throw new HttpError(404, 'whReceiptGone');
      const bill = (db.bills || []).find((x) => x.id === (req.body || {}).billId && !x.void);
      if (!bill || bill.partyId !== note.partyId) throw new HttpError(400, 'whReceiptBill');
      // (2120 is cleared on the later of the bill's day and the note's, or today when that month is locked.)
      let date = bill.date > note.date ? bill.date : note.date;
      try { lockCheck(date); } catch { date = day(at); }
      const matched = whIn.matchNote(db, note, bill, { date, at, newId: () => crypto.randomUUID() });
      if (!matched.length) throw new HttpError(409, 'whNothingToMatch');
      return { note, bill, matched };
    });
    const who = partyName(out.note.partyId);
    const q = out.matched.reduce((x, l) => x + l.qty, 0);
    res.locals.summary = L(`Bill ${out.bill.no || ''} from ${who.en} matched to ${out.note.no}: ${q} piece${q === 1 ? '' : 's'}`, `فاتورة ${out.bill.no || ''} من ${who.ar} اتطابقت مع ${out.note.no}: ${arNum(q)} قطعة`);
    res.json(view(req, { note: { ...whIn.receiptView(store.db, out.note), partyName: who }, matched: out.matched }));
  });

  // ---------- #294 and card 22 (Management, 4 Dec 2026): a receipt note cancelled the same day, or corrected after ----------
  // «الغي الإذن»: the person who recorded a receipt note cancels it the same day (Cairo's), while Finance hasn't matched
  // a bill to it and none of its pieces was used: the quantities go back to what they were. «اطلب تصحيح»: on their own
  // note from another day (not matched, nothing used), the right numbers and what went wrong go to Management as a
  // team request («الموافقات», src/roles.js `approve: true`); his yes cancels the note and records a new one with the
  // right numbers in their name (same supplier, same bill). The refusals' own words wait for their picture (card 22):
  // until then today's generic line (`badRequest`), with the reason in `refused` for the tests.
  const FIX_ACTION = 'POST /api/admin/warehouse/receipts/:id/fix';
  const FIX_PATH = /^\/api\/admin\/warehouse\/receipts\/([^/?#]+)\/fix(?:[/?#]|$)/;
  /** Each receipt note's correction still open in «الموافقات» (waiting, being applied, or approved and failed). */
  const openFixes = (db = store.db) => {
    const out = new Map();
    for (const a of db.approvals || []) {
      if (a.action !== FIX_ACTION || !['pending', 'applying', 'failed'].includes(a.status)) continue;
      const m = FIX_PATH.exec(String(a.path || ''));
      if (m) out.set(m[1], a);
    }
    return out;
  };
  /** The person's own note: recorded by them (their id; a note from before the id was kept: their name). */
  const ownNote = (req, n) => {
    const w = req.adminWho || {};
    if (n.byId) return n.byId === w.id;
    return Boolean(n.by) && n.by === whoName(req);
  };
  const refused = (reason) => Object.assign(new HttpError(409, 'badRequest'), { extra: { refused: reason } });
  /** The receipt note asked about, when it is this person's own: 404, or 403 (another place, someone else's). */
  const ownReceipt = (req, db) => {
    const n = whIn.noteOf(db, String(req.params.id || ''));
    if (!n) throw new HttpError(404, 'whReceiptGone');
    seesPlace(req, notePlace(n));
    if (!ownNote(req, n)) throw new HttpError(403, 'noPermission');
    return n;
  };
  const MONTHS = {
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  };
  /** A day as people read it: "27 November" / «٢٧ نوفمبر» (the year only when it isn't this one). */
  const dayWords = (d, l) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || ''));
    if (!m) return String(d || '');
    const s = `${Number(m[3])} ${MONTHS[l][Number(m[2]) - 1]}${m[1] === day(new Date().toISOString()).slice(0, 4) ? '' : ` ${m[1]}`}`;
    return l === 'ar' ? arNum(s) : s;
  };
  // (Data inside a line of the other language keeps its own order: the code left to right, a name in its own direction.)
  const isoL = (s) => `⁦${s}⁩`;
  const isoF = (s) => `⁨${s}⁩`;
  /** «IN-0004، مورد المجات والزجاج، ٢٧ نوفمبر»: what a correction is about (the card's title after the label). */
  const fixAbout = (n) => {
    const who = partyName(n.partyId);
    return L(`${isoL(n.no)}, ${isoF(who.en)}, ${dayWords(n.date, 'en')}`, `${isoL(n.no)}، ${isoF(who.ar)}، ${dayWords(n.date, 'ar')}`);
  };
  /** A line of a note for Management's card: «زمزمية مياه سادة · أبيض 750 مل» (as the warehouse's pages name it). */
  const fixLineName = (x, l) => {
    const m = stock.materialOf(store.db, x.materialId);
    if (!m) return x.materialId;
    const full = lineName(m, x.variantId, l);
    if (full === m.name) return m.name;
    const part = full.slice(m.name.length + 1);
    return `${m.name}${l === 'ar' && (/[٠-٩]$/.test(m.name) || /^[٠-٩]/.test(part)) ? '، ' : ' · '}${part}`;
  };
  /**
   * A correction checked (card 22): this person's own note, from another day, not cancelled, not matched, nothing of it
   * used, no other correction of it open, and the numbers as cleanFix takes them. `already`: the same request sent
   * again while it waits passes (the approvals queue answers it «مستني الإدارة بالفعل»).
   */
  const fixPlan = (req, db, { already = false } = {}) => {
    // (Blind receiving can't be shown what was recorded: no correction until its own label is shown to the owner.)
    if (!perms(req).has('wh.qty')) throw new HttpError(403, 'noPermission');
    const n = ownReceipt(req, db);
    const block = whIn.fixBlock(db, n, { today: day(new Date().toISOString()) });
    if (block) throw refused(block);
    const open = openFixes(db).get(n.id);
    const w = req.adminWho || {};
    if (open && open.id !== w.approvalId) {
      const same = already && open.status === 'pending' && open.by && open.by.id === w.id && open.path === req.originalUrl.slice(0, 500)
        && open.sameHash === crypto.createHash('sha256').update(JSON.stringify(req.body === undefined ? null : req.body)).digest('hex');
      if (!same) throw refused('fixWaiting');
    }
    const r = whIn.cleanFix(db, n, req.body);
    if (r.error) throw refused(r.reason);
    return { n, lines: r.lines, why: r.why };
  };
  app.post('/api/admin/warehouse/receipts/:id/cancel', guard, express.json({ limit: '1kb' }), (req, res) => {
    const at = new Date().toISOString();
    const today = day(at);
    lockCheck(today);
    const n = store.mutate((db) => {
      const note = ownReceipt(req, db);
      const block = whIn.cancelBlock(db, note, { today });
      if (block) throw refused(block);
      return whIn.cancelReceipt(db, note, { at, date: today, by: whoName(req) });
    });
    const who = partyName(n.partyId);
    res.locals.summary = L(`Cancelled receipt note ${n.no} from ${who.en}${atSaid(n, 'en')}, the quantities went back: ${linesSaid(n.lines, 'en')}`, `لغى إذن الاستلام ${n.no} من ${who.ar}${atSaid(n, 'ar')}، والكميات رجعت زي ما كانت: ${linesSaid(n.lines, 'ar')}`);
    res.json(view(req, { note: { ...whIn.receiptView(store.db, n), partyName: who } }));
  });
  // A correction ({ no, lines: [{ materialId, variantId, qty }] (every line of the note), why }): it waits for Management
  // (APPROVAL_CHECKS below); his yes runs it here. Management's own: at once.
  app.post('/api/admin/warehouse/receipts/:id/fix', guard, express.json({ limit: '64kb' }), (req, res) => {
    const at = new Date().toISOString();
    const today = day(at);
    lockCheck(today);
    const w = req.adminWho || {};
    const out = store.mutate((db) => {
      const p = fixPlan(req, db);
      // (Its pieces with no bill leave the books from the note's day: never in a closed month. The new note keeps the
      // old one's day, unless that month is closed: then today.)
      if (whIn.noteFacts(db, p.n).books) lockCheck(p.n.date);
      let newDate = p.n.date;
      try { lockCheck(newDate); } catch (e) { newDate = today; }
      const about = fixAbout(p.n);
      const r = whIn.applyFix(db, p.n, { lines: p.lines, why: p.why, at, date: today, newDate, by: whoName(req), byId: w.id || null,
        approvedBy: w.approvalId ? String(w.approvedBy || 'owner') : null, approvalId: w.approvalId || null, newId: () => crypto.randomUUID() });
      return { ...r, about };
    });
    const label = (roles.routeOf('POST', '/api/admin/warehouse/receipts/:id/fix') || {}).label || L('Correction of a receipt note', 'تصحيح إذن استلام');
    res.locals.summary = L(`${label.en}: ${out.about.en}${out.made ? `; ${out.made.no} recorded in its place` : '; no new note'}`, `${label.ar}: ${out.about.ar}${out.made ? `؛ واتسجل مكانه ${out.made.no}` : '؛ ومفيش إذن جديد'}`);
    const who = partyName(out.old.partyId);
    res.json(view(req, { note: { ...whIn.receiptView(store.db, out.old), partyName: who }, made: out.made ? { ...whIn.receiptView(store.db, out.made), partyName: who } : null }));
  });

  // W-76: «المورد هيبعت الباقي» on a bill's shortage ({ materialId }): it leaves the books' «مستني منك»; the bill stays
  // on «فواتير بضاعتها لسه ماوصلتش كلها» until the rest is counted. (For whoever keeps the bills: the route's tick.)
  app.post('/api/admin/warehouse/bills/:id/wait', guard, express.json({ limit: '1kb' }), (req, res) => {
    const at = new Date().toISOString();
    const out = store.mutate((db) => {
      const r = whIn.cleanWait(db, req.params.id, req.body);
      if (r.error) throw new HttpError(r.error === 'whBillGone' ? 404 : 409, r.error);
      whIn.applyWait(db, { ...r, at, by: whoName(req), newId: () => crypto.randomUUID() });
      return r;
    });
    const who = partyName(out.bill.partyId);
    const m = stock.materialOf(store.db, out.materialId);
    const name = m ? (typeof m.name === 'object' ? m.name : { en: m.name, ar: m.name }) : { en: '', ar: '' };
    res.locals.summary = L(`Bill ${out.bill.no || ''} from ${who.en}: ${name.en} short by ${out.onTheWay}, the supplier sends the rest`, `فاتورة ${out.bill.no || ''} من ${who.ar}: ${name.ar} ناقص ${arNum(out.onTheWay)}، المورد هيبعت الباقي`);
    res.json({ ok: true, billId: out.bill.id, materialId: out.materialId });
  });

  // ---------- Stage 2: stock out (src/wh-issue.js) ----------
  const itemName = (o, it) => (it.productName && typeof it.productName === 'object' ? it.productName : { en: String(it.productName || it.productId || ''), ar: String(it.productName || it.productId || '') });
  app.get('/api/admin/warehouse/out', guard, (req, res) => {
    const db = store.db;
    const held = reservedNow();
    const waiting = whOut.waitingItems(db, held);
    // (Phase 2, W-84: the orders reserved at the places shown; each says its place when there are several.)
    const scope = scopeFor(req);
    const several = places.several(db);
    const row = (x) => ({ itemId: x.item.id, orderNo: x.order.number, orderedAt: x.order.createdAt, status: x.item.status, productName: itemName(x.order, x.item), lines: x.lines.map((l) => ({ materialId: l.materialId, variantId: typeof l.variantId === 'string' ? l.variantId : '', qty: l.qty })), ...(several ? { placeId: x.place } : {}), ...(waiting.has(x.item.id) ? { waiting: waiting.get(x.item.id) } : {}) });
    const here = held.items.filter((x) => scope.at.includes(x.place) && !whHouse.pendingFor(db, x.item.id).length);
    res.json(view(req, {
      me: mine(req),
      where: whereFor(req, scope),
      // (Paid plain items not issued yet, oldest order first (#300: «صرف» is for packing only); «مستني الخامة» when
      // their share isn't on the shelf, with `elsewhere` when another of our places has it.)
      toIssue: here.filter((x) => !whOut.madeJob(db, x.item)).map(row),
      // (#300: the made jobs holding blanks for their hand-over slip, never issued here: the production card says
      // «مستني الخامة السادة» when their share isn't on the shelf, with no button.)
      toSend: here.filter((x) => whOut.madeJob(db, x.item)).map(row),
      usedWithoutNote: whOut.usedWithoutNote(db).filter(inScope(scope.at)),
      noSlip: noSlipRows(db, scope.at), // (picture ni-w2: done with no slip, its own flag)
      // (The workshop brings their blank: nothing to issue for those lines, said on the card; W-67.)
      // (#300: `made`, a made job's: said on its production card, not on «صرف».)
      house: whOut.houseBrings(db, openItems()).map((x) => { const f = store.findItem(x.itemId); return { ...x, productName: f ? itemName(f.order, f.item) : { en: '', ar: '' }, ...(f && whOut.madeJob(db, f.item) ? { made: true } : {}) }; }),
      notes: (db.stockNotes || []).filter((n) => n.type === 'issue' || n.type === 'bulk').filter(inScope(scope.at)).slice(-200).reverse().map(noteRow),
      bulkTo: whOut.BULK_TO,
      // (W-95: the printers and workshops production supplies go to, and what each holds from us now, to give back.)
      houses: parties().filter((p) => p.kind === 'house' && !p.gone && !p.archived).map((p) => ({ id: p.id, name: p.name })),
      suppliesOut: whOut.suppliesOut(db),
    }));
  });
  const openItemFor = (itemId) => {
    const f = store.findItem(String(itemId || ''));
    if (!f) throw new HttpError(404, 'whItemGone');
    if (f.order.cancelled) throw new HttpError(409, 'whOrderCancelled');
    if (waitsForPayment(f.order)) throw new HttpError(409, 'whNotPaid');
    return f;
  };
  // Issue to packing «إذن صرف» (#300): { itemId } or { itemIds: [..] } (several orders on one note, the warehouse's
  // list; W-67): plain items only, to our packing table. A made job is refused ('whIssueMade'): its blanks leave on the
  // hand-over slip with the send. No «استلم» from production people any more (`takenBy` is not read).
  app.post('/api/admin/warehouse/issue', guard, express.json({ limit: '4kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const b = req.body || {};
    const ids = Array.isArray(b.itemIds) ? [...new Set(b.itemIds.map((x) => String(x || '')))].filter(Boolean) : [String(b.itemId || '')];
    if (!ids.length || ids.length > 50) throw new HttpError(400, 'whIssueMany');
    const many = ids.length > 1;
    // (Each item checked first; with several, the error names the order.)
    const found = ids.map((id) => {
      try { return openItemFor(id); } catch (e) {
        if (!many || !(e instanceof HttpError)) throw e;
        const f = store.findItem(id);
        throw new HttpError(e.status, `${e.key}Order`, { no: f ? f.order.number : id });
      }
    });
    // (#300, F4: a made job's blank is never issued here, whatever was sent.)
    const made = found.find((f) => whOut.madeJob(store.db, f.item));
    if (made) throw many ? new HttpError(409, 'whIssueMadeOrder', { no: made.order.number }) : new HttpError(409, 'whIssueMade');
    const to = 'packing';
    // (Phase 2, W-84: issued from the place the orders are reserved at, by someone who works there; one note, one place.)
    const from = new Set(found.map((f) => places.orderPlace(store.db, f.order)));
    if (from.size > 1) throw new HttpError(409, 'whIssueTwoPlaces');
    const r = store.mutate((db) => {
      worksHere(req, db, places.orderPlace(db, found[0].order));
      const x = whOut.issueItems(db, { entries: found.map((f) => ({ order: f.order, item: f.item, args: useArgsOf(f.order, f.item) })), date, at, by: whoName(req), newId: () => crypto.randomUUID(), to, productOf });
      // (#222: pieces held by waste waiting for Management: the message names the line and the notes.)
      if (x.error === 'whWasteHeld') throw fail(req, 409, x);
      if (x.error) throw many ? new HttpError(409, `${x.error}Order`, { no: x.orderNo }) : new HttpError(409, x.error);
      return x;
    });
    const orders = [...new Set(found.map((f) => f.order.number))].join(', ');
    res.locals.summary = L(`Issued ${r.note.no}${atSaid(r.note, 'en')} for order${found.length > 1 ? 's' : ''} ${orders}: ${linesSaid(r.note.lines, 'en')}`, `إذن صرف ${r.note.no}${atSaid(r.note, 'ar')} ${found.length > 1 ? 'لطلبات' : 'لطلب'} ${orders.replace(/, /g, '، ')}: ${linesSaid(r.note.lines, 'ar')}`);
    res.status(201).json(view(req, { note: noteRow(r.note) }));
  });
  // «اتصرف بدون إذن» confirmed by the storekeeper: { itemId }.
  app.post('/api/admin/warehouse/issue/confirm', guard, express.json({ limit: '1kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      // (Phase 2: by someone who works where it was taken.)
      const row = whOut.usedWithoutNote(db).find((x) => x.itemId === String((req.body || {}).itemId || ''));
      if (row) worksHere(req, db, notePlace(row));
      return whOut.confirmUsed(db, String((req.body || {}).itemId || ''), { date, at, by: whoName(req), newId: () => crypto.randomUUID() });
    });
    if (!n) throw new HttpError(404, 'whNotUsed');
    res.locals.summary = L(`Confirmed ${n.no}: order ${n.orderNo} took its blanks without a note`, `أكّد ${n.no}: طلب ${n.orderNo} اتصرفت خاماته السادة من غير إذن`);
    res.json(view(req, { note: noteRow(n) }));
  });
  // ---------- No printing in house, picture ni-w2 (proposal 7, W-96): a job done with no slip (src/wh-noslip.js) ----------
  // (The home and «صرف» send `noSlip` beside «اتصرف بدون إذن»; a stock item's page sends its moves with the flag; the
  // order screen asks `noSlipOf` (mount's answer). Who: «يسلّم للمطابع والورش ويستلم منها» (wh.workshop, src/roles.js) and
  // works in the place the blanks were taken from; Management always.)
  const whNoSlip = require('./wh-noslip');
  Object.assign(i18n.MESSAGES, whNoSlip.WORDS);
  /** The printer's or workshop's name now ({ en, ar }), else the name the trip kept (a printer or workshop removed since). */
  function houseNameOf(house) {
    const n = partyName(house.partyId);
    return n.en === house.partyId && house.houseName ? L(house.houseName, house.houseName) : n;
  }
  /**
   * The flags at some of our places, as the screens show them: each with its printer's or workshop's name, and each
   * line's `shelf` right after it was taken (src/wh-noslip.js shelfAfter; a number: left out without wh.qty).
   */
  function noSlipRows(db, at) {
    return whNoSlip.list(db).filter((r) => whNoSlip.placesOf(r).some((p) => at.includes(p))).map((r) => ({
      ...r, ...(r.house ? { house: { ...r.house, partyName: houseNameOf(r.house) } } : {}),
      lines: r.lines.map((l) => ({ ...l, shelf: whNoSlip.shelfAfter(db, l.moveId) })),
    }));
  }
  /** The home's to-dos: how many jobs are flagged at the places shown, and their pieces (the orders' own count). */
  function noSlipTodo(db, at) {
    const rows = whNoSlip.list(db).filter((r) => whNoSlip.placesOf(r).some((p) => at.includes(p)));
    return { noSlip: rows.length, noSlipPieces: whNoSlip.piecesOf(rows) };
  }
  /** A stock item's moves with the flag (no note yet): one row per job, the item's own lines (its page's moves table). */
  function noSlipMoves(db, materialId) {
    return whNoSlip.list(db).filter((r) => r.lines.some((l) => l.materialId === materialId)).map((r) => ({
      noSlip: true, id: `ns-${r.itemId}`, no: '', type: 'noslip', at: r.at, date: day(r.at), by: r.by || null, status: 'done', itemId: r.itemId, orderNo: r.orderNo,
      ...(r.placeId ? { placeId: r.placeId } : {}), ...(r.house ? { partyId: r.house.partyId, houseName: houseNameOf(r.house) } : {}),
      lines: r.lines.filter((l) => l.materialId === materialId).map(({ moveId, ...l }) => l),
    }));
  }
  /** An item's flag (src/wh-noslip.js list), or a 404; the person works where its blanks were taken (Management: everywhere). */
  const noSlipFor = (req, db, itemId) => {
    const row = whNoSlip.rowOf(db, String(itemId || ''));
    if (!row) throw new HttpError(404, 'whNsGone');
    for (const p of whNoSlip.placesOf(row)) worksHere(req, db, p);
    return row;
  };
  const houseSaid = (row) => (row.house ? houseNameOf(row.house) : L('', ''));
  /**
   * For the order screen (the main chat's wiring): an item flagged «اتسلّم للمطبعة/الورشة من غير إيصال»: { houseId,
   * houseName ({ en, ar }: the printer's or workshop's name now), at (when it was marked done) }, or null.
   */
  const noSlipOf = (itemId) => {
    const f = whNoSlip.flagOf(store.db, String(itemId || ''));
    return f ? { ...f, ...(f.houseId ? { houseName: houseNameOf({ partyId: `h-${f.houseId}`, houseName: f.houseName }) } : {}) } : null;
  };
  /** The same for every flagged item at once (the orders list: one pass over the moves, not one per item): Map itemId → flag. */
  const noSlipAll = () => new Map(whNoSlip.list(store.db).map((r) => [r.itemId, { ...(r.house ? { houseId: r.house.houseId, houseName: houseNameOf(r.house) } : {}), at: r.at }]));
  // «أكّد: اعمل الإيصال بعد كده»: { itemId }. A hand-over slip after the fact (WS-…, `afterUse`); nothing moves again.
  app.post('/api/admin/warehouse/noslip/confirm', guard, express.json({ limit: '1kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const row = noSlipFor(req, db, (req.body || {}).itemId);
      return { row, note: whNoSlip.confirm(db, row.itemId, { date, at, by: whoName(req), newId: () => crypto.randomUUID() }) };
    });
    const who = houseSaid(n.row);
    res.locals.summary = L(`Slip after the fact ${n.note.no}${atSaid(n.note, 'en')} to ${who.en} for order ${n.note.orderNo} (done with no slip): ${linesSaid(n.note.lines, 'en')}`,
      `إيصال بعد التسليم ${n.note.no}${atSaid(n.note, 'ar')} لـ${who.ar} لطلب ${n.note.orderNo} (خلصت من غير إيصال): ${linesSaid(n.note.lines, 'ar')}`);
    res.json(view(req, { note: { ...noteRow(n.note), partyName: partyName(n.note.partyId) } }));
  });
  // «مش من رفنا»: { itemId, place? }. No place: the printer or workshop used its own blanks (the pieces back on the shelf).
  // A place (another of ours, with several): the pieces went from there (back here, taken there, its slip after the fact).
  app.post('/api/admin/warehouse/noslip/not-ours', guard, express.json({ limit: '1kb' }), (req, res) => {
    const b = req.body || {};
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const out = store.mutate((db) => {
      const row = noSlipFor(req, db, b.itemId);
      // (Undone, the pieces change the books of the month they were taken in: it must be open.)
      for (const d of whNoSlip.datesOf(db, row)) if (!monthOpen(d)) throw new HttpError(409, 'whNsClosed', { month: String(d).slice(0, 7) });
      let placeId = null;
      if (b.place != null && b.place !== '') {
        placeId = String(b.place);
        worksHere(req, db, placeId);
        if (whNoSlip.placesOf(row).includes(placeId)) throw new HttpError(400, 'whNsSamePlace');
      }
      return whNoSlip.notOurs(db, row.itemId, { placeId, date, at, by: whoName(req), newId: () => crypto.randomUUID() });
    });
    const { row, note } = out;
    const who = houseSaid(row);
    const back = row.lines.map((l) => ({ ...l, placeId: l.placeId || wh.MAIN }));
    const from = (l) => places.nameOf(store.db, row.placeId || wh.MAIN, l);
    res.locals.summary = note
      ? L(`Not from our shelf, order ${row.orderNo}: the pieces went from ${places.nameOf(store.db, note.placeId || wh.MAIN, 'en')}, back on ${from('en')}’s shelf; slip after the fact ${note.no} to ${who.en}: ${linesSaid(back, 'en')}`,
        `مش من رفنا، طلب ${row.orderNo}: القطع راحت من ${places.nameOf(store.db, note.placeId || wh.MAIN, 'ar')} ورجعت رف ${from('ar')}؛ إيصال بعد التسليم ${note.no} لـ${who.ar}: ${linesSaid(back, 'ar')}`)
      : L(`Not from our shelf, order ${row.orderNo}: ${who.en} used its own blanks; back on the shelf${atSaid(row, 'en')}: ${linesSaid(back, 'en')}`,
        `مش من رفنا، طلب ${row.orderNo}: ${who.ar} استعملت خامتها السادة، والقطع رجعت الرف${atSaid(row, 'ar')}: ${linesSaid(back, 'ar')}`);
    res.json(view(req, { itemId: row.itemId, orderNo: row.orderNo, back: back.map(({ moveId, ...l }) => l), ...(note ? { note: { ...noteRow(note), partyName: partyName(note.partyId) } } : {}) }));
  });
  // W-95: «صرف مستلزمات إنتاج» { to: 'house', houseId, lines: [{ materialId, variantId, qty }], note? } (to a printer or
  // workshop by name) and «صرف تغليف» { to: 'packing', lines, note? } (for our packing).
  const toWord = (n) => (n.to === 'house' ? partyName(n.partyId) : n.to === 'packing' ? L('our packing', 'التغليف عندنا') : L('printing', 'الطباعة'));
  app.post('/api/admin/warehouse/bulk', guard, express.json({ limit: '16kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      // (Phase 2, W-89: from the place where it is handed out, `place`.)
      const placeId = actAt(req, db, (req.body || {}).place);
      const r = whOut.cleanBulk(db, req.body, { productOf, placeId, parties: parties() });
      if (r.error) throw fail(req, r.error === 'materialGone' ? 404 : r.error === 'whWasteHeld' ? 409 : 400, r);
      return whOut.applyBulk(db, { ...r, date, at, by: whoName(req), newId: () => crypto.randomUUID(), placeId });
    });
    const to = toWord(n);
    res.locals.summary = n.to === 'house'
      ? L(`Production supplies out ${n.no}${atSaid(n, 'en')} to ${to.en}: ${linesSaid(n.lines, 'en')}`, `صرف مستلزمات إنتاج ${n.no}${atSaid(n, 'ar')} لـ${to.ar}: ${linesSaid(n.lines, 'ar')}`)
      : L(`Packaging out ${n.no}${atSaid(n, 'en')}: ${linesSaid(n.lines, 'en')}`, `صرف تغليف ${n.no}${atSaid(n, 'ar')}: ${linesSaid(n.lines, 'ar')}`);
    res.status(201).json(view(req, { note: noteRow(n) }));
  });
  // W-95: production supplies a printer or workshop gives back { houseId, lines, note? }: back into stock at their cost.
  app.post('/api/admin/warehouse/bulk/back', guard, express.json({ limit: '16kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const placeId = actAt(req, db, (req.body || {}).place);
      const r = whOut.cleanBulkBack(db, req.body, { productOf, parties: parties() });
      if (r.error) throw fail(req, r.error === 'materialGone' ? 404 : 400, r);
      return whOut.applyBulkBack(db, { ...r, date, at, by: whoName(req), newId: () => crypto.randomUUID(), placeId });
    });
    const who = partyName(n.partyId);
    res.locals.summary = L(`Production supplies back ${n.no}${atSaid(n, 'en')} from ${who.en}: ${linesSaid(n.lines, 'en')}`, `مستلزمات إنتاج رجعت ${n.no}${atSaid(n, 'ar')} من ${who.ar}: ${linesSaid(n.lines, 'ar')}`);
    res.status(201).json(view(req, { note: noteRow(n) }));
  });
  // «قائمة الشراء»: what to buy, grouped by the usual supplier.
  app.get('/api/admin/warehouse/tobuy', guard, (req, res) => {
    const db = store.db;
    const held = reservedNow();
    const { rows, lines, refill } = buyNow(db, held);
    const groups = new Map();
    for (const l of lines) {
      const k = l.partyId || '';
      // (The supplier's number: «ابعت القايمة واتساب», picture wh-7.)
      const sp = l.partyId ? parties().find((p) => p.id === l.partyId) : null;
      if (!groups.has(k)) groups.set(k, { partyId: l.partyId || null, partyName: l.partyId ? partyName(l.partyId) : null, ...(sp && (sp.whatsapp || sp.phone) ? { phone: sp.whatsapp || sp.phone } : {}), lines: [] });
      groups.get(k).lines.push(l);
    }
    // (Stage 4, picture pl-5b: «مش في القايمة: مكان تاني عنده زيادة»: lines under a place's minimum that a transfer covers.)
    const listed = new Set(lines.map((l) => `${l.materialId}|${l.variantId}`));
    const rowLine = (mid, vid) => { const r = rows.find((x) => x.id === mid); return r ? r.lines.find((x) => x.id === vid) : null; };
    const covered = refill ? refill.routes.flatMap((r) => r.lines.filter((l) => !listed.has(`${l.materialId}|${l.variantId}`)).map((l) => {
      const rl = rowLine(l.materialId, l.variantId) || {};
      return { materialId: l.materialId, variantId: l.variantId, from: r.from, to: r.to, qty: l.qty, toAvailable: l.toAvailable, toMin: l.toMin, spare: l.spare, available: rl.available, level: rl.lowAt == null ? null : rl.lowAt };
    })) : [];
    res.json(view(req, { me: mine(req), lines, bySupplier: [...groups.values()], covered, several: places.several(db),
      items: rows.map((r) => ({ id: r.id, name: r.name, unit: r.unit, productName: r.productName || null, lines: r.lines.map((x) => ({ id: x.id, code: x.code || '', color: x.color || null, size: x.size || null })) })) }));
  });

  // ---------- Phase 2, stage 4: refill suggestions (picture pl-5a; W-86, W-90 point 10) ----------
  /**
   * The refills of the places shown (sent from them or going to them): one transfer per route (from → to), each line with
   * both places' numbers; who sends it (the sending place's storekeepers) and whether this person may (works there and
   * may transfer; Management always). `short`: lines no place has spare for (to buy). With one place, or without «يشوف
   * الكميات» (it is all quantities): nothing.
   */
  app.get('/api/admin/warehouse/refills', guard, (req, res) => {
    const db = store.db;
    if (!perms(req).has('wh.qty') || !places.several(db)) return res.json({ me: mine(req), routes: [], short: [], items: [] });
    const scope = scopeFor(req);
    const { rows, refill } = buyNow(db, reservedNow());
    const at = (p) => scope.at.includes(p);
    const keepers = (db.staff || []).filter((u) => u.active !== false && roles.rolesOf(u).includes('warehouse'));
    const sendersOf = (p) => keepers.filter((u) => { const sc = places.scopeOf(db, { id: u.id, roles: roles.rolesOf(u) }); return !sc || sc.includes(p); }).map((u) => u.name || u.username);
    const may = perms(req).has('wh.issue');
    const routes = refill.routes.filter((r) => at(r.from) || at(r.to)).map((r) => ({ ...r, fromName: placeLabel(r.from), toName: placeLabel(r.to), senders: sendersOf(r.from), canSend: may && places.worksIn(db, req.adminWho, r.from) }));
    const short = refill.short.filter((x) => at(x.placeId)).map((x) => ({ ...x, placeName: placeLabel(x.placeId) }));
    const used = new Set([...routes.flatMap((r) => r.lines.map((l) => l.materialId)), ...short.map((x) => x.materialId)]);
    res.json(view(req, { me: mine(req), routes, short,
      items: rows.filter((r) => used.has(r.id)).map((r) => ({ id: r.id, name: r.name, unit: r.unit, kind: r.kind, productName: r.productName || null, ...(r.code ? { code: r.code } : {}), lines: r.lines.map((x) => ({ id: x.id, code: x.code || '', color: x.color || null, size: x.size || null, ...(x.hex ? { hex: x.hex } : {}) })) })) }));
  });
  /**
   * Picture pl-3b: an item's minimums per place and its company-wide level (W-86; W-90 points 6–7: Management, or
   * whoever may add and edit stock items). Body: { lines: [{ variantId, minAt: { [placeId]: n | '' }, level?: n | '' }] }
   * (src/wh-minimums.js cleanSheet).
   */
  app.put('/api/admin/warehouse/items/:id/minimums', guard, express.json({ limit: '32kb' }), (req, res) => {
    if (!perms(req).has('wh.qty')) throw new HttpError(403, 'whMinNoQty');
    const cur = itemFor(req.params.id);
    const product = cur.productId ? productOf(cur.productId) : null;
    const live = places.liveIds(store.db);
    const lineIds = wh.linesOf(store.db, cur, product).filter((l) => !l.gone && !l.unsplit).map((l) => l.id);
    const r = mins.cleanSheet(req.body, { lineIds, live });
    if (r.error) throw new HttpError(400, r.error);
    const m = store.mutate((db) => {
      const i = (db.materials || []).findIndex((x) => x.id === cur.id);
      if (i < 0) throw new HttpError(404, 'materialGone');
      let it = db.materials[i];
      // (Every size × colour of the product saved, so each can take its minimums; a size no longer on it kept.)
      if (it.productId && product) {
        const have = new Set((it.variants || []).map((v) => v.id));
        const add = wh.gridOf(db, product).filter((g) => !have.has(g.id)).map((g) => ({ id: g.id, colorId: g.colorId, sizeId: g.sizeId }));
        if (add.length) it = { ...it, variants: [...(it.variants || []), ...add] };
      }
      db.materials[i] = { ...mins.applySheet(it, r.lines, live), updatedAt: new Date().toISOString() };
      return db.materials[i];
    });
    res.locals.summary = L(`Place minimums: ${m.name}`, `الحد الأدنى لكل مكان: ${m.name}`);
    const all = places.liveIds(store.db);
    res.json(view(req, { item: rowOf(m, rowsAt(all), all) }));
  });
  /**
   * «مستني الخامة» for the production cards (src/app.js, wh: wiring): Map(itemId → [{ materialId, variantId, short,
   * elsewhere? }]).
   */
  const waitingMap = () => {
    const m = whOut.waitingItems(store.db, reservedNow());
    // (Phase 2: the production card says «فيه في <مكان تاني>»: each other place named.)
    for (const short of m.values()) for (const s of short) if (s.elsewhere) for (const e of s.elsewhere) e.name = L(places.nameOf(store.db, e.placeId, 'en'), places.nameOf(store.db, e.placeId, 'ar'));
    return m;
  };

  // ---------- Stage 3: our blanks at printers & workshops (src/wh-house.js) ----------
  const uuid = () => crypto.randomUUID();
  // (The job's product, for the slip: «الشغل: تيشيرت…», picture wh-5.)
  const productOfItem = (itemId) => { const f = itemId ? store.findItem(itemId) : null; return f ? itemName(f.order, f.item) : null; };
  // (A slip for several jobs, picture ni-w1a: each job with its product; its lines say whose each is.)
  const hoRow = (n) => ({ ...noteRow(n), lines: tagFree(n, whHouse.linesLeft(store.db, n)), backs: whHouse.backsOf(store.db, n.id).map((b) => ({ id: b.id, no: b.no, date: b.date, at: b.at, by: b.by || null, status: b.status })), partyName: partyName(n.partyId), ...(productOfItem(n.itemId) ? { productName: productOfItem(n.itemId) } : {}),
    ...(n.jobs ? { jobs: n.jobs.map((j) => ({ ...j, ...(productOfItem(j.itemId) ? { productName: productOfItem(j.itemId) } : {}) })) } : {}),
    // (Stage 2: a slip waiting for «سلّم»: who hands it over there, and whether one of its jobs was done or cancelled
    // meanwhile, so it can only be cancelled.)
    ...(n.status === 'pending' ? { keepers: keepersAt(store.db, whHouse.fromOf(n)), ...(whHouse.jobsOf(n).some((j) => !jobOpen(store.db, j.itemId)) ? { stale: true } : {}) } : {}) });
  /**
   * Who hands slips over at one of our places (stage 2, proposal 15): the storekeepers and the Operations cover with
   * «يسلّم للمطابع والورش ويستلم منها» who work there (not Management): their names.
   */
  const keepersAt = (db, placeId) => (db.staff || []).filter((u) => {
    if (u.active === false) return false;
    const rs = roles.rolesOf(u);
    if (rs.includes('owner') || !roles.permsOf(rs, roles.permCtx(db, u)).has('wh.workshop')) return false;
    const sc = places.scopeOf(db, { id: u.id, roles: rs });
    return !sc || sc.includes(placeId);
  }).map((u) => u.name || u.username);
  /**
   * Stage 3, proposal 13 (picture ni-w6b): pieces at a printer or workshop for a job that no longer needs them are free:
   * its order was cancelled. { cancelledAt } or null.
   */
  const freeWhy = (itemId) => {
    const f = itemId ? store.findItem(itemId) : null;
    return f && f.order.cancelled ? { cancelledAt: f.order.cancelled.at || null } : null;
  };
  /** A slip's rows with the free ones said (`free: { cancelledAt }`, while some are still there). */
  const tagFree = (ho, rows) => rows.map((l) => {
    const why = l.left > 1e-9 && liveFree(ho) ? freeWhy(whHouse.ownerOf(ho, l).itemId) : null;
    return why ? { ...l, free: why } : l;
  });
  const liveFree = (ho) => whHouse.liveSlip(ho);
  /**
   * An item's pieces of ours at printers & workshops, a row per slip and order (picture ni-w6b): those set aside for an
   * order say when (`asideAt`); a cancelled order's are free (`free`), with the printer's or workshop's number for «اطلب
   * رجوعهم».
   */
  const atHouseRows = (db, materialId) => {
    const out = [];
    for (const ho of db.stockNotes || []) {
      if (!whHouse.liveSlip(ho) || ho.status !== 'out' || !(ho.lines || []).some((l) => l.materialId === materialId)) continue;
      const p = parties().find((x) => x.id === ho.partyId);
      for (const l of tagFree(ho, whHouse.linesLeft(db, ho))) {
        if (l.materialId !== materialId || !(l.left > 1e-9)) continue;
        out.push({ partyId: ho.partyId, partyName: partyName(ho.partyId), hoId: ho.id, hoNo: ho.no, orderNo: whHouse.ownerOf(ho, l).orderNo || '', variantId: l.variantId || '', left: l.left,
          ...(l.asideAt ? { asideAt: l.asideAt } : {}), ...(l.free ? { free: l.free, ...(p && (p.whatsapp || p.phone) ? { phone: p.whatsapp || p.phone } : {}) } : {}) });
      }
    }
    return out;
  };
  /** Whether a slip's job is still open: its order paid and not cancelled, the item not issued, done or cancelled. */
  const jobOpen = (db, itemId) => {
    const f = store.findItem(itemId);
    return Boolean(f && !f.order.cancelled && slipOpen(db, f.item));
  };
  const backRow = (n) => ({ ...noteRow(n), partyName: partyName(n.partyId) });
  /** What each printer & workshop holds of ours now: [{ partyId, partyName, lines: [{ materialId, variantId, qty, value }], pieces, value }]. */
  const atHouses = (db) => {
    const by = new Map();
    const add = (pid, materialId, variantId, q, v) => {
      if (!by.has(pid)) by.set(pid, new Map());
      const k = whHouse.keyOf(materialId, variantId);
      const cur = by.get(pid).get(k) || { materialId, variantId, qty: 0, value: 0 };
      cur.qty = Math.round((cur.qty + q) * 1000) / 1000;
      cur.value = Math.round((cur.value + v) * 100) / 100;
      by.get(pid).set(k, cur);
    };
    for (const l of db.stockLots || []) if (!l.void && !l.voided && l.left > 1e-9 && stock.placeOf(l).startsWith('h-')) add(stock.placeOf(l), l.materialId, stock.variantOf(l), l.left, l.left * l.unitCost);
    for (const x of db.stockMoves || []) if (x.owed > 1e-9 && !x.undone && stock.placeOf(x).startsWith('h-')) add(stock.placeOf(x), x.materialId, stock.variantOf(x), -x.owed, -x.owed * (x.owedUnit || 0));
    return [...by.entries()].map(([pid, m]) => {
      const lines = [...m.values()].filter((x) => Math.abs(x.qty) > 1e-9);
      return { partyId: pid, partyName: partyName(pid), lines, pieces: Math.round(lines.reduce((n, x) => n + x.qty, 0) * 1000) / 1000, value: Math.round(lines.reduce((n, x) => n + x.value, 0) * 100) / 100 };
    }).filter((x) => x.lines.length);
  };
  app.get('/api/admin/warehouse/workshops', guard, (req, res) => {
    const db = store.db;
    const today = day(new Date().toISOString());
    // (Phase 2: the slips that went out from the places shown, and what came back to them.)
    const scope = scopeFor(req);
    const shown = inScope(scope.at);
    // (Card 25, c06b: the jobs a slip's count can send on to the check, for the form's two lines; never for a blind
    // count, which they would tell whether it is short.)
    const goes = (n) => {
      if (!perms(req).has('wh.qty')) return {};
      const g = goesOf(db, n);
      return g.length ? { goes: g } : {};
    };
    res.json(view(req, {
      me: mine(req),
      where: whereFor(req, scope),
      // (Out now, the one due first first; «متأخر» once its day has passed.)
      out: whHouse.openHandovers(db).filter(shown).map((n) => ({ ...hoRow(n), ...goes(n), ...(n.due && n.due < today ? { overdue: true } : {}), ...(n.due === today ? { dueToday: true } : {}) }))
        .sort((a, b) => String(a.due || '9999').localeCompare(String(b.due || '9999')) || String(a.at).localeCompare(String(b.at))),
      gaps: whHouse.waitingGaps(db).map(backRow),
      // (Stage 2, proposals 4 and 15: slips made with a send, waiting for «سلّم» at the places shown; `canHand` when this
      // person may hand them over.)
      pending: whHouse.pendingSlips(db).filter(shown).map((n) => ({ ...hoRow(n), ...(perms(req).has('wh.workshop') && places.worksIn(db, req.adminWho, whHouse.fromOf(n)) ? { canHand: true } : {}) })),
      notes: (db.stockNotes || []).filter((n) => n.type === 'handover' || n.type === 'back').filter(shown).slice(-200).reverse().map((n) => (n.type === 'handover' ? hoRow(n) : backRow(n))),
      places: atHouses(db),
    }));
  });
  /** What a hand-over for an item (or its work plan's job) would list: what it still takes from our shelf. */
  const itemAndArgs = (f, jobId) => {
    if (!jobId) return { job: null, item: f.item, args: useArgsOf(f.order, f.item) };
    const j = jobArgsOf(f.order, f.item, String(jobId));
    if (!j) throw new HttpError(400, 'whJob');
    return j;
  };
  /**
   * What a job still takes from our shelf, for its slip: [{ materialId, variantId, qty }]. A job's part: what its pieces
   * take, never more than the item still takes as a whole.
   */
  const slipNeed = (db, f, job, item, args) => {
    const left = new Map(whHouse.planLeft(db, f.item, useArgsOf(f.order, f.item)).map((l) => [whHouse.keyOf(l.materialId, l.variantId), l.qty]));
    const lines = [];
    for (const l of job ? stock.planForItem(db, item, args) : whHouse.planLeft(db, item, args)) {
      const k = whHouse.keyOf(l.materialId, l.variantId);
      const qty = Math.min(l.qty, left.get(k) || 0);
      if (!(qty > 1e-9)) continue;
      left.set(k, Math.round((left.get(k) - qty) * 1000) / 1000);
      lines.push({ materialId: l.materialId, variantId: typeof l.variantId === 'string' ? l.variantId : '', qty });
    }
    return lines;
  };
  app.get('/api/admin/warehouse/handover/plan', guard, (req, res) => {
    const f = openItemFor(req.query.itemId);
    const jobId = typeof req.query.jobId === 'string' && req.query.jobId ? req.query.jobId : null;
    const { job, item, args } = itemAndArgs(f, jobId);
    const db = store.db;
    // (Phase 2: the shelf of the place it goes out from: the one shown, else the place the order is reserved at.)
    const scope = scopeFor(req);
    const from = scope.at.length === 1 ? scope.at[0] : places.orderPlace(db, f.order);
    const lines = slipNeed(db, f, job, item, args).map((l) => {
      const m = stock.materialOf(db, l.materialId);
      return { ...l, ...lineInfo(l.materialId, l.variantId), shelf: stock.stockOf(db, m.id, { variantId: stock.byVariant(m) ? l.variantId : undefined, placeId: from }).qty };
    }).map(({ unit, ...l }) => l);
    const trip = job ? job.house : f.item.house;
    res.json(view(req, { itemId: f.item.id, orderNo: f.order.number, jobId: job ? job.id : null, productName: itemName(f.order, f.item), houseId: trip && trip.state === 'away' ? trip.houseId : null, due: trip && trip.due ? trip.due : null, lines, ...(places.several(db) ? { placeId: from } : {}) }));
  });
  // Hand-over to a workshop «تسليم لورشة»: { itemId, jobId?, houseId, due?, lines: [{ materialId, variantId, qty }], note?,
  // place? } (phase 2, W-89: `place`, the place it goes out from; by default the person's own).
  app.post('/api/admin/warehouse/handovers', guard, express.json({ limit: '16kb' }), (req, res) => {
    const b = req.body || {};
    if (Array.isArray(b.jobs)) return slipForJobs(req, res, b);
    const f = openItemFor(b.itemId);
    const { job } = itemAndArgs(f, b.jobId || null);
    const trip = job ? job.house : f.item.house;
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      // (Issued already, or done: its pieces are with production, never handed over again from our shelf. Review, 2 Dec.)
      if (stock.tookFor(db, f.item.id) || f.item.status === 'printed' || f.item.status === 'shipped') throw new HttpError(409, 'whIssued');
      const placeId = actAt(req, db, b.place);
      const r = whHouse.cleanHandover(db, b, { parties: parties(), productOf, placeId });
      if (r.error) throw fail(req, r.error === 'materialGone' ? 404 : r.error === 'whWasteHeld' ? 409 : 400, r);
      // (Due back: as sent, else the day agreed when the job was sent to that workshop.)
      const due = r.due || (trip && trip.houseId === r.party.houseId && trip.due ? trip.due : null);
      return whHouse.applyHandover(db, { ...r, due, order: f.order, item: f.item, jobId: job ? job.id : null, date, at, by: whoName(req), newId: uuid, placeId });
    });
    const who = partyName(n.partyId);
    res.locals.summary = L(`Handed over ${n.no}${atSaid(n, 'en')} to ${who.en} for order ${n.orderNo}: ${linesSaid(n.lines, 'en')}`, `تسليم للمطبعة/الورشة ${n.no}${atSaid(n, 'ar')} لـ${who.ar} لطلب ${n.orderNo}: ${linesSaid(n.lines, 'ar')}`);
    res.status(201).json(view(req, { note: hoRow(n) }));
  });
  // ---------- No printing in house (picture ni-w1a): the blanks going with the send, on one slip ----------
  /**
   * The jobs a send asks about: [{ itemId, jobId? }] (or "itemId" / "itemId~jobId" strings), 20 at most, each an open
   * item (paid, not cancelled) and its job of the work plan: [{ order, item, job, args, part }] (`part`: the job's
   * item and args, for what it takes).
   */
  const sendJobs = (list) => {
    const asked = (Array.isArray(list) ? list : []).map((x) => (typeof x === 'string' ? { itemId: x.split('~')[0], jobId: x.split('~')[1] || null } : x && typeof x === 'object' ? { itemId: String(x.itemId || ''), jobId: x.jobId ? String(x.jobId) : null } : null)).filter((x) => x && x.itemId);
    if (!asked.length || asked.length > 20) throw new HttpError(400, 'whSlipJob');
    const out = [];
    for (const a of asked) {
      if (out.some((x) => x.item.id === a.itemId)) throw new HttpError(400, 'whSlipJob');
      const f = openItemFor(a.itemId);
      const { job, item, args } = itemAndArgs(f, a.jobId);
      out.push({ order: f.order, item: f.item, job, part: { item, args } });
    }
    return out;
  };
  /** Whether an item's blanks can still go on a slip: not issued, not done (Review, 2 Dec). */
  const slipOpen = (db, item) => !stock.tookFor(db, item.id) && item.status !== 'printed' && item.status !== 'shipped';
  /**
   * The send panel's block «الخامة السادة اللي رايحة معاها» (picture ni-w1a): GET …/send-slip?jobs=itemId~jobId,…&place=
   * (the place the blanks leave from: by default the place the first order is reserved at when the person works there,
   * else their own). Answers whether this person hands over (`canHand`: «wh.workshop» and the place is theirs) and who
   * (`hander`), the places (several only), and each job's lines: what it still takes (`need`), what the place's shelf has
   * (`shelf`, as the item's line shows it) and what of it waste waiting for Management holds (`wasteHeld`, #222: never on
   * a slip; #282 point 6), what is reserved for it there (`reserved`), what goes on the slip by default
   * (`onSlip`: the shelf going to the jobs in the order sent), and when short (`short`), our other places that have it
   * free (`elsewhere`: a transfer or that place's own slip; proposal 4 is stage 2).
   * Stage 2 (proposals 4 and 15): whoever sends without the tick (or not working at that place) sees the block too: the
   * slip goes to that place's storekeeper (`keepers`), and each other place's storekeepers are named in `elsewhere`.
   */
  app.get('/api/admin/warehouse/send-slip', guard, (req, res) => {
    const db = store.db;
    const jobs = sendJobs(String(req.query.jobs || '').split(',').filter(Boolean));
    const live = places.liveIds(db);
    const own = places.orderPlace(db, jobs[0].order);
    const asked = typeof req.query.place === 'string' && req.query.place ? req.query.place : '';
    if (asked && !live.includes(asked)) throw new HttpError(404, 'whPlaceUnknown');
    const from = asked || (places.worksIn(db, req.adminWho, own) ? own : actAt(req, db, ''));
    const canHand = perms(req).has('wh.workshop') && places.worksIn(db, req.adminWho, from);
    // (Whoever doesn't see quantities, W-14: the slip starts at what the job needs, so it never tells the shelf.)
    const blind = !perms(req).has('wh.qty');
    const res0 = reservedNow();
    const reservedBy = new Map(res0.items.map((x) => [x.item.id, x]));
    const heldAt = new Map();
    // (#282 point 6: the place's shelf as «المخزن» and the job's row in «الإنتاج» show it (the item's line: waste waiting
    // included, #222); what waste waiting holds of it is said apart, and only the rest (`freeAt`) goes on a slip.)
    const shelfAt = (p, m, vid) => stock.stockOf(db, m.id, { variantId: stock.byVariant(m) ? vid : undefined, placeId: p }).qty;
    const heldOn = (p, m, vid) => {
      if (!heldAt.has(p)) heldAt.set(p, whHouse.wasteHeld(db, p));
      return (heldAt.get(p).get(whHouse.keyOf(m.id, vid)) || {}).qty || 0;
    };
    const freeAt = (p, m, vid) => Math.round((shelfAt(p, m, vid) - heldOn(p, m, vid)) * 1000) / 1000;
    const left = new Map();
    // (Stage 3, proposal 13, picture ni-w6b: the printer or workshop chosen (`house`) holds free pieces of ours: they are
    // counted first, set aside for the job with the send, and only the rest goes on the slip.)
    const houseId = typeof req.query.house === 'string' && req.query.house ? req.query.house : '';
    const free = houseId ? whHouse.freeAtHouse(db, `h-${houseId}`, freeWhy) : [];
    const freeOf = (k) => Math.round(free.filter((f) => whHouse.keyOf(f.materialId, f.variantId) === k).reduce((n, f) => n + f.left, 0) * 1000) / 1000;
    const freeShown = new Map();
    const out = jobs.map(({ order, item, job, part }) => {
      const open = slipOpen(db, item);
      const r = reservedBy.get(item.id);
      const lines = (open ? slipNeed(db, { order, item }, job, part.item, part.args) : []).map((l) => {
        const m = stock.materialOf(db, l.materialId);
        const k = whHouse.keyOf(l.materialId, l.variantId);
        if (!freeShown.has(k)) freeShown.set(k, freeOf(k));
        const takes = free.length ? whHouse.takeFree(free, [l]) : [];
        const fromHouse = Math.round(takes.reduce((n, x) => n + x.take, 0) * 1000) / 1000;
        const rest = Math.round((l.qty - fromHouse) * 1000) / 1000;
        if (!left.has(k)) left.set(k, Math.max(0, freeAt(from, m, l.variantId)));
        const onSlip = blind ? rest : Math.min(rest, left.get(k));
        left.set(k, Math.round((left.get(k) - Math.min(rest, left.get(k))) * 1000) / 1000);
        const rl = r ? r.lines.find((x) => (x.place || r.place) === from && x.materialId === l.materialId && (x.variantId || '') === l.variantId) : null;
        const short = blind ? 0 : Math.round((rest - onSlip) * 1000) / 1000;
        const elsewhere = short > 1e-9 ? live.filter((p) => p !== from).map((p) => {
          const theirs = reservedLines(p).get(k) || 0;
          return { placeId: p, name: placeLabel(p), free: Math.round((freeAt(p, m, l.variantId) - theirs) * 1000) / 1000, keepers: keepersAt(db, p) };
        }).filter((x) => x.free > 1e-9) : [];
        const held = heldOn(from, m, l.variantId);
        return { materialId: l.materialId, variantId: l.variantId, ...lineInfo(l.materialId, l.variantId), need: l.qty, shelf: shelfAt(from, m, l.variantId), ...(held > 1e-9 ? { wasteHeld: held } : {}), reserved: rl ? Math.min(rl.qty, l.qty) : 0, onSlip,
          ...(short > 1e-9 ? { short } : {}), ...(elsewhere.length ? { elsewhere } : {}),
          ...(fromHouse > 1e-9 ? { takesHouse: true } : {}),
          ...(freeShown.get(k) > 1e-9 ? { houseFree: freeShown.get(k), fromHouse, fromOrders: [...new Map(takes.map((x) => [x.orderNo, { orderNo: x.orderNo, hoNo: x.hoNo, cancelledAt: x.cancelledAt }])).values()] } : {}) };
      });
      return { itemId: item.id, jobId: job ? job.id : null, orderNo: order.number, productName: itemName(order, item), ...(open ? {} : { issued: true }), lines };
    });
    const houseFree = Math.round([...freeShown.values()].reduce((n, x) => n + x, 0) * 1000) / 1000;
    res.json(view(req, {
      canHand, hander: whoName(req), keepers: keepersAt(db, from), place: from, placeName: placeLabel(from),
      ...(houseFree > 1e-9 ? { house: { id: houseId, name: partyName(`h-${houseId}`), houseFree } } : {}),
      ...(places.several(db) ? { places: live.filter((p) => places.worksIn(db, req.adminWho, p)).map((p) => ({ id: p, name: placeLabel(p), ...(p === own ? { sending: true } : {}) })) } : {}),
      jobs: out,
    }));
  });
  /**
   * One slip for several jobs going to the same printer or workshop (picture ni-w1b, proposal 3), from «المخزن» too:
   * POST …/handovers { jobs: [{ itemId, jobId? }], houseId, due?, note?, place?, lines: [{ itemId, materialId, variantId,
   * qty }] }. Due back: as sent, else the day agreed when the first job was sent to that printer or workshop.
   */
  const slipForJobs = (req, res, b) => {
    const jobs = sendJobs(b.jobs);
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      for (const j of jobs) if (!slipOpen(db, j.item)) throw new HttpError(409, 'whIssued');
      const placeId = actAt(req, db, b.place);
      const r = whHouse.cleanSlip(db, b, { jobs: jobs.map((j) => ({ itemId: j.item.id })), parties: parties(), productOf, placeId });
      if (r.error) throw fail(req, r.error === 'materialGone' ? 404 : r.error === 'whWasteHeld' ? 409 : 400, r);
      if (!r.lines.length) throw new HttpError(400, 'whHandoverEmpty');
      const trip = jobs.map((j) => (j.job ? j.job.house : j.item.house)).find((t) => t && t.houseId === r.party.houseId && t.due);
      return whHouse.applySlip(db, { ...r, due: r.due || (trip ? trip.due : null), jobs: jobs.map((j) => ({ order: j.order, item: j.item, jobId: j.job ? j.job.id : null })), date, at, by: whoName(req), newId: uuid, placeId });
    });
    const who = partyName(n.partyId);
    res.locals.summary = L(`Handed over ${n.no}${atSaid(n, 'en')} to ${who.en} for ${n.jobs ? 'orders' : 'order'} ${n.orderNo}: ${linesSaid(n.lines, 'en')}`, `تسليم للمطبعة/الورشة ${n.no}${atSaid(n, 'ar')} لـ${who.ar} ${n.jobs ? 'للطلبات' : 'لطلب'} ${n.orderNo}: ${linesSaid(n.lines, 'ar')}`);
    res.status(201).json(view(req, { note: hoRow(n) }));
  };
  /**
   * The send's hook (src/app.js, wh: wiring; the main chat's shape of 3 Dec, with `req` for who hands over and where):
   * the send's `slip` ({ place?, note?, lines: [{ itemId?, materialId, variantId, qty }], cover? }) for its jobs ([{ order,
   * item, job }]), to the printer or workshop `houseId`, back by `due`. Null when the slip has no pieces. `dry`: only
   * checked, before the files and the message (a refusal throws its HttpError, and nothing is sent); else made (inside
   * the send's store.mutate). Not for a job already issued or done; only what a place's shelf holds.
   * Stage 1: whoever has «wh.workshop» and works at the place hands the slip over with the send (WS-…, `status: 'out'`).
   * Stage 2 (proposals 4 and 15):
   *  - anyone else: the slip waits for that place's storekeeper to hand it over («سلّم»: `waits: 'keeper'`);
   *  - `cover: { how: 'there' | 'stock', lines: [{ itemId?, materialId, variantId, qty, place? }] }`, what the place was
   *    short of: 'there', each other place hands its pieces over itself, on its own slip (`waits: 'there'`); 'stock',
   *    they come to the sending place by a transfer first, and it hands them over then (`waits: 'stock'`, its shelf not
   *    checked now).
   * Returns { note, more: [notes], said }: `note` the sending place's slip (else the first other one).
   */
  const handOverForSend = (req, db, { jobs, houseId, slip, due = null, at = new Date().toISOString(), dry = false }) => {
    const has = (list) => Array.isArray(list) && list.some((l) => l && Number(l.qty) > 0);
    const cover = slip && typeof slip === 'object' && slip.cover && typeof slip.cover === 'object' && has(slip.cover.lines) ? slip.cover : null;
    // (Stage 3, proposal 13: `fromHouse: true`, the printer's or workshop's free pieces of ours are set aside first.)
    const fromHouse = Boolean(slip && typeof slip === 'object' && slip.fromHouse === true);
    if (!slip || typeof slip !== 'object' || (!has(slip.lines) && !cover && !fromHouse)) return null;
    const date = day(at);
    lockCheck(date);
    for (const j of jobs) if (!slipOpen(db, j.item)) throw new HttpError(409, 'whIssued');
    const takes = [];
    if (fromHouse) {
      const free = whHouse.freeAtHouse(db, `h-${houseId}`, freeWhy);
      for (const j of jobs) {
        const part = itemAndArgs({ order: j.order, item: j.item }, j.job ? j.job.id : null);
        const t = whHouse.takeFree(free, slipNeed(db, { order: j.order, item: j.item }, part.job, part.item, part.args));
        if (t.length) takes.push({ j, t });
      }
    }
    const live = places.liveIds(db);
    // (The place the blanks leave from: as sent, else the place the first order is reserved at.)
    const asked = typeof slip.place === 'string' && slip.place ? slip.place : '';
    if (asked && !live.includes(asked)) throw new HttpError(404, 'whPlaceUnknown');
    const from = asked || places.orderPlace(db, jobs[0].order);
    const canHand = perms(req).has('wh.workshop') && places.worksIn(db, req.adminWho, from);
    // (Whoever doesn't see quantities, W-14: a waiting slip isn't checked against a shelf they can't see; the storekeeper's
    // «سلّم» is.)
    const sees = perms(req).has('wh.qty');
    const jobIds = jobs.map((j) => ({ itemId: j.item.id }));
    const clean = (lines, placeId, check) => {
      const r = whHouse.cleanSlip(db, { houseId, due, lines, note: slip.note }, { jobs: jobIds, parties: parties(), productOf, placeId: check ? placeId : null, noShelf: !check });
      if (r.error) throw fail(req, r.error === 'materialGone' ? 404 : r.error === 'whWasteHeld' || r.error === 'whNotOnShelf' ? 409 : 400, r);
      return r;
    };
    const made = [];
    if (has(slip.lines)) {
      const r = clean(slip.lines, from, canHand || sees);
      if (r.lines.length) made.push({ r, placeId: from, waits: canHand ? null : 'keeper' });
    }
    if (cover) {
      if (cover.how !== 'there' && cover.how !== 'stock') throw new HttpError(400, 'whSlipPlace');
      if (cover.how === 'stock') {
        const r = clean(cover.lines, from, false);
        if (r.lines.length) made.push({ r, placeId: from, waits: 'stock' });
      } else {
        const byPlace = new Map();
        for (const l of cover.lines) {
          if (!l || typeof l !== 'object' || !(Number(l.qty) > 0)) continue;
          const p = typeof l.place === 'string' ? l.place : '';
          if (!live.includes(p) || p === from) throw new HttpError(400, 'whSlipPlace');
          byPlace.set(p, [...(byPlace.get(p) || []), l]);
        }
        for (const [p, ls] of byPlace) {
          const r = clean(ls.map(({ place, ...l }) => l), p, sees);
          if (r.lines.length) made.push({ r, placeId: p, waits: 'there' });
        }
      }
    }
    if (!made.length && !takes.length) return null;
    // (A piece two slips of the same place carry is checked together: the sending place's and its own after a transfer
    // are never both checked, the second waits for the transfer.)
    if (dry) return { ok: true };
    const asides = takes.flatMap(({ j, t }) => whHouse.setAside(db, t, { item: j.item, order: j.order, jobId: j.job ? j.job.id : null, date, at, by: whoName(req), newId: uuid }));
    const notes = made.map(({ r, placeId, waits }) => whHouse.applySlip(db, { ...r, jobs: jobs.map((j) => ({ order: j.order, item: j.item, jobId: j.job ? j.job.id : null })), date, at, by: whoName(req), newId: uuid, placeId, waits }));
    const said = notes.map((n) => (n.status === 'pending'
      ? L(`hand-over slip ${n.no}${atSaid(n, 'en')}, waiting for the storekeeper there to hand it over: ${linesSaid(n.lines, 'en')}`, `إيصال تسليم ${n.no}${atSaid(n, 'ar')} مستني أمين المكان يسلّمه: ${linesSaid(n.lines, 'ar')}`)
      : L(`hand-over slip ${n.no}${atSaid(n, 'en')}: ${linesSaid(n.lines, 'en')}`, `إيصال تسليم ${n.no}${atSaid(n, 'ar')}: ${linesSaid(n.lines, 'ar')}`)));
    for (const a of asides) said.push(L(`set aside at ${partyName(a.partyId).en} for ${a.orderNo} (on ${a.hoNo}, from ${a.fromOrderNo}, cancelled): ${linesSaid([a], 'en')}`, `اتخصص عند ${partyName(a.partyId).ar} لـ${a.orderNo} (على ${a.hoNo}، من ${a.fromOrderNo} اللي اتلغى): ${linesSaid([a], 'ar')}`));
    return { note: notes.length ? hoRow(notes[0]) : null, more: notes.slice(1).map(hoRow), asides: asides.map((a) => ({ ...a, partyName: partyName(a.partyId), ...lineInfo(a.materialId, a.variantId) })), said: L(said.map((x) => x.en).join('; '), said.map((x) => x.ar).join('؛ ')) };
  };
  /**
   * «سلّم» (stage 2, proposals 4 and 15): a slip made with a send and waiting for this place, handed over now by whoever
   * has «wh.workshop» there (Management too): only what the place's shelf holds; never for a job done, issued or
   * cancelled meanwhile (that slip is only cancelled).
   */
  app.post('/api/admin/warehouse/handovers/:id/hand', guard, (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const ho = whHouse.noteOf(db, String(req.params.id || ''), 'handover');
      if (!ho) throw new HttpError(404, 'whHandoverGone');
      if (ho.status !== 'pending') throw new HttpError(409, ho.status === 'cancelled' ? 'whHandoverCancelled' : 'whNotPending');
      actAt(req, db, whHouse.fromOf(ho));
      for (const j of whHouse.jobsOf(ho)) if (!jobOpen(db, j.itemId)) throw new HttpError(409, 'whIssued');
      const r = whHouse.handPending(db, ho, { date, at, by: whoName(req), newId: uuid, productOf });
      if (r.error) throw fail(req, r.error === 'whWasteHeld' || r.error === 'whNotOnShelf' ? 409 : 400, r);
      return r;
    });
    const who = partyName(n.partyId);
    res.locals.summary = L(`Handed over ${n.no}${atSaid(n, 'en')} to ${who.en} for ${n.jobs ? 'orders' : 'order'} ${n.orderNo} (made with the send): ${linesSaid(n.lines, 'en')}`, `سلّم ${n.no}${atSaid(n, 'ar')} لـ${who.ar} ${n.jobs ? 'للطلبات' : 'لطلب'} ${n.orderNo} (اتعمل مع الإرسال): ${linesSaid(n.lines, 'ar')}`);
    res.json(view(req, { note: hoRow(n) }));
  });
  /**
   * Pieces back on our shelf for a hand-over's item done meanwhile: what it still takes of them, taken now
   * (whHouse.takeBack). A slip for several jobs: each line for its own job's item.
   */
  const takeBackFor = (db, ho, lines, { date, at, by, placeId }) => {
    const byItem = new Map();
    for (const l of lines) {
      const id = whHouse.ownerOf(ho, l).itemId;
      byItem.set(id, [...(byItem.get(id) || []), { materialId: l.materialId, variantId: l.variantId, qty: l.qty }]);
    }
    const out = [];
    for (const [itemId, ls] of byItem) {
      const f = store.findItem(itemId);
      if (f) out.push(...whHouse.takeBack(db, { order: f.order, item: f.item, args: useArgsOf(f.order, f.item), lines: ls, date, at, by, newId: uuid, placeId }));
    }
    return out;
  };
  /**
   * Phase 2 (W-89): where a hand-over's pieces come back to: `place` as sent (one the person works in), else the place
   * it went out from while it is open (else the production place).
   */
  const backTo = (req, db, ho, asked) => {
    if (asked != null && asked !== '') return actAt(req, db, asked);
    const from = whHouse.fromOf(ho);
    const to = places.liveIds(db).includes(from) ? from : places.production(db);
    worksHere(req, db, to);
    return to;
  };
  // ---------- Count first (card 25, #288, handoff c06b, owner's yes of 4 Dec) ----------
  // A parcel with our blanks comes to the storekeeper first: their «سجّل الاستلام» sends the job on to Operations'
  // check once nothing of that job's blanks is still out at that printer or workshop; a job Operations marked back
  // first («استلمناها», src/app.js) waits for that count (`countFirst` on its trip, set by the main chat).
  /** A job's trip at a printer or workshop now (the item's own, or its work plan's job's), and its trips kept. */
  const tripsOf = (item, jobId) => {
    if (item && item.plan) {
      const job = (item.plan.jobs || []).find((j) => j.id === jobId) || null;
      return { now: (job && job.house) || null, past: (job && job.trips) || [] };
    }
    return { now: (item && item.house) || null, past: (item && item.houseTrips) || [] };
  };
  /** Marked «محتاج عينة» and its sample photo not yet checked as fine (as src/app.js sampleWaits). */
  const sampleWaits = (h) => Boolean(h && h.needsSample && !(h.sample && h.sample.ok));
  /**
   * A job the storekeeper's count sends on to the check: its trip is at the slip's printer or workshop and out (not
   * waiting for its sample, unless its order was cancelled: as «استلمناها»), or back and waiting for the count.
   */
  const movable = (f, t, ho) => Boolean(f && t && `h-${t.houseId}` === ho.partyId && ((t.state === 'away' && !(sampleWaits(t) && !f.order.cancelled)) || (t.state === 'back' && t.countFirst)));
  /** One line of the job's story («اللي حصل»), as src/app.js houseLog writes them. */
  const tripLog = (t, req, at, entry) => { t.log = [...(t.log || []), { at, by: whoName(req), ...entry }].slice(-80); };
  /**
   * After a return (WR) is saved on a slip: for each job it counted whose trip is at that printer or workshop, a line
   * in its story (`counted`: the note and its good, spoiled, missing, unused); a job with nothing of its blanks still
   * out there goes on to the check (`back`, as «استلمناها» does) with today's «رجعت عندنا، مستنية الفحص» line. In the
   * return's own save. Returns the jobs sent on: [{ itemId, jobId?, orderNo }].
   */
  const countedOn = (req, db, ho, n, at) => {
    const moved = [];
    for (const own of whHouse.slipOwners(ho)) {
      const lines = (n.lines || []).filter((l) => whHouse.sameJob(whHouse.ownerOf(ho, l), own.itemId, own.jobId));
      if (!lines.length) continue;
      const f = store.findItem(own.itemId);
      const t = f ? tripsOf(f.item, own.jobId).now : null;
      if (!t || `h-${t.houseId}` !== ho.partyId || !(t.state === 'away' || t.state === 'back')) continue;
      const sum = (k) => Math.round(lines.reduce((x, l) => x + (Number(l[k]) || 0), 0) * 1000) / 1000;
      tripLog(t, req, at, { kind: 'counted', no: n.no, noteId: n.id, good: sum('good'), spoiled: sum('spoiled'), missing: sum('missing'), unused: sum('unused') });
      if (!movable(f, t, ho) || whHouse.jobOut(db, { itemId: own.itemId, jobId: own.jobId, partyId: ho.partyId }).length) continue;
      if (t.state === 'away') Object.assign(t, { state: 'back', step: 'back', backAt: at });
      delete t.countFirst;
      tripLog(t, req, at, { kind: 'step', step: 'back' });
      moved.push({ itemId: own.itemId, ...(own.jobId ? { jobId: own.jobId } : {}), orderNo: f.order.number });
    }
    return moved;
  };
  /**
   * For the return form (c06b's two lines): the jobs of an open slip its count can send on to the check, each with
   * whether more of its blanks are out on another slip at the same printer or workshop: [{ itemId, jobId?, orderNo,
   * moreOut }].
   */
  const goesOf = (db, ho) => whHouse.slipOwners(ho).map((own) => {
    const f = store.findItem(own.itemId);
    if (!f || !movable(f, tripsOf(f.item, own.jobId).now, ho)) return null;
    return { itemId: own.itemId, ...(own.jobId ? { jobId: own.jobId } : {}), orderNo: f.order.number, moreOut: whHouse.jobOut(db, { itemId: own.itemId, jobId: own.jobId, partyId: ho.partyId, except: ho.id }).length > 0 };
  }).filter(Boolean);
  /**
   * Open slips at the places `at` with blanks still out for a job that came back (card 6's «رجعت من المطابع والورش:
   * عِدّ خاماتنا السادة», #282 F5): its trip back with us, or over (checked) since the slip went. [{ ho, own }], the
   * oldest first; `own`: the first such job of the slip.
   */
  const backSlips = (db, at) => {
    const out = [];
    for (const ho of whHouse.openHandovers(db).filter(inScope(at))) {
      const left = whHouse.linesLeft(db, ho).filter((r) => r.left > 1e-9);
      const own = whHouse.slipOwners(ho).find((o) => {
        if (!left.some((r) => whHouse.sameJob(whHouse.ownerOf(ho, r), o.itemId, o.jobId))) return false;
        const f = store.findItem(o.itemId);
        return Boolean(f && whHouse.cameBack(ho, tripsOf(f.item, o.jobId)));
      });
      if (own) out.push({ ho, own });
    }
    return out;
  };
  /** A job's key in the maps below: `${itemId}|${jobId or ''}`. */
  const jobKey = (itemId, jobId) => `${itemId}|${jobId || ''}`;
  /**
   * For «استلمناها» (src/app.js, POST /api/admin/items/:itemId/house-back, in its save): whether the job waits for the
   * storekeeper's count. Null when it goes to the check as today: none of our blanks out for it at the trip's printer
   * or workshop on a slip handed over, or nobody to count them (nobody but Management works at the slip's place with
   * «يسلّم للمطابع والورش ويستلم منها»). Else { who: { en, ar } (their names, for hj.done.backCount / hj.waitsCount),
   * keepers: [names], slips: [{ id, no }] }.
   */
  const countFirst = (db, itemId, jobId = null) => {
    const f = store.findItem(String(itemId || ''));
    const t = f ? tripsOf(f.item, jobId || null).now : null;
    if (!t || !t.houseId) return null;
    const out = whHouse.jobOut(db, { itemId: f.item.id, jobId: jobId || null, partyId: `h-${t.houseId}` });
    if (!out.length) return null;
    const keepers = [...new Set(out.flatMap((x) => keepersAt(db, whHouse.fromOf(x.ho))))];
    if (!keepers.length) return null;
    return { who: { en: keepers.join(' or '), ar: keepers.join(' أو ') }, keepers, slips: out.map((x) => ({ id: x.ho.id, no: x.ho.no })) };
  };
  /** A job back with us waiting for the storekeeper's count: { who, keepers, slips } (as countFirst), or null. */
  const countWait = (db, itemId, jobId = null) => {
    const f = store.findItem(String(itemId || ''));
    const t = f ? tripsOf(f.item, jobId || null).now : null;
    if (!t || t.state !== 'back' || !t.countFirst) return null;
    const out = whHouse.jobOut(db, { itemId: f.item.id, jobId: jobId || null, partyId: `h-${t.houseId}` });
    if (!out.length) return null;
    const keepers = [...new Set(out.flatMap((x) => keepersAt(db, whHouse.fromOf(x.ho))))];
    const at = places.nameOf(db, whHouse.fromOf(out[0].ho), 'en');
    const atAr = places.nameOf(db, whHouse.fromOf(out[0].ho), 'ar');
    // (Nobody there any more: still waiting, said as «أمين {place}», wh.ws.keeperOf.)
    return { who: keepers.length ? { en: keepers.join(' or '), ar: keepers.join(' أو ') } : { en: `${at}’s storekeeper`, ar: `أمين ${atAr}` }, keepers, slips: out.map((x) => ({ id: x.ho.id, no: x.ho.no })) };
  };
  /** Every job waiting for the count now: Map(jobKey → as countWait). For the lists and counts of jobs to check. */
  const countWaits = (db) => {
    const out = new Map();
    for (const o of orders()) {
      for (const it of o.items || []) {
        const jobs = it.plan ? (it.plan.jobs || []).map((j) => j.id) : [null];
        for (const jobId of jobs) {
          const t = tripsOf(it, jobId).now;
          if (!t || t.state !== 'back' || !t.countFirst) continue;
          const w = countWait(db, it.id, jobId);
          if (w) out.set(jobKey(it.id, jobId), w);
        }
      }
    }
    return out;
  };
  /**
   * The count's gap of each job back with us now (c06b's «في العدّ: …» line): Map(jobKey → { spoiled, missing, house:
   * { en, ar }, charged }) for the jobs whose returns at their trip's printer or workshop, since it was sent, found
   * pieces spoiled or missing. `charged`: the printer or workshop still pays the whole gap (hj.countGap); else
   * Management moved some or all of it to us, or it waits for Management (hj.countGapOnly).
   */
  const countGaps = (db) => {
    const out = new Map();
    const backs = (db.stockNotes || []).filter((n) => n.type === 'back');
    for (const o of orders()) {
      for (const it of o.items || []) {
        const jobs = it.plan ? (it.plan.jobs || []).map((j) => j.id) : [null];
        for (const jobId of jobs) {
          const t = tripsOf(it, jobId).now;
          if (!t || t.state !== 'back' || !t.houseId) continue;
          const g = { spoiled: 0, missing: 0, house: partyName(`h-${t.houseId}`), charged: true };
          for (const n of backs) {
            if (n.partyId !== `h-${t.houseId}` || String(n.at || '') < String(t.at || '')) continue;
            const ho = whHouse.noteOf(db, n.handoverId, 'handover');
            if (!ho) continue;
            const mine = (n.lines || []).filter((l) => whHouse.sameJob(whHouse.ownerOf(ho, l), it.id, jobId));
            const lost = mine.reduce((x, l) => x + (Number(l.spoiled) || 0) + (Number(l.missing) || 0), 0);
            if (!(lost > 1e-9)) continue;
            g.spoiled += mine.reduce((x, l) => x + (Number(l.spoiled) || 0), 0);
            g.missing += mine.reduce((x, l) => x + (Number(l.missing) || 0), 0);
            if (n.status !== 'done' || !n.decision || (n.decision.lines || []).some((l) => Number(l.wasted) > 1e-9)) g.charged = false;
          }
          if (g.spoiled + g.missing > 1e-9) out.set(jobKey(it.id, jobId), { ...g, spoiled: Math.round(g.spoiled * 1000) / 1000, missing: Math.round(g.missing * 1000) / 1000 });
        }
      }
    }
    return out;
  };
  /**
   * The storekeeper's «اليوم» (card 6, handoff c06; the main chat's /api/admin/today and its cards): what waits for this
   * person in «المخزن», at every place they work in, each count with its oldest one (for the hint and to open it). A
   * count the person's ticks don't allow is 0. Null without «المخزن».
   */
  const todayCounts = (db, who) => {
    const p = (who && who.perms) || new Set();
    if (!p.has('wh')) return null;
    const r = places.resolve(db, who, 'all');
    const at = r.error ? [] : r.at;
    const shown = inScope(at);
    const ws = p.has('wh.workshop');
    const slipSaid = (ho, orderNo) => ({ id: ho.id, no: ho.no, orderNo: orderNo || ho.orderNo || '', house: partyName(ho.partyId) });
    const pending = ws ? whHouse.pendingSlips(db).filter(shown) : [];
    const back = ws ? backSlips(db, at) : [];
    const bills = p.has('wh.receive') ? whIn.toReceive(db) : [];
    const trs = p.has('wh.receive') && places.several(db) ? trans.onTheWay(db).filter((n) => at.includes(n.to)) : [];
    const spot = p.has('wh.count') ? at.filter((pl) => countsTodo(db, [pl]).spotDue) : [];
    const place = (id) => ({ en: places.nameOf(db, id, 'en'), ar: places.nameOf(db, id, 'ar') });
    return {
      whSlips: { n: pending.length, ...(pending.length ? { oldest: slipSaid(pending[0]) } : {}) },
      whBack: { n: back.length, ...(back.length ? { oldest: slipSaid(back[0].ho, back[0].own.orderNo) } : {}) },
      whReceive: { n: bills.length, ...(bills.length ? { oldest: { id: bills[0].id } } : {}) },
      whTransfers: { n: trs.length, ...(trs.length ? { oldest: { id: trs[0].id, no: trs[0].no, from: place(trs[0].from), to: place(trs[0].to) } } : {}) },
      whCount: { n: spot.length, ...(spot.length ? { place: place(spot[0]) } : {}) },
      whShort: { n: buyNow(db, reservedNow()).lines.length },
    };
  };
  // A hand-over made by mistake (nothing came back yet): its pieces back on our shelf.
  app.post('/api/admin/warehouse/handovers/:id/cancel', guard, (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const ho = whHouse.noteOf(db, req.params.id, 'handover');
      if (!ho) throw new HttpError(404, 'whHandoverGone');
      const to = backTo(req, db, ho, null);
      // (Stage 2: a slip still waiting for «سلّم» moved nothing: nothing comes back, nothing is taken again.)
      const waited = ho.status === 'pending';
      const r = whHouse.cancelHandover(db, ho, { date, at, by: whoName(req), newId: uuid, productOf, place: partyName(ho.partyId), to });
      if (r.error) throw fail(req, 409, r);
      if (!waited) takeBackFor(db, ho, ho.lines, { date, at, by: whoName(req), placeId: to });
      return r;
    });
    const who = partyName(n.partyId);
    res.locals.summary = n.waited
      ? L(`Cancelled hand-over slip ${n.no} to ${who.en}, which was waiting to be handed over: nothing had left our shelf`, `لغى إيصال التسليم ${n.no} لـ${who.ar} اللي كان مستني يتسلّم: مفيش حاجة كانت خرجت من الرف`)
      : L(`Cancelled hand-over ${n.no} to ${who.en}: its pieces are back on our shelf`, `لغى إيصال التسليم ${n.no} لـ${who.ar}: القطع رجعت الرف`);
    res.json(view(req, { note: hoRow(n) }));
  });
  // Back from a workshop «استلام من ورشة»: { lines: [{ materialId, variantId, good, spoiled, missing, unused }], note?,
  // place? } (phase 2: `place`, the place the unused pieces come back to; by default the one it went out from).
  app.post('/api/admin/warehouse/handovers/:id/back', guard, express.json({ limit: '16kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const out = store.mutate((db) => {
      const ho = whHouse.noteOf(db, req.params.id, 'handover');
      if (!ho) throw new HttpError(404, 'whHandoverGone');
      const to = backTo(req, db, ho, (req.body || {}).place);
      const r = whHouse.cleanBack(db, ho, req.body, { productOf, place: partyName(ho.partyId) });
      if (r.error) throw fail(req, r.error === 'whHandoverCancelled' || r.error === 'whNotAtHouse' ? 409 : 400, r);
      const n = whHouse.applyBack(db, ho, { ...r, date, at, by: whoName(req), newId: uuid, to });
      takeBackFor(db, ho, r.lines.filter((l) => l.unused > 0).map((l) => ({ ...(l.itemId ? { itemId: l.itemId } : {}), materialId: l.materialId, variantId: l.variantId, qty: l.unused })), { date, at, by: whoName(req), placeId: to });
      // (Card 25, c06b: the count and the job's move to the check are one save.)
      return { ho, n, moved: countedOn(req, db, ho, n, at) };
    });
    const { ho, n, moved } = out;
    const who = partyName(n.partyId);
    const sum = (k) => n.lines.reduce((x, l) => x + (l[k] || 0), 0);
    const gap = n.gap ? n.gap.pieces : 0;
    const went = [...new Set(moved.map((x) => x.orderNo))];
    res.locals.summary = L(`Back from ${who.en} ${n.no} (${ho.no})${atSaid(n, 'en')}: ${sum('good')} good, ${sum('spoiled')} spoiled, ${sum('missing')} missing${sum('unused') ? `, ${sum('unused')} unused` : ''}${gap ? `; the gap is charged to ${who.en}: EGP ${n.decision ? n.decision.chargedCost : 0}` : ''}${went.map((o) => `; the work for ${o} went to Production to be checked`).join('')}`,
      `استلام من ${who.ar} ${n.no} (${ho.no})${atSaid(n, 'ar')}: ${arNum(sum('good'))} سليم، ${arNum(sum('spoiled'))} بايظ، ${arNum(sum('missing'))} ناقص${sum('unused') ? `، ${arNum(sum('unused'))} ما اتستخدمش` : ''}${gap ? `؛ الفرق على ${who.ar}: ${arNum(n.decision ? n.decision.chargedCost : 0)} ج.م.` : ''}${went.map((o) => `؛ شغل ${o} راح للإنتاج يتفحص`).join('')}`);
    res.status(201).json(view(req, { note: backRow(n), handover: hoRow(ho), moved }));
  });
  // Management's decision on a workshop's gap (always Management's, W-10): { pays: 'house'|'waste' } or { lines: [{
  // materialId, variantId, house, waste }] }.
  app.post('/api/admin/warehouse/gaps/:id', guard, express.json({ limit: '8kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const note = whHouse.noteOf(db, req.params.id, 'back');
      if (!note) throw new HttpError(404, 'whGapGone');
      const r = whHouse.cleanDecision(note, req.body, db);
      if (r.error) throw new HttpError(r.error === 'whGapDecided' ? 409 : 400, r.error, r.params || {});
      return whHouse.applyDecision(db, note, { ...r, date, at, by: whoName(req), newId: uuid });
    });
    const who = partyName(n.partyId);
    const d = n.decision;
    res.locals.summary = L(`Printer’s or workshop’s gap ${n.no} (${who.en}, order ${n.orderNo}) decided: ${[d.chargedCost > 0 ? `${who.en} pays EGP ${d.chargedCost}` : '', d.wastedCost > 0 ? `our waste EGP ${d.wastedCost}` : ''].filter(Boolean).join('; ') || 'nothing to pay'}`,
      `فرق مطبعة/ورشة ${n.no} (${who.ar}، طلب ${n.orderNo}) اتقرر: ${[d.chargedCost > 0 ? `${who.ar} تتحمّل ${arNum(d.chargedCost)} ج.م.` : '', d.wastedCost > 0 ? `هالك علينا ${arNum(d.wastedCost)} ج.م.` : ''].filter(Boolean).join('؛ ') || 'مفيش مبلغ'}`);
    res.json(view(req, { note: backRow(n) }));
  });
  /** A month still open in the books (a gap booked in it can still be changed). */
  const monthOpen = (d) => { try { lockCheck(d); return true; } catch { return false; } };
  /** Gaps booked to their printer or workshop by default (picture ni-w4a) that Management may still change, newest first. */
  const chargedGaps = (db) => (db.stockNotes || []).filter((n) => whHouse.chargedByDefault(n) && monthOpen(n.decision.date)).reverse().slice(0, 30);
  // Management changes a gap booked to the printer or workshop (no printing in house, picture ni-w4a): { pays:
  // 'house'|'waste' } («خليها علينا») or { lines: [{ materialId, variantId, house, waste }] } (piece by piece). Its
  // moves keep their day, so that day's month must be open.
  app.post('/api/admin/warehouse/gaps/:id/change', guard, express.json({ limit: '8kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const cur = whHouse.noteOf(store.db, req.params.id, 'back');
    if (!cur) throw new HttpError(404, 'whGapGone');
    if (cur.decision) lockCheck(cur.decision.date);
    const n = store.mutate((db) => {
      const note = whHouse.noteOf(db, req.params.id, 'back');
      if (!note) throw new HttpError(404, 'whGapGone');
      const r = whHouse.cleanChange(note, req.body, db);
      if (r.error) throw new HttpError(r.error === 'whGapNotDecided' || r.error === 'whGapSame' ? 409 : 400, r.error, r.params || {});
      return whHouse.applyChange(db, note, { ...r, date, at, by: whoName(req) });
    });
    const who = partyName(n.partyId);
    const d = n.decision;
    res.locals.summary = L(`Printer’s or workshop’s gap ${n.no} (${who.en}, order ${n.orderNo}) changed: ${[d.chargedCost > 0 ? `${who.en} pays EGP ${d.chargedCost}` : '', d.wastedCost > 0 ? `our waste EGP ${d.wastedCost}` : ''].filter(Boolean).join('; ') || 'nothing to pay'}`,
      `فرق ${n.no} (${who.ar}، طلب ${n.orderNo}) اتغيّر: ${[d.chargedCost > 0 ? `${who.ar} تتحمّل ${arNum(d.chargedCost)} ج.م.` : '', d.wastedCost > 0 ? `هالك علينا ${arNum(d.wastedCost)} ج.م.` : ''].filter(Boolean).join('؛ ') || 'مفيش مبلغ'}`);
    res.json(view(req, { note: backRow(n) }));
  });
  // Management's «الموافقات»: the workshops' gaps waiting, with what was handed over, and the latest decided (and,
  // picture ni-w4a, those booked to their printer or workshop by default that he may still change: `charged`).
  app.get('/api/admin/warehouse/gaps', guard, (req, res) => {
    const db = store.db;
    const withHandover = (n) => {
      const ho = whHouse.noteOf(db, n.handoverId, 'handover');
      return { ...backRow(n), handover: ho ? { id: ho.id, no: ho.no, date: ho.date, lines: whHouse.linesLeft(db, ho) } : null };
    };
    const decided = (db.stockNotes || []).filter((n) => n.type === 'back' && n.decision);
    res.json(view(req, { waiting: whHouse.waitingGaps(db).map(withHandover), charged: chargedGaps(db).map(withHandover), decided: decided.slice(-50).reverse().map(withHandover) }));
  });

  // ---------- Stage 4: counts «الجرد», waste «هالك», customer returns «مرتجع», ready-made pieces, the approvals ----------
  /** A line's name and code, for the screens: «تيشيرت سادة أبيض M», «TS-WH-M». */
  const lineInfo = (materialId, variantId) => {
    const m = stock.materialOf(store.db, materialId);
    if (!m) return { name: L(materialId, materialId), code: '' };
    const vid = typeof variantId === 'string' ? variantId : '';
    const g = wh.linesOf(store.db, m, m.productId ? productOf(m.productId) : null).find((x) => x.id === vid);
    return { name: L(lineName(m, vid, 'en'), lineName(m, vid, 'ar')), code: (g && g.code) || '', unit: m.unit || 'piece' };
  };
  const named = (lines) => (lines || []).map((l) => ({ ...l, ...lineInfo(l.materialId, l.variantId) }));
  /**
   * A count as the screens show it: blind (W-48). The system's number and the difference only for Management (who
   * decides them); the person counting sees what they counted and whether it matched, so a line counted again is
   * still blind.
   */
  // (#222: and how many of the shelf waiting waste holds: Management's to read the expected number.)
  const BLIND = new Set(['system', 'diff', 'value', 'tries', 'wasteHeld']);
  const countRow = (n, req) => {
    const v = whControl.countView(n, whHouse.wasteHeld(store.db, notePlace(n)));
    const row = { ...noteRow(v), lines: named(v.lines) };
    if (perms(req).has('approvals')) return row;
    return { ...row, lines: row.lines.map((l) => {
      const x = { ...l };
      for (const k of BLIND) delete x[k];
      if (l.tries) x.tries = Array.isArray(l.tries) ? l.tries.length : l.tries;
      return x;
    }) };
  };
  const wasteRow = (n) => ({ ...noteRow(n), lines: named(n.lines) });
  const countNotes = (db) => (db.stockNotes || []).filter((n) => n.type === 'count' && !n.opening);
  /**
   * The home's to-dos (stage 4). The month's full count shows from 3 days before the month's end until it is done.
   * Phase 2 (W-88): each place is counted on its own: due while one of the places shown still has it to do.
   */
  function countsTodo(db, at = [wh.MAIN]) {
    const today = day(new Date().toISOString());
    const week = whControl.weekOf(today);
    const counts = countNotes(db).filter(inScope(at));
    const anyLine = wh.openedIds(db).size > 0;
    const monthDue = at.some((p) => { const month = whControl.monthCount(db, today, p); return !month.done && Number(month.due.slice(8)) - Number(today.slice(8)) <= 3; });
    return {
      countsOpen: counts.filter((n) => n.status === 'open').length,
      monthCountDue: anyLine && monthDue,
      spotDue: anyLine && at.some((p) => !counts.some((n) => notePlace(n) === p && n.kind === 'spot' && n.week === week && n.status !== 'cancelled')),
      countsWaiting: whControl.waitingCounts(db).length,
      wasteWaiting: whControl.waitingWaste(db).length,
    };
  }
  app.get('/api/admin/warehouse/counts', guard, (req, res) => {
    const db = store.db;
    const today = day(new Date().toISOString());
    // (Phase 2, W-88: the counts of the places shown; the month's count, the week's lines and the lines to choose from
    // are of `countAt`: the place shown, or the production place while every place is shown.)
    const scope = scopeFor(req);
    const countAt = scope.at.length === 1 ? scope.at[0] : places.production(db);
    const spot = whControl.spotPick(db, today, productOf, countAt);
    const counts = countNotes(db).filter(inScope(scope.at));
    const spotNote = counts.find((n) => notePlace(n) === countAt && n.kind === 'spot' && n.week === spot.week && n.status !== 'cancelled');
    res.json(view(req, {
      me: mine(req),
      where: whereFor(req, scope),
      ...(places.several(db) ? { countAt } : {}),
      month: whControl.monthCount(db, today, countAt),
      spot: { week: spot.week, from: spot.from, lines: named(spot.lines), noteId: spotNote ? spotNote.id : null },
      // (#226: a cancelled count is with the finished ones.)
      open: counts.filter((n) => n.status !== 'done' && n.status !== 'cancelled').map((n) => countRow(n, req)),
      done: counts.filter((n) => n.status === 'done' || n.status === 'cancelled').slice(-30).reverse().map((n) => countRow(n, req)),
      // (For a count of the storekeeper's choosing: every line the warehouse counts.)
      lines: named(whControl.countableLines(db, productOf, countAt)),
    }));
  });
  app.get('/api/admin/warehouse/counts/:id', guard, (req, res) => {
    const n = countNotes(store.db).find((x) => x.id === req.params.id);
    if (!n) throw new HttpError(404, 'whCountGone');
    seesPlace(req, notePlace(n));
    res.json(view(req, { me: mine(req), note: countRow(n, req) }));
  });
  const kindSaid = { month: L('month-end count', 'جرد آخر الشهر'), spot: L('spot check', 'جرد مفاجئ'), free: L('count', 'جرد') };
  // A count started «جرد»: { kind: 'month'|'spot'|'free', lines?: [{ materialId, variantId }] (free), place? } (phase 2,
  // W-88: `place`, the place counted; by default the person's own).
  app.post('/api/admin/warehouse/counts', guard, express.json({ limit: '64kb' }), (req, res) => {
    const b = req.body || {};
    const at = new Date().toISOString();
    const date = day(at);
    const n = store.mutate((db) => {
      const placeId = actAt(req, db, b.place);
      const r = whControl.startCount(db, { kind: b.kind, lines: b.lines, date, at, by: whoName(req), newId: uuid, productOf, placeId });
      if (r.error) throw new HttpError(r.error === 'whCountBusy' ? 409 : 400, r.error, r.params || {});
      return r.note;
    });
    res.locals.summary = L(`Started ${kindSaid[n.kind].en} ${n.no}${atSaid(n, 'en')}: ${n.lines.length} line${n.lines.length === 1 ? '' : 's'}`, `بدأ ${kindSaid[n.kind].ar} ${n.no}${atSaid(n, 'ar')}: ${arNum(n.lines.length)} سطر`);
    res.status(201).json(view(req, { note: countRow(n, req) }));
  });
  // Counted lines saved: { lines: [{ materialId, variantId, counted }] }. A difference is put in at once, or waits for
  // Management when the person's «فرق الجرد محتاج موافقة» is ticked (W-49).
  app.post('/api/admin/warehouse/counts/:id/lines', guard, express.json({ limit: '256kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const needsOk = perms(req).has('wh.countNeedsOk');
    const out = store.mutate((db) => {
      const note = countNotes(db).find((x) => x.id === req.params.id);
      if (!note) throw new HttpError(404, 'whCountGone');
      worksHere(req, db, notePlace(note));
      const r = whControl.saveCount(db, note, { lines: (req.body || {}).lines, needsOk, date, at, by: whoName(req), newId: uuid });
      if (r.error) throw new HttpError(r.error === 'whCountClosed' || r.error === 'whCountSaved' || r.error === 'whCountCancelled' ? 409 : 400, r.error, r.params || {});
      return r;
    });
    const { note, saved } = out;
    const off = saved.filter((l) => l.status !== 'ok');
    const waiting = off.filter((l) => l.status === 'waiting').length;
    res.locals.summary = L(`Counted ${saved.length} line${saved.length === 1 ? '' : 's'} of ${note.no}: ${off.length ? `${off.length} with a difference${waiting ? ', waiting for Management' : ', put in'}` : 'all match'}`,
      `جرد ${arNum(saved.length)} سطر من ${note.no}: ${off.length ? `${arNum(off.length)} فيهم فرق${waiting ? '، مستني الإدارة' : '، اتسجل'}` : 'كله مظبوط'}`);
    res.json(view(req, { note: countRow(note, req) }));
  });
  // #226: a count in progress cancelled from its screen, by whoever may count (wh.count) or Management, while nothing of
  // it waits for Management. Its lines still to count are dropped and free for other counts.
  app.post('/api/admin/warehouse/counts/:id/cancel', guard, express.json({ limit: '1kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    const n = store.mutate((db) => {
      const note = countNotes(db).find((x) => x.id === req.params.id);
      if (!note) throw new HttpError(404, 'whCountGone');
      worksHere(req, db, notePlace(note));
      const r = whControl.cancelCount(db, note, { date, at, by: whoName(req) });
      if (r.error) throw new HttpError(409, r.error);
      return r.note;
    });
    res.locals.summary = L(`Cancelled count ${n.no} (${kindSaid[n.kind || 'free'].en})`, `لغى الجرد ${n.no} (${kindSaid[n.kind || 'free'].ar})`);
    res.json(view(req, { note: countRow(n, req) }));
  });
  // Management's decision on a count's differences: { all: 'approve'|'again'|'reject' } or { lines: [{ materialId,
  // variantId, decision }] }.
  app.post('/api/admin/warehouse/counts/:id/decide', guard, express.json({ limit: '64kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const note = countNotes(db).find((x) => x.id === req.params.id);
      if (!note) throw new HttpError(404, 'whCountGone');
      const r = whControl.decideCount(db, note, req.body, { date, at, by: whoName(req), newId: uuid });
      if (r.error) throw new HttpError(r.error === 'whCountDecided' ? 409 : 400, r.error);
      return r.note;
    });
    const c = (st) => n.lines.filter((l) => l.decided && l.decided.at === at && l.decided.decision === st).length;
    res.locals.summary = L(`Count ${n.no} decided: ${c('approve')} approved, ${c('again')} to count again, ${c('reject')} rejected`, `جرد ${n.no} اتقرر: ${arNum(c('approve'))} موافقة، ${arNum(c('again'))} يتجرد تاني، ${arNum(c('reject'))} رفض`);
    res.json(view(req, { note: countRow(n, req) }));
  });

  app.get('/api/admin/warehouse/waste', guard, (req, res) => {
    const db = store.db;
    // (Phase 2: the waste reported at the places shown.)
    const scope = scopeFor(req);
    const notes = (db.stockNotes || []).filter((n) => n.type === 'waste').filter(inScope(scope.at));
    res.json(view(req, { me: mine(req), where: whereFor(req, scope), waiting: whControl.waitingWaste(db).filter(inScope(scope.at)).map(wasteRow), notes: notes.slice(-100).reverse().map(wasteRow) }));
  });
  // Waste «هالك»: { lines: [{ materialId, variantId, qty }], reason, note?, place? }; its photo next (the photos route). Taken
  // off the shelf at once, or once Management approves when the person's «الهالك محتاج موافقة» is ticked (W-50).
  app.post('/api/admin/warehouse/waste', guard, express.json({ limit: '16kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const needsOk = perms(req).has('wh.wasteNeedsOk');
    const n = store.mutate((db) => {
      // (Phase 2, W-89: at the place where it happened.)
      const placeId = actAt(req, db, (req.body || {}).place);
      const r = whControl.cleanWaste(db, req.body, { productOf, needsOk, placeId });
      if (r.error) throw fail(req, r.error === 'materialGone' ? 404 : r.error === 'whWasteHeld' ? 409 : 400, r);
      return whControl.applyWaste(db, { ...r, needsOk, date, at, by: whoName(req), newId: uuid, placeId });
    });
    res.locals.summary = L(`Waste ${n.no}${atSaid(n, 'en')} (${n.reason}): ${linesSaid(n.lines, 'en')}${n.status === 'waiting' ? '; waiting for Management' : ''}`, `هالك ${n.no}${atSaid(n, 'ar')} (${n.reason}): ${linesSaid(n.lines, 'ar')}${n.status === 'waiting' ? '؛ مستني الإدارة' : ''}`);
    res.status(201).json(view(req, { note: wasteRow(n) }));
  });
  // Management's decision on waste waiting: { approve: true|false, why? }.
  app.post('/api/admin/warehouse/waste/:id/decide', guard, express.json({ limit: '2kb' }), (req, res) => {
    const b = req.body || {};
    if (typeof b.approve !== 'boolean') throw new HttpError(400, 'badRequest');
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const note = (db.stockNotes || []).find((x) => x.id === req.params.id && x.type === 'waste');
      if (!note) throw new HttpError(404, 'whWasteGone');
      const r = whControl.decideWaste(db, note, { approve: b.approve, why: b.why, date, at, by: whoName(req), newId: uuid, productOf });
      if (r.error) throw fail(req, 409, r);
      return r.note;
    });
    // (#225: a rejection with its reason, as the storekeeper reads it on the waste.)
    const why = !b.approve && n.decided && n.decided.why ? n.decided.why : '';
    res.locals.summary = L(`Waste ${n.no} ${b.approve ? 'approved' : 'rejected'}${why ? `: ${why}` : ''}`, `هالك ${n.no} ${b.approve ? 'اتوافق عليه' : 'اترفض'}${why ? `: ${why}` : ''}`);
    res.json(view(req, { note: wasteRow(n) }));
  });

  /** An order's item, whatever its state (a customer return comes after it shipped). */
  const anyItemFor = (itemId) => {
    const f = store.findItem(String(itemId || ''));
    if (!f) throw new HttpError(404, 'whItemGone');
    return f;
  };
  // What an item used and can come back «مرتجع»: ?itemId=.
  app.get('/api/admin/warehouse/returns', guard, (req, res) => {
    const f = anyItemFor(req.query.itemId);
    const db = store.db;
    res.json(view(req, {
      itemId: f.item.id, orderNo: f.order.number, productName: itemName(f.order, f.item),
      shipped: Boolean(f.order.cancelled || (f.order.shipment && f.order.shipment.shippedAt)),
      // (W-95: a made piece can't go back as a blank: it waits for Management's decision.)
      made: whControl.madeItem(db, f.item),
      lines: named(whControl.returnable(db, f.item.id).map((l) => ({ materialId: l.materialId, variantId: l.variantId, qty: l.qty, unitCost: l.unitCost }))),
      notes: (db.stockNotes || []).filter((n) => n.type === 'return' && n.itemId === f.item.id).map((n) => ({ ...noteRow(n), lines: named(n.lines) })),
    }));
  });
  const toSaid = { stock: L('back to stock', 'رجع المخزن'), waste: L('waste', 'هالك'), sample: L('kept as a sample', 'اتشال عينة'), decide: L('waiting for Management', 'مستني قرار الإدارة'), kept: L('kept as a ready-made piece', 'اتحفظ منتج جاهز'), wasted: L('waste (Management)', 'هالك (الإدارة)') };
  // A customer return: { itemId, lines: [{ materialId, variantId, qty, to: 'stock'|'waste'|'sample' }], reason?, place? }
  // (W-51; phase 2, W-89: `place`, where it came back to; by default the person's own).
  app.post('/api/admin/warehouse/returns', guard, express.json({ limit: '8kb' }), (req, res) => {
    const b = req.body || {};
    const f = anyItemFor(b.itemId);
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const placeId = actAt(req, db, b.place);
      const r = whControl.cleanReturn(db, f.order, f.item.id, b, { productOf, made: whControl.madeItem(db, f.item) });
      if (r.error) throw fail(req, r.error === 'whReturnNotShipped' ? 409 : 400, r);
      return whControl.applyReturn(db, { order: f.order, item: f.item, ...r, readyFrom: r.made ? readyOf(f.order, f.item) : null, date, at, by: whoName(req), newId: uuid, placeId });
    });
    const said = (l) => n.lines.map((x) => `${lineInfo(x.materialId, x.variantId).name[l]} × ${l === 'ar' ? arNum(x.qty) : x.qty} ${toSaid[x.to][l]}`).join(l === 'ar' ? '، ' : ', ');
    res.locals.summary = L(`Customer return ${n.no}${atSaid(n, 'en')} for order ${n.orderNo}: ${said('en')}`, `مرتجع ${n.no}${atSaid(n, 'ar')} لطلب ${n.orderNo}: ${said('ar')}`);
    res.status(201).json(view(req, { note: { ...noteRow(n), lines: named(n.lines) } }));
  });
  /**
   * W-95 (the owner's correction of 3 Dec 2026, picture docs/blanks-supplies/returns.html): Management's decision on a
   * made piece back from a customer, { keep: true } «احتفظ بيها كمنتج جاهز» (a ready-made stock item at its full cost)
   * or { keep: false } «هالك» (5400). Management only (not in src/roles.js ROUTES: «owner-only»).
   */
  /** W-95: an order item's picture (its first side's preview), for a returned piece. */
  const pictureOf = (itemId) => {
    const f = itemId ? store.findItem(itemId) : null;
    const side = f && Array.isArray(f.item.sides) && f.item.sides[0];
    return f && f.item.designId ? `/files/designs/${f.item.designId}/${(side && side.id) || 'front'}-preview.png` : null;
  };
  const returnRow = (n) => {
    const c = whControl.returnCost(n);
    const f = store.findItem(n.itemId);
    return { ...noteRow(n), lines: named(c.lines.map((l) => ({ materialId: l.materialId, variantId: l.variantId, qty: l.qty, to: l.to, blankCost: l.unitCost, houseCost: l.houseCost || 0, fullCost: l.fullCost }))), cost: c.total,
      ...(n.made ? { made: true } : {}), ...(n.designId ? { designId: n.designId } : {}), ...(n.readyFrom ? { readyFrom: n.readyFrom } : {}), ...(n.productId ? { productId: n.productId } : {}),
      productName: f ? itemName(f.order, f.item) : null, ...(pictureOf(n.itemId) ? { picture: pictureOf(n.itemId) } : {}), ...(n.decided ? { decided: n.decided } : {}) };
  };
  app.post('/api/admin/warehouse/returns/:id/decide', guard, express.json({ limit: '1kb' }), (req, res) => {
    const b = req.body || {};
    if (typeof b.keep !== 'boolean') throw new HttpError(400, 'badRequest');
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const out = store.mutate((db) => {
      const note = (db.stockNotes || []).find((x) => x.id === req.params.id && x.type === 'return');
      if (!note) throw new HttpError(404, 'whReturnGone');
      const r = whControl.decideReturn(db, note, { keep: b.keep, date, at, by: whoName(req), newId: uuid, productOf });
      if (r.error) throw new HttpError(409, r.error);
      return r;
    });
    const n = out.note;
    res.locals.summary = b.keep ? L(`Customer return ${n.no} (order ${n.orderNo}) kept as a ready-made piece: ${out.item.name}`, `مرتجع ${n.no} (طلب ${n.orderNo}) اتحفظ منتج جاهز: ${out.item.name}`)
      : L(`Customer return ${n.no} (order ${n.orderNo}): waste`, `مرتجع ${n.no} (طلب ${n.orderNo}): هالك`);
    res.json(view(req, { note: returnRow(n), ...(out.item ? { item: rowOf(out.item) } : {}) }));
  });
  /** W-95: a kept returned ready-made piece made waste later, at any time (its value to 5400). Management only. */
  app.post('/api/admin/warehouse/items/:id/ready-waste', guard, express.json({ limit: '1kb' }), (req, res) => {
    const cur = itemFor(req.params.id);
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const r = whControl.wasteReady(db, stock.materialOf(db, cur.id), { date, at, by: whoName(req), newId: uuid, why: (req.body || {}).why });
      if (r.error) throw new HttpError(r.error === 'whNotReturned' ? 400 : 409, r.error);
      return r.note;
    });
    res.locals.summary = L(`Returned ready-made piece ${cur.name}: waste (${n.no})`, `منتج جاهز مرتجع ${cur.name}: هالك (${n.no})`);
    res.json(view(req, { note: wasteRow(n) }));
  });

  /**
   * Paid items to be made whose ready-made piece is on our shelf (W-52). Phase 2 (W-89): looked for at the place the
   * order is reserved at first; one at another place says where (`placeId` and `elsewhere`: a transfer first).
   */
  const readyItems = (db, at = null) => {
    const out = [];
    for (const x of openItems()) {
      const from = readyOf(x.order, x.item);
      const place = places.orderPlace(db, x.order);
      if (at && !at.includes(place)) continue;
      const r = from ? whControl.readyFor(db, x.item, from, x.args, place) : null;
      const where = r ? whControl.placeOfNote(r) : null;
      if (r) out.push({ itemId: x.item.id, orderNo: x.order.number, productName: itemName(x.order, x.item), materialId: r.materialId, lines: named(r.lines.map((l) => ({ materialId: r.materialId, variantId: l.variantId, qty: l.qty }))), ...(places.several(db) ? { placeId: where, ...(where !== place ? { elsewhere: true, orderPlace: place } : {}) } : {}) });
    }
    return out;
  };
  app.get('/api/admin/warehouse/ready', guard, (req, res) => {
    const scope = scopeFor(req);
    res.json(view(req, { me: mine(req), where: whereFor(req, scope), items: readyItems(store.db, scope.at) }));
  });
  // A ready-made piece issued for an item «قطعة جاهزة»: { itemId }.
  app.post('/api/admin/warehouse/ready', guard, express.json({ limit: '1kb' }), (req, res) => {
    const f = openItemFor((req.body || {}).itemId);
    if (f.item.status !== 'queued' && f.item.status !== 'printing') throw new HttpError(409, 'whIssued');
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const r = store.mutate((db) => {
      // (Phase 2: from the place the order is reserved at, by someone who works there.)
      const placeId = places.orderPlace(db, f.order);
      worksHere(req, db, placeId);
      const x = whControl.useReady(db, { order: f.order, item: f.item, readyFrom: readyOf(f.order, f.item), args: useArgsOf(f.order, f.item), date, at, by: whoName(req), newId: uuid, placeId });
      if (x.error === 'whReadyElsewhere') throw new HttpError(409, x.error, { place: places.nameOf(db, x.placeId, i18n.langOf(req)) });
      if (x.error) throw new HttpError(409, x.error);
      return x;
    });
    res.locals.summary = L(`Ready-made piece ${r.note.no} for order ${f.order.number}: ${linesSaid(r.note.lines, 'en')}`, `قطعة جاهزة ${r.note.no} لطلب ${f.order.number}: ${linesSaid(r.note.lines, 'ar')}`);
    res.status(201).json(view(req, { note: { ...noteRow(r.note), lines: named(r.note.lines) } }));
  });

  // Management's «الموافقات» for the warehouse: workshops' gaps, count differences and waste waiting (W-53).
  app.get('/api/admin/warehouse/approvals', guard, (req, res) => {
    const db = store.db;
    res.json(view(req, {
      gaps: whHouse.waitingGaps(db).map((n) => ({ ...backRow(n), lines: named(n.lines) })),
      // (Picture ni-w4a: gaps booked to their printer or workshop by default, not waiting: Management may change them.)
      charged: chargedGaps(db).map((n) => ({ ...backRow(n), lines: named(n.lines) })),
      // (Phase 2, stage 2: transfers counted with a gap; one decision, our waste: W-90 point 9.)
      transfers: trans.waitingGaps(db).map(trRow),
      counts: whControl.waitingCounts(db).map((n) => countRow(n, req)),
      waste: whControl.waitingWaste(db).map(wasteRow),
      // (W-95: made pieces back from customers, waiting for «احتفظ بيها كمنتج جاهز» or «هالك».)
      returns: whControl.waitingReturns(db).map(returnRow),
    }));
  });

  // ---------- Stage 5: QR labels and scanning; stage 6: reports ----------
  const many = (v) => (Array.isArray(v) ? v : v === undefined || v === '' ? [] : [v]).map(String);
  const langOf = (req) => (req.query.lang === 'en' ? 'en' : 'ar');
  // Labels to print: ?materialId=…(&materialId=…)&variantId=…&copies=, or ?noteId= (a receipt note: one per piece).
  // (Phase 2, stage 5: the shelf on a label is the place's it is printed for: the place shown, else the person's first
  // place, else the production place. The rest of the label is the same in every place.)
  const labelPlace = (req) => {
    const sc = scopeFor(req);
    return sc.at.length === 1 ? sc.at[0] : (places.scopeOf(store.db, req.adminWho) || [places.production(store.db)])[0];
  };
  app.get('/api/admin/warehouse/labels', guard, (req, res) => {
    const vids = many(req.query.variantId);
    const r = whLabels.labelsFor(store.db, productOf, { materialIds: many(req.query.materialId), variantIds: vids.length ? vids : null, noteId: req.query.noteId ? String(req.query.noteId) : null, copies: req.query.copies, lang: langOf(req), designOf, placeId: labelPlace(req) });
    if (r.error) throw new HttpError(r.error === 'whLabelsEmpty' ? 400 : 404, r.error);
    res.json({ labels: r.labels });
  });
  // A scan, or a code or a name typed: ?q=. #231: { matches (20 at most), total (how many matched), more (left out) }.
  app.get('/api/admin/warehouse/scan', guard, (req, res) => {
    const r = whLabels.search(store.db, productOf, String(req.query.q || '').slice(0, 300), langOf(req), { designOf, placeId: labelPlace(req) });
    res.json({ matches: r.matches, total: r.total, more: Math.max(0, r.total - r.matches.length) });
  });
  const period = (req) => {
    const p = whReports.periodOf(req.query);
    if (p.error) throw new HttpError(400, p.error);
    return p;
  };
  // (Phase 2, stage 5, pictures pl-6a and pl-6b: every report follows the place switcher; «كل الأماكن» by default for
  // Management and Finance, a storekeeper's own places for him (W-89, W-90 point 12).)
  const repWhere = (req) => { const sc = scopeFor(req); return { scope: sc, at: sc.at, several: places.several(store.db) }; };
  app.get('/api/admin/warehouse/reports/value', guard, (req, res) => {
    const w = repWhere(req);
    const r = whReports.stockValue(store.db, productOf, { at: w.at });
    // (`at` was the time of the report; the places shown are `places`.)
    const { at: shownAt, ...rest } = r;
    res.json(view(req, { at: new Date().toISOString(), ...rest, ...(w.several ? { places: shownAt.map((id) => ({ id, name: placeLabel(id) })) } : {}) }));
  });
  app.get('/api/admin/warehouse/reports/moves', guard, (req, res) => {
    const m = itemFor(req.query.materialId);
    const r = whReports.movesOf(store.db, m.id, { ...period(req), at: repWhere(req).at });
    res.json(view(req, { materialId: m.id, name: m.name, unit: m.unit, ...r, moves: r.moves.map((x) => ({ ...x, ...(x.partyId ? { partyName: partyName(x.partyId) } : {}) })) }));
  });
  app.get('/api/admin/warehouse/reports/workshops', guard, (req, res) => {
    const p = period(req);
    res.json(view(req, { ...p, houses: whReports.houseLosses(store.db, { ...p, at: repWhere(req).at }).map((r) => ({ ...r, partyName: partyName(r.partyId) })) }));
  });
  app.get('/api/admin/warehouse/reports/slow', guard, (req, res) => {
    const days = Math.min(365, Math.max(7, Math.floor(Number(req.query.days) || 60)));
    const w = repWhere(req);
    res.json(view(req, { days, lines: whReports.slowLines(store.db, productOf, { days, today: day(new Date().toISOString()), at: w.at }).map((l) => (l.placeId ? { ...l, placeName: placeLabel(l.placeId) } : l)) }));
  });
  app.get('/api/admin/warehouse/reports/count-sheet', guard, (req, res) => {
    const w = repWhere(req);
    const today = day(new Date().toISOString());
    // (A sheet per place shown, each on its own page with the place's name and address; one place: as before.)
    const sheets = w.at.map((p) => {
      const sh = whReports.countSheet(store.db, productOf, { today, placeId: p });
      const pl = places.list(store.db).find((x) => x.id === p);
      return w.several ? { ...sh, placeId: p, name: placeLabel(p), ...(pl && pl.address ? { address: pl.address } : {}) } : sh;
    });
    res.json({ ...sheets[0], ...(w.several ? { sheets } : {}) });
  });

  // ---------- Photos on a note: the spoiled pieces of a return from a workshop (stage 3), a waste note (stage 4), what
  // arrived on a receipt note (its screen, picture wh-3) ----------
  const photoDir = (noteId) => path.join(dataDir || '.', 'whphotos', String(noteId).replace(/[^A-Za-z0-9-]/g, '-'));
  const photoNote = (id) => (store.db.stockNotes || []).find((n) => n.id === id) || null;
  app.post('/api/admin/warehouse/notes/:id/photos', guard, express.raw({ type: () => true, limit: '15mb' }), async (req, res, next) => {
    try {
      const cur = photoNote(req.params.id);
      if (!cur) throw new HttpError(404, 'notFound');
      const need = { back: 'wh.workshop', waste: 'wh.waste', receipt: 'wh.receive', transfer: 'wh.receive' }[cur.type];
      if (!need) throw new HttpError(400, 'whPhotoNote');
      if (!perms(req).has(need)) throw new HttpError(403, 'noPermission');
      // (#227: waste once Management approved or rejected it, or a workshop's gap he decided: its photos are closed.)
      // (A gap booked to the printer or workshop by default, picture ni-w4a, is not his decision: photos still go on.)
      const decided = (x) => Boolean((x.type === 'waste' && x.decided) || (x.type === 'back' && whHouse.decidedByMg(x)) || (x.type === 'transfer' && (x.decision || x.status === 'cancelled')));
      if (decided(cur)) throw new HttpError(409, 'whPhotoDecided', { no: cur.no });
      if (!dataDir || !sharp || !Buffer.isBuffer(req.body) || req.body.length < 100) throw new HttpError(400, 'badImage');
      let jpg;
      try {
        jpg = await sharp()(req.body, { limitInputPixels: 60e6 }).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
      } catch (e) { throw new HttpError(400, 'badImage'); }
      const n = store.mutate((db) => {
        const note = (db.stockNotes || []).find((x) => x.id === cur.id);
        if (decided(note)) throw new HttpError(409, 'whPhotoDecided', { no: note.no });
        note.photos ||= [];
        if (note.photos.length >= 6) throw new HttpError(429, 'whTooManyPhotos');
        const k = note.photos.reduce((m, x) => Math.max(m, x.n), 0) + 1;
        fs.mkdirSync(photoDir(note.id), { recursive: true });
        fs.writeFileSync(path.join(photoDir(note.id), `${k}.jpg`), jpg);
        note.photos.push({ n: k, at: new Date().toISOString(), by: whoName(req) });
        return note;
      });
      res.locals.summary = L(`Photo on ${n.no}`, `صورة على ${n.no}`);
      res.status(201).json({ photos: n.photos });
    } catch (e) {
      next(e);
    }
  });
  app.get('/api/admin/warehouse/notes/:id/photos/:n', guard, (req, res) => {
    const note = photoNote(req.params.id);
    const k = Number(req.params.n);
    if (!note || !Number.isInteger(k) || !(note.photos || []).some((x) => x.n === k)) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'private, no-store');
    res.sendFile(path.join(photoDir(note.id), `${k}.jpg`));
  });

  // ---------- Approvals (src/app.js APPROVAL_CHECKS): what waits, and Management's card for it ----------
  const approvalChecks = {
    // The first count by a storekeeper whose «فرق الجرد محتاج موافقة» is ticked waits for Management, with each item's
    // count and what the system had; anyone else's is saved at once.
    'POST /api/admin/warehouse/opening': (req) => {
      const plan = openingPlan(req);
      if (!perms(req).has('wh.countNeedsOk')) return { answer: view(req, doOpening(req)) };
      const rows = plan.items.map((m) => {
        const counted = plan.lines.filter((x) => x.materialId === m.id).reduce((n, x) => n + x.counted, 0);
        const had = stock.stockOf(store.db, m.id, { placeId: wh.MAIN }).qty;
        return { field: { en: m.name, ar: m.name }, value: { en: `counted ${Math.round(counted * 1000) / 1000} (the system had ${had})`, ar: `اتجرد ${arNum(Math.round(counted * 1000) / 1000)} (السيستم كان فيه ${arNum(had)})` } };
      });
      const short = plan.lines.slice(0, 3).map((x) => [x, stock.materialOf(store.db, x.materialId)]);
      return {
        about: L(`${plan.items.length} stock item${plan.items.length === 1 ? '' : 's'}, ${plan.lines.length} line${plan.lines.length === 1 ? '' : 's'} (${short.map(([x, m]) => `${lineName(m, x.variantId, 'en')}: ${x.counted}`).join(', ')}${plan.lines.length > 3 ? '…' : ''})`,
          `${arNum(plan.items.length)} صنف، ${arNum(plan.lines.length)} سطر (${short.map(([x, m]) => `${lineName(m, x.variantId, 'ar')}: ${arNum(x.counted)}`).join('، ')}${plan.lines.length > 3 ? '…' : ''})`),
        changes: rows,
      };
    },
    // Card 22: a receipt note's correction always waits for Management, with each changed line (from → to) and what
    // went wrong; refused here when it can't be done (src/app.js holdForApproval answers the same one sent again).
    [FIX_ACTION]: (req) => {
      const p = fixPlan(req, store.db, { already: true });
      const changes = p.lines.filter((x) => Math.abs(x.qty - x.was) > 1e-9).map((x) => ({
        field: L(fixLineName(x, 'en'), fixLineName(x, 'ar')), from: L(String(x.was), arNum(x.was)), value: L(String(x.qty), arNum(x.qty)),
      }));
      changes.push({ field: L('What went wrong', 'الغلط'), value: L(p.why, p.why) });
      return { about: fixAbout(p.n), changes };
    },
  };

  /** What waits for Management's decision in «الموافقات» (count differences, workshop gaps, waste): one each. */
  const waitingDecisions = () => {
    const db = store.db;
    // (With the transfers waiting too, as «الموافقات» itself counts them: the badge read ٦, then ٧ once opened. #282 F20.)
    return whControl.waitingCounts(db).length + whControl.waitingWaste(db).length + whHouse.waitingGaps(db).length + whControl.returnsWaiting(db) + trans.waitingGaps(db).length;
  };
  // (Card 25 and card 6, #288: for the main chat's «استلمناها», checks, lists, counts and «اليوم»; see each above.)
  return { approvalChecks, view, waitingMap, waitingDecisions, handOverForSend, noSlipOf, noSlipAll, todayCounts, countFirst, countWait, countWaits, countGaps };
}

module.exports = { mount, WORDS, QTY_KEYS, MONEY_KEYS, strip };
