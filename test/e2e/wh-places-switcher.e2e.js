'use strict';

// «المخزن», phase 2 (several places of ours; picture pl-1, W-82 … W-90) in the browser against a real server: with one
// place every screen is as before (only Management's «⚙️ الأماكن» to add the next one); with two places Management and
// Finance get «كل الأماكن» and each place, a storekeeper ticked to one place sees «مكانك: …» and only his place's
// numbers; the place picked is kept from part to part; on a phone the chips scroll inside the bar and nothing goes
// sideways; both languages; no page errors. WH_SHOTS=<dir> saves the pictures.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot');

const SHOTS = process.env.WH_SHOTS || '';
const shot = async (page, name) => { if (SHOTS) await wholePage(page, path.join(SHOTS, `${name}.png`)); };

let srv;
let browser;
let token;
let nasr;
let carton;
const ids = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
async function addMember(username, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name: username, username, roles });
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
  return r.id;
}

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  ids.karim = await addMember('karim', ['warehouse']);
  await addMember('mona', ['finance']);
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'Nile Supplies Co.' })).id;
  carton = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'Small carton 20x20', unit: 'piece', kind: 'packaging', lowAt: 50, suppliers: [{ partyId: sup, price: 4 }] })).item;
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: carton.lines.map((l) => ({ materialId: carton.id, variantId: l.id, counted: 35, unitCost: 4 })) });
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
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .wnums');
  return { ctx, page };
}
const chips = (page) => page.$$eval('#wh-root .pl-chip', (bs) => bs.map((b) => [b.textContent.trim(), b.classList.contains('on')]));
/** The carton's line in «قرب يخلص» (its shelf at the place shown: 35 at Main, 0 at Nasr City). */
const cartonShelf = (page) => page.textContent('#wh-root .wrows [data-wh-item]');
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('one place (today): no switcher for anyone; Management only gets «⚙️ الأماكن»', async () => {
  for (const who of ['owner', 'mona', 'karim']) {
    const { ctx, page } = await open({ who });
    assert.strictEqual(await page.locator('#wh-root .pl-chip').count(), 0, who);
    assert.strictEqual(await page.locator('#wh-root .pl-one').count(), 0, who);
    assert.strictEqual(await page.locator('#wh-root .pl-manage').count(), who === 'owner' ? 1 : 0, who);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('two places: Management sees «كل الأماكن» first, picks a place, and it stays picked from part to part', async () => {
  nasr = (await asOwner('/api/admin/warehouse/places', 'POST', { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' }, address: 'مدينة نصر' })).added;
  await asOwner(`/api/admin/warehouse/places-of/${ids.karim}`, 'PUT', { places: [nasr] });
  const { ctx, page } = await open();
  assert.deepStrictEqual(await chips(page), [['كل الأماكن', true], ['المخزن ⭐', false], ['مخزن مدينة نصر', false]]);
  assert.match(await page.textContent('#wh-root .pl-lbl'), /المكان/);
  await shot(page, 'pl-switch-ar-1366');
  // Nasr City: the carton isn't there (a new place starts empty).
  await page.click(`#wh-root [data-wh-place="${nasr}"]`);
  await page.waitForFunction((id) => document.querySelector(`#wh-root [data-wh-place="${id}"].on`), nasr);
  await page.waitForSelector('#wh-root .wnums');
  assert.deepStrictEqual((await chips(page)).map((c) => c[1]), [false, false, true]);
  // Its item page counts Nasr City's shelf: 0.
  await page.click('#wh-root [data-wh-view="items"]');
  await page.waitForSelector('#wh-root [data-wh-part="items"]');
  assert.deepStrictEqual((await chips(page)).map((c) => c[1]), [false, false, true], 'kept on another part');
  // The page asks the server for that place.
  const asked = [];
  page.on('request', (r) => { if (r.url().includes('/api/admin/warehouse')) asked.push(r.url()); });
  await page.click('#wh-root [data-wh-place="main"]');
  await page.waitForFunction(() => document.querySelector('#wh-root [data-wh-place="main"].on'));
  assert.ok(asked.some((u) => u.includes('place=main')), asked.join('\n'));
  // «⚙️ الأماكن» opens Management's page (when its file is on the page); the strip stays.
  assert.strictEqual(await page.locator('#wh-root .pl-manage').count(), 1);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Finance sees every place (no «⚙️ الأماكن»); Karim, ticked to Nasr City, sees «مكانك» and only his place', async () => {
  let { ctx, page } = await open({ who: 'mona' });
  assert.deepStrictEqual((await chips(page)).map((c) => c[0]), ['كل الأماكن', 'المخزن ⭐', 'مخزن مدينة نصر']);
  assert.strictEqual(await page.locator('#wh-root .pl-manage').count(), 0);
  await ctx.close();
  ({ ctx, page } = await open({ who: 'karim' }));
  assert.strictEqual(await page.locator('#wh-root .pl-chip').count(), 0);
  assert.match(await page.textContent('#wh-root .pl-one'), /مكانك: مخزن مدينة نصر/);
  // (Stage 4, W-86: Main's cartons aren't his, and Nasr City has no minimum of its own: nothing «قرب يخلص» there.)
  await page.waitForSelector('#wh-root .wnums');
  assert.strictEqual(await page.locator('#wh-root .wrows [data-wh-item]').count(), 0, 'not Main\'s cartons; no minimum at Nasr City');
  await shot(page, 'pl-keeper-ar-1366');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('on a phone (360) and in English: the chips scroll inside the bar, nothing goes sideways', async () => {
  let { ctx, page } = await open({ width: 360 });
  assert.ok((await sideways(page)) <= 0, 'no sideways scroll');
  const bar = await page.$eval('#wh-root .pl-bar', (el) => { const r = el.getBoundingClientRect(); return [r.left, r.right]; });
  assert.ok(bar[0] >= 0 && bar[1] <= 360, String(bar));
  await shot(page, 'pl-switch-ar-360');
  await ctx.close();
  ({ ctx, page } = await open({ lang: 'en' }));
  assert.deepStrictEqual((await chips(page)).map((c) => c[0]), ['All places', 'Warehouse ⭐', 'Nasr City store']);
  assert.match(await page.textContent('#wh-root .pl-manage'), /Places/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('stage 3: a form says where it is recorded («📍 هيتسجل في …») and sends that place; «كل الأماكن»: the production place', async () => {
  const { ctx, page } = await open();
  const sent = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/api/admin/warehouse/counts')) sent.push(JSON.parse(r.postData() || '{}')); });
  // «كل الأماكن» (Management's first view): the form names the production place (Main); the server's default too.
  await page.click('#wh-root [data-wh-view="count"]');
  await page.waitForSelector('#wh-root .wcnt-start .pl-at');
  assert.match(await page.textContent('#wh-root .wcnt-start .pl-at'), /هيتسجل في: المخزن/);
  // Nasr City picked: the form says so, and starting the month's count sends it.
  await page.click(`#wh-root [data-wh-place="${nasr}"]`);
  await page.waitForFunction(() => /مدينة نصر/.test((document.querySelector('#wh-root .wcnt-start .pl-at') || {}).textContent || ''));
  await shot(page, 'pl-count-at-ar-1366');
  await page.click('#wh-root [data-wcnt-start="month"]');
  await page.waitForFunction(() => !document.querySelector('#wh-root [data-wcnt-start="month"]'));
  assert.deepStrictEqual(sent.map((b) => b.place), [nasr], JSON.stringify(sent));
  // The count is Nasr City's on the server; Main's month count is still to start.
  const main = await asOwner('/api/admin/warehouse/counts?place=main');
  const there = await asOwner(`/api/admin/warehouse/counts?place=${nasr}`);
  assert.strictEqual((there.open || []).filter((n) => n.kind === 'month').length, 1, JSON.stringify(there.open));
  assert.strictEqual((main.open || []).filter((n) => n.kind === 'month').length, 0, JSON.stringify(main.open));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('stage 4: Nasr City under its own minimum: the home says it per place and suggests a refill from Main (picture pl-1a)', async () => {
  // The carton: Main 10, Nasr City 5 (Main has 35 − its open month count's nothing = 35 on its shelf, so 25 spare).
  await asOwner(`/api/admin/warehouse/items/${carton.id}/minimums`, 'PUT', { lines: [{ variantId: carton.lines[0].id, minAt: { main: 10, [nasr]: 5 } }] });
  let { ctx, page } = await open();
  await page.waitForSelector('#wh-root .pl-tag');
  assert.match(await page.textContent('#wh-root .wrows [data-wh-item]'), /مخزن مدينة نصر/);
  assert.match(await page.textContent('#wh-root'), /سطر تحت حد مكانه/);
  assert.match(await page.textContent('#wh-root'), /١ ممكن ييجوا بتحويل من مكان تاني \(٥ قطعة\)/);
  assert.strictEqual(await page.locator('#wh-root [data-wh-view="tr"]').count() >= 1, true);
  await shot(page, 'pl-home-refill-ar-1366');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  // Karim (Nasr City) sees his line; English.
  ({ ctx, page } = await open({ who: 'karim', lang: 'en' }));
  await page.waitForSelector('#wh-root .pl-tag');
  assert.match(await page.textContent('#wh-root'), /A line under its place's minimum/);
  assert.ok((await sideways(page)) <= 0);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  // Back to no minimum per place (the archive test below wants Main's level only).
  await asOwner(`/api/admin/warehouse/items/${carton.id}/minimums`, 'PUT', { lines: [{ variantId: carton.lines[0].id, minAt: { main: 50 } }] });
});

test('an archived place drops out of the switcher; one place left: as before', async () => {
  await asOwner(`/api/admin/warehouse/places/${nasr}/archive`, 'POST');
  const { ctx, page } = await open({ who: 'karim' });
  assert.strictEqual(await page.locator('#wh-root .pl-chip, #wh-root .pl-one').count(), 0);
  assert.match(await cartonShelf(page), /٣٥|35/, 'Karim back at the production place');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
