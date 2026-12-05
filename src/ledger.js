'use strict';

/**
 * «الدفاتر» The books (Management's approved plan, 1 Dec 2026, issue #142; docs/accounting/README.md).
 *
 * The pure part: no Express, no file system. The ledger is WORKED OUT from the shop's own records every time (orders,
 * payments, refunds, wallets, bills, payments to suppliers and to printers & workshops, returns, job charges, stock,
 * the cash book, expenses), with a stable id per source record, so:
 *   - the books always match the screens (an edited or voided record changes its entry on the next read);
 *   - every line opens down to its source record (`source: { type, id }`);
 *   - debits equal credits by construction (each rule writes balanced entries; test/acct-ledger.test.js checks every
 *     rule and a generated shop).
 * Only what has no other home is stored as an entry: the opening balances, a manual entry («قيد يدوي», Management),
 * and (stage 5) the year close. The worked-out books are cached by the store's file stamp (`build(db, { stamp })`).
 *
 * Guide: docs/accounting/how-it-works.md (sections 1, 5 and 6); the reasons: docs/accounting/decisions.md.
 *
 * Nobody types debit or credit: the rules are §4 of the plan. The points the plan left open were decided here
 * (decisions.md D-8 to D-19):
 *   - D-8: records dated before the books' start date make no entries; their effect is the opening balance. For the
 *     accounts the system keeps by itself (materials stock 1300, customers' advances 2300, wallets 2310, refunds due
 *     2320) the opening amount is worked out from those earlier records (shown greyed in «إعداد الدفاتر», as the
 *     picture shows the stock); everything else is typed.
 *   - D-9: the courier's cost is counted when an order ships (Dr 5300 / Cr 2500, as the plan says). An expense typed under
 *     «شحن» is then the courier being paid: it settles 2500 instead of counting the cost a second time (the owner's
 *     complaint of 29 Nov about the courier's invoice counted twice; today's «الأرباح والطلبات» does the same).
 *   - D-10: a capital deposit or a drawing from before `partnerId` existed is shared 50 / 50 between the partners.
 *   - D-11: a first count of a place («أول جرد») dated after the start date is a difference like any other count.
 */

const finance = require('./finance');
const mk = require('./material-kinds');

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const EPS = 0.004;
const dayOf = finance.dayOf;
const isDay = finance.isDay;
const L = (en, ar) => ({ en, ar });

// ---------- Partners (Management's decision 10: Ezzat and Sherif, 50 / 50) ----------
const PARTNERS = [
  { id: 'ezzat', name: L('Ezzat', 'عزت'), share: 0.5, capital: '3100', drawings: '3110' },
  { id: 'sherif', name: L('Sherif', 'شريف'), share: 0.5, capital: '3200', drawings: '3210' },
];
const partnerOf = (id) => PARTNERS.find((p) => p.id === id) || null;

// ---------- Chart of accounts (§3; codes fixed) ----------
const KINDS = ['asset', 'liability', 'equity', 'income', 'cost', 'expense'];
/** Debit-normal kinds: an asset, a cost, an expense (a minus account of the other kind is flagged `minus`). */
const DEBIT_KINDS = new Set(['asset', 'cost', 'expense']);
const FIXED = [
  { code: '1200', kind: 'asset', name: L('Cheques to collect', 'شيكات تحت التحصيل') },
  // (Blanks vs production supplies, Management 3 Dec 2026, #202 and D-73: 1300 «المخزون» is the GROUP of the four stock
  // kinds' accounts (src/material-kinds.js STOCK_ACCOUNT: 1310 blanks, 1330 production supplies, 1340 packaging, 1345 returned ready-made pieces);
  // its balance is theirs added up, plus any old line typed to 1300 by hand before the split (kept where it was typed).
  // Nothing new posts to it, and it can't be picked for a new entry.)
  { code: '1300', kind: 'asset', group: true, name: L('Stock', 'المخزون') },
  // (Owner's correction, 3 Dec 2026 evening: ready-made pieces exist only as RETURNED made items Management keeps,
  // 1345 «منتجات جاهزة (مرتجعة)», at their full cost; see postReturnedMade.)
  ...mk.KINDS.map((k) => ({ code: mk.STOCK_ACCOUNT[k], kind: 'asset', parent: '1300', stockKind: k, name: k === 'ready' ? L('Ready-made (returned)', 'منتجات جاهزة (مرتجعة)') : L(`${mk.WORDS[k].enPlural} in stock`, `مخزون ${mk.WORDS[k].arPlural}`) })),
  // (#184, Management 2 Dec 2026: a job's cost waits here until its order ships, then goes to the cost of sales.)
  { code: '1320', kind: 'asset', name: L('Work in progress', 'شغل تحت التنفيذ') },
  { code: '1350', kind: 'asset', name: L('Owed to us', 'لينا عند الغير'), sub: 'name' },
  { code: '1400', kind: 'asset', name: L('Staff advances', 'سلف العاملين'), sub: 'employee' },
  { code: '1410', kind: 'asset', name: L('Owed by staff', 'مبالغ على العاملين'), sub: 'staff' },
  // (Stage 2, D-28: a sub-box's expense spent and not reviewed yet: out of the box, not an expense until approved.)
  { code: '1450', kind: 'asset', name: L('Box expenses waiting for review', 'مصروفات صناديق مستنية المراجعة') },
  // (ni: kept for equipment we may own later, N-8; we own no printing machines.)
  { code: '1500', kind: 'asset', name: L('Equipment and devices', 'الأجهزة والمعدات'), sub: 'asset' },
  { code: '1590', kind: 'asset', minus: true, name: L('Accumulated depreciation', 'مجمع الإهلاك'), sub: 'asset' },
  { code: '2100', kind: 'liability', name: L('Suppliers', 'الموردين'), sub: 'party' },
  // (wh: «المخزن» plan §3.8, W-32: goods the storekeeper counted in before Finance entered their bill, at the supplier's
  // listed price; cleared when the bill is matched to the receipt note.)
  { code: '2120', kind: 'liability', name: L('Goods received, bill not entered', 'بضاعة وصلت ولم تصل فاتورتها'), sub: 'party' },
  { code: '2150', kind: 'liability', name: L('Printers & workshops', 'المطابع والورش'), sub: 'party' },
  // D-75 (#249): the typed cost of what has no real cost yet when its order ships, until the real one arrives.
  { code: '2160', kind: 'liability', name: L('Estimated costs, not recorded yet', 'تكاليف تقديرية لسه ما اتسجلتش') },
  { code: '2200', kind: 'liability', name: L('Cheques to pay', 'شيكات تحت الدفع') },
  { code: '2300', kind: 'liability', name: L("Customers' advance payments", 'دفعات مقدمة من العملاء') },
  { code: '2310', kind: 'liability', name: L("Customers' wallet credit", 'أرصدة العملاء (المحفظة)') },
  { code: '2320', kind: 'liability', name: L('Refunds due to customers', 'مبالغ مستحقة للعملاء') },
  { code: '2400', kind: 'liability', name: L('Salaries to pay', 'مرتبات مستحقة') },
  { code: '2500', kind: 'liability', name: L('Other amounts to pay', 'مصروفات مستحقة') },
  { code: '3100', kind: 'equity', name: L("Ezzat's capital", 'رأس مال عزت'), partner: 'ezzat' },
  { code: '3110', kind: 'equity', minus: true, name: L("Ezzat's drawings", 'مسحوبات عزت'), partner: 'ezzat' },
  { code: '3200', kind: 'equity', name: L("Sherif's capital", 'رأس مال شريف'), partner: 'sherif' },
  { code: '3210', kind: 'equity', minus: true, name: L("Sherif's drawings", 'مسحوبات شريف'), partner: 'sherif' },
  { code: '3300', kind: 'equity', name: L('Retained profit', 'أرباح محتجزة') },
  { code: '4100', kind: 'income', name: L('Sales', 'المبيعات') },
  { code: '4200', kind: 'income', name: L('Delivery charged', 'التوصيل اللي اتحصّل') },
  { code: '4300', kind: 'income', minus: true, name: L('Discounts', 'الخصومات') },
  { code: '4400', kind: 'income', minus: true, name: L('Refunds after delivery', 'مرتجعات ومبالغ اترجعت') },
  { code: '4500', kind: 'income', name: L('Other income', 'إيرادات تانية') },
  // (D-73: blanks used, and production supplies used apart:
  // src/material-kinds.js USED_ACCOUNT.)
  { code: mk.USED_ACCOUNT.blank, kind: 'cost', name: L('Blanks used', 'خامات سادة مستخدمة') },
  { code: mk.USED_ACCOUNT.supply, kind: 'cost', name: L('Production supplies used', 'مستلزمات إنتاج مستخدمة') },
  // (wh: «المخزن» W-77, issue #205: packaging issued in bulk to the packing table, on its own account (Management, 3 Dec
  // 2026); src/wh-issue.js BULK_ACCOUNT is the one setting.)
  { code: '5150', kind: 'cost', name: L('Packaging used', 'التغليف المستخدم') },
  { code: '5200', kind: 'cost', name: L('Printers & workshops', 'الطباعة والتنفيذ عند المطابع والورش') },
  { code: '5300', kind: 'cost', name: L('Courier cost', 'تكلفة الشحن') },
  { code: '5400', kind: 'cost', name: L('Waste and stock differences', 'هالك وفروق جرد') },
  { code: '5500', kind: 'cost', name: L('Gifts', 'تكلفة الهدايا') },
  { code: '6990', kind: 'expense', name: L('Depreciation', 'الإهلاك') },
  { code: '6995', kind: 'expense', name: L('Cash differences', 'فروق الخزنة') },
];
const FIXED_CODES = new Set(FIXED.map((a) => a.code));
/** Group accounts and their members (D-73): { '1300': ['1310', '1330', '1340', '1345'] }. */
const GROUPS = Object.fromEntries(FIXED.filter((a) => a.group).map((g) => [g.code, FIXED.filter((a) => a.parent === g.code).map((a) => a.code)]));
const PARENT = new Map(FIXED.filter((a) => a.parent).map((a) => [a.code, a.parent]));
const isGroup = (code) => Object.prototype.hasOwnProperty.call(GROUPS, code);
/** The order accounts are listed in: a group's members right under it (1300, 1310, 1330, 1340, 1345, then 1320). */
const sortKey = (code) => (PARENT.has(code) ? `${PARENT.get(code)}.${code}` : String(code));
const byCode = (a, b) => sortKey(a.code).localeCompare(sortKey(b.code));
/**
 * D-73: a bill line with no stock item and no account or kind named, and a supplier's discount with no goods, used to go
 * to 5100. It is no longer read as "blanks": it goes to 5110 «مستلزمات إنتاج مستخدمة» (something bought and used up at
 * once, which is what a production supply is), flagged `noKind` so the ledger shows «من غير نوع». No profit figure
 * changes: both are costs of sales.
 */
const NO_KIND_ACCOUNT = mk.USED_ACCOUNT.supply;

// ---------- A stock item's kind and its accounts (D-73) ----------
/** A stock item's kind, as the warehouse reads it (src/warehouse.js kindOf: saved, else worked out). */
const kindOfMaterial = (db, materialId) => {
  const m = (db.materials || []).find((x) => x.id === materialId);
  return require('./warehouse').kindOf(db, m || { id: materialId });
};
/** The stock account of a stock item's kind (1310 / 1330 / 1340 / 1345), for the rules in other files. */
const stockAccountOf = (db, materialId) => mk.stockAccount(kindOfMaterial(db, materialId));
/** The cost account when a stock item is used (5100 / 5110 / 5150), for the rules in other files. */
const usedAccountOf = (db, materialId) => mk.usedAccount(kindOfMaterial(db, materialId));

