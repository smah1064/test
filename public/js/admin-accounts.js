/*
 * Admin → Accounts, stage 3 of the dashboard redesign (#67). The approved design: docs/uiux/admin-redesign-2026-11-29/
 * money/README.md, section 1, with the owner's decisions of 29 Nov (no "shipped: collected / due" tile; Finance may
 * still propose delivery prices, which wait for Management; number boxes in the page's digits; one Save for every
 * typed price; lists first, forms behind "+").
 *
 * One screen in four parts (#tab-accounts in admin.html holds the frame and the forms; the lists are drawn here):
 *  - «الأرباح والطلبات»: the two lead numbers (paid in the period, not paid yet), the "to refund" line, the statement
 *    read top to bottom (sales, product and making costs, courier, gross profit, expenses, losses and fees, net
 *    profit), «تقريبي» while items have no costs, by product, gifts, the orders (rows on a phone; each opens to its
 *    real-cost boxes, saved when the box is left), the period's cancelled orders folded, «نزّل ملف إكسل».
 *  - «الأسعار والتكاليف»: search, category chips and «من غير تكاليف», the courier's usual cost, the table in two
 *    headed groups (on a phone a row that opens a small form), 50 at a time, and one Save bar always in view with
 *    «تراجع». A team member's selling prices are locked and Save reads «ابعت للموافقة».
 *  - «المصروفات»: the period chips, a one-line form (behind «+» on a phone), the list; delete asks in the page; a team
 *    member's expense waiting for Management shows as «مستني موافقة الإدارة» with «اسحب الطلب».
 *  - «إعدادات التوصيل والدفع»: delivery prices for Management and Finance (Finance's Save sends them for approval),
 *    paying by transfer for Management only. 0 in "free from" asks first.
 *
 * What a team member sent and still waits is read from the approvals list (GET /api/admin/approvals?status=pending:
 * a team member gets their own only). admin.js calls init(host) once, show({ auto }) when the tab opens and every 15 s,
 * onLang() on a language switch, reset() on signing out, mayLeave() before another screen opens and open(part) from
 * Today. Every question is the dashboard's own dialog (host.ask), never the browser's.
 */
