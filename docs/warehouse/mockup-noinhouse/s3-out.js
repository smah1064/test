'use strict';
// Picture 3: «صرف» for packing only (plan §3.2 point 3). An issue note (OUT) is only for plain items and ready-made pieces
// going to the packing table; the made items' blanks leave on the hand-over slip with the send (picture 1). No takers
// from production, no «غرفة الطباعة»; the bulk issue is packaging only (5150). Mahmoud Hassan at Main.
//  POD-1410: plain white M T-shirt ×3 (sold plain); POD-1413: a ready-made mug "Best dad ever" ×1 (4 on the shelf);
//  OUT-0232 carries both. «اتصرف بدون إذن»: POD-1407, a plain mug marked «جاهز للتغليف ✓» before it was issued.
//  BLK-0012: small carton ×10 to the packing table (Main 35 → 25, minimum 20).
const b = require('./base');

const { T, n, tag, noteNo, code, ico, btn, row, rule, card, table, sep, prop, isNew, field, selv, NM, SKU } = b;
const r = (icon, html, cls = '') => rule(icon, html, `ni-r ${cls}`.trim());
const pcard = (thumb, title, sub, line, acts) => `<div class="pcard"><span class="wthumb white">${thumb}</span><div><b>${title}</b><small class="muted" style="display:block">${sub}</small><div class="wline">${line}</div></div><div class="wacts">${acts}</div></div>`;

function toPack() {
  return card(`${T('رايحين للتغليف', 'Going to packing')}${isNew()}`, `
    ${pcard('👕', `${code('POD-1410')}${sep()}${T('تيشيرت قطن سادة، أبيض M × ٣', 'Plain cotton T-shirt, white M × 3')}`, `${code(SKU.whiteM)}${sep()}${T('مدفوع · سادة: من غير طباعة', 'Paid · plain: no printing')}`, `📦 ${T('على الرف ٣٠، محجوزين ليه ٣', 'Shelf 30 · 3 reserved for it')} ${tag(T('في الإذن', 'In the note'), 'green')}`, '')}
    ${pcard('☕', `${code('POD-1413')}${sep()}${NM.ready()}`, `${code('R-MUG-DAD')}${sep()}${T('مدفوع · قطعة جاهزة من المخزون', 'Paid · a ready-made piece from stock')}`, `${tag(T('فيه قطعة جاهزة على الرف', 'A ready piece is on the shelf'), 'green')} ${T('نفس التصميم والمقاس: ٤ قطع', 'Same design and size: 4 pieces')} ${tag(T('في الإذن', 'In the note'), 'green')}`, '')}
    ${r('📤', `${T('<b>الشغل اللي بيتعمل عند المطابع والورش مش هنا:</b> خامته بتخرج مع «إرسال للمطبعة/الورشة» على إيصال تسليم (صورة ١)، ومفيش «اصرف» على كارته.', '<b>Work made at printers & workshops is not here:</b> its blanks leave with “Send to printer or workshop” on a hand-over slip (picture 1), and its card has no “Issue” button.')}${prop(8)}`)}
    <div class="wacts"><button type="button" class="link small btn-link">${T('رايحة للمطابع والورش ←', 'Going to printers & workshops →')}</button></div>`,
  { sub: T('القطع السادة والقطع الجاهزة بس: بتتصرف لترابيزة التغليف', 'Plain items and ready-made pieces only: issued to the packing table') });
}

function note() {
  const rows = [
    { cells: [code('POD-1410'), `${T('تيشيرت قطن أبيض M', 'White cotton T-shirt M')}<small>${code(SKU.whiteM)}</small>`, n(3)] },
    { cells: [code('POD-1413'), `${NM.ready()}<small>${code('R-MUG-DAD')}</small>`, n(1)] },
  ];
  return `<div class="wcard wh-o-note">
    <div class="whead"><h2>${T('إذن صرف', 'Issue note')} ${noteNo('OUT-0232')}</h2>${tag(T('طلبين', '2 orders'))}</div>
    ${table([[T('الطلب', 'Order')], [T('الصنف', 'Item')], [T('الكمية', 'Qty'), 'n']], rows, [T('المجموع', 'Total'), '', n(4)])}
    <div class="fg two" style="margin-top:12px">${field(T('صرف', 'Issued by'), NM.keeper(), 'dim')}${field(`${T('لـ', 'To')}${isNew()}`, T('ترابيزة التغليف', 'The packing table'), 'dim')}</div>
    ${r('✂️', `${T('مفيش «استلم» من ناس الإنتاج، ومفيش «غرفة الطباعة»: الإذن ده للتغليف بس.', 'No “Taken by” from production people and no “printing room”: this note is for packing only.')}${prop(8)}`)}
    <button class="btn btn-primary btn-block" type="button">${T('سجّل الصرف', 'Save the issue')}</button>
    <p class="muted small ni-p">${T('لما أمين المخزن مش موجود: اللي الإدارة علّمتلهم من التشغيل يقدروا يصرفوا، والإذن بيتسجل باسمهم.', 'When the storekeeper is away: the Operations people Management ticked may issue, signed in their name.')}</p>
  </div>`;
}

