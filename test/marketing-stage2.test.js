'use strict';

// «التسويق» stage 2 (docs/marketing/README.md §5, §6, §8; picture m3): carts, customers, products opened but rarely
// bought, searches that found nothing; and through the shop: the route, who sees mobiles and profit, Excel, the kept
// cart totals, search beacons.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const M = require('../src/marketing');
const { searchWords } = require('../src/marketing-routes');
const { summarize, cairoDay } = require('../src/analytics-store');
const { startServer } = require('./marketing-server');

const H = 3600e3;
const NOW = Date.parse('2026-12-10T12:00:00Z');
const iso = (t) => new Date(t).toISOString();
const dayOf = (s) => cairoDay(Date.parse(s));

test('carts: grouped by the visitor-day key; open under 24 h, abandoned after, ordered ones neither', () => {
  const designs = {
    a1: { id: 'a1', cartKey: 'A', createdAt: iso(NOW - 2 * H), price: 100, productName: 'Mug' },
    a2: { id: 'a2', cartKey: 'A', createdAt: iso(NOW - 1 * H), price: 50, productName: 'Cap' },
    b1: { id: 'b1', cartKey: 'B', createdAt: iso(NOW - 30 * H), price: 300, productName: 'Hoodie' },
    c1: { id: 'c1', cartKey: 'C', createdAt: iso(NOW - 40 * H), price: 80, productName: 'Mug' },
    c2: { id: 'c2', cartKey: 'C', createdAt: iso(NOW - 39 * H), price: 80, productName: 'Mug', orderId: 'o1' },
    x: { id: 'x', createdAt: iso(NOW - 50 * H), price: 999 }, // (no key: from before the counter)
  };
  const s = M.cartsSums({ designs, now: NOW, from: '2026-12-01', to: '2026-12-10', dayOf });
  assert.deepStrictEqual([s.open, s.openValue], [1, 150]);
  assert.deepStrictEqual([s.abandoned, s.abandonedValue], [1, 300], 'C was ordered: not abandoned');
  assert.deepStrictEqual([s.started, s.avgCart], [3, round((150 + 300 + 160) / 3)]);
  assert.deepStrictEqual(s.list.map((r) => [r.who, r.value]), [['guest', 300]]);
});
const round = (n) => Math.round(n * 100) / 100;

test('carts: signed-in customers\' carts first in the follow-up list, with their name; kept totals for older days', () => {
  const designs = {
    d1: { id: 'd1', cartKey: 'K', createdAt: iso(NOW - 50 * H), price: 520, productName: { en: 'White mug', ar: 'ماج أبيض' } },
    d2: { id: 'd2', cartKey: 'G', createdAt: iso(NOW - 26 * H), price: 310, productName: 'Cap' },
  };
  const accountCarts = [{ customer: { id: 'c1', name: 'Mona Ali', phone: '01023456789' }, items: [{ designId: 'd1', addedAt: iso(NOW - 50 * H) }, { designId: 'gone', addedAt: iso(NOW) }] }];
  const s = M.cartsSums({ designs, accountCarts, now: NOW, from: '2026-12-01', to: '2026-12-10', dayOf });
  assert.deepStrictEqual(s.list.map((r) => [r.who, r.name || '', r.value]), [['account', 'Mona Ali', 520], ['guest', '', 310]]);
  assert.strictEqual(s.abandoned, 2);
  // A day over a week old, with kept totals: they count instead of its (maybe cleaned-up) designs.
  const t = M.cartsSums({ designs: {}, snapshots: { '2026-11-20': { abandoned: 4, abandonedValue: 900, started: 6, startedValue: 1500 } }, now: NOW, from: '2026-11-01', to: '2026-11-30', dayOf });
  assert.deepStrictEqual([t.abandoned, t.abandonedValue, t.started, t.avgCart], [4, 900, 6, 250]);
  assert.deepStrictEqual(M.cartsOfDay(designs, dayOf(iso(NOW - 26 * H)), dayOf, NOW), { abandoned: 1, abandonedValue: 310, started: 1, startedValue: 310 });
});

