'use strict';

// «التسويق» stage 5 (docs/marketing/README.md §10; picture m6): occasions: the next date (a yearly one comes back, one
// that moves waits for its new date), when the ads start, what Management may type, last year's sales; through the
// shop: the defaults, who may change them, the list kept once changed.
const test = require('node:test');
const assert = require('node:assert');
const O = require('../src/marketing-occasions');
const { startServer } = require('./marketing-server');

const byId = (id) => O.DEFAULTS.find((o) => o.id === id);

test('the picture\'s dates from 1 Dec 2026: days left and the ads\' start', () => {
  const rows = O.DEFAULTS.map((o) => [o.id, O.nextOf(o, '2026-12-01')]).map(([id, n]) => [id, n.date, n.days, n.start]);
  assert.deepStrictEqual(rows, [
    ['new-year', '2027-01-01', 31, '2026-12-15'],
    ['coptic-christmas', '2027-01-07', 37, '2026-12-24'],
    ['ramadan', '2027-02-08', 69, '2027-01-25'],
    ['valentine', '2027-02-14', 75, '2027-01-31'],
    ['mothers-day', '2027-03-21', 110, '2027-03-07'],
    // #183: Egypt's biggest printing seasons.
    ['eid-al-fitr', '2027-03-10', 99, '2027-02-17'],
    ['sham-el-nessim', '2027-05-03', 153, '2027-04-19'],
    ['eid-al-adha', '2027-05-16', 166, '2027-04-25'],
    ['graduation', '2027-06-15', 196, '2027-06-01'],
    ['back-to-school', '2027-09-15', 288, '2027-08-25'],
  ]);
  // Their kinds: the Eids move with the moon («حسب الرؤية»); Sham el-Nessim moves (Coptic Easter) on an exact day;
  // graduation and back to school are about then, every year.
  const kinds = Object.fromEntries(O.DEFAULTS.map((o) => [o.id, O.kindOf(o)]));
  assert.deepStrictEqual(kinds['eid-al-fitr'], { approx: true, moon: true, yearly: false });
  assert.deepStrictEqual(kinds['sham-el-nessim'], { approx: false, moon: false, yearly: false });
  assert.deepStrictEqual(kinds['back-to-school'], { approx: true, moon: false, yearly: true });
  assert.strictEqual(O.nextOf(byId('back-to-school'), '2027-10-01').date, '2028-09-15', 'about the same time next year');
  assert.strictEqual(O.nextOf(byId('sham-el-nessim'), '2027-05-10').passed, true, 'waits for next year\'s date');
  // (A Ramadan kept before the moon flag existed is still a moon one.)
  assert.deepStrictEqual(O.kindOf({ approx: true, yearly: false }), { approx: true, moon: true, yearly: false });
  // Every product named is one the shop has.
  const ids = new Set(require('../src/products').PRODUCTS.map((p) => p.id));
  for (const o of O.DEFAULTS) for (const p of o.products) assert.ok(ids.has(p), `${o.id}: ${p}`);
});

test('a yearly occasion comes back next year; one that moves waits for its new date; the day itself still counts', () => {
  assert.deepStrictEqual(O.nextOf(byId('valentine'), '2027-02-14').days, 0, 'on the day: today');
  assert.strictEqual(O.nextOf(byId('valentine'), '2027-02-15').date, '2028-02-14');
  assert.strictEqual(O.nextOf(byId('new-year'), '2028-06-01').date, '2029-01-01', 'years later too');
  const r = O.nextOf(byId('ramadan'), '2027-03-01');
  assert.deepStrictEqual([r.date, r.passed], ['2027-02-08', true]);
  assert.strictEqual(O.nextOf({ date: '2028-02-29', lead: 7, yearly: true }, '2028-03-01').date, '2029-02-28', '29 Feb in other years');
});

