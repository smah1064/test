'use strict';

// #244: on a phone, Back with the live preview or the share box open left the editor (the Image and More sheets
// already closed on Back); Escape didn't close the share box, and the keyboard stayed behind it. Now Back (phone) and
// Escape (computer) close them and keep the customer in the editor; the focus goes into the share box and back to
// «Share». The phone's Product sheet, open with nothing chosen, closes on Back too.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, newContext, openEditor } = require('./helpers');

const greenPng = (page) => page.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#16a34a'; g.fillRect(0, 0, 600, 400); return c.toDataURL('image/png').split(',')[1]; });
async function upload(page) {
  await page.setInputFiles('#file-input', { name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from(await greenPng(page), 'base64') });
  await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.type === 'image'), null, { timeout: 20000 });
}

test('#244 phone: Back closes the live preview, the share box and the Product sheet, and stays in the editor', { timeout: 180000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('dialog', (d) => d.accept().catch(() => {}));
  const inEditor = () => assert.match(new URL(page.url()).pathname, /^\/editor/, 'still in the editor');
  try {
    await page.goto(`${srv.base}/products`);
    await page.goto(`${srv.base}/editor?product=tshirt&fresh=1`);
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
    await upload(page);
    // (The picture chosen, its sheet open: Back lets it go first, as #141 does.)
    await page.goBack();
    await page.waitForFunction(() => !window.__editor.canvas.getActiveObject() && !window.__editor.st.sheet, null, { timeout: 5000 });
    inEditor();

    // The live preview.
    await page.evaluate(() => document.getElementById('preview-open').click());
    await page.waitForSelector('#pv:not([hidden])');
    await page.goBack();
    await page.waitForSelector('#pv', { state: 'hidden', timeout: 5000 });
    await page.waitForTimeout(300);
    inEditor();

    // The share box.
    await page.evaluate(() => document.getElementById('share-open').click());
    await page.waitForSelector('#share-dialog:not([hidden])', { timeout: 20000 });
    assert.ok(await page.evaluate(() => document.getElementById('share-dialog').contains(document.activeElement)), 'the focus is in the share box');
    await page.goBack();
    await page.waitForSelector('#share-dialog', { state: 'hidden', timeout: 5000 });
    await page.waitForTimeout(300);
    inEditor();

    // The Product sheet, nothing chosen.
    await page.evaluate(() => document.querySelector('.tool[data-sheet="product"]').click());
    await page.waitForFunction(() => document.body.classList.contains('sheet-product'));
    await page.goBack();
    await page.waitForFunction(() => !document.body.classList.contains('sheet-product'), null, { timeout: 5000 });
    await page.waitForTimeout(300);
    inEditor();

    // Closed with ✕ instead: no step left behind, so one Back then leaves the editor, as before.
    await page.evaluate(() => document.getElementById('preview-open').click());
    await page.waitForSelector('#pv:not([hidden])');
    await page.click('#pv-close');
    await page.evaluate(() => document.getElementById('share-open').click());
    await page.waitForSelector('#share-dialog:not([hidden])', { timeout: 20000 });
    await page.click('#share-close');
    await page.waitForTimeout(400);
    inEditor();
    await page.goBack();
    await page.waitForURL((u) => u.pathname === '/products', { timeout: 10000 });
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
    await browser.close();
    await srv.close();
  }
});

test('#244 computer: Escape closes the share box; the focus goes into it and back to «Share»', { timeout: 120000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const ctx = await newContext(browser);
    const page = await openEditor(ctx, srv.base, 'tshirt', '&fresh=1&lang=en');
    await upload(page);
    await page.focus('#share-open');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#share-dialog:not([hidden])', { timeout: 20000 });
    assert.ok(await page.evaluate(() => document.getElementById('share-dialog').contains(document.activeElement)), 'the focus is in the share box');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#share-dialog', { state: 'hidden', timeout: 5000 });
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'share-open', 'the focus is back on «Share»');
    assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().length >= 1), true, 'the design is still there');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});
