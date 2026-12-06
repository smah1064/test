'use strict';

/*
 * #340 F5 (Management's approval, 6 Dec 2026, "Yes and do recommended for all"; pictures f04, f05, f06, f11, f30, f40): CHOOSING a finish and a
 * foil colour. A tap on a part only selects it; the finish cards open (the strip on a phone, the panel on a computer); a clear kind applies at
 * once, a foil kind opens its colours, a colour applies; one function, chooseFinish, is one history step with its toasts; photos, finish-only
 * parts, the paper a kind does not go on, the lamination a kind needs, the limit of passes; the keyboard; saved and reopened.
 * In a real browser: Arabic phone 360 × 740 and English computer 1366 × 900, letterheads and folders.
 * Run: PREVIEW_LOCK=off node --test test/e2e/finish-pick.e2e.js   (F5_SHOTS=<folder> also writes the pictures to compare)
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadPlaywright, startServer, installPageHelpers } = require('./helpers');

const SHOTS = process.env.F5_SHOTS || '';
const launch = () => loadPlaywright().chromium.launch();

/** A phone (360 × 740, touch) or a computer (1366 × 900), in the given language, on a product at its pack of 1,000 (folders: lamination left as it is). */
async function open(browser, srv, { product = 'letterhead', lang = 'en', phone = false, size = '1000', paper = '' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? 740 : 900 }, deviceScaleFactor: SHOTS ? 2 : 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?product=${product}`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  await page.evaluate(installPageHelpers);
  if (size) {
    await page.evaluate((z) => { const b = document.querySelector(`#sizes [data-size="${z}"]`); if (b) b.click(); }, size);
    await page.waitForFunction((z) => window.__editor.st.sizeId === z, size);
  }
  if (paper) await choosePaper(page, paper);
  await page.waitForTimeout(300);
  return { ctx, page };
}
const choosePaper = async (page, id) => {
  await page.evaluate((c) => document.querySelector(`#swatches [data-color="${c}"]`).click(), id);
  await page.waitForTimeout(600);
};
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };

