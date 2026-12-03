'use strict';

// «المخزن» → «جرد» in the browser against a real server (public/js/admin-warehouse-count.js; picture wh-6;
// docs/warehouse/how-it-works.md §5 "Control" and "The first count", W-17, W-48 to W-53, W-61 to W-66):
//  - Management: the home's «اجردهم» opens «جرد»; the first count of an item asks for every size and colour (the
//    server's whCountAll said), «صفر للباقي», saved; lines chosen counted blind, the difference put in at once and said
//    in «بعد ما يتسجل»; a line already in another count refused (whCountBusy said); waste with a photo, off the shelf.
//  - The storekeeper (the «المخزن» role, «فرق الجرد محتاج موافقة» and «الهالك محتاج موافقة» ticked as they start):
//    the first count waits for Management; the week's spot check counted blind (the server sends no system number),
//    Enter goes to the next line, a difference waits for Management, a match is done; waste waits too; no decisions.
//  - Management sees the week's count in progress and the difference waiting («في «الموافقات»: فرق جرد») beside it,
//    approves it there; starts the month's count. Arabic and English on a computer, Arabic on a phone (nothing
//    sideways, finger-size controls). No page errors. Screenshots: WH_SHOTS=<dir>.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.WH_SHOTS || '';
let srv;
let browser;
let token;
let photoFile;
const ids = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
async function addMember(username, name, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles });
  const s = await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
  assert.strictEqual(s.status, 200);
}
/** A line's shelf now (Management's view of the warehouse's home). */
async function shelfOf(materialId, variantId = '') {
  const h = await asOwner('/api/admin/warehouse');
  const m = h.items.find((x) => x.id === materialId);
  return m.lines.find((l) => l.id === variantId).shelf;
}
const AR = (n) => new Intl.NumberFormat('ar-EG', { useGrouping: false }).format(n);

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'شركة النيل للخامات' })).id;
  const carton = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'كرتونة صغيرة 20×20', unit: 'piece', kind: 'packaging', lowAt: 10, location: 'E1', suppliers: [{ partyId: sup, price: 4 }] })).item;
  const tee = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt', lowAt: 3, suppliers: [{ partyId: sup, price: 85 }] })).item;
  const mug = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'مج سيراميك أبيض', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2 })).item;
  const tape = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'شريط لزق شفاف', unit: 'piece', kind: 'packaging', lowAt: 5 })).item;
  Object.assign(ids, { carton: carton.id, tee: tee.id, mug: mug.id, tape: tape.id, mugLines: mug.lines.map((l) => l.id) });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: [
    { materialId: carton.id, variantId: carton.lines[0].id, counted: 35, unitCost: 4 },
    ...tee.lines.map((l, i) => ({ materialId: tee.id, variantId: l.id, counted: [12, 9, 7, 5, 4, 3][i % 6], unitCost: 85 })),
  ] });
  await addMember('mahmoud', 'محمود حسن', ['warehouse']);
  photoFile = path.join(os.tmpdir(), `wh-count-waste-${process.pid}.jpg`);
  await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 214, g: 190, b: 160 } } }).jpeg().toFile(photoFile);
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
  if (photoFile) fs.rmSync(photoFile, { force: true });
});

