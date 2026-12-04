'use strict';

// «المخزن», phase 2, stage 4 in the browser against a real server: the refill suggestions on top of «التحويلات» and
// «قائمة الشراء» over several places (public/js/admin-warehouse-tr.js, public/js/admin-warehouse-buy.js; pictures pl-5a
// and pl-5b; W-86, W-90 points 6 and 10). With one place both screens are as before. Then a second place (Nasr City)
// and a storekeeper in each: Main has spare black M while Nasr City is under its minimum, and Nasr City has spare
// white L and black L while Main is under its minimums. Management sees both routes with «حوّل N من …»; Nasr City's
// storekeeper gets his own route's button and sees Main's as information; Main's storekeeper taps «حوّل ١٠ من المخزن»,
// «تحويل جديد» opens filled, he sends it and the suggestion is gone. «قائمة الشراء»: the rule on top, «لمين» and the
// starting quantity of what is still short after the transfers, and the card of what is transferred instead of bought.
// Arabic and English, 1366 and 360 px: nothing goes sideways, finger-size buttons on phones, no page errors.
// Screenshots: WH_SHOTS=<dir>.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot');

const SHOTS = process.env.WH_SHOTS || '';
let srv;
let browser;
let token;
let nasr;
const ids = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
async function addMember(username, name) {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles: ['warehouse'] });
  const s = await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
  assert.strictEqual(s.status, 200);
  return r.id;
}

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const nasig = (await asOwner('/api/admin/parties', 'POST', { name: 'شركة النسيج المصري' })).id;
  const nile = (await asOwner('/api/admin/parties', 'POST', { name: 'شركة النيل للخامات' })).id;
  const tee = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt', suppliers: [{ partyId: nasig, price: 95 }] })).item;
  const film = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'فيلم DTF رول 60 سم', unit: 'roll', kind: 'supply', lowAt: 4, suppliers: [{ partyId: nile, price: 900 }] })).item;
  const v = (colour, size) => tee.lines.find((l) => l.colorId === colour && String((l.size && (l.size.en || l.size)) || '').toUpperCase() === size).id;
  Object.assign(ids, { tee: tee.id, film: film.id, bM: v('black', 'M'), wL: v('white', 'L'), bL: v('black', 'L') });
  const counted = { [ids.bM]: 43, [ids.wL]: 22, [ids.bL]: 13 };
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: [
    ...tee.lines.map((l) => ({ materialId: tee.id, variantId: l.id, counted: counted[l.id] || 0, unitCost: 95 })),
    ...film.lines.map((l) => ({ materialId: film.id, variantId: l.id, counted: 3, unitCost: 900 })),
  ] });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

/** Our second place, a storekeeper in each, Nasr City stocked from Main, and each line's minimums at both places. */
async function twoPlaces() {
  nasr = (await asOwner('/api/admin/warehouse/places', 'POST', { name: { ar: 'مدينة نصر', en: 'Nasr City' } })).added;
  const mahmoud = await addMember('mahmoud', 'محمود حسن');
  const karim = await addMember('karim', 'كريم عادل');
  await asOwner(`/api/admin/warehouse/places-of/${mahmoud}`, 'PUT', { places: ['main'] });
  await asOwner(`/api/admin/warehouse/places-of/${karim}`, 'PUT', { places: [nasr] });
  const lines = [[ids.bM, 5], [ids.wL, 20], [ids.bL, 9]];
  const tr = await asOwner('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: nasr, lines: lines.map(([variantId, qty]) => ({ materialId: ids.tee, variantId, qty })) });
  await asOwner(`/api/admin/warehouse/transfers/${tr.note.id}/receive`, 'POST', { lines: lines.map(([variantId, good]) => ({ materialId: ids.tee, variantId, good, damaged: 0 })) });
  await asOwner(`/api/admin/warehouse/items/${ids.tee}/minimums`, 'PUT', { lines: [
    { variantId: ids.bM, minAt: { main: 10, [nasr]: 15 } },
    { variantId: ids.wL, minAt: { main: 10, [nasr]: 5 } },
    { variantId: ids.bL, minAt: { main: 10, [nasr]: 5 } },
  ] });
}

async function open({ who = 'owner', width = 1366, lang = 'ar', view = 'tr' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => {
    try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ }
    window.open = () => null; // (WhatsApp would open a new tab.)
  }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .parts [data-wh-view="buy"]');
  if (view === 'tr') {
    await page.click('#wh-root .parts [data-wh-view="tr"]');
    await page.waitForSelector('#wh-root .tr-list');
  } else if (view === 'buy') {
    await page.click('#wh-root .parts [data-wh-view="buy"]');
    await page.waitForSelector('#wh-root .buy-tool');
  }
  return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(200); await wholePage(page, path.join(SHOTS, `${name}.png`)); } };
