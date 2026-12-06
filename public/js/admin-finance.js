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
 * - «المخزون» (was «الخامات والمخزون»; #tab-materials, part 3; owner's decisions of 29 Nov): each material, its stock (below zero is
 *    allowed: nothing stops printing) and its low level; Finance also sees its listed prices and what its stock is worth.
 *    One material opens beside the list: its suppliers and their prices, what is left of each bill (first in, first
 *    out), its movements. Counts and waste by Operations and Finance; a material's details and prices and each
 *    product's recipe (what one piece uses, per piece or per printed side) by Finance. Operations never sees money: the
 *    server leaves it out and the screen keeps no place for it. A purchase bill's line can name a material: its
 *    quantity comes into stock.
 *
 * Finance records everything; a team member's payment, return, deposit or withdrawal over the limit Management set
 * (default EGP 5,000) waits for Management: the server answers 202 and adminApi says "sent for approval" itself (the
 * thing is not saved, so nothing here takes it for saved). What waits shows at once as a greyed row «مستني موافقة
 * الإدارة» on the cash book and on the account (the server's `pending`), counted in no balance (#75). No opening
 * balances: everything counts from zero.
 *
 * A bill's line and the stock (#75): the supplier's own materials first in the line's choice; «الصنف» suggests the
 * materials as it is typed (matchMaterials); a line that plainly names one with none chosen (bestMaterial) is asked
 * about in the page before saving.
 *
 * «قصدك ١٫٥٠ ج.م.؟» (QA #76; owner's decision, 29 Nov): a money box typed with a comma that is not a thousands mark
 * ("1,5", "12,75") is read as a decimal, and never saved silently: every save here goes out through send(), which asks
 * first, in the page, about the form it comes from (a dialog's money boxes, the bill's prices and «مدفوع دلوقتي»).
 *
 * A bill read from its photo (#102): js/admin-bill-reader.js fills this form from a draft the server reads off a
 * supplier's bill; this file gives it the form (readerSide) and calls it where the form is drawn, typed in and saved.
 *
 * admin.js calls init({ api, ask, toast, can, access, go }) once, show(tab, { auto }) when the tab opens and every 15 s,
 * onLang(tab) on a language switch and reset() on signing out. The server side: src/app.js ("The finance panel"),
 * src/finance.js, src/stock.js. The pure helpers at the top need no page (test/admin-finance.test.js).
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
  /**
   * An amount as typed ("١٬٢٥٠٫٥", "1,250.50", "1,5", 12): the number, or undefined, by the one rule the server uses too
   * (js/amount-text.js: "1,250" is 1,250 and "1,5" is 1.50; "0x10" or "1e3" nothing. QA #76).
   */
  const AMT = () => (typeof window !== 'undefined' && window.POD_AMOUNT) || (typeof require === 'function' ? require('./amount-text.js') : null);
  function amountOf(v, { min = 0.01, max = 1e8 } = {}) {
    if (typeof v !== 'number' && typeof v !== 'string') return undefined;
    const s = AMT().amountText(v, { signed: min < 0 });
    if (s === null) return undefined;
    const n = Number(s);
    if (!Number.isFinite(n) || n < min || n > max) return undefined;
    // (No more than 2 decimals: 12.345 is a typo, not an amount.)
    if (Math.abs(round2(n) - n) > 1e-9) return undefined;
    return round2(n);
  }
  /**
   * The money boxes to ask about before saving (QA #76): those typed with a comma read as the decimal mark ("1,5" is
   * 1.50; "1,250" and "1.5" are not asked about). boxes: [{ name, label, value }]; `sure`: the "name=typed" already
   * answered «أيوه، سجّلها» on this form: not asked again while that box says the same. Each: { name, label, typed,
   * amount } (the amount it will be saved as).
   */
  const commaKey = (b) => `${b.name}=${String(b.value == null ? b.typed : b.value).trim()}`;
  function commaDoubts(boxes, sure = []) {
    const A = AMT();
    return (boxes || []).filter((b) => typeof b.value === 'string' && A.commaAsDecimal(b.value) && !sure.includes(commaKey(b)))
      .map((b) => ({ name: b.name, label: b.label || '', typed: b.value.trim(), amount: Number(A.amountText(b.value)), ...(b.qty ? { qty: true } : {}) }));
  }
  const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(Date.parse(v)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;
  const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);

  /** A bill line's total as the server makes it: the quantity (up to 3 decimals: 2.25 m of film) times the price of one. */
  function lineSums(l) {
    const qty = qtyOf(l.qty, { min: 0.001, max: 1e6 });
    const price = amountOf(l.price, { min: 0, max: 1e7 });
    if (qty === undefined || price === undefined) return { qty, price, total: 0, ok: false };
    return { qty, price, total: round2(qty * price), ok: true };
  }
  /** A line left as it was added (no material, no item, no price): not part of the bill. */
  const blankLine = (l) => !l.materialId && !String(l.text || '').trim() && !String(l.price || '').trim();
  /** Something typed on a bill (a line, its number, a note, what is paid now): leaving it throws that away, so ask first. */
  const billTyped = (d) => Boolean(d) && ((d.lines || []).some((l) => !blankLine(l)) || [d.no, d.note, d.part].some((x) => String(x || '').trim()));
  /** The bill's total: its lines' totals together. */
  function billSums(lines) {
    const rows = (lines || []).map((l) => (blankLine(l) ? { total: 0, ok: false } : lineSums(l)));
    return { rows, total: round2(rows.reduce((n, r) => n + r.total, 0)) };
  }
  /**
   * The bill form checked: { body, total, paidNow } to send, or { error: <words key>, n?, field } for the first problem.
   * d = { partyId, no, date, dueDate, note, lines: [{ materialId?, text, qty, unit, price }], mode: 'all'|'credit'|'part',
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
      // (A line naming a material may leave its item empty: the server writes the material's name.)
      if (!String(l.text || '').trim() && !l.materialId) return { error: 'fin.e.lineText', n, field: `line-${i}-text` };
      const s = lineSums(l);
      if (s.qty === undefined) return { error: 'fin.e.lineQty', n, field: `line-${i}-qty` };
      if (s.price === undefined) return { error: 'fin.e.linePrice', n, field: `line-${i}-price` };
      // («ده أصل (ماكينة)», D-50: how many years it lasts, 1 to 50; the books spread its price over them.)
      let asset = null;
      if (l.isAsset && !l.materialId) {
        const years = Number(String(l.years == null ? '' : l.years).replace(/[٠-٩]/g, (x) => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[٫,]/g, '.').trim());
        if (!(years > 0 && years <= 50)) return { error: 'fin.e.assetYears', n, field: `line-${i}-years` };
        asset = { years };
      }
      // (D-73, W-95: a line with no stock item says its kind, so the books put it on that kind's cost (5100 / 5110 /
      // 5150); left unchosen, the books mark it «من غير نوع».)
      const kind = !l.materialId && !asset && KINDS.includes(l.kind) ? l.kind : '';
      lines.push({ ...(l.materialId ? { materialId: l.materialId } : {}), text: String(l.text || '').replace(/\s+/g, ' ').trim(), qty: s.qty, unit: String(l.unit || '').trim(), price: s.price, ...(asset ? { asset } : {}), ...(kind ? { kind } : {}) });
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
  /**
   * A cancelled bill as a new bill form to put right and save («الغي واعمل نسخة»): the same number, days, note and
   * lines, so a typo needs no typing again. On credit: what was paid with the old bill stays on the account as a payment
   * and counts for this one, so paying it again now would pay twice. `materials`: what a line can name (a line whose
   * material is gone keeps its words only); `word(unit)`: a unit as a line writes it ("piece" / «قطعة»).
   */
  function billCopy(bill, { materials = [], word = (u) => u } = {}) {
    const lines = ((bill && bill.lines) || []).map((l) => {
      const m = l.materialId ? (materials || []).find((x) => x.id === l.materialId) : null;
      const unit = m ? word(m.unit) : UNITS.includes(l.unit) ? word(l.unit) : String(l.unit || '');
      // (A line with no stock item keeps its kind, read off the account it went to: 5100 / 5110 / 5150.)
      const kind = m ? '' : KINDS.find((k) => ACCOUNT_KIND[k] === String(l.account || '')) || '';
      return { materialId: m ? m.id : '', text: String(l.text || ''), qty: String(l.qty), unit, price: String(l.price), ...(m ? { unitAuto: true } : {}), ...(kind ? { kind } : {}) };
    });
    return {
      no: String((bill && bill.no) || ''), date: bill && isDay(bill.date) ? bill.date : '', note: String((bill && bill.note) || ''),
      mode: 'credit', modeTyped: true, ...(bill && isDay(bill.dueDate) ? { dueDate: bill.dueDate, dueTyped: true } : {}),
      lines: lines.length ? lines : [{ materialId: '', text: '', qty: '1', unit: '', price: '' }],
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
    if (chip === 'unpriced') return needsPrice(p);
    return true;
  }
  // («unpriced»: printing houses with jobs still waiting for their price; shown only when there are some, or Today's card
  // «شغل من غير سعر» opened it.)
  const CHIPS = ['all', 'supplier', 'house', 'owed', 'late', 'unpriced', 'archived'];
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
      out.push({ ...m, id: base, lineId: m.id, dir: 'move', from: m.amount < 0 ? m.placeId : m.from, to: m.amount < 0 ? m.to : m.placeId, amount: m.amount < 0 ? -m.amount : round2(m.amount + (m.fee || 0)) });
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
  /** acct: the partners (src/ledger.js PARTNERS; Management's decision 9, #142). */
  const PARTNERS = ['ezzat', 'sherif'];

  // ---------- A printing house: its price list and the jobs sent to it (part 2) ----------
  /**
   * The making methods a line can be for (Management's decision, 30 Nov 2026: "prices per step: yes"), as the server
   * takes them (src/finance.js HOUSE_PROCESSES); a line without one is for any method. Named by 'fin.hp.m.<method>'.
   */
  // (No printing in house, #240: «كبس», pressing a DTF transfer on at a workshop, is priced like any other kind of work.)
  const METHODS = ['dtg', 'dtf', 'sublimation', 'paper', 'uv', 'canvas', 'textile', 'embroidery', 'engrave', 'lasercut', 'cnc', 'photo', 'book', 'press'];
  /** One line per product, size (null: every size) and method (none: any method), as the server keeps them. */
  const priceKey = (x) => `${x.productId}|${x.sizeId || '*'}${x.process ? `|${x.process}` : ''}`;
  const housePriceLine = (x) => ({ productId: x.productId, sizeId: x.sizeId || null, ...(x.process ? { process: x.process } : {}), first: x.first, extra: x.extra || 0 });
  /**
   * The price list with one line added or changed (`was`: the key of the line being changed): { prices } to PUT, or
   * { error: 'fin.hp.e.dup' } when that product already has a line for that size (for that size and method:
   * { error: 'fin.hp.e.dupMethod', process }).
   */
  function putPrice(list, line, was = null) {
    const next = housePriceLine(line);
    const rest = (list || []).filter((x) => priceKey(x) !== was);
    if (rest.some((x) => priceKey(x) === priceKey(next))) return next.process ? { error: 'fin.hp.e.dupMethod', process: next.process } : { error: 'fin.hp.e.dup' };
    const at = was ? (list || []).findIndex((x) => priceKey(x) === was) : -1;
    const prices = rest.map(housePriceLine);
    prices.splice(at >= 0 ? at : prices.length, 0, next);
    return { prices };
  }
  const dropPrice = (list, key) => (list || []).filter((x) => priceKey(x) !== key).map(housePriceLine);
  /** What a job costs from a price line, as the server makes it: the first side and each extra side, for every piece. */
  const jobAmount = (price, sides, pieces) => round2((price.first + Math.max(0, sides - 1) * (price.extra || 0)) * Math.max(1, pieces));
  /**
   * A job's cost from the house's list as it is now, or null, picked as the server does: with the job's method (when it
   * carries one) its size's line for that method, else the product's line for every size for that method; then its
   * size's line for any method, else the product's line for every size and any method. The size isn't kept on its own
   * on a job: its text ends with it ("مج سيراميك 11oz").
   */
  function listPriceFor(prices, job) {
    const mine = (prices || []).filter((x) => x.productId === job.productId);
    const text = String(job.text || '');
    const pick = (lines) => lines.find((x) => x.sizeId && text.endsWith(` ${x.sizeId}`)) || lines.find((x) => !x.sizeId) || null;
    const line = (job.process && pick(mine.filter((x) => x.process === job.process))) || pick(mine.filter((x) => !x.process));
    return line ? jobAmount(line, Number(job.sides) || 1, Number(job.pieces) || 1) : null;
  }
  /**
   * The jobs as the list shows them (newest first, as the server sends them), each with where it is: 'away' at the
   * house, 'back', or null (not known). An item sent again later (a redo) is back from its earlier trips.
   */
  function jobRows(jobs) {
    const seen = new Set();
    return (jobs || []).map((j) => {
      // (A plan's jobs are each their own: one item can have several, each with its own trip. #292.)
      const key = j.itemId ? `${j.itemId}|${j.jobId || ''}` : '';
      const later = Boolean(key) && seen.has(key);
      if (key) seen.add(key);
      const done = j.itemStatus === 'printed' || j.itemStatus === 'shipped';
      const state = later ? 'back' : j.houseState === 'away' ? 'away' : j.houseState === 'back' || done ? 'back' : null;
      return { ...j, state, noPrice: j.priced === false };
    });
  }
  /**
   * A printer's or workshop's page (#292, card 10 and card 24, Management 4 Dec 2026): the jobs still with them («شغل
   * عندهم دلوقتي») and every other job («رجع منهم»: back, not known, a redone job's earlier trips), each in jobRows' order.
   */
  function splitJobs(jobs) {
    const rows = jobRows(jobs);
    // (Late jobs first, the most days late at the top; then the others in today's order: #282 re-check 1.)
    const now = rows.filter((j) => j.state === 'away').map((j, i) => ({ j, i })).sort((a, b) => (Number(b.j.late) || 0) - (Number(a.j.late) || 0) || a.i - b.i).map((x) => x.j);
    return { now, back: rows.filter((j) => j.state !== 'away') };
  }
  /** The fold «رجع منهم»: as left (opened or closed by hand), else open by itself while a job in it has no price. */
  const backOpen = (back, was) => (typeof was === 'boolean' ? was : (back || []).some((j) => j.noPrice));
  /**
   * A printer's or workshop's days to pay never set (the box left empty): nothing of it counts late (card 24b), as the
   * server's finance.termsUnset. 0 typed is cash. A supplier is never "not set".
   */
  const termsUnset = (p) => Boolean(p && p.kind === 'house' && (p.termsDays === undefined || p.termsDays === null || p.termsDays === ''));
  /** The days line of «الحساب»: 'none' (not set), 'cash' (0 typed) or 'days'. */
  const termsState = (p) => (termsUnset(p) ? 'none' : Number(p && p.termsDays) > 0 ? 'days' : 'cash');
  /** A WhatsApp number as wa.me takes it: digits only, an Egyptian mobile «01…» as «201…» (as the server makes it). */
  const waDigits = (s) => latin(s).replace(/[^\d]/g, '').replace(/^0(?=1)/, '20');
  /** This month's jobs: how many were sent and what they cost. */
  function houseMonth(jobs, today) {
    const month = String(today || '').slice(0, 8);
    const mine = (jobs || []).filter((j) => String(j.date || '').startsWith(month));
    return { count: mine.length, cost: round2(mine.reduce((n, j) => n + (Number(j.amount) || 0), 0)) };
  }
  /** A printing house in the list with jobs still waiting for their price (the server counts them: `unpriced`). */
  const needsPrice = (p) => Boolean(p && p.kind === 'house' && Number(p.unpriced) > 0);

  // ---------- Materials and stock (part 3): the same rules as the server's (src/stock.js) ----------
  const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
  const UNITS = ['piece', 'sheet', 'meter', 'sqm', 'kg', 'liter', 'roll', 'pack'];
  /** A quantity as typed (0.25 m of film, «٢٫٥»): up to 3 decimals, as the server reads it, or undefined. */
  function qtyOf(v, { min = 0.001, max = 1e7 } = {}) {
    if (typeof v !== 'number' && typeof v !== 'string') return undefined;
    // (The dashboard's one rule for a comma, as the money boxes and the server: "1,250" is 1,250 and "1,5" is 1.5. It
    // was 15 here: every comma was dropped, while the server read 1.5. QA #76.)
    const s = AMT().amountText(v);
    if (s === null) return undefined;
    const n = Number(s);
    if (!Number.isFinite(n) || n < min || n > max) return undefined;
    if (Math.abs(round3(n) - n) > 1e-9) return undefined;
    return round3(n);
  }
  /** A material in the list: below zero (taken with no stock: never a block), low (at or under its warning level) or fine. */
  const matState = (m) => (Number(m.stock) < -1e-9 ? 'neg' : m.low ? 'low' : 'ok');
  const MAT_CHIPS = ['all', 'low', 'neg', 'archived'];
  function matChipMatch(m, chip) {
    if (chip === 'archived') return Boolean(m.archived);
    if (m.archived) return false;
    if (chip === 'low') return Boolean(m.low);
    if (chip === 'neg') return Number(m.stock) < -1e-9;
    return true;
  }
  /** The materials for a search and a chip: below zero first, then low, then by name. */
  function filterMaterials(list, { q = '', chip = 'all' } = {}) {
    const words = norm(q).split(' ').filter(Boolean);
    const rank = (m) => ({ neg: 0, low: 1 }[matState(m)] ?? 2);
    return (list || [])
      .filter((m) => matChipMatch(m, chip) && words.every((w) => norm([m.name, m.note].filter(Boolean).join(' ')).includes(w)))
      .sort((a, b) => rank(a) - rank(b) || String(a.name).localeCompare(String(b.name)));
  }
  const matChipCounts = (list) => Object.fromEntries(MAT_CHIPS.map((c) => [c, (list || []).filter((m) => matChipMatch(m, c)).length]));
  /** A material's listed prices: the cheapest and the highest and whose they are, or null with none listed. */
  function priceRange(m) {
    const list = (m && m.suppliers) || [];
    if (!list.length) return null;
    let lo = list[0];
    let hi = list[0];
    for (const s of list) { if (s.price < lo.price) lo = s; if (s.price > hi.price) hi = s; }
    return { low: lo.price, high: hi.price, cheapest: lo.partyId, highest: hi.partyId, one: Math.abs(hi.price - lo.price) < 0.005 };
  }
  /** A lot from a cancelled bill: `void` (from 29 Nov) or `voided` (bills cancelled before), as the server marks it. */
  const lotVoid = (l) => Boolean(l && (l.void || l.voided));
  /** The price a supplier lists for a material (suggested on a bill's line), or null. */
  const listedPrice = (m, partyId) => { const s = ((m && m.suppliers) || []).find((x) => x.partyId === partyId); return s ? s.price : null; };
  /**
   * What is left of each lot of a material, in the order it is used: first in, first out (by day, then as they came in;
   * the server sends the lots newest first). A cancelled bill's lots are never used.
   */
  function lotQueue(lots, materialId) {
    const mine = (lots || []).filter((l) => l.materialId === materialId && !lotVoid(l)).reverse();
    return mine.map((l, i) => ({ l, i })).sort((a, b) => String(a.l.date).localeCompare(String(b.l.date)) || a.i - b.i).map((x) => x.l).filter((l) => l.left > 1e-9);
  }
  /** One piece with nothing in stock: the highest listed price, else the last price paid, else 0 (as the server). */
  function zeroStockCost(m, lots) {
    const r = priceRange(m);
    if (r) return r.high;
    const last = (lots || []).find((l) => l.materialId === m.id && l.source === 'bill' && !lotVoid(l));
    return last ? last.unitCost : 0;
  }
  /** What the next one costs today: the oldest lot's price while there is stock, else the price with none in stock. */
  function unitCostNow(m, lots) {
    const first = lotQueue(lots, m.id)[0];
    return first && Number(m.stock) > 1e-9 ? first.unitCost : zeroStockCost(m, lots);
  }
  /** A product's materials for one piece today (its blanks, per piece), as the server counts it: { total, parts }. */
  // (ni: a line saved per printed side before 29 Nov counts for nothing: no printing in house. §3.3 point 2.)
  function recipeSums(recipe, materials, lots) {
    let total = 0;
    const parts = (recipe || []).filter((r) => r.per !== 'side').map((r) => {
      const m = (materials || []).find((x) => x.id === r.materialId) || { id: r.materialId, stock: 0, suppliers: [] };
      const unitCost = unitCostNow(m, lots);
      const qty = round3(r.qty);
      total += qty * unitCost;
      return { materialId: r.materialId, qty, unitCost, cost: round2(qty * unitCost), fromStock: Boolean(lotQueue(lots, m.id)[0] && Number(m.stock) > 1e-9) };
    });
    return { total: round2(total), parts };
  }
  /** A count against what is recorded: { key: 'short' | 'over' | 'match', diff } (a shortage is negative). */
  function stockDiff(counted, stock) {
    const diff = round3(counted - (Number(stock) || 0));
    return { key: diff < -1e-9 ? 'short' : diff > 1e-9 ? 'over' : 'match', diff };
  }
  /** Pieces of a material taken while there was none: their cost is put right by the next bill. */
  const owedOf = (materialId, moves) => round3((moves || []).filter((m) => m.materialId === materialId && m.owed > 1e-9 && !m.undone).reduce((n, m) => n + m.owed, 0));
  /**
   * A material's movements, newest first: what came in with a bill (+), what was used for an order, thrown away or sent
   * back to the supplier (−), and each count (what was found against the book). A count's own stock change is said by
   * the count, not twice. A cancelled bill's lot stays in the list marked `cancelled` (it explains why the stock fell)
   * but counts for nothing. Each { kind: 'use'|'waste'|'return'|'count'|'bill', id, date, at, qty (signed), … }.
   */
  function matHistory(materialId, { moves = [], lots = [], counts = [] } = {}) {
    const rows = [];
    for (const m of moves || []) {
      if (m.materialId !== materialId || m.kind === 'count' || m.undone) continue;
      const kind = m.kind === 'waste' || m.kind === 'return' ? m.kind : 'use';
      rows.push({ kind, id: m.id, date: m.date, at: m.createdAt || null, qty: -m.qty, cost: m.cost, owed: m.owed || 0, orderNo: m.orderNo || '', note: m.note || '', by: m.by || '' });
    }
    for (const c of counts || []) if (c.materialId === materialId) rows.push({ kind: 'count', id: c.id, date: c.date, at: c.createdAt || null, qty: c.diff, counted: c.counted, note: c.note || '', by: c.by || '' });
    for (const l of lots || []) if (l.materialId === materialId && l.source === 'bill') rows.push({ kind: 'bill', id: l.id, date: l.date, at: null, qty: l.qty, unitCost: l.unitCost, partyId: l.partyId || '', billId: l.billId || '', ...(lotVoid(l) ? { cancelled: true } : {}) });
    // (Newest day first; on one day, what has its time by its time, a bill (its day only) after them.)
    return rows.map((r, i) => ({ r, i })).sort((a, b) => String(b.r.date).localeCompare(String(a.r.date))
      || (a.r.at && b.r.at ? String(b.r.at).localeCompare(String(a.r.at)) : (a.r.at ? 0 : 1) - (b.r.at ? 0 : 1))
      || a.i - b.i).map((x) => x.r);
  }
  /**
   * The material form checked: { body } for the server, or { error: <words key>, n?, field }. d = { name, unit, lowAt,
   * note, archived, gift, suppliers: [{ partyId, price }] } (a supplier row left empty is dropped). `gift`: ticked «ينفع
   * هدية» (offered in an order's «أضف هدية», public/js/admin-gifts.js): sent as true, else left out (the server's PUT
   * replaces the whole material, so leaving it out clears it, as with `archived`).
   */
  /** W-95 (the owner's rule of 3 Dec 2026): a stock item's three kinds (src/material-kinds.js, without ready-made pieces). */
  const KINDS = ['blank', 'supply', 'packaging'];
  /** The cost account a bill line of each kind goes to (src/material-kinds.js USED_ACCOUNT, D-73). */
  const ACCOUNT_KIND = { blank: '5100', supply: '5110', packaging: '5150' };
  function checkMaterial(d, { isNew = false } = {}) {
    const name = String(d.name || '').replace(/\s+/g, ' ').trim();
    if (!name) return { error: 'fin.md.e.name', field: 'name' };
    // (W-95: a new item names its kind; an item saved before the kinds may get one here, or keep none.)
    const kind = String(d.kind || '');
    if ((isNew || kind) && !KINDS.includes(kind)) return { error: 'fin.md.e.kind', field: 'kind' };
    if (!UNITS.includes(d.unit)) return { error: 'fin.md.e.unit', field: 'unit' };
    const lowText = String(d.lowAt == null ? '' : d.lowAt).trim();
    const lowAt = lowText === '' ? null : qtyOf(lowText, { min: 0 });
    if (lowAt === undefined) return { error: 'fin.md.e.low', field: 'lowAt' };
    const suppliers = [];
    for (let i = 0; i < (d.suppliers || []).length; i++) {
      const s = d.suppliers[i];
      const price = String(s.price == null ? '' : s.price).trim();
      if (!s.partyId && !price) continue;
      const n = i + 1;
      if (!s.partyId) return { error: 'fin.md.e.supplier', n, field: `sup-${i}` };
      if (suppliers.some((x) => x.partyId === s.partyId)) return { error: 'fin.md.e.twice', n, field: `sup-${i}` };
      const p = amountOf(price, { min: 0, max: 1e7 });
      if (p === undefined) return { error: 'fin.md.e.price', n, field: `price-${i}` };
      suppliers.push({ partyId: s.partyId, price: p });
    }
    const note = String(d.note || '').trim();
    return { body: { name, unit: d.unit, ...(kind ? { kind } : {}), lowAt, suppliers, ...(note ? { note } : {}), ...(d.archived ? { archived: true } : {}), ...(d.gift === true ? { gift: true } : {}) } };
  }
  /**
   * A product's recipe checked: { recipe } for the server, or { error, n, field }. Rows: [{ materialId, qty, per }]; a row
   * with no material is dropped; a material no longer used, or a line per printed side, can't be in it (the server
   * refuses both). Every line is per piece.
   */
  /**
   * W-95: what a recipe may take: blanks (not archived); an item saved before the kinds only while a recipe takes it
   * already (it reads as a blank there, until it is sorted).
   */
  function recipeChoices(materials, recipes) {
    const used = new Set(Object.values(recipes || {}).flatMap((r) => (r || []).filter((x) => x && x.per !== 'side').map((x) => x.materialId)));
    return (materials || []).filter((m) => !m.archived && (m.kind === 'blank' || (!KINDS.includes(m.kind) && used.has(m.id))));
  }
  function checkRecipe(rows, materials) {
    const recipe = [];
    for (let i = 0; i < (rows || []).length; i++) {
      const r = rows[i];
      if (!r.materialId) continue;
      const n = i + 1;
      const m = (materials || []).find((x) => x.id === r.materialId);
      if (!m || m.archived) return { error: 'fin.rc.e.archived', n, field: `mat-${i}` };
      if (recipe.some((x) => x.materialId === r.materialId)) return { error: 'fin.rc.e.twice', n, field: `mat-${i}` };
      const qty = qtyOf(r.qty, { min: 0.001, max: 1e5 });
      if (qty === undefined) return { error: 'fin.rc.e.qty', n, field: `qty-${i}` };
      // (Blanks only, one set per piece. Owner, 29 Nov; W-95, 3 Dec: the server refuses anything else.)
      if (r.per === 'side') return { error: 'fin.rc.e.side', n, field: `mat-${i}` };
      if (KINDS.includes(m.kind) && m.kind !== 'blank') return { error: 'fin.rc.e.kind', n, field: `mat-${i}` };
      recipe.push({ materialId: r.materialId, qty, per: 'piece' });
    }
    return { recipe };
  }

  // ---------- A bill line's item and the stock's materials (#75) ----------
  /**
   * The words of an item typed on a bill or of a material's name, to compare them: as norm() (any digits, the letters
   * people type either way), without Arabic marks, tatweel or punctuation, a number apart from its unit ("11oz" is
   * "11 oz"), «ال» left off a longer word.
   */
  function itemWords(s) {
    return norm(String(s == null ? '' : s).replace(/[ً-ٰٟـ]/g, ''))
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .replace(/(\d)(\p{L})/gu, '$1 $2')
      .replace(/(\p{L})(\d)/gu, '$1 $2')
      .split(' ')
      .filter(Boolean)
      .map((w) => (w.length > 3 && w.startsWith('ال') ? w.slice(2) : w));
  }
  /**
   * Does a word typed fit a word of a name? The same word; its start (two letters or more, or any while it is still
   * being typed); or the word with a plural ending (mugs, «مجات»). A number only whole (11 is never 1 or 15), except
   * while it is still being typed.
   */
  function wordFits(typed, word, typing = false) {
    if (typed === word) return true;
    if (/^\d/.test(typed) || /^\d/.test(word)) return typing && /^\d+$/.test(typed) && word.startsWith(typed);
    if ((typed.length >= 2 || typing) && word.startsWith(typed)) return true;
    return word.length >= 2 && typed.length >= 3 && typed.startsWith(word) && typed.length - word.length <= 2;
  }
  /** Each of `a` fits a word of `b` of its own (`typing`: the last of `a` is still being typed). */
  function wordsIn(a, b, typing = false) {
    const used = new Set();
    return a.every((w, i) => {
      const at = b.findIndex((x, j) => !used.has(j) && wordFits(w, x, typing && i === a.length - 1));
      if (at < 0) return false;
      used.add(at);
      return true;
    });
  }
  /**
   * How an item typed fits a material's name: null when they don't (a word typed is in none of the name's words, and
   * the name isn't all in what was typed either), else { score, close }: score, how much of the name it says (1: all
   * of it); close, it plainly names the material (two words or more, or half the name; or the whole name and more).
   */
  function itemFit(text, name, typing = false) {
    const typed = itemWords(text);
    const have = itemWords(name);
    if (!typed.length || !have.length) return null;
    const letters = typed.join('').length;
    if (wordsIn(typed, have, typing)) {
      const score = typed.length / have.length;
      return { score: Math.min(1, score), close: letters >= 3 && (typed.length >= 2 || score >= 0.5) };
    }
    // (The whole name and more: «مج سادة أبيض ١١ أونص، كرتونة».)
    if (!typing && have.join('').length >= 3 && wordsIn(have, typed)) return { score: have.length / typed.length, close: true };
    return null;
  }
  /**
   * The materials an item typed on a bill's line may be (the suggestions under «الصنف»): the bill's supplier's own
   * first, then the closest; each { m, own, score, close }. Nothing for fewer than 2 letters typed.
   */
  function matchMaterials(text, materials, { partyId = '', typing = true, limit = 6 } = {}) {
    if (itemWords(text).join('').length < 2) return [];
    const out = [];
    for (const m of materials || []) {
      if (!m || m.archived || !m.name) continue;
      const f = itemFit(text, m.name, typing);
      if (!f) continue;
      out.push({ m, own: Boolean(partyId) && listedPrice(m, partyId) != null, score: f.score, close: f.close });
    }
    out.sort((a, b) => Number(b.own) - Number(a.own) || b.score - a.score || String(a.m.name).localeCompare(String(b.m.name)));
    return out.slice(0, limit);
  }
  /**
   * The one material a line's item plainly names (asked about before the bill is saved without it), or null: the
   * supplier's own first; two equally close is no answer.
   */
  function bestMaterial(text, materials, { partyId = '' } = {}) {
    const all = matchMaterials(text, materials, { partyId, typing: false, limit: Infinity }).filter((x) => x.close);
    const own = all.filter((x) => x.own);
    const pool = own.length ? own : all;
    if (!pool.length) return null;
    if (pool.length > 1 && Math.abs(pool[0].score - pool[1].score) < 1e-9) return null;
    return pool[0].m;
  }
  /**
   * Money waiting for Management's approval on the cash book (#75) for a chip, newest first: on 'in' / 'out' by its
   * sign (a transfer or a count is neither); on 'all' and a place's own chip (the server sends only its own) all of it.
   */
  function waitingRows(list, chip = 'all') {
    const rows = (list || []).filter((w) => w && w.approvalId).slice().sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
    if (chip !== 'in' && chip !== 'out') return rows;
    return rows.filter((w) => w.kind !== 'transfer' && w.kind !== 'count' && (chip === 'in' ? w.amount > 0 : w.amount < 0));
  }
  /** Names as one phrase: «فودافون كاش وإنستاباي», «أ، ب وج» / "A, B and C". */
  function andList(names, ar) {
    const l = (names || []).filter(Boolean);
    if (l.length < 2) return l.join('');
    return `${l.slice(0, -1).join(ar ? '، ' : ', ')}${ar ? ' و' : ' and '}${l[l.length - 1]}`;
  }
  /** «لـ» before a name in Arabic: «للخزنة (كاش)» for a name with «ال», «لـ فودافون كاش» otherwise. */
  const arTo = (s) => { const n = String(s == null ? '' : s).trim(); return n.startsWith('ال') ? `لل${n.slice(2)}` : `لـ ${n}`; };

  // ---------- «سجّل فاتورتهم» (ni: #240): the sheet's numbers, as src/house-invoice.js works them out ----------
  /** Last month's first and last day, the period an invoice usually covers (it can be changed). */
  function lastMonthOf(day) {
    const first = `${day.slice(0, 8)}01`;
    const end = addDays(first, -1);
    return { from: `${end.slice(0, 8)}01`, to: end };
  }
  const hiIn = (j, st) => (!st.from || j.date >= st.from) && (!st.to || j.date <= st.to);
  /** The jobs ticked by the period (never one waiting in another invoice for Management). */
  const hiTickedBy = (open, st) => new Set((open || []).filter((j) => !j.waiting && hiIn(j, st)).map((j) => j.id));
  /**
   * The sheet's numbers, as the server works them out: the ticked jobs and their sum, their invoice's total, the
   * difference, what is left of it after a job's price is fixed, and what the invoice adds to their account.
   */
  function hinvSums(open, st) {
    const ticked = (open || []).filter((j) => st.ticked.has(j.id));
    const ours = round2(ticked.reduce((n, j) => n + (Number(j.amount) || 0), 0));
    const total = String(st.total || '').trim() ? amountOf(st.total, { min: 0, max: 1e8 }) : undefined;
    const diff = total === undefined ? null : round2(total - ours);
    const fixJob = ticked.find((j) => j.id === st.fixId) || null;
    const fixAmount = String(st.fixAmount || '').trim() ? amountOf(st.fixAmount, { min: 0, max: 1e7 }) : undefined;
    const after = diff === null || !fixJob || fixAmount === undefined ? null : round2(diff - (fixAmount - fixJob.amount));
    const exact = diff !== null && Math.abs(diff) < 0.005;
    let added = 0;
    if (!exact && st.how === 'fix' && fixJob && fixAmount !== undefined) added = round2(Math.max(0, fixAmount - fixJob.amount));
    if (!exact && st.how === 'extra' && diff > 0) added = diff;
    return { ticked, ours, total, diff, exact, fixJob, fixAmount, after, added };
  }
  /** The sheet checked before sending: { body } or { error: <words key>, field }. */
  function checkHinv(d, st) {
    const s = hinvSums(d.open, st);
    if (!String(st.no || '').trim()) return { error: 'fin.hi.e.no', field: 'no' };
    if (!isDay(st.date)) return { error: 'fin.e.date', field: 'date' };
    if ((st.from && !isDay(st.from)) || (st.to && !isDay(st.to)) || (st.from && st.to && st.from > st.to)) return { error: 'fin.hi.e.period', field: 'from' };
    if (s.total === undefined) return { error: 'fin.hi.e.total', field: 'total' };
    if (!s.ticked.length) return { error: 'fin.hi.e.jobs', field: '' };
    const body = { partyId: d.party.id, no: String(st.no).trim(), date: st.date, ...(st.from ? { from: st.from } : {}), ...(st.to ? { to: st.to } : {}), total: s.total, chargeIds: s.ticked.map((j) => j.id) };
    if (!s.exact) {
      if (!st.how) return { error: 'fin.hi.e.why', field: '' };
      body.how = st.how;
      if (st.how === 'fix') {
        if (!s.fixJob) return { error: 'fin.hi.e.fixJob', field: 'fixJob' };
        if (s.fixAmount === undefined) return { error: 'fin.hi.e.fixAmount', field: 'fixAmount' };
        if (Math.abs(s.after) >= 0.005) return { error: 'fin.hi.e.notZero', field: 'fixAmount' };
        body.fix = { chargeId: s.fixJob.id, amount: s.fixAmount, ...(st.fixList && s.fixJob.canList ? { priceList: true } : {}) };
      } else if (st.how === 'extra') {
        if (s.diff < 0) return { error: 'fin.hi.e.extraLess', field: '' };
        if (!String(st.reason || '').trim()) return { error: 'fin.hi.e.reason', field: 'reason' };
        body.extra = { reason: String(st.reason).trim() };
      }
    }
    return { body, sums: s };
  }
  const helpers = { round2, latin, amountOf, qtyOf, commaDoubts, commaKey, isDay, addDays, daysBetween, lineSums, blankLine, billTyped, lotVoid, billCopy, billSums, checkBill, allocate, periodOf, partyState, norm, chipMatch, filterParties, chipCounts, moveRows, digitsOnly, countView, everCounted, paidThatDay, takenThatDay, REASONS, METHODS, priceKey, putPrice, dropPrice, jobAmount, listPriceFor, jobRows, splitJobs, backOpen, termsUnset, termsState, waDigits, houseMonth, needsPrice, round3, UNITS, qtyOf, matState, MAT_CHIPS, matChipMatch, filterMaterials, matChipCounts, priceRange, listedPrice, lotQueue, zeroStockCost, unitCostNow, recipeSums, hinvSums, checkHinv, hiTickedBy, lastMonthOf, stockDiff, owedOf, matHistory, checkMaterial, checkRecipe, KINDS, recipeChoices, itemWords, wordFits, itemFit, matchMaterials, bestMaterial, waitingRows, andList, arTo };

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
    folds: {}, // a printer's or workshop's page: its folds opened or closed by hand ('back', 'makes', 'prices'), #292
    mat: null, // GET /api/admin/materials
    matErr: '',
    matQ: '',
    matChip: 'all',
    matOpen: null, // the material open beside the list
    oneUnpriced: false, // Today's «شغل من غير سعر» pressed: one such house opens its account
    limitOpen: false, // «ⓘ حدود الموافقة» opened (#75)
  };
  const JOBS_PAGE = 20;
  const drawn = { parties: '', cash: '', mat: '' };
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
  /**
   * Every save of this screen. QA #76: when it comes from a form (`saving`: a dialog being submitted, the bill), its
   * money boxes typed like "1,5" are asked about first («قصدك ١٫٥٠ ج.م.؟»); «عدّلها» sends nothing (CHANGE is thrown:
   * the form stays open as typed).
   */
  const CHANGE = { change: true };
  let saving = null; // { form, sure }: the form a save is coming from, and what was answered «أيوه، سجّلها» on it
  async function send(url, method, body) {
    const from = saving;
    if (from && body !== undefined && !(await sureOfCommas(from.form, from.sure))) throw CHANGE;
    return o.api(url, { method, headers: JSONH(), ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  }
  /** fn() run as the save of that form: what it sends is asked about first (see send). */
  async function savingFrom(form, sure, fn) {
    const was = saving;
    saving = { form, sure };
    try { return await fn(); } finally { saving = was; }
  }

  /** A day as "24 Nov" / «٢٤ نوفمبر» (with the year when it isn't this year's). */
  function dayText(ymd, { year = false, weekday = false } = {}) {
    if (!isDay(ymd)) return '';
    const withYear = year || ymd.slice(0, 4) !== today().slice(0, 4);
    try {
      // (`weekday`: «الاتنين ٣٠ نوفمبر» / "Monday 30 November", as «عند المطابع والورش» names an agreed day. #292.)
      if (weekday) return new Date(`${ymd}T12:00:00Z`).toLocaleDateString(P().lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC' }).replace('،', '');
      return new Date(`${ymd}T12:00:00Z`).toLocaleDateString(P().lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC' });
    } catch (e) { return ymd; }
  }
  /** A movement's day, with its time in Cairo when it was recorded that same day. */
  function whenText(m) {
    if (m.at && window.AdminRoles && AdminRoles.cairoDay(m.at) === m.date) {
      try {
        return new Date(m.at).toLocaleString(P().lang === 'ar' ? 'ar-EG' : 'en-GB', { hourCycle: 'h12', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' });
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
  /** An order's number as the rest of the dashboard shows it: «#٢٤٥١» / "#2451" (POD.orderNo), kept in its direction. */
  const orderRef = (n) => (n ? ref(P().orderNo(n)) : '');
  /**
   * An action whose dialog reads the network before it opens: a second click meanwhile is ignored. Until the dialog is
   * open nothing blocks the page, so a double click would open two dialogs with the same amount, each saving.
   */
  const loading = new Set();
  async function onlyOnce(key, fn) {
    if (loading.has(key)) return undefined;
    loading.add(key);
    try { return await fn(); } finally { loading.delete(key); }
  }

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
  const tile = (key, value, label, cls = '', late = '') => `<div class="na-num ${cls}" data-fin-tile="${esc(key)}"><b>${esc(value)}</b><span>${esc(label)}</span>${late ? `<small class="fin-late" data-fin-late>${esc(late)}</small>` : ''}</div>`;

  // ==================== A dialog over the page (a form, a few fields) ====================
  /**
   * Fields: { key, label, type: 'text'|'amount'|'qty'|'date'|'select'|'textarea'|'check', value, options: [{ v, label }],
   * hint, dir, inputmode, placeholder, maxlength } or { row: [field, field] } for two side by side. 'amount' is money
   * (asked about before saving when typed like "1,5": see send); 'qty' the same box for a quantity. `live(values)`
   * gives { html, ok } shown under the fields as they change; `submit(values)` saves and returns { error, field }
   * to stay open, 'pending' / anything else to close (the promise's value). Escape and Cancel give null. `focus`: the
   * name of the box the cursor starts in (else the first). `cancel` / `cancelAs`: another label for the Cancel button and
   * what it gives (a question with two answers, «لأ» and «أيوه», where Escape alone goes back).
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
    else if (f.type === 'amount' || f.type === 'qty') input = `<input type="text" ${common}${f.type === 'amount' ? ' data-fin-money' : ' data-fin-qty'} inputmode="decimal" autocomplete="off" dir="ltr" maxlength="20" value="${esc(f.value == null ? '' : f.value)}"${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''}>`;
    else input = `<input type="text" ${common} autocomplete="off" maxlength="${f.maxlength || 120}" dir="${esc(f.dir || 'auto')}"${f.inputmode ? ` inputmode="${esc(f.inputmode)}"` : ''} value="${esc(f.value == null ? '' : f.value)}"${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''}>`;
    return `<label for="${id}">${esc(f.label)}${hint}${input}</label>`;
  }
  const valuesOf = (form) => {
    const v = {};
    form.querySelectorAll('[name]').forEach((el) => { v[el.name] = el.type === 'checkbox' ? el.checked : el.value; });
    return v;
  };
  function modal({ title, note = '', fields = [], body = '', ok, danger = false, live = null, submit, extra = '', onClick = null, wide = false, focus = '', cancel = '', cancelAs = null }) {
    return new Promise((resolve) => {
      const dlg = document.createElement('dialog');
      dlg.className = `fin-dlg${wide ? ' wide' : ''}`;
      dlg.innerHTML = `<form class="na-form" novalidate>
        <h3>${esc(title)}</h3>${note ? `<p class="muted fin-dlg-note">${esc(note)}</p>` : ''}
        ${body}${fields.map(fieldHtml).join('')}
        <div class="fin-live" data-live aria-live="polite"></div>
        <p class="na-note bad" data-err role="alert" hidden></p>
        <div class="acts">${extra}<button class="btn" type="button" data-close>${esc(cancel || t(ok ? 'me.cancel' : 'fin.close'))}</button>${ok ? `<button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="submit" data-ok>${esc(ok)}</button>` : ''}</div>
      </form>`;
      document.body.appendChild(dlg);
      dialogs++;
      const form = dlg.querySelector('form');
      const okBtn = dlg.querySelector('[data-ok]');
      const sure = []; // (QA #76: the money boxes of this dialog already answered «أيوه، سجّلها»)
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
      dlg.querySelector('[data-close]').addEventListener('click', () => finish(cancelAs));
      if (onClick) dlg.addEventListener('click', (e) => onClick(e, { dlg, form, finish, refresh, showErr }));
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!submit || (okBtn && okBtn.disabled)) return;
        showErr('');
        if (okBtn) okBtn.disabled = true;
        try {
          const r = await savingFrom(form, sure, () => submit(valuesOf(form), dlg));
          if (r && r.error) return showErr(r.error, r.field);
          finish(r === undefined ? true : r);
        } catch (err) {
          // («عدّلها» on «قصدك ١٫٥٠ ج.م.؟»: nothing sent, the dialog as typed, the cursor in that box.)
          if (err === CHANGE) return;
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
      // (A question with no boxes starts on its answer, unless that answer removes something.)
      const first = (focus && form.querySelector(`[name="${CSS.escape(focus)}"]`)) || form.querySelector('input:not([type="checkbox"]):not([type="radio"]), select, textarea') || (okBtn && !danger && cancelAs !== null ? okBtn : null);
      if (first) first.focus();
    });
  }
  // ---------- «قصدك ١٫٥٠ ج.م.؟»: a comma read as the decimal mark is asked about before saving (QA #76) ----------
  /** A form's money boxes that will be sent: not one of a way of paying that isn't chosen (the bill's «جزء دلوقتي»). */
  const moneyBoxes = (form) => [...form.querySelectorAll('input[data-fin-money], input[data-fin-qty]')].filter((el) => {
    if (el.disabled || (el.hasAttribute('data-fin-qty') && el.closest('[hidden]'))) return false; // (a return's quantity shows for a material only)
    const opt = el.closest('.fin-opt');
    return !opt || Boolean(opt.querySelector('input[type="radio"]:checked'));
  });
  /** What a money box is called on the screen: its label (a bill's line: «سعر الوحدة ٢»; a material's price: with its supplier). */
  function boxLabel(el) {
    const lab = el.closest('label');
    const own = el.getAttribute('aria-label') || (lab ? [...lab.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ') : '');
    const row = el.closest('.fin-sup-row');
    const sel = row && row.querySelector('select');
    const who = sel && sel.value && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : '';
    return [own.replace(/\s+/g, ' ').trim(), who.trim()].filter(Boolean).join(SEP());
  }
  /**
   * True when the form may be saved as typed. A money box typed like "1,5" is shown back first, once for the whole form:
   * «قصدك ١٫٥٠ ج.م.؟», each box as «كتبت 1,5 وهتتسجل ١٫٥٠ ج.م.». «أيوه، سجّلها»: remembered in `sure`, so the same
   * form saved again (the server refused it) is not asked twice; a box changed since is. «عدّلها», Escape: false, the
   * cursor in the first such box, the form as typed.
   */
  async function sureOfCommas(form, sure) {
    if (!form) return true;
    const boxes = moneyBoxes(form).map((el) => ({ el, name: el.name, label: boxLabel(el), value: el.value, qty: el.hasAttribute('data-fin-qty') }));
    // (An answer is for what the box said then: one changed and saved since is asked about again, even typed back.)
    const now = boxes.map(commaKey);
    for (let i = sure.length - 1; i >= 0; i--) if (!now.includes(sure[i])) sure.splice(i, 1);
    const doubts = commaDoubts(boxes, sure);
    if (!doubts.length) return true;
    // (A quantity is read back as a number: «كتبت 1,5 وهتتسجل ١٫٥»; money with its «ج.م.».)
    const said = (x) => (x.qty ? qtyNum(x.amount) : money(x.amount));
    const line = (x) => esc(t('fin.cm.line', { typed: ltr(x.typed), amount: said(x) }));
    const yes = await modal({
      title: doubts.length === 1 ? t('fin.cm.title', { amount: said(doubts[0]) }) : t(doubts.every((x) => x.qty) ? 'fin.cm.titleQty' : 'fin.cm.titleMany'),
      body: `<ul class="fin-cm" data-fin-commas>${doubts.map((x) => `<li data-fin-comma="${esc(x.name)}">${x.label ? `<b>${esc(x.label)}</b>` : ''}<span>${line(x)}</span></li>`).join('')}</ul>
        <p class="muted fin-dlg-note">${esc(t('fin.cm.note'))}</p>`,
      ok: t('fin.cm.yes'), cancel: t('fin.cm.change'),
      submit: async () => 'yes',
    });
    if (yes === 'yes') {
      sure.push(...doubts.map(commaKey));
      return true;
    }
    const first = boxes.find((b) => b.name === doubts[0].name).el;
    // (The bill's form drawn again meanwhile: that same box of the form now on the page.)
    const box = first.isConnected ? first : document.querySelector(`[data-fin-bill] [name="${CSS.escape(doubts[0].name)}"]`);
    if (box) box.focus();
    return false;
  }
  /** The note that a team member's amount over the limit waits for Management. */
  const waitNote = (key, amount, limit) => (!isMgmt() && amount > Number(limit) ? `<p class="na-note warn" data-fin-wait>${esc(t(key, { limit: money(limit), amount: money(amount) }))}</p>` : '');
  const placeOptions = (places, { blank = false } = {}) => [...(blank ? [{ v: '', label: t('fin.b.pick') }] : []), ...livePlaces(places).map((p) => ({ v: p.id, label: P().tr(p.name) }))];
  const defaultPlace = (places) => { const l = livePlaces(places); return (l.find((p) => p.id === 'cash') || l.find((p) => p.kind === 'cash') || l[0] || {}).id || ''; };
  /** A few facts as a list ([label, html already escaped] pairs; null left out). */
  const dlHtml = (rows) => `<dl class="fin-dl">${rows.filter(Boolean).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
  /**
   * Something opened to look at, and (Management, `btn` given) to take back: a return, a movement of the cash book, a
   * waste, a count. As with a payment: its «شيل» button asks first (the in-page dialog), then the server is told, the
   * screen redrawn, and only then "taken back" said.
   */
  async function takeBack({ title, body, btn = '', ask, note, url, redraw, done }) {
    const go = await modal({
      title, body,
      extra: btn ? `<button type="button" class="btn btn-danger" data-fin-undo>${esc(btn)}</button>` : '',
      onClick: (ev, m) => { if (ev.target.closest('[data-fin-undo]')) m.finish('undo'); },
    });
    if (go !== 'undo') return;
    const sure = await o.ask({ title: ask, note, fields: [], ok: btn, danger: true });
    if (!sure) return;
    let ok = false;
    try {
      await send(url, 'DELETE');
      ok = true;
    } catch (err) {
      if (err.status === 401) throw err;
      if (!pending(err)) toast(err.message, 'error');
    }
    await redraw();
    if (ok) toast(done);
  }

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
      <div class="na-acts"><button class="btn btn-sm" type="button" data-fin="open" data-id="${esc(p.id)}">${esc(t('fin.statementBtn'))}</button>${settleable(p, bal) ? `<button class="btn btn-sm" type="button" data-fin="pay" data-id="${esc(p.id)}">${esc(t('fin.payBtn'))}</button>` : ''}</div>
    </div>`;
  }
  /**
   * Can money still move on this account? A printing house deleted while we still owe it (or it owes us) keeps Pay and
   * Return / discount until the balance is settled (the server still takes them); only new bills and its details go.
   */
  const settleable = (p, balance) => !p.gone || Math.abs(round2(balance)) >= 0.005;
  function chipsHtml() {
    const list = (S.parties && S.parties.parties) || [];
    const n = chipCounts(list);
    return CHIPS.filter((c) => (c !== 'archived' && c !== 'unpriced') || n[c] || S.chip === c).map((c) => `<button type="button" class="na-chip${S.chip === c ? ' on' : ''}" data-fin-chip="${c}" aria-pressed="${S.chip === c}">${esc(t(`fin.chip.${c}`))} <small>${esc(P().num(n[c]))}</small></button>`).join('');
  }
  function rowsHtml() {
    const d = S.parties;
    const list = (d && d.parties) || [];
    if (!list.length) return `<div class="na-empty"><b>${esc(t('fin.none'))}</b></div>`;
    const shown = filterParties(list, { q: S.q, chip: S.chip });
    if (!shown.length) return `<div class="na-empty">${esc(t('fin.noMatch'))}</div>`;
    return `<div class="na-list">${shown.map((p) => partyRow(p, d.today || today())).join('')}</div>`;
  }
  /**
   * The limit under a screen (`more`: what that screen adds, e.g. the cash book's transfers): a small «ⓘ حدود الموافقة»
   * that opens its sentence (#75: the long sentence no longer under every screen); Management's «غيّر الحد» beside it.
   */
  function limitLine(limit, more = '') {
    if (limit == null) return '';
    const id = `fin-lim-${++seq}`;
    const open = Boolean(S.limitOpen);
    return `<div class="fin-limit" data-fin-limit><button type="button" class="fin-limit-btn" data-fin-limtoggle aria-expanded="${open}" aria-controls="${id}"><span class="fin-limit-i" aria-hidden="true">ⓘ</span>${esc(t('fin.limitBtn'))}</button>${isMgmt() ? `<button type="button" class="link-btn" data-fin="limit">${esc(t('fin.limitChange'))}</button>` : ''}
      <p class="fin-limit-text" id="${id}" data-fin-limtext${open ? '' : ' hidden'}>${esc([t('fin.limitNote', { amount: money(limit) }), more].filter(Boolean).join(' '))}</p></div>`;
  }
  /** «ⓘ حدود الموافقة» pressed: its sentence shown or hidden (kept so on the next screen and refresh). */
  function limitToggle(btn) {
    S.limitOpen = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(S.limitOpen));
    const box = document.getElementById(btn.getAttribute('aria-controls'));
    if (box) box.hidden = !S.limitOpen;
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
      const first = lines[0] ? `${lines[0].text}${lines.length > 1 ? ` ${t('fin.l.more', { n: P().num(lines.length - 1) })}` : ''}` : '';
      return [head, first].filter(Boolean).join(SEP());
    }
    if (e.kind === 'job') return [t('fin.l.job', { no: orderRef(e.orderNo) }), e.text].filter(Boolean).join(SEP());
    if (e.kind === 'payment') return [t('fin.l.payment'), placeName(e.placeId, a.places), e.ref ? ltr(e.ref) : ''].filter(Boolean).join(SEP());
    // (acct: a cheque paid to them, or one they gave us, recorded in «الشيكات». Accounting stage 3.)
    if (e.kind === 'cheque') return t('fin.l.cheque', { no: ltr(e.no || '') });
    if (e.kind === 'asset') return t('fin.l.asset', { name: e.text || '' }); // (acct: a machine bought on credit. Stage 5.)
    if (e.kind === 'extra') return t('fin.l.extra', { no: ltr(e.no || ''), why: e.text || '' }); // (ni: on their invoice, D-72)
    return [t('fin.l.return'), e.text].filter(Boolean).join(SEP());
  }
  function statementHtml(a) {
    const st = a.statement;
    // (The columns say who: «علينا» / «دفعنا», no «(مدين)» / «(دائن)»: owner's decision, #75.)
    const dr = esc(t('fin.c.dr'));
    const cr = esc(t('fin.c.cr'));
    const row = (cls, date, what, d, c, bal) => `<tr class="${cls}"><td>${esc(date)}</td><td>${what}</td><td data-l="${dr}">${d ? esc(money(d)) : ''}</td><td data-l="${cr}">${c ? esc(money(c)) : ''}</td><td><b>${esc(money(bal))}</b></td></tr>`;
    // (A bill, a payment or a return opens its own dialog; a job sent to a house opens the job's, where its cost is put
    // right.)
    const jobs = new Set((a.jobs || []).map((j) => j.id));
    const lines = st.lines.map((e) => {
      const text = esc(lineText(e, a));
      // (#102: a bill saved from its photo has the photo beside its name.)
      const photo = e.kind === 'bill' && reader() ? reader().linkHtml(((a.bills || []).find((b) => b.id === e.id) || {}).photo) : '';
      const what = e.kind === 'bill' || e.kind === 'payment' || e.kind === 'return' ? `<button type="button" class="fin-link" data-fin="item" data-kind="${e.kind}" data-id="${esc(e.id)}">${text}</button>${photo ? ` ${photo}` : ''}`
        : e.kind === 'job' && jobs.has(e.id) ? `<button type="button" class="fin-link" data-fin="job" data-id="${esc(e.id)}">${text}</button>` : text;
      return row(`fin-line fin-${e.kind}`, dayText(e.date), what, e.debit, e.credit, e.balance);
    }).join('');
    const closeKey = st.closing > 0.004 ? 'owe' : st.closing < -0.004 ? 'ahead' : 'zero';
    // (The closing words say who owes whom, «(لينا)» / «(علينا)», so the amount is shown without its sign, as the
    // statement page does.)
    return `<table class="fin-table">
      <thead><tr><th>${esc(t('fin.c.date'))}</th><th>${esc(t('fin.c.what'))}</th><th>${dr}</th><th>${cr}</th><th>${esc(t('fin.c.bal'))}</th></tr></thead>
      <tbody>
        ${row('fin-open', dayText(st.from), esc(t('fin.st.opening')), 0, 0, st.opening)}
        ${lines || `<tr class="fin-none"><td colspan="5">${esc(t('fin.st.empty'))}</td></tr>`}
        ${row('fin-close', '', esc(t(`fin.st.closing.${closeKey}`)), st.debit, st.credit, Math.abs(st.closing))}
      </tbody></table>
`;
  }
  function openBillsHtml(a) {
    const open = a.open || [];
    const day = a.today || today();
    // ("Every bill is paid" only when there was a bill to pay.)
    if (!open.length) return `<p class="muted fin-allpaid">${esc(t((a.bills || []).length || (a.jobs || []).length ? 'fin.open.none' : 'fin.open.noBills'))}</p>`;
    const pay = settleable(a.party, (a.summary || {}).balance);
    // (A printer's or workshop's days to pay not set: no line has a due day, «لسه ملهاش ميعاد», never late. #292 24b.)
    const noDue = termsUnset(a.party);
    return `<div class="na-list fin-bills">${open.map((b) => {
      const st = b.noDue || noDue ? (b.paid > 0 ? tag(t('fin.open.part'), 'amber') : `<span class="na-tag" data-fin-nodue>${esc(t('fin.open.noDue'))}</span>`) : b.overdue ? tag(t('fin.open.late', { date: dayText(b.dueDate) }), 'red') : b.paid > 0 ? tag(t('fin.open.part'), 'amber') : tag(t('fin.open.due', { date: dayText(b.dueDate) }), b.dueDate <= addDays(day, 7) ? 'amber' : '');
      const name = b.kind === 'job' ? t('fin.l.job', { no: orderRef(b.no) }) : b.no ? t('fin.l.bill', { no: ref(b.no) }) : t('fin.l.billNoNo');
      return `<div class="na-row" data-fin-open="${esc(b.id)}"><span class="fin-ico">${I('file')}</span>
        <div><b>${esc(name)}</b> ${st}<small>${esc([dayText(b.date), t('fin.open.total', { amount: money(b.total) })].join(SEP()))}</small></div>
        <div class="na-acts"><b class="fin-left">${esc(t('fin.open.left', { amount: money(b.left) }))}</b>${!pay ? '' : `<button class="btn btn-sm" type="button" data-fin="pay" data-id="${esc(a.party.id)}" data-amount="${esc(b.left)}">${esc(t('fin.payBtn'))}</button>`}</div></div>`;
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
  /** A making method's name («تطريز», "Embroidery"); none: «أي طريقة» / "Any method". */
  const methodName = (process) => (!process ? t('fin.hp.anyMethod') : METHODS.includes(process) ? t(`fin.hp.m.${process}`) : String(process).toUpperCase());
  /** A line as a sentence names it: «تيشيرت كلاسيك، M، تطريز» (the method only when it has one). */
  const priceLineName = (x) => [productName(x.productId), sizeName(x.productId, x.sizeId), ...(x.process ? [methodName(x.process)] : [])].join(SEP());
  function houseTiles(a) {
    const s = a.summary || {};
    const bal = round2(s.balance);
    const m = houseMonth(a.jobs, a.today || today());
    // (Days to pay not set: the amount only, never red. #292 24b.)
    const late = s.overdue > 0 && !termsUnset(a.party);
    return `<div class="na-nums fin-tiles">
      ${tile('balance', money(Math.abs(bal)), t(bal < -0.004 ? 'fin.a.ahead.house' : 'fin.a.owe.house'), late ? 'bad' : '', late && s.oldestOverdue ? t('fin.a.late', { date: dayText(s.oldestOverdue) }) : '')}
      ${tile('jobsMonth', P().num(m.count), t('fin.h.jobsMonth'))}
      ${tile('costMonth', money(m.cost), t('fin.h.costMonth'))}
      ${tile('paidMonth', money(s.paidMonth || 0), t('fin.h.paidMonth'))}
    </div>`;
  }
  /**
   * The price list in the order people look for it: by product name, "every size" first, then "any method" first. A
   * line's method is named when it has one, and «أي طريقة» on the other lines of a product that has lines by method.
   */
  function priceRows(prices) {
    const byMethod = new Set((prices || []).filter((x) => x.process).map((x) => x.productId));
    return (prices || []).map((x) => ({ ...x, key: priceKey(x), product: productName(x.productId), size: sizeName(x.productId, x.sizeId), method: x.process || byMethod.has(x.productId) ? methodName(x.process) : '' }))
      .sort((a, b) => a.product.localeCompare(b.product) || (a.sizeId ? 1 : 0) - (b.sizeId ? 1 : 0) || a.size.localeCompare(b.size)
        || (a.process ? 1 : 0) - (b.process ? 1 : 0) || a.method.localeCompare(b.method));
  }
  function pricesHtml(a) {
    const rows = priceRows(a.prices);
    const c = (k) => esc(t(`fin.hp.c.${k}`));
    const methods = rows.some((x) => x.process);
    const table = rows.length ? `<table class="fin-table fin-prices">
        <thead><tr><th>${c('product')}</th><th>${c(methods ? 'sizeMethod' : 'size')}</th><th>${c('first')}</th><th>${c('extra')}</th></tr></thead>
        <tbody>${rows.map((x) => `<tr data-fin-price="${esc(x.key)}">
          <td><button type="button" class="fin-link" data-fin="price" data-key="${esc(x.key)}"><bdi>${esc(x.product)}</bdi></button></td>
          <td>${esc(x.size)}${x.method ? `${esc(SEP())}<span data-fin-method>${esc(x.method)}</span>` : ''}</td>
          <td data-l="${c('first')}">${esc(money(x.first))}</td>
          <td data-l="${c('extra')}">${x.extra > 0 ? esc(money(x.extra)) : '—'}</td></tr>`).join('')}</tbody></table>`
      : `<p class="muted fin-allpaid" data-fin-noprices>${esc(t('fin.hp.none'))}</p>`;
    return `<div class="na-card fin-prices-card" data-fin-prices>
      <div class="fin-st-head"><h2 class="na-h2">${esc(t('fin.hp.title'))}</h2><button type="button" class="btn btn-sm" data-fin="price-new">${I('plus')}${esc(t('fin.hp.new'))}</button></div>
      <p class="muted small fin-card-note">${esc(t('fin.hp.note'))}</p>
      ${table}
    </div>`;
  }
  // ---------- #340 F3, part d: «أسعار التشطيبات», a maker's price per finish (Management's answer 33) ----------
  const FIN_KINDS = ['spotuv', 'raisedgloss', 'raisedfoil', 'hotfoil'];
  const FOIL_ORDER = ['gold', 'silver', 'rosegold', 'holo', 'glitter', 'white'];
  const fpKey = (x) => `${x.productId}|${x.sizeId}|${x.kind}|${x.colour || '*'}`;
  const fpProduct = (id) => ((S.finPrices && S.finPrices.products) || []).find((x) => x.id === id) || null;
  const fpPack = (productId, sizeId) => { const z = ((fpProduct(productId) || {}).sizes || []).find((x) => x.id === sizeId); return z ? P().tr(z.label) : String(sizeId); };
  const fpGroupName = (g) => t('fin.fp.group', { product: P().tr((fpProduct(g.split('|')[0]) || {}).name || g.split('|')[0]), pack: fpPack(g.split('|')[0], g.split('|')[1]) });
  const fpKindName = (k) => t(`fin.hp.m.${k}`);
  const fpColour = (c) => (c ? t(`fin.fp.foil.${c}`) : t('fin.fp.anyColourShort'));
  /** The card: chips by product and pack (one on at a time), and in it one line per finish and colour, in the order of work. */
  function finishPricesHtml() {
    const F = S.finPrices;
    if (!F || !F.on) return '';
    const list = F.prices || [];
    const groups = [...new Set(list.map((x) => `${x.productId}|${x.sizeId}`))];
    if (!groups.includes(S.fpGroup)) S.fpGroup = groups[0] || '';
    const rows = list.filter((x) => `${x.productId}|${x.sizeId}` === S.fpGroup)
      .sort((a, b) => FIN_KINDS.indexOf(a.kind) - FIN_KINDS.indexOf(b.kind) || (a.colour ? FOIL_ORDER.indexOf(a.colour) + 1 : 0) - (b.colour ? FOIL_ORDER.indexOf(b.colour) + 1 : 0));
    const c = (k) => esc(t(`fin.fp.c.${k}`));
    const chips = groups.length > 1 ? `<div class="na-chips fin-fp-chips" role="radiogroup" aria-label="${esc(t('fin.fp.groups.aria'))}">${groups.map((g) => `<button type="button" class="na-chip${g === S.fpGroup ? ' on' : ''}" role="radio" aria-checked="${g === S.fpGroup}" data-fin="fprice-group" data-key="${esc(g)}">${esc(fpGroupName(g))}</button>`).join('')}</div>` : groups.length ? `<p class="small" style="margin:0 0 6px"><b>${esc(fpGroupName(groups[0]))}</b></p>` : '';
    const table = rows.length ? `<table class="fin-table fin-prices" data-fin-fprices>
        <thead><tr><th>${c('finish')}</th><th>${esc(t('fin.fp.foil.colour'))}</th><th>${c('price')}</th><th>${c('days')}</th></tr></thead>
        <tbody>${rows.map((x) => `<tr data-fin-fprice="${esc(fpKey(x))}">
          <td><button type="button" class="fin-link" data-fin="fprice" data-key="${esc(fpKey(x))}">${esc(fpKindName(x.kind))}</button></td>
          <td>${['raisedfoil', 'hotfoil'].includes(x.kind) ? esc(fpColour(x.colour)) : '—'}</td>
          <td data-l="${c('price')}">${esc(money(x.amount))}</td>
          <td data-l="${c('days')}">${x.days ? esc(P().num(x.days)) : '—'}</td></tr>`).join('')}</tbody></table>`
      : `<p class="muted fin-allpaid" data-fin-nofprices>${esc(t('fin.fp.none'))}</p>`;
    return `<div class="na-card fin-prices-card" data-fin-finish-prices>
      <div class="fin-st-head"><h2 class="na-h2">${esc(t('fin.fp.title'))}</h2><button type="button" class="btn btn-sm" data-fin="fprice-new">${I('plus')}${esc(t('fin.fp.new'))}</button></div>
      <p class="muted small fin-card-note">${esc(t('fin.fp.note'))}</p>
      ${chips}${table}
    </div>`;
  }
  /** The form: product and pack, finish, foil colour (raised and hot foil only; white for hot foil only), price for the pack, days. */
  async function finishPriceDialog(key) {
    const a = S.account;
    const F = S.finPrices;
    if (!a || a.party.kind !== 'house' || a.party.gone || !F) return;
    const p = a.party;
    const list = F.prices || [];
    const line = key ? list.find((x) => fpKey(x) === key) : null;
    if (key && !line) return;
    const packs = (F.products || []).flatMap((x) => (x.sizes || []).map((z) => ({ v: `${x.id}|${z.id}`, label: t('fin.fp.group', { product: P().tr(x.name), pack: P().tr(z.label) }) })));
    const coloursOf = (kind) => (kind === 'hotfoil' ? FOIL_ORDER : kind === 'raisedfoil' ? FOIL_ORDER.filter((c) => c !== 'white') : []);
    const colourOptions = (kind) => [{ v: '', label: t('fin.fp.anyColour') }, ...coloursOf(kind).map((c) => ({ v: c, label: t(`fin.fp.foil.${c}`) }))];
    const optHtml = (opts, value) => opts.map((x) => `<option value="${esc(x.v)}"${String(x.v) === String(value || '') ? ' selected' : ''}>${esc(x.label)}</option>`).join('');
    let shownKind = line ? line.kind : '';
    const r = await modal({
      title: line ? `${fpKindName(line.kind)}${line.colour ? ` ${fpColour(line.colour)}` : ''}` : t('fin.fp.new'),
      fields: [
        { key: 'pack', label: t('fin.fp.pack'), type: 'select', value: line ? `${line.productId}|${line.sizeId}` : S.fpGroup || '', options: [{ v: '', label: t('fin.b.pick') }, ...packs] },
        { key: 'kind', label: t('fin.fp.finish'), type: 'select', value: line ? line.kind : '', options: [{ v: '', label: t('fin.b.pick') }, ...FIN_KINDS.map((k) => ({ v: k, label: fpKindName(k) }))] },
        { key: 'colour', label: t('fin.fp.foil.colour'), type: 'select', value: line ? line.colour || '' : '', options: colourOptions(line ? line.kind : '') },
        { row: [
          { key: 'amount', label: t('fin.fp.price'), type: 'amount', value: line ? String(line.amount) : '' },
          { key: 'days', label: t('fin.fp.days'), hint: t('fin.fp.days.help'), type: 'text', value: line && line.days ? String(line.days) : '' },
        ] },
      ],
      ok: t('fin.hp.save'),
      extra: line ? `<button type="button" class="btn btn-danger" data-fin-drop>${esc(t('fin.hp.drop'))}</button>` : '',
      onClick: (ev, m) => { if (ev.target.closest('[data-fin-drop]')) m.finish('drop'); },
      live: (v, dlg) => {
        // (The colour only for raised and hot foil; white only under hot foil.)
        const sel = dlg.querySelector('select[name="colour"]');
        const box = sel && sel.closest('.field, label');
        if (v.kind !== shownKind && sel) { shownKind = v.kind; sel.innerHTML = optHtml(colourOptions(v.kind), ''); }
        if (box) box.hidden = !['raisedfoil', 'hotfoil'].includes(v.kind);
        return {};
      },
      submit: async (v) => {
        if (!v.pack) return { error: t('fin.fp.e.pack'), field: 'pack' };
        if (!v.kind) return { error: t('fin.fp.e.finish'), field: 'kind' };
        const amount = amountOf(v.amount, { min: 0, max: 1e7 });
        if (amount === undefined) return { error: t('fin.fp.e.price'), field: 'amount' };
        const daysTxt = String(v.days || '').trim();
        const days = daysTxt ? Number(P().normDigits ? P().normDigits(daysTxt) : daysTxt.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))) : null;
        if (daysTxt && !(Number.isInteger(days) && days >= 0 && days <= 60)) return { error: t('fin.fp.e.days'), field: 'days' };
        const [productId, sizeId] = v.pack.split('|');
        const next = { productId, sizeId, kind: v.kind, colour: ['raisedfoil', 'hotfoil'].includes(v.kind) && v.colour ? v.colour : null, amount, ...(days ? { days } : {}) };
        const others = list.filter((x) => !line || fpKey(x) !== key);
        if (others.some((x) => fpKey(x) === fpKey(next))) return { error: t('fin.fp.e.dup'), field: 'kind' };
        await send(`/api/admin/houses/${encodeURIComponent(p.houseId)}/finish-prices`, 'PUT', { prices: [...others, next] });
        S.fpGroup = `${productId}|${sizeId}`;
        return 'saved';
      },
    });
    if (r === 'drop') {
      const sure = await o.ask({ title: t('fin.hp.dropAsk', { product: `${fpKindName(line.kind)}${line.colour ? ` ${fpColour(line.colour)}` : ''}` }), note: t('fin.hp.dropNote'), fields: [], ok: t('fin.hp.drop'), danger: true });
      if (!sure) return;
      try { await send(`/api/admin/houses/${encodeURIComponent(p.houseId)}/finish-prices`, 'PUT', { prices: list.filter((x) => fpKey(x) !== key) }); } catch (err) { if (err.status === 401) throw err; if (!pending(err)) toast(err.message, 'error'); }
      await afterChange();
      toast(t('fin.hp.dropped'));
      return;
    }
    if (r) await afterChange();
    if (r === 'saved') toast(t('fin.hp.saved'));
  }
  /** What a job was: "25 pieces، Classic T-Shirt M، 2 sides". */
  const jobWhat = (j) => [Number(j.pieces) > 1 ? P().plural('fin.j.pieces', Number(j.pieces)) : '', j.text || productName(j.productId), P().plural('fin.j.sides', Number(j.sides) || 1)].filter(Boolean).join(SEP());
  /** #340 F3 (part e): a job with finishes, what it was made of: «طباعة + ٥ تشطيبات» (a black card: «٣ تشطيبات»). '' without. */
  const jobMade = (j) => (Array.isArray(j.finishes) && j.finishes.length ? P().plural(j.finOnly ? 'fin.j.madeFin' : 'fin.j.made', j.finishes.length) : '');
  /** A pass's full name, as the price list writes it: «بصمة فويل ذهبي». */
  const passWords = (pass) => { const [kind, colour] = String(pass).split('-'); return `${t(`fin.hp.m.${kind}`)}${colour ? ` ${t(`fin.fp.foil.${colour}`)}` : ''}`; };
  function jobTags(j) {
    const out = [];
    if (j.redo) out.push(j.amount > 0.004 ? tag(t('fin.j.redoCharged')) : tag(t('fin.j.redo'), 'red'));
    if (j.noPrice) out.push(`<span class="na-tag amber" data-fin-noprice>${esc(t('fin.j.noPrice'))}</span>`);
    if (j.state) out.push(tag(t(`fin.j.${j.state}`), j.state === 'away' ? 'blue' : 'green'));
    // (ni: matched to their invoice, «سجّل فاتورتهم». #240.)
    if (j.matched) out.push(`<span class="na-tag green" data-fin-matched>${esc(t('fin.hi.matchedTag', { no: j.matched.no }))}</span>`);
    return out.join(' ');
  }
  /** A cost put right: what it was before, when that says something (a job that had no price simply had none). */
  const wasChanged = (j) => j.was != null && Math.abs(round2(j.was) - round2(j.amount)) > 0.004 && (j.was > 0.004 || Boolean(j.redo));
  /** A job as today's list shows it: its number and tags, what it was and the day it was sent, the cost at the end. */
  function jobRowHtml(j) {
    const was = wasChanged(j) ? t('fin.j.was', { amount: money(j.was) }) : '';
    const more = [was, j.note].filter(Boolean).join(SEP());
    return `<button type="button" class="na-row fin-jrow" data-fin="job" data-id="${esc(j.id)}" data-fin-job="${esc(j.id)}">
        <span class="fin-job-main"><span class="fin-job-head"><b>${esc(orderRef(j.orderNo))}</b> ${jobTags(j)}</span>
          <small>${esc([jobWhat(j), dayText(j.date)].filter(Boolean).join(SEP()))}</small>${jobMade(j) ? `<small class="fin-job-made" data-fin-made>${esc(jobMade(j))}</small>` : ''}${more ? `<small class="fin-job-more"><bdi>${esc(more)}</bdi></small>` : ''}</span>
        <b class="fin-amt" data-fin-cost>${j.noPrice ? '—' : esc(money(j.amount))}</b>
      </button>`;
  }
  /**
   * A job still with them (#292, card 10): its number, «متأخر {n} أيام» in red when past the day agreed with them (else
   * today's «عندها»), the product and «المعاد {day}» (the day in red when late; none when no day was agreed), the cost.
   */
  function nowRowHtml(j) {
    const late = Number(j.late) > 0;
    const tags = jobTags({ ...j, state: null });
    const state = late ? `<span class="na-tag red" data-fin-joblate>${esc(P().plural('hj.late', Number(j.late)))}</span>` : tag(t('fin.j.away'), 'blue');
    const day = isDay(j.due) ? dayText(j.due, { weekday: true }) : '';
    const due = day ? esc(t('fin.page.due', { day: '\u0001' })).replace('\u0001', `<span class="fin-due-day${late ? ' late' : ''}" data-fin-due>${esc(day)}</span>`) : '';
    const what = esc(j.text || productName(j.productId));
    const was = wasChanged(j) ? t('fin.j.was', { amount: money(j.was) }) : '';
    const more = [was, j.note].filter(Boolean).join(SEP());
    return `<button type="button" class="na-row fin-jrow" data-fin="job" data-id="${esc(j.id)}" data-fin-job="${esc(j.id)}">
        <span class="fin-job-main"><span class="fin-job-head"><b>${esc(orderRef(j.orderNo))}</b> ${state}${tags ? ` ${tags}` : ''}</span>
          <small>${what}${due ? ` · ${due}` : ''}</small>${jobMade(j) ? `<small class="fin-job-made" data-fin-made>${esc(jobMade(j))}</small>` : ''}${more ? `<small class="fin-job-more"><bdi>${esc(more)}</bdi></small>` : ''}</span>
        <b class="fin-amt" data-fin-cost>${j.noPrice ? '—' : esc(money(j.amount))}</b>
      </button>`;
  }
  /** A link of the page: «… ‹» (mirrored «›» in English), 44 px high. */
  const pageLink = (act, key, extra = '') => `<p class="fin-page-link"><button type="button" class="link-btn" data-fin="${act}"${extra}>${esc(t(key))} <span aria-hidden="true">${P().lang === 'ar' ? '‹' : '›'}</span></button></p>`;
  /** A fold of the page: its title as a heading with the count, the arrow right after it (`details.na-fold`). */
  const foldHtml = (key, title, open, inner) => `<details class="na-fold fin-fold" data-fin-fold="${key}"${open ? ' open' : ''}><summary><h2 class="na-h2">${esc(title)}</h2></summary><div class="in">${inner}</div></details>`;
  /**
   * The jobs part (#292): «شغل عندهم دلوقتي ({n})» with only the jobs still with them and the link to the board, then
   * (card 24a) the fold «رجع منهم ({n})» with every other job as today's rows, 20 at a time, and today's note last; no
   * job back, no fold. The fold is closed until tapped, and opens by itself while a job in it has no price.
   */
  function jobsHtml(a) {
    const { now, back } = splitJobs(a.jobs);
    const shown = back.slice(0, S.jobsShown);
    const left = back.length - shown.length;
    const board = can('orders.view') ? pageLink('board', 'fin.page.openBoard') : '';
    const nowCard = `<div class="na-card fin-jobs-card" data-fin-now>
      <h2 class="na-h2">${esc(t('fin.page.jobsNow', { n: P().num(now.length) }))}</h2>
      ${now.length ? `<div class="na-list fin-jobs">${now.map(nowRowHtml).join('')}</div>` : `<p class="muted fin-allpaid" data-fin-nojobs>${esc(t('fin.page.jobsNone'))}</p>`}
      ${board}
    </div>`;
    const fold = back.length ? foldHtml('back', t('fin.page.back', { n: P().num(back.length) }), backOpen(back, S.folds.back), `<div class="na-list fin-jobs">${shown.map(jobRowHtml).join('')}</div>
      ${left > 0 ? `<p class="fin-more"><button type="button" class="btn" data-fin="jobs-more">${esc(t('fin.j.more', { n: P().num(Math.min(left, JOBS_PAGE)) }))}</button></p>` : ''}
      <p class="na-note fin-card-note">${esc(t('fin.j.note'))}</p>`) : '';
    return `<div class="fin-jobs-part" data-fin-jobs>${nowCard}${fold}</div>`;
  }
  /**
   * «بيعملوا إيه ({n})» (#292): the products set for this printer or workshop in «المطابع والورش» (#143), by name, and
   * the link there (only for those who can open it: Finance cannot). Open when it has some; none: closed.
   */
  function makesHtml(a) {
    if (!Array.isArray(a.makes)) return '';
    const names = a.makes.map(productName).sort((x, y) => x.localeCompare(y));
    // (A printer or workshop deleted: only what has something in it.)
    if (a.party.gone && !names.length) return '';
    const open = typeof S.folds.makes === 'boolean' ? S.folds.makes : names.length > 0;
    const inner = `${names.length ? `<p class="fin-makes" data-fin-makes><bdi>${esc(names.join(' · '))}</bdi></p>` : `<p class="muted fin-allpaid" data-fin-nomakes>${esc(t('tl.h.noProducts'))}</p>`}
      ${can('houses.view') ? pageLink('houses', 'fin.page.changeMakes') : ''}`;
    return foldHtml('makes', t('fin.page.makes', { n: P().num(names.length) }), open, inner);
  }
  /** «أيام الآجل» in «الحساب» (#292): its days, «٠ (كاش)», or (card 24b) «مش متحددة» with the hint and «حددها». */
  function termsHtml(p) {
    const st = termsState(p);
    const bold = (text) => { const i = text.indexOf(':'); return i < 0 ? esc(text) : `${esc(text.slice(0, i + 1))} <b>${esc(text.slice(i + 1).trim())}</b>`; };
    if (st === 'days') return `<p class="fin-terms" data-fin-terms="days">${bold(P().plural('fin.page.terms', Number(p.termsDays)))}</p>`;
    if (st === 'cash') return `<p class="fin-terms" data-fin-terms="cash">${bold(t('fin.page.termsCash'))}</p>`;
    return `<div class="fin-terms" data-fin-terms="none">
      <p>${esc(t('fin.page.termsLabel'))} <span class="na-tag amber">${esc(t('fin.page.termsNone'))}</span></p>
      <div class="fin-terms-hint"><small>${esc(t('fin.page.termsHint'))}</small>${p.gone ? '' : `<button type="button" class="link-btn fin-terms-set" data-fin="terms-set">${esc(t('fin.page.termsSet'))}</button>`}</div>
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
    const tags = `${tag(partyLabel(p), k === 'house' ? 'blue' : '')}${p.gone ? ` ${tag(t('fin.gone'))}` : p.archived ? ` ${tag(t('fin.archived'))}` : ''}`;
    const actions = p.gone && !settleable(p, bal) ? '' : `<div class="fin-actions">${p.gone ? '' : k === 'house' ? `<button type="button" class="btn btn-primary" data-fin="hinv-new" data-id="${esc(p.id)}">${I('file')}${esc(t('fin.hi.title'))}</button>` : `<button type="button" class="btn btn-primary" data-fin="bill-new" data-id="${esc(p.id)}">${I('plus')}${esc(t('fin.newBillBtn'))}</button>`}<button type="button" class="btn" data-fin="pay" data-id="${esc(p.id)}">${esc(t('fin.payBtn'))}</button><button type="button" class="btn" data-fin="return">${esc(t('fin.returnBtn'))}</button>${p.gone ? '' : `<button type="button" class="btn" data-fin="edit">${esc(t('fin.editBtn'))}</button>`}</div>`;
    const statement = `<div class="na-card fin-statement">
        <div class="fin-st-head"><h2 class="na-h2">${esc(t('fin.st.title'))}</h2>
          <div class="na-chips" role="group" aria-label="${esc(t('fin.st.title'))}">${['month', '90', 'year', 'custom'].map((key) => `<button type="button" class="na-chip${(S.custom ? 'custom' : per.key) === key ? ' on' : ''}" data-fin-period="${key}" aria-pressed="${(S.custom ? 'custom' : per.key) === key}">${esc(t(`fin.p.${key}`))}</button>`).join('')}</div>
          <div class="fin-share"><button type="button" class="btn btn-sm" data-fin="print">${I('print')}${esc(t('fin.share.print'))}</button><button type="button" class="btn btn-sm" data-fin="wa">${I('wa')}${esc(t('fin.share.wa'))}</button><button type="button" class="btn btn-sm" data-fin-excel data-download="/api/admin/parties/${encodeURIComponent(p.id)}/statement.csv?${esc(qs)}">${I('file')}${esc(t('fin.share.excel'))}</button></div>
        </div>
        ${S.custom ? `<div class="fin-period na-form"><div class="fin-period-in"><label>${esc(t('fin.p.from'))}<input type="date" data-fin-from value="${esc(per.from || st.from)}" dir="ltr"></label><label>${esc(t('fin.p.to'))}<input type="date" data-fin-to value="${esc(per.to || st.to)}" dir="ltr"></label><button type="button" class="btn" data-fin="period-show">${esc(t('fin.p.show'))}</button></div><p class="na-note bad" data-fin-period-err hidden></p></div>` : ''}
        <p class="muted small fin-range">${esc(t('fin.p.range', { from: dayText(st.from, { year: true }), to: dayText(st.to, { year: true }) }))}</p>
        ${statementHtml(a)}
      </div>
      <div class="na-card fin-open-card"><h2 class="na-h2">${esc(t('fin.open.title'))}</h2>${openBillsHtml(a)}</div>`;
    const top = `<div class="fin-top">${backBtn('back')}</div>
      <h1 class="fin-h1"><bdi>${esc(p.name)}</bdi></h1>
      ${S.err ? `<p class="na-note bad">${esc(S.err)}</p>` : ''}`;
    if (k === 'house') {
      // A printer's or workshop's page (#292, card 10 and card 24, Management 4 Dec 2026): who they are and a WhatsApp
      // button; the jobs with them now (then the ones back, folded); what they make; their prices, folded; then the
      // money, «الحساب»: the tiles, the days to pay, the money buttons and everything that was there before, in order.
      // (The kind of work is the account's own note, «ملاحظة»: no field of its own yet.)
      const head = [p.note ? `<bdi>${esc(p.note)}</bdi>` : '', facts ? esc(facts) : ''].filter(Boolean).join(esc(SEP()));
      const wa = p.whatsapp ? waDigits(p.whatsapp) : '';
      return `<div class="fin fin-house" data-fin-screen="account" data-party="${esc(p.id)}">
      ${top}
      <div class="fin-head"><div class="fin-facts">${tags}${head ? ` <span class="muted">${head}</span>` : ''}</div>
        ${wa ? `<a class="btn btn-whatsapp fin-wa" data-fin-wa href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener">${esc(t('fin.share.wa'))}</a>` : ''}</div>
      ${jobsHtml(a)}
      ${makesHtml(a)}
      ${p.gone ? '' : foldHtml('prices', t('fin.page.prices', { n: P().num((a.prices || []).length) }), S.folds.prices === true, pricesHtml(a) + finishPricesHtml())}
      <h2 class="na-h2 fin-acct-h" data-fin-acct>${esc(t('fin.page.account'))}</h2>
      ${houseTiles(a)}
      ${termsHtml(p)}
      ${actions}
      ${accountWaitsHtml(a)}
      ${hinvCardHtml(a)}
      ${statement}
      ${limitLine(a.payLimit)}
    </div>`;
    }
    return `<div class="fin" data-fin-screen="account" data-party="${esc(p.id)}">
      ${top}
      <div class="fin-head"><div class="fin-facts">${tags}${facts ? ` <span class="muted">${esc(facts)}</span>` : ''}</div>
        ${actions}</div>
      <div class="na-nums fin-tiles">
        ${tile('balance', money(Math.abs(bal)), t(bal < -0.004 ? `fin.a.ahead.${k}` : `fin.a.owe.${k}`))}
        ${tile('overdue', money(s.overdue || 0), s.overdue > 0 && s.oldestOverdue ? t('fin.a.late', { date: dayText(s.oldestOverdue) }) : t('fin.a.noLate'), s.overdue > 0 ? 'bad' : '')}
        ${tile('bought', money(s.boughtYear || 0), t('fin.a.bought.supplier'))}
        ${tile('paid', money(s.paidYear || 0), t('fin.a.paidYear'))}
      </div>
      ${accountWaitsHtml(a)}
      ${statement}
      ${reader() && k === 'supplier' ? reader().namesHtml(p) : ''}
      ${limitLine(a.payLimit)}
    </div>`;
  }
  const backBtn = (act) => `<button type="button" class="btn btn-sm fin-back" data-fin="${act}">${I('back')}<span>${esc(t('fin.back'))}</span></button>`;

  // ---------- Money waiting for Management's approval (#75) ----------
  /** Who sent it and when: «اتبعت من هالة، ٢٩ نوفمبر، ٦:٣٤ م»; its own day when that is another («بتاريخ ٢٨ نوفمبر»). */
  function sentText(w) {
    const day = w.at && window.AdminRoles ? AdminRoles.cairoDay(w.at) : '';
    const when = w.at ? whenText({ date: day, at: w.at }) : '';
    const sent = !when ? '' : w.by ? t('fin.pend.by', { name: w.by, when }) : t('fin.pend.at', { when });
    return [sent, isDay(w.date) && w.date !== day ? t('fin.pend.dated', { date: dayText(w.date) }) : ''].filter(Boolean).join(SEP());
  }
  const signedMoney = (n) => `${n > 0 ? '+' : '−'}${money(Math.abs(n))}`;
  /**
   * A greyed row: what waits, «مستني موافقة الإدارة», who sent it and when. Not a button (nothing opens), and counted in
   * no balance or total: Management approves it (an ordinary row then) or refuses it (it goes).
   */
  const waitRow = ({ id, kind, icon, text, small, amount }) => `<div class="na-row fin-pend" data-fin-pend="${esc(id)}" data-pend-kind="${esc(kind)}">
      <span class="fin-dir wait">${I(icon)}</span>
      <span class="fin-move-main"><b>${esc(text)}</b> <span class="na-tag fin-pend-tag" data-fin-pendtag>${esc(t('fin.pend.tag'))}</span><small>${esc(small)}</small></span>
      <b class="fin-amt fin-pend-amt" data-fin-pendamt>${esc(amount)}</b></div>`;
  /** An account's payments, bills and returns waiting for Management (its statement and balance leave them out). */
  function accountWaitsHtml(a) {
    const list = waitingRows(a.pending);
    if (!list.length) return '';
    return `<div class="na-list fin-pends" data-fin-pends>${list.map((w) => {
      const place = w.placeId ? placeName(w.placeId, a.places) : '';
      if (w.kind === 'bill') {
        const how = w.paidNow > 0 ? t('fin.pend.paidNow', { amount: money(w.paidNow), place }) : t('fin.pend.credit');
        return waitRow({ id: w.approvalId, kind: 'bill', icon: 'file', text: w.no ? t('fin.l.bill', { no: ref(w.no) }) : t('fin.l.billNoNo'), small: [sentText(w), how].filter(Boolean).join(SEP()), amount: money(w.amount) });
      }
      if (w.kind === 'return') return waitRow({ id: w.approvalId, kind: 'return', icon: 'down', text: t('fin.l.return'), small: sentText(w), amount: money(w.amount) });
      return waitRow({ id: w.approvalId, kind: 'payment', icon: 'up', text: [t('fin.l.payment'), place].filter(Boolean).join(SEP()), small: sentText(w), amount: money(w.amount) });
    }).join('')}</div>`;
  }
  /** A cash book's movement waiting for Management: a deposit or withdrawal, a transfer, a count, a supplier paid. */
  function cashWaitRow(w, places) {
    const name = (id) => placeName(id, places);
    const note = w.note || w.text || '';
    if (w.kind === 'transfer') {
      return waitRow({
        id: w.approvalId, kind: 'transfer', icon: 'swap',
        text: [t('fin.m.transfer', { from: name(w.from), to: name(w.to) }), w.fee ? t('fin.m.fee', { amount: money(w.fee) }) : '', note].filter(Boolean).join(SEP()),
        small: [sentText(w), `${name(w.from)} ${P().lang === 'ar' ? '←' : '→'} ${name(w.to)}`].filter(Boolean).join(SEP()), amount: money(w.amount),
      });
    }
    const small = [sentText(w), name(w.placeId)].filter(Boolean).join(SEP());
    if (w.kind === 'count') return waitRow({ id: w.approvalId, kind: 'count', icon: 'check', text: [t('fin.m.count', { amount: money(w.counted) }), note].filter(Boolean).join(SEP()), small, amount: money(w.counted) });
    const text = w.kind === 'supplier' ? t('fin.m.supplier', { name: w.party || '' }) : [t(reasonKey(w.kind, w.reason)), note].filter(Boolean).join(SEP());
    return waitRow({ id: w.approvalId, kind: w.kind, icon: w.amount > 0 ? 'down' : 'up', text, small, amount: signedMoney(Number(w.amount) || 0) });
  }

  // ---------- A new purchase bill ----------
  // (priceAuto / unitAuto: filled from the material chosen, not typed: they follow another material or supplier.)
  const newLine = () => ({ materialId: '', text: '', qty: '1', unit: '', price: '' });
  /** The materials a bill's line can name (in use, and the line's own), from the suppliers' list answer. */
  const billMaterials = () => ((S.parties && S.parties.materials) || []);
  const billMaterial = (id) => (id ? billMaterials().find((m) => m.id === id) || null : null);
  /** The materials still used, by name (what a line may name, what «الصنف» suggests). */
  const liveBillMats = () => billMaterials().filter((m) => !m.archived).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  // ---------- A bill read from its photo (#102, js/admin-bill-reader.js) ----------
  /** The reader, for the people who record bills (the page works the same without its file). */
  const reader = () => (typeof window !== 'undefined' && window.AdminBillReader && can('payables') ? window.AdminBillReader : null);
  /** What the reader needs of this screen: the bill being typed, its lists, its dialogs. */
  const readerSide = {
    api: (url, opts) => o.api(url, opts),
    modal: (m) => modal(m),
    toast: (m, type) => toast(m, type),
    bill: () => (S.view === 'bill' ? S.bill : null),
    parties: () => (S.parties && S.parties.parties) || [],
    materials: () => billMaterials(),
    unitWord: (u) => unitWord(u),
    // (#103: a line converted to its material's unit in the form, and how its quantities and prices are said.)
    setLine: (i, k, v) => setLine(i, k, v),
    live: () => billLive(),
    qtyNum: (n) => qtyNum(n),
    qtyText: (n, u) => qtyText(n, u),
    unitMany: (u) => t(`fin.u.${unitKey(u)}.many`, { n: '' }).trim(),
    per: (u) => t(`fin.per.${unitKey(u)}`, { price: '' }).trim(),
    // (…and what the reader learned for a supplier, on its account: read, and one of them forgotten.)
    names: (id) => o.api(`/api/admin/parties/${encodeURIComponent(id)}/bill-names`),
    forget: (id, body) => send(`/api/admin/parties/${encodeURIComponent(id)}/bill-names/forget`, 'POST', body),
    reload: () => loadList().catch((e) => { if (e.status === 401) throw e; }),
    headChanged: (d) => partyChosen(d),
    render: () => renderParties(),
    /** «مورد جديد» filled with the name and number read off the bill; saved: chosen on the bill. Its id, or ''. */
    async supplierNew(seed) {
      const d = S.bill;
      const r = await supplierDialog(null, seed);
      if (!r || !r.saved || !r.saved.id || S.bill !== d) return '';
      await loadList().catch((e) => { if (e.status === 401) throw e; });
      d.partyId = r.saved.id;
      partyChosen(d);
      toast(t('fin.sup.saved'));
      return r.saved.id;
    },
    /** A bill entered before (the reader found it): its supplier's account, with the bill open. */
    async openBill(dup, partyId) {
      if (billTyped(S.bill) && (await modal({ title: t('fin.b.leave'), note: t('fin.b.leaveNote'), ok: t('fin.b.leaveOk'), danger: true, submit: async () => 'leave' })) !== 'leave') return;
      // (The draft names the supplier, not its account: the one whose bills hold this one.)
      const ids = [...new Set([dup.partyId, partyId, ...((S.parties && S.parties.parties) || []).filter((p) => p.name === dup.partyName).map((p) => p.id)].filter(Boolean))];
      let id = '';
      for (const x of ids) {
        const a = await o.api(`/api/admin/parties/${encodeURIComponent(x)}`).catch((e) => { if (e.status === 401) throw e; return null; });
        if (a && (a.bills || []).some((b) => b.id === dup.billId)) { id = x; break; }
      }
      if (!id) return toast(t('fin.br.dup.gone'), 'error');
      await openAccount(id);
      if (S.view === 'account' && S.partyId === id && S.account) await itemDialog('bill', dup.billId);
    },
  };
  /**
   * A line's material choices (#75): the bill's supplier's own materials first («من <supplier>»), once one is chosen,
   * then the others («خامات تانية»); the line's own material even if no longer used.
   */
  function matOptionsHtml(l) {
    const d = S.bill;
    const list = liveBillMats();
    const own = billMaterial(l.materialId);
    if (own && !list.includes(own)) list.push(own);
    const opt = (m) => `<option value="${esc(m.id)}"${m.id === l.materialId ? ' selected' : ''}>${esc(m.name)}</option>`;
    const none = `<option value="">${esc(t('fin.b.notMat'))}</option>`;
    const p = d && d.partyId ? partyById(d.partyId) : null;
    const mine = p ? list.filter((m) => listedPrice(m, p.id) != null) : [];
    if (!mine.length) return none + list.map(opt).join('');
    const rest = list.filter((m) => !mine.includes(m));
    return `${none}<optgroup label="${esc(t('fin.b.matsOf', { name: p.name }))}">${mine.map(opt).join('')}</optgroup>${rest.length ? `<optgroup label="${esc(t('fin.b.matsOther'))}">${rest.map(opt).join('')}</optgroup>` : ''}`;
  }
  function partyById(id) {
    const list = (S.parties && S.parties.parties) || [];
    return list.find((p) => p.id === id) || (S.account && S.account.party.id === id ? S.account.party : null);
  }
  const defaultDue = (date, p) => addDays(date, p && p.termsDays > 0 ? p.termsDays : 30);
  /** A supplier on credit: the bill starts on credit; else (cash, or none chosen yet) paid all now. */
  const modeFor = (p) => (p && p.termsDays > 0 ? 'credit' : 'all');
  function startBill(partyId) {
    // (ni: never a printer or workshop: its invoice is «سجّل فاتورتهم» on its account. #240 addition 4.)
    const p = [partyById(partyId)].find((x) => x && x.kind !== 'house') || null;
    const date = today();
    // (modeTyped / dueTyped: the way of paying or the due day chosen by hand; until then they follow the supplier chosen.)
    S.bill = {
      partyId: p ? p.id : '', no: '', date, note: '', lines: [newLine()],
      mode: modeFor(p), modeTyped: false, placeId: defaultPlace(S.parties && S.parties.places), part: '', dueDate: defaultDue(date, p), dueTyped: false,
    };
    S.billErr = null;
    S.billBack = S.view === 'account' ? 'account' : 'list';
    S.view = 'bill';
  }
  function billHtml() {
    const d = S.bill;
    const data = S.parties;
    if (!d || !data) return `<p class="na-loading">${esc(t('fin.loading'))}</p>`;
    // (ni: suppliers only: a printer's or workshop's invoice is «سجّل فاتورتهم» on its account. #240 addition 4.)
    const list = data.parties.filter((p) => p.kind !== 'house' && !p.gone && (!p.archived || p.id === d.partyId));
    const group = (kind, key) => {
      const g = list.filter((p) => p.kind === kind).sort((a, b) => String(a.name).localeCompare(String(b.name)));
      return g.length ? `<optgroup label="${esc(t(key))}">${g.map((p) => `<option value="${esc(p.id)}"${p.id === d.partyId ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</optgroup>` : '';
    };
    const places = livePlaces(data.places);
    const placeSel = () => `<select data-b="placeId" aria-label="${esc(t('fin.b.place'))}" class="fin-in">${places.map((p) => `<option value="${esc(p.id)}"${p.id === d.placeId ? ' selected' : ''}>${esc(P().tr(p.name))}</option>`).join('')}</select>`;
    const dueIn = `<input type="date" class="fin-in" data-b="dueDate" value="${esc(d.dueDate)}" min="${esc(d.date)}" dir="ltr" aria-label="${esc(t('fin.b.due'))}">`;
    const radio = (v) => `<input type="radio" name="fin-mode" value="${v}" data-b="mode"${d.mode === v ? ' checked' : ''}>`;
    const col = (k) => esc(t(`fin.b.c.${k}`));
    // Part 3: a line can name a material («مش خامة» first); its quantity comes into stock. #75: the supplier's own
    // materials first, and «الصنف» suggests the materials it may be as it is typed.
    const mats = liveBillMats();
    const withMat = mats.length > 0 || d.lines.some((l) => l.materialId);
    const matSel = (l, i) => `<select data-l="materialId" data-i="${i}" name="line-${i}-mat" aria-label="${col('mat')} ${esc(P().num(i + 1))}">${matOptionsHtml(l)}</select>`;
    // (A combobox: the suggestions under the box, chosen with the arrows and Enter, or a tap.)
    const comboAttrs = (i) => (mats.length ? ` role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="fin-sug-${i}"` : '');
    const sugList = (i) => (mats.length ? `<div class="fin-sug" id="fin-sug-${i}" role="listbox" aria-label="${esc(t('fin.b.sugLabel'))}" data-fin-sug="${i}" hidden></div>` : '');
    // (A line for a material is in the material's own unit, as the server keeps it: shown, not typed.)
    const lines = d.lines.map((l, i) => { const n = esc(P().num(i + 1)); return `<tr data-line="${i}"${l.materialId ? ' data-fin-matline' : ''}>
        ${withMat ? `<td class="fin-lc-mat"><label><span class="fin-cl">${col('mat')}</span>${matSel(l, i)}</label></td>` : ''}
        <td class="fin-lc-text"><label><span class="fin-cl">${col('text')}</span><input type="text" data-l="text" data-i="${i}" name="line-${i}-text" value="${esc(l.text)}" maxlength="120" dir="auto" autocomplete="off" placeholder="${esc(t('fin.b.textPh'))}" aria-label="${col('text')} ${n}"${comboAttrs(i)}></label>${sugList(i)}</td>
        <td class="fin-lc-qty"><label><span class="fin-cl">${col('qty')}</span><input type="text" inputmode="decimal" data-fin-qty data-l="qty" data-i="${i}" name="line-${i}-qty" value="${esc(l.qty)}" maxlength="12" dir="ltr" autocomplete="off" aria-label="${col('qty')} ${n}"></label></td>
        <td class="fin-lc-unit"><label><span class="fin-cl">${col('unit')}</span><input type="text" data-l="unit" data-i="${i}" value="${esc(l.unit)}" maxlength="20" dir="auto" placeholder="${esc(t('fin.b.unitPh'))}" aria-label="${col('unit')} ${n}"${l.materialId ? ` readonly title="${esc(t('fin.b.unitLocked'))}"` : ''}></label></td>
        <td class="fin-lc-price"><label><span class="fin-cl">${col('price')}</span><input type="text" inputmode="decimal" data-fin-money data-l="price" data-i="${i}" name="line-${i}-price" value="${esc(l.price)}" maxlength="14" dir="ltr" autocomplete="off" aria-label="${col('price')} ${n}"></label></td>
        <td class="fin-lt"><span class="fin-cl">${col('total')}</span><b data-lt="${i}"></b></td>
        <td class="fin-ldel">${d.lines.length > 1 ? `<button type="button" class="btn btn-sm" data-fin="line-del" data-i="${i}" aria-label="${esc(t('fin.b.del', { n: P().num(i + 1) }))}" title="${esc(t('fin.b.del', { n: P().num(i + 1) }))}">${I('x')}</button>` : ''}</td>
      </tr>${l.materialId ? '' : `<tr class="fin-asset-row" data-asset-row="${i}"><td colspan="${withMat ? 7 : 6}">
        <label class="fin-asset-tick"><input type="checkbox" data-l="isAsset" data-i="${i}" name="line-${i}-asset"${l.isAsset ? ' checked' : ''}> ${esc(t('fin.b.asset'))}</label>
        ${l.isAsset ? `<label class="fin-asset-years">${esc(t('fin.b.assetYears'))} <input type="text" class="fin-in" inputmode="decimal" data-l="years" data-i="${i}" name="line-${i}-years" value="${esc(l.years || '')}" maxlength="4" dir="ltr" autocomplete="off"></label><span class="muted small fin-asset-hint">${esc(t('fin.b.assetHint'))}</span>`
    : `<label class="fin-line-kind">${esc(t('fin.b.kind'))} <select class="fin-in" data-l="kind" data-i="${i}" name="line-${i}-kind">${['', ...KINDS].map((k) => `<option value="${k}"${(l.kind || '') === k ? ' selected' : ''}>${esc(k ? t(`wh.kind.${k}`) : t('fin.b.kindNone'))}</option>`).join('')}</select></label><span class="muted small fin-asset-hint">${esc(t('fin.b.kindHint'))}</span>`}
      </td></tr>`}`; }).join('');
    return `<div class="fin" data-fin-screen="bill">
      <div class="fin-top">${backBtn('bill-cancel')}</div>
      <h1 class="fin-h1">${esc(t('fin.b.title'))}</h1>
      <form class="na-card na-form fin-bill" data-fin-bill novalidate>
        ${list.length ? '' : `<p class="na-note warn">${esc(t('fin.b.noParties'))}</p>`}
        ${d.copyOf ? `<p class="na-note" data-fin-copynote>${esc(t('fin.b.copyNote'))}${d.copyOf.pending ? ` ${esc(t('fin.b.copyWait'))}` : ''}</p>` : ''}
        <div class="fin-grid3">
          <label>${esc(t('fin.b.party'))}<select data-b="partyId" name="partyId"><option value="">${esc(t('fin.b.pick'))}</option>${group('supplier', 'fin.b.groupSup')}</select></label>
          <label>${esc(t('fin.b.no'))}<input type="text" data-b="no" value="${esc(d.no)}" maxlength="40" dir="ltr" autocomplete="off"></label>
          <label>${esc(t('fin.b.date'))}<input type="date" data-b="date" name="date" value="${esc(d.date)}" dir="ltr" required></label>
        </div>
        <div class="fin-lines-wrap"><table class="fin-table fin-lines"><caption class="fin-sr">${esc(t('fin.b.lines'))}</caption><thead><tr>${withMat ? `<th>${col('mat')}</th>` : ''}<th>${col('text')}</th><th>${col('qty')}</th><th>${col('unit')}</th><th>${col('price')}</th><th>${col('total')}</th><th><span class="fin-sr">${esc(t('fin.b.del', { n: '' }))}</span></th></tr></thead><tbody>${lines}</tbody></table></div>
        ${withMat ? `<p class="muted small fin-stock-note" data-fin-stocknote>${esc(t('fin.b.stockNote'))}</p>` : ''}
        <button type="button" class="btn btn-sm fin-add" data-fin="line-add">${I('plus')}${esc(t('fin.b.add'))}</button>
        <div class="fin-totals" data-fin-totals></div>
        <fieldset class="fin-pay"><legend>${esc(t('fin.b.how'))}</legend>
          <div class="fin-opt"><label>${radio('all')} ${esc(t('fin.b.all'))}</label><span class="fin-sub">${esc(t('fin.b.from'))} ${placeSel()}</span></div>
          <div class="fin-opt"><label>${radio('credit')} ${esc(t('fin.b.credit'))}</label><span class="fin-sub">${dueIn}</span></div>
          <div class="fin-opt"><label>${radio('part')} ${esc(t('fin.b.part'))}</label><span class="fin-sub"><input type="text" class="fin-in" inputmode="decimal" data-fin-money data-b="part" name="part" value="${esc(d.part)}" dir="ltr" autocomplete="off" aria-label="${esc(t('fin.b.partAmount'))}"> ${esc(t('fin.b.from'))} ${placeSel()}</span><span class="fin-sub fin-rest-due"><span data-fin-rest>${esc(t('fin.b.restAll'))}</span> ${dueIn}</span></div>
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
    // («والباقي آجل لـ» from the start, beside its day; with the amount once what is paid now is typed. #75)
    box.querySelector('[data-fin-rest]').textContent = rest != null ? t('fin.b.rest', { amount: money(rest) }) : t('fin.b.restAll');
    const now = d.mode === 'all' ? sums.total : d.mode === 'part' && part !== undefined ? part : 0;
    const limit = S.parties ? S.parties.payLimit : null;
    // (The day's payments to the same account count together, as the server counts them.)
    const mine = S.account && S.account.party.id === d.partyId ? S.account : null;
    const before = now > 0 && mine ? paidThatDay(mine.statement.lines, d.date) : 0;
    const payWait = limit != null && !isMgmt() && now > 0 && round2(now + before) > Number(limit);
    // A bill is money owed even on credit: over the limit, with that account's other bills entered today, it waits too
    // (owner, 29 Nov; the server counts the bills entered today, whatever date was typed on them).
    const billed = mine ? billedToday(mine.bills) : 0;
    const billWait = !payWait && limit != null && !isMgmt() && sums.total > 0 && round2(sums.total + billed) > Number(limit);
    const wait = payWait || billWait;
    const waitText = payWait ? (now > Number(limit) ? t('fin.b.wait', { amount: money(now), limit: money(limit) }) : t('fin.b.waitDay', { amount: money(before), limit: money(limit) }))
      : billWait ? (sums.total > Number(limit) ? t('fin.b.waitBill', { amount: money(sums.total), limit: money(limit) }) : t('fin.b.waitBillDay', { amount: money(billed), limit: money(limit) })) : '';
    box.querySelector('[data-fin-wait-box]').innerHTML = wait ? `<p class="na-note warn" data-fin-wait>${esc(waitText)}</p>` : '';
    const save = box.querySelector('[data-fin-save]');
    save.textContent = t(wait ? 'fin.b.send' : 'fin.b.save');
    box.querySelectorAll('.fin-opt').forEach((x) => x.classList.toggle('on', Boolean(x.querySelector('input[type="radio"]:checked'))));
    // (#102: the lines' sum against the total printed on the bill's photo.)
    if (reader()) reader().live(root(), d, sums.total);
  }
  function billError(r) {
    S.billErr = r;
    const box = root().querySelector('[data-fin-err]');
    if (!box) return;
    box.textContent = r ? (r.message || t(r.error, r.n ? { n: P().num(r.n) } : undefined)) : '';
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
    const first = checkBill(d);
    if (first.error) return billError(first);
    billError(null);
    S.saving = true;
    const btn = root().querySelector('[data-fin-save]');
    if (btn) btn.disabled = true;
    // (A bill started from a material goes back to the materials, where its stock shows; else to the account.)
    const after = () => (S.billBack === 'materials' ? leaveBillFor('materials') : openAccount(d.partyId));
    try {
      // (#75: a line that plainly names a material in stock, with none chosen, is asked about first; Escape: back to
      // the bill, nothing sent.)
      if (!(await askMaterials()) || S.bill !== d) return;
      const r = checkBill(d);
      if (r.error) return billError(r);
      // (QA #76: a price or «مدفوع دلوقتي» typed like "1,5" is asked about first; what was answered stays with the bill.)
      d.sure = d.sure || [];
      // wh: a bill started from a warehouse receipt note (#219) is matched to it, while its supplier is still the note's.
      if (d.receiptId && d.partyId === d.receiptParty) r.body.receiptId = d.receiptId;
      // (#102: filled from a photo: the read's id goes with the bill, so the photo stays with it.)
      if (d.read && d.read.readId) r.body.readId = d.read.readId;
      // (#103: …and each line says which line of the read it was, and the unit factor answered: the server learns from it.)
      if (reader()) reader().saving(d, r.body);
      await savingFrom(root().querySelector('[data-fin-bill]'), d.sure, () => send('/api/admin/bills', 'POST', r.body));
      await after();
      toast(t('fin.b.saved'));
    } catch (e) {
      // («عدّلها»: nothing sent, the bill as typed.)
      if (e === CHANGE) return;
      if (e.status === 401) throw e;
      // (Sent for Management's approval: said already; back to the account, where nothing changed yet.)
      if (pending(e)) await after();
      else billError({ message: e.message });
    } finally {
      S.saving = false;
      const b = root().querySelector('[data-fin-save]');
      if (b) b.disabled = false;
    }
  }
  /** The bill form left for another tab (a bill started from a material): the suppliers' list is read afresh next time. */
  async function leaveBillFor(tab) {
    Object.assign(S, { view: 'list', bill: null, billErr: null, billBack: 'list', partyId: null, account: null, parties: null });
    renderParties();
    if (o.go) await o.go({ tab });
  }

  // ---------- Drawing the tab ----------
  function renderParties() {
    const box = root();
    if (!box) return;
    const dash = $('dash');
    if (dash) dash.classList.toggle('fin-inner', S.view !== 'list');
    if (!can('payables')) { box.innerHTML = ''; return; }
    // A bill's «الصنف» being typed in when the tab is drawn again (the list read afresh after the bill before was
    // saved): the cursor, its suggestions and the one marked stay as they were.
    const a = document.activeElement;
    const typing = S.view === 'bill' && a && box.contains(a) && a.matches && a.matches('[data-fin-bill] [data-l="text"]') ? Number(a.dataset.i) : null;
    const sugWas = typing != null && sugBox(typing);
    const sugOpen = Boolean(sugWas && !sugWas.hidden);
    const markedWas = sugOpen && sugWas.querySelector('[role="option"][aria-selected="true"]');
    const caret = typing != null ? a.selectionStart : null;
    box.innerHTML = S.view === 'account' ? accountHtml() : S.view === 'bill' ? billHtml() : listHtml();
    // (#102: the reader's buttons above the form, and its marks on a form filled from a photo.)
    if (reader()) reader().drawn(box, S.view === 'bill' && S.parties ? S.bill : null);
    if (S.view === 'bill') billLive();
    if (typing != null && itemBox(typing)) {
      const again = itemBox(typing);
      again.focus({ preventScroll: true });
      try { if (caret != null) again.setSelectionRange(caret, caret); } catch (e) { /* not a text box */ }
      if (sugOpen) drawSug(typing, markedWas ? markedWas.getAttribute('data-fin-sugpick') : null);
    }
    drawn.parties = sigParties();
  }
  const sigParties = () => JSON.stringify([P().lang, S.view, S.err, S.view === 'account' ? [S.account, S.hinv] : S.parties, S.custom, S.period, isMgmt()]);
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
    // (ni: a printer's or workshop's invoices: what waits, a difference not accepted. Nothing when not there yet.)
    S.hinv = null;
    if (p.kind === 'house' && !p.gone) {
      try { S.hinv = await o.api(`/api/admin/house-invoices?partyId=${encodeURIComponent(p.id)}`); } catch (e) { if (e.status === 401) throw e; }
    }
    // (#340 F3, part d: its finish prices, when finishes are on.)
    if (p.kind === 'house' && !p.gone && p.houseId) {
      try { S.finPrices = await o.api(`/api/admin/houses/${encodeURIComponent(p.houseId)}/finish-prices`); } catch (e) { if (e.status === 401) throw e; S.finPrices = null; }
    }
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
      S.folds = {};
    }
    S.partyId = id;
    // (Never the old numbers for a moment: "Loading…" until the account's answer is in.)
    S.account = null;
    S.bill = null;
    renderParties();
    await load();
    // (Moved on while it loaded, e.g. a new bill opened right after saving one: left as it is, not drawn over.)
    if (S.view !== 'account' || S.partyId !== id) return;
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
  /** «افتحه في «عند المطابع والورش»» (#292): the board, at this printer's or workshop's jobs (no filter of its own). */
  async function openBoard(p) {
    if (!o.go) return;
    await o.go({ tab: 'housejobs', chip: 'all' });
    if (!p || !p.houseId) return;
    const sel = `#tab-housejobs [data-hj-house="${CSS.escape(p.houseId)}"]`;
    for (let i = 0; i < 40 && !document.querySelector(sel); i += 1) await new Promise((r) => setTimeout(r, 50));
    const group = document.querySelector(sel);
    if (group) group.scrollIntoView({ block: 'start' });
  }
  async function afterChange() {
    await load();
    renderParties();
  }

  // ---------- Dialogs: payment, return, supplier details, a bill or a payment from the statement ----------
  const payDialog = (id, amount) => onlyOnce('pay', () => payDialogNow(id, amount));
  async function payDialogNow(id, amount) {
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
          html: `${al.rows.length ? `<div><b class="small">${esc(t('fin.pay.alloc'))}</b><div class="na-list fin-alloc">${al.rows.map((x) => `<div class="na-row"><div><b>${esc(x.kind === 'job' ? t('fin.l.job', { no: orderRef(x.no) }) : x.no ? t('fin.l.bill', { no: ref(x.no) }) : t('fin.l.billNoNo'))}</b><small>${esc(t('fin.open.left', { amount: money(x.left) }))}</small></div><b>${esc(money(x.take))}</b></div>`).join('')}</div></div>` : ''}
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
  const returnDialog = () => onlyOnce('return', returnDialogNow);
  /**
   * A return or a discount: money off the account; goods sent back (optional) also leave stock, a material and how much
   * of it in its own unit (the server takes it out as a 'return', oldest first; with a material the words may be left
   * to it: it writes the material's name).
   */
  async function returnDialogNow() {
    const a = S.account;
    if (!a) return;
    const p = a.party;
    const limit = a.payLimit;
    // (The materials come with the suppliers' list: read once if this account was opened without it.)
    if (!S.parties) await loadList().catch((e) => { if (e.status === 401) throw e; });
    const mats = billMaterials().filter((m) => !m.archived).sort((x, y) => String(x.name).localeCompare(String(y.name)));
    const matOf = (id) => (id ? mats.find((m) => m.id === id) || null : null);
    const goods = mats.length ? [{ row: [
      { key: 'materialId', label: t('fin.ret.goods'), type: 'select', value: '', options: [{ v: '', label: t('fin.ret.noGoods') }, ...mats.map((m) => ({ v: m.id, label: m.name }))] },
      { html: `<label class="fin-retqty" data-fin-retqty hidden>${esc(t('fin.ret.qty'))}<span class="fin-qty-unit"><input type="text" name="qty" data-fin-qty inputmode="decimal" autocomplete="off" dir="ltr" maxlength="12"><span class="muted" data-fin-retunit></span></span></label>` },
    ] }] : [];
    const r = await modal({
      title: t('fin.ret.title', { name: p.name }),
      fields: [
        { key: 'amount', label: t('fin.ret.amount'), type: 'amount' },
        ...goods,
        { key: 'text', label: t('fin.ret.text'), placeholder: t('fin.ret.textPh'), maxlength: 160 },
        { key: 'date', label: t('fin.pay.date'), type: 'date', value: today() },
      ],
      ok: t('fin.ret.save'),
      live: (v, dlg) => {
        // (The quantity only once a material is chosen, with that material's unit next to it.)
        const m = matOf(v.materialId);
        const box = dlg.querySelector('[data-fin-retqty]');
        if (box) {
          box.hidden = !m;
          box.querySelector('[data-fin-retunit]').textContent = m ? unitName(m.unit) : '';
        }
        const text = dlg.querySelector('[name="text"]');
        if (text) text.placeholder = m ? m.name : t('fin.ret.textPh');
        const n = amountOf(v.amount);
        const wait = n !== undefined && !isMgmt() && n > Number(limit);
        return { ok: t(wait ? 'fin.send' : 'fin.ret.save'), html: n === undefined ? '' : waitNote('fin.ret.wait', n, limit) };
      },
      submit: async (v) => {
        const n = amountOf(v.amount);
        if (n === undefined) return { error: t('fin.e.amount'), field: 'amount' };
        const m = matOf(v.materialId);
        // (Up to 3 decimals in the material's own unit, as the server reads it: 2.5 m of film.)
        const qty = m ? qtyOf(v.qty, { min: 0.001, max: 1e6 }) : undefined;
        if (m && qty === undefined) return { error: t('fin.ret.e.qty'), field: 'qty' };
        if (!v.text.trim() && !m) return { error: t('fin.e.text'), field: 'text' };
        if (!isDay(v.date)) return { error: t('fin.e.date'), field: 'date' };
        await send('/api/admin/supplier-returns', 'POST', { partyId: p.id, amount: n, date: v.date, text: v.text.trim(), ...(m ? { materialId: m.id, qty } : {}) });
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
  /** `seed`: a new supplier's name and mobile to start from (#102: read off a bill's photo). */
  async function supplierDialog(p, seed = null, { focus = '' } = {}) {
    const house = Boolean(p && p.kind === 'house');
    const fields = house ? [
      { key: 'termsDays', label: t('fin.sup.terms'), inputmode: 'numeric', dir: 'ltr', value: p.termsDays != null ? String(p.termsDays) : '', maxlength: 3 },
      { key: 'note', label: t('fin.sup.noteHouse'), type: 'textarea', value: p.note || '' },
      { key: 'archived', label: t('fin.sup.archived'), type: 'check', value: Boolean(p.archived) },
    ] : [
      { key: 'name', label: t('fin.sup.name'), value: (p && p.name) || (seed && seed.name) || '', maxlength: 80 },
      { row: [{ key: 'phone', label: t('fin.sup.phone'), dir: 'ltr', inputmode: 'tel', value: (p && p.phone) || (seed && seed.phone) || '', maxlength: 30 }, { key: 'whatsapp', label: t('fin.sup.whatsapp'), dir: 'ltr', inputmode: 'tel', value: (p && p.whatsapp) || '', maxlength: 30 }] },
      { key: 'termsDays', label: t('fin.sup.terms'), inputmode: 'numeric', dir: 'ltr', value: p && p.termsDays != null ? String(p.termsDays) : '', maxlength: 3 },
      { key: 'email', label: t('fin.sup.email'), dir: 'ltr', inputmode: 'email', value: (p && p.email) || '', maxlength: 120 },
      { key: 'note', label: t('fin.sup.note'), type: 'textarea', placeholder: t('fin.sup.notePh'), value: (p && p.note) || '' },
      ...(p ? [{ key: 'archived', label: t('fin.sup.archived'), type: 'check', value: Boolean(p.archived) }] : []),
    ];
    return modal({
      title: p ? t('fin.sup.titleEdit', { name: p.name }) : t('fin.sup.titleNew'),
      note: house ? t('fin.sup.houseNote') : '',
      fields,
      focus,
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
  async function editParty(focus = '') {
    if (!S.account) return;
    const r = await supplierDialog(S.account.party, null, { focus });
    if (r && r.saved) { await afterChange(); toast(t('fin.sup.saved')); }
  }
  /** A bill line's quantity: "2.25 metres" / «٢٫٢٥ متر» for a material (its own unit), else as typed ("200 piece"). */
  const lineQty = (l) => (l.materialId && UNITS.includes(l.unit) ? qtyText(l.qty, l.unit) : `${qtyNum(l.qty)}${l.unit ? ` ${l.unit}` : ''}`);
  /** The bill form filled from a bill just cancelled (or whose cancel waits for Management: said on the form). */
  async function copyBillForm(bill, partyId, waits) {
    if (!S.parties) await loadList().catch((e) => { if (e.status === 401) throw e; });
    // (The account read again once the old bill is gone, so it no longer counts with today's bills for the limit.)
    if (!waits) await load();
    startBill(partyId);
    Object.assign(S.bill, billCopy(bill, { materials: billMaterials(), word: unitWord }), { copyOf: { pending: Boolean(waits) } });
    if (!S.bill.date) S.bill.date = today();
    if (!S.bill.dueTyped) S.bill.dueDate = defaultDue(S.bill.date, partyById(partyId));
    renderParties();
    window.scrollTo(0, 0);
    const q = root().querySelector('[data-fin-bill] [data-l="qty"][data-i="0"]');
    if (q) q.focus();
  }
  /** The account's bills entered today (Cairo), as the server counts them for the limit. */
  const billedToday = (bills) => round2((bills || []).filter((b) => !b.void && b.createdAt && window.AdminRoles && AdminRoles.cairoDay(b.createdAt) === today()).reduce((n, b) => n + (Number(b.total) || 0), 0));
  /**
   * A bill, a payment or a return opened from the statement: what it was; cancel the bill (or cancel and copy it), or
   * (Management) take the payment or the return back.
   */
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
        ${(bill.lines || []).map((l) => `<tr><td><bdi>${esc(l.text)}</bdi>${l.materialId ? ` <span class="na-tag green" data-fin-instock>${esc(t('fin.bd.inStock'))}</span>` : ''}</td><td>${esc(lineQty(l))}</td><td>${esc(money(l.price))}</td><td>${esc(money(l.total != null ? l.total : round2(l.qty * l.price)))}</td></tr>`).join('')}</tbody></table>
        <div class="fin-totals"><div class="t"><span>${esc(t('fin.b.total'))}</span><b>${esc(money(bill.total))}</b></div></div>
        ${reader() ? reader().billPhotoHtml(bill.photo) : ''}`;
      // A bill is never changed, only cancelled; «الغي واعمل نسخة» opens a new bill filled from it, to put a typo right.
      const go = await modal({
        title: bill.no ? t('fin.l.bill', { no: ref(bill.no) }) : t('fin.l.billNoNo'),
        body, wide: true,
        extra: a.party.gone ? '' : `<button type="button" class="btn btn-danger" data-fin-void>${esc(t('fin.bd.cancel'))}</button><button type="button" class="btn" data-fin-copy>${esc(t('fin.bd.copy'))}</button>`,
        // (#102: its photo, read with the sign-in once the dialog is open; pressed: large.)
        live: (v, dlg) => { if (reader()) reader().loadPics(dlg); return {}; },
        onClick: (ev, m) => { if (reader() && reader().photoClick(ev)) return; if (ev.target.closest('[data-fin-void]')) m.finish('void'); else if (ev.target.closest('[data-fin-copy]')) m.finish('copy'); },
      });
      if (go !== 'void' && go !== 'copy') return;
      // (A team member's cancel always waits for Management: said before, and the button says it is sent.)
      const mg = isMgmt();
      const sure = await o.ask({ title: t('fin.bd.ask'), note: [t('fin.bd.askNote'), mg ? '' : t('fin.bd.askWait')].filter(Boolean).join(' '), fields: [], ok: t(mg ? (go === 'copy' ? 'fin.bd.copy' : 'fin.bd.cancel') : 'fin.send'), danger: true });
      if (!sure) return;
      let done = false;
      let waits = false;
      try {
        await send(`/api/admin/bills/${encodeURIComponent(id)}`, 'DELETE');
        done = true;
      } catch (err) {
        if (err.status === 401) throw err;
        waits = pending(err);
        if (!waits) toast(err.message, 'error');
      }
      if (go === 'copy' && (done || waits)) {
        await copyBillForm(bill, a.party.id, waits);
        if (done) toast(t('fin.bd.cancelled'));
        return;
      }
      await afterChange();
      if (done) toast(t('fin.bd.cancelled'));
      return;
    }
    if (kind === 'return') {
      const r = a.statement.lines.find((x) => x.id === id && x.kind === 'return');
      if (!r) return;
      // (Management can take it back: it leaves the account, and goods it sent back come back into stock.)
      await takeBack({
        title: t('fin.l.return'),
        body: dlHtml([[t('fin.pay.amount'), esc(money(r.credit))], [t('fin.bd.date'), esc(dayText(r.date, { year: true }))], r.text ? [t('fin.ret.text'), `<bdi>${esc(r.text)}</bdi>`] : null]),
        btn: isMgmt() ? t('fin.rd.undo') : '', ask: t('fin.rd.ask'), note: t('fin.rd.askNote'),
        url: `/api/admin/supplier-returns/${encodeURIComponent(id)}`, redraw: afterChange, done: t('fin.rd.undone'),
      });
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
   * the making method it is for («أي طريقة» first, then the methods: one T-shirt can cost one price for DTF and another
   * for embroidery), what the house charges for one piece with one printed side and for each extra side. Saving sends the whole list.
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
    const methodOptions = [{ v: '', label: t('fin.hp.anyMethod') }, ...METHODS.map((m) => ({ v: m, label: methodName(m) }))];
    // (The line's own method, even when it is no longer offered.)
    if (line && line.process && !METHODS.includes(line.process)) methodOptions.push({ v: line.process, label: methodName(line.process) });
    let shownFor = line ? line.productId : '';
    const putPrices = (prices) => send(`/api/admin/houses/${encodeURIComponent(p.houseId)}/prices`, 'PUT', { prices });
    const r = await modal({
      title: line ? t('fin.hp.titleEdit', { product: [productName(line.productId), ...(line.process ? [methodName(line.process)] : [])].join(SEP()) }) : t('fin.hp.titleNew', { name: p.name }),
      fields: [
        { row: [
          { key: 'productId', label: t('fin.hp.product'), type: 'select', value: line ? line.productId : '', options: [{ v: '', label: t('fin.b.pick') }, ...products] },
          { key: 'sizeId', label: t('fin.hp.size'), type: 'select', value: line ? line.sizeId || '' : '', options: sizeOptions(line ? line.productId : '') },
        ] },
        { key: 'process', label: t('fin.hp.method'), hint: t('fin.hp.methodHint'), type: 'select', value: line ? line.process || '' : '', options: methodOptions },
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
        const out = putPrice(list, { productId: v.productId, sizeId: v.sizeId || null, process: v.process || null, first, extra }, line ? key : null);
        if (out.error) return { error: t(out.error, { method: methodName(out.process) }), field: out.process ? 'process' : 'sizeId' };
        await putPrices(out.prices);
        return 'saved';
      },
    });
    if (r === 'drop') {
      // (One click must not remove a price: asked first, naming the line.)
      const which = priceLineName(line);
      const sure = await o.ask({ title: t('fin.hp.dropAsk', { product: which }), note: t('fin.hp.dropNote'), fields: [], ok: t('fin.hp.drop'), danger: true });
      if (!sure) return;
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
    if (Array.isArray(j.finishes) && j.finishes.length) return jobLinesDialog(j, body);
    const r = await modal({
      title: t('fin.l.job', { no: orderRef(j.orderNo) }),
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
  /**
   * #340 F3 (part e point 2): a job with finishes is one charge with lines: the printing (the cutting and folding on a black card),
   * then one line per pass, one amount each, the total live under them. A line with no price yet starts empty and counts as 0.
   */
  async function jobLinesDialog(j, body) {
    const lineKey = (pass) => `fin_${pass}`;
    const fields = [
      { key: 'print', label: t(j.finOnly ? 'fin.j.lineCut' : 'fin.j.linePrint'), type: 'amount', value: j.printAmount != null && !(j.noPrice && !j.printAmount) ? String(j.printAmount) : '' },
      ...j.finishes.map((l) => ({ key: lineKey(l.pass), label: passWords(l.pass), type: 'amount', value: l.priced === false ? '' : String(l.amount) })),
      { key: 'note', label: t('fin.j.costNote'), type: 'textarea', maxlength: 200, value: j.note || '', placeholder: t('fin.j.notePh') },
    ];
    const sum = (v) => round2([v.print, ...j.finishes.map((l) => v[lineKey(l.pass)])].reduce((n, x) => n + (amountOf(x, { min: 0, max: 1e7 }) || 0), 0));
    const r = await modal({
      title: t('fin.l.job', { no: orderRef(j.orderNo) }),
      note: j.redo ? t('fin.j.redoNote') : j.noPrice ? t('fin.j.noPriceNote') : '',
      body: `${body}<p class="small" style="font-weight:700;margin:8px 0 0">${esc(t('fin.j.lines'))}</p>`,
      fields,
      live: (v) => ({ html: `<span data-fin-jtotal>${esc(t('fin.j.total'))}: <b>${esc(money(sum(v)))}</b></span>` }),
      ok: t('fin.j.save'),
      submit: async (v) => {
        const amt = (key) => amountOf(v[key], { min: 0, max: 1e7 });
        for (const f of fields.filter((x) => x.type === 'amount')) if (amt(f.key) === undefined) return { error: t('fin.j.e.amount'), field: f.key };
        const finishes = Object.fromEntries(j.finishes.map((l) => [l.pass, amt(lineKey(l.pass))]));
        await send(`/api/admin/job-charges/${encodeURIComponent(j.id)}`, 'PATCH', { amount: sum(v), lines: { print: amt('print'), finishes }, note: String(v.note || '').trim() });
        return 'saved';
      },
    });
    if (r) await afterChange();
    if (r === 'saved') toast(t('fin.j.saved'));
  }
  /** Management's setting: the approval limit. */
  const limitDialog = () => onlyOnce('limit', limitDialogNow);
  async function limitDialogNow() {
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

  // ==================== «سجّل فاتورتهم»: a printer's or workshop's invoice matched to its open jobs ====================
  // (N-7, Management's approval of 3 Dec 2026, #240 additions 4 to 6; pictures docs/no-inhouse/pictures/ni-7a-*; the
  // server: src/house-invoice-routes.js. In the finance panel's own side sheet, as a material's.)
  let hsheet = null; // { dlg, d: the server's answer, st: what is typed }
  const hiJobs = (n) => P().plural('fin.hi.jobs', n);
  const hiSize = (j) => (j.size == null ? '' : typeof j.size === 'object' ? P().tr(j.size) : String(j.size));
  const hiWhat = (j) => [Number(j.pieces) > 1 ? P().plural('fin.j.pieces', Number(j.pieces)) : P().plural('fin.j.pieces', 1), Number(j.sides) > 1 ? P().plural('fin.j.sides', Number(j.sides)) : ''].filter(Boolean).join(SEP());
  function hiTags(j, st) {
    const out = [];
    if (j.redo) out.push(j.amount > 0.004 ? tag(t('fin.j.redoCharged')) : tag(t('fin.hi.redo'), 'red'));
    if (!j.priced) out.push(tag(t('fin.j.noPriceNow'), 'amber'));
    if (j.waiting) out.push(tag(t('fin.hi.waitingJob'), 'amber'));
    if (st.how === 'fix' && st.fixId === j.id && amountOf(st.fixAmount, { min: 0, max: 1e7 }) !== undefined) out.push(`<span class="na-tag amber" data-hi-fixtag>${esc(t('fin.hi.fixedTo', { amount: P().num(amountOf(st.fixAmount, { min: 0, max: 1e7 })) }))}</span>`);
    return out.join(' ');
  }
  function hiJobsHtml(d, st, phone) {
    const open = d.open || [];
    if (!open.length) return `<p class="muted fin-allpaid" data-hi-nojobs>${esc(t('fin.hi.noJobs'))}</p>`;
    const inside = open.filter((j) => hiIn(j, st));
    const before = open.filter((j) => st.from && j.date < st.from);
    const after = open.filter((j) => st.to && j.date > st.to);
    const box = (j) => `<input type="checkbox" class="fin-hi-tick" data-hi-tick="${esc(j.id)}"${st.ticked.has(j.id) ? ' checked' : ''}${j.waiting ? ' disabled' : ''} aria-label="${esc(t('fin.hi.onInvoice', { no: orderRef(j.orderNo) || j.text }))}">`;
    const amt = (j) => (phone ? `<b>${esc(money(j.amount))}</b>` : `<b>${esc(P().num(j.amount))}</b>`);
    const row = (j) => {
      const tags = hiTags(j, st);
      const what = hiWhat(j);
      const off = st.ticked.has(j.id) ? '' : ' off';
      if (phone) {
        return `<label class="fin-hi-jrow${off}" data-hi-row="${esc(j.id)}">${box(j)}
          <span class="fin-hi-jmain"><span class="fin-hi-jhead"><b>${esc(orderRef(j.orderNo))}</b> <span data-hi-tags>${tags}</span></span>
            <span class="fin-hi-jwhat"><bdi>${esc(j.text)}</bdi></span>
            <small>${esc([j.process ? methodName(j.process) : '', what, dayText(j.date)].filter(Boolean).join(SEP()))}</small></span>
          <span class="fin-hi-amt">${amt(j)}</span></label>`;
      }
      return `<tr class="fin-hi-tr${off}" data-hi-row="${esc(j.id)}">
        <td class="fin-hi-c"><label class="fin-hi-cbox">${box(j)}</label></td>
        <td><b>${esc(orderRef(j.orderNo))}</b><small class="fin-hi-nw">${esc(dayText(j.date))}</small></td>
        <td><span class="fin-hi-jwhat"><bdi>${esc(j.text)}</bdi></span> <span data-hi-tags>${tags}</span><small>${esc(what)}</small></td>
        <td><bdi dir="ltr" class="fin-hi-nw">${esc(hiSize(j) || '—')}</bdi></td>
        <td>${esc(j.process ? methodName(j.process) : '—')}</td>
        <td class="fin-hi-num">${amt(j)}</td></tr>`;
    };
    const group = (words) => (phone ? `<div class="fin-hi-grp">${esc(words)}</div>` : `<tr class="fin-hi-grp"><td colspan="6">${esc(words)}</td></tr>`);
    const parts = [];
    if (inside.length) parts.push(group(t('fin.hi.gIn', { jobs: hiJobs(inside.length) })) + inside.map(row).join(''));
    if (before.length) parts.push(group(t('fin.hi.gBefore')) + before.map(row).join(''));
    if (after.length) parts.push(group(t('fin.hi.gAfter')) + after.map(row).join(''));
    if (phone) return `<div class="na-list fin-hi-jlist">${parts.join('')}</div>`;
    const c = (k) => esc(t(`fin.hi.c.${k}`));
    const can2 = open.filter((j) => !j.waiting);
    const all = can2.length && can2.every((j) => st.ticked.has(j.id));
    return `<div class="fin-hi-twrap"><table class="fin-table fin-hi-jt"><thead><tr><th class="fin-hi-c"><label class="fin-hi-cbox"><input type="checkbox" class="fin-hi-tick" data-hi-all${all ? ' checked' : ''} aria-label="${esc(t('fin.hi.all'))}"></label></th><th>${c('order')}</th><th>${c('product')}</th><th>${c('size')}</th><th>${c('step')}</th><th class="fin-hi-num">${c('price')}</th></tr></thead><tbody>${parts.join('')}</tbody></table></div>`;
  }
  function hiFixOptions(s, st) {
    const opts = s.ticked.map((j) => `<option value="${esc(j.id)}"${j.id === st.fixId ? ' selected' : ''}>${esc([orderRef(j.orderNo), j.text, money(j.amount)].filter(Boolean).join(' · '))}</option>`).join('');
    return `<option value="">${esc(t('fin.b.pick'))}</option>${opts}`;
  }
  function hinvSheetHtml(d, st) {
    const phone = window.matchMedia && window.matchMedia('(max-width: 700px)').matches;
    const field = (name, label, value, { type = 'text', hint = '', money: isMoney = false, cls = '' } = {}) => `<label class="${cls}"><span>${esc(label)}${hint ? ` <span class="hint">${esc(hint)}</span>` : ''}</span>${type === 'date'
      ? `<input type="date" name="${name}" data-hi="${name}" value="${esc(value)}" dir="ltr">`
      : `<input type="text" name="${name}" data-hi="${name}" value="${esc(value)}" dir="ltr" autocomplete="off" maxlength="${isMoney ? 20 : 40}"${isMoney ? ' inputmode="decimal" data-fin-money' : ''}>`}</label>`;
    const last = (d.invoices || []).find((v) => !v.void);
    const opt = (how, title, sub, more = '') => `<div class="fin-opt fin-hi-opt${st.how === how ? ' on' : ''}" data-hi-opt="${how}"><label><input type="radio" name="hi-how" value="${how}" data-hi="how"${st.how === how ? ' checked' : ''}> <span>${esc(title)}</span></label><small>${esc(sub)}</small>${more}</div>`;
    const fix = `<div class="na-form fin-hi-fix" data-hi-fixbox${st.how === 'fix' ? '' : ' hidden'}>
        <label>${esc(t('fin.hi.which'))}<select name="fixJob" data-hi="fixId"></select></label>
        ${field('fixAmount', t('fin.hi.theirPrice'), st.fixAmount, { money: true, hint: t('fin.hi.egp') })}
        <label class="fin-hi-chk" data-hi-listbox hidden><input type="checkbox" data-hi="fixList"${st.fixList ? ' checked' : ''}> <span data-hi-listwords></span></label>
        <p class="na-note fin-hi-zero" data-hi-zero hidden></p>
      </div>`;
    const extra = `<div class="na-form fin-hi-fix" data-hi-extrabox${st.how === 'extra' ? '' : ' hidden'}>
        <label>${esc(t('fin.hi.reason'))}<input type="text" name="reason" data-hi="reason" value="${esc(st.reason)}" dir="auto" maxlength="120" autocomplete="off" placeholder="${esc(t('fin.hi.reasonPh'))}"></label></div>`;
    return `<form class="fin-hi-form" data-hi-form novalidate>
      <header class="fin-sheet-head"><div class="fin-sheet-h"><h2 id="fin-sheet-h">${esc(t('fin.hi.title'))}: <bdi>${esc(d.party.name)}</bdi></h2></div>
        <button type="button" class="btn btn-sm fin-x" data-hi-close aria-label="${esc(t('fin.close'))}" title="${esc(t('fin.close'))}">${I('x')}</button></header>
      <div class="fin-sheet-body" data-fin-hinv>
        <p class="na-note fin-hi-lead">${esc(t('fin.hi.lead'))}</p>
        <section class="na-card na-form fin-hi-inv"><h3>${esc(t('fin.hi.theirs'))}</h3>
          <div class="two">${field('no', t('fin.hi.no'), st.no)}${field('date', t('fin.hi.date'), st.date, { type: 'date' })}</div>
          <div class="two">${field('from', t('fin.hi.from'), st.from, { type: 'date' })}${field('to', t('fin.hi.to'), st.to, { type: 'date' })}</div>
          <p class="hint fin-hi-hint">${esc(t('fin.hi.periodHint'))}</p>
          <div class="two fin-hi-total">${field('total', t('fin.hi.total'), st.total, { money: true, hint: t('fin.hi.egp') })}
            <label><span>${esc(t('fin.hi.photo'))} <span class="hint">${esc(t('fin.hi.optional'))}</span></span><button type="button" class="btn fin-hi-photo" data-hi-photo>${I('file')}<span data-hi-photoname>${esc(st.photoName || t('fin.hi.photoPick'))}</span></button><input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" data-hi-file hidden></label></div>
        </section>
        <section class="na-card fin-hi-jobs"><div class="fin-hi-h3row"><h3>${esc(t('fin.hi.jobsTitle'))}</h3><span class="muted small">${esc(hiJobs((d.open || []).length))}</span></div>
          <p class="muted small fin-hi-sub">${esc(t('fin.hi.jobsSub'))}</p>
          <div data-hi-jobs>${hiJobsHtml(d, st, phone)}</div>
          <p class="fin-hi-ticked" data-hi-ticked></p>
        </section>
        <section class="fin-hi-cmp" data-hi-cmp aria-live="polite"></section>
        <section class="na-card fin-hi-diff" data-hi-diff hidden><h3 data-hi-diffh></h3>
          ${opt('fix', t('fin.hi.fix'), t('fin.hi.fixSub'), fix)}
          ${opt('extra', t('fin.hi.extra'), t('fin.hi.extraSub'), extra)}
          ${opt('dispute', t('fin.hi.dispute'), '', '')}
          <p class="fin-hi-rule">${esc(t('fin.hi.rule', { amount: money(d.payLimit || 0) }))}</p>
        </section>
        <section class="na-card fin-hi-save"><h3>${esc(t('fin.hi.whenSave'))}</h3><ul class="fin-hi-list" data-hi-list></ul>
          ${last ? `<p class="muted small fin-hi-before">${I('file')}<span>${esc(t('fin.hi.before', { no: last.no, date: dayText(last.date, { year: true }), jobs: hiJobs((last.chargeIds || []).length), total: money(last.total) }))}</span></p>` : ''}
        </section>
        <p class="na-note bad" data-hi-err role="alert" hidden></p>
      </div>
      <div class="fin-sheet-acts"><button type="button" class="btn" data-hi-close>${esc(t('me.cancel'))}</button><button type="submit" class="btn btn-primary" data-hi-save></button></div>
    </form>`;
  }
  /** Everything worked out from what is typed, drawn in place (the boxes being typed in are never drawn again). */
  function hinvRefresh() {
    if (!hsheet) return;
    const { dlg, d, st } = hsheet;
    const q = (sel) => dlg.querySelector(sel);
    const s = hinvSums(d.open, st);
    q('[data-hi-ticked]').innerHTML = `<span>${esc(t('fin.hi.ticked', { jobs: hiJobs(s.ticked.length) }))}</span> <b>${esc(money(s.ours))}</b>`;
    q('[data-hi-cmp]').innerHTML = `<div><span>${esc(t('fin.hi.theirs'))}</span><b>${s.total === undefined ? '—' : esc(P().num(s.total))}</b></div><i aria-hidden="true">·</i><div><span>${esc(t('fin.hi.ours'))}</span><b>${esc(P().num(s.ours))}</b></div><i aria-hidden="true">·</i><div class="d${s.exact ? ' ok' : ''}"><span>${esc(t('fin.hi.diff'))}</span><b data-hi-diffv>${s.diff === null ? '—' : esc(P().num(s.diff))}</b></div>`;
    for (const r of dlg.querySelectorAll('[data-hi-row]')) {
      r.classList.toggle('off', !st.ticked.has(r.dataset.hiRow));
      const j = (d.open || []).find((x) => x.id === r.dataset.hiRow);
      const tg = r.querySelector('[data-hi-tags]');
      if (j && tg) tg.innerHTML = hiTags(j, st);
    }
    const all = q('[data-hi-all]');
    if (all) { const can2 = (d.open || []).filter((j) => !j.waiting); all.checked = can2.length > 0 && can2.every((j) => st.ticked.has(j.id)); }
    // The difference and why.
    const showDiff = s.diff !== null && !s.exact && s.ticked.length > 0;
    q('[data-hi-diff]').hidden = !showDiff;
    if (showDiff) {
      q('[data-hi-diffh]').textContent = t('fin.hi.why', { amount: money(Math.abs(s.diff)) });
      for (const o2 of dlg.querySelectorAll('[data-hi-opt]')) o2.classList.toggle('on', o2.dataset.hiOpt === st.how);
      q('[data-hi-fixbox]').hidden = st.how !== 'fix';
      q('[data-hi-extrabox]').hidden = st.how !== 'extra';
      const sel = q('[data-hi-fixbox] select');
      const sig = s.ticked.map((j) => j.id).join(',') + st.fixId;
      if (sel.dataset.sig !== sig) { sel.innerHTML = hiFixOptions(s, st); sel.dataset.sig = sig; }
      const lb = q('[data-hi-listbox]');
      lb.hidden = !(s.fixJob && s.fixJob.canList);
      if (s.fixJob) q('[data-hi-listwords]').textContent = t('fin.hi.listToo', { what: [s.fixJob.text, s.fixJob.process ? methodName(s.fixJob.process) : ''].filter(Boolean).join(SEP()), amount: money(s.fixAmount === undefined ? s.fixJob.amount : s.fixAmount) });
      const z = q('[data-hi-zero]');
      z.hidden = s.after === null;
      if (s.after !== null) {
        const zero = Math.abs(s.after) < 0.005;
        z.className = `na-note fin-hi-zero ${zero ? 'ok' : 'warn'}`;
        z.innerHTML = zero ? `${I('check')}<span>${esc(t('fin.hi.zero'))}</span>` : `<span>${esc(t('fin.hi.stillDiff', { amount: money(Math.abs(s.after)) }))}</span>`;
      }
      const dsub = q('[data-hi-opt="dispute"] small');
      dsub.textContent = t('fin.hi.disputeSub', { amount: money(s.ours) });
    }
    // What saving does.
    const bal = round2(d.balance || 0);
    const after2 = round2(bal + s.added);
    const list = [
      `<li>${esc(t('fin.hi.s.marked', { jobs: hiJobs(s.ticked.length) }))} ${tag(t('fin.hi.matchedNo', { no: String(st.no || '').trim() || '…' }), 'green')}</li>`,
      `<li>${esc(t('fin.hi.s.noBill'))}</li>`,
      `<li>${s.added > 0.004 ? `${esc(t('fin.hi.s.bal'))} <b class="fin-hi-nw">${esc(money(bal))} ${P().lang === 'ar' ? '←' : '→'} ${esc(money(after2))}</b>` : esc(t(!s.exact && st.how === 'dispute' ? 'fin.hi.s.disputed' : 'fin.hi.s.same', { amount: money(Math.abs(s.diff || 0)) }))}</li>`,
      ...(s.added > 0.004 && s.added > Number(d.payLimit || 0) && !isMgmt() ? [`<li class="fin-hi-waits">${esc(t('fin.hi.s.waits'))}</li>`] : []),
    ];
    q('[data-hi-list]').innerHTML = list.join('');
    q('[data-hi-save]').innerHTML = `${I('check')}<span>${esc(t('fin.hi.save', { jobs: hiJobs(s.ticked.length) }))}</span>`;
  }
  const hinvNew = () => onlyOnce('hinv', hinvOpen);
  async function hinvOpen() {
    const a = S.account;
    if (!a || a.party.kind !== 'house') return;
    let d;
    try { d = await o.api(`/api/admin/house-invoices?partyId=${encodeURIComponent(a.party.id)}`); } catch (e) { if (e.status === 401) throw e; toast(e.message, 'error'); return; }
    const per = lastMonthOf(today());
    const st = { no: '', date: today(), from: per.from, to: per.to, total: '', ticked: new Set(), how: null, fixId: '', fixAmount: '', fixList: true, reason: '', photo: null, photoName: '' };
    st.ticked = hiTickedBy(d.open, st);
    hinvClose(false);
    const dlg = document.createElement('dialog');
    dlg.className = 'fin-dlg fin-sheet fin-hi-sheet';
    dlg.setAttribute('aria-labelledby', 'fin-sheet-h');
    document.body.appendChild(dlg);
    hsheet = { dlg, d, st, sure: [] };
    dialogs++;
    dlg.innerHTML = hinvSheetHtml(d, st);
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); hinvClose(); });
    dlg.addEventListener('click', caught(hinvClick));
    dlg.addEventListener('input', hinvInput);
    dlg.addEventListener('change', (e) => { if (e.target.matches('[data-hi-file]')) caught(() => hinvPhoto(e.target))(); else hinvInput(e); });
    dlg.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); caught(hinvSave)(); });
    hinvRefresh();
    dlg.showModal();
    const first = dlg.querySelector('[data-hi="no"]');
    if (first) first.focus();
  }
  function hinvClose(refocus = true) {
    if (!hsheet) return;
    const { dlg } = hsheet;
    hsheet = null;
    dialogs = Math.max(0, dialogs - 1);
    try { dlg.close(); } catch (e) { /* closed */ }
    dlg.remove();
    const back = refocus && root() && root().querySelector('[data-fin="hinv-new"]');
    if (back) back.focus();
  }
  function hinvInput(e) {
    if (!hsheet) return;
    const { dlg, d, st } = hsheet;
    const el = e.target;
    const tick = el.closest && el.closest('[data-hi-tick]');
    if (tick) {
      if (tick.checked) st.ticked.add(tick.dataset.hiTick); else st.ticked.delete(tick.dataset.hiTick);
      return hinvRefresh();
    }
    if (el.matches && el.matches('[data-hi-all]')) {
      for (const j of d.open || []) if (!j.waiting) { if (el.checked) st.ticked.add(j.id); else st.ticked.delete(j.id); }
      for (const b of dlg.querySelectorAll('[data-hi-tick]')) if (!b.disabled) b.checked = el.checked;
      return hinvRefresh();
    }
    const k = el.dataset && el.dataset.hi;
    if (!k) return;
    if (k === 'fixList') st.fixList = el.checked;
    else if (k === 'how') { if (el.checked) st.how = el.value; } else st[k] = el.value;
    // (A new period ticks the jobs in it again.)
    if ((k === 'from' || k === 'to') && e.type === 'change') {
      st.ticked = hiTickedBy(d.open, st);
      dlg.querySelector('[data-hi-jobs]').innerHTML = hiJobsHtml(d, st, window.matchMedia && window.matchMedia('(max-width: 700px)').matches);
    }
    // (The job chosen to fix: its price on their invoice starts as what makes the difference zero.)
    if (k === 'fixId') {
      const s = hinvSums(d.open, st);
      if (s.fixJob && s.diff !== null) {
        st.fixAmount = String(round2(s.fixJob.amount + s.diff));
        dlg.querySelector('[data-hi="fixAmount"]').value = st.fixAmount;
      }
    }
    hinvRefresh();
  }
  async function hinvClick(e) {
    if (e.target.closest('[data-hi-close]')) return hinvClose();
    if (e.target.closest('[data-hi-photo]')) { const f = hsheet && hsheet.dlg.querySelector('[data-hi-file]'); if (f) f.click(); }
  }
  /** The photo picked: made small here (at most 1600 px, JPEG), as the bill reader does, then kept to send. */
  async function hinvPhoto(input) {
    if (!hsheet) return;
    const file = input.files && input.files[0];
    if (!file) return;
    const st = hsheet.st;
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { toast(t('fin.hi.e.photo'), 'error'); return; }
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k));
    c.height = Math.max(1, Math.round(bmp.height * k));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    st.photo = c.toDataURL('image/jpeg', 0.82);
    st.photoName = file.name || t('fin.hi.photoPicked');
    if (hsheet) hsheet.dlg.querySelector('[data-hi-photoname]').textContent = `✓ ${st.photoName}`;
  }
  async function hinvSave() {
    if (!hsheet) return;
    const { dlg, d, st } = hsheet;
    const err = dlg.querySelector('[data-hi-err]');
    const show = (msg, field) => {
      err.textContent = msg || '';
      err.hidden = !msg;
      dlg.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
      const el = field && dlg.querySelector(`[name="${CSS.escape(field)}"]`);
      if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); } else if (msg) err.scrollIntoView({ block: 'nearest' });
    };
    show('');
    const c = checkHinv(d, st);
    if (c.error) return show(t(c.error), c.field);
    const btn = dlg.querySelector('[data-hi-save]');
    if (btn.disabled) return;
    btn.disabled = true;
    const form = dlg.querySelector('form');
    try {
      await savingFrom(form, hsheet.sure, () => send('/api/admin/house-invoices', 'POST', { ...c.body, ...(st.photo ? { photo: st.photo } : {}) }));
    } catch (e) {
      btn.disabled = false;
      if (e === CHANGE) return;
      if (pending(e)) { hinvClose(); await afterChange(); return; }
      if (e && e.status === 401) { hinvClose(false); return; }
      return show((e && e.message) || t('fin.loadFailed'));
    }
    hinvClose();
    await afterChange();
    toast(t('fin.hi.saved', { jobs: hiJobs(c.body.chargeIds.length), no: c.body.no }));
  }
  /** Their invoices on their account: a difference we didn't accept (until their corrected invoice), one that waits. */
  function hinvCardHtml(a) {
    const h = S.hinv;
    if (!h || !a || a.party.kind !== 'house' || h.party.id !== a.party.id) return '';
    const waits = (h.waiting || []).map((w) => waitRow({ id: w.approvalId, kind: 'hinv', icon: 'file', text: t('fin.hi.waitRow', { no: w.no }), small: sentText(w), amount: money(w.total) })).join('');
    const disputes = (h.disputes || []).map((v) => `<div class="na-row fin-hi-disp" data-hi-dispute="${esc(v.id)}"><span class="fin-ico">${I('file')}</span>
        <div><b>${esc(t('fin.hi.dispRow', { no: v.no }))}</b> ${tag(t('fin.hi.dispTag'), 'amber')}<small>${esc([dayText(v.date, { year: true }), t('fin.hi.dispSmall', { total: money(v.total), ours: money(v.ours) })].join(SEP()))}</small></div>
        <div class="na-acts"><b class="fin-amt">${esc(money(Math.abs(v.disputed)))}</b><button type="button" class="btn btn-sm" data-fin="hinv-corrected" data-id="${esc(v.id)}">${esc(t('fin.hi.corrected'))}</button></div></div>`).join('');
    const recent = (h.invoices || []).filter((v) => !(v.how === 'dispute' && !v.corrected)).slice(0, 3).map((v) => `<div class="na-row fin-hi-past" data-hi-inv="${esc(v.id)}"><span class="fin-ico">${I('file')}</span>
        <div><b>${esc(t('fin.hi.pastRow', { no: v.no }))}</b>${v.photo ? ` <button type="button" class="fin-link fin-br-saved" data-fin-br-saved="${esc(JSON.stringify([`/api/admin/house-invoices/${encodeURIComponent(v.id)}/photo`]))}">${esc(t('fin.hi.photoLink'))}</button>` : ''}<small>${esc([dayText(v.date, { year: true }), hiJobs((v.chargeIds || []).length), v.extra ? t('fin.hi.pastExtra', { amount: money(v.extra.amount), why: v.extra.reason }) : '', v.corrected ? t('fin.hi.pastCorrected') : ''].filter(Boolean).join(SEP()))}</small></div>
        <b class="fin-amt">${esc(money(v.total))}</b></div>`).join('');
    if (!waits && !disputes && !recent) return '';
    return `<div class="na-card fin-hi-card" data-fin-hinvs><h2 class="na-h2">${esc(t('fin.hi.cardTitle'))}</h2>
      ${disputes ? `<p class="muted small fin-card-note">${esc(t('fin.hi.dispNote'))}</p><div class="na-list">${disputes}</div>` : ''}
      ${waits ? `<div class="na-list fin-pends">${waits}</div>` : ''}
      ${recent ? `<div class="na-list">${recent}</div>` : ''}
    </div>`;
  }
  const hinvCorrected = (id) => onlyOnce('hinv-c', async () => {
    const v = ((S.hinv && S.hinv.disputes) || []).find((x) => x.id === id);
    if (!v) return;
    const r = await modal({
      title: t('fin.hi.corrTitle', { no: v.no }),
      note: t('fin.hi.corrNote', { amount: money(Math.abs(v.disputed)), ours: money(v.ours) }),
      fields: [{ key: 'no', label: t('fin.hi.corrNo'), dir: 'ltr', maxlength: 40 }],
      ok: t('fin.hi.corrOk'),
      submit: async (x) => { await send(`/api/admin/house-invoices/${encodeURIComponent(id)}/corrected`, 'POST', { no: String(x.no || '').trim() }); return 'saved'; },
    });
    if (r) await afterChange();
    if (r === 'saved') toast(t('fin.hi.corrDone'));
  });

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
  /** A box of a bill's line set from here (the material chosen, a price suggested), on the page and in the form's state. */
  function setLine(i, k, v) {
    const l = S.bill && S.bill.lines[i];
    if (!l) return;
    l[k] = v;
    const el = root().querySelector(`[data-fin-bill] tr[data-line="${i}"] [data-l="${k}"]`);
    if (el && el.value !== v) el.value = v;
  }
  /** The supplier's listed price for the line's material, offered unless a price was typed (none listed: an offer taken back). */
  function suggestPrice(i) {
    const l = S.bill && S.bill.lines[i];
    if (!l) return;
    const p = listedPrice(billMaterial(l.materialId), S.bill.partyId);
    if (p != null && (!String(l.price).trim() || l.priceAuto)) { setLine(i, 'price', String(p)); l.priceAuto = true; }
    else if (p == null && l.priceAuto) { setLine(i, 'price', ''); l.priceAuto = false; }
  }
  /** A material chosen for a line: its name (unless the item was typed), its unit, the supplier's listed price. */
  function pickMaterial(i, id) {
    const l = S.bill && S.bill.lines[i];
    if (!l) return;
    const was = billMaterial(l.materialId);
    const m = billMaterial(id);
    l.materialId = m ? m.id : '';
    const text = String(l.text || '').trim();
    if (m && (!text || (was && text === was.name))) setLine(i, 'text', m.name);
    else if (!m && was && text === was.name) setLine(i, 'text', '');
    // (A material's line is always in its own unit, as the server keeps it: set here and not typed.)
    if (m) { setLine(i, 'unit', unitWord(m.unit)); l.unitAuto = true; }
    else if (l.unitAuto) { setLine(i, 'unit', ''); l.unitAuto = false; }
    if (m) suggestPrice(i);
    else if (l.priceAuto) { setLine(i, 'price', ''); l.priceAuto = false; }
    const row = root().querySelector(`[data-fin-bill] tr[data-line="${i}"]`);
    if (row) row.toggleAttribute('data-fin-matline', Boolean(m));
    const unit = row && row.querySelector('[data-l="unit"]');
    if (unit) {
      unit.readOnly = Boolean(m);
      if (m) unit.title = t('fin.b.unitLocked');
      else unit.removeAttribute('title');
    }
    // (#103: on a line read from a photo, a unit printed otherwise than this material's is asked about.)
    if (reader()) reader().material(i, S.bill);
  }
  // ---------- «الصنف» suggests the stock's materials (#75) ----------
  /** A stock movement's note as people read it: a gift taken from stock is saved as "gift" (QA #99: it showed as that word). */
  const moveNote = (h) => (h && h.note === 'gift' ? (h.orderNo ? t('fin.mh.giftFor', { n: P().orderNo ? P().orderNo(h.orderNo) : h.orderNo }) : t('fin.mh.gift')) : (h && h.note) || '');
  const sugBox = (i) => root() && root().querySelector(`[data-fin-bill] [data-fin-sug="${i}"]`);
  const itemBox = (i) => root() && root().querySelector(`[data-fin-bill] [data-l="text"][data-i="${i}"]`);
  /** The suggestions under a line's «الصنف» as it is typed (a line with no material yet): the supplier's own first. */
  function drawSug(i, keepId = null) {
    const box = sugBox(i);
    const input = itemBox(i);
    const l = S.bill && S.bill.lines[i];
    if (!box || !input) return;
    const list = l && !l.materialId ? matchMaterials(l.text, liveBillMats(), { partyId: S.bill.partyId, typing: true }) : [];
    if (!list.length) { hideSug(i); return; }
    // (Drawn again while open, or after the form was: the one marked with the arrows stays marked.)
    const marked = !box.hidden && box.querySelector('[role="option"][aria-selected="true"]');
    const keep = marked ? marked.getAttribute('data-fin-sugpick') : keepId;
    box.innerHTML = list.map(({ m }, k) => {
      const price = listedPrice(m, S.bill.partyId);
      return `<div role="option" id="fin-sug-${i}-${k}" class="fin-sug-opt" data-fin-sugpick="${esc(m.id)}" data-i="${i}" aria-selected="false"><bdi>${esc(m.name)}</bdi> <span class="na-tag green">${esc(t('fin.b.fromStock'))}</span>${price != null ? ` <small>${esc(perUnit(price, m.unit))}</small>` : ''}</div>`;
    }).join('');
    box.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    const again = keep && [...box.querySelectorAll('[role="option"]')].find((x) => x.getAttribute('data-fin-sugpick') === keep);
    if (again) {
      again.setAttribute('aria-selected', 'true');
      again.classList.add('on');
      input.setAttribute('aria-activedescendant', again.id);
    } else input.removeAttribute('aria-activedescendant');
  }
  function hideSug(i) {
    const box = sugBox(i);
    const input = itemBox(i);
    if (box) { box.hidden = true; box.innerHTML = ''; }
    if (input && input.hasAttribute('aria-expanded')) { input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
  }
  /** The arrows over the suggestions: the one chosen marked (the cursor stays in the box). */
  function moveSug(i, step) {
    const box = sugBox(i);
    const input = itemBox(i);
    if (!box || box.hidden) return false;
    const opts = [...box.querySelectorAll('[role="option"]')];
    if (!opts.length) return false;
    const at = opts.findIndex((x) => x.getAttribute('aria-selected') === 'true');
    const next = at < 0 ? (step > 0 ? 0 : opts.length - 1) : (at + step + opts.length) % opts.length;
    opts.forEach((x, k) => { x.setAttribute('aria-selected', String(k === next)); x.classList.toggle('on', k === next); });
    input.setAttribute('aria-activedescendant', opts[next].id);
    opts[next].scrollIntoView({ block: 'nearest' });
    return true;
  }
  /** A suggestion chosen: the line names that material (its name, its unit, the supplier's listed price). */
  function pickSug(i, id) {
    const l = S.bill && S.bill.lines[i];
    const m = billMaterial(id);
    if (!l || !m) return;
    pickMaterial(i, m.id);
    setLine(i, 'text', m.name);
    setLine(i, 'materialId', m.id);
    hideSug(i);
    if (S.billErr) billError(null);
    billLive();
    const q = root().querySelector(`[data-fin-bill] [data-l="qty"][data-i="${i}"]`);
    if (q) q.focus();
  }
  function onItemKey(e) {
    const el = e.target;
    if (!S.bill || !el.matches('[data-fin-bill] [data-l="text"]')) return;
    const i = Number(el.dataset.i);
    const box = sugBox(i);
    const open = Boolean(box && !box.hidden);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!open) drawSug(i);
      if (moveSug(i, e.key === 'ArrowDown' ? 1 : -1)) e.preventDefault();
    } else if (e.key === 'Enter' && open) {
      const on = box.querySelector('[aria-selected="true"]');
      if (on) { e.preventDefault(); pickSug(i, on.dataset.finSugpick); }
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      hideSug(i);
    }
  }
  /**
   * Before a bill is saved (#75): a line whose item plainly names a material, with none chosen, is asked about in the
   * page: «ده «…» اللي في المخزون؟». Yes: the line names it (its quantity comes into stock). No: saved as typed (not
   * asked again for the same words). Escape: back to the bill, nothing saved (false).
   */
  async function askMaterials() {
    const d = S.bill;
    const mats = liveBillMats();
    if (!d || !mats.length) return true;
    for (let i = 0; i < d.lines.length; i++) {
      const l = d.lines[i];
      const said = norm(l.text);
      if (l.materialId || !said || blankLine(l) || l.notMatFor === said) continue;
      const m = bestMaterial(l.text, mats, { partyId: d.partyId });
      if (!m) continue;
      const r = await modal({
        title: t('fin.b.isMat', { name: m.name }),
        note: t('fin.b.isMatNote', { n: P().num(i + 1), text: String(l.text).trim() }),
        ok: t('fin.b.isMatYes'), cancel: t('fin.b.isMatNo'), cancelAs: 'no',
        submit: async () => 'yes',
      });
      if (r === null) return false;
      if (r === 'yes') {
        pickMaterial(i, m.id);
        setLine(i, 'materialId', m.id);
      } else l.notMatFor = said;
    }
    billLive();
    return true;
  }

  /** The bill's supplier chosen (by hand, or read off the bill's photo: #102): what follows it on the form. */
  function partyChosen(d) {
    const p = partyById(d.partyId);
    if (!d.dueTyped && isDay(d.date)) {
      d.dueDate = defaultDue(d.date, p);
      root().querySelectorAll('[data-fin-bill] [data-b="dueDate"]').forEach((x) => { x.value = d.dueDate; });
    }
    // (Another supplier: its own listed prices for the materials on the bill, and its own materials first. #75)
    d.lines.forEach((l, i) => { if (l.materialId) suggestPrice(i); });
    root().querySelectorAll('[data-fin-bill] select[data-l="materialId"]').forEach((x) => { const l = d.lines[Number(x.dataset.i)]; if (l) x.innerHTML = matOptionsHtml(l); });
    // (And its own way of paying, until one is chosen by hand: a supplier on credit must not be paid from the cash
    // box by mistake because the bill was started before choosing it.)
    if (!d.modeTyped) {
      d.mode = modeFor(p);
      const radio = root().querySelector(`[data-fin-bill] input[data-b="mode"][value="${d.mode}"]`);
      if (radio) radio.checked = true;
    }
  }
  function onBillInput(e) {
    const d = S.bill;
    const el = e.target;
    if (!d || !el.closest('[data-fin-bill]')) return;
    // (#102: a box filled from the photo and then typed in is the person's own: its mark goes.)
    if (reader()) reader().edited(el, d);
    if (el.dataset.l === 'materialId') {
      if (e.type === 'change') {
        pickMaterial(Number(el.dataset.i), el.value);
        hideSug(Number(el.dataset.i));
      }
    } else if (el.dataset.l === 'isAsset') {
      // («ده أصل (ماكينة)», D-50: ticked, the years box shows under the line.)
      const i = Number(el.dataset.i);
      if (d.lines[i] && e.type === 'change') {
        d.lines[i].isAsset = el.checked;
        renderParties();
        const y = root().querySelector(`[data-fin-bill] [data-l="years"][data-i="${i}"]`);
        if (y) y.focus();
      }
    } else if (el.dataset.l) {
      const i = Number(el.dataset.i);
      if (d.lines[i]) {
        d.lines[i][el.dataset.l] = el.value;
        // (Typed: no longer the material's or the supplier's.)
        if (el.dataset.l === 'price') d.lines[i].priceAuto = false;
        if (el.dataset.l === 'unit') d.lines[i].unitAuto = false;
        if (el.dataset.l === 'text' && e.type === 'input') drawSug(i);
      }
    } else if (el.dataset.b) {
      const k = el.dataset.b;
      if (k === 'mode') { if (el.checked) { d.mode = el.value; d.modeTyped = true; } }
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
      if (k === 'partyId') partyChosen(d);
      // (Typing what is paid now, or choosing its place or day, picks that way of paying.)
      const opt = el.closest('.fin-opt');
      if (opt && k !== 'mode') {
        const radio = opt.querySelector('input[type="radio"]');
        if (radio && !radio.checked && (k === 'part' || e.type === 'change')) { radio.checked = true; d.mode = radio.value; d.modeTyped = true; }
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
      case 'customer': return { text: t('fin.m.customer', { no: orderRef(m.orderNo) }), tag: '' };
      case 'refund': return { text: t('fin.m.refund', { no: orderRef(m.orderNo) }), tag: t('fin.tag.refund') };
      case 'supplier': return { text: [t('fin.m.supplier', { name: m.party || '' }), m.ref ? ltr(m.ref) : ''].filter(Boolean).join(SEP()), tag: t(/^h-/.test(String(m.partyId || '')) ? 'fin.tag.house' : 'fin.tag.supplier') }; // (a printer or workshop is never «مورد»: #282 W1)
      case 'expense': return { text: [t('fin.m.expense'), m.text].filter(Boolean).join(SEP()), tag: t('fin.tag.expense') };
      case 'transfer': return { text: [t('fin.m.transfer', { from: name(m.from || m.placeId), to: name(m.to || m.placeId) }), m.fee ? t('fin.m.fee', { amount: money(m.fee) }) : '', m.text].filter(Boolean).join(SEP()), tag: t('fin.tag.transfer') };
      case 'deposit': return { text: [t(reasonKey('deposit', m.reason)) + partnerOf(m), m.text].filter(Boolean).join(SEP()), tag: '' };
      case 'withdraw': return { text: [t(reasonKey('withdraw', m.reason)) + partnerOf(m), m.text].filter(Boolean).join(SEP()), tag: '' };
      case 'count': {
        if (m.start) return { text: [t('fin.m.countStart'), m.text].filter(Boolean).join(SEP()), tag: t('fin.tag.count') };
        const v = countView(m.counted, m.counted - m.amount, true);
        return { text: [t('fin.m.count', { amount: money(m.counted) }), m.text].filter(Boolean).join(SEP()), tag: t('fin.tag.count'), state: v };
      }
      // (acct: a cheque cleared into the bank or cashed from it, recorded in «الشيكات». Accounting stage 3.)
      case 'cheque': return { text: [t('fin.m.cheque'), m.text].filter(Boolean).join(SEP()), tag: '' };
      // (acct: the books' sub-boxes, receipts by hand, salaries and advances (no name: D-19). Accounting stages 2 and 4.)
      case 'box': return { text: [t(`fin.m.box.${m.boxKind}`), m.text].filter(Boolean).join(SEP()), tag: '' };
      case 'receipt': return { text: [t('fin.m.receipt'), m.text].filter(Boolean).join(SEP()), tag: '' };
      case 'salary': return { text: [t('fin.m.salary'), m.text].filter(Boolean).join(SEP()), tag: '' };
      case 'asset': return { text: [t(m.amount > 0 ? 'fin.m.assetSold' : 'fin.m.asset'), m.text].filter(Boolean).join(SEP()), tag: '' }; // (acct: stage 5)
      default: return { text: m.text || m.kind, tag: '' };
    }
  }
  /** acct: «: عزت» after capital or drawings that name the partner. */
  const partnerOf = (m) => (m.partnerId && PARTNERS.includes(m.partnerId) ? `: ${t(`fin.partner.${m.partnerId}`)}` : '');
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
    // (Management can take back what was typed here: a transfer, a deposit, a withdrawal, a count. A customer's payment,
    // a refund, a supplier's payment and an expense are taken back where they were made.)
    const tap = isMgmt() && UNDO_MOVES.includes(m.kind);
    const el = tap ? 'button' : 'div';
    return `<${el}${tap ? ` type="button" data-fin="move" data-id="${esc(m.lineId || m.id)}"` : ''} class="na-row fin-move${tap ? ' fin-tap' : ''}" data-fin-move="${esc(m.id)}" data-kind="${esc(m.kind)}"${m.kind === 'count' && m.start ? ' data-start' : ''}><span class="fin-dir ${m.dir}">${I(ico)}</span>
      <span class="fin-move-main"><b>${esc(text)}</b>${tg ? ` ${tag(tg)}` : ''}${state ? ` ${countTag(state)}` : ''}<small>${esc([whenText(m), where].join(SEP()))}</small></span>
      <b class="fin-amt ${cls}">${esc(amt)}</b></${el}>`;
  }
  const UNDO_MOVES = ['transfer', 'deposit', 'withdraw', 'count'];
  /** What taking back each kind of movement does, said before it is done. */
  const MOVE_UNDO_NOTE = { transfer: 'fin.mv.noteTransfer', deposit: 'fin.mv.noteMoney', withdraw: 'fin.mv.noteMoney', count: 'fin.mv.noteCount' };
  /** A movement opened by Management: what it was; «شيل الحركة دي» asks first, then takes it back. */
  async function moveDialog(id) {
    const c = S.cash;
    const m = c && moveRows(c.moves, S.cashChip).find((x) => (x.lineId || x.id) === id);
    if (!m || !isMgmt() || !UNDO_MOVES.includes(m.kind)) return;
    // (The title says what it was: a transfer its two places, a count the money found.)
    const { text } = moveText(m, c.places);
    await takeBack({
      title: text,
      body: dlHtml([m.kind === 'count' ? null : [t('fin.pay.amount'), esc(money(Math.abs(m.amount)))], [t('fin.bd.date'), esc(whenText(m))], m.dir === 'move' ? null : [t('fin.dw.place'), `<bdi>${esc(placeName(m.placeId, c.places))}</bdi>`]]),
      btn: t('fin.mv.undo'), ask: t('fin.mv.ask'), note: t(MOVE_UNDO_NOTE[m.kind]),
      url: `/api/admin/cash/moves/${encodeURIComponent(id)}`, redraw: cashChanged, done: t('fin.mv.undone'),
    });
  }
  function cashHtml() {
    const c = S.cash;
    if (!c) return S.cashErr ? `<p class="na-note bad">${esc(S.cashErr)}</p>` : `<p class="na-loading">${esc(t('fin.loading'))}</p>`;
    const shownPlaces = c.places.filter((p) => !p.archived || Math.abs(p.balance) > 0.004);
    const chips = ['all', 'in', 'out', ...livePlaces(c.places).map((p) => p.id)];
    const chipLabel = (k) => (placeChip(k) ? placeName(k, c.places) : t(`fin.cc.${k}`));
    const rows = moveRows(c.moves, S.cashChip);
    const mg = isMgmt();
    // (All places together: the sum of the balances on the cards below, so it always agrees with them.)
    const total = round2(c.places.reduce((n, p) => n + (Number(p.balance) || 0), 0));
    // (No opening balances: true until each place's first count, which is where it starts.)
    const uncounted = livePlaces(c.places).some((p) => everCounted(p, c.moves, true) !== true);
    // (The places never counted: said once above the cards, each card only «لسه ما اتجردتش». #75)
    const never = (p) => !p.archived && everCounted(p, c.moves, c.more || placeChip(S.cashChip)) === false;
    const neverNames = shownPlaces.filter(never).map((p) => P().tr(p.name));
    const waits = waitingRows(c.pending, S.cashChip);
    return `<div class="fin" data-fin-screen="cash">
      ${S.cashErr ? `<p class="na-note bad">${esc(S.cashErr)}</p>` : ''}
      <p class="fin-cash-total${total < -0.004 ? ' bad' : ''}" data-fin-cash-total><span>${esc(t('fin.cash.total'))}</span> <b>${esc(money(total))}</b></p>
      ${neverNames.length ? `<p class="na-note warn fin-uncounted-line" data-fin-uncounted-line>${esc(t(neverNames.length > 1 ? 'fin.cash.uncountedMany' : 'fin.cash.uncountedOne', { places: andList(neverNames, P().lang === 'ar') }))}</p>` : ''}
      <div class="na-nums fin-tiles fin-places">${shownPlaces.map((p) => {
        const name = P().tr(p.name);
        return `<div class="na-num fin-place${S.cashChip === p.id ? ' on' : ''}${p.balance < -0.004 ? ' bad' : ''}" data-fin-place="${esc(p.id)}">
          <button type="button" class="fin-place-pick" data-fin-cchip="${esc(p.id)}" aria-pressed="${S.cashChip === p.id}"><b>${esc(money(p.balance))}</b><span>${esc(name)}${p.archived ? ` (${esc(t('fin.cash.unused'))})` : ''}</span></button>
          ${never(p) ? `<small class="fin-uncounted" data-fin-uncounted>${esc(t('fin.cash.uncounted'))}</small>` : ''}
          ${p.archived ? '' : `<button type="button" class="btn btn-sm fin-count-btn" data-fin="count" data-place="${esc(p.id)}" aria-label="${esc(t('fin.cash.countOf', { place: name }))}">${I('check')}${esc(t('fin.cash.count'))}</button>`}
        </div>`;
      }).join('')}</div>
      ${uncounted ? `<p class="muted small fin-start" data-fin-start>${esc(t('fin.cash.start', { date: dayText(c.startDate, { year: true }) }))}</p>` : ''}
      <div class="na-toolbar fin-toolbar">
        <div class="na-chips" role="group" aria-label="${esc(t('fin.chips'))}">${chips.map((k) => `<button type="button" class="na-chip${S.cashChip === k ? ' on' : ''}" data-fin-cchip="${esc(k)}" aria-pressed="${S.cashChip === k}">${esc(chipLabel(k))}</button>`).join('')}</div>
        <div class="fin-tb-acts"><button type="button" class="btn na-main" data-fin="transfer">${I('swap')}${esc(t('fin.cash.transfer'))}</button><button type="button" class="btn" data-fin="depwd">${esc(t('fin.cash.depwd'))}</button><button type="button" class="btn" data-fin="count">${I('check')}${esc(t('fin.cash.count'))}</button>${mg ? `<button type="button" class="btn" data-fin="places">${esc(t('fin.cash.places'))}</button>` : ''}</div>
      </div>
      ${waits.length ? `<div class="na-list fin-pends" data-fin-pends>${waits.map((w) => cashWaitRow(w, c.places)).join('')}</div>` : ''}
      ${rows.length ? `<div class="na-list fin-moves">${rows.map((m) => moveRow(m, c.places)).join('')}</div>` : waits.length ? '' : `<div class="na-empty">${esc(t(c.moves.length || placeChip(S.cashChip) ? 'fin.cash.noneHere' : 'fin.cash.none'))}</div>`}
      ${c.more ? `<p class="fin-more"><button type="button" class="btn" data-fin="more">${esc(t('fin.cash.more'))}</button></p>` : ''}
      ${limitLine(c.payLimit, t('fin.limitTransfer'))}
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
      note: t('fin.limitTransfer'),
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
        if (n === undefined || fee === undefined || fee >= n || !v.to) return { ok: t('fin.tr.save') };
        // (The fee is money taken out: with the day's withdrawals from that place, over the limit it waits.)
        const wait = !isMgmt() && fee > 0 && round2(fee + takenThatDay(c.moves, v.from, v.date)) > Number(c.payLimit);
        return {
          ok: t(wait ? 'fin.send' : 'fin.tr.save'),
          html: `<p class="muted small fin-after" data-fin-arrives>${esc(t('fin.tr.arrives', { place: placeName(v.to, c.places), amount: money(n - fee) }))}</p>${wait ? `<p class="na-note warn" data-fin-wait>${esc(t('fin.tr.wait', { limit: money(c.payLimit) }))}</p>` : ''}`,
        };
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
    // (acct: capital and drawings name the partner, Ezzat or Sherif: one choice each, «الإدارة حطت فلوس: عزت».
    // Accounting plan §5.4: their accounts are apart in the books.)
    const kinds = ['deposit', 'withdraw'].map((k) => ({ group: t(`fin.dw.${k}`), options: REASONS[k].flatMap((r) => (r === 'capital' || r === 'drawings'
      ? PARTNERS.map((pid) => ({ v: `${k}:${r}:${pid}`, label: `${t(`fin.r.${r}`)}: ${t(`fin.partner.${pid}`)}` }))
      : [{ v: `${k}:${r}`, label: t(r === 'other' ? (k === 'deposit' ? 'fin.r.depositOther' : 'fin.r.withdrawOther') : `fin.r.${r}`) }])) }));
    const r = await modal({
      title: t('fin.dw.title'),
      fields: [
        { row: [{ key: 'kind', label: t('fin.dw.kind'), type: 'select', value: 'deposit:capital:ezzat' /* acct: */, options: kinds }, { key: 'placeId', label: t('fin.dw.place'), type: 'select', options: placeOptions(c.places), value: placeChip(S.cashChip) ? S.cashChip : defaultPlace(c.places) }] },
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
        const [kind, reason, partnerId] = String(v.kind).split(':');
        await send('/api/admin/cash/moves', 'POST', { kind: kind === 'withdraw' ? 'withdraw' : 'deposit', reason: reason || 'other', ...(partnerId ? { partnerId } : {}) /* acct: */, placeId: v.placeId, amount: n, date: v.date, ...(v.note.trim() ? { note: v.note.trim() } : {}) });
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
        // (What the count means, right under «الفلوس اللي لقيناها», not under the note. #75)
        { html: '<div class="fin-ct-say" data-fin-ctsay aria-live="polite"></div>' },
        { key: 'date', label: t('fin.pay.date'), type: 'date', value: today() },
        { key: 'note', label: t('fin.pay.note'), type: 'textarea', maxlength: 200 },
      ],
      ok: t('fin.ct.save'),
      live: (v, dlg) => {
        const box = dlg.querySelector('[data-fin-ctsay]');
        const say = (html) => { if (box) box.innerHTML = html; };
        const p = live.find((x) => x.id === v.placeId);
        if (!p) { say(''); return {}; }
        const ever = everCounted(p, c.moves, c.more || placeChip(S.cashChip));
        const n = amountOf(v.counted, { min: 0 });
        const name = P().tr(p.name);
        const firstText = esc(t('fin.ct.first', { place: P().lang === 'ar' ? arTo(name) : name }));
        const book = `<p class="muted small" data-fin-book>${esc(t('fin.ct.book', { amount: money(p.balance) }))}</p>`;
        if (n === undefined) { say(ever === false ? `<p class="muted small" data-fin-first>${firstText}</p>` : book); return { ok: t('fin.ct.save') }; }
        const cv = countView(n, p.balance, ever !== false);
        const wait = !isMgmt() && (cv.first || Math.abs(cv.diff) > Number(c.payLimit));
        const said = cv.first ? `<p class="na-note" data-fin-first>${firstText}</p>` : `${book}<p data-fin-diff>${countTag(cv)}</p>`;
        const note = !wait ? '' : `<p class="na-note warn" data-fin-wait>${esc(cv.first ? t('fin.ct.waitFirst') : t('fin.ct.waitDiff', { limit: money(c.payLimit) }))}</p>`;
        say(said + note);
        return { ok: t(wait ? 'fin.send' : 'fin.ct.save') };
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
      return `<fieldset class="fin-place-row" data-row="${i}" data-id="${esc((p && p.id) || '')}"><legend>${esc(t('fin.pl.n', { n: P().num(i + 1) }))}</legend>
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

  // ==================== Materials and stock (part 3) ====================
  // The list (tiles, search, chips, a row per material), one material beside it (its suppliers and prices, its lots, its
  // movements), counts and waste (Operations and Finance), a material's details and prices and the products' recipes
  // (Finance and Management). Operations never sees money: the server leaves it out, and nothing here keeps a place for it.
  const matRoot = () => $('tab-materials');
  const unitKey = (u) => (UNITS.includes(u) ? u : 'piece');
  /** A unit's name: "Piece" / «قطعة» (the material form's list). */
  const unitName = (u) => t(`fin.unit.${unitKey(u)}`);
  /** A unit written on a bill's line: "piece" / «قطعة». */
  const unitWord = (u) => unitName(u).toLowerCase();
  /** A quantity in the page's digits (POD.num), to 3 decimals when it has them (0.25 m of film). */
  function qtyNum(n) {
    const v = round3(Math.abs(Number(n) || 0));
    if (Math.abs(Math.round(v * 10) / 10 - v) < 1e-9) return P().num(v);
    try { return new Intl.NumberFormat(P().lang === 'ar' ? 'ar-EG' : 'en-GB', { maximumFractionDigits: 3 }).format(v); } catch (e) { return String(v); }
  }
  /** "342 pieces" / «٣٤٢ قطعة»; below zero with its sign: "−3 metres". */
  function qtyText(n, unit) {
    const v = round3(Math.abs(Number(n) || 0));
    const form = Number.isInteger(v) ? P().pluralForm(v) : 'many';
    return t(`fin.u.${unitKey(unit)}.${form}`, { n: `${Number(n) < -1e-9 ? '−' : ''}${qtyNum(v)}` });
  }
  /** A movement's quantity with its sign: +200, −2. */
  const signed = (n) => (Math.abs(n) < 1e-9 ? qtyNum(0) : `${n > 0 ? '+' : '−'}${qtyNum(n)}`);
  /** "35 EGP a piece" / «٣٥ ج.م. للقطعة». */
  const perUnit = (price, unit) => t(`fin.per.${unitKey(unit)}`, { price: money(price) });
  const matById = (id) => ((S.mat && S.mat.materials) || []).find((m) => m.id === id) || null;
  const liveMats = () => ((S.mat && S.mat.materials) || []).filter((m) => !m.archived);
  const supName = (id) => { const p = ((S.mat && S.mat.suppliers) || []).find((x) => x.id === id); return p ? p.name : ''; };
  /** Who recorded a movement: a team member's name; the emergency sign-in as Management (as the order screen says). */
  const byName = (by) => (!by ? '' : by === 'owner' ? t('me.emergencyName') : by === 'system' ? t('ord.bySystem') : by);
  const prodName = (id) => { const p = ((S.mat && S.mat.products) || []).find((x) => x.id === id); return p ? P().tr(p.name) : String(id || ''); };
  /** The products whose recipe uses a material. */
  const usedBy = (materialId) => Object.entries((S.mat && S.mat.recipes) || {}).filter(([, r]) => (r || []).some((x) => x.materialId === materialId)).map(([pid]) => prodName(pid)).sort((a, b) => a.localeCompare(b));
  const matOptions = (list, blank) => [...(blank ? [{ v: '', label: t('fin.b.pick') }] : []), ...list.slice().sort((a, b) => String(a.name).localeCompare(String(b.name))).map((m) => ({ v: m.id, label: m.name }))];
  /** A count's difference: short (red), over (green), matches (green). */
  const diffTag = (dv, unit) => (dv.key === 'match' ? tag(t('fin.mc.match'), 'green') : tag(t(`fin.mc.${dv.key}`, { qty: qtyText(Math.abs(dv.diff), unit) }), dv.key === 'short' ? 'red' : 'green'));
  /** A dialog's row error (`mat-2`: the third row) to that row's own boxes (rows keep their number when one is removed). */
  const rowField = (field, rows) => String(field || '').replace(/^([a-z]+)-(\d+)$/, (s, k, i) => (rows[Number(i)] ? `${k}-${rows[Number(i)].dataset.row}` : s));
  function matTags(m) {
    const out = [];
    if (matState(m) === 'neg') out.push(`<span class="na-tag red" data-fin-neg>${esc(t('fin.mt.neg'))}</span>`);
    else if (m.low) out.push(`<span class="na-tag amber" data-fin-low>${esc(t('fin.mt.low'))}</span>`);
    // (W-95: saved before the kinds: sorted once, here or in the warehouse's «الأصناف».)
    if (!KINDS.includes(m.kind) && !(m.kind === 'ready' && m.returned)) out.push(tag(t('fin.mt.unsorted'), 'amber'));
    if (m.archived) out.push(tag(t('fin.mt.archived')));
    // (Ticked «ينفع هدية»: offered in an order's «أضف هدية» while it is still used.)
    else if (m.gift === true) out.push(`<span class="na-tag blue" data-fin-gift>${esc(t('fin.mt.gift'))}</span>`);
    return out.join(' ');
  }
  /** Finance: the cheapest and the highest listed price ("from 32 to 35.60 EGP a piece"). */
  function priceLine(m) {
    const r = priceRange(m);
    if (!r) return t('fin.mt.noPrice');
    return r.one ? t('fin.mt.price', { price: perUnit(r.high, m.unit) }) : t('fin.mt.prices', { low: money(r.low), high: perUnit(r.high, m.unit) });
  }
  function matRow(m, pay) {
    const st = matState(m);
    const facts = [t('fin.mt.unit', { unit: unitName(m.unit) }), m.lowAt != null ? t('fin.mt.lowAt', { qty: qtyText(m.lowAt, m.unit) }) : t('fin.mt.noLow')].join(SEP());
    return `<div class="na-row fin-mat" data-fin-mat="${esc(m.id)}" data-state="${st}">
      <span class="fin-ico${st === 'ok' ? '' : ` ${st}`}">${I('box')}</span>
      <div class="fin-who"><button type="button" class="fin-name" data-fin="m-open" data-id="${esc(m.id)}"><bdi>${esc(m.name)}</bdi></button> ${matTags(m)}<small>${esc(facts)}</small>${pay ? `<small data-fin-mprice>${esc(priceLine(m))}</small>` : ''}</div>
      <div class="fin-bal fin-mqty"><b data-fin-stock${st === 'neg' ? ' class="fin-neg"' : ''}>${esc(qtyText(m.stock, m.unit))}</b>${pay ? `<small data-fin-value>${esc(t('fin.mt.value', { amount: money(m.stockValue || 0) }))}</small>` : ''}</div>
      <div class="na-acts">${m.archived ? '' : `<button class="btn btn-sm" type="button" data-fin="m-count" data-id="${esc(m.id)}" aria-label="${esc(t('fin.mt.countOf', { name: m.name }))}">${esc(t('fin.mt.count'))}</button><button class="btn btn-sm" type="button" data-fin="m-waste" data-id="${esc(m.id)}" aria-label="${esc(t('fin.mt.wasteOf', { name: m.name }))}">${esc(t('fin.mt.waste'))}</button>`}<button class="btn btn-sm" type="button" data-fin="m-open" data-id="${esc(m.id)}">${esc(t('fin.mt.open'))}</button></div>
    </div>`;
  }
  function matChipsHtml() {
    const n = matChipCounts((S.mat && S.mat.materials) || []);
    return MAT_CHIPS.filter((c) => c === 'all' || c === 'low' || n[c] || S.matChip === c).map((c) => `<button type="button" class="na-chip${S.matChip === c ? ' on' : ''}" data-fin-mchip="${c}" aria-pressed="${S.matChip === c}">${esc(t(`fin.mt.chip.${c}`))} <small>${esc(P().num(n[c]))}</small></button>`).join('');
  }
  function matRowsHtml() {
    const list = (S.mat && S.mat.materials) || [];
    const pay = can('payables');
    if (!list.length) return `<div class="na-empty" data-fin-nomats><b>${esc(t('fin.mt.none'))}</b>${esc(t(pay ? 'fin.mt.noneNote' : 'fin.mt.noneOps'))}</div>`;
    const shown = filterMaterials(list, { q: S.matQ, chip: S.matChip });
    if (!shown.length) return `<div class="na-empty">${esc(t('fin.mt.noMatch'))}</div>`;
    return `<div class="na-list fin-mats">${shown.map((m) => matRow(m, pay)).join('')}</div>`;
  }
  /** A recipe's line: «مج سادة أبيض: ١ قطعة لكل قطعة». */
  function partText(r) {
    const m = matById(r.materialId);
    return `${m ? m.name : '?'}: ${qtyText(r.qty, m && m.unit)} ${t('fin.rc.perPiece')}`;
  }
  /** «المنتجات وخاماتها»: each product with a recipe and what one piece's materials cost today (Finance and Management). */
  function recipesHtml() {
    const d = S.mat;
    const costs = d.recipeCosts || {};
    // (ni: a line saved per printed side before 29 Nov is not shown: it is never used. §3.3 point 2.)
    const rows = Object.entries(d.recipes || {}).map(([pid, r]) => [pid, (r || []).filter((y) => y.per !== 'side')]).filter(([, r]) => r.length).map(([pid, r]) => ({ pid, r, name: prodName(pid) })).sort((a, b) => a.name.localeCompare(b.name));
    const list = rows.map((x) => `<button type="button" class="na-row fin-jrow fin-rrow" data-fin="r-edit" data-id="${esc(x.pid)}" data-fin-recipe="${esc(x.pid)}">
        <span class="fin-job-main"><b><bdi>${esc(x.name)}</bdi></b><small>${esc(x.r.map(partText).join(SEP()))}</small></span>
        <span class="fin-rcost"><b class="fin-amt" data-fin-rcost>${esc(money(costs[x.pid] || 0))}</b><small>${esc(t('fin.rc.cost'))}</small></span>
      </button>`).join('');
    const has = liveMats().length > 0;
    return `<div class="na-card fin-recipes" data-fin-recipes>
      <div class="fin-st-head"><h2 class="na-h2">${esc(t('fin.rc.title'))}</h2>${has ? `<button type="button" class="btn btn-sm" data-fin="r-new">${I('plus')}${esc(t('fin.rc.new'))}</button>` : ''}</div>
      <p class="muted small fin-card-note">${esc(t('fin.rc.note'))}</p>
      ${rows.length ? `<div class="na-list fin-jobs fin-rlist">${list}</div>` : `<p class="muted fin-allpaid" data-fin-norecipes>${esc(t(has ? 'fin.rc.none' : 'fin.rc.noMats'))}</p>`}
    </div>`;
  }
  function matHtml() {
    const d = S.mat;
    if (!d) return S.matErr ? `<p class="na-note bad">${esc(S.matErr)}</p>` : `<p class="na-loading">${esc(t('fin.loading'))}</p>`;
    const pay = can('payables');
    const live = liveMats();
    const lowN = (d.low || []).length;
    // (What is in stock is worth what its lots cost, a material no longer used included.)
    const value = round2((d.materials || []).reduce((n, m) => n + (Number(m.stockValue) || 0), 0));
    return `<div class="fin" data-fin-screen="materials">
      <p class="fin-lead">${esc(t(pay ? 'fin.mt.lead' : 'fin.mt.leadOps'))}</p>
      ${S.matErr ? `<p class="na-note bad">${esc(S.matErr)}</p>` : ''}
      <div class="na-nums fin-tiles">${tile('count', P().num(live.length), t('fin.mt.t.count'))}${tile('low', P().num(lowN), t('fin.mt.t.low'), lowN ? 'warn' : '')}${pay ? tile('value', money(value), t('fin.mt.t.value')) : ''}</div>
      <div class="na-toolbar fin-toolbar">
        <label class="na-find">${I('search')}<input type="search" data-fin-mq value="${esc(S.matQ)}" placeholder="${esc(t('fin.mt.find'))}" aria-label="${esc(t('fin.mt.find'))}" autocomplete="off"></label>
        <div class="na-chips" role="group" aria-label="${esc(t('fin.chips'))}" data-fin-mchips>${matChipsHtml()}</div>
        <div class="fin-tb-acts">${live.length ? `<button type="button" class="btn${pay ? '' : ' btn-primary na-main'}" data-fin="m-count">${I('check')}${esc(t('fin.mt.count'))}</button><button type="button" class="btn" data-fin="m-waste">${esc(t('fin.mt.waste'))}</button>` : ''}${pay ? `<button type="button" class="btn btn-primary na-main" data-fin="m-new">${I('plus')}${esc(t('fin.mt.new'))}</button>` : ''}</div>
      </div>
      ${live.length ? `<p class="muted small fin-waste-hint" data-fin-wastehint>${esc(t('fin.mt.remakeHint'))}</p>` : ''}
      <div data-fin-mrows>${matRowsHtml()}</div>
      ${pay ? recipesHtml() : ''}
    </div>`;
  }

  // ---------- One material, beside the list ----------
  let sheet = null;
  const HISTORY_MAX = 60;
  function suppliersCard(m) {
    const r = priceRange(m);
    const year = today().slice(0, 4);
    const bills = (S.mat.lots || []).filter((l) => l.materialId === m.id && l.source === 'bill' && !lotVoid(l));
    const c = (k) => esc(t(`fin.ms.c.${k}`));
    const rows = (m.suppliers || []).slice().sort((a, b) => a.price - b.price).map((s) => {
      const mine = bills.filter((l) => l.partyId === s.partyId);
      const bought = round3(mine.filter((l) => String(l.date).startsWith(year)).reduce((n, l) => n + l.qty, 0));
      const tg = !r || r.one ? '' : s.partyId === r.highest ? ` <span class="na-tag amber" data-fin-highest>${esc(t('fin.ms.highest'))}</span>` : s.partyId === r.cheapest ? ` <span class="na-tag green" data-fin-cheapest>${esc(t('fin.ms.cheapest'))}</span>` : '';
      return `<tr data-fin-sup="${esc(s.partyId)}"><td><bdi>${esc(supName(s.partyId) || t('fin.md.unlisted'))}</bdi></td><td data-l="${c('price')}"><b>${esc(money(s.price))}</b>${tg}</td><td data-l="${c('last')}">${mine[0] ? esc(dayText(mine[0].date)) : '—'}</td><td data-l="${c('year')}">${bought > 0 ? esc(qtyText(bought, m.unit)) : '—'}</td></tr>`;
    }).join('');
    return `<section class="na-card" data-fin-sups><h3>${esc(t('fin.ms.suppliers'))}</h3>
      ${rows ? `<table class="fin-table fin-suptable"><thead><tr><th>${c('supplier')}</th><th>${c('price')}</th><th>${c('last')}</th><th>${c('year')}</th></tr></thead><tbody>${rows}</tbody></table>` : `<p class="muted fin-allpaid">${esc(t('fin.ms.noSuppliers'))}</p>`}
      <p class="na-note fin-rule" data-fin-rule>${esc(r ? t('fin.ms.rule', { price: perUnit(r.high, m.unit) }) : t('fin.ms.ruleNoPrice'))}</p>
    </section>`;
  }
  /** What is in stock from each bill, in the order it is used (Finance and Management). */
  function lotsCard(m) {
    const rows = lotQueue(S.mat.lots, m.id).map((l, i) => {
      const who = supName(l.partyId);
      const what = l.source === 'count' ? t('fin.ms.lot.count') : who ? t('fin.ms.lot.bill', { name: who }) : t('fin.ms.lot.billNoName');
      return `<div class="na-row fin-lot" data-fin-lot="${esc(l.id)}"><div><b><bdi>${esc(what)}</bdi></b>${i === 0 ? ` <span class="na-tag blue" data-fin-next>${esc(t('fin.ms.lot.next'))}</span>` : ''}<small>${esc([dayText(l.date), t('fin.ms.lot.left', { left: qtyNum(l.left), qty: qtyText(l.qty, m.unit) })].join(SEP()))}</small></div><b class="fin-amt" data-fin-lotprice>${esc(perUnit(l.unitCost, m.unit))}</b></div>`;
    }).join('');
    return `<section class="na-card" data-fin-lots><h3>${esc(t('fin.ms.lots'))}</h3>${rows ? `<div class="na-list fin-lots">${rows}</div>` : `<p class="muted fin-allpaid">${esc(t('fin.ms.noLots'))}</p>`}</section>`;
  }
  function historyCard(m, pay) {
    const all = matHistory(m.id, S.mat);
    const rows = all.slice(0, HISTORY_MAX).map((h) => {
      let text;
      let tg = '';
      if (h.kind === 'use') text = h.orderNo ? t('fin.ms.h.use', { no: orderRef(h.orderNo) }) : t('fin.ms.h.useNoNo');
      else if (h.kind === 'waste') text = t('fin.ms.h.waste');
      else if (h.kind === 'return') text = t('fin.ms.h.return');
      else if (h.kind === 'count') { text = t('fin.ms.h.count', { qty: qtyText(h.counted, m.unit) }); tg = diffTag(stockDiff(h.counted, round3(h.counted - h.qty)), m.unit); }
      else { const who = supName(h.partyId); text = who ? t('fin.ms.lot.bill', { name: who }) : t('fin.ms.lot.billNoName'); }
      if (h.owed > 1e-9) tg = `<span class="na-tag amber" data-fin-owedtag>${esc(t('fin.ms.h.owed', { qty: qtyText(h.owed, m.unit) }))}</span>`;
      // (A cancelled bill's lot: what came in left again with the cancel, so its quantity is crossed out.)
      if (h.cancelled) tg = `<span class="na-tag red" data-fin-voidtag>${esc(t('fin.ms.h.cancelled'))}</span>`;
      const money1 = !pay ? '' : h.kind === 'bill' ? (h.unitCost != null ? t('fin.ms.h.price', { price: perUnit(h.unitCost, m.unit) }) : '') : h.cost != null && h.cost > 0.004 ? t('fin.ms.h.cost', { amount: money(h.cost) }) : '';
      const small = [whenText({ date: h.date, at: h.at }), byName(h.by), moveNote(h), money1].filter(Boolean).join(SEP());
      const dir = h.kind === 'count' ? 'count' : h.qty > 0 ? 'in' : 'out';
      const cls = h.cancelled ? 'fin-void-amt' : h.qty > 1e-9 ? 'fin-in-amt' : h.qty < -1e-9 ? 'fin-out-amt' : '';
      // (Management opens a waste or a count to take it back; what an order used or a bill brought is not undone here.)
      const tap = isMgmt() && (h.kind === 'waste' || h.kind === 'count');
      const el = tap ? 'button' : 'div';
      return `<${el}${tap ? ` type="button" data-fin="h-undo" data-kind="${esc(h.kind)}" data-id="${esc(h.id)}"` : ''} class="na-row fin-move fin-hist${tap ? ' fin-tap' : ''}" data-fin-hist="${esc(h.kind)}"${h.cancelled ? ' data-fin-void' : ''}><span class="fin-dir ${dir}">${I(dir === 'in' ? 'down' : dir === 'out' ? 'up' : 'check')}</span>
        <span class="fin-move-main"><b>${esc(text)}</b>${tg ? ` ${tg}` : ''}<small>${esc(small)}</small></span>
        <b class="fin-amt ${cls}" data-fin-hqty>${h.cancelled ? `<s>${esc(signed(h.qty))}</s>` : esc(signed(h.qty))}</b></${el}>`;
    }).join('');
    return `<section class="na-card" data-fin-history><h3>${esc(t('fin.ms.history'))}</h3>${rows ? `<div class="na-list fin-moves">${rows}</div>` : `<p class="muted fin-allpaid">${esc(t('fin.ms.noHistory'))}</p>`}</section>`;
  }
  function sheetHtml(m) {
    const pay = can('payables');
    const st = matState(m);
    const owed = owedOf(m.id, S.mat.moves);
    const users = usedBy(m.id);
    const dl = (rows) => `<dl class="fin-dl">${rows.filter(Boolean).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
    const facts = dl([
      [t('fin.ms.d.unit'), esc(unitName(m.unit))],
      [t('fin.ms.d.low'), m.lowAt != null ? `${esc(qtyText(m.lowAt, m.unit))} <span class="muted small">(${esc(t('fin.ms.d.lowNote'))})</span>` : esc(t('fin.ms.d.noLow'))],
      users.length ? [t('fin.ms.d.usedBy'), `<bdi>${esc(users.join(SEP()))}</bdi>`] : null,
      m.note ? [t('fin.ms.d.note'), `<bdi>${esc(m.note)}</bdi>`] : null,
    ]);
    const acts = `${m.archived ? '' : `<button type="button" class="btn btn-primary" data-fin="m-count">${I('check')}${esc(t('fin.mt.count'))}</button><button type="button" class="btn" data-fin="m-waste">${esc(t('fin.mt.waste'))}</button>`}${pay ? `${m.archived ? '' : `<button type="button" class="btn" data-fin="m-bill">${I('file')}${esc(t('fin.ms.bill'))}</button>`}<button type="button" class="btn" data-fin="m-edit">${esc(t('fin.ms.edit'))}</button>` : ''}`;
    return `<header class="fin-sheet-head"><div class="fin-sheet-h"><h2 id="fin-sheet-h"><bdi>${esc(m.name)}</bdi></h2> <span class="na-tag${st === 'neg' ? ' red' : ''}" data-fin-sheet-stock>${esc(qtyText(m.stock, m.unit))}</span> ${matTags(m)}</div>
        <button type="button" class="btn btn-sm fin-x" data-fin="m-close" aria-label="${esc(t('fin.close'))}" title="${esc(t('fin.close'))}">${I('x')}</button></header>
      <div class="fin-sheet-body">
        ${owed > 1e-9 ? `<p class="na-note warn" data-fin-owed>${esc(t(pay ? 'fin.ms.owed' : 'fin.ms.owedOps', { qty: qtyText(owed, m.unit) }))}</p>` : ''}
        <section class="na-card" data-fin-facts>${facts}</section>
        ${pay ? suppliersCard(m) + lotsCard(m) : ''}
        ${historyCard(m, pay)}
      </div>
      ${acts ? `<div class="fin-sheet-acts">${acts}</div>` : ''}`;
  }
  function drawSheet() {
    if (!sheet) return;
    const m = matById(S.matOpen);
    if (!m) { closeSheet(false); return; }
    const body = sheet.querySelector('.fin-sheet-body');
    const top = body ? body.scrollTop : 0;
    sheet.innerHTML = sheetHtml(m);
    const nb = sheet.querySelector('.fin-sheet-body');
    if (nb) nb.scrollTop = top;
  }
  function openSheet(id) {
    if (!matById(id)) return;
    closeSheet(false);
    S.matOpen = id;
    const dlg = document.createElement('dialog');
    dlg.className = 'fin-dlg fin-sheet';
    dlg.setAttribute('aria-labelledby', 'fin-sheet-h');
    document.body.appendChild(dlg);
    sheet = dlg;
    dialogs++;
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(); });
    dlg.addEventListener('click', caught(onSheetClick));
    drawSheet();
    dlg.showModal();
    const x = dlg.querySelector('[data-fin="m-close"]');
    if (x) x.focus();
  }
  function closeSheet(refocus = true) {
    if (!sheet) return;
    const dlg = sheet;
    const id = S.matOpen;
    sheet = null;
    S.matOpen = null;
    dialogs = Math.max(0, dialogs - 1);
    try { dlg.close(); } catch (e) { /* closed */ }
    dlg.remove();
    const back = refocus && id && matRoot() && matRoot().querySelector(`[data-fin-mat="${CSS.escape(id)}"] .fin-name`);
    if (back) back.focus();
  }

  // ---------- Drawing and reading the tab ----------
  const sigMat = () => JSON.stringify([P().lang, S.mat, S.matErr, S.matChip, can('payables')]);
  function renderMat() {
    const box = matRoot();
    if (!box) return;
    if (!can('stock')) { box.innerHTML = ''; closeSheet(false); return; }
    box.innerHTML = matHtml();
    drawn.mat = sigMat();
    drawSheet();
  }
  async function loadMat() {
    try {
      S.mat = await o.api('/api/admin/materials');
      S.matErr = '';
    } catch (e) {
      if (e.status === 401 || e.ownerOnly) throw e;
      S.matErr = e.message || t('fin.loadFailed');
    }
  }
  async function matChanged() {
    await loadMat();
    renderMat();
  }

  // ---------- Counts and waste (Operations and Finance) ----------
  /** A count: the quantity really found. A shortage is taken as waste (oldest lot first); anything over comes in. */
  async function stockCountDialog(materialId) {
    const live = liveMats();
    if (!live.length) return;
    const first = live.some((m) => m.id === materialId) ? materialId : live.length === 1 ? live[0].id : '';
    const r = await modal({
      title: t('fin.mc.title'),
      note: t('fin.mc.note'),
      fields: [
        { key: 'materialId', label: t('fin.mc.material'), type: 'select', value: first, options: matOptions(live, !first) },
        { key: 'counted', label: t('fin.mc.counted'), type: 'qty' },
        { key: 'note', label: t('fin.pay.note'), type: 'textarea', maxlength: 200 },
      ],
      focus: first ? 'counted' : '',
      ok: t('fin.mc.save'),
      live: (v) => {
        const m = live.find((x) => x.id === v.materialId);
        if (!m) return {};
        const book = `<p class="muted small fin-after" data-fin-book>${esc(t('fin.mc.book', { qty: qtyText(m.stock, m.unit) }))}</p>`;
        const n = qtyOf(v.counted, { min: 0 });
        if (n === undefined) return { html: book };
        return { html: `${book}<p class="fin-after" data-fin-diff>${diffTag(stockDiff(n, m.stock), m.unit)}</p>` };
      },
      submit: async (v) => {
        if (!v.materialId) return { error: t('fin.mc.e.material'), field: 'materialId' };
        const n = qtyOf(v.counted, { min: 0 });
        if (n === undefined) return { error: t('fin.mc.e.qty'), field: 'counted' };
        const note = String(v.note || '').trim();
        await send('/api/admin/stock/count', 'POST', { materialId: v.materialId, counted: n, ...(note ? { note } : {}) });
        return 'saved';
      },
    });
    // (The numbers redrawn first, then "saved": what is said is what is on the screen.)
    if (r) await matChanged();
    if (r === 'saved') toast(t('fin.mc.saved'));
  }
  /** Waste: spoiled, broken or used for a test print; it comes out of stock (below zero is fine: never a block). */
  async function wasteDialog(materialId) {
    const live = liveMats();
    if (!live.length) return;
    const first = live.some((m) => m.id === materialId) ? materialId : live.length === 1 ? live[0].id : '';
    const r = await modal({
      title: t('fin.mw.title'),
      note: t('fin.mw.note'),
      fields: [
        { key: 'materialId', label: t('fin.mc.material'), type: 'select', value: first, options: matOptions(live, !first) },
        { key: 'qty', label: t('fin.mw.qty'), type: 'qty' },
        { key: 'note', label: t('fin.mw.why'), type: 'textarea', maxlength: 200, placeholder: t('fin.mw.whyPh') },
      ],
      focus: first ? 'qty' : '',
      ok: t('fin.mw.save'),
      live: (v) => {
        const m = live.find((x) => x.id === v.materialId);
        const n = qtyOf(v.qty);
        if (!m || n === undefined) return {};
        const after = round3(m.stock - n);
        return { html: `<p class="muted small fin-after" data-fin-wafter>${esc(t('fin.mw.after', { qty: qtyText(after, m.unit) }))}</p>${after < -1e-9 ? `<p class="na-note warn" data-fin-wneg>${esc(t('fin.mw.neg'))}</p>` : ''}` };
      },
      submit: async (v) => {
        if (!v.materialId) return { error: t('fin.mc.e.material'), field: 'materialId' };
        const n = qtyOf(v.qty);
        if (n === undefined) return { error: t('fin.mw.e.qty'), field: 'qty' };
        const note = String(v.note || '').trim();
        await send('/api/admin/stock/waste', 'POST', { materialId: v.materialId, qty: n, ...(note ? { note } : {}) });
        return 'saved';
      },
    });
    if (r) await matChanged();
    if (r === 'saved') toast(t('fin.mw.saved'));
  }

  // ---------- A material's details and prices; a product's recipe (Finance and Management) ----------
  async function materialDialog(m) {
    const d = S.mat;
    if (!d || !can('payables')) return;
    const parties = d.suppliers || [];
    const named = (kind) => parties.filter((p) => p.kind === kind).sort((a, b) => String(a.name).localeCompare(String(b.name))).map((p) => ({ v: p.id, label: p.name }));
    const partyOpts = (own) => {
      const opts = [{ v: '', label: t('fin.b.pick') }];
      const sup = named('supplier');
      const house = named('house');
      if (sup.length) opts.push({ group: t('fin.b.groupSup'), options: sup });
      if (house.length) opts.push({ group: t('fin.b.groupHouse'), options: house });
      // (A supplier archived since: still the row's own.)
      if (own && !parties.some((p) => p.id === own)) opts.push({ v: own, label: t('fin.md.unlisted') });
      return opts;
    };
    let n = 0;
    const supRow = (s) => {
      const i = n++;
      const del = esc(t('fin.md.delSup', { n: P().num(i + 1) }));
      return `<div class="fin-sup-row" data-row="${i}">${fieldHtml({ key: `sup-${i}`, label: t('fin.md.supplier'), type: 'select', value: s ? s.partyId : '', options: partyOpts(s && s.partyId) })}${fieldHtml({ key: `price-${i}`, label: t('fin.md.price'), type: 'amount', value: s ? String(s.price) : '' })}<button type="button" class="btn btn-sm fin-row-del" data-fin-delrow aria-label="${del}" title="${del}">${I('x')}</button></div>`;
    };
    // (W-95: the kind, chosen when the item is added (a new one starts as a production supply); an item saved before the
    // kinds picks one here; a sorted item's kind is changed in the warehouse's «الأصناف», said under its name.)
    const sorted = Boolean(m && (KINDS.includes(m.kind) || (m.kind === 'ready' && m.returned)));
    const read = (v, dlg) => ({
      name: v.name, kind: sorted ? '' : v.kind, unit: v.unit, lowAt: v.lowAt, note: v.note, archived: v.archived === true, gift: v.gift === true,
      suppliers: [...dlg.querySelectorAll('.fin-sup-row')].map((row) => ({ partyId: v[`sup-${row.dataset.row}`] || '', price: v[`price-${row.dataset.row}`] || '' })),
    });
    const kindField = sorted ? `<p class="muted small fin-dlg-hint" data-fin-kind>${esc(t('fin.md.kindSet', { kind: t(`wh.kind.${m.kind}`) }))}</p>`
      : `${fieldHtml({ key: 'kind', label: t('fin.md.kind'), type: 'select', value: m ? '' : 'supply', options: [...(m ? [{ v: '', label: t('fin.md.kindPick') }] : []), ...KINDS.map((k) => ({ v: k, label: t(`wh.kind.${k}`) }))] })}
      <p class="muted small fin-dlg-hint">${esc(t('fin.md.kindHint'))}</p>`;
    const body = `${fieldHtml({ key: 'name', label: t('fin.md.name'), value: m ? m.name : '', maxlength: 80, placeholder: t('fin.md.namePh') })}
      ${kindField}
      ${fieldHtml({ row: [{ key: 'unit', label: t('fin.md.unit'), type: 'select', value: m ? m.unit : 'piece', options: UNITS.map((u) => ({ v: u, label: unitName(u) })) }, { key: 'lowAt', label: t('fin.md.low'), type: 'qty', value: m && m.lowAt != null ? String(m.lowAt) : '' }] })}
      <p class="muted small fin-dlg-hint">${esc(t('fin.md.lowHint'))}</p>
      ${fieldHtml({ key: 'gift', label: t('fin.md.gift'), type: 'check', value: Boolean(m && m.gift) })}
      <p class="muted small fin-dlg-hint" data-fin-gifthint>${esc(t('fin.md.giftHint'))}</p>
      <fieldset class="fin-sups-in"><legend>${esc(t('fin.md.suppliers'))}</legend>${parties.length ? '' : `<p class="na-note warn" data-fin-noparties>${esc(t('fin.md.noParties'))}</p>`}
        <div data-rows>${(m && m.suppliers && m.suppliers.length ? m.suppliers : [null]).map(supRow).join('')}</div>
        <button type="button" class="btn btn-sm fin-add" data-fin-addrow>${I('plus')}${esc(t('fin.md.addSup'))}</button></fieldset>
      ${fieldHtml({ key: 'note', label: t('fin.md.note'), type: 'textarea', maxlength: 200, value: (m && m.note) || '' })}
      ${m ? fieldHtml({ key: 'archived', label: t('fin.md.archived'), type: 'check', value: Boolean(m.archived) }) : ''}`;
    const r = await modal({
      title: m ? t('fin.md.titleEdit', { name: m.name }) : t('fin.md.titleNew'),
      body,
      wide: true,
      ok: t('fin.md.save'),
      onClick: (ev, x) => {
        const rows = x.form.querySelector('[data-rows]');
        if (ev.target.closest('[data-fin-addrow]')) {
          rows.insertAdjacentHTML('beforeend', supRow(null));
          const sel = rows.querySelector('.fin-sup-row:last-child select');
          if (sel) sel.focus();
          x.refresh();
          return;
        }
        const del = ev.target.closest('[data-fin-delrow]');
        if (!del) return;
        del.closest('.fin-sup-row').remove();
        if (!rows.querySelector('.fin-sup-row')) rows.insertAdjacentHTML('beforeend', supRow(null));
        x.refresh();
      },
      live: (v, dlg) => {
        const listed = read(v, dlg).suppliers.map((s) => ({ partyId: s.partyId, price: amountOf(String(s.price).trim(), { min: 0 }) })).filter((s) => s.partyId && s.price !== undefined);
        const pr = priceRange({ suppliers: listed });
        return { html: pr ? `<p class="muted small fin-after" data-fin-range>${esc(t('fin.md.range', { price: perUnit(pr.high, v.unit) }))}</p>` : '' };
      },
      submit: async (v, dlg) => {
        const c = checkMaterial(read(v, dlg), { isNew: !m });
        if (c.error) return { error: t(c.error, c.n ? { n: P().num(c.n) } : undefined), field: rowField(c.field, [...dlg.querySelectorAll('.fin-sup-row')]) };
        const saved = m ? await send(`/api/admin/materials/${encodeURIComponent(m.id)}`, 'PUT', c.body) : await send('/api/admin/materials', 'POST', c.body);
        return { saved };
      },
    });
    // (The list redrawn first, then "saved": what is said is what is on the screen.)
    if (r && r.saved) { await matChanged(); toast(t('fin.md.saved')); }
  }
  /**
   * What one piece of a product uses: its blanks only (the blank mug, the blank T-shirt), one set per piece (owner, 29
   * Nov; W-95, 3 Dec 2026: production supplies go to a printer or workshop by name from the warehouse). Saving sends the
   * whole recipe.
   */
  async function recipeDialog(productId) {
    const d = S.mat;
    if (!d || !can('payables')) return;
    const mats = d.materials || [];
    // (W-95: a recipe takes blanks only.)
    const live = recipeChoices(mats, d.recipes);
    // (ni: an old line per printed side is left out, so saving removes it: it was never used. §3.3 point 2.)
    const cur = productId ? ((d.recipes || {})[productId] || []).filter((x) => x.per !== 'side') : [];
    const matOpts = (own) => {
      const opts = matOptions(live, true);
      const m = own && mats.find((x) => x.id === own);
      if (m && m.archived) opts.push({ v: m.id, label: `${m.name} (${t('fin.mt.archived')})` });
      return opts;
    };
    let n = 0;
    const row = (x) => {
      const i = n++;
      const del = esc(t('fin.rc.del', { n: P().num(i + 1) }));
      return `<div class="fin-rc-row" data-row="${i}">${fieldHtml({ key: `mat-${i}`, label: t('fin.rc.material'), type: 'select', value: x ? x.materialId : '', options: matOpts(x && x.materialId) })}${fieldHtml({ key: `qty-${i}`, label: t('fin.rc.qty'), type: 'qty', value: x ? String(x.qty) : '1' })}<input type="hidden" name="per-${i}" value="piece"><button type="button" class="btn btn-sm fin-row-del" data-fin-delrow aria-label="${del}" title="${del}">${I('x')}</button></div>`;
    };
    const read = (v, dlg) => [...dlg.querySelectorAll('.fin-rc-row')].map((el) => ({ materialId: v[`mat-${el.dataset.row}`] || '', qty: v[`qty-${el.dataset.row}`], per: v[`per-${el.dataset.row}`] }));
    const products = (d.products || []).filter((p) => !((d.recipes || {})[p.id] || []).length).map((p) => ({ v: p.id, label: P().tr(p.name) })).sort((a, b) => a.label.localeCompare(b.label));
    const r = await modal({
      title: productId ? t('fin.rc.titleEdit', { product: prodName(productId) }) : t('fin.rc.titleNew'),
      note: t('fin.rc.blanksNote'),
      wide: true,
      body: `${productId ? '' : fieldHtml({ key: 'productId', label: t('fin.rc.product'), type: 'select', value: '', options: [{ v: '', label: t('fin.b.pick') }, ...products] })}
        <div class="fin-rc-rows" data-rows>${(cur.length ? cur : [null]).map(row).join('')}</div>
        <button type="button" class="btn btn-sm fin-add" data-fin-addrow>${I('plus')}${esc(t('fin.rc.add'))}</button>`,
      ok: t('fin.rc.save'),
      onClick: (ev, x) => {
        const rows = x.form.querySelector('[data-rows]');
        if (ev.target.closest('[data-fin-addrow]')) {
          rows.insertAdjacentHTML('beforeend', row(null));
          const sel = rows.querySelector('.fin-rc-row:last-child select');
          if (sel) sel.focus();
          x.refresh();
          return;
        }
        const del = ev.target.closest('[data-fin-delrow]');
        if (!del) return;
        del.closest('.fin-rc-row').remove();
        if (!rows.querySelector('.fin-rc-row')) rows.insertAdjacentHTML('beforeend', row(null));
        x.refresh();
      },
      live: (v, dlg) => {
        const ok = read(v, dlg).map((x) => ({ materialId: x.materialId, qty: qtyOf(x.qty, { min: 0.001, max: 1e5 }), per: x.per })).filter((x) => x.materialId && x.qty !== undefined);
        if (!ok.length) return { html: productId ? `<p class="muted small fin-after" data-fin-rcempty>${esc(t('fin.rc.empty'))}</p>` : '' };
        const one = recipeSums(ok, mats, d.lots).total;
        return { html: `<p class="fin-after" data-fin-rctoday><b>${esc(t('fin.rc.today', { amount: money(one) }))}</b></p>` };
      },
      submit: async (v, dlg) => {
        const pid = productId || v.productId;
        if (!pid) return { error: t('fin.rc.e.product'), field: 'productId' };
        const els = [...dlg.querySelectorAll('.fin-rc-row')];
        const c = checkRecipe(read(v, dlg), mats);
        if (c.error) return { error: t(c.error, c.n ? { n: P().num(c.n) } : undefined), field: rowField(c.field, els) };
        if (!productId && !c.recipe.length) return { error: t('fin.rc.e.none'), field: rowField('mat-0', els) };
        await send(`/api/admin/recipes/${encodeURIComponent(pid)}`, 'PUT', { recipe: c.recipe });
        return { pid };
      },
    });
    if (r && r.pid) { await matChanged(); toast(t('fin.rc.saved', { product: prodName(r.pid) })); }
  }
  /** «فاتورة شراء» from a material: the bill form (in «الموردين والمطابع») with the material on its first line. */
  async function billForMaterial(id) {
    const m = matById(id);
    if (!m || !can('payables')) return;
    // (The suppliers' list read afresh: it carries the materials a bill's line can name, this one included.)
    await loadList();
    closeSheet(false);
    // (The supplier who lists it, when only one does; else chosen on the bill.)
    const only = (m.suppliers || []).length === 1 ? m.suppliers[0].partyId : '';
    S.view = 'list';
    startBill(only);
    S.billBack = 'materials';
    const line = { ...newLine(), materialId: id, text: m.name, unit: unitWord(m.unit), unitAuto: true };
    const p = listedPrice(billMaterial(id) || m, S.bill.partyId);
    if (p != null) Object.assign(line, { price: String(p), priceAuto: true });
    S.bill.lines = [line];
    if (o.go) await o.go({ tab: 'parties' });
    const q = root() && root().querySelector('[data-fin-bill] [data-l="qty"][data-i="0"]');
    if (q) q.focus();
  }
  // wh: «سجّل الفاتورة» on a warehouse receipt note waiting for its bill («المخزن» → «استلام», #219): the bill form with
  // the note's supplier, its stock items (the pieces with no bill yet, at the receipt price; one line per item and
  // price) and the note itself, so the bill is matched to it when saved (POST /api/admin/bills takes receiptId).
  async function billForNote(n) {
    if (!n || !n.id || !n.partyId || !can('payables')) return;
    if (S.view === 'bill' && billTyped(S.bill) && (await modal({ title: t('fin.b.leave'), note: t('fin.b.leaveNote'), ok: t('fin.b.leaveOk'), danger: true, submit: async () => 'leave' })) !== 'leave') return;
    await loadList();
    S.view = 'list';
    startBill(n.partyId);
    const lines = [];
    for (const l of n.lines || []) {
      const m = billMaterial(l.materialId);
      const qty = Number(l.qty);
      if (!m || !(qty > 0)) continue;
      const price = l.price != null && Number.isFinite(Number(l.price)) ? String(l.price) : '';
      const same = lines.find((x) => x.materialId === m.id && x.price === price);
      if (same) { same.qty = String(Math.round((Number(same.qty) + qty) * 1000) / 1000); continue; }
      lines.push({ ...newLine(), materialId: m.id, text: m.name, qty: String(qty), unit: unitWord(m.unit), unitAuto: true, price, ...(price ? { priceAuto: true } : {}) });
    }
    if (lines.length) S.bill.lines = lines;
    Object.assign(S.bill, { receiptId: n.id, receiptParty: n.partyId });
    if (o.go) await o.go({ tab: 'parties' });
    const no = root() && root().querySelector('[data-fin-bill] [data-b="no"]');
    if (no) no.focus();
  }
  async function onMatClick(e) {
    const chip = e.target.closest('[data-fin-mchip]');
    if (chip) {
      S.matChip = chip.dataset.finMchip;
      matRoot().querySelector('[data-fin-mchips]').innerHTML = matChipsHtml();
      matRoot().querySelector('[data-fin-mrows]').innerHTML = matRowsHtml();
      return;
    }
    const b = e.target.closest('[data-fin]');
    if (!b || !S.mat) return;
    const act = b.dataset.fin;
    const id = b.dataset.id || '';
    if (act === 'm-open') return openSheet(id);
    if (act === 'm-count') return stockCountDialog(id);
    if (act === 'm-waste') return wasteDialog(id);
    if (act === 'm-new') return materialDialog(null);
    if (act === 'r-new') return recipeDialog(null);
    if (act === 'r-edit') return recipeDialog(id);
  }
  async function onSheetClick(e) {
    const b = e.target.closest('[data-fin]');
    if (!b || !sheet) return;
    const id = S.matOpen;
    const act = b.dataset.fin;
    if (act === 'm-close') return closeSheet();
    if (act === 'm-count') return stockCountDialog(id);
    if (act === 'm-waste') return wasteDialog(id);
    if (act === 'm-edit') return materialDialog(matById(id));
    if (act === 'm-bill') return billForMaterial(id);
    if (act === 'h-undo') return historyUndo(id, b.dataset.kind, b.dataset.id);
  }
  /** A waste or a count opened by Management from a material's movements: what it was, and its take-back. */
  async function historyUndo(materialId, kind, id) {
    const m = matById(materialId);
    const h = m && matHistory(m.id, S.mat).find((x) => x.kind === kind && x.id === id);
    if (!h || !isMgmt()) return;
    const waste = kind === 'waste';
    await takeBack({
      title: waste ? t('fin.ms.h.waste') : t('fin.ms.h.count', { qty: qtyText(h.counted, m.unit) }),
      body: dlHtml([[t('fin.mc.material'), `<bdi>${esc(m.name)}</bdi>`], [t('fin.mw.qty'), esc(signed(h.qty))], [t('fin.bd.date'), esc(whenText({ date: h.date, at: h.at }))], h.by ? [t('fin.wd.by'), `<bdi>${esc(byName(h.by))}</bdi>`] : null, h.note ? [t('fin.b.note'), `<bdi>${esc(moveNote(h))}</bdi>`] : null]),
      btn: t(waste ? 'fin.wd.undo' : 'fin.cd.undo'), ask: t(waste ? 'fin.wd.ask' : 'fin.cd.ask'), note: t(waste ? 'fin.wd.askNote' : 'fin.cd.askNote'),
      url: `/api/admin/stock/${waste ? 'waste' : 'counts'}/${encodeURIComponent(id)}`, redraw: matChanged, done: t(waste ? 'fin.wd.undone' : 'fin.cd.undone'),
    });
  }

  // ==================== Wiring ====================
  async function onPartiesClick(e) {
    const lim = e.target.closest('[data-fin-limtoggle]');
    if (lim) return limitToggle(lim);
    const sug = e.target.closest('[data-fin-sugpick]');
    if (sug) return pickSug(Number(sug.dataset.i), sug.dataset.finSugpick);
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
    if (act === 'fprice-new') return finishPriceDialog(null); // (#340 F3, part d)
    if (act === 'fprice') return finishPriceDialog(b.dataset.key);
    if (act === 'fprice-group') { S.fpGroup = b.dataset.key; return renderParties(); }
    if (act === 'price') return priceDialog(b.dataset.key);
    if (act === 'job') return jobDialog(id);
    if (act === 'hinv-new') return hinvNew();
    if (act === 'hinv-corrected') return hinvCorrected(id);
    if (act === 'jobs-more') {
      S.jobsShown += JOBS_PAGE;
      // (The fold «رجع منهم» stays open: the button would close what it just showed. #292 24a.)
      S.folds.back = true;
      renderParties();
      // (The first of the jobs just shown, for the keyboard.)
      const next = root().querySelectorAll('[data-fin-fold="back"] .fin-jrow')[S.jobsShown - JOBS_PAGE];
      if (next) next.focus();
      return;
    }
    // (#292: «حددها», the days to pay not set: today's «عدّل البيانات» window, the cursor in «أيام الآجل».)
    if (act === 'terms-set') return editParty('termsDays');
    // (#292: the board «عند المطابع والورش», brought to this printer's or workshop's jobs when it has some there.)
    if (act === 'board') return openBoard(S.account && S.account.party);
    if (act === 'houses') { if (o.go) await o.go({ tab: 'houses' }); return; }
    if (act === 'print' || act === 'wa') return share(act);
    if (act === 'period-show') return customPeriod();
    if (act === 'limit') {
      if ((await limitDialog()) === 'saved') { await afterChange(); toast(t('fin.lim.saved')); }
      return;
    }
    if (act === 'bill-new') {
      if (!S.parties) await loadList().catch(() => {});
      // (The account still loading: its supplier all the same.)
      startBill(id || (S.view === 'account' ? (S.account ? S.account.party.id : S.partyId || '') : ''));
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
      if (back === 'materials') return leaveBillFor('materials');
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
    const lim = e.target.closest('[data-fin-limtoggle]');
    if (lim) return limitToggle(lim);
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
    if (act === 'move') return moveDialog(b.dataset.id);
    if (act === 'count') return countDialog(b.dataset.place || (placeChip(S.cashChip) ? S.cashChip : ''));
    if (act === 'more') { S.cashLimit += 300; return cashChanged(); }
    if (act === 'limit') { if ((await limitDialog()) === 'saved') { await cashChanged(); toast(t('fin.lim.saved')); } }
  }
  const caught = (fn) => (e) => Promise.resolve(fn(e)).catch((err) => { if (err && err.status !== 401) toast(err.message || String(err), 'error'); });

  function init(opts) {
    o = opts || {};
    if (typeof window !== 'undefined' && window.AdminBillReader) window.AdminBillReader.init(readerSide);
    const pr = root();
    const cr = cashRoot();
    if (pr) {
      pr.addEventListener('click', caught(onPartiesClick));
      // (#292: a printer's or workshop's folds stay as left, opened or closed by hand, when the page is drawn again.)
      pr.addEventListener('toggle', (e) => {
        const d = e.target;
        if (d && d.matches && d.matches('details[data-fin-fold]') && d.isConnected) S.folds[d.dataset.finFold] = d.open;
      }, true);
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
        if (e.key === 'Enter' && e.target.matches('[data-fin-from], [data-fin-to]')) { e.preventDefault(); caught(customPeriod)(); return; }
        onItemKey(e);
      });
      // «الصنف»'s suggestions (#75): shown while its box has the cursor; a tap on one keeps the cursor there until chosen.
      pr.addEventListener('mousedown', (e) => { if (e.target.closest('[data-fin-sugpick]')) e.preventDefault(); });
      pr.addEventListener('focusin', (e) => {
        if (S.view === 'bill' && e.target.matches('[data-fin-bill] [data-l="text"]') && String(e.target.value).trim()) drawSug(Number(e.target.dataset.i));
      });
      pr.addEventListener('focusout', (e) => {
        if (!e.target.matches('[data-fin-bill] [data-l="text"]')) return;
        const el = e.target;
        // (That same box only: one gone from the page, a bill saved or closed, must not hide the next bill's line.)
        setTimeout(() => { if (el.isConnected && document.activeElement !== el) hideSug(Number(el.dataset.i)); }, 150);
      });
    }
    if (cr) cr.addEventListener('click', caught(onCashClick));
    const mr = matRoot();
    if (mr) {
      mr.addEventListener('click', caught(onMatClick));
      mr.addEventListener('input', (e) => {
        if (!e.target.matches('[data-fin-mq]')) return;
        S.matQ = e.target.value;
        mr.querySelector('[data-fin-mrows]').innerHTML = matRowsHtml();
      });
    }
    // The menu's «الموردين والمطابع» (or a Today card) pressed while an account or a bill is open: back to the list
    // (before admin.js shows it), with the card's chip («متأخر», «شغل من غير سعر»). A bill with something typed is not
    // thrown away silently: the click is held and the person asked first.
    document.addEventListener('click', (e) => {
      const m = e.target.closest && e.target.closest('[data-tab="parties"], [data-go="parties"]');
      if (!m || (root() && root().contains(m))) return;
      const chip = CHIPS.includes(m.dataset.goChip) ? m.dataset.goChip : '';
      if (S.view === 'bill' && billTyped(S.bill)) {
        e.preventDefault();
        e.stopPropagation();
        caught(leaveBill)(chip);
        return;
      }
      toList(chip);
    }, true);
    // Today's «خامات قربت تخلص» card: the materials list on «قرّبت تخلص».
    document.addEventListener('click', (e) => {
      const m = e.target.closest && e.target.closest('[data-go="materials"][data-go-chip]');
      if (!m || !MAT_CHIPS.includes(m.dataset.goChip)) return;
      Object.assign(S, { matChip: m.dataset.goChip, matQ: '' });
    }, true);
  }
  /**
   * The suppliers' list shown next (with a chip from a Today card: its search cleared, so the chip shows everything).
   * «شغل من غير سعر» with only one such house opens that house's account instead (show() does it once the list is read).
   */
  function toList(chip) {
    if (chip) Object.assign(S, { chip, q: '', oneUnpriced: chip === 'unpriced' });
    if (S.view === 'list') return;
    Object.assign(S, { view: 'list', partyId: null, account: null, bill: null, billErr: null, err: '' });
  }
  /** Leave a half-typed bill? Yes: the list. No: the bill stays, and is shown if another screen was open. */
  async function leaveBill(chip) {
    const here = Boolean(root() && !root().hidden);
    const r = await modal({ title: t('fin.b.leave'), note: t('fin.b.leaveNote'), ok: t('fin.b.leaveOk'), danger: true, submit: async () => 'leave' });
    if (r === 'leave') toList(chip);
    else if (here) return;
    if (o.go) await o.go({ tab: 'parties' });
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
    if (tab === 'materials') {
      if (!can('stock')) return renderMat();
      // (A dialog or the material beside the list open, the search being typed in: the refresh leaves it as it is.)
      if (auto && (dialogs || typingIn(matRoot()))) return;
      await loadMat();
      if (auto && sigMat() === drawn.mat) return;
      return renderMat();
    }
    if (!can('payables')) return renderParties();
    // (A form being filled in, a dialog open, a box being typed in: the refresh leaves the page as it is.)
    if (auto && (dialogs || hsheet || S.view === 'bill' || typingIn(root()))) return;
    if (S.view === 'bill') {
      if (!S.parties) await load();
      return renderParties();
    }
    if (S.view === 'account' && !S.period.from) S.period = { key: '90', ...periodOf('90', today()) };
    await load();
    if (S.oneUnpriced && !auto) {
      S.oneUnpriced = false;
      const only = S.view === 'list' && S.parties ? filterParties(S.parties.parties, { chip: 'unpriced' }) : [];
      if (only.length === 1) return openAccount(only[0].id);
    }
    if (auto && sigParties() === drawn.parties) return;
    renderParties();
  }
  return {
    init,
    show,
    onLang(tab) {
      if (tab === 'cash') { if (S.cash || S.cashErr) renderCash(); return; }
      if (tab === 'materials') { if (S.mat || S.matErr) renderMat(); return; }
      if (S.parties || S.account || S.err) renderParties();
    },
    reset() {
      hsheet = null;
      Object.assign(S, { hinv: null, parties: null, err: '', view: 'list', partyId: null, account: null, period: { key: '90', from: '', to: '' }, custom: false, q: '', chip: 'all', bill: null, billBack: 'list', billErr: null, saving: false, cash: null, cashErr: '', cashChip: 'all', cashLimit: 300, products: null, jobsShown: JOBS_PAGE, folds: {}, mat: null, matErr: '', matQ: '', matChip: 'all', matOpen: null, oneUnpriced: false, limitOpen: false });
      drawn.parties = '';
      drawn.cash = '';
      drawn.mat = '';
      document.querySelectorAll('dialog.fin-dlg').forEach((d) => { try { d.close(); } catch (e) { /* closed */ } d.remove(); });
      dialogs = 0;
      saving = null;
      loading.clear();
      sheet = null;
      if (typeof window !== 'undefined' && window.AdminBillReader) window.AdminBillReader.reset();
      if (root()) root().innerHTML = '';
      if (cashRoot()) cashRoot().innerHTML = '';
      if (matRoot()) matRoot().innerHTML = '';
      const dash = $('dash');
      if (dash) dash.classList.remove('fin-inner');
    },
    billForNote, // wh: «سجّل الفاتورة» from «المخزن» (#219)
    helpers,
  };
})();
