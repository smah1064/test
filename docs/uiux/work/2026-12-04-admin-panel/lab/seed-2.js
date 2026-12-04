#!/usr/bin/env node
'use strict';
/*
 * Seed 2: the final golden test data (task 2026-12-04-admin-panel): warehouse, money, what we owe, marketing.
 *
 *   node seed-2.js <port> [part ...]      parts: money suppliers warehouse owe marketing   (default: all, in that order)
 *
 * Run it against a server on a FRESH COPY of golden-1 (seed 1's data), started as README.md says. It uses the site's own
 * routes wherever it can; the dates it cannot set are moved afterwards by seed-2-dates.js (server stopped).
 * It never stops at a failed step: every step is logged ("ok" or "FAILED <why>") and the run ends with the list of
 * failures, so a part that the site refuses is reported, not hidden.
 * All names, numbers and addresses are made up. Local test values only.
 */
const fs = require('fs');
const path = require('path');
const REPO = path.resolve(__dirname, '../../../../..');
const sharp = require(path.join(REPO, 'node_modules/sharp'));

const PORT = process.argv[2];
if (!/^\d+$/.test(PORT || '')) { console.error('usage: node seed-2.js <port> [money|suppliers|warehouse|owe|marketing ...]'); process.exit(2); }
const PARTS = process.argv.slice(3).length ? process.argv.slice(3) : ['money', 'suppliers', 'warehouse', 'shop', 'stock', 'returns', 'owe', 'marketing'];
const base = `http://127.0.0.1:${PORT}`;
const PASS = 'golden-test-2026';
const TODAY = '2026-12-04';
const dayMs = 864e5;
/** The day n days before today (the story's "today" is 4 Dec 2026). */
const ago = (n) => new Date(Date.parse(TODAY + 'T12:00:00Z') - n * dayMs).toISOString().slice(0, 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const T = {};
const failures = [];
const marks = [];   // { kind, id, day }: what seed-2-dates.js moves (records the site stamps with "now")
let where = 'start';
async function login(u) {
  if (T[u]) return T[u];
  const r = await fetch(base + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': 'ar' }, body: JSON.stringify({ username: u, password: PASS }) });
  const j = await r.json();
  if (!j.token) throw new Error('cannot sign in as ' + u + ': ' + JSON.stringify(j));
  return (T[u] = j.token);
}
/** One call as a team member (`who`, default mona). Returns { status, body }. Throws when not fine (status >= 400). */
async function call(who, method, p, body, o = {}) {
  const token = await login(who);
  const raw = Buffer.isBuffer(body);
  const r = await fetch(base + p, {
    method, headers: { 'Content-Type': raw ? (o.type || 'image/jpeg') : 'application/json', 'x-lang': 'ar', 'X-Forwarded-For': o.ip || '10.31.0.1', Authorization: 'Bearer ' + token, ...(o.headers || {}) },
    ...(body === undefined ? {} : { body: raw ? body : JSON.stringify(body) }),
  });
  let j = null;
  try { j = await r.json(); } catch (e) { /* no body */ }
  if (r.status >= 400 && !(o.ok || []).includes(r.status)) { const e = new Error(`${method} ${p} -> ${r.status} ${JSON.stringify(j).slice(0, 200)}`); e.status = r.status; e.body = j; throw e; }
  return { status: r.status, body: j };
}
const get = async (who, p) => (await call(who, 'GET', p)).body;
const post = (who, p, b, o) => call(who, 'POST', p, b === undefined ? {} : b, o);
const put = (who, p, b, o) => call(who, 'PUT', p, b, o);
/** A step that may fail: logged, never stops the run. Returns the value or undefined. */
async function step(label, fn) {
  where = label;
  try { const v = await fn(); console.log('ok     ' + label); return v; } catch (e) { failures.push(`${label}: ${e.message}`); console.log('FAILED ' + label + ' :: ' + e.message.slice(0, 240)); return undefined; }
}
const S = {};   // what later parts need: ids by short key
const state = {}; // everything found by name

// =====================================================================================================================
// PART money: the books, the cash box / bank / Vodafone Cash / InstaPay, expenses, receipts, cheques, payroll,
// partners and assets, delivery and payment settings, product costs.
// =====================================================================================================================
async function money() {
  await step('money: delivery prices (made-up values)', () => put('mona', '/api/admin/delivery-prices', { flat: 60, freeOver: 1200, express: 120 }));
  await step('money: payment details (obviously fake)', () => put('mona', '/api/admin/pay-settings', { wallet: '01000000000', instapay: 'ebda3-demo@instapay', holdHours: 240 }));
  // (The money in the four places on the first day is the cash book's first count, made by part cashcount at the end: a count typed in
  // «الخزنة والبنوك» is itself the starting amount, so the books' opening page holds only what is not in a place.)
  await step('money: books started, opening balances (5 Oct)', () => put('mona', '/api/admin/books/opening', { startDate: ago(60), places: {}, owedToUs: [{ name: 'عميل شركات (تجريبي)', amount: 12000 }], capital: { ezzat: 6000, sherif: 6000 } }));
  // --- moves between the four places, over two months ---
  const mv = (b) => post('mona', '/api/admin/cash/moves', b);
  await step('money: transfer cash -> bank', () => mv({ kind: 'transfer', from: 'cash', to: 'bank', amount: 8000, date: ago(55), note: 'إيداع الخزنة في البنك' }));
  await step('money: transfer bank -> vodafone (with fee)', () => mv({ kind: 'transfer', from: 'bank', to: 'vodafone', amount: 5000, fee: 25, date: ago(48), note: 'تحويل لفودافون كاش' }));
  await step('money: transfer vodafone -> instapay', () => mv({ kind: 'transfer', from: 'vodafone', to: 'instapay', amount: 2000, date: ago(40) }));
  await step('money: transfer bank -> cash', () => mv({ kind: 'transfer', from: 'bank', to: 'cash', amount: 6000, date: ago(33), note: 'سحب للخزنة' }));
  await step('money: transfer instapay -> bank', () => mv({ kind: 'transfer', from: 'instapay', to: 'bank', amount: 3500, fee: 10, date: ago(21) }));
  await step('money: transfer cash -> bank (Dec)', () => mv({ kind: 'transfer', from: 'cash', to: 'bank', amount: 4000, date: ago(6) }));
  await step('money: partner puts in capital (Ezzat) into bank', () => mv({ kind: 'deposit', placeId: 'bank', amount: 20000, reason: 'capital', partnerId: 'ezzat', date: ago(52), note: 'زيادة رأس المال (تجريبي)' }));
  await step('money: partner takes drawings (Sherif) from cash', () => mv({ kind: 'withdraw', placeId: 'cash', amount: 3000, reason: 'drawings', partnerId: 'sherif', date: ago(27), note: 'مسحوبات شخصية (تجريبي)' }));
  await step('money: bank fees withdrawal', () => mv({ kind: 'withdraw', placeId: 'bank', amount: 120, reason: 'fees', date: ago(30), note: 'مصاريف حساب' }));
  await step('money: other income deposit (cash)', () => mv({ kind: 'deposit', placeId: 'cash', amount: 1500, reason: 'income', date: ago(14), note: 'إيراد متفرق' }));
  // --- expenses: several kinds, two months ---
  const exp = (d, category, amount, description, placeId, x = {}) => step(`money: expense ${category} ${amount}`, () => post('mona', '/api/admin/expenses', { date: ago(d), category, amount, description, placeId, ...x }));
  await exp(58, 'rent', 9000, 'إيجار أكتوبر (تجريبي)', 'bank');
  await exp(52, 'utilities', 1450, 'كهربا ونت أكتوبر', 'cash');
  await exp(50, 'marketing', 2500, 'إعلان فيسبوك: عروض الدخول المدرسي', 'bank', { channel: 'facebook', campaign: 'دخول مدرسي' });
  await exp(46, 'shipping', 780, 'شحن طلبات الأسبوع', 'cash');
  await exp(44, 'packaging', 640, 'علب وأكياس', 'cash');
  await exp(41, 'equipment', 3200, 'طابعة ليبل ومستلزمات مكتب', 'bank');
  await exp(39, 'transport', 260, 'مواصلات توصيل خامات', 'cash');
  await exp(36, 'hospitality', 190, 'ضيافة اجتماع مطبعة', 'cash');
  await exp(33, 'government', 1100, 'رسوم سجل تجاري (تجريبي)', 'bank');
  await exp(29, 'rent', 9000, 'إيجار نوفمبر (تجريبي)', 'bank');
  await exp(26, 'utilities', 1620, 'كهربا ونت نوفمبر', 'cash');
  await exp(24, 'marketing', 3100, 'إعلان إنستجرام: مجات وهدايا', 'bank', { channel: 'instagram', campaign: 'هدايا الجمعة البيضا' });
  await exp(22, 'marketing', 1200, 'مؤثرة صغيرة: فيديو منتج', 'instapay', { channel: 'influencer', campaign: 'نور (تجريبي)' });
  await exp(19, 'bankFees', 85, 'مصاريف تحويلات', 'bank');
  await exp(17, 'shipping', 910, 'شحن بلاك فرايداي', 'cash');
  await exp(12, 'other', 400, 'صيانة متنوعة', 'cash');
  await exp(9, 'transport', 310, 'مواصلات تسليم للمطبعة', 'cash');
  await exp(5, 'packaging', 520, 'شريط لاصق وفقاعات', 'vodafone');
  await exp(2, 'utilities', 300, 'شحن رصيد نت', 'vodafone');
  // --- receipts by hand ---
  await step('money: receipt in (other income)', () => post('mona', '/api/admin/books/receipts', { dir: 'in', date: ago(31), placeId: 'cash', account: '4500', amount: 650, text: 'بيع كراتين فاضية (تجريبي)' }));
  await step('money: receipt out', () => post('mona', '/api/admin/books/receipts', { dir: 'out', date: ago(20), placeId: 'cash', account: '6950', amount: 230, text: 'مصروف نثرية بإيصال' }));
  await step('money: receipt in (owed to us paid back)', () => post('mona', '/api/admin/books/receipts', { dir: 'in', date: ago(10), placeId: 'bank', account: '1350', amount: 1800, text: 'سداد سلفة عميل شركات (تجريبي)' }));
  // --- cheques in more than one state ---
  const chq = async (b, then) => {
    const c = await step(`money: cheque ${b.dir} ${b.no}`, async () => (await post('mona', '/api/admin/books/cheques', { bank: 'بنك تجريبي', ...b })).body);
    if (c && c.id && then) await step(`money: cheque ${b.no} -> ${then.status}`, () => post('mona', `/api/admin/books/cheques/${c.id}/status`, then));
    return c;
  };
  await chq({ dir: 'in', no: 'CH-IN-1001', name: 'شركة الرواد للتدريب (تجريبي)', amount: 7500, date: ago(35), dueDate: ago(5) }, { status: 'deposited', date: ago(5), placeId: 'bank' });
  await chq({ dir: 'in', no: 'CH-IN-1002', name: 'حضانة النجوم الصغيرة (تجريبي)', amount: 3200, date: ago(30), dueDate: ago(12) }, { status: 'deposited', date: ago(12), placeId: 'bank' }).then(async (c) => { if (c && c.id) await step('money: cheque 1002 -> cleared', () => post('mona', `/api/admin/books/cheques/${c.id}/status`, { status: 'cleared', date: ago(9), placeId: 'bank' })); });
  await chq({ dir: 'in', no: 'CH-IN-1003', name: 'عميل شركات (تجريبي)', amount: 2100, date: ago(25), dueDate: ago(15) }, { status: 'bounced', date: ago(13) });
  await chq({ dir: 'in', no: 'CH-IN-1004', name: 'مدرسة المستقبل (تجريبي)', amount: 9800, date: ago(4), dueDate: ago(-9) });
  await chq({ dir: 'out', no: 'CH-OUT-2001', name: 'مالك المحل (إيجار ديسمبر، تجريبي)', account: '6100', amount: 9000, date: ago(3), dueDate: ago(-2) });
  await chq({ dir: 'out', no: 'CH-OUT-2002', name: 'شركة كهربا (تجريبي)', account: '6200', amount: 1620, date: ago(28), dueDate: ago(18) }, { status: 'cashed', date: ago(17), placeId: 'bank' });
  await chq({ dir: 'out', no: 'CH-OUT-2003', name: 'مورد تجريبي (ملغي)', account: '2500', amount: 500, date: ago(15), dueDate: ago(8) }, { status: 'cancelled', date: ago(10) });
  // --- payroll ---
  const staffList = (await get('mona', '/api/admin/staff')).staff;
  const hassan = staffList.find((s) => s.username === 'hassan');
  const emp = async (b) => (await step(`money: employee ${b.name}`, async () => (await post('mona', '/api/admin/books/employees', b)).body));
  const e1 = await emp({ name: 'حسن (أمين المخزن)', job: 'أمين المخزن', phone: '01000000011', staffId: hassan && hassan.id, pay: { kind: 'monthly', base: 5500 }, payPlaceId: 'cash' });
  const e2 = await emp({ name: 'ماجدة حسني (تجريبي)', job: 'مصممة', phone: '01000000012', pay: { kind: 'monthly', base: 7000 }, payPlaceId: 'bank' });
  const e3 = await emp({ name: 'رمضان سعيد (تجريبي)', job: 'مندوب توصيل', phone: '01000000013', pay: { kind: 'daily', rate: 250 }, payPlaceId: 'cash' });
  const e4 = await emp({ name: 'دعاء كامل (تجريبي)', job: 'تغليف', phone: '01000000014', pay: { kind: 'piece', rate: 4 }, payPlaceId: 'cash' });
  if (e2 && e2.id) await step('money: advance for an employee', () => post('mona', '/api/admin/books/advances', { employeeId: e2.id, amount: 1500, date: ago(40), placeId: 'cash', plan: { kind: 'months', months: 3 } }));
  const typedFor = (units) => ({ typed: Object.fromEntries([e3 && e3.id && [e3.id, { units }], e4 && e4.id && [e4.id, { units: units * 40 }]].filter(Boolean)) });
  await step('money: payroll October saved + approved', async () => { await put('mona', '/api/admin/books/payroll/2026-10', typedFor(22)); await post('mona', '/api/admin/books/payroll/2026-10/approve', {}); });
  await step('money: payroll October paid to everyone', () => post('mona', '/api/admin/books/payroll/2026-10/pay', { all: true, placeId: 'cash', date: ago(33) }));
  await step('money: payroll November saved + approved', async () => { await put('mona', '/api/admin/books/payroll/2026-11', typedFor(24)); await post('mona', '/api/admin/books/payroll/2026-11/approve', {}); });
  if (e2 && e2.id) await step('money: payroll November: one person paid, the rest still owed', () => post('mona', '/api/admin/books/payroll/2026-11/pay', { employeeId: e2.id, placeId: 'bank', date: ago(3) }));
  // --- partners and assets ---
  await step('money: asset (a machine bought with cash from the bank)', () => post('mona', '/api/admin/books/assets', { name: 'مكبس حراري (تجريبي)', cost: 24000, scrap: 2000, lifeMonths: 36, date: ago(45), placeId: 'bank' }));
  // --- a petty-cash box for the storekeeper ---
  if (hassan) {
    const bx = await step('money: petty-cash box for the storekeeper', async () => (await post('mona', '/api/admin/books/boxes', { holderStaffId: hassan.id, amount: 1000, placeId: 'cash', date: ago(30), job: 'نثرية المخزن' })).body);
    await step('money: box expense by the storekeeper (within the limit)', () => post('hassan', '/api/admin/books/mybox/expenses', { date: ago(8), amount: 85, text: 'مواصلات لتسليم خامات', categoryId: 'transport' }));
    await step('money: box expense by the storekeeper (over the limit: waits)', () => post('hassan', '/api/admin/books/mybox/expenses', { date: ago(2), amount: 700, text: 'شراء كرتون من السوق', categoryId: 'packaging' }));
  }
  // --- costs: several products; the rest (and 'woodnameplate') stay without one on purpose ---
  const costs = { tshirt: { blank: 95, printFirst: 35, printExtra: 20 }, mug: { blank: 28, printFirst: 22 }, hoodie: { blank: 210, printFirst: 45, printExtra: 25 }, cap: { blank: 60, embroidery: 40 }, tote: { blank: 32, printFirst: 25 }, poster: { blank: 70, printFirst: 30 }, bizcards: { blank: 0, printFirst: 55, other: 5 }, invitations: { printFirst: 40, other: 6 }, lunchbag: { blank: 80, printFirst: 25 }, polo: { blank: 120, printFirst: 35 } };
  for (const [id, c] of Object.entries(costs)) await step(`money: cost of ${id}`, () => put('mona', `/api/admin/pricing/${id}`, { costs: c }));
  // (A costs-only save puts a product's selling price back to the built-in one: seed 1's changed mug price is set again.)
  await step('money: the mug price 270 again (seed 1 had it)', () => put('mona', '/api/admin/catalog/mug', { prices: { basePrice: 270 } }));
}

// =====================================================================================================================
// PART suppliers: sellers of blanks, production supplies and packaging (never printers or workshops)
// =====================================================================================================================
const SUPPLIERS = [
  { key: 'tex', name: 'مورد القمصان والملابس السادة (تجريبي)', phone: '01000000101', whatsapp: '01000000101', termsDays: 15, note: 'قمصان وهوديز وكاب سادة' },
  { key: 'glass', name: 'مورد المجات والزجاج (تجريبي)', phone: '01000000102', whatsapp: '01000000102', termsDays: 30, note: 'مجات سيراميك وزجاج سادة' },
  { key: 'sup', name: 'مورد مستلزمات الطباعة (تجريبي)', phone: '01000000103', whatsapp: '01000000103', termsDays: 7, note: 'أحبار وفيلم وورق وخيوط' },
  { key: 'pack', name: 'مورد التغليف (تجريبي)', phone: '01000000104', whatsapp: '01000000104', termsDays: 0, note: 'علب وأكياس وشريط' },
];
async function suppliers() {
  for (const s of SUPPLIERS) {
    const made = await step(`suppliers: ${s.key}`, async () => (await post('mona', '/api/admin/parties', { name: s.name, phone: s.phone, whatsapp: s.whatsapp, termsDays: s.termsDays, note: s.note })).body);
    if (made && made.id) S['p_' + s.key] = made.id;
  }
}
async function loadSuppliers() {
  if (S.p_tex) return;
  const list = (await get('mona', '/api/admin/parties')).parties;
  for (const s of SUPPLIERS) { const p = list.find((x) => x.name === s.name); if (p) S['p_' + s.key] = p.id; }
}

// =====================================================================================================================
// PART warehouse: places, items of the three kinds, the first count, bills and receiving, issue, hand-over, counts,
// waste, shopping list, labels, reports. (A ready-made piece is never added by hand: only a customer's return.)
// =====================================================================================================================
// [key, name, unit, kind, productId, lowAt, supplier key, price, shelf]
const ITEMS = [
  ['tee', 'تيشيرت سادة قطن', 'piece', 'blank', 'tshirt', 4, 'tex', 95, 'A1'],
  ['hood', 'هودي سادة', 'piece', 'blank', 'hoodie', 3, 'tex', 210, 'A2'],
  ['cap', 'كاب سادة', 'piece', 'blank', 'cap', 5, 'tex', 60, 'A3'],
  ['tote', 'شنطة قماش سادة', 'piece', 'blank', 'tote', 6, 'tex', 32, 'A4'],
  ['mug', 'مج سيراميك سادة', 'piece', 'blank', 'mug', 12, 'glass', 28, 'B1'],
  ['bottle', 'زمزمية مياه سادة', 'piece', 'blank', 'bottle', 6, 'glass', 75, 'B2'],
  ['glass1', 'زجاج سادة 20×30 سم', 'piece', 'blank', '', 10, 'glass', 45, 'B3'],
  ['glass2', 'زجاج سادة 30×40 سم', 'piece', 'blank', '', 6, 'glass', 70, 'B3'],
  ['mdf', 'لوح MDF سادة 3 مم', 'sheet', 'blank', '', 8, 'glass', 38, 'B4'],
  ['acryl', 'أكريليك شفاف سادة 13×18', 'piece', 'blank', '', 10, 'glass', 22, 'B4'],
  ['film', 'رول فيلم DTF شفاف 60 سم', 'roll', 'supply', '', 2, 'sup', 1450, 'C1'],
  ['filmlong', 'رول فيلم طباعة DTF شفاف عرض 60 سم طول 100 متر بطبقة نقل للأقمشة القطن', 'roll', 'supply', '', 1, 'sup', 1500, 'C1'],
  ['inkw', 'حبر DTF أبيض (لتر)', 'liter', 'supply', '', 3, 'sup', 520, 'C2'],
  ['inkc', 'حبر DTF سيان (لتر)', 'liter', 'supply', '', 2, 'sup', 480, 'C2'],
  ['inkm', 'حبر DTF ماجنتا (لتر)', 'liter', 'supply', '', 2, 'sup', 480, 'C2'],
  ['inky', 'حبر DTF أصفر (لتر)', 'liter', 'supply', '', 2, 'sup', 480, 'C2'],
  ['inkk', 'حبر DTF أسود (لتر)', 'liter', 'supply', '', 2, 'sup', 480, 'C2'],
  ['powder', 'بودر غراء حراري (كجم)', 'kg', 'supply', '', 4, 'sup', 260, 'C3'],
  ['threadr', 'خيط تطريز أحمر (بكرة)', 'piece', 'supply', '', 10, 'sup', 14, 'C4'],
  ['threadk', 'خيط تطريز أسود (بكرة)', 'piece', 'supply', '', 10, 'sup', 14, 'C4'],
  ['sublim', 'ورق سبلميشن A4 (رزمة 100)', 'pack', 'supply', '', 5, 'sup', 120, 'C5'],
  ['paperroll', 'رول ورق طابعة حرارية 80 مم', 'roll', 'supply', '', 20, 'sup', 18, 'C5'],
  ['uvfilm', 'فيلم UV DTF (رول 30 سم)', 'roll', 'supply', '', 2, 'sup', 900, 'C1'],
  ['teflon', 'ورق تيفلون للكبس (متر)', 'meter', 'supply', '', 10, 'sup', 40, 'C6'],
  ['boxs', 'علبة هدايا كرتون صغيرة', 'piece', 'packaging', '', 40, 'pack', 9, 'D1'],
  ['boxm', 'علبة كرتون متوسطة (تيشيرتات)', 'piece', 'packaging', '', 40, 'pack', 12, 'D1'],
  ['bagp', 'كيس شحن بلاستيك 30×40', 'pack', 'packaging', '', 5, 'pack', 65, 'D2'],
  ['tape', 'شريط لاصق شفاف (بكرة)', 'roll', 'packaging', '', 12, 'pack', 11, 'D3'],
  ['bubble', 'ورق فقاعات (متر)', 'meter', 'packaging', '', 30, 'pack', 6, 'D3'],
  ['bagpaper', 'كيس ورق بشعار', 'piece', 'packaging', '', 50, 'pack', 4, 'D2'],
  ['seal', 'ستيكر ختم الشحن (رول)', 'roll', 'packaging', '', 3, 'pack', 70, 'D3'],
];
/** What the first count finds on the shelf: by item key; a function of the line's number for the linked blanks. */
const OPENING = { tee: (i) => (i % 7 === 3 ? 0 : 4 + ((i * 5) % 9)), hood: (i) => 3 + ((i * 3) % 7), cap: () => 8, tote: () => 14, mug: (i) => [30, 18][i] || 10, bottle: () => 5,
  glass1: 24, glass2: 3, mdf: 0, acryl: 40, film: 4, filmlong: 1, inkw: 5, inkc: 3, inkm: 1, inky: 3, inkk: 4, powder: 6, threadr: 25, threadk: 8, sublim: 9, paperroll: 30, uvfilm: 2, teflon: 18,
  boxs: 120, boxm: 90, bagp: 12, tape: 18, bubble: 60, bagpaper: 35, seal: 4 };
const WH = {};   // item key -> { id, lines: [{ id, ... }] }
async function whItems() {
  const w = await get('mona', '/api/admin/warehouse');
  for (const [key, name] of ITEMS.map((x) => [x[0], x[1]])) { const it = w.items.find((x) => x.name === name); if (it) WH[key] = it; }
  return w;
}
async function warehouse() {
  await loadSuppliers();
  // --- places and shelves ---
  await step('warehouse: place «مخزن مدينة نصر»', () => post('mona', '/api/admin/warehouse/places', { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' }, address: 'مدينة نصر، القاهرة (تجريبي)' }));
  await step('warehouse: place «غرفة التغليف والشحن»', () => post('mona', '/api/admin/warehouse/places', { name: { ar: 'غرفة التغليف والشحن', en: 'Packing room' }, address: 'نفس المبنى (تجريبي)' }));
  // --- items (shelf code on each: «رف A1») ---
  for (const [key, name, unit, kind, productId, lowAt, sup, price, shelf] of ITEMS) {
    await step(`warehouse: item ${key}`, () => post('mona', '/api/admin/warehouse/items', { name, unit, kind, mode: 'stock', lowAt, ...(productId ? { productId } : {}), suppliers: S['p_' + sup] ? [{ partyId: S['p_' + sup], price }] : [], location: 'رف ' + shelf, code: ('S-' + key).toUpperCase() }));
  }
  const w = await whItems();
  // --- the first full count: every size x colour of every item (this is also what starts the stock) ---
  const lines = [];
  ITEMS.forEach(([key]) => {
    const it = WH[key];
    if (!it) return;
    const f = OPENING[key];
    it.lines.filter((l) => !l.gone).forEach((l, i) => lines.push({ materialId: it.id, variantId: l.id, counted: typeof f === 'function' ? f(i) : f }));
  });
  await step(`warehouse: first count (${lines.length} lines)`, () => post('mona', '/api/admin/warehouse/opening', { lines }));
}

// =====================================================================================================================
// PART stock: purchase bills with goods, receiving (full, part, wrong quantity, before the bill), issue, waste,
// hand-over to printers and workshops (and back), supplies out, counts.
// =====================================================================================================================
const BILLS = {};
async function stock() {
  await loadSuppliers();
  await whItems();
  const half = (key, n) => { const ls = WH[key].lines.filter((l) => !l.gone); return ls.slice(0, 2).map((l, i) => ({ materialId: WH[key].id, variantId: l.id, qty: i === 0 ? Math.ceil(n / 2) : Math.floor(n / 2) })); };
  const one = (key, qty) => [{ materialId: WH[key].id, variantId: WH[key].lines[0].id, qty }];
  const bill = async (k, partyKey, no, d, lines, extra = {}) => {
    const r = await step(`stock: bill ${no}`, async () => (await post('mona', '/api/admin/bills', { partyId: S['p_' + partyKey], no, date: ago(d), lines: lines.map(([key, qty, price]) => ({ materialId: WH[key].id, qty, price })), ...extra })).body);
    if (r && r.bill && r.bill.id) BILLS[k] = r.bill.id;
    return r;
  };
  // Blanks bill, unpaid, goods received in full.
  await bill('blanks', 'tex', 'INV-T-1041', 14, [['tee', 40, 95], ['hood', 10, 210]]);
  // Supplies bill, part paid (2500 now), goods received IN PART (the film is short by one roll).
  await bill('supplies', 'sup', 'INV-S-2207', 20, [['film', 3, 1450], ['inkw', 2, 520], ['threadr', 20, 14]], { paidNow: 2500, placeId: 'bank' });
  // Packaging bill, paid in full now; the goods arrive with a WRONG quantity (92 counted of 100, some damaged).
  await bill('pack', 'pack', 'INV-P-0318', 9, [['boxs', 100, 9], ['tape', 24, 11]], { paidNow: 'all', placeId: 'cash' });
  // Blanks bill from the mug seller, unpaid, goods not here yet (on «استلام»: waiting to be received).
  await bill('mugs', 'glass', 'INV-G-0092', 3, [['mug', 36, 28], ['glass1', 20, 45]]);
  // --- receiving ---
  const rcv = (billKey, partyKey, lines, note) => step(`stock: receipt for ${billKey}`, () => post('hassan', '/api/admin/warehouse/receipts', { partyId: S['p_' + partyKey], ...(billKey ? { billId: BILLS[billKey] } : {}), lines, note }));
  if (BILLS.blanks) await rcv('blanks', 'tex', [...half('tee', 40), ...half('hood', 10)], 'استلام كامل');
  if (BILLS.supplies) await rcv('supplies', 'sup', [...one('film', 2), ...one('inkw', 2), ...one('threadr', 20)], 'الفيلم ناقص رول، المورد هيبعته');
  if (BILLS.pack) await rcv('pack', 'pack', [...one('boxs', 92), ...one('tape', 24)], '8 علب جت بايظة من النقل');
  await rcv(null, 'glass', one('bottle', 12), 'استلام قبل ما الفاتورة تتسجل (مستني فاتورة)');
  if (BILLS.supplies) await step('stock: the supplier will send the rest (film)', () => post('mona', `/api/admin/warehouse/bills/${BILLS.supplies}/wait`, { materialId: WH.film.id }));
  // --- a supplier return and a discount ---
  await step('stock: return of damaged boxes to the supplier (goods leave stock)', () => post('mona', '/api/admin/supplier-returns', { partyId: S.p_pack, amount: 72, date: ago(6), text: 'مرتجع 8 علب بايظة', materialId: WH.boxs.id, qty: 8 }));
  await step('stock: a discount from the supplies seller', () => post('mona', '/api/admin/supplier-returns', { partyId: S.p_sup, amount: 150, date: ago(12), text: 'خصم كمية' }));
  // --- payments to suppliers (part of the blanks bill stays unpaid on purpose) ---
  await step('stock: payment to the supplies seller', () => post('mona', '/api/admin/supplier-payments', { partyId: S.p_sup, amount: 1000, date: ago(5), placeId: 'instapay', ref: 'تحويل إنستاباي تجريبي' }));
  // --- issue: to orders (every paid item waiting for its blanks), waste, packaging ---
  const out = await get('mona', '/api/admin/warehouse/out');
  const todo = (out.toIssue || []).slice(0, 12);
  S.issued = 0;
  for (const x of todo) { const r = await step(`stock: issue to order ${x.orderNo}`, () => post('hassan', '/api/admin/warehouse/issue', { itemId: x.itemId, to: 'packing' })); if (r) S.issued += 1; if (S.issued >= 4) break; }
  await step('stock: waste: a torn T-shirt (storekeeper)', () => post('hassan', '/api/admin/warehouse/waste', { reason: 'تيشيرت اتقطع في الفرز', lines: [{ materialId: WH.tee.id, variantId: WH.tee.lines[1].id, qty: 1 }] }));
  await step('stock: waste: broken mugs (Management)', () => post('mona', '/api/admin/warehouse/waste', { reason: 'مجات اتكسرت في التخزين', lines: [{ materialId: WH.mug.id, variantId: WH.mug.lines[0].id, qty: 2 }] }));
  await step('stock: packaging out to packing', () => post('hassan', '/api/admin/warehouse/bulk', { to: 'packing', lines: [{ materialId: WH.boxs.id, variantId: '', qty: 20 }, { materialId: WH.tape.id, variantId: '', qty: 3 }], note: 'تغليف طلبات اليوم' }));
  // --- supplies handed to printers and workshops, and some given back ---
  const houses = (await get('ahmed', '/api/admin/houses')).houses;
  const houseOf = (word) => houses.find((h) => String(h.name && (h.name.ar || h.name)).includes(word));
  const dtf = houseOf('النخبة'); const press = houseOf('الأمل'); const embro = houseOf('الياسمين');
  if (dtf) await step('stock: supplies out to the DTF printer', () => post('hassan', '/api/admin/warehouse/bulk', { to: 'house', houseId: dtf.id, lines: [{ materialId: WH.inkw.id, variantId: '', qty: 1 }, { materialId: WH.film.id, variantId: '', qty: 1 }], note: 'مستلزمات لطلبات اليوم' }));
  if (embro) await step('stock: supplies out to the embroidery workshop', () => post('hassan', '/api/admin/warehouse/bulk', { to: 'house', houseId: embro.id, lines: [{ materialId: WH.threadr.id, variantId: '', qty: 6 }, { materialId: WH.threadk.id, variantId: '', qty: 4 }] }));
  if (dtf) await step('stock: supplies given back by the DTF printer', () => post('hassan', '/api/admin/warehouse/bulk/back', { houseId: dtf.id, lines: [{ materialId: WH.inkw.id, variantId: '', qty: 0.5 }], note: 'رجّعوا نص لتر' }));
  // --- blanks handed over for jobs that are out (the send panel's slip), then something handed back ---
  const jobs = [];
  const orders = (await get('mona', '/api/admin/orders')).orders;
  for (const o of orders) for (const it of o.items || []) if (it.house && it.house.state === 'away') jobs.push({ no: o.number, itemId: it.id, houseId: it.house.houseId, product: it.productId });
  S.handovers = [];
  for (const j of jobs) {
    if (S.handovers.length >= 4) break;
    const plan = await step(`stock: hand-over plan ${j.no} ${j.product}`, async () => (await get('mona', `/api/admin/warehouse/handover/plan?itemId=${j.itemId}`)));
    if (!plan || !(plan.lines || []).length) continue;
    const lines = plan.lines.filter((l) => l.qty > 0).map((l) => ({ materialId: l.materialId, variantId: l.variantId || '', qty: l.qty }));
    if (!lines.length) continue;
    const r = await step(`stock: hand over blanks for ${j.no} (${j.product})`, async () => (await post('hassan', '/api/admin/warehouse/handovers', { itemId: j.itemId, houseId: j.houseId, lines })).body);
    if (r && r.note) S.handovers.push(r.note);
  }
  const first = S.handovers[0];
  if (first) {
    const left = first.lines.map((l) => ({ materialId: l.materialId, variantId: l.variantId || '', itemId: l.itemId || '', unused: 0, good: l.qty > 1 ? l.qty - 1 : l.qty, spoiled: l.qty > 1 ? 1 : 0 }));
    await step('stock: something handed back (one spoiled)', () => post('hassan', `/api/admin/warehouse/handovers/${first.id}/back`, { lines: left }));
  }
  // --- transfers between our places: one sent and received with a gap, one still on the way ---
  const pl = (await get('mona', '/api/admin/warehouse/places')).list;
  const nasr = pl.find((x) => x.name && x.name.ar === 'مخزن مدينة نصر'); const packing = pl.find((x) => x.name && x.name.ar === 'غرفة التغليف والشحن');
  if (nasr) {
    const t1 = await step('stock: transfer to Nasr City (mugs, sent)', async () => (await post('mona', '/api/admin/warehouse/transfers', { from: 'main', to: nasr.id, lines: [{ materialId: WH.mug.id, variantId: WH.mug.lines[1].id, qty: 6 }, { materialId: WH.acryl.id, variantId: '', qty: 10 }] })).body);
    if (t1 && t1.note) await step('stock: transfer received (one acrylic missing)', () => post('mona', `/api/admin/warehouse/transfers/${t1.note.id}/receive`, { lines: [{ materialId: WH.mug.id, variantId: WH.mug.lines[1].id, good: 6 }, { materialId: WH.acryl.id, variantId: '', good: 9, missing: 1 }] }));
  }
  if (packing) await step('stock: transfer to the packing room (still on the way)', () => post('mona', '/api/admin/warehouse/transfers', { from: 'main', to: packing.id, lines: [{ materialId: WH.boxm.id, variantId: '', qty: 20 }, { materialId: WH.tape.id, variantId: '', qty: 4 }] }));
  // --- a second hand-over comes back with a piece MISSING: a gap that waits for Management ---
  const second = S.handovers[1];
  if (second) {
    const l0 = second.lines[0];
    await step('stock: second hand-over back with one piece missing (a gap waits for Management)', () => post('hassan', `/api/admin/warehouse/handovers/${second.id}/back`, { lines: [{ materialId: l0.materialId, variantId: l0.variantId || '', itemId: l0.itemId || '', good: Math.max(0, l0.qty - 1), missing: 1 }] }));
  }
  // --- counts: a month count finished with differences, and a spot check left open ---
  const mc = await step('stock: month count started', async () => (await post('hassan', '/api/admin/warehouse/counts', { kind: 'month' })).body);
  if (mc && mc.note) {
    const shelf = new Map();
    for (const it of (await get('mona', '/api/admin/warehouse')).items) for (const l of it.lines || []) shelf.set(`${it.id}|${l.id}`, l.shelf);
    const lines = mc.note.lines.map((l, i) => {
      const have = shelf.get(`${l.materialId}|${l.variantId || ''}`) || 0;
      return { materialId: l.materialId, variantId: l.variantId || '', counted: i % 9 === 4 ? Math.max(0, have - 1) : i % 11 === 6 ? have + 2 : have };
    });
    S.countNote = mc.note.id;
    await step('stock: month count lines saved (with differences)', () => post('hassan', `/api/admin/warehouse/counts/${mc.note.id}/lines`, { lines }));
    await step('stock: Management decides the count (approve all): the first full count is finished', () => post('mona', `/api/admin/warehouse/counts/${mc.note.id}/decide`, { all: 'approve' }));
  }
  await step('stock: spot check started and left open', () => post('hassan', '/api/admin/warehouse/counts', { kind: 'spot' }));
}

// =====================================================================================================================
// PART shop: coupons, and a few new orders placed as a customer does (one with each kind of coupon use; two that are
// made, shipped and come back as returned pieces: those two wait for Management's decision, then «kept» and «waste»).
// =====================================================================================================================
let visitorN = 0;
const guest = (name, phone, governorate, city, address) => ({ name, phone, governorate, city, address, ip: `10.21.2.${10 + (visitorN += 1)}` });
async function vcall(c, method, p, body, o = {}) {
  const raw = Buffer.isBuffer(body);
  const r = await fetch(base + p, { method, headers: { 'Content-Type': raw ? 'image/jpeg' : 'application/json', 'x-lang': 'ar', 'X-Forwarded-For': c.ip, 'User-Agent': 'Mozilla/5.0 (golden seed 2)', ...(c.cookie ? { Cookie: c.cookie } : {}), ...(o.key ? { 'x-order-key': o.key } : {}), ...(o.headers || {}) }, ...(body === undefined ? {} : { body: raw ? body : JSON.stringify(body) }) });
  let j = null;
  try { j = await r.json(); } catch (e) { /* no body */ }
  if (r.status >= 400) { const e = new Error(`${method} ${p} -> ${r.status} ${JSON.stringify(j).slice(0, 200)}`); e.body = j; throw e; }
  return j || {};
}
async function art(w, h, label) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect x="${w * 0.18}" y="${h * 0.22}" width="${w * 0.64}" height="${h * 0.56}" rx="${w * 0.06}" fill="#1f5fa8"/><text x="${w / 2}" y="${h * 0.5}" font-family="DejaVu Sans, sans-serif" font-size="${Math.max(10, w * 0.085)}" font-weight="700" fill="#fff" text-anchor="middle">TEST ART ${label}</text></svg>`;
  return sharp(Buffer.from(svg)).resize(w, h, { fit: 'fill' }).png().toBuffer();
}
let PRODUCTS = null;
/** A text design saved as the editor saves it, its made-up print files uploaded, then completed. Returns the design id. */
async function design(c, productId, text) {
  if (!PRODUCTS) { const pj = await (await fetch(base + '/api/products')).json(); PRODUCTS = pj.products || pj; }
  const p = PRODUCTS.find((x) => x.id === productId);
  const color = p.colors[0].id; const size = p.sizes[0].id;
  const sides = { [p.sides[0].id]: { editor: { objects: [{ type: 'i-text', text }] } } };
  const r = await vcall(c, 'POST', '/api/designs', { productId, color, size, sides });
  const d = await vcall(c, 'GET', '/api/designs/' + r.id);
  for (const f of r.files || []) {
    const sideId = f.replace(/-(print|preview|design)\.(png|svg)$/, '');
    const sd = (d.sides || []).find((x) => x.id === sideId) || {};
    const w = (Number(sd.widthIn) || 10) + 2 * (Number(sd.bleedIn) || 0); const h = (Number(sd.heightIn) || 10) + 2 * (Number(sd.bleedIn) || 0);
    let buf;
    if (f.endsWith('.svg')) buf = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>');
    else if (f.includes('-print')) { const W = Math.round(w * 150); buf = await art(W, Math.round((W * h) / w), productId); } else buf = await art(360, Math.max(60, Math.round((360 * h) / w)), productId);
    const pr = await fetch(`${base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken, 'X-Forwarded-For': c.ip, ...(c.cookie ? { Cookie: c.cookie } : {}) }, body: buf });
    if (pr.status >= 400) throw new Error(`file ${f} -> ${pr.status}`);
  }
  const done = await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken, 'X-Forwarded-For': c.ip, ...(c.cookie ? { Cookie: c.cookie } : {}) } });
  if (done.status >= 400) throw new Error('complete -> ' + done.status);
  return r.id;
}
/** An order as the checkout places it (transfer payment); Finance then records the money. */
async function placeOrder(c, productId, text, { coupon, pay = true } = {}) {
  const id = await design(c, productId, text);
  const q = await vcall(c, 'POST', '/api/cart/quote', { designIds: [id], phone: c.phone, ...(coupon ? { couponCode: coupon } : {}) });
  const pf = await vcall(c, 'GET', `/api/designs/${id}/proof`);
  const o = await vcall(c, 'POST', '/api/orders', { customer: { name: c.name, phone: c.phone, governorate: c.governorate, city: c.city, address: c.address }, designIds: [id], expectedTotal: q.total, approvals: { [id]: { proofHash: pf.proofHash } }, payWith: 'transfer', ...(coupon ? { couponCode: coupon } : {}) });
  if (pay) await call('sara', 'POST', `/api/admin/orders/${o.id}/payments`, { amount: o.total }, { ok: [202] });
  return o;
}
const NEW = {};
const RETURNS = [];
/** An order for this guest, made once: found again when the script is run twice. */
async function orderOnce(g, make) {
  const all = (await get('mona', '/api/admin/orders')).orders;
  const found = all.find((x) => String((x.customer && x.customer.name) || '') === g.name);
  return found ? { ...found, items: found.items } : make();
}
async function shop() {
  await loadSuppliers();
  // --- coupons: percentage, fixed amount, expired, used up, turned off ---
  const cp = (code, b) => step(`shop: coupon ${code}`, async () => (await post('mona', '/api/admin/coupons', { code, ...b }, { ok: [409] })).body);
  await cp('SAVE15', { type: 'percent', value: 15, minOrder: 200, maxDiscount: 120, maxUses: 200, perCustomer: 2, startsOn: ago(30), endsOn: '2027-01-31', active: true, note: 'خصم 15٪ (تجريبي)' });
  await cp('MINUS50', { type: 'fixed', value: 50, minOrder: 300, maxUses: 100, perCustomer: 1, startsOn: ago(20), endsOn: '2027-02-28', active: true, note: 'خصم 50 جنيه (تجريبي)' });
  await cp('OLDSALE', { type: 'percent', value: 20, startsOn: ago(55), endsOn: ago(25), active: true, note: 'عرض انتهى (تجريبي)' });
  await cp('ONLYONE', { type: 'percent', value: 10, maxUses: 1, perCustomer: 1, startsOn: ago(10), endsOn: '2027-01-15', active: true, note: 'استخدام واحد (تجريبي)' });
  await cp('PAUSED', { type: 'fixed', value: 30, startsOn: ago(15), endsOn: '2027-01-31', active: false, note: 'موقوف من الإدارة (تجريبي)' });
  await cp('FREESHIP', { type: 'freeship', startsOn: ago(5), endsOn: '2027-01-10', active: true, note: 'شحن مجاني (تجريبي)' });
  // --- orders ---
  const g1 = guest('ليلى منصور (تجريبي)', '01100000301', 'cairo', 'مدينة نصر', 'شارع التجربة ٥١ (عنوان تجريبي)');
  const g2 = guest('سامح رفعت (تجريبي)', '01100000302', 'giza', 'فيصل', 'شارع العينة ٨ (عنوان تجريبي)');
  const g3 = guest('نهى جلال (تجريبي)', '01200000303', 'alexandria', 'العجمي', 'شارع المثال ١٤ (عنوان تجريبي)');
  const g4 = guest('أسامة فتحي (تجريبي)', '01200000304', 'cairo', 'حلوان', 'شارع النموذج ٩ (عنوان تجريبي)');
  NEW.coupon1 = await step('shop: order that used SAVE15', () => orderOnce(g3, () => placeOrder(g3, 'tshirt', 'خصم تجريبي', { coupon: 'SAVE15' })));
  NEW.coupon2 = await step('shop: order that used ONLYONE (now used up)', () => orderOnce(g4, () => placeOrder(g4, 'mug', 'كوبون واحد', { coupon: 'ONLYONE' })));
  NEW.ret1 = await step('shop: order to come back (waits for Management)', () => orderOnce(g1, () => placeOrder(g1, 'mug', 'مرتجع للاحتفاظ')));
  NEW.ret2 = await step('shop: order to come back (kept)', () => orderOnce(g2, () => placeOrder(g2, 'mug', 'مرتجع للاحتفاظ ٢')));
  const g5 = guest('جيهان وجدي (تجريبي)', '01200000305', 'giza', 'الدقي', 'شارع الاختبار ٢٢ (عنوان تجريبي)');
  NEW.ret3 = await step('shop: order to come back (waste)', () => orderOnce(g5, () => placeOrder(g5, 'mug', 'مرتجع هالك')));
}
async function returns() {
  await whItems();
  const all = (await get('mona', '/api/admin/orders')).orders;
  const byName = (n) => all.find((x) => String((x.customer && x.customer.name) || '').includes(n));
  for (const [key, who, keep] of [['ret1', 'ليلى منصور', null], ['ret2', 'سامح رفعت', true], ['ret3', 'جيهان وجدي', false]]) {
    const o = NEW[key] || byName(who);
    if (!o) continue;
    const itemId = (o.items || [])[0] && o.items[0].id;
    if (!itemId) continue;
    const already = await get('hassan', `/api/admin/warehouse/returns?itemId=${itemId}`).catch(() => ({ notes: [] }));
    if ((already.notes || []).length) { if (keep !== null && already.notes[0] && !already.notes[0].decided) RETURNS.push([already.notes[0].id, keep]); continue; }
    await step(`returns: ${o.number} blanks issued`, async () => (await post('hassan', '/api/admin/warehouse/issue', { itemId, to: 'packing' }, { ok: [409] })).body);
    const hs = (await get('ahmed', '/api/admin/houses')).houses;
    const mugHouse = hs.find((h) => String(h.name && (h.name.ar || h.name)).includes('السلام'));
    await step(`returns: ${o.number} sent to the mug printer`, () => call('ahmed', 'POST', `/api/admin/items/${itemId}/send`, { houseId: mugHouse.id, channel: 'whatsapp', formats: ['png'], due: ago(-4) }));
    for (const st of ['received', 'working', 'ready']) await step(`returns: ${o.number} house step ${st}`, () => call('ahmed', 'POST', `/api/admin/items/${itemId}/house-step`, { step: st }));
    await step(`returns: ${o.number} back with us`, () => call('ahmed', 'POST', `/api/admin/items/${itemId}/house-back`, {}));
    await step(`returns: ${o.number} made (checked fine)`, () => call('ahmed', 'PATCH', `/api/admin/items/${itemId}`, { status: 'printed' }));
    await step(`returns: ${o.number} shipped`, () => call('ahmed', 'PATCH', `/api/admin/orders/${o.id}/shipment`, { courier: 'شركة شحن تجريبية', trackingNumber: `TEST-9${o.number.slice(-4)}`, eta: ago(-1), shipped: true }));
    const can = await get('hassan', `/api/admin/warehouse/returns?itemId=${itemId}`);
    const lines = (can.lines || []).map((l) => ({ materialId: l.materialId, variantId: l.variantId || '', qty: l.qty, to: 'decide' }));
    const back = await step(`returns: ${o.number} comes back`, async () => (await post('hassan', '/api/admin/warehouse/returns', { itemId, lines, reason: 'العميل رجّعها (تجريبي)' })).body);
    if (back && back.note && keep !== null) RETURNS.push([back.note.id, keep]);
  }
  for (const [id, keep] of RETURNS) await step(`returns: decided ${keep ? 'kept' : 'waste'}`, () => post('mona', `/api/admin/warehouse/returns/${id}/decide`, { keep }));
}

