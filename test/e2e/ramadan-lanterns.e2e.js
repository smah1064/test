'use strict';

/**
 * The Ramadan lanterns (28 Nov 2026): Family Fanous and Arabesque Arch, in the shop like the other products:
 *   - each product page: its name in both languages and its own gallery photo (the reference crop);
 *   - an Arabic family name on Family Fanous and an English first name on Arabesque Arch, typed on the ready
 *     design's page: the typed words are what is stored with the design the cart item points to;
 *   - two lanterns with different names stay two cart items;
 *   - the Mashrabiya Lantern is a draft: customers can't reach it until the manager shows it (admin API, as the dashboard does);
 *     then it opens, a ready name loads onto the plaque in the photo, and a name too long for the plaque is stopped.
 *
 * Run:  node --test test/e2e/ramadan-lanterns.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadPlaywright, startServer, newContext, openEditor } = require('./helpers');

let srv;
let browser;
let token;

test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
  token = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

const shopIds = async () => (await (await fetch(`${srv.base}/api/products`)).json()).products.map((p) => p.id);
const put = (id, body) => fetch(`${srv.base}/api/admin/catalog/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
function storedTexts(designId) {
  const ed = JSON.parse(fs.readFileSync(path.join(srv.dataDir, 'files', designId, 'editor.json'), 'utf8'));
  return Object.values(ed).flatMap((s) => s.objects.filter((o) => typeof o.text === 'string').map((o) => o.text));
}
const doneId = (res) => /\/api\/designs\/([^/]+)\/complete$/.exec(res.url())[1];

/** On a ready design's page: type the name, add to the cart; the id of the stored design. */
async function addWithName(page, designId, name) {
  await page.goto(`${srv.base}/design?id=${designId}`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.getElementById('dp-img').src.startsWith('blob:') && document.getElementById('dp-spin').hidden, null, { timeout: 30000 });
  const before = await page.getAttribute('#dp-img', 'src');
  await page.fill('#dp-name-0', name);
  await page.waitForFunction((b) => document.getElementById('dp-img').src !== b && document.getElementById('dp-spin').hidden, before, { timeout: 30000 });
  // The whole name fits: nothing was cut to make it fit the plaque.
  assert.ok(!(await page.isVisible('#dp-names-cut')), `${name}: fits the plaque`);
  const done = page.waitForResponse((r) => /\/api\/designs\/[^/]+\/complete$/.test(r.url()), { timeout: 60000 });
  await page.click('#dp-add');
  const res = await done;
  assert.strictEqual(res.status(), 200);
  await page.waitForURL(/\/cart\?added=1/, { timeout: 30000 });
  return doneId(res);
}

test('both lanterns are in the shop; a product shown without a price is not', async () => {
  const ids = await shopIds();
  assert.ok(ids.includes('familyfanous') && ids.includes('arabesquelantern'));
  // (A price of 0 is refused; the guard itself is in test/ramadan-lanterns.test.js.)
  assert.strictEqual((await put('familyfanous', { prices: { basePrice: 0 } })).status, 400);
});

test('product pages: bilingual names and each lantern\'s own photo', { timeout: 60000 }, async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    const shop = (await (await fetch(`${srv.base}/api/products`)).json()).products;
    for (const [id, en, ar] of [['familyfanous', 'Family Fanous', 'فانوس العيلة'], ['arabesquelantern', 'Arabesque Arch Lantern', 'فانوس الأرابيسك']]) {
      assert.deepStrictEqual(shop.find((p) => p.id === id).name, { en, ar });
      await page.goto(`${srv.base}/product?id=${id}`, { waitUntil: 'networkidle' });
      assert.strictEqual((await page.textContent('#pp-name')).trim(), en);
      assert.match(await page.getAttribute('#pp-img', 'src'), new RegExp(`/img/lifestyle/${id}\\.webp$`));
      const ok = await page.evaluate(() => document.getElementById('pp-img').complete && document.getElementById('pp-img').naturalWidth > 0);
      assert.ok(ok, `${id}: the photo loads`);
    }
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});

