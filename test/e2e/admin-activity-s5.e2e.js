'use strict';

// Admin → Activity log in the dashboard's new layout (the approved redesign, QA #67 stage 5), on a real server:
// a team made through the Team API (Management, Finance, Operations, and a second "Sara" in Catalogue), real actions through the API today (a coupon
// made, a coupon sent for approval, a job's status with its order number, a shipment with a typed tracking code, a
// refused request, the shared password's sign-in) and older lines written into the log's file for yesterday and ten
// days ago (the server's clock cannot be set), one of them just after midnight in Cairo.
// - Grouped by Cairo day under a heading («النهارده، …»); a row carries the time, what happened, who and one result tag.
// - Order numbers without «#», left to right; «، » between an order and a product on the Arabic page.
// - The person filter; the chips «الكل / النهارده / آخر ٧ أيام / اختار أيام» (the date boxes only under the last one);
//   the nothing-found state with «اعرض الكل»; «نزّل ملف إكسل» still downloads the file.
// - The shared password's sign-in reads «الإدارة» with the tag «دخول طوارئ», once.
// - A team member sees their own lines, without the person filter.
// Arabic on a computer (1366 px) and a 360 px phone, English once: no browser boxes, no page errors, no sideways
// scroll, nothing to tap under 44 px on the phone, the last row clear of the phone's bottom bar.
// S5_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { madeOutside } = require('../made-outside');

const SHOTS = process.env.S5_SHOTS || '';
let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const as = (token) => (url, method = 'GET', body) => call(url, method, body, token)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();

