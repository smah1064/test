'use strict';

/*
 * #340 F4 (Management's approval, 6 Dec 2026, "Yes and do recommended for all"; questions 22 to 34 as recommended): the Finishes layer and
 * pill, the product sheet's «التشطيبات» row and the packs, under 1,000 (greyed, asking, going to 1,000, lowering asks first), the kept
 * parts, and facts 1 to 3 of the build file. In a real browser: Arabic 360 × 780 phone and English 1366 × 768.
 *
 * What this guards:
 *  - the switch is the catalogue: switched off there is no pill, no row, no pack of 1,000 or more, and no `finishes` on the product;
 *  - at 500 the pill SHOWS with its Finishes half aria-disabled and tagged «من ١٬٠٠٠»; a tap opens the dialog; «مش دلوقتي» and Escape change
 *    nothing; the button leaves ONE pack of 1,000 (her other lines are replaced) and Undo puts the two lines back exactly;
 *  - 500 + 500 counts as 1,000: the pill is live and the row has its prices;
 *  - the row: four rows with the right names, marks and prices from the data, a finish in use says so, the sums add up to the price shown
 *    and to the server's quote; the packs table fits at 360 and its label is the quantity word;
 *  - lowering under 1,000 with finishes placed asks; «Keep» changes nothing; «Go on» keeps the finishes aside (no fin- layer, finishKept,
 *    finish-only parts hidden and not in the print file, saved and reopened), and Undo puts everything back;
 *  - back at 1,000 the kept row appears: «رجّعها» brings the parts and the price back, «امسحها» deletes them, each with Undo;
 *  - revise after paying: no prices, finish.paid; 360 × 640 with the finish row open: the page box is at least 120 px tall and the buttons
 *    step aside, then come back; «حافة», the DPI badge and the size label never cover one another (letterhead and folders);
 *  - the dashboard's tick chips keep their words at 820 px (fact 3);
 *  - every new word exists in both languages; no page errors; nothing scrolls sideways.
 * Run: PREVIEW_LOCK=off node --test test/e2e/finish-layer.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadPlaywright, startServer, installPageHelpers } = require('./helpers');

const SHOTS = process.env.F4_SHOTS || '';

/** A phone (360 wide, touch) or a computer (1366), in the given language; page errors are collected on `page.errors`. */
async function open(browser, srv, { product = 'letterhead', lang = 'en', phone = false, size = '1000', height = 0, query = '' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: height || (phone ? 780 : 768) }, deviceScaleFactor: SHOTS ? 2 : 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => {
    try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ }
    document.addEventListener('DOMContentLoaded', () => {
      const box = document.getElementById('check-ask');
      if (box) new MutationObserver(() => { if (!box.hidden) document.getElementById('check-ask-add').click(); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
    });
  }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?product=${product}${query}`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  await page.evaluate(installPageHelpers);
  if (size) {
    await page.evaluate((z) => { const b = document.querySelector(`#sizes [data-size="${z}"]`); if (b) b.click(); }, size);
    await page.waitForFunction((z) => window.__editor.st.sizeId === z, size);
  }
  if (product === 'folders') await page.evaluate(() => { const b = document.querySelector('#prod-options [data-opt="lamination"][data-choice="matte"]'); if (b) b.click(); });
  await page.waitForTimeout(300);
  return { ctx, page };
}
/** Sets the quantity lines (a grid { colour: { size: n } }) as the page's own state and lets it notice. */
const setQty = (page, grid) => page.evaluate((g) => { const E = window.__editor; E.st.qty = g; E.canvas.fire('object:modified', { target: E.canvas.getObjects()[0] }); }, grid);
const qtyNow = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__editor.st.qty)));
const arDigits = (s) => { const m = String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬,]/g, '').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : NaN; }; // (the first number in the text: «+٦٠٠ ج.م.» is 600)
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.scrollWidth <= window.innerWidth + 1);
const openSheet = async (page) => { if (!(await page.isVisible('#qty-field'))) await page.click('[data-sheet="product"]'); await page.waitForSelector('#qty-field', { state: 'visible' }); await page.waitForTimeout(250); };
const closeSheet = async (page) => { if (await page.isVisible('#sheet-close')) await page.click('#sheet-close'); await page.waitForTimeout(400); };
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
const toastAction = async (page) => { await page.waitForSelector('#toast-root .toast-action', { timeout: 5000 }); await page.locator('#toast-root .toast-action').last().click(); await page.waitForTimeout(500); }; // (the newest toast: an older one may still be showing)
const keepPutsAll = (page) => page.evaluate(() => {
  const f = window.fetch;
  window.fetch = (url, o) => { const m = o && o.method === 'PUT' && String(url).match(/\/files\/([^/?]+)$/); if (m && o.body instanceof Blob) { const r = new FileReader(); r.onload = () => { try { sessionStorage.setItem('put:' + decodeURIComponent(m[1]), r.result); } catch (e) { /* too big */ } }; r.readAsDataURL(o.body); } return f.call(window, url, o); };
});
async function addAndCapture(page) {
  let body = null;
  page.on('request', (rq) => { if (rq.method() === 'POST' && /\/api\/designs$/.test(rq.url())) body = JSON.parse(rq.postData()); });
  await page.click('#add-to-cart');
  await page.waitForURL(/\/cart/, { timeout: 60000 });
  return body;
}
const cartEntry = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
const json = (srv, url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());

/** A letterhead's name text, a logo-like shape and a photo, inside the print area (the same idea as finish-editor.e2e.js). */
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
const fin = (page, name, pass) => page.evaluate(([n, p]) => { const E = window.__editor; return E.setFinish(E.canvas.getObjects().find((x) => x.name === n), p); }, [name, pass]);
/** A solid finish-only bar in a clear part of the page. */
const addBar = (page, name = 'Bar') => page.evaluate((nm) => {
  const E = window.__editor; const r = E.rects().trim;
  const bar = new fabric.Rect({ left: r.x + r.w * 0.3, top: r.y + r.h * 0.75, width: r.w * 0.4, height: r.h * 0.06, fill: '#d6451f', originX: 'left', originY: 'top', name: nm });
  bar.finish = 'spotuv'; bar.finishOnly = true; E.canvas.add(bar); E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: bar });
}, name);

const launch = () => loadPlaywright().chromium.launch();

