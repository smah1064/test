'use strict';

// QA #99, G-9: the words on a gift's card were in a hover tooltip only (unreadable on a phone) and could not be put
// right after the gift was added. In the order's panel they are written out under the gift, and Management changes
// them with «عدّل الرسالة» until the order ships; the team working on orders reads them, with no button.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
const plain = (s) => String(s || '').replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();

test('a gift\'s card words in the order panel: written out, changed by Management, on a 360 px phone too', { timeout: 180000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
    const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
    const auth = { Authorization: `Bearer ${token}` };
    const created = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
    for (const name of created.files) {
      const body = name.endsWith('-print.png') ? await art(2590, 1049) : name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : await art(60, 52);
      await fetch(`${srv.base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body });
    }
    const d = await (await fetch(`${srv.base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } })).json();
    const proof = await (await fetch(`${srv.base}/api/designs/${d.id}/proof`)).json();
    const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
    const r = await post('/api/orders', { customer: { name: 'Mona Ali', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas St' }, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof.proofHash } } });
    assert.strictEqual(r.status, 201, await r.clone().text());
    const o = await r.json();
    const words = 'شكرًا إنك معانا يا منى، دي هدية بسيطة مننا ليكي ولأسرتك الكريمة';
    const g = await post(`/api/admin/orders/${o.id}/gifts`, { kind: 'copy', itemId: o.items[0].id, qty: 1, message: words }, auth);
    assert.strictEqual(g.status, 201, await g.clone().text());
    const gift = (await g.json()).gift;
    const g2 = await post(`/api/admin/orders/${o.id}/gifts`, { kind: 'copy', itemId: o.items[0].id, qty: 1, surprise: false }, auth);
    assert.strictEqual(g2.status, 201);
    const bare = (await g2.json()).gift;
    const stored = async (id) => (await (await fetch(`${srv.base}/api/admin/orders?ids=${o.id}`, { headers: auth })).json()).orders[0].items.find((x) => x.id === id).gift.message;

    for (const width of [1366, 360]) {
      const ctx = await browser.newContext({ viewport: { width, height: width < 1000 ? 780 : 900 }, ...(width < 1000 ? { isMobile: true, hasTouch: true } : {}) });
      await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('dialog', (x) => { errors.push(`a browser box: ${x.message()}`); x.dismiss().catch(() => {}); });
      await page.goto(`${srv.base}/admin`);
      await page.fill('#password', 'secret');
      await page.click('#login button[type=submit]');
      await page.waitForSelector('#dash:not([hidden])');
      await goTab(page, 'orders');
      const row = page.locator(`[data-ship-toggle="${o.id}"]:visible`).first();
      await row.waitFor({ timeout: 15000 });
      await row.click();
      await page.waitForSelector(`#na-panel.na-panel-order [data-gift-msg="${gift.id}"]`);
      // The words, whole, on the page (not in a title).
      const now = await stored(gift.id);
      const box = page.locator(`#na-panel [data-gift-msg="${gift.id}"]`);
      assert.ok(plain(await box.textContent()).startsWith(`رسالة الكارت: ${now}`), plain(await box.textContent()));
      assert.strictEqual(await box.locator('bdi').evaluate((el) => el.scrollWidth <= el.clientWidth + 1 || getComputedStyle(el).display === 'inline'), true);
      assert.strictEqual(await page.locator('#na-panel [data-gift-tag][title*="رسالة"]').count(), 0, 'no longer in a tooltip');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll');
      // A gift with no words: said, with «اكتب رسالة».
      const none = page.locator(`#na-panel [data-gift-msg="${bare.id}"]`);
      if (width === 1366) {
        assert.match(plain(await none.textContent()), /^من غير رسالة على الكارت\. اكتب رسالة$/);
        // Changed: the form opens with today's words; saved; the panel says the new ones.
        await box.locator('[data-gift-edit]').click();
        await page.waitForSelector('dialog.ask-form[open]');
        assert.strictEqual(plain(await page.textContent('dialog.ask-form h3')), 'رسالة كارت الهدية');
        assert.match(plain(await page.textContent('dialog.ask-form')), /العميل مش هيشوفها في صفحة طلبه غير بعد ما يستلم/, 'a surprise: said');
        assert.strictEqual(await page.inputValue('dialog.ask-form textarea[name="message"]'), words);
        assert.strictEqual(await page.getAttribute('dialog.ask-form textarea[name="message"]', 'maxlength'), '200');
        await page.fill('dialog.ask-form textarea[name="message"]', 'شكرًا يا منى');
        await page.click('dialog.ask-form button[type=submit]');
        await page.waitForFunction((id) => /رسالة الكارت: شكرًا يا منى/.test((document.querySelector(`#na-panel [data-gift-msg="${id}"]`) || {}).textContent || ''), gift.id, { timeout: 10000 });
        assert.strictEqual(await stored(gift.id), 'شكرًا يا منى');
        // Written on the one that had none (seen at once: its note says so).
        await page.locator(`#na-panel [data-gift-msg="${bare.id}"] [data-gift-edit]`).click();
        await page.waitForSelector('dialog.ask-form[open]');
        assert.match(plain(await page.textContent('dialog.ask-form')), /والعميل بيشوفها في صفحة طلبه/);
        await page.fill('dialog.ask-form textarea[name="message"]', 'كل سنة وانتي طيبة');
        await page.click('dialog.ask-form button[type=submit]');
        await page.waitForFunction((id) => /رسالة الكارت: كل سنة وانتي طيبة/.test((document.querySelector(`#na-panel [data-gift-msg="${id}"]`) || {}).textContent || ''), bare.id, { timeout: 10000 });
        // Closed without saving: nothing changes.
        await page.locator(`#na-panel [data-gift-msg="${bare.id}"] [data-gift-edit]`).click();
        await page.waitForSelector('dialog.ask-form[open]');
        await page.fill('dialog.ask-form textarea[name="message"]', 'لا');
        await page.click('dialog.ask-form [data-ask-close]');
        assert.strictEqual(await stored(bare.id), 'كل سنة وانتي طيبة');
      } else {
        // A phone: the button is big enough to tap.
        const h = await box.locator('[data-gift-edit]').evaluate((el) => el.getBoundingClientRect().height);
        assert.ok(h >= 44, `«عدّل الرسالة» is ${h}px high on a phone`);
      }
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
