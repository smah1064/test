'use strict';

// Both, while testing (owner, 29 Nov: "switch it on to test it myself, and keep the cash on delivery as well"): with
// the shop's transfer details saved, checkout offers cash on delivery (chosen first, as before) or paying in advance by
// transfer; the order paid by transfer waits for its money and its page says where to send it. Phone, Arabic and
// English.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
const post = (base, url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function mugEntry(base) {
  const r = await (await post(base, '/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52);
    await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  const d = await (await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).json();
  return { designId: d.id, productId: d.productId, productName: d.productName, colorName: d.color.name, sizeLabel: d.size.label, sides: d.sides.map((s) => s.name), price: d.price, previewUrl: d.previewUrl, addedAt: new Date().toISOString() };
}

for (const lang of ['ar', 'en']) {
  test(`both (${lang}, phone): cash on delivery chosen first; a transfer chosen makes an order that waits for its money`, { timeout: 180000 }, async () => {
    const srv = await startServer({ payChoice: true });
    const { chromium, devices } = loadPlaywright();
    const browser = await chromium.launch();
    try {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 780 }, deviceScaleFactor: 1 });
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      const placeWith = async (way) => {
        await page.goto(`${srv.base}/cart`);
        await page.evaluate((list) => POD.setCart(list), [await mugEntry(srv.base)]);
        await page.goto(`${srv.base}/cart`);
        await page.waitForSelector('#pay-with:not([hidden]) #pay-opt-cod', { timeout: 60000 });
        // Both offered; cash on delivery chosen; its own box gives way to the choice.
        assert.strictEqual(await page.isChecked('#pay-opt-cod input'), true);
        assert.strictEqual(await page.isVisible('#pay-opt-transfer'), true);
        assert.strictEqual(await page.isVisible('.pay-box'), false);
        assert.strictEqual(await page.isVisible('.pay-nocancel'), false);
        assert.match(await page.textContent('#pay-with legend'), lang === 'ar' ? /اختار طريقة الدفع/ : /Choose how to pay/);
        assert.match(await page.textContent('#pay-opt-cod'), lang === 'ar' ? /الدفع عند الاستلام/ : /Cash on delivery/);
        assert.match(await page.textContent('#pay-opt-transfer'), lang === 'ar' ? /فودافون كاش أو إنستاباي/ : /Vodafone Cash or InstaPay/);
        // The button: what is ordered with cash on delivery; the amount once a transfer is picked (QA #77).
        const placeText = () => page.textContent('#place-order');
        assert.doesNotMatch(await placeText(), lang === 'ar' ? /ج\.م/ : /EGP/);
        if (way === 'transfer') {
          await page.click('#pay-opt-transfer');
          assert.strictEqual(await page.isVisible('.pay-nocancel'), true, 'no cancelling once paid: said with the transfer');
          assert.match(await placeText(), lang === 'ar' ? /أكّد الطلب: .*ج\.م/ : /Place order · EGP/);
          await page.click('#pay-opt-cod');
          assert.doesNotMatch(await placeText(), lang === 'ar' ? /ج\.م/ : /EGP/, 'back to cash: no amount');
          await page.click('#pay-opt-transfer');
        }
        await page.fill('#name', lang === 'ar' ? 'منى علي' : 'Mona Ali');
        await page.fill('#phone', '01012345678');
        await page.selectOption('#governorate', 'cairo');
        await page.fill('#city', lang === 'ar' ? 'مدينة نصر' : 'Nasr City');
        await page.fill('#address', lang === 'ar' ? '١٢ شارع عباس العقاد' : '12 Abbas El Akkad St');
        await page.check('#proof-ok-box');
        await page.click('#place-order');
        await page.waitForURL(/\/order\?/, { timeout: 60000 });
        await page.waitForSelector('.placed', { timeout: 30000 });
        return page.evaluate(async () => {
          const u = new URL(location.href);
          const id = u.searchParams.get('id');
          return POD.api('/api/orders/' + encodeURIComponent(id), { headers: POD.orderHeaders(POD.orderKey(id, u.searchParams.get('k'))) });
        });
      };
      const cod = await placeWith('cod');
      assert.deepStrictEqual(cod.payment, { method: 'cod', status: 'pending' });
      const tr = await placeWith('transfer');
      assert.deepStrictEqual([tr.payment.method, tr.payment.status], ['transfer', 'awaiting']);
      // Its page: where to send the money (both ways), in the paying-in-advance wording.
      assert.strictEqual(await page.evaluate(() => POD.payment.prepayOnly), true);
      const text = await page.textContent('body');
      assert.ok(text.includes('01012345678') && text.includes('shop@instapay'), 'where to send it');
      assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, 'no sideways scrolling');
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    } finally {
      await browser.close();
      await srv.close();
    }
  });
}
