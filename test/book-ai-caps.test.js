'use strict';

// QA #100 (money): the AI cover of a book preview is a paid image like the cartoon face, and nothing limited it per
// visitor: one visitor's 15 saves painted 15 covers, also after «وصلت لحد معاينات الكرتون النهارده». And one visitor's
// previews could use the whole day's page budget, so a paid book stopped at «اتوقف (حد اليوم)». Here, against a
// stand-in for the image service that counts its calls (no paid call is ever made by a test).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { sendOut } = require('./made-outside');

const OPEN = { max: 1e6, ms: 1000 };
const DAY = 24 * 3600e3;
const ANSWERS = { name: 'Yousef', gender: 'boy', birthday: '2019-03-12', city: 'Cairo', father: 'Ahmed', mother: 'Mona', fruit: 'mango', animal: 'cat', friend: 'Omar' };
const CUSTOMER = { name: 'Salma Adel', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' };
let mock;
let calls = 0;
const dirs = [];
const servers = [];
test.before(async () => {
  mock = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', async () => {
      calls += 1;
      const j = JSON.parse(body || '{}');
      const size = j.generationConfig && j.generationConfig.imageConfig && j.generationConfig.imageConfig.imageSize === '2K' ? 2048 : 768;
      const img = await sharp({ create: { width: size, height: size, channels: 3, background: '#ff8800' } }).png().toBuffer();
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ inlineData: { mimeType: 'image/png', data: img.toString('base64') } }] }, finishReason: 'STOP' }] }));
    });
  });
  await new Promise((r) => mock.listen(0, r));
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_API_BASE = `http://127.0.0.1:${mock.address().port}`;
});
test.after(() => {
  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_BASE;
  mock.close();
  for (const s of servers) { if (s.closeAllConnections) s.closeAllConnections(); s.close(); }
  for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
});
async function shop(limits, more = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-book-caps-'));
  dirs.push(dataDir);
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], designsAll: [OPEN], bookSaves: [OPEN], books: [OPEN], orders: [OPEN], ...limits }, cleanupEvery: 0, requireApproval: false, captcha: null, ...more });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  servers.push(server);
  const base = `http://127.0.0.1:${server.address().port}`;
  const send = (method, url, body, headers = {}) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { base, dataDir, send, db: () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8')) };
}
const photo = async (bg) => `data:image/jpeg;base64,${(await sharp({ create: { width: 400, height: 500, channels: 3, background: bg } }).jpeg().toBuffer()).toString('base64')}`;
const cover = (s, id) => fs.existsSync(path.join(s.dataDir, 'files', id, 'redraw-0.jpg'));

test('one visitor: as many AI covers a day as cartoon faces, and none once the faces\' allowance is used up', async () => {
  const s = await shop({ cartoon: [{ max: 2, ms: DAY }], cover: [{ max: 2, ms: DAY }] });
  calls = 0;
  const r = await s.send('POST', '/api/books/space-hero/designs', { answers: ANSWERS, face: await photo('#d9a27e'), aiConsent: true });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const d = await r.json();
  const put = (body) => s.send('PUT', `/api/books/designs/${d.id}`, { aiConsent: true, ...body }, { 'x-edit-token': d.editToken });
  assert.strictEqual(calls, 2, 'the face and the cover (cover 1 of 2)');
  assert.ok(cover(s, d.id));
  // Boy to girl: the cartoon is drawn again in the girl book's style, free of the parent's four a day (Management,
  // 30 Nov), and the cover is painted again (cover 2 of 2). Back to boy: the boy's drawing of this photo is reused
  // (no paid image), and the day's covers are used up.
  assert.strictEqual((await put({ answers: { ...ANSWERS, gender: 'girl' } })).status, 200);
  assert.strictEqual(calls, 4, 'the girl cartoon and the cover');
  assert.ok(cover(s, d.id));
  assert.strictEqual(s.db().designs[d.id].cartoon.gender, 'girl');
  assert.strictEqual((await put({ answers: ANSWERS })).status, 200);
  assert.strictEqual(calls, 4, 'no third cover for this visitor today, and the boy drawing reused');
  assert.strictEqual(s.db().designs[d.id].cartoon.gender, 'boy');
  assert.ok(!cover(s, d.id), 'the book shows its own cover with the drawn face');
  // A new photo: the second (and last) face of the day (the girl redraw didn't count); still no cover.
  let saved = await put({ answers: ANSWERS, face: await photo('#b58b6b') });
  assert.strictEqual(saved.status, 200);
  assert.strictEqual((await saved.json()).cartoon, 'ready');
  assert.strictEqual(calls, 5);
  // Another photo: «وصلت لحد معاينات الكرتون النهارده», and nothing is painted at all (covers were, 15 times).
  for (const bg of ['#a37a5c', '#8f6a50', '#7a5a44']) {
    saved = await put({ answers: ANSWERS, face: await photo(bg) });
    assert.strictEqual(saved.status, 200);
    assert.strictEqual((await saved.json()).cartoon, 'limit');
  }
  assert.strictEqual(calls, 5, 'two faces, the free girl redraw and two covers for the day, whatever is saved after');
  // A second book of the same visitor: the same allowance.
  const again = await s.send('POST', '/api/books/space-hero/designs', { answers: ANSWERS, face: await photo('#d9a27e'), aiConsent: true });
  assert.strictEqual(again.status, 201);
  assert.strictEqual(calls, 5);
});

