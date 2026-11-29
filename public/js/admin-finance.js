/*
 * Admin → the finance panel, phase 1 (owner's plan, 29 Nov 2026; designs approved in the finance-panel chat):
 *
 *  - «الموردين والمطابع» (#tab-parties): every supplier we buy materials from and every printing house (its account is
 *    `h-<houseId>`, named after the house): what we owe, what is overdue or due soon. One account opens full screen:
 *    its numbers, the statement of account for a period with the running balance (print / PDF, WhatsApp, Excel), the
 *    bills not fully paid, and the buttons for a new bill, a payment and a return / discount. A new purchase bill is a
 *    screen of its own: its lines (what, how many, the price of one), paid all now, on credit or part now, from a place of
 *    the cash book.
 *  - A printing house's account (part 2) also shows this month's jobs and their cost, its price list (a line per product
 *    and size: the first printed side and each extra side; added, changed or removed in a dialog, the whole list sent
 *    back) and the jobs sent to it, newest first: where each is (at the house, back, redone and not charged again) and
 *    its cost, put right in a dialog when it comes back (or set when the list had no price for it). A house with jobs
 *    still without a price is tagged in the list.
 *  - «الخزنة والبنوك» (#tab-cash): each place's balance (cash box, bank, Vodafone Cash, InstaPay; Management renames or
 *    adds places) and every movement; transfers between places, deposits and withdrawals.
 *
 * Finance records everything; a team member's payment, return, deposit or withdrawal over the limit Management set
 * (default EGP 5,000) waits for Management: the server answers 202 and adminApi says "sent for approval" itself (the
 * thing is not saved, so nothing here takes it for saved). No opening balances: everything counts from zero.
 *
 * admin.js calls init({ api, ask, toast, can, access, go }) once, show(tab, { auto }) when the tab opens and every 15 s,
 * onLang(tab) on a language switch and reset() on signing out. The server side: src/app.js ("The finance panel"),
 * src/finance.js. The pure helpers at the top need no page (test/admin-finance.test.js).
 */
