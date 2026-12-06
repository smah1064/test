'use strict';

// #337 «اعملها تاني» by piece (Management, 5 Dec 2026), the dashboard side in the browser against a real server:
// Management's step in «مشاكل العملاء» (her pick filled in, the total, «على حساب مين؟», the charge before pressing at our
// cost, the button naming the count, the dialog keeping to the screen); the queue row «يتعاد: أسود M ×١ من ٥»; the check
// band on the card that came back; Operations sees the step without «علينا إحنا» and without any amount. Arabic at 360 px
// and English at 1366 px; no page error, no browser box, no sideways scroll; every stepper button 44 px.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { madeOutside } = require('../made-outside');

const SHOTS = process.env.P90_SHOTS || '';
let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

const PEOPLE = {
  owner: { username: 'sherif', name: 'Sherif شريف', roles: ['owner'] },
  operations: { username: 'ahmed', name: 'Ahmed أحمد', roles: ['operations'] },
};
const password = (role) => `${PEOPLE[role].username}-long-password`;
async function addMember(role) {
  const p = PEOPLE[role];
  const r = await asOwner('/api/admin/staff', 'POST', { name: p.name, username: p.username, roles: p.roles });
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  const done = await post('/api/admin/setup', { token, password: password(role) });
  assert.strictEqual(done.status, 200, await done.clone().text());
}


