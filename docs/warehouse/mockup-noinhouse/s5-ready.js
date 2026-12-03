'use strict';
// Picture 5: ready-made pieces as a stock job (plan §3.2 point 6; W-12, W-52). Nothing is printed in house, so a
// ready-made piece is made by a printer or workshop as a job of its own: a hand-over slip not tied to an order, and the
// finished pieces come back into our stock.
//  The ready item «مج «أحسن أب في الدنيا» (جاهز)» (R-MUG-DAD): 3 on Main's shelf after POD-1413 (picture 3), warning
//  level 10. Management starts a stock job of 24 from its page: Al Nour print shop at EGP 22 a print (528); 24 white mugs
//  from Main ⭐ (48 → 24, warning level 10) on slip WS-0026, handed over by Mahmoud Hassan; due back Mon 21 Dec. When they
//  come back good: 24 ready pieces onto Main's shelf (3 → 27) at 36 + 22 = EGP 58 each (1,392).
const b = require('./base');

const { T, n, egp, tag, mgTag, noteNo, code, ico, btn, row, rule, card, table, sep, prop, isNew, field, selv, NM, SKU, PLACES, star } = b;
const r = (icon, html, cls = '') => rule(icon, html, `ni-r ${cls}`.trim());
const mugThumb = () => ico('☕', 'blue');

/** Where it starts: the ready item's page, «قرب يخلص», with its new button. */
function start() {
  return card(T('من صفحة الصنف الجاهز', 'From the ready item’s page'), `<div class="wrows">
      ${row(mugThumb(), `${NM.ready()}`, `${code('R-MUG-DAD')}${sep()}${T('على رف الرئيسي ٣، وحد التنبيه ١٠', '3 on Main’s shelf, warning level 10')}`, `<div class="q">${tag(T('قرب يخلص', 'Running low'), 'amber')}</div>`)}
    </div>
    <div class="wacts ni-start">${btn(`📷 ${T('امسح', 'Scan')}`)}${btn(T('اطبع ملصقات', 'Print labels'))}<button type="button" class="btn btn-sm btn-dark ni-hl">🏭 ${T('اعمل منه للمخزون', 'Make more for stock')}</button></div>`,
  { sub: T('القطع الجاهزة بتتعمل عند المطابع والورش زي أي شغل، بس من غير طلب عميل', 'Ready-made pieces are made at printers & workshops like any job, only with no customer order') });
}

/** The stock job's form: the ready item, how many, the printer or workshop, the blanks from the sending place, the due day. */
function form() {
  const house = (on, name, tags, price) => `<div class="${on ? 'on' : ''}"><b>${name} ${tags}</b>${T(`${egp(price)} للطبعة${sep()}${egp(price * 24)} للـ ٢٤`, `${egp(price)} a print${sep()}${egp(price * 24)} for 24`)} ${mgTag()}</div>`;
  const blanks = table([[T('الخامة', 'Blank')], [T('محتاجين', 'Needed'), 'n'], [T('في الرئيسي', 'At Main')], [T('على الإيصال', 'On the slip'), 'n']], [
    { cells: [`${NM.mug()}<small>${code(SKU.mug)}</small>`, n(24), `<span class="ni-cell">${T('على الرف ٤٨', '48 on the shelf')}<small>${T('هيبقى ٢٤، والحد ١٠', 'will be 24, warning level 10')}</small></span>`, `<span class="ni-qcell"><b>${n(24)}</b> ${tag('✓', 'green')}</span>`] },
  ], null, 'stack ni-bt');
  return `<div class="wcard ni-mt ni-stock">
    <div class="whead"><h2>🏭 ${T('شغلانة للمخزون', 'A stock job')}${isNew()}${prop(11)}<small>${T('مش لطلب عميل: القطع بترجع على رف مكان التسليم', 'Not for a customer order: the pieces come back to the sending place’s shelf')}</small></h2></div>
    <div class="fg two">
      ${field(T('الصنف الجاهز', 'Ready item'), selv(NM.ready()))}
      ${field(T('العدد', 'How many'), `${n(24)} <span class="muted">${T('قطعة', 'pieces')}</span>`)}
    </div>
    <p class="f ni-lbl2">${T('لمين؟', 'Who makes it?')}</p>
    <div class="choice ni-choice2">
      ${house(true, NM.nour(), `<span class="tg green">${T('الأرخص', 'Cheapest')}</span>`, 22)}
      ${house(false, NM.shorouk(), `<span class="tg amber">${T('بتتأخر أحيانًا', 'Sometimes late')}</span>`, 25)}
    </div>
    <p class="f ni-lbl2">📦 ${T('الخامة اللي رايحة معاها', 'The blanks going with it')}</p>
    <div class="fg two ni-fg">${field(T('من', 'From'), selv(`${PLACES.main.name()} ${star()} · ${T('مكان التسليم', 'the sending place')}`))}${field(T('بيسلّم', 'Handed over by'), `${NM.keeper()} · ${T('أمين المخزن', 'storekeeper')}`, 'dim')}</div>
    ${blanks}
    <div class="fg two ni-fg">
      ${field(T('هتبقى جاهزة يوم (المعاد المتفق عليه)', 'Ready by (the day they agreed)'), T('الإثنين ٢١ ديسمبر ٢٠٢٦', 'Mon 21 Dec 2026'))}
      ${field(T('ملفات التصميم', 'Design files'), `📎 <bdi class="l">best-dad-mug.png</bdi>`, 'dim')}
    </div>
    ${r('💬', T('الإيصال وملفات التصميم بيتبعتوا مع رسالة الواتساب للمطبعة/الورشة، زي إرسال أي شغلانة.', 'The slip and the design files go with the WhatsApp message to the printer or workshop, as with any job.'))}
    <div class="wacts" style="justify-content:flex-end;margin-top:12px">${btn(T('إلغاء', 'Cancel'))}<button type="button" class="btn btn-primary ni-send">📤 ${T(`ابعت لـ${NM.nour()} وسلّم الخامة (٢٤ مج)`, `Send to ${NM.nour()} and hand over the blanks (24 mugs)`)}</button></div>
  </div>`;
}

