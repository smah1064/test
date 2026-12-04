'use strict';
// Picture 1: the send panel with the hand-over slip in one step (plan §3.2 point 2; W-69's two steps become one).
//  1a: the job card of POD-1409 (black M ×5), «إرسال للمطبعة/الورشة» pressed (the button of the main chat's picture
//      ni-2a): Al Nour picked; POD-1412 (white L ×8) ticked to go with it; the blanks per size × colour from Main, the
//      sending place ⭐, with what is free there; white L short by 6 → a suggestion, never a block (W-21); one slip
//      WS-0024 for both orders.
//  1 "before": today's card (Arabic, computer): «إرسال» and «📦 إيصال تسليم خامات» are two steps (W-69), and «اصرف ٥».
//  1b: «المخزن» → «المطابع والورش» right after: the slip WS-0024 printed (QR, no prices); WS-0025 waiting at Nasr City;
//      a product whose printer or workshop brings the blank (N-2); what happens next.
const b = require('./base');

const { T, n, egp, tag, noteNo, code, ico, btn, row, rule, card, table, pcs, sep, prop, isNew, field, selv, NM, SKU, PLACES, star } = b;
const r = (icon, html, cls = '') => rule(icon, html, `ni-r ${cls}`.trim());

// ---- «الإنتاج» behind the card (the main chat's new groups: picture ni-1), dimmed by the card's scrim ----
const thumb = (word, shirt, ink) => `<img src="${b.dataUri(b.art(word, { shirt, ink, size: 120 }))}" alt="">`;
function queueRow(id, { word, shirt, ink, title, pills, sub, open = false }) {
  return `<div class="card queue-row${open ? ' is-open' : ''}" data-job-row="${id}">${thumb(word, shirt, ink)}<div><strong>${title}</strong> ${pills}<div class="muted small">${sub}</div></div>
    <div class="queue-actions"><button class="btn btn-sm" type="button">${T('التفاصيل والملفات', 'Details & files')}</button><button class="btn btn-sm btn-primary" type="button">📤 ${T('إرسال للمطبعة/الورشة', 'Send to printer or workshop')}</button></div></div>`;
}
function queueBg() {
  const unsent = `<span class="pill queued">${T('لسه ما اتبعتتش', 'Not sent yet')}</span>`;
  const chip = (k, v, label) => `<button type="button" class="card stat stat-act stat-${k} has"><b>${n(v)}</b><span>${label}</span></button>`;
  return `<p class="ni-proto">${T('صورة مقترحة للموافقة · الطلبات والأسماء أمثلة', 'A proposed picture for approval · the orders and names are examples')}</p>
    <div class="stats ni-stats">${chip('print', 3, T('مستني يتبعت', 'Waiting to be sent'))}${chip('printing', 2, T('عند المطابع والورش', 'At printers & workshops'))}${chip('back', 1, T('رجعت ومستنية الفحص', 'Back, to check'))}</div>
    <h2 class="q-h ni-group-h">${T('مستني يتبعت', 'Waiting to be sent')} <span class="ni-count">${n(3)}</span></h2>
    <div class="queue-list ni-ql">
      ${queueRow('a', { word: 'Nour', shirt: '#20232b', ink: '#f6cf4b', title: T('تيشيرت كلاسيك', 'Classic T-shirt'), pills: unsent, sub: `${code('POD-1409')}${sep()}${T('أسود، M × ٥', 'black, M × 5')}`, open: true })}
      ${queueRow('b', { word: 'Ali', shirt: '#ffffff', ink: '#c8322f', title: T('تيشيرت كلاسيك', 'Classic T-shirt'), pills: unsent, sub: `${code('POD-1412')}${sep()}${T('أبيض، L × ٨', 'white, L × 8')}` })}
      ${queueRow('c', { word: 'Zein', shirt: '#20232b', ink: '#e6e8ee', title: T('كاب مطرّز', 'Embroidered cap'), pills: unsent, sub: `${code('POD-1414')}${sep()}${T('أسود × ٢', 'black × 2')}` })}
    </div>`;
}

