/*
 * Admin → «الحسابات» → the second row of tabs, «الدفاتر» (the books; Management's approved plan and pictures, 1 Dec
 * 2026, issue #142; docs/accounting/README.md §8, pictures acc-1, acc-7, acc-8). Guide: docs/accounting/how-it-works.md,
 * "public/js/admin-books.js".
 *
 *  - The row: «خلاصة الفلوس» · «التقارير» · «إعداد الدفاتر» (Management only) in stage 1; the boxes, receipts, cheques,
 *    payroll and partners join as their stages are built. Tabs the person may not see are left out. On a phone (600 px
 *    or less) the four most used show and «المزيد» opens the rest (Management, #142: "the 4 most used, then المزيد").
 *  - «خلاصة الفلوس» (acc-1): the totals, where the money is, «مستني منك» (the monthly expenses to confirm…), the month in
 *    a few lines, the cards to each part. Before a start date: «حدد تاريخ بداية الدفاتر».
 *  - «التقارير» (acc-7): income statement, balance sheet, general ledger, trial balance; this month, last month, this
 *    year, from–to; «⬇ Excel للمحاسب»; print / PDF. Every amount opens its account's lines, and each line its record.
 *  - «إعداد الدفاتر» (acc-8, Management): the start date and opening balances (with the balance check; stock and the
 *    customers' money worked out, greyed: decision D-8), the approval limit, the expense categories and the monthly ones,
 *    the month lock, manual entries.
 *
 * Row 1 («البيع والمصاريف») is js/admin-accounts.js; only one of the two rows has a tab selected. admin.js calls
 * init(host) once, show({ auto }) while «الحسابات» is open and a books tab is chosen, onLang(), reset(); admin-accounts.js
 * calls leave() when a row-1 tab is chosen. The server: src/acct-routes.js. The pure helpers at the top need no page
 * (test/acct-books-ui.test.js).
 */
