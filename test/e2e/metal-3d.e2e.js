'use strict';

/**
 * Metal Calligraphy Wall Art, the 3D view (30 Nov 2026): the cut-out design only, extruded at 1.5 mm, powder-coated,
 * on 4 steel standoffs 20 mm in front of a light wall with a soft shadow (public/js/preview3d.js, model `metalpanel`).
 * The product is hidden until the owner shows it, so the test shows it first (admin API).
 *
 * Run:  node --test test/e2e/metal-3d.e2e.js
 * Screenshots (not committed): tmp-3d-shots/
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadPlaywright, startServer, newContext, openEditor } = require('./helpers');

const SHOTS = path.join(__dirname, '..', '..', 'tmp-3d-shots');
let srv;
let browser;

test.before(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
  const token = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  const res = await fetch(`${srv.base}/api/admin/catalog/metalcalligraphy`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ status: 'live' }) });
  assert.ok(res.ok, 'the product is shown');
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

/** Opens the viewer's 3D tab on the ready design and waits until the model is built and drawn. */
async function open3d(page) {
  await page.click('#preview-open');
  await page.waitForSelector('#pv:not([hidden])');
  await page.evaluate(() => { document.getElementById('pv-spin').checked = false; });
  await page.click('[data-pv-tab="3d"]');
  await page.waitForFunction(() => { const el = document.getElementById('pv-3d'); return el && el.__pod3d && el.querySelector('canvas'); }, null, { timeout: 30000 });
  await page.evaluate(() => document.getElementById('pv-3d').__pod3d.ready);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 500)))));
}

