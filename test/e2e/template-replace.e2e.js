'use strict';

// QA #26: a second template replaces the first (it landed on top of it), the customer's own pieces stay, and "Bring the
// earlier one back" undoes it. On a phone nothing stays selected after a template and one line says how to change words.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

let srv;
let browser;
test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open(product, { lang = 'en', phone = false } = {}) {
  const { devices } = loadPlaywright();
  const ctx = await browser.newContext(phone ? devices['Pixel 7'] : { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?product=${product}&color=white`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product);
  await page.waitForTimeout(600);
  return { ctx, page };
}

async function pickTemplate(page, n) {
  const before = await page.evaluate(() => JSON.stringify(window.__editor.canvas.getObjects().filter((o) => o.tplPiece).map((o) => [o.type, o.text, o.left, o.artSrc || (o.getSrc ? o.getSrc().slice(-60) : '')])));
  await page.click('.tools [data-flyout="templates"]');
  await page.waitForSelector('#template-grid .template-btn');
  await page.click(`#template-grid .template-btn >> nth=${n}`);
  await page.waitForFunction((b) => {
    const now = window.__editor.canvas.getObjects().filter((o) => o.tplPiece);
    return now.length && JSON.stringify(now.map((o) => [o.type, o.text, o.left, o.artSrc || (o.getSrc ? o.getSrc().slice(-60) : '')])) !== b;
  }, before, { timeout: 30000 });
  await page.waitForTimeout(300);
}
const pieces = (page) => page.evaluate(() => window.__editor.canvas.getObjects().map((o) => ({ tpl: Boolean(o.tplPiece), text: o.text || null, name: o.name || o.type })));

test('computer: the second template replaces the first, the customer\'s own words stay, "Bring it back" undoes it', { timeout: 120000 }, async () => {
  const { ctx, page } = await open('tshirt');
  try {
    // The customer's own words first.
    await page.evaluate(async () => {
      const t = new fabric.IText('MINE', { left: 300, top: 300, fontSize: 30 });
      window.__editor.canvas.add(t);
      window.__editor.canvas.fire('object:modified', { target: t });
    });
    await pickTemplate(page, 0);
    const first = await pieces(page);
    const firstTpl = first.filter((x) => x.tpl);
    assert.ok(firstTpl.length >= 1, JSON.stringify(first));
    assert.ok(first.some((x) => x.text === 'MINE'));
    await pickTemplate(page, 1);
    const second = await pieces(page);
    assert.ok(second.some((x) => x.text === 'MINE'), 'the customer\'s own words stay');
    assert.notDeepStrictEqual(second.filter((x) => x.tpl), firstTpl, 'the pieces changed');
    const n2 = second.filter((x) => x.tpl).length;
    assert.strictEqual(second.length, n2 + 1, `only the new template and the customer's words: ${JSON.stringify(second)}`);
    // The message and its button.
    await page.waitForSelector('.toast .toast-action');
    assert.match(await page.textContent('.toast'), /replaced the earlier one/);
    await page.click('.toast .toast-action');
    await page.waitForTimeout(600);
    assert.deepStrictEqual(await pieces(page), first, 'the earlier template is back');
    // A computer keeps the new pieces selected together.
    await pickTemplate(page, 1);
    assert.ok(await page.evaluate(() => Boolean(window.__editor.canvas.getActiveObject())));
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('phone: nothing selected after a template, one line says to tap the words', { timeout: 120000 }, async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open('tshirt', { lang, phone: true });
    try {
      // (The first templates can be pictures only: up to one with words.)
      let n = 0;
      do await pickTemplate(page, n++); while (!(await pieces(page)).some((x) => x.tpl && x.text) && n < 12);
      assert.ok((await pieces(page)).some((x) => x.tpl && x.text), 'a template with words');
      assert.strictEqual(await page.evaluate(() => Boolean(window.__editor.canvas.getActiveObject())), false, `${lang}: nothing selected`);
      await page.waitForSelector('.toast');
      assert.match(await page.textContent('#toast-root'), lang === 'ar' ? /دوس على أي كلمة/ : /Tap any words/);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  }
});
