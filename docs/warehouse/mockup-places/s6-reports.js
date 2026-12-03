'use strict';
// Picture 6: «التقارير» with the place filter (places-plan.md §4.6). The filter is the place switcher on top of «المخزن»
// (base.js's placeBar): «كل الأماكن» is the default for Management and Finance; a storekeeper's reports show his place(s).
//  6a: «قيمة المخزون» for all places (Management): each place, on the way between our places, at printers & workshops,
//      and the total, tied to account 1300 («مطابق للدفاتر»); by kind per place; by item.
//  6b: «ورقة الجرد» filtered to Nasr City: one place's sheet, blind, to print, with the shelf at that place.
// Small facts this picture adds to base.js's story: the shelves at Nasr City (T-shirt «رف ٢-ب», mug «رف ٣-أ», cartons
// «رف ١-أ»; the film has none there), the product codes of the T-shirt lines and the mug (as phase 1: 1001-01-01…,
// 1006-01-01), and December's count due on Thursday 31 Dec.
const b = require('./base');

const { T, n, egp, tag, mgTag, code, rule, isNew, star, NM, PLACES, STORY } = b;

// ---- Local helpers (not in base.js) ----
/** Money as the dashboard writes it: decimals only when there are some. */
const money = (v) => egp(v, v % 1 ? 2 : 0);
/** Pieces in their forms: قطعة واحدة، قطعتين، ٣–١٠ قطع، ١١+ قطعة. Rolls: «رول واحد»، «رولين»، «٣ رولات». Each unit on its own, never added. */
const pcs = (k) => T(k === 1 ? 'قطعة واحدة' : k === 2 ? 'قطعتين' : k <= 10 ? `${n(k)} قطع` : `${n(k)} قطعة`, k === 1 ? '1 piece' : `${n(k)} pieces`);
const rolls = (k) => T(k === 1 ? 'رول واحد' : k === 2 ? 'رولين' : k <= 10 ? `${n(k)} رولات` : `${n(k)} رول`, k === 1 ? '1 roll' : `${n(k)} rolls`);
/** Quantities per unit, as the report's `unitsHtml` (#218): a unit's quantity never split, the joint «، » by an Arabic number. */
const units = (p, r = 0) => `<span class="wh-rep-units">${[p ? pcs(p) : '', r ? rolls(r) : ''].filter(Boolean).map((x, i, xs) => `<span class="wh-rep-uq">${x}${i < xs.length - 1 ? T('،', ' ·') : ''}</span>`).join(' ')}</span>`;
/** A cell's parts kept in one flow (as the report's `flow`). */
const flow = (html) => `<span class="wh-rep-it">${html}</span>`;
const nw = (x) => `<span class="pl-nw">${x}</span>`;
const dash = () => '<span class="muted">—</span>';
const kindTag = (k) => tag({ blank: T('خامة سادة', 'Blank'), supply: T('مستلزمات طباعة', 'Printing supply'), packaging: T('تغليف', 'Packaging') }[k], { blank: 'blue', supply: 'violet', packaging: '' }[k]);
const placeName = (k) => `${PLACES[k].name()}${PLACES[k].star ? ` ${star()}` : ''}`;
/**
 * A table whose foot's cells carry their column's label (copied from js/admin-warehouse-rep.js's tableWithFoot, #211):
 * on a phone the total stacks into a card like the rows, each number under its label.
 */
