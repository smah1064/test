'use strict';
// Picture 8: where a stock job is followed (Management's open question 2 of W-93, asked again on 3 Dec 2026 with
// "Explain more with photos"). The same stock job as picture 5: 24 mugs «أحسن أب في الدنيا» at Al Nour (WS-0026, sent
// Thu 17 Dec 14:10, due back Mon 21 Dec), drawn both ways so Management can choose:
//  8a: option A, in «المخزن» only (as picture 5 drew it): where the team sees it there (the printers & workshops list,
//      the ready item's page, the home's to-do on the day it is due), who sees it, and «الإنتاج» unchanged (customer
//      orders only).
//  8b: option B, also in «الإنتاج»: the main chat's approved «الإنتاج» (its picture ni-1: the three groups) with the
//      stock job as a row of its own in «عند المطابع والورش», and the same row on Monday in «رجعت ومستنية الفحص».
const b = require('./base');

const { T, n, tag, noteNo, code, ico, btn, row, rule, card, sep, isNew, NM, PLACES, star } = b;
const r = (icon, html, cls = '') => rule(icon, html, `ni-r ${cls}`.trim());

/** The mug's small picture (a drawing, for the pictures only). */
const mugSvg = (word) => `<svg viewBox="0 0 300 300" width="300" height="300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="300" height="300" fill="#f1f3f6"/><path d="M205 115h22a38 38 0 0 1 0 76h-22" fill="none" stroke="#c3c8d2" stroke-width="16"/><rect x="72" y="80" width="140" height="160" rx="16" fill="#fff" stroke="#c3c8d2" stroke-width="3"/><text x="142" y="168" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="26" fill="#d1453b">${word}</text></svg>`;
const MUG = () => b.dataUri(mugSvg('♥ DAD'));
const TEE_BLACK = () => b.dataUri(b.art('ebda3', { shirt: '#20232b', ink: '#f6cf4b' }));
const TEE_WHITE = () => b.dataUri(b.art('ebda3', { shirt: '#ffffff', ink: '#2a44b8' }));
const CAP = () => b.dataUri(`<svg viewBox="0 0 300 300" width="300" height="300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="300" height="300" fill="#f1f3f6"/><path d="M60 190a90 80 0 0 1 180 0z" fill="#20232b"/><path d="M150 190h120a10 10 0 0 1 0 18H150z" fill="#20232b"/><text x="150" y="168" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="28" fill="#f6cf4b">★</text></svg>`);

const READY = () => T('مج «أحسن أب في الدنيا»', 'Mug “Best dad ever”');
const DUE = () => T('الإثنين ٢١ ديسمبر', 'Mon 21 Dec');

/** Which option, said on top of each picture. */
const which = (k, title, text, mine = false) => `<div class="wcard ni-opt-${k}"><div class="whead"><h2>${title}${mine ? ` ${tag(T('اقتراحنا', 'Our proposal'), 'green')}` : ''}<small>${T('سؤال ٢: الشغلانة للمخزون بتتابع فين؟ نفس الشغلانة بتاعة صورة ٥.', 'Question 2: where is a stock job followed? The same stock job as picture 5.')}</small></h2></div><p class="ni-p">${text}</p></div>`;

/** The good and the less good of an option, and who builds it. */
const weigh = (good, less, who) => card(T('الحلو واللي ناقص', 'For and against'), `<div class="wrows">
    ${good.map((x) => row(ico('👍', 'green'), x[0], x[1])).join('')}
    ${less.map((x) => row(ico('👎', 'amber'), x[0], x[1])).join('')}
    ${row(ico('🛠️', 'blue'), who[0], who[1])}
  </div>`);

