'use strict';
// Picture 3: one item's page with several places (places-plan.md §4.3): the plain cotton T-shirt, as Management sees it.
//  3a: the page: stock per place (rows) × size × colour, each place's minimum small under each number, reserved at Main
//      (the production place), what is on the way between our places and at printers & workshops, the total; the shelf
//      per place; its value per place (Management & Finance only); its moves with a place column. On a phone the grid
//      becomes one card per place.
//  3b: «حدود الأماكن»: each place's minimum per size × colour, and the company-wide level that «قائمة الشراء» uses
//      (proposed: the sum of the places' minimums, unless written by hand), with what it means with today's numbers.
// Small facts this picture adds to base.js's story: the shelves (Main «رف A3», Nasr City «رف ٢-ب»), the hand-over to
// Al Nour WS-0019 (14 Dec, from Main, by Mahmoud) and TR-0005's sender (Mahmoud) and counter (Karim).
const b = require('./base');

const { T, n, egp, tag, mgTag, noteNo, code, table, rule, card, dots, isNew, placeTag, star, NM, PLACES, SIZES, STORY } = b;
const TEE = STORY.tee;
const COLOURS = [['white', '#ffffff'], ['black', '#20232b']];

// ---- Local helpers (not in base.js) ----
/** Pieces in their Arabic forms: قطعة واحدة، قطعتين، ٣–١٠ قطع، ١١+ قطعة. */
const pcs = (k) => T(k === 1 ? 'قطعة واحدة' : k === 2 ? 'قطعتين' : k <= 10 ? `${n(k)} قطع` : `${n(k)} قطعة`, k === 1 ? '1 piece' : `${n(k)} pieces`);
/** Money as the dashboard writes it: decimals only when there are some. */
const money = (v) => egp(v, v % 1 ? 2 : 0);
/** A signed number read left to right in both languages («−٦»), as the reports' `signed`. */
const sgn = (v) => (v < 0 ? `<bdi class="l">−${n(-v)}</bdi>` : n(v));
/** A cell's parts kept in one flow (a phone's stacked table lays a cell's children side by side), as the reports' `flow`. */
const flow = (html) => `<span class="pl-cell">${html}</span>`;
const sw = (hex) => `<span class="sw" style="background:${hex}" aria-hidden="true"></span>`;
const colourName = (c) => NM[c]();
const Colour = (c) => { const x = NM[c](); return x.charAt(0).toUpperCase() + x.slice(1); };
const minW = () => T('الحد', 'min');
/** The shelf of the item in each place (kept per place; the QR label is the same everywhere). */
const LOC = { main: () => T(`رف ${code('A3')}`, 'Shelf A3'), nasr: () => T('رف ٢-ب', 'Shelf 2-B') };
const placeName = (k) => `${PLACES[k].name()}${PLACES[k].star ? ` ${star()}` : ''}`;
const arrow = () => `<span class="pl-arrow">${T('←', '→')}</span>`;
const way = (from, to) => `<span class="pl-way">${from}${arrow()}${to}</span>`;
const nourTag = () => `<span class="pl-tag pl-house">🏭 ${NM.nour()}</span>`;

// ---- The story's numbers for the T-shirt ----
const shelf = (p, c, z) => TEE.at[p][c][z];
const res = (p, c, z) => ((TEE.reserved[p] || {})[c] || {})[z] || 0;
const onWay = (c, z) => (TEE.way[c] || {})[z] || 0;
const atNour = (c, z) => (TEE.nour[c] || {})[z] || 0;
const sumPlace = (p) => COLOURS.reduce((s, [c]) => s + SIZES.reduce((t, z) => t + shelf(p, c, z), 0), 0);
const sumBy = (f) => COLOURS.reduce((s, [c]) => s + SIZES.reduce((t, z) => t + f(c, z), 0), 0);
const total = (c, z) => shelf('main', c, z) + shelf('nasr', c, z) + onWay(c, z) + atNour(c, z);
const Q = { main: sumPlace('main'), nasr: sumPlace('nasr'), way: sumBy(onWay), nour: sumBy(atNour) };
Q.all = Q.main + Q.nasr + Q.way + Q.nour; // 129 + 77 + 6 + 20 = 232
const RES = sumBy((c, z) => res('main', c, z)); // 13