// ---------- Expense categories as data (§3: an id never changes; Management adds and renames) ----------
/** Today's list (src/accounting.js EXPENSE_CATEGORIES, ids kept) and the picture's, with their accounts. */
const DEFAULT_CATEGORIES = [
  { id: 'rent', code: '6100', name: L('Rent', 'إيجار') },
  { id: 'utilities', code: '6200', name: L('Electricity, water & internet', 'كهربا ومية ونت') },
  { id: 'salaries', code: '6300', name: L('Salaries', 'مرتبات') },
  { id: 'marketing', code: '6400', name: L('Ads', 'إعلانات') },
  { id: 'shipping', code: '5300', name: L('Shipping', 'شحن') },
  { id: 'packaging', code: '6910', name: L('Packaging', 'تغليف') },
  { id: 'equipment', code: '6500', name: L('Devices & office', 'أجهزة ومكتب') }, // (ni: §3.3 point 5)
  { id: 'bankFees', code: '6600', name: L('Bank & payment fees', 'مصاريف بنك ودفع') },
  { id: 'government', code: '6700', name: L('Government', 'حكومة') },
  { id: 'transport', code: '6800', name: L('Transport', 'مواصلات') },
  { id: 'hospitality', code: '6900', name: L('Hospitality', 'ضيافة') },
  // (D-73, Management 3 Dec 2026, #202: «خامات سادة» and «مستلزمات إنتاج» replace «خامات» / «خامات ومنتجات».)
  { id: 'blanks', code: mk.USED_ACCOUNT.blank, name: L('Blanks', 'خامات سادة') },
  { id: 'supplies', code: mk.USED_ACCOUNT.supply, name: L('Production supplies', 'مستلزمات إنتاج') },
  { id: 'printing', code: '5200', name: L('Printing', 'طباعة') },
  { id: 'other', code: '6950', name: L('Other', 'أخرى') },
];
/**
 * ni: expense types closed for good (Management, 3 Dec 2026, #240; D-72): «طباعة», since a printer or workshop is paid
 * from its own account. Always archived (whatever «إعداد الدفاتر» saved), marked `closed`; old expenses keep it.
 */
const CLOSED_CATEGORIES = new Set(['printing']);
/**
 * D-73: the old id 'materials' («خامات» / «خامات ومنتجات») is read as 'blanks' («خامات سادة»), the piece a product is made
 * on, as the old name «خامات ومنتجات» meant: an old expense keeps its saved id and goes to 5100 as before, shown as
 * «خامات سادة». A saved list that still has it gets «خامات سادة» in its place and «مستلزمات إنتاج» right after it.
 */
const OLD_CATEGORY = { materials: 'blanks' };
const catId = (id) => OLD_CATEGORY[id] || id;
const DEFAULT_OF = (id) => DEFAULT_CATEGORIES.find((c) => c.id === id);
function splitOld(list) {
  if (!list.some((c) => c.id === 'materials')) return list;
  const out = [];
  for (const c of list) {
    if (c.id !== 'materials') { out.push(c); continue; }
    if (!list.some((x) => x.id === 'blanks')) out.push({ ...DEFAULT_OF('blanks'), ...(c.archived ? { archived: true } : {}), ...(c.monthly ? { monthly: c.monthly } : {}) });
    if (!list.some((x) => x.id === 'supplies')) out.push({ ...DEFAULT_OF('supplies'), ...(c.archived ? { archived: true } : {}) });
  }
  return out;
}
/** The categories: saved ones, else today's. Archived ones stay (old expenses keep their account). */
const closedSeen = new WeakMap(); // (the list as it is → the same list with the closed ones marked: built once)
const categoriesOf = (db) => {
  const list = Array.isArray(db.expenseCategories) && db.expenseCategories.length ? db.expenseCategories : DEFAULT_CATEGORIES;
  const seen = closedSeen.get(list);
  if (seen && seen.n === list.length) return seen.out;
  const out = splitOld(list).map((c) => (CLOSED_CATEGORIES.has(c.id) ? { ...c, archived: true, closed: true } : c));
  closedSeen.set(list, { n: list.length, out });
  return out;
};
const categoryOf = (db, id) => categoriesOf(db).find((c) => c.id === catId(id)) || categoriesOf(db).find((c) => c.id === 'other') || DEFAULT_CATEGORIES[DEFAULT_CATEGORIES.length - 1];
/** The next free 69xx code for a new category (6901…6989, past the ones in use). */
function nextCategoryCode(db) {
  const used = new Set([...categoriesOf(db).map((c) => c.code), ...FIXED_CODES]);
  for (let n = 6901; n <= 6989; n++) if (!used.has(String(n))) return String(n);
  return null;
}
const text = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
/**
 * The categories as sent by «إعداد الدفاتر»: [{ id?, name { en, ar }, archived?, monthly?: { amount, day, placeId } }].
 * A known id keeps its code; a new one gets the next 69xx. None is ever dropped (archived instead). { list } | { error }.
 */
function cleanCategories(db, list) {
  if (!Array.isArray(list) || !list.length || list.length > 60) return { error: 'badCategories' };
  const cur = categoriesOf(db);
  const places = finance.placesOf(db);
  const out = [];
  const work = { ...db, expenseCategories: cur.map((c) => ({ ...c })) };
  for (const x of list) {
    if (!x || typeof x !== 'object') return { error: 'badCategories' };
    const old = x.id ? cur.find((c) => c.id === catId(x.id)) : null; // (D-73: an old screen's 'materials' is 'blanks')
    if (x.id && !old) return { error: 'badCategories' };
    const name = x.name && typeof x.name === 'object' ? { en: text(x.name.en, 40), ar: text(x.name.ar, 40) } : null;
    if (!name || (!name.en && !name.ar)) return { error: 'categoryName' };
    name.en ||= name.ar;
    name.ar ||= name.en;
    let monthly = null;
    if (x.monthly) {
      const amount = finance.amountOf(x.monthly.amount);
      const day = Number(x.monthly.day);
      if (amount === undefined) return { error: 'badAmount' };
      if (!Number.isInteger(day) || day < 1 || day > 28) return { error: 'badMonthlyDay' };
      if (x.monthly.placeId && !places.some((p) => p.id === x.monthly.placeId && !p.archived)) return { error: 'badPlace' };
      monthly = { amount, day, ...(x.monthly.placeId ? { placeId: x.monthly.placeId } : {}), ...(x.monthly.rough ? { rough: true } : {}) };
    }
    let code = old ? old.code : nextCategoryCode(work);
    if (!code) return { error: 'tooManyCategories' };
    const id = old ? old.id : `c${code}`;
    if (out.some((c) => c.id === id)) return { error: 'badCategories' };
    const c = { id, code, name, ...(x.archived === true ? { archived: true } : {}), ...(monthly ? { monthly } : {}) };
    out.push(c);
    work.expenseCategories.push(c);
  }
  for (const c of cur) if (!out.some((x) => x.id === c.id)) out.push({ ...c, archived: true });
  return { list: out };
}

// ---------- The accounts of one shop: fixed ones, one per cash place, per sub-box, per category ----------
const pad2 = (n) => String(n).padStart(2, '0');
function chart(db) {
  const out = FIXED.map((a) => ({ ...a }));
  finance.placesOf(db).forEach((p, i) => out.push({ code: `11${pad2(i + 1)}`, kind: 'asset', name: typeof p.name === 'object' ? p.name : L(p.name, p.name), place: p.id, ...(p.archived ? { archived: true } : {}) }));
  (db.boxes || []).forEach((b, i) => out.push({ code: `11${50 + i}`, kind: 'asset', name: L(`${b.name || ''}'s box`, `صندوق ${b.name || ''}`), box: b.id, ...(b.closedAt ? { archived: true } : {}) }));
  for (const c of categoriesOf(db)) {
    if (FIXED_CODES.has(c.code) || out.some((a) => a.code === c.code)) continue;
    out.push({ code: c.code, kind: 'expense', name: c.name, category: c.id, ...(c.archived ? { archived: true } : {}) });
  }
  return out.sort(byCode);
}
/** A place's account: 1101, 1102… in the places' order; a box's: 1150, 1151… (D-14: archived, never removed). */
const placeCode = (db, placeId) => {
  const i = finance.placesOf(db).findIndex((p) => p.id === placeId);
  return i < 0 ? null : `11${pad2(i + 1)}`;
};
const boxCode = (db, boxId) => {
  const i = (db.boxes || []).findIndex((b) => b.id === boxId);
  return i < 0 ? null : `11${50 + i}`;
};
const partyCode = (partyId) => (String(partyId || '').startsWith('h-') ? '2150' : '2100');
/** The account an expense of this category goes to. «شحن» settles the courier's cost counted at shipping (see top). */
const expenseAccount = (db, categoryId) => {
  const c = categoryOf(db, categoryId);
  return c.code === '5300' ? '2500' : c.code;
};

// ---------- Building entries ----------
/**
 * A balanced entry, or null when it moves nothing. Lines with 0 are dropped; lines are rounded to piastres, and two
 * sides that differ by more than half a piastre are a programming error, so it throws (D-17).
 */
function entry(id, date, at, source, memo, lines, extra = {}) {
  const ls = lines.map((l) => ({ ...l, debit: round2(l.debit || 0), credit: round2(l.credit || 0) })).filter((l) => l.debit > 0 || l.credit > 0);
  if (!ls.length) return null;
  const d = round2(ls.reduce((n, l) => n + l.debit, 0));
  const c = round2(ls.reduce((n, l) => n + l.credit, 0));
  if (Math.abs(d - c) > EPS) throw new Error(`unbalanced entry ${id}: ${d} != ${c}`);
  return { id, date, at: at || date, source, memo, lines: ls, ...extra };
}
const dr = (account, amount, more = {}) => ({ account, debit: amount, credit: 0, ...more });
const cr = (account, amount, more = {}) => ({ account, debit: 0, credit: amount, ...more });
/** A line pair moving `amount` from `credit` to `debit`; the reverse when the amount is negative. */
const move = (debit, credit, amount, dMore = {}, cMore = {}) => (amount >= 0 ? [dr(debit, amount, dMore), cr(credit, amount, cMore)] : [dr(credit, -amount, cMore), cr(debit, -amount, dMore)]);

