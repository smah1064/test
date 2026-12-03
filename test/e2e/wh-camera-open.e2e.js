'use strict';

// Management, 3 Dec 2026 (a phone, Android): «افتح الكاميرا» in the warehouse said «الكاميرا مفتحتش». The dashboard
// was sent with Permissions-Policy camera=(), so Chrome refused getUserMedia whatever the person allowed. Here Chrome
// has a fake camera (allowed), and a stand-in BarcodeDetector so the camera button shows on Linux (Chrome has the real
// one on Android only): the camera must open in the scan sheet, its picture playing, with no «الكاميرا مفتحتش».
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, goTab } = require('./helpers');

let srv;
let browser;
test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

for (const lang of ['ar', 'en']) {
  test(`the warehouse scan sheet opens the camera on a phone (${lang})`, { timeout: 120000 }, async () => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, permissions: ['camera'] });
    await ctx.addInitScript((l) => {
      try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ }
      if (!('BarcodeDetector' in window)) {
        window.BarcodeDetector = class { static async getSupportedFormats() { return ['qr_code']; } async detect() { return []; } };
      }
    }, lang);
    const page = await ctx.newPage();
    page.errors = [];
    page.on('pageerror', (e) => page.errors.push(String(e)));
    const res = await page.goto(`${srv.base}/admin`);
    assert.match(res.headers()['permissions-policy'], /camera=\(self\)/);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
    await goTab(page, 'warehouse');
    await page.waitForSelector('#wh-root [data-wh-view="items"]', { state: 'attached' });
    await page.evaluate(() => document.querySelector('#wh-root [data-wh-view="items"]').click());
    await page.waitForSelector('#wh-root [data-wh-items-scan]');
    await page.click('#wh-root [data-wh-items-scan]');
    await page.waitForSelector('dialog.wh-scan[open] [data-wh-scan-cam]');
    await page.click('dialog.wh-scan[open] [data-wh-scan-cam]');
    await page.waitForFunction(() => {
      const box = document.querySelector('dialog.wh-scan[open] .wh-cam');
      const v = box && box.querySelector('video');
      return (box && !box.hidden && v && v.readyState >= 2 && v.videoWidth > 0) || /مفتحتش|didn.t open|could not|couldn/i.test((document.querySelector('dialog.wh-scan[open] .wh-scan-msg') || {}).textContent || '');
    }, null, { timeout: 15000 });
    const msg = await page.textContent('dialog.wh-scan[open] .wh-scan-msg');
    assert.strictEqual(msg.trim(), '', `no «الكاميرا مفتحتش»: ${msg}`);
    assert.ok(await page.evaluate(() => document.querySelector('dialog.wh-scan[open] video').videoWidth > 0), 'the camera\'s picture plays');
    // Closing the sheet stops the camera.
    await page.click('dialog.wh-scan[open] [data-wh-scan-close]');
    await page.waitForSelector('dialog.wh-scan', { state: 'detached' });
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });
}