/** A name, a title, a round PNG logo (transparent border) and an opaque photo inside the print area. */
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
    const png = (fn) => { const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200; fn(cv.getContext('2d')); return cv.toDataURL('image/png'); };
    const logoUrl = png((x) => { x.fillStyle = '#1b2230'; x.beginPath(); x.arc(100, 100, 90, 0, 7); x.fill(); });
    const photoUrl = png((x) => { const g = x.createLinearGradient(0, 0, 200, 200); g.addColorStop(0, '#e8b88a'); g.addColorStop(1, '#6f8fb5'); x.fillStyle = g; x.fillRect(0, 0, 200, 200); });
    const img = (url, o) => new Promise((res) => fabric.Image.fromURL(url, (i) => { i.set(o); res(i); }));
    const s = (r.w * 0.2) / 200;
    c.add(await img(logoUrl, { left: r.x + r.w * 0.1, top: r.y + r.h * 0.12, scaleX: s, scaleY: s, name: 'Logo', originX: 'left', originY: 'top' }), await img(photoUrl, { left: r.x + r.w * 0.1, top: r.y + r.h * 0.6, scaleX: s, scaleY: s, name: 'Photo', originX: 'left', originY: 'top' }));
    c.discardActiveObject();
    c.requestRenderAll();
  });
}
/** A solid finish-only bar in a clear part of the page. */
const addBar = (page) => page.evaluate(() => {
  const E = window.__editor; const r = E.rects().trim;
  const bar = new fabric.Rect({ left: r.x + r.w * 0.3, top: r.y + r.h * 0.75, width: r.w * 0.4, height: r.h * 0.06, fill: '#d6451f', originX: 'left', originY: 'top', name: 'Bar' });
  bar.finish = 'spotuv'; bar.finishOnly = true; E.canvas.add(bar); E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: bar });
});
const layer = (page) => page.evaluate(() => { window.__editor.setFinishLayer(true); });
/** Selects a part as a tap does (Fabric selects it; the cards open). */
const select = async (page, name) => {
  await page.evaluate((n) => { const E = window.__editor; E.canvas.discardActiveObject(); E.canvas.setActiveObject(E.canvas.getObjects().find((o) => o.name === n)); E.canvas.fire('selection:created'); E.canvas.requestRenderAll(); }, name);
  await page.waitForTimeout(350);
};
const finishOf = (page, name) => page.evaluate((n) => window.__editor.canvas.getObjects().find((o) => o.name === n).finish || null, name);
const root = (phone) => (phone ? '#el-strip' : '#props');
const card = (page, phone, key) => page.locator(`${root(phone)} [data-fcard="${key}"]`);
const col = (page, phone, pass) => page.locator(`${root(phone)} [data-fcol="${pass}"]`);
const arDigits = (s) => { const m = String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬,]/g, '').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : NaN; };
const priceNow = async (page) => arDigits(await page.textContent('#price'));
const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('#toast-root .toast')].map((x) => x.textContent));
const clearToasts = (page) => page.evaluate(() => { const r = document.getElementById('toast-root'); if (r) r.innerHTML = ''; });
const toastUndo = async (page) => { await page.waitForSelector('#toast-root .toast-action', { timeout: 5000 }); await page.locator('#toast-root .toast-action').last().click(); await page.waitForTimeout(500); };
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.scrollWidth <= window.innerWidth + 1);
const W = {
  ar: { plain: 'عادي', inUse: 'مستخدم', hot: 'بصمة فويل ذهبي', gold: 'ذهبي', photo: 'الصور مش بتاخد تشطيبات', kraft: 'مش على كرافت', lam: 'خلّينا السلوفان مط', gone: 'مفيش', max: 'وصلت للحد', changePaper: 'غيّر الورق', logoFoil: 'اللوجو كله هيبقى فويل بلون واحد' },
  en: { plain: 'Plain', inUse: 'In use', hot: 'Hot foil, gold', gold: 'Gold', photo: "Photos can't take a finish", kraft: 'Not on kraft', lam: 'We changed the lamination to matte', gone: 'No Hot foil, gold', max: 'Limit reached', changePaper: 'Change the paper', logoFoil: 'The whole logo becomes foil in one colour' },
};

