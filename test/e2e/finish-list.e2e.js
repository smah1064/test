'use strict';

/*
 * #340 F6a (Management's approval, 6 Dec 2026, "Yes and do recommended for all"; Part 5, ux-spec 4.4 and 6.1, pictures f07, f11, f12): the list
 * «التشطيبات في تصميمك» (a phone's bottom sheet opened from the chip, a computer's section of the panel), a row's pulse, the bin that takes a
 * finish off every part in one step, and the meter per KIND of finish (a foil's colours together, never 0%, the tags, «—» while dragging, the
 * worse panel of a folder, the worst row alone on a phone and on a computer's sticky strip, a toast never over it).
 * In a real browser: Arabic phone 360 × 740 and English computer 1366 × 768, letterheads and folders, the biggest case (five finishes, two raised
 * foil colours). Run: PREVIEW_LOCK=off node --test test/e2e/finish-list.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadPlaywright, startServer, installPageHelpers } = require('./helpers');

const launch = () => loadPlaywright().chromium.launch();
const SHOTS = process.env.F6_SHOTS || '';

async function open(browser, srv, { product = 'letterhead', lang = 'en', phone = false, reduce = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? 740 : 768 }, deviceScaleFactor: SHOTS ? 2 : 1, ...(reduce ? { reducedMotion: 'reduce' } : {}), ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?product=${product}`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  await page.evaluate(installPageHelpers);
  await page.evaluate(() => document.querySelector('#sizes [data-size="1000"]').click());
  await page.waitForFunction(() => window.__editor.st.sizeId === '1000');
  await page.waitForTimeout(400);
  return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
const arDigits = (s) => { const m = String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬,]/g, '').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : NaN; };
const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('#toast-root .toast')].map((x) => x.textContent));
const clearToasts = (page) => page.evaluate(() => { const r = document.getElementById('toast-root'); if (r) r.innerHTML = ''; });
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.scrollWidth <= window.innerWidth + 1);
const settle = (page, ms = 450) => page.waitForTimeout(ms);
const stepsOf = (page) => page.evaluate(() => { const h = window.__editor.st.history[window.__editor.st.side]; return { n: h.stack.length, i: h.i }; });

/** A text with a finish on the side shown (the text's size is the page's width times `k`), one history step as every setFinish is. */
const addText = (page, name, y, pass, k = 0.05) => page.evaluate(({ name, y, pass, k }) => {
  const E = window.__editor; const r = E.rects().trim;
  const ar = localStorage.getItem('pod-lang') === 'ar';
  const t = new fabric.IText(name, { left: r.x + r.w * 0.08, top: r.y + r.h * y, fontSize: r.w * k, fill: '#1b2230', fontFamily: ar ? 'Cairo' : 'Montserrat', fontWeight: 'bold', originX: 'left', originY: 'top', name });
  E.canvas.add(t); if (pass) E.setFinish(t, pass); E.canvas.discardActiveObject(); E.canvas.requestRenderAll();
}, { name, y, pass, k });
/** A solid finish-only rectangle in trim fractions: x, y, w, h. */
const addRect = (page, name, pass, x, y, w, h) => page.evaluate(({ name, pass, x, y, w, h }) => {
  const E = window.__editor; const r = E.rects().trim;
  const o = new fabric.Rect({ left: r.x + r.w * x, top: r.y + r.h * y, width: r.w * w, height: r.h * h, fill: '#d6451f', originX: 'left', originY: 'top', name });
  o.finish = pass; o.finishOnly = true; E.canvas.add(o); E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: o });
}, { name, pass, x, y, w, h });
/** The biggest case: five finishes, two of them raised foil colours, on a mix of printed and finish-only parts. */
async function biggest(page, product) {
  const left = product === 'folders' ? 0.04 : 0.08; // (a folder's words stay on one panel, off the spine)
  void left;
  await addText(page, 'One', 0.06, 'spotuv');
  await addText(page, 'Two', 0.2, 'raisedgloss');
  await addText(page, 'Three', 0.34, 'raisedfoil-gold');
  await addText(page, 'Three b', 0.48, 'raisedfoil-gold');
  await addText(page, 'Four', 0.62, 'raisedfoil-silver');
  await addRect(page, 'Bar', 'hotfoil-silver', 0.08, 0.8, 0.3, 0.04);
  await settle(page, 800);
}
const rowsOf = (page, root) => page.evaluate((sel) => [...document.querySelectorAll(`${sel} .finish-list-row`)].map((li) => ({
  cls: li.className, pass: li.dataset.flPass || null, name: (li.querySelector('.finish-list-name b') || {}).textContent || '', parts: (li.querySelector('.finish-list-name small') || {}).textContent || '',
  price: (li.querySelector('.finish-list-price') || {}).textContent || '', mark: Boolean(li.querySelector('.finish-mark')), bin: li.querySelector('.finish-list-del') ? li.querySelector('.finish-list-del').getAttribute('aria-label') : null,
})), root);
const openList = async (page, phone) => {
  if (phone) { await page.click('#finish-chip'); await settle(page, 350); return '#finish-list-sheet'; }
  await page.evaluate(() => document.getElementById('finish-list-box').scrollIntoView({ block: 'center' }));
  return '#finish-list-box';
};
const ORDER = ['spotuv', 'raisedgloss', 'raisedfoil-gold', 'raisedfoil-silver', 'hotfoil-silver'];
const NAMES = {
  en: { spotuv: 'Flat gloss', raisedgloss: '3D raised gloss', 'raisedfoil-gold': 'Raised foil, gold', 'raisedfoil-silver': 'Raised foil, silver', 'hotfoil-silver': 'Hot foil, silver', total: 'Total', empty: 'No finishes yet', incl: 'Matte lamination is included in the price.' },
  ar: { spotuv: 'لمعة مسطّحة', raisedgloss: 'لمعة بارزة 3D', 'raisedfoil-gold': 'فويل بارز ذهبي', 'raisedfoil-silver': 'فويل بارز فضي', 'hotfoil-silver': 'بصمة فويل فضي', total: 'الإجمالي', empty: 'لسه مفيش تشطيبات', incl: 'السلوفان المط داخل في السعر.' },
};