// ---------------------------------------------------------------- 8a: in «المخزن» only
function optionA() {
  const take = btn(T('استلم منهم', 'Take back'), 'btn-dark');
  const out = card(T('عند المطابع والورش دلوقتي', 'At printers & workshops now'), `<div class="wrows">
      ${row(ico('🏭', 'violet'), `${noteNo('WS-0026')} ${b.placeTag('main', 'from')} ${tag(T('للمخزون', 'For stock'), 'violet')}`, `${NM.nour()}${sep()}${T(`٢٤ ${READY()}`, `24 × ${READY()}`)}${sep()}${T(`راجعة ${DUE()}`, `due back ${DUE()}`)}`, `<div class="wacts">${take}</div>`)}
      ${row(ico('🧾', 'green'), `${noteNo('WS-0024')} ${b.placeTag('main', 'from')}`, `${NM.nour()}${sep()}${T(`لـ ${code('POD-1409')} و${code('POD-1412')}`, `for ${code('POD-1409')} and ${code('POD-1412')}`)}${sep()}${T('راجعة السبت ١٩ ديسمبر', 'due back Sat 19 Dec')}`, `<div class="wacts">${take}</div>`)}
    </div>
    ${r('📍', T('«المخزن» ← «المطابع والورش»: الشغلانة للمخزون بإيصالها، جنب إيصالات طلبات العملاء، وعليها «للمخزون».', '“Warehouse” → “Printers & workshops”: the stock job with its slip, next to the customer orders’ slips, marked “For stock”.'))}`,
  { sub: T('١. في «المطابع والورش»', '1. In “Printers & workshops”') });

  const item = card(T('صفحة الصنف الجاهز', 'The ready item’s page'), `<div class="wrows">
      ${row(ico('☕', 'blue'), `${NM.ready()}`, `${code('R-MUG-DAD')}${sep()}${T('على رف الرئيسي ٣، وحد التنبيه ١٠', '3 on Main’s shelf, warning level 10')}`, `<div class="q">${tag(T('قرب يخلص', 'Running low'), 'amber')}</div>`)}
      ${row(ico('🏭', 'violet'), T(`٢٤ بيتعملوا عند ${NM.nour()}`, `24 being made at ${NM.nour()}`), `${noteNo('WS-0026')}${sep()}${T(`راجعين ${DUE()}`, `due back ${DUE()}`)}`, `<div class="q"><b>+${n(24)}</b></div>`)}
    </div>`, { sub: T('٢. اللي بيفتح الصنف بيعرف إن فيه ٢٤ جايين', '2. Whoever opens the item sees 24 on the way') });

  const home = card(T('«الرئيسية» يوم ما تكون راجعة', '“Home” on the day it is due'), `<div class="wrows">
      ${row(ico('↩️', 'blue'), T(`${noteNo('WS-0026')} راجعة النهارده من ${NM.nour()}`, `${noteNo('WS-0026')} due back today from ${NM.nour()}`), T(`٢٤ ${READY()} للمخزون${sep()}الإثنين ٢١ ديسمبر`, `24 × ${READY()} for stock${sep()}Mon 21 Dec`), `<div class="wacts">${take}</div>`)}
    </div>
    ${r('⏰', T('لو عدّى يومها ومرجعتش: بتفضل هنا وعليها «متأخرة»، زي أي إيصال.', 'If its day passes and it is not back: it stays here marked “Late”, like any slip.'))}`,
  { sub: T('٣. في «مطلوب النهارده» عند أمين المخزن والإدارة', '3. Under “To do today” for the storekeeper and Management') });

  const who = card(T('مين بيشوفها؟', 'Who sees it?'), `<div class="wrows">
      ${row(ico('✓', 'green'), T('الإدارة', 'Management'), T('بتبدأها من صفحة الصنف، وبتشوفها في «المخزن» كله', 'Starts it from the item’s page and sees it all over “Warehouse”'))}
      ${row(ico('✓', 'green'), T(`أمين المخزن (${NM.keeper()})`, `The storekeeper (${NM.keeper()})`), T('بيسلّم الخامة، وبيستلم القطع الجاهزة على الرف', 'Hands over the blanks and takes the ready pieces onto the shelf'))}
      ${row(ico('✓', 'green'), T(`التشغيل اللي معاهم صلاحية التسليم (${NM.ahmed()})`, `Operations with the hand-over tick (${NM.ahmed()})`), T('من «المخزن»', 'From “Warehouse”'))}
      ${row(ico('✕', 'red'), T('اللي بيتابع المطابع من «الإنتاج» بس', 'Whoever follows the printers from “Production” only'), T('مش هيلاقيها هناك: لازم يفتح «المخزن»', 'Won’t find it there: has to open “Warehouse”'))}
    </div>`);

  const stat = (num, label) => `<div class="ni-stat"><b>${n(num)}</b><span>${label}</span></div>`;
  const prod = card(T('«الإنتاج» زي ما هو', '“Production” as it is'), `
    <div class="ni-stats">${stat(3, T('مستني يتبعت', 'Waiting to be sent'))}${stat(3, T('عند المطابع والورش', 'At printers & workshops'))}${stat(1, T('رجعت ومستنية الفحص', 'Back, to check'))}</div>
    ${r('ⓘ', T('الأرقام دي طلبات العملاء بس (صورة الشات الرئيسي ni-1). الـ٢٤ مج مش محسوبين فيها، ومش في «اليوم».', 'These count customer orders only (the main chat’s picture ni-1). The 24 mugs are not counted in them, nor in “Today”.'))}`,
  { sub: T('للطلبات بس', 'Orders only') });

  const pros = weigh(
    [
      [T('«الإنتاج» بيفضل للطلبات بس', '“Production” stays for orders only'), T('أرقامه بتقول على طول قد إيه شغل عملاء عند المطابع ومتأخر.', 'Its numbers say at once how much customer work is out and late.')],
      [T('بيتبني أسرع', 'Built sooner'), T('كله شغل «المخزن» (الشات ده)، من غير ما نستنى الشات الرئيسي يغيّر «الإنتاج».', 'All of it is “Warehouse” work (this chat), with no wait for the main chat to change “Production”.')],
    ],
    [[T('مكانين للمتابعة', 'Two places to follow'), T('اللي بيتابع المطابع من «الإنتاج» بس مش هيشوف الشغلانة دي.', 'Whoever follows the printers from “Production” only won’t see this job.')]],
    [T('مين بيبنيه', 'Who builds it'), T('«المخزن» لوحده، بعد ما مرحلة ٢ بتاعة الشات الرئيسي (الإرسال والاستلام) تشتغل.', '“Warehouse” alone, once the main chat’s stage 2 (send and back) is live.')],
  );

  return b.page({
    on: 'ws', at: 'main', who: 'mgmt',
    lead: T('الخيار أ: الشغلانة للمخزون بتتابع من «المخزن» بس.', 'Option A: a stock job is followed from “Warehouse” only.'),
    body: `${which('a', T('الخيار أ: في «المخزن» بس', 'Option A: in “Warehouse” only'), T('الشغلانة للمخزون بتتعمل وتتتابع من «المخزن»: في «المطابع والورش» بإيصالها، وفي صفحة الصنف الجاهز، وفي «الرئيسية» يوم ما ترجع. «الإنتاج» بيفضل لطلبات العملاء بس.', 'A stock job is started and followed from “Warehouse”: in “Printers & workshops” with its slip, on the ready item’s page, and on “Home” on the day it is due. “Production” stays for customer orders only.'), true)}
      <div class="g2"><div class="stack">${out}${item}${home}</div><div class="stack">${who}${prod}${pros}</div></div>`,
  });
}

