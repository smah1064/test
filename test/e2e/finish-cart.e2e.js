'use strict';

/*
 * #340 F6b (Part 6 of the approved build file; Management, 6 Dec 2026: "Yes and do recommended for all"): the checks before the cart, per finish,
 * in a real browser. Arabic phone 360 x 740 and English computer 1366 x 768, letterheads and folders:
 *  1. each check at its boundary (text in pt, a line, a gap, two finishes too close, two on top of each other, the edge, the folder's spine, a big
 *     solid area, soft parts, a finish-only part over a photo, white foil on white paper, a finish no longer on offer, a part waiting for its finish),
 *     its words in both languages, "first three, then n more";
 *  2. a stop blocks "Add to cart": the Finishes layer opens, the first red part is chosen, the red toast, the chip red; fixed, it goes;
 *  3. warnings: the dialog lists them, "add anyway" sends design.clientChecks with the `pf.finish*` ids and numbers;
 *  4. the check sheet's order on a phone (meter rows, list, legend), and the black card's «جاهز للتنفيذ»;
 *  5. the cart entry: color.id and finishes[] with prices that add up (and equal the server's quote); an item without finishes unchanged.
 * Run: PREVIEW_LOCK=off node --test test/e2e/finish-cart.e2e.js   (F6_SHOTS=<folder> writes f28-ar-360.png and f29-ar-360.png)
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadPlaywright, startServer } = require('./helpers');

const launch = () => loadPlaywright().chromium.launch();
const SHOTS = process.env.F6_SHOTS || '';
const settle = (page, ms = 450) => page.waitForTimeout(ms);
const stripMarks = (s) => String(s).replace(/[⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();

/** The editor in a language and on a phone or a computer, 1,000 copies; `ask: true` leaves the "please check" dialog for the test to answer. */
async function open(browser, srv, { product = 'letterhead', lang = 'en', phone = false, ask = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? 740 : 768 }, deviceScaleFactor: SHOTS ? 2 : 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript(([l, a]) => {
    try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ }
    if (!a) {
      document.addEventListener('DOMContentLoaded', () => {
        const box = document.getElementById('check-ask');
        if (box) new MutationObserver(() => { if (!box.hidden) document.getElementById('check-ask-add').click(); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
      });
    }
  }, [lang, ask]);
  const page = await ctx.newPage();
  page.errors = [];
  page.posts = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('request', (rq) => { if (rq.method() === 'POST' && /\/api\/designs$/.test(rq.url())) page.posts.push(JSON.parse(rq.postData())); });
  await page.goto(`${srv.base}/editor?product=${product}`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelector('#sizes [data-size="1000"]').click());
  await page.waitForFunction(() => window.__editor.st.sizeId === '1000');
  if (product === 'folders') await page.evaluate(() => { const b = document.querySelector('#prod-options [data-opt="lamination"][data-choice="matte"]'); if (b) b.click(); });
  await page.waitForTimeout(400);
  await page.evaluate(() => window.__editor.setFinishLayer(true));
  await settle(page, 300);
  return { ctx, page };
}
/** A text with a finish: `pt` is its size in points (the font size, as POD_GLOSS.textPt reads it); `x`, `y` in mm from the trim's corner. */
const addText = (page, name, { pass = 'spotuv', pt = 20, x = 30, y = 60, text, fx = null } = {}) => page.evaluate(({ name, pass, pt, x, y, text, fx }) => {
  const E = window.__editor; const R = E.rects(); const mm = R.u / 25.4;
  const ar = localStorage.getItem('pod-lang') === 'ar';
  const o = new fabric.IText(text || (ar ? 'اسم' : 'Hello'), { left: R.trim.x + x * mm, top: R.trim.y + y * mm, originX: 'left', originY: 'top', fontFamily: ar ? 'Cairo' : 'Montserrat', fill: '#1b2230', fontSize: (pt * R.u) / 72, name, textFx: fx });
  E.canvas.add(o);
  if (pass) E.setFinish(o, pass);
  E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: o });
}, { name, pass, pt, x, y, text, fx });
/** A finish-only rectangle in mm from the trim's corner (`pass: null` leaves it waiting for its finish); `extra` sets more on the object. */
const addBox = (page, name, { pass = 'spotuv', x = 40, y = 60, w = 20, h = 10, extra = null } = {}) => page.evaluate(({ name, pass, x, y, w, h, extra }) => {
  const E = window.__editor; const R = E.rects(); const mm = R.u / 25.4;
  const o = new fabric.Rect({ left: R.trim.x + x * mm, top: R.trim.y + y * mm, width: w * mm, height: h * mm, fill: '#d6451f', strokeWidth: 0, originX: 'left', originY: 'top', name });
  o.finishOnly = true; if (pass) o.finish = pass;
  if (extra) Object.assign(o, extra);
  E.canvas.add(o); E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: o });
}, { name, pass, x, y, w, h, extra });
const clear = (page) => page.evaluate(() => {
  const E = window.__editor;
  E.canvas.getObjects().slice().forEach((o) => E.canvas.remove(o));
  E.canvas.fire('object:modified', { target: null });
});
const run = (page) => page.evaluate(() => { const r = window.__editor.finishIssues(); return { stops: r.stops, issues: r.issues.map((i) => ({ key: i.key, stop: i.stop, level: i.level, text: i.text, params: i.params, pass: i.pass || null })) }; });
const keysOf = (r) => r.issues.map((i) => i.key);
const one = (r, key) => r.issues.find((i) => i.key === key);
const noRaw = (r, msg) => assert.ok(r.issues.every((i) => i.text && !/\{[a-z]+\}/i.test(i.text) && !/^(finish|gloss|black)\./.test(i.text)), `${msg}: words, no raw keys or {holes}: ${JSON.stringify(r.issues.map((i) => i.text))}`);

