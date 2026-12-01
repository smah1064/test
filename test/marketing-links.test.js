'use strict';

// «التسويق» stage 3 (picture m5; decision 6): campaign links (/go/<code>), their QR codes and influencers, through the
// shop (test/marketing-server.js wires the routes as src/app.js will: nothing more for this stage).
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/marketing-links');
const { startServer } = require('./marketing-server');
const { cairoDay } = require('../src/analytics-store');

test('codes, targets and the landing page\'s campaign words', () => {
  assert.strictEqual(L.cleanCode(' Love Mugs! '), 'love-mugs');
  assert.strictEqual(L.cleanCode('عيد الحب'), '');
  assert.strictEqual(L.cleanCode('a'), '', 'two characters at least');
  assert.strictEqual(L.newCode('Love mugs', new Set()), 'love-mugs');
  assert.strictEqual(L.newCode('Love mugs', new Set(['love-mugs'])), 'love-mugs-2');
  assert.match(L.newCode('عيد-الحب-ماجات', new Set()), /^[a-z0-9]{2,6}$/, 'an Arabic name: a short random code');
  const sets = { products: new Set(['mug']), categories: new Set(['ramadan']) };
  assert.deepStrictEqual(L.cleanTarget({ kind: 'product', id: 'mug' }, sets), { kind: 'product', id: 'mug' });
  assert.strictEqual(L.cleanTarget({ kind: 'product', id: 'nope' }, sets), null);
  assert.strictEqual(L.cleanTarget({ kind: 'url', href: 'https://evil.example' }, sets), null, 'never another site');
  assert.deepStrictEqual(L.cleanTarget({ kind: 'designs', cat: 'ramadan' }, sets), { kind: 'designs', cat: 'ramadan' });
  assert.strictEqual(L.landing({ code: 'love-mugs', place: 'ig-ad', campaign: 'Valentine mugs', target: { kind: 'product', id: 'mug' } }), '/product?id=mug&utm_source=instagram&utm_medium=cpc&utm_campaign=Valentine+mugs&utm_content=love-mugs');
  assert.strictEqual(L.landing({ code: 'sara', place: 'influencer', campaign: 'sara', partner: 'p1', target: { kind: 'home' } }, [{ id: 'p1', code: 'sara' }]), '/?utm_source=sara&utm_medium=influencer&utm_campaign=sara&utm_content=sara');
  assert.strictEqual(L.landing({ code: 'fly', place: 'flyer', campaign: 'expo', target: { kind: 'designs' } }), '/designs?utm_source=flyer&utm_medium=qr&utm_campaign=expo&utm_content=fly');
});

