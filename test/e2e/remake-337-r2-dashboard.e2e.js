'use strict';

// #337 card R2 (Management, 5 Dec 2026), the dashboard in the browser: Management's step «أنهي أسماء تتعمل تاني؟» opens
// with her names ticked (12 names: the search shows), the note counts names, the button names the count, and only the
// ticked name goes back; the queue row reads «يتعاد: اسم واحد من ١٢ (…)». Operations at «عند المطابع والورش»: «فيها
// مشكلة» on a photo set asks which photos (nothing ticked, a photo's copies start at 1), with the printer only.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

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
const day = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
const NAMES = ['Ahmed Samir', 'منى علي', 'Sara Hassan', 'كريم عادل', 'Laila Mahmoud', 'يوسف عادل', 'Omar Fathy', 'نور حسن', 'Hana Adel', 'مريم سعيد', 'Ali Nabil', 'سلمى رامي'];
const PHOTOS = [{ size: '10x15', copies: 1, orientation: 'portrait', dpi: 300 }, { size: '13x18', copies: 3, orientation: 'portrait', dpi: 300 }];
const solid = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 230, g: 230, b: 220, alpha: 1 } } }).png().toBuffer();
const jpeg = (w, h) => sharp({ create: { width: w, height: h, channels: 3, background: '#3a7bd5' } }).jpeg({ quality: 70 }).toBuffer();
const px = (cm) => Math.round((cm / 2.54) * 300);
async function order(designId) {
  const proof = await (await fetch(`${srv.base}/api/designs/${designId}/proof`)).json();
  const q = await (await post('/api/cart/quote', { designIds: [designId] })).json();
  const or = await post('/api/orders', { customer: { name: 'Mona', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas St' }, designIds: [designId], expectedTotal: q.total, approvals: { [designId]: { proofHash: proof.proofHash } } });
  assert.strictEqual(or.status, 201, await or.clone().text());
  const o = await or.json();
  await asOwner(`/api/admin/orders/${o.id}/payment`, 'PATCH', { status: 'paid' });
  // (A names list waits for the team's review first.)
  for (const it of o.items) if (it.status === 'review') await asOwner(`/api/admin/items/${it.id}/review`, 'POST', { action: 'approve' });
  return o;
}
async function namesOrder() {
  const BOX = { x: 100, y: 200, w: 700, h: 150 };
  const r = await (await post('/api/designs', { productId: 'bizcards', color: 'matte', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: '{Name}' }] } } }, merge: { columns: ['Name'], rows: NAMES.map((n) => [n]), sides: { front: { box: BOX } } } })).json();
  const pics = await Promise.all(NAMES.map(() => solid(BOX.w, BOX.h)));
  for (const name of r.files) {
    let body = await solid(60, 36);
    if (name === 'front-print.png' || name === 'front-merge-base.png') body = await solid(1098, 648);
    if (name === 'front-merge.bin') body = Buffer.concat(pics);
    if (name.endsWith('.svg')) body = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>');
    await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).json();
  return order(d.id);
}
async function photosOrder() {
  const c = await (await post('/api/photosets', { color: 'gloss', options: { border: 'white' }, photos: PHOTOS })).json();
  const cm = { '10x15': [10, 15], '13x18': [13, 18] };
  for (const name of c.files) {
    const i = Number(name.match(/(\d{3})/)[1]) - 1;
    await fetch(`${srv.base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: name.startsWith('photo-') ? await jpeg(...cm[PHOTOS[i].size].map(px)) : await jpeg(200, 300) });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } })).json();
  return order(d.id);
}
let house;
test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
  ownerToken = (await (await post('/api/admin/login', { password: srv.adminPassword || 'secret' })).json()).token;
  for (const r of ['owner', 'operations']) await addMember(r);
  house = await asOwner('/api/admin/houses', 'POST', { name: 'Cairo Print House', whatsapp: '01112223344' });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});
const itemOf = async (itemId) => (await asOwner('/api/admin/orders')).orders.flatMap((x) => x.items).find((x) => x.id === itemId);

test('Management (Arabic, phone): the names step opens with her names ticked; one name goes back; the queue row says it', async () => {
  const o = await namesOrder();
  const itemId = o.items[0].id;
  await asOwner(`/api/admin/items/${itemId}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['merge-pdf'], due: day(3) });
  await asOwner(`/api/admin/items/${itemId}/house-back`, 'POST', {});
  await asOwner(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' });
  await asOwner(`/api/admin/orders/${o.id}/shipment`, 'PATCH', { courier: 'Bosta', delivered: true });
  const rep = await post(`/api/orders/${o.id}/problems`, { itemId, kind: 'damaged', note: 'باهتة', rows: [1, 3] }, { 'x-order-key': o.key });
  assert.strictEqual(rep.status, 201, await rep.clone().text());
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 360 });
  try {
    await goTab(page, 'problems');
    await page.locator('[data-prb-open]').first().click();
    await page.locator('[data-prb="remake"]').first().click();
    const dlg = page.locator('dialog.ask-form[open]');
    await dlg.locator('[data-ap-kind="names"]').waitFor();
    assert.match(await dlg.locator('legend').first().textContent(), /أنهي أسماء تتعمل تاني؟/);
    assert.match(await dlg.textContent(), /العميل اختار: \u2068?منى علي\u2069?، \u2068?كريم عادل/);
    assert.strictEqual(await dlg.locator('.ap-tick.is-on').count(), 2, 'her two names ticked');
    assert.ok(await dlg.locator('.ap-search input').isVisible(), 'the search above 10 rows');
    assert.match(await dlg.locator('.ap-chosen-t').textContent(), /هتتعمل تاني: اسمين من ١٢/);
    assert.match(await dlg.locator('.ask-form-btns [value="ok"]').textContent(), /اعمل اسمين تاني/);
    // The search finds «كريم» with its hamza and ta folded; untick it.
    await dlg.locator('.ap-search input').fill('كريم');
    assert.strictEqual(await dlg.locator('.ap-tick').count(), 1);
    await dlg.locator('.ap-tick input').uncheck();
    assert.match(await dlg.locator('.ask-form-btns [value="ok"]').textContent(), /اعمل اسم واحد تاني/);
    const sizes = await dlg.locator('.ap-tick > label').evaluateAll((ls) => ls.map((l) => Math.round(l.getBoundingClientRect().height)));
    assert.ok(sizes.every((h) => h >= 44), JSON.stringify(sizes));
    await dlg.locator('.ask-form-btns [value="ok"]').click();
    await waitToast(page, /رجعت للإنتاج: اسم واحد/);
    const it = await itemOf(itemId);
    assert.deepStrictEqual(it.redo.rows, [{ i: 1, name: 'منى علي' }]);
    await page.keyboard.press('Escape');
    await page.waitForSelector('#prb-panel', { state: 'detached' });
    await goTab(page, 'queue');
    await page.waitForFunction(() => /يتعاد: اسم واحد من ١٢ \(\u2068?منى علي\u2069?\)/.test(document.body.textContent));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('Operations (English, computer): «Has a problem» on a photo set asks which photos; copies start at 1; the printer only', async () => {
  const o = await photosOrder();
  const itemId = o.items[0].id;
  await asOwner(`/api/admin/items/${itemId}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['photos-zip'], due: day(3) });
  await asOwner(`/api/admin/items/${itemId}/house-back`, 'POST', {});
  const { ctx, page } = await signIn('operations', { lang: 'en', width: 1366 });
  try {
    await goTab(page, 'housejobs');
    const row = `#tab-housejobs [data-hj-row="${itemId}"]`;
    await page.waitForSelector(`${row} [data-hj-act="bad"]`);
    await page.click(`${row} [data-hj-act="bad"]`);
    const dlg = page.locator('dialog.ask-form[open]');
    await dlg.locator('[data-ap-kind="photos"]').waitFor();
    assert.strictEqual(await dlg.locator('.ap-tick.is-on').count(), 0, 'nothing ticked at first');
    assert.strictEqual(await dlg.locator('input[name="pays"]').count(), 1, 'the printer only');
    await dlg.locator('textarea').fill('Scratched');
    await dlg.locator('.ask-form-btns [value="ok"]').click();
    assert.match(await dlg.locator('.ask-form-msg').textContent(), /Choose at least one photo\./);
    await dlg.locator('[data-ap-key="2"] input[type=checkbox]').check();
    assert.strictEqual(await dlg.locator('[data-ap-key="2"] .qty-n').textContent(), '1', 'a photo ticked here starts at 1 copy');
    await dlg.locator('.ask-form-btns [value="ok"]').click();
    await waitToast(page, /.+/);
    const it = await itemOf(itemId);
    assert.deepStrictEqual([it.redo.prints, it.redo.pays], [[{ n: 2, copies: 1 }], 'house']);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