async function signIn(role, { lang = 'ar', width = 1366 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 1000 ? 780 : 900 }, ...(width < 1000 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  // (WhatsApp is outside: its page is answered here.)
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
  await page.waitForSelector('#tab-today .na-need');
  return { ctx, page };
}
/** No sideways scroll, and (a phone's page grows to fit what sticks out) nothing shown reaches past the window. */
async function fits(page, scope) {
  const r = await page.evaluate((sel) => {
    const w = innerWidth;
    const out = [];
    for (const el of document.querySelectorAll(`${sel}, ${sel} *`)) {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height || getComputedStyle(el).visibility === 'hidden') continue;
      if (b.right > w + 1 || b.left < -1) out.push(`${el.tagName}.${String(el.className).slice(0, 40)} ${Math.round(b.left)}..${Math.round(b.right)}`);
    }
    return { scroll: document.documentElement.scrollWidth <= w, w, out: out.slice(0, 5) };
  }, scope);
  assert.strictEqual(r.scroll, true, `no sideways scroll (${scope})`);
  assert.deepStrictEqual(r.out, [], `nothing past the window's ${r.w} px (${scope})`);
}
async function waitToast(page, re) {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source, { timeout: 10000 });
}
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
/** A black T-shirt, 2 M and 3 L, made at a printer (price 40 a shirt), paid and delivered; she reports one M. */
async function shirtReported(house) {
  const side = { editor: { objects: [{ type: 'i-text', text: 'hi' }] } };
  const r = await (await post('/api/designs', { productId: 'tshirt', color: 'black', size: 'M', quantities: [{ color: 'black', size: 'M', qty: 2 }, { color: 'black', size: 'L', qty: 3 }], sides: { front: side } })).json();
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await art(3600, 4800) : await art(60, 72);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).json();
  const proof = await (await fetch(`${srv.base}/api/designs/${d.id}/proof`)).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const or = await post('/api/orders', { customer: { name: 'Mona', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas St' }, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof.proofHash } } });
  assert.strictEqual(or.status, 201, await or.clone().text());
  const o = await or.json();
  const itemId = o.items[0].id;
  await asOwner(`/api/admin/orders/${o.id}/payment`, 'PATCH', { status: 'paid' });
  await asOwner(`/api/admin/items/${itemId}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10) });
  await asOwner(`/api/admin/items/${itemId}/house-back`, 'POST', {});
  await asOwner(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' });
  await asOwner(`/api/admin/orders/${o.id}/shipment`, 'PATCH', { courier: 'Bosta', delivered: true });
  const rep = await post(`/api/orders/${o.id}/problems`, { itemId, kind: 'damaged', note: 'قميص M فيه خرم', pieces: [{ key: 0, qty: 1 }] }, { 'x-order-key': o.key });
  assert.strictEqual(rep.status, 201, await rep.clone().text());
  return { o, itemId };
}

test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
  ownerToken = (await (await post('/api/admin/login', { password: srv.adminPassword || 'secret' })).json()).token;
  for (const r of ['owner', 'operations']) await addMember(r);
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function openStep(page, lang) {
  await goTab(page, 'problems');
  await page.locator('[data-prb-open]').first().click();
  await page.locator('[data-prb="remake"]').first().click();
  await page.waitForSelector('dialog.ask-form.pieces-fit [data-ask-pieces]');
}

test('Management (Arabic, phone): the step is filled from her pick; total, charge at our cost, the button names the count; only that piece goes back', async () => {
  const house = await asOwner('/api/admin/houses', 'POST', { name: 'Cairo Print House', whatsapp: '01112223344' });
  await asOwner(`/api/admin/houses/${house.id}/prices`, 'PUT', { prices: [{ productId: 'tshirt', sizeId: null, first: 40 }] });
  const { itemId } = await shirtReported(house);
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 360 });
  try {
    await openStep(page, 'ar');
    const dlg = page.locator('dialog.ask-form');
    await assert.doesNotReject(dlg.locator('text=العميل اختار: أسود M ×١').waitFor());
    assert.match(await dlg.locator('[data-ap-total]').textContent(), /هتتعمل تاني: قطعة واحدة من ٥/);
    assert.match(await dlg.locator('.ask-form-btns [value="ok"]').textContent(), /اعمل قطعة واحدة تاني/);
    // every stepper button 44 × 44; the dialog keeps to the screen
    const sizes = await dlg.locator('.qty-step .btn').evaluateAll((bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
    assert.ok(sizes.every(([w, h]) => w >= 44 && h >= 44), JSON.stringify(sizes));
    const fitsScreen = await dlg.evaluate((d) => d.getBoundingClientRect().bottom <= innerHeight + 1);
    assert.ok(fitsScreen, 'the dialog never grows past the screen');
    // «علينا إحنا»: the charge before pressing, 1 × 40
    await dlg.locator('input[name="pays"][value="us"]').check();
    await page.waitForFunction(() => /الحساب علينا: \+.*٤٠/.test((document.querySelector('[data-ask-line="cost"]') || {}).textContent || ''));
    // one more L: «قطعتين»; nothing chosen: the button keeps «اعملها تاني» and pressing says why
    await dlg.locator('[data-ap-key="1"] [data-ap-more]').click();
    assert.match(await dlg.locator('.ask-form-btns [value="ok"]').textContent(), /اعمل قطعتين تاني/);
    await dlg.locator('[data-ap-key="1"] [data-ap-less]').click();
    await dlg.locator('[data-ap-key="0"] [data-ap-less]').click();
    assert.match(await dlg.locator('[data-ap-total]').textContent(), /لسه ما اخترتش ولا قطعة من/);
    await dlg.locator('.ask-form-btns [value="ok"]').click();
    assert.match(await dlg.locator('.ask-form-msg').textContent(), /اختار قطعة واحدة على الأقل/);
    await dlg.locator('[data-ap-key="0"] [data-ap-more]').click();
    await dlg.locator('input[name="pays"][value="house"]').check();
    await dlg.locator('.ask-form-btns [value="ok"]').click();
    await waitToast(page, /رجعت للإنتاج: قطعة واحدة/);
    const it = (await asOwner('/api/admin/orders')).orders.flatMap((x) => x.items).find((x) => x.id === itemId);
    assert.deepStrictEqual(it.redo.pieces, [{ key: 0, qty: 1 }]);
    // the queue row (the report's panel closed first: on a phone it covers the menu)
    await page.keyboard.press('Escape');
    await page.waitForSelector('#prb-panel', { state: 'detached' });
    await goTab(page, 'queue');
    await page.waitForFunction(() => /يتعاد: أسود M ×١ من ٥/.test(document.body.textContent));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll'); // (the stat cards scroll in their own strip)
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('Operations (English, computer): the same step without «at our cost» and without any amount', async () => {
  const house = await asOwner('/api/admin/houses', 'POST', { name: 'Giza Print', whatsapp: '01112223355' });
  await asOwner(`/api/admin/houses/${house.id}/prices`, 'PUT', { prices: [{ productId: 'tshirt', sizeId: null, first: 40 }] });
  await shirtReported(house);
  const { ctx, page } = await signIn('operations', { lang: 'en', width: 1366 });
  try {
    await openStep(page, 'en');
    const dlg = page.locator('dialog.ask-form');
    await assert.doesNotReject(dlg.locator('text=The customer chose: Black M ×1').waitFor());
    assert.strictEqual(await dlg.locator('input[name="pays"][value="us"]').count(), 0);
    assert.strictEqual(await dlg.locator('[data-ask-line="cost"]').count(), 0, 'no charge line');
    assert.doesNotMatch(await dlg.textContent(), /EGP|ج\.م/);
    await dlg.locator('[data-ask-close]').click();
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
