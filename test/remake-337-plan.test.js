'use strict';

// #337 Part B (Management, 5 Dec 2026): «فيها مشكلة» at a check asks which pieces go back, in «عند المطابع والورش» and in a
// work plan's part. For a plan's job: the pieces are its part's lines (checked on the server, whatever the screen sent);
// they are kept on the job's redo; the next send, its charge and the hand-over slip cover those pieces only; a remake that is
// faulty again keeps to its own pieces; a fine check finishes the whole part. The charge preview (Management) prices that
// job's pieces at its own printer or workshop.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'شركة النيل', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
let token;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-remake337p-'));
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
async function admin(url, method = 'GET', body, lang = 'ar') {
  if (!token) token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'x-lang': lang }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
}
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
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
const houseWith = async (name, first) => {
  const h = (await admin('/api/admin/houses', 'POST', { name, whatsapp: `0111333${String(Math.floor(Math.random() * 9000) + 1000)}` })).json;
  assert.strictEqual((await admin(`/api/admin/houses/${h.id}/prices`, 'PUT', { prices: [{ productId: 'tshirt', sizeId: null, first }] })).status, 200);
  return h;
};

test('a plan\'s job: which of its part\'s pieces go back; only they are sent, charged and checked again', async () => {
  const nour = await houseWith('مطبعة النور 337', 40);
  const order = await shirtOrder();
  const itemId = order.items[0].id;
  const url = (p, job) => `/api/admin/items/${itemId}/${p}${job ? `?job=${encodeURIComponent(job)}` : ''}`;
  const check = (body, lang) => admin(`/api/admin/items/${itemId}/jobs/s1:A/check`, 'POST', body, lang);
  const send = () => admin(url('send'), 'POST', { houseId: nour.id, channel: 'whatsapp', formats: ['pdf'], due: day(3), jobId: 's1:A' });
  // Part A = 2 M + 1 L, part B = 2 L; one step, DTF on the back.
  let r = await admin(url('plan'), 'PUT', { parts: [{ lines: [{ key: 0, qty: 2 }, { key: 1, qty: 1 }] }, { lines: [{ key: 0, qty: 0 }, { key: 1, qty: 2 }] }], steps: [{ process: 'dtf', sides: ['back'] }] });
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual((await send()).status, 200);
  const bal = async () => (await admin(`/api/admin/parties/h-${nour.id}`)).json.summary.balance;
  assert.strictEqual(await bal(), 120, 'part A: 3 × 40');

  // «عند المطابع والورش»: the job's rows for «فيها مشكلة» are its part's lines, each up to the part's count.
  let job = (await admin('/api/admin/house-jobs')).json.jobs.find((j) => j.itemId === itemId);
  assert.deepStrictEqual(job.pieceLines.map((l) => [l.key, l.of, l.size && l.size.id]), [[0, 2, 'M'], [1, 1, 'L']]);
  assert.strictEqual(job.pieceRemade, undefined);
  assert.strictEqual(typeof job.blanksOurs, 'boolean');
  assert.strictEqual((await admin(url('house-back', 's1:A'), 'POST', {})).status, 200);

  // Checked on the server: a line outside the part's count, nothing chosen, a key that is no line → refused, nothing changed.
  r = await check({ ok: false, reason: 'الطباعة باهتة', redoPieces: [{ key: 1, qty: 2 }] });
  assert.strictEqual(r.status, 409);
  assert.strictEqual(r.json.code, 'remakePieces');
  assert.match(r.json.error, /«فيها مشكلة»/);
  r = await check({ ok: false, reason: 'faded', redoPieces: [{ key: 0, qty: 0 }], from: 'plan' }, 'en');
  assert.strictEqual(r.json.code, 'remakePieces');
  assert.match(r.json.error, /“Problem”/);
  assert.strictEqual((await check({ ok: false, reason: 'x', redoPieces: [{ key: 7, qty: 1 }] })).json.code, 'remakePieces');
  // (The reason and the rights come first, as before.)
  assert.strictEqual((await check({ ok: false, redoPieces: [{ key: 0, qty: 1 }] })).json.code, 'redoReason');

  // The charge preview (Management): 1 M at Nour's price.
  r = await admin(`/api/admin/items/${itemId}/remake-cost`, 'POST', { jobId: 's1:A', pieces: [{ key: 0, qty: 1 }] });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.count, r.json.amount, r.json.price, r.json.noPrice], [1, 40, 40, false]);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/remake-cost`, 'POST', { jobId: 's1:A', pieces: [{ key: 1, qty: 3 }] })).json.code, 'remakePieces');

  // 1 M of part A goes back, at our cost; a long Arabic reason fits (the route reads 8 kb now).
  const long = 'الطباعة باهتة في الضهر '.repeat(13).slice(0, 300);
  r = await check({ ok: false, reason: long, redoPays: 'us', redoPieces: [{ key: 0, qty: 1 }], from: 'plan' });
  assert.strictEqual(r.status, 200, r.text);
  let pj = r.json.plan.jobs.find((j) => j.id === 's1:A');
  const last = pj.redos[pj.redos.length - 1];
  assert.deepStrictEqual([last.pieces, last.src, last.pays], [[{ key: 0, qty: 1 }], 'check', 'us']);
  assert.deepStrictEqual([pj.redoPieces.count, pj.redoPieces.of, pj.redoPieces.pieces[0].size.id], [1, 3, 'M']);
  assert.strictEqual(pj.pieceLines, null, 'one piece made again: no pieces field at its check');
  assert.strictEqual(pj.canSend, true);
  // Part B is untouched.
  assert.strictEqual(r.json.plan.jobs.find((j) => j.id === 's1:B').redos, undefined);

  // The next send: the message lists 1 M only and says it is a remake; charged for that one piece (at our cost).
  r = await send();
  assert.strictEqual(r.status, 200, r.text);
  let text = decodeURIComponent(new URL(r.json.whatsappUrl).searchParams.get('text'));
  assert.match(text, /🔁 إعادة لشغلانة اتعملت قبل كده، مش طلب جديد\. القطع دي بس:/);
  assert.match(text, /M ×١/);
  assert.doesNotMatch(text, /L ×/);
  assert.match(text, /\*الكمية:\* ١/);
  assert.doesNotMatch(text, /على حسابكم/, 'at our cost: not free');
  assert.strictEqual(await bal(), 160, '120 + 1 × 40');
  job = (await admin('/api/admin/house-jobs')).json.jobs.find((j) => j.itemId === itemId);
  assert.strictEqual(job.pieces, 1);
  assert.strictEqual(job.pieceRemade, true);
  assert.ok(!job.pieceLines, 'one piece: no pieces field');

  // Back and faulty again, no pick sent (one piece): what came back goes again, now at the printer's cost: no charge.
  await admin(url('house-back', 's1:A'), 'POST', {});
  r = await check({ ok: false, reason: 'لسه باهتة', redoPays: 'house' });
  assert.strictEqual(r.status, 200, r.text);
  pj = r.json.plan.jobs.find((j) => j.id === 's1:A');
  assert.deepStrictEqual(pj.redos[pj.redos.length - 1].pieces, [{ key: 0, qty: 1 }]);
  r = await send();
  text = decodeURIComponent(new URL(r.json.whatsappUrl).searchParams.get('text'));
  assert.match(text, /على حسابكم زي ما اتفقنا/);
  assert.strictEqual(await bal(), 160, 'the same printer pays: no new charge');

  // Fine: the whole part is done.
  await admin(url('house-back', 's1:A'), 'POST', {});
  r = await check({ ok: true });
  assert.strictEqual(r.status, 200, r.text);
  pj = r.json.plan.jobs.find((j) => j.id === 's1:A');
  assert.deepStrictEqual([pj.done, pj.redoPieces], [true, null]);
});

test('a plan\'s job: every piece of the part chosen is the whole part, as before; an item with no plan takes its pick at «فيها مشكلة»', async () => {
  const h = await houseWith('مطبعة الشمس 337', 30);
  const order = await shirtOrder();
  const itemId = order.items[0].id;
  const url = (p, job) => `/api/admin/items/${itemId}/${p}${job ? `?job=${encodeURIComponent(job)}` : ''}`;
  let r = await admin(url('plan'), 'PUT', { parts: [{ lines: [{ key: 0, qty: 2 }, { key: 1, qty: 3 }] }], steps: [{ process: 'dtf', sides: ['back'] }] });
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual((await admin(url('send'), 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], due: day(3), jobId: 's1:A' })).status, 200);
  await admin(url('house-back', 's1:A'), 'POST', {});
  r = await admin(`/api/admin/items/${itemId}/jobs/s1:A/check`, 'POST', { ok: false, reason: 'كله باهت', redoPieces: [{ key: 0, qty: 2 }, { key: 1, qty: 3 }] });
  assert.strictEqual(r.status, 200, r.text);
  const pj = r.json.plan.jobs[0];
  assert.strictEqual(pj.redos[0].pieces, undefined, 'the whole part: no pick kept');
  assert.strictEqual(pj.redoPieces, null);
  assert.strictEqual(pj.pieceLines.length, 2);

  // No plan: «عند المطابع والورش» gives the item's lines, and the check takes a pick and who pays.
  const o2 = await shirtOrder();
  const id2 = o2.items[0].id;
  assert.strictEqual((await admin(`/api/admin/items/${id2}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], due: day(3) })).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${id2}/house-back`, 'POST', {})).status, 200);
  const job = (await admin('/api/admin/house-jobs')).json.jobs.find((j) => j.itemId === id2);
  assert.deepStrictEqual(job.pieceLines.map((l) => [l.key, l.of]), [[0, 2], [1, 3]]);
  r = await admin(`/api/admin/items/${id2}`, 'PATCH', { status: 'queued', redoReason: 'خرم في L', redoPays: 'house', redoPieces: [{ key: 1, qty: 1 }] });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(r.json.redo.pieces, [{ key: 1, qty: 1 }]);
  assert.strictEqual(r.json.redo.src, 'check');
});

test('#377: an item sent whole and made again by piece: the printers\' board counts the remade piece only, marked a remake', async () => {
  const h = await houseWith('مطبعة البورد 377', 30);
  const o = await shirtOrder();
  const id = o.items[0].id;
  assert.strictEqual((await admin(`/api/admin/items/${id}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], due: day(3) })).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${id}/house-back`, 'POST', {})).status, 200);
  let row = (await admin('/api/admin/house-jobs')).json.jobs.find((j) => j.itemId === id);
  assert.deepStrictEqual([row.pieces, row.remake], [5, undefined], 'the first making: the whole item');
  assert.strictEqual((await admin(`/api/admin/items/${id}`, 'PATCH', { status: 'queued', redoReason: 'خرم', redoPays: 'house', redoPieces: [{ key: 1, qty: 1 }] })).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${id}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], due: day(3) })).status, 200);
  row = (await admin('/api/admin/house-jobs')).json.jobs.find((j) => j.itemId === id);
  assert.deepStrictEqual([row.pieces, row.remake, row.quantities.map((l) => [l.size.id || l.size, l.qty])], [1, true, [['L', 1]]]);
});
