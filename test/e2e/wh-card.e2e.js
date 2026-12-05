'use strict';

// «المخزن» on the production screen (js/admin.js `// wh:` wiring; pictures wh-4 and wh-5): under a paid plain piece in
// «الإنتاج» (#300: «صرف» is for packing only) the warehouse line («جاهز للصرف» with the shelf) and its button («اصرف ٢»):
// pressed, the piece is issued to packing on an OUT note and its line goes. A job made at a printer or workshop has no
// «اصرف» (#300, F4): its blank leaves on the hand-over slip; it says only «مستني الخامة السادة» when the shelf is short,
// and its job card the same. In the job's «إرسال للمطبعة/الورشة» form, «الخامة السادة اللي رايحة معاها» lists that piece's
// blank (picture ni-w1a; the slip goes with the send, test/e2e/wh-send.e2e.js); Finance (no «wh.issue») sees the line
// with no button; both languages; a phone with nothing sideways; no page or console errors. WH_SHOTS=<dir> saves a
// picture of the production screen.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot'); // (the docs' pictures)

const SHOTS = process.env.WH_SHOTS || ''; // (a folder: the production screen's picture is saved there)

let srv;
let browser;
let token;
let houseId;
let glass; // (#300: the plain glass product «صرف» issues to packing)
const M = {};
const I = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function addMember(name, username, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles });
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
}
/** A paid order of one T-shirt design; its item made ready to print (approved when it waits for our review). */
async function tee(color, size, qty, name) {
  const r = await (await post('/api/designs', { productId: 'tshirt', color, size, quantities: [{ color, size, qty }], sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  assert.ok(r.files, JSON.stringify(r));
  for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await art(3600, 4800) : await art(60, 72) });
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const body = await o.json();
  const it = body.items[0];
  if (it.status === 'review') await asOwner(`/api/admin/items/${it.id}/review`, 'POST', { action: 'approve' });
  return { id: it.id, no: body.number };
}
/** A paid order of a plain glass, sold unprinted (#300: what «صرف» issues, to packing). */
async function plain(qty, name) {
  const made = await (await post('/api/blanks', { productId: glass.id, qty })).json();
  assert.ok(made.id, JSON.stringify(made));
  const q = await (await post('/api/cart/quote', { designIds: [made.id] })).json();
  const o = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [made.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const body = await o.json();
  return { id: body.items[0].id, no: body.number };
}
const shelfOf = async (variantId, materialId = M.tee) => ((await asOwner(`/api/admin/warehouse/items/${materialId}`)).item.lines.find((l) => variantId == null || l.id === variantId) || {}).shelf;

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  await addMember('منى سمير', 'mona', ['finance']);
  houseId = (await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01012345678' })).id;
  const item = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt', lowAt: 2 })).item;
  M.tee = item.id;
  // On the shelf: black L 4, white M 1 (short for an order of 3).
  const counted = { 'black|L': 4, 'white|M': 1 };
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: item.lines.map((l) => ({ materialId: M.tee, variantId: l.id, counted: counted[l.id] || 0, unitCost: 10 })) });
  await asOwner('/api/admin/recipes/tshirt', 'PUT', { recipe: [{ materialId: M.tee, qty: 1 }] });
  // (#300) A plain glass: 5 on the shelf.
  glass = (await (await fetch(`${srv.base}/api/products`)).json()).products.find((p) => p.blank);
  assert.ok(glass, 'a plain glass product');
  const g = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'كوباية زجاج سادة', unit: 'piece', kind: 'blank', productId: glass.id })).item;
  M.glass = g.id;
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: g.lines.map((l) => ({ materialId: M.glass, variantId: l.id, counted: 5, unitCost: 20 })) });
  await asOwner(`/api/admin/recipes/${glass.id}`, 'PUT', { recipe: [{ materialId: M.glass, qty: 1 }] });
  I.blackL = await tee('black', 'L', 2, 'ليلى سمير');
  I.whiteM = await tee('white', 'M', 3, 'هبة محمود');
  I.glass = await plain(2, 'نادية فاروق');
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who = 'owner', width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const rowOf = (page, id) => page.locator(`[data-job-row="${id}"]`);
const production = async (page) => {
  await goTab(page, 'queue');
  await page.waitForSelector(`[data-job-row="${I.whiteM.id}"] .wh-oline`);
};
const toast = (page, re) => page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source);

