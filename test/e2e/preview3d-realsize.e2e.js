'use strict';

// #323 "View in your room" (owner's decision, 5 Dec 2026): the 3D view's real size and size lines (public/js/preview3d.js).
// - realBox() of the six pilot products at every size equals the real-size table (to the millimetre; see MAT_H below).
// - The poster is built at its chosen size (the picture 30 x 40 or 45 x 60, a 2 cm band round it).
// - With `realSize` the lines are drawn on a 2D canvas over the model, follow it, hide with setLines(false), are in snapshot();
//   the height line is on the left in Arabic and on the right in English.
// - Products that must not change (mouse pad, coasters, magic mug, couple mugs, tumbler, engraved frame, T-shirt, business card)
//   are pixel-identical to the code before #323 (read from git at BEFORE_COMMIT, or a file at BEFORE_JS; served to the page
//   as /js/preview3d-before.js).
// SHOTS=1 saves a picture of each pilot product (Arabic at 360, English at 1366) in SHOT_DIR (or the temp folder).
// Run: PREVIEW_LOCK=off node --test test/e2e/preview3d-realsize.e2e.js
const fs = require('fs');
const os = require('os');
const path = require('path');
const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('child_process');
const { loadPlaywright, startServer, newContext, openEditor } = require('./helpers');

