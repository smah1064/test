'use strict';
// #352 (Management, 5 Dec 2026), end to end on the server: a zip with a laser design in SVG + DXF + CDR (one design,
// read as exact vectors from the SVG, the CDR kept), its review data (roles, size, checks), published on a laser
// product; a customer's design made from it gets its workshop files rebuilt from the vectors (LightBurn SVG, DXF, PDF),
// and the original files only while nothing was changed.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const P = require('../src/products');

function makeZip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8');
    const raw = Buffer.isBuffer(f.data) ? f.data : Buffer.from(f.data);
    const packed = zlib.deflateRawSync(raw);
    const crc = zlib.crc32(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x800, 8); central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(packed.length, 20); central.writeUInt32LE(raw.length, 24); central.writeUInt16LE(name.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, name, packed);
    centrals.push(central, name);
    offset += 30 + name.length + packed.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}
// A plaque drawn at 160 × 220 mm (bigger than the 13 × 18 cm plaque): a red cut frame, a black engraved heart, and the name as editable text.
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="160mm" height="220mm" viewBox="0 0 160 220">
  <rect x="5" y="5" width="120" height="170" rx="4" fill="none" stroke="#ff0000" stroke-width="0.1"/>
  <path d="M65 60 C50 40 25 55 40 75 L65 100 L90 75 C105 55 80 40 65 60 Z" fill="#000000"/>
  <text x="65" y="140" font-size="16" font-family="Montserrat" text-anchor="middle" fill="#000000">Ahmed</text>