function tableFoot(cols, rows, foot, cls = 'stack') {
  return b.table(cols, rows, null, cls).replace(/<\/table>$/, () => `<tfoot><tr class="wh-rep-tot">${foot.map((c, i) => `<td class="${(cols[i] && cols[i][1]) || ''}"${i && cols[i] ? ` data-l="${b.esc(cols[i][0])}"` : ''}>${c}</td>`).join('')}</tr></tfoot></table>`);
}
const REPORTS = [['value', 'قيمة المخزون', 'Stock value'], ['moves', 'حركة صنف', 'Moves of an item'], ['ws', 'هالك المطابع والورش', 'Printers & workshops: losses'], ['slow', 'الراكد', 'Slow-moving'], ['sheet', 'ورقة الجرد', 'Count sheet']];
const chips = (on) => `<div class="wchips wh-rep-chips" role="tablist">${REPORTS.map(([k, a, e]) => `<button type="button" role="tab" class="wchip${k === on ? ' on' : ''}">${T(a, e)}</button>`).join('')}</div>`;
/** Which place(s) the report covers: what the switcher on top says, again on the report (and on its print). */
const scope = (label) => `<span class="pl-scope">📍 ${label}</span>`;
const printBtn = () => `<button type="button" class="btn btn-sm btn-dark">🖨️ ${T('اطبع', 'Print')}</button>`;
const LEAD = () => T('تقارير من الأذونات: المخزون يسوى كام، كل حركة لصنف، اللي باظ أو نقص عند المطابع والورش، اللي مبيتحركش، وورقة جرد آخر الشهر. كل تقرير لمكان واحد أو لكل الأماكن (من «المكان» فوق)، وكل تقرير بيتطبع.', 'Reports from the notes: what the stock is worth, every move of an item, what printers & workshops spoiled or lost, what has not moved, and the month-end count sheet. Each one is for one place or for every place (“Place” above), and each one prints.');

// ---- The story's stock, per item and place (quantities; the value is quantity × cost) ----
const S = STORY;
const ITEMS = [
  { name: () => NM.tee(), kind: 'blank', price: S.tee.price, main: 129, nasr: 77, way: 6, ws: 20, unit: 'piece', lines: 8 },
  { name: () => NM.mug(), kind: 'blank', price: S.mug.price, main: S.mug.at.main, nasr: S.mug.at.nasr, way: S.mug.way, ws: 0, unit: 'piece' },
  { name: () => NM.film(), kind: 'supply', price: S.film.price, main: S.film.at.main, nasr: 0, way: 0, ws: 0, unit: 'roll' },
  { name: () => NM.carton(), kind: 'packaging', price: S.carton.price, main: S.carton.at.main, nasr: S.carton.at.nasr, way: 0, ws: 0, unit: 'piece' },
];
const WHERE = ['main', 'nasr', 'way', 'ws'];
/** Quantities (pieces, rolls) and value of a set of items at one place (or all). */
function sum(items, where) {
  const out = { p: 0, r: 0, v: 0 };
  for (const it of items) {
    for (const w of where === 'all' ? WHERE : [where]) {
      const q = it[w] || 0;
      if (it.unit === 'roll') out.r += q; else out.p += q;
      out.v += q * it.price;
    }
  }
  return out;
}