test('Management: «اصرف ٢» on a plain piece issues it to packing and its line goes; a made job has no «اصرف» (#300, F4)', async () => {
  const { ctx, page } = await open();
  await production(page);
  await page.waitForSelector(`[data-job-row="${I.glass.id}"] .wh-oline`);
  // The plain glass: «جاهز للصرف» with the shelf, and «اصرف ٢».
  const plainRow = rowOf(page, I.glass.id);
  assert.match(await plainRow.locator('.wh-oline').textContent(), /جاهز للصرف/);
  assert.match(await plainRow.locator('.wh-oline').textContent(), /٥/, 'the shelf');
  assert.match(await plainRow.locator(`[data-wh-out-issue="${I.glass.id}"]`).textContent(), /اصرف ٢/);
  // (#300, F4) Made at a printer or workshop: no «اصرف» on either; on the shelf, no line at all; short, only its wait.
  const ready = rowOf(page, I.blackL.id);
  assert.strictEqual(await ready.locator('.wh-oline').count(), 0, 'a made job on the shelf: its blank leaves on the slip');
  assert.strictEqual(await ready.locator('[data-wh-out-issue]').count(), 0);
  const short = rowOf(page, I.whiteM.id);
  assert.match(await short.locator('.wh-oline').textContent(), /مستني الخامة السادة/);
  assert.strictEqual(await short.locator('[data-wh-out-issue]').count(), 0, 'no «اصرف برضه» on a made job');
  assert.doesNotMatch(await page.textContent('#tab-queue'), /[٠-٩] ·|· [٠-٩]/, 'no «·» by an Arabic number');
  if (SHOTS) await wholePage(page, path.join(SHOTS, 'card-ar-1366.png'));
  // The job card says the same, with no button.
  await short.locator('[data-toggle-item]').click();
  await page.waitForSelector('#na-panel .wh-oline');
  assert.match(await page.textContent('#na-panel .na-job-head'), /مستني الخامة السادة/);
  assert.strictEqual(await page.locator('#na-panel [data-wh-out-issue]').count(), 0);
  await page.click('#na-panel [data-panel-close], #na-panel .na-x').catch(() => page.keyboard.press('Escape'));
  // «اصرف ٢»: issued to packing on an OUT note; the line goes, the shelf is 3.
  await plainRow.locator(`[data-wh-out-issue="${I.glass.id}"]`).click();
  await toast(page, /OUT-0001/);
  await page.waitForFunction((id) => !document.querySelector(`[data-job-row="${id}"] .wh-oline`), I.glass.id);
  assert.strictEqual(await shelfOf(null, M.glass), 3);
  assert.strictEqual(await shelfOf('black|L'), 4, 'the made jobs\' blanks are still on the shelf, for their slips');
  assert.strictEqual(await shelfOf('white|M'), 1);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the job\'s «إرسال للمطبعة/الورشة» form: «الخامة السادة اللي رايحة معاها» lists the piece\'s blank (picture ni-w1a), with no second slip button', async () => {
  const o = await tee('black', 'L', 1, 'كريم عادل');
  const { ctx, page } = await open();
  await goTab(page, 'queue');
  await page.waitForSelector(`[data-job-row="${o.id}"] [data-send-toggle]`);
  await rowOf(page, o.id).locator('[data-send-toggle]').click();
  await page.waitForSelector('#na-panel [data-send-panel]');
  await page.check(`#na-panel [data-send-house][value="${houseId}"]`);
  await page.waitForSelector(`#na-panel [data-whs="${o.id}"] [data-whs-q]`);
  const block = (await page.textContent(`#na-panel [data-whs="${o.id}"]`)).replace(/[\u2066-\u2069]/g, '');
  for (const re of [/الخامة السادة اللي رايحة معاها/, /تيشيرت قطن سادة/, new RegExp(o.no)]) assert.match(block, re);
  assert.strictEqual(await page.inputValue(`#na-panel [data-whs="${o.id}"] [data-whs-q]`), '١', 'the page\'s digits (#282 point 5)');
  assert.strictEqual(await page.locator('#na-panel [data-wh-slip]').count(), 0, 'one way: the slip goes with the send');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
test('Finance (no «wh.issue») sees the line with no button; English; a phone with nothing sideways', async () => {
  const o = await plain(1, 'سارة أحمد');
  {
    const { ctx, page } = await open({ who: 'mona', lang: 'en' });
    const can = await page.evaluate(() => [...document.querySelectorAll('[data-tab="queue"]')].some((b) => b.offsetParent));
    if (can) {
      await goTab(page, 'queue');
      await page.waitForSelector(`[data-job-row="${o.id}"] .wh-oline`);
      assert.match(await rowOf(page, o.id).locator('.wh-oline').textContent(), /Ready to issue/);
      assert.strictEqual(await rowOf(page, o.id).locator('[data-wh-out-issue]').count(), 0);
    }
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: 360, lang });
    await goTab(page, 'queue');
    await page.waitForSelector(`[data-job-row="${o.id}"] .wh-oline`);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 1, `${lang}: ${wide}px sideways`);
    const over = await page.$$eval('.wh-oline, .wh-oacts', (els) => els.filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 || e.getBoundingClientRect().left < -1).length);
    assert.strictEqual(over, 0, `${lang}: the warehouse line past the edge`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
