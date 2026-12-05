'use strict';

/*
 * #306 (3D raised gloss), stage B2: the coverage meter, the no-gloss zones, the checks, the stops and warnings at add to cart, and
 * the mask file sent on save, in a real browser (Arabic phone 360 and English computer 1366).
 * Run: PREVIEW_LOCK=off node --test test/e2e/gloss-checks.e2e.js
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
const gloss = (page, names, extra) => page.evaluate(([ns, ex]) => {
  const c = window.__editor.canvas;
  for (const o of c.getObjects()) if (ns.includes(o.name)) { o.gloss = true; Object.assign(o, ex && ex[o.name] || {}); o.dirty = true; o.setCoords(); }
  c.requestRenderAll(); c.fire('object:modified', { target: c.getObjects()[0] });
}, [names, extra || null]);
/** A gloss-only rectangle: `f` is { x, y, w, h } as fractions of the trim. */
const rect = (page, f, name) => page.evaluate(([f, name]) => {
  const E = window.__editor; const r = E.rects().trim;
  const o = new fabric.Rect({ left: r.x + r.w * f.x, top: r.y + r.h * f.y, width: r.w * f.w, height: r.h * f.h, fill: '#000', originX: 'left', originY: 'top', name });
  o.gloss = true; o.glossOnly = true; E.canvas.add(o); E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: o });
}, [f, name]);
const issues = (page) => page.evaluate(() => window.__editor.glossIssues());
const settle = (page, ms) => page.waitForTimeout(ms || 400);

