'use strict';
// Picture 4: a transfer between our places (docs/warehouse/places-plan.md §4.4; Management's answer 4: two steps, place A
// sends with a slip TR-…, place B counts on arrival, any gap goes to Management as the workshops' returns do, W-10).
//  4a «تحويل جديد»: Mahmoud sends TR-0007 from Main to Nasr City (white S T-shirt ×6 + mug ×12 = 18 pieces), picked by
//     scan or search, a grid per colour with what Main has available under each box; what changes at each place; the
//     value (Management & Finance only); what the warning (under a minimum) and the question (pieces reserved for paid
//     orders) look like; the slip TR-0007 with its QR, which travels with the goods.
//  4b «التحويلات» as Management sees it on «كل الأماكن»: on the way (TR-0007), waiting for Management (TR-0006), done
//     (TR-0005); the refill suggestions folded on top (picture 5a opens them); a transfer and the books.
//  4c Karim (Nasr City only) counts TR-0007 on arrival: per line good / damaged / missing, as «استلام من ورشة».
//  4d TR-0006's gap as Management decides it (the card of «الموافقات», as a workshop gap's): 1 broken mug, EGP 36, our
//     waste (5400), no third party; until then the mug stays «في الطريق».
// Before TR-0007 left (10:40), Main had the story's numbers plus what is on the way: white S 12 + 6 = 18, mugs 48 + 12 = 60.
// Copied locally: `qr()` from docs/warehouse/mockup/pages.js (a drawn QR, for the pictures only).
const b = require('./base');

const { T, n, egp, tag, mgTag, noteNo, ico, btn, row, numBox, table, card, dots, go, NM, PLACES, SIZES, STORY, placeTag, star, isNew } = b;

/** base's `rule()`, with the icon kept beside a long text (as the real «جرد» and «التقارير» rules). */
const rule = (icon, html, cls = '') => b.rule(icon, html, `pl-r ${cls}`.trim());
/** base's `page()`, with the «قائمة الشراء» badge at the story's 3 lines (base.js PARTS still says 2; s1-home says 3). */
const page = (o) => b.page(o).replace(/(data-wh-view="buy">[^<]*<span class="n">)[^<]*/, `$1${n(3)}`);

// ---- Small helpers (this file's own) ----
/** A Latin code inside text (base's `code()`), kept on one line. */
const code = (c) => `<bdi class="l pl-nw">${c}</bdi>`;
/** «قطعة واحدة، قطعتين، ٣–١٠ قطع، ١١+ قطعة». */
const pcs = (k) => T(k === 1 ? 'قطعة واحدة' : k === 2 ? 'قطعتين' : k <= 10 ? `${n(k)} قطع` : `${n(k)} قطعة`, k === 1 ? '1 piece' : `${n(k)} pieces`);
const lines = (k) => T(k === 1 ? 'سطر واحد' : k === 2 ? 'سطرين' : k <= 10 ? `${n(k)} سطور` : `${n(k)} سطر`, k === 1 ? '1 line' : `${n(k)} lines`);
/** Between the parts of a line: «، » in Arabic (never a raised dot by a number), « · » in English. */
const sep = () => T('، ', ' · ');
const arrow = () => `<span class="pl-arrow" aria-hidden="true">${T('←', '→')}</span>`;
/** «📍 الرئيسي ← 📍 مدينة نصر», inline (inside a title). */
const wayI = (from, to) => `<span class="pl-way pl-wayi">${placeTag(from, 'from')}${arrow()}${placeTag(to, 'to')}</span>`;
/** A field as the forms show it (a select is drawn closed, with its value). */
const field = (label, value, cls = '') => `<div><span class="f">${label}</span><span class="win ${cls}">${value}</span></div>`;
const selv = (v) => `<span class="pl-selv">${v}</span><span class="pl-caret" aria-hidden="true">▾</span>`;
/** The tab's lead, as the other parts' (2–3 lines). */
const LEAD = () => T(
  'النقل بين أماكننا: المكان اللي بيبعت بيعمل «إذن تحويل» بيمشي مع البضاعة، والمكان اللي بيستلم بيعِد اللي وصل. أي فرق بيروح للإدارة. اللي في الطريق لسه بتاعنا.',
  'Moving stock between our places: the place that sends makes a transfer slip that travels with the goods, and the place that receives counts what arrived. Any gap goes to Management. What is on the way is still ours.',
);
/** A QR drawn from a seed (copied from docs/warehouse/mockup/pages.js; the real slip carries the transfer's own code). */
function qr(seed, size = 64) {
  const N = 21;
  let s = 0;
  for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { s = (s * 1103515245 + 12345) >>> 0; return (s >>> 16) & 1; };
  const finder = (x, y) => (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);
  const fin = (x, y) => {
    const fx = x < 7 ? x : x - (N - 7);
    const fy = y < 7 ? y : y - (N - 7);
    return fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
  };
  let r = '';
  for (let y = 0; y < N; y += 1) {
    for (let x = 0; x < N; x += 1) {
      const on = finder(x, y) ? fin(x, y) : ((x === 7 || y === 7 || x === N - 8 || y === N - 8) && (x < 8 || y < 8 || x >= N - 8) ? 0 : rnd());
      if (on) r += `M${x} ${y}h1v1h-1z`;
    }
  }
  return `<svg class="qr" viewBox="-1 -1 ${N + 2} ${N + 2}" width="${size}" height="${size}" aria-hidden="true"><rect x="-1" y="-1" width="${N + 2}" height="${N + 2}" fill="#fff"/><path d="${r}" fill="#000"/></svg>`;
}

