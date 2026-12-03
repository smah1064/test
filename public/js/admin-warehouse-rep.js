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
    if (m && m.type === 'moved') return 'moved';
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
    if (m.type === 'moved') return 'transfer';
    if (m.kind === 'count') return m.type === 'in' ? 'countIn' : 'countOut';
    return ['bill', 'receipt', 'custReturn', 'use', 'waste', 'return', 'charge'].includes(m.kind) ? m.kind : 'other';
  }
  /** A place's kind: our shelf, a printer & workshop, on the way from a supplier. */
  const placeKind = (p) => (p === 'main' || !p ? 'main' : String(p).startsWith('h-') ? 'house' : String(p).startsWith('w-') ? 'way' : 'other');
  /** A workshop's loss: (spoiled + missing) ÷ what came back, in % (null when nothing came back). */
  const lossOf = (r) => { const back = ['good', 'unused', 'spoiled', 'missing'].reduce((s, k) => s + (Number(r && r[k]) || 0), 0); return back > 0 ? Math.round(((Number(r.spoiled) || 0) + (Number(r.missing) || 0)) / back * 1000) / 10 : null; };
  /**
   * Which form a counted word takes, as the warehouse's lines (wh.lines.*): 1, 2, 3–10, else; a part of one or a minus
   * takes the last («١٫٥ قطعة»). #223.
   */
  const formOf = (n) => { const v = Number(n); return v === 1 ? 'one' : v === 2 ? 'two' : Number.isInteger(v) && v >= 3 && v <= 10 ? 'few' : 'many'; };
  const UNITS = ['piece', 'sheet', 'meter', 'sqm', 'kg', 'liter', 'roll', 'pack'];

  const helpers = { REPORTS, reportsFor, reportOf, SLOW_DAYS, slowDays, query, monthStart, moveGroup, GROUPS, moveKey, placeKind, lossOf, formOf };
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
      const d = await kit.api(`/api/admin/warehouse/reports/${URL_OF[r]}${q ? `?${q}` : ''}`);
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
  const placeWords = (kit, p) => {
    const k = placeKind(p);
    if (k === 'main') return kit.placeName('main') || kit.t('wh.rep.ourShelf');
    if (k === 'house') return kit.placeName(p) || kit.partyName(p) || p;
    if (k === 'way') return kit.t('wh.rep.wayFrom', { name: kit.partyName(String(p).slice(2)) || '' });
    return p;
  };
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
  const head = (kit, title, sub, side = '') => `<div class="whead"><h2>${kit.esc(title)}${sub ? `<small>${sub}</small>` : ''}</h2><div class="wacts">${side}</div></div>`;
  const dates = (kit, s) => `<label class="wh-rep-f"><span>${kit.esc(kit.t('wh.rep.from'))}</span><input type="date" data-wh-rep-from value="${kit.esc(s.from || '')}" max="${kit.esc(kit.todayOf())}"></label><label class="wh-rep-f"><span>${kit.esc(kit.t('wh.rep.to'))}</span><input type="date" data-wh-rep-to value="${kit.esc(s.to || '')}" max="${kit.esc(kit.todayOf())}"></label>`;

  // ---------- «قيمة المخزون» ----------
  function valueHtml(kit, d, s, forPrint = false) {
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
      rows.push({ cells: [flow(`<b>${esc(it.name)}</b> ${kit.kindTag(it.kind)}${it.archived ? ` ${kit.tag(t('wh.rep.archived'))}` : ''}${!forPrint && lines.length ? `<small><button type="button" class="link btn-link" aria-expanded="${Boolean(open)}" data-wh-rep-open="${esc(it.materialId)}">${esc(t('wh.rep.linesBtn', { n: kit.num(lines.length) }))} ${open ? '▴' : '▾'}</button></small>` : ''}`),
        cell(it.main), cell(it.houses), cell(it.way), `<b>${N(kit, it.all && it.all.qty)}</b> <small>${esc(kit.unit(it.unit))}</small>`, `<b>${M(kit, it.all && it.all.value)}</b>`] });
      if (open) for (const l of lines) rows.push({ cls: 'wh-rep-sub', cells: [flow(`${esc(lineWords(kit, it.materialId, l.variantId) || t('wh.rep.unsplit'))}${l.code ? ` ${kit.code(l.code)}` : ''}`), cell(l.main), cell(l.houses), cell(l.way), N(kit, l.all && l.all.qty), M(kit, l.all && l.all.value)] });
    }
    const foot = [`<b>${esc(t('wh.rep.total'))}</b>`, totalCell(total.main), totalCell(total.houses), totalCell(total.way), unitsHtml(kit, total.all && total.all.units) || N(kit, null), M(kit, total.all && total.all.value)];
    return `${nums}${byKind}${rows.length ? tableWithFoot(kit, cols, rows, foot, forPrint ? '' : 'stack') : kit.empty(t('wh.rep.noValue'))}`;
  }

  // ---------- «حركة صنف» ----------
  function movesRows(kit, d, s) {
    const { t, esc } = kit;
    const list = (d.moves || []).filter((m) => !s.kind || moveGroup(m) === s.kind);
    return list.map((m) => {
      const what = [esc(t(`wh.rep.mk.${moveKey(m)}`))];
      const line = lineWords(kit, d.materialId, m.variantId);
      if (line) what.push(esc(line));
      if (m.type === 'moved' && m.from && m.to) {
        const a = [placeWords(kit, m.from.placeId), lineWords(kit, d.materialId, m.from.variantId)].filter(Boolean).join(' ');
        const b = [placeWords(kit, m.to.placeId), lineWords(kit, d.materialId, m.to.variantId)].filter(Boolean).join(' ');
        what.push(`${esc(a)} ${kit.ar() ? '←' : '→'} ${esc(b)}`);
      } else if (m.placeId && placeKind(m.placeId) !== 'main') what.push(esc(placeWords(kit, m.placeId)));
      if (m.partyName || (m.partyId && placeKind(m.partyId) !== 'house')) what.push(esc(kit.tr(m.partyName) || kit.partyName(m.partyId)));
      if (m.orderNo) what.push(`${esc(t('wh.rep.order'))} ${kit.code(m.orderNo)}`);
      if (m.note) what.push(`<bdi>${esc(m.note)}</bdi>`);
      const gone = m.void || m.undone;
      const money = m.type === 'in' ? m.value : m.type === 'out' ? m.cost : m.value;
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
      cells: [flow(`<b>${esc(l.name)}</b>${lineWords(kit, l.materialId, l.variantId) ? ` ${esc(lineWords(kit, l.materialId, l.variantId))}` : ''} ${kit.kindTag(l.kind)}`), l.code ? kit.code(l.code) : '—', N(kit, l.qty), ...(money ? [M(kit, l.value)] : []),
        l.lastUsed ? dayOf(kit, l.lastUsed) : esc(t('wh.rep.never')), l.since ? dayOf(kit, l.since) : '—'],
    }));
    const sum = (d.lines || []).reduce((s, l) => s + (Number(l.value) || 0), 0);
    const foot = money && rows.length ? [`<b>${esc(t('wh.rep.total'))}</b>`, '', '', M(kit, sum), '', ''] : null;
    if (!rows.length) return kit.empty(t('wh.rep.noSlow', { days: kit.num(d.days || 60) }));
    return foot ? tableWithFoot(kit, cols, rows, foot, forPrint ? '' : 'stack') : kit.table(cols, rows, null, forPrint ? '' : 'stack');
  }

  // ---------- «ورقة الجرد» ----------
  const monthWords = (kit, month) => (/^\d{4}-\d{2}$/.test(String(month || '')) ? new Date(`${month}-15T12:00:00Z`).toLocaleDateString(kit.ar() ? 'ar-EG' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
  function sheetHtml(kit, d, forPrint = false) {
    const { t, esc } = kit;
    const cols = [[t('wh.rep.col.n'), 'n'], [t('wh.col.item')], [t('wh.rep.col.line')], [t('wh.col.code')], [t('wh.rep.col.unit')], [t('wh.rep.col.counted'), 'wh-rep-w'], [t('wh.rep.col.notes'), 'wh-rep-w']];
    const rows = (d.lines || []).map((l, i) => ({
      cells: [kit.num(i + 1), flow(`<b>${esc(l.name)}</b> ${kit.kindTag(l.kind)}`), esc(lineWords(kit, l.materialId, l.variantId) || '—'), l.code ? kit.code(l.code) : '—', esc(kit.unit(l.unit)), '<span class="wh-rep-blank"></span>', '<span class="wh-rep-blank"></span>'],
    }));
    const sig = `<div class="wh-rep-sig"><div>${esc(t('wh.rep.countedBy'))}</div><div>${esc(t('wh.rep.checkedBy'))}</div></div>`;
    return rows.length ? `${kit.rule('🧮', esc(t('wh.rep.blind')), 'warn')}${kit.table(cols, rows, null, forPrint ? 'wh-rep-sheet' : 'stack wh-rep-sheet')}${forPrint ? sig : ''}` : kit.empty(t('wh.rep.noSheet'));
  }

  // ---------- The part ----------
  const TITLE = { value: 'wh.rep.value', moves: 'wh.rep.moves', ws: 'wh.rep.ws', slow: 'wh.rep.slow', sheet: 'wh.rep.sheetTitle' };
  function subOf(kit, r, d, s) {
    const { t } = kit;
    if (r === 'value') return `${kit.esc(t('wh.rep.valueSub'))} ${kit.mgTag()}`;
    if (r === 'moves') return kit.esc(t('wh.rep.movesSub'));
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
    return `${chips}<div class="wcard wh-rep" data-wh-rep-card="${r}">
      ${head(kit, t(TITLE[r]), subOf(kit, r, d, s), d && !err ? printBtn(kit) : '')}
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
.whm .wh-rep-print .foot{margin-top:10px;color:#4a5160;font-size:10px}`;
  function print(kit, data) {
    const s = st(kit);
    const r = data && data.r;
    if (!r || !data.d) return;
    const { t, esc } = kit;
    const extra = r === 'moves' ? [kit.itemOf(s.mid) ? kit.itemOf(s.mid).name : (data.d.name || ''), period(kit, s), s.kind ? t(`wh.rep.g.${s.kind}`) : ''] : r === 'ws' ? [period(kit, s)] : [];
    const sub = [...extra.filter(Boolean).map((x) => esc(x)), r === 'sheet' || r === 'slow' ? subOf(kit, r, data.d, s) : ''].filter(Boolean).join(esc(kit.ar() ? '، ' : ' · '));
    const now = new Date().toLocaleString(kit.ar() ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Cairo' });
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