// ---------------------------------------------------------------- 6a
function valuePage() {
  const all = sum(ITEMS, 'all');
  const at = Object.fromEntries(WHERE.map((w) => [w, sum(ITEMS, w)]));
  const box = (x, label, cls = '') => `<div class="wnum ${cls}"><b>${money(x.v)}</b><span>${label}</span><small>${T('الكمية', 'Quantity')} ${units(x.p, x.r)}</small></div>`;
  const nums = `<div class="wnums">
    ${box(all, T('المخزون كله', 'All of it'), 'lock')}
    ${box(at.main, placeName('main'))}
    ${box(at.nasr, placeName('nasr'))}
    ${box(at.way, `${T('في الطريق بين أماكننا', 'On the way between our places')}${isNew()}`)}
    ${box(at.ws, T('عند المطابع والورش', 'At printers & workshops'))}
  </div>`;
  const books = rule('✅', `<b>${T('مطابق للدفاتر', 'Matches the books')}</b>: ${T(`رصيد حساب ١٣٠٠ «المخزون (الخامات)» النهارده ${money(all.v)}، نفس إجمالي التقرير.`, `account 1300 “Materials stock” holds ${money(all.v)} today, the same as this report’s total.`)}`, 'ok pl-rule');
  const transit = rule('🚚', `${T('في الطريق بين أماكننا:', 'On the way between our places:')} ${code('TR-0007')} ${T(`من الرئيسي لمدينة نصر (١٨ قطعة، ${money(1002)})، و`, `from Main to Nasr City (18 pieces, ${money(1002)}); `)}${code('TR-0006')}${T(`: مج واحد مكسور (${money(36)}) مستني قرار الإدارة. التحويل مش بيتسجل في الدفاتر: لحد ما يوصل لسه بتاعنا وجوه ١٣٠٠.`, `: 1 broken mug (${money(36)}) waiting for Management’s decision. A transfer is never in the books: until it arrives it is still ours and inside 1300.`)}`, 'pl-rule');

  // By kind, in each place.
  const KINDS = ['blank', 'supply', 'packaging'];
  const kc = (x) => (!x.v ? dash() : `<span class="wh-rep-tq"><b>${money(x.v)}</b><small>${units(x.p, x.r)}</small></span>`);
  const kCols = [[T('النوع', 'Kind')], [PLACES.main.short(), 'n'], [PLACES.nasr.short(), 'n'], [T('في الطريق', 'On the way'), 'n'], [T('عند المطابع والورش', 'At printers & workshops'), 'n'], [T('الإجمالي', 'Total'), 'n']];
  const kRows = KINDS.map((k) => { const its = ITEMS.filter((i) => i.kind === k); return { cells: [kindTag(k), ...WHERE.map((w) => kc(sum(its, w))), kc(sum(its, 'all'))] }; });
  const kFoot = [`<b>${T('الإجمالي', 'Total')}</b>`, ...WHERE.map((w) => kc(at[w])), kc(all)];
  const byKind = `<h3 class="pl-h3">${T('حسب النوع، في كل مكان', 'By kind, in each place')}${isNew()}</h3>${tableFoot(kCols, kRows, kFoot)}`;

  // By item (the report's table, its columns now our places).
  const cell = (it, w) => (!it[w] ? dash() : `<span class="wh-rep-tq">${n(it[w])}<small>${money(it[w] * it.price)}</small></span>`);
  const iCols = [[T('الصنف', 'Item')], [PLACES.main.short(), 'n'], [PLACES.nasr.short(), 'n'], [T('في الطريق', 'On the way'), 'n'], [T('عند المطابع والورش', 'At printers & workshops'), 'n'], [T('الكمية', 'Quantity'), 'n'], [T('القيمة', 'Value'), 'n']];
  const iRows = ITEMS.map((it) => {
    const q = WHERE.reduce((s, w) => s + (it[w] || 0), 0);
    return { cells: [flow(`<b>${it.name()}</b> ${kindTag(it.kind)}${it.lines ? `<small><button type="button" class="link btn-link">${T(`المقاسات والألوان (${n(it.lines)})`, `Sizes & colours (${it.lines})`)} ▾</button></small>` : ''}`),
      ...WHERE.map((w) => cell(it, w)), `<span class="wh-rep-tq"><b>${n(q)}</b> <small class="pl-inl">${it.unit === 'roll' ? T(q > 2 && q <= 10 ? 'رولات' : 'رول', q === 1 ? 'roll' : 'rolls') : T('قطعة', 'pieces')}</small></span>`, `<b>${money(q * it.price)}</b>`] };
  });
  const tc = (x) => `<span class="wh-rep-tq">${units(x.p, x.r)}<small>${money(x.v)}</small></span>`;
  const iFoot = [`<b>${T('الإجمالي', 'Total')}</b>`, ...WHERE.map((w) => tc(at[w])), units(all.p, all.r), `<b>${money(all.v)}</b>`];
  const byItem = `<h3 class="pl-h3">${T('حسب الصنف', 'By item')}</h3>${tableFoot(iCols, iRows, iFoot)}`;

  return b.page({
    on: 'rep', at: 'all', who: 'mgmt', lead: LEAD(),
    body: `${chips('value')}<div class="wcard wh-rep">
      <div class="whead"><h2>${T('قيمة المخزون', 'Stock value')}<small>${T('كل صنف بتكلفته: في كل مكان من أماكننا، وفي الطريق بينهم، وعند المطابع والورش. الإجمالي هو اللي في حساب ١٣٠٠.', 'Every stock item at its own cost: in each of our places, on the way between them and at printers & workshops. The whole is what account 1300 holds.')}</small><small class="pl-mgl">${mgTag()}</small></h2><div class="wacts">${scope(T('كل الأماكن', 'All places'))}${printBtn()}</div></div>
      <div class="wh-rep-body">
      ${books}
      ${nums}
      ${transit}
      ${byKind}
      ${byItem}
      </div>
    </div>`,
  });
}

