'use strict';

// #109 (Management, 30 Nov: fix first): a signed-in customer keeps several saved designs of the same product. A mug
// design saved, then another mug design opened and changed (autosave, Save not pressed): both are in «تصميماتي
// المحفوظة» as two cards, each opening its own design; the first is never written over. Deleting one keeps the other.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

test('two mug designs: both kept, two cards, each opens its own; deleting one keeps the other', { timeout: 180000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('dialog', (d) => d.accept().catch(() => {}));
  try {
    const lib = await (await fetch(`${srv.base}/api/library`)).json();
    const mugs = lib.designs.filter((d) => (d.products || []).includes('mug')).slice(0, 2).map((d) => d.id);
    assert.strictEqual(mugs.length, 2);
    await page.goto(`${srv.base}/account`);
    const made = await page.evaluate(async () => (await fetch('/api/account/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Sara Test', phone: '01066665599', password: 'sara-password-1' }) })).status);
    assert.ok([200, 201].includes(made));
    const accountDrafts = () => page.evaluate(async () => (await (await fetch('/api/account/drafts')).json()).drafts);
    // (Polled from here: a page function that returns a promise counts as true at once.)
    const draftsCount = async (n) => { for (let i = 0; i < 40; i++) { if ((await accountDrafts()).length === n) return; await page.waitForTimeout(500); } assert.fail(`not ${n} saved designs`); };
    const ready = () => page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product && window.__editor.canvas.getObjects().length > 0, null, { timeout: 60000 });

    // 1. The first mug design, saved with «حفظ».
    await page.goto(`${srv.base}/editor?product=mug&library=${mugs[0]}`);
    await ready();
    await page.click('#save-draft');
    await draftsCount(1);
    const first = (await accountDrafts())[0];
    assert.strictEqual(first.key, 'mug');

    // 2. Another mug design opened and changed, Save not pressed: kept as a design of its own.
    await page.goto(`${srv.base}/editor?product=mug&library=${mugs[1]}`);
    await ready();
    await page.waitForTimeout(1500); // (opening is not changing: nothing saved yet)
    assert.strictEqual((await accountDrafts()).length, 1, 'just looking replaces nothing');
    await page.evaluate(() => {
      const c = window.__editor.canvas;
      const o = c.getObjects().find((x) => x.type === 'i-text' || x.type === 'textbox') || c.getObjects()[0];
      o.set(o.text !== undefined ? { text: 'Dad' } : { left: (o.left || 0) + 10 });
      c.fire('object:modified', { target: o });
    });
    await draftsCount(2);
    const both = await accountDrafts();
    assert.deepStrictEqual(both.map((d) => d.productId), ['mug', 'mug']);
    const second = both.find((d) => d.key !== 'mug');
    assert.match(second.key, /^mug~[a-z0-9]{6,12}$/);
    assert.match(page.url(), new RegExp(`draft=${second.key.replace('~', '(~|%7E)')}`), 'a reload goes on with this one');
    // The first is as it was.
    const firstNow = await page.evaluate(async () => (await (await fetch('/api/account/drafts/mug')).json()));
    assert.strictEqual(firstNow.library, mugs[0]);

    // 3. «تصميماتي المحفوظة»: two cards, each opening its own design.
    await page.goto(`${srv.base}/account?view=drafts`);
    await page.waitForFunction(() => document.querySelectorAll('[data-del-draft]').length === 2, null, { timeout: 20000 });
    const links = await page.$$eval('[data-del-draft]', (els) => els.map((b) => b.closest('article, .card, li, div').querySelector('a.btn-primary').getAttribute('href')));
    assert.ok(links.some((h) => /draft=mug(~|%7E)/.test(h)), links.join(' '));
    assert.ok(links.some((h) => h === '/editor?product=mug'), links.join(' '));
    await page.goto(`${srv.base}${links.find((h) => /draft=/.test(h))}`);
    await ready();
    assert.strictEqual(await page.evaluate(() => window.__editor.st.libraryId), mugs[1]);

    // 4. Deleting the second keeps the first.
    await page.goto(`${srv.base}/account?view=drafts`);
    await page.waitForFunction(() => document.querySelectorAll('[data-del-draft]').length === 2, null, { timeout: 20000 });
    await page.click(`[data-del-draft="${second.key}"]`);
    await page.waitForFunction(() => document.querySelectorAll('[data-del-draft]').length === 1, null, { timeout: 20000 });
    assert.deepStrictEqual((await accountDrafts()).map((d) => d.key), ['mug']);
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
    await browser.close();
    await srv.close();
  }
});
