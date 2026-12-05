'use strict';

// «الإحصائيات» (Management's approved picture, 30 Nov 2026): the totals of a period against the one before, the four
// lists, every product with its 6-month trend, one product's details; counts for everyone who sees orders, amounts only
// for those who see them.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const stats = require('../src/stats');
const { madeOutside } = require('./made-outside');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
const tokens = {};
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-stats-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  if (server.closeAllConnections) server.closeAllConnections();
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function call(who, url, method = 'GET', body) {
  if (!tokens.owner) tokens.owner = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[who]}` }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
}
const admin = (...a) => call('owner', ...a);
async function staff(role) {
  const made = (await admin('/api/admin/staff', 'POST', { name: role, username: role, roles: [role] })).json;
  await post('/api/admin/setup', { token: new URL(made.setupLink, base).searchParams.get('setup'), password: `${role}-long-password-1` });
  tokens[role] = (await (await post('/api/admin/login', { username: role, password: `${role}-long-password-1` })).json()).token;
}
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function mugOrder() {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of r.files) {
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52);
    await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data });
  }
  await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [r.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test('the period before has the same length', () => {
  assert.deepStrictEqual(stats.previous('2026-11-01', '2026-11-30'), { from: '2026-10-02', to: '2026-10-31' });
  assert.deepStrictEqual(stats.previous('2026-11-30', '2026-11-30'), { from: '2026-11-29', to: '2026-11-29' });
  assert.strictEqual(stats.previous(null, '2026-11-30'), null);
});

test('the four lists: best, least (live products), comes back a lot (2+ problem orders), sells a lot but earns little', () => {
  const p = (productId, pieces, margin, problems = 0, orders = 4) => ({ productId, pieces, revenue: pieces * 10, margin, problems, problemRate: orders ? (problems / orders) * 100 : 0 });
  const rows = [p('a', 50, 40), p('b', 30, 12, 2), p('c', 20, 35, 1), p('d', 5, 10), p('e', 0, null, 0, 0)];
  const l = stats.listsOf(rows, new Set(['a', 'b', 'c', 'd', 'e']));
  assert.deepStrictEqual(l.best, ['a', 'b', 'c', 'd']);
  assert.deepStrictEqual(l.least.slice(0, 2), ['e', 'd']);
  assert.deepStrictEqual(l.returns, ['b']);
  // (d earns little too, but sells less than the middle product.)
  assert.deepStrictEqual(l.lowMargin, ['b']);
  // (No costs filled in: no margin, so never "earns little", however much it sells. Issue #126.)
  const nc = stats.listsOf([{ ...p('f', 90, null), noCost: 3 }, ...rows], new Set(['a', 'f']));
  assert.strictEqual(nc.best[0], 'f');
  assert.deepStrictEqual(nc.lowMargin, ['b']);
});

test('the screen\'s numbers: totals, the product table, one product; amounts hidden from people who don\'t see them', async () => {
  const a = await mugOrder();
  await mugOrder();
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  const r = await admin(`/api/admin/stats?from=${today}&to=${today}`);
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.totals.orders, 2);
  assert.strictEqual(r.json.totals.jobs, 2);
  assert.strictEqual(r.json.totals.products, 1);
  assert.strictEqual(r.json.totals.pieces, 2);
  assert.ok(r.json.totals.revenue > 0);
  assert.ok(r.json.previous && r.json.previous.totals.orders === 0);
  const mug = r.json.products.find((x) => x.productId === 'mug');
  assert.strictEqual(mug.pieces, 2);
  assert.strictEqual(mug.trend.length, 6);
  assert.strictEqual(mug.trend[5], 2);
  assert.deepStrictEqual(r.json.lists.best, ['mug']);
  // Products that sold nothing are in the table too (the least sold list).
  assert.ok(r.json.products.some((x) => x.pieces === 0));

  const d = await admin(`/api/admin/stats/products/mug?from=${today}&to=${today}`);
  assert.strictEqual(d.status, 200, d.text);
  assert.strictEqual(d.json.pieces, 2);
  assert.strictEqual(d.json.orders, 2);
  assert.ok(d.json.money.perPiece.price > 0);
  assert.strictEqual(d.json.trend.at(-1).pieces, 2);
  assert.strictEqual(a.items.length, 1);

  // Operations sees orders, not amounts: counts yes, money no.
  await staff('operations');
  const s = await call('operations', `/api/admin/stats?from=${today}&to=${today}`);
  assert.strictEqual(s.status, 200, s.text);
  assert.strictEqual(s.json.totals.orders, 2);
  for (const k of ['revenue', 'profit', 'avgOrder']) assert.ok(!(k in s.json.totals), k);
  assert.ok(!('revenue' in s.json.products[0]) && !('margin' in s.json.products[0]));
  const sd = await call('operations', `/api/admin/stats/products/mug?from=${today}&to=${today}`);
  assert.strictEqual(sd.json.pieces, 2);
  assert.ok(!('money' in sd.json) || !('perPiece' in sd.json.money));
  // (Counts stay counts: «رجّعنا فلوس» was «ليس رقمًا» for Operations, its `refunded` dropped as money. Issue #123, 5.1.)
  assert.strictEqual(sd.json.problems.refundedCount, 0);
  assert.strictEqual(s.json.complaints.refundedCount, 0);
  // No costs filled in for the mug: the profit is approximate, one product without costs, and the mug has no margin.
  assert.ok(r.json.totals.missingCosts >= 2);
  assert.strictEqual(r.json.totals.noCostProducts, 1);
  assert.strictEqual(mug.noCost, 2);
  assert.strictEqual(mug.margin, null);
  assert.deepStrictEqual(d.json.costed, { lines: 2, noCost: 2 });
  assert.strictEqual(d.json.money.margin, null);

  // The file for Excel: Arabic headings, money columns only for people who see amounts.
  const csv = async (who) => (await fetch(`${base}/api/admin/stats.csv?from=${today}&to=${today}`, { headers: { Authorization: `Bearer ${tokens[who]}`, 'x-lang': 'ar' } })).text();
  const full = await csv('owner');
  assert.match(full.split('\r\n')[0], /^\ufeff?المنتج,الطلبات,القطع,المبيعات,التكلفة,المكسب/);
  assert.match(full, /\r\n[^\r\n]*,2,2,\d/);
  const plain = await csv('operations');
  assert.ok(!/المبيعات|المكسب/.test(plain));
  assert.match(plain.split('\r\n')[0], /^\ufeff?المنتج,الطلبات,القطع,طلبات فيها مشكلة/);
});

test('items sold with no costs filled in: counted per product; none costed → no margin; some → still a margin (approximate)', () => {
  const zero = { blank: 0, print: 0, embroidery: 0, other: 0 };
  const orders = [
    { id: 'o1', createdAt: '2026-11-10T10:00:00Z', items: [{ id: 'i1', productId: 'mug', copies: 1 }, { id: 'i2', productId: 'tee', copies: 1, costAtOrder: { blank: 50, print: 50, total: 100, set: true } }] },
    { id: 'o2', createdAt: '2026-11-11T10:00:00Z', items: [{ id: 'i3', productId: 'tee', copies: 1 }, { id: 'i4', productId: 'cap', copies: 1 }, { id: 'i5', productId: 'pen', copies: 1 }] },
  ];
  const report = {
    totals: { revenue: 600, grossProfit: 290, missingCosts: 3 },
    products: [{ productId: 'mug', sales: 100, cost: 0 }, { productId: 'tee', sales: 300, cost: 100 }, { productId: 'cap', sales: 100, cost: 10 }, { productId: 'pen', sales: 100, cost: 0 }],
    orders: [
      { items: [{ id: 'i1', productId: 'mug', costSource: 'current', costParts: zero }, { id: 'i2', productId: 'tee', costSource: 'order', costParts: { ...zero, blank: 50, print: 50 } }] },
      // (i4: costed only by a printer's charge, nothing typed: no costs yet. i5: the admin's own cost: costed.)
      { items: [{ id: 'i3', productId: 'tee', costSource: 'current', costParts: zero }, { id: 'i4', productId: 'cap', costSource: 'house', costParts: { ...zero, print: 10 } }, { id: 'i5', productId: 'pen', costSource: 'actual', costParts: null }, { id: 'g', productId: 'mug', gift: true, costSource: 'current', costParts: zero }] },
    ],
  };
  assert.strictEqual(stats.noCostLine({ costSource: 'stock', costParts: { ...zero, blank: 30 } }, {}), true, 'materials from stock, nothing typed');
  assert.strictEqual(stats.noCostLine({ costSource: 'current', costParts: { ...zero, other: 5 } }, {}), false);
  const t = stats.totalsOf(report, orders);
  assert.deepStrictEqual([t.missingCosts, t.noCostProducts], [3, 3]);
  const rows = stats.productsOf({ report, orders, allOrders: orders, catalog: [], dayOf, today: TODAY });
  const by = Object.fromEntries(rows.map((p) => [p.productId, p]));
  assert.deepStrictEqual([by.mug.noCost, by.mug.margin], [1, null]);
  assert.deepStrictEqual([by.tee.noCost, by.tee.margin], [1, 66.7]);
  assert.deepStrictEqual([by.cap.noCost, by.cap.margin], [1, null]);
  assert.deepStrictEqual([by.pen.noCost, by.pen.margin], [0, 100]);
  const d = stats.productDetail({ productId: 'tee', report, orders, allOrders: orders, dayOf, today: TODAY, houseNames: new Map() });
  assert.deepStrictEqual([d.costed, d.money.margin], [{ lines: 2, noCost: 1 }, 66.7]);
  assert.strictEqual(stats.productDetail({ productId: 'mug', report, orders, allOrders: orders, dayOf, today: TODAY, houseNames: new Map() }).money.margin, null);
});

// ---------- Delays, complaints, printers and workshops (Management's second picture, 30 Nov) ----------
const dayOf = (iso) => String(iso).slice(0, 10);
const TODAY = '2026-11-30';
const trip = (houseId, at, due, extra = {}) => ({ houseId, houseName: houseId.toUpperCase(), at: `${at}T09:00:00Z`, due, ...extra });

test('a trip against its agreed day: on time, late and back, late and still out, no agreed day', () => {
  assert.deepStrictEqual(stats.tripTiming(trip('a', '2026-11-20', '2026-11-25', { backAt: '2026-11-25T15:00:00Z' }), dayOf, TODAY).late, false);
  const lateBack = stats.tripTiming(trip('a', '2026-11-20', '2026-11-25', { readyAt: '2026-11-28T10:00:00Z', backAt: '2026-11-29T10:00:00Z' }), dayOf, TODAY);
  assert.deepStrictEqual([lateBack.late, lateBack.lateDays, lateBack.open, lateBack.judged], [true, 3, false, true], 'ready counts, not back');
  const out = stats.tripTiming(trip('a', '2026-11-20', '2026-11-26', { state: 'away' }), dayOf, TODAY);
  assert.deepStrictEqual([out.late, out.lateDays, out.open], [true, 4, true]);
  const notYet = stats.tripTiming(trip('a', '2026-11-29', '2026-12-02', { state: 'away' }), dayOf, TODAY);
  assert.deepStrictEqual([notYet.judged, notYet.late], [false, false]);
  assert.strictEqual(stats.tripTiming(trip('a', '2026-11-20', null, { backAt: '2026-11-29T10:00:00Z' }), dayOf, TODAY).judged, false);
});

test('an order against the promised day, and why it was late: a printer or workshop, made again, or our side', () => {
  const order = (extra, items = [{ productId: 'mug' }]) => ({ id: 'o', items, delivery: { by: '2026-11-25', speed: 'standard' }, ...extra });
  assert.strictEqual(stats.orderTiming(order({ shipment: { deliveredAt: '2026-11-24T10:00:00Z' } }), dayOf, TODAY).late, false);
  const ours = stats.orderTiming(order({ shipment: { shippedAt: '2026-11-27T10:00:00Z' } }), dayOf, TODAY);
  assert.deepStrictEqual([ours.late, ours.lateDays, ours.open, ours.reason], [true, 2, false, 'ours']);
  const open = stats.orderTiming(order({}), dayOf, TODAY);
  assert.deepStrictEqual([open.late, open.open, open.lateDays], [true, true, 5]);
  const house = stats.orderTiming(order({}, [{ productId: 'mug', houseTrips: [trip('a', '2026-11-18', '2026-11-20', { backAt: '2026-11-24T10:00:00Z', state: 'done' })] }]), dayOf, TODAY);
  assert.strictEqual(house.reason, 'house');
  const redo = stats.orderTiming(order({}, [{ productId: 'mug', redos: [{ at: '2026-11-22T10:00:00Z', houseId: 'a' }] }]), dayOf, TODAY);
  assert.strictEqual(redo.reason, 'redo');
  assert.strictEqual(stats.orderTiming(order({ delivery: { by: '2026-12-05' } }), dayOf, TODAY).judged, false, 'not due yet');
});

test('the period\'s service numbers and each printer or workshop: late share, days, still out, made again, complaints, cost', () => {
  const o1 = { id: 'o1', number: 1, createdAt: '2026-11-10T10:00:00Z', delivery: { by: '2026-11-20', speed: 'express' }, shipment: { shippedAt: '2026-11-22T10:00:00Z' },
    items: [{ id: 'i1', productId: 'tshirt', productName: { en: 'T', ar: 'ت' }, copies: 10, houseTrips: [trip('a', '2026-11-11', '2026-11-14', { backAt: '2026-11-17T10:00:00Z', state: 'done' })], redos: [{ at: '2026-11-18T10:00:00Z', houseId: 'a', houseName: 'A' }] }],
    problems: [{ id: 'p1', at: '2026-11-25T10:00:00Z', itemId: 'i1', kind: 'print', status: 'solved', resolution: 'remade' }] };
  const o2 = { id: 'o2', number: 2, createdAt: '2026-11-12T10:00:00Z', delivery: { by: '2026-11-22' }, shipment: { deliveredAt: '2026-11-21T10:00:00Z' },
    items: [{ id: 'i2', productId: 'mug', productName: { en: 'M', ar: 'م' }, copies: 2, house: trip('b', '2026-11-13', '2026-11-16', { readyAt: '2026-11-16T10:00:00Z', state: 'back' }) }] };
  const o3 = { id: 'o3', number: 3, createdAt: '2026-11-26T10:00:00Z', delivery: { by: '2026-12-03' },
    items: [{ id: 'i3', productId: 'mug', productName: { en: 'M', ar: 'م' }, copies: 1, house: trip('a', '2026-11-26', '2026-11-28', { state: 'away' }) }, { id: 'i4', productId: 'mug', copies: 1, house: trip('b', '2026-11-26', null, { state: 'away' }) }] };
  const all = [o1, o2, o3];
  const sv = stats.serviceOf({ orders: all, allOrders: all, from: '2026-11-01', to: TODAY, dayOf, today: TODAY });
  assert.deepStrictEqual(sv.totals, { lateOrders: 1, judgedOrders: 2, lateOrderRate: 50, lateJobs: 2, judgedJobs: 3, lateJobRate: 66.7, complaints: 1, complaintOrders: 1, remade: 1 });
  assert.deepStrictEqual(sv.late.reasons, { house: 1, redo: 0, ours: 0 });
  assert.deepStrictEqual([sv.late.express, sv.late.open, sv.late.avgDays, sv.late.topProduct.productId], [1, 0, 2, 'tshirt']);
  assert.deepStrictEqual(sv.complaints, { kinds: [{ kind: 'print', n: 1 }], remade: 1, refundedCount: 0, open: 0 });
  assert.strictEqual(sv.noDue, 1);
  const hs = stats.housesOf({ allOrders: all, houses: [{ id: 'a', name: 'ورشة الأمل' }], charges: [{ houseId: 'a', date: '2026-11-11', amount: 300 }, { houseId: 'a', date: '2026-10-01', amount: 999 }, { houseId: 'a', date: '2026-11-12', amount: 50, void: true }], from: '2026-11-01', to: TODAY, dayOf, today: TODAY });
  const a = hs.find((h) => h.houseId === 'a');
  assert.deepStrictEqual(a, { houseId: 'a', name: 'ورشة الأمل', jobs: 2, pieces: 11, judged: 2, late: 2, lateRate: 100, lateDays: 2.5, avgDays: 6, open: 1, noDue: 0, remade: 1, complaints: 1, cost: 300 });
  const b = hs.find((h) => h.houseId === 'b');
  assert.deepStrictEqual([b.name, b.jobs, b.late, b.lateRate, b.noDue], ['B', 2, 0, 0, 1]);
  assert.strictEqual(hs[0].houseId, 'a', 'the latest first');
  const hd = stats.houseDetail({ houseId: 'a', allOrders: all, from: '2026-11-01', to: TODAY, dayOf, today: TODAY });
  assert.deepStrictEqual(hd.jobs.map((j) => [j.orderNumber, j.late, j.lateDays, j.open]), [[3, true, 2, true], [1, true, 3, false]]);
  assert.deepStrictEqual(hd.products.map((p) => [p.productId, p.pieces, p.late]), [['tshirt', 10, 1], ['mug', 1, 1]]);
});

test('made again: a problem solved «اتعملت تاني» counts, made by the shop and not delivered too; each item once (#130)', () => {
  const item = (id, extra = {}) => ({ id, productId: 'mug', productName: { en: 'M', ar: 'م' }, copies: 1, ...extra });
  // o1: made by the shop, shipped, not delivered, sent back to Production: no redo record, only the problem's resolution.
  const o1 = { id: 'o1', number: 1, createdAt: '2026-11-10T10:00:00Z', shipment: { shippedAt: null }, items: [item('i1'), item('i2')],
    problems: [{ id: 'p1', at: '2026-11-20T10:00:00Z', itemId: 'i1', kind: 'print', status: 'solved', resolution: 'remade' }] };
  // o2: delivered, made again (a new piece: `again`) and the problem solved remade: one item, not two.
  const o2 = { id: 'o2', number: 2, createdAt: '2026-11-11T10:00:00Z', shipment: { deliveredAt: '2026-11-15T10:00:00Z' }, items: [item('i3', { again: { at: '2026-11-21T10:00:00Z', n: 1 } })],
    problems: [{ id: 'p2', at: '2026-11-21T09:00:00Z', itemId: 'i3', kind: 'damaged', status: 'solved', resolution: 'remade' }] };
  // o3: a problem refunded, another still open, one reopened after "remade" (no resolution any more): not made again.
  const o3 = { id: 'o3', number: 3, createdAt: '2026-11-12T10:00:00Z', items: [item('i4'), item('i5')],
    problems: [{ id: 'p3', at: '2026-11-22T10:00:00Z', itemId: 'i4', kind: 'print', status: 'solved', resolution: 'refunded' }, { id: 'p4', at: '2026-11-22T10:00:00Z', itemId: 'i5', kind: 'print', status: 'looking', resolution: null }] };
  // o4: remade, reported last month: not this period's.
  const o4 = { id: 'o4', number: 4, createdAt: '2026-10-01T10:00:00Z', items: [item('i6')], problems: [{ id: 'p5', at: '2026-10-05T10:00:00Z', itemId: 'i6', kind: 'print', status: 'solved', resolution: 'remade' }] };
  const all = [o1, o2, o3, o4];
  const sv = stats.serviceOf({ orders: all.slice(0, 3), allOrders: all, from: '2026-11-01', to: TODAY, dayOf, today: TODAY });
  assert.strictEqual(sv.totals.remade, 2);
  assert.strictEqual(sv.complaints.remade, sv.totals.remade, 'the tile and the complaints card agree');
  assert.strictEqual(stats.serviceOf({ orders: [o4], allOrders: all, from: '2026-10-01', to: '2026-10-31', dayOf, today: TODAY }).totals.remade, 1);
});

test('a trip is kept when the item is finished and shipped, and counted for its printer or workshop', async () => {
  const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  const h = (await admin('/api/admin/houses', 'POST', { name: 'ورشة الأمل', whatsapp: '01112223355' })).json;
  const order = await mugOrder();
  const itemId = order.items[0].id;
  // (Sent for today, then the agreed day moved back two days: a send can't take a past day, #123 2.2.)
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], due: day(0) })).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/house-plan`, 'POST', { due: day(-2) })).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/house-back`, 'POST', {})).status, 200);
  for (const status of ['printed', 'shipped']) assert.strictEqual((await admin(`/api/admin/items/${itemId}`, 'PATCH', { status })).status, 200, status);
  const today = day(0);
  const r = (await admin(`/api/admin/stats?from=${today}&to=${today}`)).json;
  const row = r.houses.find((x) => x.houseId === h.id);
  assert.deepStrictEqual([row.jobs, row.late, row.lateDays, row.open], [1, 1, 2, 0]);
  assert.ok(r.totals.lateJobs >= 1);
  const d = (await admin(`/api/admin/stats/houses/${h.id}?from=${today}&to=${today}`)).json;
  assert.deepStrictEqual([d.name, d.jobs.length, d.jobs[0].late, d.jobs[0].orderNumber], ['ورشة الأمل', 1, true, order.number]);
  // Operations sees it, without the cost.
  const s = await call('operations', `/api/admin/stats?from=${today}&to=${today}`);
  assert.ok(!('cost' in s.json.houses[0]));
  assert.strictEqual((await admin('/api/admin/stats/houses/nope')).status, 404);
});

test('«الأرقام» on «اليوم»: in the works now, and today / this week (from Saturday) / this month / this year', () => {
  const o = (id, created, extra = {}, items = [{ productId: 'mug', copies: 2, status: 'queued' }]) => ({ id, createdAt: `${created}T10:00:00Z`, items, ...extra });
  const live = [
    o('a', '2026-11-30', {}, [{ productId: 'mug', copies: 2, status: 'queued', house: trip('h', '2026-11-30', '2026-12-02', { state: 'away' }) }, { productId: 'tshirt', quantities: [{ qty: 3 }, { qty: 2 }], status: 'printed' }]),
    o('b', '2026-11-28'),
    o('c', '2026-11-02', { shipment: { shippedAt: '2026-11-05T10:00:00Z' } }, [{ productId: 'cap', copies: 1, status: 'shipped' }]),
    o('d', '2026-03-10', {}, [{ productId: 'mug', copies: 1, status: 'printing' }]),
    o('e', '2025-12-20', { shipment: { deliveredAt: '2025-12-28T10:00:00Z' } }),
  ];
  const n = stats.numbersOf({ live, dayOf, today: TODAY });
  // (No printing in house, #240: what is in the works is not sent yet, at a printer or workshop, or back to check; an old
  // «printing» with no trip counts as not sent.)
  assert.deepStrictEqual(n.now, { orders: 3, jobs: 3, pieces: 5, toSend: 2, atHouses: 1, back: 0, atHouseJobs: 1 });
  const split = stats.numbersOf({ dayOf, today: TODAY, live: [o('f', '2026-11-30', {}, [
    { productId: 'mug', copies: 1, status: 'printing', house: trip('h', '2026-11-29', '2026-12-02', { state: 'back' }) },
    { productId: 'mug', copies: 1, status: 'printing', plan: { jobs: [{ house: trip('h', '2026-11-29', '2026-12-02', { state: 'back' }) }, { house: trip('w', '2026-11-30', '2026-12-03', { state: 'away' }) }] } },
    { productId: 'mug', copies: 1, status: 'printing', plan: { jobs: [{ house: null }, { house: trip('w', '2026-11-30', '2026-12-03', { state: 'away' }) }] } },
    { productId: 'mug', copies: 1, status: 'review' },
  ])] }).now;
  assert.deepStrictEqual([split.toSend, split.atHouses, split.back, split.jobs], [0, 1, 2, 4], 'a plan with one job back is to check; one in review is not to send yet');
  // #282 F12: an unpaid order's pieces don't wait to be sent (prepayment only); a paid one's do.
  const pay = (status) => stats.numbersOf({ dayOf, today: TODAY, live: [o('g', '2026-11-30', { payment: { method: 'instapay', status } })] }).now.toSend;
  assert.deepStrictEqual([pay('awaiting'), pay('checking'), pay('paid')], [0, 0, 1]);
  assert.deepStrictEqual(n.periods.today, { orders: 1, jobs: 2, products: 2, pieces: 7 });
  assert.deepStrictEqual(n.periods.week, { orders: 2, jobs: 3, products: 2, pieces: 9 }, 'Saturday 28 Nov to Monday 30 Nov');
  assert.deepStrictEqual(n.periods.month, { orders: 3, jobs: 4, products: 3, pieces: 10 });
  assert.deepStrictEqual(n.periods.year, { orders: 4, jobs: 5, products: 3, pieces: 11 });
});

test('made at a printer, shipped, not delivered, sent back and solved «اتعملت تاني»: the tile and the complaints card both say 1 (#130)', async () => {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  const counts = async () => { const r = (await admin(`/api/admin/stats?from=${today}&to=${today}`)).json; return [r.totals.remade, r.complaints.remade]; };
  const [tile0, card0] = await counts();
  const o = await mugOrder();
  const itemId = o.items[0].id;
  // (Made at a printer, back and checked, then shipped: no printing in house, #240.)
  assert.strictEqual((await madeOutside(admin, itemId)).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'shipped' })).status, 200);
  const rep = await fetch(`${base}/api/orders/${o.id}/problems`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-order-key': o.key }, body: JSON.stringify({ itemId, kind: 'print' }) });
  assert.strictEqual(rep.status, 201, await rep.clone().text());
  const pid = (await rep.json()).problemId;
  assert.strictEqual((await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'queued', redoReason: 'The print is not like the design' })).status, 200);
  const solved = await admin(`/api/admin/orders/${o.id}/problems/${pid}`, 'PATCH', { status: 'solved', resolution: 'remade' });
  assert.strictEqual(solved.status, 200, solved.text);
  assert.deepStrictEqual(await counts(), [tile0 + 1, card0 + 1]);
});
