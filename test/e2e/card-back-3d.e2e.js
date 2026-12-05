'use strict';

/*
 * The 3D preview shows a two-sided card's BACK the right way round (the editor chat's bug fix, 5 Dec 2026; found while checking
 * the raised gloss, #306).
 *
 * The bug: public/js/preview3d.js buildBlock (business cards, ID cards, flyers: every product whose 3D model is a 'block' with a
 * back side) mirrored the back's picture AND turned the back face round; the two together showed the back mirrored (writing
 * backwards, a logo on the left drawn on the right), from 23 Nov 2026 to the fix.
 *
 * What this guards, in Arabic on a phone (360 x 780, touch) and in English on a computer (1366 x 900): a dark square at the TOP
 * LEFT of the front, and another at the top left of the back. Looking straight at each face in 3D, its square is on the
 * viewer's left and at the top (the camera looks at the card's centre, which is the canvas's centre). Before the fix the back's
 * square showed on the right.
 * Run: PREVIEW_LOCK=off node --test test/e2e/card-back-3d.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

/** The editor for a business card, on a phone or a computer, in a language; page errors collected on `page.errors`. */
async function open(browser, srv, { lang, phone }) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?product=bizcards`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  return { ctx, page };
}

/** A dark square at the top left of the side shown (a quarter of the card's width, inside the safe area). */
const squareTopLeft = (page) => page.evaluate(() => {
  const E = window.__editor; const r = E.rects().trim;
  E.canvas.add(new fabric.Rect({ left: r.x + r.w * 0.1, top: r.y + r.h * 0.15, width: r.w * 0.25, height: r.w * 0.25, fill: '#101010', originX: 'left', originY: 'top', name: 'Mark' }));
  E.canvas.discardActiveObject(); E.canvas.requestRenderAll();
});
const sideTab = async (page, id) => { await page.click(`#side-tabs [data-side="${id}"]`); await page.waitForTimeout(400); };

/**
 * Puts the camera straight in front of a face: `az` degrees round the card's centre, at the opening view's height. Set twice
 * with an update after each, so what is left of the damped auto-spin cannot turn it off the angle asked for.
 */
async function lookFrom(page, az) {
  await page.evaluate((az) => {
    const { camera, controls } = document.getElementById('pv-3d').__pod3d;
    const d = camera.position.distanceTo(controls.target); const a = (az * Math.PI) / 180;
    const put = () => camera.position.set(controls.target.x + d * Math.sin(a) * 0.99, controls.target.y + d * 0.14, controls.target.z + d * Math.cos(a) * 0.99);
    controls.enableDamping = false;
    put(); controls.update();
    put(); controls.update();
  }, az);
  await page.waitForTimeout(350);
}

/** Where the dark square is in the 3D picture: its centre as a share of the canvas's width and height, and how many pixels. */
async function darkSpot(page) {
  const url = await page.evaluate(() => document.querySelector('#pv-3d canvas').toDataURL('image/png'));
  const { data, info } = await sharp(Buffer.from(url.split(',')[1], 'base64')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let n = 0; let sx = 0; let sy = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      if (data[i] < 70 && data[i + 1] < 70 && data[i + 2] < 70 && data[i + 3] > 200) { n++; sx += x; sy += y; }
    }
  }
  return { n, x: n ? sx / n / info.width : null, y: n ? sy / n / info.height : null };
}

for (const [lang, phone] of [['ar', true], ['en', false]]) {
  test(`3D: a two-sided card's back reads the right way round, like its front (${lang === 'ar' ? 'Arabic phone 360' : 'English computer 1366'})`, { timeout: 240000 }, async () => {
    const srv = await startServer();
    const browser = await loadPlaywright().chromium.launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await squareTopLeft(page);
      await sideTab(page, 'back');
      await squareTopLeft(page);
      await sideTab(page, 'front');
      await page.evaluate(() => document.getElementById('preview-open').click());
      await page.waitForSelector('#pv:not([hidden])');
      await page.waitForSelector('#pv-body canvas.pv-canvas', { timeout: 60000 });
      await page.click('[data-pv-tab="3d"]');
      await page.waitForFunction(() => { const el = document.getElementById('pv-3d'); return el && el.__pod3d && el.querySelector('canvas'); }, null, { timeout: 60000 });
      await page.evaluate(() => document.getElementById('pv-3d').__pod3d.ready);
      await page.evaluate(() => { const c = document.getElementById('pv-spin'); c.checked = false; c.dispatchEvent(new Event('change')); });
      // The card is turned -0.3 rad (about 17 degrees) in its scene: its front faces -17 degrees, its back 180 - 17.
      const turn = (-0.3 * 180) / Math.PI;
      await lookFrom(page, turn);
      const front = await darkSpot(page);
      await lookFrom(page, 180 + turn);
      const back = await darkSpot(page);
      for (const [name, s] of [['front', front], ['back', back]]) {
        assert.ok(s.n > 200, `${name}: the square is seen (${s.n} dark pixels)`);
        assert.ok(s.x < 0.45, `${name}: the square is on the viewer's left (${s.x && s.x.toFixed(3)} of the width), as on the design`);
        assert.ok(s.y < 0.5, `${name}: the square is at the top (${s.y && s.y.toFixed(3)} of the height)`);
      }
      assert.ok(Math.abs(front.x - back.x) < 0.06, `the back's square is where the front's is, not mirrored: ${front.x.toFixed(3)} and ${back.x.toFixed(3)}`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });
}