/** A place's cell: on the shelf (big), the place's minimum (small), reserved when there is some; marked at or under. */
function placeCell(p, c, z) {
  const s = shelf(p, c, z);
  const r = res(p, c, z);
  const mn = TEE.min(p, c, z);
  const a = s - r;
  const cls = a < 0 ? 'out' : a <= mn ? 'low' : '';
  return `<td class="${cls}"><b>${n(s)}</b><small>${minW()} ${n(mn)}</small>${r ? `<small class="pl-res">${T('محجوز', 'res.')} ${n(r)}</small>` : ''}</td>`;
}
const nil = () => '<td class="pl-nil"><b>—</b></td>';
const moveCell = (v, sub = '') => (v ? `<td><b>${n(v)}</b>${sub ? `<small>${sub}</small>` : ''}</td>` : nil());
const head2 = (first = '<th class="c" rowspan="2"></th>', last = `<th class="pl-tch" rowspan="2">${T('المجموع', 'Total')}</th>`) => `<tr>${first}${COLOURS.map(([c, hex]) => `<th class="pl-ch" colspan="4">${sw(hex)}${Colour(c)}</th>`).join('')}${last}</tr><tr>${COLOURS.map(() => SIZES.map((z) => `<th>${z}</th>`).join('')).join('')}</tr>`;
const label = (icon, name, sub, extra = '') => `<th class="c pl-pl"><span>${icon} ${name}</span>${sub ? `<small>${sub}</small>` : ''}${extra}</th>`;
const totCell = (v) => `<td class="pl-tot"><b>${n(v)}</b></td>`;
const cols = (first, last = 'pl-ct') => `<colgroup><col class="${first}">${'<col>'.repeat(8)}${last ? `<col class="${last}">` : ''}</colgroup>`;

/** 3a on a computer: one table, a row per place. */
function gridWide() {
  const rows = [
    `<tr>${label('📍', placeName('main'), LOC.main())}${COLOURS.map(([c]) => SIZES.map((z) => placeCell('main', c, z)).join('')).join('')}${totCell(Q.main)}</tr>`,
    `<tr>${label('📍', placeName('nasr'), LOC.nasr())}${COLOURS.map(([c]) => SIZES.map((z) => placeCell('nasr', c, z)).join('')).join('')}${totCell(Q.nasr)}</tr>`,
    `<tr class="pl-move">${label('🚚', T('في الطريق بين أماكننا', 'On the way between our places'), `${code('TR-0007')} ${T('الرئيسي ← مدينة نصر', 'Main → Nasr City')}`)}${COLOURS.map(([c]) => SIZES.map((z) => moveCell(onWay(c, z), T('لمدينة نصر', 'to Nasr City'))).join('')).join('')}${totCell(Q.way)}</tr>`,
    `<tr class="pl-out">${label('🏭', T('عند المطابع والورش', 'At printers & workshops'), NM.nour())}${COLOURS.map(([c]) => SIZES.map((z) => moveCell(atNour(c, z))).join('')).join('')}${totCell(Q.nour)}</tr>`,
    `<tr class="pl-sum">${label('', `<b>${T('المجموع', 'Total')}</b>`, T('كل مكان فيه حاجة', 'Everywhere it is'))}${COLOURS.map(([c]) => SIZES.map((z) => `<td><b>${n(total(c, z))}</b></td>`).join('')).join('')}${totCell(Q.all)}</tr>`,
  ];
  return `<div class="grid-wrap"><table class="vg pl-pg">${cols('pl-c1')}${head2()}${rows.join('')}</table></div>`;
}