// =====================================================================================================================
// PART owe: what we owe the printers and workshops (price lists, jobs, their invoices matched, payments to them).
// =====================================================================================================================
async function owe() {
  const houses = (await get('mona', '/api/admin/houses')).houses;
  const nameOf = (h) => String((h.name && (h.name.ar || h.name)) || '');
  // --- a price list each (the embroidery workshop keeps NO list on purpose, as in seed 1) ---
  for (const h of houses) {
    if (nameOf(h).includes('الياسمين')) continue;
    const pr = await step(`owe: price list of ${nameOf(h).slice(0, 18)}`, async () => {
      const cur = await get('sara', `/api/admin/houses/${h.id}/prices`);
      const products = (cur.products || []).slice(0, 6);
      if ((cur.prices || []).length >= 3) return cur;
      return put('mona', `/api/admin/houses/${h.id}/prices`, { prices: products.map((p, i) => ({ productId: p.id, first: 30 + i * 8, extra: 10 + i * 2 })) });
    });
  }
  // --- their invoices matched to their jobs: one that agrees, one that differs ---
  let agreed = 0; let differed = 0;
  for (const h of houses) {
    const pid = `h-${h.id}`;
    const v = await step(`owe: account of ${nameOf(h).slice(0, 18)}`, async () => get('sara', `/api/admin/parties/${encodeURIComponent(pid)}`));
    if (!v) continue;
    const priced = (v.jobs || []).filter((j) => !j.void && !j.matched && Number(j.amount) > 0);
    if (priced.length >= 1 && agreed < 1) {
      const total = Math.round(priced.reduce((n, j) => n + j.amount, 0) * 100) / 100;
      const r = await step(`owe: invoice that agrees (${nameOf(h).slice(0, 18)})`, () => post('mona', '/api/admin/house-invoices', { partyId: pid, no: 'HI-' + (3000 + agreed), date: ago(4), from: ago(25), to: ago(5), total, chargeIds: priced.map((j) => j.id) }));
      if (r) agreed += 1;
    } else if (priced.length >= 1 && differed < 1) {
      const total = Math.round((priced.reduce((n, j) => n + j.amount, 0) + 60) * 100) / 100;
      const r = await step(`owe: invoice that differs by 60 (${nameOf(h).slice(0, 18)})`, () => post('mona', '/api/admin/house-invoices', { partyId: pid, no: 'HI-' + (4000 + differed), date: ago(3), from: ago(25), to: ago(4), total, chargeIds: priced.map((j) => j.id), how: 'dispute' }));
      if (r) differed += 1;
    }
  }
  // --- payments to printers and workshops (part of what we owe, from three places) ---
  const parties = (await get('mona', '/api/admin/parties')).parties;
  const owed = parties.filter((p) => p.kind === 'house' && p.balance > 0).slice(0, 3);
  const placeFor = ['bank', 'vodafone', 'cash'];
  let i = 0;
  for (const p of owed) {
    const amount = Math.max(10, Math.floor(p.balance / 2));
    const where2 = placeFor[i % 3]; i += 1;
    await step(`owe: payment to ${String(p.name).slice(0, 18)}`, () => post('mona', '/api/admin/supplier-payments', { partyId: p.id, amount, date: ago(2 + i), placeId: where2, ref: 'دفعة تجريبية' }));
  }
  // --- the bill reader: it needs a key and an outside service, so it is not used (see README) ---
}

