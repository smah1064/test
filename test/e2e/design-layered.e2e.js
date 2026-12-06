'use strict';

/**
 * Step 8 of the multi-layer wall art plan (docs/multilayer-plan.md): the ready-design page of a layered product
 * (/design, public/js/design.js, design-render.js). The test product is `mltest` (test/fixtures/layered-product.js:
 * a back board and four cut layers), put in the shop before the app is loaded, with two ready designs added to the
 * library's SEED: one using three cut layers (l2, l3, l5: the price the server charges today), one using all four.
 * The layers' artwork is served by the test itself (page.route), nothing is added under public/.
 *
 * Checked: one colour row per layer in use, the ready colour schemes and the frame; a typed name lands on the top
 * layer and stays when colours change; a scheme recolours the picture; every object carries its layer and the locked
 * art is not selectable; the price follows the frame, a mirror colour and the size, and the fourth layer; "Add to
 * cart" stores the options and the layers used, and the cart has the item; the 3D tab shows the stack; Arabic at
 * 360 px wide has no sideways scroll; no page errors. Desktop and the Pixel 7 profile, English and Arabic.
 * Set DESIGN_SHOTS to a folder to keep pictures of the page (design-layered-<case>.png).
 *
 * Run:  node --test test/e2e/design-layered.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
// The test products must be in PRODUCTS before anything loads src/app (see the fixture's header).
const fx = require('../fixtures/layered-product');
fx.install();
const { SEED } = require('../../src/library');
const { T, I, D } = require('../../src/library-dsl');
const { loadPlaywright, startServer, newContext } = require('./helpers');

const SHOTS = process.env.DESIGN_SHOTS || '';
const OPTIONS = { l2: 'navy', l3: 'sand', l4: 'teal', l5: 'gold' };
const art = (design, layer) => I(`/img/art/layered/${design}/${layer}.svg`, 1, 0.5, 0.5, { full: true, layer, lock: true });
const name = (extra = {}) => T('MAHMOUD', 'Anton', 0.13, 0.5, 0.9, { layer: 'l5', sampleName: 'family', ...extra });
const DESIGNS = [
  D('ml-e2e-three', 'layered', 'Tunnel (three layers)', 'نفق (٣ طبقات)', [art('e2e', 'l2'), art('e2e', 'l3'), name()], 'navy', { product: 'mltest', aspect: 0.6667, products: ['mltest'], options: { ...OPTIONS } }),
  D('ml-e2e-four', 'layered', 'Tunnel (four layers)', 'نفق (٤ طبقات)', [art('e2e', 'l2'), art('e2e', 'l3'), art('e2e', 'l4'), name()], 'navy', { product: 'mltest', aspect: 0.6667, products: ['mltest'], options: { ...OPTIONS } }),
];
// Each layer is one piece with a hole (a ring touching all four edges of the 320 x 480 sheet); the holes grow upward.
const RING = (x, y) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 480" width="320" height="480"><path fill="#000" d="M0 0H320V480H0Z M${x} ${y} V${480 - y} H${320 - x} V${y} Z"/></svg>`;
const ART = { l2: RING(30, 30), l3: RING(70, 70), l4: RING(110, 110) };

let srv;
let browser;
let devices;
test.before(async () => {
  for (const d of DESIGNS) SEED.push(d);
  srv = await startServer();
  const pw = loadPlaywright();
  devices = pw.devices;
  browser = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
  for (const d of DESIGNS) SEED.splice(SEED.indexOf(d), 1);
  fx.uninstall();
});

const arNum = (s) => Number(String(s).replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/[^0-9]/g, ''));
const price = async (page) => arNum(await page.textContent('#dp-price'));

/** A page of the test shop in `lang`, on the desktop or the Pixel 7 profile (or a phone `width` px wide). */
async function openDesign(profile, lang, id, { width, query = '' } = {}) {
  let ctx;
  if (width) ctx = await browser.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  else ctx = profile === 'desktop' ? await newContext(browser) : await browser.newContext({ ...devices['Pixel 7'] });
  await ctx.addInitScript((l) => {
    try {
      localStorage.setItem('pod-lang', l);
    } catch (e) { /* ignore */ }
  }, lang);
  await ctx.route('**/img/art/layered/**', (route) => {
    const layer = /\/(l\d)\.svg$/.exec(route.request().url());
    return route.fulfill({ contentType: 'image/svg+xml', body: ART[layer && layer[1]] || RING(30, 30) });
  });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/design?id=${id}&product=mltest${query}`, { waitUntil: 'load' });
  await settled(page);
  return page;
}
/** Wait until a picture is drawn and no new one is being made. `from`: the picture that must have changed. */
async function settled(page, from = '') {
  await page.waitForFunction((f) => {
    const img = document.getElementById('dp-img');
    return img.src.startsWith('blob:') && img.src !== f && document.getElementById('dp-spin').hidden && window.__design && window.__design.current;
  }, from, { timeout: 60000 });
}
const src = (page) => page.getAttribute('#dp-img', 'src');
/** Click (or type) something that redraws the picture, and wait for the new one. */
async function redraw(page, act) {
  const before = await src(page);
  await act();
  await settled(page, before);
}
/** A rough fingerprint of the picture: the mean colour of a 6 x 9 grid. */
const signature = (page) => page.evaluate(async () => {
  const bmp = await createImageBitmap(await (await fetch(document.getElementById('dp-img').src)).blob());
  const c = document.createElement('canvas');
  c.width = 6;
  c.height = 9;
  const x = c.getContext('2d');
  x.drawImage(bmp, 0, 0, 6, 9);
  return Array.from(x.getImageData(0, 0, 6, 9).data);
});
/** What the stage holds now: each object's layer, locked flags, text and the fill of its first shape. */
const objectsOf = (page) => page.evaluate(() => window.__design.current.st.objects.map((o) => {
  const first = (x) => (x.type === 'group' && x._objects ? first(x._objects[0]) : x);
  return { type: o.type, layer: o.layer, lockLayer: o.lockLayer, selectable: o.selectable, evented: o.evented, text: o.text, fill: first(o).fill };
}));
const hexOf = (product, optId, choiceId) => product.options.find((o) => o.id === optId).choices.find((c) => c.id === choiceId).hex.toLowerCase();
const shot = async (page, caseName) => {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `design-layered-${caseName}.png`), fullPage: true });
};
const product = fx.layeredProduct();

for (const [profile, lang] of [['desktop', 'en'], ['desktop', 'ar'], ['Pixel 7', 'en'], ['Pixel 7', 'ar']]) {
  const tag = `${profile === 'desktop' ? 'desktop' : 'phone'}-${lang}`;

  test(`${profile} ${lang}: colour rows, schemes and frame; a name on the top layer; a scheme recolours; layers on every object`, { timeout: 180000 }, async () => {
    const page = await openDesign(profile, lang, 'ml-e2e-three');
    try {
      // One colour row per layer in use (l4 is not used by this design), the schemes, the frame.
      const rows = await page.$$eval('#dp-layers [data-opt]', (els) => [...new Set(els.map((e) => e.dataset.opt))]);
      assert.deepStrictEqual(rows, ['l2', 'l3', 'l5', 'frame']);
      const labels = await page.$$eval('#dp-layers .dp-layer-label', (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
      assert.strictEqual(labels.length, 5, labels.join(' | '));
      assert.match(labels[0], lang === 'en' ? /^Ready colour schemes/ : /^ألوان جاهزة/);
      assert.match(labels[1], lang === 'en' ? /^Colour of Far layer: Navy$/ : /^لون الطبقة البعيدة: كحلي$/);
      assert.match(labels[4], lang === 'en' ? /^Frame: No frame$/ : /^الإطار: من غير إطار$/);
      assert.deepStrictEqual(await page.$$eval('#dp-layers [data-palette]', (els) => els.map((e) => e.dataset.palette)), ['night', 'desert']);
      assert.strictEqual(await page.$$eval('#dp-layers [data-opt="frame"]', (els) => els.length), 4);
      assert.strictEqual(await page.$$eval('#dp-layers [data-opt="l2"]', (els) => els.length), 7);
      // The colour picker above is the back board, in the product's own words.
      assert.match(await page.textContent('label:has(#dp-color-label)'), lang === 'en' ? /^Back board:/ : /^لوح الخلفية:/);
      // Every swatch is a real button with the colour's name; the picked one is pressed.
      const sw = await page.$$eval('#dp-layers .swatch', (els) => els.map((e) => ({ tag: e.tagName, label: e.getAttribute('aria-label'), pressed: e.getAttribute('aria-pressed'), w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height })));
      assert.strictEqual(sw.length, 19); // 7 + 7 + 5 colours of the three layers in use
      assert.ok(sw.every((s) => s.tag === 'BUTTON' && s.label && s.w >= 36 && s.h >= 36), 'real buttons, named, at least 36 px');
      assert.deepStrictEqual(await page.$$eval('#dp-layers [data-opt="l2"][aria-pressed="true"]', (els) => els.map((e) => e.dataset.choice)), ['navy']);
      assert.deepStrictEqual(await page.$$eval('#dp-layers [data-opt="frame"][aria-pressed="true"]', (els) => els.map((e) => e.dataset.choice)), ['none']);
      assert.ok(await page.$$eval('#dp-layers .dp-layer-row', (els) => els.every((e) => e.getBoundingClientRect().height >= 44)), 'rows at least 44 px high');
      assert.strictEqual(await page.getAttribute('#dp-layers [data-opt="l2"][data-choice="navy"]', 'aria-label'), lang === 'en' ? 'Navy' : 'كحلي');
      assert.deepStrictEqual(page.errors, []);
      await shot(page, `${tag}-start`);

      // Every object carries its layer, in layer order; the shop's art is locked, the name is not.
      let objs = await objectsOf(page);
      assert.deepStrictEqual(objs.map((o) => o.layer), ['l2', 'l3', 'l5']);
      for (const o of objs.slice(0, 2)) {
        assert.strictEqual(o.lockLayer, true);
        assert.strictEqual(o.selectable, false);
        assert.strictEqual(o.evented, false);
      }
      assert.ok(!objs[2].lockLayer && objs[2].selectable !== false, 'the name can be picked');
      // Toned per layer: each in the colour of its own layer's option.
      assert.deepStrictEqual(objs.map((o) => String(o.fill).toLowerCase()), [hexOf(product, 'l2', 'navy'), hexOf(product, 'l3', 'sand'), hexOf(product, 'l5', 'gold')]);
      // What is saved says the layers too.
      const saved = await page.evaluate(() => POD_RENDER.serialize(window.__design.current.st).map((o) => [o.layer, o.lockLayer || false]));
      assert.deepStrictEqual(saved, [['l2', true], ['l3', true], ['l5', false]]);

      // Typing a name: the text on the top layer changes (capitals, like the sample) and keeps its colour.
      assert.strictEqual(objs[2].text, 'MAHMOUD');
      await redraw(page, async () => { await page.fill('#dp-name-0', 'omar'); });
      objs = await objectsOf(page);
      assert.strictEqual(objs[2].text, 'OMAR');
      assert.strictEqual(objs[2].layer, 'l5');
      assert.strictEqual(String(objs[2].fill).toLowerCase(), hexOf(product, 'l5', 'gold'));

      // A colour scheme recolours the picture, and the typed name stays.
      const was = await signature(page);
      await redraw(page, () => page.click('#dp-layers [data-palette="desert"]'));
      assert.notDeepStrictEqual(await signature(page), was, 'the picture changed');
      objs = await objectsOf(page);
      assert.deepStrictEqual(objs.map((o) => String(o.fill).toLowerCase()), [hexOf(product, 'l2', 'sky'), hexOf(product, 'l3', 'terracotta'), hexOf(product, 'l5', 'walnut')]);
      assert.strictEqual(objs[2].text, 'OMAR');
      assert.strictEqual(await page.getAttribute('#dp-layers [data-palette="desert"]', 'aria-pressed'), 'true');
      assert.strictEqual(await page.getAttribute('#dp-layers [data-palette="night"]', 'aria-pressed'), 'false');
      assert.deepStrictEqual(await page.$$eval('#dp-layers [data-opt="l3"][aria-pressed="true"]', (els) => els.map((e) => e.dataset.choice)), ['terracotta']);
      // One swatch changes one layer only.
      await redraw(page, () => page.click('#dp-layers [data-opt="l3"][data-choice="sage"]'));
      objs = await objectsOf(page);
      assert.deepStrictEqual(objs.map((o) => String(o.fill).toLowerCase()), [hexOf(product, 'l2', 'sky'), hexOf(product, 'l3', 'sage'), hexOf(product, 'l5', 'walnut')]);
      assert.strictEqual(await page.getAttribute('#dp-layers [data-palette="desert"]', 'aria-pressed'), 'false');
      // The choices are in the link, so a reload keeps them.
      const url = new URL(page.url());
      assert.strictEqual(url.searchParams.get('opt-l3'), 'sage');
      assert.strictEqual(url.searchParams.get('opt-l5'), 'walnut');
      assert.strictEqual(url.searchParams.get('opt-frame'), 'none');
      await page.reload({ waitUntil: 'load' });
      await settled(page);
      assert.deepStrictEqual(await page.$$eval('#dp-layers [data-opt="l3"][aria-pressed="true"]', (els) => els.map((e) => e.dataset.choice)), ['sage']);
      assert.deepStrictEqual((await objectsOf(page)).map((o) => String(o.fill).toLowerCase()), [hexOf(product, 'l2', 'sky'), hexOf(product, 'l3', 'sage'), hexOf(product, 'l5', 'walnut')]);
      if (profile === 'desktop' && lang === 'en') {
        await redraw(page, () => page.click('#dp-layers [data-palette="night"]'));
        await shot(page, `${tag}-scheme`);
      }
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await page.context().close();
    }
  });
}

test('the layers of the picture: one canvas per used layer (alpha only), masks the size of the print file', { timeout: 120000 }, async () => {
  for (const profile of ['desktop', 'Pixel 7']) {
    const page = await openDesign(profile, 'en', 'ml-e2e-three');
    try {
      const r = await page.evaluate(async () => {
        const cur = window.__design.current;
        const crops = cur.entry.layers;
        const alphaAt = (cv, fx, fy) => cv.getContext('2d').getImageData(Math.floor(cv.width * fx), Math.floor(cv.height * fy), 1, 1).data[3];
        const out = { ids: Object.keys(crops), sizes: Object.values(crops).map((c) => [c.width, c.height]), options: cur.entry.options };
        out.l2 = [alphaAt(crops.l2, 0.02, 0.02), alphaAt(crops.l2, 0.5, 0.5), alphaAt(crops.l2, 0.5, 0.015)];
        out.l3 = [alphaAt(crops.l3, 0.02, 0.02), alphaAt(crops.l3, 0.5, 0.5), alphaAt(crops.l3, 0.5, 0.1)];
        out.l5 = [alphaAt(crops.l5, 0.02, 0.02), alphaAt(crops.l5, 0.5, 0.5)];
        // The stage is shown whole again after the layers were made.
        out.visible = cur.st.objects.every((o) => o.visible !== false);
        const dims = async (blob) => {
          const b = await createImageBitmap(blob);
          const c = document.createElement('canvas');
          c.width = b.width;
          c.height = b.height;
          const x = c.getContext('2d');
          x.drawImage(b, 0, 0);
          return { w: b.width, h: b.height, mid: x.getImageData(Math.floor(b.width / 2), Math.floor(b.height / 2), 1, 1).data[3], edge: x.getImageData(5, 5, 1, 1).data[3] };
        };
        out.print = await dims(await POD_RENDER.printBlob(cur.st));
        out.mask2 = await dims(await POD_RENDER.layerMask(cur.st, 'l2'));
        out.mask3 = await dims(await POD_RENDER.layerMask(cur.st, 'l3'));
        out.mask5 = await dims(await POD_RENDER.layerMask(cur.st, 'l5'));
        return out;
      });
      assert.deepStrictEqual(r.ids, ['l2', 'l3', 'l5']);
      assert.deepStrictEqual(r.options, { l2: 'navy', l3: 'sand', l4: 'teal', l5: 'gold', frame: 'none' });
      const max = profile === 'desktop' ? 900 : 600;
      assert.ok(r.sizes.every(([w, h]) => w === r.sizes[0][0] && h === r.sizes[0][1]), 'all the same size');
      assert.ok(Math.max(...r.sizes[0]) <= max && Math.max(...r.sizes[0]) >= max - 1, `long side ${r.sizes[0]} (at most ${max})`);
      // l2 is a ring on the edges (material there, none in the middle); l3 a ring too, but not on the very edge of l2's hole line.
      assert.ok(r.l2[0] > 200 && r.l2[1] === 0, `l2 ${r.l2}`);
      assert.ok(r.l3[0] > 200 && r.l3[1] === 0, `l3 ${r.l3}`);
      assert.ok(r.l5[0] === 0, `l5 has only the name ${r.l5}`);
      assert.ok(r.visible);
      for (const m of [r.mask2, r.mask3, r.mask5]) assert.deepStrictEqual([m.w, m.h], [r.print.w, r.print.h], 'a mask is as big as the print file');
      assert.ok(r.mask2.edge > 200 && r.mask2.mid === 0);
      assert.ok(r.mask5.edge === 0, 'the name layer has nothing in the corner');
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await page.context().close();
    }
  }
});

test('price: base + size + extra layers + frame and mirror, per size', { timeout: 120000 }, async () => {
  const pick = (page, opt, choice) => redraw(page, () => page.click(`#dp-layers [data-opt="${opt}"][data-choice="${choice}"]`));
  // Three layers in use (3 are included). The design starts with a mirror gold name (+100 on the small size).
  let page = await openDesign('desktop', 'en', 'ml-e2e-three');
  try {
    assert.strictEqual(await price(page), 1400 + 100);
    await pick(page, 'frame', 'natural');
    assert.strictEqual(await price(page), 1400 + 100 + 250);
    await pick(page, 'l2', 'white');
    assert.strictEqual(await price(page), 1400 + 100 + 250, 'a painted colour is free');
    await pick(page, 'l5', 'walnut');
    assert.strictEqual(await price(page), 1400 + 250, 'no mirror any more');
    await pick(page, 'l5', 'gold');
    // The bigger size: its own surcharge, frame and mirror prices.
    await redraw(page, () => page.click('#dp-sizes [data-size="60x90"]'));
    assert.strictEqual(await price(page), 2400 + 200 + 400);
    await pick(page, 'frame', 'none');
    assert.strictEqual(await price(page), 2400 + 200);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await page.context().close();
  }
  // Four layers in use: one more than the three included.
  page = await openDesign('desktop', 'en', 'ml-e2e-four');
  try {
    const rows = await page.$$eval('#dp-layers [data-opt]', (els) => [...new Set(els.map((e) => e.dataset.opt))]);
    assert.deepStrictEqual(rows, ['l2', 'l3', 'l4', 'l5', 'frame']);
    assert.strictEqual(await price(page), 1400 + 150 + 100);
    await redraw(page, () => page.click('#dp-sizes [data-size="60x90"]'));
    assert.strictEqual(await price(page), 2400 + 250 + 200);
    await pick(page, 'frame', 'black');
    assert.strictEqual(await price(page), 2400 + 250 + 200 + 400);
    await pick(page, 'l5', 'white');
    assert.strictEqual(await price(page), 2400 + 250 + 400);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await page.context().close();
  }
});