/** 3a on a phone: one card per place, its sizes × colours in a small grid. */
function gridPhone() {
  const mini = (cell) => `<div class="grid-wrap"><table class="vg pl-mini"><colgroup><col class="pl-cm">${'<col>'.repeat(4)}</colgroup><tr><th class="c"></th>${SIZES.map((z) => `<th>${z}</th>`).join('')}</tr>${COLOURS.map(([c, hex]) => `<tr><th class="c">${sw(hex)}<span class="wh-sr">${colourName(c)}</span></th>${SIZES.map((z) => cell(c, z)).join('')}</tr>`).join('')}</table></div>`;
  const ph = (title, sub, q, cls = '') => `<div class="pl-ph"><div><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div><div class="q ${cls}"><b>${n(q)}</b><small>${T('قطعة', 'pieces')}</small></div></div>`;
  return `<div class="pl-pcards">
    <div class="pl-pcard">${ph(`📍 ${placeName('main')}`, LOC.main(), Q.main)}${mini((c, z) => placeCell('main', c, z))}</div>
    <div class="pl-pcard">${ph(`📍 ${placeName('nasr')}`, LOC.nasr(), Q.nasr)}${mini((c, z) => placeCell('nasr', c, z))}</div>
    <div class="pl-pcard pl-move">${ph(`🚚 ${T('في الطريق بين أماكننا', 'On the way between our places')}`, `${code('TR-0007')} ${T('الرئيسي ← مدينة نصر', 'Main → Nasr City')}`, Q.way)}<p class="pl-pline">${sw('#ffffff')}${T('أبيض S ×٦', 'White S ×6')}</p></div>
    <div class="pl-pcard pl-out">${ph(`🏭 ${T('عند المطابع والورش', 'At printers & workshops')}`, NM.nour(), Q.nour)}<p class="pl-pline">${sw('#ffffff')}${T('أبيض M ×١٠، أبيض L ×١٠', 'White M ×10, white L ×10')}</p></div>
    <div class="pl-pcard pl-sum">${ph(T('المجموع', 'Total'), T('كل مكان فيه حاجة', 'Everywhere it is'), Q.all)}${mini((c, z) => `<td><b>${n(total(c, z))}</b></td>`)}</div>
  </div>`;
}

const legend = () => `<div class="legend">
  <span>${T('الرقم الكبير = اللي على الرف · تحته حد المكان', 'Big number = on the shelf · under it, the place’s minimum')}</span>
  <span><i style="background:#fff8e6;border-color:#f3d48a"></i>${T('قرب يخلص: المتاح وصل لحد مكانه أو أقل', 'Low: available at or under its place’s minimum')}</span>
  <span><i style="background:#fdf3f2;border-color:#f0b8b1"></i>${T('المحجوز أكتر من اللي على الرف', 'More reserved than on the shelf')}</span>
  <span>⭐ ${T('الطلبات بتتحجز وتتصرف من الرئيسي (مكان الإنتاج)، فالمحجوز بيبان هناك بس', 'Orders are reserved and issued at Main (the production place), so reserved shows there only')}</span>
  <span>📍 ${T('الرف لكل مكان لوحده · ملصق الـ QR هو هو في كل مكان', 'The shelf is per place · the QR label is the same in every place')}</span>
</div>`;

const backBtn = (label2) => `<div class="wh-it-top"><button type="button" class="btn btn-sm wh-it-back">${T('→', '←')} ${label2}</button></div>`;
const itemHead = (acts) => `<div class="whead"><h2><span class="wh-it-name">${NM.tee()}</span> ${tag(T('خامة سادة', 'Blank'), 'blue')}<small>${dots([T('مربوط بالمنتج «تيشيرت كلاسيك»', 'Linked to the product “Classic T-Shirt”'), `${T('كود', 'code')} ${code('1001')}`, T('الوحدة: قطعة', 'unit: piece'), T('الحد لكل مكان، وحد الشركة كلها مجموعهم', 'a minimum per place; the company-wide level is their sum')])}</small></h2>${acts}</div>`;

