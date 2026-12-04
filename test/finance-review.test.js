'use strict';

// The finance panel's review (29 Nov 2026): the loops closed after parts 1 to 3. A pay-in-advance order marked paid
// with nothing typed waits for Management when a team member does it; a printing house's job cost raised past the
// limit waits; a cash place with money in it is not archived; a cancelled bill takes its stock back out.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { madeOutside, bringBack } = require('./made-outside');
const finance = require('../src/finance');
const accounting = require('../src/accounting');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'منى', phone: '01012345678', governorate: 'cairo', city: 'نصر', address: '1 شارع' };
let server;
let base;
let dataDir;
let owner;
const call = async (url, method = 'GET', body, token) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const addMember = async (username, roles) => {
  const r = await call('/api/admin/staff', 'POST', { name: username.toUpperCase(), username, roles }, owner);
  assert.strictEqual(r.status, 201, r.text);
  const setup = new URL(r.json.setupLink).searchParams.get('setup');
  assert.strictEqual((await call('/api/admin/setup', 'POST', { token: setup, password: `${username}-long-password` })).status, 200);
  return (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` })).json.token;
};
const today = finance.dayOf(new Date().toISOString());
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-fin-review-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false, prepayOnly: true });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
  assert.strictEqual((await call('/api/admin/pay-settings', 'PUT', { wallet: '01012345678', instapay: 'ebda3@instapay', holdHours: 48 }, owner)).status, 200);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
async function prepaidOrder() {
  const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const c = await (await post('/api/designs', { productId: 'bizcards', color: 'gloss', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Mona' }] } } } })).json();
  for (const name of c.files) {
    const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1110, 698) : await png(60, 40);
    await fetch(`${base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: data });
  }
  await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [c.id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [c.id], expectedTotal: q.total, payWith: 'instapay' });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test('paid in advance, marked paid with nothing typed: a team member\'s waits for Management; Management\'s is saved', async () => {
  const fin = await addMember('farida', ['finance']);
  const o = await prepaidOrder();
  const wait = await call(`/api/admin/orders/${o.id}/payment`, 'PATCH', { status: 'paid' }, fin);
  assert.strictEqual(wait.status, 202, wait.text);
  assert.match(wait.json.approval.summary.en, new RegExp(`#${o.number} marked paid`));
  const now = (await call(`/api/admin/orders?ids=${o.id}`, 'GET', undefined, owner)).json.orders[0];
  assert.strictEqual(now.payment.status, 'awaiting', 'not paid yet');
  const done = await call(`/api/admin/orders/${o.id}/payment`, 'PATCH', { status: 'paid' }, owner);
  assert.strictEqual(done.status, 200, done.text);
  assert.strictEqual(done.json.payment.status, 'paid');
  // Back to not paid: at once, for the team member too.
  const back = await call(`/api/admin/orders/${o.id}/payment`, 'PATCH', { status: 'pending' }, fin);
  assert.strictEqual(back.status, 200, back.text);
  assert.strictEqual(back.json.payment.status, 'awaiting');
});

