'use strict';

/**
 * A lantern in the editor on a phone: the plaque close up while its name is chosen (QA #99, L-3).
 *
 * The whole lantern shows when the editor opens, so the name was about 12 px tall on screen, its handles covered the
 * plaque and the size label ran over the plaque's rim. Now:
 *   - opened: the whole lantern, and no size label squeezed over the rim;
 *   - the name tapped: the view goes to the plaque (the name large enough to read, the whole lantern in the corner
 *     picture, the size label back);
 *   - "Edit text": the sheet's own close view, at its usual zoom (not the two zooms multiplied);
 *   - the sheet closed with the name still chosen: the plaque close up again;
 *   - a tap on an empty spot: the whole lantern again;
 *   - a zoom the customer set themselves is left alone;
 *   - nothing changes on a computer, nor for a product that is not a lantern.
 *
 * Run:  node --test test/e2e/lantern-phone-closeup.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

const LANTERNS = ['mashrabiyalantern', 'familyfanous', 'arabesquelantern', 'mihrablantern'];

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

async function context(size) {
  const { defaultBrowserType, ...phone } = devices['Pixel 7']; // (Chromium for every device)
  const opts = size === 'phone' ? { ...phone, viewport: { width: 360, height: 740 }, deviceScaleFactor: 1 } : { viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1 };
  const ctx = await browser.newContext({ ...opts, serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ }
    // (Every label the canvas writes, so the test can tell whether the size label was drawn.)
    window.__drawn = [];
    const fill = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
      window.__drawn.push(String(text));
      if (window.__drawn.length > 400) window.__drawn.splice(0, 200);
      return fill.call(this, text, ...rest);
    };
  });
  return ctx;
}

async function openLantern(ctx, id) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?library=ph-${id}&product=${id}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.libraryId && window.__editor.canvas.getObjects().some((o) => typeof o.text === 'string'), null, { timeout: 60000 });
  await page.waitForTimeout(800);
  return page;
}

/** The view now: the zoom, the open sheet, the first text's height on screen, and whether the size label was drawn. */
const view = (page) => page.evaluate(async () => {
  const E = window.__editor;
  const c = E.canvas;
  window.__drawn.length = 0;
  c.requestRenderAll();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const vt = c.viewportTransform;
  const o = c.getObjects().find((k) => typeof k.text === 'string');
  const stage = document.getElementById('stage').getBoundingClientRect();
  const r = c.upperCanvasEl.getBoundingClientRect();
  const p = o.getCenterPoint();
  return {
    zoom: E.st.zoom,
    sheet: E.st.sheet || null,
    chosen: Boolean(c.getActiveObject()),
    namePx: o.getScaledHeight() * vt[3],
    // (the name's middle, on the screen and inside the design area's part of the screen)
    nameAt: { x: r.left + p.x * vt[0] + vt[4], y: r.top + p.y * vt[3] + vt[5] },
    nameInStage: r.left + p.x * vt[0] + vt[4] > stage.left && r.left + p.x * vt[0] + vt[4] < stage.right && r.top + p.y * vt[3] + vt[5] > stage.top && r.top + p.y * vt[3] + vt[5] < stage.bottom,
    sizeLabel: window.__drawn.some((s) => /×/.test(s) && /سم/.test(s)),
    corner: !document.getElementById('overview').hidden,
  };
});

const tapName = async (page) => {
  const v = await view(page);
  await page.touchscreen.tap(v.nameAt.x, v.nameAt.y);
  await page.waitForTimeout(600);
};
const tapEmpty = async (page) => {
  const s = await page.locator('#stage').boundingBox();
  await page.touchscreen.tap(s.x + 24, s.y + s.height - 150);
  await page.waitForTimeout(600);
};

