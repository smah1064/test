'use strict';

// #373 (Management, 6 Dec 2026): steps in a row at one printer or workshop go together and come back once: one send with
// each step's files, one day, one sample (the finished piece), one trip back, one check; each step priced on that send.
// Steps at different places keep the rule: back to us and checked between them.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const plans = require('../src/plans');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'شركة النيل', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
let token;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-plan-373-'));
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
async function admin(url, method = 'GET', body, type = 'application/json') {
  if (!token) token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const r = await fetch(base + url, { method, headers: { 'Content-Type': type, Authorization: `Bearer ${token}`, 'x-lang': 'ar' }, body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
}
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
const photo = () => sharp({ create: { width: 300, height: 200, channels: 3, background: '#336699' } }).jpeg().toBuffer();
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

/** A black T-shirt printed on the front and the back: 2 M and 3 L. */
async function shirtOrder() {
  const side = { editor: { objects: [{ type: 'i-text', text: 'hi' }] } };
  const r = await (await post('/api/designs', { productId: 'tshirt', color: 'black', size: 'M', quantities: [{ color: 'black', size: 'M', qty: 2 }, { color: 'black', size: 'L', qty: 3 }], sides: { front: side, back: side } })).json();
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await art(3600, 4800) : await art(60, 72);
    assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body })).status, 204);
  }
  assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [r.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test('pure: the next steps that may go with a job, and the job a step went with', () => {
  const item = { sides: [{ id: 'front' }, { id: 'back' }], quantities: [{ size: { id: 'M' }, qty: 4 }] };
  const plan = plans.cleanPlan(item, { parts: [{ lines: [{ key: 0, qty: 4 }] }], steps: [{ process: 'dtf', sides: ['back'] }, { process: 'embroidery', sides: ['front'] }, { process: 'press', sides: ['back'] }] }, 4);
  const j = (id) => plans.jobOf(plan, id);
  assert.deepStrictEqual(plans.nextSteps(plan, j('s1:A')).map((x) => x.id), ['s2:A', 's3:A']);
  assert.deepStrictEqual(plans.nextSteps(plan, j('s3:A')), []);
  // Steps 1 and 2 at X, step 3 at Y: X does 1 and 2; checked fine, step 3 may go.
  j('s1:A').house = { state: 'away', withJobs: ['s2:A'] };
  assert.strictEqual(plans.ridesWith(plan, j('s2:A')).id, 's1:A');
  assert.strictEqual(plans.ridesWith(plan, j('s3:A')), null);
  assert.strictEqual(plans.canSend(plan, j('s2:A')), false, 'not alone while it is out with step 1');
  j('s1:A').house = null; j('s1:A').done = true; j('s2:A').done = true;
  assert.strictEqual(plans.canSend(plan, j('s3:A')), true);
});

test('a T-shirt, print then embroidery both at «مطبعة النور»: one send, one row, one trip back, one check; each step priced', async () => {
  const nour = (await admin('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
  const amal = (await admin('/api/admin/houses', 'POST', { name: 'ورشة الأمل', whatsapp: '01112223355' })).json;
  assert.strictEqual((await admin(`/api/admin/houses/${nour.id}/prices`, 'PUT', { prices: [{ productId: 'tshirt', sizeId: null, first: 40 }, { productId: 'tshirt', sizeId: null, process: 'embroidery', first: 55 }] })).status, 200);
  assert.strictEqual((await admin(`/api/admin/houses/${amal.id}/prices`, 'PUT', { prices: [{ productId: 'tshirt', sizeId: null, process: 'embroidery', first: 60 }] })).status, 200);
  const order = await shirtOrder();
  const itemId = order.items[0].id;
  const url = (p, job) => `/api/admin/items/${itemId}/${p}${job ? `?job=${encodeURIComponent(job)}` : ''}`;
  const view = async () => (await admin('/api/admin/orders')).json.orders.find((o) => o.id === order.id).items[0];
  // Part A = 2 M + 1 L, part B = 2 L; DTF on the back, then embroidery on the chest.
  let r = await admin(url('plan'), 'PUT', { parts: [{ lines: [{ key: 0, qty: 2 }, { key: 1, qty: 1 }] }, { lines: [{ key: 0, qty: 0 }, { key: 1, qty: 2 }] }], steps: [{ process: 'dtf', sides: ['back'] }, { process: 'embroidery', sides: ['front'] }] });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(r.json.plan.jobs.map((j) => [j.id, j.nextSteps]), [['s1:A', ['s2:A']], ['s1:B', ['s2:B']], ['s2:A', []], ['s2:B', []]]);
  const send = (jobId, houseId, extra = {}) => admin(url('send'), 'POST', { houseId, channel: 'whatsapp', formats: ['pdf'], due: day(3), jobId, ...extra });

  // Refused: a step that isn't the next of its part, or one with no files.
  assert.strictEqual((await send('s1:A', nour.id, { with: [{ jobId: 's2:B', formats: ['pdf'] }] })).json.code, 'planWith');
  assert.strictEqual((await send('s1:A', nour.id, { with: [{ jobId: 's2:A', formats: [] }] })).json.code, 'houseNoFiles');
  assert.strictEqual((await admin(`/api/admin/parties/h-${nour.id}`)).json.jobs.length, 0, 'nothing charged by a refusal');

  // Part A: both steps in one WhatsApp, with each step's files, one day, one sample of the finished piece.
  r = await send('s1:A', nour.id, { needsSample: true, with: [{ jobId: 's2:A', formats: ['pdf', 'preview-pdf'] }] });
  assert.strictEqual(r.status, 200, r.text);
  const text = decodeURIComponent(new URL(r.json.whatsappUrl).searchParams.get('text'));
  assert.match(text, /المرحلتين ١ و٢ من ٢: DTF \(نقل حراري\) وبعدها تطريز، دفعة أ\. اعملوا المراحل دي ورا بعض عندكم، والقطع ترجع لنا مرة واحدة بعد آخر مرحلة\./);
  assert.match(text, /اعملوا قطعة واحدة بس بكل المراحل دي وابعتولنا صورتها خلصانة/);
  assert.match(text, /المرحلة ١ \(DTF \(نقل حراري\)\): /, 'step 1 files named');
  assert.match(text, /المرحلة ٢ \(تطريز\): /, 'step 2 files named');
  assert.strictEqual((text.match(/📅/g) || []).length, 1, 'one day');
  // Each step priced from the place's list on this send: 3 × 40 + 3 × 55.
  const acc = (await admin(`/api/admin/parties/h-${nour.id}`)).json;
  assert.strictEqual(acc.summary.balance, 285);
  // The plan: step 2 of part A went with step 1, and can't go alone.
  let it = await view();
  const job = (id) => it.plan.jobs.find((j) => j.id === id);
  assert.deepStrictEqual(job('s1:A').house.withJobs, ['s2:A']);
  assert.deepStrictEqual([job('s2:A').rides, job('s2:A').ridesHouse, job('s2:A').canSend], ['s1:A', 'مطبعة النور', false]);
  assert.strictEqual((await send('s2:A', amal.id)).json.code, 'planBefore');
  // «عند المطابع والورش»: one row for both steps, their cost together.
  let list = (await admin('/api/admin/house-jobs')).json;
  assert.strictEqual(list.jobs.length, 1);
  assert.deepStrictEqual(list.jobs[0].stage.with.map((x) => [x.n, x.process]), [[2, 'embroidery']]);
  assert.strictEqual(list.jobs[0].cost.amount, 285);

  // One sample, one trip back, a problem: both steps go back there together, at their cost (no new charge).
  assert.strictEqual((await admin(url('house-sample', 's1:A'), 'POST', await photo(), 'image/jpeg')).status, 200);
  assert.strictEqual((await admin(url('house-sample-check', 's1:A'), 'POST', { ok: true })).status, 200);
  assert.strictEqual((await admin(url('house-back', 's1:A'), 'POST', {})).status, 200);
  it = await view();
  assert.strictEqual(job('s2:A').ridesBack, true);
  r = await admin(`/api/admin/items/${itemId}/jobs/s1:A/check`, 'POST', { ok: false, reason: 'التطريز مايل' });
  assert.strictEqual(r.status, 200, r.text);
  it = r.json;
  assert.deepStrictEqual([job('s1:A').canSend, job('s1:A').trips.slice(-1)[0].withJobs], [true, ['s2:A']]);
  assert.deepStrictEqual([job('s2:A').done, job('s2:A').redos.length, job('s2:A').redos[0].with, job('s2:A').rides], [false, 1, 's1:A', undefined]);
  r = await send('s1:A', nour.id, { with: [{ jobId: 's2:A', formats: ['pdf'] }] });
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual((await admin(`/api/admin/parties/h-${nour.id}`)).json.summary.balance, 285, 'made again at their cost');
  assert.strictEqual((await admin(url('house-back', 's1:A'), 'POST', {})).status, 200);
  r = await admin(`/api/admin/items/${itemId}/jobs/s1:A/check`, 'POST', { ok: true });
  assert.strictEqual(r.status, 200, r.text);
  it = r.json;
  assert.deepStrictEqual([job('s1:A').done, job('s2:A').done, job('s2:A').trips.slice(-1)[0].with], [true, true, 's1:A']);

  // Part B: step 2 at another place, so step 1 comes back and is checked first, as today.
  assert.strictEqual((await send('s1:B', nour.id)).status, 200);
  assert.strictEqual((await send('s2:B', amal.id)).json.code, 'planBefore');
  await admin(url('house-back', 's1:B'), 'POST', {});
  await admin(`/api/admin/items/${itemId}/jobs/s1:B/check`, 'POST', { ok: true });
  r = await send('s2:B', amal.id);
  assert.strictEqual(r.status, 200, r.text);
  assert.match(decodeURIComponent(new URL(r.json.whatsappUrl).searchParams.get('text')), /المرحلة ٢ من ٢: تطريز، دفعة ب\./);
  await admin(url('house-back', 's2:B'), 'POST', {});
  await admin(`/api/admin/items/${itemId}/jobs/s2:B/check`, 'POST', { ok: true });
  it = await view();
  assert.strictEqual(it.plan.done, true);
  // The printer's record: one trip made again (not two), and the step done with another isn't a trip of its own.
  list = (await admin('/api/admin/house-jobs')).json;
  assert.strictEqual(list.houses.find((h) => h.id === nour.id).redosMonth, 1);
});

test('the English message: «Steps 1 and 2 of 2: …, then …», the sample of the finished piece', () => {
  const dispatch = require('../src/dispatch');
  const msg = dispatch.whatsappText({ house: { name: 'Print Co' }, order: { number: 'POD-1', items: [{}] }, item: { position: 1, productName: { en: 'T-shirt' }, sides: [], copies: 3, sample: true }, design: { sides: [] }, files: [], note: '', lang: 'en', expires: '', due: '2026-12-10', stage: { n: 1, of: 3, method: 'DTF', part: null, with: [{ n: 2, method: 'Embroidery' }, { n: 3, method: 'Press' }] } });
  assert.match(msg, /Steps 1, 2 and 3 of 3: DTF, then Embroidery, then Press\. Please do these steps one after the other at your place; the pieces come back to us once, after the last one\./);
  assert.match(msg, /make ONE piece through all these steps/);
});
