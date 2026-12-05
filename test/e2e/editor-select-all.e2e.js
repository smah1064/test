'use strict';

/**
 * «اختار الكل» in the editor (Management, 30 Nov: "how do I multi-select? I need to resize the whole block"). On a phone
 * a box can't be dragged round several things and a tap picks one, so the floating bar offers «اختار الكل»: every
 * part of the design (not the background, not a locked part) in one selection, to resize, move or group together.
 * On a computer, Ctrl/⌘ + A does the same.
 *
 * Run:  node --test test/e2e/editor-select-all.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

const DESIGN = 'mat2la2sh'; // («متقلقش / كله هيبقى تمام»: two lines of text on a T-shirt)
let srv;
let browser;
let devices;
test.before(async () => {
  srv = await startServer();
  const pw = loadPlaywright();
  devices = pw.devices;
  browser = await pw.chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open(size) {
  const { defaultBrowserType, ...phone } = devices['Pixel 7'];
  const opts = size === 'phone' ? { ...phone, viewport: { width: 360, height: 740 }, deviceScaleFactor: 1 } : { viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1 };
  const ctx = await browser.newContext({ ...opts, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?library=${DESIGN}&product=tshirt`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.canvas.getObjects().filter((o) => typeof o.text === 'string').length >= 2, null, { timeout: 60000 });
  await page.waitForTimeout(600);
  return { ctx, page };
}
const picked = (page) => page.evaluate(() => {
  const c = window.__editor.canvas;
  const a = c.getActiveObject();
  return { type: a ? a.type : null, n: c.getActiveObjects().length, texts: c.getActiveObjects().filter((o) => typeof o.text === 'string').length };
});

test('a phone: tap one line, «اختار الكل» picks the whole design, which then resizes and groups as one', { timeout: 120000 }, async () => {
  const { ctx, page } = await open('phone');
  try {
    const at = await page.evaluate(() => {
      const c = window.__editor.canvas;
      const o = c.getObjects().find((k) => typeof k.text === 'string');
      const vt = c.viewportTransform;
      const p = o.getCenterPoint();
      const r = c.upperCanvasEl.getBoundingClientRect();
      return { x: r.left + p.x * vt[0] + vt[4], y: r.top + p.y * vt[3] + vt[5] };
    });
    await page.touchscreen.tap(at.x, at.y);
    await page.waitForSelector('#float-bar:not([hidden]) [data-fb="select-all"]');
    assert.deepStrictEqual((await picked(page)).n, 1);
    const btn = page.locator('#float-bar [data-fb="select-all"]');
    assert.strictEqual((await btn.innerText()).trim(), 'اختار الكل');
    const box = await btn.boundingBox();
    assert.ok(box.height >= 44 || box.width >= 44, `easy to tap (${box.width}×${box.height})`);
    await btn.tap();
    await page.waitForFunction(() => window.__editor.canvas.getActiveObject() && window.__editor.canvas.getActiveObject().type === 'activeSelection');
    const all = await picked(page);
    assert.strictEqual(all.texts, 2, 'both lines');
    // Everything picked: the button isn't offered again; «تجميع» is, with its word.
    await page.waitForSelector('#float-bar:not([hidden]) [data-fb="group"]');
    assert.strictEqual(await page.locator('#float-bar [data-fb="select-all"]').count(), 0);
    assert.match(await page.locator('#float-bar [data-fb="group"]').innerText(), /تجميع/);
    // The block resizes as one: both lines grow by the same amount.
    const before = await page.evaluate(() => window.__editor.canvas.getActiveObjects().map((o) => o.getScaledWidth() * (o.group ? o.group.scaleX : 1)));
    await page.evaluate(() => { const a = window.__editor.canvas.getActiveObject(); a.scale(a.scaleX * 1.3); a.setCoords(); window.__editor.canvas.requestRenderAll(); });
    const after = await page.evaluate(() => window.__editor.canvas.getActiveObjects().map((o) => o.getScaledWidth() * (o.group ? o.group.scaleX : 1)));
    after.forEach((w, i) => assert.ok(Math.abs(w / before[i] - 1.3) < 0.02, `line ${i + 1}: ${before[i]} → ${w}`));
    // Grouped: one piece from then on.
    await page.locator('#float-bar [data-fb="group"]').tap();
    await page.waitForFunction(() => window.__editor.canvas.getActiveObject() && window.__editor.canvas.getActiveObject().type === 'group');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('a computer: Ctrl + A picks the whole design (not while typing in a box)', { timeout: 120000 }, async () => {
  const { ctx, page } = await open('desktop');
  try {
    await page.locator('#stage').click({ position: { x: 10, y: 10 } });
    await page.keyboard.press('Control+a');
    await page.waitForFunction(() => window.__editor.canvas.getActiveObject() && window.__editor.canvas.getActiveObject().type === 'activeSelection');
    assert.strictEqual((await picked(page)).texts, 2);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