window.AdminFinance = (() => {
  'use strict';

  // ==================== Pure helpers (no page, no POD) ====================
  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  /** Arabic-Indic and Persian digits and the Arabic decimal mark as 0-9 and ".". */
  const latin = (s) => String(s == null ? '' : s)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/٫/g, '.');
  /** An amount as typed ("١٬٢٥٠٫٥", "1,250.50", 12): the number, or undefined (as the server reads it: src/finance.js). */
  function amountOf(v, { min = 0.01, max = 1e8 } = {}) {
    if (typeof v !== 'number' && typeof v !== 'string') return undefined;
    const s = typeof v === 'string' ? latin(v).trim().replace(/[,٬\s]/g, '') : v;
    if (s === '') return undefined;
    const n = Number(s);
    if (!Number.isFinite(n) || n < min || n > max) return undefined;
    // (No more than 2 decimals: 12.345 is a typo, not an amount.)
    if (Math.abs(round2(n) - n) > 1e-9) return undefined;
    return round2(n);
  }
  const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(Date.parse(v)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;
  const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);

  /** A bill line's total as the server makes it: the quantity times the price of one. */
  function lineSums(l) {
    const qty = amountOf(l.qty, { min: 0.01, max: 1e6 });
    const price = amountOf(l.price, { min: 0, max: 1e7 });
    if (qty === undefined || price === undefined) return { qty, price, total: 0, ok: false };
    return { qty, price, total: round2(qty * price), ok: true };
  }
  /** A line left as it was added (no item, no price): not part of the bill. */
  const blankLine = (l) => !String(l.text || '').trim() && !String(l.price || '').trim();
  /** The bill's total: its lines' totals together. */
  function billSums(lines) {
    const rows = (lines || []).map((l) => (blankLine(l) ? { total: 0, ok: false } : lineSums(l)));
    return { rows, total: round2(rows.reduce((n, r) => n + r.total, 0)) };
  }
  /**
   * The bill form checked: { body, total, paidNow } to send, or { error: <words key>, n?, field } for the first problem.
   * d = { partyId, no, date, dueDate, note, lines: [{ text, qty, unit, price }], mode: 'all'|'credit'|'part',
   * placeId, part }.
   */
  function checkBill(d) {
    if (!d || !d.partyId) return { error: 'fin.e.party', field: 'partyId' };
    if (!isDay(d.date)) return { error: 'fin.e.date', field: 'date' };
    const lines = [];
    for (let i = 0; i < (d.lines || []).length; i++) {
      const l = d.lines[i];
      if (blankLine(l)) continue;
      const n = i + 1;
      if (!String(l.text || '').trim()) return { error: 'fin.e.lineText', n, field: `line-${i}-text` };
      const s = lineSums(l);
      if (s.qty === undefined) return { error: 'fin.e.lineQty', n, field: `line-${i}-qty` };
      if (s.price === undefined) return { error: 'fin.e.linePrice', n, field: `line-${i}-price` };
      lines.push({ text: String(l.text).replace(/\s+/g, ' ').trim(), qty: s.qty, unit: String(l.unit || '').trim(), price: s.price });
    }
    if (!lines.length) return { error: 'fin.e.noLines', field: 'line-0-text' };
    const { total } = billSums(lines);
    if (!(total > 0)) return { error: 'fin.e.total', field: 'line-0-price' };
    let paidNow = 0;
    if (d.mode === 'all') paidNow = total;
    else if (d.mode === 'part') {
      const p = amountOf(d.part);
      if (p === undefined || p >= total) return { error: 'fin.e.part', field: 'part' };
      paidNow = p;
    }
    if (paidNow > 0 && !d.placeId) return { error: 'fin.e.place', field: 'placeId' };
    if (d.mode !== 'all' && d.dueDate && (!isDay(d.dueDate) || d.dueDate < d.date)) return { error: 'fin.e.due', field: 'dueDate' };
    const note = String(d.note || '').trim();
    const no = String(d.no || '').trim();
    return {
      total,
      paidNow,
      body: {
        partyId: d.partyId, no, date: d.date, lines,
        paidNow: d.mode === 'all' ? 'all' : paidNow,
        ...(d.mode !== 'all' && d.dueDate ? { dueDate: d.dueDate } : {}),
        ...(paidNow > 0 ? { placeId: d.placeId } : {}),
        ...(note ? { note } : {}),
      },
    };
  }
  /** What a payment settles: the open bills, oldest first (as the server counts), each with the part it takes. */
  function allocate(open, amount) {
    let pool = round2(amount);
    const rows = [];
    for (const o of open || []) {
      if (!(pool > 0)) break;
      const take = round2(Math.min(pool, o.left));
      rows.push({ ...o, take });
      pool = round2(pool - take);
    }
    return { rows, extra: pool };
  }
  /** A statement's period: this month, the last 3 months (the server's default) or this year, up to today. */
  function periodOf(key, today) {
    if (key === 'month') return { from: `${today.slice(0, 8)}01`, to: today };
    if (key === 'year') return { from: `${today.slice(0, 5)}01-01`, to: today };
    return { from: addDays(today, -90), to: today };
  }
  /** An account's state for the list: late (days), due (a day; amber within 7 days), settled, paid in advance. */
  function partyState(p, today) {
    const bal = round2(p.balance);
    if (p.overdue > 0.004 && p.oldestOverdue) return { key: 'late', days: Math.max(1, daysBetween(p.oldestOverdue, today)), cls: 'red' };
    if (bal > 0.004 && p.nextDue) return { key: 'due', date: p.nextDue, cls: p.nextDue <= addDays(today, 7) ? 'amber' : '' };
    if (bal > 0.004) return { key: 'owed', cls: '' };
    if (bal < -0.004) return { key: 'ahead', cls: 'blue' };
    return { key: 'settled', cls: 'green' };
  }
  /** Search words: digits as 0-9, the Arabic letters people type either way as one. */
  const norm = (s) => latin(s).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
  /** An archived (or deleted) account with nothing open: only under "Archived". */
  const putAway = (p) => Boolean(p.archived || p.gone) && Math.abs(round2(p.balance)) < 0.005;
  function chipMatch(p, chip) {
    if (chip === 'archived') return Boolean(p.archived || p.gone);
    if (putAway(p)) return false;
    if (chip === 'supplier' || chip === 'house') return p.kind === chip;
    if (chip === 'owed') return p.balance > 0.004;
    if (chip === 'late') return p.overdue > 0.004;
    return true;
  }
  const CHIPS = ['all', 'supplier', 'house', 'owed', 'late', 'archived'];
  /** The list for a search and a chip: overdue first, then what we owe most, then by name. */
  function filterParties(list, { q = '', chip = 'all' } = {}) {
    const words = norm(q).split(' ').filter(Boolean);
    return (list || [])
      .filter((p) => chipMatch(p, chip) && words.every((w) => norm([p.name, p.note, p.phone, p.whatsapp].filter(Boolean).join(' ')).includes(w)))
      .sort((a, b) => (b.overdue || 0) - (a.overdue || 0) || (b.balance || 0) - (a.balance || 0) || String(a.name).localeCompare(String(b.name)));
  }
  const chipCounts = (list) => Object.fromEntries(CHIPS.map((c) => [c, (list || []).filter((p) => chipMatch(p, c)).length]));
  /**
   * The cash book's lines for a chip: 'all' (a transfer once, from → to), 'in' / 'out' (money that came in or went out,
   * transfers between our own places left out) or a place's id (its own movements, each signed). Each { ...move, dir }.
   */
  function moveRows(moves, chip = 'all') {
    const list = moves || [];
    if (!['all', 'in', 'out'].includes(chip)) return list.map((m) => ({ ...m, dir: m.kind === 'count' ? 'count' : m.amount > 0 ? 'in' : m.amount < 0 ? 'out' : 'move' }));
    // (Transfers between our own places and counts, which set the book to the money found, are neither.)
    if (chip !== 'all') return list.filter((m) => m.kind !== 'transfer' && m.kind !== 'count' && (chip === 'in' ? m.amount > 0 : m.amount < 0)).map((m) => ({ ...m, dir: chip }));
    const ids = new Set(list.map((m) => m.id));
    const out = [];
    for (const m of list) {
      if (m.kind === 'count') { out.push({ ...m, dir: 'count' }); continue; }
      if (m.kind !== 'transfer') { out.push({ ...m, dir: m.amount > 0 ? 'in' : m.amount < 0 ? 'out' : 'move' }); continue; }
      const base = String(m.id).replace(/-(in|out)$/, '');
      if (m.amount > 0 && ids.has(`${base}-out`)) continue; // (its other half says it)
      // (The amount sent: with a fee, what arrived is less, said under it.)
      out.push({ ...m, id: base, dir: 'move', from: m.amount < 0 ? m.placeId : m.from, to: m.amount < 0 ? m.to : m.placeId, amount: m.amount < 0 ? -m.amount : round2(m.amount + (m.fee || 0)) });
    }
    return out;
  }
  const digitsOnly = (s) => latin(s).replace(/[^\d+]/g, '');
  /**
   * A count of a place: the money found against the book. { first: true } for the place's first count (that amount is
   * where it starts), else the difference: { key: 'short' | 'over' | 'match', diff } (a shortage is negative).
   */
  function countView(counted, balance, everCounted) {
    if (!everCounted) return { first: true, key: 'first', diff: round2(counted - balance) };
    const diff = round2(counted - balance);
    return { first: false, key: diff < -0.004 ? 'short' : diff > 0.004 ? 'over' : 'match', diff };
  }
  /**
   * Has this place ever been counted? From the server when it says (place.counted), else from the movements: a count
   * among them is a yes; none among all of them a no; none among the first page only: not known (null).
   */
  function everCounted(place, moves, more) {
    if (place && typeof place.counted === 'boolean') return place.counted;
    if ((moves || []).some((m) => m.kind === 'count' && m.placeId === place.id)) return true;
    return more ? null : false;
  }
  /** What already went out that day: payments to an account (statement lines), withdrawals from a place (moves). */
  const paidThatDay = (lines, date) => round2((lines || []).filter((e) => e.kind === 'payment' && e.date === date).reduce((n, e) => n + (e.credit || 0), 0));
  const takenThatDay = (moves, placeId, date) => round2((moves || []).filter((m) => m.kind === 'withdraw' && m.placeId === placeId && m.date === date).reduce((n, m) => n - m.amount, 0));
  /** A deposit's or a withdrawal's reasons (the server refuses any other pairing). */
  const REASONS = { deposit: ['capital', 'income', 'other'], withdraw: ['drawings', 'fees', 'other'] };

  // ---------- A printing house: its price list and the jobs sent to it (part 2) ----------
  /** One line per product and size (null: every size), as the server keeps them. */
  const priceKey = (x) => `${x.productId}|${x.sizeId || '*'}`;
  /**
   * The price list with one line added or changed (`was`: the key of the line being changed): { prices } to PUT, or
   * { error: 'fin.hp.e.dup' } when that product already has a line for that size.
   */
  function putPrice(list, line, was = null) {
    const next = { productId: line.productId, sizeId: line.sizeId || null, first: line.first, extra: line.extra || 0 };
    const rest = (list || []).filter((x) => priceKey(x) !== was);
    if (rest.some((x) => priceKey(x) === priceKey(next))) return { error: 'fin.hp.e.dup' };
    const at = was ? (list || []).findIndex((x) => priceKey(x) === was) : -1;
    const prices = rest.map((x) => ({ productId: x.productId, sizeId: x.sizeId || null, first: x.first, extra: x.extra || 0 }));
    prices.splice(at >= 0 ? at : prices.length, 0, next);
    return { prices };
  }
  const dropPrice = (list, key) => (list || []).filter((x) => priceKey(x) !== key).map((x) => ({ productId: x.productId, sizeId: x.sizeId || null, first: x.first, extra: x.extra || 0 }));
  /** What a job costs from a price line, as the server makes it: the first side and each extra side, for every piece. */
  const jobAmount = (price, sides, pieces) => round2((price.first + Math.max(0, sides - 1) * (price.extra || 0)) * Math.max(1, pieces));
  /**
   * A job's cost from the house's list as it is now (its size's line, else the product's line for every size), or null.
   * The size isn't kept on its own on a job: its text ends with it ("مج سيراميك 11oz").
   */
  function listPriceFor(prices, job) {
    const mine = (prices || []).filter((x) => x.productId === job.productId);
    const text = String(job.text || '');
    const line = mine.find((x) => x.sizeId && text.endsWith(` ${x.sizeId}`)) || mine.find((x) => !x.sizeId);
    return line ? jobAmount(line, Number(job.sides) || 1, Number(job.pieces) || 1) : null;
  }
  /**
   * The jobs as the list shows them (newest first, as the server sends them), each with where it is: 'away' at the
   * house, 'back', or null (not known). An item sent again later (a redo) is back from its earlier trips.
   */
  function jobRows(jobs) {
    const seen = new Set();
    return (jobs || []).map((j) => {
      const later = j.itemId && seen.has(j.itemId);
      if (j.itemId) seen.add(j.itemId);
      const done = j.itemStatus === 'printed' || j.itemStatus === 'shipped';
      const state = later ? 'back' : j.houseState === 'away' ? 'away' : j.houseState === 'back' || done ? 'back' : null;
      return { ...j, state, noPrice: j.priced === false };
    });
  }
  /** This month's jobs: how many were sent and what they cost. */
  function houseMonth(jobs, today) {
    const month = String(today || '').slice(0, 8);
    const mine = (jobs || []).filter((j) => String(j.date || '').startsWith(month));
    return { count: mine.length, cost: round2(mine.reduce((n, j) => n + (Number(j.amount) || 0), 0)) };
  }
  /** A printing house in the list with jobs still waiting for their price (the server counts them: `unpriced`). */
  const needsPrice = (p) => Boolean(p && p.kind === 'house' && Number(p.unpriced) > 0);

  const helpers = { round2, latin, amountOf, isDay, addDays, daysBetween, lineSums, blankLine, billSums, checkBill, allocate, periodOf, partyState, norm, chipMatch, filterParties, chipCounts, moveRows, digitsOnly, countView, everCounted, paidThatDay, takenThatDay, REASONS, priceKey, putPrice, dropPrice, jobAmount, listPriceFor, jobRows, houseMonth, needsPrice };

  // ==================== The page ====================
  let o = null; // { api, ask, toast, can, access, go }
  const S = {
    parties: null, // GET /api/admin/parties
    err: '',
    view: 'list', // 'list' | 'account' | 'bill'
    partyId: null,
    account: null, // GET /api/admin/parties/:id
    period: { key: '90', from: '', to: '' },
    custom: false,
    q: '',
    chip: 'all',
    bill: null, // the bill being typed
    billBack: 'list',
    billErr: null,
    saving: false,
    cash: null, // GET /api/admin/cash
    cashErr: '',
    cashChip: 'all',
    cashLimit: 300,
    products: null, // the products a house's price list can name (GET /api/admin/houses/:id/prices), read once
    jobsShown: 20, // a house's jobs shown, "show more" adds 20
  };
  const JOBS_PAGE = 20;
  const drawn = { parties: '', cash: '' };
  let dialogs = 0;
  let seq = 0;

  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(s == null ? '' : s);
  const money = (n) => P().money(round2(n));
  const today = () => (window.AdminRoles && AdminRoles.cairoDay ? AdminRoles.cairoDay() : new Date().toISOString().slice(0, 10));
  const SEP = () => P().sep();
  const $ = (id) => document.getElementById(id);
  const isMgmt = () => { const a = o && o.access && o.access(); return Boolean(a && a.owner); };
  const can = (perm) => Boolean(o && o.can && o.can(perm));
  const pending = (e) => Boolean(window.AdminRoles && AdminRoles.isPendingError(e));
  const toast = (m, type) => (o && o.toast ? o.toast(m, type) : P().toast(m, type));
  const JSONH = () => ({ 'Content-Type': 'application/json', 'x-lang': P().lang });
  const send = (url, method, body) => o.api(url, { method, headers: JSONH(), ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });

  /** A day as "24 Nov" / «٢٤ نوفمبر» (with the year when it isn't this year's). */
  function dayText(ymd, { year = false } = {}) {
    if (!isDay(ymd)) return '';
    const withYear = year || ymd.slice(0, 4) !== today().slice(0, 4);
    try {
      return new Date(`${ymd}T12:00:00Z`).toLocaleDateString(P().lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC' });
    } catch (e) { return ymd; }
  }
  /** A movement's day, with its time in Cairo when it was recorded that same day. */
  function whenText(m) {
    if (m.at && window.AdminRoles && AdminRoles.cairoDay(m.at) === m.date) {
      try {
        return new Date(m.at).toLocaleString(P().lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' });
      } catch (e) { /* the day below */ }
    }
    return dayText(m.date);
  }
  const placeName = (id, places) => {
    const p = (places || []).find((x) => x.id === id);
    return p ? P().tr(p.name) : String(id || '');
  };
  const livePlaces = (places) => (places || []).filter((p) => !p.archived);
  /** "#2451" kept in its own direction inside an Arabic line. */
  const ref = (s) => `⁦#${s}⁩`;
  const ltr = (s) => `⁦${s}⁩`;

  // ---------- Icons (the dashboard's stroke icons) ----------
  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    wa: '<path d="M3 21l1.6-5A8.5 8.5 0 1112 20.5a8.6 8.6 0 01-4-1L3 21z"/>',
    file: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6"/>',
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    building: '<path d="M4 21V5l8-2v18"/><path d="M12 9l8 2v10"/><path d="M2 21h20"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    swap: '<path d="M7 7h13l-4-4M17 17H4l4 4"/>',
    check: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 12l2 2 4-4"/>',
  };
  const I = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  const tag = (text, cls = '') => `<span class="na-tag ${cls}">${esc(text)}</span>`;
  const tile = (key, value, label, cls = '') => `<div class="na-num ${cls}" data-fin-tile="${esc(key)}"><b>${esc(value)}</b><span>${esc(label)}</span></div>`;

  // ==================== A dialog over the page (a form, a few fields) ====================
  /**
   * Fields: { key, label, type: 'text'|'amount'|'date'|'select'|'textarea'|'check', value, options: [{ v, label }],
   * hint, dir, inputmode, placeholder, maxlength } or { row: [field, field] } for two side by side. `live(values)`
   * gives { html, ok } shown under the fields as they change; `submit(values)` saves and returns { error, field }
   * to stay open, 'pending' / anything else to close (the promise's value). Escape and Cancel give null.
   */
  function fieldHtml(f) {
    if (f.row) return `<div class="two">${f.row.map(fieldHtml).join('')}</div>`;
    if (f.html) return f.html;
    const id = `fin-f${++seq}`;
    const hint = f.hint ? `<span class="hint">${esc(f.hint)}</span>` : '';
    const common = `id="${id}" name="${esc(f.key)}"`;
    if (f.type === 'check') return `<label for="${id}"><input type="checkbox" ${common}${f.value ? ' checked' : ''}> <span>${esc(f.label)}</span></label>`;
    let input;
    const opt = (x) => `<option value="${esc(x.v)}"${String(x.v) === String(f.value) ? ' selected' : ''}>${esc(x.label)}</option>`;
    if (f.type === 'select') input = `<select ${common}>${(f.options || []).map((x) => (x.group ? `<optgroup label="${esc(x.group)}">${x.options.map(opt).join('')}</optgroup>` : opt(x))).join('')}</select>`;
    else if (f.type === 'textarea') input = `<textarea ${common} rows="2" maxlength="${f.maxlength || 300}" dir="auto"${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''}>${esc(f.value || '')}</textarea>`;
    else if (f.type === 'date') input = `<input type="date" ${common} value="${esc(f.value || '')}" dir="ltr" required>`;
    else if (f.type === 'amount') input = `<input type="text" ${common} inputmode="decimal" autocomplete="off" dir="ltr" maxlength="20" value="${esc(f.value == null ? '' : f.value)}"${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''}>`;
    else input = `<input type="text" ${common} autocomplete="off" maxlength="${f.maxlength || 120}" dir="${esc(f.dir || 'auto')}"${f.inputmode ? ` inputmode="${esc(f.inputmode)}"` : ''} value="${esc(f.value == null ? '' : f.value)}"${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''}>`;
    return `<label for="${id}">${esc(f.label)}${hint}${input}</label>`;
  }
  const valuesOf = (form) => {
    const v = {};
    form.querySelectorAll('[name]').forEach((el) => { v[el.name] = el.type === 'checkbox' ? el.checked : el.value; });
    return v;
  };
  function modal({ title, note = '', fields = [], body = '', ok, danger = false, live = null, submit, extra = '', onClick = null, wide = false }) {
    return new Promise((resolve) => {
      const dlg = document.createElement('dialog');
      dlg.className = `fin-dlg${wide ? ' wide' : ''}`;
      dlg.innerHTML = `<form class="na-form" novalidate>
        <h3>${esc(title)}</h3>${note ? `<p class="muted fin-dlg-note">${esc(note)}</p>` : ''}
        ${body}${fields.map(fieldHtml).join('')}
        <div class="fin-live" data-live aria-live="polite"></div>
        <p class="na-note bad" data-err role="alert" hidden></p>
        <div class="acts">${extra}<button class="btn" type="button" data-close>${esc(t(ok ? 'me.cancel' : 'fin.close'))}</button>${ok ? `<button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="submit" data-ok>${esc(ok)}</button>` : ''}</div>
      </form>`;
      document.body.appendChild(dlg);
      dialogs++;
      const form = dlg.querySelector('form');
      const okBtn = dlg.querySelector('[data-ok]');
      let done = false;
      const finish = (v) => {
        if (done) return;
        done = true;
        dialogs = Math.max(0, dialogs - 1);
        try { dlg.close(); } catch (e) { /* closed */ }
        dlg.remove();
        resolve(v);
      };
      const refresh = () => {
        if (!live) return;
        const r = live(valuesOf(form), dlg) || {};
        dlg.querySelector('[data-live]').innerHTML = r.html || '';
        if (okBtn && r.ok) okBtn.textContent = r.ok;
      };
      const showErr = (msg, field) => {
        const box = dlg.querySelector('[data-err]');
        box.textContent = msg;
        box.hidden = !msg;
        form.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
        const el = field && form.querySelector(`[name="${CSS.escape(field)}"]`);
        if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); }
      };
      form.addEventListener('input', refresh);
      form.addEventListener('change', refresh);
      dlg.addEventListener('cancel', (e) => { e.preventDefault(); finish(null); });
      dlg.querySelector('[data-close]').addEventListener('click', () => finish(null));
      if (onClick) dlg.addEventListener('click', (e) => onClick(e, { dlg, form, finish, refresh, showErr }));
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!submit || (okBtn && okBtn.disabled)) return;
        showErr('');
        if (okBtn) okBtn.disabled = true;
        try {
          const r = await submit(valuesOf(form), dlg);
          if (r && r.error) return showErr(r.error, r.field);
          finish(r === undefined ? true : r);
        } catch (err) {
          // (Sent for Management's approval: said by the dashboard already; the dialog closes, nothing counts yet.)
          if (pending(err)) return finish('pending');
          if (err && err.status === 401) return finish(null); // (signed out: the sign-in form says why)
          showErr((err && err.message) || t('fin.loadFailed'));
        } finally {
          if (okBtn) okBtn.disabled = false;
        }
      });
      dlg.showModal();
      refresh();
      const first = form.querySelector('input:not([type="checkbox"]):not([type="radio"]), select, textarea');
      if (first) first.focus();
    });
  }
  /** The note that a team member's amount over the limit waits for Management. */
  const waitNote = (key, amount, limit) => (!isMgmt() && amount > Number(limit) ? `<p class="na-note warn" data-fin-wait>${esc(t(key, { limit: money(limit), amount: money(amount) }))}</p>` : '');
  const placeOptions = (places, { blank = false } = {}) => [...(blank ? [{ v: '', label: t('fin.b.pick') }] : []), ...livePlaces(places).map((p) => ({ v: p.id, label: P().tr(p.name) }))];
  const defaultPlace = (places) => { const l = livePlaces(places); return (l.find((p) => p.id === 'cash') || l.find((p) => p.kind === 'cash') || l[0] || {}).id || ''; };

  // ==================== Suppliers and printing houses ====================
  const root = () => $('tab-parties');
  const partyLabel = (p) => t(p.kind === 'house' ? 'fin.kind.house' : 'fin.kind.supplier');
  function lastText(p) {
    if (!p.last) return t('fin.last.none');
    return t(`fin.last.${p.last.kind}`, { date: dayText(p.last.date) });
  }
  function stateTag(p, day) {
    const s = partyState(p, day);
    if (s.key === 'late') return tag(P().plural('fin.late', s.days), s.cls);
    if (s.key === 'due') return tag(t('fin.due', { date: dayText(s.date) }), s.cls);
    if (s.key === 'ahead') return tag(t('fin.ahead'), s.cls);
    if (s.key === 'settled') return tag(t('fin.settled'), s.cls);
    return '';
  }
  function partyRow(p, day) {
    const house = p.kind === 'house';
    const small = [p.note, lastText(p)].filter(Boolean).join(SEP());
    const bal = round2(p.balance);
    return `<div class="na-row fin-party" data-fin-party="${esc(p.id)}">
      <span class="fin-ico${house ? ' house' : ''}">${I(house ? 'building' : 'box')}</span>
      <div class="fin-who"><button type="button" class="fin-name" data-fin="open" data-id="${esc(p.id)}"><bdi>${esc(p.name)}</bdi></button> ${tag(partyLabel(p), house ? 'blue' : '')}${p.gone ? ` ${tag(t('fin.gone'))}` : p.archived ? ` ${tag(t('fin.archived'))}` : ''}${needsPrice(p) ? ` <span class="na-tag amber" data-fin-unpriced>${esc(t('fin.h.unpriced'))}</span>` : ''}<small>${esc(small)}</small></div>
      <div class="fin-bal"><b data-fin-bal>${esc(Math.abs(bal) < 0.005 ? '—' : money(Math.abs(bal)))}</b>${stateTag(p, day)}</div>
      <div class="na-acts"><button class="btn btn-sm" type="button" data-fin="open" data-id="${esc(p.id)}">${esc(t('fin.statementBtn'))}</button>${p.gone ? '' : `<button class="btn btn-sm" type="button" data-fin="pay" data-id="${esc(p.id)}">${esc(t('fin.payBtn'))}</button>`}</div>
    </div>`;
  }
  function chipsHtml() {
    const list = (S.parties && S.parties.parties) || [];
    const n = chipCounts(list);
    return CHIPS.filter((c) => c !== 'archived' || n.archived).map((c) => `<button type="button" class="na-chip${S.chip === c ? ' on' : ''}" data-fin-chip="${c}" aria-pressed="${S.chip === c}">${esc(t(`fin.chip.${c}`))} <small>${esc(P().num(n[c]))}</small></button>`).join('');
  }
  function rowsHtml() {
    const d = S.parties;
    const list = (d && d.parties) || [];
    if (!list.length) return `<div class="na-empty"><b>${esc(t('fin.none'))}</b></div>`;
    const shown = filterParties(list, { q: S.q, chip: S.chip });
    if (!shown.length) return `<div class="na-empty">${esc(t('fin.noMatch'))}</div>`;
    return `<div class="na-list">${shown.map((p) => partyRow(p, d.today || today())).join('')}</div>`;
  }
  function limitLine(limit) {
    if (limit == null) return '';
    return `<p class="fin-limit"><span>${esc(t('fin.limitNote', { amount: money(limit) }))}</span>${isMgmt() ? ` <button type="button" class="link-btn" data-fin="limit">${esc(t('fin.limitChange'))}</button>` : ''}</p>`;
  }
  function listHtml() {
    const d = S.parties;
    if (!d) return S.err ? `<p class="na-note bad">${esc(S.err)}</p>` : `<p class="na-loading">${esc(t('fin.loading'))}</p>`;
    const tt = d.totals || {};
    return `<div class="fin" data-fin-screen="list">
      <p class="fin-lead">${esc(t('fin.lead'))}</p>
      ${S.err ? `<p class="na-note bad">${esc(S.err)}</p>` : ''}
      <div class="na-nums fin-tiles">${tile('owed', money(tt.owed || 0), t('fin.t.owed'))}${tile('overdue', money(tt.overdue || 0), t('fin.t.overdue'), tt.overdue > 0 ? 'bad' : '')}${tile('dueSoon', money(tt.dueSoon || 0), t('fin.t.dueSoon'), tt.dueSoon > 0 ? 'warn' : '')}${tile('paidMonth', money(tt.paidMonth || 0), t('fin.t.paidMonth'))}</div>
      <div class="na-toolbar fin-toolbar">
        <label class="na-find">${I('search')}<input type="search" data-fin-q value="${esc(S.q)}" placeholder="${esc(t('fin.find'))}" aria-label="${esc(t('fin.find'))}" autocomplete="off"></label>
        <div class="na-chips" role="group" aria-label="${esc(t('fin.chips'))}" data-fin-chips>${chipsHtml()}</div>
        <div class="fin-tb-acts"><button type="button" class="btn" data-fin="supplier-new">${I('plus')}${esc(t('fin.newSupplier'))}</button><button type="button" class="btn btn-primary na-main" data-fin="bill-new">${I('plus')}${esc(t('fin.newBill'))}</button></div>
      </div>
      <div data-fin-rows>${rowsHtml()}</div>
      ${limitLine(d.payLimit)}
    </div>`;
  }

  // ---------- One account ----------
  function factsText(p) {
    const f = [];
    if (p.kind !== 'house' && p.phone) f.push(t('fin.f.phone', { v: ltr(p.phone) }));
    if (p.whatsapp && (p.kind === 'house' || p.whatsapp !== p.phone)) f.push(t('fin.f.whatsapp', { v: ltr(p.whatsapp) }));
    if (p.termsDays > 0) f.push(P().plural('fin.f.terms', p.termsDays));
    else if (p.termsDays === 0) f.push(t('fin.f.cash'));
    if (p.email) f.push(ltr(p.email));
    return f.join(SEP());
  }
  /** What a statement line says. */
  function lineText(e, a) {
    if (e.kind === 'bill') {
      const bill = (a.bills || []).find((b) => b.id === e.id);
      const lines = (bill && bill.lines) || e.lines || [];
      const head = e.no ? t('fin.l.bill', { no: ref(e.no) }) : t('fin.l.billNoNo');
      const first = lines[0] ? `${lines[0].text}${lines.length > 1 ? ` ${t('fin.l.more', { n: lines.length - 1 })}` : ''}` : '';
      return [head, first].filter(Boolean).join(SEP());
    }
    if (e.kind === 'job') return [t('fin.l.job', { no: ref(e.orderNo) }), e.text].filter(Boolean).join(SEP());
    if (e.kind === 'payment') return [t('fin.l.payment'), placeName(e.placeId, a.places), e.ref ? ltr(e.ref) : ''].filter(Boolean).join(SEP());
    return [t('fin.l.return'), e.text].filter(Boolean).join(SEP());
  }
  function statementHtml(a) {
    const st = a.statement;
    const dr = esc(t('fin.c.drShort'));
    const cr = esc(t('fin.c.crShort'));
    const row = (cls, date, what, d, c, bal) => `<tr class="${cls}"><td>${esc(date)}</td><td>${what}</td><td data-l="${dr}">${d ? esc(money(d)) : ''}</td><td data-l="${cr}">${c ? esc(money(c)) : ''}</td><td><b>${esc(money(bal))}</b></td></tr>`;
    const lines = st.lines.map((e) => {
      const text = esc(lineText(e, a));
      const what = e.kind === 'bill' || e.kind === 'payment' ? `<button type="button" class="fin-link" data-fin="item" data-kind="${e.kind}" data-id="${esc(e.id)}">${text}</button>` : text;
      return row(`fin-line fin-${e.kind}`, dayText(e.date), what, e.debit, e.credit, e.balance);
    }).join('');
    const closeKey = st.closing > 0.004 ? 'owe' : st.closing < -0.004 ? 'ahead' : 'zero';
    return `<table class="fin-table">
      <thead><tr><th>${esc(t('fin.c.date'))}</th><th>${esc(t('fin.c.what'))}</th><th>${esc(t('fin.c.dr'))}</th><th>${esc(t('fin.c.cr'))}</th><th>${esc(t('fin.c.bal'))}</th></tr></thead>
      <tbody>
        ${row('fin-open', dayText(st.from), esc(t('fin.st.opening')), 0, 0, st.opening)}
        ${lines || `<tr class="fin-none"><td colspan="5">${esc(t('fin.st.empty'))}</td></tr>`}
        ${row('fin-close', '', esc(t(`fin.st.closing.${closeKey}`)), st.debit, st.credit, st.closing)}
      </tbody></table>
`;
  }
  function openBillsHtml(a) {
    const open = a.open || [];
    const day = a.today || today();
    if (!open.length) return `<p class="muted fin-allpaid">${esc(t('fin.open.none'))}</p>`;
    return `<div class="na-list fin-bills">${open.map((b) => {
      const st = b.overdue ? tag(t('fin.open.late', { date: dayText(b.dueDate) }), 'red') : b.paid > 0 ? tag(t('fin.open.part'), 'amber') : tag(t('fin.open.due', { date: dayText(b.dueDate) }), b.dueDate <= addDays(day, 7) ? 'amber' : '');
      const name = b.kind === 'job' ? t('fin.l.job', { no: ref(b.no) }) : b.no ? t('fin.l.bill', { no: ref(b.no) }) : t('fin.l.billNoNo');
      return `<div class="na-row" data-fin-open="${esc(b.id)}"><span class="fin-ico">${I('file')}</span>
        <div><b>${esc(name)}</b> ${st}<small>${esc([dayText(b.date), t('fin.open.total', { amount: money(b.total) })].join(SEP()))}</small></div>
        <div class="na-acts"><b class="fin-left">${esc(t('fin.open.left', { amount: money(b.left) }))}</b>${a.party.gone ? '' : `<button class="btn btn-sm" type="button" data-fin="pay" data-id="${esc(a.party.id)}" data-amount="${esc(b.left)}">${esc(t('fin.payBtn'))}</button>`}</div></div>`;
    }).join('')}</div>`;
  }
  // ---------- A printing house's account: its numbers, its price list, the jobs sent to it ----------
  const productOf = (id) => (S.products || []).find((x) => x.id === id) || null;
  const productName = (id) => { const x = productOf(id); return x ? P().tr(x.name) : String(id || ''); };
  /** A size's name ("M", «٣٢٥ مل»): sizes may carry a label or a name, in one language or both. */
  const sizeName = (productId, sizeId) => {
    if (!sizeId) return t('fin.hp.allSizes');
    const z = ((productOf(productId) || {}).sizes || []).find((x) => x.id === sizeId);
    const n = z && (z.label || z.name);
    return n ? P().tr(n) : String(sizeId);
  };
  function houseTiles(a) {
    const s = a.summary || {};
    const bal = round2(s.balance);
    const m = houseMonth(a.jobs, a.today || today());
    return `<div class="na-nums fin-tiles">
      ${tile('balance', money(Math.abs(bal)), t(bal < -0.004 ? 'fin.a.ahead.house' : 'fin.a.owe.house'), s.overdue > 0 ? 'bad' : '')}
      ${tile('jobsMonth', P().num(m.count), t('fin.h.jobsMonth'))}
      ${tile('costMonth', money(m.cost), t('fin.h.costMonth'))}
      ${tile('paidMonth', money(s.paidMonth || 0), t('fin.h.paidMonth'))}
    </div>`;
  }
  /** The price list in the order people look for it: by product name, "every size" first. */
  function priceRows(prices) {
    return (prices || []).map((x) => ({ ...x, key: priceKey(x), product: productName(x.productId), size: sizeName(x.productId, x.sizeId) }))
      .sort((a, b) => a.product.localeCompare(b.product) || (a.sizeId ? 1 : 0) - (b.sizeId ? 1 : 0) || a.size.localeCompare(b.size));
  }
  function pricesHtml(a) {
    const rows = priceRows(a.prices);
    const c = (k) => esc(t(`fin.hp.c.${k}`));
    const table = rows.length ? `<table class="fin-table fin-prices">
        <thead><tr><th>${c('product')}</th><th>${c('size')}</th><th>${c('first')}</th><th>${c('extra')}</th></tr></thead>
        <tbody>${rows.map((x) => `<tr data-fin-price="${esc(x.key)}">
          <td><button type="button" class="fin-link" data-fin="price" data-key="${esc(x.key)}"><bdi>${esc(x.product)}</bdi></button></td>
          <td>${esc(x.size)}</td>
          <td data-l="${c('first')}">${esc(money(x.first))}</td>
          <td data-l="${c('extra')}">${x.extra > 0 ? esc(money(x.extra)) : '—'}</td></tr>`).join('')}</tbody></table>`
      : `<p class="muted fin-allpaid" data-fin-noprices>${esc(t('fin.hp.none'))}</p>`;
    return `<div class="na-card fin-prices-card" data-fin-prices>
      <div class="fin-st-head"><h2 class="na-h2">${esc(t('fin.hp.title'))}</h2><button type="button" class="btn btn-sm" data-fin="price-new">${I('plus')}${esc(t('fin.hp.new'))}</button></div>
      <p class="muted small fin-card-note">${esc(t('fin.hp.note'))}</p>
      ${table}
    </div>`;
  }
  /** What a job was: "25 pieces، Classic T-Shirt M، 2 sides". */
  const jobWhat = (j) => [Number(j.pieces) > 1 ? P().plural('fin.j.pieces', Number(j.pieces)) : '', j.text || productName(j.productId), P().plural('fin.j.sides', Number(j.sides) || 1)].filter(Boolean).join(SEP());
  function jobTags(j) {
    const out = [];
    if (j.redo) out.push(j.amount > 0.004 ? tag(t('fin.j.redoCharged')) : tag(t('fin.j.redo'), 'red'));
    if (j.noPrice) out.push(`<span class="na-tag amber" data-fin-noprice>${esc(t('fin.j.noPrice'))}</span>`);
    if (j.state) out.push(tag(t(`fin.j.${j.state}`), j.state === 'away' ? 'blue' : 'green'));
    return out.join(' ');
  }
  /** A cost put right: what it was before, when that says something (a job that had no price simply had none). */
  const wasChanged = (j) => j.was != null && Math.abs(round2(j.was) - round2(j.amount)) > 0.004 && (j.was > 0.004 || Boolean(j.redo));
  function jobsHtml(a) {
    const rows = jobRows(a.jobs);
    const shown = rows.slice(0, S.jobsShown);
    const left = rows.length - shown.length;
    const list = shown.map((j) => {
      const was = wasChanged(j) ? t('fin.j.was', { amount: money(j.was) }) : '';
      const more = [was, j.note].filter(Boolean).join(SEP());
      return `<button type="button" class="na-row fin-jrow" data-fin="job" data-id="${esc(j.id)}" data-fin-job="${esc(j.id)}">
        <span class="fin-job-main"><span class="fin-job-head"><b>${esc(ltr(j.orderNo || ''))}</b> ${jobTags(j)}</span>
          <small>${esc([jobWhat(j), dayText(j.date)].filter(Boolean).join(SEP()))}</small>${more ? `<small class="fin-job-more"><bdi>${esc(more)}</bdi></small>` : ''}</span>
        <b class="fin-amt" data-fin-cost>${j.noPrice ? '—' : esc(money(j.amount))}</b>
      </button>`;
    }).join('');
    return `<div class="na-card fin-jobs-card" data-fin-jobs>
      <h2 class="na-h2">${esc(t('fin.j.title'))}</h2>
      ${rows.length ? `<div class="na-list fin-jobs">${list}</div>` : `<p class="muted fin-allpaid">${esc(t('fin.j.none'))}</p>`}
      ${left > 0 ? `<p class="fin-more"><button type="button" class="btn" data-fin="jobs-more">${esc(t('fin.j.more', { n: P().num(Math.min(left, JOBS_PAGE)) }))}</button></p>` : ''}
      <p class="na-note fin-card-note">${esc(t('fin.j.note'))}</p>
    </div>`;
  }
  function accountHtml() {
    const a = S.account;
    if (!a) return `<div class="fin"><div class="fin-top">${backBtn('back')}</div>${S.err ? `<p class="na-note bad">${esc(S.err)}</p>` : `<p class="na-loading">${esc(t('fin.loading'))}</p>`}</div>`;
    const p = a.party;
    const s = a.summary || {};
    const k = p.kind === 'house' ? 'house' : 'supplier';
    const bal = round2(s.balance);
    const st = a.statement;
    const per = S.period;
    const qs = new URLSearchParams({ from: st.from, to: st.to, lang: P().lang }).toString();
    const facts = factsText(p);
    return `<div class="fin" data-fin-screen="account" data-party="${esc(p.id)}">
      <div class="fin-top">${backBtn('back')}</div>
      <h1 class="fin-h1"><bdi>${esc(p.name)}</bdi></h1>
      ${S.err ? `<p class="na-note bad">${esc(S.err)}</p>` : ''}
      <div class="fin-head"><div class="fin-facts">${tag(partyLabel(p), k === 'house' ? 'blue' : '')}${p.gone ? ` ${tag(t('fin.gone'))}` : p.archived ? ` ${tag(t('fin.archived'))}` : ''}${facts ? ` <span class="muted">${esc(facts)}</span>` : ''}</div>
        ${p.gone ? '' : `<div class="fin-actions"><button type="button" class="btn btn-primary" data-fin="bill-new" data-id="${esc(p.id)}">${I('plus')}${esc(t('fin.newBillBtn'))}</button><button type="button" class="btn" data-fin="pay" data-id="${esc(p.id)}">${esc(t('fin.payBtn'))}</button><button type="button" class="btn" data-fin="return">${esc(t('fin.returnBtn'))}</button><button type="button" class="btn" data-fin="edit">${esc(t('fin.editBtn'))}</button></div>`}</div>
      ${k === 'house' ? houseTiles(a) : `<div class="na-nums fin-tiles">
        ${tile('balance', money(Math.abs(bal)), t(bal < -0.004 ? `fin.a.ahead.${k}` : `fin.a.owe.${k}`))}
        ${tile('overdue', money(s.overdue || 0), s.overdue > 0 && s.oldestOverdue ? t('fin.a.late', { date: dayText(s.oldestOverdue) }) : t('fin.a.noLate'), s.overdue > 0 ? 'bad' : '')}
        ${tile('bought', money(s.boughtYear || 0), t(`fin.a.bought.${k}`))}
        ${tile('paid', money(s.paidYear || 0), t('fin.a.paidYear'))}
      </div>`}
      ${k === 'house' ? `<div class="fin-two${p.gone ? ' one' : ''}">${p.gone ? '' : pricesHtml(a)}${jobsHtml(a)}</div>` : ''}
      <div class="na-card fin-statement">
        <div class="fin-st-head"><h2 class="na-h2">${esc(t('fin.st.title'))}</h2>
          <div class="na-chips" role="group" aria-label="${esc(t('fin.st.title'))}">${['month', '90', 'year', 'custom'].map((key) => `<button type="button" class="na-chip${(S.custom ? 'custom' : per.key) === key ? ' on' : ''}" data-fin-period="${key}" aria-pressed="${(S.custom ? 'custom' : per.key) === key}">${esc(t(`fin.p.${key}`))}</button>`).join('')}</div>
          <div class="fin-share"><button type="button" class="btn btn-sm" data-fin="print">${I('print')}${esc(t('fin.share.print'))}</button><button type="button" class="btn btn-sm" data-fin="wa">${I('wa')}${esc(t('fin.share.wa'))}</button><button type="button" class="btn btn-sm" data-fin-excel data-download="/api/admin/parties/${encodeURIComponent(p.id)}/statement.csv?${esc(qs)}">${I('file')}${esc(t('fin.share.excel'))}</button></div>
        </div>
        ${S.custom ? `<div class="fin-period na-form"><div class="fin-period-in"><label>${esc(t('fin.p.from'))}<input type="date" data-fin-from value="${esc(per.from || st.from)}" dir="ltr"></label><label>${esc(t('fin.p.to'))}<input type="date" data-fin-to value="${esc(per.to || st.to)}" dir="ltr"></label><button type="button" class="btn" data-fin="period-show">${esc(t('fin.p.show'))}</button></div><p class="na-note bad" data-fin-period-err hidden></p></div>` : ''}
        <p class="muted small fin-range">${esc(t('fin.p.range', { from: dayText(st.from, { year: true }), to: dayText(st.to, { year: true }) }))}</p>
        ${statementHtml(a)}
      </div>
      <div class="na-card fin-open-card"><h2 class="na-h2">${esc(t('fin.open.title'))}</h2>${openBillsHtml(a)}</div>
      ${limitLine(a.payLimit)}
    </div>`;
  }
  const backBtn = (act) => `<button type="button" class="btn btn-sm fin-back" data-fin="${act}">${I('back')}<span>${esc(t('fin.back'))}</span></button>`;

  // ---------- A new purchase bill ----------
  const newLine = () => ({ text: '', qty: '1', unit: '', price: '' });
  function partyById(id) {
    const list = (S.parties && S.parties.parties) || [];
    return list.find((p) => p.id === id) || (S.account && S.account.party.id === id ? S.account.party : null);
  }
  const defaultDue = (date, p) => addDays(date, p && p.termsDays > 0 ? p.termsDays : 30);
  function startBill(partyId) {
    const p = partyById(partyId);
    const date = today();
    S.bill = {
      partyId: p ? p.id : '', no: '', date, note: '', lines: [newLine()],
      mode: p && p.termsDays > 0 ? 'credit' : 'all', placeId: defaultPlace(S.parties && S.parties.places), part: '', dueDate: defaultDue(date, p), dueTyped: false,
    };
    S.billErr = null;
    S.billBack = S.view === 'account' ? 'account' : 'list';
    S.view = 'bill';
  }
  function billHtml() {
    const d = S.bill;
    const data = S.parties;
    if (!d || !data) return `<p class="na-loading">${esc(t('fin.loading'))}</p>`;
    const list = data.parties.filter((p) => !p.gone && (!p.archived || p.id === d.partyId));
    const group = (kind, key) => {
      const g = list.filter((p) => p.kind === kind).sort((a, b) => String(a.name).localeCompare(String(b.name)));
      return g.length ? `<optgroup label="${esc(t(key))}">${g.map((p) => `<option value="${esc(p.id)}"${p.id === d.partyId ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</optgroup>` : '';
    };
    const places = livePlaces(data.places);
    const placeSel = () => `<select data-b="placeId" aria-label="${esc(t('fin.b.place'))}" class="fin-in">${places.map((p) => `<option value="${esc(p.id)}"${p.id === d.placeId ? ' selected' : ''}>${esc(P().tr(p.name))}</option>`).join('')}</select>`;
    const dueIn = `<input type="date" class="fin-in" data-b="dueDate" value="${esc(d.dueDate)}" min="${esc(d.date)}" dir="ltr" aria-label="${esc(t('fin.b.due'))}">`;
    const radio = (v) => `<input type="radio" name="fin-mode" value="${v}" data-b="mode"${d.mode === v ? ' checked' : ''}>`;
    const col = (k) => esc(t(`fin.b.c.${k}`));
    const lines = d.lines.map((l, i) => `<tr data-line="${i}">
        <td class="fin-lc-text"><label><span class="fin-cl">${col('text')}</span><input type="text" data-l="text" data-i="${i}" name="line-${i}-text" value="${esc(l.text)}" maxlength="120" dir="auto" placeholder="${esc(t('fin.b.textPh'))}" aria-label="${col('text')} ${i + 1}"></label></td>
        <td><label><span class="fin-cl">${col('qty')}</span><input type="text" inputmode="decimal" data-l="qty" data-i="${i}" name="line-${i}-qty" value="${esc(l.qty)}" maxlength="12" dir="ltr" autocomplete="off" aria-label="${col('qty')} ${i + 1}"></label></td>
        <td><label><span class="fin-cl">${col('unit')}</span><input type="text" data-l="unit" data-i="${i}" value="${esc(l.unit)}" maxlength="20" dir="auto" placeholder="${esc(t('fin.b.unitPh'))}" aria-label="${col('unit')} ${i + 1}"></label></td>
        <td><label><span class="fin-cl">${col('price')}</span><input type="text" inputmode="decimal" data-l="price" data-i="${i}" name="line-${i}-price" value="${esc(l.price)}" maxlength="14" dir="ltr" autocomplete="off" aria-label="${col('price')} ${i + 1}"></label></td>
        <td class="fin-lt"><span class="fin-cl">${col('total')}</span><b data-lt="${i}"></b></td>
        <td class="fin-ldel">${d.lines.length > 1 ? `<button type="button" class="btn btn-sm" data-fin="line-del" data-i="${i}" aria-label="${esc(t('fin.b.del', { n: i + 1 }))}" title="${esc(t('fin.b.del', { n: i + 1 }))}">${I('x')}</button>` : ''}</td>
      </tr>`).join('');
    return `<div class="fin" data-fin-screen="bill">
      <div class="fin-top">${backBtn('bill-cancel')}</div>
      <h1 class="fin-h1">${esc(t('fin.b.title'))}</h1>
      <form class="na-card na-form fin-bill" data-fin-bill novalidate>
        ${list.length ? '' : `<p class="na-note warn">${esc(t('fin.b.noParties'))}</p>`}
        <div class="fin-grid3">
          <label>${esc(t('fin.b.party'))}<select data-b="partyId" name="partyId"><option value="">${esc(t('fin.b.pick'))}</option>${group('supplier', 'fin.b.groupSup')}${group('house', 'fin.b.groupHouse')}</select></label>
          <label>${esc(t('fin.b.no'))}<input type="text" data-b="no" value="${esc(d.no)}" maxlength="40" dir="ltr" autocomplete="off"></label>
          <label>${esc(t('fin.b.date'))}<input type="date" data-b="date" name="date" value="${esc(d.date)}" dir="ltr" required></label>
        </div>
        <table class="fin-table fin-lines"><caption class="fin-sr">${esc(t('fin.b.lines'))}</caption><thead><tr><th>${col('text')}</th><th>${col('qty')}</th><th>${col('unit')}</th><th>${col('price')}</th><th>${col('total')}</th><th><span class="fin-sr">${esc(t('fin.b.del', { n: '' }))}</span></th></tr></thead><tbody>${lines}</tbody></table>
        <button type="button" class="btn btn-sm fin-add" data-fin="line-add">${I('plus')}${esc(t('fin.b.add'))}</button>
        <div class="fin-totals" data-fin-totals></div>
        <fieldset class="fin-pay"><legend>${esc(t('fin.b.how'))}</legend>
          <div class="fin-opt"><label>${radio('all')} ${esc(t('fin.b.all'))}</label><span class="fin-sub">${esc(t('fin.b.from'))} ${placeSel()}</span></div>
          <div class="fin-opt"><label>${radio('credit')} ${esc(t('fin.b.credit'))}</label><span class="fin-sub">${dueIn}</span></div>
          <div class="fin-opt"><label>${radio('part')} ${esc(t('fin.b.part'))}</label><span class="fin-sub"><input type="text" class="fin-in" inputmode="decimal" data-b="part" name="part" value="${esc(d.part)}" dir="ltr" autocomplete="off" aria-label="${esc(t('fin.b.partAmount'))}"> ${esc(t('fin.b.from'))} ${placeSel()}</span><span class="fin-sub" data-fin-rest></span><span class="fin-sub">${dueIn}</span></div>
        </fieldset>
        <label>${esc(t('fin.b.note'))}<textarea data-b="note" rows="2" maxlength="300" dir="auto">${esc(d.note)}</textarea></label>
        <div data-fin-wait-box></div>
        <p class="na-note bad" data-fin-err role="alert" hidden></p>
        <div class="na-savebar"><button type="button" class="btn" data-fin="bill-cancel">${esc(t('me.cancel'))}</button><button type="submit" class="btn btn-primary" data-fin-save${S.saving ? ' disabled' : ''}>${esc(t('fin.b.save'))}</button></div>
      </form>
    </div>`;
  }
  /** The parts of the bill form that follow what is typed: line totals, the totals, the rest on credit, the approval note. */
  function billLive() {
    const box = root().querySelector('[data-fin-bill]');
    const d = S.bill;
    if (!box || !d) return;
    const sums = billSums(d.lines);
    sums.rows.forEach((r, i) => { const el = box.querySelector(`[data-lt="${i}"]`); if (el) el.textContent = r.ok ? money(r.total) : '—'; });
    box.querySelector('[data-fin-totals]').innerHTML = `<div class="t"><span>${esc(t('fin.b.total'))}</span><b data-fin-total>${esc(money(sums.total))}</b></div>`;
    const part = amountOf(d.part);
    const rest = part !== undefined && part < sums.total ? round2(sums.total - part) : null;
    box.querySelector('[data-fin-rest]').textContent = rest != null ? t('fin.b.rest', { amount: money(rest) }) : '';
    const now = d.mode === 'all' ? sums.total : d.mode === 'part' && part !== undefined ? part : 0;
    const limit = S.parties ? S.parties.payLimit : null;
    // (The day's payments to the same account count together, as the server counts them.)
    const before = now > 0 && S.account && S.account.party.id === d.partyId ? paidThatDay(S.account.statement.lines, d.date) : 0;
    const wait = limit != null && !isMgmt() && now > 0 && round2(now + before) > Number(limit);
    const waitText = !wait ? '' : now > Number(limit) ? t('fin.b.wait', { amount: money(now), limit: money(limit) }) : t('fin.b.waitDay', { amount: money(before), limit: money(limit) });
    box.querySelector('[data-fin-wait-box]').innerHTML = wait ? `<p class="na-note warn" data-fin-wait>${esc(waitText)}</p>` : '';
    const save = box.querySelector('[data-fin-save]');
    save.textContent = t(wait ? 'fin.b.send' : 'fin.b.save');
    box.querySelectorAll('.fin-opt').forEach((x) => x.classList.toggle('on', Boolean(x.querySelector('input[type="radio"]:checked'))));
  }
  function billError(r) {
    S.billErr = r;
    const box = root().querySelector('[data-fin-err]');
    if (!box) return;
    box.textContent = r ? (r.message || t(r.error, r.n ? { n: r.n } : undefined)) : '';
    box.hidden = !r;
    root().querySelectorAll('[data-fin-bill] [aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
    if (r && r.field) {
      const el = root().querySelector(`[data-fin-bill] [name="${CSS.escape(r.field)}"]`) || (r.field === 'placeId' ? root().querySelector('[data-fin-bill] [data-b="placeId"]') : null);
      if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); }
    }
  }
  async function saveBill() {
    const d = S.bill;
    if (!d || S.saving) return;
    const r = checkBill(d);
    if (r.error) return billError(r);
    billError(null);
    S.saving = true;
    const btn = root().querySelector('[data-fin-save]');
    if (btn) btn.disabled = true;
    try {
      await send('/api/admin/bills', 'POST', r.body);
      await openAccount(d.partyId);
      toast(t('fin.b.saved'));
    } catch (e) {
      if (e.status === 401) throw e;
      // (Sent for Management's approval: said already; back to the account, where nothing changed yet.)
      if (pending(e)) await openAccount(d.partyId);
      else billError({ message: e.message });
    } finally {
      S.saving = false;
      const b = root().querySelector('[data-fin-save]');
      if (b) b.disabled = false;
    }
  }

  // ---------- Drawing the tab ----------
  function renderParties() {
    const box = root();
    if (!box) return;
    const dash = $('dash');
    if (dash) dash.classList.toggle('fin-inner', S.view !== 'list');
    if (!can('payables')) { box.innerHTML = ''; return; }
    box.innerHTML = S.view === 'account' ? accountHtml() : S.view === 'bill' ? billHtml() : listHtml();
    if (S.view === 'bill') billLive();
    drawn.parties = sigParties();
  }
  const sigParties = () => JSON.stringify([P().lang, S.view, S.err, S.view === 'account' ? S.account : S.parties, S.custom, S.period, isMgmt()]);
  /** Typing in this tab (a box, a list): the 15-second refresh leaves it as it is. */
  const typingIn = (box) => {
    const a = document.activeElement;
    return Boolean(box && a && box.contains(a) && a.matches && a.matches('input, select, textarea'));
  };
  async function loadList() {
    S.parties = await o.api('/api/admin/parties');
  }
  async function loadAccount() {
    const q = new URLSearchParams();
    if (S.period.from) q.set('from', S.period.from);
    if (S.period.to) q.set('to', S.period.to);
    S.account = await o.api(`/api/admin/parties/${encodeURIComponent(S.partyId)}${q.toString() ? `?${q}` : ''}`);
    // A printing house's price list names products: their names and sizes, read once (the list comes with the account).
    const p = S.account.party;
    if (p.kind === 'house' && !p.gone && p.houseId && !S.products) {
      try {
        S.products = (await o.api(`/api/admin/houses/${encodeURIComponent(p.houseId)}/prices`)).products || [];
      } catch (e) {
        if (e.status === 401) throw e; // (else the ids for now; read again on the next refresh)
      }
    }
  }
  async function load() {
    try {
      if (S.view === 'account') await loadAccount();
      else await loadList();
      S.err = '';
    } catch (e) {
      if (e.status === 401 || e.ownerOnly) throw e;
      S.err = e.message || t('fin.loadFailed');
      // (An account gone meanwhile: back to the list.)
      if (S.view === 'account' && e.status === 404) {
        S.view = 'list';
        S.account = null;
        await loadList().catch(() => {});
      }
    }
  }
  async function openAccount(id) {
    S.view = 'account';
    if (S.partyId !== id) {
      S.custom = false;
      S.period = { key: '90', ...periodOf('90', today()) };
      S.jobsShown = JOBS_PAGE;
    }
    S.partyId = id;
    // (Never the old numbers for a moment: "Loading…" until the account's answer is in.)
    S.account = null;
    S.bill = null;
    renderParties();
    await load();
    renderParties();
    window.scrollTo(0, 0);
  }
  async function backToList() {
    S.view = 'list';
    S.partyId = null;
    S.account = null;
    S.bill = null;
    S.parties = null;
    renderParties();
    await load();
    renderParties();
    window.scrollTo(0, 0);
  }
  /** The account's answer for a payment / a return from the list (its open bills, its balance). */
  async function accountFor(id) {
    if (S.account && S.account.party.id === id) return S.account;
    return o.api(`/api/admin/parties/${encodeURIComponent(id)}`);
  }
  async function afterChange() {
    await load();
    renderParties();
  }

  // ---------- Dialogs: payment, return, supplier details, a bill or a payment from the statement ----------
  async function payDialog(id, amount) {
    let a;
    try { a = await accountFor(id); } catch (e) { if (e.status === 401) throw e; return toast(e.message, 'error'); }
    const p = a.party;
    const owed = round2((a.summary || {}).balance);
    const limit = a.payLimit;
    const r = await modal({
      title: t('fin.pay.title', { name: p.name }),
      note: owed > 0.004 ? t('fin.pay.owed', { amount: money(owed) }) : '',
      fields: [
        { row: [{ key: 'amount', label: t('fin.pay.amount'), type: 'amount', value: amount ? String(amount) : '' }, { key: 'placeId', label: t('fin.pay.from'), type: 'select', options: placeOptions(a.places), value: defaultPlace(a.places) }] },
        { row: [{ key: 'date', label: t('fin.pay.date'), type: 'date', value: today() }, { key: 'ref', label: t('fin.pay.ref'), dir: 'ltr', maxlength: 60 }] },
        { key: 'note', label: t('fin.pay.note'), type: 'textarea' },
      ],
      ok: t('fin.pay.save'),
      live: (v) => {
        const n = amountOf(v.amount);
        if (n === undefined) return { ok: t('fin.pay.save') };
        const al = allocate(a.open, n);
        const after = round2(owed - n);
        // (The limit counts the day's payments to them together, as the server does.)
        const before = paidThatDay(a.statement && a.statement.lines, v.date);
        const wait = !isMgmt() && round2(n + before) > Number(limit);
        const waitText = !wait ? '' : n > Number(limit) ? t('fin.pay.wait', { limit: money(limit) }) : t('fin.pay.waitDay', { amount: money(before), limit: money(limit) });
        return {
          ok: t(wait ? 'fin.send' : 'fin.pay.save'),
          html: `${al.rows.length ? `<div><b class="small">${esc(t('fin.pay.alloc'))}</b><div class="na-list fin-alloc">${al.rows.map((x) => `<div class="na-row"><div><b>${esc(x.kind === 'job' ? t('fin.l.job', { no: ref(x.no) }) : x.no ? t('fin.l.bill', { no: ref(x.no) }) : t('fin.l.billNoNo'))}</b><small>${esc(t('fin.open.left', { amount: money(x.left) }))}</small></div><b>${esc(money(x.take))}</b></div>`).join('')}</div></div>` : ''}
            ${waitText ? `<p class="na-note warn" data-fin-wait>${esc(waitText)}</p>` : ''}
            <p class="muted small fin-after" data-fin-after>${esc(after > 0.004 ? t('fin.pay.after.owe', { amount: money(after) }) : after < -0.004 ? t('fin.pay.after.ahead', { amount: money(-after) }) : t('fin.pay.after.zero'))}</p>`,
        };
      },
      submit: async (v) => {
        const n = amountOf(v.amount);
        if (n === undefined) return { error: t('fin.e.amount'), field: 'amount' };
        if (!v.placeId) return { error: t('fin.e.place'), field: 'placeId' };
        if (!isDay(v.date)) return { error: t('fin.e.date'), field: 'date' };
        await send('/api/admin/supplier-payments', 'POST', { partyId: p.id, amount: n, date: v.date, placeId: v.placeId, ...(v.ref.trim() ? { ref: v.ref.trim() } : {}), ...(v.note.trim() ? { note: v.note.trim() } : {}) });
        return 'saved';
      },
    });
    // (The numbers redrawn first, then "saved": what is said is what is on the screen.)
    if (r) await afterChange();
    if (r === 'saved') toast(t('fin.pay.saved'));
  }
  async function returnDialog() {
    const a = S.account;
    if (!a) return;
    const p = a.party;
    const limit = a.payLimit;
    const r = await modal({
      title: t('fin.ret.title', { name: p.name }),
      fields: [
        { key: 'amount', label: t('fin.ret.amount'), type: 'amount' },
        { key: 'text', label: t('fin.ret.text'), placeholder: t('fin.ret.textPh'), maxlength: 160 },
        { key: 'date', label: t('fin.pay.date'), type: 'date', value: today() },
      ],
      ok: t('fin.ret.save'),
      live: (v) => {
        const n = amountOf(v.amount);
        const wait = n !== undefined && !isMgmt() && n > Number(limit);
        return { ok: t(wait ? 'fin.send' : 'fin.ret.save'), html: n === undefined ? '' : waitNote('fin.ret.wait', n, limit) };
      },
      submit: async (v) => {
        const n = amountOf(v.amount);
        if (n === undefined) return { error: t('fin.e.amount'), field: 'amount' };
        if (!v.text.trim()) return { error: t('fin.e.text'), field: 'text' };
        if (!isDay(v.date)) return { error: t('fin.e.date'), field: 'date' };
        await send('/api/admin/supplier-returns', 'POST', { partyId: p.id, amount: n, date: v.date, text: v.text.trim() });
        return 'saved';
      },
    });
    // (The numbers redrawn first, then "saved": what is said is what is on the screen.)
    if (r) await afterChange();
    if (r === 'saved') toast(t('fin.ret.saved'));
  }
  function termsOf(v) {
    const s = latin(v).trim();
    if (s === '') return { ok: true, value: '' };
    const n = Number(s);
    return Number.isInteger(n) && n >= 0 && n <= 365 ? { ok: true, value: n } : { ok: false };
  }
  async function supplierDialog(p) {
    const house = Boolean(p && p.kind === 'house');
    const fields = house ? [
      { key: 'termsDays', label: t('fin.sup.terms'), inputmode: 'numeric', dir: 'ltr', value: p.termsDays != null ? String(p.termsDays) : '', maxlength: 3 },
      { key: 'note', label: t('fin.sup.noteHouse'), type: 'textarea', value: p.note || '' },
      { key: 'archived', label: t('fin.sup.archived'), type: 'check', value: Boolean(p.archived) },
    ] : [
      { key: 'name', label: t('fin.sup.name'), value: (p && p.name) || '', maxlength: 80 },
      { row: [{ key: 'phone', label: t('fin.sup.phone'), dir: 'ltr', inputmode: 'tel', value: (p && p.phone) || '', maxlength: 30 }, { key: 'whatsapp', label: t('fin.sup.whatsapp'), dir: 'ltr', inputmode: 'tel', value: (p && p.whatsapp) || '', maxlength: 30 }] },
      { key: 'termsDays', label: t('fin.sup.terms'), inputmode: 'numeric', dir: 'ltr', value: p && p.termsDays != null ? String(p.termsDays) : '', maxlength: 3 },
      { key: 'email', label: t('fin.sup.email'), dir: 'ltr', inputmode: 'email', value: (p && p.email) || '', maxlength: 120 },
      { key: 'note', label: t('fin.sup.note'), type: 'textarea', placeholder: t('fin.sup.notePh'), value: (p && p.note) || '' },
      ...(p ? [{ key: 'archived', label: t('fin.sup.archived'), type: 'check', value: Boolean(p.archived) }] : []),
    ];
    return modal({
      title: p ? t('fin.sup.titleEdit', { name: p.name }) : t('fin.sup.titleNew'),
      note: house ? t('fin.sup.houseNote') : '',
      fields,
      ok: t('fin.sup.save'),
      submit: async (v) => {
        const terms = termsOf(v.termsDays);
        if (!terms.ok) return { error: t('fin.e.terms'), field: 'termsDays' };
        let body;
        if (house) body = { termsDays: terms.value, note: v.note.trim(), archived: v.archived === true };
        else {
          if (!v.name.trim()) return { error: t('fin.e.name'), field: 'name' };
          const email = v.email.trim();
          if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: t('fin.e.email'), field: 'email' };
          body = { name: v.name.trim(), phone: digitsOnly(v.phone), whatsapp: digitsOnly(v.whatsapp), email, termsDays: terms.value, note: v.note.trim(), ...(p ? { archived: v.archived === true } : {}) };
        }
        const saved = p ? await send(`/api/admin/parties/${encodeURIComponent(p.id)}`, 'PUT', body) : await send('/api/admin/parties', 'POST', body);
        return { saved };
      },
    });
  }
  async function newSupplier() {
    const r = await supplierDialog(null);
    if (r && r.saved && r.saved.id) {
      await loadList().catch(() => {});
      await openAccount(r.saved.id);
      toast(t('fin.sup.saved'));
    }
  }
  async function editParty() {
    if (!S.account) return;
    const r = await supplierDialog(S.account.party);
    if (r && r.saved) { await afterChange(); toast(t('fin.sup.saved')); }
  }
  /** A bill or a payment opened from the statement: what it was; cancel the bill, or (Management) take the payment back. */
  async function itemDialog(kind, id) {
    const a = S.account;
    if (!a) return;
    const dl = (rows) => `<dl class="fin-dl">${rows.filter(Boolean).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
    if (kind === 'bill') {
      const b = (a.bills || []).find((x) => x.id === id);
      const e = a.statement.lines.find((x) => x.id === id);
      if (!b && !e) return;
      const bill = b || { no: e.no, date: e.date, dueDate: e.dueDate, lines: e.lines || [], total: e.debit };
      const body = `${dl([[t('fin.bd.date'), esc(dayText(bill.date, { year: true }))], bill.dueDate ? [t('fin.bd.due'), esc(dayText(bill.dueDate, { year: true }))] : null, bill.note ? [t('fin.b.note'), `<bdi>${esc(bill.note)}</bdi>`] : null])}
        <table class="fin-table fin-bill-lines"><thead><tr><th>${esc(t('fin.b.c.text'))}</th><th>${esc(t('fin.b.c.qty'))}</th><th>${esc(t('fin.b.c.price'))}</th><th>${esc(t('fin.b.c.total'))}</th></tr></thead><tbody>
        ${(bill.lines || []).map((l) => `<tr><td><bdi>${esc(l.text)}</bdi></td><td>${esc(`${P().num(l.qty)}${l.unit ? ` ${l.unit}` : ''}`)}</td><td>${esc(money(l.price))}</td><td>${esc(money(l.total != null ? l.total : round2(l.qty * l.price)))}</td></tr>`).join('')}</tbody></table>
        <div class="fin-totals"><div class="t"><span>${esc(t('fin.b.total'))}</span><b>${esc(money(bill.total))}</b></div></div>`;
      const go = await modal({
        title: bill.no ? t('fin.l.bill', { no: ref(bill.no) }) : t('fin.l.billNoNo'),
        body, wide: true,
        extra: a.party.gone ? '' : `<button type="button" class="btn btn-danger" data-fin-void>${esc(t('fin.bd.cancel'))}</button>`,
        onClick: (ev, m) => { if (ev.target.closest('[data-fin-void]')) m.finish('void'); },
      });
      if (go !== 'void') return;
      const sure = await o.ask({ title: t('fin.bd.ask'), note: t('fin.bd.askNote'), fields: [], ok: t('fin.bd.cancel'), danger: true });
      if (!sure) return;
      let done = false;
      try {
        await send(`/api/admin/bills/${encodeURIComponent(id)}`, 'DELETE');
        done = true;
      } catch (err) {
        if (err.status === 401) throw err;
        if (!pending(err)) toast(err.message, 'error');
      }
      await afterChange();
      if (done) toast(t('fin.bd.cancelled'));
      return;
    }
    const e = a.statement.lines.find((x) => x.id === id && x.kind === 'payment');
    if (!e) return;
    const body = dl([[t('fin.pay.amount'), esc(money(e.credit))], [t('fin.bd.date'), esc(dayText(e.date, { year: true }))], [t('fin.pd.place'), esc(placeName(e.placeId, a.places))], e.ref ? [t('fin.pd.ref'), `<bdi dir="ltr">${esc(e.ref)}</bdi>`] : null, e.note ? [t('fin.b.note'), `<bdi>${esc(e.note)}</bdi>`] : null]);
    const go = await modal({
      title: t('fin.l.payment'), body,
      extra: isMgmt() ? `<button type="button" class="btn btn-danger" data-fin-undo>${esc(t('fin.pd.undo'))}</button>` : '',
      onClick: (ev, m) => { if (ev.target.closest('[data-fin-undo]')) m.finish('undo'); },
    });
    if (go !== 'undo') return;
    const sure = await o.ask({ title: t('fin.pd.ask'), note: t('fin.pd.askNote'), fields: [], ok: t('fin.pd.undo'), danger: true });
    if (!sure) return;
    let done = false;
    try {
      await send(`/api/admin/supplier-payments/${encodeURIComponent(id)}`, 'DELETE');
      done = true;
    } catch (err) {
      if (err.status === 401) throw err;
      if (!pending(err)) toast(err.message, 'error');
    }
    await afterChange();
    if (done) toast(t('fin.pd.undone'));
  }
  /**
   * A line of a printing house's price list, new or changed (or removed): the product, its size («كل المقاسات» first),
   * what the house charges for one piece with one printed side and for each extra side. Saving sends the whole list.
   */
  async function priceDialog(key) {
    const a = S.account;
    if (!a || a.party.kind !== 'house' || a.party.gone) return;
    const p = a.party;
    const list = a.prices || [];
    const line = key ? list.find((x) => priceKey(x) === key) : null;
    if (key && !line) return;
    const products = (S.products || []).map((x) => ({ v: x.id, label: P().tr(x.name) })).sort((x, y) => x.label.localeCompare(y.label));
    // (A line whose product is no longer listed keeps its own name.)
    if (line && !products.some((x) => x.v === line.productId)) products.unshift({ v: line.productId, label: productName(line.productId) });
    const sizeOptions = (productId) => {
      const opts = [{ v: '', label: t('fin.hp.allSizes') }, ...((productOf(productId) || {}).sizes || []).map((z) => ({ v: z.id, label: sizeName(productId, z.id) }))];
      // (The line's own size, even when the product no longer lists it.)
      if (line && line.sizeId && productId === line.productId && !opts.some((x) => x.v === line.sizeId)) opts.push({ v: line.sizeId, label: sizeName(productId, line.sizeId) });
      return opts;
    };
    const optHtml = (opts, value) => opts.map((x) => `<option value="${esc(x.v)}"${String(x.v) === String(value || '') ? ' selected' : ''}>${esc(x.label)}</option>`).join('');
    let shownFor = line ? line.productId : '';
    const putPrices = (prices) => send(`/api/admin/houses/${encodeURIComponent(p.houseId)}/prices`, 'PUT', { prices });
    const r = await modal({
      title: line ? t('fin.hp.titleEdit', { product: productName(line.productId) }) : t('fin.hp.titleNew', { name: p.name }),
      fields: [
        { row: [
          { key: 'productId', label: t('fin.hp.product'), type: 'select', value: line ? line.productId : '', options: [{ v: '', label: t('fin.b.pick') }, ...products] },
          { key: 'sizeId', label: t('fin.hp.size'), type: 'select', value: line ? line.sizeId || '' : '', options: sizeOptions(line ? line.productId : '') },
        ] },
        { row: [
          { key: 'first', label: t('fin.hp.first'), type: 'amount', value: line ? String(line.first) : '' },
          { key: 'extra', label: t('fin.hp.extra'), type: 'amount', value: line && line.extra > 0 ? String(line.extra) : '' },
        ] },
      ],
      ok: t('fin.hp.save'),
      extra: line ? `<button type="button" class="btn btn-danger" data-fin-drop>${esc(t('fin.hp.drop'))}</button>` : '',
      onClick: (ev, m) => { if (ev.target.closest('[data-fin-drop]')) m.finish('drop'); },
      live: (v, dlg) => {
        // (Another product: its own sizes, «كل المقاسات» chosen again.)
        if (v.productId !== shownFor) {
          shownFor = v.productId;
          const sel = dlg.querySelector('select[name="sizeId"]');
          if (sel) sel.innerHTML = optHtml(sizeOptions(v.productId), '');
        }
        const first = amountOf(v.first, { min: 0, max: 1e6 });
        const extra = String(v.extra || '').trim() ? amountOf(v.extra, { min: 0, max: 1e6 }) : 0;
        if (first === undefined || extra === undefined) return {};
        return { html: `<p class="muted small fin-after" data-fin-example>${esc(t('fin.hp.example', { amount: money(first + extra) }))}</p>` };
      },
      submit: async (v) => {
        if (!v.productId) return { error: t('fin.hp.e.product'), field: 'productId' };
        const first = amountOf(v.first, { min: 0, max: 1e6 });
        if (first === undefined) return { error: t('fin.hp.e.first'), field: 'first' };
        const extra = String(v.extra || '').trim() ? amountOf(v.extra, { min: 0, max: 1e6 }) : 0;
        if (extra === undefined) return { error: t('fin.hp.e.extra'), field: 'extra' };
        const out = putPrice(list, { productId: v.productId, sizeId: v.sizeId || null, first, extra }, line ? key : null);
        if (out.error) return { error: t(out.error), field: 'sizeId' };
        await putPrices(out.prices);
        return 'saved';
      },
    });
    if (r === 'drop') {
      let dropped = false;
      try {
        await putPrices(dropPrice(list, key));
        dropped = true;
      } catch (err) {
        if (err.status === 401) throw err;
        if (!pending(err)) toast(err.message, 'error');
      }
      // (The list redrawn first, then "removed": what is said is what is on the screen.)
      await afterChange();
      if (dropped) toast(t('fin.hp.dropped'));
      return;
    }
    // (The list redrawn first, then "saved": what is said is what is on the screen.)
    if (r) await afterChange();
    if (r === 'saved') toast(t('fin.hp.saved'));
  }
  /**
   * A job sent to a printing house: what it was, and its cost put right when it comes back (or set when the house had no
   * price for it), with a note. The cost the price list gives now is offered for a job without one.
   */
  async function jobDialog(id) {
    const a = S.account;
    if (!a) return;
    const j = jobRows(a.jobs).find((x) => x.id === id);
    if (!j) return;
    const fromList = listPriceFor(a.prices, j);
    const dl = (rows) => `<dl class="fin-dl">${rows.filter(Boolean).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
    const body = dl([
      [t('fin.j.what'), `<bdi>${esc(jobWhat(j))}</bdi>`],
      [t('fin.j.sent'), esc(dayText(j.date, { year: true }))],
      [t('fin.j.now'), j.noPrice ? tag(t('fin.j.noPriceNow'), 'amber') : esc(money(j.amount))],
      wasChanged(j) ? [t('fin.j.before'), esc(money(j.was))] : null,
      fromList != null && (j.noPrice || Math.abs(fromList - j.amount) > 0.004) && !j.redo ? [t('fin.j.listNow'), esc(money(fromList))] : null,
    ]);
    const r = await modal({
      title: t('fin.l.job', { no: ref(j.orderNo || '') }),
      note: j.redo ? t('fin.j.redoNote') : j.noPrice ? t('fin.j.noPriceNote') : '',
      body,
      fields: [
        { key: 'amount', label: t('fin.j.cost'), type: 'amount', value: j.noPrice ? (fromList != null ? String(fromList) : '') : String(j.amount) },
        { key: 'note', label: t('fin.j.costNote'), type: 'textarea', maxlength: 200, value: j.note || '', placeholder: t('fin.j.notePh') },
      ],
      ok: t('fin.j.save'),
      submit: async (v) => {
        const n = amountOf(v.amount, { min: 0, max: 1e7 });
        if (n === undefined) return { error: t('fin.j.e.amount'), field: 'amount' };
        await send(`/api/admin/job-charges/${encodeURIComponent(j.id)}`, 'PATCH', { amount: n, note: String(v.note || '').trim() });
        return 'saved';
      },
    });
    // (The numbers redrawn first, then "saved": what is said is what is on the screen.)
    if (r) await afterChange();
    if (r === 'saved') toast(t('fin.j.saved'));
  }
  /** Management's setting: the approval limit. */
  async function limitDialog() {
    let st;
    try { st = await o.api('/api/admin/finance/settings'); } catch (e) { if (e.status === 401) throw e; toast(e.message, 'error'); return null; }
    const r = await modal({
      title: t('fin.lim.title'),
      note: t('fin.lim.note'),
      fields: [{ key: 'limit', label: t('fin.lim.amount'), type: 'amount', value: st.payLimit != null ? String(st.payLimit) : '' }],
      ok: t('fin.sup.save'),
      submit: async (v) => {
        const n = amountOf(v.limit, { min: 0 });
        if (n === undefined) return { error: t('fin.e.limit'), field: 'limit' };
        await send('/api/admin/finance/settings', 'PUT', { payLimit: n });
        return 'saved';
      },
    });
    // (Said by the caller, once the screen shows the new limit.)
    return r;
  }

  // ---------- Statement: the period, print / PDF, WhatsApp ----------
  async function share(kind) {
    const a = S.account;
    if (!a) return;
    const st = a.statement;
    const hasWa = Boolean(digitsOnly(a.party.whatsapp || a.party.phone));
    // (A tab opened right on the click, before the server answers: browsers block one opened later.)
    let w = null;
    if (kind === 'print' || hasWa) {
      w = window.open('', '_blank');
      if (w) { try { w.opener = null; } catch (e) { /* fine */ } }
    }
    try {
      const r = await send(`/api/admin/parties/${encodeURIComponent(a.party.id)}/statement-link`, 'POST', { from: st.from, to: st.to, lang: P().lang });
      const url = kind === 'print' ? `${r.url}&print=1` : r.whatsapp;
      if (url) {
        if (w) w.location.href = url;
        else window.open(url, '_blank', 'noopener');
        return;
      }
      if (w) w.close();
      let copied = false;
      try { await navigator.clipboard.writeText(r.text); copied = true; } catch (e) { /* shown instead */ }
      if (copied) toast(t('fin.share.copied'));
      else await modal({ title: t('fin.share.copyTitle'), note: t('fin.share.copyNote'), body: `<textarea class="fin-copy" rows="6" readonly dir="auto">${esc(r.text)}</textarea>` });
    } catch (e) {
      if (w) w.close();
      if (e.status === 401) throw e;
      if (!pending(e)) toast(e.message, 'error');
    }
  }
  async function setPeriod(key) {
    if (key === 'custom') {
      S.custom = true;
      renderParties();
      const f = root().querySelector('[data-fin-from]');
      if (f) f.focus();
      return;
    }
    S.custom = false;
    S.period = { key, ...periodOf(key, today()) };
    await load();
    renderParties();
  }
  async function customPeriod() {
    const from = (root().querySelector('[data-fin-from]') || {}).value;
    const to = (root().querySelector('[data-fin-to]') || {}).value;
    if (!isDay(from) || !isDay(to) || from > to) {
      const m = root().querySelector('[data-fin-period-err]');
      if (m) { m.textContent = t('fin.p.bad'); m.hidden = false; }
      return;
    }
    S.period = { key: 'custom', from, to };
    await load();
    renderParties();
  }

  // ---------- The bill form's typing ----------
  function onBillInput(e) {
    const d = S.bill;
    const el = e.target;
    if (!d || !el.closest('[data-fin-bill]')) return;
    if (el.dataset.l) {
      const i = Number(el.dataset.i);
      if (d.lines[i]) d.lines[i][el.dataset.l] = el.value;
    } else if (el.dataset.b) {
      const k = el.dataset.b;
      if (k === 'mode') { if (el.checked) d.mode = el.value; }
      else d[k] = el.value;
      if (k === 'placeId' || k === 'dueDate') root().querySelectorAll(`[data-fin-bill] [data-b="${k}"]`).forEach((x) => { if (x !== el) x.value = el.value; });
      if (k === 'dueDate') d.dueTyped = true;
      if (k === 'date' && isDay(d.date)) {
        root().querySelectorAll('[data-fin-bill] [data-b="dueDate"]').forEach((x) => { x.min = d.date; });
        if (!d.dueTyped) {
          d.dueDate = defaultDue(d.date, partyById(d.partyId));
          root().querySelectorAll('[data-fin-bill] [data-b="dueDate"]').forEach((x) => { x.value = d.dueDate; });
        }
      }
      if (k === 'partyId') {
        const p = partyById(d.partyId);
        if (!d.dueTyped && isDay(d.date)) {
          d.dueDate = defaultDue(d.date, p);
          root().querySelectorAll('[data-fin-bill] [data-b="dueDate"]').forEach((x) => { x.value = d.dueDate; });
        }
      }
      // (Typing what is paid now, or choosing its place or day, picks that way of paying.)
      const opt = el.closest('.fin-opt');
      if (opt && k !== 'mode') {
        const radio = opt.querySelector('input[type="radio"]');
        if (radio && !radio.checked && (k === 'part' || e.type === 'change')) { radio.checked = true; d.mode = radio.value; }
      }
    }
    if (S.billErr) billError(null);
    billLive();
  }

  // ==================== The cash book ====================
  const cashRoot = () => $('tab-cash');
  const placeChip = (c) => !['all', 'in', 'out'].includes(c);
  function moveText(m, places) {
    const name = (id) => placeName(id, places);
    switch (m.kind) {
      case 'customer': return { text: t('fin.m.customer', { no: ltr(m.orderNo || '') }), tag: '' };
      case 'refund': return { text: t('fin.m.refund', { no: ltr(m.orderNo || '') }), tag: t('fin.tag.refund') };
      case 'supplier': return { text: [t('fin.m.supplier', { name: m.party || '' }), m.ref ? ltr(m.ref) : ''].filter(Boolean).join(SEP()), tag: t('fin.tag.supplier') };
      case 'expense': return { text: [t('fin.m.expense'), m.text].filter(Boolean).join(SEP()), tag: t('fin.tag.expense') };
      case 'transfer': return { text: [t('fin.m.transfer', { from: name(m.from || m.placeId), to: name(m.to || m.placeId) }), m.fee ? t('fin.m.fee', { amount: money(m.fee) }) : '', m.text].filter(Boolean).join(SEP()), tag: t('fin.tag.transfer') };
      case 'deposit': return { text: [t(reasonKey('deposit', m.reason)), m.text].filter(Boolean).join(SEP()), tag: '' };
      case 'withdraw': return { text: [t(reasonKey('withdraw', m.reason)), m.text].filter(Boolean).join(SEP()), tag: '' };
      case 'count': {
        if (m.start) return { text: [t('fin.m.countStart'), m.text].filter(Boolean).join(SEP()), tag: t('fin.tag.count') };
        const v = countView(m.counted, m.counted - m.amount, true);
        return { text: [t('fin.m.count', { amount: money(m.counted) }), m.text].filter(Boolean).join(SEP()), tag: t('fin.tag.count'), state: v };
      }
      default: return { text: m.text || m.kind, tag: '' };
    }
  }
  const reasonKey = (kind, reason) => (reason === 'capital' || reason === 'income' || reason === 'drawings' || reason === 'fees' ? `fin.r.${reason}` : kind === 'deposit' ? 'fin.m.deposit' : 'fin.m.withdraw');
  /** A count's difference as a tag: short (red), over (green), matches (green). */
  const countTag = (v) => tag(v.key === 'match' ? t('fin.ct.match') : t(`fin.ct.${v.key}`, { amount: money(Math.abs(v.diff)) }), v.key === 'short' ? 'red' : 'green');
  function moveRow(m, places) {
    const { text, tag: tg, state } = moveText(m, places);
    const where = m.dir === 'move' ? `${placeName(m.from, places)} ${P().lang === 'ar' ? '←' : '→'} ${placeName(m.to, places)}` : placeName(m.placeId, places);
    // (A first count shows the amount found, where the place starts; a later one its difference with the book.)
    const amt = m.dir === 'move' || (m.kind === 'count' && m.start) ? money(m.kind === 'count' ? m.counted : m.amount) : m.kind === 'count' && Math.abs(m.amount) < 0.005 ? money(0) : `${m.amount > 0 ? '+' : '−'}${money(Math.abs(m.amount))}`;
    const cls = m.kind === 'count' ? (m.start || Math.abs(m.amount) < 0.005 ? '' : m.amount > 0 ? 'fin-in-amt' : 'fin-out-amt') : m.dir === 'in' ? 'fin-in-amt' : m.dir === 'out' ? 'fin-out-amt' : '';
    const ico = m.dir === 'in' ? 'down' : m.dir === 'out' ? 'up' : m.dir === 'count' ? 'check' : 'swap';
    return `<div class="na-row fin-move" data-fin-move="${esc(m.id)}" data-kind="${esc(m.kind)}"${m.kind === 'count' && m.start ? ' data-start' : ''}><span class="fin-dir ${m.dir}">${I(ico)}</span>
      <div><b>${esc(text)}</b>${tg ? ` ${tag(tg)}` : ''}${state ? ` ${countTag(state)}` : ''}<small>${esc([whenText(m), where].join(SEP()))}</small></div>
      <b class="fin-amt ${cls}">${esc(amt)}</b></div>`;
  }
  function cashHtml() {
    const c = S.cash;
    if (!c) return S.cashErr ? `<p class="na-note bad">${esc(S.cashErr)}</p>` : `<p class="na-loading">${esc(t('fin.loading'))}</p>`;
    const shownPlaces = c.places.filter((p) => !p.archived || Math.abs(p.balance) > 0.004);
    const chips = ['all', 'in', 'out', ...livePlaces(c.places).map((p) => p.id)];
    const chipLabel = (k) => (placeChip(k) ? placeName(k, c.places) : t(`fin.cc.${k}`));
    const rows = moveRows(c.moves, S.cashChip);
    const mg = isMgmt();
    return `<div class="fin" data-fin-screen="cash">
      ${S.cashErr ? `<p class="na-note bad">${esc(S.cashErr)}</p>` : ''}
      <div class="na-nums fin-tiles fin-places">${shownPlaces.map((p) => {
        const name = P().tr(p.name);
        const never = !p.archived && everCounted(p, c.moves, c.more || placeChip(S.cashChip)) === false;
        return `<div class="na-num fin-place${S.cashChip === p.id ? ' on' : ''}${p.balance < -0.004 ? ' bad' : ''}" data-fin-place="${esc(p.id)}">
          <button type="button" class="fin-place-pick" data-fin-cchip="${esc(p.id)}" aria-pressed="${S.cashChip === p.id}"><b>${esc(money(p.balance))}</b><span>${esc(name)}${p.archived ? ` (${esc(t('fin.cash.unused'))})` : ''}</span></button>
          ${never ? `<small class="fin-uncounted" data-fin-uncounted>${esc(t('fin.cash.uncounted'))}</small>` : ''}
          ${p.archived ? '' : `<button type="button" class="btn btn-sm fin-count-btn" data-fin="count" data-place="${esc(p.id)}" aria-label="${esc(t('fin.cash.countOf', { place: name }))}">${I('check')}${esc(t('fin.cash.count'))}</button>`}
        </div>`;
      }).join('')}</div>
      <p class="muted small fin-start">${esc(t('fin.cash.start', { date: dayText(c.startDate, { year: true }) }))}</p>
      <div class="na-toolbar fin-toolbar">
        <div class="na-chips" role="group" aria-label="${esc(t('fin.chips'))}">${chips.map((k) => `<button type="button" class="na-chip${S.cashChip === k ? ' on' : ''}" data-fin-cchip="${esc(k)}" aria-pressed="${S.cashChip === k}">${esc(chipLabel(k))}</button>`).join('')}</div>
        <div class="fin-tb-acts"><button type="button" class="btn na-main" data-fin="transfer">${I('swap')}${esc(t('fin.cash.transfer'))}</button><button type="button" class="btn" data-fin="depwd">${esc(t('fin.cash.depwd'))}</button><button type="button" class="btn" data-fin="count">${I('check')}${esc(t('fin.cash.count'))}</button>${mg ? `<button type="button" class="btn" data-fin="places">${esc(t('fin.cash.places'))}</button>` : ''}</div>
      </div>
      ${rows.length ? `<div class="na-list fin-moves">${rows.map((m) => moveRow(m, c.places)).join('')}</div>` : `<div class="na-empty">${esc(t(c.moves.length || placeChip(S.cashChip) ? 'fin.cash.noneHere' : 'fin.cash.none'))}</div>`}
      ${c.more ? `<p class="fin-more"><button type="button" class="btn" data-fin="more">${esc(t('fin.cash.more'))}</button></p>` : ''}
      ${limitLine(c.payLimit)}
    </div>`;
  }
  const sigCash = () => JSON.stringify([P().lang, S.cash, S.cashErr, S.cashChip, isMgmt()]);
  function renderCash() {
    const box = cashRoot();
    if (!box) return;
    if (!can('cash')) { box.innerHTML = ''; return; }
    box.innerHTML = cashHtml();
    drawn.cash = sigCash();
  }
  async function loadCash() {
    try {
      const q = new URLSearchParams({ limit: String(S.cashLimit) });
      if (placeChip(S.cashChip)) q.set('place', S.cashChip);
      S.cash = await o.api(`/api/admin/cash?${q}`);
      S.cashErr = '';
    } catch (e) {
      if (e.status === 401 || e.ownerOnly) throw e;
      S.cashErr = e.message || t('fin.loadFailed');
    }
  }
  async function cashChanged() {
    await loadCash();
    renderCash();
  }
  async function transferDialog() {
    const c = S.cash;
    const live = livePlaces(c.places);
    const r = await modal({
      title: t('fin.tr.title'),
      fields: [
        { row: [{ key: 'from', label: t('fin.tr.from'), type: 'select', options: placeOptions(c.places), value: (live[1] || live[0] || {}).id }, { key: 'to', label: t('fin.tr.to'), type: 'select', options: placeOptions(c.places), value: (live[0] || {}).id }] },
        { row: [{ key: 'amount', label: t('fin.pay.amount'), type: 'amount' }, { key: 'fee', label: t('fin.tr.fee'), type: 'amount' }] },
        { key: 'date', label: t('fin.pay.date'), type: 'date', value: today() },
        { key: 'note', label: t('fin.pay.note'), type: 'textarea', maxlength: 200 },
      ],
      ok: t('fin.tr.save'),
      live: (v) => {
        const n = amountOf(v.amount);
        const fee = String(v.fee || '').trim() ? amountOf(v.fee, { min: 0 }) : 0;
        if (n === undefined || fee === undefined || fee >= n || !v.to) return {};
        return { html: `<p class="muted small fin-after" data-fin-arrives>${esc(t('fin.tr.arrives', { place: placeName(v.to, c.places), amount: money(n - fee) }))}</p>` };
      },
      submit: async (v) => {
        if (!v.from || !v.to || v.from === v.to) return { error: t('fin.tr.same'), field: 'to' };
        const n = amountOf(v.amount);
        if (n === undefined) return { error: t('fin.e.amount'), field: 'amount' };
        const fee = String(v.fee || '').trim() ? amountOf(v.fee, { min: 0 }) : 0;
        if (fee === undefined || fee >= n) return { error: t('fin.e.fee'), field: 'fee' };
        if (!isDay(v.date)) return { error: t('fin.e.date'), field: 'date' };
        await send('/api/admin/cash/moves', 'POST', { kind: 'transfer', from: v.from, to: v.to, amount: n, date: v.date, ...(fee ? { fee } : {}), ...(v.note.trim() ? { note: v.note.trim() } : {}) });
        return 'saved';
      },
    });
    // (The numbers redrawn first, then "saved": what is said is what is on the screen.)
    if (r) await cashChanged();
    if (r === 'saved') toast(t('fin.tr.saved'));
  }
  async function depositDialog() {
    const c = S.cash;
    // (What and why in one list: a deposit's reasons, a withdrawal's reasons.)
    const kinds = ['deposit', 'withdraw'].map((k) => ({ group: t(`fin.dw.${k}`), options: REASONS[k].map((r) => ({ v: `${k}:${r}`, label: t(r === 'other' ? (k === 'deposit' ? 'fin.r.depositOther' : 'fin.r.withdrawOther') : `fin.r.${r}`) })) }));
    const r = await modal({
      title: t('fin.dw.title'),
      fields: [
        { row: [{ key: 'kind', label: t('fin.dw.kind'), type: 'select', value: 'deposit:capital', options: kinds }, { key: 'placeId', label: t('fin.dw.place'), type: 'select', options: placeOptions(c.places), value: placeChip(S.cashChip) ? S.cashChip : defaultPlace(c.places) }] },
        { row: [{ key: 'amount', label: t('fin.pay.amount'), type: 'amount' }, { key: 'date', label: t('fin.pay.date'), type: 'date', value: today() }] },
        { key: 'note', label: t('fin.dw.note'), type: 'textarea', maxlength: 200, placeholder: t('fin.dw.notePh') },
      ],
      ok: t('fin.dw.save'),
      live: (v) => {
        const n = amountOf(v.amount);
        if (n === undefined || isMgmt()) return { ok: t('fin.dw.save') };
        const out = String(v.kind).startsWith('withdraw');
        const before = out ? takenThatDay(c.moves, v.placeId, v.date) : 0;
        const wait = round2(n + before) > Number(c.payLimit);
        const note = !wait ? '' : before > 0 && n <= Number(c.payLimit) ? t('fin.dw.waitDay', { amount: money(before), limit: money(c.payLimit) }) : t('fin.dw.wait', { limit: money(c.payLimit) });
        return { ok: t(wait ? 'fin.send' : 'fin.dw.save'), html: note ? `<p class="na-note warn" data-fin-wait>${esc(note)}</p>` : '' };
      },
      submit: async (v) => {
        const n = amountOf(v.amount);
        if (n === undefined) return { error: t('fin.e.amount'), field: 'amount' };
        if (!v.placeId) return { error: t('fin.e.place'), field: 'placeId' };
        if (!isDay(v.date)) return { error: t('fin.e.date'), field: 'date' };
        const [kind, reason] = String(v.kind).split(':');
        await send('/api/admin/cash/moves', 'POST', { kind: kind === 'withdraw' ? 'withdraw' : 'deposit', reason: reason || 'other', placeId: v.placeId, amount: n, date: v.date, ...(v.note.trim() ? { note: v.note.trim() } : {}) });
        return 'saved';
      },
    });
    // (The numbers redrawn first, then "saved": what is said is what is on the screen.)
    if (r) await cashChanged();
    if (r === 'saved') toast(t('fin.dw.saved'));
  }
  /**
   * A count (جرد): the money really found in a place. The server keeps its difference with the book (a shortage is
   * negative); a place's first count is the amount it starts with. A team member's first count, or a difference over
   * the limit, waits for Management.
   */
  async function countDialog(placeId) {
    const c = S.cash;
    const live = livePlaces(c.places);
    const first = placeId || defaultPlace(c.places);
    const r = await modal({
      title: t('fin.ct.title'),
      fields: [
        { row: [{ key: 'placeId', label: t('fin.ct.place'), type: 'select', options: placeOptions(c.places), value: first }, { key: 'counted', label: t('fin.ct.counted'), type: 'amount' }] },
        { key: 'date', label: t('fin.pay.date'), type: 'date', value: today() },
        { key: 'note', label: t('fin.pay.note'), type: 'textarea', maxlength: 200 },
      ],
      ok: t('fin.ct.save'),
      live: (v) => {
        const p = live.find((x) => x.id === v.placeId);
        if (!p) return {};
        const ever = everCounted(p, c.moves, c.more || placeChip(S.cashChip));
        const n = amountOf(v.counted, { min: 0 });
        const book = `<p class="muted small" data-fin-book>${esc(t('fin.ct.book', { amount: money(p.balance) }))}</p>`;
        if (n === undefined) return { ok: t('fin.ct.save'), html: ever === false ? `<p class="muted small" data-fin-first>${esc(t('fin.ct.first', { place: P().tr(p.name) }))}</p>` : book };
        const cv = countView(n, p.balance, ever !== false);
        const wait = !isMgmt() && (cv.first || Math.abs(cv.diff) > Number(c.payLimit));
        const said = cv.first ? `<p class="na-note" data-fin-first>${esc(t('fin.ct.first', { place: P().tr(p.name) }))}</p>` : `${book}<p data-fin-diff>${countTag(cv)}</p>`;
        const note = !wait ? '' : `<p class="na-note warn" data-fin-wait>${esc(cv.first ? t('fin.ct.waitFirst') : t('fin.ct.waitDiff', { limit: money(c.payLimit) }))}</p>`;
        return { ok: t(wait ? 'fin.send' : 'fin.ct.save'), html: said + note };
      },
      submit: async (v) => {
        if (!v.placeId) return { error: t('fin.e.place'), field: 'placeId' };
        const n = amountOf(v.counted, { min: 0 });
        if (n === undefined) return { error: t('fin.e.amount'), field: 'counted' };
        if (!isDay(v.date)) return { error: t('fin.e.date'), field: 'date' };
        await send('/api/admin/cash/moves', 'POST', { kind: 'count', placeId: v.placeId, counted: n, date: v.date, ...(v.note.trim() ? { note: v.note.trim() } : {}) });
        return 'saved';
      },
    });
    // (The numbers redrawn first, then "saved": what is said is what is on the screen.)
    if (r) await cashChanged();
    if (r === 'saved') toast(t('fin.ct.saved'));
  }
  /** Management: the places' names (Arabic and English), their kinds, a new one, one not used any more. */
  async function placesDialog() {
    const c = S.cash;
    const kinds = ['cash', 'bank', 'wallet', 'instapay'];
    let n = 0;
    const rowHtml = (p) => {
      const i = n++;
      return `<fieldset class="fin-place-row" data-row="${i}" data-id="${esc((p && p.id) || '')}"><legend>${esc(t('fin.pl.n', { n: i + 1 }))}</legend>
        ${fieldHtml({ row: [{ key: `ar-${i}`, label: t('fin.pl.nameAr'), value: p ? p.name.ar : '', maxlength: 40, dir: 'rtl' }, { key: `en-${i}`, label: t('fin.pl.nameEn'), value: p ? p.name.en : '', maxlength: 40, dir: 'ltr' }] })}
        ${fieldHtml({ row: [{ key: `kind-${i}`, label: t('fin.pl.kind'), type: 'select', value: p ? p.kind : 'bank', options: kinds.map((k) => ({ v: k, label: t(`fin.pl.k.${k}`) })) }, { key: `arch-${i}`, label: t('fin.cash.unused'), type: 'check', value: Boolean(p && p.archived) }] })}
      </fieldset>`;
    };
    const r = await modal({
      title: t('fin.pl.title'),
      note: t('fin.pl.note'),
      wide: true,
      body: `<div class="fin-place-rows" data-rows>${c.places.map(rowHtml).join('')}</div><button type="button" class="btn btn-sm fin-add" data-fin-addplace>${I('plus')}${esc(t('fin.pl.add'))}</button>`,
      ok: t('fin.pl.save'),
      onClick: (ev, m) => {
        if (!ev.target.closest('[data-fin-addplace]')) return;
        m.form.querySelector('[data-rows]').insertAdjacentHTML('beforeend', rowHtml(null));
        const last = m.form.querySelector('[data-rows] .fin-place-row:last-child input');
        if (last) last.focus();
      },
      submit: async (v, dlg) => {
        const out = [];
        for (const fs of dlg.querySelectorAll('.fin-place-row')) {
          const i = fs.dataset.row;
          const id = fs.dataset.id;
          const ar = String(v[`ar-${i}`] || '').trim();
          const en = String(v[`en-${i}`] || '').trim();
          if (!id && !ar && !en) continue;
          if (!ar && !en) return { error: t('fin.e.placeName'), field: `ar-${i}` };
          out.push({ ...(id ? { id } : {}), kind: v[`kind-${i}`], name: { ar, en }, ...(v[`arch-${i}`] ? { archived: true } : {}) });
        }
        if (!out.some((x) => !x.archived)) return { error: t('fin.e.onePlace') };
        await send('/api/admin/cash/places', 'PUT', { places: out });
        return 'saved';
      },
    });
    // (The numbers redrawn first, then "saved": what is said is what is on the screen.)
    if (r) await cashChanged();
    if (r === 'saved') toast(t('fin.pl.saved'));
  }

  // ==================== Wiring ====================
  async function onPartiesClick(e) {
    const chip = e.target.closest('[data-fin-chip]');
    if (chip) {
      S.chip = chip.dataset.finChip;
      root().querySelector('[data-fin-chips]').innerHTML = chipsHtml();
      root().querySelector('[data-fin-rows]').innerHTML = rowsHtml();
      return;
    }
    const per = e.target.closest('[data-fin-period]');
    if (per) return setPeriod(per.dataset.finPeriod);
    const b = e.target.closest('[data-fin]');
    if (!b) return;
    const act = b.dataset.fin;
    const id = b.dataset.id;
    if (act === 'open') return openAccount(id);
    if (act === 'back') return backToList();
    if (act === 'pay') return payDialog(id, b.dataset.amount ? Number(b.dataset.amount) : null);
    if (act === 'return') return returnDialog();
    if (act === 'edit') return editParty();
    if (act === 'supplier-new') return newSupplier();
    if (act === 'item') return itemDialog(b.dataset.kind, id);
    if (act === 'price-new') return priceDialog(null);
    if (act === 'price') return priceDialog(b.dataset.key);
    if (act === 'job') return jobDialog(id);
    if (act === 'jobs-more') {
      S.jobsShown += JOBS_PAGE;
      renderParties();
      // (The first of the jobs just shown, for the keyboard.)
      const next = root().querySelectorAll('[data-fin-jobs] .fin-jrow')[S.jobsShown - JOBS_PAGE];
      if (next) next.focus();
      return;
    }
    if (act === 'print' || act === 'wa') return share(act);
    if (act === 'period-show') return customPeriod();
    if (act === 'limit') {
      if ((await limitDialog()) === 'saved') { await afterChange(); toast(t('fin.lim.saved')); }
      return;
    }
    if (act === 'bill-new') {
      if (!S.parties) await loadList().catch(() => {});
      startBill(id || (S.view === 'account' && S.account ? S.account.party.id : ''));
      renderParties();
      window.scrollTo(0, 0);
      const first = root().querySelector(id ? '[data-l="text"]' : '[data-b="partyId"]');
      if (first) first.focus();
      return;
    }
    if (act === 'bill-cancel') {
      const back = S.billBack;
      S.bill = null;
      S.billErr = null;
      if (back === 'account' && S.partyId) return openAccount(S.partyId);
      return backToList();
    }
    if (act === 'line-add') {
      S.bill.lines.push(newLine());
      renderParties();
      const inputs = root().querySelectorAll('[data-l="text"]');
      if (inputs.length) inputs[inputs.length - 1].focus();
      return;
    }
    if (act === 'line-del') {
      S.bill.lines.splice(Number(b.dataset.i), 1);
      if (!S.bill.lines.length) S.bill.lines.push(newLine());
      renderParties();
    }
  }
  async function onCashClick(e) {
    const chip = e.target.closest('[data-fin-cchip]');
    if (chip) {
      const k = chip.dataset.finCchip;
      const was = S.cashChip;
      // (A place's tile pressed again: every movement again.)
      S.cashChip = chip.matches('.fin-place-pick') && was === k ? 'all' : k;
      if (placeChip(S.cashChip) || placeChip(was)) await loadCash();
      renderCash();
      return;
    }
    const b = e.target.closest('[data-fin]');
    if (!b || !S.cash) return;
    const act = b.dataset.fin;
    if (act === 'transfer') return transferDialog();
    if (act === 'depwd') return depositDialog();
    if (act === 'places') return placesDialog();
    if (act === 'count') return countDialog(b.dataset.place || (placeChip(S.cashChip) ? S.cashChip : ''));
    if (act === 'more') { S.cashLimit += 300; return cashChanged(); }
    if (act === 'limit') { if ((await limitDialog()) === 'saved') { await cashChanged(); toast(t('fin.lim.saved')); } }
  }
  const caught = (fn) => (e) => Promise.resolve(fn(e)).catch((err) => { if (err && err.status !== 401) toast(err.message || String(err), 'error'); });

  function init(opts) {
    o = opts || {};
    const pr = root();
    const cr = cashRoot();
    if (pr) {
      pr.addEventListener('click', caught(onPartiesClick));
      pr.addEventListener('input', (e) => {
        if (e.target.matches('[data-fin-q]')) {
          S.q = e.target.value;
          pr.querySelector('[data-fin-rows]').innerHTML = rowsHtml();
          return;
        }
        onBillInput(e);
      });
      pr.addEventListener('change', onBillInput);
      pr.addEventListener('submit', (e) => {
        if (!e.target.matches('[data-fin-bill]')) return;
        e.preventDefault();
        caught(saveBill)();
      });
      pr.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.target.matches('[data-fin-from], [data-fin-to]')) { e.preventDefault(); caught(customPeriod)(); }
      });
    }
    if (cr) cr.addEventListener('click', caught(onCashClick));
    // The menu's «الموردين والمطابع» pressed while an account or a bill is open: back to the list (before admin.js shows it).
    document.addEventListener('click', (e) => {
      const m = e.target.closest && e.target.closest('[data-tab="parties"], [data-go="parties"]');
      if (!m || S.view === 'list' || (root() && root().contains(m))) return;
      S.view = 'list';
      S.partyId = null;
      S.account = null;
      S.bill = null;
      S.billErr = null;
      S.err = '';
    }, true);
  }
  async function show(tab, { auto = false } = {}) {
    if (!o) return;
    if (tab === 'cash') {
      if (!can('cash')) return renderCash();
      if (auto && (dialogs || typingIn(cashRoot()))) return;
      await loadCash();
      if (auto && sigCash() === drawn.cash) return;
      return renderCash();
    }
    if (!can('payables')) return renderParties();
    // (A form being filled in, a dialog open, a box being typed in: the refresh leaves the page as it is.)
    if (auto && (dialogs || S.view === 'bill' || typingIn(root()))) return;
    if (S.view === 'bill') {
      if (!S.parties) await load();
      return renderParties();
    }
    if (S.view === 'account' && !S.period.from) S.period = { key: '90', ...periodOf('90', today()) };
    await load();
    if (auto && sigParties() === drawn.parties) return;
    renderParties();
  }
  return {
    init,
    show,
    onLang(tab) {
      if (tab === 'cash') { if (S.cash || S.cashErr) renderCash(); return; }
      if (S.parties || S.account || S.err) renderParties();
    },
    reset() {
      Object.assign(S, { parties: null, err: '', view: 'list', partyId: null, account: null, period: { key: '90', from: '', to: '' }, custom: false, q: '', chip: 'all', bill: null, billBack: 'list', billErr: null, saving: false, cash: null, cashErr: '', cashChip: 'all', cashLimit: 300, products: null, jobsShown: JOBS_PAGE });
      drawn.parties = '';
      drawn.cash = '';
      document.querySelectorAll('dialog.fin-dlg').forEach((d) => { try { d.close(); } catch (e) { /* closed */ } d.remove(); });
      dialogs = 0;
      if (root()) root().innerHTML = '';
      if (cashRoot()) cashRoot().innerHTML = '';
      const dash = $('dash');
      if (dash) dash.classList.remove('fin-inner');
    },
    helpers,
  };
})();