// ---------------------------------------------------------------- 6b
/** Nasr City's count sheet: every line we stock (the film too: none there, so it is written 0), blind. */
const SHELF = { tee: () => T('رف ٢-ب', 'Shelf 2-B'), mug: () => T('رف ٣-أ', 'Shelf 3-A'), carton: () => T('رف ١-أ', 'Shelf 1-A') };
function sheetLines() {
  const tee = [['white', '01'], ['black', '02']].flatMap(([c, cc]) => ['S', 'M', 'L', 'XL'].map((z, i) => ({ name: NM.tee(), kind: 'blank', line: `${NM[c]()} ${z}`, code: `1001-${cc}-0${i + 1}`, shelf: SHELF.tee(), unit: T('قطعة', 'Piece') })));
  return [...tee,
    { name: NM.mug(), kind: 'blank', line: '', code: '1006-01-01', shelf: SHELF.mug(), unit: T('قطعة', 'Piece') },
    { name: NM.film(), kind: 'supply', line: '', code: '', shelf: '', unit: T('رول', 'Roll') },
    { name: NM.carton(), kind: 'packaging', line: '', code: '', shelf: SHELF.carton(), unit: T('قطعة', 'Piece') }];
}
function sheetPage(phone) {
  const lines = sheetLines();
  const blank = '<span class="wh-rep-blank"></span>';
  const cols = [[T('م', '#'), 'n'], [T('الصنف', 'Item')], [T('المقاس واللون', 'Size & colour')], [T('الكود', 'Code')], [T('الرف', 'Shelf')], [T('الوحدة', 'Unit')], [T('العدد', 'Counted'), 'wh-rep-w'], [T('ملاحظات', 'Notes'), 'wh-rep-w']];
  const rows = lines.map((l, i) => ({ cells: [n(i + 1), flow(`<b>${l.name}</b> ${kindTag(l.kind)}`), l.line || '—', l.code ? code(l.code) : '—', l.shelf ? nw(l.shelf) : '—', l.unit, blank, blank] }));
  const sub = T('جرد ديسمبر ٢٠٢٦، آخر ميعاد الخميس ٣١ ديسمبر', 'December 2026 · count by Thursday 31 Dec');
  const screen = `<div class="wcard wh-rep">
    <div class="whead"><h2>${T('ورقة جرد آخر الشهر', 'Month-end count sheet')}<small>${sub}</small><small class="pl-sheetfor">📍 <b>${PLACES.nasr.name()}</b> · ${T('بيجرده', 'counted by')} ${NM.karim()}</small></h2><div class="wacts">${scope(PLACES.nasr.name())}${printBtn()}</div></div>
    ${rule('🧮', T('جرد أعمى: اكتب اللي على الرف. الورقة مفيهاش أرقام متوقعة.', 'A blind count: write what is on the shelf. The sheet has no expected numbers.'), 'warn')}
    ${rule('📍', `<span><b>${T('ورقة لكل مكان', 'A sheet per place')}</b>${isNew()}: ${T('دي لمخزن مدينة نصر بس، بالرف بتاعه. فيها كل سطر بنخزّنه، حتى اللي مفيش منه هنا (اكتب ٠)، فالورقة مبتقولش حاجة. فروقه بتروح للإدارة باسم المكان.', 'This one is for the Nasr City store only, with its shelves. It lists every line we stock, even one that isn’t kept here (write 0), so the sheet gives nothing away. Its differences go to Management under the place’s name.')}</span>`, 'pl-rule')}
    <div class="wh-rep-body">${b.table(cols, rows, null, 'stack wh-rep-sheet')}</div>
    <p class="muted small pl-note">${T('مع «كل الأماكن»: ورقة لكل مكان، كل واحدة في صفحة لوحدها باسم مكانها.', 'With “All places”: one sheet per place, each on its own page with its place’s name.')}</p>
  </div>`;

  // The print (A4): the place on top, the lines, the two signatures. A phone shows its first lines in fewer columns.
  const pCols = phone
    ? [[T('م', '#'), 'n'], [T('الصنف', 'Item')], [T('الرف', 'Shelf')], [T('العدد', 'Counted'), 'wh-rep-w']]
    : [[T('م', '#'), 'n'], [T('الصنف', 'Item')], [T('المقاس واللون', 'Size & colour')], [T('الكود', 'Code')], [T('الرف', 'Shelf')], [T('الوحدة', 'Unit')], [T('العدد', 'Counted'), 'wh-rep-w'], [T('ملاحظات', 'Notes'), 'wh-rep-w']];
  const pRows = lines.slice(0, 4).map((l, i) => ({ cells: phone
    ? [n(i + 1), `${l.name} ${l.line}`, nw(l.shelf), blank]
    : [n(i + 1), l.name, l.line || '—', l.code ? code(l.code) : '—', l.shelf ? nw(l.shelf) : '—', l.unit, blank, blank] }));
  pRows.push({ cls: 'pl-more', cells: [`<span class="muted">…</span>`, `<span class="muted">${T('و٧ سطور كمان', 'and 7 more lines')}</span>`, ...pCols.slice(2).map(() => '')] });
  const paper = `<div class="wcard pl-mt"><div class="whead"><h2>${T('على الورق', 'On paper')}<small>${T('A4 · اسم المكان فوق، واللي جرد واللي راجع تحت', 'A4 · the place’s name on top, who counted and who checked at the foot')}</small></h2></div>
    <div class="paper pl-paper">
      <div class="ph"><div><b>${T('ورقة جرد آخر الشهر', 'Month-end count sheet')}</b><small>📍 ${PLACES.nasr.name()}، ${PLACES.nasr.address()}</small><small>${sub}</small></div><span class="logo">${T('إبداع', 'ebda3')}</span></div>
      ${rule('🧮', T('جرد أعمى: اكتب اللي على الرف. الورقة مفيهاش أرقام متوقعة.', 'A blind count: write what is on the shelf. The sheet has no expected numbers.'), 'warn pl-rule')}
      ${b.table(pCols, pRows, null, '')}
      <div class="sig"><div>${T('اللي جرد', 'Counted by')}</div><div>${T('اللي راجع', 'Checked by')}</div></div>
    </div></div>`;

  return b.page({ on: 'rep', at: 'nasr', who: 'mgmt', lead: LEAD(), body: `${chips('sheet')}${screen}${paper}` });
}

