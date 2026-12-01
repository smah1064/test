/*
 * Admin → «الإحصائيات» / "Statistics" (#tab-stats; Management's approved picture, 30 Nov 2026).
 *
 *  - The period: today, this week (from Saturday), this month, the last 3 months, this year, or two days typed; the
 *    file for Excel (the product table) at the end of the row.
 *  - Eight tiles, each against the period before it (like for like: yesterday, last week, the same days of last month,
 *    the 3 months before, the same days of last year): orders, work orders (one per product in an order), different
 *    products sold, pieces, sales, profit after costs, the average order, and orders with a problem or made again.
 *  - Four ready lists: best sellers (by pieces), least sold (products live on the site, nothing sold first), comes back
 *    a lot (a problem on 2 orders or more, with the most common reason), sells a lot but earns little (under 20%).
 *  - Every product in a table: sorted by any column, searched by name, narrowed to a category, with its last 6 months.
 *  - One product (a row clicked): pieces month by month, sizes and colours, the money in one piece, the problems and
 *    their main reason, and the printers and workshops that made it.
 *  - Money (sales, cost, profit, margin, the average order, the money in a piece) only for people who see amounts: the
 *    server leaves it out for the others, and the tiles, list and columns go with it.
 *  - Issue #123 (owner's OK, 30 Nov): a late share says what it counts («١ من ٣ شغلانات معادها جه»); while products
 *    sold with no costs filled in, the profit says «تقريبي» and how many products (as «الحسابات» does), and a product
 *    with none has no margin («من غير تكاليف»); on a phone (600 px or less) the products and the printers and
 *    workshops are rows with a sort box, not tables that scroll sideways; a job's order is «POD-1015», as elsewhere.
 *
 * admin.js calls init({ api, toast, can }) once, show({ auto }) when the tab opens (and every 15 s while open: then
 * nothing is fetched unless a minute has passed), onLang(isOpen) on a language switch and reset() on signing out.
 * The server side: src/app.js GET /api/admin/stats, /api/admin/stats/products/:productId and /api/admin/stats.csv
 * (src/stats.js; test/stats.test.js). The pure helpers at the top need no page (test/admin-stats.test.js).
 */
