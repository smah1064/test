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

async function signIn(who, { lang = 'ar', width = 1366 } = {}) { // who: 'owner' (Management) or 'karim' (Catalogue)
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
  const els = [...document.querySelectorAll('#tab-products :is(button, a.btn, a.pm-menu-item, input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=file]):not([type=color]), select, summary, label.pm-seg-opt, label.pm-mode, label.check, .pm-sw-btn), dialog[open] :is(label.pm-radio, label.pm-tpl, button, input:not([type=hidden]):not([type=radio]):not([type=checkbox]), select), #toast-root button')];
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
  // (The question's own Back step is taken off a moment after it closes (common.js backStep): a person can't press Back
  // that fast, a test can, and the two Backs then cross. Wait for it, as a person's hand would.)
  // (When the answer opens another screen, that screen may keep a step of its own: then it's only a short wait.)
  await page.waitForFunction(() => !(history.state && Number.isInteger(history.state.podStep)), null, { timeout: 1500 }).catch(() => {});
  return text;
}
const row = (page, id) => page.locator(`#pm-rows .pm-row[data-id="${id}"]`);
const rowIds = (page) => page.$$eval('#pm-rows .pm-row', (els) => els.map((e) => e.dataset.id));
const group = async (page, id) => { await page.click(`#pm-groups [data-pm-grp="${id}"]`); await page.waitForSelector(`.pm-edit[data-grp="${id}"]`); };
const shownSecs = (page) => page.$$eval('.pm-edit > .pm-sec', (els) => els.filter((e) => e.offsetParent !== null).map((e) => e.id.replace('pm-sec-', '')));
/** Open a product from the list: a tap on its row (its name), #295. */
async function openProduct(page, id) {
  await page.fill('#pm-q', id);
  await page.click(`#pm-rows .pm-row[data-id="${id}"] .pm-row-title strong`);
  await page.waitForSelector('#pm-sec-basics');
}
/** A row's «⋯» list: open it and pick an item (Pause, Show in the shop, Sell again, Stop selling…), #295. */
async function menuAct(page, id, act) {
  await row(page, id).locator('.pm-dots').click();
  await row(page, id).locator(`.pm-menu [data-pm-act="${act}"]`).click();
}
/** What the keyboard is on: its row and its class. */
const focusAt = (page) => page.evaluate(() => {
  const a = document.activeElement;
  return { row: a && a.closest('.pm-row') ? a.closest('.pm-row').dataset.id : null, dots: Boolean(a && a.matches('.pm-dots')) };
});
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
    // A row: one line. Picture, name and category, the price in its own column, tags only for what is not normal, and
    // «⋯» (#295: the row opens the product; «تعديل», «إيقاف مؤقت» and the green «على الموقع» left the row).
    const tee = row(page, 'tshirt');
    // (The name, then the product's number in its grey chip, #136; not the link's code «tshirt».)
    assert.strictEqual(plain(await tee.locator('.pm-row-title strong').textContent()), 'تيشيرت كلاسيك');
    assert.strictEqual(plain(await tee.locator('.pm-row-title').textContent()), `تيشيرت كلاسيك${(await product('tshirt')).sku.n}`, 'the product number, not the link code');
    assert.strictEqual(plain(await tee.locator('.pm-line2').textContent()), 'ملابس');
    assert.match(plain(await tee.locator('.pm-price').textContent()), /^من ٤٥٠ ج\.م\.?$/);
    assert.deepStrictEqual((await tee.locator('.pm-pills .na-tag').allTextContents()).map(plain), [], 'in the shop is normal: no tag');
    assert.deepStrictEqual((await tee.locator('.pm-row-acts > *').allTextContents()).map(plain), ['⋯']);
    assert.strictEqual(await tee.locator('.pm-dots').getAttribute('aria-label'), 'المزيد: تيشيرت كلاسيك');
    // The row's one real control, for the keyboard and screen readers: its picture, named «تعديل: …».
    assert.strictEqual(await tee.locator('.pm-thumb').getAttribute('aria-label'), 'تعديل: تيشيرت كلاسيك');
    assert.strictEqual(await page.locator('#pm-rows .pm-row .btn:not(.pm-dots)').count(), 0, 'no button on a row but «⋯»');
    assert.strictEqual(await page.locator('#pm-rows .pm-pill-live').count(), 0, 'no row says «على الموقع»');
    assert.strictEqual(await tee.evaluate((e) => getComputedStyle(e).cursor), 'pointer');
    assert.deepStrictEqual(await tee.locator('.pm-dots').evaluate((e) => [Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)]), [44, 44]);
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

    // "⋯": the shop's page, a new product from this one, Pause, Stop selling (red, last); each a finger high (#295).
    // One open at a time; Esc and a click outside close it; neither «⋯» nor its list opens the product.
    await tee.locator('.pm-dots').click();
    const menu = tee.locator('.pm-menu');
    await menu.waitFor({ state: 'visible' });
    assert.deepStrictEqual((await menu.locator('.pm-menu-item').allTextContents()).map(plain), ['شوفه على الموقع ↗', 'منتج جديد من ده', 'إيقاف مؤقت', 'وقف البيع']);
    assert.strictEqual(plain(await menu.locator('.pm-menu-item:last-child').textContent()), 'وقف البيع');
    assert.strictEqual(await menu.locator('.pm-menu-item:last-child').evaluate((e) => getComputedStyle(e).color), 'rgb(179, 38, 30)');
    assert.ok((await menu.locator('.pm-menu-item').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))).every((h) => h >= 43.5), 'items a finger high');
    await menu.evaluate((m) => m.click());
    assert.strictEqual(await page.locator('#pm-sec-basics').count(), 0, 'a tap on the list itself does not open the product');
    if (!(await menu.isVisible())) await tee.locator('.pm-dots').click();
    await menu.waitFor({ state: 'visible' });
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
    // With a list open, a tap on another row only closes the list.
    await tee.locator('.pm-dots').click();
    await row(page, 'cap').locator('.pm-price').click();
    assert.strictEqual(await page.locator('#pm-rows .pm-menu:visible').count(), 0);
    assert.strictEqual(await page.locator('#pm-sec-basics').count(), 0, 'the list closed; the product did not open');
    // A tap anywhere on the row opens the product, as «تعديل» did (here its price); the keyboard opens it from its picture.
    await row(page, 'cap').locator('.pm-price').click();
    await page.waitForSelector('#pm-sec-basics');
    assert.match(plain(await page.textContent('#pm-ehead')), /كاب/);
    await page.click('#pm-ehead [data-pm-act="back"]');
    await page.waitForSelector('#pm-rows .pm-row');
    await row(page, 'cap').locator('.pm-thumb').focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('#pm-sec-basics');
    await page.click('#pm-ehead [data-pm-act="back"]');
    await page.waitForSelector('#pm-rows .pm-row');

    // The next 50.
    await page.click('#pm-more button');
    assert.strictEqual((await rowIds(page)).length, 100);
    assert.strictEqual(plain(await page.textContent('#pm-count')), `ظاهر ١٠٠ من ${ar(N.selling)} منتج`);

    // The needs chips filter the list; the same words are amber tags on the rows.
    await page.click('#pm-miss [data-pm-need="cost"]');
    assert.deepStrictEqual((await rowIds(page)).sort(), [...NO_COSTS, 'kids-cap', 'steel-tumbler'].sort());
    assert.strictEqual(plain(await page.textContent('#pm-count')), 'ظاهر ٦ من ٦ منتج');
    assert.strictEqual(await page.getAttribute('#pm-miss [data-pm-need="cost"]', 'aria-pressed'), 'true');
    assert.deepStrictEqual((await row(page, 'mug').locator('.pm-pills .na-tag').allTextContents()).map(plain), ['من غير تكاليف']);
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
    // A paused product: today's amber tag and words; «اظهره على الموقع» in Pause's place behind «⋯».
    assert.deepStrictEqual((await row(page, 'sweatshirt').locator('.pm-row-acts > *').allTextContents()).map(plain), ['⋯']);
    assert.match(plain(await row(page, 'sweatshirt').locator('.pm-pill-hidden.amber').textContent()), /^موقوف مؤقتًا، /);
    await row(page, 'sweatshirt').locator('.pm-dots').click();
    assert.deepStrictEqual((await row(page, 'sweatshirt').locator('.pm-menu-item').allTextContents()).map(plain), ['منتج جديد من ده', 'اظهره على الموقع', 'وقف البيع']);
    await page.keyboard.press('Escape');
    await page.selectOption('#pm-state', 'archived');
    assert.deepStrictEqual(await rowIds(page), ['polo']);
    // A stopped one: «رجّعه للبيع» behind «⋯», where Pause is; no «وقف البيع».
    assert.deepStrictEqual((await row(page, 'polo').locator('.pm-row-acts > *').allTextContents()).map(plain), ['⋯']);
    await row(page, 'polo').locator('.pm-dots').click();
    assert.deepStrictEqual((await row(page, 'polo').locator('.pm-menu-item').allTextContents()).map(plain), ['منتج جديد من ده', 'رجّعه للبيع']);
    await page.keyboard.press('Escape');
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

    // Pause, from «⋯» (#295): today's own dialog; the answer carries «تراجع», which puts the product back in the shop.
    // The keyboard goes back to the row's «⋯».
    await menuAct(page, 'hoodie', 'pause');
    await page.waitForSelector('dialog.pm-dlg[open]');
    assert.strictEqual(await page.locator('#pm-sec-basics').count(), 0, '«⋯» never opens the product');
    await shot(page, 'list-owner-1366-ar-pause');
    await page.click('dialog.pm-dlg [data-dlg-ok]');
    await waitToast(page, /هودي اتوقف مؤقتًا/);
    assert.strictEqual(plain(await page.textContent('#toast-root .toast .toast-action')), 'تراجع');
    await row(page, 'hoodie').locator('.pm-menu [data-pm-act="show"]').waitFor({ state: 'attached' });
    await page.waitForFunction(() => document.activeElement && document.activeElement.matches('#pm-rows .pm-row[data-id="hoodie"] .pm-dots'));
    assert.match(plain(await row(page, 'hoodie').locator('.pm-pill-hidden').textContent()), /^موقوف مؤقتًا/);
    assert.strictEqual((await product('hoodie')).status, 'hidden');
    await shot(page, 'list-owner-1366-ar-paused');
    await page.click('#toast-root .toast .toast-action');
    await waitToast(page, /رجع زي ما كان/);
    await row(page, 'hoodie').locator('.pm-menu [data-pm-act="pause"]').waitFor({ state: 'attached' });
    assert.strictEqual((await product('hoodie')).status, 'live');
    // Paused again, then «اظهره على الموقع» from «⋯» (no question); the keyboard is back on «⋯».
    await menuAct(page, 'hoodie', 'pause');
    await page.click('dialog.pm-dlg [data-dlg-ok]');
    await row(page, 'hoodie').locator('.pm-menu [data-pm-act="show"]').waitFor({ state: 'attached' });
    await menuAct(page, 'hoodie', 'show');
    await waitToast(page, /هودي رجع للموقع/);
    await row(page, 'hoodie').locator('.pm-menu [data-pm-act="pause"]').waitFor({ state: 'attached' });
    assert.strictEqual((await product('hoodie')).status, 'live');
    await page.waitForFunction(() => document.activeElement && document.activeElement.matches('#pm-rows .pm-row[data-id="hoodie"] .pm-dots'));
    assert.deepStrictEqual(await focusAt(page), { row: 'hoodie', dots: true });
    // Stop selling is behind "⋯", red and last; it answers with «تراجع» too.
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

