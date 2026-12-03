'use strict';

/**
 * Production tools in the approved dashboard redesign (QA #67, stage 5): DTF film and Printing houses.
 *
 * DTF film: the empty state; rows with a tick; "N of M chosen" with choose all / none; the main button off with
 * nothing chosen; «شوف الفيلم PDF» downloads it to look at, with no number and nothing marked; the card beside the list
 * sends it to a DTF printer, and what was sent leaves the list (no printing in house, #240); the long explanation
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

    // No printing in house (#240): «شوف الفيلم PDF» downloads the film to look at, with no number; nothing is marked.
    assert.strictEqual(await page.innerText('#film-build-text'), 'شوف الفيلم PDF');
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.click('#film-build')]);
    assert.match(dl.suggestedFilename(), /^dtf-film-preview\.pdf$/);
    await page.waitForSelector('#film-msg:not([hidden])');
    assert.match(await page.innerText('#film-msg'), /^✓ نزل ملف الفيلم PDF عشان تشوفه \(.+ سم\)\. مفيش حاجة اتبعتت أو اتعلّمت\.$/);
    assert.strictEqual(await page.locator('#film-list .film-row .na-tag.green').count(), 0, 'not marked');
    assert.strictEqual(await page.innerText('#film-count'), '٣ من ٣ مختارة', 'still chosen');
    assert.strictEqual(await page.innerText('#film-build-text'), 'شوف الفيلم PDF');
    // The card beside the list sends it to a DTF printer: with none yet, it says where to add one.
    await page.waitForSelector('#film-send:not([hidden])');
    assert.strictEqual(await page.locator('#film-send-go').count(), 0, 'no printer: nothing to send to');
    await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة الفيلم', whatsapp: '01112223377' });
    await page.click('[data-tab="queue"]');
    await goTab(page, 'film');
    await page.waitForSelector('#film-send-go');
    assert.match(await page.innerText('#film-send'), /مطبعة الفيلم/);
    // Two of the three sent (WhatsApp: the link is opened, kept here); they leave the list, «عند المطابع والورش».
    await page.uncheck(`[data-film="${ids[2]}"]`);
    assert.strictEqual(await page.innerText('#film-count'), '٢ من ٣ مختارة');
    await page.evaluate(() => { window.open = (u) => { window.__opened = u; return null; }; });
    await page.click('#film-send-go');
    await page.waitForSelector('#film-sent:not([hidden]) .film-done');
    assert.match(await page.innerText('#film-sent'), /اتبعت فيلم .+ لـ مطبعة الفيلم، ٢ منتجات/);
    assert.match(await page.evaluate(() => window.__opened), /^https:\/\/wa\.me\/\d+\?text=/);
    await page.waitForFunction(() => document.querySelectorAll('#film-list .film-row').length === 1);
    assert.strictEqual(await page.locator(`[data-film="${ids[2]}"]`).count(), 1, 'the one not sent stays');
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
    // The main action, «ابعت الفيلم للمطبعة», is the full width, in its card under the list (one column on a phone).
    const b = await a.page.locator('#film-send-go').boundingBox();
    const card = await a.page.locator('#film-send').boundingBox();
    assert.ok(card.width > 320 && b.width > card.width - 50, `the main button is the card's full width (${b.width} of ${card.width})`);
    assert.ok(b.y > (await a.page.locator('#film-list').boundingBox()).y);
    await shot(a.page, 'film-m360-ar');
    clean(a.page);
  } finally {
    await a.ctx.close();
  }
  const e = await signIn('owner', { lang: 'en' });
  try {
    await goTab(e.page, 'film');
    await e.page.waitForSelector('#film-list .film-row');
    assert.match(await e.page.innerText('#film-lead'), /send to a DTF printer; we nest them on 56 cm film, and the printer prints it\. Nothing is printed or pressed at our place\./);
    assert.match(await e.page.innerText('#film-count'), /^\d of 1 chosen$/);
    assert.match(await e.page.innerText('#film-all'), /^Choose (all|none)$/);
    assert.match(await e.page.innerText('#film-how summary'), /How the film is made/);
    clean(e.page);
  } finally {
    await e.ctx.close();
  }
});

test('Printing houses: add behind its button, groups with exceptions, toasts with Undo, delete asked in the page', { timeout: 300000 }, async () => {
  // (The DTF film's printer goes first: this starts with none. Its account and jobs stay.)
  for (const h of (await asOwner('/api/admin/houses')).houses) await asOwner(`/api/admin/houses/${h.id}`, 'DELETE');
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

    // Who makes each product (#143, Management 1 Dec 2026): a row per product with its photo, a link to its page, its
    // printers / workshops each with the work it does; several products at once; none picked by itself at sending.
    // (Folded by group, #158: with no printer set yet, every product is in «محتاجين…» (the first 8 shown) and in its
    // group; the T-shirts are reached by opening «ملابس».)
    await page.waitForSelector('#house-map [data-pr-need] [data-pr-row="tshirt"]');
    assert.strictEqual(await page.locator('#house-map [data-pr-need] [data-pr-row]').count(), 8);
    assert.ok(await page.locator('#house-map [data-pr-grp]').count() > 5, 'a line per group');
    const G = '#house-map [data-pr-grp="apparel"]';
    await page.click(`${G} > summary`);
    await page.waitForSelector(`${G} [data-pr-row="tshirt"]`);
    assert.strictEqual(await page.locator(`${G} [data-pr-row]`).count(), APPAREL.length, 'a row per product of the group');
    assert.ok(await page.locator(`${G} [data-pr-row="tshirt"] .pr-pic img`).count(), 'the product\'s photo beside its name');
    assert.strictEqual(await page.getAttribute(`${G} [data-pr-row="tshirt"] [data-pr-site]`, 'href'), '/product?id=tshirt');
    assert.match(await page.innerText(`${G} [data-pr-row="tshirt"]`), /مفيش مطبعة ولا ورشة/);
    // One product: Nour for DTF.
    await page.click(`${G} [data-pr-add="tshirt"]`);
    await page.waitForSelector('#house-map [data-pr-form]');
    assert.strictEqual(await page.locator('#house-map [data-pr-form]').count(), 1, 'the form only where it was asked for');
    await page.selectOption('#house-map [data-pr-house]', nour.id);
    await page.check('#house-map [data-pr-kind][value="dtf"]');
    await page.click('#house-map [data-pr-save]');
    await page.waitForSelector(`${G} [data-pr-chip="tshirt|${nour.id}"]`);
    assert.strictEqual(await page.locator('#house-map [data-pr-need] [data-pr-row="tshirt"]').count(), 0, 'out of «محتاجين…»');
    assert.deepStrictEqual((await asOwner('/api/admin/houses')).printers.tshirt, [{ houseId: nour.id, kinds: ['dtf'] }]);
    assert.match(await page.locator(`[data-house="${nour.id}"] [data-house-uses]`).innerText(), /بتطبع منتج واحد|بتطبع ١ منتج/);
    // Several at once: Amal added to the hoodie and the cap, then taken off the cap.
    for (const id of ['hoodie', 'cap']) await page.check(`${G} [data-pr-tick="${id}"]`);
    await page.waitForSelector('#house-map [data-pr-bulk]');
    assert.match(await page.innerText('#house-map [data-pr-bulk]'), /اخترت ٢ منتج/);
    await page.click('#house-map [data-pr-bulk-add]');
    await page.selectOption('#house-map [data-pr-form] [data-pr-house]', amal.id);
    await page.check('#house-map [data-pr-form] [data-pr-kind][value="dtf"]');
    await page.click('#house-map [data-pr-save]');
    await page.waitForSelector(`${G} [data-pr-chip="hoodie|${amal.id}"]`);
    await page.waitForSelector(`${G} [data-pr-chip="cap|${amal.id}"]`);
    let d = await asOwner('/api/admin/houses');
    assert.deepStrictEqual([d.printers.hoodie, d.printers.cap], [[{ houseId: amal.id, kinds: ['dtf'] }], [{ houseId: amal.id, kinds: ['dtf'] }]]);
    await page.click(`${G} [data-pr-drop="cap|${amal.id}"]`);
    await page.waitForSelector(`${G} [data-pr-chip="cap|${amal.id}"]`, { state: 'detached' });
    assert.strictEqual((await asOwner('/api/admin/houses')).printers.cap, undefined);
    // «من غير مطبعة أو ورشة»: only the products with none, in one flat list.
    assert.match(await page.innerText('#house-map [data-pr-none-only]'), /^من غير مطبعة أو ورشة \([٠-٩]+\)$/);
    await page.click('#house-map [data-pr-none-only]');
    assert.strictEqual(await page.locator('#house-map [data-pr-grp]').count(), 0, 'not folded');
    assert.strictEqual(await page.locator('#house-map [data-pr-row="tshirt"]').count(), 0);
    assert.ok(await page.locator('#house-map [data-pr-row="cap"]').count());
    await page.click('#house-map [data-pr-none-only]');
    assert.strictEqual(await page.locator(`${G}[open]`).count(), 1, '«ملابس» still open');
    await shot(page, 'houses-desk-ar');
    // The name opens the product's page in «المنتجات».
    await page.click(`${G} [data-pr-row="tshirt"] .pr-n [data-pr-open]`);
    await page.waitForSelector('#pm-ehead');
    await goTab(page, 'houses');

    // A job's send form: the T-shirt's printers that do DTF, side by side; none picked until the team picks one.
    const item = await dtfItem('سارة محمود');
    await page.click('[data-tab="queue"]');
    await page.waitForSelector(`[data-job-row="${item}"] [data-send-toggle]`);
    await page.click(`[data-job-row="${item}"] [data-send-toggle]`);
    await page.waitForSelector(`#na-panel [data-send-card="${nour.id}"]`);
    assert.strictEqual(await page.locator('#na-panel [data-send-card]').count(), 1, 'only the T-shirt\'s own printer for DTF');
    assert.strictEqual(await page.locator(`#na-panel [data-send-house="${item}"]:checked`).count(), 0, 'none picked by itself');
    assert.strictEqual(await page.isDisabled(`#na-panel [data-send-go="${item}"]`), true);
    await page.click(`#na-panel [data-send-card="${nour.id}"]`);
    await page.waitForFunction((id) => document.querySelector(`#na-panel [data-send-house="${id}"]:checked`), item);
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
    assert.match(ask, /مربوط.* بيها .*الحذف مالوش رجوع\./, 'it names the products it makes');
    await shot(page, 'houses-delete-desk-ar');
    await page.click('dialog.ask-form[open] [data-cc-ask="no"]');
    assert.strictEqual(await page.locator('#house-list .house-row').count(), 2, 'kept');
    await page.click(`[data-house-del="${nour.id}"]`);
    await page.click('dialog.ask-form[open] [data-cc-ask="ok"]');
    await page.waitForFunction(() => document.querySelectorAll('#house-list .house-row').length === 1);
    assert.match(await toastText(page), /مطبعة النور.* اتحذفت\./);
    d = await asOwner('/api/admin/houses');
    assert.ok(!Object.values(d.printers).some((l) => l.some((x) => x.houseId === nour.id)), 'out of every product\'s list');
    assert.deepStrictEqual(d.printers.hoodie, [{ houseId: amal.id, kinds: ['dtf'] }], 'the others stay');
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
    // (Operations sets who makes a product too: #143.)
    await o.page.waitForSelector('#house-map [data-pr-add="mug"]');
    await o.page.click('#house-map [data-pr-add="mug"]');
    await o.page.selectOption('#house-map [data-pr-form] [data-pr-house]', amal.id);
    await o.page.click('#house-map [data-pr-save]');
    // (Set: out of «محتاجين…», in its group «المنزل» with the chip. #158.)
    await o.page.waitForSelector('#house-map [data-pr-need] [data-pr-row="mug"]', { state: 'detached' });
    await o.page.click('#house-map [data-pr-grp="home"] > summary');
    await o.page.waitForSelector(`#house-map [data-pr-grp="home"] [data-pr-chip="mug|${amal.id}"]`);
    assert.strictEqual((await asOwner('/api/admin/houses')).printers.mug[0].houseId, amal.id);
    clean(o.page);
  } finally {
    await o.ctx.close();
  }

  const p = await signIn('owner', { width: 360 });
  try {
    await goTab(p.page, 'houses');
    await p.page.waitForSelector('#house-list .house-row');
    await p.page.waitForSelector('#house-map [data-pr-row="tshirt"]');
    await phoneFit(p.page, '#tab-houses button, #tab-houses select');
    // On a phone each product's printers go under its name, the full width.
    const r = await p.page.locator('#house-map [data-pr-row="tshirt"]').evaluate((row) => ({ name: row.querySelector('.pr-n').getBoundingClientRect(), list: row.querySelector('.pr-l').getBoundingClientRect() }));
    assert.ok(r.list.top >= r.name.bottom - 1 && r.list.width > 280, JSON.stringify(r));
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
    assert.match(await e.page.innerText('#tab-houses .tl-lead'), /The printers & workshops we send work to, and who makes each product\./);
    assert.match(await e.page.locator('#house-list .house-row').first().innerText(), /Sent by WhatsApp/);
    await e.page.waitForSelector('#house-map [data-pr-row="sweatshirt"]');
    assert.match(await e.page.innerText('#house-map-n'), /^\d+ products, \d+ of them without a printer or workshop$/);
    assert.match(await e.page.innerText('#house-map [data-pr-row="sweatshirt"]'), /No printer or workshop: this product's jobs can't be sent/);
    await shot(e.page, 'houses-desk-en');
    clean(e.page);
  } finally {
    await e.ctx.close();
  }
});