/** Order events (§4 customers): payments, the marked-paid, refunds, cancels, shipping, the wallet moves of the order. */
function postOrders(db, out, ctx) {
  const settings = db.accountSettings || {};
  // Wallet moves by the order they were for (orderNo), and those for no order.
  const walletByOrder = new Map();
  const loose = [];
  for (const [phone, w] of Object.entries(db.wallets || {})) {
    for (const e of (w && w.entries) || []) {
      const x = { ...e, phone };
      if (e.why !== 'manual' && e.orderNo) {
        if (!walletByOrder.has(e.orderNo)) walletByOrder.set(e.orderNo, []);
        walletByOrder.get(e.orderNo).push(x);
      } else loose.push(x);
    }
  }
  const items = ctx.items;
  for (const o of db.orders || []) {
    const p = o.payment || {};
    const ref = { type: 'order', id: o.id, no: o.number };
    const ev = [];
    for (const e of walletByOrder.get(o.number) || []) ev.push({ kind: 'wallet', at: e.at, e });
    walletByOrder.delete(o.number);
    const prepaid = p.method && p.method !== 'cod';
    for (const [i, r] of (p.received || []).entries()) if (Number(r.amount) > 0) ev.push({ kind: 'received', at: r.at, r, i });
    // Marked paid with no amount typed (the status button): the amount due, flagged in the ledger.
    if (p.status === 'paid' && p.paidAt && !(p.received || []).length) {
      const amount = prepaid ? round2(p.amount) : round2(p.amount != null ? p.amount : o.total);
      if (amount > 0) ev.push({ kind: 'marked', at: p.paidAt, amount, cod: !prepaid });
    }
    for (const r of o.refunds || []) if (Number(r.amount) > 0) ev.push({ kind: 'refund', at: r.at, r });
    if (o.cancelled && o.cancelled.at) {
      // (After the credit it gave back, which is written a moment later.)
      const back = (walletByOrderList(db, o) || []).filter((e) => ['creditBack', 'cancelBack', 'partNotCompleted'].includes(e.why) && e.at >= o.cancelled.at && Date.parse(e.at) - Date.parse(o.cancelled.at) < 60e3);
      const last = back.reduce((m, e) => (e.at > m ? e.at : m), o.cancelled.at);
      ev.push({ kind: 'cancel', at: last, sortAt: `${last}~`, day: o.cancelled.at });
    }
    const shippedAt = o.shipment && o.shipment.shippedAt;
    if (shippedAt && !o.cancelled) ev.push({ kind: 'ship', at: shippedAt });
    ev.sort((a, b) => String(a.sortAt || a.at).localeCompare(String(b.sortAt || b.at)));
    let bal = 0; // this order's 2300 (what the customer paid ahead and we hold)
    let due = 0; // this order's 2320 (cancelled, still to give back)
    let refundsBefore = 0;
    let shipped = false;
    let cancelled = false;
    for (const x of ev) {
      const date = dayOf(x.day || x.at);
      if (x.kind === 'wallet') {
        const a = round2(x.e.amount);
        const id = `w-${x.e.id}`;
        const memo = L(`Wallet ${x.e.why}: order ${o.number}`, `محفظة: الطلب ${o.number}`);
        // §4 wallet: credit used (−) Dr 2310 / Cr 2300; credit given (+: overpaid, partNotCompleted, creditBack,
        // cancelBack) Dr 2300 / Cr 2310; paymentFix (−) as credit used. The order's 2300 follows.
        out.push(entry(id, date, x.e.at, { ...ref, type: 'wallet', walletWhy: x.e.why, orderNo: o.number, phone: x.e.phone }, memo, move('2310', '2300', -a)));
        bal = round2(bal - a);
        continue;
      }
      // §4 a transfer recorded: Dr the place / Cr 2300. Marked paid with no amount: the amount due, flagged noAmount.
      if (x.kind === 'received' || x.kind === 'marked') {
        const amount = x.kind === 'received' ? round2(x.r.amount) : x.amount;
        const placeId = x.kind === 'received' ? (x.r.placeId || finance.placeForMethod(db, p.method)) : (x.cod ? (finance.placesOf(db).find((pl) => pl.kind === 'cash' && !pl.archived) || {}).id : finance.placeForMethod(db, p.method));
        const pc = placeCode(db, placeId) || '1101';
        const id = x.kind === 'received' ? `pay-${o.id}-${x.r.id || x.i}` : `pay-${o.id}-marked`;
        const flag = x.kind === 'marked' ? { flag: 'noAmount' } : {};
        out.push(entry(id, date, x.at, { type: 'payment', id: o.id, no: o.number, paymentId: x.kind === 'received' ? (x.r.id || String(x.i)) : 'marked', receiptNo: x.r && x.r.receiptNo }, L(`Payment for order ${o.number}`, `دفعة الطلب ${o.number}`), [dr(pc, amount, flag), cr('2300', amount)], flag));
        bal = round2(bal + amount);
        continue;
      }
      // §4 refunds: after a cancel from 2320 (then 2300); before shipping from 2300; after shipping 4400. Cr the place.
      if (x.kind === 'refund') {
        const a = round2(x.r.amount);
        const pc = placeCode(db, x.r.placeId || finance.placeForMethod(db, p.method)) || '1101';
        const lines = [];
        if (cancelled) {
          const fromDue = Math.min(a, Math.max(0, due));
          if (fromDue > 0) lines.push(dr('2320', fromDue));
          if (a - fromDue > EPS) lines.push(dr('2300', round2(a - fromDue)));
          due = round2(due - fromDue);
          bal = round2(bal - (a - fromDue));
        } else if (shipped) lines.push(dr('4400', a));
        else { lines.push(dr('2300', a)); bal = round2(bal - a); refundsBefore = round2(refundsBefore + a); }
        lines.push(cr(pc, a));
        out.push(entry(`ref-${x.r.id || x.r.at}`, date, x.at, { type: 'refund', id: o.id, no: o.number, refundId: x.r.id || null, receiptNo: x.r.receiptNo }, L(`Refund on order ${o.number}`, `استرجاع على الطلب ${o.number}`), lines));
        continue;
      }
      // §4 cancelled after payment, not refunded yet: what the order still holds moves to 2320 (D-13).
      if (x.kind === 'cancel') {
        cancelled = true;
        if (bal > EPS) {
          out.push(entry(`cancel-${o.id}`, date, x.at, ref, L(`Order ${o.number} cancelled after payment: to give back`, `الطلب ${o.number} اتلغى بعد الدفع: فلوس لازم ترجع`), [dr('2300', bal), cr('2320', bal)]));
          due = round2(due + bal);
          bal = 0;
        }
        continue;
      }
      // §4 shipped: the sale counts now (D-4). 2300 gives what the order holds; the rest is a refund before shipping
      // (4400) or still owed (1350) (D-12). Then the courier's cost: Dr 5300 / Cr 2500 (D-9).
      if (x.kind === 'ship') {
        shipped = true;
        const total = round2(o.total);
        const discount = round2(o.discount || 0);
        const shipping = round2(o.shipping || 0);
        const sales = round2(total + discount - shipping);
        const take = round2(Math.min(Math.max(bal, 0), total));
        const gap = round2(total - take);
        const back = round2(Math.min(gap, refundsBefore));
        const lines = [dr('2300', take), dr('4300', discount), dr('4400', back), dr('1350', round2(gap - back), { name: o.customer && o.customer.name ? `${o.number} ${o.customer.name}` : o.number }), cr('4100', sales), cr('4200', shipping)];
        out.push(entry(`ship-${o.id}`, date, x.at, ref, L(`Order ${o.number} shipped`, `الطلب ${o.number} اتشحن`), lines));
        bal = round2(bal - take);
        const courier = round2(o.actualShipping != null ? o.actualShipping : settings.shippingCost || 0);
        if (courier > 0) out.push(entry(`courier-${o.id}`, date, x.at, ref, L(`Courier for order ${o.number}`, `شحن الطلب ${o.number}`), [dr('5300', courier), cr('2500', courier)]));
      }
    }
    ctx.orderBal.set(o.id, { bal, due });
  }
  // Wallet moves for no order (or an order not found): Management's credit by hand is a cost (6950 «تعويض عميل»).
  for (const e of [...loose, ...[...walletByOrder.values()].flat()]) {
    const a = round2(e.amount);
    const manual = e.why === 'manual';
    out.push(entry(`w-${e.id}`, dayOf(e.at), e.at, { type: 'wallet', id: e.id, walletWhy: e.why, phone: e.phone, orderNo: e.orderNo || null }, manual ? L('Customer credit by hand', 'رصيد عميل بالإيد (تعويض عميل)') : L(`Wallet ${e.why}`, 'محفظة عميل'), move(manual ? '6950' : '2300', '2310', a)));
  }
  void items;
}
const walletByOrderList = (db, o) => {
  const out = [];
  for (const w of Object.values(db.wallets || {})) for (const e of (w && w.entries) || []) if (e.orderNo === o.number) out.push(e);
  return out;
};

