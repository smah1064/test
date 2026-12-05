/*
 * «المخزن», no printing in house: a job done with no slip «خلصت» من غير إيصال (picture 2, ni-w2, proposal 7; approved
 * by Management on 3 Dec 2026, #202): the words of js/admin-warehouse-noslip.js. [en, ar]. The words every part shares
 * are in js/i18n-admin-warehouse.js.
 *
 * «المطبعة/الورشة» (plural «المطابع والورش») / "printer or workshop" for everyone who makes the work, never a
 * supplier; «الخامة» here is the blanks only. English quotes with “…”, Arabic with «…»; in Arabic a number is never
 * next to «·». Counted words: .one / .two / .few (3–10) / .many (11 or more).
 */
Object.assign(window.POD_STRINGS, {
  'wh.ns.flag': ['Handed to the printer or workshop with no slip', 'اتسلّم للمطبعة/الورشة من غير إيصال'],
  'wh.ns.sub': ['The piece came back good and was marked done, and it had no hand-over slip', 'القطعة رجعت سليمة واتعلّم عليها «خلصت»، ومكانش ليها إيصال تسليم'],
  // (The home's «مطلوب النهارده».)
  'wh.ns.todo.one': ['1 piece handed to a printer or workshop with no slip', 'قطعة واحدة اتسلّمت للمطبعة/الورشة من غير إيصال'],
  'wh.ns.todo.two': ['2 pieces handed to a printer or workshop with no slip', 'قطعتين اتسلّموا للمطبعة/الورشة من غير إيصال'],
  'wh.ns.todo.few': ['{n} pieces handed to a printer or workshop with no slip', '{n} قطع اتسلّموا للمطبعة/الورشة من غير إيصال'],
  'wh.ns.todo.many': ['{n} pieces handed to a printer or workshop with no slip', '{n} قطعة اتسلّموا للمطبعة/الورشة من غير إيصال'],
  'wh.ns.todoSub': ['Taken from {place}’s shelf when they were marked “Good ✓”. Confirm them or put them right.', 'اتاخدوا من رف {place} لما اتعلّموا «سليمة ✓». أكّدهم أو صحّحهم.'],
  'wh.ns.todoSubOne': ['Taken from {place}’s shelf when it was marked “Good ✓”. Confirm it or put it right.', 'اتاخدت من رف {place} لما اتعلّمت «سليمة ✓». أكّدها أو صحّحها.'],
  'wh.ns.todoSubOurs': ['Taken from our shelves when they were marked “Good ✓”. Confirm them or put them right.', 'اتاخدوا من رفوفنا لما اتعلّموا «سليمة ✓». أكّدهم أو صحّحهم.'],
  'wh.ns.review': ['Review them', 'راجعهم'],
  'wh.ns.reviewOne': ['Review it', 'راجعها'],
  // (Each job on the card.)
  'wh.ns.at': ['At {house}: sent {day} with no slip', 'عند {house}: اتبعت {day} من غير إيصال'],
  'wh.ns.atNoDay': ['At {house}: sent with no slip', 'عند {house}: اتبعت من غير إيصال'],
  'wh.ns.aHouse': ['the printer or workshop', 'المطبعة/الورشة'],
  'wh.ns.backGood': ['Back good {when}', 'رجعت سليمة {when}'],
  'wh.ns.marked': ['marked by {who}', 'علّمها {who}'],
  'wh.ns.took': ['Taken from {place}’s shelf', 'اتاخدوا من رف {place}'],
  'wh.ns.tookOne': ['Taken from {place}’s shelf', 'اتاخد من رف {place}'],
  'wh.ns.confirm': ['Confirm: make the slip after the fact', 'أكّد: اعمل الإيصال بعد كده'],
  'wh.ns.no': ['Not from our shelf', 'مش من رفنا'],
  'wh.ns.keeper': ['Whoever hands over to printers & workshops here confirms it.', 'اللي بيسلّم للمطابع والورش هنا هيأكّدها.'],
  // (The card's rules.)
  'wh.ns.rule.stopB': ['Nothing stops:', 'مفيش حاجة بتقف:'],
  'wh.ns.rule.stop': ['the job is done and the order goes on. Its blanks were taken from the sending place’s shelf, as when a piece is done with no note.', 'الشغلانة خلصت والطلب ماشي. الخامة السادة اتاخدت من رف مكان التسليم، زي ما بتتاخد لما قطعة تخلص من غير إذن.'],
  'wh.ns.rule.confirmB': ['“Confirm”', '«أكّد»'],
  'wh.ns.rule.confirm': ['makes the slip after the fact (marked “after the hand-over”) in your name; nothing moves again.', 'بيعمل إيصال بعد كده (عليه «بعد التسليم») باسمك، من غير ما حاجة تتحرك تاني.'],
  'wh.ns.rule.notOursB': ['“Not from our shelf”', '«مش من رفنا»'],
  'wh.ns.rule.notOurs': ['puts the pieces back: e.g. the printer or workshop used its own, or they went from another place (you pick it).', 'بيرجّع القطع للرف: مثلًا المطبعة/الورشة استعملت خامتها السادة، أو اتسلّموا من مكان تاني (بتختاره).'],
  'wh.ns.rule.notOursOne': ['puts the pieces back on the shelf: e.g. the printer or workshop used its own.', 'بيرجّع القطع للرف: مثلًا المطبعة/الورشة استعملت خامتها السادة.'],
  // («مش من رفنا»: the small choice.)
  'wh.ns.why': ['Where did its blanks come from?', 'الخامة السادة جات منين؟'],
  'wh.ns.whyHouse': ['The printer or workshop used its own blanks', 'المطبعة/الورشة استعملت خامتها السادة'],
  'wh.ns.whyHouseSub': ['The pieces go back on {place}’s shelf.', 'القطع ترجع رف {place}.'],
  'wh.ns.whyOther': ['They went from another of our places', 'راحت من مكان تاني من أماكننا'],
  'wh.ns.whyOtherSub': ['Back on {place}’s shelf and taken from the place you pick, with its slip after the fact from there.', 'ترجع رف {place} وتتاخد من المكان اللي هتختاره، وإيصالها بعد التسليم يتعمل من هناك.'],
  'wh.ns.pick': ['Which place?', 'أنهي مكان؟'],
  'wh.ns.pickFirst': ['Pick the place they went from.', 'اختار المكان اللي راحت منه.'],
  'wh.ns.go': ['Put it right', 'صحّحها'],
  'wh.ns.cancel': ['Cancel', 'إلغاء'],
  // (What happened.)
  'wh.ns.made': ['Slip {no} made after the fact. Nothing moved.', 'اتعمل إيصال {no} بعد التسليم. ولا حاجة اتحركت.'],
  'wh.ns.putBack': ['The pieces are back on the shelf.', 'القطع رجعت الرف.'],
  'wh.ns.moved': ['Taken from {place} instead, on slip {no} after the fact.', 'اتاخدت من {place} بدالها، على إيصال {no} بعد التسليم.'],
  // (A stock item's moves.)
  'wh.ns.tag': ['No slip', 'من غير إيصال'],
  'wh.ns.after': ['After the hand-over', 'بعد التسليم'],
  'wh.ns.for': ['for', 'لـ'],
  'wh.ns.atHouse': ['At {house}', 'عند {house}'],
  // (The order's card, in «كل الطلبات».)
  'wh.ns.orderSub': ['The storekeeper will confirm it', 'أمين المخزن هيأكّدها'],
});