// ---- The card's parts ----
const head = (whLine) => ({
  title: T('تيشيرت كلاسيك', 'Classic T-shirt'),
  pills: `<span class="pill queued">${T('لسه ما اتبعتتش', 'Not sent yet')}</span> <span class="pill">${T('طباعة', 'Print')}</span> <span class="pill">${pcs(5)}</span>`,
  sub: `<span>${code('POD-1409')}${sep()}${T('منتج ١ من ١', 'item 1 of 1')}</span> <button class="link-btn" type="button">${T('اعرض الطلب', 'Show the order')}</button>`,
  lines: `<div class="whm wh-oline"><div class="wline">${whLine}</div></div>`,
});
function top() {
  return `<section class="na-card na-job-top one"><div class="na-shot"><button type="button">${`<img src="${b.dataUri(b.art('Nour', { shirt: '#20232b', ink: '#f6cf4b' }))}" alt="">`}</button></div>
    <div class="na-job-spec"><h3>${T('المواصفات', 'What to make')}</h3><dl class="spec">
      <dt>${T('اللون / المقاس', 'Colour / size')}</dt><dd>${T('أسود، M × ٥', 'Black, M × 5')}</dd>
      <dt>${T('طباعة الأمام', 'Front print')}</dt><dd><bdi dir="ltr">3600 × 4800 px · 300 DPI</bdi></dd>
      <dt>${T('طريقة الطباعة', 'How it is printed')}</dt><dd>DTF</dd></dl>
      <p class="na-job-sku"><span class="muted">${T('الكود', 'Code')}:</span> <bdi class="na-sku" dir="ltr">${SKU.blackM}</bdi></p></div></section>`;
}
/** «لمين؟»: the product's printers for DTF, side by side (#143), Al Nour picked. */
function who() {
  const cell = (label, value, note = '') => `<div><small>${label}</small><b>${value}</b>${note ? `<i>${note}</i>` : ''}</div>`;
  const sc = (name, on, tags, price, unit, out, onTime, last) => `<label class="sc"><input type="radio" name="ni-house"${on ? ' checked' : ''}><div class="sc-b"><div class="sc-h"><b>${name}</b>${tags}</div><div class="sc-g">
      ${cell(T('سعر الشغلانة دي', 'Price of this job'), egp(price), `${n(5)} × ${egp(unit)}`)}${cell(T('عندها لينا دلوقتي', 'Our jobs there now'), out)}
      ${cell(T('في المعاد', 'On time'), onTime[0], onTime[1])}${cell(T('آخر مرة', 'Last time'), last)}</div></div></label>`;
  return `<div class="field send-who"><label>${T('لمين؟', 'To whom?')}</label>
    <p class="muted small" style="margin:0 0 4px">${T('المطابع والورش اللي بتعمل المنتج ده DTF', 'The printers & workshops that make this product with “DTF”')}</p>
    <div class="sc-list">
      ${sc(NM.nour(), true, `<span class="sc-t g">${T('الأرخص', 'Cheapest')}</span>`, 225, 45, T('شغلانة واحدة', '1 job'), [T('٩٢٪', '92%'), T('آخر ١٢ شغلانة', 'last 12 jobs')], T('١٤ ديسمبر', '14 Dec'))}
      ${sc(NM.shorouk(), false, `<span class="sc-t a">${T('بتتأخر أحيانًا', 'Sometimes late')}</span>`, 250, 50, T('ولا شغلانة', 'None'), [T('٧٠٪', '70%'), T('آخر ١٠ شغلانات', 'last 10 jobs')], T('٢ ديسمبر', '2 Dec'))}
    </div></div>`;
}
const via = () => `<div class="send-grid"><div class="field"><label>${T('الإرسال عبر', 'Send by')}</label><div class="chip-row"><label class="chip-radio"><input type="radio" name="ni-ch"> ${T('الإيميل', 'Email')}</label><label class="chip-radio"><input type="radio" name="ni-ch" checked> ${T('واتساب', 'WhatsApp')}</label></div></div></div>`;
const files = () => `<div class="field"><label>${T('الملفات المرسلة', 'Files to send')}</label><div class="send-files"><label class="check-chip"><input type="checkbox" checked> ${T('الأمام: PNG شفاف', 'Front: transparent PNG')}</label><label class="check-chip"><input type="checkbox"> ${T('الأمام: PDF جاهز للطباعة', 'Front: print-ready PDF')}</label></div></div>`;
const due = () => `<div class="send-grid"><div class="field"><label>${T('هتبقى جاهزة يوم (المعاد المتفق عليه)', 'Ready by (the day they agreed)')}</label><input type="text" value="${T('الأحد ٢٠ ديسمبر ٢٠٢٦', 'Sun 20 Dec 2026')}" readonly><small class="muted send-custday">${T('العميل لازم يستلم الثلاثاء ٢٢ ديسمبر', 'The customer gets it by Tue 22 Dec')}</small></div>
  <div class="field"><label class="check-chip send-sample"><input type="checkbox"> ${T('محتاج عينة: صورة أول قطعة نشوفها إحنا قبل ما يعمل الباقي', 'Needs a sample: a photo of the first piece, checked by us, before the rest is made')}</label></div></div>`;
