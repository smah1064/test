'use strict';

// The cap in the 3D preview (owner's report, 30 Nov 2026): on the ready design's page (/design?id=…&product=cap),
// «معاينة حية» → «ثلاثي الأبعاد» showed a thin flat dark sliver standing on edge instead of a cap: the cap was its
// photo on a thin card, so from the side there was nothing to see. It is now a modelled cap
// (public/js/preview3d-cap.js): from the front, the side, the back and three-quarters it is a solid shape, and the
// design is on its front. The same checks run in the editor.
// Set PREVIEW3D_SHOTS to a folder to keep a picture of each view.
const fs = require('fs');
const path = require('path');
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, newContext, openEditor } = require('./helpers');

const SHOTS = process.env.PREVIEW3D_SHOTS || '';
const DESIGN = 'st-gaming-mesh-ha2oum'; // a ready gaming design offered on the cap

/** Open the preview's 3D tab (not turning) and wait until it is drawn. */
async function open3d(page, button) {
  await page.click(button);
  await page.waitForSelector('#pv:not([hidden])');
  await page.evaluate(() => { document.getElementById('pv-spin').checked = false; });
  await page.click('[data-pv-tab="3d"]');
  await page.waitForFunction(() => {
    const el = document.getElementById('pv-3d');
    return el && el.__pod3d && el.querySelector('canvas');
  }, null, { timeout: 30000 });
  await page.evaluate(() => document.getElementById('pv-3d').__pod3d.ready);
  await page.evaluate(() => { document.getElementById('pv-3d').__pod3d.controls.autoRotate = false; });
}

/** The product's size in the scene (inches), and whether the design layer is on it. */
function sceneInfo() {
  const { scene, camera } = document.getElementById('pv-3d').__pod3d;
  scene.updateMatrixWorld(true);
  const V = camera.position.constructor;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let design = false;
  for (const top of scene.children) {
    if (!top.isGroup) continue; // the product (lights and the contact shadow sit in the scene itself)
    top.traverse((o) => {
      if (!o.isMesh) return;
      if (o.name === 'cap-design') design = true;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 3) {
        const p = o.localToWorld(new V(pos.getX(i), pos.getY(i), pos.getZ(i)));
        [p.x, p.y, p.z].forEach((x, k) => { min[k] = Math.min(min[k], x); max[k] = Math.max(max[k], x); });
      }
    });
  }
  return { size: max.map((x, k) => x - min[k]), design };
}

/** Turn the camera to `angle` round the product (0 = in front of the cap's front), draw, and measure what shows. */
function viewAt(angle) {
  const { camera, controls, scene } = document.getElementById('pv-3d').__pod3d;
  const el = document.getElementById('pv-3d');
  // The cap's front faces its own +z, turned with the model: find the product group's turn.
  const group = scene.children.find((o) => o.isGroup);
  const a = angle + (group ? group.rotation.y : 0);
  const d = camera.position.distanceTo(controls.target);
  const y = camera.position.y - controls.target.y;
  const r = Math.sqrt(Math.max(0, d * d - y * y));
  camera.position.set(controls.target.x + Math.sin(a) * r, camera.position.y, controls.target.z + Math.cos(a) * r);
  controls.update();
  // Let the viewer draw a frame (preserveDrawingBuffer is on) and read it back.
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const cv = el.querySelector('canvas');
    const c = document.createElement('canvas');
    c.width = cv.width;
    c.height = cv.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(cv, 0, 0);
    const d2 = ctx.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width;
    let x1 = -1;
    let y0 = c.height;
    let y1 = -1;
    let solid = 0;
    let bright = 0; // saturated colours: the design's neon on the black cap
    for (let yy = 0; yy < c.height; yy++) {
      for (let xx = 0; xx < c.width; xx++) {
        const i = (yy * c.width + xx) * 4;
        if (d2[i + 3] < 200) continue; // the background and the soft contact shadow are see-through
        solid++;
        x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy);
        const mx = Math.max(d2[i], d2[i + 1], d2[i + 2]);
        const mn = Math.min(d2[i], d2[i + 1], d2[i + 2]);
        if (mx > 120 && mx - mn > 90) bright++;
      }
    }
    const w = x1 - x0 + 1;
    const h = y1 - y0 + 1;
    resolve({ w, h, ratio: h > 0 ? w / h : 0, fill: solid / Math.max(1, w * h), area: solid / (c.width * c.height), bright });
  })));
}

async function shoot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.locator('#pv-3d canvas').screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

/** The checks: a solid cap from every side, its design on the front. */
async function checkCap(page, label) {
  const info = await page.evaluate(sceneInfo);
  const [sx, sy, sz] = info.size;
  assert.ok(sx > 5 && sz > 5 && sy > 3, `${label}: the cap has real width, depth and height (${info.size.map((x) => x.toFixed(2))} in)`);
  assert.ok(Math.min(sx, sz) > 0.5 * Math.max(sx, sz), `${label}: not flat (${info.size.map((x) => x.toFixed(2))})`);
  assert.strictEqual(info.design, true, `${label}: the design is laid on the cap`);
  const views = {};
  for (const [name, angle] of [['front', 0], ['three-quarter', Math.PI / 4], ['side', Math.PI / 2], ['back', Math.PI]]) {
    views[name] = await page.evaluate(viewAt, angle);
    await shoot(page, `cap-${label}-${name}`);
    const v = views[name];
    // A sliver on edge was about a tenth as wide as it was tall; the cap is wider than it is tall from every side.
    assert.ok(v.ratio > 0.9, `${label} ${name}: a solid shape, not a sliver (width/height ${v.ratio.toFixed(2)}, ${v.w}×${v.h})`);
    assert.ok(v.area > 0.06, `${label} ${name}: fills the view (${v.area.toFixed(3)})`);
  }
  assert.ok(views.front.bright > 300, `${label}: the design's colours show on the front (${views.front.bright})`);
  assert.ok(views.back.bright < views.front.bright / 5, `${label}: and not on the back (${views.back.bright})`);
}

let srv;
let browser;
test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('3D cap on a ready design\'s page: a cap from every side, the design on its front', { timeout: 120000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${srv.base}/design?id=${DESIGN}&product=cap&color=black`, { waitUntil: 'load' });
    await page.waitForSelector('#dp:not([hidden])', { timeout: 30000 });
    // The design's picture on the cap is drawn first (the preview button waits for it).
    await page.waitForFunction(() => document.getElementById('dp-img').complete && document.getElementById('dp-img').naturalWidth > 0, null, { timeout: 30000 });
    await open3d(page, '#dp-preview');
    await checkCap(page, 'design-page');
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});

test('3D cap in the editor: the same model with the customer\'s design', { timeout: 120000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await openEditor(ctx, srv.base, 'cap', '&color=black');
    // A bright red background over the print area: the customer's design.
    await page.evaluate(() => {
      const ed = window.__editor;
      document.getElementById('fill-area').click();
      const o = ed.canvas.getObjects().find((x) => x.name === 'Background');
      o.set({ fill: '#e3122b' });
      ed.canvas.requestRenderAll();
      ed.canvas.fire('object:modified', { target: o });
    });
    await open3d(page, '#preview-open');
    await checkCap(page, 'editor');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