// =====================================================================================================================
// PART marketing: tools, influencers and links, visits from several sources (the site's own beacon), carts and
// abandoned carts (designs saved, never ordered), messages and offers, occasions.
// =====================================================================================================================
const UA = 'Mozilla/5.0 (golden seed 2)';
async function beacon(ip, ev, p, extra = {}) {
  const r = await fetch(base + '/api/m/hit', { method: 'POST', headers: { 'Content-Type': 'text/plain', 'X-Forwarded-For': ip, 'User-Agent': UA }, body: JSON.stringify({ ev, p, w: 390, ...extra }) });
  return r.status;
}
async function marketing() {
  await step('marketing: tools (fake licence number, WhatsApp button on)', () => put('mona', '/api/admin/marketing/settings', { licence: 'TEST-LIC-0000', wa: true, cartEmail: true, cartWa: true }));
  const coupons = (await get('mona', '/api/admin/coupons')).coupons;
  const cid = (code) => (coupons.find((c) => c.code === code) || {}).id;
  const p1 = await step('marketing: influencer نور (تجريبي)', async () => (await post('mona', '/api/admin/marketing/partners', { name: 'نور (تجريبي)', handle: 'nour_test', coupon: cid('SAVE15') }, { ok: [409] })).body);
  await step('marketing: influencer ياسمين (تجريبي)', () => post('mona', '/api/admin/marketing/partners', { name: 'ياسمين (تجريبي)', handle: 'yasmin_test', coupon: cid('MINUS50') }));
  for (const [place, campaign] of [['ig-post', 'هدايا الجمعة البيضا'], ['ig-ad', 'مجات الكابلز'], ['tiktok', 'فيديو تصميم'], ['fb-ad', 'دخول مدرسي'], ['wa-status', 'عروض الأسبوع'], ['flyer', 'فلاير الجامعة']]) {
    await step(`marketing: link ${place}`, () => post('mona', '/api/admin/marketing/links', { target: { kind: 'home' }, place, campaign }));
  }
  // --- visits from several sources, today, through the beacon (each visitor has an address of their own) ---
  const sources = [
    { q: { utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'friday' }, n: 9 },
    { q: { utm_source: 'facebook', utm_medium: 'cpc', utm_campaign: 'school' }, n: 7 },
    { q: { utm_source: 'tiktok', utm_medium: 'social', utm_campaign: 'design-video' }, n: 5 },
    { q: { utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'mugs' }, n: 6 },
    { q: { utm_source: 'nour_test', utm_medium: 'influencer', utm_campaign: 'nour_test' }, n: 4 },
    { q: {}, r: 'https://www.google.com/', n: 8 },
    { q: {}, n: 6 },
  ];
  let v = 0;
  const abandoned = [];
  for (const src of sources) {
    for (let i = 0; i < src.n; i += 1) {
      v += 1;
      const ip = `10.22.${Math.floor(v / 200)}.${(v % 200) + 10}`;
      await beacon(ip, 'view', '/', { q: src.q, ...(src.r ? { r: src.r } : {}) });
      if (i % 2 === 0) await beacon(ip, 'view', '/product', { i: ['mug', 'tshirt', 'hoodie', 'cap', 'poster'][i % 5] });
      if (i % 3 === 0) await beacon(ip, 'view', '/editor');
      if (i % 4 === 0) { await beacon(ip, 'cart', '/cart'); abandoned.push(ip); }
      if (i % 7 === 0) await beacon(ip, 'checkout', '/checkout');
      if (i % 5 === 0) await beacon(ip, 'search', '/', { s: ['مج', 'تيشيرت', 'كوزمتيك', 'هدية تخرج'][i % 4], n: i % 5 === 0 ? 0 : 6 });
      if (i % 6 === 1) await beacon(ip, 'wa', '/');
    }
  }
  // --- abandoned carts: designs saved by some of those visitors, never ordered ---
  let k = 0;
  for (const ip of abandoned.slice(0, 6)) {
    k += 1;
    await step(`marketing: abandoned cart ${k}`, () => design({ ip, name: 'زائر', phone: '' }, ['mug', 'tshirt'][k % 2], `سلة متروكة ${k}`));
  }
  // --- customers who agreed to offers (the sign-up box), so a message has someone to go to ---
  const names = ['هالة يسري', 'مصطفى كمال', 'سلوى عمر', 'وائل منير', 'رشا فؤاد'];
  for (let i = 0; i < names.length; i += 1) {
    await step(`marketing: sign-up with offers ticked ${i + 1}`, () => vcall({ ip: `10.23.0.${10 + i}` }, 'POST', '/api/account/signup', { name: names[i] + ' (تجريبي)', phone: `0120000040${i}`, email: `offers${i}.test@example.com`, password: 'local-test-2026', offers: true, offersLang: 'ar' }));
  }
  // --- messages: an offer to customers who agreed, and the cart reminder's WhatsApp text ---
  await step('marketing: offer message (WhatsApp)', () => post('mona', '/api/admin/marketing/offers', { text: 'خصم 15٪ على المجات المطبوعة بالاسم لحد آخر الأسبوع. كود SAVE15 (رسالة تجريبية)', wa: true, aud: 'all' }));
  // --- occasions (the calendar of seasons) ---
  const occ = [['عيد الأم', 'Mother\'s Day', '2027-03-21', 21, ['mug', 'cushion']], ['رمضان', 'Ramadan', '2027-02-08', 30, ['tablecloth', 'prayermat']], ['الدخول المدرسي', 'Back to school', '2027-09-20', 30, ['namelabels', 'lunchbag']], ['عيد الحب (تجريبي)', 'Valentine (test)', '2027-02-14', 14, ['couplemugs']]];
  for (const [ar, en, date, lead, products] of occ) await step(`marketing: occasion ${en}`, () => post('mona', '/api/admin/marketing/occasions', { name: { ar, en }, date, lead, products, yearly: true }));
}