// ---- The story's numbers for TR-0007 ----
const TEE = STORY.tee;
/** Main's shelf before TR-0007 left: the story's (after it left) + what is on the way. */
const before = (c, s) => TEE.at.main[c][s] + ((TEE.way[c] || {})[s] || 0);
const resAt = (c, s) => ((TEE.reserved.main[c] || {})[s] || 0);
const availBefore = (c, s) => before(c, s) - resAt(c, s);
const MUG_BEFORE = STORY.mug.at.main + 12;
const TR7 = [
  { name: () => T('تيشيرت أبيض S', 'White S T-shirt'), long: () => T('تيشيرت قطن أبيض S', 'White cotton T-shirt S'), code: '1001-01-01', qty: 6, price: TEE.price },
  { name: () => NM.mug(), long: () => NM.mug(), code: '1006-01-01', qty: 12, price: STORY.mug.price },
];

// ---- The slip TR-0007 (printed; travels with the goods) ----
function slipPaper() {
  const end = (label, k) => `<div><span class="muted small">${label}</span><b>${PLACES[k].name()}</b><small>${PLACES[k].address()}</small></div>`;
  const rows = TR7.map((l) => ({ cells: [l.long(), code(l.code), n(l.qty)] }));
  return `<div class="paper pl-paper">
      <div class="ph"><div><b>${T('إذن تحويل بين أماكننا', 'Transfer between our places')}</b><span class="muted small">${noteNo('TR-0007')}${sep()}${T('الخميس ١٧ ديسمبر ٢٠٢٦، ١٠:٤٠ ص', 'Thu 17 Dec 2026, 10:40')}</span></div><div class="pl-qr">${qr('TR-0007', 72)}<span class="logo">${T('إبداع', 'ebda3')}</span></div></div>
      <div class="pl-route">${end(T('من', 'From'), 'main')}${arrow()}${end(T('إلى', 'To'), 'nasr')}</div>
      ${table([[T('الصنف', 'Item')], [T('الكود', 'Code')], [T('العدد', 'Qty'), 'n']], rows, [T('المجموع', 'Total'), '', n(18)], 'pl-st')}
      <p class="small muted pl-pnote">${T('امسح الـ QR ده من «التحويلات» وعِد اللي وصل. أي قطعة بايظة أو ناقصة بتروح للإدارة تقرر.', 'Scan this QR in “Transfers” and count what arrived. Any damaged or missing piece goes to Management to decide.')}</p>
      <div class="sig"><div class="signed">${NM.keeper()}</div><div>${T('توقيع اللي استلم في مدينة نصر', 'Signed on arrival in Nasr City')}</div></div>
      <p class="small muted pl-by">${T('بعت', 'Sent by')}: ${NM.keeper()}</p>
    </div>`;
}
const slipCard = (status, cls = 'violet') => `<div class="wcard ws-slip pl-slip">
    <div class="whead"><h2>${T('إذن تحويل', 'Transfer slip')}<small>${tag(status, cls)}</small></h2><div class="wacts">${btn(`🖨️ ${T('اطبع', 'Print')}`)}</div></div>
    ${slipPaper()}
  </div>`;