// ---------------------------------------------------------------- 3a
function itemPage(phone) {
  const acts = `<div class="wacts">${b.btn(`📷 ${T('امسح', 'Scan')}`)}${b.btn(T('اطبع ملصقات', 'Print labels'))}${b.btn(`📏 ${T('حدود الأماكن', 'Place minimums')}`)}${b.btn(T('عدّل', 'Edit'))}</div>`;
  const refill = `<div class="rule warn pl-rbtn"><span aria-hidden="true">🔁</span><span><b>${T('٣ سطور تحت حد مكانها', '3 lines under their place’s minimum')}</b>${isNew()}: ${T('الرئيسي أبيض L وأسود L، ومدينة نصر أسود M. ٣١ قطعة تيجي بتحويل من مكان فيه زيادة، و٣ قطع بس في قائمة الشراء.', 'Main white L and black L, Nasr City black M. 31 pieces can come by transfer from a place with spare; only 3 pieces are on the “to buy” list.')}</span>${b.btn(T('اقتراحات التحويل', 'Refill suggestions'), 'btn-dark')}</div>`;
  const nums = `<div class="wnums" style="margin-bottom:12px">
    ${b.numBox(n(Q.main + Q.nasr), T('على الرف', 'On the shelf'), T(`في مكانين: الرئيسي ${n(Q.main)}، مدينة نصر ${n(Q.nasr)}`, `In 2 places: Main ${Q.main} · Nasr City ${Q.nasr}`))}
    ${b.numBox(n(RES), T('محجوز', 'Reserved'), T('في الرئيسي ⭐ لطلبات مدفوعة لسه متصرفتش', 'At Main ⭐ for paid orders not issued yet'))}
    ${b.numBox(n(Q.main + Q.nasr - RES), T('متاح', 'Available'), T('الرف − المحجوز', 'Shelf − reserved'), 'good')}
    ${b.numBox(n(Q.way), T('في الطريق بين أماكننا', 'On the way between our places'), `${code('TR-0007')} ${T('من الرئيسي لمدينة نصر', 'from Main to Nasr City')}`)}
    ${b.numBox(n(Q.nour), T('عند المطابع والورش', 'At printers & workshops'), NM.nour())}
  </div>`;
  const grid = `<h3 class="pl-h3">${T('في كل مكان، بالمقاس واللون', 'In each place, by size × colour')}${isNew()}</h3>${phone ? gridPhone() : gridWide()}${legend()}`;

  const P = STORY.tee.price;
  const value = card(`${T('قيمته', 'Its value')}${isNew()}`, table([[T('المكان', 'Place')], [T('الكمية', 'Qty'), 'n'], [T('القيمة', 'Value'), 'n']], [
    { cells: [flow(`📍 ${placeName('main')}`), n(Q.main), money(Q.main * P)] },
    { cells: [flow(`📍 ${placeName('nasr')}`), n(Q.nasr), money(Q.nasr * P)] },
    { cells: [`🚚 ${T('في الطريق', 'On the way')} ${code('TR-0007')}`, n(Q.way), money(Q.way * P)] },
    { cells: [`🏭 ${NM.nour()}`, n(Q.nour), money(Q.nour * P)] },
  ], [`<b>${T('الإجمالي', 'Total')}</b>`, pcs(Q.all), money(Q.all * P)], 'pl-val'), { sub: T(`بتكلفته: ${egp(P)} للقطعة`, `At cost: ${egp(P)} a piece`), side: mgTag() });

  const mode = card(T('طريقة التوفير', 'Supply mode'), `<div class="wrows">${b.row(tag(T('بنخزّنه', 'We stock it'), 'green'), T('كل المقاسات والألوان', 'Every size and colour'), T('على الرف · بيتحجز للطلبات المدفوعة في الرئيسي ⭐ · حد لكل مكان', 'On the shelf · reserved for paid orders at Main ⭐ · a minimum per place'))}</div><p class="muted small" style="margin:10px 0 0">${T('تغيير طريقة التوفير: الإدارة، أو اللي معاه صلاحية «يحدد طريقة التوفير».', 'Changing the supply mode: Management, or whoever has the “set the supply mode” tick.')}</p>`, { sub: T('على الصنف، وممكن تختلف لكل مقاس ولون · كل المنتجات اللي بتستخدمه بتمشي عليها', 'Set on the item, may differ per size × colour · every product using it follows') });

  const mv = (v) => `<span class="n"><bdi class="l">⇄ ${n(v)}</bdi></span>`;
  const moves = card(`${T('حركاته', 'Its moves')}${isNew()}`, table([[T('الإذن', 'Note')], [T('إيه', 'What')], [T('المكان', 'Place')], [T('مين', 'By')], [T('إمتى', 'When')], [T('الكمية', 'Qty'), 'n']], [
    { cells: [`${noteNo('TR-0007')} ${tag(T('تحويل', 'Transfer'), 'violet')}`, flow(`${T('أبيض S ×٦', 'White S ×6')}<small>${T('في الطريق: كريم عادل يعدّه لما يوصل', 'On the way: Karim Adel counts it on arrival')}</small>`), way(placeTag('main', 'from'), placeTag('nasr', 'to')), NM.keeper(), T('النهارده ١٠:٤٠', 'Today 10:40'), mv(6)] },
    { cells: [`${noteNo('OUT-0231')} ${tag(T('صرف للإنتاج', 'Issue'), 'amber')}`, flow(`${T('أسود M ×٢ لطلب', 'Black M ×2 for')} ${code('POD-1405')}`), placeTag('main'), NM.keeper(), T('امبارح ١٦:٢٠', 'Yesterday 16:20'), `<span class="n"><bdi class="l">−${n(2)}</bdi></span>`] },
    { cells: [`${noteNo('WS-0019')} ${tag(T('تسليم لورشة', 'To workshop'), 'blue')}`, flow(`${T('أبيض M ×١٠، أبيض L ×١٠', 'White M ×10, white L ×10')}<small>${T('لسه بتوعنا لحد ما يرجعوا', 'Still ours until they come back')}</small>`), way(placeTag('main', 'from'), nourTag()), NM.keeper(), T('١٤ ديسمبر', '14 Dec'), mv(20)] },
    { cells: [`${noteNo('TR-0005')} ${tag(T('تحويل', 'Transfer'), 'violet')}`, flow(`${T('أسود L ×١٠', 'Black L ×10')}<small>${T('وصل كله: كريم عادل عدّه', 'All arrived: counted by Karim Adel')}</small>`), way(placeTag('main', 'from'), placeTag('nasr', 'to')), NM.keeper(), T('١٤ ديسمبر', '14 Dec'), mv(10)] },
  ]), { side: `<button type="button" class="wh-it-all">${T('آخر ٤، والكل في «التقارير»', 'Latest 4 · all in “Reports”')}</button>`, cls: 'pl-mt' });

  return b.page({
    on: 'items', at: 'all', who: 'mgmt',
    lead: T('كل صنف بنوعه (خامة سادة، مستلزمات طباعة، تغليف، جاهز)، وطريقة توفيره، وفين هو: في كل مكان من أماكننا، وفي الطريق بينهم، وعند المطابع والورش.', 'Each stock item with its kind (blank, printing supply, packaging, ready-made), how we get it, and where it is: in each of our places, on the way between them, and at printers & workshops.'),
    body: `${backBtn(T('كل الأصناف', 'All items'))}
      <div class="wcard wh-it-page">
        ${itemHead(acts)}
        ${refill}
        ${nums}
        ${grid}
      </div>
      <div class="g2 even">${value}${mode}</div>
      ${moves}
      <p class="muted small pl-foot">${T('⇄ = اتنقل من مكان لمكان: الصنف لسه بتاعنا، والمجموع زي ما هو.', '⇄ = moved from one place to another: still ours, the total unchanged.')}</p>`,
  });
}

