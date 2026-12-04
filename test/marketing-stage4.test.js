'use strict';

// «التسويق» stage 4 (docs/marketing/README.md §9; pictures m4, m9, m3's «الرسائل» column, m7's licence card): the
// consent record, the stop link, offers by email and the WhatsApp list, the cart reminder, "opened", who sees which
// mobiles; first the pure parts, then through the shop.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const MM = require('../src/marketing-messages');
const { cairoDay } = require('../src/analytics-store');
const { startServer } = require('./marketing-server');

const H = 3600e3;
const D = 864e5;
const iso = (t) => new Date(t).toISOString();

test('the last choice wins; a mobile\'s choice joins the account whose confirmed mobile it is', () => {
  const accounts = [{ id: 'c1', name: 'Mona Ali', phone: '01023456789', email: 'mona@x.test', phoneConfirmedAt: 'x', phoneConfirmedFor: '01023456789' }, { id: 'c2', name: 'Karim', phone: '01155554444' }];
  const rows = [
    { at: '2026-11-01T10:00:00Z', on: true, where: 'checkout', phone: '01023456789', name: 'Mona (guest)', lang: 'ar' },
    { at: '2026-11-05T10:00:00Z', on: true, where: 'signup', customerId: 'c2', lang: 'en' },
    { at: '2026-11-06T10:00:00Z', on: true, where: 'checkout', phone: '01155554444', name: 'Karim', email: 'k@x.test' },
    { at: '2026-11-07T10:00:00Z', on: false, where: 'wa', phone: '01155554444' },
  ];
  const { people } = MM.peopleOf(rows, accounts);
  const mona = people.get('a:c1');
  assert.deepStrictEqual([mona.on, mona.name, mona.email, mona.where], [true, 'Mona Ali', 'mona@x.test', 'checkout'], 'the account\'s own details');
  assert.strictEqual(people.get('a:c2').on, true, 'Karim\'s mobile isn\'t confirmed: his account and the mobile stay apart');
  assert.strictEqual(people.get('p:01155554444').on, false, 'the stop is the mobile\'s last word');
  assert.strictEqual(people.get('a:c2').lang, 'en');
});

test('who an offer goes to: all who agreed, bought before, no order in 90 days, a governorate', () => {
  const now = Date.parse('2026-12-10T12:00:00Z');
  const accounts = [{ id: 'c1', name: 'A', phone: '01000000001', email: 'a@x.test', address: { governorate: 'giza' } }];
  const rows = [
    { at: '2026-11-01T00:00:00Z', on: true, where: 'signup', customerId: 'c1' },
    { at: '2026-11-01T00:00:00Z', on: true, where: 'checkout', phone: '01000000002', name: 'B' },
    { at: '2026-11-01T00:00:00Z', on: true, where: 'checkout', phone: '01000000003', name: 'C' },
    { at: '2026-11-01T00:00:00Z', on: false, where: 'checkout', phone: '01000000004', name: 'D' },
  ];
  const paid = (id, phone, day, gov) => ({ id, createdAt: `${day}T10:00:00Z`, customer: { phone, governorate: gov }, total: 100, payment: { status: 'paid', paidAt: `${day}T10:00:00Z` } });
  const orders = [paid('1', '01000000002', '2026-12-01', 'cairo'), paid('2', '01000000003', '2026-06-01', 'alex'), paid('3', '01000000004', '2026-12-01', 'cairo')];
  const a = MM.audienceOf(MM.peopleOf(rows, accounts).people, orders, accounts, now);
  assert.deepStrictEqual([a.all, a.bought, a.idle90], [3, 2, 2], 'D said no: never counted');
  assert.deepStrictEqual(a.pick('idle90').sort(), ['a:c1', 'p:01000000003']);
  assert.deepStrictEqual(a.pick('gov', 'giza'), ['a:c1'], 'the account\'s address');
  assert.deepStrictEqual(a.pick('gov', 'alex'), ['p:01000000003'], 'else the last order\'s');
  assert.deepStrictEqual([...a.govs.keys()].sort(), ['alex', 'cairo', 'giza']);
});

