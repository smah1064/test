'use strict';

// #251 (owner, 4 Dec 2026: "Yes for the new production rows"): a job row in «الإنتاج» carries two tags at most («⚡ سريع»،
// «متأخر»); the rest are plain lines: the order (its number opens it), where it is made (the printer's name opens
// «عند المطابع والورش»), and a red line only when late. The group's name is not said again in its rows.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { sendOut, madeOutside } = require('../made-outside');

let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const asOwner = (url, method, body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();

async function mugDesign() {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of r.files) {
    const body = f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 72);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  return r.id;
}
async function placeOrder(n, name) {
  const ids = [];
  for (let i = 0; i < n; i += 1) ids.push(await mugDesign());
  const q = await (await post('/api/cart/quote', { designIds: ids })).json();
  const approvals = {};
  for (const id of ids) approvals[id] = { proofHash: (await (await fetch(`${srv.base}/api/designs/${id}/proof`)).json()).proofHash };
  const o = await post('/api/orders', { customer: { name, phone: '01011112222', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: ids, expectedTotal: q.total, approvals });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(lang = 'en', viewport = { width: 1366, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => d.accept().catch(() => {}));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#dash:not([hidden])');
  await goTab(page, 'queue');
  return { ctx, page };
}

const day = (ms = 0) => new Date(Date.now() + ms).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
/** Sent today (the server refuses an agreed day in the past), then its agreed day moved to yesterday: late. */
/** A line's words as read (a link button's text is reported on its own line by innerText). */
const said = async (loc) => (await loc.innerText()).replace(/\n/g, '').replace(/ {2,}/g, ' ');
async function sendLate(itemId, houseId) {
  await asOwner(`/api/admin/items/${itemId}/send`, 'POST', { houseId, channel: 'whatsapp', due: day(), formats: ['png'] });
  srv.store.mutate((db) => { for (const o of db.orders) for (const it of o.items) if (it.id === itemId) it.house.due = day(-864e5); });
}

test('a late job at a printer on a 360 px phone: two tags at most, plain lines, links that work, a short row', { timeout: 180000 }, async () => {
  const o = await placeOrder(2, 'منى علي');
  const h = await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01011112222' });
  await sendLate(o.items[0].id, h.id);
  const { ctx, page } = await signIn('ar', { width: 360, height: 780 });
  try {
    const row = page.locator(`[data-job-row="${o.items[0].id}"]`);
    await row.waitFor();
    const head = row.locator(':scope > div').first();
    const tags = await head.locator(':scope > .pill').allTextContents();
    assert.ok(tags.length <= 2, JSON.stringify(tags));
    assert.deepStrictEqual(tags.map((x) => x.trim()), ['متأخر']);
    const text = await row.innerText();
    assert.match(await said(row.locator('.jl-late')), /^متأخرة: معادها كان /);
    assert.match(await said(row.locator('.jl-where')), /مطبعة النور، طباعة، برّه من النهارده|مطبعة النور، طباعة، برّه من/);
    assert.doesNotMatch(text, /اعرض الطلب/, 'the order number is the link now');
    assert.doesNotMatch(text, /عند المطبعة\/الورشة|عند المطابع والورش/, 'the group\'s name is not said again');
    assert.match(await said(row.locator('.jl-order')), new RegExp(`${o.number}، .*طلب .*: ٠ من ٢ خلصوا`));
    const height = await row.evaluate((e) => e.getBoundingClientRect().height);
    assert.ok(height <= 250, `row ${height} px`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sideways');
    // The order number opens the order.
    await row.locator('[data-show-order]').click();
    await page.waitForSelector('#na-panel');
    assert.match(await page.innerText('#na-panel'), new RegExp(o.number));
    // The other job of the order, not sent yet: one plain line for the kind of job, no tag.
    const other = page.locator(`[data-job-row="${o.items[1].id}"]`);
    assert.deepStrictEqual(await other.locator(':scope > div').first().locator(':scope > .pill').count(), 0);
    assert.strictEqual((await other.locator('.jl-where').innerText()).trim(), 'طباعة');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('on a computer: one line of tags at most, and the printer\'s name opens «عند المطابع والورش»', { timeout: 120000 }, async () => {
  const o = await placeOrder(1, 'Sara Adel');
  const h = await asOwner('/api/admin/houses', 'POST', { name: 'Al-Amal', whatsapp: '01011112223' });
  await sendLate(o.items[0].id, h.id);
  const { ctx, page } = await signIn('en');
  try {
    const row = page.locator(`[data-job-row="${o.items[0].id}"]`);
    await row.waitFor();
    const tops = await row.locator(':scope > div').first().locator(':scope > .pill').evaluateAll((els) => [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().top)))]);
    assert.ok(tops.length <= 1, JSON.stringify(tops));
    assert.match(await said(row.locator('.jl-where')), /^Al-Amal · Print · out since today/);
    assert.match(await said(row.locator('.jl-order')), /One item: ships as soon as it is finished/);
    await row.locator('.jl-house').click();
    await page.waitForSelector('#tab-housejobs:not([hidden])');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
