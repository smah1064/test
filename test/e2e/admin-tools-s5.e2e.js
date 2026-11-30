'use strict';

/**
 * Production tools in the approved dashboard redesign (QA #67, stage 5): DTF film and Printing houses.
 *
 * DTF film: the empty state; rows with a tick; "N of M chosen" with choose all / none; the main button off with
 * nothing chosen; building the film downloads it, says so above the list and marks the rows; the long explanation
 * folded under the list.
 *
 * Printing houses: the houses first, the form behind «إضافة مطبعة»; refusals said in the form; "who prints each
 * product" by group with single products set apart under «استثناءات»; every change answers with a toast and «تراجع»;
 * deleting asks in the page, naming the house and how many products lose it; the job's send form picks the group's
 * house by itself; what Management and Operations read about email; a phone at 360 px; English once.
 *
 * Run:  node --test test/e2e/admin-tools-s5.e2e.js      (pictures: TOOLS_SHOTS=<folder>)
 */
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { PRODUCTS } = require('../../src/products');

const SHOTS = process.env.TOOLS_SHOTS || '';
let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
const OMAR = { username: 'omar', name: 'Omar عمر', roles: ['operations'], password: 'omar-long-password' };
const APPAREL = PRODUCTS.filter((p) => p.category === 'apparel' && p.status !== 'removed').map((p) => p.id);