// ---------------------------------------------------------------- 3b
/** The minimum the story gives each place (Main 10 everywhere; Nasr City 5, black M 15). */
const minOf = (p, c, z) => TEE.min(p, c, z);
const common = (p) => minOf(p, 'white', 'S');
const inCell = (p, c, z) => `<td class="inp"><span class="${minOf(p, c, z) !== common(p) ? 'pl-diff' : ''}">${n(minOf(p, c, z))}</span></td>`;
const autoCell = (c, z) => `<td class="pl-auto"><b>${n(minOf('main', c, z) + minOf('nasr', c, z))}</b><small>${n(minOf('main', c, z))} + ${n(minOf('nasr', c, z))}</small></td>`;
const quick = (p) => `<span class="pl-qf">${T('نفس الرقم للكل', 'Same for all')} <i>${n(common(p))}</i></span>`;

function minWide() {
  const rows = [
    `<tr>${label('📍', placeName('main'), '', quick('main'))}${COLOURS.map(([c]) => SIZES.map((z) => inCell('main', c, z)).join('')).join('')}</tr>`,
    `<tr>${label('📍', placeName('nasr'), '', quick('nasr'))}${COLOURS.map(([c]) => SIZES.map((z) => inCell('nasr', c, z)).join('')).join('')}</tr>`,
    `<tr class="pl-co">${label('🌐', `<b>${T('حد الشركة كلها', 'Company-wide level')}</b>`, `${T('لقائمة الشراء', 'For “to buy”')} ${tag(T('تلقائي', 'Automatic'))}`)}${COLOURS.map(([c]) => SIZES.map((z) => autoCell(c, z)).join('')).join('')}</tr>`,
  ];
  return `<div class="grid-wrap"><table class="vg pl-pg pl-mins">${cols('pl-c1', '')}${head2('<th class="c" rowspan="2"></th>', '')}${rows.join('')}</table></div>`;
}
function minPhone() {
  const mini = (cell) => `<div class="grid-wrap"><table class="vg pl-mini pl-mins"><colgroup><col class="pl-cm">${'<col>'.repeat(4)}</colgroup><tr><th class="c"></th>${SIZES.map((z) => `<th>${z}</th>`).join('')}</tr>${COLOURS.map(([c, hex]) => `<tr><th class="c">${sw(hex)}<span class="wh-sr">${colourName(c)}</span></th>${SIZES.map((z) => cell(c, z)).join('')}</tr>`).join('')}</table></div>`;
  const place = (p) => `<div class="pl-pcard"><div class="pl-ph"><div><b>📍 ${placeName(p)}</b></div>${quick(p)}</div>${mini((c, z) => inCell(p, c, z))}</div>`;
  return `<div class="pl-pcards">${place('main')}${place('nasr')}<div class="pl-pcard pl-sum"><div class="pl-ph"><div><b>🌐 ${T('حد الشركة كلها', 'Company-wide level')}</b><small>${T('لقائمة الشراء', 'For “to buy”')} ${tag(T('تلقائي', 'Automatic'))}</small></div></div>${mini(autoCell)}</div></div>`;
}

