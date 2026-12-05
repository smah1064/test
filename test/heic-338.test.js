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
  const app = createApp({ dataDir, adminPassword: 'secret', cleanupEvery: 0, captcha: null, limits: { heic: [{ max: 3, ms: 60e3 }] } });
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
  // The limit (3 in this test; the empty body is refused before it counts).
  assert.strictEqual((await send(Buffer.alloc(0))).status, 400);
  assert.strictEqual((await send(heic)).status, 429);
  assert.deepStrictEqual(fs.readdirSync(dataDir).filter((f) => /\.(jpe?g|heic)$/i.test(f)), [], 'nothing kept');
});
