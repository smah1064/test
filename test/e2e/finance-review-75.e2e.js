'use strict';

// The finance review of 29 Nov (GitHub #75, approved by the owner), in the browser against a real server with real team
// members (Management and a Finance member over the limit), in Arabic on a computer (1366 px) and a phone (360 px):
//  1. A purchase bill's line linked to its stock material: the supplier's materials first in the line's material
//     choice; «الصنف» suggests the materials as it is typed (a tap, or the arrows and Enter, links the line: its
//     material, its unit, the supplier's price); a line that plainly names a material with none chosen is asked about
//     in the page before saving («ده «…» اللي في المخزون؟»: yes links it, no saves it as typed, Escape goes back).
//  2. The statement's columns «علينا» / «دفعنا» with no «(مدين)» / «(دائن)»: on the screen, the print / PDF and WhatsApp
//     page, and Excel (the last two are the server's and the statement page's own words).
//  3. Money waiting for Management's approval: a greyed row (not a button) «مستني موافقة الإدارة», who sent it and
//     when, on the cash book (and a place's own view) and on the supplier's account, in no balance or total; approved,
//     it becomes an ordinary row.
//  5. Wording: «والباقي آجل لـ» from the start; the deposit / withdrawal kinds; the places never counted said once
//     above the cards; «أول جرد للخزنة (كاش)» next to «الفلوس اللي لقيناها»; the limit behind «ⓘ حدود الموافقة».
// No browser dialog anywhere; nothing sideways at 360 px; 44 px to tap. FIN75_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.FIN75_SHOTS || '';
let srv;
let browser;
let ownerToken;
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
const MUG = 'مج سادة أبيض ١١ أونص';
const BLACK = 'مج سادة أسود ١١ أونص';
const PAPER = 'ورق فوتو لامع A4';
const ids = {};

