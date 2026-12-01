'use strict';

// A names list split between printers and workshops (#119, Management's decision of 1 Dec 2026): each part gets its own
// names, in the list's order (part A the first ones, part B the next). Its files hold only those rows, its message says
// «الأسماء ١–٣ من ٥» with the names, and the dashboard shows which names each part takes. Pack products say
// «٣ باكوهات (٣٠٠ نسخة)» on the plan and on «عند المطابع والورش» (#118).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { readZip } = require('../src/merge-data');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'شركة النيل', phone: '01055556677', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
const ROWS = [['Ahmed Samir'], ['منى علي'], ['Sara Hassan'], ['كريم عادل'], ['Laila Mahmoud']];
let server;
let base;
let dataDir;
let token;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-plan-names-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  if (server.closeAllConnections) server.closeAllConnections();
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function admin(url, method = 'GET', body) {
  if (!token) token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'x-lang': 'ar' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* a file */ }
  return { status: r.status, json, text };
}
const solid = (w, h, rgba) => sharp({ create: { width: w, height: h, channels: 4, background: rgba } }).png().toBuffer();
const pages = (pdf) => (pdf.toString('latin1').match(/\/Type \/Page\b/g) || []).length;
const day = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

test('business cards for 5 names split 3 + 2: each part its own names, files and message; packs said the same on both screens', { timeout: 120000 }, async () => {
  // A names list: 5 names, 100 cards each (business cards come in packs of 100).
  const W = 1098;
  const H = 648;
  const BOX = { x: 100, y: 200, w: 700, h: 150 };
  const res = await post('/api/designs', { productId: 'bizcards', color: 'matte', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: '{Name}' }] } } }, merge: { columns: ['Name'], rows: ROWS, sides: { front: { box: BOX } } } });
  assert.strictEqual(res.status, 201, await res.clone().text());
  const { id, uploadToken, files } = await res.json();
  const print = await solid(W, H, { r: 250, g: 240, b: 220, alpha: 1 });
  const pics = await Promise.all(ROWS.map((_, i) => solid(BOX.w, BOX.h, { r: 40 * i, g: 20, b: 120, alpha: 1 })));
  for (const name of files) {
    let body = await solid(60, 36, { r: 255, g: 255, b: 255, alpha: 1 });
    if (name === 'front-print.png' || name === 'front-merge-base.png') body = print;
    if (name === 'front-merge.bin') body = Buffer.concat(pics);
    if (name.endsWith('.svg')) body = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>');
    assert.strictEqual((await fetch(`${base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body })).status, 204, name);
  }
  const done = await fetch(`${base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } });
  assert.strictEqual(done.status, 200, await done.clone().text());
  const q = await (await post('/api/cart/quote', { designIds: [id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const order = await o.json();
  const itemId = order.items[0].id;
  const nour = (await admin('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
  const fath = (await admin('/api/admin/houses', 'POST', { name: 'ورشة الفتح', whatsapp: '01112223355' })).json;
  const view = async () => (await admin('/api/admin/orders')).json.orders.find((x) => x.id === order.id).items[0];

  // The plan: part A 3 names, part B 2; paper printing then UV.
  let it = await view();
  assert.deepStrictEqual(it.planSuggest.parts, [{ lines: [{ key: 0, qty: 5 }] }]);
  assert.deepStrictEqual(it.mergeNames, ROWS.map((r) => r[0]), 'the dashboard has the names, in order');
  const r0 = await admin(`/api/admin/items/${itemId}/plan`, 'PUT', { parts: [{ lines: [{ key: 0, qty: 3 }] }, { lines: [{ key: 0, qty: 2 }] }], steps: [{ process: 'paper', sides: ['front'] }, { process: 'uv', sides: ['front'] }] });
  assert.strictEqual(r0.status, 200, r0.text);
  it = await view();
  assert.deepStrictEqual(it.plan.parts.map((p) => p.rows), [{ from: 0, to: 3 }, { from: 3, to: 5 }]);
  assert.deepStrictEqual(it.plan.parts.map((p) => p.packText.ar), ['٣ باكوهات (٣٠٠ نسخة)', 'باكوين (٢٠٠ نسخة)']);
  assert.strictEqual(it.plan.parts[0].packText.en, '3 packs (300 copies)');

  // Part A to one printer: its message names its 3 names, and its files hold those 3 only.
  const formats = ['merge-pdf', 'merge-zip', 'merge-csv'];
  let r = await admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: nour.id, channel: 'whatsapp', formats, due: day(3), jobId: 's1:A' });
  assert.strictEqual(r.status, 200, r.text);
  let text = decodeURIComponent(new URL(r.json.whatsappUrl).searchParams.get('text'));
  assert.match(text, /الأسماء ١–٣ من ٥ \(الدفعة دي بس\): Ahmed Samir، منى علي، Sara Hassan\./);
  assert.doesNotMatch(text, /كريم عادل|Laila Mahmoud/);
  assert.match(text, /الأسماء ١–٣ من ٥ \(PDF، صفحة لكل نسخة\)/, 'the file says whose names it holds');
  assert.doesNotMatch(text, /كل الأسماء/);
  assert.match(text, /\*الكمية:\* ٣٠٠ نسخة \(٣ باكوهات، كل باكو ١٠٠\)/);
  const links = [...text.matchAll(/https?:\/\/\S+\/dl\/\S+/g)].map((m) => new URL(m[0]).pathname);
  assert.strictEqual(links.length, 3);
  const got = await Promise.all(links.map(async (l) => Buffer.from(await (await fetch(base + l)).arrayBuffer())));
  assert.strictEqual(pages(got[0]), 3, 'the PDF: 3 pages, not 5');
  assert.deepStrictEqual([...readZip(got[1]).keys()], ['0001-Ahmed-Samir.pdf', '0002-منى-علي.pdf', '0003-Sara-Hassan.pdf']);
  const csvA = got[2].toString('utf8');
  assert.ok(csvA.includes('Sara Hassan') && !csvA.includes('Laila Mahmoud'), csvA);

  // Part B to another: names 4–5 only.
  r = await admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: fath.id, channel: 'whatsapp', formats: ['merge-pdf', 'merge-zip'], due: day(3), jobId: 's1:B' });
  assert.strictEqual(r.status, 200, r.text);
  text = decodeURIComponent(new URL(r.json.whatsappUrl).searchParams.get('text'));
  assert.match(text, /الأسماء ٤–٥ من ٥ \(الدفعة دي بس\): كريم عادل، Laila Mahmoud\./);
  const linksB = [...text.matchAll(/https?:\/\/\S+\/dl\/\S+/g)].map((m) => new URL(m[0]).pathname);
  const pdfB = Buffer.from(await (await fetch(base + linksB[0])).arrayBuffer());
  assert.strictEqual(pages(pdfB), 2);
  assert.deepStrictEqual([...readZip(Buffer.from(await (await fetch(base + linksB[1])).arrayBuffer())).keys()], ['0004-كريم-عادل.pdf', '0005-Laila-Mahmoud.pdf'], 'numbered as in the whole list');

  // The whole list is still the whole list from the dashboard's own download.
  const whole = Buffer.from(await (await fetch(`${base}/api/admin/files/${id}/front?format=merge-pdf`, { headers: { Authorization: `Bearer ${token}` } })).arrayBuffer());
  assert.strictEqual(pages(whole), 5);

  // «عند المطابع والورش»: each part in packs, the same words as the plan.
  const list = (await admin('/api/admin/house-jobs')).json;
  const byJob = Object.fromEntries(list.jobs.map((j) => [j.jobId, j]));
  assert.strictEqual(byJob['s1:A'].packText.ar, '٣ باكوهات (٣٠٠ نسخة)');
  assert.strictEqual(byJob['s1:B'].packText.ar, 'باكوين (٢٠٠ نسخة)');
});

test('a part\'s link can\'t be made to give other names', () => {
  const dispatch = require('../src/dispatch');
  const key = Buffer.alloc(32, 7);
  const l = dispatch.signLink(key, { designId: 'd', side: 'front', format: 'merge-pdf', rows: { from: 0, to: 3 } });
  assert.deepStrictEqual(dispatch.readLink(key, l.token).rows, { from: 0, to: 3 });
  // Changed rows break the signature.
  const [body, sig] = l.token.split('.');
  const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  p.r = [0, 5];
  assert.strictEqual(dispatch.readLink(key, `${Buffer.from(JSON.stringify(p)).toString('base64url')}.${sig}`), null);
  // A link without rows is the whole list, as before.
  assert.strictEqual(dispatch.readLink(key, dispatch.signLink(key, { designId: 'd', side: 'front', format: 'merge-pdf' }).token).rows, undefined);
});
