'use strict';

// «المخزن» → «استلام» in the browser against a real server: #294 and card 22 (approved by Management on 4 Dec 2026) and
// two fixes from #282. The storekeeper cancels their own receipt note the same day («الغي الإذن», one question, the
// quantities go back, the row stays with «اتلغى»); an older note of theirs is greyed with «ده من يوم تاني» and offers
// «اطلب تصحيح»: the form sends the right numbers and what went wrong to Management («التصحيح مستني الإدارة» with
// «اسحب الطلب» until he answers); his card says what his yes does, and his yes cancels the note and records the right
// one in the storekeeper's name. F23: the bill-matching card at 360 px for Management and Finance stays inside the
// screen; «+١٢» of «آخر أذونات الاستلام» keeps its plus before the number in Arabic. Both languages, 360 and 1366 px,
// nothing sideways, no page or console errors.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, goTab } = require('./helpers');

let srv;
let browser;
let token;
const M = {};
const N = {};
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const post = (url, body, auth) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${auth}` } : {}) }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
async function addMember(name, username, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles });
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
  return (await (await post('/api/admin/login', { username, password: `${username}-long-password` })).json()).token;
}
/** A text as it reads: no direction marks, one space between words. */
const plain = (s) => String(s || '').replace(/[⁦-⁩‎‏]/g, '').replace(/\s+/g, ' ').trim();
const notes = async () => (await asOwner('/api/admin/warehouse/receipts')).notes;

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const keeper = await addMember('محمود حسن', 'mahmoud', ['warehouse']);
  await addMember('هدى', 'hoda', ['finance']);
  const amal = (await asOwner('/api/admin/parties', 'POST', { name: 'أمل للملابس' })).id;
  const item = async (b) => (await asOwner('/api/admin/warehouse/items', 'POST', { unit: 'piece', kind: 'blank', lowAt: 5, ...b })).item;
  M.tee = await item({ name: 'تيشيرت قطن سادة', productId: 'tshirt', suppliers: [{ partyId: amal, price: 95 }] });
  M.mug = await item({ name: 'زمزمية مياه سادة', suppliers: [{ partyId: amal, price: 40 }] });
  const lines = [];
  for (const k of ['tee', 'mug']) for (const l of M[k].lines) lines.push({ materialId: M[k].id, variantId: l.id, counted: 0, unitCost: 10 });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines });
  // Finance's bill with big numbers (the line that went sideways at 360: «٢٬٥٠٠ لسه عند المورد»).
  await asOwner('/api/admin/bills', 'POST', { partyId: amal, no: 'F-0214-ABCDEFGH', date: today(), lines: [{ materialId: M.tee.id, text: 'تيشيرتات قطن مقاسات مختلفة', qty: 12500, price: 95 }, { materialId: M.mug.id, text: 'زمزميات', qty: 20, price: 40 }] });
  const bill = (await (await fetch(`${srv.base}/api/admin/warehouse/receipts`, { headers: { Authorization: `Bearer ${keeper}` } })).json()).toReceive[0];
  const rec = async (body) => { const r = await post('/api/admin/warehouse/receipts', { partyId: amal, billId: bill.id, ...body }, keeper); assert.ok(r.ok, await r.clone().text()); return (await r.json()).note; };
  // The storekeeper's note of today (IN-0001), and one of 27 November (IN-0002).
  N.a = await rec({ lines: [{ materialId: M.tee.id, variantId: M.tee.lines[0].id, qty: 6000 }, { materialId: M.tee.id, variantId: M.tee.lines[1].id, qty: 4000 }] });
  N.b = await rec({ lines: [{ materialId: M.mug.id, variantId: M.mug.lines[0].id, qty: 12 }] });
  srv.store.mutate((db) => { const n = db.stockNotes.find((x) => x.id === N.b.id); n.date = '2026-11-27'; n.at = '2026-11-27T08:00:00.000Z'; });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who = 'owner', width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await toReceiving(page);
  return { ctx, page };
}
async function toReceiving(page) {
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .parts [data-wh-view="in"]');
  await page.click('#wh-root .parts [data-wh-view="in"]');
  await page.waitForSelector('#wh-root .in-latest');
}
const text = async (page, sel) => plain(await page.textContent(sel));
const row = (id) => `#wh-root .in-latest tr[data-in-row="${id}"]`;
const toast = async (page, said) => {
  await page.waitForFunction((s) => [...document.querySelectorAll('#toast-root .toast')].some((x) => x.textContent.replace(/[⁦-⁩‎‏]/g, '').replace(/\s+/g, ' ').includes(s)), said, { timeout: 10000 });
};
async function sideways(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const over = await page.$$eval('#wh-root .wcard, #wh-root .btn, #wh-root .in-nacts, dialog[open]', (els) => els.filter((e) => e.offsetParent !== null || e.tagName === 'DIALOG').filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 || e.getBoundingClientRect().left < -1).map((e) => e.className));
  assert.deepStrictEqual(over, [], `${where}: past the edge`);
}
/** F23: every box and every line of words in the bill-matching card stays inside its own line's box. */
const outside = (page) => page.$$eval('#wh-root .in-match table tr', (trs) => trs.flatMap((tr) => {
  const b = tr.getBoundingClientRect();
  const out = [];
  const past = (r) => r.width && (r.right > b.right + 1 || r.left < b.left - 1);
  for (const e of tr.querySelectorAll('*')) if (e.getClientRects().length && past(e.getBoundingClientRect())) out.push(`${e.tagName}.${e.className} «${e.textContent.trim().slice(0, 40)}»`);
  const walk = document.createTreeWalker(tr, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    if (!t.textContent.trim()) continue;
    const r = document.createRange();
    r.selectNodeContents(t);
    if ([...r.getClientRects()].some(past)) out.push(`text «${t.textContent.trim().slice(0, 40)}»`);
  }
  return out;
}));

