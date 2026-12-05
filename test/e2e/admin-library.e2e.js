'use strict';

// Ready designs in the dashboard's new layout (owner's approved redesign, QA #67 stage 4), on a real server with the
// site's own 700+ designs, four of them paused, three removed, a Catalogue team (كريم, منى) made through the Team API
// and one change by منى waiting for Management:
// - Management: one toolbar (search, «ارفع تصميمات (ملف مضغوط)», «+ تصميم جاهز»), each button opening its own form;
//   the state chips; the filters with the new product filter (the whole list, not only the 50 drawn); a gallery of
//   tiles 50 at a time («ظاهر ٥٠ من ٧٣١ تصميم»); a tile's picture (420 px, tap = bigger), name, theme, state, one
//   main button and "⋯"; tick several → the bar → the question in the page → the answer with «تراجع»;
//   «علّم على الكل (n)» then one question for all of them; «الممسوحة» with its line; «إعداد العرض» behind its quiet
//   button; a share link added; a zip uploaded, checked (its report of what was left out) and published; another
//   discarded, asked in the page.
// - Catalogue: the line that says changes go to Management, the sentence added to every question, a change sent
//   (nothing changes on the site, the tile says it waits, the line counts it), no «إعداد العرض».
// Management in Arabic and English on a computer (1366 px) and both roles in Arabic on a 360 px phone: no browser
// boxes, no page errors, no sideways scroll (the parts' own widths too), nothing to tap under 44 px on the phone, and
// a tile's "⋯" list never cut off or under the bar. LIB_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.LIB_SHOTS || '';
let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

const PEOPLE = {
  catalogue: { username: 'karim', name: 'Karim كريم', roles: ['catalogue'] },
  mona: { username: 'mona', name: 'Mona منى', roles: ['catalogue'] },
};
const password = (role) => `${PEOPLE[role].username}-long-password`;
const tokens = {};
async function addMember(role) {
  const p = PEOPLE[role];
  const r = await asOwner('/api/admin/staff', 'POST', { name: p.name, username: p.username, roles: p.roles });
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  const done = await post('/api/admin/setup', { token, password: password(role) });
  assert.strictEqual(done.status, 200, await done.clone().text());
  tokens[role] = (await (await post('/api/admin/login', { username: p.username, password: password(role) })).json()).token;
}
/** The designs as the server has them now (removed ones too). */
const designs = async () => (await asOwner('/api/admin/library')).designs;
const design = async (id) => (await designs()).find((d) => d.id === id);
const stateOf = (d) => (d.deleted ? 'deleted' : d.hidden ? 'paused' : !d.products.length ? 'none' : 'live');
const waitingCount = async () => (await asOwner('/api/admin/approvals?status=pending')).approvals.filter((a) => a.status === 'pending' && /^\/api\/admin\/library/.test(a.path)).length;

// ---------- Arabic as the page writes it ----------
const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[d]);
const form = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many');
const designsAr = (n) => ({ one: 'تصميم واحد', two: 'تصميمين', few: `${ar(n)} تصميمات`, many: `${ar(n)} تصميم` }[form(n)]);
/** Text without the direction marks numbers carry (RLM, LRM, isolates), spaces tidied. */
const plain = (s) => String(s == null ? '' : s).replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();

/** A zip (deflate) of { name, data } files. */
function makeZip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8');
    const raw = Buffer.isBuffer(f.data) ? f.data : Buffer.from(f.data);
    const packed = zlib.deflateRawSync(raw);
    const crc = zlib.crc32(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, name, packed);
    centrals.push(central, name);
    offset += 30 + name.length + packed.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

const S = { paused: [], removed: [], monaAsked: '', total: 0, seed: new Set() };
test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  const all = await designs();
  assert.ok(all.length > 700, `the site's own designs: ${all.length}`);
  // (from the end of the list: the first tiles, the ones the tests tick, stay as they are)
  const tail = all.filter((d) => !d.licensed).slice(-12);
  S.removed = tail.slice(0, 3).map((d) => d.id);
  S.paused = tail.slice(3, 7).map((d) => d.id);
  S.monaAsked = tail[8].id;
  await asOwner('/api/admin/library', 'PATCH', { ids: S.removed, deleted: true });
  await asOwner('/api/admin/library', 'PATCH', { ids: S.paused, hidden: true });
  // منى asks to pause one design: it waits for Management.
  const asked = await call(`/api/admin/library/${encodeURIComponent(S.monaAsked)}`, 'PATCH', { hidden: true }, tokens.mona);
  assert.strictEqual(asked.status, 202, await asked.clone().text());
  S.total = all.length - S.removed.length;
  S.seed = new Set(all.map((d) => d.id));
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(role, { lang = 'ar', width = 1366, mobile = width < 1000 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (The browser's own confirm / prompt boxes: none on this screen. Counted, and dismissed so nothing hangs.)
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  if (role !== 'owner') await page.fill('#username', PEOPLE[role].username);
  await page.fill('#password', role === 'owner' ? 'secret' : password(role));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
async function openLibrary(page) {
  await goTab(page, 'library');
  await page.waitForSelector('#lib-list .rd-tile');
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
/**
 * Parts of the screen that stick out of it sideways. (With a phone's settings the browser widens the page to fit what
 * sticks out, so the page's own width can look right when it isn't: each part is measured too.) The chips and the
 * filters are one line that slides on a phone: what is inside them is theirs.
 */
const stickingOut = (page) => page.evaluate(() => {
  const w = document.documentElement.clientWidth;
  const out = [];
  for (const el of document.querySelectorAll('#tab-library *, #toast-root *, dialog[open], dialog[open] *')) {
    if (el.closest('#lib-chips, .rd-filters') && !el.matches('#lib-chips, .rd-filters')) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (r.left < -0.5 || r.right > w + 0.5) out.push(`${el.tagName.toLowerCase()}#${el.id}.${String(el.className).slice(0, 40)}: ${Math.round(r.left)}..${Math.round(r.right)} of ${w}`);
  }
  return out.slice(0, 8);
});
/** Things to tap on screen (the screen, its "⋯" list, an open question, a message) smaller than 44 px. A tick box counts with its label. */
const small = (page) => page.evaluate(() => {
  const sel = '#tab-library :is(button, a.btn, input:not([type=checkbox]):not([type=hidden]):not([type=file]), select, label.rd-tick, label.rd-pickall, label.rd-switch, label.check), dialog[open] :is(button, input:not([type=hidden]), select), #toast-root button';
  return [...document.querySelectorAll(sel)].filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && (r.height < 43.5 || r.width < 43.5); })
    .map((el) => `${el.tagName.toLowerCase()}#${el.id || ''}.${String(el.className).slice(0, 40)}: ${Math.round(el.getBoundingClientRect().width)}×${Math.round(el.getBoundingClientRect().height)} "${(el.textContent || el.value || '').trim().slice(0, 30)}"`);
});
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}
async function waitToast(page, text) {
  await page.waitForFunction((want) => [...document.querySelectorAll('#toast-root .toast')].some((x) => x.textContent.replace(/[‎‏⁦-⁩]/g, '').includes(want)), text, { timeout: 15000 });
}
const clearToasts = (page) => page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove()));
const tileIds = (page) => page.$$eval('#lib-list .rd-tile', (els) => els.map((e) => e.dataset.rdRow));
/** The tiles of the site's own designs, in the order drawn (not the two a test before added: a share link, a zip). */
const seedTiles = async (page) => (await tileIds(page)).filter((id) => S.seed.has(id));
const tile = (page, id) => page.locator(`#lib-list .rd-tile[data-rd-row="${id}"]`);
/** Tick a tile (its 44 px corner). */
const tick = (page, id) => tile(page, id).locator('.rd-tick').click({ position: { x: 22, y: 22 } });
const chipTexts = (page) => page.$$eval('#lib-chips .na-chip', (els) => els.map((e) => e.textContent.replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim()));
/** The question open in the page: { title, note, ok, cancel }. */
const question = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.ask-form[open]');
  const tx = (el) => (el ? el.textContent.replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim() : '');
  return d ? { title: tx(d.querySelector('h3')), note: tx(d.querySelector('p.muted')), ok: tx(d.querySelector('button[type=submit]')), cancel: tx(d.querySelector('[data-ask-close]')) } : null;
});
const answerYes = (page) => page.click('dialog.ask-form[open] button[type=submit]');
async function done(page, ctx, label) {
  assert.deepStrictEqual(page.boxes, [], `${label}: no browser boxes`);
  assert.deepStrictEqual(page.errors, [], `${label}: no page errors`);
  await ctx.close();
}

