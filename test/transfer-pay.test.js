'use strict';

// The owner's transfer rules (28 Nov, QA #30): a screenshot from the customer; the amount that arrived, added up;
// less leaves the order waiting with a fresh hold from the first payment; the total or more makes it paid (the
// extra goes to the customer's wallet); a team member's entry more than 5% over waits for Management; an order not
// paid in time cancels itself and a part payment becomes credit; credit by hand is Management's only.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
let server;
let base;
let dataDir;
let owner;
let finance;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-transfer-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false, prepayOnly: true });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  assert.strictEqual((await admin(owner, 'PUT', '/api/admin/pay-settings', { wallet: '01012345678', instapay: 'shop@instapay', holdHours: 24 })).status, 200);
  const r = await (await admin(owner, 'POST', '/api/admin/staff', { name: 'Heba', username: 'heba', roles: ['finance'] })).json();
  const token = new URL(r.setupLink, base).searchParams.get('setup');
  assert.strictEqual((await post('/api/admin/setup', { token, password: 'heba-long-password-1' })).status, 200);
  finance = (await (await post('/api/admin/login', { username: 'heba', password: 'heba-long-password-1' })).json()).token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const admin = (tok, method, url, body) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` }, body: body === undefined ? undefined : JSON.stringify(body) });
const CUSTOMER = { name: 'منى', phone: '01098765432', governorate: 'cairo', city: 'نصر', address: '1 شارع' };

async function order() {
  const c = await (await post('/api/designs', { productId: 'bizcards', color: 'gloss', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Mona' }] } } } })).json();
  for (const name of c.files) {
    const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1110, 698) : await png(60, 40);
    await fetch(`${base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: data });
  }
  const d = await (await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } })).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const r = await post('/api/orders', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total, payWith: 'wallet' });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}
const shot = () => sharp({ create: { width: 400, height: 700, channels: 3, background: '#88aa88' } }).png().toBuffer();
const orderNow = async (o) => (await (await fetch(`${base}/api/orders/${o.id}?k=${o.key}`)).json());
const adminOrder = async (o) => (await (await admin(owner, 'GET', '/api/admin/orders')).json()).orders.find((x) => x.id === o.id);
/** Marks an account's mobile number as confirmed by a code (no OTP is sent yet: the data file stands in for it, #57). */
function confirmPhone(phone) {
  const dbFile = path.join(dataDir, 'db.json');
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  const c = (db.customers || []).find((x) => String(x.phone || '').replace(/\D/g, '').endsWith(phone.slice(1)));
  assert.ok(c, `an account for ${phone}`);
  c.phoneConfirmedAt = new Date().toISOString();
  c.phoneConfirmedFor = c.phone; // (the number the code went to: a changed mobile is unconfirmed again, #98)
  fs.writeFileSync(dbFile, JSON.stringify(db));
}