const note = () => `<div class="field"><label>${T('ملاحظة للمطبعة/الورشة (اختياري)', 'Note for the printer or workshop (optional)')}</label><textarea rows="2" dir="auto"></textarea></div>`;

/** NEW: other jobs waiting to be sent that this printer makes: ticked ones go in the same send and on the same slip. */
function withIt() {
  const opt = (on, ord, what, since) => `<label class="check-chip ni-with"><input type="checkbox"${on ? ' checked' : ''}><span><b>${code(ord)}</b>${sep()}${what}<small>${since}</small></span></label>`;
  return `<div class="field ni-blk"><label>${T('ابعت معاها لنفس المطبعة/الورشة', 'Send with it to the same printer or workshop')}${isNew()}${prop(3)}</label>
    <p class="muted small" style="margin:0 0 6px">${T(`شغلانات تانية مستنية تتبعت و${NM.nour()} بتعملها: اللي تعلّم عليها بتتبعت معاها في نفس الرسالة، وخامتها على نفس الإيصال.`, `Other jobs waiting to be sent that ${NM.nour()} makes: the ones you tick go in the same message, and their blanks on the same slip.`)}</p>
    <div class="ni-withs">${opt(true, 'POD-1412', T('تيشيرت كلاسيك أبيض، L × ٨', 'Classic T-shirt white, L × 8'), T('مستني من امبارح', 'Waiting since yesterday'))}${opt(false, 'POD-1415', T('مج سيراميك × ١', 'Ceramic mug × 1'), T('مستني من النهارده', 'Waiting since today'))}</div></div>`;
}
/** NEW: the blanks going with it, from the sending place, per size × colour, with what is free there. */
function blanks() {
  const q = (v, ok) => `<span class="ni-qcell"><span class="win ni-q">${n(v)}</span>${ok ? tag('✓', 'green') : tag(T('ناقص ٦', '6 short'), 'amber')}</span>`;
  const it = (name, sku) => `${name}<small>${code(sku)}</small>`;
  const there = (main, sub) => `<span class="ni-cell">${main}<small>${sub}</small></span>`;
  const tbl = table([[T('الطلب', 'Order')], [T('الخامة', 'Blank')], [T('محتاجين', 'Needed'), 'n'], [T('في الرئيسي', 'At Main')], [T('على الإيصال', 'On the slip'), 'n']], [
    { cells: [code('POD-1409'), it(T('تيشيرت قطن أسود M', 'Black cotton T-shirt M'), SKU.blackM), n(5), there(T('على الرف ٤٠', '40 on the shelf'), T('٥ منهم محجوزين ليه', '5 of them reserved for it')), q(5, true)] },
    { cls: 'flag', cells: [code('POD-1412'), it(T('تيشيرت قطن أبيض L', 'White cotton T-shirt L'), SKU.whiteL), n(8), there(T('على الرف ٢ بس', 'Only 2 on the shelf'), T('محجوزين ليه', 'reserved for it')), q(2, false)] },
  ], [T('المجموع', 'Total'), '', n(13), '', n(7)], 'stack ni-bt');
  const short = `<div class="ni-short">
      ${r('⚠', `${T(`<b>أبيض L ناقص ٦ في الرئيسي</b>، وفيه ٢٠ في ${PLACES.nasr.name()}. الإرسال مش بيستنى: الشغلانتين بيتبعتوا دلوقتي، والإيصال ده فيه اللي في الرئيسي بس.`, `<b>White L is 6 short at Main</b>, and ${PLACES.nasr.name()} has 20. Sending doesn’t wait: both jobs go now, and this slip carries what Main has.`)}${prop(4)}`, 'warn')}
      <div class="choice ni-choice">
        <div class="on"><b>${T('مدينة نصر تسلّمهم للمطبعة على طول', 'Nasr City hands them to the printer')}</b>${T(`إيصال لوحده ${noteNo('WS-0025')} بالـ ٦: بيظهر عند ${NM.karim()} في «مطلوب النهارده».`, `A slip of its own, ${noteNo('WS-0025')}, for the 6: it shows under “To do today” for ${NM.karim()}.`)}</div>
        <div><b>${T('حوّلهم للرئيسي الأول', 'Transfer them to Main first')}</b>${T('تحويل من مدينة نصر، ولما يوصلوا يتسلّموا من الرئيسي على إيصال تاني.', 'A transfer from Nasr City; once they arrive, Main hands them over on another slip.')}</div>
      </div></div>`;
  return `<div class="field ni-blk whm"><label class="ni-lbl">📦 ${T('الخامة اللي رايحة معاها', 'The blanks going with it')}${isNew()}${prop(1)}</label>
    <label class="check-chip ni-ck"><input type="checkbox" checked><span class="ni-ckt">${T('سلّم الخامة مع الإرسال، على إيصال واحد', 'Hand the blanks over with the send, on one slip')}</span></label>
    <div class="fg two ni-fg">${field(`${T('من', 'From')}${prop(2)}`, selv(`${PLACES.main.name()} ${star()} · ${T('مكان التسليم', 'the sending place')}`))}${field(T('بيسلّم', 'Handed over by'), `${NM.ahmed()} · ${T('التشغيل', 'Operations')}`, 'dim')}</div>
    ${tbl}
    ${short}
    ${r('🧾', `${T(`<b>إيصال واحد ${noteNo('WS-0024')}</b> لـ${NM.nour()}: ${pcs(7)} لطلبين. بيتطبع بالـ QR من غير أسعار، وبيتبعت صورته مع الرسالة على الواتساب.`, `<b>One slip, ${noteNo('WS-0024')}</b>, to ${NM.nour()}: ${pcs(7)} for two orders. It prints with its QR and no prices, and its picture goes with the WhatsApp message.`)}${prop(5)}`, 'ok')}
  </div>`;
}