test('the words: the stop line under every message, the cart reminder, links in an email, WhatsApp numbers', () => {
  assert.strictEqual(MM.stopText('ar', 'https://s.test/stop?t=1'), 'إبداع · لو مش عايز رسايل تانية ابعت «وقف» أو اضغط هنا: https://s.test/stop?t=1');
  assert.strictEqual(MM.stopText('en'), 'Ebda3 · Don’t want more messages? Reply “STOP”.');
  const e = MM.emailOf({ lang: 'ar', subject: 's', body: 'عيد الحب قرّب <3\nصمّمه هنا: ebda3.me/go/love-mugs', stopUrl: 'https://s.test/stop?t=abc', openUrl: 'https://s.test/api/m/o/x.gif' });
  assert.match(e.html, /dir="rtl"/);
  assert.match(e.html, /&lt;3/, 'the team\'s text is escaped');
  assert.match(e.html, /<a href="https:\/\/ebda3\.me\/go\/love-mugs"/);
  assert.match(e.html, /<a href="https:\/\/s\.test\/stop\?t=abc"[^>]*>اضغط هنا<\/a>/);
  assert.match(e.html, /api\/m\/o\/x\.gif/);
  assert.match(e.text, /اضغط هنا: https:\/\/s\.test\/stop\?t=abc$/);
  assert.strictEqual(MM.cartText('ar', 'منى علي', ['ماج أبيض', 'تيشيرت', 'ماج أبيض'], 'https://s.test/cart'), 'أهلًا منى 👋 لسه في سلتك: ماج أبيض ×2، تيشيرت. تصميمك محفوظ، تقدر تكمّل من هنا: https://s.test/cart');
  assert.strictEqual(MM.cleanText('  a‮b\r\n\n\n\nc  '), 'ab\n\nc');
  assert.strictEqual(MM.cleanText('x'.repeat(2000)).length, 1000);
  assert.deepStrictEqual([MM.waPhone('01023456789'), MM.waPhone('+20 10 2345 6789'), MM.waPhone('12345')], ['201023456789', '201023456789', '']);
  assert.strictEqual(MM.CONSENT_TEXT.ar, 'ابعتولي عروض وأخبار على واتساب والإيميل. اختياري. تقدر توقفها في أي وقت بكلمة «وقف».');
});

// ---------- Through the shop ----------
let S;
let owner;
let mails = [];
const realFetch = global.fetch;
const ENV = { BREVO_API_KEY: 'test-key', MAIL_FROM: 'shop@example.test', BREVO_API_URL: 'http://brevo.invalid/v3/smtp/email', SITE_URL: 'https://shop.example.test', ADMIN_EMAIL: 'boss@example.test' };
const call = async (url, { method = 'GET', body, token, headers = {} } = {}) => {
  const r = await fetch(S.base + url, { method, redirect: 'manual', headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text, headers: r.headers };
};
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
async function makeDesign(headers = {}) {
  const res = await call('/api/designs', { method: 'POST', body: { productId: 'tshirt', color: 'black', size: 'M', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } }, headers });
  assert.strictEqual(res.status, 201, res.text);
  const { id, uploadToken, files } = res.json;
  for (const name of files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(3600, 4800) : await png(60, 72);
    const up = await fetch(`${S.base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body });
    assert.strictEqual(up.status, 204);
  }
  assert.strictEqual((await fetch(`${S.base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } })).status, 200);
  return id;
}
async function placeOrder(customer, extra = {}, headers = {}) {
  const ids = [await makeDesign(headers)];
  const q = (await call('/api/cart/quote', { method: 'POST', body: { designIds: ids } })).json;
  const o = await call('/api/orders', { method: 'POST', body: { customer, designIds: ids, expectedTotal: q.total, orderKey: `k-${Math.random().toString(36).slice(2)}`, ...extra }, headers });
  assert.strictEqual(o.status, 201, o.text);
  return o.json;
}
const cookieOf = (r) => (r.headers.getSetCookie() || []).map((c) => c.split(';')[0]).find((c) => /^pod_c(ust)?[a-z_]*=/.test(c) && !c.endsWith('='));
const consent = () => S.store.db.mkConsent || [];

