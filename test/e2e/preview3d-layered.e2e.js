'use strict';

/**
 * Step 4 of the multi-layer wall art plan (docs/multilayer-plan.md, section 5): the 3D preview of a layered product
 * (public/js/preview3d.js buildLayered). No editor: a plain page served by the test server imports preview3d.js, the
 * layer canvases are drawn by hand, and mount() gets the fixture product (plain data) and the chosen options.
 * Checked through container.__pod3d.scene: one extruded sheet per layer at rising heights in the option's colour, the
 * frame only when chosen, empty layers skipped, a failing trace turning one layer flat, the limits of the plan's
 * performance budget (10 traced outlines, 12,000 points, trace grid and shadow textures on phones), a set of three
 * panels side by side, and the old single cut-out when no layers arrive.
 * Set PREVIEW3D_SHOTS to a folder to keep a picture of each 3D view (layered-<case>.png).
 *
 * Run:  node --test test/e2e/preview3d-layered.e2e.js
 */
const fs = require('fs');
const path = require('path');
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, newContext } = require('./helpers');
const fx = require('../fixtures/layered-product');

const SHOTS = process.env.PREVIEW3D_SHOTS || '';
const PAGE = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  + '<script type="importmap">{ "imports": { "three": "/vendor/three/three.module.min.js" } }</script>'
  + '<style>canvas{width:100%;height:100%;display:block}</style></head>'
  + '<body style="margin:0;background:#eef0f2"><div id="c" style="width:100%;max-width:560px;height:520px"></div></body></html>';

let srv;
let browser;
let devices;

test.before(async () => {
  srv = await startServer();
  const pw = loadPlaywright();
  devices = pw.devices;
  browser = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

/**
 * Runs in the page: draws the layer canvases from `arg.art` ({ layerId: 'hill:0.4' | 'band' | 'circles' | 'checker' |
 * 'empty' }, a layer left out has no canvas), mounts the 3D view and returns a plain summary of the scene.
 */
async function inPage(arg) {
  const { product, colorId, options, sizeId, scale, art, trim, long, throwOn, noLayers } = arg;
  const mod = await import('/js/preview3d.js');
  // The tracer is loaded here so it can be watched: every call is recorded, and one can be made to fail.
  await new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '/js/trace.js';
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
  const calls = [];
  const real = window.POD_TRACE.trace;
  window.POD_TRACE.trace = (alpha, w, h, o) => {
    calls.push({ w, h, simplify: o && o.simplify });
    if (throwOn && calls.length === throwOn) throw new Error('trace failed (test)');
    return real(alpha, w, h, o);
  };
  const side = product.sides[0];
  const u = trim.w / (side.printWidthIn * scale);
  const sc = long / Math.max(trim.w, trim.h);
  const cw = Math.round(trim.w * sc);
  const ch = Math.round(trim.h * sc);
  const layers = {};
  for (const [id, spec] of Object.entries(art)) {
    const cv = document.createElement('canvas');
    cv.width = cw;
    cv.height = ch;
    const x = cv.getContext('2d');
    x.fillStyle = '#123456'; // any colour: only the alpha counts
    const [kind, arg1] = spec.split(':');
    if (kind === 'hill') {
      // A hill rising from the bottom edge: touches the bottom and both sides, so it is one piece with the rim.
      x.beginPath();
      x.moveTo(0, ch);
      x.lineTo(0, ch * (+arg1 + 0.1));
      x.quadraticCurveTo(cw * 0.5, ch * (+arg1 - 0.15), cw, ch * (+arg1 + 0.05));
      x.lineTo(cw, ch);
      x.closePath();
      x.fill();
    } else if (kind === 'band') {
      x.fillRect(0, ch * 0.82, cw, ch * 0.07);
    } else if (kind === 'circles') {
      // One disc in the middle of each third of the width (a set of three panels).
      for (let i = 0; i < 3; i++) {
        x.beginPath();
        x.arc(cw * (0.15 + 0.35 * i), ch / 2, cw * 0.09, 0, Math.PI * 2);
        x.fill();
      }
    } else if (kind === 'checker') {
      // Hundreds of tiny pieces: far more outline points than a layer may have.
      const n = 6;
      for (let yy = 0; yy < ch; yy += n) for (let xx = 0; xx < cw; xx += n) if (((xx / n) + (yy / n)) % 2 === 0) x.fillRect(xx, yy, n, n);
    } // 'empty': nothing drawn
    layers[id] = cv;
  }
  const design = document.createElement('canvas');
  design.width = 1000;
  design.height = 1200;
  const textures = { [side.id]: { design, designScale: 2, hasDesign: true, layers: noLayers ? null : layers, rects: { trim: { x: 0, y: 0, w: trim.w, h: trim.h }, bleed: { x: 0, y: 0, w: trim.w, h: trim.h }, u } } };
  const color = product.colors.find((c) => c.id === colorId);
  const box = document.getElementById('c');
  const t0 = performance.now();
  const three = mod.mount(box, { product, color, textures, spin: false, options, sizeId });
  if (!three) return { noGl: true };
  await box.__pod3d.ready;
  const ms = performance.now() - t0;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 300))));
  const scene = box.__pod3d.scene;
  const panels = [];
  scene.traverse((o) => {
    if (o.userData && o.userData.kind === 'panel') panels[o.userData.panel] = o;
  });
  const hexOf = (mm) => {
    const m0 = Array.isArray(mm) ? mm[0] : mm;
    return m0 && m0.color ? m0.color.getHexString() : null;
  };
  const describe = (o) => {
    o.geometry.computeBoundingBox();
    const bb = o.geometry.boundingBox;
    return {
      layer: o.userData.layer, kind: o.userData.kind, layerKind: o.userData.layerKind || null, hex: o.userData.hex, look: o.userData.look,
      z: o.position.z, depth: bb.max.z - bb.min.z, width: bb.max.x - bb.min.x, plane: o.geometry.type === 'PlaneGeometry',
      colour: hexOf(o.material), texture: o.material && o.material.map && o.material.map.image ? o.material.map.image.width : 0,
    };
  };
  const out = panels.map((pg) => {
    const meshes = [];
    pg.traverse((o) => { if (o.isMesh) meshes.push(describe(o)); });
    return { x: pg.position.x, meshes };
  });
  return { ms, panels: out, calls, meshCount: (() => { let n = 0; scene.traverse((o) => { if (o.isMesh) n++; }); return n; })() };
}