for (const [lang, phone, product] of [['ar', true, 'letterhead'], ['en', false, 'letterhead'], ['ar', true, 'folders'], ['en', false, 'folders']]) {
  test(`#340 F6b the checks at their boundaries, per kind (${product}, ${lang === 'ar' ? 'Arabic phone 360' : 'English computer 1366'})`, { timeout: 420000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { product, lang, phone });
      const words = lang === 'ar'
        ? { textStop: 'صغير أوي على', textWarn: 'ممكن مايطلعش واضح', line: 'خط', gap: 'الفاصل بين', mix: 'بتشطيبين مختلفين', overlap: 'فوق بعض بتشطيبين', edge: 'قريب من الحافة', fold: 'على الطيّة', big: 'مساحة كبيرة مصمتة', soft: 'التشطيب دايمًا كامل', photo: 'فوق صورة', white: 'فويل أبيض', off: 'مش متاح دلوقتي', waiting: 'لسه من غير تشطيب', more: 'حاجة تانية زي دي' }
        : { textStop: 'is too small for', textWarn: 'may not come out clear', line: 'The line of', gap: 'The gap between', mix: 'have different finishes', overlap: 'on top of each other', edge: 'too close to the edge', fold: 'is on the fold', big: 'A big solid area', soft: 'A finish is always solid', photo: 'is over a photo', white: 'white foil on', off: "isn't available now", waiting: 'has no finish yet', more: 'more like this' };
      // The spine of a folder is x 210 to 230 mm, so a letterhead's and a folder's free places differ: the parts sit on the left panel's middle.
      const X = product === 'folders' ? 40 : 30;
      const passes = ['spotuv', 'raisedgloss', 'raisedfoil-gold', 'hotfoil-gold'];
      // Text in points: 9.9 stops, 10 and 11.9 warn, 12 is fine, for every kind. Then the Arabic floor as a number of its own (the page's copy of the rules).
      for (const pass of passes) {
        for (const [pt, key] of [[9.9, 'finish.check.textStop'], [10, 'finish.check.textWarn'], [11.9, 'finish.check.textWarn'], [12, null]]) {
          await clear(page);
          await addText(page, 'T', { pass, pt, x: X });
          const r = await run(page);
          assert.deepStrictEqual(keysOf(r).filter((k) => /text/.test(k)), key ? [key] : [], `${product} ${pass} ${pt} pt: ${JSON.stringify(keysOf(r))}`);
          if (key) { noRaw(r, `${pass} ${pt}`); assert.ok(stripMarks(one(r, key).text).includes(words[key === 'finish.check.textStop' ? 'textStop' : 'textWarn']), one(r, key).text); assert.strictEqual(one(r, key).stop, key === 'finish.check.textStop'); }
        }
      }
      await clear(page);
      await page.evaluate(() => { window.POD_GLOSS.SETTINGS.textStopPtArabic = 12; });
      await addText(page, 'Ar', { pass: 'hotfoil-gold', pt: 11, x: X, text: 'منة حسن' });
      await addText(page, 'La', { pass: 'hotfoil-gold', pt: 11, x: X, y: 90, text: 'Menna' });
      const fl = await run(page);
      assert.deepStrictEqual(fl.issues.map((i) => [i.key, i.params.name.replace(/[⁦-⁩«»“”]/g, '')]).sort(), [['finish.check.textStop', 'منة حسن'], ['finish.check.textWarn', 'Menna']], 'the Arabic text reads the Arabic floor, the Latin one its own');
      await page.evaluate(() => { window.POD_GLOSS.SETTINGS.textStopPtArabic = 10; });

      // A line: thinner than 0.5 mm stops, thinner than 1 mm warns, 1 mm is fine (a finish-only bar's thin side).
      for (const [mm, key] of [[0.4, 'finish.check.lineStop'], [0.8, 'finish.check.lineWarn'], [1.2, null]]) {
        await clear(page);
        await addBox(page, 'Rule', { pass: 'hotfoil-silver', x: X, y: 100, w: 60, h: mm });
        const r = await run(page);
        assert.deepStrictEqual(keysOf(r).filter((k) => /line/.test(k)), key ? [key] : [], `${mm} mm: ${JSON.stringify(keysOf(r))}`);
        if (key) { noRaw(r, 'line'); assert.ok(stripMarks(one(r, key).text).includes(words.line)); }
      }

      // Two areas of one finish 1.5 mm apart warn (gap); of two finishes, or two foil colours, mixGap; 2 mm is fine; on top of each other is a stop.
      const pair = async (pa, pb, gap) => { await clear(page); await addBox(page, 'A', { pass: pa, x: X, y: 60, w: 20, h: 10 }); await addBox(page, 'B', { pass: pb, x: X + 20 + gap, y: 60, w: 20, h: 10 }); return run(page); };
      let r = await pair('spotuv', 'spotuv', 1.5);
      assert.deepStrictEqual(keysOf(r).filter((k) => /gap|mix/i.test(k)), ['finish.check.gap']); noRaw(r, 'gap');
      assert.ok(stripMarks(one(r, 'finish.check.gap').text).includes(words.gap));
      assert.strictEqual(one(r, 'finish.check.gap').stop, false);
      for (const [pa, pb] of [['spotuv', 'hotfoil-gold'], ['raisedfoil-gold', 'raisedfoil-silver']]) {
        r = await pair(pa, pb, 1.5);
        assert.deepStrictEqual(keysOf(r).filter((k) => /gap|mix/i.test(k)), ['finish.check.mixGap'], `${pa} / ${pb}`); noRaw(r, 'mixGap');
        assert.ok(stripMarks(one(r, 'finish.check.mixGap').text).includes(words.mix));
        assert.strictEqual(one(r, 'finish.check.mixGap').stop, false, 'a warning, not a stop');
        { const q = await pair(pa, pb, 2.2); assert.deepStrictEqual(keysOf(q).filter((k) => /gap|mix/i.test(k)), [], '2.2 mm apart is fine: ' + pa + ' ' + pb + ' ' + JSON.stringify(q.issues.map((i) => i.params))); }
      }
      r = await pair('spotuv', 'hotfoil-gold', -8); // 8 mm of B over A
      assert.deepStrictEqual(keysOf(r).filter((k) => /overlap/.test(k)), ['finish.check.overlap']); noRaw(r, 'overlap');
      assert.strictEqual(one(r, 'finish.check.overlap').stop, true);
      assert.ok(stripMarks(one(r, 'finish.check.overlap').text).includes(words.overlap));
      r = await pair('spotuv', 'spotuv', -8);
      assert.deepStrictEqual(keysOf(r).filter((k) => /overlap/.test(k)), [], 'the same finish twice is one area');

      // The edge band: inside stops; exactly on its line is fine. The folder's spine too.
      const band = await page.evaluate(() => window.POD_GLOSS.zones({ id: window.__editor.st.product.id, safeIn: window.__editor.st.product.safeIn, sides: window.__editor.st.product.sides.map((s) => window.__editor.sideDef(s.id)) }, 'front')[0].rects[0].h);
      for (const [x, key] of [[band - 0.5, 'finish.check.edge'], [band, null], [band + 0.1, null]]) {
        await clear(page);
        await addBox(page, 'E', { pass: 'raisedgloss', x, y: 100, w: 20, h: 10 });
        r = await run(page);
        assert.deepStrictEqual(keysOf(r).filter((k) => /edge/.test(k)), key ? [key] : [], `x ${x}: ${JSON.stringify(keysOf(r))}`);
        if (key) { noRaw(r, 'edge'); assert.ok(stripMarks(one(r, key).text).includes(words.edge)); assert.strictEqual(one(r, key).stop, true); }
      }
      if (product === 'folders') {
        const fold = await page.evaluate(() => { const E = window.__editor; const p = E.st.product; return window.POD_GLOSS.zones({ id: p.id, safeIn: p.safeIn, sides: p.sides.map((s) => E.sideDef(s.id)) }, 'front').find((z) => z.kind === 'fold').rect; });
        await clear(page);
        await addBox(page, 'Spine', { pass: 'hotfoil-gold', x: fold.x - 5, y: 100, w: 10, h: 10 });
        r = await run(page);
        assert.deepStrictEqual(keysOf(r).filter((k) => /fold/.test(k)), ['finish.check.fold']); noRaw(r, 'fold');
        assert.ok(stripMarks(one(r, 'finish.check.fold').text).includes(words.fold));
        await clear(page);
        await addBox(page, 'Spine', { pass: 'hotfoil-gold', x: fold.x - 10.5, y: 100, w: 10, h: 10 });
        assert.deepStrictEqual(keysOf(await run(page)).filter((k) => /fold/.test(k)), [], 'ends on the band\'s line: fine');
      }

      // A big solid area (over 25 x 25 mm both ways) warns.
      await clear(page);
      await addBox(page, 'Big', { pass: 'raisedfoil-gold', x: X, y: 60, w: 26, h: 26 });
      r = await run(page);
      assert.deepStrictEqual(keysOf(r).filter((k) => /big/.test(k)), ['finish.check.big']); noRaw(r, 'big');
      assert.ok(stripMarks(one(r, 'finish.check.big').text).includes(words.big));
      await clear(page);
      await addBox(page, 'Big', { pass: 'raisedfoil-gold', x: X, y: 60, w: 24, h: 30 });
      assert.deepStrictEqual(keysOf(await run(page)).filter((k) => /big/.test(k)), []);

      // Soft parts: a gradient, a shadow, see-through: a stop under every finish; a text style under a clear gloss, not under a foil.
      await clear(page);
      await addBox(page, 'Grad', { pass: 'hotfoil-gold', x: X, y: 60 });
      await page.evaluate(() => {
        const E = window.__editor; const o = E.canvas.getObjects().find((x) => x.name === 'Grad');
        if (o) { o.set('fill', new fabric.Gradient({ type: 'linear', coords: { x1: 0, y1: 0, x2: 100, y2: 0 }, colorStops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }] })); E.canvas.fire('object:modified', { target: o }); }
      });
      r = await run(page);
      assert.deepStrictEqual(keysOf(r).filter((k) => /soft/.test(k)), ['finish.check.soft']); noRaw(r, 'soft');
      assert.ok(stripMarks(one(r, 'finish.check.soft').text).includes(words.soft));
      assert.strictEqual(one(r, 'finish.check.soft').stop, true);
      await clear(page);
      await addBox(page, 'Faint', { pass: 'spotuv', x: X, y: 60, extra: { opacity: 0.5 } });
      assert.deepStrictEqual(keysOf(await run(page)).filter((k) => /soft/.test(k)), ['finish.check.soft'], 'see-through');
      await clear(page);
      await addText(page, 'Styled', { pass: 'spotuv', pt: 30, x: X, fx: 'sunset' });
      assert.deepStrictEqual(keysOf(await run(page)).filter((k) => /soft/.test(k)), ['finish.check.soft'], 'a gradient style under a clear gloss');
      await clear(page);
      await addText(page, 'Styled', { pass: 'hotfoil-gold', pt: 30, x: X, fx: 'sunset' });
      assert.deepStrictEqual(keysOf(await run(page)).filter((k) => /soft/.test(k)), [], 'under a foil the style is drawn plain');
      await clear(page);
      await addText(page, 'Outlined', { pass: 'spotuv', pt: 30, x: X, fx: 'outline' });
      assert.deepStrictEqual(keysOf(await run(page)).filter((k) => /soft/.test(k)), [], 'outline stays under a clear gloss');

      // A finish-only part over a photo stops.
      await clear(page);
      await page.evaluate(async () => {
        const E = window.__editor; const R = E.rects(); const mm = R.u / 25.4;
        const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200; const x = cv.getContext('2d'); const g = x.createLinearGradient(0, 0, 200, 200); g.addColorStop(0, '#e8b88a'); g.addColorStop(1, '#6f8fb5'); x.fillStyle = g; x.fillRect(0, 0, 200, 200);
        await new Promise((res) => fabric.Image.fromURL(cv.toDataURL('image/png'), (i) => { i.set({ left: R.trim.x + 30 * mm, top: R.trim.y + 100 * mm, originX: 'left', originY: 'top', scaleX: (40 * mm) / 200, scaleY: (40 * mm) / 200, name: 'Photo' }); E.canvas.add(i); res(); }));
      });
      await addBox(page, 'OnPhoto', { pass: 'hotfoil-gold', x: X + 5, y: 105, w: 10, h: 10 });
      r = await run(page);
      assert.deepStrictEqual(keysOf(r).filter((k) => /photo/.test(k)), ['finish.check.photo']); noRaw(r, 'photo');
      assert.ok(stripMarks(one(r, 'finish.check.photo').text).includes(words.photo));
      assert.strictEqual(one(r, 'finish.check.photo').stop, true);
      // Management 6 Dec 2026 ("Gloss OK, foil stopped"): the same part in flat gloss or 3D raised gloss over the photo is allowed.
      for (const pass of ['spotuv', 'raisedgloss']) {
        await page.evaluate((ps) => { const E = window.__editor; E.setFinish(E.canvas.getObjects().find((o) => o.name === 'OnPhoto'), ps); }, pass);
        assert.deepStrictEqual(keysOf(await run(page)).filter((k) => /photo/.test(k)), [], pass + ' over a photo: no check');
      }
      await page.evaluate(() => { const E = window.__editor; E.setFinish(E.canvas.getObjects().find((o) => o.name === 'OnPhoto'), 'raisedfoil-gold'); });
      assert.deepStrictEqual(keysOf(await run(page)).filter((k) => /photo/.test(k)), ['finish.check.photo'], 'any foil stops');

      // White foil on white paper warns; gold does not.
      await clear(page);
      await addText(page, 'W', { pass: 'hotfoil-white', pt: 30, x: X });
      r = await run(page);
      assert.deepStrictEqual(keysOf(r).filter((k) => /white/.test(k)), ['finish.check.white']); noRaw(r, 'white');
      assert.ok(stripMarks(one(r, 'finish.check.white').text).includes(words.white));
      assert.strictEqual(one(r, 'finish.check.white').stop, false);
      await clear(page);
      await addText(page, 'G', { pass: 'hotfoil-gold', pt: 30, x: X });
      assert.deepStrictEqual(keysOf(await run(page)).filter((k) => /white/.test(k)), []);

      // A finish no longer on offer (an old draft), or not on this paper, stops once per finish, naming its parts.
      await clear(page);
      await addText(page, 'Old', { pass: 'hotfoil-gold', pt: 30, x: X });
      await page.evaluate(() => { const E = window.__editor; E.canvas.getObjects()[0].finish = 'raisedfoil-bronze'; });
      r = await run(page);
      assert.deepStrictEqual(keysOf(r).filter((k) => /off/.test(k)), ['finish.check.off']);
      assert.ok(stripMarks(one(r, 'finish.check.off').text).includes(words.off), one(r, 'finish.check.off').text);
      assert.strictEqual(one(r, 'finish.check.off').stop, true);
      if (product === 'folders') {
        await clear(page);
        await addText(page, 'Kraft', { pass: 'raisedfoil-gold', pt: 30, x: X });
        await page.evaluate(() => { window.__editor.st.colorId = 'kraft'; });
        r = await run(page);
        assert.deepStrictEqual(keysOf(r).filter((k) => /off/.test(k)), ['finish.check.off'], 'raised foil does not go on kraft (an old draft)');
        await page.evaluate(() => { window.__editor.st.colorId = 'matte'; });
      }

      // A part waiting for its finish stops, with its own line and nothing else said of it.
      await clear(page);
      await addBox(page, 'Waiting', { pass: null, x: X, y: 60 });
      r = await run(page);
      assert.deepStrictEqual(keysOf(r), ['finish.check.waiting']); noRaw(r, 'waiting');
      assert.ok(stripMarks(r.issues[0].text).includes(words.waiting));
      assert.strictEqual(r.stops, 1);

      // First three of a kind, then «و٢ حاجة تانية زي دي».
      await clear(page);
      for (let k = 0; k < 5; k++) await addText(page, 'S' + k, { pass: 'hotfoil-gold', pt: 8, x: X, y: 50 + k * 15 });
      r = await run(page);
      assert.deepStrictEqual(keysOf(r), ['finish.check.textStop', 'finish.check.textStop', 'finish.check.textStop', 'gloss.check.more']);
      assert.ok(stripMarks(r.issues[3].text).includes(words.more), r.issues[3].text);
      assert.strictEqual(r.stops, 5, 'the toast counts the stops before grouping');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });
}

