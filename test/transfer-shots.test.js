'use strict';

// Customers' transfer screenshots read in the background (#103, 3c; Management's yes, 30 Nov): what the team sees in
// the order's payment box, the warnings, the same picture read once, nothing ever confirmed by the reading, and
// nothing of it shown to the customer or to people who don't see amounts. A local stand-in answers for the Claude API:
// no real call is ever made.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const sharp = require('sharp');

let mock;
let answerNow = null;
let failNow = false;
let calls = 0;
let server;
let base;
let dataDir;
let owner;
let ops;
const CUSTOMER = { name: 'Mona Ali', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' };
const send = (method, url, body, headers = {}) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
const as = (t) => ({ Authorization: `Bearer ${t}` });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
const shot = (bg) => sharp({ create: { width: 600, height: 1200, channels: 3, background: bg } }).jpeg().toBuffer();
const answer = (over = {}) => ({ amount: '٤٢٥ ج.م.', currency: 'EGP', date: '30/11/2026', time: '8:12 PM', reference: '123456789', to: '01012345678', toName: null, from: '01199998888', fromName: 'Mona', app: 'InstaPay', status: 'success', problems: [], sure: 'high', ...over });

test.before(async () => {
  mock = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      calls += 1;
      if (failNow) {
        res.writeHead(401, { 'content-type': 'application/json' });
        return res.end(JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }));
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: JSON.stringify(answerNow || answer()) }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10 } }));
    });
  });
  await new Promise((r) => mock.listen(0, r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${mock.address().port}`;
  process.env.ANTHROPIC_API_KEY = 'test-key';
  const { createApp } = require('../src/app');
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-shots-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, captcha: null, payChoice: true, limits: { designs: [{ max: 1e6, ms: 1000 }], orders: [{ max: 1e6, ms: 1000 }] } });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await (await send('POST', '/api/admin/login', { password: 'secret' })).json()).token;
  assert.strictEqual((await send('PUT', '/api/admin/pay-settings', { wallet: '01012345678', instapay: 'shop@instapay', holdHours: 48 }, as(owner))).status, 200);
  const made = await (await send('POST', '/api/admin/staff', { name: 'Omar', username: 'omar', roles: ['operations'] }, as(owner))).json();
  await send('POST', '/api/admin/setup', { token: new URL(made.setupLink, base).searchParams.get('setup'), password: 'omar-long-password' });
  ops = (await (await send('POST', '/api/admin/login', { username: 'omar', password: 'omar-long-password' })).json()).token;
});
test.after(() => {
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_BASE_URL;
  if (server.closeAllConnections) server.closeAllConnections();
  server.close();
  mock.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

async function order() {
  const d = await (await send('POST', '/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const name of d.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52);
    await fetch(`${base}/api/designs/${d.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': d.uploadToken }, body });
  }
  await fetch(`${base}/api/designs/${d.id}/complete`, { method: 'POST', headers: { 'x-upload-token': d.uploadToken } });
  const q = await (await send('POST', '/api/cart/quote', { designIds: [d.id] })).json();
  const proof = (await (await fetch(`${base}/api/designs/${d.id}/proof`)).json()).proofHash;
  const o = await send('POST', '/api/orders', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof } }, payWith: 'instapay' });
  const why = await o.clone().text(); assert.strictEqual(o.status, 201, why);
  return o.json();
}
const upload = async (o, jpg) => fetch(`${base}/api/orders/${o.id}/proof`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg', 'x-order-key': o.key }, body: jpg });
const adminOrder = async (o, token = owner) => (await (await send('GET', '/api/admin/orders', undefined, as(token))).json()).orders.find((x) => x.id === o.id);
async function readOf(o, n) {
  for (let i = 0; i < 100; i++) {
    const a = await adminOrder(o);
    const p = (a.payment.proofs || []).find((x) => x.n === n);
    if (p && p.shotRead) return p.shotRead;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('never read');
}

test('a screenshot is read for the team: what it says, the warnings, and the reading never confirms anything', async () => {
  const o = await order();
  const due = Number(o.payment.amount);
  assert.ok(due > 0 && o.payment.status === 'awaiting', JSON.stringify(o.payment));
  // The amount in the picture is less than what is due, to a number that isn't ours, with the reference.
  answerNow = answer({ amount: String(due - 25), to: '01055550000' });
  calls = 0;
  const up = await upload(o, await shot('#eeeeee'));
  assert.strictEqual(up.status, 200, await up.clone().text());
  const customer = await up.json();
  assert.ok(!JSON.stringify(customer).includes('shotRead'), 'nothing of the reading on the customer\'s side');
  const r = await readOf(o, 1);
  assert.strictEqual(calls, 1);
  assert.strictEqual(r.amount, due - 25);
  assert.strictEqual(r.reference, '123456789');
  const kinds = r.warnings.map((w) => w.kind);
  assert.ok(kinds.includes('amountDiffers'), kinds);
  assert.ok(kinds.includes('notOurNumber'), kinds);
  assert.match(r.lines.ar[0], /المكتوب في الصورة/);
  assert.ok(r.lines.ar.some((l) => /مش لرقمنا/.test(l)), r.lines.ar);
  assert.ok(r.lines.en.length === r.lines.ar.length);
  // Nothing was confirmed: the order still waits for the team to check and record the money.
  const a = await adminOrder(o);
  assert.strictEqual(a.payment.status, 'checking');
  assert.deepStrictEqual(a.payment.received, []);
  // People who don't see amounts don't see the reading either.
  const forOps = await adminOrder(o, ops);
  if (forOps && forOps.payment) for (const p of forOps.payment.proofs || []) assert.strictEqual(p.shotRead, undefined);

  // The same picture on another order: read once (no second paid read), and said as used before.
  const o2 = await order();
  answerNow = answer({ amount: String(Number(o2.payment.amount)) });
  calls = 0;
  assert.strictEqual((await upload(o2, await shot('#eeeeee'))).status, 200);
  const r2 = await readOf(o2, 1);
  assert.strictEqual(calls, 0, 'the same picture is read once');
  const used = r2.warnings.find((w) => w.kind === 'usedBefore');
  assert.ok(used && used.orderNumber === o.number, JSON.stringify(r2.warnings));
  assert.ok(r2.lines.ar.some((l) => l.includes('اتبعت قبل كده')), r2.lines.ar);

  // A different picture with the same reference: also said.
  const o3 = await order();
  answerNow = answer({ amount: String(Number(o3.payment.amount)) });
  assert.strictEqual((await upload(o3, await shot('#dddddd'))).status, 200);
  const r3 = await readOf(o3, 1);
  assert.ok(r3.warnings.some((w) => w.kind === 'usedBefore' && w.by === 'reference'), JSON.stringify(r3.warnings));
});

test('the reader not answering: the screenshot is kept and says it wasn\'t read; the team checks it as before', async () => {
  const o = await order();
  // (The key refused: the client is made once, so the stand-in itself answers 401.)
  failNow = true;
  try {
    assert.strictEqual((await upload(o, await shot('#cccccc'))).status, 200);
    const r = await readOf(o, 1);
    assert.strictEqual(r.error, 'key', JSON.stringify(r));
    assert.strictEqual((await adminOrder(o)).payment.status, 'checking');
  } finally {
    failNow = false;
  }
});

test('the payment box shows the reading, with «استخدم المبلغ ده» filling the box only; the privacy page says so', () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
  const js = read('js/admin.js');
  assert.match(js, /function shotReads\(o, may\)/);
  assert.match(js, /data-dpay-use="\$\{id\}" data-amount=/);
  // The button only fills the box and tells it (the hint and the record button follow): nothing is sent.
  const use = js.slice(js.indexOf("const use = e.target.closest('[data-dpay-use]')"), js.indexOf("const rec = e.target.closest('[data-dpay-record]')"));
  assert.match(use, /box\.value = use\.dataset\.amount;/);
  assert.doesNotMatch(use, /adminApi|fetch\(/);
  const i18n = read('js/i18n.js');
  assert.match(i18n, /صور التحويل بتتقري تلقائيًا \(عن طريق Claude من شركة Anthropic\) عشان نأكد الدفع أسرع/);
  assert.match(i18n, /Transfer screenshots are read automatically \(by Claude, from Anthropic\) so we can confirm your payment faster/);
  assert.match(i18n, /'dpay\.read\.use': \['Use this amount', 'استخدم المبلغ ده'\]/);
});
