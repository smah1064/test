'use strict';

// No printing in house (Management, 3 Dec 2026: N-6 "Made for you", approved pictures ni-5 and ni-6, #240 "yes for
// all"): every item is made at a printer or workshop. What customers read says "made just for you", with no press,
// no "one at a time / one by one / not batched", and nothing about checking it ourselves. "Printed just for you", the
// design check before printing and the guarantees stay.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const notify = require('../src/notify');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strings = () => {
  const window = {};
  vm.runInNewContext(read('public/js/i18n.js'), { window });
  vm.runInNewContext(read('public/js/i18n-aftercare.js'), { window, document: { addEventListener() {} }, localStorage: { getItem() { return null; }, setItem() {} } });
  return window.POD_STRINGS;
};
const S = strings();
const both = (k) => [S[k][0], S[k][1]];

test('the item steps and their made versions: Starting soon, Being made, Ready, packing, Shipped, Delivered', () => {
  const steps = {
    'item.queued': ['Starting soon', 'هنبدأ فيه قريب'],
    'item.printing': ['Being made', 'بنجهّزه'],
    'item.printed': ['Ready, packing', 'جاهز، وبنغلّفه'],
    'item.shipped': ['Shipped', 'اتشحن'],
    'item.delivered': ['Delivered', 'وصل'],
  };
  for (const [k, v] of Object.entries(steps)) assert.deepStrictEqual(both(k), v, k);
  // Nothing is made at our place: an engraved or CNC piece reads the same.
  for (const k of ['item.queued', 'item.printing', 'item.printed']) assert.deepStrictEqual(both(k + '.make'), steps[k], k + '.make');
});

test('the order\'s stage and the tracking steps', () => {
  assert.deepStrictEqual(both('order.in_production'), ['In production', 'في التنفيذ']);
  const track = {
    'track.placed': ['Order received', 'استلمنا الطلب'],
    'track.production': ['Being made', 'بنجهّزه'],
    'track.printed': ['Ready', 'جاهز'],
    'track.printed.make': ['Done, being packed', 'خلص، وبنغلّفه'], // (Management's own words, QA #4: kept)
    'track.shipped': ['Shipped', 'اتشحن'],
    'track.delivered': ['Delivered', 'وصل'],
    'track.production.hint': ['Your items are being made just for you.', 'منتجاتك بتتعمل مخصوص ليك.'],
    'track.printed.hint': ["Everything is ready. We're packing it for the courier.", 'كل حاجة جاهزة، وبنغلّفها للمندوب.'],
  };
  for (const [k, v] of Object.entries(track)) assert.deepStrictEqual(both(k), v, k);
});

test('the line under the order number: produced for you (the owner\'s word «بينتج», #246), in all four counts and the made version', () => {
  for (const made of ['', '.make']) {
    assert.match(S['order.meta' + made][0], /items: \{n\}, produced for you$/);
    assert.match(S['order.meta' + made][1], /عدد المنتجات \{n\}، وكل واحد بينتج مخصوص ليك$/);
    assert.match(S['order.meta.one' + made][0], /1 item, produced for you$/);
    assert.match(S['order.meta.one' + made][1], /منتج واحد، بينتج مخصوص ليك$/);
    assert.match(S['order.meta.two' + made][0], /2 items, produced for you$/);
    assert.match(S['order.meta.two' + made][1], /منتجين، بينتجوا مخصوص ليك$/);
    assert.match(S['order.meta.few' + made][1], /\{n\} منتجات، بتنتج مخصوص ليك$/);
    assert.match(S['order.meta.many' + made][1], /\{n\} منتج، بتنتج مخصوص ليك$/);
    assert.match(S['order.meta.many' + made][0], /\{n\} items, produced for you$/);
  }
});