// ---------------------------------------------------------------- 8b: also in «الإنتاج»
/** One row of «الإنتاج», in its real markup (admin.js row()), as the main chat's picture ni-1 draws it. */
function qrow({ img, name, pills = '', house = '', sub, acts, cls = '' }) {
  return `<div class="card queue-row ${cls}"><img src="${img}" alt="">
      <div><strong>${name}</strong> ${pills}
        ${house ? `<div class="house-line">${house}</div>` : ''}
        <div class="muted small">${sub}</div>
      </div>
      <div class="queue-actions">${acts}</div>
    </div>`;
}
const pill = (cls, text) => `<span class="pill ${cls}">${text}</span>`;
const details = () => `<button class="btn btn-sm" type="button">${T('التفاصيل والملفات', 'Details & files')}</button>`;
const primary = (label) => `<button class="btn btn-sm btn-primary" type="button">${label}</button>`;
const showOrder = () => `<button class="link-btn small" type="button">${T('اعرض الطلب', 'Show the order')}</button>`;
const single = () => pill('ord-tag', T('منتج واحد: يتشحن أول ما يخلص', 'Single item: ships when done'));
const proc = (p) => pill(`proc-tag proc-${p}`, p === 'embroidery' ? T('تطريز', 'Embroidery') : T('طباعة', 'Print'));
const place = (name) => pill('ni-place', `🏭 <bdi>${name}</bdi>`);
const due = (text, late = false) => pill(late ? 'late-pill' : 'house-due', text);
const forStock = () => pill('ni-stockp', T('للمخزون، مش لطلب', 'For stock, not an order'));

