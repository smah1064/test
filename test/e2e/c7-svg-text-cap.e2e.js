'use strict';

// Code check (#210), batch 5: the picture of a styled text in the SVG print file is capped like the print PNG
// (fabric 5 toDataURL({ multiplier }) has no limit; over iPhone Safari's 16.7 million pixels the canvas is blank).
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, newContext, openEditor } = require('./helpers');

let srv;
let browser;
test.before(async () => {
  srv = await startServer();
  const { chromium } = loadPlaywright();
  browser = await chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('a big boxed or curved text on the biggest print (tablecloth, 55 in) gets an SVG picture of at most 16 million pixels', { timeout: 90000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await openEditor(ctx, srv.base, 'tablecloth');
    const sizes = await page.evaluate(() => {
      const ed = window.__editor;
      const c = ed.canvas;
      fabric.Text.prototype.svgUnitsPerInch = 280 / 55.1; // the tablecloth's own scale, as the editor sets it
      const out = [];
      for (const style of [{ backgroundColor: '#ffd43b' }, { curve: 40 }]) {
        // Two lines across the cloth: 45.7 million pixels before the cap.
        const t = new fabric.IText('Ramadan\nKareem', { left: 110, top: 200, fontSize: 60, fontFamily: 'Arial', fill: '#123456', ...style });
        t.set({ scaleX: 270 / t.width, scaleY: 270 / t.width });
        c.add(t);
        const svg = t.toSVG();
        c.remove(t);
        const m = /href="data:image\/png;base64,([^"]+)"/.exec(svg);
        if (!m) { out.push({ style, none: true }); continue; }
        const head = atob(m[1].slice(0, 44));
        const num = (i) => ((head.charCodeAt(i) << 24) | (head.charCodeAt(i + 1) << 16) | (head.charCodeAt(i + 2) << 8) | head.charCodeAt(i + 3)) >>> 0;
        out.push({ style, w: num(16), h: num(20) });
      }
      return out;
    });
    for (const s of sizes) {
      const what = JSON.stringify(s.style);
      assert.ok(!s.none, `${what}: the text is drawn as a picture in the SVG`);
      assert.ok(s.w * s.h <= 16e6, `${what}: ${s.w} x ${s.h} = ${(s.w * s.h / 1e6).toFixed(1)} million pixels`);
      assert.ok(s.w <= 8000 && s.h <= 8000, `${what}: at most 8000 px a side (${s.w} x ${s.h})`);
      assert.ok(s.w * s.h > 4e6, `${what}: still a sharp print picture (${s.w} x ${s.h})`);
    }
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
