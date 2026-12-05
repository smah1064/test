'use strict';

// Paying in advance by transfer, in the customer's emails (QA #60, #61): the order email says both ways with their
// numbers, the screenshot on the order page and no fixed delivery day before the payment; and the emails for a
// confirmed payment, a part payment, a cancelled order and a refund. No real email is sent: fetch is replaced by a
// fake that records what would go to Brevo (at a fake URL).
const test = require('node:test');
const assert = require('node:assert');

const notify = require('../src/notify');

const realFetch = global.fetch;
let sent = [];
const ENV = {
  BREVO_API_KEY: 'test-key', MAIL_FROM: 'shop@example.test', BREVO_API_URL: 'http://brevo.invalid/v3/smtp/email', SITE_URL: '',
  ADMIN_EMAIL: 'admin@example.test', ADMIN_LANG: 'ar', CALLMEBOT_PHONE: '201000000000', CALLMEBOT_APIKEY: 'k', CALLMEBOT_URL: 'http://wa.invalid/whatsapp.php',
};
/** Without the direction marks and no-break spaces Intl puts around amounts, so the texts read as typed. */
const clean = (v) => String(v == null ? '' : v).replace(/[\u200e\u200f]/g, '').replace(/\u00a0/g, ' ');
const saved = {};
test.beforeEach(() => {
  sent = [];
  for (const [k, v] of Object.entries(ENV)) { if (!(k in saved)) saved[k] = process.env[k]; process.env[k] = v; }
  global.fetch = (url, init) => {
    const u = String(url);
    if (u.startsWith('http://wa.invalid/')) sent.push({ to: 'whatsapp', text: clean(new URL(u).searchParams.get('text')) });
    else { const b = JSON.parse(init.body); sent.push({ to: b.to[0].email, subject: clean(b.subject), html: clean(b.htmlContent), text: clean(b.textContent) }); }
    return Promise.resolve({ ok: true, status: 201, text: async () => 'ok' });
  };
});
test.afterEach(() => {
  global.fetch = realFetch;
  for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
});

const ORIGIN = 'https://shop.example.test';
const ID = '3f1d2c4b-0000-4000-8000-000000000003';
const transfer = (over = {}) => ({
  method: 'transfer', status: 'awaiting', amount: 425, payTo: '01012345678', payToAll: { wallet: '01012345678', instapay: 'ebda3@instapay' },
  holdHours: 24, received: [], proofs: [], dueAt: '2026-11-30T10:00:00Z', ...over,
});
const order = (over = {}) => ({
  id: ID, number: 'POD-1003', createdAt: '2026-11-29T10:00:00Z', lang: 'ar', linkKey: 'k'.repeat(32),
  customer: { name: 'Mona', phone: '01012345678', email: 'mona@example.test', governorate: 'cairo', city: 'Nasr City', address: '1 St' },
  items: [{ id: 'i1', productName: { en: 'Mug', ar: 'مج' }, color: { name: { en: 'White', ar: 'أبيض' } }, size: { label: { en: '11 oz', ar: '11 أونصة' } }, sides: [{ id: 'front', name: { en: 'Front', ar: 'الأمام' } }], price: 350, copies: 1 }],
  subtotal: 350, shipping: 75, total: 425, payment: transfer(),
  delivery: { speed: 'standard', days: 5, by: '2026-12-06' },
  ...over,
});
const link = (lang) => `${ORIGIN}/order?id=${ID}&k=${'k'.repeat(32)}${lang === 'en' ? '&lang=en' : ''}`;
const linkHtml = (lang) => link(lang).replace(/&/g, '&amp;');
const payNow = (...a) => clean(notify.payNowText(...a));
const both = (m) => [m.text, m.html];
const noDotByDigit = (s) => !/[0-9٠-٩]\s?·|·\s?[0-9٠-٩]/.test(s);