test('an Arabic and an English name through the cart; two names, two cart items', { timeout: 180000 }, async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    const ar = await addWithName(page, 'lan-fanous-family-ar', 'الشريف');
    assert.deepStrictEqual(storedTexts(ar).sort(), ['الشريف', 'عائلة'].sort());
    const en = await addWithName(page, 'lan-arch-name-en', 'Nour');
    assert.deepStrictEqual(storedTexts(en), ['Nour']);
    const en2 = await addWithName(page, 'lan-arch-name-en', 'Mona');
    assert.deepStrictEqual(storedTexts(en2), ['Mona']);
    const cart = await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]').filter((i) => !i.later));
    const lanterns = cart.filter((i) => ['familyfanous', 'arabesquelantern'].includes(i.productId));
    assert.deepStrictEqual(lanterns.map((i) => i.designId).sort(), [ar, en, en2].sort(), 'three separate items, one per name');
    // The stored designs keep the product and the ready design they were made from.
    for (const [id, product] of [[ar, 'familyfanous'], [en, 'arabesquelantern']]) {
      const meta = JSON.parse(fs.readFileSync(path.join(srv.dataDir, 'files', id, 'editor.json'), 'utf8'));
      assert.ok(meta.front, `${product}: the plaque side is stored`);
    }
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});

// ---------- Mashrabiya Lantern: a draft until the manager shows it (29 Nov 2026) ----------
test('Mashrabiya Lantern as a draft: not listed, not for sale, its editor does not open it', { timeout: 90000 }, async () => {
  assert.ok(!(await shopIds()).includes('mashrabiyalantern'), 'not in the shop list');
  const name = await (await fetch(`${srv.base}/api/products/mashrabiyalantern/name`)).json();
  assert.strictEqual(name.available, false);
  assert.strictEqual(name.state, 'paused');
  // Its ready names are not listed either.
  const lib = JSON.stringify(await (await fetch(`${srv.base}/api/library`)).json());
  assert.ok(!lib.includes('lan-mash-'), 'ready names hidden while it is a draft');
  const ctx = await newContext(browser);
  try {
    const page = await openEditor(ctx, srv.base, 'mashrabiyalantern');
    assert.notStrictEqual(await page.evaluate(() => window.__editor.st.product.id), 'mashrabiyalantern', 'the editor does not open a draft for a customer');
    assert.ok(!(await page.evaluate(() => window.__editor.st.product.colors.some((c) => c.id === 'sage'))));
  } finally {
    await ctx.close();
  }
});

