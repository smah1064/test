'use strict';

// A job split between printers and workshops (Management's design and answers, 30 Nov 2026): the quantity split any
// way into parts, steps done in order with the pieces back to us and checked between two steps, each part of each step
// its own job (trip, agreed day, sample, cost) on «عند المطابع والورش»; the item finished when every job is checked.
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
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-plan-jobs-'));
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

test('the pure helpers: a split adds up exactly, steps are known methods on the item\'s sides, the order of steps', () => {
  const item = { sides: [{ id: 'front' }, { id: 'back' }], quantities: [{ size: { id: 'M' }, qty: 2 }, { size: { id: 'L' }, qty: 3 }] };
  const ok = { parts: [{ lines: [{ key: 0, qty: 2 }, { key: 1, qty: 1 }] }, { lines: [{ key: 1, qty: 2 }] }], steps: [{ process: 'dtf', sides: ['back'] }, { process: 'embroidery', sides: ['front'] }] };
  const plan = plans.cleanPlan(item, ok, 5);
  assert.deepStrictEqual(plan.jobs.map((j) => j.id), ['s1:A', 's1:B', 's2:A', 's2:B']);
  assert.deepStrictEqual(plan.parts.map((p) => plans.partPieces(item, plan, p.id, 5)), [3, 2]);
  const code = (body) => { try { plans.cleanPlan(item, body, 5); return 'ok'; } catch (e) { return e.code; } };
  assert.strictEqual(code({ ...ok, parts: [{ lines: [{ key: 0, qty: 2 }, { key: 1, qty: 1 }] }] }), 'planSplit', 'two L missing');
  assert.strictEqual(code({ ...ok, parts: [...ok.parts, { lines: [{ key: 0, qty: 0 }] }] }), 'planPartEmpty');
  assert.strictEqual(code({ ...ok, parts: [{ lines: [{ key: 0, qty: 1.5 }, { key: 1, qty: 3 }] }, { lines: [{ key: 0, qty: 0.5 }] }] }), 'planParts');
  assert.strictEqual(code({ ...ok, steps: [{ process: 'magic', sides: ['front'] }] }), 'planSteps');
  assert.strictEqual(code({ ...ok, steps: [{ process: 'dtf', sides: ['sleeve'] }] }), 'planSteps');
  // A single-size job split by plain numbers: 200 → 120 + 80.
  const plain = { sides: [{ id: 'front' }], quantities: [{ size: { id: 'M' }, qty: 200 }] };
  assert.deepStrictEqual(plans.cleanPlan(plain, { parts: [{ lines: [{ key: 0, qty: 120 }] }, { lines: [{ key: 0, qty: 80 }] }], steps: [{ process: 'dtf', sides: ['front'] }] }, 200).parts.map((p) => p.lines[0].qty), [120, 80]);
  // Steps in order: the second only once the first of the same part is done.
  assert.deepStrictEqual(plan.jobs.map((j) => plans.canSend(plan, j)), [true, true, false, false]);
  plan.jobs[0].done = true;
  assert.deepStrictEqual(plan.jobs.map((j) => plans.canSend(plan, j)), [false, true, true, false]);
  assert.strictEqual(plans.allDone(plan), false);
  // Suggested: an embroidered item with a printed side too: the print first, then the embroidery.
  const emb = { method: 'embroidery', process: 'embroidery', sides: [{ id: 'front', process: 'embroidery' }, { id: 'back', process: 'dtf' }], quantities: [{ size: { id: 'M' }, qty: 4 }] };
  assert.deepStrictEqual(plans.suggest(emb, 4).steps, [{ process: 'dtf', sides: ['back'] }, { process: 'embroidery', sides: ['front'] }]);
  assert.strictEqual(plans.suggest({ process: 'dtf', sides: [{ id: 'front' }] }, 1).steps.length, 1);
  assert.strictEqual(plans.partName('B', 'ar'), 'ب');
});

