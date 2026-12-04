'use strict';

// «المخزن» W-80 in a real browser against a real server: the scan sheet's «📷 افتح الكاميرا» opens the camera and reads a
// stock label's QR on every phone. Chromium here has no QR reader of its own (as Safari on an iPhone), and its camera
// is a stand-in showing a printed label (a Y4M video: --use-file-for-fake-video-capture), so the scan goes through the
// real getUserMedia, the dashboard's Permissions-Policy (camera=(self); camera=() refused it on every phone) and jsQR
// (public/vendor/jsQR-1.4.0.js, loaded only then). The label is picked, the sheet closes, the camera is turned off.
// Where the browser has its own reader (BarcodeDetector, Chrome on Android) it is used and jsQR is never loaded. A
// camera refused says so and the name or code can be typed. Arabic on a phone (360 px, nothing sideways, buttons at
// least 44 px) and English on a computer; no page or console errors. Screenshots: WH_SHOTS=<dir>.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const labelsLib = require('../../src/wh-labels');

const SHOTS = process.env.WH_SHOTS || '';
const Q = (() => {
  const read = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const window = {};
  const ctx = { window, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, encodeURIComponent, decodeURIComponent };
  vm.runInNewContext(read('public/vendor/qrcode-generator-1.4.4.js'), ctx);
  window.qrcode = ctx.qrcode;
  vm.runInNewContext(read('public/js/admin-warehouse-qr.js'), ctx);
  return window.AdminWarehouseQr.helpers;
})();

/** A Y4M video (640 × 480, a few frames) of a white label with `text`'s QR in the middle, as a phone's camera sees it. */
function labelVideo(file, text) {
  const rows = Q.qrModules(text);
  const w = 640;
  const h = 480;
  const px = 7;
  const n = rows.length;
  const left = Math.round((w - n * px) / 2);
  const top = Math.round((h - n * px) / 2);
  const y = Buffer.alloc(w * h, 90); // (the desk around the label)
  for (let r = -4; r < n + 4; r += 1) {
    for (let c = -4; c < n + 4; c += 1) {
      const on = r >= 0 && c >= 0 && r < n && c < n && rows[r][c] === '1';
      for (let dy = 0; dy < px; dy += 1) for (let dx = 0; dx < px; dx += 1) y[(top + r * px + dy) * w + left + c * px + dx] = on ? 25 : 240;
    }
  }
  const uv = Buffer.alloc((w / 2) * (h / 2), 128);
  const parts = [Buffer.from(`YUV4MPEG2 W${w} H${h} F15:1 Ip A1:1 C420jpeg\n`)];
  for (let i = 0; i < 4; i += 1) parts.push(Buffer.from('FRAME\n'), y, uv, uv);
  fs.writeFileSync(file, Buffer.concat(parts));
}

let srv;
let browser;
let token;
let tmp;
const ids = {};
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

test.before(async () => {
  srv = await startServer();
  token = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'مصنع الأمل للتيشرتات' })).id;
  ids.tee = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt', suppliers: [{ partyId: sup, price: 95 }] })).item;
  ids.mug = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'مج سيراميك', unit: 'piece', kind: 'blank', productId: 'mug', suppliers: [{ partyId: sup, price: 36 }] })).item;
  const lines = [];
  for (const it of [ids.tee, ids.mug]) for (const l of it.lines) lines.push({ materialId: it.id, variantId: l.id, counted: 5 });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines });
  ids.line = ids.tee.lines.find((l) => l.id === 'navy|L') || ids.tee.lines[0];
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-cam-'));
  const video = path.join(tmp, 'label.y4m');
  labelVideo(video, labelsLib.qrText(ids.tee.id, ids.line.id));
  // (Full Chromium: the headless shell the other browser tests use has no camera at all, not even a stand-in.)
  browser = await loadPlaywright().chromium.launch({ channel: 'chromium', args: ['--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${video}`] });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
});

async function open({ width = 1366, lang = 'ar', camera = true, init } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}), permissions: camera ? ['camera'] : [] });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  // (Every camera the page opens, to see it turned off.)
  await ctx.addInitScript(() => {
    window.__streams = [];
    const md = navigator.mediaDevices;
    if (md && md.getUserMedia) {
      const own = md.getUserMedia.bind(md);
      md.getUserMedia = async (c) => { const s = await own(c); window.__streams.push(s); return s; };
    }
  });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.errors = [];
  page.jsqr = [];
  page.on('request', (r) => { if (/\/vendor\/jsQR-/.test(r.url())) page.jsqr.push(r.url()); });
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  const res = await page.goto(`${srv.base}/admin`);
  assert.match(res.headers()['permissions-policy'], /camera=\(self\)/);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .parts');
  await page.click('#wh-root [data-wh-view="qr"]');
  await page.waitForSelector('#wh-root .wh-qr');
  return { ctx, page };
}
async function openScan(page) {
  await page.click('#wh-root [data-wh-qr-try]');
  await page.waitForSelector('dialog.wh-scan[open]');
}
const camsOff = (page) => page.evaluate(() => window.__streams.length > 0 && window.__streams.every((s) => s.getTracks().every((t) => t.readyState === 'ended')));
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };

