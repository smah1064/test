'use strict';

// «المخزن» W-80 (the main chat's request on #202, Management's OK of 3 Dec 2026): a stock label's QR is read by the
// camera on every phone. Where the browser has no QR reader of its own (Safari on iPhones, computers), the scan sheet
// (public/js/admin-warehouse.js qrReader) reads the camera's frames with jsQR 1.4.0, kept in the site's own files
// (public/vendor/jsQR-1.4.0.js, Apache-2.0). Here, without a page: every label the screens draw (qrModules and the SVG
// of qrSvg, as on the sheet) is read back by that same file, as the camera's frame would be (pixels, scaled, a little
// noise), to the label's exact text; the file is the one pinned; and the dashboard alone may open the camera
// (Permissions-Policy camera=(self)): with camera=() the browser refused it on every phone. In a real browser with a
// camera showing a label: test/e2e/wh-scan-camera.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const labels = require('../src/wh-labels');
const { createApp } = require('../src/app');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f));
const jsQR = require('../public/vendor/jsQR-1.4.0.js');
const Q = (() => {
  const window = {};
  const ctx = { window, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, encodeURIComponent, decodeURIComponent };
  vm.runInNewContext(read('public/vendor/qrcode-generator-1.4.4.js').toString('utf8'), ctx);
  window.qrcode = ctx.qrcode;
  vm.runInNewContext(read('public/js/admin-warehouse-qr.js').toString('utf8'), ctx);
  return window.AdminWarehouseQr.helpers;
})();

/** A camera's frame of the label: white paper, the modules `px` pixels each from (x0, y0), grey levels and noise. */
function frame(rows, { px = 6, w = 640, h = 480, x0, y0, noise = 0, dark = 30, light = 235, seed = 7 } = {}) {
  const n = rows.length;
  const left = x0 === undefined ? Math.round((w - n * px) / 2) : x0;
  const top = y0 === undefined ? Math.round((h - n * px) / 2) : y0;
  const data = new Uint8ClampedArray(w * h * 4);
  let s = seed;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const r = Math.floor((y - top) / px);
      const c = Math.floor((x - left) / px);
      const on = r >= 0 && c >= 0 && r < n && c < n && rows[r][c] === '1';
      const v = (on ? dark : light) + (noise ? Math.round((rnd() - 0.5) * 2 * noise) : 0);
      const i = (y * w + x) * 4;
      data[i] = v; data[i + 1] = v; data[i + 2] = v; data[i + 3] = 255;
    }
  }
  return { data, width: w, height: h };
}
/** As the page reads a frame (qrReader): dark on white, no inverted try. */
const readFrame = (f) => { const r = jsQR(f.data, f.width, f.height, { inversionAttempts: 'dontInvert' }); return r && r.data; };

const TEXTS = [
  labels.qrText('m-tee-01', 'navy|L'),
  labels.qrText('m-film-60', ''),
  labels.qrText('m-hoodie-heavy-cotton-0007', 'heather-grey|3XL'),
  labels.qrText('م-مج-سيراميك', 'أبيض|11oz'),
];

test('W-80: every label the screens draw is read back by the camera\'s reader (jsQR) to its exact text', () => {
  for (const text of TEXTS) {
    const rows = Q.qrModules(text);
    assert.ok(rows && rows.length >= 21, text);
    // A label filling about a third of a 640 × 480 frame, a small one far from the middle, a grey and noisy one.
    assert.strictEqual(readFrame(frame(rows, { px: 6 })), text, `${text}: a third of the frame`);
    assert.strictEqual(readFrame(frame(rows, { px: 3, x0: 40, y0: 300 })), text, `${text}: small, in a corner`);
    assert.strictEqual(readFrame(frame(rows, { px: 5, noise: 25, dark: 60, light: 200 })), text, `${text}: grey and noisy`);
    // The SVG on the label sheet and on the screen (qrSvg) holds the same modules, so it reads the same.
    const svgRows = Q.svgModules(Q.qrSvg(text));
    assert.deepStrictEqual(JSON.parse(JSON.stringify(svgRows)), JSON.parse(JSON.stringify(rows)));
    assert.strictEqual(readFrame(frame(svgRows, { px: 4 })), text, `${text}: the sheet's SVG`);
    // What the scan sends the server reads back as the label's line.
    assert.ok(labels.readQr(readFrame(frame(rows))), text);
  }
});

test('W-80: a frame with no label reads nothing, and the frame the page reads is at most 800 px a side', () => {
  assert.strictEqual(readFrame(frame(['0'.repeat(21)].concat(Array(20).fill('0'.repeat(21))))), null);
  const src = read('public/js/admin-warehouse.js').toString('utf8');
  assert.match(src, /const FRAME_MAX = 800;/);
  assert.match(src, /inversionAttempts: 'dontInvert'/);
  // The browser's own reader first, where it reads QR codes; jsQR only otherwise, loaded when the camera opens.
  assert.ok(src.indexOf("'BarcodeDetector' in window") < src.indexOf('await loadJsQr()'));
  assert.doesNotMatch(read('public/admin.html').toString('utf8'), /jsQR/, 'not loaded with the dashboard');
});

test('W-80: the reader is the pinned jsQR 1.4.0, unchanged, with its licence', () => {
  const sha = crypto.createHash('sha256').update(read('public/vendor/jsQR-1.4.0.js')).digest('hex');
  assert.strictEqual(sha, 'bc40c8a15196236b2314db0856f72ca0b49980cd5413b8c852a7349f5fee0859');
  const lic = read('public/vendor/jsQR-LICENSE.txt').toString('utf8');
  assert.match(lic, /jsqr@1\.4\.0/);
  assert.match(lic, /Apache License\s+Version 2\.0/);
  assert.ok(!JSON.parse(read('package.json')).dependencies.jsqr, 'kept in public/vendor, not a package to install');
});

test('W-80: the dashboard may open the camera (our own address only); every other page and file keeps it off', async () => {
  // (The main chat's src/security.js permissionsFor, 7cdf0bc, which replaced this chat's own wiring of the same.)
  const DASHBOARD = 'camera=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()';
  const SITE = 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()';
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-cam-'));
  const app = createApp({ dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0 });
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const policy = async (url) => { const r = await fetch(base + url, { redirect: 'manual' }); return [r.status, r.headers.get('permissions-policy')]; };
    assert.deepStrictEqual(await policy('/admin'), [200, DASHBOARD]);
    for (const url of ['/', '/cart', '/account', '/editor', '/js/admin-warehouse.js', '/vendor/jsQR-1.4.0.js', '/api/products']) {
      const [status, p] = await policy(url);
      assert.strictEqual(status, 200, url);
      assert.strictEqual(p, SITE, url);
      assert.match(p, /camera=\(\)/, url);
    }
  } finally {
    server.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
