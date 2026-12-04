'use strict';

// «التسويق» stage 1 through the shop (test/marketing-server.js wires src/marketing-routes.js as src/app.js will):
// the beacon, who is counted, the tab's numbers from paid orders only, the role, the tools and the page policy.
const test = require('node:test');
const assert = require('node:assert');
const { startServer } = require('./marketing-server');
const { ordersSums, overview } = require('../src/marketing');
const { cairoDay } = require('../src/analytics-store');

const PHONE = 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
const PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
let S;
let owner;
const call = async (url, { method = 'GET', body, token, headers = {} } = {}) => {
  const r = await fetch(S.base + url, {
    method,
    headers: { ...(body !== undefined && typeof body !== 'string' ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text, headers: r.headers };
};
/** One beacon as the site sends it (text/plain JSON), from a visitor's address and browser. */
const hit = (data, { ip = '10.0.0.1', ua = PHONE, country } = {}) => call('/api/m/hit', { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'text/plain;charset=UTF-8', 'User-Agent': ua, 'X-Forwarded-For': ip, ...(country ? { 'CF-IPCountry': country } : {}) } });
const today = () => cairoDay(Date.now());
const addMember = async (username, roles) => {
  const r = await call('/api/admin/staff', { method: 'POST', body: { name: username, username, roles }, token: owner });
  assert.strictEqual(r.status, 201, r.text);
  const setup = new URL(r.json.setupLink).searchParams.get('setup');
  assert.strictEqual((await call('/api/admin/setup', { method: 'POST', body: { token: setup, password: `${username}-long-password` } })).status, 200);
  return (await call('/api/admin/login', { method: 'POST', body: { username, password: `${username}-long-password` } })).json.token;
};

test.before(async () => {
  S = await startServer({ requireApproval: false });
  owner = (await call('/api/admin/login', { method: 'POST', body: { password: 'secret' } })).json.token;
});
test.after(() => S.close());

test('the beacon answers 204 at once; bots, staff and broken beacons are not counted; visitors are', async () => {
  const r = await hit({ p: '/', q: { utm_source: 'instagram', utm_medium: 'cpc', utm_campaign: 'dec-hoodies' }, w: 390 }, { ip: '10.0.0.1', country: 'EG' });
  assert.strictEqual(r.status, 204);
  assert.strictEqual(r.text, '');
  await hit({ p: '/product', i: 'tshirt-classic', w: 390 }, { ip: '10.0.0.1', country: 'EG' });
  await hit({ p: '/editor', w: 390 }, { ip: '10.0.0.1', country: 'EG' });
  await hit({ p: '/editor', ev: 'cart' }, { ip: '10.0.0.1' });
  await hit({ p: '/', w: 1366 }, { ip: '10.0.0.2', ua: PC, country: 'SA' });
  await hit({ p: '/', r: 'www.google.com', w: 390 }, { ip: '10.0.0.3', country: 'EG' });
  // Not counted:
  await hit({ p: '/' }, { ip: '10.0.0.9', ua: 'facebookexternalhit/1.1' });
  await hit({ p: '/', staff: 1 }, { ip: '10.0.0.8' });
  await hit({ p: '/admin' }, { ip: '10.0.0.7' });
  await hit({ p: '/../../etc/passwd' }, { ip: '10.0.0.7' });
  assert.strictEqual((await call('/api/m/hit', { method: 'POST', body: '{broken', headers: { 'Content-Type': 'text/plain', 'User-Agent': PHONE } })).status, 204);
  assert.strictEqual((await call('/api/m/hit', { method: 'POST', body: 'x'.repeat(5000), headers: { 'Content-Type': 'text/plain', 'User-Agent': PHONE } })).status, 204, 'too big: still 204, nothing kept');
  S.marketing.analytics.flush();
  const d = (await call(`/api/admin/marketing?from=${today()}&to=${today()}`, { token: owner })).json;
  assert.strictEqual(d.totals.uniques, 3);
  assert.strictEqual(d.totals.visits, 3);
  assert.strictEqual(d.totals.views, 5);
  assert.deepStrictEqual(d.channels.map((c) => [c.channel, c.visits, c.uniques]), [['instagram', 1, 1], ['google', 1, 1], ['direct', 1, 1]]);
  assert.deepStrictEqual(d.funnel.slice(0, 5), [['visited', 3], ['product', 1], ['editor', 1], ['cart', 1], ['checkout', 0]]);
  assert.strictEqual(d.totals.egypt, 66.7);
  assert.strictEqual(d.totals.mobile, 66.7);
  assert.deepStrictEqual(d.pages[0], { page: '/', views: 3 });
  assert.ok(d.pages.some((p) => p.page === '/product:tshirt-classic'));
  assert.deepStrictEqual(d.campaigns.map((c) => [c.campaign, c.channel, c.visits]), [['dec-hoodies', 'instagram', 1]]);
  assert.strictEqual(d.since, today());
});

test('sales, paid orders and new customers come from paid orders only, on the day they were paid', async () => {
  const now = new Date().toISOString();
  const old = new Date(Date.now() - 40 * 864e5).toISOString();
  const order = (id, extra) => ({ id, number: `POD-${id}`, createdAt: now, customer: { name: 'X', phone: `0100000${id}` }, items: [], subtotal: 0, shipping: 0, discount: 0, total: 400, payment: { method: 'wallet', status: 'paid', paidAt: now }, ...extra });
  S.store.mutate((db) => {
    db.orders.push(
      order('1001', { source: { channel: 'instagram', campaign: 'dec-hoodies' } }),
      order('1002', { source: { channel: 'instagram', campaign: 'dec-hoodies' }, total: 600, refunds: [{ amount: 100 }] }),
      // A returning customer: their first paid order was 40 days ago.
      order('1003', { customer: { name: 'Old', phone: '01099999999' }, source: { channel: 'google' } }),
      order('0999', { customer: { name: 'Old', phone: '01099999999' }, createdAt: old, payment: { method: 'wallet', status: 'paid', paidAt: old } }),
      // Not paid, cancelled, expired: never counted as paid.
      order('1004', { payment: { method: 'wallet', status: 'awaiting' } }),
      order('1005', { cancelled: { at: now, reason: 'x' } }),
      order('1006', { payment: { method: 'wallet', status: 'awaiting' }, cancelled: { at: now, reason: 'notPaid', auto: true } }),
    );
  });
  const d = (await call(`/api/admin/marketing?from=${today()}&to=${today()}`, { token: owner })).json;
  assert.strictEqual(d.totals.paidOrders, 3);
  assert.strictEqual(d.totals.sales, 1300, '400 + (600 − 100 refunded) + 400');
  assert.strictEqual(d.totals.avgOrder, 433.33);
  assert.strictEqual(d.totals.newCustomers, 2, 'the old customer is not new');
  assert.strictEqual(d.totals.ordered, 6, 'every order placed today');
  assert.strictEqual(d.totals.expired, 1);
  assert.strictEqual(d.totals.bought, 0, '#206: none of the 3 paid orders came from a visitor the counter saw (no saved design under a counted key): no visitor bought, not 3 orders ÷ 3 visitors');
  const ig = d.channels.find((c) => c.channel === 'instagram');
  assert.deepStrictEqual([ig.paidOrders, ig.sales, ig.newCustomers], [2, 900, 2]);
  const g = d.channels.find((c) => c.channel === 'google');
  assert.deepStrictEqual([g.paidOrders, g.sales, g.newCustomers], [1, 400, 0]);
  assert.deepStrictEqual(d.campaigns[0], { campaign: 'dec-hoodies', channel: 'instagram', orders: 2, sales: 900, newCustomers: 2, visits: 1 });
  // The period before: asked for with pfrom/pto.
  const from = cairoDay(Date.now() - 45 * 864e5);
  const to = cairoDay(Date.now() - 30 * 864e5);
  const p = (await call(`/api/admin/marketing?from=${today()}&to=${today()}&pfrom=${from}&pto=${to}`, { token: owner })).json;
  assert.deepStrictEqual([p.previous.totals.paidOrders, p.previous.totals.sales, p.previous.totals.newCustomers], [1, 400, 1]);
});

test('Excel: the sources table with its total', async () => {
  const r = await call(`/api/admin/marketing.csv?from=${today()}&to=${today()}&lang=en`, { token: owner });
  assert.strictEqual(r.status, 200);
  assert.match(r.headers.get('content-disposition'), /attachment; filename="marketing-/);
  const lines = r.text.replace(/^﻿/, '').trim().split('\r\n');
  assert.strictEqual(lines[0], 'Source,Visits,Unique visitors,Paid orders,Bought (% of visitors),Sales (EGP),New customers');
  assert.match(lines[1], /^Instagram,1,1,2,/);
  assert.match(lines[lines.length - 1], /^Total,3,3,3,0,1300,2$/);
  const ar = await fetch(`${S.base}/api/admin/marketing.csv?from=${today()}&to=${today()}`, { headers: { Authorization: `Bearer ${owner}` } });
  const bytes = Buffer.from(await ar.arrayBuffer());
  assert.deepStrictEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf], 'a BOM: Excel reads the Arabic');
  assert.match(bytes.subarray(3).toString('utf8'), /^المصدر,زيارات/);
});

test('who sees the tab: Management and «التسويق»; the tools are Management\'s alone; the others never', async () => {
  assert.strictEqual((await call('/api/admin/marketing')).status, 401);
  const mk = await addMember('mona', ['marketing']);
  const fin = await addMember('fady', ['finance']);
  const r = await call(`/api/admin/marketing?from=${today()}&to=${today()}`, { token: mk });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.json.totals.sales, 1300, 'the role sees sales per channel');
  assert.ok(!/profit|cost/i.test(Object.keys(r.json.totals).join(',')), 'no profit or costs in stage 1');
  assert.strictEqual((await call('/api/admin/marketing/settings', { token: mk })).status, 200);
  assert.strictEqual((await call('/api/admin/marketing/settings', { method: 'PUT', body: { ga4: 'G-ABCDEF1234' }, token: mk })).status, 403);
  assert.strictEqual((await call('/api/admin/coupons', { token: mk })).status, 200, 'coupons, in the same menu group');
  assert.strictEqual((await call('/api/admin/accounts', { token: mk })).status, 403, 'not the books');
  assert.strictEqual((await call('/api/admin/orders', { token: mk })).status, 403, 'not the orders with their customers');
  assert.strictEqual((await call('/api/admin/marketing', { token: fin })).status, 403, 'Finance: not the Marketing tab');
  const session = (await call('/api/admin/session', { token: mk })).json;
  assert.deepStrictEqual(session.roles, ['marketing']);
  assert.ok(session.perms.includes('marketing.view') && !session.perms.includes('accounts.view') && !session.perms.includes('orders.amounts'));
});

