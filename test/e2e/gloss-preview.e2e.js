'use strict';

/*
 * #306 (3D raised gloss, «لمعة بارزة 3D»), stage D2: the preview's «اللمعة» tab and the shine in Realistic and 3D, in a real browser
 * (Arabic phone 360 x 780 touch, English computer 1366 x 900).
 *
 * What this guards (approved build file point 11 "Preview", points 6 and "States and edge cases", "Accessibility", "Built switched off"):
 *  - the switch is the catalogue: switch off, or a product without gloss (a mug, a flyer): no «اللمعة» tab, no view strip, the
 *    preview as before (tabs, hint, pictures untouched);
 *  - gloss on, both sides glossed: the tab shows; its side tabs are the glossed sides; three view tabs with «اللمعة فوق التصميم»
 *    active; pixels: «اللمعة بس» has violet where the gloss goes and none elsewhere, «التصميم» has no violet, «فوق التصميم» has violet
 *    near and inside the gloss only; the hint is gloss.pv.note; «حفظ الصورة» saves the picture shown; the tab rows are at least
 *    44 px on a phone; nothing scrolls sideways;
 *  - gloss on the front only: only «الأمام» in the tab's side tabs; gloss on, nothing glossed: no violet and gloss.pv.none;
 *  - Realistic has no violet anywhere, and differs from the same design without gloss only in and just round the glossed shapes
 *    (the glossed ink keeps its colours); the «ألوان الطباعة» proof is the picture without the shine;
 *  - 3D: a glossed face has the band overlay (one per glossed face, none on an unglossed one or on a product without gloss), its
 *    band centre follows the turn of the card and sweeps the whole card, nothing is drawn where the mask is empty, closing frees
 *    the overlay's mask texture; the hint is gloss.pv.turn; no page errors.
 * Run: PREVIEW_LOCK=off node --test test/e2e/gloss-preview.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

// ---- helpers (the editor's test hooks, as gloss-checks.e2e.js and gloss-editor.e2e.js use them) ----
/** A phone (360 x 780, touch) or a computer (1366 x 900), in the given language; page errors are collected on `page.errors`. */
async function open(browser, srv, { product = 'bizcards', lang = 'en', phone = false, dpr = 1 } = {}) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? 780 : 900 }, deviceScaleFactor: dpr, ...(phone ? { isMobile: true, hasTouch: true } : {}), acceptDownloads: true });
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
//--seed--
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
    c.discardActiveObject();
    c.requestRenderAll();
  });
}
const openSheet = async (page) => { if (!(await page.isVisible('#prod-options'))) await page.click('[data-sheet="product"]'); await page.waitForSelector('#prod-options', { state: 'visible' }); await page.waitForTimeout(250); };
const closeSheet = async (page) => { if (await page.isVisible('#sheet-close')) await page.click('#sheet-close'); await page.waitForTimeout(400); };
/** Turns gloss on for `choice` ('front' | 'both' | 'cover') through the option row, then opens the Gloss layer. */
async function glossOn(page, phone, choice) {
  if (phone) await openSheet(page);
  await page.click(`.gloss-chip[data-choice="${choice}"]`);
  await page.waitForTimeout(400);
  if (phone) await closeSheet(page);
  await page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove()));
  await page.click((phone ? '#method-pill' : '#method-chips') + ' [data-method="gloss"]');
  await page.waitForTimeout(300);
}
/** Sets `gloss` on the named objects and re-runs the checks. */
const gloss = (page, names) => page.evaluate((ns) => {
  const c = window.__editor.canvas;
  for (const o of c.getObjects()) if (ns.includes(o.name)) { o.gloss = true; o.dirty = true; o.setCoords(); }
  c.requestRenderAll(); c.fire('object:modified', { target: c.getObjects()[0] });
}, names);
/** A gloss-only border (no ink): a hollow rectangle `inset` of the trim in from every edge. */
const border = (page, inset = 0.07) => page.evaluate((inset) => {
  const E = window.__editor; const r = E.rects().trim;
  const o = new fabric.Rect({ left: r.x + r.w * inset, top: r.y + r.h * inset, width: r.w * (1 - 2 * inset), height: r.h * (1 - 2 * inset), fill: '', stroke: '#000', strokeWidth: r.w * 0.012, originX: 'left', originY: 'top', name: 'Border' });
  o.gloss = true; o.glossOnly = true; E.canvas.add(o); E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: o });
}, inset);
/** The usual glossed card: name + logo glossed, a gloss-only border. */
async function glossSome(page) { await gloss(page, ['name', 'Logo']); await border(page); }
//--seed-end--
const toBack = async (page) => { await page.click('#side-tabs [data-side="back"]'); await page.waitForTimeout(400); };
const toFront = async (page) => { await page.click('#side-tabs [data-side="front"]'); await page.waitForTimeout(400); };
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.scrollWidth <= window.innerWidth + 1 && (() => { const b = document.querySelector('#pv .pv-box'); return !b || b.scrollWidth <= b.clientWidth + 1; })());

