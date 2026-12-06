'use strict';

// The dashboard's new layout (owner's approved redesign, QA #67, stage 1), in the browser against a real server with
// real orders and real team members (made through the Team API with their one-time links). For Management, Operations,
// Finance and Catalogue, on a computer (1366 px: side menu, top bar) and a phone (360 px: bottom bar, «المزيد» / More
// sheet), in Arabic and English: everyone lands on Today ("Hello, <name>", what needs them, a few numbers) with only
// their role's parts; the menu lists exactly the screens they may open (group titles only over groups with links); no
// sideways scrolling; a Today card opens its screen; the one search box finds an order by its number and Enter opens
// it in All orders (the order itself open beside the list, stage 2); the More sheet closes with Escape and a tap outside, and switches the language; no page errors.
// ADMIN_SHELL_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { madeOutside } = require('../made-outside');

const SHOTS = process.env.ADMIN_SHELL_SHOTS || '';
let srv;
let browser;
let ownerToken;
const O = {}; // the orders the tests look for
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method, body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

const pngs = {};
const png = (w, h) => (pngs[`${w}x${h}`] ||= sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer());
/** A finished design: a mug (a sharp print file, or one too small that the shop must check) or a T-shirt. */
async function design(productId, low = false) {
  const spec = productId === 'mug' ? { productId, color: 'white', size: '11oz' } : { productId, color: 'black', size: 'M' };
  const r = await (await post('/api/designs', { ...spec, sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')
      : name.includes('print') ? await (productId === 'mug' ? (low ? png(1200, 1050) : png(2590, 1049)) : png(3600, 4800)) : await png(60, 72);
    const up = await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
    assert.strictEqual(up.status, 204);
  }
  const done = await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  assert.strictEqual(done.status, 200);
  return r.id;
}
async function placeOrder(customer, products = [['mug']]) {
  const ids = [];
  for (const [p, low] of products) ids.push(await design(p, low));
  const q = await (await post('/api/cart/quote', { designIds: ids })).json();
  const approvals = {};
  for (const id of ids) approvals[id] = { proofHash: (await (await fetch(`${srv.base}/api/designs/${id}/proof`)).json()).proofHash };
  const o = await post('/api/orders', { customer: { address: '3 Street 9', governorate: 'cairo', city: 'Nasr City', ...customer }, designIds: ids, expectedTotal: q.total, approvals });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

// ---------- Who signs in ----------
const PEOPLE = {
  owner: { username: 'nour', name: 'Nour نور', roles: ['owner'] },
  operations: { username: 'omar', name: 'Omar عمر', roles: ['operations'] },
  finance: { username: 'hala', name: 'Hala هالة', roles: ['finance'] },
  catalogue: { username: 'mona', name: 'Mona منى', roles: ['catalogue'] },
};
const password = (role) => `${PEOPLE[role].username}-long-password`;
/** A team member through the Team API: the owner adds them, they set their password from the one-time link. */
async function addMember(role) {
  const p = PEOPLE[role];
  const r = await asOwner('/api/admin/staff', 'POST', { name: p.name, username: p.username, roles: p.roles });
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  const done = await post('/api/admin/setup', { token, password: password(role) });
  assert.strictEqual(done.status, 200, await done.clone().text());
}

// ---------- What each role is shown (the approved design: docs/uiux/admin-redesign-2026-11-29) ----------
// The menu's screens in its order, the phone bar's, Today's cards ([data-need]), numbers ([data-num]), shortcuts.
const EXPECT = {
  owner: {
    screens: ['today', 'approvals', 'orders', 'review', 'queue', 'housejobs', 'film', 'problems', 'rights', 'customers', 'warehouse', 'accounts', 'cash', 'parties', 'products', 'library', 'marketing', 'coupons', 'stats', 'houses', 'staff', 'activity', 'preview', 'reportsall', 'backup', 'myreports'], // («بلاغات الفريق» Management's, «بلاغاتي» everyone's at the account end: #386) (one order for every role: #293, card 11) wh: «المخزن»; «الخامات والمخزون» inside it (W-19)
    bar: ['today', 'queue', 'review', 'orders'],
    needs: ['review', 'late', 'houseLate', 'fresh', 'toMake', 'houseBack', 'ready', 'approvals', 'transfers', 'billsOverdue', 'jobsUnpriced', 'lowBlanks', 'lowSupplies'], // (houseBack: Management sees «رجعت ومستنية الفحص» too, #240)
    nums: ['last24', 'paid', 'unpaid', 'printing'],
    quick: ['coupons', 'accounts', 'products', 'staff'],
    live: ['review', 'fresh', 'toMake', 'ready', 'approvals'],
  },
  operations: {
    screens: ['today', 'approvals', 'orders', 'review', 'queue', 'housejobs', 'film', 'problems', 'customers', 'warehouse', 'stats', 'houses', 'activity', 'myreports'], // (#293; rights requests went to Catalogue: #297) wh: (W-19) (#386)
    bar: ['today', 'queue', 'review', 'orders'],
    needs: ['toMake', 'review', 'late', 'houseLate', 'ready', 'houseBack', 'waitingItem', 'lowBlanks', 'lowSupplies'],
    nums: ['printing', 'waitingCustomer', 'shippedToday', 'shelves'],
    quick: ['film', 'queue', 'orders'], // («ابعت شغل لمطبعة أو ورشة» opens «الإنتاج»: #282 F21),
    live: ['toMake', 'review', 'ready'],
  },
  finance: {
    screens: ['today', 'approvals', 'orders', 'housejobs', 'problems', 'customers', 'warehouse', 'accounts', 'cash', 'parties', 'coupons', 'stats', 'activity', 'myreports'], // (#293) (customers: decision 6, #67) wh: (W-19) (#386)
    bar: ['today', 'orders', 'accounts', 'cash'], // (owner, 29 Nov: «الخزنة والبنوك» instead of Coupons, #75)
    needs: ['transfers', 'unpaidOrders', 'billsOverdue', 'jobsUnpriced', 'lowBlanks', 'lowSupplies', 'noCosts', 'myPending'],
    nums: ['paid', 'unpaid', 'expenses', 'net'],
    quick: ['accounts', 'coupons', 'orders'],
    live: ['noCosts'],
  },
  catalogue: {
    screens: ['today', 'approvals', 'rights', 'products', 'library', 'activity', 'myreports'], // (#293; «طلبات الحقوق» under «العملاء»: #297) (#386)
    bar: ['today', 'products', 'library'],
    needs: ['myPending', 'noPhoto', 'pausedDesigns'],
    // (Their «الأرقام» card has the products and designs; «نظرة سريعة» doesn't repeat them: Management, 1 Dec.)
    nums: [],
    quick: ['products', 'library', 'library'],
    live: ['myPending'],
  },
};
const MONEY_NUMS = ['paid', 'unpaid', 'expenses', 'net'];
/** The open screen's title (#dash-title): the menu's words. */
const TITLE = {
  orders: { en: 'All orders', ar: 'كل الطلبات' },
  queue: { en: 'Production', ar: 'الإنتاج' },
  accounts: { en: 'Accounts', ar: 'الحسابات' },
  myRequests: { en: 'My requests', ar: 'طلباتي للموافقة' },
};
const HELLO = { en: (n) => `Hello, ${n}`, ar: (n) => `أهلًا، ${n}` };

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  // Orders: a new one, one waiting for the shop's review (a print file too small), one ready to ship.
  O.ready = await placeOrder({ name: 'Laila Mostafa', phone: '01033344455' }, [['tshirt'], ['mug']]);
  O.review = await placeOrder({ name: 'Sara Hassan', phone: '01299988877' }, [['mug', true]]);
  O.fresh = await placeOrder({ name: 'أحمد سعيد', phone: '01244455566' });
  const items = async (o) => (await asOwner('/api/admin/orders', 'GET')).orders.find((x) => x.id === o.id).items;
  for (const it of await items(O.ready)) await madeOutside(asOwner, it.id);
  assert.strictEqual((await items(O.review))[0].status, 'review', 'a print file too small waits for the shop');
  // Catalogue changes a product: it waits for Management ("Your latest changes", "waiting for Management").
  const mona = (await (await post('/api/admin/login', { username: 'mona', password: password('catalogue') })).json()).token;
  const was = await (await call('/api/admin/catalog/mug', 'GET', undefined, mona)).json();
  const put = await call('/api/admin/catalog/mug', 'PUT', { name: { en: 'Mug ok', ar: (was.name && was.name.ar) || 'مج' } }, mona);
  assert.strictEqual(put.status, 202, await put.clone().text());
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(role, { lang, width }) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 1000 ? 800 : 900 } });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => d.accept().catch(() => {}));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#username', PEOPLE[role].username);
  await page.fill('#password', password(role));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  // (Today is drawn once the counts came: the cards are there.)
  await page.waitForSelector('#tab-today .na-need');
  return { ctx, page };
}
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
}

