'use strict';

/*
 * #340 F5b, part 8 (Management's approval, 6 Dec 2026, question 26 option B, "Yes and do recommended for all"; picture f07-ar-360-pair): the
 * design comes close on a SMALL part. On a phone, on the Finishes layer, with the finish row open and a single part chosen, the view zooms
 * until the part's shorter side is 28 px on screen (never so close that its longer side passes the stage's width less 48 px, never past 800%),
 * only when the zoom takes the part's shorter side over a floor it is under now (12 px, its full look; 28 px, its mark: the UX spec's table
 * for question 13) and the new zoom is at least 1.25 times the one now; the part is centred in the page's room; the
 * corner picture shows the whole sheet with «شوف القطعة كلها». A pinch, a zoom she set herself, the Print layer, under 1,000 copies and a
 * computer: nothing moves. A sheet drops it. No animation (so none under "reduce motion").
 * In a real browser, Arabic phone 360 x 740. Run: PREVIEW_LOCK=off node --test test/e2e/finish-closeup.e2e.js
 * (F5B_SHOTS=<folder> also writes the pictures f07a (fit) and f07b (close on the name)).
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadPlaywright, startServer, installPageHelpers } = require('./helpers');

const SHOTS = process.env.F5B_SHOTS || '';
const launch = () => loadPlaywright().chromium.launch();

async function open(browser, srv, { phone = true, size = '1000', reduced = false, height = 740, lang = 'ar' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? height : 900 }, deviceScaleFactor: SHOTS ? 2 : 1, ...(phone ? { isMobile: true, hasTouch: true } : {}), ...(reduced ? { reducedMotion: 'reduce' } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?product=letterhead`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  await page.evaluate(installPageHelpers);
  if (size) {
    await page.evaluate((z) => { const b = document.querySelector(`#sizes [data-size="${z}"]`); if (b) b.click(); }, size);
    await page.waitForFunction((z) => window.__editor.st.sizeId === z, size);
  }
  await page.waitForTimeout(300);
  return { ctx, page };
}

/**
 * Parts, all on the printed side: a company name that is small at the fit size (its shorter side about `nameShort` px), the studio title, a
 * round logo that is big enough already (over 28 px), a band across the whole page that is 1 mm thick (long, thin: its longer side passes
 * the stage's width less 48 px before it grows a quarter), and a second small name for "another part chosen".
 */
async function seed(page, { nameShort = 10 } = {}) {
  await page.evaluate(async (nameShort0) => {
    const E = window.__editor;
    const c = E.canvas;
    const r = E.rects().trim;
    const sFit = () => c.viewportTransform[0] / E.st.zoom;
    const text = (s, o) => new fabric.IText(s, Object.assign({ fontFamily: 'Cairo', fill: '#1b2230', originX: 'left', originY: 'top' }, o));
    const small = (s, name, left, top, short) => {
      const t = text(s, { left, top, fontSize: 20, name });
      c.add(t);
      // (the size that gives the wanted shorter side on screen at the fit size)
      const b = t.getBoundingRect(true, true);
      t.set({ fontSize: Math.max(2, 20 * short / (Math.min(b.width, b.height) * sFit())) });
      t.initDimensions(); t.setCoords();
      return t;
    };
    small('منة حسن', 'name', r.x + r.w * 0.3, r.y + r.h * 0.1, nameShort0);
    small('مديرة الاستوديو', 'name2', r.x + r.w * 0.3, r.y + r.h * 0.45, nameShort0 * 0.9);
    const png = () => { const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200; const x = cv.getContext('2d'); x.fillStyle = '#1b2230'; x.beginPath(); x.arc(100, 100, 90, 0, 7); x.fill(); return cv.toDataURL('image/png'); };
    const img = await new Promise((res) => fabric.Image.fromURL(png(), (i) => res(i)));
    const side = 60 / sFit(); // a logo 60 px on screen at the fit size
    img.set({ left: r.x + r.w * 0.05, top: r.y + r.h * 0.6, scaleX: side / 200, scaleY: side / 200, name: 'Logo', originX: 'left', originY: 'top' });
    c.add(img);
    const band = new fabric.Rect({ left: r.x, top: r.y + r.h * 0.9, width: r.w, height: (r.h / 297) * 1, fill: '#d6451f', originX: 'left', originY: 'top', name: 'Band' });
    band.finish = 'spotuv'; band.finishOnly = true;
    c.add(band);
    c.discardActiveObject();
    c.requestRenderAll();
  }, nameShort);
  await page.waitForTimeout(300);
}