let S;
let owner;
const call = async (url, { method = 'GET', body, token, headers = {}, redirect = 'follow' } = {}) => {
  const r = await fetch(S.base + url, { method, redirect, headers: { ...(body !== undefined && typeof body !== 'string' ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
  const buf = Buffer.from(await r.arrayBuffer());
  let json = null;
  try { json = JSON.parse(buf.toString('utf8')); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text: buf.toString('utf8'), buf, headers: r.headers };
};
const today = () => cairoDay(Date.now());
const PHONE = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';

test.before(async () => {
  S = await startServer({ requireApproval: false });
  owner = (await call('/api/admin/login', { method: 'POST', body: { password: 'secret' } })).json.token;
});
test.after(() => S.close());

test('a campaign link: made in the dashboard, /go/ sends to the page with its words; unknown or stopped: the home page', async () => {
  const r = await call('/api/admin/marketing/links', { method: 'POST', token: owner, body: { target: { kind: 'product', id: 'mug' }, place: 'ig-ad', campaign: 'Valentine mugs' } });
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual(r.json.code, 'valentine-mugs');
  assert.strictEqual(r.json.url, `${S.base}/go/valentine-mugs`);
  assert.match(r.json.qr, /^<svg /);
  const go = await call('/go/valentine-mugs', { redirect: 'manual' });
  assert.strictEqual(go.status, 302);
  assert.strictEqual(go.headers.get('location'), '/product?id=mug&utm_source=instagram&utm_medium=cpc&utm_campaign=Valentine+mugs&utm_content=valentine-mugs');
  assert.strictEqual(go.headers.get('x-robots-tag'), 'noindex');
  assert.strictEqual((await call('/go/Valentine-Mugs', { redirect: 'manual' })).headers.get('location').startsWith('/product?'), true, 'capitals typed by hand');
  assert.strictEqual((await call('/go/nothing-here', { redirect: 'manual' })).headers.get('location'), '/');
  // Refused: another site, an unknown product, no campaign name, an unknown place.
  for (const body of [{ target: { kind: 'url', href: 'https://evil.example' }, place: 'ig-ad', campaign: 'x' }, { target: { kind: 'product', id: 'nope' }, place: 'ig-ad', campaign: 'x' }, { target: { kind: 'home' }, place: 'ig-ad', campaign: '' }, { target: { kind: 'home' }, place: 'billboard', campaign: 'x' }]) {
    assert.strictEqual((await call('/api/admin/marketing/links', { method: 'POST', token: owner, body })).status, 400, JSON.stringify(body));
  }
  // The QR as a picture for print.
  const png = await call('/api/admin/marketing/links/valentine-mugs/qr.png', { token: owner });
  assert.strictEqual(png.status, 200);
  assert.strictEqual(png.headers.get('content-type'), 'image/png');
  assert.deepStrictEqual([...png.buf.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47]);
  // A visit that came by it, and a paid order whose source is it: the campaign's row.
  await call('/api/m/hit', { method: 'POST', body: JSON.stringify({ p: '/product', i: 'mug', q: { utm_source: 'instagram', utm_medium: 'cpc', utm_campaign: 'Valentine mugs', utm_content: 'valentine-mugs' } }), headers: { 'Content-Type': 'text/plain', 'User-Agent': PHONE, 'X-Forwarded-For': '10.3.0.1' } });
  S.marketing.analytics.flush();
  const now = new Date().toISOString();
  S.store.mutate((db) => db.orders.push({ id: 'v1', number: 'POD-501', createdAt: now, customer: { name: 'A', phone: '01022223333' }, items: [], subtotal: 0, shipping: 0, total: 350, payment: { status: 'paid', paidAt: now }, source: { channel: 'instagram', campaign: 'Valentine mugs', paid: true } }));
  const list = (await call(`/api/admin/marketing/links?from=${today()}&to=${today()}`, { token: owner })).json;
  assert.deepStrictEqual(list.campaigns.find((c) => c.campaign === 'Valentine mugs'), { campaign: 'Valentine mugs', channel: 'instagram', orders: 1, sales: 350, newCustomers: 1, visits: 1, place: 'ig-ad' });
  assert.strictEqual(list.links[0].code, 'valentine-mugs');
  // Stopped: gone from the list; its printed QR opens the home page.
  assert.strictEqual((await call('/api/admin/marketing/links/valentine-mugs', { method: 'DELETE', token: owner })).status, 200);
  assert.strictEqual((await call('/go/valentine-mugs', { redirect: 'manual' })).headers.get('location'), '/');
});

test('influencers: own link and coupon; their visits, and orders by their link or their coupon', async () => {
  const c = await call('/api/admin/coupons', { method: 'POST', token: owner, body: { code: 'SARA10', type: 'percent', value: 10 } });
  assert.ok(c.status < 300, c.text);
  const couponId = (S.store.db.coupons || []).find((x) => x.code === 'SARA10').id;
  const p = await call('/api/admin/marketing/partners', { method: 'POST', token: owner, body: { name: 'Sara', handle: '@sara.style', coupon: couponId } });
  assert.strictEqual(p.status, 201, p.text);
  assert.strictEqual(p.json.code, 'sarastyle');
  assert.strictEqual((await call('/go/sarastyle', { redirect: 'manual' })).headers.get('location'), '/?utm_source=sarastyle&utm_medium=influencer&utm_campaign=sarastyle&utm_content=sarastyle');
  assert.strictEqual((await call('/api/admin/marketing/partners', { method: 'POST', token: owner, body: { name: 'Mina', code: 'sarastyle' } })).status, 409, 'a code already used');
  assert.strictEqual((await call('/api/admin/marketing/partners', { method: 'POST', token: owner, body: { name: 'Mina', coupon: 'nope' } })).status, 400);
  // Two visits by her link; an order by her link; another with only her coupon; one with neither.
  for (const ip of ['10.4.0.1', '10.4.0.2']) await call('/api/m/hit', { method: 'POST', body: JSON.stringify({ p: '/', q: { utm_source: 'sarastyle', utm_medium: 'influencer', utm_campaign: 'sarastyle' } }), headers: { 'Content-Type': 'text/plain', 'User-Agent': PHONE, 'X-Forwarded-For': ip } });
  S.marketing.analytics.flush();
  const now = new Date().toISOString();
  const o = (id, phone, extra) => ({ id, number: `POD-${id}`, createdAt: now, customer: { name: id, phone }, items: [], subtotal: 0, shipping: 0, total: 200, payment: { status: 'paid', paidAt: now }, ...extra });
  S.store.mutate((db) => db.orders.push(o('s1', '01055550001', { source: { channel: 'influencer', campaign: 'sarastyle', partner: 'sarastyle' } }), o('s2', '01055550002', { source: { channel: 'direct' }, coupon: { id: couponId, code: 'SARA10' } }), o('s3', '01055550003', { source: { channel: 'direct' } })));
  const list = (await call(`/api/admin/marketing/links?from=${today()}&to=${today()}`, { token: owner })).json;
  const sara = list.partners.find((x) => x.code === 'sarastyle');
  assert.deepStrictEqual([sara.name, sara.handle, sara.couponCode, sara.visits, sara.orders, sara.sales, sara.newCustomers], ['Sara', 'sara.style', 'SARA10', 2, 2, 400, 2]);
  // Turned off: her link opens the home page with no campaign words.
  assert.strictEqual((await call(`/api/admin/marketing/partners/${sara.id}`, { method: 'PATCH', token: owner, body: { active: false } })).status, 200);
  assert.strictEqual((await call('/go/sarastyle', { redirect: 'manual' })).headers.get('location'), '/');
});

test('who: the «التسويق» role makes links and influencers; Finance does not; nobody signed out', async () => {
  const made = await call('/api/admin/staff', { method: 'POST', token: owner, body: { name: 'Mona', username: 'mona', roles: ['marketing'] } });
  await call('/api/admin/setup', { method: 'POST', body: { token: new URL(made.json.setupLink).searchParams.get('setup'), password: 'mona-long-password' } });
  const mk = (await call('/api/admin/login', { method: 'POST', body: { username: 'mona', password: 'mona-long-password' } })).json.token;
  const fm = await call('/api/admin/staff', { method: 'POST', token: owner, body: { name: 'Fady', username: 'fady', roles: ['finance'] } });
  await call('/api/admin/setup', { method: 'POST', body: { token: new URL(fm.json.setupLink).searchParams.get('setup'), password: 'fady-long-password' } });
  const fin = (await call('/api/admin/login', { method: 'POST', body: { username: 'fady', password: 'fady-long-password' } })).json.token;
  assert.strictEqual((await call('/api/admin/marketing/links', { method: 'POST', token: mk, body: { target: { kind: 'home' }, place: 'flyer', campaign: 'Expo flyer' } })).status, 201);
  assert.strictEqual((await call('/api/admin/marketing/links', { token: fin })).status, 403);
  assert.strictEqual((await call('/api/admin/marketing/links', { method: 'POST', body: { target: { kind: 'home' }, place: 'flyer', campaign: 'x' } })).status, 401);
  assert.strictEqual((await call('/api/admin/marketing/links/expo-flyer/qr.png')).status, 401);
});
