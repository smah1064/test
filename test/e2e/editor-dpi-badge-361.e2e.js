'use strict';

// #361 (the UI/UX account's report, 6 Dec 2026; Management: "Yes and do recommended for all"): on a phone, a selected photo
// at the top of the print area had its green DPI badge drawn on the size label «منطقة الطباعة، … سم», so neither could be
// read. Both are drawn in the editor's after:render handler. The badge now stays above the photo unless that meets the
// label; then it goes inside the photo under its top edge (clear of the corner handle), or under the selection box.
// The cases are the report's own: letterhead, mug and T-shirt, Arabic, 360 x 780 and 360 x 640, a photo about 30% of the
// area wide, 4 units under the top edge, on the right, in the centre and on the left. Plus English at 1366 (the label on the
// left there) and a photo lower down (the badge stays where it always was).
// Run: PREVIEW_LOCK=off node --test test/e2e/editor-dpi-badge-361.e2e.js   (SHOTS=1 SHOT_DIR=… for pictures)
const test = require('node:test');
const assert = require('node:assert');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const SHOTS = process.env.SHOTS === '1';
const SHOT_DIR = process.env.SHOT_DIR || os.tmpdir();

let srv;
let browser;
let PHOTO;
test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
  // The report's photo: a plain 1200 x 480 PNG (big enough to print well, so the badge is green).
  PHOTO = await sharp({ create: { width: 1200, height: 480, channels: 3, background: '#1c7ed6' } }).png().toBuffer();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ lang, width, height, phone }, productId) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?product=${productId}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.setInputFiles('#file-input', { name: 'logo.png', mimeType: 'image/png', buffer: PHOTO });
  await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.type === 'image'), null, { timeout: 30000 });
  return { ctx, page };
}

/** Puts the photo at `where` ('right' | 'centre' | 'left'), `down` units under the area's top edge, `part` of the area wide
 *  (30% as in the report); selects it and draws, as a finished move does. Returns the boxes drawn (canvas units) and the
 *  photo's box. */
const place = (page, where, down = 4, part = 0.3) => page.evaluate(({ where, down, part }) => {
  const { canvas, st, area } = window.__editor;
  const o = canvas.getObjects().find((x) => x.type === 'image');
  const a = area();
  o.scale((a.w * part) / o.width); // (in canvas units: scaleToWidth would count the screen's zoom)
  const w = o.getScaledWidth();
  const h = o.getScaledHeight();
  const cx = where === 'right' ? a.x + a.w - w / 2 - 4 : where === 'left' ? a.x + w / 2 + 4 : a.x + a.w / 2;
  o.set({ left: cx, top: a.y + down + h / 2 });
  o.setCoords();
  canvas.setActiveObject(o);
  canvas.fire('object:scaling', { target: o }); // (the panel's print quality, as a drag of the handles does)
  canvas.fire('object:modified', { target: o });
  canvas.fire('mouse:up', { target: o }); // (the finger lifted: the drag ends, the floating bar comes back)
  canvas.renderAll();
  const r = o.getBoundingRect(true, true);
  return { badge: st.dpiBadgeBox, label: st.areaLabelBox, photo: { x: r.left, y: r.top, w: r.width, h: r.height }, px: 1 / canvas.viewportTransform[0], pad: o.padding, corner: o.cornerSize };
}, { where, down, part });

const meet = (p, q) => p.x < q.x + q.w && p.x + p.w > q.x && p.y < q.y + q.h && p.y + p.h > q.y;

const PHONES = [{ lang: 'ar', width: 360, height: 780, phone: true }, { lang: 'ar', width: 360, height: 640, phone: true }];
for (const productId of ['letterhead', 'mug', 'tshirt']) {
  for (const view of PHONES) {
    test(`#361 ${productId}, Arabic ${view.width} x ${view.height}: the DPI badge never covers the size label (right, centre, left)`, { timeout: 120000 }, async () => {
      const { ctx, page } = await open(view, productId);
      try {
        for (const where of ['right', 'centre', 'left']) {
          const b = await place(page, where);
          assert.ok(b.badge && b.label, `${where}: both drawn`);
          assert.ok(!meet(b.badge, b.label), `${where}: the badge ${JSON.stringify(b.badge)} meets the label ${JSON.stringify(b.label)}`);
          assert.ok(b.badge.y >= 0 && b.badge.y + b.badge.h <= 600, `${where}: on the canvas`);
          // Where it moved inside the photo, it is past the corner handle (a circle `padding` outside the box) and under the top edge.
          if (b.badge.y > b.photo.y && b.badge.y < b.photo.y + b.photo.h) {
            const handleEnd = (b.corner / 2 - b.pad) * b.px;
            assert.ok(b.badge.x >= b.photo.x + handleEnd && b.badge.y >= b.photo.y + handleEnd, `${where}: clear of the corner handle`);
            assert.ok(b.badge.x + b.badge.w <= b.photo.x + b.photo.w, `${where}: inside the photo`);
          }
          if (SHOTS && (where === 'right' || (where === 'centre' && productId === 'tshirt'))) {
            await page.screenshot({ path: path.join(SHOT_DIR, `dpi361-${productId}-ar-${view.width}x${view.height}-${where}.png`) });
          }
        }
        assert.deepStrictEqual(page.errors, []);
      } finally {
        await ctx.close();
      }
    });
  }
}

test('#361 letterhead, Arabic 360: the report\'s worst case moves the badge inside the photo; a photo lower down keeps it above', { timeout: 120000 }, async () => {
  const { ctx, page } = await open(PHONES[1], 'letterhead');
  try {
    const top = await place(page, 'right');
    // (Before #361 the badge sat 22 px above the photo, on the label: 45 x 12.6 px of overlap in the report.)
    const before = { x: top.photo.x, y: Math.max(top.photo.y - 22 * top.px, 2 * top.px), w: top.badge.w, h: top.badge.h };
    assert.ok(meet(before, top.label), 'the old place meets the label (the fault is reproduced)');
    assert.ok(top.badge.y > top.photo.y, 'now under the photo\'s top edge (inside it, or under the selection box when it is too short)');
    // A photo too small to hold the badge: under the selection box, past the corner handle.
    const small = await place(page, 'right', 4, 0.08);
    assert.ok(!meet(small.badge, small.label), 'small photo: apart');
    assert.ok(small.photo.w < small.badge.w + 10 * small.px, '(the photo is narrower than the badge needs)');
    assert.ok(small.badge.y >= small.photo.y + small.photo.h + small.pad * small.px, 'small photo: under the selection box');
    if (SHOTS) await page.screenshot({ path: path.join(SHOT_DIR, 'dpi361-letterhead-ar-360x640-small.png') });
    const low = await place(page, 'right', 120);
    assert.strictEqual(low.badge.x, low.photo.x, 'lower down: above the photo\'s left edge, as always');
    assert.ok(Math.abs(low.badge.y - (low.photo.y - 22 * low.px)) < 1e-6, 'lower down: 22 px above the photo, as always');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('#361 letterhead and mug, English 1366: the label on the left, the photo top left: apart', { timeout: 120000 }, async () => {
  for (const productId of ['letterhead', 'mug']) {
    const { ctx, page } = await open({ lang: 'en', width: 1366, height: 768 }, productId);
    try {
      for (const where of ['left', 'centre', 'right']) {
        const b = await place(page, where);
        assert.ok(!meet(b.badge, b.label), `${productId} ${where}: the badge meets the label`);
      }
      if (SHOTS) await page.screenshot({ path: path.join(SHOT_DIR, `dpi361-${productId}-en-1366-right.png`) });
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  }
});
