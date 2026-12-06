'use strict';

// #338: an iPhone photo from the Files app (.heic) on the photo prints page and the kids book page: the server turns it
// into a JPEG and the page goes on with it (it was skipped, or the book page couldn't pick it). An iPhone-width phone.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadPlaywright, startServer } = require('./helpers');

let srv;
let browser;
const HEIC = path.join(__dirname, '../fixtures/iphone-sample.heic');
test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('photo prints: a .heic is added as a photo, not skipped', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${srv.base}/photos`);
  await page.waitForSelector('#ph-file', { state: 'attached' });
  await page.setInputFiles('#ph-file', { name: 'IMG_0420.HEIC', mimeType: 'image/heic', buffer: fs.readFileSync(HEIC) });
  await page.waitForSelector('.ph-card');
  assert.strictEqual(await page.locator('.ph-card').count(), 1);
  assert.strictEqual(await page.locator('#ph-skipped:not([hidden])').count(), 0, 'not in the skipped list');
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});

test('#362 photo prints: iPhone photos past the shop\'s limit (429) are listed as "add again in 3 minutes", not as unreadable', async () => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, locale: 'ar-EG' });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* none */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  let n = 0;
  await page.route('**/api/images/heic-to-jpeg', (route) => (++n > 2
    ? route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ error: 'x', code: 'tooManyWait', waitMin: 3 }) })
    : route.continue()));
  await page.goto(`${srv.base}/photos`);
  await page.waitForSelector('#ph-file', { state: 'attached' });
  const buf = fs.readFileSync(HEIC);
  await page.setInputFiles('#ph-file', [1, 2, 3, 4].map((i) => ({ name: `IMG_000${i}.HEIC`, mimeType: 'image/heic', buffer: buf })));
  await page.waitForSelector('#ph-skipped:not([hidden])');
  await page.waitForFunction(() => document.querySelectorAll('#ph-skipped-list li').length === 2);
  assert.strictEqual(await page.locator('.ph-card').count(), 2);
  const tips = await page.textContent('#ph-skipped-tips');
  assert.match(tips, /اتضاف صورتين/);
  assert.match(tips, /الباقي \(صورتين\) تاني بعد ٣ دقايق/);
  assert.doesNotMatch(tips, /الكاميرا|لسه مش بتفتح/, 'no camera-settings tip: nothing is wrong with these photos');
  assert.match(await page.textContent('#ph-skipped-list'), /ضيفها تاني بعد شوية/);
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});

test('kids book: the photo box takes .heic', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(`${srv.base}/book?id=space-hero`);
  const accept = await page.getAttribute('#bk-file', 'accept');
  assert.match(accept, /\.heic/);
  await ctx.close();
});