// ---- Styles for what this picture adds (scoped .whm .pl-…) ----
const CSS = `
.whm .pl-scope{display:inline-flex;align-items:center;gap:4px;min-height:34px;padding:4px 12px;border-radius:999px;background:#eef1f6;color:#3d4452;font-size:13px;font-weight:700;white-space:nowrap}
.whm .wh-rep .pl-nw{white-space:nowrap}
.whm .wh-rep h2 small.pl-mgl{margin-top:6px}
.whm .wh-rep .wh-rep-tq small.pl-inl{display:inline}
.whm .wh-rep .pl-h3{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;font-size:15.5px;margin:16px 0 8px}
.whm .wh-rep .wh-rep-tq small{display:block}
.whm .pl-sheetfor{color:var(--ink)!important}
.whm .pl-note{margin:8px 0 0}
.whm .pl-paper{max-width:700px}
.whm .pl-paper .ph small{display:block;font-size:12.5px;color:var(--ink2);margin-top:2px}
.whm .pl-paper table.wt{font-size:12.5px}
.whm .pl-paper table.wt th,.whm .pl-paper table.wt td{padding:6px 6px}
.whm .pl-paper .wh-rep-blank{min-width:56px;height:20px}
.whm .pl-paper tr.pl-more td{border-bottom:0}
.whm .pl-paper .rule{margin:0 0 10px;padding:6px 10px;font-size:12.5px;flex-wrap:nowrap;align-items:flex-start}
@media (max-width:700px){
 .whm .wh-rep .whead>.wacts{flex-wrap:nowrap}
 .whm .pl-paper{padding:12px}
 .whm .pl-paper table.wt{font-size:12px}
 .whm .pl-paper .wh-rep-blank{min-width:44px}
}`;

module.exports = {
  SCREENS: [
    { n: '6a', id: 'rep-value', html: () => valuePage() },
    { n: '6b', id: 'rep-place', html: (lang, phone) => sheetPage(phone) },
  ],
  CSS,
};