/** Today: hello with the name, the role's cards, numbers and shortcuts, nothing of another role's. */
async function checkToday(page, role, lang) {
  const E = EXPECT[role];
  const today = await page.evaluate(() => {
    const box = document.getElementById('tab-today');
    return {
      hello: box.querySelector('.na-hello h1').textContent,
      titleShown: document.getElementById('dash-title').getClientRects().length > 0,
      header: getComputedStyle(document.querySelector('.site-header')).display,
      needs: [...box.querySelectorAll('.na-need[data-need], .na-qline')].map((n) => ({ key: n.dataset.need, button: n.tagName === 'BUTTON', go: n.dataset.go || '', zero: n.classList.contains('zero') })),
      nums: [...box.querySelectorAll('.na-num[data-num]')].map((n) => n.dataset.num),
      quick: [...box.querySelectorAll('.na-quick .btn[data-go]')].map((b) => b.dataset.go),
      latest: [...box.querySelectorAll('.na-latest .row[data-go-order]')].map((r) => ({ n: r.dataset.goOrder, amt: r.querySelector('.amt').textContent })),
      headings: [...box.querySelectorAll('.na-h2')].map((h) => h.textContent),
      mine: [...box.querySelectorAll('.na-mine li')].map((li) => li.textContent),
      goes: [...box.querySelectorAll('[data-go]')].map((b) => b.dataset.go),
      text: box.innerText,
    };
  });
  assert.strictEqual(today.hello, HELLO[lang](PEOPLE[role].name), 'hello with the name');
  assert.strictEqual(today.titleShown, false, 'no page title over Today');
  assert.strictEqual(today.header, 'none', 'the site\'s header is hidden once signed in');
  assert.deepStrictEqual(today.needs.map((n) => n.key).sort(), E.needs.slice().sort(), 'the role\'s cards');
  for (const n of today.needs) assert.strictEqual(n.button, !n.zero, `${n.key}: a card with something is a button, one at 0 is not`);
  for (const k of E.live) assert.ok(today.needs.find((n) => n.key === k && n.button && n.go), `${k}: something to do`);
  assert.deepStrictEqual(today.nums, E.nums, 'the role\'s numbers');
  assert.deepStrictEqual(today.quick, E.quick, 'the role\'s shortcuts');
  assert.doesNotMatch(today.text, /\bsh\.|undefined|NaN/, 'every label has its words');
  if (role === 'catalogue') {
    // No orders parts; their own latest changes instead.
    assert.deepStrictEqual(today.latest, []);
    assert.ok(!today.goes.some((g) => ['orders', 'queue', 'review'].includes(g)), JSON.stringify(today.goes));
    assert.ok(today.headings.includes(lang === 'en' ? 'Your latest changes' : 'آخر تعديلاتك'), JSON.stringify(today.headings));
    assert.strictEqual(today.mine.length, 1);
    assert.match(today.mine[0], lang === 'en' ? /Waiting/ : /مستني|منتظر|في الانتظار/);
  } else {
    assert.ok(today.headings.includes(lang === 'en' ? 'Latest orders' : 'آخر الطلبات'), JSON.stringify(today.headings));
    assert.deepStrictEqual(today.latest.map((r) => r.n), [O.fresh.number, O.review.number, O.ready.number], 'newest first');
  }
  if (role === 'operations') {
    // No money anywhere: no money numbers, no amounts in the latest orders.
    assert.ok(!today.nums.some((k) => MONEY_NUMS.includes(k)));
    assert.deepStrictEqual(today.latest.map((r) => r.amt), ['', '', '']);
    assert.doesNotMatch(today.text, /EGP|ج\.م/);
  }
  if (role === 'owner' || role === 'finance') {
    assert.ok(today.latest.every((r) => /EGP|ج\.م/.test(r.amt)), JSON.stringify(today.latest));
  }
  if (role === 'finance') {
    assert.ok(!today.needs.some((n) => n.key === 'review') && !today.goes.includes('review'), 'no Review for Finance');
    assert.strictEqual(await page.isVisible('#na-nav [data-tab="review"]'), false);
  }
}

