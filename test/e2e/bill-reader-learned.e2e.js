'use strict';

// The bill reader's next phase on the page (#103, parts 2a, 2b and a word of 2d): what a supplier taught on its
// earlier bills shows on the next one, and the person teaches it from the form. In the browser against a real server
// and the real routes (the read, the save that learns, the supplier's learned names); a local stand-in answers for
// the reading (ANTHROPIC_BASE_URL points at it, with a made-up key): no real call is ever made.
//  - a unit nobody explained yet is asked about under its line («كام قطعة في الكرتونة عند …؟», «افتكرها»): a wrong
//    answer is said, Enter answers and never saves the bill, a good answer converts the line in the form; the save
//    carries `readLine`, `unitFactor` and `printedUnit`, and the NEXT read of that supplier arrives converted;
//  - `readLine` stays right when lines are removed, added by hand, or the photo is read again;
//  - a factor that is known but whose price does not land on the piastre: said, settled by hand;
//  - an answer that cannot land on the piastre: said, the line as it is; an answer of 1: the same unit;
//  - a material picked by hand on a read line: its printed unit is asked about, and the name is learned (the next
//    read has it, with «اتعرفت من فواتير المورد ده قبل كده»);
//  - the supplier's account: «أسماء الأصناف عند المورد ده», folded, read when opened, «شيل» asks in the page first;
//    empty for a supplier that taught nothing; never on a printing house's account;
//  - the photo sheet: pages put in order with «قدّم» / «أخّر», sent in the order shown;
//  - a bill with the same e-invoice id as a saved one: said as that;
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
// What the stand-in answers next: the raw reading, as the model would give it.
let answerNow = null;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