/** Suppliers, printers & workshops, stock (§4 table 2). */
function postPayables(db, out, ctx) {
  // §4 purchase bill: Dr the stock item's kind's stock account (D-73: 1310 blanks, 1330 production supplies, 1340
  // packaging, 1345 a returned ready-made piece) for a line with a stock item, or the line's account / Cr the party (2100 a supplier,
  // 2150 a printer or workshop). A line with neither: 5110, flagged «من غير نوع» (D-73, NO_KIND_ACCOUNT). A voided bill
  // makes nothing (its lots left stock: stock.voidLots).
  for (const b of db.bills || []) {
    if (b.void) continue;
    const party = b.partyId;
    const pc = partyCode(party);
    const lines = [];
    for (const l of b.lines || []) {
      if (l.assetId) lines.push(dr('1500', l.total, { party: `a-${l.assetId}`, name: l.text })); // (D-50: a machine's line names it)
      else if (l.materialId) lines.push(dr(ctx.stockAcc(l.materialId), l.total));
      else if (l.account && /^\d{4}$/.test(l.account)) lines.push(dr(l.account, l.total));
      else lines.push(dr(NO_KIND_ACCOUNT, l.total, { flag: 'noKind' }));
    }
    lines.push(cr(pc, round2((b.lines || []).reduce((n, l) => n + (Number(l.total) || 0), 0)), { party }));
    out.push(entry(`bill-${b.id}`, b.date, b.createdAt, { type: 'bill', id: b.id, partyId: party, no: b.no || '' }, L(`Bill ${b.no || ''} from ${ctx.partyName(party)}`, `فاتورة ${b.no || ''} من ${ctx.partyName(party)}`), lines));
  }
  // §4 payment to a party: Dr the party / Cr the place. Voided (D-2): nothing.
  for (const s of db.supPayments || []) {
    if (s.void) continue;
    out.push(entry(`sp-${s.id}`, s.date, s.createdAt, { type: 'supPayment', id: s.id, partyId: s.partyId, receiptNo: s.receiptNo }, L(`Paid ${ctx.partyName(s.partyId)}`, `دفعة لـ ${ctx.partyName(s.partyId)}`), [dr(partyCode(s.partyId), s.amount, { party: s.partyId }), cr(placeCode(db, s.placeId) || '1101', s.amount)]));
  }
  const movesById = new Map((db.stockMoves || []).map((m) => [m.id, m]));
  // §4 return with goods back: Dr the party / Cr the goods' stock account at what they cost, the difference to their
  // kind's cost account (D-73: 5100 blanks, 5110 supplies, 5150 packaging). Without goods (a discount): Dr the party /
  // Cr the named item's cost account, else 5110 flagged «من غير نوع». (The 'return' stock move is posted here.)
  for (const r of db.supReturns || []) {
    if (r.void) continue;
    const mv = r.moveId ? movesById.get(r.moveId) : null;
    const lines = [dr(partyCode(r.partyId), r.amount, { party: r.partyId })];
    if (mv && !mv.undone) {
      const cost = round2(mv.cost);
      lines.push(cr(ctx.stockAcc(mv.materialId), cost));
      const diff = round2(r.amount - cost);
      const used = ctx.usedAcc(mv.materialId);
      lines.push(...(diff >= 0 ? [cr(used, diff)] : [dr(used, -diff)]));
    } else if (r.materialId) lines.push(cr(ctx.usedAcc(r.materialId), r.amount));
    else lines.push(cr(NO_KIND_ACCOUNT, r.amount, { flag: 'noKind' }));
    out.push(entry(`sr-${r.id}`, r.date, r.createdAt, { type: 'supReturn', id: r.id, partyId: r.partyId }, L(`Return or discount from ${ctx.partyName(r.partyId)}`, `مرتجع أو خصم من ${ctx.partyName(r.partyId)}`), lines));
  }
  // §4 job charge, with Management's decision on #184 (2 Dec 2026): the cost follows its sale. On the day the job is
  // sent: Dr 1320 «شغل تحت التنفيذ» / Cr 2150 the house; on the day its order ships (the sale's day): Dr 5200 (5500 for a
  // gift copy) / Cr 1320. Already shipped when the charge is typed: straight to 5200 that day. A cancelled order's
  // charge stays owed: the house did the work (§5.6); it becomes a cost on the cancel day, flagged «طلب ملغي». A job
  // with no price yet (0) makes nothing until priced. A charge with no order item found: a cost at once, as before.
  for (const j of db.jobCharges || []) {
    if (j.void || !(Number(j.amount) > 0)) continue;
    const it = ctx.items.get(j.itemId);
    const gift = Boolean(it && it.item.gift);
    const cancelled = Boolean(it && it.order.cancelled);
    const day = j.date || dayOf(j.createdAt);
    const done = it ? settleDay(it.order, day) : day;
    const src = { type: 'jobCharge', id: j.id, partyId: j.partyId, orderNo: j.orderNo || (it && it.order.number) || '' };
    const memo = L(`Job ${j.orderNo || ''} at ${ctx.partyName(j.partyId)}`, `شغل ${j.orderNo || ''} عند ${ctx.partyName(j.partyId)}`);
    const flag = cancelled ? { flag: 'cancelledOrder' } : {};
    const costAcc = gift ? '5500' : '5200';
    if (done === day) {
      out.push(entry(`job-${j.id}`, day, j.createdAt, src, memo, [dr(costAcc, j.amount, flag), cr('2150', j.amount, { party: j.partyId })], flag));
      continue;
    }
    out.push(entry(`job-${j.id}`, day, j.createdAt, src, memo, [dr('1320', j.amount), cr('2150', j.amount, { party: j.partyId })]));
    if (done) out.push(entry(`job-${j.id}-done`, done, `${done}T20:00:00.000Z`, { ...src, wip: true }, L(`Job ${j.orderNo || ''}: its order ${cancelled ? 'cancelled' : 'shipped'}`, `شغل ${j.orderNo || ''}: الطلب ${cancelled ? 'اتلغى' : 'اتشحن'}`), [dr(costAcc, j.amount, flag), cr('1320', j.amount)], flag));
  }
  // ni: «سجّل فاتورتهم» (D-72): a printer's or workshop's invoice matched to its jobs makes no entry of its own (the jobs
  // are on its account from the day they were sent); only an extra charge on it does: Dr 5200 / Cr 2150, named, on the
  // invoice's day. A difference we did not accept («مش موافقين على الفرق») makes nothing.
  for (const v of db.houseInvoices || []) {
    if (v.void || !v.extra || !(Number(v.extra.amount) > 0)) continue;
    out.push(entry(`hinv-${v.id}`, v.date, v.createdAt, { type: 'houseInvoice', id: v.id, partyId: v.partyId, no: v.no }, L(`Extra charge on invoice ${v.no} from ${ctx.partyName(v.partyId)}: ${v.extra.reason}`, `مصاريف زيادة على فاتورة ${v.no} من ${ctx.partyName(v.partyId)}: ${v.extra.reason}`), [dr('5200', v.extra.amount), cr('2150', v.extra.amount, { party: v.partyId })]));
  }
  // §4 stock out at its FIFO cost as it is now (owed pieces re-priced by stock.settleOwed): use Dr its kind's cost
  // account (D-73: 5100 a blank or a returned ready-made piece, 5110 a production supply, 5150 packaging; 5500 a gift extra),
  // waste or a count shortage Dr 5400; Cr its kind's stock account (1310 / 1330 / 1340 / 1345). Production supplies
  // handed to a printer or workshop (a 'use' with `houseId`, owner's answer 1 on #202): Dr 5110 / Cr 1330 that day,
  // named after the house. A move taken back (undone) makes nothing.
  for (const m of db.stockMoves || []) {
    // (wh: a transfer between sizes × colours or places is not posted: the pieces stay ours, in their stock account.)
    if (m.undone || m.kind === 'return' || m.kind === 'transfer' || !(Number(m.cost) > 0)) continue;
    // (wh: a bulk issue names its account: packaging, W-22. A workshop's gap it pays for, stage 3 (W-46): Dr its account,
    // 2150 with the party, off what we owe it.)
    // (wh: «المخزن» W-78: a shortage at the warehouse's first count, Dr 3300 «أرباح محتجزة»: what the books had before it.)
    // (#263: a gift copy's own blank, taken from stock for its item, is the gift's cost too: 5500, as its job charge is.)
    const giftItem = Boolean(m.kind === 'use' && m.itemId && ctx.items.get(m.itemId) && ctx.items.get(m.itemId).item.gift);
    const acc = m.kind === 'use' ? (m.account && FIXED_CODES.has(m.account) ? m.account : m.note === 'gift' || giftItem ? '5500' : ctx.usedAcc(m.materialId)) : m.kind === 'charge' && m.partyId ? partyCode(m.partyId) : m.kind === 'count' && m.opening ? '3300' : '5400';
    const stockAcc = ctx.stockAcc(m.materialId);
    const drLine = m.kind === 'charge' && m.partyId ? dr(acc, m.cost, { party: m.partyId }) : dr(acc, m.cost);
    // (#184: materials used for an order's item follow its sale too: through 1320 until the order ships or is
    // cancelled, as a printer's charge does.)
    const it = m.kind === 'use' && m.itemId ? ctx.items.get(m.itemId) : null;
    const mDay = m.date || dayOf(m.createdAt);
    const mDone = it ? settleDay(it.order, mDay) : mDay;
    if (it && mDone !== mDay) {
      const src = { type: 'stockMove', id: m.id, materialId: m.materialId, kind: m.kind, orderNo: m.orderNo || '' };
      out.push(entry(`sm-${m.id}`, mDay, m.createdAt, src, L(`Stock use ${m.orderNo || ''}: ${ctx.materialName(m.materialId)} (in progress)`, `اتستخدم ${m.orderNo || ''}: ${ctx.materialName(m.materialId)} (تحت التنفيذ)`), [dr('1320', m.cost), cr(stockAcc, m.cost)]));
      if (mDone) out.push(entry(`sm-${m.id}-done`, mDone, `${mDone}T20:00:00.000Z`, { ...src, wip: true }, L(`Stock use ${m.orderNo || ''}: its order ${it.order.cancelled ? 'cancelled' : 'shipped'}`, `اتستخدم ${m.orderNo || ''}: الطلب ${it.order.cancelled ? 'اتلغى' : 'اتشحن'}`), [dr(acc, m.cost), cr('1320', m.cost)]));
      continue;
    }
    const house = m.kind === 'use' && m.houseId ? ctx.partyName(`h-${m.houseId}`) : '';
    const said = house ? L(`Production supplies to ${house}: ${ctx.materialName(m.materialId)}`, `مستلزمات إنتاج اتصرفت لـ${house}: ${ctx.materialName(m.materialId)}`)
      : m.kind === 'charge' ? L(`Charged to ${ctx.partyName(m.partyId)}${m.orderNo ? ` ${m.orderNo}` : ''}: ${ctx.materialName(m.materialId)}`, `على ${ctx.partyName(m.partyId)}${m.orderNo ? ` ${m.orderNo}` : ''}: ${ctx.materialName(m.materialId)}`)
      : m.kind === 'count' && m.opening ? L(`First count, short: ${ctx.materialName(m.materialId)}`, `عجز أول جرد: ${ctx.materialName(m.materialId)}`) // wh: W-78
      : L(`Stock ${m.kind}${m.orderNo ? ` ${m.orderNo}` : ''}: ${ctx.materialName(m.materialId)}`, `${m.kind === 'use' ? 'اتستخدم' : m.kind === 'waste' ? 'هالك' : 'عجز جرد'}${m.orderNo ? ` ${m.orderNo}` : ''}: ${ctx.materialName(m.materialId)}`);
    out.push(entry(`sm-${m.id}`, m.date || dayOf(m.createdAt), m.createdAt, { type: 'stockMove', id: m.id, materialId: m.materialId, kind: m.kind, orderNo: m.orderNo || '', ...(m.partyId ? { partyId: m.partyId } : {}), ...(m.houseId ? { houseId: m.houseId } : {}) }, said, [drLine, cr(stockAcc, m.cost)]));
  }
  // §4 count surplus (a 'count' lot): Dr its kind's stock account / Cr 5400. Lots from bills are posted with their bill.
  // (wh: «المخزن» W-78, Management 3 Dec 2026: a surplus at the warehouse's first count (`opening`) is what was there
  // before the books: Cr 3300 «أرباح محتجزة», not this month's profit.)
  for (const l of db.stockLots || []) {
    if (l.source !== 'count' || l.void || l.voided) continue;
    const v = round2(l.qty * l.unitCost);
    const memo = l.opening ? L(`First count, surplus: ${ctx.materialName(l.materialId)}`, `زيادة أول جرد: ${ctx.materialName(l.materialId)}`) : L(`Count surplus: ${ctx.materialName(l.materialId)}`, `زيادة جرد: ${ctx.materialName(l.materialId)}`); // wh:
    out.push(entry(`sl-${l.id}`, l.date, l.createdAt, { type: 'stockLot', id: l.id, materialId: l.materialId }, memo, [dr(ctx.stockAcc(l.materialId), v), cr(l.opening ? '3300' : '5400', v)])); // wh: W-78
  }
  postReturnedMade(db, out, ctx);
  postEstimates(db, out, ctx);
}

/**
 * D-73 (owner's correction, 3 Dec 2026 evening): what a made order item cost in the books, by the account it was booked
 * to, mirroring its own postings: the stock taken for it (its kind's cost account, or the move's own account, 5500 for
 * a gift extra) and its printers' or workshops' charges (5200; 5500 for a gift copy). { total, lines: [{ account,
 * amount }] }. Example: a T-shirt's blank 95 (5100) and its DTG print 70 (5200) → { total: 165, lines: [5100 95,
 * 5200 70] }.
 */
function itemCostLines(db, itemId) {
  let gift = false;
  for (const o of db.orders || []) for (const it of o.items || []) if (it.id === itemId) gift = Boolean(it.gift);
  const by = new Map();
  const add = (acc, v) => { if (v > 0) by.set(acc, round2((by.get(acc) || 0) + v)); };
  for (const m of db.stockMoves || []) {
    if (m.itemId !== itemId || m.kind !== 'use' || m.undone || !(Number(m.cost) > 0)) continue;
    add(m.account && FIXED_CODES.has(m.account) ? m.account : m.note === 'gift' || gift ? '5500' : usedAccountOf(db, m.materialId), round2(m.cost)); // (#263)
  }
  for (const j of db.jobCharges || []) if (j.itemId === itemId && !j.void && Number(j.amount) > 0) add(gift ? '5500' : '5200', round2(j.amount));
  const lines = [...by.entries()].map(([account, amount]) => ({ account, amount }));
  return { total: round2(lines.reduce((n, l) => n + l.amount, 0)), lines };
}
const cleanCostLines = (v) => (Array.isArray(v) ? v.filter((x) => x && /^\d{4}$/.test(String(x.account)) && Number(x.amount) > 0).map((x) => ({ account: String(x.account), amount: round2(x.amount) })) : null);

/**
 * D-73 (owner's correction, 3 Dec 2026 evening): a made item a customer sent back. Ready-made pieces exist only this way.
 *  - Kept by Management: it comes into stock as a ready-made piece (a lot `source: 'readyReturn'` of a stock item of kind
 *    'ready', with `itemId`, `orderNo` and optionally `costLines`) at its FULL cost: Dr 1345 «منتجات جاهزة (مرتجعة)» /
 *    Cr the accounts that cost was in (`costLines`, else itemCostLines: 5100 its blank, 5200 the house's charge…), on
 *    the lot's day. A rounding gap between the lot's value and those lines goes to 5100. Used later for a matching new
 *    order it leaves 1345 like any stock item (Dr 1320, then 5100 when that order ships); given as a gift, Dr 5500.
 *  - Management's decision «هالك» instead: a return note's line `{ to: 'waste', made: true, itemId?, costLines? }`
 *    moves its cost to 5400: Dr 5400 / Cr the same accounts, on the note's day. No 1345.
 */
