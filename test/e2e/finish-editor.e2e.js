'use strict';

/*
 * #340 (#306's raised gloss, «لمعة بارزة 3D», moved onto the finishes of letterheads and folders; Management 6 Dec 2026: "Yes and do
 * recommended for all"): the editor's finish parts, in a real browser.
 *
 * What this guards:
 *  - the switch is the catalogue: with the server's switch off there is no `finishes` on the product, no 1,000 pack, no «لمعة» half, no
 *    tint, and the design saved at add to cart has no `finish` keys and no `fin-` sides (old designs stay byte for byte the same);
 *  - under 1,000 copies (the 500 pack) the pill and the layer are not offered; two quantity lines of 500 reach 1,000 together and offer it;
 *  - the finishes layer: a tap on a printed text or logo sets `finish` on that same object, a photo cannot, printed things cannot be
 *    dragged there, the flag survives a move on the Print layer, a delete and Undo; a shape drawn there is finish-only and prints no ink;
 *    visiting the layer saves nothing different (opacity, lock flags);
 *  - add to cart: `sides['fin-spotuv-front'].parts` counts top-level parts (a group once), `files['fin-spotuv-front-print.png']` is sent, the
 *    stored design has the side { id, process: 'finish', pass }, a finish-only shape is not in `front-print.png`, a part with a finish on the
 *    Print layer prints as usual;
 *  - the price shown (and finState().total) equals the server's cart quote: letterhead 1,000 + spot UV = pack + 600; folders 1,000 + spot UV
 *    with matte lamination = pack + 1,800, the lamination adding nothing;
 *  - nothing scrolls sideways, the touch targets are 44 px on a phone, no page errors.
 * Run: PREVIEW_LOCK=off node --test test/e2e/finish-editor.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, installPageHelpers } = require('./helpers');

/** A phone (360 wide, touch) or a computer (1366), in the given language; page errors are collected on `page.errors`. */
async function open(browser, srv, { product = 'letterhead', lang = 'en', phone = false, size = '1000' } = {}) {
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
  await pickPack(page, size, product);
  return { ctx, page };
}
/** #340: finishes start at 1,000 copies: picks the pack (and, on folders, the matte lamination the server asks for with spot UV). */
async function pickPack(page, size, product) {
  if (size) {
    await page.evaluate((z) => { const b = document.querySelector(`#sizes [data-size="${z}"]`); if (b) b.click(); }, size);
    await page.waitForFunction((z) => window.__editor.st.sizeId === z, size);
  }
  if (product === 'folders') await page.evaluate(() => { const b = document.querySelector('#prod-options [data-opt="lamination"][data-choice="matte"]'); if (b) b.click(); });
  await page.waitForTimeout(300);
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
/** #340 F5: a tap on a part only SELECTS it; the finish is chosen on a card of the row (strip on a phone, panel on a computer). */
const pickCard = async (page, kind) => { await page.locator(`[data-finish-row] [data-fcard="${kind}"]:visible`).first().click(); await page.waitForTimeout(250); };
const flags = (page, name) => page.evaluate((n) => { const o = window.__editor.canvas.getObjects().find((x) => x.name === n); return { gloss: o.finish, finishOnly: o.finishOnly, left: o.left, top: o.top, scaleX: o.scaleX, angle: o.angle }; }, name);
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

const cartEntry = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
const json = (srv, url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());

test('#340 switch off: no finishes on the product, no 1,000 pack, no «لمعة» half, and the saved design has no finish keys or fin- sides', { timeout: 240000 }, async () => {
  const srv = await startServer(); // (finishes off, the shop's default)
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const [product, lang, phone] of [['letterhead', 'ar', true], ['folders', 'en', false]]) {
      const { ctx, page } = await open(browser, srv, { product, lang, phone, size: null });
      assert.strictEqual(await page.evaluate(() => window.__editor.glossCfg()), null, `${product}: no finishes setup`);
      assert.strictEqual(await page.evaluate(() => 'finishes' in window.__editor.st.product), false, `${product}: no finishes on the product`);
      assert.strictEqual(await page.evaluate(() => window.__editor.st.product.sizes.some((z) => z.finishOnly || z.copies >= 1000)), false, `${product}: no 1,000 pack`);
      await seed(page);
      assert.strictEqual(await page.isVisible('#method-pill'), false);
      assert.strictEqual(await page.isVisible('#method-field'), false);
      assert.strictEqual(await page.isVisible('#gloss-note'), false);
      assert.strictEqual(await page.evaluate(() => document.body.classList.contains('gloss-page')), false);
      assert.strictEqual(await page.evaluate(() => { window.__editor.setGlossLayer(true); return window.__editor.st.glossLayer; }), false, 'the layer cannot be opened');
      const none = await page.evaluate(() => window.__editor.finState());
      assert.deepStrictEqual([none.passes, none.total], [[], 0], 'nothing to price');
      const body = await addAndCapture(page);
      assert.ok(body && body.sides.front.editor.objects.length >= 4, 'the design was sent');
      assert.ok(body.sides.front.editor.objects.every((o) => !('finish' in o) && !('finishOnly' in o) && !('gloss' in o)), `${product}: no finish key on any object`);
      assert.ok(!Object.keys(body.sides).some((k) => /^(gloss|fin)-/.test(k)), `${product}: no fin- side`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('#340 under 1,000 copies the Finishes half is greyed and opens no layer (F4; it was hidden before); two lines of 500 reach 1,000 together and offer it (English computer)', { timeout: 240000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en', size: '500' });
    await seed(page);
    assert.strictEqual(await page.evaluate(() => window.__editor.finState().copies), 500);
    assert.strictEqual(await page.evaluate(() => window.__editor.glossCfg().on), false, 'finishes are not on at 500');
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.glossSidesNow()), []);
    // (#340 F4, Management's question 23: under 1,000 the Finishes half SHOWS, greyed (aria-disabled) and tagged; there is still no layer and no look.)
    assert.strictEqual(await page.getAttribute('#method-chips [data-method="gloss"]', 'aria-disabled'), 'true', 'the Finishes half is greyed under 1,000');
    assert.strictEqual(await page.evaluate(() => { window.__editor.setGlossLayer(true); return window.__editor.st.glossLayer; }), false, 'and no layer opens');
    // Two quantity lines (two papers) of 500 each: the item's total is 1,000.
    await page.evaluate(() => {
      const E = window.__editor;
      E.st.qty = { white: { 500: 1 }, cream: { 500: 1 } };
      E.canvas.fire('object:modified', { target: E.canvas.getObjects()[0] });
    });
    await page.waitForFunction(() => window.__editor.glossCfg().on, null, { timeout: 5000 });
    assert.strictEqual(await page.evaluate(() => window.__editor.finState().copies), 1000);
    assert.strictEqual(await page.isVisible('#method-chips [data-method="gloss"]'), true, 'the Finishes half is offered at 500 + 500');
    // And back under it: the layer goes.
    await page.click('#method-chips [data-method="gloss"]');
    assert.strictEqual(await page.evaluate(() => window.__editor.st.glossLayer), true);
    await page.evaluate(() => { const E = window.__editor; E.st.qty = { white: { 500: 1 } }; E.canvas.fire('object:modified', { target: E.canvas.getObjects()[0] }); });
    await page.waitForFunction(() => !window.__editor.glossCfg().on, null, { timeout: 5000 });
    assert.strictEqual(await page.evaluate(() => window.__editor.st.glossLayer), false, 'the layer ends when the copies drop under 1,000');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

/** Runs the price check of one product: base pack price, then spot UV on one part, against the server's quote. */
async function priceStory(browser, srv, product, extra, lang) {
  const { ctx, page } = await open(browser, srv, { product, lang });
  await seed(page);
  // (A spot-UV text may not cross the folder's spine fold: the seeded name is moved to the left panel so the order is allowed.)
  if (product === 'folders') await page.evaluate(() => { const E = window.__editor; const o = E.canvas.getObjects().find((x) => x.name === 'name'); o.set({ left: E.rects().trim.x + 12, top: E.rects().trim.y + 15, scaleX: 0.7, scaleY: 0.7 }); o.setCoords(); E.canvas.requestRenderAll(); });
  const money = async () => Number((await page.textContent('#price')).replace(/[^\d.]/g, ''));
  const base = await money();
  await page.click('#method-chips [data-method="gloss"]');
  await tap(page, 'name', false);
  assert.strictEqual((await flags(page, 'name')).gloss, undefined, 'a tap only selects (#340 F5: it no longer turns the finish on)');
  await pickCard(page, 'spotuv'); // (the «لمعة مسطّحة» / "Flat gloss" card applies spot UV)
  assert.strictEqual((await flags(page, 'name')).gloss, 'spotuv');
  const st = await page.evaluate(() => window.__editor.finState());
  assert.deepStrictEqual(st.passes.map((p) => [p.pass, p.parts, p.price]), [['spotuv', 1, extra]]);
  assert.strictEqual(st.total, extra);
  assert.strictEqual((await money()) - base, extra, `${product}: the shown price is the pack + ${extra}`);
  // A second part of the same pass costs nothing more (each pass once per item).
  await page.evaluate(() => { const c = window.__editor.canvas; c.discardActiveObject(); c.requestRenderAll(); c.upperCanvasEl.scrollIntoView({ block: 'center' }); }); // (the folder canvas is taller than the window; the first part's handles are dropped so the tap reaches the logo)
  await tap(page, 'Logo', false);
  await pickCard(page, 'spotuv');
  assert.strictEqual(await page.evaluate(() => window.__editor.finState().total), extra);
  assert.strictEqual((await money()) - base, extra, 'the same pass on two parts is one price');
  const shown = await money();
  const body = await addAndCapture(page);
  assert.strictEqual(body.sides['fin-spotuv-front'].parts, 2);
  const entry = await cartEntry(page);
  const q = await json(srv, '/api/cart/quote', { designIds: [entry.designId] });
  assert.strictEqual(q.subtotal, shown, `${product}: the server's quote equals the price shown (${q.subtotal} vs ${shown})`);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
}
test('#340 the price: letterhead 1,000 + spot UV = pack + 600; folders 1,000 + spot UV with matte lamination = pack + 1,800, the lamination adding 0; the shown price equals the server\'s quote', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    await priceStory(browser, srv, 'letterhead', 600, 'en');
    await priceStory(browser, srv, 'folders', 1800, 'en');
  } finally {
    await browser.close();
    await srv.close();
  }
});

/** Runs the Gloss-layer story on a phone (Arabic) or a computer (English). */
async function glossLayerStory(browser, srv, { phone, lang }) {
  const { ctx, page } = await open(browser, srv, { lang, phone });
  await seed(page);
  const E = (fn, arg) => page.evaluate(fn, arg);
  const real = () => E(() => JSON.stringify(window.__editor.canvas.toJSON().objects)); // (what a save would hold: Fabric's own list, no extra props)
  const beforeVisit = await real();

  await page.click(phone ? '#method-pill [data-method="gloss"]' : '#method-chips [data-method="gloss"]');
  assert.strictEqual(await E(() => window.__editor.st.glossLayer), true);
  // Nothing glossed yet: the words say so.
  assert.ok((await (phone ? page.textContent('#gloss-note') : page.textContent('#method-note'))).includes(lang === 'ar' ? 'لسه مفيش تشطيبات' : 'No finishes yet'));
  // The print is drawn at half strength on this canvas, yet no object's own opacity changed.
  assert.strictEqual(await real(), beforeVisit, 'visiting the Gloss layer changes nothing that would be saved');
  assert.strictEqual(await E(() => window.__editor.canvas.getObjects().every((o) => (o.opacity === undefined || o.opacity === 1))), true);

  // (#340 F5: a tap SELECTS the text and opens the finish cards; the «لمعة مسطّحة» / "Flat gloss" card turns its gloss on, «عادي» / "Plain" off.)
  const idx = await E(() => window.__editor.canvas.getObjects().findIndex((o) => o.name === 'name'));
  await tap(page, 'name', phone);
  assert.strictEqual((await flags(page, 'name')).gloss, undefined, 'a tap only selects');
  const cards = phone ? '#el-strip [data-finish-row]' : '#props [data-finish-row]';
  await page.waitForSelector(`${cards} [data-fcard="spotuv"]`);
  assert.strictEqual(await E(() => window.__editor.canvas.getActiveObject().name), 'name', 'the tap selected the text');
  assert.strictEqual(await page.locator(`${cards} [data-fcard="plain"]`).getAttribute('aria-checked'), 'true', 'nothing chosen: «عادي» is checked');
  await pickCard(page, 'spotuv');
  assert.strictEqual((await flags(page, 'name')).gloss, 'spotuv');
  assert.strictEqual(await E((i) => window.__editor.canvas.getObjects().findIndex((o) => o.name === 'name') === i, idx), true, 'the same object, not a copy');
  assert.strictEqual(await E(() => window.__editor.canvas.getObjects().length), 4);
  const flat = page.locator(`${cards} [data-fcard="spotuv"]`);
  assert.strictEqual(await flat.getAttribute('aria-checked'), 'true', 'the card shows its state');
  assert.ok((await flat.boundingBox()).height >= 43.5, 'a card is at least 44 px');
  assert.ok((await page.textContent(cards)).includes(lang === 'ar' ? 'لمعة مسطّحة' : 'Flat gloss'));
  // «عادي» does what the old tick box's uncheck did.
  await pickCard(page, 'plain');
  assert.strictEqual((await flags(page, 'name')).gloss, undefined, 'off again: the property is gone, never false');
  await pickCard(page, 'spotuv');
  assert.strictEqual((await flags(page, 'name')).gloss, 'spotuv');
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
  // (#340 F5 review: with the finish row open the page reaches down to the toast's place above the buy bar, as the approved f06 shows; the
  // first use's toast and its «تراجع» lie over the page's foot for 6 to 10 s. A finger waits for it to go, and so does the test.)
  await page.waitForFunction(() => !document.querySelector('#toast-root .toast-action'), null, { timeout: 12000 });
  if (phone) {
    // (#340 part 8, F5b: on a phone the small name came close (finish-closeup.e2e.js), so the logo is out of view. As the UX spec says,
    // "one more tap (the empty paper, or «شوف القطعة كلها») to pick a part that is out of view": the corner picture's button, as a finger.)
    assert.ok(await E(() => window.__editor.st.zoom > 1.25 && window.__editor.st.closeUp === window.__editor.st.zoom), 'the small name came close');
    await page.waitForFunction(() => !document.getElementById('overview').hidden, null, { timeout: 4000 });
    await page.locator('#overview-all').tap();
    await page.waitForTimeout(300);
    assert.ok(await E(() => Math.abs(window.__editor.st.zoom - 1) < 0.001), 'the whole sheet again');
    assert.strictEqual(await E(() => window.__editor.canvas.getActiveObject().name), 'name', 'with the name still chosen');
  }
  await tap(page, 'Logo', phone);
  await pickCard(page, 'spotuv');
  assert.strictEqual((await flags(page, 'Logo')).gloss, 'spotuv', 'a logo with a transparent border can shine');
  assert.strictEqual(await E(() => window.__editor.glossKindOf(window.__editor.canvas.getObjects().find((o) => o.name === 'Logo'))), 'logo');
  // (The old tick row said under itself that a logo's whole solid shape shines; the cards say it in the colours' line, finish.logoFoil, once the logo has a foil.)
  await pickCard(page, 'hotfoil');
  await page.locator('[data-finish-row] [data-fcol="hotfoil-gold"]:visible').first().click();
  assert.ok((await page.textContent(phone ? '#el-strip' : '#props')).includes(lang === 'ar' ? 'اللوجو كله هيبقى فويل بلون واحد' : 'The whole logo becomes foil in one colour'));
  await E(() => { const E2 = window.__editor; E2.setFinish(E2.canvas.getObjects().find((o) => o.name === 'Logo'), 'spotuv'); });
  await E(() => { const E2 = window.__editor; E2.canvas.setActiveObject(E2.canvas.getObjects().find((o) => o.name === 'Photo')); E2.canvas.fire('selection:created'); E2.canvas.requestRenderAll(); });
  await page.waitForSelector(`${cards} [data-fcard="spotuv"]`);
  await page.waitForTimeout(200);
  assert.strictEqual(await E(() => window.__editor.glossKindOf(window.__editor.canvas.getObjects().find((o) => o.name === 'Photo'))), 'photo');
  // (The tick box's «disabled, aria-disabled, 50%» became the whole grid greyed: aria-disabled on the group and each card, a dashed look, never half strength.)
  assert.strictEqual(await page.locator(`${cards} [role="radiogroup"]`).getAttribute('aria-disabled'), 'true', 'the photo grid is disabled');
  assert.strictEqual(await page.locator(`${cards} [data-fcard]`).evaluateAll((l) => l.every((e) => e.getAttribute('aria-disabled') === 'true')), true, 'every card of it');
  assert.ok((await page.textContent(phone ? '#el-strip' : '#props')).includes(lang === 'ar' ? 'الصور مش بتاخد تشطيبات' : "Photos can't take a finish"));
  assert.strictEqual(await page.locator(`${cards} [data-fcard="spotuv"]`).evaluate((e) => getComputedStyle(e).borderTopStyle), 'dashed');
  await page.locator(`${cards} [data-fcard="spotuv"]`).click({ force: true }); // (Playwright refuses an aria-disabled element unless forced)
  assert.strictEqual((await flags(page, 'Photo')).gloss, undefined, 'a tap on a photo card changes nothing');
  await tap(page, 'Photo', phone);
  assert.strictEqual((await flags(page, 'Photo')).gloss, undefined, 'tapping a photo changes nothing');

  // The layers panel tags the glossed ones (computer: the Layers flyout).
  if (!phone) {
    await page.click('.tool-layers');
    await page.waitForFunction(() => document.querySelectorAll('.gloss-ltag').length >= 2, null, { timeout: 8000 }).catch(async (e) => { console.log(await page.evaluate(() => document.getElementById('layers').innerText + '|' + JSON.stringify(window.__editor.canvas.getObjects().map((o) => [o.name, o.gloss])))); throw e; }); // (the list is redrawn once the press ends)
    // (#340, names.md: a printed part's tag names ITS finish in the short form, with its mark; never a bare "Gloss" that could be a foil.)
    const tags = await page.locator('#layers-dock .gloss-ltag, #layers .gloss-ltag').allTextContents();
    assert.ok(tags.length >= 2 && tags.every((x) => x.trim() === 'Flat gloss'), JSON.stringify(tags));
    assert.strictEqual(await page.locator('#layers-dock .gloss-ltag .finish-mark--spotuv, #layers .gloss-ltag .finish-mark--spotuv').count(), tags.length, 'each tag has its finish mark');
    await E(() => { const E2 = window.__editor; E2.setFinish(E2.canvas.getObjects().find((o) => o.name === 'Logo'), 'hotfoil-gold'); });
    await page.waitForFunction(() => [...document.querySelectorAll('.gloss-ltag')].some((e) => e.textContent.trim() === 'Hot foil, gold'), null, { timeout: 8000 });
    assert.strictEqual(await page.locator('.gloss-ltag .finish-mark--hotfoil.foil-gold[aria-hidden="true"]').count() >= 1, true, 'a foil part: its gold dot, hidden from screen readers (the name is beside it)');
    assert.ok(!(await page.locator('#layers-dock .gloss-ltag, #layers .gloss-ltag').allTextContents()).some((x) => x.trim() === 'Gloss'), 'no bare "Gloss" tag left');
    await E(() => { const E2 = window.__editor; E2.setFinish(E2.canvas.getObjects().find((o) => o.name === 'Logo'), 'spotuv'); });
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
  const shape = await E(() => { const o = window.__editor.canvas.getObjects().at(-1); return { finishOnly: o.finishOnly, gloss: o.finish, locked: o.lockMovementX === true, hasControls: o.hasControls }; });
  assert.strictEqual(shape.finishOnly, true, 'a shape added on the Finishes layer is finish-only');
  assert.strictEqual(shape.gloss, 'spotuv', 'and takes spot UV (#340: until the cards choose a pass)');
  assert.notStrictEqual(shape.locked, true, 'a gloss-only shape stays movable');
  const inkAfter = await inkOf();
  assert.strictEqual(inkAfter, inkBefore, `a gloss-only shape prints no ink (${inkBefore} vs ${inkAfter})`);
  assert.strictEqual(await E(() => window.__editor.canvas.getObjects().at(-1).visible), true, 'and is visible again after the export');
  assert.strictEqual(await E(() => window.__editor.st.designs.front ? window.__editor.st.designs.front.some((o) => o.finishOnly) : false), true, 'it is kept in the design');
  // (A side with only gloss-only shapes has no print: the editor says "nothing to check" and sends no side.)
  assert.strictEqual(await E(() => { const E2 = window.__editor; return E2.glossObjects('front').filter((o) => o.finishOnly).length; }), 1);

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
    assert.strictEqual(w1.gloss, 'spotuv', 'and keeps its finish');
  }
  // Delete it, Undo: it comes back with its gloss.
  await E(() => { const E2 = window.__editor; E2.canvas.setActiveObject(E2.canvas.getObjects().find((o) => o.name === 'name')); });
  await page.keyboard.press('Delete');
  await page.waitForTimeout(300);
  assert.strictEqual(await E(() => window.__editor.canvas.getObjects().some((o) => o.name === 'name')), false, 'deleted');
  await page.click('#undo');
  await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.name === 'name'));
  assert.strictEqual((await flags(page, 'name')).gloss, 'spotuv', 'Undo brings it back with its finish');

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

test('#340 the Finishes layer (Arabic phone): tap to gloss, photo cannot, locked print, gloss-only shape, Undo', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx } = await glossLayerStory(browser, srv, { phone: true, lang: 'ar' });
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('#340 the Finishes layer (English computer): the same story, the panel and the layers list', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await glossLayerStory(browser, srv, { phone: false, lang: 'en' });
    // The panel on a computer: heading «Front gloss», the halves, and the note once something shines.
    assert.match(await page.textContent('#method-field label'), /^Sheet finishes$/);
    assert.deepStrictEqual((await page.locator('#method-chips [data-method]').allTextContents()).map((x) => x.trim()), ['Print', 'Finishes']);
    assert.ok((await page.textContent('#method-note')).includes('Tap any word, shape or logo to give it a finish.'));
    assert.ok((await page.textContent('#method-note')).includes('A finish follows its part if you change or move it.'));
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('#340 add to cart: the fin-spotuv-front layer and its mask are sent and stored; a group counts once; a finish-only shape is not in the print file; a part with a finish prints as usual', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seed(page);
    await page.evaluate(installPageHelpers);
    // A part with a finish that prints as usual: the print file's ink is the same with and without the finish on the name.
    const inkOf = () => page.evaluate(async () => {
      const blob = await window.__editor.exportPrint(window.__editor.st.product.sides.find((s) => s.id === window.__editor.st.side));
      return Math.round(window.__t.ink(await window.__t.decode(blob)).ink);
    });
    const inkPlain = await inkOf();
    await page.click('#method-chips [data-method="gloss"]');
    await tap(page, 'name', false);
    await pickCard(page, 'spotuv');
    assert.strictEqual((await flags(page, 'name')).gloss, 'spotuv');
    assert.strictEqual(await inkOf(), inkPlain, 'a part with a finish prints exactly as before');
    // A group (two shapes grouped) counts as ONE part; a finish-only bar sits over a clear area of the print.
    await page.evaluate(() => {
      const E = window.__editor; const r = E.rects().trim;
      const a = new fabric.Rect({ left: 0, top: 0, width: r.w * 0.08, height: r.h * 0.05, fill: '#1b2230', originX: 'left', originY: 'top' });
      const b = new fabric.Rect({ left: r.w * 0.1, top: 0, width: r.w * 0.08, height: r.h * 0.05, fill: '#1b2230', originX: 'left', originY: 'top' });
      const g = new fabric.Group([a, b], { left: r.x + r.w * 0.6, top: r.y + r.h * 0.12, name: 'Group' });
      g.finish = 'spotuv'; E.canvas.add(g);
      const bar = new fabric.Rect({ left: r.x + r.w * 0.3, top: r.y + r.h * 0.85, width: r.w * 0.4, height: r.h * 0.05, fill: '#000', originX: 'left', originY: 'top', name: 'Bar' });
      bar.finish = 'spotuv'; bar.finishOnly = true; E.canvas.add(bar);
      E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: bar });
    });
    await page.waitForTimeout(400);
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.finState().passes.map((p) => [p.pass, p.parts])), [['spotuv', 3]], 'name, group and bar: three top-level parts');
    // The bar prints nothing: the print file's ink does not change with it (the group added its own ink, so compare with a copy without the bar).
    const withBar = await inkOf();
    await page.evaluate(() => { const o = window.__editor.canvas.getObjects().find((x) => x.name === 'Bar'); o.visible = false; });
    const noBar = await inkOf();
    await page.evaluate(() => { const o = window.__editor.canvas.getObjects().find((x) => x.name === 'Bar'); o.visible = true; });
    assert.strictEqual(withBar, noBar, 'a finish-only shape is not in the print file');
    await page.evaluate(() => { window.__editor.canvas.fire('object:modified', { target: window.__editor.canvas.getObjects()[0] }); });
    await keepPutsAll(page);
    const body = await addAndCapture(page);
    assert.deepStrictEqual(body.sides['fin-spotuv-front'], { parts: 3 }, 'parts counted, no editor key');
    assert.ok(!body.sides['gloss-front'], 'no gloss-front side');
    const objs = body.sides.front.editor.objects;
    assert.deepStrictEqual(objs.filter((o) => o.finish).map((o) => [o.name, o.finish, o.finishOnly === true]).sort(), [['Bar', 'spotuv', true], ['Group', 'spotuv', false], ['name', 'spotuv', false]]);
    assert.ok(objs.every((o) => !('gloss' in o) && !/^lock|hasControls|editable/.test(Object.keys(o).join())), 'no gloss key, no lock flag');
    const entry = await cartEntry(page);
    assert.ok(entry && entry.designId, 'the server accepted it');
    // The stored design: the finish layer is a side with its pass and its mask file.
    const stored = await (await fetch(`${srv.base}/api/designs/${entry.designId}`)).json();
    const layer = stored.sides.find((x) => x.id === 'fin-spotuv-front');
    assert.ok(layer, `the stored design has the layer: ${JSON.stringify(stored.sides.map((x) => x.id))}`);
    assert.strictEqual(layer.process, 'finish');
    assert.strictEqual(layer.pass, 'spotuv');
    const sent = await page.evaluate(() => sessionStorage.getItem('put:fin-spotuv-front-print.png'));
    assert.ok(sent, 'the mask file was sent');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});
