'use strict';

// A lantern's workshop pack in the dashboard (owner's must, 29 Nov 2026: #84). Each ordered lantern's job offers one
// ZIP with everything the workshop needs: the cutting drawings, the assembly sheet, the slot test, the customer's
// name as LightBurn, SVG and DXF files named with the order number, and instructions saying the order, the colour
// and the gold paint on a dark one. It can be sent to a workshop like the other job files (signed link). Without an
// order, admin → Products gives the plain pack for a prototype. The shop's own cutting files: never public.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { PRODUCTS } = require('../src/products');
const { readZip } = require('../src/design-upload');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'Mona Ali', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas St' };
let server;
let base;
let dataDir;
let token;
const post = (url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const as = (t) => ({ Authorization: `Bearer ${t}` });
const unzip = (buf) => Object.fromEntries(readZip(buf).map((f) => [f.path, f.data]));

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-lantern-ws-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-pass-123', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false, captcha: null });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  token = (await (await post('/api/admin/login', { password: 'secret-pass-123' })).json()).token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

/** A lantern ordered with a name on its plaque: { order, designId }. */
async function orderLantern(productId, color) {
  const product = PRODUCTS.find((p) => p.id === productId);
  const sd = product.sides[0];
  const w = Math.round(sd.printWidthIn * 300);
  const h = Math.round((w * sd.printArea.h) / sd.printArea.w);
  const name = sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect x="${w * 0.2}" y="${h * 0.3}" width="${w * 0.6}" height="${h * 0.35}" fill="#4e3220"/></svg>`)).png().toBuffer();
  const created = await (await post('/api/designs', { productId, color, size: '30', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'سارة' }] } } } })).json();
  assert.ok(created.id, JSON.stringify(created));
  for (const f of created.files) {
    const data = f.endsWith('-print.png') ? await name : f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : await sharp({ create: { width: 60, height: 60, channels: 4, background: '#fff' } }).png().toBuffer();
    assert.ok((await fetch(`${base}/api/designs/${created.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body: data })).ok);
  }
  assert.strictEqual((await fetch(`${base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } })).status, 200);
  const q = await (await post('/api/cart/quote', { designIds: [created.id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [created.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return { order: await o.json(), designId: created.id };
}

test('an ordered lantern\'s job offers the whole workshop pack, named with the order number, with the name as SVG and DXF', async () => {
  const { order, designId } = await orderLantern('mashrabiyalantern', 'navy');
  // The job says it has a pack (the dashboard shows «ملف الورشة كامل (ZIP)» first).
  const job = (await (await fetch(`${base}/api/admin/queue`, { headers: as(token) })).json()).waiting.find((x) => x.orderId === order.id);
  assert.strictEqual(job.workshopPack, true);
  const res = await fetch(`${base}/api/admin/files/${designId}/front?format=workshop-zip`, { headers: as(token) });
  assert.strictEqual(res.status, 200, await res.clone().text());
  assert.match(res.headers.get('content-disposition'), new RegExp(`${order.number}-mashrabiyalantern-workshop-pack\\.zip`));
  const files = unzip(Buffer.from(await res.arrayBuffer()));
  for (const f of ['mashrabiyalantern-body.svg', 'mashrabiyalantern-body.dxf', 'mashrabiyalantern-acrylic.svg', 'mashrabiyalantern-acrylic.dxf', 'mashrabiyalantern-assembly.svg', 'slot-fit-test.svg', 'slot-fit-test.dxf',
    `${order.number}-name-laser.svg`, `${order.number}-name.svg`, `${order.number}-name.dxf`, 'README.txt']) assert.ok(files[f], `${f} in the pack`);
  const readme = files['README.txt'].toString('utf8');
  assert.ok(readme.includes(order.number), 'the order number in the instructions');
  assert.ok(readme.includes('سارة'), 'the name typed');
  assert.match(readme, /كحلي|Navy/, 'the colour');
  assert.match(files[`${order.number}-name.dxf`].toString('utf8'), /ENGRAVE/);
  // «ابعت للمطبعة»: the same ZIP, by WhatsApp with a signed link that downloads it without signing in.
  const house = await (await post('/api/admin/houses', { name: 'Laser Workshop', whatsapp: '010 1234 5678', prefer: 'whatsapp' }, as(token))).json();
  await fetch(`${base}/api/admin/orders/${order.id}/payment`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', ...as(token) }, body: JSON.stringify({ status: 'paid' }) });
  const sent = await post(`/api/admin/items/${job.id}/send`, { houseId: house.id, channel: 'whatsapp', due: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }), formats: ['workshop-zip'] }, { ...as(token), 'x-lang': 'ar' });
  assert.strictEqual(sent.status, 200, await sent.clone().text());
  const text = decodeURIComponent((await sent.json()).whatsappUrl.split('?text=')[1]);
  assert.match(text, /ملف الورشة كامل \(ZIP\)/);
  const link = /https?:\/\/\S+\/dl\/(\S+)/.exec(text)[1];
  const dl = await fetch(`${base}/dl/${link}`);
  assert.strictEqual(dl.status, 200);
  assert.ok(unzip(Buffer.from(await dl.arrayBuffer()))[`${order.number}-name.dxf`], 'the workshop gets the whole pack');
  // Not a lantern: no pack.
  const mug = (await (await fetch(`${base}/api/admin/queue`, { headers: as(token) })).json()).waiting.find((x) => x.productId !== 'mashrabiyalantern');
  if (mug) assert.ok(!mug.workshopPack);
});

test('the plain pack for a prototype (admin → Products): the team with the job files only; never public; lanterns only', async () => {
  const res = await fetch(`${base}/api/admin/lanterns/mihrablantern/workshop-pack.zip`, { headers: as(token) });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.headers.get('content-type'), 'application/zip');
  const files = unzip(Buffer.from(await res.arrayBuffer()));
  for (const f of ['mihrablantern-body.dxf', 'mihrablantern-acrylic.dxf', 'mihrablantern-ball.svg', 'mihrablantern-assembly.svg', 'README.txt']) assert.ok(files[f], f);
  assert.ok(!Object.keys(files).some((f) => /-name\./.test(f)), 'no name without an order');
  assert.strictEqual((await fetch(`${base}/api/admin/lanterns/mihrablantern/workshop-pack.zip`)).status, 401, 'not without signing in');
  assert.strictEqual((await fetch(`${base}/api/admin/lanterns/mug/workshop-pack.zip`, { headers: as(token) })).status, 404);
  const p = await (await fetch(`${base}/api/admin/catalog/familyfanous`, { headers: as(token) })).json();
  assert.strictEqual(p.workshopPack, true, 'Products shows the button');
  assert.ok(!(await (await fetch(`${base}/api/admin/catalog/mug`, { headers: as(token) })).json()).workshopPack);
});

// QA #99 (L-1): two lanterns of the same kind in one order: two ZIPs with different names, and name files that don't
// overwrite each other when both are unzipped into one folder.
test('two lanterns in one order: each pack and its name files carry the piece number', async () => {
  const product = PRODUCTS.find((p) => p.id === 'mashrabiyalantern');
  const sd = product.sides[0];
  const w = Math.round(sd.printWidthIn * 300);
  const h = Math.round((w * sd.printArea.h) / sd.printArea.w);
  const ids = [];
  for (const name of ['سارة', 'نور']) {
    const created = await (await post('/api/designs', { productId: 'mashrabiyalantern', color: 'navy', size: '30', sides: { front: { editor: { objects: [{ type: 'i-text', text: name }] } } } })).json();
    for (const f of created.files) {
      const data = f.endsWith('-print.png') ? await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect x="${w * 0.2}" y="${h * 0.3}" width="${w * 0.6}" height="${h * 0.35}" fill="#4e3220"/></svg>`)).png().toBuffer()
        : f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : await sharp({ create: { width: 60, height: 60, channels: 4, background: '#fff' } }).png().toBuffer();
      assert.ok((await fetch(`${base}/api/designs/${created.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body: data })).ok);
    }
    assert.strictEqual((await fetch(`${base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } })).status, 200);
    ids.push(created.id);
  }
  const q = await (await post('/api/cart/quote', { designIds: ids })).json();
  const o = await post('/api/orders', { customer: { ...CUSTOMER, phone: '01012340099' }, designIds: ids, expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const order = await o.json();
  const names = [];
  const inside = [];
  for (const id of ids) {
    const res = await fetch(`${base}/api/admin/files/${id}/front?format=workshop-zip`, { headers: as(token) });
    assert.strictEqual(res.status, 200, await res.clone().text());
    names.push(/filename="?([^";]+)/.exec(res.headers.get('content-disposition'))[1]);
    inside.push(Object.keys(unzip(Buffer.from(await res.arrayBuffer()))));
  }
  assert.deepStrictEqual(names.slice().sort(), [`${order.number}-1-mashrabiyalantern-workshop-pack.zip`, `${order.number}-2-mashrabiyalantern-workshop-pack.zip`]);
  for (const [i, files] of inside.entries()) {
    const n = /-(\d)-mashrabiyalantern/.exec(names[i])[1];
    for (const f of [`${order.number}-${n}-name.svg`, `${order.number}-${n}-name.dxf`, `${order.number}-${n}-name-laser.svg`]) assert.ok(files.includes(f), `${f} in pack ${n}: ${files.join(', ')}`);
  }
  assert.strictEqual(inside[0].filter((f) => /-name/.test(f)).some((f) => inside[1].includes(f)), false, 'no name file shared by the two packs');
});
