'use strict';

// QA #99, S-1 (a note for the launch switch): an order placed with cash on delivery before the site moved to paying
// in advance still is one. Its page read «الدفع مقدّمًا: ٦٣٥ ج.م. … مفيش حاجة تدفعها للمندوب» and its invoice
// "Payment in advance", because the words came from the site's switch and not from the order's own way of paying.
// Here: an order placed with cash on delivery, then the pages told the switch is on (as the server says after it).
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
const plain = (s) => String(s || '').replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ');

test('a cash-on-delivery order after the switch to paying in advance: its page and invoice still say cash on delivery', { timeout: 150000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
    for (const name of d.files) {
      const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1200, 1200) : await png(60, 72);
      await fetch(`${srv.base}/api/designs/${d.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': d.uploadToken }, body });
    }
    await fetch(`${srv.base}/api/designs/${d.id}/complete`, { method: 'POST', headers: { 'x-upload-token': d.uploadToken } });
    const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
    const proofHash = (await (await fetch(`${srv.base}/api/designs/${d.id}/proof`)).json()).proofHash;
    const r = await post('/api/orders', { customer: { name: 'Mona Ali', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas St' }, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash } } });
    assert.strictEqual(r.status, 201, await r.clone().text());
    const o = await r.json();
    assert.strictEqual(o.payment.method, 'cod');

    for (const lang of ['ar', 'en']) {
      const ctx = await browser.newContext({ viewport: { width: 360, height: 780 } });
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      // The switch is on now: every answer that says how the site takes money says "in advance".
      await ctx.route(/\/api\/(orders\/[^/?]+(\?.*)?$|products(\?.*)?$)/, async (route) => {
        const res = await route.fetch();
        let body = await res.text();
        try {
          const j = JSON.parse(body);
          if (j.shop && j.shop.payment) j.shop.payment.prepayOnly = true;
          if (j.payment && typeof j.payment === 'object' && 'prepayOnly' in j.payment) j.payment.prepayOnly = true;
          body = JSON.stringify(j);
        } catch (e) { /* not JSON */ }
        await route.fulfill({ response: res, body });
      });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${srv.base}/order?id=${o.id}&k=${o.key}`);
      await page.waitForSelector('.pay-box');
      assert.strictEqual(await page.evaluate(() => POD.payment.prepayOnly), true, 'the page knows the switch is on');
      const box = plain(await page.textContent('.pay-box'));
      if (lang === 'ar') {
        assert.match(box, /^الدفع عند الاستلام: /);
        assert.match(box, /ادفع للمندوب كاش عند استلام الطلب\./);
      } else {
        assert.match(box, /^Cash on delivery: EGP/);
        assert.match(box, /Pay the courier in cash when your order arrives\./);
      }
      assert.doesNotMatch(box, /مقدّمًا|in advance|مفيش حاجة تدفعها|Nothing to pay/);
      // (The warning box, as before the switch: there is money to hand to the courier.)
      assert.strictEqual(await page.evaluate(() => getComputedStyle(document.querySelector('.pay-box')).borderTopColor), 'rgb(202, 61, 26)');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll');
      // The invoice.
      await page.goto(`${srv.base}/invoice?id=${o.id}&k=${o.key}`);
      await page.waitForSelector('.inv-pay-status');
      assert.strictEqual(await page.evaluate(() => POD.payment.prepayOnly), true);
      const inv = plain(await page.textContent('body'));
      assert.match(inv, lang === 'ar' ? /الدفع عند الاستلام/ : /Cash on delivery/);
      assert.doesNotMatch(inv, /الدفع مقدّمًا|Payment in advance/);
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
