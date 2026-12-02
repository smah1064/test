'use strict';

// Paying in advance is the only way (Management, 1 Dec 2026: cash on delivery removed, before the launch too; the
// team and testers pay by Vodafone Cash or InstaPay). Nothing on the site, in the dashboard or in a message offers or
// promises cash on delivery; the shop always says "paid in advance"; an order names its way to pay or is refused;
// the money-back guarantee is always shown. No real message is sent: fetch is replaced by a fake that records what
// would go out.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const notify = require('../src/notify');

/**
 * A promise of cash on delivery, in either language ("الاستلام المتوقع", the day it is expected, is a date, not a
 * promise; "فودافون كاش", Vodafone Cash, is a way to pay in advance; "مفيش تحصيل عند الاستلام" says nothing is collected).
 */
const COD = /عند الاستلام|عند استلام|الدفع عند|كاش|cash on delivery|on delivery|in cash/i;
const notCod = (s) => String(s).replace(/الاستلام المتوقع|فودافون كاش|مفيش تحصيل عند الاستلام|nothing to collect on delivery/g, '');
const codIn = (s) => COD.test(notCod(s)) || /الدفع عند الاستلام|بتدفع للمندوب|ادفع للمندوب/.test(String(s));

/** The money-back guarantee, in either language. */
const GUARANTEE = { ar: /ضمان/, en: /guarantee/i };
const anyGuarantee = /ضمان|guarantee|استرجاع|money back|money-back/i;

// ---------- The switch is gone ----------
test('no switch and no choice: the payment-wording module is gone, server.js offers nothing else', () => {
  assert.ok(!fs.existsSync(path.join(__dirname, '../src/payment-wording.js')));
  const server = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  assert.doesNotMatch(server, /payChoice|prepayOnly|payment-wording|ordersArrivePaid/);
  const app = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8');
  assert.doesNotMatch(app, /method: 'cod'|payChoice|choseTransfer/);
  assert.match(app, /const PAYMENT = Object\.freeze\(\{ prepayOnly: true \}\);/);
});

// ---------- The pages' texts (public/js/i18n*.js) ----------
function strings() {
  const window = {};
  window.window = window;
  const ctx = { window, document: { addEventListener() {} }, localStorage: { getItem: () => null } };
  const dir = path.join(__dirname, '../public/js');
  for (const f of ['i18n.js', ...fs.readdirSync(dir).filter((x) => /^i18n-.*\.js$/.test(x))]) vm.runInNewContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx);
  return window.POD_STRINGS;
}
const S = strings();


test('texts: no two wordings any more, and no customer text offers or promises cash on delivery', () => {
  assert.deepStrictEqual(Object.keys(S).filter((k) => /\.prepay$/.test(k)), []);
  // Where the customer reads how to pay.
  const customer = ['home.step3.text', 'hm.a4', 'hm.trust2.payT', 'hm.trust2.payS', 'design.note', 'design.note.make', 'order.waMessage', 'checkout.payAhead', 'checkout.payAheadText', 'invoice.amountDue', 'photos.dlvCod', 'pay.methods', 'gu.refund.p'];
  for (const k of customer) {
    assert.ok(Array.isArray(S[k]), k);
    for (const x of S[k]) assert.ok(!codIn(x), `${k}: ${x}`);
  }
  // And none anywhere promises it (every text of the site and the dashboard).
  for (const [k, v] of Object.entries(S)) for (const x of [].concat(v)) assert.ok(!/الدفع عند الاستلام|ادفع .*كاش عند|cash on delivery|pay the courier in cash|have the amount ready/i.test(String(x)), `${k}: ${x}`);
  // The old cash-on-delivery texts are gone.
  for (const k of ['checkout.cod', 'checkout.codText', 'order.payCod', 'invoice.paidOnDelivery', 'admin.collect', 'ship.cod', 'ship.markPaid', 'ship.markUnpaid', 'acc.collected', 'hm.b3.title', 'hm.trust.payT']) assert.ok(!(k in S), k);
  // The ways to pay are Vodafone Cash and InstaPay; no card until online payment exists (QA #30).
  for (const k of ['hm.a4', 'photos.dlvCod', 'hm.trust2.payS', 'gu.refund.p']) {
    assert.match(S[k][0], /Vodafone Cash or InstaPay/, k);
    assert.match(S[k][1], /فودافون كاش أو إنستاباي/, k);
    assert.doesNotMatch(S[k].join(' '), /card|كارت/i, k);
  }
  assert.deepStrictEqual(Array.from(S['checkout.payAhead']), ['Pay when you order', 'الدفع مقدّمًا وقت الطلب']);
  assert.match(S['checkout.payAheadText'][1], /مفيش حاجة تدفعها للمندوب/);
});

