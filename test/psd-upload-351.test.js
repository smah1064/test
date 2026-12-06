'use strict';
// #351 (Management, 5 Dec 2026): a PSD in the ready-designs zip keeps its layers (every picture its own piece, every
// text layer editable words in the closest site font), a PSD with front / back artboards is one two-sided design, and
// files named …-front / …-back are paired. Published, they are designs of separate pieces on two-sided products only.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const sharp = require('sharp');
const { writePsdBuffer, initializeCanvas } = require('ag-psd');
const { createApp } = require('../src/app');

initializeCanvas(() => { throw new Error('no canvas'); }, (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }));
function img(w, h, rgba) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set(rgba, i * 4);
  return { width: w, height: h, data };
}
const layer = (name, left, top, w, h, rgba) => ({ name, left, top, right: left + w, bottom: top + h, imageData: img(w, h, rgba) });
function makeZip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8');
    const raw = f.data;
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

test('#351: a two-sided PSD and a front / back pair: read, paired, published as designs of separate pieces', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-psd351-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (url, method, body, token, headers = {}) => fetch(base + url, {
    method,
    headers: { ...(Buffer.isBuffer(body) ? { 'Content-Type': 'application/zip' } : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body),
  });
  try {
    const owner = (await (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json()).token;
    // A business card PSD: two artboards «وش» and «ضهر» (1050 × 600 each), a background and a logo on each, a name in
    // a font the site doesn't have.
    const psd = writePsdBuffer({
      width: 2200, height: 600,
      children: [
        { name: 'ضهر', artboard: { rect: { left: 1150, top: 0, right: 2200, bottom: 600 } }, children: [
          layer('back bg', 1150, 0, 1050, 600, [232, 184, 74, 255]),
          layer('back logo', 1550, 150, 200, 200, [15, 45, 74, 255]),
        ] },
        { name: 'وش', artboard: { rect: { left: 0, top: 0, right: 1050, bottom: 600 } }, children: [
          layer('front bg', 0, 0, 1050, 600, [15, 45, 74, 255]),
          layer('logo', 60, 60, 120, 120, [232, 184, 74, 255]),
          { name: 'name', text: { text: 'Ahmed Ali', transform: [1, 0, 0, 1, 300, 250], style: { font: { name: 'HelveticaNeue-Bold' }, fontSize: 60, fillColor: { r: 255, g: 255, b: 255 } } } },
        ] },
      ],
    });
    const pic = (bg) => sharp({ create: { width: 1050, height: 600, channels: 3, background: bg } })
      .composite([{ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1050" height="600"><circle cx="300" cy="300" r="200" fill="#ffffff"/><rect x="600" y="150" width="300" height="300" fill="#222222"/></svg>') }]).png().toBuffer();
    const zip = makeZip([
      { name: 'cards/ahmed.psd', data: psd },
      { name: 'cards/sara-front.png', data: await pic('#336699') },
      { name: 'cards/sara-back.png', data: await pic('#993366') },
    ]);
    const up = await call('/api/admin/library/uploads', 'POST', zip, owner, { 'x-file-name': 'cards.zip' });
    assert.ok([201, 202].includes(up.status), await up.clone().text());
    let batch = (await up.json()).batch;
    for (let i = 0; batch.status === 'reading' && i < 100; i++) {
      await new Promise((r) => setTimeout(r, 200));
      batch = (await (await call(`/api/admin/library/uploads/${batch.id}`, 'GET', undefined, owner)).json()).batch;
    }
    assert.strictEqual(batch.status, 'ready', JSON.stringify(batch.skipped));
    const psdItem = batch.items.find((x) => x.path === 'cards/ahmed.psd');
    assert.ok(psdItem && psdItem.psd, 'the PSD is an item with its layers');
    assert.deepStrictEqual(psdItem.psd.sides.map((s) => [s.key, s.w, s.h]), [['front', 1050, 600], ['back', 1050, 600]]);
    const text = psdItem.psd.sides[0].layers.find((l) => l.kind === 'text');
    assert.strictEqual(text.text, 'Ahmed Ali');
    assert.deepStrictEqual([text.match.family, text.match.replaced], ['Montserrat', true]);
    assert.deepStrictEqual(psdItem.psd.fonts.map((f) => [f.from, f.to]), [['HelveticaNeue-Bold', 'Montserrat']]);
    const pics = psdItem.psd.sides[0].layers.filter((l) => l.kind === 'image');
    assert.strictEqual(pics.length, 2, 'background and logo, each its own piece');
    assert.strictEqual((await call(pics[1].web, 'GET', undefined, owner)).status, 200, 'a layer’s picture is served to the review');
    const front = batch.items.find((x) => x.path === 'cards/sara-front.png');
    const back = batch.items.find((x) => x.path === 'cards/sara-back.png');
    assert.strictEqual(front.pair, back.id, 'paired by name');
    assert.strictEqual(back.pairOf, front.id);

    // Publish both, on business cards and mugs: mugs have no back, so only the cards stay; the PSD's name font changed.
    const fonts = { [`${psdItem.id}:0:2`]: { family: 'Cairo', weight: 700 } };
    const pub = await call(`/api/admin/library/uploads/${batch.id}/publish`, 'POST', {
      items: [
        { id: psdItem.id, name: { en: 'Navy card', ar: 'كارت كحلي' }, products: ['bizcards', 'mug'], fonts },
        { id: front.id, name: { en: 'Sara card', ar: 'كارت سارة' }, products: ['bizcards'], swap: true },
      ],
    }, owner);
    assert.strictEqual(pub.status, 200, await pub.clone().text());
    const done = await pub.json();
    assert.strictEqual(done.published.length, 2, JSON.stringify(done.skipped));
    assert.strictEqual(done.published[1].backItemId, back.id);
    const lib = (await (await call('/api/admin/library', 'GET', undefined, owner)).json()).designs;
    const navy = lib.find((d) => d.id === done.published[0].designId);
    assert.ok(navy && navy.id.startsWith('c-'));
    assert.deepStrictEqual(navy.products, ['bizcards'], 'two-sided: only products with a back');
    // The design itself: the front's pieces (2 pictures + editable words), the back's 2 pictures.
    const one = (await (await fetch(`${base}/api/library/${navy.id}`)).json());
    const d = one.design || one;
    assert.deepStrictEqual(d.objects.map((o) => o.type), ['image', 'image', 'i-text']);
    assert.strictEqual(d.objects[2].text, 'Ahmed Ali');
    assert.strictEqual(d.objects[2].fontFamily, 'Cairo', 'the admin’s choice of font');
    assert.strictEqual(d.objects[2].fontWeight, 'bold');
    assert.deepStrictEqual(d.area, { x: 0, y: 0, w: 1050, h: 600 });
    assert.ok(d.back && d.back.objects.length === 2, 'the back side kept');
    const layerUrl = d.objects[1].src;
    assert.match(layerUrl, /^\/library-art\/c-[0-9a-f]{12}\/L-f-1\.png$/);
    assert.strictEqual((await fetch(base + layerUrl)).status, 200);
    // The pair, swapped: the "back" file's picture is now the front.
    const sara = (await (await fetch(`${base}/api/library/${done.published[1].designId}`)).json());
    const sd = sara.design || sara;
    const frontPng = await (await fetch(base + sd.objects[0].src)).arrayBuffer();
    const { data } = await sharp(Buffer.from(frontPng)).raw().toBuffer({ resolveWithObject: true });
    assert.deepStrictEqual([data[0], data[1], data[2]], [0x99, 0x33, 0x66], 'swapped: the back file is the front');
    // The batch is empty now: gone.
    assert.strictEqual((await call(`/api/admin/library/uploads/${batch.id}`, 'GET', undefined, owner)).status, 404);
  } finally {
    server.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
