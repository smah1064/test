'use strict';

/*
 * #306 (3D raised gloss, «لمعة بارزة 3D»), stage B1: the editor's gloss parts, in a real browser.
 *
 * What this guards (the approved build file points 1 to 6, 5 Dec 2026):
 *  - the switch is the catalogue: with the server's switch off there is no gloss row, no «لمعة» half, no tint, and the design
 *    saved at add to cart has no gloss keys and no gloss option (old designs stay byte for byte the same);
 *  - turning gloss on: the paper and the lamination are set to matte, a toast with Undo says so and Undo puts all three back, the
 *    price shown is the base plus the gloss price (the lamination is not added), greyed choices are aria-disabled and tapping
 *    one changes nothing (it shows its reason);
 *  - the «لمعة» half only on sides that take gloss; the folded Inside says why it cannot;
 *  - the Gloss layer: a tap on a printed text or logo sets `gloss` on that same object, a photo cannot, printed things cannot be
 *    dragged there, the flag survives a move on the Print layer, a delete and Undo; a shape drawn there is gloss-only and prints
 *    no ink; visiting the layer saves nothing different (opacity, lock flags);
 *  - a design with gloss is added to the cart (matte paper and lamination, glossed flags saved) and the server accepts it;
 *  - nothing scrolls sideways, the new touch targets are 44 px on a phone, no page errors.
 * Run: PREVIEW_LOCK=off node --test test/e2e/gloss-editor.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, installPageHelpers } = require('./helpers');

/** A phone (360 wide, touch) or a computer (1366), in the given language; page errors are collected on `page.errors`. */
async function open(browser, srv, { product = 'bizcards', lang = 'en', phone = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => {
    try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ }
    // (The "please check" sheet is answered "add anyway", as every editor test does.)
    document.addEventListener('DOMContentLoaded', () => {
      const box = document.getElementById('check-ask');
      if (box) new MutationObserver(() => { if (!box.hidden) document.getElementById('check-ask-add').click(); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
    });
  }, lang);
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?product=${product}`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  return { ctx, page };
}

/** A card with a name, a title, a number, a round PNG logo (transparent border) and an opaque photo, all inside the print area. */
async function seed(page) {
  await page.evaluate(async () => {
    const E = window.__editor;
    const c = E.canvas;
    const ar = localStorage.getItem('pod-lang') === 'ar';
    const r = E.rects().trim;
    const text = (s, o) => new fabric.IText(s, Object.assign({ fontFamily: ar ? 'Cairo' : 'Montserrat', fill: '#1b2230', originX: 'left', originY: 'top' }, o));
    c.add(
      text(ar ? 'منة حسن' : 'Menna Hassan', { left: r.x + r.w * 0.38, top: r.y + r.h * 0.1, fontSize: r.w * 0.06, fontWeight: 'bold', name: 'name' }),
      text(ar ? 'مديرة الاستوديو' : 'Studio lead', { left: r.x + r.w * 0.38, top: r.y + r.h * 0.42, fontSize: r.w * 0.036, name: 'title' }),
    );
    const png = (fn) => { const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200; fn(cv.getContext('2d')); return cv.toDataURL('image/png'); };
    const logoUrl = png((x) => { x.fillStyle = '#1b2230'; x.beginPath(); x.arc(100, 100, 90, 0, 7); x.fill(); });
    const photoUrl = png((x) => { const g = x.createLinearGradient(0, 0, 200, 200); g.addColorStop(0, '#e8b88a'); g.addColorStop(1, '#6f8fb5'); x.fillStyle = g; x.fillRect(0, 0, 200, 200); });
    const img = (url, o) => new Promise((res) => fabric.Image.fromURL(url, (i) => { i.set(o); res(i); }));
    const s = (r.w * 0.2) / 200;
    c.add(await img(logoUrl, { left: r.x + r.w * 0.1, top: r.y + r.h * 0.12, scaleX: s, scaleY: s, name: 'Logo', originX: 'left', originY: 'top' }), await img(photoUrl, { left: r.x + r.w * 0.1, top: r.y + r.h * 0.6, scaleX: s, scaleY: s, name: 'Photo', originX: 'left', originY: 'top' }));
    // (Origin top-left, like the texts: with Fabric's default centre origin the logo's box began on the trim line, inside the no-gloss edge band that stage B2 now checks.)
    c.discardActiveObject();
    c.requestRenderAll();
  });
}
/** Where an element is on the page (its centre), for a real tap or click. */
const pointOf = (page, name) => page.evaluate((n) => {
  const c = window.__editor.canvas;
  const p = c.getObjects().find((x) => x.name === n).getCenterPoint();
  const v = c.viewportTransform;
  const r = c.upperCanvasEl.getBoundingClientRect();
  return { x: r.left + p.x * v[0] + v[4], y: r.top + p.y * v[3] + v[5] };
}, name);
const tap = async (page, name, phone) => { const p = await pointOf(page, name); if (phone) await page.touchscreen.tap(p.x, p.y); else await page.mouse.click(p.x, p.y); await page.waitForTimeout(200); };
const flags = (page, name) => page.evaluate((n) => { const o = window.__editor.canvas.getObjects().find((x) => x.name === n); return { gloss: o.gloss, glossOnly: o.glossOnly, left: o.left, top: o.top, scaleX: o.scaleX, angle: o.angle }; }, name);
const arDigits = (s) => Number(String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d]/g, ''));
const openSheet = async (page) => { if (!(await page.isVisible('#prod-options'))) await page.click('[data-sheet="product"]'); await page.waitForSelector('#prod-options', { state: 'visible' }); await page.waitForTimeout(250); };
const closeSheet = async (page) => { if (await page.isVisible('#sheet-close')) await page.click('#sheet-close'); await page.waitForTimeout(400); };
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.scrollWidth <= window.innerWidth + 1);
/** What the editor sends to the server when the design is added to the cart. */
async function addAndCapture(page) {
  let body = null;
  page.on('request', (rq) => { if (rq.method() === 'POST' && /\/api\/designs$/.test(rq.url())) body = JSON.parse(rq.postData()); });
  await page.click('#add-to-cart');
  await page.waitForURL(/\/cart/, { timeout: 60000 });
  return body;
}

test('#306 switch off: no gloss row, no «لمعة» half, and the saved design has no gloss keys', { timeout: 240000 }, async () => {
  const srv = await startServer(); // (raisedGloss off, the shop's default)
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const [product, lang, phone] of [['bizcards', 'ar', true], ['foldedcards', 'en', false]]) {
      const { ctx, page } = await open(browser, srv, { product, lang, phone });
      assert.strictEqual(await page.evaluate(() => window.__editor.glossCfg()), null, `${product}: no gloss setup`);
      assert.strictEqual(await page.evaluate(() => (window.__editor.st.product.options || []).some((o) => o.id === 'gloss')), false);
      await seed(page);
      if (phone) await openSheet(page);
      assert.strictEqual(await page.locator('.gloss-field, .gloss-off, .gloss-chip').count(), 0, `${product}: no gloss row, no greyed chip`);
      assert.strictEqual(await page.isVisible('#method-pill'), false);
      assert.strictEqual(await page.isVisible('#method-field'), false);
      assert.strictEqual(await page.isVisible('#gloss-note'), false);
      assert.strictEqual(await page.evaluate(() => document.body.classList.contains('gloss-page')), false);
      assert.strictEqual(await page.evaluate(() => { window.__editor.setGlossLayer(true); return window.__editor.st.glossLayer; }), false, 'the layer cannot be opened');
      if (phone) await closeSheet(page);
      const body = await addAndCapture(page);
      assert.ok(body && body.sides.front.editor.objects.length >= 4, 'the design was sent');
      assert.ok(body.sides.front.editor.objects.every((o) => !('gloss' in o) && !('glossOnly' in o)), `${product}: no gloss key on any object`);
      assert.ok(!JSON.stringify(body.options || {}).includes('gloss'), `${product}: no gloss option sent`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('#306 turning gloss on (Arabic phone): matte paper and lamination, toast with Undo, price, greyed choices', { timeout: 240000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true });
    await seed(page);
    await openSheet(page);
    // Start from glossy paper and no lamination.
    await page.click('#swatches [data-color="gloss"]');
    await page.waitForFunction(() => window.__editor.st.colorId === 'gloss');
    await openSheet(page);
    const base = arDigits(await page.textContent('#price'));
    assert.strictEqual(await page.locator('.gloss-field .gloss-chip').count(), 3);
    assert.match(await page.textContent('.gloss-field label'), /لمعة بارزة/);
    assert.match(await page.textContent('.gloss-field .gloss-sub'), /سبوت يو في/);
    assert.ok((await page.textContent('.gloss-field .gloss-help')).includes('شفافة'), 'the help line shows while off');
    // The chips are three columns of 44 px or more (name over price).
    for (const b of await page.locator('.gloss-field .gloss-chip').all()) assert.ok((await b.boundingBox()).height >= 43.5, 'a gloss chip is 44 px high');
    assert.strictEqual(await page.locator('.gloss-field .gloss-chip .gc-price').first().evaluate((e) => getComputedStyle(e).display), 'block', 'name over price on a phone');

    await page.click('.gloss-chip[data-choice="both"]');
    await page.waitForFunction(() => window.__editor.st.colorId === 'matte' && window.__editor.st.options.lamination === 'matte');
    await page.waitForSelector('#toast-root .toast-action');
    const toast = await page.textContent('#toast-root .toast');
    assert.match(toast, /خلّينا الورق والسلوفان مط عشان اللمعة/);
    assert.ok((await page.locator('.toast-action').boundingBox()).height >= 43.5, 'Undo is a 44 px target');
    assert.ok(arDigits(await page.textContent('#price')) - base === 230, `the price is base + 230 (lamination not added): ${base} -> ${await page.textContent('#price')}`);
    assert.ok((await page.textContent('.gloss-days')).includes('بينتج مخصوص ليك'), 'no days: «بينتج مخصوص ليك.»');
    assert.ok(!/أيام|يوم/.test(await page.textContent('.gloss-field')), 'no word about days');
    // Greyed: the other laminations (aria-disabled, tag, no price) and the papers.
    const off = page.locator('#prod-options .chip.gloss-off');
    assert.strictEqual(await off.count(), 2);
    for (const b of await off.all()) {
      assert.strictEqual(await b.getAttribute('aria-disabled'), 'true');
      assert.ok((await b.textContent()).includes('مش مع اللمعة'));
      assert.ok(!/ج\.م|\+/.test(await b.textContent()), 'no price on a greyed chip');
      assert.ok((await b.boundingBox()).height >= 43.5);
    }
    assert.ok(!/ج\.م|\+/.test(await page.textContent('#prod-options .chip[data-opt="lamination"][data-choice="matte"]')), 'matte shows no price while gloss is on');
    assert.ok((await page.textContent('#prod-options')).includes('السلوفان المط داخل في السعر'));
    assert.strictEqual(await page.locator('#swatches .swatch.gloss-off').count(), 2);
    assert.ok((await page.textContent('#gloss-paper-why')).includes('أبيض لامع وكرافت'), await page.textContent('#gloss-paper-why'));
    // Tapping a greyed chip or swatch changes nothing and says why.
    await off.first().click({ force: true }); // (Playwright treats aria-disabled as not enabled; a real finger taps it)
    assert.strictEqual(await page.evaluate(() => window.__editor.st.options.lamination), 'matte');
    assert.ok((await page.textContent('#toast-root')).includes('اللمعة بتبان وبتلزق أحسن على السطح المط'));
    await page.locator('#swatches .swatch.gloss-off').first().click({ force: true });
    assert.strictEqual(await page.evaluate(() => window.__editor.st.colorId), 'matte');
    assert.ok((await page.textContent('#toast-root')).includes('أبيض لامع وكرافت'));
    assert.ok(await noSideways(page), 'nothing scrolls sideways with the sheet open');
    // Undo puts the option, the paper and the lamination back.
    await page.evaluate(() => { document.querySelectorAll('.toast-action').forEach((b) => b.click()); });
    await page.waitForFunction(() => window.__editor.st.colorId === 'gloss');
    const back = await page.evaluate(() => ({ options: window.__editor.st.options, color: window.__editor.st.colorId, cfg: window.__editor.glossCfg().on }));
    assert.strictEqual(back.cfg, false);
    assert.ok(!back.options.gloss && !back.options.lamination, JSON.stringify(back));
    assert.strictEqual(await page.locator('.chip.gloss-off, .swatch.gloss-off').count(), 0, 'the greyed choices come back');
    assert.strictEqual(arDigits(await page.textContent('#price')), base);
    // Gloss on from matte paper with matte lamination: nothing to change, so no toast.
    await page.click('#swatches [data-color="matte"]');
    await page.waitForFunction(() => window.__editor.st.colorId === 'matte');
    await page.click('#prod-options .chip[data-opt="lamination"][data-choice="matte"]');
    await page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove()));
    await page.click('.gloss-chip[data-choice="front"]');
    await page.waitForTimeout(500);
    assert.strictEqual(await page.locator('#toast-root .toast-action').count(), 0, 'no toast when nothing had to change');
    // Turning it off: the greyed choices return; paper and lamination stay.
    await page.click('.gloss-chip[data-choice="none"]');
    await page.waitForTimeout(300);
    assert.strictEqual(await page.locator('.chip.gloss-off').count(), 0);
    assert.strictEqual(await page.evaluate(() => `${window.__editor.st.colorId}/${window.__editor.st.options.lamination}/${'gloss' in window.__editor.st.options}`), 'matte/matte/false');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('#306 the price (English computer): base + gloss, lamination not added; chips inline', { timeout: 120000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seed(page);
    const money = async () => Number((await page.textContent('#price')).replace(/[^\d.]/g, ''));
    const base = await money();
    await page.click('#prod-options .chip[data-opt="lamination"][data-choice="matte"]');
    assert.strictEqual((await money()) - base, 60, 'matte lamination alone is +60');
    await page.click('.gloss-chip[data-choice="both"]');
    await page.waitForTimeout(400);
    assert.strictEqual((await money()) - base, 230, 'with gloss: +230 and the lamination is inside it');
    const chip = page.locator('.gloss-chip[data-choice="both"]');
    assert.match(await chip.textContent(), /Both sides\s*\+EGP\s230/);
    assert.strictEqual(await page.locator('.gloss-chip .gc-price').first().evaluate((e) => getComputedStyle(e).display), 'inline', 'price inline on a computer');
    await page.click('.gloss-chip[data-choice="front"]');
    assert.strictEqual((await money()) - base, 180);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('#306 the «لمعة» half only on sides that take gloss; the folded Inside says why', { timeout: 240000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    // Business cards, Front only: the half is on the Front, not on the Back.
    let { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true });
    await seed(page);
    assert.strictEqual(await page.isVisible('#method-pill'), false, 'no switch while gloss is off');
    await openSheet(page);
    await page.click('.gloss-chip[data-choice="front"]');
    await closeSheet(page);
    assert.strictEqual(await page.isVisible('#method-pill'), true);
    const halves = await page.locator('#method-pill [data-method]').allTextContents();
    assert.deepStrictEqual(halves.map((x) => x.trim()), ['طباعة', 'لمعة']);
    for (const b of await page.locator('#method-pill [data-method]').all()) assert.ok((await b.boundingBox()).height >= 43.5, 'a half is 44 px high');
    assert.ok(!/ج\.م|\+/.test(await page.textContent('#method-pill')), 'no price on a half');
    assert.match(await page.textContent('#gloss-note'), /اللمعة شغالة على الوش الأمامي. دوس لمعة عشان تختار إيه اللي يلمع/, 'the print note right after the sheet closes');
    await page.click('#side-tabs [data-side="back"]');
    await page.waitForTimeout(400);
    assert.strictEqual(await page.isVisible('#method-pill'), false, 'the Back takes no gloss when only the Front was chosen');
    await page.click('#side-tabs [data-side="front"]');
    await page.waitForTimeout(300);
    // The layer follows a side change to a side that takes gloss, and drops otherwise.
    await page.click('#method-pill [data-method="gloss"]');
    assert.strictEqual(await page.evaluate(() => window.__editor.st.glossLayer), true);
    await page.click('#side-tabs [data-side="back"]');
    await page.waitForTimeout(400);
    assert.strictEqual(await page.evaluate(() => window.__editor.st.glossLayer), false, 'dropped to Print on a side without gloss');
    await openSheet(page);
    await page.click('.gloss-chip[data-choice="both"]');
    await closeSheet(page);
    await page.click('#side-tabs [data-side="front"]');
    await page.waitForTimeout(300);
    await page.click('#method-pill [data-method="gloss"]');
    await page.click('#side-tabs [data-side="back"]');
    await page.waitForTimeout(400);
    assert.strictEqual(await page.evaluate(() => window.__editor.st.glossLayer), true, 'kept when the new side takes gloss too');
    assert.strictEqual(await page.isVisible('#method-pill'), true);
    // Turning the option off ends the layer.
    await openSheet(page);
    await page.click('.gloss-chip[data-choice="none"]');
    assert.strictEqual(await page.evaluate(() => window.__editor.st.glossLayer), false);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();

    // Folded cards: the Cover takes gloss, the Inside never does.
    ({ ctx, page } = await open(browser, srv, { product: 'foldedcards', lang: 'ar', phone: true }));
    await seed(page);
    await openSheet(page);
    assert.strictEqual(await page.locator('.gloss-field .gloss-chip').count(), 2, 'none and cover');
    await page.click('.gloss-chip[data-choice="cover"]');
    assert.ok((await page.textContent('.gloss-field')).includes('السلوفان المط داخل في السعر'), 'no lamination rule: the included line is under the gloss row');
    await closeSheet(page);
    assert.strictEqual(await page.isVisible('#method-pill'), true, 'the Cover has the switch');
    await page.click('#side-tabs [data-side="back"]');
    await page.waitForTimeout(400);
    assert.strictEqual(await page.isVisible('#method-pill'), false, 'the Inside has no «لمعة» half');
    assert.strictEqual(await page.isVisible('#gloss-inside-note'), true);
    assert.match(await page.textContent('#gloss-inside-note'), /الوش ده مش بياخد لمعة: ده الوش اللي من جوه\./);
    assert.ok(await noSideways(page));
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
    // English computer: the same reason is under the gloss row.
    ({ ctx, page } = await open(browser, srv, { product: 'foldedcards', lang: 'en' }));
    await seed(page);
    await page.click('.gloss-chip[data-choice="cover"]');
    await page.click('#side-tabs [data-side="back"]');
    await page.waitForTimeout(400);
    assert.ok((await page.textContent('.gloss-field')).includes("This side can't take gloss: it is the inside page."));
    assert.strictEqual(await page.isVisible('#method-field'), false);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

/** Runs the Gloss-layer story on a phone (Arabic) or a computer (English). */
async function glossLayerStory(browser, srv, { phone, lang }) {
  const { ctx, page } = await open(browser, srv, { lang, phone });
  await seed(page);
  if (phone) await openSheet(page);
  await page.click('.gloss-chip[data-choice="both"]');
  if (phone) await closeSheet(page);
  const E = (fn, arg) => page.evaluate(fn, arg);
  const real = () => E(() => JSON.stringify(window.__editor.canvas.toJSON().objects)); // (what a save would hold: Fabric's own list, no extra props)
  const beforeVisit = await real();

  await page.click(phone ? '#method-pill [data-method="gloss"]' : '#method-chips [data-method="gloss"]');
  assert.strictEqual(await E(() => window.__editor.st.glossLayer), true);
  // Nothing glossed yet: the words say so.
  assert.ok((await (phone ? page.textContent('#gloss-note') : page.textContent('#method-note'))).includes(lang === 'ar' ? 'لسه مفيش حاجة بتلمع' : 'Nothing shines yet'));
  // The print is drawn at half strength on this canvas, yet no object's own opacity changed.
  assert.strictEqual(await real(), beforeVisit, 'visiting the Gloss layer changes nothing that would be saved');
  assert.strictEqual(await E(() => window.__editor.canvas.getObjects().every((o) => (o.opacity === undefined || o.opacity === 1))), true);

  // A tap on a text turns its gloss on (the same object), another tap turns it off.
  const idx = await E(() => window.__editor.canvas.getObjects().findIndex((o) => o.name === 'name'));
  await tap(page, 'name', phone);
  assert.strictEqual((await flags(page, 'name')).gloss, true);
  assert.strictEqual(await E((i) => window.__editor.canvas.getObjects().findIndex((o) => o.name === 'name') === i, idx), true, 'the same object, not a copy');
  assert.strictEqual(await E(() => window.__editor.canvas.getObjects().length), 4);
  const tickSel = phone ? '#el-strip [data-gloss-tick]' : '#props [data-gloss-tick]';
  await page.waitForSelector(tickSel);
  assert.strictEqual(await page.locator(tickSel).isChecked(), true, 'the tick row shows its state');
  if (phone) assert.ok((await page.locator('#el-strip .gl-switch').boundingBox()).height >= 43.5, 'the tick row is 44 px');
  assert.ok((await page.textContent(phone ? '#el-strip' : '#props')).includes(lang === 'ar' ? 'اللمعة على ده' : 'Gloss on this'));
  // The tick box does the same as the tap.
  await page.locator(tickSel).uncheck();
  assert.strictEqual((await flags(page, 'name')).gloss, undefined, 'off again: the property is gone, never false');
  await page.locator(tickSel).check();
  assert.strictEqual((await flags(page, 'name')).gloss, true);
  // A tint is drawn: the canvas has violet pixels where the name is (and the print there is faded).
  const violet = await E(() => {
    const c = window.__editor.canvas;
    const cx = c.lowerCanvasEl.getContext('2d');
    const d = cx.getImageData(0, 0, c.lowerCanvasEl.width, c.lowerCanvasEl.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 80 && d[i] < 140 && d[i + 1] < 80 && d[i + 2] > 150 && d[i + 3] > 200) n++;
    return n;
  });
  assert.ok(violet > 50, `the gloss tint is drawn on the canvas (violet pixels: ${violet})`);

  // Printed things cannot be dragged on the Gloss layer.
  const p0 = await pointOf(page, 'name');
  const was = await flags(page, 'name');
  if (phone) {
    await page.evaluate(({ x, y }) => {
      const t = window.__editor.canvas.upperCanvasEl;
      const fire = (type, dx) => t.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x + dx, clientY: y, pointerId: 7, pointerType: 'touch', isPrimary: true }));
      fire('pointerdown', 0); fire('pointermove', 20); fire('pointermove', 60); fire('pointerup', 60);
    }, p0);
  } else {
    await page.mouse.move(p0.x, p0.y); await page.mouse.down(); await page.mouse.move(p0.x + 40, p0.y + 20, { steps: 5 }); await page.mouse.up();
  }
  await page.waitForTimeout(200);
  const after = await flags(page, 'name');
  assert.strictEqual(`${after.left},${after.top}`, `${was.left},${was.top}`, 'a printed text cannot be dragged on the Gloss layer');
  // The lock flags are on while the layer is shown (and not in anything saved: checked at the end).
  assert.strictEqual(await E(() => window.__editor.canvas.getObjects().find((o) => o.name === 'name').lockMovementX), true);

  // A PNG logo with a transparent border can be glossed; a photo cannot.
  await tap(page, 'Logo', phone);
  assert.strictEqual((await flags(page, 'Logo')).gloss, true, 'a logo with a transparent border can shine');
  assert.strictEqual(await E(() => window.__editor.glossKindOf(window.__editor.canvas.getObjects().find((o) => o.name === 'Logo'))), 'logo');
  assert.ok((await page.textContent(phone ? '#el-strip' : '#props')).includes(lang === 'ar' ? 'اللوجو ده بخلفية شفافة' : 'This logo has a transparent background'));
  await E(() => { const E2 = window.__editor; E2.canvas.setActiveObject(E2.canvas.getObjects().find((o) => o.name === 'Photo')); E2.canvas.fire('selection:created'); E2.canvas.requestRenderAll(); });
  await page.waitForSelector(tickSel);
  await page.waitForTimeout(200);
  assert.strictEqual(await E(() => window.__editor.glossKindOf(window.__editor.canvas.getObjects().find((o) => o.name === 'Photo'))), 'photo');
  assert.strictEqual(await page.locator(tickSel).isDisabled(), true, 'the photo tick is disabled');
  assert.strictEqual(await page.locator(`${tickSel}`).evaluate((e) => e.getAttribute('aria-disabled')), 'true');
  assert.ok((await page.textContent(phone ? '#el-strip' : '#props')).includes(lang === 'ar' ? 'الصور مش بتاخد لمعة بارزة' : "Photos can't take raised gloss"));
  assert.strictEqual(await page.locator(`${tickSel}`).evaluate((e) => parseFloat(getComputedStyle(e.closest('.gl-switch')).opacity)), 0.5);
  await tap(page, 'Photo', phone);
  assert.strictEqual((await flags(page, 'Photo')).gloss, undefined, 'tapping a photo changes nothing');

  // The layers panel tags the glossed ones (computer: the Layers flyout).
  if (!phone) {
    await page.click('.tool-layers');
    await page.waitForFunction(() => document.querySelectorAll('.gloss-ltag').length >= 2, null, { timeout: 8000 }).catch(async (e) => { console.log(await page.evaluate(() => document.getElementById('layers').innerText + '|' + JSON.stringify(window.__editor.canvas.getObjects().map((o) => [o.name, o.gloss])))); throw e; }); // (the list is redrawn once the press ends)
    const tags = await page.locator('#layers-dock .gloss-ltag, #layers .gloss-ltag').allTextContents();
    assert.ok(tags.length >= 2 && tags.every((x) => x.trim() === 'Gloss'), JSON.stringify(tags));
  }

  // A shape drawn on the Gloss layer is gloss-only and prints no ink.
  await E(() => { window.__editor.canvas.discardActiveObject(); window.__editor.canvas.requestRenderAll(); });
  const inkOf = async () => E(async () => {
    const blob = await window.__editor.exportPrint(window.__editor.st.product.sides.find((s) => s.id === window.__editor.st.side));
    const px = await window.__t.decode(blob);
    return Math.round(window.__t.ink(px).ink);
  });
  await page.evaluate(installPageHelpers);
  const inkBefore = await inkOf();
  assert.ok(inkBefore > 0, 'the print file has ink');
  if (!phone) await page.click('.tool[data-flyout="shapes"]');
  if (phone) { await page.click('.tool-more'); await page.click('#flyout-more [data-more="shapes"]'); }
  await page.waitForSelector('#shape-grid [data-shape]', { state: 'visible' });
  await page.locator('#shape-grid [data-shape]').first().click();
  await page.waitForTimeout(400);
  const shape = await E(() => { const o = window.__editor.canvas.getObjects().at(-1); return { glossOnly: o.glossOnly, gloss: o.gloss, locked: o.lockMovementX === true, hasControls: o.hasControls }; });
  assert.strictEqual(shape.glossOnly, true, 'a shape added on the Gloss layer is gloss-only');
  assert.notStrictEqual(shape.locked, true, 'a gloss-only shape stays movable');
  const inkAfter = await inkOf();
  assert.strictEqual(inkAfter, inkBefore, `a gloss-only shape prints no ink (${inkBefore} vs ${inkAfter})`);
  assert.strictEqual(await E(() => window.__editor.canvas.getObjects().at(-1).visible), true, 'and is visible again after the export');
  assert.strictEqual(await E(() => window.__editor.st.designs.front ? window.__editor.st.designs.front.some((o) => o.glossOnly) : false), true, 'it is kept in the design');
  // (A side with only gloss-only shapes has no print: the editor says "nothing to check" and sends no side.)
  assert.strictEqual(await E(() => { const E2 = window.__editor; return E2.glossObjects('front').filter((o) => o.glossOnly).length; }), 1);

  // Back to Print: move the glossed name; its gloss moves with it (same object).
  await page.click((phone ? '#method-pill' : '#method-chips') + ' [data-method="print"]');
  assert.strictEqual(await E(() => window.__editor.st.glossLayer), false);
  assert.notStrictEqual(await E(() => window.__editor.canvas.getObjects().find((o) => o.name === 'name').lockMovementX), true, 'the lock flags are given back');
  await E(() => window.__editor.canvas.discardActiveObject());
  if (!phone) {
    const q0 = await pointOf(page, 'name');
    const w0 = await flags(page, 'name');
    await page.mouse.move(q0.x, q0.y); await page.mouse.down(); await page.mouse.move(q0.x + 30, q0.y + 25, { steps: 5 }); await page.mouse.up();
    await page.waitForTimeout(300);
    const w1 = await flags(page, 'name');
    assert.ok(w1.left !== w0.left || w1.top !== w0.top, 'it moves on the Print layer');
    assert.strictEqual(w1.gloss, true, 'and keeps its gloss');
  }
  // Delete it, Undo: it comes back with its gloss.
  await E(() => { const E2 = window.__editor; E2.canvas.setActiveObject(E2.canvas.getObjects().find((o) => o.name === 'name')); });
  await page.keyboard.press('Delete');
  await page.waitForTimeout(300);
  assert.strictEqual(await E(() => window.__editor.canvas.getObjects().some((o) => o.name === 'name')), false, 'deleted');
  await page.click('#undo');
  await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.name === 'name'));
  assert.strictEqual((await flags(page, 'name')).gloss, true, 'Undo brings it back with its gloss');

  // Leaving and coming back: nothing that would be saved changed (no lock flag, no opacity) except what the customer did.
  const savedKeys = await E(() => window.__editor.canvas.toJSON().objects.flatMap((o) => Object.keys(o)).filter((k) => /^lock|hasControls|editable/.test(k)));
  assert.deepStrictEqual(savedKeys, [], 'no lock flag in anything saved');
  await page.click((phone ? '#method-pill' : '#method-chips') + ' [data-method="gloss"]');
  const savedGloss = await E(() => window.__editor.canvas.toJSON().objects.flatMap((o) => Object.keys(o)).filter((k) => /^lock|hasControls|editable/.test(k)));
  assert.deepStrictEqual(savedGloss, [], 'no lock flag in a save made while on the Gloss layer');
  assert.strictEqual(await E(() => window.__editor.canvas.toJSON().objects.every((o) => o.opacity === 1)), true, 'saving there saves the real opacity');
  assert.ok(await noSideways(page), 'nothing scrolls sideways');
  assert.deepStrictEqual(page.errors, []);
  return { ctx, page };
}

test('#306 the Gloss layer (Arabic phone): tap to gloss, photo cannot, locked print, gloss-only shape, Undo', { timeout: 300000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx } = await glossLayerStory(browser, srv, { phone: true, lang: 'ar' });
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('#306 the Gloss layer (English computer): the same story, the panel and the layers list', { timeout: 300000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await glossLayerStory(browser, srv, { phone: false, lang: 'en' });
    // The panel on a computer: heading «Front gloss», the halves, and the note once something shines.
    assert.match(await page.textContent('#method-field label'), /^Front gloss$/);
    assert.deepStrictEqual((await page.locator('#method-chips [data-method]').allTextContents()).map((x) => x.trim()), ['Print', 'Gloss']);
    assert.ok((await page.textContent('#method-note')).includes('Tap any word, shape or logo to make it shine.'));
    assert.ok((await page.textContent('#method-note')).includes('The gloss follows a word if you change or move it.'));
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('#306 a design with gloss is added to the cart: matte paper and lamination, glossed flags saved, accepted by the server', { timeout: 240000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seed(page);
    await page.click('#swatches [data-color="gloss"]');
    await page.waitForFunction(() => window.__editor.st.colorId === 'gloss');
    await page.click('.gloss-chip[data-choice="both"]');
    await page.waitForFunction(() => window.__editor.st.colorId === 'matte');
    await page.click('#method-chips [data-method="gloss"]');
    await tap(page, 'name', false);
    await tap(page, 'Logo', false);
    const body = await addAndCapture(page);
    assert.strictEqual(body.color, 'matte', 'matte paper');
    assert.strictEqual(body.options.lamination, 'matte', 'matte lamination');
    assert.strictEqual(body.options.gloss, 'both');
    const objs = body.sides.front.editor.objects;
    assert.deepStrictEqual(objs.filter((o) => o.gloss).map((o) => o.name), ['name', 'Logo']);
    assert.ok(objs.every((o) => !('glossOnly' in o) && !/^lock|hasControls|editable/.test(Object.keys(o).join())));
    const cart = await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]'));
    assert.strictEqual(cart.length, 1, 'the server accepted it');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});