const GROUP_NAMES = ['الاسم والصور', 'الأسعار', 'الألوان والمقاسات', 'الإتاحة والمخزون', 'الطباعة', 'السجل ووقف البيع'];
/** The Save bar of a section: stuck to the bottom of the screen (in view) or resting at the section's end. */
const footOf = (page, name) => page.evaluate((n) => {
  const f = document.querySelector(`#pm-sec-${n} .pm-sec-foot`);
  const r = f.getBoundingClientRect();
  const bar = document.getElementById('na-bottom');
  const floor = innerHeight - ((bar && bar.offsetHeight) || 0);
  return { on: f.classList.contains('is-on'), sticky: getComputedStyle(f).position === 'sticky', inView: r.top >= 0 && r.bottom <= floor + 1, bottom: Math.round(r.bottom), floor };
}, name);

test('Management, Arabic, 1366 px: the edit page in six groups, Save in view while unsaved, every question in the page', { timeout: 240000 }, async () => {
  const { ctx, page } = await signIn('owner');
  try {
    await openProduct(page, 'tshirt');
    // The header: name, category, state; the code left it and is one quiet line under the name fields.
    const head = plain(await page.textContent('#pm-ehead'));
    assert.match(head, /كل المنتجات.*تيشيرت كلاسيك.*ملابس.*على الموقع.*شوفه على الموقع.*منتج جديد من ده/);
    assert.doesNotMatch(head, /tshirt/);
    assert.strictEqual(plain(await page.textContent('#pm-sec-basics .pm-code')), 'كود المنتج: tshirt، ثابت ومش بيتغيّر، وهو اللي في لينك المنتج على الموقع.');
    // Six groups as chips, one group on screen at a time; photos sit right under the name.
    assert.deepStrictEqual((await page.$$eval('#pm-groups .na-chip', (els) => els.map((e) => e.textContent))).map(plain), GROUP_NAMES);
    assert.strictEqual(await page.locator('#pm-root .pm-jump').count(), 0, 'the nine links are gone');
    assert.deepStrictEqual(await shownSecs(page), ['basics', 'photos']);
    assert.strictEqual(await page.getAttribute('#pm-groups [data-pm-grp="basics"]', 'aria-pressed'), 'true');
    await shot(page, 'editor-owner-1366-ar');
    const SECS = { prices: ['prices'], options: ['colors', 'sizes'], avail: ['avail'], print: ['print', 'tech'], more: ['log', 'danger'], basics: ['basics', 'photos'] };
    for (const [g, secs] of Object.entries(SECS)) {
      await group(page, g);
      assert.deepStrictEqual(await shownSecs(page), secs, g);
      assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] }, g);
      if (g !== 'basics') await shot(page, `editor-owner-1366-ar-${g}`);
    }
    await noKeys(page);
    // The chips stay on screen when the page scrolls.
    await group(page, 'print');
    await page.evaluate(() => scrollTo(0, 900));
    await page.waitForTimeout(100);
    const nav = await page.locator('#pm-groups').boundingBox();
    assert.ok(nav.y >= 0 && nav.y < 120, `the groups stay under the top bar (${nav.y})`);
    // A link to a section opens its group: "prices" under the sizes.
    await group(page, 'options');
    await page.click('#pm-sec-sizes a[href="#pm-sec-prices"]');
    await page.waitForSelector('.pm-edit[data-grp="prices"]');
    assert.deepStrictEqual(await shownSecs(page), ['prices']);
    // Prices: size codes left the table.
    assert.strictEqual(await page.locator('#pm-sec-prices .pm-pt-row .pm-id').count(), 0);

    // Something not saved: «لسه ما اتحفظش», the Save bar stays at the bottom of the screen, the chip carries a dot.
    assert.deepStrictEqual(await footOf(page, 'prices').then((f) => [f.on, f.sticky]), [false, false]);
    assert.strictEqual(await page.locator('#pm-groups .pm-dot').count(), 0);
    await page.fill('#pm-f-basePrice', '475');
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(100);
    let foot = await footOf(page, 'prices');
    assert.deepStrictEqual([foot.on, foot.sticky, foot.inView], [true, true, true], JSON.stringify(foot));
    assert.strictEqual(plain(await page.textContent('#pm-sec-prices .pm-sec-foot')), 'لسه ما اتحفظشتراجعحفظ');
    assert.strictEqual(await page.locator('#pm-groups [data-pm-grp="prices"] .pm-dot').count(), 1);
    assert.strictEqual(await page.locator('#pm-groups .pm-dot').count(), 1);
    await shot(page, 'editor-owner-1366-ar-unsaved');
    // (the dot stays on its chip while another group is on screen)
    await group(page, 'basics');
    assert.strictEqual(await page.locator('#pm-groups [data-pm-grp="prices"] .pm-dot').count(), 1);

    // Leaving with it unsaved is asked in the page: «كل المنتجات», then the browser's Back.
    await page.click('#pm-ehead [data-pm-act="back"]');
    await page.waitForSelector('dialog.pm-ask[open]');
    await shot(page, 'editor-owner-1366-ar-leave');
    assert.strictEqual(await answer(page, false), 'تخرج من غير حفظ؟فيه تعديلات على المنتج ده لسه ما اتحفظتش. لو خرجت دلوقتي هتروح. كمّل التعديلاخرج من غير حفظ');
    assert.strictEqual(await page.locator('#pm-ehead').count(), 1, 'still on the product');
    // (Before the browser's Back: the question just answered has taken its own Back step off, however busy the machine.)
    await page.waitForFunction(() => !(history.state && Number.isInteger(history.state.podStep)), null, { timeout: 15000 });
    await page.goBack();
    assert.match(await answer(page, false), /تخرج من غير حفظ؟/);
    assert.strictEqual(await page.locator('#pm-ehead').count(), 1);
    assert.match(page.url(), /#product=tshirt$/);
    await group(page, 'prices');
    assert.strictEqual(await page.inputValue('#pm-f-basePrice'), '475', 'what was typed is still there');
    // Save: the bar rests again, the dot goes.
    await page.click('[data-pm-save="prices"]');
    await waitToast(page, /اتحفظ/);
    assert.strictEqual((await product('tshirt')).basePrice, 475);
    foot = await footOf(page, 'prices');
    assert.deepStrictEqual([foot.on, foot.sticky], [false, false]);
    assert.strictEqual(await page.locator('#pm-groups .pm-dot').count(), 0);

    // A photo: added on the first group; its delete button sits on the picture's corner and asks in the page.
    await group(page, 'basics');
    await page.setInputFiles('#pm-file', { name: 'tee.jpg', mimeType: 'image/jpeg', buffer: await png(900, 900) });
    await page.waitForSelector('#pm-sec-photos .pm-ph');
    const corner = await page.evaluate(() => {
      const li = document.querySelector('#pm-sec-photos .pm-ph');
      const img = li.querySelector('img').getBoundingClientRect();
      const del = li.querySelector('[data-ph="del"]').getBoundingClientRect();
      const row = li.querySelector('.pm-ph-btns').getBoundingClientRect();
      return { onPicture: del.top >= img.top && del.bottom <= img.bottom && del.left >= img.left && del.right <= img.right, rowHeight: Math.round(row.height) };
    });
    assert.strictEqual(corner.onPicture, true);
    assert.ok(corner.rowHeight < 60, `the buttons under the picture fit one line (${corner.rowHeight})`);
    await shot(page, 'editor-owner-1366-ar-photo');
    await page.click('#pm-sec-photos [data-ph="del"]');
    assert.strictEqual(await answer(page, false), 'تمسح الصورة دي؟هتتشال من صور المنتج على الموقع. إلغاءامسح الصورة');
    assert.strictEqual(await page.locator('#pm-sec-photos .pm-ph').count(), 1);
    await page.click('#pm-sec-photos [data-ph="del"]');
    await answer(page, true);
    await page.waitForFunction(() => !document.querySelector('#pm-sec-photos .pm-ph'));

    // "Undo all my changes" asks in the page too.
    await group(page, 'more');
    await page.click('#pm-sec-danger [data-pm-act="undo-all"]');
    assert.strictEqual(await answer(page, false), 'تلغي كل التعديلات على تيشيرت كلاسيك؟مينفعش ترجع فيها. إلغاءالغي كل تعديلاتي');
    await page.click('#pm-sec-danger [data-pm-act="undo-all"]');
    await answer(page, true);
    await waitToast(page, /المنتج رجع الأصلي/);
    // Stop selling from the product's own page answers with «تراجع» as well.
    await group(page, 'more');
    await page.click('#pm-sec-danger [data-pm-act="stop"]');
    await page.click('dialog.pm-dlg [data-dlg-ok]');
    await waitToast(page, /اتنقل للأرشيف/);
    await page.click('#toast-root .toast .toast-action');
    await waitToast(page, /رجع زي ما كان/);
    assert.strictEqual((await product('tshirt')).status, 'live');
    await page.click('#pm-ehead [data-pm-act="back"]');
    await page.waitForSelector('#pm-rows .pm-row');

    // A bigger pack cheaper than a smaller one: asked about in the page on Save; saving anyway stays possible.
    await openProduct(page, 'brochures');
    await group(page, 'prices');
    await page.fill('#pm-f-basePrice', '١٧٥');
    await page.fill('#pm-f-ps_1', '-١٣٥');
    await page.waitForSelector('[data-pack-warn] .pack-warn');
    await page.click('[data-pm-save="prices"]');
    const asked = await answer(page, false);
    assert.match(asked, /^تحفظ الأسعار دي برضه؟ ?راجع أسعار الكميات ?١٠ بروشورات \(٣٥ ج\.م\.?\) أرخص من بروشور واحد \(٤٠ ج\.م\.?\)\..*راجع الأسعاراحفظ برضه$/);
    assert.strictEqual((await product('brochures')).pricesChanged, false, 'not saved');
    await page.click('[data-pm-save="prices"]');
    await answer(page, true);
    await waitToast(page, /اتحفظ/);
    assert.strictEqual((await product('brochures')).basePrice, 175);
    // Leaving for good: «اخرج من غير حفظ» goes back to the list.
    await page.fill('#pm-f-basePrice', '٢٠٠');
    await page.click('#pm-ehead [data-pm-act="back"]');
    assert.match(await answer(page, true), /تخرج من غير حفظ؟/);
    await page.waitForSelector('#pm-rows .pm-row');
    assert.strictEqual((await product('brochures')).basePrice, 175);
    await done(page, ctx, 'the edit page, Management');
  } catch (e) {
    await shot(page, 'FAILED-editor-owner');
    await ctx.close();
    throw e;
  }
});

