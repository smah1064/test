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
  // (Whatever the product's first side is called: the phone case's only side is "back".)
  await page.waitForFunction(() => (window.__editor.st.designs[window.__editor.st.product.sides[0].id] || []).length === 1);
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

// ---- #97 (UI/UX test, 30 Nov 2026): what the switch is built on ----
/** How much of the print area the name fills (by its larger share), and whether it is inside it. */
const fill = (page) => page.evaluate(() => {
  const o = window.__editor.canvas.getObjects().find((x) => x.type === 'i-text');
  const a = window.__editor.rects().trim;
  if (!o) return null;
  const w = o.getScaledWidth();
  const h = o.getScaledHeight();
  return { share: Math.max(w / a.w, h / a.h), inside: o.left - w / 2 >= a.x - 0.5 && o.left + w / 2 <= a.x + a.w + 0.5 && o.top - h / 2 >= a.y - 0.5 && o.top + h / 2 <= a.y + a.h + 0.5, text: o.text };
});

test('the size does not depend on the product the design was started on: from the mug or the phone case, it fills the same share', { timeout: 120000 }, async () => {
  const ctx = await newContext(browser);
  try {
    for (const start of ['mug', 'phonecase']) {
      const page = await openEditor(ctx, srv.base, start);
      await addName(page, 'Laila');
      // (Made to fill most of the area's height, as a customer's design does.)
      await page.evaluate(() => {
        const ed = window.__editor;
        const o = ed.canvas.getObjects().find((x) => x.type === 'i-text');
        const a = ed.rects().trim;
        const k = Math.min((a.w * 0.8) / o.getScaledWidth(), (a.h * 0.8) / o.getScaledHeight());
        o.set({ scaleX: o.scaleX * k, scaleY: o.scaleY * k });
        o.setCoords();
        ed.canvas.fire('object:modified', { target: o });
      });
      await page.waitForFunction(() => window.__editor.st.origin == null);
      const before = await fill(page);
      assert.ok(Math.abs(before.share - 0.8) < 0.02, `${start}: fills 80% (${before.share})`);
      for (const id of ['tshirt', 'poster', 'cushion', 'kidstee']) {
        await switchTo(page, id);
        const f = await fill(page);
        // (Area to area it was about a third from the mug, about half from the phone case.)
        assert.ok(Math.abs(f.share - 0.8) < 0.02, `${start} → ${id}: the same share of the area (${f.share})`);
        assert.ok(f.inside, `${start} → ${id}: inside the print area`);
      }
      assert.deepStrictEqual(page.errors, []);
      await page.close();
    }
  } finally {
    await ctx.close();
  }
});

/** A T-shirt with FRONT on its front and BACK on its back. */
async function twoSided(ctx) {
  const page = await openEditor(ctx, srv.base, 'tshirt', '&color=white&size=M');
  page.boxes = [];
  page.on('dialog', (d) => page.boxes.push(d.message()));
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
  return page;
}
const texts = (page) => page.evaluate(() => Object.fromEntries(Object.entries(window.__editor.st.designs).map(([k, v]) => [k, (v || []).map((o) => o.text).join()])));

test('a front-and-back design on a one-sided product: the front goes on it, the back is asked about (the phone case\'s side is called "back")', { timeout: 90000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await twoSided(ctx);
    await page.selectOption('#product-select', 'phonecase');
    await page.waitForSelector('dialog.pod-ask[open]');
    const q = await page.textContent('dialog.pod-ask');
    assert.match(q, /your Back design/, q);
    assert.match(q, /kept if you go back/, q);
    await page.click('dialog.pod-ask [data-ask-yes]');
    await page.waitForFunction(() => window.__editor.st.product.id === 'phonecase' && !window.__editor.st.switching);
    assert.deepStrictEqual(await texts(page), { back: 'FRONT' }, 'the case carries the front');
    assert.deepStrictEqual(page.boxes, []);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('a side left off is kept through an edit: back on a product with room, it is there again', { timeout: 120000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await twoSided(ctx);
    await page.selectOption('#product-select', 'mug');
    await page.waitForSelector('dialog.pod-ask[open]');
    await page.click('dialog.pod-ask [data-ask-yes]');
    await page.waitForFunction(() => window.__editor.st.product.id === 'mug' && !window.__editor.st.switching);
    // The message says the same as the question: kept.
    assert.match(await page.textContent('#toast-root'), /kept if you go back/);
    // An edit on the mug (the name changed): the back was lost here before.
    await page.evaluate(() => {
      const ed = window.__editor;
      const o = ed.canvas.getObjects().find((x) => x.type === 'i-text');
      o.set({ text: 'FRONT 2' });
      ed.canvas.fire('object:modified', { target: o });
    });
    await page.waitForFunction(() => window.__editor.st.origin == null);
    // To the phone case first (one side: still no room, and not asked about again), then the T-shirt.
    await switchTo(page, 'phonecase');
    assert.strictEqual(await page.$('dialog.pod-ask'), null, 'not asked twice about the same side');
    await switchTo(page, 'tshirt');
    assert.deepStrictEqual(await texts(page), { front: 'FRONT 2', back: 'BACK' });
    // Everything taken off: a new start, nothing comes back later.
    assert.deepStrictEqual(page.boxes, []);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('the colour is kept across products: by its id, its name or the lightest; never a dark one nobody chose', { timeout: 120000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await openEditor(ctx, srv.base, 'kidstee', '&color=white');
    await addName(page, 'Laila');
    const colour = () => page.evaluate(() => window.__editor.st.colorId);
    const seen = {};
    for (const id of ['mug', 'phonecase', 'poster', 'notebook', 'hoodie', 'caketopper', 'tshirt', 'kidstee']) {
      await switchTo(page, id);
      seen[id] = await colour();
    }
    // (The poster came out black after the clear phone case, and black stayed to the end. The hoodie has no white:
    // its lightest. The cake topper's are materials: its own first.)
    assert.deepStrictEqual(seen, { mug: 'white', phonecase: 'clear', poster: 'white', notebook: 'white', hoodie: 'cream', caketopper: 'gold', tshirt: 'white', kidstee: 'white' });
    // A colour the customer picks is the one kept from then on.
    await page.evaluate(() => document.querySelector('[data-color="black"]').click());
    await page.waitForFunction(() => window.__editor.st.colorId === 'black');
    await switchTo(page, 'notebook');
    assert.strictEqual(await colour(), 'black');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('the sheet\'s hook: openOn says what happened; the design carries the colour it was made on', { timeout: 90000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await openEditor(ctx, srv.base, 'kidstee', '&color=white');
    await addName(page, 'Laila');
    const open = (id) => page.evaluate((p) => window.POD_EDITOR_MORE.openOn(p), id);
    assert.strictEqual(await open('nothing-like-this'), 'unknown');
    assert.strictEqual(await open('kidstee'), 'stayed');
    assert.deepStrictEqual(await page.evaluate(() => Promise.all([window.POD_EDITOR_MORE.openOn('mug'), window.POD_EDITOR_MORE.openOn('poster')])), ['switched', 'busy']);
    const d = await page.evaluate(() => window.POD_EDITOR_MORE.design());
    assert.strictEqual(d.productId, 'kidstee');
    assert.strictEqual(d.colorId, 'white');
    assert.strictEqual(d.colorHex, '#ffffff');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