test('#340 F6a 1 the list: rows in the fixed order with marks, names, parts and prices; the total is the price shown; folders show «matte lamination included», letterheads not; the sheet is at most 62dvh with the total at its foot; nothing sideways', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const [product, lang, phone] of [['letterhead', 'ar', true], ['letterhead', 'en', false], ['folders', 'ar', true], ['folders', 'en', false]]) {
      const w = NAMES[lang];
      const { ctx, page } = await open(browser, srv, { product, lang, phone });
      await biggest(page, product);
      const where = await openList(page, phone);
      const rows = await rowsOf(page, where);
      const fin = rows.filter((r) => r.pass);
      assert.deepStrictEqual(fin.map((r) => r.pass), ORDER, `${product} ${lang}: the fixed order (flat gloss, raised gloss, raised foil colours, hot foil colours)`);
      assert.deepStrictEqual(fin.map((r) => r.name), ORDER.map((p) => w[p]), 'the names, in full');
      assert.ok(fin.every((r) => r.mark && r.bin && r.bin.includes(w[r.pass])), 'a mark at the start and a bin named with the finish');
      assert.strictEqual(fin.find((r) => r.pass === 'raisedfoil-gold').parts, lang === 'ar' ? 'جزئين' : '2 parts', 'the parts under the name');
      assert.strictEqual(fin.find((r) => r.pass === 'spotuv').parts, lang === 'ar' ? 'جزء واحد' : '1 part');
      assert.ok(rows[0].cls.includes('finish-list-pack'), 'the pack is the first row');
      // (#340 F6a review: the pack's count grouped in the page's digits, as the approved list «١٬٠٠٠ ورقة ١٬٥٠٠ ج.م.» (f11, ux-spec 4.4).)
      assert.strictEqual(rows[0].name, { letterhead: { ar: '١٬٠٠٠ ورقة', en: '1,000 sheets' }, folders: { ar: '١٬٠٠٠ فولدر', en: '1,000 folders' } }[product][lang], 'the pack row names the pack');
      assert.strictEqual(rows.some((r) => r.cls.includes('finish-list-incl')), product === 'folders', 'gloss.included on folders only');
      if (product === 'folders') assert.strictEqual(rows.find((r) => r.cls.includes('finish-list-incl')).name, w.incl);
      assert.strictEqual(rows.some((r) => r.cls.includes('finish-list-paper')), false, 'no paper row on a plain paper');
      // The prices add up: the pack and the finishes are the total, and the total is the price on the page.
      const money = rows.map((r) => arDigits(r.price));
      const total = await page.evaluate((s) => document.querySelector(`${s} .finish-list-total .finish-list-price`).textContent, where);
      const shown = await page.textContent('#price');
      assert.strictEqual(arDigits(total), arDigits(shown), `${product}: the list's total is the price shown (${total} vs ${shown})`);
      assert.strictEqual(money[0] + fin.reduce((n, r) => n + arDigits(r.price), 0), arDigits(total), 'the rows add up to the total');
      assert.strictEqual(await page.evaluate((s) => document.querySelector(`${s} .finish-list-total b`).textContent, where), w.total);
      if (phone) {
        const g = await page.evaluate(() => {
          const card = document.querySelector('#finish-list-sheet .finish-list-card').getBoundingClientRect();
          const foot = document.querySelector('#finish-list-sheet .finish-list-foot').getBoundingClientRect();
          const body = document.querySelector('#finish-list-sheet .finish-list-body');
          return { h: card.height, vh: window.innerHeight, footBottom: foot.bottom, cardBottom: card.bottom, total: document.querySelector('#finish-list-sheet .finish-list-foot .finish-list-total') !== null, scrolls: body.scrollHeight > body.clientHeight, dialog: document.querySelector('#finish-list-sheet [role=dialog]').getAttribute('aria-modal') };
        });
        assert.ok(g.h <= g.vh * 0.62 + 1, `at most 62dvh (${g.h} of ${g.vh})`);
        assert.ok(g.total && g.footBottom <= g.cardBottom + 1, 'the total is at the sheet\'s foot, outside the scrolling body');
        assert.strictEqual(await noSideways(page), true, 'nothing scrolls sideways at 360');
        for (const b of await page.locator('#finish-list-sheet .finish-list-del').all()) { const r = await b.boundingBox(); assert.ok(r.width >= 43.5 && r.height >= 43.5, 'the bin is a 44 px button'); }
        // (The four finishes' own toasts from the setup are cleared first: the picture is the sheet as she sees it once they have gone.)
        if (product === 'letterhead') { await clearToasts(page); await shot(page, 'list-ar-360'); }
        await page.keyboard.press('Escape');
        assert.strictEqual(await page.evaluate(() => document.getElementById('finish-list-sheet').hidden), true, 'Escape closes it');
        assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'finish-chip', 'the focus goes back to the chip');
      } else if (product === 'letterhead') await shot(page, 'panel-en-1366');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F6a 1b the list against the cart quote (letterhead and folders), and the empty state', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const product of ['letterhead', 'folders']) {
      const { ctx, page } = await open(browser, srv, { product, lang: 'en' });
      await addText(page, 'Name', product === 'folders' ? 0.2 : 0.1, 'raisedfoil-gold', product === 'folders' ? 0.03 : 0.06);
      await addRect(page, 'Bar', 'hotfoil-silver', product === 'folders' ? 0.08 : 0.3, 0.7, product === 'folders' ? 0.2 : 0.4, 0.05);
      await settle(page, 600);
      const where = await openList(page, false);
      const total = arDigits(await page.evaluate((s) => document.querySelector(`${s} .finish-list-total .finish-list-price`).textContent, where));
      let body = null;
      page.on('request', (rq) => { if (rq.method() === 'POST' && /\/api\/designs$/.test(rq.url())) body = JSON.parse(rq.postData()); });
      await page.click('#add-to-cart');
      await page.waitForURL(/\/cart/, { timeout: 60000 });
      assert.ok(body, 'the design was saved');
      const entry = await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
      const q = await fetch(srv.base + '/api/cart/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ designIds: [entry.designId] }) }).then((r) => r.json());
      assert.strictEqual(q.subtotal, total, `${product}: the list's total equals the server's quote (${q.subtotal} vs ${total})`);
      await ctx.close();
    }
    // The empty state: the last bin leaves «No finishes yet» in the open sheet (a phone) and nothing in the computer's panel.
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true });
    await addText(page, 'One', 0.1, 'spotuv');
    await settle(page, 500);
    await openList(page, true);
    await page.click('#finish-list-sheet [data-fl-del]');
    await settle(page, 400);
    assert.ok((await page.textContent('#finish-list-sheet .finish-list-body')).includes(NAMES.ar.empty), 'finish.empty');
    assert.strictEqual(await page.evaluate(() => document.querySelector('#finish-list-sheet .finish-list-foot').hidden), true, 'no total with nothing used');
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F6a 2 a row\'s pulse: two pulses (an outline only under reduced motion); the bin takes the finish off every part as ONE step, the toast\'s «تراجع» brings it all back, and the main Undo too', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    // The pulse.
    for (const reduce of [false, true]) {
      const { ctx, page } = await open(browser, srv, { lang: 'en', reduce });
      await addText(page, 'Three', 0.3, 'raisedfoil-gold');
      await settle(page, 400);
      await openList(page, false);
      await page.evaluate(() => { window.__alphas = []; const t0 = performance.now(); const tick = () => { window.__alphas.push(window.__editor.finPulseState()); if (performance.now() - t0 < 2200) requestAnimationFrame(tick); }; tick(); });
      await page.click('[data-fl-row="raisedfoil-gold"]');
      await page.waitForTimeout(2400);
      const a = await page.evaluate(() => window.__alphas.filter((s) => s.on).map((s) => Number(s.alpha.toFixed(2))));
      assert.ok(a.length > 5, 'the pulse ran');
      let peaks = 0; let up = false;
      a.forEach((v) => { if (v > 0.9 && !up) { peaks++; up = true; } else if (v < 0.4) up = false; });
      if (reduce) { assert.ok(a.every((v) => v === 1), `under reduced motion: only an outline, no movement (${[...new Set(a)]})`); assert.strictEqual(peaks, 1); } else assert.strictEqual(peaks, 2, `two pulses (${peaks})`);
      assert.strictEqual(await page.evaluate(() => document.querySelector('[data-fl-pass="raisedfoil-gold"]').classList.contains('marked')), true, 'the row stays marked');
      assert.strictEqual((await page.evaluate(() => window.__editor.finPulseState())).on, false, 'and the pulse ends');
      await ctx.close();
    }
    // The bin.
    for (const [product, lang, phone] of [['letterhead', 'ar', true], ['folders', 'en', false]]) {
      const w = NAMES[lang];
      const { ctx, page } = await open(browser, srv, { product, lang, phone });
      await biggest(page, product);
      const before = await page.evaluate(() => ({ price: document.getElementById('price').textContent, objs: window.__editor.canvas.getObjects().map((o) => [o.name, o.finish || null, Boolean(o.finishOnly)]) }));
      const where = await openList(page, phone);
      await clearToasts(page);
      const h0 = await stepsOf(page);
      await page.click(`${where} [data-fl-del="raisedfoil-gold"]`);
      await settle(page);
      const h1 = await stepsOf(page);
      assert.strictEqual(h1.n - h0.n, 1, 'one history step');
      let now = await page.evaluate(() => window.__editor.canvas.getObjects().map((o) => [o.name, o.finish || null, Boolean(o.finishOnly)]));
      assert.ok(!now.some((o) => o[1] === 'raisedfoil-gold'), 'the finish is gone from every part');
      assert.deepStrictEqual(now.filter((o) => o[0].startsWith('Three')).map((o) => o[0]), ['Three', 'Three b'], 'printed parts stay, plain');
      assert.ok(!(await rowsOf(page, where)).some((r) => r.pass === 'raisedfoil-gold'), 'its row is gone');
      assert.ok((await toasts(page)).some((x) => x.includes(w['raisedfoil-gold']) && (lang === 'ar' ? x.includes('جزئين') : x.includes('2 parts'))), `finish.removedAll: ${JSON.stringify(await toasts(page))}`);
      assert.notStrictEqual(await page.textContent('#price'), before.price, 'the price dropped');
      if (phone) {
        // (#340 F6a review: the bin's toast sits above the open sheet's card, so it covers no row and no other bin.)
        const tg = await page.evaluate(() => ({ card: document.querySelector('#finish-list-sheet .finish-list-card').getBoundingClientRect().top, toasts: [...document.querySelectorAll('#toast-root .toast')].map((x) => x.getBoundingClientRect().bottom) }));
        assert.ok(tg.toasts.length > 0 && tg.toasts.every((b) => b <= tg.card + 1), `the toast is above the sheet ${JSON.stringify(tg)}`);
      }
      // The toast's Undo: everything back exactly.
      await page.locator('#toast-root .toast-action').last().click();
      await settle(page, 600);
      now = await page.evaluate(() => window.__editor.canvas.getObjects().map((o) => [o.name, o.finish || null, Boolean(o.finishOnly)]));
      assert.deepStrictEqual(now, before.objs, 'the toast\'s undo brings every part back as it was');
      assert.strictEqual(await page.textContent('#price'), before.price);
      // A finish-only part is removed altogether, and the main Undo (Ctrl+Z) brings it back.
      await clearToasts(page);
      const w0 = await stepsOf(page);
      await page.click(`${where} [data-fl-del="hotfoil-silver"]`);
      await settle(page);
      assert.strictEqual((await stepsOf(page)).n - w0.n, 1, 'one step again');
      assert.ok(!(await page.evaluate(() => window.__editor.canvas.getObjects().some((o) => o.name === 'Bar'))), 'a finish-only part is removed');
      await clearToasts(page);
      await page.evaluate(() => document.getElementById('undo').click());
      await settle(page, 700);
      assert.deepStrictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().map((o) => [o.name, o.finish || null, Boolean(o.finishOnly)])), before.objs, 'the main Undo takes the one step back');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

