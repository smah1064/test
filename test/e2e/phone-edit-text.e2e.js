'use strict';

// QA #27: on a phone, "Edit text" opens the sheet's own text box (typed on the mug's strip the words were about 10 px
// tall), and the mug's unrolled print says which ends sit by the handle.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

let srv;
let browser;
test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('phone, mug: "Edit text" opens the sheet\'s text box, focused, and typing there changes the words', { timeout: 120000 }, async () => {
  for (const lang of ['ar', 'en']) {
    const { devices } = loadPlaywright();
    const ctx = await browser.newContext(devices['Pixel 7']);
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
    try {
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${srv.base}/editor?product=mug&color=white`);
      await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product);
      await page.waitForTimeout(600);
      await page.evaluate(() => {
        const ed = window.__editor;
        const r = ed.rects().safe;
        const t = new fabric.IText('Hello', { left: r.x + r.w / 2, top: r.y + r.h / 2, originX: 'center', originY: 'center', fontSize: 30 });
        ed.canvas.add(t);
        ed.canvas.setActiveObject(t);
        ed.canvas.fire('selection:created', { selected: [t] });
        ed.canvas.requestRenderAll();
      });
      await page.waitForSelector('#float-bar [data-fb="edit-text"]', { state: 'visible' });
      await page.click('#float-bar [data-fb="edit-text"]');
      await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'p-text', null, { timeout: 5000 });
      assert.ok(await page.evaluate(() => document.body.classList.contains('sheet-props')), `${lang}: the sheet is open`);
      assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getActiveObject().isEditing), false, `${lang}: not typed on the strip`);
      await page.keyboard.type('Mama');
      await page.waitForFunction(() => window.__editor.canvas.getActiveObject().text === 'Mama', null, { timeout: 5000 });
      const fs = await page.evaluate(() => parseFloat(getComputedStyle(document.getElementById('p-text')).fontSize));
      assert.ok(fs >= 16, `${lang}: the box's words are readable (${fs}px)`);
      assert.deepStrictEqual(errors, []);
    } finally {
      await ctx.close();
    }
  }
});

test('computer: "Edit text" still types on the design itself', { timeout: 120000 }, async () => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'en'); } catch (e) { /* ignore */ } });
  try {
    const page = await ctx.newPage();
    await page.goto(`${srv.base}/editor?product=mug&color=white`);
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product);
    await page.evaluate(() => {
      const ed = window.__editor;
      const r = ed.rects().safe;
      const t = new fabric.IText('Hello', { left: r.x + r.w / 2, top: r.y + r.h / 2, originX: 'center', originY: 'center', fontSize: 30 });
      ed.canvas.add(t);
      ed.canvas.setActiveObject(t);
      ed.canvas.fire('selection:created', { selected: [t] });
      ed.canvas.requestRenderAll();
    });
    const shown = await page.locator('#float-bar [data-fb="edit-text"]').isVisible().catch(() => false);
    if (shown) {
      await page.click('#float-bar [data-fb="edit-text"]');
      assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getActiveObject().isEditing), true);
    }
  } finally {
    await ctx.close();
  }
});

test('phone: the kids\' T-shirt is drawn about as big as the adult one (QA #28)', { timeout: 120000 }, async () => {
  const { devices } = loadPlaywright();
  const ctx = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 740 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'en'); } catch (e) { /* ignore */ } });
  try {
    const page = await ctx.newPage();
    const scale = async (id) => {
      await page.goto(`${srv.base}/editor?product=${id}`);
      await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product);
      await page.waitForTimeout(1500);
      return page.evaluate(() => window.__editor.canvas.viewportTransform[0] * window.__editor.rects().trim.w);
    };
    const adult = await scale('tshirt');
    const kids = await scale('kidstee');
    assert.ok(kids > adult * 0.7, `kids' print box ${Math.round(kids)} px wide, adult ${Math.round(adult)} px`);
  } finally {
    await ctx.close();
  }
});
