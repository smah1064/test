'use strict';

// The purchase bill reader through the dashboard's routes (#102): a photo is read into a draft (a local stand-in
// answers for the Claude API: no real call is ever made), the photo is kept privately and linked to the bill a
// person saves, the same photo again is said as a duplicate, and a photo never saved as a bill goes after 7 days.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const reader = require('../src/bill-reader');

let mock;
let answerNow = null;
let calls = 0;
let app;
let server;
let base;
let dataDir;
let owner;
let ops;
let supplier;
const send = (method, url, body, headers = {}) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
const as = (t) => ({ Authorization: `Bearer ${t}` });
const answer = (over = {}) => ({
  supplier: { name: 'مصنع المجات', phone: '01012345678', taxNo: null, matchedId: supplier.id, sure: 'high' },
  billNo: 'B-9', billNoSure: 'high', date: new Date().toISOString().slice(0, 10), dateSure: 'high',
  lines: [{ text: 'مج أبيض', qty: '١٠', unit: null, unitPrice: '35', lineTotal: '350', materialId: null, unitDiffers: false, handwritten: false, sure: 'high' }],
  discount: null, delivery: null, taxShown: null, total: '350',
  paymentHint: 'credit', paidNow: null, creditDays: '30', etaUuid: null, isReturn: false, problems: [],
  ...over,
});
const photo = async (bg = '#f4f1ea') => (await sharp({ create: { width: 900, height: 1200, channels: 3, background: bg } }).jpeg().toBuffer()).toString('base64');