const PEOPLE = {
  owner: { username: 'sherif', name: 'Sherif شريف', roles: ['owner'] },
  finance: { username: 'sara', name: 'Sara سارة', roles: ['finance'] },
  operations: { username: 'ahmed', name: 'Ahmed أحمد', roles: ['operations'] },
  // (A second "Sara": two people under one name are told apart by their sign-in names; everyone else by name alone.)
  catalogue: { username: 'sara.k', name: 'Sara سارة', roles: ['catalogue'] },
};
const password = (role) => `${PEOPLE[role].username}-long-password`;
const tokens = {};
const ids = {};
async function addMember(role) {
  const p = PEOPLE[role];
  const r = await as(ownerToken)('/api/admin/staff', 'POST', { name: p.name, username: p.username, roles: p.roles });
  ids[role] = r.user.id;
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  const done = await post('/api/admin/setup', { token, password: password(role) });
  assert.strictEqual(done.status, 200, await done.clone().text());
  tokens[role] = (await (await post('/api/admin/login', { username: p.username, password: password(role) })).json()).token;
}
/** A mug ordered and approved at checkout: the order. */
async function placeOrder() {
  const created = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of created.files) {
    const body = name.endsWith('-print.png') ? await art(2590, 1049) : name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : await art(60, 52);
    await fetch(`${srv.base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } })).json();
  const proof = await (await fetch(`${srv.base}/api/designs/${d.id}/proof`)).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const r = await post('/api/orders', { customer: { name: 'Mona Ali منى', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas El Akkad St' }, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof.proofHash } } });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}

// ---------- Cairo days ----------
const cairoDay = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const shift = (ymd, n) => { const d = new Date(`${ymd}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** The moment a Cairo clock shows hh:mm on that day (Cairo is 2 or 3 hours ahead of UTC). */
function cairoAt(ymd, hhmm) {
  for (const k of [2, 3]) {
    const d = new Date(Date.parse(`${ymd}T${hhmm}:00Z`) - k * 3600e3);
    const shown = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
    if (shown === hhmm && cairoDay(d) === ymd) return d;
  }
  throw new Error(`no such Cairo time: ${ymd} ${hhmm}`);
}
const dayTitle = (ymd, lang) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC', ...(ymd.slice(0, 4) !== TODAY.slice(0, 4) ? { year: 'numeric' } : {}) });
let TODAY;
let YESTERDAY;
let LONG_AGO;
let ORDER;

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  // Today, through the API.
  await as(tokens.owner)('/api/admin/coupons', 'POST', { code: 'EID20', type: 'percent', value: 20, active: true });
  const waits = await call('/api/admin/coupons', 'POST', { code: 'SUMMER15', type: 'percent', value: 15, active: true }, tokens.finance);
  assert.strictEqual(waits.status, 202, await waits.clone().text());
  ORDER = await placeOrder();
  await madeOutside(as(tokens.owner), ORDER.items[0].id);
  await as(tokens.owner)(`/api/admin/orders/${ORDER.id}/shipment`, 'PATCH', { courier: 'Bosta', trackingNumber: 'BST-7781' });
  const refused = await call('/api/admin/coupons', 'POST', { code: 'NOPE', type: 'percent', value: 5 }, tokens.operations);
  assert.strictEqual(refused.status, 403);
  // Older days, written into the log's file before today's lines (the file is oldest first).
  TODAY = cairoDay();
  YESTERDAY = shift(TODAY, -1);
  LONG_AGO = shift(TODAY, -10);
  const sara = { whoId: ids.finance, who: PEOPLE.finance.name, roles: ['finance'] };
  const ahmed = { whoId: ids.operations, who: PEOPLE.operations.name, roles: ['operations'] };
  const older = [
    { id: 'a00000000001', at: cairoAt(LONG_AGO, '11:00').toISOString(), ...sara, action: 'POST /api/admin/expenses', method: 'POST', path: '/api/admin/expenses', status: 201, summary: { en: 'New expense: EGP 300 — Equipment — Heat press service', ar: 'مصروف جديد: ٣٠٠ ج.م. — معدات — صيانة المكبس' } },
    { id: 'a00000000002', at: cairoAt(YESTERDAY, '12:00').toISOString(), ...ahmed, action: 'PATCH /api/admin/items/:itemId', method: 'PATCH', path: '/api/admin/items/x', status: 200, summary: { en: 'Job status: #POD-0999 · Ceramic mug: printed', ar: 'حالة الشغل: ⁦#POD-0999⁩ · مج سيراميك: اتطبع' } },
    { id: 'a00000000003', at: cairoAt(YESTERDAY, '12:05').toISOString(), ...ahmed, action: 'PATCH /api/admin/items/:itemId', method: 'PATCH', path: '/api/admin/items/y', status: 500, summary: { en: 'Job status', ar: 'حالة الشغل' } },
    // (Half past eleven at night in Cairo is still yesterday there; half past midnight is today, though still "yesterday" in UTC.)
    { id: 'a00000000004', at: cairoAt(YESTERDAY, '23:30').toISOString(), ...sara, action: 'x', method: 'POST', path: '/api/admin/x', status: 200, summary: { en: 'Late evening line', ar: 'سطر آخر الليل' } },
    { id: 'a00000000005', at: cairoAt(TODAY, '00:30').toISOString(), ...sara, action: 'x', method: 'POST', path: '/api/admin/x', status: 200, summary: { en: 'Just after midnight line', ar: 'سطر بعد نص الليل' } },
  ];
  const file = path.join(srv.dataDir, 'activity.jsonl');
  fs.writeFileSync(file, `${older.map((e) => JSON.stringify(e)).join('\n')}\n${fs.readFileSync(file, 'utf8')}`);
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(role, { lang = 'ar', width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, acceptDownloads: true, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.asked = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (The browser's own confirm / prompt / alert boxes: none on this screen. Counted, and dismissed so nothing hangs.)
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  page.on('request', (r) => { if (r.url().includes('/api/admin/activity')) page.asked.push(new URL(r.url()).search); });
  await page.goto(`${srv.base}/admin`);
  if (role !== 'emergency') await page.fill('#username', PEOPLE[role].username);
  await page.fill('#password', role === 'emergency' ? 'secret' : password(role));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
/** Controls on the screen shorter than 44 px. */
const small = (page) => page.evaluate(() => [...document.querySelectorAll('#tab-activity :is(button, a.btn, input, select, summary)')]
  .filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && r.height < 44; })
  .map((el) => `${el.tagName.toLowerCase()}#${el.id || ''}.${el.className}: ${Math.round(el.getBoundingClientRect().height)}`));
async function shot(page, name, fullPage = true) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(200);
  // (A phone: the screen as held, so the bottom bar stands where it is.)
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: fullPage && page.viewportSize().width >= 1000 });
}
/** Text without the direction marks (RLM, LRM, isolates). */
const plain = (s) => String(s == null ? '' : s).replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
const headings = (page) => page.$$eval('#act-list .al-day', (els) => els.map((e) => e.textContent.trim()));
const days = (page) => page.$$eval('#act-list .al-group', (els) => els.map((e) => e.dataset.day));
const pressed = (page) => page.$$eval('#act-days .na-chip', (els) => els.filter((e) => e.getAttribute('aria-pressed') === 'true').map((e) => e.dataset.actDays));
const row = (page, text) => page.locator('#act-list .act-row', { hasText: text }).first();
async function openLog(page) {
  await goTab(page, 'activity');
  await page.waitForSelector('#act-list .act-row, #act-list .na-empty');
}
/** Tap a chip and wait until the list shows exactly these days. */
async function chip(page, id, want) {
  await page.click(`#act-days [data-act-days="${id}"]`);
  await page.waitForFunction((w) => JSON.stringify([...document.querySelectorAll('#act-list .al-group')].map((e) => e.dataset.day)) === w, JSON.stringify(want));
  assert.deepStrictEqual(await pressed(page), [id]);
}
async function done(page, ctx, label) {
  assert.deepStrictEqual(page.boxes, [], `${label}: no browser boxes`);
  assert.deepStrictEqual(page.errors, [], `${label}: no page errors`);
  await ctx.close();
}