/** The slip as it prints: no order column, «شغلانة للمخزون». */
function slip() {
  const paper = b.slipPaper({
    no: 'WS-0026', when: T('الخميس ١٧ ديسمبر ٢٠٢٦، ٢:١٠ م', 'Thu 17 Dec 2026, 14:10'), from: 'main', to: NM.nour(), by: NM.keeper(), forStock: true,
    lines: [{ item: NM.mug(), code: SKU.mug, qty: 24, note: T('يتطبع عليه «أحسن أب في الدنيا»', 'To be printed “Best dad ever”') }],
    foot: `<p class="ni-pnote">${T('ميعاد الرجوع: الإثنين ٢١ ديسمبر. المجات دي بتاعتنا لحد ما ترجع مطبوعة لمخزننا. أي قطعة تبوظ أو تنقص عندكم بتتخصم من حسابكم.', 'Due back: Monday 21 Dec. These mugs are ours until they come back printed to our store. Any piece spoiled or lost with you comes off your account.')}</p>`,
  });
  return `<div class="wcard ws-slip"><div class="whead"><h2>${T('إيصال تسليم للمطبعة/الورشة', 'Hand-over slip')}<small>${tag(T('شغلانة للمخزون', 'Stock job'), 'violet')}</small></h2><div class="wacts">${btn(`🖨️ ${T('اطبع', 'Print')}`)}${btn(`💬 ${T('واتساب', 'WhatsApp')}`, 'btn-whatsapp')}</div></div>${paper}</div>`;
}

/** When it comes back: good pieces onto the shelf as ready-made stock, at blank + print. */
function back() {
  return card(`↩️ ${T('لما ترجع', 'When it comes back')}${isNew()}`, `<div class="wrows">
      ${row(ico('✓', 'green'), T(`«رجعت ← سليمة ✓» ${n(24)}`, `“It came back → Good ✓” ${n(24)}`), T(`بتدخل رف الرئيسي ⭐ قطع جاهزة: ${code('R-MUG-DAD')} ٣ ← <b>٢٧</b>`, `Onto Main’s shelf ⭐ as ready-made pieces: ${code('R-MUG-DAD')} 3 → <b>27</b>`), `<div class="q"><b>+${n(24)}</b></div>`)}
      ${row(ico('🧮', 'blue'), T('تكلفة القطعة الجاهزة: الخامة + سعر المطبعة/الورشة', 'A ready piece’s cost: the blank + the printer’s price'), T(`${egp(36)} + ${egp(22)} = <b>${egp(58)}</b>${sep()}٢٤ قطعة = ${egp(1392)}`, `${egp(36)} + ${egp(22)} = <b>${egp(58)}</b>${sep()}24 pieces = ${egp(1392)}`), `<div class="q">${mgTag()}</div>`)}
      ${row(ico('⚠️', 'amber'), T('اللي يرجع بايظ أو ناقص', 'Anything back spoiled or missing'), T('على المطبعة/الورشة زي أي شغلانة (صورة ٤)، والسليم بس اللي بيدخل الرف.', 'Charged to the printer or workshop as with any job (picture 4); only the good pieces go onto the shelf.'))}
      ${row(ico('📦', ''), T('بعد كده', 'After that'), T('بتتصرف للتغليف مع الطلبات من «صرف» (صورة ٣)، زي أي قطعة جاهزة.', 'Issued to packing with the orders from “Issue” (picture 3), as any ready-made piece.'))}
    </div>
    ${r('ⓘ', `${T(`المطبعة/الورشة ليها ${egp(528)} على الشغلانة دي، بتتسجل لما الشغل يرجع زي أي شغلانة.`, `The printer or workshop is owed ${egp(528)} for this job, recorded when the work comes back, as any job.`)} ${mgTag()}`)}`,
  { sub: T(`${noteNo('WS-0026')}${sep()}الإثنين ٢١ ديسمبر`, `${noteNo('WS-0026')}${sep()}Mon 21 Dec`) });
}