async function open({ who = 'owner', width = 1366, lang = 'ar' } = {}) {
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
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .wnums');
  return { ctx, page };
}
const openCount = async (page) => {
  await page.click('#wh-root .parts [data-wh-view="count"]');
  await page.waitForSelector('#wh-root [data-wh-part="count"] .wnums');
};
// (From the top, so the sticky bars stay where they are; without the toasts: the docs' pictures.)
const shot = async (page, name) => { if (SHOTS) { await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(250); await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true, style: '#toast-root{display:none!important}' }); } };
/** Text without the direction marks numbers and money carry. */
const plain = (s) => String(s == null ? '' : s).replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
const text = async (page, sel) => plain(await page.textContent(sel));
const toast = (page, re) => page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent.replace(/[‎‏⁦-⁩]/g, ''))), re.source);
async function noSideways(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const small = await page.$$eval('#wh-root .wh-body button, #wh-root .wh-body input:not([type=file]):not([type=checkbox]), #wh-root .wh-body select', (els) => els.filter((e) => e.offsetParent && !e.classList.contains('wcnt-ph-rm') && e.getBoundingClientRect().height < 39.5).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`));
  assert.deepStrictEqual(small, [], `${where}: too small to tap`);
  const over = await page.$$eval('#wh-root .wcard, #wh-root .wnum', (els) => els.filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 || e.getBoundingClientRect().left < -1).length);
  assert.strictEqual(over, 0, `${where}: a card past the edge`);
}
/** The scan sheet: a name typed, the first line found picked. */
async function pickLine(page, q) {
  await page.waitForSelector('dialog.wh-scan[open] #wh-scan-q');
  await page.fill('dialog.wh-scan #wh-scan-q', q);
  await page.waitForSelector('dialog.wh-scan [data-wh-pick]');
  await page.click('dialog.wh-scan [data-wh-pick]');
  await page.waitForSelector('dialog.wh-scan', { state: 'detached' });
}

test('Management: «اجردهم» opens «جرد»; the first count (every size and colour), lines chosen counted blind, a line already in a count refused, waste with a photo', async () => {
  const { ctx, page } = await open();
  // The home's to-do «اجردهم».
  await page.click('#wh-root .wrow:has-text("لسه متجردش أول مرة") [data-wh-view="count"]');
  await page.waitForSelector('#wh-root [data-wh-part="count"] .wcnt-opening');
  assert.match(await text(page, '#wh-root .lead'), /جرد أعمى/);
  const nums = await text(page, '#wh-root .wnums');
  for (const re of [/جرد الأسبوع/, /الجرد الكامل الجاي/, /قبل قفل شهر/, /مفيش حاجة مستنية/, /أول جرد كامل/, /صنفين لسه متجردش/]) assert.match(nums, re);
  // The first count of the mug: both sizes, or the server says which item is not complete.
  assert.match(await text(page, '#wh-root .wcnt-opening'), /مج سيراميك أبيض.*٢ مقاس ولون.*شريط لزق شفاف.*سطر واحد/);
  await page.click(`#wh-root [data-wcnt-op="${ids.mug}"]`);
  await page.waitForSelector('#wh-root .wcnt-op [data-wcnt-opin]');
  assert.strictEqual(await page.locator('#wh-root .wcnt-op [data-wcnt-opin]').count(), 2);
  await page.fill(`#wh-root [data-wcnt-opin="${ids.mugLines[0]}"]`, '٣');
  assert.match(await text(page, '#wh-root [data-wcnt-opleft]'), /١ لسه فاضيين/);
  await page.click('#wh-root [data-wcnt-op-save]');
  await toast(page, /الجرد الأول جرد كامل: اكتب كل مقاس ولون من «مج سيراميك أبيض»/);
  await page.click('#wh-root [data-wcnt-op-zero]');
  assert.strictEqual(await page.inputValue(`#wh-root [data-wcnt-opin="${ids.mugLines[1]}"]`), '0');
  assert.strictEqual(await page.inputValue(`#wh-root [data-wcnt-opin="${ids.mugLines[0]}"]`), '٣', 'what was typed stays');
  await page.click('#wh-root [data-wcnt-op-save]');
  await toast(page, /الجرد الأول CNT-\d+ اتسجل/);
  await page.waitForSelector(`#wh-root [data-wcnt-op="${ids.mug}"]`, { state: 'detached' });
  assert.strictEqual(await shelfOf(ids.mug, ids.mugLines[0]), 3);
  assert.strictEqual(await shelfOf(ids.mug, ids.mugLines[1]), 0);
  // Nothing open yet: start one. The week's lines, the month's, or lines chosen.
  const start = await text(page, '#wh-root .wcnt-start');
  for (const re of [/ابدأ جرد/, /جرد الأسبوع: ٥ أصناف اختارهم النظام/, /جرد آخر الشهر: \S+ سطر/, /سطور إنت تختارها/]) assert.match(start, re);
  await page.click('#wh-root [data-wcnt-free]');
  await page.fill('#wh-root [data-wcnt-freeq]', 'كرتونة');
  assert.strictEqual(await page.locator('#wh-root .wcnt-opt:not([hidden])').count(), 1);
  await page.locator('#wh-root .wcnt-opt:not([hidden]) input').check();
  assert.match(await text(page, '#wh-root [data-wcnt-free-go]'), /ابدأ الجرد \(١ سطر\)/);
  await page.click('#wh-root [data-wcnt-free-go]');
  await page.waitForSelector('#wh-root .wcnt [data-wcnt-in]');
  const card = await text(page, '#wh-root .wcnt');
  assert.match(card, /جرد أصناف مختارة CNT-\d+/);
  assert.match(card, /رف E1/, 'where it sits (W-68), as in the picture');
  assert.match(card, /الرقم اللي في السيستم مش هيظهر لحد ما تسجّل/);
  assert.doesNotMatch(card, /٣٥/, 'W-48: blind until saved, Management too');
  assert.match(await text(page, '#wh-root .wcnt-after'), /السطر المظبوط: مفيش حاجة تتعمل\..*الفرق بيتسجل في المخزن على طول\./);
  await page.fill('#wh-root .wcnt [data-wcnt-in]', '٣٣');
  assert.strictEqual(await text(page, '#wh-root [data-wcnt-prog]'), '١ من ١');
  await page.click('#wh-root [data-wcnt-save]');
  await toast(page, /اتسجل: ٠ مظبوط، و١ فيهم فرق/);
  await page.waitForFunction(() => /الجرد ده خلص/.test(document.querySelector('#wh-root .wcnt').textContent));
  assert.match(await text(page, '#wh-root .wcnt-after'), /كرتونة صغيرة 20×20: السيستم ٣٥، اتعدّ ٣٣ → ناقص ٢\. اتسجل في المخزن\./);
  assert.strictEqual(await shelfOf(ids.carton), 33);
  assert.match(await text(page, '#wh-root .wcnt-list'), /CNT-\d+.*خلص.*جرد أصناف مختارة/);
  // A line already in another count: the server's word, said (W-61).
  await page.click('#wh-root [data-wcnt-new]');
  await page.click('#wh-root [data-wcnt-free]');
  await page.fill('#wh-root [data-wcnt-freeq]', 'كرتونة');
  await page.locator('#wh-root .wcnt-opt:not([hidden]) input').check();
  const other = (await asOwner('/api/admin/warehouse/counts', 'POST', { kind: 'free', lines: [{ materialId: ids.carton, variantId: '' }] })).note;
  await page.click('#wh-root [data-wcnt-free-go]');
  await toast(page, new RegExp(`كرتونة صغيرة 20×20 بيتجرد دلوقتي \\(${other.no}\\)`));
  await asOwner(`/api/admin/warehouse/counts/${other.id}/lines`, 'POST', { lines: [{ materialId: ids.carton, variantId: '', counted: 33 }] });
  await page.click('#wh-root [data-wcnt-back]');
  await page.waitForSelector('#wh-root .wcnt');
  // Waste: the line from the scan sheet, how many, why, a photo; Management's is taken off the shelf at once.
  await page.click('#wh-root [data-wcnt-w-add]');
  assert.match(await text(page, '#wh-root .wcnt-wform'), /الهالك بيتخصم من الرف على طول/);
  await page.click('#wh-root [data-wcnt-w-line]');
  await pickLine(page, 'كرتونة');
  await page.fill('#wh-root [data-wcnt-wqty="0"]', '١');
  await page.click('#wh-root [data-wcnt-w-save]');
  await toast(page, /اكتب سبب الهالك/);
  await page.fill('#wh-root [data-wcnt-wreason]', 'اتبلت من المطر');
  await page.setInputFiles('#wh-root [data-wcnt-w-files]', photoFile);
  await page.waitForSelector('#wh-root .wcnt-ph img');
  await shot(page, 'waste-ar-1366');
  await page.click('#wh-root [data-wcnt-w-save]');
  await toast(page, /WST-0001 اتسجل واتخصم من الرف/);
  await page.waitForSelector('#wh-root .wcnt-wnote');
  assert.match(await text(page, '#wh-root .wcnt-wnote'), /WST-0001 اتبلت من المطر ?اتخصم.*كرتونة صغيرة 20×20 ×١/);
  await page.waitForFunction(() => { const i = document.querySelector('#wh-root .wcnt-wnote img'); return i && i.src.startsWith('blob:') && i.naturalWidth > 0; });
  assert.strictEqual(await shelfOf(ids.carton), 32);
  const w = await asOwner('/api/admin/warehouse/waste');
  assert.deepStrictEqual(w.notes.map((n) => [n.no, n.status, (n.photos || []).length]), [['WST-0001', 'done', 1]]);
  assert.doesNotMatch(await text(page, '#wh-root'), /[٠-٩] ·|· [٠-٩]/, 'no «·» by an Arabic number');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the storekeeper: the first count waits for Management; the week\'s spot check blind; a difference and waste wait for Management', async () => {
  const { ctx, page } = await open({ who: 'mahmoud' });
  await openCount(page);
  // His first count of the tape: sent to Management («فرق الجرد محتاج موافقة» ticked).
  await page.click(`#wh-root [data-wcnt-op="${ids.tape}"]`);
  await page.fill('#wh-root .wcnt-op [data-wcnt-opin]', '١٠');
  await page.click('#wh-root [data-wcnt-op-save]');
  await page.waitForFunction((id) => /اتبعت للإدارة/.test(document.querySelector(`#wh-root [data-wcnt-opitem="${id}"]`).textContent), ids.tape);
  const held = await asOwner('/api/admin/approvals?status=pending');
  assert.ok(held.approvals.some((a) => /opening/.test(a.path)), 'waiting in «الموافقات»');
  // The week's spot check: the lines the system picked.
  const spot = (await asOwner('/api/admin/warehouse/counts')).spot;
  assert.strictEqual(spot.lines.length, 5);
  await page.click('#wh-root [data-wcnt-start="spot"]');
  await page.waitForSelector('#wh-root .wcnt [data-wcnt-in]');
  const card = await text(page, '#wh-root .wcnt');
  assert.match(card, /جرد الأسبوع CNT-\d+ ?محمود حسن · بدأ/);
  assert.match(card, /الرقم اللي في السيستم مش هيظهر لك: الإدارة بس اللي بتشوفه/);
  assert.strictEqual(await page.locator('#wh-root .wcnt [data-wcnt-in]').count(), 5);
  assert.match(await text(page, '#wh-root .wcnt-after'), /الفرق بيروح للإدارة توافق/);
  // W-48: the server sends him no number to expect.
  const id = await page.getAttribute('#wh-root .wcnt', 'data-wcnt');
  const sent = await page.evaluate(async (u) => (await fetch(u, { headers: { Authorization: `Bearer ${sessionStorage.getItem('pod-admin-token')}` } })).json(), `/api/admin/warehouse/counts/${id}`);
  assert.ok(sent.note.lines.every((l) => !('system' in l) && !('diff' in l) && !('value' in l)), JSON.stringify(sent.note.lines[0]));
  // The first line off by 2, the second as it is; Enter goes to the next line.
  const lines = (await asOwner(`/api/admin/warehouse/counts/${id}`)).note.lines;
  const s0 = await shelfOf(lines[0].materialId, lines[0].variantId);
  const s1 = await shelfOf(lines[1].materialId, lines[1].variantId);
  ids.spot = { id, off: s0 >= 2 ? s0 - 2 : s0 + 2, system: s0 };
  const ins = page.locator('#wh-root .wcnt [data-wcnt-in]');
  await ins.nth(0).fill(AR(ids.spot.off));
  await ins.nth(0).press('Enter');
  assert.strictEqual(await page.evaluate(() => [...document.querySelectorAll('#wh-root .wcnt [data-wcnt-in]')].indexOf(document.activeElement)), 1);
  await page.keyboard.type(String(s1));
  assert.strictEqual(await text(page, '#wh-root [data-wcnt-prog]'), '٢ من ٥');
  await page.click('#wh-root [data-wcnt-save]');
  await toast(page, /اتسجل: ١ مظبوط، و١ فيهم فرق/);
  await page.waitForFunction(() => /مستني الإدارة/.test(document.querySelector('#wh-root .wcnt').textContent));
  const after = await text(page, '#wh-root .wcnt-after');
  assert.match(after, /صنف واحد مظبوط: مفيش حاجة تتعمل\./);
  assert.match(after, new RegExp(`اتعدّ ${AR(ids.spot.off)} → فيه فرق\\. بيروح للإدارة توافق`));
  assert.doesNotMatch(after, /السيستم/, 'no system number for him');
  assert.strictEqual(await text(page, '#wh-root [data-wcnt-prog]'), '٢ من ٥');
  assert.match(await text(page, '#wh-root .wnums'), /١ ?فرق مستني الإدارة ?CNT-\d+/);
  assert.strictEqual(await page.locator('#wh-root [data-whd-here]').count(), 0, 'no decisions for him');
  // His waste waits for Management.
  await page.click('#wh-root [data-wcnt-w-add]');
  assert.match(await text(page, '#wh-root .wcnt-wform'), /الهالك بتاعك بيروح للإدارة توافق عليه الأول/);
  await page.click('#wh-root [data-wcnt-w-line]');
  await pickLine(page, 'كرتونة');
  await page.fill('#wh-root [data-wcnt-wqty="0"]', '2');
  await page.fill('#wh-root [data-wcnt-wreason]', 'اتقطعت وهي بتتشال');
  await page.click('#wh-root [data-wcnt-w-save]');
  await toast(page, /WST-0002 اتسجل: مستني موافقة الإدارة/);
  await page.waitForFunction(() => /WST-0002.*مستني الإدارة/.test(document.querySelector('#wh-root .wcnt-waste').textContent));
  assert.strictEqual(await shelfOf(ids.carton), 32, 'still on the shelf until Management says');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Management: the week\'s count in progress, the difference waiting beside it (approved there); English; a phone; the month\'s count', async () => {
  const { ctx, page } = await open();
  await openCount(page);
  await page.waitForSelector('#wh-root .wcnt [data-wcnt-in]');
  assert.match(await text(page, '#wh-root .wcnt h2'), /جرد الأسبوع CNT-\d+/);
  assert.strictEqual(await text(page, '#wh-root [data-wcnt-prog]'), '٢ من ٥');
  // Two more counted (not saved yet): «٤ من ٥» as in the picture.
  const ins = page.locator('#wh-root .wcnt [data-wcnt-in]');
  await ins.nth(0).fill('٧');
  await ins.nth(1).fill('٥');
  assert.strictEqual(await text(page, '#wh-root [data-wcnt-prog]'), '٤ من ٥');
  // «في «الموافقات»: فرق جرد»: what the system had, what was counted, the difference and who counted it.
  await page.waitForSelector('#wh-root [data-whd-here] .whd-card');
  const dec = await text(page, '#wh-root [data-whd-here]');
  assert.match(dec, /في «الموافقات»: فرق جرد/);
  const sign = ids.spot.off < ids.spot.system ? '−' : '\\+';
  assert.match(dec, new RegExp(`${AR(ids.spot.system)} ?السيستم ?${AR(ids.spot.off)} ?اتعدّ ?${sign}${AR(2)}`));
  assert.match(dec, /ج\.م/, 'what it is worth');
  assert.match(dec, /عدّه محمود حسن/);
  assert.match(dec, /آخر جرد للصنف ده: /);
  assert.match(await text(page, '#wh-root .wcnt-waste'), /WST-0002.*مستني الإدارة.*WST-0001/);
  await shot(page, 'count-ar-1366');
  {
    const en = await open({ lang: 'en' });
    await openCount(en.page);
    await en.page.waitForSelector('#wh-root [data-whd-here] .whd-card');
    const all = await text(en.page, '#wh-root');
    for (const re of [/This week's spot check CNT-\d+/, /After saving/, /In “Approvals”: a count difference/, /Approve the difference/, /Report waste/, /Counts/]) assert.match(all, re);
    assert.doesNotMatch(all, /[«»]/, 'English quotes with “…”');
    await shot(en.page, 'count-en-1366');
    assert.deepStrictEqual(en.page.errors, []);
    await en.ctx.close();
  }
  {
    const ph = await open({ width: 360 });
    await openCount(ph.page);
    await ph.page.waitForSelector('#wh-root [data-whd-here] .whd-card');
    await ph.page.locator('#wh-root .wcnt [data-wcnt-in]').nth(0).fill('٧');
    await noSideways(ph.page, 'ar 360');
    await shot(ph.page, 'count-ar-360');
    // The waste form fits too.
    await ph.page.click('#wh-root [data-wcnt-w-add]');
    await noSideways(ph.page, 'ar 360, waste');
    await shot(ph.page, 'waste-ar-360');
    assert.deepStrictEqual(ph.page.errors, []);
    await ph.ctx.close();
  }
  // Approved from «جرد»: the difference goes into the stock, nothing waits.
  await page.click('#wh-root [data-whd-here] [data-whd-cnt="approve"]');
  await page.waitForSelector('#wh-root [data-whd-here] .whd-flash');
  assert.match(await text(page, '#wh-root [data-whd-here] .whd-flash'), /CNT-\d+: الفرق اتسجل في المخزن\./);
  await page.waitForFunction(() => /مفيش حاجة مستنية/.test(document.querySelector('#wh-root .wnums').textContent));
  const lines = (await asOwner(`/api/admin/warehouse/counts/${ids.spot.id}`)).note.lines;
  assert.strictEqual(lines[0].status, 'applied');
  assert.strictEqual(await shelfOf(lines[0].materialId, lines[0].variantId), ids.spot.off);
  assert.strictEqual(await page.inputValue('#wh-root .wcnt [data-wcnt-in] >> nth=0'), '٧', 'what was typed stays');
  // The month's full count: every line not in another count.
  await page.click('#wh-root [data-wcnt-new]');
  await page.click('#wh-root [data-wcnt-start="month"]');
  await page.waitForFunction(() => /جرد آخر الشهر CNT-\d+/.test((document.querySelector('#wh-root .wcnt h2') || {}).textContent || ''));
  const month = (await asOwner('/api/admin/warehouse/counts')).open.find((n) => n.kind === 'month');
  assert.strictEqual(await page.locator('#wh-root .wcnt [data-wcnt-row]').count(), month.lines.length);
  assert.ok(month.lines.length > 40, String(month.lines.length));
  assert.strictEqual(await page.locator('#wh-root .wcnt [data-wcnt-filter]').count(), 1, 'a long count can be searched');
  await page.fill('#wh-root .wcnt [data-wcnt-filter]', 'تيشيرت');
  assert.strictEqual(await page.locator('#wh-root .wcnt [data-wcnt-row]:not([hidden])').count(), month.lines.filter((l) => l.materialId === ids.tee).length);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