test('Management, Arabic on a computer: day groups, a row, order numbers, the person, the chips, nothing found, the file', { timeout: 150000 }, async () => {
  const { ctx, page } = await signIn('owner');
  try {
    await openLog(page);
    assert.strictEqual(plain(await page.textContent('#dash-title')), 'سجل النشاط');
    assert.strictEqual(plain(await page.textContent('#tab-activity .al-lead')), 'كل حاجة اتعملت في لوحة التحكم: مين، وإمتى، وإيه، وحصل إيه. الأحدث الأول.');

    // Grouped by Cairo day, the newest first; today's heading says so.
    assert.deepStrictEqual(await days(page), [TODAY, YESTERDAY, LONG_AGO]);
    assert.deepStrictEqual((await headings(page)).map(plain), [`النهارده، ${dayTitle(TODAY, 'ar')}`, dayTitle(YESTERDAY, 'ar'), dayTitle(LONG_AGO, 'ar')]);
    // (Half past midnight in Cairo is today's line, half past eleven at night yesterday's: Cairo days, not UTC days.)
    assert.strictEqual(await page.locator(`.al-group[data-day="${TODAY}"] .act-row`, { hasText: 'سطر بعد نص الليل' }).count(), 1);
    assert.strictEqual(await page.locator(`.al-group[data-day="${YESTERDAY}"] .act-row`, { hasText: 'سطر آخر الليل' }).count(), 1);
    // A row carries the time only (the day is in the heading), in the page's digits.
    const times = await page.$$eval('#act-list .al-time', (els) => els.map((e) => e.textContent.trim()));
    for (const x of times) assert.match(x, /^[٠-٩]{1,2}:[٠-٩]{2} [صم]$/, x);
    assert.strictEqual(plain(await row(page, 'سطر آخر الليل').locator('.al-time').textContent()), '١١:٣٠ م');
    assert.match(plain(await page.textContent('#act-count')), /^[٠-٩]+ سطر، بتوقيت القاهرة$/);

    // What happened, who, and one result tag.
    const made = row(page, 'EID20');
    assert.strictEqual(plain(await made.locator('.al-who').textContent()), 'Sherif شريف، الإدارة');
    assert.deepStrictEqual(await made.locator('.al-res .na-tag').allTextContents(), ['اتعمل']);
    assert.strictEqual(await made.locator('.na-tag').count(), 1, 'one tag on the row');
    assert.match(await made.locator('.al-res .na-tag').getAttribute('class'), /green/);
    const sent = row(page, 'SUMMER15');
    assert.strictEqual(plain(await sent.locator('.al-who').textContent()), 'Sara سارة (sara)، الحسابات');
    assert.deepStrictEqual(await sent.locator('.na-tag').allTextContents(), ['اتبعت للموافقة']);
    assert.match(await sent.locator('.al-res .na-tag').getAttribute('class'), /amber/);
    const refused = page.locator('#act-list .act-row.act-refused').first();
    assert.match(plain(await refused.locator('.al-who').textContent()), /^Ahmed أحمد، التشغيل$/);
    assert.deepStrictEqual(await refused.locator('.na-tag').allTextContents(), ['اترفض']);
    assert.match(await refused.locator('.al-res .na-tag').getAttribute('class'), /red/);
    assert.deepStrictEqual(await page.locator('#act-list .act-row.act-failed .na-tag').allTextContents(), ['حصلت مشكلة']);

    // An order number: no «#», left to right, and «، » between the order and the product (never « · »).
    const job = row(page, 'حالة الشغل');
    const what = plain(await job.locator('.al-what').textContent());
    // (QA #335: «الإنتاج»'s words, never «اتطبع»: nothing is printed in house.)
    assert.match(what, new RegExp(`^حالة الشغل: ${ORDER.number}، .+: خلص$`), what);
    for (const t of await page.$$eval('#act-list .al-what', (els) => els.map((e) => e.textContent))) {
      assert.doesNotMatch(t, /#\s*POD-/, t);
      assert.doesNotMatch(t, / [·—] /, t);
    }
    assert.strictEqual(await job.locator('.al-what bdi.al-ord').textContent(), ORDER.number);
    const ord = await job.locator('.al-what bdi.al-ord').evaluate((el) => {
      const text = el.firstChild;
      const box = (from, to) => { const r = document.createRange(); r.setStart(text, from); r.setEnd(text, to); return r.getBoundingClientRect(); };
      return { dir: getComputedStyle(el).direction, attr: el.getAttribute('dir'), pod: box(0, 3).left, num: box(4, text.data.length).left, line: getComputedStyle(el.closest('.al-what')).direction };
    });
    assert.strictEqual(ord.attr, 'ltr');
    assert.strictEqual(ord.dir, 'ltr');
    assert.ok(ord.pod < ord.num, 'POD stands left of the digits');
    assert.strictEqual(ord.line, 'rtl', 'the line itself reads right to left');
    assert.match(plain(await row(page, 'POD-0999').locator('.al-what').textContent()), /^حالة الشغل: POD-0999، مج سيراميك: اتطبع$/);
    assert.match(plain(await row(page, 'صيانة المكبس').locator('.al-what').textContent()), /^مصروف جديد: ٣٠٠ ج\.م\.، معدات، صيانة المكبس$/);
    // A typed tracking code keeps its own direction (the server's isolates stay in the text), in one piece.
    const ship = row(page, 'BST-7781');
    assert.match(await ship.locator('.al-what').textContent(), /⁨BST-7781⁩/);
    assert.strictEqual(await ship.locator('.al-what').evaluate((el) => getComputedStyle(el).direction), 'rtl');
    // A typed name keeps its own direction too.
    assert.strictEqual(await made.locator('.al-who bdi').first().textContent(), 'Sherif شريف');
    assert.strictEqual(await made.locator('.al-who bdi[dir="ltr"]').count(), 0, 'a name nobody else has: no sign-in name');
    assert.strictEqual(await sent.locator('.al-who bdi[dir="ltr"]').textContent(), '(sara)', 'two Saras: the sign-in name, left to right');

    // The shared password's sign-in: «الإدارة» with «دخول طوارئ», each once.
    const emergency = row(page, 'بكلمة السر المشتركة');
    assert.strictEqual(plain(await emergency.locator('.al-who').textContent()), 'الإدارة دخول طوارئ');
    assert.deepStrictEqual(await emergency.locator('.al-who .na-tag').allTextContents(), ['دخول طوارئ']);
    assert.strictEqual(plain(await emergency.textContent()).split('الإدارة').length - 1, 1, 'Management is said once');
    assert.strictEqual(plain(await emergency.textContent()).split('طوارئ').length - 1, 1, 'the emergency sign-in is said once');
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'activity-desk-ar');

    // The chips: the date boxes show only under «اختار أيام».
    assert.deepStrictEqual(await page.$$eval('#act-days .na-chip', (els) => els.map((e) => e.textContent.trim())), ['الكل', 'النهارده', 'آخر ٧ أيام', 'اختار أيام']);
    assert.deepStrictEqual(await pressed(page), ['all']);
    assert.strictEqual(await page.isVisible('#act-dates'), false);
    await chip(page, 'today', [TODAY]);
    assert.ok(page.asked.some((q) => q.includes(`from=${TODAY}`) && q.includes(`to=${TODAY}`)), 'today is asked for as a Cairo day');
    assert.strictEqual(await page.isVisible('#act-dates'), false);
    await chip(page, 'week', [TODAY, YESTERDAY]);
    assert.ok(page.asked.some((q) => q.includes(`from=${shift(TODAY, -6)}`) && q.includes(`to=${TODAY}`)));
    assert.strictEqual(await page.isVisible('#act-dates'), false);
    await chip(page, 'all', [TODAY, YESTERDAY, LONG_AGO]);
    assert.strictEqual(await page.isVisible('#act-dates'), false);
    await chip(page, 'custom', [TODAY, YESTERDAY, LONG_AGO]);
    assert.strictEqual(await page.isVisible('#act-dates'), true);
    assert.deepStrictEqual(await page.$$eval('#act-dates label', (els) => els.map((e) => e.textContent.trim())), ['من', 'لحد']);
    await page.fill('#act-from', LONG_AGO);
    await page.fill('#act-to', LONG_AGO);
    await page.dispatchEvent('#act-to', 'change');
    await page.waitForFunction((d) => JSON.stringify([...document.querySelectorAll('#act-list .al-group')].map((e) => e.dataset.day)) === JSON.stringify([d]), LONG_AGO);
    assert.match(plain(await page.textContent('#act-count')), /^سطر واحد، بتوقيت القاهرة$/);
    // The first day after the last day: said, and nothing is asked for.
    await page.fill('#act-to', shift(LONG_AGO, -3));
    await page.dispatchEvent('#act-to', 'change');
    assert.strictEqual(await page.isVisible('#act-range'), true);
    assert.strictEqual(plain(await page.textContent('#act-range')), 'أول يوم بعد آخر يوم.');
    // «آخر ٧ أيام», then «اختار أيام»: the boxes open on the days shown just now.
    await chip(page, 'week', [TODAY, YESTERDAY]);
    assert.strictEqual(await page.isVisible('#act-range'), false);
    await chip(page, 'custom', [TODAY, YESTERDAY]);
    assert.deepStrictEqual([await page.inputValue('#act-from'), await page.inputValue('#act-to')], [shift(TODAY, -6), TODAY]);

    // Nothing found: a friendly state, and «اعرض الكل» brings everything back.
    await page.fill('#act-from', '2020-01-01');
    await page.fill('#act-to', '2020-01-07');
    await page.dispatchEvent('#act-to', 'change');
    await page.waitForSelector('#act-list .na-empty');
    assert.strictEqual(plain(await page.textContent('#act-list .na-empty b')), 'مفيش حاجة متسجلة في الأيام دي');
    assert.strictEqual(plain(await page.textContent('#act-list .na-empty span')), 'غيّر الأيام أو الشخص.');
    assert.strictEqual(await page.isDisabled('#act-csv'), true, 'nothing to download');
    assert.strictEqual(await page.isVisible('#act-count'), false);
    await shot(page, 'activity-empty-desk-ar', false);
    assert.strictEqual(plain(await page.textContent('#act-list [data-act-all]')), 'اعرض الكل');
    await page.click('#act-list [data-act-all]');
    await page.waitForFunction((w) => JSON.stringify([...document.querySelectorAll('#act-list .al-group')].map((e) => e.dataset.day)) === w, JSON.stringify([TODAY, YESTERDAY, LONG_AGO]));
    assert.deepStrictEqual(await pressed(page), ['all']);
    assert.strictEqual(await page.isVisible('#act-dates'), false);

    // The person: Sara's lines only, asked from the server by her id.
    assert.strictEqual(await page.getAttribute('#act-who', 'aria-label'), 'الشخص');
    const people = (await page.$$eval('#act-who option', (els) => els.map((e) => e.textContent))).map(plain);
    assert.strictEqual(people[0], 'كل الفريق');
    assert.ok(people.includes('الإدارة (دخول الطوارئ)'), people.join(' | '));
    assert.ok(people.includes('Sara سارة (sara)') && people.includes('Sara سارة (sara.k)') && people.includes('Sherif شريف'), people.join(' | '));
    await page.selectOption('#act-who', ids.finance);
    await page.waitForFunction(() => { const w = [...document.querySelectorAll('#act-list .al-who')]; return w.length > 0 && w.every((e) => e.textContent.includes('Sara')); });
    assert.ok(page.asked.some((q) => q.includes(`who=${ids.finance}`)));
    assert.deepStrictEqual(await days(page), [TODAY, YESTERDAY, LONG_AGO]);
    // The person and a day together, then nothing for that person: «اعرض الكل» clears both.
    await chip(page, 'today', [TODAY]);
    await page.selectOption('#act-who', ids.operations);
    await page.waitForFunction(() => { const w = [...document.querySelectorAll('#act-list .al-who')]; return w.length > 0 && w.every((e) => e.textContent.includes('Ahmed')); });
    await page.click('#act-days [data-act-days="custom"]');
    await page.fill('#act-from', LONG_AGO);
    await page.fill('#act-to', LONG_AGO);
    await page.dispatchEvent('#act-to', 'change');
    await page.waitForSelector('#act-list .na-empty [data-act-all]');
    await page.click('#act-list [data-act-all]');
    await page.waitForFunction((w) => JSON.stringify([...document.querySelectorAll('#act-list .al-group')].map((e) => e.dataset.day)) === w, JSON.stringify([TODAY, YESTERDAY, LONG_AGO]));
    assert.strictEqual(await page.inputValue('#act-who'), '');

    // «نزّل ملف إكسل»: the same file as before.
    assert.strictEqual(plain(await page.textContent('#act-csv')), 'نزّل ملف إكسل');
    const onScreen = await page.locator('#act-list .act-row').count();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#act-csv')]);
    assert.match(dl.suggestedFilename(), /^activity-\d{4}-\d{2}-\d{2}\.csv$/);
    const csv = fs.readFileSync(await dl.path(), 'utf8');
    assert.ok(csv.startsWith('﻿'), 'a byte-order mark: a spreadsheet reads the Arabic right');
    const lines = csv.replace(/^﻿/, '').trim().split('\r\n');
    assert.strictEqual(lines.length, onScreen + 1, 'every line on the screen, and the heading');
    assert.strictEqual(lines[0], 'إمتى (القاهرة),الوقت (UTC),مين,الأدوار,إيه,النتيجة,HTTP,الطريقة,المسار,موافقة,دخول طوارئ');
    assert.ok(lines.some((l) => l.includes('الإدارة (دخول الطوارئ)')), 'the shared sign-in in the file');
    assert.ok(lines.some((l) => l.includes('SUMMER15') && l.includes('اتبعت للموافقة')));
    assert.strictEqual(await overflow(page), 0);
  } finally {
    await done(page, ctx, 'Management, Arabic, computer');
  }
});