window.AdminBooks = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  /**
   * Every books tab, in the picture's order, with who may see it and whether its stage is built yet. `mgmt`: the tag
   * «الإدارة بس». `stage`: the stage that builds it (a tab shows once its stage is in the code: BUILT).
   */
  const VIEWS = [
    { id: 'home', perm: 'books.view', stage: 1 },
    { id: 'boxes', perm: 'books.view', stage: 2 },
    { id: 'receipts', perm: 'books.view', stage: 2 },
    { id: 'cheques', perm: 'books.view', stage: 3 },
    { id: 'payroll', perm: 'payroll', stage: 4, mgmt: true },
    { id: 'partners', perm: 'books.setup', stage: 5, mgmt: true },
    { id: 'reports', perm: 'books.view', stage: 1 },
    { id: 'setup', perm: 'books.setup', stage: 1, mgmt: true },
  ];
  /** The stages in the code. */
  const BUILT = 5;
  /** On a phone, the four most used first (then «المزيد»). */
  const PHONE_FIRST = ['home', 'reports', 'receipts', 'boxes'];
  /** The tabs this person sees, in order. */
  const viewsFor = (can) => VIEWS.filter((v) => v.stage <= BUILT && can(v.perm));
  /**
   * On a phone: `keep` tabs shown and the rest behind «المزيد» (the chosen one is always shown). #229 point 4: three
   * and «المزيد» on one line (two when three don't fit in a language); all of them when there are no more than `keep`.
   */
  function phoneSplit(views, current, keep = 3) {
    const ids = views.map((v) => v.id);
    if (ids.length <= keep) return { shown: ids, more: [] };
    const first = PHONE_FIRST.filter((id) => ids.includes(id)).slice(0, keep);
    for (const id of ids) if (first.length < keep && !first.includes(id)) first.push(id);
    if (current && ids.includes(current) && !first.includes(current)) first[first.length - 1] = current;
    const shown = ids.filter((id) => first.includes(id));
    return { shown, more: ids.filter((id) => !first.includes(id)) };
  }
  const REPORTS = ['income', 'balance', 'ledger', 'trial'];
  const PERIODS = ['month', 'lastMonth', 'year', 'custom'];
  const CAIRO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
  const todayOf = (d = new Date()) => CAIRO.format(d);
  const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(Date.parse(v));
  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  /** The query of a period chip (the server works the days out the same way: src/ledger.js periodRange). */
  const periodQuery = (period, from, to) => `period=${encodeURIComponent(period)}${period === 'custom' ? `&from=${encodeURIComponent(from || '')}&to=${encodeURIComponent(to || '')}` : ''}`;
  /** An amount typed in any digits, with thousands marks; undefined when it isn't one (the shared rule, amount-text.js). */
  function amountOf(v, { min = 0 } = {}) {
    const A = (typeof window !== 'undefined' && window.POD_AMOUNT) || null;
    if (v === '' || v == null) return undefined;
    if (A && A.commaAsDecimal && A.commaAsDecimal(v)) return undefined;
    const s = A ? A.amountText(v) : String(v).trim();
    if (s === null || s === '') return undefined;
    const n = Number(s);
    if (!Number.isFinite(n) || n < min || n > 1e8 || Math.abs(round2(n) - n) > 1e-9) return undefined;
    return round2(n);
  }
  /** The most an amount may be (the server's own limit, src/finance.js MAX). */
  const MAX_AMOUNT = 1e8;
  /**
   * What is wrong with an amount typed (#188): '' when it is one above 0, 'big' when it is a number over the most an
   * amount may be (its own message, «المبلغ كبير أوي»), 'bad' otherwise (empty, zero, below zero, letters).
   */
  function amountProblem(v) {
    if (amountOf(v) > 0) return '';
    const A = (typeof window !== 'undefined' && window.POD_AMOUNT) || null;
    // ("1,5": its own message, never «اكتب مبلغ أكبر من صفر»: the comma is asked about, as Management's rule on QA #76
    // says. #282 F6.)
    if (A && A.commaAsDecimal && A.commaAsDecimal(v)) return 'comma';
    const s = v === '' || v == null ? '' : A ? A.amountText(v) : String(v).trim().replace(/,/g, '');
    const n = s === null || s === '' ? NaN : Number(s);
    return Number.isFinite(n) && n > MAX_AMOUNT ? 'big' : 'bad';
  }
  /**
   * Would taking `amount` out of a place leave it below zero (#187)? The place's balance in the books (sent with the
   * places as `balance`; null before the books start: nothing to check).
   */
  function overdraw(places, placeId, amount) {
    const p = (places || []).find((x) => x.id === placeId);
    if (!p || typeof p.balance !== 'number' || !(amount > 0)) return null;
    return amount > p.balance + 0.004 ? p : null;
  }
  /**
   * The opening as typed on the screen: the lines it makes and its check against the worked-out ones (as the server
   * checks it: src/ledger.js openingCheck). form: { places: { id: v }, owed: [{ name, amount }], parties: { id: v },
   * capital: { ezzat, sherif } }; auto: { code: signed amount }. { have, owe, capital, diff, balanced, bad }.
   */
  function openingSums(form, auto = {}) {
    let have = 0;
    let owe = 0;
    let capital = 0;
    let bad = null;
    const add = (v, key) => {
      if (v === '' || v == null) return 0;
      const n = amountOf(v);
      if (n === undefined) { bad = bad || key; return 0; }
      return n;
    };
    for (const [id, v] of Object.entries(form.places || {})) have += add(v, `place-${id}`);
    for (const [id, v] of Object.entries(form.boxes || {})) have += add(v, `box-${id}`);
    for (const [i, x] of (form.owed || []).entries()) have += add(x && x.amount, `owed-${i}`);
    for (const [id, v] of Object.entries(form.parties || {})) owe += add(v, `party-${id}`);
    for (const [id, v] of Object.entries(form.capital || {})) capital += add(v, `capital-${id}`);
    // (Stage 5: a machine owned on the start day counts at its value then: its cost less what was spread before.)
    for (const [i, m] of (form.machines || []).entries()) have += add(m && m.cost, `mach-${i}`) - add(m && m.spent, `mach-${i}`);
    for (const v of Object.values(auto)) { if (v >= 0) have += v; else owe += -v; }
    have = round2(have);
    owe = round2(owe);
    capital = round2(capital);
    const diff = round2(have - owe - capital);
    return { have, owe, capital, diff, balanced: Math.abs(diff) < 0.005 && !bad, bad };
  }
  /** The months that may be closed: the last 18 that have ended, newest first ('YYYY-MM'). */
  function closableMonths(today = todayOf()) {
    const out = [];
    let [y, m] = today.split('-').map(Number);
    for (let i = 0; i < 18; i++) {
      m -= 1;
      if (m === 0) { m = 12; y -= 1; }
      out.push(`${y}-${String(m).padStart(2, '0')}`);
    }
    return out;
  }
  /** A manual entry's lines as typed: their sums and whether they balance (each line a debit or a credit). */
  function manualSums(lines) {
    let d = 0;
    let c = 0;
    let bad = false;
    for (const l of lines) {
      const dv = l.debit === '' || l.debit == null ? 0 : amountOf(l.debit);
      const cv = l.credit === '' || l.credit == null ? 0 : amountOf(l.credit);
      if (dv === undefined || cv === undefined || (dv > 0 && cv > 0) || (!l.account && (dv || cv))) bad = true;
      d += dv || 0;
      c += cv || 0;
    }
    d = round2(d);
    c = round2(c);
    return { debit: d, credit: c, diff: round2(d - c), balanced: !bad && d > 0 && Math.abs(d - c) < 0.005, bad };
  }
  const helpers = { VIEWS, BUILT, viewsFor, phoneSplit, periodQuery, amountOf, amountProblem, overdraw, MAX_AMOUNT, openingSums, closableMonths, manualSums, REPORTS, PERIODS };
  if (typeof document === 'undefined') return { helpers };

  // ==================== The screen ====================
  let H = null; // the host (admin.js): api, ask, toast, can, access, go, sentForApproval
  const S = {
    view: null, period: 'month', from: '', to: '', report: 'income', home: null, rep: null, lines: null, account: null, setup: null,
    form: null, manual: null, drawn: '', busy: false,
  };
  const $ = (id) => document.getElementById(id);
  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(s);
  const ar = () => P().lang === 'ar';
  const tr = (v) => (v && typeof v === 'object' ? v[P().lang] || v.en || v.ar || '' : v == null ? '' : String(v));
  const money = (n) => P().money(round2(n));
  /** A number for a table: digits of the page's language, thousands marks, no currency; a minus in brackets. */
  const num = (n, { brackets = false } = {}) => {
    const v = round2(n);
    const s = new Intl.NumberFormat(ar() ? 'ar-EG' : 'en-EG', { maximumFractionDigits: 2 }).format(Math.abs(v));
    return v < 0 ? (brackets ? `(${s})` : `−${s}`) : s;
  };
  const boxNum = (v) => (v === '' || v == null ? '' : ar() ? P().arabicDigits(String(v)) : String(v));
  /** A receipt's number as people read it: «س-٠٠٢١٤» in Arabic, "IN-00214" / "OUT-00132" in English. */
  const shownNo = (no) => (ar() ? boxNum(no) : String(no || '').replace(/^س-/, 'IN-').replace(/^ص-/, 'OUT-'));
  const can = (perm) => Boolean(H && H.can(perm));
  const owner = () => Boolean(H && H.access() && H.access().owner);
  const phone = () => window.matchMedia('(max-width: 600px)').matches;
  const longDay = (d) => (isDay(d) ? new Date(`${d}T12:00:00Z`).toLocaleDateString(ar() ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
  const shortDay = (d) => (isDay(d) ? new Date(`${d}T12:00:00Z`).toLocaleDateString(ar() ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }) : '');
  const monthName = (ym) => (/^\d{4}-\d{2}$/.test(ym || '') ? new Date(`${ym}-15T12:00:00Z`).toLocaleDateString(ar() ? 'ar-EG' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
  const mgmtTag = () => `<span class="ac-mgmt">${esc(t('bk.mgmtOnly'))}</span>`;
  /** An amount's problem as words for a form's check (#188): '' when it is fine. */
  const amountErr = (v) => { const p = amountProblem(v); return p === 'big' ? t('bk.e.amountBig', { v: money(MAX_AMOUNT) }) : p === 'comma' ? t('bk.e.amountComma', { v: money(Number(window.POD_AMOUNT.amountText(String(v).replace(',', '.')))) }) : p ? t('bk.e.amount') : ''; };
  /** Who recorded something: the name, or «الإدارة» / "Management" for the shared password (#185). */
  const whoName = (n) => (n && typeof n === 'object' ? tr(n) : n === 'owner' ? t('bk.byMgmt') : n || '');
  /**
   * Before money leaves a place (#187): when it would take the place below zero, ask first, saying what it holds
   * («الخزنة فيها ١٥ ج.م. بس، متأكد؟»). A confirm, not a refusal: a bank can be overdrawn for real. true: go on.
   */
  async function placeOk(places, placeId, amount) {
    const p = overdraw(places, placeId, amount);
    if (!p) return true;
    const v = await H.ask({ title: t('bk.od.title'), note: t(p.balance < 0 ? 'bk.od.noteNeg' : 'bk.od.note', { place: tr(p.name), v: money(Math.abs(p.balance)), amount: money(amount), after: money(round2(p.balance - amount)) }), fields: [], ok: t('bk.od.ok'), danger: true });
    return Boolean(v);
  }
  const active = () => S.view !== null;

  // ---------- Parts in their own files (stage 2 on: js/admin-books-boxes.js, js/admin-books-receipts.js) ----------
  /**
   * A part registers { load(kit), html(kit), click(e, kit) → true when handled, input(e, kit), change(e, kit),
   * after(root, kit) } under its tab's id; `kit` (below) is what it may use of this file.
   */
  const PARTS = {};
  let kit = null;
  // ---------- Loading ----------
  async function load() {
    if (PARTS[S.view]) {
      // (The data is kept with the tab it is for: a late answer for a tab already left is dropped, and a tab is never
      // drawn with another tab's data while its own is on the way.)
      const v = S.view;
      const d = await PARTS[v].load(kit);
      if (S.view === v) { S.part = d; S.partView = v; }
      return;
    }
    if (S.view === 'home') S.home = await H.api('/api/admin/books/home');
    else if (S.view === 'reports') {
      S.rep = await H.api(`/api/admin/books/report?kind=${encodeURIComponent(S.report)}&${periodQuery(S.period, S.from, S.to)}`);
      S.lines = S.account ? await H.api(`/api/admin/books/lines?account=${encodeURIComponent(S.account)}&${periodQuery(S.period, S.from, S.to)}`) : null;
    } else if (S.view === 'setup') {
      S.setup = await H.api(`/api/admin/books/setup${S.form && isDay(S.form.startDate) && S.form.startDate !== (S.setup || {}).startDate ? `?start=${encodeURIComponent(S.form.startDate)}` : ''}`);
      if (!S.form) S.form = formFrom(S.setup);
    }
  }
  async function show({ auto = false } = {}) {
    if (!active()) return;
    const views = viewsFor(can);
    if (!views.some((v) => v.id === S.view)) S.view = views.length ? views[0].id : null;
    if (!active()) return;
    // The 15-second refresh never redraws while something is typed here or a dialog is open.
    const a = document.activeElement;
    if (auto && a && a.closest && a.closest('#bk-root') && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) return;
    if (auto && document.querySelector('dialog[open]')) return;
    if (auto && S.view === 'setup') return;
    await load();
    const sig = JSON.stringify([S.view, P().lang, S.home, S.rep, S.lines, S.setup, S.report, S.period, S.part]);
    if (auto && sig === S.drawn) return;
    S.drawn = sig;
    render();
  }
  const refresh = () => show().catch((e) => { if (e && e.status !== 401 && !e.pending) H.toast(e.message, 'error'); });

  // ---------- The frame: the second row, and hiding row 1's parts ----------
  function renderRow() {
    const row = $('bk-row');
    const box = $('bk-parts');
    if (!row || !box) return;
    const views = viewsFor(can);
    row.hidden = !views.length;
    const pill = (v) => `<button type="button" role="tab" class="acc-part${S.view === v.id ? ' on' : ''}" aria-selected="${S.view === v.id}" data-books-view="${v.id}">${esc(t(`bk.tab.${v.id}`))}${v.mgmt && !phone() ? ` ${mgmtTag()}` : ''}</button>`;
    const draw = (keep) => {
      const split = phone() ? phoneSplit(views, S.view, keep) : { shown: views.map((v) => v.id), more: [] };
      box.innerHTML = split.shown.map((id) => pill(VIEWS.find((v) => v.id === id))).join('')
        + (split.more.length ? `<button type="button" class="acc-part bk-more" data-books-more aria-haspopup="dialog">${esc(t('bk.more'))} <span aria-hidden="true">▾</span></button>` : '');
    };
    draw(3);
    // (#229: three and «المزيد» on one line; when they wrap in this language and width, two and «المزيد».)
    if (phone()) {
      const tops = [...box.children].map((b) => b.offsetTop);
      if (tops.length && Math.max(...tops) - Math.min(...tops) > 4) draw(2);
    }
    foldRow1();
  }
  /**
   * #186 (Management approved the picture, 2 Dec): on a phone, while a books tab is open, row 1 «البيع والمصاريف» folds
   * into one line that opens on a tap (aria-expanded); choosing a row-1 tab opens it as before. The classes are set
   * at any width; css/admin-books.css folds only at 600 px or less, so a computer and a tablet are unchanged.
   */
  function foldRow1() {
    const parts = $('acc-parts');
    const row = parts && parts.closest('.ac-prow');
    if (!row) return;
    let btn = row.querySelector('.bk-fold1');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bk-fold1';
      btn.setAttribute('data-bk-fold', '');
      btn.setAttribute('aria-controls', 'acc-parts');
      row.insertBefore(btn, row.firstChild);
    }
    btn.innerHTML = `<b>${esc(t('bk.row1'))}</b><span><span class="bk-fold-sub">${esc(t('bk.fold.row1Sub'))}</span> <span aria-hidden="true">${S.row1Open ? '▴' : '▾'}</span></span>`;
    btn.setAttribute('aria-expanded', String(Boolean(S.row1Open)));
    row.classList.toggle('bk-folded', active());
    row.classList.toggle('bk-unfolded', active() && Boolean(S.row1Open));
  }
  function render() {
    renderRow();
    const root = $('bk-root');
    if (!root) return;
    root.hidden = !active();
    // (Row 1's own lead, period and parts step aside while a books tab is open: js/admin-accounts.js frame().)
    if (window.AdminAccounts && AdminAccounts.frame) AdminAccounts.frame();
    if (!active()) { root.innerHTML = ''; return; }
    const body = PARTS[S.view] ? (S.partView === S.view ? PARTS[S.view].html(kit) : '') : S.view === 'home' ? homeHtml() : S.view === 'reports' ? reportsHtml() : S.view === 'setup' ? setupHtml() : '';
    // (#186: on a phone the lead waits behind «ⓘ» next to the open tab's name; on a computer it shows as before.)
    root.innerHTML = `<div class="bk-leadbox${S.leadOpen ? ' open' : ''}"><p class="bk-tabname"><b>${esc(t(`bk.tab.${S.view}`))}</b><button type="button" class="bk-info" data-bk-info aria-controls="bk-lead" aria-expanded="${Boolean(S.leadOpen)}" aria-label="${esc(t('bk.info'))}">ⓘ</button></p><p class="fin-lead bk-lead" id="bk-lead">${esc(t(`bk.lead.${S.view}`))}</p></div>${body}`;
    if (S.view === 'setup') liveOpening();
    if (PARTS[S.view] && PARTS[S.view].after && S.partView === S.view) PARTS[S.view].after(root, kit);
    loadPhotos(root);
  }

  // ==================== «خلاصة الفلوس» (acc-1) ====================
  function notStarted() {
    return `<div class="na-card bk-start"><h2 class="na-h2">${esc(t('bk.start.title'))}</h2><p class="muted">${esc(t('bk.start.text'))}</p>${can('books.setup') ? `<button class="btn btn-primary" type="button" data-books-go="setup">${esc(t('bk.start.go'))}</button>` : `<p class="na-note">${esc(t('bk.start.team'))}</p>`}</div>`;
  }
  const tile = (v, label, sub = '', cls = '') => `<div class="na-num ${cls}"><b>${v}</b><span>${esc(label)}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
  function homeHtml() {
    const h = S.home;
    if (!h) return '';
    if (!h.started) return notStarted();
    const m = h.money;
    const mo = h.month;
    const partner = (mo.partners || [])[0];
    const waitN = (h.waiting || []).filter((w) => w.status === 'due').length;
    const rv = h.review || { n: 0, amount: 0, requests: 0, requestsAmount: 0 };
    // (Stage 2: the box expenses waiting for review, and a request over the limit, as the picture's third tile.)
    const third = rv.n || rv.requests
      ? tile(money(rv.amount), t('bk.home.review'), esc([t('bk.home.reviewSub', { n: num(rv.n) }), rv.requests ? t('bk.home.reviewReq', { v: num(rv.requestsAmount) }) : ''].filter(Boolean).join(ar() ? '، ' : ' · ')), 'warn')
      : tile(num(waitN), t('bk.home.waiting'), esc(t('bk.home.waitingSub')), waitN ? 'warn' : '');
    const tiles = `<div class="na-nums bk-tiles">
      ${tile(money(m.total), t('bk.home.allMoney'), esc(m.boxes.length ? t('bk.home.inPlaces', { n: num(m.places.length), b: num(m.boxes.length) }) : t('bk.home.inPlacesOnly', { n: num(m.places.length) })))}
      ${tile(money(mo.net), t('bk.home.profit', { month: monthName(mo.from.slice(0, 7)) }), esc(t('bk.home.profitSub', { sales: num(mo.sales), each: num(partner ? partner.amount : 0) })), mo.net >= 0 ? 'good' : 'bad')}
      ${third}
      ${h.cheques && (h.cheques.countIn || h.cheques.countOut) ? tile(t('bk.home.chequesN', { n: num(h.cheques.n) }), t('bk.home.chequesDue'), esc(t('bk.home.chequesSub', { i: num(h.cheques.in), o: num(h.cheques.out) })), h.cheques.n ? 'warn' : '') : ''}
    </div>`;
    // (#187: a place below zero in red, with what it means.)
    const places = m.places.map((p) => (p.balance < -0.004 ? tile(money(p.balance), tr(p.name), esc(t('bk.home.negSub')), 'bad bk-neg') : tile(money(p.balance), tr(p.name), ''))).join('') + m.boxes.map((b) => `<div class="na-num box${b.almostOut ? ' warn' : ''}"><span class="na-tag blue">${esc(t('bk.home.box'))}</span>${b.almostOut ? ` <span class="na-tag amber">${esc(t('bk.box.almostOut'))}</span>` : ''}<b>${money(b.balance)}</b><span>${esc(b.name || '')}</span>${b.waitingN ? `<small>${esc(t('bk.home.boxWaiting', { v: num(b.waiting), n: num(b.waitingN) }))}</small>` : ''}</div>`).join('');
    const where = `<div class="na-card"><div class="ac-head"><h2 class="na-h2">${esc(t('bk.home.where'))}</h2><span class="muted small">${esc(t('bk.home.whereSub'))}</span></div>
      <div class="na-nums ac-places">${places}<div class="na-num bk-total"><b>${money(m.total)}</b><span>${esc(t('bk.home.total'))}</span>${m.boxes.length ? `<small>${esc(t('bk.home.boxesTotal', { v: money(m.boxesTotal) }))}</small>` : ''}</div></div></div>`;
    const rows = (h.waiting || []).map((w) => (w.kind === 'negative'
      ? `<div class="na-row bk-negrow" data-bk-neg="${esc(w.placeId)}"><span class="ac-ico red" aria-hidden="true">⚠</span><div><b>${esc(t('bk.wait.negative', { place: tr(w.name), v: money(w.balance) }))}</b><small>${esc(t(w.placeKind === 'bank' ? 'bk.wait.negativeBank' : 'bk.wait.negativeSub'))}</small></div><div class="na-acts"><button class="btn btn-sm btn-dark" type="button" data-bk-go='${esc(JSON.stringify({ tab: 'accounts', books: 'reports', account: w.code }))}'>${esc(t('bk.wait.negativeGo'))}</button></div></div>`
      : w.kind === 'boxRequest'
      ? `<div class="na-row" data-bk-wait="${esc(w.id)}"><span class="ac-ico amber" aria-hidden="true">✋</span><div><b>${esc(t('bk.wait.request', { name: w.name, v: money(w.amount) }))}</b><small>${esc(t('bk.wait.requestSub', { text: w.text, limit: num(w.limit), left: num(w.left) }))}</small></div><div class="na-acts"><button class="btn btn-sm btn-dark" type="button" data-bk-box-go="${esc(w.boxId)}">${esc(t('bk.wait.decide'))}</button></div></div>`
      : w.kind === 'boxReview'
      ? `<div class="na-row"><span class="ac-ico amber" aria-hidden="true">🧾</span><div><b>${esc(t('bk.wait.review', { n: num(w.n), v: money(w.amount) }))}</b><small>${esc(w.per.map((x) => `${x.name} ${num(x.n)}${x.closed ? ` (${t('bk.box.closedTag')})` : ''}`).join(ar() ? '، ' : ' · '))}</small></div><div class="na-acts"><button class="btn btn-sm btn-dark" type="button" data-bk-box-go="${esc((w.per[0] || {}).boxId || '')}">${esc(t('bk.wait.reviewGo'))}</button></div></div>`
      : w.kind === 'payroll'
      ? `<div class="na-row"><span class="ac-ico" aria-hidden="true">👥</span><div><b>${esc(w.status === 'approved' ? t('bk.wait.payrollPay', { month: monthName(w.month), n: num(w.paidFull), of: num(w.people) }) : t('bk.wait.payrollApprove', { month: monthName(w.month), n: num(w.people) }))}</b><small>${esc(w.status === 'approved' ? t('bk.wait.payrollLeft', { v: money(w.left) }) : t('bk.wait.payrollMgmt'))}</small></div><div class="na-acts"><button class="btn btn-sm" type="button" data-books-go="payroll">${esc(t(w.status === 'approved' ? 'bk.pr.pay' : 'bk.wait.open'))}</button></div></div>`
      : w.kind === 'cheque'
      ? `<div class="na-row"><span class="ac-ico ${w.dir === 'in' ? 'blue' : 'green'}" aria-hidden="true">🏦</span><div><b>${esc(t(w.dir === 'in' ? 'bk.wait.chequeIn' : 'bk.wait.chequeOut', { name: w.name, v: money(w.amount), d: longDay(w.dueDate) }))}</b><small>${esc([w.days < 0 ? t('bk.cq.late', { n: num(-w.days) }) : w.days === 0 ? t('bk.cq.today') : t(w.days === 1 ? 'bk.cq.tomorrow' : w.days === 2 ? 'bk.cq.in2' : 'bk.cq.inDays', { n: num(w.days) }), w.dir === 'in' ? t(w.status === 'held' ? 'bk.wait.chequeHeld' : 'bk.wait.chequeDeposited') : w.bank != null ? t(w.bank >= w.amount ? 'bk.cq.bankOk' : 'bk.cq.bankShort', { v: money(w.bank) }) : ''].filter(Boolean).join(ar() ? '، ' : ' · '))}</small></div><div class="na-acts"><button class="btn btn-sm" type="button" data-bk-cheque-go="${esc(w.id)}">${esc(t(w.dir === 'in' && w.status === 'held' ? 'bk.cq.do.deposited' : 'bk.wait.open'))}</button></div></div>`
      : w.kind === 'billGap' ? (window.AdminWarehouseIn && AdminWarehouseIn.booksRow ? AdminWarehouseIn.booksRow(w) : '') // wh: «المخزن» W-76, a bill's difference
      : w.kind === 'monthly' ? (w.status === 'due'
      ? `<div class="na-row" data-bk-wait="${esc(w.id)}"><span class="ac-ico amber" aria-hidden="true">↻</span><div><b>${esc(t('bk.wait.monthlyDue', { name: tr(w.name), month: monthName(w.month), v: money(w.amount) }))}</b><small>${esc(t(w.rough ? 'bk.wait.monthlyRough' : 'bk.wait.monthlySub', { day: shortDay(w.day) }))}</small></div><div class="na-acts"><button class="btn btn-sm btn-dark" type="button" data-bk-confirm="${esc(w.id)}">${esc(t('bk.wait.confirm'))}</button>${can('books.setup') ? `<button class="btn btn-sm" type="button" data-bk-skip="${esc(w.id)}">${esc(t('bk.wait.skip'))}</button>` : ''}</div></div>`
      : `<div class="na-row"><span class="ac-ico" aria-hidden="true">↻</span><div><b>${esc(t('bk.wait.monthlySoon', { name: tr(w.name), month: monthName(w.month), v: money(w.amount), day: shortDay(w.day) }))}</b><small>${esc(t('bk.wait.monthlySoonSub'))}</small></div><div class="na-acts"></div></div>`) : '')).join('');
    const waiting = `<div class="na-card"><h2 class="na-h2">${esc(t('bk.home.waitingTitle'))}</h2>${rows ? `<div class="na-list ac-list">${rows}</div>` : `<p class="muted">${esc(t('bk.home.nothing'))}</p>`}</div>`;
    const lines = `<div class="na-card"><div class="ac-head"><h2 class="na-h2">${esc(t('bk.home.monthLines', { month: monthName(mo.from.slice(0, 7)) }))}<small>${esc(t('bk.home.fromTo', { from: shortDay(mo.from), to: shortDay(mo.to) }))}</small></h2><button class="link-btn ac-link small" type="button" data-books-go="reports">${esc(t('bk.home.fullReports'))}</button></div>
      <table class="ac-st"><tbody>
        <tr><td>${esc(t('bk.st.revenue'))}</td><td>${num(mo.revenue)}</td></tr>
        <tr><td>${esc(t('bk.st.cost'))}</td><td class="neg">${num(-mo.costTotal, { brackets: true })}</td></tr>
        <tr class="t"><td>${esc(t('bk.st.gross'))}</td><td>${num(mo.gross)}</td></tr>
        <tr><td>${esc(mo.salaries ? t('bk.st.expensesSal', { v: num(mo.salaries) }) : t('bk.st.expenses'))}</td><td class="neg">${num(-mo.expenses, { brackets: true })}</td></tr>
        <tr class="big ${mo.net >= 0 ? 'g' : 'r'}"><td>${esc(t('bk.st.net'))}</td><td>${num(mo.net)}</td></tr>
        ${(mo.partners || []).map((p) => `<tr><td class="in">${esc(t('bk.st.partnerShare', { name: tr(p.name), pct: num(Math.round(p.share * 100)) }))}</td><td>${num(p.amount)}</td></tr>`).join('')}
      </tbody></table><p class="muted small bk-note">${esc(t('bk.home.opens'))}</p></div>`;
    const cards = [
      ['boxes', '🧰', 'bk.card.boxes', 'bk.card.boxesSub', t('bk.card.boxesEm', { n: num((h.counts || {}).boxes || 0), w: num((h.counts || {}).boxesWaiting || 0) })],
      ['receipts', '🧾', 'bk.card.receipts', 'bk.card.receiptsSub', t('bk.card.receiptsEm', { month: monthName(mo.from.slice(0, 7)), i: num(((h.counts || {}).receipts || {}).in || 0), o: num(((h.counts || {}).receipts || {}).out || 0) })],
      ['cheques', '🏦', 'bk.card.cheques', 'bk.card.chequesSub', t('bk.card.chequesEm', { i: num((h.cheques || {}).countIn || 0), o: num((h.cheques || {}).countOut || 0) })],
      ...(can('payroll') ? [['payroll', '👥', 'bk.card.payroll', 'bk.card.payrollSub', null]] : []),
      ...(can('books.setup') ? [['partners', '🤝', 'bk.card.partners', 'bk.card.partnersSub', null]] : []),
      ['reports', '📊', 'bk.card.reports', 'bk.card.reportsSub', h.balanced ? t('bk.card.balanced') : t('bk.card.notBalanced')],
      ...(can('books.setup') ? [['setup', '⚙️', 'bk.card.setup', 'bk.card.setupSub', null]] : []),
    ].map(([v, ico, k, sub, em]) => `<button type="button" class="bk-card" data-books-go="${v}"><b><span aria-hidden="true">${ico}</span> ${esc(t(k))}</b><span>${esc(t(sub))}</span><em>${em ? esc(em) : mgmtTag()}</em></button>`).join('')
      + `<button type="button" class="bk-card dash" data-books-row1="expenses"><b><span aria-hidden="true">💸</span> ${esc(t('bk.card.expenses'))}</b><span>${esc(t('bk.card.expensesSub'))}</span><em>${esc(t('bk.card.expensesEm'))}</em></button>`;
    return `${tiles}${where}<div class="ac-grid2 wide">${waiting}${lines}</div><h2 class="na-h2">${esc(t('bk.home.parts'))}</h2><div class="ac-menu">${cards}</div>`;
  }

  // ==================== «التقارير» (acc-7) ====================
  const chip = (attr, v, label, on) => `<button type="button" class="na-chip${on ? ' on' : ''}" ${attr}="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
  function reportsHtml() {
    const r = S.rep;
    const tools = `<div class="na-toolbar bk-tools"><div class="na-chips" role="group" aria-label="${esc(t('bk.rep.which'))}">${REPORTS.map((k) => chip('data-bk-report', k, t(`bk.rep.${k}`), S.report === k)).join('')}</div>
      <div class="ac-acts bk-acts"><button class="btn" type="button" data-bk-print>${esc(t('bk.rep.print'))}</button><button class="btn btn-dark" type="button" data-bk-excel>${esc(t('bk.rep.excel'))}</button></div></div>
      <div class="na-toolbar bk-tools"><div class="na-chips" role="group" aria-label="${esc(t('bk.rep.period'))}">${PERIODS.map((k) => chip('data-bk-period', k, t(`bk.per.${k}`), S.period === k)).join('')}</div>
      ${S.period === 'custom' ? `<div class="bk-custom"><label><span>${esc(t('bk.per.from'))}</span> <input type="date" id="bk-from" value="${esc(S.from)}"></label><label><span>${esc(t('bk.per.to'))}</span> <input type="date" id="bk-to" value="${esc(S.to)}"></label></div>` : ''}</div>`;
    if (!r) return tools;
    if (!r.started) return `${tools}${notStarted()}`;
    let main = '';
    if (r.kind === 'income') main = incomeHtml(r.report, r);
    else if (r.kind === 'balance') main = balanceHtml(r.report, r);
    else if (r.kind === 'trial') main = trialHtml(r.report, r, false);
    else main = trialHtml(r.report, r, true);
    const drill = S.lines ? drillHtml(S.lines) : '';
    return `${tools}<p class="muted small bk-why">${esc(t('bk.rep.twoViews'))}</p><div class="${drill ? 'ac-grid2' : ''} bk-rep">${main}${drill}</div>`;
  }
  const rangeWords = (r) => (r.from ? t('bk.rep.fromTo', { from: longDay(r.from), to: longDay(r.to) }) : t('bk.rep.until', { to: longDay(r.to) }));
  const accRow = (code, name, v, { cls = 'in', neg = false } = {}) => `<tr class="${S.account === code ? 'on' : ''}"><td class="${cls}"><button type="button" class="bk-lnk" data-bk-acc="${esc(code)}">${esc(tr(name))}</button></td><td class="${neg && v ? 'neg' : ''}">${num(neg ? -v : v, { brackets: neg })}</td></tr>`;
  function incomeHtml(x, r) {
    return `<div class="na-card"><h2 class="na-h2">${esc(t('bk.rep.income'))}<small>${esc(rangeWords(r))} · ${esc(t('bk.rep.egp'))}</small></h2><table class="ac-st"><tbody>
      <tr class="h"><td>${esc(t('bk.st.revenue'))}</td><td></td></tr>
      ${x.income.map((l) => accRow(l.code, l.name, l.amount)).join('') || `<tr><td class="in muted">${esc(t('bk.st.none'))}</td><td></td></tr>`}
      <tr class="t"><td>${esc(t('bk.st.revenueTotal'))}</td><td>${num(x.revenue)}</td></tr>
      <tr class="h"><td>${esc(t('bk.st.costOfSales'))}</td><td></td></tr>
      ${x.cost.map((l) => accRow(l.code, l.name, l.amount, { neg: true })).join('') || `<tr><td class="in muted">${esc(t('bk.st.none'))}</td><td></td></tr>`}
      <tr class="t"><td>${esc(t('bk.st.gross'))}</td><td>${num(x.gross)}</td></tr>
      <tr class="h"><td>${esc(t('bk.st.expenses'))}</td><td></td></tr>
      ${x.expense.map((l) => accRow(l.code, l.name, l.amount, { neg: true })).join('') || `<tr><td class="in muted">${esc(t('bk.st.none'))}</td><td></td></tr>`}
      <tr class="t"><td>${esc(t('bk.st.expensesTotal'))}</td><td class="neg">${num(-x.expenses, { brackets: true })}</td></tr>
      <tr class="big ${x.net >= 0 ? 'g' : 'r'}"><td>${esc(t('bk.st.net'))}</td><td>${num(x.net)}</td></tr>
      ${x.partners.map((p) => `<tr><td class="in">${esc(t('bk.st.partnerShare', { name: tr(p.name), pct: num(Math.round(p.share * 100)) }))}</td><td>${num(p.amount)}</td></tr>`).join('')}
    </tbody></table></div>`;
  }
  function balanceHtml(x, r) {
    // (D-73: a group (1300 «المخزون») with its total, its kinds' accounts under it, a step further in.)
    const sec = (title, rows, total) => `<tr class="h"><td>${esc(title)}</td><td></td></tr>${rows.map((l) => accRow(l.code, l.name, l.amount, { cls: l.group ? 'in bk-grp' : l.parent ? 'in bk-sub' : 'in' })).join('') || `<tr><td class="in muted">${esc(t('bk.st.none'))}</td><td></td></tr>`}<tr class="t"><td>${esc(t('bk.st.total'))}</td><td>${num(total)}</td></tr>`;
    return `<div class="na-card"><h2 class="na-h2">${esc(t('bk.rep.balance'))}<small>${esc(t('bk.rep.onDay', { d: longDay(r.to) }))} · ${esc(t('bk.rep.egp'))}</small></h2><table class="ac-st"><tbody>
      ${sec(t('bk.bs.have'), x.assets, x.totalAssets)}
      ${sec(t('bk.bs.owe'), x.liabilities, x.totalLiabilities)}
      <tr class="h"><td>${esc(t('bk.bs.equity'))}</td><td></td></tr>
      ${x.equity.map((l) => accRow(l.code, l.name, l.amount)).join('')}
      <tr><td class="in">${esc(t('bk.bs.profit'))}</td><td>${num(x.profit)}</td></tr>
      <tr class="t"><td>${esc(t('bk.st.total'))}</td><td>${num(x.totalEquity)}</td></tr>
      <tr class="big"><td>${esc(t('bk.bs.oweAndEquity'))}</td><td>${num(round2(x.totalLiabilities + x.totalEquity))}${x.balanced ? ' ✓' : ''}</td></tr>
    </tbody></table></div>`;
  }
  /** The trial balance, or the general ledger's list of accounts (each opens to its lines). */
  function trialHtml(x, r, asLedger) {
    // #193: on a phone each account is a card (the bk-cards rules): its code and name, then each amount with its label, so
    // the closing balances (the point of the report) are never off the screen. A computer keeps the table.
    const L = (k) => `data-l="${esc(t(k))}"`;
    const cell = (k, v, cls = 'c-half') => `<td class="n ${cls}" ${L(k)}>${v}</td>`;
    const rows = x.rows.map((l) => `<tr class="${S.account === l.code ? 'on' : ''}${l.parent ? ' bk-sub' : ''}"><td class="bk-code c-in">${esc(boxNum(l.code))}</td><td class="c-head"><button type="button" class="bk-lnk" data-bk-acc="${esc(l.code)}">${esc(tr(l.name))}</button></td>${asLedger ? cell('bk.tb.opening', num(l.opening), 'c-sm') : ''}${cell('bk.tb.debit', num(l.debit), 'c-sm')}${cell('bk.tb.credit', num(l.credit), 'c-sm')}${l.closingDebit ? cell('bk.tb.closeDebit', num(l.closingDebit)) : '<td class="n none"></td>'}${l.closingCredit ? cell('bk.tb.closeCredit', num(l.closingCredit)) : '<td class="n none"></td>'}</tr>`).join('');
    const head = `<tr><th>${esc(t('bk.tb.code'))}</th><th>${esc(t('bk.tb.account'))}</th>${asLedger ? `<th class="n">${esc(t('bk.tb.opening'))}</th>` : ''}<th class="n">${esc(t('bk.tb.debit'))}</th><th class="n">${esc(t('bk.tb.credit'))}</th><th class="n">${esc(t('bk.tb.closeDebit'))}</th><th class="n">${esc(t('bk.tb.closeCredit'))}</th></tr>`;
    const foot = `<tr><td class="none"></td><td class="c-head">${esc(t('bk.st.total'))}</td>${asLedger ? '<td class="none"></td>' : ''}${cell('bk.tb.debit', num(x.debit), 'c-sm')}${cell('bk.tb.credit', num(x.credit), 'c-sm')}${cell('bk.tb.closeDebit', num(x.closingDebit))}${cell('bk.tb.closeCredit', num(x.closingCredit))}</tr>`;
    return `<div class="na-card"><h2 class="na-h2">${esc(t(asLedger ? 'bk.rep.ledger' : 'bk.rep.trial'))}<small>${esc(rangeWords(r))} · ${esc(t('bk.rep.egp'))}</small></h2>${asLedger ? `<p class="muted small">${esc(t('bk.rep.ledgerHint'))}</p>` : ''}
      <div class="bk-scroll"><table class="fin-table bk-tb bk-cards"><thead>${head}</thead><tbody>${rows}</tbody><tfoot>${foot}</tfoot></table></div>
      <p class="ac-balance ${x.balanced ? '' : 'bad'}">${esc(x.balanced ? t('bk.tb.balanced', { v: money(x.debit) }) : t('bk.tb.notBalanced', { v: money(round2(x.debit - x.credit)) }))}</p></div>`;
  }
  /** #320: an order or receipt number («POD-1006», «IN-00001», «ص-٠٠٠٠٢») kept on one line in escaped text. */
  const whole = (html) => String(html).replace(/([A-Za-z\u0600-\u06FF]{1,4}-[0-9\u0660-\u0669]+)/g, '<span class="bk-nobr">$1</span>');
  /** One account's lines: report → account → n lines → the record. */
  function drillHtml(g) {
    const kindWord = (s) => (s && s.kind ? t(`bk.src.${s.kind}`) : '');
    const rows = g.lines.map((l) => {
      const src = l.src || {};
      // (#189: a receipt's number as people read it: «ص-٠٠٠٠٢» / "OUT-00002"; one that rides with an order's line after it.)
      const label = [kindWord(src), /^[سص]-\d+$/.test(src.label || '') ? shownNo(src.label) : src.label, src.receiptNo && src.label !== src.receiptNo ? `· ${shownNo(src.receiptNo)}` : ''].filter(Boolean).join(' ');
      const open = src.go ? `<button type="button" class="ac-link bk-src" data-bk-go='${esc(JSON.stringify(src.go))}'>${whole(esc(label || t('bk.src.open')))}</button>` : whole(esc(label));
      const flag = l.flag ? ` <span class="na-tag amber">${esc(t(`bk.flag.${l.flag}`))}</span>` : '';
      return `<tr><td>${esc(shortDay(l.date))} · <bdi dir="auto">${whole(esc(tr(l.memo)))}</bdi>${l.party || l.name ? ` <small class="muted">${esc(l.name || '')}</small>` : ''}${l.account ? ` <small class="muted">${esc(boxNum(l.account))}</small>` : ''}${flag}</td><td>${open}</td><td class="n">${l.debit ? num(l.debit) : `(${num(l.credit)})`}</td><td class="n muted">${num(l.balance)}</td></tr>`;
    }).join('');
    const rep = t(`bk.rep.${S.report}`);
    return `<div class="na-card bk-drill"><div class="ac-head"><h2 class="na-h2">${esc(tr(g.account.name))} <small>${esc(boxNum(g.account.code))}</small></h2><button class="btn btn-sm" type="button" data-bk-acc-close>${esc(t('bk.drill.close'))}</button></div>
      <div class="ac-drill"><span class="s">${esc(rep)}</span><span class="arrow">${ar() ? '←' : '→'}</span><span class="s">${esc(tr(g.account.name))}</span><span class="arrow">${ar() ? '←' : '→'}</span><span class="s">${esc(POD.plural('bk.drill.n', g.lines.length))}</span><span class="arrow">${ar() ? '←' : '→'}</span><span class="s">${esc(t('bk.drill.record'))}</span></div>
      <table class="entry"><thead><tr><th>${esc(t('bk.drill.what'))}</th><th>${esc(t('bk.drill.from'))}</th><th class="n">${esc(t('bk.drill.amount'))}</th><th class="n">${esc(t('bk.drill.balance'))}</th></tr></thead>
      <tbody><tr><td colspan="3" class="muted">${esc(t('bk.drill.opening'))}</td><td class="n muted">${num(g.opening)}</td></tr>${rows || `<tr><td colspan="4" class="muted">${esc(t('bk.drill.none'))}</td></tr>`}</tbody>
      <tfoot><tr><td colspan="3">${esc(t('bk.drill.closing'))}</td><td class="n">${num(g.closing)}</td></tr></tfoot></table></div>`;
  }

  // ==================== «إعداد الدفاتر» (acc-8) ====================
  /** The opening form from what is saved: places, owed to us, parties, capital. */
  function formFrom(s) {
    const lines = (s.opening && s.opening.lines) || [];
    const places = {};
    for (const p of s.places) { const l = lines.find((x) => x.account === p.code && x.side === 'debit'); places[p.id] = l ? String(l.amount) : ''; }
    const owed = lines.filter((l) => l.account === '1350').map((l) => ({ name: l.name || '', amount: String(l.amount) }));
    const boxesF = {};
    for (const b of s.boxes || []) { const l = lines.find((x) => x.account === b.code && x.side === 'debit'); boxesF[b.id] = l ? String(l.amount) : ''; }
    const parties = {};
    for (const p of s.parties) { const l = lines.find((x) => x.party === p.id); parties[p.id] = l ? String(l.amount) : ''; }
    const capital = {};
    for (const p of s.partners) { const l = lines.find((x) => x.account === p.capital); capital[p.id] = l ? String(l.amount) : ''; }
    const machines = (s.machines || []).map((m) => ({ id: m.id, name: m.name, cost: String(m.cost), years: String(Math.round((m.lifeMonths / 12) * 100) / 100), spent: m.spent ? String(m.spent) : '', sold: m.sold }));
    return { startDate: s.startDate || todayOf(), places, boxes: boxesF, owed: owed.length ? owed : [{ name: '', amount: '' }], parties, capital, machines };
  }
  const amountBox = (key, value, label, hint = '', { ro = false } = {}) => `<label class="ac-f"><span>${esc(label)}</span><span class="ac-in${ro ? ' ro' : ''}"><input type="text" inputmode="decimal" autocomplete="off" dir="ltr" data-bk-open="${esc(key)}" value="${esc(boxNum(value))}"${ro ? ' readonly tabindex="-1"' : ''} aria-label="${esc(label)}"><span class="u">${esc(t('bk.egp'))}</span></span>${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</label>`;
  /** Stage 5: the machines owned on the start day (acc-8): cost, life, spread before the start, value then. */
  const machVal = (m) => { const c = amountOf(m.cost || '') || 0; const sp = amountOf(m.spent || '') || 0; return round2(c - sp); };
  function machinesHtml(f) {
    const ms = f.machines || [];
    const tot = ms.reduce((n, m) => ({ cost: n.cost + (amountOf(m.cost || '') || 0), spent: n.spent + (amountOf(m.spent || '') || 0) }), { cost: 0, spent: 0 });
    const inp = (i, k, v, label, extra = '') => `<input type="text" ${k === 'name' ? 'dir="auto" maxlength="80"' : 'inputmode="decimal" dir="ltr"'} data-bk-mach="${i}|${k}" value="${esc(k === 'name' ? v : boxNum(v))}" aria-label="${esc(label)}"${extra}>`;
    const L = (key) => ` data-l="${esc(t(key))}"`;
    const rows = ms.map((m, i) => `<tr><td class="c-full"${L('bk.pa.col.name')}>${inp(i, 'name', m.name, t('bk.pa.col.name'))}</td><td class="n c-half"${L('bk.pa.col.cost')}>${inp(i, 'cost', m.cost, t('bk.pa.col.cost'))}</td><td class="c-half"${L('bk.pa.lifeYears')}>${inp(i, 'years', m.years, t('bk.pa.lifeYears'))}</td><td class="n c-half"${L('bk.op.machSpent')}>${inp(i, 'spent', m.spent, t('bk.op.machSpent'))}</td><td class="n c-half"${L('bk.op.machValue')} data-bk-mach-val="${i}">${num(machVal(m))}</td></tr>`).join('');
    return `<div class="ac-sec"><h3>${esc(t('bk.pa.machines'))} <small>${esc(t('bk.op.machSub'))}</small></h3>
      <div class="bk-scroll"><table class="entry bk-mach bk-cards"><thead><tr><th>${esc(t('bk.pa.col.name'))}</th><th class="n">${esc(t('bk.pa.col.cost'))}</th><th>${esc(t('bk.pa.lifeYears'))}</th><th class="n">${esc(t('bk.op.machSpent'))}</th><th class="n">${esc(t('bk.op.machValue'))}</th></tr></thead>
      <tbody>${rows}<tr><td class="c-full"><button class="link-btn ac-link" type="button" data-bk-mach-add>${esc(t('bk.op.machAdd'))}</button></td><td class="n c-half"${L('bk.pa.col.cost')}><b id="bk-mach-cost">${num(round2(tot.cost))}</b></td><td></td><td class="n c-half"${L('bk.op.machSpent')}><b id="bk-mach-spent">${tot.spent ? `(${num(round2(tot.spent))})` : '—'}</b></td><td class="n c-half"${L('bk.op.machValue')}><b id="bk-mach-value">${num(round2(tot.cost - tot.spent))}</b></td></tr></tbody></table></div></div>`;
  }
  /** Stage 5: «قفل السنة» (D-53): a year that ended, its months closed, the year before it closed. */
  function yearCloseHtml(s) {
    if (!s.startDate) return '';
    const closed = s.yearClosed || [];
    const years = [];
    for (let y = Number(s.startDate.slice(0, 4)); y < Number(s.today.slice(0, 4)); y++) if (!closed.includes(String(y))) years.push(String(y));
    const next = years[0];
    const ready = next && s.closedThrough && s.closedThrough >= `${next}-12`;
    return `<div class="na-card bk-year"><h2 class="na-h2">${esc(t('bk.yc.title'))}<small>${esc(closed.length ? t('bk.yc.closed', { y: closed.map(num).join('، ') }) : t('bk.yc.none'))}</small></h2>
      <p class="muted small">${esc(t('bk.yc.sub'))}</p>
      <div class="ac-acts">${next ? `<button class="btn" type="button" data-bk-yc="${next}"${ready ? '' : ' disabled'}>${esc(t('bk.yc.close', { y: num(next) }))}</button>${ready ? '' : `<small class="muted">${esc(t('bk.yc.needLock', { y: num(next) }))}</small>`}` : `<small class="muted">${esc(t('bk.yc.nothing'))}</small>`}
      ${closed.length ? `<button class="link-btn ac-link" type="button" data-bk-yc-open="${closed[closed.length - 1]}">${esc(t('bk.yc.open', { y: num(closed[closed.length - 1]) }))}</button>` : ''}</div></div>`;
  }
  /** Stage 5: «ابدأ الدفاتر من جديد» (acc-8, the red zone; plan §9; D-54). The button stays off until the word is typed. */
  const START_WORDS = ['ابدأ من جديد', 'start again'];
  const wordTyped = (v) => START_WORDS.includes(String(v || '').replace(/\s+/g, ' ').trim().toLowerCase());
  function startAgainHtml() {
    const li = (keys) => `<ul>${keys.map((k) => `<li>${esc(t(`bk.re.${k}`))}</li>`).join('')}</ul>`;
    return `<div class="na-card ac-danger bk-restart"><div class="ac-head"><h2 class="na-h2">⚠ ${esc(t('bk.re.title'))} ${mgmtTag()}</h2><span class="muted small">${esc(t('bk.re.sub'))}</span></div>
      <div class="ac-grid3 bk-wipes"><div class="ac-wipe bad"><h3>${esc(t('bk.re.aTitle'))}</h3>${li(['a1', 'a2', 'a3', 'a4', 'a5', 'a6'])}</div><div class="ac-wipe bad"><h3>${esc(t('bk.re.bTitle'))}</h3>${li(['b1', 'b2', 'b3', 'b4'])}</div><div class="ac-wipe ok"><h3>${esc(t('bk.re.keepTitle'))}</h3>${li(['k1', 'k2', 'k3', 'k4', 'k5'])}</div></div>
      <div class="ac-grid3 bk-restart-go"><label class="ac-f"><span>${esc(t('bk.re.from'))}</span><input type="date" id="bk-re-date" value="${esc(S.restartDate || '')}"><span class="hint">${esc(t('bk.re.fromHint'))}</span></label>
        <ol class="ac-steps"><li><i class="ok">✓</i><span>${esc(t('bk.re.step1'))}<br><small class="muted">${esc(t('bk.re.step1Sub'))}</small></span></li><li><i>${esc(num(2))}</i><span>${esc(t('bk.re.step2'))}</span></li></ol>
        <div><label class="ac-f"><span class="sr-only">${esc(t('bk.re.word'))}</span><input type="text" dir="auto" id="bk-re-word" autocomplete="off" placeholder="${esc(t('bk.re.wordPh'))}" aria-label="${esc(t('bk.re.word'))}" value="${esc(S.restartWord || '')}"></label>
        <button class="btn btn-red btn-block" type="button" data-bk-restart${wordTyped(S.restartWord) ? '' : ' disabled'}>${esc(t('bk.re.go'))}</button></div></div>
      <p class="muted small">${esc(t('bk.re.foot'))}</p></div>`;
  }
  function setupHtml() {
    const s = S.setup;
    const f = S.form;
    if (!s || !f) return '';
    const autoRows = Object.entries(s.auto || {}).map(([code, v]) => {
      const a = (s.accounts || []).find((x) => x.code === code);
      return amountBox(`auto-${code}`, String(Math.abs(v)), tr(a ? a.name : code), t(code.startsWith('13') && code !== '1320' ? 'bk.op.autoStock' : 'bk.op.autoCustomers'), { ro: true });
    }).join('');
    const partiesShown = s.parties.filter((p) => f.parties[p.id] !== '' || S.showAllParties);
    const opening = `<div class="na-card bk-opening"><div class="ac-head"><h2 class="na-h2">${esc(t('bk.op.title'))}<small>${esc(t('bk.op.sub'))}</small></h2>
        <label class="ac-f bk-startday"><span>${esc(t('bk.op.startDay'))}</span><input type="date" id="bk-start" value="${esc(f.startDate)}"></label></div>
      ${s.startDate ? `<p class="na-note">${esc(t(s.opening.byName ? 'bk.op.saved' : 'bk.op.savedNoName', { d: longDay(s.startDate), who: whoName(s.opening.byName) }))}</p>` : ''}
      <div class="ac-sec bk-first"><h3>${esc(t('bk.op.money'))} <small>${esc(t('bk.op.moneySub'))}</small></h3>
        <div class="ac-fgrid">${s.places.map((p) => amountBox(`place-${p.id}`, f.places[p.id], tr(p.name))).join('')}${(s.boxes || []).map((b) => amountBox(`box-${b.id}`, f.boxes[b.id], t('bk.op.box', { name: b.name }))).join('')}</div></div>
      ${machinesHtml(f)}
      <div class="ac-sec"><h3>${esc(t('bk.op.rest'))}</h3>
        <div class="ac-fgrid two">${autoRows}
        ${f.owed.map((x, i) => `<div class="bk-owed"><label class="ac-f"><span>${esc(t('bk.op.owedName'))}</span><input type="text" dir="auto" maxlength="80" data-bk-owed-name="${i}" value="${esc(x.name)}"></label>${amountBox(`owed-${i}`, x.amount, t('bk.op.owedToUs'))}</div>`).join('')}
        </div><button class="link-btn ac-link" type="button" data-bk-owed-add>${esc(t('bk.op.owedAdd'))}</button></div>
      <div class="ac-sec"><h3>${esc(t('bk.op.parties'))} <small id="bk-parties-sum"></small></h3>
        <div class="ac-fgrid two">${partiesShown.map((p) => amountBox(`party-${p.id}`, f.parties[p.id], p.name, t(p.kind === 'house' ? 'bk.op.house' : 'bk.op.supplier'))).join('')}</div>
        ${s.parties.length > partiesShown.length ? `<button class="link-btn ac-link" type="button" data-bk-parties-all>${esc(t('bk.op.partiesAll', { n: num(s.parties.length) }))}</button>` : ''}</div>
      <div class="ac-sec"><h3>${esc(t('bk.op.capital'))} <small>${esc(t('bk.op.capitalSub'))}</small></h3>
        <div class="ac-fgrid two">${s.partners.map((p) => amountBox(`capital-${p.id}`, f.capital[p.id], tr(p.name))).join('')}</div></div>
      <p class="ac-balance" id="bk-balance" role="status"></p>
      <div class="ac-acts bk-save"><button class="btn" type="button" data-bk-open-cancel>${esc(t('bk.cancel'))}</button><button class="btn btn-primary" type="button" data-bk-open-save>${esc(t('bk.op.save'))}</button></div></div>`;
    const limit = `<div class="na-card"><h2 class="na-h2">${esc(t('bk.lim.title'))}</h2>
      <label class="ac-f"><span>${esc(t('bk.lim.label'))}</span><span class="ac-in"><input type="text" inputmode="decimal" dir="ltr" id="bk-limit" value="${esc(boxNum(s.payLimit))}"><span class="u">${esc(t('bk.egp'))}</span></span><span class="hint">${esc(t('bk.lim.hint'))}</span></label>
      <div class="ac-acts bk-save"><button class="btn" type="button" data-bk-limit-save>${esc(t('bk.save'))}</button></div></div>`;
    const cats = s.categories.filter((c) => !c.archived);
    const placeName = (id) => { const p = s.places.find((x) => x.id === id); return p ? tr(p.name) : ''; };
    const monthly = cats.filter((c) => c.monthly);
    const catsCard = `<div class="na-card"><div class="ac-head"><h2 class="na-h2">${esc(t('bk.cat.title'))}</h2><span class="muted small">${esc(t('bk.cat.rename'))}</span></div>
      <div class="ac-cats">${cats.map((c) => `<button type="button" class="ac-cat${c.monthly ? ' rep' : ''}" data-bk-cat="${esc(c.id)}">${esc(tr(c.name))}${c.monthly ? ' ↻' : ''}<i aria-hidden="true">✎</i></button>`).join('')}<button type="button" class="ac-cat add" data-bk-cat-add>${esc(t('bk.cat.add'))}</button></div>
      <div class="ac-sec"><h3>${esc(t('bk.mon.title'))} <small>${esc(t('bk.mon.sub'))}</small></h3>
        <table class="entry"><tbody>${monthly.map((c) => `<tr><td>${esc(tr(c.name))}</td><td>${esc(t('bk.mon.day', { d: num(c.monthly.day) }))}</td><td class="n">${c.monthly.rough ? `${esc(t('bk.mon.about', { v: num(c.monthly.amount) }))}<br><small class="muted">${esc(t('bk.mon.roughSub'))}</small>` : num(c.monthly.amount)}${c.monthly.placeId ? `<br><small class="muted">${esc(placeName(c.monthly.placeId))}</small>` : ''}</td><td class="n"><button class="btn btn-sm" type="button" data-bk-mon="${esc(c.id)}">${esc(t('bk.edit'))}</button></td></tr>`).join('')}
        <tr><td colspan="4"><button class="link-btn ac-link" type="button" data-bk-mon-add>${esc(t('bk.mon.add'))}</button></td></tr></tbody></table></div></div>`;
    const months = closableMonths(s.today);
    const lock = `<div class="na-card"><h2 class="na-h2">${esc(t('bk.lock.title'))}<small>${esc(s.closedThrough ? t('bk.lock.now', { m: monthName(s.closedThrough) }) : t('bk.lock.none'))}</small></h2>
      <p class="muted small">${esc(t('bk.lock.sub'))}</p>
      <div class="ac-acts"><label class="ac-f"><span>${esc(t('bk.lock.upTo'))}</span><select id="bk-lock-month">${months.map((m) => `<option value="${m}"${m === s.closedThrough ? ' selected' : ''}>${esc(monthName(m))}</option>`).join('')}</select></label>
      <button class="btn" type="button" data-bk-lock>${esc(t('bk.lock.close'))}</button>${s.closedThrough ? `<button class="btn" type="button" data-bk-unlock>${esc(t('bk.lock.open'))}</button>` : ''}</div></div>`;
    const manual = manualHtml(s);
    return `<div class="ac-grid2 wide bk-setup">${opening}<div>${limit}${catsCard}${lock}${yearCloseHtml(s)}</div></div>${manual}${startAgainHtml()}`;
  }
  function manualHtml(s) {
    const m = S.manual || (S.manual = { date: s.today, memo: '', lines: [{ account: '', debit: '', credit: '' }, { account: '', debit: '', credit: '' }] });
    const opts = (sel) => `<option value="">${esc(t('bk.man.pick'))}</option>${s.accounts.filter((a) => !a.archived && !a.group).map((a) => `<option value="${esc(a.code)}"${a.code === sel ? ' selected' : ''}>${esc(boxNum(a.code))} · ${esc(tr(a.name))}</option>`).join('')}`;
    const sums = manualSums(m.lines);
    const list = (s.manual || []).map((x) => `<tr><td>${esc(shortDay(x.date))}</td><td><bdi dir="auto">${esc(x.memo)}</bdi><br><small class="muted">${esc(whoName(x.byName))}</small></td><td class="n">${num(x.lines.reduce((n, l) => n + (l.debit || 0), 0))}</td><td class="n"><button class="btn btn-sm" type="button" data-bk-man-void="${esc(x.id)}">${esc(t('bk.man.void'))}</button></td></tr>`).join('');
    return `<div class="na-card bk-manual"><h2 class="na-h2">${esc(t('bk.man.title'))} ${mgmtTag()}<small>${esc(t('bk.man.sub'))}</small></h2>
      <div class="ac-fgrid two"><label class="ac-f"><span>${esc(t('bk.man.date'))}</span><input type="date" id="bk-man-date" value="${esc(m.date)}"></label><label class="ac-f"><span>${esc(t('bk.man.memo'))}</span><input type="text" dir="auto" maxlength="200" id="bk-man-memo" value="${esc(m.memo)}"></label></div>
      <div class="bk-scroll"><table class="entry bk-man-lines bk-cards"><thead><tr><th>${esc(t('bk.tb.account'))}</th><th class="n">${esc(t('bk.tb.debit'))}</th><th class="n">${esc(t('bk.tb.credit'))}</th></tr></thead><tbody>
      ${m.lines.map((l, i) => `<tr><td class="c-full"><select data-bk-man-acc="${i}" aria-label="${esc(t('bk.tb.account'))}">${opts(l.account)}</select></td><td class="n c-half" data-l="${esc(t('bk.tb.debit'))}"><input type="text" inputmode="decimal" dir="ltr" data-bk-man-d="${i}" value="${esc(boxNum(l.debit))}" aria-label="${esc(t('bk.tb.debit'))}"></td><td class="n c-half" data-l="${esc(t('bk.tb.credit'))}"><input type="text" inputmode="decimal" dir="ltr" data-bk-man-c="${i}" value="${esc(boxNum(l.credit))}" aria-label="${esc(t('bk.tb.credit'))}"></td></tr>`).join('')}
      </tbody></table></div>
      <div class="ac-acts"><button class="link-btn ac-link" type="button" data-bk-man-add>${esc(t('bk.man.addLine'))}</button><span class="muted small" id="bk-man-sum">${esc(sums.balanced ? t('bk.man.balanced', { v: num(sums.debit) }) : t('bk.man.diff', { v: num(sums.diff) }))}</span><button class="btn btn-primary" type="button" data-bk-man-save>${esc(t('bk.man.save'))}</button></div>
      ${list ? `<div class="ac-sec"><h3>${esc(t('bk.man.list'))}</h3><table class="entry"><tbody>${list}</tbody></table></div>` : ''}</div>`;
  }
  /** The opening's balance line, redrawn as people type. */
  function liveOpening() {
    const el = $('bk-balance');
    if (!el || !S.form || !S.setup) return;
    const x = openingSums(S.form, S.setup.auto || {});
    el.classList.toggle('bad', !x.balanced);
    el.textContent = x.bad ? t('bk.op.badAmount') : x.balanced ? t('bk.op.balanced', { have: num(x.have), owe: num(x.owe), cap: num(x.capital) }) : t('bk.op.notBalanced', { have: num(x.have), owe: num(x.owe), cap: num(x.capital), diff: num(x.diff) });
    const ps = $('bk-parties-sum');
    if (ps) ps.textContent = x.owe ? t('bk.op.partiesSum', { v: num(x.owe - Object.values(S.setup.auto || {}).filter((v) => v < 0).reduce((n, v) => n - v, 0)) }) : '';
  }
  async function saveOpening() {
    const f = S.form;
    const x = openingSums(f, S.setup.auto || {});
    if (!isDay(f.startDate)) return void H.toast(t('bk.op.needDay'), 'error');
    if (!x.balanced) return void H.toast(x.bad ? t('bk.op.badAmount') : t('bk.op.notBalancedShort', { diff: num(x.diff) }), 'error');
    const body = {
      startDate: f.startDate,
      places: Object.fromEntries(Object.entries(f.places).map(([k, v]) => [k, v === '' ? 0 : amountOf(v)])),
      boxes: Object.fromEntries(Object.entries(f.boxes || {}).map(([k, v]) => [k, v === '' ? 0 : amountOf(v)])),
      owedToUs: f.owed.filter((o) => o.amount !== '').map((o) => ({ name: o.name, amount: amountOf(o.amount) })),
      parties: Object.fromEntries(Object.entries(f.parties).filter(([, v]) => v !== '').map(([k, v]) => [k, amountOf(v)])),
      capital: Object.fromEntries(Object.entries(f.capital).map(([k, v]) => [k, v === '' ? 0 : amountOf(v)])),
      machines: (f.machines || []).filter((m) => m.name.trim() || m.cost !== '').map((m) => ({ ...(m.id ? { id: m.id } : {}), name: m.name, cost: amountOf(m.cost), lifeMonths: Math.round((amountOf(m.years) || 0) * 12), spent: m.spent === '' ? 0 : amountOf(m.spent) })),
    };
    await send('/api/admin/books/opening', 'PUT', body, t('bk.op.savedToast'));
    S.form = null;
  }

  /** «ابدأ الدفاتر من جديد»: the server makes the backup first, then wipes; the opening opens empty after. */
  async function startAgain() {
    if (!wordTyped(S.restartWord)) return;
    const btn = document.querySelector('#bk-root [data-bk-restart]');
    if (btn) { btn.disabled = true; btn.textContent = t('bk.re.working'); }
    const r = await send('/api/admin/books/start-again', 'POST', { word: S.restartWord, startDate: S.restartDate || '' });
    if (r && r.ok) {
      H.toast(t('bk.re.done', { name: r.backup }));
      Object.assign(S, { restartWord: '', restartDate: '', form: null, setup: null, home: null });
      S.drawn = '';
      await refresh();
    } else if (btn) { btn.disabled = false; btn.textContent = t('bk.re.go'); }
  }

  // ---------- Talking to the server ----------
  async function send(url, method, body, said) {
    if (S.busy) return null;
    S.busy = true;
    try {
      const r = await H.api(url, { method, headers: { 'Content-Type': 'application/json', 'x-lang': P().lang }, body: body === undefined ? undefined : JSON.stringify(body) });
      if (said) H.toast(said);
      return r;
    } catch (e) {
      if (H.sentForApproval && H.sentForApproval(e)) return 'pending';
      if (e && e.status !== 401) H.toast(e.message, 'error');
      return null;
    } finally {
      S.busy = false;
      S.drawn = '';
      await refresh();
    }
  }
  const placeOptions = () => ((S.setup && S.setup.places) || (S.home && S.home.money && S.home.money.places) || []).map((p) => ({ value: p.id, label: tr(p.name) }));
  async function confirmMonthly(id) {
    const w = ((S.home && S.home.waiting) || []).find((x) => x.id === id);
    if (!w) return;
    const places = (S.home.money.places || []).map((p) => ({ value: p.id, label: tr(p.name) }));
    const v = await H.ask({
      title: t('bk.conf.title', { name: tr(w.name), month: monthName(w.month) }),
      note: t('bk.conf.note'),
      fields: [
        { key: 'amount', label: t('bk.conf.amount'), value: boxNum(w.amount), inputmode: 'decimal', dir: 'ltr' },
        { key: 'placeId', label: t('bk.conf.place'), type: 'select', options: [...places, { value: '', label: t('bk.conf.notPaid') }], value: w.placeId || '' },
      ],
      ok: t('bk.wait.confirm'),
      check: (x) => amountErr(x.amount),
    });
    if (!v) return;
    if (v.placeId && !(await placeOk(S.home.money.places, v.placeId, amountOf(v.amount)))) return;
    await send(`/api/admin/books/monthly/${encodeURIComponent(id)}/confirm`, 'POST', { amount: amountOf(v.amount), placeId: v.placeId || null }, t('bk.conf.done'));
  }
  async function editCategory(id) {
    const s = S.setup;
    const c = id ? s.categories.find((x) => x.id === id) : null;
    const v = await H.ask({
      title: t(c ? 'bk.cat.editTitle' : 'bk.cat.addTitle'),
      fields: [
        { key: 'ar', label: t('bk.cat.nameAr'), value: c ? c.name.ar : '', dir: 'rtl' },
        { key: 'en', label: t('bk.cat.nameEn'), value: c ? c.name.en : '', dir: 'ltr' },
        ...(c ? [{ key: 'archived', label: t('bk.cat.archive'), type: 'check' }] : []),
      ],
      ok: t('bk.save'),
      check: (x) => (!x.ar && !x.en ? t('bk.e.name') : ''),
    });
    if (!v) return;
    const list = s.categories.map((x) => (x.id === id ? { ...x, name: { ar: v.ar, en: v.en }, ...(v.archived ? { archived: true } : {}) } : x));
    if (!c) list.push({ name: { ar: v.ar, en: v.en } });
    await send('/api/admin/books/categories', 'PUT', { categories: list }, t('bk.cat.saved'));
  }
  async function editMonthly(id) {
    const s = S.setup;
    const cats = s.categories.filter((c) => !c.archived);
    const c = id ? cats.find((x) => x.id === id) : null;
    const m = (c && c.monthly) || {};
    const v = await H.ask({
      title: t(c ? 'bk.mon.editTitle' : 'bk.mon.addTitle'),
      note: t('bk.mon.note'),
      fields: [
        ...(c ? [] : [{ key: 'cat', label: t('bk.mon.cat'), type: 'select', options: cats.filter((x) => !x.monthly).map((x) => ({ value: x.id, label: tr(x.name) })) }]),
        { key: 'amount', label: t('bk.mon.amount'), value: m.amount ? boxNum(m.amount) : '', inputmode: 'decimal', dir: 'ltr' },
        { key: 'day', label: t('bk.mon.dayLabel'), value: m.day ? boxNum(m.day) : '1', inputmode: 'numeric', dir: 'ltr' },
        { key: 'placeId', label: t('bk.conf.place'), type: 'select', options: [{ value: '', label: t('bk.mon.noPlace') }, ...placeOptions()], value: m.placeId || '' },
        { key: 'rough', label: t('bk.mon.rough'), type: 'check' },
        ...(c ? [{ key: 'stop', label: t('bk.mon.stop'), type: 'check' }] : []),
      ],
      ok: t('bk.save'),
      check: (x) => {
        if (x.stop) return '';
        if (amountErr(x.amount)) return amountErr(x.amount);
        const d = Number(amountOf(x.day));
        return Number.isInteger(d) && d >= 1 && d <= 28 ? '' : t('bk.e.day');
      },
    });
    if (!v) return;
    const target = c ? c.id : v.cat;
    const list = s.categories.map((x) => {
      if (x.id !== target) return x;
      const { monthly, ...rest } = x;
      return v.stop ? rest : { ...rest, monthly: { amount: amountOf(v.amount), day: Number(amountOf(v.day)), ...(v.placeId ? { placeId: v.placeId } : {}), ...(v.rough ? { rough: true } : {}) } };
    });
    await send('/api/admin/books/categories', 'PUT', { categories: list }, t('bk.mon.saved'));
  }
  async function saveManual() {
    const m = S.manual;
    const sums = manualSums(m.lines);
    if (!isDay(m.date)) return void H.toast(t('bk.op.needDay'), 'error');
    if (!m.memo.trim()) return void H.toast(t('bk.e.memo'), 'error');
    if (!sums.balanced) return void H.toast(t('bk.man.diff', { v: num(sums.diff) }), 'error');
    const lines = m.lines.filter((l) => l.account && (l.debit !== '' || l.credit !== '')).map((l) => ({ account: l.account, ...(l.debit !== '' ? { debit: amountOf(l.debit) } : {}), ...(l.credit !== '' ? { credit: amountOf(l.credit) } : {}) }));
    const r = await send('/api/admin/books/manual', 'POST', { date: m.date, memo: m.memo.trim(), lines }, t('bk.man.saved'));
    if (r && r.id) { S.manual = null; render(); }
  }
  function download() {
    const b = document.createElement('button');
    b.dataset.download = `/api/admin/books/excel?${periodQuery(S.period, S.from, S.to)}`;
    b.hidden = true;
    document.body.appendChild(b);
    b.click();
    b.remove();
    H.toast(t('bk.rep.excelToast'));
  }
  /** The «المزيد» sheet on a phone: the tabs that didn't fit. */
  async function moreSheet() {
    const split = phoneSplit(viewsFor(can), S.view);
    const dlg = document.createElement('dialog');
    dlg.className = 'ask-form bk-sheet';
    dlg.innerHTML = `<form method="dialog"><h3>${esc(t('bk.more'))}</h3><div class="bk-sheet-list">${split.more.map((id) => `<button type="button" class="btn btn-block" data-books-view="${id}">${esc(t(`bk.tab.${id}`))}${VIEWS.find((v) => v.id === id).mgmt ? ` ${mgmtTag()}` : ''}</button>`).join('')}</div><div class="row ask-form-btns"><button class="btn" type="button" data-sheet-close>${esc(t('bk.close'))}</button></div></form>`;
    document.body.appendChild(dlg);
    const done = () => { dlg.close(); dlg.remove(); };
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); done(); });
    dlg.addEventListener('click', (e) => {
      if (e.target.closest('[data-sheet-close]')) return done();
      const b = e.target.closest('[data-books-view]');
      if (b) { done(); open(b.dataset.booksView); }
    });
    dlg.showModal();
  }

  // ==================== Photos (behind the sign-in: read with it, kept as local pictures) ====================
  const blobs = new Map();
  const token = () => { try { return sessionStorage.getItem('pod-admin-token') || ''; } catch (e) { return ''; } };
  const photoUrl = (no, n) => `/api/admin/books/receipts/${encodeURIComponent(no)}/photos/${n}`;
  async function photoOf(url) {
    if (blobs.has(url)) return blobs.get(url);
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token()}` } });
    if (!res.ok) throw new Error(String(res.status));
    const src = URL.createObjectURL(await res.blob());
    blobs.set(url, src);
    return src;
  }
  /** A receipt's photo, small, filled in after drawing (img[data-bk-photo="<no>|<n>"]); a click opens it large. */
  const photoTag = (no, n, cls = '') => `<button type="button" class="bk-ph ${cls}" data-bk-ph-open="${esc(no)}|${n}" aria-label="${esc(t('bk.ph.open'))}"><img alt="" data-bk-photo="${esc(no)}|${n}"></button>`;
  async function loadPhotos(scope) {
    for (const img of (scope || document).querySelectorAll('img[data-bk-photo]:not([data-done])')) {
      img.setAttribute('data-done', '');
      const [no, n] = img.dataset.bkPhoto.split('|');
      photoOf(photoUrl(no, n)).then((src) => { img.src = src; }).catch(() => { img.closest('.bk-ph')?.classList.add('gone'); });
    }
  }
  /** A photo taken or chosen: made at most 1600 px and a JPEG in the browser (plan §8), then sent. */
  async function shrink(file) {
    const bmp = await createImageBitmap(file).catch(() => null);
    if (!bmp) return file;
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((r) => c.toBlob((b) => r(b || file), 'image/jpeg', 0.82));
  }
  async function uploadPhoto(no, file) {
    const blob = await shrink(file);
    return H.api(`/api/admin/books/receipts/${encodeURIComponent(no)}/photos`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
  }
  async function openPhoto(no, n) {
    const src = await photoOf(photoUrl(no, n)).catch(() => null);
    if (!src) return;
    const dlg = document.createElement('dialog');
    dlg.className = 'ask-form bk-photo-big';
    dlg.innerHTML = `<form method="dialog"><img alt="" src="${src}"><div class="row ask-form-btns"><button class="btn" value="cancel">${esc(t('bk.close'))}</button></div></form>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('close', () => dlg.remove());
    dlg.showModal();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-bk-ph-open]');
    if (!b) return;
    const [no, n] = b.dataset.bkPhOpen.split('|');
    openPhoto(no, n);
  });

  // ==================== Moving around ====================
  /** A books tab chosen (from the row, a card, Today): row 1 steps aside. */
  async function open(view) {
    if (window.AdminAccounts && AdminAccounts.mayLeave && S.view === null && !(await AdminAccounts.mayLeave())) return;
    if (S.view !== view) { S.account = null; S.leadOpen = false; }
    S.row1Open = false;
    S.view = view;
    S.drawn = '';
    render();
    await refresh();
  }
  /** A row-1 tab chosen: the books step aside. */
  function leave() {
    if (!active()) return;
    S.view = null;
    S.row1Open = false;
    S.drawn = '';
    render();
  }

  // ==================== Events ====================
  function init(host) {
    H = host;
    const tab = $('tab-accounts');
    if (!tab) return;
    tab.addEventListener('click', async (e) => {
      const v = e.target.closest('[data-books-view]');
      if (v && v.closest('#bk-parts')) return void open(v.dataset.booksView);
      if (e.target.closest('[data-books-more]')) return void moreSheet();
      if (e.target.closest('[data-bk-fold]')) { S.row1Open = !S.row1Open; return void foldRow1(); }
      const root = e.target.closest('#bk-root');
      if (!root) return;
      const info = e.target.closest('[data-bk-info]');
      if (info) {
        S.leadOpen = !S.leadOpen;
        info.setAttribute('aria-expanded', String(S.leadOpen));
        info.closest('.bk-leadbox').classList.toggle('open', S.leadOpen);
        return;
      }
      const go = e.target.closest('[data-books-go]');
      if (go) return void open(go.dataset.booksGo);
      const cg = e.target.closest('[data-bk-cheque-go]');
      if (cg) { S.chequeId = cg.dataset.bkChequeGo; return void open('cheques'); }
      const bg = e.target.closest('[data-bk-box-go]');
      if (bg) { S.boxId = bg.dataset.bkBoxGo || null; return void open('boxes'); }
      if (PARTS[S.view] && PARTS[S.view].click && (await PARTS[S.view].click(e, kit))) return;
      const r1 = e.target.closest('[data-books-row1]');
      if (r1 && window.AdminAccounts) { leave(); return void AdminAccounts.open(r1.dataset.booksRow1); }
      const rep = e.target.closest('[data-bk-report]');
      if (rep) { S.report = rep.dataset.bkReport; S.account = null; S.lines = null; render(); return void refresh(); }
      const per = e.target.closest('[data-bk-period]');
      if (per) {
        S.period = per.dataset.bkPeriod;
        if (S.period === 'custom' && !S.from) { const d = todayOf(); S.from = `${d.slice(0, 8)}01`; S.to = d; }
        render();
        return void refresh();
      }
      const acc = e.target.closest('[data-bk-acc]');
      if (acc) { S.account = acc.dataset.bkAcc; return void refresh(); }
      if (e.target.closest('[data-bk-acc-close]')) { S.account = null; S.lines = null; return void render(); }
      const src = e.target.closest('[data-bk-go]');
      if (src) {
        let g = null;
        try { g = JSON.parse(src.dataset.bkGo); } catch (err) { g = null; }
        if (!g) return;
        if (g.tab === 'accounts' && g.books) {
          // (The record itself opens: a receipt by its number, a box, a cheque. #189)
          if (g.books === 'receipts' && g.no) S.receiptNo = g.no;
          if (g.books === 'boxes' && g.id) S.boxId = g.id;
          if (g.books === 'cheques' && g.id) S.chequeId = g.id;
          if (g.books === 'reports' && g.account) { S.report = 'ledger'; S.period = 'month'; S.account = g.account; S.view = 'reports'; S.drawn = ''; render(); return void refresh(); }
          return void open(g.books);
        }
        if (g.tab === 'accounts' && g.view && window.AdminAccounts) { leave(); return void AdminAccounts.open(g.view); }
        return void H.go(g);
      }
      if (e.target.closest('[data-bk-excel]')) return void download();
      if (e.target.closest('[data-bk-print]')) return void window.print();
      const conf = e.target.closest('[data-bk-confirm]');
      if (conf) return void confirmMonthly(conf.dataset.bkConfirm);
      const skip = e.target.closest('[data-bk-skip]');
      if (skip) return void send(`/api/admin/books/monthly/${encodeURIComponent(skip.dataset.bkSkip)}/skip`, 'POST', {}, t('bk.wait.skipped'));
      if (e.target.closest('[data-bk-owed-add]')) { S.form.owed.push({ name: '', amount: '' }); return void render(); }
      if (e.target.closest('[data-bk-mach-add]')) { (S.form.machines ||= []).push({ name: '', cost: '', years: '', spent: '' }); return void render(); }
      const yc = e.target.closest('[data-bk-yc]');
      if (yc) {
        const ok = await H.ask({ title: t('bk.yc.askTitle', { y: num(yc.dataset.bkYc) }), note: t('bk.yc.askNote'), fields: [], ok: t('bk.yc.close', { y: num(yc.dataset.bkYc) }) });
        if (ok) await send('/api/admin/books/year-close', 'PUT', { year: yc.dataset.bkYc }, t('bk.yc.done'));
        return;
      }
      const yo = e.target.closest('[data-bk-yc-open]');
      if (yo) return void send(`/api/admin/books/year-close/${yo.dataset.bkYcOpen}`, 'DELETE', undefined, t('bk.yc.opened'));
      if (e.target.closest('[data-bk-restart]')) return void startAgain();
      if (e.target.closest('[data-bk-parties-all]')) { S.showAllParties = true; return void render(); }
      if (e.target.closest('[data-bk-open-cancel]')) { S.form = formFrom(S.setup); return void render(); }
      if (e.target.closest('[data-bk-open-save]')) return void saveOpening();
      if (e.target.closest('[data-bk-limit-save]')) {
        const n = amountOf($('bk-limit').value);
        if (n === undefined) return void H.toast(t('bk.e.amount'), 'error');
        return void send('/api/admin/finance/settings', 'PUT', { payLimit: n }, t('bk.lim.saved'));
      }
      const cat = e.target.closest('[data-bk-cat]');
      if (cat) return void editCategory(cat.dataset.bkCat);
      if (e.target.closest('[data-bk-cat-add]')) return void editCategory(null);
      const mon = e.target.closest('[data-bk-mon]');
      if (mon) return void editMonthly(mon.dataset.bkMon);
      if (e.target.closest('[data-bk-mon-add]')) return void editMonthly(null);
      if (e.target.closest('[data-bk-lock]')) return void send('/api/admin/books/lock', 'PUT', { closedThrough: $('bk-lock-month').value }, t('bk.lock.closed'));
      if (e.target.closest('[data-bk-unlock]')) return void send('/api/admin/books/lock', 'PUT', { closedThrough: null }, t('bk.lock.opened'));
      if (e.target.closest('[data-bk-man-add]')) { S.manual.lines.push({ account: '', debit: '', credit: '' }); return void render(); }
      if (e.target.closest('[data-bk-man-save]')) return void saveManual();
      const mv = e.target.closest('[data-bk-man-void]');
      if (mv) {
        const ok = await H.ask({ title: t('bk.man.voidTitle'), note: t('bk.man.voidNote'), fields: [], ok: t('bk.man.void'), danger: true });
        if (ok) await send(`/api/admin/books/manual/${encodeURIComponent(mv.dataset.bkManVoid)}`, 'DELETE', undefined, t('bk.man.voided'));
      }
    });
    tab.addEventListener('input', (e) => {
      const el = e.target;
      if (!el.closest || !el.closest('#bk-root')) return;
      if (PARTS[S.view] && PARTS[S.view].input) { PARTS[S.view].input(e, kit); return; }
      if (el.dataset.bkOpen) {
        const [kind, ...rest] = el.dataset.bkOpen.split('-');
        const id = rest.join('-');
        if (kind === 'place') S.form.places[id] = el.value.trim();
        else if (kind === 'box') S.form.boxes[id] = el.value.trim();
        else if (kind === 'party') S.form.parties[id] = el.value.trim();
        else if (kind === 'capital') S.form.capital[id] = el.value.trim();
        else if (kind === 'owed') S.form.owed[Number(id)].amount = el.value.trim();
        liveOpening();
        return;
      }
      if (el.dataset.bkOwedName !== undefined) { S.form.owed[Number(el.dataset.bkOwedName)].name = el.value; return; }
      if (el.dataset.bkMach) {
        const [i, k] = el.dataset.bkMach.split('|');
        S.form.machines[Number(i)][k] = k === 'name' ? el.value : el.value.trim();
        const cell = document.querySelector(`#bk-root [data-bk-mach-val="${i}"]`);
        if (cell) cell.textContent = num(machVal(S.form.machines[Number(i)]));
        const tot = S.form.machines.reduce((n, m) => ({ cost: n.cost + (amountOf(m.cost || '') || 0), spent: n.spent + (amountOf(m.spent || '') || 0) }), { cost: 0, spent: 0 });
        if ($('bk-mach-cost')) { $('bk-mach-cost').textContent = num(round2(tot.cost)); $('bk-mach-spent').textContent = tot.spent ? `(${num(round2(tot.spent))})` : '—'; $('bk-mach-value').textContent = num(round2(tot.cost - tot.spent)); }
        liveOpening();
        return;
      }
      if (el.id === 'bk-re-word') { S.restartWord = el.value; const b = document.querySelector('#bk-root [data-bk-restart]'); if (b) b.disabled = !wordTyped(el.value); return; }
      if (el.id === 'bk-re-date') { S.restartDate = el.value; return; }
      if (el.id === 'bk-man-memo') { S.manual.memo = el.value; return; }
      const mi = el.dataset.bkManD ?? el.dataset.bkManC;
      if (mi !== undefined) {
        S.manual.lines[Number(mi)][el.dataset.bkManD !== undefined ? 'debit' : 'credit'] = el.value.trim();
        const sums = manualSums(S.manual.lines);
        $('bk-man-sum').textContent = sums.balanced ? t('bk.man.balanced', { v: num(sums.debit) }) : t('bk.man.diff', { v: num(sums.diff) });
      }
    });
    tab.addEventListener('change', async (e) => {
      const el = e.target;
      if (!el.closest || !el.closest('#bk-root')) return;
      if (PARTS[S.view] && PARTS[S.view].change) { await PARTS[S.view].change(e, kit); return; }
      if (el.id === 'bk-start' && S.form) {
        S.form.startDate = el.value;
        S.drawn = '';
        // (The worked-out opening depends on the day: asked again.)
        try { const s = await H.api(`/api/admin/books/setup?start=${encodeURIComponent(el.value)}`); S.setup = { ...S.setup, auto: s.auto }; } catch (err) { /* kept */ }
        render();
        return;
      }
      if (el.id === 'bk-from' || el.id === 'bk-to') {
        S[el.id === 'bk-from' ? 'from' : 'to'] = el.value;
        if (isDay(S.from) && isDay(S.to) && S.from <= S.to) refresh();
        return;
      }
      if (el.id === 'bk-man-date') { S.manual.date = el.value; return; }
      if (el.dataset.bkManAcc !== undefined) { S.manual.lines[Number(el.dataset.bkManAcc)].account = el.value; }
    });
    const mq = window.matchMedia('(max-width: 600px)');
    const redraw = () => { if (active() && !$('tab-accounts').hidden) render(); else renderRow(); };
    if (mq.addEventListener) mq.addEventListener('change', redraw); else if (mq.addListener) mq.addListener(redraw);
  }
  /** What a part in its own file may use (see PARTS). */
  kit = {
    get H() { return H; }, S, t, esc, tr, money, num, boxNum, longDay, shortDay, monthName, can, owner, phone, ar, send, render, refresh: () => refresh(), open, mgmtTag,
    amountOf, chip, periodQuery, todayOf, isDay, round2, tile, photoTag, loadPhotos, uploadPhoto, notStarted, amountErr, whoName, placeOk, shownNo,
  };
  function reset() {
    Object.assign(S, { row1Open: false, leadOpen: false, view: null, period: 'month', from: '', to: '', report: 'income', home: null, rep: null, lines: null, account: null, setup: null, form: null, manual: null, drawn: '', busy: false, showAllParties: false, part: null, partView: null, boxId: null, restartWord: '', restartDate: '' });
    for (const p of Object.values(PARTS)) if (p.reset) p.reset();
    if ($('bk-root')) { $('bk-root').innerHTML = ''; $('bk-root').hidden = true; }
    if ($('bk-parts')) $('bk-parts').innerHTML = '';
  }
  return {
    init,
    show,
    onLang() { S.drawn = ''; if (active()) render(); else renderRow(); },
    reset,
    open,
    leave,
    active,
    /** Row 2 drawn (admin-accounts.js asks when it draws its own frame). */
    row: renderRow,
    /** A part in its own file (js/admin-books-*.js) registers its tab here. */
    register(id, part) { PARTS[id] = part; },
    kit: () => kit,
    helpers,
  };
})();
