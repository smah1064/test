'use strict';
// Picture 2: done with no slip (plan §3.2 point 1). A job sent with no hand-over slip and marked «سليمة ✓» when it came
// back: its blanks are taken from the sending place's shelf as a fallback (never a block, W-21), flagged
// «اتسلّم للمطبعة/الورشة من غير إيصال» on the home's to-dos, in a list to confirm or put right, and on the item.
// Mahmoud Hassan, Main's storekeeper. POD-1401 (black S ×2, Al Nour, sent 15 Dec with no slip, back good today 10:10,
// marked by Ahmed Fawzy) and POD-1404 (white mug ×1, Al Nour, back good yesterday 17:40).
const b = require('./base');

const { T, n, tag, noteNo, code, ico, btn, row, rule, card, table, sep, prop, isNew, NM, SKU, PLACES } = b;
const r = (icon, html, cls = '') => rule(icon, html, `ni-r ${cls}`.trim());
const go = (label, cls = '') => `<div class="wacts"><button type="button" class="btn btn-sm ${cls}">${label}</button></div>`;
const FLAG = () => T('اتسلّم للمطبعة/الورشة من غير إيصال', 'Handed to the printer or workshop with no slip');

function todo() {
  return card(T('مطلوب النهارده', 'To do today'), `<div class="wrows">
      <div class="ni-hlrow">${row(ico('⚠️', 'red'), `${T('٣ قطع اتسلّموا للمطبعة/الورشة من غير إيصال', '3 pieces handed to a printer or workshop with no slip')}${isNew()}${prop(7)}`, T('اتاخدوا من رف الرئيسي لما اتعلّموا «سليمة ✓». أكّدهم أو صحّحهم.', 'Taken from Main’s shelf when they were marked “Good ✓”. Confirm them or put them right.'), go(T('راجعهم', 'Review them'), 'btn-dark'))}</div>
      ${row(ico('↩️', 'blue'), `${T('رجع من مطبعة النور', 'Back from Al Nour print shop')} ${noteNo('WS-0019')}`, T(`${code('POD-1316')}: ٢٠ تيشيرت أبيض · عِد اللي رجع: سليم، بايظ، ناقص`, `${code('POD-1316')}: 20 white T-shirts · count what came back: good, spoiled, missing`), go(T('عِد', 'Count')))}
      ${row(ico('🔍', 'green'), T('جرد الأسبوع: ٥ أصناف اختارهم النظام', "This week's spot check: 5 items picked by the system"), T('جرد أعمى: مش هتشوف الرقم المتوقع · محمود حسن', "Blind: you won't see the expected number · Mahmoud Hassan"), go(T('ابدأ الجرد', 'Start counting')))}
    </div>`, { sub: T('الخميس ١٧ ديسمبر', 'Thursday 17 December') });
}

function list() {
  const item = (ord, what, where, when, took) => `<div class="ni-ns">
      <div class="ni-ns-h"><b>${code(ord)}${sep()}${what}</b>${tag(FLAG(), 'amber')}</div>
      <p class="muted small">${where}<br>${when}</p>
      <p class="ni-ns-took">📦 ${took}</p>
      <div class="wacts">${btn(T('أكّد: اعمل الإيصال بعد كده', 'Confirm: make the slip after the fact'), 'btn-dark')}${btn(T('مش من رفنا', 'Not from our shelf'))}</div>
    </div>`;
  return card(`${FLAG()}${isNew()}`, `
    ${item('POD-1401', T('تيشيرت أسود S × ٢', 'Black S T-shirt × 2'), T(`عند ${NM.nour()}: اتبعتت ١٥ ديسمبر من غير إيصال`, `At ${NM.nour()}: sent 15 Dec with no slip`), T('رجعت سليمة النهارده ١٠:١٠ · علّمها أحمد فوزي', 'Back good today 10:10 · marked by Ahmed Fawzy'), T(`اتاخدوا من رف الرئيسي ⭐: أسود S ١٤ ← <b>١٢</b>`, `Taken from Main’s shelf ⭐: black S 14 → <b>12</b>`))}
    ${item('POD-1404', T('مج سيراميك أبيض × ١', 'White ceramic mug × 1'), T(`عند ${NM.nour()}: اتبعت ١٤ ديسمبر من غير إيصال`, `At ${NM.nour()}: sent 14 Dec with no slip`), T('رجع سليم امبارح ١٧:٤٠ · علّمه أحمد فوزي', 'Back good yesterday 17:40 · marked by Ahmed Fawzy'), T('اتاخد من رف الرئيسي ⭐', 'Taken from Main’s shelf ⭐'))}
    ${r('ⓘ', T('<b>مفيش حاجة بتقف:</b> الشغلانة خلصت والطلب ماشي. الخامة اتاخدت من رف مكان التسليم، زي ما بتتاخد النهارده لما قطعة تخلص من غير إذن.', '<b>Nothing stops:</b> the job is done and the order goes on. Its blanks were taken from the sending place’s shelf, as they are today when a piece is done with no note.'))}
    ${r('✓', T('<b>«أكّد»</b> بيعمل إيصال بعد كده (عليه «بعد التسليم») باسمك، من غير ما حاجة تتحرك تاني.', '<b>“Confirm”</b> makes the slip after the fact (marked “after the hand-over”) in your name; nothing moves again.'), 'ok')}
    ${r('↩️', T('<b>«مش من رفنا»</b> بيرجّع القطع للرف: مثلًا المطبعة/الورشة استعملت خامتها، أو اتسلّموا من مكان تاني (بتختاره).', '<b>“Not from our shelf”</b> puts the pieces back: e.g. the printer or workshop used its own, or they went from another place (you pick it).'))}`,
  { sub: T('القطعة رجعت سليمة واتعلّم عليها «خلصت»، ومكانش ليها إيصال تسليم', 'The piece came back good and was marked done, and it had no hand-over slip') });
}

