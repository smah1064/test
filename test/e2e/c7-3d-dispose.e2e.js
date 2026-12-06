'use strict';

// Code check (#210), batch 5: closing the 3D preview gives back its GPU memory and its WebGL context
// (three.js docs: the PMREM's render target belongs to the caller; renderer.dispose() keeps the context until
// garbage collection, and browsers keep only about 16 before dropping the oldest).
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, newContext, openEditor } = require('./helpers');

let srv;
let browser;
test.before(async () => {
  srv = await startServer();
  const { chromium } = loadPlaywright();
  browser = await chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

for (const product of ['cap', 'lunchbag']) {
  test(`closing the 3D preview (${product}) frees every texture, the lighting and the WebGL context`, { timeout: 120000 }, async () => {
    const ctx = await newContext(browser);
    try {
      const page = await openEditor(ctx, srv.base, product);
      await page.click('#preview-open');
      await page.waitForSelector('#pv:not([hidden])');
      await page.evaluate(() => { document.getElementById('pv-spin').checked = false; });
      await page.click('[data-pv-tab="3d"]');
      await page.waitForFunction(() => { const el = document.getElementById('pv-3d'); return el && el.__pod3d && el.querySelector('canvas'); }, null, { timeout: 30000 });
      await page.evaluate(() => document.getElementById('pv-3d').__pod3d.ready);
      await page.evaluate(() => {
        const el = document.getElementById('pv-3d');
        const { scene } = el.__pod3d;
        const textures = new Set();
        scene.traverse((o) => {
          const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
          for (const mm of mats) for (const [k, v] of Object.entries(mm)) if (v && v.isTexture) textures.add(`${k}:${v.uuid}`) && v.addEventListener('dispose', () => textures.delete(`${k}:${v.uuid}`));
        });
        window.__c7 = { textures, canvas: el.querySelector('canvas'), env: false, count: textures.size, bumps: [...textures].filter((k) => k.startsWith('bumpMap:')).length };
        // The lighting's render target (three.js fires 'dispose' on it, which frees its texture too).
        const { envRT } = el.__pod3d;
        if (envRT && envRT.texture === scene.environment) envRT.addEventListener('dispose', () => { window.__c7.env = true; });
        const gl = window.__c7.canvas.getContext('webgl2') || window.__c7.canvas.getContext('webgl');
        window.__c7.gl = gl;
      });
      await page.click('#pv-close');
      const after = await page.evaluate(() => ({ left: [...window.__c7.textures], count: window.__c7.count, bumps: window.__c7.bumps, env: window.__c7.env, lost: window.__c7.gl.isContextLost() }));
      assert.ok(after.count > 0, 'the model had textures');
      if (product === 'lunchbag') assert.ok(after.bumps > 0, 'the fabric bag has bump maps');
      assert.deepStrictEqual(after.left, [], 'every texture freed');
      assert.strictEqual(after.env, true, 'the lighting (environment map) freed');
      assert.strictEqual(after.lost, true, 'the WebGL context given back');
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}
