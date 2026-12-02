'use strict';

// Issue #6: the window stickers' own ready design (a white leaf logo, as in the product photo) opens on clear vinyl
// with no "will hardly show" warning, and white art on white vinyl is still warned about.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, newContext, openEditor } = require('./helpers');

test('window stickers: the photo design opens clean on clear vinyl', { timeout: 120000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const ctx = await newContext(browser);
    const issues = async (color) => {
      const page = await openEditor(ctx, srv.base, 'windowstickers', `&library=ph-windowstickers&color=${color}`);
      await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.type === 'group' || o.type === 'image'), null, { timeout: 30000 });
      await page.waitForTimeout(500);
      const out = await page.evaluate(() => ({ color: window.__editor.st.color, keys: window.__editor.checkIssues().map((i) => i.key) }));
      assert.deepStrictEqual(page.errors, []);
      await page.close();
      return out;
    };
    for (const color of ['clear', 'clearin']) {
      const r = await issues(color);
      assert.ok(!r.keys.includes('check.inkOnColour'), `${color}: no "hardly shows" warning (${r.keys.join(', ')})`);
    }
    const white = await issues('white');
    assert.ok(white.keys.includes('check.inkOnColour'), 'white art on white vinyl is still warned about');
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});
