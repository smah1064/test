'use strict';

// The warehouse's «افتح الكاميرا» on a phone said «الكاميرا مفتحتش» (Management, 3 Dec 2026): every page was sent with
// Permissions-Policy camera=(), so the browser refused getUserMedia. The dashboard page now allows the camera on our
// own origin, camera=(self) (MDN: Permissions-Policy/camera); the shop's pages keep it off.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');

let server;
let base;
let dataDir;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-camera-'));
  const app = createApp({ dataDir, adminPassword: 'secret', cleanupEvery: 0, captcha: null });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const policy = async (p) => (await fetch(base + p)).headers.get('permissions-policy');

test('the dashboard may use the camera (camera=(self)); the shop, its API and files may not', async () => {
  for (const p of ['/admin', '/admin.html']) {
    const v = await policy(p);
    assert.match(v, /(^|, )camera=\(self\)/, `${p}: ${v}`);
    assert.match(v, /microphone=\(\)/, 'the microphone stays off');
  }
  for (const p of ['/', '/cart', '/editor?product=tshirt', '/api/products', '/admin/../cart']) {
    assert.match(await policy(p), /(^|, )camera=\(\)/, p);
  }
});
