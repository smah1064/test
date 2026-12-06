'use strict';

// «المخزن» → «الأماكن» in the browser against a real server (public/js/admin-warehouse-places.js; picture pl-2, approved
// with the places pictures on 3 Dec 2026, W-90): Management opens «⚙️ الأماكن» (one place: no switcher, only that
// button), adds a place (the switcher appears with «كل الأماكن» and both places), renames today's warehouse (the line
// saying only the name changed; the switcher follows), makes the new place the production place and back (asked first,
// with W-90 point 2), archives the empty one (asked first; the switcher goes away, the place is folded at the bottom);
// «أرشف» stays off with its reason where the place holds stock or makes the orders; the link opens «الفريق والصلاحيات»;
// a storekeeper has no «⚙️ الأماكن» and the server refuses him. Arabic and English; a phone never goes sideways; no page
// errors. WH_SHOTS=<dir> saves the pictures (ar 1366, ar 360, en 1366, en 360).
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot'); // (the docs' pictures)

const SHOTS = process.env.WH_SHOTS || '';
const shot = async (page, name) => { if (SHOTS) await wholePage(page, path.join(SHOTS, `${name}.png`)); };

let srv;
let browser;
let token;
const ids = {};
const pw = (who) => `${who}-long-password-2026`;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const call = (url, method, body, tk) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, token)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
async function addMember(username, name, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles });
  await post('/api/admin/setup', { token: new URL(r.setupLink, srv.base).searchParams.get('setup'), password: pw(username) });
  return r.user.id;
}
const placesNow = () => asOwner('/api/admin/warehouse/places');

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  ids.mahmoud = await addMember('mahmoud', 'محمود حسن', ['warehouse']);
  ids.karim = await addMember('karim', 'كريم عادل', ['warehouse']);
  ids.ahmed = await addMember('ahmed', 'أحمد فوزي', ['operations']);
  await asOwner(`/api/admin/warehouse/cover/${ids.ahmed}`, 'PUT', { issue: true });
  // Stock at today's warehouse: 35 cartons at EGP 4 (its «أرشف» stays off: it holds stock).
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'Nile Supplies Co.' })).id;
  const carton = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'Small carton 20x20', unit: 'piece', kind: 'packaging', lowAt: 10, suppliers: [{ partyId: sup, price: 4 }] })).item;
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: carton.lines.map((l) => ({ materialId: carton.id, variantId: l.id, counted: 35, unitCost: 4 })) });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who = 'owner', width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : pw(who));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .wnums');
  return { ctx, page };
}
const BODY = '#wh-root [data-wh-part="places"]';
async function openPlaces(page) {
  await page.click('#wh-root .pl-manage[data-wh-view="places"]');
  await page.waitForSelector(`${BODY} .pl-pc .pl-pc-card`);
}
const txt = (page, sel) => page.locator(sel).first().innerText().then((s) => s.replace(/\s+/g, ' ').trim());
const cards = (page) => page.locator(`${BODY} .pl-pc-card`).count();
/** Answers the page's own question (never a browser box): its words, then «ok». */
async function confirm(page, words) {
  await page.waitForSelector('dialog.ask-form[open]');
  assert.match(await txt(page, 'dialog.ask-form'), words);
  await page.click('dialog.ask-form button[value="ok"]');
  await page.waitForSelector('dialog.ask-form', { state: 'detached' });
}
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('Management: adds a place, renames «المخزن», moves the production place and back, archives the empty one', async () => {
  const { ctx, page } = await open();
  // One place: no switcher, only «⚙️ الأماكن».
  assert.strictEqual(await page.locator('#wh-root .pl-bar.solo .pl-manage').count(), 1);
  assert.strictEqual(await page.locator('#wh-root .pl-chip').count(), 0);
  await openPlaces(page);
  assert.match(await txt(page, '#wh-root .wh-leadbox'), /أماكننا اللي بنخزّن فيها/);
  assert.strictEqual(await cards(page), 1);
  const main = `${BODY} [data-pc-place="main"]`;
  assert.ok(await page.locator(`${main} [data-pc-archive]`).isDisabled());
  assert.match(await txt(page, `${main} [data-pc-why]`), /مينفعش يتأرشف: فيه بضاعة، وهو المكان الوحيد المفتوح عندنا\./);
  assert.match(await txt(page, `${main} [data-pc-holds]`), /صنف واحد.*الكمية كلها: ٣٥.*١٤٠.*الإدارة والحسابات بس/);
  assert.match(await txt(page, main), /أمين المخزن: كريم عادل/, 'no places ticked yet: everyone works in the production place');
  assert.match(await txt(page, main), /بيغطي لما يغيب: أحمد فوزي/);
  assert.strictEqual(await page.locator(`${BODY} .pl-pc-renamed`).count(), 0);

  // ➕ A place: nothing typed, nothing sent; then both names and the address.
  await page.click(`${BODY} [data-pc-add] button[type="submit"]`);
  await page.waitForSelector('#toast-root :text("اكتب اسم المكان")');
  await page.fill('#pl-pc-add-ar', 'مخزن مدينة نصر');
  await page.fill('#pl-pc-add-en', 'Nasr City store');
  await page.fill('#pl-pc-add-address', 'مدينة نصر، مكرم عبيد');
  await page.click(`${BODY} [data-pc-add] button[type="submit"]`);
  await page.waitForFunction(() => document.querySelectorAll('#wh-root .pl-pc-card').length === 2);
  const nasr = (await placesNow()).list.find((p) => p.name.en === 'Nasr City store');
  assert.ok(nasr && nasr.id.startsWith('p-'));
  ids.nasr = nasr.id;
  const card2 = `${BODY} [data-pc-place="${ids.nasr}"]`;
  assert.match(await txt(page, card2), /📍 مخزن مدينة نصر.*بالإنجليزي: Nasr City store · مدينة نصر، مكرم عبيد/);
  assert.match(await txt(page, `${card2} [data-pc-holds]`), /فاضي/);
  assert.strictEqual(await page.inputValue('#pl-pc-add-ar'), '', 'the form starts over');
  // The switcher is there now: «كل الأماكن» and both places, ⭐ on today's warehouse.
  assert.strictEqual(await page.locator('#wh-root .pl-bar:not(.solo) .pl-chip').count(), 3);
  assert.strictEqual(await page.locator('#wh-root .pl-chip[data-wh-place="main"] .pl-star').count(), 1);
  // Karim works at Nasr City (ticked in «الفريق والصلاحيات»; here by the server): the page shows him there.
  await asOwner(`/api/admin/warehouse/places-of/${ids.karim}`, 'PUT', { places: [ids.nasr] });
  await openPlaces(page);
  assert.match(await txt(page, card2), /أمين المخزن: كريم عادل/);
  assert.doesNotMatch(await txt(page, main), /كريم عادل/);
  assert.match(await txt(page, `${BODY} [data-pc-worker="${ids.karim}"]`), /كريم عادل أمين المخزن 📍 مخزن مدينة نصر/);
  assert.match(await txt(page, `${BODY} [data-pc-worker="${ids.mahmoud}"]`), /محمود حسن أمين المخزن 📍 المخزن/);

  // ✏️ «المخزن» renamed: the line saying only the name changed; the switcher follows.
  await page.click(`${main} [data-pc-rename="main"]`);
  await page.waitForSelector(`${main} form[data-pc-edit="main"]`);
  assert.strictEqual(await page.inputValue('#pl-pc-ed-ar'), 'المخزن');
  await page.fill('#pl-pc-ed-ar', 'المخزن الرئيسي');
  await page.fill('#pl-pc-ed-en', 'Main warehouse');
  await page.fill('#pl-pc-ed-address', 'المعادي، شارع ٩');
  await page.click(`${main} form[data-pc-edit] button[type="submit"]`);
  await page.waitForSelector(`${BODY} .pl-pc-renamed`);
  assert.match(await txt(page, `${BODY} .pl-pc-renamed`), /«المخزن» القديم بقى اسمه «المخزن الرئيسي»: الاسم بس اللي اتغيّر/);
  assert.strictEqual(await page.locator(`${main} form[data-pc-edit]`).count(), 0);
  assert.match(await txt(page, '#wh-root .pl-chip[data-wh-place="main"]'), /المخزن الرئيسي/);
  assert.doesNotMatch(await txt(page, BODY), /[٠-٩] ·|· [٠-٩]/);
  await shot(page, 'places-ar-1366');

  // ⭐ The new place makes the orders (asked first: reservations already made stay), then back.
  await page.click(`${card2} [data-pc-prod="${ids.nasr}"]`);
  await confirm(page, /تخلّي «.*مخزن مدينة نصر.*» مكان التسليم؟.*اللي اتحجز قبل كده بيفضل محجوز في مكانه ويتسلّم منه للمطبعة\/الورشة، والحجز الجديد بيروح/);
  await page.waitForSelector(`${card2} [data-pc-is-prod]`);
  assert.strictEqual((await placesNow()).production, ids.nasr);
  assert.match(await txt(page, `${main} [data-pc-why]`), /مينفعش يتأرشف: فيه بضاعة\./, 'main: only its stock now');
  assert.match(await txt(page, `${card2} [data-pc-why]`), /هو مكان التسليم \(خلّي مكان تاني مكان التسليم الأول\)/);
  assert.strictEqual(await page.locator(`#wh-root .pl-chip[data-wh-place="${ids.nasr}"] .pl-star`).count(), 1, 'the switcher\'s ⭐ moved');
  // (Nobody ticked to a place works in the production place, src/wh-places.js scopeOf: Mahmoud follows it.)
  assert.match(await txt(page, card2), /أمين المخزن: محمود حسن/);
  assert.match(await txt(page, main), /أمين المخزن: محدش/);
  assert.match(await txt(page, card2), /بيغطي لما يغيب: أحمد فوزي/, 'no places ticked: the cover follows the production place');
  // (Asked and said no: nothing changes.)
  await page.click(`${main} [data-pc-prod="main"]`);
  await page.waitForSelector('dialog.ask-form[open]');
  await page.click('dialog.ask-form [data-ask-close]');
  assert.strictEqual((await placesNow()).production, ids.nasr);
  await page.click(`${main} [data-pc-prod="main"]`);
  await confirm(page, /تخلّي «.*المخزن الرئيسي.*» مكان التسليم؟/);
  await page.waitForSelector(`${main} [data-pc-is-prod]`);
  assert.strictEqual((await placesNow()).production, 'main');

  // 🗄️ The empty place archived (asked first): the switcher goes away; the place is folded at the bottom.
  assert.ok(!(await page.locator(`${card2} [data-pc-archive]`).isDisabled()));
  assert.strictEqual(await page.locator(`${card2} [data-pc-why]`).count(), 0);
  await page.click(`${card2} [data-pc-archive]`);
  await confirm(page, /تأرشف «.*مخزن مدينة نصر.*»؟/);
  await page.waitForFunction(() => document.querySelectorAll('#wh-root .pl-pc-card').length === 1);
  assert.strictEqual(await page.locator('#wh-root .pl-chip').count(), 0);
  assert.strictEqual(await page.locator('#wh-root .pl-bar.solo .pl-manage').count(), 1);
  assert.match(await txt(page, `${BODY} .pl-pc-arch summary`), /أماكن متأرشفة \(١\)/);
  await page.click(`${BODY} .pl-pc-arch summary`);
  assert.match(await txt(page, `${BODY} [data-pc-gone="${ids.nasr}"]`), /مخزن مدينة نصر/);
  const after = await placesNow();
  assert.ok(after.list.find((p) => p.id === ids.nasr).archived);
  assert.deepStrictEqual(after.workers.find((w) => w.id === ids.karim).places, [], 'his ticks went with it');

  // The link to «الفريق والصلاحيات».
  await page.click(`${BODY} [data-pc-team]`);
  await page.waitForSelector('#tab-staff:not([hidden])');
  assert.deepStrictEqual(page.boxes, [], 'no browser boxes');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('two places on a phone and in English: the picture\'s layout, nothing goes sideways', async () => {
  // (As the first test left it: «المخزن» renamed, one place archived; then a second place again, with Karim there.)
  await asOwner('/api/admin/warehouse/places/main', 'PUT', { name: { ar: 'المخزن الرئيسي', en: 'Main warehouse' }, address: 'المعادي، شارع ٩' });
  const r = await asOwner('/api/admin/warehouse/places', 'POST', { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' }, address: 'مدينة نصر، مكرم عبيد' });
  ids.nasr2 = r.added;
  await asOwner(`/api/admin/warehouse/places-of/${ids.karim}`, 'PUT', { places: [ids.nasr2] });
  await asOwner(`/api/admin/warehouse/places-of/${ids.mahmoud}`, 'PUT', { places: ['main'] });
  for (const [lang, width] of [['ar', 360], ['en', 1366], ['en', 360], ['ar', 1366]]) {
    const { ctx, page } = await open({ lang, width });
    await openPlaces(page);
    assert.strictEqual(await cards(page), 2, `${lang} ${width}`);
    const text = await txt(page, BODY);
    if (lang === 'en') {
      assert.match(text, /The old “Warehouse” is now named “Main warehouse”: only the name changed, no number did\./);
      assert.match(text, /In Arabic: المخزن الرئيسي · Maadi|In Arabic: المخزن الرئيسي/);
      assert.match(text, /Can’t be archived: it holds stock, and it is the sending place \(make another place the sending place first\)\./);
      assert.match(text, /Archived places \(1\)/);
      assert.doesNotMatch(text, /[«»]/);
    } else {
      assert.match(text, /مينفعش يتأرشف: فيه بضاعة، وهو مكان التسليم/);
      assert.doesNotMatch(text, /[٠-٩] ·|· [٠-٩]/);
    }
    // Nothing sideways; every card inside the screen; the buttons big enough to tap.
    assert.ok(await sideways(page) <= 1, `${lang} ${width}: ${await sideways(page)}px sideways`);
    const over = await page.$$eval('#wh-root .wcard, #wh-root .rule, #wh-root .pl-pc-arch', (els) => els.filter((e) => { const b = e.getBoundingClientRect(); return b.right > window.innerWidth + 1 || b.left < -1; }).length);
    assert.strictEqual(over, 0, `${lang} ${width}: past the edge`);
    const small = await page.$$eval(`${BODY} .pl-pc-acts .btn, ${BODY} .pl-pc-formacts .btn`, (els) => els.filter((e) => e.getBoundingClientRect().height < 40).length);
    assert.strictEqual(small, 0, 'buttons at least 40 px');
    if (width < 1000) {
      // (On a phone the place's three buttons share the row; the reason sits under them.)
      const why = await page.$eval(`${BODY} [data-pc-place="main"] [data-pc-why]`, (e) => e.getBoundingClientRect().width);
      assert.ok(why > 200);
    }
    await shot(page, `places-${lang}-${width}`);
    assert.deepStrictEqual(page.errors, [], `${lang} ${width}`);
    await ctx.close();
  }
});

test('a storekeeper has no «⚙️ الأماكن», and the server refuses him the places', async () => {
  const { ctx, page } = await open({ who: 'mahmoud' });
  assert.strictEqual(await page.locator('#wh-root [data-wh-view="places"]').count(), 0);
  // (Even asked for directly, the part is Management's: the home stays.)
  await page.evaluate(() => window.AdminWarehouse.open('places'));
  await page.waitForSelector('#wh-root [data-wh-part="home"]');
  const tk = (await (await post('/api/admin/login', { username: 'mahmoud', password: pw('mahmoud') })).json()).token;
  assert.strictEqual((await call('/api/admin/warehouse/places', 'GET', null, tk)).status, 403);
  assert.strictEqual((await call('/api/admin/warehouse/places', 'POST', { name: { ar: 'س', en: 'S' } }, tk)).status, 403);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