test('Management, Arabic on a 360 px phone: no sideways scroll, 44 px controls, the bottom bar clear of the last row', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('owner', { width: 360 });
  try {
    await openLog(page);
    assert.deepStrictEqual(await days(page), [TODAY, YESTERDAY, LONG_AGO]);
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await small(page), []);
    // A row on the phone: the time, what happened, then who and the result tag under it.
    const made = row(page, 'EID20');
    assert.strictEqual(await made.locator('.al-time').isVisible(), true);
    assert.strictEqual(await made.locator('.al-res .na-tag').isVisible(), true);
    const box = await made.evaluate((el) => {
      const r = (s) => el.querySelector(s).getBoundingClientRect();
      return { what: r('.al-what').bottom, who: r('.al-who').top, tag: r('.al-res').top, right: el.getBoundingClientRect().right, tagRight: r('.al-res').right, tagLeft: r('.al-res').left, left: el.getBoundingClientRect().left };
    });
    assert.ok(box.who >= box.what - 1 && box.tag >= box.what - 1, 'who and the tag sit under what happened');
    assert.ok(box.tagLeft >= box.left && box.tagRight <= box.right, 'the tag stays inside the row');
    await shot(page, 'activity-phone-ar');
    // The person first, the chips next (one line that scrolls on its own), the file's button after the list.
    const order = await page.evaluate(() => ['#act-who', '#act-days', '#act-list', '#act-csv'].map((s) => document.querySelector(s).getBoundingClientRect().top + scrollY));
    assert.deepStrictEqual(order.slice().sort((a, b) => a - b), order, 'the person, the days, the list, then the file');
    // The chips and the date boxes on the phone.
    await page.tap('#act-days [data-act-days="today"]');
    await page.waitForFunction((d) => JSON.stringify([...document.querySelectorAll('#act-list .al-group')].map((e) => e.dataset.day)) === JSON.stringify([d]), TODAY);
    await page.locator('#act-days [data-act-days="custom"]').scrollIntoViewIfNeeded();
    await page.tap('#act-days [data-act-days="custom"]');
    await page.waitForSelector('#act-dates:not([hidden])');
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await small(page), []);
    await page.fill('#act-from', '2020-01-01');
    await page.fill('#act-to', '2020-01-07');
    await page.dispatchEvent('#act-to', 'change');
    await page.waitForSelector('#act-list .na-empty [data-act-all]');
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await small(page), []);
    await shot(page, 'activity-empty-phone-ar', false);
    await page.tap('#act-list [data-act-all]');
    await page.waitForFunction(() => document.querySelectorAll('#act-list .al-group').length === 3);
    // At the end of the page the bottom bar covers neither the last row nor the file's button.
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(150);
    const end = await page.evaluate(() => {
      const bar = document.getElementById('na-bottom').getBoundingClientRect();
      const rows = document.querySelectorAll('#act-list .act-row');
      return { bar: bar.top, row: rows[rows.length - 1].getBoundingClientRect().bottom, csv: document.getElementById('act-csv').getBoundingClientRect().bottom };
    });
    assert.ok(end.row <= end.bar && end.csv <= end.bar, JSON.stringify(end));
    const [dl] = await Promise.all([page.waitForEvent('download'), page.tap('#act-csv')]);
    assert.match(dl.suggestedFilename(), /^activity-\d{4}-\d{2}-\d{2}\.csv$/);
  } finally {
    await done(page, ctx, 'Management, Arabic, phone');
  }
});