test('AdminProducts.mayLeave(): what admin.js should wait for before another screen opens (asked in the page; yes drops the changes)', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('owner');
  try {
    assert.strictEqual(await page.evaluate(() => AdminProducts.mayLeave()), true, 'the list: nothing to ask');
    await openProduct(page, 'mug');
    assert.strictEqual(await page.evaluate(() => AdminProducts.mayLeave()), true, 'nothing unsaved: nothing to ask');
    await group(page, 'prices');
    await page.fill('#pm-f-basePrice', '260');
    assert.strictEqual(await page.evaluate(() => AdminProducts.busy()), true);
    // Asked once however many times it is asked for; "keep editing" answers no and keeps what was typed.
    let asked = page.evaluate(() => Promise.all([AdminProducts.mayLeave(), AdminProducts.mayLeave()]));
    await page.waitForSelector('dialog.pm-ask[open]');
    assert.strictEqual(await page.locator('dialog.pm-ask').count(), 1);
    assert.match(await answer(page, false), /تخرج من غير حفظ؟/);
    assert.deepStrictEqual(await asked, [false, false]);
    assert.strictEqual(await page.inputValue('#pm-f-basePrice'), '260');
    // Esc is "keep editing" too.
    asked = page.evaluate(() => AdminProducts.mayLeave());
    await page.waitForSelector('dialog.pm-ask[open]');
    await page.keyboard.press('Escape');
    assert.strictEqual(await asked, false);
    // "Leave without saving": yes, and what was typed is dropped (the product's page stays for coming back to).
    asked = page.evaluate(() => AdminProducts.mayLeave());
    await answer(page, true);
    assert.strictEqual(await asked, true);
    assert.strictEqual(await page.evaluate(() => AdminProducts.busy()), false);
    assert.strictEqual(await page.locator('#pm-groups .pm-dot').count(), 0);
    assert.strictEqual(plain(await page.inputValue('#pm-f-basePrice')), String((await product('mug')).basePrice));
    assert.deepStrictEqual(await shownSecs(page), ['prices'], 'the same group stays on screen');
    await done(page, ctx, 'mayLeave');
  } catch (e) {
    await shot(page, 'FAILED-mayleave');
    await ctx.close();
    throw e;
  }
});