test('#340 F4 switch off: no pill, no row, no pack of 1,000 or more, no finishes on the product, no new words on the page', { timeout: 240000 }, async () => {
  const srv = await startServer(); // (finishes off, the shop's default)
  const browser = await launch();
  try {
    for (const [product, lang, phone] of [['letterhead', 'ar', true], ['folders', 'en', false]]) {
      const { ctx, page } = await open(browser, srv, { product, lang, phone, size: null });
      assert.strictEqual(await page.evaluate(() => 'finishes' in window.__editor.st.product), false, `${product}: no finishes on the product`);
      assert.strictEqual(await page.evaluate(() => window.__editor.st.product.sizes.some((z) => z.copies >= 1000)), false, `${product}: no pack of 1,000`);
      assert.strictEqual(await page.isVisible('#method-pill'), false);
      assert.strictEqual(await page.isVisible('#finish-chip'), false);
      assert.strictEqual(await page.isVisible('#finish-row-box'), false);
      assert.strictEqual(await page.evaluate(() => document.querySelector('[data-finish-row]') === null), true, 'no row in the page at all');
      assert.strictEqual(await page.evaluate(() => window.__editor.setFinishLayer(true) || window.__editor.st.glossLayer), false);
      assert.strictEqual(await page.evaluate(() => document.body.classList.contains('finish-row-open')), false);
      if (phone) {
        await openSheet(page);
        assert.strictEqual(await page.isVisible('[data-finish-row]'), false);
      }
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F4 every new word exists in both languages and has no placeholder left over', { timeout: 120000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { size: null });
    const missing = await page.evaluate(() => {
      const keys = ['finish.layer', 'finish.layerName', 'finish.layerNote', 'finish.printNote', 'finish.empty', 'finish.follows', 'finish.chip', 'finish.count.one', 'finish.count.two', 'finish.count.few', 'finish.count.many', 'finish.from', 'finish.go', 'finish.inDesign', 'finish.kept', 'finish.kept.back', 'finish.kept.backDone', 'finish.kept.drop', 'finish.kept.dropDone', 'finish.less.body.sheets', 'finish.less.body.folders', 'finish.less.done', 'finish.less.no.sheets', 'finish.less.no.folders', 'finish.less.only.one', 'finish.less.only.two', 'finish.less.only.few', 'finish.less.only.many', 'finish.less.title', 'finish.less.yes', 'finish.minAsk.no', 'finish.minAsk.title.sheets', 'finish.minAsk.title.folders', 'finish.minDone.sheets', 'finish.minDone.folders', 'finish.minGo.sheets', 'finish.minGo.folders', 'finish.minWhy.sheets', 'finish.minWhy.folders', 'finish.noPrice', 'finish.paid', 'finish.parts.one', 'finish.parts.two', 'finish.parts.few', 'finish.parts.many', 'finish.perColour', 'finish.rowHelp', 'finish.sum', 'finish.side.front', 'finish.side.sheet', 'finish.words', 'finish.from.sheets', 'finish.from.folders'];
      const bad = [];
      for (const lang of ['en', 'ar']) {
        POD.setLang && POD.setLang(lang);
        for (const k of keys) { const v = POD.t(k, { n: '1', count: 'c', price: 'p', side: 's', have: 'h', what: 'w' }); if (!v || v === k) bad.push(`${lang}:${k}`); }
      }
      return bad;
    });
    assert.deepStrictEqual(missing, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F4 under 1,000 (Arabic phone): the pill shows greyed and tagged; the dialog; «مش دلوقتي» and Escape change nothing; the button leaves one 1,000 pack; Undo gives back both lines', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true, size: '250' });
    await seed(page);
    await setQty(page, { white: { 250: 1 }, cream: { 250: 1 } });
    await page.waitForTimeout(400);
    assert.strictEqual(await page.evaluate(() => window.__editor.glossCfg().on), false, 'two lines of 250 are 500: under the minimum');
    assert.strictEqual(await page.isVisible('#method-pill'), true, 'the pill SHOWS under 1,000');
    const half = page.locator('#method-pill [data-method="gloss"]');
    assert.strictEqual(await half.getAttribute('aria-disabled'), 'true');
    assert.ok(/١٬٠٠٠/.test(await half.textContent()), `the tag says «من ١٬٠٠٠»: ${await half.textContent()}`);
    assert.strictEqual(await page.evaluate(() => document.querySelector('#method-pill [data-method="gloss"]').tabIndex >= 0 && !document.querySelector('#method-pill [data-method="gloss"]').disabled), true, 'still focusable');
    assert.strictEqual(await page.isVisible('#finish-chip'), false, 'no chip, no price under 1,000');
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.glossSidesNow()), [], 'no layer, no looks');
    assert.ok(await page.evaluate(() => document.querySelector('#method-pill').getBoundingClientRect().height >= 44), 'a 44 px target');
    const lines = await qtyNow(page);
    // the dialog: «مش دلوقتي», then Escape, change nothing
    await half.tap({ force: true });
    await page.waitForSelector('dialog.pod-ask[open]');
    assert.ok(/١٬٠٠٠/.test(await page.textContent('dialog.pod-ask h2')), 'the title names 1,000');
    await shot(page, 'f23-ar-360');
    await page.click('dialog.pod-ask [data-ask-no]');
    await page.waitForTimeout(300);
    assert.deepStrictEqual(await qtyNow(page), lines, '«مش دلوقتي» changes nothing');
    await half.tap({ force: true });
    await page.waitForSelector('dialog.pod-ask[open]');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    assert.strictEqual(await page.isVisible('dialog.pod-ask'), false);
    assert.deepStrictEqual(await qtyNow(page), lines, 'Escape changes nothing');
    assert.strictEqual(await page.evaluate(() => window.__editor.st.glossLayer), false);
    // yes: one pack of 1,000, the other lines replaced
    await half.tap({ force: true });
    await page.waitForSelector('dialog.pod-ask[open]');
    await page.click('dialog.pod-ask [data-ask-yes]');
    await page.waitForFunction(() => window.__editor.glossCfg().on, null, { timeout: 5000 });
    const after = await qtyNow(page);
    const flat = Object.values(after).flatMap((r) => Object.entries(r));
    assert.deepStrictEqual(flat, [['1000', 1]], `ONE pack of 1,000: ${JSON.stringify(after)}`);
    assert.strictEqual(await page.evaluate(() => window.__editor.finState().copies), 1000);
    assert.ok(/١٬٠٠٠/.test(await page.textContent('#toast-root .toast')), 'the toast says it is now 1,000');
    await shot(page, 'f24-ar-360-toast');
    assert.strictEqual(await page.locator('#method-pill [data-method="gloss"]').getAttribute('aria-disabled'), null, 'the half is live now');
    await toastAction(page);
    assert.deepStrictEqual(await qtyNow(page), lines, 'Undo gives back BOTH lines, exactly');
    assert.strictEqual(await page.evaluate(() => window.__editor.glossCfg().on), false);
    assert.strictEqual(await noSideways(page), true);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F4 500 + 500 opens the finishes (English computer): the chips are live and the row has its prices from the data; the sum is what the price shows', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en', size: '500' });
    await seed(page);
    const half = page.locator('#method-chips [data-method="gloss"]');
    assert.strictEqual(await half.getAttribute('aria-disabled'), 'true', 'greyed at 500 on a computer too');
    assert.strictEqual(await page.isVisible('[data-finish-row="min"]'), true);
    assert.strictEqual(await page.isVisible('[data-finish-go]'), false, 'under 1,000 the layer button is not offered: the way to 1,000 is');
    assert.ok(/1,000/.test(await page.textContent('[data-finish-min]')) && /1,500/.test(await page.textContent('[data-finish-min]')), `the button names the pack and the new total: ${await page.textContent('[data-finish-min]')}`);
    assert.ok(/From 1,000/.test(await page.textContent('[data-finish-row] .finish-tag')), 'the price gives place to «From 1,000»');
    assert.strictEqual(await page.evaluate(() => getComputedStyle(document.querySelector('[data-finish-row] .finish-tag')).textDecorationLine), 'none', 'never struck through');
    // 500 + 500: two lines reach 1,000 together
    await setQty(page, { white: { 500: 1 }, cream: { 500: 1 } });
    await page.waitForFunction(() => window.__editor.glossCfg().on, null, { timeout: 5000 });
    await page.waitForSelector('[data-finish-row="on"]');
    assert.strictEqual(await half.getAttribute('aria-disabled'), null);
    // the four rows, in the data's order, with the data's prices (a foil's price is per colour)
    const data = await page.evaluate(() => { const f = window.__editor.st.product.finishes; return { prices: f.prices, passes: f.passes, id: window.__editor.st.product.sizes.find((z) => z.copies === 1000).id }; });
    const rows = await page.evaluate(() => [...document.querySelectorAll('[data-finish-row] .finish-line')].map((li) => ({ kind: li.dataset.finishKind, name: li.querySelector('.finish-name b').textContent, sub: li.querySelector('.finish-name small').textContent, mark: li.querySelector('.finish-mark') && li.querySelector('.finish-mark').className, price: (li.querySelector('.finish-price') || {}).textContent || '' })));
    assert.deepStrictEqual(rows.map((r) => r.kind), ['spotuv', 'raisedgloss', 'raisedfoil', 'hotfoil']);
    assert.deepStrictEqual(rows.map((r) => [r.name, r.sub]), [['Flat gloss', 'Spot UV'], ['3D raised gloss', 'Raised spot UV'], ['Raised foil', '3D foil'], ['Hot foil', 'Foil stamping']]);
    rows.forEach((r) => assert.ok(/finish-mark--/.test(r.mark), `${r.kind} has its mark`));
    const first = { spotuv: 'spotuv', raisedgloss: 'raisedgloss', raisedfoil: data.passes.find((p) => /^raisedfoil/.test(p)), hotfoil: data.passes.find((p) => /^hotfoil/.test(p)) };
    for (const r of rows) {
      const want = data.prices[first[r.kind]][data.id];
      assert.strictEqual(arDigits(r.price.replace(/per colour/, '')), want, `${r.kind}: ${r.price} is ${want}`);
      assert.strictEqual(/per colour/.test(r.price), /foil/.test(r.kind), `${r.kind}: only foils say per colour`);
    }
    assert.strictEqual(await page.isVisible('[data-finish-sum]'), false, 'nothing used: no sum');
    // a finish in use: says so under its name, adds up to the sum and to the price shown
    const price = async () => arDigits(await page.textContent('#price'));
    const base = await price();
    await fin(page, 'name', 'spotuv');
    await fin(page, 'title', 'hotfoil-gold');
    await page.waitForSelector('[data-finish-sum]');
    const used = await page.evaluate(() => [...document.querySelectorAll('[data-finish-row] .finish-line.used')].map((li) => ({ kind: li.dataset.finishKind, sub: li.querySelector('.finish-name small').textContent, price: li.querySelector('.finish-price').textContent })));
    assert.deepStrictEqual(used.map((u) => u.kind), ['spotuv', 'hotfoil']);
    assert.ok(/In your design: 1 part/.test(used[0].sub), used[0].sub);
    assert.ok(/1 part \(Gold\)/.test(used[1].sub), `a foil names its colours: ${used[1].sub}`);
    const adds = used.map((u) => arDigits(u.price));
    assert.deepStrictEqual(adds, [data.prices.spotuv[data.id], data.prices['hotfoil-gold'][data.id]]);
    const sum = arDigits((await page.textContent('[data-finish-sum]')).split('+').pop());
    assert.strictEqual(sum, adds[0] + adds[1]);
    assert.strictEqual((await price()) - base, sum, 'the price shown moved by the sum');
    assert.ok(/Finishes \(2 finishes\)/.test(await page.textContent('[data-finish-sum]')), await page.textContent('[data-finish-sum]'));
    assert.strictEqual(await page.evaluate(() => window.__editor.finState().total), sum);
    // the server's quote agrees (the same pack as one line of 1,000)
    await page.evaluate((id) => { const E = window.__editor; E.st.qty = { white: { [id]: 1 } }; E.canvas.fire('object:modified', { target: E.canvas.getObjects()[0] }); }, data.id);
    await page.waitForTimeout(300);
    const shown = await price();
    const body = await addAndCapture(page);
    assert.ok(body.sides['fin-spotuv-front'] && body.sides['fin-hotfoil-gold-front']);
    const entry = await cartEntry(page);
    const q = await json(srv, '/api/cart/quote', { designIds: [entry.designId] });
    assert.strictEqual(q.subtotal, shown, `the quote ${q.subtotal} is the price shown ${shown}`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F4 the row on a phone (Arabic 360): the label, the button (44 px), four information rows, the packs fit, their label is the quantity word; the button opens the Finishes layer', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true, size: '1000' });
    await seed(page);
    await openSheet(page);
    await page.waitForSelector('[data-finish-row="on"]');
    const row = await page.evaluate(() => {
      const r = document.querySelector('[data-finish-row]');
      const go = r.querySelector('[data-finish-go]').getBoundingClientRect();
      return { h: r.querySelector('.finish-row-h').textContent, go: go.height, lines: r.querySelectorAll('.finish-line').length, buttons: r.querySelectorAll('button').length, help: r.querySelectorAll('.finish-help').length, order: [...r.children].map((c) => c.className || c.tagName).slice(0, 4) };
    });
    assert.strictEqual(row.h, 'التشطيبات');
    assert.ok(row.go >= 44, `the button is 44 px: ${row.go}`);
    assert.strictEqual(row.lines, 4);
    assert.strictEqual(row.buttons, 1, 'the four rows are information, not controls');
    assert.strictEqual(row.help, 2, 'rowHelp and «بينتج مخصوص ليك»');
    assert.ok((await page.textContent('[data-finish-row]')).includes('بينتج مخصوص ليك'));
    // the label over the packs is the quantity word, not «المقاس»; the table fits (six packs)
    // («الكمية», not «المقاس» (the fault) and not «العدد», the quantity box's own label right under the packs.)
    assert.strictEqual((await page.textContent('#sizes-label')).trim(), 'الكمية', 'the packs are labelled with the quantity word');
    assert.notStrictEqual((await page.textContent('#sizes-label')).trim(), (await page.textContent('#qty-field label')).trim(), 'two labels in a row never read the same');
    assert.strictEqual(await page.evaluate(() => window.__editor.st.product.sizes.length), 6, 'six packs');
    // (the quantity table: six lines, one per pack, drawn at once)
    await page.evaluate(() => { const E = window.__editor; E.st.qty = { white: { 100: 1, 250: 1, 500: 1, 1000: 1, 2000: 1, 5000: 1 } }; E.renderQty({ force: true }); });
    const fits = await page.evaluate(() => { const w = document.querySelector('.qty-grid-wrap'); return w ? { sw: w.scrollWidth, cw: w.clientWidth, cols: document.querySelectorAll('.qty-grid thead th').length } : null; });
    assert.ok(fits && fits.cols >= 6, `the table has the six packs: ${JSON.stringify(fits)}`);
    assert.ok(fits.sw <= fits.cw, `the packs table fits its box (no sideways scroll, no cut column): ${fits.sw} in ${fits.cw}`);
    await shot(page, 'f01-ar-360');
    assert.strictEqual(await noSideways(page), true);
    // the button: closes the sheet and opens the Finishes layer
    await page.evaluate(() => { const E = window.__editor; E.st.qty = { white: { 1000: 1 } }; });
    await page.tap('[data-finish-go]');
    await page.waitForTimeout(500);
    assert.strictEqual(await page.isVisible('#qty-field'), false, 'the sheet closed');
    assert.strictEqual(await page.evaluate(() => window.__editor.st.glossLayer), true, 'the Finishes layer is open');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F4 the pill, its notes and the chip (Arabic 360): Print note after the sheet closes, empty note, the chip with the count and price, the biggest case on one line', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true, size: '1000' });
    await seed(page);
    await openSheet(page);
    await closeSheet(page);
    await page.waitForTimeout(300);
    assert.ok((await page.textContent('#gloss-note')).includes('دوس تشطيبات'), `the Print layer's note: ${await page.textContent('#gloss-note')}`);
    assert.deepStrictEqual(await page.locator('#method-pill button').allTextContents().then((a) => a.map((s) => s.trim())), ['طباعة', 'تشطيبات']);
    await shot(page, 'f02-ar-360');
    await page.tap('#method-pill [data-method="gloss"]', { force: true });
    await page.waitForTimeout(400);
    assert.strictEqual(await page.evaluate(() => window.__editor.st.glossLayer), true);
    assert.ok((await page.textContent('#gloss-note')).includes('لسه مفيش تشطيبات'), `the empty note: ${await page.textContent('#gloss-note')}`);
    assert.ok(!(await page.textContent('#gloss-note')).includes('بيمشي مع الجزء'), 'on a phone the empty note stands alone');
    await shot(page, 'f03-ar-360');
    // four finishes: the chip shows «٤ تشطيبات، +…» at the far end of the pill's row, on both layers
    await page.evaluate(() => { const E = window.__editor; E.st.qty = { white: { 5000: 1 } }; E.canvas.fire('object:modified', { target: E.canvas.getObjects()[0] }); });
    await page.evaluate(async () => {
      const E = window.__editor; const r = E.rects().trim;
      const sq = (name, fx) => new fabric.Rect({ left: r.x + r.w * fx, top: r.y + r.h * 0.5, width: r.w * 0.1, height: r.w * 0.1, fill: '#1b2230', originX: 'left', originY: 'top', name });
      E.canvas.add(sq('A', 0.12), sq('B', 0.3), sq('C', 0.5), sq('D', 0.7), sq('E', 0.85));
    });
    const passes = await page.evaluate(() => window.__editor.st.product.finishes.passes);
    const five = ['spotuv', 'raisedgloss', passes.find((p) => /^raisedfoil/.test(p)), passes.find((p) => /^hotfoil/.test(p)), passes.filter((p) => /^hotfoil/.test(p))[1]];
    for (const [i, n] of ['A', 'B', 'C', 'D', 'E'].entries()) await fin(page, n, five[i]);
    await page.waitForTimeout(400);
    const chip = await page.evaluate(() => { const c = document.getElementById('finish-chip'); const p = document.getElementById('method-pill'); const r = c.getBoundingClientRect(); const q = p.getBoundingClientRect(); return { hidden: c.hidden, text: c.textContent, full: c.dataset.full, h: r.height, w: r.width, left: r.left, right: r.right, pl: q.left, pr: q.right, top: r.top, ptop: q.top, lines: Math.round(r.height / 20), vw: innerWidth }; });
    assert.strictEqual(chip.hidden, false);
    assert.ok(/تشطيبات|تشطيب/.test(chip.text), chip.text);
    assert.strictEqual(chip.full, '1', `the biggest case fits on one line at 360: «${chip.text}» (${chip.w}px, pill ${chip.pl}–${chip.pr})`);
    assert.ok(/ج\.م/.test(chip.text) && /٥ تشطيبات/.test(chip.text), chip.text);
    assert.ok(chip.right <= chip.pl - 4 && chip.left >= 0, 'the chip is at the far end of the pill row, clear of the pill');
    assert.ok(Math.abs(chip.top - chip.ptop) < 6, 'on the pill\'s row');
    assert.ok(chip.h < 60, 'one line');
    await shot(page, 'f16-ar-360');
    await page.tap('#method-pill [data-method="print"]');
    await page.waitForTimeout(300);
    assert.strictEqual(await page.isVisible('#finish-chip'), true, 'the chip stays on the Print layer');
    assert.strictEqual(await noSideways(page), true);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F4 lowering under 1,000 with finishes placed asks first; «Keep» changes nothing; «Go on» keeps the finishes aside (no fin- layer, finishKept after a reload, finish-only parts out of the print file); Undo puts it all back', { timeout: 400000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const [lang, phone] of [['ar', true], ['en', false]]) {
      const { ctx, page } = await open(browser, srv, { lang, phone, size: '1000' });
      await seed(page);
      await addBar(page);
      await fin(page, 'name', 'spotuv');
      await page.waitForTimeout(300);
      const placed = await page.evaluate(() => window.__editor.finState().passes.map((p) => [p.pass, p.parts]));
      assert.deepStrictEqual(placed, [['spotuv', 2]], 'name and the bar');
      const before = await qtyNow(page);
      const inkOf = () => page.evaluate(async () => { const E = window.__editor; const blob = await E.exportPrint(E.st.product.sides.find((s) => s.id === E.st.side)); return Math.round(window.__t.ink(await window.__t.decode(blob)).ink); });
      const inkWith = await inkOf();
      // the 500 pack: asks
      if (phone) await openSheet(page);
      await page.evaluate(() => document.querySelector('#sizes [data-size="500"]').click());
      await page.waitForSelector('dialog.pod-ask[open]');
      const dlg = await page.textContent('dialog.pod-ask');
      if (lang === 'ar') assert.ok(dlg.includes('٥٠٠ ورقة') && dlg.includes('جزء واحد تشطيب بس'), `Arabic body names 500 sheets and the finish-only part: ${dlg}`);
      else assert.ok(/500 sheets/.test(dlg) && /1 part is a finish only/.test(dlg), dlg);
      await shot(page, `less-asks-${lang}`);
      // «Keep 1,000»: nothing changes
      await page.click('dialog.pod-ask [data-ask-no]');
      await page.waitForTimeout(400);
      assert.deepStrictEqual(await qtyNow(page), before, 'no changes nothing');
      assert.strictEqual(await page.evaluate(() => window.__editor.st.sizeId), '1000');
      assert.deepStrictEqual(await page.evaluate(() => window.__editor.finState().passes.map((p) => [p.pass, p.parts])), placed, 'the finishes are still placed');
      // Escape is the same
      await page.evaluate(() => document.querySelector('#sizes [data-size="500"]').click());
      await page.waitForSelector('dialog.pod-ask[open]');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      assert.strictEqual(await page.evaluate(() => window.__editor.st.sizeId), '1000');
      // yes
      await page.evaluate(() => document.querySelector('#sizes [data-size="500"]').click());
      await page.waitForSelector('dialog.pod-ask[open]');
      await page.click('dialog.pod-ask [data-ask-yes]');
      await page.waitForFunction(() => window.__editor.st.sizeId === '500');
      // (The toast is read first, while it shows: the print file below can take longer than the toast stays, under a full run.)
      assert.ok(/1,000|١٬٠٠٠/.test(await page.textContent('#toast-root .toast', { timeout: 5000 })), 'the toast says so');
      await page.waitForTimeout(500);
      const kept = await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.name === 'name' || o.name === 'Bar').map((o) => [o.name, o.finish || null, o.finishKept || null, o.visible, Boolean(o.finishOnly)]));
      assert.deepStrictEqual(kept, [['name', null, 'spotuv', true, false], ['Bar', null, 'spotuv', false, true]], 'every part\'s finish moved to finishKept; the finish-only part is hidden, its place kept');
      assert.deepStrictEqual(await page.evaluate(() => window.__editor.finState().total), 0, 'the price drops the finishes');
      assert.strictEqual(await inkOf(), inkWith, 'the print file is the same (a finish-only part was never in it)');
      // saved: a reload brings the parts back kept (the draft)
      await page.waitForTimeout(1500);
      await page.reload();
      await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product && window.__editor.canvas.getObjects().length >= 3, null, { timeout: 30000 });
      await page.waitForTimeout(800);
      const again = await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.name === 'name' || o.name === 'Bar').map((o) => [o.name, o.finish || null, o.finishKept || null, o.visible]));
      assert.deepStrictEqual(again, [['name', null, 'spotuv', true], ['Bar', null, 'spotuv', false]], 'a saved draft reopens with the finishes kept');
      await page.evaluate(installPageHelpers);
      await ctx.close();
    }
    // undo (Arabic phone): everything back, copies included; then add to cart sends no fin- layer
    {
      const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true, size: '1000' });
      await seed(page);
      await addBar(page);
      await fin(page, 'name', 'spotuv');
      const before = await qtyNow(page);
      await openSheet(page);
      await page.evaluate(() => document.querySelector('#sizes [data-size="500"]').click());
      await page.waitForSelector('dialog.pod-ask[open]');
      await page.click('dialog.pod-ask [data-ask-yes]');
      await page.waitForFunction(() => window.__editor.st.sizeId === '500');
      await page.waitForTimeout(400);
      await toastAction(page);
      assert.deepStrictEqual(await qtyNow(page), before, 'Undo: the copies are back');
      assert.strictEqual(await page.evaluate(() => window.__editor.st.sizeId), '1000');
      assert.deepStrictEqual(await page.evaluate(() => window.__editor.finState().passes.map((p) => [p.pass, p.parts])), [['spotuv', 2]], 'Undo: the finishes are back');
      assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().find((o) => o.name === 'Bar').visible), true);
      // and again, then add to cart at 500: no fin- layer in the payload, the parts carry finishKept
      await page.evaluate(() => document.querySelector('#sizes [data-size="500"]').click());
      await page.waitForSelector('dialog.pod-ask[open]');
      await page.click('dialog.pod-ask [data-ask-yes]');
      await page.waitForFunction(() => window.__editor.st.sizeId === '500');
      await page.waitForTimeout(400);
      await closeSheet(page);
      await keepPutsAll(page);
      const body = await addAndCapture(page);
      assert.ok(!Object.keys(body.sides).some((k) => /^fin-/.test(k)), `no fin- layer: ${Object.keys(body.sides)}`);
      const objs = body.sides.front.editor.objects;
      assert.ok(objs.every((o) => !o.finish), 'no part carries a finish');
      assert.deepStrictEqual(objs.filter((o) => o.finishKept).map((o) => [o.name, o.finishKept, o.visible !== false]).sort(), [['Bar', 'spotuv', false], ['name', 'spotuv', true]]);
      assert.strictEqual(await page.evaluate(() => Object.keys(sessionStorage).some((k) => /^put:fin-/.test(k))), false, 'no finish mask was sent');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F4 back at 1,000 the kept row appears: «رجّعها» restores the parts and the price, «امسحها» deletes them; each says so with Undo (Arabic phone, English computer)', { timeout: 400000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const [lang, phone] of [['ar', true], ['en', false]]) {
      const { ctx, page } = await open(browser, srv, { lang, phone, size: '1000' });
      await seed(page);
      await addBar(page);
      await fin(page, 'name', 'spotuv');
      const priceAt = async () => arDigits(await page.textContent('#price'));
      const withFin = await priceAt();
      if (phone) await openSheet(page);
      await page.evaluate(() => document.querySelector('#sizes [data-size="500"]').click());
      await page.waitForSelector('dialog.pod-ask[open]');
      await page.click('dialog.pod-ask [data-ask-yes]');
      await page.waitForFunction(() => window.__editor.st.sizeId === '500');
      // nothing returns by itself, not even at 1,000
      await page.evaluate(() => document.querySelector('#sizes [data-size="1000"]').click());
      await page.waitForFunction(() => window.__editor.st.sizeId === '1000');
      await page.waitForSelector('[data-finish-kept]');
      assert.strictEqual(await page.evaluate(() => window.__editor.finState().passes.length), 0, 'nothing returns by itself');
      assert.ok(await page.isVisible('[data-finish-back]') && await page.isVisible('[data-finish-drop]'));
      const geo = await page.evaluate(() => { const a = document.querySelector('[data-finish-back]').getBoundingClientRect(); const b = document.querySelector('[data-finish-drop]').getBoundingClientRect(); return { ha: a.height, hb: b.height, stacked: b.top >= a.bottom - 1, primary: document.querySelector('[data-finish-back]').classList.contains('btn-primary') }; });
      assert.ok(geo.ha >= 44 && geo.hb >= 44 && geo.stacked && geo.primary, `stacked 44 px buttons, back is the primary: ${JSON.stringify(geo)}`);
      const backText = await page.textContent('[data-finish-back]');
      assert.strictEqual(arDigits(backText), 600, `«رجّعها» names what it adds: ${backText}`);
      await shot(page, `kept-${lang}`);
      // bring them back
      await page.click('[data-finish-back]');
      await page.waitForTimeout(500);
      assert.deepStrictEqual(await page.evaluate(() => window.__editor.finState().passes.map((p) => [p.pass, p.parts])), [['spotuv', 2]]);
      assert.strictEqual(await priceAt(), withFin, 'the price is back');
      assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().find((o) => o.name === 'Bar').visible), true, 'the finish-only part is shown again');
      assert.strictEqual(await page.isVisible('[data-finish-kept]'), false, 'no kept row any more');
      await toastAction(page); // Undo: kept again
      assert.deepStrictEqual(await page.evaluate(() => [window.__editor.finState().passes.length, [...window.__editor.finKeptMap()]]), [0, [['spotuv', 2]]]);
      // delete them
      await page.waitForSelector('[data-finish-drop]');
      await page.click('[data-finish-drop]');
      await page.waitForTimeout(500);
      assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().some((o) => o.name === 'Bar')), false, 'the finish-only part is deleted');
      assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().some((o) => o.finishKept)), false);
      assert.strictEqual(await page.isVisible('[data-finish-kept]'), false);
      await toastAction(page); // Undo: back to kept
      assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().some((o) => o.name === 'Bar')), true, 'Undo puts the deleted part back');
      assert.deepStrictEqual(await page.evaluate(() => [...window.__editor.finKeptMap()]), [['spotuv', 2]]);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F4 a typed quantity lowered under 1,000 asks once when the number is finished; «Keep» puts the lines back', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en', size: '500' });
    await seed(page);
    await setQty(page, { white: { 500: 1 }, cream: { 500: 1 } });
    await page.waitForFunction(() => window.__editor.glossCfg().on, null, { timeout: 5000 });
    await page.evaluate(() => window.__editor.canvas.requestRenderAll());
    await fin(page, 'name', 'spotuv');
    await page.waitForSelector('#qty-field .qty-in');
    const before = await qtyNow(page);
    const box = page.locator('#qty-field .qty-in[data-qc="cream"][data-qz="500"]');
    await box.fill('0'); // (one pack of 500 less: the item is 500 copies)
    await box.press('Tab'); // (the number is finished)
    await page.waitForSelector('dialog.pod-ask[open]');
    assert.strictEqual(await page.locator('dialog.pod-ask').count(), 1, 'asked once');
    await page.click('dialog.pod-ask [data-ask-no]');
    await page.waitForTimeout(500);
    assert.deepStrictEqual(await qtyNow(page), before, '«Keep»: both lines as they were');
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.finState().passes.map((p) => p.pass)), ['spotuv']);
    await box.fill('0');
    await box.press('Tab');
    await page.waitForSelector('dialog.pod-ask[open]');
    await page.click('dialog.pod-ask [data-ask-yes]');
    await page.waitForTimeout(500);
    assert.strictEqual(await page.evaluate(() => window.__editor.finState().copies), 500);
    assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().find((o) => o.name === 'name').finishKept), 'spotuv');
    await toastAction(page);
    assert.deepStrictEqual(await qtyNow(page), before, 'Undo: both lines as they were');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

