'use strict';

// Admin Phase 1 (owner's decisions, 25 Nov): four roles (owner, finance, operations, catalogue) with
// personal sign-ins; catalogue and money changes by the team wait for an owner's approval; daily order
// work happens at once and is logged; operations sees no amounts; the shared password stays as the
// owner's emergency way in (and is logged).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const { sendOut, madeOutside } = require('./made-outside');
// (The protected Management accounts, src/owners.js: these sign-in names stand for them here.)
const PROTECTED = ['boss41'];

let server;
let base;
let dataDir;
let owner;
const call = async (url, method = 'GET', body, token, headers = {}) => {
  const r = await fetch(base + url, {
    method,
    headers: { ...(body !== undefined && !Buffer.isBuffer(body) ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body),
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const signIn = async (username, password) => (await call('/api/admin/login', 'POST', { username, password })).json;
const addMember = async (username, roles) => {
  const r = await call('/api/admin/staff', 'POST', { name: username.toUpperCase(), username, roles }, owner);
  assert.strictEqual(r.status, 201, r.text);
  const token = new URL(r.json.setupLink).searchParams.get('setup');
  const done = await call('/api/admin/setup', 'POST', { token, password: `${username}-long-password` });
  assert.strictEqual(done.status, 200, done.text);
  return { id: r.json.id, token: (await signIn(username, `${username}-long-password`)).token };
};

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-roles-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false, protectedStaff: PROTECTED });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('a new team member gets a set-up link, chooses a password with it once, and signs in with their roles', async () => {
  const r = await call('/api/admin/staff', 'POST', { name: 'Salma', username: 'salma', roles: ['finance'] }, owner);
  assert.strictEqual(r.status, 201, r.text);
  assert.ok(/\/admin\?setup=/.test(r.json.setupLink), 'a link to send them');
  assert.strictEqual(r.json.user.setupPending, true);
  assert.deepStrictEqual(r.json.user.roles, ['finance']);
  // No password yet: no sign-in.
  assert.strictEqual((await call('/api/admin/login', 'POST', { username: 'salma', password: '' })).status, 401);
  const token = new URL(r.json.setupLink).searchParams.get('setup');
  // (A password the link refuses names "password" in its code: the page shows its own message.)
  assert.strictEqual((await call('/api/admin/setup', 'POST', { token, password: 'short' })).json.code, 'passwordTooShort');
  assert.strictEqual((await call('/api/admin/setup', 'POST', { token: 'not-the-token', password: 'salma-long-password' })).status, 400);
  assert.strictEqual((await call('/api/admin/setup', 'POST', { token, password: 'salma-long-password' })).json.username, 'salma');
  assert.strictEqual((await call('/api/admin/setup', 'POST', { token, password: 'another-long-password' })).status, 400, 'the link works once');
  const login = await signIn('salma', 'salma-long-password');
  assert.deepStrictEqual(login.roles, ['finance']);
  assert.ok(login.perms.includes('orders.amounts') && !login.perms.includes('catalog.edit'));
  const session = (await call('/api/admin/session', 'GET', undefined, login.token)).json;
  assert.deepStrictEqual(session.roles, ['finance']);
  assert.strictEqual(session.shown, 'Salma');
  // The team list shows when they last signed in.
  const list = (await call('/api/admin/staff', 'GET', undefined, owner)).json;
  const row = list.staff.find((u) => u.username === 'salma');
  assert.ok(row.lastSignIn && row.setupPending === false && row.active === true);
  assert.deepStrictEqual(list.roles.map((x) => x.id), ['owner', 'finance', 'operations', 'catalogue', 'marketing', 'warehouse']); // (wh: the storekeeper, #202)
});

test('each role reaches its own screens only (403, not signed out)', async () => {
  const fin = await addMember('fin1', ['finance']);
  const ops = await addMember('ops1', ['operations']);
  const cat = await addMember('cat1', ['catalogue']);
  const can = async (token, url) => (await call(url, 'GET', undefined, token)).status;
  assert.strictEqual(await can(fin.token, '/api/admin/accounts'), 200);
  assert.strictEqual(await can(fin.token, '/api/admin/coupons'), 200);
  assert.strictEqual(await can(fin.token, '/api/admin/orders'), 200);
  assert.strictEqual(await can(fin.token, '/api/admin/catalog'), 403);
  assert.strictEqual(await can(fin.token, '/api/admin/houses'), 403);
  // Customer accounts and their credit, to read (owner's decision 6, 29 Nov 2026: #67); changing credit stays Management's.
  assert.strictEqual(await can(fin.token, '/api/admin/customers'), 200);
  assert.strictEqual(await can(fin.token, '/api/admin/wallets/01012345678'), 200);
  assert.strictEqual((await call('/api/admin/wallets/01012345678', 'POST', { amount: 10, note: 'x' }, fin.token)).status, 403);
  assert.strictEqual((await call('/api/admin/customers/nobody/reset-link', 'POST', {}, fin.token)).status, 403);
  assert.strictEqual(await can(ops.token, '/api/admin/orders'), 200);
  assert.strictEqual(await can(ops.token, '/api/admin/queue'), 200);
  assert.strictEqual(await can(ops.token, '/api/admin/houses'), 200);
  assert.strictEqual(await can(ops.token, '/api/admin/customers'), 200);
  // (#297, Management 4 Dec 2026: rights requests are Catalogue's; Operations no longer.)
  assert.strictEqual(await can(ops.token, '/api/admin/takedowns'), 403);
  assert.strictEqual(await can(cat.token, '/api/admin/takedowns'), 200);
  assert.strictEqual(await can(ops.token, '/api/admin/accounts'), 403);
  assert.strictEqual(await can(ops.token, '/api/admin/coupons'), 403);
  assert.strictEqual(await can(cat.token, '/api/admin/catalog'), 200);
  assert.strictEqual(await can(cat.token, '/api/admin/library'), 200);
  assert.strictEqual(await can(cat.token, '/api/admin/orders'), 403);
  // Products' «من غير تكاليف» (redesign stage 4, #67): Management's list says which products have costs recorded;
  // Catalogue's never does (it sees no costs, nor whether there are any).
  assert.strictEqual((await call('/api/admin/pricing/keychain', 'PUT', { costs: { blank: 9 } }, owner)).status, 200);
  const mine = (await call('/api/admin/catalog', 'GET', undefined, owner)).json.products;
  assert.strictEqual(mine.find((p) => p.id === 'keychain').costsSet, true);
  assert.strictEqual(mine.find((p) => p.id === 'tshirt').costsSet, false);
  assert.ok((await call('/api/admin/catalog', 'GET', undefined, cat.token)).json.products.every((p) => !('costsSet' in p)), 'not for Catalogue');
  for (const t of [fin.token, ops.token, cat.token]) {
    for (const url of ['/api/admin/staff', '/api/admin/preview', '/api/admin/notifications']) assert.strictEqual(await can(t, url), 403, url);
    // (A refused screen doesn't sign them out.)
    assert.strictEqual(await can(t, '/api/admin/session'), 200);
  }
  const refused = await call('/api/admin/staff', 'GET', undefined, ops.token, { 'Accept-Language': 'ar' });
  assert.strictEqual(refused.json.code, 'noPermission');
  assert.match(refused.json.error, /الإدارة/);
  // A person with two roles gets both.
  const both = await addMember('both1', ['finance', 'operations']);
  assert.strictEqual(await can(both.token, '/api/admin/accounts'), 200);
  assert.strictEqual(await can(both.token, '/api/admin/houses'), 200);
});

test('a catalogue change by the team waits for an owner, then happens exactly as sent', async () => {
  const cat = await addMember('cat2', ['catalogue']);
  const before = (await call('/api/admin/catalog/apron', 'GET', undefined, owner)).json.lowStockAt;
  const r = await call('/api/admin/catalog/apron', 'PUT', { lowStockAt: 7 }, cat.token);
  assert.strictEqual(r.status, 202, r.text);
  assert.strictEqual(r.json.pending, true);
  assert.match(r.json.approval.summary.en, /Edit a product: .*\(low-stock alert\)/);
  assert.match(r.json.approval.summary.ar, /تنبيه المخزون القليل/);
  assert.strictEqual((await call('/api/admin/catalog/apron', 'GET', undefined, owner)).json.lowStockAt, before, 'nothing changed yet');
  // Bad input is refused now, not after the owner approves it.
  assert.strictEqual((await call('/api/admin/catalog/apron', 'PUT', { stock: -1 }, cat.token)).status, 400);
  assert.strictEqual((await call('/api/admin/catalog/apron', 'PUT', { prices: { basePrice: 1 } }, cat.token)).json.code, 'ownerOnly');
  // The owner sees it waiting; the team member sees their own.
  const session = (await call('/api/admin/session', 'GET', undefined, owner)).json;
  assert.ok(session.pendingApprovals >= 1);
  assert.strictEqual((await call('/api/admin/session', 'GET', undefined, cat.token)).json.myPending, 1);
  const list = (await call('/api/admin/approvals', 'GET', undefined, owner)).json.approvals;
  const a = list.find((x) => x.id === r.json.approval.id);
  assert.strictEqual(a.by.name, 'CAT2');
  assert.deepStrictEqual(a.details, { lowStockAt: 7 });
  // Only owners approve.
  assert.strictEqual((await call(`/api/admin/approvals/${a.id}/approve`, 'POST', {}, cat.token)).status, 403);
  const ok = await call(`/api/admin/approvals/${a.id}/approve`, 'POST', { note: 'fine' }, owner);
  assert.strictEqual(ok.status, 200, ok.text);
  assert.strictEqual(ok.json.approval.status, 'approved');
  assert.strictEqual(ok.json.approval.error, undefined, 'an approved change carries no reason (QA: "Why: HTTP 200")');
  const apron = (await call('/api/admin/catalog/apron', 'GET', undefined, owner)).json;
  assert.strictEqual(apron.lowStockAt, 7);
  assert.strictEqual(apron.updatedBy, 'cat2', 'made by the team member');
  assert.strictEqual((await call(`/api/admin/approvals/${a.id}/approve`, 'POST', {}, owner)).status, 409, 'once');
  // The activity log has both: the request and the approved change, with who approved it.
  const log = (await call('/api/admin/activity', 'GET', undefined, owner)).json.entries;
  assert.ok(log.some((e) => e.approvalId === a.id && e.status === 202 && e.whoId === cat.id));
  assert.ok(log.some((e) => e.approvalId === a.id && e.status === 200 && e.whoId === cat.id && e.approvedByEmergency === true), 'approved with the shared password');
  // The screen reads who as { id, name } and what happened in both languages (not the route).
  const applied = log.find((e) => e.approvalId === a.id && e.status === 200 && e.whoId === cat.id);
  assert.deepStrictEqual(applied.who, { id: cat.id, name: 'CAT2', username: 'cat2' }, '(the username too: two people can share a name)');
  assert.match(applied.summary.ar, /تعديل منتج/);
  assert.ok(log.filter((e) => e.action === 'signIn').every((e) => e.summary && e.summary.ar), 'sign-ins say so');
  // The team member's own log has only their entries.
  const mine = (await call('/api/admin/activity', 'GET', undefined, cat.token)).json.entries;
  assert.ok(mine.length && mine.every((e) => e.whoId === cat.id));
});

test('refused and withdrawn changes never happen; photos (binary) wait and apply too', async () => {
  const cat = await addMember('cat3', ['catalogue']);
  const before = (await call('/api/admin/catalog/mug', 'GET', undefined, owner)).json.lowStockAt;
  const r1 = await call('/api/admin/catalog/mug', 'PUT', { lowStockAt: 3 }, cat.token);
  const no = await call(`/api/admin/approvals/${r1.json.approval.id}/reject`, 'POST', { note: 'not now' }, owner);
  assert.strictEqual(no.json.approval.status, 'rejected');
  assert.strictEqual(no.json.approval.note, 'not now');
  const r2 = await call('/api/admin/catalog/mug', 'PUT', { lowStockAt: 4 }, cat.token);
  const other = await addMember('cat4', ['catalogue']);
  assert.strictEqual((await call(`/api/admin/approvals/${r2.json.approval.id}`, 'DELETE', undefined, other.token)).status, 403, 'not someone else\'s');
  assert.strictEqual((await call(`/api/admin/approvals/${r2.json.approval.id}`, 'DELETE', undefined, cat.token)).json.approval.status, 'cancelled');
  assert.strictEqual((await call(`/api/admin/approvals/${r2.json.approval.id}/approve`, 'POST', {}, owner)).status, 409);
  assert.strictEqual((await call('/api/admin/catalog/mug', 'GET', undefined, owner)).json.lowStockAt, before);
  // A product photo (sent as a picture, not JSON).
  const sharp = require('sharp');
  const png = await sharp({ create: { width: 400, height: 400, channels: 3, background: '#cc3333' } }).png().toBuffer();
  const up = await call('/api/admin/catalog/notebook/photos', 'POST', png, cat.token, { 'Content-Type': 'image/png' });
  assert.strictEqual(up.status, 202, up.text);
  assert.deepStrictEqual(Object.keys(up.json.approval.details), ['bytes', 'type']);
  const ok = await call(`/api/admin/approvals/${up.json.approval.id}/approve`, 'POST', {}, owner);
  assert.strictEqual(ok.json.approval.status, 'approved', ok.text);
  assert.strictEqual((await call('/api/admin/catalog/notebook', 'GET', undefined, owner)).json.photos.length, 1);
});

test('money changes by finance wait; their cost edit keeps the owner\'s prices', async () => {
  const fin = await addMember('fin2', ['finance']);
  const c = await call('/api/admin/coupons', 'POST', { code: 'FIN10', type: 'percent', value: 10 }, fin.token);
  assert.strictEqual(c.status, 202, c.text);
  assert.match(c.json.approval.summary.en, /FIN10/);
  assert.ok(!(await call('/api/admin/coupons', 'GET', undefined, owner)).json.coupons.some((x) => x.code === 'FIN10'));
  // The owner sees the values asked for, field by field (QA admin tester 2: no approving blind).
  const asked = (await call('/api/admin/approvals', 'GET', undefined, owner)).json.approvals.find((x) => x.id === c.json.approval.id);
  assert.deepStrictEqual(asked.changes.find((x) => x.field.en === 'value'), { field: { en: 'value', ar: 'القيمة' }, value: { en: '10', ar: '١٠' } });
  assert.ok(asked.changes.some((x) => x.field.ar === 'النوع' && x.value.en === 'percent off' && x.value.ar === 'نسبة خصم'), 'codes read as words');
  await call(`/api/admin/approvals/${c.json.approval.id}/approve`, 'POST', {}, owner);
  assert.ok((await call('/api/admin/coupons', 'GET', undefined, owner)).json.coupons.some((x) => x.code === 'FIN10'));
  // A change that fails when approved (the code was taken meanwhile) stays to decide: listed, counted, approvable again.
  const late = await call('/api/admin/coupons', 'POST', { code: 'LATE5', type: 'percent', value: 5 }, fin.token);
  const mine = await call('/api/admin/coupons', 'POST', { code: 'LATE5', type: 'percent', value: 7 }, owner);
  assert.strictEqual(mine.status, 201);
  const failed = await call(`/api/admin/approvals/${late.json.approval.id}/approve`, 'POST', {}, owner);
  assert.strictEqual(failed.json.approval.status, 'failed');
  assert.match(failed.json.approval.error.en, /exists/);
  assert.ok((await call('/api/admin/approvals?status=pending', 'GET', undefined, owner)).json.approvals.some((x) => x.id === late.json.approval.id));
  const waiting = (await call('/api/admin/session', 'GET', undefined, owner)).json.pendingApprovals;
  assert.ok(waiting >= 1);
  await call(`/api/admin/coupons/${mine.json.id}`, 'DELETE', undefined, owner);
  assert.strictEqual((await call(`/api/admin/approvals/${late.json.approval.id}/approve`, 'POST', {}, owner)).json.approval.status, 'approved', 'approved again once the cause is gone');
  assert.strictEqual((await call('/api/admin/session', 'GET', undefined, owner)).json.pendingApprovals, waiting - 1);
  const e = await call('/api/admin/expenses', 'POST', { amount: 250, category: 'other', date: '2026-11-25', note: 'tape' }, fin.token);
  assert.strictEqual(e.status, 202, e.text);
  // Costs of a product: the prices stay the owner's (the screen sends them along).
  const before = (await call('/api/admin/pricing', 'GET', undefined, owner)).json.products.find((p) => p.id === 'mug');
  // A different selling price is refused at once; the prices as shown and the costs go for approval.
  assert.strictEqual((await call('/api/admin/pricing/mug', 'PUT', { basePrice: 1, costs: { blank: 40 } }, fin.token)).json.code, 'ownerOnly');
  assert.strictEqual((await call('/api/admin/pricing/mug', 'PUT', { basePrice: before.basePrice }, fin.token)).json.code, 'nothingToApprove', 'no costs: nothing to approve');
  const p = await call('/api/admin/pricing/mug', 'PUT', { basePrice: before.basePrice, costs: { blank: 40 } }, fin.token);
  assert.strictEqual(p.status, 202, p.text);
  assert.deepStrictEqual(Object.keys((await call('/api/admin/approvals', 'GET', undefined, owner)).json.approvals.find((x) => x.id === p.json.approval.id).details), ['costs'], 'only the costs wait');
  assert.strictEqual((await call(`/api/admin/approvals/${p.json.approval.id}/approve`, 'POST', {}, owner)).json.approval.status, 'approved');
  const after = (await call('/api/admin/pricing', 'GET', undefined, owner)).json.products.find((x) => x.id === 'mug');
  assert.strictEqual(after.basePrice, before.basePrice);
  assert.strictEqual(after.costs.blank, 40);
  // The owner's own changes happen at once.
  assert.strictEqual((await call('/api/admin/coupons', 'POST', { code: 'OWN5', type: 'percent', value: 5 }, owner)).status, 201);
});

test('operations works on orders at once, sees no amounts, and every change is logged', async () => {
  const ops = await addMember('ops2', ['operations']);
  // An order to look at.
  const sharp = require('sharp');
  const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
  const d = await call('/api/designs', 'POST', { productId: 'tshirt', color: 'black', size: 'M', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } });
  assert.strictEqual(d.status, 201, d.text);
  for (const name of d.json.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(3600, 4800) : await png(60, 72);
    assert.strictEqual((await call(`/api/designs/${d.json.id}/files/${name}`, 'PUT', body, undefined, { 'x-upload-token': d.json.uploadToken })).status, 204);
  }
  assert.strictEqual((await call(`/api/designs/${d.json.id}/complete`, 'POST', undefined, undefined, { 'x-upload-token': d.json.uploadToken })).status, 200);
  const q = (await call('/api/cart/quote', 'POST', { designIds: [d.json.id] })).json;
  const o = await call('/api/orders', 'POST', { designIds: [d.json.id], expectedTotal: q.total, customer: { name: 'Test Buyer', phone: '01001234567', governorate: 'cairo', city: 'Nasr City', address: '1 Nile St' } });
  assert.strictEqual(o.status, 201, o.text);
  const orders = (await call('/api/admin/orders', 'GET', undefined, ops.token)).json.orders;
  const mine = orders.find((x) => x.id === o.json.id);
  for (const k of ['subtotal', 'total', 'discount']) assert.strictEqual(mine[k], undefined, k);
  assert.strictEqual(typeof mine.shipping, 'undefined');
  assert.strictEqual(mine.items[0].unitPrice, undefined);
  assert.strictEqual(mine.items[0].orderTotal, undefined);
  assert.ok(mine.customer.name && mine.items[0].productId, 'the rest is there');
  assert.ok(!/"(total|subtotal|unitPrice|price)":\d/.test(JSON.stringify(orders)), 'no amount anywhere');
  // Finance and owners see them.
  const fin = await addMember('fin3', ['finance']);
  assert.strictEqual((await call('/api/admin/orders', 'GET', undefined, fin.token)).json.orders.find((x) => x.id === o.json.id).total, o.json.total);
  // Daily work: at once.
  const itemId = mine.items[0].id;
  // (No printing in house, #240: «being made» comes from sending it to a printer or workshop, not from a button; it is
  // done once it is back and checked.)
  assert.strictEqual((await call(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printing' }, ops.token)).json.code, 'sendFirst');
  const asOps = (url, method, body) => call(url, method, body, ops.token);
  const sent = await sendOut(asOps, itemId);
  assert.strictEqual(sent.item.status, 'printing');
  assert.strictEqual(sent.item.price, undefined, 'the send\'s answer has no amounts');
  const s = await madeOutside(asOps, itemId);
  assert.strictEqual(s.status, 200, s.text);
  assert.strictEqual(s.json.price, undefined, 'the answer has no amounts either');
  const log = (await call('/api/admin/activity', 'GET', undefined, owner)).json.entries;
  const e = log.find((x) => x.whoId === ops.id && x.action === 'PATCH /api/admin/items/:itemId' && x.status === 200);
  assert.ok(e && e.body.status === 'printed' && e.label.en === 'Job status');
  assert.ok(log.some((x) => x.whoId === ops.id && x.action === 'POST /api/admin/items/:itemId/send' && x.status === 200), 'the send is logged too');
  // Their own actual cost entry is money: not theirs at all.
  assert.strictEqual((await call(`/api/admin/items/${itemId}/cost`, 'PATCH', { actualCost: 10 }, ops.token)).status, 403);
});

test('the shared password is the emergency way in: it works, and its use is logged', async () => {
  const login = await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' });
  assert.strictEqual(login.json.emergency, true);
  assert.deepStrictEqual(login.json.roles, ['owner']);
  const session = (await call('/api/admin/session', 'GET', undefined, login.json.token)).json;
  assert.strictEqual(session.emergency, true);
  assert.strictEqual(session.role, 'owner');
  const log = (await call('/api/admin/activity', 'GET', undefined, owner)).json.entries;
  assert.ok(log.some((e) => e.action === 'signIn' && e.emergency === true));
  // It can't be changed from the dashboard.
  assert.strictEqual((await call('/api/admin/me/password', 'PUT', { current: 'x', password: 'whatever-long-one' }, owner)).json.code, 'emergencyPassword');
});

test('two owners: a second owner signs in personally, approves, and can\'t switch themselves off', async () => {
  const o2 = await addMember('owner2', ['owner']);
  const session = (await call('/api/admin/session', 'GET', undefined, o2.token)).json;
  assert.strictEqual(session.role, 'owner');
  assert.ok(!session.emergency);
  assert.strictEqual((await call('/api/admin/staff', 'GET', undefined, o2.token)).status, 200);
  // Their own changes happen at once (an owner's).
  assert.strictEqual((await call('/api/admin/catalog/apron', 'PUT', { lowStockAt: 9 }, o2.token)).status, 200);
  assert.strictEqual((await call(`/api/admin/staff/${o2.id}`, 'PATCH', { active: false }, o2.token)).json.code, 'staffSelf');
  assert.strictEqual((await call(`/api/admin/staff/${o2.id}`, 'PATCH', { roles: ['finance'] }, o2.token)).json.code, 'staffSelf');
  assert.strictEqual((await call(`/api/admin/staff/${o2.id}`, 'DELETE', undefined, o2.token)).json.code, 'staffSelf');
});

test('switching someone off or changing their roles signs them out; they can change their own password', async () => {
  const m = await addMember('mem1', ['catalogue']);
  const ch = await call(`/api/admin/staff/${m.id}`, 'PATCH', { roles: ['operations'] }, owner);
  assert.deepStrictEqual(ch.json.roles, ['operations']);
  assert.strictEqual((await call('/api/admin/session', 'GET', undefined, m.token)).status, 401, 'new roles: sign in again');
  const t2 = (await signIn('mem1', 'mem1-long-password')).token;
  assert.strictEqual((await call('/api/admin/orders', 'GET', undefined, t2)).status, 200);
  // Own password.
  assert.strictEqual((await call('/api/admin/me/password', 'PUT', { current: 'wrong', password: 'mem1-new-long-password' }, t2)).json.code, 'wrongCurrentPassword');
  const pw = await call('/api/admin/me/password', 'PUT', { current: 'mem1-long-password', password: 'mem1-new-long-password' }, t2);
  assert.strictEqual(pw.status, 200, pw.text);
  // No password in the activity log, old or new (QA admin tester 1).
  const logText = JSON.stringify((await call('/api/admin/activity?limit=500', 'GET', undefined, owner)).json) + fs.readFileSync(path.join(dataDir, 'activity.jsonl'), 'utf8');
  assert.ok(!/mem1-long-password|mem1-new-long-password/.test(logText), 'no password anywhere in the log');
  assert.strictEqual(require('../src/roles').shortBody({ current: 'x', password: 'y', code: 'SAVE10' }).current, '•••');
  assert.strictEqual(require('../src/roles').shortBody({ code: 'SAVE10' }).code, 'SAVE10', 'a coupon code is not a secret');
  assert.strictEqual((await call('/api/admin/session', 'GET', undefined, pw.json.token)).status, 200, 'the new sign-in works');
  assert.strictEqual((await call('/api/admin/session', 'GET', undefined, t2)).status, 401, 'the old one doesn\'t');
  // Switched off: out, and can't sign in.
  await call(`/api/admin/staff/${m.id}`, 'PATCH', { active: false }, owner);
  assert.strictEqual((await call('/api/admin/session', 'GET', undefined, pw.json.token)).status, 401);
  assert.strictEqual((await call('/api/admin/login', 'POST', { username: 'mem1', password: 'mem1-new-long-password' })).status, 401);
  // A new set-up link (forgotten password).
  await call(`/api/admin/staff/${m.id}`, 'PATCH', { active: true }, owner);
  const link = await call(`/api/admin/staff/${m.id}/setup-link`, 'POST', undefined, owner);
  const token = new URL(link.json.setupLink).searchParams.get('setup');
  assert.strictEqual((await call('/api/admin/setup', 'POST', { token, password: 'mem1-third-long-password' })).status, 200);
  assert.strictEqual((await call('/api/admin/login', 'POST', { username: 'mem1', password: 'mem1-third-long-password' })).status, 200);
});

test('a forged approval header gets nothing', async () => {
  const r = await call('/api/admin/catalog/apron', 'PUT', { lowStockAt: 1 }, undefined, { 'X-Approval-Replay': 'abc.def' });
  assert.strictEqual(r.status, 401);
});

test('QA admin round: limits, photos, words, lockouts and who may do what', async () => {
  const cat = await addMember('cat9', ['catalogue']);
  // An edit with nothing in it is refused at once; a junk "photo" too; a real photo comes with a small copy.
  assert.strictEqual((await call('/api/admin/catalog/mug', 'PUT', {}, cat.token)).json.code, 'nothingToApprove');
  assert.strictEqual((await call('/api/admin/catalog/mug', 'PUT', [], cat.token)).status, 400);
  assert.strictEqual((await call('/api/admin/catalog/mug/photos', 'POST', Buffer.alloc(5000, 7), cat.token, { 'Content-Type': 'image/png' })).json.code, 'badPhoto');
  const sharp = require('sharp');
  const png = await sharp({ create: { width: 900, height: 600, channels: 3, background: '#3366cc' } }).png().toBuffer();
  const ph = await call('/api/admin/catalog/mug/photos', 'POST', png, cat.token, { 'Content-Type': 'image/png' });
  assert.strictEqual(ph.status, 202, ph.text);
  const row = (await call('/api/admin/approvals', 'GET', undefined, owner)).json.approvals.find((x) => x.id === ph.json.approval.id);
  assert.match(row.thumb, /^data:image\/webp;base64,/);
  assert.strictEqual(row.changes[0].field.en, 'photo');
  // One person can't fill the list: 50 waiting at most.
  for (let i = 0; i < 60; i++) {
    const r = await call('/api/admin/catalog/mug', 'PUT', { lowStockAt: i + 1 }, cat.token);
    if (r.status === 429) { assert.strictEqual(r.json.code, 'tooManyMine'); break; }
    assert.strictEqual(r.status, 202);
  }
  assert.strictEqual((await call('/api/admin/session', 'GET', undefined, cat.token)).json.myPending, 50);
  // The sign-in answer already carries the counts (the badge shows at once).
  const signIn2 = await signIn('cat9', 'cat9-long-password');
  assert.strictEqual(signIn2.myPending, 50);
  assert.ok((await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.pendingApprovals >= 50);
  // An expense reads in each language: its amount, category name and what it's for.
  const fin = await addMember('fin9', ['finance']);
  const ex = await call('/api/admin/expenses', 'POST', { amount: 99, category: 'other', date: '2026-11-25', description: 'شحن Aramex' }, fin.token);
  assert.strictEqual(ex.status, 202, ex.text);
  assert.match(ex.json.approval.summary.ar, /٩٩.*ج\.م\..*أخرى.*شحن Aramex/);
  assert.match(ex.json.approval.summary.en, /EGP\s?99.*Other.*شحن Aramex/);
  assert.doesNotMatch(ex.json.approval.summary.ar, /EGP|other/);
  // A failed approval: its reason in both languages, and "failed" in the log (not done / refused).
  const c1 = await call('/api/admin/coupons', 'POST', { code: 'CLASH9', type: 'percent', value: 5 }, fin.token);
  const own = await call('/api/admin/coupons', 'POST', { code: 'CLASH9', type: 'percent', value: 9 }, owner);
  assert.strictEqual(own.status, 201);
  const failed = (await call(`/api/admin/approvals/${c1.json.approval.id}/approve`, 'POST', {}, owner)).json.approval;
  assert.strictEqual(failed.status, 'failed');
  assert.ok(failed.error.en && failed.error.ar && failed.error.en !== failed.error.ar, JSON.stringify(failed.error));
  const log = (await call('/api/admin/activity?limit=500', 'GET', undefined, owner)).json.entries.filter((e) => e.approvalId === c1.json.approval.id && e.status !== 202);
  assert.ok(log.length >= 2 && log.every((e) => e.outcome === 'failed'), JSON.stringify(log.map((e) => [e.status, e.outcome])));
  // Decided with the shared password: marked as the emergency login, not a name.
  assert.strictEqual(failed.decidedBy.id, 'owner');
  // Nobody types an owner's password, nor their own here (set-up link / "Change my password").
  const o3 = await addMember('owner3', ['owner']);
  assert.strictEqual((await call(`/api/admin/staff/${o3.id}/password`, 'PUT', { password: 'taken-over-123' }, owner)).json.code, 'ownerPasswordLink');
  assert.strictEqual((await call(`/api/admin/staff/${o3.id}/password`, 'PUT', { password: 'taken-over-123' }, o3.token)).json.code, 'ownerPasswordLink');
  assert.strictEqual((await call(`/api/admin/staff/${cat.id}/password`, 'PUT', { password: 'a-new-password-1' }, owner)).status, 204, 'a team member\'s still can');
  // A customer's password-reset link is the owners' alone (whoever holds it can sign in as the customer).
  const ops = await addMember('ops9', ['operations']);
  assert.strictEqual((await call('/api/admin/customers/nobody/reset-link', 'POST', {}, ops.token)).status, 403);
  assert.strictEqual((await call('/api/admin/customers', 'GET', undefined, ops.token)).status, 200);
});

test('QA admin round: other people\'s wrong passwords don\'t lock a person out on their own browser', async () => {
  await addMember('lock1', ['finance']);
  const login = (body, headers = {}) => fetch(`${base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  // Signed in once on this browser: it gets the person's own mark.
  const first = await login({ username: 'lock1', password: 'lock1-long-password' });
  const mark = first.headers.getSetCookie().map((c) => c.split(';')[0]).find((c) => c.startsWith('pod-staff-device='));
  assert.ok(mark, 'a mark for this person on this browser');
  // Someone else (other addresses) guesses wrong until the username is locked.
  for (let i = 0; i < 6; i++) await login({ username: 'lock1', password: 'wrong-guess-123' }, { 'X-Forwarded-For': `10.9.9.${i}` });
  assert.strictEqual((await login({ username: 'lock1', password: 'lock1-long-password' }, { 'X-Forwarded-For': '10.9.8.1' })).status, 429, 'a new browser waits');
  assert.strictEqual((await login({ username: 'lock1', password: 'lock1-long-password' }, { Cookie: mark, 'X-Forwarded-For': '10.9.8.2' })).status, 200, 'their own browser gets in');
});

test('QA admin round: the activity log can\'t be flushed by the people it watches', async () => {
  const ops = await addMember('ops11', ['operations']);
  assert.strictEqual((await call('/api/admin/houses', 'POST', { name: 'Secret house', whatsapp: '01012345678' }, ops.token)).status, 201);
  const big = Object.fromEntries(Array.from({ length: 10 }, (x, i) => [`k${i}`, Array.from({ length: 30 }, () => 'x'.repeat(300))]));
  for (let i = 0; i < 95; i++) assert.strictEqual((await call('/api/admin/houses', 'POST', big, ops.token)).status, 400);
  const lines = fs.readFileSync(path.join(dataDir, 'activity.jsonl'), 'utf8').trim().split('\n');
  assert.ok(lines.every((l) => l.length <= 4096), 'every line is short');
  const log = (await call('/api/admin/activity?limit=500', 'GET', undefined, owner)).json.entries;
  assert.ok(log.some((e) => e.whoId === ops.id && e.status === 201 && /houses/.test(e.action)), 'the real change is still there');
  assert.ok(log.some((e) => e.action === 'manyRefused' && e.whoId === ops.id), 'and a line says many were refused');
  assert.ok(log.filter((e) => e.whoId === ops.id && e.status === 400).length <= 30);
  const refused = log.find((e) => e.whoId === ops.id && e.status === 400);
  assert.deepStrictEqual(refused.body.fields.slice(0, 2), ['k0', 'k1'], 'a refused request: its field names only');
});

test('QA admin round: a deeply nested request is refused and never stops the shop saving', async () => {
  const cat = await addMember('cat13', ['catalogue']);
  const deep = `${'['.repeat(5000)}"x"${']'.repeat(5000)}`;
  const r = await fetch(`${base}/api/admin/catalog/tshirt`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cat.token}` }, body: `{"description":{"en":"deep"},"x":${deep}}` });
  assert.strictEqual(r.status, 400);
  // Everything else still saves.
  assert.strictEqual((await call('/api/admin/staff', 'POST', { name: 'After', username: 'after13', roles: ['finance'] }, owner)).status, 201);
  // And the store itself: a change that can't be written leaves the last saved data, and the next save works.
  const { Store } = require('../src/store');
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'pod-store-'));
  const store = new Store(dir);
  store.mutate((db) => { db.keep = 1; });
  const loop = {};
  loop.self = loop;
  assert.throws(() => store.mutate((db) => { db.bad = loop; }));
  assert.strictEqual(store.db.bad, undefined);
  store.mutate((db) => { db.keep = 2; });
  assert.strictEqual(JSON.parse(fs.readFileSync(path.join(dir, 'db.json'), 'utf8')).keep, 2);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('QA admin round: coupon codes as they will be made, one waiting request per code; owners keep their sign-in editing their own row', async () => {
  const fin = await addMember('fin16', ['finance']);
  const r = await call('/api/admin/coupons', 'POST', { code: 'blackfriday', type: 'percent', value: 15 }, fin.token);
  assert.strictEqual(r.status, 202, r.text);
  assert.match(r.json.approval.summary.en, /BLACKFRIDAY/);
  assert.strictEqual((await call('/api/admin/coupons', 'POST', { code: 'BlackFriday', type: 'percent', value: 20 }, fin.token)).json.code, 'couponWaiting');
  const o = await addMember('owner16', ['owner']);
  const ch = await call(`/api/admin/staff/${o.id}`, 'PATCH', { roles: ['owner', 'finance'] }, o.token);
  assert.strictEqual(ch.status, 200);
  assert.strictEqual((await call('/api/admin/session', 'GET', undefined, o.token)).status, 200, 'still signed in');
  // Operations: no coupon (its code often names the amount) in what they get.
  assert.strictEqual(require('../src/roles').withoutAmounts({ orders: [{ coupon: 'SAVE10', items: [{ coupon: { code: 'SAVE10', discount: 10 } }] }] }).orders[0].coupon, undefined);
});

test('QA admin round: gone targets and moved jobs say so', async () => {
  // An expense deleted twice: the second says it's already gone; a deleted coupon says so in admin words.
  const e = await call('/api/admin/expenses', 'POST', { amount: 5, category: 'other', date: '2026-11-25', description: 'tape' }, owner);
  assert.strictEqual((await call(`/api/admin/expenses/${e.json.id}`, 'DELETE', undefined, owner)).status, 200);
  assert.strictEqual((await call(`/api/admin/expenses/${e.json.id}`, 'DELETE', undefined, owner)).json.code, 'expenseGone');
  const gone = await call('/api/admin/coupons/no-such-coupon', 'PUT', { code: 'GONE10', type: 'percent', value: 5 }, owner);
  assert.strictEqual(gone.json.code, 'couponGone', gone.text);
});

test('QA admin round, last wave: costs never wiped, wrong sign-ins logged, big requests kept outside the data file', async () => {
  // The owner's own price change without costs leaves the saved costs as they are.
  assert.strictEqual((await call('/api/admin/pricing/notebook', 'PUT', { basePrice: 199, costs: { blank: 30 } }, owner)).status, 200);
  const nb = await call('/api/admin/pricing/notebook', 'PUT', { basePrice: 205 }, owner);
  assert.strictEqual(nb.status, 200, nb.text);
  assert.strictEqual(nb.json.costs.blank, 30, 'costs kept');
  // Wrong sign-ins reach the activity log (the owner sees someone guessing).
  await call('/api/admin/login', 'POST', { username: 'nobody-here', password: 'wrong-wrong-1' });
  await call('/api/admin/login', 'POST', { username: 'cat2', password: 'wrong-wrong-2' });
  await call('/api/admin/login', 'POST', { password: 'not-the-shared-one' });
  const log = (await call('/api/admin/activity?limit=500', 'GET', undefined, owner)).json.entries;
  assert.ok(log.some((e) => e.action === 'signInFailed' && /cat2/.test(e.summary.en)), 'a real username is named');
  // (A username that doesn't exist, e.g. a password typed in the wrong box, is never written.)
  assert.ok(!JSON.stringify(log).includes('nobody-here') && !fs.readFileSync(path.join(dataDir, 'activity.jsonl'), 'utf8').includes('nobody-here'));
  assert.ok(log.some((e) => e.action === 'signInFailed' && /doesn't exist/.test(e.summary.en)));
  assert.ok(log.some((e) => e.action === 'signInFailed' && e.emergency === true));
  // A big change waits in its own file, and is applied whole when approved.
  const cat = await addMember('cat20', ['catalogue']);
  const long = 'x'.repeat(30000);
  const r = await call('/api/admin/catalog/apron', 'PUT', { description: { en: `Big ${long}`, ar: `كبير ${long}` } }, cat.token);
  assert.strictEqual(r.status, 202, r.text);
  const db = JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
  assert.ok(!JSON.stringify(db.approvals).includes(long), 'not inside the data file');
  assert.ok(fs.existsSync(path.join(dataDir, 'approvals', `${r.json.approval.id}.json`)));
  const ok = await call(`/api/admin/approvals/${r.json.approval.id}/approve`, 'POST', {}, owner);
  assert.strictEqual(ok.json.approval.status, 'approved', ok.text);
  assert.ok((await call('/api/admin/catalog/apron', 'GET', undefined, owner)).json.description.en.startsWith('Big xxx'));
  assert.ok(!fs.existsSync(path.join(dataDir, 'approvals', `${r.json.approval.id}.json`)), 'its file goes once applied');
});

test('QA admin round, final wave: an owner can\'t take over another owner (demote, set password, promote)', async () => {
  const o = await addMember('owner26', ['owner']);
  assert.strictEqual((await call(`/api/admin/staff/${o.id}`, 'PATCH', { roles: ['finance'] }, owner)).status, 200);
  assert.strictEqual((await call(`/api/admin/staff/${o.id}/password`, 'PUT', { password: 'taken-over-12345' }, owner)).json.code, 'ownerPasswordLink');
});

test('QA admin round, last fixes: owners choose their own password; weak passwords and invisible names refused; bulk requests count real designs', async () => {
  // An owner is never made with a typed password, nor promoted while on one someone else typed.
  assert.strictEqual((await call('/api/admin/staff', 'POST', { name: 'Typed', username: 'typed1', roles: ['owner'], password: 'Long-Pass-2026x' }, owner)).json.code, 'ownerPasswordLink');
  const t = await call('/api/admin/staff', 'POST', { name: 'Typed Two', username: 'typed2', roles: ['finance'], password: 'Long-Pass-2026x' }, owner);
  assert.strictEqual(t.status, 201);
  assert.strictEqual((await call(`/api/admin/staff/${t.json.id}`, 'PATCH', { roles: ['owner'] }, owner)).json.code, 'ownerOwnPassword');
  // Weak passwords and names with nothing visible are refused.
  const m = await call('/api/admin/staff', 'POST', { name: 'Weak', username: 'weak1', roles: ['finance'] }, owner);
  const token = new URL(m.json.setupLink).searchParams.get('setup');
  for (const pw of ['          ', '1234567890', 'aaaaaaaaaa', 'password12']) assert.strictEqual((await call('/api/admin/setup', 'POST', { token, password: pw })).json.code, 'passwordTooShort', JSON.stringify(pw));
  assert.strictEqual((await call('/api/admin/staff', 'POST', { name: '‏‎⁨⁩', username: 'invisible1', roles: ['finance'] }, owner)).json.code, 'badStaff');
  // A bulk ready-design request: only designs that exist, each once.
  const cat = await addMember('cat31', ['catalogue']);
  const lib = (await call('/api/admin/library', 'GET', undefined, owner)).json.designs;
  const one = lib[0].id;
  const r = await call('/api/admin/library', 'PATCH', { ids: [one, one, 'no-such-design', one], hidden: true }, cat.token);
  assert.strictEqual(r.status, 202, r.text);
  assert.match(r.json.approval.summary.en, /^Ready designs: 1 design: pause/);
  assert.strictEqual((await call('/api/admin/library', 'PATCH', { ids: ['no-such-design'], hidden: true }, cat.token)).status, 404);
});

test('QA tester 1 (4:01 pm): a product field that doesn\'t exist is refused at once, not kept for approval', async () => {
  const cat = await addMember('cat1601', ['catalogue']);
  const r = await call('/api/admin/catalog/tshirt', 'PUT', { pricing: { basePrice: 1 } }, cat.token);
  assert.strictEqual(r.status, 400);
  assert.strictEqual(r.json.field, 'pricing');
});

// QA 28 Nov: a team member's cup made from measurements, and a re-measure, read in words for the owner (no raw keys,
// no JSON), in both languages; a re-measure lists only what changes, as was → now.
test('approvals: cups from measurements are described in words, a re-measure as was → now', async () => {
  const cat = await addMember('cat2811', ['catalogue']);
  const body = { kind: 'tumbler', material: 'metal', handle: null, id: 'qa-staff-cup', name: { en: 'QA cup', ar: 'كوب اختبار' }, typed: { heightMm: 180, topDiaMm: 85, bottomDiaMm: 70, printTopMm: 15, printHeightMm: 120 } };
  const r = await call('/api/admin/photo-products/from-measurements', 'POST', body, cat.token);
  assert.strictEqual(r.status, 202, JSON.stringify(r.json));
  const list = (await call('/api/admin/approvals', 'GET', undefined, owner)).json;
  const a = (list.approvals || list).find((x) => x.action === 'POST /api/admin/photo-products/from-measurements' && x.status === 'pending');
  const text = a.changes.map((c) => `${c.field.en}: ${c.value.en} | ${c.field.ar}: ${c.value.ar}`).join('\n');
  assert.ok(!/heightMm|typed|[{}"]/.test(text), text);
  assert.match(text, /Height/);
  assert.match(text, /الارتفاع/);
  assert.match(text, /تمبلر/);
  assert.match(text, /180 mm/);
  // The owner makes one, then the team measures it again: only the changed numbers, was → now.
  const own = await call('/api/admin/photo-products/from-measurements', 'POST', { ...body, id: 'qa-owner-cup' }, owner);
  assert.strictEqual(own.status, 201, JSON.stringify(own.json));
  const again = await call('/api/admin/catalog/qa-owner-cup/drinkware', 'PUT', { typed: { ...body.typed, heightMm: 190 } }, cat.token);
  assert.strictEqual(again.status, 202, JSON.stringify(again.json));
  const list2 = (await call('/api/admin/approvals', 'GET', undefined, owner)).json;
  const b = (list2.approvals || list2).find((x) => x.action === 'PUT /api/admin/catalog/:id/drinkware' && x.status === 'pending');
  const t2 = b.changes.map((c) => `${c.field.en}: ${c.value.en} | ${c.field.ar}: ${c.value.ar}`).join('\n');
  assert.match(t2, /180 mm → 190 mm/, t2);
  assert.ok(!/Top diameter/.test(t2), 'unchanged numbers are left out');
});

test('the protected Management accounts: listed, never changed, turned off, removed or re-linked from the dashboard; Management adds other Management', async () => {
  // Management adds another Management member, and can change or remove them like anyone else.
  const other = await addMember('mgmt42', ['owner']);
  let row = (await call('/api/admin/staff', 'GET', undefined, owner)).json.staff.find((u) => u.id === other.id);
  assert.deepStrictEqual([row.roles, row.locked], [['owner'], undefined]);
  assert.strictEqual((await call(`/api/admin/staff/${other.id}`, 'PATCH', { name: 'Renamed' }, owner)).status, 200);
  assert.strictEqual((await call(`/api/admin/staff/${other.id}`, 'DELETE', undefined, owner)).status, 204);
  // A protected one: in the list, marked; nothing about it changes from the dashboard, whoever asks.
  const boss = await addMember('boss41', ['owner']);
  const second = await addMember('mgmt43', ['owner']);
  row = (await call('/api/admin/staff', 'GET', undefined, owner)).json.staff.find((u) => u.id === boss.id);
  assert.deepStrictEqual([row.roles, row.locked, row.active], [['owner'], true, true]);
  for (const who of [owner, second.token]) {
    for (const [method, url, body] of [
      ['PATCH', `/api/admin/staff/${boss.id}`, { name: 'Renamed' }],
      ['PATCH', `/api/admin/staff/${boss.id}`, { active: false }],
      ['PATCH', `/api/admin/staff/${boss.id}`, { roles: ['finance'] }],
      ['POST', `/api/admin/staff/${boss.id}/setup-link`, {}],
      ['DELETE', `/api/admin/staff/${boss.id}`, undefined],
    ]) {
      const r = await call(url, method, body, who);
      assert.strictEqual(r.status, 403, `${method} ${JSON.stringify(body)}: ${r.text}`);
      assert.strictEqual(r.json.code, 'staffProtected');
    }
  }
  assert.strictEqual((await call(`/api/admin/staff/${boss.id}/password`, 'PUT', { password: 'taken-over-12345' }, owner)).json.code, 'ownerPasswordLink');
  row = (await call('/api/admin/staff', 'GET', undefined, owner)).json.staff.find((u) => u.id === boss.id);
  assert.deepStrictEqual([row.name, row.roles, row.active], ['BOSS41', ['owner'], true]);
  assert.strictEqual((await call('/api/admin/session', 'GET', undefined, boss.token)).status, 200, 'still signed in');
  // Their own password, still theirs to change.
  assert.strictEqual((await call('/api/admin/me/password', 'PUT', { current: 'boss41-long-password', password: 'boss41-new-long-password' }, boss.token)).status, 200);
});

test('a protected sign-in name that isn\'t Management yet becomes Management at the next start, signed out once', async () => {
  const m = await addMember('promoted1', ['catalogue']);
  const app2 = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false, protectedStaff: [...PROTECTED, 'promoted1'] });
  const s2 = await new Promise((resolve) => { const s = app2.listen(0, () => resolve(s)); });
  try {
    const b2 = `http://127.0.0.1:${s2.address().port}`;
    const get = (url, token) => fetch(b2 + url, { headers: { Authorization: `Bearer ${token}` } });
    assert.strictEqual((await get('/api/admin/session', m.token)).status, 401, 'signed out once');
    const login = await fetch(`${b2}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'promoted1', password: 'promoted1-long-password' }) });
    const session = await (await get('/api/admin/session', (await login.json()).token)).json();
    assert.strictEqual(session.role, 'owner');
  } finally {
    s2.close();
  }
});

test('the protected accounts in the code are the two Management named by Management', () => {
  assert.deepStrictEqual(require('../src/owners').PROTECTED, ['ezzat', 'sherif']);
});
