'use strict';

// Products in the dashboard's new layout (the owner's approved redesign, QA #67 stage 4), on a real server with a
// Catalogue team member («كريم», made through the Team API), costs on every product but six, a paused, a stopped and
// a low-stock product, a new product made from the cap (no picture of its own), a tumbler made from measurements
// (dimensions still to check) and two of كريم's changes waiting for Management:
// - The list: one toolbar (search, the state as one select, «+ منتج جديد»), categories as chips with counts, 50 rows
//   at a time with «ظاهر ٥٠ من … منتج» and «اعرض ٥٠ كمان», a row of one line (price column, state tag, «تعديل», the
//   pause / show button and "⋯" holding «شوفه على الموقع», «منتج جديد من ده», «وقف البيع»), every other row shaded,
//   the «محتاجة نظرة:» chips and their amber tags, the waiting line and its blue tag, «تراجع» after a pause and a stop.
// - The edit page: six groups as chips with one group on screen at a time; links to a section open its group; the
//   Save bar stays in view while its section is not saved and its chip carries a dot; the code line; leaving, deleting
//   a photo, "undo all" and the pack-price warning are asked in the page.
// - Catalogue's own view: «ابعت للإدارة», «لسه ما اتبعتش», the state lines, locked prices, no costs.
// Management and Catalogue in Arabic and English on a computer (1366 px) and in Arabic on a 360 px phone: no browser
// boxes, no page errors, no sideways scroll, nothing to tap under 44 px on the phone. PM_SHOTS=<dir> saves screenshots.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.PM_SHOTS || '';
let srv;
let browser;
let ownerToken;
let karimToken;
const N = {}; // the numbers the screens should show (read from the server)
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const product = async (id) => (await asOwner('/api/admin/catalog')).products.find((p) => p.id === id);