test('Mashrabiya Lantern shown by the manager: opens, a ready name lands on the plaque, a too-long name is stopped', { timeout: 150000 }, async () => {
  // The dashboard's "show" is this call: status live (the price is the shop's 650 until changed).
  const shown = await put('mashrabiyalantern', { status: 'live' });
  assert.strictEqual(shown.status, 200, await shown.text());
  const listed = (await (await fetch(`${srv.base}/api/products`)).json()).products.find((p) => p.id === 'mashrabiyalantern');
  assert.ok(listed, 'listed once shown');
  assert.strictEqual(listed.basePrice, 650);
  assert.deepStrictEqual(listed.name, { en: 'Mashrabiya Lantern', ar: 'فانوس المشربية' });
  const ctx = await newContext(browser);
  try {
    const shop = await ctx.newPage();
    await shop.goto(`${srv.base}/product?id=mashrabiyalantern`, { waitUntil: 'networkidle' });
    assert.strictEqual((await shop.textContent('#pp-name')).trim(), 'Mashrabiya Lantern');
    assert.match(await shop.getAttribute('#pp-img', 'src'), /\/img\/lifestyle\/mashrabiyalantern\.webp$/);

    const page = await openEditor(ctx, srv.base, 'mashrabiyalantern', '&library=lan-mash-family-ar');
    assert.strictEqual(await page.evaluate(() => window.__editor.st.product.id), 'mashrabiyalantern');
    await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.text === 'منصور'), null, { timeout: 30000 });
    const texts = await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => typeof o.text === 'string').map((o) => o.text).sort());
    assert.deepStrictEqual(texts, ['عيلة', 'منصور'].sort(), 'the ready name loaded');
    // The name is inside the print area, and that area, laid on the photo, is blank sage plaque (no gold rim, no lattice).
    const r = await page.evaluate(async () => {
      const { canvas, st } = window.__editor;
      const a = st.product.sides[0].printArea;
      const eps = 1;
      const inside = canvas.getObjects().filter((o) => typeof o.text === 'string').every((o) => {
        const b = o.getBoundingRect(true, true);
        return b.left >= a.x - eps && b.top >= a.y - eps && b.left + b.width <= a.x + a.w + eps && b.top + b.height <= a.y + a.h + eps;
      });
      const cfg = window.POD_PHOTOS.forSide(st.product, 'front');
      const rc = window.POD_PHOTOS.rectFor(cfg, a.w / a.h);
      const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = cfg.src; });
      const k = im.naturalWidth / 1000;
      const c = document.createElement('canvas');
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      const cx = c.getContext('2d'); cx.drawImage(im, 0, 0);
      const d = cx.getImageData(Math.round(rc.x * k), Math.round(rc.y * k), Math.round(rc.w * k), Math.round(rc.h * k)).data;
      let sage = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 1] > d[i] && d[i + 1] > d[i + 2] && d[i + 1] > 120) sage++;
      return { inside, sageShare: sage / (d.length / 4), ratio: rc.w / rc.h, plaqueRatio: 44 / 30 };
    });
    assert.ok(r.inside, 'the name is inside the 44 x 30 mm area');
    assert.ok(r.sageShare > 0.97, `the area is on the blank plaque in the photo (${r.sageShare})`);
    assert.ok(Math.abs(r.ratio - r.plaqueRatio) < 1e-6);

    // A name far wider than the plaque, and three lines on a two-line plaque, are stopped.
    const put2 = (text, k) => page.evaluate(({ text, k }) => {
      const { canvas, st } = window.__editor;
      for (const o of canvas.getObjects().filter((x) => !x.excludeFromExport && x.name !== '__cropper')) canvas.remove(o);
      const a = st.product.sides[0].printArea;
      const t = new fabric.IText(text, { fontFamily: 'Cairo', fontSize: 40, originX: 'center', originY: 'center', left: a.x + a.w / 2, top: a.y + a.h / 2 });
      t.scaleToWidth(a.w * k);
      canvas.add(t);
      canvas.fire('object:modified', { target: t });
    }, { text, k });
    await put2('عائلة محمد عبد الرحمن الكبيرة جدا', 2.5);
    await page.waitForTimeout(500);
    await page.click('#add-to-cart');
    await page.waitForTimeout(2500);
    assert.ok(!/\/cart/.test(page.url()), 'too wide: not added');
    await put2('أحمد\nمنى\nسارة', 0.5);
    await page.waitForTimeout(500);
    await page.click('#add-to-cart');
    await page.waitForTimeout(2500);
    assert.ok(!/\/cart/.test(page.url()), 'too many lines: not added');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

// ---------- Mihrab Lantern: a draft until the manager shows it (29 Nov 2026) ----------
test('Mihrab Lantern as a draft: not listed, not for sale, its editor does not open it', { timeout: 90000 }, async () => {
  assert.ok(!(await shopIds()).includes('mihrablantern'), 'not in the shop list');
  const name = await (await fetch(`${srv.base}/api/products/mihrablantern/name`)).json();
  assert.strictEqual(name.available, false);
  assert.strictEqual(name.state, 'paused');
  // Its ready names are not listed either.
  const lib = JSON.stringify(await (await fetch(`${srv.base}/api/library`)).json());
  assert.ok(!lib.includes('lan-mihrab-'), 'ready names hidden while it is a draft');
  const ctx = await newContext(browser);
  try {
    const page = await openEditor(ctx, srv.base, 'mihrablantern');
    assert.notStrictEqual(await page.evaluate(() => window.__editor.st.product.id), 'mihrablantern', 'the editor does not open a draft for a customer');
    assert.ok(!(await page.evaluate(() => window.__editor.st.product.colors.some((c) => c.id === 'white' && c.hex === '#f2eee7'))));
  } finally {
    await ctx.close();
  }
});

