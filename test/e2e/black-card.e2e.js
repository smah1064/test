'use strict';

/*
 * #306 second sheet (owner's yes, 5 Dec 2026), E1 + E2: the matte black card «أسود مطفي» in the editor, in a real browser.
 *
 * What this guards:
 *  - E1: black (turned on as Management does, in «المنتجات») is the fourth swatch; the name line reads «الورق: أسود مطفي +٤٠ ج.م.»
 *    ("Paper: Matte black +EGP 40"), the price follows the pack, the total adds it (and equals the server's quote); no line under
 *    the row; a paper with no price shows none;
 *  - E2: choosing black adds ONE locked layer «خلفية سودا» on BOTH faces (canvas and saved faces), at the bottom, with the toast and
 *    «تراجع» (back to the old paper, both layers gone); the layers row is last, locked, no ×, no handle, a tap shows `black.locked`;
 *    Delete, clear and select-all never remove it; the empty back says it prints black; a card with the back left empty is added to
 *    the cart and charged as ONE side (190); the uploaded print files are black into the bleed on BOTH faces; another paper takes
 *    the layers away with a toast; a saved design / the autosave bring the layer back once; other products and white papers are
 *    unchanged; gloss works on black (the mask has only the name; 200 + 40 + 230 = 470).
 * Run: PREVIEW_LOCK=off node --test test/e2e/black-card.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const HEX = [29, 29, 29]; // #1d1d1d, the paper's hex as served
async function turnBlackOn(srv) {
  const login = await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json();
  const r = await fetch(`${srv.base}/api/admin/catalog/bizcards`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${login.token}` }, body: JSON.stringify({ colors: {} }) });
  assert.strictEqual(r.status, 200);
}
async function open(browser, srv, { product = 'bizcards', lang = 'en', phone = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => {
    try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ }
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
/** A name on the shown face (dark ink, as the editor's default on white). */
const addName = (page, text = 'Menna') => page.evaluate((txt) => {
  const E = window.__editor;
  const r = E.rects().trim;
  const o = new fabric.IText(txt, { fontFamily: 'Montserrat', fill: '#16181d', originX: 'left', originY: 'top', left: r.x + r.w * 0.3, top: r.y + r.h * 0.1, fontSize: r.w * 0.08, name: 'name' });
  E.canvas.add(o);
  E.canvas.discardActiveObject();
  E.canvas.requestRenderAll();
}, text);
const arDigits = (s) => Number(String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d]/g, ''));
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.scrollWidth <= window.innerWidth + 1);
const openSheet = async (page) => { if (!(await page.isVisible('#prod-options'))) await page.click('[data-sheet="product"]'); await page.waitForSelector('#prod-options', { state: 'visible' }); await page.waitForTimeout(250); };
const closeSheet = async (page) => { if (await page.isVisible('#sheet-close')) await page.click('#sheet-close'); await page.waitForTimeout(400); };
const nameLine = async (page) => (await page.evaluate(() => `${document.getElementById('color-label').textContent} ${document.getElementById('color-name').textContent}`)).replace(/\s+/g, ' ').trim();
/** How many black layers: on the canvas of the face shown, and in the saved objects of a face. */
const blackCount = (page, side) => page.evaluate((id) => {
  const E = window.__editor;
  const flag = (o) => o && o.blackCard === true;
  return id === E.st.side ? E.canvas.getObjects().filter(flag).length : (E.st.designs[id] || []).filter(flag).length;
}, side);
const goSide = async (page, id) => { await page.click(`[data-side="${id}"]`); await page.waitForFunction((s) => window.__editor.st.side === s, id); await page.waitForTimeout(350); };
const toastText = (page) => page.evaluate(() => (document.getElementById('toast-root') || {}).textContent || '');
const arToast = (page) => page.waitForSelector('#toast-root .toast-action', { timeout: 5000 });
/** Adds the design to the cart; returns the created design's id, the uploaded print files (Buffers) and the editor's price before the click. */
async function addToCart(page, dataDir) {
  const files = {};
  let id = null;
  page.on('response', async (r) => { if (r.request().method() === 'POST' && /\/api\/designs$/.test(r.url())) { try { id = (await r.json()).id; } catch (e) { /* none */ } } });
  const price = await page.textContent('#price');
  await page.click('#add-to-cart');
  await page.waitForURL(/\/cart/, { timeout: 60000 });
  for (const side of ['front', 'back']) { const f = path.join(dataDir, 'files', id, `${side}-print.png`); if (fs.existsSync(f)) files[`${side}-print.png`] = fs.readFileSync(f); }
  return { id, files, price };
}
const pixel = async (buf, x, y) => { const { data, info } = await sharp(buf).raw().ensureAlpha().toBuffer({ resolveWithObject: true }); const px = (xx, yy) => [...data.subarray((yy * info.width + xx) * 4, (yy * info.width + xx) * 4 + 4)]; return { w: info.width, h: info.height, at: px(x < 0 ? info.width + x : x, y < 0 ? info.height + y : y), mid: px(info.width >> 1, info.height >> 1) }; };
const isHex = (px) => HEX.every((v, i) => Math.abs(px[i] - v) <= 2) && px[3] === 255;

