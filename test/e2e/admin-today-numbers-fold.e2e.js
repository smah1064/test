'use strict';

// «الأرقام» on «اليوم» folded into one line on a phone (owner's decision, 1 Dec 2026: issue #129), in the browser
// against a real server with real orders, one job at a workshop and an Operations member. At 360 px, for Operations and
// Management, in Arabic and English: the card starts as one line «الأرقام  ٢ مستني يتبعت، ١ عند المطابع والورش، ٠ رجعت
// ومستنية الفحص» (no printing in house, #240: the three groups of «الإنتاج»; the shared separator, never «·» next to Arabic digits), a button at least 56 px tall with
// aria-expanded and aria-controls on the card's body, read as "The numbers, collapsed"; the first task card starts
// on the first screen; a tap opens the card as it was (the now numbers, the period chips, «كل الإحصائيات ←») and
// turns the arrow up, another folds it; the phone keeps the choice across a reload; Today drawn again with new numbers
// keeps it; a phone whose storage can't be read starts folded and still opens. Nothing sideways. At 1366 px there is no
// line and the card is as it was. No page error. Screenshots (Arabic, folded and open) go to FOLD_SHOTS=<dir>.
// Issue #134 (1 Dec 2026): Catalogue's own card folds the same way («الأرقام  ١٢١ منتج على الموقع، ٠ من غير صورة،
// ٦٧٤ تصميم جاهز»; the same kept choice, pod-today-numbers-open), its first task on the first screen, as it was at
// 1366 px; in English at 360 px the line takes at most two lines with the title above them, each number whole with its
// words, no line starting with «·»; at 560 px the title stays beside them; Arabic as it was.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.FOLD_SHOTS || '';
let srv;
let browser;
let token;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
const PEOPLE = { operations: { username: 'karim', password: 'karim-long-password' }, owner: { password: 'secret' }, catalogue: { username: 'mai', password: 'mai-long-password-1' } };

