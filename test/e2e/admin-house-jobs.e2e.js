'use strict';

// «عند المطابع والورش» / "At printers & workshops" (Management's approved design, 30 Nov 2026) in the browser against a
// real server, with real team members (made through the Team API with their one-time links). Five mug orders are sent to
// two places (one late, one ready, one back with us, one waiting for its sample, one being made): Management sees the
// board on a computer (the tiles, the jobs grouped by place, the late one first in red, the badge, the record and what we
// owe), the chips and the search, and collects a ready job. On a phone, Operations (no amounts: no cost column, no owed
// pill) opens a job and moves it through: they have it → refused while the sample is needed (the server's words in a
// toast) → a note → a new agreed day → a sample photo (read with the sign-in, opened large) → fine → being made → ready →
// «استلمناها» → «سليم ✓» (off the list). Finance reads it only, in English. Never a page error, never "·" next to a
// digit in Arabic, never «مورد» / "supplier", never a sideways scroll at 360 px.
// HJ_SHOTS=<dir> saves screenshots there (HJ_DSF=2 for sharper ones).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab, switchLang } = require('./helpers');

const SHOTS = process.env.HJ_SHOTS || '';
const DSF = Number(process.env.HJ_DSF) || 1;
let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

const PEOPLE = {
  owner: { username: 'nour', name: 'Nour نور', roles: ['owner'] },
  operations: { username: 'omar', name: 'عمر', roles: ['operations'] },
  finance: { username: 'hala', name: 'Hala هالة', roles: ['finance'] },
};
const password = (role) => `${PEOPLE[role].username}-long-password`;
async function addMember(role) {
  const p = PEOPLE[role];
  const r = await asOwner('/api/admin/staff', 'POST', { name: p.name, username: p.username, roles: p.roles });
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  const done = await post('/api/admin/setup', { token, password: password(role) });
  assert.strictEqual(done.status, 200, await done.clone().text());
}

