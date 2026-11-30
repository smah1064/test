'use strict';

// Team and roles in the dashboard's new layout (the approved redesign, #67 stage 5), on a real server with a real
// team made through the Team API: Sherif (Management, signs in himself), Sara (Finance), Ahmed (Operations), Karim
// (Catalogue, has not set a password) and Omar (Operations, turned off).
// - The team first: a row per person (name, role tags, state, «اسم الدخول: sara», last sign-in) with only «وقّفه» /
//   «شغّله» and «تعديل»; «+ ضيف حد للفريق» opens the form; the set-up link card names its person.
// - «تعديل»: the name and roles (the same short line under each tick box), who confirms transfers, and inside it
//   «لينك تفعيل جديد» and «شيله من الفريق» (which offers «وقّفه بدل كده»). Turning off, removing and a new link ask
//   in the page.
// - «كل دور بيشوف ويعمل إيه»: the four cards, compared with src/roles.js (the screens each role's permissions open,
//   and the facts every line rests on), not with copied strings alone.
// - Someone who is not Management has no way in, and the server refuses them.
// Arabic on a computer (1366 px) and a 360 px phone, English once: no browser boxes, no page errors, no sideways
// scroll, nothing to tap under 44 px on the phone. STAFF_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadPlaywright, startServer, goTab, switchLang } = require('./helpers');
const ROLES = require('../../src/roles');

const SHOTS = process.env.STAFF_SHOTS || '';
let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

const PEOPLE = {
  sherif: { name: 'شريف', roles: ['owner'] },
  sara: { name: 'سارة', roles: ['finance'] },
  ahmed: { name: 'Ahmed أحمد', roles: ['operations'] },
  karim: { name: 'كريم', roles: ['catalogue'], noPassword: true },
  omar: { name: 'عمر', roles: ['operations'], off: true },
};
const password = (who) => `${who}-long-password-2026`;
const ids = {};
const tokens = {};
async function addMember(who) {
  const p = PEOPLE[who];
  const r = await asOwner('/api/admin/staff', 'POST', { name: p.name, username: who, roles: p.roles });
  ids[who] = r.user.id;
  if (p.noPassword) return;
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  const done = await post('/api/admin/setup', { token, password: password(who) });
  assert.strictEqual(done.status, 200, await done.clone().text());
  tokens[who] = (await (await post('/api/admin/login', { username: who, password: password(who) })).json()).token;
  if (p.off) await asOwner(`/api/admin/staff/${ids[who]}`, 'PATCH', { active: false });
}
const team = async () => (await asOwner('/api/admin/staff')).staff;
const member = async (username) => (await team()).find((u) => u.username === username) || null;

test.before(async () => {
  srv = await startServer({ prepayOnly: true });
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const who of Object.keys(PEOPLE)) await addMember(who);
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(who, { lang = 'ar', width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.asked = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (The browser's own confirm / prompt / alert boxes: none on this screen. Counted, and dismissed so nothing hangs.)
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  page.on('request', (r) => { if (/\/api\/admin\/staff/.test(r.url())) page.asked.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#username', who);
  await page.fill('#password', password(who));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
/** Controls on screen (in the screen, an open question, a toast) shorter than 44 px. */
const small = (page) => page.evaluate(() => {
  const els = [...document.querySelectorAll('#tab-staff :is(button, a.btn, input:not([type=checkbox]):not([type=hidden]), select, summary, label.st-check), dialog[open] :is(button, input:not([type=hidden]), select), #toast-root button')];
  return els.filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && r.height < 44; })
    .map((el) => `${el.tagName.toLowerCase()}#${el.id || ''}.${el.className}: ${Math.round(el.getBoundingClientRect().height)} "${(el.textContent || el.value || '').trim().slice(0, 30)}"`);
});
async function shot(page, name, fullPage = true) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage });
}
async function waitToast(page, re) {
  // (A typed name inside the page's words carries invisible direction marks: left out before matching.)
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent.replace(/[\u200e\u200f\u2066-\u2069]/g, ''))), re.source, { timeout: 10000 });
}
/** Text without the direction marks names and numbers carry (RLM, LRM, isolates). */
const plain = (s) => String(s == null ? '' : s).replace(/[\u200e\u200f\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
const row = (page, who) => page.locator(`#st-list [data-st-row="${ids[who]}"]`);
const rowText = async (page, who) => plain(await row(page, who).textContent());
const acts = (page, who) => row(page, who).locator('.na-acts .btn').allTextContents().then((x) => x.map(plain));
/** The in-page question that is open: { title, text, buttons }. */
const question = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.ask-form[open]');
  return d ? { title: d.querySelector('h3').textContent, text: (d.querySelector('p') || {}).textContent || '', buttons: [...d.querySelectorAll('button')].map((b) => b.textContent.trim()) } : null;
});
const answer = async (page, which) => {
  await page.click(`dialog.ask-form[open] [data-cc-ask="${which}"]`);
  await page.waitForSelector('dialog.ask-form', { state: 'detached' });
};
async function openTeam(page) {
  await goTab(page, 'staff');
  await page.waitForSelector('#st-list .st-row');
}
async function done(page, ctx, label) {
  assert.deepStrictEqual(page.boxes, [], `${label}: no browser boxes`);
  assert.deepStrictEqual(page.errors, [], `${label}: no page errors`);
  await ctx.close();
}

