'use strict';

// «المخزن»: the core's part of #231 and #230 (public/js/admin-warehouse.js).
//  - #231: the scan sheet cut a long list at 20 and said nothing; now it says «ظاهر ٢٠ من ٤٢: اكتب اللون أو المقاس أو
//    الكود» / "Showing 20 of 42: …", and nothing once the words typed narrow it (a colour and a size).
//  - #230: a ready-made piece found by the scan names its design, so two pieces of one product are told apart.
//  - #230: two blanks linked to one product before the rule: the home's to-do says so, with a button to the items.
// Arabic on a phone, English on a computer; no page errors. The matches are full-width rows (stage 5's sheet left them
// the browser's narrow buttons, the «›» below).
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, goTab } = require('./helpers');

let srv;
let browser;
let token;
const M = {};
const call = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));
const asOwner = async (url, method = 'GET', body) => { const r = await call(url, method, body); assert.ok(r.status < 300, `${method} ${url}: ${r.status} ${JSON.stringify(r.json)}`); return r.json; };

// (W-95, the owner's change of 3 Dec 2026: no ready-made pieces in stock, so that kind can't be added any more; one
// saved before is put in the shop's data as it was, and read as a blank not sorted yet.)
const legacyReady = (srv, { id, name, productId, designId }) => srv.store.mutate((db) => {
  db.materials.push({ id, name, unit: 'piece', lowAt: null, suppliers: [], kind: 'ready', mode: 'stock', productId, designId, variants: require('../../src/warehouse').savedVariants(db, require('../../src/products').getProduct(productId), []), createdAt: new Date().toISOString() });
});

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  M.tee = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt' })).item;
  legacyReady(srv, { id: 'm-ready', name: 'مج جاهز', productId: 'mug', designId: 'mesh-fady' });
  M.ready = (await asOwner('/api/admin/warehouse/items/m-ready')).item;
  const scan = await asOwner(`/api/admin/warehouse/scan?q=${encodeURIComponent('تيشيرت')}`);
  M.lines = scan.total;
  assert.ok(M.lines > 20, `the T-shirt has more than 20 lines (${M.lines})`);
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); sessionStorage.removeItem('pod-wh-view'); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .parts');
  return { ctx, page };
}
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const msg = (page) => page.$eval('dialog.wh-scan .wh-scan-msg', (e) => e.textContent.trim());
async function typed(page, q) {
  await page.fill('dialog.wh-scan #wh-scan-q', q);
  await page.waitForFunction((x) => document.querySelector('dialog.wh-scan #wh-scan-q').value === x && document.querySelectorAll('dialog.wh-scan [data-wh-pick]').length > 0, q);
  await page.waitForTimeout(400);
}

for (const [lang, width] of [['ar', 360], ['en', 1366]]) {
  test(`#231 the scan sheet says the list was cut, and narrows by colour and size; #230 a ready-made piece names its design (${lang}, ${width})`, async () => {
    const { ctx, page } = await open({ lang, width });
    page.evaluate(() => window.AdminWarehouse.kit().scan()).catch(() => {});
    await page.waitForSelector('dialog.wh-scan[open] #wh-scan-q');
    await typed(page, 'تيشيرت');
    assert.strictEqual(await page.locator('dialog.wh-scan [data-wh-pick]').count(), 20);
    // Each match a full-width row of the list, its «›» on the same line (they were narrow buttons, the «›» below).
    const rows = await page.$$eval('dialog.wh-scan [data-wh-pick]', (bs) => bs.map((b) => {
      const list = b.parentElement.getBoundingClientRect();
      const r = b.getBoundingClientRect();
      const name = b.querySelector('b').getBoundingClientRect();
      const arrow = b.querySelector('.q').getBoundingClientRect();
      return { full: Math.abs(r.width - list.width) <= 2, sameLine: arrow.top < name.bottom && arrow.bottom > name.top };
    }));
    assert.ok(rows.every((x) => x.full && x.sameLine), JSON.stringify(rows.slice(0, 3)));
    if (process.env.WH_SHOTS) await page.screenshot({ path: require('path').join(process.env.WH_SHOTS, `fix-scan-cut-${lang}-${width}.png`) });
    // Before: nothing said.
    assert.strictEqual(await msg(page), lang === 'ar' ? `ظاهر ٢٠ من ${AR(M.lines)}: اكتب اللون أو المقاس أو الكود` : `Showing 20 of ${M.lines}: type the colour, size or code`);
    await typed(page, lang === 'ar' ? 'تيشيرت أبيض S' : 'تيشيرت white S');
    assert.strictEqual(await page.locator('dialog.wh-scan [data-wh-pick]').count(), 1);
    assert.strictEqual(await msg(page), '', 'narrowed: nothing more to say');
    await typed(page, 'مج جاهز');
    const row = await page.$eval('dialog.wh-scan [data-wh-pick] b', (e) => e.textContent);
    const design = (await asOwner(`/api/admin/warehouse/scan?q=${encodeURIComponent('مج جاهز')}&lang=${lang}`)).matches[0].design;
    assert.ok(design, 'the scan answer names the design');
    assert.ok(row.includes('مج جاهز') && row.includes(design), `the row names the design: «${row}»`);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 1, `${wide}px sideways`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });
}

test('#230 two blanks linked to one product (from before the rule): the home\'s to-do says so, its button opens the items', async () => {
  const before = await open({ width: 360 });
  assert.strictEqual(await before.page.locator('#wh-root .wh-body[data-wh-part="home"] [data-wh-view="items"]:has-text("افتح الأصناف")').count(), 0, 'no clash: no line');
  await before.ctx.close();
  srv.store.mutate((db) => { db.materials.push({ id: 'm-old-dup', name: 'QA second tee blank', unit: 'piece', lowAt: null, suppliers: [], kind: 'blank', mode: 'stock', productId: 'tshirt' }); });
  for (const [lang, width] of [['ar', 360], ['en', 1366]]) {
    const { ctx, page } = await open({ lang, width });
    const line = page.locator('#wh-root .wh-body[data-wh-part="home"] .wrow', { hasText: lang === 'ar' ? 'منتج واحد مربوط بأكتر من خامة سادة' : '1 product is linked to more than one blank' });
    await line.waitFor();
    assert.match(await line.textContent(), lang === 'ar' ? /سيب واحدة وأرشف التانية/ : /keep one, archive the other/);
    await line.locator('[data-wh-view="items"]').click();
    await page.waitForSelector('#wh-root .wh-body[data-wh-part="items"]');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