test('#340 F6b a stop blocks add to cart: the layer opens, the first red part is chosen, the red toast, the chip red; fixed, it goes (Arabic phone, letterhead)', { timeout: 420000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true });
    await addText(page, 'Fine', { pass: 'hotfoil-gold', pt: 30, x: 40, y: 80 });
    await addBox(page, 'Edge', { pass: 'spotuv', x: 1, y: 150, w: 20, h: 10 }); // in the edge band: a stop
    await addBox(page, 'Wait', { pass: null, x: 60, y: 200, w: 20, h: 10 }); // and one waiting for its finish: a stop too
    await page.evaluate(() => { window.__editor.setFinishLayer(false); window.__editor.canvas.discardActiveObject(); });
    await settle(page, 400);
    await page.evaluate(() => { document.querySelectorAll('#toast-root .toast').forEach((n) => n.remove()); });
    await page.click('#add-to-cart');
    await page.waitForSelector('#toast-root .toast', { timeout: 30000 });
    const toast = stripMarks(await page.textContent('#toast-root'));
    assert.match(toast, /في حاجتين في تشطيبات الورقة لازم يتصلّحوا قبل ما تضيف للسلة/, toast);
    assert.ok(await page.evaluate(() => document.querySelector('#toast-root .toast.error, #toast-root .toast[data-kind="error"], #toast-root .toast.bad') !== null || /error|bad/.test(document.querySelector('#toast-root .toast').className)), 'the toast is red');
    const st = await page.evaluate(() => { const E = window.__editor; const a = E.canvas.getActiveObject(); return { layer: E.st.glossLayer, active: a && a.name, chip: document.getElementById('check-chip').className, posts: 0 }; });
    assert.strictEqual(st.layer, true, 'the Finishes layer opened');
    assert.strictEqual(st.active, 'Edge', 'the first red part is chosen (the issues\' order)');
    assert.match(st.chip, /bad/, 'the chip is red');
    // (#340 F6b review, picture f29: the jump shows the WHOLE page with the red part chosen. F5's close-up had come close onto this small
    // part and left it out of sight, the page empty.)
    await settle(page, 600);
    const v = await page.evaluate(() => {
      const E = window.__editor; const c = E.canvas; const o = c.getActiveObject(); const b = o.getBoundingRect(true, true); const vt = c.viewportTransform;
      const wr = c.wrapperEl.getBoundingClientRect(); const left = wr.left + b.left * vt[0] + vt[4]; const top = wr.top + b.top * vt[3] + vt[5];
      const stg = document.getElementById('stage').getBoundingClientRect(); const pill = document.getElementById('method-pill');
      return { zoom: E.st.zoom, closeUp: E.st.closeUp || null, active: o.name, left, top, right: left + b.width * vt[0], bottom: top + b.height * vt[3], roomTop: Math.max(stg.top, pill && !pill.hidden ? pill.getBoundingClientRect().bottom : 0), roomBottom: stg.bottom };
    });
    assert.ok(v.zoom <= 1.01 && v.closeUp === null, `the whole page, no close-up: ${JSON.stringify(v)}`);
    assert.ok(v.active === 'Edge' && v.top >= v.roomTop - 1 && v.bottom <= v.roomBottom + 1 && v.left >= -1 && v.right <= 361, `the red part is in sight: ${JSON.stringify(v)}`);
    assert.strictEqual(page.posts.length, 0, 'nothing was sent');
    assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]').length), 0);
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, 'f29-ar-360.png') }); }
    // The part waiting: the stop outline and `finish.pickOne` first under the cards.
    await page.evaluate(() => { const E = window.__editor; E.canvas.setActiveObject(E.canvas.getObjects().find((o) => o.name === 'Wait')); E.canvas.fire('selection:created'); E.canvas.requestRenderAll(); });
    await settle(page, 400);
    assert.match(await page.textContent('#el-strip .finish-pickone'), /اختار تشطيب للجزء ده/);
    assert.ok(await page.evaluate(() => window.__editor.st.finWaiting.size === 1), 'the waiting part is outlined as a problem part');
    // Fix both: move the edge part inside, give the waiting one a finish: add to cart goes through.
    await page.evaluate(() => {
      const E = window.__editor; const mm = E.rects().u / 25.4;
      const e = E.canvas.getObjects().find((o) => o.name === 'Edge'); e.set({ left: E.rects().trim.x + 40 * mm }); e.setCoords();
      E.setFinish(E.canvas.getObjects().find((o) => o.name === 'Wait'), 'spotuv');
      E.canvas.fire('object:modified', { target: e });
    });
    await settle(page, 500);
    await page.evaluate(() => document.querySelector('#toast-root').innerHTML = '');
    // (Warnings may remain: the test page answers "add anyway".)
    await page.evaluate(() => { const box = document.getElementById('check-ask'); new MutationObserver(() => { if (!box.hidden) document.getElementById('check-ask-add').click(); }).observe(box, { attributes: true, attributeFilter: ['hidden'] }); });
    await page.click('#add-to-cart');
    await page.waitForURL(/\/cart/, { timeout: 90000 });
    assert.strictEqual(page.posts.length, 1);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