async function signIn(role, { width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), locale: 'ar-EG' });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  page.errors = [];
  page.browserDialogs = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (In-page dialogs only: a browser confirm / alert would be a failure.)
  page.on('dialog', (d) => { page.browserDialogs.push(d.message()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#username', PEOPLE[role].username);
  await page.fill('#password', password(role));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const money = async (page, n) => clean(await page.evaluate((v) => POD.money(v), n));
const dlg = (name) => `dialog.fin-dlg [name="${name}"]`;
const clean = (s) => String(s || '').replace(/[⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
async function shot(page, name, full = true) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: full });
}
async function waitToast(page, re) {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source, { timeout: 10000 });
}
const stockOf = async (id) => (await asOwner('/api/admin/materials')).materials.find((m) => m.id === id).stock;
const billsOf = async (id) => (await asOwner(`/api/admin/parties/${id}`)).bills || [];
async function openAccount(page, id) {
  await goTab(page, 'parties');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  await page.click(`#tab-parties [data-fin-party="${id}"] [data-fin="open"].btn`);
  await page.waitForSelector(`#tab-parties [data-fin-screen="account"][data-party="${id}"]`);
}
async function newBillFromAccount(page) {
  await page.click('#tab-parties .fin-actions [data-fin="bill-new"]');
  await page.waitForSelector('[data-fin-bill]');
}

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  // Two suppliers: the white mug is Al-Amal's (EGP 45), the black mug and the photo paper Al-Nil's.
  ids.sup = (await asOwner('/api/admin/parties', 'POST', { name: SUP, whatsapp: '01011112222', termsDays: 30 })).id;
  ids.nile = (await asOwner('/api/admin/parties', 'POST', { name: NILE, termsDays: 30 })).id;
  ids.mug = (await asOwner('/api/admin/materials', 'POST', { name: MUG, unit: 'piece', kind: 'blank', lowAt: 20, suppliers: [{ partyId: ids.sup, price: 45 }] })).id;
  ids.black = (await asOwner('/api/admin/materials', 'POST', { name: BLACK, unit: 'piece', kind: 'blank', suppliers: [{ partyId: ids.nile, price: 50 }] })).id;
  ids.paper = (await asOwner('/api/admin/materials', 'POST', { name: PAPER, unit: 'pack', kind: 'supply', suppliers: [{ partyId: ids.nile, price: 300 }] })).id;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('1 + 5. Management (Arabic, 1366): a bill line linked to its stock material: the supplier\'s first, suggestions as it is typed, asked before saving', async () => {
  const { ctx, page } = await signIn('owner');
  await goTab(page, 'parties');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  await page.click('#tab-parties .fin-toolbar [data-fin="bill-new"]');
  await page.waitForSelector('[data-fin-bill]');
  // 5. «والباقي آجل لـ» beside the day from the start, before an amount is typed.
  assert.strictEqual(clean(await page.textContent('[data-fin-rest]')), 'والباقي آجل لـ');
  assert.strictEqual(await page.isVisible('[data-fin-rest]'), true);

  // The supplier chosen: its own materials first in the line's material choice.
  await page.selectOption('[data-b="partyId"]', ids.sup);
  const groups = await page.$$eval('select[name="line-0-mat"] optgroup', (gs) => gs.map((g) => [g.label, [...g.children].map((o) => o.textContent)]));
  assert.deepStrictEqual(groups[0], [`من ${SUP}`, [MUG]]);
  assert.strictEqual(groups[1][0], 'أصناف تانية من المخزن');
  assert.deepStrictEqual(groups[1][1].slice().sort(), [BLACK, PAPER].sort());
  // Another supplier: its own first instead.
  await page.selectOption('[data-b="partyId"]', ids.nile);
  assert.strictEqual(await page.$eval('select[name="line-0-mat"] optgroup', (g) => g.label), `من ${NILE}`);
  await page.selectOption('[data-b="partyId"]', ids.sup);

  // Typing «مج سادة»: the matching materials suggested, the supplier's own first, «من المخزون».
  const item = '[data-l="text"][data-i="0"]';
  await page.fill(item, 'مج سادة');
  await page.waitForSelector('[data-fin-sug="0"]:not([hidden]) [role="option"]');
  const sug = await page.$$eval('[data-fin-sug="0"] [role="option"]', (os) => os.map((o) => o.textContent.replace(/\s+/g, ' ').trim()));
  assert.ok(sug[0].includes(MUG) && sug[0].includes('من المخزون'), sug[0]);
  assert.ok(sug.some((x) => x.includes(BLACK)), 'the other supplier\'s mug too, after');
  assert.strictEqual(await page.getAttribute(item, 'aria-expanded'), 'true');
  assert.strictEqual(await page.getAttribute(item, 'role'), 'combobox');
  await shot(page, '1-bill-suggest.desk.ar', false);
  // Picked: the line names the material, in its unit, at the supplier's price; the cursor goes on to the quantity.
  await page.click('[data-fin-sug="0"] [role="option"] >> nth=0');
  await page.waitForFunction((id) => document.querySelector('select[name="line-0-mat"]').value === id, ids.mug);
  assert.strictEqual(await page.inputValue(item), MUG);
  assert.strictEqual(await page.inputValue('[data-l="unit"][data-i="0"]'), 'قطعة');
  assert.strictEqual(await page.inputValue('[data-l="price"][data-i="0"]'), '45');
  assert.strictEqual(await page.isHidden('[data-fin-sug="0"]'), true);
  assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.dataset.l), 'qty');
  await page.fill('[data-l="qty"][data-i="0"]', '١٠٠');
  // 5. With part paid now, the rest's amount joins the words.
  await page.fill('[data-b="part"]', '1500');
  {
    const rest = clean(await page.textContent('[data-fin-rest]'));
    assert.ok(rest.includes(clean(await money(page, 3000))), rest);
  }
  await page.click('[data-fin-save]');
  await page.waitForSelector('#tab-parties [data-fin-screen="account"]');
  await waitToast(page, /الفاتورة اتحفظت/);
  assert.strictEqual(await stockOf(ids.mug), 100, 'the 100 mugs came into stock');

  // A line typed «مج سادة» and left without a material: asked in the page before saving. Escape: back, nothing saved.
  const before = (await billsOf(ids.sup)).length;
  await newBillFromAccount(page);
  await page.fill(item, 'مج سادة');
  await page.waitForSelector('[data-fin-sug="0"]:not([hidden])');
  await page.press(item, 'Escape');
  assert.strictEqual(await page.isHidden('[data-fin-sug="0"]'), true, 'Escape closes the suggestions');
  await page.fill('[data-l="qty"][data-i="0"]', '10');
  await page.fill('[data-l="price"][data-i="0"]', '45');
  await page.click('[data-fin-save]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  assert.strictEqual(clean(await page.textContent('dialog.fin-dlg h3')), `ده «${MUG}» اللي في المخزون؟`);
  assert.strictEqual(clean(await page.textContent('dialog.fin-dlg [data-ok]')), 'أيوه، هي دي');
  assert.strictEqual(clean(await page.textContent('dialog.fin-dlg [data-close]')), 'لأ، احفظه زي ما هو');
  await shot(page, '1-bill-ask.desk.ar', false);
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  assert.ok(await page.isVisible('[data-fin-bill]'), 'still on the bill');
  assert.strictEqual((await billsOf(ids.sup)).length, before, 'nothing saved');
  // Yes: the line names the material; its 10 come into stock.
  await page.click('[data-fin-save]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('#tab-parties [data-fin-screen="account"]');
  assert.strictEqual(await stockOf(ids.mug), 110);
  const yes = (await billsOf(ids.sup)).find((b) => (b.lines || []).some((l) => Number(l.qty) === 10));
  assert.strictEqual(yes.lines[0].materialId, ids.mug);

  // No: saved as typed, without stock.
  await newBillFromAccount(page);
  await page.fill(item, 'مج سادة');
  await page.press(item, 'Escape');
  await page.fill('[data-l="qty"][data-i="0"]', '2');
  await page.fill('[data-l="price"][data-i="0"]', '45');
  await page.click('[data-fin-save]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.click('dialog.fin-dlg [data-close]');
  await page.waitForSelector('#tab-parties [data-fin-screen="account"]');
  assert.strictEqual(await stockOf(ids.mug), 110, 'answered no: not in stock');
  const no = (await billsOf(ids.sup)).find((b) => (b.lines || []).some((l) => Number(l.qty) === 2));
  assert.strictEqual(no.lines[0].materialId, undefined);

  // Something else typed («نقل وتوصيل»): never asked.
  await newBillFromAccount(page);
  await page.fill(item, 'نقل وتوصيل');
  assert.strictEqual(await page.isHidden('[data-fin-sug="0"]'), true, 'no suggestion for something else');
  await page.fill('[data-l="price"][data-i="0"]', '100');
  await page.click('[data-fin-save]');
  await page.waitForSelector('#tab-parties [data-fin-screen="account"]');
  assert.strictEqual(await page.$('dialog.fin-dlg'), null);

  // The keyboard: the arrows over the suggestions, Enter links the line (the bill isn't sent by that Enter).
  await newBillFromAccount(page);
  await page.fill(item, 'مج س');
  await page.waitForSelector('[data-fin-sug="0"]:not([hidden])');
  await page.press(item, 'ArrowDown');
  const active = await page.getAttribute(item, 'aria-activedescendant');
  assert.ok(active && (await page.textContent(`#${active}`)).includes(MUG), 'the first one marked');
  assert.strictEqual(await page.getAttribute(`#${active}`, 'aria-selected'), 'true');
  await page.press(item, 'Enter');
  await page.waitForFunction((id) => document.querySelector('select[name="line-0-mat"]').value === id, ids.mug);
  assert.ok(await page.isVisible('[data-fin-bill]'), 'Enter picked the material, it didn\'t save the bill');
  await page.click('[data-fin="bill-cancel"]');
  await page.waitForSelector('#tab-parties [data-fin-screen="account"]');

  assert.deepStrictEqual(page.browserDialogs, [], 'no browser dialog');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('2. the statement says «علينا» / «دفعنا» with no brackets: the screen, the print / PDF and WhatsApp page, Excel', async () => {
  const { ctx, page } = await signIn('owner');
  await openAccount(page, ids.sup);
  const heads = await page.$$eval('#tab-parties .fin-statement thead th', (th) => th.map((x) => x.textContent.trim()));
  assert.deepStrictEqual(heads.slice(2, 4), ['علينا', 'دفعنا']);
  assert.doesNotMatch(await page.textContent('#tab-parties .fin-statement'), /مدين|دائن/);
  await shot(page, '2-statement.desk.ar');

  // The page a WhatsApp link (and Print / PDF) opens, in both languages.
  for (const [lang, dr, cr, bad] of [['ar', 'علينا', 'دفعنا', /مدين|دائن/], ['en', 'We owe', 'We paid', /Debit|Credit/]]) {
    const link = await asOwner(`/api/admin/parties/${ids.sup}/statement-link`, 'POST', { lang });
    await page.goto(link.url);
    await page.waitForSelector('.st-table thead th');
    const th = await page.$$eval('.st-table thead th', (x) => x.map((e) => e.textContent.trim()));
    assert.deepStrictEqual(th.slice(2, 4), [dr, cr], `${lang}: the statement page's columns`);
    assert.doesNotMatch(await page.textContent('.st-table'), bad, lang);
    // Excel.
    const csv = await (await fetch(`${srv.base}/api/admin/parties/${ids.sup}/statement.csv?lang=${lang}`, { headers: { Authorization: `Bearer ${ownerToken}` } })).text();
    const head = csv.split(/\r?\n/).find((l) => l.includes(lang === 'ar' ? 'الرصيد' : 'Balance'));
    assert.ok(head.includes(dr) && head.includes(cr), `${lang}: ${head}`);
    assert.doesNotMatch(csv, bad, `${lang}: Excel`);
  }
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('3. a Finance member over the limit (Arabic, 1366): the withdrawal and the payment waiting for Management show greyed, in no balance, until approved', async () => {
  await asOwner('/api/admin/finance/settings', 'PUT', { payLimit: 2000 });
  const { ctx, page } = await signIn('finance');
  await goTab(page, 'cash');
  await page.waitForSelector('#tab-cash [data-fin-screen="cash"]');
  const cashCard = '#tab-cash [data-fin-place="cash"] .fin-place-pick b';
  const total = '#tab-cash [data-fin-cash-total] b';
  const cashBefore = await page.textContent(cashCard);
  const totalBefore = await page.textContent(total);

  // A withdrawal of 7,000: sent for approval; at once a greyed row, the balance as it was.
  await page.click('#tab-cash [data-fin="depwd"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.selectOption(dlg('kind'), 'withdraw:drawings:sherif');
  await page.selectOption(dlg('placeId'), 'cash');
  await page.fill(dlg('amount'), '7000');
  await page.fill(dlg('note'), 'سحب للبيت');
  await page.waitForSelector('dialog.fin-dlg [data-fin-wait]');
  const [held] = await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/admin/cash/moves') && r.request().method() === 'POST'), page.click('dialog.fin-dlg [data-ok]')]);
  assert.strictEqual(held.status(), 202);
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  const row = '#tab-cash [data-fin-pends] .fin-pend[data-pend-kind="withdraw"]';
  await page.waitForSelector(row);
  const text = clean(await page.textContent(row));
  for (const w of ['الإدارة سحبت فلوس', 'سحب للبيت', 'مستني موافقة الإدارة', 'اتبعت من', 'Sara', 'الخزنة (كاش)']) assert.ok(text.includes(w), `${w} in ${text}`);
  const amt = clean(await page.textContent(`${row} [data-fin-pendamt]`));
  assert.ok(amt.startsWith('−') && amt.includes(await money(page, 7000)), amt);
  assert.strictEqual(await page.$eval(row, (e) => e.tagName), 'DIV', 'a row, not a button');
  assert.strictEqual(await page.$(`${row}[data-fin], ${row} button`), null, 'nothing opens from it');
  assert.strictEqual(await page.textContent(cashCard), cashBefore, 'not in the place\'s balance');
  assert.strictEqual(await page.textContent(total), totalBefore, 'not in the total');
  assert.strictEqual(await page.locator('#tab-cash .fin-move[data-kind="withdraw"]').count(), 0);
  await shot(page, '3-cash-pending.desk.ar');
  // On «خارج» and the cash box's own view; not on «داخل» or the bank's.
  for (const [chip, shown] of [['out', true], ['in', false], ['bank', false], ['cash', true], ['all', true]]) {
    await page.click(`#tab-cash .na-chip[data-fin-cchip="${chip}"]`);
    await page.waitForFunction(([c, s]) => document.querySelector(`#tab-cash .na-chip[data-fin-cchip="${c}"]`).getAttribute('aria-pressed') === 'true'
      && Boolean(document.querySelector('#tab-cash .fin-pend[data-pend-kind="withdraw"]')) === s, [chip, shown]);
  }

  // A payment of 3,000 to the supplier from the cash box: greyed on the account; the balance and the statement as they were.
  await openAccount(page, ids.sup);
  const bal = await page.textContent('#tab-parties [data-fin-tile="balance"] b');
  const paid = await page.locator('#tab-parties .fin-statement tbody tr.fin-payment').count();
  await page.click('#tab-parties .fin-actions [data-fin="pay"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.fill(dlg('amount'), '3000');
  await page.waitForSelector('dialog.fin-dlg [data-fin-wait]');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  const prow = '#tab-parties [data-fin-pends] .fin-pend[data-pend-kind="payment"]';
  await page.waitForSelector(prow);
  const ptext = clean(await page.textContent(prow));
  assert.ok(ptext.includes('دفعة، الخزنة (كاش)') && ptext.includes('مستني موافقة الإدارة') && ptext.includes(await money(page, 3000)), ptext);
  assert.strictEqual(await page.textContent('#tab-parties [data-fin-tile="balance"] b'), bal, 'not in the balance');
  assert.strictEqual(await page.locator('#tab-parties .fin-statement tbody tr.fin-payment').count(), paid, 'not in the statement');
  assert.strictEqual(await page.$('#tab-parties .fin-statement .fin-pend'), null);
  await shot(page, '3-account-pending.desk.ar');
  // …and on the cash book, as the supplier's payment.
  await goTab(page, 'cash');
  await page.waitForSelector('#tab-cash .fin-pend[data-pend-kind="supplier"]');
  assert.ok(clean(await page.textContent('#tab-cash .fin-pend[data-pend-kind="supplier"]')).includes(`دفعة لـ ${SUP}`));

  // Management approves the withdrawal: an ordinary row then, in the balance; the payment still waits.
  const list = (await asOwner('/api/admin/approvals')).approvals;
  const wd = list.find((a) => a.status === 'pending' && a.action === 'POST /api/admin/cash/moves');
  assert.ok(wd, 'the withdrawal waits');
  await asOwner(`/api/admin/approvals/${wd.id}/approve`, 'POST', {});
  await goTab(page, 'parties');
  await goTab(page, 'cash');
  await page.waitForSelector('#tab-cash .fin-move[data-kind="withdraw"]');
  assert.strictEqual(await page.$('#tab-cash .fin-pend[data-pend-kind="withdraw"]'), null);
  assert.ok(await page.$('#tab-cash .fin-pend[data-pend-kind="supplier"]'));
  assert.notStrictEqual(await page.textContent(cashCard), cashBefore, 'in the balance now');
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('5. wording (Arabic, 1366, Management): the places never counted said once; «أول جرد للخزنة (كاش)» by the money found; the kinds; «ⓘ حدود الموافقة»', async () => {
  const { ctx, page } = await signIn('owner');
  await goTab(page, 'cash');
  await page.waitForSelector('#tab-cash [data-fin-screen="cash"]');
  // Once above the cards, each card only «لسه ما اتجردتش».
  const line = clean(await page.textContent('#tab-cash [data-fin-uncounted-line]'));
  assert.match(line, /لسه ما اتجردوش/);
  assert.ok(line.includes('الخزنة (كاش)') && line.includes('وإنستاباي'), line);
  const cards = await page.$$eval('#tab-cash [data-fin-uncounted]', (x) => x.map((e) => e.textContent.trim()));
  assert.ok(cards.length >= 2);
  assert.ok(cards.every((x) => x === 'لسه ما اتجردتش'), cards.join(' | '));
  assert.ok(await page.evaluate(() => {
    const l = document.querySelector('#tab-cash [data-fin-uncounted-line]');
    return Boolean(l.compareDocumentPosition(document.querySelector('#tab-cash .fin-places')) & Node.DOCUMENT_POSITION_FOLLOWING);
  }), 'above the cards');
  await shot(page, '5-cash-uncounted.desk.ar');

  // The first count: «أول جرد للخزنة (كاش)…», right under «الفلوس اللي لقيناها».
  await page.click('#tab-cash [data-fin-place="cash"] [data-fin="count"]');
  await page.waitForSelector('dialog.fin-dlg[open] [data-fin-ctsay] [data-fin-first]');
  const first = clean(await page.textContent('dialog.fin-dlg [data-fin-first]'));
  assert.ok(first.startsWith('أول جرد للخزنة (كاش)'), first);
  assert.doesNotMatch(first, /لـ الخزنة/);
  assert.ok(await page.evaluate(() => {
    const say = document.querySelector('dialog.fin-dlg [data-fin-ctsay]');
    const found = document.querySelector('dialog.fin-dlg [name="counted"]');
    const date = document.querySelector('dialog.fin-dlg [name="date"]');
    return Boolean(found.compareDocumentPosition(say) & Node.DOCUMENT_POSITION_FOLLOWING) && Boolean(say.compareDocumentPosition(date) & Node.DOCUMENT_POSITION_FOLLOWING);
  }), 'between the money found and the date');
  await page.click('dialog.fin-dlg [data-close]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });

  // The deposit / withdrawal kinds told apart.
  await page.click('#tab-cash [data-fin="depwd"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  const kinds = await page.$$eval(`${dlg('kind')} option`, (x) => x.map((o) => o.textContent.trim()));
  assert.ok(kinds.includes('دخل مش من طلب') && kinds.includes('فلوس داخلة تانية'), kinds.join(' | '));
  assert.ok(!kinds.includes('دخل تاني') && !kinds.includes('إيداع تاني'));
  await page.click('dialog.fin-dlg [data-close]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });

  // The limit's sentence behind «ⓘ حدود الموافقة»: closed, opened and closed again from the keyboard.
  const btn = '#tab-cash [data-fin-limtoggle]';
  const sentence = '#tab-cash [data-fin-limtext]';
  assert.match(clean(await page.textContent(btn)), /ⓘ ?حدود الموافقة/);
  assert.strictEqual(await page.getAttribute(btn, 'aria-expanded'), 'false');
  assert.strictEqual(await page.isVisible(sentence), false);
  assert.strictEqual(await page.isVisible('#tab-cash [data-fin="limit"]'), true, 'Management\'s «غيّر الحد» beside it');
  await page.focus(btn);
  await page.keyboard.press('Enter');
  assert.strictEqual(await page.getAttribute(btn, 'aria-expanded'), 'true');
  assert.strictEqual(await page.isVisible(sentence), true);
  assert.match(await page.textContent(sentence), /موافقة الإدارة/);
  await page.keyboard.press('Space');
  assert.strictEqual(await page.getAttribute(btn, 'aria-expanded'), 'false');
  assert.strictEqual(await page.isVisible(sentence), false);
  // Not under the suppliers' list either.
  await goTab(page, 'parties');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  assert.strictEqual(await page.isVisible('#tab-parties [data-fin-limtoggle]'), true);
  assert.strictEqual(await page.isVisible('#tab-parties [data-fin-limtext]'), false);
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('phones (360 px, Arabic, Finance): the suggestions, the waiting rows and the limit fit; 44 px to tap; nothing sideways', async () => {
  const { ctx, page } = await signIn('finance', { width: 360 });
  // The bill: the suggestions under «الصنف».
  await goTab(page, 'parties');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  await page.click('#tab-parties .fin-toolbar [data-fin="bill-new"]');
  await page.waitForSelector('[data-fin-bill]');
  await page.selectOption('[data-b="partyId"]', ids.sup);
  await page.fill('[data-l="text"][data-i="0"]', 'مج سادة');
  await page.waitForSelector('[data-fin-sug="0"]:not([hidden]) [role="option"]');
  const heights = await page.$$eval('[data-fin-sug="0"] [role="option"]', (x) => x.map((e) => e.getBoundingClientRect().height));
  assert.ok(heights.every((h) => h >= 44), heights.join());
  assert.ok(await noSideScroll(page), 'the bill with its suggestions: nothing sideways');
  assert.ok(clean(await page.textContent('[data-fin-rest]')).startsWith('والباقي'));
  await shot(page, '1-bill-suggest.m360.ar', false);
  await page.tap('[data-fin-sug="0"] [role="option"] >> nth=0');
  await page.waitForFunction((id) => document.querySelector('select[name="line-0-mat"]').value === id, ids.mug);
  await page.click('[data-fin="bill-cancel"]');

  // The supplier's account: the payment still waiting.
  await openAccount(page, ids.sup);
  await page.waitForSelector('#tab-parties .fin-pend[data-pend-kind="payment"]');
  assert.ok(await noSideScroll(page), 'the account with a waiting row: nothing sideways');
  const lim = await page.$eval('#tab-parties [data-fin-limtoggle]', (e) => e.getBoundingClientRect().height);
  assert.ok(lim >= 44, `the limit button: ${lim}px`);
  await shot(page, '3-account-pending.m360.ar');

  // The cash book: the supplier's payment waiting; a first count.
  await goTab(page, 'cash');
  await page.waitForSelector('#tab-cash .fin-pend[data-pend-kind="supplier"]');
  assert.ok(await noSideScroll(page), 'the cash book with a waiting row: nothing sideways');
  await shot(page, '3-cash-pending.m360.ar');
  await page.click('#tab-cash [data-fin-place="cash"] [data-fin="count"]');
  await page.waitForSelector('dialog.fin-dlg[open] [data-fin-ctsay] [data-fin-first]');
  assert.ok(await noSideScroll(page));
  await page.click('dialog.fin-dlg [data-close]');
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