// ---------- QA #60: the order email ----------
test('#60: the order email says both ways with their numbers, the order number, the deadline and the screenshot on the order page', async () => {
  const ar = payNow(order(), 'ar', link('ar'));
  assert.match(ar, /^حوّل ٤٢٥ ج\.م\. على فودافون كاش 01012345678 أو إنستاباي ebda3@instapay، واكتب رقم الطلب ١٠٠٣ مع التحويل، لحد ٣٠ نوفمبر/);
  assert.match(ar, /لحد ٣٠ نوفمبر الساعة ١٢ م./, 'the deadline in Cairo time, to the hour (10:00 UTC is 12 pm in Cairo)');
  assert.match(ar, /ارفع صورة \(سكرين شوت\) من رسالة التحويل على صفحة طلبك: https:\/\/shop\.example\.test\/order\?id=/);
  assert.doesNotMatch(ar, /transfer/i, 'never the raw word in Arabic');
  const en = payNow(order({ lang: 'en' }), 'en', link('en'));
  assert.match(en, /^Send EGP\s?425 by Vodafone Cash to 01012345678 or InstaPay to ebda3@instapay, and write your order number 1003 with the transfer, by 30 November at 12 pm\./);
  assert.match(en, /upload a screenshot of the transfer message on your order page: https:\/\/shop\.example\.test\/order\?id=.*&lang=en$/);
  // Only one way set up: that one. A 'transfer' order without its details: both names, never the raw word.
  assert.match(payNow(order({ payment: transfer({ payToAll: { instapay: 'ebda3@instapay' }, payTo: 'ebda3@instapay' }) }), 'ar'), /على إنستاباي ebda3@instapay، /);
  const bare = payNow(order({ payment: transfer({ payToAll: undefined }) }), 'ar');
  assert.match(bare, /على فودافون كاش أو إنستاباي 01012345678، /);
  assert.doesNotMatch(bare, /transfer/i);
  // A part paid: the rest.
  assert.match(payNow(order({ payment: transfer({ status: 'partial', received: [{ amount: 200 }] }) }), 'en'), /^Send the rest \(EGP\s?225\)/);
  // Paid, cash on delivery: nothing.
  assert.strictEqual(payNow(order({ payment: transfer({ status: 'paid' }) }), 'ar'), '');
  assert.strictEqual(payNow(order({ payment: { method: 'cod', status: 'pending' } }), 'ar'), '');
});