for (const [lang, phone] of [['ar', true], ['en', false]]) {
  test(`#340 F6b warnings: the dialog lists them and "add anyway" sends the pf.finish* ids with numbers (${lang === 'ar' ? 'Arabic phone' : 'English computer'}, letterhead)`, { timeout: 420000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone, ask: true });
      await addText(page, 'Small', { pass: 'hotfoil-gold', pt: 11, x: 40, y: 60 });
      await addBox(page, 'Box', { pass: 'spotuv', x: 40, y: 72, w: 30, h: 10 }); // 1 mm under the text's box? the text is ~4 mm high: a mix gap
      await addBox(page, 'Big', { pass: 'raisedfoil-gold', x: 40, y: 120, w: 30, h: 30 });
      await addBox(page, 'Twin1', { pass: 'raisedgloss', x: 100, y: 120, w: 15, h: 10 });
      await addBox(page, 'Twin2', { pass: 'raisedgloss', x: 116.2, y: 120, w: 15, h: 10 });
      await addText(page, 'White', { pass: 'hotfoil-white', pt: 30, x: 40, y: 200 });
      const r = await run(page);
      const want = ['finish.check.big', 'finish.check.gap', 'finish.check.textWarn', 'finish.check.white'];
      for (const k of want) assert.ok(keysOf(r).includes(k), `${k} in ${JSON.stringify(keysOf(r))}`);
      assert.strictEqual(r.stops, 0, JSON.stringify(r.issues.filter((i) => i.stop).map((i) => i.key)));
      await page.click('#add-to-cart');
      await page.waitForSelector('#check-ask:not([hidden])', { timeout: 60000 });
      const lines = (await page.locator('#check-ask-list li').allTextContents()).map(stripMarks);
      assert.ok(lines.length >= 4, JSON.stringify(lines));
      assert.ok(lines.every((l) => !/\{[a-z]+\}|finish\.check/.test(l)), JSON.stringify(lines));
      assert.strictEqual(page.posts.length, 0, 'nothing sent while asking');
      await page.click('#check-ask-add');
      await page.waitForURL(/\/cart/, { timeout: 90000 });
      const cc = page.posts[0].clientChecks.filter((c) => /^(finish|black)/.test(c.id));
      const ids = [...new Set(cc.map((c) => c.id))].sort();
      for (const id of ['finishBig', 'finishGap', 'finishText', 'finishWhite']) assert.ok(ids.includes(id), `${id} in ${ids}`);
      assert.ok(cc.every((c) => c.level === 'warn' && c.side === 'front'));
      const text = cc.find((c) => c.id === 'finishText');
      assert.strictEqual(typeof text.params.pt, 'number'); assert.ok(text.params.pt >= 10 && text.params.pt < 12); assert.strictEqual(text.params.min, 12);
      assert.ok(typeof text.params.finish === 'string' && text.params.finish.length && typeof text.params.name === 'string' && !/[“”«»]/.test(text.params.name), JSON.stringify(text.params));
      const gap = cc.find((c) => c.id === 'finishGap');
      assert.ok(gap.params.mm > 0 && gap.params.mm < 2 && gap.params.min === 2 && typeof gap.params.finish === 'string' && typeof gap.params.a === 'string', JSON.stringify(gap.params));
      const big = cc.find((c) => c.id === 'finishBig');
      assert.deepStrictEqual([big.params.w, big.params.h], [30, 30]);
      assert.ok(typeof big.params.finish === 'string');
      assert.deepStrictEqual(Object.keys(cc.find((c) => c.id === 'finishWhite').params), ['name']);
      // The server keeps them and the proof holds them.
      const entry = await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
      const proof = await (await fetch(`${srv.base}/api/designs/${entry.designId}/proof`)).json();
      assert.ok(proof.preflight.checks.some((c) => c.id === 'finishText'), JSON.stringify(proof.preflight.checks.map((c) => c.id)));
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });
}