/**
 * D-75 (Management, 4 Dec 2026, #249: "Books take the estimate"): on the day an order ships, its items' cost parts with
 * no real cost yet are booked at the cost typed for the product, as «الأرباح والطلبات» counts them: a blank with no stock
 * item used (5100), a printer's or workshop's job not priced yet (5200), «أخرى» (5150); a gift copy's at 5500. Dr the cost
 * / Cr 2160 «تكاليف تقديرية لسه ما اتسجلتش». When the real cost arrives later (the job priced, a stock blank used), that
 * part's estimate comes back off on that day (Dr 2160 / Cr the cost), and the real cost is booked as before. So the books
 * and «الأرباح والطلبات» give the same result. A cancelled order is no sale: nothing is estimated for it. An item whose
 * cost Management typed by hand (`actualCost`) takes that cost, from the day it was typed (D-76).
 */
const EST_ACCOUNT = { blank: '5100', print: '5200', embroidery: '5200', other: '5150' };
function postEstimates(db, out, ctx) {
  const accounting = require('./accounting');
  const costs = db.costs || {};
  const PART = { blank: 'blank', ready: 'blank', supply: 'supply', packaging: 'packaging' };
  // Each item's real costs with their days: stock used for it, and its printers' or workshops' priced charges.
  const events = realEvents(db, (id) => PART[ctx.kindOf(id)] || 'blank');
  /** The estimated parts with what was real up to `day`. */
  const estimate = (item, evs, day) => {
    let mat = null;
    let house = null;
    for (const e of evs) {
      if (e.day > day) continue;
      if (e.stock) { mat ||= { blank: 0, supply: 0, packaging: 0, hasBlank: false }; mat[e.stock] = round2(mat[e.stock] + e.cost); if (e.stock === 'blank') mat.hasBlank = true; }
      if (e.house && !e.again) { house ||= { whole: 0, wholeN: 0, print: 0, printN: 0, emb: 0, embN: 0 }; house[e.house] = round2(house[e.house] + e.cost); house[e.house + 'N'] += 1; }
    }
    // (The parts as typed for the product: a cost typed by hand for the item is taken on its own, D-76.)
    const c = accounting.itemCost(costs, { ...item, actualCost: undefined }, house || undefined, mat || undefined);
    const est = {
      blank: mat && mat.hasBlank ? 0 : round2(c.blank || 0),
      print: house && (house.wholeN || house.printN) ? 0 : round2(c.print || 0),
      embroidery: house && (house.wholeN || house.embN) ? 0 : round2(c.embroidery || 0),
      other: round2(c.other || 0),
    };
    for (const k of Object.keys(est)) if (!(est[k] > 0)) est[k] = 0;
    return est;
  };
  for (const o of db.orders || []) {
    if (o.cancelled || !o.shipment || !o.shipment.shippedAt) continue;
    const shipDay = dayOf(o.shipment.shippedAt);
    for (const it of o.items || []) {
      const evs = events.get(it.id) || [];
      const acc = (part) => (it.gift ? '5500' : EST_ACCOUNT[part]);
      const src = { type: 'estimate', orderId: o.id, itemId: it.id, orderNo: o.number };
      // D-76 (#266): a cost Management typed by hand for the item (`actualCost`) is what «الأرباح والطلبات» counts for
      // it, whole. From the day it was typed (`actualCostAt`; older ones: from the start), the books take it too: the
      // typed cost less what is already booked for the item for real (its stock and its printers' charges), on its own
      // line («تكلفة مكتوبة بإيدك», 5200; 5500 for a gift). It can be negative: then the real costs booked are more than
      // the typed one, and the books follow the typed one, as the report does.
      const typedDay = it.actualCost != null ? (isDay(it.actualCostAt) ? it.actualCostAt : '0000-00-00') : null;
      const realUpTo = (day) => round2(evs.filter((e) => e.day <= day).reduce((n, e) => n + e.cost, 0));
      const at = (day) => (typedDay && typedDay <= day ? { actual: round2(Number(it.actualCost) - realUpTo(day)) } : estimate(it, evs, day));
      const accOf = (k) => (k === 'actual' ? (it.gift ? '5500' : '5200') : acc(k));
      let prev = at(shipDay);
      const first = Object.entries(prev).filter(([, v]) => v !== 0);
      if (first.length) {
        const total = round2(first.reduce((n, [, v]) => n + v, 0));
        const lines = first.map(([k, v]) => (v > 0 ? dr(accOf(k), v) : cr(accOf(k), -v)));
        if (total > 0) lines.push(cr('2160', total)); else if (total < 0) lines.push(dr('2160', -total));
        if (total !== 0 || lines.length > 1) out.push(entry(`est-${it.id}`, shipDay, `${shipDay}T20:00:01.000Z`, src, prev.actual != null ? L(`Order ${o.number} shipped: the cost typed by hand`, `الطلب ${o.number} اتشحن: التكلفة المكتوبة بإيدك`) : L(`Order ${o.number} shipped: typed costs not recorded yet (estimate)`, `الطلب ${o.number} اتشحن: تكاليف مكتوبة لسه ما اتسجلتش (تقديري)`), lines));
      }
      // Later: the real cost arriving (that part's estimate comes back off), or a cost typed by hand after shipping.
      const later = [...new Set([...evs.filter((e) => e.day > shipDay).map((e) => e.day), ...(typedDay && typedDay > shipDay ? [typedDay] : [])])].sort();
      for (const d of later) {
        const now = at(d);
        const lines = [];
        let back = 0;
        for (const k of new Set([...Object.keys(prev), ...Object.keys(now)])) {
          const diff = round2((prev[k] || 0) - (now[k] || 0));
          if (diff > 0) { lines.push(cr(accOf(k), diff)); back = round2(back + diff); }
          if (diff < 0) { lines.push(dr(accOf(k), -diff)); back = round2(back + diff); }
        }
        if (lines.length) {
          if (back > 0) lines.unshift(dr('2160', back)); else if (back < 0) lines.push(cr('2160', -back));
          const typedNow = typedDay === d && now.actual != null;
          out.push(entry(`est-${it.id}-${d}`, d, `${d}T20:00:02.000Z`, src, typedNow ? L(`Order ${o.number}: cost typed by hand`, `الطلب ${o.number}: تكلفة اتكتبت بإيدك`) : L(`Order ${o.number}: real cost recorded, estimate taken back`, `الطلب ${o.number}: التكلفة الحقيقية اتسجلت، والتقديري اترجع`), lines));
        }
        prev = now;
      }
    }
  }
}

function postReturnedMade(db, out, ctx) {
  for (const l of db.stockLots || []) {
    if (l.source !== 'readyReturn' || l.void || l.voided) continue;
    const v = round2((Number(l.qty) || 0) * (Number(l.unitCost) || 0));
    if (!(v > 0)) continue;
    const parts = cleanCostLines(l.costLines) || itemCostLines(db, l.itemId).lines;
    const lines = [dr(ctx.stockAcc(l.materialId), v), ...parts.map((p) => cr(p.account, p.amount))];
    const gap = round2(v - parts.reduce((n, p) => n + p.amount, 0));
    if (Math.abs(gap) >= EPS) lines.push(gap > 0 ? cr(mk.USED_ACCOUNT.blank, gap) : dr(mk.USED_ACCOUNT.blank, -gap));
    out.push(entry(`rr-${l.id}`, l.date, l.createdAt || l.at, { type: 'stockLot', id: l.id, materialId: l.materialId, itemId: l.itemId || null, orderNo: l.orderNo || '' }, L(`Returned made item kept ${l.orderNo || ''}: ${ctx.materialName(l.materialId)}`, `منتج مرتجع دخل المخزن ${l.orderNo || ''}: ${ctx.materialName(l.materialId)}`), lines));
  }
  for (const n of db.stockNotes || []) {
    if (n.type !== 'return' || n.status === 'cancelled' || n.void) continue;
    (n.lines || []).forEach((x, i) => {
      if (!x || x.to !== 'waste' || !x.made) return;
      const parts = cleanCostLines(x.costLines) || itemCostLines(db, x.itemId || n.itemId).lines;
      const v = round2(parts.reduce((s, p) => s + p.amount, 0));
      if (!(v > 0)) return;
      out.push(entry(`rw-${n.id}-${i}`, n.date, n.at || n.createdAt, { type: 'stockNote', id: n.id, no: n.no || '', orderNo: n.orderNo || '', itemId: x.itemId || n.itemId || null }, L(`Returned made item to waste ${n.orderNo || ''}`, `منتج مرتجع اتحسب هالك ${n.orderNo || ''}`), [dr('5400', v), ...parts.map((p) => cr(p.account, p.amount))]));
    });
  }
}

/** The cash book and expenses (§4 table 3). */
function postCash(db, out) {
  for (const m of db.cashMoves || []) {
    if (m.void) continue;
    const src = { type: 'cashMove', id: m.id, kind: m.kind, receiptNo: m.receiptNo };
    // §4 transfer between places: Dr to-place (amount − fee), Dr 6600 the fee / Cr from-place.
    if (m.kind === 'transfer') {
      const fee = round2(m.fee || 0);
      out.push(entry(`cm-${m.id}`, m.date, m.createdAt, src, L('Transfer between places', 'تحويل بين أماكن الفلوس'), [dr(placeCode(db, m.to) || '1101', round2(m.amount - fee)), dr('6600', fee), cr(placeCode(db, m.from) || '1101', m.amount)]));
      continue;
    }
    const pc = placeCode(db, m.placeId) || '1101';
    // §4 count (not the first): short Dr 6995 / Cr the place; over Dr the place / Cr 4500. A first count after the
    // start date posts the same, flagged start (D-11).
    if (m.kind === 'count') {
      if (!(Math.abs(Number(m.amount) || 0) > EPS)) continue;
      out.push(entry(`cm-${m.id}`, m.date, m.createdAt, { ...src, start: Boolean(m.start) }, m.start ? L('First count of a place', 'أول جرد لمكان فلوس') : L('Cash count difference', 'فرق جرد الفلوس'), m.amount < 0 ? [dr('6995', -m.amount), cr(pc, -m.amount)] : [dr(pc, m.amount), cr('4500', m.amount)]));
      continue;
    }
    const a = round2(Math.abs(m.amount));
    // §4 deposit / withdrawal by reason: capital Cr 3100 / 3200 and drawings Dr 3110 / 3210 by partnerId (none: 50 / 50,
    // D-10); income Cr 4500; fees Dr 6600; other ± 6950.
    const reason = m.reason || 'other';
    let other;
    if (reason === 'capital' || reason === 'drawings') {
      const key = reason === 'capital' ? 'capital' : 'drawings';
      const who = partnerOf(m.partnerId);
      if (who) other = [{ account: who[key], share: 1 }];
      else other = PARTNERS.map((p) => ({ account: p[key], share: p.share, flag: 'noPartner' }));
    } else if (reason === 'income') other = [{ account: '4500', share: 1 }];
    else if (reason === 'fees') other = [{ account: '6600', share: 1 }];
    else other = [{ account: '6950', share: 1 }];
    // (Shares in piastres, so they add up exactly.)
    const parts = other.map((o) => ({ ...o, amount: round2(Math.floor(a * o.share * 100) / 100) }));
    parts[parts.length - 1].amount = round2(a - parts.slice(0, -1).reduce((n, x) => n + x.amount, 0));
    const lines = m.kind === 'deposit'
      ? [dr(pc, a), ...parts.map((x) => cr(x.account, x.amount, x.flag ? { flag: x.flag } : {}))]
      : [...parts.map((x) => dr(x.account, x.amount, x.flag ? { flag: x.flag } : {})), cr(pc, a)];
    const memo = m.kind === 'deposit' ? L(`Deposit (${reason})`, 'إيداع') : L(`Withdrawal (${reason})`, 'سحب');
    out.push(entry(`cm-${m.id}`, m.date, m.createdAt, { ...src, reason, partnerId: m.partnerId || null }, memo, lines));
  }
  // §4 expense: Dr the category's account / Cr the place; with no place Cr 2500, and «اتدفع» later Dr 2500 / Cr the
  // place (§5.3). «شحن» settles 2500 instead of counting the courier twice (D-9).
  for (const e of db.expenses || []) {
    if (e.void) continue;
    const acc = expenseAccount(db, e.category);
    const src = { type: 'expense', id: e.id, category: e.category, receiptNo: e.receiptNo };
    const memo = L(`Expense: ${e.description || e.category}`, `مصروف: ${e.description || categoryOf(db, e.category).name.ar}`);
    if (e.placeId) out.push(entry(`exp-${e.id}`, e.date, e.createdAt, src, memo, [dr(acc, e.amount), cr(placeCode(db, e.placeId) || '1101', e.amount)]));
    else {
      out.push(entry(`exp-${e.id}`, e.date, e.createdAt, src, memo, [dr(acc, e.amount), cr('2500', e.amount)]));
      // «اتدفع» later: a place and a day (§5.3).
      if (e.paid && e.paid.placeId) out.push(entry(`exp-${e.id}-paid`, e.paid.date, e.paid.at, { ...src, paid: true, receiptNo: e.paid.receiptNo }, L(`Paid: ${e.description || e.category}`, `اتدفع: ${e.description || categoryOf(db, e.category).name.ar}`), [dr('2500', e.amount), cr(placeCode(db, e.paid.placeId) || '1101', e.amount)]));
    }
  }
}