test('Management, Arabic, computer: the toolbar, chips, the product filter over the whole list, the gallery 50 at a time, a tile and its "⋯"', { timeout: 240000 }, async () => {
  const { ctx, page } = await signIn('owner');
  try {
    await openLibrary(page);
    const all = await designs();
    const live = all.filter((d) => !d.deleted);
    assert.strictEqual(plain(await page.textContent('#dash-title')), 'تصميمات جاهزة');
    // The line at the top: منى's change waits for Management.
    assert.strictEqual(plain(await page.textContent('#lib-mine .rd-mine span')), 'تعديل واحد مستني موافقتك.');
    assert.strictEqual(plain(await page.textContent('#lib-mine .btn')), 'افتح الموافقات');
    // One toolbar; the forms are closed.
    assert.strictEqual(await page.getAttribute('#lib-q', 'placeholder'), 'دوّر بالاسم أو بالكلام اللي على التصميم');
    assert.strictEqual(plain(await page.locator('#lib-zip-btn .rd-wide').textContent()), 'ارفع تصميمات (ملف مضغوط)');
    assert.strictEqual(plain(await page.textContent('#lib-new-btn')), 'تصميم جاهز');
    for (const id of ['lib-zip', 'lib-new', 'lib-set']) assert.strictEqual(await page.isVisible(`#${id}`), false, `${id} starts closed`);
    // The state chips, counted by the page as the server has them.
    const n = { all: live.length, live: live.filter((d) => stateOf(d) === 'live').length, paused: live.filter((d) => d.hidden).length, deleted: all.length - live.length };
    assert.deepStrictEqual([n.paused, n.deleted], [4, 3]);
    const chips = await chipTexts(page);
    assert.strictEqual(chips[0], `الكل${ar(n.all)}`);
    assert.ok(chips.includes(`على الموقع${ar(n.live)}`), chips.join(' | '));
    assert.ok(chips.includes(`موقوف مؤقتًا${ar(n.paused)}`), chips.join(' | '));
    assert.strictEqual(chips[chips.length - 1], `الممسوحة${ar(n.deleted)}`);
    assert.ok(chips.some((c) => c.startsWith('جديد الأسبوع ده')), chips.join(' | '));
    // The filters: theme, product (new), artwork, order; Management's setting behind its quiet button.
    assert.deepStrictEqual(await page.$$eval('.rd-filters > :not([hidden])', (els) => els.map((e) => e.id)), ['lib-fcat', 'lib-fprod', 'lib-fart', 'lib-sort', 'lib-set-btn']);
    assert.strictEqual(plain(await page.textContent('#lib-set-btn')), 'إعداد العرض');
    assert.strictEqual(plain(await page.locator('#lib-fprod option').first().textContent()), 'كل المنتجات');
    // 50 at a time.
    assert.strictEqual(plain(await page.textContent('#lib-count')), `ظاهر ٥٠ من ${ar(n.all)} تصميم`);
    assert.strictEqual(plain(await page.textContent('#lib-all')), `علّم على الكل (${ar(n.all)})`);
    assert.strictEqual(await page.locator('#lib-list .rd-tile').count(), 50);
    assert.strictEqual(await page.evaluate(() => getComputedStyle(document.getElementById('lib-list')).gridTemplateColumns.split(' ').length), 5, '5 tiles a row on a computer');
    assert.strictEqual(await page.isVisible('#lib-bar'), false, 'no bar until something is ticked');

    // A tile: tick box, the picture (the 420 px one, drawn by the page), name, theme, state, one main button and "⋯".
    const first = (await tileIds(page))[0];
    const d0 = all.find((d) => d.id === first);
    const t0 = tile(page, first);
    await t0.locator('.rd-thumb img').waitFor({ timeout: 60000 });
    const pic = await t0.locator('.rd-thumb img').evaluate(async (img) => { if (!img.complete) await new Promise((r) => { img.onload = r; img.onerror = r; }); return { w: img.naturalWidth, shown: Math.round(img.getBoundingClientRect().width) }; });
    assert.ok(pic.w >= 400, `the 420 px picture, not the 144 px one: ${pic.w}`);
    assert.ok(pic.shown >= 196 && pic.shown <= 230, `about 208 px on a computer: ${pic.shown}`);
    assert.strictEqual(plain(await t0.locator('.rd-title').textContent()), d0.name.ar);
    assert.strictEqual(await t0.locator('.rd-line2').count(), 1);
    assert.strictEqual(plain(await t0.locator('.rd-pills').textContent()), 'على الموقع');
    assert.strictEqual(await t0.locator('.rd-tick input[type=checkbox]').count(), 1);
    assert.deepStrictEqual((await t0.locator('.rd-acts .btn').allTextContents()).map(plain), ['إيقاف مؤقت', '⋯']);
    assert.ok(!plain(await t0.textContent()).includes(first), 'the code is gone from the tile');
    await shot(page, 'owner-desk-ar-gallery');

    // The picture opens bigger, with what the tile leaves out (the code).
    await t0.locator('.rd-thumb').click();
    await page.waitForSelector('dialog.rd-viewer[open]');
    assert.ok(plain(await page.textContent('dialog.rd-viewer .rd-viewer-facts')).includes(first));
    await page.click('dialog.rd-viewer [data-rd-close]');
    await page.waitForSelector('dialog.rd-viewer[open]', { state: 'detached' }).catch(() => {});
    assert.strictEqual(await page.locator('dialog.rd-viewer[open]').count(), 0);

    // "⋯": bigger picture, open on the site, remove. Esc closes it and the keyboard is back on the button.
    await page.evaluate(() => scrollTo(0, 200));
    const dots = t0.locator('.rd-dots');
    await dots.click();
    await page.waitForSelector('#lib-menu:not([hidden])');
    assert.deepStrictEqual((await page.locator('#lib-menu [data-rd-menu]').allTextContents()).map(plain), ['صورة أكبر', 'افتحه على الموقع ↗', 'امسح']);
    assert.strictEqual(await dots.getAttribute('aria-expanded'), 'true');
    assert.strictEqual(await page.getAttribute('#lib-menu a[data-rd-menu="open"]', 'href'), `/design?id=${encodeURIComponent(first)}`);
    await shot(page, 'owner-desk-ar-menu');
    await page.keyboard.press('Escape');
    assert.strictEqual(await page.isVisible('#lib-menu'), false);
    assert.strictEqual(await dots.getAttribute('aria-expanded'), 'false');
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-rd-dots')), true);
    // «صورة أكبر» from the list opens the same viewer.
    await dots.click();
    await page.click('#lib-menu [data-rd-menu="bigger"]');
    await page.waitForSelector('dialog.rd-viewer[open]');
    await page.keyboard.press('Escape');
    await page.evaluate(() => scrollTo(0, 0));

    // The product filter: every design offered on that product, over the whole list (not only the 50 drawn).
    const on = (p) => live.filter((d) => d.products.includes(p)).length;
    assert.ok(on('tshirt') > 400 && on('flyers') > 50 && on('jersey') < 50, 'the test data still fits');
    const optTshirt = plain(await page.locator('#lib-fprod option[value="tshirt"]').textContent());
    assert.match(optTshirt, new RegExp(`\\(${ar(on('tshirt'))}\\)$`), optTshirt);
    await page.selectOption('#lib-fprod', 'tshirt');
    assert.strictEqual(plain(await page.textContent('#lib-count')), `ظاهر ٥٠ من ${designsAr(on('tshirt'))}`);
    assert.strictEqual(plain(await page.textContent('#lib-all')), `علّم على الكل (${ar(on('tshirt'))})`);
    assert.strictEqual((await chipTexts(page))[0], `الكل${ar(on('tshirt'))}`, 'the chips count within the filter');
    for (const id of await tileIds(page)) assert.ok(all.find((d) => d.id === id).products.includes('tshirt'), id);
    await page.selectOption('#lib-fprod', 'jersey');
    assert.strictEqual(await page.locator('#lib-list .rd-tile').count(), on('jersey'));
    assert.strictEqual(plain(await page.textContent('#lib-count')), designsAr(on('jersey')), 'all of them are drawn: just how many');
    assert.deepStrictEqual((await tileIds(page)).sort(), live.filter((d) => d.products.includes('jersey')).map((d) => d.id).sort());
    // (Owner, 5 Dec 2026: «ألبوم صور» picked, the designs were drawn on a T-shirt.) Each tile is drawn on the product picked.
    assert.deepStrictEqual([...new Set(await page.$$eval('#lib-list .rd-tile .rd-thumb', (els) => els.map((e) => e.dataset.rdOn)))], ['jersey']);
    // …with the theme and the search; nothing left offers «شيل البحث والفلاتر».
    await page.fill('#lib-q', 'zzzz-nothing');
    await page.waitForSelector('#lib-list .rd-empty');
    assert.strictEqual(plain(await page.textContent('#lib-list .rd-empty b')), 'مفيش حاجة مطابقة.');
    await page.click('#lib-list [data-rd-clear]');
    await page.waitForSelector('#lib-list .rd-tile');
    assert.strictEqual(await page.inputValue('#lib-fprod'), '');
    assert.strictEqual(await page.inputValue('#lib-q'), '');
    assert.strictEqual(plain(await page.textContent('#lib-count')), `ظاهر ٥٠ من ${ar(n.all)} تصميم`);
    // The search still finds a design by its code.
    await page.fill('#lib-q', first);
    await page.waitForFunction((id) => { const t = [...document.querySelectorAll('#lib-list .rd-tile')]; return t.length >= 1 && t.length < 50 && t.some((x) => x.dataset.rdRow === id); }, first);
    await page.fill('#lib-q', '');
    await page.waitForFunction(() => document.querySelectorAll('#lib-list .rd-tile').length === 50);

    // «اعرض ٥٠ كمان»: 100 on screen.
    await page.click('#lib-list [data-lib-more]');
    assert.strictEqual(await page.locator('#lib-list .rd-tile').count(), 100);
    assert.strictEqual(plain(await page.textContent('#lib-count')), `ظاهر ١٠٠ من ${ar(n.all)} تصميم`);

    // The chips: paused ones offer «اظهره»; «الممسوحة» says nothing is really gone, and its tiles only bring back.
    await page.click('#lib-chips [data-rd-filter="paused"]');
    assert.deepStrictEqual((await tileIds(page)).sort(), S.paused.slice().sort());
    assert.deepStrictEqual((await tile(page, S.paused[0]).locator('.rd-acts .btn').allTextContents()).map(plain), ['اظهره', '⋯']);
    assert.strictEqual(await tile(page, S.paused[0]).locator('[data-rd-act="show"]').getAttribute('title'), 'اظهره على الموقع');
    assert.strictEqual(plain(await tile(page, S.paused[0]).locator('.rd-pills').textContent()), 'موقوف مؤقتًا');
    await tile(page, S.paused[0]).locator('.rd-dots').click();
    assert.deepStrictEqual((await page.locator('#lib-menu [data-rd-menu]').allTextContents()).map(plain), ['صورة أكبر', 'امسح'], 'a paused design is not on the site: no link to it');
    await page.keyboard.press('Escape');
    await page.click('#lib-chips [data-rd-filter="deleted"]');
    assert.deepStrictEqual((await tileIds(page)).sort(), S.removed.slice().sort());
    assert.strictEqual(plain(await page.textContent('#lib-count')), 'الممسوحة: ٣ تصميمات. مفيش حاجة اتمسحت فعلًا، وتقدر ترجّع أي واحد في أي وقت.');
    assert.strictEqual(plain(await page.textContent('#lib-all')), 'علّم على الكل (٣)');
    assert.deepStrictEqual((await tile(page, S.removed[0]).locator('.rd-acts .btn').allTextContents()).map(plain), ['رجّعه']);
    assert.strictEqual(plain(await tile(page, S.removed[0]).locator('.rd-pills').textContent()), 'ممسوح');
    await tick(page, S.removed[0]);
    assert.deepStrictEqual((await page.locator('#lib-bar .btn').allTextContents()).map(plain), ['رجّعهم (١)', 'شيل العلامات']);
    await shot(page, 'owner-desk-ar-removed');
    await page.click('#lib-bar [data-rd-bulk="unpick"]');
    assert.strictEqual(await page.isVisible('#lib-bar'), false);
    await page.click('#lib-chips [data-rd-filter="all"]');

    // «افتح الموافقات» opens Approvals.
    await page.click('#lib-mine [data-rd-go="approvals"]');
    await page.waitForSelector('#tab-approvals:not([hidden])');
    assert.strictEqual(await overflow(page), 0);
  } finally {
    await done(page, ctx, 'Management, Arabic, computer');
  }
});