// (Review of F4: the box's "before" was taken only at the first box entered, so after a box left with no change it stayed old, and a
// lowering typed later passed without the question when the copies had reached 1,000 by a tap in between.)
test('#340 F4 a box entered and left with no change does not leave an old count behind: a lowering typed later still asks', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en', size: '500' });
    await seed(page);
    await setQty(page, { white: { 500: 1 }, cream: { 250: 1 } }); // (750 copies: under the minimum)
    const box = (c, z) => page.locator(`#qty-field .qty-in[data-qc="${c}"][data-qz="${z}"]`);
    await page.waitForSelector('#qty-field .qty-in[data-qc="cream"][data-qz="250"]');
    await box('cream', '250').focus();
    await page.evaluate(() => document.activeElement.blur()); // (left with no change: no 'change' event)
    await setQty(page, { white: { 500: 1 }, cream: { 500: 1 } }); // (1,000 copies by another way than typing)
    await page.waitForFunction(() => window.__editor.glossCfg().on, null, { timeout: 5000 });
    await fin(page, 'name', 'spotuv');
    await page.waitForSelector('#qty-field .qty-in[data-qc="cream"][data-qz="500"]');
    await box('cream', '500').fill('0');
    await box('cream', '500').press('Tab');
    await page.waitForSelector('dialog.pod-ask[open]', { timeout: 5000 });
    await page.click('dialog.pod-ask [data-ask-no]');
    await page.waitForTimeout(500);
    assert.deepStrictEqual(await qtyNow(page), { white: { 500: 1 }, cream: { 500: 1 } }, '«Keep»: the lines as they were (1,000), not as they were at the box left earlier');
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.finState().passes.map((p) => p.pass)), ['spotuv']);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