// Another screen opened from the side menu with something unsaved: asked in the page once admin.js waits for
// AdminProducts.mayLeave() (the main chat's wiring); until then it is the browser's own box, so this part is skipped.
const WIRED = /AdminProducts\.mayLeave\(/.test(fs.readFileSync(path.join(__dirname, '../../public/js/admin.js'), 'utf8'));
test('Management: another screen with something unsaved asks in the page (needs admin.js to wait for mayLeave)', { timeout: 120000, skip: !WIRED && 'admin.js still asks with the browser\'s box: see AdminProducts.mayLeave' }, async () => {
  const { ctx, page } = await signIn('owner');
  try {
    await openProduct(page, 'mug');
    await group(page, 'prices');
    await page.fill('#pm-f-basePrice', '260');
    await page.click('#na-nav [data-tab="library"]');
    assert.match(await answer(page, false), /تخرج من غير حفظ؟/);
    assert.strictEqual(await page.isVisible('#tab-products'), true, 'still on the product');
    assert.strictEqual(await page.inputValue('#pm-f-basePrice'), '260');
    await page.click('#na-nav [data-tab="library"]');
    await answer(page, true);
    await page.waitForSelector('#tab-library:not([hidden])');
    // Back on Products: the product's page, with what was not saved dropped.
    await goTab(page, 'products');
    await page.waitForSelector('#pm-ehead');
    assert.strictEqual(await page.locator('#pm-groups .pm-dot').count(), 0);
    assert.strictEqual(plain(await page.inputValue('#pm-f-basePrice')), String((await product('mug')).basePrice));
    await done(page, ctx, 'leaving for another screen');
  } catch (e) {
    await shot(page, 'FAILED-leave-screen');
    await ctx.close();
    throw e;
  }
});

test('Catalogue, Arabic, 1366 px: its own view (no costs, locked prices, «ابعت للإدارة», the state lines)', { timeout: 240000 }, async () => {
  const { ctx, page } = await signIn('karim');
  try {
    // The list: the same screen without costs; its own requests on one line and as a blue tag.
    assert.strictEqual(plain(await page.textContent('#pm-mine')), 'تعديلين مستنيين موافقة الإدارة.شوف طلباتي');
    assert.deepStrictEqual((await page.$$eval('#pm-miss button', (els) => els.map((e) => e.textContent))).map(plain), ['من غير صورة٢', 'مقاسات محتاجة مراجعة١'], 'Catalogue never sees costs');
    assert.doesNotMatch(plain(await page.textContent('#tab-products')), /من غير تكاليف/);
    assert.ok((await row(page, 'kidstee').locator('.pm-pill-wait.blue').allTextContents()).map(plain).includes('تعديلك مستني الإدارة'));
    // The same rows (#295): only «⋯» on a row; Pause behind it, above Stop selling.
    assert.deepStrictEqual((await row(page, 'tshirt').locator('.pm-row-acts > *').allTextContents()).map(plain), ['⋯']);
    assert.strictEqual(await row(page, 'tshirt').locator('.pm-thumb').getAttribute('aria-label'), 'تعديل: تيشيرت كلاسيك');
    assert.strictEqual(await page.locator('#pm-rows .pm-row .btn:not(.pm-dots)').count(), 0);
    await shot(page, 'list-catalogue-1366-ar');
    await row(page, 'tshirt').locator('.pm-dots').click();
    assert.deepStrictEqual((await row(page, 'tshirt').locator('.pm-menu-item').allTextContents()).map(plain), ['شوفه على الموقع ↗', 'منتج جديد من ده', 'إيقاف مؤقت', 'وقف البيع']);
    await shot(page, 'list-catalogue-1366-ar-menu');
    await page.keyboard.press('Escape');
    await page.click('#pm-miss [data-pm-need="check"]');
    assert.ok((await row(page, 'steel-tumbler').locator('.pm-pill-need').allTextContents()).map(plain).includes('المقاسات مستنية الإدارة'));
    await shot(page, 'list-catalogue-1366-ar-needs');
    await page.click('#pm-miss [data-pm-need="check"]');
    await noKeys(page);
    assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] });

    // A product: the line saying where changes go; the prices' chip has a lock.
    await openProduct(page, 'tshirt');
    await shot(page, 'editor-catalogue-1366-ar');
    assert.strictEqual(plain(await page.textContent('#pm-edit-note')), 'تعديلاتك على المنتج بتتبعت للإدارة، وبتظهر على الموقع بعد ما توافق.');
    assert.strictEqual(await page.locator('#pm-groups [data-pm-grp="prices"] svg').count(), 1, 'a lock on the prices chip');
    assert.strictEqual(await page.locator('#pm-groups .na-chip svg').count(), 1);
    // Prices: plain values, one line saying who sets them, no Save.
    await group(page, 'prices');
    assert.strictEqual(plain(await page.textContent('#pm-sec-prices .pm-lock-note')), 'أسعار البيع بتحددها الإدارة بس. تقدر تشوفها هنا، ولو شايف سعر محتاج يتغيّر كلّم الإدارة.');
    assert.strictEqual(await page.locator('#pm-sec-prices input:not([disabled])').count(), 0);
    assert.strictEqual(await page.locator('#pm-sec-prices [data-pm-save], #pm-sec-prices .pm-sec-foot').count(), 0);
    assert.strictEqual(await page.inputValue('#pm-f-basePrice'), String((await product('tshirt')).basePrice));
    assert.doesNotMatch(plain(await page.textContent('#pm-sec-prices')), /فاضي|التكاليف/);
    await shot(page, 'editor-catalogue-1366-ar-prices');

    // A colour changed: «لسه ما اتبعتش», Save reads «ابعت للإدارة» with where it goes beside it.
    await group(page, 'options');
    assert.strictEqual(plain(await page.textContent('#pm-sec-colors .pm-sec-foot')), 'لسه ما اتبعتشبيتنفّذ بعد موافقة الإدارةتراجعابعت للإدارة');
    assert.strictEqual(await page.isHidden('#pm-sec-colors .pm-dirty'), true);
    assert.strictEqual(await page.isVisible('#pm-sec-colors .pm-hint'), true);
    await page.click('#pm-sec-colors .pm-opt:nth-child(3) .pm-o-soldOut');
    assert.strictEqual(plain(await page.textContent('#pm-sec-colors .pm-dirty')), 'لسه ما اتبعتش');
    assert.strictEqual(await page.isHidden('#pm-sec-colors .pm-hint'), true, 'one line at a time');
    let foot = await footOf(page, 'colors');
    assert.deepStrictEqual([foot.on, foot.sticky, foot.inView], [true, true, true], JSON.stringify(foot));
    assert.strictEqual(await page.locator('#pm-groups [data-pm-grp="options"] .pm-dot:not(.is-wait)').count(), 1);
    await shot(page, 'editor-catalogue-1366-ar-unsent');
    // (leaving with it unsent is asked in the page, as for Management)
    await page.click('#pm-ehead [data-pm-act="back"]');
    await page.waitForSelector('dialog.pm-ask[open]');
    await shot(page, 'editor-catalogue-1366-ar-leave');
    assert.match(await answer(page, false), /تخرج من غير حفظ؟/);
    // Sent: the message with «طلباتي», the section's own line kept in view, a blue dot, and the product's line.
    await page.click('[data-pm-save="colors"]');
    await waitToast(page, /اتبعت للإدارة للموافقة/);
    assert.strictEqual(plain(await page.textContent('#toast-root .toast-pending .toast-action')), 'طلباتي');
    assert.strictEqual(plain(await page.textContent('#pm-sec-colors .pm-dirty')), 'اتبعت للموافقة: مستني الإدارة');
    assert.strictEqual(await page.isDisabled('[data-pm-save="colors"]'), true);
    foot = await footOf(page, 'colors');
    assert.deepStrictEqual([foot.on, foot.sticky], [true, true]);
    assert.strictEqual(await page.locator('#pm-groups [data-pm-grp="options"] .pm-dot.is-wait').count(), 1);
    await page.waitForFunction(() => /تعديل واحد مستني موافقة الإدارة على المنتج ده\. اللي على الموقع دلوقتي هو اللي قبل التعديل\./.test(document.querySelector('#pm-edit-note').textContent));
    assert.match(plain(await page.textContent('#pm-edit-note')), /شوف طلباتي$/);
    await shot(page, 'editor-catalogue-1366-ar-sent');
    assert.strictEqual((await product('tshirt')).colors[2].soldOut, undefined, 'nothing changed in the shop yet');
    // «شوف طلباتي» opens My requests; nothing is unsaved, so nothing is asked.
    await page.click('#pm-edit-note [data-pm-act="approvals"]');
    await page.waitForSelector('#tab-approvals:not([hidden])');
    await goTab(page, 'products');
    await page.click('#pm-ehead [data-pm-act="back"]');
    await page.waitForSelector('#pm-rows .pm-row');
    // A question whose answer sends a request says so (undoing every change to the paused sweatshirt).
    await openProduct(page, 'sweatshirt');
    await group(page, 'more');
    await page.click('#pm-sec-danger [data-pm-act="undo-all"]');
    assert.match(await answer(page, false), /مينفعش ترجع فيها\. ?الطلب هيتبعت للإدارة، وبيتنفّذ بعد ما توافق\./);
    await page.click('#pm-ehead [data-pm-act="back"]');
    await page.waitForSelector('#pm-rows .pm-row');
    await page.fill('#pm-q', '');
    assert.strictEqual(plain(await page.textContent('#pm-mine')), '٣ تعديلات مستنية موافقة الإدارة.شوف طلباتي');
    assert.ok((await row(page, 'tshirt').locator('.pm-pill-wait').allTextContents()).map(plain).includes('تعديلك مستني الإدارة'));
    // Pause from «⋯» (#295): still goes to Management for approval, as today; nothing changes in the shop yet.
    await searchFor(page, 'cushion');
    await menuAct(page, 'cushion', 'pause');
    await page.waitForSelector('dialog.pm-dlg[open]');
    await page.click('dialog.pm-dlg [data-dlg-ok]');
    await waitToast(page, /اتبعت للإدارة للموافقة/);
    await page.waitForSelector('dialog.pm-dlg', { state: 'detached' });
    assert.strictEqual((await product('cushion')).status, 'live', 'nothing changed in the shop yet');
    await page.waitForFunction(() => [...document.querySelectorAll('#pm-rows .pm-row[data-id="cushion"] .pm-pill-wait')].some((x) => /تعديلك مستني الإدارة/.test(x.textContent)));
    await page.waitForFunction(() => document.activeElement && document.activeElement.matches('#pm-rows .pm-row[data-id="cushion"] .pm-dots'));
    const sent = (await asOwner('/api/admin/approvals')).approvals.filter((a) => a.path === '/api/admin/catalog/cushion');
    assert.strictEqual(sent.length, 1);
    for (const a of sent) await asOwner(`/api/admin/approvals/${a.id}/reject`, 'POST', {});
    await page.fill('#pm-q', '');
    await done(page, ctx, 'Catalogue');
  } catch (e) {
    await shot(page, 'FAILED-catalogue');
    await ctx.close();
    throw e;
  }
});

