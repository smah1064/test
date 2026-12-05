// Designer H (#337): words for the queue row (r13) and the check card (r15-r18), word for word from ux-spec.md section 5.
// Templates with {x}; the frames' scripts fill them in the page, digits through POD.num (Arabic digits in Arabic).
const W = {
  ar: {
    row: 'يتعاد: {list} من {of}',
    check: 'إعادة: افحص القطعة دي بس',
    why: 'السبب: {reason}',
    paysHouse: 'على حساب {house}', paysUs: 'علينا إحنا',
    srcCustomer: 'بعد مشكلة من العميل', srcCheck: 'بعد الفحص',
    nth: 'إعادة رقم {n}', ofTotal: 'من أصل {pieces}', rest: 'سليم {done} من {all}، والباقي بيتعاد',
    pieces: '{n} قطعة', line: 'أسود M ×{n}',
  },
  en: {
    row: 'To redo: {list} of {of}',
    check: 'Remake: check this piece only',
    why: 'Why: {reason}',
    paysHouse: "At {house}'s cost", paysUs: 'At our cost',
    srcCustomer: 'After a customer problem', srcCheck: 'After the check',
    nth: 'Remake no. {n}', ofTotal: 'Of {pieces} in all', rest: '{done} of {all} fine; the rest being made again',
    pieces: '{n} pieces', line: 'Black M ×{n}',
  },
};
module.exports = { W };