/**
 * The four cards against src/roles.js: «بيشوف» is the screens the role's permissions open (the menu's own names, in
 * the menu's order), and every line of «بيعمل» / «ممنوع» rests on facts that are true in the server's role list.
 */
async function checkCards(page, lang) {
  const got = await page.evaluate(() => [...document.querySelectorAll('#tab-staff .st-rolecard')].map((c) => ({
    role: c.dataset.stRole,
    title: c.querySelector('h3').textContent,
    heads: [...c.querySelectorAll('dt')].map((d) => d.textContent),
    parts: Object.fromEntries([...c.querySelectorAll('dd')].map((d) => [d.dataset.stPart, d.textContent])),
  })));
  assert.deepStrictEqual(got.map((c) => c.role), ['owner', 'operations', 'finance', 'catalogue']);
  assert.deepStrictEqual(got.map((c) => c.role).sort(), [...ROLES.ROLES].sort(), 'a card per role the server has');
  const facts = await page.evaluate(() => ({
    tabPerm: AdminRoles.TAB_PERM,
    lines: AdminRoles.ROLE_LINES,
    menu: [...document.querySelectorAll('#na-nav [data-tab]')].map((b) => b.dataset.tab),
  }));
  const t = (key) => page.evaluate((k) => POD.t(k), key);
  const comma = lang === 'ar' ? '، ' : ', ';
  const withPerm = facts.menu.filter((tab) => facts.tabPerm[tab]);
  for (const card of got) {
    const { role } = card;
    const perms = new Set(ROLES.ROLE_PERMS[role]);
    assert.strictEqual(card.title, ROLES.ROLE_NAMES[role][lang], `${role}: the role's own name`);
    // Sees: the screens the server's permissions open.
    const screens = withPerm.filter((tab) => perms.has(facts.tabPerm[tab]));
    const names = [];
    for (const tab of screens) names.push(await t(tab === 'orders' && perms.has('orders.amounts') ? 'staff.ordersAmounts' : `sh.${tab}`));
    const sees = screens.length === withPerm.length ? await t('staff.everyScreen') : names.join(comma);
    assert.strictEqual(card.parts.sees, sees, `${role}: sees`);
    assert.ok(screens.length, `${role}: opens some screen`);
    // Does and never: every line said, and every fact under it true in src/roles.js.
    for (const part of ['does', 'never']) {
      const lines = facts.lines[role][part];
      for (const l of lines) {
        for (const p of l.has || []) assert.ok(perms.has(p), `${role}.${part}.${l.key}: holds ${p}`);
        for (const p of l.lacks || []) assert.ok(!perms.has(p), `${role}.${part}.${l.key}: does not hold ${p}`);
        for (const r of l.waits || []) {
          assert.ok(ROLES.ROUTES[r] && ROLES.ROUTES[r].approve === true, `${role}.${part}.${l.key}: ${r} waits for Management`);
          assert.ok(perms.has(ROLES.ROUTES[r].perm), `${role}.${part}.${l.key}: ${r} is theirs to ask for`);
        }
        for (const r of l.mgmt || []) assert.strictEqual((ROLES.ROUTES[r] || {}).perm, 'owner-only', `${role}.${part}.${l.key}: ${r} is Management's alone`);
      }
      const words = [];
      for (const l of lines) words.push(await t(`role.${role}.${part}.${l.key}`));
      assert.strictEqual(card.parts[part], lines.length ? words.join(' ') : undefined, `${role}: ${part}`);
      for (const w of words) assert.doesNotMatch(w, /^role\./, 'the line has its words');
    }
    assert.deepStrictEqual(card.heads, [await t('staff.sees'), await t('staff.does'), ...(facts.lines[role].never.length ? [await t('staff.never')] : [])]);
  }
  // What only Management holds, as its card says; and who confirms transfers.
  for (const r of ROLES.ROLES.filter((x) => x !== 'owner')) {
    for (const p of ['approvals', 'prices.edit', 'staff', 'settings']) assert.ok(!ROLES.ROLE_PERMS[r].includes(p), `${r} never holds ${p}`);
  }
  assert.deepStrictEqual(ROLES.ROLES.filter((r) => r !== 'owner' && ROLES.ROLE_PERMS[r].includes('payments')), ['finance']);
  const fin = got.find((c) => c.role === 'finance');
  assert.match(fin.parts.does, lang === 'ar' ? /بيأكّد وصول التحويلات/ : /Confirms that a transfer arrived/);
  assert.match(fin.parts.does, lang === 'ar' ? /بأكتر من ٥٪/ : /more than 5% over/);
  assert.strictEqual(got.find((c) => c.role === 'owner').parts.never, undefined, 'nothing is closed to Management');
}