test('English, 1366 px: Management and Catalogue read the same screens in English', { timeout: 240000 }, async () => {
  for (const who of ['owner', 'karim']) {
    const { ctx, page } = await signIn(who, { lang: 'en' });
    try {
      const mgmt = who === 'owner';
      assert.strictEqual(await page.getAttribute('html', 'dir'), 'ltr');
      const states = (await page.$$eval('#pm-state option', (els) => els.map((e) => e.textContent))).map(plain);
      assert.strictEqual(states[0], 'Any state');
      assert.match(states[5], /^Stopped selling \(archived\) \(1\)$/);
      assert.strictEqual(plain(await page.textContent('#pm-count')), `Showing 50 of ${N.selling} products`);
      assert.strictEqual(plain(await page.textContent('#pm-more button')), `Show 50 more (${N.selling - 50} left)`);
      assert.strictEqual(plain(await page.textContent('#pm-miss b')), 'Needs a look:');
      assert.deepStrictEqual((await page.$$eval('#pm-miss button', (els) => els.map((e) => e.textContent))).map(plain), mgmt ? ['No photo2', 'No costs6', 'Dimensions to check1'] : ['No photo2', 'Dimensions to check1']);
      assert.match(plain(await page.textContent('#pm-mine')), mgmt ? /^\d changes are waiting for your approval\.Open approvals$/ : /^\d changes are waiting for Management\.My requests$/);
      const tee = row(page, 'tshirt');
      assert.deepStrictEqual((await tee.locator('.pm-row-acts > *').allTextContents()).map(plain), ['⋯']);
      assert.strictEqual(await tee.locator('.pm-dots').getAttribute('aria-label'), 'More: Classic T-Shirt');
      assert.strictEqual(await tee.locator('.pm-thumb').getAttribute('aria-label'), 'Edit: Classic T-Shirt');
      // (No «In the shop» on rows: a tag only for what's not normal. An earlier step's change waiting to be approved may show.)
      assert.ok(!(await tee.locator('.pm-pills .na-tag').allTextContents()).map(plain).includes('In the shop'), 'no «In the shop» on rows');
      assert.ok((await tee.boundingBox()).height < 80, 'a row is one line');
      await tee.locator('.pm-dots').click();
      assert.deepStrictEqual((await tee.locator('.pm-menu-item').allTextContents()).map(plain), ['View in the shop ↗', 'New product from this', 'Pause', 'Stop selling']);
      await page.keyboard.press('Escape');
      assert.ok((await row(page, 'kidstee').locator('.pm-pill-wait').allTextContents()).map(plain).includes(mgmt ? 'Change to approve' : 'Waiting for Management'));
      await page.click('#pm-miss [data-pm-need="check"]');
      assert.ok((await row(page, 'steel-tumbler').locator('.pm-pill-need').allTextContents()).map(plain).includes(mgmt ? 'Dimensions to check' : 'Dimensions with Management'));
      await page.click('#pm-miss [data-pm-need="check"]');
      await page.fill('#pm-q', 'no such product');
      assert.strictEqual(plain(await page.textContent('#pm-rows .pm-empty')), 'No product matchesTry another word, or clear the search and filters.Clear the search and filters');
      await page.click('#pm-rows [data-pm-act="clear"]');
      await noKeys(page);
      assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] });
      await shot(page, `list-${mgmt ? 'owner' : 'catalogue'}-1366-en`);

      await openProduct(page, 'mug');
      assert.deepStrictEqual((await page.$$eval('#pm-groups .na-chip', (els) => els.map((e) => e.textContent))).map(plain), ['Name & photos', 'Prices', 'Colours & sizes', 'Availability & stock', 'Printing', 'History & stop selling']);
      assert.strictEqual(plain(await page.textContent('#pm-sec-basics .pm-code')), 'Product code: mug · Fixed. It is the one in the product\'s link in the shop.');
      await group(page, 'prices');
      if (mgmt) {
        await page.fill('#pm-f-basePrice', '265');
        assert.strictEqual(plain(await page.textContent('#pm-sec-prices .pm-sec-foot')), 'Not saved yetUndoSave');
        await page.click('#pm-ehead [data-pm-act="back"]');
        assert.strictEqual(await answer(page, false), 'Leave without saving?Some changes to this product are not saved yet. Leaving now drops them. Keep editingLeave without saving');
        await page.click('[data-pm-undo="prices"]');
      } else {
        assert.strictEqual(plain(await page.textContent('#pm-sec-prices .pm-lock-note')), 'Only Management sets selling prices. You can see them here; if a price needs changing, tell Management.');
        assert.strictEqual(plain(await page.textContent('#pm-edit-note')), 'Your changes to the product go to Management and show in the shop once approved.');
        await group(page, 'avail');
        assert.strictEqual(plain(await page.textContent('#pm-sec-avail .pm-sec-foot')), 'Not sent yetApplied once Management approvesUndoSend to Management');
      }
      for (const g of ['basics', 'options', 'avail', 'print', 'more']) {
        await group(page, g);
        assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] }, g);
      }
      await noKeys(page);
      await shot(page, `editor-${mgmt ? 'owner' : 'catalogue'}-1366-en`);
      await done(page, ctx, `English, ${who}`);
    } catch (e) {
      await shot(page, `FAILED-en-${who}`);
      await ctx.close();
      throw e;
    }
  }
});

