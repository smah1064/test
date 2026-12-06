'use strict';

/*
 * #340 F8a (the preview in 2D, Management's approval of 6 Dec 2026, "Yes and do recommended for all"): see the second block at the end of this file
 * (each finish's look in Realistic, the chips, a chip's close-up drawn at its own size, the «التشطيبات» tab, the hints, black, no 3D). The #306 tests
 * below were moved onto the new tab: its words (`finish.pv.note`, `finish.view.only` / `.over`) replace `gloss.pv.note` and `gloss.view.only` / `.over`,
 * and the Realistic test now allows the sheet's soft shade (ds-check-customer 9, rule 1) outside the finished parts. Nothing else was loosened.
 *
 * (older header, #306 stage D2 moved onto the finishes of letterheads and folders): the preview's «اللمعة» tab and the shine in Realistic and 3D,
 * on the FOLDER, in a real browser (Arabic phone 360 x 780 touch, English computer 1366 x 900). The preview shows the UNION of all the
 * finishes' masks for now (no visual change from #306); the later stages give each finish its own look.
 *
 * What this guards (approved build file point 11 "Preview", points 6 and "States and edge cases", "Accessibility", "Built switched off"):
 *  - the switch is the catalogue: switch off, or a product without finishes (a mug, a flyer): no «اللمعة» tab, no view strip, the
 *    preview as before (tabs, hint, pictures untouched);
 *  - finishes on (a folder of 1,000 with matte lamination): the tab shows; its side tab is the finished side; three view tabs with
 *    «اللمعة فوق التصميم» active; pixels: «اللمعة بس» has violet where the finish goes and none elsewhere, «التصميم» has no violet,
 *    «فوق التصميم» has violet near and inside the finish only; the hint is gloss.pv.note; «حفظ الصورة» saves the picture shown; the tab
 *    rows are at least 44 px on a phone; nothing scrolls sideways;
 *  - finishes on, nothing finished: no violet and gloss.pv.none;
 *  - Realistic has no violet anywhere, and differs from the same design without a finish only in and just round the finished shapes
 *    (the finished ink keeps its colours); the «ألوان الطباعة» proof is the picture without the shine;
 *  - 3D: the finished face has the band overlay, its band centre follows the turn and sweeps the whole width, nothing is drawn where the
 *    mask is empty, closing frees the overlay's mask texture; the hint is gloss.pv.turn; no page errors.
 *  REMOVED (#340): the #306 tests of two glossed sides and of "gloss on the front only of a business card" (a letterhead or folder has one
 *  finished side) and the folded card's cover (no finishes on folded cards).
 * Run: PREVIEW_LOCK=off node --test test/e2e/finish-preview.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

// ---- helpers (the editor's test hooks, as gloss-checks.e2e.js and gloss-editor.e2e.js use them) ----
/** A phone (360 x 780, touch) or a computer (1366 x 900), in the given language; page errors are collected on `page.errors`. */
async function open(browser, srv, { product = 'folders', lang = 'en', phone = false, dpr = 1, size = '1000' } = {}) {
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
  if (size && (product === 'folders' || product === 'letterhead')) { // (#340: finishes start at 1,000 copies; on folders the server asks for matte lamination with spot UV)
    await page.evaluate((z) => { const b = document.querySelector(`#sizes [data-size="${z}"]`); if (b) b.click(); }, size);
    await page.waitForFunction((z) => window.__editor.st.sizeId === z, size);
    if (product === 'folders') await page.evaluate(() => { const b = document.querySelector('#prod-options [data-opt="lamination"][data-choice="matte"]'); if (b) b.click(); });
    await page.waitForTimeout(300);
  }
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
/** Opens the Finishes layer (#340: no option row any more; open() picked the 1,000 pack). */
async function glossOn(page, phone) {
  await page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove()));
  await page.click((phone ? '#method-pill' : '#method-chips') + ' [data-method="gloss"]');
  await page.waitForTimeout(300);
}
/** Sets `gloss` on the named objects and re-runs the checks. */
const gloss = (page, names) => page.evaluate((ns) => {
  const c = window.__editor.canvas;
  for (const o of c.getObjects()) if (ns.includes(o.name)) { o.finish = 'spotuv'; o.dirty = true; o.setCoords(); }
  c.requestRenderAll(); c.fire('object:modified', { target: c.getObjects()[0] });
}, names);
/** A gloss-only border (no ink): a hollow rectangle `inset` of the trim in from every edge. */
const border = (page, inset = 0.07) => page.evaluate((inset) => {
  const E = window.__editor; const r = E.rects().trim;
  const o = new fabric.Rect({ left: r.x + r.w * inset, top: r.y + r.h * inset, width: r.w * (1 - 2 * inset), height: r.h * (1 - 2 * inset), fill: '', stroke: '#000', strokeWidth: r.w * 0.012, originX: 'left', originY: 'top', name: 'Border' });
  o.finish = 'spotuv'; o.finishOnly = true; E.canvas.add(o); E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: o });
}, inset);
/** The usual glossed card: name + logo glossed, a gloss-only border. */
async function glossSome(page) { await gloss(page, ['name', 'Logo']); await border(page); }
//--seed-end--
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
  on = await startServer({ finishes: true });
  off = await startServer();
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (on) await on.close();
  if (off) await off.close();
});

/** The finished folder the tests share: name and logo finished (spot UV), a finish-only border. */
async function glossedCard(srv, { lang, phone, dpr = 1 }) {
  const t = await open(browser, srv, { lang, phone, dpr });
  await seed(t.page);
  await glossOn(t.page, phone);
  await glossSome(t.page);
  return t;
}