test('English once: the headings, the tags, the order number, and the switch to Arabic without a reload', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('owner', { lang: 'en' });
  try {
    await openLog(page);
    assert.strictEqual(plain(await page.textContent('#dash-title')), 'Activity log');
    assert.strictEqual(plain(await page.textContent('#tab-activity .al-lead')), 'Everything done in the dashboard: who, when, what and how it ended. Newest first.');
    assert.deepStrictEqual((await headings(page)).map(plain), [`Today, ${dayTitle(TODAY, 'en')}`, dayTitle(YESTERDAY, 'en'), dayTitle(LONG_AGO, 'en')]);
    assert.deepStrictEqual(await page.$$eval('#act-days .na-chip', (els) => els.map((e) => e.textContent.trim())), ['All', 'Today', 'Last 7 days', 'Choose days']);
    assert.strictEqual(plain(await page.textContent('#act-csv')), 'Download for Excel');
    assert.match(plain(await page.textContent('#act-count')), /^\d+ entries, Cairo time$/);
    for (const x of await page.$$eval('#act-list .al-time', (els) => els.map((e) => e.textContent.trim()))) assert.match(x, /^\d{1,2}:\d{2} (am|pm)$/, x);
    const job = row(page, 'Job status');
    assert.match(plain(await job.locator('.al-what').textContent()), new RegExp(`^Job status: ${ORDER.number} · .+: finished$`)); // (QA #335)
    assert.strictEqual(plain(await row(page, 'EID20').locator('.al-who').textContent()), 'Sherif شريف · Management');
    assert.deepStrictEqual(await row(page, 'EID20').locator('.na-tag').allTextContents(), ['Done']);
    assert.deepStrictEqual(await row(page, 'SUMMER15').locator('.na-tag').allTextContents(), ['Sent for approval']);
    const emergency = row(page, 'shared password');
    assert.strictEqual(plain(await emergency.locator('.al-who').textContent()), 'Management Emergency sign-in');
    assert.strictEqual(plain(await page.locator('#act-who option').first().textContent()), 'Everyone');
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'activity-desk-en');
    // The other language, on the same page.
    await page.click('.na-top [data-lang-toggle]');
    await page.waitForFunction(() => document.querySelector('#tab-activity .al-lead').textContent.includes('لوحة التحكم'));
    assert.deepStrictEqual(await page.$$eval('#act-days .na-chip', (els) => els.map((e) => e.textContent.trim())), ['الكل', 'النهارده', 'آخر ٧ أيام', 'اختار أيام']);
    assert.strictEqual(plain((await headings(page))[0]), `النهارده، ${dayTitle(TODAY, 'ar')}`);
  } finally {
    await done(page, ctx, 'English');
  }
});

