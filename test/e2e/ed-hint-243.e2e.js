'use strict';

// #243: after the live preview closes, «+ ابدأ تصميمك» came back over an uploaded picture on a T-shirt (a front and an
// empty back): the empty back drawn for the preview showed the hint, and nothing worked it out again for the front.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, newContext, openEditor } = require('./helpers');

test('#243: «ابدأ تصميمك» stays hidden over an uploaded picture after the live preview closes (T-shirt, tote, hoodie)', { timeout: 180000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const product of ['tshirt', 'tote', 'hoodie']) {
      const ctx = await newContext(browser);
      try {
        const page = await openEditor(ctx, srv.base, product, '&fresh=1');
        const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#16a34a'; g.fillRect(0, 0, 600, 400); return c.toDataURL('image/png').split(',')[1]; });
        await page.setInputFiles('#file-input', { name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
        await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.type === 'image'), null, { timeout: 20000 });
        assert.strictEqual(await page.evaluate(() => document.getElementById('start-here').hidden), true, `${product}: hidden before the preview`);
        await page.click('#preview-open');
        await page.waitForSelector('#pv:not([hidden])');
        await page.click('#pv-close');
        await page.waitForSelector('#pv', { state: 'hidden' });
        await page.waitForTimeout(400);
        const st = await page.evaluate(() => ({ hidden: document.getElementById('start-here').hidden, objects: window.__editor.canvas.getObjects().length }));
        assert.ok(st.objects >= 1, `${product}: the picture is still there`);
        assert.strictEqual(st.hidden, true, `${product}: «ابدأ تصميمك» shown over the design after the preview`);
        assert.deepStrictEqual(page.errors, []);
      } finally {
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