function sendCard() {
  return {
    bg: queueBg(),
    card: b.jobCard({
      ...head(`<span>📦 ${T('الخامة: على رف الرئيسي ⭐ ٤٠، محجوزين ليه ٥', 'Blanks: 40 on Main’s shelf ⭐, 5 reserved for it')}</span> ${tag(T('بتتسلّم مع الإرسال', 'Handed over with the send'), 'green')}`),
      body: `${top()}<section class="na-card na-job-send"><div class="send-panel">${who()}${withIt()}${via()}${files()}${due()}${blanks()}${note()}</div></section>`,
      acts: `<button class="btn btn-primary" type="button">📤 ${T(`ابعت لـ${NM.nour()} وسلّم الخامة (${pcs(7)})`, `Send to ${NM.nour()} and hand over the blanks (${pcs(7)})`)}</button><button class="btn" type="button">${T('رجوع', 'Back')}</button>`,
    }),
  };
}

// ---- Today, for comparison: two steps (W-69), and «اصرف ٥» on the card ----
function beforeCard() {
  return {
    bg: queueBg().replace(/<p class="ni-proto">[^]*?<\/p>/, `<p class="ni-proto">${T('النهارده (للمقارنة)', 'Today (to compare)')}</p>`),
    card: b.jobCard({
      ...head(`<span>📦 ${T('على الرف ٤٠، محجوزين ليه ٥', 'Shelf 40 · 5 reserved for it')}</span> ${tag(T('جاهز للصرف', 'Ready to issue'), 'green')}`),
      lines: `<div class="whm wh-oline"><div class="wline"><span>📦 ${T('على الرف ٤٠، محجوزين ليه ٥', 'Shelf 40 · 5 reserved for it')}</span> ${tag(T('جاهز للصرف', 'Ready to issue'), 'green')}</div></div><div class="whm wh-oacts"><div class="wacts"><button type="button" class="btn btn-sm btn-dark">${T('اصرف ٥', 'Issue 5')}</button></div></div>`,
      note: T('النهارده (للمقارنة): الإرسال خطوة، وإيصال الخامة خطوة تانية في «المخزن»', 'Today (to compare): sending is one step, and the blanks’ slip is another, in “Warehouse”'),
      body: `${top()}<section class="na-card na-job-send"><div class="send-panel">${who()}${via()}${files()}${due()}${note()}
        <div class="row" style="flex-wrap:wrap;gap:10px;align-items:center"><button class="btn btn-primary shrink" type="button">${T('إرسال', 'Send')}</button><button class="btn btn-sm ni-ring" type="button">${T('📦 إيصال تسليم خامات', '📦 Materials hand-over slip')}</button></div>
        <div class="whm" style="margin-top:10px">${r('2️⃣', T('«📦 إيصال تسليم خامات» بيفتح «المخزن» ← «الورش» بإيصال للقطعة دي لوحدها: خطوة تانية، ولو اتنست الشغلانة بتتبعت من غير إيصال، والخامة بتتاخد لما تتعلّم «خلصت».', '“📦 Materials hand-over slip” opens “Warehouse” → “Workshops” with a slip for this piece alone: a second step; if it is forgotten, the job goes with no slip, and its blanks are taken when it is marked done.'), 'warn')}</div>
      </div></section>`,
      acts: `<button class="btn btn-primary" type="button">${T('ابدأ', 'Start')}</button><button class="btn" type="button">📤 ${T('إرسال للمطبعة/الورشة', 'Send to printer or workshop')}</button>`,
    }),
  };
}

