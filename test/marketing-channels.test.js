'use strict';

// «التسويق» stage 1: where a visitor came from (src/channels.js; docs/marketing/README.md §2). One table of cases.
const test = require('node:test');
const assert = require('node:assert');
const ch = require('../src/channels');

const IG_APP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 300.0.0.0';
const FB_APP = 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/119.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/440.0.0.0;]';
const TT_APP = 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/110 Mobile Safari/537.36 musical_ly_2023 BytedanceWebview/d8a21c6';
const SNAP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Snapchat/12.50.0.30';
const PHONE = 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
const PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const TAB = 'Mozilla/5.0 (Linux; Android 13; SM-X200) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

test('the channel table: campaign words, click ids, in-app browsers, referrers, nothing', () => {
  const cases = [
    // [what, input, expected channel, paid, campaign, partner]
    ['utm instagram ad', { params: { utm_source: 'instagram', utm_medium: 'cpc', utm_campaign: 'December hoodies' } }, 'instagram', true, 'December hoodies', ''],
    ['utm ig post', { params: { utm_source: 'ig', utm_medium: 'social' } }, 'instagram', false, '', ''],
    ['utm facebook paid social', { params: { utm_source: 'facebook', utm_medium: 'paid_social' } }, 'facebook', true, '', ''],
    ['utm tiktok', { params: { utm_source: 'tiktok', utm_medium: 'video' } }, 'tiktok', false, '', ''],
    ['utm google cpc', { params: { utm_source: 'google', utm_medium: 'cpc' } }, 'google', true, '', ''],
    ['utm whatsapp status', { params: { utm_source: 'whatsapp', utm_medium: 'status' } }, 'direct', false, '', ''],
    ['influencer link', { params: { utm_source: 'sara', utm_medium: 'influencer', utm_campaign: 'sara-style' } }, 'influencer', false, 'sara-style', 'sara'],
    ['printed flyer QR', { params: { utm_source: 'flyer', utm_medium: 'qr' } }, 'print', false, '', ''],
    ['unknown utm source', { params: { utm_source: 'newsletter' } }, 'other', false, '', ''],
    ['utm wins over the app', { params: { utm_source: 'tiktok' }, ua: IG_APP }, 'tiktok', false, '', ''],
    ['gclid', { params: { gclid: 'abc' } }, 'google', true, '', ''],
    ['gbraid', { params: { gbraid: 'abc' } }, 'google', true, '', ''],
    ['wbraid', { params: { wbraid: 'abc' } }, 'google', true, '', ''],
    ['ttclid', { params: { ttclid: 'abc' } }, 'tiktok', true, '', ''],
    ['fbclid alone: Facebook, not proof of an ad', { params: { fbclid: 'abc' } }, 'facebook', false, '', ''],
    ['fbclid from Instagram', { params: { fbclid: 'abc' }, referrer: 'l.instagram.com' }, 'instagram', false, '', ''],
    ['fbclid in the Instagram app', { params: { fbclid: 'abc' }, ua: IG_APP }, 'instagram', false, '', ''],
    ['Instagram in-app browser', { ua: IG_APP }, 'instagram', false, '', ''],
    ['Facebook in-app browser', { ua: FB_APP }, 'facebook', false, '', ''],
    ['TikTok in-app browser', { ua: TT_APP }, 'tiktok', false, '', ''],
    ['Snapchat in-app browser', { ua: SNAP }, 'other', false, '', ''],
    ['google search', { referrer: 'www.google.com' }, 'google', false, '', ''],
    ['google.com.eg', { referrer: 'https://www.google.com.eg/' }, 'google', false, '', ''],
    ['bing', { referrer: 'bing.com' }, 'other', false, '', ''],
    ['l.facebook.com', { referrer: 'l.facebook.com' }, 'facebook', false, '', ''],
    ['m.facebook.com', { referrer: 'm.facebook.com' }, 'facebook', false, '', ''],
    ['instagram.com', { referrer: 'instagram.com' }, 'instagram', false, '', ''],
    ['t.co', { referrer: 't.co' }, 'other', false, '', ''],
    ['youtube', { referrer: 'www.youtube.com' }, 'other', false, '', ''],
    ['wa.me', { referrer: 'wa.me' }, 'direct', false, '', ''],
    ['web.whatsapp.com', { referrer: 'web.whatsapp.com' }, 'direct', false, '', ''],
    ['some blog', { referrer: 'blog.example.org' }, 'other', false, '', ''],
  ];
  for (const [what, input, channel, paid, campaign, partner] of cases) {
    assert.deepStrictEqual(ch.classify({ ua: PHONE, ...input }), { channel, paid, campaign, partner }, what);
  }
});