for (const [profile, lang] of [['desktop', 'en'], ['Pixel 7', 'ar']]) {
  test(`${profile} ${lang}: Add to cart stores the options and the layers used; the cart has the item; the 3D tab shows the stack`, { timeout: 240000 }, async () => {
    const page = await openDesign(profile, lang, 'ml-e2e-three');
    try {
      // The 3D tab first: a sheet for the back board and each layer in use, rising.
      await page.click('#dp-preview');
      await page.click('[data-pv-tab="3d"]');
      await page.waitForFunction(() => { const b = document.getElementById('pv-3d'); return b && b.__pod3d; }, null, { timeout: 60000 });
      await page.evaluate(() => document.getElementById('pv-3d').__pod3d.ready);
      const sheets = await page.evaluate(() => {
        const out = [];
        document.getElementById('pv-3d').__pod3d.scene.traverse((o) => { if (o.isMesh && o.userData && o.userData.kind === 'sheet') out.push({ layer: o.userData.layer, hex: o.userData.hex, z: o.position.z }); });
        return out;
      });
      assert.deepStrictEqual(sheets.map((s) => s.layer), ['l1', 'l2', 'l3', 'l5']);
      for (let i = 1; i < sheets.length; i++) assert.ok(sheets[i].z > sheets[i - 1].z, `${sheets[i].layer} above ${sheets[i - 1].layer}`);
      assert.deepStrictEqual(sheets.slice(1).map((s) => String(s.hex).toLowerCase()), [hexOf(product, 'l2', 'navy'), hexOf(product, 'l3', 'sand'), hexOf(product, 'l5', 'gold')]);
      await page.click('#pv-close');

      // Pick: the desert scheme, the natural frame, a name.
      await redraw(page, () => page.click('#dp-layers [data-palette="desert"]'));
      await redraw(page, () => page.click('#dp-layers [data-opt="frame"][data-choice="natural"]'));
      await redraw(page, async () => { await page.fill('#dp-name-0', 'omar'); });
      const shown = await price(page);
      assert.strictEqual(shown, 1650);
      const done = page.waitForResponse((r) => /\/api\/designs\/[^/]+\/complete$/.test(r.url()), { timeout: 120000 });
      const posted = page.waitForRequest((r) => r.method() === 'POST' && /\/api\/designs$/.test(r.url()));
      await page.click('#dp-add');
      const body = (await posted).postDataJSON();
      // (l4 is left empty by this design: its colour is not sent, so it is not stored, shown in the cart or paid for.)
      assert.deepStrictEqual(body.options, { l2: 'sky', l3: 'terracotta', l5: 'walnut', frame: 'natural' });
      assert.deepStrictEqual(body.sides.front.editor.ml, { v: 1, layers: ['l1', 'l2', 'l3', 'l5'] });
      assert.deepStrictEqual(body.sides.front.editor.objects.map((o) => [o.layer, o.lockLayer || false]), [['l2', true], ['l3', true], ['l5', false]]);
      const res = await done;
      assert.strictEqual(res.status(), 200);
      const id = /\/api\/designs\/([^/]+)\/complete$/.exec(res.url())[1];
      await page.waitForURL(/\/cart\?added=1/, { timeout: 60000 });

      // Read back what the shop stored.
      const stored = await (await fetch(`${srv.base}/api/designs/${id}`)).json();
      assert.deepStrictEqual(Object.fromEntries(Object.entries(stored.options).map(([k, v]) => [k, v.id])), { l2: 'sky', l3: 'terracotta', l5: 'walnut', frame: 'natural' });
      assert.deepStrictEqual(stored.editor.front.ml, { v: 1, layers: ['l1', 'l2', 'l3', 'l5'] });
      assert.deepStrictEqual(stored.editor.front.objects.filter((o) => o.type === 'i-text').map((o) => [o.text, o.layer]), [['OMAR', 'l5']]);
      // The cart has it, at the price the page showed (three layers: today's server and the page agree).
      const cart = await page.evaluate(() => POD.getCart());
      assert.strictEqual(cart.length, 1);
      assert.strictEqual(cart[0].designId, id);
      assert.strictEqual(cart[0].productId, 'mltest');
      assert.strictEqual(cart[0].price, shown);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await page.context().close();
    }
  });
}