test('Google Analytics: off until Management types its ID; then the site gets it and pages may load Google\'s script', async () => {
  const csp = async () => (await call('/')).headers.get('content-security-policy');
  assert.deepStrictEqual((await call('/api/m/config')).json, { ga4: null, wa: null });
  assert.ok(!(await csp()).includes('googletagmanager'), 'only our own site while it is off');
  assert.strictEqual((await call('/api/admin/marketing/settings', { method: 'PUT', body: { ga4: 'not-an-id' }, token: owner })).status, 400);
  const put = await call('/api/admin/marketing/settings', { method: 'PUT', body: { ga4: 'g-abcdef1234' }, token: owner });
  assert.strictEqual(put.status, 200, put.text);
  assert.deepStrictEqual(put.json, { ga4: 'G-ABCDEF1234', ga4On: true, countPreview: false, wa: true, waNumber: false, licence: '', cartEmail: true, cartWa: true });
  assert.deepStrictEqual((await call('/api/m/config')).json, { ga4: 'G-ABCDEF1234', wa: null });
  const policy = await csp();
  assert.match(policy, /script-src 'self'[^;]* https:\/\/www\.googletagmanager\.com/);
  assert.match(policy, /connect-src [^;]*google-analytics\.com/);
  assert.strictEqual((await call(`/api/admin/marketing?from=${today()}&to=${today()}`, { token: owner })).json.tools.ga4, true);
  // Off again: the ID emptied.
  await call('/api/admin/marketing/settings', { method: 'PUT', body: { ga4: '' }, token: owner });
  assert.deepStrictEqual((await call('/api/m/config')).json, { ga4: null, wa: null });
  assert.ok(!(await csp()).includes('googletagmanager'));
});