// ---- 1b: «المخزن» → «المطابع والورش» right after the send ----
const LEAD = () => T(
  'خاماتنا اللي بتروح للمطابع والورش بتفضل بتاعتنا ومتسجلة عندهم لحد ما الشغل يرجع. التسليم بيتعمل مع «إرسال للمطبعة/الورشة» من كارت الشغلانة، والإيصال بيتطبع ويتبعت واتساب.',
  'Our blanks sent to printers & workshops stay ours and are shown at their place until the work comes back. The hand-over is made with “Send to printer or workshop” on the job card; the slip prints and goes on WhatsApp.',
);
function slip() {
  const paper = b.slipPaper({
    no: 'WS-0024', when: T('الخميس ١٧ ديسمبر ٢٠٢٦، ١١:٣٠ ص', 'Thu 17 Dec 2026, 11:30'), from: 'main', to: NM.nour(), by: NM.ahmed(),
    lines: [
      { order: 'POD-1409', item: T('تيشيرت قطن أسود M', 'Black cotton T-shirt M'), code: SKU.blackM, qty: 5 },
      { order: 'POD-1412', item: T('تيشيرت قطن أبيض L', 'White cotton T-shirt L'), code: SKU.whiteL, qty: 2, note: T('والـ ٦ الباقيين على إيصال من مدينة نصر', 'the other 6 on a slip from Nasr City') },
    ],
    foot: `<p class="ni-pnote">${T('ميعاد الرجوع: الأحد ٢٠ ديسمبر. القطع دي بتاعتنا لحد ما ترجع مطبوعة. أي قطعة تبوظ أو تنقص عندكم بتتخصم من حسابكم.', 'Due back: Sunday 20 Dec. These pieces are ours until they come back printed. Any piece spoiled or lost with you comes off your account.')}</p>`,
  });
  const slipCard = `<div class="wcard ws-slip"><div class="whead"><h2>${T('إيصال تسليم للمطبعة/الورشة', 'Hand-over slip')}<small>${tag(T('اتعمل مع الإرسال', 'Made with the send'), 'dark')}</small></h2><div class="wacts">${btn(`🖨️ ${T('اطبع', 'Print')}`)}${btn(`💬 ${T('واتساب', 'WhatsApp')}`, 'btn-whatsapp')}</div></div>${paper}
    <p class="muted small ni-p">${T(`سلّم: ${NM.ahmed()} (التشغيل)، من «إرسال للمطبعة/الورشة» على كارت ${code('POD-1409')}.`, `Handed over by ${NM.ahmed()} (Operations), from “Send to printer or workshop” on the card of ${code('POD-1409')}.`)}</p></div>`;
  const next = card(T('بعد الإرسال', 'Once sent'), `<ol class="wsteps ni-steps">
      ${[
    T(`الشغلانتين بقوا «عند المطابع والورش»، والـ ${pcs(7)} خرجوا من رف الرئيسي وبقوا متسجلين عند ${NM.nour()}: لسه بتوعنا.`, `Both jobs are now “At printers & workshops”, and the ${pcs(7)} left Main’s shelf and show at ${NM.nour()}: still ours.`),
    T(`${NM.karim()} بيلاقي ${noteNo('WS-0025')} في «مطلوب النهارده»: ٦ أبيض L من مدينة نصر لنفس المطبعة.`, `${NM.karim()} finds ${noteNo('WS-0025')} under “To do today”: 6 white L from Nasr City to the same printer.`),
    T('لما الشغل يرجع: «استلمناها ← سليمة ✓» على الكارت بيصرف الخامة للطلب هناك (زي النهارده). البايظ والناقص بيتحسبوا على المطبعة/الورشة (صورة ٤).', 'When the work comes back: “It came back → Good ✓” on the card uses the blanks for the order there (as today). Spoiled and missing pieces are charged to the printer or workshop (picture 4).'),
  ].map((x, i) => `<li><i class="ok">${n(i + 1)}</i><span>${x}</span></li>`).join('')}
    </ol>`);
  const list = card(T('رايحة للمطابع والورش', 'Going to printers & workshops'), `<div class="wrows">
      ${row(ico('🧾', 'green'), `${noteNo('WS-0024')} ${b.placeTag('main', 'from')}`, `${NM.nour()}${sep()}${T('اتسلّم النهارده ١١:٣٠ (أحمد فوزي)', 'handed over today 11:30 (Ahmed Fawzy)')}`, `<div class="q"><b>${n(7)}</b><small>${T('قطع', 'pieces')}</small></div>`)}
      ${row(ico('⏳', 'amber'), `${noteNo('WS-0025')} ${b.placeTag('nasr', 'from')}${isNew()}`, `${NM.nour()}${sep()}${T('٦ أبيض L لـ', '6 white L for')} ${code('POD-1412')}${sep()}${T('مستني كريم عادل يسلّمهم', 'waiting for Karim Adel to hand them over')}`, `<div class="wacts">${btn(T('سلّم', 'Hand over'), 'btn-dark')}</div>`)}
    </div>`, { sub: T('النهارده', 'Today') });
  const brings = `<div class="wcard dash"><h2>${T('لو المنتج متظبط «المطبعة/الورشة بتجيب الخامة»', 'If the product is set “the printer or workshop brings the blank”')}${prop(6)}<small>${T('قرار الإدارة N-2: لكل منتج زي ما هو متظبط', 'Management’s answer N-2: per product, as set')}</small></h2>
      <p class="muted small" style="margin:0 0 8px">${T(`مثال: ${code('POD-1414')} كاب مطرّز × ٢ عند ${NM.fan()}. في لوحة الإرسال مكان «الخامة اللي رايحة معاها»:`, `Example: ${code('POD-1414')}, an embroidered cap × 2 at ${NM.fan()}. In the send panel, in place of “The blanks going with it”:`)}</p>
      ${r('🏭', T('<b>الورشة بتجيب الكاب</b>، وسعرها شامل الخامة: مفيش إيصال، ومفيش حاجة بتخرج من مخزننا.', '<b>The workshop brings the cap</b>, and its price includes it: no slip, and nothing leaves our stock.'), 'ok')}
    </div>`;
  return b.page({
    on: 'ws', at: 'all', who: 'mgmt', lead: LEAD(),
    body: `<div class="g2">${slipCard}<div class="stack">${list}${next}${brings}</div></div>`,
  });
}

