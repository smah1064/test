'use strict';

// The owner's review of 30 Nov 2026 (issue #90, points 1 to 3), in the browser against a real server with real team
// members:
//  1. «مشاكل العملاء»: «رد على واتساب» is the main button (the site's WhatsApp style, with the logo; first on a computer,
//     the whole row on a phone), «اعملها تاني» and «رجّع فلوس» as they were, and the quiet underlined link «اقفلها من غير
//     إجراء» last. The link asks why in the dashboard's own dialog (four reasons, one needed; a note with «حاجة تانية»);
//     the reason is kept in the report's history.
//  2. Today: only the cards with something; the quiet ones in one dashed line «✓ كل ده تمام دلوقتي (N)» with their
//     names (two lines at most on a phone); a tap shows them and folds them again; a card comes back on its own.
//  3. Today's «مشاكل من العملاء» counts every open report and says how many waited more than a working day; the menu's
//     «مشاكل العملاء» carries the same number.
// Management and Operations; Arabic and English at 1366 px, Arabic at 360 px; never a browser box, a page error or a
// sideways scroll. P90_SHOTS=<dir> saves screenshots there.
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

const MUG = { w: 2590, h: 1049 };
const art = (w, h, rgb = { r: 200, g: 40, b: 40 }) => sharp({ create: { width: w, height: h, channels: 4, background: { ...rgb, alpha: 1 } } }).png().toBuffer();
/** A mug approved at checkout; `delivered`: made, paid and delivered. Its order (with the customer's key). */
async function mugOrder(name, { delivered = true } = {}) {
  const created = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const file of created.files) {
    const body = file.endsWith('-print.png') ? await art(MUG.w, MUG.h) : file.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : await art(60, 52);
    await fetch(`${srv.base}/api/designs/${created.id}/files/${file}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } })).json();
  const proof = await (await fetch(`${srv.base}/api/designs/${d.id}/proof`)).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const r = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas El Akkad St' }, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof.proofHash } } });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const o = await r.json();
  if (delivered) {
    await madeOutside(asOwner, o.items[0].id);
    await asOwner(`/api/admin/orders/${o.id}/payment`, 'PATCH', { status: 'paid' });
    await asOwner(`/api/admin/orders/${o.id}/shipment`, 'PATCH', { courier: 'Bosta', delivered: true });
  }
  return o;
}
/** The customer reports a problem (as their order page does): its id. */
async function report(o, body) {
  const r = await post(`/api/orders/${o.id}/problems`, body, { 'x-order-key': o.key });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return (await r.json()).problemId;
}
const problem = async (pid) => (await asOwner('/api/admin/problems')).problems.find((p) => p.id === pid);
const todayCounts = async () => (await asOwner('/api/admin/today')).counts;
/** Changes an order in the data file, as time passing would (a new file: the app sees it changed and reads it again). */
function editOrder(id, change) {
  const dbFile = path.join(srv.dataDir, 'db.json');
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  const o = (db.orders || []).find((x) => x.id === id);
  assert.ok(o, 'the order is in db.json');
  change(o);
  fs.writeFileSync(`${dbFile}.edit`, JSON.stringify(db));
  fs.renameSync(`${dbFile}.edit`, dbFile);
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
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.mouse.move(2, 2).catch(() => {});
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}
const box = (page, sel) => page.locator(sel).first().boundingBox();
const arNum = (n) => String(n).replace(/\d/g, (d) => String.fromCharCode(0x0660 + Number(d)));

/** Today's "needs you now", as it is on the page. */
const readToday = (page) => page.evaluate(() => {
  const t = document.getElementById('tab-today');
  const shown = (el) => Boolean(el && el.getClientRects().length);
  const line = t.querySelector('.na-allgood');
  const small = line && line.querySelector('small');
  return {
    lines: [...t.querySelectorAll('.na-qline')].map((n) => ({ key: n.dataset.need, button: n.tagName === 'BUTTON', shown: shown(n), count: n.querySelector('.na-tag').textContent })),
    live: [...t.querySelectorAll('.na-needs:not(.na-quiet) .na-need')].map((n) => ({ key: n.dataset.need, button: n.tagName === 'BUTTON', zero: n.classList.contains('zero'), shown: shown(n) })),
    quiet: [...t.querySelectorAll('.na-quiet .na-need')].map((n) => ({ key: n.dataset.need, title: n.querySelector('b').textContent, zero: n.classList.contains('zero'), button: n.tagName === 'BUTTON', shown: shown(n), h: n.getBoundingClientRect().height, border: getComputedStyle(n).borderTopStyle })),
    line: line ? {
      tag: line.tagName, expanded: line.getAttribute('aria-expanded'), controls: line.getAttribute('aria-controls'), title: line.querySelector('b').textContent, names: small.textContent,
      namesShown: shown(small), namesH: small.getBoundingClientRect().height, lineH: parseFloat(getComputedStyle(small).lineHeight), namesFull: small.scrollHeight,
      border: getComputedStyle(line).borderTopStyle, h: line.getBoundingClientRect().height, w: line.getBoundingClientRect().width, gridW: (t.querySelector('.na-needs') || line.parentElement).getBoundingClientRect().width,
      ok: line.querySelector('.ok').textContent, after: line.previousElementSibling && line.previousElementSibling.className,
    } : null,
  };
});
/** The report's buttons as they are on the page, in the order they are in it. */
const readActions = (page, host) => page.evaluate((sel) => {
  const bar = document.querySelector(`${sel} .prb-actions`);
  return [...bar.children].map((el) => {
    const b = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const before = getComputedStyle(el, '::before');
    return {
      what: el.hasAttribute('data-prb-wa') ? 'wa' : el.dataset.prb || el.className, tag: el.tagName, cls: el.className, text: el.textContent.trim(),
      x: b.left, y: b.top, w: b.width, h: b.height, bg: cs.backgroundColor, color: cs.color, underline: cs.textDecorationLine, border: cs.borderTopWidth,
      logo: before.content !== 'none' && parseFloat(before.width) > 10 && /wa|svg|url/.test(before.maskImage || before.webkitMaskImage || ''),
      barW: bar.getBoundingClientRect().width, pad: parseFloat(getComputedStyle(bar).paddingLeft) + parseFloat(getComputedStyle(bar).paddingRight),
    };
  });
}, host);
/** The close dialog as it is on the page. */
const readDialog = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog#prb-ask[open]');
  if (!d) return null;
  const r = (el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, right: b.right, bottom: b.bottom }; };
  const noteField = d.querySelector('textarea[name="note"]').closest('label');
  return {
    cls: d.className, title: d.querySelector('h3').textContent, line: d.querySelector('h3 + p').textContent, legend: d.querySelector('.prb-reasons legend').textContent,
    reasons: [...d.querySelectorAll('.prb-reason')].map((l) => ({ value: l.querySelector('input').value, text: l.textContent.trim(), checked: l.querySelector('input').checked, on: l.classList.contains('on'), ...r(l) })),
    selectShown: d.querySelector('select[name="reason"]').getClientRects().length > 0, selectValue: d.querySelector('select[name="reason"]').value,
    noteLabel: noteField.querySelector('span').textContent, note: d.querySelector('textarea[name="note"]').value,
    buttons: [...d.querySelectorAll('.ask-form-btns .btn')].map((b) => ({ text: b.textContent.trim(), cls: b.className, ...r(b) })),
    msg: d.querySelector('.ask-form-msg').hidden ? '' : d.querySelector('.ask-form-msg').textContent,
    box: r(d), vw: innerWidth, vh: innerHeight, focus: document.activeElement && document.activeElement.name,
  };
});

const S = { a: null, b: null, c: null, fresh: null, old: null, looking: null, whole: null, third: null, fourth: null, fifth: null };
test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  // Three delivered orders with a report each, and a new order nobody started on (Today's «طلبات جديدة»).
  S.a = await mugOrder('Mona Ali منى');
  S.b = await mugOrder('Hany Samir هاني');
  S.c = await mugOrder('Dina Fouad دينا');
  S.fresh = await mugOrder('Salma Tarek سلمى', { delivered: false });
  // An old one nobody answered (five days: more than a working day whatever today is), opened once («بنراجعها»).
  S.old = await report(S.a, { itemId: S.a.items[0].id, kind: 'damaged', note: 'المج وصل فيه شرخ جنب الإيد' });
  await asOwner(`/api/admin/orders/${S.a.id}/problems/${S.old}`, 'PATCH', { status: 'looking' });
  const then = new Date(Date.now() - 5 * 864e5).toISOString();
  editOrder(S.a.id, (o) => { o.problems[0].at = then; o.problems[0].history[0].at = then; });
  // A new one, just sent.
  S.looking = await report(S.b, { itemId: S.b.items[0].id, kind: 'print', note: 'الألوان باهتة' });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('Management (Arabic, computer): Today shows the queues with something (one line each, #289) and one line for the quiet ones; the queue and the menu count every open report; closing a report asks why', { timeout: 180000 }, async () => {
  const counts = await todayCounts();
  assert.deepStrictEqual([counts.problemsOpen, counts.problemsNew, counts.problemsLate], [2, 1, 1], 'one new, one being looked at and five days old');
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 1366 });

  // ---- Today: only the cards with something; the quiet ones in one line ----
  let t = await readToday(page);
  // (Management's «اليوم», #289: his decisions are cards; the team's queues are one line each, buttons.)
  assert.ok(t.live.every((n) => (n.button ? !n.zero : n.zero) && n.shown && (!n.key || ['approvals', 'returnsWaiting'].includes(n.key))), `only his decisions are cards: ${JSON.stringify(t.live)}`);
  assert.ok(t.lines.length >= 2 && t.lines.every((n) => n.button && n.shown), `the queues with something are lines: ${JSON.stringify(t.lines)}`);
  assert.ok(t.lines.some((n) => n.key === 'fresh') && t.lines.some((n) => n.key === 'problemsOpen'));
  assert.ok(t.quiet.length >= 4 && t.quiet.every((n) => n.zero && !n.button && !n.shown), `the quiet ones are folded: ${JSON.stringify(t.quiet)}`);
  assert.ok(t.quiet.some((n) => n.key === 'ready'), 'nothing ready to ship yet');
  assert.strictEqual(t.line.tag, 'BUTTON');
  assert.deepStrictEqual([t.line.expanded, t.line.controls, t.line.ok, t.line.border], ['false', 'na-quiet', '✓', 'dashed']);
  assert.strictEqual(t.line.title, `كل ده تمام دلوقتي (${arNum(t.quiet.length)})`);
  assert.strictEqual(t.line.names, t.quiet.map((n) => n.title).join(' · '), 'their names, in the cards\' order');
  assert.match(t.line.names, /طلبات جاهزة للشحن/);
  assert.ok(t.line.h >= 44 && Math.abs(t.line.w - t.line.gridW) < 2, `one line as wide as the cards: ${JSON.stringify(t.line)}`);
  assert.match(t.line.after, /na-needs/, 'under the cards');
  // The line: every open report (one is only being looked at), its count red.
  const card = page.locator('#tab-today [data-need="problemsOpen"]');
  assert.strictEqual((await card.locator('.na-tag.red').textContent()).trim(), '٢');
  assert.strictEqual(await card.locator('b').textContent(), 'مشاكل من العملاء');
  assert.strictEqual(await card.getAttribute('aria-label'), 'مشاكل من العملاء، ٢');
  // The menu's «مشاكل العملاء»: the same number.
  await page.waitForSelector('#na-nav [data-tab="problems"] #prb-count:not([hidden])');
  assert.strictEqual((await page.textContent('#na-nav [data-tab="problems"] .na-badge')).trim(), '٢');
  const badge = await page.evaluate(() => { const b = document.getElementById('prb-count'); const cs = getComputedStyle(b); const rv = getComputedStyle(document.getElementById('rv-count')); return { bg: cs.backgroundColor, same: cs.backgroundColor === rv.backgroundColor && cs.borderRadius === rv.borderRadius && cs.fontSize === rv.fontSize }; });
  assert.ok(badge.same, 'the same badge as «المراجعة»');
  await fits(page, '#tab-today');
  await shot(page, 'today-owner-ar-1366-folded');

  // A tap shows the quiet cards (as the zero cards were) and folds them again.
  await page.click('#tab-today .na-allgood');
  t = await readToday(page);
  assert.strictEqual(t.line.expanded, 'true');
  assert.ok(t.quiet.every((n) => n.shown && n.border === 'dashed'), JSON.stringify(t.quiet));
  assert.strictEqual(await page.locator('#tab-today .na-quiet .na-need.zero small').first().textContent(), 'مفيش حاجة دلوقتي');
  assert.strictEqual(await page.evaluate(() => document.activeElement.classList.contains('na-allgood')), true, 'the keyboard stays on the line');
  await shot(page, 'today-owner-ar-1366-open');
  // A quiet card gets something (an order is ready to ship): it comes back among the others on its own, and the line
  // stays open as it was.
  await madeOutside(asOwner, S.fresh.items[0].id);
  await goTab(page, 'orders');
  await goTab(page, 'today');
  await page.waitForSelector('#tab-today button.na-qline[data-need="ready"]');
  const t2 = await readToday(page);
  assert.ok(t2.lines.some((n) => n.key === 'ready' && n.button && n.shown));
  assert.ok(!t2.quiet.some((n) => n.key === 'ready') && !/طلبات جاهزة للشحن/.test(t2.line.names));
  // (And the other way: nothing is waiting to be sent to a printer any more, so that card went quiet: #240.)
  assert.ok(t.lines.some((n) => n.key === 'toMake') && t2.quiet.some((n) => n.key === 'toMake') && /مستني يتبعت/.test(t2.line.names));
  assert.strictEqual(t2.line.names, t2.quiet.map((n) => n.title).join(' · '));
  assert.strictEqual(t2.line.title, `كل ده تمام دلوقتي (${arNum(t2.quiet.length)})`);
  assert.strictEqual(t2.line.expanded, 'true', 'still open');
  await page.click('#tab-today .na-allgood');
  t = await readToday(page);
  assert.ok(t.line.expanded === 'false' && t.quiet.every((n) => !n.shown) && t.line.namesShown, 'folded again');
  await page.keyboard.press('Enter');
  assert.strictEqual((await readToday(page)).line.expanded, 'true', 'the keyboard opens it too');
  await page.keyboard.press('Enter');

  // ---- The report: WhatsApp first, the main button; the quiet close link last ----
  await card.click();
  await page.waitForSelector(`#tab-problems:not([hidden]) [data-prb-open="${S.old}"]`);
  assert.strictEqual((await page.textContent('#tab-problems [data-prb-chip="open"] small')).trim(), '٢', 'the chip counts the same');
  await page.click(`#tab-problems [data-prb-open="${S.old}"]`);
  await page.waitForSelector('#tab-problems [data-prb-side] .prb-actions [data-prb="none"]');
  const acts = await readActions(page, '#tab-problems [data-prb-side]');
  assert.deepStrictEqual(acts.map((a) => a.what), ['wa', 'remake', 'refund', 'none']);
  assert.deepStrictEqual(acts.map((a) => a.text), ['رد على واتساب', 'اعملها تاني', 'رجّع فلوس', 'اقفلها من غير إجراء']);
  // (Arabic: the first is on the right. The three buttons on one row; the link after them, on it or under it.)
  const [wa, remake, refund, close] = acts;
  const mid = (a) => a.y + a.h / 2;
  assert.ok(wa.x > remake.x && remake.x > refund.x, `in order from the right: ${JSON.stringify(acts.map((a) => Math.round(a.x)))}`);
  assert.ok(Math.abs(mid(remake) - mid(wa)) < 3 && Math.abs(mid(refund) - mid(wa)) < 3, 'the buttons on one row');
  assert.ok(Math.abs(mid(close) - mid(wa)) < 3 ? close.x < refund.x : close.y >= wa.y + wa.h, `the link last: ${JSON.stringify(acts.map((a) => [Math.round(a.x), Math.round(a.y)]))}`);
  assert.match(wa.cls, /\bbtn btn-whatsapp\b/);
  assert.deepStrictEqual([wa.tag, wa.bg, wa.color, wa.logo], ['A', 'rgb(37, 211, 102)', 'rgb(5, 46, 22)', true], 'the site\'s WhatsApp button, with its logo (dark words on the green, #366)');
  for (const b of [remake, refund]) assert.deepStrictEqual([b.tag, b.cls, b.bg], ['BUTTON', 'btn', 'rgb(255, 255, 255)'], `${b.what} as it was`);
  assert.ok(wa.w > remake.w && wa.w > refund.w, 'the main one is the widest');
  assert.deepStrictEqual([close.tag, close.underline, close.bg, close.border], ['BUTTON', 'underline', 'rgba(0, 0, 0, 0)', '0px'], 'a quiet underlined link');
  assert.notStrictEqual(close.color, 'rgb(202, 61, 26)', 'not the accent');
  for (const a of acts) assert.ok(a.h >= 44, `${a.what}: ${a.h} px tall`);
  assert.strictEqual(await page.locator('#tab-problems .prb-actions .btn-primary').count(), 0, 'no red button');
  assert.match(await page.getAttribute('#tab-problems [data-prb-wa]', 'href'), /^https:\/\/wa\.me\/201012345678\?text=/);
  await shot(page, 'actions-owner-ar-1366');

  // ---- «اقفلها من غير إجراء» asks why, in the dashboard's own dialog ----
  await page.click('#tab-problems [data-prb="none"]');
  await page.waitForSelector('dialog#prb-ask[open]');
  let d = await readDialog(page);
  assert.match(d.cls, /\bask-form\b/, 'the dashboard\'s own dialog');
  assert.strictEqual(d.title, 'تقفل المشكلة من غير ما نعمل حاجة؟');
  assert.strictEqual(d.line, 'مش هنعملها تاني ومش هنرجّع فلوس. العميل هيشوف إنها اتقفلت، والسبب بيتسجل في سجل المشكلة.');
  assert.strictEqual(d.legend, 'ليه؟');
  assert.deepStrictEqual(d.reasons.map((r) => [r.value, r.text]), [['whatsapp', 'اتحلت على واتساب'], ['customerOk', 'العميل قال خلاص'], ['notOurs', 'مش من الطباعة ولا من عندنا'], ['other', 'حاجة تانية']]);
  assert.ok(d.reasons.every((r) => !r.checked && !r.on && r.h >= 44), 'none chosen yet; each at least 44 px');
  assert.strictEqual(d.selectShown, false, 'the reasons are the four choices');
  assert.strictEqual(d.noteLabel, 'ملاحظة (لازم لو اخترت «حاجة تانية»)');
  assert.deepStrictEqual(d.buttons.map((b) => b.text), ['اقفلها', 'إلغاء']);
  assert.match(d.buttons[0].cls, /btn-primary/);
  assert.ok(d.buttons.every((b) => b.h >= 44));
  assert.strictEqual(d.focus, 'prb-why', 'the keyboard starts on the reasons');
  await shot(page, 'dialog-owner-ar-1366-empty');
  // No reason: nothing is closed, and it says what is missing.
  await page.click('dialog#prb-ask [value="ok"]');
  d = await readDialog(page);
  assert.strictEqual(d.msg, 'اختار السبب الأول.');
  assert.strictEqual((await problem(S.old)).status, 'looking');
  // «حاجة تانية» with no note: not yet.
  await page.click('dialog#prb-ask .prb-reason:has(input[value="other"])');
  d = await readDialog(page);
  assert.deepStrictEqual([d.msg, d.selectValue, d.reasons.filter((r) => r.on).map((r) => r.value)], ['', 'other', ['other']]);
  await page.click('dialog#prb-ask [value="ok"]');
  assert.strictEqual((await readDialog(page)).msg, 'اكتب ملاحظة لو اخترت «حاجة تانية».');
  assert.strictEqual((await problem(S.old)).status, 'looking');
  // «إلغاء» closes the dialog and nothing else; so does Esc (the report stays open beside the list).
  await page.click('dialog#prb-ask [data-ask-close]');
  await page.waitForSelector('dialog#prb-ask', { state: 'detached' });
  await page.click('#tab-problems [data-prb="none"]');
  await page.waitForSelector('dialog#prb-ask[open]');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog#prb-ask', { state: 'detached' });
  assert.strictEqual((await problem(S.old)).status, 'looking');
  assert.ok(await page.isVisible('#tab-problems [data-prb-side] #prb-h'));
  // With the note: closed; the reason and the note are in the report's history and on the page.
  await page.click('#tab-problems [data-prb="none"]');
  await page.waitForSelector('dialog#prb-ask[open]');
  await page.click('dialog#prb-ask .prb-reason:has(input[value="other"])');
  await page.fill('dialog#prb-ask textarea[name="note"]', 'كلمته وقال الشرخ صغير ومش فارق معاه');
  await shot(page, 'dialog-owner-ar-1366-filled');
  await page.click('dialog#prb-ask [value="ok"]');
  await waitToast(page, /اتقفلت من غير إجراء/);
  const closed = await problem(S.old);
  const last = closed.history[closed.history.length - 1];
  assert.deepStrictEqual([closed.status, closed.resolution, last.reason, last.note, last.by], ['solved', 'none', 'other', 'كلمته وقال الشرخ صغير ومش فارق معاه', 'Sherif شريف']);
  const steps = await page.textContent('#tab-problems [data-prb-side] [data-prb-steps]');
  assert.match(steps, /اتقفلت من غير إجراء: حاجة تانية، Sherif شريف[\s\S]*كلمته وقال الشرخ صغير ومش فارق معاه/);
  assert.strictEqual(await page.locator('#tab-problems [data-prb-side] .prb-actions [data-prb]').count(), 0, 'closed: only WhatsApp is left');
  // The activity log says why.
  const log = JSON.stringify(await asOwner('/api/admin/activity'));
  assert.ok(log.includes('اتقفلت من غير إجراء: حاجة تانية (كلمته وقال الشرخ صغير ومش فارق معاه)'));
  // The badge and Today's card follow: one open report left, a new one (not late).
  assert.strictEqual((await page.textContent('#tab-problems [data-prb-chip="open"] small')).trim(), '١');
  assert.strictEqual((await page.textContent('#prb-count')).trim(), '١');
  await goTab(page, 'today');
  await page.waitForFunction(() => { const c = document.querySelector('#tab-today [data-need="problemsOpen"] .na-tag'); return c && c.textContent.trim() === '١'; });
  assert.strictEqual((await page.textContent('#prb-count')).trim(), '١');
  await fits(page, '#dash');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Management (English, computer): the same in English, from the left; a reason alone closes it; the last report closed takes the card and the badge away', { timeout: 180000 }, async () => {
  const { ctx, page } = await signIn('owner', { lang: 'en', width: 1366 });
  const t = await readToday(page);
  assert.strictEqual(t.line.title, `All clear right now (${t.quiet.length})`);
  assert.strictEqual(t.line.names, t.quiet.map((n) => n.title).join(' · '));
  assert.ok(t.quiet.every((n) => !n.shown) && t.live.every((n) => (n.button || n.zero) && n.shown) && t.lines.every((n) => n.button && n.shown));
  // (The new report opened once: it is only being looked at, and still on Today and in the badge.)
  await asOwner(`/api/admin/orders/${S.b.id}/problems/${S.looking}`, 'PATCH', { status: 'looking' });
  // A second one, old and unanswered: "2, 1 waiting over a day".
  S.third = await report(S.c, { itemId: S.c.items[0].id, kind: 'wrong', note: 'Size L arrived, I ordered M' });
  const then = new Date(Date.now() - 6 * 864e5).toISOString();
  editOrder(S.c.id, (o) => { o.problems[0].at = then; o.problems[0].history[0].at = then; });
  await goTab(page, 'orders');
  await goTab(page, 'today');
  const card = page.locator('#tab-today [data-need="problemsOpen"]');
  await page.waitForFunction(() => { const c = document.querySelector('#tab-today [data-need="problemsOpen"] .na-tag'); return c && c.textContent.trim() === '2'; });
  assert.strictEqual(await card.locator('b').textContent(), 'Customer problems');
  // (Management's «اليوم»: one line, its count red, no hint line: #289.)
  assert.strictEqual(await card.getAttribute('aria-label'), 'Customer problems, 2');
  assert.strictEqual(await card.locator('.na-tag.red').count(), 1);
  assert.strictEqual((await page.textContent('#prb-count')).trim(), '2');
  await shot(page, 'today-owner-en-1366');

  await goTab(page, 'problems');
  await page.click(`#tab-problems [data-prb-open="${S.looking}"]`);
  await page.waitForSelector('#tab-problems [data-prb-side] .prb-actions [data-prb="none"]');
  const acts = await readActions(page, '#tab-problems [data-prb-side]');
  assert.deepStrictEqual(acts.map((a) => [a.what, a.text]), [['wa', 'Reply on WhatsApp'], ['remake', 'Make it again'], ['refund', 'Refund'], ['none', 'Close without action']]);
  const mid = (a) => a.y + a.h / 2;
  assert.ok(acts[0].x < acts[1].x && acts[1].x < acts[2].x, `in order from the left: ${JSON.stringify(acts.map((a) => Math.round(a.x)))}`);
  assert.ok(Math.abs(mid(acts[1]) - mid(acts[0])) < 3 && Math.abs(mid(acts[2]) - mid(acts[0])) < 3, 'the buttons on one row');
  assert.ok(Math.abs(mid(acts[3]) - mid(acts[0])) < 3 ? acts[3].x > acts[2].x : acts[3].y >= acts[0].y + acts[0].h, 'the link last');
  assert.ok(acts.every((a) => a.h >= 44));
  assert.deepStrictEqual([acts[0].bg, acts[0].logo, acts[3].underline], ['rgb(37, 211, 102)', true, 'underline']);
  await shot(page, 'actions-owner-en-1366');
  await page.click('#tab-problems [data-prb="none"]');
  await page.waitForSelector('dialog#prb-ask[open]');
  const d = await readDialog(page);
  assert.strictEqual(d.title, 'Close this problem without action?');
  assert.strictEqual(d.line, 'Nothing is remade or refunded. The customer sees it as closed, and the reason is kept in its history.');
  assert.strictEqual(d.legend, 'Why?');
  assert.deepStrictEqual(d.reasons.map((r) => r.text), ['Sorted out on WhatsApp', 'The customer said it is fine', 'Not a printing or shop fault', 'Something else']);
  assert.strictEqual(d.noteLabel, 'Note (needed for "Something else")');
  assert.deepStrictEqual(d.buttons.map((b) => b.text), ['Close it', 'Cancel']);
  await page.click('dialog#prb-ask [value="ok"]');
  assert.strictEqual((await readDialog(page)).msg, 'Choose why first.');
  // (The keyboard: the arrows choose a reason.)
  await page.focus('dialog#prb-ask input[value="whatsapp"]');
  await page.keyboard.press('Space');
  assert.deepStrictEqual((await readDialog(page)).reasons.filter((r) => r.on).map((r) => r.value), ['whatsapp']);
  await shot(page, 'dialog-owner-en-1366');
  await page.click('dialog#prb-ask [value="ok"]');
  await waitToast(page, /Closed without action/);
  const p = await problem(S.looking);
  assert.deepStrictEqual([p.status, p.resolution, p.history[p.history.length - 1].reason, p.history[p.history.length - 1].note || ''], ['solved', 'none', 'whatsapp', '']);
  assert.match(await page.textContent('#tab-problems [data-prb-side] [data-prb-steps]'), /Closed without action: Sorted out on WhatsApp · Sherif شريف/);
  assert.strictEqual((await page.textContent('#prb-count')).trim(), '1');
  // The last open one closed: no badge, and no card on Today (it is not one of the quiet cards either).
  await page.click('#tab-problems [data-prb-chip="open"]');
  await page.click(`#tab-problems [data-prb-open="${S.third}"]`);
  await page.waitForSelector('#tab-problems [data-prb-side] .prb-actions [data-prb="none"]');
  await page.click('#tab-problems [data-prb="none"]');
  await page.waitForSelector('dialog#prb-ask[open]');
  await page.click('dialog#prb-ask .prb-reason:has(input[value="notOurs"])');
  await page.click('dialog#prb-ask [value="ok"]');
  await waitToast(page, /Closed without action/);
  await page.waitForSelector('#prb-count', { state: 'hidden' });
  await goTab(page, 'today');
  await page.waitForSelector('#tab-today .na-need');
  await page.waitForFunction(() => !document.querySelector('#tab-today [data-need="problemsOpen"]'));
  assert.doesNotMatch((await readToday(page)).line.names, /Customer problems/);
  await fits(page, '#dash');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Operations (Arabic, phone): the quiet cards in one line of two lines at most; WhatsApp across the panel, no refund, the close link under; the dialog fits; the badge in «المزيد»', { timeout: 180000 }, async () => {
  S.whole = await report(S.a, { kind: 'missing', note: 'كيس الهدية مش موجود' });
  S.fourth = await report(S.b, { itemId: S.b.items[0].id, kind: 'damaged', note: 'الإيد مكسورة' });
  const { ctx, page } = await signIn('operations', { lang: 'ar', width: 360 });
  // ---- Today ----
  let t = await readToday(page);
  assert.ok(t.live.length >= 1 && t.live.every((n) => n.button && n.shown));
  assert.ok(t.quiet.length >= 3 && t.quiet.every((n) => n.zero && !n.shown), JSON.stringify(t.quiet));
  assert.strictEqual(t.line.title, `كل ده تمام دلوقتي (${arNum(t.quiet.length)})`);
  assert.strictEqual(t.line.names, t.quiet.map((n) => n.title).join(' · '));
  assert.match(t.line.names, /رجعت ومستنية الفحص/);
  assert.ok(t.line.h >= 44, `at least 44 px to tap: ${t.line.h}`);
  assert.ok(t.line.w <= 360 - 16 && Math.abs(t.line.w - t.line.gridW) < 2, `as wide as the cards, inside the window: ${t.line.w}`);
  assert.ok(t.line.namesH <= t.line.lineH * 2 + 2, `the names on two lines at most: ${t.line.namesH} of ${t.line.lineH}`);
  const card = page.locator('#tab-today [data-need="problemsOpen"]');
  assert.strictEqual((await card.locator('.n').textContent()).trim(), '٢', 'Operations sees the card too');
  await fits(page, '#tab-today');
  await shot(page, 'today-ops-ar-360-folded');
  await page.tap('#tab-today .na-allgood');
  t = await readToday(page);
  assert.strictEqual(t.line.expanded, 'true');
  assert.ok(t.quiet.every((n) => n.shown && n.h >= 44 && n.border === 'dashed'), JSON.stringify(t.quiet));
  await fits(page, '#tab-today');
  await shot(page, 'today-ops-ar-360-open');
  await page.tap('#tab-today .na-allgood');
  t = await readToday(page);
  assert.ok(t.line.expanded === 'false' && t.quiet.every((n) => !n.shown));
  // (A long list of names is cut to two lines: the line is narrowed here to make it long.)
  const cut = await page.evaluate(() => {
    const s = document.querySelector('#tab-today .na-allgood small');
    s.textContent = Array(12).fill(s.textContent).join(' · ');
    return { h: s.getBoundingClientRect().height, full: s.scrollHeight, line: parseFloat(getComputedStyle(s).lineHeight) };
  });
  assert.ok(cut.full > cut.line * 3 && cut.h <= cut.line * 2 + 2, `cut to two lines: ${JSON.stringify(cut)}`);

  // ---- The badge, in «المزيد» ----
  await page.tap('#na-bottom [data-more]');
  await page.waitForSelector('#na-sheet [data-go="problems"] .na-badge');
  assert.strictEqual((await page.textContent('#na-sheet [data-go="problems"] .na-badge')).trim(), '٢');
  await shot(page, 'more-ops-ar-360');
  await page.tap('#na-sheet [data-go="problems"]');
  await page.waitForSelector(`#tab-problems:not([hidden]) [data-prb-open="${S.fourth}"]`);

  // ---- The report in the panel ----
  await page.tap(`#tab-problems [data-prb-open="${S.fourth}"]`);
  await page.waitForSelector('#prb-panel .prb-actions [data-prb="none"]');
  let acts = await readActions(page, '#prb-panel');
  assert.deepStrictEqual(acts.map((a) => [a.what, a.text]), [['wa', 'رد على واتساب'], ['remake', 'اعملها تاني'], ['none', 'اقفلها من غير إجراء']], 'no refund for Operations');
  const inner = acts[0].barW - acts[0].pad;
  assert.ok(Math.abs(acts[0].w - inner) < 2 && inner >= 320, `WhatsApp across the panel: ${acts[0].w} of ${inner}`);
  assert.deepStrictEqual([acts[0].bg, acts[0].logo], ['rgb(37, 211, 102)', true]);
  assert.ok(Math.abs(acts[1].w - inner) < 2, 'the one button under it takes the row');
  assert.ok(acts[0].y < acts[1].y && acts[1].y < acts[2].y, 'WhatsApp first, the link last');
  assert.ok(Math.abs(acts[2].x + acts[2].w / 2 - 180) < 3 && acts[2].underline === 'underline', 'the link in the middle');
  for (const a of acts) assert.ok(a.h >= 44 && a.x >= 0 && a.x + a.w <= 360, `${a.what}: ${JSON.stringify(a)}`);
  await fits(page, '#prb-panel');
  await shot(page, 'actions-ops-ar-360');

  // ---- The dialog on a phone ----
  await page.tap('#prb-panel [data-prb="none"]');
  await page.waitForSelector('dialog#prb-ask[open]');
  let d = await readDialog(page);
  assert.ok(d.box.x >= 0 && d.box.right <= 360 && d.box.y >= 0 && d.box.bottom <= d.vh, `inside the window: ${JSON.stringify(d.box)}`);
  assert.ok(d.reasons.every((r) => r.h >= 44 && r.x >= d.box.x && r.right <= d.box.right), JSON.stringify(d.reasons));
  assert.ok(d.buttons.every((b) => b.h >= 44 && b.x >= d.box.x && b.right <= d.box.right));
  assert.strictEqual(d.title, 'تقفل المشكلة من غير ما نعمل حاجة؟');
  await fits(page, 'dialog#prb-ask');
  await shot(page, 'dialog-ops-ar-360-empty');
  await page.tap('dialog#prb-ask [value="ok"]');
  assert.strictEqual((await readDialog(page)).msg, 'اختار السبب الأول.');
  await page.tap('dialog#prb-ask .prb-reason:has(input[value="customerOk"])');
  d = await readDialog(page);
  assert.deepStrictEqual(d.reasons.filter((r) => r.checked).map((r) => r.value), ['customerOk']);
  await shot(page, 'dialog-ops-ar-360-chosen');
  await page.tap('dialog#prb-ask [value="ok"]');
  await waitToast(page, /اتقفلت من غير إجراء/);
  const p = await problem(S.fourth);
  const last = p.history[p.history.length - 1];
  assert.deepStrictEqual([p.status, p.resolution, last.reason, last.by], ['solved', 'none', 'customerOk', 'Ahmed أحمد']);
  assert.match(await page.textContent('#prb-panel [data-prb-steps]'), /اتقفلت من غير إجراء: العميل قال خلاص، Ahmed أحمد/);
  // Closed: WhatsApp alone, across the panel.
  acts = await readActions(page, '#prb-panel');
  assert.deepStrictEqual(acts.map((a) => a.what), ['wa']);
  assert.ok(Math.abs(acts[0].w - inner) < 2);
  await page.tap('#prb-panel [data-prb="close"]');
  await page.waitForSelector('#prb-panel', { state: 'detached' });
  // Operations can close, never refund: the server says so too.
  const r = await call(`/api/admin/orders/${S.a.id}/problems/${S.whole}`, 'PATCH', { status: 'solved', resolution: 'refunded' }, (await (await post('/api/admin/login', { username: 'ahmed', password: password('operations') })).json()).token);
  assert.strictEqual(r.status, 403);
  await fits(page, '#dash');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Management (Arabic, phone): WhatsApp across the panel, «اعملها تاني» and «رجّع فلوس» side by side, the link under them; the whole order\'s report has the refund alone', { timeout: 180000 }, async () => {
  S.fifth = await report(S.c, { itemId: S.c.items[0].id, kind: 'print', note: 'الطباعة باهتة' });
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 360 });
  const t = await readToday(page);
  assert.ok(t.line && t.line.h >= 44 && t.line.namesH <= t.line.lineH * 2 + 2 && t.line.w <= 344, JSON.stringify(t.line));
  assert.ok(t.line.namesFull > t.line.namesH + 4, 'Management\'s quiet names are longer than two lines: cut');
  await fits(page, '#tab-today');
  await shot(page, 'today-owner-ar-360-folded');
  await goTab(page, 'problems');
  await page.tap(`#tab-problems [data-prb-open="${S.fifth}"]`);
  await page.waitForSelector('#prb-panel .prb-actions [data-prb="none"]');
  let acts = await readActions(page, '#prb-panel');
  assert.deepStrictEqual(acts.map((a) => a.what), ['wa', 'remake', 'refund', 'none']);
  const inner = acts[0].barW - acts[0].pad;
  assert.ok(Math.abs(acts[0].w - inner) < 2, 'WhatsApp across the panel');
  assert.ok(Math.abs(acts[1].y - acts[2].y) < 2 && acts[1].x > acts[2].x && Math.abs(acts[1].w - acts[2].w) < 2 && acts[1].w < inner / 2, 'the two side by side, the first on the right');
  assert.ok(acts[0].y + acts[0].h <= acts[1].y && acts[1].y + acts[1].h <= acts[3].y, 'three rows');
  assert.ok(Math.abs(acts[3].x + acts[3].w / 2 - 180) < 3);
  for (const a of acts) assert.ok(a.h >= 44 && a.x >= 0 && a.x + a.w <= 360, `${a.what}: ${JSON.stringify(a)}`);
  await fits(page, '#prb-panel');
  await shot(page, 'actions-owner-ar-360');
  await page.tap('#prb-panel [data-prb="none"]');
  await page.waitForSelector('dialog#prb-ask[open]');
  await page.tap('dialog#prb-ask .prb-reason:has(input[value="other"])');
  await page.fill('dialog#prb-ask textarea[name="note"]', 'كلمته وقال الشرخ صغير ومش فارق معاه');
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  const d = await readDialog(page);
  assert.ok(d.box.x >= 0 && d.box.right <= 360 && d.box.bottom <= d.vh, JSON.stringify(d.box));
  await fits(page, 'dialog#prb-ask');
  await shot(page, 'dialog-owner-ar-360-filled');
  await page.tap('dialog#prb-ask [data-ask-close]');
  await page.waitForSelector('dialog#prb-ask', { state: 'detached' });
  assert.notStrictEqual((await problem(S.fifth)).status, 'solved', 'cancelled: still open');
  await page.tap('#prb-panel [data-prb="close"]');
  await page.waitForSelector('#prb-panel', { state: 'detached' });
  // The whole order's report: nothing to make again, so the refund takes the row.
  await page.tap(`#tab-problems [data-prb-open="${S.whole}"]`);
  await page.waitForSelector('#prb-panel .prb-actions [data-prb="none"]');
  acts = await readActions(page, '#prb-panel');
  assert.deepStrictEqual(acts.map((a) => a.what), ['wa', 'refund', 'none']);
  assert.ok(Math.abs(acts[1].w - inner) < 2);
  await fits(page, '#prb-panel');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

// QA #104: a report about the whole order offered «رجّع فلوس» on an order that isn't paid (the rule read the item's
// payment, and a whole-order report has no item); the refund was then refused and the screen said nothing.
test('QA #104 (Management, Arabic, 390 px): no refund on an unpaid order\'s whole-order report; a refund the server refuses is said on the screen', { timeout: 180000 }, async () => {
  // Delivered, then marked not paid (a test order arrives paid; the button sets it back).
  const unpaid = await mugOrder('Nada Adel ندى', { delivered: false });
  await madeOutside(asOwner, unpaid.items[0].id);
  await asOwner(`/api/admin/orders/${unpaid.id}/shipment`, 'PATCH', { courier: 'Bosta', delivered: true });
  await asOwner(`/api/admin/orders/${unpaid.id}/payment`, 'PATCH', { status: 'pending' });
  const noPay = await report(unpaid, { kind: 'missing', note: 'الطلب ناقص' });
  assert.strictEqual((await problem(noPay)).orderPaid, false);
  // A paid one, to try a refund the server refuses (far more than the order).
  const paid = await mugOrder('Ola Emad علا');
  const whole = await report(paid, { kind: 'missing', note: 'الكيس مش موجود' });
  assert.strictEqual((await problem(whole)).orderPaid, true);
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 390 });
  await goTab(page, 'problems');
  await page.tap(`#tab-problems [data-prb-open="${noPay}"]`);
  await page.waitForSelector('#prb-panel .prb-actions [data-prb="none"]');
  assert.deepStrictEqual((await readActions(page, '#prb-panel')).map((a) => a.what), ['wa', 'none'], 'not paid: nothing to give back');
  await page.tap('#prb-panel [data-prb="close"]');
  await page.waitForSelector('#prb-panel', { state: 'detached' });
  await page.tap(`#tab-problems [data-prb-open="${whole}"]`);
  await page.waitForSelector('#prb-panel .prb-actions [data-prb="refund"]');
  await page.tap('#prb-panel [data-prb="refund"]');
  await page.waitForSelector('dialog.ask-form[open] [name="amount"]');
  await page.fill('dialog.ask-form [name="amount"]', '99999');
  await page.tap('dialog.ask-form button[type=submit]');
  // (The amount is said once more; confirmed, the server refuses it.)
  await page.waitForFunction(() => /٩٩[٬,]?٩٩٩/.test((document.querySelector('dialog.ask-form h3') || {}).textContent || ''));
  await page.tap('dialog.ask-form button[type=submit]');
  await page.waitForSelector('dialog.ask-form', { state: 'detached' });
  // Said as a message, and written above the buttons until the next action.
  await page.waitForSelector('#prb-panel [data-prb-failed]');
  const refused = String(await page.textContent('#prb-panel [data-prb-failed]')).replace(/[\u200e\u200f\u2066-\u2069]/g, '');
  assert.match(refused, /^اكتب مبلغ أكبر من صفر ولحد /, refused);
  assert.strictEqual(await page.getAttribute('#prb-panel [data-prb-failed]', 'role'), 'alert');
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('#toast-root .toast')].some((x) => x.textContent.trim())), 'and as a toast');
  await fits(page, '#prb-panel');
  // It goes when the report is closed.
  await page.tap('#prb-panel [data-prb="close"]');
  await page.waitForSelector('#prb-panel', { state: 'detached' });
  await page.tap(`#tab-problems [data-prb-open="${whole}"]`);
  await page.waitForSelector('#prb-panel .prb-actions [data-prb="refund"]');
  assert.strictEqual(await page.locator('#prb-panel [data-prb-failed]').count(), 0);
  assert.notStrictEqual((await problem(whole)).status, 'solved', 'the report stays open');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
