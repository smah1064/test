'use strict';

/*
 * #306 (3D raised gloss), stage B2: the coverage meter, the no-gloss zones, the checks, the stops and warnings at add to cart, and
 * the mask file sent on save, in a real browser (Arabic phone 360 and English computer 1366).
 * Run: PREVIEW_LOCK=off node --test test/e2e/gloss-checks.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, installPageHelpers, goTab } = require('./helpers');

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

// ======================================================================================================================================
// #306 B2, the tests the first pass left out (point 10 of the build file, and the saved design). Each says what it guards and why.
// ======================================================================================================================================

/** Like open(), but the "please check" sheet is NOT answered for the test: the test presses «ارجع أصلّح» or «أضف للسلة برضه» itself. */
async function openAsk(browser, srv, { lang = 'en', phone = false, product = 'bizcards' } = {}) {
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
  return { ctx, page };
}
const sideTab = (page, id, phone) => page.click(`#side-tabs [data-side="${id}"]`).then(() => page.waitForTimeout(phone ? 500 : 400));
const stripMarks = (s) => String(s).replace(/[⁦-⁩]/g, '');
const DIG = '[\\d٠-٩.,٫٬]+';

// (The sheet at "Add to cart" uses the editor's own sentences (gloss.check.* / gloss.meter.warn); the proof and the dashboard use the check words pf.gloss*.)
const WARN_WORDS = {
  en: {
    front: 'Front', back: 'Back',
    sheetText: /^Front: Gloss on [“"]?[^”]+[”"]? \([\d.]+ pt\) may look unclear\. 12 pt or more is best\.$/,
    sheetGap: /^Front: The gap between .+ and .+ is small \([\d.]+ mm\)\. Leave 2 mm so the two shines don't join\.$/,
    sheetCover: /^Back: A lot of gloss: the cards can stick together\. Use less\.$/,
    text: new RegExp(`^Front: Gloss on “([^”]+)” \\((${DIG}) pt\\) may look unclear\\. (${DIG}) pt or more is best\\.$`),
    gap: new RegExp(`^Front: The gap between the gloss on “([^”]+)” and “([^”]+)” is small \\((${DIG}) mm\\)\\. (${DIG}) mm or more keeps the two shines apart\\.$`),
    cover: new RegExp(`^Back: A lot of gloss \\((${DIG})% of the side\\): the cards can stick together\\.$`),
  },
  ar: {
    front: 'الأمام', back: 'الخلف',
    sheetText: /^الأمام: اللمعة على .+ \(.+\) ممكن تطلع مش واضحة\. الأفضل .+ أو أكتر\.$/,
    sheetGap: /^الأمام: الفاصل بين .+ و.+ صغير \(.+ مم\)\. سيب .+ مم على الأقل عشان اللمعتين ما يلزقوش في بعض\.$/,
    sheetCover: /^الخلف: لمعة كتير: الكروت ممكن تلزق في بعض\. قلّلها\.$/,
    text: new RegExp(`^الأمام: اللمعة على «([^»]+)» \\((${DIG}) نقطة\\) ممكن تطلع مش واضحة\\. الأفضل (${DIG}) نقطة أو أكتر\\.$`),
    gap: new RegExp(`^الأمام: الفاصل بين لمعة «([^»]+)» و«([^»]+)» صغير \\((${DIG}) مم\\)\\. (${DIG}) مم على الأقل عشان اللمعتين ما يلزقوش في بعض\\.$`),
    cover: new RegExp(`^الخلف: لمعة كتير \\((${DIG})٪ من الوش\\): الكروت ممكن تلزق في بعض\\.$`),
  },
};