test('#340 F5 1 the cards: a radio group named with the part, «عادي» checked, five cards, 44 px, nothing sideways, the strip as high as f04', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const [product, lang, phone] of [['letterhead', 'ar', true], ['letterhead', 'en', false], ['folders', 'ar', true]]) {
      const { ctx, page } = await open(browser, srv, { product, lang, phone });
      await seed(page);
      await layer(page);
      await select(page, 'Logo');
      const group = page.locator(`${root(phone)} [role="radiogroup"]`).first();
      assert.ok((await group.getAttribute('aria-label')).includes('Logo'), `${product}: the group is named with the part's name`);
      assert.strictEqual(await card(page, phone, 'plain').getAttribute('aria-checked'), 'true', 'plain is checked');
      assert.strictEqual(await page.locator(`${root(phone)} [data-fcard]`).count(), 5, 'plain and the four kinds');
      assert.deepStrictEqual(await page.locator(`${root(phone)} [role="radio"]`).evaluateAll((l) => l.map((e) => e.getAttribute('role'))), Array(5).fill('radio'));
      for (const b of await page.locator(`${root(phone)} [data-fcard]`).all()) {
        const r = await b.boundingBox();
        assert.ok(r.height >= 43.5 && r.width >= 43.5, `a card is at least 44 px (${r.width} x ${r.height})`);
      }
      assert.strictEqual(await page.locator(`${root(phone)} [data-fcard][tabindex="0"]`).count(), 1, 'one stop in the group');
      // (review of F5: a printed part on the Finishes layer has no bubble on a phone (f04, f06, f04-ar-360-640); the computer keeps it (f11))
      assert.strictEqual(await page.locator('#float-bar').evaluate((e) => e.hidden), phone, phone ? 'no bubble on a printed part on a phone' : 'the computer keeps the bubble');
      if (!phone) {
        // (review of F5: the cards are the FIRST thing in the panel (f11), also for a text, whose own settings styles.css lifts to the top)
        await select(page, 'name');
        const tops = await page.evaluate(() => { const top = (e) => e.getBoundingClientRect().top; const pick = document.querySelector('#props .finish-pick'); return { pick: top(pick), rest: [...document.querySelectorAll('#props > .pgroup')].map(top) }; });
        assert.ok(tops.rest.length > 0 && tops.rest.every((y) => y > tops.pick), `the cards come before the text's settings: ${JSON.stringify(tops)}`);
        await select(page, 'Logo');
      }
      if (phone) {
        assert.strictEqual(await noSideways(page), true, 'nothing scrolls sideways at 360');
        assert.strictEqual(await page.locator('#el-strip').evaluate((e) => e.scrollWidth <= e.clientWidth + 1), true, 'the strip does not scroll sideways');
        const h = (await page.locator('#el-strip .finish-pick').boundingBox()).height;
        assert.ok(Math.abs(h - 158) <= 12, `title and grid are about 158 px high as in f04 (${h})`);
        if (product === 'letterhead') await shot(page, 'f04');
      } else await shot(page, 'f11-cards');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5 2 the colours: raised foil 5, hot foil 6 (white last); focus on the first colour; the back link gives the cards back with focus on the foil card (phone); on a computer they open under the cards', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const [lang, phone] of [['ar', true], ['en', false]]) {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await seed(page);
      await layer(page);
      await select(page, 'Logo');
      await card(page, phone, 'raisedfoil').click();
      assert.strictEqual(await page.locator(`${root(phone)} [data-fcol]`).count(), 5, 'raised foil: five colours');
      assert.strictEqual(await finishOf(page, 'Logo'), null, 'nothing applied until a colour is tapped');
      assert.strictEqual(await page.locator(`${root(phone)} [role="radiogroup"]`).last().getAttribute('aria-label'), lang === 'ar' ? 'لون الفويل' : 'Foil colour');
      if (phone) {
        assert.strictEqual(await page.locator('#el-strip [data-fcard]').count(), 0, 'the colours take the cards\' place');
        const b = await page.locator('#el-strip [data-fback]').boundingBox();
        assert.ok(b.height >= 43.5, 'the back link is a 44 px target');
        await page.locator('#el-strip [data-fback]').click();
        assert.strictEqual(await page.evaluate(() => document.activeElement.dataset.fcard), 'raisedfoil', 'the back link returns the focus to the foil card');
        await card(page, phone, 'hotfoil').click();
        await shot(page, 'f05');
      } else {
        assert.ok(await page.locator('#props [data-fcard]').count() === 5, 'the cards stay on a computer (f11)');
        await card(page, phone, 'hotfoil').click();
      }
      const passes = await page.locator(`${root(phone)} [data-fcol]`).evaluateAll((l) => l.map((e) => e.dataset.fcol));
      assert.deepStrictEqual(passes, ['hotfoil-gold', 'hotfoil-silver', 'hotfoil-rosegold', 'hotfoil-holo', 'hotfoil-glitter', 'hotfoil-white'], 'hot foil: six colours, white last');
      assert.strictEqual(await page.evaluate(() => document.activeElement.dataset.fcol), 'hotfoil-gold', 'the focus moves to the first colour');
      assert.strictEqual(await finishOf(page, 'Logo'), null);
      for (const b of await page.locator(`${root(phone)} [data-fcol]`).all()) assert.ok((await b.boundingBox()).height >= 43.5);
      if (phone) assert.strictEqual(await noSideways(page), true);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5 3 and 4 a colour applies the pass: +800 at 1,000, the toast, a second part with the same colour adds 0 and shows the tick; Undo and the main Undo take one step back; «عادي» drops the price with finish.gone', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const [lang, phone] of [['ar', true], ['en', false]]) {
      const w = W[lang];
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await seed(page);
      await layer(page);
      const base = await priceNow(page);
      await select(page, 'name');
      await card(page, phone, 'hotfoil').click();
      await col(page, phone, 'hotfoil-gold').click();
      assert.strictEqual(await finishOf(page, 'name'), 'hotfoil-gold');
      const st = await page.evaluate(() => window.__editor.finState());
      assert.strictEqual(st.total, 800, 'hot foil at 1,000 letterheads adds 800');
      assert.strictEqual((await priceNow(page)) - base, 800, 'the price shown rises by 800');
      assert.ok((await toasts(page)).some((x) => x.includes(w.hot) && /800|٨٠٠/.test(x)), `the toast finish.added: ${JSON.stringify(await toasts(page))}`);
      await shot(page, phone ? 'f06' : 'f11-gold');
      // Undo on the toast: exactly that step.
      await toastUndo(page);
      assert.strictEqual(await finishOf(page, 'name'), null);
      assert.strictEqual((await page.evaluate(() => window.__editor.finState().total)), 0);
      assert.strictEqual(await priceNow(page), base);
      // The main Undo (Ctrl+Z) also takes one step back.
      await select(page, 'name');
      await card(page, phone, 'hotfoil').click();
      await col(page, phone, 'hotfoil-gold').click();
      assert.strictEqual(await finishOf(page, 'name'), 'hotfoil-gold');
      await page.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
      await page.keyboard.press('Control+z');
      await page.waitForFunction(() => !window.__editor.canvas.getObjects().find((o) => o.name === 'name').finish, null, { timeout: 5000 });
      assert.strictEqual(await page.evaluate(() => window.__editor.finState().total), 0, 'the main Undo took the finish back');
      // Again, then a second part with the same colour: 0 more, the tick, «مستخدم», no toast.
      await select(page, 'name');
      await card(page, phone, 'hotfoil').click();
      await col(page, phone, 'hotfoil-gold').click();
      await select(page, 'title');
      assert.ok((await card(page, phone, 'hotfoil').textContent()).includes(w.inUse), 'the card says «مستخدم» / "In use"');
      assert.ok((await card(page, phone, 'hotfoil').getAttribute('aria-label')).length > 0);
      await card(page, phone, 'hotfoil').click();
      assert.strictEqual(await col(page, phone, 'hotfoil-gold').locator('.foil-tick').count(), 1, 'the tick on the gold disc');
      assert.strictEqual(await col(page, phone, 'hotfoil-silver').locator('.foil-tick').count(), 0);
      await clearToasts(page);
      await col(page, phone, 'hotfoil-gold').click();
      assert.strictEqual(await finishOf(page, 'title'), 'hotfoil-gold');
      assert.strictEqual(await page.evaluate(() => window.__editor.finState().total), 800, 'the same colour on a second part adds nothing');
      assert.deepStrictEqual(await toasts(page), [], 'no toast for a later use');
      // Back to «عادي» on the first part: the pass stays (the second part has it): no toast; on the last part: finish.gone.
      await select(page, 'name');
      await card(page, phone, 'plain').click();
      assert.strictEqual(await finishOf(page, 'name'), null);
      assert.deepStrictEqual(await toasts(page), []);
      await select(page, 'title');
      await card(page, phone, 'plain').click();
      assert.strictEqual(await page.evaluate(() => window.__editor.finState().total), 0, 'the last part leaving drops the price');
      assert.ok((await toasts(page)).some((x) => x.includes(w.gone) && /800|٨٠٠/.test(x)), `the toast finish.gone: ${JSON.stringify(await toasts(page))}`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5 5 a photo: the grid is disabled, a tap and Enter change nothing, finish.photo shows', { timeout: 240000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const [lang, phone] of [['ar', true], ['en', false]]) {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await seed(page);
      await layer(page);
      await select(page, 'Photo');
      assert.strictEqual(await page.locator(`${root(phone)} [role="radiogroup"]`).getAttribute('aria-disabled'), 'true');
      assert.strictEqual(await page.locator(`${root(phone)} [data-fcard]`).evaluateAll((l) => l.every((e) => e.getAttribute('aria-disabled') === 'true')), true);
      assert.ok((await page.textContent(root(phone))).includes(W[lang].photo));
      await card(page, phone, 'spotuv').click({ force: true }); // (Playwright will not click an aria-disabled element unless forced: a real finger can)
      await card(page, phone, 'spotuv').focus();
      await page.keyboard.press('Enter');
      await card(page, phone, 'hotfoil').click({ force: true });
      assert.strictEqual(await finishOf(page, 'Photo'), null, 'nothing changed');
      assert.strictEqual(await page.locator(`${root(phone)} [data-fcol]`).count(), 0, 'no colours open');
      if (phone) await shot(page, 'photo');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5 6 a finish-only part: no «عادي»; the bin card deletes it', { timeout: 240000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const [lang, phone] of [['ar', true], ['en', false]]) {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await seed(page);
      await layer(page);
      await addBar(page);
      await select(page, 'Bar');
      assert.strictEqual(await card(page, phone, 'plain').count(), 0, 'no «عادي» on a finish-only part');
      assert.strictEqual(await page.locator(`${root(phone)} [role="radiogroup"] [data-fdel]`).count(), 0, 'the bin card is outside the group');
      assert.strictEqual(await page.locator(`${root(phone)} [data-fdel]`).count(), 1);
      assert.strictEqual(await page.locator(`${root(phone)} [data-fdel]`).evaluate((e) => e.tagName), 'BUTTON');
      // (review of F5: a finish-only shape keeps its bubble with copy and delete, as f30, on a phone too)
      assert.strictEqual(await page.locator('#float-bar').evaluate((e) => !e.hidden && Boolean(e.querySelector('[data-fb="duplicate"]')) && Boolean(e.querySelector('[data-fb="delete"]'))), true, 'a finish-only part keeps copy and delete');
      // (the group is display: contents so the bin card can sit beside it: it must still be a radiogroup with its name, and its five-less radios must be found by role)
      const gname = await page.locator(`${root(phone)} [role="radiogroup"]`).getAttribute('aria-label');
      assert.strictEqual(await page.locator(root(phone)).getByRole('radiogroup', { name: gname }).count(), 1, 'a radiogroup with its name in the accessibility tree');
      assert.strictEqual(await page.locator(root(phone)).getByRole('radiogroup', { name: gname }).getByRole('radio').count(), 4, 'with its four radios');
      await page.locator(`${root(phone)} [data-fdel]`).click();
      await page.waitForTimeout(300);
      assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().some((o) => o.name === 'Bar')), false, 'deleted');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5 7 folders on kraft: raised gloss and raised foil greyed with the paper tag, the reason and the link; choosing glossy paper while raised foil is used asks first (No keeps, Yes removes)', { timeout: 400000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const [lang, phone] of [['ar', true], ['en', false]]) {
      const w = W[lang];
      const { ctx, page } = await open(browser, srv, { product: 'folders', lang, phone, paper: 'kraft' });
      await seed(page);
      await layer(page);
      await select(page, 'Logo');
      for (const k of ['raisedgloss', 'raisedfoil']) {
        assert.strictEqual(await card(page, phone, k).getAttribute('aria-disabled'), 'true', `${k} is greyed on kraft`);
        assert.ok((await card(page, phone, k).textContent()).includes(w.kraft));
        assert.strictEqual(await card(page, phone, k).evaluate((e) => getComputedStyle(e).borderTopStyle), 'dashed');
        // (review of F5: the tag is whole, as f30, never cut with an ellipsis at 360)
        assert.strictEqual(await card(page, phone, k).locator('.finish-card-tag').evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis' && e.getBoundingClientRect().right <= e.closest('.finish-card').getBoundingClientRect().right + 0.5 && e.getBoundingClientRect().left >= e.closest('.finish-card').getBoundingClientRect().left - 0.5), true, `${k}: the paper tag is whole and inside its card`);
      }
      assert.strictEqual(await card(page, phone, 'spotuv').getAttribute('aria-disabled'), null, 'flat gloss goes on kraft');
      assert.strictEqual(await card(page, phone, 'hotfoil').getAttribute('aria-disabled'), null, 'hot foil goes on every paper');
      await card(page, phone, 'raisedgloss').click({ force: true });
      await card(page, phone, 'raisedgloss').click({ force: true });
      assert.strictEqual(await finishOf(page, 'Logo'), null, 'a greyed card does nothing');
      assert.ok((await page.textContent(`${root(phone)} .finish-paper`)).includes(lang === 'ar' ? 'لمعة بارزة 3D' : '3D raised gloss'), 'finish.notWith names the kind tapped');
      await card(page, phone, 'raisedfoil').click({ force: true });
      assert.ok((await page.textContent(`${root(phone)} .finish-paper`)).includes(lang === 'ar' ? 'فويل بارز' : 'Raised foil'), 'and the last one tapped');
      const link = page.locator(`${root(phone)} [data-fpaper]`);
      assert.ok((await link.boundingBox()).height >= 43.5, 'the link is a 44 px target');
      assert.ok((await link.textContent()).includes(w.changePaper));
      if (phone) await shot(page, 'f30');
      await link.click();
      await page.waitForTimeout(400);
      if (phone) assert.strictEqual(await page.evaluate(() => window.__editor.st.sheet), 'product', 'the product sheet opens where the paper is');
      else assert.strictEqual(await page.evaluate(() => Boolean(document.activeElement.closest('#swatches'))), true, 'the swatches get the focus');
      if (phone) await page.evaluate(() => document.getElementById('sheet-close').click());
      // Matte paper, raised foil gold in use, then glossy paper: asks first.
      await choosePaper(page, 'matte');
      await select(page, 'Logo');
      await page.evaluate(() => { const E = window.__editor; E.setFinish(E.canvas.getObjects().find((o) => o.name === 'Logo'), 'raisedfoil-gold'); });
      assert.strictEqual(await finishOf(page, 'Logo'), 'raisedfoil-gold');
      await page.evaluate(() => document.querySelector('#swatches [data-color="gloss"]').click());
      await page.waitForSelector('dialog.pod-ask[open]');
      await page.click('dialog.pod-ask [data-ask-no]');
      await page.waitForTimeout(400);
      assert.strictEqual(await page.evaluate(() => window.__editor.st.colorId), 'matte', 'No: the paper is the same');
      assert.strictEqual(await finishOf(page, 'Logo'), 'raisedfoil-gold', 'No: the finish stays');
      await page.evaluate(() => document.querySelector('#swatches [data-color="gloss"]').click());
      await page.waitForSelector('dialog.pod-ask[open]');
      await page.click('dialog.pod-ask [data-ask-yes]');
      await page.waitForFunction(() => window.__editor.st.colorId === 'gloss', null, { timeout: 8000 });
      assert.strictEqual(await finishOf(page, 'Logo'), null, 'Yes: the paper changed and the finish left');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5 8 folders: the first flat gloss sets the lamination to matte (finish.lamChanged); the toast Undo puts BOTH back; the other lamination chips are disabled while it is used', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const [lang, phone] of [['ar', true], ['en', false]]) {
      const w = W[lang];
      const { ctx, page } = await open(browser, srv, { product: 'folders', lang, phone });
      await seed(page);
      await layer(page);
      const lamBefore = await page.evaluate(() => JSON.stringify((window.__editor.st.options || {}).lamination || null));
      assert.notStrictEqual(lamBefore, JSON.stringify('matte'), 'the lamination is not matte to begin with');
      const base = await priceNow(page);
      await select(page, 'Logo');
      await card(page, phone, 'spotuv').click();
      assert.strictEqual(await finishOf(page, 'Logo'), 'spotuv');
      assert.strictEqual(await page.evaluate(() => window.__editor.st.options.lamination), 'matte', 'set to matte, as a tap on the chip does');
      assert.ok((await toasts(page)).some((x) => x.includes(w.lam)), `the toast finish.lamChanged: ${JSON.stringify(await toasts(page))}`);
      assert.strictEqual((await priceNow(page)) - base, 1800, 'the finish adds 1,800 and the lamination nothing more');
      // The chips: while a part uses the kind, the other laminations are greyed.
      const chips = await page.evaluate(() => [...document.querySelectorAll('#prod-options [data-opt="lamination"]')].map((b) => [b.dataset.choice, b.getAttribute('aria-disabled'), b.textContent.length]));
      assert.ok(chips.filter(([c]) => c !== 'matte').length >= 1 && chips.filter(([c]) => c !== 'matte').every(([, d]) => d === 'true'), JSON.stringify(chips));
      assert.strictEqual(chips.find(([c]) => c === 'matte')[1], null);
      await page.evaluate(() => document.querySelector('#prod-options [data-opt="lamination"]:not([data-choice="matte"])').click());
      assert.strictEqual(await page.evaluate(() => window.__editor.st.options.lamination), 'matte', 'a tap on a greyed chip does nothing');
      if (phone) await shot(page, 'lam');
      // The toast's Undo restores both.
      await toastUndo(page);
      assert.strictEqual(await finishOf(page, 'Logo'), null, 'the finish is back to nothing');
      assert.strictEqual(await page.evaluate(() => JSON.stringify((window.__editor.st.options || {}).lamination || null)), lamBefore, 'and the lamination as it was');
      assert.strictEqual(await page.evaluate(() => [...document.querySelectorAll('#prod-options [data-opt="lamination"]')].some((b) => b.getAttribute('aria-disabled') === 'true')), false, 'the chips are free again');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5 9 the limit: with maxPasses 2 and two passes in use, the other cards and colours are greyed with the tag and the line; the ones in use stay free', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const [lang, phone] of [['ar', true], ['en', false]]) {
      const w = W[lang];
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await seed(page);
      await layer(page);
      await page.evaluate(() => { window.__editor.st.product.finishes.maxPasses = 2; const E = window.__editor; E.setFinish(E.canvas.getObjects().find((o) => o.name === 'name'), 'spotuv'); E.setFinish(E.canvas.getObjects().find((o) => o.name === 'title'), 'hotfoil-gold'); });
      await select(page, 'Logo');
      for (const k of ['raisedgloss', 'raisedfoil']) {
        assert.strictEqual(await card(page, phone, k).getAttribute('aria-disabled'), 'true', `${k} greyed`);
        assert.ok((await card(page, phone, k).textContent()).includes(w.max), 'with the tag');
      }
      assert.strictEqual(await card(page, phone, 'spotuv').getAttribute('aria-disabled'), null, 'a pass in use stays free');
      assert.strictEqual(await card(page, phone, 'hotfoil').getAttribute('aria-disabled'), null);
      assert.ok((await page.textContent(root(phone))).includes(lang === 'ar' ? 'لحد ٢ تشطيبات' : 'up to 2 finishes'), 'and the line under them');
      await card(page, phone, 'hotfoil').click();
      assert.strictEqual(await col(page, phone, 'hotfoil-gold').getAttribute('aria-disabled'), null, 'the colour in use is free');
      assert.strictEqual(await col(page, phone, 'hotfoil-silver').getAttribute('aria-disabled'), 'true', 'another colour is greyed');
      await col(page, phone, 'hotfoil-silver').click({ force: true });
      assert.strictEqual(await finishOf(page, 'Logo'), null, 'and does nothing');
      if (phone) await shot(page, 'limit');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5 10 the keyboard: arrows move the focus without choosing, Enter chooses, Left and Right are swapped in Arabic, one stop per group', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const [lang, phone] of [['ar', true], ['en', false]]) {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await seed(page);
      await layer(page);
      await select(page, 'Logo');
      const at = () => page.evaluate(() => document.activeElement.dataset.fcard || document.activeElement.dataset.fcol || null);
      await card(page, phone, 'plain').focus();
      const next = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight';
      const prev = lang === 'ar' ? 'ArrowRight' : 'ArrowLeft';
      await page.keyboard.press(next);
      assert.strictEqual(await at(), 'spotuv', `${next} goes to the next card`);
      assert.strictEqual(await finishOf(page, 'Logo'), null, 'an arrow only moves');
      assert.strictEqual(await page.locator(`${root(phone)} [data-fcard][tabindex="0"]`).count(), 1, 'one stop in the group');
      await page.keyboard.press(prev);
      assert.strictEqual(await at(), 'plain', `${prev} goes back`);
      await page.keyboard.press('End');
      assert.strictEqual(await at(), 'hotfoil');
      await page.keyboard.press('Home');
      assert.strictEqual(await at(), 'plain');
      await page.keyboard.press('ArrowDown'); // (a row down: three columns on a phone, two on a computer)
      assert.strictEqual(await at(), phone ? 'raisedfoil' : 'raisedgloss');
      await page.keyboard.press('ArrowUp');
      assert.strictEqual(await at(), 'plain');
      assert.strictEqual(await finishOf(page, 'Logo'), null, 'still nothing chosen');
      await page.keyboard.press(next);
      await page.keyboard.press('Enter');
      assert.strictEqual(await finishOf(page, 'Logo'), 'spotuv', 'Enter chooses');
      assert.strictEqual(await at(), 'spotuv', 'and the focus stays on the card');
      // An arrow key on a finish-only part's card moves the focus and never the part.
      await addBar(page);
      await select(page, 'Bar');
      const pos = () => page.evaluate(() => { const o = window.__editor.canvas.getObjects().find((x) => x.name === 'Bar'); return [o.left, o.top]; });
      const before = await pos();
      await card(page, phone, 'spotuv').focus();
      for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End']) await page.keyboard.press(k);
      assert.deepStrictEqual(await pos(), before, 'the arrows did not move the finish-only part');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F5 11 saved and reloaded: the passes come back; an old design with finish: spotuv opens with its flat gloss card checked', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en', phone: false });
    await seed(page);
    await layer(page);
    await page.evaluate(() => { const E = window.__editor; E.setFinish(E.canvas.getObjects().find((o) => o.name === 'name'), 'hotfoil-gold'); E.setFinish(E.canvas.getObjects().find((o) => o.name === 'title'), 'spotuv'); });
    await page.waitForTimeout(2000);
    await page.reload();
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product && window.__editor.canvas.getObjects().length >= 4, null, { timeout: 30000 });
    await page.waitForTimeout(800);
    assert.deepStrictEqual(await page.evaluate(() => ['name', 'title'].map((n) => window.__editor.canvas.getObjects().find((o) => o.name === n).finish || null)), ['hotfoil-gold', 'spotuv'], 'the chosen passes come back');
    await layer(page);
    await select(page, 'title');
    assert.strictEqual(await card(page, false, 'spotuv').getAttribute('aria-checked'), 'true', 'an old design (finish: spotuv) opens with its flat gloss card checked');
    await select(page, 'name');
    assert.strictEqual(await card(page, false, 'hotfoil').getAttribute('aria-checked'), 'true');
    await card(page, false, 'hotfoil').click(); // (a checked foil card opens its colours)
    assert.strictEqual(await col(page, false, 'hotfoil-gold').getAttribute('aria-checked'), 'true');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});
