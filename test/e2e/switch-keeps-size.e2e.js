'use strict';

// One design on several products (owner's decision, 29 Nov 2026: #73, stage A). Switching product always fits the
// design from where it was first placed, never from the product before: it shrank at every switch (a phone case's
// tall area made it smaller and it never grew back; after 16 switches it was a dot, and back on the kids' T-shirt the
// side was empty). A change made after a switch is what the next switch starts from.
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

/** A name on the product's front, as the customer would place it, saved like an edit. */
async function addName(page, text) {
  await page.evaluate((s) => {
    const ed = window.__editor;
    const a = ed.st.product.sides[0].printArea;
    const o = new fabric.IText(s, { left: a.x + a.w / 2, top: a.y + a.h / 2, originX: 'center', originY: 'center', fontSize: 40, fill: '#000', fontFamily: 'Montserrat' });
    ed.canvas.add(o);
    ed.canvas.setActiveObject(o);
    ed.canvas.fire('object:modified', { target: o });
  }, text);
  await page.waitForFunction(() => (window.__editor.st.designs.front || []).length === 1);
}
/** The name's size and place on the canvas now. */
const box = (page) => page.evaluate(() => {
  const o = window.__editor.canvas.getObjects().find((x) => x.type === 'i-text');
  return o ? { w: o.getScaledWidth(), h: o.getScaledHeight(), x: o.left, y: o.top } : null;
});
async function switchTo(page, id) {
  await page.selectOption('#product-select', id);
  // (A product without room for a side asks in the page; none of these does: the name is on the front.)
  await page.waitForFunction((p) => window.__editor.st.product.id === p && !window.__editor.st.switching, id, { timeout: 20000 });
}
const near = (a, b, what) => {
  for (const k of ['w', 'h', 'x', 'y']) assert.ok(Math.abs(a[k] - b[k]) <= 1, `${what}: ${k} ${a[k]} vs ${b[k]}`);
};

test('kids\' T-shirt → phone case → poster → T-shirt: the same size as straight onto the T-shirt; back on the kids\' T-shirt, as at the start', { timeout: 120000 }, async () => {
  const ctx = await newContext(browser);
  try {
    // Straight from the kids' T-shirt onto the T-shirt: the size to expect.
    const once = await openEditor(ctx, srv.base, 'kidstee', '&color=white');
    await addName(once, 'Laila');
    await switchTo(once, 'tshirt');
    const straight = await box(once);
    await once.close();

    const page = await openEditor(ctx, srv.base, 'kidstee', '&color=white');
    await addName(page, 'Laila');
    const start = await box(page);
    for (const id of ['phonecase', 'poster']) {
      await switchTo(page, id);
      assert.ok(await box(page), `the name is on the ${id}`);
    }
    await switchTo(page, 'tshirt');
    near(await box(page), straight, 'on the T-shirt after three switches');
    // Many more switches change nothing.
    for (const id of ['phonecase', 'mug', 'phonecase', 'poster', 'phonecase']) await switchTo(page, id);
    await switchTo(page, 'kidstee');
    const back = await box(page);
    assert.ok(back, 'back on the kids\' T-shirt: not empty');
    near(back, start, 'back on the kids\' T-shirt');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('a change made after a switch is what the next switch starts from', { timeout: 90000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await openEditor(ctx, srv.base, 'kidstee', '&color=white');
    await addName(page, 'Omar');
    await switchTo(page, 'tshirt');
    // Made bigger on the T-shirt.
    await page.evaluate(() => {
      const ed = window.__editor;
      const o = ed.canvas.getObjects().find((x) => x.type === 'i-text');
      o.set({ scaleX: o.scaleX * 1.5, scaleY: o.scaleY * 1.5 });
      o.setCoords();
      ed.canvas.fire('object:modified', { target: o });
    });
    await page.waitForFunction(() => window.__editor.st.origin == null);
    const bigger = await box(page);
    await switchTo(page, 'phonecase');
    await switchTo(page, 'tshirt');
    near(await box(page), bigger, 'the T-shirt again: as it was changed');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('a design on the back and a product with no room for it: asked in the page; switching back brings the back again', { timeout: 90000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await openEditor(ctx, srv.base, 'tshirt', '&color=white&size=M');
    const boxes = [];
    page.on('dialog', (d) => boxes.push(d.message()));
    await addName(page, 'FRONT');
    await page.evaluate(() => document.querySelector('[data-side="back"]').click());
    await page.waitForFunction(() => window.__editor.st.side === 'back');
    await page.evaluate(() => {
      const ed = window.__editor;
      const a = ed.st.product.sides[1].printArea;
      const o = new fabric.IText('BACK', { left: a.x + a.w / 2, top: a.y + a.h / 2, originX: 'center', originY: 'center', fontSize: 30, fill: '#000', fontFamily: 'Montserrat' });
      ed.canvas.add(o);
      ed.canvas.fire('object:modified', { target: o });
    });
    await page.waitForFunction(() => (window.__editor.st.designs.back || []).length === 1);
    await page.selectOption('#product-select', 'mug');
    await page.waitForSelector('dialog.pod-ask[open]');
    // (The keyboard is on "stay", the safe answer.)
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-ask-no')), true);
    await page.click('dialog.pod-ask [data-ask-yes]');
    await page.waitForFunction(() => window.__editor.st.product.id === 'mug' && !window.__editor.st.switching);
    assert.strictEqual((await page.evaluate(() => Object.values(window.__editor.st.designs).flat().length)), 1, 'only the front on the mug');
    await switchTo(page, 'hoodie');
    assert.strictEqual(await page.evaluate(() => (window.__editor.st.designs.back || []).length), 1, 'the back is back on the hoodie');
    assert.deepStrictEqual(boxes, [], 'no browser box');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