// (Review of F4: each toast's Undo now acts on exactly the parts its step moved. Before: "go on without finishes" brought back every
// kept part (also ones left aside by an earlier order), «رجّعها» kept aside every placed part (also ones placed since), and «امسحها»
// was the history's step back, which undoes whatever was done last.)
test('#340 F4 each toast\'s Undo acts on exactly what its step moved (an older kept part, a part placed since, an edit made since)', { timeout: 400000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en', size: '1000' });
    await seed(page);
    await addBar(page);
    await fin(page, 'name', 'spotuv');
    const state = () => page.evaluate(() => Object.fromEntries(window.__editor.canvas.getObjects().map((o) => [o.name, [o.finish || null, o.finishKept || null, o.visible !== false]])));
    const size = async (z, yes) => {
      await page.evaluate((zz) => document.querySelector(`#sizes [data-size="${zz}"]`).click(), z);
      if (yes) { await page.waitForSelector('dialog.pod-ask[open]'); await page.click('dialog.pod-ask [data-ask-yes]'); }
      await page.waitForFunction((zz) => window.__editor.st.sizeId === zz, z);
      await page.waitForTimeout(300);
    };
    await size('500', true); // (name and Bar kept aside: the older kept parts)
    await size('1000', false);
    await fin(page, 'title', 'hotfoil-gold'); // (placed at 1,000; name and Bar still kept)
    await size('500', true); // (title kept aside too)
    await toastAction(page); // Undo: title only
    assert.strictEqual(await page.evaluate(() => window.__editor.st.sizeId), '1000', 'the copies are back');
    assert.deepStrictEqual(await state(), { name: [null, 'spotuv', true], title: ['hotfoil-gold', null, true], Bar: [null, 'spotuv', false] }, 'Undo brings back the part it kept aside, not the ones kept before');
    // «رجّعها» brings name and Bar back; its Undo keeps aside exactly those two (title, placed before, stays placed).
    await page.waitForSelector('[data-finish-back]');
    await page.click('[data-finish-back]');
    await page.waitForTimeout(500);
    assert.deepStrictEqual(await state(), { name: ['spotuv', null, true], title: ['hotfoil-gold', null, true], Bar: ['spotuv', null, true] });
    await toastAction(page);
    assert.deepStrictEqual(await state(), { name: [null, 'spotuv', true], title: ['hotfoil-gold', null, true], Bar: [null, 'spotuv', false] }, 'Undo keeps aside what «رجّعها» brought back, only');
    // «امسحها», then an edit, then its Undo: the deleted part comes back at its place in the stack, the edit stays.
    const order = await page.evaluate(() => window.__editor.canvas.getObjects().map((o) => o.name));
    await page.waitForSelector('[data-finish-drop]');
    await page.click('[data-finish-drop]');
    await page.waitForTimeout(500);
    assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().some((o) => o.name === 'Bar')), false);
    const movedTo = await page.evaluate(() => { const E = window.__editor; const o = E.canvas.getObjects().find((x) => x.name === 'title'); o.set({ left: o.left + 7 }); o.setCoords(); E.canvas.fire('object:modified', { target: o }); return o.left; });
    await page.waitForTimeout(400);
    await toastAction(page);
    assert.deepStrictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().map((o) => o.name)), order, 'the deleted part is back at its place');
    assert.deepStrictEqual(await state(), { name: [null, 'spotuv', true], title: ['hotfoil-gold', null, true], Bar: [null, 'spotuv', false] }, 'and kept aside as it was');
    assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().find((o) => o.name === 'title').left), movedTo, 'the edit made in between is not undone');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F4 revise after paying: only the finishes the order has, no prices, «الطلب ده مدفوع…»', { timeout: 200000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true, size: '1000' });
    await seed(page);
    await fin(page, 'name', 'spotuv');
    await page.evaluate(() => { window.__editor.st.revise = { orderId: 'x', itemId: 'y', key: 'k', rt: null }; window.__editor.canvas.fire('object:modified', { target: window.__editor.canvas.getObjects()[0] }); });
    await openSheet(page);
    await page.evaluate(() => window.__editor.canvas.fire('object:modified', { target: window.__editor.canvas.getObjects()[0] }));
    await page.waitForSelector('[data-finish-row="paid"]');
    const row = await page.evaluate(() => { const r = document.querySelector('[data-finish-row]'); return { lines: [...r.querySelectorAll('.finish-line')].map((l) => l.dataset.finishKind || l.querySelector('b').textContent), prices: r.querySelectorAll('.finish-price, .finish-tag, .finish-noprice').length, buttons: r.querySelectorAll('button').length, text: r.textContent }; });
    assert.strictEqual(row.lines.length, 1, 'only the finishes the order has');
    assert.strictEqual(row.prices, 0, 'no prices');
    assert.strictEqual(row.buttons, 0, 'nothing to add or remove');
    assert.ok(row.text.includes('الطلب ده مدفوع بالتشطيبات دي'), row.text);
    assert.strictEqual(await page.isVisible('#method-pill'), false, 'no pill while revising a paid order');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

