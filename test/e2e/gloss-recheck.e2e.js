'use strict';

/*
 * #306 re-check fixes (5 Dec 2026): the notes of the UI/UX account's re-check of the raised gloss build (first build file), in a real
 * browser. Arabic phone 360 x 780 (touch) and English computer 1366 x 900. These restore what the owner already approved; no new design.
 *  1. the "please check" dialog: both buttons 44 px or more, the two of a row the same height (phone and computer, both languages);
 *  2. the check sheet on a phone with gloss on: meter, then the list, then the legend (QA 21, picture g04b); without gloss it is as before;
 *  3. the selection's floating bar never covers the meter on a phone (Gloss layer and Print layer);
 *  4. Realistic preview: the shine band lands on the glossed names, one on the left third and one on the right third;
 *  5. the lamination toast does not outstay the sheet;
 *  6. the greyed paper swatches' hit area is 44 x 44 (measured with elementFromPoint);
 *  7. the proof's «gloss over the design» tint on a black card is the lilac set, on white it stays violet.
 * Screenshots only when SHOTS is set.
 * Run: PREVIEW_LOCK=off node --test test/e2e/gloss-recheck.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const SHOT = (page, name) => process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }) : null;

/** A phone (360 wide, touch) or a computer (1366), in the given language; page errors are collected on `page.errors`. */
async function open(browser, srv, { product = 'bizcards', lang = 'en', phone = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?product=${product}`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.evaluate(() => { window.__keepCheckAsk = true; }); // (the shared helpers' auto-answer is not installed here: the dialog stays for us to measure)
  await page.waitForTimeout(500);
  return { ctx, page };
}

/** A card with a name, a title, a round logo and a photo, inside the print area (the same card the other gloss files use). */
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
    c.discardActiveObject();
    c.requestRenderAll();
  });
}
const openSheet = async (page) => { if (!(await page.isVisible('#prod-options'))) await page.click('[data-sheet="product"]'); await page.waitForSelector('#prod-options', { state: 'visible' }); await page.waitForTimeout(250); };
const closeSheet = async (page) => { if (await page.isVisible('#sheet-close')) await page.click('#sheet-close'); await page.waitForTimeout(400); };
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.scrollWidth <= window.innerWidth + 1);
/** Turns gloss on for `choice` through the option row, then opens the Gloss layer (as gloss-checks.e2e.js does). */
async function glossOn(page, phone, choice, { layer = true } = {}) {
  if (phone) await openSheet(page);
  await page.click(`.gloss-chip[data-choice="${choice}"]`);
  await page.waitForTimeout(400);
  if (phone) await closeSheet(page);
  await page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove()));
  if (layer) { await page.click((phone ? '#method-pill' : '#method-chips') + ' [data-method="gloss"]'); await page.waitForTimeout(300); }
}
/** A gloss-only rectangle: `f` is { x, y, w, h } as fractions of the trim. */
const rect = (page, f, name) => page.evaluate(([f, name]) => {
  const E = window.__editor; const r = E.rects().trim;
  const o = new fabric.Rect({ left: r.x + r.w * f.x, top: r.y + r.h * f.y, width: r.w * f.w, height: r.h * f.h, fill: '#000', originX: 'left', originY: 'top', name });
  o.gloss = true; o.glossOnly = true; E.canvas.add(o); E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: o });
}, [f, name]);
const settle = (page, ms) => page.waitForTimeout(ms || 400);

// ---------------------------------------------------------------------------------------------------------------------------
// 1. The "please check" dialog
// ---------------------------------------------------------------------------------------------------------------------------
test('#306 re-check note 1: the "please check" dialog, both buttons 44 px and the same height (phone 360 and computer 1366, Arabic and English)', { timeout: 300000 }, async (t) => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const [lang, phone] of [['ar', true], ['en', true], ['ar', false], ['en', false]]) {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await seed(page);
      await glossOn(page, phone, 'both');
      await rect(page, { x: 0.12, y: 0.12, w: 0.6, h: 0.6 }, 'Big'); // about 36 %: a warning (over 30), not a stop (50), and clear of the edge band
      await settle(page);
      await page.click('#add-to-cart');
      await page.waitForSelector('#check-ask:not([hidden])', { timeout: 10000 });
      await settle(page, 300);
      const h = await page.evaluate(() => ['check-ask-add', 'check-ask-fix'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return { h: r.height, w: r.width, top: r.top, left: r.left, right: r.right }; }));
      const tag = `${lang} ${phone ? 360 : 1366}`;
      t.diagnostic(`dialog ${tag}: add ${h[0].h.toFixed(1)} px, fix ${h[1].h.toFixed(1)} px`);
      assert.ok(h[0].h >= 43.5 && h[1].h >= 43.5, `${tag}: both buttons 44 px or more: ${h[0].h} / ${h[1].h}`);
      if (Math.abs(h[0].top - h[1].top) < 4) assert.ok(Math.abs(h[0].h - h[1].h) < 1, `${tag}: the two buttons of a row have the same height: ${h[0].h} / ${h[1].h}`);
      else assert.ok(Math.abs(h[0].w - h[1].w) < 2 && h[0].h >= 43.5, `${tag}: stacked: full-width rows`);
      assert.ok(h.every((b) => b.left >= 0 && b.right <= (phone ? 360 : 1366)), `${tag}: inside the screen`);
      if (phone) assert.ok(await noSideways(page), `${tag}: nothing scrolls sideways`);
      if (phone || lang === 'en') await SHOT(page, `dialog-${lang}-${phone ? 360 : 1366}`);
      assert.deepStrictEqual(page.errors, [], tag);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

// ---------------------------------------------------------------------------------------------------------------------------
// 2. The check sheet's order with gloss on (phone)
// ---------------------------------------------------------------------------------------------------------------------------
/** The y of the meter, the list and the legend in the open check sheet. */
const sheetOrder = (page) => page.evaluate(() => {
  const y = (sel) => { const e = document.querySelector(sel); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.height ? Math.round(r.top) : null; };
  return { meter: y('#sec-check #gloss-meter'), list: y('#check-list'), legend: y('#check-legend'), sheet: document.body.className };
});
test('#306 re-check note 2: the check sheet with gloss on is meter, list, legend; without gloss it is legend, list as before (Arabic phone)', { timeout: 300000 }, async (t) => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true });
    await seed(page);
    // Without gloss: the sheet as it was (legend, then list).
    await page.click('#check-chip');
    await settle(page);
    const plain = await sheetOrder(page);
    assert.ok(plain.legend != null && plain.list != null && plain.meter == null, JSON.stringify(plain));
    assert.ok(plain.legend < plain.list, `no gloss: legend then list: ${JSON.stringify(plain)}`);
    await closeSheet(page);
    // With gloss on (and a shape over the warning share so the list has a line).
    await glossOn(page, true, 'both');
    await rect(page, { x: 0.12, y: 0.12, w: 0.6, h: 0.6 }, 'Big');
    await settle(page);
    await page.click('#check-chip');
    await settle(page);
    const g = await sheetOrder(page);
    t.diagnostic(`check sheet with gloss, y: meter ${g.meter}, list ${g.list}, legend ${g.legend}`);
    assert.ok(g.meter != null && g.list != null && g.legend != null, JSON.stringify(g));
    assert.ok(g.meter < g.list && g.list < g.legend, `gloss on: meter, then list, then legend: ${JSON.stringify(g)}`);
    await SHOT(page, 'checksheet-ar-360');
    assert.ok(await noSideways(page));
    await closeSheet(page);
    // Closing the sheet puts the meter back at the stage's foot and the sheet order is off again.
    assert.strictEqual(await page.evaluate(() => document.getElementById('sec-check').classList.contains('gloss-order')), false);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

// ---------------------------------------------------------------------------------------------------------------------------
// 3. The selection's floating bar never covers the meter (phone)
// ---------------------------------------------------------------------------------------------------------------------------
/** Selects an element at the foot of the card; returns the floating bar's rect and the meter's rect (null when hidden). */
async function barAndMeter(page, name, frac) {
  await page.evaluate(([name, frac]) => {
    const E = window.__editor; const c = E.canvas; const r = E.rects().trim;
    let o = c.getObjects().find((x) => x.name === name);
    if (!o) {
      o = new fabric.IText(localStorage.getItem('pod-lang') === 'ar' ? 'منة حسن' : 'Menna Hassan', { left: r.x + r.w * 0.3, top: r.y + r.h * frac, fontSize: r.w * 0.06, fontFamily: 'Montserrat', fill: '#1b2230', originX: 'left', originY: 'top', name });
      c.add(o);
    }
    o.gloss = true; o.setCoords();
    c.setActiveObject(o); c.requestRenderAll(); c.fire('object:modified', { target: o });
  }, [name, frac]);
  await page.waitForTimeout(500);
  return page.evaluate(() => {
    const box = (id) => { const e = document.getElementById(id); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.height ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : null; };
    return { bar: box('float-bar'), meter: box('gloss-meter') };
  });
}
const overlap = (a, b) => a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
test('#306 re-check note 3: the floating bar never covers the meter, on the Gloss layer and the Print layer (Arabic and English phone)', { timeout: 300000 }, async (t) => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const lang of ['ar', 'en']) {
      const { ctx, page } = await open(browser, srv, { lang, phone: true });
      await seed(page);
      await glossOn(page, true, 'both');
      for (const frac of [0.82, 0.62, 0.9]) {
        for (const layer of ['gloss', 'print']) {
          await page.evaluate(() => window.__editor.canvas.discardActiveObject());
          await page.click(`#method-pill [data-method="${layer}"]`);
          await page.waitForTimeout(300);
          const name = `Low${Math.round(frac * 100)}`;
          const { bar, meter } = await barAndMeter(page, name, frac);
          assert.ok(meter, `${lang} ${layer} ${frac}: the meter shows`);
          assert.ok(bar, `${lang} ${layer} ${frac}: the bar shows`);
          t.diagnostic(`${lang} ${layer} ${frac}: bar ${Math.round(bar.top)}..${Math.round(bar.bottom)}, meter ${Math.round(meter.top)}..${Math.round(meter.bottom)}`);
          assert.ok(!overlap(bar, meter), `${lang} ${layer} ${frac}: the bar is clear of the meter: ${JSON.stringify({ bar, meter })}`);
          assert.ok(bar.left >= 0 && bar.right <= 360 && bar.top >= 0, `${lang} ${layer} ${frac}: the bar is on the screen`);
          if (frac === 0.82) await SHOT(page, `bar-meter-${lang}-360-${layer}`);
        }
      }
      assert.ok(await noSideways(page));
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