test('nothing to go on, or our own pages as the referrer: no channel (the caller counts «واتساب ومباشر»)', () => {
  assert.strictEqual(ch.classify({ ua: PHONE }), null);
  assert.strictEqual(ch.classify({ ua: PHONE, referrer: 'ebda3.me', ownHost: 'ebda3.me' }), null);
  assert.strictEqual(ch.classify({ ua: PHONE, referrer: 'www.ebda3.me', ownHost: 'ebda3.me' }), null);
  assert.strictEqual(ch.classify({ ua: PHONE, params: 'utm_source=x' }), null, 'params must be an object');
  assert.strictEqual(ch.classify({ ua: PHONE, referrer: 'javascript:alert(1)' }), null);
});

test('campaign and partner names are short, safe words', () => {
  const c = ch.classify({ params: { utm_source: 'x', utm_campaign: '<script>alert(1)</script> عيد-الحب_2027' } });
  assert.strictEqual(c.campaign, 'script alert 1 script عيد-الحب_2027');
  assert.ok(ch.cleanWord('a'.repeat(200)).length <= 60);
});

test('bots and link previews are never counted; real browsers are', () => {
  for (const ua of ['facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'WhatsApp/2.23.20.0', 'TelegramBot (like TwitterBot)', 'Slackbot-LinkExpanding 1.0', 'Twitterbot/1.0',
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'Mozilla/5.0 (compatible; bingbot/2.0)', 'Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1 Safari/605.1.15 (Applebot/0.1)',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0 Safari/537.36', 'curl/8.4.0', 'python-requests/2.31', '']) {
    assert.strictEqual(ch.isBot(ua), true, ua);
  }
  for (const ua of [PHONE, PC, TAB, IG_APP, FB_APP, TT_APP, 'Mozilla/5.0 (Linux; Android 12; CUBOT X30) AppleWebKit/537.36 Chrome/119 Mobile Safari/537.36']) assert.strictEqual(ch.isBot(ua), false, ua);
});

test('device: phone, tablet or computer', () => {
  assert.strictEqual(ch.deviceOf(PHONE, 390), 'mobile');
  assert.strictEqual(ch.deviceOf(PC, 1366), 'desktop');
  assert.strictEqual(ch.deviceOf(TAB, 800), 'tablet');
  assert.strictEqual(ch.deviceOf('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)', 820), 'tablet');
  assert.strictEqual(ch.deviceOf(PC, 400), 'mobile', 'a narrow screen with a desktop browser name');
});

test("an order's source: checked, short, only the known channels", () => {
  assert.deepStrictEqual(ch.cleanSource({ ch: 'instagram', camp: 'December hoodies', at: 123 }), { channel: 'instagram', campaign: 'December hoodies' });
  assert.deepStrictEqual(ch.cleanSource({ ch: 'influencer', partner: 'sara', paid: true }), { channel: 'influencer', partner: 'sara', paid: true });
  assert.strictEqual(ch.cleanSource({ ch: 'evil' }), null);
  assert.strictEqual(ch.cleanSource('instagram'), null);
  assert.strictEqual(ch.cleanSource(null), null);
  assert.strictEqual(ch.cleanSource([]), null);
  assert.ok(ch.cleanSource({ ch: 'google', camp: 'x'.repeat(500) }).campaign.length <= 60);
});