test('Arabic, 360 px phone: Management and Catalogue, the row as a card, chips that slide, Save above the bottom bar, 44 px', { timeout: 300000 }, async () => {
  for (const who of ['owner', 'karim']) {
    const { ctx, page } = await signIn(who, { width: 360 });
    const label = who === 'owner' ? 'owner' : 'catalogue';
    try {
      // The list: search on its own line, the state and "+ New product" on the next, chips in one sliding row.
      const bar = await page.evaluate(() => {
        const y = (s) => Math.round(document.querySelector(s).getBoundingClientRect().top);
        return { q: y('#pm-q'), state: y('#pm-state'), add: y('.pm-bar [data-pm-act="new"]'), catsH: Math.round(document.querySelector('#pm-cats').getBoundingClientRect().height) };
      });
      assert.ok(bar.q < bar.state && Math.abs(bar.state - bar.add) < 4, JSON.stringify(bar));
      assert.ok(bar.catsH < 60, `the category chips are one row (${bar.catsH})`);
      // A row (#295): the picture; the name, the price under it, the tags under that; «⋯» (44 × 44) at the row's end.
      // A row without a tag about 76 px high, with one tag about 95 px.
      const card = (id) => page.evaluate((x) => {
        const r = document.querySelector(`#pm-rows .pm-row[data-id="${x}"]`);
        const b = (s) => r.querySelector(s).getBoundingClientRect();
        const rtl = document.documentElement.dir === 'rtl';
        const acts = [...r.querySelectorAll('.pm-row-acts > *')];
        return {
          priceUnder: b('.pm-price').top >= b('.pm-row-title').bottom - 1, tagsUnder: b('.pm-pills').top >= b('.pm-price').bottom - 1,
          dotsAtEnd: rtl ? b('.pm-dots').left < b('.pm-price').left : b('.pm-dots').right > b('.pm-price').right,
          dots: [Math.round(b('.pm-dots').width), Math.round(b('.pm-dots').height)], acts: acts.length,
          line2: getComputedStyle(r.querySelector('.pm-line2')).display, h: Math.round(r.getBoundingClientRect().height), tags: r.querySelectorAll('.pm-pills .na-tag').length,
        };
      }, id);
      const tee = await card('tshirt');
      // (No «على الموقع» tag; an earlier step's change waiting to be approved may show one.)
      assert.deepStrictEqual({ ...tee, h: undefined, tags: undefined }, { priceUnder: true, tagsUnder: true, dotsAtEnd: true, dots: [44, 44], acts: 1, line2: 'none', h: undefined, tags: undefined });
      assert.ok(tee.tags ? tee.h >= 88 && tee.h <= 102 : tee.h >= 72 && tee.h <= 82, `a row with ${tee.tags} tag(s) (${tee.h})`);
      if (who === 'owner') {
        await searchFor(page, 'mug');
        const mug = await card('mug');
        assert.strictEqual(mug.tags, 1, '«من غير تكاليف»');
        assert.ok(mug.h >= 88 && mug.h <= 102, `a row with one tag (${mug.h})`);
        await page.fill('#pm-q', '');
        await page.waitForFunction(() => document.querySelectorAll('#pm-rows .pm-row').length === 50);
      }
      assert.strictEqual(await page.locator('#pm-rows .pm-row .btn:not(.pm-dots)').count(), 0);
      assert.deepStrictEqual(await small(page), []);
      assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] });
      await shot(page, `list-${label}-360-ar`);
      // "⋯" under the row, inside the screen; the needs chips filter; the next 50.
      await row(page, 'tshirt').locator('.pm-dots').click();
      await row(page, 'tshirt').locator('.pm-menu').waitFor({ state: 'visible' });
      assert.deepStrictEqual(await small(page), []);
      assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] });
      await shot(page, `list-${label}-360-ar-menu`);
      await page.keyboard.press('Escape');
      await page.click('#pm-miss [data-pm-need="photo"]');
      assert.deepStrictEqual((await rowIds(page)).sort(), ['kids-cap', 'steel-tumbler']);
      assert.deepStrictEqual(await small(page), []);
      assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] });
      await shot(page, `list-${label}-360-ar-needs`);
      await page.click('#pm-miss [data-pm-need="photo"]');
      await page.click('#pm-more button');
      assert.strictEqual((await rowIds(page)).length, 100);
      // A row near the bottom of the screen: its list opens upwards, clear of the bottom bar.
      const low = await page.evaluate(() => {
        const d = document.querySelector('#pm-rows .pm-row[data-id="mug"] .pm-dots');
        scrollBy(0, d.getBoundingClientRect().bottom - (innerHeight - document.getElementById('na-bottom').offsetHeight - 12));
        d.click();
        const m = d.closest('.pm-row').querySelector('.pm-menu').getBoundingClientRect();
        return { up: d.closest('.pm-row').querySelector('.pm-menu').classList.contains('is-up'), clear: m.top > 64 && m.bottom <= innerHeight - document.getElementById('na-bottom').offsetHeight };
      });
      assert.deepStrictEqual(low, { up: true, clear: true });
      await page.keyboard.press('Escape');
      await page.evaluate(() => scrollTo(0, 0));
      if (who === 'owner') {
        // Pause from the phone, behind «⋯» (#295): today's dialog with finger-size buttons, then «تراجع».
        await page.fill('#pm-q', 'cushion');
        await menuAct(page, 'cushion', 'pause');
        await page.waitForSelector('dialog.pm-dlg[open]');
        assert.deepStrictEqual(await small(page), []);
        assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] });
        await shot(page, 'list-owner-360-ar-pause');
        await page.click('dialog.pm-dlg [data-dlg-ok]');
        await waitToast(page, /اتوقف مؤقتًا/);
        assert.deepStrictEqual(await small(page), []);
        await shot(page, 'list-owner-360-ar-paused');
        await page.click('#toast-root .toast .toast-action');
        await waitToast(page, /رجع زي ما كان/);
        assert.strictEqual((await product('cushion')).status, 'live');
      }

      // The edit page: every group fits the phone, with nothing to tap under 44 px.
      await openProduct(page, 'tshirt');
      await shot(page, `editor-${label}-360-ar`);
      for (const g of ['basics', 'prices', 'options', 'avail', 'print', 'more']) {
        await group(page, g);
        assert.deepStrictEqual(await small(page), [], g);
        assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] }, g);
      }
      const chips = await page.evaluate(() => {
        const n = document.querySelector('#pm-groups');
        const on = n.querySelector('.na-chip.on').getBoundingClientRect();
        return { h: Math.round(n.getBoundingClientRect().height), slides: n.scrollWidth > n.clientWidth, onInView: on.left >= -1 && on.right <= innerWidth + 1 };
      });
      assert.ok(chips.h < 70 && chips.slides && chips.onInView, `the groups are one sliding row, the picked one in view (${JSON.stringify(chips)})`);
      // Something not saved (Management: a price; Catalogue: a colour): the Save bar sits just above the bottom bar.
      const sec = who === 'owner' ? 'prices' : 'colors';
      await group(page, who === 'owner' ? 'prices' : 'options');
      if (who === 'owner') await page.fill('#pm-f-basePrice', '480');
      else await page.click('#pm-sec-colors .pm-opt:nth-child(2) .pm-o-soldOut');
      // (the changed box in the middle of the screen: its section's end, and its Save, are far below)
      await page.evaluate((x) => document.querySelector(x).scrollIntoView({ block: 'center' }), who === 'owner' ? '#pm-f-basePrice' : '#pm-sec-colors .pm-opt:nth-child(2)');
      await page.waitForTimeout(150);
      const foot = await footOf(page, sec);
      assert.deepStrictEqual([foot.on, foot.sticky, foot.inView], [true, true, true], JSON.stringify(foot));
      assert.ok(foot.floor - foot.bottom < 3, `the Save bar sits on the bottom bar (${JSON.stringify(foot)})`);
      assert.match(plain(await page.textContent(`#pm-sec-${sec} .pm-sec-foot`)), who === 'owner' ? /^لسه ما اتحفظشتراجعحفظ$/ : /^لسه ما اتبعتش.*تراجعابعت للإدارة$/);
      assert.strictEqual(await page.locator('#pm-groups .pm-dot').count(), 1);
      assert.deepStrictEqual(await small(page), []);
      assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] });
      await shot(page, `editor-${label}-360-ar-unsaved`);
      // Leaving asks in the page.
      await page.evaluate(() => scrollTo(0, 0));
      await page.click('#pm-ehead [data-pm-act="back"]');
      await page.waitForSelector('dialog.pm-ask[open]');
      assert.deepStrictEqual(await small(page), []);
      assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] });
      await shot(page, `editor-${label}-360-ar-leave`);
      assert.match(await answer(page, true), /تخرج من غير حفظ؟/);
      await page.waitForSelector('#pm-rows .pm-row');
      await noKeys(page);
      await done(page, ctx, `phone, ${who}`);
    } catch (e) {
      await shot(page, `FAILED-phone-${who}`);
      await ctx.close();
      throw e;
    }
  }
});