test('Management: tick several → the bar → the question in the page → «تراجع»; «علّم على الكل» then one question; one design paused and removed', { timeout: 240000 }, async () => {
  const { ctx, page } = await signIn('owner');
  try {
    await openLibrary(page);
    const before = await designs();
    const [a, b, c, d4] = await tileIds(page);
    for (const id of [a, b, c]) await tick(page, id);
    assert.strictEqual(plain(await page.textContent('#lib-bar .rd-bar-what')), 'المتعلّم عليه: ٣ تصميمات');
    assert.deepStrictEqual((await page.locator('#lib-bar .btn').allTextContents()).map(plain), ['إيقاف مؤقت (٣)', 'امسح (٣)', 'شيل العلامات']);
    assert.strictEqual(await tile(page, a).evaluate((el) => el.classList.contains('is-picked')), true);
    await shot(page, 'owner-desk-ar-picked');

    // Pause them: asked in the page, in today's words.
    await page.click('#lib-bar [data-rd-bulk="pause"]');
    await page.waitForSelector('dialog.ask-form[open]');
    assert.deepStrictEqual(await question(page), { title: 'توقّف ٣ تصميمات مؤقتًا؟', note: 'هيختفوا من الموقع لحد ما تظهرهم تاني.', ok: 'إيقاف مؤقت (٣)', cancel: 'إلغاء' });
    await shot(page, 'owner-desk-ar-ask');
    // «إلغاء» changes nothing.
    await page.click('dialog.ask-form[open] [data-ask-close]');
    assert.strictEqual((await design(a)).hidden, false);
    assert.strictEqual(await page.isVisible('#lib-bar'), true, 'the ticks stay');
    await page.click('#lib-bar [data-rd-bulk="pause"]');
    await page.waitForSelector('dialog.ask-form[open]');
    await answerYes(page);
    await waitToast(page, 'اتوقف مؤقتًا: ٣ تصميمات');
    for (const id of [a, b, c]) assert.strictEqual((await design(id)).hidden, true, id);
    assert.strictEqual(await page.isVisible('#lib-bar'), false, 'the ticks are gone with the answer');
    assert.strictEqual(plain(await tile(page, a).locator('.rd-pills').textContent()), 'موقوف مؤقتًا');
    assert.strictEqual(plain(await tile(page, a).locator('[data-rd-act]').textContent()), 'اظهره');
    assert.strictEqual(plain(await page.textContent('#toast-root .toast .toast-action')), 'تراجع');
    await shot(page, 'owner-desk-ar-done');
    // «تراجع»: the same request with the opposite value.
    await page.click('#toast-root .toast .toast-action');
    await waitToast(page, 'رجع زي ما كان');
    for (const id of [a, b, c]) assert.strictEqual((await design(id)).hidden, false, id);
    assert.strictEqual(plain(await tile(page, a).locator('.rd-pills').textContent()), 'على الموقع');
    await clearToasts(page);

    // «علّم على الكل (n)» ticks every design the filters match, the ones not drawn yet too: one question acts on all.
    await page.selectOption('#lib-fprod', 'flyers');
    const flyers = before.filter((x) => !x.deleted && x.products.includes('flyers'));
    const canPause = flyers.filter((x) => !x.hidden).length;
    assert.ok(flyers.length > 50);
    assert.strictEqual(plain(await page.textContent('#lib-all')), `علّم على الكل (${ar(flyers.length)})`);
    assert.strictEqual(await page.locator('#lib-list .rd-tile').count(), 50);
    await page.check('#lib-all [data-rd-pickall]');
    assert.strictEqual(plain(await page.textContent('#lib-bar .rd-bar-what')), `المتعلّم عليه: ${designsAr(flyers.length)}`);
    assert.strictEqual(plain(await page.locator('#lib-bar [data-rd-bulk="pause"]').textContent()), `إيقاف مؤقت (${ar(canPause)})`);
    await page.click('#lib-bar [data-rd-bulk="pause"]');
    await page.waitForSelector('dialog.ask-form[open]');
    assert.strictEqual((await question(page)).title, `توقّف ${designsAr(canPause)} مؤقتًا؟`);
    await answerYes(page);
    await waitToast(page, `اتوقف مؤقتًا: ${designsAr(canPause)}`);
    assert.strictEqual((await designs()).filter((x) => !x.deleted && x.products.includes('flyers') && !x.hidden).length, 0, 'all of them, not only the 50 on screen');
    await page.click('#toast-root .toast .toast-action');
    await waitToast(page, 'رجع زي ما كان');
    assert.strictEqual((await designs()).filter((x) => !x.deleted && x.products.includes('flyers') && !x.hidden).length, canPause, 'and all of them back');
    await clearToasts(page);
    await page.selectOption('#lib-fprod', '');
    await page.waitForFunction(() => document.querySelectorAll('#lib-list .rd-tile').length === 50);

    // One design: «إيقاف مؤقت» on its tile (it stays where it is), with «تراجع».
    await tile(page, d4).locator('[data-rd-act="pause"]').click();
    const name = (before.find((x) => x.id === d4)).name.ar;
    await waitToast(page, `«${name}» اتوقف مؤقتًا`);
    assert.strictEqual((await design(d4)).hidden, true);
    assert.strictEqual(plain(await tile(page, d4).locator('[data-rd-act]').textContent()), 'اظهره');
    await page.click('#toast-root .toast .toast-action');
    await waitToast(page, 'رجع زي ما كان');
    assert.strictEqual((await design(d4)).hidden, false);
    await clearToasts(page);

    // «امسح» from "⋯": asked in the page; the tile leaves the list and is in «الممسوحة»; «تراجع» brings it back.
    const removedBefore = (await designs()).filter((x) => x.deleted).length;
    await tile(page, d4).locator('.rd-dots').click();
    await page.click('#lib-menu [data-rd-menu="delete"]');
    await page.waitForSelector('dialog.ask-form[open]');
    const q = await question(page);
    assert.strictEqual(q.title, `تمسح «${name}»؟`);
    assert.strictEqual(q.note, 'هيختفي من الموقع ومن القايمة دي. مفيش حاجة بتتمسح فعلًا: تقدر ترجّعه في أي وقت من «الممسوحة».');
    assert.strictEqual(q.ok, 'امسح');
    await answerYes(page);
    await waitToast(page, `«${name}» اتمسح`);
    assert.strictEqual((await design(d4)).deleted, true);
    assert.strictEqual(await tile(page, d4).count(), 0);
    assert.ok((await chipTexts(page)).includes(`الممسوحة${ar(removedBefore + 1)}`));
    await page.click('#toast-root .toast .toast-action');
    await waitToast(page, 'رجع زي ما كان');
    assert.strictEqual((await design(d4)).deleted, false);
    assert.strictEqual(await tile(page, d4).count(), 1, 'back in the list');
    assert.strictEqual(await overflow(page), 0);
  } finally {
    await done(page, ctx, 'Management: several at once');
  }
});