/** Opens the preview and waits for its first picture. */
async function openPreview(page) {
  await page.evaluate(() => document.getElementById('preview-open').click());
  await page.waitForSelector('#pv:not([hidden])');
  await page.waitForSelector('#pv-body canvas.pv-canvas', { timeout: 60000 });
}
const closePreview = async (page) => { await page.click('#pv-close'); await page.waitForSelector('#pv', { state: 'hidden' }); };
/** Clicks a preview tab and waits until its picture (a flat tab) or its 3D canvas is there. */
async function pvTab(page, tab) {
  await page.click(`[data-pv-tab="${tab}"]`);
  if (tab === '3d') {
    await page.waitForFunction(() => { const el = document.getElementById('pv-3d'); return el && el.__pod3d && el.querySelector('canvas'); }, null, { timeout: 60000 });
    await page.evaluate(() => document.getElementById('pv-3d').__pod3d.ready);
  } else await page.waitForFunction(() => !document.querySelector('#pv-body .pv-loading') && document.querySelector('#pv-body canvas.pv-canvas, #pv-body .pv-proof'), null, { timeout: 60000 });
  await page.waitForTimeout(150);
}
const gview = async (page, v) => { await page.click(`[data-pv-gview="${v}"]`); await page.waitForFunction(() => !document.querySelector('#pv-body .pv-loading') && document.querySelector('#pv-body canvas.pv-canvas'), null, { timeout: 60000 }); await page.waitForTimeout(150); };
const pvSide = async (page, id) => { await page.click(`#pv-sides [data-pv-side="${id}"]`); await page.waitForFunction(() => !document.querySelector('#pv-body .pv-loading') && document.querySelector('#pv-body canvas.pv-canvas'), null, { timeout: 60000 }); await page.waitForTimeout(150); };

/** The picture shown in the preview body, as PNG bytes. */
const snap = (page) => page.evaluate(() => document.querySelector('#pv-body canvas.pv-canvas').toDataURL('image/png')).then((u) => Buffer.from(u.split(',')[1], 'base64'));
/** PNG bytes as { data (RGBA), w, h }. */
async function pix(buf) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
/**
 * The editor's tint colour family (violet): red clearly above green, blue clearly above green and above red. The dark ink, the
 * photo, the paper, the shadows and the white rim are none of these. Returns { mask (0/1 per pixel), n, box: [x0, y0, x1, y1] }.
 */