const CUSTOMERS = ['منى علي', 'أحمد سمير', 'سارة حسن', 'ياسمين فؤاد', 'كريم عادل'];
const art = (w, h, rgb = { r: 200, g: 40, b: 40 }) => sharp({ create: { width: w, height: h, channels: 4, background: { ...rgb, alpha: 1 } } }).png().toBuffer();
/** A mug ordered and approved at checkout (in the queue): its order. */
async function mugOrder(name, copies = 1) {
  const created = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', ...(copies > 1 ? { copies } : {}), sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const f of created.files) {
    const body = f.endsWith('-print.png') ? await art(2590, 1049) : f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : await art(60, 52);
    await fetch(`${srv.base}/api/designs/${created.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } })).json();
  const proof = await (await fetch(`${srv.base}/api/designs/${d.id}/proof`)).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const r = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas El Akkad St' }, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof.proofHash } } });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const S = { nour: null, amal: null, orders: [], ids: {} };
const send = (key, houseId, extra = {}) => asOwner(`/api/admin/items/${S.ids[key]}/send`, 'POST', { houseId, channel: 'whatsapp', formats: ['pdf'], ...extra });
const step = (key, s) => asOwner(`/api/admin/items/${S.ids[key]}/house-step`, 'POST', { step: s });

async function signIn(role, { lang = 'ar', width = 1366, height } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: height || (phone ? 740 : 900) }, deviceScaleFactor: DSF, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  await ctx.route(/^https:\/\/(api\.)?wa\.me\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><p>wa</p>' }));
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.errors.push(`a browser box: ${d.message()}`); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#username', PEOPLE[role].username);
  await page.fill('#password', password(role));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
async function waitToast(page, re) {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source, { timeout: 15000 });
}
async function shot(page, name, opts = {}) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), ...opts });
}
/** The screen's words: never "·" next to a digit in Arabic, never «مورد» / "supplier". */
async function wordsOk(page, lang) {
  const text = await page.evaluate(() => [document.getElementById('tab-housejobs'), document.getElementById('hj-panel')].filter(Boolean).map((x) => x.innerText).join('\n'));
  if (lang === 'ar') assert.doesNotMatch(text, /[0-9٠-٩]\s*·|·\s*[0-9٠-٩]/, 'no "·" next to a digit');
  assert.doesNotMatch(text, /مورد|supplier/i, 'never «مورد» / "supplier"');
  return text;
}
const rowIds = (page) => page.$$eval('#tab-housejobs [data-hj-row]', (rows) => rows.map((r) => r.dataset.hjRow));

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  S.nour = await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344', notes: 'طباعة DTF وملابس' });
  S.amal = await asOwner('/api/admin/houses', 'POST', { name: 'ورشة الأمل', whatsapp: '01012223344', notes: 'مجات وبرواز ومعادن' });
  await asOwner(`/api/admin/houses/${S.nour.id}/prices`, 'PUT', { prices: [{ productId: 'mug', sizeId: null, first: 85, extra: 45 }] });
  const keys = ['sample', 'late', 'ready', 'back', 'working'];
  for (const [i, k] of keys.entries()) {
    const o = await mugOrder(CUSTOMERS[i]);
    S.orders.push(o);
    S.ids[k] = o.items[0].id;
  }
  // Amal: one ready to collect, one back with us, one being made (no agreed day).
  await send('ready', S.amal.id, { due: day(4) });
  await step('ready', 'ready');
  await send('back', S.amal.id, { due: day(1) });
  await asOwner(`/api/admin/items/${S.ids.back}/house-back`, 'POST', {});
  await send('working', S.amal.id);
  await step('working', 'working');
  // Nour: one late (they have it; the agreed day was two days ago), one waiting for its sample.
  await send('late', S.nour.id, { due: day(3) });
  await step('late', 'received');
  await asOwner(`/api/admin/items/${S.ids.late}/house-plan`, 'POST', { due: day(-2) });
  await send('sample', S.nour.id, { due: day(3), needsSample: true });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('Management (Arabic, computer): the board, grouped by place, the late job first in red, the badge, chips, search, collecting a ready job', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 1366 });
  // The badge (counted while Today is open): the one late job.
  await page.waitForFunction(() => { const b = document.getElementById('hj-count'); return b && !b.hidden && b.textContent === '١'; });
  await goTab(page, 'housejobs');
  await page.waitForSelector('#tab-housejobs [data-hj-row]');
  assert.match(await page.textContent('#tab-housejobs .hj-lead'), /كل شغلانة خرجت من عندنا لمطبعة أو ورشة/);
  // The tiles: 5 out, 1 late (red), 1 not confirmed, 1 ready, 1 back.
  const tiles = await page.$$eval('#tab-housejobs [data-hj-tile]', (xs) => Object.fromEntries(xs.map((x) => [x.dataset.hjTile, x.querySelector('b').textContent])));
  assert.deepStrictEqual(tiles, { out: '٥', late: '١', sent: '١', ready: '١', back: '١' });
  assert.ok(await page.locator('#tab-housejobs .hj-tile.red.hot').isVisible());
  // Grouped by place: Nour first (it has the late job), its late job first, in red.
  const groups = await page.$$eval('#tab-housejobs [data-hj-house]', (xs) => xs.map((x) => x.querySelector('.hj-gname').textContent));
  assert.deepStrictEqual(groups, ['مطبعة النور', 'ورشة الأمل']);
  assert.deepStrictEqual(await rowIds(page), [S.ids.late, S.ids.sample, S.ids.ready, S.ids.working, S.ids.back]);
  const late = page.locator(`#tab-housejobs [data-hj-row="${S.ids.late}"]`);
  assert.match(await late.getAttribute('class'), /is-late/);
  assert.strictEqual(await late.locator('[data-hj-state]').textContent(), 'متأخر يومين');
  assert.strictEqual(await late.locator('.hj-bar i.late').count(), 1);
  const red = await late.locator('[data-hj-state]').evaluate((x) => getComputedStyle(x).color);
  assert.match(red, /rgb\(155, 28, 18\)/, red);
  assert.ok(await late.locator('.hj-due.late').isVisible());
  assert.match(await late.locator('[data-hj-wa="ask"]').getAttribute('href'), /^https:\/\/wa\.me\/201112223344\?text=/);
  const askText = decodeURIComponent((await late.locator('[data-hj-wa="ask"]').getAttribute('href')).split('?text=')[1]);
  assert.ok(askText.startsWith('أهلًا مطبعة النور، بخصوص شغلانة طلب') && askText.includes(S.orders[1].number), askText);
  // The place's record and what we owe (Management sees amounts): the cost column.
  const nour = page.locator(`#tab-housejobs [data-hj-house="${S.nour.id}"]`);
  assert.match(await nour.locator('.hj-gmeta').textContent(), /طباعة DTF وملابس، شغلانتين برة/);
  assert.match(await nour.locator('[data-hj-owed]').textContent(), /ليه علينا .*١٧٠/);
  assert.ok(await nour.locator('.hj-cols').isVisible());
  assert.match(await nour.locator('[data-hj-cost]').first().textContent(), /٨٥/);
  assert.match(await nour.locator('[data-hj-house-wa]').getAttribute('href'), /^https:\/\/wa\.me\/201112223344$/);
  // The other rows' one action.
  assert.strictEqual(await page.textContent(`[data-hj-row="${S.ids.back}"] [data-hj-act="ok"]`), 'سليم ✓');
  assert.strictEqual(await page.textContent(`[data-hj-row="${S.ids.ready}"] [data-hj-act="back"]`), 'استلمناها');
  assert.match(await page.textContent(`[data-hj-row="${S.ids.working}"] .hj-due`), /من غير معاد/);
  assert.strictEqual(await page.textContent(`[data-hj-row="${S.ids.sample}"] [data-hj-state]`), 'مستني تأكيدهم');
  assert.match(await page.textContent(`[data-hj-row="${S.ids.sample}"] .hj-sent`), /النهارده/);
  await wordsOk(page, 'ar');
  assert.ok(await noSideScroll(page));
  await shot(page, 'board-owner-1366', { fullPage: true });

  // The chips and the search.
  await page.click('#tab-housejobs .na-chip[data-hj-chip="late"]');
  assert.deepStrictEqual(await rowIds(page), [S.ids.late]);
  await page.click('#tab-housejobs .hj-tile[data-hj-tile="back"]');
  assert.deepStrictEqual(await rowIds(page), [S.ids.back]);
  assert.strictEqual(await page.getAttribute('#tab-housejobs .na-chip[data-hj-chip="back"]', 'aria-pressed'), 'true');
  await page.click('#tab-housejobs .na-chip[data-hj-chip="all"]');
  await page.fill('#tab-housejobs [data-hj-q]', S.orders[2].number.replace('POD-', ''));
  assert.deepStrictEqual(await rowIds(page), [S.ids.ready]);
  await page.fill('#tab-housejobs [data-hj-q]', 'الامل');
  assert.deepStrictEqual((await rowIds(page)).sort(), [S.ids.ready, S.ids.working, S.ids.back].sort());
  await page.fill('#tab-housejobs [data-hj-q]', 'لا يوجد');
  assert.match(await page.textContent('#tab-housejobs [data-hj-empty]'), /مفيش شغلانات هنا/);
  await page.fill('#tab-housejobs [data-hj-q]', '');

  // A ready job collected from its row: back with us, waiting for the check.
  await page.click(`[data-hj-row="${S.ids.ready}"] [data-hj-act="back"]`);
  await waitToast(page, /اتسجل: رجعت عندنا/);
  await page.waitForSelector(`[data-hj-row="${S.ids.ready}"] [data-hj-act="ok"]`);
  // A job opens over the board in the side panel; Escape closes it.
  await page.click(`[data-hj-row="${S.ids.late}"] .hj-ord`);
  await page.waitForSelector('#hj-panel #hj-h');
  assert.match(await page.textContent('#hj-panel [data-hj-due]'), /\(متأخر يومين\)/);
  assert.match(await page.textContent('#hj-panel [data-hj-story]'), /أكدوا الاستلام[\s\S]*المعاد بقى[\s\S]*رجعت عندنا/);
  await shot(page, 'job-owner-1366');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#hj-panel', { state: 'detached' });
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Operations on a phone (360 px, no amounts): a job moved through every step, the sample first, a note and a new day, then checked and off the list', { timeout: 180000 }, async () => {
  const { ctx, page } = await signIn('operations', { lang: 'ar', width: 360 });
  await goTab(page, 'housejobs');
  await page.waitForSelector('#tab-housejobs [data-hj-row]');
  assert.ok(await noSideScroll(page), 'the board fits 360 px');
  assert.strictEqual(await page.locator('#tab-housejobs [data-hj-cost]').count(), 0, 'no cost');
  assert.strictEqual(await page.locator('#tab-housejobs [data-hj-owed]').count(), 0, 'no owed pill');
  assert.strictEqual(await page.locator('#tab-housejobs .with-cost').count(), 0);
  await wordsOk(page, 'ar');
  await shot(page, 'board-ops-360', { fullPage: true });

  const id = S.ids.sample;
  await page.click(`#tab-housejobs [data-hj-row="${id}"] .hj-name`);
  await page.waitForSelector('#hj-panel #hj-h');
  const panel = await page.locator('#hj-panel').boundingBox();
  assert.ok(panel.width >= 359 && panel.x <= 1, 'full screen');
  assert.strictEqual(await page.locator('#hj-panel [data-hj-money-card]').count(), 0, 'no money card');
  assert.match(await page.textContent('#hj-h'), /مج.*قطعة واحدة/);
  assert.match(await page.textContent('#hj-panel [data-hj-story]'), /اتبعتت لـمطبعة النور على واتساب.*ومحتاجة عينة الأول/);
  assert.match(await page.getAttribute('#hj-panel [data-hj-wa="remind"]', 'href'), /^https:\/\/wa\.me\/201112223344\?text=.+/);
  assert.ok(await noSideScroll(page));

  // They have it.
  await page.click('#hj-panel [data-hj-step="received"]');
  await waitToast(page, /اتسجل: استلموا الشغلانة/);
  // Being made: refused while the sample is needed and not fine (the server's words).
  await page.click('#hj-panel [data-hj-step="working"]');
  await waitToast(page, /محتاجة عينة/);
  assert.match(await page.textContent('#hj-panel [data-hj-failed]'), /محتاجة عينة/);
  assert.strictEqual((await asOwner('/api/admin/house-jobs')).jobs.find((j) => j.itemId === id).house.step, 'received');
  // A note.
  await page.click('#hj-panel [data-hj="note"]');
  await page.waitForSelector('dialog.ask-form[open] textarea');
  await page.fill('dialog.ask-form[open] textarea', 'الفيلم خلص، باقي الكبس');
  await page.click('dialog.ask-form[open] [value="ok"]');
  await waitToast(page, /الملاحظة اتحفظت/);
  await page.waitForFunction(() => /ملاحظة: "الفيلم خلص، باقي الكبس"/.test(document.querySelector('#hj-panel [data-hj-story]').textContent));
  // A new agreed day (the phone's own date picker).
  await page.click('#hj-panel [data-hj="due"]');
  await page.waitForSelector('#hj-ask input[type="date"]');
  await page.fill('#hj-ask input[type="date"]', day(5));
  await page.click('#hj-ask [value="ok"]');
  await waitToast(page, /المعاد اتغيّر/);
  assert.strictEqual((await asOwner('/api/admin/house-jobs')).jobs.find((j) => j.itemId === id).house.due, day(5));
  await page.waitForFunction(() => /المعاد بقى /.test(document.querySelector('#hj-panel [data-hj-story]').textContent));
  // The sample photo (the camera on a phone), read with the sign-in and opened large.
  assert.strictEqual(await page.getAttribute('#hj-panel [data-hj-file]', 'accept'), 'image/*');
  await page.setInputFiles('#hj-panel [data-hj-file]', { name: 'sample.png', mimeType: 'image/png', buffer: await art(400, 300, { r: 40, g: 90, b: 160 }) });
  await waitToast(page, /صورة العينة اتضافت/);
  await page.waitForFunction(() => { const i = document.querySelector('#hj-panel [data-hj-photos] img'); return i && i.src.startsWith('blob:') && i.naturalWidth > 0; });
  await page.click('#hj-panel [data-hj-photo][data-zoom-open]');
  await page.waitForSelector('.na-zoom .view img');
  assert.match(await page.getAttribute('.na-zoom .view img', 'src'), /^blob:/);
  await page.click('.na-zoom [data-zx]');
  await page.waitForSelector('.na-zoom', { state: 'detached' });
  assert.ok(await page.isVisible('#hj-panel [data-hj-verdict="wait"]'));
  // Fine; then being made, ready, collected.
  await page.click('#hj-panel [data-hj="sampleOk"]');
  await waitToast(page, /العينة تمام/);
  await page.waitForSelector('#hj-panel [data-hj-verdict="ok"]');
  assert.ok(await noSideScroll(page), 'the open job fits 360 px');
  await wordsOk(page, 'ar');
  if (SHOTS) {
    // (The whole job at once, from the top, without the toasts said so far.)
    await page.evaluate(() => { document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove()); document.querySelector('#hj-panel .na-panel-body').scrollTop = 0; });
    const tall = await page.evaluate(() => { const p = document.getElementById('hj-panel'); return p.querySelector('.na-panel-head').offsetHeight + p.querySelector('.na-panel-body').scrollHeight; });
    await page.setViewportSize({ width: 360, height: Math.min(2400, tall + 2) });
    await shot(page, 'job-ops-360');
    await page.setViewportSize({ width: 360, height: 740 });
  }
  await page.click('#hj-panel .hj-next[data-hj-step="working"]');
  await waitToast(page, /اتسجل: شغالين عليها/);
  await page.click('#hj-panel .hj-next[data-hj-step="ready"]');
  await waitToast(page, /اتسجل: جاهزة للاستلام/);
  await page.click('#hj-panel .hj-next[data-hj-step="back"]');
  await waitToast(page, /اتسجل: رجعت عندنا/);
  await page.waitForSelector('#hj-panel [data-hj="ok"]');
  assert.strictEqual(await page.locator('#hj-panel [data-hj-step]').count(), 0, 'no more steps');
  // Checked fine: finished, off the list, the panel closed.
  await page.click('#hj-panel [data-hj="ok"]');
  await waitToast(page, /الشغلانة خلصت/);
  await page.waitForSelector('#hj-panel', { state: 'detached' });
  assert.ok(!(await rowIds(page)).includes(id));
  const order = (await asOwner(`/api/admin/orders?ids=${S.orders[0].id}`)).orders[0];
  assert.strictEqual(order.items[0].status, 'printed');

  // Back with us, with a problem: asked why first; back to Production.
  await page.click(`#tab-housejobs [data-hj-row="${S.ids.back}"] [data-hj-act="bad"]`);
  await page.waitForSelector('dialog.ask-form[open] textarea');
  await page.click('dialog.ask-form[open] [value="ok"]');
  assert.ok(await page.isVisible('dialog.ask-form[open] .ask-form-msg'), 'why is needed');
  await page.fill('dialog.ask-form[open] textarea', 'الطباعة باهتة');
  await page.click('dialog.ask-form[open] [value="ok"]');
  await waitToast(page, /رجعت للإنتاج/);
  await page.waitForFunction((x) => !document.querySelector(`#tab-housejobs [data-hj-row="${x}"]`), S.ids.back);
  assert.strictEqual((await asOwner(`/api/admin/orders?ids=${S.orders[3].id}`)).orders[0].items[0].status, 'queued');
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Finance (English, computer): reads with amounts, changes nothing', { timeout: 90000 }, async () => {
  const { ctx, page } = await signIn('finance', { lang: 'en', width: 1366 });
  await goTab(page, 'housejobs');
  await page.waitForSelector('#tab-housejobs [data-hj-row]');
  assert.match(await page.textContent('#tab-housejobs .hj-lead'), /Every job that went out from us to a printer or workshop/);
  assert.ok(await page.locator('#tab-housejobs [data-hj-cost]').count() > 0, 'the cost column');
  assert.ok(await page.locator('#tab-housejobs [data-hj-owed]').count() > 0, 'what we owe');
  assert.strictEqual(await page.locator('#tab-housejobs [data-hj-act], #tab-housejobs [data-hj-wa]').count(), 0, 'no row actions');
  await page.click(`#tab-housejobs [data-hj-row="${S.ids.late}"] .hj-name`);
  await page.waitForSelector('#hj-panel #hj-h');
  assert.strictEqual(await page.locator('#hj-panel [data-hj-step], #hj-panel [data-hj-file], #hj-panel [data-hj-needs], #hj-panel [data-hj="due"], #hj-panel [data-hj="note"]').count(), 0);
  assert.match(await page.textContent('#hj-panel'), /Read only/);
  assert.ok(await page.isVisible('#hj-panel [data-hj-money-card]'));
  const text = await wordsOk(page, 'en');
  assert.match(text, /1 day late|2 days late/);
  // A language switch draws it again in Arabic, the badge with it.
  await page.keyboard.press('Escape');
  await page.waitForSelector('#hj-panel', { state: 'detached' });
  await switchLang(page);
  await page.waitForFunction(() => /كل شغلانة خرجت من عندنا/.test(document.querySelector('#tab-housejobs .hj-lead').textContent));
  await page.waitForFunction(() => document.getElementById('hj-count').textContent === '١');
  await wordsOk(page, 'ar');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