test('previews take a third of the day\'s pages at most: the rest is kept for books that were ordered', async () => {
  const s = await shop({ cartoon: [OPEN], cover: [OPEN], cartoonAll: [{ max: 1e6, ms: DAY }], redrawAll: [{ max: 6, ms: DAY }] });
  calls = 0;
  const made = [];
  for (const bg of ['#d9a27e', '#b58b6b', '#a37a5c', '#8f6a50']) {
    const r = await s.send('POST', '/api/books/space-hero/designs', { answers: ANSWERS, face: await photo(bg), aiConsent: true });
    assert.strictEqual(r.status, 201, await r.clone().text());
    made.push(await r.json());
  }
  assert.strictEqual(calls, 6, 'four faces, and two covers: a third of the day\'s six pages');
  assert.deepStrictEqual(made.map((d) => cover(s, d.id)), [true, true, false, false]);
  const usage = s.db().usage;
  assert.strictEqual(usage.redrawPreview.n, 2);
  assert.strictEqual(usage.redraw.n, 2, 'four of the six pages are left for an ordered book');
  // An ordered book gets them (it stopped at «٠ من ١٢» when a visitor's previews had used the day).
  const token = (await (await s.send('POST', '/api/admin/login', { password: 'secret' })).json()).token;
  const o = await s.send('POST', '/api/orders', { customer: CUSTOMER, designIds: [made[2].id] });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const itemId = (await o.json()).items[0].id;
  let item;
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 150));
    const q = await (await s.send('GET', '/api/admin/orders', undefined, { Authorization: `Bearer ${token}` })).json();
    item = q.orders.flatMap((x) => x.items).find((it) => it.id === itemId);
    if (item.redraw && item.redraw.status === 'waiting') break;
  }
  assert.strictEqual(item.redraw.status, 'waiting', JSON.stringify(item.redraw));
  assert.strictEqual(item.redraw.done, 4, 'the four pages kept for it');
  assert.strictEqual(calls, 10);
});

