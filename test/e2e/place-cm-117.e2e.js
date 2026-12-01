'use strict';

// #117 (QA re-test, 1 Dec): at the hoodie's far left the label said «٢ سم شمال» while the design saved 2.5 cm for the
// printer: the page and the server measured from slightly different numbers. The page now sends the half-centimetres it
// shows, and the server prints those (when within half a centimetre of its own). Far left and far right, both checked.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

test('print position: what the label says is what is saved for the printer, at both ends', { timeout: 180000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('dialog', (d) => d.accept().catch(() => {}));
  try {
    for (const dir of [-1, 1]) {
      await page.goto(`${srv.base}/editor?product=hoodie&library=ce-bday-ya-sara`);
      await page.waitForFunction(() => window.__editor && window.__editor.canvas.getObjects().length > 0, null, { timeout: 60000 });
      await page.evaluate(() => { try { POD.setCart([]); } catch (e) { /* none */ } });
      const label = await page.evaluate((d) => {
        const btn = [...document.querySelectorAll('#place-field [data-nudge]')].find((b) => { const [x, y] = b.dataset.nudge.split(',').map(Number); return y === 0 && Math.sign(x) === d; });
        for (let i = 0; i < 60 && !btn.disabled; i++) btn.click();
        return document.querySelector('#place-info').textContent;
      }, dir);
      const shown = Number((label.match(/[٠-٩0-9٫.]+/) || [''])[0].replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace('٫', '.'));
      assert.ok(shown > 0, label);
      // A size, then to the cart; the design as saved.
      await page.click('#add-to-cart');
      // (A size is asked for first when none was chosen.)
      await page.waitForFunction(() => /\/cart/.test(location.pathname) || (document.getElementById('size-ask') && !document.getElementById('size-ask').hidden), null, { timeout: 60000 }).catch(() => {});
      if (!/\/cart/.test(page.url())) {
        await page.click('#size-ask [data-ask-size]');
        const go = page.locator('#size-ask-ok');
        if (await go.count()) await go.click();
      }
      await page.waitForURL(/\/cart/, { timeout: 60000 }).catch(async (e) => { await page.screenshot({ path: '/tmp/claude-0/-home-user-test/7e5212d9-4ce3-5c7b-86ef-eb402ef66f5a/scratchpad/p117.png' }); throw e; });
      await page.waitForLoadState('load');
      const id = await page.evaluate(() => POD.getCart().slice(-1)[0].designId);
      const d = await (await fetch(`${srv.base}/api/designs/${id}`)).json();
      const front = (d.sides || []).find((sd) => sd.offsetCm);
      assert.ok(front, JSON.stringify(d.sides).slice(0, 300));
      assert.strictEqual(Math.abs(front.offsetCm.x), shown, `${dir < 0 ? 'left' : 'right'}: «${label}» but ${front.offsetCm.x} cm saved`);
      assert.strictEqual(Math.sign(front.offsetCm.x), dir);
    }
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
    await browser.close();
    await srv.close();
  }
});