test.before(async () => {
  mock = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      calls += 1;
      const a = answerNow || answer();
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: reader.MODEL, content: [{ type: 'text', text: JSON.stringify(a) }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10 } }));
    });
  });
  await new Promise((r) => mock.listen(0, r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${mock.address().port}`;
  process.env.ANTHROPIC_API_KEY = 'test-key';
  const { createApp } = require('../src/app');
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-bill-read-'));
  app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, captcha: null });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await (await send('POST', '/api/admin/login', { password: 'secret' })).json()).token;
  const made = await (await send('POST', '/api/admin/staff', { name: 'Omar', username: 'omar', roles: ['operations'] }, as(owner))).json();
  await send('POST', '/api/admin/setup', { token: new URL(made.setupLink, base).searchParams.get('setup'), password: 'omar-long-password' });
  ops = (await (await send('POST', '/api/admin/login', { username: 'omar', password: 'omar-long-password' })).json()).token;
  const p = await send('POST', '/api/admin/parties', { kind: 'supplier', name: 'مصنع المجات', phone: '01012345678' }, as(owner));
  assert.strictEqual(p.status, 201, await p.clone().text());
  const made2 = await p.json();
  supplier = made2.party || made2;
});
test.after(() => {
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_BASE_URL;
  if (server.closeAllConnections) server.closeAllConnections();
  server.close();
  mock.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const folders = () => { try { return fs.readdirSync(path.join(dataDir, 'bill-photos')); } catch (e) { return []; } };

test('a photo is read into a draft; the photo is private, stays with the saved bill, and is a duplicate the second time', async () => {
  answerNow = null;
  const r = await send('POST', '/api/admin/bills/read', { pages: [{ type: 'image/jpeg', data: await photo() }] }, as(owner));
  assert.strictEqual(r.status, 200, await r.clone().text());
  const out = await r.json();
  assert.match(out.readId, /^[0-9a-f]{24}$/);
  assert.deepStrictEqual(out.photos, [`/api/admin/bills/photos/${out.readId}/1`]);
  assert.strictEqual(out.draft.supplier.partyId, supplier.id);
  assert.deepStrictEqual([out.draft.lines[0].qty, out.draft.lines[0].price], [10, 35], 'numbers, read by the dashboard\'s one rule');
  assert.deepStrictEqual([out.draft.total.read, out.draft.total.match], [350, true]);
  assert.strictEqual(out.draft.duplicate, null);
  // The photo: with the dashboard's sign-in only.
  const pic = await fetch(base + out.photos[0], { headers: as(owner) });
  assert.strictEqual(pic.status, 200);
  assert.strictEqual(pic.headers.get('content-type'), 'image/jpeg');
  assert.match(pic.headers.get('cache-control'), /no-store/);
  assert.strictEqual((await fetch(base + out.photos[0])).status, 401);
  assert.strictEqual((await fetch(base + out.photos[0], { headers: as(ops) })).status, 403, 'not for someone who does not record bills');
  assert.strictEqual((await fetch(`${base}/api/admin/bills/photos/${out.readId}/2`, { headers: as(owner) })).status, 404);
  assert.strictEqual((await fetch(`${base}/api/admin/bills/photos/..%2F..%2Fdb.json/1`, { headers: as(owner) })).status, 404);
  // Nothing was saved but the photo.
  assert.strictEqual(((await (await send('GET', `/api/admin/parties/${supplier.id}`, undefined, as(owner))).json()).bills || []).length, 0);
  // A person saves the bill: the photo is linked to it.
  const d = out.draft;
  const saved = await send('POST', '/api/admin/bills', { partyId: supplier.id, no: d.billNo.value, date: d.date.value, lines: d.lines.map((l) => ({ text: l.text, qty: l.qty, price: l.price })), paidNow: 0, readId: out.readId }, as(owner));
  assert.strictEqual(saved.status, 201, await saved.clone().text());
  const bill = (await saved.json()).bill;
  assert.deepStrictEqual(bill.photo, { readId: out.readId, pages: 1 });
  assert.strictEqual(bill.total, 350);
  // A second bill can't take the same photo.
  const other = await send('POST', '/api/admin/bills', { partyId: supplier.id, no: 'B-10', date: d.date.value, lines: [{ text: 'x', qty: 1, price: 5 }], paidNow: 0, readId: out.readId }, as(owner));
  assert.strictEqual(other.status, 201);
  assert.strictEqual((await other.json()).bill.photo, undefined);
  // The same photo read again: the bill it was saved as, said as a duplicate.
  const again = await (await send('POST', '/api/admin/bills/read', { pages: [{ type: 'image/jpeg', data: await photo() }] }, as(owner))).json();
  assert.strictEqual(again.draft.duplicate.billId, bill.id);
});

test('who may read, what is refused, and what is cleaned up', async () => {
  const page = { type: 'image/jpeg', data: await photo('#e8e0d0') };
  assert.strictEqual((await send('POST', '/api/admin/bills/read', { pages: [page] })).status, 401);
  assert.strictEqual((await send('POST', '/api/admin/bills/read', { pages: [page] }, as(ops))).status, 403);
  const before = folders().length;
  const n = calls;
  // Not a photo or a PDF: refused before any paid call, nothing kept.
  for (const pages of [[], [page, page, page, page, page], [{ type: 'image/jpeg', data: Buffer.from('hello, not a picture').toString('base64') }], [{ type: 'image/jpeg' }]]) {
    const bad = await send('POST', '/api/admin/bills/read', { pages }, as(owner));
    assert.strictEqual(bad.status, 400, JSON.stringify(pages).slice(0, 60));
    assert.strictEqual((await bad.json()).code, 'billPhotoBad');
  }
  assert.strictEqual(calls, n);
  assert.strictEqual(folders().length, before);
  // Not a bill: said in words, the photo not kept.
  answerNow = answer({ problems: ['not-a-bill'] });
  const no = await send('POST', '/api/admin/bills/read', { pages: [page] }, { ...as(owner), 'x-lang': 'ar' });
  assert.strictEqual(no.status, 422);
  const said = await no.json();
  assert.strictEqual(said.code, 'billUnreadable');
  assert.match(said.error, /مقدرناش نقرا الصورة/);
  assert.strictEqual(folders().length, before);
  // Read and never saved: gone after 7 days, with its folder.
  answerNow = null;
  const out = await (await send('POST', '/api/admin/bills/read', { pages: [page] }, as(owner))).json();
  assert.ok(folders().includes(out.readId));
  await app.locals.cleanup();
  assert.ok(folders().includes(out.readId), 'today\'s read stays');
  const dbFile = path.join(dataDir, 'db.json');
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  db.billReads[out.readId].at = new Date(Date.now() - 8 * 864e5).toISOString();
  fs.writeFileSync(dbFile, JSON.stringify(db));
  await send('GET', '/api/admin/parties', undefined, as(owner)); // (the app reads its data file again)
  await app.locals.cleanup();
  assert.ok(!folders().includes(out.readId), 'gone with its folder');
  assert.strictEqual((await fetch(`${base}/api/admin/bills/photos/${out.readId}/1`, { headers: as(owner) })).status, 404);
  const kept = JSON.parse(fs.readFileSync(dbFile, 'utf8')).billReads;
  assert.ok(Object.values(kept).some((x) => x.billId), 'a saved bill\'s photo stays');
  // Without a key: the form is used as before.
  delete process.env.ANTHROPIC_API_KEY;
  const off = await send('POST', '/api/admin/bills/read', { pages: [page] }, as(owner));
  process.env.ANTHROPIC_API_KEY = 'test-key';
  assert.strictEqual(off.status, 503);
});

// #103, 2a: what the person changes against a read is remembered for that supplier. The material picked for a printed
// name is used on the next read of that supplier's bill, and can be removed from the supplier's account.
test('a material picked for a printed name is learned for that supplier, used on the next read, and can be forgotten', async () => {
  answerNow = null;
  const m = await send('POST', '/api/admin/materials', { name: 'Blank mug 11oz', unit: 'piece', kind: 'blank', suppliers: [{ partyId: supplier.id, price: 35 }] }, as(owner));
  assert.ok(m.status === 200 || m.status === 201, await m.clone().text());
  const mat = await m.json();
  const material = mat.material || mat;
  const names = async () => (await send('GET', `/api/admin/parties/${supplier.id}/bill-names`, undefined, as(owner))).json();
  assert.deepStrictEqual((await names()).aliases, []);
  // A new photo (another colour): read, the line has no material; the person picks one and saves.
  const first = await (await send('POST', '/api/admin/bills/read', { pages: [{ type: 'image/jpeg', data: await photo('#d0e8f4') }] }, as(owner))).json();
  assert.strictEqual(first.draft.lines[0].materialId, null);
  assert.strictEqual(first.draft.draftLines, undefined, 'kept on the server, not sent to the page');
  const d = first.draft;
  const saved = await send('POST', '/api/admin/bills', { partyId: supplier.id, no: 'L-1', date: d.date.value, lines: [{ readLine: 0, materialId: material.id, text: d.lines[0].text, qty: d.lines[0].qty, price: d.lines[0].price }], paidNow: 0, readId: first.readId }, as(owner));
  assert.strictEqual(saved.status, 201, await saved.clone().text());
  const learned = await names();
  assert.deepStrictEqual(learned.aliases.map((x) => [x.materialId, x.materialName]), [[material.id, 'Blank mug 11oz']]);
  // The next bill of that supplier: the printed name is known.
  const next = await (await send('POST', '/api/admin/bills/read', { pages: [{ type: 'image/jpeg', data: await photo('#f4d0e8') }] }, as(owner))).json();
  assert.strictEqual(next.draft.lines[0].materialId, material.id);
  assert.strictEqual(next.draft.lines[0].learned, true);
  // Not for someone who does not record bills; removed from the supplier's account by those who do.
  assert.strictEqual((await send('GET', `/api/admin/parties/${supplier.id}/bill-names`, undefined, as(ops))).status, 403);
  const gone = await send('POST', `/api/admin/parties/${supplier.id}/bill-names/forget`, { kind: 'alias', text: learned.aliases[0].text }, as(owner));
  assert.strictEqual(gone.status, 200, await gone.clone().text());
  assert.deepStrictEqual((await gone.json()).aliases, []);
  assert.strictEqual((await send('POST', `/api/admin/parties/${supplier.id}/bill-names/forget`, { kind: 'alias', text: learned.aliases[0].text }, as(owner))).status, 404);
  const after = await (await send('POST', '/api/admin/bills/read', { pages: [{ type: 'image/jpeg', data: await photo('#e8f4d0') }] }, as(owner))).json();
  assert.strictEqual(after.draft.lines[0].materialId, null);
});