test('360 px without the phone emulation (the browser cannot widen the page to hide what sticks out): nothing wider than the window', { timeout: 120000 }, async () => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  try {
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
    await goTab(page, 'products');
    await page.waitForSelector('#pm-rows .pm-row');
    assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] });
    await page.click('#pm-miss [data-pm-need="cost"]');
    assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] }, 'rows with many tags');
    await openProduct(page, 'kids-cap');
    for (const g of ['basics', 'prices', 'options', 'avail', 'print', 'more']) {
      await group(page, g);
      assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] }, g);
    }
    await done(page, ctx, '360 px, no emulation');
  } catch (e) {
    await shot(page, 'FAILED-360-plain');
    await ctx.close();
    throw e;
  }
});

// ---------- The UI/UX review of stage 4 (#124) ----------
/** Where a row's open "⋯" list sits against its own button: the gap under / above it, and its far edge against the button's. */
const menuAt = (page, id) => page.evaluate((x) => {
  const r = document.querySelector(`#pm-rows .pm-row[data-id="${x}"]`);
  const d = r.querySelector('.pm-dots').getBoundingClientRect();
  const m = r.querySelector('.pm-menu').getBoundingClientRect();
  const rtl = document.documentElement.dir === 'rtl';
  return { up: r.querySelector('.pm-menu').classList.contains('is-up'), gapUnder: Math.round(m.top - d.bottom), gapAbove: Math.round(d.top - m.bottom), edge: Math.round(rtl ? m.left - d.left : d.right - m.right) };
}, id);
/** Scroll a row's "⋯" to just above the phone's bottom bar (or the window's bottom) and open its list. */
async function openLowMenu(page, id) {
  await page.evaluate((x) => {
    const d = document.querySelector(`#pm-rows .pm-row[data-id="${x}"] .pm-dots`);
    const bar = document.getElementById('na-bottom');
    scrollBy(0, d.getBoundingClientRect().bottom - (innerHeight - ((bar && bar.offsetHeight) || 0) - 14));
  }, id);
  await row(page, id).locator('.pm-dots').click();
  await row(page, id).locator('.pm-menu').waitFor({ state: 'visible' });
}
async function signInAs(username, pass, { lang = 'ar', width = 1366 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#username', username);
  await page.fill('#password', pass);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'products');
  await page.waitForSelector('#pm-rows .pm-row');
  return { ctx, page };
}
const toastCount = (page) => page.locator('#toast-root .toast').count();
/** Search, and wait for the product's row (with only a few others). */
const searchFor = async (page, q, id = q) => {
  await page.fill('#pm-q', q);
  await page.waitForFunction((x) => document.querySelector(`#pm-rows .pm-row[data-id="${x}"]`) && document.querySelectorAll('#pm-rows .pm-row').length < 10, id);
};
// (Does the server name the people with the list, GET /api/admin/catalog `people`? It needs src/app.js: see whoName.)
let PEOPLE_SENT = null;

test('#124, computer, Arabic and English: "⋯" on its own button, «آخر تعديل» by name, needs that follow the search, the check offered, one message at a time', { timeout: 300000 }, async () => {
  // A Management member with her own sign-in, and a Catalogue change approved: «آخر تعديل» names the person.
  const m = await asOwner('/api/admin/staff', 'POST', { username: 'nadia', name: 'Nadia نادية', roles: ['owner'] });
  const set = await post('/api/admin/setup', { token: new URL(m.setupLink, srv.base).searchParams.get('setup'), password: 'nadia-long-password' });
  assert.strictEqual(set.status, 200, await set.clone().text());
  const nadiaToken = (await (await post('/api/admin/login', { username: 'nadia', password: 'nadia-long-password' })).json()).token;
  const own = await call('/api/admin/catalog/hoodie', 'PUT', { lowStockAt: 4 }, nadiaToken);
  assert.strictEqual(own.status, 200, await own.clone().text());
  const asked = await call('/api/admin/catalog/apron', 'PUT', { description: { en: 'An apron for the kitchen.', ar: 'مريلة للمطبخ.' } }, karimToken);
  assert.strictEqual(asked.status, 202, await asked.clone().text());
  await asOwner(`/api/admin/approvals/${(await asked.json()).approval.id}/approve`, 'POST', {});
  assert.strictEqual((await product('hoodie')).updatedBy, 'nadia', 'the server keeps the sign-in name');
  assert.strictEqual((await product('apron')).updatedBy, 'karim');
  PEOPLE_SENT = Boolean((await asOwner('/api/admin/catalog')).people);

  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await signIn('owner', { lang });
    const n = (v) => (lang === 'ar' ? ar(v) : String(v));
    try {
      // 1. "⋯": under its own button, 5 px from it, its far edge with the button's; near the window's bottom, above it.
      await row(page, 'tshirt').locator('.pm-dots').click();
      let at = await menuAt(page, 'tshirt');
      assert.ok(!at.up && Math.abs(at.gapUnder - 5) <= 1 && Math.abs(at.edge) <= 1, JSON.stringify(at));
      await page.keyboard.press('Escape');
      const ids = await rowIds(page);
      await openLowMenu(page, ids[ids.length - 1]);
      at = await menuAt(page, ids[ids.length - 1]);
      assert.ok(at.up && Math.abs(at.gapAbove - 5) <= 1 && Math.abs(at.edge) <= 1, JSON.stringify(at));
      await page.keyboard.press('Escape');
      await page.evaluate(() => scrollTo(0, 0));

      // 9. «محتاجة نظرة»: the counts follow the search (six without costs in all; the mug alone when it is searched).
      const need = (k) => page.locator(`#pm-miss [data-pm-need="${k}"] small`).textContent();
      assert.strictEqual(await need('cost'), n(6));
      await page.fill('#pm-q', 'mug');
      await page.waitForFunction(() => document.querySelectorAll('#pm-rows .pm-row').length < 10);
      assert.strictEqual(await need('cost'), n(1));
      assert.strictEqual(await page.locator('#pm-miss [data-pm-need="check"]').count(), 0, 'no tumbler in this search');
      await searchFor(page, 'tumbler', 'steel-tumbler');
      assert.strictEqual(await need('check'), n(1));

      // 8. «اظهره على الموقع» on the tumbler whose dimensions aren't checked: Management is offered the check.
      await menuAct(page, 'steel-tumbler', 'show');
      const q = await answer(page, true);
      assert.match(q, lang === 'ar' ? /^راجع المقاسات الأولمقاسات المنتج ده لسه ما اتراجعتش\. أول ما تراجعها، يقدر يظهر على الموقع\. ?إلغاءافتح المراجعة$/
        : /^Check the dimensions firstThis product's dimensions aren't checked yet\. Once you check them, it can be shown in the shop\. ?CancelOpen the check$/);
      await page.waitForSelector('.pm-edit[data-grp="print"] #pm-sec-measure');
      assert.strictEqual(await page.isVisible('#pm-sec-measure'), true);
      assert.strictEqual(await page.locator('#toast-root .toast.error').count(), 0, 'no error');
      // 7. The banner says where the check is: «الطباعة» (not «المقاسات», which reads as the sizes' «الألوان والمقاسات»).
      assert.strictEqual(plain(await page.textContent('.dw-banner-note')), lang === 'ar'
        ? 'منتج جديد من المقاسات: الإدارة تراجع المقاسات الأول (في «الطباعة»)، وبعدين يقدر يظهر على الموقع.'
        : 'New product from measurements: Management checks its dimensions first (in Printing), then it can be shown in the shop.');
      assert.strictEqual((await product('steel-tumbler')).status, 'hidden', 'still not in the shop');
      await page.click('#pm-ehead [data-pm-act="back"]');
      await page.waitForSelector('#pm-rows .pm-row');

      // 2. «آخر تعديل»: Management (her own sign-in too) is «الإدارة»; a team member by their name, not the sign-in name.
      await openProduct(page, 'hoodie');
      assert.match(plain(await page.textContent('#pm-ehead')), lang === 'ar' ? /آخر تعديل: الإدارة، / : /Last change: Management · /);
      assert.doesNotMatch(plain(await page.textContent('#pm-ehead')), /nadia/i);
      await page.click('#pm-ehead [data-pm-act="back"]');
      await page.waitForSelector('#pm-rows .pm-row');
      await openProduct(page, 'apron');
      assert.match(plain(await page.textContent('#pm-ehead')), lang === 'ar' ? /آخر تعديل: Karim كريم، / : /Last change: Karim كريم · /);
      // (the product's history: the same names)
      await group(page, 'more');
      assert.match(plain(await page.textContent('#pm-plog')), /Karim كريم/);
      assert.doesNotMatch(plain(await page.textContent('#pm-plog')), /\bkarim\b/);
      await page.click('#pm-ehead [data-pm-act="back"]');
      await page.waitForSelector('#pm-rows .pm-row');

      // 6. A paused product's tag: «موقوف مؤقتًا، …» in Arabic (a «·» there reads as the zero «٠»).
      await searchFor(page, 'sweatshirt');
      assert.strictEqual(plain(await row(page, 'sweatshirt').locator('.pm-pill-hidden').textContent()), lang === 'ar' ? 'موقوف مؤقتًا، مش موسمه' : 'Paused · Out of season');

      // 11. One message at a time (the one before goes, with its «تراجع»), and none left on another screen.
      if (lang === 'ar') {
        for (const id of ['cushion', 'poster']) {
          await searchFor(page, id);
          await menuAct(page, id, 'pause');
          await page.click('dialog.pm-dlg [data-dlg-ok]');
          await page.waitForSelector('dialog.pm-dlg', { state: 'detached' });
          await waitToast(page, new RegExp(`${(await product(id)).name.ar}.*اتوقف مؤقتًا`));
        }
        assert.strictEqual(await toastCount(page), 1, 'the message with «تراجع» went when the next came');
        assert.ok(plain(await page.textContent('#toast-root .toast')).includes((await product('poster')).name.ar));
        await goTab(page, 'today');
        assert.strictEqual(await toastCount(page), 0, 'another screen: no old messages');
        await goTab(page, 'products');
        for (const id of ['cushion', 'poster']) await asOwner(`/api/admin/catalog/${id}`, 'PUT', { status: 'live' });
      }
      await noKeys(page);
      await done(page, ctx, `#124 computer ${lang}`);
    } catch (e) {
      await shot(page, `FAILED-124-computer-${lang}`);
      await ctx.close();
      throw e;
    }
  }
  // Her own sign-in reads the same: «الإدارة».
  const { ctx, page } = await signInAs('nadia', 'nadia-long-password');
  try {
    await openProduct(page, 'hoodie');
    assert.match(plain(await page.textContent('#pm-ehead')), /آخر تعديل: الإدارة، /);
    await done(page, ctx, '#124 nadia');
  } catch (e) {
    await ctx.close();
    throw e;
  }
});