</svg>`;
const DXF = ['0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES', '0', 'LINE', '8', '0', '62', '1', '10', '0', '20', '0', '11', '130', '21', '0', '0', 'ENDSEC', '0', 'EOF'].join('\n');

let server;
let base;
let dataDir;
let owner;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-vec352-'));
  const OPEN = { max: 1e6, ms: 1000 };
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false, captcha: null });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await (await fetch(`${base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret-owner-pass' }) })).json()).token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const call = (url, method = 'GET', body, headers = {}) => fetch(base + url, {
  method,
  headers: { ...(Buffer.isBuffer(body) ? { 'Content-Type': 'application/zip' } : { 'Content-Type': 'application/json' }), Authorization: `Bearer ${owner}`, ...headers },
  body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body),
});
/** A customer's design on the plaque with these objects (in the product's print area, as the editor saves them). */
async function customerDesign(objects) {
  const product = P.PRODUCTS.find((p) => p.id === 'engrplaque');
  const created = await (await fetch(`${base}/api/designs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: 'engrplaque', color: 'clear', size: '13x18', sides: { front: { editor: { objects } } } }) })).json();
  assert.ok(created.id, JSON.stringify(created));
  const sd = product.sides[0];
  for (const name of created.files) {
    const data = name.endsWith('-print.png') ? await sharp({ create: { width: Math.round(sd.printWidthIn * 300), height: Math.round(sd.printWidthIn * 300 * 305 / 220), channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer()
      : name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : await sharp({ create: { width: 60, height: 60, channels: 4, background: '#fff' } }).png().toBuffer();
    const put = await fetch(`${base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body: data });
    assert.ok(put.ok, await put.clone().text());
  }
  assert.strictEqual((await fetch(`${base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } })).status, 200);
  return created.id;
}
/** The library design's objects placed in the plaque's print area, as the editor's remap does. */
function place(lib) {
  const product = P.PRODUCTS.find((p) => p.id === 'engrplaque');
  const to = P.printAreaFor(product, 'front', '13x18');
  const from = lib.area;
  const s = Math.min(to.w / from.w, to.h / from.h);
  return lib.objects.map((o) => ({ ...o, left: to.x + to.w / 2 + (o.left - (from.x + from.w / 2)) * s, top: to.y + to.h / 2 + (o.top - (from.y + from.h / 2)) * s, scaleX: (o.scaleX || 1) * s, scaleY: (o.scaleY || 1) * s, width: 100, height: 40 }));
}

test('#352: SVG + DXF + CDR of one name → one laser design; published; the workshop files rebuilt from its vectors', async () => {
  const plain = await sharp({ create: { width: 1200, height: 1200, channels: 3, background: '#ffd166' } }).composite([{ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200"><circle cx="600" cy="600" r="400" fill="#06d6a0"/></svg>') }]).png().toBuffer();
  const zip = makeZip([
    { name: 'signs/gold.svg', data: SVG },
    { name: 'signs/gold.dxf', data: DXF },
    { name: 'signs/gold.cdr', data: Buffer.from('RIFF....CDR fake bytes') },
    { name: 'art/flower.svg', data: '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200"><circle cx="600" cy="600" r="500" fill="#e76f51"/></svg>' },
    { name: 'art/sun.png', data: plain },
  ]);
  const up = await call('/api/admin/library/uploads', 'POST', zip, { 'x-file-name': 'laser.zip' });
  assert.ok([201, 202].includes(up.status), await up.clone().text());
  let batch = (await up.json()).batch;
  for (let i = 0; batch.status === 'reading' && i < 100; i++) {
    await new Promise((r) => setTimeout(r, 200));
    batch = (await (await call(`/api/admin/library/uploads/${batch.id}`)).json()).batch;
  }
  assert.strictEqual(batch.status, 'ready', JSON.stringify(batch.skipped));
  const vec = batch.items.find((x) => x.vector);
  assert.ok(vec, 'one laser design');
  assert.strictEqual(vec.path, 'signs/gold.*');
  assert.strictEqual(batch.items.filter((x) => x.vector).length, 1, 'three files, one design');
  assert.ok(batch.items.some((x) => x.path === 'art/flower.svg' && !x.vector), 'an SVG with no cut lines stays a picture');
  assert.deepStrictEqual(vec.vector.files.map((f) => f.ext).sort(), ['cdr', 'dxf', 'svg']);
  assert.strictEqual(vec.vector.primary, 'svg');
  assert.deepStrictEqual(vec.vector.roles.map((r) => [r.key, r.role]), [['stroke:#ff0000', 'cut'], ['fill:#000000', 'engrave']]);
  assert.deepStrictEqual(vec.vector.size, { w: 160, h: 220 });
  assert.deepStrictEqual(vec.vector.texts.map((t) => t.text), ['Ahmed']);
  assert.ok(vec.suggestions.every((s) => P.PRODUCTS.find((p) => p.id === s.productId).laser), 'laser products only');
  const fit = vec.vector.fitFor.engrplaque;
  assert.ok(fit && fit.changed, `the plaque is ${fit && fit.w}×${fit && fit.h} mm: the drawing is scaled`);

  // Publishing asks for the size to be agreed first.
  const first = await (await call(`/api/admin/library/uploads/${batch.id}/publish`, 'POST', { items: [{ id: vec.id, name: { en: 'Gold plaque', ar: 'لوحة دهبي' }, products: ['engrplaque'] }] })).json();
  assert.deepStrictEqual(first.skipped, [{ itemId: vec.id, code: 'vectorSize' }]);
  const pub = await (await call(`/api/admin/library/uploads/${batch.id}/publish`, 'POST', { items: [{ id: vec.id, name: { en: 'Gold plaque', ar: 'لوحة دهبي' }, products: ['engrplaque', 'mug'], sizeOk: true }] })).json();
  assert.strictEqual(pub.published.length, 1, JSON.stringify(pub));
  const libId = pub.published[0].designId;
  const lib = await (await fetch(`${base}/api/library/${libId}`)).json();
  const L = lib.design || lib;
  assert.deepStrictEqual(L.products, ['engrplaque'], 'laser products only');
  assert.deepStrictEqual(L.objects.map((o) => [o.type, o.vecRole]), [['path', 'cut'], ['path', 'engrave'], ['i-text', 'engrave']]);
  assert.ok(L.objects.every((o) => o.vecDesign === libId));

  // A customer's design made from it, unchanged: rebuilt files, and the originals offered.
  const same = await customerDesign(place(L));
  const svg = await (await call(`/api/admin/files/${same}/front?format=laser-svg`)).text();
  assert.match(svg, /<g id="cut"/);
  assert.doesNotMatch(svg, /<image/, 'vectors, not a traced picture');
  const wmm = Number(/width="([\d.]+)mm"/.exec(svg)[1]);
  assert.ok(Math.abs(wmm - 5.118 * 25.4) < 0.2, `the plaque's own width in mm (${wmm})`);
  const dxf = await (await call(`/api/admin/files/${same}/front?format=laser-dxf`)).text();
  assert.match(dxf, /\nCUT\r?\n/);
  const pdf = Buffer.from(await (await call(`/api/admin/files/${same}/front?format=laser-pdf`)).arrayBuffer());
  assert.strictEqual(pdf.subarray(0, 4).toString(), '%PDF');
  const orig = await call(`/api/admin/files/${same}/front?format=laser-orig`);
  assert.strictEqual(orig.status, 200, await orig.clone().text());
  const z = Buffer.from(await orig.arrayBuffer());
  assert.strictEqual(z.readUInt32LE(0), 0x04034b50, 'a zip of the original files');

  // Another customer changed the name: the original isn't offered; the new name is in the rebuilt file.
  const changed = place(L).map((o) => (o.type === 'i-text' ? { ...o, text: 'Yasmine Ahmed' } : o));
  const other = await customerDesign(changed);
  assert.strictEqual((await call(`/api/admin/files/${other}/front?format=laser-orig`)).status, 404);
  const svg2 = await (await call(`/api/admin/files/${other}/front?format=laser-svg`)).text();
  assert.ok(svg2.length > svg.length, 'the longer name, as outlines');

  // Management, 6 Dec 2026 (#355): "words only, and turn off curved text on laser designs". Straight words of her own are
  // fine; a picture, a shape or curved words are refused, so the proof never shows what the workshop's drawing leaves out.
  const save = (objects) => fetch(`${base}/api/designs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: 'engrplaque', color: 'clear', size: '13x18', sides: { front: { editor: { objects } } } }) });
  const words = { type: 'i-text', text: 'Mabrook', left: 20, top: 20, fontSize: 20, fontFamily: 'Cairo' };
  assert.strictEqual((await save([...place(L), words])).status, 201, 'straight words of her own');
  for (const extra of [{ type: 'image', src: '/img/x.png', width: 10, height: 10 }, { type: 'rect', width: 10, height: 10 }, { ...words, curve: 40 }]) {
    const r = await save([...place(L), extra]);
    assert.strictEqual(r.status, 400, extra.type);
    assert.strictEqual((await r.json()).code, 'vectorWordsOnly');
  }
});