function onItem() {
  const moves = table([[T('الإذن', 'Note')], [T('إيه', 'What')], [T('المكان', 'Place')], [T('مين', 'By')], [T('إمتى', 'When')], [T('الكمية', 'Qty'), 'n']], [
    { cls: 'flag', cells: [`<span class="muted">—</span> ${tag(T('من غير إيصال', 'No slip'), 'amber')}`, `${T('أسود S × ٢ لـ', 'Black S × 2 for')} ${code('POD-1401')}<small>${T(`عند ${NM.nour()} · ${FLAG()}`, `At ${NM.nour()} · ${FLAG()}`)}</small>`, b.placeTag('main'), NM.ahmed(), T('النهارده ١٠:١٠', 'Today 10:10'), `<span class="n"><bdi class="l">−${n(2)}</bdi></span>`] },
    { cells: [`${noteNo('WS-0024')} ${tag(T('تسليم للمطبعة/الورشة', 'To printer or workshop'), 'blue')}`, `${T('أسود M × ٥ لـ', 'Black M × 5 for')} ${code('POD-1409')}<small>${T(`لسه بتوعنا عند ${NM.nour()}`, `Still ours at ${NM.nour()}`)}</small>`, b.placeTag('main'), NM.ahmed(), T('النهارده ١١:٣٠', 'Today 11:30'), `<span class="n"><bdi class="l">⇄ ${n(5)}</bdi></span>`] },
  ]);
  const orderLine = `<div class="ni-ord">
      <p class="ni-ord-h"><b>${code('POD-1401')}</b>${sep()}${T('تيشيرت كلاسيك، أسود S × ٢', 'Classic T-shirt, black S × 2')} <span class="pill done">${T('جاهز، وبنغلّفه', 'Ready, packing')}</span></p>
      <p class="muted small">${T(`اتعمل عند ${NM.nour()} · رجع سليم النهارده`, `Made at ${NM.nour()} · back good today`)}</p>
      <div class="whm wh-oline"><div class="wline">${tag(`⚠ ${FLAG()}`, 'amber')} <span>${T('أمين المخزن هيأكّد', 'The storekeeper will confirm')}</span></div></div>
    </div>`;
  return `<div class="g2 ni-mt">
      ${card(T('وعلى الصنف', 'And on the stock item'), moves, { sub: `${NM.tee()} · ${T('حركاته', 'its moves')}` })}
      ${card(T('وعلى الطلب', 'And on the order'), orderLine, { sub: T('كارت القطعة في الطلب (للتشغيل والإدارة)', 'The piece in its order (Operations and Management)') })}
    </div>`;
}

function home() {
  return b.page({
    on: 'home', at: 'main', who: 'keeper1', badges: { ws: 2, out: 4, count: 1, buy: 3 },
    lead: T('كل اللي في المخزن الرئيسي: اللي دخل واللي خرج ولمين، واللي اتسلّم للمطابع والورش ولسه ما رجعش.', 'Everything in Main warehouse: what came in, what went out and to whom, and what was handed to printers & workshops and is not back yet.'),
    body: `<div class="g2">${todo()}${list()}</div>${onItem()}`,
  });
}

const CSS = `
.whm .ni-hlrow .wrow{background:#fdf3f2}
.whm .ni-ns{border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px;background:#fff}
.whm .ni-ns-h{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin-bottom:4px}
.whm .ni-ns-h b{font-size:15px}
.whm .ni-ns p{margin:0 0 6px;line-height:1.7}
.whm .ni-ns-took{font-size:13.5px}
.whm .ni-ns .wacts .btn{min-height:44px}
.whm .ni-ns+.rule{margin-top:4px}
.whm .rule.ni-r{margin-bottom:8px}
.whm .ni-ord{border:1px solid var(--line);border-radius:12px;padding:12px}
.whm .ni-ord p{margin:0 0 6px;line-height:1.7}
.whm .ni-ord-h{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}
.whm .pill.done{background:#dcf3e4;color:#0f5c2e}
.whm .ni-ns .tg,.whm .ni-ord .tg{white-space:normal;max-width:100%;box-sizing:border-box}
@media (max-width:700px){
 .whm .ni-ns .wacts .btn{flex:1 1 auto}
}`;

module.exports = {
  SCREENS: [{ n: '2', id: 'noslip', html: () => home() }],
  CSS,
};