test('Management: the two forms (a share link added; a zip checked with its report and published, another discarded in the page) and «إعداد العرض»', { timeout: 240000 }, async () => {
  const { ctx, page } = await signIn('owner');
  try {
    await openLibrary(page);
    // «+ تصميم جاهز» opens its own form under the toolbar, the cursor in the link's box.
    await page.click('#lib-new-btn');
    assert.strictEqual(await page.isVisible('#lib-new'), true);
    assert.strictEqual(await page.getAttribute('#lib-new-btn', 'aria-expanded'), 'true');
    assert.strictEqual(plain(await page.textContent('#lib-new-h')), 'تصميم جاهز جديد: من رابط مشاركة');
    assert.strictEqual(plain(await page.textContent('#lib-new .rd-fold-help')), 'اعمل التصميم في المحرر، ودوس «مشاركة» وانسخ الرابط، وبعدين الصقه هنا. هيتضاف للموقع ويتظبط على كل المنتجات.');
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'lib-share');
    assert.deepStrictEqual((await page.locator('#lib-new .rd-fold-btns .btn').allTextContents()).map(plain), ['ضيف للموقع', 'شوف الموقع']);
    await shot(page, 'owner-desk-ar-add');
    // A design shared from the editor, added by its link.
    const preview = 'data:image/png;base64,' + (await sharp({ create: { width: 60, height: 72, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer()).toString('base64');
    const sh = await (await post('/api/shares', { productId: 'tshirt', color: 'navy', size: 'L', sides: { front: { objects: [{ type: 'i-text', text: 'hi' }] } }, previews: { front: preview } })).json();
    await page.fill('#lib-share', `${srv.base}/s/${sh.id}`);
    await page.fill('#lib-name-ar', 'تصميم الاختبار');
    await page.fill('#lib-name-en', 'Test design');
    await page.click('#lib-add button[type=submit]');
    await page.waitForFunction(() => /اتضاف للموقع/.test(document.getElementById('lib-msg').textContent));
    assert.strictEqual(plain(await page.textContent('#lib-msg')), '«تصميم الاختبار» اتضاف للموقع.');
    const added = (await designs()).find((d) => d.name.en === 'Test design');
    assert.ok(added && added.custom, 'the design is in the library');
    await page.waitForSelector(`#lib-list .rd-tile[data-rd-row="${added.id}"]`);

    // «ارفع تصميمات (ملف مضغوط)» opens the zip form and closes the other one.
    await page.click('#lib-zip-btn');
    assert.strictEqual(await page.isVisible('#lib-zip'), true);
    assert.strictEqual(await page.isVisible('#lib-new'), false);
    assert.deepStrictEqual([await page.getAttribute('#lib-zip-btn', 'aria-expanded'), await page.getAttribute('#lib-new-btn', 'aria-expanded')], ['true', 'false']);
    assert.strictEqual(plain(await page.textContent('#lib-zip-h')), 'ارفع تصميمات (ملف مضغوط)');
    await page.waitForSelector('#lib-up [data-up-choose]');
    assert.strictEqual(await page.locator('#lib-up .up-card > h2').isVisible(), false, 'one title: the form\'s');
    await shot(page, 'owner-desk-ar-zip');
    // A zip with one good picture, one too small and a text file: the design to check, and the report of what was left out.
    const cutout = await sharp({ create: { width: 2000, height: 2000, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="2000"><circle cx="1000" cy="1000" r="700" fill="#1d2a44"/></svg>') }]).png().toBuffer();
    const tiny = await sharp({ create: { width: 200, height: 200, channels: 3, background: '#cc0000' } }).png().toBuffer();
    await page.setInputFiles('#up-file', { name: 'تصميمات.zip', mimeType: 'application/zip', buffer: makeZip([{ name: 'mugs/circle.png', data: cutout }, { name: 'tiny.png', data: tiny }, { name: 'notes.txt', data: 'hello' }]) });
    await page.waitForSelector('#lib-up .up-items [data-up-item]', { timeout: 60000 });
    assert.strictEqual(await page.locator('#lib-up .up-items [data-up-item]').count(), 1);
    assert.match(plain(await page.textContent('#lib-up .up-rhead')), /تصميمات\.zip/);
    assert.match(plain(await page.textContent('#lib-up .up-msg')), /تصميم واحد جاهز للمراجعة من «تصميمات\.zip»/);
    const report = plain(await page.locator('#lib-up .up-skipped').evaluate((el) => { el.open = true; return el.textContent; }));
    assert.match(report, /tiny\.png/);
    assert.match(report, /notes\.txt/);
    await shot(page, 'owner-desk-ar-zip-check');
    // Checked and published: the design is on the site and first in the gallery, under «المرفوعة».
    await page.fill('#lib-up [data-up-item] [data-up-name="ar"]', 'دايرة كحلي');
    await page.fill('#lib-up [data-up-item] [data-up-name="en"]', 'Navy circle');
    await page.click('#lib-up [data-up-publish]');
    await page.waitForSelector('#lib-up [data-up-choose]', { timeout: 60000 });
    assert.match(plain(await page.textContent('#lib-up .up-msg')), /اتنشر تصميم واحد/);
    const up = (await designs()).find((d) => d.name.en === 'Navy circle');
    assert.ok(up && up.uploaded && !up.hidden, 'the uploaded design is in the library');
    await page.waitForSelector(`#lib-list .rd-tile[data-rd-row="${up.id}"]`);
    assert.ok((await chipTexts(page)).includes('المرفوعة١'), (await chipTexts(page)).join(' | '));
    assert.strictEqual((await tileIds(page))[0], up.id, 'the newest first');
    assert.strictEqual(await tile(page, up.id).locator('.rd-line2').getAttribute('title').then((x) => /رفعه/.test(x)), true, 'who uploaded it: the theme line\'s tooltip');
    // The same zip again: «الغي الملف ده» asks in the page, not in the browser's box.
    await page.setInputFiles('#up-file', { name: 'تصميمات.zip', mimeType: 'application/zip', buffer: makeZip([{ name: 'mugs/circle.png', data: cutout }]) });
    await page.waitForSelector('#lib-up .up-items [data-up-item]', { timeout: 60000 });
    await page.click('#lib-up [data-up-discard]');
    await page.waitForSelector('dialog.ask-form[open]');
    const q = await question(page);
    assert.match(q.title, /^تلغي «تصميمات\.zip»؟$/);
    assert.match(q.note, /الصور اللي لسه ما اتنشرتش هتتشال/);
    assert.strictEqual(q.ok, 'الغي الملف ده');
    await answerYes(page);
    await page.waitForSelector('#lib-up [data-up-choose]');
    assert.match(plain(await page.textContent('#lib-up .up-msg')), /اتلغى «تصميمات\.zip»/);
    assert.deepStrictEqual((await asOwner('/api/admin/library/uploads')).batches, []);
    // ✕ closes the form; the keyboard is back on its button.
    await page.click('#lib-zip [data-rd-fold-close]');
    assert.strictEqual(await page.isVisible('#lib-zip'), false);
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'lib-zip-btn');

    // «إعداد العرض»: Management's switch, behind its quiet button.
    assert.strictEqual(await page.isVisible('#lib-limit'), false);
    await page.click('#lib-set-btn');
    assert.strictEqual(await page.isVisible('#lib-set'), true);
    assert.strictEqual(plain(await page.textContent('#lib-set-h')), 'إعداد العرض');
    assert.strictEqual(plain(await page.textContent('#lib-rule .rd-switch-text b')), 'التصميمات اللي كلها كلام مخفية على منتجات الرسومات');
    assert.strictEqual(await page.isChecked('#lib-limit'), false);
    await shot(page, 'owner-desk-ar-setting');
    await page.locator('#lib-rule .rd-switch').click({ position: { x: 20, y: 14 } });
    await waitToast(page, 'تمام: التصميمات اللي كلها كلام بقت مخفية');
    assert.strictEqual((await asOwner('/api/admin/library')).settings.textOnlyLimited, true);
    assert.match(plain(await page.textContent('#lib-rule-now')), /^دلوقتي: /);
    // A text design that now has no product to show on names the setting, not "the switch at the top".
    const none = (await designs()).find((d) => !d.deleted && !d.hidden && d.limited && !d.products.length);
    if (none) {
      await page.fill('#lib-q', none.id);
      await page.waitForSelector(`#lib-list .rd-tile[data-rd-row="${none.id}"]`);
      const note = plain(await tile(page, none.id).locator('.rd-note').textContent());
      assert.match(note, /اقفل الاختيار في «إعداد العرض» عشان يظهر عليها\.$/);
      assert.doesNotMatch(note, /اللي فوق/);
      assert.strictEqual(plain(await tile(page, none.id).locator('.rd-pills').textContent()), 'مش ظاهر على الموقع');
      await page.fill('#lib-q', '');
    }
    await clearToasts(page);
    await page.locator('#lib-rule .rd-switch').click({ position: { x: 20, y: 14 } });
    await waitToast(page, 'تمام: التصميمات اللي كلها كلام رجعت');
    assert.strictEqual((await asOwner('/api/admin/library')).settings.textOnlyLimited, false);
    // Esc closes the setting.
    await page.focus('#lib-limit');
    await page.keyboard.press('Escape');
    assert.strictEqual(await page.isVisible('#lib-set'), false);
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'lib-set-btn');
    assert.strictEqual(await overflow(page), 0);
  } finally {
    await done(page, ctx, 'Management: the forms and the setting');
  }
});

test('Management, English, computer: the same screen in English', { timeout: 180000 }, async () => {
  const { ctx, page } = await signIn('owner', { lang: 'en' });
  try {
    await openLibrary(page);
    const all = await designs();
    const live = all.filter((d) => !d.deleted);
    assert.strictEqual(plain(await page.textContent('#dash-title')), 'Ready designs');
    assert.strictEqual(plain(await page.textContent('#lib-mine .rd-mine span')), '1 change is waiting for your approval.');
    assert.strictEqual(plain(await page.textContent('#lib-mine .btn')), 'Open approvals');
    assert.strictEqual(await page.getAttribute('#lib-q', 'placeholder'), 'Search by name or the words on the design');
    assert.strictEqual(plain(await page.locator('#lib-zip-btn .rd-wide').textContent()), 'Upload designs (zip)');
    assert.strictEqual(plain(await page.textContent('#lib-new-btn')), 'Ready design');
    assert.strictEqual(plain(await page.textContent('#lib-set-btn')), 'Display setting');
    const chips = await chipTexts(page);
    assert.strictEqual(chips[0], `All${live.length}`);
    assert.strictEqual(chips[chips.length - 1], `Deleted${all.length - live.length}`);
    assert.ok(chips.includes(`Paused${live.filter((d) => d.hidden).length}`), chips.join(' | '));
    assert.strictEqual(plain(await page.textContent('#lib-count')), `Showing 50 of ${live.length} designs`);
    assert.strictEqual(plain(await page.textContent('#lib-all')), `Tick all (${live.length})`);
    assert.strictEqual(plain(await page.locator('#lib-fprod option').first().textContent()), 'All products');
    const [a, b] = await seedTiles(page);
    assert.deepStrictEqual((await tile(page, a).locator('.rd-acts .btn').allTextContents()).map(plain), ['Pause', '⋯']);
    assert.strictEqual(plain(await tile(page, a).locator('.rd-title').textContent()), all.find((d) => d.id === a).name.en);
    await tile(page, a).locator('.rd-thumb img').waitFor({ timeout: 60000 });
    await shot(page, 'owner-desk-en-gallery');
    await tile(page, a).locator('.rd-dots').click();
    assert.deepStrictEqual((await page.locator('#lib-menu [data-rd-menu]').allTextContents()).map(plain), ['Bigger picture', 'Open in the shop ↗', 'Delete']);
    // (left to right: the list's far edge is the button's right edge, inside the screen)
    const box = await page.evaluate(() => { const m = document.getElementById('lib-menu').getBoundingClientRect(); const b = document.querySelector('#lib-list .rd-dots[aria-expanded="true"]').getBoundingClientRect(); return { right: Math.round(m.right), dots: Math.round(b.right), left: m.left }; });
    assert.ok(Math.abs(box.right - box.dots) <= 1 && box.left >= 0, JSON.stringify(box));
    await page.keyboard.press('Escape');
    for (const id of [a, b]) await tick(page, id);
    assert.strictEqual(plain(await page.textContent('#lib-bar .rd-bar-what')), 'Ticked: 2 designs');
    assert.deepStrictEqual((await page.locator('#lib-bar .btn').allTextContents()).map(plain), ['Pause (2)', 'Delete (2)', 'Untick all']);
    await page.click('#lib-bar [data-rd-bulk="pause"]');
    await page.waitForSelector('dialog.ask-form[open]');
    assert.deepStrictEqual(await question(page), { title: 'Pause 2 designs?', note: 'They leave the shop for now; you can show them again any time.', ok: 'Pause (2)', cancel: 'Cancel' });
    await answerYes(page);
    await waitToast(page, 'Paused: 2 designs');
    assert.strictEqual(plain(await page.textContent('#toast-root .toast .toast-action')), 'Undo');
    assert.strictEqual(plain(await tile(page, a).locator('[data-rd-act]').textContent()), 'Show');
    await page.click('#toast-root .toast .toast-action');
    await waitToast(page, 'Back as it was');
    assert.strictEqual((await design(a)).hidden, false);
    await page.click('#lib-new-btn');
    assert.strictEqual(plain(await page.textContent('#lib-new-h')), 'New ready design: from a share link');
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await stickingOut(page), []);
  } finally {
    await done(page, ctx, 'Management, English, computer');
  }
});

/** The phone's checks on what is on screen now. */
async function phoneChecks(page, label) {
  assert.strictEqual(await overflow(page), 0, `${label}: no sideways scroll`);
  assert.deepStrictEqual(await stickingOut(page), [], `${label}: nothing sticks out`);
  assert.deepStrictEqual(await small(page), [], `${label}: nothing to tap under 44 px`);
}
/** The open "⋯" list: inside the screen, above the bars at the bottom, and each line is what a tap on it reaches. */
async function menuReachable(page, label) {
  const r = await page.evaluate(() => {
    const m = document.getElementById('lib-menu');
    const box = m.getBoundingClientRect();
    const nav = document.getElementById('na-bottom');
    const navTop = nav && getComputedStyle(nav).display !== 'none' ? nav.getBoundingClientRect().top : innerHeight;
    const bar = document.getElementById('lib-bar');
    const barTop = bar && !bar.hidden ? bar.getBoundingClientRect().top : innerHeight;
    const items = [...m.querySelectorAll('[data-rd-menu]')].map((b) => { const q = b.getBoundingClientRect(); const at = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return Boolean(at && (at === b || b.contains(at))); });
    return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, w: document.documentElement.clientWidth, floor: Math.min(innerHeight, navTop, barTop), items };
  });
  assert.ok(r.left >= 0 && r.right <= r.w + 0.5, `${label}: the list is inside the screen sideways ${JSON.stringify(r)}`);
  assert.ok(r.top >= 0 && r.bottom <= r.floor + 0.5, `${label}: the list is above the bars at the bottom ${JSON.stringify(r)}`);
  assert.ok(r.items.length >= 2 && r.items.every(Boolean), `${label}: every line can be tapped ${JSON.stringify(r)}`);
}

test('Management, Arabic, 360 px phone: 2 tiles a row, the "⋯" list never cut off, the bar above the phone\'s own, 44 px to tap', { timeout: 240000 }, async () => {
  const { ctx, page } = await signIn('owner', { width: 360 });
  try {
    await openLibrary(page);
    const all = await designs();
    const live = all.filter((d) => !d.deleted);
    assert.strictEqual(await page.evaluate(() => getComputedStyle(document.getElementById('lib-list')).gridTemplateColumns.split(' ').length), 2, '2 tiles a row on a phone');
    assert.strictEqual(plain(await page.textContent('#lib-count')), `ظاهر ٥٠ من ${ar(live.length)} تصميم`);
    assert.strictEqual(plain(await page.locator('#lib-zip-btn .rd-narrow').textContent()), 'ارفع ملف مضغوط');
    assert.strictEqual(await page.locator('#lib-zip-btn .rd-wide').isVisible(), false);
    const ids = await seedTiles(page);
    await tile(page, ids[0]).locator('.rd-thumb img').waitFor({ timeout: 60000 });
    const w = await tile(page, ids[0]).evaluate((el) => Math.round(el.getBoundingClientRect().width));
    assert.ok(w >= 150 && w <= 170, `a tile is about 158 px wide: ${w}`);
    await phoneChecks(page, 'the gallery');
    await shot(page, 'owner-m360-ar-gallery');
    // (the design uploaded in the test before, with its line about editable words: it fits its tile)
    const upTile = page.locator('#lib-list .rd-tile', { has: page.locator('.rd-words') }).first();
    if (await upTile.count()) {
      const fits = await upTile.evaluate((el) => { const t = el.getBoundingClientRect(); return [...el.querySelectorAll('.rd-words, .rd-words *')].every((x) => { const r = x.getBoundingClientRect(); return r.left >= t.left - 0.5 && r.right <= t.right + 0.5; }); });
      assert.strictEqual(fits, true, 'the words line stays inside its tile');
    }

    // "⋯" on both sides of the row, at the top of the screen and at its bottom.
    for (const [i, where] of [[0, 'start'], [1, 'end']]) {
      const dots = tile(page, ids[i]).locator('.rd-dots');
      await dots.scrollIntoViewIfNeeded();
      await page.evaluate(() => scrollBy(0, 200));
      await dots.click();
      await page.waitForSelector('#lib-menu:not([hidden])');
      await menuReachable(page, `"⋯" of tile ${i} (${where})`);
      await phoneChecks(page, `"⋯" open (${where})`);
      if (i === 1) await shot(page, 'owner-m360-ar-menu');
      await page.keyboard.press('Escape');
    }
    // (no room under the button: the list opens above it, not under the phone's bar)
    const low = tile(page, ids[4]).locator('.rd-dots');
    // (Scrolled and tapped in one go, in the page: a Playwright click may scroll the button back to the middle first,
    // where the list rightly opens downwards: this check then failed about one run in four.)
    // (The scroll lands first, then the tap: the list closes itself on a scroll, and a scroll event arriving just
    // after the tap closed it again about one run in five.)
    await low.evaluate((el) => new Promise((done) => { const r = el.getBoundingClientRect(); scrollBy(0, r.bottom - (innerHeight - 70)); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 120))); }));
    await low.evaluate((el) => el.click());
    await page.waitForSelector('#lib-menu:not([hidden])');
    // (The list follows its button within a frame; on a loaded machine the page was still settling from the scroll
    // when it was measured, with the list placed for the old position: waited for, as a person sees it. Gate flake.)
    await page.waitForFunction(() => { const r = document.getElementById('lib-menu').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, null, { timeout: 3000 }).catch(() => {});
    await menuReachable(page, '"⋯" at the bottom of the screen');
    // (Above its button, and it stays so when the tiles move under it: a picture arriving shifted the button up and
    // left the list lying over it; it now follows within a frame.)
    await page.waitForFunction(() => document.getElementById('lib-menu').getBoundingClientRect().bottom <= document.querySelector('#lib-list .rd-dots[aria-expanded="true"]').getBoundingClientRect().top, null, { timeout: 3000 }).catch(() => assert.fail('opens upwards'));
    await page.waitForTimeout(400);
    assert.strictEqual(await page.evaluate(() => document.getElementById('lib-menu').getBoundingClientRect().bottom <= document.querySelector('#lib-list .rd-dots[aria-expanded="true"]').getBoundingClientRect().top), true, 'stays above its button');
    // A tap on «صورة أكبر» works from there.
    await page.locator('#lib-menu [data-rd-menu="bigger"]').tap();
    await page.waitForSelector('dialog.rd-viewer[open]');
    await phoneChecks(page, 'the bigger picture');
    await page.locator('dialog.rd-viewer [data-rd-close]').tap();

    // Tick three: the bar sits above the phone's own bar; the question; the answer with «تراجع».
    await page.evaluate(() => scrollTo(0, 0));
    for (const id of ids.slice(0, 3)) { await tile(page, id).scrollIntoViewIfNeeded(); await tick(page, id); }
    assert.strictEqual(plain(await page.textContent('#lib-bar .rd-bar-what')), 'المتعلّم عليه: ٣ تصميمات');
    const bars = await page.evaluate(() => ({ bar: document.getElementById('lib-bar').getBoundingClientRect().bottom, nav: document.getElementById('na-bottom').getBoundingClientRect().top }));
    assert.ok(bars.bar <= bars.nav, `the bar is above the phone's bar: ${JSON.stringify(bars)}`);
    await phoneChecks(page, 'ticked');
    await shot(page, 'owner-m360-ar-picked');
    // (with the bar showing, a "⋯" list stays above it)
    const mid = tile(page, ids[3]).locator('.rd-dots');
    await mid.evaluate((el) => { const r = el.getBoundingClientRect(); scrollBy(0, r.bottom - (innerHeight - 200)); });
    await mid.click();
    await page.waitForSelector('#lib-menu:not([hidden])');
    await menuReachable(page, '"⋯" with the bar showing');
    await page.keyboard.press('Escape');
    await page.locator('#lib-bar [data-rd-bulk="pause"]').tap();
    await page.waitForSelector('dialog.ask-form[open]');
    assert.strictEqual((await question(page)).title, 'توقّف ٣ تصميمات مؤقتًا؟');
    await phoneChecks(page, 'the question');
    await shot(page, 'owner-m360-ar-ask');
    await answerYes(page);
    await waitToast(page, 'اتوقف مؤقتًا: ٣ تصميمات');
    await phoneChecks(page, 'the answer');
    await shot(page, 'owner-m360-ar-done');
    const toast = await page.evaluate(() => ({ t: document.querySelector('#toast-root .toast').getBoundingClientRect().bottom, nav: document.getElementById('na-bottom').getBoundingClientRect().top }));
    assert.ok(toast.t <= toast.nav, `the message is above the phone's bar: ${JSON.stringify(toast)}`);
    await page.locator('#toast-root .toast .toast-action').tap();
    await waitToast(page, 'رجع زي ما كان');
    for (const id of ids.slice(0, 3)) assert.strictEqual((await design(id)).hidden, false, id);
    await clearToasts(page);

    // The forms and the setting on the phone.
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator('#lib-new-btn').tap();
    assert.strictEqual(await page.isVisible('#lib-add'), true);
    await phoneChecks(page, 'the add form');
    await shot(page, 'owner-m360-ar-add');
    await page.locator('#lib-zip-btn').tap();
    await page.waitForSelector('#lib-up [data-up-choose]');
    assert.strictEqual(await page.isVisible('#lib-add'), false);
    await phoneChecks(page, 'the zip form');
    await shot(page, 'owner-m360-ar-zip');
    await page.locator('#lib-set-btn').scrollIntoViewIfNeeded();
    await page.locator('#lib-set-btn').tap();
    assert.strictEqual(await page.isVisible('#lib-rule'), true);
    await phoneChecks(page, 'the setting');
    await shot(page, 'owner-m360-ar-setting');
    await page.locator('#lib-set [data-rd-fold-close]').tap();

    // «الممسوحة» (the chips are one line that slides: the chosen one comes into view).
    await page.locator('#lib-chips [data-rd-filter="deleted"]').scrollIntoViewIfNeeded();
    await page.locator('#lib-chips [data-rd-filter="deleted"]').tap();
    assert.deepStrictEqual((await tileIds(page)).sort(), S.removed.slice().sort());
    const chipSeen = await page.evaluate(() => { const c = document.querySelector('#lib-chips .na-chip.on').getBoundingClientRect(); return c.left >= 0 && c.right <= innerWidth; });
    assert.strictEqual(chipSeen, true);
    await phoneChecks(page, 'removed');
    await shot(page, 'owner-m360-ar-removed');
  } finally {
    await done(page, ctx, 'Management, Arabic, phone');
  }
});