const KARIM = { username: 'karim', name: 'Karim كريم', roles: ['catalogue'] };
const PASSWORD = 'karim-long-password';
// (Left without costs: four of the shop's products and the two new ones.)
const NO_COSTS = ['mug', 'cushion', 'poster', 'bottle'];
const ar = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
/** Text without the direction marks numbers and money carry (RLM, LRM, isolates), spaces as one. */
const plain = (s) => String(s == null ? '' : s).replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const m = await asOwner('/api/admin/staff', 'POST', KARIM);
  const setup = await post('/api/admin/setup', { token: new URL(m.setupLink, srv.base).searchParams.get('setup'), password: PASSWORD });
  assert.strictEqual(setup.status, 200, await setup.clone().text());
  karimToken = (await (await post('/api/admin/login', { username: KARIM.username, password: PASSWORD })).json()).token;
  assert.ok(karimToken);
  const first = await asOwner('/api/admin/catalog');
  // Costs on every product but four (plus the two made below).
  for (const p of first.products) if (!NO_COSTS.includes(p.id)) await asOwner(`/api/admin/pricing/${p.id}`, 'PUT', { costs: { blank: 1 } });
  // A new product from the cap (it shows the cap's picture: none of its own), and a tumbler from measurements.
  await asOwner('/api/admin/catalog', 'POST', { id: 'kids-cap', template: 'cap', name: { en: 'Kids cap', ar: 'كاب أطفال' } });
  await asOwner('/api/admin/photo-products/from-measurements', 'POST', {
    kind: 'tumbler', handle: null, material: 'metal', typed: { heightMm: 170, topDiaMm: 90, bottomDiaMm: 70, printTopMm: 10, printHeightMm: 120 },
    id: 'steel-tumbler', name: { en: 'Steel tumbler', ar: 'تمبلر استانلس' }, price: 500,
  });
  // Paused for the season, stopped, and three left in stock.
  await asOwner('/api/admin/catalog/sweatshirt', 'PUT', { status: 'hidden', hiddenReason: 'season', hiddenNote: 'راجع في الشتا' });
  await asOwner('/api/admin/catalog/polo', 'PUT', { status: 'removed', hiddenNote: '' });
  await asOwner('/api/admin/catalog/tote', 'PUT', { stock: 3 });
  // كريم's two changes: they wait for Management.
  for (const [id, body] of [['kidstee', { status: 'hidden', hiddenReason: 'stock', hiddenNote: '' }], ['kids-cap', { name: { en: 'Kids cap', ar: 'كاب للأطفال' } }]]) {
    const r = await call(`/api/admin/catalog/${id}`, 'PUT', body, karimToken);
    assert.strictEqual(r.status, 202, await r.clone().text());
  }
  const cat = await asOwner('/api/admin/catalog');
  const mine = cat.products.filter((p) => p.builtIn || p.edit);
  N.all = mine.length;
  N.selling = mine.filter((p) => p.status !== 'removed').length;
  N.noCosts = mine.filter((p) => p.status !== 'removed' && p.costsSet === false).length;
  N.cats = cat.categories.length;
  N.apparel = mine.filter((p) => p.status !== 'removed' && p.category === 'apparel').length;
  assert.strictEqual(N.noCosts, 6, 'six products without costs');
  assert.ok(N.selling > 100, 'more than two screens of products');
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(who, { lang = 'ar', width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (The browser's own confirm / prompt boxes: none on this screen. Counted, and dismissed so nothing hangs.)
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', KARIM.username);
  await page.fill('#password', who === 'owner' ? 'secret' : PASSWORD);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'products');
  await page.waitForSelector('#pm-rows .pm-row');
  return { ctx, page };
}
/** How far the page scrolls sideways, and what sticks out of the window (isMobile widens the page to fit, so both). */
const overflow = (page) => page.evaluate(() => {
  const w = innerWidth;
  const out = [...document.querySelectorAll('#tab-products *, dialog[open], dialog[open] *, #toast-root .toast')].filter((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    // (a row of chips that slides sideways holds chips beyond the edge: that is its job)
    if (el.closest('.pm-cats, .pm-miss, .pm-groups, .pm-vs-scroll') && !el.matches('.pm-cats, .pm-miss, .pm-groups, .pm-vs-scroll')) return false;
    return r.left < -1 || r.right > w + 1;
  }).slice(0, 5).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} ${Math.round(el.getBoundingClientRect().left)}..${Math.round(el.getBoundingClientRect().right)}`);
  return { scroll: Math.max(0, document.documentElement.scrollWidth - w), out };
});
/** Controls on screen (in the screen, an open dialog, a message) shorter than 44 px. */
const small = (page) => page.evaluate(() => {
  const els = [...document.querySelectorAll('#tab-products :is(button, a.btn, a.pm-menu-item, input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=file]):not([type=color]), select, summary), dialog[open] :is(button, input:not([type=hidden]):not([type=radio]):not([type=checkbox]), select), #toast-root button')];
  return els.filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && r.height < 43.5; })
    .map((el) => `${el.tagName.toLowerCase()}#${el.id || ''}.${String(el.className).slice(0, 30)}: ${Math.round(el.getBoundingClientRect().height)} "${(el.textContent || el.value || '').trim().slice(0, 24)}"`);
});
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}
async function waitToast(page, re) {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source, { timeout: 10000 });
}
/** The page's own question: its words, then the answer (true: the main button; false: the other one). */
async function answer(page, yes) {
  await page.waitForSelector('dialog.pm-ask[open]');
  const text = plain(await page.textContent('dialog.pm-ask'));
  await page.click(`dialog.pm-ask [data-pm-ask="${yes ? 'ok' : 'no'}"]`);
  await page.waitForSelector('dialog.pm-ask', { state: 'detached' });
  return text;
}
const row = (page, id) => page.locator(`#pm-rows .pm-row[data-id="${id}"]`);
const rowIds = (page) => page.$$eval('#pm-rows .pm-row', (els) => els.map((e) => e.dataset.id));
const group = async (page, id) => { await page.click(`#pm-groups [data-pm-grp="${id}"]`); await page.waitForSelector(`.pm-edit[data-grp="${id}"]`); };
const shownSecs = (page) => page.$$eval('.pm-edit > .pm-sec', (els) => els.filter((e) => e.offsetParent !== null).map((e) => e.id.replace('pm-sec-', '')));
async function openProduct(page, id) {
  await page.fill('#pm-q', id);
  await page.click(`#pm-rows .pm-row[data-id="${id}"] .pm-row-acts [data-pm-act="edit"]`);
  await page.waitForSelector('#pm-sec-basics');
}
const noKeys = async (page) => assert.doesNotMatch(await page.textContent('#tab-products'), /\bpm\.[a-z]|\bdw\.[a-z]|\bap\.[a-z]|undefined|NaN/, 'no raw keys');
async function done(page, ctx, label) {
  assert.deepStrictEqual(page.boxes, [], `${label}: no browser boxes`);
  assert.deepStrictEqual(page.errors, [], `${label}: no page errors`);
  await ctx.close();
}
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 3, background: { r: 200, g: 120, b: 60 } } }).jpeg().toBuffer();