async function mugOrder(name) {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 52) });
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const orders = [];
  for (const n of ['Ali', 'Mona', 'Rana']) orders.push(await mugOrder(n));
  // One job at a workshop: «١ عند المطابع والورش».
  const h = await asOwner('/api/admin/houses', 'POST', { name: 'ورشة الأمل', whatsapp: '01112223355' });
  const due = new Date(Date.now() + 2 * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  await asOwner(`/api/admin/items/${orders[0].items[0].id}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], due });
  const made = await asOwner('/api/admin/staff', 'POST', { name: 'Karim كريم', username: 'karim', roles: ['operations'] });
  await post('/api/admin/setup', { token: new URL(made.setupLink, srv.base).searchParams.get('setup'), password: PEOPLE.operations.password });
  // Catalogue (issue #134): its own «الأرقام» card; a new product with no photo of its own yet gives it a task.
  const mai = await asOwner('/api/admin/staff', 'POST', { name: 'Mai مي', username: 'mai', roles: ['catalogue'] });
  await post('/api/admin/setup', { token: new URL(mai.setupLink, srv.base).searchParams.get('setup'), password: PEOPLE.catalogue.password });
  await asOwner('/api/admin/catalog', 'POST', { id: 'kids-cap', template: 'cap', name: { en: 'Kids cap', ar: 'كاب أطفال' } });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who, lang, width = 360, shots = false, blockStorage = false }) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: shots ? 2 : 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  // (A phone whose storage can't be read or written for this: private mode, blocked site data.)
  if (blockStorage) {
    await ctx.addInitScript(() => {
      const get = Storage.prototype.getItem;
      const set = Storage.prototype.setItem;
      Storage.prototype.getItem = function (k) { if (k === 'pod-today-numbers-open') throw new Error('blocked'); return get.call(this, k); };
      Storage.prototype.setItem = function (k, v) { if (k === 'pod-today-numbers-open') throw new Error('blocked'); return set.call(this, k, v); };
    });
  }
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  await signIn(page, who);
  return { ctx, page };
}
async function signIn(page, who) {
  if (await page.isVisible('#login #password')) {
    if (PEOPLE[who].username) await page.fill('#username', PEOPLE[who].username);
    await page.fill('#password', PEOPLE[who].password);
    await page.click('#login button[type=submit]');
  }
  await page.waitForSelector(`#tab-today:not([hidden]) ${who === 'catalogue' ? '[data-today-catalogue]' : '[data-today-numbers]'}`);
  await page.waitForSelector('#tab-today .na-need');
}
const FOLD = '#tab-today [data-tn-fold]';
const BODY = '#tab-today #tn-body';
const state = (page) => page.evaluate(() => {
  const b = document.querySelector('#tab-today [data-tn-fold]');
  const body = document.getElementById(b.getAttribute('aria-controls'));
  const chev = b.querySelector('.tn-fold-chev svg');
  const r = b.getBoundingClientRect();
  // (The arrow turns in .15 s: where it ends.)
  for (const a of chev.getAnimations()) a.finish();
  return {
    expanded: b.getAttribute('aria-expanded'),
    bodyShown: !!(body && body.offsetParent !== null),
    height: Math.round(r.height),
    turned: getComputedStyle(chev).transform !== 'none',
    sideways: document.documentElement.scrollWidth > innerWidth,
  };
});
const shot = async (page, name, on) => {
  if (!SHOTS || !on) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
};

// (Each phone test adds two orders: the open orders, and those not sent yet, go up by two each time.)
let openOrders = 3;
const digits = (n, lang) => (lang === 'ar' ? String(n).replace(/[0-9]/g, (d) => String.fromCharCode(0x0660 + Number(d))) : String(n));
const LINE = {
  ar: (n) => `الأرقام ${digits(n - 1, 'ar')} مستني يتبعت، ١ عند المطابع والورش، ٠ رجعت ومستنية الفحص`,
  en: (n) => `The numbers ${n - 1} waiting to be sent · 1 at printers & workshops · 0 back, to check`,
};
const NAME = { ar: 'الأرقام', en: 'The numbers' };

for (const [who, lang] of [['operations', 'ar'], ['owner', 'en'], ['owner', 'ar'], ['operations', 'en']]) {
  test(`${who} (${lang}), 360 px: one line on top, the tasks on the first screen; a tap opens and folds; kept`, { timeout: 120000 }, async () => {
    const shots = !!SHOTS && who === 'operations' && lang === 'ar';
    const { ctx, page } = await open({ who, lang, shots });
    try {
      // Folded on opening: the line, a button with its words, the card's body hidden.
      const text = (await page.innerText(FOLD)).replace(/\s+/g, ' ').trim();
      assert.strictEqual(text, LINE[lang](openOrders));
      if (lang === 'ar') assert.doesNotMatch(text, /·/, 'the Arabic line has no «·» next to its digits');
      assert.strictEqual(await page.getAttribute(FOLD, 'aria-controls'), 'tn-body');
      let s = await state(page);
      assert.deepStrictEqual(s, { expanded: 'false', bodyShown: false, height: s.height, turned: false, sideways: false });
      assert.ok(s.height >= 56, `the line is ${s.height} px tall`);
      // (A screen reader: "The numbers, collapsed", the three numbers as its description.)
      assert.strictEqual(await page.getByRole('button', { name: NAME[lang], exact: true, expanded: false }).count(), 1);
      // The first task card starts on the first screen, under the line.
      const gap = await page.evaluate(() => document.querySelector('#tab-today .na-need').getBoundingClientRect().top - document.getElementById('tab-today').getBoundingClientRect().top);
      assert.ok(gap < 300, `the first task card starts ${Math.round(gap)} px down Today`);
      const card = await page.$eval('#tab-today .na-need', (e) => e.getBoundingClientRect().bottom);
      assert.ok(card < 780, 'a whole task card is on the first screen');
      await shot(page, 'p129-folded', shots);

      // A tap: the card as it was (now numbers, the period chips, the full statistics link), the arrow up.
      await page.tap(FOLD);
      s = await state(page);
      assert.deepStrictEqual(s, { expanded: 'true', bodyShown: true, height: s.height, turned: true, sideways: false });
      assert.strictEqual(await page.getByRole('button', { name: NAME[lang], exact: true, expanded: true }).count(), 1);
      for (const k of ['openOrders', 'toSend', 'atHouses', 'back']) assert.ok(await page.isVisible(`${BODY} > .tn-row [data-tn="${k}"]`), k);
      assert.strictEqual(await page.locator(`${BODY} .tn-chips .na-chip:visible`).count(), 4);
      assert.ok(await page.isVisible(`${BODY} [data-tn-row="month"]`));
      assert.ok(await page.isVisible(`${BODY} .tn-more`), 'the full statistics one tap away');
      assert.strictEqual(await page.isVisible(`${BODY} .tn-h > span`), false, 'the title is said once, on the line');
      await shot(page, 'p129-open', shots);
      // A period chip: the card stays open.
      await page.tap(`${BODY} [data-tn-period="today"]`);
      assert.ok(await page.isVisible(`${BODY} [data-tn-row="today"]`));
      assert.strictEqual((await state(page)).expanded, 'true');

      // Kept across a reload.
      await page.reload();
      await signIn(page, who);
      assert.strictEqual((await state(page)).expanded, 'true');
      assert.ok((await state(page)).bodyShown);

      // Today drawn again with new numbers (a new order, Today opened again): still open; then folded and drawn
      // again: still folded.
      await mugOrder(`New ${who} ${lang}`);
      await goTab(page, 'today');
      const four = digits(openOrders + 1, lang);
      await page.waitForFunction((n) => document.querySelector('#tab-today [data-tn="openOrders"] b').textContent.trim() === n, four);
      assert.strictEqual((await state(page)).expanded, 'true');
      assert.ok((await state(page)).bodyShown);
      await page.tap(FOLD);
      s = await state(page);
      assert.deepStrictEqual(s, { expanded: 'false', bodyShown: false, height: s.height, turned: false, sideways: false });
      await mugOrder(`Newer ${who} ${lang}`);
      await goTab(page, 'today');
      const five = digits(openOrders + 2, lang);
      await page.waitForFunction((n) => document.querySelector('#tab-today [data-tn="openOrders"] b').textContent.trim() === n, five);
      assert.strictEqual((await state(page)).expanded, 'false');
      openOrders += 2;
      await page.reload();
      await signIn(page, who);
      assert.strictEqual((await state(page)).expanded, 'false');
      assert.strictEqual((await state(page)).bodyShown, false);
      assert.strictEqual((await page.innerText(FOLD)).replace(/\s+/g, ' ').trim(), LINE[lang](openOrders));
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

test('360 px, storage blocked: folded on opening, still opens and folds', { timeout: 120000 }, async () => {
  const { ctx, page } = await open({ who: 'owner', lang: 'ar', blockStorage: true });
  try {
    assert.strictEqual((await state(page)).expanded, 'false');
    await page.tap(FOLD);
    assert.strictEqual((await state(page)).expanded, 'true');
    assert.ok((await state(page)).bodyShown);
    await page.tap(FOLD);
    assert.strictEqual((await state(page)).bodyShown, false);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

for (const lang of ['ar', 'en']) {
  test(`1366 px (${lang}): no line, the card as it was, whatever the phone kept`, { timeout: 120000 }, async () => {
    const { ctx, page } = await open({ who: 'owner', lang, width: 1366 });
    try {
      // (Even with "folded" kept from a phone.)
      await page.evaluate(() => { try { localStorage.setItem('pod-today-numbers-open', '0'); } catch (e) { /* ignore */ } });
      await page.reload();
      await signIn(page, 'owner');
      assert.strictEqual(await page.isVisible(FOLD), false);
      assert.strictEqual(await page.locator('#tab-today [data-today-numbers] .tn-fold-h').evaluate((e) => getComputedStyle(e).display), 'none');
      assert.ok(await page.isVisible(BODY));
      assert.strictEqual((await page.innerText('#tab-today [data-today-numbers] .tn-h > span')).trim(), NAME[lang]);
      assert.ok(await page.isVisible('#tab-today [data-today-numbers] .tn-more'));
      assert.strictEqual(await page.locator('#tab-today [data-today-numbers] .tn-row:visible').count(), 2);
      assert.strictEqual(await page.locator('#tab-today [data-today-numbers]').evaluate((e) => getComputedStyle(e).paddingTop), '16px');
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

// ---------- Issue #134 (1 Dec 2026): Catalogue's card folds the same way; the English line keeps each number whole ----------

/** The folded line's numbers, line by line as drawn: each line's text and where the title is. */
const lines = (page) => page.evaluate(() => {
  const b = document.querySelector('#tab-today [data-tn-fold]');
  const n = b.querySelector('.tn-fold-n');
  const rows = [];
  const walk = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    for (let i = 0; i < node.data.length; i++) {
      const r = document.createRange();
      r.setStart(node, i);
      r.setEnd(node, i + 1);
      const box = r.getClientRects()[0];
      if (!box || !box.width) continue;
      const top = Math.round(box.top + box.height / 2);
      let row = rows.find((x) => Math.abs(x.top - top) < 6);
      if (!row) rows.push(row = { top, chars: [] });
      row.chars.push([box.left, node.data[i]]);
    }
  }
  const rtl = getComputedStyle(n).direction === 'rtl';
  const text = rows.sort((a, c) => a.top - c.top).map((row) => row.chars.sort((a, c) => (rtl ? c[0] - a[0] : a[0] - c[0])).map((c) => c[1]).join('').trim());
  const tr = b.querySelector('.tn-fold-t').getBoundingClientRect();
  const nr = n.getBoundingClientRect();
  return { text, titleAbove: tr.bottom <= nr.top + 1, height: Math.round(b.getBoundingClientRect().height), numbersWidth: Math.round(nr.width) };
});
const CAT = '#tab-today [data-today-catalogue]';
const catNow = async () => {
  const tok = (await (await post('/api/admin/login', { username: PEOPLE.catalogue.username, password: PEOPLE.catalogue.password })).json()).token;
  return (await (await fetch(`${srv.base}/api/admin/today`, { headers: { Authorization: `Bearer ${tok}` } })).json()).catalogue.now;
};

test('Catalogue (ar), 360 px: «الأرقام» one line on top, the first task on the first screen; a tap opens and folds; kept', { timeout: 120000 }, async () => {
  const { ctx, page } = await open({ who: 'catalogue', lang: 'ar', shots: !!SHOTS });
  try {
    const now = await catNow();
    assert.ok(Number.isInteger(now.designs), 'the ready designs came');
    const text = (await page.innerText(FOLD)).replace(/\s+/g, ' ').trim();
    assert.strictEqual(text, `الأرقام ${digits(now.live, 'ar')} منتج على الموقع، ${digits(now.noPhoto, 'ar')} من غير صورة، ${digits(now.designs, 'ar')} تصميم جاهز`);
    assert.doesNotMatch(text, /·/);
    assert.strictEqual(await page.getAttribute(FOLD, 'aria-controls'), 'tc-body');
    let s = await state(page);
    assert.deepStrictEqual(s, { expanded: 'false', bodyShown: false, height: s.height, turned: false, sideways: false });
    assert.ok(s.height >= 56 && s.height <= 90, `the line is ${s.height} px tall`);
    assert.strictEqual(await page.getByRole('button', { name: 'الأرقام', exact: true, expanded: false }).count(), 1);
    // The first task (a card with something) is whole on the first screen.
    const first = await page.$eval('#tab-today .na-need:not(.zero)', (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; });
    assert.ok(first[0] < 300 && first[1] < 780, `the first task is at ${first}`);
    await shot(page, 'p134-cat-folded', !!SHOTS);

    // A tap: the card as it was (the tiles, the chips, the period), the title said once.
    await page.tap(FOLD);
    s = await state(page);
    assert.deepStrictEqual(s, { expanded: 'true', bodyShown: true, height: s.height, turned: true, sideways: false });
    for (const k of ['live', 'off', 'noPhoto', 'designs']) assert.ok(await page.isVisible(`${CAT} #tc-body [data-tc="${k}"]`), k);
    assert.strictEqual(await page.locator(`${CAT} #tc-body .tn-chips .na-chip:visible`).count(), 4);
    assert.ok(await page.isVisible(`${CAT} #tc-body [data-tn-row="month"]`));
    assert.strictEqual(await page.isVisible(`${CAT} #tc-body .tn-h`), false, 'the title is said once, on the line');
    const small = await page.$$eval(`${CAT} button`, (els) => els.filter((e) => e.getClientRects().length && e.getBoundingClientRect().height < 44).map((e) => e.outerHTML.slice(0, 80)));
    assert.deepStrictEqual(small, []);
    await shot(page, 'p134-cat-open', !!SHOTS);
    // A period chip keeps it open.
    await page.tap(`${CAT} [data-tn-period="year"]`);
    assert.ok(await page.isVisible(`${CAT} [data-tn-row="year"]`));
    assert.strictEqual((await state(page)).expanded, 'true');

    // Kept across a reload; folded again, kept folded.
    await page.reload();
    await signIn(page, 'catalogue');
    assert.strictEqual((await state(page)).expanded, 'true');
    assert.ok((await state(page)).bodyShown);
    await page.tap(FOLD);
    assert.strictEqual((await state(page)).bodyShown, false);
    await page.reload();
    await signIn(page, 'catalogue');
    s = await state(page);
    assert.strictEqual(s.expanded, 'false');
    assert.strictEqual(s.bodyShown, false);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

for (const [who, lang] of [['owner', 'en'], ['catalogue', 'en'], ['operations', 'en']]) {
  test(`${who} (${lang}), 360 px: the folded line takes at most two lines, a number never parted from its words, no line starts with «·»`, { timeout: 120000 }, async () => {
    const shots = !!SHOTS && who === 'owner';
    const { ctx, page } = await open({ who, lang, shots });
    try {
      const l = await lines(page);
      assert.ok(l.text.length >= 1 && l.text.length <= 2, JSON.stringify(l));
      for (const row of l.text) {
        assert.doesNotMatch(row, /^[·،,]/, `a line starts with a separator: ${JSON.stringify(l.text)}`);
        assert.match(row, /^\d/, `each line starts with a number: ${JSON.stringify(l.text)}`);
      }
      // No number parted from its words.
      const items = await page.$$eval('#tab-today [data-tn-fold] .tn-fold-i', (els) => els.map((e) => new Set([...e.getClientRects()].map((r) => Math.round(r.top + r.height / 2))).size));
      assert.ok(items.length >= 2 && items.every((n) => n === 1), JSON.stringify(items));
      // The title above the numbers: they get the whole width.
      assert.ok(l.titleAbove, JSON.stringify(l));
      assert.strictEqual((await state(page)).sideways, false);
      await shot(page, 'p134-en-line', shots);
      // Still a tap opens it.
      await page.tap(FOLD);
      assert.strictEqual((await state(page)).bodyShown, true);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

test('Arabic, 360 px: the line as it was (the title beside the numbers, two lines at most)', { timeout: 120000 }, async () => {
  for (const who of ['owner', 'catalogue']) {
    const { ctx, page } = await open({ who, lang: 'ar' });
    try {
      const l = await lines(page);
      assert.strictEqual(l.titleAbove, false, `${who}: ${JSON.stringify(l)}`);
      assert.ok(l.text.length <= 2, `${who}: ${JSON.stringify(l)}`);
      for (const row of l.text) assert.doesNotMatch(row, /^[·،]/, `${who}: ${JSON.stringify(l.text)}`);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  }
});

test('English, 560 px: the title stays beside the numbers where they fit in two lines', { timeout: 120000 }, async () => {
  for (const who of ['owner', 'catalogue']) {
    const { ctx, page } = await open({ who, lang: 'en', width: 560 });
    try {
      const l = await lines(page);
      assert.strictEqual(l.titleAbove, false, `${who}: ${JSON.stringify(l)}`);
      assert.ok(l.text.length <= 2, `${who}: ${JSON.stringify(l)}`);
      for (const row of l.text) assert.match(row, /^\d/, `${who}: ${JSON.stringify(l.text)}`);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  }
});

for (const lang of ['ar', 'en']) {
  test(`Catalogue, 1366 px (${lang}): no line, the card as it was, whatever the phone kept`, { timeout: 120000 }, async () => {
    const { ctx, page } = await open({ who: 'catalogue', lang, width: 1366 });
    try {
      await page.evaluate(() => { try { localStorage.setItem('pod-today-numbers-open', '0'); } catch (e) { /* ignore */ } });
      await page.reload();
      await signIn(page, 'catalogue');
      assert.strictEqual(await page.isVisible(FOLD), false);
      assert.strictEqual(await page.locator(`${CAT} .tn-fold-h`).evaluate((e) => getComputedStyle(e).display), 'none');
      assert.ok(await page.isVisible(`${CAT} #tc-body`));
      assert.strictEqual((await page.innerText(`${CAT} .tn-h`)).trim(), NAME[lang]);
      for (const k of ['live', 'off', 'noPhoto', 'designs']) assert.ok(await page.isVisible(`${CAT} [data-tc="${k}"]`), k);
      assert.strictEqual(await page.locator(CAT).evaluate((e) => getComputedStyle(e).paddingTop), '16px');
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}
