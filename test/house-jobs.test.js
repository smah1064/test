'use strict';

// «عند الموردين»: jobs at printing houses and workshops (Management's design and answers, 30 Nov 2026). The team moves
// each job by hand (sent → the house has it → working → ready → back with us); the day agreed with the house is typed
// when sending and goes in the message; a job marked «محتاج عينة» waits for a photo of its first piece, checked as fine,
// before it can be marked working, ready or back. The screen lists every job out, the late ones first, with each house's
// record; costs only for people who see amounts.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
const tokens = {};
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-house-jobs-'));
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
async function call(who, url, method = 'GET', body, type = 'application/json') {
  if (!tokens.owner) tokens.owner = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const r = await fetch(base + url, { method, headers: { 'Content-Type': type, Authorization: `Bearer ${tokens[who]}`, 'x-lang': 'ar' }, body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
}
const admin = (...a) => call('owner', ...a);
async function staff(role) {
  const made = (await admin('/api/admin/staff', 'POST', { name: role, username: role, roles: [role] })).json;
  await post('/api/admin/setup', { token: new URL(made.setupLink, base).searchParams.get('setup'), password: `${role}-long-password-1` });
  tokens[role] = (await (await post('/api/admin/login', { username: role, password: `${role}-long-password-1` })).json()).token;
}
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
const photo = (c) => sharp({ create: { width: 400, height: 300, channels: 3, background: c } }).jpeg().toBuffer();
async function mugOrder() {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of r.files) {
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52);
    assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data })).status, 204);
  }
  assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [r.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

test('a job sent with its agreed day and «محتاج عينة»: the steps, the sample check, notes, and the list', async () => {
  const h = (await admin('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
  assert.strictEqual((await admin(`/api/admin/houses/${h.id}/prices`, 'PUT', { prices: [{ productId: 'mug', sizeId: null, first: 85, extra: 45 }] })).status, 200);
  const order = await mugOrder();
  const itemId = order.items[0].id;
  const url = (p) => `/api/admin/items/${itemId}/${p}`;

  // A day that isn't one: refused, nothing sent.
  assert.strictEqual((await admin(url('send'), 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], due: '2026-02-30' })).json.error, 'اختار اليوم اللي المطبعة أو الورشة اتفقت إن الشغلانة تبقى جاهزة فيه.');
  const due = day(3);
  const sent = await admin(url('send'), 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], due, needsSample: true });
  assert.strictEqual(sent.status, 200, sent.text);
  // The message says the day and asks for the sample first.
  const text = decodeURIComponent(new URL(sent.json.whatsappUrl).searchParams.get('text'));
  assert.match(text, /مطلوب تبقى جاهزة يوم: /);
  assert.match(text, /عينة الأول/);
  let house = sent.json.item.house;
  assert.strictEqual(house.step, 'sent');
  assert.strictEqual(house.due, due);
  assert.strictEqual(house.needsSample, true);
  assert.deepStrictEqual(house.log.map((l) => l.kind), ['sent']);

  // The house has it: fine. Working, ready or back: not before the sample is checked.
  assert.strictEqual((await admin(url('house-step'), 'POST', { step: 'nope' })).status, 400);
  assert.strictEqual((await admin(url('house-step'), 'POST', { step: 'received' })).json.house.step, 'received');
  for (const step of ['working', 'ready']) assert.strictEqual((await admin(url('house-step'), 'POST', { step })).status, 409, step);
  assert.strictEqual((await admin(url('house-back'), 'POST', {})).status, 409);
  assert.match((await admin(url('house-back'), 'POST', {})).json.error, /محتاجة عينة/);

  // Checking with no photo: refused. A photo, then "a problem" (with why): still waiting.
  assert.strictEqual((await admin(url('house-sample-check'), 'POST', { ok: true })).status, 409);
  let r = await admin(url('house-sample'), 'POST', await photo('#336699'), 'image/jpeg');
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(r.json.house.samples.map((x) => x.n), [1]);
  assert.strictEqual((await admin(url('house-sample-check'), 'POST', { ok: false })).status, 400, 'why, for the house');
  r = await admin(url('house-sample-check'), 'POST', { ok: false, note: 'اللون باهت' });
  assert.strictEqual(r.json.house.sample.ok, false);
  assert.strictEqual((await admin(url('house-step'), 'POST', { step: 'working' })).status, 409);
  // A new photo is checked again; fine this time: the rest can be made.
  r = await admin(url('house-sample'), 'POST', await photo('#336600'), 'image/jpeg');
  assert.strictEqual(r.json.house.sample, null);
  r = await admin(url('house-sample-check'), 'POST', { ok: true });
  assert.deepStrictEqual([r.json.house.sample.ok, r.json.house.sample.n], [true, 2]);
  const pic = await fetch(`${base}${url('house-sample/2')}`, { headers: { Authorization: `Bearer ${tokens.owner}` } });
  assert.strictEqual(pic.status, 200);
  assert.strictEqual(pic.headers.get('content-type'), 'image/jpeg');
  assert.strictEqual((await fetch(`${base}${url('house-sample/2')}`)).status, 401);
  assert.strictEqual((await admin(url('house-step'), 'POST', { step: 'working' })).json.house.step, 'working');

  // A note, and the agreed day moved (to yesterday: now late, first in the list).
  assert.strictEqual((await admin(url('house-note'), 'POST', { text: '  ' })).status, 400);
  assert.strictEqual((await admin(url('house-note'), 'POST', { text: 'الفيلم خلص، باقي الكبس' })).status, 200);
  r = await admin(url('house-plan'), 'POST', { due: day(-1) });
  assert.strictEqual(r.json.house.due, day(-1));
  const log = r.json.house.log;
  assert.deepStrictEqual(log.map((l) => l.kind), ['sent', 'step', 'samplePhoto', 'sampleBad', 'samplePhoto', 'sampleOk', 'step', 'note', 'due']);
  assert.strictEqual(log.find((l) => l.kind === 'due').was, due);
  assert.strictEqual(log.find((l) => l.kind === 'note').text, 'الفيلم خلص، باقي الكبس');
  assert.ok(log.every((l) => l.at && l.by));

  const other = await mugOrder();
  assert.strictEqual((await admin(`/api/admin/items/${other.items[0].id}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], due: day(5) })).status, 200);

  let list = (await admin('/api/admin/house-jobs')).json;
  assert.strictEqual(list.jobs.length, 2);
  assert.strictEqual(list.jobs[0].itemId, itemId, 'the late one first');
  assert.strictEqual(list.jobs[0].late, 1);
  assert.strictEqual(list.jobs[1].late, 0);
  assert.strictEqual(list.jobs[0].orderNumber, order.number);
  assert.strictEqual(list.jobs[0].customer, CUSTOMER.name);
  assert.strictEqual(list.jobs[0].pieces, 1);
  assert.deepStrictEqual(list.jobs[0].cost, { amount: 85, priced: true });
  const nour = list.houses.find((x) => x.id === h.id);
  assert.strictEqual(nour.out, 2);
  assert.strictEqual(nour.owed, 170);
  assert.strictEqual(nour.sentMonth, 2);
  assert.strictEqual(nour.onTime, null, 'nothing finished yet');
  // Today says it too.
  assert.strictEqual((await admin('/api/admin/today')).json.counts.houseLate, 1);

  // Ready (late): the house's record counts it as not on time. Back with us; checked fine: off the list.
  assert.strictEqual((await admin(url('house-step'), 'POST', { step: 'ready' })).json.house.step, 'ready');
  list = (await admin('/api/admin/house-jobs')).json;
  assert.strictEqual(list.jobs.find((j) => j.itemId === itemId).late, 0, 'ready: waiting for us, not for the house');
  assert.strictEqual(list.houses.find((x) => x.id === h.id).onTime, 0);
  r = await admin(url('house-back'), 'POST', {});
  assert.strictEqual(r.json.house.step, 'back');
  assert.strictEqual((await admin(url('house-note'), 'POST', { text: 'وصلت سليمة' })).status, 200, 'a note while it waits for its check');
  assert.strictEqual((await admin(url('house-step'), 'POST', { step: 'working' })).status, 409, 'back: no more steps');
  assert.strictEqual((await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' })).status, 200);
  list = (await admin('/api/admin/house-jobs')).json;
  assert.deepStrictEqual(list.jobs.map((j) => j.itemId), [other.items[0].id]);
  assert.strictEqual(list.houses.find((x) => x.id === h.id).onTime, 0);
  assert.ok(list.houses.find((x) => x.id === h.id).avgDays >= 0);
});

test('who sees what: the work team without amounts, Finance reads with them, the catalogue team not at all', async () => {
  await staff('operations');
  await staff('finance');
  await staff('catalogue');
  const ops = (await call('operations', '/api/admin/house-jobs')).json;
  assert.ok(ops.jobs.length >= 1);
  for (const j of ops.jobs) assert.strictEqual(j.cost, undefined);
  for (const x of ops.houses) assert.strictEqual(x.owed, undefined);
  const fin = (await call('finance', '/api/admin/house-jobs')).json;
  assert.ok(fin.jobs.every((j) => j.cost));
  assert.ok(fin.houses.every((x) => typeof x.owed === 'number'));
  // Finance reads; moving a job is the work team's.
  const itemId = fin.jobs[0].itemId;
  assert.strictEqual((await call('finance', `/api/admin/items/${itemId}/house-step`, 'POST', { step: 'received' })).status, 403);
  assert.strictEqual((await call('operations', `/api/admin/items/${itemId}/house-step`, 'POST', { step: 'received' })).status, 200);
  assert.strictEqual((await call('catalogue', '/api/admin/house-jobs')).status, 403);
  // The activity log names the step.
  const entries = (await admin('/api/admin/activity')).json.entries;
  assert.ok(entries.some((e) => e.path === '/api/admin/items/:itemId/house-step' || /house-step/.test(e.path || '')), JSON.stringify(entries.slice(0, 3)));
});
