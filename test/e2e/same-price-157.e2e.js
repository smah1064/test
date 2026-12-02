'use strict';

// More copies for the same price (Management approved the pictures on 2 Dec 2026, #157): 400 business cards cost what
// 500 do. The cart and the editor say «بنفس السعر تاخد ٥٠٠ كارت بدل ٤٠٠.» with «خليها ٥٠٠ كارت», which takes 500 at the
// same price. Arabic and English, a phone and a computer.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

async function bizcards(srv) {
  const post = (u, b) => fetch(srv.base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const { products } = await (await fetch(`${srv.base}/api/products`)).json();
  const p = products.find((x) => x.id === 'bizcards');
  const sd = p.sides[0];
  const w = Math.round(sd.printWidthIn * 300);
  const h = Math.round((w * 666) / 1062);
  const a = sd.printArea;
  const objects = [{ type: 'i-text', version: '5.3.0', text: 'Mona Ali', left: a.x + a.w * 0.2, top: a.y + a.h * 0.4, originX: 'left', originY: 'center', fontSize: Math.round(a.h * 0.16), fontFamily: 'Cairo', fill: '#111111', styles: [], scaleX: 1, scaleY: 1, angle: 0 }];
  const r = await (await post('/api/designs', { productId: p.id, color: p.colors[0].id, size: '100', sides: { [sd.id]: { editor: { objects } } } })).json();
  const img = (W, H) => sharp({ create: { width: W, height: H, channels: 4, background: '#ffffff' } }).png().toBuffer();
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>') : name.includes('print') ? await img(w, h) : await img(600, 376);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  assert.strictEqual((await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  const q = await (await post(`/api/designs/${r.id}/quantity`, { copies: 400 })).json();
  assert.strictEqual(q.count.same.copies, 500, JSON.stringify(q.count));
  return q.entry;
}

test('#157: the cart and the editor say 500 cards cost the same as 400, and one tap takes 500 at that price', { timeout: 240000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const [lang, width] of [['ar', 390], ['en', 1366]]) {
      // (A design of its own: the first run takes 500.)
      const entry = await bizcards(srv);
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      await ctx.addInitScript(([l, e]) => {
        try {
          localStorage.setItem('pod-lang', l);
          if (!sessionStorage.getItem('seeded')) { localStorage.setItem('pod-cart-v2', JSON.stringify([e])); sessionStorage.setItem('seeded', '1'); }
        } catch (err) { /* ignore */ }
      }, [lang, entry]);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${srv.base}/cart`);
      await page.waitForSelector('.cart-qty .qty-n');
      const note = page.locator('.cart-qty-note', { hasText: lang === 'ar' ? 'بنفس السعر' : 'same price' });
      await note.waitFor();
      const text = (await note.innerText()).replace(/\s+/g, ' ');
      if (lang === 'ar') assert.match(text, /بنفس السعر تاخد ٥٠٠ كارت بدل ٤٠٠\. خليها ٥٠٠ كارت/, text);
      else assert.match(text, /For the same price you get 500 cards instead of 400\. Make it 500 cards/, text);
      const price = async () => (await page.innerText('.cart-entry')).match(/[\d٠-٩][\d٠-٩٬,.]*\s*(ج\.م\.|EGP)|EGP\s*[\d,.]+/)[0];
      const before = await price();
      await note.locator('[data-qtake]').click();
      await page.waitForFunction((want) => (document.querySelector('.cart-qty .qty-n') || {}).value === want, lang === 'ar' ? '٥٠٠' : '500');
      await page.waitForTimeout(300);
      assert.strictEqual(await price(), before, 'the same price');
      assert.strictEqual(await page.locator('.cart-qty-note', { hasText: lang === 'ar' ? 'بنفس السعر' : 'same price' }).count(), 0, 'nothing more to say at 500');
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('#157: the editor\'s quantity box says it too, and takes 500 in one tap', { timeout: 240000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const entry = await bizcards(srv);
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
    const page = await ctx.newPage();
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${srv.base}/editor?design=${encodeURIComponent(entry.designId)}&cart=0`);
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product);
    await page.waitForSelector('#qty-field .qty-same');
    const text = (await page.innerText('#qty-field .qty-same')).replace(/\s+/g, ' ');
    assert.match(text, /بنفس السعر تاخد ٥٠٠ كارت بدل ٤٠٠\. خليها ٥٠٠ كارت/, text);
    const before = await page.innerText('#price');
    await page.click('#qty-field [data-qsame]');
    await page.waitForFunction(() => !document.querySelector('#qty-field .qty-same'));
    assert.match(await page.innerText('#qty-field .qty-sum'), /٥٠٠/);
    assert.strictEqual(await page.innerText('#price'), before, 'the same price');
    assert.deepStrictEqual(errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});