test('what Management types: a name, a real date, 0 to 120 days, known products and categories only', () => {
  const sets = { products: new Set(['mug', 'hoodie']), categories: new Set(['love']) };
  const ok = O.cleanOccasion({ name: { ar: '  عيد  الحب‮ ' }, date: '2027-02-14', lead: '14', products: ['mug', 'nope', 'mug', 5], cat: 'love' }, sets);
  assert.deepStrictEqual(ok.fields, { name: { ar: 'عيد الحب', en: 'عيد الحب' }, date: '2027-02-14', lead: 14, approx: false, moon: false, yearly: true, products: ['mug'], cat: 'love' });
  const moon = O.cleanOccasion({ name: { en: 'Ramadan' }, date: '2027-02-08', lead: 14, moon: true, yearly: true }, sets).fields;
  assert.deepStrictEqual([moon.moon, moon.approx, moon.yearly], [true, true, false], 'a date that moves with the moon is never yearly');
  const about = O.cleanOccasion({ name: { en: 'Back to school' }, date: '2027-09-15', lead: 21, approx: true }, sets).fields;
  assert.deepStrictEqual([about.moon, about.approx, about.yearly], [false, true, true], 'about then, every year');
  assert.strictEqual(O.cleanOccasion({ name: {}, date: '2027-02-14', lead: 1 }, sets).error, 'mkOccName');
  assert.strictEqual(O.cleanOccasion({ name: { ar: 'x' }, date: '2027-02-30', lead: 1 }, sets).error, 'mkOccDate');
  assert.strictEqual(O.cleanOccasion({ name: { ar: 'x' }, date: '2027-02-14', lead: 400 }, sets).error, 'mkOccLead');
  assert.strictEqual(O.cleanOccasion({ name: { ar: 'x' }, date: '2027-02-14', lead: 3, cat: 'nope' }, sets).fields.cat, '');
});

test('last year\'s sales: the occasion\'s products, paid, over the same days a year earlier; none without a year of data', () => {
  const o = byId('valentine');
  const next = O.nextOf(o, '2027-01-10'); // 14 Feb 2027, ads from 31 Jan
  const paid = (id, day, items) => ({ id, createdAt: `${day}T10:00:00Z`, items, total: 999, payment: { status: 'paid', paidAt: `${day}T10:00:00Z` } });
  const orders = [
    paid('1', '2026-02-05', [{ productId: 'couplemugs', price: 300 }, { productId: 'tshirt', price: 200 }]),
    paid('2', '2026-02-13', [{ productId: 'mug', price: 150 }]),
    paid('3', '2026-03-01', [{ productId: 'mug', price: 150 }]), // after the day
    paid('4', '2026-02-10', [{ productId: 'tshirt', price: 150 }]), // not its products
    { id: '5', createdAt: '2026-02-10T10:00:00Z', items: [{ productId: 'mug', price: 150 }], payment: { status: 'awaiting' } },
  ];
  assert.deepStrictEqual(O.lastYear(o, next, orders, '2026-01-01'), { from: '2026-01-31', to: '2026-02-14', orders: 2, sales: 450 });
  assert.strictEqual(O.lastYear(o, next, orders, '2026-02-01'), null, 'the shop opened after last year\'s ads began');
  assert.strictEqual(O.lastYear(o, next, orders, null), null);
});