test.before(async () => {
  for (const [k, v] of Object.entries(ENV)) process.env[k] = v;
  global.fetch = (url, init) => {
    if (String(url).startsWith('http://brevo.invalid/')) {
      const b = JSON.parse(init.body);
      mails.push({ to: b.to[0].email, subject: b.subject, html: b.htmlContent, text: b.textContent });
      return Promise.resolve(new Response('{}', { status: 201 }));
    }
    return realFetch(url, init);
  };
  S = await startServer({ requireApproval: false, limits: Object.fromEntries(['designs', 'designsAll', 'orders', 'shares', 'artwork', 'draftSave', 'accountSignup', 'accountLogin', 'accountLoginId'].map((k) => [k, [{ max: 1e6, ms: 1000 }]])) });
  owner = (await call('/api/admin/login', { method: 'POST', body: { password: 'secret' } })).json.token;
});
test.after(async () => {
  global.fetch = realFetch;
  for (const k of Object.keys(ENV)) delete process.env[k];
  await S.close();
});

test('checkout: the box ticked keeps the choice with its exact words; unticked keeps nothing', async () => {
  const before = consent().length;
  await placeOrder({ name: 'Hala Adel', phone: '01011112222', governorate: 'giza', city: 'Dokki', address: '5 Nile St', email: 'hala@x.test' });
  assert.strictEqual(consent().length, before, 'not ticked: nothing');
  const o = await placeOrder({ name: 'Mona Ali', phone: '01023456789', governorate: 'cairo', city: 'Nasr City', address: '1 St', email: 'mona@x.test' }, { offers: true, offersLang: 'ar' });
  const row = consent().find((r) => r.orderId === o.id);
  assert.ok(row, 'kept');
  assert.deepStrictEqual([row.on, row.where, row.phone, row.email, row.lang, row.text], [true, 'checkout', '01023456789', 'mona@x.test', 'ar', MM.CONSENT_TEXT.ar]);
  assert.ok(row.at && !('ip' in row) && !('ua' in row));
  // (offers must be true itself: "yes" or 1 is not a tick.)
  await placeOrder({ name: 'Sami', phone: '01099998888', governorate: 'cairo', city: 'x', address: 'y' }, { offers: 'yes' });
  assert.ok(!consent().some((r) => r.phone === '01099998888'));
});