test('a T-shirt split in two parts and two steps: sent job by job, steps in order, checked, finished at the end', async () => {
  const nour = (await admin('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
  const amal = (await admin('/api/admin/houses', 'POST', { name: 'ورشة الأمل', whatsapp: '01112223355' })).json;
  assert.strictEqual((await admin(`/api/admin/houses/${nour.id}/prices`, 'PUT', { prices: [{ productId: 'tshirt', sizeId: null, first: 40 }] })).status, 200);
  // The workshop's own price for embroidery, beside its price for any method (Management: prices per step).
  assert.strictEqual((await admin(`/api/admin/houses/${amal.id}/prices`, 'PUT', { prices: [{ productId: 'tshirt', sizeId: null, first: 30 }, { productId: 'tshirt', sizeId: null, process: 'embroidery', first: 55 }] })).status, 200);
  const order = await shirtOrder();
  const itemId = order.items[0].id;
  const url = (p, job) => `/api/admin/items/${itemId}/${p}${job ? `?job=${encodeURIComponent(job)}` : ''}`;
  const view = async () => (await admin('/api/admin/orders')).json.orders.find((o) => o.id === order.id).items[0];

  // Not planned yet: a suggestion (one step, one part, the whole quantity).
  let it = await view();
  assert.strictEqual(it.plan, null);
  assert.deepStrictEqual(it.planSuggest.parts, [{ lines: [{ key: 0, qty: 2 }, { key: 1, qty: 3 }] }]);

  // Refusals, then the plan: part A = 2 M + 1 L, part B = 2 L; DTF on the back, then embroidery on the chest.
  assert.strictEqual((await admin(url('plan'), 'PUT', { parts: [{ lines: [{ key: 0, qty: 2 }, { key: 1, qty: 2 }] }], steps: [{ process: 'dtf', sides: ['back'] }] })).json.code, 'planSplit');
  const body = { parts: [{ lines: [{ key: 0, qty: 2 }, { key: 1, qty: 1 }] }, { lines: [{ key: 0, qty: 0 }, { key: 1, qty: 2 }] }], steps: [{ process: 'dtf', sides: ['back'] }, { process: 'embroidery', sides: ['front'] }] };
  let r = await admin(url('plan'), 'PUT', body);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(r.json.plan.jobs.map((j) => [j.id, j.canSend]), [['s1:A', true], ['s1:B', true], ['s2:A', false], ['s2:B', false]]);
  assert.deepStrictEqual(r.json.plan.parts.map((p) => p.pieces), [3, 2]);
  assert.strictEqual(r.json.plan.steps[1].name.ar, 'تطريز');

  // Sending: a job is named; a later step waits for the one before.
  const send = (jobId, houseId, extra = {}) => admin(url('send'), 'POST', { houseId, channel: 'whatsapp', formats: ['pdf'], due: day(3), jobId, ...extra });
  assert.strictEqual((await send(undefined, nour.id)).json.code, 'planJob');
  assert.strictEqual((await send('s2:A', amal.id)).json.code, 'planBefore');
  r = await send('s1:A', nour.id);
  assert.strictEqual(r.status, 200, r.text);
  const text = decodeURIComponent(new URL(r.json.whatsappUrl).searchParams.get('text'));
  assert.match(text, /المرحلة ١ من ٢: DTF \(نقل حراري\)، دفعة أ\./);
  assert.match(text, /أماكن الطباعة:\* الخلف /, 'the back only');
  assert.doesNotMatch(text, /الأمام/, 'not the front');
  assert.match(text, /أسود، M ×٢؛ أسود، L ×١/);
  assert.match(text, /\*الكمية:\* ٣/);
  // Its cost: part A only (3 pieces at 40), on its own job.
  const acc = (await admin(`/api/admin/parties/h-${nour.id}`)).json;
  assert.strictEqual(acc.jobs.length, 1);
  assert.strictEqual(acc.summary.balance, 120);
  // The plan can't be changed once something was sent.
  assert.strictEqual((await admin(url('plan'), 'PUT', body)).json.code, 'planStarted');

  // «عند المطابع والورش»: the job with its step and part.
  let list = (await admin('/api/admin/house-jobs')).json;
  assert.strictEqual(list.jobs.length, 1);
  assert.deepStrictEqual([list.jobs[0].jobId, list.jobs[0].pieces, list.jobs[0].stage.n, list.jobs[0].stage.of, list.jobs[0].stage.part], ['s1:A', 3, 1, 2, 'A']);
  assert.strictEqual(list.jobs[0].cost.amount, 120);

  // The job's steps by hand, back, and checked fine: part A's second step can go now.
  assert.strictEqual((await admin(url('house-step', 's1:A'), 'POST', { step: 'received' })).status, 200);
  assert.strictEqual((await admin(url('house-back', 's1:A'), 'POST', {})).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/jobs/s1:A/check`, 'POST', { ok: false })).json.code, 'redoReason');
  r = await admin(`/api/admin/items/${itemId}/jobs/s1:A/check`, 'POST', { ok: true });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(r.json.plan.jobs.map((j) => [j.id, j.done, j.canSend]), [['s1:A', true, false], ['s1:B', false, true], ['s2:A', false, true], ['s2:B', false, false]]);

  // Not finished until every job is checked.
  assert.strictEqual((await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' })).json.code, 'planNotDone');

  // Part B at the same printer, back with a problem: made again (sent again), then fine.
  assert.strictEqual((await send('s1:B', nour.id)).status, 200);
  await admin(url('house-back', 's1:B'), 'POST', {});
  r = await admin(`/api/admin/items/${itemId}/jobs/s1:B/check`, 'POST', { ok: false, reason: 'الطباعة باهتة' });
  assert.strictEqual(r.json.plan.jobs[1].canSend, true, 'to be sent again');
  assert.strictEqual(r.json.plan.jobs[1].redos[0].reason, 'الطباعة باهتة');
  assert.strictEqual((await send('s1:B', nour.id)).status, 200);
  await admin(url('house-back', 's1:B'), 'POST', {});
  await admin(`/api/admin/items/${itemId}/jobs/s1:B/check`, 'POST', { ok: true });

  // The embroidery step: the chest only, a sample on part B, both parts to the workshop.
  r = await send('s2:A', amal.id, { formats: ['pdf', 'preview-pdf'] });
  assert.strictEqual(r.status, 200, r.text);
  const t2 = decodeURIComponent(new URL(r.json.whatsappUrl).searchParams.get('text'));
  assert.match(t2, /المرحلة ٢ من ٢: تطريز، دفعة أ\. القطع جاية لكم معمولة من المرحلة اللي قبلها\./);
  assert.strictEqual((await send('s2:B', amal.id, { needsSample: true })).status, 200);
  list = (await admin('/api/admin/house-jobs')).json;
  assert.deepStrictEqual(list.jobs.map((j) => j.jobId).sort(), ['s2:A', 's2:B']);
  // Each part of the embroidery step at the embroidery price: 3 + 2 pieces at 55.
  assert.strictEqual((await admin(`/api/admin/parties/h-${amal.id}`)).json.summary.balance, 275);
  assert.strictEqual((await admin(url('house-back', 's2:B'), 'POST', {})).json.code, 'sampleFirst');
  assert.strictEqual((await admin(url('house-sample', 's2:B'), 'POST', await photo(), 'image/jpeg')).status, 200);
  assert.strictEqual((await admin(url('house-sample-check', 's2:B'), 'POST', { ok: true })).status, 200);
  const pic = await fetch(`${base}${url('house-sample/1', 's2:B')}`, { headers: { Authorization: `Bearer ${token}` } });
  assert.strictEqual(pic.status, 200);
  for (const j of ['s2:A', 's2:B']) {
    assert.strictEqual((await admin(url('house-back', j), 'POST', {})).status, 200, j);
    assert.strictEqual((await admin(`/api/admin/items/${itemId}/jobs/${j}/check`, 'POST', { ok: true })).status, 200, j);
  }
  it = await view();
  assert.strictEqual(it.plan.done, true);
  assert.strictEqual((await admin('/api/admin/house-jobs')).json.jobs.length, 0, 'nothing out any more');
  // Finished.
  r = await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' });
  assert.strictEqual(r.status, 200, r.text);
  // The printer's record counts each trip (three at Nour: part A, part B twice).
  const nourRec = (await admin('/api/admin/house-jobs')).json.houses.find((h) => h.id === nour.id);
  assert.strictEqual(nourRec.redosMonth, 1);
});

test('a job already sent as a whole is split only once it is back; a plan can be cleared before anything is sent', async () => {
  const h = (await admin('/api/admin/houses', 'POST', { name: 'Whole House', whatsapp: '01112223366' })).json;
  const order = await shirtOrder();
  const itemId = order.items[0].id;
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], due: day(2) })).status, 200);
  const one = { parts: [{ lines: [{ key: 0, qty: 2 }, { key: 1, qty: 3 }] }], steps: [{ process: 'dtf', sides: ['front'] }] };
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/plan`, 'PUT', one)).json.code, 'planHouse');
  const other = (await shirtOrder()).items[0].id;
  assert.strictEqual((await admin(`/api/admin/items/${other}/plan`, 'PUT', one)).status, 200);
  const cleared = await admin(`/api/admin/items/${other}/plan`, 'PUT', { clear: true });
  assert.strictEqual(cleared.json.plan, null);
  assert.ok(cleared.json.planSuggest);
});