/** The menu: on a computer the side menu (and the top bar); on a phone the bottom bar and the More sheet. */
async function checkMenu(page, role, width) {
  const E = EXPECT[role];
  if (width >= 1000) {
    const nav = await page.evaluate(() => {
      const out = { links: [], groups: [] };
      let g = null;
      for (const el of document.querySelectorAll('#na-nav > *')) {
        const shown = el.getClientRects().length > 0;
        if (el.classList.contains('na-group')) { g = { name: el.dataset.group, shown, links: 0 }; out.groups.push(g); continue; }
        if (shown) { out.links.push(el.dataset.tab); if (g) g.links++; }
      }
      out.bar = getComputedStyle(document.getElementById('na-bottom')).display;
      return out;
    });
    assert.deepStrictEqual(nav.links, E.screens, 'the side menu lists exactly the screens this role may open');
    for (const g of nav.groups) assert.strictEqual(g.shown, g.links > 0, `group "${g.name}": a title only over links`);
    // «الفلوس» only over the money screens (one order for every role: #293).
    const money = nav.groups.find((g) => g.name === 'money');
    assert.strictEqual(money.shown, role !== 'operations' && role !== 'catalogue', `«الفلوس» for ${role}`);
    assert.strictEqual(nav.bar, 'none', 'no bottom bar on a computer');
    for (const sel of ['#na-q', '.na-top [data-lang-toggle]', '#logout', '#me-btn']) assert.strictEqual(await page.isVisible(sel), true, sel);
    return;
  }
  assert.strictEqual(await page.isVisible('#na-side'), false, 'no side menu on a phone');
  for (const sel of ['.na-top [data-lang-toggle]', '#logout', '#me-btn']) assert.strictEqual(await page.isVisible(sel), false, `${sel}: in the More sheet on a phone`);
  assert.strictEqual(await page.isVisible('#na-q'), true, 'the search box stays');
  const bar = await page.$$eval('#na-bottom button[data-go]', (bs) => bs.map((b) => b.dataset.go));
  assert.deepStrictEqual(bar, E.bar, 'the bottom bar: the role\'s main screens');
  await page.click('#na-bottom [data-more]');
  await page.waitForSelector('#na-sheet');
  const sheet = await page.evaluate(() => {
    const groupOf = (tab) => {
      let n = document.querySelector(`#na-nav [data-tab="${tab}"]`).previousElementSibling;
      while (n && !n.classList.contains('na-group')) n = n.previousElementSibling;
      return n ? n.textContent : '';
    };
    const kids = [...document.querySelectorAll('#na-sheet > *')];
    const go = kids.filter((k) => k.matches('.na-link[data-go]'));
    const titles = kids.filter((k) => k.classList.contains('na-group'));
    const r = document.getElementById('na-sheet').getBoundingClientRect();
    return {
      go: go.map((b) => b.dataset.go),
      titles: titles.map((t) => t.textContent),
      // («الموافقات» has no heading; «المخزن» a 16 px gap instead of one: #293.)
      wantTitles: [...new Set(go.map((b) => groupOf(b.dataset.go)))].filter(Boolean),
      storeGap: !go.some((b) => b.dataset.go === 'warehouse') || go.find((b) => b.dataset.go === 'warehouse').previousElementSibling.classList.contains('na-gap'),
      firstTop: go.length ? go[0].getBoundingClientRect().top - r.top : 0,
      followed: titles.every((t) => t.nextElementSibling && t.nextElementSibling.classList.contains('na-link')),
      sheetButtons: kids.filter((k) => k.dataset.sheet && k.dataset.sheet !== 'close').map((b) => b.dataset.sheet),
      inside: r.left >= 0 && r.right <= innerWidth,
    };
  });
  assert.deepStrictEqual(sheet.go, E.screens.filter((s) => !E.bar.includes(s)), 'More: every other screen this role may open');
  assert.deepStrictEqual(sheet.titles.slice(0, -1), sheet.wantTitles, 'group titles only over groups with links');
  assert.ok(sheet.followed, 'every title has a link under it');
  assert.ok(sheet.storeGap, '«المخزن»: a gap above it, no heading');
  assert.ok(sheet.firstTop >= 46, `the first entry clear of the ✕ (${sheet.firstTop})`);
  assert.deepStrictEqual(sheet.sheetButtons, ['report', 'pw', 'lang', 'out'], '«بلّغ الفريق التقني» first under the name line (#386)');
  assert.ok(sheet.inside, 'the sheet fits the screen');
  assert.strictEqual(await noSideScroll(page), true, 'no sideways scrolling with the sheet open');
}