window.AdminAccounts = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  /** Arabic-Indic and Persian digits and the Arabic decimal mark as 0-9 and ".". */
  const latin = (s) => String(s == null ? '' : s)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/٫/g, '.');
  // The shop's day is Cairo's, whatever the admin's computer clock says (periods, the CSV name, today's date).
  const CAIRO_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
  const ymd = (d) => CAIRO_DAY.format(d);
  /** A period's first and last day (YYYY-MM-DD; '' for "from the start" / "until today"). */
  function periodRange(p, custom = {}, today = ymd(new Date())) {
    const [Y, M] = today.split('-').map(Number);
    const p2 = (n) => String(n).padStart(2, '0');
    if (p === 'month') return [`${Y}-${p2(M)}-01`, today];
    if (p === 'lastMonth') {
      const [ly, lm] = M === 1 ? [Y - 1, 12] : [Y, M - 1];
      return [`${ly}-${p2(lm)}-01`, `${ly}-${p2(lm)}-${p2(new Date(Date.UTC(ly, lm, 0)).getUTCDate())}`];
    }
    if (p === 'year') return [`${Y}-01-01`, today];
    if (p === 'custom') return [custom.from || '', custom.to || ''];
    return ['', ''];
  }
  /** The custom period's start is after its end (QA 25 Nov: every total just read 0). */
  const rangeBackwards = (a) => a.period === 'custom' && Boolean(a.from && a.to) && a.from > a.to;
  /** A price or cost box (or a saved number) as a number: '' when empty, NaN when it isn't a number. */
  const priceNum = (raw) => {
    if (typeof raw === 'number') return raw;
    const s = latin(raw).replace(/[\s٬‎‏]/g, '').replace(/−/g, '-');
    return s === '' ? '' : /^-?\d*\.?\d+$/.test(s) ? Number(s) : NaN;
  };
  /** The smallest a box takes: a selling price 1, sizes may take an amount off, the rest 0. */
  const priceMin = (key) => (key === 'basePrice' ? 1 : /^size(cost)?:/.test(key) ? -100000 : 0);
  /**
   * The profit of one piece (the first regular pack or size) at the prices and costs as typed (`edits`, else saved):
   * { known: false } while a box is empty or not a number (it isn't 0).
   */
  function unitProfit(p, edits = {}) {
    const v = (k, def) => (edits[k] !== undefined ? edits[k] : def);
    const ref = (p.sizes || []).find((z) => z.id === p.refSize) || (p.sizes || [])[0] || { id: '', surcharge: 0, costExtra: 0 };
    const parts = [v('basePrice', p.basePrice), v('size:' + ref.id, ref.surcharge || 0), v('blank', p.costs.blank), v('sizecost:' + ref.id, ref.costExtra || 0), p.plain ? 0 : v('printFirst', p.costs.printFirst), v('other', p.costs.other)].map(priceNum);
    if (!parts.every(Number.isFinite)) return { known: false };
    const price = parts[0] + parts[1];
    const cost = parts[2] + parts[3] + parts[4] + parts[5];
    const profit = Math.round((price - cost) * 100) / 100;
    return { known: true, price, cost, profit, margin: price ? Math.round((profit / price) * 1000) / 10 : 0 };
  }
  /**
   * The products shown: the category chip ('all', 'nocost' or a category id) and the search (by either name or the
   * id), in the categories' order; a product typed in and not saved stays in sight whatever the filter.
   */
  function filterPrices(d, { q = '', cat = 'all', edited = () => false, norm = (s) => String(s || '').trim().toLowerCase() } = {}) {
    const want = norm(q);
    const order = Object.fromEntries((d.categories || []).map((c, i) => [c.id, i]));
    const hit = (p) => (cat === 'all' || (cat === 'nocost' ? !p.costsSet : p.category === cat))
      && (!want || [p.name && p.name.en, p.name && p.name.ar, p.id].filter(Boolean).some((x) => norm(String(x)).includes(want)));
    return (d.products || []).filter((p) => hit(p) || edited(p.id))
      .map((p, i) => [p, i]).sort((a, b) => ((order[a[0].category] ?? 99) - (order[b[0].category] ?? 99)) || a[1] - b[1]).map((x) => x[0]);
  }
  /** A team member's own requests still waiting, sorted by what they change. */
  function waitingOf(approvals) {
    const out = { expenses: [], deletes: {}, prices: {}, delivery: null, ship: null };
    for (const a of approvals || []) {
      if (!a || !['pending', 'applying'].includes(a.status)) continue;
      const path = String(a.path || '');
      const m = String(a.method || '').toUpperCase();
      if (m === 'POST' && path === '/api/admin/expenses') out.expenses.push(a);
      else if (m === 'DELETE' && /^\/api\/admin\/expenses\/[^/]+$/.test(path)) out.deletes[decodeURIComponent(path.split('/').pop())] = a;
      else if (m === 'PUT' && /^\/api\/admin\/pricing\/[^/]+$/.test(path)) out.prices[decodeURIComponent(path.split('/').pop())] = a;
      else if (m === 'PUT' && path === '/api/admin/delivery-prices') out.delivery = a;
      else if (m === 'PUT' && path === '/api/admin/accounts/settings') out.ship = a;
    }
    return out;
  }
  const helpers = { latin, ymd, periodRange, rangeBackwards, priceNum, priceMin, unitProfit, filterPrices, waitingOf };
  if (typeof document === 'undefined') return { helpers };

  // ==================== The screen ====================
  const PAGE = 50;
  let H = null; // the host (admin.js): api, ask, toast, can, access, go, checkNum, numValue, numProblem, sendOnce, sentForApproval, withdrew
  const acc = {
    view: 'overview', period: 'month', from: '', to: '', report: null, pricing: null, dlv: null, pay: null, waiting: waitingOf([]),
    openOrders: new Set(), openSizes: new Set(), edits: {}, typed: {}, shipEdit: null, priceQ: '', priceCat: 'all', priceShown: PAGE,
    priceOpen: '', expForm: false, goneOpen: false, saving: false, redrawOrders: false, dlvTyped: false, drawn: '',
  };
  const $ = (id) => document.getElementById(id);
  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(s);
  const money = (n) => P().money(Number(n) || 0);
  const num = (n) => P().num(n);
  const tr = (v) => P().tr(v);
  const ar = () => P().lang === 'ar';
  const SEP = () => (ar() ? '، ' : ' · ');
  const line = (v) => `<bdi dir="auto">${esc(v)}</bdi>`;
  const can = (perm) => Boolean(H && H.can(perm));
  const owner = () => Boolean(H && H.access() && H.access().owner);
  const seesSettings = () => owner() || can('costs.edit');
  const phone = () => window.matchMedia('(max-width: 999px)').matches;
  const ICON = {
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>',
  };
  /** A number put in a box in the page's digits (Arabic digits on the Arabic page: owner's decision, #67). */
  const boxNum = (v) => (v === '' || v == null ? '' : ar() ? P().arabicDigits(String(v)) : String(v));
  const tag = (cls, key) => `<span class="na-tag ${cls}">${esc(t(key))}</span>`;
  const shortDay = (iso) => { try { return new Date(iso).toLocaleDateString(ar() ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long' }); } catch (e) { return ''; } };
  /** A calendar day as a line of the expenses: «الأحد، ١٥ نوفمبر» (the year when it isn't this one). */
  const longDay = (d) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return d || '';
    const year = d.slice(0, 4) !== ymd(new Date()).slice(0, 4);
    return new Date(d + 'T12:00:00Z').toLocaleDateString(ar() ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' });
  };
  /**
   * acct: an expense category's name: from the categories' data (Management adds and renames them, #142 §3), else this
   * page's own words for today's ids.
   */
  /** ni: the expense types closed for new expenses («طباعة», D-72): from the server's list, else the one known. */
  const closedCats = () => new Set(((acc.report && acc.report.categoryList) || []).filter((c) => c.closed).map((c) => c.id).concat(acc.report && acc.report.categoryList ? [] : ['printing']));
  const catName = (id) => {
    const c = ((acc.report && acc.report.categoryList) || []).find((x) => x.id === id);
    return c && c.name ? tr(c.name) : t('acc.cat.' + id);
  };
  const rangeQuery = () => { const [f, to] = periodRange(acc.period, acc); return `from=${encodeURIComponent(f || '')}&to=${encodeURIComponent(to || '')}`; };
  const cls = (n) => (n < 0 ? 'neg' : '');

  // ---------- Loading ----------
  async function loadWaiting() {
    if (owner()) { acc.waiting = waitingOf([]); return; }
    try {
      const r = await H.api('/api/admin/approvals?status=pending');
      acc.waiting = waitingOf((r && r.approvals) || []);
    } catch (e) { if (e && e.status === 401) throw e; }
  }
  async function show({ auto = false } = {}) {
    // The 15-second refresh doesn't redraw while something is typed here or a question is open.
    const a = document.activeElement;
    if (auto && a && a.closest && a.closest('#tab-accounts') && /INPUT|SELECT|TEXTAREA/.test(a.tagName) && (acc.report || acc.pricing)) return;
    if (auto && document.querySelector('dialog.ask-form[open]')) return;
    if (acc.view === 'settings' && !seesSettings()) acc.view = 'overview';
    const jobs = [];
    if (acc.view === 'overview' || acc.view === 'expenses') jobs.push(H.api(`/api/admin/accounts?${rangeQuery()}`).then((r) => { acc.report = r; }));
    if (acc.view === 'prices') jobs.push(H.api('/api/admin/pricing').then((r) => { acc.pricing = r; }));
    if (acc.view === 'settings') {
      jobs.push(H.api('/api/admin/delivery-prices').then((r) => { acc.dlv = r; }));
      if (owner()) jobs.push(H.api('/api/admin/pay-settings').then((r) => { acc.pay = r; }));
    }
    if (acc.view !== 'overview') jobs.push(loadWaiting());
    await Promise.all(jobs);
    // (Nothing new on an automatic refresh: nothing redrawn, so a focused button or an open row stays as it is.)
    const sig = JSON.stringify([acc.view, P().lang, acc.view === 'prices' ? acc.pricing : acc.view === 'settings' ? [acc.dlv, acc.pay] : acc.report, acc.waiting]);
    if (auto && sig === acc.drawn) return;
    acc.drawn = sig;
    render();
  }
  const refresh = () => show().catch((e) => { if (e && e.status !== 401 && !e.ownerOnly) H.toast(e.message, 'error'); });

  // ---------- The frame: parts, the team's note, the period ----------
  function setWords(el, key) {
    if (!el) return;
    el.dataset.i18n = key;
    el.textContent = t(key);
  }
  function renderFrame() {
    const team = !owner();
    // (acct: a tab of the second row, «الدفاتر», is open: row 1 has none chosen and its parts step aside. #142)
    const books = Boolean(window.AdminBooks && AdminBooks.active());
    document.querySelectorAll('#acc-parts [data-acc-view]').forEach((b) => {
      const on = !books && b.dataset.accView === acc.view;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
      if (b.dataset.accView === 'settings') b.hidden = !seesSettings();
    });
    // (Finance sees the delivery prices only: the part is named after them.)
    setWords($('acc-settings-full'), team ? 'acc.settingsTeam' : 'acc.settings');
    setWords($('acc-settings-short'), team ? 'acc.part.delivery' : 'acc.part.settings');
    $('acc-team-note').hidden = !team || books;
    const lead = document.querySelector('#tab-accounts > .acc-lead');
    if (lead) lead.hidden = books;
    if (window.AdminBooks && AdminBooks.row) AdminBooks.row();
    const periodShown = !books && (acc.view === 'overview' || acc.view === 'expenses');
    $('acc-period').hidden = !periodShown;
    $('acc-csv').hidden = acc.view !== 'overview';
    $('acc-exp-open').hidden = !(acc.view === 'expenses' && can('expenses.edit') && phone() && !acc.expForm);
    for (const v of ['overview', 'prices', 'expenses', 'settings']) $('acc-' + v).hidden = books || acc.view !== v;
    if (periodShown) renderPeriod();
  }
  function renderPeriod() {
    $('acc-periods').innerHTML = ['month', 'lastMonth', 'year', 'all', 'custom']
      .map((p) => `<button class="na-chip${acc.period === p ? ' on' : ''}" aria-pressed="${acc.period === p}" data-acc-period="${p}" type="button">${esc(t('acc.period.' + p))}</button>`).join('');
    $('acc-custom').hidden = acc.period !== 'custom';
    // Custom days the wrong way round: say so (and offer to swap them), not just zeros everywhere.
    $('acc-range-msg').hidden = !rangeBackwards(acc);
    // (The chosen chip in view on a phone, where the chips scroll sideways.)
    const box = $('acc-periods');
    const on = box.querySelector('.na-chip.on');
    if (on && box.scrollWidth > box.clientWidth) {
      const r = on.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      if (r.left < b.left || r.right > b.right) box.scrollLeft += (r.left + r.width / 2) - (b.left + b.width / 2);
    }
  }
  function render(opts) {
    if (!H) return;
    renderFrame();
    if (acc.view === 'overview' && acc.report) renderOverview(opts);
    else if (acc.view === 'prices' && acc.pricing) renderPrices();
    else if (acc.view === 'expenses' && acc.report) renderExpenses();
    else if (acc.view === 'settings') renderSettings();
    else {
      const box = { overview: 'acc-over', prices: 'acc-price-list', expenses: 'acc-exp-list' }[acc.view];
      if (box && !$(box).innerHTML.trim()) $(box).innerHTML = `<p class="na-note">${esc(t('acc.loading'))}</p>`;
    }
  }

  // ==================== 1. Profit and orders ====================
  /** One line of the statement: its words (and what they mean under them), the amount at the end. */
  const stLine = (label, subs, value, c = '') => `<div class="acc-line ${c}"><span>${label}${[].concat(subs || []).filter(Boolean).map((s) => `<small>${s}</small>`).join('')}</span><span class="v">${value}</span></div>`;
  function overHtml() {
    const r = acc.report;
    const tt = r.totals;
    const rough = tt.missingCosts > 0;
    const approx = rough ? ` ${tag('', 'acc.approx')}` : '';
    // Paid and not paid yet lead (admin review A11); "shipped: collected / due" is not shown (prepayment, #67).
    const kpis = `<div class="acc-kpis">
        <div class="acc-kpi"><span>${esc(t('acc.paidIn.' + acc.period))}</span><b>${money(tt.paid || 0)}</b><small>${esc(t('acc.paidSub'))}</small>${tt.creditUsed > 0 ? `<small>${esc(t('acc.creditUsed', { v: money(tt.creditUsed) }))}</small>` : ''}</div>
        <div class="acc-kpi"><span>${esc(t('acc.unpaidLead'))}</span><b>${money(tt.unpaid || 0)}</b><small>${tt.unpaid > 0 ? `<button type="button" class="link-btn" data-acc-unpaid>${esc(t('acc.seeUnpaid'))}</button>` : esc(t('acc.noUnpaid'))}</small></div>
      </div>`;
    // Only when there is something to give back (today's own words, QA #45).
    const toRefund = tt.refundDue > 0 ? `<p class="na-note warn acc-refund"><b>${esc(t('acc.refundDue'))}: ${money(tt.refundDue)}</b><span>${esc(t('acc.refundDueSub'))}</span></p>` : '';
    const sales = [
      // (#260: sales count paid orders only; the unpaid ones are on their own line under it.)
      [tt.unpaidOrders ? P().plural('acc.nPaidOrders', tt.orders) : P().plural('acc.nOrders', tt.orders), P().plural('acc.nItems', tt.pieces != null ? tt.pieces : tt.items)].join(SEP()),
      // (Refunds taken off it and the orders cancelled in the period, said where the sales are. QA #52.)
      tt.refunds > 0 ? t('acc.refundsOff', { v: money(tt.refunds) }) : '',
      tt.cancelled > 0 ? P().plural('acc.cancelledCount', tt.cancelled) : '',
    ].map((s) => (s ? esc(s) : ''));
    // (Gifts from Management: in the cost already, said under it. Gifts release 1.)
    const giftSub = tt.giftCount ? esc(t('acc.giftsSub', { gifts: P().plural('acc.giftN', tt.giftCount), orders: P().plural('cu.orderCount', new Set((r.gifts || []).map((g) => g.number)).size) })) : '';
    const losses = tt.otherCosts ? stLine(esc(t('acc.otherCosts')), [
      tt.stockLosses ? t('acc.oc.stock', { v: money(tt.stockLosses) }) : '',
      tt.cancelledCosts ? t('acc.oc.cancelled', { v: money(tt.cancelledCosts) }) : '',
      tt.fees ? t('acc.oc.fees', { v: money(tt.fees) }) : '',
      tt.cashDiff ? t(tt.cashDiff < 0 ? 'acc.oc.cashShort' : 'acc.oc.cashOver', { v: money(Math.abs(tt.cashDiff)) }) : '',
    ].map((s) => (s ? esc(s) : '')), money(tt.otherCosts)) : '';
    const statement = `<div class="na-card acc-st"><h2 class="na-h2">${esc(t('acc.stTitle'))}</h2><div class="acc-sum">
        ${stLine(esc(t('acc.revenue')), sales, money(tt.revenue))}
        ${tt.unpaidOrders ? stLine(esc(t('acc.unpaidLead')), esc([P().plural('acc.nOrders', tt.unpaidOrders), P().plural('acc.nItems', tt.unpaidItems), t('acc.unpaidNotCounted')].join(SEP())), money(tt.unpaidSales), 'acc-unpaid-line') : ''}
        ${stLine(esc(t('acc.making')), [esc(t('acc.makingSub')), giftSub], money(tt.itemCost))}
        ${stLine(esc(t('acc.shippingCost')), esc(t('acc.shipCharged', { v: money(tt.shippingCharged) })), money(tt.shippingCost))}
        ${stLine(esc(t('acc.grossProfit')) + approx, tt.revenue ? esc(t('acc.marginLine', { v: num(tt.margin) })) : '', money(tt.grossProfit), `t${rough ? ' rough' : ` ${cls(tt.grossProfit)}`}`)}
        ${tt.suppliesUsed ? stLine(esc(t('acc.suppliesUsed')), esc(t('acc.suppliesUsedSub')), money(tt.suppliesUsed), 'acc-supplies') : ''}
        ${tt.readyBack ? stLine(esc(t('acc.readyBack')), esc(t('acc.readyBackSub')), money(tt.readyBack), 'acc-ready-back') : ''}
        ${stLine(esc(t('acc.expensesTotal')), tt.expensesInOrders > 0 ? esc(t('acc.expInOrders', { v: money(tt.expensesInOrders) })) : '', money(tt.expenses))}
        ${losses}
        ${stLine(esc(t('acc.netProfit')) + approx, tt.otherIncome ? esc(t('acc.oc.income', { v: money(tt.otherIncome) })) : '', money(tt.netProfit), `t net${rough ? ' rough' : ` ${cls(tt.netProfit)}`}`)}
      </div>${rough ? `<p class="na-note acc-rough" id="acc-missing">${esc(P().plural('acc.roughNote', tt.missingCosts))} <button type="button" class="link-btn" data-acc-fill>${esc(t('acc.fillCosts'))}</button></p>` : ''}</div>`;
    const H5 = [t('acc.col.product'), t('acc.col.units'), t('acc.col.sales'), t('acc.col.cost'), t('acc.col.profit')].map(esc);
    const byProduct = `<div class="na-card acc-bp"><h2 class="na-h2">${esc(t('acc.byProduct'))}</h2>${!r.products.length ? `<p class="muted acc-none-line">${esc(t('acc.noOrders'))}</p>` : phone()
      ? `<div class="acc-prows">${r.products.map((p) => `<div class="acc-prow"><b>${line(tr(p.productName))}</b><b class="${rough ? 'rough' : cls(p.profit)}">${money(p.profit)}</b><span>${H5[1]}: ${esc(num(p.units))}${SEP()}${H5[2]}: ${money(p.sales)}</span><span>${H5[4]}</span><span>${H5[3]}: ${money(p.cost)}</span></div>`).join('')}</div>`
      : `<table class="acc-tbl"><thead><tr>${H5.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${r.products.map((p) => `<tr><td><b>${line(tr(p.productName))}</b></td><td>${esc(num(p.units))}</td><td>${money(p.sales)}</td><td>${money(p.cost)}</td><td class="${rough ? 'rough' : cls(p.profit)}">${money(p.profit)}</td></tr>`).join('')}</tbody></table>`}</div>`;
    const gifts = r.gifts || [];
    const G4 = [t('admin.col.order'), t('admin.col.customer'), t('acc.giftWhat'), t('acc.col.cost')].map(esc);
    const giftQty = (g) => (g.qty ? ` <span class="muted small">×${esc(num(Number(g.qty)))}</span>` : '');
    // (A gift copy with nothing recorded for its cost: «التكلفة لسه مش متسجلة», never «٠ ج.م.». QA #99, G-6.)
    const giftCost = (g, tag) => (g.noCost ? `<span class="muted small" data-gift-nocost>${esc(t('acc.giftNoCost'))}</span>` : tag ? `<${tag}>${money(g.cost)}</${tag}>` : money(g.cost));
    const giftsBox = !gifts.length ? '' : `<div class="na-card acc-gifts" id="acc-gifts-box"><h2 class="na-h2">${esc(t('acc.giftsTitle'))}</h2>${phone()
      ? `<div class="acc-prows" id="acc-gifts">${gifts.map((g) => `<div class="acc-prow"><b><bdi dir="ltr">${esc(g.number)}</bdi> ${line(g.customer)}</b>${giftCost(g, 'b')}<span>${line(tr(g.what))}${giftQty(g)}</span><span>${esc(shortDay(g.createdAt))}</span></div>`).join('')}</div>`
      : `<table class="acc-tbl" id="acc-gifts"><thead><tr>${G4.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${gifts.map((g) => `<tr><td><b><bdi dir="ltr">${esc(g.number)}</bdi></b><small>${esc(shortDay(g.createdAt))}</small></td><td>${line(g.customer)}</td><td>${line(tr(g.what))}${giftQty(g)}</td><td>${giftCost(g)}</td></tr>`).join('')}</tbody></table>`}</div>`;
    // ni: pieces made with no charge from a printer or workshop (§3.3 point 3): their making is missing from the costs.
    const noHouse = tt.noHouseCharge > 0 ? `<p class="na-note warn acc-nohouse" id="acc-nohouse">${tag('amber', 'acc.noHouse.tag')} <span>${esc(t('acc.noHouse.note', { n: num(tt.noHouseCharge) }))}</span></p>` : '';
    return `<div class="acc-kwrap">${kpis}${toRefund}</div>${noHouse}${statement}${byProduct}${giftsBox}`;
  }
  // (Costed from the finance panel too: materials taken from stock, a printing house's charge, or both. QA, 29 Nov.)
  const SRC = { actual: 'acc.src.actual', order: 'acc.src.order', current: 'acc.src.current', stock: 'acc.src.stock', house: 'acc.src.house', real: 'acc.src.real' };
  // (QA #325: an embroidered-only item's workshop charge is embroidery, not printing.)
  // (QA #325 follow-up: printing and embroidery both charged by printers or workshops: the words name both, not printing alone.)
  const srcKey = (i) => (i.costSource === 'house' && Array.isArray(i.finishes) && i.finishes.length ? 'acc.src.houseFin' : i.costSource === 'house' && i.costParts && Number(i.costParts.embroidery) ? (Number(i.costParts.print) ? 'acc.src.houseBoth' : 'acc.src.houseEmb') : SRC[i.costSource] || 'acc.src.current');
  /**
   * An item's cost parts in words: «الخامة السادة … + طباعة … + أخرى …» and its extras. #340 F3 (part e): with finishes charged by a
   * printer or workshop, the printing part without them and « + تشطيبات {v}» (their sum); a black card reads «تقطيع وتطبيق» for it.
   */
  function partsText(i) {
    const c = i.costParts;
    const fin = Array.isArray(i.finishes) && i.finishes.length && i.costSource === 'house' ? Number(i.finishSum) || 0 : 0;
    const print = Math.max(0, Math.round(((Number(c.print) || 0) - fin) * 100) / 100);
    const head = fin && i.finOnly ? t('acc.partsCutFold', { blank: money(c.blank), v: money(print), other: money(c.other) })
      : t(!Number(c.print) && Number(c.embroidery) ? 'acc.partsNoPrint' : i.costSource === 'stock' || i.costSource === 'real' ? 'acc.partsMat' : 'acc.parts', { blank: money(c.blank), print: money(fin ? print : c.print), other: money(c.other) });
    return head + (fin ? t('acc.partsFinish', { v: money(fin) }) : '') + (Number(c.embroidery) ? t('acc.partsEmb', { emb: money(c.embroidery) }) : '') + (Number(c.supply) ? t('acc.partsSupply', { v: money(c.supply) }) : '') + (Number(c.packaging) ? t('acc.partsPack', { v: money(c.packaging) }) : '');
  }
  /** A pass's full name: «بصمة فويل ذهبي» (the finish words of the dashboard's price list). */
  const passWords = (pass) => { const [kind, colour] = String(pass).split('-'); return `${t(`fin.hp.m.${kind}`)}${colour ? ` ${t(`fin.fp.foil.${colour}`)}` : ''}`; };
  /**
   * #340 F3 (part e point 1): under an item with finishes, a closed fold «تكلفة التشطيبات (n)» with one read-only line per pass (no
   * numbers: a cost list is not the order of work): its name, its maker and where the amount came from, the amount at the end, and
   * today's tags (no price, remade at the maker's cost, remade at ours). Not sent yet: one line saying so.
   */
  function finFold(i) {
    if (!Array.isArray(i.finishes)) return '';
    const n = i.finishes.length || Number(i.finishCount) || 0;
    if (!n) return '';
    const P = window.POD;
    const title = t(`acc.fin.title.${n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many'}`, { n: P.num(n) });
    const tagOf = (l) => (l.redoUs ? `<span class="na-tag" data-acc-fin-tag="redoUs">${esc(t('acc.fin.redoUs', { amount: money(l.amount) }))}</span>`
      : l.redo ? `<span class="na-tag red" data-acc-fin-tag="redo">${esc(t('acc.fin.redo'))}</span>`
        : !l.priced ? `<span class="na-tag amber" data-acc-fin-tag="noPrice">${esc(t('acc.fin.noPrice'))}</span>` : '');
    const rows = i.finishes.length ? i.finishes.map((l) => `<li data-acc-fin-line="${esc(l.pass)}"><span class="acc-fin-what"><b>${esc(passWords(l.pass))}</b><small>${esc([l.house, t('acc.fin.src.charged')].filter(Boolean).join(SEP()))}</small></span>${tagOf(l)}<b class="acc-fin-amt">${l.priced || l.redo ? esc(money(l.amount)) : '—'}</b></li>`).join('')
      : `<li class="muted small" data-acc-fin-none>${esc(t('acc.fin.noHouse'))}</li>`;
    return `<details class="acc-fin" data-acc-fin="${esc(i.id)}"><summary>${esc(title)}</summary><ul class="acc-fin-lines">${rows}</ul></details>`;
  }
  /** ni: «اتعمل ومفيش حساب للمطبعة/الورشة» on an order and its item (§3.3 point 3). */
  const noHouseTag = () => `<span class="na-tag amber acc-nohouse-tag" data-acc-nohouse>${esc(t('acc.noHouse.tag'))}</span>`;
  /** A real cost as typed and sent for an owner's approval (kept in its box until decided), else the saved one. */
  const typedCost = (key, saved) => (key in acc.typed ? acc.typed[key] : saved);
  /** The same product twice in an order reads «مج سيراميك × ٢». */
  const itemNames = (o) => {
    const m = new Map();
    o.items.forEach((i) => { const n = tr(i.productName); m.set(n, (m.get(n) || 0) + 1); });
    return [...m].map(([n, k]) => line(n) + (k > 1 ? ` × ${esc(num(k))}` : ''));
  };
  const stateOf = (o) => esc(t(o.status === 'shipped' ? 'acc.shipped' : 'acc.open'));
  const refundedOf = (o) => (o.refunded > 0 ? `<small class="acc-back">${esc(t('acc.refundedRow', { v: money(o.refunded) }))}</small>` : '');
  /** An order's real-cost boxes: one per item and its shipping (empty = the estimate; saved when the box is left). */
  function costBox(o) {
    const costsRo = can('costs.edit') ? '' : ' disabled';
    const items = o.items.map((i) => `
      <div class="acc-cost-line" data-line="item:${esc(i.id)}">
        <span class="acc-cost-what">${i.noHouseCharge ? `${noHouseTag()} ` : ''}${line(tr(i.productName))}${i.size && i.size.label ? `${SEP()}${line(tr(i.size.label))}` : ''}${i.sides > 1 ? `${SEP()}${esc(t('acc.sides', { n: num(i.sides) }))}` : ''}${SEP()}${money(i.price)}<small>${esc(t('acc.realCostItem'))}${i.costParts ? `${SEP()}${esc(partsText(i))}` : ''} (${esc(t(srcKey(i)))})</small></span>
        <input type="text" inputmode="decimal" autocomplete="off" data-num data-min="0" dir="ltr" value="${esc(boxNum(typedCost('item:' + i.id, i.costSource === 'actual' ? i.cost : '')))}" placeholder="${esc(boxNum(i.cost))}" data-acc-item-cost="${esc(i.id)}" aria-label="${esc(t('acc.realCost'))}: ${esc(tr(i.productName))}"${costsRo}>
      </div>${finFold(i)}`).join('');
    return `<div class="acc-costs">${items}
      <div class="acc-cost-line" data-line="ship:${esc(o.id)}"><span class="acc-cost-what">${esc(t('acc.col.ship'))}<small>${esc(t('acc.realShipLine'))} (${esc(t(o.shippingCostSet ? 'acc.src.actual' : 'acc.src.default'))})</small></span>
        <input type="text" inputmode="decimal" autocomplete="off" data-num data-min="0" dir="ltr" value="${esc(boxNum(typedCost('ship:' + o.id, o.shippingCostSet ? o.shippingCost : '')))}" placeholder="${esc(boxNum(o.shippingCost))}" data-acc-ship="${esc(o.id)}" aria-label="${esc(t('acc.realShip'))}"${costsRo}></div>
      <p class="acc-hint">${esc(t(owner() ? 'acc.realHelp2' : 'acc.realHelpTeam'))}</p></div>`;
  }
  function ordersHtml() {
    const r = acc.report;
    const rough = r.totals.missingCosts > 0;
    if (!r.orders.length) return `<div class="na-empty"><b>${esc(t('acc.noOrdersT'))}</b><span>${esc(t('acc.changePeriod'))}</span></div>`;
    const btn = (o) => `<button class="btn btn-sm" type="button" data-acc-order="${esc(o.id)}" aria-expanded="${acc.openOrders.has(o.id)}">${esc(t(acc.openOrders.has(o.id) ? 'acc.close' : 'acc.editCosts'))}</button>`;
    if (phone()) {
      // A phone: each order a row that opens to its cost boxes (the table scrolled sideways inside its card: A15).
      return `<div class="na-list acc-olist">${r.orders.map((o) => {
        const open = acc.openOrders.has(o.id);
        return `<div class="acc-oitem${open ? ' open' : ''}"><button type="button" class="acc-ohead" data-acc-order="${esc(o.id)}" aria-expanded="${open}"><span class="acc-osum" data-acc-sum="${esc(o.id)}"><b><bdi dir="ltr">${esc(o.number)}</bdi> <i>${esc(shortDay(o.createdAt))}${SEP()}${stateOf(o)}</i></b>${o.noHouseCharge ? noHouseTag() : ''}<small>${itemNames(o).join(SEP())}</small><small>${esc(t('acc.valueLine', { v: money(o.total) }))}${SEP()}<b class="${rough ? 'rough' : cls(o.profit)}">${esc(t('acc.profitLine', { v: money(o.profit) }))}</b></small>${refundedOf(o)}</span>${ICON.chev}</button>${open ? `<div class="acc-oform">${costBox(o)}</div>` : ''}</div>`;
      }).join('')}</div>`;
    }
    const OH = [t('admin.col.order'), t('acc.col.items'), t('acc.col.total'), t('acc.col.cost'), t('acc.col.ship'), t('acc.col.profit')].map(esc);
    return `<div class="na-list acc-olist"><table class="acc-tbl acc-orders-t"><thead><tr>${OH.map((h) => `<th>${h}</th>`).join('')}<th></th></tr></thead><tbody>${r.orders.map((o) => {
      const open = acc.openOrders.has(o.id);
      return `<tr class="${open ? 'is-open' : ''}" data-acc-sum="${esc(o.id)}"><td><b><bdi dir="ltr">${esc(o.number)}</bdi></b><small>${esc(shortDay(o.createdAt))}${SEP()}${stateOf(o)}</small></td><td>${itemNames(o).join('<br>')}${o.noHouseCharge ? `<br>${noHouseTag()}` : ''}</td><td>${money(o.total)}<small>${esc(t('acc.inclShip', { v: money(o.shipping) }))}</small>${refundedOf(o)}</td><td>${money(o.itemCost)}</td><td>${money(o.shippingCost)}</td><td class="${rough ? 'rough' : cls(o.profit)}"><b>${money(o.profit)}</b></td><td class="end">${btn(o)}</td></tr>${open ? `<tr class="acc-detail"><td colspan="7">${costBox(o)}</td></tr>` : ''}`;
    }).join('')}</tbody></table></div>`;
  }
  /** The period's cancelled orders: not in the figures, listed apart with what happened to their money. */
  function goneHtml() {
    const gone = acc.report.cancelled || [];
    if (!gone.length) return '';
    const state = (c) => (c.paid ? (c.refunded >= c.total ? tag('green', 'acc.gone.refunded') : tag('amber', 'acc.gone.due')) : tag('', 'acc.gone.unpaid'));
    const why = (c) => (c.reason === 'notPaid' ? esc(t('acc.gone.notPaid')) : c.reason ? line(c.reason) : '');
    return `<details class="na-fold acc-gone"${acc.goneOpen ? ' open' : ''}><summary><span class="acc-gt">${esc(t('acc.gone.title'))}<small>${esc(P().plural('acc.nOrders', gone.length))}${SEP()}${esc(t('acc.gone.sub'))}</small></span>${ICON.chev}</summary><div class="in">${gone.map((c) => `<div class="acc-grow"><span><b><bdi dir="ltr">${esc(c.number)}</bdi></b> ${line(c.customer || '')}<small>${esc(shortDay(c.createdAt))}${why(c) ? `${SEP()}${why(c)}` : ''}</small></span><span class="e">${money(c.total)} ${state(c)}</span></div>`).join('')}</div></details>`;
  }
  // The real-cost boxes of the orders: saving one never redraws a box the admin is typing in (QA: the second order got
  // the "1" of "130"). Until the admin leaves the boxes, the totals, the order rows and the other boxes follow in
  // place; the full list once nothing is typed or still saving.
  const COST_BOX = '[data-acc-item-cost], [data-acc-ship]';
  let costSaving = 0;
  const typingCost = () => {
    const a = document.activeElement;
    return !!(a && a.matches && a.matches(COST_BOX) && $('acc-orders').contains(a));
  };
  function updateOrdersInPlace() {
    const box = $('acc-orders');
    const shown = [...box.querySelectorAll('[data-acc-sum]')].map((b) => b.dataset.accSum);
    // Orders came or went: that waits for the full list.
    if (shown.join() !== acc.report.orders.map((o) => o.id).join()) return;
    const a = document.activeElement;
    const tmp = document.createElement('div');
    tmp.innerHTML = ordersHtml();
    tmp.querySelectorAll('[data-acc-sum]').forEach((n) => {
      const old = box.querySelector(`[data-acc-sum="${CSS.escape(n.dataset.accSum)}"]`);
      if (old && !old.contains(a)) old.innerHTML = n.innerHTML;
    });
    // The line being typed in keeps its box; its words (estimate or real) and the other boxes follow.
    tmp.querySelectorAll('[data-line]').forEach((n) => {
      const old = box.querySelector(`[data-line="${CSS.escape(n.dataset.line)}"]`);
      if (!old) return;
      old.querySelector('.acc-cost-what').innerHTML = n.querySelector('.acc-cost-what').innerHTML;
      const oi = old.querySelector('input');
      const ni = n.querySelector('input');
      if (oi && ni && oi !== a) { oi.value = ni.value; oi.placeholder = ni.placeholder; }
    });
  }
  function renderOverview({ keepBoxes = false } = {}) {
    $('acc-over').innerHTML = overHtml();
    $('acc-gone').innerHTML = goneHtml();
    // While a cost box is typed in (or one is still saving), the list follows in place.
    if (keepBoxes && (typingCost() || costSaving)) {
      updateOrdersInPlace();
      acc.redrawOrders = true;
      return;
    }
    acc.redrawOrders = false;
    $('acc-orders').innerHTML = ordersHtml();
  }
  /**
   * Management's rule on QA #76 (29 Nov): an amount typed like "1,5" is never saved without «قصدك ١٫٥٠ ج.م.؟». True when
   * none of the boxes has such an amount, or the question was answered «أيوه، سجّلها»; false with the cursor in the first
   * one. (#282 F6: the expense form, an order's real delivery cost and «أسعار التوصيل» saved it as 1.50 silently.)
   */
  async function sureOfCommas(els) {
    const A = window.POD_AMOUNT;
    const doubts = (els || []).filter((el) => el && A && A.commaAsDecimal(el.value));
    if (!doubts.length) return true;
    const amounts = doubts.map((el) => money(Number(H.numValue(el))));
    const ok = await H.ask({ title: doubts.length === 1 ? t('fin.cm.title', { amount: amounts[0] }) : t('fin.cm.titleMany'), note: `${doubts.length > 1 ? `${amounts.join(ar() ? '، ' : ', ')}. ` : ''}${t('fin.cm.note')}`, fields: [], ok: t('fin.cm.yes'), cancel: t('fin.cm.change') });
    if (!ok) doubts[0].focus();
    return Boolean(ok);
  }
  /** What an item has really used so far (from the report: `realUsed`), or 0. */
  const realUsedOf = (id) => { for (const o of (acc.report && acc.report.orders) || []) { const i = (o.items || []).find((x) => x.id === id); if (i) return Number(i.realUsed) || 0; } return 0; };
  /** A real cost or the real shipping of an order, saved when its box is left (empty: the estimate again). */
  async function saveRealCost(el) {
    const itemId = el.dataset.accItemCost;
    const orderId = el.dataset.accShip;
    delete el.dataset.unsaved;
    // A wrong number is not saved (it used to read as empty and delete the saved cost): the box says why.
    if (!H.checkNum(el)) {
      H.toast(el.validationMessage, 'error');
      return;
    }
    // The value as typed now (any digits): the admin may already be typing in the next box. Emptied: the
    // estimate again, as the help under the boxes says.
    const typed = H.numValue(el);
    const value = typed === '' ? null : Number(typed);
    const typedKey = itemId ? 'item:' + itemId : 'ship:' + orderId;
    if (!(await sureOfCommas([el]))) return;
    // Below what the piece has really used already (its stock and its printers' charges, as the books take them off,
    // D-76): asked first; «صحّحها» saves nothing and keeps the typed number (Management, 4 Dec 2026, #298).
    const used = itemId ? realUsedOf(itemId) : 0;
    if (itemId && value != null && used > value + 0.004) {
      const go = await H.ask({ title: t('acc.lowCost', { used: money(used), typed: money(value) }), fields: [], ok: t('acc.lowCostSave'), cancel: t('acc.lowCostFix') });
      // (#315: left again unchanged, it asks again: a box is never left showing a number that isn't saved.)
      if (!go) { el.dataset.unsaved = '1'; el.focus(); return; }
    }
    costSaving++;
    let saved = false;
    let reset = false;
    try {
      if (itemId) await H.api(`/api/admin/items/${encodeURIComponent(itemId)}/cost`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'x-lang': P().lang }, body: JSON.stringify({ actualCost: value }) });
      else await H.api(`/api/admin/orders/${encodeURIComponent(orderId)}/shipping-cost`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'x-lang': P().lang }, body: JSON.stringify({ actualShipping: value }) });
      saved = true;
      delete acc.typed[typedKey];
      // (Enter in the box: done with it. Another box clicked meanwhile keeps its focus.)
      if (document.activeElement === el) el.blur();
      H.toast(t('houses.saved'));
      acc.report = await H.api(`/api/admin/accounts?${rangeQuery()}`);
    } catch (err) {
      // Sent for an owner's approval: the box goes back to the saved cost (it hasn't changed yet; the request waits in
      // My requests), so a refused one is never left looking like the cost.
      if (H.sentForApproval(err)) {
        delete acc.typed[typedKey];
        if (document.activeElement === el) el.blur();
        reset = true;
      } else H.toast(err.message, 'error');
    } finally {
      costSaving--;
    }
    if (acc.view !== 'overview') return;
    if (saved) renderOverview({ keepBoxes: true });
    else if (reset && !costSaving) renderOverview();
    else if (acc.redrawOrders && !typingCost() && !costSaving) renderOverview();
  }

  // ==================== 2. Prices and costs ====================
  const edited = (id) => Boolean(acc.edits[id] && Object.keys(acc.edits[id]).length);
  /** Products typed in and not saved yet (admin review A2): said in the Save bar, with one Save for them all. */
  const unsavedIds = () => Object.keys(acc.edits).filter(edited);
  const anyUnsaved = () => unsavedIds().length > 0 || acc.shipEdit != null;
  /** What's wrong with a typed price or cost ('' when fine), as its box would say it. */
  const priceProblem = (key, raw) => (typeof raw === 'number' ? '' : H.numProblem({ value: String(raw), dataset: { min: String(priceMin(key)) }, hasAttribute: (a) => a === 'data-need' }));
  // Selling prices for prices.edit, costs for costs.edit (the others see them only).
  const may = (key) => can(/^(basePrice|extraSidePrice|size:)/.test(key) ? 'prices.edit' : 'costs.edit');
  const field = (pid, key, value, label) => `<input type="text" inputmode="decimal" autocomplete="off" data-num data-need data-min="${priceMin(key)}" dir="ltr" value="${esc(String(value))}" data-price-field="${esc(pid)}" data-key="${esc(key)}" aria-label="${esc(label)}"${acc.edits[pid] && acc.edits[pid][key] !== undefined ? ' class="ed"' : ''}${may(key) ? '' : ' disabled'}>`;
  /** A box's value: as typed (kept as typed, any digits: an emptied box stays empty), else the saved one in the page's digits. */
  const boxValue = (p, key, saved) => (acc.edits[p.id] && acc.edits[p.id][key] !== undefined ? acc.edits[p.id][key] : boxNum(saved));
  const KEYS = [
    ['basePrice', 'acc.th.price', 'acc.f.price', (p) => p.basePrice, () => true],
    ['extraSidePrice', 'acc.col.extraSide', 'acc.col.extraSide', (p) => p.extraSidePrice, (p) => p.sideCount > 1],
    ['blank', 'acc.th.blank', 'acc.th.blank', (p) => p.costs.blank, () => true],
    // (A plain product, sold as it is, has no printer's or workshop's part: «—». #305)
    ['printFirst', 'acc.th.make1', 'acc.f.make1', (p) => p.costs.printFirst, (p) => !p.plain],
    ['printExtra', 'acc.th.makeN', 'acc.f.makeN', (p) => p.costs.printExtra, (p) => !p.plain && p.sideCount > 1],
    ['embroidery', 'acc.th.emb', 'acc.th.emb', (p) => p.costs.embroidery || 0, (p) => !p.plain && Boolean(p.embroidered)],
    ['other', 'acc.th.other', 'acc.f.other', (p) => p.costs.other, () => true],
  ];
  const SELL = new Set(['basePrice', 'extraSidePrice']);
  const boxFor = (p, [key, short, , saved, has], long) => (has(p) ? field(p.id, key, boxValue(p, key, saved(p)), `${t(long ? KEYS.find((k) => k[0] === key)[2] : short)}: ${tr(p.name)}`) : '<span class="acc-dash">—</span>');
  function profitHtml(p, phoneRow) {
    const x = unitProfit(p, acc.edits[p.id] || {});
    const show = (p.costsSet || edited(p.id)) && x.known;
    if (phoneRow) return show ? esc(t('acc.unitProfitIs', { v: money(x.profit), m: t('acc.marginShort', { v: num(x.margin) }) })) : esc(t('acc.unitProfitLater'));
    return show ? `<b class="${cls(x.profit)}">${money(x.profit)}</b><small>${esc(t('acc.marginShort', { v: num(x.margin) }))}</small>` : '<span class="acc-dash">—</span>';
  }
  const tagsHtml = (p) => `${edited(p.id) ? tag('amber', 'acc.tag.unsaved') : acc.waiting.prices[p.id] ? tag('amber', 'acc.tag.wait') : !p.costsSet ? tag('', 'acc.tag.nocost') : ''}`;
  const sizesLink = (p) => (p.sizes.length > 1 ? `<button class="link-btn acc-sizes-btn" type="button" data-acc-sizes="${esc(p.id)}" aria-expanded="${acc.openSizes.has(p.id)}">${esc(t(acc.openSizes.has(p.id) ? 'acc.hideSizes' : 'acc.bySize', { n: num(p.sizes.length) }))}</button>` : '');
  const sizesHtml = (p) => `<div class="acc-sizes">${p.sizes.map((sz) => `
        <div class="acc-size"><strong>${line(tr(sz.label))}</strong>
          <label>${esc(t('acc.sizePrice'))} ${field(p.id, 'size:' + sz.id, boxValue(p, 'size:' + sz.id, sz.surcharge), `${t('acc.sizePrice')}: ${tr(sz.label)}`)}</label>
          <label>${esc(t('acc.sizeCost'))} ${field(p.id, 'sizecost:' + sz.id, boxValue(p, 'sizecost:' + sz.id, sz.costExtra), `${t('acc.sizeCost')}: ${tr(sz.label)}`)}</label>
        </div>`).join('')}</div><p class="acc-hint">${esc(t('acc.sizesHelp'))}</p>`;
  /**
   * Bigger packs that cost less than smaller ones at the row's prices as they will be saved (as they are now when
   * nothing is typed), worked out as the server will (public/js/pack-prices.js): a warning under the product, saving
   * still works. (Every product sold in packs: QA #32.)
   */
  function packWarnings(p) {
    if (!window.POD_PACKS || !window.AdminProducts) return '';
    const e = acc.edits[p.id] || {};
    // (As typed, any digits; a box that isn't a number yet counts as it was.)
    const v = (k, def) => (e[k] !== undefined && Number.isFinite(priceNum(e[k])) ? priceNum(e[k]) : def);
    // (Which small packs have the owner's own price: the row doesn't say, so it's read from their amounts.)
    const now = window.POD_PACKS.withOwnPrices(p, p.defaults);
    const prices = window.POD_PACKS.savedPrices(now, p.defaults, { basePrice: v('basePrice', p.basePrice), sizes: Object.fromEntries(p.sizes.map((z) => [z.id, v('size:' + z.id, z.surcharge)])) });
    return window.AdminProducts.packWarnHtml(window.POD_PACKS.cheaperBiggerPacks(p.sizes, prices));
  }
  function priceRowDesk(p) {
    const ed = edited(p.id);
    let html = `<tr class="${ed ? 'is-edited' : ''}" data-acc-prow="${esc(p.id)}">
      <td class="n"><b>${line(tr(p.name))}</b><span class="m"><span class="acc-ptags">${tagsHtml(p)}</span>${sizesLink(p)}</span></td>
      ${KEYS.map((k, i) => `<td class="${i === 2 ? 'sepc' : ''}">${boxFor(p, k)}</td>`).join('')}
      <td class="pf">${profitHtml(p)}</td></tr>`;
    if (acc.openSizes.has(p.id)) html += `<tr class="acc-detail"><td colspan="9">${sizesHtml(p)}</td></tr>`;
    const warn = packWarnings(p);
    html += `<tr class="acc-pack-warn" data-pack-warn="${esc(p.id)}" ${warn ? '' : 'hidden'}><td colspan="9" aria-live="polite">${warn}</td></tr>`;
    return html;
  }
  function priceRowPhone(p) {
    const open = acc.priceOpen === p.id;
    const x = unitProfit(p, acc.edits[p.id] || {});
    const sub = `${esc(t('acc.rowPrice', { v: Number.isFinite(priceNum(boxValue(p, 'basePrice', p.basePrice))) ? money(priceNum(boxValue(p, 'basePrice', p.basePrice))) : '—' }))}${(p.costsSet || edited(p.id)) && x.known ? `${SEP()}${esc(t('acc.rowProfit', { v: money(x.profit) }))}` : ''}`;
    const sell = KEYS.filter((k) => SELL.has(k[0]) && k[4](p));
    const costs = KEYS.filter((k) => !SELL.has(k[0]) && k[4](p));
    const warn = packWarnings(p);
    return `<div class="acc-pitem${open ? ' open' : ''}${edited(p.id) ? ' is-edited' : ''}" data-acc-prow="${esc(p.id)}"><button type="button" class="acc-phead" data-acc-popen="${esc(p.id)}" aria-expanded="${open}"><span><b>${line(tr(p.name))}</b><small class="acc-psub">${sub}</small></span><span class="acc-ptags">${tagsHtml(p)}</span>${ICON.chev}</button>${open ? `<div class="acc-pform">
        <div class="acc-pair">${sell.map((k) => `<label>${esc(t(k[2]))}${boxFor(p, k, true)}</label>`).join('')}</div>${!can('prices.edit') ? `<p class="acc-hint">${ICON.lock} ${esc(t('acc.sellLocked'))}</p>` : ''}
        <h4>${esc(t('acc.th.costs'))}</h4>
        <div class="acc-pair">${costs.map((k) => `<label>${esc(t(k[2]))}${boxFor(p, k, true)}</label>`).join('')}</div>
        <p class="acc-pprofit pf">${profitHtml(p, true)}</p>
        ${sizesLink(p)}${acc.openSizes.has(p.id) ? sizesHtml(p) : ''}
        <div class="acc-pack-warn" data-pack-warn="${esc(p.id)}" ${warn ? '' : 'hidden'} aria-live="polite">${warn}</div></div>` : ''}</div>`;
  }
  const normSearch = (s) => (P().normalizeSearch ? P().normalizeSearch(String(s || '')) : String(s || '').trim().toLowerCase());
  function renderPrices() {
    const d = acc.pricing;
    if (!d) return;
    // The toolbar: the chips with their counts, the courier's usual cost (a cost: it is saved with the prices).
    const by = {};
    d.products.forEach((p) => { by[p.category] = (by[p.category] || 0) + 1; });
    const chip = (id, label, n) => `<button type="button" class="na-chip${acc.priceCat === id ? ' on' : ''}" aria-pressed="${acc.priceCat === id}" data-acc-chip="${esc(id)}">${esc(label)}<small>${esc(num(n))}</small></button>`;
    $('acc-price-chips').innerHTML = [chip('all', t('acc.chip.all'), d.products.length), chip('nocost', t('acc.chip.nocost'), d.products.filter((p) => !p.costsSet).length)]
      .concat(d.categories.filter((c) => by[c.id]).map((c) => chip(c.id, tr(c.name), by[c.id]))).join('');
    const ship = $('acc-ship-cost');
    if (document.activeElement !== ship) ship.value = acc.shipEdit != null ? acc.shipEdit : boxNum((d.settings || {}).shippingCost || 0);
    ship.disabled = !can('costs.edit');
    ship.classList.toggle('ed', acc.shipEdit != null);
    setWords($('acc-prices-help'), can('prices.edit') ? 'acc.helpOwner' : 'acc.helpTeam');
    if (document.activeElement !== $('acc-price-q')) $('acc-price-q').value = acc.priceQ;
    const all = filterPrices(d, { q: acc.priceQ, cat: acc.priceCat, edited, norm: normSearch });
    const list = all.slice(0, acc.priceShown);
    const names = Object.fromEntries(d.categories.map((c) => [c.id, tr(c.name)]));
    let out = '';
    if (!all.length) {
      out = `<div class="na-empty"><b>${esc(t('acc.noneT'))}</b><span>${esc(t('acc.noneHint'))}</span><div class="acc-empty-act"><button type="button" class="btn" data-acc-showall>${esc(t('acc.showAll'))}</button></div></div>`;
    } else if (phone()) {
      // A phone: no table. Each product a row (name, selling price, profit or «من غير تكاليف»); a tap opens its form.
      let cat = null;
      for (const p of list) {
        if (p.category !== cat) { out += `${cat !== null ? '</div>' : ''}<h3 class="acc-cat">${esc(names[p.category] || '')}</h3><div class="na-list">`; cat = p.category; }
        out += priceRowPhone(p);
      }
      out += '</div>';
    } else {
      let rows = '';
      let cat = null;
      for (const p of list) {
        if (p.category !== cat) { cat = p.category; rows += `<tr class="cat"><td colspan="9">${esc(names[cat] || '')}</td></tr>`; }
        rows += priceRowDesk(p);
      }
      const lock = !can('prices.edit') ? ` <small>${ICON.lock} ${esc(t('acc.mgmtOnly'))}</small>` : '';
      out = `<div class="na-list acc-ptable"><table class="acc-tbl acc-prices"><thead><tr class="g"><th rowspan="2">${esc(t('acc.col.product'))}</th><th colspan="2">${esc(t('acc.th.sell'))}${lock}</th><th colspan="5" class="sepc">${esc(t('acc.th.costs'))}</th><th rowspan="2">${esc(t('acc.col.unitProfit'))}</th></tr><tr>${KEYS.map(([, short], i) => `<th class="${i === 2 ? 'sepc' : ''}">${esc(t(short))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
    }
    // 50 at a time (119 products on one page: A12).
    if (all.length > list.length) out += `<div class="acc-more"><span>${esc(t('acc.showing', { n: num(list.length), all: num(all.length) }))}</span><button type="button" class="btn" data-acc-more>${esc(t('acc.more'))}</button></div>`;
    $('acc-price-list').innerHTML = out;
    // Boxes typed in before (redrawn): still say what's wrong with them.
    $('acc-price-list').querySelectorAll('input[data-num].ed').forEach(H.checkNum);
    renderSaveBar();
  }
  function renderSaveBar() {
    const bar = $('acc-savebar');
    if (!bar) return;
    const n = unsavedIds().length;
    const ship = acc.shipEdit != null;
    const any = n > 0 || ship;
    bar.hidden = !(can('prices.edit') || can('costs.edit'));
    // (Just above the phone's bottom bar, however tall it is: Finance's has a label on two lines.)
    const under = document.getElementById('na-bottom');
    if (under && under.offsetHeight) bar.style.setProperty('--acc-under', `${under.offsetHeight}px`);
    const label = n ? P().plural('acc.nUnsaved', n) + (ship ? t('acc.shipToo') : '') : ship ? t('acc.shipUnsaved') : t('acc.allSaved');
    const count = n + (ship ? 1 : 0);
    const ok = owner() ? (any ? t('acc.saveN', { n: count }) : t('acc.save')) : (any ? t('acc.sendN', { n: count }) : t('acc.send'));
    bar.classList.toggle('on', any);
    bar.innerHTML = `<span class="acc-save-n">${esc(label)}</span>${any ? `<button class="btn" type="button" data-acc-undo${acc.saving ? ' disabled' : ''}>${esc(t('acc.undo'))}</button>` : ''}${any || !phone() ? `<button class="btn btn-primary" type="button" data-price-save-all${any && !acc.saving ? '' : ' disabled'}>${esc(ok)}</button>` : ''}`;
  }
  /** A price or cost that can't be saved: its box (the product or its sizes opened when needed) says why. */
  function showPriceProblem(pid, key, msg) {
    const find = () => $('acc-price-list').querySelector(`[data-price-field="${CSS.escape(pid)}"][data-key="${CSS.escape(key)}"]`);
    if (!find()) {
      if (/^size/.test(key)) acc.openSizes.add(pid);
      acc.priceOpen = pid;
      if (!filterPrices(acc.pricing, { q: acc.priceQ, cat: acc.priceCat, edited, norm: normSearch }).slice(0, acc.priceShown).some((p) => p.id === pid)) acc.priceShown += PAGE;
      renderPrices();
    }
    const el = find();
    H.toast(msg, 'error');
    if (!el) return;
    el.setCustomValidity(msg);
    el.focus();
    el.reportValidity();
  }
  /**
   * One product's typed prices and costs sent: 'saved', 'pending' (waits for Management) or { bad: key, msg } / 'error'.
   * Boxes not changed here keep what is saved now (`fresh`, read just before saving): a colleague's new price isn't
   * undone by a cost changed on a page opened earlier (QA 25 Nov). A team member sends the costs they changed only.
   */
  async function savePrice(p, fresh) {
    const ed = acc.edits[p.id] || {};
    // A box emptied or not a number: said at the box, nothing saved (never 0 in its place).
    const bad = Object.keys(ed).find((k) => priceProblem(k, ed[k]));
    if (bad) return { bad, msg: priceProblem(bad, ed[bad]) };
    const now = (fresh && Array.isArray(fresh.products) && fresh.products.find((x) => x.id === p.id)) || p;
    const v = (k, def) => (ed[k] !== undefined ? priceNum(ed[k]) : def);
    const pSizes = (id) => (now.sizes || []).find((x) => x.id === id) || p.sizes.find((x) => x.id === id) || {};
    let body;
    if (can('prices.edit')) {
      body = {
        basePrice: v('basePrice', now.basePrice), extraSidePrice: v('extraSidePrice', now.extraSidePrice),
        sizes: Object.fromEntries(p.sizes.map((s) => [s.id, v('size:' + s.id, pSizes(s.id).surcharge)])),
        costs: {
          blank: v('blank', now.costs.blank), printFirst: v('printFirst', now.costs.printFirst), printExtra: v('printExtra', now.costs.printExtra), other: v('other', now.costs.other),
          ...(p.embroidered ? { embroidery: v('embroidery', now.costs.embroidery || 0) } : {}),
          sizes: Object.fromEntries(p.sizes.map((s) => [s.id, v('sizecost:' + s.id, pSizes(s.id).costExtra)])),
        },
      };
    } else {
      // (A held cost change carries only the boxes it changed; the server puts them on top of the costs saved then.)
      const costs = {};
      for (const k of ['blank', 'printFirst', 'printExtra', 'embroidery', 'other']) if (ed[k] !== undefined) costs[k] = priceNum(ed[k]);
      const sizes = {};
      for (const s of p.sizes) if (ed['sizecost:' + s.id] !== undefined) sizes[s.id] = priceNum(ed['sizecost:' + s.id]);
      if (Object.keys(sizes).length) costs.sizes = sizes;
      body = { costs };
    }
    try {
      const row = await H.api(`/api/admin/pricing/${encodeURIComponent(p.id)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-lang': P().lang }, body: JSON.stringify(body) });
      Object.assign(p, row);
      delete acc.edits[p.id];
      return 'saved';
    } catch (err) {
      // Sent for Management's approval (said by the host): the row goes back to what is saved and says it waits.
      if (H.sentForApproval(err)) { delete acc.edits[p.id]; return 'pending'; }
      if (err.status !== 401) H.toast(err.message, 'error');
      return 'error';
    }
  }
  async function saveShip() {
    const el = $('acc-ship-cost');
    if (!H.checkNum(el)) { el.reportValidity(); return 'error'; }
    if (!(await sureOfCommas([el]))) return 'error';
    try {
      const st = await H.api('/api/admin/accounts/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-lang': P().lang }, body: JSON.stringify({ shippingCost: Number(H.numValue($('acc-ship-cost'))) }) });
      acc.shipEdit = null;
      if (acc.pricing) acc.pricing.settings = st;
      return 'saved';
    } catch (err) {
      if (H.sentForApproval(err)) { acc.shipEdit = null; return 'pending'; }
      if (err.status !== 401) H.toast(err.message, 'error');
      return 'error';
    }
  }
  /** One Save for everything typed (A2): product by product, then the courier's cost; a problem stops it at its box. */
  async function saveAll() {
    if (acc.saving || !acc.pricing) return;
    acc.saving = true;
    renderSaveBar();
    let fresh = null;
    let problem = null;
    let saved = 0;
    let pending = 0;
    let failed = false;
    try {
      try { fresh = await H.api('/api/admin/pricing'); } catch (err) { if (err.status === 401) return; }
      for (const id of unsavedIds()) {
        const p = acc.pricing.products.find((x) => x.id === id);
        if (!p) { delete acc.edits[id]; continue; }
        const r = await savePrice(p, fresh);
        if (r === 'saved') saved++;
        else if (r === 'pending') pending++;
        else { failed = true; if (r && r.bad) problem = { pid: id, ...r }; break; }
      }
      if (!failed && acc.shipEdit != null) {
        const r = await saveShip();
        if (r === 'saved') saved++;
        else if (r === 'pending') pending++;
        else failed = true;
      }
      if (pending) await loadWaiting();
    } finally {
      acc.saving = false;
    }
    if (acc.view !== 'prices') return;
    renderPrices();
    if (problem) showPriceProblem(problem.pid, problem.bad, problem.msg);
    else if (saved && !failed) H.toast(t('acc.savedAll'));
  }
  /** After a box of the prices table changed: its row's profit, tags and pack warning, and the Save bar, in place. */
  function priceTyped(el) {
    const pid = el.dataset.priceField;
    // Kept as typed (any digits): an emptied box stays empty, it isn't 0.
    (acc.edits[pid] ||= {})[el.dataset.key] = el.value;
    const p = acc.pricing.products.find((x) => x.id === pid);
    // (Typed back to what is saved: not a change.)
    const keyOf = el.dataset.key;
    const savedOf = keyOf.startsWith('size:') ? (p.sizes.find((z) => 'size:' + z.id === keyOf) || {}).surcharge
      : keyOf.startsWith('sizecost:') ? (p.sizes.find((z) => 'sizecost:' + z.id === keyOf) || {}).costExtra
        : (KEYS.find((k) => k[0] === keyOf) || [])[3] ? KEYS.find((k) => k[0] === keyOf)[3](p) : undefined;
    if (savedOf !== undefined && priceNum(el.value) === Number(savedOf)) delete acc.edits[pid][keyOf];
    el.classList.toggle('ed', acc.edits[pid][keyOf] !== undefined);
    const row = $('acc-price-list').querySelector(`[data-acc-prow="${CSS.escape(pid)}"]`);
    if (row) {
      row.classList.toggle('is-edited', edited(pid));
      const tags = row.querySelector('.acc-ptags');
      if (tags) tags.innerHTML = tagsHtml(p);
      const pf = row.querySelector('.pf');
      if (pf) pf.innerHTML = profitHtml(p, row.classList.contains('acc-pitem'));
      const sub = row.querySelector('.acc-psub');
      if (sub) {
        const x = unitProfit(p, acc.edits[pid] || {});
        const base = priceNum(boxValue(p, 'basePrice', p.basePrice));
        sub.innerHTML = `${esc(t('acc.rowPrice', { v: Number.isFinite(base) ? money(base) : '—' }))}${(p.costsSet || edited(pid)) && x.known ? `${SEP()}${esc(t('acc.rowProfit', { v: money(x.profit) }))}` : ''}`;
      }
    }
    // The pack-price warning follows the prices as typed.
    const warnRow = $('acc-price-list').querySelector(`[data-pack-warn="${CSS.escape(pid)}"]`);
    if (warnRow) {
      const warn = packWarnings(p);
      warnRow.hidden = !warn;
      (warnRow.cells ? warnRow.cells[0] : warnRow).innerHTML = warn;
    }
    renderSaveBar();
  }
  /** Before leaving prices typed and not saved (another part or screen): asked in the page (A2). */
  async function mayLeave() {
    if (!anyUnsaved()) return true;
    const ok = await H.ask({ title: t('acc.leave.title'), note: t('acc.leave.note'), fields: [], ok: t('acc.leave.ok'), danger: true });
    if (!ok) return false;
    acc.edits = {};
    acc.shipEdit = null;
    renderSaveBar();
    return true;
  }

  // ==================== 3. Expenses ====================
  function renderExpenses() {
    const r = acc.report;
    const form = $('acc-exp-form');
    const mayAdd = can('expenses.edit');
    // A computer: the form on one line. A phone: behind «+ سجّل مصروف» (lists first, #67).
    form.hidden = !mayAdd || (phone() && !acc.expForm);
    $('exp-cancel').hidden = !phone();
    setWords($('exp-submit'), owner() ? 'acc.exp.add' : 'acc.exp.send');
    // (acct: the categories are data now, with their names: Management adds and renames them in «إعداد الدفاتر». #142 §3)
    const catSig = JSON.stringify(r.categories || []);
    if ($('exp-cat').dataset.sig !== catSig + P().lang) {
      const keep = $('exp-cat').value;
      $('exp-cat').innerHTML = (r.categories || []).map((c) => `<option value="${esc(c)}">${esc(catName(c))}</option>`).join('');
      if (keep && (r.categories || []).includes(keep)) $('exp-cat').value = keep;
      $('exp-cat').dataset.sig = catSig + P().lang;
    }
    expCatNote();
    // ni: «طباعة» is no longer an expense type (Management, 3 Dec 2026, #240; picture ni-7b, D-72): said at the top of
    // the form, with the way to the printers' and workshops' accounts.
    if (!$('acc-exp-closed')) form.querySelector('.na-h2').insertAdjacentHTML('afterend', '<div class="na-note acc-exp-closed" id="acc-exp-closed"></div>');
    const closedSig = P().lang + (can('payables') ? '1' : '0');
    if ($('acc-exp-closed').dataset.sig !== closedSig) {
      $('acc-exp-closed').innerHTML = `<span class="na-tag acc-new">${esc(t('acc.exp.new'))}</span> <span>${esc(t('acc.exp.printingClosed'))}</span>${can('payables') ? `<button type="button" class="btn btn-sm" data-acc-go="parties">${esc(t('acc.exp.openHouses'))}</button>` : ''}`;
      $('acc-exp-closed').dataset.sig = closedSig;
    }
    // Paid from (the cash book's places; optional): the choice kept through a redraw.
    if (r.places) {
      const was = $('exp-place').value;
      const placeName = (x) => (x.name && typeof x.name === 'object' ? x.name[P().lang] || x.name.en : x.name);
      $('exp-place').innerHTML = `<option value="">${esc(t('acc.paidFromNone'))}</option>${r.places.map((x) => `<option value="${esc(x.id)}">${esc(placeName(x))}</option>`).join('')}`;
      // (Starts on the cash box: an expense with no place never leaves the cash book. Review, 29 Nov. A choice made
      // stays, "not from the cash book" included.)
      if ($('exp-place').dataset.touched ? r.places.some((x) => x.id === was) || was === '' : r.places.some((x) => x.id === was)) $('exp-place').value = was;
      else if (!$('exp-place').dataset.touched) $('exp-place').value = (r.places.find((x) => x.kind === 'cash') || r.places[0] || { id: '' }).id;
      acc.placeNames = Object.fromEntries(r.places.map((x) => [x.id, placeName(x)]));
    }
    if (!$('exp-date').value) $('exp-date').value = ymd(new Date());
    // The total for the chosen period (days said for chosen dates).
    const [f, to] = periodRange(acc.period, acc);
    const word = t('acc.period.' + acc.period);
    const period = (ar() ? word : word.toLowerCase()) + (acc.period === 'custom' && (f || to) ? ` (${t('acc.periodDays', { from: f ? longDay(f) : '…', to: to ? longDay(to) : '…' })})` : '');
    $('acc-exp-period').innerHTML = `${esc(t('acc.exp.total', { period, total: '\u0001' })).replace('\u0001', `<b>${money((r.totals.expenses || 0) + (r.totals.expensesInOrders || 0))}</b>`)}${rangeBackwards(acc) ? ` ${esc(t('acc.rangeBackwards'))}` : ''}`;
    const [from, until] = [f, to];
    const inPeriod = (d) => (!from || d >= from) && (!until || d <= until);
    const cat = (c) => esc(catName(c));
    // A team member's own expenses waiting for Management: first, not counted yet, with «اسحب الطلب».
    const waiting = acc.waiting.expenses.map((a) => ({ a, e: a.details && typeof a.details === 'object' ? a.details : {} }))
      .filter(({ e }) => !e.date || inPeriod(String(e.date)));
    const waitRows = waiting.map(({ a, e }) => `<div class="na-row acc-exp wait" data-acc-wait="${esc(a.id)}"><span class="acc-date">${esc(longDay(String(e.date || '')))}</span><div><b>${line(e.description || catName(e.category || 'other'))}</b><small>${cat(e.category || 'other')} ${tag('amber', 'acc.tag.wait')}</small></div><div class="na-acts"><b class="acc-amt">${money(e.amount)}</b><button class="btn btn-sm" type="button" data-acc-withdraw="${esc(a.id)}" data-what="${esc(t('acc.wd.expense', { what: e.description || catName(e.category || 'other'), v: money(e.amount) }))}">${esc(t('acc.wd.btn'))}</button></div></div>`);
    const rows = r.expenses.map((e) => {
      const del = acc.waiting.deletes[e.id];
      const place = e.placeId && acc.placeNames && acc.placeNames[e.placeId] ? `${SEP()}${esc(t('acc.paidFromShort', { place: acc.placeNames[e.placeId] }))}` : '';
      const act = del
        ? `${tag('amber', 'acc.delWaiting')}<button class="btn btn-sm" type="button" data-acc-withdraw="${esc(del.id)}" data-what="">${esc(t('acc.wd.btn'))}</button>`
        : can('expenses.edit') ? `<button class="btn btn-sm na-danger" type="button" data-exp-del="${esc(e.id)}">${esc(t('acc.delete'))}</button>` : '';
      // (ni: an expense recorded as «طباعة» before it closed keeps it, tagged so. D-72.)
      const closed = closedCats().has(e.category) ? `<div class="acc-exp-oldtag" data-exp-closed>${tag('', 'acc.exp.closedTag')}</div>` : '';
      return `<div class="na-row acc-exp" data-exp="${esc(e.id)}"><span class="acc-date">${esc(longDay(e.date))}</span><div><b class="acc-exp-desc">${line(e.description || catName(e.category))}</b><small>${cat(e.category)}${e.inOrders ? `${SEP()}${esc(t('acc.expInOrdersTag'))}` : ''}${place}</small>${closed}</div><div class="na-acts"><b class="acc-amt">${money(e.amount)}</b>${act}</div></div>`;
    });
    const all = waitRows.concat(rows);
    $('acc-exp-list').innerHTML = all.length ? `<div class="na-list">${all.join('')}</div>`
      : `<div class="na-empty"><b>${esc(t('acc.exp.none'))}</b><span>${esc(t('acc.exp.noneHint'))}</span></div>`;
    $('acc-exp-open').hidden = !(mayAdd && phone() && !acc.expForm);
  }
  // Materials, printing or shipping: already in each order's costs, said under the form (owner, 29 Nov).
  function expCatNote() { $('exp-cat-note').hidden = !['blanks', 'materials', 'printing', 'shipping'].includes($('exp-cat').value); }
  async function deleteExpense(id) {
    const e = acc.report.expenses.find((x) => x.id === id);
    if (!e) return;
    // (English quotes in English: “…”; Arabic keeps «…». Issue #135.)
    const [qa, qb] = ar() ? ['«', '»'] : ['“', '”'];
    const what = `${qa}${e.description || catName(e.category)}${qb}${SEP()}${money(e.amount)}${SEP()}${longDay(e.date)}.`;
    // (An expense already in the orders' costs never came off the profit: deleting it doesn't change it either.)
    const net = e.inOrders ? t(owner() ? 'acc.del.gone' : 'acc.del.wait') : t(owner() ? 'acc.del.net' : 'acc.del.netWait', { v: money(e.amount) });
    const ok = await H.ask({ title: t('acc.del.title'), note: `${what} ${net}`, fields: [], ok: t('acc.del.ok'), danger: true });
    if (!ok) return;
    try {
      await H.api(`/api/admin/expenses/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'x-lang': P().lang } });
      H.toast(t('acc.del.done'));
    } catch (err) {
      if (!H.sentForApproval(err) && err.status !== 401) H.toast(err.message, 'error');
    }
    await refresh();
  }
  /** A team member's request taken back (asked first): the change won't be made. */
  async function withdraw(id, what) {
    const ok = await H.ask({ title: t('acc.wd.title'), note: [what, t('acc.wd.note')].filter(Boolean).join(' '), fields: [], ok: t('acc.wd.ok'), danger: true });
    if (!ok) return;
    try {
      await H.api(`/api/admin/approvals/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'x-lang': P().lang } });
      H.toast(t('acc.wd.done'));
      if (H.withdrew) H.withdrew();
    } catch (err) {
      if (err.status !== 401) H.toast(err.message, 'error');
    }
    await refresh();
  }

  // ==================== 4. Delivery and payment settings ====================
  const DLVP = { flat: 'dlvp-flat', freeOver: 'dlvp-free', express: 'dlvp-express' };
  const PAYSET = ['payset-wallet', 'payset-instapay', 'payset-hold'];
  function renderSettings() {
    const mayDlv = can('costs.edit');
    setWords($('dlvp-help'), owner() ? 'acc.dlv.lead' : 'acc.dlv.leadTeam');
    setWords($('dlvp-save'), owner() ? 'acc.save' : 'acc.send');
    $('dlvp-save').hidden = !mayDlv;
    if (acc.dlv && !acc.dlvTyped && !Object.values(DLVP).some((id) => document.activeElement === $(id))) {
      for (const [k, id] of Object.entries(DLVP)) { $(id).value = boxNum(acc.dlv.prices[k]); $(id).setCustomValidity(''); }
    }
    for (const id of Object.values(DLVP)) $(id).disabled = !mayDlv;
    const w = acc.waiting.delivery;
    $('dlvp-wait').hidden = !w;
    $('dlvp-wait').innerHTML = w ? `<p class="na-note warn acc-wait-line"><span>${esc(t('acc.dlv.waiting', { what: listed(tr(w.summary)) }))}</span> <button class="btn btn-sm" type="button" data-acc-withdraw="${esc(w.id)}" data-what="">${esc(t('acc.wd.btn'))}</button></p>` : '';
    // Paying by transfer: Management only (it decides where customers' money goes).
    $('acc-pay').hidden = !owner();
    if (owner() && acc.pay) {
      if (!PAYSET.some((id) => document.activeElement === $(id)) && !acc.payTyped) {
        $('payset-wallet').value = acc.pay.wallet || '';
        $('payset-instapay').value = acc.pay.instapay || '';
        $('payset-hold').value = boxNum(acc.pay.holdHours || 24);
      }
      // (While neither is saved, customers can't order with payment in advance: today the orders screen said so only.)
      $('payset-none').hidden = Boolean(String(acc.pay.wallet || '').trim() || String(acc.pay.instapay || '').trim());
    }
  }
  /** The server's summary in Arabic without «·» between parts. */
  const listed = (s) => (ar() ? String(s || '').replace(/ [·—] /g, '، ') : String(s || ''));
  async function saveDelivery() {
    for (const id of Object.values(DLVP)) if (!H.checkNum($(id))) return void $(id).reportValidity();
    if (!(await sureOfCommas(Object.values(DLVP).map((id) => $(id))))) return;
    const body = Object.fromEntries(Object.entries(DLVP).map(([k, id]) => [k, Number(H.numValue($(id)))]));
    // (0 in "Free from" is free delivery on every order: said and asked first, in the page. QA #47.)
    if (body.freeOver === 0 && !(await H.ask({ title: t('acc.dlv.zeroTitle'), note: t('acc.dlv.zeroNote'), fields: [], ok: t('acc.dlv.zeroOk') }))) return;
    try {
      await H.api('/api/admin/delivery-prices', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-lang': P().lang }, body: JSON.stringify(body) });
      H.toast(t('dlvp.saved'));
    } catch (err) {
      if (!H.sentForApproval(err)) { if (err.status !== 401) H.toast(err.message, 'error'); return; }
    }
    acc.dlvTyped = false;
    await refresh();
  }
  async function savePay() {
    if (!H.checkNum($('payset-hold'))) return void $('payset-hold').reportValidity();
    try {
      await H.api('/api/admin/pay-settings', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-lang': P().lang }, body: JSON.stringify({ wallet: $('payset-wallet').value, instapay: $('payset-instapay').value, holdHours: Number(H.numValue($('payset-hold'))) }) });
      H.toast(t('paySet.saved'));
      acc.payTyped = false;
      await refresh();
    } catch (err) {
      if (err.status !== 401) H.toast(err.message, 'error');
    }
  }

  // ==================== Moving around ====================
  async function switchPart(view) {
    // (acct: from a books tab back to row 1: the books step aside, and the part is drawn even when it was the last one.)
    const books = Boolean(window.AdminBooks && AdminBooks.active());
    if (books) AdminBooks.leave();
    if (view === acc.view && !books) return;
    if (acc.view === 'prices' && view !== 'prices' && !(await mayLeave())) return;
    acc.view = view;
    acc.drawn = '';
    render();
    await refresh();
  }
  /**
   * From Today: a part opened ("Change a price", "Record an expense" with its form ready). `noCost`: the prices showing
   * the products with no costs, as «سجّل التكاليف» under the overview does (Statistics' own note, issue #126).
   */
  async function open(part, { form = false, noCost = false } = {}) {
    if (form) acc.expForm = true;
    if (noCost && part === 'prices') {
      acc.priceCat = 'nocost';
      acc.priceShown = PAGE;
      if (acc.view === 'prices') render();
    }
    await switchPart(part);
    if (form) {
      render();
      const first = $('acc-exp-form').querySelector('input, select');
      if (first && !$('acc-exp-form').hidden) first.focus();
    }
  }
  function download() {
    const b = document.createElement('button');
    b.dataset.download = `/api/admin/accounts.csv?${rangeQuery()}`;
    b.hidden = true;
    document.body.appendChild(b);
    b.click();
    b.remove();
    H.toast(t('acc.excelToast'));
  }

  // ==================== Events ====================
  function init(host) {
    H = host;
    const root = $('tab-accounts');
    if (!root) return;
    root.addEventListener('click', async (e) => {
      const part = e.target.closest('[data-acc-view]');
      if (part) return void switchPart(part.dataset.accView);
      const per = e.target.closest('[data-acc-period]');
      if (per) {
        acc.period = per.dataset.accPeriod;
        if (acc.period === 'custom' && !acc.from) { const [f, to] = periodRange('month'); acc.from = f; acc.to = to; $('acc-from').value = f; $('acc-to').value = to; }
        renderPeriod();
        return void refresh();
      }
      if (e.target.closest('#acc-range-swap')) {
        [acc.from, acc.to] = [acc.to, acc.from];
        $('acc-from').value = acc.from;
        $('acc-to').value = acc.to;
        return void refresh();
      }
      if (e.target.closest('#acc-csv, [data-acc-csv]')) return void download();
      if (e.target.closest('[data-acc-unpaid]')) return void H.go({ tab: 'orders', pay: 'unpaid' });
      const go = e.target.closest('[data-acc-go]');
      if (go) return void H.go({ tab: go.dataset.accGo });
      if (e.target.closest('[data-acc-fill]')) {
        acc.priceCat = 'nocost';
        acc.priceShown = PAGE;
        return void switchPart('prices');
      }
      const ord = e.target.closest('[data-acc-order]');
      if (ord) {
        const id = ord.dataset.accOrder;
        if (acc.openOrders.has(id)) acc.openOrders.delete(id); else acc.openOrders.add(id);
        return void renderOverview();
      }
      const chip = e.target.closest('[data-acc-chip]');
      if (chip) {
        acc.priceCat = chip.dataset.accChip;
        acc.priceShown = PAGE;
        return void renderPrices();
      }
      if (e.target.closest('[data-acc-more]')) { acc.priceShown += PAGE; return void renderPrices(); }
      if (e.target.closest('[data-acc-showall]')) {
        acc.priceQ = '';
        acc.priceCat = 'all';
        acc.priceShown = PAGE;
        return void renderPrices();
      }
      const sz = e.target.closest('[data-acc-sizes]');
      if (sz) {
        const id = sz.dataset.accSizes;
        if (acc.openSizes.has(id)) acc.openSizes.delete(id); else acc.openSizes.add(id);
        return void renderPrices();
      }
      const po = e.target.closest('[data-acc-popen]');
      if (po) {
        acc.priceOpen = acc.priceOpen === po.dataset.accPopen ? '' : po.dataset.accPopen;
        renderPrices();
        const again = $('acc-price-list').querySelector(`[data-acc-popen="${CSS.escape(po.dataset.accPopen)}"]`);
        if (again) again.focus();
        return;
      }
      if (e.target.closest('[data-price-save-all]')) return void saveAll();
      if (e.target.closest('[data-acc-undo]')) {
        acc.edits = {};
        acc.shipEdit = null;
        renderPrices();
        return void H.toast(t('acc.undone'));
      }
      const del = e.target.closest('[data-exp-del]');
      if (del) return void deleteExpense(del.dataset.expDel);
      const wd = e.target.closest('[data-acc-withdraw]');
      if (wd) return void withdraw(wd.dataset.accWithdraw, wd.dataset.what || '');
      if (e.target.closest('#acc-exp-open')) {
        acc.expForm = true;
        renderExpenses();
        const first = $('acc-exp-form').querySelector('input, select');
        if (first) first.focus();
        return;
      }
      if (e.target.closest('#exp-cancel')) {
        acc.expForm = false;
        renderExpenses();
        $('acc-exp-open').focus();
      }
    });
    root.addEventListener('input', (e) => {
      const el = e.target;
      if (el.dataset.priceField) return void priceTyped(el);
      if (el.id === 'acc-ship-cost') {
        const saved = acc.pricing ? Number((acc.pricing.settings || {}).shippingCost || 0) : null;
        acc.shipEdit = priceNum(el.value) === saved ? null : el.value;
        el.classList.toggle('ed', acc.shipEdit != null);
        return void renderSaveBar();
      }
      if (el.id === 'acc-price-q') {
        acc.priceQ = el.value.slice(0, 80);
        acc.priceShown = PAGE;
        return void renderPrices();
      }
      if (Object.values(DLVP).includes(el.id)) acc.dlvTyped = true;
      if (PAYSET.includes(el.id)) acc.payTyped = true;
    });
    root.addEventListener('change', (e) => {
      const el = e.target;
      if (el.id === 'acc-from' || el.id === 'acc-to') {
        acc.from = $('acc-from').value;
        acc.to = $('acc-to').value;
        return void refresh();
      }
      if (el.id === 'exp-place') { el.dataset.touched = '1'; return; }
      if (el.id === 'exp-cat') return void expCatNote();
      if (el.matches(COST_BOX)) saveRealCost(el);
    });
    // Left the cost boxes (not for another one): the list catches up.
    root.addEventListener('focusout', (e) => {
      // (#315: «صحّحها» and then left with the same number: no change comes, so the question is asked again here.)
      const un = e.target && e.target.dataset && e.target.dataset.unsaved ? e.target : null;
      if (un) setTimeout(() => { if (un.dataset.unsaved && un.isConnected) saveRealCost(un); }, 0);
      if (!e.target.matches || !e.target.matches(COST_BOX) || (e.relatedTarget && e.relatedTarget.matches && e.relatedTarget.matches(COST_BOX))) return;
      setTimeout(() => {
        if (acc.redrawOrders && acc.report && !typingCost() && !costSaving && acc.view === 'overview') renderOverview();
      }, 0);
    });
    root.addEventListener('toggle', (e) => { if (e.target.matches && e.target.matches('details.acc-gone')) acc.goneOpen = e.target.open; }, true);
    // (One at a time: a double-click saved the expense twice and counted it twice in the net profit.)
    $('acc-exp-form').addEventListener('submit', (e) => {
      e.preventDefault();
      H.sendOnce($('acc-exp-form'), async () => {
        const keep = [$('exp-date').value, $('exp-cat').value, $('exp-place').value];
        // A fresh form for the next one (its amount box isn't marked as wrong), on the same day, type and place.
        const fresh = () => {
          $('acc-exp-form').reset();
          [$('exp-date').value, $('exp-cat').value, $('exp-place').value] = keep;
          expCatNote();
        };
        if (!(await sureOfCommas([$('exp-amount')]))) return;
        try {
          await H.api('/api/admin/expenses', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': P().lang }, body: JSON.stringify({ date: $('exp-date').value, category: $('exp-cat').value, description: $('exp-desc').value, amount: Number(H.numValue($('exp-amount'))), ...($('exp-place').value ? { placeId: $('exp-place').value } : {}),
            // («التسويق» stage 3: an advertising expense's channel and campaign or influencer, picture m5.)
            ...(window.AdminMarketing && AdminMarketing.expenseFields ? AdminMarketing.expenseFields() : {}) }) });
          fresh();
          $('exp-msg').textContent = '';
          H.toast(t('acc.exp.saved'));
          acc.expForm = false;
          await refresh();
        } catch (err) {
          // (The server's reason, said out loud too: a refused amount looked as if the button did nothing. QA #21.)
          $('exp-msg').textContent = err.message;
          // Sent for approval: it shows in the list as waiting for Management, so the form is free for the next one.
          if (H.sentForApproval(err)) {
            fresh();
            acc.expForm = false;
            await refresh();
            return;
          }
          H.toast(err.message, 'error');
        }
      });
    });
    $('acc-dlv').addEventListener('submit', (e) => { e.preventDefault(); saveDelivery(); });
    $('acc-pay').addEventListener('submit', (e) => { e.preventDefault(); savePay(); });
    // A computer turned into a phone (or back): the lists are drawn for it.
    const mq = window.matchMedia('(max-width: 999px)');
    const redraw = () => { if (!root.hidden) render(); };
    if (mq.addEventListener) mq.addEventListener('change', redraw); else if (mq.addListener) mq.addListener(redraw);
    window.addEventListener('beforeunload', (e) => { if (anyUnsaved()) { e.preventDefault(); e.returnValue = ''; } });
  }
  function reset() {
    Object.assign(acc, {
      view: 'overview', period: 'month', from: '', to: '', report: null, pricing: null, dlv: null, pay: null, waiting: waitingOf([]),
      openOrders: new Set(), openSizes: new Set(), edits: {}, typed: {}, shipEdit: null, priceQ: '', priceCat: 'all', priceShown: PAGE,
      priceOpen: '', expForm: false, goneOpen: false, saving: false, redrawOrders: false, dlvTyped: false, payTyped: false, drawn: '',
    });
    for (const id of ['acc-over', 'acc-orders', 'acc-gone', 'acc-price-list', 'acc-price-chips', 'acc-exp-list']) if ($(id)) $(id).innerHTML = '';
    for (const id of [...Object.values(DLVP), ...PAYSET, 'acc-ship-cost', 'acc-price-q']) if ($(id)) $(id).value = '';
    if ($('acc-exp-form')) $('acc-exp-form').reset();
  }
  return {
    init,
    show,
    onLang() { acc.drawn = ''; render(); },
    /** acct: the frame drawn again (js/admin-books.js, when a books tab opens or closes). */
    frame() { if (document.getElementById('acc-parts')) renderFrame(); },
    reset,
    mayLeave,
    open,
    /** Products (and the courier's cost) typed and not saved. */
    unsaved: () => unsavedIds().length + (acc.shipEdit != null ? 1 : 0),
    helpers,
  };
})();