test('F23: the bill-matching card at 360 px for Management and Finance stays inside the screen (Arabic and English)', async () => {
  for (const who of ['owner', 'hoda']) {
    for (const lang of ['ar', 'en']) {
      const { ctx, page } = await open({ who, width: 360, lang });
      try {
        await page.waitForSelector('#wh-root .in-match table');
        const where = `${who} 360 ${lang}`;
        assert.deepStrictEqual(await outside(page), [], `${where}: the matching lines`);
        await sideways(page, where);
        // (The line that didn't wrap, and the totals with a space between their numbers.)
        const still = lang === 'ar' ? '٢٬٥٠٠ لسه عند المورد' : '2,500 still with the supplier';
        assert.ok((await text(page, '#wh-root .in-match')).includes(still), still);
        const foot = await page.$$eval('#wh-root .in-match tfoot td', (tds) => tds.filter((td) => td.getClientRects().length && getComputedStyle(td).display !== 'none').map((td) => td.getBoundingClientRect()));
        for (let i = 1; i < foot.length; i++) {
          const a = foot[i - 1];
          const b = foot[i];
          if (Math.abs(a.top - b.top) < 2) assert.ok(Math.min(Math.abs(b.left - a.right), Math.abs(a.left - b.right)) >= 10, `${where}: the totals keep a space`);
        }
        // Nobody's note but their own gets the new buttons (Management and Finance recorded none here).
        assert.strictEqual(await page.locator('#wh-root [data-in-cancel], #wh-root [data-in-fix]').count(), 0, `${where}: no buttons on the storekeeper's notes`);
        assert.deepStrictEqual(page.errors, []);
      } finally {
        await ctx.close();
      }
    }
  }
});

