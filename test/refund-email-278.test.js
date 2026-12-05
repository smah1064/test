'use strict';

// #278 (Management, 4 Dec 2026, option C): the refund's confirm says the customer is emailed now (when an email will
// really go); the email's sending is kept on the refund; removing an emailed refund offers a correction email (ticked by
// default) that says what has really come back; unticked, nothing is sent; a refund never emailed: nothing offered.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
let server;
let mock;
let base;
let dataDir;
let token;
const mails = [];
let mailDelay = 0; // (the e-mail service's answer, slowed for the #278 re-test)
const ENV = ['BREVO_API_KEY', 'BREVO_API_URL', 'MAIL_FROM'];
test.before(async () => {
  mock = http.createServer((req, res) => { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => setTimeout(() => { mails.push(JSON.parse(b)); res.writeHead(201, { 'Content-Type': 'application/json' }); res.end('{"messageId":"m"}'); }, mailDelay)); });
  await new Promise((r) => mock.listen(0, r));
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-refund278-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
});
test.after(() => {
  for (const k of ENV) delete process.env[k];
  server.close();
  mock.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const emailOn = () => Object.assign(process.env, { BREVO_API_KEY: 'brevo-test', BREVO_API_URL: `http://127.0.0.1:${mock.address().port}/email`, MAIL_FROM: 'shop@example.com' });
const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const admin = (method, url, body) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) });
const adminOrder = async (id) => (await (await admin('GET', `/api/admin/orders?ids=${id}`)).json()).orders[0];
const until = async (fn) => { for (let i = 0; i < 100; i++) { if (await fn()) return; await new Promise((r) => setTimeout(r, 30)); } assert.fail('timed out'); };

async function placeOrder(email) {
  const c = await (await post('/api/designs', { productId: 'bizcards', color: 'gloss', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Mona' }] } } } })).json();
  for (const name of c.files) {
    const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1110, 698) : await png(60, 40);
    await fetch(`${base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: data });
  }
  const d = await (await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } })).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const o = await post('/api/orders', { customer: { name: 'منى', phone: '01012345678', governorate: 'cairo', city: 'نصر', address: '1 شارع', ...(email ? { email } : {}) }, designIds: [d.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test('an emailed refund: kept as emailed; removed with the tick, a correction says what really came back; without it, nothing', async () => {
  const order = await placeOrder('mona@example.com');
  assert.strictEqual((await adminOrder(order.id)).emailsCustomer, false, 'email off: the confirm says nothing');
  emailOn();
  assert.strictEqual((await adminOrder(order.id)).emailsCustomer, true);
  mails.length = 0;
  const big = await (await admin('POST', `/api/admin/orders/${order.id}/refunds`, { amount: 100 })).json();
  const small = await (await admin('POST', `/api/admin/orders/${order.id}/refunds`, { amount: 20 })).json();
  await until(async () => (await adminOrder(order.id)).refunds.every((r) => r.emailedAt));
  const [r100, r20] = [big.refunds[0], small.refunds[1]];
  assert.strictEqual(mails.length, 2);
  // Removed, ticked: one correction, with what is left refunded (20).
  mails.length = 0;
  assert.strictEqual((await admin('DELETE', `/api/admin/orders/${order.id}/refunds/${r100.id}?correct=1`)).status, 200);
  await until(() => mails.length === 1);
  assert.match(mails[0].subject, /تصحيح على استرجاع|correction about the refund/);
  assert.match(mails[0].textContent, /اتسجّل بالغلط|recorded by mistake/);
  assert.match(mails[0].textContent, /20/);
  // Removed, unticked: nothing sent.
  mails.length = 0;
  assert.strictEqual((await admin('DELETE', `/api/admin/orders/${order.id}/refunds/${r20.id}`)).status, 200);
  await new Promise((r) => setTimeout(r, 200));
  assert.strictEqual(mails.length, 0);
});

test('no email on the order: nothing said, nothing kept, no correction offered or sent', async () => {
  emailOn();
  const order = await placeOrder('');
  assert.strictEqual((await adminOrder(order.id)).emailsCustomer, false);
  mails.length = 0;
  const r = (await (await admin('POST', `/api/admin/orders/${order.id}/refunds`, { amount: 30 })).json()).refunds[0];
  await new Promise((res) => setTimeout(res, 200));
  assert.ok(!(await adminOrder(order.id)).refunds[0].emailedAt);
  assert.strictEqual((await admin('DELETE', `/api/admin/orders/${order.id}/refunds/${r.id}?correct=1`)).status, 200);
  await new Promise((res) => setTimeout(res, 200));
  assert.strictEqual(mails.length, 0, 'never emailed: no correction');
});

test('the dashboard: the confirm\'s email line, and the correction tick (on by default) only for an emailed refund', () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const admin = read('public/js/admin.js');
  assert.match(admin, /o && o\.emailsCustomer \? ` \$\{t\('ord\.refundEmailed'\)\}` : ''/);
  assert.match(admin, /fields: emailed \? \[\{ key: 'correct', label: t\('ord\.unrefundCorrect'\), type: 'check', value: true \}\] : \[\]/);
  assert.match(admin, /type="checkbox"\$\{f\.value === true \? ' checked' : ''\}/);
  assert.match(read('public/js/admin-problems.js'), /p\.emailsCustomer \? ` \$\{t\('ord\.refundEmailed'\)\}` : ''/);
  const i18n = read('public/js/i18n.js');
  assert.match(i18n, /'ord\.refundEmailed': \['The customer is emailed this amount now\.', 'هيوصل للعميل إيميل بالمبلغ دلوقتي\.'\]/);
  assert.match(i18n, /'ord\.unrefundCorrect': \['Email the customer a correction', 'ابعت للعميل إيميل تصحيح'\]/);
});

test('#278 re-test: removed seconds after it was recorded, while its e-mail is still going: the correction is offered and sent', async () => {
  const order = await placeOrder('mona@example.com');
  emailOn();
  mails.length = 0;
  mailDelay = 400;
  try {
    const r = (await (await admin('POST', `/api/admin/orders/${order.id}/refunds`, { amount: 10 })).json()).refunds.slice(-1)[0];
    // The dashboard re-reads the order at once: not e-mailed yet, but being e-mailed.
    const now = (await adminOrder(order.id)).refunds.find((x) => x.id === r.id);
    assert.ok(!now.emailedAt && now.emailing, 'being e-mailed');
    assert.strictEqual((await admin('DELETE', `/api/admin/orders/${order.id}/refunds/${r.id}?correct=1`)).status, 200);
    await until(() => mails.some((m) => /تصحيح على استرجاع|correction about the refund/.test(m.subject)));
    assert.ok(mails.some((m) => /تصحيح على استرجاع|correction about the refund/.test(m.subject)), 'the correction went too');
  } finally {
    mailDelay = 0;
  }
  // The removed refund keeps what happened: e-mailed, corrected, nothing left «being e-mailed».
  await until(async () => {
    const db = JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
    const gone = (db.orders.find((o) => o.id === order.id).refundsRemoved || []).slice(-1)[0];
    return gone && gone.emailedAt && !gone.emailing && gone.correction === true;
  });
});

test('#278 re-test: the dashboard offers the correction for a refund still being e-mailed', () => {
  const js = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'admin.js'), 'utf8');
  assert.match(js, /const emailed = Boolean\(r\.emailedAt \|\| r\.emailing\);/);
});