const pub = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
test('pages: no part waits for a switch, nothing of cash on delivery left, the guarantee shown and linked', () => {
  for (const f of fs.readdirSync(path.join(__dirname, '../public')).filter((x) => x.endsWith('.html'))) {
    const html = pub(f);
    assert.doesNotMatch(html, /data-prepay-(only|hide|i18n|href)/, f);
    assert.doesNotMatch(html, /pay-opt-cod|value="cod"|tCod|payChoice/, f);
  }
  for (const f of ['common.js', 'invoice.js', 'admin.js', 'account.js', 'admin-customers.js']) {
    const src = pub('js/' + f);
    assert.doesNotMatch(src, /tCod|payment\.choice|prepayParts|data-prepay-only|'\.prepay'|method === 'cod'/, f);
  }
  assert.match(pub('js/common.js'), /get prepayOnly\(\) \{ return true; \}/);
  // The guarantee: in the cart, the design page, the editor, the home page's points and the order page.
  for (const f of ['cart.html', 'design.html', 'editor.html', 'index.html']) assert.match(pub(f), /href="\/guarantee"/, f);
  assert.match(pub('order.html'), /\$\{!team && !o\.cancelled \? guaranteeHtml\(o\) : ''\}/);
  // Checkout always names the way to pay.
  assert.match(pub('cart.html'), /payWith: payChosen\(\),/);
  // The home page: the four points of paying in advance, and the old points and the old box are gone.
  const home = pub('index.html');
  assert.match(home, /<ul class="hm-trust hm-trust-prepay" aria-label="" data-i18n-aria="hm\.trustLabel">/);
  assert.doesNotMatch(home, /hm-benefits|hm\.b3\.title|hm\.trust\.payT/);
  for (const k of ['hm.trust2.payT', 'hm.trust2.payS', 'hm.trust2.guarT', 'hm.trust2.guarS']) assert.ok(home.includes(`data-i18n="${k}"`), k);
  // The guarantee's page: the shop's own layout (the same header and footer as the privacy page).
  const g = pub('guarantee.html');
  const header = (h) => h.match(/<header class="site-header">[\s\S]*?<\/header>/)[0];
  assert.strictEqual(header(g), header(pub('privacy.html')));
  for (const k of ['gu.title', 'gu.intro', 'gu.covered.print', 'gu.covered.damaged', 'gu.not.p', 'gu.choice.p', 'gu.when.p', 'gu.how.1', 'gu.how.2', 'gu.how.3', 'gu.refund.p']) assert.ok(g.includes(`data-i18n="${k}"`), k);
});