test('while the private preview is on, nobody is counted (unless Management says so)', async () => {
  S.store.mutate((db) => { db.preview = { ...(db.preview || {}), on: true, people: (db.preview && db.preview.people) || [] }; });
  S.marketing.analytics.flush();
  const before = (await call(`/api/admin/marketing?from=${today()}&to=${today()}`, { token: owner })).json.totals.views;
  await hit({ p: '/' }, { ip: '10.0.1.1' });
  S.marketing.analytics.flush();
  const mid = (await call(`/api/admin/marketing?from=${today()}&to=${today()}`, { token: owner })).json;
  assert.strictEqual(mid.totals.views, before);
  assert.strictEqual(mid.preview, true, 'the screen says why');
  await call('/api/admin/marketing/settings', { method: 'PUT', body: { countPreview: true }, token: owner });
  await hit({ p: '/' }, { ip: '10.0.1.1' });
  S.marketing.analytics.flush();
  assert.strictEqual((await call(`/api/admin/marketing?from=${today()}&to=${today()}`, { token: owner })).json.totals.views, before + 1);
  S.store.mutate((db) => { db.preview.on = false; });
});

test('the sums alone: an order without a source counts as «تاني»; a customer by account before phone', () => {
  const dayOf = (iso) => iso.slice(0, 10);
  const o = (id, extra) => ({ id, createdAt: '2026-12-01T10:00:00Z', customer: { phone: '0101' }, total: 100, payment: { status: 'paid', paidAt: '2026-12-01T10:00:00Z' }, ...extra });
  const s = ordersSums({ orders: [o('a'), o('b', { customerId: 'acc1' }), o('c', { customerId: 'acc1', createdAt: '2026-12-02T10:00:00Z', payment: { status: 'paid', paidAt: '2026-12-02T10:00:00Z' } })], from: '2026-12-01', to: '2026-12-02', dayOf });
  assert.deepStrictEqual([s.paidOrders, s.sales, s.newCustomers, s.channels.other.orders], [3, 300, 2, 3]);
  const v = overview({ uniques: 0, visits: 0, views: 0 }, s);
  assert.strictEqual(v.totals.bought, 0, 'no visitors: no share, not Infinity');
  // (The host sends no country: «—», not «0% from Egypt»; unknown ones are left out of the share.)
  assert.strictEqual(overview({ uniques: 3, countries: { XX: 3 } }, s).totals.egypt, null);
  assert.strictEqual(overview({ uniques: 4, countries: { XX: 2, EG: 1, SA: 1 } }, s).totals.egypt, 50);
  assert.deepStrictEqual(v.channels.map((c) => c.channel), ['other']);
});