const CSS = `
#tab-queue .ni-stats{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}
#tab-queue .ni-group-h{display:flex;align-items:center;gap:8px}
#tab-queue .ni-count{display:inline-flex;align-items:center;justify-content:center;min-width:28px;height:28px;padding:0 8px;border-radius:999px;background:#171a21;color:#fff;font-size:15px}
#tab-queue .ni-ql{display:block;background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden}
#tab-queue .ni-ql .queue-row{margin:0;border-radius:0;border:0;border-top:1px solid var(--line)}
#tab-queue .ni-ql .queue-row:first-child{border-top:0}
#tab-queue .ni-ql img{width:72px;height:72px;object-fit:cover;border-radius:10px}
.na-panel .ni-blk{border:2px solid #2a44b8;border-radius:14px;padding:12px;background:#fbfcff;margin-bottom:12px}
.na-panel .ni-blk>label{display:flex;flex-wrap:wrap;align-items:center;gap:4px;font-weight:700}
.na-panel .ni-withs{display:grid;gap:8px}
.na-panel .send-panel .check-chip.ni-with{display:flex;align-items:flex-start;gap:10px;width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;background:#fff}
.na-panel .check-chip.ni-with input{margin-top:3px}
.na-panel .check-chip.ni-with small{display:block;color:#5b6170;font-size:12.5px;font-weight:400}
.na-panel .whm.ni-blk{font-size:14px}
.na-panel .send-panel .whm label.check-chip.ni-ck{display:flex;flex-wrap:nowrap;align-items:center;gap:10px;width:100%;box-sizing:border-box;margin:6px 0 10px;background:#fff}
.na-panel .send-panel .check-chip .ni-ckt{display:inline;min-width:0}
.na-panel .whm .ni-fg{margin-bottom:10px}
.na-panel .whm .ni-fg .f{display:flex;align-items:center;gap:2px}
.na-panel .whm table.ni-bt{background:#fff;margin-bottom:10px}
.na-panel .whm .ni-cell small{display:block}
.na-panel .whm .ni-qcell{display:inline-flex;align-items:center;gap:6px}
.na-panel .whm .win.ni-q{min-height:38px;min-width:48px;justify-content:center;font-weight:800}
.na-panel .whm .ni-short{margin-bottom:12px}
.na-panel .whm .ni-short .rule{margin-bottom:0}
.na-panel .whm .ni-choice div{background:#fff}
.na-panel .whm .rule{margin-bottom:0}
.na-panel .whm .rule .ni-prop{margin-inline-start:4px}
.na-panel .ni-ring{outline:3px solid #e0522d;outline-offset:2px}
.na-panel .ni-today{background:#eef1f6;color:#3d4452}
@media (max-width:700px){
 .na-panel .send-panel .check-chip.ni-with>span,.na-panel .send-panel .check-chip .ni-ckt{display:block}
 .na-panel .whm .ni-choice{grid-template-columns:minmax(0,1fr)}
 .na-panel .whm table.wt.stack td .ni-cell{text-align:end}
 #tab-queue .ni-ql .queue-row{grid-template-columns:56px minmax(0,1fr)}
 #tab-queue .ni-ql img{width:56px;height:56px}
}`;

module.exports = {
  SCREENS: [
    { n: '1a', id: 'send', panel: true, html: () => sendCard() },
    { n: '1', id: 'before-send', panel: true, only: [['ar', 1366]], html: () => beforeCard() },
    { n: '1b', id: 'slip', html: () => slip() },
  ],
  CSS,
};