/** Everything of one layer in one panel, in order. */
const of = (panel, layer, kind) => panel.meshes.filter((m) => m.layer === layer && (!kind || m.kind === kind));

async function shoot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.locator('#c').screenshot({ path: path.join(SHOTS, `layered-${name}.png`) });
}

const SCENE_TRIM = { w: 320, h: 480 };
const SET_TRIM = { w: 400, h: 240 };
const NIGHT = { l2: 'navy', l3: 'sand', l4: 'teal', l5: 'white', frame: 'none' };
const HILLS = { l2: 'hill:0.35', l3: 'hill:0.5', l4: 'hill:0.65', l5: 'band' };

const optionHex = (product, optId, choiceId) => product.options.find((o) => o.id === optId).choices.find((c) => c.id === choiceId).hex;

/** The same checks on the desktop and with the phone profile. */
for (const profile of ['desktop', 'Pixel 7']) {
  const phone = profile !== 'desktop';
  const tag = phone ? 'pixel7' : 'desktop';

  /** A page of the test server with the 3D view's plumbing, then `inPage(arg)`. */
  async function run(name, arg) {
    const ctx = phone ? await browser.newContext({ ...devices['Pixel 7'] }) : await newContext(browser);
    try {
      await ctx.route(`${srv.base}/__layered`, (route) => route.fulfill({ contentType: 'text/html', body: PAGE }));
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`${srv.base}/__layered`, { waitUntil: 'load' });
      const res = await page.evaluate(inPage, { scale: 1, long: 900, sizeId: null, throwOn: 0, noLayers: false, trim: SCENE_TRIM, ...arg });
      assert.ok(!res.noGl, `${name}: WebGL is there`);
      await shoot(page, `${name}-${tag}`);
      assert.deepStrictEqual(errors, [], `${name}: no page errors`);
      // (The deliberately heavy cases are exempt: they trace a pathological layer twice.)
      if (!arg.heavy) assert.ok(res.ms < 3000, `${name}: built in ${Math.round(res.ms)} ms (under 3 s)`);
      return res;
    } finally {
      await ctx.close();
    }
  }

  test(`layered 3D (${profile}): one extruded sheet per layer, rising, in the chosen colours; the frame only when chosen`, { timeout: 120000 }, async () => {
    const product = fx.layeredProduct();
    const res = await run('scene-frame', { product, colorId: 'white', options: { ...NIGHT, frame: 'natural' }, sizeId: '40x60', art: HILLS });
    assert.strictEqual(res.panels.length, 1);
    const [p] = res.panels;
    // The back board and the four cut layers, each a sheet; heights rise strictly with the layer order.
    const order = ['l1', 'l2', 'l3', 'l4', 'l5'];
    const sheets = order.map((id) => of(p, id, 'sheet'));
    sheets.forEach((s, i) => assert.strictEqual(s.length, 1, `${order[i]}: one sheet`));
    const z = sheets.map((s) => s[0].z);
    for (let i = 1; i < z.length; i++) assert.ok(z[i] > z[i - 1], `${order[i]} sits above ${order[i - 1]} (${z[i]} > ${z[i - 1]})`);
    // Each sheet is as thick as its material (3 mm; the back board 3 mm at the small size).
    for (const s of sheets) assert.ok(Math.abs(s[0].depth * 25.4 - 3) < 0.05, `${s[0].layer}: 3 mm thick (${(s[0].depth * 25.4).toFixed(2)})`);
    // Colours: the back board is the product colour, each cut layer its option's.
    assert.strictEqual(sheets[0][0].hex, product.colors.find((c) => c.id === 'white').hex);
    assert.strictEqual(sheets[0][0].layerKind, 'backing');
    for (const id of ['l2', 'l3', 'l4', 'l5']) {
      const s = of(p, id, 'sheet')[0];
      const hex = optionHex(product, id, NIGHT[id]);
      assert.strictEqual(s.hex, hex, `${id}: ${NIGHT[id]}`);
      assert.strictEqual(s.layerKind, 'cut');
      const light = parseInt(hex.slice(1, 3), 16) > 0xd0;
      if (!light) assert.strictEqual(s.colour, hex.slice(1), `${id}: the face is painted ${hex}`);
    }
    // A soft shadow decal under every cut layer, as small as the budget says, just above the level below it.
    for (const id of ['l2', 'l3', 'l4', 'l5']) {
      const sh = of(p, id, 'shadow');
      assert.strictEqual(sh.length, 1, `${id}: a shadow decal`);
      const sheet = of(p, id, 'sheet')[0];
      assert.ok(Math.abs(sh[0].z - (sheet.z - sheet.depth / 2 + 0.003)) < 1e-6, `${id}: the decal lies 0.003 in over the level below`);
      assert.ok(sh[0].texture <= (phone ? 256 : 512), `${id}: decal texture ${sh[0].texture}px`);
    }
    // The frame: four bars in the chosen wood, round the panel, deeper than the stack.
    const frame = p.meshes.filter((m) => m.kind === 'frame');
    assert.strictEqual(frame.length, 4, 'four frame bars');
    assert.ok(frame.every((f) => f.hex === optionHex(product, 'frame', 'natural')));
    // The traces: at most the budget's grid, one after another.
    assert.strictEqual(res.calls.length, 4);
    const grid = phone ? 420 : 600;
    for (const c of res.calls) assert.ok(Math.max(c.w, c.h) <= grid, `trace grid ${c.w} x ${c.h} within ${grid}`);
    assert.ok(Math.max(...res.calls.map((c) => Math.max(c.w, c.h))) >= grid - 1, 'the grid is used in full');
  });

  test(`layered 3D (${profile}): no frame without the option; a mirror layer is thinner; the bigger size has the thicker board`, { timeout: 120000 }, async () => {
    const product = fx.layeredProduct();
    const res = await run('scene-noframe', { product, colorId: 'navy', options: { ...NIGHT, l5: 'gold', l3: 'walnut' }, sizeId: '40x60', art: HILLS });
    const [p] = res.panels;
    assert.strictEqual(p.meshes.filter((m) => m.kind === 'frame').length, 0, 'no frame bars with frame: none');
    const l5 = of(p, 'l5', 'sheet')[0];
    const l4 = of(p, 'l4', 'sheet')[0];
    assert.ok(Math.abs(l5.depth * 25.4 - 2) < 0.05, `the gold mirror layer is 2 mm (${(l5.depth * 25.4).toFixed(2)})`);
    assert.ok(l5.depth < l4.depth, 'thinner than a 3 mm layer');
    assert.strictEqual(l5.look, 'mirror');
    assert.strictEqual(of(p, 'l3', 'sheet')[0].look, 'wood');
    assert.ok(of(p, 'l5', 'sheet')[0].z > of(p, 'l4', 'sheet')[0].z);
    // No frame option at all counts as no frame too.
    const none = await run('scene-nooption', { product, colorId: 'black', options: { l2: 'white', l3: 'sand', l4: 'teal', l5: 'black' }, art: HILLS });
    assert.strictEqual(none.panels[0].meshes.filter((m) => m.kind === 'frame').length, 0);
    // The big size, found from its print scale when the size id is not given: a 5 mm back board.
    const big = await run('scene-big', { product, colorId: 'white', options: NIGHT, scale: 1.5, art: HILLS });
    const board = of(big.panels[0], 'l1', 'sheet')[0];
    assert.ok(Math.abs(board.depth * 25.4 - 5) < 0.05, `5 mm back board at 60 x 90 (${(board.depth * 25.4).toFixed(2)})`);
    assert.ok(Math.abs(of(big.panels[0], 'l2', 'sheet')[0].depth * 25.4 - 3) < 0.05, 'cut layers stay 3 mm');
    const small = await run('scene-small-guess', { product, colorId: 'white', options: NIGHT, art: HILLS });
    assert.ok(Math.abs(of(small.panels[0], 'l1', 'sheet')[0].depth * 25.4 - 3) < 0.05, '3 mm back board at 40 x 60');
  });

  test(`layered 3D (${profile}): a layer with no canvas or an empty canvas is skipped, the others still build`, { timeout: 120000 }, async () => {
    const product = fx.layeredProduct();
    // l3 has no canvas, l4 an empty one.
    const res = await run('skipped', { product, colorId: 'white', options: NIGHT, art: { l2: 'hill:0.35', l4: 'empty', l5: 'band' } });
    const [p] = res.panels;
    assert.strictEqual(of(p, 'l3').length, 0, 'l3 (no canvas): nothing built');
    assert.strictEqual(of(p, 'l4').length, 0, 'l4 (empty canvas): nothing built');
    for (const id of ['l1', 'l2', 'l5']) assert.strictEqual(of(p, id, 'sheet').length, 1, `${id}: built`);
    assert.strictEqual(res.calls.length, 2, 'only the two real layers were traced');
    // The l5 band is thin, but with its rim it is one piece: an extruded sheet, not a flat plane.
    assert.strictEqual(of(p, 'l5', 'flat').length, 0);
    // Nothing drawn at all: the back board alone.
    const bare = await run('bare', { product, colorId: 'white', options: NIGHT, art: { l2: 'empty' } });
    assert.deepStrictEqual(bare.panels[0].meshes.map((m) => m.layer), ['l1']);
  });

  test(`layered 3D (${profile}): when a trace fails that layer is a flat plane and the others are still extruded`, { timeout: 120000 }, async () => {
    const product = fx.layeredProduct();
    const res = await run('trace-failed', { product, colorId: 'white', options: NIGHT, art: HILLS, throwOn: 3 }); // the 3rd trace: l4
    const [p] = res.panels;
    const flat = of(p, 'l4', 'flat');
    assert.strictEqual(flat.length, 1, 'l4 is flat');
    assert.ok(flat[0].plane, 'a plane');
    assert.strictEqual(flat[0].hex, optionHex(product, 'l4', 'teal'));
    assert.strictEqual(of(p, 'l4', 'sheet').length, 0, 'l4 has no extruded sheet');
    for (const id of ['l1', 'l2', 'l3', 'l5']) assert.strictEqual(of(p, id, 'sheet').length, 1, `${id}: still extruded`);
    // The flat plane lies at the top of its level, between the layers around it.
    const z3 = of(p, 'l3', 'sheet')[0].z;
    const z5 = of(p, 'l5', 'sheet')[0].z;
    assert.ok(flat[0].z > z3 && flat[0].z < z5, 'in the right place in the stack');
    assert.strictEqual(of(p, 'l4', 'shadow').length, 1, 'it still has its shadow');
  });

  test(`layered 3D (${profile}): a layer with too many outline points is traced again, then drawn flat; at most 10 outlines are traced`, { timeout: 180000 }, async () => {
    const product = fx.layeredProduct();
    const res = await run('too-heavy', { product, colorId: 'white', options: NIGHT, art: { ...HILLS, l3: 'checker' }, heavy: true });
    const [p] = res.panels;
    assert.strictEqual(of(p, 'l3', 'flat').length, 1, 'the heavy layer is flat');
    for (const id of ['l1', 'l2', 'l4', 'l5']) assert.strictEqual(of(p, id, 'sheet').length, 1, `${id}: extruded`);
    assert.ok(res.calls.some((c) => c.simplify === 2), 'traced again with simplify 2');
    assert.strictEqual(res.calls.filter((c) => c.simplify === 2).length, 1, 'only once');

    // 3 panels x 7 cut layers: the first 10 traced outlines are extruded, the rest are flat.
    const set = fx.setProduct();
    set.laser.layers = [set.laser.layers[0]].concat(['l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8'].map((id, i) => ({
      id, kind: 'cut', name: { en: id, ar: id }, from: 'fixed', material: { id: `m${i}`, hex: ['#c4613c', '#2f7f86', '#d9a431', '#9caf88', '#1b2a4a', '#e8b9b0', '#7a5232'][i], look: 'paint', thicknessMm: 3 }, pieces: 'many', accepts: [],
    })));
    const art = {};
    for (const id of ['l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8']) art[id] = 'circles';
    const many = await run('many-layers', { product: set, colorId: 'white', options: { frame: 'none' }, trim: SET_TRIM, art, scale: 1, heavy: true });
    const kinds = many.panels.flatMap((pp) => pp.meshes.filter((m) => m.layerKind === 'cut').map((m) => m.kind));
    assert.strictEqual(kinds.filter((x) => x === 'sheet').length, 10, 'ten extruded outlines');
    assert.strictEqual(kinds.filter((x) => x === 'flat').length, 11, 'the other eleven are flat');
    assert.strictEqual(many.calls.length, 10);
  });

  test(`layered 3D (${profile}): a three-panel set builds three stacks side by side with a gap`, { timeout: 120000 }, async () => {
    const product = fx.setProduct();
    const res = await run('set', { product, colorId: 'navy', options: { l2: 'terracotta', frame: 'black' }, sizeId: '30x60', trim: SET_TRIM, art: { l2: 'circles' } });
    assert.strictEqual(res.panels.length, 3, 'three panels');
    const k = 1; // the small size prints at the standard scale
    const gap = product.model.gapIn * k;
    for (let i = 0; i < 3; i++) {
      const p = res.panels[i];
      assert.strictEqual(of(p, 'l1', 'sheet').length, 1, `panel ${i}: back board`);
      assert.strictEqual(of(p, 'l2', 'sheet').length, 1, `panel ${i}: motif sheet`);
      assert.strictEqual(p.meshes.filter((m) => m.kind === 'frame').length, 4, `panel ${i}: a frame`);
      assert.strictEqual(of(p, 'l2', 'sheet')[0].hex, optionHex(product, 'l2', 'terracotta'));
      assert.ok(of(p, 'l1', 'sheet')[0].width > 0);
    }
    for (let i = 1; i < 3; i++) {
      const before = res.panels[i - 1];
      const p = res.panels[i];
      const between = p.x - before.x - (of(p, 'l1', 'sheet')[0].width + of(before, 'l1', 'sheet')[0].width) / 2;
      assert.ok(between > 0.5, `panel ${i}: a gap of ${between.toFixed(2)} in`);
      assert.ok(Math.abs(between - gap) < 0.01, `the gap is the model's gapIn (${between.toFixed(3)} vs ${gap})`);
    }
    assert.ok(res.panels[0].x < res.panels[1].x && res.panels[1].x < res.panels[2].x, 'left to right');
    // Each panel is 30 cm wide.
    assert.ok(Math.abs(of(res.panels[0], 'l1', 'sheet')[0].width * 2.54 - 30) < 0.1, 'panels are 30 cm wide');
  });

  test(`layered 3D (${profile}): without layer canvases the old single cut-out is shown`, { timeout: 120000 }, async () => {
    const product = fx.layeredProduct();
    const res = await run('no-layers', { product, colorId: 'white', options: NIGHT, art: HILLS, noLayers: true });
    assert.strictEqual(res.panels.length, 0, 'no stacks');
    assert.ok(res.meshCount > 0, 'a plain cut-out blank is drawn');
  });
}