test('Team and roles, Management on a computer: the list first, add with the set-up link, edit roles, turn off and on, new link and remove from «تعديل»', { timeout: 240000 }, async () => {
  const { ctx, page } = await signIn('sherif', { lang: 'ar' });
  try {
    await openTeam(page);
    assert.strictEqual(plain(await page.textContent('#dash-title')), 'الفريق والصلاحيات');
    assert.strictEqual(plain(await page.textContent('#st-lead')), 'مين بيدخل لوحة التحكم، وكل واحد بيشوف ويعمل إيه.');
    // The team first: the form is closed, one main action.
    assert.strictEqual(await page.locator('#st-add').count(), 0, 'the add form is closed');
    assert.strictEqual(plain(await page.textContent('#st-add-open')), 'ضيف حد للفريق');
    assert.strictEqual(plain(await page.textContent('#st-count')), '٥ أشخاص في الفريق');
    assert.strictEqual(await page.locator('#st-list .st-row').count(), 5);
    assert.ok(await page.evaluate(() => document.querySelector('#st-list').compareDocumentPosition(document.querySelector('.st-roles')) & Node.DOCUMENT_POSITION_FOLLOWING), 'the role cards come after the team');
    // A row: name, role tags, state, sign-in name, last sign-in; only «وقّفه» and «تعديل».
    assert.match(await rowText(page, 'sherif'), /^ش شريف إنت الإدارة شغال اسم الدخول: sherif، آخر دخول /);
    assert.deepStrictEqual(await acts(page, 'sherif'), ['تعديل'], 'nobody turns themselves off');
    assert.match(await rowText(page, 'sara'), /^س سارة الحسابات شغال اسم الدخول: sara، آخر دخول .*[٠-٩]+:[٠-٩]{2}/);
    assert.doesNotMatch(await rowText(page, 'sara'), /[0-9]/, 'the page\'s digits');
    assert.deepStrictEqual(await acts(page, 'sara'), ['وقّفه', 'تعديل']);
    assert.match(await rowText(page, 'karim'), /كريم المنتجات والتصميمات لسه ما عملش كلمة السر اسم الدخول: karim، لسه ما دخلش/);
    assert.match(await rowText(page, 'omar'), /عمر التشغيل متوقف اسم الدخول: omar/);
    assert.deepStrictEqual(await acts(page, 'omar'), ['شغّله', 'تعديل']);
    assert.strictEqual(await row(page, 'omar').evaluate((el) => el.classList.contains('is-off')), true);
    assert.strictEqual(await page.locator('#st-list [data-st-act="link"], #st-list [data-st-act="remove"]').count(), 0, 'a new link and removing are inside «تعديل»');
    const all = plain(await page.textContent('#tab-staff'));
    assert.doesNotMatch(all, /[0-9٠-٩]\s*·|·\s*[0-9٠-٩]/, 'no «·» next to a digit');
    assert.doesNotMatch(all, /محل|صاحب الموقع|المتجر|اسم المستخدم/);
    await checkCards(page, 'ar');
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'staff-desk-ar');

    // ---- «+ ضيف حد للفريق» opens the form ----
    await page.click('#st-add-open');
    await page.waitForSelector('#st-add');
    assert.strictEqual(await page.locator('#st-add-open').count(), 0);
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'st-name');
    // The same short line under each tick box as the page's role words.
    const shorts = await page.$$eval('#st-add .st-check', (els) => els.map((l) => [l.querySelector('input').value, l.querySelector('b').textContent, l.querySelector('small').textContent]));
    assert.deepStrictEqual(shorts.map((s) => s[0]), ['owner', 'operations', 'finance', 'catalogue']);
    for (const [r, name, line] of shorts) {
      assert.strictEqual(name, ROLES.ROLE_NAMES[r].ar);
      assert.strictEqual(line, await page.evaluate((k) => POD.t(k), `role.${r}.help`));
    }
    assert.match(shorts.find((s) => s[0] === 'finance')[2], /تأكيد التحويلات/);
    await shot(page, 'staff-add-desk-ar');
    await page.click('#st-add [type=submit]');
    assert.match(plain(await page.textContent('#st-add-err')), /اكتب الاسم واسم الدخول/);
    await page.fill('#st-name', 'منى Mona');
    await page.locator('#st-user').pressSequentially('Mona.Cat');
    assert.strictEqual(await page.inputValue('#st-user'), 'mona.cat', 'small letters as typed');
    await page.click('#st-add [type=submit]');
    assert.match(plain(await page.textContent('#st-add-err')), /اختار دور واحد على الأقل/);
    assert.strictEqual(await page.inputValue('#st-name'), 'منى Mona', 'what was typed stays');
    await page.check('#st-add input[value="catalogue"]');
    await page.click('#st-add [type=submit]');
    await page.waitForSelector('#st-link');
    await waitToast(page, /اتضاف/);
    const mona = await member('mona.cat');
    assert.deepStrictEqual([mona.name, mona.roles, mona.setupPending, mona.active], ['منى Mona', ['catalogue'], true, true]);
    ids.mona = mona.id;
    // The form closes; the set-up link card names its person.
    assert.strictEqual(await page.locator('#st-add').count(), 0);
    assert.strictEqual(plain(await page.textContent('#st-link h2')), 'لينك التفعيل لـمنى Mona');
    assert.strictEqual(await page.getAttribute('#st-link', 'data-st-link-for'), mona.id);
    assert.match(plain(await page.textContent('#st-link')), /بيشتغل مرة واحدة خلال ٤٨ ساعة\. ابعته لصاحبه بس/);
    const link = await page.inputValue('#st-link-url');
    assert.match(link, new RegExp(`^${srv.base}/admin\\?setup=[\\w-]{20,}$`));
    const wa = await page.getAttribute('#st-wa', 'href');
    assert.ok(wa.startsWith('https://wa.me/?text=') && decodeURIComponent(wa).endsWith(link), 'WhatsApp carries the link');
    assert.match(decodeURIComponent(wa), /mona\.cat/);
    assert.match(await rowText(page, 'mona'), /منى Mona المنتجات والتصميمات لسه ما عملش كلمة السر/);
    assert.strictEqual(plain(await page.textContent('#st-count')), '٦ أشخاص في الفريق');
    await shot(page, 'staff-link-desk-ar');
    await page.click('#st-link [data-st-copy]');
    await waitToast(page, /اللينك اتنسخ/);
    await page.click('#st-link [data-st-link-done]');
    assert.strictEqual(await page.locator('#st-link').count(), 0);
    // A fresh form next time; «إلغاء» closes it.
    await page.click('#st-add-open');
    assert.deepStrictEqual([await page.inputValue('#st-name'), await page.inputValue('#st-user'), await page.locator('#st-add input:checked').count()], ['', '', 0]);
    await page.click('#st-add [data-st-add-cancel]');
    assert.strictEqual(await page.locator('#st-add').count(), 0);

    // ---- «تعديل»: the name and roles; who confirms transfers follows the roles ----
    await row(page, 'sara').locator('[data-st-act="edit"]').click();
    const sara = row(page, 'sara');
    await sara.locator('.st-edit').waitFor();
    assert.strictEqual(await sara.locator('.na-acts').count(), 0, 'the row\'s buttons give way to the panel');
    assert.deepStrictEqual(await sara.locator('.st-edit .btn').allTextContents().then((x) => x.map(plain)), ['لينك تفعيل جديد', 'شيله من الفريق', 'إلغاء', 'حفظ']);
    assert.strictEqual(await sara.locator('.st-edit input[value="finance"]').isChecked(), true);
    assert.strictEqual(plain(await sara.locator('[data-st-pay]').textContent()), 'بيأكّد وصول التحويلات: ده جزء من دور «الحسابات».');
    assert.strictEqual(await sara.locator('.st-edit input[type=checkbox][name*="pay"], .st-edit input[name="payments"]').count(), 0, 'no tick per person for transfers');
    await shot(page, 'staff-open-desk-ar');
    await sara.locator('.st-edit input[value="finance"]').uncheck();
    assert.strictEqual(plain(await sara.locator('[data-st-pay]').textContent()), 'عشان يأكّد وصول التحويلات: اديله دور «الحسابات».');
    // No role at all: said under the row, and what was typed stays.
    await sara.locator('.st-edit input[name="name"]').fill('سارة علي');
    await sara.locator('.st-edit [type=submit]').click();
    assert.match(plain(await sara.locator('.st-msg').textContent()), /اختار دور واحد على الأقل/);
    assert.strictEqual(await sara.locator('.st-edit input[name="name"]').inputValue(), 'سارة علي');
    assert.strictEqual(await sara.locator('.st-edit input:checked').count(), 0);
    await sara.locator('.st-edit input[value="operations"]').check();
    await sara.locator('.st-edit [type=submit]').click();
    await waitToast(page, /اتحفظ/);
    await sara.locator('.st-edit').waitFor({ state: 'detached' });
    assert.deepStrictEqual([(await member('sara')).name, (await member('sara')).roles], ['سارة علي', ['operations']]);
    assert.match(await rowText(page, 'sara'), /سارة علي التشغيل شغال/);
    // Back to Finance (only what changed is sent: the roles).
    await sara.locator('[data-st-act="edit"]').click();
    await sara.locator('.st-edit input[value="operations"]').uncheck();
    await sara.locator('.st-edit input[value="finance"]').check();
    page.asked.length = 0;
    await sara.locator('.st-edit [type=submit]').click();
    await waitToast(page, /اتحفظ/);
    await sara.locator('.st-edit').waitFor({ state: 'detached' });
    assert.deepStrictEqual((await member('sara')).roles, ['finance']);
    assert.deepStrictEqual(page.asked.filter((x) => !x.startsWith('GET')), [`PATCH /api/admin/staff/${ids.sara}`]);
    // Your own row: the Management box is ticked and locked; no link, no removing.
    await row(page, 'sherif').locator('[data-st-act="edit"]').click();
    const own = row(page, 'sherif').locator('.st-edit input[value="owner"]');
    assert.deepStrictEqual([await own.isChecked(), await own.isDisabled()], [true, true]);
    assert.match(plain(await row(page, 'sherif').locator('.st-edit').textContent()), /ما ينفعش تشيل دور الإدارة من نفسك أو توقّف نفسك\./);
    assert.strictEqual(await row(page, 'sherif').locator('[data-st-act="link"], [data-st-act="remove"], [data-st-act="off"]').count(), 0);
    await row(page, 'sherif').locator('[data-st-act="cancel"]').click();
    assert.strictEqual(await page.locator('#st-list .st-edit').count(), 0);

    // ---- turning off asks in the page; turning on does not ----
    await row(page, 'ahmed').locator('[data-st-act="off"]').click();
    await page.waitForSelector('dialog.ask-form[open]');
    let q = await question(page);
    assert.strictEqual(plain(q.title), 'توقّف Ahmed أحمد؟');
    assert.strictEqual(plain(q.text), 'هيخرج من كل الأجهزة ومش هيقدر يدخل غير لما تشغّله تاني.');
    assert.deepStrictEqual(q.buttons, ['إلغاء', 'وقّفه']);
    await shot(page, 'staff-ask-off-desk-ar', false);
    await answer(page, 'no');
    assert.strictEqual((await member('ahmed')).active, true, '«إلغاء» changes nothing');
    await row(page, 'ahmed').locator('[data-st-act="off"]').click();
    await page.waitForSelector('dialog.ask-form[open]');
    await answer(page, 'ok');
    await waitToast(page, /اتوقف وخرج من كل الأجهزة/);
    assert.strictEqual((await member('ahmed')).active, false);
    assert.match(await rowText(page, 'ahmed'), /التشغيل متوقف/);
    assert.deepStrictEqual(await acts(page, 'ahmed'), ['شغّله', 'تعديل']);
    // (Signed out everywhere: his sign-in no longer works.)
    assert.strictEqual((await call('/api/admin/session', 'GET', undefined, tokens.ahmed)).status, 401);
    await row(page, 'ahmed').locator('[data-st-act="on"]').click();
    await waitToast(page, /يقدر يدخل تاني/);
    assert.strictEqual(await page.locator('dialog.ask-form').count(), 0, 'turning on needs no question');
    assert.strictEqual((await member('ahmed')).active, true);
    assert.deepStrictEqual(await acts(page, 'ahmed'), ['وقّفه', 'تعديل']);

    // ---- a new set-up link, from inside «تعديل» ----
    await row(page, 'karim').locator('[data-st-act="edit"]').click();
    assert.strictEqual(plain(await row(page, 'karim').locator('[data-st-pay]').textContent()), 'عشان يأكّد وصول التحويلات: اديله دور «الحسابات».');
    await row(page, 'karim').locator('[data-st-act="link"]').click();
    await page.waitForSelector('dialog.ask-form[open]');
    q = await question(page);
    assert.strictEqual(plain(q.title), 'تعمل لينك تفعيل جديد لـكريم؟');
    assert.strictEqual(plain(q.text), 'أي لينك قديم هيقف. ينفع كمان لو نسي كلمة السر: بيعمل واحدة جديدة من اللينك.');
    assert.deepStrictEqual(q.buttons, ['إلغاء', 'اعمل لينك جديد']);
    await answer(page, 'ok');
    await page.waitForSelector(`#st-link[data-st-link-for="${ids.karim}"]`);
    assert.strictEqual(plain(await page.textContent('#st-link h2')), 'لينك التفعيل لـكريم');
    const again = await page.inputValue('#st-link-url');
    assert.match(again, /\/admin\?setup=[\w-]{20,}$/);
    assert.strictEqual(await page.locator('#st-list .st-edit').count(), 0, 'the panel closes');
    // (The link works: Karim sets his password with it.)
    const set = await post('/api/admin/setup', { token: new URL(again).searchParams.get('setup'), password: password('karim') });
    assert.strictEqual(set.status, 200, await set.clone().text());
    await page.click('#st-link [data-st-link-done]');
    // Someone turned off: the server's own explanation shows under the row.
    await row(page, 'omar').locator('[data-st-act="edit"]').click();
    await row(page, 'omar').locator('[data-st-act="link"]').click();
    await page.waitForSelector('dialog.ask-form[open]');
    await answer(page, 'ok');
    await row(page, 'omar').locator('.st-msg').waitFor();
    assert.ok(plain(await row(page, 'omar').locator('.st-msg').textContent()).length > 8);
    assert.strictEqual(await page.locator('#st-link').count(), 0);
    await row(page, 'omar').locator('[data-st-act="cancel"]').click();

    // ---- «شيله من الفريق», from inside «تعديل»: it offers turning off instead ----
    await row(page, 'mona').locator('[data-st-act="edit"]').click();
    await row(page, 'mona').locator('[data-st-act="remove"]').click();
    await page.waitForSelector('dialog.ask-form[open]');
    q = await question(page);
    assert.strictEqual(plain(q.title), 'تشيل منى Mona من الفريق؟');
    assert.strictEqual(plain(q.text), 'الدخول بتاعه هيقف ومش هيرجع، وسجل النشاط هيفضل محتفظ باللي عمله.');
    assert.deepStrictEqual(q.buttons, ['وقّفه بدل كده', 'إلغاء', 'شيله من الفريق']);
    await shot(page, 'staff-ask-remove-desk-ar', false);
    await answer(page, 'alt');
    await waitToast(page, /اتوقف وخرج من كل الأجهزة/);
    assert.strictEqual((await member('mona.cat')).active, false, 'turned off, still on the team');
    assert.match(await rowText(page, 'mona'), /متوقف/);
    await row(page, 'mona').locator('[data-st-act="edit"]').click();
    await row(page, 'mona').locator('[data-st-act="remove"]').click();
    await page.waitForSelector('dialog.ask-form[open]');
    assert.deepStrictEqual((await question(page)).buttons, ['إلغاء', 'شيله من الفريق'], 'already off: nothing softer to offer');
    await answer(page, 'ok');
    await waitToast(page, /اتشال منى Mona/);
    await row(page, 'mona').waitFor({ state: 'detached' });
    assert.strictEqual(await member('mona.cat'), null);
    assert.strictEqual(plain(await page.textContent('#st-count')), '٥ أشخاص في الفريق');
    assert.strictEqual(await overflow(page), 0);
  } finally {
    await done(page, ctx, 'Management, computer');
  }
});