test('The shared password\'s sign-in, and a team member: their own lines, no person filter; nothing recorded yet', { timeout: 120000 }, async () => {
  // The emergency sign-in sees everything, as Management.
  const em = await signIn('emergency');
  try {
    await openLog(em.page);
    assert.strictEqual(await em.page.locator('#act-who').count(), 1);
    const line = row(em.page, 'بكلمة السر المشتركة');
    assert.deepStrictEqual(await line.locator('.al-who .na-tag').allTextContents(), ['دخول طوارئ']);
    assert.strictEqual(plain(await line.locator('.al-who b').textContent()), 'الإدارة');
  } finally {
    await done(em.page, em.ctx, 'emergency sign-in');
  }
  // Finance: her own lines, in her own words.
  const { ctx, page } = await signIn('finance');
  try {
    await openLog(page);
    assert.strictEqual(plain(await page.textContent('#tab-activity .al-lead')), 'اللي عملته في لوحة التحكم. الأحدث الأول.');
    assert.strictEqual(await page.locator('#act-who').count(), 0, 'no person to pick');
    assert.strictEqual(await page.locator('#act-list .al-who').count(), 0, 'every line is hers: no name on the rows');
    assert.ok(page.asked.every((q) => !q.includes('who=')));
    assert.deepStrictEqual(await days(page), [TODAY, YESTERDAY, LONG_AGO]);
    const texts = (await page.$$eval('#act-list .al-what', (els) => els.map((e) => e.textContent))).map(plain);
    assert.ok(texts.some((x) => x.includes('SUMMER15')));
    assert.ok(!texts.some((x) => x.includes('EID20') || x.includes('POD-0999')), 'nobody else\'s lines');
    assert.deepStrictEqual(await row(page, 'SUMMER15').locator('.na-tag').allTextContents(), ['اتبعت للموافقة']);
    await chip(page, 'today', [TODAY]);
    await page.click('#act-days [data-act-days="custom"]');
    await page.fill('#act-from', '2020-01-01');
    await page.fill('#act-to', '2020-01-07');
    await page.dispatchEvent('#act-to', 'change');
    await page.waitForSelector('#act-list .na-empty');
    assert.strictEqual(plain(await page.textContent('#act-list .na-empty span')), 'غيّر الأيام.');
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'activity-finance-desk-ar', false);
  } finally {
    await done(page, ctx, 'Finance');
  }
  // A log with nothing in it yet (the server's answer is replaced: a real sign-in always writes a line).
  const empty = await signIn('owner');
  try {
    await empty.ctx.route('**/api/admin/activity**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ entries: [], more: false }) }));
    await openLog(empty.page);
    assert.strictEqual(plain(await empty.page.textContent('#act-list .na-empty b')), 'لسه مفيش حاجة متسجلة');
    assert.strictEqual(plain(await empty.page.textContent('#act-list .na-empty span')), 'أي حاجة تتعمل في لوحة التحكم هتتسجل هنا باسم صاحبها.');
    assert.strictEqual(await empty.page.locator('#act-list [data-act-all]').count(), 0);
    assert.strictEqual(await empty.page.isDisabled('#act-csv'), true);
  } finally {
    await done(empty.page, empty.ctx, 'an empty log');
  }
});