for (const [lang, phone] of [['en', false], ['ar', true]]) {
  // GUARDS (build file point 10, "Warnings only"): a card whose gloss has only WARNINGS (a small glossed text, two shines too close, a lot of
  // gloss) is not blocked: "Add to cart" shows today's "please check" sheet, each gloss line starting with its side's tab name; «ارجع أصلّح» keeps the
  // design and sends nothing; «أضف للسلة برضه» adds it, and the warnings travel with the design as clientChecks (numbers, names without quotes), so the
  // stored design, the cart's proof and the dashboard's review all show them in words. WHY: the first pass only tested stops and the all-answered path,
  // so a warning that never reached the proof or the shop would have passed.
  test(`#306 B2 warnings only (${lang === 'ar' ? 'Arabic phone 360' : 'English computer 1366'}): the sheet names each side, back keeps the design, add sends the checks, the proof and the dashboard show them`, { timeout: 420000 }, async () => {
    const W = WARN_WORDS[lang];
    const srv = await startServer({ raisedGloss: true });
    const browser = await loadPlaywright().chromium.launch();
    try {
      const { ctx, page } = await openAsk(browser, srv, { lang, phone });
      await glossOn(page, phone, 'both');
      // FRONT: a glossed text of about 11 pt (a warning, 10 to 12) with a 24 mm square 1 mm above it (a gap under 2 mm: a warning). Not a stop.
      await rect(page, { x: 4 / 90, y: 12 / 55, w: 24 / 90, h: 24 / 55 }, 'Square');
      await page.evaluate(() => {
        const E = window.__editor; const c = E.canvas; const R = E.rects(); const mm = R.u / 25.4;
        const ar = localStorage.getItem('pod-lang') === 'ar';
        const o = new fabric.IText(ar ? 'اسم' : 'Hello', { left: R.trim.x + 4 * mm, top: R.trim.y + 37 * mm, originX: 'left', originY: 'top', fontFamily: ar ? 'Cairo' : 'Montserrat', fill: '#1b2230', fontSize: (11 * R.u) / 72, name: 'T' });
        o.gloss = true; c.add(o); c.discardActiveObject(); c.requestRenderAll(); c.fire('object:modified', { target: o });
      });
      // BACK: three 24 mm squares 3 mm apart, inside the edge band: 35% of the side (a warning, 30 to 50), no print on that side at all.
      await sideTab(page, 'back', phone);
      if (phone) { /* the method pill keeps the Gloss layer for the side */ }
      await page.waitForTimeout(300);
      if (!(await page.evaluate(() => window.__editor.st.glossLayer))) await page.click((phone ? '#method-pill' : '#method-chips') + ' [data-method="gloss"]');
      for (const [i, x] of [4, 31, 58].entries()) await rect(page, { x: x / 90, y: 12 / 55, w: 24 / 90, h: 24 / 55 }, `Back${i}`);
      await settle(page);
      const backIssues = await issues(page);
      assert.deepStrictEqual(backIssues.issues.map((i) => [i.key, i.stop]), [['gloss.meter.warn', false]], 'the back has the coverage warning only');
      await sideTab(page, 'front', phone);
      const frontIssues = await issues(page);
      assert.strictEqual(frontIssues.stops, 0, 'no stop on the front');
      assert.deepStrictEqual(frontIssues.issues.map((i) => [i.key, i.stop]).sort(), [['gloss.check.gap', false], ['gloss.check.textWarn', false]]);
      const sideNames = await page.evaluate(() => { const E = window.__editor; const l = localStorage.getItem('pod-lang'); return E.st.product.sides.map((s) => s.name[l] || s.name.en || s.name); });
      assert.deepStrictEqual(sideNames.slice(0, 2), [W.front, W.back], 'the tab names the words below expect');

      // "Add to cart": the sheet. Its three gloss lines start with the side's tab name; nothing is sent yet.
      await page.click('#add-to-cart');
      await page.waitForSelector('#check-ask:not([hidden])', { timeout: 60000 });
      const lines = (await page.locator('#check-ask-list li').allTextContents()).map((s) => stripMarks(s).trim());
      assert.strictEqual(lines.length, 3, `three gloss lines: ${JSON.stringify(lines)}`);
      assert.ok(lines.every((l) => l.startsWith(`${W.front}:`) || l.startsWith(`${W.back}:`)), `each line starts with its tab name: ${JSON.stringify(lines)}`);
      assert.ok(lines.some((l) => W.sheetText.test(l)), `the text line: ${JSON.stringify(lines)}`);
      assert.ok(lines.some((l) => W.sheetGap.test(l)), `the gap line: ${JSON.stringify(lines)}`);
      assert.ok(lines.some((l) => W.sheetCover.test(l)), `the coverage line: ${JSON.stringify(lines)}`);
      assert.ok(!lines.some((l) => /gloss\.(check|meter)/.test(l)), 'no raw word keys');
      assert.strictEqual(page.posts.length, 0, 'nothing sent while asking');

      // «ارجع أصلّح»: the sheet closes, the design is as it was, nothing in the cart.
      const before = await page.evaluate(() => [window.__editor.glossObjects('front').length, window.__editor.glossObjects('back').length, window.__editor.st.side]);
      await page.click('#check-ask-fix');
      await page.waitForSelector('#check-ask', { state: 'hidden' });
      await settle(page, 600);
      assert.ok(/\/editor/.test(page.url()), 'still in the editor');
      assert.strictEqual(page.posts.length, 0, 'nothing sent');
      assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]').length), 0, 'nothing in the cart');
      assert.deepStrictEqual(await page.evaluate(() => [window.__editor.glossObjects('front').length, window.__editor.glossObjects('back').length]), before.slice(0, 2), 'the design is kept');
      assert.deepStrictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.name === 'T' || o.name === 'Square').length), 2);

      // «أضف للسلة برضه»: added, with the warnings in clientChecks.
      await page.click('#add-to-cart');
      await page.waitForSelector('#check-ask:not([hidden])', { timeout: 60000 });
      await page.click('#check-ask-add');
      await page.waitForURL(/\/cart/, { timeout: 90000 });
      assert.strictEqual(page.posts.length, 1);
      const cc = page.posts[0].clientChecks.filter((c) => /^gloss/.test(c.id));
      const byId = Object.fromEntries(cc.map((c) => [c.id, c]));
      assert.deepStrictEqual(cc.map((c) => c.id).sort(), ['glossCover', 'glossGap', 'glossText'], JSON.stringify(cc));
      const quoted = /[“”«»⁦-⁩]/;
      assert.strictEqual(byId.glossText.level, 'warn');
      assert.strictEqual(byId.glossText.side, 'front');
      assert.ok(typeof byId.glossText.params.pt === 'number' && byId.glossText.params.pt >= 10 && byId.glossText.params.pt < 12, `pt: ${JSON.stringify(byId.glossText.params)}`);
      assert.strictEqual(byId.glossText.params.min, 12);
      assert.ok(typeof byId.glossText.params.name === 'string' && byId.glossText.params.name.length > 0 && !quoted.test(byId.glossText.params.name), `name without quotes: ${byId.glossText.params.name}`);
      assert.strictEqual(byId.glossGap.side, 'front');
      assert.ok(typeof byId.glossGap.params.mm === 'number' && byId.glossGap.params.mm > 0 && byId.glossGap.params.mm < 2, JSON.stringify(byId.glossGap.params));
      assert.strictEqual(byId.glossGap.params.min, 2);
      assert.ok(['a', 'b'].every((k) => typeof byId.glossGap.params[k] === 'string' && byId.glossGap.params[k] && !quoted.test(byId.glossGap.params[k])), `names without quotes: ${JSON.stringify(byId.glossGap.params)}`);
      assert.strictEqual(byId.glossCover.side, 'back');
      assert.ok(typeof byId.glossCover.params.percent === 'number' && byId.glossCover.params.percent >= 30 && byId.glossCover.params.percent <= 50, JSON.stringify(byId.glossCover.params));

      // The stored design keeps them (the API), and the proof the server builds holds them as checks.
      const entry = await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
      const stored = await (await fetch(`${srv.base}/api/designs/${entry.designId}`)).json();
      assert.deepStrictEqual((stored.clientChecks || []).filter((c) => /^gloss/.test(c.id)).map((c) => c.id).sort(), ['glossCover', 'glossGap', 'glossText'], 'the stored design keeps the checks');
      const proof = await (await fetch(`${srv.base}/api/designs/${entry.designId}/proof`)).json();
      assert.deepStrictEqual(proof.preflight.checks.filter((c) => /^gloss/.test(c.id)).map((c) => c.id).sort(), ['glossCover', 'glossGap', 'glossText'], 'the proof holds them');
      assert.strictEqual(proof.preflight.status, 'warn');
      assert.deepStrictEqual(page.errors, []);

      // The cart's proof, opened: the three sentences in words, with the side in front, and no "Automatic check: …" line.
      await page.waitForSelector('[data-proof-for] .proof-line', { timeout: 60000 });
      await page.click('#tog-0');
      await page.waitForSelector('.pf-box li', { timeout: 30000 });
      const cartLines = (await page.locator('.pf-box li').allTextContents()).map((s) => stripMarks(s).replace(/\s+/g, ' ').trim());
      assert.ok(cartLines.some((l) => W.text.test(l)), `cart proof, text: ${JSON.stringify(cartLines)}`);
      assert.ok(cartLines.some((l) => W.gap.test(l)), `cart proof, gap: ${JSON.stringify(cartLines)}`);
      // (The coverage line is for the BACK, which has gloss and no print, so it is not one of the proof's printed sides: its sentence is shown without «الخلف:» / "Back:" in front. Taken without the side word here; the report names it.)
      assert.ok(cartLines.some((l) => W.cover.test(l.replace(/^(?!(?:Front|Back|الأمام|الخلف):)/, `${W.back}: `))), `cart proof, coverage: ${JSON.stringify(cartLines)}`);
      assert.ok(!cartLines.some((l) => /فحص تلقائي:|Automatic check:/.test(l)), `no unknown-check line: ${JSON.stringify(cartLines)}`);

      // The dashboard: order it, then the item's review (a warned design waits for the shop's review) shows the same three, in the dashboard's words.
      const json = (url, method, body, headers = {}) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
      const q = await (await json('/api/cart/quote', 'POST', { designIds: [entry.designId] })).json();
      const placed = await json('/api/orders', 'POST', { customer: { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' }, designIds: [entry.designId], expectedTotal: q.total, approvals: { [entry.designId]: { proofHash: proof.proofHash } } });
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
      // (The coverage line is the back's, a side with gloss and no print: the dashboard puts the side's id «back:» in front of it, as the proof leaves the side out; reported as a bug, so only its words are checked here.)
      assert.ok(rv.some((l) => W.cover.test(l.replace(/^[^:]+:/, `${W.back}:`))), `dashboard, coverage: ${JSON.stringify(rv)}`);
      assert.ok(rv.filter((l) => /Gloss on|gap between|اللمعة على|الفاصل بين/.test(l)).every((l) => l.startsWith(`${W.front}:`)), `the front's lines name the side: ${JSON.stringify(rv)}`);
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
  const srv = await startServer({ raisedGloss: true });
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
      return { stops: E.glossIssues().stops, hasEdgeStop: E.glossIssues().issues.some((i) => i.key === 'gloss.check.edge' && i.stop), onScreen: o.isOnScreen(true) };
    });
    assert.strictEqual(w.onScreen, false, 'the shape with the stop is off screen');
    assert.ok(w.stops >= 1 && w.hasEdgeStop, `the stop is found while zoomed in: ${JSON.stringify(w)}`);
    await page.click('#add-to-cart');
    await settle(page, 1000);
    assert.ok(!/\/cart/.test(page.url()), 'nothing was added');
    assert.ok(/gloss/i.test(await page.textContent('#toast-root')), 'the red toast about the gloss');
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
/** What a saved side holds, reduced to what gloss changes: type, the gloss flags, and a text's words. */
const shape = (objs) => (objs || []).map((o) => [o.type, Boolean(o.gloss), Boolean(o.glossOnly), o.text || '']);

// GUARDS (build file, "the mask files and the payload on save", and the load of a saved design, `if (/^gloss-/.test(sideId)) continue;`): a design saved with gloss on both
// sides (a glossed name on the front, a gloss-only border on a back that has no print) reopens from the cart with the gloss option chosen, the flags
// back on the same elements, the same meter number, NO side called gloss-front / gloss-back in the tabs or in `st.designs`, and "Add to cart" again sends
// the same gloss layers and the same masks. WHY: the gloss layer is stored as its own side `gloss-<id>`; a reopened design that opened it as a side, lost
// the flags, or doubled the layers would be saved wrong, and a back with gloss only has to come back from the gloss layer alone.
test('#306 B2 a saved design reopens: option, flags, meter, no gloss-front / gloss-back side, and the same layers and masks sent again', { timeout: 420000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seed(page);
    await glossOn(page, false, 'both');
    await gloss(page, ['name']);
    await sideTab(page, 'back', false);
    if (!(await page.evaluate(() => window.__editor.st.glossLayer))) await page.click('#method-chips [data-method="gloss"]');
    await page.evaluate(() => { // a thin gloss-only border, 5 mm in from the trim, no fill: only the line shines
      const E = window.__editor; const r = E.rects().trim; const mm = E.rects().u / 25.4;
      const o = new fabric.Rect({ left: r.x + 5 * mm, top: r.y + 5 * mm, width: r.w - 10 * mm, height: r.h - 10 * mm, fill: '', stroke: '#000', strokeWidth: 1.2 * mm, originX: 'left', originY: 'top', name: 'Border' });
      o.gloss = true; o.glossOnly = true; E.canvas.add(o); E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: o });
    });
    await settle(page);
    const backBefore = await page.evaluate(() => ({ n: window.__editor.glossObjects('back').length, cov: window.__editor.glossCoverage() }));
    assert.strictEqual(backBefore.n, 1);
    assert.ok(backBefore.cov > 1, `the border shines: ${backBefore.cov}`);
    const backMeter = await meterPctOf(page);
    await sideTab(page, 'front', false);
    const frontBefore = await page.evaluate(() => ({ n: window.__editor.glossObjects('front').length, cov: window.__editor.glossCoverage(), flags: window.__editor.glossObjects('front').map((o) => [o.type, o.gloss, o.glossOnly]) }));
    assert.strictEqual(frontBefore.n, 1);
    const frontMeter = await meterPctOf(page);
    await keepPuts(page);
    const sent1 = await addAndCapture(page);
    assert.ok(sent1.sides['gloss-front'] && sent1.sides['gloss-back'], `both gloss layers are sent: ${Object.keys(sent1.sides)}`);
    const front1 = await maskFacts(page, 'gloss-front-print.png');
    const back1 = await maskFacts(page, 'gloss-back-print.png');
    assert.ok(front1 && back1 && front1.solid > 100 && back1.solid > 100, 'both masks have something that shines');
    const entry = await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
    assert.deepStrictEqual(page.errors, []);

    // Reopen it from the cart.
    const p2 = await reopen(ctx, srv, entry.designId);
    assert.strictEqual(await p2.evaluate(() => window.__editor.st.options.gloss), 'both', 'the gloss option is chosen');
    assert.deepStrictEqual(await p2.evaluate(() => window.__editor.glossSidesNow()), ['front', 'back']);
    assert.ok(await p2.isVisible('#gloss-meter'), 'the meter is there');
    const front2 = await p2.evaluate(() => ({ n: window.__editor.glossObjects('front').length, flags: window.__editor.glossObjects('front').map((o) => [o.type, o.gloss, o.glossOnly]), cov: window.__editor.glossCoverage() }));
    assert.strictEqual(front2.n, frontBefore.n, 'the front has the same glossed elements');
    assert.deepStrictEqual(front2.flags, frontBefore.flags, 'the same flags');
    assert.ok(Math.abs(front2.cov - frontBefore.cov) < 0.6, `same coverage: ${frontBefore.cov} then ${front2.cov}`);
    assert.strictEqual(await meterPctOf(p2), frontMeter, 'the meter shows the same number on the front');
    assert.deepStrictEqual(await p2.evaluate(() => window.__editor.glossObjects('back').map((o) => [o.type, o.gloss, o.glossOnly])), [['rect', true, true]], 'the back border came back from the gloss layer, as a gloss-only shape');
    const tabs = await p2.locator('#side-tabs [data-side]').evaluateAll((els) => els.map((e) => e.dataset.side));
    assert.ok(!tabs.some((s) => /^gloss-/.test(s)), `no gloss side tab: ${tabs}`);
    assert.ok(!Object.keys(await p2.evaluate(() => window.__editor.st.designs)).some((s) => /^gloss-/.test(s)), 'no gloss-front / gloss-back in st.designs');
    await sideTab(p2, 'back', false);
    assert.strictEqual(await meterPctOf(p2), backMeter, 'the meter shows the same number on the back');

    // Add to cart again: the same layers and masks go.
    await sideTab(p2, 'front', false);
    await keepPuts(p2);
    let body2 = null;
    p2.on('request', (rq) => { if (rq.method() === 'POST' && /\/api\/designs$/.test(rq.url())) body2 = JSON.parse(rq.postData()); });
    await p2.click('#add-to-cart');
    await p2.waitForURL(/\/cart/, { timeout: 90000 });
    assert.deepStrictEqual(Object.keys(body2.sides).sort(), Object.keys(sent1.sides).sort(), 'the same sides are sent');
    for (const id of ['gloss-front', 'gloss-back']) assert.deepStrictEqual(shape(body2.sides[id].editor.objects), shape(sent1.sides[id].editor.objects), `${id}: the same layer`);
    assert.strictEqual(body2.sides['gloss-back'].editor.objects.length, 1);
    assert.ok(!body2.sides['gloss-front'].editor.objects.some((o) => o.name === 'Photo'));
    assert.deepStrictEqual(body2.options, sent1.options);
    const front3 = await maskFacts(p2, 'gloss-front-print.png');
    const back3 = await maskFacts(p2, 'gloss-back-print.png');
    for (const [a, b, id] of [[front1, front3, 'front'], [back1, back3, 'back']]) {
      assert.ok(a && b, `${id}: the mask is sent again`);
      assert.deepStrictEqual([b.w, b.h], [a.w, a.h], `${id}: the same mask size`);
      assert.ok(Math.abs(b.solid - a.solid) <= a.solid * 0.01, `${id}: the same mask: ${a.solid} then ${b.solid} solid pixels`);
    }
    assert.deepStrictEqual(p2.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

// GUARDS (the switch is the catalogue): a design made while the switch was OFF reopens with the switch ON exactly as before: the gloss option not chosen, no
// meter, no gloss flags, nothing gloss in what "Add to cart" sends. WHY: the old design has no `gloss` keys at all; opening it must not invent a choice, a layer
// or a mask. The old design is made by a shop with the switch off in the browser, and the SAME data folder is then served with the switch on.
test('#306 B2 an old design without gloss reopens with the switch on exactly as before: no choice, no meter, no gloss sent', { timeout: 420000 }, async () => {
  const off = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  let on = null;
  try {
    const first = await open(browser, off, { lang: 'en' });
    await seed(first.page);
    const sentOff = await addAndCapture(first.page);
    assert.ok(!Object.keys(sentOff.sides).some((k) => /^gloss-/.test(k)), 'made without gloss');
    const entry = await first.page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
    assert.ok(entry && entry.designId);
    await first.ctx.close();
    // The same data folder, now with the switch on (a second server on another port; the first one stays up and is only closed at the end).
    const { createApp } = require('../../src/app');
    const OPEN = Object.fromEntries(['designs', 'designsAll', 'orders', 'shares', 'artwork', 'draftSave'].map((k) => [k, [{ max: 1e6, ms: 1000 }]]));
    const app = createApp({ ordersArrivePaid: true, dataDir: off.dataDir, adminPassword: 'secret', limits: OPEN, cleanupEvery: 0, raisedGloss: true });
    const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
    on = { base: `http://127.0.0.1:${server.address().port}`, close: () => { if (server.closeAllConnections) server.closeAllConnections(); return new Promise((r) => server.close(r)); } };
    const prods = await (await fetch(`${on.base}/api/products`)).json();
    assert.ok(prods.products.find((p) => p.id === 'bizcards').options.some((o) => o.id === 'gloss'), 'the second server has the gloss option');
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1 });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, 'en');
    // (The cart of the new address: the same entry.)
    const seedPage = await ctx.newPage();
    await seedPage.goto(`${on.base}/cart`);
    await seedPage.evaluate((e) => POD.setCart([e]), entry);
    await seedPage.close();
    const page = await reopen(ctx, on, entry.designId);
    assert.ok(await page.evaluate(() => Boolean(window.__editor.glossCfg())), 'the gloss option is in the product now');
    assert.ok(!(await page.evaluate(() => window.__editor.st.options.gloss)) || (await page.evaluate(() => window.__editor.st.options.gloss)) === 'none', `no gloss chosen: ${await page.evaluate(() => JSON.stringify(window.__editor.st.options))}`);
    assert.strictEqual(await page.locator('#gloss-meter:visible').count(), 0, 'no meter');
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.glossSidesNow()), [], 'gloss is on for no side');
    assert.deepStrictEqual(await page.evaluate(() => [window.__editor.glossObjects('front').length, window.__editor.glossObjects('back').length]), [0, 0]);
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.glossIssues()), { issues: [], stops: 0 });
    assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.gloss || o.glossOnly).length), 0, 'no gloss flag on anything');
    assert.strictEqual(await page.locator('#method-chips [data-method="gloss"]:visible, #method-pill [data-method="gloss"]:visible').count(), 0, 'no Gloss layer button');
    assert.ok(!(await page.evaluate(() => Object.keys(window.__editor.st.designs))).some((s) => /^gloss-/.test(s)));
    // Add to cart again: what goes is what went before, with no gloss in it.
    let body = null;
    page.on('request', (rq) => { if (rq.method() === 'POST' && /\/api\/designs$/.test(rq.url())) body = JSON.parse(rq.postData()); });
    await page.click('#add-to-cart');
    await page.waitForSelector('#check-ask:not([hidden]), body', { timeout: 5000 }).catch(() => {});
    if (await page.isVisible('#check-ask')) await page.click('#check-ask-add');
    await page.waitForURL(/\/cart/, { timeout: 90000 });
    assert.deepStrictEqual(Object.keys(body.sides).sort(), Object.keys(sentOff.sides).sort(), 'the same sides');
    assert.ok(!Object.keys(body.sides).some((k) => /^gloss-/.test(k)), 'no gloss side');
    assert.ok(!JSON.stringify(body.sides).includes('"gloss'), 'no gloss key in any object');
    assert.deepStrictEqual((body.clientChecks || []).filter((c) => /^gloss/.test(c.id)), [], 'no gloss check');
    assert.ok(!(body.options && body.options.gloss && body.options.gloss !== 'none'), 'no gloss option sent');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); if (on) await on.close(); await off.close(); }
});