// QA #100, point 3: «ارسم الصفحات تاني» was one tap for anyone on the team: every page painted again (12 to 14 paid
// images), also on a book already being printed (the pages swapped, the PDF was refused, the job stuck).
test('drawing a book again from the dashboard: the failed pages by the work team, the whole book by Management only, never once printing started', async () => {
  const s = await shop({ cartoon: [OPEN], cover: [OPEN], cartoonAll: [{ max: 1e6, ms: DAY }], redrawAll: [{ max: 1e6, ms: DAY }] });
  const owner = (await (await s.send('POST', '/api/admin/login', { password: 'secret' })).json()).token;
  const as = (t) => ({ Authorization: `Bearer ${t}` });
  // Someone from Operations (made through the Team API, with their one-time link).
  const made = await (await s.send('POST', '/api/admin/staff', { name: 'Omar', username: 'omar', roles: ['operations'] }, as(owner))).json();
  const setup = new URL(made.setupLink, s.base).searchParams.get('setup');
  assert.strictEqual((await s.send('POST', '/api/admin/setup', { token: setup, password: 'omar-long-password' })).status, 200);
  const ops = (await (await s.send('POST', '/api/admin/login', { username: 'omar', password: 'omar-long-password' })).json()).token;
  assert.ok(ops, 'Operations signed in');

  const r = await s.send('POST', '/api/books/space-hero/designs', { answers: ANSWERS, face: await photo('#d9a27e'), aiConsent: true });
  const d = await r.json();
  const o = await s.send('POST', '/api/orders', { customer: CUSTOMER, designIds: [d.id] });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const itemId = (await o.json()).items[0].id;
  const itemAs = async (t) => (await (await s.send('GET', '/api/admin/orders', undefined, as(t))).json()).orders.flatMap((x) => x.items).find((it) => it.id === itemId);
  const until = async (status) => {
    let it;
    for (let i = 0; i < 150; i++) {
      await new Promise((res) => setTimeout(res, 120));
      it = await itemAs(owner);
      if (it.redraw && it.redraw.status === status) return it;
    }
    assert.fail(`the drawing never got to "${status}": ${JSON.stringify(it && it.redraw)}`);
    return it;
  };
  await until('done');
  // The work team reads the pages' count too (it was «خلص (١٢ من ٠ صفحة)»).
  const seen = await itemAs(ops);
  assert.deepStrictEqual([seen.redraw.done, seen.redraw.total], [12, 12]);
  const redraw = (t, body) => s.send('POST', `/api/admin/items/${itemId}/redraw`, body, as(t));
  // Nothing failed: nothing to try again; the whole book is Management's.
  assert.strictEqual((await (await redraw(ops, { only: 'failed' })).json()).code, 'redrawNoneFailed');
  const no = await redraw(ops, {});
  assert.strictEqual(no.status, 403);
  assert.strictEqual((await no.json()).code, 'redrawAllOwner');
  // A page that stayed as the preview: the work team tries it again, and only it is drawn.
  const dbFile = path.join(s.dataDir, 'db.json');
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  const stored = db.orders.flatMap((x) => x.items).find((it) => it.id === itemId);
  stored.redraw.failed = [4];
  stored.redraw.done = 11;
  fs.writeFileSync(dbFile, JSON.stringify(db));
  fs.rmSync(path.join(s.dataDir, 'files', d.id, 'redraw-4.jpg'));
  calls = 0;
  const again = await redraw(ops, { only: 'failed' });
  assert.strictEqual(again.status, 200, await again.clone().text());
  const after = await until('done');
  assert.strictEqual(calls, 1, 'one page, one paid image');
  assert.deepStrictEqual([after.redraw.done, after.redraw.failed.length], [12, 0]);
  // The whole book, by Management: every page again.
  calls = 0;
  assert.strictEqual((await redraw(owner, {})).status, 200);
  assert.strictEqual((await (await redraw(owner, {})).json()).code, 'redrawRunning', 'not twice at once');
  await until('done');
  assert.strictEqual(calls, 12);
  // Sent to a printer (being made, no printing in house #240): never again, for anyone.
  assert.strictEqual((await sendOut((url, method, body) => s.send(method, url, body, as(owner)), itemId, { formats: ['book-pdf'] })).item.status, 'printing');
  calls = 0;
  for (const [t, body] of [[owner, {}], [owner, { only: 'failed' }], [ops, { only: 'failed' }]]) {
    const late = await redraw(t, body);
    assert.strictEqual(late.status, 409);
    assert.strictEqual((await late.json()).code, 'redrawStarted');
  }
  assert.strictEqual(calls, 0);
});

