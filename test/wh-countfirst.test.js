'use strict';

// Card 25 (#288, handoff c06b, owner's yes of 4 Dec 2026): a parcel with our blanks is counted by the storekeeper
// first, and Operations' check waits for that count; card 6 (handoff c06): the storekeeper's «اليوم» counts
// (whRoutes.todayCounts); #282 F5 / F16 (the slips to count, the number on «المطابع والورش»).
//  - The storekeeper's «سجّل الاستلام» with nothing of the job still out sends it on to the check (back, as «استلمناها»),
//    with two lines in its story; a part still out (on this slip or another at the same place) keeps it where it is.
//  - «استلمناها» first: the job waits for the count when blanks are out and someone can count them (countFirst), until
//    the count is saved; a slip still waiting for «سلّم», or a place with nobody to count, never makes a job wait.
//  - A job still waiting for its sample is never sent on by the count.
//  - The gap the count found, and whether the printer or workshop still pays all of it (countGaps).
//  - The form's data (`goes`) never reaches a blind count.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const express = require('express');
const { createApp } = require('../src/app');
const finance = require('../src/finance');
const roles = require('../src/roles');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
let store;
let wh;
let owner;
let houseId;
let sup;
let mat;
let vid;
const who = {};
const call = async (url, method = 'GET', body, token = owner) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const addMember = async (username, rs) => {
  const r = await call('/api/admin/staff', 'POST', { name: username.toUpperCase(), username, roles: rs });
  assert.strictEqual(r.status, 201, r.text);
  const token = new URL(r.json.setupLink).searchParams.get('setup');
  assert.strictEqual((await call('/api/admin/setup', 'POST', { token, password: `${username}-long-password` }, null)).status, 200);
  return { id: r.json.id, token: (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` }, null)).json.token };
};
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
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
  return (await o.json()).items[0].id;
}
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const line = (qty, extra = {}) => ({ materialId: mat, variantId: vid, qty, ...extra });
const send = (itemId, slip, token = owner, more = {}) => call(`/api/admin/items/${itemId}/send`, 'POST', { houseId, channel: 'whatsapp', due: today(), formats: ['pdf'], slip, ...more }, token);
const back = (id, kinds, token) => call(`/api/admin/warehouse/handovers/${id}/back`, 'POST', { lines: [{ materialId: mat, variantId: vid, ...kinds }] }, token);
const trip = (itemId) => store.findItem(itemId).item.house;
const orderNo = (itemId) => store.findItem(itemId).order.number;
const workshops = async (token) => (await call('/api/admin/warehouse/workshops', 'GET', undefined, token)).json;
const home = async (token) => (await call('/api/admin/warehouse', 'GET', undefined, token)).json.todo;
/** A person as the server knows them (req.adminWho): for whRoutes.todayCounts. */
const adminWho = (id) => {
  if (!id) return { role: 'owner', roles: ['owner'], perms: roles.permsOf(['owner'], roles.permCtx(store.db, null)) };
  const u = store.db.staff.find((x) => x.id === id);
  const rs = roles.rolesOf(u);
  return { id: u.id, roles: rs, perms: roles.permsOf(rs, roles.permCtx(store.db, u)) };
};

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-countfirst-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  store = app.locals.store;
  // (The mount's exports for the main chat, over the same store: a second mount on an app that takes no routes.)
  wh = require('../src/warehouse-routes').mount(new Proxy({}, { get: () => () => {} }), {
    store, guard: () => {}, HttpError: Error, express, products: () => [], getProduct: () => null, parties: () => finance.partiesOf(store.db),
    lockCheck: () => {}, whoName: () => 'TEST', isLocked: () => false, orders: () => store.listOrders(),
  });
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  who.ops = await addMember('omar', ['operations']);
  who.mahmoud = await addMember('mahmoud', ['warehouse']);
  houseId = (await call('/api/admin/houses', 'POST', { name: 'Al Salam', whatsapp: '01012345678' })).json.id;
  sup = (await call('/api/admin/parties', 'POST', { name: 'Mugs Co' })).json.id;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', suppliers: [{ partyId: sup, price: 36 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  vid = item.json.item.lines.find((l) => l.colorId === 'white').id;
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] })).status, 200);
  assert.strictEqual((await call('/api/admin/warehouse/opening', 'POST', { lines: item.json.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 20 : 0, unitCost: 36 })) })).status, 200);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('picture 1: the storekeeper counts 1 good mug: the job goes on to the check, with both lines in its story', async () => {
  const itemId = await mugOrder();
  const r = await send(itemId, { place: 'main', lines: [line(1)] });
  assert.strictEqual(r.status, 200, r.text);
  const s = r.json.slip;
  assert.strictEqual(s.status, 'out');
  // The form's data: this slip's count can send the job on, nothing else of it out at Al Salam.
  const out = (await workshops(who.mahmoud.token)).out.find((x) => x.id === s.id);
  assert.deepStrictEqual(out.goes, [{ itemId, orderNo: orderNo(itemId), moreOut: false }]);
  // Before: nothing came back yet, so nothing to count for «اليوم».
  assert.strictEqual(wh.todayCounts(store.db, adminWho(who.mahmoud.id)).whBack.n, 0);
  const b = await back(s.id, { good: 1 }, who.mahmoud.token);
  assert.strictEqual(b.status, 201, b.text);
  assert.deepStrictEqual(b.json.moved, [{ itemId, orderNo: orderNo(itemId) }]);
  const t = trip(itemId);
  assert.deepStrictEqual([t.state, t.step, Boolean(t.backAt), t.countFirst], ['back', 'back', true, undefined]);
  const [counted, step] = t.log.slice(-2);
  assert.deepStrictEqual([counted.kind, counted.no, counted.good, counted.spoiled, counted.missing, counted.by], ['counted', b.json.note.no, 1, 0, 0, 'MAHMOUD']);
  assert.deepStrictEqual([step.kind, step.step, step.by], ['step', 'back', 'MAHMOUD']);
  assert.strictEqual(counted.at, step.at);
  // Its story in the activity: the work went to Production to be checked.
  assert.match(JSON.stringify((await call('/api/admin/activity')).json), new RegExp(`شغل ${orderNo(itemId)} راح للإنتاج يتفحص`));
  // No gap: nothing for the board's gap line; the slip is closed, nothing to count.
  assert.strictEqual(wh.countGaps(store.db).has(`${itemId}|`), false);
  assert.strictEqual(wh.todayCounts(store.db, adminWho(who.mahmoud.id)).whBack.n, 0);
  // «استلمناها» after it: the job moved meanwhile (today's jobMoved).
  assert.strictEqual((await call(`/api/admin/items/${itemId}/house-back`, 'POST', {}, who.ops.token)).json.code, 'jobMoved');
});

test('the rule: a part still out keeps the job where it is; the rest counted (a missing one charged) sends it on', async () => {
  const itemId = await mugOrder();
  const s = (await send(itemId, { place: 'main', lines: [line(1)] })).json.slip;
  // A second slip for the same job, to the same printer.
  const h2 = await call('/api/admin/warehouse/handovers', 'POST', { itemId, houseId: `h-${houseId}`, lines: [line(1)] }, who.mahmoud.token);
  assert.strictEqual(h2.status, 201, h2.text);
  const s2 = h2.json.note;
  const list = (await workshops(who.mahmoud.token)).out;
  assert.deepStrictEqual(list.find((x) => x.id === s.id).goes, [{ itemId, orderNo: orderNo(itemId), moreOut: true }]);
  assert.deepStrictEqual(list.find((x) => x.id === s2.id).goes, [{ itemId, orderNo: orderNo(itemId), moreOut: true }]);
  const b1 = await back(s.id, { good: 1 }, who.mahmoud.token);
  assert.deepStrictEqual(b1.json.moved, []);
  assert.strictEqual(trip(itemId).state, 'away');
  assert.deepStrictEqual(trip(itemId).log.slice(-1).map((l) => [l.kind, l.good]), [['counted', 1]]);
  assert.deepStrictEqual((await workshops(who.mahmoud.token)).out.find((x) => x.id === s2.id).goes, [{ itemId, orderNo: orderNo(itemId), moreOut: false }]);
  const b2 = await back(s2.id, { missing: 1 }, who.mahmoud.token);
  assert.strictEqual(b2.status, 201, b2.text);
  assert.deepStrictEqual(b2.json.moved, [{ itemId, orderNo: orderNo(itemId) }]);
  assert.strictEqual(trip(itemId).state, 'back');
  // The gap line: 0 spoiled and 1 missing, on Al Salam (charged by default).
  const g = wh.countGaps(store.db).get(`${itemId}|`);
  assert.deepStrictEqual([g.spoiled, g.missing, g.house.en, g.charged], [0, 1, 'Al Salam', true]);
  // Management makes it ours («خليها علينا»): the line no longer says who pays.
  assert.strictEqual((await call(`/api/admin/warehouse/gaps/${b2.json.note.id}/change`, 'POST', { pays: 'waste' })).status, 200);
  assert.strictEqual(wh.countGaps(store.db).get(`${itemId}|`).charged, false);
});

test('picture 3: Operations takes it first; it waits for the storekeeper\'s count, counted in «اليوم» and the tab', async () => {
  const itemId = await mugOrder();
  const s = (await send(itemId, { place: 'main', lines: [line(1)] })).json.slip;
  // Who counts: Main's storekeeper (Management left out).
  const first = wh.countFirst(store.db, itemId);
  assert.deepStrictEqual([first.keepers, first.who, first.slips.map((x) => x.no)], [['MAHMOUD'], { en: 'MAHMOUD', ar: 'MAHMOUD' }, [s.no]]);
  // «استلمناها» (today's route), then the main chat's wiring: the trip waits for the count.
  assert.strictEqual((await call(`/api/admin/items/${itemId}/house-back`, 'POST', {}, who.ops.token)).status, 200);
  store.mutate(() => { trip(itemId).countFirst = true; });
  const w = wh.countWait(store.db, itemId);
  assert.deepStrictEqual([w.keepers, w.slips.map((x) => x.id)], [['MAHMOUD'], [s.id]]);
  assert.ok(wh.countWaits(store.db).has(`${itemId}|`));
  // Card 6: «رجعت من المطابع والورش: عِدّ خاماتنا السادة ١», its hint «إيصال WS-… · POD-… · Al Salam».
  const today6 = wh.todayCounts(store.db, adminWho(who.mahmoud.id));
  assert.deepStrictEqual([today6.whBack.n, today6.whBack.oldest.id, today6.whBack.oldest.no, today6.whBack.oldest.orderNo, today6.whBack.oldest.house.en], [1, s.id, s.no, orderNo(itemId), 'Al Salam']);
  // Operations has no «يسلّم للمطابع والورش ويستلم منها»: not theirs to count.
  assert.strictEqual(wh.todayCounts(store.db, adminWho(who.ops.id)).whBack.n, 0);
  // «المخزن»: the tab's number counts it, once.
  const todo = await home(who.mahmoud.token);
  assert.deepStrictEqual([todo.wsBack, todo.wsTab >= 1], [1, true]);
  // The form says the count sends it on.
  assert.deepStrictEqual((await workshops(who.mahmoud.token)).out.find((x) => x.id === s.id).goes, [{ itemId, orderNo: orderNo(itemId), moreOut: false }]);
  const b = await back(s.id, { good: 1 }, who.mahmoud.token);
  assert.deepStrictEqual(b.json.moved, [{ itemId, orderNo: orderNo(itemId) }]);
  const t = trip(itemId);
  assert.deepStrictEqual([t.state, t.countFirst], ['back', undefined]);
  assert.deepStrictEqual(t.log.slice(-2).map((l) => [l.kind, l.step || null]), [['counted', null], ['step', 'back']]);
  assert.strictEqual(wh.countWait(store.db, itemId), null);
  assert.strictEqual(wh.countWaits(store.db).has(`${itemId}|`), false);
  assert.strictEqual(wh.todayCounts(store.db, adminWho(who.mahmoud.id)).whBack.n, 0);
  assert.strictEqual((await home(who.mahmoud.token)).wsBack, 0);
});

test('#282 F5: a job checked fine while its blanks are still out: the slip asks the storekeeper to count it', async () => {
  const itemId = await mugOrder();
  const s = (await send(itemId, { place: 'main', lines: [line(1)] })).json.slip;
  assert.strictEqual((await call(`/api/admin/items/${itemId}/house-back`, 'POST', {}, who.ops.token)).status, 200);
  // (With «استلمناها» wired (main chat), the check waits for the count…)
  assert.strictEqual((await call(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' })).json.code, 'waitsCount');
  // (…so this is a job marked back before count first went live, with no flag on its trip.)
  delete store.findItem(itemId).item.house.countFirst;
  const c = await call(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' });
  assert.strictEqual(c.status, 200, c.text);
  assert.strictEqual(trip(itemId), undefined);
  const t6 = wh.todayCounts(store.db, adminWho(who.mahmoud.id));
  assert.deepStrictEqual([t6.whBack.n, t6.whBack.oldest.id], [1, s.id]);
  // Counted later: the job is done already, nothing moves; the slip closes.
  const b = await back(s.id, { good: 1 }, who.mahmoud.token);
  assert.deepStrictEqual([b.status, b.json.moved, b.json.handover.status], [201, [], 'back']);
  assert.strictEqual(wh.todayCounts(store.db, adminWho(who.mahmoud.id)).whBack.n, 0);
});

test('a job still waiting for its sample is never sent on by the count; a slip waiting for «سلّم» never makes a job wait', async () => {
  const itemId = await mugOrder();
  const s = (await send(itemId, { place: 'main', lines: [line(1)] }, owner, { needsSample: true })).json.slip;
  assert.strictEqual(trip(itemId).needsSample, true);
  assert.strictEqual((await workshops(who.mahmoud.token)).out.find((x) => x.id === s.id).goes, undefined);
  const b = await back(s.id, { good: 1 }, who.mahmoud.token);
  assert.deepStrictEqual(b.json.moved, []);
  assert.deepStrictEqual([trip(itemId).state, trip(itemId).log.slice(-1)[0].kind], ['away', 'counted']);
  // Operations sends without the tick: the slip waits for Mahmoud's «سلّم»; nothing is out, nothing to wait for.
  const other = await mugOrder();
  const p = (await send(other, { place: 'main', lines: [line(1)] }, who.ops.token)).json.slip;
  assert.strictEqual(p.status, 'pending');
  assert.strictEqual(wh.countFirst(store.db, other), null);
  assert.strictEqual((await home(who.mahmoud.token)).toHand, 1);
  const pend = wh.todayCounts(store.db, adminWho(who.mahmoud.id)).whSlips;
  assert.deepStrictEqual([pend.n, pend.oldest.id, pend.oldest.house.en], [1, p.id, 'Al Salam']);
  assert.ok((await home(who.mahmoud.token)).wsTab >= 1);
});

test('a blind count: the form\'s lines never reach a storekeeper who doesn\'t see quantities; the save moves the job all the same', async () => {
  const ticks = (await call('/api/admin/warehouse/ticks')).json.ticks;
  assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on: ticks.filter((t) => t.on && t.id !== 'wh.qty').map((t) => t.id) })).status, 200);
  try {
    const itemId = await mugOrder();
    const s = (await send(itemId, { place: 'main', lines: [line(1)] })).json.slip;
    const out = (await workshops(who.mahmoud.token)).out.find((x) => x.id === s.id);
    assert.strictEqual(out.goes, undefined);
    assert.ok((await workshops()).out.find((x) => x.id === s.id).goes, 'Management sees them');
    const b = await back(s.id, { good: 1 }, who.mahmoud.token);
    assert.deepStrictEqual(b.json.moved, [{ itemId, orderNo: orderNo(itemId) }]);
  } finally {
    assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on: ticks.filter((t) => t.on).map((t) => t.id) })).status, 200);
  }
});

test('card 6\'s other counts: by the person\'s ticks; nobody to count at a place: the job does not wait', async () => {
  const t6 = wh.todayCounts(store.db, adminWho(who.mahmoud.id));
  assert.deepStrictEqual(Object.keys(t6), ['whSlips', 'whBack', 'whReceive', 'whTransfers', 'whCount', 'whShort']);
  // One place: no transfers.
  assert.strictEqual(t6.whTransfers.n, 0);
  assert.strictEqual(typeof t6.whShort.n, 'number');
  assert.ok(wh.todayCounts(store.db, adminWho(null)), 'Management');
  // A second place where nobody but Management works: a job whose blanks went from there never waits.
  const nasr = (await call('/api/admin/warehouse/places', 'POST', { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' } })).json.added;
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${who.mahmoud.id}`, 'PUT', { places: ['main'] })).status, 200);
  assert.strictEqual((await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: [line(2)], place: nasr })).status, 201);
  const itemId = await mugOrder();
  const r = await send(itemId, { place: nasr, lines: [line(1)] });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.slip.status, r.json.slip.placeId], ['out', nasr]);
  assert.strictEqual(wh.countFirst(store.db, itemId), null, 'nobody to count at Nasr City');
  // Mahmoud works at Main only: Nasr City's slips are not his to count.
  assert.strictEqual((await call(`/api/admin/items/${itemId}/house-back`, 'POST', {}, who.ops.token)).status, 200);
  assert.strictEqual(wh.todayCounts(store.db, adminWho(who.mahmoud.id)).whBack.n, 0);
  assert.strictEqual(wh.todayCounts(store.db, adminWho(null)).whBack.n, 1, 'Management sees every place');
});