/** The More sheet closes with Escape and a tap outside it; its language line switches the language. */
async function checkSheet(page, role, lang) {
  // (The sheet is open from checkMenu.) Escape: closed, the keyboard back on More.
  await page.keyboard.press('Escape');
  await page.waitForSelector('#na-sheet', { state: 'detached' });
  assert.strictEqual(await page.locator('.na-scrim').count(), 0);
  assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-more')), true);
  // A tap outside it (on the dimmed page above it).
  await page.click('#na-bottom [data-more]');
  await page.waitForSelector('#na-sheet');
  await page.click('.na-scrim', { position: { x: 180, y: 20 } });
  await page.waitForSelector('#na-sheet', { state: 'detached' });
  assert.strictEqual(await page.locator('.na-scrim').count(), 0);
  // The language, from the sheet: Today and the bar follow at once.
  const other = lang === 'en' ? 'ar' : 'en';
  await page.click('#na-bottom [data-more]');
  await page.click('#na-sheet [data-sheet="lang"]');
  await page.waitForFunction((l) => document.documentElement.lang === l, other);
  await page.waitForSelector('#na-sheet', { state: 'detached' });
  await page.waitForFunction((h) => document.querySelector('#tab-today .na-hello h1').textContent === h, HELLO[other](PEOPLE[role].name));
  assert.strictEqual(await page.evaluate(() => document.documentElement.dir), other === 'ar' ? 'rtl' : 'ltr');
  assert.strictEqual((await page.textContent('#na-bottom [data-go="today"]')).trim(), other === 'en' ? 'Today' : 'اليوم');
  assert.strictEqual(await noSideScroll(page), true, `no sideways scrolling in ${other}`);
  return other;
}