test('Management, Arabic, 1366 px: the list as approved (toolbar, chips, 50 at a time, the row, "⋯", needs, waiting, undo)', { timeout: 240000 }, async () => {
  const { ctx, page } = await signIn('owner');
  try {
    // One toolbar: search, the state as one select with today's six filters, "+ New product".
    assert.strictEqual(await page.getAttribute('#pm-q', 'placeholder'), 'دوّر بالاسم أو الكود');
    const states = (await page.$$eval('#pm-state option', (els) => els.map((e) => e.textContent))).map(plain);
    assert.strictEqual(states.length, 6);
    assert.strictEqual(states[0], 'كل الحالات');
    assert.match(states[1], /^على الموقع \([٠-٩]+\)$/);
    assert.strictEqual(states[2], 'موقوف مؤقتًا (٣)', 'the season pause and the two new products');
    assert.strictEqual(states[5], 'اتوقف بيعه (الأرشيف) (١)');
    assert.match(plain(await page.textContent('.pm-bar [data-pm-act="new"]')), /^منتج جديد$/);
    assert.strictEqual(await page.locator('#pm-root .pm-top, #pm-root #pm-cat, #pm-root .pm-chips').count(), 0, 'the old top card is gone');
    // Categories as chips with how many each holds.
    const cats = (await page.$$eval('#pm-cats .na-chip', (els) => els.map((e) => e.textContent))).map(plain);
    assert.strictEqual(cats.length, N.cats + 1);
    assert.strictEqual(cats[0], `كل الأقسام${ar(N.selling)}`);
    assert.strictEqual(cats[1], `ملابس${ar(N.apparel)}`);
    // 50 at a time.
    assert.strictEqual((await rowIds(page)).length, 50);
    assert.strictEqual(plain(await page.textContent('#pm-count')), `ظاهر ٥٠ من ${ar(N.selling)} منتج`);
    assert.strictEqual(plain(await page.textContent('#pm-more button')), `اعرض ٥٠ كمان (فاضل ${ar(N.selling - 50)})`);
    // A row: one line. Picture, name and category, the price in its own column, the state tag, then three buttons.
    const tee = row(page, 'tshirt');
    assert.strictEqual(plain(await tee.locator('.pm-row-title').textContent()), 'تيشيرت كلاسيك', 'no code in the row');
    assert.strictEqual(plain(await tee.locator('.pm-line2').textContent()), 'ملابس');
    assert.match(plain(await tee.locator('.pm-price').textContent()), /^من ٤٥٠ ج\.م\.?$/);
    assert.deepStrictEqual((await tee.locator('.pm-pills .na-tag').allTextContents()).map(plain), ['على الموقع']);
    assert.deepStrictEqual((await tee.locator('.pm-row-acts > *').allTextContents()).map(plain), ['تعديل', 'إيقاف مؤقت', '⋯']);
    assert.strictEqual(await tee.locator('.pm-dots').getAttribute('aria-label'), 'المزيد: تيشيرت كلاسيك');
    const box = await tee.boundingBox();
    assert.ok(box.height < 80, `a row is one line (${box.height})`);
    assert.doesNotMatch(plain(await tee.textContent()), /آخر تعديل|متعدّل|tshirt/);
    // Every other row shaded.
    const shades = await page.$$eval('#pm-rows .pm-row', (els) => els.slice(0, 4).map((e) => getComputedStyle(e).backgroundColor));
    assert.notStrictEqual(shades[0], shades[1]);
    assert.strictEqual(shades[0], shades[2]);
    assert.strictEqual(shades[1], shades[3]);
    // Changes waiting for approval: one line above the toolbar, and a blue tag on the product's row.
    assert.strictEqual(plain(await page.textContent('#pm-mine')), 'تعديلين مستنيين موافقتك.افتح الموافقات');
    assert.ok((await row(page, 'kidstee').locator('.pm-pill-wait.blue').allTextContents()).map(plain).includes('تعديل مستني موافقتك'));
    // "Needs a look": three chips with their counts.
    const needs = (await page.$$eval('#pm-miss button', (els) => els.map((e) => e.textContent))).map(plain);
    assert.strictEqual(plain(await page.textContent('#pm-miss b')), 'محتاجة نظرة:');
    assert.deepStrictEqual(needs, ['من غير صورة٢', 'من غير تكاليف٦', 'مقاسات محتاجة مراجعة١']);
    await noKeys(page);
    assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] });
    await shot(page, 'list-owner-1366-ar');

    // "⋯": the shop's page, a new product from this one, Stop selling. One open at a time; Esc and a click outside close it.
    await tee.locator('.pm-dots').click();
    const menu = tee.locator('.pm-menu');
    await menu.waitFor({ state: 'visible' });
    assert.deepStrictEqual((await menu.locator('.pm-menu-item').allTextContents()).map(plain), ['شوفه على الموقع ↗', 'منتج جديد من ده', 'وقف البيع']);
    assert.strictEqual(await menu.locator('a').getAttribute('href'), '/product?id=tshirt');
    assert.strictEqual(await tee.locator('.pm-dots').getAttribute('aria-expanded'), 'true');
    await shot(page, 'list-owner-1366-ar-menu');
    // (another row's, clear of the open list)
    await row(page, 'cap').locator('.pm-dots').click();
    assert.strictEqual(await page.locator('#pm-rows .pm-menu:visible').count(), 1, 'one list open at a time');
    await page.keyboard.press('Escape');
    assert.strictEqual(await page.locator('#pm-rows .pm-menu:visible').count(), 0);
    assert.strictEqual(await page.evaluate(() => document.activeElement.closest('.pm-row').dataset.id), 'cap', 'the keyboard is back on its button');
    await tee.locator('.pm-dots').click();
    await page.click('#dash-title');
    assert.strictEqual(await page.locator('#pm-rows .pm-menu:visible').count(), 0);

    // The next 50.
    await page.click('#pm-more button');
    assert.strictEqual((await rowIds(page)).length, 100);
    assert.strictEqual(plain(await page.textContent('#pm-count')), `ظاهر ١٠٠ من ${ar(N.selling)} منتج`);

    // The needs chips filter the list; the same words are amber tags on the rows.
    await page.click('#pm-miss [data-pm-need="cost"]');
    assert.deepStrictEqual((await rowIds(page)).sort(), [...NO_COSTS, 'kids-cap', 'steel-tumbler'].sort());
    assert.strictEqual(plain(await page.textContent('#pm-count')), 'ظاهر ٦ من ٦ منتج');
    assert.strictEqual(await page.getAttribute('#pm-miss [data-pm-need="cost"]', 'aria-pressed'), 'true');
    assert.deepStrictEqual((await row(page, 'mug').locator('.pm-pills .na-tag').allTextContents()).map(plain), ['على الموقع', 'من غير تكاليف']);
    const cap = (await row(page, 'kids-cap').locator('.pm-pills .na-tag').allTextContents()).map(plain);
    assert.deepStrictEqual(cap, ['جديد: لسه مش على الموقع', 'من غير صورة', 'من غير تكاليف', 'تعديل مستني موافقتك']);
    assert.match(plain(await row(page, 'kids-cap').locator('.pm-line2').textContent()), /^ملابس، معمول من كاب$/);
    assert.ok((await row(page, 'steel-tumbler').locator('.pm-pill-need').allTextContents()).map(plain).includes('المقاسات محتاجة مراجعتك'));
    assert.strictEqual(await row(page, 'steel-tumbler').locator('[data-pm-act="copy"]').count(), 0);
    await shot(page, 'list-owner-1366-ar-needs');
    await page.click('#pm-miss [data-pm-need="photo"]');
    assert.deepStrictEqual((await rowIds(page)).sort(), ['kids-cap', 'steel-tumbler']);
    await page.click('#pm-miss [data-pm-need="photo"]');
    assert.strictEqual((await rowIds(page)).length, 50, 'the chip again: off');

    // A category chip, the state select, the search; nothing found says so and offers to clear.
    await page.click('#pm-cats [data-pm-cat="apparel"]');
    assert.strictEqual((await rowIds(page)).length, N.apparel);
    await page.selectOption('#pm-state', 'paused');
    assert.deepStrictEqual((await rowIds(page)).sort(), ['kids-cap', 'sweatshirt']);
    assert.deepStrictEqual((await row(page, 'sweatshirt').locator('.pm-row-acts > *').allTextContents()).map(plain), ['تعديل', 'اظهره على الموقع', '⋯']);
    await page.selectOption('#pm-state', 'archived');
    assert.deepStrictEqual(await rowIds(page), ['polo']);
    assert.deepStrictEqual((await row(page, 'polo').locator('.pm-row-acts > *').allTextContents()).map(plain), ['تعديل', 'رجّعه للبيع', '⋯']);
    await page.fill('#pm-q', 'مفيش منتج بالاسم ده');
    assert.strictEqual(plain(await page.textContent('#pm-rows .pm-empty')), 'مفيش منتج مطابقجرّب كلمة تانية، أو شيل البحث والفلاتر.شيل البحث والفلاتر');
    assert.strictEqual(await page.isHidden('#pm-more'), true);
    await page.click('#pm-rows [data-pm-act="clear"]');
    assert.strictEqual((await rowIds(page)).length, 50);
    assert.strictEqual(await page.inputValue('#pm-state'), 'all');
    // (The search finds by the code too, though the row no longer shows it.)
    await page.fill('#pm-q', 'hoodie');
    assert.ok((await rowIds(page)).includes('hoodie'));
    await page.fill('#pm-q', '');

    // Pause: today's own dialog; the answer carries «تراجع», which puts the product back in the shop.
    await row(page, 'hoodie').locator('[data-pm-act="pause"]').click();
    await page.waitForSelector('dialog.pm-dlg[open]');
    await shot(page, 'list-owner-1366-ar-pause');
    await page.click('dialog.pm-dlg [data-dlg-ok]');
    await waitToast(page, /هودي اتوقف مؤقتًا/);
    assert.strictEqual(plain(await page.textContent('#toast-root .toast .toast-action')), 'تراجع');
    await row(page, 'hoodie').locator('[data-pm-act="show"]').waitFor();
    assert.strictEqual((await product('hoodie')).status, 'hidden');
    await shot(page, 'list-owner-1366-ar-paused');
    await page.click('#toast-root .toast .toast-action');
    await waitToast(page, /رجع زي ما كان/);
    await row(page, 'hoodie').locator('[data-pm-act="pause"]').waitFor();
    assert.strictEqual((await product('hoodie')).status, 'live');
    // Stop selling is one tap further, behind "⋯"; it answers with «تراجع» too.
    assert.strictEqual(await row(page, 'hoodie').locator('.pm-row-acts [data-pm-act="stop"]').count(), 0);
    await row(page, 'hoodie').locator('.pm-dots').click();
    await row(page, 'hoodie').locator('.pm-menu [data-pm-act="stop"]').click();
    await page.waitForSelector('dialog.pm-dlg[open]');
    await page.click('dialog.pm-dlg [data-dlg-ok]');
    await waitToast(page, /هودي اتنقل للأرشيف/);
    await page.waitForFunction(() => !document.querySelector('#pm-rows .pm-row[data-id="hoodie"]'));
    assert.strictEqual((await product('hoodie')).status, 'removed');
    await page.click('#toast-root .toast .toast-action');
    await waitToast(page, /رجع زي ما كان/);
    await row(page, 'hoodie').waitFor();
    assert.strictEqual((await product('hoodie')).status, 'live');
    // «افتح الموافقات» opens Approvals.
    await page.click('#pm-mine [data-pm-act="approvals"]');
    await page.waitForSelector('#tab-approvals:not([hidden])');
    await done(page, ctx, 'the list, Management');
  } catch (e) {
    await shot(page, 'FAILED-list-owner');
    await ctx.close();
    throw e;
  }
});
