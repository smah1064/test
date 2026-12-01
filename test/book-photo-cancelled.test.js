'use strict';

// QA #100 (privacy): the parent is promised «صورة طفلك … بتتمسح تلقائيًا بعد ٣٠ يوم من شحن الكتاب (أو بعد ٧ أيام لو
// ما طلبتوش)». A book order that was cancelled (by hand, or by itself when it wasn't paid in time) kept the child's
// photo for ever: it is "ordered", so the clean-up of designs never ordered skipped it, and it never ships. It goes 7
// days after the cancel, with everything made from it; the order can't be brought back after that.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'Salma Adel', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' };
const ANSWERS = { name: 'Yousef', gender: 'boy', birthday: '2019-03-12', city: 'Cairo', father: 'Ahmed', mother: 'Mona', fruit: 'mango', animal: 'cat', friend: 'Omar' };
let dir;
let app;
let server;
let base;
let token;
test.before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-book-cancel-'));
  app = createApp({ ordersArrivePaid: true, dataDir: dir, adminPassword: 'secret', limits: { designs: [OPEN], designsAll: [OPEN], bookSaves: [OPEN], orders: [OPEN] }, cleanupEvery: 0 });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  token = (await (await send('POST', '/api/admin/login', { password: 'secret' })).json()).token;
});
test.after(() => {
  server.close();
  fs.rmSync(dir, { recursive: true, force: true });
});
const send = (method, url, body, headers = {}) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
const admin = (method, url, body) => send(method, url, body, { Authorization: `Bearer ${token}` });
const photo = async () => `data:image/jpeg;base64,${(await sharp({ create: { width: 500, height: 500, channels: 3, background: '#c99' } }).jpeg().toBuffer()).toString('base64')}`;
const files = (id) => { try { return fs.readdirSync(path.join(dir, 'files', id)); } catch (e) { return []; } };
const fromPhoto = (id) => files(id).filter((f) => /^(face.*|redraw-\d+\.jpg|book-.*\.(pdf|png))$/.test(f));
/** A book ordered, then cancelled `daysAgo` days ago (moved into the past in the data, as time passing would). */
async function cancelledBook(daysAgo) {
  const r = await send('POST', '/api/books/space-hero/designs', { answers: ANSWERS, face: await photo() });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const d = await r.json();
  const proof = await (await send('GET', `/api/designs/${d.id}/proof`)).json();
  const q = await (await send('POST', '/api/cart/quote', { designIds: [d.id] })).json();
  const o = await send('POST', '/api/orders', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof.proofHash } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const order = await o.json();
  assert.ok(files(d.id).includes('face.jpg'), 'the photo is kept with the order');
  const c = await admin('POST', `/api/admin/orders/${order.id}/cancel`, { reason: 'changed her mind' });
  assert.strictEqual(c.status, 200, await c.clone().text());
  const dbFile = path.join(dir, 'db.json');
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  db.orders.find((x) => x.id === order.id).cancelled.at = new Date(Date.now() - daysAgo * 864e5).toISOString();
  fs.writeFileSync(dbFile, JSON.stringify(db));
  return { designId: d.id, order };
}

test('a cancelled book order: the child\'s photo and everything made from it go 7 days after the cancel, not before', async () => {
  const recent = await cancelledBook(3);
  const old = await cancelledBook(8);
  assert.ok(fromPhoto(old.designId).length > 0);
  await app.locals.cleanup();
  assert.ok(files(recent.designId).includes('face.jpg'), 'cancelled 3 days ago: still there (the order can be brought back)');
  assert.deepStrictEqual(fromPhoto(old.designId), [], `cancelled 8 days ago: nothing made from the photo is left (${files(old.designId).join(', ')})`);
  const db = JSON.parse(fs.readFileSync(path.join(dir, 'db.json'), 'utf8'));
  assert.strictEqual(db.designs[old.designId].photoRemoved, true);
  assert.ok(!db.designs[recent.designId].photoRemoved);
  // Brought back: the recent one yes; the old one can't be printed any more, said in words.
  const back = await admin('POST', `/api/admin/orders/${old.order.id}/uncancel`, {});
  assert.strictEqual(back.status, 409);
  const said = await back.json();
  assert.strictEqual(said.code, 'uncancelBookPhoto');
  assert.match(said.error, /photo was removed 7 days after the cancel/);
  assert.strictEqual((await admin('POST', `/api/admin/orders/${recent.order.id}/uncancel`, {})).status, 200);
  // (And a second clean-up finds nothing more to do.)
  await app.locals.cleanup();
  assert.ok(files(recent.designId).includes('face.jpg'), 'brought back: its photo stays');
});
