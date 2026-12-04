'use strict';

// The places ticked per person in «الفريق والصلاحيات» (public/js/admin-staff.js; picture pl-7, W-83 and W-90 points 4–5),
// in the browser against a real server. With one place of ours the screen is as before (no places anywhere). Management
// adds a second place («الأماكن», POST /api/admin/warehouse/places), and the team screen shows «مين عنده الدور ده،
// وفين»: Karim's card open, the production place ticked for him by default (none ticked yet, with a line saying so),
// a tick saved at once (the server keeps it), what he then sees in «المخزن» (the place switcher); unticking his last
// place is refused by the server, said under him, and his box stays ticked. Mahmoud's card closed, his places as chips
// that tick too. The role's rule line. The Operations cover with his own places once his switch is on (none: the
// production place). «بيشوفوا كل الأماكن»: Finance by name and Management. A protected Management account with the
// storekeeper's role shows no boxes. Both languages; a phone never goes sideways; no page errors.
// Screenshots (ar 1366, ar 360, en 1366) go to $WH_SHOTS if set.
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
const ids = {};
const PEOPLE = {
  ezzat: { name: 'عزت', roles: ['owner', 'warehouse'] },
  karim: { name: 'كريم عادل', roles: ['warehouse'] },
  mahmoud: { name: 'محمود حسن', roles: ['warehouse'] },
  ahmed: { name: 'أحمد فوزي', roles: ['operations'] },
  mona: { name: 'منى سمير', roles: ['finance'] },
};
const pw = (who) => `${who}-long-password-2026`;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const call = (url, method, body, tk) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, token)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const ticks = () => asOwner('/api/admin/warehouse/ticks');
const placesOf = async (who) => { const r = await ticks(); return [...r.storekeepers, ...r.cover].find((x) => x.id === ids[who]).places; };

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const [who, p] of Object.entries(PEOPLE)) {
    const r = await asOwner('/api/admin/staff', 'POST', { name: p.name, username: who, roles: p.roles });
    ids[who] = r.user.id;
    await post('/api/admin/setup', { token: new URL(r.setupLink, srv.base).searchParams.get('setup'), password: pw(who) });
  }
  browser = await loadPlaywright().chromium.launch();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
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
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'staff');
  await page.waitForSelector('#st-wh [data-st-wh-ticks] [data-st-wh-tick]');
  return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) await wholePage(page, path.join(SHOTS, name)); };
const keeper = (who) => `#st-wh [data-st-wh-where] [data-st-wh-keeper="${ids[who]}"]`;
const box = (who, place) => `${keeper(who)} input[data-st-wh-pl="${place}"]`;
const chip = (scope, who, place) => `${scope} [data-st-wh-pl-who="${ids[who]}"][data-st-wh-pl="${place}"]`;
const idle = (page) => page.waitForFunction(() => !document.querySelector('#st-wh [aria-busy="true"], #st-wh input[data-st-wh-pl]:disabled'));
let nasr = '';