test('through the shop: the defaults until changed; the role sees them, only Management changes them', async (t) => {
  const S = await startServer({ requireApproval: false });
  t.after(() => S.close());
  const call = async (url, { method = 'GET', body, token } = {}) => {
    const r = await fetch(S.base + url, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
    return { status: r.status, json, text };
  };
  const owner = (await call('/api/admin/login', { method: 'POST', body: { password: 'secret' } })).json.token;
  const made = await call('/api/admin/staff', { method: 'POST', token: owner, body: { name: 'Sara', username: 'sara', roles: ['marketing'] } });
  await call('/api/admin/setup', { method: 'POST', body: { token: new URL(made.json.setupLink).searchParams.get('setup'), password: 'sara-long-password' } });
  const mk = (await call('/api/admin/login', { method: 'POST', body: { username: 'sara', password: 'sara-long-password' } })).json.token;
  assert.strictEqual((await call('/api/admin/marketing/occasions')).status, 401);
  const first = await call('/api/admin/marketing/occasions', { token: mk });
  assert.strictEqual(first.status, 200, first.text);
  assert.strictEqual(first.json.defaults, true);
  assert.strictEqual(first.json.occasions.length, 10);
  assert.ok(first.json.occasions.every((o, i, a) => !i || a[i - 1].passed || o.passed || a[i - 1].date <= o.date), 'nearest first');
  assert.ok(!('occasions' in (S.store.db.mkOccasions || {})) && !Array.isArray(S.store.db.mkOccasions), 'nothing stored yet');
  // The role can't change them.
  const body = { name: { ar: 'العودة للمدارس', en: 'Back to school' }, date: '2027-09-20', lead: 21, products: ['namelabels', 'lunchbag', 'pencilcase'], cat: '' };
  assert.strictEqual((await call('/api/admin/marketing/occasions', { method: 'POST', token: mk, body })).status, 403);
  assert.strictEqual((await call('/api/admin/marketing/occasions/valentine', { method: 'DELETE', token: mk })).status, 403);
  // Management adds one; the defaults are kept with it.
  const add = await call('/api/admin/marketing/occasions', { method: 'POST', token: owner, body });
  assert.strictEqual(add.status, 201, add.text);
  assert.deepStrictEqual(add.json.products, ['namelabels', 'lunchbag', 'pencilcase']);
  assert.strictEqual(S.store.db.mkOccasions.length, 11);
  // Changes Ramadan's date (next year's), removes Mother's Day.
  const ram = await call('/api/admin/marketing/occasions/ramadan', { method: 'PUT', token: owner, body: { name: { ar: 'رمضان', en: 'Ramadan' }, date: '2028-01-28', moon: true, lead: 14, products: ['ramadandecor'], cat: 'ramadan' } });
  assert.strictEqual(ram.status, 200, ram.text);
  assert.strictEqual((await call('/api/admin/marketing/occasions/mothers-day', { method: 'DELETE', token: owner })).status, 200);
  assert.strictEqual((await call('/api/admin/marketing/occasions/mothers-day', { method: 'DELETE', token: owner })).status, 404);
  assert.strictEqual((await call('/api/admin/marketing/occasions', { method: 'POST', token: owner, body: { ...body, date: 'soon' } })).json.code, 'mkOccDate');
  const after = (await call('/api/admin/marketing/occasions', { token: mk })).json;
  assert.strictEqual(after.defaults, false);
  assert.deepStrictEqual(after.occasions.map((o) => o.id).sort(), ['coptic-christmas', add.json.id, 'new-year', 'ramadan', 'valentine', 'eid-al-fitr', 'sham-el-nessim', 'eid-al-adha', 'graduation', 'back-to-school'].sort());
  assert.strictEqual(after.occasions.find((o) => o.id === 'ramadan').date, '2028-01-28');
  assert.strictEqual(after.occasions.find((o) => o.id === 'ramadan').lastYear, null, 'no year of sales yet');
  assert.strictEqual(after.occasions.find((o) => o.id === 'ramadan').moon, true);
  // #183: a list Management changed before the new defaults existed still gets them, but never one it removed.
  S.store.mutate((db) => { db.mkOccasions = db.mkOccasions.filter((o) => !['eid-al-fitr', 'graduation'].includes(o.id)); });
  assert.strictEqual((await call('/api/admin/marketing/occasions/sham-el-nessim', { method: 'DELETE', token: owner })).status, 200);
  const later = (await call('/api/admin/marketing/occasions', { token: mk })).json.occasions.map((o) => o.id);
  assert.ok(later.includes('eid-al-fitr') && later.includes('graduation'), 'new defaults join a kept list');
  assert.ok(!later.includes('sham-el-nessim') && !later.includes('mothers-day'), 'removed ones stay removed');
  await call(`/api/admin/marketing/occasions/${add.json.id}`, { method: 'PUT', token: owner, body: { ...body, lead: 30 } });
  assert.ok(!S.store.db.mkOccasions.some((o) => o.id === 'sham-el-nessim' || o.id === 'mothers-day'), 'a later save keeps them removed');
  assert.ok(S.store.db.mkOccasions.some((o) => o.id === 'graduation'));
});
