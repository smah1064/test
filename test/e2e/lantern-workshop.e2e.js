'use strict';

// The lanterns' workshop pack in the dashboard (owner's must, 29 Nov 2026: #84), in the browser: an ordered lantern's
// job card offers «ملف الورشة كامل (ZIP)» first and recommended (its files below as before); «ابعت للمطبعة» offers
// the same ZIP first and ticked; admin → Products gives the plain pack for a prototype on a lantern only. Arabic 1366.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

test('a lantern job: the workshop pack first on its card and ticked to send; the plain pack in Products', { timeout: 150000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
    const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
    // A house to send to, by WhatsApp.
    const hr = await post('/api/admin/houses', { name: 'ورشة الليزر', whatsapp: '010 1234 5678', prefer: 'whatsapp' }, { Authorization: `Bearer ${token}` });
    assert.strictEqual(hr.status, 201, await hr.clone().text());
    const { products } = await (await fetch(`${srv.base}/api/products`)).json();
    const p = products.find((x) => x.id === 'familyfanous');
    const sd = p.sides[0];
    const w = Math.round(sd.printWidthIn * 300);
    const h = Math.round((w * sd.printArea.h) / sd.printArea.w);
    const r = await (await post('/api/designs', { productId: 'familyfanous', color: p.colors[0].id, size: p.sizes[0].id, sides: { front: { editor: { objects: [{ type: 'i-text', text: 'عيلة حسن' }] } } } })).json();
    for (const name of r.files) {
      const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print')
        ? await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect x="${w * 0.2}" y="${h * 0.3}" width="${w * 0.6}" height="${h * 0.3}" fill="#4e3220"/></svg>`)).png().toBuffer()
        : await sharp({ create: { width: 60, height: 60, channels: 4, background: '#fff' } }).png().toBuffer();
      await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data });
    }
    assert.strictEqual((await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
    const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
    const proof = await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json();
    const o = await post('/api/orders', { customer: { name: 'Mona', phone: '01011112222', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof.proofHash } } });
    assert.strictEqual(o.status, 201, await o.clone().text());

    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#dash:not([hidden])');
    await goTab(page, 'queue');
    await page.waitForSelector('#tab-queue [data-toggle-item]', { timeout: 20000 });
    await page.click('#tab-queue [data-toggle-item]');
    await page.waitForSelector('#na-panel.na-panel-job [data-workshop-pack]');
    // The pack first, recommended; the plaque's own files after it.
    const fmts = await page.$$eval(`#na-panel [data-download*="/${r.id}/front?format="]`, (els) => els.map((e) => [/format=([\w-]+)/.exec(e.getAttribute('data-download'))[1], e.classList.contains('btn-primary')]));
    assert.deepStrictEqual(fmts[0], ['workshop-zip', true], JSON.stringify(fmts));
    assert.ok(fmts.some(([f]) => f === 'laser-svg'), 'the LightBurn file is still there');
    // (One "recommended" on the card, the pack: the LightBurn file said it too. QA #99, L-4.)
    assert.deepStrictEqual(fmts.filter(([, rec]) => rec).map(([f]) => f), ['workshop-zip']);
    assert.strictEqual(await page.locator('#na-panel .print-files .rec').count(), 1);
    assert.ok(!fmts.some(([f]) => f === 'cut-svg'), 'the plaque is engraved, not cut: no cut-lines file');
    assert.match(await page.textContent('#na-panel [data-workshop-pack]'), /ملف الورشة كامل \(ZIP\)/);
    // The download itself.
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#na-panel [data-workshop-pack] [data-download]')]);
    assert.match(dl.suggestedFilename(), /^POD-\d+-familyfanous-workshop-pack\.zip$/);
    // «ابعت للمطبعة»: the pack first and ticked.
    await page.click('#na-panel [data-send-toggle]');
    await page.waitForSelector('#na-panel [data-send-format]');
    const sendFmts = await page.$$eval('#na-panel [data-send-format]', (els) => els.map((e) => [e.value, e.checked]));
    assert.deepStrictEqual(sendFmts[0], ['workshop-zip', true], JSON.stringify(sendFmts));
    assert.ok(!sendFmts.some(([f]) => f === 'cut-svg'), `no cut-lines file to send for a plaque that isn't cut: ${JSON.stringify(sendFmts)}`);
    await page.click('#na-panel [data-panel-close]');
    await page.waitForSelector('#na-panel', { state: 'detached' });

    // Products: the plain pack on a lantern; none on a mug.
    await goTab(page, 'products');
    // (The list draws 50 rows at a time, redesign stage 4 of #67: the lantern is searched for.)
    await page.fill('#pm-q', 'familyfanous');
    await page.waitForSelector('#pm-root [data-pm-act="edit"][data-id="familyfanous"]');
    await page.click('#pm-root .pm-row-acts [data-pm-act="edit"][data-id="familyfanous"]');
    const btn = page.locator('.pm-ehead-btns [data-download$="/lanterns/familyfanous/workshop-pack.zip"]');
    await btn.waitFor();
    assert.match(await btn.textContent(), /ملف الورشة كامل \(ZIP\)/);
    const [plain] = await Promise.all([page.waitForEvent('download'), btn.click()]);
    assert.strictEqual(plain.suggestedFilename(), 'familyfanous-workshop-pack.zip');
    assert.deepStrictEqual(errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});