test('one place: the screen as before, nothing about places', async () => {
  const { ctx, page } = await open();
  assert.strictEqual(await page.locator('#st-wh [data-st-wh-where], #st-wh [data-st-wh-all], #st-wh [data-st-wh-pl], #st-wh .pl-tk-rule').count(), 0);
  assert.strictEqual(await page.locator('#st-wh [data-st-wh-who]').count(), 1, '«مين عنده الدور ده» as today');
  assert.doesNotMatch(await page.textContent('#st-wh'), /وفين|الأماكن/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('two places: Management ticks a storekeeper\'s places, each saved at once; his last place is refused and stays ticked', async () => {
  // Management names today's warehouse and adds a second place («الأماكن»).
  await asOwner('/api/admin/warehouse/places/main', 'PUT', { name: { en: 'Main warehouse', ar: 'المخزن الرئيسي' }, address: 'المعادي، شارع ٩' });
  const r = await asOwner('/api/admin/warehouse/places', 'POST', { name: { en: 'Nasr City store', ar: 'مخزن مدينة نصر' }, address: 'مدينة نصر، مكرم عبيد' });
  nasr = r.added;
  assert.ok(nasr);
  // Mahmoud works at Main (ticked), Karim has none ticked yet.
  await asOwner(`/api/admin/warehouse/places-of/${ids.mahmoud}`, 'PUT', { places: ['main'] });
  const { ctx, page } = await open();
  await page.waitForSelector('#st-wh [data-st-wh-where]');
  assert.strictEqual(await page.locator('#st-wh [data-st-wh-who]').count(), 0, 'the new card replaces «مين عنده الدور ده»');
  assert.match(await page.textContent('#st-wh [data-st-wh-where] h2'), /مين عنده الدور ده، وفين/);
  assert.match(await page.textContent('#st-wh .pl-tk-rule'), /الصلاحيات دي للدور كله زي النهارده، وكل أمين مخزن بيستعملها في أماكنه بس\./);
  assert.match(await page.textContent('#st-wh .pl-tk-rule b'), /في أماكنه بس/);
  // Karim's card is open (the first storekeeper with places to tick): the production place ticked by default.
  assert.strictEqual(await page.getAttribute(`${keeper('karim')} [data-st-wh-open]`, 'aria-expanded'), 'true');
  assert.ok(await page.isChecked(box('karim', 'main')));
  assert.ok(!(await page.isChecked(box('karim', nasr))));
  assert.match(await page.textContent(`${keeper('karim')} .pl-tk-dflt`), /لسه مفيش مكان متعلّم له، فبيشتغل في مكان الإنتاج \(.المخزن الرئيسي.\)/);
  assert.match(await page.textContent(`${keeper('karim')} label:has(input[data-st-wh-pl="main"])`), /المخزن الرئيسي.*⭐.*المعادي، شارع ٩.*مكان الإنتاج/s);
  assert.match(await page.textContent(`${keeper('karim')} [data-st-wh-sees]`), /مكانك: المخزن الرئيسي/);
  // Mahmoud's card is closed: his places as chips, Main ticked.
  assert.strictEqual(await page.getAttribute(`${keeper('mahmoud')} [data-st-wh-open]`, 'aria-expanded'), 'false');
  assert.strictEqual(await page.getAttribute(chip(keeper('mahmoud'), 'mahmoud', 'main'), 'aria-checked'), 'true');
  assert.strictEqual(await page.getAttribute(chip(keeper('mahmoud'), 'mahmoud', nasr), 'aria-checked'), 'false');
  // The protected Management account with the storekeeper's role: no boxes, «كل الأماكن».
  assert.strictEqual(await page.locator(`${keeper('ezzat')} [data-st-wh-pl], ${keeper('ezzat')} [data-st-wh-open]`).count(), 0);
  assert.match(await page.textContent(keeper('ezzat')), /كل الأماكن/);
  // «بيشوفوا كل الأماكن»: Finance by name, and Management.
  const all = await page.textContent('#st-wh [data-st-wh-all]');
  assert.match(all, /منى سمير.*الحسابات: بتشوف كل الأماكن، ومبتحرّكش حاجة.*الإدارة/s);
  assert.doesNotMatch(await page.textContent('#st-wh'), /(^|[^\u0600-\u06FF])جديد/, 'the picture\'s «جديد» marks are not on the screen');
  await shot(page, 'places-ticks-ar-1366-before.png');

  // Karim: Nasr City ticked, saved at once (Main stays, as shown).
  await page.click(box('karim', nasr));
  await idle(page);
  await page.waitForFunction((s) => document.querySelector(s) && document.querySelector(s).checked, box('karim', nasr));
  assert.deepStrictEqual(await placesOf('karim'), ['main', nasr]);
  assert.strictEqual(await page.locator(`${keeper('karim')} .pl-tk-dflt`).count(), 0, 'ticked now: no default line');
  assert.strictEqual(await page.locator(`${keeper('karim')} [data-st-wh-sees] .pl-bar .pl-chip`).count(), 2, 'he gets the place switcher');
  // Main unticked: Nasr City only.
  await page.click(box('karim', 'main'));
  await idle(page);
  await page.waitForFunction((s) => document.querySelector(s) && !document.querySelector(s).checked, box('karim', 'main'));
  assert.deepStrictEqual(await placesOf('karim'), [nasr]);
  assert.match(await page.textContent(`${keeper('karim')} [data-st-wh-sees]`), /مكانك: مخزن مدينة نصر/);
  // His last place: the server refuses, the words under him, the box stays ticked.
  await page.click(box('karim', nasr));
  await page.waitForSelector(`${keeper('karim')} .pl-tk-msg`);
  await idle(page);
  assert.match(await page.textContent(`${keeper('karim')} .pl-tk-msg`), /أمين المخزن لازم يبقى له مكان واحد على الأقل/);
  assert.ok(await page.isChecked(box('karim', nasr)), 'still ticked');
  assert.deepStrictEqual(await placesOf('karim'), [nasr]);
  await shot(page, 'places-ticks-ar-1366.png');

  // Mahmoud's chip ticks too, and opening his card closes Karim's.
  await page.click(chip(keeper('mahmoud'), 'mahmoud', nasr));
  await idle(page);
  await page.waitForFunction((s) => document.querySelector(s) && document.querySelector(s).getAttribute('aria-checked') === 'true', chip(keeper('mahmoud'), 'mahmoud', nasr));
  assert.deepStrictEqual(await placesOf('mahmoud'), ['main', nasr]);
  await page.click(`${keeper('mahmoud')} [data-st-wh-open]`);
  assert.strictEqual(await page.getAttribute(`${keeper('mahmoud')} [data-st-wh-open]`, 'aria-expanded'), 'true');
  assert.strictEqual(await page.getAttribute(`${keeper('karim')} [data-st-wh-open]`, 'aria-expanded'), 'false');
  assert.ok(await page.isChecked(box('mahmoud', nasr)) && await page.isChecked(box('mahmoud', 'main')));
  assert.strictEqual(await page.locator(`${keeper('karim')} .pl-tk-msg`).count(), 1, 'Karim\'s refusal still said under him');
  assert.deepStrictEqual(page.boxes, [], 'no browser boxes');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('two places: the Operations cover gets his own places once his switch is on (none: the production place)', async () => {
  const { ctx, page } = await open();
  const cover = '#st-wh [data-st-wh-cover-card]';
  const row = `${cover} [data-st-wh-person="${ids.ahmed}"]`;
  assert.strictEqual(await page.locator(`${row} [data-st-wh-pl]`).count(), 0, 'switch off: no places');
  await page.click(`${row} [data-st-wh-cover]`);
  await page.waitForSelector(`${row} [data-st-wh-pl]`);
  assert.strictEqual(await page.locator(`${row} [data-st-wh-pl][aria-checked="true"]`).count(), 0);
  assert.match(await page.textContent(row), /من غير علامة: بيغطي في مكان الإنتاج/);
  assert.match(await page.textContent(cover), /كل واحد بيغطي في الأماكن المتعلّمة له بس\. محدش بيغطي في .مخزن مدينة نصر./);
  // Main ticked for him, then unticked again (the cover may have none).
  await page.click(chip(row, 'ahmed', 'main'));
  await idle(page);
  await page.waitForFunction((s) => document.querySelector(s) && document.querySelector(s).getAttribute('aria-checked') === 'true', chip(row, 'ahmed', 'main'));
  assert.deepStrictEqual(await placesOf('ahmed'), ['main']);
  await page.click(chip(row, 'ahmed', 'main'));
  await idle(page);
  await page.waitForFunction((s) => document.querySelector(s) && document.querySelector(s).getAttribute('aria-checked') === 'false', chip(row, 'ahmed', 'main'));
  assert.deepStrictEqual(await placesOf('ahmed'), []);
  await page.click(chip(row, 'ahmed', nasr));
  await idle(page);
  assert.deepStrictEqual(await placesOf('ahmed'), [nasr]);
  assert.match(await page.textContent(cover), /محدش بيغطي في .المخزن الرئيسي./, 'Nasr City only: no one covers at Main');
  await page.click(chip(row, 'ahmed', 'main'));
  await idle(page);
  assert.deepStrictEqual(await placesOf('ahmed'), ['main', nasr]);
  assert.doesNotMatch(await page.textContent(cover), /محدش بيغطي/, 'every place has a cover now');
  // The server never ticks places for a protected account.
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${ids.ezzat}`, 'PUT', { places: ['main'] }, token)).status, 403);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('two places, English and a phone: the picture\'s words; nothing goes sideways; every box and chip big enough to tap', async () => {
  {
    const { ctx, page } = await open({ lang: 'en' });
    assert.strictEqual(await page.getAttribute(`${keeper('karim')} [data-st-wh-open]`, 'aria-expanded'), 'true', 'the first storekeeper\'s card is open');
    const text = await page.textContent('#st-wh');
    assert.match(text, /Who has this role, and where/);
    assert.match(text, /These stay the role’s, as today, and each storekeeper uses them only in his own places\./);
    assert.match(text, /See every place/);
    assert.match(text, /Finance: sees every place, moves nothing/);
    assert.doesNotMatch(text, /[«»]/);
    await shot(page, 'places-ticks-en-1366.png');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
  {
    const { ctx, page } = await open({ width: 360 });
    await page.waitForSelector(`${keeper('karim')}.open`);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 1, `${wide}px sideways`);
    const over = await page.$$eval('#st-wh .wcard, #st-wh .pl-tk-person, #st-wh .pl-tk-chip, #st-wh .st-check', (els) => els.filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 || e.getBoundingClientRect().left < -1).length);
    assert.strictEqual(over, 0);
    const small = await page.$$eval('#st-wh .pl-tk-chip, #st-wh .st-check, #st-wh [data-st-wh-open]', (els) => els.filter((e) => e.getBoundingClientRect().height < 44).length);
    assert.strictEqual(small, 0);
    await page.locator('#st-wh').scrollIntoViewIfNeeded();
    await shot(page, 'places-ticks-ar-360.png');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