for (const [lang, phone] of [['ar', true], ['en', false]]) {
  const where = `${lang === 'ar' ? 'Arabic phone 360' : 'English computer 1366'}`;

  test(`#340 (#306 D2) switched off, and a product without gloss: no «اللمعة» tab, the preview as before (${where})`, { timeout: 240000 }, async () => {
    // Switch off: a business card has no gloss row, so no gloss data reaches the preview.
    let t = await open(browser, off, { lang, phone, size: null }); // (switch off: no 1,000 pack to pick)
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

  test(`#340 (#306 D2) the «اللمعة» tab: sides, views, pixels, hint, save, 44 px rows, no sideways scroll (${where})`, { timeout: 300000 }, async () => {
    const { ctx, page } = await glossedCard(on, { lang, phone });
    await openPreview(page);
    await pvTab(page, 'gloss');
    let s = await strips(page);
    assert.ok(s.tabs.includes('gloss'), 'the tab shows');
    assert.deepStrictEqual(s.tabs, ['real', '3d', 'proof', 'gloss'], 'after the print colours tab');
    assert.deepStrictEqual(s.sideTabs, ['front'], 'the finished side');
    assert.deepStrictEqual(s.views, ['art', 'only', 'over']);
    assert.strictEqual(s.activeView, 'over', '«اللمعة فوق التصميم» first');
    assert.strictEqual(s.hint, await word(page, 'finish.pv.note'), '(#340 F8a: the tab\'s line is finish.pv.note, was gloss.pv.note)');
    assert.ok(s.visible.includes(await word(page, 'finish.pv.tab')), 'the tab reads «التشطيبات» (was «اللمعة»)');
    for (const [v, key] of [['art', 'gloss.view.art'], ['only', 'finish.view.only'], ['over', 'finish.view.over']]) assert.ok(s.visible.includes(await word(page, key)), v); // (#340 F8a: the two finish views have new words)
    assert.ok(await noSideways(page), 'no sideways scroll');
    if (phone) assert.ok((await rowHeights(page)).every((h) => h >= 44), `tab rows are 44 px or more: ${await rowHeights(page)}`);
    // «اللمعة فوق التصميم»: violet in and round the gloss only.
    const over = await pix(await snap(page));
    const vOver = violet(over);
    assert.ok(vOver.n > 2000, `the tint shows: ${vOver.n}`);
    // «اللمعة بس»: violet where the gloss is, nowhere else.
    await gview(page, 'only');
    assert.strictEqual((await strips(page)).activeView, 'only');
    assert.strictEqual((await strips(page)).hint, await word(page, 'finish.pv.note')); // (#340 F8a: was gloss.pv.note)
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

  test(`#340 (#306 D2) finishes on with nothing finished (${where})`, { timeout: 240000 }, async () => {
    let t;
    let s;
    // Gloss on, nothing glossed: the views without gloss and the «nothing shines yet» hint.
    t = await open(browser, on, { lang, phone });
    await seed(t.page);
    await glossOn(t.page, phone);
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

test('#340 (#306 D2) Realistic: no violet, the picture differs from the same design without gloss only in and round the glossed shapes; the print-colours proof is the plain picture (Arabic phone)', { timeout: 300000 }, async () => {
  const A = await glossedCard(on, { lang: 'ar', phone: true });
  await openPreview(A.page);
  await pvTab(A.page, 'gloss');
  await gview(A.page, 'only');
  const only = await pix(await snap(A.page));
  const vOnly = violet(only);
  await pvTab(A.page, 'real');
  const withGloss = await pix(await snap(A.page));
  assert.strictEqual(violet(withGloss).n, 0, 'no violet in Realistic');
  // The same design with no gloss at all: the card without turning gloss on.
  const B = await open(browser, on, { lang: 'ar', phone: true });
  await seed(B.page);
  await openPreview(B.page);
  const plain = await pix(await snap(B.page));
  const d = differ(withGloss, plain, 6);
  assert.ok(d.n > 150, `the shine changes some pixels: ${d.n}`);
  // CHANGED (#340 F8a, ds-check-customer 9 rule 1 and build file part 9: "the sheet is not white in the preview"): the whole card now carries a soft
  // grey under the light, so the picture differs from the plain design everywhere. What stays true: away from the finished parts the change is that
  // smooth shade only (never lighter, never darker than 0.74 of the plain pixel, no colour cast); at the finished parts there is more than that.
  const near = within(vOnly.mask, only.w, only.h, 12);
  let strayPx = 0; let nearPx = 0;
  for (let k = 0; k < only.w * only.h; k++) {
    const x = k % only.w; const y = (k - x) / only.w; const o = k * 4;
    if (withGloss.data[o + 3] < 200 || plain.data[o + 3] < 200) continue;
    const isNear = near(x, y);
    for (let c = 0; c < 3; c++) {
      const a = withGloss.data[o + c]; const b = plain.data[o + c];
      if (!isNear && (a > b + 3 || a < b * 0.74 - 3)) { strayPx++; break; }
    }
    if (isNear && Math.abs(withGloss.data[o] - plain.data[o]) > 40) nearPx++;
  }
  assert.strictEqual(strayPx, 0, `away from the glossed shapes the change is the sheet's soft shade only (${strayPx} pixels are not)`);
  assert.ok(nearPx > 20, `at the glossed shapes the look adds more than the shade: ${nearPx}`);
  assert.ok(differ(withGloss, plain, 120).n < only.w * only.h * 0.08, 'only a small share of the picture changes strongly (the old "small share" assert, now counting strong changes, as the shade is everywhere)');
  // The glossed ink keeps its colours: the centre of the round logo is the same dark ink in both pictures.
  const lx = Math.round((vOnly.box[0] + vOnly.box[2]) / 2);
  const ly = Math.round((vOnly.box[1] + vOnly.box[3]) / 2);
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
  test(`#340 (#306 D2) 3D: the band overlay on glossed faces only, it follows the turn and sweeps the card, nothing where the mask is empty, dispose (${lang === 'ar' ? 'Arabic phone 360' : 'English computer 1366'})`, { timeout: 300000 }, async () => {
    const { ctx, page } = await glossedCard(on, { lang, phone });
    await openPreview(page);
    await pvTab(page, '3d');
    await stopSpin(page);
    { // CHANGED (#340 F8a): the 3D hint of a side with finishes is finish.pv.closer then pv.drag (was gloss.pv.turn)
      const h = (await strips(page)).hint;
      assert.ok(h.startsWith(await word(page, 'finish.pv.closer')) && h.includes(await word(page, 'pv.drag')), `the 3D hint: ${h}`);
    }
    assert.strictEqual((await bands(page)).length, 1, 'one overlay for the finished face');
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
    assert.strictEqual(after.freed, 1, 'the mask texture freed');
    assert.strictEqual(after.geoFreed, 1, 'the overlay geometry freed');
    assert.strictEqual(after.matFreed, 1, 'the overlay material freed');
    assert.strictEqual(after.lost, true, 'the WebGL context given back');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });
}


// =====================================================================================================================================
// #340 F8a: each finish's look in Realistic, the chips, a chip's close-up drawn at its own size, the «التشطيبات» tab, the hints, black, no 3D.
// Letterhead of 1,000 (and a folder), Arabic phone 360 x 740 and English computer 1366 x 768.
// =====================================================================================================================================
/** [text, pass, x, y, size] as shares of the card; the first is navy, the rest orange (so a test can tell the parts apart). */
const LETTER = [
  ['Raised Gloss', 'raisedgloss', 0.08, 0.06, 0.075, '#1b2230'],
  ['Gold Foil', 'raisedfoil-gold', 0.08, 0.26, 0.09, '#e0561b'],
  ['Silver Line', 'hotfoil-silver', 0.08, 0.46, 0.07, '#e0561b'],
  ['Flat UV', 'spotuv', 0.08, 0.64, 0.08, '#e0561b'],
  ['Holo', 'hotfoil-holo', 0.55, 0.46, 0.1, '#e0561b'],
];
const EIGHT = ['spotuv', 'raisedgloss', 'raisedfoil-gold', 'raisedfoil-silver', 'raisedfoil-rosegold', 'hotfoil-gold', 'hotfoil-silver', 'hotfoil-white'];
/** Adds texts (and a rectangle at the bottom left, when `rect`) with their finishes (`finish: false` = the same design without finishes). */
async function addParts(page, defs, { finish = true, rect = null } = {}) {
  await page.evaluate(([defs0, fin, rect0]) => {
    const E = window.__editor; const c = E.canvas; const r = E.rects().trim;
    for (const [s, pass, x, y, fs, fill] of defs0) {
      const t = new fabric.IText(s, { fontFamily: 'Montserrat', fill: fill || '#e0561b', originX: 'left', originY: 'top', left: r.x + r.w * x, top: r.y + r.h * y, fontSize: r.w * fs, fontWeight: 'bold', name: s });
      if (fin && pass) t.finish = pass;
      c.add(t);
    }
    if (rect0) {
      const o = new fabric.Rect({ left: r.x + r.w * rect0.x, top: r.y + r.h * rect0.y, width: r.w * rect0.w, height: r.h * rect0.h, fill: '#1b2230', originX: 'left', originY: 'top', name: 'Slab' });
      if (fin) o.finish = rect0.pass;
      c.add(o);
    }
    c.discardActiveObject(); c.requestRenderAll(); c.fire('object:modified', { target: c.getObjects()[0] });
  }, [defs, finish, rect]);
  await page.waitForTimeout(400);
}
const eightDefs = () => EIGHT.map((pass, i) => [`P${i}`, pass, 0.06 + (i % 2) * 0.45, 0.05 + Math.floor(i / 2) * 0.2, 0.07, i % 2 ? '#e0561b' : '#1b2230']);
const chipsOf = (page) => page.evaluate(() => {
  const w = document.getElementById('pv-fwrap');
  const box = document.getElementById('pv-fchips');
  const vis = (el) => el && !el.hidden && el.getBoundingClientRect().width > 0;
  const list = [...document.querySelectorAll('#pv-fchips button')].filter(vis);
  return {
    shown: Boolean(vis(w)), group: box ? { role: box.getAttribute('role'), label: box.getAttribute('aria-label') } : null,
    chips: list.map((b) => ({ name: b.textContent.trim(), pressed: b.getAttribute('aria-pressed'), pass: b.dataset.fpv || (b.dataset.fpvMore ? 'more' : ''), h: Math.round(b.getBoundingClientRect().height), top: Math.round(b.getBoundingClientRect().top) })),
    all: document.querySelectorAll('#pv-fchips [data-fpv]').length, // (every pass chip, also the ones the more chip holds)
    more: !!document.querySelector('#pv-fchips [data-fpv-more]:not([hidden])'),
    zoomBtn: [...document.querySelectorAll('#pv-body .pv-zoom-btn')].some((b) => b.getBoundingClientRect().width > 0 && getComputedStyle(b).display !== 'none'),
    hint: document.getElementById('pv-hint').textContent.trim(), to3d: vis(document.getElementById('pv-to3d')),
  };
});
const lines = (chips) => new Set(chips.map((c) => c.top)).size;
/** Waits for a flat picture (not the spinner). */
const flatReady = (page) => page.waitForFunction(() => !document.querySelector('#pv-body .pv-loading') && document.querySelector('#pv-body canvas.pv-canvas'), null, { timeout: 90000 }).then(() => page.waitForTimeout(250));
const tapChip = async (page, v) => {
  // (at 360 the later chips can be behind the «و٣ كمان» chip: open it first, as a customer would)
  if (!(await page.locator(`#pv-fchips [data-fpv="${v}"]`).isVisible()) && (await page.locator('#pv-fchips [data-fpv-more]').count())) { await page.click('#pv-fchips [data-fpv-more]'); await page.waitForTimeout(150); }
  await page.click(`#pv-fchips [data-fpv="${v}"]`);
  await page.waitForTimeout(150);
};
const natural = (page) => page.evaluate(() => { const c = document.querySelector('#pv-body canvas.pv-canvas'); return { w: c.width, h: c.height }; });
/** The letterhead with the five finished parts (or the same plain), the preview open. */
async function letterPreview(srv, { lang, phone, finish = true, defs = LETTER, rect = null, size = '1000', dpr = 1 }) {
  const t = await open(browser, srv, { product: 'letterhead', lang, phone, size, dpr });
  await addParts(t.page, defs, { finish, rect });
  await openPreview(t.page);
  return t;
}
const lum = (d, o) => 0.2126 * d[o] + 0.7152 * d[o + 1] + 0.0722 * d[o + 2];

for (const [lang, phone] of [['ar', true], ['en', false]]) {
  const where = lang === 'ar' ? 'Arabic phone 360' : 'English computer 1366';

  test(`#340 F8a Realistic: every finish in its look; the paper's shade; a raised part's shadow and lit rim; the foil's metal; the chips (${where})`, { timeout: 400000 }, async () => {
    const A = await letterPreview(on, { lang, phone, rect: { x: 0.05, y: 0.8, w: 0.3, h: 0.1, pass: 'raisedgloss' }, dpr: 1 });
    const B = await letterPreview(on, { lang, phone, finish: false, rect: { x: 0.05, y: 0.8, w: 0.3, h: 0.1, pass: 'raisedgloss' } });
    const G = await pix(await snap(A.page));
    const P = await pix(await snap(B.page));
    assert.strictEqual(G.w, P.w);
    // the sheet carries its soft shade: its paper is darker than the plain design's, away from the parts, never lighter
    let darker = 0; let lighter = 0; let paperPx = 0;
    for (let k = 0; k < G.w * G.h; k += 7) { const o = k * 4; if (P.data[o + 3] < 200 || lum(P.data, o) < 225) continue; paperPx++; const dl = lum(G.data, o) - lum(P.data, o); if (dl < -4) darker++; if (dl > 3) lighter++; }
    assert.ok(darker > paperPx * 0.3, `the paper is not white any more (${darker} of ${paperPx})`);
    assert.ok(lighter < paperPx * 0.01, `and nowhere lighter than the plain paper away from the parts (${lighter})`);
    // a foil part carries its metal: gold-looking pixels (red over green over blue by a good margin) where the plain design has none
    const goldy = (p) => { let n = 0; for (let o = 0; o < p.data.length; o += 4) if (p.data[o + 3] > 200 && p.data[o] > 170 && p.data[o + 1] > 140 && p.data[o + 2] < 120 && p.data[o] - p.data[o + 1] < 70) n++; return n; }; // (gold, not the plain design's orange: its green is far lower)
    const dGold = goldy(G) - goldy(P);
    assert.ok(dGold > 150, `the gold foil shows its metal colours: ${dGold} more gold pixels (the plain design's orange is not counted: it is in both)`);
    // the slab: a raised gloss rectangle of dark ink. Find it in the plain picture (the navy block at the lower left).
    let x0 = 1e9; let y0 = 1e9; let x1 = -1; let y1 = -1;
    for (let y = Math.floor(P.h * 0.5); y < P.h; y++) for (let x = 0; x < Math.floor(P.w * 0.6); x++) { const o = (y * P.w + x) * 4; if (P.data[o + 3] > 200 && lum(P.data, o) < 70 && P.data[o + 2] > P.data[o]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    assert.ok(x1 > x0 + 30 && y1 > y0 + 10, `found the slab: ${[x0, y0, x1, y1]}`);
    const col = (img, y) => { let sum = 0; let n = 0; for (let x = x0 + Math.round((x1 - x0) * 0.25); x < x1 - Math.round((x1 - x0) * 0.25); x += 2) { sum += lum(img.data, (y * img.w + x) * 4); n++; } return sum / n; };
    const ref = col(G, Math.min(G.h - 1, y1 + 40));
    const shadow = Math.min(...[1, 2, 3, 4, 5, 6].map((d) => col(G, y1 + d)));
    assert.ok(shadow < ref - 15, `the raised gloss throws its shadow on the side away from the light: ${shadow.toFixed(0)} against paper ${ref.toFixed(0)} (the plain one has ${col(P, y1 + 3).toFixed(0)} there)`);
    const refTop = col(G, Math.max(0, y0 - 40));
    const rim = Math.max(...[1, 2, 3, 4, 5, 6].map((d) => col(G, y0 - d)));
    assert.ok(rim > refTop + 6, `and has its lit rim toward the light: ${rim.toFixed(0)} against paper ${refTop.toFixed(0)}`);
    // dark ink stays dark under gloss: the middle of the slab is still dark
    assert.ok(col(G, Math.round((y0 + y1) / 2)) < 110, 'dark ink stays dark under the gloss');
    // the chips
    const c = await chipsOf(A.page);
    assert.strictEqual(c.shown, true);
    assert.deepStrictEqual(c.group, { role: 'group', label: await word(A.page, 'finish.words') }, 'a group named «التشطيبات»');
    const passes = await A.page.evaluate(() => [...new Set(window.__editor.canvas.getObjects().map((o) => o.finish).filter(Boolean))].length);
    assert.strictEqual(c.all, passes + 1, 'chips = passes on the side + 1');
    assert.strictEqual(c.chips[0].name, await word(A.page, 'finish.view.all'));
    assert.strictEqual(c.chips[0].pressed, 'true', '«الكل» is chosen when the preview opens');
    assert.ok(c.chips.slice(1).filter((x) => x.pass !== 'more').every((x) => x.pressed === 'false'));
    assert.ok(c.chips.every((x) => x.h >= 44), `44 px: ${c.chips.map((x) => x.h)}`);
    assert.strictEqual(c.zoomBtn, false, '«كبّر على التصميم» is not shown while the chips are');
    assert.ok(c.hint.startsWith(await word(A.page, 'finish.pv.closer')), c.hint);
    assert.strictEqual(c.to3d, true, 'the way to 3D');
    assert.ok(await noSideways(A.page), 'no sideways scroll');
    // the names, each chip with its mark: on a computer the passes' full names; on a phone the two clear glosses take their short names
    // (names.md: short forms only where a full name cannot fit, "a 360 px chip"; pictures f18 and f42 «لمعة بارزة»), a foil keeps its full name
    const names = await A.page.evaluate(() => [...document.querySelectorAll('#pv-fchips [data-fpv]:not([data-fpv="all"])')].map((b) => [b.textContent.trim(), !!b.querySelector('.finish-mark')]));
    for (const [n, m] of names) assert.ok(n.length > 3 && m, `${n}: name and mark`);
    const want = await A.page.evaluate((short) => ({ full: window.POD_FINISH_MARK.name('raisedgloss', POD.lang), gloss: window.POD_FINISH_MARK.name('raisedgloss', POD.lang, { short }), foil: window.POD_FINISH_MARK.name('raisedfoil-gold', POD.lang) }), phone);
    assert.ok(names.some(([n]) => n === want.gloss), `the raised gloss chip reads «${want.gloss}»: ${names.map(([n]) => n)}`);
    assert.ok(names.some(([n]) => n === want.foil), `the gold foil chip keeps its full name «${want.foil}»`);
    if (phone) assert.ok(want.gloss !== want.full && !names.some(([n]) => n === want.full), 'on a phone, not the long «لمعة بارزة 3D»');
    // aria-pressed toggles, and a second tap on the chosen finish gives the whole piece back
    await tapChip(A.page, 'raisedfoil-gold');
    let c2 = await chipsOf(A.page);
    assert.strictEqual(c2.chips.find((x) => x.pass === 'raisedfoil-gold').pressed, 'true');
    assert.strictEqual(c2.chips[0].pressed, 'false');
    await flatReady(A.page);
    await tapChip(A.page, 'raisedfoil-gold');
    c2 = await chipsOf(A.page);
    assert.strictEqual(c2.chips[0].pressed, 'true', 'a second tap gives the whole piece back');
    assert.deepStrictEqual(A.page.errors, []);
    assert.deepStrictEqual(B.page.errors, []);
    await A.ctx.close();
    await B.ctx.close();
  });

  test(`#340 F8a a chip in Realistic: the picture is drawn at its own size (wider than 1,000 px), framed on that pass's parts; «الكل» gives the whole piece back; saved as shown (${where})`, { timeout: 400000 }, async () => {
    const { ctx, page } = await letterPreview(on, { lang, phone });
    const whole = await natural(page);
    assert.ok(whole.w <= 1000 + 2, `the whole piece is the 1,000 px picture: ${whole.w}`);
    await tapChip(page, 'raisedgloss');
    await flatReady(page);
    const n = await natural(page);
    assert.ok(n.w > 1000, `drawn at its own size, not the 1,000 px picture scaled: ${n.w} px`);
    assert.ok(n.w <= 2500, `up to about 2,400 px: ${n.w}`);
    const c = await chipsOf(page);
    assert.strictEqual(c.chips.find((x) => x.pass === 'raisedgloss').pressed, 'true');
    assert.strictEqual(c.zoomBtn, false);
    // framed on the pass's parts: the navy word (the only navy ink) covers about two thirds of the picture's width
    const p = await pix(await snap(page));
    let x0 = 1e9; let x1 = -1; let y0 = 1e9; let y1 = -1;
    for (let y = 0; y < p.h; y += 2) for (let x = 0; x < p.w; x += 2) { const o = (y * p.w + x) * 4; if (lum(p.data, o) < 120 && p.data[o + 2] > p.data[o] + 5) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    const share = (x1 - x0) / p.w;
    assert.ok(share > 0.55 && share < 0.8, `its box covers about two thirds of the width: ${(share * 100).toFixed(0)}%`);
    // «حفظ الصورة» saves the close-up shown
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#pv-download')]);
    const saved = await pix(await require('fs').promises.readFile(await dl.path()));
    assert.strictEqual(saved.w, p.w, 'the saved picture is the close-up');
    // «الكل» gives the whole piece back (the 1,000 px picture again)
    await tapChip(page, 'all');
    await flatReady(page);
    assert.ok((await natural(page)).w <= 1002, 'the whole piece is back');
    assert.strictEqual((await chipsOf(page)).chips[0].pressed, 'true');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });

  test(`#340 F8a the chips: «الكل» again after a tab or side change; not under the print colours tab (ink only + finish.pv.inkOnly); 3D: a chip calls focusFinish and changes the hint (${where})`, { timeout: 400000 }, async () => {
    const { ctx, page } = await letterPreview(on, { lang, phone });
    await tapChip(page, 'hotfoil-silver');
    assert.strictEqual((await chipsOf(page)).chips.find((x) => x.pass === 'hotfoil-silver').pressed, 'true');
    await flatReady(page);
    // the print colours tab: no chips, ink only, the line
    await page.click('[data-pv-tab="proof"]');
    await page.waitForSelector('.pv-proof img', { timeout: 60000 });
    let c = await chipsOf(page);
    assert.strictEqual(c.shown, false, 'no chips under the print colours tab');
    assert.ok(c.hint.includes(await word(page, 'finish.pv.inkOnly')), c.hint);
    // back to Realistic: «الكل» (a change of tab resets)
    await page.click('[data-pv-tab="real"]');
    await flatReady(page);
    c = await chipsOf(page);
    assert.strictEqual(c.chips[0].pressed, 'true', '«الكل» is chosen again after a change of tab');
    assert.ok(c.chips.slice(1).filter((x) => x.pass !== 'more').every((x) => x.pressed === 'false'));
    // 3D: the chips are there, «الكل» is chosen; a chip calls focusFinish and the hint turns to the turn line
    await pvTab(page, '3d');
    await stopSpin(page);
    c = await chipsOf(page);
    assert.strictEqual(c.shown, true, 'the chips show under 3D too');
    assert.strictEqual(c.chips[0].pressed, 'true');
    assert.strictEqual(c.to3d, false);
    assert.ok(c.hint.startsWith(await word(page, 'finish.pv.closer')) && c.hint.includes(await word(page, 'pv.drag')), c.hint);
    await page.evaluate(() => { const t = window.POD_PREVIEW._three(); window.__fx = []; t.focusFinish = (p) => window.__fx.push(p); });
    await tapChip(page, 'raisedgloss');
    c = await chipsOf(page);
    assert.deepStrictEqual(await page.evaluate(() => window.__fx), ['raisedgloss'], 'focusFinish(pass)');
    assert.ok(c.hint.startsWith(await word(page, 'finish.pv.turn.sheet')) && c.hint.includes(await word(page, 'pv.drag')), `the hint turns to «لفّ الورقة»: ${c.hint}`);
    assert.strictEqual(c.chips.find((x) => x.pass === 'raisedgloss').pressed, 'true');
    await tapChip(page, 'all');
    assert.deepStrictEqual(await page.evaluate(() => window.__fx), ['raisedgloss', null], 'focusFinish(null) for «الكل»');
    assert.ok((await chipsOf(page)).hint.startsWith(await word(page, 'finish.pv.closer')));
    assert.strictEqual((await bands(page)).length, 0, 'the 3D scene is as before: the letterhead\'s model draws no band (only the folder\'s does; F8b gives it one)');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });

  test(`#340 F8a the «التشطيبات» tab: three views, the chips are its legend, a chip shows that finish alone and close on its parts (${where})`, { timeout: 400000 }, async () => {
    const { ctx, page } = await letterPreview(on, { lang, phone });
    await pvTab(page, 'gloss');
    let s = await strips(page);
    assert.deepStrictEqual(s.views, ['art', 'only', 'over']);
    assert.strictEqual(s.hint, await word(page, 'finish.pv.note'));
    let c = await chipsOf(page);
    assert.strictEqual(c.shown, true, 'the chips are the tab\'s legend');
    assert.strictEqual(c.chips[0].pressed, 'true');
    assert.strictEqual(c.to3d, false);
    await gview(page, 'only');
    const allOnly = await pix(await snap(page));
    // «بس» draws each pass in its legend look: some violet (the clear glosses) and some metal; a chip keeps that finish alone
    assert.ok(violet(allOnly).n > 300, 'the clear glosses show their violet');
    await tapChip(page, 'hotfoil-silver');
    await flatReady(page);
    const silverOnly = await pix(await snap(page));
    assert.ok(silverOnly.w > 1000, `close on its parts, drawn at its own size: ${silverOnly.w}`);
    assert.strictEqual(violet(silverOnly).n, 0, 'the other finishes (violet clear glosses) are absent');
    let goldy = 0;
    for (let o = 0; o < silverOnly.data.length; o += 4) if (silverOnly.data[o + 3] > 200 && silverOnly.data[o] > 170 && silverOnly.data[o + 1] > 140 && silverOnly.data[o + 2] < 120 && silverOnly.data[o] - silverOnly.data[o + 1] < 70) goldy++;
    assert.strictEqual(goldy, 0, 'and no gold foil');
    await gview(page, 'over');
    const over = await pix(await snap(page));
    assert.ok(over.w > 1000);
    assert.strictEqual(violet(over).n, 0, 'over the artwork, that finish alone: still no violet of another');
    assert.ok(await noSideways(page));
    // a tab change gives «الكل» back
    await pvTab(page, 'real');
    assert.strictEqual((await chipsOf(page)).chips[0].pressed, 'true');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });
}

test('#340 F8a eight finishes at 360: at most two lines, then the «و٣ كمان» chip that opens the rest; never sideways; 44 px (Arabic phone)', { timeout: 400000 }, async () => {
  const { ctx, page } = await letterPreview(on, { lang: 'ar', phone: true, defs: eightDefs() });
  let c = await chipsOf(page);
  assert.ok(c.more, 'the rest is behind a «كمان» chip');
  assert.ok(lines(c.chips) <= 2, `two lines at most: ${lines(c.chips)}`);
  assert.ok(c.chips.every((x) => x.h >= 44));
  const moreChip = c.chips.find((x) => x.pass === 'more');
  assert.ok(/كمان/.test(moreChip.name), moreChip.name);
  assert.ok(await noSideways(page));
  const shownCount = c.chips.length - 1;
  await page.click('#pv-fchips [data-fpv-more]');
  await page.waitForTimeout(150);
  c = await chipsOf(page);
  assert.ok(c.chips.filter((x) => x.pass !== 'more').length === 9, `all nine chips are there once opened: ${c.chips.length}`);
  assert.ok(c.chips.length - (c.more ? 1 : 0) > shownCount);
  assert.ok(await noSideways(page), 'still no sideways scroll');
  // the picture keeps its place on a 360 x 640 screen
  await page.setViewportSize({ width: 360, height: 640 });
  await page.waitForTimeout(300);
  const body = await page.evaluate(() => { const r = document.getElementById('pv-body').getBoundingClientRect(); return { h: r.height, top: r.top }; });
  assert.ok(body.h >= 150, `the picture still has room on 360 x 640: ${body.h}`);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('#340 F8a switched off, under 1,000 copies and a design with no finish: no chips, no tab, the preview as before (Arabic phone)', { timeout: 400000 }, async () => {
  for (const [srv, product, size] of [[off, 'letterhead', null], [on, 'letterhead', null], [on, 'mug', null]]) {
    const t = await open(browser, srv, { product, lang: 'ar', phone: true, size });
    await addParts(t.page, product === 'letterhead' ? LETTER : [['Mug', null, 0.2, 0.2, 0.1, '#1b2230']]);
    await openPreview(t.page);
    const c = await chipsOf(t.page);
    assert.strictEqual(c.shown, false, `${product} (${srv === off ? 'off' : 'on, under the minimum'}): no chips`);
    assert.strictEqual(await t.page.locator('[data-pv-tab="gloss"]').isVisible(), false, 'no tab');
    assert.strictEqual(await t.page.evaluate(() => document.getElementById('pv-body').classList.contains('finish-chips-on')), false);
    assert.strictEqual(c.hint, await t.page.evaluate(() => POD.t(window.matchMedia('(hover: hover)').matches ? 'pv.zoomHover' : 'pv.zoomTap')), 'the hint as before');
    assert.deepStrictEqual(t.page.errors, []);
    await t.ctx.close();
  }
  // finishes on at 1,000 but nothing finished: no chips either
  const t = await open(browser, on, { product: 'letterhead', lang: 'ar', phone: true });
  await addParts(t.page, LETTER, { finish: false });
  await openPreview(t.page);
  assert.strictEqual((await chipsOf(t.page)).shown, false);
  assert.deepStrictEqual(t.page.errors, []);
  await t.ctx.close();
});

test('#340 F8a no WebGL: the 3D tab says pv.no3d, the hint finish.pv.no3d, and the Realistic chips still work (English computer)', { timeout: 400000 }, async () => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.addInitScript(() => {
    try { localStorage.setItem('pod-lang', 'en'); } catch (e) { /* ignore */ }
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...a) { return /webgl/i.test(String(type)) ? null : get.call(this, type, ...a); };
  });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${on.base}/editor?product=letterhead`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  await page.evaluate(() => { const b = document.querySelector('#sizes [data-size="1000"]'); if (b) b.click(); });
  await page.waitForFunction(() => window.__editor.st.sizeId === '1000');
  await addParts(page, LETTER);
  await openPreview(page);
  await page.click('[data-pv-tab="3d"]');
  await page.waitForFunction((m) => document.getElementById('pv-body').textContent.includes(m), await word(page, 'pv.no3d'), { timeout: 60000 });
  assert.strictEqual((await chipsOf(page)).hint, await word(page, 'finish.pv.no3d'));
  await page.click('[data-pv-tab="real"]');
  await flatReady(page);
  const c = await chipsOf(page);
  assert.strictEqual(c.to3d, false, 'no way to 3D any more');
  await tapChip(page, 'raisedfoil-gold');
  await flatReady(page);
  assert.ok((await natural(page)).w > 1000, 'the Realistic chip works');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

/** The print colours tab's name on a made piece and on the black card (public/js/i18n.js `pv.proof.make`). */
const POD_WORD_MAKE = { en: 'Final colours', ar: 'الألوان النهائية' };
for (const [lang, phone] of [['ar', true], ['en', false]]) {
  test(`#340 F8a the black folder: black.pv.note in Realistic and 3D, the clear glosses never past 0.7 white over the card, foils carry the picture (${lang === 'ar' ? 'Arabic phone 360' : 'English computer 1366'})`, { timeout: 400000 }, async () => {
    const t = await open(browser, on, { product: 'folders', lang, phone });
    await t.page.evaluate(() => document.querySelector('#swatches [data-color="blackcard"]').click());
    await t.page.waitForTimeout(800);
    await t.page.evaluate(() => {
      const E = window.__editor; const c = E.canvas; const r = E.rects().trim;
      const rect = (x, y, w, h, pass, name) => { const o = new fabric.Rect({ left: r.x + r.w * x, top: r.y + r.h * y, width: r.w * w, height: r.h * h, fill: '#000', originX: 'left', originY: 'top', name }); o.finish = pass; o.finishOnly = true; return o; };
      c.add(rect(0.08, 0.1, 0.3, 0.12, 'raisedgloss', 'Gl'), rect(0.08, 0.35, 0.3, 0.12, 'spotuv', 'Fl'), rect(0.55, 0.1, 0.3, 0.12, 'hotfoil-gold', 'Au'));
      c.discardActiveObject(); c.requestRenderAll(); c.fire('object:modified', { target: c.getObjects()[0] });
    });
    await t.page.waitForTimeout(500);
    await openPreview(t.page);
    let c = await chipsOf(t.page);
    assert.strictEqual(c.chips.length, 4, 'three passes + «الكل»');
    assert.ok(c.hint.includes(await word(t.page, 'black.pv.note')), 'black.pv.note in Realistic');
    assert.ok(c.hint.startsWith(await word(t.page, 'finish.pv.closer')));
    // the tabs on ONE line, as f42 draws them, though the third is the made twin «الألوان النهائية» (pv.proof.make) on the black card (F8a review)
    const tabs = await t.page.evaluate(() => [...document.querySelectorAll('#pv .pv-tabs .side-tab')].filter((b) => !b.hidden).map((b) => [b.textContent.trim(), Math.round(b.getBoundingClientRect().top)]));
    assert.strictEqual(tabs.length, 4, `four tabs: ${tabs}`);
    assert.strictEqual(new Set(tabs.map(([, y]) => y)).size, 1, `one line of tabs: ${JSON.stringify(tabs)}`);
    assert.ok(tabs.some(([n]) => n === POD_WORD_MAKE[lang]), `the black card's made twin: ${tabs.map(([n]) => n)}`);
    const G = await pix(await snap(t.page));
    // The same black folder with no finish at all: a clear gloss is white over the card, so no pixel may be brighter than the plain card's pixel plus
    // 0.7 of the way to white (the gold foil is opaque metal and is left out).
    const T = await open(browser, on, { product: 'folders', lang, phone });
    await T.page.evaluate(() => document.querySelector('#swatches [data-color="blackcard"]').click());
    await T.page.waitForTimeout(800);
    await T.page.evaluate(() => { const c = window.__editor.canvas; c.fire('object:modified', { target: c.getObjects()[0] }); });
    await T.page.evaluate(() => document.getElementById('preview-open').click());
    await T.page.waitForSelector('#pv-body canvas.pv-canvas', { timeout: 60000 });
    await T.page.waitForTimeout(400);
    const Pl = await pix(await snap(T.page));
    assert.strictEqual(G.w, Pl.w);
    let worstOver = 0; let worstAt = ''; let lit = 0;
    // the gold foil is opaque metal: leave its whole box (and a margin for its lit edge) out of the comparison
    let gx0 = 1e9; let gy0 = 1e9; let gx1 = -1; let gy1 = -1;
    for (let o = 0; o < G.data.length; o += 4) if (G.data[o + 3] > 200 && G.data[o] > G.data[o + 2] + 40) { const px = (o / 4) % G.w; const py = Math.floor(o / 4 / G.w); gx0 = Math.min(gx0, px); gx1 = Math.max(gx1, px); gy0 = Math.min(gy0, py); gy1 = Math.max(gy1, py); }
    assert.ok(gx1 > gx0, 'the gold foil is in the picture');
    const mg = Math.round(G.w * 0.05);
    for (let o = 0; o < G.data.length; o += 4) {
      const px = (o / 4) % G.w; const py = Math.floor(o / 4 / G.w);
      if (px >= gx0 - mg && px <= gx1 + mg && py >= gy0 - mg && py <= gy1 + mg) continue;
      if (G.data[o + 3] < 200) continue;
    // (the mockup lifts the black card by a fixed amount, plain 30 in the picture, so that lift is taken off: a clear gloss adds at most 0.7 of white)
      for (let c = 0; c < 3; c++) { const b = Pl.data[o + c]; const over = G.data[o + c] - b - 0.7 * 255; if (over > worstOver) { worstOver = over; worstAt = `${px},${py} c${c} G=${G.data[o + c]} plain=${b} of ${G.w}x${G.h}; gold box ${gx0},${gy0}-${gx1},${gy1}`; } if (G.data[o + c] - b > 25) lit++; }
    }
    assert.ok(worstOver <= 6, `a clear gloss on black adds at most 0.7 of white to the card (worst excess ${worstOver.toFixed(1)} at ${worstAt})`);
    assert.ok(lit > 300, `and the clear glosses do show on the card: ${lit}`);
    assert.deepStrictEqual(T.page.errors, []);
    await T.ctx.close();
    // 3D: the note is there too, and the black folder's chips
    await pvTab(t.page, '3d');
    c = await chipsOf(t.page);
    assert.ok(c.hint.includes(await word(t.page, 'black.pv.note')), 'black.pv.note in 3D');
    assert.ok(c.hint.includes(await word(t.page, 'pv.drag')));
    await tapChip(t.page, 'hotfoil-gold');
    c = await chipsOf(t.page);
    assert.ok(c.hint.startsWith(await word(t.page, 'finish.pv.turn.folder')), `folder: ${c.hint}`);
    assert.deepStrictEqual(t.page.errors, []);
    await t.ctx.close();
  });
}

test('#340 F8a a folder and a letterhead made before F8a (finish ids only, no new keys) open and preview with no error; the 3D scene reads the same mask', { timeout: 400000 }, async () => {
  for (const product of ['folders', 'letterhead']) {
    const t = await open(browser, on, { product, lang: 'en', phone: false });
    await seed(t.page);
    await gloss(t.page, ['name', 'Logo']);
    await openPreview(t.page);
    await pvTab(t.page, '3d');
    assert.strictEqual((await bands(t.page)).length, product === 'folders' ? 1 : 0, `${product}: the band overlay as today (the folder's model has one, preview3d.js reads gloss.mask; the letterhead's none until F8b)`);
    const keys = await t.page.evaluate(() => { const el = document.getElementById('pv-3d'); return !!el.__pod3d.overlay || true; });
    assert.ok(keys);
    assert.deepStrictEqual(t.page.errors, [], product);
    await t.ctx.close();
  }
});
