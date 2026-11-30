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
    const days = Math.round((at(r.to) - at(r.from)) / 864e5) + 1;
    return { from: addDays(r.from, -days), to: addDays(r.from, -1) };
  }
  /**
   * How a tile moved: { dir: 'up' | 'down' | 'same', pct } for counts and money (pct null when there was nothing
   * before), { dir, diff } for products and the problem share (points). `good`: whether this direction is good news.
   */
  function change(key, cur, prev) {
    if (prev == null || cur == null) return null;
    const dir = cur > prev ? 'up' : cur < prev ? 'down' : 'same';
    const good = dir === 'same' ? null : key === 'problemRate' ? dir === 'down' : dir === 'up';
    if (key === 'products' || key === 'problemRate') return { dir, good, diff: Math.round(Math.abs(cur - prev) * 10) / 10 };
    return { dir, good, pct: prev ? Math.round(Math.abs((cur - prev) / prev) * 100) : null };
  }
  /** The table's rows: searched (either name or the id), one category, sorted by a column (names by the page's language). */
  function rowsOf(products, { q = '', cat = 'all', sort = 'pieces', dir = 'desc', name = (p) => p.productId } = {}) {
    const want = String(q || '').trim().toLowerCase();
    const hit = (p) => (cat === 'all' || p.category === cat) && (!want || [name(p), p.productId].some((x) => String(x || '').toLowerCase().includes(want)));
    const val = (p) => (sort === 'name' ? name(p) : sort === 'margin' ? (p.margin == null ? -Infinity : p.margin) : Number(p[sort]) || 0);
    const sign = dir === 'asc' ? 1 : -1;
    return products.filter(hit).map((p, i) => [p, i]).sort((a, b) => {
      const x = val(a[0]);
      const y = val(b[0]);
      const c = typeof x === 'string' ? x.localeCompare(y, 'ar') : x - y;
      return c * sign || a[1] - b[1];
    }).map((x) => x[0]);
  }
  const helpers = { rangeOf, previousOf, change, rowsOf, back };
  if (typeof document === 'undefined') return { helpers };

  // ==================== The screen ====================
  let H = null; // the host (admin.js): api, toast, can
  const st = { period: 'month', from: '', to: '', data: null, loadedAt: 0, key: '', q: '', cat: 'all', sort: 'pieces', dir: 'desc', product: null, detail: null, failed: false, busy: false, unsold: false };
  const $ = (id) => document.getElementById(id);
  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(s);
  const num = (n) => P().num(n);
  const money = (n) => P().money(Number(n) || 0);
  const tr = (v) => (v && typeof v === 'object' ? P().tr(v) : String(v == null ? '' : v));
  const ar = () => P().lang === 'ar';
  const pct = (n) => (ar() ? `${num(n)}٪` : `${num(n)}%`);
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
    if (!mv || mv.dir === 'same') return mv && first ? `<i class="st-same">${esc(t('st.same'))}</i>` : '';
    const arrow = mv.dir === 'up' ? '↑' : '↓';
    // (Nothing before: no percentage, the period before's number instead.)
    if (mv.pct === null) return `<i class="${mv.good ? 'st-good' : 'st-bad'}">${esc(`${arrow} ${t('st.before', { n: num(prev) })}`)}</i>`;
    const size = mv.pct != null ? pct(mv.pct) : mv.diff != null ? (key === 'problemRate' ? pct(mv.diff) : num(mv.diff)) : '';
    if (!size) return '';
    const vs = first ? ` ${t('st.vs.' + st.period)}` : '';
    return `<i class="${mv.good ? 'st-good' : 'st-bad'}">${esc(`${arrow} ${size}${vs}`)}</i>`;
  }
  function tiles() {
    const d = st.data;
    const T = d.totals;
    const P0 = d.previous && d.previous.totals;
    const keys = ['orders', 'jobs', 'products', 'pieces', ...(amounts() ? ['revenue', 'profit', 'avgOrder'] : []), 'problemRate'];
    return `<div class="st-tiles">${keys.map((k, i) => {
      const v = T[k];
      const big = ['revenue', 'profit', 'avgOrder'].includes(k) ? money(v) : k === 'problemRate' ? pct(v) : num(v);
      return `<div class="st-tile${['revenue', 'profit', 'avgOrder'].includes(k) ? ' money' : ''}" data-st-tile="${k}"><b>${esc(big)}</b><span>${esc(t('st.tile.' + k))}</span>${moveText(k, P0 ? change(k, v, P0[k]) : null, i === 0, P0 && P0[k])}</div>`;
    }).join('')}</div>`;
  }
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
      const low = d.lists.lowMargin.map((id) => { const p = by.get(id); return row(p, pct(p.margin), p.margin < 0 ? 'st-red' : 'st-amber'); });
      boxes.push(list('lowMargin', low, t('st.none.lowMargin', { n: num(d.lowMargin) }), low.length ? `<div class="st-li st-note"><span>${esc(t('st.tip'))}</span><b>${esc(t('st.tipText'))}</b></div>` : ''));
    }
    return `<div class="st-lists${boxes.length === 3 ? ' three' : ''}">${boxes.join('')}</div>`;
  }
  function spark(trend) {
    const max = Math.max(1, ...trend);
    return `<span class="st-spark" aria-hidden="true">${trend.map((v) => `<i style="height:${Math.max(2, Math.round((v / max) * 18))}px"></i>`).join('')}</span>`;
  }
  function table() {
    const d = st.data;
    const cols = [['name', 'st.col.name'], ['orders', 'st.col.orders'], ['pieces', 'st.col.pieces'],
      ...(amounts() ? [['revenue', 'st.col.revenue'], ['cost', 'st.col.cost'], ['profit', 'st.col.profit'], ['margin', 'st.col.margin']] : []),
      ['problemRate', 'st.col.problems'], ['trend', 'st.col.trend']];
    const head = cols.map(([k, w]) => (k === 'trend'
      ? `<th>${esc(t(w))}</th>`
      : `<th${st.sort === k ? ` class="on" aria-sort="${st.dir === 'asc' ? 'ascending' : 'descending'}"` : ''}><button type="button" data-st-sort="${k}">${esc(t(w))}${st.sort === k ? (st.dir === 'asc' ? ' ▴' : ' ▾') : ''}</button></th>`)).join('');
    // (Products that sold nothing: hidden until asked for, or while searching; the catalogue is long.)
    const all = rowsOf(d.products, { q: st.q, cat: st.cat, sort: st.sort, dir: st.dir, name: nameOf });
    const unsold = all.filter((p) => !p.pieces).length;
    const rows = st.unsold || st.q.trim() ? all : all.filter((p) => p.pieces);
    const tag = (v, cls) => `<span class="st-tag ${cls}">${esc(v)}</span>`;
    const body = rows.map((p) => `<tr data-st-product="${esc(p.productId)}" tabindex="0"><td><b>${line(nameOf(p))}</b></td><td>${esc(num(p.orders))}</td><td>${esc(num(p.pieces))}</td>${amounts() ? `<td>${esc(num(p.revenue))}</td><td>${esc(num(p.cost))}</td><td>${esc(num(p.profit))}</td><td>${p.margin == null ? '<span class="muted">—</span>' : tag(pct(p.margin), p.margin < d.lowMargin ? (p.margin < 0 ? 't-red' : 't-amber') : 't-green')}</td>` : ''}<td>${p.problemRate >= 5 ? tag(pct(p.problemRate), 't-red') : esc(pct(p.problemRate))}</td><td>${spark(p.trend)}</td></tr>`).join('');
    const cats = (d.categories || []).map((c) => `<option value="${esc(c.id)}"${st.cat === c.id ? ' selected' : ''}>${esc(tr(c.name))}</option>`).join('');
    return `<div class="st-tablebar"><input type="search" class="st-find" data-st-find value="${esc(st.q)}" placeholder="${esc(t('st.find'))}" aria-label="${esc(t('st.find'))}"><select data-st-cat aria-label="${esc(t('st.cat'))}"><option value="all">${esc(t('st.catAll'))}</option>${cats}</select><span class="muted small">${esc(P().plural('st.products', rows.length))}</span>${unsold && !st.q.trim() ? `<button type="button" class="btn btn-sm" data-st-unsold>${esc(st.unsold ? t('st.hideUnsold') : t('st.showUnsold', { n: num(unsold) }))}</button>` : ''}</div>
      <div class="st-tablewrap"><table class="st-table"><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${cols.length}" class="muted">${esc(t('st.noMatch'))}</td></tr>`}</tbody></table></div>
      <p class="muted small">${esc(t('st.tableHint'))}</p>`;
  }
  function monthName(m) {
    return new Date(`${m}-15T12:00:00Z`).toLocaleDateString(ar() ? 'ar-EG' : 'en-GB', { month: 'long', timeZone: 'UTC' });
  }
  function detail() {
    const d = st.detail;
    const p = st.data.products.find((x) => x.productId === st.product) || { productId: st.product, productName: st.product };
    const m = d.money || {};
    const sum = [t('st.d.sum', { pieces: P().plural('st.pieces', d.pieces), orders: P().plural('st.orders', d.orders) }), ...(m.margin != null ? [t('st.d.margin', { m: pct(m.margin) })] : [])].join(SEP());
    const maxT = Math.max(1, ...d.trend.map((x) => x.pieces));
    const bars = `<div class="st-bars">${d.trend.map((x) => `<div><b>${x.pieces ? esc(num(x.pieces)) : ''}</b><i style="height:${Math.round((x.pieces / maxT) * 120)}px"></i>${esc(monthName(x.month))}</div>`).join('')}</div>`;
    const maxS = Math.max(1, ...d.sizes.map((x) => x.pieces), ...d.colors.map((x) => x.pieces));
    const hbar = (label, n, color) => `<div class="st-hbar"><span>${line(label)}</span><span class="b"><i style="width:${Math.max(3, Math.round((n / maxS) * 100))}%${color ? `;background:${esc(color)}` : ''}"></i></span><b>${esc(num(n))}</b></div>`;
    const sizes = d.sizes.map((x) => hbar(tr(x.label) || x.id, x.pieces)).join('') + d.colors.map((x) => hbar(tr(x.name) || x.id, x.pieces, /^#[0-9a-f]{3,8}$/i.test(x.hex || '') ? x.hex : '#2b3140')).join('');
    const li = (label, value, cls = '') => `<div class="st-li"><span>${esc(label)}</span><b class="${cls}">${esc(value)}</b></div>`;
    const per = m.perPiece;
    const moneyBox = per ? `<div class="st-box" data-st-part="money"><h3>${esc(t('st.d.money'))}</h3>${d.pieces ? [li(t('st.d.price'), money(per.price)), li(t('st.d.blank'), money(per.blank)), li(t('st.d.print'), money(per.print)), li(t('st.d.other'), money(per.other)), li(t('st.d.profit'), `${money(per.profit)}${m.margin != null ? ` (${pct(m.margin)})` : ''}`, per.profit < 0 ? 'st-red' : m.margin != null && m.margin < st.data.lowMargin ? 'st-amber' : 'st-green')].join('') : `<p class="muted small">${esc(t('st.d.noSales'))}</p>`}</div>` : '';
    const pr = d.problems;
    const made = d.madeAt.length ? d.madeAt.map((x) => `${x.name || t('st.d.someHouse')} ${pct(x.share)}`).join(SEP()) : t('st.d.notSent');
    const probBox = `<div class="st-box" data-st-part="problems"><h3>${esc(t('st.d.problems'))}</h3>${li(t('st.d.withProblem'), d.orders ? `${pct(Math.round((pr.orders / d.orders) * 1000) / 10)} (${t('st.ofOrders', { n: num(pr.orders), of: num(d.orders) })})` : num(0), pr.orders && pr.orders / Math.max(1, d.orders) >= 0.05 ? 'st-red' : '')}${li(t('st.d.remade'), num(pr.remade))}${li(t('st.d.refunded'), num(pr.refunded))}${li(t('st.topReason'), pr.reason ? t('prb.kind.' + pr.reason) : '—')}${li(t('st.d.madeAt'), made)}</div>`;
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
    else body = `${tiles()}${lists()}${table()}`;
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
      if (e.target.closest('[data-st-unsold]')) { st.unsold = !st.unsold; return render(); }
      if (e.target.closest('[data-st-back]')) { st.product = null; st.detail = null; return render(); }
      const prod = e.target.closest('[data-st-product]');
      if (prod) return openProduct(prod.dataset.stProduct);
      return undefined;
    });
    el.addEventListener('keydown', (e) => {
      const row = e.target.closest && e.target.closest('tr[data-st-product]');
      if (row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openProduct(row.dataset.stProduct); }
    });
    el.addEventListener('input', (e) => {
      if (e.target.matches('[data-st-find]')) { st.q = e.target.value; render(); }
    });
    el.addEventListener('change', async (e) => {
      if (e.target.matches('[data-st-cat]')) { st.cat = e.target.value; render(); return; }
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
    Object.assign(st, { period: 'month', from: '', to: '', data: null, loadedAt: 0, key: '', q: '', cat: 'all', sort: 'pieces', dir: 'desc', product: null, detail: null, failed: false, unsold: false });
    const el = section();
    if (el) el.innerHTML = '';
  }

  return { init, show, onLang, reset, helpers };
})();
if (typeof module !== 'undefined') module.exports = window.AdminStats;
