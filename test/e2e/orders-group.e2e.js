'use strict';

// The dashboard's Orders group in the new layout (owner's approved redesign, QA #67 stage 2):
// - Production: jobs being made are rows like the waiting ones; «التفاصيل والملفات» opens the job card beside the list
//   (the design large, what to make without the payment line, the customer folded, «استلمناها» turning into «سليمة ✓»
//   in the same place: no printing in house, #240); the send button on a row opens the card with its form; a thumbnail opens the picture large (✕, a
//   second size); «سجّل الشحن» opens the order in place with the cursor in "Courier"; «مستني الدفع» is at the end.
// - All orders: «افتح الطلب» opens the order beside the list (the list stays); "mark shipped" with no tracking number
//   asks in the page, never in the browser's own box.
// - Review: «مستنية مراجعتك» first; approving a design the check found problems in asks «وافق برضه؟» (decision 7);
//   on a phone the open item fills the screen with approve / ask for changes on screen at the bottom.
// - A 360 px phone: no sideways scroll, the card and the order fill the screen, their buttons 44 px or taller.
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

async function mugDesign(low = false) {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of r.files) {
    const body = f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(low ? 400 : 2590, low ? 162 : 1049) : await png(60, 72);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  return r.id;
}
async function placeOrder(n, name, { low = false, pay = true } = {}) {
  const ids = [];
  for (let i = 0; i < n; i += 1) ids.push(await mugDesign(low));
  const q = await (await post('/api/cart/quote', { designIds: ids })).json();
  const approvals = {};
  for (const id of ids) approvals[id] = { proofHash: (await (await fetch(`${srv.base}/api/designs/${id}/proof`)).json()).proofHash };
  const r = await post('/api/orders', { customer: { name, phone: '01011112222', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: ids, expectedTotal: q.total, approvals, payWith: 'wallet' });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const o = await r.json();
  if (pay) await asOwner(`/api/admin/orders/${o.id}/payments`, 'POST', { amount: o.total });
  return (await asOwner(`/api/admin/orders?ids=${o.id}`, 'GET')).orders[0];
}

let making; // one mug being made
let waiting; // one mug waiting
let complete; // two mugs, both finished: "gather and ship"
let flagged; // a print file too small: Review, the check says «فيه مشاكل»
let unpaid; // paid in advance, not paid yet

test.before(async () => {
  srv = await startServer({ prepayOnly: true });
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  making = await placeOrder(1, 'Mona Adel');
  // (At a printer: no printing in house, #240.)
  await sendOut(asOwner, making.items[0].id);
  waiting = await placeOrder(1, 'Karim Sami');
  complete = await placeOrder(2, 'Sara Mahmoud');
  for (const it of complete.items) await madeOutside(asOwner, it.id);
  flagged = await placeOrder(1, 'Laila Hassan', { low: true });
  unpaid = await placeOrder(1, 'Omar Khaled', { pay: false });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(lang = 'en', viewport = { width: 1366, height: 900 }, opts = {}) {
  const ctx = await browser.newContext({ viewport, ...opts });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (The browser's own confirm / prompt boxes: none on these screens any more. Counted, and accepted so nothing hangs.)
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.accept().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today .na-hello');
  return { ctx, page };
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('Production: rows, the job card beside the list, the large picture, «سجّل الشحن» in place, payment last', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('en');
  try {
    await goTab(page, 'queue');
    const mk = making.items[0].id;
    const wt = waiting.items[0].id;
    await page.waitForSelector(`#current [data-job-row="${mk}"]`);
    // At a printer: a row like the waiting ones (no big card), with «التفاصيل والملفات» and «استلمناها» (no «خلص»).
    assert.strictEqual(await page.locator('#current .now-printing').count(), 0, 'no big cards');
    assert.deepStrictEqual(await page.locator(`#current [data-job-row="${mk}"] .queue-actions .btn`).allTextContents(), ['Details & files', 'It came back']);
    // (A short row: as tall as a waiting row, plus the line saying where it is and since when.)
    const tall = (await page.locator(`#current [data-job-row="${mk}"]`).boundingBox()).height;
    const waitRow = (await page.locator(`#up-next [data-job-row="${wt}"]`).boundingBox()).height;
    assert.ok(tall < waitRow + 60, `a short row (${Math.round(tall)} px; a waiting one ${Math.round(waitRow)} px)`);
    // The screen's order (#299, Management 4 Dec 2026): the orders waiting for their money first, each with its customer's
    // name, then not sent yet, at printers & workshops, back to check, gather and ship.
    const order = await page.evaluate(() => ['awaiting-pay', 'up-next', 'current', 'back-list', 'to-ship'].map((id) => document.getElementById(id).getBoundingClientRect().top));
    assert.deepStrictEqual(order.slice().sort((a, b) => a - b), order, 'payment waits first');
    assert.strictEqual(await page.isVisible('#awaiting-pay'), true);
    assert.ok(await page.locator('#awaiting-pay-list .pay-row .pay-row-who bdi').count() > 0, 'each with its customer\'s name');

    // The job card: beside the list, the design large, what to make (no payment line), the customer folded.
    await page.click(`[data-toggle-item="${wt}"]`);
    await page.waitForSelector('#na-panel.na-panel-job');
    assert.strictEqual(await page.isVisible('#tab-queue'), true, 'the list stays');
    assert.strictEqual(await page.textContent('#na-panel-h'), 'Ceramic Mug');
    assert.strictEqual(await page.getAttribute(`[data-toggle-item="${wt}"]`, 'aria-expanded'), 'true');
    assert.strictEqual(await page.locator('#na-panel .na-shot img').count(), 1);
    const facts = await page.textContent('#na-panel .na-job-spec');
    assert.match(facts, /What to make/);
    assert.doesNotMatch(facts, /Payment|Paid|Ship to/, 'no payment line, the address folded');
    assert.strictEqual(await page.isVisible('#na-panel .na-job-who .in'), false);
    await page.click('#na-panel .na-job-who summary');
    assert.match(await page.textContent('#na-panel .na-job-who .in'), /3 Street 9/);
    // Not sent yet: its one main button sends it (no «ابدأ»).
    assert.match(await page.locator('#na-panel .na-actions .btn').first().textContent(), /Send to printer or workshop/);
    assert.strictEqual(await page.locator('#na-panel .na-actions [data-status]').count(), 0, 'no «Start» / «Done»');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#na-panel', { state: 'detached' });
    // Sent: «استلمناها» turns into «سليمة ✓» in the same place.
    await sendOut(asOwner, wt);
    await page.click('[data-tab="queue"]');
    await page.waitForSelector(`#current [data-job-row="${wt}"]`);
    await page.click(`[data-toggle-item="${wt}"]`);
    await page.waitForSelector('#na-panel.na-panel-job');
    const first = page.locator('#na-panel .na-actions .btn').first();
    assert.strictEqual(await first.textContent(), 'It came back');
    const at = await first.boundingBox();
    await first.click();
    await page.waitForFunction(() => /Fine ✓/.test((document.querySelector('#na-panel .na-actions .btn') || {}).textContent || ''));
    const now = await page.locator('#na-panel .na-actions .btn').first().boundingBox();
    assert.ok(Math.abs(now.x - at.x) < 2 && Math.abs(now.y - at.y) < 2, 'same place');
    assert.strictEqual(await page.locator(`#back-list [data-job-row="${wt}"]`).count(), 1, 'its row moved to «رجعت ومستنية الفحص»');
    // Esc closes it, and the keyboard goes back to the button that opened it.
    await page.keyboard.press('Escape');
    await page.waitForSelector('#na-panel', { state: 'detached' });
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.dataset.toggleItem), wt);

    // The send button on a waiting row: the card opens with the form in it. («فيه مشكلة: يتعاد»: back to be sent again.)
    await asOwner(`/api/admin/items/${wt}`, 'PATCH', { status: 'queued', redoReason: 'Smudged print' });
    await page.click('[data-tab="queue"]');
    await page.waitForSelector(`#up-next [data-job-row="${wt}"] [data-send-toggle]`);
    await page.click(`#up-next [data-job-row="${wt}"] [data-send-toggle]`);
    await page.waitForSelector('#na-panel .na-job-send .send-panel');
    await page.click('#na-panel [data-panel-close]');

    // A thumbnail opens the picture large: ✕, a second size, Esc.
    await page.click(`#up-next [data-job-row="${wt}"] > img`);
    await page.waitForSelector('.na-zoom');
    assert.strictEqual(await page.isVisible('.na-zoom [data-zx]'), true);
    await page.click('.na-zoom .view img');
    assert.strictEqual(await page.evaluate(() => document.querySelector('.na-zoom').classList.contains('big')), true);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.na-zoom', { state: 'detached' });

    // «سجّل الشحن»: the order beside the list, on this screen, the cursor in "Courier".
    const ship = page.locator(`[data-gather-ship="${complete.id}"]`);
    await ship.scrollIntoViewIfNeeded();
    await ship.click();
    await page.waitForSelector('#na-panel.na-panel-order');
    await page.waitForFunction((id) => document.activeElement && document.activeElement.id === `ship-courier-${id}`, complete.id);
    assert.strictEqual(await page.isVisible('#tab-queue'), true, 'still on Production');
    assert.strictEqual(await page.textContent('#na-panel-h'), complete.number);
    await page.click('#na-panel [data-panel-close]');
    assert.deepStrictEqual([page.errors, page.boxes], [[], []]);
  } finally {
    await ctx.close();
  }
});

test('All orders: «افتح الطلب» opens the order beside the list; shipping with no tracking asks in the page', { timeout: 90000 }, async () => {
  const { ctx, page } = await signIn('en');
  try {
    await goTab(page, 'orders');
    const tog = page.locator(`[data-ship-toggle="${complete.id}"]`);
    await tog.waitFor();
    assert.strictEqual(await tog.textContent(), 'Open the order');
    await tog.click();
    await page.waitForSelector('#na-panel.na-panel-order');
    assert.strictEqual(await page.locator('tr.ship-row').count(), 0, 'nothing unfolds inside the list');
    assert.strictEqual(await page.locator('tr.order-row.open').count(), 1, 'its row is marked');
    // The order's own box, each part a card: the facts, the steps, the shipping boxes, the team's notes.
    for (const sel of ['.ord-facts', '.ship-steps', `#ship-courier-${complete.id}`, `#ord-note-${complete.id}`]) assert.strictEqual(await page.isVisible(`#na-panel ${sel}`), true, sel);
    // "Mark shipped" with no tracking number: asked in the page.
    await page.click(`#na-panel [data-ship-shipped="${complete.id}"]`);
    await page.waitForSelector('dialog.ask-form[open]');
    assert.match(await page.textContent('dialog.ask-form h3'), /No tracking number yet/);
    await page.click('dialog.ask-form [data-ask-close]');
    await page.waitForSelector('dialog.ask-form', { state: 'detached' });
    assert.strictEqual((await asOwner(`/api/admin/orders?ids=${complete.id}`, 'GET')).orders[0].status !== 'shipped', true, 'not shipped');
    // Typed, saved and marked shipped from the panel; it says so and stays open.
    await page.fill(`#ship-courier-${complete.id}`, 'Bosta');
    await page.fill(`#ship-trackingNumber-${complete.id}`, 'BX123');
    await page.click(`#na-panel [data-ship-shipped="${complete.id}"]`);
    await page.waitForFunction(() => /shipped/i.test((document.querySelector('#na-panel .ship-msg') || {}).textContent || ''));
    assert.strictEqual((await asOwner(`/api/admin/orders?ids=${complete.id}`, 'GET')).orders[0].shipment.trackingNumber, 'BX123');
    // A tap outside closes it.
    await page.mouse.click(300, 450);
    await page.waitForSelector('#na-panel', { state: 'detached' });
    assert.deepStrictEqual([page.errors, page.boxes], [[], []]);
  } finally {
    await ctx.close();
  }
});

test('Review: waiting for your review first; a design the check found problems in asks «وافق برضه؟»', { timeout: 90000 }, async () => {
  const { ctx, page } = await signIn('ar');
  try {
    await goTab(page, 'review');
    await page.waitForSelector('[data-rv-part="mine"]');
    assert.match(await page.textContent('[data-rv-part="mine"]'), /^مستنية مراجعتك \(١\)/);
    const id = flagged.items[0].id;
    await page.click(`[data-rv-toggle="${id}"]`);
    await page.waitForSelector(`#rv-${id}.is-open`);
    // The decision right under the check's verdict.
    const [checks, decide] = await page.evaluate((i) => [...document.querySelectorAll(`#rv-${i} .rv-checks-box, #rv-${i} .rv-decide`)].map((e) => e.getBoundingClientRect().top), id);
    assert.ok(checks < decide);
    await page.click(`#rv-${id} [data-rv-act="approve"]`);
    await page.waitForSelector('dialog.ask-form[open]');
    assert.strictEqual(await page.textContent('dialog.ask-form h3'), 'وافق برضه؟');
    assert.match(await page.textContent('dialog.ask-form p'), /الفحص التلقائي لقى مشاكل في ملف الطباعة/);
    await page.click('dialog.ask-form [data-ask-close]');
    assert.strictEqual((await asOwner('/api/admin/review', 'GET')).items.find((x) => x.id === id).status, 'review', 'not approved');
    await page.click(`#rv-${id} [data-rv-act="approve"]`);
    await page.click('dialog.ask-form button[value="ok"]');
    let after;
    for (let i = 0; i < 40; i += 1) {
      after = (await asOwner('/api/admin/review', 'GET')).items.find((x) => x.id === id);
      if (!after || after.status !== 'review') break;
      await new Promise((r) => setTimeout(r, 150));
    }
    assert.ok(!after || after.status !== 'review', 'approved once asked again');
    assert.deepStrictEqual([page.errors, page.boxes], [[], []]);
  } finally {
    await ctx.close();
  }
});

test('A 360 px phone: no sideways scroll; the card and the order fill the screen; the review decisions stay in view', { timeout: 120000 }, async () => {
  const fresh = await placeOrder(1, 'Hoda Fouad', { low: true });
  const { ctx, page } = await signIn('ar', { width: 360, height: 760 }, { isMobile: true, hasTouch: true });
  try {
    await goTab(page, 'queue');
    await page.waitForSelector('#current [data-job-row]');
    assert.strictEqual(await overflow(page), 0, 'Production');
    await page.locator('#current [data-toggle-item]').first().click();
    await page.waitForSelector('#na-panel.na-panel-job');
    const box = await page.locator('#na-panel').boundingBox();
    assert.deepStrictEqual([box.x, box.width], [0, 360], 'the card fills the screen');
    const small = await page.evaluate(() => [...document.querySelectorAll('#na-panel .na-actions .btn, #na-panel [data-panel-close]')].filter((b) => b.getBoundingClientRect().height < 44).map((b) => b.textContent));
    assert.deepStrictEqual(small, []);
    assert.strictEqual(await page.isVisible('#na-panel .na-actions'), true);
    await page.click('#na-panel [data-panel-close]');
    await goTab(page, 'orders');
    await page.locator('.ship-toggle').first().click();
    await page.waitForSelector('#na-panel.na-panel-order');
    assert.strictEqual(await overflow(page), 0, 'an order');
    await page.click('#na-panel [data-panel-close]');
    assert.strictEqual(await overflow(page), 0, 'All orders');
    await goTab(page, 'review');
    const id = fresh.items[0].id;
    await page.click(`[data-rv-toggle="${id}"]`);
    await page.waitForSelector(`#rv-${id}.is-open`);
    // The two decisions stay on screen at the bottom, with the short words on a phone.
    const btns = await page.evaluate((i) => [...document.querySelectorAll(`#rv-${i} .rv-btns .btn`)].map((b) => { const r = b.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: r.height }; }), id);
    assert.ok(btns.length === 2 && btns.every((b) => b.bottom <= 760 && b.top > 600 && b.h >= 44), JSON.stringify(btns));
    assert.strictEqual(await overflow(page), 0, 'Review');
    assert.deepStrictEqual([page.errors, page.boxes], [[], []]);
  } finally {
    await ctx.close();
  }
});
