'use strict';

// #337 (Management, 5 Dec 2026): «اعملها تاني» by piece, the customer's side in the browser against a real server (approved
// build note, part 1, "Her side"). A black T-shirt of 5 pieces (2 M + 3 L) opens «كام واحدة فيها المشكلة؟» under the chosen
// item: a − n + stepper per line that stops at 0 and at the line's count, 44 px targets, no sideways scroll, «ابعت لإبداع»
// in view. Nothing chosen: the error inside the field, the keyboard on the first stepper. Another item: the counts clear and
// a one-piece item has no field. The report goes with its pieces and her card says «القطع: …». Then Management makes 2
// again while the first parcel is still on its way: her page shows «القطع الجديدة» and the item's line, but its "Now:"
// line stays the order's own until the parcel is delivered. Arabic at 360 px, English at 1366 px.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');
const { madeOutside } = require('../made-outside');

let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const CUSTOMER = { name: 'Mona Ali منى', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas El Akkad St' };
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
const S = { a: null, b: null };

async function design(body) {
  const created = await (await post('/api/designs', body)).json();
  for (const name of created.files) {
    const buf = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await art(1200, 1200) : await art(60, 60);
    await fetch(`${srv.base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body: buf });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } })).json();
  return d.id;
}
const side = { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } };
/** A black T-shirt, 2 M + 3 L (and a mug, when `mug`), made at a printer, shipped (and delivered, when `delivered`). */
async function order({ mug = false, delivered = true } = {}) {
  const ids = [await design({ productId: 'tshirt', color: 'black', size: 'M', quantities: [{ color: 'black', size: 'M', qty: 2 }, { color: 'black', size: 'L', qty: 3 }], sides: { front: side } })];
  if (mug) ids.push(await design({ productId: 'mug', color: 'white', size: '11oz', sides: { front: side } }));
  const q = await (await post('/api/cart/quote', { designIds: ids })).json();
  const r = await post('/api/orders', { customer: CUSTOMER, designIds: ids, expectedTotal: q.total });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const o = await r.json();
  for (const it of o.items) await madeOutside(asOwner, it.id);
  await asOwner(`/api/admin/orders/${o.id}/shipment`, 'PATCH', { courier: 'Bosta', trackingNumber: 'T1', shipped: true, ...(delivered ? { delivered: true } : {}) });
  return o;
}
async function customerPage(o, lang, width) {
  const ctx = await browser.newContext(width < 800 ? { viewport: { width, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width, height: 900 } });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.errors.push(`a browser box: ${d.message()}`); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/order?id=${o.id}&k=${encodeURIComponent(o.key)}`);
  await page.waitForSelector('.order-items .cart-item');
  return { ctx, page };
}
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.help-sheet-body')].every((b) => b.scrollWidth <= b.clientWidth + 1));
/** Every stepper button (and the item radios' cards, the chips and Send) at least 44 × 44 px. */
const smallTargets = (page) => page.evaluate(() => [...document.querySelectorAll('dialog.help-sheet [data-ap-less], dialog.help-sheet [data-ap-more], dialog.help-sheet .help-chip, dialog.help-sheet #help-send, dialog.help-sheet #help-x')]
  .map((el) => el.getBoundingClientRect()).filter((r) => r.width && (r.width < 43.5 || r.height < 43.5)).map((r) => `${r.width}×${r.height}`));
const rows = (page) => page.locator('dialog.help-sheet [data-ask-pieces] .ap-row');
const counts = (page) => page.$$eval('dialog.help-sheet [data-ask-pieces] output', (os) => os.map((o) => o.textContent));
const sendInView = (page) => page.evaluate(() => { const r = document.querySelector('#help-send').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  S.a = await order({ mug: true });
  S.b = await order({ delivered: false });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('her form (Arabic, 360 px): «كام واحدة فيها المشكلة؟» for the 5-piece T-shirt; steppers stop at 0 and the line\'s count; the error in the field; another item clears; sent with its pieces', { timeout: 120000 }, async () => {
  const { ctx, page } = await customerPage(S.a, 'ar', 360);
  await page.click(`[data-help-new][data-item="${S.a.items[0].id}"]`);
  await page.waitForSelector('dialog.help-sheet[open] [data-ask-pieces]');
  const field = page.locator('dialog.help-sheet [data-ask-pieces]');
  assert.match(await field.locator('legend').textContent(), /^كام واحدة فيها المشكلة؟$/);
  assert.match(await field.locator('.ap-hint').textContent(), /اختار من كل لون ومقاس\./);
  // Under the chosen item, before «حصل إيه؟».
  assert.ok(await page.evaluate(() => { const f = document.querySelector('#help-pieces-slot'); const k = document.querySelector('.help-kinds'); return f.previousElementSibling.matches('.help-pick-item') && (f.compareDocumentPosition(k) & Node.DOCUMENT_POSITION_FOLLOWING); }));
  assert.match(await field.locator('.ap-grp').textContent(), /أسود/);
  assert.strictEqual(await rows(page).count(), 2);
  assert.match(await rows(page).nth(0).textContent(), /M[\s\S]*من ٢/);
  assert.match(await rows(page).nth(1).textContent(), /L[\s\S]*من ٣/);
  assert.deepStrictEqual(await counts(page), ['٠', '٠']);
  // The buttons say which line: «واحدة كمان: أسود M».
  assert.strictEqual(await rows(page).nth(0).locator('[data-ap-more]').getAttribute('aria-label'), 'واحدة كمان: أسود M');
  assert.strictEqual(await rows(page).nth(0).locator('[data-ap-less]').getAttribute('aria-label'), 'واحدة أقل: أسود M');
  assert.strictEqual(await rows(page).nth(0).locator('output').getAttribute('aria-live'), 'polite');
  assert.strictEqual(await rows(page).nth(0).locator('.qty-step').getAttribute('dir'), 'ltr');
  // 0 is the floor, the line's count the ceiling.
  assert.ok(await rows(page).nth(0).locator('[data-ap-less]').isDisabled());
  for (let i = 0; i < 2; i++) await rows(page).nth(0).locator('[data-ap-more]').click();
  assert.ok(await rows(page).nth(0).locator('[data-ap-more]').isDisabled(), '+ stops at the line\'s count (2)');
  assert.deepStrictEqual(await counts(page), ['٢', '٠']);
  for (let i = 0; i < 2; i++) await rows(page).nth(0).locator('[data-ap-less]').click();
  assert.ok(await rows(page).nth(0).locator('[data-ap-less]').isDisabled(), '− stops at 0');
  assert.deepStrictEqual(await smallTargets(page), []);
  assert.ok(await noSideScroll(page));
  assert.ok(await sendInView(page), '«ابعت لإبداع» stays in view');
  // Nothing chosen: the error inside the field (above the rows), the rows' border red, the keyboard on the first stepper; what she typed stays.
  await page.click('#help-kind-damaged');
  await page.fill('#help-note', 'قميص فيه خرم');
  await page.click('#help-send');
  const err = field.locator('.ap-err');
  await err.waitFor();
  assert.strictEqual(await err.textContent(), 'اختار قطعة واحدة على الأقل.');
  assert.strictEqual(await err.getAttribute('role'), 'alert');
  assert.ok(await page.evaluate(() => document.querySelector('[data-ask-pieces] .ap-err').nextElementSibling.matches('.ap-rows')), 'under the hint, above the rows');
  assert.ok(await field.evaluate((f) => f.classList.contains('has-error')));
  assert.ok(await page.evaluate(() => document.activeElement && document.activeElement.matches('[data-ask-pieces] .ap-row:first-of-type [data-ap-more], [data-ask-pieces] [data-ap-more]') && document.activeElement === document.querySelector('[data-ask-pieces] [data-ap-more]')), 'focus on the first stepper');
  assert.strictEqual(await page.inputValue('#help-note'), 'قميص فيه خرم');
  assert.ok(await page.isVisible('dialog.help-sheet[open]'));
  // Another item: the field goes (a single mug: no field), and back on the shirt the counts are cleared.
  await rows(page).nth(1).locator('[data-ap-more]').click();
  assert.strictEqual(await field.locator('.ap-err').isHidden(), true, 'a count clears the error');
  await page.click('dialog.help-sheet #help-item-1');
  assert.strictEqual(await page.locator('dialog.help-sheet [data-ask-pieces]').count(), 0, 'one mug: no field');
  await page.click('dialog.help-sheet #help-item-0');
  await page.waitForSelector('dialog.help-sheet [data-ask-pieces]');
  assert.deepStrictEqual(await counts(page), ['٠', '٠'], 'the counts clear');
  // One M and one L, sent.
  await rows(page).nth(0).locator('[data-ap-more]').click();
  await rows(page).nth(1).locator('[data-ap-more]').click();
  await page.click('#help-send');
  await page.waitForSelector('dialog.help-sheet[open]', { state: 'detached' }).catch(() => {});
  await page.waitForFunction(() => !document.querySelector('dialog.help-sheet[open]'));
  const card = page.locator('.help-report').first();
  await card.locator('[data-help-pieces]').waitFor();
  assert.strictEqual((await card.locator('[data-help-pieces]').textContent()).trim(), 'القطع: أسود M ×١، L ×١');
  const o = await (await fetch(`${srv.base}/api/orders/${S.a.id}`, { headers: { 'x-order-key': S.a.key } })).json();
  assert.deepStrictEqual(o.problems[0].pieces.map((p) => [p.key, p.qty, p.of]), [[0, 1, 2], [1, 1, 3]]);
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('her form (English, 1366 px): the field beside the words, 44 px; the server refusing her pieces says it in the field; sent', { timeout: 120000 }, async () => {
  const { ctx, page } = await customerPage(S.b, 'en', 1366);
  await page.click(`[data-help-new][data-item="${S.b.items[0].id}"]`);
  await page.waitForSelector('dialog.help-sheet[open] [data-ask-pieces]');
  const field = page.locator('dialog.help-sheet [data-ask-pieces]');
  assert.strictEqual(await field.locator('legend').textContent(), 'How many have the problem?');
  assert.match(await rows(page).nth(1).textContent(), /L[\s\S]*of 3/);
  assert.strictEqual(await rows(page).nth(1).locator('[data-ap-more]').getAttribute('aria-label'), 'One more: Black L');
  // On a computer «of 3» sits beside the size, on the same line.
  assert.ok(await rows(page).nth(1).evaluate((r) => { const a = r.querySelector('.ap-line b').getBoundingClientRect(); const b = r.querySelector('.ap-of').getBoundingClientRect(); return Math.abs(a.top - b.top) < 12; }));
  assert.ok((await field.locator('.ap-rows').evaluate((r) => r.getBoundingClientRect().width)) <= 382);
  assert.deepStrictEqual(await smallTargets(page), []);
  assert.ok(await noSideScroll(page));
  for (let i = 0; i < 3; i++) await rows(page).nth(1).locator('[data-ap-more]').click();
  assert.ok(await rows(page).nth(1).locator('[data-ap-more]').isDisabled(), '+ stops at 3');
  assert.deepStrictEqual(await counts(page), ['0', '3']);
  await rows(page).nth(1).locator('[data-ap-less]').click();
  await page.click('#help-kind-print');
  // The server refuses the pieces (an old tab, the order changed): the same sentence in the same place.
  await page.route('**/problems', (route) => (route.request().method() === 'POST' ? route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'Choose at least one piece.', code: 'problemPieces' }) }) : route.continue()));
  await page.click('#help-send');
  await field.locator('.ap-err:not([hidden])').waitFor();
  assert.strictEqual(await field.locator('.ap-err').textContent(), 'Choose at least one piece.');
  assert.strictEqual(await page.textContent('#help-err'), '', 'once, in the field');
  assert.ok(await page.evaluate(() => document.activeElement === document.querySelector('[data-ask-pieces] [data-ap-more]')));
  assert.deepStrictEqual(await counts(page), ['0', '2'], 'her counts kept');
  await page.unroute('**/problems');
  await page.click('#help-send');
  await page.waitForFunction(() => !document.querySelector('dialog.help-sheet[open]'));
  await page.locator('.help-report [data-help-pieces]').waitFor();
  assert.strictEqual((await page.textContent('.help-report [data-help-pieces]')).trim(), 'Pieces: Black L ×2');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('two made again while the first parcel is on its way: «القطع الجديدة» and the item\'s line now; the "Now:" line only from the delivery on', { timeout: 120000 }, async () => {
  const itemId = S.b.items[0].id;
  const o = await (await fetch(`${srv.base}/api/orders/${S.b.id}`, { headers: { 'x-order-key': S.b.key } })).json();
  const pid = o.problems[0].id;
  await asOwner(`/api/admin/items/${itemId}`, 'PATCH', { status: 'queued', redoReason: 'الطباعة مش زي التصميم', redoKind: 'print', redoNote: '', redoPays: 'house', redoPieces: [{ key: 1, qty: 2 }] });
  await asOwner(`/api/admin/orders/${S.b.id}/problems/${pid}`, 'PATCH', { status: 'solved', resolution: 'remade' });
  let { ctx, page } = await customerPage(S.b, 'ar', 360);
  const card = page.locator('[data-help-again]');
  await card.waitFor();
  assert.match(await card.textContent(), /القطع الجديدة[\s\S]*تيشيرت[\s\S]*\(أسود L ×٢\)؜: بيتعملوا تاني دلوقتي/);
  assert.strictEqual((await page.textContent('[data-item-again]')).trim(), 'بتتعمل تاني: أسود L ×٢');
  assert.doesNotMatch(await page.textContent('.track-hint'), /القطع الجديدة/, 'the first parcel is on its way: the order\'s own line');
  // Her card keeps HER pick; its step says several pieces are being made again.
  const report = page.locator(`#help-report-${pid}`);
  assert.match(await report.textContent(), /القطع: أسود L ×٢/);
  assert.match(await report.textContent(), /بيتعملوا تاني دلوقتي/);
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  // The first parcel delivered: the "Now:" line follows the new pieces, «(قطعتين)».
  await asOwner(`/api/admin/orders/${S.b.id}/shipment`, 'PATCH', { delivered: true });
  ({ ctx, page } = await customerPage(S.b, 'ar', 360));
  assert.match(await page.textContent('.track-hint'), /القطع الجديدة بتتعمل \(قطعتين\)/);
  await ctx.close();
  ({ ctx, page } = await customerPage(S.b, 'en', 1366));
  assert.match(await page.textContent('.track-hint'), /Your new pieces are being made \(2 pieces\)/);
  assert.match(await page.textContent('[data-help-again]'), /Your new pieces[\s\S]*\(Black L ×2\): They are being made again/);
  assert.strictEqual((await page.textContent('[data-item-again]')).trim(), 'Being made again: Black L ×2');
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