test('no QR reader in the browser (as an iPhone): «📷» opens the camera, jsQR reads the label, it is picked and the camera turned off (Arabic, 360 px)', async () => {
  const { ctx, page } = await open({ width: 360 });
  assert.strictEqual(await page.evaluate(() => 'BarcodeDetector' in window), false, 'this Chromium has no reader of its own');
  assert.deepStrictEqual(page.jsqr, [], 'not loaded with the dashboard');
  await openScan(page);
  const cam = page.locator('dialog.wh-scan [data-wh-scan-cam]');
  assert.ok(await cam.isVisible(), 'the camera button shows without BarcodeDetector');
  assert.strictEqual((await cam.textContent()).trim(), '📷 افتح الكاميرا');
  assert.ok((await cam.evaluate((e) => e.getBoundingClientRect().height)) >= 43.5, 'at least 44 px');
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${wide}px sideways`);
  // (The picture while it looks: the camera's frame on the sheet.)
  await page.evaluate(() => {
    const own = window.HTMLVideoElement.prototype.play;
    window.HTMLVideoElement.prototype.play = function play() { window.__playing = true; return own.call(this); };
  });
  await cam.click();
  await page.waitForSelector('dialog.wh-scan', { state: 'detached', timeout: 20000 });
  assert.strictEqual(await page.evaluate(() => window.__playing), true);
  assert.strictEqual(page.jsqr.length, 1, 'jsQR loaded once, when the camera opened');
  assert.match(page.jsqr[0], /\/vendor\/jsQR-1\.4\.0\.js\?v=/, 'the page\'s version: kept by the browser');
  // («✓ اتقرى»: read from a label's QR, not picked from a name typed.)
  await page.waitForFunction(() => /✓ اتقرى/.test((document.querySelector('#wh-root [data-wh-qr-res]') || {}).textContent || ''));
  const res = await page.textContent('#wh-root [data-wh-qr-res]');
  assert.match(res, /تيشيرت قطن سادة/);
  assert.ok(await camsOff(page), 'the camera is off once the label is read');
  await shot(page, 'wh-scan-camera-ar-360');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the browser\'s own reader (BarcodeDetector, Chrome on Android) comes first: jsQR is never loaded (English, computer)', async () => {
  const want = labelsLib.qrText(ids.mug.id, ids.mug.lines[0].id);
  const { ctx, page } = await open({
    lang: 'en',
    init: `window.BarcodeDetector = class { static async getSupportedFormats() { return ['qr_code', 'ean_13']; } constructor(o) { window.__formats = o.formats; } async detect(v) { return v && v.videoWidth ? [{ rawValue: ${JSON.stringify(want)} }] : []; } };`,
  });
  await openScan(page);
  assert.strictEqual((await page.textContent('dialog.wh-scan [data-wh-scan-cam]')).trim(), '📷 Open the camera');
  await page.click('dialog.wh-scan [data-wh-scan-cam]');
  await page.waitForSelector('dialog.wh-scan', { state: 'detached', timeout: 20000 });
  assert.deepStrictEqual(await page.evaluate(() => window.__formats), ['qr_code']);
  await page.waitForFunction(() => /✓ Read/.test((document.querySelector('#wh-root [data-wh-qr-res]') || {}).textContent || ''));
  assert.match(await page.textContent('#wh-root [data-wh-qr-res]'), /mug|مج/i);
  assert.deepStrictEqual(page.jsqr, [], 'jsQR not loaded');
  assert.ok(await camsOff(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a camera refused says so, the button comes back and typing still finds the line; closing the sheet turns the camera off', async () => {
  {
    const { ctx, page } = await open({ width: 360, init: () => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); } });
    await openScan(page);
    await page.click('dialog.wh-scan [data-wh-scan-cam]');
    await page.waitForFunction(() => /الكاميرا مفتحتش/.test(document.querySelector('dialog.wh-scan .wh-scan-msg').textContent));
    assert.ok(await page.locator('dialog.wh-scan [data-wh-scan-cam]').isVisible(), 'the button is back');
    assert.ok(await page.locator('dialog.wh-scan .wh-cam').isHidden());
    await page.fill('dialog.wh-scan #wh-scan-q', ids.line.code || 'تيشيرت');
    await page.waitForSelector('dialog.wh-scan [data-wh-pick]');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
  // Closed while it looks (a frame with no label: nothing read): the camera goes off.
  const { ctx, page } = await open({ lang: 'en', init: 'window.jsQR = () => null;' });
  await openScan(page);
  await page.click('dialog.wh-scan [data-wh-scan-cam]');
  await page.waitForFunction(() => window.__streams.length === 1 && !document.querySelector('dialog.wh-scan .wh-cam').hidden);
  await page.waitForTimeout(700);
  assert.ok(await page.locator('dialog.wh-scan[open]').count(), 'still looking');
  await shot(page, 'wh-scan-camera-en-1366');
  await page.click('dialog.wh-scan [data-wh-scan-close]');
  await page.waitForSelector('dialog.wh-scan', { state: 'detached' });
  assert.ok(await camsOff(page));
  assert.deepStrictEqual(page.jsqr, [], 'already there: not loaded again');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