test('#340 two finishes on one side (spot UV and hot foil gold): one layer and one mask per finish, each mask holds only its own parts; each finish priced once; the server agrees', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true });
    // Two solid squares, well apart and inside the safe area: A takes spot UV, B and the logo take hot foil gold (two parts).
    await seed(page);
    await page.evaluate(() => {
      const E = window.__editor; const r = E.rects().trim;
      const sq = (name, fx) => new fabric.Rect({ left: r.x + r.w * fx, top: r.y + r.h * 0.4, width: r.w * 0.12, height: r.w * 0.12, fill: '#1b2230', originX: 'left', originY: 'top', name });
      E.canvas.add(sq('A', 0.15), sq('B', 0.7));
      E.canvas.discardActiveObject(); E.canvas.requestRenderAll();
    });
    const money = async () => arDigits(await page.textContent('#price'));
    const base = await money();
    const set = (name, pass) => page.evaluate(([n, p]) => { const E = window.__editor; return E.setFinish(E.canvas.getObjects().find((x) => x.name === n), p); }, [name, pass]);
    assert.strictEqual(await set('A', 'spotuv'), 'spotuv');
    assert.strictEqual(await set('B', 'hotfoil-gold'), 'hotfoil-gold');
    assert.strictEqual(await set('Logo', 'hotfoil-gold'), 'hotfoil-gold');
    assert.strictEqual(await set('Photo', 'spotuv'), false, 'a photo never takes a finish');
    // The finishes in the product's order, each with its parts and its own price (letterhead 1,000: spot UV 600, hot foil 800).
    const st = await page.evaluate(() => window.__editor.finState());
    assert.deepStrictEqual(st.passes.map((p) => [p.pass, p.parts, p.price]), [['spotuv', 1, 600], ['hotfoil-gold', 2, 800]]);
    assert.strictEqual(st.total, 1400);
    // Each mask holds only its own finish: sampled at the middle of A and of B (the mask is the print page's bleed box).
    const sample = (pass) => page.evaluate(async (ps) => {
      const E = window.__editor;
      const sd = E.st.product.sides.find((x) => x.id === E.st.side);
      const blob = await E.exportFinishMask(sd, ps);
      const img = await createImageBitmap(blob);
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const R = E.rects(); const at = (n) => { const p = E.canvas.getObjects().find((o) => o.name === n).getCenterPoint(); return [Math.round((p.x - R.bleed.x) * img.width / R.bleed.w), Math.round((p.y - R.bleed.y) * img.height / R.bleed.h)]; };
      const alpha = (n) => { const [px, py] = at(n); return x.getImageData(px, py, 1, 1).data[3]; };
      return { A: alpha('A'), B: alpha('B'), Logo: alpha('Logo'), Photo: alpha('Photo') };
    }, pass);
    assert.deepStrictEqual(await sample('spotuv'), { A: 255, B: 0, Logo: 0, Photo: 0 }, 'the spot UV mask: A only');
    assert.deepStrictEqual(await sample('hotfoil-gold'), { A: 0, B: 255, Logo: 255, Photo: 0 }, 'the hot foil gold mask: B and the logo only');
    // The shown price is the pack + both finishes, and the server's quote is the same.
    const shown = await money();
    assert.strictEqual(shown - base, 1400, 'the price shown is the pack + both finishes');
    await keepPutsAll(page);
    const body = await addAndCapture(page);
    assert.deepStrictEqual(Object.keys(body.sides).filter((k) => k.startsWith('fin-')), ['fin-spotuv-front', 'fin-hotfoil-gold-front'], 'one layer per finish, in the product\'s order');
    assert.deepStrictEqual(body.sides['fin-spotuv-front'], { parts: 1 });
    assert.deepStrictEqual(body.sides['fin-hotfoil-gold-front'], { parts: 2 });
    for (const f of ['fin-spotuv-front-print.png', 'fin-hotfoil-gold-front-print.png']) assert.ok(await page.evaluate((n) => sessionStorage.getItem('put:' + n), f), `${f} was sent`);
    const entry = await cartEntry(page);
    const stored = await (await fetch(`${srv.base}/api/designs/${entry.designId}`)).json();
    assert.deepStrictEqual(stored.sides.filter((x) => x.process === 'finish').map((x) => [x.id, x.pass, x.on]), [['fin-spotuv-front', 'spotuv', 'front'], ['fin-hotfoil-gold-front', 'hotfoil-gold', 'front']]);
    const q = await json(srv, '/api/cart/quote', { designIds: [entry.designId] });
    assert.strictEqual(q.subtotal, shown, `the server's quote equals the price shown (${q.subtotal} vs ${shown})`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});
/** Keeps a copy of every file PUT (as a data URL in sessionStorage), so a test can see which files the page sent. */
const keepPutsAll = (page) => page.evaluate(() => {
  const f = window.fetch;
  window.fetch = (url, o) => { const m = o && o.method === 'PUT' && String(url).match(/\/files\/([^/?]+)$/); if (m && o.body instanceof Blob) { const r = new FileReader(); r.onload = () => { try { sessionStorage.setItem('put:' + decodeURIComponent(m[1]), r.result); } catch (e) { /* too big */ } }; r.readAsDataURL(o.body); } return f.call(window, url, o); };
});