function list() {
  return card(T('رايحة للمطابع والورش', 'Going to printers & workshops'), `<div class="wrows">
      ${row(ico('🏭', 'violet'), `${noteNo('WS-0026')} ${b.placeTag('main', 'from')} ${tag(T('للمخزون', 'For stock'), 'violet')}`, `${NM.nour()}${sep()}${T('٢٤ مج «أحسن أب في الدنيا»', '24 mugs “Best dad ever”')}${sep()}${T('اتسلّم النهارده ٢:١٠ م (محمود حسن)', 'handed over today 14:10 (Mahmoud Hassan)')}`, `<div class="q"><b>${n(24)}</b><small>${T('قطعة', 'pieces')}</small></div>`)}
      ${row(ico('🧾', 'green'), `${noteNo('WS-0024')} ${b.placeTag('main', 'from')}`, `${NM.nour()}${sep()}${T(`لـ ${code('POD-1409')} و${code('POD-1412')}`, `for ${code('POD-1409')} and ${code('POD-1412')}`)}${sep()}${T('اتسلّم النهارده ١١:٣٠', 'handed over today 11:30')}`, `<div class="q"><b>${n(7)}</b><small>${T('قطع', 'pieces')}</small></div>`)}
    </div>`, { sub: T('النهارده', 'Today') });
}

function ready() {
  return b.page({
    on: 'ws', at: 'main', who: 'mgmt',
    lead: T('خاماتنا اللي بتروح للمطابع والورش بتفضل بتاعتنا لحد ما الشغل يرجع: لطلب عميل، أو شغلانة للمخزون بتعمل قطع جاهزة وترجع على الرف.', 'Our blanks sent to printers & workshops stay ours until the work comes back: for a customer order, or a stock job that makes ready-made pieces and brings them back to the shelf.'),
    body: `<div class="g2"><div class="stack">${start()}${form()}</div><div class="stack">${slip()}${back()}${list()}</div></div>`,
  });
}

const CSS = `
.whm .ni-start{margin-top:10px}
.whm .ni-start .ni-hl{outline-offset:3px}
.whm .ni-stock .whead h2{display:flex;flex-wrap:wrap;align-items:center;gap:2px 4px}
.whm .ni-stock .whead h2 small{flex-basis:100%}
.whm .ni-lbl2{margin:4px 0 6px}
.whm .ni-choice2{margin:0 0 12px}
.whm .ni-choice2 b .tg{font-size:11.5px;vertical-align:1px}
.whm .ni-choice2 .mg{margin-inline-start:2px}
.whm .ni-stock .ni-fg{margin-bottom:10px}
.whm .ni-stock table.ni-bt{margin-bottom:10px}
.whm .ni-cell small{display:block;color:var(--ink2);font-size:12px}
.whm .ni-qcell{display:inline-flex;align-items:center;gap:6px}
@media (max-width:700px){
 .whm .ni-stock table.wt.stack td .ni-cell{text-align:end}
 .whm .ni-start .btn{flex:1 1 auto}
 .whm .ni-stock .wacts{flex-wrap:wrap}
 .whm .ni-send{flex:1 1 100%;white-space:normal;height:auto;min-height:44px;line-height:1.4;padding-block:10px}
}`;

module.exports = {
  SCREENS: [{ n: '5', id: 'ready', html: () => ready() }],
  CSS,
};