test('Team and roles on a 360 px phone: rows, the forms and the questions fit; nothing to tap under 44 px', { timeout: 180000 }, async () => {
  const { ctx, page } = await signIn('sherif', { lang: 'ar', width: 360 });
  try {
    await openTeam(page);
    assert.strictEqual(plain(await page.textContent('#dash-title')), 'الفريق والصلاحيات');
    assert.strictEqual(await page.locator('#st-list .st-row').count(), 5);
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await small(page), []);
    // The sign-in name and the last sign-in each on their own line; the buttons under them, across the row.
    const lines = await row(page, 'sara').evaluate((el) => {
      const s = el.querySelector('small');
      const a = s.firstElementChild.getBoundingClientRect();
      const b = s.querySelector('.st-last').getBoundingClientRect();
      const acts = el.querySelector('.na-acts').getBoundingClientRect();
      return { twoLines: b.top - a.top > 10, actsBelow: acts.top >= b.bottom - 1, actsWide: acts.width > 250 };
    });
    assert.deepStrictEqual(lines, { twoLines: true, actsBelow: true, actsWide: true });
    // The role cards: one under the other.
    const cards = await page.$$eval('#tab-staff .st-rolecard', (els) => els.map((c) => Math.round(c.getBoundingClientRect().left)));
    assert.strictEqual(new Set(cards).size, 1);
    await checkCards(page, 'ar');
    await shot(page, 'staff-m360-ar');
    // The bottom bar does not cover the end of the page.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const clear = await page.evaluate(() => {
      const foot = document.querySelector('#tab-staff .st-roles-foot').getBoundingClientRect();
      const bar = document.querySelector('#na-bottom').getBoundingClientRect();
      return foot.bottom <= bar.top + 1;
    });
    assert.strictEqual(clear, true, 'the last line is above the bottom bar');
    await page.evaluate(() => window.scrollTo(0, 0));

    // The add form.
    await page.click('#st-add-open');
    await page.waitForSelector('#st-add');
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await small(page), []);
    await shot(page, 'staff-add-m360-ar');
    await page.click('#st-add [data-st-add-cancel]');

    // The edit panel, a new link and its card.
    await row(page, 'ahmed').locator('[data-st-act="edit"]').click();
    await row(page, 'ahmed').locator('.st-edit').waitFor();
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await small(page), []);
    await shot(page, 'staff-open-m360-ar');
    await row(page, 'ahmed').locator('[data-st-act="link"]').click();
    await page.waitForSelector('dialog.ask-form[open]');
    assert.deepStrictEqual(await small(page), []);
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'staff-ask-link-m360-ar', false);
    await answer(page, 'ok');
    await page.waitForSelector(`#st-link[data-st-link-for="${ids.ahmed}"]`);
    assert.match(plain(await page.textContent('#st-link h2')), /^لينك التفعيل لـAhmed أحمد$/);
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await small(page), []);
    await shot(page, 'staff-link-m360-ar');
    await page.click('#st-link [data-st-link-done]');

    // Turn off and on.
    await row(page, 'sara').locator('[data-st-act="off"]').click();
    await page.waitForSelector('dialog.ask-form[open]');
    assert.deepStrictEqual(await small(page), []);
    await answer(page, 'ok');
    await waitToast(page, /اتوقف وخرج من كل الأجهزة/);
    assert.strictEqual((await member('sara')).active, false);
    await row(page, 'sara').locator('[data-st-act="on"]').click();
    await waitToast(page, /يقدر يدخل تاني/);
    assert.strictEqual((await member('sara')).active, true);
    // Removing: the three answers fit.
    await row(page, 'sara').locator('[data-st-act="edit"]').click();
    await row(page, 'sara').locator('[data-st-act="remove"]').click();
    await page.waitForSelector('dialog.ask-form[open]');
    assert.deepStrictEqual(await small(page), []);
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'staff-ask-remove-m360-ar', false);
    await answer(page, 'no');
    assert.ok(await member('sara'), 'still on the team');
    await row(page, 'sara').locator('[data-st-act="cancel"]').click();
    assert.strictEqual(await overflow(page), 0);
  } finally {
    await done(page, ctx, 'Management, phone');
  }
});