// ==================== 4a: send ====================
function teeBlock() {
  const typed = { white: { S: 6 } };
  const grid = (c, hex) => {
    const cname = T(NM[c](), NM[c]().replace(/^./, (x) => x.toUpperCase()));
    const sw = `<span class="sw" style="background:${hex}"></span>`;
    let sum = 0;
    const cells = SIZES.map((s) => {
      const v = (typed[c] || {})[s];
      sum += v || 0;
      const a = availBefore(c, s);
      const cls = a < 0 ? 'out' : resAt(c, s) ? 'res' : '';
      return `<td class="inp"><input class="in-q" inputmode="numeric" autocomplete="off" value="${v ? n(v) : ''}" placeholder="${n(0)}" aria-label="${NM.tee()} ${cname} ${s}"><small class="pl-av ${cls}">${T(`متاح ${n(a)}`, `${n(a)} avail.`)}</small></td>`;
    }).join('');
    return `<div class="grid-wrap"><table class="vg in-vg pl-vg"><caption class="in-cap">${sw}${cname}</caption><tr><th class="c"></th>${SIZES.map((s) => `<th>${s}</th>`).join('')}<th>${T('المجموع', 'Total')}</th></tr>
      <tr><th class="c">${sw}${cname}</th>${cells}<td class="in-sum"><b>${n(sum)}</b></td></tr></table></div>`;
  };
  const legend = T(
    `تحت كل خانة: المتاح في الرئيسي (الرف − المحجوز لطلبات مدفوعة). أبيض L: على الرف ٢ ومحجوز ٨ لـ ${code('POD-1412')}؛ أسود M: على الرف ٤٠ ومحجوز ٥ لـ ${code('POD-1409')}.`,
    `Under each box: what Main has available (shelf − reserved for paid orders). White L: 2 on the shelf, 8 reserved for ${code('POD-1412')}; black M: 40 on the shelf, 5 reserved for ${code('POD-1409')}.`,
  );
  return `<div class="in-item"><h3 class="in-ih"><span>${NM.tee()} <span class="muted small">${code('1001')}</span></span><button type="button" class="in-x" aria-label="✕">✕</button></h3>
    ${grid('white', '#ffffff')}${grid('black', '#171a21')}
    <p class="muted small pl-legend">${legend}</p></div>`;
}
function mugBlock() {
  return `<div class="in-item"><h3 class="in-ih"><span>${NM.mug()} <span class="muted small">${code('1006-01-01')}</span></span><button type="button" class="in-x" aria-label="✕">✕</button></h3>
    <div class="in-one"><input class="in-q" inputmode="numeric" autocomplete="off" value="${n(12)}" aria-label="${NM.mug()}"><span class="muted">${T('قطعة', 'pieces')}</span><small class="muted pl-one-av">${T(`متاح ${n(MUG_BEFORE)} في الرئيسي`, `${n(MUG_BEFORE)} available at Main`)}</small></div></div>`;
}
function sendForm() {
  return `<div class="wcard in-note pl-send">
    <div class="whead"><h2>${T('تحويل جديد', 'New transfer')} ${noteNo('TR-0007')}<small>${T('الخميس ١٧ ديسمبر', 'Thursday 17 December')}</small></h2>${tag(T('مسودة', 'Draft'))}</div>
    <div class="fg">${field(T('من', 'From'), selv(`${PLACES.main.name()} ${star()}`))}${field(T('إلى', 'To'), selv(PLACES.nasr.name()))}${field(T('بيبعت', 'Sent by'), NM.keeper(), 'dim')}</div>
    ${rule('ⓘ', T(`القطع بتخرج من رف الرئيسي وتبان «في الطريق» لحد ما <b>${NM.karim()}</b> يعِدّها في مدينة نصر.`, `The pieces leave Main’s shelf and show “on the way” until <b>${NM.karim()}</b> counts them in Nasr City.`))}
    ${teeBlock()}${mugBlock()}
    <div class="wtool in-add"><label class="wfind"><span aria-hidden="true">🔍</span><input type="search" class="in-find" autocomplete="off" placeholder="${T('ضيف صنف: اسم أو كود', 'Add an item: name or code')}"></label><button type="button" class="btn">📷 ${T('امسح', 'Scan')}</button></div>
    ${rule('✓', T('الرئيسي هيفضل فوق حده في السطرين: أبيض S هيبقى ١٢ والمج ٤٨، والحد ١٠.', 'Main stays above its minimum on both lines: white S will be 12 and mugs 48, minimum 10.'), 'ok pl-live')}
    <div class="in-foot"><span class="muted"><b>${pcs(18)}</b>${sep()}${lines(2)}</span><div class="wacts"><button type="button" class="btn">${T('احفظ مسودة', 'Save draft')}</button><button type="button" class="btn btn-primary">${T('ابعت التحويل', 'Send the transfer')}</button></div></div>
    <p class="muted small pl-after">${T(`«ابعت التحويل» بيطبع إذن ${noteNo('TR-0007')} بالـ QR، ويمشي مع البضاعة.`, `“Send the transfer” prints slip ${noteNo('TR-0007')} with its QR, to travel with the goods.`)}</p>
  </div>`;
}
function sendSide() {
  const cell = (from, to, min) => `<span class="pl-cell">${n(from)} ${T('←', '→')} <b>${n(to)}</b><small>${T(`الحد ${n(min)}`, `min ${n(min)}`)}</small></span>`;
  const effect = card(T('بعد التحويل', 'After the transfer'), table(
    [[T('الصنف', 'Item')], [T('الرئيسي', 'Main'), 'n'], [T('مدينة نصر لما يوصل', 'Nasr City on arrival'), 'n']],
    [
      { cells: [TR7[0].name(), cell(before('white', 'S'), TEE.at.main.white.S, TEE.min('main', 'white', 'S')), cell(TEE.at.nasr.white.S, TEE.at.nasr.white.S + 6, TEE.min('nasr', 'white', 'S'))] },
      { cells: [T('مج سيراميك', 'Ceramic mug'), cell(MUG_BEFORE, STORY.mug.at.main, STORY.mug.min.main), cell(STORY.mug.at.nasr, STORY.mug.at.nasr + 12, STORY.mug.min.nasr)] },
    ], null), { sub: T('لكل مكان: دلوقتي وبعد. مدينة نصر بتزيد لما كريم يعِدّها بس.', 'Each place, now and after. Nasr City goes up only once Karim counts them.') });
  const value = card(`${T('قيمة التحويل', 'Transfer value')} ${mgTag()}`, `${table(
    [[T('الصنف', 'Item')], [T('الحساب', 'Worked out'), 'n']],
    TR7.map((l) => ({ cells: [l.name(), `${n(l.qty)} × ${egp(l.price)} = ${egp(l.qty * l.price)}`] })),
    [T('المجموع', 'Total'), egp(1002)], 'pl-vt')}
    <p class="muted small pl-p">${T('أمين المخزن مش بيشوفها. التحويل مش قيد في الدفاتر: بيغيّر المكان بس، واللي في الطريق لسه محسوب في ١٣٠٠.', 'Storekeepers don’t see it. A transfer is never in the books: only the place changes, and what is on the way still counts in 1300.')}</p>`);
  const ifs = `<div class="wcard dash pl-ifs"><h2>${T('لو الكمية كانت أكبر', 'If the numbers were bigger')}<small>${T('اللي الفورم بيقوله ساعتها (أمثلة على نفس الأصناف)', 'What the form says then (examples on the same items)')}</small></h2>
    <h3>${T('هيقلّ عن حد الرئيسي: تنبيه، مش منع', 'Under Main’s minimum: a warning, not a block')}</h3>
    ${rule('⚠', T('لو بعت ١٠ تيشيرت أبيض S، الرئيسي هيفضل فيه ٨ والحد ١٠. هيتبعت برضه، والسطر يدخل «قرب يخلص» في الرئيسي.', 'Sending 10 white S T-shirts would leave Main 8, under its minimum of 10. It is sent anyway, and the line goes under “Running low” at Main.'), 'warn')}
    <h3>${T('قطع محجوزة لطلبات مدفوعة: بيسأل الأول', 'Pieces reserved for paid orders: it asks first')}${isNew()}</h3>
    <div class="pl-ask" role="dialog" aria-label="${T('سؤال', 'Question')}"><h4>${T('تبعت قطع محجوزة لطلب مدفوع؟', 'Send pieces reserved for a paid order?')}</h4>
      <p>${T(`تيشيرت أبيض L: الـ ٢ اللي على رف الرئيسي محجوزين لـ ${code('POD-1412')} المدفوع. لو اتبعتوا، الطلب هيستنى لحد ما ييجي غيرهم.`, `White L T-shirt: both on Main’s shelf are reserved for the paid order ${code('POD-1412')}. If they go, the order waits until others come.`)}</p>
      <div class="wacts"><button type="button" class="btn">${T('لأ، سيبهم', 'No, keep them')}</button><button type="button" class="btn no-btn">${T('ابعتهم برضه', 'Send them anyway')}</button></div></div>
  </div>`;
  return `<div class="stack">${effect}${value}${ifs}</div>`;
}
function sendSteps() {
  const li = (i, html) => `<li><i class="ok">${n(i)}</i><span>${html}</span></li>`;
  return card(T('بعد ما تبعت', 'Once it is sent'), `<ol class="wsteps">
    ${li(1, T('الـ ١٨ قطعة بيخرجوا من رف الرئيسي ويبانوا «في الطريق» لمدينة نصر. لسه بتوعنا لحد ما يوصلوا.', 'The 18 pieces leave Main’s shelf and show “on the way” to Nasr City. Still ours until they arrive.'))}
    ${li(2, T(`إذن ${noteNo('TR-0007')} بيتطبع بالـ QR ويتحط مع البضاعة.`, `Slip ${noteNo('TR-0007')} prints with its QR and goes with the goods.`))}
    ${li(3, T(`${NM.karim()} بيلاقيه في «مطلوب النهارده» عنده، ولما توصل يمسح الـ QR ويعِد.`, `${NM.karim()} finds it under “To do today”; when it arrives he scans the QR and counts.`))}
    ${li(4, T('أي قطعة بايظة أو ناقصة بتروح للإدارة في «الموافقات».', 'Any damaged or missing piece goes to Management in “Approvals”.'))}
  </ol>`);
}
function send() {
  return page({
    on: 'tr', at: 'main', who: 'keeper2', lead: LEAD(),
    body: `<div class="g2">${sendForm()}${sendSide()}</div>
      <div class="g2 even pl-mt">${slipCard(T('بعد «ابعت التحويل»', 'After “Send the transfer”'), 'dark')}${sendSteps()}</div>`,
  });
}