const PEOPLE = {
  owner: { username: 'sherif', name: 'Sherif شريف', roles: ['owner'] },
  finance: { username: 'sara', name: 'Sara سارة', roles: ['finance'] },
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
const FRESH = 'مورد لسه جديد';
const HOUSE = 'مطبعة النور';
const MUG = 'مج سادة أبيض ١١ أونص';
const PAPER = 'ورق سبليميشن A4';
const ids = {};
const TODAY = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

const rawLine = (over = {}) => ({ text: '', qty: '1', unit: null, unitPrice: '1', lineTotal: null, materialId: null, unitDiffers: false, handwritten: false, sure: 'high', ...over });
/** The raw reading the stand-in gives: a bill of Al-Amal's, on credit, with these lines. */
const reading = (over = {}) => ({
  supplier: { name: SUP, phone: '01011112222', taxNo: null, matchedId: ids.sup, sure: 'high' },
  billNo: 'L-1', billNoSure: 'high', date: TODAY, dateSure: 'high', lines: [],
  discount: null, delivery: null, taxShown: null, total: null,
  paymentHint: 'credit', paidNow: null, creditDays: '30', etaUuid: null, isReturn: false, problems: [],
  ...over,
});
const fromNile = { supplier: { name: NILE, phone: null, taxNo: null, matchedId: null, sure: 'high' } };
/** 10 cartons of the stock's mug (kept in pieces), a roll of tape, packing cartons. */
const cartons = (price = '360') => [
  rawLine({ text: 'مج أبيض ١١ أونص', qty: '10', unit: 'كرتونة', unitPrice: price, lineTotal: String(10 * Number(price)), materialId: ids.mug, unitDiffers: true }),
  rawLine({ text: 'شريط لاصق', qty: '2', unitPrice: '5', lineTotal: '10' }),
  rawLine({ text: 'كراتين تغليف', qty: '5', unit: 'كرتونة', unitPrice: '10', lineTotal: '50' }),
];
/** 4 dozen of a mug the supplier names its own way (no material chosen by the reading). */
const dozens = () => [rawLine({ text: 'مج سيراميك فاخر', qty: '4', unit: 'دستة', unitPrice: '240', lineTotal: '960' })];

/** A bill's photo (never the same one twice: a photo read before is "entered before"). */
let shotNo = 0;
async function photo({ w = 900, h = 1200 } = {}) {
  shotNo += 1;
  const bg = `#f${(shotNo % 16).toString(16)}f${((shotNo * 7) % 16).toString(16)}e${((shotNo * 3) % 16).toString(16)}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${bg}"/>
    <rect x="${w * 0.08}" y="${h * 0.06}" width="${w * 0.5}" height="${h * 0.05}" fill="#222"/>
    ${[0.2, 0.28, 0.36, 0.44].map((y) => `<rect x="${w * 0.08}" y="${h * y}" width="${w * (0.5 + (shotNo % 7) * 0.05)}" height="${h * 0.012}" fill="#555"/>`).join('')}
    <rect x="${w * 0.55}" y="${h * 0.8}" width="${w * 0.37}" height="${h * 0.04}" fill="#b00"/></svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer();
}
const jpg = (buffer, name = 'bill.jpg') => ({ name, mimeType: 'image/jpeg', buffer });

async function signIn(role, { width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), locale: lang === 'ar' ? 'ar-EG' : 'en-GB' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.browserDialogs = [];
  // Everything the page saves (its address, what it sent, the server's answer once in), and each time it reads a
  // supplier's learned names.
  page.saves = [];
  page.namesRead = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (In-page dialogs only: a browser confirm / alert would be a failure.)
  page.on('dialog', (d) => { page.browserDialogs.push(d.message()); d.dismiss().catch(() => {}); });
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (r.method() === 'GET') { if (/\/bill-names$/.test(u.pathname)) page.namesRead.push(u.pathname); return; }
    if (!u.pathname.startsWith('/api/admin/') || u.pathname === '/api/admin/login') return;
    const save = { method: r.method(), path: u.pathname, body: r.postDataJSON(), status: null };
    page.saves.push(save);
    r.response().then(async (res) => {
      if (res && /\/bills\/read$|\/forget$/.test(u.pathname)) save.answer = await res.json().catch(() => null);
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
/** «فاتورة شراء جديدة», from the suppliers' list. */
async function billForm(page) {
  await goTab(page, 'parties');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  await page.click('#tab-parties .fin-tb-acts [data-fin="bill-new"]');
  await page.waitForSelector('[data-fin-bill]');
  await page.waitForSelector('[data-fin-br]');
}
const SHEET = 'dialog.fin-br-sheet[open]';
const BR = '#tab-parties [data-fin-br]';
const Q = 'dialog.fin-dlg[open]:not(.fin-br-sheet)';
/** A photo given to the form (the first time, or again on a form already filled), then «اقرا الفاتورة». */
async function readBill(page, raw, { again = false } = {}) {
  answerNow = raw;
  const before = page.saves.filter((s) => s.path === '/api/admin/bills/read').length;
  await page.setInputFiles(`${BR} [data-fin-br-in="upload"]`, jpg(await photo()));
  await page.waitForSelector(SHEET);
  await page.click(`${SHEET} [data-ok]`);
  await page.waitForSelector(SHEET, { state: 'detached' });
  await page.waitForSelector(`${BR} [data-fin-br-done]`);
  const sent = await saved(page, '/api/admin/bills/read', before + 1);
  assert.strictEqual(sent.status, 200, JSON.stringify(sent.answer));
  if (again) await page.waitForFunction((id) => document.querySelector('[data-fin-br-pics]') && document.querySelector('[data-fin-br-pics]').getAttribute('data-fin-br-pics').includes(id), sent.answer.readId);
  return sent;
}
/** The form's lines as they stand: each box's value and mark, the reason, the unit's question, every note under the item. */
const linesNow = (page) => page.evaluate(() => [...document.querySelectorAll('[data-fin-bill] tr[data-line]')].map((tr) => {
  const box = (k) => tr.querySelector(`[data-l="${k}"]`);
  const said = (el) => (el ? el.textContent.replace(/[⁦-⁩‎‏؜]/g, '').replace(/\s+/g, ' ').trim() : '');
  const ask = tr.querySelector('[data-fin-br-ask]');
  return {
    ...Object.fromEntries(['materialId', 'text', 'qty', 'unit', 'price'].map((k) => [k, box(k) ? box(k).value : null])),
    marks: Object.fromEntries(['materialId', 'text', 'qty', 'unit', 'price'].map((k) => [k, box(k) ? box(k).getAttribute('data-fin-br-mark') || '' : '']).filter(([, m]) => m)),
    why: said(tr.querySelector('[data-fin-br-why]')),
    ask: ask ? said(ask.querySelector('label')) : '',
    askErr: ask && !ask.querySelector('[data-fin-br-askerr]').hidden ? said(ask.querySelector('[data-fin-br-askerr]')) : '',
    notes: Object.fromEntries([...tr.querySelectorAll('[data-fin-br-info]')].map((x) => [x.getAttribute('data-fin-br-info'), said(x)])),
  };
}));
const totalState = (page) => page.$eval('[data-fin-br-total]', (p) => p.getAttribute('data-fin-br-total'));
const sayNow = async (page) => clean(await page.textContent('[data-fin-br-say]'));
const factorBox = (i) => `tr[data-line="${i}"] [data-fin-br-factor]`;
const rememberBtn = (i) => `tr[data-line="${i}"] [data-fin-br-remember]`;
/** «احفظ الفاتورة», and what was sent. */
async function saveBill(page, n = 1) {
  await page.click('[data-fin-save]');
  await waitToast(page, /الفاتورة اتحفظت|Bill saved/);
  const s = await saved(page, '/api/admin/bills', n);
  assert.strictEqual(s.status, 201);
  return s;
}
const namesOf = (id) => asOwner(`/api/admin/parties/${id}/bill-names`);
/** The controls of `scope` a person taps that are under 44 px tall. */
const tapSizes = (page, scope) => page.$$eval(`${scope} button:visible, ${scope} a:visible, ${scope} summary:visible`, (els) => els.map((e) => [e.textContent.trim().slice(0, 24) || e.getAttribute('aria-label'), Math.round(e.getBoundingClientRect().height)]).filter(([, h]) => h < 44));
const NAMES = '#tab-parties [data-fin-br-names]';
/** The section's rows as they read, and its «شيل» buttons' labels. */
const namesNow = (page) => page.evaluate((sel) => {
  const d = document.querySelector(sel);
  const said = (el) => el.textContent.replace(/[⁦-⁩‎‏؜]/g, '').replace(/\s+/g, ' ').trim();
  const rows = (k) => [...d.querySelectorAll(`[data-fin-br-${k}] li`)].map((li) => said(li.querySelector('bdi')));
  return { open: d.open, aliases: rows('aliases'), units: rows('units'), empty: d.querySelector('[data-fin-br-nonames]') ? said(d.querySelector('[data-fin-br-nonames]')) : '', heads: [...d.querySelectorAll('h3')].map(said), drops: [...d.querySelectorAll('[data-fin-br-forget]')].map((b) => [said(b), b.getAttribute('aria-label')]) };
}, NAMES);

test.before(async () => {
  // The stand-in for the reading: answers what the test set.
  mock = http.createServer((req, res) => {
    req.on('data', () => {});
    req.on('end', () => {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: 'stand-in', content: [{ type: 'text', text: JSON.stringify(answerNow || reading()) }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10 } }));
    });
  });
  await new Promise((r) => mock.listen(0, '127.0.0.1', r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${mock.address().port}`;
  process.env.ANTHROPIC_API_KEY = 'test-key';
  srv = await startServer({ limits: { billRead: [{ max: 1e6, ms: 1000 }] } });
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  ids.sup = (await asOwner('/api/admin/parties', 'POST', { name: SUP, phone: '01011112222', whatsapp: '01011112222', termsDays: 30 })).id;
  ids.nile = (await asOwner('/api/admin/parties', 'POST', { name: NILE, termsDays: 30 })).id;
  ids.fresh = (await asOwner('/api/admin/parties', 'POST', { name: FRESH, termsDays: 30 })).id;
  await asOwner('/api/admin/houses', 'POST', { name: HOUSE, whatsapp: '01112223344' });
  ids.house = (await asOwner('/api/admin/parties')).parties.find((p) => p.kind === 'house').id;
  ids.mug = (await asOwner('/api/admin/materials', 'POST', { name: MUG, unit: 'piece', kind: 'blank', lowAt: 20, suppliers: [{ partyId: ids.sup, price: 45 }, { partyId: ids.nile, price: 44 }] })).id;
  ids.paper = (await asOwner('/api/admin/materials', 'POST', { name: PAPER, unit: 'pack', kind: 'supply', suppliers: [{ partyId: ids.nile, price: 300 }] })).id;
  fromNile.supplier.matchedId = ids.nile;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
  if (mock) { if (mock.closeAllConnections) mock.closeAllConnections(); mock.close(); }
  for (const [k, v] of [['ANTHROPIC_API_KEY', envWas.key], ['ANTHROPIC_BASE_URL', envWas.url]]) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
});

