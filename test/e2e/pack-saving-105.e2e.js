'use strict';

// QA #105: 400 business cards are charged EGP 400 (never more than the pack of 500), printed as 300 + 100. The
// invoice listed the two packs at their own prices (150 + 320 = 470) under a total of 400 with nothing explaining the
// 70, said "in different colours/sizes" for one colour, and a line showing only the size said "100 cards".
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const plain = (s) => String(s || '').replace(/[‎‏⁦-⁩]/g, '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

test('400 cards as two packs: the cart line says 400 cards; the invoice\'s lines add up to its total, with the saving on its own line', { timeout: 180000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const post = (u, b, h = {}) => fetch(srv.base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(b) });
    const { products } = await (await fetch(`${srv.base}/api/products`)).json();
    const p = products.find((x) => x.id === 'bizcards');
    const sd = p.sides[0];
    const w = Math.round(sd.printWidthIn * 300);
    const h = Math.round((w * sd.printArea.h) / sd.printArea.w);
    const r = await (await post('/api/designs', { productId: p.id, color: p.colors[0].id, size: '100', sides: { [sd.id]: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
    for (const name of r.files) {
      const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await sharp({ create: { width: w, height: h, channels: 4, background: '#c22' } }).png().toBuffer() : await sharp({ create: { width: 60, height: 60, channels: 4, background: '#fff' } }).png().toBuffer();
      await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
    }
    assert.strictEqual((await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
    // One pack: its own label. Four hundred: both packs in the label.
    const one = await (await post(`/api/designs/${r.id}/quantity`, { copies: 100 })).json();
    assert.deepStrictEqual(one.entry.sizeLabel, { en: '100 cards', ar: '100 كارت' });
    const q = await (await post(`/api/designs/${r.id}/quantity`, { copies: 400 })).json();
    const id = q.entry.designId;
    assert.strictEqual(q.entry.price, 400);
    assert.deepStrictEqual(q.entry.quantities.map((l) => [l.size.id, l.qty, l.unitPrice]), [['100', 1, 150], ['300', 1, 320]]);
    assert.deepStrictEqual(q.entry.sizeLabel, { en: '400 cards', ar: '400 كارت' }, 'the whole quantity, not the first pack');
    const quote = await (await post('/api/cart/quote', { designIds: [id] })).json();
    const proof = await (await fetch(`${srv.base}/api/designs/${id}/proof`)).json();
    const o = await post('/api/orders', { customer: { name: 'Mona Ali', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas St' }, designIds: [id], expectedTotal: quote.total, approvals: { [id]: { proofHash: proof.proofHash } } });
    assert.strictEqual(o.status, 201, await o.clone().text());
    const order = await o.json();

    for (const [lang, width] of [['en', 1366], ['ar', 360]]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${srv.base}/invoice?id=${order.id}&k=${order.key}`);
      await page.waitForSelector('.inv-table tr.qty-has-sub');
      const head = plain(await page.textContent('.inv-table tr.qty-has-sub .copies'));
      assert.strictEqual(head, lang === 'en' ? '400 copies, as the packs below' : '٤٠٠ نسخة، بالباكتات اللي تحت');
      assert.doesNotMatch(plain(await page.textContent('.inv-table')), /different colours|بألوان\/مقاسات مختلفة/);
      // The lines under the item: the two packs, then the saving; together, the item's total.
      const subs = await page.$$eval('.inv-table tr.inv-sub', (rows) => rows.map((tr) => ({ saving: tr.hasAttribute('data-inv-pack-saving'), last: tr.classList.contains('last'), amount: tr.querySelector('td.num:last-child').textContent })));
      assert.deepStrictEqual(subs.map((x) => [x.saving, x.last]), [[false, false], [false, false], [true, true]]);
      // ("EGP 150" or «١٥٠ ج.م.», a saving with a minus in front: the number.)
      const num = (v) => Number(plain(v).replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/ج\.م\.|EGP/g, '').replace(/[٬,\s]/g, '').replace(/٫/g, '.').replace('−', '-'));
      assert.deepStrictEqual(subs.map((x) => num(x.amount)), [150, 320, -70], `${lang}: ${JSON.stringify(subs.map((x) => x.amount))}`);
      const total = num(await page.textContent('.inv-table tr.qty-has-sub td.num:last-child'));
      assert.strictEqual(total, 400);
      assert.strictEqual(subs.reduce((n, x) => n + num(x.amount), 0), total, 'the lines add up to the item');
      assert.match(plain(await page.textContent('[data-inv-pack-saving]')), lang === 'en' ? /^Quantity saving: never more than the next pack up/ : /^خصم الكمية: السعر ما بيزيدش عن الباكت الأكبر/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll');
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