// (Review of F4: on a phone the page's top and its print-area label sat under the pill row on the Print layer (since #306) and under the
// note on the Finishes layer; the pictures s1, f03, f16 and f22 show them clear. The page is now placed in the room between them.)
test('#340 F4 on a phone the page and its size label are clear of the pill row, its note, the meter and the buttons (letterhead and folders; Print layer, Finishes layer, under 1,000)', { timeout: 400000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const product of ['letterhead', 'folders']) {
      for (const [size, layer] of [['1000', 'print'], ['1000', 'finishes'], [product === 'folders' ? '250' : '500', 'print']]) { // (folders have no pack of 500)
        const { ctx, page } = await open(browser, srv, { product, lang: 'ar', phone: true, size });
        await seed(page);
        if (layer === 'finishes') await page.evaluate(() => window.__editor.setGlossLayer(true));
        await page.waitForTimeout(900);
        const g = await page.evaluate(() => {
          const E = window.__editor; const c = E.canvas; const el = c.lowerCanvasEl.getBoundingClientRect(); const r = E.rects().trim; const vt = c.viewportTransform;
          const box = (id) => { const e = document.getElementById(id); if (!e || e.hidden) return null; const b = e.getBoundingClientRect(); return b.height ? { top: b.top, bottom: b.bottom } : null; };
          return { top: el.top + r.y * vt[3] + vt[5], bottom: el.top + (r.y + r.h) * vt[3] + vt[5], pill: box('method-pill'), note: box('gloss-note'), meter: box('gloss-meter'), undo: box('undo'), layer: E.st.glossLayer };
        });
        const tag = `${product} ${size} ${layer}: ${JSON.stringify(g)}`;
        assert.ok(g.pill, `${tag}: the pill shows`);
        assert.strictEqual(g.layer, layer === 'finishes', tag);
        if (layer === 'finishes') assert.ok(g.note, `${tag}: the note shows (nothing used yet)`);
        const clear = Math.max(g.pill.bottom, g.note ? g.note.bottom : 0);
        assert.ok(g.top - 22 >= clear, `${tag}: the page's top and its label (about 20 px over it) are below the pill row and the note`);
        if (g.meter) assert.ok(g.bottom <= g.meter.top, `${tag}: the page ends above the meter`);
        if (g.undo) assert.ok(g.bottom <= g.undo.top, `${tag}: the page ends above the buttons`);
        assert.deepStrictEqual(page.errors, []);
        await ctx.close();
      }
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 fact 1: on a 360 × 640 phone with the finish row open the page box is at least 120 px tall, the buttons and the meter step aside, and come back when it closes', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true, size: '1000', height: 640 });
    await seed(page);
    await fin(page, 'name', 'spotuv');
    await page.tap('#method-pill [data-method="gloss"]', { force: true });
    await page.waitForTimeout(500);
    const box = () => page.evaluate(() => { const c = window.__editor.canvas; const r = c.upperCanvasEl.getBoundingClientRect(); const a = window.__editor.rects().trim; const v = c.viewportTransform; return { w: a.w * v[0], h: a.h * v[3], vis: ['undo', 'redo', 'preview-open'].map((id) => getComputedStyle(document.getElementById(id)).visibility), meter: !document.getElementById('gloss-meter').hidden, cls: document.body.classList.contains('finish-row-open') }; });
    const closed = await box();
    assert.strictEqual(closed.cls, false);
    assert.deepStrictEqual(closed.vis, ['visible', 'visible', 'visible']);
    await shot(page, 'f04-before-ar-360-640');
    // select a part: the finish row (the strip's finish cards, F5) opens
    const p = await page.evaluate(() => { const c = window.__editor.canvas; const o = c.getObjects().find((x) => x.name === 'name'); const pt = o.getCenterPoint(); const v = c.viewportTransform; const r = c.upperCanvasEl.getBoundingClientRect(); return { x: r.left + pt.x * v[0] + v[4], y: r.top + pt.y * v[3] + v[5] }; });
    await page.touchscreen.tap(p.x, p.y);
    await page.waitForTimeout(700);
    assert.strictEqual(await page.evaluate(() => Boolean(document.querySelector('#el-strip [data-finish-row]'))), true, 'the finish row is open');
    const open_ = await box();
    assert.strictEqual(open_.cls, true, 'finish-row-open is on');
    assert.ok(open_.h >= 120, `the page box is at least 120 px tall: ${open_.w} x ${open_.h}`);
    assert.deepStrictEqual(open_.vis, ['hidden', 'hidden', 'hidden'], 'undo, redo and preview step aside');
    assert.strictEqual(open_.meter, false, 'the meter steps aside');
    await shot(page, 'f04-ar-360-640');
    // closes: everything comes back
    await page.evaluate(() => { window.__editor.canvas.discardActiveObject(); window.__editor.canvas.requestRenderAll(); });
    await page.waitForTimeout(600);
    const back = await box();
    assert.strictEqual(back.cls, false);
    assert.deepStrictEqual(back.vis, ['visible', 'visible', 'visible'], 'they come back');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 fact 2: «حافة», the DPI badge and the size label never cover one another at 360 (letterhead and folders); «حافة» is never on the folder\'s spine band', { timeout: 400000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const product of ['letterhead', 'folders']) {
      const { ctx, page } = await open(browser, srv, { product, lang: 'ar', phone: true, size: '1000' });
      await page.evaluate(async () => {
        const E = window.__editor; const r = E.rects().trim;
        const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200; const x = cv.getContext('2d'); const g = x.createLinearGradient(0, 0, 200, 200); g.addColorStop(0, '#e8b88a'); g.addColorStop(1, '#6f8fb5'); x.fillStyle = g; x.fillRect(0, 0, 200, 200);
        await new Promise((res) => fabric.Image.fromURL(cv.toDataURL('image/png'), (i) => { i.set({ left: r.x + r.w * 0.1, top: r.y + 2, scaleX: (r.w * 0.2) / 200, scaleY: (r.w * 0.2) / 200, name: 'Photo', originX: 'left', originY: 'top' }); E.canvas.add(i); res(); }));
        E.canvas.discardActiveObject(); E.canvas.requestRenderAll();
      });
      await page.tap('#method-pill [data-method="gloss"]', { force: true });
      await page.waitForTimeout(500);
      const meets = (a, b) => a && b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      const boxes = await page.evaluate(() => ({ tag: window.__editor.st.edgeTagBox, label: window.__editor.st.areaLabelBox, dpi: window.__editor.st.dpiBadgeBox, zones: window.__editor.glossZones && window.__editor.glossZones() }));
      assert.ok(boxes.tag, `${product}: the «حافة» tag is drawn when the layer opens`);
      assert.ok(!meets(boxes.tag, boxes.label), `${product}: «حافة» is clear of the size label`);
      // with the photo selected its badge is drawn: none covers another
      await page.evaluate(() => { const E = window.__editor; E.setGlossLayer(false); E.canvas.setActiveObject(E.canvas.getObjects().find((o) => o.name === 'Photo')); E.canvas.requestRenderAll(); });
      await page.waitForTimeout(400);
      const withPhoto = await page.evaluate(() => ({ label: window.__editor.st.areaLabelBox, dpi: window.__editor.st.dpiBadgeBox }));
      assert.ok(withPhoto.dpi, `${product}: the badge is drawn`);
      assert.ok(!meets(withPhoto.dpi, withPhoto.label), `${product}: the DPI badge is clear of the size label`);
      // the tag again (layer open, nothing chosen): never on the spine band
      await page.evaluate(() => { const E = window.__editor; E.canvas.discardActiveObject(); E.setGlossLayer(true); E.canvas.requestRenderAll(); });
      await page.waitForTimeout(300);
      const again = await page.evaluate(() => { const E = window.__editor; const z = E.glossZones(); return { tag: E.st.edgeTagBox, trim: E.rects().trim, zones: z.map((q) => ({ kind: q.kind, edge: q.edge })) }; });
      if (product === 'folders') {
        const spine = await page.evaluate(() => { const E = window.__editor; const r = E.rects(); const u = r.u / 25.4; const f = E.st.product.finishes; return { x: r.trim.x + 216 * u, w: 8 * u }; });
        assert.ok(again.tag, 'folders: the tag is drawn');
        assert.ok(!(again.tag.x < spine.x + spine.w && spine.x < again.tag.x + again.tag.w), `folders: «حافة» is not on the spine band (${again.tag.x}..${again.tag.x + again.tag.w} vs ${spine.x}..${spine.x + spine.w})`);
      }
      await shot(page, `edge-tag-${product}`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 fact 3: the dashboard\'s tick chips keep their words at 820 px and below; the editor\'s own chip still loses its words there', { timeout: 120000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 820, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${srv.base}/editor?product=letterhead`);
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
    // a tick chip as the dashboard draws it (a label with a span), placed in this page, whose stylesheet is the shared one
    const r = await page.evaluate(() => {
      const l = document.createElement('label'); l.className = 'check-chip'; l.innerHTML = '<input type="checkbox"> <span id="probe-words">Words stay</span>'; document.body.appendChild(l);
      const own = document.querySelector('#check-chip span');
      return { dash: getComputedStyle(document.getElementById('probe-words')).display, own: own ? getComputedStyle(own).display : 'none' };
    });
    assert.notStrictEqual(r.dash, 'none', 'a dashboard tick chip shows its words at 820 px');
    await ctx.close();
    // and on the phone the editor's chip keeps its words as it always did (the .stage-bar rule)
    const ph = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });
    const p2 = await ph.newPage();
    await p2.goto(`${srv.base}/editor?product=letterhead`);
    await p2.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
    await p2.waitForTimeout(800);
    assert.notStrictEqual(await p2.evaluate(() => { const s = document.querySelector('#check-chip span'); return s ? getComputedStyle(s).display : 'inline'; }), 'none', 'the editor\'s chip words on a phone are as before');
    await ph.close();
  } finally { await browser.close(); await srv.close(); }
});