const layer = (page, on = true) => page.evaluate((v) => window.__editor.setFinishLayer(v), on);
/** Chooses a part as a tap does (Fabric selects it; the cards open; the finger is up). */
const select = async (page, name) => {
  await page.evaluate((n) => { const E = window.__editor; E.canvas.discardActiveObject(); E.canvas.setActiveObject(E.canvas.getObjects().find((o) => o.name === n)); E.canvas.fire('selection:created'); E.canvas.requestRenderAll(); }, name);
  await page.waitForTimeout(500);
};
const clearSel = async (page) => { await page.evaluate(() => { window.__editor.canvas.discardActiveObject(); window.__editor.canvas.requestRenderAll(); }); await page.waitForTimeout(500); };
/** The chosen part on screen: its sides, its box in the page, the room (under the pill row, over the strip), the zoom. */
const look = (page, name) => page.evaluate((n) => {
  const E = window.__editor; const c = E.canvas;
  const o = c.getObjects().find((x) => x.name === n);
  const b = o.getBoundingRect(true, true);
  const vt = c.viewportTransform;
  const w = b.width * vt[0]; const h = b.height * vt[3];
  const wr = c.wrapperEl.getBoundingClientRect();
  const left = wr.left + b.left * vt[0] + vt[4]; const top = wr.top + b.top * vt[3] + vt[5];
  const pill = document.getElementById('method-pill'); const strip = document.getElementById('el-strip'); const stage = document.getElementById('stage').getBoundingClientRect();
  return {
    short: Math.min(w, h), long: Math.max(w, h), left, top, right: left + w, bottom: top + h, zoom: E.st.zoom, closeUp: E.st.closeUp || null,
    // (the cards' strip is ABOVE the stage on a phone, the pill row is in its top; the room is under both and over the stage's foot)
    pillBottom: Math.max(pill && !pill.hidden ? pill.getBoundingClientRect().bottom : 0, strip && !strip.hidden ? strip.getBoundingClientRect().bottom : 0), stageBottom: stage.bottom,
    active: (c.getActiveObject() || {}).name || null,
  };
}, name);
const zoomNow = (page) => page.evaluate(() => window.__editor.st.zoom);
const wholeBtn = (page) => page.locator('#overview-all');
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
/** A two-finger pinch on the stage: the fingers `from` px apart, then `to` px apart, then lifted. */
const pinch = async (page, from, to) => {
  await page.evaluate(async ({ from: a, to: b }) => {
    const st = document.getElementById('stage');
    const r = st.getBoundingClientRect();
    const cx = r.left + r.width / 2; const cy = r.top + r.height / 2;
    const mk = (d, id) => new Touch({ identifier: id, target: st, clientX: cx + d / 2 * (id ? 1 : -1), clientY: cy, pageX: cx + d / 2 * (id ? 1 : -1), pageY: cy });
    const fire = (type, d) => st.dispatchEvent(new TouchEvent(type, { touches: d == null ? [] : [mk(d, 0), mk(d, 1)], changedTouches: [mk(a, 0), mk(a, 1)], bubbles: true, cancelable: true }));
    fire('touchstart', a);
    fire('touchmove', (a + b) / 2);
    fire('touchmove', b);
    fire('touchend', null);
  }, { from, to });
  await page.waitForTimeout(500);
};
const inRoom = (L) => L.top >= L.pillBottom - 1 && L.bottom <= L.stageBottom + 1 && L.left >= -1 && L.right <= 361;

