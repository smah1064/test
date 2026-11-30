'use strict';

// Rights requests in the dashboard's new layout (the approved redesign, QA #67 stage 5), on a real server with two
// requests (one sent through the real /rights form about a ready design, one sent to its API with HTML typed in every
// box) and an Operations member made through the Team API:
// - Management: the purpose line, the chips «مفتوحة / خلصت / الكل» and the menu's badge; a card's parts in order (what
//   they wrote, the rights holder, the link, the contact) with «إيميل», «اتصال» and «واتساب» as real links; the one-line
//   note (saved when its box is left); «علّم إنه خلص» with «تراجع»; «افتحه تاني»; «افتح التصميم في «تصميمات جاهزة»».
// - Operations: no way into Ready designs, and the line that says Management pauses the design. No money for anyone.
// - Empty states; what a requester typed shows as plain text; a computer (1366 px) and a 360 px phone; English once.
// No browser boxes, no page errors, no sideways scroll, nothing to tap under 44 px on the phone.
// RT_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.RT_SHOTS || '';
let srv;
let browser;
let ownerToken;
let designId;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token = ownerToken) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const requests = async () => (await asOwner('/api/admin/takedowns'));
const byName = async (name) => (await requests()).takedowns.find((x) => x.name === name);

const OPS = { username: 'ahmed', name: 'أحمد', password: 'ahmed-long-password' };
const LAILA = { name: 'ليلى حسن', contact: 'laila@example.com، 01001234567', owner: 'استوديو ليلى للرسم', details: 'الرسمة دي من شغلي ومنشورة على صفحتي من سنة ٢٠٢٤.\nياريت تشيلوها من الموقع.' };
// (HTML in every box: it must show as the text it is.)
const EVIL = { name: '<b>Evil</b>', contact: '<i>evil@example.com</i> "><img src=x onerror="window.__xss=1">', owner: '<img src=x onerror="window.__xss=1">', link: 'javascript:window.__xss=1', details: '<script>window.__xss=1</script> please remove <u>this</u> design' };

async function context({ lang = 'ar', width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  return ctx;
}
async function signIn(who, opts = {}) {
  const ctx = await context(opts);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (The browser's own confirm / prompt / alert boxes: none on this screen. Counted, and dismissed so nothing hangs.)
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', OPS.username);
  await page.fill('#password', who === 'owner' ? 'secret' : OPS.password);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
/** Controls on screen (in the screen, an open dialog, a toast) shorter than 44 px. */
const small = (page) => page.evaluate(() => {
  const els = [...document.querySelectorAll('#tab-rights :is(button, a, input, select, summary), dialog[open] :is(button, input, select), #toast-root button')];
  return els.filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && r.height < 44; })
    .map((el) => `${el.tagName.toLowerCase()}.${el.className}: ${Math.round(el.getBoundingClientRect().height)} "${(el.textContent || el.value || '').trim().slice(0, 30)}"`);
});
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}
async function waitToast(page, text) {
  await page.waitForFunction((s) => [...document.querySelectorAll('#toast-root .toast')].some((x) => x.textContent.includes(s)), text, { timeout: 10000 });
}
/** Text without the direction marks numbers carry. */
const plain = (s) => String(s == null ? '' : s).replace(/[\u200e\u200f\u2066-\u2069]/g, '');
const chips = (page) => page.$$eval('#tab-rights .na-chip', (els) => els.map((c) => [c.dataset.tkView, c.getAttribute('aria-pressed'), c.textContent.trim()]));
const card = (page, name) => page.locator('#tab-rights .tk-item', { hasText: name });
async function done(page, ctx, label) {
  assert.deepStrictEqual(page.boxes, [], `${label}: no browser boxes`);
  assert.deepStrictEqual(page.errors, [], `${label}: no page errors`);
  await ctx.close();
}
/** Every request open again and without a note (each test starts from the same list). */
async function allOpen() {
  for (const r of (await requests()).takedowns) await asOwner(`/api/admin/takedowns/${r.id}`, 'PATCH', { status: 'new', note: '' });
}

