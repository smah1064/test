'use strict';

// The storekeeper's ticks in «الفريق والصلاحيات» (public/js/admin-staff.js; picture wh-8), in the browser against a
// real server: Management sees the «المخزن» role's ticks (the picture's words), changes one, sees it marked, saves it
// (the server keeps it), goes back to the starting ticks; the workshop's gap stays Management's (ticked, locked); an
// Operations person ticked to issue when the storekeeper is away; «مين عنده الدور ده» lists the storekeepers; a
// protected Management account (src/owners.js) sees the section too and is never offered for the cover (the server
// refuses it); someone else is refused by the server. Both languages; a phone never goes sideways; no page errors.
// Screenshots (ar 1366, en 1366, ar 360) go to $WH_SHOTS if set.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const ROLES = require('../../src/roles');

const SHOTS = process.env.WH_SHOTS || '';
let srv;
let browser;
let token;
const ids = {};
const tokens = {};
const PEOPLE = {
  sherif: { name: 'شريف', roles: ['owner'] },
  ahmed: { name: 'أحمد', roles: ['operations'] },
  mahmoud: { name: 'محمود حسن', roles: ['warehouse'] },
  sara: { name: 'سارة', roles: ['finance'] },
};
const pw = (who) => `${who}-long-password-2026`;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const call = (url, method, body, tk) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, token)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const [who, p] of Object.entries(PEOPLE)) {
    const r = await asOwner('/api/admin/staff', 'POST', { name: p.name, username: who, roles: p.roles });
    ids[who] = r.user.id;
    await post('/api/admin/setup', { token: new URL(r.setupLink, srv.base).searchParams.get('setup'), password: pw(who) });
    tokens[who] = (await (await post('/api/admin/login', { username: who, password: pw(who) })).json()).token;
  }
  browser = await loadPlaywright().chromium.launch();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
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
  await goTab(page, 'staff');
  await page.waitForSelector('#st-wh [data-st-wh-ticks] [data-st-wh-tick]');
  return { ctx, page };
}
// (From the top, so the sticky bars stay where they are; without the toasts: the docs' pictures.)
const shot = async (page, name) => { if (SHOTS) { await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: path.join(SHOTS, name), fullPage: true, style: '#toast-root{display:none!important}' }); } };
const checked = (page, sel) => page.getAttribute(sel, 'aria-checked');
const ticks = () => asOwner('/api/admin/warehouse/ticks');