test('Team and roles in English: the same screen, and the language switches without a reload', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('sherif', { lang: 'en' });
  try {
    await openTeam(page);
    const saraName = (await member('sara')).name;
    assert.strictEqual(plain(await page.textContent('#dash-title')), 'Team and roles');
    assert.strictEqual(plain(await page.textContent('#st-lead')), 'Who signs in to the dashboard, and what each person sees and does.');
    assert.strictEqual(plain(await page.textContent('#st-count')), '5 people on the team');
    assert.strictEqual(plain(await page.textContent('#st-add-open')), 'Add a team member');
    assert.match(await rowText(page, 'sherif'), /شريف You Management Active Sign-in name: sherif · last signed in \d{1,2} \w+, \d{1,2}:\d{2}/);
    assert.deepStrictEqual(await acts(page, 'sara'), ['Turn off', 'Edit']);
    assert.match(await rowText(page, 'omar'), /Operations Turned off/);
    assert.deepStrictEqual(await acts(page, 'omar'), ['Turn on', 'Edit']);
    assert.strictEqual(plain(await page.textContent('#st-roles-h')), 'What each role sees and does');
    await checkCards(page, 'en');
    assert.doesNotMatch(plain(await page.textContent('#tab-staff')), /\bowner\b|\bshop\b|\bstaff\b|Username/i);
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'staff-desk-en');
    // A question in English.
    await row(page, 'sara').locator('[data-st-act="off"]').click();
    await page.waitForSelector('dialog.ask-form[open]');
    const q = await question(page);
    assert.deepStrictEqual([plain(q.title), plain(q.text), q.buttons], [`Turn off ${saraName}?`, 'They are signed out everywhere and cannot sign in until you turn them on again.', ['Cancel', 'Turn off']]);
    await answer(page, 'no');
    // The panel in English; then Arabic without a reload, with what was typed still there.
    await row(page, 'sara').locator('[data-st-act="edit"]').click();
    assert.strictEqual(plain(await row(page, 'sara').locator('[data-st-pay]').textContent()), 'Confirms that transfers arrived: that is part of the Finance role.');
    assert.deepStrictEqual(await row(page, 'sara').locator('.st-edit .btn').allTextContents().then((x) => x.map(plain)), ['New set-up link', 'Remove from the team', 'Cancel', 'Save']);
    await row(page, 'sara').locator('.st-edit input[name="name"]').fill('Sara typed');
    await row(page, 'sara').locator('.st-edit input[value="catalogue"]').check();
    await switchLang(page);
    await page.waitForFunction(() => document.documentElement.lang === 'ar' && /الفريق والصلاحيات/.test(document.getElementById('dash-title').textContent));
    assert.strictEqual(plain(await page.textContent('#st-lead')), 'مين بيدخل لوحة التحكم، وكل واحد بيشوف ويعمل إيه.');
    assert.strictEqual(await row(page, 'sara').locator('.st-edit input[name="name"]').inputValue(), 'Sara typed');
    assert.strictEqual(await row(page, 'sara').locator('.st-edit input[value="catalogue"]').isChecked(), true);
    assert.deepStrictEqual(await row(page, 'sara').locator('.st-edit .btn').allTextContents().then((x) => x.map(plain)), ['لينك تفعيل جديد', 'شيله من الفريق', 'إلغاء', 'حفظ']);
    await checkCards(page, 'ar');
    await row(page, 'sara').locator('[data-st-act="cancel"]').click();
    assert.strictEqual((await member('sara')).name, saraName, 'nothing saved by switching');
  } finally {
    await done(page, ctx, 'Management, English');
  }
});

