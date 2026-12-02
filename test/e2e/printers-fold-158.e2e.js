'use strict';

/**
 * «مين يطبع كل منتج» folded by group (#158, Management 2 Dec 2026; the approved pictures docs/ideas-157-158/A1–A3).
 *
 * With nothing typed and no chip picked: «⚠ محتاجين مطبعة أو ورشة (N)» first with 8 rows and «اعرض الباقي (N)»; then
 * «كل المنتجات حسب المجموعة (N)», every group folded to one line with its count and a green tick or an amber count.
 * Opening a group shows its rows; adding a printer inside an open group keeps it open, in the same place on the
 * screen; ticking across folded groups and «ضيف للكل» work; a search or a chip shows the flat list as before. A 390 px
 * phone with ~120 products stays under 7,000 px, with nothing sideways; English once.
 *
 * Run:  node --test test/e2e/printers-fold-158.e2e.js      (pictures: PF_SHOTS=<folder>)
 */
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.PF_SHOTS || '';
let srv;
let browser;
let token;
let H = {};
const call = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json(); });
const ar = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const arProducts = (n) => (n === 1 ? 'منتج واحد' : n === 2 ? 'منتجين' : n % 100 >= 3 && n % 100 <= 10 ? `${ar(n)} منتجات` : `${ar(n)} منتج`);
const arWithout = (n) => `${n === 1 ? 'واحد' : n === 2 ? 'اتنين' : ar(n)} من غير مطبعة أو ورشة`;

/** What the page should show, from the server's own answer: the products listed, those with none, each group. */
async function expected() {
  const d = await call('/api/admin/houses');
  const has = (p) => ((d.printers || {})[p.id] || []).length > 0;
  const list = d.products.filter((p) => !p.archived || has(p));
  const groups = d.categories.map((c) => ({ id: c.id, name: c.name, products: list.filter((p) => p.category === c.id) }))
    .filter((g) => g.products.length).map((g) => ({ ...g, without: g.products.filter((p) => !has(p)).length }));
  return { d, list, need: list.filter((p) => !has(p)), groups };
}

async function signIn({ lang = 'ar', width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 844 : 900 }, deviceScaleFactor: 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (dl) => dl.dismiss().catch(() => {}));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'houses');
  await page.waitForSelector('#house-map [data-pr-groups]');
  return { ctx, page };
}
async function shot(page, name) {
  if (!SHOTS) return;
  await page.addStyleTag({ content: '#na-bottom { display: none !important; }' });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
}
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const pageHeight = (page) => page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));