test('sign-up with the box, the account page\'s switch, deleting the account', async () => {
  const up = await call('/api/account/signup', { method: 'POST', body: { name: 'Karim Hassan', phone: '01155554444', email: 'karim@x.test', password: 'karim-long-password', offers: true, offersLang: 'en' } });
  assert.strictEqual(up.status, 201, up.text);
  const id = up.json.customer.id;
  const cookie = cookieOf(up);
  assert.ok(cookie);
  const row = consent().find((r) => r.customerId === id);
  assert.deepStrictEqual([row.where, row.lang, row.text], ['signup', 'en', MM.CONSENT_TEXT.en]);
  assert.strictEqual((await call('/api/m/consent')).status, 401, 'signed out: nothing');
  assert.deepStrictEqual((await call('/api/m/consent', { headers: { Cookie: cookie } })).json, { on: true });
  const off = await call('/api/m/consent', { method: 'PUT', body: { on: false, lang: 'en' }, headers: { Cookie: cookie } });
  assert.deepStrictEqual(off.json, { on: false });
  assert.strictEqual(consent().filter((r) => r.customerId === id).pop().where, 'account');
  const n = consent().length;
  await call('/api/m/consent', { method: 'PUT', body: { on: false }, headers: { Cookie: cookie } });
  assert.strictEqual(consent().length, n, 'the same choice again keeps no new row');
  assert.strictEqual((await call('/api/m/consent', { method: 'PUT', body: { on: true }, headers: { Cookie: cookie, 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
  await call('/api/m/consent', { method: 'PUT', body: { on: true }, headers: { Cookie: cookie } });
  // Deleting the account: messages stop, and its name, mobile and email go from the record.
  const del = await call('/api/account/delete', { method: 'POST', body: { password: 'karim-long-password' }, headers: { Cookie: cookie } });
  assert.strictEqual(del.status, 200, del.text);
  const mine = consent().filter((r) => r.customerId === id);
  assert.strictEqual(mine.pop().where, 'deleted');
  assert.ok(!JSON.stringify(consent()).includes('karim@x.test') && !JSON.stringify(consent()).includes('01155554444'));
});

test('offers: not without the licence; then email (one at a time, with a stop link and "opened") and the WhatsApp list', async () => {
  mails = [];
  const no = await call('/api/admin/marketing/offers', { method: 'POST', token: owner, body: { text: 'عرض', email: true, aud: 'all' } });
  assert.deepStrictEqual([no.status, no.json.code || no.json.error], [409, 'mkNoLicence']);
  // The «التسويق» role can't type the licence (Management's).
  const made = await call('/api/admin/staff', { method: 'POST', token: owner, body: { name: 'Sara', username: 'sara', roles: ['marketing'] } });
  await call('/api/admin/setup', { method: 'POST', body: { token: new URL(made.json.setupLink).searchParams.get('setup'), password: 'sara-long-password' } });
  const mk = (await call('/api/admin/login', { method: 'POST', body: { username: 'sara', password: 'sara-long-password' } })).json.token;
  assert.strictEqual((await call('/api/admin/marketing/settings', { method: 'PUT', token: mk, body: { licence: '123' } })).status, 403);
  const set = await call('/api/admin/marketing/settings', { method: 'PUT', token: owner, body: { licence: 'PDPC-2026-0042' } });
  assert.strictEqual(set.json.licence, 'PDPC-2026-0042');
  // The tab: Mona agreed (checkout), Karim's account is gone; nobody else.
  const v = (await call('/api/admin/marketing/messages', { token: mk })).json;
  assert.strictEqual(v.licence, true);
  assert.strictEqual(v.tiles.agreed, 1);
  assert.deepStrictEqual([v.audience.all, v.audience.bought], [1, 1]);
  assert.deepStrictEqual(v.log.map((r) => [r.name, r.on, r.where]), [['', false, 'deleted'], ['Mona Ali', true, 'checkout']], 'newest first; a deleted account without its details');
  assert.strictEqual(v.log.find((r) => r.name === 'Mona Ali').phone, '01023456789', 'the role sees the mobile of one who agreed');
  // A test to myself: to Management's email, with a stop link that stops nobody.
  const self = await call('/api/admin/marketing/offers/test', { method: 'POST', token: mk, body: { text: 'تجربة', email: true } });
  assert.strictEqual(self.status, 200, self.text);
  assert.strictEqual(mails.pop().to, 'boss@example.test');
  assert.match(self.json.waText, /^تجربة\n\nإبداع · لو مش عايز/);
  // The offer: email and WhatsApp.
  const text = 'عيد الحب قرّب ❤️ ماج باسمكم الاتنين بخصم ١٥٪\nصمّمه هنا: shop.example.test/go/love';
  const off = await call('/api/admin/marketing/offers', { method: 'POST', token: mk, body: { text, email: true, wa: true, aud: 'all' } });
  assert.strictEqual(off.status, 201, off.text);
  assert.strictEqual(off.json.total, 1);
  for (let i = 0; i < 20 && !mails.length; i++) { await S.marketing.messages.pump(); await new Promise((r) => setTimeout(r, 20)); }
  const m = mails.find((x) => x.to === 'mona@x.test');
  assert.ok(m, 'sent');
  assert.strictEqual(m.subject, 'إبداع: عيد الحب قرّب ❤️ ماج باسمكم الاتنين بخصم ١٥٪');
  const stop = /https:\/\/shop\.example\.test(\/stop\?t=[^"&]+)/.exec(m.html)[1];
  const open = /https:\/\/shop\.example\.test(\/api\/m\/o\/[^"]+)/.exec(m.html)[1];
  assert.strictEqual((await call(open)).status, 200);
  assert.strictEqual((await call(open)).status, 200);
  const v2 = (await call('/api/admin/marketing/messages', { token: owner })).json;
  assert.deepStrictEqual([v2.tiles.email, v2.tiles.opened], [1, 100], 'opened once, counted once');
  assert.strictEqual(v2.tiles.after.orders, 0, 'Mona\'s order came before the message');
  assert.strictEqual(v2.offers[0].sent, 1);
  // The WhatsApp list: her mobile, the text and her own stop link.
  const list = (await call(`/api/admin/marketing/offers/${off.json.id}`, { token: mk })).json.list;
  assert.strictEqual(list.length, 1);
  assert.match(list[0].wa, /^https:\/\/wa\.me\/201023456789\?text=/);
  assert.match(decodeURIComponent(list[0].wa), /اضغط هنا: https:\/\/shop\.example\.test\/stop\?t=/);
  assert.strictEqual((await call(`/api/admin/marketing/offers/${off.json.id}/wa`, { method: 'POST', token: mk, body: { key: list[0].key } })).status, 200);
  await call(`/api/admin/marketing/offers/${off.json.id}/wa`, { method: 'POST', token: mk, body: { key: list[0].key } });
  assert.strictEqual((await call('/api/admin/marketing/messages', { token: mk })).json.tiles.wa, 1, 'pressed twice, one message');
  // The stop link: honoured at once; a changed link stops nobody.
  const bad = await call(`${stop.slice(0, -2)}xx`);
  assert.strictEqual(bad.status, 400);
  const page = await call(stop);
  assert.strictEqual(page.status, 200);
  assert.match(page.text, /وقفنا الرسايل/);
  assert.match(page.headers.get('content-security-policy'), /default-src 'none'/);
  const last = consent().filter((r) => r.phone === '01023456789').pop();
  assert.deepStrictEqual([last.on, last.where], [false, 'link']);
  const v3 = (await call('/api/admin/marketing/messages', { token: mk })).json;
  assert.strictEqual(v3.tiles.agreed, 0);
  assert.ok(!('phone' in v3.log.find((r) => r.name === 'Mona Ali')), 'stopped: the role no longer sees her mobile');
  assert.strictEqual((await call('/api/admin/marketing/offers', { method: 'POST', token: mk, body: { text, email: true, aud: 'all' } })).json.code, 'mkNobody');
});

test('WhatsApp «وقف» marked by the team; a stopped person is skipped by an offer already on its way', async () => {
  await placeOrder({ name: 'Nour', phone: '01200001111', governorate: 'giza', city: 'x', address: 'y', email: 'nour@x.test' }, { offers: true });
  await placeOrder({ name: 'Omar', phone: '01200002222', governorate: 'giza', city: 'x', address: 'y', email: 'omar@x.test' }, { offers: true });
  mails = [];
  const off = await call('/api/admin/marketing/offers', { method: 'POST', token: owner, body: { text: 'خصم', email: true, aud: 'gov', gov: 'giza' } });
  assert.strictEqual(off.json.total, 2);
  // (Before the pace sends them: Omar answers «وقف» on WhatsApp.)
  const r = await call('/api/admin/marketing/consent/stop', { method: 'POST', token: owner, body: { key: 'p:01200002222' } });
  assert.strictEqual(r.status, 200);
  for (let i = 0; i < 20; i++) { await S.marketing.messages.pump(); await new Promise((res) => setTimeout(res, 10)); }
  assert.deepStrictEqual(mails.map((x) => x.to).filter((x) => /nour|omar/.test(x)), ['nour@x.test']);
  const o = (await call('/api/admin/marketing/messages', { token: owner })).json.offers.find((x) => x.id === off.json.id);
  assert.deepStrictEqual([o.sent, o.skipped, o.next], [1, 1, 2]);
  assert.strictEqual(consent().filter((x) => x.phone === '01200002222').pop().where, 'wa');
});

test('cart reminder: once, 24 hours after a signed-in customer who agreed left the cart; the carts tab shows it', async () => {
  const up = await call('/api/account/signup', { method: 'POST', body: { name: 'Laila Samir', phone: '01277778888', email: 'laila@x.test', password: 'laila-long-password', offers: true } });
  const id = up.json.customer.id;
  const up2 = await call('/api/account/signup', { method: 'POST', body: { name: 'Tamer', phone: '01277779999', email: 'tamer@x.test', password: 'tamer-long-password' } });
  const id2 = up2.json.customer.id;
  const now = Date.now();
  S.store.mutate((db) => {
    db.designs.r1 = { id: 'r1', cartKey: 'RK', createdAt: iso(now - 30 * H), price: 260, productName: { en: 'White mug', ar: 'ماج أبيض' }, productId: 'mug', status: 'ready' };
    db.designs.r2 = { id: 'r2', cartKey: 'RK2', createdAt: iso(now - 30 * H), price: 300, productName: { en: 'Hoodie', ar: 'هودي' }, productId: 'hoodie', status: 'ready' };
  });
  for (const [cid, d] of [[id, 'r1'], [id2, 'r2']]) {
    fs.mkdirSync(path.join(S.dataDir, 'accounts', cid), { recursive: true });
    fs.writeFileSync(path.join(S.dataDir, 'accounts', cid, 'cart.json'), JSON.stringify({ items: [{ designId: d, addedAt: iso(now - 30 * H) }] }));
  }
  mails = [];
  assert.strictEqual(await S.marketing.messages.remindCarts(now - 8 * H), 0, 'not before 24 hours');
  assert.strictEqual(await S.marketing.messages.remindCarts(now), 1, 'Laila only: Tamer didn\'t tick the box');
  assert.strictEqual(await S.marketing.messages.remindCarts(now + H), 0, 'once per cart');
  const m = mails.find((x) => x.to === 'laila@x.test');
  assert.strictEqual(m.subject, 'تصميمك لسه في السلة');
  assert.match(m.text, /^أهلًا Laila 👋 لسه في سلتك: ماج أبيض\. تصميمك محفوظ، تقدر تكمّل من هنا: https:\/\/shop\.example\.test\/cart/);
  // The carts tab: Laila's reminder sent and the team's WhatsApp text; Tamer didn't agree.
  const q = `from=${cairoDay(now - 5 * D)}&to=${cairoDay(now)}`;
  const c = (await call(`/api/admin/marketing/customers?${q}`, { token: owner })).json.carts;
  const laila = c.list.find((r) => r.name === 'Laila Samir');
  const tamer = c.list.find((r) => r.name === 'Tamer');
  assert.deepStrictEqual([laila.consent, laila.reminder], ['on', 'sent']);
  assert.match(decodeURIComponent(laila.wa), /^https:\/\/wa\.me\/201277778888\?text=أهلًا Laila 👋/);
  assert.deepStrictEqual([tamer.consent, tamer.reminder, tamer.wa], ['none', undefined, undefined]);
  assert.strictEqual((await call('/api/admin/marketing/carts/wa', { method: 'POST', token: owner, body: { key: laila.key } })).status, 200);
  assert.strictEqual((await call('/api/admin/marketing/carts/wa', { method: 'POST', token: owner, body: { key: tamer.key } })).status, 409, 'not to one who didn\'t agree');
  assert.ok(c.afterReminder && c.afterReminder.orders === 0);
  // The licence gone: nothing is sent, and the buttons go.
  await call('/api/admin/marketing/settings', { method: 'PUT', token: owner, body: { licence: '' } });
  const c2 = (await call(`/api/admin/marketing/customers?${q}`, { token: owner })).json.carts;
  assert.deepStrictEqual([c2.list.find((r) => r.name === 'Laila Samir').wa], [undefined]);
  assert.strictEqual((await call('/api/admin/marketing/offers/test', { method: 'POST', token: owner, body: { text: 'x y' } })).status, 409);
  await call('/api/admin/marketing/settings', { method: 'PUT', token: owner, body: { licence: 'PDPC-2026-0042', cartEmail: false } });
  assert.strictEqual((await call('/api/admin/marketing/settings', { token: owner })).json.cartEmail, false);
});

test('the message log is in the data folder; no email addresses in it', () => {
  const dir = path.join(S.dataDir, 'analytics');
  const files = fs.readdirSync(dir).filter((f) => /^messages-\d{4}-\d{2}\.jsonl$/.test(f));
  assert.ok(files.length);
  const all = files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('');
  assert.ok(!/@x\.test/.test(all), 'no emails in the log (only the person\'s key)');
});

test('#179: a stop link that doesn\'t work never says «وقفنا الرسايل»; its heading says the link doesn\'t work', async () => {
  for (const [q, lang] of [['t=bad-token&l=ar', 'ar'], ['l=en', 'en'], ['t=x.y&l=en', 'en']]) {
    const r = await fetch(`${S.base}/stop?${q}`);
    assert.strictEqual(r.status, 400);
    const html = await r.text();
    const h1 = (html.match(/<h1>([^<]*)<\/h1>/) || [])[1];
    const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
    if (lang === 'ar') {
      assert.strictEqual(h1, 'الرابط ده مش شغال', html);
      assert.doesNotMatch(html, /وقفنا الرسايل/);
      assert.match(html, /ابعتلنا «وقف» على واتساب/);
    } else {
      assert.strictEqual(h1, 'This link doesn’t work', html);
      assert.doesNotMatch(html, /Messages stopped/);
      assert.match(html, /send us “STOP” on WhatsApp/);
    }
    assert.strictEqual(title, h1);
  }
});
