'use strict';

// «المخزن» → «جرد» and «الموافقات»: the QA fixes of 3 Dec 2026 in the browser against a real server
// (public/js/admin-warehouse-count.js, public/js/admin-warehouse-decide.js), on a phone (360 px) in Arabic and English:
//  - #222: a line still to count says which waste waiting for approval holds pieces of it (not counted with the shelf);
//    Management's count card says the system's number leaves them out: «على الرف ٣٥، منهم ٥ هالك مستني موافقة (WST-0001)».
//  - #225: rejected waste shows Management's reason next to «اترفض».
//  - #227: no photo button on waste Management decided.
//  - #226: a count in progress is cancelled from its screen, after a confirm: «اتلغى» in the list, its lines free.
//  - #216: a box counted in pieces asks for whole numbers (the number keypad); film in metres keeps its decimals.
// Nothing sideways, finger-size controls, no page errors.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.WH_SHOTS || ''; // (screenshots, when set)
const shot = async (page, name, loc = null) => { if (SHOTS) await (loc || page).screenshot({ path: path.join(SHOTS, name), ...(loc ? {} : { fullPage: true }) }); };

let srv;
let browser;
let token;
let keeper;
const ids = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const as = (tk) => (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const owner = as(token);
  const carton = (await owner('/api/admin/warehouse/items', 'POST', { name: 'كرتونة صغيرة 20×20', unit: 'piece', kind: 'packaging', lowAt: 10 })).item;
  const film = (await owner('/api/admin/warehouse/items', 'POST', { name: 'فيلم DTF', unit: 'meter', kind: 'supply', lowAt: 2 })).item;
  Object.assign(ids, { carton: carton.id, film: film.id });
  await owner('/api/admin/warehouse/opening', 'POST', { lines: [{ materialId: carton.id, variantId: '', counted: 35, unitCost: 4 }, { materialId: film.id, variantId: '', counted: 10, unitCost: 40 }] });
  const r = await owner('/api/admin/staff', 'POST', { name: 'محمود حسن', username: 'mahmoud', roles: ['warehouse'] });
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: 'mahmoud-long-password' });
  keeper = (await (await post('/api/admin/login', { username: 'mahmoud', password: 'mahmoud-long-password' })).json()).token;
  const k = as(keeper);
  // His waste: 5 cartons waiting (WST-0001); 3 more, rejected with Management's reason (WST-0002).
  ids.w1 = (await k('/api/admin/warehouse/waste', 'POST', { lines: [{ materialId: carton.id, variantId: '', qty: 5 }], reason: 'اتبلّت' })).note;
  ids.w2 = (await k('/api/admin/warehouse/waste', 'POST', { lines: [{ materialId: carton.id, variantId: '', qty: 3 }], reason: 'مطبوقة' })).note;
  await owner(`/api/admin/warehouse/waste/${ids.w2.id}/decide`, 'POST', { approve: false, why: 'الكراتين سليمة، استخدمها' });
  // His count of both, in progress.
  ids.cnt = (await k('/api/admin/warehouse/counts', 'POST', { kind: 'free', lines: [{ materialId: carton.id, variantId: '' }, { materialId: film.id, variantId: '' }] })).note;
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who = 'owner', width = 360, lang = 'ar', tab = 'warehouse' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, tab);
  if (tab === 'warehouse') {
    await page.waitForSelector('#wh-root .wnums');
    await page.click('#wh-root .parts [data-wh-view="count"]');
    await page.waitForSelector('#wh-root [data-wh-part="count"] .wnums');
  }
  return { ctx, page };
}
const plain = (s) => String(s == null ? '' : s).replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
const text = async (page, sel) => plain(await page.textContent(sel));
async function noSideways(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const small = await page.$$eval('#wh-root .wh-body button, #wh-root .wh-body input:not([type=file]):not([type=checkbox]), #wh-root .wh-body select', (els) => els.filter((e) => e.offsetParent && !e.classList.contains('wcnt-ph-rm') && e.getBoundingClientRect().height < 39.5).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`));
  assert.deepStrictEqual(small, [], `${where}: too small to tap`);
  const over = await page.$$eval('#wh-root .wcard, #wh-root .wnum', (els) => els.filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 || e.getBoundingClientRect().left < -1).length);
  assert.strictEqual(over, 0, `${where}: a card past the edge`);
}
const NAMES = { carton: 'كرتونة صغيرة 20×20', film: 'فيلم DTF' };
const row = (page, id) => page.locator('#wh-root .wcnt [data-wcnt-row]', { hasText: NAMES[Object.keys(ids).find((k) => ids[k] === id)] });

test('the storekeeper on a phone, Arabic then English: the waste held, the reason of a rejection, no photo once decided, whole pieces', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ who: 'mahmoud', lang });
    await page.waitForSelector('#wh-root .wcnt [data-wcnt-in]');
    const ar = lang === 'ar';
    // #222: the cartons' line says the waste set aside isn't counted; the film's says nothing.
    assert.match(plain(await row(page, ids.carton).textContent()), ar ? /ماتعدّش الهالك المستني موافقة: WST-0001/ : /Don't count the waste waiting for approval: WST-0001/);
    assert.doesNotMatch(plain(await row(page, ids.film).textContent()), /WST-/);
    // #216: pieces on the number keypad, metres with the decimal point.
    assert.deepStrictEqual([await row(page, ids.carton).locator('[data-wcnt-in]').getAttribute('inputmode'), await row(page, ids.film).locator('[data-wcnt-in]').getAttribute('inputmode')], ['numeric', 'decimal']);
    // #225 and #227: the rejected waste says why, and takes no more photos; the waiting one still does.
    const w2 = page.locator('#wh-root .wcnt-wnote', { hasText: 'WST-0002' });
    assert.match(plain(await w2.textContent()), ar ? /اترفض.*سبب الإدارة: الكراتين سليمة، استخدمها/ : /Rejected.*Management's reason: الكراتين سليمة، استخدمها/);
    assert.strictEqual(await w2.locator('[data-wcnt-wphoto]').count(), 0);
    assert.strictEqual(await page.locator('#wh-root .wcnt-wnote', { hasText: 'WST-0001' }).locator('[data-wcnt-wphoto]').count(), 1);
    await shot(page, `fix-count-keeper-${lang}-360.png`);
    await noSideways(page, `the count, ${lang}`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('#226: the count in progress is cancelled from its screen, after a confirm; its lines are free again', async () => {
  const { ctx, page } = await open({ who: 'mahmoud', lang: 'ar' });
  await page.waitForSelector('#wh-root .wcnt [data-wcnt-cancel]');
  await row(page, ids.film).locator('[data-wcnt-in]').fill('9');
  await page.click('#wh-root [data-wcnt-cancel]');
  await page.waitForSelector('dialog.ask-form[open]');
  await shot(page, 'fix-count-cancel-ask.png');
  assert.match(await text(page, 'dialog.ask-form'), new RegExp(`تلغي الجرد ${ids.cnt.no}؟.*اللي اتكتب ومتسجلش هيتشال`));
  await page.click('dialog.ask-form button[value=ok]');
  await page.waitForFunction((no) => [...document.querySelectorAll('#toast-root .toast')].some((x) => x.textContent.includes(`${no} اتلغى`)), ids.cnt.no);
  await page.waitForSelector('#wh-root [data-wcnt-start]');
  assert.match(plain(await page.locator(`#wh-root tr[data-wcnt-open="${ids.cnt.id}"]`).textContent()), new RegExp(`${ids.cnt.no} اتلغى`));
  await noSideways(page, 'after cancelling');
  // (Opened from the list: who cancelled it, its lines not counted; nothing to type.)
  await page.click(`#wh-root tr[data-wcnt-open="${ids.cnt.id}"]`);
  await page.waitForFunction(() => /لغاه محمود حسن/.test(document.querySelector('#wh-root .wcnt') && document.querySelector('#wh-root .wcnt').textContent));
  assert.strictEqual(await page.locator('#wh-root .wcnt [data-wcnt-in], #wh-root .wcnt [data-wcnt-cancel]').count(), 0);
  assert.match(plain(await row(page, ids.film).textContent()), /ما اتعدّش: اتلغى/);
  const film = (await as(token)('/api/admin/warehouse')).items.find((x) => x.id === ids.film).lines[0].shelf;
  assert.strictEqual(film, 10, 'nothing moved');
  // (The lines are free: counted again.)
  const again = await as(keeper)('/api/admin/warehouse/counts', 'POST', { kind: 'free', lines: [{ materialId: ids.carton, variantId: '' }] });
  assert.ok(again.note && again.note.id !== ids.cnt.id);
  ids.cnt2 = again.note;
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('#222: Management\'s count card says the system\'s number leaves out the waste waiting, with its note', async () => {
  // (28 counted; 35 on the shelf, 5 of them held by WST-0001: the system expects 30, 2 short.)
  await as(keeper)(`/api/admin/warehouse/counts/${ids.cnt2.id}/lines`, 'POST', { lines: [{ materialId: ids.carton, variantId: '', counted: 28 }] });
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ lang, tab: 'approvals' });
    await page.waitForSelector('#apv-wh .whd-card[data-whd-count]');
    const raw = await page.textContent('#apv-wh .whd-card[data-whd-count]');
    assert.ok(raw.includes('\u2066WST-0001\u2069'), 'the note\'s number kept whole in the sentence');
    // …and on one line (it broke at its hyphen, «WST-» / «0002»).
    const lines = await page.$$eval('#apv-wh .whd-card[data-whd-count] .whd-facts .whd-no', (els) => els.map((e) => new Set([...e.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size));
    assert.ok(lines.length >= 2 && lines.every((n) => n === 1), JSON.stringify(lines));
    const card = plain(raw);
    await shot(page, `fix-count-card-${lang}.png`, page.locator('#apv-wh .whd-card[data-whd-count]'));
    assert.match(card, lang === 'ar' ? /على الرف ٣٥، منهم ٥ هالك مستني موافقة \(WST-0001\)/ : /on the shelf 35, of them 5 waste waiting for approval \(WST-0001\)/);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 1, `${lang}: ${wide}px sideways`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