test('360 px without a phone\'s settings: the page itself is no wider than the screen', { timeout: 180000 }, async () => {
  const { ctx, page } = await signIn('owner', { width: 360, mobile: false });
  try {
    await openLibrary(page);
    const ids = await seedTiles(page);
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await stickingOut(page), []);
    await tile(page, ids[1]).locator('.rd-dots').click();
    await page.waitForSelector('#lib-menu:not([hidden])');
    await menuReachable(page, '"⋯"');
    assert.strictEqual(await overflow(page), 0, '"⋯" open');
    await page.keyboard.press('Escape');
    for (const id of ids.slice(0, 2)) await tick(page, id);
    assert.strictEqual(await overflow(page), 0, 'ticked');
    assert.deepStrictEqual(await stickingOut(page), [], 'ticked');
    await page.click('#lib-bar [data-rd-bulk="unpick"]');
    for (const btn of ['#lib-new-btn', '#lib-zip-btn']) {
      await page.click(btn);
      await page.waitForTimeout(300);
      assert.strictEqual(await overflow(page), 0, btn);
      assert.deepStrictEqual(await stickingOut(page), [], btn);
    }
    await page.click('#lib-chips [data-rd-filter="deleted"]');
    assert.strictEqual(await overflow(page), 0, 'removed');
    assert.deepStrictEqual(await stickingOut(page), [], 'removed');
  } finally {
    await done(page, ctx, '360 px, no phone settings');
  }
});