for (const id of LANTERNS) {
  test(`${id} on a phone: the plaque comes close when the name is tapped, and the whole lantern comes back after`, { timeout: 180000 }, async () => {
    const ctx = await context('phone');
    try {
      const page = await openLantern(ctx, id);
      const open = await view(page);
      assert.strictEqual(open.zoom, 1, 'opened on the whole lantern');
      assert.strictEqual(open.corner, false);

      await tapName(page);
      const close = await view(page);
      assert.ok(close.chosen, 'the name is chosen');
      assert.ok(close.zoom > 1.5, `the view went to the plaque (zoom ${close.zoom})`);
      assert.ok(close.namePx >= open.namePx * 1.5 && close.namePx >= 24, `the name is large enough to read (${Math.round(open.namePx)} px, now ${Math.round(close.namePx)} px)`);
      assert.ok(close.nameInStage, 'the name is on the screen');
      assert.ok(close.corner, 'the whole lantern is in the corner picture');
      assert.ok(close.sizeLabel, 'the size label shows close up');

      // "Edit text": the sheet's own view, at its usual zoom.
      await page.locator('#float-bar [data-fb="edit-text"]').tap();
      await page.waitForTimeout(700);
      const sheet = await view(page);
      assert.strictEqual(sheet.sheet, 'props');
      assert.strictEqual(sheet.zoom, 1, 'the sheet view is not multiplied by the close-up');
      assert.ok(sheet.namePx >= 24 && sheet.nameInStage, `the name can be read above the sheet (${Math.round(sheet.namePx)} px)`);

      // The sheet closed with the name still chosen: close up again.
      await page.locator('#sheet-close').tap();
      await page.waitForTimeout(700);
      const again = await view(page);
      assert.strictEqual(again.sheet, null);
      assert.ok(again.chosen && again.zoom > 1.5 && again.nameInStage, `close up again after the sheet (zoom ${again.zoom})`);

      // A tap on an empty spot: the whole lantern.
      await tapEmpty(page);
      const whole = await view(page);
      assert.strictEqual(whole.chosen, false);
      assert.strictEqual(whole.zoom, 1, 'the whole lantern again');
      assert.strictEqual(whole.corner, false);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

test('the small plaque seen from far has no size label squeezed over its rim', { timeout: 120000 }, async () => {
  const ctx = await context('phone');
  try {
    const page = await openLantern(ctx, 'mashrabiyalantern');
    const open = await view(page);
    assert.strictEqual(open.sizeLabel, false, 'no size label on the whole-lantern view');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('a zoom the customer set themselves is left alone', { timeout: 120000 }, async () => {
  const ctx = await context('phone');
  try {
    const page = await openLantern(ctx, 'mashrabiyalantern');
    await page.evaluate(() => document.getElementById('zoom-in').click());
    await page.waitForTimeout(400);
    const mine = (await view(page)).zoom;
    assert.ok(Math.abs(mine - 1.25) < 0.01);
    await tapName(page);
    const chosen = await view(page);
    assert.ok(chosen.chosen);
    assert.ok(Math.abs(chosen.zoom - mine) < 0.01, 'still the customer\'s zoom with the name chosen');
    await tapEmpty(page);
    assert.ok(Math.abs((await view(page)).zoom - mine) < 0.01, 'and after it is let go');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('on a computer the lantern stays whole when the name is chosen', { timeout: 120000 }, async () => {
  const ctx = await context('desktop');
  try {
    const page = await openLantern(ctx, 'mashrabiyalantern');
    const v = await view(page);
    await page.mouse.click(v.nameAt.x, v.nameAt.y);
    await page.waitForTimeout(600);
    const chosen = await view(page);
    assert.ok(chosen.chosen);
    assert.strictEqual(chosen.zoom, 1);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('a product that is not a lantern keeps its view on a phone', { timeout: 120000 }, async () => {
  const ctx = await context('phone');
  try {
    const page = await ctx.newPage();
    page.errors = [];
    page.on('pageerror', (e) => page.errors.push(String(e)));
    await page.goto(`${srv.base}/editor?product=mug`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
    await page.waitForTimeout(800);
    const zooms = await page.evaluate(async () => {
      const E = window.__editor;
      const before = E.st.zoom;
      const a = E.rects().area || { x: 200, y: 250, w: 100, h: 60 };
      const o = new window.fabric.IText('Sara', { left: a.x + a.w / 2, top: a.y + a.h / 2, originX: 'center', originY: 'center', fontSize: 20 });
      E.canvas.add(o);
      E.canvas.setActiveObject(o);
      await new Promise((r) => setTimeout(r, 400));
      const chosen = E.st.zoom;
      E.canvas.discardActiveObject();
      await new Promise((r) => setTimeout(r, 400));
      return { before, chosen, after: E.st.zoom, closeUp: E.st.closeUp || null };
    });
    assert.strictEqual(zooms.chosen, zooms.before);
    assert.strictEqual(zooms.after, zooms.before);
    assert.strictEqual(zooms.closeUp, null);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