test('someone who is not Management cannot open Team and roles: no way in, one line if forced, and the server refuses', { timeout: 120000 }, async () => {
  for (const who of ['sara', 'ahmed']) {
    const { ctx, page } = await signIn(who, { lang: 'ar' });
    // (A sign-in of theirs made now: the earlier ones ended when they were turned off and on above.)
    const token = (await (await post('/api/admin/login', { username: who, password: password(who) })).json()).token;
    try {
      assert.strictEqual(await page.locator('#na-nav [data-tab="staff"]').isVisible(), false, `${who}: no menu link`);
      assert.strictEqual(await page.locator('#tab-today [data-go="staff"]').count(), 0, `${who}: no shortcut on Today`);
      assert.strictEqual(await page.locator('#tab-staff').isVisible(), false);
      // Forced open (the screen's own module): one line, and nothing asked of the server.
      await page.evaluate(async () => { document.getElementById('tab-staff').hidden = false; await window.AdminStaff.show(); });
      assert.strictEqual(plain(await page.textContent('#tab-staff')), 'الشاشة دي للإدارة بس');
      assert.strictEqual(await page.locator('#tab-staff .st-row, #tab-staff #st-add-open').count(), 0);
      assert.deepStrictEqual(page.asked, [], `${who}: the team is never asked for`);
      // The server's own answer to their sign-in.
      assert.strictEqual((await call('/api/admin/staff', 'GET', undefined, token)).status, 403);
      assert.strictEqual((await call(`/api/admin/staff/${ids.karim}`, 'PATCH', { active: false }, token)).status, 403);
      assert.strictEqual((await call(`/api/admin/staff/${ids.karim}/setup-link`, 'POST', undefined, token)).status, 403);
      assert.strictEqual((await call(`/api/admin/staff/${ids.karim}`, 'DELETE', undefined, token)).status, 403);
    } finally {
      await done(page, ctx, who);
    }
  }
  assert.strictEqual((await member('karim')).active, true);
});
