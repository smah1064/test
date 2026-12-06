'use strict';

// «بلّغ الفريق التقني» (#386; Management, 6 Dec 2026, the build file approved) in the browser against a real server, with
// real team members. Operations on a phone (360, Arabic): the icon beside the short search «دوّر», 44 px; «المزيد» has
// the report and «بلاغاتي» under the name line; the form: nothing chosen at first, the send button greyed with the line
// that says what is missing, the WhatsApp line under «أيوه، الشغل واقف», a picture pasted… added, the draft kept when
// closed; sent: «بلاغ ١ وصل ✓». The tech team answers: the count shows on the icon, «المزيد» and «بلاغاتي»; opening
// the report takes it off. Management on a computer (1366, English): the labelled button before the language, «Team
// reports» with every report, filters, the card read-only with what was sent by itself; Today's card. Never a sideways
// scroll. REP_SHOTS=<dir> saves screenshots.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.REP_SHOTS || '';
const KEY = 'tech-key-e2e-0123456789abcdef';
let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const PEOPLE = {
  owner: { username: 'nour', name: 'Nour نور', roles: ['owner'] },
  operations: { username: 'omar', name: 'Omar عمر', roles: ['operations'] },
};
const password = (role) => `${PEOPLE[role].username}-long-password`;
async function addMember(role) {
  const p = PEOPLE[role];
  const r = await (await call('/api/admin/staff', 'POST', { name: p.name, username: p.username, roles: p.roles }, ownerToken)).json();
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  assert.strictEqual((await post('/api/admin/setup', { token, password: password(role) })).status, 200);
}
async function signIn(role, { lang = 'ar', width = 1366 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 1000 ? 780 : 900 }, ...(width < 1000 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.errors.push(`a browser box: ${d.message()}`); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#username', PEOPLE[role].username);
  await page.fill('#password', password(role));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

test.before(async () => {
  srv = await startServer({ techReportsKey: KEY });
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('Operations, Arabic phone: the icon, the form, a picture, the draft kept, sent; the answer\'s count and the card', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('operations', { lang: 'ar', width: 360 });
  // The icon beside the short search, 44 px; the bottom bar unchanged.
  const icon = page.locator('#rep-top');
  await icon.waitFor({ state: 'visible' });
  const b = await icon.boundingBox();
  assert.ok(b.width >= 44 && b.height >= 44, JSON.stringify(b));
  assert.strictEqual(await page.getAttribute('#na-q', 'placeholder'), 'دوّر');
  assert.ok(await noSideScroll(page));
  // «المزيد»: the report and «بلاغاتي» right after the name line.
  await page.click('#na-bottom [data-more]');
  const order = await page.$$eval('#na-sheet > *', (els) => els.map((e) => e.dataset.sheet || e.dataset.go || (e.classList.contains('na-group') ? 'group' : '')).filter(Boolean));
  const at = order.lastIndexOf('group');
  assert.deepStrictEqual(order.slice(at, at + 3), ['group', 'report', 'myreports'], order.join());
  await page.click('#na-sheet [data-sheet="report"]');
  // The form: nothing chosen, the send button greyed, the line says what is missing.
  const dlg = page.locator('dialog.rep-dlg');
  await dlg.waitFor({ state: 'visible' });
  assert.strictEqual(await page.locator('dialog.rep-dlg input[type=radio]:checked').count(), 0);
  assert.ok(await page.locator('[data-rep-send]').isDisabled());
  assert.strictEqual((await page.textContent('[data-rep-need]')).trim(), 'اختار نوع البلاغ.');
  await page.click('dialog.rep-dlg input[name="rep-kind"][value="broken"]');
  assert.strictEqual((await page.textContent('[data-rep-need]')).trim(), 'قول لو ده موقّف شغلك.');
  await page.click('dialog.rep-dlg input[name="rep-stop"][value="yes"]');
  await page.waitForSelector('[data-rep-stopnote]');
  assert.match(await page.textContent('[data-rep-stopnote]'), /واتساب/);
  await page.fill('[data-rep-text]', 'زرار الإرسال مش بيعمل حاجة');
  assert.ok(!(await page.locator('[data-rep-send]').isDisabled()));
  // A picture added (as a file), shown as a tile with its two 44 px buttons.
  const png = await sharp({ create: { width: 400, height: 300, channels: 3, background: '#3366aa' } }).png().toBuffer();
  await page.setInputFiles('[data-rep-file]', { name: 'screen.png', mimeType: 'image/png', buffer: png });
  await page.waitForSelector('.rep-shot img');
  const ib = await page.locator('[data-rep-shot-x="0"]').boundingBox();
  assert.ok(ib.width >= 44 && ib.height >= 44);
  await shot(page, 'rep-form-ar-360');
  // Closed with everything typed, opened again: «رجّعنالك اللي كنت كتبته.» and the words back.
  await page.click('dialog.rep-dlg [data-rep-close]');
  await page.click('#rep-top');
  await page.waitForSelector('.rep-restored');
  assert.strictEqual(await page.inputValue('[data-rep-text]'), 'زرار الإرسال مش بيعمل حاجة');
  assert.ok(await noSideScroll(page));
  // Sent: «بلاغ ١ وصل ✓» and the WhatsApp line.
  await page.click('[data-rep-send]');
  await page.waitForSelector('.rep-sent');
  assert.match(await page.textContent('.rep-sent h3'), /بلاغ ١ وصل ✓/);
  assert.match(await page.textContent('.rep-sent'), /واتساب/);
  await shot(page, 'rep-sent-ar-360');
  await page.click('.rep-dlg .fin-sheet-acts .btn-primary');
  // Saved with its picture; the person's last actions are names only.
  const all = await (await call('/api/admin/reports/all/1', 'GET', null, ownerToken)).json();
  assert.deepStrictEqual([all.report.kind, all.report.stop, all.report.pics.length, all.report.device], ['broken', true, 1, 'phone']);
  // The tech team answers: the count on the icon, «المزيد» and «بلاغاتي»; opening it takes it off.
  await post('/api/tech/reports/1/answer', { text: 'شغال تاني، جرّب.', status: 'fixed', live: true }, { 'x-tech-key': KEY });
  await page.evaluate(() => window.AdminReports.count());
  await page.waitForSelector('#rep-top-count:not([hidden])');
  assert.strictEqual(await page.textContent('#rep-top-count'), '١');
  assert.strictEqual(await page.locator('#na-bottom [data-more] .na-badge').textContent(), '١');
  await goTab(page, 'myreports');
  await page.waitForSelector('#tab-myreports .rep-row .rep-new');
  await page.click('#tab-myreports [data-rep-row="1"]');
  await page.waitForSelector('#rep-panel .na-msg');
  assert.match(await page.textContent('#rep-panel'), /اتصلح وبقى شغّال على الموقع/);
  assert.match(await page.textContent('#rep-panel'), /شغال تاني، جرّب/);
  await page.waitForSelector('#rep-top-count[hidden]', { state: 'attached' });
  await shot(page, 'rep-card-ar-360');
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Management, English computer: the labelled button, Team reports read-only with what was sent by itself; Today', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('owner', { lang: 'en', width: 1366 });
  const btn = page.locator('#rep-top');
  assert.match(await btn.textContent(), /Report to the tech team/);
  // Before the language button.
  const order = await page.$$eval('#na-top > *', (els) => els.map((e) => e.id || e.className));
  assert.ok(order.indexOf('rep-top') < order.findIndex((c) => /na-lang/.test(c)), order.join());
  await goTab(page, 'reportsall');
  await page.waitForSelector('#tab-reportsall .rep-row');
  assert.match(await page.textContent('#tab-reportsall .rep-row'), /Omar/);
  await page.selectOption('[data-rpl-kind]', 'idea');
  await page.waitForSelector('#tab-reportsall [data-rpl-clear]');
  await page.click('#tab-reportsall [data-rpl-clear]');
  await page.click('#tab-reportsall [data-rep-row="1"]');
  await page.waitForSelector('#rep-panel .rep-spec');
  const card = await page.textContent('#rep-panel');
  assert.match(card, /Sent with it by itself/);
  assert.match(card, /You can read it here/);
  assert.strictEqual(await page.locator('#rep-panel textarea').count(), 0, 'no reply box');
  await shot(page, 'rep-team-en-1366');
  // The form as a side sheet beside the screen.
  await page.click('#rep-panel [data-rep-card-x]');
  await page.click('#rep-top');
  const sheet = await page.locator('dialog.rep-dlg').boundingBox();
  assert.ok(sheet.width <= 640 && sheet.width >= 400, JSON.stringify(sheet));
  await page.click('dialog.rep-dlg [data-rep-close]');
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