test('Catalogue: changes go to Management (the line, the sentence in every question, a change sent and waiting), no «إعداد العرض»', { timeout: 240000 }, async () => {
  const { ctx, page } = await signIn('catalogue');
  try {
    // Today's shortcuts open the screen with the right form under the toolbar.
    await page.click('#tab-today .na-quick [data-go="library"][data-go-at="zip"]');
    await page.waitForSelector('#lib-list .rd-tile');
    await page.waitForSelector('#lib-zip:not([hidden]) [data-up-choose]');
    assert.strictEqual(await page.isVisible('#lib-new'), false);
    await shot(page, 'catalogue-desk-ar-zip');
    await goTab(page, 'today');
    await page.click('#tab-today .na-quick [data-go="library"][data-go-at="new"]');
    await page.waitForSelector('#lib-new:not([hidden]) #lib-share');
    assert.strictEqual(await page.isVisible('#lib-zip'), false);
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'lib-share');
    await shot(page, 'catalogue-desk-ar-add');
    await page.click('#lib-new [data-rd-fold-close]');
    // Nothing of كريم's waits yet: the one quiet line. (منى's request is hers.)
    assert.strictEqual(plain(await page.textContent('#lib-mine .rd-mine span')), 'أي تعديل هنا بيتبعت للإدارة، وبيتنفّذ بعد ما توافق عليه.');
    assert.strictEqual(await page.locator('#lib-mine .btn').count(), 0);
    // The same screen, without Management's setting.
    assert.deepStrictEqual(await page.$$eval('.rd-filters > :not([hidden])', (els) => els.map((e) => e.id)), ['lib-fcat', 'lib-fprod', 'lib-fart', 'lib-sort']);
    assert.strictEqual(await page.isVisible('#lib-set-btn'), false);
    assert.strictEqual(await page.isVisible('#lib-zip-btn'), true);
    assert.strictEqual(await page.isVisible('#lib-new-btn'), true);
    const all = await designs();
    const liveN = all.filter((d) => !d.deleted).length;
    assert.strictEqual(plain(await page.textContent('#lib-count')), `ظاهر ٥٠ من ${ar(liveN)} تصميم`);
    const [a, b, c, d4] = await seedTiles(page);
    assert.deepStrictEqual((await tile(page, a).locator('.rd-acts .btn').allTextContents()).map(plain), ['إيقاف مؤقت', '⋯']);
    await tile(page, a).locator('.rd-thumb img').waitFor({ timeout: 60000 });
    await shot(page, 'catalogue-desk-ar-gallery');

    // Several at once: the question says where the request goes.
    for (const id of [b, c]) await tick(page, id);
    await shot(page, 'catalogue-desk-ar-picked');
    await page.click('#lib-bar [data-rd-bulk="delete"]');
    await page.waitForSelector('dialog.ask-form[open]');
    const q = await question(page);
    assert.strictEqual(q.title, 'تمسح تصميمين؟');
    assert.match(q.note, /الطلب هيتبعت للإدارة، وبيتنفّذ بعد ما توافق\.$/);
    assert.match(q.note, /^هيختفوا من الموقع ومن القايمة دي\./);
    await shot(page, 'catalogue-desk-ar-ask');
    const waitingBefore = await waitingCount();
    await answerYes(page);
    // Sent, not done: said once, nothing changed on the site, the line counts it, the tiles say they wait.
    await page.waitForFunction(() => [...document.querySelectorAll('#toast-root .toast')].some((x) => /اتبعت للإدارة للموافقة/.test(x.textContent)));
    assert.strictEqual(await page.locator('#toast-root .toast.error').count(), 0, 'not an error');
    // (nothing to undo, nothing was done: the message's one button is «طلباتي», as on Products. #124)
    assert.deepStrictEqual((await page.locator('#toast-root .toast-action').allTextContents()).map(plain), ['طلباتي'], 'nothing to undo: nothing was done');
    assert.strictEqual(await waitingCount(), waitingBefore + 1);
    for (const id of [b, c]) assert.strictEqual((await design(id)).deleted, false, id);
    await page.waitForFunction(() => /تعديل واحد مستني موافقة الإدارة\./.test(document.getElementById('lib-mine').textContent));
    assert.strictEqual(plain(await page.textContent('#lib-mine .btn')), 'شوف طلباتي');
    await page.waitForSelector(`#lib-list .rd-tile[data-rd-row="${b}"] .rd-pill-wait`);
    assert.strictEqual(await page.isVisible('#lib-bar'), false, 'the request is out: the ticks go');
    assert.strictEqual(await tile(page, b).locator('.rd-pick').isChecked(), false);
    assert.strictEqual(plain(await tile(page, b).locator('.rd-pills').textContent()), 'على الموقعتعديلك مستني الإدارة');
    assert.strictEqual(await tile(page, a).locator('.rd-pill-wait').count(), 0);
    await shot(page, 'catalogue-desk-ar-sent');

    // One design: paused from its tile → a second request; the line says two.
    await tile(page, a).locator('[data-rd-act="pause"]').click();
    await page.waitForFunction(() => /تعديلين مستنيين موافقة الإدارة\./.test(document.getElementById('lib-mine').textContent));
    assert.strictEqual((await design(a)).hidden, false, 'still on the site until Management approves');
    assert.strictEqual(plain(await tile(page, a).locator('[data-rd-act]').textContent()), 'إيقاف مؤقت', 'the tile is as the site is');
    assert.strictEqual(await tile(page, a).locator('.rd-pill-wait').count(), 1);
    // «امسح» from "⋯": the same added sentence.
    await page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove()));
    await tile(page, d4).locator('.rd-dots').click();
    await page.waitForSelector('#lib-menu:not([hidden])');
    await shot(page, 'catalogue-desk-ar-menu');
    await page.click('#lib-menu [data-rd-menu="delete"]');
    await page.waitForSelector('dialog.ask-form[open]');
    assert.match((await question(page)).note, /الطلب هيتبعت للإدارة، وبيتنفّذ بعد ما توافق\.$/);
    await page.click('dialog.ask-form[open] [data-ask-close]');
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await stickingOut(page), []);
    // «الممسوحة»: Catalogue may ask to bring one back.
    await page.evaluate(() => scrollTo(0, 0));
    await page.click('#lib-chips [data-rd-filter="deleted"]');
    assert.deepStrictEqual((await tileIds(page)).sort(), S.removed.slice().sort());
    assert.deepStrictEqual((await tile(page, S.removed[0]).locator('.rd-acts .btn').allTextContents()).map(plain), ['رجّعه']);
    await shot(page, 'catalogue-desk-ar-removed');
    await page.click('#lib-chips [data-rd-filter="all"]');

    // «شوف طلباتي» opens the person's own requests.
    await page.evaluate(() => scrollTo(0, 0));
    await page.click('#lib-mine [data-rd-go="approvals"]');
    await page.waitForSelector('#tab-approvals:not([hidden])');
  } finally {
    await done(page, ctx, 'Catalogue, Arabic, computer');
  }
});