test('#124, Catalogue: «اظهره على الموقع» on unchecked dimensions still says only Management can check them', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('karim');
  try {
    await searchFor(page, 'tumbler', 'steel-tumbler');
    await menuAct(page, 'steel-tumbler', 'show');
    await waitToast(page, /الإدارة بس اللي تقدر تراجعها/);
    assert.strictEqual(await page.locator('dialog.pm-ask').count(), 0);
    await done(page, ctx, '#124 catalogue');
  } catch (e) {
    await ctx.close();
    throw e;
  }
});

test('#124, Catalogue: «آخر تعديل» by name for Catalogue too (once the server sends the names with the list)', { timeout: 120000 }, async (t) => {
  if (!PEOPLE_SENT) return t.skip('GET /api/admin/catalog sends no `people` yet (src/app.js, owned by the main session)');
  const { ctx, page } = await signIn('karim');
  try {
    await openProduct(page, 'hoodie');
    assert.match(plain(await page.textContent('#pm-ehead')), /آخر تعديل: الإدارة، /);
    await page.click('#pm-ehead [data-pm-act="back"]');
    await page.waitForSelector('#pm-rows .pm-row');
    await openProduct(page, 'apron');
    assert.match(plain(await page.textContent('#pm-ehead')), /آخر تعديل: Karim كريم، /);
    await done(page, ctx, '#124 catalogue names');
  } catch (e) {
    await ctx.close();
    throw e;
  }
  return undefined;
});

test('#124, Arabic, 360 px phone: "⋯" on its own button above the bottom bar, «آخر تعديل» by name, needs that follow the search, Catalogue\'s sent bar and message', { timeout: 300000 }, async () => {
  {
    const { ctx, page } = await signIn('owner', { width: 360 });
    try {
      // 1. The fifth row's "⋯" just above the bottom bar: its list opens upwards, 5 px above its own button (it was
      // placed by the whole card, 66 px up, under the "⋯" of the product above).
      const ids = await rowIds(page);
      await openLowMenu(page, ids[4]);
      const at = await menuAt(page, ids[4]);
      assert.ok(at.up && Math.abs(at.gapAbove - 5) <= 1 && Math.abs(at.edge) <= 1, JSON.stringify(at));
      assert.deepStrictEqual(await small(page), []);
      assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] });
      await shot(page, 'p124-menu-360-ar');
      await page.keyboard.press('Escape');
      // ... and a row high on the screen: under its button.
      await page.evaluate(() => scrollTo(0, 0));
      await row(page, 'tshirt').locator('.pm-dots').click();
      const under = await menuAt(page, 'tshirt');
      // (Under its button when the list fits there; with the 44 px items of #295 it may not, and opens up: 5 px either way.)
      assert.ok((under.up ? Math.abs(under.gapAbove - 5) <= 1 : Math.abs(under.gapUnder - 5) <= 1) && Math.abs(under.edge) <= 1, JSON.stringify(under));
      await page.keyboard.press('Escape');
      // 9. The needs chips follow the search.
      await page.fill('#pm-q', 'mug');
      await page.waitForFunction(() => document.querySelectorAll('#pm-rows .pm-row').length < 10);
      assert.strictEqual(await page.locator('#pm-miss [data-pm-need="cost"] small').textContent(), '١');
      // 2. «آخر تعديل» names the person.
      await openProduct(page, 'apron');
      assert.match(plain(await page.textContent('#pm-ehead')), /آخر تعديل: Karim كريم، /);
      assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] });
      await done(page, ctx, '#124 phone owner');
    } catch (e) {
      await shot(page, 'FAILED-124-phone-owner');
      await ctx.close();
      throw e;
    }
  }
  {
    // 4 and 5. Catalogue sends a change: the dark message with «طلباتي»; the status line above a full-width button.
    const { ctx, page } = await signIn('karim', { width: 360 });
    try {
      await openProduct(page, 'tshirt');
      await group(page, 'options');
      await page.click('#pm-sec-colors .pm-opt:nth-child(2) .pm-o-soldOut');
      await page.click('[data-pm-save="colors"]');
      await waitToast(page, /اتبعت للإدارة للموافقة/);
      await page.waitForSelector('#pm-sec-colors .pm-dirty.pm-waiting:not([hidden])');
      await page.waitForTimeout(250);
      const bar = await page.evaluate(() => {
        const f = document.querySelector('#pm-sec-colors .pm-sec-foot');
        const st = f.querySelector('.pm-dirty').getBoundingClientRect();
        const b = f.querySelector('[data-pm-save]').getBoundingClientRect();
        const pad = parseFloat(getComputedStyle(f).paddingLeft) + parseFloat(getComputedStyle(f).paddingRight);
        const ts = document.querySelector('#toast-root .toast-pending').getBoundingClientRect();
        return { above: st.bottom <= b.top, full: Math.abs(b.width - (f.clientWidth - pad)) < 2, oneLine: b.height < 48, clear: ts.bottom <= st.top + 1 };
      });
      assert.deepStrictEqual(bar, { above: true, full: true, oneLine: true, clear: true });
      assert.strictEqual(plain(await page.textContent('#toast-root .toast-pending .toast-action')), 'طلباتي');
      const colours = await page.evaluate(() => {
        const x = document.createElement('div');
        x.style.color = 'var(--ink)';
        document.body.append(x);
        const ink = getComputedStyle(x).color;
        x.remove();
        return { ink, msg: getComputedStyle(document.querySelector('#toast-root .toast-pending')).backgroundColor };
      });
      assert.strictEqual(colours.msg, colours.ink, 'the dashboard\'s dark message, as approved');
      assert.deepStrictEqual(await small(page), []);
      assert.deepStrictEqual(await overflow(page), { scroll: 0, out: [] });
      await shot(page, 'p124-catalogue-sent-360-ar');
      // «طلباتي» opens My requests (nothing unsaved: nothing asked), and the message goes.
      await page.click('#toast-root .toast-pending .toast-action');
      await page.waitForSelector('#tab-approvals:not([hidden])');
      assert.strictEqual(await toastCount(page), 0);
      await done(page, ctx, '#124 phone catalogue');
    } catch (e) {
      await shot(page, 'FAILED-124-phone-catalogue');
      await ctx.close();
      throw e;
    }
  }
});