/** The canvas's pixels: how much is drawn at all, and the mean colour of the dark (metal) pixels. */
function look(page) {
  return page.evaluate(() => {
    const cv = document.querySelector('#pv-3d canvas');
    const c = document.createElement('canvas');
    c.width = cv.width; c.height = cv.height;
    const x = c.getContext('2d');
    x.drawImage(cv, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let n = 0; let drawn = 0; let metal = 0; let r = 0; let g = 0; let b = 0; let light = 0;
    for (let i = 0; i < d.length; i += 16) {
      n++;
      if (d[i + 3] < 200) continue;
      drawn++;
      const lum = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
      if (lum > 205) light++;
      if (lum < 160) { metal++; r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    }
    return { drawn: drawn / n, light: light / n, metal: metal / n, rgb: metal ? [r / metal, g / metal, b / metal] : [0, 0, 0], w: cv.width, h: cv.height };
  });
}

/**
 * The editor's frame (docs/metal-calligraphy-plan.md, package B) is not in the editor yet: draw it the way it will be,
 * the frame path from metal-frame.js over the print area, in the finish colour, with its 4 holes (even-odd).
 */
async function addFrame(page, shape) {
  // (With the editor's metal module (docs/patches/metal-editor.patch) the frame follows the shape chosen with the
  // product's «الشكل» chips, as a customer does it; a frame added by hand would be put back to the chosen shape.)
  if (await page.evaluate(() => Boolean(window.POD_METAL_EDITOR))) {
    // (The shape already chosen, round by default: nothing to press; on a phone the chips are in the product sheet.)
    if (await page.evaluate((sh) => ((window.__editor.st.options || {}).shape || 'round') === sh, shape)) {
      await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.name === 'metal:frame'), null, { timeout: 15000 });
      await page.waitForTimeout(800);
      return;
    }
    const before = await page.evaluate(() => { const f = window.__editor.canvas.getObjects().find((o) => o.name === 'metal:frame'); return f ? JSON.stringify(f.path).length : 0; });
    await page.click(`#prod-options [data-opt="shape"][data-choice="${shape}"]`);
    if (shape !== 'round') await page.waitForFunction((b) => { const f = window.__editor.canvas.getObjects().find((o) => o.name === 'metal:frame'); return f && JSON.stringify(f.path).length !== b; }, before, { timeout: 15000 });
    await page.waitForTimeout(800);
    return;
  }
  await page.addScriptTag({ url: '/js/metal-frame.js' });
  await page.evaluate((sh) => {
    const ed = window.__editor;
    const F = window.POD_METAL_FRAME;
    const p = ed.st.product;
    const a = p.sides[0].printArea;
    const { W, H } = F.panelMm(p, ed.st.sizeId);
    const d = F.framePath(sh, W, H, F.spec(p), { s: a.w / W, ox: a.x, oy: a.y });
    const fr = new fabric.Path(d, { fill: '#1f1f22', fillRule: 'evenodd', objectCaching: false, selectable: false, name: 'metal:frame' });
    ed.canvas.add(fr);
    ed.canvas.fire('object:modified', { target: fr });
  }, shape);
  await page.waitForTimeout(500);
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test('metal panel: 3D opens on a ready design, in all three finishes, with no errors', { timeout: 240000 }, async () => {
  const seen = {};
  for (const color of ['black', 'gold', 'bronze']) {
    const ctx = await newContext(browser);
    try {
      const page = await openEditor(ctx, srv.base, 'metalcalligraphy', `&library=metal-family-ar&color=${color}`);
      await page.waitForFunction(() => window.__editor.canvas.getObjects().length > 1, null, { timeout: 30000 });
      assert.strictEqual(await page.evaluate(() => window.__editor.st.colorId), color);
      await addFrame(page, 'arch');
      await open3d(page);
      assert.ok(await page.isVisible('[data-pv-tab="3d"]'), 'the 3D tab is on');
      const l = await look(page);
      seen[color] = l;
      assert.ok(l.drawn > 0.15, `${color}: the canvas is drawn (${JSON.stringify(l)})`);
      assert.ok(l.light > 0.1, `${color}: the wall shows`);
      assert.ok(l.metal > 0.004, `${color}: the metal shows (${JSON.stringify(l)})`);
      // The scene: the panel's meshes, the 4 standoffs and the wall.
      const scene = await page.evaluate(() => {
        const sc = document.getElementById('pv-3d').__pod3d.scene;
        let meshes = 0; let tris = 0;
        sc.traverse((o) => { if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
        return { meshes, tris };
      });
      assert.ok(scene.meshes >= 1 + 4 * 3 + 2, `${color}: panel, standoffs, wall and shadow (${JSON.stringify(scene)})`);
      await page.screenshot({ path: path.join(SHOTS, `metal-3d-${color}.png`) });
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  }
  assert.ok(dist(seen.black.rgb, seen.gold.rgb) > 25, `black and gold differ (${seen.black.rgb} / ${seen.gold.rgb})`);
  assert.ok(dist(seen.gold.rgb, seen.bronze.rgb) > 12, `gold and bronze differ (${seen.gold.rgb} / ${seen.bronze.rgb})`);
  assert.ok(dist(seen.black.rgb, seen.bronze.rgb) > 15, `black and bronze differ (${seen.black.rgb} / ${seen.bronze.rgb})`);
});

test('metal panel: the standoffs sit at the frame holes, whichever shape', { timeout: 180000 }, async () => {
  for (const shape of ['round', 'arch', 'rect']) {
    const ctx = await newContext(browser);
    try {
      const page = await openEditor(ctx, srv.base, 'metalcalligraphy', '&library=metal-family-ar&color=gold');
      await page.waitForFunction(() => window.__editor.canvas.getObjects().length > 1, null, { timeout: 30000 });
      await addFrame(page, shape);
      await open3d(page);
      const standoffs = await page.evaluate(() => {
        const sc = document.getElementById('pv-3d').__pod3d.scene;
        const pts = [];
        sc.traverse((o) => {
          // the caps: the cylinders in front of the panel
          if (o.isMesh && o.geometry.type === 'CylinderGeometry' && Math.abs(o.geometry.parameters.height - 4 / 25.4) < 1e-6) {
            const v = o.parent.position; // (local to the panel: the model is turned a little)
            pts.push([v.x, v.y]);
          }
        });
        return pts;
      });
      assert.strictEqual(standoffs.length, 4, `${shape}: 4 standoffs`);
      const xs = standoffs.map((p) => p[0]);
      assert.ok(Math.max(...xs) - Math.min(...xs) > 1, 'they are spread over the panel');
      // They are where metal-frame.js puts the holes for this shape (inches from the panel's centre).
      const want = await page.evaluate((sh) => {
        const F = window.POD_METAL_FRAME;
        const ed = window.__editor;
        const { W, H } = F.panelMm(ed.st.product, ed.st.sizeId);
        return F.holes(sh, W, H, F.spec(ed.st.product)).map((h) => [(h.x - W / 2) / 25.4, (H / 2 - h.y) / 25.4]);
      }, shape);
      for (const w of want) assert.ok(standoffs.some((p) => Math.hypot(p[0] - w[0], p[1] - w[1]) < 0.02), `${shape}: a standoff at ${w}`);
      await page.screenshot({ path: path.join(SHOTS, `metal-3d-shape-${shape}.png`) });
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  }
});

test('metal panel: the biggest size is built too and the phone renders it', { timeout: 180000 }, async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  try {
    await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'en'); } catch (e) { /* ignore */ } });
    const page = await openEditor(ctx, srv.base, 'metalcalligraphy', '&library=metal-family-ar&color=bronze&size=75x100');
    await page.waitForFunction(() => window.__editor.canvas.getObjects().length > 1, null, { timeout: 30000 });
    assert.strictEqual(await page.evaluate(() => window.__editor.st.sizeId), '75x100');
    await addFrame(page, 'round');
    await open3d(page);
    const l = await look(page);
    assert.ok(l.drawn > 0.15 && l.light > 0.1 && l.metal > 0.004, `phone: drawn (${JSON.stringify(l)})`);
    await page.screenshot({ path: path.join(SHOTS, 'metal-3d-phone.png') });
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