// #120: an order cancelled while its work is out at a printer or workshop: the job stays on «عند المطابع والورش»,
// marked cancelled, its step and notes can still be kept, and «رجعت» takes it off; nothing else is changed on it.
test('a cancelled order\'s job out stays on the board, marked; it can be marked back, then it is gone', async () => {
  const qa = (await admin('/api/admin/houses', 'POST', { name: 'ورشة QA', whatsapp: '01112223366' })).json;
  const order = await shirtOrder();
  const itemId = order.items[0].id;
  const r = await admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: qa.id, channel: 'whatsapp', formats: ['pdf'], due: day(2) });
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual((await admin(`/api/admin/orders/${order.id}/cancel`, 'POST', { reason: 'العميل لغى' })).status, 200);
  let list = (await admin('/api/admin/house-jobs')).json.jobs.filter((j) => j.itemId === itemId);
  assert.strictEqual(list.length, 1, 'still on the board');
  assert.strictEqual(list[0].cancelled, true);
  // Its step and a note: kept. Its day: not (the order is cancelled).
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/house-step`, 'POST', { step: 'working' })).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/house-note`, 'POST', { text: 'اتصلنا بيهم يوقفوا' })).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/house-plan`, 'POST', { due: day(4) })).json.code, 'orderCancelled');
  // Collected: off the board.
  const back = await admin(`/api/admin/items/${itemId}/house-back`, 'POST', {});
  assert.strictEqual(back.status, 200, back.text);
  list = (await admin('/api/admin/house-jobs')).json.jobs.filter((j) => j.itemId === itemId);
  assert.strictEqual(list.length, 0);
});

test('#247: an embroidery-only T-shirt sent whole to a workshop is priced from its embroidery line (not left unpriced)', async () => {
  const ws = (await admin('/api/admin/houses', 'POST', { name: 'Embroidery Workshop 247', whatsapp: '01112223366' })).json;
  // Its embroidery line only (as QA's workshop had): 100 a piece.
  assert.strictEqual((await admin(`/api/admin/houses/${ws.id}/prices`, 'PUT', { prices: [{ productId: 'tshirt', sizeId: null, process: 'embroidery', first: 100 }] })).status, 200);
  const side = { editor: { objects: [{ type: 'i-text', text: 'hi' }] } };
  const r = await (await post('/api/designs', { productId: 'tshirt', color: 'white', size: 'M', method: 'embroidery', sides: { front: side } })).json();
  assert.ok(r.id, JSON.stringify(r));
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('.dst') ? Buffer.alloc(600) : name.includes('print') ? await art(3600, 4800) : await art(60, 72);
    assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body })).status, 204, name);
  }
  assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const o = await (await post('/api/orders', { customer: CUSTOMER, designIds: [r.id], expectedTotal: q.total })).json();
  const sent = await admin(`/api/admin/items/${o.items[0].id}/send`, 'POST', { houseId: ws.id, channel: 'whatsapp', formats: ['dst'], due: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }) });
  assert.strictEqual(sent.status, 200, sent.text || JSON.stringify(sent.json));
  const job = (await admin(`/api/admin/parties/h-${ws.id}`)).json.jobs.find((j) => j.itemId === o.items[0].id);
  assert.ok(job, 'a job charge for it');
  assert.deepStrictEqual([job.amount, job.priced], [100, true], 'one piece at the workshop\'s embroidery price');
});

test('#277 re-test: «اعملها تاني» on a delivered piece made in two steps names both makers and records who pays; made again free', async () => {
  const print = (await admin('/api/admin/houses', 'POST', { name: 'Print Two', whatsapp: '01112224401' })).json;
  const emb = (await admin('/api/admin/houses', 'POST', { name: 'Stitch Two', whatsapp: '01112224402' })).json;
  assert.strictEqual((await admin(`/api/admin/houses/${print.id}/prices`, 'PUT', { prices: [{ productId: 'tshirt', sizeId: null, first: 40 }] })).status, 200);
  assert.strictEqual((await admin(`/api/admin/houses/${emb.id}/prices`, 'PUT', { prices: [{ productId: 'tshirt', sizeId: null, process: 'embroidery', first: 55 }] })).status, 200);
  const order = await shirtOrder();
  const itemId = order.items[0].id;
  const url = (p, job) => `/api/admin/items/${itemId}/${p}${job ? `?job=${encodeURIComponent(job)}` : ''}`;
  assert.strictEqual((await admin(url('plan'), 'PUT', { parts: [{ lines: [{ key: 0, qty: 2 }, { key: 1, qty: 3 }] }], steps: [{ process: 'dtf', sides: ['back'] }, { process: 'embroidery', sides: ['front'] }] })).status, 200);
  const run = async () => {
    for (const [job, house] of [['s1:A', print.id], ['s2:A', emb.id]]) {
      const r = await admin(url('send'), 'POST', { houseId: house, channel: 'whatsapp', formats: ['pdf'], due: day(3), jobId: job });
      assert.strictEqual(r.status, 200, r.text);
      assert.strictEqual((await admin(url('house-back', job), 'POST', {})).status, 200, job);
      assert.strictEqual((await admin(`/api/admin/items/${itemId}/jobs/${job}/check`, 'POST', { ok: true })).status, 200, job);
    }
  };
  const balances = async () => [(await admin(`/api/admin/parties/h-${print.id}`)).json.summary.balance, (await admin(`/api/admin/parties/h-${emb.id}`)).json.summary.balance];
  await run();
  assert.strictEqual((await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' })).status, 200);
  const sh = await admin(`/api/admin/orders/${order.id}/shipment`, 'PATCH', { courier: 'Bosta', trackingNumber: 'T2', delivered: true });
  assert.strictEqual(sh.status, 200, sh.text);
  const before = await balances();
  assert.deepStrictEqual(before, [200, 275], '5 pieces at 40, then at 55');
  // «اعملها تاني», the makers pay (the default).
  // (#337: which pieces are made again: all 5 here, the whole item, as before.)
  const r = await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'queued', redoReason: 'وصلت مكسورة', redoPays: 'house', redoPieces: [{ key: 0, qty: 2 }, { key: 1, qty: 3 }] });
  assert.strictEqual(r.status, 200, r.text);
  const it = (await admin('/api/admin/orders')).json.orders.find((o) => o.id === order.id).items[0];
  assert.ok(it.redo, 'recorded');
  assert.deepStrictEqual([it.redo.pays, it.redo.plan, it.redo.houseName], ['house', true, 'Print Two + Stitch Two']);
  // Each job made again at its own maker, free.
  await run();
  assert.deepStrictEqual(await balances(), before, 'made again free at both');
});