/** A card on Today opens its screen (with its filter set), titled with the menu's words. */
async function checkCard(page, role, lang, width) {
  const card = { owner: 'fresh', operations: 'toMake', finance: 'noCosts', catalogue: 'myPending' }[role];
  const tab = await page.getAttribute(`#tab-today [data-need="${card}"]`, 'data-go');
  await page.click(`#tab-today [data-need="${card}"]`);
  await page.waitForSelector(`#tab-${tab}:not([hidden])`);
  assert.strictEqual(await page.isHidden('#tab-today'), true);
  const title = { orders: TITLE.orders, queue: TITLE.queue, accounts: TITLE.accounts, approvals: TITLE.myRequests }[tab];
  assert.strictEqual(await page.textContent('#dash-title'), title[lang]);
  assert.strictEqual(await page.isVisible('#dash-title'), true);
  // The menu shows where we are.
  if (width >= 1000) assert.deepStrictEqual(await page.$$eval('#na-nav .na-link.active', (bs) => bs.map((b) => b.dataset.tab)), [tab]);
  else if (EXPECT[role].bar.includes(tab)) assert.deepStrictEqual(await page.$$eval('#na-bottom button.on', (bs) => bs.map((b) => b.dataset.go)), [tab]);
  if (role === 'owner') {
    // "New orders": All orders with the "New" chip on, the new order in the list.
    assert.strictEqual(tab, 'orders');
    await page.waitForFunction(() => window.AdminOrderFilters && AdminOrderFilters.filters.chip === 'received' && document.getElementById('orders').dataset.for === JSON.stringify(AdminOrderFilters.query()), null, { timeout: 15000 });
    assert.strictEqual(await page.getAttribute('[data-of-chip="received"]', 'aria-pressed'), 'true');
    const rows = await page.$$eval('#orders tr.order-row td:first-child strong', (els) => els.map((e) => e.textContent));
    assert.ok(rows.includes(O.fresh.number) && !rows.includes(O.ready.number), JSON.stringify(rows));
  } else if (role === 'operations') {
    assert.strictEqual(tab, 'queue');
    await page.waitForSelector('#tab-queue .queue-row');
  } else if (role === 'finance') {
    assert.strictEqual(tab, 'accounts');
  } else {
    assert.strictEqual(tab, 'approvals');
    await page.waitForSelector('#tab-approvals .apv-card');
  }
  assert.strictEqual(await noSideScroll(page), true, `no sideways scrolling on ${tab}`);
  await goTab(page, 'today');
  await page.waitForSelector('#tab-today .na-need');
}

