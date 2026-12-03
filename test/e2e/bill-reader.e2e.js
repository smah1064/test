'use strict';

// The purchase bill reader on the page (#102, the owner's plan of 30 Nov): in «فاتورة شراء جديدة» a person photographs or
// uploads a supplier's bill, the server reads it into a draft and the form fills itself, with marks on what to check.
// In the browser against a real server, real team members and the real route; a local stand-in answers for the
// reading (ANTHROPIC_BASE_URL points at it, with a made-up key): no real call is ever made.
//  - the two buttons and their line, for the people who record bills (Management, Finance; never Operations);
//  - the photo sheet: rotate, a second page (4 at most), a page removed; what is sent is an upright JPEG of at most
//    2576 px; a PDF goes as it is, alone, 10 MB at most;
//  - the reading can be cancelled (nothing filled); it can't be read (the server's words); it is not set up (said on
//    the form, which works by hand as always);
//  - the filled form: the banner, the photo (large beside the form on a computer, over the page on a phone), green and
//    amber boxes with their reasons, a mark gone once its box is typed in, the lines' sum against the bill's total as
//    it is edited, the bill's note, how the bill says it was paid (said, never chosen);
//  - an unknown supplier added from the form; a bill entered before; a return; a blurred photo; more than 60 lines;
//  - the save carries the read's id; the saved bill shows its photo on the account and in its own dialog;
//  - Arabic at 1366 px and 360 px (nothing sideways, 44 px to tap), English; no browser dialog, no page error.
// BILLREAD_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.BILLREAD_SHOTS || '';
const envWas = { key: process.env.ANTHROPIC_API_KEY, url: process.env.ANTHROPIC_BASE_URL };
let srv;
let mock;
let browser;
let ownerToken;
// What the stand-in answers next: the raw reading (an object, or a function of nothing); `hold`: a promise it waits for.
let answerNow = null;
let hold = null;
let releaseHold = null;
let calls = 0;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

const PEOPLE = {
  owner: { username: 'sherif', name: 'Sherif شريف', roles: ['owner'] },
  finance: { username: 'sara', name: 'Sara سارة', roles: ['finance'] },
  ops: { username: 'omar', name: 'Omar عمر', roles: ['operations'] },
};
const password = (role) => `${PEOPLE[role].username}-long-password`;
async function addMember(role) {
  const p = PEOPLE[role];
  const r = await asOwner('/api/admin/staff', 'POST', { name: p.name, username: p.username, roles: p.roles });
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  const done = await post('/api/admin/setup', { token, password: password(role) });
  assert.strictEqual(done.status, 200, await done.clone().text());
}
const SUP = 'مصنع الأمل للمجات';
const NILE = 'شركة النيل للورق';
const MUG = 'مج سادة أبيض ١١ أونص';
const PAPER = 'ورق سبليميشن A4';
const ids = {};
// (The shop's day, Cairo's: the form fills today's date in Cairo time, which runs 2 hours ahead of UTC.)
const TODAY = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

/** The raw reading the stand-in gives (as the model would): Al-Amal's bill B-1287, three lines, VAT, on credit. */
const reading = (over = {}) => ({
  supplier: { name: SUP, phone: '01011112222', taxNo: null, matchedId: ids.sup, sure: 'high' },
  billNo: 'B-1287', billNoSure: 'high', date: TODAY, dateSure: 'high',
  lines: [
    { text: 'مج أبيض ١١ أونص', qty: '100', unit: 'قطعة', unitPrice: '40', lineTotal: '4000', materialId: ids.mug, unitDiffers: false, handwritten: false, sure: 'high' },
    { text: 'كراتين تغليف', qty: '5', unit: 'كرتونة', unitPrice: '10', lineTotal: '50', materialId: null, unitDiffers: false, handwritten: true, sure: 'high' },
    { text: 'شريط لاصق', qty: '2', unit: null, unitPrice: '2.5', lineTotal: '50', materialId: null, unitDiffers: false, handwritten: false, sure: 'high' },
  ],
  discount: null, delivery: null, taxShown: '565', total: '4620',
  paymentHint: 'credit', paidNow: null, creditDays: '30', etaUuid: null, isReturn: false, problems: [],
  ...over,
});

/** A bill's photo: a sheet with a few dark lines on it (so a turn shows), as a JPEG. */
async function photo({ w = 900, h = 1200, orientation = 0, bg = '#f6f3ec' } = {}) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${bg}"/>
    <rect x="${w * 0.08}" y="${h * 0.06}" width="${w * 0.5}" height="${h * 0.05}" fill="#222"/>
    ${[0.2, 0.28, 0.36, 0.44].map((y) => `<rect x="${w * 0.08}" y="${h * y}" width="${w * 0.84}" height="${h * 0.012}" fill="#555"/>`).join('')}
    <rect x="${w * 0.55}" y="${h * 0.8}" width="${w * 0.37}" height="${h * 0.04}" fill="#b00"/></svg>`;
  let img = sharp(Buffer.from(svg)).jpeg({ quality: 80 });
  if (orientation) img = img.withMetadata({ orientation });
  return img.toBuffer();
}
const jpg = (buffer, name = 'bill.jpg') => ({ name, mimeType: 'image/jpeg', buffer });
/** A one-page PDF (enough of one for the server to keep it as it is). */
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 400]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');

async function signIn(role, { width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), locale: lang === 'ar' ? 'ar-EG' : 'en-GB' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.browserDialogs = [];
  // Everything the page saves (not what it reads): its address, what it sent, and the server's answer once in.
  page.saves = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (In-page dialogs only: a browser confirm / alert would be a failure.)
  page.on('dialog', (d) => { page.browserDialogs.push(d.message()); d.dismiss().catch(() => {}); });
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (r.method() === 'GET' || !u.pathname.startsWith('/api/admin/') || u.pathname === '/api/admin/login') return;
    const save = { method: r.method(), path: u.pathname, body: r.postDataJSON(), status: null };
    page.saves.push(save);
    // (The reading's answer too: the id the save must carry.)
    r.response().then(async (res) => {
      if (res && u.pathname === '/api/admin/bills/read') save.answer = await res.json().catch(() => null);
      save.status = res ? res.status() : null;
    }).catch(() => {});
  });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#username', PEOPLE[role].username);
  await page.fill('#password', password(role));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  page.saves.length = 0;
  return { ctx, page };
}
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const clean = (s) => String(s || '').replace(/[⁦-⁩‎‏؜]/g, '').replace(/\s+/g, ' ').trim();
const money = async (page, n) => clean(await page.evaluate((v) => POD.money(v), n));
async function shot(page, name, opts = {}) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), ...opts });
}
async function waitToast(page, re) {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source, { timeout: 10000 });
}
/** The n-th thing the page saved to `path`, once the server has answered it. */
async function saved(page, pathname, n = 1) {
  const of = () => page.saves.filter((s) => s.path === pathname);
  for (let i = 0; i < 200 && (of().length < n || of()[n - 1].status === null); i++) await page.waitForTimeout(50);
  assert.ok(of().length >= n, `saves to ${pathname}: ${of().length}`);
  return of()[n - 1];
}
async function openAccount(page, id) {
  await goTab(page, 'parties');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  await page.click(`#tab-parties [data-fin-party="${id}"] .fin-name`);
  await page.waitForSelector(`#tab-parties [data-fin-screen="account"][data-party="${id}"]`);
}
/** «فاتورة شراء جديدة»: from the list (no supplier chosen yet), or from a supplier's account. */
async function billForm(page, from = '') {
  if (from) {
    await openAccount(page, from);
    await page.click('#tab-parties .fin-actions [data-fin="bill-new"]');
  } else {
    await goTab(page, 'parties');
    await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
    await page.click('#tab-parties .fin-tb-acts [data-fin="bill-new"]');
  }
  await page.waitForSelector('[data-fin-bill]');
  await page.waitForSelector('[data-fin-br]');
}
const SHEET = 'dialog.fin-br-sheet[open]';
const BR = '#tab-parties [data-fin-br]';
/** A file given to one of the form's two buttons: the photo sheet opens. */
async function choose(page, file, via = 'upload') {
  await page.setInputFiles(`${BR} [data-fin-br-in="${via}"]`, file);
  await page.waitForSelector(SHEET);
}
/** «اقرا الفاتورة», until the form is filled. */
async function readIt(page) {
  await page.click(`${SHEET} [data-ok]`);
  await page.waitForSelector(`${BR} [data-fin-br-done]`);
  await page.waitForSelector(SHEET, { state: 'detached' });
}
/** The form as it stands: its head, its lines (each box's value and mark), what the reader says on it. */
const formNow = (page) => page.evaluate(() => {
  const f = document.querySelector('[data-fin-bill]');
  const mark = (el) => (el ? el.getAttribute('data-fin-br-mark') || '' : '');
  const val = (el) => (el ? el.value : null);
  const head = (k) => { const el = f.querySelector(`[data-b="${k}"]`); return { value: val(el), mark: mark(el), why: ((el.parentElement.querySelector('[data-fin-br-why]') || {}).textContent || '').trim() }; };
  return {
    party: head('partyId'), no: head('no'), date: head('date'),
    lines: [...f.querySelectorAll('tr[data-line]')].map((tr) => ({
      ...Object.fromEntries(['materialId', 'text', 'qty', 'unit', 'price'].map((k) => [k, val(tr.querySelector(`[data-l="${k}"]`))])),
      marks: Object.fromEntries(['materialId', 'text', 'qty', 'unit', 'price'].map((k) => [k, mark(tr.querySelector(`[data-l="${k}"]`))]).filter(([, m]) => m)),
      why: ((tr.querySelector('[data-fin-br-why]') || {}).textContent || '').trim(),
      info: ((tr.querySelector('[data-fin-br-info]') || {}).textContent || '').trim(),
    })),
    mode: (f.querySelector('[data-b="mode"]:checked') || {}).value || '',
    note: f.querySelector('[data-b="note"]').value,
    total: (f.querySelector('[data-fin-total]') || {}).textContent || '',
    check: { state: f.querySelector('[data-fin-br-total]').getAttribute('data-fin-br-total'), text: f.querySelector('[data-fin-br-total]').textContent, hidden: f.querySelector('[data-fin-br-total]').hidden },
    pay: (f.querySelector('[data-fin-br-pay]') || {}).textContent || '',
  };
});
/** Every control of the reader a person taps is at least 44 px tall. */
const tapSizes = (page, scope) => page.$$eval(`${scope} button:visible, ${scope} a:visible`, (els) => els.map((e) => [e.textContent.trim().slice(0, 24) || e.getAttribute('aria-label'), Math.round(e.getBoundingClientRect().height)]).filter(([, h]) => h < 44));
const billsOf = async (id) => (await asOwner(`/api/admin/parties/${id}`)).bills;