test('the screenshot: the order is "checking"; Management sees it; the customer sees no team names', async () => {
  const o = await order();
  assert.strictEqual(o.payment.status, 'awaiting');
  assert.strictEqual(o.delivery.by, null, 'no firm day before payment');
  assert.strictEqual(o.delivery.afterPayment, true);
  const up = await fetch(`${base}/api/orders/${o.id}/proof?k=${o.key}`, { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: await shot() });
  assert.strictEqual(up.status, 200, await up.clone().text());
  const mine = await up.json();
  assert.strictEqual(mine.payment.status, 'checking');
  assert.strictEqual(mine.payment.proofs, 1);
  const img = await admin(owner, 'GET', `/api/admin/orders/${o.id}/proofs/1`);
  assert.strictEqual(img.status, 200);
  assert.match(img.headers.get('content-type'), /jpeg/);
  // Not an image: refused.
  assert.strictEqual((await fetch(`${base}/api/orders/${o.id}/proof?k=${o.key}`, { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: Buffer.alloc(500, 1) })).status, 400);
  // Paid by the owner: the customer's answer has amounts, never who confirmed.
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/orders/${o.id}/payments`, { amount: o.total })).status, 200);
  const after = await orderNow(o);
  assert.strictEqual(after.payment.status, 'paid');
  assert.ok(!JSON.stringify(after.payment).includes('owner') && !('received' in after.payment && Array.isArray(after.payment.received)));
  assert.ok(after.delivery.by, 'a firm day once paid');
  const a = await adminOrder(o);
  assert.strictEqual(a.payment.received.length, 1);
  assert.ok(a.payment.received[0].name);
});

test('less than the total: waiting, the rest asked for, a fresh hold from the first payment; a second entry completes it', async () => {
  const o = await order();
  const half = Math.round(o.total / 2);
  const r = await (await admin(finance, 'POST', `/api/admin/orders/${o.id}/payments`, { amount: half })).json();
  assert.strictEqual(r.status, 'partial');
  assert.strictEqual(r.left, Math.round((o.total - half) * 100) / 100);
  const mid = await orderNow(o);
  assert.strictEqual(mid.payment.status, 'partial');
  assert.strictEqual(mid.payment.left, r.left);
  const first = (await adminOrder(o)).payment.received[0].at;
  assert.ok(Math.abs(Date.parse(mid.payment.dueAt) - (Date.parse(first) + 24 * 3600e3)) < 2000, 'held 24 hours from the first payment');
  const done = await (await admin(finance, 'POST', `/api/admin/orders/${o.id}/payments`, { amount: o.total - half })).json();
  assert.strictEqual(done.status, 'paid');
  // Paid: no more amounts.
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/orders/${o.id}/payments`, { amount: 5 })).status, 409);
});

test('more than the total: paid, the extra to the wallet; a team member over 5% waits for Management, and nothing counts', async () => {
  const o = await order();
  // Within 5% by a team member: counts at once, the extra is credit.
  const small = Math.round(o.total * 1.03 * 100) / 100;
  const r = await (await admin(finance, 'POST', `/api/admin/orders/${o.id}/payments`, { amount: small })).json();
  assert.strictEqual(r.status, 'paid');
  const w = await (await admin(owner, 'GET', `/api/admin/wallets/${CUSTOMER.phone}`)).json();
  assert.strictEqual(w.balance, Math.round((small - o.total) * 100) / 100);
  assert.strictEqual(w.entries.at(-1).why, 'overpaid');
  // More than 5% by a team member: waits.
  const o2 = await order();
  const big = Math.round(o2.total * 1.2 * 100) / 100;
  const held = await admin(finance, 'POST', `/api/admin/orders/${o2.id}/payments`, { amount: big });
  assert.strictEqual(held.status, 202, await held.clone().text());
  const waiting = await adminOrder(o2);
  assert.strictEqual(waiting.payment.status, 'awaiting', 'nothing counts until approved');
  assert.ok(waiting.payment.approvalWaiting && waiting.payment.approvalWaiting.amount === big);
  // Management approves: paid, the extra to the wallet.
  const id = (await held.json()).approval.id;
  const ok = await admin(owner, 'POST', `/api/admin/approvals/${id}/approve`, {});
  assert.strictEqual(ok.status, 200, await ok.clone().text());
  assert.strictEqual((await orderNow(o2)).payment.status, 'paid');
  // Management's own over-5% entry needs no second approval.
  const o3 = await order();
  assert.strictEqual((await (await admin(owner, 'POST', `/api/admin/orders/${o3.id}/payments`, { amount: o3.total * 2 })).json()).status, 'paid');
});