function unissued() {
  return card(T('«اتصرف بدون إذن»', '“Used without a note”'), `<div class="wrows">
      ${row(ico('⚠️', 'red'), `${code('POD-1407')}${sep()}${T('مج سيراميك سادة × ١', 'Plain ceramic mug × 1')}`, T('اتعلّم «جاهز للتغليف ✓» النهارده ٩:٥٠ قبل ما يتصرف · أحمد فوزي', 'Marked “Ready to pack ✓” today 9:50 before it was issued · Ahmed Fawzy'), `<div class="wacts">${btn(T('أكّد', 'Confirm'))}</div>`)}
    </div>`, { sub: T('للقطع السادة والجاهزة بس. الشغل اللي اتعمل بره ومالوش إيصال له علامته هو (صورة ٢).', 'For plain and ready-made pieces only. Work made outside with no slip has its own flag (picture 2).') });
}

function bulk() {
  const offered = `<div class="ni-offer">
      <span class="ni-o on">📦 ${NM.carton()}</span><span class="ni-o">🧻 ${T('شريط لزق شفاف', 'Clear tape')}</span><span class="ni-o">🛍️ ${T('كيس هدايا كرافت', 'Kraft gift bag')}</span>
      <span class="ni-o off">🎞️ ${NM.film()}<small>${T('خامة بنبعتها للمطابع والورش: بتخرج بإيصال تسليم، مش من هنا', 'Material we send to printers & workshops: it leaves on a hand-over slip, not from here')}</small></span>
    </div>`;
  return `<div class="wcard ni-mt">
    <div class="whead"><h2><span class="ni-was">${T('صرف للتشغيل', 'Bulk issue')}</span>${T('صرف للتغليف', 'Packaging issue')} ${noteNo('BLK-0012')}${isNew()}${prop(8)}<small>${T('التغليف بيتصرف بالجملة: كرتونة، شريط، كيس لترابيزة التغليف = اتستخدم، على حساب التغليف المستخدم (٥١٥٠).', 'Packaging goes out in bulk: a carton, tape, a bag to the packing table = used, on the packaging used account (5150).')}</small></h2></div>
    <div class="fg">${field(T('الصنف', 'Item'), selv(NM.carton()))}${field(T('الكمية', 'Quantity'), `${n(10)} <span class="muted">${T('قطعة', 'pieces')}</span>`)}${field(T('لـ', 'To'), T('ترابيزة التغليف', 'The packing table'), 'dim')}</div>
    <p class="f" style="margin:4px 0 6px">${T('الأصناف اللي بتظهر هنا', 'The items offered here')}</p>
    ${offered}
    ${r('✓', T('على رف الرئيسي ٣٥ ← هيبقى ٢٥، والحد ٢٠.', 'Main’s shelf 35 → will be 25, minimum 20.'), 'ok')}
    <div class="wacts" style="justify-content:space-between"><span class="muted small">${T('تكلفة كل طلب بتتحسب تقديري من وصفة المنتج، وجرد آخر الشهر بيظبط المجموع.', "Each order's cost is estimated from the product's recipe; the month-end count corrects the total.")}</span><button class="btn btn-primary" type="button">${T('اصرف', 'Issue')}</button></div>
  </div>`;
}

function out() {
  return b.page({
    on: 'out', at: 'main', who: 'keeper1', badges: { out: 4, ws: 2, count: 1, buy: 3 },
    lead: T('«إذن صرف» بقى للتغليف بس: القطع السادة والقطع الجاهزة اللي رايحة لترابيزة التغليف، والتغليف نفسه. الشغل اللي بيتعمل عند المطابع والورش خامته بتخرج بإيصال تسليم مع الإرسال. صفر مخزون مش بيوقّف حاجة.', 'An issue note is now for packing only: plain items and ready-made pieces going to the packing table, and the packaging itself. Work made at printers & workshops sends its blanks on a hand-over slip with the send. Zero stock stops nothing.'),
    body: `<div class="g2">${toPack()}<div class="stack">${note()}${unissued()}</div></div>${bulk()}`,
  });
}

const CSS = `
.whm .ni-offer{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
.whm .ni-o{display:inline-flex;flex-direction:column;justify-content:center;min-height:40px;padding:6px 12px;border:1px solid var(--line);border-radius:10px;background:#fff;font-size:13.5px;font-weight:700}
.whm .ni-o.on{border:2px solid var(--ink)}
.whm .ni-o.off{background:var(--soft);color:#8a909c;border-style:dashed;max-width:100%}
.whm .ni-o.off small{font-weight:400;font-size:12px;color:var(--ink2)}
.whm .wh-o-note .rule{margin:12px 0}
`;

module.exports = {
  SCREENS: [{ n: '3', id: 'out', html: () => out() }],
  CSS,
};
