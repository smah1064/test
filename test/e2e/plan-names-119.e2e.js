'use strict';

// #119 (Management's decision, 1 Dec 2026) in the page: a names list can be split into parts; the split form says
// which names each part takes as the numbers are typed; the plan says each part's names and, for packs, «٣ باكوهات
// (٣٠٠ نسخة)» (#118); the send form names a part's files «الأسماء ١–٣ بس · …», not «كل الأسماء».
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const ROWS = [['Ahmed Samir'], ['منى علي'], ['Sara Hassan'], ['كريم عادل'], ['Laila Mahmoud']];
let srv;
let browser;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const solid = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 240, g: 240, b: 230, alpha: 1 } } }).png().toBuffer();

async function namesOrder() {
  const BOX = { x: 100, y: 200, w: 700, h: 150 };
  const r = await (await post('/api/designs', { productId: 'bizcards', color: 'matte', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: '{Name}' }] } } }, merge: { columns: ['Name'], rows: ROWS, sides: { front: { box: BOX } } } })).json();
  const print = await solid(1098, 648);
  const pic = await solid(BOX.w, BOX.h);
  for (const f of r.files) {
    const body = f === 'front-print.png' || f === 'front-merge-base.png' ? print : f === 'front-merge.bin' ? Buffer.concat(ROWS.map(() => pic)) : f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : await solid(60, 36);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  const done = await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  assert.strictEqual(done.status, 200, await done.clone().text());
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { name: 'شركة النيل', phone: '01055556677', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const order = await o.json();
  // (A names list is always checked in Review first: passed here.)
  const ok = await fetch(`${srv.base}/api/admin/items/${order.items[0].id}/review`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ action: 'approve' }) });
  assert.ok(ok.ok, await ok.clone().text());
  return order;
}

let token;
test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  await fetch(`${srv.base}/api/admin/houses`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ name: 'مطبعة النور', whatsapp: '01112223344', prefer: 'whatsapp' }) });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

for (const [w, name] of [[1366, 'desktop'], [390, 'phone']]) {
  test(`a names list split into parts, on a ${name}: each part's names, packs, and its own files`, { timeout: 180000 }, async () => {
    const order = await namesOrder();
    const item = order.items[0].id;
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 1000 ? 844 : 900 } });
    await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    try {
      await page.goto(`${srv.base}/admin`);
      await page.fill('#password', 'secret');
      await page.click('#login button[type=submit]');
      await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
      // (Production from the menu; on a phone the menu's button is there but hidden: pressed from the page.)
      await page.evaluate(() => document.querySelector('[data-tab="queue"]').click());
      await page.waitForSelector(`[data-job-row="${item}"] [data-toggle-item]`);
      await page.click(`[data-job-row="${item}"] [data-toggle-item]`);
      await page.waitForSelector('#na-panel .plan-card [data-plan-mode="split"]');

      // The split form: the names each part takes, as the numbers are typed.
      await page.click('#na-panel [data-plan-mode="split"]');
      await page.waitForSelector('dialog.plan-dlg[open] [data-pe-names]');
      let names = await page.innerText('dialog.plan-dlg [data-pe-names]');
      assert.match(names, /الأسماء بتتقسم بالترتيب/);
      assert.match(names, /دفعة أ:\s*الأسماء ١–٣: Ahmed Samir، منى علي، Sara Hassan/);
      assert.match(names, /دفعة ب:\s*الأسماء ٤–٥: كريم عادل، Laila Mahmoud/);
      await page.fill('dialog.plan-dlg [data-pe-qty="0:0"]', '2');
      await page.fill('dialog.plan-dlg [data-pe-qty="1:0"]', '3');
      names = await page.innerText('dialog.plan-dlg [data-pe-names]');
      assert.match(names, /دفعة أ:\s*الأسماء ١–٢: Ahmed Samir، منى علي/);
      assert.match(names, /دفعة ب:\s*الأسماء ٣–٥: Sara Hassan، كريم عادل، Laila Mahmoud/);
      await page.fill('dialog.plan-dlg [data-pe-qty="0:0"]', '3');
      await page.fill('dialog.plan-dlg [data-pe-qty="1:0"]', '2');
      if (process.env.SHOTS) await page.locator('dialog.plan-dlg').screenshot({ path: `${process.env.SHOTS}/plan-split-${name}.png` });
      await page.click('dialog.plan-dlg [data-pe-save]');
      await page.waitForSelector('#na-panel .plan-grid');

      // The plan: each part's packs and names.
      const heads = await page.$$eval('#na-panel .plan-h', (els) => els.map((e) => e.innerText.replace(/\s+/g, ' ')));
      assert.match(heads[0], /دفعة أ: ٣ باكوهات \(٣٠٠ نسخة\)/);
      assert.match(heads[0], /الأسماء ١–٣: Ahmed Samir، منى علي، Sara Hassan/);
      assert.match(heads[1], /دفعة ب: باكوين \(٢٠٠ نسخة\)/);
      assert.match(heads[1], /الأسماء ٤–٥: كريم عادل، Laila Mahmoud/);
      if (process.env.SHOTS) await page.locator('#na-panel .plan-card').screenshot({ path: `${process.env.SHOTS}/plan-grid-${name}.png` });
      const tag = await page.innerText('#na-panel [data-plan-job="s1:A"] .plan-cell-tag');
      assert.match(tag, /دفعة أ: ٣ باكوهات \(٣٠٠ نسخة\)/);

      // Part A's send form: its own names' files.
      await page.click('#na-panel [data-plan-job="s1:A"] [data-send-toggle]');
      await page.waitForSelector('#na-panel .plan-send [data-send-format]');
      const files = await page.$$eval('#na-panel .plan-send .send-files label', (els) => els.map((e) => e.innerText.trim()));
      assert.ok(files.some((f) => /^الأسماء ١–٣ بس · PDF واحد$/.test(f)), files.join(' | '));
      assert.ok(!files.some((f) => /كل الأسماء/.test(f)), files.join(' | '));

      // Nothing runs past the screen.
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(over <= 1, `page overflow ${over}px`);
      assert.deepStrictEqual(errors, []);
      if (process.env.SHOTS) await page.locator('#na-panel .plan-send').screenshot({ path: `${process.env.SHOTS}/plan-send-${name}.png` });
    } finally {
      await ctx.close();
    }
  });
}