test('Arabic at 360 px: no sideways scroll, rows at least 44 px, the swatch line scrolls inside its own box', { timeout: 120000 }, async () => {
  const page = await openDesign('phone', 'ar', 'ml-e2e-four', { width: 360 });
  try {
    assert.strictEqual(await page.evaluate(() => innerWidth), 360);
    assert.strictEqual(await page.evaluate(() => document.documentElement.dir), 'rtl');
    const m = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      rows: [...document.querySelectorAll('#dp-layers .dp-layer-row')].map((e) => e.getBoundingClientRect().height),
      line: (() => { const l = document.querySelector('#dp-layers .dp-layer-swatches'); return { scroll: l.scrollWidth, client: l.clientWidth, overflowX: getComputedStyle(l).overflowX }; })(),
      start: (() => { const r = document.querySelector('#dp-layers .dp-layer-row').getBoundingClientRect(); const l = document.querySelector('#dp-layers .dp-layer-label').getBoundingClientRect(); return { rowRight: r.right, labelRight: l.right, align: getComputedStyle(document.querySelector('#dp-layers .dp-layer-label')).textAlign }; })(),
    }));
    assert.ok(m.page <= 360 && m.body <= 360, `page ${m.page}, body ${m.body}`);
    assert.ok(m.rows.length >= 6 && m.rows.every((h) => h >= 44), `rows ${m.rows}`);
    assert.ok(m.line.scroll > m.line.client && m.line.overflowX === 'auto', `swatch line ${JSON.stringify(m.line)}: it scrolls inside its own box`);
    // Right to left: the label sits at the right-hand end of its row.
    assert.ok(m.start.rowRight - m.start.labelRight < 20, `label at the start edge ${JSON.stringify(m.start)}`);
    assert.deepStrictEqual(page.errors, []);
    await shot(page, 'ar-phone-360');
  } finally {
    await page.context().close();
  }
});