test('a printing house\'s job cost: a team member\'s small change is saved; one that adds more than the limit waits', async () => {
  const fin = await addMember('fathy', ['finance']);
  const h = (await call('/api/admin/houses', 'POST', { name: 'Limit House', whatsapp: '01112223399' }, owner)).json;
  const o = await prepaidOrder();
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/payment`, 'PATCH', { status: 'paid' }, owner)).status, 200);
  const sent = await call(`/api/admin/items/${o.items[0].id}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', due: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }), formats: ['pdf'] }, owner);
  assert.strictEqual(sent.status, 200, sent.text);
  const job = (await call(`/api/admin/parties/h-${h.id}`, 'GET', undefined, owner)).json.jobs[0];
  const small = await call(`/api/admin/job-charges/${job.id}`, 'PATCH', { amount: 300 }, fin);
  assert.strictEqual(small.status, 200, small.text);
  const big = await call(`/api/admin/job-charges/${job.id}`, 'PATCH', { amount: 50000 }, fin);
  assert.strictEqual(big.status, 202, big.text);
  assert.match(big.json.approval.summary.en, /Limit House/);
  assert.strictEqual((await call(`/api/admin/parties/h-${h.id}`, 'GET', undefined, owner)).json.summary.balance, 300, 'still 300');
  // A waiting order is not sent to a house.
  const o2 = await prepaidOrder();
  const no = await call(`/api/admin/items/${o2.items[0].id}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', due: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }), formats: ['pdf'] }, owner);
  assert.strictEqual(no.status, 409);
});

test('a cash place with money in it is not archived; once it is empty it can be', async () => {
  assert.strictEqual((await call('/api/admin/cash/moves', 'POST', { kind: 'deposit', placeId: 'vodafone', date: today, amount: 250, reason: 'capital', partnerId: 'ezzat' }, owner)).status, 201);
  const cur = (await call('/api/admin/finance/settings', 'GET', undefined, owner)).json.places;
  const without = cur.filter((p) => p.id !== 'vodafone');
  const no = await call('/api/admin/cash/places', 'PUT', { places: without }, owner);
  assert.strictEqual(no.status, 409, no.text);
  assert.match(no.json.error, /still has money/);
  assert.strictEqual((await call('/api/admin/cash/moves', 'POST', { kind: 'transfer', date: today, from: 'vodafone', to: 'cash', amount: 250 }, owner)).status, 201);
  const ok = await call('/api/admin/cash/places', 'PUT', { places: without }, owner);
  assert.strictEqual(ok.status, 200, ok.text);
  assert.ok(ok.json.places.find((p) => p.id === 'vodafone').archived);
});

test('a bill cancelled: what is left of its stock leaves; pieces already used from it are owed again', async () => {
  const s = (await call('/api/admin/parties', 'POST', { name: 'Paper Co' }, owner)).json;
  const m = await call('/api/admin/materials', 'POST', { name: 'Card stock', unit: 'piece', kind: 'supply', suppliers: [] }, owner);
  assert.strictEqual(m.status, 201, m.text);
  const good = await call('/api/admin/bills', 'POST', { partyId: s.id, date: today, lines: [{ materialId: m.json.id, qty: 10, price: 30 }] }, owner);
  assert.strictEqual(good.status, 201, good.text);
  const typo = await call('/api/admin/bills', 'POST', { partyId: s.id, date: today, lines: [{ materialId: m.json.id, qty: 10, price: 3, unit: 'carton' }] }, owner);
  assert.strictEqual(typo.status, 201, typo.text);
  assert.strictEqual(typo.json.bill.lines[0].unit, 'piece', 'in the material\'s own unit');
  const waste = await call('/api/admin/stock/waste', 'POST', { materialId: m.json.id, qty: 14, date: today, note: 'test' }, owner);
  assert.ok([200, 201].includes(waste.status), waste.text);
  const cancel = await call(`/api/admin/bills/${typo.json.bill.id}`, 'DELETE', undefined, owner);
  assert.strictEqual(cancel.status, 200, cancel.text);
  const mats = (await call('/api/admin/materials', 'GET', undefined, owner)).json.materials;
  const row = mats.find((x) => x.id === m.json.id);
  assert.strictEqual(row.stock, -4, 'the 6 left of the cancelled bill are gone; 4 are owed');
});

test('Accounts: an item costed fully from stock and a printing house needs no typed costs', () => {
  const order = { id: 'o1', number: 'POD-1', createdAt: '2026-11-20T10:00:00Z', customer: { name: 'x' }, subtotal: 300, shipping: 0, total: 300, payment: { method: 'cod', status: 'paid' },
    items: [{ id: 'i1', productId: 'nocosts', productName: { en: 'x', ar: 'x' }, price: 300, status: 'printed', sides: [{}] }] };
  const r = accounting.report({ orders: [order], costs: {}, expenses: [], settings: {}, jobCharges: [{ itemId: 'i1', amount: 80, priced: true }], stockMoves: [{ kind: 'use', itemId: 'i1', cost: 50 }] });
  assert.strictEqual(r.orders[0].items[0].costSource, 'real');
  assert.strictEqual(r.totals.missingCosts, 0);
  assert.strictEqual(r.orders[0].itemCost, 130);
});

test('Accounts profit takes off losses (spoiled or short materials, cancelled orders already made, fees, cash short) and adds other income', () => {
  const day = '2026-11-20';
  const made = { id: 'o2', number: 'POD-2', createdAt: `${day}T10:00:00Z`, customer: { name: 'y' }, subtotal: 500, shipping: 0, total: 500, payment: { method: 'cod', status: 'pending' }, cancelled: { reason: 'changed mind' },
    items: [{ id: 'i2', productId: 'mug', productName: { en: 'Mug', ar: 'مج' }, price: 500, status: 'printed', sides: [{}] }] };
  const r = accounting.report({
    orders: [made], costs: {}, expenses: [], settings: {}, from: '2026-11-01', to: '2026-11-30',
    jobCharges: [{ itemId: 'i2', amount: 200, priced: true }],
    stockMoves: [{ kind: 'use', itemId: 'i2', cost: 50, date: day }, { kind: 'waste', cost: 500, date: day }, { kind: 'count', cost: 300, date: day }, { kind: 'waste', cost: 999, date: '2026-10-01' }],
    stockLots: [{ source: 'count', qty: 2, unitCost: 25, date: day }],
    cashMoves: [{ kind: 'transfer', fee: 15, amount: 1000, date: day }, { kind: 'withdraw', reason: 'fees', amount: -10, date: day }, { kind: 'deposit', reason: 'income', amount: 120, date: day },
      { kind: 'deposit', reason: 'capital', amount: 5000, date: day }, { kind: 'count', start: true, amount: 0, counted: 900, date: day }, { kind: 'count', amount: -40, counted: 860, date: day }],
  });
  const t = r.totals;
  assert.strictEqual(t.cancelledCosts, 250, 'the materials and the house charge of the cancelled order');
  assert.strictEqual(t.stockLosses, 500 + 300 - 50, 'waste and a shortage, less a surplus found (October not counted)');
  assert.strictEqual(t.fees, 25);
  assert.strictEqual(t.cashDiff, -40);
  assert.strictEqual(t.otherIncome, 120, 'capital put in is not income');
  assert.strictEqual(t.otherCosts, 250 + 750 + 25 + 40);
  assert.strictEqual(t.netProfit, -(250 + 750 + 25 + 40) + 120);
  const csv = accounting.reportCsv(r, (id) => id, { lang: 'en' });
  assert.match(csv, /Losses and fees/);
  assert.match(csv, /Other income/);
});

test('a pack takes its recipe for every piece in it: 100 business cards take 100 cards', async () => {
  const m = await call('/api/admin/materials', 'POST', { name: 'Blank card', unit: 'piece', kind: 'blank', suppliers: [] }, owner);
  assert.strictEqual(m.status, 201, m.text);
  assert.strictEqual((await call('/api/admin/recipes/bizcards', 'PUT', { recipe: [{ materialId: m.json.id, qty: 1 }] }, owner)).status, 200);
  const o = await prepaidOrder();
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/payment`, 'PATCH', { status: 'paid' }, owner)).status, 200);
  // (Made at a printer, back and checked: no printing in house, #240.)
  const done = await madeOutside((url, method, body) => call(url, method, body, owner), o.items[0].id);
  assert.strictEqual(done.status, 200, done.text);
  const row = (await call('/api/admin/materials', 'GET', undefined, owner)).json.materials.find((x) => x.id === m.json.id);
  assert.strictEqual(row.stock, -100);
});