// ---------------------------------------------------------------------------------------------------------------------------
// 4. Realistic: the shine band lands on the glossed parts
// ---------------------------------------------------------------------------------------------------------------------------
/** The picture shown in the preview body as { data (RGBA), w, h }. */
async function pvPix(page) {
  const u = await page.evaluate(() => document.querySelector('#pv-body canvas.pv-canvas').toDataURL('image/png'));
  const { data, info } = await sharp(Buffer.from(u.split(',')[1], 'base64')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
async function pvOpen(page, tab, gview) {
  await page.evaluate(() => document.getElementById('preview-open').click());
  await page.waitForSelector('#pv:not([hidden])');
  await page.waitForSelector('#pv-body canvas.pv-canvas', { timeout: 60000 });
  const wait = () => page.waitForFunction(() => !document.querySelector('#pv-body .pv-loading') && document.querySelector('#pv-body canvas.pv-canvas'), null, { timeout: 60000 });
  await page.click(`[data-pv-tab="${tab}"]`); await wait(); await page.waitForTimeout(150);
  if (gview) { await page.click(`[data-pv-gview="${gview}"]`); await wait(); await page.waitForTimeout(150); }
}
/** Adds a short dark name at `x` (0..1 of the trim's width) and mid-height, glossed. */
const nameAt = (page, name, x, y = 0.4) => page.evaluate(([name, x, y]) => {
  const E = window.__editor; const c = E.canvas; const r = E.rects().trim;
  const o = new fabric.IText(name, { left: r.x + r.w * x, top: r.y + r.h * y, fontSize: r.w * 0.11, fontFamily: 'Montserrat', fontWeight: 'bold', fill: '#1b2230', originX: 'left', originY: 'top', name });
  o.gloss = true; c.add(o); c.discardActiveObject(); c.requestRenderAll(); c.fire('object:modified', { target: o });
}, [name, x, y]);
/**
 * Bright pixels (a dark ink turned light by the band) deep inside the glossed letters, left half and right half of the picture. "Deep" = the
 * letter's own pixel and the ones 3 px round it are all letter (the 1 px white rim and shadow sit on the edge, and are not the band).
 */
function shineHits(real, only) {
  const out = { left: 0, right: 0, inkLeft: 0, inkRight: 0 };
  const isInk = (x, y) => { if (x < 0 || y < 0 || x >= only.w || y >= only.h) return false; const i = (y * only.w + x) * 4; return only.data[i + 3] > 200 && only.data[i + 2] > only.data[i + 1] + 45; }; // (the violet of «اللمعة بس»)
  const R = 3;
  for (let y = R; y < only.h - R; y++) {
    for (let x = R; x < only.w - R; x++) {
      if (!isInk(x, y) || !isInk(x - R, y) || !isInk(x + R, y) || !isInk(x, y - R) || !isInk(x, y + R)) continue;
      const i = (y * only.w + x) * 4;
      const bright = real.data[i] + real.data[i + 1] + real.data[i + 2] > 3 * 135;
      if (x < only.w / 2) { out.inkLeft++; if (bright) out.left++; } else { out.inkRight++; if (bright) out.right++; }
    }
  }
  return out;
}
test('#306 re-check note 4: Realistic puts the shine band on the glossed names, one in the left third, one in the right third, and both together (Arabic phone, English computer)', { timeout: 400000 }, async (t) => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const [lang, phone] of [['ar', true], ['en', false]]) {
      for (const [label, names] of [['left', [['Mo', 0.07]]], ['right', [['Ro', 0.74]]], ['both', [['Mo', 0.07], ['Ro', 0.74]]]]) {
        const { ctx, page } = await open(browser, srv, { lang, phone });
        await glossOn(page, phone, 'front', { layer: false });
        for (const [n, x] of names) await nameAt(page, n, x);
        await settle(page);
        await pvOpen(page, 'gloss', 'only');
        const only = await pvPix(page);
        await page.click('[data-pv-tab="real"]');
        await page.waitForFunction(() => !document.querySelector('#pv-body .pv-loading') && document.querySelector('#pv-body canvas.pv-canvas'), null, { timeout: 60000 });
        await page.waitForTimeout(250);
        const real = await pvPix(page);
        assert.deepStrictEqual([real.w, real.h], [only.w, only.h]);
        const hit = shineHits(real, only);
        t.diagnostic(`${lang} ${label}: bright pixels inside the letters: left ${hit.left}/${hit.inkLeft}, right ${hit.right}/${hit.inkRight}`);
        for (const [side, n, ink] of [['left', hit.left, hit.inkLeft], ['right', hit.right, hit.inkRight]]) {
          if (!ink) continue;
          assert.ok(n >= 12 && n >= ink * 0.08, `${lang} ${label}: the ${side} name has band pixels inside its letters: ${n} of ${ink}`);
        }
        assert.ok(hit.inkLeft + hit.inkRight > 100, 'the names are glossed (the mask has letters)');
        if (lang === 'ar') await SHOT(page, `realistic-band-${label}-${lang}`);
        assert.deepStrictEqual(page.errors, []);
        await ctx.close();
      }
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#306 re-check note 4: the band is centred on the glossed shapes on a light and a dark card, and falls back to 58% for an empty mask (drawing code)', { timeout: 120000 }, async (t) => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en', phone: false });
    const r = await page.evaluate(() => {
      const D = window.POD_GLOSS_DRAW;
      const W = 600; const H = 360;
      const cv = (fill) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); if (fill) { x.fillStyle = fill; x.fillRect(0, 0, W, H); } return c; };
      const mask = cv(); const mx = mask.getContext('2d'); mx.fillStyle = '#000';
      mx.fillRect(40, 140, 90, 60); // a shape in the left fifth
      const box = { x: 0, y: 0, w: W, h: H };
      const centres = D.bandCentres(mask, box);
      const hits = (design, dark, c) => { // bright pixels inside the shape
        const out = D.shine(design, mask, box, 1, c, dark).getContext('2d').getImageData(40, 140, 90, 60).data;
        let n = 0; for (let i = 0; i < out.length; i += 4) if (out[i] + out[i + 1] + out[i + 2] > 3 * 140) n++; return n;
      };
      const ink = (fill) => { const d = cv(fill); const x = d.getContext('2d'); x.fillStyle = '#1b2230'; x.fillRect(40, 140, 90, 60); return d; };
      return { centres, empty: D.bandCentres(cv(), box), lightNew: hits(ink('#ffffff'), false, centres), lightOld: hits(ink('#ffffff'), false, D.SHINE.bandAt), darkNew: hits(ink('#0b0b0b'), true, centres), darkOld: hits(ink('#0b0b0b'), true, D.SHINE.bandAt) };
    });
    t.diagnostic(`bands ${JSON.stringify(r.centres)}; bright pixels in a left shape: light new ${r.lightNew} old ${r.lightOld}; dark new ${r.darkNew} old ${r.darkOld}`);
    assert.strictEqual(r.centres.length, 1);
    assert.ok(Math.abs(r.centres[0].x - 85 / 600) < 0.01 && Math.abs(r.centres[0].y - 170 / 360) < 0.01, `centred on the shape: ${JSON.stringify(r.centres)}`);
    assert.deepStrictEqual(r.empty, [], 'an empty mask has no centre: the caller keeps SHINE.bandAt');
    assert.ok(r.lightNew > 300 && r.darkNew > 300, `the band is inside the shape on light and dark: ${r.lightNew} / ${r.darkNew}`);
    assert.ok(r.lightOld < 30 && r.darkOld < 30, `(the old fixed 58% misses a shape on the left: ${r.lightOld} / ${r.darkOld})`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

// ---------------------------------------------------------------------------------------------------------------------------
// 5. The lamination toast goes with its sheet
// ---------------------------------------------------------------------------------------------------------------------------
test('#306 re-check note 5: the «خلّينا السلوفان مط» toast is gone when the Product sheet closes; on a computer it stays its own time (Arabic phone, English computer)', { timeout: 300000 }, async (t) => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true });
    await seed(page);
    await openSheet(page);
    await page.click('#swatches [data-color="gloss"]');
    await page.waitForFunction(() => window.__editor.st.colorId === 'gloss');
    await openSheet(page);
    await page.click('.gloss-chip[data-choice="both"]');
    await page.waitForSelector('#toast-root .toast-action');
    assert.match(await page.textContent('#toast-root .toast'), /خلّينا/);
    assert.strictEqual(await page.locator('#toast-root .toast[data-gloss-changed]').count(), 1);
    await closeSheet(page); // (closeSheet waits 400 ms)
    const left = await page.locator('#toast-root .toast').count();
    t.diagnostic(`phone: toasts left 0.4 s after the sheet closed: ${left}`);
    assert.strictEqual(left, 0, 'the toast went with the sheet');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
    // A computer has no sheet: the toast stays (6 s with an action) and has its Undo.
    const d = await open(browser, srv, { lang: 'en', phone: false });
    await seed(d.page);
    await d.page.click('#swatches [data-color="gloss"]');
    await d.page.waitForFunction(() => window.__editor.st.colorId === 'gloss');
    await d.page.click('.gloss-chip[data-choice="both"]');
    await d.page.waitForSelector('#toast-root .toast-action');
    await d.page.waitForTimeout(800);
    assert.strictEqual(await d.page.locator('#toast-root .toast-action').count(), 1, 'on a computer the toast stays');
    assert.deepStrictEqual(d.page.errors, []);
    await d.ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

// ---------------------------------------------------------------------------------------------------------------------------
// 6. The greyed paper swatches' hit area is 44 x 44
// ---------------------------------------------------------------------------------------------------------------------------
test('#306 re-check note 6: the greyed swatches (glossy white, kraft) are hit 5 px inside a 44 x 44 box round them, on all four sides (Arabic and English phone 360)', { timeout: 300000 }, async (t) => {
  const srv = await startServer({ raisedGloss: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const lang of ['ar', 'en']) {
      const { ctx, page } = await open(browser, srv, { lang, phone: true });
      await openSheet(page);
      await page.click('.gloss-chip[data-choice="both"]');
      await page.waitForTimeout(500);
      await page.evaluate(() => document.querySelector('#swatches').scrollIntoView({ block: 'center' })); // (the swatches sit lower than the sheet's first screen: out of view they are under the canvas)
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => [...document.querySelectorAll('#swatches .swatch.gloss-off')].map((s) => {
        const b = s.getBoundingClientRect(); const cx = b.left + b.width / 2; const cy = b.top + b.height / 2;
        const hit = (dx, dy) => { const e = document.elementFromPoint(cx + dx, cy + dy); return e === s || s.contains(e); };
        // (the box is 44 x 44 round the centre: 22 from the centre to each side; 5 px inside is 17)
        return { color: s.dataset.color, w: b.width, h: b.height, centre: hit(0, 0), left: hit(-17, 0), right: hit(17, 0), top: hit(0, -17), bottom: hit(0, 17), leftIn: hit(-21, 0), rightIn: hit(21, 0), topIn: hit(0, -21), bottomIn: hit(0, 21) };
      }));
      assert.deepStrictEqual(r.map((x) => x.color).sort(), ['gloss', 'kraft']);
      for (const x of r) {
        t.diagnostic(`${lang} ${x.color}: box ${x.w} x ${x.h}; hit at centre ${x.centre}, 17 px out: left ${x.left} right ${x.right} top ${x.top} bottom ${x.bottom}; 21 px out: ${x.leftIn} ${x.rightIn} ${x.topIn} ${x.bottomIn}`);
        assert.ok(x.centre && x.left && x.right && x.top && x.bottom, `${lang} ${x.color}: all four points 5 px inside the 44 px box reach the swatch`);
        assert.ok(x.topIn && x.bottomIn, `${lang} ${x.color}: and 1 px inside the top and bottom edges`);
      }
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

// ---------------------------------------------------------------------------------------------------------------------------
// 7. The proof on a black card
// ---------------------------------------------------------------------------------------------------------------------------
// (helpers copied from gloss-proof.e2e.js: a finished design through the API, an ordered one whose proof the shop sent, the proof page)
const CUSTOMER = { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' };
const BOTH = { productId: 'bizcards', color: 'matte', size: '100', options: { gloss: 'both', lamination: 'matte' } };
const FRONT = { productId: 'bizcards', color: 'matte', size: '100', options: { gloss: 'front', lamination: 'matte' } };
const EDITOR = { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } };
const block = (w, h, c) => sharp({ create: { width: w, height: h, channels: 4, background: c } }).png().toBuffer();

/** A server, its JSON helpers and an admin token. `extra`: createApp options. */
async function boot(extra) {
  const srv = await startServer(extra);
  const json = (url, method, body, headers = {}) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const login = await (await json('/api/admin/login', 'POST', { password: 'secret' })).json();
  const admin = (url, body) => json(url, 'POST', body, { Authorization: `Bearer ${login.token}` });
  return { srv, json, admin };
}

/** A finished design through the API (gloss layers get a mask: the top half of the print page black). Returns the finished design. */
async function makeDesign(base, body, maskOf) {
  const post = (url, b) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const r = await post('/api/designs', body);
  assert.strictEqual(r.status, 201, await r.clone().text());
  const created = await r.json();
  const prod = (await (await fetch(`${base}/api/products`)).json()).products.find((p) => p.id === body.productId);
  for (const name of created.files) {
    let data;
    if (name.startsWith('gloss-')) {
      const sd = prod.sides.find((s) => s.id === name.replace(/^gloss-/, '').replace(/-print\.png$/, ''));
      const bleed = sd.bleedIn || 0;
      const w = Math.round(((sd.printWidthIn || sd.printWidthCm / 2.54) + 2 * bleed) * 600);
      const h = Math.round((((sd.printWidthIn || sd.printWidthCm / 2.54) * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 600);
      data = maskOf ? await maskOf(name, w, h, bleed) : await sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .composite([{ input: await block(w, Math.round(h / 2), { r: 0, g: 0, b: 0, alpha: 1 }), left: 0, top: 0 }]).png().toBuffer();
    } else if (name.endsWith('.svg')) data = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>');
    else data = await block(name.includes('print') ? 1200 : 60, name.includes('print') ? 800 : 40, '#cc3333');
    const put = await fetch(`${base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body: data });
    assert.strictEqual(put.status, 204, name);
  }
  const done = await fetch(`${base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } });
  assert.strictEqual(done.status, 200, await done.clone().text());
  return done.json();
}
const bothSides = { front: EDITOR, back: EDITOR, 'gloss-front': EDITOR, 'gloss-back': EDITOR };

/**
 * An ordered design whose proof the shop has sent: reopened, then approved from Review, which sends the customer the proof link
 * (the shop's own way, src/app.js review route). Returns { token, order, item, design }.
 */
async function sentProof(env, body, maskOf) {
  const design = await makeDesign(env.srv.base, body, maskOf);
  const q = await (await env.json('/api/cart/quote', 'POST', { designIds: [design.id] })).json();
  const placed = await env.json('/api/orders', 'POST', { customer: CUSTOMER, designIds: [design.id], expectedTotal: q.total });
  assert.strictEqual(placed.status, 201, await placed.clone().text());
  const order = await placed.json();
  const item = order.items[0];
  const status = async () => (await (await env.json(`/api/orders/${order.id}`, 'GET', undefined, { 'x-order-key': order.key })).json()).items[0];
  if ((await status()).status === 'queued') {
    const re = await env.admin(`/api/admin/items/${item.id}/review`, { action: 'reopen', note: 'check the gloss' });
    assert.strictEqual(re.status, 200, await re.clone().text());
  }
  const ap = await env.admin(`/api/admin/items/${item.id}/review`, { action: 'approve' });
  assert.strictEqual(ap.status, 200, await ap.clone().text());
  const now = await status();
  assert.strictEqual(now.status, 'awaiting_approval');
  return { token: new URL(now.proofUrl, env.srv.base).searchParams.get('t'), order, item, design };
}

/** A browser context: Arabic on a 360 px touch phone, or English on a 1366 px computer. */
async function context(browser, lang) {
  const { devices } = loadPlaywright();
  const ctx = lang === 'ar'
    ? await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 780 }, deviceScaleFactor: 1 })
    : await browser.newContext({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  return ctx;
}
async function openProof(ctx, base, token, wait = true) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${base}/proof?t=${token}`);
  await page.waitForSelector('.proof-sides');
  if (wait) await page.waitForFunction(() => { const c = document.querySelectorAll('.gloss-proof canvas'); return c.length > 0 && [...c].every((x) => x.dataset.gpDrawn); }, null, { timeout: 30000 });
  return page;
}


/** Counts, in the top 40 % of a gloss view's canvas (where the test mask is black), the pixels near the violet #6b2fb3 and near the lilac #b07cf0. */
const tintCounts = (page, view) => page.evaluate((v) => {
  const c = document.querySelector(`.gloss-proof canvas[data-gp-view="${v}"]`);
  const d = c.getContext('2d').getImageData(0, 0, c.width, Math.floor(c.height * 0.4)).data;
  const near = (i, r, g, b, tol) => Math.abs(d[i] - r) < tol && Math.abs(d[i + 1] - g) < tol && Math.abs(d[i + 2] - b) < tol;
  const o = { violet: 0, lilac: 0, area: c.width * Math.floor(c.height * 0.4) };
  for (let i = 0; i < d.length; i += 4) { if (near(i, 107, 47, 179, 40)) o.violet++; if (near(i, 176, 124, 240, 35)) o.lilac++; }
  return o;
}, view);
test('#306 re-check note 7: the proof\'s «gloss over the design» tint is the lilac set on a black card and stays violet on white; «gloss only» is violet on white on both (Arabic phone, English computer)', { timeout: 400000 }, async (t) => {
  const { chromium } = loadPlaywright();
  const env = await boot({ raisedGloss: true, requireApproval: false });
  const browser = await chromium.launch();
  try {
    const login = await (await env.json('/api/admin/login', 'POST', { password: 'secret' })).json();
    const on = await env.json('/api/admin/catalog/bizcards', 'PUT', { colors: {} }, { Authorization: `Bearer ${login.token}` });
    assert.strictEqual(on.status, 200);
    const BLACK = { productId: 'bizcards', color: 'black', size: '100', options: { gloss: 'front', lamination: 'matte' }, sides: { front: EDITOR, 'gloss-front': EDITOR } };
    const WHITE = { ...FRONT, sides: { front: EDITOR, 'gloss-front': EDITOR } };
    const black = await sentProof(env, BLACK);
    const white = await sentProof(env, WHITE);
    for (const lang of ['ar', 'en']) {
      const ctx = await context(browser, lang);
      const pb = await openProof(ctx, env.srv.base, black.token);
      assert.strictEqual(await pb.locator('.gloss-proof[data-gp-dark="1"]').count(), 1, 'the black card\'s group knows it is dark');
      const bOver = await tintCounts(pb, 'over');
      const bOnly = await tintCounts(pb, 'only');
      const pw = await openProof(ctx, env.srv.base, white.token);
      assert.strictEqual(await pw.locator('.gloss-proof[data-gp-dark]').count(), 0, 'the white card\'s group is not dark');
      const wOver = await tintCounts(pw, 'over');
      t.diagnostic(`${lang} black over: lilac ${bOver.lilac}, violet ${bOver.violet}; white over: lilac ${wOver.lilac}, violet ${wOver.violet}; black only: violet ${bOnly.violet} of ${bOnly.area}`);
      assert.ok(bOver.lilac > 20, `black card: the lilac hatch and outline are there: ${JSON.stringify(bOver)}`);
      assert.strictEqual(bOver.violet, 0, `black card: no #6b2fb3 in the tint: ${JSON.stringify(bOver)}`);
      assert.ok(wOver.violet > 20 && wOver.lilac === 0, `white card: still violet, and no lilac: ${JSON.stringify(wOver)}`);
      assert.ok(bOnly.violet > bOnly.area * 0.9, `«gloss only» on a black card stays solid violet on white: ${JSON.stringify(bOnly)}`);
      if (lang === 'ar') await SHOT(pb, 'proof-black-ar-360');
      assert.deepStrictEqual(pb.errors, []);
      assert.deepStrictEqual(pw.errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await env.srv.close();
  }
});