/** The one search box: an order by its number, Enter opens it in All orders; Catalogue finds products only. */
async function checkSearch(page, role) {
  if (role === 'catalogue') {
    await page.fill('#na-q', 'mug');
    await page.waitForSelector('#na-results:not([hidden]) .na-res');
    assert.deepStrictEqual(await page.$$eval('#na-results h5', (hs) => hs.length), 1, 'products only');
    assert.strictEqual(await page.locator('#na-results [data-pick]').count() > 0, true);
    await page.press('#na-q', 'Enter');
    await page.waitForSelector('#tab-products:not([hidden])');
    assert.strictEqual(await page.inputValue('#na-q'), '', 'the box is empty for the next search');
    await goTab(page, 'today');
    return;
  }
  const n = O.review.number;
  await page.fill('#na-q', n);
  await page.waitForFunction((num) => {
    const box = document.getElementById('na-results');
    const first = box && !box.hidden && box.querySelector('.na-res');
    return first && first.textContent.includes(num);
  }, n);
  const heads = await page.$$eval('#na-results h5', (hs) => hs.map((h) => h.textContent));
  assert.ok(heads.length >= 1 && heads[0] === (await page.evaluate(() => POD.t('sh.found.orders'))), JSON.stringify(heads));
  if (role === 'finance') assert.ok(!heads.includes(await page.evaluate(() => POD.t('sh.found.products'))), 'Finance: no products');
  await page.press('#na-q', 'Enter');
  await page.waitForSelector('#tab-orders:not([hidden])');
  await page.waitForFunction((num) => window.AdminOrderFilters && AdminOrderFilters.filters.q === num && document.getElementById('orders').dataset.for === JSON.stringify(AdminOrderFilters.query()), n, { timeout: 15000 });
  assert.strictEqual(await page.inputValue('#of-q'), n);
  assert.deepStrictEqual(await page.$$eval('#orders tr.order-row td:first-child strong', (els) => els.map((e) => e.textContent)), [n]);
  assert.strictEqual(await page.inputValue('#na-q'), '', 'the box is empty for the next search');
  // (And the order itself open beside the list, its row marked: QA #67. On a phone it fills the screen: closed with ✕.)
  await page.waitForSelector('#na-panel.na-panel-order');
  assert.strictEqual(await page.textContent('#na-panel-h'), n);
  await page.waitForSelector('#orders tr.order-row.open');
  await page.click('#na-panel [data-panel-close]');
  await page.waitForSelector('#na-panel', { state: 'detached' });
  await goTab(page, 'today');
  await page.waitForSelector('#tab-today .na-need');
}

const COMBOS = {
  owner: [['en', 1366], ['ar', 1366], ['ar', 360], ['en', 360]],
  operations: [['ar', 1366], ['en', 360]],
  finance: [['en', 1366], ['ar', 360]],
  catalogue: [['ar', 1366], ['en', 360]],
};
for (const role of Object.keys(COMBOS)) {
  test(`${role}: lands on Today with its own parts; the menu lists its screens; a card and the search box open them; More sheet on a phone`, { timeout: 240000 }, async () => {
    for (const [lang, width] of COMBOS[role]) {
      const { ctx, page } = await signIn(role, { lang, width });
      try {
        assert.strictEqual(await page.evaluate(() => document.documentElement.lang), lang);
        await checkToday(page, role, lang);
        assert.strictEqual(await noSideScroll(page), true, `${role} ${lang} ${width}: no sideways scrolling on Today`);
        await shot(page, `${role}-today-${lang}-${width}`);
        await checkMenu(page, role, width);
        if (width < 1000) {
          await shot(page, `${role}-more-${lang}-${width}`);
          const now = await checkSheet(page, role, lang);
          // (Back to the language the rest is checked in.)
          await page.click('#na-bottom [data-more]');
          await page.click('#na-sheet [data-sheet="lang"]');
          await page.waitForFunction((l) => document.documentElement.lang === l, lang);
          assert.notStrictEqual(now, lang);
        } else if (role === 'owner' && lang === 'en') {
          // The top bar's language button on a computer.
          await page.click('.na-top [data-lang-toggle]');
          await page.waitForFunction((h) => document.querySelector('#tab-today .na-hello h1').textContent === h, HELLO.ar(PEOPLE.owner.name));
          await page.click('.na-top [data-lang-toggle]');
          await page.waitForFunction((h) => document.querySelector('#tab-today .na-hello h1').textContent === h, HELLO.en(PEOPLE.owner.name));
        }
        await checkCard(page, role, lang, width);
        await checkSearch(page, role);
        assert.strictEqual(await noSideScroll(page), true);
        assert.deepStrictEqual(page.errors, [], `${role} ${lang} ${width}: no page errors`);
      } finally {
        await ctx.close();
      }
    }
  });
}

