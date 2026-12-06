'use strict';

// #337 Part B (Management, 5 Dec 2026): «فيها مشكلة» at a check asks which pieces go back, in the browser against a real
// server. Dialog A («عند المطابع والورش»), Management in Arabic on a phone: the forced note, nothing chosen at first, the
// reason's sentence then «اختار قطعة واحدة على الأقل», «على حساب مين؟» with «علينا إحنا» and the charge line; only the chosen
// piece goes back. Operations in English on a computer: a plan's job in dialog A (its part's lines, no hint, no «at our
// cost», no amount), and dialog B on a plan's part in Production, whose cell then says the pieces going back.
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
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
const day = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
/** A black T-shirt, 2 M and 3 L, paid; optionally with a work plan: part A = 2 M + 1 L, part B = 2 L, one DTF step. */
async function shirtOrder({ plan = false } = {}) {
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
  if (plan) await asOwner(`/api/admin/items/${itemId}/plan`, 'PUT', { parts: [{ lines: [{ key: 0, qty: 2 }, { key: 1, qty: 1 }] }, { lines: [{ key: 0, qty: 0 }, { key: 1, qty: 2 }] }], steps: [{ process: 'dtf', sides: ['front'] }] });
  return { o, itemId };
}
const sendBack = async (itemId, house, jobId) => {
  await asOwner(`/api/admin/items/${itemId}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due: day(3), ...(jobId ? { jobId } : {}) });
  await asOwner(`/api/admin/items/${itemId}/house-back${jobId ? `?job=${encodeURIComponent(jobId)}` : ''}`, 'POST', {});
};
let house;
test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
  ownerToken = (await (await post('/api/admin/login', { password: srv.adminPassword || 'secret' })).json()).token;
  for (const r of ['owner', 'operations']) await addMember(r);
  house = await asOwner('/api/admin/houses', 'POST', { name: 'Cairo Print House', whatsapp: '01112223344' });
  await asOwner(`/api/admin/houses/${house.id}/prices`, 'PUT', { prices: [{ productId: 'tshirt', sizeId: null, first: 40 }] });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});
const itemOf = async (itemId) => (await asOwner('/api/admin/orders')).orders.flatMap((x) => x.items).find((x) => x.id === itemId);

test('dialog A, Management (Arabic, phone): which pieces, who pays, the charge; only the chosen piece goes back', async () => {
  const { itemId } = await shirtOrder();
  await sendBack(itemId, house);
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 360 });
  try {
    await goTab(page, 'housejobs');
    const row = `#tab-housejobs [data-hj-row="${itemId}"]`;
    await page.waitForSelector(`${row} [data-hj-act="bad"]`);
    await page.click(`${row} [data-hj-act="bad"]`);
    const dlg = page.locator('dialog.ask-form[open]');
    await dlg.locator('[data-ask-pieces]').waitFor();
    assert.match(await dlg.locator('p.muted').first().textContent(), /القطع اللي هتختارها هترجع للإنتاج تتعمل تاني/);
    assert.match(await dlg.locator('legend').first().textContent(), /أنهي قطع تتعمل تاني؟/);
    assert.match(await dlg.textContent(), /دول بس اللي هيرجعوا للإنتاج وللمطبعة\/الورشة/);
    assert.match(await dlg.locator('[data-ap-total]').textContent(), /لسه ما اخترتش ولا قطعة من/);
    assert.strictEqual(await dlg.locator('input[name="pays"]').count(), 2, 'the printer, or «علينا إحنا»');
    // Both failing: the reason's sentence first, then the pieces'.
    await dlg.locator('.ask-form-btns [value="ok"]').click();
    assert.match(await dlg.locator('.ask-form-msg').textContent(), /اكتب المشكلة الأول\. اختار قطعة واحدة على الأقل\./);
    await dlg.locator('textarea').fill('خرم في قميص L');
    await dlg.locator('.ask-form-btns [value="ok"]').click();
    assert.match(await dlg.locator('.ask-form-msg').textContent(), /^اختار قطعة واحدة على الأقل\.$/);
    // One L; the charge line: free at the printer's cost, then 1 × 40 at ours.
    await dlg.locator('[data-ap-key="1"] [data-ap-more]').click();
    assert.match(await dlg.locator('[data-ap-total]').textContent(), /هتتعمل تاني: قطعة واحدة من ٥/);
    assert.match(await dlg.locator('[data-ask-line="cost"]').textContent(), /الحساب: مفيش، Cairo Print House هتعملها تاني ببلاش/);
    await dlg.locator('input[name="pays"][value="us"]').check();
    await page.waitForFunction(() => /الحساب علينا: \+.*٤٠/.test((document.querySelector('[data-ask-line="cost"]') || {}).textContent || ''));
    const sizes = await dlg.locator('.qty-step .btn').evaluateAll((bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
    assert.ok(sizes.every(([w, h]) => w >= 44 && h >= 44), JSON.stringify(sizes));
    assert.ok(await dlg.evaluate((d) => d.getBoundingClientRect().bottom <= innerHeight + 1), 'the dialog keeps to the screen');
    await dlg.locator('.ask-form-btns [value="ok"]').click();
    await waitToast(page, /رجعت للإنتاج/);
    const it = await itemOf(itemId);
    assert.deepStrictEqual([it.redo.pieces, it.redo.pays, it.redo.src], [[{ key: 1, qty: 1 }], 'us', 'check']);
    await fits(page, '#tab-housejobs');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('Operations (English, computer): a plan\'s job in dialog A and a plan\'s part in dialog B; no «at our cost», no amount', async () => {
  const { itemId } = await shirtOrder({ plan: true });
  await sendBack(itemId, house, 's1:A');
  await sendBack(itemId, house, 's1:B');
  const { ctx, page } = await signIn('operations', { lang: 'en', width: 1366 });
  try {
    // Dialog A, part A: its own lines (M up to 2, L up to 1), no hint under the legend, the plan's note.
    await goTab(page, 'housejobs');
    const rowA = `#tab-housejobs [data-hj-row="${itemId}~s1:A"]`;
    await page.waitForSelector(`${rowA} [data-hj-act="bad"]`);
    await page.click(`${rowA} [data-hj-act="bad"]`);
    let dlg = page.locator('dialog.ask-form[open]');
    await dlg.locator('[data-ask-pieces]').waitFor();
    assert.match(await dlg.textContent(), /The pieces you choose from this part go back to the work plan/);
    assert.doesNotMatch(await dlg.textContent(), /Only these go back to Production/);
    assert.deepStrictEqual(await dlg.locator('.ap-of').allTextContents(), ['of 2', 'of 1']);
    assert.strictEqual(await dlg.locator('input[name="pays"]').count(), 1, 'the printer only');
    assert.strictEqual(await dlg.locator('[data-ask-line="cost"]').count(), 0, 'no charge line');
    await dlg.locator('textarea').fill('Faded print');
    await dlg.locator('[data-ap-key="0"] [data-ap-more]').click();
    assert.match(await dlg.locator('[data-ap-total]').textContent(), /1 piece of 3|one piece of 3/i);
    await dlg.locator('.ask-form-btns [value="ok"]').click();
    await waitToast(page, /.+/);
    let it = await itemOf(itemId);
    let a = it.plan.jobs.find((j) => j.id === 's1:A');
    assert.deepStrictEqual([a.redos.slice(-1)[0].pieces, a.redos.slice(-1)[0].pays], [[{ key: 0, qty: 1 }], 'house']);
    assert.doesNotMatch(await page.textContent('#tab-housejobs'), /EGP|ج\.م/);

    // Dialog B, part B in Production (2 L).
    await goTab(page, 'queue');
    await page.waitForSelector(`[data-job-row="${itemId}"] [data-toggle-item]`);
    await page.click(`[data-job-row="${itemId}"] [data-toggle-item]`);
    await page.waitForSelector('#na-panel [data-plan-job="s1:B"] [data-plan-redo]');
    // Part A's cell says the piece going back and the good ones.
    assert.match(await page.innerText('#na-panel [data-plan-job="s1:A"]'), /To redo: .*M ×1 of 3/);
    assert.match(await page.innerText('#na-panel [data-plan-job="s1:A"]'), /2 of 3 fine/);
    await page.click('#na-panel [data-plan-job="s1:B"] [data-plan-redo]');
    dlg = page.locator('dialog.ask-form[open]');
    await dlg.locator('[data-ask-pieces]').waitFor();
    assert.deepStrictEqual(await dlg.locator('.ap-of').allTextContents(), ['of 2']);
    assert.strictEqual(await dlg.locator('input[name="pays"]').count(), 1);
    await dlg.locator('.ask-form-btns [value="ok"]').click();
    assert.match(await dlg.locator('.ask-form-msg').textContent(), /Choose at least one piece\./);
    await dlg.locator('input[name="reason"]').fill('Smudged');
    await dlg.locator('[data-ap-key="1"] [data-ap-more]').click();
    await dlg.locator('.ask-form-btns [value="ok"]').click();
    await page.waitForFunction(() => /To redo: .*L ×1 of 2/.test((document.querySelector('#na-panel [data-plan-job="s1:B"]') || {}).innerText || ''));
    it = await itemOf(itemId);
    const b = it.plan.jobs.find((j) => j.id === 's1:B');
    assert.deepStrictEqual(b.redos.slice(-1)[0].pieces, [{ key: 1, qty: 1 }]);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
