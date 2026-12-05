/*
 * Admin → «المخزن» → «التقارير» (Management's decisions of 2 Dec 2026, #202; the row of parts in picture wh-1, drawn in
 * the pictures' cards, chips and tables; W-56 to W-60; docs/warehouse/how-it-works.md §5 "Reports").
 *
 *  - «قيمة المخزون» (only with «يشوف الأسعار وقيمة المخزون», wh.prices): every stock item at its own cost, on our
 *    shelf, at printers & workshops and on the way; by kind; the whole (= account 1300).
 *  - «حركة صنف»: one stock item over a period (from, to) and a kind of note: every piece in and out, with its note,
 *    order and who, and what we held after each move.
 *  - «هالك المطابع والورش»: per printer & workshop over a period: handed over, back good, unused, spoiled, missing,
 *    still out now, the loss rate, and what Management decided.
 *  - «الراكد»: lines on our shelf not used for 30 to 365 days.
 *  - «ورقة الجرد»: the month-end count sheet to print and fill in, blind (no expected number), with wh.count.
 *  Each report prints (kit.print). Money only with wh.prices and quantities only with wh.qty: the server takes them out.
 *
 * Phase 2, stage 5 (several places of ours; pictures pl-6a and pl-6b, approved 3 Dec 2026; W-89, W-90 point 12): every
 * report follows the place switcher on top of «المخزن» (kit.withPlace) and says which place(s) it covers. «قيمة المخزون»
 * shows each place, on the way between them, at printers & workshops and the whole (= 1300), by kind per place and by
 * item with a column per place; filtered to one place, only that place's shelf. «ورقة الجرد» is a sheet per place, each
 * with the place's name, address and shelves, each printed on its own page. «الراكد» names each line's place; a transfer
 * in «حركة صنف» is out of one place and into the other. With one place every report is as before.
 *
 * Registers into js/admin-warehouse.js (AdminWarehouse.register('rep', …)); its words: js/i18n-admin-warehouse-rep.js;
 * styles: css/admin-warehouse-qr.css. The server: GET /api/admin/warehouse/reports/value, /moves, /workshops, /slow,
 * /count-sheet (src/warehouse-routes.js, src/wh-reports.js). The pure helpers at the top need no page
 * (test/wh-ui-qr.test.js).
 */