/**
 * Stored entries (plan §2, §4 "Opening balances"): manual ones («قيد يدوي», Management only), balanced when saved
 * (cleanManual); a voided one makes nothing. The opening is applied apart (see build and openingLines).
 */
function postManual(db, out) {
  for (const m of ((db.books || {}).manual) || []) {
    if (m.void) continue;
    out.push(entry(`man-${m.id}`, m.date, m.createdAt, { type: 'manual', id: m.id }, L(m.memo || 'Manual entry', m.memo || 'قيد يدوي'), m.lines.map((l) => ({ account: l.account, debit: l.debit || 0, credit: l.credit || 0, ...(l.party ? { party: l.party } : {}), ...(l.name ? { name: l.name } : {}) }))));
  }
}

/** Rules added by later stages (receipts, boxes, cheques, payroll, assets): each (db, out, ctx). */
const EXTRA_RULES = [];
const addRule = (fn) => { EXTRA_RULES.push(fn); };

/** The accounts the system keeps by itself: their opening is worked out from the records before the start date. */
// (wh: 2120 «بضاعة وصلت ولم تصل فاتورتها» too: the system keeps it, from the warehouse's receipt notes. W-32.)
// (D-73: each stock kind's account, and 1300 itself for an old line typed to it before the split.)
const AUTO_OPENING = ['1300', ...GROUPS['1300'], '1320', '2300', '2310', '2320', '2120'];

/**
 * The books of a shop: { startDate, entries (dated ≥ start, oldest first), opening (the entry dated start), auto
 * (worked-out opening amounts), accounts }. Cached by `stamp` (the store's file stamp).
 */
let cache = { stamp: null, month: null, books: null };
/**
 * #184 (Management, 2 Dec 2026): the day an order's work becomes a cost: the day it shipped (its sale's day), or the day
 * it was cancelled; not before the work's own day. Null while the order is neither shipped nor cancelled (the work
 * waits in 1320 «شغل تحت التنفيذ»).
 */
function settleDay(order, day) {
  const at = order.cancelled ? (order.cancelled.at || null) : (order.shipment && order.shipment.shippedAt) || null;
  if (!at) return null;
  const d = dayOf(at);
  return d > day ? d : day;
}

function build(db, { stamp = null } = {}) {
  // (The month too: a machine's monthly part is worked out up to the current month, so a new month needs a new read.)
  const month = dayOf(new Date().toISOString()).slice(0, 7);
  if (stamp && cache.stamp === stamp && cache.month === month && cache.books) return cache.books;
  const books = db.books || {};
  const startDate = isDay(books.startDate) ? books.startDate : null;
  const items = new Map();
  for (const o of db.orders || []) for (const it of o.items || []) items.set(it.id, { item: it, order: o });
  // (#270: a gift extra from stock follows its order's sale too: its use waits in 1320 until the order ships.)
  for (const o of db.orders || []) for (const ex of o.extras || []) if (ex && ex.id && !items.has(ex.id)) items.set(ex.id, { item: { id: ex.id, gift: true, extra: true }, order: o });
  const names = new Map(finance.partiesOf(db).map((p) => [p.id, p.name]));
  const mats = new Map((db.materials || []).map((m) => [m.id, m.name]));
  // (D-73: each stock item's kind, read once per build.)
  const kinds = new Map();
  const kindOf = (id) => { if (!kinds.has(id)) kinds.set(id, kindOfMaterial(db, id)); return kinds.get(id); };
  const ctx = { items, orderBal: new Map(), partyName: (id) => names.get(id) || id || '', materialName: (id) => mats.get(id) || id || '', kindOf, stockAcc: (id) => mk.stockAccount(kindOf(id)), usedAcc: (id) => mk.usedAccount(kindOf(id)) };
  let all = [];
  postOrders(db, all, ctx);
  postPayables(db, all, ctx);
  postCash(db, all);
  postManual(db, all);
  for (const rule of EXTRA_RULES) rule(db, all, ctx);
  all = all.filter(Boolean);
  // (D-73: a rule that still names the group 1300 for a stock item's stock lands on that item's kind's account. Only an
  // old line typed by hand to 1300 (a manual entry) stays on 1300 itself.)
  for (const e of all) {
    const mid = e.source && e.source.materialId;
    if (!mid || e.source.type === 'manual') continue;
    if (e.lines.some((l) => l.account === '1300')) e.lines = e.lines.map((l) => (l.account === '1300' ? { ...l, account: ctx.stockAcc(mid) } : l));
  }
  // Before the start date: only the worked-out opening of the accounts the system keeps (D-8).
  const auto = {};
  const entries = [];
  for (const e of all) {
    if (startDate && e.date < startDate) {
      for (const l of e.lines) if (AUTO_OPENING.includes(l.account)) auto[l.account] = round2((auto[l.account] || 0) + l.debit - l.credit);
      continue;
    }
    entries.push(e);
  }
  for (const k of Object.keys(auto)) if (Math.abs(auto[k]) < EPS) delete auto[k];
  entries.push(...yearCloses(db, entries));
  let opening = null;
  if (startDate) {
    const lines = openingLines(db, auto);
    if (lines.length) opening = { id: 'opening', date: startDate, at: startDate, source: { type: 'opening', id: 'opening' }, memo: L('Opening balances', 'أرصدة أول المدة'), lines };
  }
  const list = (opening ? [opening, ...entries] : entries).sort((a, b) => a.date.localeCompare(b.date) || (a.id === 'opening' ? -1 : b.id === 'opening' ? 1 : String(a.at || '').localeCompare(String(b.at || ''))) || a.id.localeCompare(b.id));
  const out = { startDate, closedThrough: books.closedThrough || null, entries: list, opening, auto, accounts: chart(db), orderBal: ctx.orderBal };
  if (stamp) cache = { stamp, month, books: out };
  return out;
}
/**
 * «قفل السنة» The year close (plan §4 "Year close"; D-53): for each year in `books.yearClosed`, one entry dated its 31
 * December moves every income, cost and expense account's balance of that year to 3300 «أرباح محتجزة». Worked out on
 * each read from the year's entries, so it always matches them. The income statement reads a closed year as it was
 * before its close (incomeStatement leaves these entries out); the balance sheet shows the profit in 3300.
 */