test('#340 F5b 1 a small name: the part comes to 28 px (shorter side), inside the room and clear of the corner picture, which shows «شوف القطعة كلها» as a 44 px target (Arabic 360 x 740 and the short 360 x 640; English 360 x 740, the picture on the other side)', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
   for (const [height, lang] of [[740, 'ar'], [640, 'ar'], [740, 'en']]) {
    const { ctx, page } = await open(browser, srv, { height, lang });
    await seed(page);
    await layer(page);
    await page.waitForTimeout(400);
    await select(page, 'name');
    const L = await look(page, 'name');
    assert.ok(L.zoom > 1.25, `it came close (zoom ${L.zoom})`);
    assert.ok(Math.abs(L.short - 28) <= 1, `the shorter side is 28 +- 1 px (${L.short})`);
    assert.strictEqual(L.closeUp, L.zoom, 'the close-up is ours (st.closeUp = the zoom)');
    assert.ok(inRoom(L), `${lang} ${height}: the part is inside the room, not under the pill row or the cards (${L.pillBottom}) or past the stage's foot (${L.stageBottom}): ${JSON.stringify(L)}`);
    await page.waitForFunction(() => !document.getElementById('overview').hidden, null, { timeout: 4000 });
    // (F5b review: the corner picture is in the room's top corner; the part must not be under it, as in f07 (b), where it is under the picture)
    await page.waitForTimeout(400); // (and after its redraw 250 ms after the render, the part has not moved under it)
    const L2 = await look(page, 'name');
    const ob = await page.locator('#overview').boundingBox();
    const clear = L2.right <= ob.x || L2.left >= ob.x + ob.width || L2.bottom <= ob.y || L2.top >= ob.y + ob.height;
    assert.ok(clear, `${lang} ${height}: the part is clear of the corner picture (${JSON.stringify(ob)}): ${JSON.stringify(L2)}`);
    assert.ok(inRoom(L2), `${lang} ${height}: still inside the room: ${JSON.stringify(L2)}`);
    const bb = await wholeBtn(page).boundingBox();
    assert.ok(bb.height >= 43.5 && bb.width >= 43.5, `«شوف القطعة كلها» is a 44 px target (${bb.width} x ${bb.height})`);
    assert.strictEqual(await wholeBtn(page).evaluate((e) => getComputedStyle(e).fontSize), '12px', 'its text is 12 px');
    assert.ok((await wholeBtn(page).textContent()).includes(lang === 'ar' ? 'شوف القطعة كلها' : 'See the whole item'));
    assert.ok(await page.locator('#overview-view').isVisible(), 'the picture shows its frame');
    if (height === 740 && lang === 'ar') await shot(page, 'f07b');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
   }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5b 2 nothing moves when the part would grow under a quarter, or its longer side would pass the stage, or it would cross no floor (the 1 mm line, a band that cannot reach 28 px); a long thin name comes as close as its length allows', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv);
    await seed(page);
    await layer(page);
    await select(page, 'Logo'); // (the finish row open: the page's size is the one the rule sees)
    await page.evaluate(() => {
      const E = window.__editor; const c = E.canvas; const r = E.rects().trim;
      const sFit = c.viewportTransform[0] / E.st.zoom;
      // (a text whose shorter side is 24 px at the fit size: 28 / 24 = 1.17, under a quarter)
      const t = new fabric.IText('نص', { left: r.x + r.w * 0.5, top: r.y + r.h * 0.3, fontSize: 20, fontFamily: 'Cairo', fill: '#1b2230', name: 'Mid', originX: 'left', originY: 'top' });
      c.add(t);
      const b = t.getBoundingRect(true, true);
      t.set({ fontSize: 20 * 24 / (Math.min(b.width, b.height) * sFit) }); t.initDimensions(); t.setCoords();
      // (a band twice the page's width: its longer side already passes the stage's width less 48 px over 1.25, so 1.17 at most)
      const wide = new fabric.Rect({ left: r.x - r.w * 0.5, top: r.y + r.h * 0.8, width: r.w * 2, height: (r.h / 297) * 1, fill: '#d6451f', name: 'Wide', originX: 'left', originY: 'top' });
      wide.finish = 'spotuv'; wide.finishOnly = true;
      c.add(wide);
      c.discardActiveObject();
    });
    await clearSel(page);
    assert.ok(Math.abs((await zoomNow(page)) - 1) < 0.001);
    const m = await look(page, 'Mid');
    assert.ok(m.short > 22 && m.short < 26, `the text is about 24 px (${m.short})`);
    await select(page, 'Mid');
    assert.ok(Math.abs((await zoomNow(page)) - 1) < 0.001, `28 / 24 is under a quarter: it stays (zoom ${await zoomNow(page)})`);
    const w = await look(page, 'Wide');
    assert.ok(w.long > 250, `the wide band is over 250 px (${w.long}): 312 / ${w.long} is under 1.25`);
    await select(page, 'Wide');
    assert.ok(Math.abs((await zoomNow(page)) - 1) < 0.001, `its longer side would pass the stage: it stays (zoom ${await zoomNow(page)})`);
    await select(page, 'Logo');
    assert.ok(Math.abs((await zoomNow(page)) - 1) < 0.001, 'a logo already over 28 px stays');
    assert.strictEqual(await page.evaluate(() => window.__editor.st.closeUp || null), null);
    // (#340 part 8, the UX spec's table for question 13, "Only when it helps": the view moves only if the zoom takes the part OVER a floor it is
    // under, 12 px (its full look) or 28 px (its mark). On the sample the 1 mm line stays (a hairline shows no height on any screen) and the
    // band stays (13.5 px, already in its full look, and its width lets it reach 20 px at most: no mark).)
    // The 1 mm band across the page: its width lets it grow (312 / its length is over 1.25) but it reaches neither 12 nor 28 px: it stays.
    const b1 = await look(page, 'Band');
    assert.ok(b1.short < 3 && (360 - 48) / b1.long >= 1.25, `the 1 mm band is a hairline that could grow (${JSON.stringify(b1)})`);
    await select(page, 'Band');
    assert.ok(Math.abs((await zoomNow(page)) - 1) < 0.001, `the 1 mm line crosses no floor: it stays (zoom ${await zoomNow(page)})`);
    await clearSel(page);
    await page.evaluate(() => {
      const E = window.__editor; const c = E.canvas; const r = E.rects().trim;
      const sFit = c.viewportTransform[0] / E.st.zoom;
      // (a band across the page 13.5 px thick: in its full look already; its length lets it grow (312 / pageW) at most, under 28 px)
      const band = new fabric.Rect({ left: r.x, top: r.y + r.h * 0.7, width: r.w, height: 13.5 / sFit, fill: '#2a5d8f', strokeWidth: 0, name: 'Band13', originX: 'left', originY: 'top' });
      // (the biggest case: a long name across the sheet, 7 px high: its width's limit takes it over 12 px, its full look, short of 28)
      const lng = new fabric.Rect({ left: r.x + r.w * 0.05, top: r.y + r.h * 0.2, width: Math.min(r.w * 0.9, (312 / 1.9) / sFit), height: 7 / sFit, fill: '#1b2230', strokeWidth: 0, name: 'LongName', originX: 'left', originY: 'top' });
      c.add(band, lng);
    });
    const b13 = await look(page, 'Band13');
    const cap13 = (360 - 48) / b13.long;
    assert.ok(Math.abs(b13.short - 13.5) < 0.6 && cap13 >= 1.25 && b13.short * cap13 < 28, `a 13.5 px band that can grow ${cap13.toFixed(2)}x, to ${(b13.short * cap13).toFixed(1)} px (${JSON.stringify(b13)})`);
    await select(page, 'Band13');
    assert.ok(Math.abs((await zoomNow(page)) - 1) < 0.001, `already in its full look and it cannot reach 28 px: it stays (zoom ${await zoomNow(page)})`);
    await clearSel(page);
    const ln0 = await look(page, 'LongName');
    await select(page, 'LongName');
    const ln = await look(page, 'LongName');
    assert.ok(ln0.short < 12 && ln.zoom > 1.25, `a long name ${ln0.short.toFixed(1)} px high comes close (zoom ${ln.zoom})`);
    assert.ok(ln.long <= 360 - 48 + 1, `its longer side stops at the stage's width less 48 px (${ln.long})`);
    assert.ok(ln.short >= 12 - 0.5 && ln.short < 28, `over 12 px (its full look), under 28: the width was the limit (${ln.short})`);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5b 3 way back: empty paper and the phone\'s Back go back to the fit size; the whole-item button too, with the part still chosen and no new close-up', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv);
    await seed(page);
    await layer(page);
    await page.waitForTimeout(400);
    await select(page, 'name');
    assert.ok((await zoomNow(page)) > 1.25);
    await clearSel(page);
    assert.ok(Math.abs((await zoomNow(page)) - 1) < 0.001, `nothing chosen: the fit size (${await zoomNow(page)})`);
    // (a tap on empty paper, as a finger does it)
    await select(page, 'name');
    const zin = await zoomNow(page);
    assert.ok(zin > 1.25);
    await page.waitForFunction(() => !document.getElementById('overview').hidden, null, { timeout: 4000 });
    await wholeBtn(page).tap();
    await page.waitForTimeout(500);
    assert.ok(Math.abs((await zoomNow(page)) - 1) < 0.001, 'the whole sheet is back');
    assert.strictEqual((await look(page, 'name')).active, 'name', 'the part is still chosen');
    // (a re-render of the strip, a finger on the page that lifts: no close-up again for this part)
    await page.evaluate(() => { const E = window.__editor; E.canvas.fire('mouse:down:before'); E.canvas.fire('mouse:up'); E.canvas.fire('selection:updated'); });
    await page.waitForTimeout(500);
    assert.ok(Math.abs((await zoomNow(page)) - 1) < 0.001, 'no new close-up for the same part');
    // another part chosen: the rule works again
    await select(page, 'name2');
    assert.ok((await zoomNow(page)) > 1.25, 'another part comes close');
    // the phone's Back: the part is let go (#141's step), so the whole sheet is back
    await page.evaluate(() => history.back());
    await page.waitForTimeout(600);
    assert.strictEqual((await look(page, 'name2')).active, null, 'Back let the part go');
    assert.ok(Math.abs((await zoomNow(page)) - 1) < 0.001, `Back: the fit size (${await zoomNow(page)})`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5b 4 a pinch makes the zoom hers: choosing another part changes nothing; at the fit size again the rule works', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv);
    await seed(page);
    await layer(page);
    await page.waitForTimeout(400);
    await select(page, 'name');
    const z0 = await zoomNow(page);
    assert.ok(z0 > 1.25);
    // (a pinch that changes the zoom by less than 0.01: still hers)
    await pinch(page, 200, 200.4);
    const z1 = await zoomNow(page);
    assert.ok(Math.abs(z1 - z0) < 0.01, `a tiny pinch (${z0} -> ${z1})`);
    assert.strictEqual(await page.evaluate(() => window.__editor.st.closeUp || null), null, 'the close-up is no longer ours');
    await select(page, 'name2');
    assert.ok(Math.abs((await zoomNow(page)) - z1) < 0.001, `another part chosen after a pinch: nothing moves (${z1} -> ${await zoomNow(page)})`);
    // a bigger pinch too
    await pinch(page, 200, 240);
    const z2 = await zoomNow(page);
    await select(page, 'name');
    assert.ok(Math.abs((await zoomNow(page)) - z2) < 0.001, 'still hers after a bigger pinch');
    // back at the whole sheet by her own pinch: the rule works again
    await pinch(page, 400, 10);
    assert.ok((await zoomNow(page)) <= 1.01, `pinched out to the whole sheet (${await zoomNow(page)})`);
    await select(page, 'name2');
    assert.ok((await zoomNow(page)) > 1.25, 'a part chosen at the fit size comes close again');
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5b 5 a zoom she set herself before choosing: nothing moves', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv);
    await seed(page);
    await layer(page);
    await page.waitForTimeout(400);
    await page.evaluate(() => document.getElementById('zoom-in').click());
    await page.waitForTimeout(300);
    const z = await zoomNow(page);
    assert.ok(z > 1.2);
    await select(page, 'name');
    assert.ok(Math.abs((await zoomNow(page)) - z) < 0.001, `her zoom stays (${z} -> ${await zoomNow(page)})`);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5b 6 never on the Print layer, under 1,000 copies or on a computer', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    // Print layer
    let { ctx, page } = await open(browser, srv);
    await seed(page);
    await select(page, 'name');
    assert.ok(Math.abs((await zoomNow(page)) - 1) < 0.001, `the Print layer: nothing moves (${await zoomNow(page)})`);
    // the same part on the Finishes layer does come close (so the test is not an empty one)
    await layer(page);
    await select(page, 'name');
    assert.ok((await zoomNow(page)) > 1.25, 'on the Finishes layer it does');
    // under 1,000: the pack of 500 (a page opened at 500, and the same page lowered from 1,000 with the question answered yes)
    // (copies set as the quantity box does it: two lines of 250; no part has a finish yet, so no question is asked)
    await page.evaluate(() => { const E = window.__editor; E.st.qty = { white: { 250: 1 }, cream: { 250: 1 } }; E.canvas.fire('object:modified', { target: E.canvas.getObjects()[0] }); });
    await page.waitForTimeout(1500);
    assert.strictEqual(await page.evaluate(() => window.__editor.glossCfg().on), false, 'lowered to 500');
    assert.ok((await zoomNow(page)) <= 1.01, `lowered under 1,000 while close: the close-up is gone (${await zoomNow(page)})`);
    await ctx.close();
    ({ ctx, page } = await open(browser, srv, { size: '500' }));
    await seed(page);
    assert.strictEqual(await page.evaluate(() => window.__editor.glossCfg().on), false, 'under 1,000');
    await layer(page);
    await select(page, 'name');
    assert.ok(Math.abs((await zoomNow(page)) - 1) < 0.001, `under 1,000: nothing moves (${await zoomNow(page)})`);
    await ctx.close();
    // a computer
    ({ ctx, page } = await open(browser, srv, { phone: false }));
    await seed(page);
    await layer(page);
    await select(page, 'name');
    assert.ok(Math.abs((await zoomNow(page)) - 1) < 0.001, `a computer: nothing moves (${await zoomNow(page)})`);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5b 7 the product sheet drops the close-up; under "reduce motion" the zoom is at its value right after the tap', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    let { ctx, page } = await open(browser, srv);
    await seed(page);
    await layer(page);
    await page.waitForTimeout(400);
    await select(page, 'name');
    assert.ok((await zoomNow(page)) > 1.25);
    await page.evaluate(() => document.querySelector('[data-sheet="product"]').click());
    await page.waitForTimeout(800);
    assert.ok((await zoomNow(page)) <= 1.01, `the sheet dropped it (${await zoomNow(page)})`);
    assert.strictEqual(await page.evaluate(() => window.__editor.st.closeUp || null), null);
    await ctx.close();
    ({ ctx, page } = await open(browser, srv, { reduced: true }));
    assert.strictEqual(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true);
    await seed(page);
    await layer(page);
    await page.waitForTimeout(400);
    // the zoom is at its value in the same turn as the choice (no frame in between): read it before any wait
    const z = await page.evaluate(() => { const E = window.__editor; E.canvas.discardActiveObject(); E.canvas.setActiveObject(E.canvas.getObjects().find((o) => o.name === 'name')); E.canvas.fire('selection:created'); return { zoom: E.st.zoom, closeUp: E.st.closeUp, cw: E.canvas.getWidth() }; });
    assert.ok(z.zoom > 1.25 && z.closeUp === z.zoom, `the zoom is at its value at once (${JSON.stringify(z)})`);
    const tr = await page.evaluate(() => { const st = document.getElementById('stage'); const cs = getComputedStyle(st); const wr = getComputedStyle(window.__editor.canvas.wrapperEl); return { st: cs.transitionDuration, wr: wr.transitionDuration, sb: cs.scrollBehavior }; });
    assert.ok(/^0s(, 0s)*$/.test(tr.st) && /^0s(, 0s)*$/.test(tr.wr) && tr.sb !== 'smooth', `no transition on the stage or the canvas: ${JSON.stringify(tr)}`);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5b 8 pictures: f07a (fit) and f07b (close on the name)', { timeout: 300000, skip: !SHOTS }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv);
    await seed(page, { nameShort: 12 });
    await layer(page);
    await page.waitForTimeout(400);
    // fit: the part chosen with the close-up held back (the rule's other side, for the "a" picture)
    await page.evaluate(() => { const E = window.__editor; const o = E.canvas.getObjects().find((x) => x.name === 'name'); E.st.closeDone = o; E.canvas.setActiveObject(o); E.canvas.requestRenderAll(); });
    await page.waitForTimeout(600);
    await shot(page, 'f07a');
    await page.evaluate(() => { const E = window.__editor; E.canvas.discardActiveObject(); });
    await page.waitForTimeout(300);
    await select(page, 'name');
    await page.waitForTimeout(500);
    await shot(page, 'f07b');
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});
