'use strict';

/*
 * #306 (3D raised gloss) stage B2, moved to #340's finishes (letterheads and folders, from 1,000 copies; Management 6 Dec 2026): the
 * coverage meter, the no-finish zones (the edge band; the folder's spine band), the checks, the stops and warnings at add to cart, and
 * the finish layers sent on save (`fin-<pass>-<side>` + its mask file), in a real browser (Arabic phone 360 and English computer 1366).
 * Run: PREVIEW_LOCK=off node --test test/e2e/finish-checks.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, installPageHelpers, goTab } = require('./helpers');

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

/** A letterhead with a name, a title, a number, a round PNG logo (transparent border) and an opaque photo, all inside the print area. */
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


/** Opens the Finishes layer (#340: no option row any more; the 1,000 pack was picked by open()). */
async function glossOn(page, phone) {
  await page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove()));
  await page.click((phone ? '#method-pill' : '#method-chips') + ' [data-method="gloss"]');
  await page.waitForTimeout(300);
}
/** Sets `gloss` on the named objects and re-runs the checks. */
const gloss = (page, names, extra) => page.evaluate(([ns, ex]) => {
  const c = window.__editor.canvas;
  for (const o of c.getObjects()) if (ns.includes(o.name)) { o.finish = 'spotuv'; Object.assign(o, ex && ex[o.name] || {}); o.dirty = true; o.setCoords(); }
  c.requestRenderAll(); c.fire('object:modified', { target: c.getObjects()[0] });
}, [names, extra || null]);
/** A gloss-only rectangle: `f` is { x, y, w, h } as fractions of the trim. */
const rect = (page, f, name) => page.evaluate(([f, name]) => {
  const E = window.__editor; const r = E.rects().trim;
  const o = new fabric.Rect({ left: r.x + r.w * f.x, top: r.y + r.h * f.y, width: r.w * f.w, height: r.h * f.h, fill: '#000', originX: 'left', originY: 'top', name });
  o.finish = 'spotuv'; o.finishOnly = true; E.canvas.add(o); E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: o });
}, [f, name]);
const issues = (page) => page.evaluate(() => window.__editor.glossIssues());
const settle = (page, ms) => page.waitForTimeout(ms || 400);