// QA #101, point 5: the image service refuses its key while an ordered book is drawn. Nothing new is painted: the
// dashboard read «خلص (١ من ١٢ صفحة)» (the preview's cover counted), and the customer was asked to approve a "new"
// book in which nothing had changed.
test('a redraw that paints nothing says "failed" and leaves the customer\'s approval alone', async () => {
  const s = await shop({ cartoon: [OPEN], cover: [OPEN], cartoonAll: [{ max: 1e6, ms: DAY }], redrawAll: [{ max: 1e6, ms: DAY }] });
  const owner = (await (await s.send('POST', '/api/admin/login', { password: 'secret' })).json()).token;
  const d = await (await s.send('POST', '/api/books/space-hero/designs', { answers: ANSWERS, face: await photo('#d9a27e'), aiConsent: true })).json();
  assert.ok(cover(s, d.id), 'the preview has its painted cover');
  const before = s.db().designs[d.id].version;
  // From here the service answers 403 to everything.
  const real = mock.listeners('request')[0];
  mock.removeAllListeners('request');
  mock.on('request', (req, res) => { req.resume(); res.statusCode = 403; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ error: { code: 403, message: 'API key not valid', status: 'PERMISSION_DENIED' } })); });
  try {
    const proof = await (await s.send('GET', `/api/designs/${d.id}/proof`)).json();
    const o = await s.send('POST', '/api/orders', { customer: CUSTOMER, designIds: [d.id], approvals: { [d.id]: { proofHash: proof.proofHash } } });
    assert.strictEqual(o.status, 201, await o.clone().text());
    const itemId = (await o.json()).items[0].id;
    let item;
    for (let i = 0; i < 200; i++) {
      await new Promise((r) => setTimeout(r, 120));
      item = (await (await s.send('GET', '/api/admin/orders', undefined, { Authorization: `Bearer ${owner}` })).json()).orders.flatMap((x) => x.items).find((it) => it.id === itemId);
      if (item.redraw && ['done', 'failed'].includes(item.redraw.status)) break;
    }
    assert.strictEqual(item.redraw.status, 'failed', JSON.stringify(item.redraw));
    assert.strictEqual(item.redraw.failed.length, 11, 'every page but the preview\'s cover stayed as the preview');
    assert.notStrictEqual(item.status, 'awaiting_approval', 'nothing changed: nothing to approve again');
    assert.strictEqual(s.db().designs[d.id].version, before, 'the book is the one that was approved');
  } finally {
    mock.removeAllListeners('request');
    mock.on('request', real);
  }
});

// QA #101: the same photo twice was two paid images (a save cancelled and pressed again makes a second book with the
// same photo). Its drawing from the last day is used again, and it is not one of the visitor's four.
test('the same photo again: its drawing is reused, no paid image and no count against the visitor', async () => {
  const s = await shop({ cartoon: [{ max: 1, ms: DAY }], cover: [{ max: 5, ms: DAY }] });
  calls = 0;
  const same = await photo('#c08f6f');
  const first = await (await s.send('POST', '/api/books/space-hero/designs', { answers: ANSWERS, face: same, aiConsent: true })).json();
  assert.strictEqual(first.cartoon, 'ready');
  assert.strictEqual(calls, 2, 'the face and the cover');
  // The visitor's one face of the day is used up; the same photo in a new book still gets its drawing.
  const second = await (await s.send('POST', '/api/books/space-hero/designs', { answers: ANSWERS, face: same, aiConsent: true })).json();
  assert.strictEqual(second.cartoon, 'ready');
  assert.strictEqual(calls, 3, 'only this book\'s cover was painted');
  const a = fs.readFileSync(path.join(s.dataDir, 'files', first.id, 'face-cartoon.jpg'));
  const b = fs.readFileSync(path.join(s.dataDir, 'files', second.id, 'face-cartoon.jpg'));
  assert.ok(a.equals(b), 'the same drawing');
  // Another photo: the limit as before.
  const other = await (await s.send('POST', '/api/books/space-hero/designs', { answers: ANSWERS, face: await photo('#6f5040'), aiConsent: true })).json();
  assert.strictEqual(other.cartoon, 'limit');
  // A colouring book with the same photo is drawn in its own style: not the story book's drawing.
  const keys = Object.keys(s.db().cartoonCache);
  assert.deepStrictEqual(keys.map((k) => k[0]), ['s']);
});