test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const made = await asOwner('/api/admin/staff', 'POST', { name: OPS.name, username: OPS.username, roles: ['operations'] });
  const setup = await post('/api/admin/setup', { token: new URL(made.setupLink, srv.base).searchParams.get('setup'), password: OPS.password });
  assert.strictEqual(setup.status, 200, await setup.clone().text());
  designId = (await asOwner('/api/admin/library')).designs[0].id;
  // The hostile one first (the older of the two), to the form's own API.
  assert.strictEqual((await post('/api/takedown', EVIL)).status, 201);
  // The other through the real public form, as a rights holder sends it.
  const ctx = await context();
  const page = await ctx.newPage();
  await page.goto(`${srv.base}/rights`);
  await page.fill('#tk-name', LAILA.name);
  await page.fill('#tk-contact', LAILA.contact);
  await page.fill('#tk-owner', LAILA.owner);
  await page.fill('#tk-link', `ebda3.me/design?id=${designId}`);
  await page.fill('#tk-details', LAILA.details);
  await page.click('#tk-form button[type=submit]');
  await page.waitForSelector('#tk-done:not([hidden])');
  await ctx.close();
  assert.strictEqual((await requests()).open, 2);
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('Rights requests, Management: the purpose line, chips and badge; a card with real contact links; typed HTML stays text', { timeout: 120000 }, async () => {
  await allOpen();
  const { ctx, page } = await signIn('owner');
  try {
    await goTab(page, 'rights');
    await page.waitForSelector('#tab-rights .tk-item');
    assert.strictEqual(plain(await page.textContent('#dash-title')), 'طلبات الحقوق');
    assert.strictEqual(plain(await page.textContent('#tab-rights .tk-lead')), 'حد بيقول إن تصميم بيستخدم شغله أو اللوجو بتاعه من غير إذن. راجع التصميم ورد عليه، وبعدين علّم الطلب إنه خلص.');
    assert.deepStrictEqual(await chips(page), [['open', 'true', 'مفتوحة٢'], ['done', 'false', 'خلصت٠'], ['all', 'false', 'الكل']]);
    assert.deepStrictEqual(await page.evaluate(() => { const b = document.getElementById('tk-count'); return [b.hidden, b.textContent, b.title]; }), [false, '٢', 'طلبين مفتوحين']);
    assert.deepStrictEqual(await page.$$eval('#tab-rights .tk-item .tk-name', (els) => els.map((e) => e.textContent)), [LAILA.name, EVIL.name], 'the newest first');
    await shot(page, 'rights-desk-ar');

    // A card: the state and who, then what they wrote, then the rights holder, the link and the contact, the buttons,
    // the one-line note and the main button.
    const laila = card(page, LAILA.name);
    const parts = await laila.evaluate((el) => ({
      order: [...el.children].map((c) => c.className.split(' ').find((x) => x.startsWith('tk-'))),
      tag: el.querySelector('.tk-state').textContent,
      when: el.querySelector('.tk-when').textContent,
      details: el.querySelector('.tk-details').textContent,
      facts: [...el.querySelectorAll('.tk-facts > div')].map((d) => [d.querySelector('dt').textContent, d.querySelector('dd').textContent]),
      acts: [...el.querySelectorAll('.tk-acts > *')].map((a) => [a.tagName, a.textContent.trim(), a.getAttribute('href'), a.getAttribute('target')]),
      link: [...el.querySelectorAll('.tk-facts a')].map((a) => [a.getAttribute('href'), a.target, a.rel]),
      note: [el.querySelector('.tk-decide input').type, el.querySelector('.tk-decide input').placeholder, el.querySelector('.tk-decide input').getAttribute('aria-label')],
      main: el.querySelector('.tk-decide button').textContent.trim(),
    }));
    assert.deepStrictEqual(parts.order, ['tk-head', 'tk-details', 'tk-facts', 'tk-acts', 'tk-decide', 'tk-msg']);
    assert.strictEqual(parts.tag, 'مفتوح');
    assert.match(plain(parts.when), /^اتبعت /);
    assert.strictEqual(parts.details, LAILA.details, 'what they wrote, with its lines');
    assert.deepStrictEqual(parts.facts, [['صاحب الحق', LAILA.owner], ['الرابط', `ebda3.me/design?id=${designId}`], ['التواصل', LAILA.contact]]);
    assert.deepStrictEqual(parts.acts, [
      ['A', 'إيميل', 'mailto:laila@example.com', null],
      ['A', 'اتصال', 'tel:+201001234567', null],
      ['A', 'واتساب', 'https://wa.me/201001234567', '_blank'],
      ['BUTTON', 'افتح التصميم في «تصميمات جاهزة»', null, null],
    ]);
    assert.deepStrictEqual(parts.link, [[`https://ebda3.me/design?id=${designId}`, '_blank', 'noopener noreferrer nofollow']]);
    assert.deepStrictEqual(parts.note, ['text', 'ملاحظتك (الفريق بس اللي بيشوفها)', 'ملاحظتك']);
    assert.strictEqual(parts.main, 'علّم إنه خلص');

    // What a requester typed is text: no element of theirs, no script run, and only links built by the page.
    const safe = await page.evaluate(() => ({
      xss: window.__xss || 0,
      own: document.querySelectorAll('#tab-rights :is(i, u, img, script, iframe, object, embed), #tab-rights .tk-item b:not(.tk-name), #tab-rights .tk-name :not(bdi)').length,
      hrefs: [...document.querySelectorAll('#tab-rights a')].map((a) => a.getAttribute('href')),
      handlers: [...document.querySelectorAll('#tab-rights *')].filter((el) => [...el.attributes].some((a) => /^on/i.test(a.name))).length,
      text: document.getElementById('tab-rights').innerText,
    }));
    assert.strictEqual(safe.xss, 0);
    assert.strictEqual(safe.own, 0, 'nothing typed became an element');
    assert.strictEqual(safe.handlers, 0);
    for (const h of safe.hrefs) assert.match(h, /^(https?:\/\/|mailto:[^<>"\s]+$|tel:\+\d+$|https:\/\/wa\.me\/\d+$)/, h);
    assert.ok(!safe.hrefs.some((h) => /^javascript:/i.test(h)));
    for (const typed of [EVIL.name, EVIL.owner, EVIL.link, EVIL.details, '<i>evil@example.com</i>']) assert.ok(safe.text.includes(typed), `shown as typed: ${typed}`);
    const evil = card(page, 'please remove');
    assert.deepStrictEqual(await evil.locator('.tk-facts dt').allTextContents(), ['صاحب الحق', 'الرابط أو الطلب', 'التواصل'], 'not an address: named as it is');
    assert.strictEqual(await evil.locator('.tk-facts a').count(), 0, 'a script address is never a link');
    assert.strictEqual(await evil.locator('[data-tk-design]').count(), 0);
    // No money on this screen.
    assert.doesNotMatch(safe.text, /ج\.م|EGP|جنيه/);
    assert.strictEqual(await overflow(page), 0);
    await done(page, ctx, 'Management, the list');
  } catch (e) {
    await ctx.close();
    throw e;
  }
});

test('Rights requests, Management: the note, «علّم إنه خلص» with «تراجع», «افتحه تاني», the chips, into Ready designs', { timeout: 150000 }, async () => {
  await allOpen();
  const { ctx, page } = await signIn('owner');
  try {
    await goTab(page, 'rights');
    await page.waitForSelector('#tab-rights .tk-item');
    const id = (await byName(LAILA.name)).id;
    // The note alone: saved when its box is left; the request stays open.
    await page.fill(`#tk-note-${id}`, 'كلمت صاحبة الرسمة');
    await page.press(`#tk-note-${id}`, 'Tab');
    await page.waitForFunction((i) => document.querySelector(`#tk-${i} .tk-msg`).textContent === 'الملاحظة اتحفظت.', id);
    assert.deepStrictEqual([(await byName(LAILA.name)).note, (await byName(LAILA.name)).status], ['كلمت صاحبة الرسمة', 'new']);
    assert.strictEqual(await page.locator(`#tk-${id}`).count(), 1, 'the card stays where it is');
    // Enter saves it too.
    await page.fill(`#tk-note-${id}`, 'وقّفت التصميم ورديت عليها');
    await page.press(`#tk-note-${id}`, 'Enter');
    for (let i = 0; i < 60 && (await byName(LAILA.name)).note !== 'وقّفت التصميم ورديت عليها'; i++) await page.waitForTimeout(50);
    assert.strictEqual((await byName(LAILA.name)).note, 'وقّفت التصميم ورديت عليها');

    // «علّم إنه خلص»: the card leaves «مفتوحة», the badge follows, and the answer offers «تراجع».
    await page.click(`#tk-${id} [data-tk-status="done"]`);
    await waitToast(page, 'اتعلّم إنه خلص.');
    await page.waitForSelector(`#tk-${id}`, { state: 'detached' });
    assert.deepStrictEqual(await chips(page), [['open', 'true', 'مفتوحة١'], ['done', 'false', 'خلصت١'], ['all', 'false', 'الكل']]);
    assert.strictEqual(await page.textContent('#tk-count'), '١');
    assert.deepStrictEqual([(await byName(LAILA.name)).status, (await byName(LAILA.name)).note], ['done', 'وقّفت التصميم ورديت عليها']);
    assert.strictEqual(await page.textContent('#toast-root .toast .toast-action'), 'تراجع');
    await shot(page, 'rights-done-toast-desk-ar');
    await page.click('#toast-root .toast .toast-action');
    await page.waitForSelector(`#tk-${id}.is-open`);
    await waitToast(page, 'الطلب اتفتح تاني.');
    assert.strictEqual(await page.textContent('#tk-count'), '٢');
    assert.strictEqual((await byName(LAILA.name)).status, 'new');
    assert.strictEqual(await page.inputValue(`#tk-note-${id}`), 'وقّفت التصميم ورديت عليها', 'the note stays');

    // «خلصت»: nothing yet; then the handled one, with «افتحه تاني».
    await page.click('#tab-rights [data-tk-view="done"]');
    assert.deepStrictEqual(await page.locator('#tab-rights .na-empty').evaluate((el) => [el.querySelector('b').textContent, el.querySelector('span') ? el.querySelector('span').textContent : '']), ['مفيش طلبات هنا', '']);
    await page.click('#tab-rights [data-tk-view="open"]');
    await page.click(`#tk-${id} [data-tk-status="done"]`);
    await page.waitForSelector(`#tk-${id}`, { state: 'detached' });
    await page.click('#tab-rights [data-tk-view="done"]');
    await page.waitForSelector(`#tk-${id}.is-done`);
    assert.strictEqual(await page.textContent(`#tk-${id} .tk-state`), 'خلص');
    assert.match(plain(await page.textContent(`#tk-${id} .tk-when`)), /^اتبعت .+، خلص /);
    assert.strictEqual((await page.textContent(`#tk-${id} .tk-decide button`)).trim(), 'افتحه تاني');
    await shot(page, 'rights-handled-desk-ar');
    // «الكل»: both.
    await page.click('#tab-rights [data-tk-view="all"]');
    assert.strictEqual(await page.locator('#tab-rights .tk-item').count(), 2);
    assert.deepStrictEqual(await page.$$eval('#tab-rights .tk-item', (els) => els.map((e) => e.classList.contains('is-done'))), [true, false]);
    await page.click(`#tk-${id} [data-tk-status="new"]`);
    await waitToast(page, 'الطلب اتفتح تاني.');
    await page.waitForSelector(`#tk-${id}.is-open`);
    assert.strictEqual((await byName(LAILA.name)).status, 'new');

    // Every request handled: «مفتوحة» says so, and the badge goes.
    for (const r of (await requests()).takedowns) await asOwner(`/api/admin/takedowns/${r.id}`, 'PATCH', { status: 'done' });
    await goTab(page, 'today');
    await goTab(page, 'rights');
    await page.click('#tab-rights [data-tk-view="open"]');
    await page.waitForSelector('#tab-rights .na-empty');
    assert.deepStrictEqual(await page.locator('#tab-rights .na-empty').evaluate((el) => [el.querySelector('b').textContent, el.querySelector('span').textContent]), ['مفيش طلبات مفتوحة', 'كل الطلبات اتردّ عليها.']);
    assert.strictEqual(await page.evaluate(() => document.getElementById('tk-count').hidden), true);
    await shot(page, 'rights-none-open-desk-ar');
    await allOpen();

    // «افتح التصميم في «تصميمات جاهزة»»: Ready designs opens on that design.
    await goTab(page, 'today');
    await goTab(page, 'rights');
    await page.waitForSelector(`#tk-${id} [data-tk-design]`);
    await page.click(`#tk-${id} [data-tk-design]`);
    await page.waitForSelector('#tab-library:not([hidden])');
    assert.strictEqual(await page.inputValue('#lib-q'), designId);
    assert.strictEqual(await page.evaluate(() => document.getElementById('tab-rights').hidden), true);
    await done(page, ctx, 'Management, the actions');
  } catch (e) {
    await ctx.close();
    throw e;
  }
});

test('Rights requests, Operations: no way into Ready designs, the line about Management, the same actions', { timeout: 120000 }, async () => {
  await allOpen();
  const { ctx, page } = await signIn('ops');
  try {
    const asked = [];
    page.on('request', (r) => { if (/\/api\/admin\/library(\?|$)/.test(r.url())) asked.push(r.url()); });
    await goTab(page, 'rights');
    await page.waitForSelector('#tab-rights .tk-item');
    assert.strictEqual(plain(await page.textContent('#tab-rights .tk-lead')), 'حد بيقول إن تصميم بيستخدم شغله أو اللوجو بتاعه من غير إذن. راجع الرابط ورد عليه؛ الإدارة هي اللي بتوقّف التصميم.');
    const laila = card(page, LAILA.name);
    assert.strictEqual(await page.locator('#tab-rights [data-tk-design]').count(), 0, 'no way into Ready designs');
    assert.deepStrictEqual(await laila.locator('.tk-acts > *').allTextContents().then((a) => a.map((x) => x.trim())), ['إيميل', 'اتصال', 'واتساب']);
    assert.strictEqual(plain(await laila.locator('.tk-mgmt').textContent()), 'لو معاه حق: اطلب من الإدارة توقّف التصميم أو تمسحه قبل ما تعلّم الطلب إنه خلص.');
    assert.deepStrictEqual(await laila.evaluate((el) => [...el.children].map((c) => c.className.split(' ').find((x) => x.startsWith('tk-')))), ['tk-head', 'tk-details', 'tk-facts', 'tk-acts', 'tk-mgmt', 'tk-decide', 'tk-msg'], 'the line stands just above the note and the button');
    assert.strictEqual(await card(page, 'please remove').locator('.tk-mgmt').count(), 0, 'only where the request names a design of the site');
    assert.strictEqual(await page.evaluate(() => document.querySelector('#na-nav [data-tab="library"]').hidden), true);
    assert.deepStrictEqual(asked, [], 'the page does not ask for the designs');
    assert.doesNotMatch(await page.innerText('#tab-rights'), /ج\.م|EGP|جنيه/, 'no money');
    await shot(page, 'rights-operations-desk-ar');
    // Operations handles requests too: handled, and back.
    const id = (await byName(LAILA.name)).id;
    await page.click(`#tk-${id} [data-tk-status="done"]`);
    await waitToast(page, 'اتعلّم إنه خلص.');
    assert.strictEqual((await byName(LAILA.name)).status, 'done');
    await page.click('#toast-root .toast .toast-action');
    await page.waitForSelector(`#tk-${id}.is-open`);
    assert.strictEqual((await byName(LAILA.name)).status, 'new');
    assert.strictEqual(await overflow(page), 0);
    await done(page, ctx, 'Operations');
  } catch (e) {
    await ctx.close();
    throw e;
  }
});

test('Rights requests on a 360 px phone: nothing sideways, nothing to tap under 44 px, the last button clear of the bottom bar', { timeout: 120000 }, async () => {
  await allOpen();
  const { ctx, page } = await signIn('owner', { width: 360 });
  try {
    await goTab(page, 'rights');
    await page.waitForSelector('#tab-rights .tk-item');
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await small(page), []);
    await shot(page, 'rights-m360-ar');
    // The last card's main button, scrolled to the end, is above the phone's bottom bar.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(150);
    const clear = await page.evaluate(() => {
      const btns = document.querySelectorAll('#tab-rights .tk-decide button');
      return [btns[btns.length - 1].getBoundingClientRect().bottom, document.getElementById('na-bottom').getBoundingClientRect().top];
    });
    assert.ok(clear[0] <= clear[1], `the last button (${clear[0]}) is above the bar (${clear[1]})`);
    await shot(page, 'rights-m360-end-ar');
    // Handled on the phone: the toast's «تراجع» is big enough to tap; the empty state under «خلصت» before it.
    const id = (await byName(EVIL.name)).id;
    await page.click(`#tk-${id} [data-tk-status="done"]`);
    await waitToast(page, 'اتعلّم إنه خلص.');
    assert.deepStrictEqual(await small(page), []);
    assert.strictEqual(await overflow(page), 0);
    await page.click('#toast-root .toast .toast-action');
    await page.waitForSelector(`#tk-${id}.is-open`);
    await page.click('#tab-rights [data-tk-view="all"]');
    assert.strictEqual(await page.locator('#tab-rights .tk-item').count(), 2);
    assert.strictEqual(await overflow(page), 0);
    await done(page, ctx, 'phone');
  } catch (e) {
    await ctx.close();
    throw e;
  }
});

test('Rights requests in English: the same screen in English words', { timeout: 120000 }, async () => {
  await allOpen();
  const { ctx, page } = await signIn('owner', { lang: 'en' });
  try {
    await goTab(page, 'rights');
    await page.waitForSelector('#tab-rights .tk-item');
    assert.strictEqual(await page.textContent('#dash-title'), 'Rights requests');
    assert.strictEqual(await page.textContent('#tab-rights .tk-lead'), 'Someone says a design uses their work or logo without permission. Check the design and reply, then mark the request handled.');
    assert.deepStrictEqual(await chips(page), [['open', 'true', 'Open2'], ['done', 'false', 'Handled0'], ['all', 'false', 'All']]);
    assert.strictEqual(await page.getAttribute('#tk-count', 'title'), '2 open requests');
    const laila = card(page, LAILA.name);
    assert.strictEqual(await laila.locator('.tk-state').textContent(), 'Open');
    assert.deepStrictEqual(await laila.locator('.tk-facts dt').allTextContents(), ['Rights holder', 'Link', 'Contact']);
    assert.deepStrictEqual((await laila.locator('.tk-acts > *').allTextContents()).map((x) => x.trim()), ['Email', 'Call', 'WhatsApp', 'Open the design in Ready designs']);
    assert.strictEqual(await laila.locator('.tk-decide input').getAttribute('placeholder'), 'Your note (only the team sees it)');
    assert.strictEqual((await laila.locator('.tk-decide button').textContent()).trim(), 'Mark handled');
    await shot(page, 'rights-desk-en');
    await laila.locator('[data-tk-status="done"]').click();
    await waitToast(page, 'Marked handled.');
    assert.strictEqual(await page.textContent('#toast-root .toast .toast-action'), 'Undo');
    await page.click('#toast-root .toast .toast-action');
    await waitToast(page, 'The request is open again.');
    assert.strictEqual(await overflow(page), 0);
    await done(page, ctx, 'English');
  } catch (e) {
    await ctx.close();
    throw e;
  }
});

test('Rights requests with nothing sent yet: a friendly empty state, on a computer and a phone', { timeout: 120000 }, async () => {
  // (A server of its own, with no requests at all.)
  const all = srv;
  srv = await startServer();
  try {
    for (const width of [1366, 360]) {
      const { ctx, page } = await signIn('owner', { width });
      await goTab(page, 'rights');
      await page.waitForSelector('#tab-rights .na-empty');
      assert.deepStrictEqual(await page.locator('#tab-rights .na-empty').evaluate((el) => [el.querySelector('b').textContent, el.querySelector('span').textContent]), ['مفيش طلبات حقوق', 'لما حد يبعت طلب من صفحة «الحقوق وطلبات الإزالة» في الموقع هيظهر هنا.']);
      assert.deepStrictEqual(await chips(page), [['open', 'true', 'مفتوحة٠'], ['done', 'false', 'خلصت٠'], ['all', 'false', 'الكل']]);
      assert.strictEqual(await page.evaluate(() => document.getElementById('tk-count').hidden), true);
      assert.strictEqual(await overflow(page), 0);
      if (width < 1000) assert.deepStrictEqual(await small(page), []);
      await shot(page, `rights-empty-${width < 1000 ? 'm360' : 'desk'}-ar`);
      await done(page, ctx, `empty, ${width}`);
    }
  } finally {
    await srv.close();
    srv = all;
  }
});