const meterText = (page) => page.evaluate(() => document.getElementById('gloss-meter').innerText.replace(/\s+/g, ' ').trim());
const meterRows = (page) => page.evaluate(() => [...document.querySelectorAll('#gloss-meter .gm-item')].map((r) => ({ kind: r.dataset.gmKind, text: r.querySelector('.gm-text').textContent, tag: (r.querySelector('.gm-tag') || {}).textContent || '', mark: Boolean(r.querySelector('.finish-mark')), cls: r.className })));
const recount = (page) => page.evaluate(() => { window.__editor.checkIssues(); window.__editor.renderGlossMeter(false); });

test('#340 F6a 3 the meter: per kind, a foil\'s colours together, never 0%, the tags at the numbers, «—» while dragging, a folder names the worse panel', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const [lang, phone] of [['ar', true], ['en', false]]) {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      const W = lang === 'ar' ? { good: 'تمام', lot: 'كتير', too: 'كتير أوي', sheet: 'الورقة' } : { good: 'Good', lot: 'A lot', too: 'Too much', sheet: 'sheet' };
      // A tiny part reads 1%, never 0%.
      await addRect(page, 'Tiny', 'spotuv', 0.4, 0.4, 0.003, 0.003);
      await settle(page, 600); await recount(page);
      let rows = await meterRows(page);
      assert.strictEqual(rows.length, 1);
      assert.ok(arDigits(rows[0].text) === 1, `a sliver reads 1% (${rows[0].text})`);
      assert.strictEqual(rows[0].tag, W.good);
      assert.ok(rows[0].mark, 'the row starts with the finish\'s mark');
      assert.ok(rows[0].text.includes(W.sheet) || rows[0].text.includes('sheet'), 'a letterhead\'s sheet');
      // The numbers per kind: 20% good, 36% a lot, 56% too much (a bar of the page's width: x * y of it).
      await page.evaluate(() => { const E = window.__editor; E.canvas.remove(E.canvas.getObjects().find((o) => o.name === 'Tiny')); });
      for (const [h, pct, tag, level] of [[0.5, 20, W.good, 'ok'], [0.9, 36, W.lot, 'warn'], [1.0, 40, W.lot, 'warn'], [1.0, 56, W.too, 'stop']]) {
        await page.evaluate(() => { const E = window.__editor; E.canvas.getObjects().filter((o) => o.name === 'Big').forEach((o) => E.canvas.remove(o)); });
        await addRect(page, 'Big', 'hotfoil-gold', 0, 0, pct / 100 / h, h);
        await settle(page, 500); await recount(page);
        rows = await meterRows(page);
        assert.strictEqual(arDigits(rows[0].text), pct, `${pct}% (${rows[0].text})`);
        assert.strictEqual(rows[0].tag, tag, `${pct}%: the tag`);
        assert.ok(rows[0].cls.includes(level === 'ok' ? 'gm-item' : level), `${pct}%: level ${level}`);
      }
      // The stop number's sentence on a computer (finish.meter.stop): the finish named, no «الكروت».
      if (!phone) { const t = await meterText(page); assert.ok(/Too much Hot foil\. It must be under 50% to go on\./.test(t), t); }
      assert.ok(!/الكروت|cards/i.test(await meterText(page)), 'no «cards»');
      // «—» and an empty bar while dragging; back when it ends.
      await page.evaluate(() => { const E = window.__editor; E.canvas.fire('object:moving', { target: E.canvas.getObjects().find((o) => o.name === 'Big') }); });
      assert.ok((await meterText(page)).includes('—'), 'a dash while dragging');
      assert.strictEqual(await page.evaluate(() => document.querySelector('#gloss-meter .gm-fill').style.width), '0%');
      await page.evaluate(() => { window.__editor.canvas.fire('mouse:up', {}); });
      assert.ok(!(await meterText(page)).includes('—'), 'counted again');
      await page.evaluate(() => { const E = window.__editor; E.canvas.getObjects().filter((o) => o.name === 'Big').forEach((o) => E.canvas.remove(o)); });
      // A foil's two colours are counted TOGETHER: 17.5% each is 35% as one raised foil (a lot), not two good ones.
      await addRect(page, 'G', 'raisedfoil-gold', 0, 0, 0.35, 0.5);
      await addRect(page, 'S', 'raisedfoil-silver', 0.5, 0, 0.35, 0.5);
      await settle(page, 600); await recount(page);
      const cov = await page.evaluate(() => window.__editor.finishCoverage());
      assert.strictEqual(Object.keys(cov).join(), 'raisedfoil', 'one entry for the foil');
      assert.strictEqual(cov.raisedfoil.pct, 35, 'the colours together');
      rows = await meterRows(page);
      assert.strictEqual(rows.length, 1, 'one row for the two colours (the worst row alone outside the check sheet)');
      assert.strictEqual(rows[0].tag, W.lot);
      assert.strictEqual(await page.evaluate(() => window.__editor.glossCoverage()) > 34, true, 'the checks\' number is the worst kind\'s');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
    // A folder: each panel by itself, the worse one named (English: the back is the left half).
    for (const [lang, phone] of [['en', false], ['ar', true]]) {
      const { ctx, page } = await open(browser, srv, { product: 'folders', lang, phone });
      await addRect(page, 'Back', 'spotuv', 0.02, 0.05, 0.4, 0.9); // (72% of its panel; 36% of the whole outside)
      await addRect(page, 'Front', 'spotuv', 0.55, 0.4, 0.1, 0.1); // (a few % of the front)
      await settle(page, 700); await recount(page);
      const cov = await page.evaluate(() => window.__editor.finishCoverage());
      const backIsLeft = lang === 'en';
      assert.strictEqual(cov.spotuv.panel, backIsLeft ? 'back' : 'front', 'the worse panel is named');
      assert.ok(cov.spotuv.pct >= 70 && cov.spotuv.pct <= 74, `counted on its own panel, not on the whole outside (${cov.spotuv.pct})`);
      const t = await meterText(page);
      assert.ok(t.includes(lang === 'ar' ? (backIsLeft ? 'ضهر الفولدر' : 'وش الفولدر') : 'back'), t);
      assert.strictEqual((await meterRows(page)).length, 1, 'one row per finish, not two');
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F6a 3b the meter\'s place: a phone shows the worst row alone and hides it while the finish row is open; a computer\'s sticky row has nothing above it; a toast never covers it', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    // Phone: two kinds, the worst alone; the finish row hides it; a toast stays off it.
    {
      const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true });
      await addRect(page, 'Small', 'hotfoil-gold', 0, 0, 0.1, 0.1); // 1%
      await addRect(page, 'Big', 'spotuv', 0, 0.2, 0.8, 0.5); // 40%: a lot
      await settle(page, 700); await recount(page);
      let rows = await meterRows(page);
      assert.deepStrictEqual(rows.map((r) => r.kind), ['spotuv'], 'the worst row only (a warning beats a good 1%)');
      await shot(page, 'meter-ar-360');
      // All the rows are in the check sheet.
      await page.evaluate(() => document.getElementById('check-chip').click());
      await settle(page, 500);
      rows = await meterRows(page);
      assert.deepStrictEqual(rows.map((r) => r.kind), ['spotuv', 'hotfoil'], 'every row in the check sheet');
      assert.ok(rows.every((r) => r.mark));
      await page.evaluate(() => document.getElementById('sheet-close').click());
      await settle(page);
      // A toast does not cover the meter row.
      await clearToasts(page);
      await page.evaluate(() => { const E = window.__editor; E.setFinish(E.canvas.getObjects().find((o) => o.name === 'Big'), 'raisedgloss'); });
      await page.waitForSelector('#toast-root .toast');
      await settle(page, 300);
      const g = await page.evaluate(() => { const m = document.getElementById('gloss-meter').getBoundingClientRect(); return { meter: [m.top, m.bottom], shown: !document.getElementById('gloss-meter').hidden, toasts: [...document.querySelectorAll('#toast-root .toast')].map((t) => { const r = t.getBoundingClientRect(); return [r.top, r.bottom]; }) }; });
      assert.ok(g.shown && g.toasts.length > 0);
      assert.ok(g.toasts.every((t) => t[1] <= g.meter[0] + 1 || t[0] >= g.meter[1] - 1), `no toast over the meter ${JSON.stringify(g)}`);
      // The finish row open (a part chosen on the Finishes layer): the meter is away.
      await clearToasts(page);
      await page.evaluate(() => { const E = window.__editor; E.setFinishLayer(true); E.canvas.setActiveObject(E.canvas.getObjects().find((o) => o.name === 'Big')); E.canvas.fire('selection:created'); });
      await settle(page, 600);
      assert.strictEqual(await page.evaluate(() => window.__editor.st.finRowOpen), true);
      assert.strictEqual(await page.evaluate(() => document.getElementById('gloss-meter').hidden), true, 'away while the finish row is open');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
    // Computer: the worst row sticks to the top of the panel, with nothing above it.
    {
      const { ctx, page } = await open(browser, srv, { lang: 'en' });
      await addRect(page, 'Big', 'spotuv', 0, 0.2, 0.8, 0.5);
      await addRect(page, 'Small', 'hotfoil-gold', 0, 0, 0.1, 0.1);
      await settle(page, 700); await recount(page);
      assert.strictEqual((await meterRows(page)).length, 1);
      assert.strictEqual(await page.evaluate(() => getComputedStyle(document.getElementById('gloss-meter')).position), 'sticky');
      await page.evaluate(() => { const ps = document.querySelector('.panel-scroll'); ps.scrollTop = Math.min(300, ps.scrollHeight); });
      await settle(page, 300);
      const g = await page.evaluate(() => {
        const m = document.getElementById('gloss-meter').getBoundingClientRect(); const ps = document.querySelector('.panel-scroll').getBoundingClientRect();
        const hit = (x, y) => { const e = document.elementFromPoint(x, y); return Boolean(e && e.closest('#gloss-meter')); };
        const above = []; for (let y = ps.top + 1; y < m.top; y += 2) above.push(hit(m.left + 20, y));
        return { scrolled: document.querySelector('.panel-scroll').scrollTop, gap: m.top - ps.top, above: above.every(Boolean), edges: [hit(ps.left + 2, ps.top + 2), hit(ps.right - 3, ps.top + 2)] };
      });
      assert.ok(g.scrolled > 100, 'the panel scrolled');
      assert.ok(g.gap <= 18 && g.above, `nothing of the panel shows above the sticky row: ${JSON.stringify(g)}`);
      assert.ok(g.edges.every(Boolean), 'the strip reaches the panel\'s edges');
      await shot(page, 'meter-en-1366');
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F6a 4 every new word has both languages (Part 14)', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../public/js/i18n.js'), 'utf8');
  for (const key of ['finish.list', 'finish.total', 'finish.removeAll', 'finish.removedAll', 'finish.meter', 'finish.meter.busy', 'finish.meter.stop', 'finish.meter.stopTag', 'finish.meter.warn', 'finish.meter.warn.gloss', 'finish.meter.warnTag']) {
    const m = src.match(new RegExp(`^\\s*'${key.replace(/\./g, '\\.')}': \\['([^\\n]*?)', '([^\\n]*?)'\\],\\s*// ed:$`, 'm'));
    assert.ok(m, `${key} is there, in both languages, ending // ed:`);
    assert.ok(/[A-Za-z—]/.test(m[1]) && /[؀-ۿ]/.test(m[2]), `${key}: English and Arabic`);
  }
});