window.AdminStats = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  const PERIODS = ['today', 'week', 'month', 'quarter', 'year', 'custom'];
  const CAIRO_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
  const ymd = (d) => CAIRO_DAY.format(d);
  const at = (day) => Date.parse(`${day}T12:00:00Z`);
  const dayOf = (t) => new Date(t).toISOString().slice(0, 10);
  const addDays = (day, n) => dayOf(at(day) + n * 864e5);
  /** A period's first and last day (YYYY-MM-DD). The week starts on Saturday, as in Egypt. */
  function rangeOf(period, custom = {}, today = ymd(new Date())) {
    const [Y, M] = today.split('-').map(Number);
    const p2 = (n) => String(n).padStart(2, '0');
    if (period === 'today') return { from: today, to: today };
    if (period === 'week') return { from: addDays(today, -((new Date(at(today)).getUTCDay() + 1) % 7)), to: today };
    if (period === 'month') return { from: `${Y}-${p2(M)}-01`, to: today };
    if (period === 'quarter') return { from: addDays(today, -89), to: today };
    if (period === 'year') return { from: `${Y}-01-01`, to: today };
    const from = custom.from || '';
    const to = custom.to || '';
    return from && to && from > to ? { from: to, to: from } : { from, to };
  }
  /** The same day a month (or year) earlier, kept inside that month (31 March → 28/29 February). */
  function back(day, months) {
    const [y, m, d] = day.split('-').map(Number);
    const first = new Date(Date.UTC(y, m - 1 - months, 1));
    const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    return dayOf(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(d, last)));
  }
  /** The period to compare with, like for like: { from, to }, or null when there is none (an open custom period). */
  function previousOf(period, r) {
    if (!r.from || !r.to) return null;
    if (period === 'month') return { from: back(r.from, 1), to: back(r.to, 1) };
    if (period === 'year') return { from: back(r.from, 12), to: back(r.to, 12) };
    // (This week, Saturday → today, against last week's Saturday → the same weekday: not the days just before, which
    // were last week's end, its Friday included. Issue #125.)
    if (period === 'week') return { from: addDays(r.from, -7), to: addDays(r.to, -7) };
    const days = Math.round((at(r.to) - at(r.from)) / 864e5) + 1;
    return { from: addDays(r.from, -days), to: addDays(r.from, -1) };
  }
  /**
   * How a tile moved: { dir: 'up' | 'down' | 'same', pct } for counts and money (pct null when there was nothing
   * before), { dir, diff } for products and the problem share (points). `good`: whether this direction is good news.
   */
  const LOWER_BETTER = ['problemRate', 'lateOrderRate', 'lateJobRate', 'complaints', 'remade'];
  const AS_DIFF = ['products', 'problemRate', 'lateOrderRate', 'lateJobRate', 'complaints', 'remade'];
  function change(key, cur, prev) {
    if (prev == null || cur == null) return null;
    const dir = cur > prev ? 'up' : cur < prev ? 'down' : 'same';
    const good = dir === 'same' ? null : LOWER_BETTER.includes(key) ? dir === 'down' : dir === 'up';
    if (AS_DIFF.includes(key)) return { dir, good, diff: Math.round(Math.abs(cur - prev) * 10) / 10 };
    return { dir, good, pct: prev ? Math.round(Math.abs((cur - prev) / prev) * 100) : null };
  }
  /** Text searched loosely, as the dashboard's main search does: case, marks and Arabic letter forms (أ/إ/آ → ا, ى → ي, ة → ه) don't matter. */
  const fold = (v) => String(v == null ? '' : v).toLowerCase().normalize('NFKC')
    .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ').trim();
  /**
   * The table's rows: searched (the Arabic and English names whatever the page's language, and the id: issue #128), one
   * category, sorted by a column (names by the page's language).
   */
  function rowsOf(products, { q = '', cat = 'all', sort = 'pieces', dir = 'desc', name = (p) => p.productId } = {}) {
    const want = fold(q);
    const names = (p) => {
      const n = p.productName;
      return [name(p), p.productId, ...(n && typeof n === 'object' ? [n.ar, n.en] : [n])];
    };
    const hit = (p) => (cat === 'all' || p.category === cat) && (!want || names(p).some((x) => fold(x).includes(want)));
    const val = (p) => (sort === 'name' ? name(p) : p[sort] == null ? -Infinity : Number(p[sort]) || 0);
    const sign = dir === 'asc' ? 1 : -1;
    return products.filter(hit).map((p, i) => [p, i]).sort((a, b) => {
      const x = val(a[0]);
      const y = val(b[0]);
      const c = typeof x === 'string' ? x.localeCompare(y, 'ar') : x - y;
      return c * sign || a[1] - b[1];
    }).map((x) => x[0]);
  }
  const helpers = { rangeOf, previousOf, change, rowsOf, back, fold };
  if (typeof document === 'undefined') return { helpers };

  // ==================== The screen ====================
  let H = null; // the host (admin.js): api, toast, can
  const st = { period: 'month', from: '', to: '', data: null, loadedAt: 0, key: '', q: '', cat: 'all', sort: 'pieces', dir: 'desc', product: null, detail: null, failed: false, busy: false, unsold: false, hsort: 'lateRate', hdir: 'desc', house: null, houseDetail: null };
  const $ = (id) => document.getElementById(id);
  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(s);
  // (Never «ليس رقمًا» / "NaN": a number the server left out shows «—». Issue #123, 5.1.)
  const num = (n) => (n == null || n === '' || !Number.isFinite(Number(n)) ? '—' : P().num(n));
  const money = (n) => P().money(Number(n) || 0);
  const tr = (v) => (v && typeof v === 'object' ? P().tr(v) : String(v == null ? '' : v));
  const ar = () => P().lang === 'ar';
  const pct = (n) => { const v = num(n); return v === '—' ? v : ar() ? `${v}٪` : `${v}%`; };
  /** A late share's base: «١ من ٣ شغلانات معادها جه» / «١ من ٣ طلبات معادها جه» (only what has come due is judged). */
  const lateOf = (kind, n, of) => t(`st.lateOf.${kind}.${P().pluralForm(Number(of) || 0)}`, { n: num(n), of: num(of) });
  /** A phone (600 px or less): rows, not tables (issue #123, 5.2 and 7). */
  const PHONE = '(max-width: 600px)';
  const phone = () => typeof window.matchMedia === 'function' && window.matchMedia(PHONE).matches;
  /** A label and its value in a row on a phone. */
  const pair = (label, value) => `<span class="st-pair"><small>${esc(label)}</small><b>${value}</b></span>`;
  /** Some of a product's items sold with no costs: «≈» before its cost, profit and margin; all of them: «—». */
  const noCostAll = (p) => Boolean(p.noCost) && p.margin == null;
  const approxMark = (p) => (p.noCost && !noCostAll(p) ? '≈ ' : '');
  const SEP = () => (ar() ? '، ' : ', ');
  const line = (v) => `<bdi dir="auto">${esc(v)}</bdi>`;
  const nameOf = (p) => tr(p && p.productName) || (p && p.productId) || '';
  const amounts = () => Boolean(st.data && st.data.totals && 'revenue' in st.data.totals);
  const range = () => rangeOf(st.period, { from: st.from, to: st.to });
  const query = (r, prev) => {
    const q = new URLSearchParams();
    if (r.from) q.set('from', r.from);
    if (r.to) q.set('to', r.to);
    if (prev) { q.set('pfrom', prev.from); q.set('pto', prev.to); }
    return q.toString();
  };
  const section = () => $('tab-stats');

  async function load(force) {
    const r = range();
    const key = query(r, previousOf(st.period, r));
    if (!force && st.data && st.key === key && Date.now() - st.loadedAt < 60000) return;
    st.busy = true;
    try {
      st.data = await H.api(`/api/admin/stats?${key}`);
      st.key = key;
      st.loadedAt = Date.now();
      st.failed = false;
      if (st.product) st.detail = await H.api(`/api/admin/stats/products/${encodeURIComponent(st.product)}?${query(r)}`);
      if (st.house) st.houseDetail = await H.api(`/api/admin/stats/houses/${encodeURIComponent(st.house)}?${query(r)}`);
    } catch (e) {
      st.failed = true;
    } finally {
      st.busy = false;
    }
  }

  // ---------- Parts ----------
  function periodBar() {
    const chips = PERIODS.map((p) => `<button type="button" class="na-chip${st.period === p ? ' on' : ''}" aria-pressed="${st.period === p}" data-st-period="${p}">${esc(t('st.period.' + p))}</button>`).join('');
    const custom = st.period === 'custom'
      ? `<span class="st-custom"><label>${esc(t('st.from'))} <input type="date" data-st-day="from" value="${esc(st.from)}"></label><label>${esc(t('st.to'))} <input type="date" data-st-day="to" value="${esc(st.to)}"></label></span>`
      : '';
    return `<div class="st-bar"><div class="na-chips st-periods" role="group" aria-label="${esc(t('st.periodAria'))}">${chips}</div>${custom}<button type="button" class="btn btn-sm st-excel" data-st-excel>⬇ ${esc(t('st.excel'))}</button></div>`;
  }
  function moveText(key, mv, first, prev) {
    if (!mv || mv.dir === 'same') return mv && first ? `<i class="st-same">${esc(t('st.same.' + st.period))}</i>` : '';
    const arrow = mv.dir === 'up' ? '↑' : '↓';
    // (Nothing before: no percentage, the period before's number instead.)
    if (mv.pct === null) return `<i class="${mv.good ? 'st-good' : 'st-bad'}">${esc(`${arrow} ${t('st.before', { n: num(prev) })}`)}</i>`;
    const size = mv.pct != null ? pct(mv.pct) : mv.diff != null ? (/Rate$/.test(key) ? pct(mv.diff) : num(mv.diff)) : '';
    if (!size) return '';
    const vs = first ? ` ${t('st.vs.' + st.period)}` : '';
    return `<i class="${mv.good ? 'st-good' : 'st-bad'}">${esc(`${arrow} ${size}${vs}`)}</i>`;
  }
  function tiles() {
    const d = st.data;
    const T = d.totals;
    const P0 = d.previous && d.previous.totals;
    // (Delays, complaints, made again: Management's second picture. A share with nothing to judge yet shows «—».)
    const keys = ['orders', 'jobs', 'products', 'pieces', ...(amounts() ? ['revenue', 'profit', 'avgOrder'] : []), 'lateOrderRate', 'lateJobRate', 'complaints', 'remade'];
    const of = { lateOrderRate: ['lateOrders', 'judgedOrders'], lateJobRate: ['lateJobs', 'judgedJobs'] };
    return `<div class="st-tiles">${keys.map((k, i) => {
      const v = T[k];
      const isMoney = ['revenue', 'profit', 'avgOrder'].includes(k);
      const none = of[k] && !T[of[k][1]];
      const big = isMoney ? money(v) : none ? '—' : /Rate$/.test(k) ? pct(v) : num(v);
      const small = of[k] && !none ? ` <small>(${esc(lateOf(k === 'lateJobRate' ? 'jobs' : 'orders', T[of[k][0]], T[of[k][1]]))})</small>`
        : k === 'complaints' && v ? ` <small>(${esc(t('st.onOrders', { orders: P().plural('st.orders', T.complaintOrders) }))})</small>` : '';
      const warn = (of[k] && !none && v >= 10) || (k === 'complaints' && v > 0) ? ' warn' : '';
      // (Items sold with no costs filled in: the profit is approximate, as «الحسابات» says. Issue #123, 5.3.)
      const approx = k === 'profit' && rough() ? ` <em class="st-tag t-grey">${esc(t('st.approx'))}</em>` : '';
      return `<div class="st-tile${isMoney ? ' money' : ''}${warn}${approx ? ' rough' : ''}" data-st-tile="${k}"><b>${esc(big)}${small}${approx}</b><span>${esc(t('st.tile.' + k))}</span>${none ? '' : moveText(k, P0 ? change(k, v, P0[k]) : null, i === 0, P0 && P0[k])}</div>`;
    }).join('')}</div>${rough() ? roughNote() : ''}`;
  }
  /** Whether the period's profit is approximate: items sold with no costs filled in (people who see amounts only). */
  const rough = () => amounts() && Number(st.data.totals.missingCosts) > 0;
  /** «المكسب تقريبي: ٣ منتجات اتباعت من غير تكاليف متسجلة…», and the way to fill them in («الحسابات»). */
  function roughNote() {
    const T = st.data.totals;
    const words = T.noCostProducts ? P().plural('st.noCostNote', T.noCostProducts) : P().plural('acc.roughNote', T.missingCosts);
    return `<p class="na-note st-rough" data-st-nocost>${esc(words)}${fillButton()}</p>`;
  }
  const fillButton = () => (H.go && H.can && H.can('accounts.view') ? ` <button type="button" class="link-btn" data-st-fill>${esc(t('st.fillCosts'))}</button>` : '');
  function list(key, rows, empty, extra = '') {
    const body = rows.length ? rows.join('') : `<p class="muted small st-none">${esc(empty)}</p>`;
    return `<div class="st-box" data-st-list="${key}"><h3>${esc(t('st.list.' + key))}<small>${esc(t('st.list.' + key + '.sub', { n: num(st.data.lowMargin) }))}</small></h3>${body}${extra}</div>`;
  }
  function lists() {
    const d = st.data;
    const by = new Map(d.products.map((p) => [p.productId, p]));
    const row = (p, value, cls = '', label = nameOf(p)) => `<button type="button" class="st-li" data-st-product="${esc(p.productId)}"><span>${line(label)}</span><b class="${cls}">${esc(value)}</b></button>`;
    const best = d.lists.best.map((id, i) => { const p = by.get(id); return row(p, i === 0 ? P().plural('st.pieces', p.pieces) : num(p.pieces), '', `${num(i + 1)}. ${nameOf(p)}`); });
    const least = d.lists.least.map((id) => { const p = by.get(id); return row(p, num(p.pieces), p.pieces ? '' : 'st-red'); });
    const returns = d.lists.returns.map((id) => { const p = by.get(id); return row(p, `${pct(p.problemRate)} (${t('st.ofOrders', { n: num(p.problems), of: num(p.orders) })})`, p.problemRate >= 5 ? 'st-red' : 'st-amber'); });
    const reason = d.reason ? `<div class="st-li st-note"><span>${esc(t('st.topReason'))}</span><b>${esc(t('prb.kind.' + d.reason))}</b></div>` : '';
    const boxes = [
      list('best', best, t('st.none.best')),
      list('least', least, t('st.none.least')),
      list('returns', returns, t('st.none.returns'), returns.length ? reason : ''),
    ];
    if (amounts()) {
      const low = d.lists.lowMargin.map((id) => { const p = by.get(id); return row(p, `${approxMark(p)}${pct(p.margin)}`, p.margin < 0 ? 'st-red' : 'st-amber'); });
      boxes.push(list('lowMargin', low, t('st.none.lowMargin', { n: num(d.lowMargin) }), low.length ? `<div class="st-li st-note"><span>${esc(t('st.tip'))}</span><b>${esc(t('st.tipText'))}</b></div>` : ''));
    }
    return `<div class="st-lists${boxes.length === 3 ? ' three' : ''}">${boxes.join('')}</div>`;
  }
  // (Under a day on average, e.g. sent and back the same day: «أقل من يوم», not «٠ يوم».)
  const daysText = (n) => (n < 1 ? t('st.underDay') : Number.isInteger(n) ? P().plural('st.days', n) : t('st.daysN', { n: num(n) }));
  /** The three boxes under the lists: the late printers and workshops, the late orders and why, the complaints. */
  function service() {
    const d = st.data;
    const li = (label, value, cls = '', attrs = '') => `<${attrs ? 'button type="button" ' + attrs : 'div'} class="st-li"><span>${line(label)}</span><b class="${cls}">${esc(value)}</b></${attrs ? 'button' : 'div'}>`;
    const box = (key, rows, empty, extra = '') => `<div class="st-box" data-st-list="${key}"><h3>${esc(t('st.list.' + key))}<small>${esc(t('st.list.' + key + '.sub'))}</small></h3>${rows.length ? rows.join('') : `<p class="muted small st-none">${esc(empty)}</p>`}${extra}</div>`;
    // (The share, then what it counts: only the jobs whose agreed day has come. Issue #123, point 6.)
    const lateHouses = d.houses.filter((h) => h.late > 0).slice(0, 5).map((h, i) => `<button type="button" class="st-li st-li2" data-st-house="${esc(h.houseId)}"><span>${line(`${num(i + 1)}. ${h.name || t('st.d.someHouse')}`)}</span><b class="${h.lateRate >= 25 ? 'st-red' : h.lateRate >= 10 ? 'st-amber' : ''}">${esc(pct(h.lateRate))}</b><small class="st-sub">${esc(`(${lateOf('jobs', h.late, h.judged)})${SEP()}${t('st.avgLate', { d: daysText(h.lateDays) })}`)}</small></button>`);
    const noDue = d.noDue ? `<p class="muted small st-foot">${esc(P().plural('st.noDue', d.noDue))}</p>` : '';
    const L = d.late;
    const T = d.totals;
    const lateRows = T.lateOrders ? [
      li(t('st.why.house'), num(L.reasons.house)), li(t('st.why.redo'), num(L.reasons.redo)), li(t('st.why.ours'), num(L.reasons.ours)),
      ...(L.open ? [li(t('st.late.open'), num(L.open), 'st-red')] : []),
      ...(L.express ? [li(t('st.late.express'), num(L.express))] : []),
      li(t('st.late.avg'), daysText(L.avgDays)),
      ...(L.topProduct ? [li(t('st.late.top'), `${tr(L.topProduct.productName)} (${num(L.topProduct.orders)})`, '', `data-st-product="${esc(L.topProduct.productId)}"`)] : []),
    ] : [];
    const C = d.complaints;
    const compRows = T.complaints ? [
      ...C.kinds.map((k) => li(t('prb.kind.' + k.kind), num(k.n))),
      li(t('st.comp.ended'), `${num(C.remade)} / ${num(C.refundedCount)}`),
      ...(C.open ? [li(t('st.comp.open'), num(C.open), 'st-red')] : []),
    ] : [];
    return `<div class="st-lists three">${box('lateHouses', lateHouses, t('st.none.lateHouses'), noDue)}${box('lateOrders', lateRows, t('st.none.lateOrders'))}${box('complaints', compRows, t('st.none.complaints'))}</div>`;
  }
  /** On a phone: the sort box (a column) and the direction, for the rows that stand for a table. */
  function sortBar(kind, cols, key, dir) {
    const opts = cols.map(([k, w]) => `<option value="${k}"${key === k ? ' selected' : ''}>${esc(t(w))}</option>`).join('');
    const words = key === 'name' ? (dir === 'asc' ? 'st.dir.nameAsc' : 'st.dir.nameDesc') : dir === 'asc' ? 'st.dir.asc' : 'st.dir.desc';
    return `<div class="st-sortbar"><label>${esc(t('st.sortBy'))} <select data-st-${kind}sel>${opts}</select></label><button type="button" class="btn btn-sm" data-st-${kind}dir>${esc(t(words))}</button></div>`;
  }
  /** Every printer and workshop that had work in the period, sortable; a row opens its jobs. */
  function housesTable() {
    const d = st.data;
    if (!d.houses.length) return `<div class="st-box st-houses-none" data-st-part="houses"><h3>${esc(t('st.h.title'))}</h3><p class="muted small">${esc(t('st.h.none'))}</p></div>`;
    const cols = [['name', 'st.h.name'], ['jobs', 'st.h.jobs'], ['pieces', 'st.col.pieces'], ['lateRate', 'st.h.late'], ['lateDays', 'st.h.lateDays'], ['avgDays', 'st.h.avgDays'], ['open', 'st.h.open'], ['remade', 'st.d.remade'], ['complaints', 'st.h.complaints'], ...(amounts() ? [['cost', 'st.h.cost']] : [])];
    const rows = rowsOf(d.houses, { sort: st.hsort, dir: st.hdir, name: (h) => h.name || '' });
    const tag = (v, cls) => `<span class="st-tag ${cls}">${esc(v)}</span>`;
    const dash = '<span class="muted">—</span>';
    const lateTag = (h) => (h.lateRate == null ? dash : h.late ? tag(pct(h.lateRate), h.lateRate >= 25 ? 't-red' : 't-amber') : esc(pct(0)));
    const foot = `<p class="muted small st-foot" data-st-latenote>${esc(t('st.h.lateNote'))}</p><p class="muted small">${esc(t(amounts() ? 'st.h.hint' : 'st.h.hintNoMoney'))}</p>`;
    if (phone()) {
      // (A phone: each printer or workshop a row; a tap opens its jobs.)
      const cards = rows.map((h) => `<button type="button" class="st-card" data-st-house="${esc(h.houseId)}"><span class="st-card-h"><b>${line(h.name || t('st.d.someHouse'))}</b>${lateTag(h)}</span>${h.judged ? `<span class="st-card-sub">${esc(`${lateOf('jobs', h.late, h.judged)}${h.late ? `${SEP()}${t('st.avgLate', { d: daysText(h.lateDays) })}` : ''}`)}</span>` : ''}<span class="st-card-g">${pair(t('st.h.jobs'), esc(num(h.jobs)))}${pair(t('st.col.pieces'), esc(num(h.pieces)))}${pair(t('st.h.avgDays'), h.avgDays == null ? '—' : esc(daysText(h.avgDays)))}${pair(t('st.h.open'), h.open ? tag(num(h.open), 't-red') : esc(num(0)))}${pair(t('st.d.remade'), esc(num(h.remade)))}${pair(t('st.h.complaints'), esc(num(h.complaints)))}${amounts() ? pair(t('st.h.cost'), esc(num(h.cost))) : ''}</span></button>`).join('');
      return `<h3 class="st-h">${esc(t('st.h.title'))}</h3>${sortBar('h', cols, st.hsort, st.hdir)}<div class="st-cards" data-st-part="houses">${cards}</div>${foot}`;
    }
    const head = cols.map(([k, w]) => `<th${st.hsort === k ? ` class="on" aria-sort="${st.hdir === 'asc' ? 'ascending' : 'descending'}"` : ''}><button type="button" data-st-hsort="${k}">${esc(t(w))}${st.hsort === k ? (st.hdir === 'asc' ? ' ▴' : ' ▾') : ''}</button></th>`).join('');
    // (The late share with its base, «١ من ٣ شغلانات معادها جه»: only the jobs whose agreed day has come; the note under the table.)
    const body = rows.map((h) => `<tr data-st-house="${esc(h.houseId)}" tabindex="0"><td><b>${line(h.name || t('st.d.someHouse'))}</b></td><td>${esc(num(h.jobs))}</td><td>${esc(num(h.pieces))}</td><td>${lateTag(h)}${h.judged ? `<small class="st-base">${esc(lateOf('jobs', h.late, h.judged))}</small>` : ''}</td><td>${h.lateDays == null ? dash : esc(daysText(h.lateDays))}</td><td>${h.avgDays == null ? dash : esc(daysText(h.avgDays))}</td><td>${h.open ? tag(num(h.open), 't-red') : esc(num(0))}</td><td>${esc(num(h.remade))}</td><td>${esc(num(h.complaints))}</td>${amounts() ? `<td>${esc(num(h.cost))}</td>` : ''}</tr>`).join('');
    return `<h3 class="st-h">${esc(t('st.h.title'))}</h3><div class="st-tablewrap" data-st-part="houses"><table class="st-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
      ${foot}`;
  }
  /** One printer or workshop: its jobs in the period (late first) and the products it made. */
  function houseView() {
    const d = st.houseDetail;
    const h = st.data.houses.find((x) => x.houseId === st.house) || { name: d.name, jobs: d.jobs.length, late: d.jobs.filter((j) => j.late).length };
    const day = (v) => (v ? new Date(`${v}T12:00:00Z`).toLocaleDateString(ar() ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '—');
    // (The order as the rest of the dashboard writes it: «POD-1015», in its own direction. Issue #123, point 8.)
    const orderRef = (n) => `<bdi dir="ltr">${esc(n == null ? '' : n)}</bdi>`;
    const done = (j) => (j.doneDay ? esc(day(j.doneDay)) : `<span class="muted">${esc(t('st.hd.out'))}</span>`);
    const lateCell = (j) => `${j.late ? `<span class="st-tag ${j.open ? 't-red' : 't-amber'}">${esc(j.open ? t('st.hd.lateOpen', { d: daysText(j.lateDays) }) : daysText(j.lateDays))}</span>` : j.due ? esc(t('st.hd.onTime')) : `<span class="muted">${esc(t('st.hd.noDue'))}</span>`}${j.redo ? ` <span class="st-tag t-amber">${esc(t('st.hd.redo'))}</span>` : ''}`;
    const jobRows = d.jobs.map((j) => `<tr class="${j.late ? 'late' : ''}"><td>${orderRef(j.orderNumber)}</td><td>${line(tr(j.productName))}</td><td>${esc(num(j.pieces))}</td><td>${esc(day(j.sent))}</td><td>${esc(day(j.due))}</td><td>${done(j)}</td><td>${lateCell(j)}</td></tr>`).join('');
    // (A phone: each job a row, not a table that scrolls sideways.)
    const jobCards = () => `<div class="st-cards flat">${d.jobs.map((j) => `<div class="st-card${j.late ? ' late' : ''}"><span class="st-card-h"><b>${orderRef(j.orderNumber)}${SEP()}${line(tr(j.productName))}</b><span>${lateCell(j)}</span></span><span class="st-card-g">${pair(t('st.col.pieces'), esc(num(j.pieces)))}${pair(t('st.hd.sent'), esc(day(j.sent)))}${pair(t('st.hd.due'), esc(day(j.due)))}${pair(t('st.hd.done'), done(j))}</span></div>`).join('')}</div>`;
    const prodRows = d.products.map((p) => `<button type="button" class="st-li" data-st-product="${esc(p.productId)}"><span>${line(tr(p.productName))}</span><b class="${p.late ? 'st-amber' : ''}">${esc(P().plural('st.pieces', p.pieces))}${p.late ? `${SEP()}${t('st.hd.lateN', { n: num(p.late) })}` : ''}</b></button>`).join('');
    return `<div class="st-detail" data-st-house-detail="${esc(st.house)}"><button type="button" class="tl-linkish st-back" data-st-back>${esc(t('st.d.back'))}</button>
      <h2>${line(h.name || t('st.d.someHouse'))} <small>${esc(t('st.period.' + st.period))}: ${esc(t('st.hd.sum', { jobs: P().plural('st.jobs', d.jobs.length), late: num(d.jobs.filter((j) => j.late).length) }))}</small></h2>
      <div class="st-two"><div class="st-box" data-st-part="jobs"><h3>${esc(t('st.hd.jobs'))}</h3>${d.jobs.length ? phone() ? jobCards() : `<div class="st-tablewrap flat"><table class="st-table"><thead><tr><th>${esc(t('st.hd.order'))}</th><th>${esc(t('st.col.name'))}</th><th>${esc(t('st.col.pieces'))}</th><th>${esc(t('st.hd.sent'))}</th><th>${esc(t('st.hd.due'))}</th><th>${esc(t('st.hd.done'))}</th><th>${esc(t('st.hd.late'))}</th></tr></thead><tbody>${jobRows}</tbody></table></div>` : `<p class="muted small">${esc(t('st.hd.noJobs'))}</p>`}</div>
      <div class="st-box" data-st-part="products"><h3>${esc(t('st.hd.products'))}</h3>${prodRows || `<p class="muted small">${esc(t('st.hd.noJobs'))}</p>`}</div></div></div>`;
  }
  function spark(trend) {
    const max = Math.max(1, ...trend);
    return `<span class="st-spark" aria-hidden="true">${trend.map((v) => `<i style="height:${Math.max(2, Math.round((v / max) * 18))}px"></i>`).join('')}</span>`;
  }
  function table() {
    const d = st.data;
    const cols = [['name', 'st.col.name'], ['orders', 'st.col.orders'], ['pieces', 'st.col.pieces'],
      ...(amounts() ? [['revenue', 'st.col.revenue'], ['cost', 'st.col.cost'], ['profit', 'st.col.profit'], ['margin', 'st.col.margin']] : []),
      ['problemRate', 'st.col.problems'], ['late', 'st.col.late'], ['trend', 'st.col.trend']];
    const head = cols.map(([k, w]) => (k === 'trend'
      ? `<th>${esc(t(w))}</th>`
      : `<th${st.sort === k ? ` class="on" aria-sort="${st.dir === 'asc' ? 'ascending' : 'descending'}"` : ''}><button type="button" data-st-sort="${k}">${esc(t(w))}${st.sort === k ? (st.dir === 'asc' ? ' ▴' : ' ▾') : ''}</button></th>`)).join('');
    // (Products that sold nothing: hidden until asked for, or while searching; the catalogue is long.)
    const all = rowsOf(d.products, { q: st.q, cat: st.cat, sort: st.sort, dir: st.dir, name: nameOf });
    const unsold = all.filter((p) => !p.pieces).length;
    const rows = st.unsold || st.q.trim() ? all : all.filter((p) => p.pieces);
    const tag = (v, cls) => `<span class="st-tag ${cls}">${esc(v)}</span>`;
    const dash = '<span class="muted">—</span>';
    // (Sold with no costs filled in: «≈» while some are, «—» and «من غير تكاليف» while none is costed. Issue #123, 5.3.)
    const moneyCell = (p, v) => (noCostAll(p) ? dash : esc(`${approxMark(p)}${num(v)}`));
    const marginCell = (p) => (noCostAll(p) ? tag(t('st.noCost'), 't-grey') : p.margin == null ? dash : tag(`${approxMark(p)}${pct(p.margin)}`, p.noCost ? 't-grey' : p.margin < d.lowMargin ? (p.margin < 0 ? 't-red' : 't-amber') : 't-green'));
    const probCell = (p) => (p.problemRate >= 5 ? tag(pct(p.problemRate), 't-red') : esc(pct(p.problemRate)));
    const lateCell = (p) => (p.late ? tag(num(p.late), 't-amber') : esc(num(p.late || 0)));
    const cats = (d.categories || []).map((c) => `<option value="${esc(c.id)}"${st.cat === c.id ? ' selected' : ''}>${esc(tr(c.name))}</option>`).join('');
    const bar = `<div class="st-tablebar"><input type="search" class="st-find" data-st-find value="${esc(st.q)}" placeholder="${esc(t('st.find'))}" aria-label="${esc(t('st.find'))}"><select data-st-cat aria-label="${esc(t('st.cat'))}"><option value="all">${esc(t('st.catAll'))}</option>${cats}</select><span class="muted small">${esc(P().plural('st.products', rows.length))}</span>${unsold && !st.q.trim() ? `<button type="button" class="btn btn-sm" data-st-unsold>${esc(st.unsold ? t('st.hideUnsold') : t('st.showUnsold', { n: num(unsold) }))}</button>` : ''}</div>`;
    if (phone()) {
      // (A phone: each product a row with its numbers under its name; a tap opens its details. Issue #123, 5.2.)
      const cards = rows.map((p) => `<button type="button" class="st-card" data-st-product="${esc(p.productId)}"><span class="st-card-h"><b>${line(nameOf(p))}</b>${spark(p.trend)}</span><span class="st-card-g">${pair(t('st.col.orders'), esc(num(p.orders)))}${pair(t('st.col.pieces'), esc(num(p.pieces)))}${amounts() ? `${pair(t('st.col.revenue'), esc(num(p.revenue)))}${pair(t('st.col.cost'), moneyCell(p, p.cost))}${pair(t('st.col.profit'), moneyCell(p, p.profit))}${pair(t('st.col.margin'), marginCell(p))}` : ''}${pair(t('st.col.problems'), probCell(p))}${pair(t('st.col.late'), lateCell(p))}</span></button>`).join('');
      return `${bar}${sortBar('', cols.filter(([k]) => k !== 'trend'), st.sort, st.dir)}<div class="st-cards" data-st-part="products">${cards || `<p class="muted small">${esc(t('st.noMatch'))}</p>`}</div>
      <p class="muted small">${esc(t('st.cardHint'))}</p>`;
    }
    const body = rows.map((p) => `<tr data-st-product="${esc(p.productId)}" tabindex="0"><td><b>${line(nameOf(p))}</b></td><td>${esc(num(p.orders))}</td><td>${esc(num(p.pieces))}</td>${amounts() ? `<td>${esc(num(p.revenue))}</td><td>${moneyCell(p, p.cost)}</td><td>${moneyCell(p, p.profit)}</td><td>${marginCell(p)}</td>` : ''}<td>${probCell(p)}</td><td>${lateCell(p)}</td><td>${spark(p.trend)}</td></tr>`).join('');
    return `${bar}
      <div class="st-tablewrap" data-st-part="products"><table class="st-table"><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${cols.length}" class="muted">${esc(t('st.noMatch'))}</td></tr>`}</tbody></table></div>
      <p class="muted small">${esc(t('st.tableHint'))}</p>`;
  }
  function monthName(m) {
    return new Date(`${m}-15T12:00:00Z`).toLocaleDateString(ar() ? 'ar-EG' : 'en-GB', { month: 'long', timeZone: 'UTC' });
  }
  function detail() {
    const d = st.detail;
    const p = st.data.products.find((x) => x.productId === st.product) || { productId: st.product, productName: st.product };
    const m = d.money || {};
    // (Sold with no costs filled in: some → «≈» and «تقريبي»; all → no margin and no profit, «من غير تكاليف». 5.3.)
    const cd = d.costed || { lines: 0, noCost: 0 };
    const none = Boolean(m.perPiece) && cd.lines > 0 && cd.noCost === cd.lines;
    const some = Boolean(m.perPiece) && cd.noCost > 0 && !none;
    const sum = [t('st.d.sum', { pieces: P().plural('st.pieces', d.pieces), orders: P().plural('st.orders', d.orders) }), ...(m.margin != null ? [t('st.d.margin', { m: `${some ? '≈ ' : ''}${pct(m.margin)}` })] : none ? [t('st.noCost')] : [])].join(SEP());
    const maxT = Math.max(1, ...d.trend.map((x) => x.pieces));
    const bars = `<div class="st-bars">${d.trend.map((x) => `<div><b>${x.pieces ? esc(num(x.pieces)) : ''}</b><i style="height:${Math.round((x.pieces / maxT) * 120)}px"></i>${esc(monthName(x.month))}</div>`).join('')}</div>`;
    const maxS = Math.max(1, ...d.sizes.map((x) => x.pieces), ...d.colors.map((x) => x.pieces));
    const hbar = (label, n, color) => `<div class="st-hbar"><span>${line(label)}</span><span class="b"><i style="width:${Math.max(3, Math.round((n / maxS) * 100))}%${color ? `;background:${esc(color)}` : ''}"></i></span><b>${esc(num(n))}</b></div>`;
    const sizes = d.sizes.map((x) => hbar(tr(x.label) || x.id, x.pieces)).join('') + d.colors.map((x) => hbar(tr(x.name) || x.id, x.pieces, /^#[0-9a-f]{3,8}$/i.test(x.hex || '') ? x.hex : '#2b3140')).join('');
    const li = (label, value, cls = '') => `<div class="st-li"><span>${esc(label)}</span><b class="${cls}">${esc(value)}</b></div>`;
    const per = m.perPiece;
    const costLines = none
      ? [li(t('st.d.blank'), '—'), li(t('st.d.print'), '—'), li(t('st.d.other'), '—'), li(t('st.d.profit'), '—')]
      : [li(t('st.d.blank'), money(per && per.blank)), li(t('st.d.print'), money(per && per.print)), li(t('st.d.other'), money(per && per.other)), li(t('st.d.profit'), `${some ? '≈ ' : ''}${money(per && per.profit)}${m.margin != null ? ` (${pct(m.margin)})` : ''}`, some ? 'rough' : per && per.profit < 0 ? 'st-red' : m.margin != null && m.margin < st.data.lowMargin ? 'st-amber' : 'st-green')];
    const costNote = none || some ? `<p class="na-note st-rough" data-st-nocost>${esc(none ? t('st.d.noCostAll') : t('st.d.noCostSome', { n: num(cd.noCost), of: num(cd.lines) }))}${fillButton()}</p>` : '';
    const moneyBox = per ? `<div class="st-box" data-st-part="money"><h3>${esc(t('st.d.money'))}${some || none ? ` <em class="st-tag t-grey">${esc(t(none ? 'st.noCost' : 'st.approx'))}</em>` : ''}</h3>${d.pieces ? [li(t('st.d.price'), money(per.price)), ...costLines].join('') + costNote : `<p class="muted small">${esc(t('st.d.noSales'))}</p>`}</div>` : '';
    const pr = d.problems;
    const made = d.madeAt.length ? d.madeAt.map((x) => `${x.name || t('st.d.someHouse')} ${pct(x.share)}${x.late ? ` (${t('st.hd.lateN', { n: num(x.late) })})` : ''}`).join(SEP()) : t('st.d.notSent');
    const probBox = `<div class="st-box" data-st-part="problems"><h3>${esc(t('st.d.problems'))}</h3>${li(t('st.d.withProblem'), d.orders ? `${pct(Math.round((pr.orders / d.orders) * 1000) / 10)} (${t('st.ofOrders', { n: num(pr.orders), of: num(d.orders) })})` : num(0), pr.orders && pr.orders / Math.max(1, d.orders) >= 0.05 ? 'st-red' : '')}${li(t('st.d.remade'), num(pr.remade))}${li(t('st.d.refunded'), num(pr.refundedCount))}${li(t('st.topReason'), pr.reason ? t('prb.kind.' + pr.reason) : '—')}${li(t('st.d.madeAt'), made)}</div>`;
    return `<div class="st-detail" data-st-detail="${esc(st.product)}"><button type="button" class="tl-linkish st-back" data-st-back>${esc(t('st.d.back'))}</button>
      <h2>${line(nameOf(p))} <small>${esc(t('st.period.' + st.period))}: ${esc(sum)}</small></h2>
      <div class="st-two"><div class="st-box" data-st-part="trend"><h3>${esc(t('st.d.trend'))}</h3>${bars}</div><div class="st-box" data-st-part="sizes"><h3>${esc(t('st.d.sizes'))}</h3>${sizes || `<p class="muted small">${esc(t('st.d.noSizes'))}</p>`}</div></div>
      <div class="st-two">${moneyBox}${probBox}</div></div>`;
  }

  function render() {
    const el = section();
    if (!el || !H) return;
    const focus = document.activeElement && document.activeElement.closest && document.activeElement.closest('#tab-stats') ? document.activeElement : null;
    const focusKey = focus && (focus.matches('[data-st-find]') ? 'find' : null);
    const caret = focusKey ? focus.selectionStart : 0;
    let body;
    if (!st.data) body = `<p class="na-loading">${esc(st.failed ? t('st.failed') : t('st.loading'))}</p>`;
    else if (st.product && st.detail) body = detail();
    else if (st.house && st.houseDetail) body = houseView();
    else body = `${tiles()}${lists()}${service()}${housesTable()}<h3 class="st-h">${esc(t('st.productsTitle'))}</h3>${table()}`;
    el.innerHTML = `<p class="muted st-lead">${esc(t(amounts() || !st.data ? 'st.lead' : 'st.leadNoMoney'))}</p>${periodBar()}${st.failed && st.data ? `<p class="st-red small">${esc(t('st.failed'))}</p>` : ''}${body}`;
    if (focusKey === 'find') {
      const f = el.querySelector('[data-st-find]');
      if (f) { f.focus(); try { f.setSelectionRange(caret, caret); } catch (e) { /* not a text box */ } }
    }
  }

  async function show({ auto } = {}) {
    if (!st.data) render();
    await load(!auto);
    // (Not while someone types a day or a search: the 15-second refresh leaves the screen as it is.)
    if (auto && document.activeElement && document.activeElement.closest && document.activeElement.closest('#tab-stats input, #tab-stats select')) return;
    render();
  }
  async function openProduct(id) {
    st.product = id;
    st.detail = null;
    try {
      st.detail = await H.api(`/api/admin/stats/products/${encodeURIComponent(id)}?${query(range())}`);
    } catch (e) {
      st.product = null;
      H.toast(t('st.failed'));
    }
    render();
    const el = section();
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' });
  }
  async function openHouse(id) {
    st.house = id;
    st.product = null;
    st.houseDetail = null;
    try {
      st.houseDetail = await H.api(`/api/admin/stats/houses/${encodeURIComponent(id)}?${query(range())}`);
    } catch (e) {
      st.house = null;
      H.toast(t('st.failed'));
    }
    render();
    const el = section();
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' });
  }
  function download() {
    const b = document.createElement('button');
    b.dataset.download = `/api/admin/stats.csv?${query(range())}`;
    b.hidden = true;
    document.body.appendChild(b);
    b.click();
    b.remove();
    H.toast(t('st.excelToast'));
  }

  function init(host) {
    H = host;
    const el = section();
    if (!el) return;
    el.addEventListener('click', async (e) => {
      const per = e.target.closest('[data-st-period]');
      if (per) {
        st.period = per.dataset.stPeriod;
        if (st.period === 'custom' && !st.from) { const r = rangeOf('month'); st.from = r.from; st.to = r.to; }
        render();
        await load(true);
        render();
        return;
      }
      if (e.target.closest('[data-st-excel]')) return download();
      const sort = e.target.closest('[data-st-sort]');
      if (sort) {
        const k = sort.dataset.stSort;
        if (st.sort === k) st.dir = st.dir === 'asc' ? 'desc' : 'asc';
        else { st.sort = k; st.dir = k === 'name' ? 'asc' : 'desc'; }
        return render();
      }
      const hsort = e.target.closest('[data-st-hsort]');
      if (hsort) {
        const k = hsort.dataset.stHsort;
        if (st.hsort === k) st.hdir = st.hdir === 'asc' ? 'desc' : 'asc';
        else { st.hsort = k; st.hdir = k === 'name' ? 'asc' : 'desc'; }
        return render();
      }
      if (e.target.closest('[data-st-unsold]')) { st.unsold = !st.unsold; return render(); }
      // (A phone: the direction next to the sort box.)
      if (e.target.closest('[data-st-dir]')) { st.dir = st.dir === 'asc' ? 'desc' : 'asc'; return render(); }
      if (e.target.closest('[data-st-hdir]')) { st.hdir = st.hdir === 'asc' ? 'desc' : 'asc'; return render(); }
      // («سجّل التكاليف»: «الأسعار والتكاليف» showing the products with no costs, as the note in «الحسابات» does. Issue #126.)
      if (e.target.closest('[data-st-fill]') && H.go) {
        await H.go({ tab: 'accounts' });
        const acc = $('tab-accounts');
        if (acc && !acc.hidden && window.AdminAccounts && AdminAccounts.open) await AdminAccounts.open('prices', { noCost: true });
        return undefined;
      }
      if (e.target.closest('[data-st-back]')) { st.product = null; st.detail = null; st.house = null; st.houseDetail = null; return render(); }
      const house = e.target.closest('[data-st-house]');
      if (house) return openHouse(house.dataset.stHouse);
      const prod = e.target.closest('[data-st-product]');
      if (prod) { st.house = null; st.houseDetail = null; return openProduct(prod.dataset.stProduct); }
      return undefined;
    });
    el.addEventListener('keydown', (e) => {
      const row = e.target.closest && e.target.closest('tr[data-st-product], tr[data-st-house]');
      if (row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (row.dataset.stHouse) openHouse(row.dataset.stHouse); else openProduct(row.dataset.stProduct); }
    });
    // (Turned between a phone's width and a wider one: rows and tables swap.)
    if (typeof window.matchMedia === 'function') {
      const mq = window.matchMedia(PHONE);
      const redraw = () => { if (st.data && !el.hidden) render(); };
      if (mq.addEventListener) mq.addEventListener('change', redraw); else if (mq.addListener) mq.addListener(redraw);
    }
    el.addEventListener('input', (e) => {
      if (e.target.matches('[data-st-find]')) { st.q = e.target.value; render(); }
    });
    el.addEventListener('change', async (e) => {
      if (e.target.matches('[data-st-cat]')) { st.cat = e.target.value; render(); return; }
      if (e.target.matches('[data-st-sel]')) { st.sort = e.target.value; st.dir = st.sort === 'name' ? 'asc' : 'desc'; render(); return; }
      if (e.target.matches('[data-st-hsel]')) { st.hsort = e.target.value; st.hdir = st.hsort === 'name' ? 'asc' : 'desc'; render(); return; }
      const day = e.target.closest('[data-st-day]');
      if (day) {
        st[day.dataset.stDay] = /^\d{4}-\d{2}-\d{2}$/.test(day.value) ? day.value : '';
        await load(true);
        render();
      }
    });
  }
  function onLang(isOpen) { if (isOpen) render(); }
  function reset() {
    Object.assign(st, { period: 'month', from: '', to: '', data: null, loadedAt: 0, key: '', q: '', cat: 'all', sort: 'pieces', dir: 'desc', product: null, detail: null, failed: false, unsold: false, hsort: 'lateRate', hdir: 'desc', house: null, houseDetail: null });
    const el = section();
    if (el) el.innerHTML = '';
  }

  return { init, show, onLang, reset, helpers };
})();
if (typeof module !== 'undefined') module.exports = window.AdminStats;