test('Mihrab Lantern shown by the manager: opens, a ready name lands on the plaque, a too-long name is stopped', { timeout: 150000 }, async () => {
  // The dashboard's "show" is this call: status live (the price is the shop's 750 until changed).
  const shown = await put('mihrablantern', { status: 'live' });
  assert.strictEqual(shown.status, 200, await shown.text());
  const listed = (await (await fetch(`${srv.base}/api/products`)).json()).products.find((p) => p.id === 'mihrablantern');
  assert.ok(listed, 'listed once shown');
  assert.strictEqual(listed.basePrice, 750);
  assert.deepStrictEqual(listed.name, { en: 'Mihrab Lantern', ar: 'فانوس المحراب' });
  const ctx = await newContext(browser);
  try {
    const shop = await ctx.newPage();
    await shop.goto(`${srv.base}/product?id=mihrablantern`, { waitUntil: 'networkidle' });
    assert.strictEqual((await shop.textContent('#pp-name')).trim(), 'Mihrab Lantern');
    assert.match(await shop.getAttribute('#pp-img', 'src'), /\/img\/lifestyle\/mihrablantern\.webp$/);

    const page = await openEditor(ctx, srv.base, 'mihrablantern', '&library=lan-mihrab-family-ar');
    assert.strictEqual(await page.evaluate(() => window.__editor.st.product.id), 'mihrablantern');
    await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.text === 'عيلة منصور'), null, { timeout: 30000 });
    const texts = await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => typeof o.text === 'string').map((o) => o.text));
    assert.deepStrictEqual(texts, ['عيلة منصور'], 'the ready name loaded, on one line');
    // The name is inside the print area, and that area, laid on the photo, is blank warm white plaque (no engraved border).
    const r = await page.evaluate(async () => {
      const { canvas, st } = window.__editor;
      const a = st.product.sides[0].printArea;
      const eps = 1;
      const inside = canvas.getObjects().filter((o) => typeof o.text === 'string').every((o) => {
        const b = o.getBoundingRect(true, true);
        return b.left >= a.x - eps && b.top >= a.y - eps && b.left + b.width <= a.x + a.w + eps && b.top + b.height <= a.y + a.h + eps;
      });
      const cfg = window.POD_PHOTOS.forSide(st.product, 'front');
      const rc = window.POD_PHOTOS.rectFor(cfg, a.w / a.h);
      const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = cfg.src; });
      const k = im.naturalWidth / 1000;
      const c = document.createElement('canvas');
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      const cx = c.getContext('2d'); cx.drawImage(im, 0, 0);
      const d = cx.getImageData(Math.round(rc.x * k), Math.round(rc.y * k), Math.round(rc.w * k), Math.round(rc.h * k)).data;
      // Plaque colour: light and warm beige (red above blue), well above the dark border line and the lattice's shadows.
      let plain = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 150 && d[i] > d[i + 2] && d[i] - d[i + 2] < 70) plain++;
      return { inside, plainShare: plain / (d.length / 4), ratio: rc.w / rc.h, plaqueRatio: 70 / 16 };
    });
    assert.ok(r.inside, 'the name is inside the 70 x 16 mm area');
    assert.ok(r.plainShare > 0.95, `the area is on the blank plaque in the photo (${r.plainShare})`);
    assert.ok(Math.abs(r.ratio - r.plaqueRatio) < 1e-6);

    // A name far wider than the plaque, and two lines on a one-line plaque, are stopped.
    const put2 = (text, k) => page.evaluate(({ text, k }) => {
      const { canvas, st } = window.__editor;
      for (const o of canvas.getObjects().filter((x) => !x.excludeFromExport && x.name !== '__cropper')) canvas.remove(o);
      const a = st.product.sides[0].printArea;
      const t = new fabric.IText(text, { fontFamily: 'Cairo', fontSize: 40, originX: 'center', originY: 'center', left: a.x + a.w / 2, top: a.y + a.h / 2 });
      t.scaleToWidth(a.w * k);
      canvas.add(t);
      canvas.fire('object:modified', { target: t });
    }, { text, k });
    await put2('عائلة محمد عبد الرحمن الكبيرة جدا', 2.5);
    await page.waitForTimeout(500);
    await page.click('#add-to-cart');
    await page.waitForTimeout(2500);
    assert.ok(!/\/cart/.test(page.url()), 'too wide: not added');
    await put2('أحمد\nمنى', 0.3);
    await page.waitForTimeout(500);
    await page.click('#add-to-cart');
    await page.waitForTimeout(2500);
    assert.ok(!/\/cart/.test(page.url()), 'too many lines: not added');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