test('a return to a supplier can send goods back: they leave stock as a return, not as waste', async () => {
  const s = (await call('/api/admin/parties', 'POST', { name: 'Return Co' }, owner)).json;
  const m = (await call('/api/admin/materials', 'POST', { name: 'Mug box', unit: 'piece', kind: 'packaging', suppliers: [] }, owner)).json;
  assert.strictEqual((await call('/api/admin/bills', 'POST', { partyId: s.id, date: today, lines: [{ materialId: m.id, qty: 50, price: 4 }] }, owner)).status, 201);
  const r = await call('/api/admin/supplier-returns', 'POST', { partyId: s.id, date: today, amount: 40, materialId: m.id, qty: 10 }, owner);
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual(r.json.ret.text, 'Mug box', 'named after the material when nothing is typed');
  assert.strictEqual(r.json.party.balance, 160);
  const row = (await call('/api/admin/materials', 'GET', undefined, owner)).json.materials.find((x) => x.id === m.id);
  assert.strictEqual(row.stock, 40);
  assert.strictEqual((await call('/api/admin/supplier-returns', 'POST', { partyId: s.id, date: today, amount: 4, materialId: m.id }, owner)).status, 400, 'how many');
  assert.strictEqual((await call('/api/admin/supplier-returns', 'POST', { partyId: s.id, date: today, amount: 4, materialId: 'nope', qty: 1 }, owner)).status, 400);
});