test('#340 F6b the check sheet on a phone: the meter rows, then the list, then the legend; the black card reads «جاهز للتنفيذ» (Arabic phone 360 x 740)', { timeout: 420000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true, product: 'folders' });
    await addText(page, 'Tiny', { pass: 'spotuv', pt: 8, x: 40, y: 60 });
    await addText(page, 'Gold', { pass: 'hotfoil-gold', pt: 30, x: 40, y: 120 });
    await addBox(page, 'Edge', { pass: 'raisedgloss', x: 1, y: 200, w: 20, h: 10 });
    await settle(page, 600);
    await page.click('#check-chip');
    await page.waitForSelector('#sec-check', { state: 'visible' });
    await settle(page, 500);
    const y = await page.evaluate(() => {
      const top = (sel) => { const e = document.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().top) : null; };
      return { meter: top('#sec-check .gloss-meter'), list: top('#check-list'), legend: top('#check-legend'), rows: document.querySelectorAll('#sec-check .gm-item').length, none: document.getElementById('check-legend').textContent, uses: [...document.querySelectorAll('#check-legend .finish-legend-use')].map((l) => l.dataset.legendPass), marks: [...document.querySelectorAll('#check-list li')].map((l) => Boolean(l.querySelector('.finish-mark'))) };
    });
    assert.ok(y.meter !== null && y.list !== null && y.legend !== null, JSON.stringify(y));
    assert.ok(y.meter < y.list && y.list < y.legend, `meter, list, legend in that order: ${JSON.stringify(y)}`);
    assert.strictEqual(y.rows, 3, 'one meter row per finish in use');
    assert.ok(y.none.includes('ممنوع التشطيبات هنا'));
    assert.deepStrictEqual(y.uses, ['spotuv', 'raisedgloss', 'hotfoil-gold'], 'one legend entry per finish in use, none for the unused');
    assert.ok(y.marks.length >= 2 && y.marks.every(Boolean), `each finish line starts with its mark: ${JSON.stringify(y.marks)}`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    if (SHOTS) {
      // (the setup's toasts are not part of picture f28: cleared before the shot, no assert changed)
      await page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((n) => n.remove()));
      fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, 'f28-ar-360.png') });
    }
    // The black card: nothing wrong reads «جاهز للتنفيذ»; any other paper «جاهز للطباعة».
    await page.click('#sheet-close').catch(() => {});
    await clear(page);
    await addText(page, 'Foil', { pass: 'hotfoil-gold', pt: 30, x: 40, y: 100 });
    await page.evaluate(() => window.__editor.setFinishLayer(false));
    await settle(page, 400);
    assert.match(await page.textContent('#check-chip'), /جاهز للطباعة/);
    await page.evaluate(() => { window.__editor.st.colorId = window.__editor.st.product.finishes.blackCard; window.__editor.canvas.fire('object:modified', { target: null }); });
    await settle(page, 600);
    assert.match(await page.textContent('#check-chip'), /جاهز للتنفيذ/);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