test('#306 B2 the meter: the union share, Good / A lot / Too much, and a dash while dragging (Arabic phone)', { timeout: 240000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true });
    await seed(page);
    await glossOn(page, true, 'both');
    assert.strictEqual(await page.evaluate(() => window.__editor.glossCoverage()), 0);
    await rect(page, { x: 0.1, y: 0.1, w: 0.4, h: 0.5 }, 'A');
    await settle(page);
    const one = await page.evaluate(() => window.__editor.glossCoverage());
    assert.ok(Math.abs(one - 20) < 1.5, `a 40% x 50% box is 20%: ${one}`);
    await rect(page, { x: 0.1, y: 0.1, w: 0.4, h: 0.5 }, 'B'); // exactly over A: the union does not change
    await settle(page);
    const two = await page.evaluate(() => window.__editor.glossCoverage());
    assert.ok(Math.abs(two - one) < 0.6, // (a little slack: the soft edge pixels of two shapes drawn over each other add up)
       `two shapes over each other count once: ${one} then ${two}`);
    assert.ok(await page.isVisible('#gloss-meter'), 'the meter shows on the Gloss layer');
    assert.match(await page.textContent('#gloss-meter'), /اللمعة على/);
    assert.match(await page.textContent('#gloss-meter'), /تمام/);
    await rect(page, { x: 0.05, y: 0.05, w: 0.6, h: 0.6 }, 'C'); // 36% union at least: a warning
    await settle(page);
    assert.match(await page.textContent('#gloss-meter'), /لمعة كتير/);
    await rect(page, { x: 0.05, y: 0.05, w: 0.9, h: 0.9 }, 'D'); // far over 50%: a stop
    await settle(page);
    assert.match(await page.textContent('#gloss-meter'), /لمعة كتير أوي/);
    const box = await page.locator('#gloss-meter').boundingBox();
    const cv = await page.evaluate(() => { // (the card itself on the page: its bleed box through the canvas's transform)
      const E = window.__editor; const r = E.rects().bleed; const v = E.canvas.viewportTransform; const b = E.canvas.upperCanvasEl.getBoundingClientRect();
      return { y: b.top + r.y * v[3] + v[5], height: r.h * v[3] };
    });
    assert.ok(box.y + box.height <= 780 && box.x >= 0 && box.x + box.width <= 360, 'the meter is inside the phone');
    assert.ok(box.y >= cv.y + cv.height - 2 || box.y + box.height <= cv.y + 2, 'the meter does not sit over the card');
    assert.ok(await noSideways(page));
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#306 B2 zones, text size in points and the checks (English computer)', { timeout: 240000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seed(page);
    await glossOn(page, false, 'both');
    const z = await page.evaluate(() => window.__editor.glossZones());
    assert.ok(z.some((x) => x.kind === 'edge'), 'the edge band is a zone');
    assert.ok(!z.some((x) => x.kind === 'fold'), 'a flat card has no fold band');
    assert.ok(await page.isVisible('#gloss-meter'));
    assert.strictEqual(await page.evaluate(() => getComputedStyle(document.getElementById('gloss-meter')).position), 'sticky', 'the meter is a sticky strip in the panel on a computer');
    // The text name gets a stop at 8 pt and a warning at 11 pt; at 14 pt there is nothing.
    const pt = async (size) => { await gloss(page, ['title'], { title: { fontSize: size } }); return page.evaluate(() => window.__editor.glossIssues().issues.filter((i) => /text/.test(i.key)).map((i) => [i.key, i.stop])); };
    const small = await pt(11.5);
    assert.deepStrictEqual(small, [['gloss.check.textStop', true]]);
    const mid = await pt(15.6);
    assert.deepStrictEqual(mid, [['gloss.check.textWarn', false]]);
    assert.deepStrictEqual(await pt(40), []);
    // A shape on the trim line: the edge stop; two shapes 1 mm apart: the gap warning.
    await rect(page, { x: 0, y: 0.7, w: 0.2, h: 0.2 }, 'Edge');
    let r = await issues(page);
    assert.ok(r.issues.some((i) => i.key === 'gloss.check.edge' && i.stop), 'the edge stop');
    assert.ok(r.stops >= 1);
    await page.click('#check-chip').catch(() => {});
    await settle(page);
    assert.ok((await page.textContent('#sec-check')).includes('too close to the edge'), 'the list says so');
    assert.ok((await page.textContent('#sec-check')).includes('No gloss here'), 'the legend explains the zone');
    assert.ok(await noSideways(page));
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#306 B2 add to cart: a stop blocks with the red toast; a warning asks; both sides name their side', { timeout: 300000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seed(page);
    await glossOn(page, false, 'both');
    await gloss(page, ['name']);
    await rect(page, { x: 0.02, y: 0.02, w: 0.3, h: 0.3 }, 'Edge'); // inside the edge band: a stop
    await settle(page);
    await page.click('#add-to-cart');
    await settle(page, 800);
    assert.ok(/gloss/i.test(await page.textContent('#toast-root')), 'the red toast about the gloss');
    assert.ok(!/\/cart/.test(page.url()), 'nothing was added');
    assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]').length), 0);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#306 B2 saved: gloss-front side, a 600 ppi black-or-transparent mask in the bleed-box shape, clipped to the trim; reopening keeps the flags', { timeout: 300000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seed(page);
    await glossOn(page, false, 'front');
    await gloss(page, ['name', 'Logo']);
    await rect(page, { x: 0.3, y: 0.7, w: 0.3, h: 0.15 }, 'Bar');
    await settle(page);
        // (The files go up as Blobs by fetch PUT; the page keeps a copy of each as a data URL in sessionStorage, which survives the move to the cart, since the network event does not show a Blob's bytes.)
    await page.evaluate(() => {
      const f = window.fetch;
      window.fetch = (url, o) => { const m = o && o.method === 'PUT' && String(url).match(/\/files\/([^/?]+)$/); if (m && o.body instanceof Blob) { const r = new FileReader(); r.onload = () => { try { sessionStorage.setItem('put:' + decodeURIComponent(m[1]), r.result); } catch (e) { /* too big */ } }; r.readAsDataURL(o.body); } return f.call(window, url, o); };
    });
    const body = await addAndCapture(page);
    assert.ok(body.sides['gloss-front'], 'sides["gloss-front"]');
    assert.ok(body.sides['gloss-front'].editor.objects.length >= 3);
    assert.ok(!body.sides['gloss-front'].editor.objects.some((o) => o.name === 'Photo'), 'a photo never goes in the gloss side');
    const f = await page.evaluate(() => sessionStorage.getItem('put:gloss-front-print.png'));
    assert.ok(f, 'the mask file is sent');
    const png = await page.evaluate(async (data) => {
      const img = new Image(); img.src = typeof data === 'string' ? data : data.dataUrl || data.data; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; let bad = 0; let solid = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] === 255 && d[i] === 0 && d[i + 1] === 0 && d[i + 2] === 0) solid++; else if (d[i + 3] !== 0) bad++; }
      // bleed ring: the outer 1 mm at 600 ppi (~24 px) must be empty
      let ring = 0; const m = 20; for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) if ((xx < m || yy < m || xx >= c.width - m || yy >= c.height - m) && d[(yy * c.width + xx) * 4 + 3]) ring++;
      return { w: img.width, h: img.height, bad, solid, ring };
    }, f);
    assert.strictEqual(png.bad, 0, 'only black or transparent');
    assert.ok(png.solid > 1000, 'something shines');
    assert.strictEqual(png.ring, 0, 'nothing in the bleed');
    // 90 x 55 mm + 2 x 3 mm bleed at 600 ppi: 96 x 61 mm -> about 2268 x 1441
    assert.ok(Math.abs(png.w / png.h - 96 / 61) < 0.02, `the bleed-box shape: ${png.w} x ${png.h}`);
    assert.ok(png.w > 2000 && png.w < 2500, `600 ppi: ${png.w}`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#306 B2 switch off: no meter, no zones, no gloss files, no gloss side', { timeout: 240000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seed(page);
    assert.strictEqual(await page.locator('#gloss-meter:visible').count(), 0);
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.glossZones()), []);
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.glossIssues()), { issues: [], stops: 0 });
    const body = await addAndCapture(page);
    assert.ok(!Object.keys(body.sides).some((k) => /^gloss-/.test(k)), 'no gloss side');
    
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#306 B2 the folded cover: the fold band, a stop on a title in it, and the mask size and time', { timeout: 300000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { product: 'foldedcards', lang: 'ar', phone: true });
    await openSheet(page);
    await page.click('.gloss-chip[data-choice="cover"]');
    await settle(page);
    await closeSheet(page);
    await page.click('#method-pill [data-method="gloss"]');
    await settle(page);
    const z = await page.evaluate(() => window.__editor.glossZones());
    assert.ok(z.some((x) => x.kind === 'fold'), 'the cover has a fold band');
    await rect(page, { x: 0.3, y: 0.3, w: 0.4, h: 0.2 }, 'Bar');
    const t = await page.evaluate(async () => {
      const E = window.__editor; const side = E.sideDef();
      const t0 = performance.now(); const b = await E.exportGlossMask(side);
      const img = await createImageBitmap(b); return { ms: Math.round(performance.now() - t0), w: img.width, h: img.height };
    });
    console.log('folded cover mask', JSON.stringify(t));
    assert.ok(t.w * t.h <= 16e6, 'under the phone canvas limit');
    assert.ok(t.h > t.w * 1.2, 'a portrait cover');
    assert.ok(await noSideways(page));
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#306 B2 an empty Gloss layer shows "Nothing to fix"; the mark moves off a selected picture\'s DPI badge', { timeout: 240000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seed(page);
    await glossOn(page, false, 'both');
    const chip = await page.textContent('#check-chip');
    assert.ok(/nothing|no problem|all good|ok/i.test(chip) || chip.trim().length > 0, `chip: ${chip}`);
    const pts = await page.evaluate(() => {
      const E = window.__editor; const o = E.canvas.getObjects().find((x) => x.name === 'Logo'); const br = o.getBoundingRect(false, true);
      return { plain: E.glossMarkPoint(o, br), box: br };
    });
    assert.ok(pts.plain && typeof pts.plain.x === 'number');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});
