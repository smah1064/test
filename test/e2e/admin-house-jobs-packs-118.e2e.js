'use strict';

// «عند المطابع والورش»: pack products counted in packs and copies together (#118, Management's OK of 1 Dec 2026 from the
// picture). Business cards (packs of 100) in a work plan split 3 + 2 packs, both parts sent to «مطبعة النور»: the
// part tags read «دفعة أ: ٣ باكوهات (٣٠٠ نسخة)» and «دفعة ب: باكوين (٢٠٠ نسخة)» (the server's own words, `packText`),
// the quantity column the same, and a T-shirt (sold by the piece) keeps «٣ قطع». Arabic and English on a computer.
// HJ118_SHOTS=<dir> saves built-118-board.png there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.HJ118_SHOTS || '';
let srv;
let browser;
let ownerToken;
let itemId;
let shirtId;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function asOwner(url, method = 'GET', body) {
  const r = await fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: body ? JSON.stringify(body) : undefined });
  assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`);
  return r.json().catch(() => null);
}
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
async function order(design, print, name) {
  const r = await (await post('/api/designs', design)).json();
  assert.ok(r.files, JSON.stringify(r));
  for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await art(...print) : await art(60, 72) });
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const it = (await o.json()).items[0];
  // (Waiting for our review: approved, so it can be sent.)
  if (it.status === 'review') await asOwner(`/api/admin/items/${it.id}/review`, 'POST', { action: 'approve' });
  return it.id;
}

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const nour = await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' });
  const side = { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } };
  // 5 packs of 100 business cards, split 3 + 2 packs; both parts sent.
  itemId = await order({ productId: 'bizcards', color: 'matte', size: '100', quantities: [{ color: 'matte', size: '100', qty: 5 }], sides: { front: side } }, [1063, 650], 'شركة النيل');
  await asOwner(`/api/admin/items/${itemId}/plan`, 'PUT', { parts: [{ lines: [{ key: 0, qty: 3 }] }, { lines: [{ key: 0, qty: 2 }] }], steps: [{ process: 'paper', sides: ['front'] }] });
  for (const jobId of ['s1:A', 's1:B']) await asOwner(`/api/admin/items/${itemId}/send`, 'POST', { houseId: nour.id, channel: 'whatsapp', formats: ['pdf'], due: day(3), jobId });
  // A T-shirt (by the piece), sent whole.
  shirtId = await order({ productId: 'tshirt', color: 'black', size: 'M', quantities: [{ color: 'black', size: 'M', qty: 3 }], sides: { front: side } }, [3600, 4800], 'هبة محمود');
  await asOwner(`/api/admin/items/${shirtId}/send`, 'POST', { houseId: nour.id, channel: 'whatsapp', formats: ['pdf'], due: day(3) });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(lang) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}

test('the board says «٣ باكوهات (٣٠٠ نسخة)» for a pack product\'s part, «٣ قطع» for a T-shirt (Arabic and English)', { timeout: 120000 }, async () => {
  const jobs = (await asOwner('/api/admin/house-jobs')).jobs;
  const a = jobs.find((j) => j.itemId === itemId && j.jobId === 's1:A');
  assert.deepStrictEqual(a.packText, { en: '3 packs (300 copies)', ar: '٣ باكوهات (٣٠٠ نسخة)' });
  assert.ok(!('packText' in jobs.find((j) => j.itemId === shirtId)), 'by the piece: no pack words');
  const A = `${itemId}~s1:A`;
  const B = `${itemId}~s1:B`;
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await signIn(lang);
    try {
      await goTab(page, 'housejobs');
      await page.waitForSelector(`#tab-housejobs [data-hj-row="${A}"]`);
      const rowA = page.locator(`#tab-housejobs [data-hj-row="${A}"]`);
      const rowB = page.locator(`#tab-housejobs [data-hj-row="${B}"]`);
      const shirt = page.locator(`#tab-housejobs [data-hj-row="${shirtId}"]`);
      if (lang === 'ar') {
        assert.strictEqual(await rowA.locator('[data-hj-part]').textContent(), 'دفعة أ: ٣ باكوهات (٣٠٠ نسخة)');
        assert.strictEqual(await rowB.locator('[data-hj-part]').textContent(), 'دفعة ب: باكوين (٢٠٠ نسخة)');
        assert.strictEqual(await rowA.locator('.hj-qty').textContent(), '٣ باكوهات (٣٠٠ نسخة)');
        assert.strictEqual(await shirt.locator('.hj-qty').textContent(), '٣ قطع');
        // The WhatsApp reminder says it the same way.
        const remind = decodeURIComponent((await rowA.locator('[data-hj-wa="remind"]').getAttribute('href')).split('?text=')[1]);
        assert.match(remind, /٣ باكوهات \(٣٠٠ نسخة\)/, remind);
        if (SHOTS) {
          fs.mkdirSync(SHOTS, { recursive: true });
          await page.waitForTimeout(200);
          await page.locator('#tab-housejobs [data-hj-house]').first().screenshot({ path: path.join(SHOTS, 'built-118-board.png') });
        }
      } else {
        assert.match(await rowA.locator('[data-hj-part]').textContent(), /: 3 packs \(300 copies\)$/);
        assert.strictEqual(await rowA.locator('.hj-qty').textContent(), '3 packs (300 copies)');
        assert.match(await shirt.locator('.hj-qty').textContent(), /^3 pieces$/);
      }
      // The job's panel title too.
      await rowA.locator('.hj-name').click();
      await page.waitForSelector('#hj-panel #hj-h');
      assert.match(await page.textContent('#hj-panel #hj-h'), lang === 'ar' ? /٣ باكوهات \(٣٠٠ نسخة\)/ : /3 packs \(300 copies\)/);
      assert.deepStrictEqual(page.errors, []);
    } finally { await ctx.close(); }
  }
});