/** A T-shirt ordered, its one item moved to DTF (as the dashboard's "printing method" does). */
async function dtfItem(name) {
  const r = await (await post('/api/designs', { productId: 'tshirt', color: 'black', size: 'M', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of r.files) {
    const body = f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(3600, 4800) : await png(60, 72);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const order = await o.json();
  await asOwner(`/api/admin/items/${order.items[0].id}`, 'PATCH', { process: 'dtf' });
  return order.items[0].id;
}

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const r = await asOwner('/api/admin/staff', 'POST', { name: OMAR.name, username: OMAR.username, roles: OMAR.roles });
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  assert.strictEqual((await post('/api/admin/setup', { token, password: OMAR.password })).status, 200);
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(who, { lang = 'ar', width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, acceptDownloads: true, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (The browser's own confirm / prompt boxes: none on these screens. Counted, and dismissed so nothing hangs.)
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', OMAR.username);
  await page.fill('#password', who === 'owner' ? 'secret' : OMAR.password);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); };
const clean = (page) => { assert.deepStrictEqual(page.errors, [], 'no page errors'); assert.deepStrictEqual(page.boxes, [], 'no browser confirm / prompt boxes'); };
const toastText = (page) => page.locator('#toast-root .toast').last().innerText();
/** No sideways scroll, and nothing to press under 44 px (a phone). */
async function phoneFit(page, sel) {
  const r = await page.evaluate((s) => {
    const doc = document.documentElement;
    const small = [...document.querySelectorAll(s)].filter((e) => e.offsetParent && !e.disabled).map((e) => { const b = e.getBoundingClientRect(); return { what: (e.id || e.className || e.tagName).toString().slice(0, 40), w: Math.round(b.width), h: Math.round(b.height) }; }).filter((b) => b.h < 44 || b.w < 44);
    return { wide: doc.scrollWidth - doc.clientWidth, small };
  }, sel);
  assert.ok(r.wide <= 1, `no sideways scroll (${r.wide} px)`);
  assert.deepStrictEqual(r.small, [], 'nothing to press under 44 px');
}

test('DTF film: empty, then tick rows, choose all and none, build the film', { timeout: 240000 }, async () => {
  const { ctx, page } = await signIn('owner');
  try {
    await goTab(page, 'film');
    await page.waitForSelector('#film-empty .na-empty');
    assert.match(await page.innerText('#film-empty'), /مفيش قطع DTF مستنية/);
    assert.match(await page.innerText('#film-empty'), /أي قطعة طريقة طباعتها DTF بتظهر هنا لوحدها/);
    assert.strictEqual(await page.isVisible('#film-sec'), false, 'no heading over an empty list');
    assert.strictEqual(await page.isDisabled('#film-build'), true);
    assert.match(await page.innerText('#film-lead'), /على فيلم عرضه ٥٦ سم/);
    // The long explanation is folded, with today's text inside.
    assert.strictEqual(await page.evaluate(() => document.getElementById('film-how').open), false);
    await page.click('#film-how summary');
    assert.match(await page.innerText('#film-how p'), /DTF/);
    await shot(page, 'film-empty-desk-ar');

    const ids = [];
    for (const n of ['منى علي', 'يوسف إبراهيم', 'Noha Samir']) ids.push(await dtfItem(n));
    await page.click('[data-tab="queue"]');
    await goTab(page, 'film');
    await page.waitForSelector('#film-list .film-row');
    assert.strictEqual(await page.locator('#film-list .film-row').count(), 3);
    // New items start ticked.
    assert.strictEqual(await page.innerText('#film-count'), '٣ من ٣ مختارة');
    assert.strictEqual(await page.innerText('#film-all'), 'شيل الاختيار');
    assert.strictEqual(await page.isDisabled('#film-build'), false);
    await page.click('#film-all');
    assert.strictEqual(await page.innerText('#film-count'), '٠ من ٣ مختارة');
    assert.strictEqual(await page.innerText('#film-all'), 'اختار الكل');
    assert.strictEqual(await page.isDisabled('#film-build'), true, 'nothing chosen: nothing to build');
    await page.check(`[data-film="${ids[0]}"]`);
    assert.strictEqual(await page.innerText('#film-count'), '١ من ٣ مختارة');
    assert.strictEqual(await page.isDisabled('#film-build'), false);
    // An unticked row stays unticked across the page's own refresh.
    await page.click('[data-tab="queue"]');
    await goTab(page, 'film');
    await page.waitForSelector('#film-list .film-row');
    assert.strictEqual(await page.innerText('#film-count'), '١ من ٣ مختارة');
    await page.click('#film-all');
    assert.strictEqual(await page.innerText('#film-count'), '٣ من ٣ مختارة');
    await shot(page, 'film-desk-ar');

    // Build: the file downloads, the line above the list says so, the rows are marked.
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.click('#film-build')]);
    assert.match(dl.suggestedFilename(), /^dtf-film-.+\.pdf$/);
    await page.waitForSelector('#film-msg:not([hidden])');
    assert.match(await page.innerText('#film-msg'), /^✓ الفيلم .+: بطول .+ سم\. تم التحميل\.$/);
    await page.waitForSelector('#film-list .film-row .na-tag.green');
    assert.strictEqual(await page.locator('#film-list .film-row .na-tag.green').count(), 3);
    assert.match(await page.locator('#film-list .film-row .na-tag.green').first().innerText(), /^على الفيلم /);
    assert.strictEqual(await page.innerText('#film-count'), '٠ من ٣ مختارة', 'what is on a film is not ticked again by itself');
    assert.strictEqual(await page.innerText('#film-build-text'), 'إنشاء ملف الفيلم PDF');
    await shot(page, 'film-built-desk-ar');
    clean(page);
  } finally {
    await ctx.close();
  }
});

test('DTF film on a phone and in English', { timeout: 120000 }, async () => {
  const a = await signIn('owner', { width: 360 });
  try {
    await goTab(a.page, 'film');
    await a.page.waitForSelector('#film-list .film-row');
    await phoneFit(a.page, '#tab-film button, #tab-film .film-row, #tab-film summary');
    // The main action is the full width, above the list.
    const b = await a.page.locator('#film-build').boundingBox();
    assert.ok(b.width > 300, `the main button is full width (${b.width})`);
    assert.ok(b.y < (await a.page.locator('#film-list').boundingBox()).y);
    await shot(a.page, 'film-m360-ar');
    clean(a.page);
  } finally {
    await a.ctx.close();
  }
  const e = await signIn('owner', { lang: 'en' });
  try {
    await goTab(e.page, 'film');
    await e.page.waitForSelector('#film-list .film-row');
    assert.match(await e.page.innerText('#film-lead'), /nested on 56 cm film/);
    assert.match(await e.page.innerText('#film-count'), /^\d of 3 chosen$/);
    assert.match(await e.page.innerText('#film-all'), /^Choose (all|none)$/);
    assert.match(await e.page.innerText('#film-how summary'), /How the film is made/);
    clean(e.page);
  } finally {
    await e.ctx.close();
  }
});

test('Printing houses: add behind its button, groups with exceptions, toasts with Undo, delete asked in the page', { timeout: 300000 }, async () => {
  const { ctx, page } = await signIn('owner');
  try {
    await goTab(page, 'houses');
    await page.waitForSelector('#house-list .na-empty');
    assert.match(await page.innerText('#house-list'), /مفيش مطابع أو ورش لسه/);
    assert.match(await page.innerText('#house-list'), /ضيف أول واحدة من زرار «إضافة مطبعة أو ورشة»/);
    assert.strictEqual(await page.isVisible('#house-form'), false, 'the form waits behind its button');
    // Email is not set up on the test server: Management reads what to do, and the setting names as a small line.
    assert.match(await page.innerText('#houses-email-off'), /فالشغل بيتبعت بواتساب بس دلوقتي\. عشان يشتغل: اطلب من اللي ظبط الاستضافة/);
    assert.match(await page.innerText('#houses-email-off small'), /BREVO_API_KEY/);
    await shot(page, 'houses-empty-desk-ar');

    // The form: opened by the button, refusals said inside it.
    await page.click('#house-add');
    assert.strictEqual(await page.isVisible('#house-form'), true);
    assert.strictEqual(await page.isVisible('#house-add'), false);
    assert.match(await page.innerText('#house-form'), /ملاحظات\s*الفريق بس اللي بيشوفها/);
    await page.click('#house-save');
    assert.strictEqual(await page.innerText('#house-msg'), 'اكتب اسم المطبعة أو الورشة الأول.');
    await page.fill('#house-name', 'مطبعة النور');
    await page.fill('#house-wa', '0225551234');
    await page.click('#house-save');
    assert.match(await page.innerText('#house-msg'), /أرضي|موبايل/);
    await shot(page, 'houses-add-desk-ar');
    await page.fill('#house-wa', '01001112223');
    await page.fill('#house-notes', 'تيشيرتات DTF، تسليم خلال يومين');
    await page.click('#house-save');
    await page.waitForSelector('#house-list .house-row');
    assert.match(await toastText(page), /مطبعة النور.*: اتحفظت\./);
    assert.strictEqual(await page.isVisible('#house-form'), false);
    assert.strictEqual(await page.isVisible('#house-add'), true);
    const first = page.locator('#house-list .house-row').first();
    assert.match(await first.innerText(), /الإرسال: واتساب/);
    assert.match(await first.innerText(), /مفيش منتجات عليها/);
    assert.match(await first.innerText(), /\+201001112223/);
    // «إلغاء» closes the form without saving.
    await page.click('#house-add');
    await page.fill('#house-name', 'x');
    await page.click('#house-cancel');
    assert.strictEqual(await page.isVisible('#house-form'), false);
    assert.strictEqual(await page.locator('#house-list .house-row').count(), 1);

    const amal = await asOwner('/api/admin/houses', 'POST', { name: 'ورشة تطريز الأمل', whatsapp: '01005556667' });
    const nour = (await asOwner('/api/admin/houses')).houses.find((h) => h.name === 'مطبعة النور');
    await page.click('[data-tab="queue"]');
    await goTab(page, 'houses');
    await page.waitForSelector(`#house-list [data-house="${amal.id}"]`);

    // Who prints each group: one row and one choice per group.
    const groups = await page.locator('#house-map [data-house-group]').count();
    assert.ok(groups >= 8 && groups <= 11, `a row per group, not per product (${groups})`);
    assert.strictEqual(await page.locator('#house-map [data-map-product]').count(), 0, 'no product boxes until a group is opened');
    assert.match(await page.innerText('#house-map-n'), /^٠ من \S+ منتج ليهم مطبعة أو ورشة$/);
    const apparel = page.locator('[data-house-group="apparel"]');
    assert.match(await apparel.innerText(), /لسه من غير مطبعة أو ورشة/);

    await page.selectOption('[data-map-group="apparel"]', nour.id);
    await page.waitForFunction(() => /بقوا عند/.test((document.querySelector('#toast-root .toast:last-child') || {}).innerText || ''));
    const n = APPAREL.length;
    assert.match(await toastText(page), new RegExp(`^«ملابس»: ${n.toLocaleString('ar-EG')} منتج بقوا عند .*مطبعة النور.*\\.`));
    assert.strictEqual(await page.locator('#toast-root .toast:last-child .toast-action').innerText(), 'تراجع');
    assert.match(await page.locator(`[data-house="${nour.id}"] [data-house-uses]`).innerText(), new RegExp(`بتطبع ${n.toLocaleString('ar-EG')} منتج`));
    assert.doesNotMatch(await apparel.innerText(), /لسه من غير مطبعة أو ورشة/);
    assert.deepStrictEqual((await asOwner('/api/admin/houses')).groupHouses, { apparel: nour.id });

    // Exceptions: each product says "same as the group" until it is changed.
    await page.click('[data-house-open="apparel"]');
    await page.waitForSelector('[data-house-in="apparel"]');
    assert.match(await page.innerText('[data-house-in="apparel"] > p'), /كل منتجات «ملابس» عند .*مطبعة النور.*، إلا اللي تغيّره هنا\./);
    assert.strictEqual(await page.locator('[data-house-in="apparel"] [data-map-product]').count(), n);
    assert.match(await page.locator('[data-map-product="cap"] option:checked').innerText(), /^زي المجموعة: .*مطبعة النور/);
    await page.selectOption('[data-map-product="cap"]', amal.id);
    await page.waitForFunction(() => /استثناء/.test((document.querySelector('#toast-root .toast:last-child') || {}).innerText || ''));
    assert.match(await toastText(page), /: .*ورشة تطريز الأمل.* \(استثناء\)\./);
    assert.strictEqual(await page.locator('.tl-map-p.exc').count(), 1);
    assert.strictEqual(await apparel.locator('[data-house-exc]').innerText(), 'استثناء واحد');
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.dataset.mapProduct), 'cap', 'the keyboard stays on the box just changed');
    // A second product to no house at all.
    await page.selectOption('[data-map-product="hoodie"]', 'none');
    await page.waitForFunction(() => /من غير مطبعة أو ورشة \(استثناء\)/.test((document.querySelector('#toast-root .toast:last-child') || {}).innerText || ''));
    assert.strictEqual(await apparel.locator('[data-house-exc]').innerText(), 'استثناءين');
    assert.deepStrictEqual((await asOwner('/api/admin/houses')).productHouses, { cap: amal.id, hoodie: 'none' });
    await shot(page, 'houses-exceptions-desk-ar');
    // «تراجع» on the toast puts the last change back.
    await page.click('#toast-root .toast:last-child .toast-action');
    await page.waitForFunction(() => (document.querySelector('[data-house-group="apparel"] [data-house-exc]') || {}).innerText === 'استثناء واحد');
    assert.deepStrictEqual((await asOwner('/api/admin/houses')).productHouses, { cap: amal.id });
    // Back to "same as the group" by hand.
    await page.selectOption('[data-map-product="cap"]', amal.id);
    await page.selectOption('[data-map-product="sweatshirt"]', amal.id);
    await page.waitForFunction(() => (document.querySelector('[data-house-group="apparel"] [data-house-exc]') || {}).innerText === 'استثناءين');
    await page.selectOption('[data-map-product="sweatshirt"]', '');
    await page.waitForFunction(() => /رجع زي مجموعته/.test((document.querySelector('#toast-root .toast:last-child') || {}).innerText || ''));

    // The group moved to the exception's own house: that product follows its group again; Undo brings both back.
    await page.selectOption('[data-map-group="apparel"]', amal.id);
    await page.waitForFunction(() => !document.querySelector('[data-house-group="apparel"] [data-house-exc]'));
    let d = await asOwner('/api/admin/houses');
    assert.deepStrictEqual([d.groupHouses, d.productHouses], [{ apparel: amal.id }, {}]);
    await page.click('#toast-root .toast:last-child .toast-action');
    await page.waitForFunction(() => (document.querySelector('[data-house-group="apparel"] [data-house-exc]') || {}).innerText === 'استثناء واحد');
    d = await asOwner('/api/admin/houses');
    assert.deepStrictEqual([d.groupHouses, d.productHouses], [{ apparel: nour.id }, { cap: amal.id }], 'exactly as before');
    assert.match(await page.innerText('#house-map-n'), new RegExp(`^${n.toLocaleString('ar-EG')} من `));
    await shot(page, 'houses-desk-ar');

    // A job's send form picks the house by itself: the group's, or the product's own.
    const item = await dtfItem('سارة محمود');
    await page.click('[data-tab="queue"]');
    await page.waitForSelector(`[data-job-row="${item}"] [data-send-toggle]`);
    await page.click(`[data-job-row="${item}"] [data-send-toggle]`);
    await page.waitForSelector(`#na-panel [data-send-house="${item}"]`);
    assert.strictEqual(await page.locator(`#na-panel [data-send-house="${item}"]`).inputValue(), nour.id, 'the T-shirt goes to its group\'s house, not to the first house in the list');
    await page.click('#na-panel [data-panel-close]');

    // Editing a house: the same form, filled.
    await goTab(page, 'houses');
    await page.click(`[data-house-edit="${nour.id}"]`);
    assert.strictEqual(await page.inputValue('#house-name'), 'مطبعة النور');
    assert.strictEqual(await page.innerText('#house-form-title'), 'تعديل المطبعة أو الورشة');
    await page.click('#house-cancel');

    // Deleting asks in the page, naming the house and how many products lose it.
    await page.click(`[data-house-del="${nour.id}"]`);
    await page.waitForSelector('dialog.ask-form[open]');
    const ask = await page.innerText('dialog.ask-form[open]');
    assert.match(ask, /حذف .*مطبعة النور.*؟/);
    assert.match(ask, new RegExp(`${(n - 1).toLocaleString('ar-EG')} منتج مربوطين بيها هيبقوا من غير مطبعة أو ورشة، وهتحتاج تختار لهم مطبعة أو ورشة تانية\\. الحذف مالوش رجوع\\.`));
    await shot(page, 'houses-delete-desk-ar');
    await page.click('dialog.ask-form[open] [data-cc-ask="no"]');
    assert.strictEqual(await page.locator('#house-list .house-row').count(), 2, 'kept');
    await page.click(`[data-house-del="${nour.id}"]`);
    await page.click('dialog.ask-form[open] [data-cc-ask="ok"]');
    await page.waitForFunction(() => document.querySelectorAll('#house-list .house-row').length === 1);
    assert.match(await toastText(page), /مطبعة النور.* اتحذفت\./);
    d = await asOwner('/api/admin/houses');
    assert.deepStrictEqual([d.groupHouses, d.productHouses], [{}, { cap: amal.id }]);
    assert.match(await page.locator('[data-house-group="apparel"]').innerText(), /استثناء واحد/);
    clean(page);
  } finally {
    await ctx.close();
  }
});