function minSheet(phone) {
  const help = `<div class="legend">
    <span>${T('فاضي = مفيش حد في المكان ده (ومفيش تنبيه تعبئة)', 'Empty = no minimum at that place (and no refill warning)')}</span>
    <span><i style="border:2px solid #171a21"></i>${T('رقم مختلف عن باقي السطر', 'A number that differs from the rest of the row')}</span>
    <span><i style="background:#f6f7f9;border:1px dashed #9aa1ad"></i>${T('حد الشركة = مجموع حدود الأماكن، إلا لو كتبت رقم بإيدك في خانة (بتتعلّم ✎، و«رجّعه تلقائي» يشيله)', 'Company-wide = the sum of the places’ minimums, unless you write a number by hand in a cell (marked ✎; “back to automatic” clears it)')}</span>
  </div>`;
  const buy = rule('🛒', T('<b>قائمة الشراء بتبص على كل أماكننا مع بعض</b>: لما المتاح في كل الأماكن مع بعض يقل عن حد الشركة، بنشتري الفرق. سطر تحت حد مكان واحد بس وفيه زيادة في مكان تاني؟ تحويل، مش شراء.', '<b>“To buy” looks at all our places together</b>: when what is available in all our places together is under the company-wide level, we buy the difference. A line under one place’s minimum while another place has spare? A transfer, not a purchase.'), 'pl-rule');
  const foot = `<div class="pl-save"><span class="muted small">${T('تغيير الحدود: الإدارة، أو اللي معاه صلاحية «يضيف ويعدّل الأصناف».', 'Changing the minimums: Management, or whoever has the “add and edit stock items” tick.')}</span><div class="wacts">${b.btn(T('إلغاء', 'Cancel'))}${b.btn(T('احفظ', 'Save'), 'btn-primary')}</div></div>`;
  const sheet = `<div class="wcard wh-it-page pl-minsheet">
    <div class="whead"><h2>${T('حدود الأماكن', 'Place minimums')}${isNew()}<small><b>${NM.tee()}</b></small><small>${T('أقل عدد يفضل في كل مكان من كل مقاس ولون. لما المتاح هناك يوصل له أو أقل: تنبيه «محتاج تعبئة» واقتراح تحويل من مكان فيه زيادة.', 'The fewest pieces each place should keep of each size × colour. When what is available there is at or under it: a refill warning and a suggested transfer from a place with spare.')}</small></h2></div>
    ${phone ? minPhone() : minWide()}
    ${help}
    ${buy}
    ${foot}
  </div>`;

  // With today's numbers: the lines under a place's minimum, the transfer, and what «to buy» gets.
  const av = (v, mn) => `<span class="wh-rep-tq"><b class="${v < 0 ? 'pl-bad' : v <= mn ? 'pl-low' : ''}">${sgn(v)}</b><small>${minW()} ${n(mn)}</small></span>`;
  const today = card(T('بأرقام النهارده', 'With today’s numbers'), table([
    [T('المقاس واللون', 'Size & colour')], [T('الرئيسي: المتاح', 'Main: available'), 'n'], [T('مدينة نصر: المتاح', 'Nasr City: available'), 'n'], [T('المتاح في أماكننا', 'Available in our places'), 'n'], [T('حد الشركة', 'Company-wide'), 'n'], [T('التحويل المقترح', 'Suggested transfer')], [T('للشراء', 'To buy'), 'n'],
  ], [
    { cells: [flow(`${sw('#ffffff')}${T('أبيض L', 'White L')}`), av(-6, 10), av(20, 5), n(14), n(15), flow(T('١٥ من مدينة نصر للرئيسي', '15 from Nasr City to Main')), `<b>${n(1)}</b>`] },
    { cells: [flow(`${sw('#20232b')}${T('أسود L', 'Black L')}`), av(4, 10), av(9, 5), n(13), n(15), flow(T('٤ من مدينة نصر للرئيسي', '4 from Nasr City to Main')), `<b>${n(2)}</b>`] },
    { cells: [flow(`${sw('#20232b')}${T('أسود M', 'Black M')}`), av(35, 10), av(3, 15), n(38), n(25), flow(T('١٢ من الرئيسي لمدينة نصر', '12 from Main to Nasr City')), '<span class="muted">—</span>'] },
  ]), { sub: T('السطور اللي تحت حد مكانها: التحويل الأول، والشراء بس للي مفيش منه زيادة في أي مكان. المتاح = اللي على الرف − المحجوز.', 'The lines under their place’s minimum: transfer first; buy only what no place has spare. Available = on the shelf − reserved.'), cls: 'wh-rep pl-today' });

  return b.page({
    on: 'items', at: 'all', who: 'mgmt',
    lead: T('كل صنف بنوعه (خامة سادة، مستلزمات طباعة، تغليف، جاهز)، وطريقة توفيره، وفين هو: في كل مكان من أماكننا، وفي الطريق بينهم، وعند المطابع والورش.', 'Each stock item with its kind (blank, printing supply, packaging, ready-made), how we get it, and where it is: in each of our places, on the way between them, and at printers & workshops.'),
    body: `${backBtn(NM.tee())}${sheet}${today}`,
  });
}

