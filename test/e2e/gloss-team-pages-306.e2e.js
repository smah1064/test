'use strict';

// #306 (M3, M4, second sheet): "let our team place the gloss" («سيب فريقنا يحط اللمعة») and the matte black card
// («أسود مطفي») on the customer's order page and proof page. Arabic and English, 1366 and 360 px.
// - Order page, before her approval of the team's proof: not paid (t03a), team working (t03b), proof waiting (t03c, the
//   F7 line above a 44 px button), change asked (t03d, her words); never a date line (.dlv-top) or a tracking card.
//   After her approval: today's lines, the date and the tracking card come back.
// - Proof page, the team's proof: the team's note, then gloss.team.waitApprove; two ticks, the second left empty says
//   gloss.proof.needOk; asking a change ends on gloss.team.doneReject with only «شوف طلبك» (no edit link).
// - Proof page, a black card with gloss: the Artwork and Gloss-over views on the dark box (#1f2329), Gloss only not;
//   the paper row «أسود مطفي», the lamination row, two ticks, no white-edge line.
// No raw keys, no sideways scroll, no page errors.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
const SIDE = { editor: { objects: [{ type: 'image', src: 'x' }, { type: 'i-text', text: 'Sara' }] } };
const NOTE = 'الاسم بس يلمع، من غير اللوجو';
const TEAM = { productId: 'bizcards', color: 'matte', size: '100', options: { gloss: 'front', lamination: 'matte' }, sides: { front: SIDE }, glossTeam: { sides: ['front'], note: NOTE } };
const drawn = (n, extra = {}) => ({ ...TEAM, glossTeam: undefined, sides: { front: SIDE, 'gloss-front': { editor: { objects: Array.from({ length: n }, () => ({ type: 'rect' })) } } }, ...extra });

// The exact words of the build file's wording table (so a missing key never passes as itself).
const W = {
  ar: {
    payWait: 'مستني الدفع', afterPay: 'أول ما التحويل يتأكد، فريقنا هيحط اللمعة ويبعتلك بروفة.', placedPay: 'استلمنا طلبك. فريقنا هيبدأ في اللمعة أول ما التحويل يتأكد.',
    itemWorking: 'فريقنا بيحط اللمعة', working: 'فريقنا بيحط اللمعة. هنبعتلك بروفة توافق عليها.', placedWork: 'استلمنا طلبك. فريقنا بيحط اللمعة الأول.',
    itemProof: 'في بروفة مستنياك', placedProof: 'راجع البروفة ووافق عليها.', waitApprove: 'الطلب بيروح للمطبعة أو الورشة بعد ما توافق على البروفة.', openProof: 'راجع البروفة ووافق عليها',
    itemChange: 'فريقنا بيعدّل اللمعة', placedChange: 'وصل طلبك. هنبعتلك بروفة جديدة.', yourNote: 'طلبك:',
    needOk: 'علّم على المربع التاني علشان تأكد مكان اللمعة.', doneReject: 'وصل طلبك. فريقنا هيعدّل اللمعة ويبعتلك بروفة جديدة.', toOrder: 'شوف طلبك', noteHead: 'رسالة من فريقنا',
    paper: 'الورق', black: 'أسود مطفي', lamRow: 'السلوفان', lam: 'مط (داخل في السعر)',
  },
  en: {
    payWait: 'Waiting for payment', afterPay: 'Once your transfer is confirmed, our team places the gloss and sends you a proof.', placedPay: 'We\'ve got your order. Our team starts on the gloss once your transfer is confirmed.',
    itemWorking: 'Our team is placing the gloss', working: 'Our team is placing your gloss. We\'ll send you a proof to approve.', placedWork: 'We\'ve got your order. Our team is placing the gloss first.',
    itemProof: 'A proof is waiting for you', placedProof: 'Check the proof and approve it.', waitApprove: 'Your order goes to the printer or workshop after you approve the proof.', openProof: 'Check and approve the proof',
    itemChange: 'Our team is changing the gloss', placedChange: 'We got your request. A new proof is coming.', yourNote: 'You asked:',
    needOk: 'Tick the second box to confirm where the gloss goes.', doneReject: 'We got your request. Our team will change the gloss and send you a new proof.', toOrder: 'View your order', noteHead: 'Message from our team',
    paper: 'Paper', black: 'Matte black', lamRow: 'Lamination', lam: 'Matte (included)',
  },
};
const VIEWS = [['ar', 360], ['ar', 1366], ['en', 1366], ['en', 360]];