test('layers.css and the new texts: logical properties only, both languages, nothing about paying', () => {
  const css = fs.readFileSync(path.join(__dirname, '../../public/css/layers.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /(^|[\s;{])(left|right|margin-left|margin-right|padding-left|padding-right|border-left|border-right)\s*:/);
  assert.doesNotMatch(css, /text-align:\s*(left|right)/);
  const strings = { POD_STRINGS: {} };
  new Function('window', fs.readFileSync(path.join(__dirname, '../../public/js/i18n-layers.js'), 'utf8'))(strings);
  assert.deepStrictEqual(Object.keys(strings.POD_STRINGS), ['layers.title', 'layers.colour', 'layers.schemes']);
  for (const [k, v] of Object.entries(strings.POD_STRINGS)) {
    assert.strictEqual(v.length, 2, k);
    assert.ok(v.every((s) => s.trim()), k);
    assert.doesNotMatch(v.join(' '), /محل|pay|cash|دفع|كاش|COD/i, k);
  }
});

test('a product without layers: the page has no layer block and its picture is not made in layers', { timeout: 90000 }, async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  try {
    await page.goto(`${srv.base}/design?id=mesh-fady&product=mug&color=white`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.getElementById('dp-img').src.startsWith('blob:') && document.getElementById('dp-spin').hidden && window.__design && window.__design.current, null, { timeout: 60000 });
    assert.ok(await page.$eval('#dp-layers', (e) => e.hidden && !e.firstChild));
    assert.strictEqual(await page.$eval('#dp-color-label', (e) => e.getAttribute('data-i18n')), 'design.color');
    assert.strictEqual(await page.evaluate(() => window.__design.current.entry.layers), undefined);
    assert.ok(!/opt-/.test(page.url()));
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