// ---- Styles for what this picture adds (scoped .whm .pl-…) ----
const CSS = `
.whm .pl-h3{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;font-size:15.5px;margin:4px 0 8px}
.whm .pl-rule{flex-wrap:nowrap;align-items:flex-start}
.whm .pl-rbtn{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center}
.whm .pl-rbtn .btn{margin-inline-start:auto}
.whm .pl-val bdi.l,.whm .pl-mt bdi.l{white-space:nowrap}
.whm table.vg.pl-pg col.pl-c1{width:186px}.whm table.vg.pl-pg col.pl-ct{width:84px}
.whm table.vg.pl-pg th.pl-ch{font-size:13px;color:var(--ink);border-bottom:2px solid var(--line);padding-bottom:5px}
.whm table.vg.pl-pg th.pl-tch{color:var(--ink);vertical-align:bottom}
.whm table.vg th.pl-pl{white-space:normal;text-align:start;font-size:13.5px;color:var(--ink);line-height:1.35;padding:2px 4px}
.whm table.vg th.pl-pl small{display:block;font-size:12px;font-weight:600;color:var(--ink2);margin-top:2px}
.whm table.vg td small.pl-res{color:#8a4b0f;font-weight:700}
.whm table.vg td.pl-nil{background:transparent;border:1px dashed #e3e6ec}
.whm table.vg td.pl-nil b{font-size:13px;font-weight:400;color:#c3c8d1}
.whm table.vg tr.pl-move td:not(.pl-nil){background:#f7f3ff;border-color:#d9c9fb}
.whm table.vg tr.pl-out td:not(.pl-nil){background:#f3f5ff;border-color:#c9d3ff}
.whm table.vg tr.pl-sum td{background:var(--soft);border-color:#cfd4dc}
.whm table.vg td.pl-tot{background:var(--soft)}
.whm table.vg tr.pl-sum td.pl-tot{background:#171a21;border-color:#171a21;color:#fff}
.whm .pl-tag.pl-house{background:#e7ecff;color:#2a44b8}
@media (min-width:701px){.whm .pl-val td:first-child{white-space:nowrap}}
.whm .pl-foot{margin:-4px 0 0}
.whm .pl-mt{margin-top:14px}
/* 3b */
.whm table.vg.pl-mins td.inp span{min-height:44px}
.whm table.vg.pl-mins td.inp span.pl-diff{border:2px solid #171a21}
.whm table.vg td.pl-auto{background:#f6f7f9;border:1px dashed #9aa1ad}
.whm table.vg td.pl-auto b{font-size:16px;color:#3d4452}
.whm table.vg tr.pl-co th.pl-pl .tg{font-size:11px;padding:0 7px}
.whm .pl-qf{display:flex;align-items:center;gap:6px;margin-top:5px;font-size:12px;font-weight:600;color:var(--ink2);white-space:nowrap}
.whm .pl-qf i{font-style:normal;display:inline-grid;place-items:center;min-width:44px;height:34px;padding:0 6px;border:1px solid #cfd4dc;border-radius:8px;background:#fff;font-weight:800;font-size:14px;color:var(--ink)}
.whm .pl-minsheet .legend{margin-bottom:12px}
.whm .pl-save{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}
.whm .pl-today td .wh-rep-tq small{display:block}
.whm .pl-today b.pl-bad{color:var(--red)}.whm .pl-today b.pl-low{color:var(--amber)}
/* the phone: a card per place */
.whm .pl-pcards{display:grid;gap:10px}
.whm .pl-pcard{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:#fff;min-width:0}
.whm .pl-pcard.pl-move{background:#fbf9ff;border-color:#d9c9fb}
.whm .pl-pcard.pl-out{background:#f8f9ff;border-color:#c9d3ff}
.whm .pl-pcard.pl-sum{background:var(--soft)}
.whm .pl-ph{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:start;margin-bottom:6px}
.whm .pl-ph b{font-size:14.5px}.whm .pl-ph small{display:block;font-size:12.5px;color:var(--ink2);line-height:1.5}
.whm .pl-ph .q b{font-size:17px}
.whm .pl-ph .pl-qf{margin-top:0}
.whm .pl-pline{margin:0;font-size:14px;font-weight:700}
.whm table.vg.pl-mini col.pl-cm{width:26px}
.whm .pl-pcard table.vg td small{display:block;font-size:10.5px}
@media (max-width:700px){
 .whm .pl-rbtn{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:start}
 .whm .pl-rbtn .btn,.whm .wh-it-page .pl-rbtn .btn{grid-column:1/-1;margin:2px 0 0;width:100%}
 .whm table.wt.stack td>.pl-cell,.whm table.wt.stack td>.wh-rep-tq,.whm table.wt.stack td>.pl-way{min-width:0;text-align:end}
 .whm table.wt.stack td>.pl-way{justify-content:flex-end}
 .whm .pl-save>.wacts{width:100%}.whm .pl-save>.wacts .btn{flex:1}
 .whm .pl-today table.wt.stack td>.wh-rep-tq{text-align:end}
}`;

module.exports = {
  SCREENS: [
    { n: '3a', id: 'item', html: (lang, phone) => itemPage(phone) },
    { n: '3b', id: 'item-min', html: (lang, phone) => minSheet(phone) },
  ],
  CSS,
};