test('one address cannot flood the counter: 120 beacons a minute at most', async () => {
  const { ipLimiter, PER_IP_MINUTE, PER_IP_DAY } = require('../src/marketing-routes');
  let t = Date.parse('2026-12-01T10:00:00Z');
  const ok = ipLimiter(() => t);
  let n = 0;
  for (let i = 0; i < 200; i++) if (ok('1.1.1.1')) n++;
  assert.strictEqual(n, PER_IP_MINUTE);
  assert.ok(ok('2.2.2.2'), 'another address is not held back');
  let day = n;
  for (let m = 1; m < 60; m++) { t += 60e3; for (let i = 0; i < 200; i++) if (ok('1.1.1.1')) day++; }
  assert.strictEqual(day, PER_IP_DAY, 'and a day');
  t = Date.parse('2026-12-02T10:00:00Z');
  assert.ok(ok('1.1.1.1'), 'the next day starts again');
});

test('a guest order and a later signed-in order with the same confirmed mobile are one customer', () => {
  const dayOf = (iso) => iso.slice(0, 10);
  const accounts = [{ id: 'acc1', phone: '01012345678', phoneConfirmedAt: '2026-11-01T00:00:00Z', phoneConfirmedFor: '+201012345678' }];
  const guest = { id: 'g', createdAt: '2026-10-05T10:00:00Z', customer: { phone: '01012345678' }, total: 100, payment: { status: 'paid', paidAt: '2026-10-05T10:00:00Z' } };
  const later = { id: 's', createdAt: '2026-12-01T10:00:00Z', customerId: 'acc1', customer: { phone: '01012345678' }, total: 100, payment: { status: 'paid', paidAt: '2026-12-01T10:00:00Z' } };
  assert.strictEqual(ordersSums({ orders: [guest, later], accounts, from: '2026-12-01', to: '2026-12-31', dayOf }).newCustomers, 0, 'not new in December');
  assert.strictEqual(ordersSums({ orders: [guest, later], accounts: [{ ...accounts[0], phoneConfirmedAt: null }], from: '2026-12-01', to: '2026-12-31', dayOf }).newCustomers, 1, 'a mobile not confirmed: two customers, as the customers\' screen');
});

test('#272: an impossible day in the link is treated as no day, never a 500', () => {
  const m = require('../src/marketing');
  assert.deepStrictEqual(['2026-12-01', '2026-13-45', '2026-00-10', '2026-02-31', '2028-02-29', '', null].map(m.validDay), ['2026-12-01', null, null, null, '2028-02-29', null, null]);
});