// ==================== 4b: the list ====================
function list() {
  const nums = `<div class="wnums pl-three">
    ${numBox(pcs(18), T('في الطريق', 'On the way'), `${code('TR-0007')}${sep()}${T('من الرئيسي لمدينة نصر', 'Main to Nasr City')}`)}
    ${numBox(n(1), T('مستني الإدارة', 'Waiting for Management'), `${T('فرق', 'The gap on')} ${code('TR-0006')}: ${T('مج واحد مكسور', '1 broken mug')}`, 'warn')}
    <div class="wnum lock"><b>${egp(STORY.value.way)}</b><span>${T('قيمة اللي في الطريق', 'Value on the way')}</span><small>${mgTag()}</small></div>
  </div>`;
  const sugg = `<div class="wrows pl-mb">${row(ico('🔁', 'amber'), `${T('اقتراحات التحويل', 'Refill suggestions')}${isNew()}`, T('٣١ قطعة ممكن تتحوّل بدل ما تتشترى: ١٩ من مدينة نصر للرئيسي، و١٢ من الرئيسي لمدينة نصر', '31 pieces can be transferred instead of bought: 19 from Nasr City to Main, 12 from Main to Nasr City'), go(T('افتح الاقتراحات', 'Open the suggestions'), ''))}</div>`;
  const chip = (ar, en, k, on = false) => `<button type="button" class="wchip${on ? ' on' : ''}">${T(ar, en)} <small>${n(k)}</small></button>`;
  const tool = `<div class="wtool pl-tool"><div class="wchips">${chip('كله', 'All', 3, true)}${chip('في الطريق', 'On the way', 1)}${chip('مستني الإدارة', 'Waiting for Management', 1)}${chip('خلص', 'Done', 1)}</div></div>`;
  const q = (k, extra = '') => `<div class="q"><b>${n(k)}</b><small>${T(k <= 10 ? 'قطع' : 'قطعة', 'pieces')}</small>${extra}</div>`;
  const rows = [
    `<div class="pl-ghead">🚚 ${T('في الطريق', 'On the way')}</div>`,
    row(ico('🚚', 'violet'), `${noteNo('TR-0007')} ${wayI('main', 'nasr')}`, dots([T('تيشيرت أبيض S ×٦، مج سيراميك ×١٢', 'White S T-shirt ×6, ceramic mug ×12'), T('اتبعت النهارده ١٠:٤٠ من محمود حسن', 'sent today 10:40 by Mahmoud Hassan'), T('مستني كريم عادل يعِدّه', 'waiting for Karim Adel to count it')]), q(18, `<small class="pl-mgv">${egp(1002)}</small>`)),
    `<div class="pl-ghead">✋ ${T('مستني الإدارة', 'Waiting for Management')}</div>`,
    row(ico('✋', 'amber'), `${noteNo('TR-0006')} ${wayI('nasr', 'main')}`, dots([T('مج سيراميك ×١٠: ٩ سليم وواحد مكسور', 'Ceramic mug ×10: 9 good, 1 broken'), T('اتعدّ في الرئيسي النهارده ٠٩:١٥ (محمود حسن)', 'counted at Main today 09:15 (Mahmoud Hassan)'), T('المج المكسور لسه «في الطريق»', 'the broken mug is still “on the way”')]), `<div class="wacts"><span class="pl-mgv">${egp(36)}</span>${btn(T('الموافقات', 'Approvals'))}</div>`),
    `<div class="pl-ghead">✓ ${T('خلص', 'Done')}</div>`,
    row(ico('✓', 'green'), `${noteNo('TR-0005')} ${wayI('main', 'nasr')}`, dots([T('تيشيرت أسود L ×١٠', 'Black L T-shirt ×10'), T('اتبعت ١٤ ديسمبر', 'sent 14 Dec'), T('وصل كله', 'all arrived')]), q(10)),
  ].join('');
  const listCard = card(T('التحويلات', 'Transfers'), `${tool}<div class="wrows">${rows}</div>`, { sub: T('كل تحويل بيظهر تحت المكانين: اللي بعت واللي بيستلم', 'Each transfer shows under both its places: the one that sends and the one that receives'), side: `<div class="wacts"><button type="button" class="btn btn-primary">+ ${T('تحويل جديد', 'New transfer')}</button></div>` });
  const books = card(`${T('التحويل والدفاتر', 'Transfers and the books')} ${mgTag()}`, `<div class="wrows">
      ${row(ico('📒'), T('التحويل مش قيد في الدفاتر', 'A transfer is never in the books'), T('بيغيّر مكان القطع بس، والقيمة زي ما هي.', 'Only where the pieces are changes; their value stays.'))}
      ${row(ico('🚚', 'violet'), T('اللي في الطريق لسه بتاعنا', 'What is on the way is still ours'), T(`محسوب في ١٣٠٠: ${egp(STORY.value.way)} دلوقتي، منهم ${egp(1002)} في ${code('TR-0007')} و${egp(36)} للمج المكسور في ${code('TR-0006')}.`, `It counts in 1300: ${egp(STORY.value.way)} now, of which ${egp(1002)} in ${code('TR-0007')} and ${egp(36)} for the broken mug in ${code('TR-0006')}.`))}
      ${row(ico('✋', 'amber'), T('فرق التحويل: هالك علينا', 'A transfer’s gap: our waste'), T('بيتقرر زي فرق الورشة في «الموافقات»، وبيتسجل هالك (٥٤٠٠). مفيش طرف تالت يتحمّل.', 'Decided in “Approvals” as a workshop gap is, and booked as waste (5400). There is no third party to charge.'))}
    </div>`);
  const filter = rule('📍', T('<b>المكان من فوق:</b> «كل الأماكن» بيورّي كل التحويلات. مكان واحد بيورّي اللي خارج منه واللي داخل له. أمين المخزن بيشوف أماكنه بس.', '<b>The place at the top:</b> “All places” shows every transfer. One place shows what leaves it and what comes to it. A storekeeper sees his own places only.'));
  return page({
    on: 'tr', at: 'all', who: 'mgmt', lead: LEAD(),
    body: `${nums}${sugg}<div class="g2">${listCard}<div class="stack">${books}${filter}</div></div>`,
  });
}

