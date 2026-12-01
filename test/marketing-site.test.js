'use strict';

// «التسويق» stage 1: the site's side (public/js/marketing-site.js): its channel rules are the server's (one table for
// both), the visitor's source (`pod-src`) for the order, and the consent check. The page itself: e2e/marketing-site.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const server = require('../src/channels');

global.window = global.window || {};
const site = require('../public/js/marketing-site.js');
const H = site.helpers;

const UAS = [
  'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 300.0.0.0',
  'Mozilla/5.0 (Linux; Android 13) Chrome/119.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/440.0.0.0;]',
  'Mozilla/5.0 (Linux; Android 12) Chrome/110 Mobile Safari/537.36 musical_ly_2023 BytedanceWebview/d8a21c6',
  'Mozilla/5.0 (iPhone) Mobile/15E148 Snapchat/12.50.0.30',
];
const PARAMS = [{}, { utm_source: 'instagram', utm_medium: 'cpc', utm_campaign: 'December hoodies' }, { utm_source: 'ig' }, { utm_source: 'facebook', utm_medium: 'paid_social' },
  { utm_source: 'tiktok' }, { utm_source: 'google', utm_medium: 'cpc' }, { utm_source: 'whatsapp' }, { utm_source: 'sara', utm_medium: 'influencer', utm_campaign: 'sara-style' },
  { utm_source: 'flyer', utm_medium: 'qr' }, { utm_source: 'newsletter' }, { gclid: 'x' }, { gbraid: 'x' }, { wbraid: 'x' }, { ttclid: 'x' }, { fbclid: 'x' },
  { utm_campaign: '<b>x</b> عيد' }, { utm_medium: 'cpc' }];
const REFS = ['', 'www.google.com', 'https://www.google.com.eg/', 'bing.com', 'l.facebook.com', 'm.facebook.com', 'l.instagram.com', 't.co', 'www.youtube.com', 'wa.me', 'web.whatsapp.com', 'blog.example.org', 'ebda3.me', 'www.ebda3.me', 'javascript:alert(1)'];

test('the site\'s channel rules are the server\'s: every case of the table gives the same answer', () => {
  let n = 0;
  for (const ua of UAS) for (const params of PARAMS) for (const referrer of REFS) {
    const input = { params, referrer, ua, ownHost: 'ebda3.me' };
    assert.deepStrictEqual(H.classify(input), server.classify(input), JSON.stringify(input));
    n++;
  }
  assert.ok(n > 1000);
});

test('the landing page\'s address: only the campaign words and click ids are read', () => {
  assert.deepStrictEqual(H.paramsOf('?id=mug&utm_source=ig&utm_campaign=x&phone=0100&fbclid=abc&key=secret'), { utm_source: 'ig', utm_campaign: 'x', fbclid: 'abc' });
  assert.deepStrictEqual(H.paramsOf(''), {});
});

test('pod-src: the first link in 30 days; a new campaign link replaces it; nothing on a first visit is «واتساب ومباشر»', () => {
  const day = 864e5;
  const now = Date.parse('2026-12-01T10:00:00Z');
  const ig = { channel: 'instagram', paid: false, campaign: '', partner: '' };
  const camp = { channel: 'facebook', paid: true, campaign: 'dec-hoodies', partner: '' };
  assert.deepStrictEqual(H.nextSource(null, ig, now, true), { ch: 'instagram', at: now });
  assert.deepStrictEqual(H.nextSource(null, null, now, true), { ch: 'direct', at: now }, 'came with nothing');
  assert.strictEqual(H.nextSource(null, null, now, false), null, 'not the first page: nothing to say');
  const stored = { ch: 'instagram', at: now - 3 * day };
  assert.deepStrictEqual(H.nextSource(stored, { channel: 'google', paid: false, campaign: '', partner: '' }, now, true), stored, 'a later plain link does not replace the first one');
  assert.deepStrictEqual(H.nextSource(stored, camp, now, true), { ch: 'facebook', camp: 'dec-hoodies', paid: true, at: now }, 'a campaign link replaces it');
  assert.deepStrictEqual(H.nextSource({ ch: 'instagram', at: now - 31 * day }, { channel: 'google', paid: false, campaign: '', partner: '' }, now, true), { ch: 'google', at: now }, 'over 30 days: the new link');
  assert.deepStrictEqual(H.nextSource(stored, null, now, true), stored);
});

test('consent: a choice counts only for the tools it was asked about', () => {
  assert.strictEqual(H.decided(null), false);
  assert.strictEqual(H.decided({ v: 'ga', a: 'yes' }), true);
  assert.strictEqual(H.decided({ v: 'ga', a: 'no' }), true);
  assert.strictEqual(H.decided({ v: 'old', a: 'yes' }), false, 'asked again when the tools change');
  assert.strictEqual(H.decided({ v: 'ga', a: 'maybe' }), false);
});

test('every site page loads the counter after common.js; the dashboard, the invoice and pages without common.js do not', () => {
  const dir = path.join(__dirname, '../public');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(dir, f), 'utf8');
    const common = html.indexOf('/js/common.js');
    const mk = html.indexOf('/js/marketing-site.js');
    const words = html.indexOf('/js/i18n-marketing.js');
    if (['admin.html', 'invoice.html'].includes(f) || common < 0) assert.strictEqual(mk, -1, f);
    else assert.ok(mk > common && words > common && words < mk, f);
  }
});

test('the new words: both languages, Egyptian Arabic, never «محل»', () => {
  global.window.POD_STRINGS = {};
  require('../public/js/i18n-marketing.js');
  const S = global.window.POD_STRINGS;
  assert.ok(Object.keys(S).length >= 4);
  for (const [k, [en, ar]] of Object.entries(S)) {
    assert.ok(en && ar, k);
    assert.doesNotMatch(ar, /محل|المتجر|الزبون|سيتم|يمكنك/, k);
  }
  assert.strictEqual(S['mk.consent.text'][1], 'بنستخدم جوجل أناليتكس عشان نفهم الموقع بيتزار إزاي ونحسّنه. موافق؟', 'the words of picture m8');
});

test('Google sees only the page\'s path and campaign words, never a private key; private pages never load it', () => {
  const g = (u, r = '') => H.gaPage(u, r);
  assert.deepStrictEqual(g('https://ebda3.me/order?id=ab12&k=SECRETKEY'), { private: true, location: 'https://ebda3.me/order', referrer: '' });
  for (const p of ['/order', '/proof?t=x', '/share?id=x', '/view?id=x', '/account?reset=x', '/editor?design=x', '/book', '/photos']) assert.strictEqual(g(`https://ebda3.me${p}`).private, true, p);
  assert.deepStrictEqual(g('https://ebda3.me/product?id=mug&utm_source=ig&fbclid=abc&phone=0100', 'https://ebda3.me/order?id=1&k=SECRET'), { private: false, location: 'https://ebda3.me/product?utm_source=ig&id=mug', referrer: '' });
  assert.deepStrictEqual(g('https://ebda3.me/', 'https://l.facebook.com/l.php?u=https%3A%2F%2Febda3.me&h=SECRET'), { private: false, location: 'https://ebda3.me/', referrer: 'https://l.facebook.com/' });
  assert.strictEqual(g('https://ebda3.me/designs?cat=ramadan&q=x').location, 'https://ebda3.me/designs?cat=ramadan');
});
