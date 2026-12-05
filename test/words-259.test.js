'use strict';

// #259 (owner, 4 Dec 2026: "Yes for all"): nothing is printed at our place, so the dashboard never speaks of a
// "print queue" (an order «مستني يتبعت» / "waits to be sent") and no customer text says "we print" (it "is printed").
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const FILES = ['i18n.js', 'i18n-aftercare.js', 'i18n-review.js', 'i18n-admin-shell.js', 'i18n-admin-roles.js', 'i18n-admin-warehouse.js',
  'i18n-admin-warehouse-out.js', 'i18n-proof.js', 'i18n-view.js', 'i18n-photos.js'];
const S = (() => {
  const window = {};
  const ctx = { window, document: { addEventListener() {} }, localStorage: { getItem() { return null; }, setItem() {} } };
  for (const f of FILES) vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'public/js', f), 'utf8'), ctx);
  return window.POD_STRINGS;
})();

test('the dashboard: "waiting to be sent", never a print queue', () => {
  assert.deepStrictEqual([...S['dpay.paidFrom']], ['The order is waiting to be sent. Delivery counts from the payment: {date}.', 'الطلب مستني يتبعت. ميعاد التوصيل بيتحسب من الدفع: {date}.']);
  assert.deepStrictEqual([...S['rv.approved']], ['Approved: it now waits to be sent to a printer or workshop.', 'اتوافق عليه: دلوقتي مستني يتبعت لمطبعة أو ورشة.']);
  assert.match(S['role.finance.never.prices'][1], /\(إرسال للمطابع والورش، وفحص، وشحن\)/);
  for (const k of ['dpay.hint.full', 'dpay.hint.less', 'dpay.done.paid', 'dpay.paidFrom', 'pay.receivedDone', 'pay.waitingHelp', 'rv.approved', 'rv.mineLine',
    'wh.lead.home', 'wh.out.usedSub', 'shopEdit.printed', 'houses.addHelp']) {
    assert.doesNotMatch(S[k][0], /print queue|does not print|not printed until|prints before|stops printing|printing never stops/i, k);
    assert.doesNotMatch(S[k][1], /قائمة الطباعة|قايمة الطباعة|طابور الطباعة|مش هيتطبع|مش هتتطبع|بتتطبع قبل|بيوقّف الطباعة|الطباعة متقفش/, k);
  }
  assert.match(fs.readFileSync(path.join(ROOT, 'src/app.js'), 'utf8'), /queue: \['Production', 'الإنتاج'\]/);
});

test('customers: "is printed", never "we print"', () => {
  const keys = ['hm.trust2.proofS', 'hm.a3', 'gu.intro', 'track.now.awaitingOne', 'track.now.awaitingMany', 'proofPage.intro', 'item.awaitingHint',
    'view.likeIt', 'design.nameAsk.text', 'photos.tipNotImage', 'rights.text', 'pp2.why.p', 'photos.adviceSource', 'msg.svgHtml'];
  for (const k of keys) {
    assert.doesNotMatch(S[k][0], /\bwe(?:'ll)? (?:re)?print\b|we can(?:'t|not)? print|so we can print|we can only print/i, k);
    assert.doesNotMatch(S[k][1], /نطبع|بنطبع|هنطبع|نطبعه/, k);
  }
  assert.deepStrictEqual([...S['hm.trust2.proofS']], ['before it\'s printed', 'قبل ما يتطبع']);
  assert.deepStrictEqual([...S['view.likeIt']], ['Like it? Design your own and it\'s made for you.', 'عجبك؟ صمّم بتاعك وهيتعمل مخصوص ليك.']);
  assert.match(S['gu.intro'][1], /نعملهالك تاني ببلاش/);
  const notify = fs.readFileSync(path.join(ROOT, 'src/notify.js'), 'utf8');
  assert.match(notify, /راجعها ووافق عليها عشان الطباعة تبدأ\./);
  assert.match(notify, /something needs changing before it is printed\./);
  assert.doesNotMatch(notify, /قبل ما نطبعه|so we can print|before we print/);
  const i18n = require('../src/i18n');
  const cup = JSON.stringify(i18n.MESSAGES ? i18n.MESSAGES.drinkwareInvalid : fs.readFileSync(path.join(ROOT, 'src/i18n.js'), 'utf8'));
  assert.doesNotMatch(cup, /cup we can print|نقدر نطبع/);
  const products = fs.readFileSync(path.join(ROOT, 'src/products.js'), 'utf8');
  assert.doesNotMatch(products, /whose months we print|هنطبع شهورها|we print the month|واحنا بنطبع الشهر/);
});

// #273: the two customer texts #259's list missed, and a sweep so no other customer text says "we print".
test('customers (#273): the rights page and the photo proof are neutral; no customer text says "we printed / we will print"', () => {
  assert.match(S['rights.pageIntro'][0], /made through us or offered here.*we will stop it and remove it\.$/);
  assert.match(S['rights.pageIntro'][1], /اتعمل من خلالنا أو معروض عندنا.*بلّغنا وهنوقفه ونشيله\.$/);
  assert.match(S['proof.photoNote'][0], /^These are your photos exactly as they will be printed\./);
  const customer = ['i18n.js', 'i18n-aftercare.js', 'i18n-proof.js', 'i18n-view.js', 'i18n-photos.js'];
  const window = {};
  const ctx = { window, document: { addEventListener() {} }, localStorage: { getItem() { return null; }, setItem() {} } };
  for (const f of customer) vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'public/js', f), 'utf8'), ctx);
  for (const [k, v] of Object.entries(window.POD_STRINGS)) {
    if (/^(admin|tl|wh|dpay|rv|role|houses|job|ship|na)\./.test(k)) continue; // (dashboard texts in the same files)
    assert.doesNotMatch(String(v[0]), /\bwe printed\b|\bwe will print\b|\bstop printing\b/i, k);
    assert.doesNotMatch(String(v[1]), /طبعناه|هنوقف طباعت/, k);
  }
});