test('"not received yet", and credit by hand only for Management', async () => {
  const o = await order();
  await fetch(`${base}/api/orders/${o.id}/proof?k=${o.key}`, { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: await shot() });
  assert.strictEqual((await admin(finance, 'POST', `/api/admin/orders/${o.id}/payments/not-found`, {})).status, 200);
  const now = await orderNow(o);
  assert.strictEqual(now.payment.status, 'awaiting');
  assert.ok(now.payment.notFound);
  assert.strictEqual((await admin(finance, 'POST', `/api/admin/wallets/${CUSTOMER.phone}`, { amount: 10, note: 'x' })).status, 403);
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/wallets/${CUSTOMER.phone}`, { amount: 10 })).status, 400, 'a reason is needed');
  const w = await (await admin(owner, 'POST', `/api/admin/wallets/${CUSTOMER.phone}`, { amount: -1e6, note: 'too much' }));
  assert.strictEqual(w.status, 409);
});

test('not paid in time: cancelled by itself, a part payment becomes credit', async () => {
  const o = await order();
  const before = (await (await admin(owner, 'GET', `/api/admin/wallets/${CUSTOMER.phone}`)).json()).balance;
  await admin(owner, 'POST', `/api/admin/orders/${o.id}/payments`, { amount: 10 });
  // The hold ends (moved into the past in the data, as time passing would).
  const dbFile = path.join(dataDir, 'db.json');
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  const stored = (db.orders || []).find((x) => x.id === o.id);
  assert.ok(stored, 'the order is in db.json');
  stored.payment.dueAt = new Date(Date.now() - 60e3).toISOString();
  fs.writeFileSync(dbFile, JSON.stringify(db));
  // (The app reads its data file again when it changed: the next request sees the past hold.)
  const after = await orderNow(o);
  assert.ok(after.cancelled, JSON.stringify(after.payment));
  assert.strictEqual(after.payment.status, 'expired');
  const w = await (await admin(owner, 'GET', `/api/admin/wallets/${CUSTOMER.phone}`)).json();
  assert.strictEqual(w.balance, Math.round((before + 10) * 100) / 100);
  assert.strictEqual(w.entries.at(-1).why, 'partNotCompleted');
});

test('wallet credit: taken off by itself for a signed-in customer only; given back when that order expires', async () => {
  const phone = '01122223333';
  const su = await post('/api/account/signup', { name: 'Salma', phone, password: 'a-long-password-1' });
  assert.strictEqual(su.status, 201, await su.clone().text());
  const cookie = su.headers.get('set-cookie').split(';')[0];
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/wallets/${phone}`, { amount: 50, note: 'test credit' })).status, 200);
  // Before the mobile number is confirmed by a code: nothing about credit (#57); the shop still sees it.
  assert.deepStrictEqual(await (await fetch(`${base}/api/account/wallet`, { headers: { cookie } })).json(), { balance: 0, entries: [] });
  assert.strictEqual((await (await admin(owner, 'GET', `/api/admin/wallets/${phone}`)).json()).balance, 50);
  confirmPhone(phone);
  const acct = await (await fetch(`${base}/api/account/wallet`, { headers: { cookie } })).json();
  assert.strictEqual(acct.balance, 50);
  // A design and its quote: with the sign-in, the credit comes off; without it, nothing.
  const c = await (await post('/api/designs', { productId: 'bizcards', color: 'gloss', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'S' }] } } } })).json();
  for (const name of c.files) {
    const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
    await fetch(`${base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1110, 698) : await png(60, 40) });
  }
  const d = await (await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } })).json();
  const anon = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  assert.strictEqual(anon.credit, undefined, 'no credit without signing in, even with the same mobile');
  const q = await (await post('/api/cart/quote', { designIds: [d.id] }, { cookie })).json();
  assert.strictEqual(q.credit, 50);
  assert.strictEqual(q.toPay, Math.round((q.total - 50) * 100) / 100);
  const r = await post('/api/orders', { customer: { ...CUSTOMER, phone }, designIds: [d.id], expectedTotal: q.total, payWith: 'transfer' }, { cookie });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const o = await r.json();
  assert.strictEqual(o.payment.amount, q.toPay, 'only the rest is asked for');
  assert.strictEqual(o.payment.credit, 50);
  assert.ok(o.payment.payToAll && o.payment.payToAll.wallet && o.payment.payToAll.instapay, 'both transfer details');
  assert.strictEqual((await (await fetch(`${base}/api/account/wallet`, { headers: { cookie } })).json()).balance, 0);
  // Not paid in time: the credit goes back.
  const dbFile = path.join(dataDir, 'db.json');
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  db.orders.find((x) => x.id === o.id).payment.dueAt = new Date(Date.now() - 60e3).toISOString();
  fs.writeFileSync(dbFile, JSON.stringify(db));
  const back = await (await fetch(`${base}/api/account/wallet`, { headers: { cookie } })).json();
  assert.strictEqual(back.balance, 50);
  assert.strictEqual(back.entries[0].why, 'creditBack');
});

// QA #58: the amount read exactly; more than due says so (in the dashboard); Management takes back a mistake, with the
// credit an overpayment gave.
test('recording a transfer: exact amounts only; Management takes back a mistake and its credit', async () => {
  const o = await order();
  for (const bad of ['-50', '4 25', '1.555', 'abc']) {
    assert.strictEqual((await admin(owner, 'POST', `/api/admin/orders/${o.id}/payments`, { amount: bad })).status, 400, bad);
  }
  // "1,5" is never 15. The screen asks «قصدك ١٫٥٠ ج.م.؟» and sends the answer as a plain number; as text nobody was
  // asked about it, and the server refuses it (the owner's decision on QA #76).
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/orders/${o.id}/payments`, { amount: '1,5' })).status, 400);
  assert.strictEqual((await adminOrder(o)).payment.received.length, 0);
  const small = await admin(owner, 'POST', `/api/admin/orders/${o.id}/payments`, { amount: 1.5 });
  assert.strictEqual(small.status, 200, await small.clone().text());
  let a = await adminOrder(o);
  assert.strictEqual(a.payment.received[0].amount, 1.5);
  // A typo, ten times too much: paid, the extra goes to credit; taken back, the credit goes and the order waits again.
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/orders/${o.id}/payments`, { amount: o.total * 10 })).status, 200);
  a = await adminOrder(o);
  assert.strictEqual(a.payment.status, 'paid');
  const wallet = async () => (await (await admin(owner, 'GET', `/api/admin/wallets/${CUSTOMER.phone}`)).json()).balance;
  const before = await wallet();
  assert.ok(before > 0);
  assert.strictEqual((await admin(finance, 'DELETE', `/api/admin/orders/${o.id}/payments/1`)).status, 403, 'Management only');
  const back = await admin(owner, 'DELETE', `/api/admin/orders/${o.id}/payments/1`);
  assert.strictEqual(back.status, 200, await back.clone().text());
  a = await adminOrder(o);
  assert.strictEqual(a.payment.status, 'partial');
  assert.strictEqual(a.payment.received.length, 1);
  assert.strictEqual(a.payment.receivedRemoved.length, 1);
  assert.ok(Math.abs((await wallet()) - (before - Math.round((o.total * 10 + 1.5 - o.total) * 100) / 100)) < 0.01, 'the credit it gave is taken back');
  // The wallet's own change reads amounts exactly too.
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/wallets/${CUSTOMER.phone}`, { amount: '1,5', note: 'x' })).status, 400, 'not asked about');
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/wallets/${CUSTOMER.phone}`, { amount: 1.5, note: 'x' })).status, 200);
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/wallets/${CUSTOMER.phone}`, { amount: '1,250', note: 'x' })).status, 200, 'thousands: as before');
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/wallets/${CUSTOMER.phone}`, { amount: '1 5', note: 'x' })).status, 400);
});

// QA #63: an order paid with credit, cancelled: the credit goes back to the wallet, and nothing is "still to refund".
test('cancelling an order paid with credit gives the credit back; nothing to refund in cash', async () => {
  const phone = '01155556666';
  const su = await post('/api/account/signup', { name: 'Nour', phone, password: 'a-long-password-2' });
  const cookie = su.headers.get('set-cookie').split(';')[0];
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/wallets/${phone}`, { amount: 5000, note: 'test' })).status, 200);
  confirmPhone(phone);
  const c = await (await post('/api/designs', { productId: 'bizcards', color: 'gloss', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'N' }] } } } })).json();
  for (const name of c.files) {
    const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
    await fetch(`${base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1110, 698) : await png(60, 40) });
  }
  const d = await (await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } })).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] }, { cookie })).json();
  const o = await (await post('/api/orders', { customer: { ...CUSTOMER, phone }, designIds: [d.id], expectedTotal: q.total, payWith: 'transfer' }, { cookie })).json();
  assert.strictEqual(o.payment.status, 'paid');
  const bal = async () => (await (await fetch(`${base}/api/account/wallet`, { headers: { cookie } })).json()).balance;
  const spent = await bal();
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/orders/${o.id}/cancel`, { reason: 'test' })).status, 200);
  assert.strictEqual(await bal(), Math.round((spent + q.total) * 100) / 100, 'the credit is back');
  const acc = await (await admin(owner, 'GET', '/api/admin/accounts')).json();
  assert.ok(!(acc.totals.refundDue > 0), 'nothing to refund in cash');
  // Brought back: the credit is taken again.
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/orders/${o.id}/uncancel`, {})).status, 200);
  assert.strictEqual(await bal(), spent);
});

// QA #65: a role that sees no money sees no credit either.
test('Operations sees no customer credit', async () => {
  const r = await (await admin(owner, 'POST', '/api/admin/staff', { name: 'Karim', username: 'karimops', roles: ['operations'] })).json();
  const token = new URL(r.setupLink, base).searchParams.get('setup');
  assert.strictEqual((await post('/api/admin/setup', { token, password: 'karim-long-password-1' })).status, 200);
  const ops = (await (await post('/api/admin/login', { username: 'karimops', password: 'karim-long-password-1' })).json()).token;
  assert.strictEqual((await admin(ops, 'GET', `/api/admin/wallets/${CUSTOMER.phone}`)).status, 403);
  const list = await (await admin(ops, 'GET', '/api/admin/customers')).json();
  assert.ok(!JSON.stringify(list).includes('"wallet"'), 'no wallet in Customer accounts');
  const own = await (await admin(owner, 'GET', '/api/admin/customers')).json();
  assert.ok(JSON.stringify(own).includes('"wallet"'), 'Management still sees it');
});

// #57 (owner's decision, 29 Nov 2026): someone who signs up with another person's mobile number sees none of that
// person's credit (no balance, no order numbers) and none comes off at checkout, until the number is confirmed by a code.
test('an account whose mobile is not confirmed sees no credit and none comes off at checkout', async () => {
  const phone = '01177778888';
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/wallets/${phone}`, { amount: 120, note: 'overpaid' })).status, 200);
  const su = await post('/api/account/signup', { name: 'Stranger', phone, password: 'a-long-password-3' });
  assert.strictEqual(su.status, 201, await su.clone().text());
  const cookie = su.headers.get('set-cookie').split(';')[0];
  const w = await (await fetch(`${base}/api/account/wallet`, { headers: { cookie } })).json();
  assert.deepStrictEqual(w, { balance: 0, entries: [] });
  const c = await (await post('/api/designs', { productId: 'bizcards', color: 'gloss', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'X' }] } } } })).json();
  for (const name of c.files) {
    const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
    await fetch(`${base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1110, 698) : await png(60, 40) });
  }
  const d = await (await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } })).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] }, { cookie })).json();
  assert.ok(!(q.credit > 0), 'no credit taken off');
  // The shop still has it.
  assert.strictEqual((await (await admin(owner, 'GET', `/api/admin/wallets/${phone}`)).json()).balance, 120);
});

// #98 (UI/UX test, 30 Nov 2026): the confirmed mark belongs to the number the code went to.
test('a confirmed account that changes its mobile is unconfirmed again: it never sees the other number\'s credit', async () => {
  const mine = '01133330001';
  const other = '01133330002';
  const su = await post('/api/account/signup', { name: 'Hoda', phone: mine, password: 'a-long-password-4' });
  assert.strictEqual(su.status, 201, await su.clone().text());
  const cookie = su.headers.get('set-cookie').split(';')[0];
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/wallets/${mine}`, { amount: 30, note: 'hers' })).status, 200);
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/wallets/${other}`, { amount: 500, note: 'someone else' })).status, 200);
  confirmPhone(mine);
  const wallet = async () => (await fetch(`${base}/api/account/wallet`, { headers: { cookie } })).json();
  assert.strictEqual((await wallet()).balance, 30);
  // The other person's mobile typed in «البيانات والعنوان»: saved, and nothing about credit until it gets its own code.
  const put = await fetch(`${base}/api/account`, { method: 'PUT', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ name: 'Hoda', phone: other }) });
  assert.strictEqual(put.status, 200, await put.clone().text());
  assert.deepStrictEqual(await wallet(), { balance: 0, entries: [] });
  // Back to her own number: confirmed for it, so hers shows again.
  assert.strictEqual((await fetch(`${base}/api/account`, { method: 'PUT', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ name: 'Hoda', phone: mine }) })).status, 200);
  assert.strictEqual((await wallet()).balance, 30);
  // The dashboard says which accounts nobody confirmed.
  const list = (await (await admin(owner, 'GET', `/api/admin/customers?q=${other}`)).json()).customers;
  assert.ok(list.every((c) => c.phoneConfirmed === false || c.phone !== other));
  const hers = (await (await admin(owner, 'GET', `/api/admin/customers?q=${mine}`)).json()).customers.find((c) => c.phone === mine);
  assert.strictEqual(hers.phoneConfirmed, true);
});

test('credit used on an order goes back to the wallet it came from, not to the delivery mobile; the entry names the order', async () => {
  const mine = '01133330011';
  const delivery = '01277700011';
  const su = await post('/api/account/signup', { name: 'Karim', phone: mine, password: 'a-long-password-5' });
  const cookie = su.headers.get('set-cookie').split(';')[0];
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/wallets/${mine}`, { amount: 5000, note: 'test' })).status, 200);
  confirmPhone(mine);
  const c = await (await post('/api/designs', { productId: 'bizcards', color: 'gloss', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'K' }] } } } })).json();
  for (const name of c.files) {
    const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
    await fetch(`${base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1110, 698) : await png(60, 40) });
  }
  const d = await (await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } })).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] }, { cookie })).json();
  // Delivered to someone else's mobile.
  const o = await (await post('/api/orders', { customer: { ...CUSTOMER, phone: delivery }, designIds: [d.id], expectedTotal: q.total, payWith: 'transfer' }, { cookie })).json();
  assert.strictEqual(o.payment.status, 'paid', JSON.stringify(o.payment));
  const of = async (phone) => (await admin(owner, 'GET', `/api/admin/wallets/${phone}`)).json();
  const spent = await of(mine);
  assert.strictEqual(spent.balance, Math.round((5000 - q.total) * 100) / 100);
  assert.strictEqual(spent.entries.at(-1).why, 'spent');
  assert.strictEqual(spent.entries.at(-1).orderNo, o.number, 'the entry names the order');
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/orders/${o.id}/cancel`, { reason: 'test' })).status, 200);
  assert.strictEqual((await of(mine)).balance, 5000, 'back in the account\'s own wallet');
  assert.strictEqual((await of(delivery)).balance, 0, 'nothing moved to the delivery mobile');
  // Brought back: taken from the same wallet again.
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/orders/${o.id}/uncancel`, {})).status, 200);
  assert.strictEqual((await of(mine)).balance, spent.balance);
});

// QA #95: the payment hold ending cancels the order by itself; its gifts from stock go back, as with a cancel by hand.
test('an unpaid order that cancels itself gives its gift extras back to stock; bringing it back takes them again', async () => {
  const m = await (await admin(owner, 'POST', '/api/admin/materials', { name: 'Keychain gift', unit: 'piece', kind: 'blank', suppliers: [], gift: true })).json();
  const stockOf = async () => (await (await admin(owner, 'GET', '/api/admin/materials')).json()).materials.find((x) => x.id === m.id).stock;
  const start = await stockOf();
  const o = await order();
  const g = await admin(owner, 'POST', `/api/admin/orders/${o.id}/gifts`, { kind: 'extra', materialId: m.id, qty: 3, surprise: false });
  assert.strictEqual(g.status, 201, await g.clone().text());
  assert.strictEqual(await stockOf(), start - 3);
  // The hold ends.
  const dbFile = path.join(dataDir, 'db.json');
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  db.orders.find((x) => x.id === o.id).payment.dueAt = new Date(Date.now() - 60e3).toISOString();
  fs.writeFileSync(dbFile, JSON.stringify(db));
  const after = await orderNow(o);
  assert.ok(after.cancelled, JSON.stringify(after.payment));
  assert.strictEqual(await stockOf(), start, 'the three gifts are back in stock');
});