test('the unit question (Management, Arabic, 1366): asked under the line; a wrong answer said; Enter never saves the bill; answered, the form converts; the save carries readLine, unitFactor and printedUnit; the next read arrives converted; a known factor whose price does not land is settled by hand', async () => {
  const { ctx, page } = await signIn('owner');
  await billForm(page);
  await readBill(page, reading({ billNo: 'L-1', lines: cartons(), total: '3660' }));
  let l = await linesNow(page);
  // 10 cartons of a material kept in pieces: amber, its reason, and the question with the supplier's name.
  assert.deepStrictEqual([l[0].materialId, l[0].qty, l[0].unit, l[0].price], [ids.mug, '10', 'قطعة', '360']);
  assert.deepStrictEqual([l[0].marks, l[0].why], [{ materialId: 'ok', text: 'ok', qty: 'check', price: 'ok' }, 'الوحدة مختلفة عن وحدة الخامة']);
  assert.strictEqual(l[0].ask, `كام قطعة في الكرتونة عند ${SUP}؟`);
  assert.strictEqual(clean(await page.textContent(rememberBtn(0))), 'افتكرها');
  // (The question is its box's label; a line with no material is never asked, whatever its unit.)
  assert.strictEqual(await page.$eval(factorBox(0), (el) => document.querySelector(`label[for="${el.id}"]`).textContent.trim().length > 0 && el.getAttribute('inputmode')), 'decimal');
  assert.deepStrictEqual([l[1].ask, l[2].ask, l[2].unit], ['', '', 'كرتونة']);
  assert.strictEqual(await totalState(page), 'ok');
  await shot(page, 'L01-unit-question.desk.ar', { fullPage: true });

  // Nothing typed, zero, letters, a comma: said under the box, the line as it was. Enter answers: it never saves.
  for (const bad of ['', '0', 'ستة', '1,5', '100001', '1.2345']) {
    await page.fill(factorBox(0), bad);
    await page.press(factorBox(0), 'Enter');
    l = await linesNow(page);
    assert.deepStrictEqual([l[0].askErr, l[0].qty, l[0].price], ['اكتب رقم أكبر من صفر، زي ٣٦ أو ٠٫٥ (لحد ١٠٠ ألف).', '10', '360'], `«${bad}»`);
    assert.strictEqual(await page.getAttribute(factorBox(0), 'aria-invalid'), 'true');
  }
  assert.strictEqual(await page.$eval(`tr[data-line="0"] [data-fin-br-askerr]`, (e) => e.getAttribute('role')), 'alert');
  assert.deepStrictEqual(page.saves.filter((s) => s.path === '/api/admin/bills'), [], 'Enter in the unit\'s box saves nothing');
  assert.strictEqual(await page.locator('[data-fin-err]:visible').count(), 0);

  // «٣٦» (as people type it), «افتكرها»: 360 pieces at 10, the same 3,600; said under the line and to a screen reader.
  await page.fill(factorBox(0), '٣٦');
  await page.click(rememberBtn(0));
  l = await linesNow(page);
  assert.deepStrictEqual([l[0].qty, l[0].unit, l[0].price, l[0].ask, l[0].why], ['360', 'قطعة', '10', '', '']);
  assert.deepStrictEqual(l[0].marks, { materialId: 'ok', text: 'ok', qty: 'ok', price: 'ok' }, 'no amber left');
  assert.deepStrictEqual(l[0].notes, { conv: '١٠ كرتونة = ٣٦٠ قطعة (٣٦ في الكرتونة)' });
  assert.strictEqual(await sayNow(page), '١٠ كرتونة = ٣٦٠ قطعة (٣٦ في الكرتونة)');
  assert.strictEqual(await page.$eval('[data-fin-br-say]', (e) => e.getAttribute('aria-live')), 'polite');
  assert.strictEqual(await page.evaluate(() => document.activeElement.matches('tr[data-line="0"] [data-l="qty"]')), true, 'the cursor on the quantity');
  assert.strictEqual(clean(await page.textContent('[data-lt="0"]')), clean(await page.evaluate(() => POD.money(3600))));
  assert.strictEqual(await totalState(page), 'ok', 'the bill\'s total is still the photo\'s');
  assert.ok(await noSideScroll(page));
  await shot(page, 'L02-converted.desk.ar', { fullPage: true });

  // A line added by hand and a read line removed: each saved line still says which line of the read it was.
  await page.click('[data-fin="line-add"]');
  await page.fill('tr[data-line="3"] [data-l="text"]', 'بند بإيدي');
  await page.fill('tr[data-line="3"] [name="line-3-price"]', '5');
  await page.click('tr[data-line="1"] [data-fin="line-del"]');
  l = await linesNow(page);
  assert.deepStrictEqual(l.map((x) => x.text), ['مج أبيض ١١ أونص', 'كراتين تغليف', 'بند بإيدي']);
  assert.deepStrictEqual(l[0].notes, { conv: '١٠ كرتونة = ٣٦٠ قطعة (٣٦ في الكرتونة)' }, 'drawn again with the form');
  const s1 = await saveBill(page);
  assert.deepStrictEqual(s1.body.lines, [
    { materialId: ids.mug, text: 'مج أبيض ١١ أونص', qty: 360, unit: 'قطعة', price: 10, readLine: 0, unitFactor: 36, printedUnit: 'كرتونة' },
    { text: 'كراتين تغليف', qty: 5, unit: 'كرتونة', price: 10, readLine: 2 },
    { text: 'بند بإيدي', qty: 1, unit: '', price: 5 },
  ]);
  assert.match(s1.body.readId, /^[0-9a-f]{24}$/);
  // The server learned it for this supplier, and the stock took 360 pieces.
  assert.deepStrictEqual(await namesOf(ids.sup), { aliases: [], units: [{ materialId: ids.mug, materialName: MUG, unit: 'كرتونه', factor: 36, materialUnit: 'piece' }] });
  assert.strictEqual((await asOwner('/api/admin/materials')).materials.find((m) => m.id === ids.mug).stock, 360);

  // The NEXT bill of that supplier, read by the real server: converted already, nothing asked, nothing amber.
  await billForm(page);
  const second = await readBill(page, reading({ billNo: 'L-2', lines: cartons(), total: '3660' }));
  assert.deepStrictEqual(second.answer.draft.lines[0].converted, { qty: 10, unit: 'كرتونة', factor: 36, price: 360 });
  l = await linesNow(page);
  assert.deepStrictEqual([l[0].qty, l[0].price, l[0].ask, l[0].why, l[0].marks], ['360', '10', '', '', { materialId: 'ok', text: 'ok', qty: 'ok', price: 'ok' }]);
  assert.deepStrictEqual(l[0].notes, { conv: '١٠ كرتونة = ٣٦٠ قطعة (٣٦ في الكرتونة)' });
  assert.strictEqual(await totalState(page), 'ok');
  await shot(page, 'L03-next-read-converted.desk.ar', { fullPage: true });
  // Its quantity typed by hand: the «=» line no longer says what the form holds, so it goes.
  await page.fill('tr[data-line="0"] [data-l="qty"]', '350');
  assert.deepStrictEqual((await linesNow(page))[0].notes, {});

  // «صوّرها تاني» on that form: another bill of its, the mugs second and at 125 a carton: 36 in a carton is known, but
  // 1,250 over 360 pieces is no price to the piastre. Said, with the factor; nothing asked; settled by hand.
  const third = await readBill(page, reading({ billNo: 'L-3', lines: [cartons()[1], cartons('125')[0]], total: '1260' }), { again: true });
  assert.deepStrictEqual(third.answer.draft.lines[1].notConverted, { unit: 'كرتونة', factor: 36, materialUnit: 'piece' });
  l = await linesNow(page);
  assert.deepStrictEqual(l.map((x) => x.text), ['شريط لاصق', 'مج أبيض ١١ أونص'], 'the read before is replaced');
  assert.deepStrictEqual([l[1].qty, l[1].price, l[1].ask, l[1].why, l[1].marks.qty], ['10', '125', '', 'الوحدة مختلفة عن وحدة الخامة', 'check']);
  assert.deepStrictEqual(l[1].notes, { manual: 'الكرتونة = ٣٦ قطعة، بس السعر للقطعة مش بيطلع بالقرش: ظبّط الكمية والسعر بإيدك' });
  assert.strictEqual(await page.locator('tr[data-line="1"] [data-fin-br-info="manual"] svg[aria-hidden="true"]').count(), 1, 'an icon, not a colour alone');
  await shot(page, 'L04-known-factor-no-price.desk.ar', { fullPage: true });
  await page.fill('tr[data-line="1"] [data-l="qty"]', '360');
  await page.fill('tr[data-line="1"] [name="line-1-price"]', '3.47');
  l = await linesNow(page);
  assert.deepStrictEqual([l[1].notes, l[1].why, l[1].marks], [{}, '', { materialId: 'ok', text: 'ok' }]);
  const s3 = await saveBill(page, 2);
  assert.deepStrictEqual(s3.body.lines, [
    { text: 'شريط لاصق', qty: 2, unit: '', price: 5, readLine: 0 },
    { materialId: ids.mug, text: 'مج أبيض ١١ أونص', qty: 360, unit: 'قطعة', price: 3.47, readLine: 1 },
  ], 'the lines of the read that filled the form, no factor: nobody answered one');
  assert.strictEqual(s3.body.readId, third.answer.readId);
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('an answer that cannot land on the piastre, and an answer of 1 (Management, Arabic, 1366): said, the line as it is; the same unit under another name', async () => {
  const { ctx, page } = await signIn('owner');
  await billForm(page);
  await readBill(page, reading({ ...fromNile, billNo: 'N-1', lines: [
    rawLine({ text: PAPER, qty: '10', unit: 'كرتونة', unitPrice: '125', lineTotal: '1250', materialId: ids.paper, unitDiffers: true }),
    rawLine({ text: 'مج أبيض', qty: '5', unit: 'حتة', unitPrice: '40', lineTotal: '200', materialId: ids.mug, unitDiffers: true }),
  ], total: '1450' }));
  let l = await linesNow(page);
  assert.deepStrictEqual([l[0].ask, l[1].ask], [`كام باكو في الكرتونة عند ${NILE}؟`, `كام قطعة في الحتة عند ${NILE}؟`]);
  // (What is learned is the supplier's: another one chosen on the form, the question names that one.)
  await page.selectOption('[data-fin-bill] [data-b="partyId"]', ids.fresh);
  assert.strictEqual((await linesNow(page))[0].ask, `كام باكو في الكرتونة عند ${FRESH}؟`);
  await page.selectOption('[data-fin-bill] [data-b="partyId"]', '');
  assert.strictEqual((await linesNow(page))[0].ask, 'كام باكو في الكرتونة؟');
  await page.selectOption('[data-fin-bill] [data-b="partyId"]', ids.nile);
  l = await linesNow(page);
  assert.deepStrictEqual([l[0].ask, l[0].price, l[1].price], [`كام باكو في الكرتونة عند ${NILE}؟`, '125', '40'], 'the prices read stay the bill\'s own');
  // 36 packs in a carton: 1,250 over 360 is 3.4722… a pack. Said as it appears; the line and the answer stay.
  await page.fill(factorBox(0), '36');
  await page.press(factorBox(0), 'Enter');
  l = await linesNow(page);
  assert.deepStrictEqual([l[0].qty, l[0].price, l[0].why, l[0].marks.qty], ['10', '125', 'الوحدة مختلفة عن وحدة الخامة', 'check']);
  assert.deepStrictEqual(l[0].notes, { cant: 'السعر للباكو مش بيطلع بالقرش: ظبّط الكمية والسعر بإيدك' });
  assert.strictEqual(await page.getAttribute('tr[data-line="0"] [data-fin-br-info="cant"]', 'role'), 'alert');
  assert.deepStrictEqual([l[0].ask, await page.inputValue(factorBox(0))], [`كام باكو في الكرتونة عند ${NILE}؟`, '36'], 'still asked, the answer in its box');
  assert.strictEqual(await page.evaluate(() => document.activeElement.matches('[data-fin-br-factor]')), true);
  await shot(page, 'L05-cannot-land.desk.ar', { fullPage: true });
  // Settled by hand: the question goes with the first number typed.
  await page.fill('tr[data-line="0"] [data-l="qty"]', '360');
  l = await linesNow(page);
  assert.deepStrictEqual([l[0].ask, l[0].notes, l[0].why], ['', {}, '']);
  await page.fill('tr[data-line="0"] [name="line-0-price"]', '3.47');
  // «حتة» is a piece: 1. Nothing to convert, no amber left, and it is remembered.
  await page.fill(factorBox(1), '1');
  await page.click(rememberBtn(1));
  l = await linesNow(page);
  assert.deepStrictEqual([l[1].qty, l[1].price, l[1].ask, l[1].why, l[1].marks.qty], ['5', '40', '', '', 'ok']);
  assert.deepStrictEqual(l[1].notes, { conv: '«حتة» هي نفس وحدة الخامة (قطعة)' });
  const s = await saveBill(page);
  assert.deepStrictEqual(s.body.lines, [
    { materialId: ids.paper, text: PAPER, qty: 360, unit: 'باكو', price: 3.47, readLine: 0 },
    { materialId: ids.mug, text: 'مج أبيض', qty: 5, unit: 'قطعة', price: 40, readLine: 1, unitFactor: 1, printedUnit: 'حتة' },
  ]);
  assert.deepStrictEqual((await namesOf(ids.nile)).units, [{ materialId: ids.mug, materialName: MUG, unit: 'حته', factor: 1, materialUnit: 'piece' }]);
  // The next bill of that supplier counts its «حتة» as pieces: nothing asked, nothing amber.
  await billForm(page);
  await readBill(page, reading({ ...fromNile, billNo: 'N-2', lines: [rawLine({ text: 'مج أبيض', qty: '5', unit: 'حتة', unitPrice: '40', lineTotal: '200', materialId: ids.mug, unitDiffers: true })], total: '200' }));
  l = await linesNow(page);
  assert.deepStrictEqual([l[0].qty, l[0].ask, l[0].why, l[0].marks.qty], ['5', '', '', 'ok']);
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a material picked by hand (Management, Arabic, 1366): its printed unit is asked about; taken back, the line is as printed; saved, the name is learned and the next read has it', async () => {
  const { ctx, page } = await signIn('owner');
  await billForm(page);
  await readBill(page, reading({ billNo: 'H-1', lines: dozens(), total: '960' }));
  let l = await linesNow(page);
  assert.deepStrictEqual([l[0].materialId, l[0].qty, l[0].unit, l[0].price, l[0].ask, l[0].why], ['', '4', 'دستة', '240', '', '']);
  // The stock's mug chosen in the menu: kept in pieces, printed in dozens. Asked, amber, said to a screen reader.
  await page.selectOption('tr[data-line="0"] [data-l="materialId"]', ids.mug);
  l = await linesNow(page);
  assert.deepStrictEqual([l[0].unit, l[0].ask, l[0].why], ['قطعة', `كام قطعة في الدستة عند ${SUP}؟`, 'الوحدة مختلفة عن وحدة الخامة']);
  assert.deepStrictEqual(l[0].marks, { text: 'ok', qty: 'check', price: 'ok' });
  assert.strictEqual(await sayNow(page), `كام قطعة في الدستة عند ${SUP}؟`);
  await shot(page, 'L06-picked-by-hand.desk.ar', { fullPage: true });
  // «مش خامة» again: nothing asked, the unit as the bill printed it.
  await page.selectOption('tr[data-line="0"] [data-l="materialId"]', '');
  l = await linesNow(page);
  assert.deepStrictEqual([l[0].unit, l[0].ask, l[0].why, l[0].marks.qty], ['دستة', '', '', 'ok']);
  // The mug again, 12 in a dozen: 48 pieces at 20.
  await page.selectOption('tr[data-line="0"] [data-l="materialId"]', ids.mug);
  await page.fill(factorBox(0), '12');
  await page.press(factorBox(0), 'Enter');
  l = await linesNow(page);
  assert.deepStrictEqual([l[0].qty, l[0].price, l[0].notes], ['48', '20', { conv: '٤ دستة = ٤٨ قطعة (١٢ في الدستة)' }]);
  // Another material after all (kept in packs): the line is as printed again, and its dozen is asked about anew.
  await page.selectOption('tr[data-line="0"] [data-l="materialId"]', ids.paper);
  l = await linesNow(page);
  assert.deepStrictEqual([l[0].qty, l[0].price, l[0].unit, l[0].notes, l[0].ask], ['4', '240', 'باكو', {}, `كام باكو في الدستة عند ${SUP}؟`]);
  await page.selectOption('tr[data-line="0"] [data-l="materialId"]', ids.mug);
  await page.fill(factorBox(0), '12');
  await page.click(rememberBtn(0));
  assert.strictEqual(await totalState(page), 'ok');
  const s = await saveBill(page);
  assert.deepStrictEqual(s.body.lines, [{ materialId: ids.mug, text: 'مج سيراميك فاخر', qty: 48, unit: 'قطعة', price: 20, readLine: 0, unitFactor: 12, printedUnit: 'دستة' }]);
  const learned = await namesOf(ids.sup);
  assert.deepStrictEqual(learned.aliases, [{ text: 'مج سيراميك فاخر', materialId: ids.mug, materialName: MUG }]);
  assert.deepStrictEqual(learned.units.map((u) => [u.unit, u.factor]), [['كرتونه', 36], ['دسته', 12]]);

  // The next read (the reading still names no material): the server knows the name and the dozen.
  await billForm(page);
  const next = await readBill(page, reading({ billNo: 'H-2', lines: dozens(), total: '960' }));
  assert.deepStrictEqual([next.answer.draft.lines[0].materialId, next.answer.draft.lines[0].learned], [ids.mug, true]);
  l = await linesNow(page);
  assert.deepStrictEqual([l[0].materialId, l[0].qty, l[0].unit, l[0].price, l[0].ask, l[0].why], [ids.mug, '48', 'قطعة', '20', '', '']);
  assert.deepStrictEqual(l[0].notes, { conv: '٤ دستة = ٤٨ قطعة (١٢ في الدستة)', learned: 'اتعرفت من فواتير المورد ده قبل كده' });
  assert.deepStrictEqual(l[0].marks, { materialId: 'ok', text: 'ok', qty: 'ok', price: 'ok' });
  await shot(page, 'L07-learned-name.desk.ar', { fullPage: true });
  // (Not that material after all: what was said for it goes, and the line is as printed.)
  await page.selectOption('tr[data-line="0"] [data-l="materialId"]', '');
  l = await linesNow(page);
  assert.deepStrictEqual([l[0].qty, l[0].price, l[0].unit, l[0].notes], ['4', '240', 'دستة', {}]);
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the supplier\'s account (Management and Finance, Arabic, 1366): «أسماء الأصناف عند المورد ده» folded, read when opened, both kinds listed; «شيل» asks in the page, then forgets; empty; never on a printing house', async () => {
  const { ctx, page } = await signIn('owner');
  await openAccount(page, ids.sup);
  await page.waitForSelector(NAMES);
  assert.strictEqual(clean(await page.textContent(`${NAMES} summary`)), 'أسماء الأصناف عند المورد ده');
  let n = await namesNow(page);
  assert.deepStrictEqual([n.open, n.aliases, n.units], [false, [], []], 'closed, nothing read yet');
  assert.deepStrictEqual(page.namesRead, []);
  // Opened (with the keyboard): read from the server and listed.
  await page.focus(`${NAMES} summary`);
  await page.keyboard.press('Enter');
  await page.waitForSelector(`${NAMES} [data-fin-br-units] li`);
  n = await namesNow(page);
  assert.strictEqual(n.open, true);
  assert.deepStrictEqual(n.heads, ['أسماء مكتوبة في فواتيره', 'وحداته']);
  assert.deepStrictEqual(n.aliases, [`«مج سيراميك فاخر» يعني ${MUG}`]);
  assert.deepStrictEqual(n.units, [`كرتونه = ٣٦ قطعة، ${MUG}`, `دسته = ١٢ قطعة، ${MUG}`]);
  assert.deepStrictEqual(n.drops, [['شيل', `شيل: «مج سيراميك فاخر» يعني ${MUG}`], ['شيل', `شيل: كرتونه = ٣٦ قطعة، ${MUG}`], ['شيل', `شيل: دسته = ١٢ قطعة، ${MUG}`]]);
  assert.deepStrictEqual(page.namesRead, [`/api/admin/parties/${ids.sup}/bill-names`]);
  assert.strictEqual(await page.getAttribute(`${NAMES} [data-fin-br-nameslist]`, 'aria-live'), 'polite');
  assert.ok(await noSideScroll(page));
  await shot(page, 'L08-supplier-names.desk.ar', { fullPage: true });

  // «شيل» on the carton: asked in the page first. Escape: nothing sent.
  await page.click(`${NAMES} [data-fin-br-units] li >> nth=0 >> [data-fin-br-forget]`);
  await page.waitForSelector(`${Q} h3`);
  assert.strictEqual(clean(await page.textContent(`${Q} h3`)), 'تشيل الوحدة دي؟');
  assert.strictEqual(clean(await page.textContent(`${Q} .fin-dlg-note`)), `كرتونه = ٣٦ قطعة، ${MUG}. لو اتشالت، الفاتورة الجاية من المورد ده هتسأل تاني فيها كام.`);
  assert.deepStrictEqual([clean(await page.textContent(`${Q} [data-ok]`)), await page.$eval(`${Q} [data-ok]`, (b) => b.classList.contains('btn-danger'))], ['شيل', true]);
  await shot(page, 'L09-forget-asked.desk.ar');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  assert.deepStrictEqual(page.saves, []);
  assert.strictEqual((await namesNow(page)).units.length, 2);
  // Again, and yes: forgotten on the server, gone from the list, said.
  await page.click(`${NAMES} [data-fin-br-units] li >> nth=0 >> [data-fin-br-forget]`);
  await page.click(`${Q} [data-ok]`);
  await waitToast(page, /اتشالت/);
  const gone = await saved(page, `/api/admin/parties/${ids.sup}/bill-names/forget`);
  assert.deepStrictEqual([gone.status, gone.body], [200, { kind: 'unit', materialId: ids.mug, unit: 'كرتونه' }]);
  n = await namesNow(page);
  assert.deepStrictEqual([n.aliases.length, n.units], [1, [`دسته = ١٢ قطعة، ${MUG}`]]);
  assert.strictEqual(await page.evaluate(() => document.activeElement.matches('[data-fin-br-forget="unit"]')), true, 'the cursor on the next «شيل»');
  assert.deepStrictEqual((await namesOf(ids.sup)).units.map((u) => u.unit), ['دسته']);
  // …and the name: the server is given the name as it keeps it.
  await page.click(`${NAMES} [data-fin-br-aliases] [data-fin-br-forget]`);
  assert.strictEqual(clean(await page.textContent(`${Q} h3`)), 'تشيل الاسم ده؟');
  assert.strictEqual(clean(await page.textContent(`${Q} .fin-dlg-note`)), `«مج سيراميك فاخر» يعني ${MUG}. لو اتشال، الفاتورة الجاية من المورد ده مش هتختار الخامة دي لوحدها للاسم ده.`);
  await page.click(`${Q} [data-close]`);
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  assert.strictEqual((await namesNow(page)).aliases.length, 1, '«إلغاء» keeps it');
  // Still open after the account is drawn again (another period of its statement).
  await page.click('#tab-parties [data-fin-period="month"]');
  await page.waitForFunction(() => document.querySelector('#tab-parties [data-fin-period="month"]').getAttribute('aria-pressed') === 'true');
  await page.waitForSelector(`${NAMES} [data-fin-br-units] li`);
  assert.strictEqual((await namesNow(page)).open, true);

  // A supplier that taught nothing: the section says how names get there.
  await page.click('#tab-parties [data-fin="back"]');
  await openAccount(page, ids.fresh);
  await page.click(`${NAMES} summary`);
  await page.waitForSelector(`${NAMES} [data-fin-br-nonames]`);
  n = await namesNow(page);
  assert.deepStrictEqual([n.empty, n.aliases, n.units], ['لسه مفيش. الأسماء بتتسجل لما تصحّح خامة في فاتورة مقرية من الصورة.', [], []]);
  await shot(page, 'L10-supplier-names-empty.desk.ar');
  // Folded again: closed, and read afresh the next time.
  await page.click(`${NAMES} summary`);
  assert.strictEqual((await namesNow(page)).open, false);
  // A printing house sends no bills of materials: no such section on its account.
  await page.click('#tab-parties [data-fin="back"]');
  await openAccount(page, ids.house);
  await page.waitForSelector('#tab-parties .fin-statement');
  assert.strictEqual(await page.locator(NAMES).count(), 0);
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();

  // Finance records bills too: the same section.
  const fin = await signIn('finance');
  await openAccount(fin.page, ids.sup);
  await fin.page.click(`${NAMES} summary`);
  await fin.page.waitForSelector(`${NAMES} [data-fin-br-units] li`);
  assert.deepStrictEqual((await namesNow(fin.page)).units, [`دسته = ١٢ قطعة، ${MUG}`]);
  assert.deepStrictEqual(fin.page.errors, []);
  await fin.ctx.close();
});

test('the pages\' order (Management, Arabic, 1366): each page small beside its number; «قدّم» / «أخّر» move the page shown; sent in the order shown', async () => {
  const { ctx, page } = await signIn('owner');
  await billForm(page);
  // Three pages of three sizes (so what is sent tells which is which): 900, 800 and 700 px wide.
  await page.setInputFiles(`${BR} [data-fin-br-in="upload"]`, jpg(await photo({ w: 900, h: 1200 })));
  await page.waitForSelector(SHEET);
  assert.strictEqual(await page.locator(`${SHEET} [data-fin-br-do="earlier"], ${SHEET} [data-fin-br-do="later"]`).count(), 0, 'one page: nothing to put in order');
  for (const [k, w, h] of [[2, 800, 1000], [3, 700, 900]]) {
    await page.setInputFiles(`${SHEET} [data-fin-br-file="add"]`, jpg(await photo({ w, h }), `p${k}.jpg`));
    await page.waitForFunction((count) => document.querySelectorAll('dialog.fin-br-sheet [data-fin-br-at]').length === count, k);
  }
  const state = () => page.evaluate(() => {
    const d = document.querySelector('dialog.fin-br-sheet');
    const btn = (k) => d.querySelector(`[data-fin-br-do="${k}"]`);
    return {
      // (Each page's small picture, 120 px tall, by its width: 900 × 1200 is 90, 800 × 1000 is 96, 700 × 900 is 93.)
      minis: [...d.querySelectorAll('[data-fin-br-at] canvas')].map((c) => c.width),
      on: [...d.querySelectorAll('[data-fin-br-at]')].findIndex((b) => b.getAttribute('aria-pressed') === 'true'),
      earlier: [btn('earlier').textContent.trim(), btn('earlier').getAttribute('aria-label'), btn('earlier').disabled],
      later: [btn('later').textContent.trim(), btn('later').getAttribute('aria-label'), btn('later').disabled],
      said: d.querySelector('[data-fin-br-moved]').textContent,
      focus: document.activeElement.getAttribute('data-fin-br-do'),
    };
  });
  let s = await state();
  assert.deepStrictEqual([s.minis, s.on], [[90, 96, 93], 2], 'the page just added is the one shown');
  assert.deepStrictEqual([s.earlier, s.later], [['قدّم', 'قدّم الصفحة دي مكان واحد', false], ['أخّر', 'أخّر الصفحة دي مكان واحد', true]]);
  assert.strictEqual(await page.getAttribute(`${SHEET} .fin-br-order`, 'aria-label'), 'ترتيب الصفحات');
  assert.strictEqual(await page.locator(`${SHEET} .fin-br-order svg[aria-hidden="true"]`).count(), 2, 'an arrow on each');
  // «قدّم»: the third page is the second, then the first; said each time; at the start it can only go later.
  await page.click(`${SHEET} [data-fin-br-do="earlier"]`);
  s = await state();
  assert.deepStrictEqual([s.minis, s.on, s.said, s.focus], [[90, 93, 96], 1, 'الصفحة دي بقت رقم ٢ من ٣', 'earlier']);
  await page.click(`${SHEET} [data-fin-br-do="earlier"]`);
  s = await state();
  assert.deepStrictEqual([s.minis, s.on, s.said, s.earlier[2], s.later[2], s.focus], [[93, 90, 96], 0, 'الصفحة دي بقت رقم ١ من ٣', true, false, 'later']);
  assert.strictEqual(await page.getAttribute(`${SHEET} [data-fin-br-at="0"]`, 'aria-label'), 'صفحة ١ من ٣');
  // The 900 px page (now second) moved last with the keyboard: 700, 800, 900.
  await page.click(`${SHEET} [data-fin-br-at="1"]`);
  await page.focus(`${SHEET} [data-fin-br-do="later"]`);
  await page.keyboard.press('Enter');
  s = await state();
  assert.deepStrictEqual([s.minis, s.on, s.later[2]], [[93, 96, 90], 2, true]);
  assert.ok(await noSideScroll(page));
  await shot(page, 'L11-pages-order.desk.ar');
  // «اقرا الفاتورة»: sent in the order shown, and kept so with the bill.
  answerNow = reading({ billNo: 'P-1', lines: [rawLine({ text: 'شريط لاصق', qty: '2', unitPrice: '5', lineTotal: '10' })], total: '10' });
  await page.click(`${SHEET} [data-ok]`);
  await page.waitForSelector(`${BR} [data-fin-br-done]`);
  const sent = await saved(page, '/api/admin/bills/read');
  const sizes = [];
  for (const p of sent.body.pages) { const m = await sharp(Buffer.from(p.data, 'base64')).metadata(); sizes.push([m.width, m.height]); }
  assert.deepStrictEqual(sizes, [[700, 900], [800, 1000], [900, 1200]]);
  await page.waitForFunction(() => document.querySelectorAll('[data-fin-br] .fin-br-thumb img').length === 3 && [...document.querySelectorAll('[data-fin-br] .fin-br-thumb img')].every((i) => i.complete && i.naturalWidth));
  assert.deepStrictEqual(await page.$$eval(`${BR} .fin-br-thumb img`, (imgs) => imgs.map((i) => i.naturalWidth)), [700, 800, 900], 'the photo kept with the read, in that order');
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the same e-invoice (Management, Arabic, 1366): a bill carrying a saved bill\'s e-invoice id is said as that, whatever its number', async () => {
  const { ctx, page } = await signIn('owner');
  const eta = 'ABCDEF0123456789ABCDEF0123456789';
  const lines = [rawLine({ text: 'شريط لاصق', qty: '4', unitPrice: '5', lineTotal: '20' })];
  await billForm(page);
  await readBill(page, reading({ billNo: 'E-1', etaUuid: eta, lines, total: '20' }));
  const first = await saveBill(page);
  assert.deepStrictEqual(first.body.lines, [{ text: 'شريط لاصق', qty: 4, unit: '', price: 5, readLine: 0 }]);
  // The same e-invoice read again from another photo, its number misread: asked first, with the e-invoice's words.
  await billForm(page);
  answerNow = reading({ billNo: 'E-7', etaUuid: eta.toLowerCase(), lines, total: '20' });
  await page.setInputFiles(`${BR} [data-fin-br-in="upload"]`, jpg(await photo()));
  await page.waitForSelector(SHEET);
  await page.click(`${SHEET} [data-ok]`);
  await page.waitForSelector(`${Q} h3`);
  const again = await saved(page, '/api/admin/bills/read', 2);
  assert.strictEqual(again.answer.draft.duplicate.by, 'uuid');
  assert.strictEqual(clean(await page.textContent(`${Q} h3`)), 'نفس الفاتورة الإلكترونية اتسجلت قبل كده');
  const day = await page.evaluate((d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', timeZone: 'UTC' }), TODAY);
  assert.strictEqual(clean(await page.textContent(`${Q} .fin-dlg-note`)), `رقم E-1 من ${SUP} يوم ${day}.`);
  assert.deepStrictEqual([clean(await page.textContent(`${Q} [data-ok]`)), clean(await page.textContent(`${Q} [data-close]`))], ['افتحها', 'دي فاتورة تانية']);
  await shot(page, 'L12-same-e-invoice.desk.ar');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  assert.strictEqual(await page.locator(`${BR} [data-fin-br-done]`).count(), 0, 'nothing filled');
  assert.strictEqual(page.saves.filter((x) => x.path === '/api/admin/bills').length, 1, 'nothing saved twice');
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a phone (Management, Arabic, 360): the learned line, the «=» line and the question fit; 44 px to tap; two bills in one photo; the pages\' order; the supplier\'s names', async () => {
  const { ctx, page } = await signIn('owner', { width: 360 });
  await billForm(page);
  // Two pages: the order's buttons in the sheet.
  await page.setInputFiles(`${BR} [data-fin-br-in="upload"]`, jpg(await photo()));
  await page.waitForSelector(SHEET);
  await page.setInputFiles(`${SHEET} [data-fin-br-file="add"]`, jpg(await photo({ w: 800, h: 1000 }), 'p2.jpg'));
  await page.waitForFunction(() => document.querySelectorAll('dialog.fin-br-sheet [data-fin-br-at]').length === 2);
  assert.deepStrictEqual(await tapSizes(page, SHEET), []);
  assert.ok(await noSideScroll(page));
  assert.strictEqual(await page.$eval(SHEET, (d) => d.scrollWidth <= d.clientWidth), true);
  await page.tap(`${SHEET} [data-fin-br-do="earlier"]`);
  assert.deepStrictEqual(await page.$$eval(`${SHEET} [data-fin-br-at]`, (b) => b.map((x) => x.getAttribute('aria-pressed'))), ['true', 'false']);
  await shot(page, 'L13-pages-order.m360.ar');
  // The dozen this supplier taught (its name and its unit), and a box nobody explained; two bills in the photo.
  answerNow = reading({ billNo: 'M-1', lines: [...dozens(), rawLine({ text: 'مج أبيض ١١ أونص', qty: '3', unit: 'علبة', unitPrice: '240', lineTotal: '720', materialId: ids.mug, unitDiffers: true })], total: '1680', problems: ['two-bills'] });
  await page.tap(`${SHEET} [data-ok]`);
  await page.waitForSelector(`${BR} [data-fin-br-done]`);
  assert.strictEqual(clean(await page.textContent(`${BR} [data-fin-br-warn="two"]`)), 'في الصورة دي فاتورتين: اتقرت الأولى بس. صوّر كل واحدة لوحدها.');
  let l = await linesNow(page);
  assert.deepStrictEqual(l[0].notes, { conv: '٤ دستة = ٤٨ قطعة (١٢ في الدستة)', learned: 'اتعرفت من فواتير المورد ده قبل كده' });
  assert.deepStrictEqual([l[1].ask, l[1].why], [`كام قطعة في العلبة عند ${SUP}؟`, 'الوحدة مختلفة عن وحدة الخامة']);
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(await tapSizes(page, '[data-fin-bill] .fin-br-ask'), []);
  assert.strictEqual(await page.evaluate(() => [...document.querySelectorAll('[data-fin-bill] input:not([type=radio]):not([type=hidden]), [data-fin-bill] select')].every((el) => el.getBoundingClientRect().height >= 44)), true);
  assert.strictEqual(await page.$eval('[data-fin-br-ask]', (a) => { const r = a.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }), true);
  await page.$eval('tr[data-line="1"] [data-fin-br-ask]', (a) => a.scrollIntoView({ block: 'center' }));
  await shot(page, 'L14-question.m360.ar');
  await page.fill(factorBox(1), '24');
  await page.tap(rememberBtn(1));
  l = await linesNow(page);
  assert.deepStrictEqual([l[1].qty, l[1].price, l[1].notes], ['72', '10', { conv: '٣ علبة = ٧٢ قطعة (٢٤ في العلبة)' }]);
  assert.ok(await noSideScroll(page));
  await page.$eval('tr[data-line="0"] [data-l="text"]', (a) => a.scrollIntoView({ block: 'start' }));
  await shot(page, 'L15-converted.m360.ar');
  const s = await saveBill(page);
  assert.deepStrictEqual(s.body.lines.map((x) => [x.readLine, x.qty, x.price, x.unitFactor, x.printedUnit]), [[0, 48, 20, undefined, undefined], [1, 72, 10, 24, 'علبة']]);
  // The supplier's account: the folded section, opened with a tap.
  await page.waitForSelector(`#tab-parties [data-fin-screen="account"][data-party="${ids.sup}"] ${NAMES.replace('#tab-parties ', '')}`);
  await page.locator(NAMES).scrollIntoViewIfNeeded();
  await page.tap(`${NAMES} summary`);
  await page.waitForSelector(`${NAMES} [data-fin-br-units] li`);
  assert.deepStrictEqual((await namesNow(page)).units, [`دسته = ١٢ قطعة، ${MUG}`, `علبه = ٢٤ قطعة، ${MUG}`]);
  assert.deepStrictEqual(await tapSizes(page, NAMES), []);
  assert.ok(await noSideScroll(page));
  await page.$eval('#tab-parties [data-fin-br-names]', (a) => a.scrollIntoView({ block: 'center' }));
  await shot(page, 'L16-supplier-names.m360.ar');
  await page.tap(`${NAMES} [data-fin-br-units] li >> nth=1 >> [data-fin-br-forget]`);
  await page.waitForSelector(`${Q} [data-ok]`);
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(await tapSizes(page, Q), []);
  await page.tap(`${Q} [data-ok]`);
  await waitToast(page, /اتشالت/);
  assert.deepStrictEqual((await namesOf(ids.sup)).units.map((u) => u.unit), ['دسته']);
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('English (Management, 1366): the question, the "=" line, the learned note, the pages\' order, the supplier\'s names', async () => {
  const { ctx, page } = await signIn('owner', { lang: 'en' });
  await billForm(page);
  await page.setInputFiles(`${BR} [data-fin-br-in="upload"]`, jpg(await photo()));
  await page.waitForSelector(SHEET);
  await page.setInputFiles(`${SHEET} [data-fin-br-file="add"]`, jpg(await photo({ w: 800, h: 1000 }), 'p2.jpg'));
  await page.waitForFunction(() => document.querySelectorAll('dialog.fin-br-sheet [data-fin-br-at]').length === 2);
  assert.deepStrictEqual(await page.$$eval(`${SHEET} .fin-br-order button`, (b) => b.map((x) => [x.textContent.trim(), x.getAttribute('aria-label')])), [['Earlier', 'Earlier: move this page one place earlier'], ['Later', 'Later: move this page one place later']]);
  await page.click(`${SHEET} [data-fin-br-do="earlier"]`);
  assert.strictEqual(await page.textContent(`${SHEET} [data-fin-br-moved]`), 'This page is now number 1 of 2');
  answerNow = reading({ billNo: 'EN-1', lines: [...dozens(), rawLine({ text: 'White mug', qty: '2', unit: 'carton', unitPrice: '360', lineTotal: '720', materialId: ids.mug, unitDiffers: true }), rawLine({ text: 'Mugs', qty: '3', unit: 'Pieces', unitPrice: '40', lineTotal: '120' })], total: '1800', problems: ['two-bills'] });
  await page.click(`${SHEET} [data-ok]`);
  await page.waitForSelector(`${BR} [data-fin-br-done]`);
  assert.strictEqual(clean(await page.textContent(`${BR} [data-fin-br-warn="two"]`)), 'This photo has two bills: only the first was read. Photograph each one on its own.');
  let l = await linesNow(page);
  assert.deepStrictEqual(l[0].notes, { conv: '4 دستة = 48 pieces (12 per دستة)', learned: 'Known from this supplier\'s earlier bills' });
  assert.deepStrictEqual([l[1].ask, l[1].why, clean(await page.textContent(rememberBtn(1)))], [`How many pieces are in one carton from ${SUP}?`, 'The unit differs from the material\'s unit', 'Remember it']);
  await page.fill(factorBox(1), '0');
  await page.click(rememberBtn(1));
  assert.strictEqual((await linesNow(page))[1].askErr, 'Type a number above zero, like 36 or 0.5 (100,000 at most).');
  await page.fill(factorBox(1), '7');
  await page.click(rememberBtn(1));
  assert.deepStrictEqual((await linesNow(page))[1].notes, { cant: 'The price a piece doesn\'t come out to the piastre: set the quantity and the price by hand' });
  await page.fill(factorBox(1), '36');
  await page.click(rememberBtn(1));
  l = await linesNow(page);
  assert.deepStrictEqual([l[1].qty, l[1].price, l[1].notes], ['72', '10', { conv: '2 carton = 72 pieces (36 per carton)' }]);
  // A line printed in "Pieces", given the material kept in pieces: the same unit, nothing to ask.
  await page.selectOption('tr[data-line="2"] [data-l="materialId"]', ids.mug);
  l = await linesNow(page);
  assert.deepStrictEqual([l[2].ask, l[2].why, l[2].unit], ['', '', 'piece']);
  assert.ok(await noSideScroll(page));
  await shot(page, 'L17-form.desk.en', { fullPage: true });
  await saveBill(page);
  await page.waitForSelector(NAMES);
  assert.strictEqual(clean(await page.textContent(`${NAMES} summary`)), 'Item names at this supplier');
  await page.click(`${NAMES} summary`);
  await page.waitForSelector(`${NAMES} [data-fin-br-units] li`);
  const n = await namesNow(page);
  assert.deepStrictEqual(n.heads, ['Names printed on its bills', 'Its units']);
  assert.deepStrictEqual([n.aliases, n.units], [[`"مج سيراميك فاخر" means ${MUG}`, `"mugs" means ${MUG}`], [`دسته = 12 pieces, ${MUG}`, `carton = 36 pieces, ${MUG}`]]);
  assert.deepStrictEqual(n.drops[0], ['Remove', `Remove: "مج سيراميك فاخر" means ${MUG}`]);
  await page.click(`${NAMES} [data-fin-br-forget] >> nth=0`);
  assert.deepStrictEqual([clean(await page.textContent(`${Q} h3`)), clean(await page.textContent(`${Q} [data-ok]`))], ['Remove this name?', 'Remove']);
  assert.strictEqual(clean(await page.textContent(`${Q} .fin-dlg-note`)), `"مج سيراميك فاخر" means ${MUG}. Once removed, the next bill from this supplier won't pick that material by itself for this name.`);
  await shot(page, 'L18-names.desk.en');
  await page.keyboard.press('Escape');
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
