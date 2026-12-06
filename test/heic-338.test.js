'use strict';

// #338: an iPhone photo (HEIC) chosen from the Files app reached the site as .heic, which most browsers and the shop's
// image tool cannot open. POST /api/images/heic-to-jpeg turns it into a JPEG (nothing kept). The sample is libheif's own
// example picture (github.com/strukturag/libheif, examples/example.heic).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

let server;
let base;
let dataDir;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-heic-'));
  const app = createApp({ dataDir, adminPassword: 'secret', cleanupEvery: 0, captcha: null, limits: { heic: [{ max: 4, ms: 60e3 }] } });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const send = (body, type = 'image/heic') => fetch(`${base}/api/images/heic-to-jpeg`, { method: 'POST', headers: { 'Content-Type': type }, body });

test('a HEIC photo comes back as a JPEG; not kept; anything else refused; limited per visitor', async () => {
  const heic = fs.readFileSync(path.join(__dirname, 'fixtures/iphone-sample.heic'));
  const r = await send(heic);
  assert.strictEqual(r.status, 200, await r.clone().text());
  assert.strictEqual(r.headers.get('content-type'), 'image/jpeg');
  assert.strictEqual(r.headers.get('cache-control'), 'no-store');
  const meta = await sharp(Buffer.from(await r.arrayBuffer())).metadata();
  assert.strictEqual(meta.format, 'jpeg');
  assert.deepStrictEqual([meta.width, meta.height], [1280, 854]);
  // (Files picked as "any file" arrive as application/octet-stream.)
  assert.strictEqual((await send(heic, 'application/octet-stream')).status, 200);
  // Not a HEIC: a PNG, junk with a HEIC header, nothing.
  const png = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#fff' } }).png().toBuffer();
  const bad = await send(png);
  assert.strictEqual(bad.status, 400);
  assert.match((await bad.json()).error, /iPhone|الآيفون/);
  const fake = Buffer.concat([heic.subarray(0, 32), Buffer.alloc(2000, 7)]);
  assert.strictEqual((await send(fake)).status, 400, 'a broken HEIC is refused, not a crash');
  // The limit (4 in this test: two photos, the PNG and the broken one, #365; the empty body is refused before it counts).
  assert.strictEqual((await send(Buffer.alloc(0))).status, 400);
  assert.strictEqual((await send(heic)).status, 429);
  assert.deepStrictEqual(fs.readdirSync(dataDir).filter((f) => /\.(jpe?g|heic)$/i.test(f)), [], 'nothing kept');
});

test('#360: the photo is decoded off the shop’s thread; one bigger than any iPhone’s (over 50 MP, #365) or declaring no size is refused unread', async () => {
  const { heicSize } = require('../src/heic-convert-worker');
  const heic = fs.readFileSync(path.join(__dirname, 'fixtures/iphone-sample.heic'));
  assert.deepStrictEqual(heicSize(heic), { w: 1280, h: 854 });
  // The same file saying it is 20,000 × 20,000 px.
  const big = Buffer.from(heic);
  for (let i = 4; i < Math.min(big.length - 20, 256 * 1024); i++) {
    if (big.toString('latin1', i, i + 4) === 'ispe') { big.writeUInt32BE(20000, i + 8); big.writeUInt32BE(20000, i + 12); }
  }
  const app = createApp({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'pod-heic-big-')), adminPassword: 'secret', cleanupEvery: 0, captcha: null });
  const s = await new Promise((resolve) => { const x = app.listen(0, () => resolve(x)); });
  try {
    const post = (body) => fetch(`http://127.0.0.1:${s.address().port}/api/images/heic-to-jpeg`, { method: 'POST', headers: { 'Content-Type': 'image/heic' }, body });
    const t1 = Date.now();
    assert.strictEqual((await post(big)).status, 400);
    // #365: 8192 × 8192 (67 MP, a 17 KB crafted file took 5 s and ~1 GB) is refused too, at once; so is a file whose
    // size sits outside meta → iprp → ipco (the words 'ispe' in its picture data do not count).
    const mp67 = Buffer.from(heic);
    for (let i = 4; i < mp67.length - 20; i++) if (mp67.toString('latin1', i, i + 4) === 'ispe') { mp67.writeUInt32BE(8192, i + 8); mp67.writeUInt32BE(8192, i + 12); }
    assert.deepStrictEqual(heicSize(mp67), { w: 8192, h: 8192 });
    assert.strictEqual((await post(mp67)).status, 400);
    const noMeta = Buffer.from(heic);
    const at = noMeta.indexOf('meta', 0, 'latin1');
    noMeta.write('mexa', at, 'latin1');
    assert.strictEqual(heicSize(noMeta), null);
    assert.strictEqual((await post(noMeta)).status, 400);
    assert.ok(Date.now() - t1 < 1500, 'refused without decoding');
    // While a photo is decoded, the shop still answers at once (the decoder has its own thread).
    const port = s.address().port;
    const conv = fetch(`http://127.0.0.1:${port}/api/images/heic-to-jpeg`, { method: 'POST', headers: { 'Content-Type': 'image/heic' }, body: heic });
    let lag = 0;
    const t0 = Date.now();
    await new Promise((resolve) => {
      let last = Date.now();
      const iv = setInterval(() => { const now = Date.now(); lag = Math.max(lag, now - last - 10); last = now; if (now - t0 > 400) { clearInterval(iv); resolve(); } }, 10);
    });
    assert.strictEqual((await conv).status, 200);
    assert.ok(lag < 250, `the shop's thread stayed free (longest pause ${lag} ms)`);
  } finally {
    s.close();
  }
});