for (const product of ['letterhead', 'folders']) {
  test(`#340 F6b the cart entry: color.id and finishes with prices that add up and equal the server's quote; an item without finishes is unchanged (${product}, English computer)`, { timeout: 420000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      // With finishes.
      const { ctx, page } = await open(browser, srv, { product, lang: 'en' });
      await addText(page, 'Gold', { pass: 'hotfoil-gold', pt: 30, x: 40, y: 60 });
      await addBox(page, 'Gloss', { pass: 'spotuv', x: 40, y: 120, w: 20, h: 10 });
      await addBox(page, 'Raised', { pass: 'raisedgloss', x: 40, y: 150, w: 20, h: 10 });
      const total = await page.evaluate(() => window.__editor.finState().total);
      await page.click('#add-to-cart');
      await page.waitForURL(/\/cart/, { timeout: 90000 });
      const entry = await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
      assert.ok(entry.color && typeof entry.color.id === 'string' && entry.color.id, JSON.stringify(entry.color));
      assert.strictEqual(entry.color.id, product === 'folders' ? 'matte' : 'white');
      assert.deepStrictEqual(entry.finishes.map((f) => f.pass), ['spotuv', 'raisedgloss', 'hotfoil-gold'], 'in the fixed order of the passes');
      for (const f of entry.finishes) { assert.strictEqual(typeof f.price, 'number'); assert.ok(f.name.en && f.name.ar, JSON.stringify(f)); }
      assert.deepStrictEqual(entry.finishes.map((f) => f.name.en), ['Flat gloss', '3D raised gloss', 'Hot foil, gold']);
      assert.deepStrictEqual(entry.finishes.map((f) => f.name.ar), ['لمعة مسطّحة', 'لمعة بارزة 3D', 'بصمة فويل ذهبي']);
      const sum = Math.round(entry.finishes.reduce((n, f) => n + f.price, 0) * 100) / 100;
      assert.strictEqual(sum, total, 'the lines add up to the editor\'s total');
      const q = await fetch(srv.base + '/api/cart/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ designIds: [entry.designId] }) }).then((r) => r.json());
      assert.deepStrictEqual(entry.finishes.map((f) => [f.pass, f.price]), q.items[0].finishes.map((f) => [f.pass, f.price]), "the same pass and price lines as the server's quote");
      const pack = Math.round((entry.price - sum) * 100) / 100;
      assert.ok(pack > 0 && pack < entry.price, `the item's price (${entry.price}) is the pack (${pack}) plus the finishes (${sum})`);
      assert.strictEqual(entry.price, q.items[0].price);
      await ctx.close();
      // Without finishes: the entry has neither key.
      const b = await open(browser, srv, { product, lang: 'en' });
      await b.page.evaluate(() => window.__editor.setFinishLayer(false));
      await b.page.evaluate(() => {
        const E = window.__editor; const R = E.rects(); const mm = R.u / 25.4;
        const t = new fabric.IText('Plain', { left: R.trim.x + 40 * mm, top: R.trim.y + 60 * mm, originX: 'left', originY: 'top', fontSize: 40, fill: '#1b2230', name: 'Plain' });
        E.canvas.add(t); E.canvas.fire('object:modified', { target: t });
      });
      await b.page.click('#add-to-cart');
      await b.page.waitForURL(/\/cart/, { timeout: 90000 });
      const plain = await b.page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
      assert.ok(!('finishes' in plain) && !('color' in plain), `no finishes, no colour id: ${Object.keys(plain)}`);
      assert.deepStrictEqual(b.page.errors, []);
      await b.ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });
}

// (#340 F6b review) The pixel work of the checks (the coverage per kind, two finishes on the same pixels) draws the parts over the whole sheet;
// the check runs every frame of a drag. While a finger is down it reuses the last numbers; when she lets go they are counted again, so a
// part dragged onto another finish is stopped as soon as she lets go (a real mouse drag: Fabric's object:modified runs a check still inside
// the drag, then mouse:up ends it and checks again).
test('#340 F6b during a drag the pixel counts wait for the finger to lift; after it the overlap is caught (English computer, letterhead)', { timeout: 420000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await addBox(page, 'A', { pass: 'spotuv', x: 40, y: 60, w: 30, h: 20 });
    await addBox(page, 'B', { pass: 'hotfoil-gold', x: 120, y: 60, w: 30, h: 20 });
    await settle(page, 500);
    assert.deepStrictEqual(keysOf(await run(page)).filter((k) => /overlap/.test(k)), [], 'apart: no overlap');
    // a check while dragging reuses the last numbers (the same objects), even with B now over A
    const r = await page.evaluate(() => {
      const E = window.__editor; const R = E.rects(); const mm = R.u / 25.4;
      E.finishIssues(); const before = E.st.finCov;
      E.st.dragging = true;
      const b = E.canvas.getObjects().find((o) => o.name === 'B'); b.set({ left: R.trim.x + 50 * mm }); b.setCoords();
      const during = E.finishIssues(); const same = E.st.finCov === before;
      E.st.dragging = false;
      const after = E.finishIssues(); const fresh = E.st.finCov !== before;
      b.set({ left: R.trim.x + 120 * mm }); b.setCoords(); E.finishIssues();
      return { same, fresh, during: during.issues.map((i) => i.key), after: after.issues.map((i) => i.key) };
    });
    assert.ok(r.same, 'while dragging the coverage is the last one counted');
    assert.ok(!r.during.includes('finish.check.overlap'), `while dragging the pairs are the last ones: ${JSON.stringify(r.during)}`);
    assert.ok(r.fresh && r.after.includes('finish.check.overlap'), `after the drag it is counted again: ${JSON.stringify(r.after)}`);
    // a real drag with the mouse: B onto A, let go, the check (st.issues) has the overlap stop
    await settle(page, 400);
    const pts = await page.evaluate(() => {
      const E = window.__editor; const c = E.canvas; const vt = c.viewportTransform; const wr = c.wrapperEl.getBoundingClientRect();
      const at = (n) => { const o = c.getObjects().find((x) => x.name === n); const p = o.getCenterPoint(); return { x: wr.left + p.x * vt[0] + vt[4], y: wr.top + p.y * vt[3] + vt[5] }; };
      return { a: at('A'), b: at('B') };
    });
    await page.mouse.move(pts.b.x, pts.b.y);
    await page.mouse.down();
    for (let k = 1; k <= 12; k++) await page.mouse.move(pts.b.x + ((pts.a.x + 15 - pts.b.x) * k) / 12, pts.b.y, { steps: 1 });
    assert.ok(await page.evaluate(() => window.__editor.st.dragging === true), 'it is a drag');
    await page.mouse.up();
    await settle(page, 600);
    const keys = await page.evaluate(() => (window.__editor.st.issues || []).map((i) => i.key));
    assert.ok(keys.includes('finish.check.overlap'), `after letting go the overlap is caught: ${JSON.stringify(keys)}`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});