test('#60: the customer\'s email (ar and en) has the transfer box with the order link, and no fixed delivery day before the payment', async () => {
  for (const lang of ['ar', 'en']) {
    sent = [];
    await notify.orderPlaced(order({ lang }), { origin: ORIGIN, lang, prepayOnly: true });
    const mine = sent.find((m) => m.to === 'mona@example.test');
    assert.ok(mine, 'the customer\'s email is sent');
    if (lang === 'ar') {
      assert.match(mine.text, /حوّل .*٤٢٥.* على فودافون كاش 01012345678 أو إنستاباي ebda3@instapay، واكتب رقم الطلب ١٠٠٣ مع التحويل/);
      assert.match(mine.html, /على فودافون كاش <bdi dir="ltr"><b>01012345678<\/b><\/bdi> أو إنستاباي <bdi dir="ltr"><b>ebda3@instapay<\/b><\/bdi>/);
      assert.match(mine.html, /على صفحة طلبك: <a href="https:\/\/shop\.example\.test\/order\?id=/);
      for (const part of both(mine)) {
        assert.match(part, /توصيل عادي خلال ٥ أيام عمل من تأكيد الدفع/);
        assert.doesNotMatch(part, /حتى |ديسمبر/, 'no day promised before the payment');
        assert.doesNotMatch(part, /transfer/i);
      }
    } else {
      assert.match(mine.text, /Send EGP\s?425 by Vodafone Cash to 01012345678 or InstaPay to ebda3@instapay/);
      assert.ok(mine.html.includes(`on your order page: <a href="${linkHtml('en')}">`));
      for (const part of both(mine)) {
        assert.match(part, /Standard delivery within 5 business days of confirmed payment/);
        assert.doesNotMatch(part, /\(by |December/, 'no day promised before the payment');
      }
    }
    // Management's messages don't promise the day either.
    for (const m of sent.filter((x) => x.to !== 'mona@example.test')) assert.doesNotMatch(m.text, /\(حتى |\(by /);
  }
  // Paid (or cash on delivery): the day as before.
  sent = [];
  await notify.orderPlaced(order({ lang: 'en', payment: transfer({ status: 'paid' }) }), { origin: ORIGIN, lang: 'en', prepayOnly: true });
  assert.match(sent.find((m) => m.to === 'mona@example.test').text, /Standard delivery within 5 business days \(by Sunday 6 December\)/);
});

test('#60: Management\'s "transfer to check" names both ways for a transfer order', async () => {
  await notify.transferWaiting(order(), { origin: ORIGIN });
  assert.match(sent.find((m) => m.to === 'whatsapp').text, /فودافون كاش أو إنستاباي/);
  process.env.ADMIN_LANG = 'en';
  sent = [];
  await notify.transferWaiting(order(), { origin: ORIGIN });
  assert.match(sent.find((m) => m.to === 'whatsapp').text, /Vodafone Cash or InstaPay/);
  sent = [];
  await notify.transferWaiting(order({ payment: transfer({ method: 'wallet', payToAll: undefined }) }), { origin: ORIGIN });
  assert.match(sent.find((m) => m.to === 'whatsapp').text, /· Vodafone Cash$/m);
});

// ---------- QA #61: the customer's payment and cancellation emails ----------
test('#61 paymentConfirmed: paid, any extra kept as credit, and the new delivery day', async () => {
  const paid = (lang) => order({ lang, payment: transfer({ status: 'paid', paidAt: '2026-11-29T12:00:00Z', received: [{ amount: 450 }] }), delivery: { speed: 'express', days: 2, by: '2026-12-02', fromPayment: true } });
  assert.deepStrictEqual(await notify.paymentConfirmed(paid('ar'), { origin: ORIGIN }), { email: 'sent' });
  let m = sent[0];
  assert.strictEqual(m.to, 'mona@example.test');
  assert.strictEqual(m.subject, 'إبداع: اتأكدنا من الدفع لطلبك رقم ١٠٠٣');
  for (const part of both(m)) {
    assert.match(part, /اتأكدنا من تحويلك ووصلنا المبلغ كامل \(٤٢٥ ج\.م\.\)، وطلبك رقم ١٠٠٣ اتدفع\./);
    assert.match(part, /والـ٢٥ ج\.م\. الزيادة اتحفظت رصيد لطلبك الجاي/);
    assert.match(part, /كل قطعة هتتعمل دلوقتي مخصوص ليك/);
    assert.match(part, /⚡ توصيل سريع خلال يومين عمل \(حتى الأربعاء، ٢ ديسمبر\)/);
    assert.ok(noDotByDigit(part));
  }
  assert.ok(m.text.includes(link('ar')) && m.text.includes(`${ORIGIN}/invoice?id=${ID}`));
  assert.match(m.html, /dir="rtl"/);
  sent = [];
  await notify.paymentConfirmed(paid('en'), { origin: ORIGIN });
  m = sent[0];
  assert.strictEqual(m.subject, 'Payment confirmed for your order no. 1003 · ebda3');
  assert.match(m.text, /received the full amount \(EGP\s?425\)\. Your order no\. 1003 is paid\./);
  assert.match(m.text, /The extra EGP\s?25 is saved as credit/);
  assert.match(m.text, /⚡ Express delivery within 2 business days \(by Wednesday 2 December\)/);
  assert.ok(m.text.includes(link('en')));
  // The exact amount: no word of extra.
  sent = [];
  await notify.paymentConfirmed(order({ lang: 'en', payment: transfer({ status: 'paid', received: [{ amount: 425 }] }) }), { origin: ORIGIN });
  assert.doesNotMatch(sent[0].text, /extra/);
});

test('#61 paymentPartial: what arrived, what is left, both ways, the deadline and what happens if the rest doesn\'t come', async () => {
  const part = (lang) => order({ lang, payment: transfer({ status: 'partial', received: [{ amount: 200, at: '2026-11-29T08:00:00Z' }], dueAt: '2026-11-30T08:00:00Z' }) });
  assert.strictEqual((await notify.paymentPartial(part('ar'), { origin: ORIGIN, left: 225, dueAt: '2026-11-30T08:00:00Z' })).email, 'sent');
  let m = sent[0];
  assert.strictEqual(m.subject, 'إبداع: وصلنا جزء من المبلغ لطلبك رقم ١٠٠٣');
  for (const p of both(m)) {
    assert.match(p, /وصلنا ٢٠٠ ج\.م\. من تحويلك لطلبك رقم ١٠٠٣، وفاضل ٢٢٥ ج\.م\. عشان المبلغ يكمل/);
    assert.match(p, /حوّل الباقي \(٢٢٥ ج\.م\.\) على فودافون كاش/);
    assert.match(p, /لحد ٣٠ نوفمبر الساعة ١٠ ص/, 'the deadline in Cairo time');
    assert.match(p, /من رسالة التحويل التاني على صفحة طلبك/);
    assert.match(p, /ولو الباقي ماوصلش في الميعاد، الطلب هيتلغي واللي وصل هيتحفظ رصيد لطلبك الجاي/);
    assert.doesNotMatch(p, /transfer/i);
  }
  assert.ok(m.text.includes(link('ar')));
  sent = [];
  // left and dueAt default to the order's own.
  await notify.paymentPartial(part('en'), { origin: ORIGIN });
  m = sent[0];
  assert.strictEqual(m.subject, 'Part of your payment arrived for order no. 1003 · ebda3');
  assert.match(m.text, /We received EGP\s?200 of your transfer for order no\. 1003\. EGP\s?225 is left\./);
  assert.match(m.text, /Send the rest \(EGP\s?225\) by Vodafone Cash to 01012345678 or InstaPay to ebda3@instapay, and write your order number 1003 with the transfer, by 30 November at 10 am\./);
});

test('#61 orderCancelled: not paid in time, with the part kept as credit and the credit used given back', async () => {
  const gone = (lang) => order({
    lang, creditUsed: 50,
    cancelled: { at: '2026-11-30T10:05:00Z', by: 'system', reason: 'notPaid', auto: true },
    payment: transfer({ status: 'expired', received: [{ amount: 200 }], toCredit: 200 }),
  });
  await notify.orderCancelled(gone('ar'), { origin: ORIGIN });
  let m = sent[0];
  assert.strictEqual(m.subject, 'إبداع: طلبك رقم ١٠٠٣ اتلغى');
  for (const p of both(m)) {
    assert.match(p, /المبلغ كامل ماوصلش خلال ٢٤ ساعة، فطلبك رقم ١٠٠٣ اتلغى ومفيش حاجة هتتعمل أو تتبعت\./);
    assert.match(p, /الـ٢٠٠ ج\.م\. اللي حوّلتها اتحفظت رصيد لطلبك الجاي/);
    assert.match(p, /الرصيد اللي استخدمته في الطلب ده \(٥٠ ج\.م\.\) رجع لمحفظتك/);
    assert.match(p, /تقدر تطلبه تاني بنفس التصميمات/);
    assert.doesNotMatch(p, /notPaid|السبب/);
  }
  sent = [];
  await notify.orderCancelled(gone('en'), { origin: ORIGIN });
  m = sent[0];
  assert.strictEqual(m.subject, 'Your order no. 1003 was cancelled · ebda3');
  assert.match(m.text, /The full amount did not arrive within 24 hours, so your order no\. 1003 was cancelled/);
  assert.match(m.text, /The EGP\s?200 you sent is saved as credit for your next order\./);
  // Nothing sent at all: no word of money, nothing to pay.
  sent = [];
  await notify.orderCancelled(order({ lang: 'en', cancelled: { at: '2026-11-30T10:05:00Z', reason: 'notPaid', auto: true }, payment: transfer({ status: 'expired', holdHours: 12 }) }), { origin: ORIGIN });
  assert.match(sent[0].text, /No transfer arrived within 12 hours/);
  assert.match(sent[0].text, /There is nothing to pay\./);
});

test('#61 orderCancelled by Management: the day (Cairo time), what happens to the money paid, never the team\'s reason', async () => {
  // Late evening in UTC is the next day in Cairo.
  const by = (lang, over = {}) => order({ lang, cancelled: { at: '2026-11-29T22:30:00Z', by: 'Sara', reason: 'الخامة خلصت' }, ...over });
  await notify.orderCancelled(by('ar', { payment: transfer({ status: 'paid', received: [{ amount: 425 }] }) }), { origin: ORIGIN });
  let m = sent[0];
  for (const p of both(m)) {
    assert.match(p, /طلبك رقم ١٠٠٣ اتلغى يوم الاثنين، ٣٠ نوفمبر/);
    assert.doesNotMatch(p, /الخامة خلصت/, 'the team\'s reason stays the team\'s');
    assert.match(p, /اللي دفعته \(٤٢٥ ج\.م\.\) هيرجعلك، والإدارة هتتواصل معاك بخصوصه\./);
    assert.doesNotMatch(p, /صاحب|محل/);
  }
  sent = [];
  await notify.orderCancelled(by('en', { payment: transfer({ status: 'paid', received: [{ amount: 425 }] }), refunds: [{ amount: 100 }] }), { origin: ORIGIN });
  assert.match(sent[0].text, /cancelled on Monday,? 30 November 2026/);
  assert.doesNotMatch(sent[0].text, /Reason|الخامة/);
  assert.match(sent[0].text, /EGP\s?100 has been refunded to you, and Management will contact you about the rest of what you paid\./);
  sent = [];
  await notify.orderCancelled(by('en', { payment: transfer({ status: 'paid', received: [{ amount: 425 }] }), refunds: [{ amount: 425 }] }), { origin: ORIGIN });
  assert.match(sent[0].text, /EGP\s?425 has been refunded to you\./);
  assert.doesNotMatch(sent[0].text, /contact you/);
  sent = [];
  await notify.orderCancelled(by('ar', { payment: transfer() }), { origin: ORIGIN });
  assert.match(sent[0].text, /ومفيش حاجة تدفعها\./);
});

test('#61 refundRecorded: the amount, and the total so far', async () => {
  await notify.refundRecorded(order({ refunds: [{ amount: 100 }] }), { amount: 100 }, { origin: ORIGIN });
  let m = sent[0];
  assert.match(m.subject, /^إبداع: رجعنالك ١٠٠ ج\.م\. من طلبك رقم ١٠٠٣$/);
  for (const p of both(m)) {
    assert.match(p, /رجعنالك ١٠٠ ج\.م\. من طلبك رقم ١٠٠٣\./);
    assert.doesNotMatch(p, /لحد دلوقتي/);
  }
  assert.ok(m.text.includes(`${ORIGIN}/invoice?id=${ID}`));
  sent = [];
  await notify.refundRecorded(order({ lang: 'en', refunds: [{ amount: 100 }, { amount: 25.5 }] }), { amount: 25.5 }, { origin: ORIGIN });
  m = sent[0];
  assert.match(m.subject, /^Refund of EGP\s?25\.50 for your order no\. 1003 · ebda3$/);
  assert.match(m.text, /We have refunded EGP\s?25\.50 to you for your order no\. 1003\./);
  assert.match(m.text, /In all, EGP\s?125\.50 has been refunded for this order\./);
});

test('#61: no email without the customer\'s email or with email off, SITE_URL wins, and a failure never throws', async () => {
  const fns = [
    (o) => notify.paymentConfirmed(o, { origin: ORIGIN }),
    (o) => notify.paymentPartial(o, { origin: ORIGIN, left: 100 }),
    (o) => notify.orderCancelled({ ...o, cancelled: { at: '2026-11-30T10:00:00Z', reason: 'x' } }, { origin: ORIGIN }),
    (o) => notify.refundRecorded(o, { amount: 10 }, { origin: ORIGIN }),
  ];
  for (const fn of fns) {
    assert.deepStrictEqual(await fn(order({ customer: { ...order().customer, email: '' } })), { email: 'skipped', reason: 'noEmail' });
    delete process.env.BREVO_API_KEY;
    assert.deepStrictEqual(await fn(order()), { email: 'skipped', reason: 'emailOff' });
    process.env.BREVO_API_KEY = 'test-key';
    process.env.SITE_URL = 'https://ebda3.example.test/';
    sent = [];
    assert.strictEqual((await fn(order())).email, 'sent');
    assert.match(sent[0].text, /https:\/\/ebda3\.example\.test\/order\?id=/);
    assert.doesNotMatch(sent[0].text, /shop\.example\.test/);
    process.env.SITE_URL = '';
    global.fetch = () => Promise.resolve({ ok: false, status: 500, text: async () => 'down' });
    const warn = console.warn;
    console.warn = () => {};
    try {
      const r = await fn(order());
      assert.strictEqual(r.email, 'failed');
      assert.match(r.error, /Brevo 500/);
    } finally {
      console.warn = warn;
    }
    global.fetch = (url, init) => { const b = JSON.parse(init.body); sent.push({ to: b.to[0].email, subject: clean(b.subject), html: clean(b.htmlContent), text: clean(b.textContent) }); return Promise.resolve({ ok: true, status: 201, text: async () => 'ok' }); };
  }
  assert.ok(sent.every((m) => m.to === 'mona@example.test'), 'only to the customer, never Management');
});

test('#61/#63 orderCancelled by the team on an order paid with credit: the credit is back in the wallet', async () => {
  sent = [];
  await notify.orderCancelled(order({ lang: 'en', creditUsed: 325, cancelled: { at: '2026-11-29T10:00:00Z', by: 'Sara', reason: 'x', creditBack: 325 }, payment: { method: 'credit', status: 'paid', amount: 0, credit: 325 } }), { origin: ORIGIN });
  assert.match(sent[0].text, /The credit you used on this order \(EGP\s?325\) is back in your wallet\./);
  assert.doesNotMatch(sent[0].text, /will be refunded/);
});

// ---------- QA #80 point 2: the shop answered a problem report ----------
test('#80: the customer is emailed when the shop replies to a problem report or changes it, in their language, with the order link', async () => {
  const item = { id: 'i1', productName: { en: 'Mug', ar: 'مج' } };
  // A reply, Arabic.
  let r = await notify.problemAnswered(order(), { reply: 'آسفين جدًا، هنراجعها ونرد عليك', status: 'looking', resolution: null, item }, { origin: ORIGIN });
  assert.deepStrictEqual(r, { email: 'sent' });
  let m = sent.at(-1);
  assert.strictEqual(m.to, 'mona@example.test');
  assert.match(m.subject, /طلبك رقم ١٠٠٣: ردّينا على مشكلتك/);
  for (const x of both(m)) {
    assert.ok(x.includes('آسفين جدًا، هنراجعها ونرد عليك'), 'the reply itself');
    assert.ok(x.includes('بنراجع المشكلة اللي بلّغت عنها (مج) دلوقتي'));
    assert.ok(noDotByDigit(x));
  }
  assert.ok(m.html.includes(linkHtml('ar')) && m.text.includes(link('ar')), 'the order link');
  // Being made again, English, no reply.
  r = await notify.problemAnswered(order({ lang: 'en' }), { reply: '', status: 'solved', resolution: 'remade', item }, { origin: ORIGIN });
  m = sent.at(-1);
  assert.match(m.subject, /Order no\. 1003: news about the problem you reported/);
  assert.ok(m.text.includes('The piece (Mug) is being made again just for you'));
  assert.ok(m.text.includes(link('en')));
  // Refunded, and closed.
  await notify.problemAnswered(order(), { reply: '', status: 'solved', resolution: 'refunded', item }, { origin: ORIGIN });
  assert.ok(sent.at(-1).text.includes('رجّعنالك فلوسك'));
  await notify.problemAnswered(order(), { reply: '', status: 'solved', resolution: 'none', item: null }, { origin: ORIGIN });
  assert.ok(sent.at(-1).text.includes('قفلنا المشكلة اللي بلّغت عنها'));
  // HTML typed in a reply stays text; no email given: nothing sent.
  await notify.problemAnswered(order(), { reply: '<b>x</b>', status: '', resolution: null, item }, { origin: ORIGIN });
  assert.ok(sent.at(-1).html.includes('&lt;b&gt;x&lt;/b&gt;') && !sent.at(-1).html.includes('<b>x</b>'));
  const before = sent.length;
  assert.deepStrictEqual(await notify.problemAnswered(order({ customer: { name: 'Mona', phone: '01012345678' } }), { reply: 'hi', status: '', resolution: null, item }, { origin: ORIGIN }), { email: 'skipped', reason: 'noEmail' });
  assert.strictEqual(sent.length, before);
});

// ---------- QA #61, point 4: the reminder before the hold ends ----------
test('#61: the reminder says the order is held until when (Cairo time), how much, both ways, and the screenshot', async () => {
  const r = await notify.paymentReminder(order(), { origin: ORIGIN });
  assert.strictEqual(r.email, 'sent');
  const m = sent.find((x) => x.to === 'mona@example.test');
  assert.match(m.subject, /^إبداع: طلبك رقم ١٠٠٣ محجوز لحد ٣٠ نوفمبر/);
  for (const s of both(m)) {
    assert.match(s, /طلبك رقم ١٠٠٣ محجوز لحد ٣٠ نوفمبر/);
    assert.match(s, /الساعة ١٢ م/, 'Cairo time, to the hour');
    assert.match(s, /حوّل ٤٢٥ ج\.م\. على فودافون كاش/);
    assert.match(s, /ارفع صورة \(سكرين شوت\) من رسالة التحويل على صفحة طلبك/);
    assert.match(s, /الطلب هيتلغي لوحده/);
    assert.ok(noDotByDigit(s));
  }
  sent = [];
  await notify.paymentReminder(order({ lang: 'en' }), { origin: ORIGIN });
  assert.match(sent[0].subject, /^Your order no\. 1003 is held until 30 November/);
  assert.match(sent[0].text, /Send EGP\s?425 by Vodafone Cash to 01012345678 or InstaPay to ebda3@instapay/);
  // No email given: nothing sent.
  sent = [];
  assert.strictEqual((await notify.paymentReminder(order({ customer: { name: 'Mona', phone: '01012345678' } }), { origin: ORIGIN })).email, 'skipped');
  assert.strictEqual(sent.length, 0);
});

test('#61: sent in the background (no request) and no SITE_URL: the links use the address the order was placed from', async () => {
  await notify.paymentReminder(order({ site: 'https://ebda3.me', linkKey: 'k123' }), {});
  const m = sent.find((x) => x.to === 'mona@example.test');
  assert.match(m.html, /href="https:\/\/ebda3\.me\/order\?id=/, 'the order page\'s button');
  sent = [];
  await notify.orderCancelled(order({ site: 'https://ebda3.me', linkKey: 'k123', status: 'cancelled' }), {});
  assert.match(sent.find((x) => x.to === 'mona@example.test').html, /https:\/\/ebda3\.me\//);
});

test('#183 + Management 2 Dec: the reminder\'s deadline is rounded down to the hour, with am / pm («الساعة ٨ م»)', async () => {
  for (const [iso, en, ar] of [
    ['2026-11-30T18:33:00Z', /held until 30 November at 8 pm\./, /محجوز لحد ٣٠ نوفمبر الساعة ٨ م\./],
    ['2026-11-30T18:45:00Z', /held until 30 November at 8 pm\./, /الساعة ٨ م/],
    ['2026-11-30T18:05:00Z', /held until 30 November at 8 pm\./, /الساعة ٨ م/],
    ['2026-11-30T06:59:00Z', /held until 30 November at 8 am\./, /الساعة ٨ ص/],
  ]) {
    for (const [lang, want] of [['en', en], ['ar', ar]]) {
      sent = [];
      const o = order({ lang });
      o.payment.dueAt = iso;
      await notify.paymentReminder(o, { origin: ORIGIN });
      assert.match(sent[0].text, want, sent[0].text.slice(0, 300));
      assert.doesNotMatch(sent[0].subject + sent[0].text, /:33|:45|:05|:59|٣٣|٤٥/, 'no minutes');
    }
  }
});

test('#207: a deadline in the hour after midnight is 11 pm of the day before, never "1 December at 12 am"', async () => {
  for (const [iso, en, ar] of [
    ['2026-11-30T22:30:00Z', /held until 30 November at 11 pm\./, /محجوز لحد ٣٠ نوفمبر الساعة ١١ م\./], // 00:30 Cairo, 1 Dec
    ['2026-11-30T22:00:00Z', /held until 30 November at 11 pm\./, /٣٠ نوفمبر الساعة ١١ م/], // midnight itself
    ['2026-12-01T10:05:00Z', /held until 1 December at 12 pm\./, /١ ديسمبر الساعة ١٢ م/], // noon stays noon
    ['2026-12-01T18:59:00Z', /held until 1 December at 8 pm\./, /١ ديسمبر الساعة ٨ م/],
  ]) {
    for (const [lang, want] of [['en', en], ['ar', ar]]) {
      sent = [];
      const o = order({ lang });
      o.payment.dueAt = iso;
      await notify.paymentReminder(o, { origin: ORIGIN });
      assert.match(sent[0].text, want, sent[0].text.slice(0, 300));
      assert.doesNotMatch(sent[0].subject + sent[0].text, /12 am|١٢ ص/, 'never 12 am');
    }
  }
});