test('customers: from paid orders only; repeat within 90 days; new and returning; value in sales and profit', () => {
  const o = (id, phone, day, total, extra = {}) => ({ id, createdAt: `${day}T10:00:00Z`, customer: { name: `N${phone}`, phone, governorate: extra.gov || 'cairo' }, total, payment: { status: 'paid', paidAt: `${day}T10:00:00Z` }, ...extra });
  const orders = [
    o('1', '0101', '2026-06-01', 100), o('2', '0101', '2026-07-01', 200), // back within 90 days
    o('3', '0102', '2026-06-10', 300), o('4', '0102', '2026-12-05', 100, { gov: 'giza' }), // back after 6 months
    o('5', '0103', '2026-12-03', 400, { gov: 'giza' }), // new in December
    o('6', '0104', '2026-12-04', 999, { cancelled: { at: 'x' } }), // cancelled: never
    o('7', '0105', '2026-12-04', 50, { payment: { status: 'awaiting' } }), // not paid: never
  ];
  const profit = { 1: 40, 2: 80, 3: 120, 4: 30, 5: 150 };
  const u = M.customersSums({ orders, from: '2026-12-01', to: '2026-12-31', dayOf, today: '2026-12-10', profitOf: (id) => profit[id] });
  assert.strictEqual(u.customers, 3);
  assert.strictEqual(u.avgOrder, 250, '(100 + 400) ÷ 2 orders in December');
  assert.strictEqual(u.perCustomer, round1(5 / 3));
  assert.strictEqual(u.repeat, round1(100 / 3), 'one of three came back within 90 days');
  assert.deepStrictEqual([u.newOrders, u.returningOrders], [1, 1]);
  assert.strictEqual(u.ltvSales, round((100 + 200 + 300 + 100 + 400) / 3));
  assert.strictEqual(u.ltvProfit, round((40 + 80 + 120 + 30 + 150) / 3));
  assert.strictEqual(u.rough, false, 'six months of sales');
  assert.deepStrictEqual(u.top.map((c) => [c.name, c.orders, c.sales]), [['N0101', 2, 300], ['N0102', 2, 400], ['N0103', 1, 400]].sort((a, b) => b[2] - a[2] || b[1] - a[1]));
  assert.deepStrictEqual(u.governorates, [{ id: 'giza', share: 100 }]);
  const noProfit = M.customersSums({ orders, from: '2026-12-01', to: '2026-12-31', dayOf, today: '2026-12-10' });
  assert.ok(!('ltvProfit' in noProfit), 'no profit unless asked for');
  assert.strictEqual(M.customersSums({ orders: orders.slice(4, 5), from: '2026-12-01', to: '2026-12-31', dayOf, today: '2026-12-10' }).rough, true, 'under six months: approximate');
});
const round1 = (n) => Math.round(n * 10) / 10;

test('products opened a lot but rarely bought, and searches that found nothing', () => {
  const orders = [{ id: '1', createdAt: '2026-12-02T10:00:00Z', items: [{ productId: 'mug' }, { productId: 'mug' }], total: 1, payment: { status: 'paid', paidAt: '2026-12-02T10:00:00Z' } }];
  const v = M.viewsVsSales({ views: { mug: 40, hoodie: 640, cap: 5 }, orders, from: '2026-12-01', to: '2026-12-31', dayOf });
  assert.deepStrictEqual(v, [{ id: 'hoodie', views: 640, bought: 0, rate: 0, low: true }, { id: 'mug', views: 40, bought: 1, rate: 2.5, low: false }], 'cap opened under 20 times: not judged');
  assert.deepStrictEqual(M.noResults({ 'مخدة بصورة': { times: 40, none: 38 }, mug: { times: 9, none: 0 }, 'ماج سحري': { times: 21, none: 21 } }), [{ words: 'مخدة بصورة', times: 38 }, { words: 'ماج سحري', times: 21 }]);
});

test('search words: kept short and plain; never what looks like a person\'s details', () => {
  assert.strictEqual(searchWords('  Magic MUG!! '), 'magic mug');
  assert.strictEqual(searchWords('مُخدّة بصورة'), 'مخدة بصورة');
  assert.strictEqual(searchWords('01012345678'), '');
  assert.strictEqual(searchWords('٠١٠١٢٣٤٥٦٧٨'), '');
  assert.strictEqual(searchWords('POD-10234'), '');
  assert.strictEqual(searchWords('mona@mail.com'), '');
  assert.strictEqual(searchWords('mug 2026'), 'mug 2026');
  assert.ok(searchWords('x'.repeat(100)).length <= 40);
  assert.strictEqual(searchWords(5), '');
  const T = summarize([{ k: 'a', t: 1, e: 'search', s: 'mug', n: 3 }, { k: 'a', t: 2, e: 'search', s: 'مخدة', n: 0 }, { k: 'b', t: 3, e: 'search', s: 'مخدة', n: 0 }]);
  assert.deepStrictEqual(T.searches, { mug: { times: 1, none: 0 }, 'مخدة': { times: 2, none: 2 } });
  assert.strictEqual(T.visits, 0, 'a search alone is not a visit');
});