function group(k, title, count, sub, rows) {
  return `<div data-ni-group="${k}"><h2 class="q-h ni-group-h">${title} <span class="ni-count">${n(count)}</span></h2><p class="ni-sub">${sub}</p><div class="queue-list">${rows}</div></div>`;
}

function optionB() {
  const chip = (k, num, label, on = false) => `<button type="button" class="card stat stat-act stat-${k} has${on ? ' on' : ''}"><b>${n(num)}</b><span>${label}</span></button>`;
  const stats = `<div class="stats" role="group"><button type="button" class="card stat stat-act stat-all on"><span>${T('الكل', 'All')}</span></button>${chip('print', 3, T('مستني يتبعت', 'Waiting to be sent'))}${chip('printing', 4, T('عند المطابع والورش', 'At printers & workshops'))}${chip('back', 1, T('رجعت ومستنية الفحص', 'Back, to check'))}<button type="button" class="card stat stat-act stat-stock has"><b>${n(1)}</b><span>${T('للمخزون', 'For stock')}</span><span class="ni-new">${T('جديد', 'New')}</span></button></div>`;

  const stockRow = qrow({
    cls: 'ni-stockrow',
    img: MUG(),
    name: T(`${READY()} × ٢٤`, `${READY()} × 24`),
    pills: `${proc('print')} ${forStock()} <span class="ni-new">${T('جديد', 'New')}</span>`,
    house: `${place(NM.nour())} ${due(T(`معادها ${DUE()}`, `Due ${DUE()}`))} ${pill('house-days', T('بره من النهارده', 'Out since today'))}`,
    sub: `${code('WS-0026')}${sep()}${T('شغلانة للمخزون: مفيش عميل ولا شحن. لما ترجع سليمة بتدخل رف الرئيسي ⭐، مش التغليف.', 'A stock job: no customer and no shipping. Back good, it goes onto Main’s shelf ⭐, not to packing.')}`,
    acts: `${details()}${primary(T('استلمناها', 'It came back'))}`,
  });
  const out = [
    stockRow,
    qrow({ img: TEE_BLACK(), name: T('تيشيرت كلاسيك', 'Classic T-shirt'), pills: `${proc('print')} ${single()}`, house: `${place(NM.nour())} ${due(T('معادها السبت ١٩ ديسمبر', 'Due Sat 19 Dec'))} ${pill('house-days', T('بره من النهارده', 'Out since today'))}`, sub: `${code('POD-1409')}${sep()}${T('أسود، M × ٥', 'black, M × 5')} ${showOrder()}`, acts: `${details()}${primary(T('استلمناها', 'It came back'))}` }),
    qrow({ img: TEE_WHITE(), name: T('تيشيرت كلاسيك', 'Classic T-shirt'), pills: `${proc('print')} ${single()}`, house: `${place(NM.nour())} ${due(T('معادها السبت ١٩ ديسمبر', 'Due Sat 19 Dec'))} ${pill('house-days', T('بره من النهارده', 'Out since today'))}`, sub: `${code('POD-1412')}${sep()}${T('أبيض، L × ٨', 'white, L × 8')} ${showOrder()}`, acts: `${details()}${primary(T('استلمناها', 'It came back'))}` }),
    qrow({ img: CAP(), name: T('كاب مطرّز', 'Embroidered cap'), pills: `${proc('embroidery')} ${single()}`, house: `${place(NM.fan())} ${due(T('معادها الجمعة ١٨ ديسمبر', 'Due Fri 18 Dec'))} ${pill('house-days', T('بره من يومين', 'Out for 2 days'))}`, sub: `${code('POD-1414')}${sep()}${T('أسود × ٢', 'black × 2')} ${showOrder()}`, acts: `${details()}${primary(T('استلمناها', 'It came back'))}` }),
  ].join('');

  const backRow = qrow({
    cls: 'ni-stockrow',
    img: MUG(),
    name: T(`${READY()} × ٢٤`, `${READY()} × 24`),
    pills: `${proc('print')} ${forStock()}`,
    house: pill('ni-back', T(`رجعت من <bdi>${NM.nour()}</bdi>: افحصها`, `Back from <bdi>${NM.nour()}</bdi>: check it`)),
    sub: `${code('WS-0026')}${sep()}${T('السليمة بتدخل رف الرئيسي ⭐ قطع جاهزة (٣ ← ٢٧)، والبايظ أو الناقص على المطبعة/الورشة زي أي شغلانة.', 'The good ones go onto Main’s shelf ⭐ as ready-made pieces (3 → 27); spoiled or missing is charged to the printer or workshop, as any job.')}`,
    acts: `${details()}<button class="btn btn-sm btn-primary" type="button">${T('سليمة ✓: على الرف', 'Good ✓: onto the shelf')}</button><button class="btn btn-sm" type="button">${T('فيه مشكلة', 'A problem')}</button>`,
  });

  const explain = `<div class="whm ni-qwhm">${which('b', T('الخيار ب: كمان في «الإنتاج»', 'Option B: also in “Production”'), T('نفس الشغلانة بتظهر كمان في «الإنتاج» (صورة الشات الرئيسي ni-1) كسطر لوحده، جنب شغل العملاء، وعليها «للمخزون، مش لطلب». في «المخزن» بتفضل زي الخيار أ.', 'The same job also shows in “Production” (the main chat’s picture ni-1) as a row of its own, next to customers’ work, marked “For stock, not an order”. In “Warehouse” it stays as in option A.'))}</div>`;

  const pros = `<div class="whm ni-qwhm">${weigh(
    [[T('كل اللي عند المطابع في لستة واحدة', 'Everything at the printers in one list'), T('اللي بيتابع المطابع من «الإنتاج» بيشوف الشغلانة دي كمان، ولو اتأخرت بتبان «متأخرة» زي أي شغلانة.', 'Whoever follows the printers from “Production” sees this job too; late, it shows “Late” like any job.')]],
    [
      [T('الأرقام بتتلخبط شوية', 'The numbers mix a little'), T('«عند المطابع والورش ٤» = ٣ طلبات + ١ للمخزون. علشان كده فيه زرار «للمخزون» لوحده.', '“At printers & workshops 4” = 3 orders + 1 for stock. That is why “For stock” has a button of its own.')],
      [T('بياخد وقت أطول', 'Takes longer'), T('«الإنتاج» وكارت الشغلانة لازم يتعلّموا يعرضوا شغلانة من غير طلب ولا عميل ولا شحن.', '“Production” and the job card have to learn to show a job with no order, no customer and no shipping.')],
    ],
    [T('مين بيبنيه', 'Who builds it'), T('«المخزن» بيبني الشغلانة والإيصال والرف (زي الخيار أ)، والشات الرئيسي بيضيفها في «الإنتاج» وأرقامه.', '“Warehouse” builds the job, the slip and the shelf (as option A); the main chat adds it to “Production” and its numbers.')],
  )}</div>`;

  return `<p class="ni-proto">${T('صورة مقترحة للموافقة · مفيش طباعة عندنا: كل الشغل عند المطابع والورش · الأرقام والأسماء كلها أمثلة', 'A proposed picture for approval · no printing in house: every job is made at printers & workshops · every number and name is an example')}</p>
    ${explain}
    ${stats}
    ${group('unsent', T('مستني يتبعت', 'Waiting to be sent'), 3, T('٣ طلبات، زي صورة الشات الرئيسي (مش مرسومة هنا).', '3 orders, as in the main chat’s picture (not drawn here).'), '')}
    ${group('out', T('عند المطابع والورش', 'At printers & workshops'), 4, T('٣ طلبات عملاء + شغلانة للمخزون. لما توصلك دوس «استلمناها».', '3 customer orders + a stock job. When it reaches you, press “It came back”.'), out)}
    <h3 class="ni-later">📅 ${T('يوم الإثنين ٢١ ديسمبر لما ترجع:', 'On Monday 21 Dec, when it comes back:')}</h3>
    ${group('back', T('رجعت ومستنية الفحص', 'Back, to check'), 1, T('افحص كل قطعة: شغل العملاء السليم بيروح للتغليف، والشغلانة للمخزون السليمة بتروح على الرف.', 'Check each piece: customers’ good work goes to packing; a stock job’s good pieces go onto the shelf.'), backRow)}
    ${pros}`;
}

