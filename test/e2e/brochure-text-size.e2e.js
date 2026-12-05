'use strict';

// QA 28 Nov: on the tri-fold brochure a new text was sized for the whole sheet but placed on the cover panel, so a
// normal headline ran past the edge at once ("part of it will be cut"). New text is sized for the part it goes on,
// and kept inside the green safe line (the cover is the sheet's outer panel).
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, newContext, openEditor } = require('./helpers');

test('brochure: a new headline fits its cover panel, in Arabic and English', { timeout: 240000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    // (Folders have a part for designs too, their front: the same fix. QA 28 Nov.)
    for (const [lang, words, product] of [['en', 'QA brochure', 'brochures'], ['ar', 'عرض خاص', 'brochures'], ['ar', 'QA brochure', 'brochures'], ['en', 'QA brochure', 'folders'], ['ar', 'QA brochure', 'folders']]) {
      const ctx = await newContext(browser);
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const page = await openEditor(ctx, srv.base, product);
      await page.click('.tools [data-flyout="text"]');
      await page.click('#text-presets [data-i="0"]');
      await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.type === 'i-text'));
      // Typed in the text box, as a customer does.
      await page.waitForSelector('#p-text');
      await page.fill('#p-text', words);
      await page.waitForTimeout(600);
      const res = await page.evaluate(() => {
        const { canvas, st } = window.__editor;
        const o = canvas.getObjects().find((x) => x.type === 'i-text');
        const r = o.getBoundingRect(true, true);
        const a = st.product.sides.find((s) => s.id === st.side).printArea;
        const z = document.documentElement.lang === 'ar' && a.readyZoneRtl ? a.readyZoneRtl : a.readyZone;
        return { text: o.text, left: r.left, right: r.left + r.width, a, zone: [a.x + a.w * z.x, a.x + a.w * (z.x + z.w)], issues: window.__editor.checkIssues().map((i) => i.key) };
      });
      assert.strictEqual(res.text, words);
      assert.ok(res.left >= res.zone[0] - 1 && res.right <= res.zone[1] + 1, `${product} ${lang}: on its cover panel ${JSON.stringify(res)}`);
      assert.ok(res.left >= res.a.x && res.right <= res.a.x + res.a.w, `${lang}: inside the sheet ${JSON.stringify(res)}`);
      assert.ok(!res.issues.some((k) => /outside|cut|safe/i.test(k)), `${product} ${lang}: ${res.issues}`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