test.before(async () => {
  // The stand-in for the reading: answers what the test set, after `hold` when the test holds it.
  mock = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', async () => {
      calls += 1;
      if (hold) await hold;
      const a = typeof answerNow === 'function' ? answerNow() : answerNow || reading();
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: JSON.stringify(a) }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10 } }));
    });
  });
  await new Promise((r) => mock.listen(0, '127.0.0.1', r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${mock.address().port}`;
  process.env.ANTHROPIC_API_KEY = 'test-key';
  srv = await startServer({ limits: { billRead: [{ max: 1e6, ms: 1000 }] } });
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  ids.sup = (await asOwner('/api/admin/parties', 'POST', { name: SUP, phone: '01011112222', whatsapp: '01011112222', termsDays: 30 })).id;
  ids.nile = (await asOwner('/api/admin/parties', 'POST', { name: NILE, termsDays: 0 })).id;
  ids.mug = (await asOwner('/api/admin/materials', 'POST', { name: MUG, unit: 'piece', kind: 'blank', lowAt: 20, suppliers: [{ partyId: ids.sup, price: 45 }] })).id;
  ids.paper = (await asOwner('/api/admin/materials', 'POST', { name: PAPER, unit: 'pack', kind: 'supply', suppliers: [{ partyId: ids.nile, price: 300 }] })).id;
  browser = await loadPlaywright().chromium.launch();
});
test.afterEach(() => {
  // (A test that failed while it held the reading must not hold the next one's.)
  if (releaseHold) releaseHold();
  hold = null;
  releaseHold = null;
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
  if (mock) { if (mock.closeAllConnections) mock.closeAllConnections(); mock.close(); }
  for (const [k, v] of [['ANTHROPIC_API_KEY', envWas.key], ['ANTHROPIC_BASE_URL', envWas.url]]) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
});

test('Management, Arabic, 1366: the buttons; the sheet (rotate, a second page, a page removed); the form filled with its marks; the total; the save with the read\'s id; the photo on the saved bill', async () => {
  const { ctx, page } = await signIn('owner');
  await billForm(page);
  // The two buttons and their line, above the form.
  assert.strictEqual(clean(await page.textContent(`${BR} [data-fin-br-pick="camera"]`)), 'صوّر الفاتورة');
  assert.strictEqual(clean(await page.textContent(`${BR} [data-fin-br-pick="upload"]`)), 'ارفع صورة أو PDF');
  assert.strictEqual(clean(await page.textContent(`${BR} .fin-br-hint`)), 'هنقرا المورد والأصناف والأسعار من الصورة، وإنت تراجع قبل ما تحفظ.');
  assert.deepStrictEqual(await page.$eval(`${BR} [data-fin-br-in="camera"]`, (i) => [i.type, i.accept, i.getAttribute('capture')]), ['file', 'image/*', 'environment']);
  assert.deepStrictEqual(await page.$eval(`${BR} [data-fin-br-in="upload"]`, (i) => [i.type, i.accept, i.getAttribute('capture')]), ['file', 'image/*,application/pdf', null]);
  assert.strictEqual(await page.evaluate(() => { const b = document.querySelector('[data-fin-br]'); const f = document.querySelector('[data-fin-bill]'); return Boolean(b.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING); }), true, 'above the form');
  assert.strictEqual(await page.locator('[data-fin-br-total]').isHidden(), true, 'no total line on a bill typed by hand');
  await shot(page, '01-buttons.desk.ar');

  // The sheet: a big photo lying on its side (the camera's own turn in its EXIF: upright is 3000 × 4000).
  await choose(page, jpg(await photo({ w: 4000, h: 3000, orientation: 6 })));
  assert.strictEqual(clean(await page.textContent(`${SHEET} h3`)), 'صورة الفاتورة');
  assert.strictEqual(clean(await page.textContent(`${SHEET} [data-ok]`)), 'اقرا الفاتورة');
  assert.strictEqual(clean(await page.textContent(`${SHEET} .fin-br-kept`)), 'الصورة بتتحفظ مع الفاتورة، وتقدر ترجعلها من كشف الحساب.');
  assert.deepStrictEqual((await page.$$eval(`${SHEET} [data-fin-br-do]`, (b) => b.map((x) => x.textContent.trim()))), ['لفّ', 'صوّرها تاني', 'صفحة تانية']);
  const canvas = () => page.$eval(`${SHEET} [data-fin-br-canvas]`, (c) => [c.width, c.height]);
  const up = await canvas();
  assert.ok(up[1] > up[0], `upright from its EXIF: ${up}`);
  // «لفّ»: a quarter turn each time; four bring it back.
  await page.click(`${SHEET} [data-fin-br-do="rotate"]`);
  assert.deepStrictEqual(await canvas(), [up[1], up[0]]);
  for (let i = 0; i < 3; i++) await page.click(`${SHEET} [data-fin-br-do="rotate"]`);
  assert.deepStrictEqual(await canvas(), up);
  await page.click(`${SHEET} [data-fin-br-do="rotate"]`);
  await shot(page, '02-sheet-turned.desk.ar');
  // «صفحة تانية», up to 4; each page its own button; one removed.
  for (let n = 2; n <= 4; n++) {
    await page.setInputFiles(`${SHEET} [data-fin-br-file="add"]`, jpg(await photo({ bg: '#e8eefc' }), `p${n}.jpg`));
    await page.waitForFunction((k) => document.querySelectorAll('dialog.fin-br-sheet [data-fin-br-at]').length === k, n);
  }
  assert.strictEqual(await page.locator(`${SHEET} [data-fin-br-do="add"]`).count(), 0, 'four pages at most');
  assert.strictEqual(await page.getAttribute(`${SHEET} [data-fin-br-at="3"]`, 'aria-pressed'), 'true');
  assert.strictEqual(await page.getAttribute(`${SHEET} [data-fin-br-at="3"]`, 'aria-label'), 'صفحة ٤ من ٤');
  await page.click(`${SHEET} [data-fin-br-do="drop"]`);
  await page.click(`${SHEET} [data-fin-br-do="drop"]`);
  assert.strictEqual(await page.locator(`${SHEET} [data-fin-br-at]`).count(), 2);
  await page.click(`${SHEET} [data-fin-br-at="0"]`);
  assert.deepStrictEqual(await canvas(), [up[1], up[0]], 'the first page as it was turned');
  await shot(page, '03-sheet-two-pages.desk.ar');
  assert.deepStrictEqual(page.saves, [], 'nothing sent yet');

  // «اقرا الفاتورة»: two JPEGs, the first turned as asked and shrunk to 2576 px.
  answerNow = reading();
  await readIt(page);
  const sent = await saved(page, '/api/admin/bills/read');
  assert.strictEqual(sent.status, 200);
  assert.deepStrictEqual(sent.body.pages.map((p) => p.type), ['image/jpeg', 'image/jpeg']);
  const first = await sharp(Buffer.from(sent.body.pages[0].data, 'base64')).metadata();
  assert.deepStrictEqual([first.format, first.width, first.height, first.orientation], ['jpeg', 2576, 1932, undefined], 'upright, turned once, 2576 px on its long side');
  const second = await sharp(Buffer.from(sent.body.pages[1].data, 'base64')).metadata();
  assert.deepStrictEqual([second.width, second.height], [900, 1200], 'a small photo is not enlarged');

  // The form, filled.
  assert.strictEqual(clean(await page.textContent(`${BR} [data-fin-br-done]`)), '✓ اتملت من صورة الفاتورة. راجع كل خانة قبل ما تحفظ: الخانات الصفرا محتاجة تتأكد منها.');
  assert.strictEqual(await page.evaluate(() => document.activeElement.matches('[data-fin-br-done]')), true, 'the cursor on the banner');
  assert.strictEqual(clean(await page.textContent(`${BR} [data-fin-br-again]`)), 'صوّرها تاني');
  const f = await formNow(page);
  assert.deepStrictEqual([f.party.value, f.party.mark], [ids.sup, 'ok'], 'the supplier chosen');
  assert.deepStrictEqual([f.no.value, f.no.mark, f.date.value, f.date.mark], ['B-1287', 'ok', TODAY, 'ok']);
  assert.strictEqual(f.lines.length, 4);
  // (The stock's mug: chosen as the form does, in its own unit; every box read is green.)
  assert.deepStrictEqual([f.lines[0].materialId, f.lines[0].text, f.lines[0].qty, f.lines[0].price], [ids.mug, 'مج أبيض ١١ أونص', '100', '40']);
  assert.deepStrictEqual(f.lines[0].marks, { materialId: 'ok', text: 'ok', qty: 'ok', price: 'ok' });
  assert.strictEqual(f.lines[0].why, '');
  assert.strictEqual(await page.$eval('tr[data-line="0"]', (tr) => tr.hasAttribute('data-fin-matline') && tr.querySelector('[data-l="unit"]').readOnly), true);
  // (Handwritten: amber, with the reason in words under the item.)
  assert.deepStrictEqual([f.lines[1].materialId, f.lines[1].text, f.lines[1].qty, f.lines[1].unit, f.lines[1].price], ['', 'كراتين تغليف', '5', 'كرتونة', '10']);
  assert.deepStrictEqual(f.lines[1].marks, { text: 'check', qty: 'check', unit: 'check', price: 'check' });
  assert.strictEqual(f.lines[1].why, 'بخط اليد: اتأكد');
  // (2 × 2.50 is not the 50 printed: the quantity and the price.)
  assert.deepStrictEqual(f.lines[2].marks, { text: 'ok', qty: 'check', price: 'check' });
  assert.strictEqual(f.lines[2].why, 'المجموع مش مطابق: راجع الكمية والسعر');
  // (The VAT under the lines: a line the server added so the total is the bill's, and the note.)
  assert.deepStrictEqual([f.lines[3].text, f.lines[3].qty, f.lines[3].price], ['ضريبة القيمة المضافة', '1', '565']);
  assert.ok(f.lines[3].info, 'said where the line comes from');
  assert.match(f.note, /^ضريبة القيمة المضافة في الفاتورة: /);
  // Never colour alone: an amber box is described by its reason, a green one by words for a screen reader.
  assert.strictEqual(await page.$eval('tr[data-line="1"] [data-l="qty"]', (el) => document.getElementById(el.getAttribute('aria-describedby')).textContent.trim()), 'بخط اليد: اتأكد');
  assert.strictEqual(await page.$eval('tr[data-line="0"] [data-l="qty"]', (el) => document.getElementById(el.getAttribute('aria-describedby')).textContent.trim()), 'اتقرت من الصورة');
  assert.strictEqual(await page.$eval('tr[data-line="1"] [data-fin-br-why] svg', (s) => s.getAttribute('aria-hidden')), 'true');
  const tints = await page.evaluate(() => ['tr[data-line="0"] [data-l="qty"]', 'tr[data-line="1"] [data-l="qty"]'].map((s) => { const c = getComputedStyle(document.querySelector(s)); return [c.backgroundColor, c.borderTopStyle]; }));
  assert.notDeepStrictEqual(tints[0], tints[1]);
  assert.strictEqual(tints[1][1], 'dashed', 'amber is dashed too, not a colour alone');
  // The total: 4000 + 50 + 5 + 565 = 4,620, the bill's own.
  assert.strictEqual(clean(f.total), await money(page, 4620));
  assert.deepStrictEqual([f.check.state, clean(f.check.text)], ['ok', `✓ مطابق لإجمالي الصورة: ${await money(page, 4620)}`]);
  assert.strictEqual(clean(f.check.text), '✓ مطابق لإجمالي الصورة: ٤٬٦٢٠ ج.م.');
  // How the bill says it was paid: said, not chosen (the supplier is on credit, so the form was on credit already).
  assert.strictEqual(clean(f.pay), 'مكتوب في الفاتورة: آجل ٣٠ يوم');
  assert.strictEqual(f.mode, 'credit');
  assert.ok(await noSideScroll(page));
  await shot(page, '04-filled.desk.ar', { fullPage: true });

  // The photo: small on the banner, read with the sign-in; pressed: large beside the form, the boxes still usable.
  await page.waitForSelector(`${BR} .fin-br-thumb img[src^="blob:"]`);
  assert.strictEqual(await page.locator(`${BR} .fin-br-thumb`).count(), 2, 'both pages');
  assert.strictEqual(await page.getAttribute(`${BR} .fin-br-thumb >> nth=0`, 'aria-label'), 'صورة الفاتورة، اضغط عليها تكبّر وتقارنها بالخانات جنبها، صفحة ١ من ٢');
  assert.match(clean(await page.textContent(`${BR} .fin-br-photo`)), /صورة الفاتورة، اضغط عليها تكبّر وتقارنها بالخانات جنبها/);
  await page.click(`${BR} .fin-br-thumb >> nth=0`);
  await page.waitForSelector('dialog.fin-br-big[open] img');
  assert.strictEqual(await page.$eval('dialog.fin-br-big', (d) => d.matches('.side') && !d.matches(':modal')), true, 'beside the form, not over it');
  assert.strictEqual(await page.getAttribute(`${BR} .fin-br-thumb >> nth=0`, 'aria-expanded'), 'true');
  assert.strictEqual(await page.evaluate(() => { const a = document.querySelector('dialog.fin-br-big').getBoundingClientRect(); const b = document.querySelector('[data-fin-bill]').getBoundingClientRect(); return a.right <= b.left + 1 || b.right <= a.left + 1; }), true, 'the form is not under the photo');
  assert.ok(await noSideScroll(page));
  await page.fill('tr[data-line="1"] [data-l="unit"]', 'كرتونة كبيرة');
  await shot(page, '05-photo-beside.desk.ar');
  await page.click('dialog.fin-br-big [data-fin-br-go="1"]');
  assert.match(clean(await page.textContent('dialog.fin-br-big .fin-br-nav')), /صفحة ٢ من ٢/);
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.fin-br-big', { state: 'detached' });
  assert.strictEqual(await page.locator('.fin-br-docked').count(), 0);

  // A box typed in loses its mark; the line's reason goes with its last amber box.
  let now = await formNow(page);
  assert.deepStrictEqual(now.lines[1].marks, { text: 'check', qty: 'check', price: 'check' }, 'the unit typed in is no longer marked');
  assert.strictEqual(now.lines[1].why, 'بخط اليد: اتأكد');
  await page.fill('tr[data-line="1"] [data-l="text"]', 'كراتين تغليف كبيرة');
  await page.fill('tr[data-line="1"] [data-l="qty"]', '5');
  await page.fill('tr[data-line="1"] [name="line-1-price"]', '10');
  now = await formNow(page);
  assert.deepStrictEqual([now.lines[1].marks, now.lines[1].why], [{}, '']);
  assert.strictEqual(await page.getAttribute('tr[data-line="1"] [data-l="qty"]', 'aria-describedby'), null);
  // The total follows the typing: the misread line put right (2 × 25) no longer matches the bill's total, in red with
  // an icon; put back, it matches again.
  await page.fill('tr[data-line="2"] [name="line-2-price"]', '25');
  now = await formNow(page);
  assert.deepStrictEqual([now.check.state, clean(now.check.text)], ['bad', `مجموع السطور ${await money(page, 4665)} ≠ إجمالي الفاتورة ${await money(page, 4620)}`]);
  assert.strictEqual(await page.locator('[data-fin-br-total] svg').count(), 1);
  assert.strictEqual(await page.$eval('[data-fin-br-total]', (p) => getComputedStyle(p).color), 'rgb(155, 28, 18)');
  await shot(page, '06-total-differs.desk.ar');
  await page.fill('tr[data-line="2"] [name="line-2-price"]', '2.5');
  now = await formNow(page);
  assert.strictEqual(now.check.state, 'ok');
  assert.deepStrictEqual(now.lines[2].marks, { text: 'ok', qty: 'check' });
  // (A line added or removed by hand keeps the marks on their own lines.)
  await page.click('[data-fin="line-add"]');
  await page.fill('tr[data-line="4"] [data-l="text"]', 'بند بإيدي');
  await page.click('tr[data-line="4"] [data-fin="line-del"]');
  now = await formNow(page);
  assert.deepStrictEqual([now.lines.length, now.lines[0].marks.qty, now.lines[2].why], [4, 'ok', 'المجموع مش مطابق: راجع الكمية والسعر']);
  assert.strictEqual(now.check.state, 'ok');

  // «احفظ الفاتورة»: the bill as always, with the read's id; the photo stays with it.
  await page.click('[data-fin-save]');
  await waitToast(page, /الفاتورة اتحفظت/);
  const s = await saved(page, '/api/admin/bills');
  assert.strictEqual(s.status, 201);
  assert.match(s.body.readId, /^[0-9a-f]{24}$/);
  assert.strictEqual(s.body.readId, sent.answer.readId, 'the id the reading gave');
  assert.deepStrictEqual(s.body.lines.map((l) => [l.materialId || '', l.qty, l.price]), [[ids.mug, 100, 40], ['', 5, 10], ['', 2, 2.5], ['', 1, 565]]);
  assert.deepStrictEqual([s.body.partyId, s.body.no, s.body.date, s.body.paidNow], [ids.sup, 'B-1287', TODAY, 0]);
  const bill = (await billsOf(ids.sup)).find((b) => b.no === 'B-1287');
  assert.deepStrictEqual(bill.photo, { readId: s.body.readId, pages: 2 });
  assert.strictEqual(bill.total, 4620);

  // On the supplier's account: «صورة الفاتورة» beside the bill opens the photo; the bill's own dialog shows it too.
  await page.waitForSelector(`#tab-parties [data-fin-screen="account"][data-party="${ids.sup}"] [data-fin-br-saved]`);
  assert.strictEqual(clean(await page.textContent('#tab-parties .fin-statement [data-fin-br-saved]')), 'صورة الفاتورة');
  await shot(page, '07-account-photo-link.desk.ar');
  await page.click('#tab-parties .fin-statement [data-fin-br-saved]');
  await page.waitForSelector('dialog.fin-br-big[open] img[src^="blob:"]');
  assert.strictEqual(await page.$eval('dialog.fin-br-big', (d) => d.matches(':modal')), true);
  assert.strictEqual(await page.$eval('dialog.fin-br-big img', (i) => i.complete && i.naturalWidth), 2576, 'the photo as the server keeps it');
  assert.strictEqual(await page.evaluate(() => document.activeElement.matches('dialog.fin-br-big [data-fin-br-x]')), true);
  await shot(page, '08-photo-large.desk.ar');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.fin-br-big', { state: 'detached' });
  await page.click(`#tab-parties .fin-statement [data-fin="item"][data-kind="bill"][data-id="${bill.id}"]`);
  await page.waitForSelector('dialog.fin-dlg[open] [data-fin-br-billpic] .fin-br-thumb img[src^="blob:"]');
  assert.strictEqual(await page.locator('dialog.fin-dlg[open] [data-fin-br-billpic] .fin-br-thumb').count(), 2);
  await shot(page, '09-bill-dialog-photo.desk.ar');
  await page.click('dialog.fin-dlg[open] [data-fin-br-billpic] .fin-br-thumb >> nth=1');
  await page.waitForSelector('dialog.fin-br-big[open] img');
  assert.match(clean(await page.textContent('dialog.fin-br-big .fin-br-nav')), /صفحة ٢ من ٢/);
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.fin-br-big', { state: 'detached' });
  assert.strictEqual(await page.locator('dialog.fin-dlg[open] [data-fin-br-billpic]').count(), 1, 'the bill\'s dialog is still open');
  await page.keyboard.press('Escape');
  // The photo is private: not without the sign-in.
  assert.strictEqual((await fetch(`${srv.base}/api/admin/bills/photos/${s.body.readId}/1`)).status, 401);
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a phone (Management, Arabic, 360): the camera button, the sheet and the filled form fit; 44 px to tap; the photo opens over the page', async () => {
  const { ctx, page } = await signIn('owner', { width: 360 });
  await billForm(page, ids.nile);
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(await tapSizes(page, BR), []);
  await shot(page, '10-buttons.m360.ar');
  // From the camera: «صوّرها تاني» in the sheet opens the camera again.
  answerNow = reading({ supplier: { name: NILE, phone: null, taxNo: null, matchedId: ids.nile, sure: 'medium' }, billNo: '77', billNoSure: 'low', date: null, lines: [
    { text: PAPER, qty: '3', unit: 'رزمة', unitPrice: '300', lineTotal: '900', materialId: ids.paper, unitDiffers: true, handwritten: false, sure: 'high' },
    { text: 'حبر', qty: '1,5', unit: 'لتر', unitPrice: '200', lineTotal: '300', materialId: null, unitDiffers: false, handwritten: false, sure: 'high' },
    { text: 'مج أبيض', qty: '10', unit: null, unitPrice: '45', lineTotal: '450', materialId: ids.mug, unitDiffers: false, handwritten: false, sure: 'high' },
    { text: 'بند مش واضح', qty: null, unit: null, unitPrice: '12', lineTotal: null, materialId: null, unitDiffers: false, handwritten: false, sure: 'medium' },
  ], taxShown: null, total: '1700', paymentHint: 'partly-paid', paidNow: '1500', creditDays: null, problems: ['blurry', 'cut-off'] });
  await choose(page, jpg(await photo({ bg: '#f2f2e6' })), 'camera');
  assert.deepStrictEqual(await page.$eval(`${SHEET} [data-fin-br-file="retake"]`, (i) => [i.accept, i.getAttribute('capture')]), ['image/*', 'environment']);
  assert.ok(await noSideScroll(page));
  assert.strictEqual(await page.$eval(SHEET, (d) => d.scrollWidth <= d.clientWidth), true);
  assert.deepStrictEqual(await tapSizes(page, SHEET), []);
  await shot(page, '11-sheet.m360.ar');
  await readIt(page);
  const f = await formNow(page);
  // A supplier matched but not surely: chosen, amber, with its reason; a number hard to read; no day read.
  assert.deepStrictEqual([f.party.value, f.party.mark, f.party.why], [ids.nile, 'check', 'اتأكد إن ده المورد الصح']);
  assert.deepStrictEqual([f.no.value, f.no.mark, f.no.why], ['77', 'check', 'مش واضحة في الصورة: اتأكد']);
  assert.deepStrictEqual([f.date.value, f.date.mark, f.date.why], [TODAY, 'check', 'التاريخ ما اتقراش من الصورة: اتأكد منه']);
  // Counted otherwise than the material; a comma read as a decimal mark; another supplier's material; a number missing.
  assert.deepStrictEqual([f.lines[0].materialId, f.lines[0].marks.qty, f.lines[0].why], [ids.paper, 'check', 'الوحدة مختلفة عن وحدة الخامة']);
  assert.deepStrictEqual([f.lines[1].qty, f.lines[1].marks, f.lines[1].why], ['1.5', { text: 'ok', qty: 'check', unit: 'ok', price: 'check' }, 'الفاصلة اتقرت علامة عشرية']);
  assert.deepStrictEqual([f.lines[2].materialId, f.lines[2].marks.materialId, f.lines[2].why], [ids.mug, 'check', 'الخامة دي مش من المورد ده']);
  assert.deepStrictEqual([f.lines[3].qty, f.lines[3].price, f.lines[3].marks, f.lines[3].why], ['', '12', { text: 'ok', qty: 'check', price: 'ok' }, 'الرقم مش واضح']);
  // The warnings on the banner; how it was paid, said only: this supplier is paid in cash and the form stays so.
  assert.deepStrictEqual(await page.$$eval(`${BR} [data-fin-br-warn]`, (ps) => ps.map((p) => p.getAttribute('data-fin-br-warn'))), ['blurry', 'cut']);
  assert.match(clean(await page.textContent(`${BR} [data-fin-br-warn="blurry"]`)), /صوّرها تاني/);
  assert.strictEqual(clean(f.pay), `مكتوب في الفاتورة: مدفوع ${await money(page, 1500)}`);
  assert.strictEqual(f.mode, 'all', 'no way of paying chosen by the reading');
  assert.strictEqual(await page.inputValue('[name="part"]'), '');
  // (The fourth line has no quantity yet: 900 + 300 + 450 against the bill's 1,700.)
  assert.strictEqual(f.check.state, 'bad');
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(await tapSizes(page, BR), []);
  // (A tick, like the radios, is tapped by its whole label: «ده أصل (ماكينة)», D-50, whose label is 44 px tall.)
  assert.strictEqual(await page.evaluate(() => [...document.querySelectorAll('[data-fin-bill] input:not([type=radio]):not([type=checkbox]):not([type=hidden]), [data-fin-bill] select')].every((el) => el.getBoundingClientRect().height >= 44)), true);
  assert.strictEqual(await page.evaluate(() => [...document.querySelectorAll('[data-fin-bill] .fin-asset-tick')].every((el) => el.getBoundingClientRect().height >= 44)), true);
  await shot(page, '12-filled.m360.ar', { fullPage: true });
  // The photo: over the page on a phone, closed with its button.
  await page.waitForSelector(`${BR} .fin-br-thumb img[src^="blob:"]`);
  await page.tap(`${BR} .fin-br-thumb`);
  await page.waitForSelector('dialog.fin-br-big[open] img');
  assert.strictEqual(await page.$eval('dialog.fin-br-big', (d) => d.matches(':modal') && !d.matches('.side')), true);
  assert.deepStrictEqual(await tapSizes(page, 'dialog.fin-br-big'), []);
  await page.tap('dialog.fin-br-big [data-fin-br-zoom]');
  assert.strictEqual(await page.getAttribute('dialog.fin-br-big [data-fin-br-zoom]', 'aria-pressed'), 'true');
  assert.ok(await noSideScroll(page));
  await shot(page, '13-photo-large.m360.ar');
  await page.tap('dialog.fin-br-big [data-fin-br-x]');
  await page.waitForSelector('dialog.fin-br-big', { state: 'detached' });
  // The existing check-back still asks about a comma the person types ("12,5"), then the bill is saved with the id.
  await page.fill('tr[data-line="3"] [data-l="qty"]', '4');
  await page.fill('tr[data-line="3"] [name="line-3-price"]', '12,5');
  assert.strictEqual((await formNow(page)).check.state, 'ok', '900 + 300 + 450 + 50');
  await page.tap('[data-fin-save]');
  await page.waitForSelector('dialog.fin-dlg[open] [data-fin-commas]');
  assert.ok(await noSideScroll(page));
  await page.tap('dialog.fin-dlg[open]:has([data-fin-commas]) [data-ok]');
  // (The stock's paper named on a line already: no question about it.)
  await waitToast(page, /الفاتورة اتحفظت/);
  const s = await saved(page, '/api/admin/bills');
  assert.match(s.body.readId, /^[0-9a-f]{24}$/);
  assert.deepStrictEqual([s.body.partyId, s.body.paidNow, s.body.lines[3].price, s.status], [ids.nile, 'all', 12.5, 201]);
  assert.deepStrictEqual((await billsOf(ids.nile))[0].photo, { readId: s.body.readId, pages: 1 });
  await page.waitForSelector('#tab-parties .fin-statement [data-fin-br-saved]');
  assert.ok(await noSideScroll(page));
  await shot(page, '14-account.m360.ar');
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('an unknown supplier (Management, Arabic, 1366): said with its name and number; «مورد جديد» opens filled in; saved, the bill is for it', async () => {
  const { ctx, page } = await signIn('owner');
  await billForm(page);
  answerNow = reading({ supplier: { name: 'شركة النور للتغليف', phone: '0109 999 8888', taxNo: '123-456', matchedId: null, sure: 'high' }, billNo: 'N-5', lines: [{ text: 'ورق تغليف', qty: '10', unit: null, unitPrice: '7', lineTotal: '70', materialId: null, unitDiffers: false, handwritten: false, sure: 'high' }], taxShown: null, total: '70', paymentHint: 'cash', creditDays: null });
  await choose(page, jpg(await photo({ bg: '#fdf2e9' })));
  await readIt(page);
  assert.strictEqual(clean(await page.textContent(`${BR} [data-fin-br-newsup] span`)), 'المورد ده مش عندنا: «شركة النور للتغليف»، 01099998888. ضيفه؟');
  assert.strictEqual(clean(await page.textContent(`${BR} [data-fin-br-supplier]`)), 'ضيف المورد');
  let f = await formNow(page);
  assert.deepStrictEqual([f.party.value, f.party.mark], ['', ''], 'no supplier chosen for the person');
  assert.strictEqual(clean(f.pay), 'مكتوب في الفاتورة: نقدي');
  await shot(page, '15-unknown-supplier.desk.ar');
  // Saving without one: the form's own error, as always.
  await page.click('[data-fin-save]');
  await page.waitForSelector('[data-fin-err]:not([hidden])');
  assert.deepStrictEqual(page.saves.filter((x) => x.path === '/api/admin/bills'), []);
  await page.click(`${BR} [data-fin-br-supplier]`);
  const DLG = 'dialog.fin-dlg[open]';
  await page.waitForSelector(`${DLG} [name="name"]`);
  assert.strictEqual(clean(await page.textContent(`${DLG} h3`)), 'مورد جديد');
  assert.deepStrictEqual([await page.inputValue(`${DLG} [name="name"]`), await page.inputValue(`${DLG} [name="phone"]`)], ['شركة النور للتغليف', '01099998888']);
  await shot(page, '16-new-supplier-dialog.desk.ar');
  await page.fill(`${DLG} [name="termsDays"]`, '15');
  await page.click(`${DLG} [data-ok]`);
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  const made = (await saved(page, '/api/admin/parties')).body;
  assert.deepStrictEqual([made.name, made.phone, made.termsDays], ['شركة النور للتغليف', '01099998888', 15]);
  const nour = (await asOwner('/api/admin/parties')).parties.find((p) => p.name === 'شركة النور للتغليف');
  await page.waitForFunction((id) => document.querySelector('[data-fin-bill] [data-b="partyId"]').value === id, nour.id);
  f = await formNow(page);
  assert.strictEqual(await page.locator(`${BR} [data-fin-br-newsup]`).count(), 0);
  assert.strictEqual(f.mode, 'credit', 'its own way of paying, as when it is chosen by hand');
  assert.strictEqual(f.lines[0].text, 'ورق تغليف', 'the bill stays as filled');
  assert.strictEqual(await page.evaluate(() => document.activeElement.matches('[data-fin-bill] [data-b="partyId"]')), true);
  await page.click('[data-fin-save]');
  await waitToast(page, /الفاتورة اتحفظت/);
  const s = await saved(page, '/api/admin/bills');
  assert.deepStrictEqual([s.body.partyId, s.status], [nour.id, 201]);
  assert.match(s.body.readId, /^[0-9a-f]{24}$/);
  ids.nour = nour.id;
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a bill entered before (Management, Arabic, 1366): asked first; Escape fills nothing; «دي فاتورة تانية» fills; «افتحها» opens it on its supplier\'s account', async () => {
  const { ctx, page } = await signIn('owner');
  await asOwner('/api/admin/bills', 'POST', { partyId: ids.sup, no: 'B-2000', date: TODAY, lines: [{ text: 'مج', qty: 10, price: 40 }], paidNow: 0 });
  const old = (await billsOf(ids.sup)).find((b) => b.no === 'B-2000');
  await billForm(page);
  answerNow = reading({ billNo: 'b-2000', taxShown: null, total: '4105' });
  await choose(page, jpg(await photo({ bg: '#eef7ee' })));
  await page.click(`${SHEET} [data-ok]`);
  const Q = 'dialog.fin-dlg[open]:not(.fin-br-sheet)';
  await page.waitForSelector(`${Q} h3`);
  assert.strictEqual(clean(await page.textContent(`${Q} h3`)), 'الفاتورة دي اتسجلت قبل كده');
  const day = await page.evaluate((d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', timeZone: 'UTC' }), TODAY);
  assert.strictEqual(clean(await page.textContent(`${Q} .fin-dlg-note`)), `رقم B-2000 من ${SUP} يوم ${day}.`);
  assert.deepStrictEqual([clean(await page.textContent(`${Q} [data-ok]`)), clean(await page.textContent(`${Q} [data-close]`))], ['افتحها', 'دي فاتورة تانية']);
  assert.strictEqual(await page.locator(`${BR} [data-fin-br-done]`).count(), 0, 'nothing filled before the answer');
  await shot(page, '17-entered-before.desk.ar');
  // Escape: the form as it was.
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  let f = await formNow(page);
  assert.deepStrictEqual([f.party.value, f.no.value, f.lines.length, f.lines[0].text], ['', '', 1, '']);
  assert.strictEqual(await page.locator(`${BR} [data-fin-br-pick="camera"]`).count(), 1);
  // «دي فاتورة تانية»: filled all the same.
  await choose(page, jpg(await photo({ bg: '#eef7ee' })));
  await page.click(`${SHEET} [data-ok]`);
  await page.waitForSelector(`${Q} [data-close]`);
  await page.click(`${Q} [data-close]`);
  await page.waitForSelector(`${BR} [data-fin-br-done]`);
  f = await formNow(page);
  assert.deepStrictEqual([f.party.value, f.no.value, f.lines.length], [ids.sup, 'b-2000', 3]);
  // «افتحها»: asked before what is on the form is left, then the supplier's account with that bill open.
  // (The banner's «صوّرها تاني» opens the file chooser again.)
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click(`${BR} [data-fin-br-again]`)]);
  await chooser.setFiles(jpg(await photo({ bg: '#eef7ee' })));
  await page.waitForSelector(SHEET);
  await page.click(`${SHEET} [data-ok]`);
  await page.waitForSelector(`${Q} [data-ok]`);
  await page.click(`${Q} [data-ok]`);
  await page.waitForFunction(() => /تسيب الفاتورة دي/.test((document.querySelector('dialog.fin-dlg[open] h3') || {}).textContent || ''));
  await page.click(`${Q} [data-ok]`);
  await page.waitForSelector(`#tab-parties [data-fin-screen="account"][data-party="${ids.sup}"]`);
  await page.waitForSelector('dialog.fin-dlg[open] .fin-bill-lines');
  assert.match(clean(await page.textContent('dialog.fin-dlg[open] h3')), /B-2000/);
  await shot(page, '18-entered-before-opened.desk.ar');
  await page.keyboard.press('Escape');
  assert.strictEqual((await billsOf(ids.sup)).filter((b) => b.no.toLowerCase() === 'b-2000').length, 1, 'nothing saved twice');
  assert.strictEqual(old.no, 'B-2000');
  assert.deepStrictEqual(page.saves.filter((x) => x.path === '/api/admin/bills'), []);
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the reading fails or is stopped (Management, Arabic, 1366): cancelled, nothing is filled; a photo that can\'t be read: the server\'s words; not set up: said on the form, which works by hand', async () => {
  const { ctx, page } = await signIn('owner');
  await billForm(page, ids.sup);
  await page.fill('[data-b="no"]', 'TYPED-1');
  const untouched = async () => {
    const f = await formNow(page);
    assert.deepStrictEqual([f.party.value, f.no.value, f.lines.length, f.lines[0].text, f.check.hidden], [ids.sup, 'TYPED-1', 1, '', true]);
    assert.strictEqual(await page.locator(`${BR} [data-fin-br-done]`).count(), 0);
    assert.strictEqual(await page.locator('[data-fin-bill] [data-fin-br-mark]').count(), 0);
  };
  // Cancelled while it is read: said, nothing filled, even once the answer comes.
  hold = new Promise((r) => { releaseHold = r; });
  answerNow = reading();
  await choose(page, jpg(await photo({ bg: '#f3eefc' })));
  await page.click(`${SHEET} [data-ok]`);
  await page.waitForFunction(() => /بنقرا الفاتورة…/.test(document.querySelector('dialog.fin-br-sheet [data-fin-br-busy]').textContent));
  const busy = await page.$eval(`${SHEET} [data-fin-br-busy]`, (b) => [b.getAttribute('role'), b.getAttribute('aria-live'), b.textContent]);
  assert.deepStrictEqual(busy.slice(0, 2), ['status', 'polite']);
  assert.match(clean(busy[2]), /بنقرا الفاتورة… ممكن تاخد شوية، لحد دقيقتين/);
  assert.strictEqual(clean(await page.textContent(`${SHEET} [data-close]`)), 'الغي القراية');
  assert.strictEqual(await page.isDisabled(`${SHEET} [data-ok]`), true);
  assert.strictEqual(await page.isDisabled(`${SHEET} [data-fin-br-do="rotate"]`), true);
  assert.strictEqual(await page.evaluate(() => document.activeElement.matches('dialog.fin-br-sheet [data-close]')), true, 'the cursor on the way out');
  await shot(page, '19-reading.desk.ar');
  await page.click(`${SHEET} [data-close]`);
  await page.waitForFunction(() => /القراية اتلغت/.test(document.querySelector('dialog.fin-br-sheet [data-fin-br-busy]').textContent));
  assert.strictEqual(clean(await page.textContent(`${SHEET} [data-fin-br-busy]`)), 'القراية اتلغت. مفيش حاجة اتملت.');
  assert.strictEqual(await page.isEnabled(`${SHEET} [data-ok]`), true);
  assert.strictEqual(clean(await page.textContent(`${SHEET} [data-close]`)), 'إلغاء');
  releaseHold();
  hold = null;
  await page.waitForTimeout(600);
  assert.strictEqual(await page.locator(SHEET).count(), 1, 'the photo still there to read again');
  await page.click(`${SHEET} [data-close]`);
  await page.waitForSelector('dialog.fin-br-sheet', { state: 'detached' });
  await untouched();

  // Not a bill: 422, the server's own words in the sheet; the form untouched.
  answerNow = reading({ problems: ['not-a-bill'] });
  await choose(page, jpg(await photo({ bg: '#fcefee' })));
  await page.click(`${SHEET} [data-ok]`);
  await page.waitForSelector(`${SHEET} [data-err]:not([hidden])`);
  assert.strictEqual(clean(await page.textContent(`${SHEET} [data-err]`)), 'مقدرناش نقرا الصورة: صوّرها تاني في نور أحسن ومن غير ميل، والفاتورة كلها باينة.');
  assert.strictEqual(await page.getAttribute(`${SHEET} [data-err]`, 'role'), 'alert');
  assert.strictEqual((await saved(page, '/api/admin/bills/read', 2)).status, 422);
  assert.strictEqual(await page.isEnabled(`${SHEET} [data-ok]`), true);
  await shot(page, '20-cant-read.desk.ar');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.fin-br-sheet', { state: 'detached' });
  await untouched();

  // Not set up on the server (503 aiKey): said under the buttons; the form is filled by hand and saved as always.
  delete process.env.ANTHROPIC_API_KEY;
  try {
    await choose(page, jpg(await photo({ bg: '#eefcfa' })));
    await page.click(`${SHEET} [data-ok]`);
    await page.waitForSelector(`${BR} [data-fin-br-off]`);
  } finally {
    process.env.ANTHROPIC_API_KEY = 'test-key';
  }
  assert.strictEqual((await saved(page, '/api/admin/bills/read', 3)).status, 503);
  assert.strictEqual(clean(await page.textContent(`${BR} [data-fin-br-off]`)), 'قراية الفواتير من الصورة لسه مش متظبطة. اكتب الفاتورة بإيدك زي العادي.');
  assert.strictEqual(await page.locator('dialog[open]').count(), 0);
  assert.strictEqual(await page.evaluate(() => document.activeElement.matches('[data-fin-br-off]')), true);
  await untouched();
  await shot(page, '21-not-set-up.desk.ar');
  await page.fill('[data-l="text"][data-i="0"]', 'شريط لاصق عريض');
  await page.fill('[name="line-0-price"]', '15');
  await page.click('[data-fin-save]');
  await waitToast(page, /الفاتورة اتحفظت/);
  const s = await saved(page, '/api/admin/bills');
  assert.deepStrictEqual([s.status, s.body.no, 'readId' in s.body], [201, 'TYPED-1', false]);
  assert.strictEqual((await billsOf(ids.sup)).find((b) => b.no === 'TYPED-1').photo, undefined);
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a return, two bills in one photo, more than 60 lines, a PDF, lines typed by hand kept (Management, Arabic, 1366)', async () => {
  const { ctx, page } = await signIn('owner');
  await billForm(page, ids.sup);
  // A return: said, nothing filled.
  answerNow = reading({ isReturn: true });
  await choose(page, jpg(await photo({ bg: '#fff5f5' })));
  await page.click(`${SHEET} [data-ok]`);
  const Q = 'dialog.fin-dlg[open]:not(.fin-br-sheet)';
  await page.waitForSelector(`${Q} h3`);
  assert.strictEqual(clean(await page.textContent(`${Q} h3`)), 'دي شكلها مرتجع، مش فاتورة شراء');
  assert.strictEqual(clean(await page.textContent(`${Q} .fin-dlg-note`)), 'مفيش حاجة اتملت. المرتجع بيتسجل من حساب المورد، من «مرتجع / خصم».');
  await shot(page, '22-return.desk.ar');
  await page.click(`${Q} [data-close]`);
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  assert.strictEqual(await page.locator(`${BR} [data-fin-br-done]`).count(), 0);
  assert.strictEqual((await formNow(page)).lines[0].text, '');

  // A PDF over 10 MB: said before anything is sent. A PDF: sent as it is, alone; a link opens it.
  await page.setInputFiles(`${BR} [data-fin-br-in="upload"]`, { name: 'big.pdf', mimeType: 'application/pdf', buffer: Buffer.concat([PDF, Buffer.alloc(10 * 1024 * 1024)]) });
  await waitToast(page, /أكبر من ١٠ ميجا/);
  assert.strictEqual(await page.locator('dialog[open]').count(), 0);
  // (Two lines typed by hand first: they stay, the read's lines come after them.)
  await page.fill('[data-l="text"][data-i="0"]', 'بند مكتوب بالإيد');
  await page.fill('[name="line-0-price"]', '20');
  await page.fill('[data-b="note"]', 'استلمها عمر');
  const before = page.saves.length;
  answerNow = reading({ billNo: 'P-31', problems: ['two-bills'], taxShown: null, total: '4105' });
  await choose(page, { name: 'فاتورة.pdf', mimeType: 'application/pdf', buffer: PDF });
  assert.match(clean(await page.textContent(`${SHEET} [data-fin-br-pdfname]`)), /ملف PDF: فاتورة\.pdf/);
  assert.deepStrictEqual(await page.$$eval(`${SHEET} [data-fin-br-do]`, (b) => b.map((x) => x.getAttribute('data-fin-br-do'))), ['retake'], 'no turning and no second page for a PDF');
  await shot(page, '23-sheet-pdf.desk.ar');
  await readIt(page);
  const sent = page.saves.slice(before).find((x) => x.path === '/api/admin/bills/read');
  assert.deepStrictEqual(sent.body.pages.map((p) => [p.type, Buffer.from(p.data, 'base64').equals(PDF)]), [['application/pdf', true]]);
  let f = await formNow(page);
  assert.deepStrictEqual(f.lines.map((l) => l.text), ['بند مكتوب بالإيد', 'مج أبيض ١١ أونص', 'كراتين تغليف', 'شريط لاصق']);
  assert.deepStrictEqual(f.lines[0].marks, {}, 'the line typed by hand is not marked');
  assert.strictEqual(f.note, 'استلمها عمر', 'nothing to add to the note');
  assert.strictEqual(f.check.state, 'bad', 'the typed line is over the bill\'s total');
  assert.strictEqual(clean(await page.textContent(`${BR} [data-fin-br-warn="two"]`)), 'في الصورة دي فاتورتين: اتقرت الأولى بس. صوّر كل واحدة لوحدها.');
  await page.waitForSelector(`${BR} a[data-fin-br-pdf][href^="blob:"]`);
  assert.deepStrictEqual([clean(await page.textContent(`${BR} a[data-fin-br-pdf]`)), await page.getAttribute(`${BR} a[data-fin-br-pdf]`, 'target')], ['افتح ملف الفاتورة (PDF)', '_blank']);
  await shot(page, '24-filled-from-pdf.desk.ar');

  // «صوّرها تاني»: the new reading takes the place of the old one; the line typed by hand stays. 70 lines: 59 fit.
  const many = Array.from({ length: 70 }, (_, k) => ({ text: `بند ${k + 1}`, qty: '1', unit: null, unitPrice: '10', lineTotal: '10', materialId: null, unitDiffers: false, handwritten: false, sure: 'high' }));
  answerNow = reading({ lines: many, taxShown: '98', total: '798', billNo: 'B-70' });
  await page.setInputFiles(`${BR} [data-fin-br-in="upload"]`, jpg(await photo({ bg: '#f0f0ff' })));
  await page.waitForSelector(SHEET);
  await page.click(`${SHEET} [data-ok]`);
  await page.waitForFunction(() => document.querySelectorAll('[data-fin-bill] tr[data-line]').length === 60);
  f = await formNow(page);
  assert.deepStrictEqual([f.lines[0].text, f.lines[1].text, f.lines[59].text], ['بند مكتوب بالإيد', 'بند 1', 'بند 59']);
  assert.strictEqual(clean(await page.textContent(`${BR} [data-fin-br-more]`)), 'في الصورة ٧١ سطر والفاتورة الواحدة بتاخد ٦٠: اتملى أول ٥٩، وسجّل الباقي في فاتورة تانية.');
  assert.match(f.note, /^استلمها عمر\nضريبة القيمة المضافة في الفاتورة: /);
  assert.strictEqual(await page.locator(`${BR} [data-fin-br-warn="two"]`).count(), 0);
  assert.strictEqual(await page.locator(`${BR} .fin-br-thumb`).count(), 1, 'the new photo');
  assert.ok(await noSideScroll(page));
  await shot(page, '25-more-than-60.desk.ar');
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('English (Management, 1366 and 360): the buttons, the sheet, the banner, the reasons, the total, the note', async () => {
  for (const width of [1366, 360]) {
    const { ctx, page } = await signIn('owner', { width, lang: 'en' });
    await billForm(page);
    assert.deepStrictEqual([clean(await page.textContent(`${BR} [data-fin-br-pick="camera"]`)), clean(await page.textContent(`${BR} [data-fin-br-pick="upload"]`))], ['Photograph the bill', 'Upload a photo or PDF']);
    assert.strictEqual(clean(await page.textContent(`${BR} .fin-br-hint`)), 'We read the supplier, the items and the prices from the photo, and you check before you save.');
    answerNow = reading({ billNo: `EN-${width}`, discount: '55', taxShown: null, total: '4000' });
    await choose(page, jpg(await photo({ bg: width > 1000 ? '#e9f1f1' : '#f1e9f1' })));
    assert.deepStrictEqual(await page.$$eval(`${SHEET} [data-fin-br-do]`, (b) => b.map((x) => x.textContent.trim())), ['Rotate', 'Take it again', 'Another page']);
    assert.deepStrictEqual([clean(await page.textContent(`${SHEET} h3`)), clean(await page.textContent(`${SHEET} [data-ok]`))], ['The bill\'s photo', 'Read the bill']);
    assert.strictEqual(clean(await page.textContent(`${SHEET} .fin-br-kept`)), 'The photo is kept with the bill, and you can get back to it from the statement of account.');
    await readIt(page);
    assert.strictEqual(clean(await page.textContent(`${BR} [data-fin-br-done]`)), '✓ Filled in from the bill\'s photo. Check every box before you save: the yellow ones need checking.');
    const f = await formNow(page);
    assert.strictEqual(f.lines[1].why, 'Handwritten: check it');
    assert.strictEqual(f.lines[2].why, 'The total doesn\'t add up: check the quantity and the price');
    // (The bill's discount, taken off the lines' prices by the server: the printed price is said under the line.)
    assert.strictEqual(clean(f.lines[0].info), "Printed price EGP 40: the bill's discount is taken off it");
    assert.strictEqual(f.lines[0].unit, 'piece');
    assert.deepStrictEqual([f.check.state, clean(f.check.text)], ['ok', '✓ Matches the photo\'s total: EGP 4,000']);
    assert.match(f.note, /^Discount on the bill: /);
    assert.strictEqual(clean(f.pay), 'The bill says: 30 days\' credit');
    await page.fill('tr[data-line="0"] [data-l="qty"]', '90');
    const bad = await formNow(page);
    assert.strictEqual(bad.check.state, 'bad');
    assert.match(clean(bad.check.text), /^The lines add up to EGP [\d,.]+ ≠ the bill's total EGP 4,000$/);
    assert.ok(await noSideScroll(page));
    await shot(page, `26-filled.${width}.en`, { fullPage: true });
    assert.deepStrictEqual(page.browserDialogs, []);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('who sees it: Finance has the buttons and reads a bill (over the limit it still waits for Management, with the read\'s id); Operations has no bill form', async () => {
  const { ctx, page } = await signIn('finance');
  await billForm(page, ids.sup);
  assert.strictEqual(await page.locator(`${BR} [data-fin-br-pick]`).count(), 2);
  answerNow = reading({ billNo: 'F-1', lines: [{ text: 'مج أبيض ١١ أونص', qty: '200', unit: null, unitPrice: '40', lineTotal: '8000', materialId: ids.mug, unitDiffers: false, handwritten: false, sure: 'high' }], taxShown: null, total: '8000' });
  await choose(page, jpg(await photo({ bg: '#f5fbef' })));
  await readIt(page);
  // (EGP 8,000 is over the limit of 5,000: the form says so and sends it for approval, as before.)
  await page.waitForSelector('[data-fin-wait]');
  assert.strictEqual(clean(await page.textContent('[data-fin-save]')), 'ابعت للإدارة');
  await page.click('[data-fin-save]');
  const s = await saved(page, '/api/admin/bills');
  assert.strictEqual(s.status, 202);
  assert.match(s.body.readId, /^[0-9a-f]{24}$/);
  assert.strictEqual((await billsOf(ids.sup)).some((b) => b.no === 'F-1'), false, 'not a bill until Management approves');
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();

  const o = await signIn('ops');
  await o.page.waitForSelector('#na-nav .na-link:visible');
  assert.strictEqual(await o.page.locator('#na-nav [data-tab="parties"]:visible').count(), 0, 'no suppliers screen');
  // (Even asked for by hand, the screen draws nothing for them, and the route refuses them.)
  await o.page.evaluate(() => AdminFinance.show('parties'));
  assert.strictEqual(await o.page.locator('[data-fin-br], [data-fin-bill]').count(), 0);
  const token = await o.page.evaluate(() => sessionStorage.getItem('pod-admin-token'));
  const was = calls;
  const r = await call('/api/admin/bills/read', 'POST', { pages: [{ type: 'image/jpeg', data: (await photo()).toString('base64') }] }, token);
  assert.strictEqual(r.status, 403);
  assert.strictEqual(calls, was, 'nothing read for them');
  assert.deepStrictEqual(o.page.errors, []);
  await o.ctx.close();
});
