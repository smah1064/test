'use strict';

// Private preview in the dashboard's new layout (the approved redesign, QA #67 stage 5), on a real server that starts
// private, with a team made through the Team API:
// - the state card says the state in big letters with what it means; the switch asks in the page first, both ways;
// - inviting is one line (the name and «اعمل لينك دعوة»); "your own code" opens from a link; refusals are said under it;
// - a row per invited person: state («لسه ما فتحش اللينك», «فتح اللينك», «متوقف»), code, visits; «واتساب», «انسخ اللينك»,
//   «وقّف الدخول» (asked, answered with «تراجع»), «رجّع الدخول», «شيل» (asked, with «وقّف الدخول بدل كده»);
//   the long link itself is not printed on a row;
// - the empty state; who may open the screen, as src/roles.js says; a computer (1366 px) and a 360 px phone; English once.
// No browser boxes, no page errors, no sideways scroll, nothing to tap under 44 px on the phone.
// The invitations are made here, on the test server; their codes are read back from it and never written down: a check
// that involves a code or a link compares in place and reports only yes or no, so a failure prints neither.
// PV_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const roles = require('../../src/roles');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.PV_SHOTS || '';
let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token = ownerToken) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status}`); return r.json().catch(() => null); });
const state = () => asOwner('/api/admin/preview');
const person = async (name) => (await state()).people.find((p) => p.name === name);
/** The list as a test wants it: private or open, and these people only (made new, by name). */
async function reset({ on = true, people = [] } = {}) {
  for (const p of (await state()).people) await asOwner(`/api/admin/preview/people/${p.id}`, 'DELETE');
  await asOwner('/api/admin/preview', 'PUT', { on });
  for (const name of people) await asOwner('/api/admin/preview/people', 'POST', { name });
}
/** A code of the test's own, different every run. */
const ownCode = () => `T${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

const TEAM = {
  finance: { username: 'hala', name: 'Hala' },
  operations: { username: 'omar', name: 'Omar' },
  catalogue: { username: 'nour', name: 'Nour' },
};
const password = (role) => `${TEAM[role].username}-long-password`;
const tokens = {};

async function signIn(who, { lang = 'ar', width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (The browser's own confirm / prompt / alert boxes: none on this screen. Counted, and dismissed so nothing hangs.)
  page.on('dialog', (d) => { page.boxes.push(d.type()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', TEAM[who].username);
  await page.fill('#password', who === 'owner' ? 'secret' : password(who));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
/** Controls on screen (in the screen, an open dialog, a toast) shorter than 44 px. */
const small = (page) => page.evaluate(() => {
  const els = [...document.querySelectorAll('#tab-preview :is(button, a, input, select, summary), dialog[open] :is(button, input, select), #toast-root button')];
  return els.filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && r.height < 44; })
    .map((el) => `${el.tagName.toLowerCase()}.${el.className}: ${Math.round(el.getBoundingClientRect().height)} "${(el.textContent || '').trim().slice(0, 30)}"`);
});
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}
/** The messages still on screen go, so the next one waited for is the new one. */
const clearToasts = (page) => page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove()));
async function waitToast(page, text) {
  await page.waitForFunction((s) => [...document.querySelectorAll('#toast-root .toast')].some((x) => x.textContent.includes(s)), text, { timeout: 10000 });
}
const plain = (s) => String(s == null ? '' : s).replace(/[\u200e\u200f\u2066-\u2069]/g, '');
const stateCard = (page) => page.locator('#tab-preview .pv-state').evaluate((el) => ({
  label: el.querySelector('.pv-state-l').textContent, value: el.querySelector('.pv-state-v').textContent, means: el.querySelector('small').textContent, button: el.querySelector('[data-pv-switch]').textContent,
}));
/** The open in-page question: its title, its text and its answers. */
const question = (page) => page.locator('dialog.cc-ask[open]').evaluate((d) => ({
  title: d.querySelector('h3').textContent, text: d.querySelector('.cc-ask-text').textContent, answers: [...d.querySelectorAll('button')].map((b) => b.textContent),
}));
const answer = (page, which) => page.click(`dialog.cc-ask[open] [data-cc-ask="${which}"]`);
const row = (page, name) => page.locator('#tab-preview .pv-row', { hasText: name });
const rowButtons = async (page, name) => (await row(page, name).locator('.pv-actions > *').allTextContents()).map((x) => x.trim());
const clipboard = (page) => page.evaluate(() => navigator.clipboard.readText());
async function openScreen(page) {
  await goTab(page, 'preview');
  await page.waitForSelector('#tab-preview .pv-state');
}
/** Leaves the screen and comes back: the list is read again. */
async function reopen(page) {
  await goTab(page, 'today');
  await openScreen(page);
}
async function done(page, ctx, label) {
  assert.deepStrictEqual(page.boxes, [], `${label}: no browser boxes`);
  assert.deepStrictEqual(page.errors, [], `${label}: no page errors`);
  await ctx.close();
}

test.before(async () => {
  srv = await startServer({ previewStart: true });
  browser = await loadPlaywright().chromium.launch();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(TEAM)) {
    const made = await asOwner('/api/admin/staff', 'POST', { name: TEAM[role].name, username: TEAM[role].username, roles: [role] });
    const setup = await post('/api/admin/setup', { token: new URL(made.setupLink, srv.base).searchParams.get('setup'), password: password(role) });
    assert.strictEqual(setup.status, 200, await setup.clone().text());
    tokens[role] = (await (await post('/api/admin/login', { username: TEAM[role].username, password: password(role) })).json()).token;
  }
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('Private preview: the state card both ways, the switch asks in the page first; the empty state', { timeout: 120000 }, async () => {
  await reset({ on: true });
  const { ctx, page } = await signIn('owner');
  try {
    await openScreen(page);
    assert.strictEqual(plain(await page.textContent('#dash-title')), 'الافتتاح الخاص');
    assert.strictEqual(plain(await page.textContent('#tab-preview .pv-lead')), 'الموقع خاص ولا مفتوح للكل، ومين المدعوين قبل الافتتاح. كل مدعو له لينك باسمه.');
    assert.deepStrictEqual(await stateCard(page), {
      label: 'الموقع دلوقتي', value: 'خاص: للمدعوين بس',
      means: 'المدعوين (وإنت والفريق) بس يقدروا يفتحوه. أي حد تاني بيشوف صفحة «قريبًا»، وجوجل مش بيظهّره في البحث.',
      button: 'افتح الموقع للكل',
    });
    assert.strictEqual(await page.locator('#tab-preview .pv-state-v').evaluate((el) => parseFloat(getComputedStyle(el).fontSize) >= 20), true, 'in big letters');
    // Nobody invited: the heading without a count, the one-line form, a friendly empty state.
    assert.strictEqual(plain(await page.textContent('#tab-preview .pv-h2')), 'المدعوين');
    assert.deepStrictEqual(await page.locator('#tab-preview .na-empty').evaluate((el) => [el.querySelector('b').textContent, el.querySelector('span').textContent]), ['لسه مفيش حد مدعو', 'اكتب اسم واعمل له لينك دعوة، وابعته على واتساب.']);
    assert.doesNotMatch(await page.innerText('#tab-preview'), /الموظفين|المتجر|محل/);
    await shot(page, 'preview-empty-private-desk-ar');

    // «افتح الموقع للكل» asks first; «إلغاء» changes nothing.
    await page.click('#tab-preview [data-pv-switch]');
    assert.deepStrictEqual(await question(page), { title: 'تفتح الموقع للكل دلوقتي؟', text: 'أي حد معاه العنوان هيقدر يشوف الموقع ويطلب، وجوجل يقدر يظهّره في البحث.', answers: ['إلغاء', 'افتح الموقع للكل'] });
    await shot(page, 'preview-ask-open-desk-ar');
    await answer(page, 'no');
    assert.strictEqual((await state()).on, true);
    assert.strictEqual((await stateCard(page)).value, 'خاص: للمدعوين بس');
    // (Esc too.)
    await page.click('#tab-preview [data-pv-switch]');
    await page.waitForSelector('dialog.cc-ask[open]');
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog.cc-ask', { state: 'detached' });
    assert.strictEqual((await state()).on, true);
    // Yes: open to everyone.
    await page.click('#tab-preview [data-pv-switch]');
    await answer(page, 'ok');
    await waitToast(page, 'الموقع بقى مفتوح للكل.');
    assert.strictEqual((await state()).on, false);
    assert.deepStrictEqual(await stateCard(page), { label: 'الموقع دلوقتي', value: 'مفتوح للكل', means: 'أي حد يقدر يشوف الموقع ويطلب. لينكات الدعوة مش محتاجة دلوقتي.', button: 'رجّع الموقع خاص' });
    assert.strictEqual(await page.textContent('#tab-preview .na-empty span'), 'الدعوات بتتستخدم لما الموقع يبقى خاص. تقدر تجهّزها من دلوقتي.');
    await shot(page, 'preview-empty-open-desk-ar');
    // And private again, asked the same way.
    await page.click('#tab-preview [data-pv-switch]');
    assert.deepStrictEqual(await question(page), { title: 'ترجّع الموقع خاص؟', text: 'المدعوين اللي في القائمة (الشغالين) وإنت والفريق بس هتقدروا تدخلوا. أي حد تاني هيشوف صفحة «قريبًا».', answers: ['إلغاء', 'رجّع الموقع خاص'] });
    await answer(page, 'ok');
    await waitToast(page, 'الموقع بقى خاص.');
    assert.strictEqual((await state()).on, true);
    assert.strictEqual((await stateCard(page)).value, 'خاص: للمدعوين بس');
    assert.strictEqual(await overflow(page), 0);
    await done(page, ctx, 'the state card');
  } catch (e) {
    await ctx.close();
    throw e;
  }
});

test('Private preview: inviting in one line, "your own code" from a link, the row and its states; the long link is not printed', { timeout: 150000 }, async () => {
  await reset({ on: true });
  const { ctx, page } = await signIn('owner');
  try {
    await openScreen(page);
    // One line: the name and the main button; "your own code" is a link until it is asked for.
    assert.deepStrictEqual(await page.locator('#pv-add').evaluate((f) => [...f.querySelectorAll('input, button')].map((el) => [el.tagName, el.id || el.type, el.getAttribute('placeholder') || el.textContent.trim()])), [
      ['INPUT', 'pv-name', 'اسم المدعو، مثلًا: منى'], ['BUTTON', 'button', 'كود من اختيارك'], ['BUTTON', 'submit', 'اعمل لينك دعوة'],
    ]);
    const line = await page.locator('#pv-add').evaluate((f) => [...f.querySelectorAll('input, button')].map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; }));
    assert.ok(Math.max(...line) - Math.min(...line) < 12, `one line on a computer: ${line.join(', ')}`);
    // No name: said in the page's words, nothing is sent.
    await page.click('#pv-add button[type=submit]');
    assert.strictEqual(await page.textContent('#pv-msg'), 'اكتب اسمه.');
    assert.strictEqual((await state()).people.length, 0);
    // A name and Enter: the invitation is made, its link copied, its row on top and marked.
    await page.fill('#pv-name', 'منى');
    await page.press('#pv-name', 'Enter');
    await page.waitForSelector('#tab-preview .pv-row');
    await waitToast(page, 'الدعوة جاهزة واللينك اتنسخ. ابعته على واتساب.');
    const mona = await person('منى');
    assert.ok(mona && mona.link.endsWith(`/?invite=${mona.code}`));
    assert.ok((await clipboard(page)) === mona.link, 'the link is on the clipboard');
    assert.strictEqual(await page.inputValue('#pv-name'), '', 'the box is ready for the next name');
    assert.strictEqual(await page.textContent('#pv-msg'), '');
    assert.strictEqual(plain(await page.textContent('#tab-preview .pv-h2')).replace(/\s+/g, ' '), 'المدعوين ١');
    const first = await row(page, 'منى').evaluate((el, code) => ({
      fresh: el.classList.contains('is-new'), avatar: el.querySelector('.na-avatar').textContent, name: el.querySelector('.pv-info b').textContent,
      tag: [el.querySelector('.pv-tag').textContent, el.querySelector('.pv-tag').classList.contains('amber')],
      codeShown: el.querySelector('.pv-info code').textContent === code, lineIsCodeOnly: el.querySelector('.pv-info small').textContent === `الكود: ${code}`,
    }), mona.code);
    assert.deepStrictEqual(first, { fresh: true, avatar: 'م', name: 'منى', tag: ['لسه ما فتحش اللينك', true], codeShown: true, lineIsCodeOnly: true });
    assert.deepStrictEqual(await rowButtons(page, 'منى'), ['واتساب', 'انسخ اللينك', 'وقّف الدخول', 'شيل']);
    // The long link is not printed anywhere on the screen: it is copied, or sent on WhatsApp with the person's name.
    const shown = await page.innerText('#tab-preview');
    assert.ok(!shown.includes('invite=') && !shown.includes(mona.link) && !/https?:\/\//.test(shown), 'no link in the words on screen');
    const wa = await row(page, 'منى').locator('a.pv-wa').evaluate((a) => [a.getAttribute('href'), a.target, a.rel]);
    assert.ok(wa[0].startsWith('https://wa.me/?text='), 'a WhatsApp link');
    assert.ok(decodeURIComponent(wa[0].split('?text=')[1]) === `أهلًا منى! دي دعوتك تشوف إبداع قبل الافتتاح: ${mona.link}`, 'the message names her and carries her link');
    assert.deepStrictEqual(wa.slice(1), ['_blank', 'noopener']);
    await shot(page, 'preview-one-desk-ar');

    // "Your own code": the link opens a box beside the name, which keeps what was typed.
    await page.fill('#pv-name', 'أستاذ خالد');
    await page.click('#tab-preview [data-pv-own]');
    assert.strictEqual(await page.inputValue('#pv-name'), 'أستاذ خالد');
    assert.deepStrictEqual(await page.locator('#pv-own').evaluate((el) => [el.placeholder, el.getAttribute('aria-label'), document.activeElement === el]), ['كود من ٦ لـ ٢٤ حرف إنجليزي أو رقم', 'كود من اختيارك', true]);
    assert.strictEqual(await page.locator('#tab-preview [data-pv-own]').count(), 0);
    await shot(page, 'preview-own-code-desk-ar');
    // Too short, and one that is taken: said under the line, nothing is made.
    await page.fill('#pv-own', 'ab');
    await page.click('#pv-add button[type=submit]');
    await page.waitForFunction(() => document.getElementById('pv-msg').textContent === 'الكود من ٦ لـ ٢٤ حرف إنجليزي أو رقم.');
    assert.strictEqual(await page.locator('#pv-msg').evaluate((el) => el.classList.contains('bad')), true);
    await page.fill('#pv-own', mona.code);
    await page.click('#pv-add button[type=submit]');
    await page.waitForFunction(() => document.getElementById('pv-msg').textContent === 'في حد واخد الكود ده. اختار كود تاني.');
    assert.strictEqual((await state()).people.length, 1);
    assert.strictEqual(await page.inputValue('#pv-name'), 'أستاذ خالد', 'the name stays through a refusal');
    // One of the test's own.
    const typed = ownCode();
    await page.fill('#pv-own', typed.toLowerCase());
    await page.click('#pv-add button[type=submit]');
    await page.waitForFunction(() => document.querySelectorAll('#tab-preview .pv-row').length === 2);
    const khaled = await person('أستاذ خالد');
    assert.ok(khaled.code === typed, 'the code typed, in capitals');
    assert.ok((await clipboard(page)) === khaled.link, 'the new link is on the clipboard');
    assert.deepStrictEqual(await page.$$eval('#tab-preview .pv-row .pv-info b', (els) => els.map((e) => e.textContent)), ['أستاذ خالد', 'منى'], 'the newest first');
    assert.strictEqual(await page.locator('#pv-own').count(), 0, 'the code box folds again');
    assert.strictEqual(await page.locator('#tab-preview [data-pv-own]').count(), 1);

    // Mona opens her link: «فتح اللينك», one visit, the last one's day.
    const visit = await fetch(`${srv.base}/?invite=${mona.code}`, { redirect: 'manual' });
    assert.strictEqual(visit.status, 303);
    await reopen(page);
    await page.waitForFunction(() => [...document.querySelectorAll('#tab-preview .pv-row .pv-tag')].some((x) => x.textContent === 'فتح اللينك'));
    const seen = await row(page, 'منى').evaluate((el) => [el.querySelector('.pv-tag').textContent, el.querySelector('.pv-tag').classList.contains('green'), el.querySelector('.pv-info small').textContent]);
    assert.deepStrictEqual(seen.slice(0, 2), ['فتح اللينك', true]);
    assert.ok(plain(seen[2]).startsWith(`الكود: ${mona.code}، `), 'the code first');
    assert.match(plain(seen[2]).slice(`الكود: ${mona.code}`.length), /^، زيارة واحدة، آخر زيارة [٠-٩]+ \S+$/);
    assert.strictEqual(await row(page, 'أستاذ خالد').locator('.pv-tag').textContent(), 'لسه ما فتحش اللينك');
    const again = await page.innerText('#tab-preview');
    assert.ok(!again.includes('invite=') && !/https?:\/\//.test(again));
    await shot(page, 'preview-rows-desk-ar');
    assert.strictEqual(await overflow(page), 0);
    await done(page, ctx, 'inviting');
  } catch (e) {
    await ctx.close();
    throw e;
  }
});

test('Private preview: each button on a row; stopping and removing ask in the page first', { timeout: 150000 }, async () => {
  await reset({ on: true, people: ['هبة', 'منى'] });
  const { ctx, page } = await signIn('owner');
  try {
    await openScreen(page);
    await page.waitForSelector('#tab-preview .pv-row');
    const mona = await person('منى');
    // «انسخ اللينك».
    await row(page, 'منى').locator('[data-pv-copy]').click();
    await waitToast(page, 'اللينك اتنسخ.');
    assert.ok((await clipboard(page)) === mona.link, 'her link is on the clipboard');
    // «وقّف الدخول» asks first; «إلغاء» leaves her in.
    await row(page, 'منى').locator('[data-pv-off]').click();
    assert.deepStrictEqual(await question(page), { title: 'توقّف دخول منى؟', text: 'اللينك بتاعه هيبطل يشتغل على طول، وتقدر ترجّعه بعدين.', answers: ['إلغاء', 'وقّف الدخول'] });
    await shot(page, 'preview-ask-off-desk-ar');
    await answer(page, 'no');
    assert.strictEqual((await person('منى')).off, false);
    // Yes: «متوقف», only «رجّع الدخول» and «شيل» left, and the answer offers «تراجع».
    await row(page, 'منى').locator('[data-pv-off]').click();
    await answer(page, 'ok');
    await waitToast(page, 'دخول منى اتوقف.');
    assert.strictEqual((await person('منى')).off, true);
    assert.deepStrictEqual(await row(page, 'منى').evaluate((el) => [el.classList.contains('is-off'), el.querySelector('.pv-tag').textContent]), [true, 'متوقف']);
    assert.deepStrictEqual(await rowButtons(page, 'منى'), ['رجّع الدخول', 'شيل']);
    assert.strictEqual(await page.textContent('#toast-root .toast .toast-action'), 'تراجع');
    await shot(page, 'preview-off-toast-desk-ar');
    await page.click('#toast-root .toast .toast-action');
    await waitToast(page, 'منى يقدر يدخل تاني.');
    assert.strictEqual((await person('منى')).off, false);
    assert.deepStrictEqual(await rowButtons(page, 'منى'), ['واتساب', 'انسخ اللينك', 'وقّف الدخول', 'شيل']);
    // «رجّع الدخول» on someone stopped: at once, no question.
    await row(page, 'منى').locator('[data-pv-off]').click();
    await answer(page, 'ok');
    await page.waitForFunction(() => document.querySelectorAll('#tab-preview .pv-row.is-off').length === 1);
    await row(page, 'منى').locator('[data-pv-off]').click();
    await page.waitForFunction(() => document.querySelectorAll('#tab-preview .pv-row.is-off').length === 0);
    assert.strictEqual(await page.locator('dialog[open]').count(), 0);
    assert.strictEqual((await person('منى')).off, false);

    // «شيل» asks first, and offers stopping instead.
    await row(page, 'منى').locator('[data-pv-remove]').click();
    assert.deepStrictEqual(await question(page), { title: 'تشيل دعوة منى؟', text: 'اللينك بتاعه هيبطل يشتغل على طول ومش هيرجع. لو عايز تدخّله تاني هتعمل له دعوة جديدة.', answers: ['وقّف الدخول بدل كده', 'إلغاء', 'شيل الدعوة'] });
    assert.strictEqual(await page.locator('dialog.cc-ask[open] [data-cc-ask="ok"]').evaluate((b) => b.classList.contains('btn-danger')), true);
    await shot(page, 'preview-ask-remove-desk-ar');
    await answer(page, 'no');
    assert.strictEqual((await state()).people.length, 2);
    // «وقّف الدخول بدل كده»: stopped, not removed.
    await clearToasts(page);
    await row(page, 'منى').locator('[data-pv-remove]').click();
    await answer(page, 'alt');
    await waitToast(page, 'دخول منى اتوقف.');
    assert.deepStrictEqual([(await state()).people.length, (await person('منى')).off], [2, true]);
    // Someone already stopped: the question has no "stop instead"; yes removes the invitation.
    await row(page, 'منى').locator('[data-pv-remove]').click();
    assert.deepStrictEqual((await question(page)).answers, ['إلغاء', 'شيل الدعوة']);
    await answer(page, 'ok');
    await waitToast(page, 'دعوة منى اتشالت.');
    await page.waitForFunction(() => document.querySelectorAll('#tab-preview .pv-row').length === 1);
    assert.deepStrictEqual((await state()).people.map((p) => p.name), ['هبة']);
    assert.strictEqual((await fetch(`${srv.base}/?invite=${mona.code}`, { redirect: 'manual' })).headers.get('location'), '/?code=wrong', 'her link is dead');
    // The last one removed: the empty state is back.
    await row(page, 'هبة').locator('[data-pv-remove]').click();
    await answer(page, 'ok');
    await page.waitForSelector('#tab-preview .na-empty');
    assert.strictEqual((await state()).people.length, 0);
    assert.strictEqual(await overflow(page), 0);
    await done(page, ctx, 'the row buttons');
  } catch (e) {
    await ctx.close();
    throw e;
  }
});

test('Private preview on a 360 px phone: nothing sideways, nothing to tap under 44 px, the last row clear of the bottom bar', { timeout: 150000 }, async () => {
  await reset({ on: true, people: ['هبة', 'أستاذ خالد', 'منى'] });
  await asOwner(`/api/admin/preview/people/${(await person('هبة')).id}`, 'PATCH', { off: true });
  await fetch(`${srv.base}/?invite=${(await person('منى')).code}`, { redirect: 'manual' });
  const { ctx, page } = await signIn('owner', { width: 360 });
  try {
    await openScreen(page);
    await page.waitForSelector('#tab-preview .pv-row');
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await small(page), []);
    await shot(page, 'preview-m360-ar');
    assert.deepStrictEqual(await page.$$eval('#tab-preview .pv-row .pv-tag', (els) => els.map((e) => e.textContent)), ['فتح اللينك', 'لسه ما فتحش اللينك', 'متوقف']);
    const shown = await page.innerText('#tab-preview');
    assert.ok(!shown.includes('invite=') && !/https?:\/\//.test(shown), 'no long link on a row');
    // The own-code box and an in-page question on the phone.
    await page.click('#tab-preview [data-pv-own]');
    await page.waitForSelector('#pv-own');
    assert.deepStrictEqual(await small(page), []);
    assert.strictEqual(await overflow(page), 0);
    await row(page, 'منى').locator('[data-pv-remove]').click();
    await page.waitForSelector('dialog.cc-ask[open]');
    assert.deepStrictEqual(await small(page), []);
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'preview-ask-remove-m360-ar');
    await answer(page, 'no');
    await row(page, 'منى').locator('[data-pv-off]').click();
    await answer(page, 'ok');
    await waitToast(page, 'دخول منى اتوقف.');
    assert.deepStrictEqual(await small(page), [], 'the toast\'s «تراجع» too');
    assert.strictEqual(await overflow(page), 0);
    // The last row's buttons, scrolled to the end, are above the phone's bottom bar.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(150);
    const clear = await page.evaluate(() => {
      const rows = document.querySelectorAll('#tab-preview .pv-row');
      return [rows[rows.length - 1].getBoundingClientRect().bottom, document.getElementById('na-bottom').getBoundingClientRect().top];
    });
    assert.ok(clear[0] <= clear[1], `the last row (${clear[0]}) is above the bar (${clear[1]})`);
    await shot(page, 'preview-m360-end-ar');
    await done(page, ctx, 'phone');
  } catch (e) {
    await ctx.close();
    throw e;
  }
});

test('Private preview in English: the same screen in English words', { timeout: 120000 }, async () => {
  await reset({ on: true, people: ['Mona'] });
  const { ctx, page } = await signIn('owner', { lang: 'en' });
  try {
    await openScreen(page);
    await page.waitForSelector('#tab-preview .pv-row');
    assert.strictEqual(await page.textContent('#dash-title'), 'Private preview');
    assert.strictEqual(await page.textContent('#tab-preview .pv-lead'), 'Whether the site is private or open to everyone, and who is invited before it opens. Each person has a link of their own.');
    assert.deepStrictEqual(await stateCard(page), {
      label: 'The site is now', value: 'Private: invited people only',
      means: 'Only invited people (and you and the team) can open it. Everyone else sees an "Opening soon" page, and Google does not list it.',
      button: 'Open the site to everyone',
    });
    assert.strictEqual(await page.getAttribute('#pv-name', 'placeholder'), 'Their name, e.g. Mona');
    assert.strictEqual((await page.textContent('#pv-add button[type=submit]')).trim(), 'Make an invitation link');
    assert.strictEqual(await page.textContent('#tab-preview [data-pv-own]'), 'Choose the code yourself');
    assert.strictEqual(await row(page, 'Mona').locator('.pv-tag').textContent(), 'Has not opened it yet');
    assert.deepStrictEqual(await rowButtons(page, 'Mona'), ['WhatsApp', 'Copy the link', 'Turn off', 'Remove']);
    await shot(page, 'preview-desk-en');
    await page.click('#tab-preview [data-pv-switch]');
    assert.deepStrictEqual(await question(page), { title: 'Open the site to everyone now?', text: 'Anyone with the address will be able to see the site and order, and Google can list it.', answers: ['Cancel', 'Open the site to everyone'] });
    await answer(page, 'no');
    await row(page, 'Mona').locator('[data-pv-off]').click();
    assert.strictEqual((await question(page)).title, 'Turn off Mona\'s access?');
    await answer(page, 'ok');
    await waitToast(page, 'Mona\'s access is turned off.');
    assert.strictEqual(await page.textContent('#toast-root .toast .toast-action'), 'Undo');
    assert.strictEqual(await row(page, 'Mona').locator('.pv-tag').textContent(), 'Turned off');
    assert.strictEqual(await overflow(page), 0);
    await done(page, ctx, 'English');
  } catch (e) {
    await ctx.close();
    throw e;
  }
});

test('Private preview: only who src/roles.js gives "preview" sees the screen and may read the invitations', { timeout: 150000 }, async () => {
  await reset({ on: true, people: ['منى'] });
  assert.deepStrictEqual(roles.ROLES.filter((r) => roles.ROLE_PERMS[r].includes('preview')), ['owner'], 'Management only, today');
  for (const role of Object.keys(TEAM)) {
    const may = roles.ROLE_PERMS[role].includes('preview');
    const api = await call('/api/admin/preview', 'GET', null, tokens[role]);
    assert.strictEqual(api.ok, may, `${role}: reading the invitations`);
    if (!may) assert.ok(!/invite=/.test(await api.text()), `${role}: no link in the refusal`);
    assert.strictEqual((await call('/api/admin/preview/people', 'POST', { name: 'X' }, tokens[role])).status === 201, may, `${role}: inviting`);
    const { ctx, page } = await signIn(role);
    const asked = [];
    page.on('request', (r) => { if (r.url().includes('/api/admin/preview')) asked.push(r.url()); });
    await page.waitForTimeout(400);
    assert.deepStrictEqual(await page.evaluate(() => [document.querySelector('#na-nav [data-tab="preview"]').hidden, document.getElementById('tab-preview').hidden, document.getElementById('tab-preview').innerHTML]), may ? [false, true, ''] : [true, true, ''], `${role}: the menu`);
    if (!may) assert.deepStrictEqual(asked, [], `${role}: the page never asks for the invitations`);
    await done(page, ctx, role);
  }
  // Management: in the menu, and the screen opens.
  const { ctx, page } = await signIn('owner');
  assert.strictEqual(await page.evaluate(() => document.querySelector('#na-nav [data-tab="preview"]').hidden), false);
  await openScreen(page);
  await page.waitForSelector('#tab-preview .pv-row');
  await done(page, ctx, 'Management');
});