// ==================== 4c: receive at Nasr City ====================
const backTop = (extra = '') => `<div class="wacts ws-top"><button type="button" class="btn btn-sm">${T('→', '←')} ${T('كل التحويلات', 'All transfers')}</button>${extra}</div>`;
const boxes = (sent, good, bad, miss) => `<div class="gap ws-gap"><div><b>${n(sent)}</b><span class="small muted">${T('اتبعت', 'Sent')}</span></div><div class="good"><b>${n(good)}</b><span class="small muted">${T('سليم', 'Good')}</span></div><div class="spoil"><b>${n(bad)}</b><span class="small muted">${T('بايظ', 'Damaged')}</span></div><div class="miss"><b>${n(miss)}</b><span class="small muted">${T('ناقص', 'Missing')}</span></div></div>`;
const KCOLS = () => [[T('الصنف', 'Item')], [T('اتبعت', 'Sent'), 'n'], [T('سليم', 'Good'), 'n ws-k'], [T('بايظ', 'Damaged'), 'n ws-k'], [T('ناقص', 'Missing'), 'n ws-k']];
function receive() {
  const inp = (v, label, ro = false) => `<input class="ws-in ws-q${ro ? ' pl-ro' : ''}" inputmode="numeric" autocomplete="off"${ro ? ' readonly tabindex="-1"' : ''} value="${v === '' ? '' : n(v)}" placeholder="${n(0)}" aria-label="${label}">`;
  const rows = TR7.map((l) => ({ cells: [`${l.name()}<small>${code(l.code)}</small>`, n(l.qty), inp(l.qty, T('سليم', 'Good')), inp('', T('بايظ', 'Damaged')), inp(0, T('ناقص', 'Missing'), true)] }));
  const form = `<div class="wcard ws-back pl-recv">
      <div class="whead"><h2>${T('استلام تحويل', 'Receive a transfer')} ${noteNo('TR-0007')}<small>${T('من المخزن الرئيسي: اتبعت النهارده ١٠:٤٠ (محمود حسن)', 'From Main warehouse: sent today 10:40 (Mahmoud Hassan)')}</small></h2></div>
      ${rule('ⓘ', T('<b>عِد اللي قدامك</b> واكتبه في كل سطر. اللي اتبعت مكتوب على الإذن اللي جه مع البضاعة.', '<b>Count what is in front of you</b> and type it on each line. What was sent is printed on the slip that came with the goods.'))}
      ${boxes(18, 18, 0, 0)}
      ${table(KCOLS(), rows, null, 'stack ws-bt')}
      <p class="muted small pl-auto">${T('«ناقص» بيتحسب لوحده: اللي اتبعت − السليم − البايظ.', '“Missing” works itself out: sent − good − damaged.')}${isNew()}</p>
      <span class="f ws-phlabel">${T('صور البايظ', 'Photos of the damaged pieces')}</span>
      <div class="wacts ws-photos"><span class="phot add">${T('+ صورة', '+ photo')}</span></div>
      ${rule('✓', T('مفيش فرق: الـ ١٨ قطعة وصلوا سليمين، وبيدخلوا رف مدينة نصر.', 'No gap: the 18 pieces arrived good and go onto the Nasr City shelf.'), 'ok')}
      <button type="button" class="btn btn-primary btn-block">${T('سجّل الاستلام', 'Save the receipt')}</button>
      <p class="muted small pl-after">${T(`بعد التسجيل: ${noteNo('TR-0007')} بيخلص، والقطع تبان على رف مدينة نصر.`, `Once saved: ${noteNo('TR-0007')} is done, and the pieces show on the Nasr City shelf.`)}</p>
    </div>`;
  return page({
    on: 'tr', at: 'nasr', who: 'keeper1', lead: LEAD(),
    body: `${backTop(`<span class="muted small">📷 ${T('فتحته بمسح الـ QR اللي على الإذن، أو من «مطلوب النهارده»', 'Opened by scanning the slip’s QR, or from “To do today”')}</span>`)}
      <div class="g2 even">${slipCard(T('في الطريق', 'On the way'))}${form}</div>`,
  });
}