test('Catalogue, Arabic, 360 px phone: the same, nothing sticking out, 44 px to tap', { timeout: 240000 }, async () => {
  const { ctx, page } = await signIn('catalogue', { width: 360 });
  try {
    await openLibrary(page);
    // (كريم's two requests from the test before are waiting.)
    await page.waitForFunction(() => /مستني|مستنيين/.test(document.getElementById('lib-mine').textContent));
    assert.match(plain(await page.textContent('#lib-mine .rd-mine span')), /موافقة الإدارة\.$/);
    assert.strictEqual(plain(await page.textContent('#lib-mine .btn')), 'شوف طلباتي');
    assert.strictEqual(await page.isVisible('#lib-set-btn'), false);
    const ids = await seedTiles(page);
    await tile(page, ids[0]).locator('.rd-thumb img').waitFor({ timeout: 60000 });
    await phoneChecks(page, 'the gallery');
    await shot(page, 'catalogue-m360-ar-gallery');
    await tile(page, ids[5]).locator('.rd-dots').scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollBy(0, 150));
    await tile(page, ids[5]).locator('.rd-dots').tap();
    await page.waitForSelector('#lib-menu:not([hidden])');
    await menuReachable(page, '"⋯"');
    await shot(page, 'catalogue-m360-ar-menu');
    await page.keyboard.press('Escape');
    for (const id of [ids[4], ids[5]]) await tick(page, id);
    await phoneChecks(page, 'ticked');
    await shot(page, 'catalogue-m360-ar-picked');
    await page.locator('#lib-bar [data-rd-bulk="pause"]').tap();
    await page.waitForSelector('dialog.ask-form[open]');
    const q = await question(page);
    assert.strictEqual(q.title, 'توقّف تصميمين مؤقتًا؟');
    assert.match(q.note, /الطلب هيتبعت للإدارة، وبيتنفّذ بعد ما توافق\.$/);
    await phoneChecks(page, 'the question');
    await shot(page, 'catalogue-m360-ar-ask');
    await page.locator('dialog.ask-form[open] [data-ask-close]').tap();
    await page.locator('#lib-bar [data-rd-bulk="unpick"]').tap();
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator('#lib-new-btn').tap();
    await phoneChecks(page, 'the add form');
    await shot(page, 'catalogue-m360-ar-add');
    await page.locator('#lib-zip-btn').tap();
    await page.waitForSelector('#lib-up [data-up-choose]');
    await phoneChecks(page, 'the zip form');
    await shot(page, 'catalogue-m360-ar-zip');
    await page.locator('#lib-zip [data-rd-fold-close]').tap();
    await page.locator('#lib-chips [data-rd-filter="deleted"]').scrollIntoViewIfNeeded();
    await page.locator('#lib-chips [data-rd-filter="deleted"]').tap();
    assert.deepStrictEqual((await tileIds(page)).sort(), S.removed.slice().sort());
    await phoneChecks(page, 'removed');
    await shot(page, 'catalogue-m360-ar-removed');
  } finally {
    await done(page, ctx, 'Catalogue, Arabic, phone');
  }
});

// ---------- The UI/UX review of stage 4 (#124) and the loading tile (#110) ----------
/** Search the gallery and wait for the design's tile. */
async function findTile(page, id) {
  await page.fill('#lib-q', id);
  await page.waitForSelector(`#lib-list .rd-tile[data-rd-row="${id}"]`, { state: 'attached' });
}
/** A tile's tags: inside the tile, nothing cut off. */
const tagsFit = (page, id) => page.evaluate((x) => {
  const el = document.querySelector(`#lib-list .rd-tile[data-rd-row="${CSS.escape(x)}"]`);
  el.scrollIntoView({ block: 'center' });
  const tl = el.getBoundingClientRect();
  return [...el.querySelectorAll('.rd-pills .na-tag')].map((g) => {
    const r = g.getBoundingClientRect();
    return { text: g.textContent, inside: r.left >= tl.left - 0.5 && r.right <= tl.right + 0.5, whole: g.scrollWidth <= g.clientWidth + 1 };
  });
}, id);
/** The phone's bar of ticked designs: its height, its buttons on one line, nothing cut off, and the words shown. */
const barShape = (page) => page.evaluate(() => {
  const bar = document.getElementById('lib-bar');
  const bs = [...bar.querySelectorAll('[data-rd-bulk]:not(.rd-unpick)')];
  const tops = bs.map((b) => Math.round(b.getBoundingClientRect().top));
  return {
    h: Math.round(bar.getBoundingClientRect().height),
    oneLine: tops.every((y) => Math.abs(y - tops[0]) < 2),
    short: bs.every((b) => b.getBoundingClientRect().height < 48),
    whole: bs.every((b) => b.scrollWidth <= b.clientWidth + 1),
    words: bs.map((b) => b.innerText.replace(/[‎‏⁦-⁩]/g, '').trim()),
  };
});