window.AdminWarehouseRep = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  const REPORTS = [
    { id: 'value', perm: 'wh.prices' },
    { id: 'moves', perm: 'wh' },
    { id: 'ws', perm: 'wh' },
    { id: 'slow', perm: 'wh' },
    { id: 'sheet', perm: 'wh.count' },
  ];
  /** The reports this person may open (the server checks each again), in the chips' order. */
  const reportsFor = (has) => REPORTS.filter((r) => has(r.perm)).map((r) => r.id);
  /** The report to show: the one asked when allowed, else the first allowed. */
  const reportOf = (want, allowed) => (allowed.includes(want) ? want : allowed[0] || null);
  const SLOW_DAYS = [30, 60, 90, 180, 365];
  /** Days for «الراكد»: 7 to 365 (the server's), 60 when not a number. */
  const slowDays = (v) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(365, Math.max(7, n)) : 60; };
  /** A query string of the values given (empty ones left out). */
  const query = (o) => Object.entries(o || {}).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`));
  /** The first day of `day`'s month. */
  const monthStart = (day) => (isDay(day) ? `${day.slice(0, 8)}01` : '');
  /** A move's kind of note (the filter «نوع الإذن»): receipt, issue, moved, waste, count, return, charge. */
  function moveGroup(m) {
    const k = m && m.kind;
    // (Phase 2: with one place shown, a transfer between our places is 'in' or 'out' of it; still a move.)
    if (m && (m.type === 'moved' || k === 'transfer')) return 'moved';
    if (k === 'bill' || k === 'receipt') return 'receipt';
    if (k === 'use') return 'issue';
    if (k === 'waste') return 'waste';
    if (k === 'count') return 'count';
    if (k === 'custReturn' || k === 'return') return 'return';
    if (k === 'charge') return 'charge';
    return 'other';
  }
  const GROUPS = ['receipt', 'issue', 'moved', 'waste', 'count', 'return', 'charge'];
  /** The words key of a move's kind: a count's surplus and shortage each their own. */
  function moveKey(m) {
    if (!m) return 'other';
    if (m.kind === 'aside') return 'aside';
    if (m.type === 'moved' || m.kind === 'transfer') return 'transfer';
    if (m.kind === 'count') return m.type === 'in' ? 'countIn' : 'countOut';
    return ['bill', 'receipt', 'custReturn', 'use', 'waste', 'return', 'charge'].includes(m.kind) ? m.kind : 'other';
  }
  /**
   * A place's kind: our shelf (`main`), a printer & workshop, on the way from a supplier; phase 2: another place of ours
   * (`p-…`), on the way between our places (`t-…`).
   */
  const placeKind = (p) => {
    const x = String(p || '');
    if (p === 'main' || !p) return 'main';
    if (x.startsWith('h-')) return 'house';
    if (x.startsWith('w-')) return 'way';
    if (/^p-[A-Za-z0-9-]+$/.test(x)) return 'ours';
    if (x.startsWith('t-')) return 'between';
    return 'other';
  };
  /** A workshop's loss: (spoiled + missing) ÷ what came back, in % (null when nothing came back). */
  const lossOf = (r) => { const back = ['good', 'unused', 'spoiled', 'missing'].reduce((s, k) => s + (Number(r && r[k]) || 0), 0); return back > 0 ? Math.round(((Number(r.spoiled) || 0) + (Number(r.missing) || 0)) / back * 1000) / 10 : null; };
  /**
   * Which form a counted word takes, as the warehouse's lines (wh.lines.*): 1, 2, 3–10, else; a part of one or a minus
   * takes the last («١٫٥ قطعة»). #223.
   */
  const formOf = (n) => { const v = Number(n); return v === 1 ? 'one' : v === 2 ? 'two' : Number.isInteger(v) && v >= 3 && v <= 10 ? 'few' : 'many'; };
  const UNITS = ['piece', 'sheet', 'meter', 'sqm', 'kg', 'liter', 'roll', 'pack'];
  /** Something there: money, or a quantity in some unit (a value report's { value, units } or { qty, value }). */
  const holds = (x) => Boolean(x && (Math.abs(Number(x.value) || 0) > 0.004 || Math.abs(Number(x.qty) || 0) > 1e-9 || (x.units || []).some((u) => Math.abs(Number(u && u.qty) || 0) > 1e-9)));
  /**
   * Phase 2 (picture pl-6a): the value report's columns when it names our places (`places`): each place shown, then,
   * shown every place (`whole`), on the way between them, on the way from a supplier (only when something is) and at
   * printers & workshops. [] with one place (the report as before).
   */
  function valueCols(d) {
    if (!d || !Array.isArray(d.places)) return [];
    const whole = d.whole !== false;
    const way = whole && holds(d.total && d.total.way);
    return [...d.places.map((p) => ({ key: 'ours', id: p.id })), ...(whole ? [{ key: 'between' }, ...(way ? [{ key: 'way' }] : []), { key: 'houses' }] : [])];
  }
  /** A row's (an item's, a line's, a kind's, the total's) part in a column of valueCols. */
  const atCol = (x, c) => (!x || !c ? null : c.key === 'ours' ? (x.ours || {})[c.id] || null : x[c.key] || null);
  /** The whole of a row: every place shown (`all`), else the places shown (`shown`). */
  const sumOf = (d, x) => (!x ? null : d && d.whole === false ? x.shown || null : x.all || null);
  /** Phase 2 (picture pl-6b): the count sheets: one per place (`sheets`), or the one sheet (one place, as before). */
  const sheetsOf = (d) => (!d ? [] : Array.isArray(d.sheets) ? d.sheets : [d]);
  /** Whether a sheet's lines name a shelf (one place: the shelf column only then, so a sheet without shelves is as before). */
  const anyShelf = (lines) => (lines || []).some((l) => l && l.location);

  const helpers = { REPORTS, reportsFor, reportOf, SLOW_DAYS, slowDays, query, monthStart, moveGroup, GROUPS, moveKey, placeKind, lossOf, formOf, holds, valueCols, atCol, sumOf, sheetsOf, anyShelf };
  if (typeof document === 'undefined' || !window.AdminWarehouse) return { helpers };

  // ==================== The page ====================
  const URL_OF = { value: 'value', moves: 'moves', ws: 'workshops', slow: 'slow', sheet: 'count-sheet' };
  const st = (kit) => {
    const s = kit.state('rep');
    const today = kit.todayOf();
    if (!s.from) s.from = monthStart(today);
    if (!s.to) s.to = today;
    if (!s.days) s.days = 60;
    if (s.kind === undefined) s.kind = '';
    return s;
  };
  const allowed = (kit) => reportsFor((p) => kit.has(p));
  const liveItems = (kit) => kit.items().filter((m) => !m.archived);

  async function load(kit) {
    const s = st(kit);
    const r = reportOf(s.r, allowed(kit));
    s.r = r;
    if (!r) return { r: null };
    try {
      let q = '';
      if (r === 'moves') {
        if (!s.mid || !kit.itemOf(s.mid)) s.mid = (liveItems(kit)[0] || {}).id || '';
        if (!s.mid) return { r, d: null };
        q = query({ materialId: s.mid, from: s.from, to: s.to });
      } else if (r === 'ws') q = query({ from: s.from, to: s.to });
      else if (r === 'slow') q = query({ days: slowDays(s.days) });
      // (Phase 2: the place shown in the switcher; picking another reloads the part, kit.pickPlace.)
      const d = await kit.api(kit.withPlace(`/api/admin/warehouse/reports/${URL_OF[r]}${q ? `?${q}` : ''}`));
      return { r, d, lang: kit.ar() ? 'ar' : 'en' };
    } catch (e) {
      if (e && e.status === 401) throw e;
      return { r, error: (e && e.message) || String(e) };
    }
  }

  // ---------- Words and cells ----------
  const has = (v) => v !== undefined && v !== null;
  const N = (kit, v) => (has(v) ? kit.num(v) : '—');
  // (A sign read left to right in both languages: «+١٠», «−٣».)
  const signed = (kit, v) => (!has(v) ? '—' : `<bdi class="l">${v > 1e-9 ? '+' : ''}${kit.num(v)}</bdi>`);
  const M = (kit, v) => (has(v) ? kit.esc(kit.money(v)) : '—');
  const lineWords = (kit, mid, vid) => {
    if (!vid) return '';
    const m = kit.itemOf(mid);
    const l = kit.lineOf(m, vid);
    return l ? kit.linePart(l) : vid.replace('|', ' ');
  };
  /** Several places of ours (phase 2): the switcher's answer says so. */
  const several = (kit) => Boolean(kit.where && kit.where() && kit.where().several);
  const placeWords = (kit, p) => {
    const k = placeKind(p);
    if (k === 'main') return (several(kit) && kit.ourName('main')) || kit.placeName('main') || kit.t('wh.rep.ourShelf');
    if (k === 'ours') return kit.ourName(p) || p;
    if (k === 'between') return kit.t('wh.rep.between');
    if (k === 'house') return kit.placeName(p) || kit.partyName(p) || p;
    if (k === 'way') return kit.t('wh.rep.wayFrom', { name: kit.partyName(String(p).slice(2)) || '' });
    return p;
  };
  /** Several places, every one shown («كل الأماكن»): a row then says its place, main too. */
  const allShown = (kit) => several(kit) && (!kit.where().place || kit.where().place === 'all');
  /** Phase 2: the place(s) a report covers, as the switcher says («كل الأماكن» or the place); '' with one place. */
  const scopeWords = (kit) => {
    if (!several(kit)) return '';
    const p = kit.where().place;
    return !p || p === 'all' ? kit.t('wh.pl.all') : kit.ourName(p) || p;
  };
  /** «📍 كل الأماكن» on the report's head (picture pl-6a), next to «اطبع». */
  const scopePill = (kit) => { const w = scopeWords(kit); return w ? `<span class="wh-rep-scope">📍 <bdi>${kit.esc(w)}</bdi></span>` : ''; };
  /** A place's pill on a line (as the other screens' .pl-tag). */
  const placeTag = (kit, name) => (name ? ` <span class="pl-tag">📍 <bdi>${kit.esc(name)}</bdi></span>` : '');
  /**
   * #218: a quantity in its unit: «قطعة واحدة», «٢٬١٦١ قطعة», «٤ لتر», "27 metres". Whole pieces take the warehouse's
   * piece forms (wh.in.pieces.*, #223); a minus or another unit the dashboard's (fin.u.<unit>.*, with the number).
   */
  function qtyIn(kit, n, unit) {
    const v = Number(n) || 0;
    const u = UNITS.includes(unit) ? unit : 'piece';
    const form = formOf(Math.abs(v));
    return u === 'piece' && v > 0 ? kit.t(`wh.in.pieces.${form}`, { n: kit.num(v) }) : kit.t(`fin.u.${u}.${form}`, { n: kit.num(v) });
  }
  /** #218: quantities of several units, each in its own («٢٬١٦١ قطعة، ٤ لتر، ٢٧ متر»), never added; '' when none is known. */
  const unitsText = (kit, units) => kit.dots((units || []).filter((x) => has(x.qty)).map((x) => qtyIn(kit, x.qty, x.unit)));
  /**
   * The same in a cell: a unit's quantity never split over two lines, the units may wrap; each joint as kit.dots makes it
   * («، » by an Arabic number, W-72), kept with the unit before it, so a «·» never starts a line alone (#218).
   */
  const unitsHtml = (kit, units) => {
    const xs = (units || []).filter((x) => has(x.qty)).map((x) => qtyIn(kit, x.qty, x.unit));
    const joint = (a, b) => { const j = kit.dots([a, b]); return j.slice(a.length, j.length - b.length).trimEnd(); };
    return xs.length ? `<span class="wh-rep-units">${xs.map((x, i) => `<span class="wh-rep-uq">${kit.esc(i < xs.length - 1 ? x + joint(x, xs[i + 1]) : x)}</span>`).join(' ')}</span>` : '';
  };
  /**
   * #211: a table whose foot's cells carry their column's label, as the rows' do (kit.table's foot has none): on a phone
   * the total stacks into a card like the rows above it, each number under its label.
   */
  const tableWithFoot = (kit, cols, rows, foot, cls) => kit.table(cols, rows, null, cls).replace(/<\/table>$/, () => `<tfoot><tr class="wh-rep-tot">${foot.map((c, i) => `<td class="${(cols[i] && cols[i][1]) || ''}"${i && cols[i] ? ` data-l="${kit.esc(cols[i][0])}"` : ''}>${c}</td>`).join('')}</tr></tfoot></table>`);
  /** #212: a cell's name, tags and the rest kept in one flow, so on a phone (a flex cell) a tag stays a small pill by the name. */
  const flow = (html) => `<span class="wh-rep-it">${html}</span>`;
  const dayOf = (kit, d) => kit.esc(kit.day(d) || d || '');
  const period = (kit, s) => kit.t('wh.rep.period', { from: kit.day(s.from) || '…', to: kit.day(s.to) || '…' });
  const printBtn = (kit) => `<button type="button" class="btn btn-sm btn-dark" data-wh-rep-print>🖨️ ${kit.esc(kit.t('wh.rep.print'))}</button>`;
  // (Phase 2: `sub2` a second line under the title, e.g. the count sheet's place, picture pl-6b.)
  const head = (kit, title, sub, side = '', sub2 = '') => `<div class="whead"><h2>${kit.esc(title)}${sub ? `<small>${sub}</small>` : ''}${sub2 ? `<small class="wh-rep-for">${sub2}</small>` : ''}</h2><div class="wacts">${side}</div></div>`;
  const dates = (kit, s) => `<label class="wh-rep-f"><span>${kit.esc(kit.t('wh.rep.from'))}</span><input type="date" data-wh-rep-from value="${kit.esc(s.from || '')}" max="${kit.esc(kit.todayOf())}"></label><label class="wh-rep-f"><span>${kit.esc(kit.t('wh.rep.to'))}</span><input type="date" data-wh-rep-to value="${kit.esc(s.to || '')}" max="${kit.esc(kit.todayOf())}"></label>`;

  // ---------- «قيمة المخزون» ----------
  /** An item's name, its kind, «متأرشف» and the button that opens its sizes × colours. */
  const itemCell = (kit, it, lines, open, forPrint) => flow(`<b>${kit.esc(it.name)}</b> ${kit.kindTag(it.kind)}${it.archived ? ` ${kit.tag(kit.t('wh.rep.archived'))}` : ''}${!forPrint && lines.length ? `<small><button type="button" class="link btn-link" aria-expanded="${Boolean(open)}" data-wh-rep-open="${kit.esc(it.materialId)}">${kit.esc(kit.t('wh.rep.linesBtn', { n: kit.num(lines.length) }))} ${open ? '▴' : '▾'}</button></small>` : ''}`);
  const lineCell = (kit, it, l) => flow(`${kit.esc(lineWords(kit, it.materialId, l.variantId) || kit.t('wh.rep.unsplit'))}${l.code ? ` ${kit.code(l.code)}` : ''}`);
  function valueHtml(kit, d, s, forPrint = false) {
    // (Phase 2: the report names our places: each place, on the way between them, … picture pl-6a.)
    if (Array.isArray(d.places)) return valuePlacesHtml(kit, d, s, forPrint);
    const { t, esc } = kit;
    const total = d.total || {};
    // #218: the whole, each place and each kind add items of different units: their quantity per unit, never one number.
    const qtyWords = (x) => unitsText(kit, x && x.units) || N(kit, null);
    const box = (k, label, cls = '') => kit.numBox(M(kit, (total[k] || {}).value), label, esc(t('wh.rep.qtyN', { n: qtyWords(total[k]) })), cls);
    const nums = `<div class="wnums four">${box('all', t('wh.rep.all'), 'lock')}${box('main', t('wh.rep.main'))}${box('houses', t('wh.rep.houses'))}${box('way', t('wh.rep.way'))}</div>`;
    const kinds = Object.entries(d.byKind || {});
    const byKind = kinds.length ? `<div class="wchips wh-rep-kinds">${kinds.map(([k, v]) => `<span class="wchip">${kit.kindTag(k)} ${M(kit, v.value)} <small>${esc(t('wh.rep.qtyN', { n: qtyWords(v) }))}</small></span>`).join('')}</div>` : '';
    const cols = [[t('wh.col.item')], [t('wh.rep.main'), 'n'], [t('wh.rep.houses'), 'n'], [t('wh.rep.way'), 'n'], [t('wh.rep.col.qty'), 'n'], [t('wh.rep.col.value'), 'n']];
    // (Nothing there: a dash, not «٠ ج.م.».)
    const cell = (x) => (x && !x.qty && !x.value ? '<span class="muted">—</span>' : `${N(kit, x && x.qty)}${x && has(x.value) ? `<small>${M(kit, x.value)}</small>` : ''}`);
    // (#211: the quantities and the money one block, the money under them: side by side on a phone they ran together.)
    const totalCell = (x) => (x && !(x.units || []).length && !x.value ? '<span class="muted">—</span>' : `<span class="wh-rep-tq">${unitsHtml(kit, x && x.units) || N(kit, null)}${x && has(x.value) ? `<small>${M(kit, x.value)}</small>` : ''}</span>`);
    const rows = [];
    for (const it of d.items || []) {
      const lines = (it.lines || []).filter((l) => l.variantId);
      const open = forPrint || (s.open || {})[it.materialId];
      rows.push({ cells: [itemCell(kit, it, lines, open, forPrint),
        cell(it.main), cell(it.houses), cell(it.way), `<b>${N(kit, it.all && it.all.qty)}</b> <small>${esc(kit.unit(it.unit))}</small>`, `<b>${M(kit, it.all && it.all.value)}</b>`] });
      if (open) for (const l of lines) rows.push({ cls: 'wh-rep-sub', cells: [lineCell(kit, it, l), cell(l.main), cell(l.houses), cell(l.way), N(kit, l.all && l.all.qty), M(kit, l.all && l.all.value)] });
    }
    const foot = [`<b>${esc(t('wh.rep.total'))}</b>`, totalCell(total.main), totalCell(total.houses), totalCell(total.way), unitsHtml(kit, total.all && total.all.units) || N(kit, null), M(kit, total.all && total.all.value)];
    return `${nums}${byKind}${rows.length ? tableWithFoot(kit, cols, rows, foot, forPrint ? '' : 'stack') : kit.empty(t('wh.rep.noValue'))}`;
  }

  // ---------- «قيمة المخزون», several places (picture pl-6a) ----------
  const KIND_ORDER = ['blank', 'supply', 'packaging']; // (W-95: three kinds, 3 Dec 2026)
  const kindRank = (k) => { const i = KIND_ORDER.indexOf(k); return i < 0 ? KIND_ORDER.length : i; };
  /** A place's name from the report (its `places`), else the switcher's. */
  const nameIn = (kit, d, id) => { const p = ((d && d.places) || []).find((x) => x.id === id); return (p && kit.tr(p.name)) || kit.ourName(id) || id; };
  const dash = '<span class="muted">—</span>';
  function valuePlacesHtml(kit, d, s, forPrint) {
    const { t, esc } = kit;
    const whole = d.whole !== false;
    const total = d.total || {};
    const places = d.places;
    const cols = valueCols(d);
    const showWay = cols.some((c) => c.key === 'way');
    // (A total column when it adds more than one column up: every place, or several places shown.)
    const sumCol = whole || places.length > 1;
    const w = kit.where && kit.where();
    const star = (id) => (w && w.production === id ? ' ⭐' : '');
    const colLabel = (c) => (c.key === 'ours' ? nameIn(kit, d, c.id) : c.key === 'between' ? t(showWay ? 'wh.rep.col.betweenOnly' : 'wh.rep.col.between') : c.key === 'way' ? t('wh.rep.wayFromSupplier') : t('wh.rep.houses'));
    const qtyWords = (x) => unitsText(kit, x && x.units) || N(kit, null);
    const box = (x, label, cls = '') => kit.numBox(M(kit, x && x.value), label, esc(t('wh.rep.qtyN', { n: qtyWords(x) })), cls);
    const placeBox = (p, cls = '') => box((total.ours || {})[p.id], `${nameIn(kit, d, p.id)}${star(p.id)}`, cls);
    const boxes = whole
      ? [box(total.all, t('wh.rep.all'), 'lock'), ...places.map((p) => placeBox(p)), box(total.between, t('wh.rep.between')), ...(showWay ? [box(total.way, t('wh.rep.wayFromSupplier'))] : []), box(total.houses, t('wh.rep.houses'))]
      : [...(places.length > 1 ? [box(total.shown, t('wh.rep.shownAll'), 'lock')] : []), ...places.map((p) => placeBox(p, places.length > 1 ? '' : 'lock'))];
    const nums = `<div class="wnums${boxes.length <= 4 ? ' four' : ''} wh-rep-places">${boxes.join('')}</div>`;
    // (Every place shown: the whole is what account 1300 holds; some places: only their shelves, said so.)
    const top = whole
      ? (has(total.all && total.all.value) ? kit.rule('✅', `<b>${esc(t('wh.rep.books'))}</b>: ${esc(t('wh.rep.booksSub', { money: kit.money(total.all.value) }))}`, 'ok wh-rep-books') : '')
      : kit.rule('📍', esc(t('wh.rep.onlyHere', { place: places.map((p) => nameIn(kit, d, p.id)).join(kit.ar() ? '، ' : ', ') })), 'wh-rep-only');
    const transit = whole && holds(total.between) ? kit.rule('🚚', esc(t('wh.rep.betweenRule', { qty: qtyWords(total.between), money: has(total.between.value) ? kit.money(total.between.value) : '—' })), 'wh-rep-transit') : '';

    // By kind, in each place.
    const kc = (x) => (!holds(x) ? dash : `<span class="wh-rep-tq"><b>${M(kit, x.value)}</b>${unitsHtml(kit, x.units) ? `<small>${unitsHtml(kit, x.units)}</small>` : ''}</span>`);
    const kinds = Object.entries(d.byKindAt || {}).sort(([a], [b]) => kindRank(a) - kindRank(b));
    const kCols = [[t('wh.rep.col.kind')], ...cols.map((c) => [colLabel(c), 'n']), ...(sumCol ? [[t('wh.rep.total'), 'n']] : [])];
    const kRows = kinds.map(([k, x]) => ({ cls: 'wh-rep-kind', cells: [kit.kindTag(k), ...cols.map((c) => kc(atCol(x, c))), ...(sumCol ? [kc(sumOf(d, x))] : [])] }));
    const kFoot = [`<b>${esc(t('wh.rep.total'))}</b>`, ...cols.map((c) => kc(atCol(total, c))), ...(sumCol ? [kc(sumOf(d, total))] : [])];
    const h3 = (k) => `<h3 class="wh-rep-h3">${esc(t(k))}</h3>`;
    const byKind = kinds.length ? `<div class="wh-rep-sec" data-wh-rep-sec="kind">${h3(sumCol ? 'wh.rep.byKindAt' : 'wh.rep.byKind')}${tableWithFoot(kit, kCols, kRows, kFoot, forPrint ? '' : 'stack')}</div>` : '';

    // By item: a column per place (and on the way, at printers & workshops), then the whole.
    const cell = (x) => (!holds(x) ? dash : `${N(kit, x.qty)}${has(x.value) ? `<small>${M(kit, x.value)}</small>` : ''}`);
    const tq = (x) => (!holds(x) ? dash : `<span class="wh-rep-tq">${unitsHtml(kit, x.units) || N(kit, null)}${has(x.value) ? `<small>${M(kit, x.value)}</small>` : ''}</span>`);
    const iCols = [[t('wh.col.item')], ...cols.map((c) => [colLabel(c), 'n']), [t('wh.rep.col.qty'), 'n'], [t('wh.rep.col.value'), 'n']];
    const rows = [];
    for (const it of d.items || []) {
      const lines = (it.lines || []).filter((l) => l.variantId);
      const open = forPrint || (s.open || {})[it.materialId];
      const q = sumOf(d, it) || {};
      rows.push({ attrs: `data-wh-rep-item="${esc(it.materialId)}"`, cells: [itemCell(kit, it, lines, open, forPrint), ...cols.map((c) => cell(atCol(it, c))), `<b>${N(kit, q.qty)}</b> <small>${esc(kit.unit(it.unit))}</small>`, `<b>${M(kit, q.value)}</b>`] });
      if (open) for (const l of lines) { const lq = sumOf(d, l) || {}; rows.push({ cls: 'wh-rep-sub', cells: [lineCell(kit, it, l), ...cols.map((c) => cell(atCol(l, c))), N(kit, lq.qty), M(kit, lq.value)] }); }
    }
    const all = sumOf(d, total) || {};
    const iFoot = [`<b>${esc(t('wh.rep.total'))}</b>`, ...cols.map((c) => tq(atCol(total, c))), unitsHtml(kit, all.units) || N(kit, null), M(kit, all.value)];
    const byItem = rows.length ? `<div class="wh-rep-sec" data-wh-rep-sec="item">${h3('wh.rep.byItem')}${tableWithFoot(kit, iCols, rows, iFoot, forPrint ? '' : 'stack')}</div>` : kit.empty(t(whole ? 'wh.rep.noValue' : 'wh.rep.noValueHere'));
    return `${top}${nums}${transit}${byKind}${byItem}`;
  }

  // ---------- «حركة صنف» ----------
  function movesRows(kit, d, s) {
    const { t, esc } = kit;
    const list = (d.moves || []).filter((m) => !s.kind || moveGroup(m) === s.kind);
    return list.map((m) => {
      const what = [esc(t(`wh.rep.mk.${moveKey(m)}`))];
      const line = lineWords(kit, d.materialId, m.variantId);
      if (line) what.push(esc(line));
      // (Phase 2: with one place shown, a transfer between our places is 'in' or 'out' of it, its qty signed.)
      const moved = m.type === 'moved' || m.kind === 'transfer';
      if (moved && m.from && m.to) {
        const a = [placeWords(kit, m.from.placeId), lineWords(kit, d.materialId, m.from.variantId)].filter(Boolean).join(' ');
        const b = [placeWords(kit, m.to.placeId), lineWords(kit, d.materialId, m.to.variantId)].filter(Boolean).join(' ');
        what.push(`${esc(a)} ${kit.ar() ? '←' : '→'} ${esc(b)}`);
      } else if (m.placeId && (placeKind(m.placeId) !== 'main' || allShown(kit))) what.push(esc(placeWords(kit, m.placeId)));
      if (m.partyName || (m.partyId && placeKind(m.partyId) !== 'house')) what.push(esc(kit.tr(m.partyName) || kit.partyName(m.partyId)));
      if (m.orderNo) what.push(`${esc(t('wh.rep.order'))} ${kit.code(m.orderNo)}`);
      if (m.fromOrderNo) what.push(esc(t('wh.rep.asideFrom', { order: kit.ltr(m.fromOrderNo) })));
      if (m.note) what.push(`<bdi>${esc(m.note)}</bdi>`);
      const gone = m.void || m.undone;
      const money = moved ? m.value : m.type === 'in' ? m.value : m.type === 'out' ? m.cost : m.value;
      return {
        cls: gone ? 'wh-rep-void' : '',
        cells: [dayOf(kit, m.date), m.noteNo ? kit.noteNo(m.noteNo) : '—', flow(`${what.join(esc(kit.ar() ? '، ' : ' · '))}${gone ? ` ${kit.tag(t(m.void ? 'wh.rep.void' : 'wh.rep.undone'), 'red')}` : ''}`), m.by ? esc(kit.who(m.by)) : '<span class="muted">—</span>',
          `<b class="${m.qty > 0 ? 'wh-rep-in' : m.qty < 0 ? 'wh-rep-out' : ''}">${m.type === 'moved' ? N(kit, m.pieces) : signed(kit, m.qty)}</b>`, N(kit, m.held),
          ...(kit.seesPrices() ? [M(kit, money)] : [])],
      };
    });
  }
  function movesHtml(kit, d, s, forPrint = false) {
    const { t, esc } = kit;
    const unit = esc(kit.unit(d.unit));
    const nums = `<div class="wnums four">${kit.numBox(`${N(kit, d.heldBefore)} <small class="wh-rep-u">${unit}</small>`, t('wh.rep.before'))}${kit.numBox(signed(kit, d.totalIn), t('wh.rep.in'), '', 'good')}${kit.numBox(has(d.totalOut) ? signed(kit, -d.totalOut) : '—', t('wh.rep.out'), '', d.totalOut > 0 ? 'warn' : '')}${kit.numBox(`${N(kit, d.heldAfter)} <small class="wh-rep-u">${unit}</small>`, t('wh.rep.after'))}</div>`;
    const cols = [[t('wh.rep.col.day')], [t('wh.col.note')], [t('wh.col.what')], [t('wh.col.by')], [t('wh.col.qty'), 'n'], [t('wh.rep.col.held'), 'n'], ...(kit.seesPrices() ? [[t('wh.rep.col.cost'), 'n']] : [])];
    const rows = movesRows(kit, d, s);
    const all = (d.moves || []).length;
    return `${nums}${s.kind && all ? `<p class="muted small">${esc(t('wh.rep.shownOf', { n: kit.num(rows.length), m: kit.num(all) }))}</p>` : ''}${rows.length ? kit.table(cols, rows, null, forPrint ? '' : 'stack') : kit.empty(t('wh.rep.noMoves'))}`;
  }

  // ---------- «هالك المطابع والورش» ----------
  function wsHtml(kit, d, forPrint = false) {
    const { t, esc } = kit;
    const money = kit.seesPrices();
    const cols = [[t('wh.rep.col.house')], [t('wh.rep.col.handed'), 'n'], [t('wh.rep.col.good'), 'n'], [t('wh.rep.col.unused'), 'n'], [t('wh.rep.col.spoiled'), 'n'], [t('wh.rep.col.missing'), 'n'], [t('wh.rep.col.stillOut'), 'n'], [t('wh.rep.col.rate'), 'n'], [t('wh.rep.col.decided')]];
    const rows = (d.houses || []).map((r) => {
      const rate = has(r.lossRate) ? r.lossRate : lossOf(r);
      const dec = [];
      if (r.charged > 0 || r.chargedCost > 0) dec.push(`${kit.tag(t('wh.rep.paid', { n: N(kit, r.charged) }), 'green')}${money && has(r.chargedCost) ? ` <small>${M(kit, r.chargedCost)}</small>` : ''}`);
      if (r.wasted > 0 || r.wastedCost > 0) dec.push(`${kit.tag(t('wh.rep.ours', { n: N(kit, r.wasted) }), 'red')}${money && has(r.wastedCost) ? ` <small>${M(kit, r.wastedCost)}</small>` : ''}`);
      if (r.gapWaiting > 0 || r.gapWaitingCost > 0) dec.push(`${kit.tag(t('wh.rep.waits', { n: N(kit, r.gapWaiting) }), 'amber')}${money && has(r.gapWaitingCost) ? ` <small>${M(kit, r.gapWaitingCost)}</small>` : ''}`);
      const bad = (r.spoiled || 0) + (r.missing || 0) > 0;
      return {
        cls: bad ? 'flag' : '',
        cells: [`<b>${esc(kit.tr(r.partyName) || kit.placeName(r.partyId) || r.partyId)}</b><small>${esc(kit.dots([t(`wh.rep.handovers.${formOf(r.handovers || 0)}`, { n: kit.num(r.handovers || 0) }), r.unit && r.unit !== 'piece' ? t('wh.rep.unitIs', { unit: kit.unit(r.unit) }) : '']))}</small>`, N(kit, r.handed), N(kit, r.good), N(kit, r.unused),
          `<b${r.spoiled > 0 ? ' class="wh-rep-out"' : ''}>${N(kit, r.spoiled)}</b>`, `<b${r.missing > 0 ? ' class="wh-rep-out"' : ''}>${N(kit, r.missing)}</b>`, N(kit, r.stillOut), has(rate) ? esc(t('wh.rep.rate', { n: kit.num(rate, 1) })) : '—',
          dec.length ? `<span class="wh-rep-dec">${dec.join(' ')}</span>` : '—'],
      };
    });
    return rows.length ? kit.table(cols, rows, null, forPrint ? '' : 'stack') : kit.empty(t('wh.rep.noWs'));
  }

  // ---------- «الراكد» ----------
  function slowHtml(kit, d, forPrint = false) {
    const { t, esc } = kit;
    const money = kit.seesPrices();
    const cols = [[t('wh.col.item')], [t('wh.col.code')], [t('wh.rep.col.onShelf'), 'n'], ...(money ? [[t('wh.rep.col.value'), 'n']] : []), [t('wh.rep.col.lastUsed')], [t('wh.rep.col.since')]];
    const rows = (d.lines || []).map((l) => ({
      // (Phase 2: each line's place, as a pill.)
      cells: [flow(`<b>${esc(l.name)}</b>${lineWords(kit, l.materialId, l.variantId) ? ` ${esc(lineWords(kit, l.materialId, l.variantId))}` : ''} ${kit.kindTag(l.kind)}${l.placeId ? placeTag(kit, kit.tr(l.placeName) || kit.ourName(l.placeId) || l.placeId) : ''}`), l.code ? kit.code(l.code) : '—', N(kit, l.qty), ...(money ? [M(kit, l.value)] : []),
        l.lastUsed ? dayOf(kit, l.lastUsed) : esc(t('wh.rep.never')), l.since ? dayOf(kit, l.since) : '—'],
    }));
    const sum = (d.lines || []).reduce((s, l) => s + (Number(l.value) || 0), 0);
    const foot = money && rows.length ? [`<b>${esc(t('wh.rep.total'))}</b>`, '', '', M(kit, sum), '', ''] : null;
    if (!rows.length) return kit.empty(t('wh.rep.noSlow', { days: kit.num(d.days || 60) }));
    return foot ? tableWithFoot(kit, cols, rows, foot, forPrint ? '' : 'stack') : kit.table(cols, rows, null, forPrint ? '' : 'stack');
  }

  // ---------- «ورقة الجرد» ----------
  const monthWords = (kit, month) => (/^\d{4}-\d{2}$/.test(String(month || '')) ? new Date(`${month}-15T12:00:00Z`).toLocaleDateString(kit.ar() ? 'ar-EG' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
  /**
   * A sheet's table: blind (two empty columns to write in). `shelf`: the shelf column («الرف»), the line's shelf at the
   * sheet's place (phase 2: always with several places; one place: when a line has one, else the sheet as before).
   */
  function sheetTable(kit, lines, shelf, forPrint) {
    const { t, esc } = kit;
    const cols = [[t('wh.rep.col.n'), 'n'], [t('wh.col.item')], [t('wh.rep.col.line')], [t('wh.col.code')], ...(shelf ? [[t('wh.rep.col.shelf')]] : []), [t('wh.rep.col.unit')], [t('wh.rep.col.counted'), 'wh-rep-w'], [t('wh.rep.col.notes'), 'wh-rep-w']];
    const rows = (lines || []).map((l, i) => ({
      cells: [kit.num(i + 1), flow(`<b>${esc(l.name)}</b> ${kit.kindTag(l.kind)}`), esc(lineWords(kit, l.materialId, l.variantId) || '—'), l.code ? kit.code(l.code) : '—', ...(shelf ? [l.location ? `<bdi class="wh-rep-shelf">${esc(l.location)}</bdi>` : '—'] : []), esc(kit.unit(l.unit)), '<span class="wh-rep-blank"></span>', '<span class="wh-rep-blank"></span>'],
    }));
    return kit.table(cols, rows, null, forPrint ? 'wh-rep-sheet' : 'stack wh-rep-sheet');
  }
  const sigHtml = (kit) => `<div class="wh-rep-sig"><div>${kit.esc(kit.t('wh.rep.countedBy'))}</div><div>${kit.esc(kit.t('wh.rep.checkedBy'))}</div></div>`;
  /** A sheet's place: its name, and its address after it («مخزن مدينة نصر، مدينة نصر، مكرم عبيد»). */
  const sheetPlace = (kit, sh) => [kit.tr(sh.name) || kit.ourName(sh.placeId) || sh.placeId, sh.address || ''].filter(Boolean).join(kit.ar() ? '، ' : ', ');
  function sheetHtml(kit, d, forPrint = false) {
    const { t, esc } = kit;
    if (Array.isArray(d.sheets)) return sheetsHtml(kit, d, forPrint);
    if (!(d.lines || []).length) return kit.empty(t('wh.rep.noSheet'));
    return `${kit.rule('🧮', esc(t('wh.rep.blind')), 'warn')}${sheetTable(kit, d.lines, anyShelf(d.lines), forPrint)}${forPrint ? sigHtml(kit) : ''}`;
  }
  /**
   * Phase 2 (picture pl-6b): a sheet per place shown, each with its place's name, address and shelves. On the screen one
   * after the other; printed (print) each on its own page.
   */
  function sheetsHtml(kit, d, forPrint) {
    const { t, esc } = kit;
    const sheets = d.sheets.filter((sh) => (sh.lines || []).length);
    if (!sheets.length) return kit.empty(t('wh.rep.noSheet'));
    const one = d.sheets.length === 1;
    const w = kit.where && kit.where();
    const placeRule = kit.rule('📍', `<b>${esc(t('wh.rep.sheetPlaces'))}</b>: ${esc(one ? t('wh.rep.sheetPlaceSub', { place: kit.tr(d.sheets[0].name) || kit.ourName(d.sheets[0].placeId) }) : t('wh.rep.sheetPlacesSub'))}`, 'wh-rep-perplace');
    const parts = sheets.map((sh) => `<div class="wh-rep-place" data-wh-rep-sheet="${esc(sh.placeId)}">${one ? '' : `<h3 class="wh-rep-h3">📍 <bdi>${esc(kit.tr(sh.name) || kit.ourName(sh.placeId) || sh.placeId)}</bdi>${sh.address ? ` <small>${esc(sh.address)}</small>` : ''}</h3>`}${sheetTable(kit, sh.lines, true, forPrint)}</div>`).join('');
    // (One place's sheet, for whoever sees every place: «كل الأماكن» gives one each.)
    const note = one && w && w.mine === null ? `<p class="muted small wh-rep-note">${esc(t('wh.rep.sheetAllNote'))}</p>` : '';
    return `${kit.rule('🧮', esc(t('wh.rep.blind')), 'warn')}${placeRule}${parts}${note}`;
  }
  /** The printed sheets: each place on its own page, with its name and address on top and the two signatures. */
  function sheetsPrint(kit, d, when) {
    const { t, esc } = kit;
    const sheets = sheetsOf(d).filter((sh) => (sh.lines || []).length);
    return sheets.map((sh) => `<div class="wh-rep-page" data-wh-rep-page="${esc(sh.placeId || '')}"><div class="ph"><div><b>${esc(t('wh.rep.sheetTitle'))}</b><small>📍 ${esc(sheetPlace(kit, sh))}</small><small>${esc(t('wh.rep.sheetSub', { month: monthWords(kit, sh.month || d.month), day: kit.day(sh.due || d.due) || '' }))}</small></div><span class="logo">${esc(t('wh.rep.brand'))}</span></div>
      ${kit.rule('🧮', esc(t('wh.rep.blind')), 'warn')}${sheetTable(kit, sh.lines, true, true)}${sigHtml(kit)}
      <p class="foot">${esc(t('wh.rep.printedAt', { when }))}</p></div>`).join('');
  }

  // ---------- The part ----------
  const TITLE = { value: 'wh.rep.value', moves: 'wh.rep.moves', ws: 'wh.rep.ws', slow: 'wh.rep.slow', sheet: 'wh.rep.sheetTitle' };
  function subOf(kit, r, d, s) {
    const { t } = kit;
    // (Phase 2: the report names our places: every one, or only the place(s) shown.)
    if (r === 'value') return `${kit.esc(t(d && Array.isArray(d.places) ? (d.whole === false ? 'wh.rep.valueSubAt' : 'wh.rep.valueSubPl') : 'wh.rep.valueSub'))} ${kit.mgTag()}`;
    if (r === 'moves') return kit.esc(t(several(kit) && !allShown(kit) ? 'wh.rep.movesSubAt' : 'wh.rep.movesSub'));
    if (r === 'ws') return kit.esc(t('wh.rep.wsSub'));
    if (r === 'slow') return kit.esc(t('wh.rep.slowSub', { days: kit.num(slowDays(s.days)) }));
    if (r === 'sheet' && d) return kit.esc(t('wh.rep.sheetSub', { month: monthWords(kit, d.month), day: kit.day(d.due) || '' }));
    return '';
  }
  function tools(kit, r, s) {
    const { t, esc } = kit;
    if (r === 'moves') {
      const items = kit.items().filter((m) => !m.archived || m.id === s.mid);
      return `<div class="wtool wh-rep-tool">
        <label class="wh-rep-f wh-rep-item"><span>${esc(t('wh.rep.item'))}</span><select data-wh-rep-mid>${items.map((m) => `<option value="${esc(m.id)}"${m.id === s.mid ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>
        ${dates(kit, s)}
        <label class="wh-rep-f"><span>${esc(t('wh.rep.kind'))}</span><select data-wh-rep-kind><option value="">${esc(t('wh.rep.kindAll'))}</option>${GROUPS.map((g) => `<option value="${g}"${s.kind === g ? ' selected' : ''}>${esc(t(`wh.rep.g.${g}`))}</option>`).join('')}</select></label>
      </div>`;
    }
    if (r === 'ws') return `<div class="wtool wh-rep-tool">${dates(kit, s)}</div>`;
    if (r === 'slow') return `<div class="wchips" role="group" aria-label="${esc(t('wh.rep.slow'))}">${SLOW_DAYS.map((n) => `<button type="button" class="wchip${slowDays(s.days) === n ? ' on' : ''}" aria-pressed="${slowDays(s.days) === n}" data-wh-rep-days="${n}">${esc(t('wh.rep.days', { n: kit.num(n) }))}</button>`).join('')}</div>`;
    return '';
  }
  function body(kit, r, d, s, forPrint = false) {
    if (r === 'value') return valueHtml(kit, d, s, forPrint);
    if (r === 'moves') return movesHtml(kit, d, s, forPrint);
    if (r === 'ws') return wsHtml(kit, d, forPrint);
    if (r === 'slow') return slowHtml(kit, d, forPrint);
    if (r === 'sheet') return sheetHtml(kit, d, forPrint);
    return '';
  }
  function html(kit, data) {
    const { t, esc } = kit;
    const s = st(kit);
    const list = allowed(kit);
    const r = reportOf(s.r, list);
    if (!r) return kit.empty(t('wh.rep.nothing'));
    const chips = `<div class="wchips wh-rep-chips" role="tablist" aria-label="${esc(t('wh.tab.rep'))}">${list.map((id) => `<button type="button" role="tab" class="wchip${r === id ? ' on' : ''}" aria-selected="${r === id}" data-wh-rep="${id}">${esc(t(`wh.rep.${id}`))}</button>`).join('')}</div>`;
    const d = data && data.r === r ? data.d : null;
    const err = data && data.r === r && data.error ? `<div class="rule bad" role="alert"><span aria-hidden="true">⚠️</span><span>${esc(data.error)}</span></div>` : '';
    let inner;
    if (err) inner = err;
    else if (r === 'moves' && !s.mid) inner = kit.empty(t('wh.rep.pickItem'));
    else if (!d) inner = `<p class="muted">${esc(t('wh.loading'))}</p>`;
    else inner = body(kit, r, d, s);
    // (Phase 2: «📍 كل الأماكن» or the place next to «اطبع»; one place's count sheet names it under the title, pl-6b.)
    const sheet1 = r === 'sheet' && d && Array.isArray(d.sheets) && d.sheets.length === 1 ? d.sheets[0] : null;
    const sub2 = sheet1 ? `📍 <b>${esc(sheetPlace(kit, sheet1))}</b>` : '';
    return `${chips}<div class="wcard wh-rep" data-wh-rep-card="${r}">
      ${head(kit, t(TITLE[r]), subOf(kit, r, d, s), `${scopePill(kit)}${d && !err ? printBtn(kit) : ''}`, sub2)}
      ${tools(kit, r, s)}
      <div class="wh-rep-body">${inner}</div>
    </div>`;
  }

  // ---------- Printing ----------
  const PRINT_CSS = `@page{size:A4;margin:12mm}
html,body{margin:0!important;padding:0!important;background:#fff}
.whm.wh-printing{font-size:11px}
.whm .wh-rep-print .ph{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;border-bottom:2px solid #171a21;padding-bottom:8px;margin-bottom:10px}
.whm .wh-rep-print .ph b{display:block;font-size:17px}
.whm .wh-rep-print .ph small{display:block;color:#4a5160;font-size:11px;margin-top:2px}
.whm .wh-rep-print .wnums{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-bottom:8px}
.whm .wh-rep-print .wnum{padding:6px 8px;border-radius:8px}.whm .wh-rep-print .wnum b{font-size:14px}
.whm .wh-rep-print .wchips{gap:4px;margin-bottom:8px}.whm .wh-rep-print .wchip{min-height:0;padding:2px 8px}
.whm .wh-rep-print table.wt{font-size:10.5px}
.whm .wh-rep-print table.wt th,.whm .wh-rep-print table.wt td{padding:4px 6px}
.whm .wh-rep-print table.wt tr{break-inside:avoid;page-break-inside:avoid}
.whm .wh-rep-print table.wt thead{display:table-header-group}
.whm .wh-rep-print table.wt tr.wh-rep-sub td{background:#fbfcff;font-size:10px}
.whm .wh-rep-print table.wt tr.wh-rep-sub td:first-child{padding-inline-start:16px}
.whm .wh-rep-print .wh-rep-void td{color:#4a5160;text-decoration:line-through}
.whm .wh-rep-print .wh-rep-units{white-space:normal}.whm .wh-rep-print .wh-rep-uq{white-space:nowrap}
.whm .wh-rep-print table.wh-rep-sheet td{height:9mm}
.whm .wh-rep-print table.wh-rep-sheet .wh-rep-w{width:26mm}
.whm .wh-rep-print .wh-rep-sig{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:18px}
.whm .wh-rep-print .wh-rep-sig div{border-top:1px dashed #8a90a0;padding-top:6px;font-size:11px;color:#4a5160;min-height:40px}
.whm .wh-rep-print .rule{margin-bottom:8px;padding:5px 8px}
.whm .wh-rep-print .foot{margin-top:10px;color:#4a5160;font-size:10px}
.whm .wh-rep-print .wh-rep-page+.wh-rep-page{break-before:page;page-break-before:always}
.whm .wh-rep-print .wh-rep-h3{font-size:12.5px;margin:10px 0 6px}
.whm .wh-rep-print .wh-rep-shelf{white-space:nowrap}
.whm .wh-rep-print .pl-tag{font-size:10px;padding:0 6px}`;
  function print(kit, data) {
    const s = st(kit);
    const r = data && data.r;
    if (!r || !data.d) return;
    const { t, esc } = kit;
    const now = new Date().toLocaleString(kit.ar() ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Cairo' });
    // (Phase 2, picture pl-6b: a sheet per place, each on its own page with its place's name and address.)
    if (r === 'sheet' && Array.isArray(data.d.sheets)) {
      const pages = sheetsPrint(kit, data.d, now);
      if (pages) kit.print(`<div class="wh-rep-print">${pages}</div>`, { title: t(TITLE[r]), css: PRINT_CSS });
      return;
    }
    const where = scopeWords(kit);
    const extra = [where ? `📍 ${where}` : '', ...(r === 'moves' ? [kit.itemOf(s.mid) ? kit.itemOf(s.mid).name : (data.d.name || ''), period(kit, s), s.kind ? t(`wh.rep.g.${s.kind}`) : ''] : r === 'ws' ? [period(kit, s)] : [])];
    const sub = [...extra.filter(Boolean).map((x) => esc(x)), r === 'sheet' || r === 'slow' ? subOf(kit, r, data.d, s) : ''].filter(Boolean).join(esc(kit.ar() ? '، ' : ' · '));
    const htmlOut = `<div class="wh-rep-print"><div class="ph"><div><b>${esc(t(TITLE[r]))}</b>${sub ? `<small>${sub}</small>` : ''}</div><span class="logo">${esc(t('wh.rep.brand'))}</span></div>
      ${body(kit, r, data.d, s, true)}
      <p class="foot">${esc(t('wh.rep.printedAt', { when: now }))}</p></div>`;
    kit.print(htmlOut, { title: t(TITLE[r]), css: PRINT_CSS });
  }

  // ---------- Events ----------
  async function click(e, kit, data) {
    const s = st(kit);
    const el = (sel) => e.target.closest(sel);
    let x;
    if ((x = el('[data-wh-rep]'))) { if (s.r !== x.dataset.whRep) { s.r = x.dataset.whRep; await kit.refresh(); } return true; }
    if (el('[data-wh-rep-print]')) { print(kit, data); return true; }
    if ((x = el('[data-wh-rep-open]'))) { s.open = { ...(s.open || {}) }; s.open[x.dataset.whRepOpen] = !s.open[x.dataset.whRepOpen]; kit.render(); return true; }
    if ((x = el('[data-wh-rep-days]'))) { s.days = slowDays(x.dataset.whRepDays); await kit.refresh(); return true; }
    return false;
  }
  function change(e, kit) {
    const s = st(kit);
    const tg = e.target;
    if (tg.matches('[data-wh-rep-mid]')) { s.mid = tg.value; s.open = {}; return void kit.refresh(); }
    if (tg.matches('[data-wh-rep-kind]')) { s.kind = GROUPS.includes(tg.value) ? tg.value : ''; return void kit.render(); }
    if (tg.matches('[data-wh-rep-from]') || tg.matches('[data-wh-rep-to]')) {
      const k = tg.matches('[data-wh-rep-from]') ? 'from' : 'to';
      s[k] = isDay(tg.value) ? tg.value : '';
      tg.blur();
      return void kit.refresh();
    }
  }

  window.AdminWarehouse.register('rep', { load, html, click, change, reset() {} });
  return { helpers };
})();
if (typeof module !== 'undefined') module.exports = window.AdminWarehouseRep;