function yearCloses(db, entries) {
  const years = [...new Set(((db.books || {}).yearClosed) || [])].filter((y) => /^\d{4}$/.test(y)).sort();
  if (!years.length) return [];
  const kinds = new Map(chart(db).map((a) => [a.code, a.kind]));
  const out = [];
  for (const y of years) {
    const sums = new Map();
    for (const e of entries) {
      if (e.date.slice(0, 4) !== y) continue;
      for (const l of e.lines) if (['income', 'cost', 'expense'].includes(kinds.get(l.account))) sums.set(l.account, round2((sums.get(l.account) || 0) + l.debit - l.credit));
    }
    const lines = [];
    let profit = 0;
    for (const [code, v] of [...sums.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      if (Math.abs(v) < EPS) continue;
      lines.push(v > 0 ? cr(code, v) : dr(code, -v));
      profit = round2(profit - v);
    }
    if (!lines.length) continue;
    if (Math.abs(profit) >= EPS) lines.push(profit > 0 ? cr('3300', profit) : dr('3300', -profit));
    out.push(entry(`yc-${y}`, `${y}-12-31`, `${y}-12-31T23:59:59.000Z`, { type: 'yearClose', id: y }, L(`Year ${y} closed: the profit to retained profit`, `قفل سنة ${y}: المكسب للأرباح المحتجزة`), lines));
  }
  return out;
}
/** The opening entry's lines: what Management typed plus the worked-out ones. */
function openingLines(db, auto) {
  const typed = (((db.books || {}).opening || {}).lines) || [];
  const lines = typed.map((l) => (l.side === 'credit' ? cr(l.account, l.amount, l.party ? { party: l.party } : l.name ? { name: l.name } : {}) : dr(l.account, l.amount, l.party ? { party: l.party } : l.name ? { name: l.name } : {})));
  for (const [acc, v] of Object.entries(auto)) lines.push(v >= 0 ? dr(acc, v, { auto: true }) : cr(acc, -v, { auto: true }));
  return lines.map((l) => ({ ...l, debit: round2(l.debit), credit: round2(l.credit) })).filter((l) => l.debit > 0 || l.credit > 0);
}
/** The opening as typed is balanced with the worked-out lines? { debit, credit, diff, balanced }. */
function openingCheck(db, typedLines, auto) {
  const lines = [...typedLines.map((l) => (l.side === 'credit' ? { debit: 0, credit: l.amount } : { debit: l.amount, credit: 0 })), ...Object.values(auto || {}).map((v) => (v >= 0 ? { debit: v, credit: 0 } : { debit: 0, credit: -v }))];
  const debit = round2(lines.reduce((n, l) => n + l.debit, 0));
  const credit = round2(lines.reduce((n, l) => n + l.credit, 0));
  return { debit, credit, diff: round2(debit - credit), balanced: Math.abs(debit - credit) < EPS };
}
/** The worked-out opening for a start date not saved yet (the setup screen asks before saving). */
function autoOpeningFor(db, startDate) {
  return build({ ...db, books: { ...(db.books || {}), startDate, opening: null } }).auto;
}

/**
 * Opening lines as sent by «إعداد الدفاتر»: { places: { placeId: amount }, owedToUs: [{ name, amount }],
 * parties: { partyId: amount }, capital: { ezzat, sherif }, other?: [{ account, amount, side }] }. { lines } | { error }.
 */
function cleanOpening(db, body) {
  const b = body && typeof body === 'object' ? body : {};
  const lines = [];
  const amt = (v) => (v === '' || v == null ? 0 : finance.amountOf(v, { min: 0 }));
  for (const [pid, v] of Object.entries(b.places || {})) {
    const code = placeCode(db, pid);
    const a = amt(v);
    if (!code || a === undefined) return { error: code ? 'badAmount' : 'badPlace' };
    if (a > 0) lines.push({ account: code, amount: a, side: 'debit', place: pid });
  }
  // (Stage 2: the money in each sub-box on the start day.)
  for (const [bid, v] of Object.entries(b.boxes || {})) {
    const code = boxCode(db, bid);
    const a = amt(v);
    if (!code || a === undefined) return { error: code ? 'badAmount' : 'boxGone' };
    if (a > 0) lines.push({ account: code, amount: a, side: 'debit', box: bid });
  }
  for (const x of Array.isArray(b.owedToUs) ? b.owedToUs.slice(0, 50) : []) {
    const a = amt(x && x.amount);
    if (a === undefined) return { error: 'badAmount' };
    if (a > 0) lines.push({ account: '1350', amount: a, side: 'debit', name: text(x.name, 80) });
  }
  const parties = new Map(finance.partiesOf(db).map((p) => [p.id, p]));
  for (const [pid, v] of Object.entries(b.parties || {})) {
    if (!parties.has(pid)) return { error: 'badParty' };
    const a = amt(v);
    if (a === undefined) return { error: 'badAmount' };
    if (a > 0) lines.push({ account: partyCode(pid), amount: a, side: 'credit', party: pid });
  }
  for (const p of PARTNERS) {
    const a = amt((b.capital || {})[p.id]);
    if (a === undefined) return { error: 'badAmount' };
    if (a > 0) lines.push({ account: p.capital, amount: a, side: 'credit', partner: p.id });
  }
  const codes = new Set(chart(db).map((a) => a.code));
  for (const x of Array.isArray(b.other) ? b.other.slice(0, 50) : []) {
    const a = amt(x && x.amount);
    if (!x || !codes.has(String(x.account)) || AUTO_OPENING.includes(String(x.account)) || isGroup(String(x.account)) || a === undefined || !['debit', 'credit'].includes(x.side)) return { error: 'badOpening' };
    if (a > 0) lines.push({ account: String(x.account), amount: a, side: x.side, ...(x.party ? { party: String(x.party) } : {}), ...(x.name ? { name: text(x.name, 80) } : {}) });
  }
  return { lines };
}

/** A manual entry as sent: { date, memo, lines: [{ account, debit?, credit?, party? }] }; balanced. { manual } | { error }. */
function cleanManual(db, body) {
  const b = body && typeof body === 'object' ? body : {};
  if (!isDay(b.date)) return { error: 'badDate' };
  const memo = text(b.memo, 200);
  if (!memo) return { error: 'manualMemo' };
  if (!Array.isArray(b.lines) || b.lines.length < 2 || b.lines.length > 30) return { error: 'manualLines' };
  const codes = new Set(chart(db).map((a) => a.code));
  const lines = [];
  for (const l of b.lines) {
    // (D-73: a group (1300 «المخزون») is not picked for a new entry: one of its kinds' accounts is.)
    if (!l || !codes.has(String(l.account)) || isGroup(String(l.account))) return { error: 'badAccount' };
    const d = l.debit === '' || l.debit == null ? 0 : finance.amountOf(l.debit, { min: 0 });
    const c = l.credit === '' || l.credit == null ? 0 : finance.amountOf(l.credit, { min: 0 });
    if (d === undefined || c === undefined || (d > 0) === (c > 0)) return { error: 'manualLine' };
    lines.push({ account: String(l.account), debit: d, credit: c, ...(l.party ? { party: text(l.party, 80) } : {}) });
  }
  const sd = round2(lines.reduce((n, l) => n + l.debit, 0));
  const sc = round2(lines.reduce((n, l) => n + l.credit, 0));
  if (Math.abs(sd - sc) > EPS) return { error: 'manualUnbalanced', diff: round2(sd - sc) };
  return { manual: { date: b.date, memo, lines } };
}

// ---------- Month lock ----------
/** A day in a closed month (books.closedThrough 'YYYY-MM'): records dated then are refused. */
const locked = (db, day) => {
  const c = (db.books || {}).closedThrough;
  return Boolean(c && /^\d{4}-\d{2}$/.test(c) && isDay(day) && day.slice(0, 7) <= c);
};

// ---------- Reports ----------
const accountMap = (books) => new Map(books.accounts.map((a) => [a.code, a]));
const kindOf = (books, code) => {
  const a = accountMap(books).get(code);
  if (a) return a.kind;
  const d = String(code)[0];
  return { 1: 'asset', 2: 'liability', 3: 'equity', 4: 'income', 5: 'cost', 6: 'expense' }[d] || 'expense';
};
/** An account's balance on its normal side (debit for assets, costs, expenses; credit for the rest). */
const signed = (books, code, debit, credit) => (DEBIT_KINDS.has(kindOf(books, code)) ? round2(debit - credit) : round2(credit - debit));
const inRange = (e, from, to) => (!from || e.date >= from) && (!to || e.date <= to);

/** Totals per account in a period (and before it): { code: { before, debit, credit, after } } (raw debit − credit). */
function totals(books, { from = null, to = null } = {}) {
  const t = new Map();
  const get = (c) => { if (!t.has(c)) t.set(c, { before: 0, debit: 0, credit: 0 }); return t.get(c); };
  for (const e of books.entries) {
    if (to && e.date > to) continue;
    const before = from && e.date < from;
    for (const l of e.lines) {
      const x = get(l.account);
      if (before) x.before = round2(x.before + l.debit - l.credit);
      else { x.debit = round2(x.debit + l.debit); x.credit = round2(x.credit + l.credit); }
    }
  }
  for (const x of t.values()) x.after = round2(x.before + x.debit - x.credit);
  // (D-73: a group's row is its members' and its own lines added up, marked `group`; `own` keeps its own lines alone, so
  // the trial balance counts each line once. `t.get('1300').after` is the whole stock, as the warehouse's report reads.)
  for (const [g, members] of Object.entries(GROUPS)) {
    const rows = [t.get(g), ...members.map((c) => t.get(c))].filter(Boolean);
    if (!rows.length) continue;
    const own = t.get(g) || { before: 0, debit: 0, credit: 0, after: 0 };
    const sum = (k) => round2(rows.reduce((n, x) => n + x[k], 0));
    t.set(g, { before: sum('before'), debit: sum('debit'), credit: sum('credit'), after: sum('after'), group: true, own: { before: own.before, debit: own.debit, credit: own.credit, after: own.after } });
  }
  return t;
}

/** «ميزان المراجعة» Trial balance for a period: every account with movement, debit = credit. */
function trialBalance(books, range = {}) {
  const t = totals(books, range);
  const am = accountMap(books);
  // (D-73: the accounts lines are posted to; a group shows only the old lines typed to it by hand, named so.)
  const rows = [...t.entries()].map(([code, x]) => [code, x.group ? x.own : x, Boolean(x.group)]).filter(([, x]) => x.before || x.debit || x.credit).map(([code, x, group]) => {
    const a = am.get(code) || { code, name: L(code, code), kind: kindOf(books, code) };
    const close = x.after;
    return { code, name: group ? L(`${a.name.en}: typed before the split by kind`, `${a.name.ar}: قيود قبل التقسيم حسب النوع`) : a.name, kind: a.kind, opening: x.before, debit: x.debit, credit: x.credit, closingDebit: close > 0 ? close : 0, closingCredit: close < 0 ? -close : 0, ...(PARENT.has(code) ? { parent: PARENT.get(code) } : {}) };
  }).sort(byCode);
  const sum = (k) => round2(rows.reduce((n, r) => n + r[k], 0));
  return { rows, debit: sum('debit'), credit: sum('credit'), closingDebit: sum('closingDebit'), closingCredit: sum('closingCredit'), balanced: Math.abs(sum('debit') - sum('credit')) < 0.01 && Math.abs(sum('closingDebit') - sum('closingCredit')) < 0.01 };
}

/** «قائمة الدخل» Income statement for a period: income, cost of sales, gross, expenses, net, the partners' shares. */
function incomeStatement(books, range = {}) {
  // (A closed year is read as it was before its close: the close's entry is left out here. D-53.)
  if (books.entries.some((e) => e.source && e.source.type === 'yearClose')) books = { ...books, entries: books.entries.filter((e) => !(e.source && e.source.type === 'yearClose')) };
  const t = totals(books, range);
  const am = accountMap(books);
  const rowsOf = (kind) => [...t.entries()].filter(([c]) => kindOf(books, c) === kind).map(([code, x]) => {
    const a = am.get(code) || { name: L(code, code) };
    // Income on its credit side, costs and expenses on their debit side; a minus account shows as a minus.
    const v = kind === 'income' ? round2(x.credit - x.debit) : round2(x.debit - x.credit);
    return { code, name: a.name, amount: v, minus: Boolean(a.minus) };
  }).filter((r) => Math.abs(r.amount) > EPS).sort((a, b) => a.code.localeCompare(b.code));
  const income = rowsOf('income');
  const cost = rowsOf('cost');
  const expense = rowsOf('expense').sort((a, b) => b.amount - a.amount);
  const sum = (rows) => round2(rows.reduce((n, r) => n + r.amount, 0));
  const revenue = sum(income);
  const costTotal = sum(cost);
  const gross = round2(revenue - costTotal);
  const expenses = sum(expense);
  const net = round2(gross - expenses);
  // (The yearly close takes the profit out of these accounts: a closed year's statement is read before its close.)
  return { from: range.from || null, to: range.to || null, income, revenue, cost, costTotal, gross, expense, expenses, net, partners: PARTNERS.map((p) => ({ id: p.id, name: p.name, share: p.share, amount: round2(net * p.share) })) };
}

/** «الميزانية» Balance sheet on a day: what we have, what we owe, the partners' equity (with this period's profit). */
function balanceSheet(books, { to = null } = {}) {
  const t = totals(books, { to });
  const am = accountMap(books);
  // (D-73: a group (1300 «المخزون») shows with its total, its members under it (`parent`); the totals count the group
  // row, never its members again. An old line typed to the group itself is one more row under it, `own`.)
  const rowsOf = (kind) => [...t.entries()].filter(([c]) => kindOf(books, c) === kind).flatMap(([code, x]) => {
    const a = am.get(code) || { name: L(code, code) };
    const amt = (v) => signed(books, code, v > 0 ? v : 0, v < 0 ? -v : 0);
    const row = { code, name: a.name, amount: amt(x.after), minus: Boolean(a.minus), ...(x.group ? { group: true } : {}), ...(PARENT.has(code) ? { parent: PARENT.get(code) } : {}) };
    if (!x.group || Math.abs(x.own.after) < EPS) return [row];
    return [row, { code, name: L(`${a.name.en}: typed before the split by kind`, `${a.name.ar}: قيود قبل التقسيم حسب النوع`), amount: amt(x.own.after), minus: false, parent: code, own: true }];
  }).filter((r, _, all) => Math.abs(r.amount) > EPS || (r.group && all.some((m) => m.parent === r.code && Math.abs(m.amount) > EPS))).sort((a, b) => byCode(a, b) || (a.own ? 1 : 0) - (b.own ? 1 : 0));
  const assets = rowsOf('asset');
  const liabilities = rowsOf('liability');
  const equity = rowsOf('equity');
  // The profit not closed into 3300 yet: every income, cost and expense up to the day.
  let profit = 0;
  for (const [c, x] of t.entries()) {
    const k = kindOf(books, c);
    if (k === 'income') profit -= x.after;
    else if (k === 'cost' || k === 'expense') profit -= x.after;
  }
  profit = round2(profit);
  const sum = (rows) => round2(rows.filter((r) => !r.parent).reduce((n, r) => n + r.amount, 0));
  const totalAssets = sum(assets);
  const totalLiabilities = sum(liabilities);
  const totalEquity = round2(sum(equity) + profit);
  return { to, assets, liabilities, equity, profit, totalAssets, totalLiabilities, totalEquity, balanced: Math.abs(totalAssets - totalLiabilities - totalEquity) < 0.01 };
}

/**
 * «دفتر الأستاذ» One account's lines in a period with the running balance (normal side), each with its source.
 * `party` narrows a sub-ledger. `redact` (anyone without `payroll`): salaries' lines become one line per month.
 */
function accountLedger(books, code, { from = null, to = null, party = null, redact = false, own = false } = {}) {
  let opening = 0;
  const lines = [];
  // (D-73: a group's ledger is every line of its members and its own, each saying its account.)
  // (`own`: only the lines posted to the group itself, as the trial balance lists it.)
  const inside = isGroup(code) && !own ? new Set([code, ...GROUPS[code]]) : null;
  for (const e of books.entries) {
    if (to && e.date > to) continue;
    for (const [i, l] of e.lines.entries()) {
      if ((inside ? !inside.has(l.account) : l.account !== code) || (party && l.party !== party)) continue;
      const v = signed(books, code, l.debit, l.credit);
      if (from && e.date < from) { opening = round2(opening + v); continue; }
      lines.push({ entryId: e.id, line: i, date: e.date, at: e.at, memo: e.memo, source: e.source, debit: l.debit, credit: l.credit, ...(inside ? { account: l.account } : {}), ...(l.party ? { party: l.party } : {}), ...(l.name ? { name: l.name } : {}), ...(l.flag || e.flag ? { flag: l.flag || e.flag } : {}), ...(l.auto ? { auto: true } : {}) });
    }
  }
  let out = lines;
  if (redact && PAYROLL_ACCOUNTS.has(code)) out = monthly(lines);
  let bal = opening;
  out = out.map((l) => { bal = round2(bal + signed(books, code, l.debit, l.credit)); return { ...l, balance: bal }; });
  const a = accountMap(books).get(code) || { code, name: L(code, code), kind: kindOf(books, code) };
  return { account: { code, name: a.name, kind: a.kind, minus: Boolean(a.minus), ...(inside ? { group: true, members: GROUPS[code] } : {}) }, from, to, opening, lines: out, closing: bal, debit: round2(out.reduce((n, l) => n + l.debit, 0)), credit: round2(out.reduce((n, l) => n + l.credit, 0)) };
}
/** The accounts whose lines may name a person's pay: shown to Finance as «مرتبات <الشهر>», one line per month (§7). */
const PAYROLL_ACCOUNTS = new Set(['6300', '2400']);
const PAYROLL_SOURCES = new Set(['payroll', 'salaryPaid', 'advance', 'payrollBack']);
// (Folded per DAY, not per month (main chat's review of #181, D-55): a month folded onto its last date moved advances,
// payments and even the opening balances, so Finance's balance sheet on a day mid-month was wrong. A day keeps every
// date right and still shows no name, no person and no description.)
function monthly(lines) {
  const by = new Map();
  for (const l of lines) {
    const m = l.date;
    const x = by.get(m) || { entryId: `salaries-${m}`, date: m, memo: { en: `Salaries ${m.slice(0, 7)}`, ar: `مرتبات ${m.slice(0, 7)}` }, source: { type: 'salaries', id: m }, debit: 0, credit: 0, salaries: true };
    x.debit = round2(x.debit + l.debit);
    x.credit = round2(x.credit + l.credit);
    by.set(m, x);
  }
  return [...by.values()].sort((a, b) => a.date.localeCompare(b.date));
}
/**
 * The books as a person without `payroll` may read them (D-19): every entry that touches pay (the salaries' accounts
 * 6300 and 2400, or a payroll record) is folded with the others of its month into ONE entry «مرتبات <الشهر>», its
 * lines summed per account, with no name, no person and no description. So the journal, the ledger, the reports and
 * the Excel can never show what one person earns: there is nothing per person left to show.
 */
// (D-55, the main chat's review of #181: folded per DAY, so every date stays right; and the opening balances, a year's
// close and a manual entry are never folded: they keep their own date and lines, only a name or person on a pay line
// is taken off.)
const KEEP_WHOLE = new Set(['opening', 'yearClose', 'manual']);
function redactBooks(books) {
  const touches = (e) => PAYROLL_SOURCES.has(e.source && e.source.type) || e.lines.some((l) => PAYROLL_ACCOUNTS.has(l.account));
  const months = new Map();
  const entries = [];
  for (const e of books.entries) {
    if (!touches(e)) { entries.push(e); continue; }
    if (KEEP_WHOLE.has(e.source && e.source.type)) {
      entries.push({ ...e, lines: e.lines.map((l) => {
        if (!PAYROLL_ACCOUNTS.has(l.account)) return l;
        const { name, party, ...rest } = l; // eslint-disable-line no-unused-vars
        return rest;
      }) });
      continue;
    }
    const m = e.date;
    let x = months.get(m);
    if (!x) {
      x = { id: `salaries-${m}`, date: e.date, at: e.at, source: { type: 'salaries', id: m }, memo: L(`Salaries ${m.slice(0, 7)}`, `مرتبات ${m.slice(0, 7)}`), sums: new Map() };
      months.set(m, x);
      entries.push(x);
    }
    if (String(e.at || '') > String(x.at || '')) x.at = e.at;
    for (const l of e.lines) {
      const k = l.account;
      const v = x.sums.get(k) || { debit: 0, credit: 0 };
      v.debit = round2(v.debit + l.debit);
      v.credit = round2(v.credit + l.credit);
      x.sums.set(k, v);
    }
  }
  for (const x of months.values()) {
    // (Per account, the net on its side: what the month moved, as one line.)
    x.lines = [...x.sums.entries()].map(([account, v]) => {
      const net = round2(v.debit - v.credit);
      return { account, debit: net > 0 ? net : 0, credit: net < 0 ? -net : 0, salaries: true };
    }).filter((l) => l.debit > 0 || l.credit > 0);
    delete x.sums;
  }
  const kept = entries.filter((e) => e.lines.length).sort((a, b) => a.date.localeCompare(b.date) || (a.id === 'opening' ? -1 : b.id === 'opening' ? 1 : String(a.at || '').localeCompare(String(b.at || ''))) || a.id.localeCompare(b.id));
  return { ...books, entries: kept, redacted: true };
}

/** A period by its chip: this month, last month, this year, or from–to. */
function periodRange(period, { from, to } = {}, today = dayOf(new Date().toISOString())) {
  const [Y, M] = today.split('-').map(Number);
  const last = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (period === 'lastMonth') {
    const y = M === 1 ? Y - 1 : Y;
    const m = M === 1 ? 12 : M - 1;
    return { from: `${y}-${pad2(m)}-01`, to: `${y}-${pad2(m)}-${pad2(last(y, m))}` };
  }
  if (period === 'year') return { from: `${Y}-01-01`, to: today };
  if (period === 'custom') return { from: isDay(from) ? from : null, to: isDay(to) ? to : null };
  if (period === 'all') return { from: null, to: today };
  return { from: `${Y}-${pad2(M)}-01`, to: today };
}

/** Where the money is now: each place and box with its balance from the books. */
function moneyNow(db, books, to = null) {
  const t = totals(books, { to });
  const places = finance.placesOf(db).map((p, i) => ({ id: p.id, kind: p.kind, name: p.name, code: `11${pad2(i + 1)}`, archived: Boolean(p.archived), balance: round2(((t.get(`11${pad2(i + 1)}`) || {}).after) || 0) })).filter((p) => !p.archived || Math.abs(p.balance) > EPS);
  const boxes = (db.boxes || []).map((b, i) => ({ id: b.id, name: b.name, holderStaffId: b.holderStaffId, code: `11${50 + i}`, closed: Boolean(b.closedAt), balance: round2(((t.get(`11${50 + i}`) || {}).after) || 0) })).filter((b) => !b.closed);
  const sum = (l) => round2(l.reduce((n, x) => n + x.balance, 0));
  return { places, boxes, placesTotal: sum(places), boxesTotal: sum(boxes), total: round2(sum(places) + sum(boxes)) };
}

/** Void a money record (§5.2: never deleted; a receipt keeps its number and shows «ملغي»). Returns the record or null. */
const VOIDABLE = { expense: 'expenses', supPayment: 'supPayments', supReturn: 'supReturns', cashMove: 'cashMoves' };
function voidRecord(db, kind, id, who = {}, why = '') {
  const list = db[VOIDABLE[kind]] || [];
  const r = list.find((x) => x.id === id && !x.void);
  if (!r) return null;
  r.void = { at: new Date().toISOString(), by: who.by || null, byName: who.byName || '', ...(why ? { why: text(why, 200) } : {}) };
  return r;
}

/**
 * The store.db collections the books add (docs/accounting/how-it-works.md §3 describes each; test/acct-docs.test.js
 * checks that every one written by a books file is listed here and described there).
 */
const COLLECTIONS = ['books', 'expenseCategories', 'monthlyDue', 'manualReceipts', 'receiptPhotos', 'boxes', 'boxMoves', 'boxExpenses', 'cheques', 'employees', 'advances', 'payrolls', 'assets'];

/**
 * What each item has really used, as the books take it (D-76): its stock taken out for it, and its printers' and
 * workshops' charges. Map itemId → [{ day, stock | house, cost }]. `partOf(materialId)`: the stock part it is.
 */
function realEvents(db, partOf = () => 'blank') {
  const events = new Map();
  const add = (id, e) => { if (!events.has(id)) events.set(id, []); events.get(id).push(e); };
  for (const m of db.stockMoves || []) if (m.kind === 'use' && m.itemId && !m.undone && Number(m.cost) > 0) add(m.itemId, { day: m.date || dayOf(m.createdAt || m.at), stock: partOf(m.materialId), cost: Number(m.cost) || 0 });
  // (QA #330: a remake at our cost («علينا إحنا») is marked `again`: it is added on top of the first making and does not
  // take its estimate back.)
  const items = new Map();
  for (const o of db.orders || []) for (const it of o.items || []) if (it && it.id) items.set(it.id, it);
  const again = (c) => require('./accounting').remakeCharge(items.get(c.itemId), c);
  for (const c of db.jobCharges || []) if (!c.void && Number(c.amount) > 0) add(c.itemId, { day: c.date || dayOf(c.createdAt), house: !c.jobId ? 'whole' : c.process === 'embroidery' ? 'emb' : 'print', cost: Number(c.amount) || 0, ...(again(c) ? { again: true } : {}) });
  return events;
}
/** What an item has really used so far (the figure the books take off a typed cost, D-76; #298's warning). */
const realBooked = (db, itemId) => round2((realEvents(db).get(itemId) || []).reduce((n, e) => n + e.cost, 0));

module.exports = {
  realEvents,
  realBooked,
  COLLECTIONS, PARTNERS, partnerOf, KINDS, FIXED, DEFAULT_CATEGORIES, AUTO_OPENING, PAYROLL_ACCOUNTS, VOIDABLE,
  GROUPS, isGroup, NO_KIND_ACCOUNT, OLD_CATEGORY, stockAccountOf, usedAccountOf, kindOfMaterial, itemCostLines, // (D-73)
  round2, categoriesOf, categoryOf, cleanCategories, nextCategoryCode, chart, placeCode, boxCode, partyCode, expenseAccount,
  entry, dr, cr, move, build, addRule, openingLines, openingCheck, autoOpeningFor, cleanOpening, cleanManual, locked,
  totals, trialBalance, incomeStatement, balanceSheet, accountLedger, redactBooks, periodRange, moneyNow, voidRecord, signed, kindOf,
  FIXED_CODES, // wh: stage 4 (a customer return goes back to the account it was used to)
  _clearCache: () => { cache = { stamp: null, month: null, books: null }; },
};