// ---------- Through the shop ----------
let S;
let owner;
const call = async (url, { method = 'GET', body, token, headers = {} } = {}) => {
  const r = await fetch(S.base + url, { method, headers: { ...(body !== undefined && typeof body !== 'string' ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const today = () => cairoDay(Date.now());

test('the route: carts and customers; mobiles and profit for Management only; Excel; searches counted', async (t) => {
  S = await startServer({ requireApproval: false });
  t.after(() => S.close());
  owner = (await call('/api/admin/login', { method: 'POST', body: { password: 'secret' } })).json.token;
  const now = Date.now();
  S.store.mutate((db) => {
    db.customers = [...(db.customers || []), { id: 'cust1', name: 'Mona Ali', phone: '01023456789', createdAt: iso(now) }];
    db.designs.d1 = { id: 'd1', cartKey: 'K1', createdAt: iso(now - 30 * H), price: 520, productName: 'White mug', productId: 'mug', status: 'ready' };
    db.designs.d2 = { id: 'd2', cartKey: 'K2', createdAt: iso(now - 2 * H), price: 200, productName: 'Cap', productId: 'cap', status: 'ready' };
    db.orders.push({ id: 'p1', number: 'POD-9', createdAt: iso(now), customer: { name: 'Mona Ali', phone: '01023456789', governorate: 'cairo' }, items: [], subtotal: 0, shipping: 0, total: 400, payment: { status: 'paid', paidAt: iso(now) } });
  });
  fs.mkdirSync(path.join(S.dataDir, 'accounts', 'cust1'), { recursive: true });
  fs.writeFileSync(path.join(S.dataDir, 'accounts', 'cust1', 'cart.json'), JSON.stringify({ items: [{ designId: 'd1', addedAt: iso(now - 30 * H) }] }));
  const q = `from=${cairoDay(now - 5 * 864e5)}&to=${today()}`;
  const r = await call(`/api/admin/marketing/customers?${q}`, { token: owner });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.carts.open, r.json.carts.abandoned], [1, 1]);
  assert.deepStrictEqual(r.json.carts.list[0], { who: 'account', name: 'Mona Ali', phone: '01023456789', items: ['White mug'], value: 520, last: r.json.carts.list[0].last, key: 'a:cust1', consent: 'none' });
  assert.strictEqual(r.json.customers.customers, 1);
  assert.ok('ltvProfit' in r.json.customers, 'Management sees the value in profit');
  assert.deepStrictEqual(r.json.customers.governorates, [{ id: 'cairo', share: 100, name: { en: 'Cairo', ar: 'القاهرة' } }]);
  // The «التسويق» role: no mobiles, no profit.
  const made = await call('/api/admin/staff', { method: 'POST', body: { name: 'Sara', username: 'sara', roles: ['marketing'] }, token: owner });
  await call('/api/admin/setup', { method: 'POST', body: { token: new URL(made.json.setupLink).searchParams.get('setup'), password: 'sara-long-password' } });
  const mk = (await call('/api/admin/login', { method: 'POST', body: { username: 'sara', password: 'sara-long-password' } })).json.token;
  const m = await call(`/api/admin/marketing/customers?${q}`, { token: mk });
  assert.strictEqual(m.status, 200);
  assert.ok(!('phone' in m.json.carts.list[0]) && !('phone' in m.json.customers.top[0]), 'no mobiles');
  assert.ok(!('ltvProfit' in m.json.customers), 'no profit');
  assert.ok(!/01023456789/.test(m.text));
  // Excel: the numbers, the best customers, the governorates; no mobiles.
  const csv = await call(`/api/admin/marketing.csv?${q}&part=customers&lang=en`, { token: owner });
  assert.match(csv.text, /Open now,1/);
  assert.match(csv.text, /Mona Ali,1,400/);
  assert.match(csv.text, /Cairo,100/);
  assert.ok(!/01023456789/.test(csv.text));
  const csvAr = await call(`/api/admin/marketing.csv?${q}&part=customers`, { token: mk });
  assert.match(csvAr.text, /القاهرة,100/);
  assert.ok(!/مكسب/.test(csvAr.text), 'the role\'s file has no profit');
  // Searches: two that found nothing, one with results; a mobile typed into the search is never kept.
  const send = (b, ip) => call('/api/m/hit', { method: 'POST', body: JSON.stringify(b), headers: { 'Content-Type': 'text/plain', 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile Safari/537.36', 'X-Forwarded-For': ip } });
  await send({ ev: 'search', p: '/', s: 'مخدة بصورة', n: 0 }, '10.9.0.1');
  await send({ ev: 'search', p: '/', s: 'مخدة بصورة', n: 0 }, '10.9.0.2');
  await send({ ev: 'search', p: '/', s: 'mug', n: 4 }, '10.9.0.2');
  await send({ ev: 'search', p: '/', s: '01011112222', n: 0 }, '10.9.0.3');
  S.marketing.analytics.flush();
  const d = (await call(`/api/admin/marketing?${q}`, { token: owner })).json;
  assert.deepStrictEqual(d.noResults, [{ words: 'مخدة بصورة', times: 2 }]);
  assert.ok(!fs.readdirSync(path.join(S.dataDir, 'analytics')).some((f) => fs.readFileSync(path.join(S.dataDir, 'analytics', f), 'utf8').includes('01011112222')), 'the mobile never on disk');
  assert.ok(Array.isArray(d.views));
  // Kept cart totals: written for days 8 to 29 days ago.
  S.store.mutate((db) => { db.designs.old = { id: 'old', cartKey: 'K9', createdAt: iso(now - 10 * 864e5), price: 90, productName: 'Mug' }; });
  S.marketing.keepCartDays();
  const kept = JSON.parse(fs.readFileSync(path.join(S.dataDir, 'analytics', `carts-${cairoDay(now - 10 * 864e5)}.json`), 'utf8'));
  assert.deepStrictEqual(kept, { abandoned: 1, abandonedValue: 90, started: 1, startedValue: 90 });
});