// ---------- The API ----------
const OPEN = { max: 1e6, ms: 1000 };
const LIMITS = { designs: [OPEN], orders: [OPEN] };
const CUSTOMER = { name: 'Mona Ali', phone: '01011112222', governorate: 'giza', city: 'Dokki', address: '5 Nile St' };
async function shop(options) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-prepay-'));
  const app = createApp({ dataDir, adminPassword: 'secret-owner-pass', limits: LIMITS, cleanupEvery: 0, requireApproval: false });
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (url, method = 'GET', body, headers = {}) => {
    const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, json: await r.json().catch(() => null) };
  };
  // Paying in advance needs where to pay (the owner's details: QA #24 / #30).
  if (!(options && options.noPayDetails)) {
    const tk = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
    await call('/api/admin/pay-settings', 'PUT', { wallet: '01012345678', instapay: 'shop@instapay', holdHours: 48 }, { Authorization: `Bearer ${tk}` });
  }
  return {
    call,
    base,
    async close() {
      if (server.closeAllConnections) server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      fs.rmSync(dataDir, { recursive: true, force: true });
    },
    async order() {
      const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
      const d = await call('/api/designs', 'POST', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } });
      assert.strictEqual(d.status, 201);
      for (const name of d.json.files) {
        const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1200, 1200) : await png(60, 72);
        await fetch(`${base}/api/designs/${d.json.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': d.json.uploadToken }, body });
      }
      await fetch(`${base}/api/designs/${d.json.id}/complete`, { method: 'POST', headers: { 'x-upload-token': d.json.uploadToken } });
      const q = await call('/api/cart/quote', 'POST', { designIds: [d.json.id] });
      const o = await call('/api/orders', 'POST', { customer: CUSTOMER, designIds: [d.json.id], expectedTotal: q.json.total, payWith: 'instapay' });
      assert.strictEqual(o.status, 201, JSON.stringify(o.json));
      return o.json;
    },
  };
}

test('API: the catalogue, the order and the dashboard say paid in advance; an order names its way or is refused; it waits for the money', { timeout: 60000 }, async () => {
  const s = await shop();
  try {
    const cat = await s.call('/api/products');
    assert.deepStrictEqual(cat.json.payment, { prepayOnly: true, transfer: true, online: false });
    const o = await s.order();
    assert.deepStrictEqual(o.shop.payment, { prepayOnly: true });
    assert.deepStrictEqual([o.payment.method, o.payment.status, o.payment.payTo], ['instapay', 'awaiting', 'shop@instapay']);
    const again = await s.call(`/api/orders/${o.id}`, 'GET', undefined, { 'x-order-key': o.key });
    assert.deepStrictEqual(again.json.shop.payment, { prepayOnly: true });
    const token = (await s.call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
    const session = await s.call('/api/admin/session', 'GET', undefined, { Authorization: `Bearer ${token}` });
    assert.deepStrictEqual(session.json.payment, { prepayOnly: true, transfer: true, online: false });
    // No way named, or cash on delivery asked for: refused, nothing made.
    const d = await s.call('/api/designs', 'POST', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } });
    for (const payWith of [undefined, 'cod', 'cash']) {
      const r = await s.call('/api/orders', 'POST', { customer: CUSTOMER, designIds: [d.json.id], ...(payWith ? { payWith } : {}) });
      assert.strictEqual(r.status, 400, `${payWith}: ${JSON.stringify(r.json)}`);
    }
  } finally {
    await s.close();
  }
});

test('API: no transfer details saved yet: the pages are told (checkout says paying isn\'t open yet; no cash instead)', { timeout: 60000 }, async () => {
  const s = await shop({ noPayDetails: true });
  try {
    assert.deepStrictEqual((await s.call('/api/products')).json.payment, { prepayOnly: true, transfer: false, online: false });
  } finally {
    await s.close();
  }
});

test('the guarantee\'s page is there', { timeout: 30000 }, async () => {
  const s = await shop();
  try {
    for (const url of ['/guarantee', '/guarantee.html']) assert.strictEqual((await s.call(url, 'GET', undefined, { Accept: 'text/html' })).status, 200, url);
    assert.match(await (await fetch(s.base + '/guarantee', { headers: { Accept: 'text/html' } })).text(), /data-i18n="gu\.title"/);
  } finally {
    await s.close();
  }
});

// ---------- The server's messages and emails (src/notify.js) ----------
const realFetch = global.fetch;
let sent = [];
const ENV = {
  BREVO_API_KEY: 'test-key', MAIL_FROM: 'shop@example.test', BREVO_API_URL: 'http://brevo.invalid/v3/smtp/email', MAIL_FROM_NAME: '',
  ADMIN_EMAIL: 'admin@example.test', ADMIN_LANG: 'ar', CALLMEBOT_PHONE: '201000000000', CALLMEBOT_APIKEY: 'k', CALLMEBOT_URL: 'http://wa.invalid/whatsapp.php',
  SITE_URL: 'https://shop.example.test',
};
/** Everything a call to notify would send, as text: [{ to, subject, html, text }]. */
async function capture(fn, env = {}) {
  const saved = {};
  for (const [k, v] of Object.entries({ ...ENV, ...env })) { saved[k] = process.env[k]; process.env[k] = v; }
  sent = [];
  global.fetch = (url, init) => {
    const u = String(url);
    if (u.startsWith('http://wa.invalid/')) sent.push({ to: 'whatsapp', text: new URL(u).searchParams.get('text') });
    else { const b = JSON.parse(init.body); sent.push({ to: b.to[0].email, subject: b.subject, html: b.htmlContent, text: b.textContent }); }
    return Promise.resolve({ ok: true, status: 200, text: async () => 'Message queued' });
  };
  try {
    await fn();
    return sent;
  } finally {
    global.fetch = realFetch;
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
}
const order = (over = {}) => ({
  id: '3f1d2c4b-0000-4000-8000-000000000001', number: 'POD-1001', createdAt: '2026-11-20T10:00:00Z', lang: 'ar', linkKey: 'k'.repeat(32),
  customer: { name: 'Mona', phone: '01012345678', email: 'mona@example.test', governorate: 'cairo', city: 'Nasr City', address: '1 St' },
  items: [{ id: 'i1', productName: { en: 'Mug', ar: 'مج' }, color: { name: { en: 'White', ar: 'أبيض' } }, size: { label: { en: '11 oz', ar: '11 أونصة' } }, sides: [{ id: 'front', name: { en: 'Front', ar: 'الأمام' } }], price: 350, copies: 1 }],
  subtotal: 350, shipping: 75, total: 425, payment: { method: 'instapay', status: 'awaiting', amount: 425 },
  delivery: { speed: 'standard', days: 5, by: '2026-11-30' },
  shipment: { courier: 'Bosta', trackingNumber: 'BST-1', trackingUrl: '', eta: '2026-11-30', shippedAt: '2026-11-26T09:00:00Z' },
  ...over,
});
const flat = (list) => list.map((m) => [m.subject, m.html, m.text].filter(Boolean).join('\n')).join('\n----\n');

test('messages: payment in advance, nothing to pay the courier, no promise of cash on delivery', async () => {
  for (const lang of ['ar', 'en']) {
    const env = { ADMIN_LANG: lang };
    const placed = await capture(() => notify.orderPlaced(order({ lang }), { origin: 'https://shop.example.test', lang }), env);
    const shipped = await capture(() => notify.orderShipped(order({ lang }), { siteUrl: 'https://shop.example.test' }), env);
    assert.strictEqual(placed.length, 3, 'admin WhatsApp, admin email, customer email');
    assert.strictEqual(shipped.length, 1);
    const all = flat([...placed, ...shipped]);
    assert.ok(!codIn(all), all);
    if (lang === 'ar') {
      assert.match(placed.find((m) => m.to === 'whatsapp').text, /\(الدفع مقدّمًا\)/);
      assert.match(placed.find((m) => m.to === 'mona@example.test').text, /الإجمالي \(الدفع مقدّمًا\): /);
      assert.match(shipped[0].text, /طلبك اتشحن وفي الطريق ليك! ومفيش حاجة تدفعها للمندوب\./);
    } else {
      assert.match(placed.find((m) => m.to === 'mona@example.test').text, /Total \(Payment in advance\): /);
      assert.match(shipped[0].text, /There is nothing to pay the courier\./);
    }
    // Paid: no word on how, with the money-back guarantee under the total.
    const paid = await capture(() => notify.orderShipped(order({ lang, payment: { method: 'instapay', status: 'paid', amount: 425 } }), { siteUrl: 'https://shop.example.test' }), env);
    assert.ok(paid[0].text.includes(lang === 'ar' ? 'الإجمالي: ' : 'Total: '));
    assert.match(paid[0].text, GUARANTEE[lang]);
    assert.ok(!codIn(flat(paid)));
  }
});

// ---------- The money-back guarantee and the ways to pay (owner's decisions, 26 Nov) ----------
test('guarantee texts: English and Egyptian Arabic, the owner\'s rules, no cash on delivery, never محل', () => {
  const keys = Object.keys(S).filter((k) => /^(guar|gu)\./.test(k)).concat('pay.methods');
  assert.ok(keys.length >= 25, keys.join());
  for (const k of keys) {
    const v = S[k];
    assert.ok(Array.isArray(v) && v.length === 2 && v[0] && v[1], k);
    assert.match(v[1], /[؀-ۿ]/, `${k} is Arabic`);
    assert.doesNotMatch(v[0], /[؀-ۿ]/, `${k} is English`);
    assert.doesNotMatch(v[1], /محل/, `${k}: the shop is never called محل`);
    for (const x of v) assert.ok(!codIn(x), `${k}: ${x}`);
  }
  const page = (i) => Object.keys(S).filter((k) => k.startsWith('gu.')).map((k) => S[k][i]).join('\n');
  // Covered: the print doesn't match the preview (colours, cut off, blurry, wrong place), damaged or wrong.
  assert.match(page(0), /colours are clearly off/);
  assert.match(page(0), /cut off/);
  assert.match(page(0), /blurry/);
  assert.match(page(0), /wrong place/);
  assert.match(page(0), /arrives damaged/);
  assert.match(page(1), /الألوان مختلفة بشكل واضح/);
  assert.match(page(1), /مقصوص/);
  assert.match(page(1), /مكان غلط/);
  assert.match(page(1), /بايظة/);
  // Not covered: changing your mind (each piece is made for one person).
  assert.match(S['gu.not.p'][0], /Changing your mind: every piece is made for one person/);
  assert.match(S['gu.not.p'][1], /لو غيّرت رأيك: كل قطعة بتتعمل مخصوص لشخص واحد/);
  // Made again free (a neutral word for every piece, printed, engraved or cut: owner, 28 Nov) or the money back; within 7 days of delivery; a photo + the order number on WhatsApp or by email;
  // nothing to send back; the money back the same way, within 7 days.
  assert.match(S['gu.choice.p'][0], /made again free.*money back/);
  assert.match(S['gu.when.p'][0], /Within 7 days of delivery/);
  assert.match(S['gu.when.p'][1], /خلال 7 أيام من يوم ما الطلب يوصلك/);
  assert.match(S['gu.how.1'][0], /photo/);
  assert.match(S['gu.how.2'][0], /order number on WhatsApp or by email/);
  assert.match(S['gu.how.2'][1], /رقم الطلب على واتساب أو بالإيميل/);
  assert.match(S['gu.how.3'][0], /No need to send the item back/);
  assert.match(S['gu.refund.p'][0], /same way you paid.*within 7 days/);
  assert.match(S['gu.refund.p'][1], /بنفس الطريقة اللي دفعت بيها.*خلال 7 أيام/);
  // The short lines, as agreed (in words that fit every piece, printed, engraved or cut: owner, 28 Nov. QA #4).
  assert.deepStrictEqual(Array.from(S['guar.home']), ['Money-back guarantee if the piece doesn\'t match the design', 'ضمان استرجاع فلوسك لو القطعة مش زي التصميم']);
  assert.deepStrictEqual(Array.from(S['guar.add'])[1], 'مضمون: لو القطعة مش زي التصميم، نعملهالك تاني ببلاش أو ترجعلك فلوسك.');
  assert.match(S['guar.orderText'][1], /صوّرها وابعت الصورة مع رقم الطلب \{n\} على واتساب أو الإيميل خلال 7 أيام/);
  // (No card until online payment exists: QA #30.)
  assert.deepStrictEqual(Array.from(S['pay.methods']), ['Pay by Vodafone Cash or InstaPay transfer.', 'ادفع بتحويل فودافون كاش أو إنستاباي.']);
});

test('messages: the guarantee (how to use it, with the order number, and its page) in the customer\'s emails', async () => {
  for (const lang of ['ar', 'en']) {
    const env = { ADMIN_LANG: lang, SHOP_WHATSAPP: '201011112222' };
    const placed = await capture(() => notify.orderPlaced(order({ lang }), { origin: 'https://shop.example.test', lang }), env);
    const shipped = await capture(() => notify.orderShipped(order({ lang }), { siteUrl: 'https://shop.example.test' }), env);
    const mine = placed.find((m) => m.to === 'mona@example.test');
    for (const m of [mine, shipped[0]]) {
      for (const part of [m.text, m.html]) {
        assert.match(part, GUARANTEE[lang]);
        assert.ok(part.includes('https://shop.example.test/guarantee'), 'its page');
        assert.ok(part.includes('wa.me/201011112222'), 'the shop\'s WhatsApp');
        assert.ok(part.includes('shop@example.test'), 'the shop\'s email');
      }
      if (lang === 'ar') {
        assert.match(m.text, /صوّرها وابعت الصورة مع رقم الطلب ١٠٠١ على واتساب \(wa\.me\/201011112222\) أو الإيميل \(shop@example\.test\) خلال ٧ أيام من ما الطلب يوصلك، واختار: نعملهالك تاني ببلاش أو ترجعلك فلوسك\. ومش محتاج ترجّع القطعة\./);
      } else {
        assert.match(m.text, /send a photo of it with your order number 1001 on WhatsApp \(wa\.me\/201011112222\) or by email \(shop@example\.test\) within 7 days of delivery, and choose: we make it again free, or you get your money back\. No need to send the item back\./);
      }
      assert.ok(!codIn(m.text) && !codIn(m.html), m.text);
    }
    // The shop's own messages: as before.
    for (const m of placed.filter((x) => x.to !== 'mona@example.test')) assert.doesNotMatch([m.subject, m.html, m.text].join(' '), anyGuarantee);
  }
});
