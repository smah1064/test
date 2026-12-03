'use strict';

// «المخزن» → «الأصناف» in the browser (public/js/admin-warehouse-items.js), QA #230 and #214:
//  - #230 (Management, 3 Dec 2026: "A, one blank per product"): the new item's form says at once, when the product is
//    chosen, that it is already linked to another blank, naming it, with a button that opens it; saved anyway, nothing is
//    sent. Two blanks linked to one product before the rule are flagged on the list and on each one's page (a button opens
//    the other). A ready-made piece's label shows its design.
//  - #214: a blank whose product's recipe takes another blank says so on the list and its page («طلبات «هودي» بتحجز من
//    «هودي قديم» (وصفة المنتج)، مش من الصنف ده»), with a button to the recipes; one the recipe doesn't take yet says so.
// Arabic and English, computer and phone (360 px: nothing sideways, the new buttons 44 px tall at least), no page errors.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot');

const SHOTS = process.env.WH_SHOTS || ''; // (screenshots, when set)

let srv;
let browser;
let token;
const M = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const TEE = 'تيشيرت قطن سادة ١٨٠ جرام';
// (W-95, the owner's change of 3 Dec 2026: no ready-made pieces in stock, so that kind can't be added any more; one
// saved before is put in the shop's data as it was, and read as a blank not sorted yet.)
const legacyReady = (srv, { id, name, productId, designId }) => srv.store.mutate((db) => {
  db.materials.push({ id, name, unit: 'piece', lowAt: null, suppliers: [], kind: 'ready', mode: 'stock', productId, designId, variants: require('../../src/warehouse').savedVariants(db, require('../../src/products').getProduct(productId), []), createdAt: new Date().toISOString() });
});

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const item = async (b) => (await asOwner('/api/admin/warehouse/items', 'POST', { unit: 'piece', ...b })).item;
  M.tee = (await item({ name: TEE, kind: 'blank', productId: 'tshirt' })).id;
  legacyReady(srv, { id: 'm-ready', name: 'تيشيرت جاهز', productId: 'tshirt', designId: 'mesh-fady' });
  M.ready = 'm-ready';
  // (#214 b: the hoodie's recipe takes an older material, set on the older screen.)
  M.old = (await asOwner('/api/admin/materials', 'POST', { name: 'هودي قديم', unit: 'piece', kind: 'blank' })).id;
  await asOwner('/api/admin/recipes/hoodie', 'PUT', { recipe: [{ materialId: M.old, qty: 1 }] });
  M.hood = (await item({ name: 'هودي قطن سادة', kind: 'blank', productId: 'hoodie' })).id;
  // (As live may have from before the fixes: a second T-shirt blank, and a cap blank its recipe doesn't take.)
  srv.store.mutate((db) => {
    db.materials.push({ id: 'm-old-dup', name: 'QA second tee blank', unit: 'piece', lowAt: null, suppliers: [], kind: 'blank', mode: 'stock', productId: 'tshirt' });
    db.materials.push({ id: 'm-cap', name: 'كاب سادة', unit: 'piece', lowAt: null, suppliers: [], kind: 'blank', mode: 'stock', productId: 'cap' });
  });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .wnums');
  await page.click('#wh-root [data-wh-view="items"]');
  await page.waitForSelector('#wh-root [data-wh-items-list]');
  return { ctx, page };
}
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
// (Names are kept in their own direction on the page, U+2068…U+2069: left out to read the words.)
const bare = (s) => String(s || '').replace(/[\u2066-\u2069]/g, '');
const text = async (page, sel) => bare(await page.textContent(sel));
const rowText = (page, id) => text(page, `#wh-root [data-wh-items-list] [data-wh-item="${id}"]`);
const itemPage = async (page, id) => {
  await page.click(`#wh-root [data-wh-items-list] [data-wh-item="${id}"]`);
  await page.waitForSelector(`#wh-root [data-wh-item-page="${id}"]`);
};
/** The new buttons' heights (44 px at least on a phone). */
const heights = (page, sel) => page.$$eval(sel, (els) => els.map((x) => Math.round(x.getBoundingClientRect().height)));
const shot = async (page, name) => { if (SHOTS) await wholePage(page, path.join(SHOTS, name)); };