test('the paid box: "We\'ve started on your order" once the order is being made, "Printing starts soon" before', () => {
  assert.deepStrictEqual(both('pay.started'), ["We've started on your order.", 'بدأنا نجهّز طلبك.']);
  assert.deepStrictEqual(both('pay.printingSoon'), ['Printing starts soon.', 'الطباعة هتبدأ قريب.']);
  const src = read('public/order.html');
  // (Once shipped or delivered: the payment line only, the tracking card says where the order is. #275 option A.)
  assert.match(src, /const left = \['shipped', 'delivered'\]\.includes\(o\.status\);/);
  assert.match(src, /const started = o\.status === 'in_production';/);
  assert.match(src, /\$\{left \? '' : `<p>\$\{esc\(t\(started \? 'pay\.started' : 'pay\.printingSoon'\)\)\}<\/p>`\}/);
  // The dashboard's «الطلب مستني يتبعت…» line: before shipping only.
  assert.match(read('public/js/admin.js'), /o\.delivery && o\.delivery\.by && !isShipped\(o\) && !o\.cancelled \? `<p class="small">\$\{esc\(t\('dpay\.paidFrom'/);
});

test('the home page\'s steps, its lead and the footer', () => {
  assert.deepStrictEqual(both('home.step2.title'), ['Made just for you', 'يتعمل مخصوص ليك']);
  assert.deepStrictEqual(both('home.step2.text'), ['Your item gets its own print-ready file and is made to your design.', 'كل قطعة ليها ملف طباعة خاص بيها، وبتتعمل على تصميمك أنت.']);
  assert.deepStrictEqual(both('home.step3.text'), ['Delivered anywhere in Egypt. Follow each item until it reaches your door.', 'بنوصّل لأي مكان في مصر، وتابع كل قطعة لحد ما توصلك.']);
  assert.match(S['home.lead'][0], / Every order is made just for you, with no minimum quantity\.$/);
  assert.match(S['home.lead'][1], / كل طلب يتعمل مخصوص ليك، بدون حد أدنى للكمية\.$/);
  assert.deepStrictEqual(both('footer'), ['ebda3: produced for you, to order.', 'إبداع: بينتج مخصوص ليك حسب طلبك.']); // (#246)
  // (#246: the owner's word in five texts: footer, order.meta, hm.a5, panel.oneOff, design.note; the other texts keep «بيتعمل مخصوص ليك», his answer.)
  assert.match(S['hm.a5'][1], /^أيوه، مفيش حد أدنى: كل قطعة بتنتج مخصوص ليك،/);
  assert.match(S['hm.a5'][0], /^Yes, there's no minimum: every piece is produced for you,/);
  for (const k of ['design.note', 'design.note.make']) assert.deepStrictEqual(both(k), ['Each piece is produced for you after you order. Pay when you order.', 'كل قطعة بتنتج مخصوص ليك بعد ما تطلب. والدفع مقدّمًا وقت الطلب.']);
});

test('no customer text says our own press, "one at a time / one by one", "not batched", or that we check it ourselves', () => {
  // (pay.receivedDone is the dashboard's own message to the team, not the customer's.)
  const keys = Object.keys(S).filter((k) => /^(footer|home\.|hm\.|order\.meta|order\.in_production|item\.|track\.|pay\.|panel\.oneOff|design\.note)/.test(k) && k !== 'pay.receivedDone');
  for (const k of keys) {
    for (const x of [].concat(S[k]).map(String)) {
      assert.doesNotMatch(x, /on the press|turn on the press|print queue|one at a time|one by one|individually|batched|mass-produced|bulk runs/i, `${k}: ${x}`);
      assert.doesNotMatch(x, /ماكينة الطباعة|قائمة الطباعة|قطعة قطعة|واحدة واحدة|قطعة واحدة في كل مرة|بالجملة|بيتطبع لوحده|بيتعمل لوحده|بيتطبع دلوقتي|اتطبع، وبنغلّفه/, `${k}: ${x}`);
      assert.doesNotMatch(x, /بنراجعه بنفسنا|we check it ourselves/i, `${k}: ${x}`);
    }
  }
  // (#253: no customer text says we print it: the home lead, the design page's price note, the size guide, the invoice.)
  assert.match(S['hm.lead'][0], /Real products, made just for you\.$/);
  assert.match(S['hm.lead'][1], /منتجات حقيقية، بتتعمل مخصوص ليك\.$/);
  assert.deepStrictEqual(both('design.priceNote'), ['Made just for you', 'بيتعمل مخصوص ليك']);
  for (const k of ['panel.oneOff', 'panel.oneOff.make']) assert.deepStrictEqual(both(k), ['Produced just for you', 'بينتج مخصوص ليك']); // (#246)
});

test('the proof email in English: "Message from ebda3:", not "the print shop"', async () => {
  const realFetch = global.fetch;
  const ENV = { BREVO_API_KEY: 'k', MAIL_FROM: 'shop@example.test', BREVO_API_URL: 'http://brevo.invalid/v3/smtp/email', SITE_URL: 'https://shop.example.test' };
  const saved = Object.fromEntries(Object.keys(ENV).map((k) => [k, process.env[k]]));
  const sent = [];
  global.fetch = async (url, init) => { sent.push(JSON.parse(init.body)); return { ok: true, status: 200, text: async () => 'ok' }; };
  Object.assign(process.env, ENV);
  try {
    const order = (lang) => ({ number: 'POD-1001', lang, customer: { name: 'Mona', email: 'mona@example.test' }, items: [] });
    const item = { productId: 'mug', productName: { en: 'Mug', ar: 'مج' } };
    for (const lang of ['en', 'ar']) {
      const r = await notify.proofMessage(order(lang), item, { kind: 'changes', note: 'Please send a sharper photo', link: 'https://shop.example.test/order?id=1' });
      assert.strictEqual(r.email, 'sent', JSON.stringify(r));
    }
    const [en, ar] = sent;
    assert.match(en.textContent, /Message from ebda3: Please send a sharper photo/);
    assert.match(en.htmlContent, /<strong>Message from ebda3:<\/strong>/);
    assert.doesNotMatch(en.textContent + en.htmlContent, /print shop/i);
    assert.match(ar.textContent, /رسالة من إبداع: Please send a sharper photo/);
  } finally {
    global.fetch = realFetch;
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
  assert.doesNotMatch(read('src/notify.js'), /print shop:/);
});