// (Names and numbers in a sentence are kept apart with Unicode isolates and marks: read without them.)
const plain = (s) => String(s == null ? '' : s).replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
const text = async (page, sel) => plain(await page.textContent(sel));
const toast = (page, re) => page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent.replace(/[⁦-⁩]/g, ''))), re.source);
/** Nothing goes sideways; on a phone the new buttons (and the send form's boxes) are finger-size (44 px), on a desk none is tiny. (The
 * quantity boxes of «قائمة الشراء» stay 40 px, as with one place.) */
async function noSideways(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const over = await page.$$eval('#wh-root .wcard, #wh-root .btn, #wh-root input, #wh-root .wchip', (els) => els.filter((e) => e.offsetParent && (e.getBoundingClientRect().right > window.innerWidth + 1 || e.getBoundingClientRect().left < -1)).map((e) => e.className));
  assert.deepStrictEqual(over, [], `${where}: past the edge`);
  const phone = await page.evaluate(() => window.innerWidth < 700);
  const sel = '#wh-root .tr-rf button, #wh-root .tr-send button, #wh-root .tr-send input:not([type=file]), #wh-root .buy-all button, #wh-root .buy-cov button, #wh-root .buy-group button';
  const small = await page.$$eval(sel, (els, min) => els.filter((e) => e.offsetParent && !e.classList.contains('in-x') && e.getBoundingClientRect().height < min).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`), phone ? 44 : 20);
  assert.deepStrictEqual(small, [], `${where}: too small to tap`);
}
const route = (page, from, to) => page.locator(`#wh-root [data-tr-rf-route="${from}|${to}"]`);

test('With one place both screens are as before: no suggestions card, no «التحويلات», «قائمة الشراء» with its «الطلب» column', async () => {
  const refills = await asOwner('/api/admin/warehouse/refills');
  assert.deepStrictEqual([refills.routes, refills.short], [[], []]);
  const { ctx, page } = await open({ view: 'buy' });
  assert.strictEqual(await page.locator('#wh-root .parts [data-wh-view="tr"]').count(), 0, 'no «التحويلات» with one place');
  const heads = (await page.locator('#wh-root .buy-group thead th').allTextContents()).map(plain);
  assert.deepStrictEqual(heads, ['الصنف', 'ليه', 'الكمية', 'الطلب']);
  assert.strictEqual(await page.locator('#wh-root .buy-all, #wh-root .buy-cov, #wh-root .buy-pl, #wh-root .buy-why').count(), 0);
  // The film: 3 rolls, warn at 4: 4 × 1.5 − 3 = 3 to buy, as before.
  assert.strictEqual(await page.inputValue(`#wh-root [data-buy-q="${ids.film}|"]`), '٣');
  assert.match(await text(page, '#wh-root .buy-rule'), /الكمية بتتكتب أول مرة = اللي ناقص للطلبات/);
  await noSideways(page, 'one place, to buy, 1366');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Two places, Management (Arabic and English, 1366): both routes with «حوّل N من …», who sends each, what is to buy and the way to «قائمة الشراء»', async () => {
  await twoPlaces();
  let { ctx, page } = await open();
  const card = await text(page, '#wh-root [data-tr-rf]');
  assert.match(card, /اقتراحات التحويل/);
  assert.match(card, /الزيادة = المتاح في المكان − حده. بنحوّل الزيادة الأول، ونشتري الباقي بس./);
  // Main (the production place) first: Nasr City → Main, white L 8 and black L 4 (+ 2 to buy), 12 pieces.
  const order = await page.$$eval('#wh-root [data-tr-rf-route]', (els) => els.map((e) => e.dataset.trRfRoute));
  assert.deepStrictEqual(order, [`${nasr}|main`, `main|${nasr}`]);
  const toMain = plain(await route(page, nasr, 'main').textContent());
  assert.match(toMain, /مدينة نصر.*المخزن/);
  assert.match(toMain, /بيبعت: كريم عادل \(مدينة نصر\)/);
  assert.match(toMain, /المخزن: متاح ٢ والحد ١٠، يعني محتاج ٨/);
  assert.match(toMain, /مدينة نصر: متاح ٢٠ والحد ٥، يعني زيادة ١٥/);
  assert.match(toMain, /\+ شراء ٢/, 'black L: 4 transferred, 2 still to buy');
  assert.match(toMain, /على قايمة كريم عادل في مدينة نصر؛ واللي في المخزن بيشوفوه معلومة بس./);
  assert.strictEqual(plain(await route(page, nasr, 'main').locator('[data-tr-rf-go]').textContent()), 'حوّل ١٢ من مدينة نصر');
  const toNasr = plain(await route(page, 'main', nasr).textContent());
  assert.match(toNasr, /بيبعت: محمود حسن \(المخزن\)/);
  assert.match(toNasr, /مدينة نصر: متاح ٥ والحد ١٥، يعني محتاج ١٠/);
  assert.match(toNasr, /المخزن: متاح ٣٨ والحد ١٠، يعني زيادة ٢٨/);
  assert.strictEqual(plain(await route(page, 'main', nasr).locator('[data-tr-rf-go]').textContent()), 'حوّل ١٠ من المخزن');
  // No place has spare film: to buy; what the transfers can't cover is on «قائمة الشراء» too.
  const short = plain(await page.locator('#wh-root .tr-rf-short').textContent());
  assert.match(short, /مفيش زيادة في أي مكان: للشراء/);
  assert.match(short, /فيلم DTF رول 60 سم 📍 المخزن/);
  assert.match(short, /المخزن: متاح ٣ والحد ٤، يعني محتاج ١/);
  assert.match(short, /١ ?رول، شراء/);
  assert.match(await text(page, '#wh-root .tr-rf-end'), /الباقي بعد التحويل كمان في قائمة الشراء: تيشيرت قطن سادة .*٢\./);
  assert.match(await text(page, '#wh-root .tr-rf-buybtn'), /قائمة الشراء \(سطرين\)/);
  await shot(page, 'refill-tr-ar-1366');
  await noSideways(page, 'suggestions, 1366');
  // Folded: one line says how many; shown again.
  await page.click('#wh-root [data-tr-rf-fold]');
  assert.match(await text(page, '#wh-root [data-tr-rf] .whead'), /اقتراحين، ٢٢ قطعة للتحويل/);
  assert.strictEqual(await page.locator('#wh-root [data-tr-rf-route]').count(), 0);
  await page.click('#wh-root [data-tr-rf-fold]');
  await page.waitForSelector('#wh-root [data-tr-rf-route]');
  // The way to «قائمة الشراء».
  await page.click('#wh-root .tr-rf-buybtn');
  await page.waitForSelector('#wh-root .buy-tool');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  ({ ctx, page } = await open({ lang: 'en' }));
  const en = await text(page, '#wh-root [data-tr-rf]');
  assert.match(en, /Refill suggestions/);
  assert.match(en, /Sent by: كريم عادل \(Nasr City\)/);
  assert.match(en, /Warehouse: 2 available, minimum 10 → needs 8/);
  assert.match(en, /\+ buy 2/);
  assert.match(en, /No place has spare: to buy/);
  assert.strictEqual(plain(await route(page, nasr, 'main').locator('[data-tr-rf-go]').textContent()), 'Transfer 12 from Nasr City');
  assert.strictEqual(plain(await route(page, 'main', nasr).locator('[data-tr-rf-go]').textContent()), 'Transfer 10 from Warehouse');
  await shot(page, 'refill-tr-en-1366');
  await noSideways(page, 'suggestions, English 1366');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Nasr City\'s storekeeper (Arabic, 360): his own route\'s button, Main\'s route as information only', async () => {
  const { ctx, page } = await open({ who: 'karim', width: 360 });
  assert.strictEqual(await route(page, nasr, 'main').locator('[data-tr-rf-go]').count(), 1);
  assert.strictEqual(plain(await route(page, nasr, 'main').locator('[data-tr-rf-go]').textContent()), 'حوّل ١٢ من مدينة نصر');
  assert.strictEqual(await route(page, 'main', nasr).locator('[data-tr-rf-go]').count(), 0, 'Main sends it, not him');
  assert.match(plain(await route(page, 'main', nasr).textContent()), /الاقتراح عند المخزن: هو اللي بيبعت/);
  await shot(page, 'refill-tr-ar-360');
  await noSideways(page, 'suggestions, 360');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Main\'s storekeeper taps «حوّل ١٠ من المخزن» (Arabic, 1366): «تحويل جديد» filled, sent, and the suggestion is gone', async () => {
  const { ctx, page } = await open({ who: 'mahmoud' });
  assert.strictEqual(await route(page, nasr, 'main').locator('[data-tr-rf-go]').count(), 0, 'Nasr City sends that one');
  await route(page, 'main', nasr).locator('[data-tr-rf-go]').click();
  await page.waitForSelector('#wh-root #tr-send');
  assert.strictEqual(await page.inputValue('#wh-root [data-tr-from]'), 'main');
  assert.strictEqual(await page.inputValue('#wh-root [data-tr-to]'), nasr);
  const qty = `#wh-root [data-tr-q="${ids.tee}"][data-v="${ids.bM}"]`;
  await page.waitForSelector(qty);
  assert.strictEqual(await page.inputValue(qty), '١٠');
  assert.match(await text(page, '#wh-root .tr-rf-filled'), /متعبّي من اقتراح التحويل: الأرقام تقدر تغيّرها قبل ما تبعت./);
  assert.match(await text(page, '#wh-root [data-tr-total]'), /١٠ قطع/);
  await shot(page, 'refill-form-ar-1366');
  await noSideways(page, 'filled form, 1366');
  await page.click('#wh-root [data-tr-send]');
  await toast(page, /TR-0002 اتبعت لـ\s?مدينة نصر/);
  await page.waitForSelector('#wh-root [data-tr-slip="TR-0002"]');
  const sent = (await asOwner('/api/admin/warehouse/transfers')).sent.find((n) => n.no === 'TR-0002');
  assert.ok(sent, 'TR-0002 is on the way');
  assert.deepStrictEqual(sent.lines.map((l) => [l.materialId, l.variantId, l.qty]), [[ids.tee, ids.bM, 10]]);
  await page.click('#wh-root [data-tr-list]');
  await page.waitForSelector('#wh-root [data-tr-rf]');
  assert.strictEqual(await route(page, 'main', nasr).count(), 0, 'the suggestion is gone (10 are on the way)');
  assert.strictEqual(await route(page, nasr, 'main').count(), 1);
  assert.match(plain(await route(page, nasr, 'main').textContent()), /الاقتراح عند مدينة نصر: هو اللي بيبعت/);
  assert.deepStrictEqual((await asOwner('/api/admin/warehouse/refills')).routes.map((r) => `${r.from}|${r.to}`), [`${nasr}|main`]);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('«قائمة الشراء» over two places (Arabic and English, 1366 and 360): the rule, «لمين» and the starting quantity, what is transferred instead', async () => {
  let { ctx, page } = await open({ view: 'buy' });
  const top = await text(page, '#wh-root .buy-all');
  assert.match(top, /كل الأماكن مع بعض: عمرنا ما بنشتري حاجة فيه منها زيادة في مكان تاني/);
  assert.match(top, /اقتراحات التحويل/);
  const heads = (await page.locator('#wh-root .buy-group').first().locator('thead th').allTextContents()).map(plain);
  assert.deepStrictEqual(heads, ['الصنف', 'ليه', 'الكمية', 'لمين']);
  // Black L: Main is 6 under its minimum, 4 come from Nasr City: 2 to buy, for Main.
  const bL = page.locator('#wh-root .buy-group tbody tr').filter({ has: page.locator(`[data-buy-q="${ids.tee}|${ids.bL}"]`) });
  assert.strictEqual(await bL.locator('[data-buy-q]').inputValue(), '٢');
  assert.strictEqual(plain(await bL.locator('.buy-pl').textContent()), '📍 المخزن');
  const bLwhy = plain(await bL.textContent());
  assert.match(bLwhy, /كل الأماكن: متاح ١٣/);
  assert.match(bLwhy, /٤ جايين بتحويل من مدينة نصر/);
  // The film: no place has spare: 1 roll, for Main.
  const film = page.locator('#wh-root .buy-group tbody tr').filter({ has: page.locator(`[data-buy-q="${ids.film}|"]`) });
  assert.strictEqual(await film.locator('[data-buy-q]').inputValue(), '١');
  assert.strictEqual(plain(await film.locator('.buy-pl').textContent()), '📍 المخزن');
  assert.match(plain(await film.textContent()), /مفيش زيادة في أي مكان/);
  // Black M (10 on the way to Nasr City) is not to buy; white L is transferred instead of bought.
  assert.strictEqual(await page.locator(`#wh-root [data-buy-q="${ids.tee}|${ids.bM}"]`).count(), 0);
  const cov = await text(page, '#wh-root .buy-cov');
  assert.match(cov, /مش في القايمة: فيه زيادة في مكان تاني/);
  assert.match(cov, /المخزن تحت حده \(٢ من ١٠\)، بس مدينة نصر فيه ١٥ زيادة: بيتحوّل ٨، مش بيتشترى./);
  assert.strictEqual(await page.locator(`#wh-root [data-buy-cov="${ids.tee}|${ids.wL}"]`).count(), 1);
  assert.match(await text(page, '#wh-root .buy-rule'), /الكمية بتبدأ باللي كل الأماكن مع بعض ناقصاه بعد التحويلات/);
  await shot(page, 'refill-buy-ar-1366');
  await noSideways(page, 'to buy, 1366');
  // «قرب يخلص» keeps the card; the link goes to the suggestions.
  await page.click('#wh-root .buy-trlink');
  await page.waitForSelector('#wh-root [data-tr-rf]');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  ({ ctx, page } = await open({ view: 'buy', lang: 'en' }));
  assert.match(await text(page, '#wh-root .buy-all'), /All places together: we never buy what another place holds spare/);
  const enHeads = (await page.locator('#wh-root .buy-group').first().locator('thead th').allTextContents()).map(plain);
  assert.deepStrictEqual(enHeads.slice(-1), ['For']);
  assert.match(await text(page, '#wh-root .wh-body'), /🔁 4 come by transfer from Nasr City.*No place has spare/);
  assert.match(await text(page, '#wh-root .buy-cov'), /Not on the list: another place has spare/);
  assert.match(await text(page, '#wh-root .buy-cov'), /Warehouse is under its minimum \(2 of 10\), but Nasr City has 15 spare: 8 are transferred, not bought\./);
  await shot(page, 'refill-buy-en-1366');
  await noSideways(page, 'to buy, English 1366');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  ({ ctx, page } = await open({ view: 'buy', width: 360 }));
  assert.strictEqual(await page.inputValue(`#wh-root [data-buy-q="${ids.tee}|${ids.bL}"]`), '٢');
  assert.match(await text(page, '#wh-root .buy-cov'), /بيتحوّل ٨، مش بيتشترى/);
  const link = await page.locator('#wh-root .buy-trlink').boundingBox();
  assert.ok(link && link.height >= 44, `the link is finger-size: ${link && link.height}`);
  await shot(page, 'refill-buy-ar-360');
  await noSideways(page, 'to buy, 360');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