test('#124, 360 px phone: a tile\'s long tag wraps inside it; the bar of ticked designs keeps three actions on one line', { timeout: 240000 }, async () => {
  const { ctx, page } = await signIn('owner', { width: 360 });
  let paused = '';
  try {
    await openLibrary(page);
    // 3. منى's waiting change: «تعديل مستني موافقتك» whole, inside its tile (it was cut off at the tile's edge).
    await findTile(page, S.monaAsked);
    await page.waitForSelector(`#lib-list .rd-tile[data-rd-row="${S.monaAsked}"] .rd-pill-wait`, { state: 'attached' });
    const tags = await tagsFit(page, S.monaAsked);
    assert.ok(tags.some((g) => g.text === 'تعديل مستني موافقتك'), JSON.stringify(tags));
    assert.ok(tags.every((g) => g.inside && g.whole), `every tag inside its tile, nothing cut off: ${JSON.stringify(tags)}`);
    await phoneChecks(page, 'the waiting tag');
    await shot(page, 'p124-wait-tag-m360-ar');
    await page.fill('#lib-q', '');
    await page.waitForFunction(() => document.querySelectorAll('#lib-list .rd-tile').length === 50);

    // 10. Three designs ticked, one of them paused: pause (2), show (1), delete (3) on one line under «المتعلّم عليه».
    const ids = await seedTiles(page);
    paused = ids[1];
    await asOwner('/api/admin/library', 'PATCH', { ids: [paused], hidden: true });
    await page.reload();
    await page.waitForSelector('#lib-list .rd-tile');
    for (const id of ids.slice(0, 3)) await tick(page, id); // (the click brings the tile into view; a tile redrawn meanwhile is found again)
    await page.waitForSelector('#lib-bar [data-rd-bulk="show"]');
    // (above the phone's own bar, also after a reload on this screen)
    const bars = await page.evaluate(() => ({ bar: document.getElementById('lib-bar').getBoundingClientRect().bottom, nav: document.getElementById('na-bottom').getBoundingClientRect().top }));
    assert.ok(bars.bar <= bars.nav, `the bar is above the phone's bar: ${JSON.stringify(bars)}`);
    const shape = await barShape(page);
    assert.deepStrictEqual(shape.words, ['إيقاف مؤقت (٢)', 'اظهرهم (١)', 'امسح (٣)']);
    assert.ok(shape.oneLine && shape.short && shape.whole, JSON.stringify(shape));
    assert.ok(shape.h <= 120, `two lines, not three (${shape.h} px; it was 181)`);
    assert.strictEqual(await page.getAttribute('#lib-bar [data-rd-bulk="show"]', 'aria-label'), 'اظهرهم على الموقع (١)', 'the full words for a screen reader');
    await phoneChecks(page, 'three actions');
    await shot(page, 'p124-bar-m360-ar');
    await page.locator('#lib-bar [data-rd-bulk="unpick"]').tap();
  } finally {
    if (paused) await asOwner('/api/admin/library', 'PATCH', { ids: [paused], hidden: false });
    await done(page, ctx, '#124 phone');
  }
  // On a computer the bar keeps the full words.
  const desk = await signIn('owner');
  try {
    await openLibrary(desk.page);
    const ids = await seedTiles(desk.page);
    await asOwner('/api/admin/library', 'PATCH', { ids: [ids[0]], hidden: true });
    paused = ids[0];
    await desk.page.reload();
    await desk.page.waitForSelector('#lib-list .rd-tile');
    await tick(desk.page, ids[0]);
    assert.strictEqual(await desk.page.locator('#lib-bar [data-rd-bulk="show"]').innerText(), 'اظهرهم على الموقع (١)');
  } finally {
    await asOwner('/api/admin/library', 'PATCH', { ids: [paused], hidden: false });
    await done(desk.page, desk.ctx, '#124 computer bar');
  }
});

test('#124: one "sent to Management" message for Ready designs and Products (dark, with «طلباتي»); one message at a time, none left on another screen', { timeout: 240000 }, async () => {
  // 5. Catalogue pauses a design: the same message as Products', with «طلباتي».
  {
    const { ctx, page } = await signIn('catalogue');
    let asked = '';
    try {
      await openLibrary(page);
      const ids = await seedTiles(page);
      asked = ids[6];
      await tile(page, asked).locator('[data-rd-act="pause"]').click();
      await page.waitForSelector('dialog.ask-form[open]', { timeout: 2000 }).catch(() => {});
      if (await page.locator('dialog.ask-form[open]').count()) await answerYes(page);
      await waitToast(page, 'اتبعت للإدارة للموافقة');
      assert.strictEqual(await page.locator('#toast-root .toast').count(), 1);
      assert.strictEqual(plain(await page.textContent('#toast-root .toast-pending .toast-action')), 'طلباتي');
      const colours = await page.evaluate(() => {
        const x = document.createElement('div');
        x.style.color = 'var(--ink)';
        document.body.append(x);
        const ink = getComputedStyle(x).color;
        x.remove();
        return { ink, msg: getComputedStyle(document.querySelector('#toast-root .toast-pending')).backgroundColor };
      });
      assert.strictEqual(colours.msg, colours.ink, 'the dashboard\'s dark message');
      await shot(page, 'p124-lib-sent-desk-ar');
      await page.click('#toast-root .toast-pending .toast-action');
      await page.waitForSelector('#tab-approvals:not([hidden])');
      assert.strictEqual(await page.locator('#toast-root .toast').count(), 0);
    } finally {
      // (its request withdrawn: the other tests count منى's alone)
      const mine = (await asOwner('/api/admin/approvals?status=pending')).approvals.filter((a) => a.status === 'pending' && a.path === `/api/admin/library/${encodeURIComponent(asked)}`);
      for (const a of mine) await asOwner(`/api/admin/approvals/${a.id}/reject`, 'POST', {});
      await done(page, ctx, '#124 catalogue message');
    }
  }
  // 11. Management pauses two designs one after the other: one message (the second); another screen: none.
  const { ctx, page } = await signIn('owner');
  const ids = [];
  try {
    await openLibrary(page);
    ids.push(...(await seedTiles(page)).slice(7, 9));
    for (const id of ids) {
      await tile(page, id).locator('[data-rd-act="pause"]').click();
      await waitToast(page, `«${(await design(id)).name.ar}» اتوقف مؤقتًا`);
    }
    assert.strictEqual(await page.locator('#toast-root .toast').count(), 1, 'the first message, with its «تراجع», went when the second came');
    assert.strictEqual(await page.locator('#toast-root .toast .toast-action').count(), 1);
    await goTab(page, 'products');
    await page.waitForSelector('#pm-rows .pm-row');
    assert.strictEqual(await page.locator('#toast-root .toast').count(), 0, 'another screen: no old messages');
  } finally {
    if (ids.length) await asOwner('/api/admin/library', 'PATCH', { ids, hidden: false });
    await done(page, ctx, '#124 one message');
  }
});

/** The first tile's picture area: what it shows, and whether the loading tile fills it. */
const picArea = (page, id) => page.evaluate((x) => {
  const el = document.querySelector(`#lib-list .rd-tile[data-rd-row="${CSS.escape(x)}"]`);
  const th = el.querySelector('.rd-thumb').getBoundingClientRect();
  const w = el.querySelector('.rd-ph-wait');
  const r = w && w.getBoundingClientRect();
  const cs = w && getComputedStyle(w);
  return {
    wait: Boolean(w),
    fills: Boolean(r && Math.abs(r.width - th.width) < 2 && Math.abs(r.height - th.height) < 2 && r.height > 100),
    grey: Boolean(cs && /gradient/.test(cs.backgroundImage)),
    anim: cs ? cs.animationName : '',
    fail: (el.querySelector('.rd-ph-fail') || {}).textContent || '',
    img: Boolean(el.querySelector('.rd-thumb img')),
    rest: Boolean(el.querySelector('.rd-title strong').textContent && el.querySelector('.rd-pills .na-tag') && el.querySelector('.rd-acts .btn')),
  };
}, id);

test('#110: while a tile\'s picture is drawn it is a soft grey loading tile (still with reduced motion), then the picture; a picture that can\'t be drawn says so; computer and phone', { timeout: 300000 }, async () => {
  for (const [width, lang] of [[1366, 'ar'], [360, 'ar'], [1366, 'en']]) {
    // Slow: the drawing scripts take 4 s to come.
    {
      const { ctx, page } = await signIn('owner', { width, lang });
      try {
        await page.route('**/js/design-render.js*', async (route) => { await new Promise((r) => setTimeout(r, 4000)); await route.continue(); });
        await openLibrary(page);
        const [first] = await seedTiles(page);
        const now = await picArea(page, first);
        assert.deepStrictEqual(now, { wait: true, fills: true, grey: true, anim: 'rd-wait', fail: '', img: false, rest: true }, `${width} ${lang}: the loading tile`);
        await shot(page, `p110-loading-${width}-${lang}`);
        await tile(page, first).locator('.rd-thumb img').waitFor({ timeout: 60000 });
        const after = await picArea(page, first);
        assert.deepStrictEqual([after.wait, after.img, after.fail], [false, true, ''], `${width} ${lang}: the picture replaced it`);
      } finally {
        await done(page, ctx, `#110 slow ${width} ${lang}`);
      }
    }
    // Failing: the drawing scripts never come.
    {
      const { ctx, page } = await signIn('owner', { width, lang });
      try {
        await page.route('**/js/design-render.js*', (route) => route.abort());
        await openLibrary(page);
        const [first] = await seedTiles(page);
        await page.waitForSelector(`#lib-list .rd-tile[data-rd-row="${first}"] .rd-ph-fail`, { timeout: 60000 });
        const now = await picArea(page, first);
        assert.deepStrictEqual([now.wait, now.img, now.fail, now.rest], [false, false, lang === 'ar' ? 'مش قادرين نعرض الصورة' : 'Couldn\'t show the picture', true], `${width} ${lang}: said on the tile`);
        if (width < 1000) await phoneChecks(page, 'pictures that failed');
        else assert.strictEqual(await overflow(page), 0);
        await shot(page, `p110-failed-${width}-${lang}`);
        // (The browser's own error for the blocked script is not the page's: page errors stay none.)
      } finally {
        await done(page, ctx, `#110 failed ${width} ${lang}`);
      }
    }
  }
  // prefers-reduced-motion: the same grey tile, standing still.
  const { ctx, page } = await signIn('owner');
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/js/design-render.js*', async (route) => { await new Promise((r) => setTimeout(r, 4000)); await route.continue(); });
    await openLibrary(page);
    const [first] = await seedTiles(page);
    const now = await picArea(page, first);
    assert.deepStrictEqual([now.wait, now.fills, now.grey, now.anim], [true, true, true, 'none']);
  } finally {
    await done(page, ctx, '#110 reduced motion');
  }
});