test('Printing houses: Operations changes them and reads its own line about email; a phone; English', { timeout: 240000 }, async () => {
  const amal = (await asOwner('/api/admin/houses')).houses[0];
  const o = await signIn('operations');
  try {
    await goTab(o.page, 'houses');
    await o.page.waitForSelector('#house-list .house-row');
    assert.strictEqual(await o.page.isVisible('#house-add'), true, 'Operations may add a house');
    assert.strictEqual(await o.page.isVisible('#house-form'), false);
    assert.match(await o.page.innerText('#houses-email-off'), /الإدارة تقدر تظبطه\./);
    assert.doesNotMatch(await o.page.innerText('#houses-email-off'), /BREVO|Hostinger/);
    await o.page.selectOption('[data-map-group="stationery"]', amal.id);
    await o.page.waitForFunction(() => /بقوا عند|بقى عند/.test((document.querySelector('#toast-root .toast:last-child') || {}).innerText || ''));
    assert.strictEqual((await asOwner('/api/admin/houses')).groupHouses.stationery, amal.id);
    clean(o.page);
  } finally {
    await o.ctx.close();
  }

  const p = await signIn('owner', { width: 360 });
  try {
    await goTab(p.page, 'houses');
    await p.page.waitForSelector('#house-list .house-row');
    await p.page.click('[data-house-open="apparel"]');
    await p.page.waitForSelector('[data-house-in="apparel"]');
    await phoneFit(p.page, '#tab-houses button, #tab-houses select');
    // One product under the other, each box the full width.
    const boxes = await p.page.locator('[data-house-in="apparel"] .tl-map-p').evaluateAll((els) => els.slice(0, 2).map((e) => e.getBoundingClientRect()).map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width) })));
    assert.strictEqual(boxes[0].x, boxes[1].x);
    assert.ok(boxes[1].y > boxes[0].y && boxes[0].w > 280);
    await shot(p.page, 'houses-exceptions-m360-ar');
    await p.page.click('#house-add');
    await phoneFit(p.page, '#house-form input, #house-form select, #house-form button');
    await shot(p.page, 'houses-add-m360-ar');
    clean(p.page);
  } finally {
    await p.ctx.close();
  }

  const e = await signIn('owner', { lang: 'en' });
  try {
    await goTab(e.page, 'houses');
    await e.page.waitForSelector('#house-list .house-row');
    assert.match(await e.page.innerText('#tab-houses .tl-lead'), /The printers & workshops we send work to, and who prints each group of products\./);
    assert.match(await e.page.locator('#house-list .house-row').first().innerText(), /Sent by WhatsApp/);
    assert.match(await e.page.locator('[data-house-group="apparel"]').innerText(), /Apparel\s*1 exception\s*\d+ products · no printer or workshop yet/);
    assert.match(await e.page.innerText('#house-map-n'), /^\d+ of \d+ products have a printer or workshop$/);
    await e.page.click('[data-house-open="apparel"]');
    assert.match(await e.page.innerText('[data-house-in="apparel"] > p'), /This group has no printer or workshop yet\. You can set one for a single product here\./);
    assert.match(await e.page.locator('[data-map-product="tshirt"] option:checked').innerText(), /^Same as the group: not set$/);
    await shot(e.page, 'houses-desk-en');
    clean(e.page);
  } finally {
    await e.ctx.close();
  }
});