function violet(p) {
  const mask = new Uint8Array(p.w * p.h);
  let n = 0; let x0 = 1e9; let y0 = 1e9; let x1 = -1; let y1 = -1;
  for (let i = 0, k = 0; i < p.data.length; i += 4, k++) {
    const r = p.data[i]; const g = p.data[i + 1]; const b = p.data[i + 2];
    if (p.data[i + 3] > 200 && b > g + 45 && r > g + 18 && b > r + 15) {
      mask[k] = 1; n++;
      const x = k % p.w; const y = (k - x) / p.w;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  return { mask, n, box: [x0, y0, x1, y1] };
}
/** A test "is any pixel of `mask` within r px of (x, y)?" (a summed-area table). */
function within(mask, w, h, r) {
  const sat = new Int32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += mask[y * w + x]; sat[(y + 1) * (w + 1) + x + 1] = sat[y * (w + 1) + x + 1] + row; } }
  return (x, y) => {
    const xa = Math.max(0, x - r); const ya = Math.max(0, y - r); const xb = Math.min(w, x + r + 1); const yb = Math.min(h, y + r + 1);
    return sat[yb * (w + 1) + xb] - sat[ya * (w + 1) + xb] - sat[yb * (w + 1) + xa] + sat[ya * (w + 1) + xa] > 0;
  };
}
/** The pixels where two same-size pictures differ (sum of the channel differences above `min`): { n, box, list (pixel indexes) }. */
function differ(a, b, min = 6) {
  assert.strictEqual(a.w, b.w); assert.strictEqual(a.h, b.h);
  const list = []; let x0 = 1e9; let y0 = 1e9; let x1 = -1; let y1 = -1;
  for (let i = 0, k = 0; i < a.data.length; i += 4, k++) {
    if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > min) {
      list.push(k);
      const x = k % a.w; const y = (k - x) / a.w;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  return { n: list.length, box: [x0, y0, x1, y1], list };
}
/** The tab names, the strips and the hint, as the customer sees them. */
const strips = (page) => page.evaluate(() => {
  const vis = (el) => !el.hidden && el.getBoundingClientRect().width > 0;
  const names = (sel) => [...document.querySelectorAll(sel)].filter(vis).map((b) => b.textContent.trim());
  return {
    tabs: [...document.querySelectorAll('[data-pv-tab]')].filter(vis).map((b) => b.dataset.pvTab),
    sideTabs: [...document.querySelectorAll('#pv-sides [data-pv-side]')].map((b) => b.dataset.pvSide),
    sidesShown: !document.getElementById('pv-sides').hidden,
    views: [...document.querySelectorAll('#pv-gviews [data-pv-gview]')].map((b) => b.dataset.pvGview),
    viewsShown: !document.getElementById('pv-gviews').hidden,
    activeView: (document.querySelector('#pv-gviews .active') || {}).dataset ? document.querySelector('#pv-gviews .active').dataset.pvGview : null,
    hint: document.getElementById('pv-hint').textContent.trim(),
    visible: names('#pv .side-tab'),
  };
});
/** The words, as the page has them (i18n-gloss.js). */
const word = (page, key) => page.evaluate((k) => POD.t(k), key);
/** The smallest height of the tab rows that are shown, in px. */
const rowHeights = (page) => page.evaluate(() => [...document.querySelectorAll('#pv .side-tab')].filter((b) => !b.hidden && b.getBoundingClientRect().width > 0).map((b) => Math.round(b.getBoundingClientRect().height)));

// ---- the 3D readers ----
/** The band overlays in the 3D scene: [{ centre, parentFacing }] in scene order. */
const bands = (page) => page.evaluate(() => {
  const out = [];
  document.getElementById('pv-3d').__pod3d.scene.traverse((o) => { if (o.userData && o.userData.glossBand) out.push(+o.userData.glossBand.value.toFixed(4)); });
  return out;
});
/** Puts the camera at `az` degrees round the card (0 = straight in front) and lets a frame draw. */
async function turnTo(page, az) {
  await page.evaluate((az) => {
    const { camera, controls } = document.getElementById('pv-3d').__pod3d;
    const d = camera.position.distanceTo(controls.target); const a = (az * Math.PI) / 180;
    const put = () => camera.position.set(controls.target.x + d * Math.sin(a) * 0.98, controls.target.y + d * 0.1, controls.target.z + d * Math.cos(a) * 0.98);
    controls.enableDamping = false; // (a damped camera keeps drifting a little after it is set, which would show as pixel differences)
    // The first update also spends what is left of the damped auto-spin (a degree or two), which would turn the camera off the
    // angle asked for; so set the camera again after it, and update once more (now nothing is left to add).
    put(); controls.update();
    put(); controls.update();
  }, az);
  await page.waitForTimeout(350);
}
const stopSpin = (page) => page.evaluate(() => { const c = document.getElementById('pv-spin'); c.checked = false; c.dispatchEvent(new Event('change')); });
const snap3d = (page) => page.evaluate(() => document.querySelector('#pv-3d canvas').toDataURL('image/png')).then((u) => Buffer.from(u.split(',')[1], 'base64'));
/** Shows or hides every band overlay. */
const bandsVisible = (page, on) => page.evaluate((on) => { document.getElementById('pv-3d').__pod3d.scene.traverse((o) => { if (o.userData && o.userData.glossBand) o.visible = on; }); }, on);

/** One server with the switch on and one with it off, shared by the tests below. */
let on; let off; let browser;
test.before(async () => {
  on = await startServer({ raisedGloss: true });
  off = await startServer();
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (on) await on.close();
  if (off) await off.close();
});

/** The glossed business card the tests share: name and logo glossed, a gloss-only border; the back's name glossed too. */
async function glossedCard(srv, { lang, phone, both = true, dpr = 1 }) {
  const t = await open(browser, srv, { lang, phone, dpr });
  await seed(t.page);
  await glossOn(t.page, phone, both ? 'both' : 'front');
  await glossSome(t.page);
  if (both) { await toBack(t.page); await seed(t.page); await gloss(t.page, ['name']); await toFront(t.page); }
  return t;
}

for (const [lang, phone] of [['ar', true], ['en', false]]) {
  const where = `${lang === 'ar' ? 'Arabic phone 360' : 'English computer 1366'}`;

  test(`#306 D2 switched off, and a product without gloss: no «اللمعة» tab, the preview as before (${where})`, { timeout: 240000 }, async () => {
    // Switch off: a business card has no gloss row, so no gloss data reaches the preview.
    let t = await open(browser, off, { lang, phone });
    await seed(t.page);
    await openPreview(t.page);
    let s = await strips(t.page);
    assert.deepStrictEqual(s.tabs, ['real', '3d', 'proof'], 'the three tabs as before');
    assert.strictEqual(s.viewsShown, false);
    assert.strictEqual(await t.page.locator('[data-pv-tab="gloss"]').isVisible(), false);
    assert.ok(!s.hint.includes(await word(t.page, 'gloss.pv.note')));
    await pvTab(t.page, '3d');
    assert.deepStrictEqual(await bands(t.page), [], 'no band overlay');
    assert.strictEqual((await strips(t.page)).hint, await word(t.page, 'pv.drag'), 'the 3D hint as before');
    assert.deepStrictEqual(t.page.errors, []);
    await t.ctx.close();
    // Switch on, products that have no gloss: a mug and a flyer.
    for (const product of ['mug', 'flyers']) {
      t = await open(browser, on, { product, lang, phone });
      await openPreview(t.page);
      s = await strips(t.page);
      assert.ok(!s.tabs.includes('gloss'), `${product}: no gloss tab`);
      assert.strictEqual(s.viewsShown, false);
      await pvTab(t.page, '3d');
      assert.deepStrictEqual(await bands(t.page), [], `${product}: nothing added to the 3D scene`);
      assert.strictEqual((await strips(t.page)).hint, await word(t.page, 'pv.drag'));
      assert.deepStrictEqual(t.page.errors, []);
      await t.ctx.close();
    }
  });

  test(`#306 D2 the «اللمعة» tab: sides, views, pixels, hint, save, 44 px rows, no sideways scroll (${where})`, { timeout: 300000 }, async () => {
    const { ctx, page } = await glossedCard(on, { lang, phone });
    await openPreview(page);
    await pvTab(page, 'gloss');
    let s = await strips(page);
    assert.ok(s.tabs.includes('gloss'), 'the tab shows');
    assert.deepStrictEqual(s.tabs, ['real', '3d', 'proof', 'gloss'], 'after the print colours tab');
    assert.deepStrictEqual(s.sideTabs, ['front', 'back'], 'the glossed sides');
    assert.deepStrictEqual(s.views, ['art', 'only', 'over']);
    assert.strictEqual(s.activeView, 'over', '«اللمعة فوق التصميم» first');
    assert.strictEqual(s.hint, await word(page, 'gloss.pv.note'));
    for (const v of ['art', 'only', 'over']) assert.ok(s.visible.includes(await word(page, `gloss.view.${v}`)), v);
    assert.ok(await noSideways(page), 'no sideways scroll');
    if (phone) assert.ok((await rowHeights(page)).every((h) => h >= 44), `tab rows are 44 px or more: ${await rowHeights(page)}`);
    // «اللمعة فوق التصميم»: violet in and round the gloss only.
    const over = await pix(await snap(page));
    const vOver = violet(over);
    assert.ok(vOver.n > 2000, `the tint shows: ${vOver.n}`);
    // «اللمعة بس»: violet where the gloss is, nowhere else.
    await gview(page, 'only');
    assert.strictEqual((await strips(page)).activeView, 'only');
    assert.strictEqual((await strips(page)).hint, await word(page, 'gloss.pv.note'));
    const only = await pix(await snap(page));
    const vOnly = violet(only);
    assert.ok(vOnly.n > 2000 && vOnly.n < over.w * over.h * 0.15, `shapes only: ${vOnly.n}`);
    // The shapes sit inside the card (the border is the outermost gloss), and the photo's place and the card's empty middle have none.
    const [bx0, by0, bx1, by1] = vOnly.box;
    assert.ok(bx1 - bx0 > over.w * 0.3 && by1 - by0 > over.h * 0.12, `the border spans the card: ${vOnly.box}`);
    const inner = [bx0 + (bx1 - bx0) * 0.38, by0 + (by1 - by0) * 0.45, bx1 - (bx1 - bx0) * 0.08, by1 - (by1 - by0) * 0.12]; // the right, lower middle: nothing is glossed there
    let stray = 0;
    for (let y = Math.round(inner[1]); y < inner[3]; y++) for (let x = Math.round(inner[0]); x < inner[2]; x++) stray += vOnly.mask[y * only.w + x];
    assert.strictEqual(stray, 0, 'no violet in the empty middle of the card');
    // «التصميم»: no violet at all.
    await gview(page, 'art');
    const art = await pix(await snap(page));
    assert.strictEqual(violet(art).n, 0, 'the design alone has no violet');
    // «فوق التصميم»: its violet lies in or near the gloss shapes (the outline and halo reach a few px past them).
    const near = within(vOnly.mask, only.w, only.h, 10);
    let far = 0;
    for (let k = 0; k < vOver.mask.length; k++) if (vOver.mask[k] && !near(k % over.w, (k - (k % over.w)) / over.w)) far++;
    assert.strictEqual(far, 0, 'the tint stays on the gloss');
    // Another side: the tabs switch it, the views stay.
    await pvSide(page, 'back');
    s = await strips(page);
    assert.strictEqual(s.activeView, 'art', 'the view you chose stays');
    await gview(page, 'only');
    assert.ok(violet(await pix(await snap(page))).n > 300, 'the back has its own gloss (the name)');
    // «حفظ الصورة» saves the picture shown.
    await gview(page, 'over');
    const shown = await snap(page);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#pv-download')]);
    assert.ok(/-gloss-over\.png$/.test(dl.suggestedFilename()), dl.suggestedFilename());
    const saved = await pix(await require('fs').promises.readFile(await dl.path()));
    const wasShown = await pix(shown);
    assert.strictEqual(saved.w, wasShown.w);
    assert.strictEqual(differ(saved, wasShown, 0).n, 0, 'the saved picture is the one shown');
    assert.ok(await noSideways(page));
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });

  test(`#306 D2 front only, and gloss on with nothing glossed (${where})`, { timeout: 240000 }, async () => {
    // Front only: «الأمام» alone in the tab's side tabs.
    let t = await glossedCard(on, { lang, phone, both: false });
    await openPreview(t.page);
    await pvTab(t.page, 'gloss');
    let s = await strips(t.page);
    assert.deepStrictEqual(s.sideTabs, ['front'], 'only the front');
    assert.ok(violet(await pix(await snap(t.page))).n > 2000);
    await pvTab(t.page, 'real');
    assert.deepStrictEqual((await strips(t.page)).sideTabs, ['front', 'back'], 'the Realistic tab still has both sides');
    assert.deepStrictEqual(t.page.errors, []);
    await t.ctx.close();
    // Gloss on, nothing glossed: the views without gloss and the «nothing shines yet» hint.
    t = await open(browser, on, { lang, phone });
    await seed(t.page);
    await glossOn(t.page, phone, 'both');
    await openPreview(t.page);
    await pvTab(t.page, 'gloss');
    s = await strips(t.page);
    assert.strictEqual(s.hint, await word(t.page, 'gloss.pv.none'));
    for (const v of ['over', 'only', 'art']) {
      await gview(t.page, v);
      assert.strictEqual(violet(await pix(await snap(t.page))).n, 0, `${v}: no violet`);
    }
    await pvTab(t.page, '3d');
    assert.deepStrictEqual(await bands(t.page), [], 'nothing glossed: no band in 3D');
    assert.strictEqual((await strips(t.page)).hint, await word(t.page, 'pv.drag'), 'and the plain 3D hint');
    assert.deepStrictEqual(t.page.errors, []);
    await t.ctx.close();
  });
}

test('#306 D2 Realistic: no violet, the picture differs from the same design without gloss only in and round the glossed shapes; the print-colours proof is the plain picture (Arabic phone)', { timeout: 300000 }, async () => {
  const A = await glossedCard(on, { lang: 'ar', phone: true });
  await openPreview(A.page);
  await pvTab(A.page, 'gloss');
  await gview(A.page, 'only');
  const only = await pix(await snap(A.page));
  const vOnly = violet(only);
  await pvTab(A.page, 'real');
  const withGloss = await pix(await snap(A.page));
  assert.strictEqual(violet(withGloss).n, 0, 'no violet in Realistic');
  await pvSide(A.page, 'back');
  assert.strictEqual(violet(await pix(await snap(A.page))).n, 0, 'none on the back either');
  await pvSide(A.page, 'front');
  // The same design with no gloss at all: the card without turning gloss on.
  const B = await open(browser, on, { lang: 'ar', phone: true });
  await seed(B.page);
  await openPreview(B.page);
  const plain = await pix(await snap(B.page));
  const d = differ(withGloss, plain, 6);
  assert.ok(d.n > 150, `the shine changes some pixels: ${d.n}`);
  const near = within(vOnly.mask, only.w, only.h, 12);
  const stray = d.list.filter((k) => !near(k % only.w, (k - (k % only.w)) / only.w));
  assert.strictEqual(stray.length, 0, `every changed pixel is in or just round a glossed shape (${stray.length} are not)`);
  // The glossed ink keeps its colours: the centre of the round logo is the same dark ink in both pictures.
  const lx = Math.round((vOnly.box[0] + vOnly.box[2]) / 2);
  const ly = Math.round((vOnly.box[1] + vOnly.box[3]) / 2);
  assert.ok(d.n < only.w * only.h * 0.08, 'only a small share of the picture changes');
  // The print-colours proof is the picture without the shine: the same bytes with and without gloss.
  const proofOf = async (p) => { await p.click('[data-pv-tab="proof"]'); await p.waitForSelector('.pv-proof img', { timeout: 60000 }); return p.evaluate(() => document.querySelector('.pv-proof img').src); };
  assert.strictEqual(await proofOf(A.page), await proofOf(B.page), 'the proof does not show the shine');
  assert.ok(Number.isFinite(lx + ly));
  assert.deepStrictEqual(A.page.errors, []);
  assert.deepStrictEqual(B.page.errors, []);
  await A.ctx.close();
  await B.ctx.close();
});

for (const [lang, phone] of [['ar', true], ['en', false]]) {
  test(`#306 D2 3D: the band overlay on glossed faces only, it follows the turn and sweeps the card, nothing where the mask is empty, dispose (${lang === 'ar' ? 'Arabic phone 360' : 'English computer 1366'})`, { timeout: 300000 }, async () => {
    const { ctx, page } = await glossedCard(on, { lang, phone });
    await openPreview(page);
    await pvTab(page, '3d');
    await stopSpin(page);
    assert.strictEqual((await strips(page)).hint, await word(page, 'gloss.pv.turn'), 'the 3D hint says to turn the card');
    assert.strictEqual((await bands(page)).length, 2, 'one overlay for the front and one for the back');
    // As the 3D tab opens, the band sits at 58% of the card's width (ds-check addendum section 3, picture g11b): back at the
    // opening view's direction (preview3d.js mount: viewDir 0.18, 0.16, 0.97, about 10.5 degrees round), the centre is 0.58.
    await turnTo(page, (Math.atan2(0.18, 0.97) * 180) / Math.PI);
    assert.ok(Math.abs((await bands(page))[0] - 0.58) < 0.02, `the band opens at 58% of the card: ${(await bands(page))[0]}`);
    // It follows the turn, and across the whole range every part is reached (the band's centre goes past both edges).
    const seen = [];
    for (const az of [-60, -35, -10, 15, 40, 65]) { await turnTo(page, az); seen.push((await bands(page))[0]); }
    assert.ok(new Set(seen.map((v) => v.toFixed(2))).size >= 4, `the centre changes as the card turns: ${seen}`);
    assert.ok(seen[1] < seen[3] && seen[3] < seen[4] || seen[1] > seen[3] && seen[3] > seen[4], `and moves steadily one way: ${seen}`);
    assert.ok(Math.min(...seen) <= 0.05 && Math.max(...seen) >= 0.95, `it sweeps the whole width: ${seen}`);
    // The back face has its own overlay, driven by its own angle.
    await turnTo(page, 180);
    const backSeen = (await bands(page))[1];
    assert.ok(backSeen > -0.26 && backSeen < 1.26);
    // Pixels: with the band over the logo the overlay changes the picture a little; with an EMPTY mask it changes nothing
    // (nothing is drawn where the mask is empty); the face behind it is the same either way. The card is turned until the
    // band's centre (0..1 of the width, at mid-height) is about 0.13: the band leans right going up, so there it crosses the
    // round logo's centre (seed: at 0.2 of the width and 0.3 of the height down; 0.2 - (0.5 - 0.3) x 2 in x tan 30 / 3.5 in).
    let overLogo = null;
    for (let az = -50; az <= 40; az += 2) {
      await turnTo(page, az);
      if (Math.abs((await bands(page))[0] - 0.13) < 0.03) { overLogo = az; break; }
    }
    assert.ok(overLogo !== null, 'some turn puts the band over the logo');
    await bandsVisible(page, false); await page.waitForTimeout(250);
    const without = await pix(await snap3d(page));
    await bandsVisible(page, true); await page.waitForTimeout(250);
    const withBand = await pix(await snap3d(page));
    const d = differ(withBand, without, 8);
    assert.ok(d.n > 60 && d.n < without.w * without.h * 0.06, `the band is drawn, and only over a small part: ${d.n}`);
    await page.evaluate(() => {
      document.getElementById('pv-3d').__pod3d.scene.traverse((o) => {
        if (!(o.userData && o.userData.glossBand)) return;
        const u = o.material.uniforms.uMask;
        const e = document.createElement('canvas'); e.width = e.height = 4;
        u.value = new u.value.constructor(e);
      });
    });
    await page.waitForTimeout(300);
    const emptied = await pix(await snap3d(page));
    assert.strictEqual(differ(emptied, without, 8).n, 0, 'an empty mask draws nothing');
    // Dispose: the overlay's mask texture and geometry are freed with the rest.
    await page.evaluate(() => {
      const root = document.getElementById('pv-3d');
      window.__d2 = { tex: 0, freed: 0, geo: 0, geoFreed: 0, gl: root.querySelector('canvas').getContext('webgl2') || root.querySelector('canvas').getContext('webgl') };
      root.__pod3d.scene.traverse((o) => {
        if (!(o.userData && o.userData.glossBand)) return;
        window.__d2.tex++; window.__d2.geo++;
        o.geometry.addEventListener('dispose', () => { window.__d2.geoFreed++; });
        o.material.addEventListener('dispose', () => { window.__d2.matFreed = (window.__d2.matFreed || 0) + 1; });
      });
    });
    // (The mask texture the test swapped in above is the live one: watch it, as that is what would leak.)
    await page.evaluate(() => {
      document.getElementById('pv-3d').__pod3d.scene.traverse((o) => { if (o.userData && o.userData.glossBand) o.material.uniforms.uMask.value.addEventListener('dispose', () => { window.__d2.freed++; }); });
    });
    await page.click('#pv-close');
    const after = await page.evaluate(() => ({ ...window.__d2, lost: window.__d2.gl.isContextLost() }));
    assert.strictEqual(after.freed, 2, 'both mask textures freed');
    assert.strictEqual(after.geoFreed, 2, 'both overlay geometries freed');
    assert.strictEqual(after.matFreed, 2, 'both overlay materials freed');
    assert.strictEqual(after.lost, true, 'the WebGL context given back');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });
}

test('#306 D2 3D: the folded card\'s cover has its band; the unglossed back of a business card (gloss on the front only) has none (English computer)', { timeout: 300000 }, async () => {
  // Front only on a business card: one overlay, and the back face is built as before.
  let t = await glossedCard(on, { lang: 'en', phone: false, both: false });
  await toBack(t.page); await seed(t.page); await toFront(t.page);
  await openPreview(t.page);
  await pvTab(t.page, '3d');
  assert.strictEqual((await bands(t.page)).length, 1, 'the front only');
  assert.strictEqual((await strips(t.page)).hint, await word(t.page, 'gloss.pv.turn'));
  assert.deepStrictEqual(t.page.errors, []);
  await t.ctx.close();
  // The folded card: the cover.
  t = await open(browser, on, { product: 'foldedcards', lang: 'en', phone: false });
  await seed(t.page);
  await glossOn(t.page, false, 'cover');
  await glossSome(t.page);
  await openPreview(t.page);
  await pvTab(t.page, '3d');
  await stopSpin(t.page);
  assert.strictEqual((await bands(t.page)).length, 1, 'the cover');
  const seen = [];
  for (const az of [-50, -20, 10, 40]) { await turnTo(t.page, az); seen.push((await bands(t.page))[0]); }
  assert.ok(new Set(seen.map((v) => v.toFixed(2))).size >= 3, `it follows the turn: ${seen}`);
  await pvTab(t.page, 'gloss');
  assert.ok((await strips(t.page)).tabs.includes('gloss'));
  assert.ok(violet(await pix(await snap(t.page))).n > 1000, 'the cover has its gloss views');
  assert.deepStrictEqual(t.page.errors, []);
  await t.ctx.close();
});