// ==================== 4d: the gap, Management's ====================
function gap() {
  const mug = `${NM.mug()}<small>${code('1006-01-01')}</small>`;
  // (A drawn photo: the white mug, cracked, a chip beside it, on the desk.)
  const photo = `<span class="phot pl-ph" role="img" aria-label="${T('صورة المج المكسور', 'Photo of the broken mug')}"><svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><rect width="64" height="64" fill="#eadfcb"/><rect y="44" width="64" height="20" fill="#dccaa8"/><ellipse cx="29" cy="51" rx="19" ry="3.5" fill="#c9b48f"/><path d="M41 22h4.5a7 7 0 0 1 0 14H41" fill="none" stroke="#c3c8d2" stroke-width="6"/><path d="M41 22h4.5a7 7 0 0 1 0 14H41" fill="none" stroke="#fff" stroke-width="3.6"/><path d="M12 15h29v26a9 9 0 0 1-9 9H21a9 9 0 0 1-9-9z" fill="#fff" stroke="#c3c8d2" stroke-width="1.2"/><ellipse cx="26.5" cy="15" rx="14.5" ry="2.6" fill="#f1f3f6" stroke="#c3c8d2" stroke-width="1"/><path d="M27 17l3.5 7-4.5 5 5.5 6-2.5 7 2 8" fill="none" stroke="#3d4452" stroke-width="1.5" stroke-linejoin="round"/><path d="M47 49l7-4 3 5-6 3z" fill="#fff" stroke="#c3c8d2" stroke-width="1"/></svg></span>`;
  const counted = `<div class="wcard ws-back">
      <div class="whead"><h2>${T('استلام تحويل', 'Receive a transfer')} ${noteNo('TR-0006')}<small>${T('من مدينة نصر: اتبعت ١٦ ديسمبر (كريم عادل)، واتعدّ في الرئيسي النهارده ٠٩:١٥ (محمود حسن)', 'From Nasr City: sent 16 Dec (Karim Adel), counted at Main today 09:15 (Mahmoud Hassan)')}</small></h2>${tag(T('مستني الإدارة', 'Waiting for Management'), 'amber')}</div>
      ${boxes(10, 9, 1, 0)}
      ${table(KCOLS(), [{ cls: 'flag', cells: [mug, n(10), n(9), n(1), n(0)] }], null, 'stack ws-bt')}
      <span class="f ws-phlabel">${T('صور البايظ', 'Photos of the damaged pieces')}</span>
      <div class="wacts ws-photos">${photo}</div>
      ${rule('✋', T('الـ ٩ السليمين دخلوا رف الرئيسي. المج المكسور لسه «في الطريق» لحد ما الإدارة تقرر.', 'The 9 good ones went onto Main’s shelf. The broken mug is still “on the way” until Management decides.'), 'warn')}
    </div>`;
  const decide = `<div class="wcard whd-card pl-dec">
      <div class="whead"><h2>${T('في «الموافقات»: فرق تحويل', 'In “Approvals”: a transfer gap')} <span class="mg">${T('الإدارة بس', 'Management only')}</span><small>${T('قرار كل فرق للإدارة دايمًا', 'Each gap is always Management’s decision')}</small></h2></div>
      <p class="whd-what"><b>${wayI('nasr', 'main')}${sep()}${noteNo('TR-0006')}</b></p>
      <p class="muted small pl-where">📍 ${T('اتعدّ في: المخزن الرئيسي', 'Counted at: Main warehouse')}</p>
      <p class="muted small whd-said">${T('اتبعت ١٠ مج، ووصل ٩ سليم وواحد مكسور (بالصور). ١ × ٣٦ ج.م. = ٣٦ ج.م.', 'Sent 10 mugs; 9 arrived good and 1 broken (with photos). 1 × EGP 36 = EGP 36.')}</p>
      <div class="wacts whd-photos">${photo}</div>
      <div class="choice pl-one"><button type="button" class="whd-ch on" aria-pressed="true"><b>${T('هالك علينا', 'Our waste')}</b>${T('٣٦ ج.م. بتتسجل هالك (٥٤٠٠)', 'EGP 36 goes to waste (5400)')}</button></div>
      <p class="muted small pl-none">${T('مفيش «الورشة تتحمّل» هنا: التحويل بين أماكننا، ومفيش طرف تالت يتحمّل.', 'No “the workshop pays” here: the transfer is between our places, so there is no third party to charge.')}${isNew()}</p>
      ${rule('✋', T('لحد ما تقرر، المج ده محسوب «في الطريق» من مدينة نصر للرئيسي، ولسه في ١٣٠٠.', 'Until you decide, this mug counts “on the way” from Nasr City to Main, still in 1300.'), 'warn')}
      <div class="wacts whd-go"><button type="button" class="btn btn-dark">${T('اعتمد: هالك علينا', 'Approve: our waste')}</button></div>
    </div>`;
  return page({
    on: 'tr', at: 'all', who: 'mgmt', lead: LEAD(),
    body: `${backTop()}<div class="g2 even">${counted}${decide}</div>
      ${rule('ⓘ', T(`الكارت ده في «الموافقات»، وفي «الرئيسية» تحت «مستني الإدارة» (صورة ١-أ)، وعلى ${noteNo('TR-0006')} هنا. لما تعتمد، المج بيخرج من «في الطريق» ويتسجل هالك، والتحويل يخلص.`, `This card is in “Approvals”, on the home under “Waiting for Management” (picture 1a), and on ${noteNo('TR-0006')} here. Once approved, the mug leaves “on the way” as waste and the transfer is done.`), 'pl-mt')}`,
  });
}