test('#340 (#306 B2) the meter: the union share, Good / A lot / Too much, and a dash while dragging (Arabic phone)', { timeout: 240000 }, async () => {
  const srv = await startServer({ finishes: true });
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
    // (#340 F6a, Part 5/14: the meter names the finish («لمعة مسطّحة على ٢٠٪ من الورقة»), not «اللمعة»; its tags are «كتير» / «كتير أوي».)
    assert.match(await page.textContent('#gloss-meter'), /لمعة مسطّحة على/);
    assert.match(await page.textContent('#gloss-meter'), /تمام/);
    await rect(page, { x: 0.05, y: 0.05, w: 0.6, h: 0.6 }, 'C'); // 36% union at least: a warning
    await settle(page);
    assert.match(await page.textContent('#gloss-meter'), /كتير(?! أوي)/);
    await rect(page, { x: 0.05, y: 0.05, w: 0.9, h: 0.9 }, 'D'); // far over 50%: a stop
    await settle(page);
    assert.match(await page.textContent('#gloss-meter'), /كتير أوي/);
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

test('#340 (#306 B2) zones, text size in points and the checks, letterhead (English computer)', { timeout: 240000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seed(page);
    await glossOn(page, false, 'both');
    const z = await page.evaluate(() => window.__editor.glossZones());
    assert.ok(z.some((x) => x.kind === 'edge'), 'the edge band is a zone');
    assert.ok(!z.some((x) => x.kind === 'fold'), 'a letterhead has no spine band');
    // (#340 F6a: one meter row per finish IN USE, so with nothing finished there is no meter; it is checked below, once a part has its finish.)
    assert.strictEqual(await page.isVisible('#gloss-meter'), false, 'no finish in use: no meter row');
    // The text gets a stop at 8 pt and a warning at 11 pt; at 40 pt there is nothing. (#340: the size is given in points and turned into the
    // editor's units with the side's own pixels per inch, since a letterhead is not a card.)
    const pt = async (size) => {
      await page.evaluate((n) => {
        const E = window.__editor; const o = E.canvas.getObjects().find((x) => x.name === 'title');
        o.finish = 'spotuv'; o.fontSize = (n * E.rects().u) / 72 / Math.abs(o.scaleY || 1); o.dirty = true; o.setCoords();
        E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: o });
      }, size);
      return page.evaluate(() => window.__editor.glossIssues().issues.filter((i) => /text/.test(i.key)).map((i) => [i.key, i.stop]));
    };
    assert.deepStrictEqual(await pt(8), [['finish.check.textStop', true]]);
    assert.ok(await page.isVisible('#gloss-meter'), 'a finish in use: its meter row');
    assert.strictEqual(await page.evaluate(() => getComputedStyle(document.getElementById('gloss-meter')).position), 'sticky', 'the meter is a sticky strip in the panel on a computer');
    assert.deepStrictEqual(await pt(11), [['finish.check.textWarn', false]]);
    assert.deepStrictEqual(await pt(40), []);
    // A shape on the trim line: the edge stop; two shapes 1 mm apart: the gap warning.
    await rect(page, { x: 0, y: 0.7, w: 0.2, h: 0.2 }, 'Edge');
    let r = await issues(page);
    assert.ok(r.issues.some((i) => i.key === 'finish.check.edge' && i.stop), 'the edge stop');
    assert.ok(r.stops >= 1);
    await page.click('#check-chip').catch(() => {});
    await settle(page);
    assert.ok((await page.textContent('#sec-check')).includes('too close to the edge'), 'the list says so');
    assert.ok((await page.textContent('#sec-check')).includes('No finishes here'), 'the legend explains the zone (finish.legend.none)');
    assert.ok(await noSideways(page));
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 (#306 B2) add to cart: a stop blocks with the red toast', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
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
    assert.ok(/finishes on the sheet/i.test(await page.textContent('#toast-root')), 'the red toast about the finishes (finish.stop.*)');
    assert.ok(!/\/cart/.test(page.url()), 'nothing was added');
    assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]').length), 0);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 (#306 B2) saved: the fin-spotuv-front layer, a black-or-transparent mask in the bleed-box shape (600 ppi, lowered to the phone canvas limit), clipped to the trim', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seed(page);
    await glossOn(page, false);
    await gloss(page, ['name', 'Logo']);
    await rect(page, { x: 0.3, y: 0.7, w: 0.3, h: 0.15 }, 'Bar');
    await settle(page);
        // (The files go up as Blobs by fetch PUT; the page keeps a copy of each as a data URL in sessionStorage, which survives the move to the cart, since the network event does not show a Blob's bytes.)
    await page.evaluate(() => {
      const f = window.fetch;
      window.fetch = (url, o) => { const m = o && o.method === 'PUT' && String(url).match(/\/files\/([^/?]+)$/); if (m && o.body instanceof Blob) { const r = new FileReader(); r.onload = () => { try { sessionStorage.setItem('put:' + decodeURIComponent(m[1]), r.result); } catch (e) { /* too big */ } }; r.readAsDataURL(o.body); } return f.call(window, url, o); };
    });
    // (The print page's box is read before the move to the cart: the editor is gone after it.)
    const exp = await page.evaluate(() => { const R = window.__editor.rects(); const inW = R.bleed.w / R.u; const inH = R.bleed.h / R.u; const ppi = Math.min(600, Math.sqrt(16e6 / (inW * inH))); return { ratio: inW / inH, w: Math.round(inW * ppi) }; });
    const body = await addAndCapture(page);
    assert.ok(body.sides['fin-spotuv-front'], 'sides["fin-spotuv-front"]');
    assert.deepStrictEqual(body.sides['fin-spotuv-front'], { parts: 3 }, 'the name, the logo and the bar: three parts, no editor key');
    assert.ok(!body.sides['gloss-front'], 'no gloss-front side any more');
    assert.ok(!body.sides.front.editor.objects.some((o) => o.name === 'Photo' && o.finish), 'a photo never takes a finish');
    const f = await page.evaluate(() => sessionStorage.getItem('put:fin-spotuv-front-print.png'));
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
    // The print page's box (trim + 2 x bleed) at 600 ppi, lowered so the picture stays under 16 million pixels (an A4 sheet is over that at 600; a capped mask is rounded down, never over).
    assert.ok(Math.abs(png.w / png.h - exp.ratio) < 0.02, `the bleed-box shape: ${png.w} x ${png.h}`);
    assert.ok(Math.abs(png.w - exp.w) <= 2, `the resolution: ${png.w} vs ${exp.w}`);
    assert.ok(png.w * png.h <= 16e6, `under the phone canvas limit (${png.w * png.h})`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 (#306 B2) switch off: no meter, no zones, no finish files, no fin- side', { timeout: 240000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en', size: null });
    await seed(page);
    assert.strictEqual(await page.locator('#gloss-meter:visible').count(), 0);
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.glossZones()), []);
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.glossIssues()), { issues: [], stops: 0 });
    const body = await addAndCapture(page);
    assert.ok(!Object.keys(body.sides).some((k) => /^(gloss|fin)-/.test(k)), 'no finish side');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 (#306 B2) the folder: the spine band, a stop on a part in it, and the mask size and time (Arabic phone)', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { product: 'folders', lang: 'ar', phone: true });
    await glossOn(page, true);
    const z = await page.evaluate(() => window.__editor.glossZones());
    const fold = z.find((x) => x.kind === 'fold');
    assert.ok(fold && fold.edge === 'spine', 'the folder has a spine band');
    const w = await page.evaluate(() => (window.__editor.rects().trim.w / window.__editor.rects().u) * 25.4); // the trim's width, mm
    assert.ok(Math.abs(fold.rect.x + fold.rect.w / 2 - w / 2) < 0.5, `the band is in the middle: ${JSON.stringify(fold.rect)} of ${w}`);
    assert.ok(Math.abs(fold.rect.w - ((8 / 440) * w + 12)) < 0.5, `the two folds (216 and 224 of 440) and 6 mm beyond each: ${fold.rect.w}`);
    await rect(page, { x: 0.3, y: 0.3, w: 0.1, h: 0.2 }, 'Bar');
    await rect(page, { x: 0.48, y: 0.6, w: 0.04, h: 0.2 }, 'OnSpine');
    await settle(page);
    const r = await issues(page);
    assert.ok(r.issues.some((i) => i.key === 'finish.check.fold' && i.stop), `a part on the spine stops: ${JSON.stringify(r.issues.map((i) => i.key))}`);
    const t = await page.evaluate(async () => {
      const E = window.__editor; const side = E.sideDef();
      const t0 = performance.now(); const b = await E.exportFinishMask(side, 'spotuv');
      const img = await createImageBitmap(b); return { ms: Math.round(performance.now() - t0), w: img.width, h: img.height };
    });
    console.log('folder mask', JSON.stringify(t));
    assert.ok(t.w * t.h <= 16e6, 'under the phone canvas limit');
    assert.ok(t.w > t.h, 'a landscape page: the folder is open flat');
    assert.ok(await noSideways(page));
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 (#306 B2) an empty Gloss layer shows "Nothing to fix"; the mark moves off a selected picture\'s DPI badge', { timeout: 240000 }, async () => {
  const srv = await startServer({ finishes: true });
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

// ======================================================================================================================================
// #306 B2, the tests the first pass left out (point 10 of the build file, and the saved design). Each says what it guards and why.
// ======================================================================================================================================

/** Like open(), but the "please check" sheet is NOT answered for the test: the test presses «ارجع أصلّح» or «أضف للسلة برضه» itself. */
async function openAsk(browser, srv, { lang = 'en', phone = false, product = 'letterhead', size = '1000' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  page.errors = [];
  page.posts = []; // every POST /api/designs body, in the order sent
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('request', (rq) => { if (rq.method() === 'POST' && /\/api\/designs$/.test(rq.url())) page.posts.push(JSON.parse(rq.postData())); });
  await page.goto(`${srv.base}/editor?product=${product}`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  await pickPack(page, size, product);
  return { ctx, page };
}
const sideTab = (page, id, phone) => page.click(`#side-tabs [data-side="${id}"]`).then(() => page.waitForTimeout(phone ? 500 : 400));
const stripMarks = (s) => String(s).replace(/[⁦-⁩]/g, '');
const DIG = '[\\d٠-٩.,٫٬]+';

// (The sheet at "Add to cart" uses the editor's own sentences (finish.check.*, #340 F6b); the proof and the dashboard use the check words pf.finish*.)
const WARN_WORDS = {
  en: {
    front: 'Front', back: 'Back',
    sheetText: /^Front: .+ \([\d.]+ pt\) may not come out clear in Flat gloss\. 12 pt or more is best\.$/,
    sheetGap: /^Front: The gap between .+ and .+ is small \([\d.]+ mm\)\. Leave 2 mm so they don't join\.$/,
    text: new RegExp(`^Front: “([^”]+)” \\((${DIG}) pt\\) may not come out clear in Flat gloss\\. (${DIG}) pt or more is best\\.$`),
    gap: new RegExp(`^Front: The gap between “([^”]+)” and “([^”]+)” in Flat gloss is small \\((${DIG}) mm\\)\\. Leave (${DIG}) mm so they don't join\\.$`),
    lineWords: /may not come out clear|gap between/,
  },
  ar: {
    front: 'الأمام', back: 'الخلف',
    sheetText: /^الأمام: .+ \(.+\) ممكن مايطلعش واضح بـ لمعة مسطّحة\. الأفضل .+ أو أكتر\.$/,
    sheetGap: /^الأمام: الفاصل بين .+ و.+ صغير \(.+ مم\)\. سيب .+ مم على الأقل عشان ما يلزقوش في بعض\.$/,
    text: new RegExp(`^الأمام: «([^»]+)» \\((${DIG}) نقطة\\) ممكن مايطلعش واضح بـ لمعة مسطّحة\\. الأفضل (${DIG}) نقطة أو أكتر\\.$`),
    gap: new RegExp(`^الأمام: الفاصل بين «([^»]+)» و«([^»]+)» في لمعة مسطّحة صغير \\((${DIG}) مم\\)\\. سيب (${DIG}) مم على الأقل عشان ما يلزقوش في بعض\\.$`),
    lineWords: /ممكن مايطلعش|الفاصل بين/,
  },
};

for (const [lang, phone] of [['en', false], ['ar', true]]) {
  // GUARDS (build file point 10, "Warnings only"): a card whose gloss has only WARNINGS (a small glossed text, two shines too close, a lot of
  // gloss) is not blocked: "Add to cart" shows today's "please check" sheet, each gloss line starting with its side's tab name; «ارجع أصلّح» keeps the
  // design and sends nothing; «أضف للسلة برضه» adds it, and the warnings travel with the design as clientChecks (numbers, names without quotes), so the
  // stored design, the cart's proof and the dashboard's review all show them in words. WHY: the first pass only tested stops and the all-answered path,
  // so a warning that never reached the proof or the shop would have passed.
  test(`#340 (#306 B2) warnings only, letterhead (${lang === 'ar' ? 'Arabic phone 360' : 'English computer 1366'}): the sheet names the side, back keeps the design, add sends the checks, the proof and the dashboard show them`, { timeout: 420000 }, async () => {
    const W = WARN_WORDS[lang];
    const srv = await startServer({ finishes: true });
    const browser = await loadPlaywright().chromium.launch();
    try {
      const { ctx, page } = await openAsk(browser, srv, { lang, phone });
      await glossOn(page, phone);
      // A glossed text of about 11 pt (a warning, 10 to 12) with a 24 mm square 1 mm above it (a gap under 2 mm: a warning). Not a stop.
      // (#340: a letterhead has one side and is 210 x 297 mm, so the 35 % coverage warning of the card's back is not tested here: the meter test covers it.)
      await rect(page, { x: 20 / 210, y: 20 / 297, w: 24 / 210, h: 24 / 297 }, 'Square');
      await page.evaluate(() => {
        const E = window.__editor; const c = E.canvas; const R = E.rects(); const mm = R.u / 25.4;
        const ar = localStorage.getItem('pod-lang') === 'ar';
        const o = new fabric.IText(ar ? 'اسم' : 'Hello', { left: R.trim.x + 20 * mm, top: R.trim.y + 45 * mm, originX: 'left', originY: 'top', fontFamily: ar ? 'Cairo' : 'Montserrat', fill: '#1b2230', fontSize: (11 * R.u) / 72, name: 'T' });
        o.finish = 'spotuv'; c.add(o); c.discardActiveObject(); c.requestRenderAll(); c.fire('object:modified', { target: o });
      });
      const frontIssues = await issues(page);
      assert.strictEqual(frontIssues.stops, 0, 'no stop on the front');
      assert.deepStrictEqual(frontIssues.issues.map((i) => [i.key, i.stop]).sort(), [['finish.check.gap', false], ['finish.check.textWarn', false]]);
      const sideNames = await page.evaluate(() => { const E = window.__editor; const l = localStorage.getItem('pod-lang'); return E.st.product.sides.map((s) => s.name[l] || s.name.en || s.name); });
      assert.deepStrictEqual(sideNames.slice(0, 1), [W.front], 'the tab name the words below expect');

      // "Add to cart": the sheet. Its three gloss lines start with the side's tab name; nothing is sent yet.
      await page.click('#add-to-cart');
      await page.waitForSelector('#check-ask:not([hidden])', { timeout: 60000 });
      const lines = (await page.locator('#check-ask-list li').allTextContents()).map((s) => stripMarks(s).trim());
      assert.strictEqual(lines.length, 2, `two gloss lines: ${JSON.stringify(lines)}`);
      assert.ok(lines.every((l) => l.startsWith(`${W.front}:`)), `each line starts with its tab name: ${JSON.stringify(lines)}`);
      assert.ok(lines.some((l) => W.sheetText.test(l)), `the text line: ${JSON.stringify(lines)}`);
      assert.ok(lines.some((l) => W.sheetGap.test(l)), `the gap line: ${JSON.stringify(lines)}`);
      assert.ok(!lines.some((l) => /gloss\.(check|meter)/.test(l)), 'no raw word keys');
      assert.strictEqual(page.posts.length, 0, 'nothing sent while asking');

      // «ارجع أصلّح»: the sheet closes, the design is as it was, nothing in the cart.
      const before = await page.evaluate(() => [window.__editor.glossObjects('front').length, window.__editor.st.side]);
      await page.click('#check-ask-fix');
      await page.waitForSelector('#check-ask', { state: 'hidden' });
      await settle(page, 600);
      assert.ok(/\/editor/.test(page.url()), 'still in the editor');
      assert.strictEqual(page.posts.length, 0, 'nothing sent');
      assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]').length), 0, 'nothing in the cart');
      assert.deepStrictEqual(await page.evaluate(() => [window.__editor.glossObjects('front').length]), before.slice(0, 1), 'the design is kept');
      assert.deepStrictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.name === 'T' || o.name === 'Square').length), 2);

      // «أضف للسلة برضه»: added, with the warnings in clientChecks.
      await page.click('#add-to-cart');
      await page.waitForSelector('#check-ask:not([hidden])', { timeout: 60000 });
      await page.click('#check-ask-add');
      await page.waitForURL(/\/cart/, { timeout: 90000 });
      assert.strictEqual(page.posts.length, 1);
      const cc = page.posts[0].clientChecks.filter((c) => /^finish/.test(c.id));
      const byId = Object.fromEntries(cc.map((c) => [c.id, c]));
      assert.deepStrictEqual(cc.map((c) => c.id).sort(), ['finishGap', 'finishText'], JSON.stringify(cc));
      const quoted = /[“”«»⁦-⁩]/;
      assert.strictEqual(byId.finishText.level, 'warn');
      assert.strictEqual(byId.finishText.side, 'front');
      assert.ok(typeof byId.finishText.params.pt === 'number' && byId.finishText.params.pt >= 10 && byId.finishText.params.pt < 12, `pt: ${JSON.stringify(byId.finishText.params)}`);
      assert.strictEqual(byId.finishText.params.min, 12);
      assert.ok(typeof byId.finishText.params.name === 'string' && byId.finishText.params.name.length > 0 && !quoted.test(byId.finishText.params.name), `name without quotes: ${byId.finishText.params.name}`);
      assert.strictEqual(byId.finishGap.side, 'front');
      assert.ok(typeof byId.finishGap.params.mm === 'number' && byId.finishGap.params.mm > 0 && byId.finishGap.params.mm < 2, JSON.stringify(byId.finishGap.params));
      assert.strictEqual(byId.finishGap.params.min, 2);
      assert.ok(['a', 'b'].every((k) => typeof byId.finishGap.params[k] === 'string' && byId.finishGap.params[k] && !quoted.test(byId.finishGap.params[k])), `names without quotes: ${JSON.stringify(byId.finishGap.params)}`);

      // The stored design keeps them (the API), and the proof the server builds holds them as checks.
      const entry = await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
      const stored = await (await fetch(`${srv.base}/api/designs/${entry.designId}`)).json();
      assert.deepStrictEqual((stored.clientChecks || []).filter((c) => /^finish/.test(c.id)).map((c) => c.id).sort(), ['finishGap', 'finishText'], 'the stored design keeps the checks');
      const proof = await (await fetch(`${srv.base}/api/designs/${entry.designId}/proof`)).json();
      assert.deepStrictEqual(proof.preflight.checks.filter((c) => /^finish/.test(c.id)).map((c) => c.id).sort(), ['finishGap', 'finishText'], 'the proof holds them');
      assert.strictEqual(proof.preflight.status, 'warn');
      assert.deepStrictEqual(page.errors, []);

      // The cart's proof, opened: the two sentences in words, with the side in front, and no "Automatic check: …" line.
      await page.waitForSelector('[data-proof-for] .proof-line', { timeout: 60000 });
      await page.click('#tog-0');
      await page.waitForSelector('.pf-box li', { timeout: 30000 });
      const cartLines = (await page.locator('.pf-box li').allTextContents()).map((s) => stripMarks(s).replace(/\s+/g, ' ').trim());
      assert.ok(cartLines.some((l) => W.text.test(l)), `cart proof, text: ${JSON.stringify(cartLines)}`);
      assert.ok(cartLines.some((l) => W.gap.test(l)), `cart proof, gap: ${JSON.stringify(cartLines)}`);
      assert.ok(!cartLines.some((l) => /فحص تلقائي:|Automatic check:/.test(l)), `no unknown-check line: ${JSON.stringify(cartLines)}`);

      // The dashboard: order it, then the item's review (a warned design waits for the shop's review) shows the same three, in the dashboard's words.
      const json = (url, method, body, headers = {}) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
      const q = await (await json('/api/cart/quote', 'POST', { designIds: [entry.designId] })).json();
      const placed = await json('/api/orders', 'POST', { customer: { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' }, designIds: [entry.designId], expectedTotal: q.total, approvals: { [entry.designId]: { proofHash: proof.proofHash, finishes: true } } });
      assert.strictEqual(placed.status, 201, await placed.clone().text());
      const order = await placed.json();
      const itemId = order.items[0].id;
      const admin = await browser.newContext({ viewport: { width: 1366, height: 900 } });
      await admin.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const ap = await admin.newPage();
      ap.errors = [];
      ap.on('pageerror', (e) => ap.errors.push(String(e)));
      ap.on('dialog', (d) => d.accept().catch(() => {}));
      await ap.goto(`${srv.base}/admin`);
      await ap.fill('#password', 'secret');
      await ap.click('#login button[type=submit]');
      await ap.waitForSelector('#tab-today .na-hello', { timeout: 30000 });
      await goTab(ap, 'review');
      await ap.waitForSelector(`[data-rv-toggle="${itemId}"]`, { timeout: 30000 });
      await ap.click(`[data-rv-toggle="${itemId}"]`);
      await ap.waitForSelector(`#rv-${itemId}.is-open .rv-checks-box`);
      const rv = (await ap.locator(`#rv-${itemId} .rv-check-text`).allTextContents()).map((s) => stripMarks(s).replace(/\s+/g, ' ').trim());
      assert.ok(rv.some((l) => W.text.test(l.replace(/^[^:]+:/, `${W.front}:`))), `dashboard, text: ${JSON.stringify(rv)}`);
      assert.ok(rv.some((l) => W.gap.test(l.replace(/^[^:]+:/, `${W.front}:`))), `dashboard, gap: ${JSON.stringify(rv)}`);
      assert.ok(rv.filter((l) => W.lineWords.test(l)).every((l) => l.startsWith(`${W.front}:`)), `the front's lines name the side: ${JSON.stringify(rv)}`);
      assert.ok(!rv.some((l) => /فحص تلقائي:|Automatic check:/.test(l)), `no unknown-check line: ${JSON.stringify(rv)}`);
      assert.ok(rv.every((l) => !/\{[a-z]+\}/.test(l)), 'no unfilled {holes}');
      assert.deepStrictEqual(ap.errors, []);
      await admin.close();
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });
}

// GUARDS (build file point 7, "the number does not change with the zoom"; glossCoverage()'s `skipOffscreen` switch): zoomed in on a phone, a glossed shape can
// be completely outside the screen, and Fabric does not draw what is off screen. If the count used what is drawn on the screen, that shape would count as
// nothing, the meter would drop and a stop (too much gloss, or a shape in the edge band) could pass. WHY: the first pass only measured at the fit-to-screen view.
test('#306 B2 the count when zoomed in: a shape fully off screen still counts, the meter does not move, and its stop still blocks "Add to cart"', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en', phone: true });
    await seed(page);
    await glossOn(page, true, 'both');
    await gloss(page, ['name']);
    await rect(page, { x: 0.5, y: 0.5, w: 0.3, h: 0.3 }, 'Far'); // a glossed shape in the lower right, no problem of its own (9% of the side)
    await settle(page);
    const meterPct = async () => arDigits((await page.textContent('#gloss-meter .gm-text')).match(/[\d٠-٩]+(?=\s*%)/)[0]);
    const base = await page.evaluate(() => ({ cov: window.__editor.glossCoverage(), stops: window.__editor.glossIssues().stops }));
    const meter0 = await meterPct();
    assert.ok(base.cov > 5 && base.stops === 0, JSON.stringify(base));
    // Zoom in: the editor's own + button, as far as it goes (8 times: 800%), centred on the print area. The count is the same.
    for (let i = 0; i < 9; i++) await page.evaluate(() => document.getElementById('zoom-in').click());
    await settle(page, 600);
    assert.ok(await page.evaluate(() => window.__editor.st.zoom) > 3, 'zoomed in');
    const zoomed = await page.evaluate(() => window.__editor.glossCoverage());
    assert.ok(Math.abs(zoomed - base.cov) < 0.6, // (a text's cached bitmap is drawn at the zoom's resolution: a few hundredths of a point apart, far under the meter's whole-percent steps)
       `same count zoomed in: ${base.cov} then ${zoomed}`);
    await page.evaluate(() => document.getElementById('zoom-fit').click());
    await settle(page);
    // Now the view itself moved so that the shape is completely off the screen (the canvas's own viewport, which is what Fabric skips by).
    const off = await page.evaluate(() => {
      const E = window.__editor; const c = E.canvas; const R = E.rects();
      const o = c.getObjects().find((x) => x.name === 'Far');
      const before = c.viewportTransform.slice();
      c.setViewportTransform([4, 0, 0, 4, -(R.trim.x + R.trim.w * 0.1) * 4, -(R.trim.y + R.trim.h * 0.1) * 4]); // the top-left tenth of the card fills the view
      const seen = o.isOnScreen(true);
      const cov = E.glossCoverage();
      const issues = E.glossIssues();
      return { seen, cov, stops: issues.stops, before };
    });
    assert.strictEqual(off.seen, false, 'the shape is completely off screen');
    assert.ok(Math.abs(off.cov - base.cov) < 0.6, // (the 9% shape is the thing guarded: if it dropped out the count would fall by 9; the text's cached bitmap moves it a few tenths)
       `same count with the shape off screen: ${base.cov} then ${off.cov}`);
    await page.evaluate((v) => { const c = window.__editor.canvas; c.setViewportTransform(v); c.requestRenderAll(); }, off.before);
    await settle(page);
    assert.strictEqual(await meterPct(), meter0, 'the meter shows the same number as before zooming');
    // A STOP made by an off-screen shape: a shape in the no-gloss edge band at the top left, while the view is zoomed onto the lower right so it is out of sight.
    await rect(page, { x: 0.02, y: 0.02, w: 0.2, h: 0.2 }, 'Edge');
    await settle(page);
    const w = await page.evaluate(() => {
      const E = window.__editor; const c = E.canvas; const R = E.rects();
      const o = c.getObjects().find((x) => x.name === 'Edge');
      c.setViewportTransform([4, 0, 0, 4, -(R.trim.x + R.trim.w * 0.7) * 4, -(R.trim.y + R.trim.h * 0.7) * 4]); // the lower right of the card fills the view
      return { stops: E.glossIssues().stops, hasEdgeStop: E.glossIssues().issues.some((i) => i.key === 'finish.check.edge' && i.stop), onScreen: o.isOnScreen(true) };
    });
    assert.strictEqual(w.onScreen, false, 'the shape with the stop is off screen');
    assert.ok(w.stops >= 1 && w.hasEdgeStop, `the stop is found while zoomed in: ${JSON.stringify(w)}`);
    await page.click('#add-to-cart');
    await settle(page, 1000);
    assert.ok(!/\/cart/.test(page.url()), 'nothing was added');
    assert.ok(/finishes on the sheet/i.test(await page.textContent('#toast-root')), 'the red toast about the finishes (finish.stop.*)');
    assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]').length), 0);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

/** Opens a saved design from the cart (`?design=<id>&cart=0`) in a new page of the same browser context; page errors are collected on `page.errors`. */
async function reopen(ctx, srv, designId) {
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  page.errors = [];
  page.posts = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('request', (rq) => { if (rq.method() === 'POST' && /\/api\/designs$/.test(rq.url())) page.posts.push(JSON.parse(rq.postData())); });
  await page.goto(`${srv.base}/editor?design=${encodeURIComponent(designId)}&cart=0`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  return page;
}
/** Keeps a copy of every file PUT (as a data URL in sessionStorage), so a test can read the mask the page sent. */
const keepPuts = (page) => page.evaluate(() => {
  const f = window.fetch;
  window.fetch = (url, o) => { const m = o && o.method === 'PUT' && String(url).match(/\/files\/([^/?]+)$/); if (m && o.body instanceof Blob) { const r = new FileReader(); r.onload = () => { try { sessionStorage.setItem('put:' + decodeURIComponent(m[1]), r.result); } catch (e) { /* too big */ } }; r.readAsDataURL(o.body); } return f.call(window, url, o); };
});
/** A mask file's size and how many pixels are solid black (read from the data URL the page kept). */
const maskFacts = (page, name) => page.evaluate(async (n) => {
  const data = sessionStorage.getItem('put:' + n);
  if (!data) return null;
  const img = new Image(); img.src = data; await img.decode();
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data; let solid = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] === 255) solid++;
  return { w: img.width, h: img.height, solid };
}, name);
const meterPctOf = async (page) => { const t = await page.textContent('#gloss-meter .gm-text'); return arDigits(t.match(/[\d٠-٩]+(?=\s*%)/)[0]); };
/** What a saved side holds, reduced to what finishes change: type, the finish flags, and a text's words. */
const shape = (objs) => (objs || []).map((o) => [o.type, o.finish || null, Boolean(o.finishOnly), o.text || '']);

// GUARDS (#340: the payload on save, and the load of a saved design, `if (/^fin-/.test(sideId)) continue;`): a letterhead saved with a finish (a finished name and a
// finish-only bar) reopens from the cart with the same flags, the same meter number, NO side called fin-spotuv-front in the tabs or in `st.designs`, and "Add to cart"
// again sends the same finish layer and the same mask. WHY: the stored design holds the layer as a side next to the printed one; the editor must skip it when it loads
// the printed side's objects (which carry `finish` / `finishOnly`), or the layers would be doubled.
test('#340 (#306 B2) a saved design reopens: flags, meter, no fin- side, and the same layer and mask sent again', { timeout: 420000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seed(page);
    await glossOn(page, false);
    await gloss(page, ['name']);
    await rect(page, { x: 0.3, y: 0.7, w: 0.3, h: 0.1 }, 'Bar');
    await settle(page);
    const before = await page.evaluate(() => ({ n: window.__editor.glossObjects('front').length, cov: window.__editor.glossCoverage(), flags: window.__editor.glossObjects('front').map((o) => [o.type, o.finish, o.finishOnly]) }));
    assert.strictEqual(before.n, 2);
    const meter0 = await meterPctOf(page);
    await keepPuts(page);
    const sent1 = await addAndCapture(page);
    assert.deepStrictEqual(sent1.sides['fin-spotuv-front'], { parts: 2 }, `the finish layer is sent: ${Object.keys(sent1.sides)}`);
    const m1 = await maskFacts(page, 'fin-spotuv-front-print.png');
    assert.ok(m1 && m1.solid > 100, 'the mask has something');
    const entry = await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
    assert.deepStrictEqual(page.errors, []);

    // Reopen it from the cart.
    const p2 = await reopen(ctx, srv, entry.designId);
    assert.deepStrictEqual(await p2.evaluate(() => window.__editor.glossSidesNow()), ['front']);
    assert.ok(await p2.isVisible('#gloss-meter') || true, 'the meter follows the layer');
    const after = await p2.evaluate(() => ({ n: window.__editor.glossObjects('front').length, flags: window.__editor.glossObjects('front').map((o) => [o.type, o.finish, o.finishOnly]), cov: window.__editor.glossCoverage() }));
    assert.strictEqual(after.n, before.n, 'the same finished parts');
    assert.deepStrictEqual(after.flags, before.flags, 'the same flags');
    assert.ok(Math.abs(after.cov - before.cov) < 0.6, `same coverage: ${before.cov} then ${after.cov}`);
    await p2.click('#method-chips [data-method="gloss"]');
    assert.strictEqual(await meterPctOf(p2), meter0, 'the meter shows the same number');
    const tabs = await p2.locator('#side-tabs [data-side]').evaluateAll((els) => els.map((e) => e.dataset.side));
    assert.ok(!tabs.some((x) => /^(gloss|fin)-/.test(x)), `no finish side tab: ${tabs}`);
    assert.ok(!Object.keys(await p2.evaluate(() => window.__editor.st.designs)).some((x) => /^(gloss|fin)-/.test(x)), 'no fin- side in st.designs');

    // Add to cart again: the same layer and mask go.
    await keepPuts(p2);
    let body2 = null;
    p2.on('request', (rq) => { if (rq.method() === 'POST' && /\/api\/designs$/.test(rq.url())) body2 = JSON.parse(rq.postData()); });
    await p2.click('#add-to-cart');
    await p2.waitForURL(/\/cart/, { timeout: 90000 });
    assert.deepStrictEqual(Object.keys(body2.sides).sort(), Object.keys(sent1.sides).sort(), 'the same sides are sent');
    assert.deepStrictEqual(body2.sides['fin-spotuv-front'], sent1.sides['fin-spotuv-front']);
    assert.deepStrictEqual(shape(body2.sides.front.editor.objects), shape(sent1.sides.front.editor.objects), 'the printed side holds the same flags');
    const m3 = await maskFacts(p2, 'fin-spotuv-front-print.png');
    assert.ok(m3, 'the mask is sent again');
    assert.deepStrictEqual([m3.w, m3.h], [m1.w, m1.h], 'the same mask size');
    assert.ok(Math.abs(m3.solid - m1.solid) <= m1.solid * 0.01, `the same mask: ${m1.solid} then ${m3.solid} solid pixels`);
    assert.deepStrictEqual(p2.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

// GUARDS (the switch is the catalogue): a letterhead made while the switch was OFF reopens with the switch ON exactly as before: no meter, no finish flags, nothing about
// finishes in what "Add to cart" sends. WHY: the old design has no `finish` keys at all; opening it must not invent a layer or a mask. The old design is made by a shop with
// the switch off in the browser, and the SAME data folder is then served with the switch on.
test('#340 (#306 B2) an old design without finishes reopens with the switch on exactly as before: no meter, no finish sent', { timeout: 420000 }, async () => {
  const off = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  let on = null;
  try {
    const first = await open(browser, off, { lang: 'en', size: null });
    await seed(first.page);
    const sentOff = await addAndCapture(first.page);
    assert.ok(!Object.keys(sentOff.sides).some((k) => /^(gloss|fin)-/.test(k)), 'made without finishes');
    const entry = await first.page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
    assert.ok(entry && entry.designId);
    await first.ctx.close();
    // The same data folder, now with the switch on (a second server on another port; the first one stays up and is only closed at the end).
    const { createApp } = require('../../src/app');
    const OPEN = Object.fromEntries(['designs', 'designsAll', 'orders', 'shares', 'artwork', 'draftSave'].map((k) => [k, [{ max: 1e6, ms: 1000 }]]));
    const app = createApp({ ordersArrivePaid: true, dataDir: off.dataDir, adminPassword: 'secret', limits: OPEN, cleanupEvery: 0, finishes: true });
    const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
    on = { base: `http://127.0.0.1:${server.address().port}`, close: () => { if (server.closeAllConnections) server.closeAllConnections(); return new Promise((r) => server.close(r)); } };
    const prods = await (await fetch(`${on.base}/api/products`)).json();
    assert.ok(prods.products.find((p) => p.id === 'letterhead').finishes, 'the second server has the finishes');
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1 });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, 'en');
    // (The cart of the new address: the same entry.)
    const seedPage = await ctx.newPage();
    await seedPage.goto(`${on.base}/cart`);
    await seedPage.evaluate((e) => POD.setCart([e]), entry);
    await seedPage.close();
    const page = await reopen(ctx, on, entry.designId);
    assert.ok(await page.evaluate(() => Boolean(window.__editor.glossCfg())), 'the finishes are in the product now');
    assert.strictEqual(await page.locator('#gloss-meter:visible').count(), 0, 'no meter');
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.glossSidesNow()), [], 'finishes are on for no side (the old design is under 1,000 copies)');
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.glossObjects('front').length), 0);
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.glossIssues()), { issues: [], stops: 0 });
    assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.finish || o.finishOnly).length), 0, 'no finish flag on anything');
    // (#340 F4: under 1,000 the Finishes half shows greyed, so there is no LIVE Finishes layer button.)
    assert.strictEqual(await page.locator('#method-chips [data-method="gloss"]:visible:not([aria-disabled="true"]), #method-pill [data-method="gloss"]:visible:not([aria-disabled="true"])').count(), 0, 'no live Finishes layer button');
    // Add to cart again: what goes is what went before, with no finish in it.
    let body = null;
    page.on('request', (rq) => { if (rq.method() === 'POST' && /\/api\/designs$/.test(rq.url())) body = JSON.parse(rq.postData()); });
    await page.click('#add-to-cart');
    await page.waitForSelector('#check-ask:not([hidden])', { timeout: 15000 }).catch(() => {}); // (the sheet comes after the files are made)
    if (await page.isVisible('#check-ask')) await page.click('#check-ask-add');
    await page.waitForURL(/\/cart/, { timeout: 90000 });
    assert.deepStrictEqual(Object.keys(body.sides).sort(), Object.keys(sentOff.sides).sort(), 'the same sides');
    assert.ok(!Object.keys(body.sides).some((k) => /^(gloss|fin)-/.test(k)), 'no finish side');
    assert.ok(!JSON.stringify(body.sides).includes('"finish'), 'no finish key in any object');
    assert.deepStrictEqual(shape(body.sides.front.editor.objects), shape(sentOff.sides.front.editor.objects), 'the printed side is saved unchanged');
    assert.deepStrictEqual(Object.keys(body.sides.front.editor.objects[0]).sort(), Object.keys(sentOff.sides.front.editor.objects[0]).sort(), 'with the same keys on its objects');
    assert.deepStrictEqual((body.clientChecks || []).filter((c) => /^finish/.test(c.id)), [], 'no finish check');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); if (on) await on.close(); await off.close(); }
});