// The 3D code just before #323: the last commit that changed public/js/preview3d.js before it (on the live branch, 5 Dec 2026).
// A later change to the products listed in UNCHANGED must move this commit on, in the same change, with its reason.
const BEFORE_COMMIT = '1f5bd4d4658282dccd6f340c5c8556bc262f7c81';
let beforeSrc;
/** The pre-#323 module's source: BEFORE_JS when set, else from git; null when this clone does not hold that commit. */
function beforeSource() {
  if (beforeSrc !== undefined) return beforeSrc;
  try {
    beforeSrc = process.env.BEFORE_JS
      ? fs.readFileSync(process.env.BEFORE_JS)
      : execFileSync('git', ['show', `${BEFORE_COMMIT}:public/js/preview3d.js`], { cwd: path.join(__dirname, '..', '..'), maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch (e) {
    beforeSrc = null;
  }
  return beforeSrc;
}
const SHOTS = process.env.SHOTS === '1';
const SHOT_DIR = process.env.SHOT_DIR || os.tmpdir();

// The real-size table (cm): [product, size id, w, h, d]. The mat's catalogue print area is 180 x 318 units on a 65.02 cm
// width, so it is 114.87 cm high, not 115: MAT_H allows that 1.3 mm (the catalogue's number, not the model's).
const TABLE = [
  ['poster', '30x40', 30, 40, null], ['poster', '45x60', 45, 60, null],
  ['canvas', '30x45', 30, 45, 4], ['canvas', '40x60', 40, 60, 4], ['canvas', '60x90', 60, 90, 4],
  ['canvaswide', '30x45', 45, 30, 4], ['canvaswide', '40x60', 60, 40, 4], ['canvaswide', '60x90', 90, 60, 4],
  ['calligraphypanel', '40x80', 40, 80, 1.8], ['calligraphypanel', '60x120', 60, 120, 1.8],
  ['prayermat', '65x115', 65, 115, 0.8],
  ['mug', '11oz', 8.3, 9.7, null],
];
const MAT_H = 0.15;
const UNCHANGED = ['mousepad', 'coasters', 'magicmug', 'couplemugs', 'tumbler', 'engrframe', 'tshirt', 'bizcards'];

let srv;
let browser;
test.before(async () => {
  srv = await startServer();
  const { chromium } = loadPlaywright();
  browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

/** A page of the site (its styles and variables), with the module under test and the helper `window.__rs` loaded. */
async function openPage() {
  const ctx = await newContext(browser);
  await ctx.route('**/js/preview3d-before.js', (route) => route.fulfill({ contentType: 'text/javascript', body: beforeSource() }));
  const page = await openEditor(ctx, srv.base, 'poster');
  await page.evaluate(async () => {
    const res = await fetch('/api/products');
    const { products } = await res.json();
    const designFor = (side) => {
      const c = document.createElement('canvas');
      c.width = 1000;
      c.height = 1200;
      const x = c.getContext('2d');
      const a = side.printArea;
      x.fillStyle = '#f5e6d3';
      x.fillRect(a.x * 2, a.y * 2, a.w * 2, a.h * 2);
      x.fillStyle = '#c8553d';
      x.beginPath();
      x.arc((a.x + a.w / 2) * 2, (a.y + a.h * 0.4) * 2, a.w * 0.6, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = '#2d4a3e';
      x.fillRect((a.x + a.w * 0.1) * 2, (a.y + a.h * 0.7) * 2, a.w * 1.5, a.h * 0.3);
      return c;
    };
    // (A flat picture of the product, for the clothing and card builders that draw its photo: a plain shape on a clear ground.)
    const photo = () => {
      const c = document.createElement('canvas');
      c.width = 500;
      c.height = 600;
      const x = c.getContext('2d');
      x.fillStyle = '#e8ecf2';
      x.fillRect(80, 60, 340, 480);
      x.fillStyle = '#9aa7bd';
      x.fillRect(80, 60, 340, 60);
      c.pxPerIn = 20;
      return c;
    };
    const texturesFor = (product, sizeId, withDesign = true) => {
      const out = {};
      const size = product.sizes.find((z) => z.id === sizeId);
      const k = (size && size.printScale) || 1;
      for (const side of product.sides) {
        const a = side.printArea;
        out[side.id] = {
          design: withDesign ? designFor(side) : null, wrap: null, pattern: null, designScale: 2, hasDesign: withDesign,
          rects: { trim: { x: a.x, y: a.y, w: a.w, h: a.h }, u: a.w / (side.printWidthIn * k) },
          real: photo(), plain: { cutout: photo() }, baseImg: photo(), layers: null, gloss: null,
        };
      }
      return out;
    };
    const pngInfo = async (blob) => {
      const img = await window.__t.decode(blob);
      return img;
    };
    window.__rs = {
      products,
      product: (id) => products.find((p) => p.id === id),
      /** Mount (this code, or the code before #323 with before: true) in a fresh sized box; returns the handles. */
      async mountIt({ id, sizeId = null, realSize = null, before = false, width = 360, height = 480, lang = 'en', design = true, spin = false }) {
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
        const box = document.createElement('div');
        box.className = 'pv-3d';
        box.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${height}px;background:#f1f3f7;z-index:99999`;
        document.body.appendChild(box);
        const mod = await import(before ? '/js/preview3d-before.js' : '/js/preview3d.js');
        const product = this.product(id);
        const color = product.colors ? product.colors[0] : { id: 'x', hex: '#ffffff' };
        const api = mod.mount(box, { product, color, textures: texturesFor(product, sizeId, design), spin, viewScale: 1, sizeId, ...(before ? {} : { realSize }) });
        await box.__pod3d.ready;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 200))));
        window.__rs.last = { box, api };
        return true;
      },
      async snap() {
        const blob = await window.__rs.last.api.snapshot();
        const img = await pngInfo(blob);
        return { width: img.width, height: img.height, data: Array.from(img.data) };
      },
      async snapStats() {
        const blob = await window.__rs.last.api.snapshot();
        return { bytes: blob.size, b64: await window.__t.blobToBase64(blob) };
      },
      unmount() {
        const { box, api } = window.__rs.last;
        api.dispose();
        box.remove();
      },
    };
  });
  return { ctx, page };
}

/** The overlay's ink: alpha > 0 pixel count, and whether it has ink in a rectangle (css px). */
const overlayInk = () => {
  const ov = document.querySelector('.pv-3d-lines');
  const x = ov.getContext('2d', { willReadFrequently: true });
  const d = x.getImageData(0, 0, ov.width, ov.height).data;
  let n = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
  return n;
};

test('realBox() of the six pilot products equals the real-size table at every size', { timeout: 300000 }, async () => {
  const { ctx, page } = await openPage();
  try {
    for (const [id, sizeId, w, h, d] of TABLE) {
      await page.evaluate((a) => window.__rs.mountIt({ ...a, realSize: { w: 1, h: 1, lines: false, labels: { w: 'a', h: 'b' } } }), { id, sizeId });
      const box = await page.evaluate(() => window.__rs.last.api.realBox());
      await page.evaluate(() => window.__rs.unmount());
      assert.ok(box, `${id} ${sizeId}: realBox() answers`);
      const tolH = id === 'prayermat' ? MAT_H : 0.1;
      assert.ok(Math.abs(box.w - w) < 0.1, `${id} ${sizeId}: width ${box.w} vs ${w}`);
      assert.ok(Math.abs(box.h - h) < tolH, `${id} ${sizeId}: height ${box.h} vs ${h}`);
      if (d != null) assert.ok(Math.abs(box.d - d) < 0.1, `${id} ${sizeId}: depth ${box.d} vs ${d}`);
      console.log(`  ${id} ${sizeId}: ${box.w} x ${box.h} x ${box.d} cm (outer ${box.outer.w} x ${box.outer.h} x ${box.outer.d})`);
    }
  } finally {
    await ctx.close();
  }
});

test('the poster is built at its chosen size, with a 2 cm band; without realSize it is as before', { timeout: 120000 }, async () => {
  const { ctx, page } = await openPage();
  try {
    const dims = {};
    for (const sizeId of ['30x40', '45x60']) {
      await page.evaluate((a) => window.__rs.mountIt({ ...a, realSize: { w: 1, h: 1, lines: false, labels: { w: 'a', h: 'b' } } }), { id: 'poster', sizeId });
      dims[sizeId] = await page.evaluate(() => {
        const box = window.__rs.last.box;
        const { scene, camera, controls } = box.__pod3d;
        let paper = null;
        scene.traverse((o) => { if (o.isMesh && o.geometry.type === 'PlaneGeometry' && o.material.map && o.material.map.image.width === 1400) paper = o; });
        const rb = window.__rs.last.api.realBox();
        return { paperCm: [paper.geometry.parameters.width * 2.54, paper.geometry.parameters.height * 2.54], outer: rb.outer, dist: camera.position.distanceTo(controls.target) };
      });
      await page.evaluate(() => window.__rs.unmount());
    }
    const a = dims['30x40'];
    const b = dims['45x60'];
    assert.ok(Math.abs(a.paperCm[0] - 30) < 0.1 && Math.abs(a.paperCm[1] - 40) < 0.1, `30x40 picture ${a.paperCm}`);
    assert.ok(Math.abs(b.paperCm[0] - 45) < 0.1 && Math.abs(b.paperCm[1] - 60) < 0.1, `45x60 picture ${b.paperCm}`);
    // The frame band: outer box = picture + 2 x 2 cm (0.79 in = 2.007 cm), depth 1.1 in.
    for (const [r, w, h] of [[a, 30, 40], [b, 45, 60]]) {
      assert.ok(Math.abs(r.outer.w - (w + 4.01)) < 0.15 && Math.abs(r.outer.h - (h + 4.01)) < 0.15, `outer ${JSON.stringify(r.outer)}`);
      assert.ok(Math.abs(r.outer.d - 2.79) < 0.05, `depth ${r.outer.d}`);
    }
    // The two sizes really differ in the view (the camera fits the piece, so the distance follows the size).
    assert.ok(a.dist < b.dist * 0.8, `camera distance ${a.dist} vs ${b.dist}`);
    console.log(`  poster 30x40 camera ${a.dist.toFixed(1)} in, 45x60 ${b.dist.toFixed(1)} in; outer ${JSON.stringify(a.outer)} / ${JSON.stringify(b.outer)}`);

    // Without realSize: the biggest picture, today's 5% band, no overlay, no extra canvas.
    await page.evaluate(() => window.__rs.mountIt({ id: 'poster', sizeId: '30x40' }));
    const plain = await page.evaluate(() => ({ canvases: window.__rs.last.box.querySelectorAll('canvas').length, outer: window.__rs.last.api.realBox().outer }));
    await page.evaluate(() => window.__rs.unmount());
    assert.strictEqual(plain.canvases, 1, 'no overlay without realSize');
    assert.ok(Math.abs(plain.outer.w - (45 + 2 * 0.885 * 2.54)) < 0.3, `today's poster ${JSON.stringify(plain.outer)}`);
  } finally {
    await ctx.close();
  }
});

for (const lang of ['en', 'ar']) {
  test(`size lines (${lang}): drawn over the model, follow it, hide with setLines(false), are in the snapshot, height line on the ${lang === 'ar' ? 'left' : 'right'}`, { timeout: 180000 }, async () => {
    const { ctx, page } = await openPage();
    try {
      const labels = lang === 'ar' ? { w: '٤٥ سم', h: '٦٠ سم' } : { w: '45 cm', h: '60 cm' };
      await page.evaluate((a) => window.__rs.mountIt(a), { id: 'poster', sizeId: '45x60', lang, realSize: { w: 45, h: 60, lines: true, labels } });
      const first = await page.evaluate(() => {
        const st = window.__rs.last.box.__pod3d.lineState;
        const L = st.layout;
        const ov = document.querySelector('.pv-3d-lines');
        const gl = window.__rs.last.box.querySelector('canvas:not(.pv-3d-lines)');
        return { shown: st.shown, layout: JSON.parse(JSON.stringify(L)), ovW: ov.width, ovH: ov.height, glW: gl.width, glH: gl.height, css: getComputedStyle(ov).pointerEvents };
      });
      assert.ok(first.shown, 'lines show');
      assert.strictEqual(first.css, 'none');
      assert.strictEqual(first.ovW, first.glW);
      assert.strictEqual(first.ovH, first.glH);
      const faceX = first.layout.face.map((p) => p.x);
      const hx = first.layout.height.pill.x + first.layout.height.pill.w / 2;
      if (lang === 'ar') assert.ok(hx < Math.min(...faceX), `height label left of the picture: ${hx} vs ${Math.min(...faceX)}`);
      else assert.ok(hx > Math.max(...faceX), `height label right of the picture: ${hx} vs ${Math.max(...faceX)}`);
      const wy = first.layout.width.pill.y + first.layout.width.pill.h / 2;
      assert.ok(wy > Math.max(...first.layout.face.map((p) => p.y)) - 1, 'width label under the bottom edge');
      // Ink on the lines: alpha at points along each line; none far from them.
      const probes = await page.evaluate(() => {
        const L = window.__rs.last.box.__pod3d.lineState.layout;
        const ov = document.querySelector('.pv-3d-lines');
        const x = ov.getContext('2d', { willReadFrequently: true });
        const k = ov.width / window.__rs.last.box.clientWidth;
        const at = (px, py) => x.getImageData(Math.round(px * k), Math.round(py * k), 1, 1).data[3];
        const along = (d, t) => at(d.A.x + (d.B.x - d.A.x) * t, d.A.y + (d.B.y - d.A.y) * t);
        const mid = { x: (L.face[0].x + L.face[2].x) / 2, y: (L.face[0].y + L.face[2].y) / 2 };
        return { w: [0.1, 0.9].map((t) => along(L.width, t)), h: [0.1, 0.9].map((t) => along(L.height, t)), middle: at(mid.x, mid.y), ink: 0 };
      });
      assert.ok(probes.w.every((a) => a > 200) && probes.h.every((a) => a > 200), `ink on the lines ${JSON.stringify(probes)}`);
      assert.strictEqual(probes.middle, 0, 'the overlay leaves the middle of the picture alone');
      const inkOn = await page.evaluate(overlayInk);
      assert.ok(inkOn > 500, `overlay ink ${inkOn}`);
      // Follows the model: after the camera turns the lines moved with the face.
      const moved = await page.evaluate(async () => {
        const { camera, controls } = window.__rs.last.box.__pod3d;
        const before = JSON.stringify(window.__rs.last.box.__pod3d.lineState.layout.face);
        const off = camera.position.clone().sub(controls.target);
        const a = 0.5;
        camera.position.set(controls.target.x + off.x * Math.cos(a) + off.z * Math.sin(a), camera.position.y, controls.target.z - off.x * Math.sin(a) + off.z * Math.cos(a));
        controls.update();
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        return { before, after: JSON.stringify(window.__rs.last.box.__pod3d.lineState.layout.face) };
      });
      assert.notStrictEqual(moved.before, moved.after, 'face corners follow the turn');
      // The snapshot has the lines; hidden, it has not.
      const withLines = await page.evaluate(() => window.__rs.snap());
      await page.evaluate(() => window.__rs.last.api.setLines(false));
      assert.strictEqual(await page.evaluate(overlayInk), 0, 'setLines(false) clears the overlay at once');
      assert.strictEqual(await page.evaluate(() => window.__rs.last.box.__pod3d.lineState.shown), false);
      const without = await page.evaluate(() => window.__rs.snap());
      let diff = 0;
      for (let i = 0; i < withLines.data.length; i += 4) if (withLines.data[i] !== without.data[i] || withLines.data[i + 1] !== without.data[i + 1] || withLines.data[i + 2] !== without.data[i + 2]) diff++;
      assert.ok(diff > 500, `snapshot with lines differs from without in ${diff} pixels`);
      await page.evaluate(() => window.__rs.last.api.setLines(true));
      assert.ok(await page.evaluate(overlayInk) > 500, 'setLines(true) shows them again');
      assert.deepStrictEqual(page.errors, [], 'no page errors');
      console.log(`  ${lang}: snapshot differs in ${diff} px; overlay ink ${inkOn}`);
    } finally {
      await ctx.close();
    }
  });
}

test('lines: hidden while loading, and with `lines: false` or no realSize nothing is drawn', { timeout: 120000 }, async () => {
  const { ctx, page } = await openPage();
  try {
    await page.evaluate(() => window.__rs.mountIt({ id: 'calligraphypanel', sizeId: '40x80', design: false, realSize: { w: 40, h: 80, lines: false, labels: { w: '40 cm', h: '80 cm' } } }));
    assert.strictEqual(await page.evaluate(overlayInk), 0, 'lines: false draws nothing');
    await page.evaluate(() => window.__rs.last.api.setLines(true));
    assert.ok(await page.evaluate(overlayInk) > 300, 'panel: the lines show once on');
    await page.evaluate(() => window.__rs.unmount());
    // Loading: the laser piece comes later; before ready resolves the painter has no object and draws nothing.
    const early = await page.evaluate(async () => {
      document.documentElement.dir = 'ltr';
      const box = document.createElement('div');
      box.className = 'pv-3d';
      box.style.cssText = 'position:fixed;left:0;top:0;width:360px;height:480px;z-index:99999';
      document.body.appendChild(box);
      const mod = await import('/js/preview3d.js');
      const product = window.__rs.product('calligraphypanel');
      const a = product.sides[0].printArea;
      const design = document.createElement('canvas');
      design.width = 1000;
      design.height = 1200;
      const dx = design.getContext('2d');
      dx.fillStyle = '#000';
      dx.font = '120px sans-serif';
      dx.fillText('Allah', a.x * 2 + 20, a.y * 2 + 300);
      const tex = { front: { design, designScale: 2, hasDesign: true, rects: { trim: a, u: a.w / product.sides[0].printWidthIn } } };
      const api = mod.mount(box, { product, color: product.colors[0], textures: tex, spin: false, sizeId: '40x80', realSize: { w: 40, h: 80, lines: true, labels: { w: '40 cm', h: '80 cm' } } });
      const loadingBox = api.realBox();
      const ink0 = (() => { const ov = box.querySelector('.pv-3d-lines'); return ov.getContext('2d').getImageData(0, 0, ov.width, ov.height).data.some((v, i) => i % 4 === 3 && v > 0); })();
      await box.__pod3d.ready;
      await new Promise((r) => setTimeout(r, 400));
      const after = api.realBox();
      const ink1 = box.__pod3d.lineState.shown;
      api.dispose();
      box.remove();
      return { loadingBox, ink0, after, ink1 };
    });
    assert.strictEqual(early.loadingBox, null, 'realBox() is null while loading');
    assert.strictEqual(early.ink0, false, 'nothing drawn while loading');
    assert.ok(early.after && Math.abs(early.after.w - 40) < 0.1, 'loaded');
    assert.ok(early.ink1, 'shown once loaded');
  } finally {
    await ctx.close();
  }
});

test('lines on a browser without canvas roundRect: the pills are drawn from arcs, with no page errors', { timeout: 120000 }, async () => {
  const { ctx, page } = await openPage();
  try {
    const real = { w: 40, h: 80, lines: true, labels: { w: '40 cm', h: '80 cm' } };
    await page.evaluate((realSize) => window.__rs.mountIt({ id: 'calligraphypanel', sizeId: '40x80', design: false, realSize }), real);
    const withIt = await page.evaluate(overlayInk);
    await page.evaluate(() => window.__rs.unmount());
    await page.evaluate(() => { delete CanvasRenderingContext2D.prototype.roundRect; });
    assert.strictEqual(await page.evaluate(() => typeof CanvasRenderingContext2D.prototype.roundRect), 'undefined');
    await page.evaluate((realSize) => window.__rs.mountIt({ id: 'calligraphypanel', sizeId: '40x80', design: false, realSize }), real);
    const without = await page.evaluate(overlayInk);
    assert.strictEqual(await page.evaluate(() => window.__rs.last.box.__pod3d.lineState.shown), true);
    assert.ok(Math.abs(without - withIt) / withIt < 0.05, `the same ink either way (${without} vs ${withIt} pixels)`);
    assert.deepStrictEqual(page.errors, [], 'no page errors');
  } finally {
    await ctx.close();
  }
});

test('mug 325 ml: width across the body and height of the body, on the silhouette', { timeout: 120000 }, async () => {
  const { ctx, page } = await openPage();
  try {
    await page.evaluate(() => window.__rs.mountIt({ id: 'mug', sizeId: '15oz', realSize: { w: 8.3, h: 9.7, lines: true, labels: { w: '8.3 cm', h: '9.7 cm' } } }));
    const r = await page.evaluate(() => ({ box: window.__rs.last.api.realBox(), shown: window.__rs.last.box.__pod3d.lineState.shown, ink: 0 }));
    assert.ok(r.shown);
    assert.ok(Math.abs(r.box.w - 8.3) < 0.1 && Math.abs(r.box.h - 9.7) < 0.1, JSON.stringify(r.box));
    // The 440 ml shows the same model (it is not measured): same box.
    await page.evaluate(() => window.__rs.unmount());
    await page.evaluate(() => window.__rs.mountIt({ id: 'mug', sizeId: '11oz', realSize: { w: 8.3, h: 9.7, lines: true, labels: { w: '8.3 cm', h: '9.7 cm' } } }));
    const r2 = await page.evaluate(() => window.__rs.last.api.realBox());
    assert.deepStrictEqual(r2, r.box);
  } finally {
    await ctx.close();
  }
});

for (const id of UNCHANGED) {
  // (A shallow clone without that commit cannot compare: the test says so and is skipped; set BEFORE_JS or fetch more history.)
  const why = beforeSource() ? false : `the pre-#323 copy (commit ${BEFORE_COMMIT.slice(0, 8)}) is not in this clone`;
  test(`unchanged product ${id}: identical to the code before #323 (no realSize, spin off)`, { timeout: 120000, skip: why }, async () => {
    const { ctx, page } = await openPage();
    try {
      await page.evaluate((a) => window.__rs.mountIt({ ...a, before: true }), { id });
      const before = await page.evaluate(() => window.__rs.snap());
      await page.evaluate(() => window.__rs.unmount());
      await page.evaluate((a) => window.__rs.mountIt({ ...a }), { id });
      const after = await page.evaluate(() => window.__rs.snap());
      const hasCanvases = await page.evaluate(() => window.__rs.last.box.querySelectorAll('canvas').length);
      await page.evaluate(() => window.__rs.unmount());
      assert.strictEqual(hasCanvases, 1);
      assert.strictEqual(before.width, after.width);
      let diff = 0;
      let max = 0;
      let drawn = 0;
      for (let i = 0; i < before.data.length; i += 4) {
        if (before.data[i + 3]) drawn++;
        const m = Math.max(Math.abs(before.data[i] - after.data[i]), Math.abs(before.data[i + 1] - after.data[i + 1]), Math.abs(before.data[i + 2] - after.data[i + 2]), Math.abs(before.data[i + 3] - after.data[i + 3]));
        if (m) { diff++; if (m > max) max = m; }
      }
      console.log(`  ${id}: ${drawn} drawn px, ${diff} differing px, max channel diff ${max}`);
      assert.ok(drawn > 5000, `${id} is drawn`);
      assert.strictEqual(diff, 0, `${id}: ${diff} pixels differ (max ${max})`);
    } finally {
      await ctx.close();
    }
  });
}

if (SHOTS) {
  test('pictures of the six pilot products (Arabic at 360, English at 1366, lines on)', { timeout: 300000 }, async () => {
    fs.mkdirSync(SHOT_DIR, { recursive: true });
    const { ctx, page } = await openPage();
    try {
      const items = [['poster', '45x60', 45, 60], ['canvas', '40x60', 40, 60], ['canvaswide', '40x60', 60, 40], ['calligraphypanel', '40x80', 40, 80], ['prayermat', '65x115', 65, 115], ['mug', '11oz', 8.3, 9.7]];
      const digits = (s, ar) => (ar ? String(s).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]).replace('.', '٫') : String(s));
      for (const [lang, width, height] of [['ar', 360, 440], ['en', 1366, 680]]) {
        await page.setViewportSize({ width, height: height + 40 });
        for (const [id, sizeId, w, h] of items) {
          const ar = lang === 'ar';
          const labels = { w: ar ? `${digits(w, true)} سم` : `${w} cm`, h: ar ? `${digits(h, true)} سم` : `${h} cm` };
          await page.evaluate((a) => window.__rs.mountIt(a), { id, sizeId, lang, width, height, realSize: { w, h, lines: true, labels } });
          await page.waitForTimeout(300);
          await page.screenshot({ path: path.join(SHOT_DIR, `p3d-${id}-${lang}-${width}.png`), clip: { x: 0, y: 0, width, height } });
          await page.evaluate(() => window.__rs.unmount());
        }
      }
    } finally {
      await ctx.close();
    }
  });
}