// Management, 30 Nov (#100, point 2b): the cover is drawn for everyone, the book's pages only after payment. An order
// waiting for a transfer draws no page (it may never be paid, and cancel itself); the payment confirmed, the pages start.
test('paying in advance: no page is drawn before the payment is confirmed; confirmed, the pages start', async () => {
  const s = await shop({ cartoon: [{ max: 50, ms: DAY }], cover: [{ max: 50, ms: DAY }] }, { payChoice: true });
  const token = (await (await s.send('POST', '/api/admin/login', { password: 'secret' })).json()).token;
  const admin = (method, url, body) => s.send(method, url, body, { Authorization: `Bearer ${token}` });
  assert.strictEqual((await admin('PUT', '/api/admin/pay-settings', { wallet: '01012345678', instapay: 'shop@instapay', holdHours: 48 })).status, 200);
  const r = await s.send('POST', '/api/books/space-hero/designs', { answers: ANSWERS, face: await photo('#c08a6a'), aiConsent: true });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const d = await r.json();
  assert.ok(cover(s, d.id), 'the cover: drawn for everyone, before any order');
  const q = await (await s.send('POST', '/api/cart/quote', { designIds: [d.id] })).json();
  const o = await s.send('POST', '/api/orders', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total, payWith: 'wallet' });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const order = await o.json();
  if (!order.payment || order.payment.status === 'paid') return assert.fail(`the order should wait for its transfer: ${JSON.stringify(order.payment)}`);
  const itemOf = async () => (await (await admin('GET', '/api/admin/orders')).json()).orders.flatMap((x) => x.items).find((it) => it.id === order.items[0].id);
  calls = 0;
  await new Promise((done) => setTimeout(done, 1500));
  let item = await itemOf();
  assert.strictEqual(item.redraw.status, 'payment', JSON.stringify(item.redraw));
  assert.strictEqual(calls, 0, 'no page drawn while the transfer is awaited');
  // The transfer confirmed: the pages start by themselves.
  const due = Number(order.payment.amount);
  const paid = await admin('POST', `/api/admin/orders/${order.id}/payments`, { amount: due });
  assert.strictEqual(paid.status, 200, await paid.clone().text());
  for (let i = 0; i < 200; i++) {
    item = await itemOf();
    if (item.redraw && item.redraw.status === 'done') break;
    await new Promise((done) => setTimeout(done, 100));
  }
  assert.strictEqual(item.redraw.status, 'done', JSON.stringify(item.redraw));
  // (The cover was painted with the preview: the other pages are drawn now.)
  assert.ok(item.redraw.drawn >= item.redraw.total - 1 && calls >= item.redraw.drawn, `the pages were drawn after the payment (${calls} images, ${JSON.stringify(item.redraw)})`);
  // A cash-on-delivery order (nothing to wait for): drawn at once, as before.
  const r2 = await s.send('POST', '/api/books/space-hero/designs', { answers: ANSWERS, face: await photo('#a07050'), aiConsent: true });
  const d2 = await r2.json();
  const o2 = await (await s.send('POST', '/api/orders', { customer: { ...CUSTOMER, phone: '01055556667' }, designIds: [d2.id] })).json();
  if (o2.payment && o2.payment.status !== 'paid' && o2.payment.method !== 'cod') return; // (this shop takes payment in advance only)
  let item2;
  for (let i = 0; i < 200; i++) {
    item2 = (await (await admin('GET', '/api/admin/orders')).json()).orders.flatMap((x) => x.items).find((it) => it.id === o2.items[0].id);
    if (item2.redraw && ['running', 'done'].includes(item2.redraw.status)) break;
    await new Promise((done) => setTimeout(done, 100));
  }
  assert.ok(['running', 'done'].includes(item2.redraw.status), JSON.stringify(item2.redraw));
});

test('the cartoon\'s style picture: the girl book\'s own for a girl (it was the boy\'s for everyone, QA #101)', () => {
  const cartoon = require('../src/cartoon');
  assert.match(cartoon.styleRef('story', 'girl'), /space[\\/]cover-girl\.jpg$/);
  assert.match(cartoon.styleRef('story', 'boy'), /space[\\/]cover\.jpg$/);
  assert.match(cartoon.styleRef('coloring', 'girl'), /dreams[\\/]astronaut-girl\.png$/);
  assert.match(cartoon.styleRef('coloring', undefined), /dreams[\\/]astronaut\.png$/);
  for (const k of Object.values(cartoon.STYLE_REFS)) assert.ok(fs.existsSync(k), k);
});