// ---- Styles for what is new here only ----
const CSS = `
.whm .rule.pl-r{flex-wrap:nowrap;align-items:flex-start}
.whm bdi.pl-nw{white-space:nowrap}
.whm .pl-cell{display:inline-block;text-align:end}
.whm .pl-cell small{display:block}
.whm .pl-way.pl-wayi{display:inline-flex;gap:6px;vertical-align:middle;font-weight:600}
.whm .pl-selv{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.whm .pl-caret{color:var(--ink2);font-size:12px;flex:none}
.whm table.vg td.inp small.pl-av{display:block;margin-top:4px;font-size:11.5px;color:var(--ink2);white-space:nowrap;font-weight:400}
.whm table.vg td.inp small.pl-av.res{color:var(--amber);font-weight:700}
.whm table.vg td.inp small.pl-av.out{color:var(--red);font-weight:700}
.whm .pl-legend{margin:4px 0 0;line-height:1.7}
.whm .pl-one-av{flex:1 1 auto;text-align:end}
.whm .pl-live{margin:12px 0}
.whm .pl-after{margin:8px 0 0;line-height:1.7}
.whm .pl-p{margin:10px 0 0;line-height:1.7}
.whm .pl-ifs h3{margin:12px 0 8px}
.whm .pl-ifs .rule{margin-bottom:6px}
.whm .pl-ask{border:1px solid var(--line);border-radius:14px;box-shadow:0 8px 24px rgba(16,24,40,.12);padding:14px 16px;background:#fff}
.whm .pl-ask h4{margin:0 0 6px;font-size:15.5px}
.whm .pl-ask p{margin:0 0 12px;font-size:13.5px;line-height:1.7;color:var(--ink2)}
.whm .pl-ask .wacts{justify-content:flex-end}
.whm .pl-paper{max-width:none}
.whm .pl-qr{display:flex;align-items:center;gap:10px;flex:none}
.whm .pl-route{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:center;margin:0 0 12px}
.whm .pl-route>div{border:1px solid var(--line);border-radius:10px;padding:8px 10px;min-width:0}
.whm .pl-route b{display:block;font-size:14.5px}
.whm .pl-route small{display:block;color:var(--ink2);font-size:12px}
.whm .pl-route .pl-arrow{font-size:18px;font-weight:800}
.whm .pl-pnote{margin:10px 0 0;line-height:1.7}
.whm .pl-by{margin:6px 0 0}
.whm .pl-slip .whead h2 small{margin-top:4px}
.whm .wnums.pl-three{grid-template-columns:repeat(3,minmax(0,1fr))}
.whm .pl-mb{margin-bottom:14px}
.whm .pl-tool{margin-bottom:12px}
.whm .pl-tool .wchips{margin:0}
.whm .pl-sp{flex:1}
.whm .pl-mgv{display:inline-block;font-size:12px;font-weight:700;color:#6b4a00;background:#fff1c2;border-radius:999px;padding:0 8px;margin-top:3px;white-space:nowrap}
.whm .q .pl-mgv{display:inline-block}
.whm .wrow .wacts .pl-mgv{margin:0}
.whm .pl-auto{margin:8px 0 0}
.whm input.ws-q.pl-ro{background:var(--soft);color:var(--ink2);border-style:dashed}
.whm .pl-ph{overflow:hidden;padding:0}
.whm .pl-ph svg{display:block;width:100%;height:100%}
.whm .pl-where{margin:0 0 4px}
.whm .choice.pl-one{grid-template-columns:minmax(0,1fr)}
.whm .pl-none{margin:8px 0 10px}
.whm .pl-dec .rule{margin-bottom:0}
@media (max-width:700px){
 .whm table.vg td.inp small.pl-av{font-size:10px;margin-top:2px}
 .whm .wnums.pl-three{grid-template-columns:repeat(2,minmax(0,1fr))}
 .whm .wnums.pl-three>.wnum:last-child{grid-column:1/-1}
 .whm .pl-one-av{flex-basis:100%;text-align:start}
 .whm .in-one{flex-wrap:wrap}
 .whm .pl-paper{padding:16px 14px}
 .whm .pl-paper .ph{flex-wrap:wrap}
 .whm .ws-top{flex-wrap:wrap}
}`;

module.exports = {
  SCREENS: [
    { n: '4a', id: 'tr-send', html: () => send() },
    { n: '4b', id: 'tr-list', html: () => list() },
    { n: '4c', id: 'tr-receive', html: () => receive() },
    { n: '4d', id: 'tr-gap', html: () => gap() },
  ],
  CSS,
};