for (const [lang, width] of [['ar', 1366], ['ar', 360], ['en', 360]]) {
  test(`#230 #214 the list, the form and the pages say it: ${lang} ${width}`, async () => {
    const ar = lang === 'ar';
    const { ctx, page } = await open({ lang, width });
    try {
      // The list: the T-shirt's two blanks marked, the hoodie's orders taken from the older material, the cap not held.
      for (const id of [M.tee, 'm-old-dup']) assert.match(await rowText(page, id), ar ? /مربوط مرتين/ : /Linked twice/, id);
      assert.match(await rowText(page, M.tee), ar ? /«تيشيرت كلاسيك» مربوط كمان بـ«QA second tee blank»/ : /Classic T-Shirt is linked to “QA second tee blank” too/);
      assert.match(await rowText(page, M.hood), ar ? /طلباته بتحجز من «هودي قديم»/ : /Its orders take from “هودي قديم”/);
      assert.match(await rowText(page, 'm-cap'), ar ? /طلباته لسه مش بتحجز منه/ : /Its orders don't hold it yet/);
      assert.doesNotMatch(await rowText(page, M.ready), /مربوط مرتين|Linked twice/, 'a ready-made piece may share the product');
      assert.ok(await sideways(page) <= 0, 'the list: nothing sideways');
      await shot(page, `fix-items-list-${lang}-${width}.png`);

      // A new blank: the T-shirt chosen, the form says it is taken, naming the first, at once.
      await page.click('#wh-root [data-wh-items-new]');
      await page.waitForSelector('#wh-item-form #wh-f-name');
      assert.strictEqual(await page.locator('#wh-item-form .wh-f-taken').count(), 0, 'nothing said before a product is chosen');
      await page.fill('#wh-f-name', 'QA third tee blank');
      // (W-95: a new item starts as production supplies; a blank is picked to link it to a product.)
      assert.ok(await page.isChecked('#wh-item-form input[name="kind"][value="supply"]'), 'a new item starts as production supplies');
      await page.click('#wh-item-form label.wchip:has(input[name="kind"][value="blank"])');
      await page.waitForSelector('#wh-f-product');
      await page.selectOption('#wh-f-product', 'tshirt');
      await page.waitForSelector('#wh-item-form .wh-f-taken');
      const said = await text(page, '#wh-item-form .wh-f-taken');
      assert.match(said, ar ? new RegExp(`المنتج «تيشيرت كلاسيك» مربوط بالفعل بصنف «${TEE}»`) : new RegExp(`Classic T-Shirt is already linked to “${TEE}”`));
      assert.strictEqual(await page.inputValue('#wh-f-name'), 'QA third tee blank', 'what was typed is kept');
      // Saved anyway: said again, nothing sent.
      let sent = 0;
      page.on('request', (r) => { if (r.method() === 'POST' && /\/api\/admin\/warehouse\/items$/.test(r.url())) sent += 1; });
      await page.click('#wh-item-form button[type=submit]');
      await page.waitForSelector('#wh-item-form .wh-f-err');
      assert.match(await text(page, '#wh-item-form .wh-f-err'), ar ? /مربوط بالفعل/ : /already linked/);
      assert.strictEqual(sent, 0, 'nothing sent');
      // (W-95: three kinds; a production supply is never linked to a product: nothing said.)
      assert.strictEqual(await page.locator('#wh-item-form input[name="kind"][value="ready"]').count(), 0, 'no ready-made pieces');
      await page.click('#wh-item-form label.wchip:has(input[name="kind"][value="supply"])');
      await page.waitForSelector('#wh-item-form input[name="kind"][value="supply"]:checked');
      assert.strictEqual(await page.locator('#wh-item-form .wh-f-taken').count(), 0, 'not a blank: nothing said');
      await page.click('#wh-item-form label.wchip:has(input[name="kind"][value="blank"])');
      await page.waitForSelector('#wh-item-form .wh-f-taken');
      assert.ok(await sideways(page) <= 0, 'the form: nothing sideways');
      await shot(page, `fix-items-form-${lang}-${width}.png`);
      if (width < 1000) for (const h of await heights(page, '#wh-item-form .wh-f-taken button')) assert.ok(h >= 44, `the open button: ${h}px`);
      // Its button opens the first one.
      await page.click(`#wh-item-form .wh-f-taken [data-wh-item="${M.tee}"]`);
      await page.waitForSelector(`#wh-root [data-wh-item-page="${M.tee}"]`);
      assert.strictEqual(await page.locator('#wh-item-form').count(), 0);

      // Its page: the other blank named, a button opens it; and back.
      const clash = await text(page, '#wh-root .wh-it-clash');
      assert.match(clash, ar ? /طلباته بتاخد من خامة سادة واحدة بس/ : /its orders take from one blank only/);
      if (width < 1000) for (const h of await heights(page, '#wh-root .wh-it-clash button')) assert.ok(h >= 44, `the open button: ${h}px`);
      assert.ok(await sideways(page) <= 0, 'the page: nothing sideways');
      await shot(page, `fix-items-clash-${lang}-${width}.png`);
      await page.click('#wh-root .wh-it-clash [data-wh-item="m-old-dup"]');
      await page.waitForSelector('#wh-root [data-wh-item-page="m-old-dup"]');
      assert.match(await text(page, '#wh-root .wh-it-clash'), new RegExp(TEE));
      await page.click('#wh-root [data-wh-items-back]');
      await page.waitForSelector('#wh-root [data-wh-items-list]');

      // #214 (b): the hoodie's page says its orders take from the older material, with the way to the recipes.
      await itemPage(page, M.hood);
      const rec = await text(page, '#wh-root .wh-it-recipe');
      assert.match(rec, ar ? /طلبات «هودي» بتحجز من «هودي قديم» \(وصفة المنتج\)، مش من الصنف ده\./ : /Pullover Hoodie's orders take from “هودي قديم” \(the product's recipe\), not this item\./);
      if (width < 1000) for (const h of await heights(page, '#wh-root .wh-it-recipe button')) assert.ok(h >= 44, `the recipes button: ${h}px`);
      assert.ok(await sideways(page) <= 0, 'the page: nothing sideways');
      await shot(page, `fix-items-recipe-${lang}-${width}.png`);
      await page.click('#wh-root .wh-it-recipe [data-wh-old]');
      await page.waitForSelector('#tab-materials:not([hidden])');
      await goTab(page, 'warehouse');
      await page.waitForSelector('#wh-root');
      await page.click('#wh-root [data-wh-view="items"]');
      await page.waitForSelector('#wh-root [data-wh-items-list], #wh-root [data-wh-item-page]');
      if (await page.locator('#wh-root [data-wh-items-back]').count()) { await page.click('#wh-root [data-wh-items-back]'); await page.waitForSelector('#wh-root [data-wh-items-list]'); }
      // #214 (legacy): the cap's recipe doesn't take it yet: said, with what to do.
      await itemPage(page, 'm-cap');
      assert.match(await text(page, '#wh-root .wh-it-recipe'), ar ? /وصفة «كاب» لسه مش بتاخد الخامة السادة دي/ : /Baseball Cap's recipe doesn't take this blank yet/);
      // The T-shirt's own blank is in its recipe (#214 a): nothing said about the recipe.
      await page.click('#wh-root [data-wh-items-back]');
      await page.waitForSelector('#wh-root [data-wh-items-list]');
      await itemPage(page, M.tee);
      assert.strictEqual(await page.locator('#wh-root .wh-it-recipe').count(), 0);
      if (ar) assert.doesNotMatch(await page.textContent('#wh-root'), /[٠-٩] ·|· [٠-٩]/);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

test('#230 a ready-made piece\'s label shows its design (the labels screen)', async () => {
  const { ctx, page } = await open({ lang: 'ar', width: 360 });
  try {
    await itemPage(page, M.ready);
    await page.click('#wh-root [data-wh-items-labels]');
    await page.waitForSelector('#wh-root [data-wh-qr-label]');
    assert.match(await page.textContent('#wh-root [data-wh-qr-label]'), /مش فاضي/);
    await shot(page, 'fix-items-label-ar-360.png');
    assert.ok(await sideways(page) <= 0, 'nothing sideways');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