test('done, then undone from the toast: its materials go back to stock; remade with a reason: the first ones are waste', async () => {
  const m = (await call('/api/admin/materials', 'POST', { name: 'Card for undo', unit: 'piece', kind: 'blank', suppliers: [] }, owner)).json;
  assert.strictEqual((await call('/api/admin/recipes/bizcards', 'PUT', { recipe: [{ materialId: m.id, qty: 1 }] }, owner)).status, 200);
  const level = async () => (await call('/api/admin/materials', 'GET', undefined, owner)).json.materials.find((x) => x.id === m.id).stock;
  const o = await prepaidOrder();
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/payment`, 'PATCH', { status: 'paid' }, owner)).status, 200);
  const item = `/api/admin/items/${o.items[0].id}`;
  // (Sent to a printer and back: no printing in house, #240. «سليمة ✓», then taken back from the toast.)
  await bringBack((url, method, body) => call(url, method, body, owner), o.items[0].id);
  assert.strictEqual((await call(item, 'PATCH', { status: 'printed', from: 'printing' }, owner)).status, 200);
  assert.strictEqual(await level(), -100);
  const undo = await call(item, 'PATCH', { status: 'printing', from: 'printed' }, owner);
  assert.strictEqual(undo.status, 200, undo.text);
  assert.strictEqual(undo.json.house && undo.json.house.state, 'back', 'back from the printer again, to check');
  assert.strictEqual(await level(), 0, 'given back');
  assert.strictEqual((await call(item, 'PATCH', { status: 'printed', from: 'printing' }, owner)).status, 200);
  assert.strictEqual(await level(), -100, 'taken once more, not twice');
});

test('approval cards for finance requests read in words: the place, the account, the day; no internal values', async () => {
  const fin = await addMember('fawzy', ['finance']);
  const s = (await call('/api/admin/parties', 'POST', { name: 'Card Words Co' }, owner)).json;
  const held = await call('/api/admin/supplier-payments', 'POST', { partyId: s.id, amount: 9000, date: today, placeId: 'cash' }, fin);
  assert.strictEqual(held.status, 202, held.text);
  const card = (await call('/api/admin/approvals', 'GET', undefined, owner)).json.approvals.find((x) => x.id === held.json.approval.id);
  const shown = JSON.stringify(card.changes);
  assert.match(shown, /Card Words Co/);
  assert.match(shown, /"ar":"المكان"/);
  assert.match(shown, /الخزنة|Cash/);
  assert.doesNotMatch(shown, /placeId|partyId|"cash"/);
  assert.doesNotMatch(shown, /\d{4}-\d{2}-\d{2}/, 'the day in words');
  const count = await call('/api/admin/cash/moves', 'POST', { kind: 'count', placeId: 'bank', date: today, counted: 70 }, fin);
  assert.strictEqual(count.status, 202, count.text);
  const card2 = (await call('/api/admin/approvals', 'GET', undefined, owner)).json.approvals.find((x) => x.id === count.json.approval.id);
  assert.doesNotMatch(JSON.stringify(card2.changes), /expectDiff/);
  assert.match(JSON.stringify(card2.changes), /جرد/);
});

test('Management takes back a return (its goods back in stock), a cash entry, a waste entry and a count; a team member may not', async () => {
  const fin = await addMember('fadia', ['finance']);
  const s = (await call('/api/admin/parties', 'POST', { name: 'Undo Co' }, owner)).json;
  const m = (await call('/api/admin/materials', 'POST', { name: 'Undo box', unit: 'piece', kind: 'packaging', suppliers: [] }, owner)).json;
  const level = async () => (await call('/api/admin/materials', 'GET', undefined, owner)).json.materials.find((x) => x.id === m.id).stock;
  assert.strictEqual((await call('/api/admin/bills', 'POST', { partyId: s.id, date: today, lines: [{ materialId: m.id, qty: 20, price: 5 }] }, owner)).status, 201);
  const ret = (await call('/api/admin/supplier-returns', 'POST', { partyId: s.id, date: today, amount: 25, materialId: m.id, qty: 5 }, owner)).json.ret;
  assert.strictEqual(await level(), 15);
  assert.strictEqual((await call(`/api/admin/supplier-returns/${ret.id}`, 'DELETE', undefined, fin)).status, 403, 'Management only');
  assert.strictEqual((await call(`/api/admin/supplier-returns/${ret.id}`, 'DELETE', undefined, owner)).status, 200);
  assert.strictEqual(await level(), 20, 'the goods are back');
  assert.strictEqual((await call(`/api/admin/parties/${s.id}`, 'GET', undefined, owner)).json.summary.balance, 100);
  // Waste and a count, taken back.
  const w = await call('/api/admin/stock/waste', 'POST', { materialId: m.id, qty: 3, date: today, note: 'x' }, owner);
  assert.strictEqual(await level(), 17);
  const wasteId = (await call('/api/admin/materials', 'GET', undefined, owner)).json.moves.find((x) => x.materialId === m.id && x.kind === 'waste').id;
  assert.ok(w.status === 201 && wasteId);
  assert.strictEqual((await call(`/api/admin/stock/waste/${wasteId}`, 'DELETE', undefined, owner)).status, 200);
  assert.strictEqual(await level(), 20);
  const c = await call('/api/admin/stock/count', 'POST', { materialId: m.id, counted: 26, date: today }, owner);
  assert.strictEqual(c.status, 201, c.text);
  assert.strictEqual(await level(), 26);
  const countId = (await call('/api/admin/materials', 'GET', undefined, owner)).json.counts.find((x) => x.materialId === m.id).id;
  assert.strictEqual((await call(`/api/admin/stock/counts/${countId}`, 'DELETE', undefined, owner)).status, 200);
  assert.strictEqual(await level(), 20, 'the surplus left');
  assert.ok(!(await call('/api/admin/materials', 'GET', undefined, owner)).json.counts.some((x) => x.id === countId));
  // A transfer, taken back by either of its two lines.
  const bal = async () => Object.fromEntries((await call('/api/admin/cash', 'GET', undefined, owner)).json.places.map((p) => [p.id, p.balance]));
  const before = await bal();
  const tr = (await call('/api/admin/cash/moves', 'POST', { kind: 'transfer', date: today, from: 'cash', to: 'bank', amount: 300, fee: 3 }, owner)).json;
  assert.strictEqual((await call(`/api/admin/cash/moves/${tr.id}-in`, 'DELETE', undefined, owner)).status, 200);
  assert.deepStrictEqual(await bal(), before);
  assert.strictEqual((await call(`/api/admin/cash/moves/${tr.id}`, 'DELETE', undefined, owner)).status, 404);
});

test('a team member\'s bill on credit over the limit waits for Management, with that account\'s other bills entered today', async () => {
  const fin = await addMember('fouad', ['finance']);
  const s = (await call('/api/admin/parties', 'POST', { name: 'Credit Co' }, owner)).json;
  const bill = (total) => call('/api/admin/bills', 'POST', { partyId: s.id, date: today, lines: [{ text: 'Paper', qty: 1, price: total }] }, fin);
  assert.strictEqual((await bill(3000)).status, 200, 'saved at once');
  const second = await bill(3000);
  assert.strictEqual(second.status, 202, 'two bills of 3,000 the same day are 6,000: over the limit');
  assert.strictEqual((await bill(9000)).status, 202);
  assert.strictEqual((await call('/api/admin/bills', 'POST', { partyId: s.id, date: today, lines: [{ text: 'Paper', qty: 1, price: 9000 }] }, owner)).status, 201, 'Management\'s is saved');
});

test('money waiting for Management shows greyed in the cash book and on the account, not in any balance, until decided (#75)', async () => {
  const fin = await addMember('ola', ['finance']);
  const s = (await call('/api/admin/parties', 'POST', { name: 'Waiting Co' }, owner)).json;
  const before = (await call('/api/admin/cash', 'GET', undefined, fin)).json;
  const cashBefore = before.places.find((p) => p.id === 'cash').balance;
  // Over the limit: a withdrawal and a supplier payment wait.
  const wd = await call('/api/admin/cash/moves', 'POST', { kind: 'withdraw', placeId: 'cash', date: today, amount: '7,000', reason: 'other', note: 'rent' }, fin);
  assert.strictEqual(wd.status, 202, wd.text);
  const pay = await call('/api/admin/supplier-payments', 'POST', { partyId: s.id, amount: 6000, date: today, placeId: 'cash' }, fin);
  assert.strictEqual(pay.status, 202, pay.text);
  const cash = (await call('/api/admin/cash', 'GET', undefined, fin)).json;
  // (Only this test's requests: earlier tests in this file left others waiting.)
  const mine = (list) => list.filter((m) => [wd.json.approval.id, pay.json.approval.id].includes(m.approvalId));
  const rows = mine(cash.pending).map((m) => [m.kind, m.placeId, m.amount]);
  assert.deepStrictEqual(rows.sort(), [['supplier', 'cash', -6000], ['withdraw', 'cash', -7000]].sort());
  assert.ok(mine(cash.pending).every((m) => m.by === 'OLA'), 'who sent it');
  assert.strictEqual(cash.places.find((p) => p.id === 'cash').balance, cashBefore, 'not in the balance');
  const acct = (await call(`/api/admin/parties/${s.id}`, 'GET', undefined, fin)).json;
  assert.deepStrictEqual(acct.pending.map((x) => [x.kind, x.amount, x.placeId]), [['payment', 6000, 'cash']]);
  // Refused: gone from both.
  const list = (await call('/api/admin/approvals', 'GET', undefined, owner)).json.approvals;
  const id = list.find((x) => x.id === pay.json.approval.id).id;
  const no = await call(`/api/admin/approvals/${id}/reject`, 'POST', { note: 'not now' }, owner);
  assert.ok([200, 204].includes(no.status), no.text);
  assert.strictEqual((await call(`/api/admin/parties/${s.id}`, 'GET', undefined, fin)).json.pending.length, 0);
  assert.deepStrictEqual(mine((await call('/api/admin/cash', 'GET', undefined, fin)).json.pending).map((m) => m.kind), ['withdraw']);
});