/** Last, after the dates are moved and the server is started again: the cash book's first count of each place. */
const OPEN_AMOUNT = { cash: 30000, bank: 80000, vodafone: 6000, instapay: 4000 };
async function cashcount() {
  const h = await get('mona', '/api/admin/books/home');
  for (const p of h.money.places) {
    await step(`cashcount: first count of ${p.id}`, () => post('mona', '/api/admin/cash/moves', { kind: 'count', placeId: p.id, counted: Math.max(0, Math.round((p.balance + OPEN_AMOUNT[p.id]) * 100) / 100), date: ago(60), note: 'جرد أول مرة: رصيد أول يوم محسوب (تجريبي)' }));
  }
}

// ==== MAIN ====
const RUN = { cashcount: () => cashcount(), shop: () => shop(), returns: () => returns(), stock: () => stock(), money, suppliers: () => suppliers(), warehouse: () => warehouse(), owe: () => owe(), marketing: () => marketing() };
(async () => {
  for (const p of PARTS) {
    if (!RUN[p]) { console.error('unknown part: ' + p); process.exit(2); }
    console.log(`\n--- part ${p} ---`);
    try { await RUN[p](); } catch (e) { failures.push(`part ${p} stopped: ${e.message}`); console.log('PART STOPPED ' + p + ' :: ' + e.message); }
  }
  if (marks.length) fs.writeFileSync(path.join(process.cwd(), 'seed-2-marks.json'), JSON.stringify(marks, null, 1));
  console.log('\n' + (failures.length ? `${failures.length} step(s) failed:\n  ` + failures.join('\n  ') : 'Every step went through.'));
})();