test('#306 E1/E2 Arabic phone: swatch, name line with price, layers on both faces, toast and Undo, locked row, empty back, one side charged, print files black into the bleed', { timeout: 300000 }, async () => {
  const srv = await startServer();
  await turnBlackOn(srv);
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true });
    await addName(page);
    await openSheet(page);
    // The fourth swatch, after kraft; the name line has no price on a paper without one; no line under the row.
    assert.deepStrictEqual(await page.locator('#swatches .swatch').evaluateAll((l) => l.map((b) => b.dataset.color)), ['matte', 'gloss', 'kraft', 'black']);
    assert.strictEqual(await nameLine(page), 'الورق: أبيض مطفي');
    assert.strictEqual(await page.locator('#color-name span').count(), 0, 'no price span on a paper without a price');
    assert.strictEqual(await page.isVisible('#gloss-paper-why'), false, 'no line under the paper row');
    const money = (n) => page.evaluate((v) => POD.money(v), n);
    // Black: the layers, the toast, the name line, the total.
    await page.click('#swatches [data-color="black"]');
    await page.waitForFunction(() => window.__editor.st.colorId === 'black');
    await arToast(page);
    assert.match(await toastText(page), /ضفنا خلفية سودا ورا التصميم\./);
    assert.ok((await page.locator('#toast-root .toast-action').boundingBox()).height >= 43.5, 'Undo is 44 px');
    assert.strictEqual(await nameLine(page), `الورق: أسود مطفي +${await money(40)}`.replace(/\s+/g, ' '));
    assert.strictEqual(await page.locator('#color-name span').evaluate((e) => getComputedStyle(e).opacity), '0.7');
    assert.strictEqual(await blackCount(page, 'front'), 1);
    assert.strictEqual(await blackCount(page, 'back'), 1, 'the other face has it too');
    assert.strictEqual(arDigits(await page.textContent('#price')), 190, 'front designed, back black only: ONE side charged: 150 + 40');
    // A bigger pack: the paper's price for that pack, in the name line and in the total (150 + 100 + 70).
    await page.click('#sizes [data-size="200"]');
    await page.waitForFunction(() => window.__editor.st.sizeId === '200');
    assert.strictEqual(await nameLine(page), `الورق: أسود مطفي +${await money(70)}`.replace(/\s+/g, ' '));
    assert.strictEqual(arDigits(await page.textContent('#price')), 320);
    await page.click('#sizes [data-size="100"]');
    await page.waitForFunction(() => window.__editor.st.sizeId === '100');
    // Undo: the paper before, both layers gone.
    await page.evaluate(() => { document.querySelectorAll('.toast-action').forEach((b) => b.click()); });
    await page.waitForFunction(() => window.__editor.st.colorId === 'matte');
    assert.strictEqual(await blackCount(page, 'front'), 0);
    assert.strictEqual(await blackCount(page, 'back'), 0);
    assert.strictEqual(arDigits(await page.textContent('#price')), 150);
    assert.strictEqual(await page.locator('#color-name span').count(), 0);
    // Black again (Undo of the removal is its own test below); the layers row: last, locked, no ×, no handle.
    await page.click('#swatches [data-color="black"]');
    await page.waitForFunction(() => window.__editor.st.colorId === 'black');
    await page.waitForTimeout(400);
    const rows = page.locator('#layers li');
    assert.strictEqual(await rows.count(), 2);
    const last = rows.last();
    assert.strictEqual((await last.textContent()).trim(), 'خلفية سودا');
    assert.ok((await last.getAttribute('class')).includes('locked'));
    assert.strictEqual(await last.locator('[data-del], [data-grip]').count(), 0, 'no × and no drag handle');
    assert.strictEqual(await last.locator('button[data-lock].on').count(), 1, 'a closed lock');
    assert.notStrictEqual(await last.locator('button[data-lock]').evaluate((b) => getComputedStyle(b).color), await rows.first().locator('button[data-lock]').evaluate((b) => getComputedStyle(b).color), 'the lock is in the accent colour');
    await page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove()));
    await last.click();
    assert.match(await toastText(page), /الخلفية السودا جزء من الكارت الأسود\. غيّر الورق لو عايز تشيلها\./);
    await page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove()));
    await last.locator('button[data-lock]').click();
    assert.match(await toastText(page), /الخلفية السودا جزء من الكارت الأسود/);
    assert.strictEqual(await blackCount(page, 'front'), 1, 'still there after the taps');
    assert.ok(await noSideways(page), 'nothing scrolls sideways');
    await closeSheet(page);
    // A tap on the card where nothing is picks nothing (taps fall through the layer); it is never selected, never listed as pickable.
    const spot = await page.evaluate(() => { const E = window.__editor; const r = E.rects().trim; const v = E.canvas.viewportTransform; const b = E.canvas.upperCanvasEl.getBoundingClientRect(); return { x: b.left + (r.x + r.w * 0.5) * v[0] + v[4], y: b.top + (r.y + r.h * 0.85) * v[3] + v[5] }; });
    await page.touchscreen.tap(spot.x, spot.y);
    await page.waitForTimeout(250);
    assert.strictEqual(await page.evaluate(() => Boolean(window.__editor.canvas.getActiveObject())), false);
    const flags = await page.evaluate(() => { const o = window.__editor.canvas.getObjects().find((x) => x.blackCard); return { selectable: o.selectable, evented: o.evented, index: window.__editor.canvas.getObjects().indexOf(o), fill: o.fill }; });
    assert.deepStrictEqual(flags, { selectable: false, evented: false, index: 0, fill: '#1d1d1d' });
    // Delete with nothing selected, select-all + Delete, and "clear the side" keep it.
    await page.keyboard.press('Delete');
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Delete');
    assert.strictEqual(await blackCount(page, 'front'), 1);
    assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.name === 'name').length), 0, 'select-all + Delete removed only the name');
    await page.evaluate(() => document.getElementById('undo').click());
    await page.waitForTimeout(600);
    assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.name === 'name').length), 1, 'Undo brings the name back');
    assert.strictEqual(await blackCount(page, 'front'), 1, 'and never doubles the layer');
    await page.evaluate(() => document.getElementById('clear-side').click());
    await page.waitForTimeout(400);
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().map((o) => o.name)), ['BlackCard'], 'clearing a side keeps the black layer');
    await page.evaluate(() => document.getElementById('undo').click());
    await page.waitForTimeout(600);
    assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.name === 'name').length), 1);
    // The empty back: the line under the tabs, the start-designing prompt stays.
    await goSide(page, 'back');
    assert.strictEqual(await page.isVisible('#gloss-inside-note'), true);
    assert.strictEqual((await page.textContent('#gloss-inside-note')).trim(), 'ظهر الكارت أسود برضه، حتى لو سبته فاضي.');
    assert.strictEqual(await page.isVisible('#start-here'), true, 'the start-designing prompt stays on the empty face');
    assert.strictEqual(await blackCount(page, 'back'), 1);
    assert.ok(await noSideways(page));
    // Add to cart with the back empty: it goes in, and the line costs 190 (one side + the paper), as the editor said.
    await goSide(page, 'front');
    assert.strictEqual(await page.isVisible('#gloss-inside-note'), false, 'the line is only on a face with nothing but the layer');
    const sent = await addToCart(page, srv.dataDir);
    assert.ok(sent.id, 'the design was created');
    assert.strictEqual(arDigits(sent.price), 190);
    const q = await (await fetch(`${srv.base}/api/cart/quote`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ designIds: [sent.id] }) })).json();
    assert.strictEqual(q.items[0].price, 190, "the cart line's price is the editor's total");
    const names = Object.keys(sent.files);
    assert.ok(names.some((n) => n.startsWith('front')) && names.some((n) => n.startsWith('back')), `both print files uploaded: ${names}`);
    for (const n of names) {
      const px = await pixel(sent.files[n], 3, 3);
      const far = await pixel(sent.files[n], -4, -4);
      assert.ok(isHex(px.at) && isHex(far.at), `${n}: the corners in the bleed are the paper's black: ${px.at} ${far.at}`);
      if (n.startsWith('back')) assert.ok(isHex(px.mid), `${n}: the middle of the empty back is black: ${px.mid}`);
    }
    // The saved design opens with the layer once, on both faces.
    await page.goto(`${srv.base}/editor?design=${sent.id}`);
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product && window.__editor.canvas.getObjects().length > 0, null, { timeout: 30000 });
    await page.waitForTimeout(800);
    assert.strictEqual(await page.evaluate(() => window.__editor.st.colorId), 'black');
    assert.strictEqual(await blackCount(page, 'front'), 1, 'once on the face shown');
    assert.strictEqual(await blackCount(page, 'back'), 1, 'once on the other face');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('#306 E2 English computer: another paper takes the layers away (toast, Undo), the saved autosave brings it back once, other products and papers are unchanged', { timeout: 300000 }, async () => {
  const srv = await startServer();
  await turnBlackOn(srv);
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await addName(page);
    await page.click('#swatches [data-color="black"]');
    await page.waitForFunction(() => window.__editor.st.colorId === 'black');
    await arToast(page);
    assert.match(await toastText(page), /We added a black background behind your design\./);
    assert.strictEqual(await nameLine(page), 'Paper: Matte black +EGP 40');
    assert.strictEqual(await page.locator('#swatches .swatch').count(), 4);
    assert.strictEqual(await blackCount(page, 'back'), 1);
    // The empty back says so (beside the tabs on a computer).
    await goSide(page, 'back');
    assert.strictEqual((await page.textContent('#gloss-inside-note')).trim(), 'The back is black too, even if you leave it empty.');
    assert.strictEqual(await page.isVisible('#gloss-inside-note'), true);
    await goSide(page, 'front');
    // Layers list on a computer: the same locked row.
    await page.click('[data-flyout="layers"]').catch(() => {});
    const row = page.locator('#layers li[data-black-layer]');
    if (await row.count()) assert.strictEqual(await row.locator('[data-del], [data-grip]').count(), 0);
    // Save, reload: the autosave brings the layer back once on both faces.
    await page.evaluate(() => document.getElementById('save-draft').click());
    await page.waitForFunction(() => document.getElementById('toast-root') && /saved|Saved/.test(document.getElementById('toast-root').textContent), null, { timeout: 15000 }).catch(() => {});
    await page.reload();
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product && window.__editor.canvas.getObjects().length > 0, null, { timeout: 30000 });
    await page.waitForTimeout(800);
    assert.strictEqual(await page.evaluate(() => window.__editor.st.colorId), 'black');
    assert.strictEqual(await blackCount(page, 'front'), 1);
    assert.strictEqual(await blackCount(page, 'back'), 1);
    // Another paper: the layers go from both faces, the toast, the name line without a price; Undo brings black and the layers back.
    await page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove()));
    await page.click('#swatches [data-color="matte"]');
    await page.waitForFunction(() => window.__editor.st.colorId === 'matte');
    await arToast(page);
    assert.match(await toastText(page), /We removed the black background because the paper changed\./);
    assert.strictEqual(await blackCount(page, 'front'), 0);
    assert.strictEqual(await blackCount(page, 'back'), 0);
    assert.strictEqual(await nameLine(page), 'Paper: Matte white');
    assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().map((o) => o.name).join()), 'name');
    await page.evaluate(() => { document.querySelectorAll('.toast-action').forEach((b) => b.click()); });
    await page.waitForFunction(() => window.__editor.st.colorId === 'black');
    assert.strictEqual(await blackCount(page, 'front'), 1);
    assert.strictEqual(await blackCount(page, 'back'), 1);
    assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects()[0].blackCard === true), true, 'at the bottom');
    // A paper turned off after the design was saved: the editor falls back to another paper and the layers go quietly.
    await page.evaluate(() => document.getElementById('save-draft').click());
    await page.waitForTimeout(1500);
    const login = await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json();
    await fetch(`${srv.base}/api/admin/catalog/bizcards`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${login.token}` }, body: JSON.stringify({ colors: { black: { off: true } } }) });
    await page.reload();
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product && window.__editor.canvas.getObjects().length > 0, null, { timeout: 30000 });
    await page.waitForTimeout(800);
    assert.notStrictEqual(await page.evaluate(() => window.__editor.st.colorId), 'black');
    assert.strictEqual(await blackCount(page, 'front'), 0, 'no layer on a white card');
    assert.strictEqual(await blackCount(page, 'back'), 0);
    assert.strictEqual(await page.locator('#swatches .swatch').count(), 3, 'off: the swatch is absent');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
    // Every other product: no layer, no price span, no toast.
    const o = await open(browser, srv, { product: 'mug', lang: 'en' });
    assert.strictEqual(await o.page.evaluate(() => window.__editor.canvas.getObjects().filter((x) => x.blackCard).length), 0);
    assert.strictEqual(await o.page.locator('#color-name span').count(), 0);
    assert.strictEqual(await o.page.locator('#toast-root .toast').count(), 0);
    assert.strictEqual(await o.page.evaluate(() => document.body.classList.contains('black-page')), false);
    assert.deepStrictEqual(o.page.errors, []);
    await o.ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('#306 E2 with gloss on: gloss works on black (the mask has only the name) and the total is 200 + 40 + 230 = 470', { timeout: 300000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  await turnBlackOn(srv);
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await addName(page);
    await goSide(page, 'back');
    await addName(page, 'Back');
    await goSide(page, 'front');
    await page.click('#swatches [data-color="black"]');
    await page.waitForFunction(() => window.__editor.st.colorId === 'black');
    await page.click('.gloss-chip[data-choice="both"]');
    await page.waitForFunction(() => window.__editor.glossCfg() && window.__editor.glossCfg().on);
    assert.strictEqual(await page.evaluate(() => window.__editor.st.colorId), 'black', 'black works with gloss: the paper stays');
    await page.evaluate(() => { const E = window.__editor; E.setGlossLayer(true); E.toggleGloss(E.canvas.getObjects().find((o) => o.name === 'name')); });
    await goSide(page, 'back');
    await page.evaluate(() => { const E = window.__editor; E.toggleGloss(E.canvas.getObjects().find((o) => o.name === 'name')); });
    await page.waitForTimeout(400);
    for (const side of ['back', 'front']) {
      if (side === 'front') await goSide(page, 'front');
      const g = await page.evaluate(() => window.__editor.glossObjects().map((o) => o.name));
      assert.deepStrictEqual(g, ['name'], `${side}: the gloss mask holds only the name, never the black layer`);
      assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.blackCard).length), 1);
    }
    assert.strictEqual(arDigits(await page.textContent('#price')), 470, 'both faces designed, gloss on both: 200 + 40 + 230');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

/*
 * #306 second sheet, E2 (review of F1a): on a computer «The back is black too…» sits just above the card, not in the stage bar. At five
 * widths and both languages: visible, touching no button or chip of the bar, the zoom pill or the side tabs, its bottom above the print-area
 * label (drawn 6 px above the card's top edge), its start edge on the card's start edge (left in English, right in Arabic); and still so
 * zoomed in twice.
 */
test('#306 E2 computer: the empty back\'s line sits above the card, clear of every button, at five widths', { timeout: 300000 }, async () => {
  const srv = await startServer();
  await turnBlackOn(srv);
  const browser = await loadPlaywright().chromium.launch();
  const probe = (page) => page.evaluate(() => {
    const E = window.__editor;
    const n = document.getElementById('gloss-inside-note');
    const r = n.getBoundingClientRect();
    const vt = E.canvas.viewportTransform;
    const cv = E.canvas.upperCanvasEl.getBoundingClientRect();
    const a = E.rects().trim;
    const card = { left: cv.left + a.x * vt[0] + vt[4], right: cv.left + (a.x + a.w) * vt[0] + vt[4], top: cv.top + a.y * vt[3] + vt[5] };
    const hit = [...document.querySelectorAll('.stage-bar button, .stage-bar .side-tab, .stage-bar .check-chip, .stage-bar .zoom-group, .stage-bar .side-tabs')].filter((b) => b.offsetParent !== null && b.getBoundingClientRect().width && !b.closest('#gloss-inside-note'))
      .filter((b) => { const q = b.getBoundingClientRect(); return q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }).map((b) => b.id || b.className);
    return { visible: !n.hidden && r.width > 0 && getComputedStyle(n).display !== 'none', r: { left: r.left, right: r.right, top: r.top, bottom: r.bottom }, card, hit, lang: document.documentElement.lang };
  });
  const check = (m, label, rtl) => {
    assert.ok(m.visible, `${label}: visible`);
    assert.deepStrictEqual(m.hit, [], `${label}: touches no button, chip, pill or tab`);
    assert.ok(m.r.bottom <= m.card.top - 16, `${label}: above the print-area label (note bottom ${m.r.bottom}, card top ${m.card.top})`);
    assert.ok(Math.abs((rtl ? m.r.right - m.card.right : m.r.left - m.card.left)) <= 3, `${label}: start edge on the card's (${JSON.stringify(m.r)} vs ${JSON.stringify(m.card)})`);
  };
  try {
    for (const [w, h, lang] of [[1024, 768, 'en'], [1366, 900, 'en'], [1920, 1080, 'en'], [900, 700, 'ar'], [1280, 800, 'ar']]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const page = await ctx.newPage();
      page.errors = [];
      page.on('pageerror', (e) => page.errors.push(String(e)));
      await page.goto(`${srv.base}/editor?product=bizcards`);
      await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
      await page.waitForTimeout(500);
      await page.click('#swatches [data-color="black"]');
      await page.waitForFunction(() => window.__editor.st.colorId === 'black');
      await goSide(page, 'back');
      await page.waitForTimeout(500);
      check(await probe(page), `${w}x${h} ${lang}`, lang === 'ar');
      if (w === 1366) {
        await page.click('#zoom-in'); await page.click('#zoom-in');
        await page.waitForTimeout(500);
        const z = await probe(page);
        assert.ok(z.visible && z.hit.length === 0, `1366 zoomed in twice: visible and touching nothing (${JSON.stringify(z)})`);
        await page.click('#zoom-fit');
        await page.waitForTimeout(400);
        check(await probe(page), '1366 after fit', false);
      }
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/black-empty-back-${w}-${lang}.png` }); // (screenshots only when asked, as plan-names-119)
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
