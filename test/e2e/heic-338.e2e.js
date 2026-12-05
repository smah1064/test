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

test('kids book: the photo box takes .heic', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(`${srv.base}/book?id=space-hero`);
  const accept = await page.getAttribute('#bk-file', 'accept');
  assert.match(accept, /\.heic/);
  await ctx.close();
});