test.before(async () => {
  srv = await startServer();
  token = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  // Printers / workshops on all of some groups, part of others, none on the rest (as in the approved pictures).
  H.nour = await call('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01001112223' });
  H.amal = await call('/api/admin/houses', 'POST', { name: 'ورشة تطريز الأمل', whatsapp: '01005556667' });
  H.laser = await call('/api/admin/houses', 'POST', { name: 'ورشة ليزر المعادي', whatsapp: '01009998887' });
  const d = await call('/api/admin/houses');
  const of = (cat) => d.products.filter((p) => p.category === cat && !p.archived).map((p) => p.id);
  const add = (ids, houseId) => (ids.length ? call('/api/admin/product-printers', 'POST', { productIds: ids, add: { houseId } }) : null);
  await add(of('apparel'), H.nour.id);
  await add(of('laser'), H.laser.id);
  await add(of('textiles'), H.nour.id);
  await add(of('business').slice(0, 18), H.nour.id);
  await add(of('home').slice(0, 20), H.nour.id);
  await add(of('accessories').slice(0, 4), H.nour.id);
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('folded: those that need a printer first, then every group on one line with its counts (Arabic, computer)', { timeout: 180000 }, async () => {
  const want = await expected();
  assert.ok(want.list.length >= 100, `about 120 products (${want.list.length})`);
  assert.ok(want.need.length > 8, 'more than 8 need one');
  const { ctx, page } = await signIn();
  try {
    // The note under the bar; «من غير مطبعة أو ورشة (N)» chip.
    assert.strictEqual(await page.innerText('#house-map [data-pr-fold-note]'), 'بتدوّر أو تختار مجموعة؟ هتظهر المنتجات في قايمة واحدة.');
    assert.strictEqual(await page.innerText('#house-map [data-pr-none-only]'), `من غير مطبعة أو ورشة (${ar(want.need.length)})`);
    // «محتاجين…»: the first 8, in the list's order, then «اعرض الباقي (N)».
    assert.strictEqual(await page.innerText('#house-map .pr-need-h'), `⚠ محتاجين مطبعة أو ورشة (${ar(want.need.length)})`);
    const needRows = () => page.locator('#house-map [data-pr-need] [data-pr-row]').evaluateAll((rs) => rs.map((r) => r.dataset.prRow));
    assert.deepStrictEqual(await needRows(), want.need.slice(0, 8).map((p) => p.id));
    assert.strictEqual(await page.innerText('#house-map [data-pr-more]'), `اعرض الباقي (${ar(want.need.length - 8)})`);
    // Every group folded, with its name, «N منتج» and its state; no product drawn inside a closed group.
    assert.strictEqual(await page.innerText('#house-map .pr-groups-h'), `كل المنتجات حسب المجموعة (${ar(want.list.length)})`);
    const lines = await page.locator('#house-map [data-pr-grp]').evaluateAll((ds) => ds.map((g) => ({
      id: g.dataset.prGrp, open: g.open, name: g.querySelector('.pr-g-name').textContent, n: g.querySelector('.pr-g-n').textContent,
      st: g.querySelector('.pr-g-st').textContent, ok: g.querySelector('.pr-g-st').classList.contains('ok'), rows: g.querySelectorAll('[data-pr-row]').length,
    })));
    assert.deepStrictEqual(lines, want.groups.map((g) => ({
      id: g.id, open: false, name: g.name.ar, n: arProducts(g.products.length),
      st: g.without ? arWithout(g.without) : '✓ كلهم ليهم مطبعة أو ورشة', ok: !g.without, rows: 0,
    })));
    assert.ok(lines.some((l) => l.ok) && lines.some((l) => !l.ok), 'both kinds of line');
    // A group's line: at least 44 px tall, 16 px text.
    const sum = await page.locator('#house-map [data-pr-grp="apparel"] > summary').evaluate((s) => ({ h: s.getBoundingClientRect().height, f: getComputedStyle(s).fontSize }));
    assert.ok(sum.h >= 44 && sum.f === '16px', JSON.stringify(sum));
    await shot(page, 'fold-desk-ar-closed');

    // «اعرض الباقي»: all of them.
    await page.click('#house-map [data-pr-more]');
    assert.deepStrictEqual(await needRows(), want.need.map((p) => p.id));
    assert.strictEqual(await page.locator('#house-map [data-pr-more]').count(), 0);

    // Opening a group shows its rows (the same rows: ticks, chips, ＋).
    const A = '#house-map [data-pr-grp="accessories"]';
    const acc = want.groups.find((g) => g.id === 'accessories');
    await page.click(`${A} > summary`);
    await page.waitForSelector(`${A} [data-pr-row]`);
    assert.deepStrictEqual(await page.locator(`${A} [data-pr-row]`).evaluateAll((rs) => rs.map((r) => r.dataset.prRow)), acc.products.map((p) => p.id));
    assert.strictEqual(await page.locator(`${A} [data-pr-tick]`).count(), acc.products.length);
    assert.ok(await page.locator(`${A} [data-pr-chip]`).count() >= 4);
    // Adding a printer inside an open group: it stays open, in the same place on the screen, and its line turns green.
    const bare = acc.products.find((p) => !(want.d.printers[p.id] || []).length);
    await page.locator(`${A} [data-pr-add="${bare.id}"]`).scrollIntoViewIfNeeded();
    const topOf = () => page.locator(`${A} [data-pr-row="${bare.id}"]`).evaluate((r) => Math.round(r.getBoundingClientRect().top));
    await page.click(`${A} [data-pr-add="${bare.id}"]`);
    await page.waitForSelector(`${A} [data-pr-form]`);
    assert.strictEqual(await page.locator('#house-map [data-pr-form]').count(), 1, 'one form, in the group');
    await page.selectOption(`${A} [data-pr-house]`, H.amal.id);
    if (!(await page.locator(`${A} [data-pr-kind]:checked`).count())) await page.locator(`${A} [data-pr-kind]`).first().check();
    // (Where the row is on the screen just before «ضيف»: the product leaves «محتاجين…» above, which gets shorter.)
    await page.locator(`${A} [data-pr-save]`).scrollIntoViewIfNeeded();
    const before = await topOf();
    await page.click(`${A} [data-pr-save]`);
    await page.waitForSelector(`${A} [data-pr-chip="${bare.id}|${H.amal.id}"]`);
    assert.strictEqual(await page.locator(`${A}[open]`).count(), 1, 'still open');
    // (Unless the page got too short to stay there: the form closed near its end.)
    const atEnd = await page.evaluate(() => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1);
    assert.ok(Math.abs((await topOf()) - before) <= 2 || atEnd, `the same place on the screen (${before} → ${await topOf()})`);
    assert.strictEqual(await page.innerText(`${A} .pr-g-st`), '✓ كلهم ليهم مطبعة أو ورشة');
    assert.strictEqual(await page.locator(`#house-map [data-pr-need] [data-pr-row="${bare.id}"]`).count(), 0, 'out of «محتاجين…»');
    assert.strictEqual(await page.innerText('#house-map .pr-need-h'), `⚠ محتاجين مطبعة أو ورشة (${ar(want.need.length - 1)})`);

    // The same in the middle of a long open group («المنزل»), the product also leaving «محتاجين…» above: no jump.
    const home = want.groups.find((g) => g.id === 'home');
    const homeBares = home.products.filter((p) => !(want.d.printers[p.id] || []).length);
    const HM = '#house-map [data-pr-grp="home"]';
    await page.click(`${HM} > summary`);
    await page.click(`${HM} [data-pr-add="${homeBares[0].id}"]`);
    await page.selectOption(`${HM} [data-pr-house]`, H.amal.id);
    if (!(await page.locator(`${HM} [data-pr-kind]:checked`).count())) await page.locator(`${HM} [data-pr-kind]`).first().check();
    await page.locator(`${HM} [data-pr-save]`).scrollIntoViewIfNeeded();
    const homeTop = () => page.locator(`${HM} [data-pr-row="${homeBares[0].id}"]`).evaluate((r) => Math.round(r.getBoundingClientRect().top));
    const before2 = await homeTop();
    await page.click(`${HM} [data-pr-save]`);
    await page.waitForSelector(`${HM} [data-pr-chip="${homeBares[0].id}|${H.amal.id}"]`);
    assert.ok(Math.abs((await homeTop()) - before2) <= 2, `no jump (${before2} → ${await homeTop()})`);
    assert.strictEqual(await page.innerText(`${HM} .pr-g-st`), arWithout(home.without - 1));
    await page.click(`${HM} > summary`);

    // Ticking across folded groups, then «ضيف للكل».
    const homeBare = homeBares[1];
    const accOne = acc.products[0];
    await page.check(`${A} [data-pr-tick="${accOne.id}"]`);
    await page.click(`${A} > summary`);
    await page.waitForFunction((s) => !document.querySelector(s).open && !document.querySelector(`${s} [data-pr-row]`), A);
    await page.click('#house-map [data-pr-grp="home"] > summary');
    await page.check(`#house-map [data-pr-grp="home"] [data-pr-tick="${homeBare.id}"]`);
    assert.match(await page.innerText('#house-map [data-pr-bulk]'), /اخترت ٢ منتج/);
    await page.click('#house-map [data-pr-bulk-add]');
    await page.selectOption('#house-map [data-pr-form] [data-pr-house]', H.laser.id);
    await page.locator('#house-map [data-pr-form] [data-pr-kind]').first().check();
    await page.click('#house-map [data-pr-save]');
    await page.waitForSelector('#house-map [data-pr-bulk]', { state: 'detached' });
    const after = await call('/api/admin/houses');
    const laserOn = (id) => (after.printers[id] || []).some((x) => x.houseId === H.laser.id);
    // (A product not made with that kind of work is left out and said so: at least one of the two gets it.)
    assert.ok(laserOn(accOne.id) || laserOn(homeBare.id), 'added to the ticked products');
    assert.strictEqual(await page.locator('#house-map [data-pr-grp="home"][open]').count(), 1, '«المنزل» still open');
    assert.strictEqual(await page.locator(`${A}[open]`).count(), 0, '«إكسسوارات» still closed');

    // A search: the flat list, as before; cleared: folded again, as it was.
    await page.fill('#house-map [data-pr-q]', 'مج');
    await page.waitForSelector('#house-map [data-pr-groups]', { state: 'detached' });
    assert.strictEqual(await page.locator('#house-map [data-pr-need]').count(), 0);
    assert.strictEqual(await page.locator('#house-map [data-pr-fold-note]').count(), 0);
    assert.ok(await page.locator('#house-map .pr-list > [data-pr-row]').count() >= 1);
    await page.fill('#house-map [data-pr-q]', '');
    await page.waitForSelector('#house-map [data-pr-groups]');
    assert.strictEqual(await page.locator('#house-map [data-pr-grp="home"][open]').count(), 1);
    // A group chip: that group's flat list.
    await page.click('#house-map [data-pr-cat="apparel"]');
    assert.strictEqual(await page.locator('#house-map [data-pr-groups]').count(), 0);
    assert.strictEqual(await page.locator('#house-map .pr-list > [data-pr-row]').count(), want.groups.find((g) => g.id === 'apparel').products.length);
    await page.click('#house-map [data-pr-cat=""]');
    await page.waitForSelector('#house-map [data-pr-groups]');
    assert.strictEqual(await sideways(page), 0, 'nothing sideways');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('a phone (390 px): under 7,000 px with ~120 products, nothing sideways, lines easy to press', { timeout: 120000 }, async () => {
  const want = await expected();
  for (const width of [390, 360]) {
    const { ctx, page } = await signIn({ width });
    try {
      const h = await pageHeight(page);
      if (width === 390) assert.ok(h < 7000, `page ${h} px with ${want.list.length} products`);
      assert.strictEqual(await sideways(page), 0, `nothing sideways at ${width}`);
      const small = await page.locator('#house-map summary, #house-map [data-pr-more], #house-map [data-pr-add], #house-map [data-pr-tick]').evaluateAll((els) => els
        .filter((e) => e.offsetParent).map((e) => (e.matches('[data-pr-tick]') ? e.closest('.pr-c') : e).getBoundingClientRect()).filter((b) => b.height < 44).length);
      assert.strictEqual(small, 0, 'nothing to press under 44 px tall');
      // The state goes under the group's name, lined up with it (RTL: its right edge at the name's).
      const g = await page.locator('#house-map [data-pr-grp="home"] > summary').evaluate((s) => ({ name: s.querySelector('.pr-g-t').getBoundingClientRect(), st: s.querySelector('.pr-g-st').getBoundingClientRect() }));
      assert.ok(g.st.top >= g.name.bottom - 1 && Math.abs(g.st.right - g.name.right) <= 1, JSON.stringify(g));
      await page.click('#house-map [data-pr-grp="accessories"] > summary');
      await page.waitForSelector('#house-map [data-pr-grp="accessories"] [data-pr-row]');
      assert.strictEqual(await sideways(page), 0, 'an open group: nothing sideways');
      if (width === 390) await shot(page, 'fold-phone-ar');
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  }
});

test('English: the same words, and no «محتاجين…» when every product has one', { timeout: 120000 }, async () => {
  let want = await expected();
  const { ctx, page } = await signIn({ lang: 'en' });
  try {
    assert.strictEqual(await page.innerText('#house-map [data-pr-fold-note]'), 'Searching or picking a group? The products show in one list.');
    assert.strictEqual(await page.innerText('#house-map [data-pr-none-only]'), `Without a printer or workshop (${want.need.length})`);
    assert.strictEqual(await page.innerText('#house-map .pr-need-h'), `⚠ Need a printer or workshop (${want.need.length})`);
    assert.strictEqual(await page.innerText('#house-map [data-pr-more]'), `Show the rest (${want.need.length - 8})`);
    assert.strictEqual(await page.innerText('#house-map .pr-groups-h'), `All products by group (${want.list.length})`);
    const ap = want.groups.find((g) => g.id === 'apparel');
    assert.strictEqual(await page.innerText('#house-map [data-pr-grp="apparel"] .pr-g-n'), `${ap.products.length} products`);
    assert.strictEqual(await page.innerText('#house-map [data-pr-grp="apparel"] .pr-g-st'), '✓ all have a printer or workshop');
    const busy = want.groups.find((g) => g.without > 2);
    assert.strictEqual(await page.innerText(`#house-map [data-pr-grp="${busy.id}"] .pr-g-st`), `${busy.without} without a printer or workshop`);
    await page.click('#house-map [data-pr-grp="accessories"] > summary');
    await page.waitForSelector('#house-map [data-pr-grp="accessories"] [data-pr-row]');
    await shot(page, 'fold-desk-en');
    assert.strictEqual(await sideways(page), 0);

    // Every product set: no «محتاجين…» part and no «Without…» chip; every line green.
    await call('/api/admin/product-printers', 'POST', { productIds: want.need.map((p) => p.id), add: { houseId: H.nour.id } });
    want = await expected();
    const left = want.need.map((p) => p.id);
    if (left.length) await call('/api/admin/product-printers', 'POST', { productIds: left, add: { houseId: H.laser.id } });
    want = await expected();
    await page.reload();
    await page.waitForSelector('#tab-today:not([hidden]), #tab-houses:not([hidden])');
    await goTab(page, 'houses');
    await page.waitForSelector('#house-map [data-pr-groups]');
    if (!want.need.length) {
      assert.strictEqual(await page.locator('#house-map [data-pr-need]').count(), 0);
      assert.strictEqual(await page.locator('#house-map [data-pr-none-only]').count(), 0);
      assert.strictEqual(await page.locator('#house-map [data-pr-grp] .pr-g-st.warn').count(), 0);
    } else {
      assert.strictEqual(await page.innerText('#house-map .pr-need-h'), `⚠ Need a printer or workshop (${want.need.length})`);
    }
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