// ---------- QA #71 and #72 (29 Nov) ----------
test('phone: a product picked in the search is brought into view; an order number stays on one line; the red Yes stays red under the mouse', async () => {
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 360 });
  try {
    // #72 3a: an order's number never splits ("POD-" / "1007"); a long name is cut with "…".
    await page.fill('#na-q', String(O.fresh.number).replace(/\D/g, '').slice(-4));
    await page.waitForSelector('#na-results:not([hidden]) .na-res-no');
    const lines = await page.$eval('#na-results .na-res-no', (b) => { const r = b.getBoundingClientRect(); return r.height / parseFloat(getComputedStyle(b).lineHeight || '20'); });
    assert.ok(lines < 1.6, `one line (${lines})`);
    await page.fill('#na-q', '');
    // #71: picking a product opens Products with that product's row on screen (not only the filters).
    await page.fill('#na-q', 'mug');
    await page.waitForFunction(() => [...document.querySelectorAll('#na-results:not([hidden]) h5')].some((x) => /منتج|Product/i.test(x.textContent)));
    const id = await page.evaluate(() => {
      const h = [...document.querySelectorAll('#na-results h5')].find((x) => /منتج|Product/i.test(x.textContent));
      let el = h && h.nextElementSibling;
      while (el && !el.matches('.na-res')) el = el.nextElementSibling;
      if (!el) return null;
      el.click();
      return true;
    });
    assert.ok(id, 'a product result');
    await page.waitForSelector('#pm-rows .pm-row');
    await page.waitForFunction(() => {
      const row = document.querySelector('#pm-rows .pm-row');
      const bar = document.getElementById('na-bottom');
      const r = row && row.getBoundingClientRect();
      const bottom = innerHeight - (bar && bar.offsetParent ? bar.getBoundingClientRect().height : 0);
      return r && r.top >= 0 && r.top < bottom - 40;
    }, null, { timeout: 4000 });
    // #72 1: the red "Yes" of a warning box keeps its colour under the mouse (it turned almost white).
    await page.evaluate(() => {
      const b = document.createElement('button');
      Object.assign(b, { id: 'qa-danger', className: 'btn btn-danger ask-danger', textContent: 'أيوه' });
      b.style.cssText = 'position:fixed;top:120px;left:20px;z-index:99999';
      document.body.appendChild(b);
    });
    await page.hover('#qa-danger');
    const bg = await page.$eval('#qa-danger', (b) => getComputedStyle(b).backgroundColor);
    const [r, g, bl] = bg.match(/\d+/g).map(Number);
    assert.ok(r > 120 && g < 90 && bl < 90, `still red under the mouse: ${bg}`);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('#72: a cancelled order\'s page has no "Thanks! Your order is registered" box, even from its "new" link', async () => {
  const o = await placeOrder({ name: 'Hany Adel', phone: '01055566677' });
  await asOwner(`/api/admin/orders/${o.id}/cancel`, 'POST', { reason: 'customer asked' });
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 } });
  try {
    const page = await ctx.newPage();
    await page.goto(`${srv.base}/order?id=${o.id}&k=${o.key}&new=1`);
    await page.waitForSelector('.cancelled-card, .track-card');
    assert.strictEqual(await page.locator('#placed-h').count(), 0, 'no thank-you box');
    assert.strictEqual(await page.locator('a[href="/guarantee"]').count(), 0, 'no money-back guarantee');
    // A live order opened from the same kind of link still says thank you.
    const live = await placeOrder({ name: 'Hany Adel', phone: '01055566677' });
    await page.goto(`${srv.base}/order?id=${live.id}&k=${live.key}&new=1`);
    await page.waitForSelector('#placed-h');
  } finally {
    await ctx.close();
  }
});
