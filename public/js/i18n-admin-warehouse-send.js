/*
 * The send panel's «الخامة اللي رايحة معاها» / “The blanks going with it” (no printing in house: picture ni-w1a,
 * approved by Management on 3 Dec 2026, #202): the words of js/admin-warehouse-send.js. [en, ar]. The words every part
 * shares are in js/i18n-admin-warehouse.js, the slip's in js/i18n-admin-warehouse-ws.js.
 *
 * «المطابع والورش» / "printers & workshops" for everyone who makes the work; «الخامة» here is the blanks only (W-94).
 * English quotes with “…”, Arabic with «…»; in Arabic a number or a date is never next to «·».
 */
Object.assign(window.POD_STRINGS, {
  'wh.sd.title': ['The blanks going with it', 'الخامة اللي رايحة معاها'],
  'wh.sd.tick': ['Hand the blanks over with the send, on one slip', 'سلّم الخامة مع الإرسال، على إيصال واحد'],
  'wh.sd.from': ['From', 'من'],
  'wh.sd.sending': ['the sending place', 'مكان التسليم'],
  'wh.sd.by': ['Handed over by', 'بيسلّم'],
  'wh.sd.col.blank': ['Blank', 'الخامة'],
  'wh.sd.col.need': ['Needed', 'محتاجين'],
  'wh.sd.col.at': ['At {place}', 'في {place}'],
  'wh.sd.col.on': ['On the slip', 'على الإيصال'],
  'wh.sd.onShelf': ['{n} on the shelf', 'على الرف {n}'],
  'wh.sd.reserved': ['{n} of them reserved for it', '{n} منهم محجوزين ليه'],
  'wh.sd.short': ['{n} short', 'ناقص {n}'],
  'wh.sd.over': ['More than the shelf', 'أكتر من الرف'],
  'wh.sd.shortAt': ['{name} is {n} short at {place}', '{name} ناقص {n} في {place}'],
  'wh.sd.hasThere': ['{place} has {n}', 'فيه {n} في {place}'],
  'wh.sd.noStop': ['Sending doesn’t wait: the job goes now, and this slip carries what is here. The rest can be transferred from “Warehouse”.', 'الإرسال مش بيستنى: الشغلانة بتتبعت دلوقتي، والإيصال ده فيه اللي هنا بس. والباقي ممكن يتحوّل من «المخزن».'],
  'wh.sd.oneSlip': ['One hand-over slip to {house}: {pieces}, with no prices.', 'إيصال تسليم واحد لـ{house}: {pieces}، من غير أسعار.'],
  'wh.sd.oneSlipNoQty': ['One hand-over slip to {house}, with no prices.', 'إيصال تسليم واحد لـ{house}، من غير أسعار.'],
  'wh.sd.oneSlipNoHouse': ['One hand-over slip to the printer or workshop you choose, with no prices.', 'إيصال تسليم واحد للمطبعة/الورشة اللي هتختارها، من غير أسعار.'],
  'wh.sd.off': ['Not handed over with the send: the storekeeper hands them over from “Warehouse” → “Workshops”.', 'مش هتتسلّم مع الإرسال: أمين المخزن يسلّمها من «المخزن» ← «الورش».'],
  'wh.sd.loading': ['Looking at what goes with it…', 'بنشوف إيه اللي رايح معاها…'],
  'wh.sd.nothing': ['Nothing from our stock goes with this job: the printer or workshop brings the blank, or it is already with them.', 'مفيش حاجة من مخزننا رايحة مع الشغلانة دي: المطبعة/الورشة بتجيب الخامة، أو الخامة عندهم أصلًا.'],
  'wh.sd.issued': ['Its blanks were already issued: nothing goes on a slip.', 'خامتها اتصرفت قبل كده: مفيش حاجة تتحط على إيصال.'],
  'wh.sd.made': ['Hand-over slip {no} made with the send: {pieces} to {house}.', 'اتعمل إيصال التسليم {no} مع الإرسال: {pieces} لـ{house}.'],
  'wh.sd.madeNoQty': ['Hand-over slip {no} made with the send, to {house}.', 'اتعمل إيصال التسليم {no} مع الإرسال لـ{house}.'],
  'wh.sd.notMade': ['Sent, but the slip wasn’t made: {why} Make it from “Warehouse” → “Workshops”.', 'اتبعت، بس الإيصال ما اتعملش: {why} اعمله من «المخزن» ← «الورش».'],
  'wh.sd.sendAnd': ['Send and hand over the blanks ({pieces})', 'إرسال وتسليم الخامة ({pieces})'],
  'wh.sd.sendAndNoQty': ['Send and hand over the blanks', 'إرسال وتسليم الخامة'],
  // Stage 2 (proposals 4 and 15, pictures 1a/1b): a slip that waits for the place's storekeeper to hand it over.
  'wh.sd.tickKeeper': ['Send the blanks’ slip with it, for {place}’s storekeeper to hand over', 'ابعت إيصال الخامة مع الإرسال، وأمين {place} يسلّمه'],
  'wh.sd.keeperOf': ['{place}’s storekeeper', 'أمين {place}'],
  'wh.sd.waitsFor': ['It waits for {who} to hand it over.', 'مستني {who} يسلّمه.'],
  'wh.sd.noStopCover': ['Sending doesn’t wait: the job goes now, and this slip carries what {place} has.', 'الإرسال مش بيستنى: الشغلانة بتتبعت دلوقتي، والإيصال ده فيه اللي في {place} بس.'],
  'wh.sd.coverThere': ['{place} hands them to the printer or workshop', '{place} تسلّمهم للمطبعة/الورشة'],
  'wh.sd.coverThereSub': ['A slip of its own for the {n}: it shows under “To do today” for {who}.', 'إيصال لوحده للـ{n}: بيظهر في «مطلوب النهارده» عند {who}.'],
  'wh.sd.coverStock': ['Transfer them to {here} first', 'تحويل لـ{here} الأول'],
  'wh.sd.coverStockSub': ['A transfer from {place}; once they arrive, {here} hands them over on another slip.', 'تحويل من {place}؛ لما يوصلوا، {here} يسلّمهم على إيصال تاني.'],
  'wh.sd.madeWait': ['Hand-over slip {no} made with the send: {pieces} to {house} from {place}, waiting for {who} to hand them over.', 'اتعمل إيصال التسليم {no} مع الإرسال: {pieces} لـ{house} من {place}، مستني {who} يسلّمهم.'],
  'wh.sd.madeWaitNoQty': ['Hand-over slip {no} made with the send, to {house} from {place}, waiting for {who} to hand it over.', 'اتعمل إيصال التسليم {no} مع الإرسال لـ{house} من {place}، مستني {who} يسلّمه.'],
  'wh.sd.sendAndAsk': ['Send, with the blanks’ slip ({pieces})', 'إرسال مع إيصال الخامة ({pieces})'],
  'wh.sd.sendAndAskNoQty': ['Send, with the blanks’ slip', 'إرسال مع إيصال الخامة'],
  'wh.sd.badQty': ['Write a number for “{name}” on the slip.', 'اكتب رقم لـ«{name}» على الإيصال.'],
});
