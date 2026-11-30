'use strict';

// A customer's transfer screenshot, read in the background (#103, 3c; Management's yes, 30 Nov), as the team sees it in
// the order's payment box: what is written in it, what to look at, and «استخدم المبلغ ده», which only fills the amount
// box. Nothing is recorded until the team confirms, as before. A local stand-in answers for the Claude API.
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const sharp = require('sharp');

let mock;
let answerNow = null;
let srv;
let browser;
let helpers;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const png = (w, h, bg = '#c03') => sharp({ create: { width: w, height: h, channels: 4, background: bg } }).png().toBuffer();

async function placeOrder() {
  const c = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of c.files) {
    await fetch(`${srv.base}/api/designs/${c.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 72) });
  }
  await fetch(`${srv.base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [c.id] })).json();
  const proof = await (await fetch(`${srv.base}/api/designs/${c.id}/proof`)).json();
  const r = await post('/api/orders', { customer: { name: 'Mona', phone: '01098765432', governorate: 'cairo', city: 'Nasr', address: '1 St' }, designIds: [c.id], expectedTotal: q.total, approvals: { [c.id]: { proofHash: proof.proofHash } }, payWith: 'wallet' });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}

test.before(async () => {
  mock = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: JSON.stringify(answerNow) }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
    });
  });
  await new Promise((r) => mock.listen(0, r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${mock.address().port}`;
  process.env.ANTHROPIC_API_KEY = 'test-key';
  helpers = require('./helpers');
  srv = await helpers.startServer({ prepayOnly: true });
  browser = await helpers.loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
  mock.close();
  delete process.env.ANTHROPIC_BASE_URL;
  delete process.env.ANTHROPIC_API_KEY;
});

for (const lang of ['ar', 'en']) {
  test(`the payment box (${lang}): what the screenshot says, its warnings, «استخدم المبلغ ده» fills the box only`, { timeout: 150000 }, async () => {
    const o = await placeOrder();
    // 25 less than due, to a number that isn't ours.
    answerNow = { amount: String(o.total - 25), currency: 'EGP', date: '', time: null, reference: `RF${Date.now()}`, to: '01055550000', toName: null, from: null, fromName: null, app: 'InstaPay', status: 'success', problems: [], sure: 'high' };
    const up = await fetch(`${srv.base}/api/orders/${o.id}/proof?k=${o.key}`, { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: await png(300, 500, lang === 'ar' ? '#8a8' : '#88a') });
    assert.strictEqual(up.status, 200);
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('dialog', (d) => { errors.push(`browser box: ${d.message()}`); d.dismiss().catch(() => {}); });
    try {
      await page.goto(`${srv.base}/admin`);
      await page.fill('#password', 'secret');
      await page.click('#login button[type=submit]');
      await page.waitForSelector('#dash:not([hidden])');
      await helpers.goTab(page, 'queue');
      await page.waitForSelector(`[data-pay-open="${o.id}"]`);
      await page.click(`[data-pay-open="${o.id}"]`);
      const box = `#na-panel [data-dpay="${o.id}"]`;
      await page.waitForSelector(`${box} .dpay-read`, { timeout: 15000 });
      const text = await page.textContent(`${box} .dpay-read`);
      if (lang === 'ar') {
        assert.match(text, /صورة ١/);
        assert.match(text, /المكتوب في الصورة/);
        assert.match(text, /مش لرقمنا/);
        assert.match(text, /أقل من المطلوب/);
        assert.match(await page.textContent(`${box} [data-dpay-use]`), /استخدم المبلغ ده/);
      } else {
        assert.match(text, /Screenshot 1/);
        assert.match(text, /Read from the screenshot/);
        assert.match(await page.textContent(`${box} [data-dpay-use]`), /Use this amount/);
      }
      assert.ok(await page.locator(`${box} .dpay-read-warn`).count() >= 2, 'the warnings, one per line');
      // «استخدم المبلغ ده»: the box is filled and says what it will do; nothing is recorded.
      await page.click(`${box} [data-dpay-use]`);
      assert.strictEqual(Number(await page.inputValue(`#dpay-amt-${o.id}`)), o.total - 25);
      await page.waitForFunction((id) => (document.querySelector(`[data-dpay-hint="${id}"]`) || {}).textContent, o.id);
      assert.strictEqual(await page.isDisabled(`[data-dpay-record="${o.id}"]`), false, 'ready to record once the team checks');
      // Nothing recorded by the reading or the button.
      const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
      const now = (await (await fetch(`${srv.base}/api/admin/orders`, { headers: { Authorization: `Bearer ${token}` } })).json()).orders.find((x) => x.id === o.id);
      assert.deepStrictEqual([now.payment.status, now.payment.received], ['checking', []]);
      assert.deepStrictEqual(errors, []);
    } finally {
      await ctx.close();
    }
  });
}