let srv;
let browser;
let admin;
let products;

async function make(body) {
  const post = (u, b) => fetch(srv.base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const r = await post('/api/designs', body);
  assert.strictEqual(r.status, 201, await r.clone().text());
  const { id, uploadToken, files } = await r.json();
  for (const name of files) {
    let b;
    if (name.endsWith('.svg')) b = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>');
    else if (name.startsWith('gloss-')) {
      // The gloss mask: the top half of the print page black (as test/e2e/gloss-proof.e2e.js).
      const sd = products.find((p) => p.id === body.productId).sides.find((x) => x.id === name.replace(/^gloss-/, '').replace(/-print\.png$/, ''));
      const bleed = sd.bleedIn || 0;
      const w = Math.round((sd.printWidthIn + 2 * bleed) * 600);
      const h = Math.round(((sd.printWidthIn * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 600);
      const top = await sharp({ create: { width: w, height: Math.round(h / 2), channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } } }).png().toBuffer();
      b = await sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: top, left: 0, top: 0 }]).png().toBuffer();
    } else b = await sharp({ create: { width: name.includes('print') ? 1200 : 60, height: name.includes('print') ? 752 : 40, channels: 4, background: body.color === 'black' ? '#1d1d1d' : '#cc3333' } }).png().toBuffer();
    const u = await fetch(`${srv.base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body: b });
    assert.strictEqual(u.status, 204, name);
  }
  const done = await fetch(`${srv.base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } });
  assert.strictEqual(done.status, 200, await done.clone().text());
  return done.json();
}
async function place(ids, extra = {}) {
  const approvals = {};
  for (const id of ids) approvals[id] = { proofHash: (await (await fetch(`${srv.base}/api/designs/${id}/proof`)).json()).proofHash };
  const q = await (await fetch(`${srv.base}/api/cart/quote`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ designIds: ids }) })).json();
  const r = await fetch(`${srv.base}/api/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customer: CUSTOMER, designIds: ids, expectedTotal: q.total, approvals, ...extra }) });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}
const pub = async (o) => (await (await fetch(`${srv.base}/api/orders/${o.id}?k=${o.key}`)).json());

async function open(lang, width, url) {
  const phone = width < 700;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true, isMobile: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* none */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(srv.base + url);
  return page;
}
/** No raw keys, nothing sideways, no page errors. */
async function clean(page, where) {
  const text = await page.locator('#content').innerText();
  const raw = text.match(/\b[a-z]+\.[a-zA-Z.]+\b/g) || [];
  assert.deepStrictEqual(raw, [], `${where}: raw keys ${raw}`);
  const key = text.match(/\b(?:gloss|proofPage|proof|item|pay|track|delivery|order)\.[a-zA-Z]/);
  assert.ok(!key, `${where}: a key on screen ${key && text.slice(Math.max(0, key.index - 40), key.index + 40)}`);
  const sw = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  assert.ok(sw[0] <= sw[1], `${where}: sideways scroll ${sw}`);
  assert.deepStrictEqual(page.errors, [], `${where}: page errors`);
}
/** The order page in one team state, each language and width: its item line, its box, its order line, no date, no tracking. */
async function orderState(o, s, check) {
  for (const [lang, width] of VIEWS) {
    const w = W[lang];
    const page = await open(lang, width, `/order?id=${o.id}&k=${o.key}`);
    const where = `order ${s} ${lang} ${width}`;
    try {
      await page.waitForSelector('.order-items .cart-item');
      assert.strictEqual(await page.locator('.dlv-top').count(), 0, `${where}: no date line`);
      assert.strictEqual(await page.locator('.dlv-expected').count(), 0, `${where}: no date in the summary`);
      assert.strictEqual(await page.locator('.track-card').count(), 0, `${where}: no tracking card`);
      assert.strictEqual(await page.locator('.item-proof-state').count(), 1, `${where}: one box`);
      assert.strictEqual(await page.locator('[data-team-state]').getAttribute('data-team-state'), s);
      const body = await page.locator('#content').innerText();
      assert.ok(!/الطباعة هتبدأ قريب|Printing starts soon|هنبدأ فيه قريب|Starting soon/.test(body), `${where}: no "starting soon"`);
      await check(page, w, where);
      await clean(page, where);
    } finally {
      await page.context().close();
    }
  }
}
const label = async (page) => (await page.locator('.order-items .status-label').first().textContent()).trim(); // (the words, not the shown case: English labels are in capitals by CSS)
const box = (page) => page.locator('.item-proof-state').innerText();
const line = (page) => page.locator('[data-team-line]').innerText();

test.before(async () => {
  srv = await startServer({ raisedGloss: true, requireApproval: true });
  browser = await (loadPlaywright()).chromium.launch();
  const token = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  admin = (u, method = 'GET', b) => fetch(srv.base + u, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: b === undefined ? undefined : JSON.stringify(b) });
  // Black is built switched off (#306 M9): Management turns it on in «المنتجات».
  const on = await admin('/api/admin/catalog/bizcards', 'PUT', { colors: {} });
  assert.strictEqual(on.status, 200, await on.clone().text());
  products = (await (await fetch(`${srv.base}/api/products`)).json()).products;
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('order page and proof page through a team item: not paid, working, proof waiting, change asked, approved', { timeout: 1200000 }, async () => {
  const mine = await make(TEAM);
  const o = await place([mine.id], { payWith: 'transfer' });
  assert.strictEqual(o.delivery.by, null);
  const itemId = o.items[0].id;

  // t03a: not paid.
  await orderState(o, 'pay', async (page, w, where) => {
    assert.strictEqual(await label(page), w.payWait, where);
    assert.strictEqual(await box(page), w.afterPay, where);
    assert.strictEqual(await line(page), w.placedPay, where);
    assert.strictEqual(await page.locator('.item-proof-state.wait-pay').evaluate((e) => getComputedStyle(e).backgroundColor), 'rgb(238, 241, 246)');
  });

  // t03b: paid, the team working.
  const paid = await admin(`/api/admin/orders/${o.id}/payments`, 'POST', { amount: o.total });
  assert.strictEqual(paid.status, 200, await paid.clone().text());
  await orderState(o, 'work', async (page, w, where) => {
    assert.strictEqual(await label(page), w.itemWorking, where);
    assert.strictEqual(await box(page), w.working, where);
    assert.strictEqual(await line(page), w.placedWork, where);
  });

  // t03c: the team's proof waits for her.
  const d1 = await make(drawn(1));
  const sent = await admin(`/api/admin/items/${itemId}/shop-edit`, 'POST', { designId: d1.id, baseDesignId: mine.id, note: 'حطينا اللمعة على الاسم' });
  assert.strictEqual(sent.status, 200, await sent.clone().text());
  await orderState(o, 'proof', async (page, w, where) => {
    assert.strictEqual(await label(page), w.itemProof, where);
    assert.strictEqual(await line(page), w.placedProof, where);
    const ps = await page.locator('.item-proof-state p').allInnerTexts();
    assert.strictEqual(ps.length, 2, where);
    assert.strictEqual(ps[1], w.waitApprove, `${where}: F7 line`);
    const btn = page.locator('.item-proof-state a.team-proof-btn');
    assert.strictEqual(await btn.innerText(), w.openProof);
    const geo = await page.evaluate(() => { const b = document.querySelector('.team-proof-btn').getBoundingClientRect(); const p = [...document.querySelectorAll('.item-proof-state p')].pop().getBoundingClientRect(); return { h: b.height, above: p.bottom <= b.top + 1 }; });
    assert.ok(geo.h >= 44, `${where}: 44 px button (${geo.h})`);
    assert.ok(geo.above, `${where}: the line above the button`);
    assert.match(await btn.getAttribute('href'), /^\/proof\?t=[\w-]+&k=/);
  });

  // The team's proof (t05a, t05b) in each language and width; the change asked (t05c, t05d) in Arabic at 360.
  const proofUrl = async () => { const p = await pub(o); return `${p.items[0].proofUrl}&k=${o.key}`; };
  const url1 = await proofUrl();
  for (const [lang, width] of VIEWS) {
    const w = W[lang];
    const page = await open(lang, width, url1);
    const where = `proof ${lang} ${width}`;
    try {
      await page.waitForSelector('.proof-sides');
      assert.strictEqual(await page.locator('.shop-note strong').innerText(), w.noteHead);
      assert.strictEqual(await page.locator('.shop-note p[dir="auto"]').innerText(), 'حطينا اللمعة على الاسم');
      assert.strictEqual(await page.locator('.shop-note p.team-wait').innerText(), w.waitApprove, `${where}: F7 line under the note`);
      assert.strictEqual(await page.locator('.proof.on-black').count(), 0, `${where}: a white card`);
      assert.strictEqual(await page.locator('.gloss-proof').count(), 1, `${where}: three views for the front`);
      assert.strictEqual(await page.locator('.gloss-proof canvas').count(), 3);
      assert.strictEqual(await page.locator('.approve-check input[type=checkbox]').count(), 2, `${where}: two ticks`);
      await page.check('#ok');
      await page.click('[data-act="approve"]');
      assert.strictEqual(await page.locator('#form-err').innerText(), w.needOk, `${where}: the second tick left empty`);
      assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'ok2');
      await clean(page, where);
    } finally {
      await page.context().close();
    }
  }

  // Asking a change (t05c, t05d), in Arabic at 360, after the views above (the proof stops waiting once she answers).
  {
    const w = W.ar;
    const where = 'proof ar 360 reject';
    const page = await open('ar', 360, url1);
    try {
      await page.waitForSelector('.proof-sides');
      await page.click('[data-act="reject"]');
      await page.fill('#comment', 'خلّي اللمعة على اللوجو كمان');
      await page.click('#reject-form button[type=submit]');
      await page.waitForSelector('#done');
      assert.strictEqual(await page.locator('#done h2').innerText(), w.doneReject, `${where}: her thanks`);
      const links = await page.locator('#done a').evaluateAll((as) => as.map((a) => [a.textContent.trim(), a.getAttribute('href')]));
      assert.strictEqual(links.length, 1, `${where}: only «شوف طلبك» ${JSON.stringify(links)}`);
      assert.strictEqual(links[0][0], w.toOrder);
      assert.ok(!/editor/.test(links[0][1]), 'no edit link');
      await clean(page, `${where} done`);
    } finally {
      await page.context().close();
    }
  }

  // t03d: she asked a change: her words.
  await orderState(o, 'change', async (page, w, where) => {
    assert.strictEqual(await label(page), w.itemChange, where);
    assert.strictEqual(await line(page), w.placedChange, where);
    const b = await box(page);
    assert.ok(b.startsWith(w.yourNote) && b.includes('خلّي اللمعة على اللوجو كمان'), `${where}: ${b}`);
    assert.strictEqual(await page.locator('.item-proof-state bdi').count(), 1, 'her words in their own direction');
    assert.strictEqual(await page.locator('.item-proof-state a').count(), 0, `${where}: no edit link`);
  });

  // A second proof, asked to change again in English at 1366: the same thanks, only «View your order».
  const d2 = await make(drawn(2));
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/shop-edit`, 'POST', { designId: d2.id, baseDesignId: d1.id, note: 'زوّدنا اللمعة على اللوجو' })).status, 200);
  {
    const page = await open('en', 1366, await proofUrl());
    try {
      await page.waitForSelector('.proof-sides');
      await page.click('[data-act="reject"]');
      await page.fill('#comment', 'Only the name, please');
      await page.click('#reject-form button[type=submit]');
      await page.waitForSelector('#done');
      assert.strictEqual(await page.locator('#done h2').innerText(), W.en.doneReject);
      assert.deepStrictEqual(await page.locator('#done a').allInnerTexts(), [W.en.toOrder]);
      await clean(page, 'proof en 1366 done');
    } finally {
      await page.context().close();
    }
  }

  // A third proof, approved in the browser with both ticks: today's lines, the date and the tracking come back.
  const d3 = await make(drawn(3));
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/shop-edit`, 'POST', { designId: d3.id, baseDesignId: d2.id, note: 'اللمعة على الاسم بس' })).status, 200);
  {
    const page = await open('ar', 360, await proofUrl());
    try {
      await page.waitForSelector('.proof-sides');
      await page.check('#ok');
      await page.check('#ok2');
      await page.click('[data-act="approve"]');
      await page.waitForSelector('#done.approved');
      await clean(page, 'proof approved');
    } finally {
      await page.context().close();
    }
  }
  const after = await pub(o);
  assert.match(after.items[0].glossTeam.approvedAt, /^\d{4}-/);
  assert.match(after.delivery.by, /^\d{4}-\d{2}-\d{2}/);
  for (const [lang, width] of VIEWS) {
    const page = await open(lang, width, `/order?id=${o.id}&k=${o.key}`);
    const where = `order approved ${lang} ${width}`;
    try {
      await page.waitForSelector('.order-items .cart-item');
      assert.strictEqual(await page.locator('.dlv-top').count(), 1, `${where}: the date is back`);
      assert.strictEqual(await page.locator('.track-card').count(), 1, `${where}: the tracking is back`);
      assert.strictEqual(await page.locator('[data-team-state], [data-team-line]').count(), 0, `${where}: no team lines`);
      await clean(page, where);
    } finally {
      await page.context().close();
    }
  }
});

test('the black card\'s proof: dark Artwork and Gloss-over views, the paper and lamination rows, two ticks, no edge line', { timeout: 600000 }, async () => {
  const d = await make({ productId: 'bizcards', color: 'black', size: '100', options: { gloss: 'front', lamination: 'matte' }, sides: { front: SIDE, 'gloss-front': { editor: { objects: [{ type: 'rect' }] } } } });
  const o = await place([d.id]);
  const itemId = o.items[0].id;
  // The shop sends her a proof: the job in Review (reopened if it went straight on), then an edit of its own sent to her.
  let it = (await pub(o)).items[0];
  if (!['review', 'awaiting_approval', 'changes_requested'].includes(it.status)) {
    const re = await admin(`/api/admin/items/${itemId}/review`, 'POST', { action: 'reopen', note: 'check the gloss' });
    assert.strictEqual(re.status, 200, await re.clone().text());
  }
  const again = await make({ productId: 'bizcards', color: 'black', size: '100', options: { gloss: 'front', lamination: 'matte' }, sides: { front: SIDE, 'gloss-front': { editor: { objects: [{ type: 'rect' }, { type: 'rect' }] } } } });
  const r = await admin(`/api/admin/items/${itemId}/shop-edit`, 'POST', { designId: again.id, baseDesignId: d.id, note: 'راجعنا اللمعة على الاسم' });
  assert.strictEqual(r.status, 200, await r.clone().text());
  it = (await pub(o)).items[0];
  assert.strictEqual(it.status, 'awaiting_approval');
  for (const [lang, width] of VIEWS) {
    const w = W[lang];
    const page = await open(lang, width, `${it.proofUrl}&k=${o.key}`);
    const where = `black proof ${lang} ${width}`;
    try {
      await page.waitForSelector('.proof-sides');
      await page.waitForFunction(() => { const c = document.querySelectorAll('.gloss-proof canvas'); return c.length > 0 && [...c].every((x) => x.dataset.gpDrawn); }, null, { timeout: 30000 });
      assert.strictEqual(await page.locator('.proof.on-black').count(), 1, where);
      const bg = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.gloss-proof canvas')].map((c) => [c.dataset.gpView, getComputedStyle(c.parentElement).backgroundColor])));
      assert.strictEqual(bg.art, 'rgb(31, 35, 41)', `${where}: Artwork on the dark box`);
      assert.strictEqual(bg.over, 'rgb(31, 35, 41)', `${where}: Gloss over on the dark box`);
      assert.notStrictEqual(bg.only, 'rgb(31, 35, 41)', `${where}: Gloss only stays light`);
      // The card contained in its box.
      const fit = await page.evaluate(() => [...document.querySelectorAll('.gloss-box')].every((b) => { const c = b.querySelector('canvas'); if (!c || c.hidden) return true; const r = c.getBoundingClientRect(); const o = b.getBoundingClientRect(); return r.left >= o.left - 0.5 && r.right <= o.right + 0.5 && r.top >= o.top - 0.5 && r.bottom <= o.bottom + 0.5; }));
      assert.ok(fit, `${where}: the card inside its box`);
      const spec = await page.locator('.proof-spec > div').evaluateAll((els) => els.map((e) => [e.querySelector('dt').textContent, e.querySelector('dd').textContent.trim()]));
      assert.ok(spec.some(([k, v]) => k === w.paper && v === w.black), `${where}: ${JSON.stringify(spec)}`);
      assert.ok(spec.some(([k, v]) => k === w.lamRow && v === w.lam), `${where}: ${JSON.stringify(spec)}`);
      assert.strictEqual(await page.locator('.approve-check input[type=checkbox]').count(), 2, `${where}: two ticks`);
      const text = await page.locator('#content').innerText();
      assert.ok(!/خط أبيض|white line|حواف الكارت|cut edges/i.test(text), `${where}: no edge line`);
      assert.strictEqual(await page.locator('.team-wait').count(), 0, `${where}: not a team proof`);
      await clean(page, where);
    } finally {
      await page.context().close();
    }
  }
});