test('Management: the storekeeper\'s ticks in the picture\'s words; one changed, marked, saved; back to the starting ticks', async () => {
  const { ctx, page } = await open();
  const box = '#st-wh [data-st-wh-ticks]';
  assert.strictEqual(await page.locator(`${box} [data-st-wh-tick]`).count(), ROLES.WH_TICKS.length);
  assert.match(await page.textContent(`${box} [data-st-wh-row="wh.issue"]`), /يصرف للإنتاج/);
  assert.match(await page.textContent(`${box} [data-st-wh-row="wh.bulk"]`), /يصرف للتشغيل \(مستلزمات وتغليف\)/);
  for (const x of ROLES.WH_TICKS) assert.strictEqual(await checked(page, `${box} [data-st-wh-tick="${x.id}"]`), String(x.start), x.id);
  // The workshop's gap: Management's, ticked and locked.
  assert.strictEqual(await page.locator(`${box} [role="switch"][aria-disabled="true"][aria-checked="true"]`).count(), 1);
  assert.ok(await page.locator(`${box} [data-st-wh-save]`).isDisabled(), 'nothing changed: nothing to save');
  // «يضيف ويعدّل الأصناف» on, «يشوف الكميات» off: both marked as changed.
  await page.click(`${box} [data-st-wh-tick="wh.items"]`);
  await page.click(`${box} [data-st-wh-tick="wh.qty"]`);
  assert.strictEqual(await page.locator(`${box} .tick.changed`).count(), 2);
  assert.strictEqual(await checked(page, `${box} [data-st-wh-tick="wh.items"]`), 'true');
  assert.doesNotMatch(await page.textContent('#st-wh'), /[٠-٩] ·|· [٠-٩]/);
  await shot(page, 'ticks-ar-1366.png');
  await page.click(`${box} [data-st-wh-save]`);
  await page.waitForFunction(() => !document.querySelector('#st-wh .tick.changed') && document.querySelector('#st-wh [data-st-wh-save]').disabled);
  let r = await ticks();
  assert.ok(r.saved);
  assert.deepStrictEqual([r.ticks.find((x) => x.id === 'wh.items').on, r.ticks.find((x) => x.id === 'wh.qty').on], [true, false]);
  // Back to the starting ticks, saved.
  await page.click(`${box} [data-st-wh-reset]`);
  assert.strictEqual(await page.locator(`${box} .tick.changed`).count(), 2);
  await page.click(`${box} [data-st-wh-save]`);
  await page.waitForFunction(() => !document.querySelector('#st-wh .tick.changed'));
  r = await ticks();
  assert.deepStrictEqual(r.ticks.map((x) => x.on), ROLES.WH_TICKS.map((x) => x.start));
  assert.deepStrictEqual(page.boxes, [], 'no browser boxes');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Management: an Operations person ticked to issue when the storekeeper is away; the storekeepers listed; no protected account offered', async () => {
  const { ctx, page } = await open();
  const cover = '#st-wh [data-st-wh-cover-card]';
  assert.strictEqual(await page.locator(`${cover} [data-st-wh-person]`).count(), 1, 'only Ahmed (Operations)');
  assert.strictEqual(await page.locator(`${cover} [data-st-wh-person="${ids.sherif}"]`).count(), 0);
  const sw = `${cover} [data-st-wh-cover="${ids.ahmed}"]`;
  assert.strictEqual(await checked(page, sw), 'false');
  await page.click(sw);
  await page.waitForFunction((s) => document.querySelector(s) && document.querySelector(s).getAttribute('aria-checked') === 'true', sw);
  assert.strictEqual((await ticks()).cover.find((c) => c.id === ids.ahmed).issue, true);
  await page.click(sw);
  await page.waitForFunction((s) => document.querySelector(s) && document.querySelector(s).getAttribute('aria-checked') === 'false', sw);
  assert.strictEqual((await ticks()).cover.find((c) => c.id === ids.ahmed).issue, false);
  // «مين عنده الدور ده».
  assert.match(await page.textContent(`#st-wh [data-st-wh-who] [data-st-wh-keeper="${ids.mahmoud}"]`), /محمود حسن.*المخزن/s);
  // The server never changes a protected Management account, and refuses everyone but Management.
  assert.strictEqual((await call(`/api/admin/warehouse/cover/${ids.sherif}`, 'PUT', { issue: true }, token)).status, 403);
  for (const who of ['ahmed', 'mahmoud', 'sara']) assert.strictEqual((await call('/api/admin/warehouse/ticks', 'GET', null, tokens[who])).status, 403, who);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a protected Management account signed in himself sees the ticks too', async () => {
  const { ctx, page } = await open({ who: 'sherif' });
  assert.strictEqual(await page.locator('#st-wh [data-st-wh-tick]').count(), ROLES.WH_TICKS.length);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('English, and a phone: the picture\'s words; nothing goes sideways; every switch big enough to tap', async () => {
  {
    const { ctx, page } = await open({ lang: 'en' });
    const text = await page.textContent('#st-wh');
    assert.match(text, /Issue to production/);
    assert.match(text, /Bulk issue \(supplies and packaging\)/);
    assert.doesNotMatch(text, /[«»]/);
    await shot(page, 'ticks-en-1366.png');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
  {
    const { ctx, page } = await open({ width: 360 });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 1, `${wide}px sideways`);
    const small = await page.$$eval('#st-wh .wh-sw:not([aria-disabled])', (els) => els.filter((e) => e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 44).length);
    assert.strictEqual(small, 0);
    const over = await page.$$eval('#st-wh .wcard', (els) => els.filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 || e.getBoundingClientRect().left < -1).length);
    assert.strictEqual(over, 0);
    await page.locator('#st-wh').scrollIntoViewIfNeeded();
    await shot(page, 'ticks-ar-360.png');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