test('the storekeeper cancels today\'s note after one question; «+١٠٬٠٠٠» keeps its plus before the number (Arabic, 360)', async () => {
  const { ctx, page } = await open({ who: 'mahmoud', width: 360, lang: 'ar' });
  try {
    // Today's note: «الغي الإذن» ready. The note of 27 November: greyed, «ده من يوم تاني», and «اطلب تصحيح».
    assert.strictEqual(await page.isEnabled(`${row(N.a.id)} [data-in-cancel]`), true);
    assert.strictEqual(await text(page, `${row(N.a.id)} [data-in-cancel]`), 'الغي الإذن');
    assert.strictEqual(await page.locator(`${row(N.a.id)} .in-why, ${row(N.a.id)} [data-in-fix]`).count(), 0);
    assert.strictEqual(await page.isDisabled(`${row(N.b.id)} [data-in-cancel]`), true);
    assert.strictEqual(await text(page, `${row(N.b.id)} .in-why`), 'ده من يوم تاني');
    assert.strictEqual(await text(page, `${row(N.b.id)} [data-in-fix]`), 'اطلب تصحيح');
    // (#282, seen while drawing item 5: the plus is on the left of «١٠٬٠٠٠», read as «+10,000».)
    const qty = `${row(N.a.id)} .in-qty`;
    assert.strictEqual(await page.getAttribute(qty, 'dir'), 'ltr');
    assert.match(await text(page, qty), /^\+[٠-٩٬]+$/);
    assert.ok(await page.$eval(qty, (el) => {
      const t = el.firstChild;
      const r = document.createRange();
      r.setStart(t, 0); r.setEnd(t, 1);
      const plus = r.getBoundingClientRect();
      r.setStart(t, t.length - 1); r.setEnd(t, t.length);
      return plus.right <= r.getBoundingClientRect().left + 1;
    }), 'the plus is drawn before the number');
    // The buttons the whole width of the card, under a thin line (pictures a3, b2).
    const [acts, card] = await page.$$eval(`${row(N.b.id)} .in-nacts, ${row(N.b.id)}`, (els) => els.map((e) => e.getBoundingClientRect().width));
    assert.ok(acts > card - 40, `the buttons take the row's width (${acts} of ${card})`);
    await sideways(page, 'storekeeper 360 ar');

    // One question; «لا، سيبه» has the keyboard and leaves everything as it was.
    await page.click(`${row(N.a.id)} [data-in-cancel]`);
    await page.waitForSelector('dialog.in-ask[open]');
    assert.strictEqual(await text(page, 'dialog.in-ask .in-ask-q'), 'تلغي IN-0001؟ الكميات هترجع زي ما كانت.');
    assert.deepStrictEqual(await page.$$eval('dialog.in-ask .ask-form-btns .btn', (els) => els.map((e) => e.textContent.trim())), ['الغيه', 'لا، سيبه']);
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-in-ask-no')), true);
    const [yes, no] = await page.$$eval('dialog.in-ask .ask-form-btns .btn', (els) => els.map((e) => e.getBoundingClientRect()));
    assert.ok(yes.bottom <= no.top + 1 && yes.width > 250, 'on a phone the two buttons are one above the other, «الغيه» first');
    await sideways(page, 'the question at 360');
    await page.click('dialog.in-ask [data-in-ask-no]');
    await page.waitForSelector('dialog.in-ask', { state: 'detached' });
    assert.strictEqual((await notes()).find((n) => n.id === N.a.id).status, 'done', 'nothing changed');

    await page.click(`${row(N.a.id)} [data-in-cancel]`);
    await page.click('dialog.in-ask [data-in-ask-ok]');
    await toast(page, 'اتلغى IN-0001.');
    await page.waitForSelector(`${row(N.a.id)}.in-void`);
    assert.ok((await text(page, `${row(N.a.id)} td:first-child`)).includes('اتلغى'));
    assert.strictEqual(await page.locator(`${row(N.a.id)} :is([data-in-print], [data-in-cancel], [data-in-fix])`).count(), 0, 'nothing to print, label or cancel');
    assert.strictEqual(await page.$eval(`${row(N.a.id)} .in-qty`, (el) => getComputedStyle(el).textDecorationLine), 'line-through');
    const a = (await notes()).find((n) => n.id === N.a.id);
    assert.deepStrictEqual([a.status, a.cancelled.by], ['cancelled', 'محمود حسن']);
    await sideways(page, 'after cancelling');
    // The home's «آخر الأذونات» says it too: «اتلغى», its number struck, the plus before the number.
    await page.click('#wh-root [data-wh-view="home"]');
    await page.waitForFunction(() => [...document.querySelectorAll('#wh-root tr')].some((tr) => /IN-0001/.test(tr.textContent) && tr.classList.contains('wh-void')));
    const home = await page.$$eval('#wh-root tr.wh-void', (trs) => trs.filter((tr) => /IN-0001/.test(tr.textContent)).map((tr) => {
      const q = tr.querySelector('.wh-lq');
      return { off: tr.textContent.includes('اتلغى'), struck: q ? getComputedStyle(q).textDecorationLine : '', dir: q ? q.getAttribute('dir') : '', plus: q ? q.textContent.trim().startsWith('+') : false };
    }));
    assert.deepStrictEqual(home, [{ off: true, struck: 'line-through', dir: 'ltr', plus: true }]);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('an older note: «Ask for a correction» sends it to Management, «Withdraw» takes it back (English, 360)', async () => {
  const { ctx, page } = await open({ who: 'mahmoud', width: 360, lang: 'en' });
  try {
    assert.strictEqual(await text(page, `${row(N.b.id)} .in-why`), 'This is from another day');
    await page.click(`${row(N.b.id)} [data-in-fix]`);
    await page.waitForSelector('dialog.in-fix[open]');
    assert.strictEqual(await text(page, 'dialog.in-fix h3'), 'Correct IN-0002');
    assert.strictEqual(await text(page, 'dialog.in-fix p.muted'), 'أمل للملابس, 27 November. Management approves first: until then the note stays as it is.');
    assert.strictEqual(await text(page, 'dialog.in-fix label.field span'), 'زمزمية مياه سادة: 12 recorded. The right number?');
    assert.strictEqual(await page.inputValue('dialog.in-fix [data-in-fix-q="0"]'), '12');
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.dataset.inFixQ), '0', 'the first box has the keyboard');
    assert.deepStrictEqual(await page.$$eval('dialog.in-fix .ask-form-btns .btn', (els) => els.map((e) => e.textContent.trim())), ['Send to Management', 'Cancel']);
    await sideways(page, 'the correction form at 360');

    // Nothing changed and no reason: refused inside the form, what was typed stays.
    await page.click('dialog.in-fix [data-in-fix-send]');
    await page.waitForSelector('dialog.in-fix .ask-form-msg:not([hidden])');
    assert.strictEqual(await text(page, 'dialog.in-fix .ask-form-msg'), 'Something in the request was not right. Please refresh the page and try again.');
    assert.strictEqual(await page.inputValue('dialog.in-fix [data-in-fix-q="0"]'), '12');

    const send = async () => {
      await page.fill('dialog.in-fix [data-in-fix-q="0"]', '10');
      await page.fill('dialog.in-fix #in-fix-why', 'I counted a box twice');
      await page.click('dialog.in-fix [data-in-fix-send]');
      await toast(page, 'Sent to Management for approval: Correction of a receipt note: IN-0002, أمل للملابس, 27 November');
      await page.waitForSelector('dialog.in-fix', { state: 'detached' });
      await page.waitForSelector(`${row(N.b.id)} .in-fixw`);
    };
    await send();
    assert.strictEqual(await text(page, `${row(N.b.id)} .in-fixw`), 'The correction waits for Management');
    assert.strictEqual(await text(page, `${row(N.b.id)} [data-in-withdraw]`), 'Withdraw');
    assert.strictEqual(await page.locator(`${row(N.b.id)} [data-in-fix]`).count(), 0);
    assert.strictEqual((await notes()).find((n) => n.id === N.b.id).status, 'done', 'the note stays as it is until Management answers');
    await sideways(page, 'waiting at 360');

    // «Withdraw»: the dashboard's own question, then the row is back as it was.
    await page.click(`${row(N.b.id)} [data-in-withdraw]`);
    await page.waitForSelector('dialog.cc-ask[open]');
    assert.strictEqual(await text(page, 'dialog.cc-ask h3'), 'Withdraw this request?');
    await page.click('dialog.cc-ask[open] [data-cc-ask="ok"]');
    await toast(page, 'The request is withdrawn.');
    await page.waitForSelector(`${row(N.b.id)} [data-in-fix]`);
    const asked = (await asOwner('/api/admin/approvals?status=all')).approvals.filter((x) => x.action === 'POST /api/admin/warehouse/receipts/:id/fix');
    assert.deepStrictEqual(asked.map((x) => x.status), ['cancelled']);

    // Sent again, for Management's answer below.
    await page.click(`${row(N.b.id)} [data-in-fix]`);
    await page.waitForSelector('dialog.in-fix[open]');
    await send();
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('Management\'s card says what his yes does; his yes records the right number in the storekeeper\'s name', async () => {
  const card = '#tab-approvals .apv-card[data-ap-st="pending"]';
  {
    const { ctx, page } = await open({ who: 'owner', width: 1366, lang: 'en' });
    try {
      await goTab(page, 'approvals');
      await page.waitForSelector(card);
      assert.strictEqual(await text(page, `${card} .apv-sum`), 'Correction of a receipt note: IN-0002, أمل للملابس, 27 November');
      const dl = await text(page, `${card} .apv-dl`);
      assert.ok(dl.includes('زمزمية مياه سادة: 12 → 10') && dl.includes('What went wrong: I counted a box twice'), dl);
      assert.strictEqual(await text(page, `${card} .apv-whfix`), 'If you approve: IN-0002 is cancelled, and a new note with the right numbers is recorded in its place in محمود حسن\'s name.');
      assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  }
  const { ctx, page } = await open({ who: 'owner', width: 360, lang: 'ar' });
  try {
    await goTab(page, 'approvals');
    await page.waitForSelector(card);
    assert.ok((await text(page, `${card} .apv-dl`)).includes('زمزمية مياه سادة: ١٢ ← ١٠'));
    assert.strictEqual(await text(page, `${card} .apv-whfix`), 'لو وافقت: IN-0002 هيتلغى، ويتسجل مكانه إذن جديد باسم محمود حسن بالعدد الصح.');
    assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
    const id = await page.getAttribute(card, 'data-ap');
    await page.click(`${card} [data-ap-act="approve"]`);
    await page.waitForSelector(`#tab-approvals .apv-card[data-ap="${id}"][data-ap-st="approved"]`);
    assert.strictEqual(await page.locator(`#tab-approvals .apv-card[data-ap="${id}"] .apv-whfix`).count(), 0, 'answered: the line is gone');
    const all = await notes();
    const b = all.find((n) => n.id === N.b.id);
    const made = all.find((n) => n.replaces === N.b.id);
    assert.strictEqual(b.status, 'cancelled');
    assert.ok(made, 'a new note in its place');
    assert.deepStrictEqual([made.no, made.by, made.date, made.lines.map((l) => l.qty)], ['IN-0003', 'محمود حسن', '2026-11-27', [10]]);
    N.c = made;
    // Back on «استلام»: IN-0002 «اتلغى», IN-0003 there; no buttons on the storekeeper's notes for Management.
    await toReceiving(page);
    await page.waitForSelector(row(N.c.id));
    assert.ok((await text(page, `${row(N.b.id)} td:first-child`)).includes('اتلغى'));
    assert.strictEqual(await page.locator('#wh-root .in-latest :is([data-in-cancel], [data-in-fix], [data-in-withdraw])').count(), 0);
    await sideways(page, 'Management 360 ar');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('the storekeeper\'s rows at 1366, both languages: the buttons under 🖨️ and 🏷️, nothing sideways', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ who: 'mahmoud', width: 1366, lang });
    try {
      const where = `storekeeper 1366 ${lang}`;
      await page.waitForSelector(`${row(N.c.id)} [data-in-fix]`);
      assert.strictEqual(await text(page, `${row(N.c.id)} .in-why`), lang === 'ar' ? 'ده من يوم تاني' : 'This is from another day');
      const [racts, nacts] = await page.$$eval(`${row(N.c.id)} :is(.in-racts, .in-nacts)`, (els) => els.map((e) => e.getBoundingClientRect()));
      assert.ok(nacts.top >= racts.bottom, `${where}: under the print and labels buttons`);
      for (const id of [N.a.id, N.b.id]) assert.strictEqual(await page.locator(`${row(id)}.in-void :is([data-in-print], [data-in-cancel])`).count(), 0);
      await sideways(page, where);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  }
});
