'use strict';

// Owner's choice (28 Nov): a ready design made on a dark colour keeps it as a printed background on a product printed
// edge to edge (the navy Ramadan designs on the white tablecloth), so the piece looks like the design's picture.
// Elsewhere the design's picture is drawn on a colour the product has.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, newContext, openEditor } = require('./helpers');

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

test('the tablecloth: the navy Ramadan design comes with its navy background, its words stay light', { timeout: 120000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await openEditor(ctx, srv.base, 'tablecloth');
    const r = await page.evaluate(async () => {
      const lib = await POD.api('/api/library?for=editor');
      const d = lib.designs.find((x) => x.id === 'fa-ram-kareem-gold');
      return { found: Boolean(d), color: d && d.color, product: d && d.product };
    });
    assert.ok(r.found, 'the design is offered');
    // Apply it as the Templates panel does.
    await page.evaluate(async () => {
      const ed = window.__editor;
      const lib = await POD.api('/api/library?for=editor');
      const d = lib.designs.find((x) => x.id === 'fa-ram-kareem-gold');
      await ed.useTemplateEntry({ design: d });
    });
    await page.waitForTimeout(500);
    const objs = await page.evaluate(() => window.__editor.canvas.getObjects().map((o) => ({ type: o.type, name: o.name, fill: o.fill })));
    assert.strictEqual(objs[0].name, 'Background', 'a background at the back');
    assert.ok(/^#1|^#2|^#0/i.test(objs[0].fill), `dark: ${objs[0].fill}`);
    const word = objs.find((o) => o.type === 'i-text' || o.type === 'textbox');
    assert.ok(word && !/^#16181d$/i.test(String(word.fill)), `the words are not turned dark (${word && word.fill})`);
  } finally {
    await ctx.close();
  }
});

test('a product with its own colours (a white mug only) gets no background added', { timeout: 120000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await openEditor(ctx, srv.base, 'mug');
    await page.evaluate(async () => {
      const ed = window.__editor;
      const lib = await POD.api('/api/library?for=editor');
      const d = lib.designs.find((x) => x.id === 'fa-ram-kareem-gold');
      await ed.useTemplateEntry({ design: d });
    });
    await page.waitForTimeout(500);
    const names = await page.evaluate(() => window.__editor.canvas.getObjects().map((o) => o.name));
    assert.ok(!names.includes('Background'));
  } finally {
    await ctx.close();
  }
});
