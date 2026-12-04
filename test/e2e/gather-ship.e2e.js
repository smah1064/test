'use strict';

// Keeping an order's items together (owner's design, 28 Nov: QA #42), in the dashboard: each queue row says its
// order's progress and shelf; "finished" says which shelf, with undo; a job at a printing house comes back and is
// checked; "Gather and ship orders" lists orders (complete with one ship button and a packing list, waiting with
// none); a cancelled order's shelf is emptied; Arabic on a 360 px phone has no sideways scroll.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { sendOut, madeOutside } = require('../made-outside');

let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const asOwner = (url, method, body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();

async function mugDesign() {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of r.files) {
    const body = f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 72);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  return r.id;
}
async function placeOrder(n, name) {
  const ids = [];
  for (let i = 0; i < n; i += 1) ids.push(await mugDesign());
  const q = await (await post('/api/cart/quote', { designIds: ids })).json();
  const approvals = {};
  for (const id of ids) approvals[id] = { proofHash: (await (await fetch(`${srv.base}/api/designs/${id}/proof`)).json()).proofHash };
  const o = await post('/api/orders', { customer: { name, phone: '01011112222', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: ids, expectedTotal: q.total, approvals });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(lang = 'en', viewport = { width: 1366, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => d.accept().catch(() => {}));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#dash:not([hidden])');
  await goTab(page, 'queue');
  return { ctx, page };
}

test('rows say the order\'s progress; "finished" names the shelf; gather lists orders with one ship button and a packing list', { timeout: 180000 }, async () => {
  const big = await placeOrder(2, 'Gather Test');
  const one = await placeOrder(1, 'Single Test');
  const { ctx, page } = await signIn();
  try {
    // Every row: "Order 1001: 0 of 2 finished"; a single item: ships as soon as it is finished.
    const row = page.locator('#up-next .queue-row', { has: page.locator(`[data-send-toggle="${big.items[0].id}"]`) });
    await row.waitFor();
    assert.match(await row.textContent(), /Order \d+: 0 of 2 finished/);
    // The kind of job beside its one button (QA #4): no printing in house (#240), so it is «Send to printer or workshop»,
    // no «Start» / «Done».
    assert.strictEqual(await row.locator('.pill.proc-tag.proc-print').textContent(), 'Print');
    assert.match(await row.locator(`[data-send-toggle="${big.items[0].id}"]`).textContent(), /Send to printer or workshop/);
    assert.strictEqual(await row.locator('[data-status="printing"], [data-status="printed"]').count(), 0, 'no «Start» / «Done»');
    assert.match(await page.locator('#up-next .queue-row', { has: page.locator(`[data-send-toggle="${one.items[0].id}"]`) }).textContent(), /One item: ships as soon as it is finished/);
    // Sent to a printer: at printers & workshops; back, checked fine: the line names the shelf and how far the order is.
    await sendOut(asOwner, big.items[0].id);
    await page.reload();
    await page.waitForSelector('#dash:not([hidden])');
    await goTab(page, 'queue');
    const cameBack = page.locator(`#current [data-house-back="${big.items[0].id}"]`);
    await cameBack.waitFor({ timeout: 20000 });
    await cameBack.click();
    const fin = page.locator(`#back-list [data-item="${big.items[0].id}"][data-status="printed"]`);
    await fin.waitFor({ timeout: 20000 });
    await fin.click();
    await page.waitForFunction(() => /Put it on Shelf 1\. Order \d+: 1 of 2 finished/.test((document.getElementById('toast-root') || {}).textContent || ''), null, { timeout: 10000 });
    assert.ok(await page.locator('#toast-root .toast', { hasText: 'Shelf 1' }).locator('.toast-action').count(), 'with its undo');
    // Gather: the order waits for one item (amber), no ship button.
    const waiting = page.locator(`[data-gather="${big.id}"]`);
    await waiting.waitFor();
    assert.match(await waiting.getAttribute('class'), /is-waiting/);
    assert.match(await waiting.textContent(), /Waiting for one item/);
    assert.match(await waiting.textContent(), /Shelf 1/);
    assert.strictEqual(await waiting.locator('[data-gather-ship]').count(), 0);
    // The second item at a printing house: away, back, checked: the order is complete.
    const h = await asOwner('/api/admin/houses', 'POST', { name: 'Al-Nour', whatsapp: '01011112222' });
    await asOwner(`/api/admin/items/${big.items[1].id}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', due: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }), formats: ['png'] });
    await page.reload();
    await page.waitForSelector('#dash:not([hidden])');
    await goTab(page, 'queue');
    const away = page.locator(`[data-house-back="${big.items[1].id}"]`);
    await away.waitFor();
    assert.match(await away.textContent(), /It came back/);
    await away.click();
    const ok = page.locator(`[data-item="${big.items[1].id}"][data-status="printed"]`);
    await ok.waitFor();
    assert.match(await ok.textContent(), /Fine ✓/);
    assert.strictEqual(await page.locator(`[data-item="${big.items[1].id}"][data-redo]`).count(), 1, 'and "Problem: redo it"');
    await ok.click();
    await page.waitForFunction(() => /Order \d+ is complete: 2 of 2, pack it/.test((document.getElementById('toast-root') || {}).textContent || ''), null, { timeout: 10000 });
    const done = page.locator(`[data-gather="${big.id}"].is-complete`);
    await done.waitFor();
    assert.match(await done.textContent(), /Complete: 2 of 2/);
    assert.match(await done.textContent(), /On the shelf/);
    // The packing list: the shelf, the customer and a tick per item.
    await done.locator('[data-pack]').click();
    const pack = page.locator('dialog.pack-list[open]');
    await pack.waitFor();
    assert.match(await pack.textContent(), /Shelf 1/);
    assert.match(await pack.textContent(), /Gather Test/);
    assert.match(await pack.textContent(), /01011112222/);
    assert.strictEqual(await pack.locator('input[type=checkbox]').count(), 2);
    await pack.locator('[data-pack-close]').click();
    // One ship button: opens the order's shipping box (beside the list, on Production: QA #67).
    await done.locator(`[data-gather-ship="${big.id}"]`).click();
    await page.waitForFunction((id) => document.activeElement && document.activeElement.id === `ship-courier-${id}`, big.id, { timeout: 10000 });
    assert.strictEqual(await page.textContent('#na-panel.na-panel-order #na-panel-h'), big.number);
    assert.strictEqual(await page.isVisible('#tab-queue'), true, 'still on Production');
    await page.click('#na-panel [data-panel-close]');
    await page.waitForSelector('#na-panel', { state: 'detached' });
    // The counts at the top: orders ready to ship.
    await goTab(page, 'queue');
    assert.match(await page.textContent('#stats'), /Orders ready to ship/);
    assert.match(await page.textContent('#stats'), /Orders waiting for an item/);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('a cancelled order on a shelf: "empty Shelf N" until someone says it is empty; Arabic phone has no sideways scroll', { timeout: 120000 }, async () => {
  const o = await placeOrder(2, 'Cancel Shelf');
  await madeOutside(asOwner, o.items[0].id);
  await asOwner(`/api/admin/orders/${o.id}/cancel`, 'POST', { reason: 'customer asked' });
  const { ctx, page } = await signIn('ar', { width: 360, height: 780 });
  try {
    const note = page.locator('.notice.shelf-empty', { hasText: 'ملغي: فضّي رف' });
    await note.waitFor();
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(sideways <= 1, `no sideways scroll (${sideways})`);
    await note.locator('[data-shelf-emptied]').click();
    await page.waitForFunction(() => !document.querySelector('.notice.shelf-empty'), null, { timeout: 10000 });
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('a "sample first" job: the instruction in plain sight; sent with «محتاج عينة» ticked (QA #35, choice A; no printing in house, #240: the printer\'s sample)', { timeout: 120000 }, async () => {
  // (A sample is offered on several copies: a run of 60 mugs.)
  const d = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', quantities: [{ color: 'white', size: '11oz', qty: 60 }], sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of d.files) {
    const body = f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 72);
    await fetch(`${srv.base}/api/designs/${d.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': d.uploadToken }, body });
  }
  await fetch(`${srv.base}/api/designs/${d.id}/complete`, { method: 'POST', headers: { 'x-upload-token': d.uploadToken } });
  const id = d.id;
  const q = await (await post('/api/cart/quote', { designIds: [id], sample: true })).json();
  const proof = await (await fetch(`${srv.base}/api/designs/${id}/proof`)).json();
  const r = await post('/api/orders', { customer: { name: 'Sample Test', phone: '01011112222', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [id], expectedTotal: q.total, approvals: { [id]: { proofHash: proof.proofHash, sample: true } } });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const o = await r.json();
  const it = o.items[0];
  if (it.status === 'review') await asOwner(`/api/admin/items/${it.id}/review`, 'POST', { action: 'approve' });
  const { ctx, page } = await signIn('en', { width: 390, height: 844 });
  try {
    const row = page.locator('#up-next .queue-row', { has: page.locator(`[data-send-toggle="${it.id}"]`) });
    await row.waitFor();
    assert.match(await row.locator('.job-sample-note').textContent(), /one sample first/);
    assert.ok(await row.locator('.job-sample-note').isVisible(), 'seen on a phone, no hovering');
    // Its one button sends it; the printer is asked for a sample first («محتاج عينة», ticked by itself).
    assert.strictEqual(await row.locator(`[data-status="printing"]`).count(), 0, 'no «Make ONE sample first» of our own');
    await row.locator(`[data-send-toggle="${it.id}"]`).click();
    const tick = page.locator('[data-send-sample]').first();
    await tick.waitFor();
    assert.strictEqual(await tick.isChecked(), true);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('as approved (QA #68): a finished one-item order reads "One item: ready"; a job at a printing house has no send button and its days as a tag', { timeout: 120000 }, async () => {
  const one = await placeOrder(1, 'Ready Test');
  await madeOutside(asOwner, one.items[0].id);
  const two = await placeOrder(2, 'House Test');
  const h = await asOwner('/api/admin/houses', 'POST', { name: 'Al-Amal', whatsapp: '01011112222' });
  await asOwner(`/api/admin/items/${two.items[0].id}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', due: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }), formats: ['png'] });
  const { ctx, page } = await signIn();
  try {
    const card = page.locator(`[data-gather="${one.id}"]`);
    await card.waitFor();
    assert.match(await card.textContent(), /One item: ready/);
    assert.doesNotMatch(await card.textContent(), /ships as soon as/);
    const row = page.locator('.queue-row', { has: page.locator(`[data-house-back="${two.items[0].id}"]`) });
    await row.waitFor();
    assert.strictEqual(await row.locator('[data-send-toggle]').count(), 0, 'no "send to printing house" while it is there');
    assert.match(await row.locator('.pill.house-days').textContent(), /out since today/);
    assert.match(await row.textContent(), /Al-Amal, sent /);
    assert.doesNotMatch(await row.locator('.pill').allTextContents().then((x) => x.join('|')), /Queued/);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('#248: an item at a printer: its house line under the name, the name keeps its words whole (ar 360, en 360, ar 1366)', { timeout: 180000 }, async () => {
  const o = await placeOrder(2, 'Squeeze Test');
  await madeOutside(asOwner, o.items[1].id); // (one piece on the shelf: the order is in «جمّع واشحن», waiting for the other)
  const h = await asOwner('/api/admin/houses', 'POST', { name: 'Cairo Print House', whatsapp: '01011113333' });
  await asOwner(`/api/admin/items/${o.items[0].id}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', due: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }), formats: ['png'] });
  for (const [lang, viewport] of [['ar', { width: 360, height: 780 }], ['en', { width: 360, height: 780 }], ['ar', { width: 1366, height: 900 }]]) {
    const { ctx, page } = await signIn(lang, viewport);
    try {
      const card = page.locator(`[data-gather="${o.id}"]`);
      await card.waitFor();
      const m = await card.evaluate((el) => {
        const li = [...el.querySelectorAll('.gather-items li')].find((x) => x.querySelector('.gather-house'));
        const name = li.querySelector('.gather-item-name bdi');
        const house = li.querySelector('.gather-house');
        // Every word of the name on one line: the width of its longest word fits the name's box.
        const r = document.createRange();
        const words = name.textContent.split(/\s+/).filter(Boolean);
        const c = document.createElement('canvas').getContext('2d');
        c.font = getComputedStyle(name).font;
        const longest = Math.max(...words.map((w) => c.measureText(w).width));
        r.selectNodeContents(name);
        return { nameW: name.getBoundingClientRect().width, longest, houseTop: house.getBoundingClientRect().top, nameBottom: li.querySelector('.gather-item-name').getBoundingClientRect().bottom, side: document.documentElement.scrollWidth <= innerWidth };
      });
      assert.ok(m.nameW + 1 >= m.longest, `${lang} ${viewport.width}: the name's longest word fits (${JSON.stringify(m)})`);
      assert.ok(m.houseTop >= m.nameBottom - 1, `${lang} ${viewport.width}: the house line is under the name (${JSON.stringify(m)})`);
      assert.ok(m.side, `${lang} ${viewport.width}: nothing sideways`);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  }
});