const CSS = `
.whm .ni-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 12px}
.whm .ni-stat{border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center;background:#fff}
.whm .ni-stat b{display:block;font-size:22px}
.whm .ni-stat span{display:block;font-size:13px;color:var(--ink2);line-height:1.4}
.whm .wrow .wacts{flex:none}
.ni-new{display:inline-block;margin-inline-start:6px;padding:1px 8px;border-radius:6px;background:#e0522d;color:#fff;font-size:12px;font-weight:700;vertical-align:middle;line-height:1.6}
.ni-group-h{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px}
.ni-group-h .ni-count{display:inline-flex;align-items:center;justify-content:center;min-width:28px;height:28px;padding:0 8px;border-radius:999px;background:#171a21;color:#fff;font-size:15px}
.ni-sub{margin:-4px 0 10px;font-size:14px;color:var(--muted,#5b6170)}
.ni-place{background:#efeafd;color:#4b2fa6;font-weight:700}
.ni-back{background:#fff3d6;color:#8a5a00;font-weight:700}
.ni-stockp{background:#ede7ff;color:#5b2fd0;font-weight:700;border:1px dashed #7b5be0}
.ni-later{margin:6px 0 10px;font-size:16px}
body.na #tab-queue [data-ni-group]>.queue-list{display:block;background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden;margin:0 0 22px}
body.na #tab-queue [data-ni-group]>.queue-list:empty{display:none}
body.na #tab-queue .queue-row.ni-stockrow{box-shadow:inset 0 0 0 2px #7b5be0;background:#faf8ff}
body.na #tab-queue .stat-stock .ni-new{margin-inline-start:4px}
#tab-queue .ni-qwhm .wcard{margin-bottom:14px}
#tab-queue .queue-actions .btn{min-height:44px}
@media (max-width:700px){
 .whm .ni-stats{grid-template-columns:minmax(0,1fr)}
 .whm .wrow{flex-wrap:wrap}
 .whm .wrow .wacts{flex-basis:100%}
 .whm .wrow .wacts .btn{flex:1 1 auto;min-height:44px}
}`;

module.exports = {
  SCREENS: [
    { n: '8a', id: 'stockjob-a', html: () => optionA() },
    { n: '8b', id: 'stockjob-b', tab: 'queue', html: () => optionB() },
  ],
  CSS,
};
