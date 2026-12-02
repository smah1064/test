'use strict';

/**
 * «التسويق» Marketing tab (Management's decisions, 1 Dec 2026, issue #139; docs/marketing/README.md §2): where a visitor
 * came from. Pure rules, one table test (test/marketing-channels.test.js). Nothing here keeps anything about a person:
 * it reads the landing page's campaign words, the referring site's host and the browser's name, and gives a channel.
 *
 *   classify({ params, referrer, ua, ownHost }) → { channel, paid, campaign, partner } | null (nothing to go on)
 *
 * The order, for the first page of a visit:
 *   1. our campaign links and utm_source / utm_medium / utm_campaign;
 *   2. click ids: fbclid (Facebook adds it to every link: not proof of an ad), gclid / gbraid / wbraid, ttclid;
 *   3. in-app browsers by User-Agent (Facebook, Instagram, TikTok, Snapchat);
 *   4. the referring site (Google, Bing, Facebook, Instagram, t.co, YouTube, WhatsApp);
 *   5. nothing: «واتساب ومباشر» (WhatsApp links usually arrive with no referrer), given by the caller.
 * Paid only when utm_medium says so (cpc, paid, ads…) or a Google / TikTok click id came with it.
 */

/** The channels, in the order the screen lists them. 'direct' is «واتساب ومباشر»; 'other' is «تاني». */
const CHANNELS = ['instagram', 'facebook', 'tiktok', 'google', 'direct', 'influencer', 'print', 'other'];

const PAID_MEDIUM = /^(cpc|ppc|paid|ads?|paid[_-]?social|paidsocial|cpm|display|sponsored)$/;
/** utm_source words → channel. */
const SOURCE_WORDS = [
  [/^(ig|insta|instagram)$/, 'instagram'],
  [/^(fb|facebook|meta|messenger)$/, 'facebook'],
  [/^(tt|tiktok|tik-tok|tik_tok)$/, 'tiktok'],
  [/^(google|gads|adwords|youtube|yt)$/, 'google'],
  [/^(wa|whatsapp|whats-app|direct|sms)$/, 'direct'],
  [/^(qr|print|flyer|poster|sticker|card|printed)$/, 'print'],
];
const MEDIUM_WORDS = [
  [/^(influencer|influencers|partner|creator|affiliate)$/, 'influencer'],
  [/^(qr|print|flyer|offline|poster|printed)$/, 'print'],
];
/** In-app browsers: the app the link was opened in. */
const UA_APPS = [
  [/Instagram/, 'instagram'],
  [/FBAN|FBAV|FB_IAB|FBIOS|FB4A/, 'facebook'],
  [/musical_ly|Bytedance|TikTok|trill_/i, 'tiktok'],
  [/Snapchat/, 'other'],
];
/** Referring sites (host, without www.). */
const REF_HOSTS = [
  [/(^|\.)instagram\.com$/, 'instagram'],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, 'facebook'],
  [/(^|\.)tiktok\.com$/, 'tiktok'],
  [/(^|\.)google\.[a-z.]{2,7}$|(^|\.)googleadservices\.com$|(^|\.)googlesyndication\.com$/, 'google'],
  [/(^|\.)(wa\.me|whatsapp\.com|whatsapp\.net)$/, 'direct'],
  [/(^|\.)(bing\.com|duckduckgo\.com|yahoo\.com|yandex\.[a-z]+|t\.co|twitter\.com|x\.com|youtube\.com|youtu\.be|linkedin\.com|lnkd\.in|pinterest\.[a-z.]+|snapchat\.com|reddit\.com|telegram\.org|t\.me)$/, 'other'],
];

/** A short, safe word for a campaign or partner name: letters (any language), digits, - _ . and spaces; 60 at most. */
function cleanWord(v, max = 60) {
  if (typeof v !== 'string') return '';
  const s = v.normalize('NFKC').replace(/[^\p{L}\p{N}\-_. ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  return s.slice(0, max);
}
/** A host as a referrer gives it: lower case, no port, no "www.". '' when it isn't a host name. */
function cleanHost(v) {
  if (typeof v !== 'string') return '';
  let h = v.trim().toLowerCase();
  try { if (/^[a-z][a-z0-9+.-]*:\/\//.test(h)) h = new URL(h).hostname; } catch (e) { return ''; }
  h = h.replace(/:\d+$/, '').replace(/^www\./, '');
  return /^[a-z0-9.-]{1,253}$/.test(h) && h.includes('.') ? h : '';
}
const word = (v) => (typeof v === 'string' ? v.trim().toLowerCase().slice(0, 60) : '');

/**
 * The channel of a visit's first page. `params`: the landing page's campaign words and click ids (an object; anything
 * else is ignored); `referrer`: the referring site's host (or URL); `ua`: the browser's User-Agent (read, never kept);
 * `ownHost`: this site's host (its own pages are not a referrer). Null when nothing says where the visitor came from.
 */
function classify({ params = {}, referrer = '', ua = '', ownHost = '' } = {}) {
  const q = params && typeof params === 'object' ? params : {};
  const src = word(q.utm_source);
  const med = word(q.utm_medium);
  const campaign = cleanWord(q.utm_campaign);
  const googleClick = Boolean(q.gclid || q.gbraid || q.wbraid);
  const tiktokClick = Boolean(q.ttclid);
  const paid = PAID_MEDIUM.test(med) || googleClick || tiktokClick;
  // 1. Our own links and any utm words.
  if (src || med) {
    let channel = null;
    for (const [re, ch] of MEDIUM_WORDS) if (re.test(med)) channel = ch;
    if (!channel) for (const [re, ch] of SOURCE_WORDS) if (re.test(src)) channel = ch;
    if (!channel && googleClick) channel = 'google';
    if (!channel && tiktokClick) channel = 'tiktok';
    const partner = channel === 'influencer' ? cleanWord(q.utm_source) || cleanWord(q.utm_content) : '';
    return { channel: channel || 'other', paid, campaign, partner };
  }
  // 2. Click ids.
  if (googleClick) return { channel: 'google', paid: true, campaign, partner: '' };
  if (tiktokClick) return { channel: 'tiktok', paid: true, campaign, partner: '' };
  if (q.fbclid) {
    // (Facebook adds fbclid to every outgoing link, Instagram's too: the app or the referrer tells which.)
    const app = String(ua || '');
    const ref = cleanHost(referrer);
    const ig = /Instagram/.test(app) || /(^|\.)instagram\.com$/.test(ref);
    return { channel: ig ? 'instagram' : 'facebook', paid: false, campaign, partner: '' };
  }
  // 3. The app the link was opened in.
  const app = String(ua || '');
  for (const [re, ch] of UA_APPS) if (re.test(app)) return { channel: ch, paid: false, campaign: '', partner: '' };
  // 4. The referring site (not this site's own pages).
  const ref = cleanHost(referrer);
  const own = cleanHost(ownHost);
  if (ref && ref !== own && !(own && ref.endsWith(`.${own}`))) {
    for (const [re, ch] of REF_HOSTS) if (re.test(ref)) return { channel: ch, paid: false, campaign: '', partner: '' };
    return { channel: 'other', paid: false, campaign: '', partner: '' };
  }
  return null;
}

/** Web crawlers, link previews and headless browsers: never counted. */
const BOT_UA = /\bbot\b|bot\/\d|crawl|spider|slurp|facebookexternalhit|facebookcatalog|meta-externalagent|WhatsApp\/|TelegramBot|Slackbot|Twitterbot|Discordbot|LinkedInBot|Googlebot|bingbot|Applebot|YandexBot|Baiduspider|DuckDuckBot|AhrefsBot|SemrushBot|MJ12bot|PetalBot|HeadlessChrome|PhantomJS|Lighthouse|Pingdom|UptimeRobot|python-requests|curl\/|wget|Go-http-client|okhttp|node-fetch|axios/i;
const isBot = (ua) => !ua || BOT_UA.test(String(ua));

/** Phone, tablet or computer, from the User-Agent (read, never kept) and the screen's width. */
function deviceOf(ua, width) {
  const s = String(ua || '');
  if (/iPad|Tablet|PlayBook|Silk|Kindle/i.test(s) || (/Android/i.test(s) && !/Mobile/i.test(s))) return 'tablet';
  if (/Mobi|iPhone|iPod|Android|Windows Phone|Opera Mini/i.test(s)) return 'mobile';
  const w = Number(width);
  if (Number.isFinite(w) && w > 0 && w <= 600) return 'mobile';
  return 'desktop';
}

/** An order's source as the order form sent it (from the visitor's `pod-src`): checked, short words only, or null. */
function cleanSource(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const channel = CHANNELS.includes(v.ch) ? v.ch : CHANNELS.includes(v.channel) ? v.channel : null;
  if (!channel) return null;
  const campaign = cleanWord(v.camp != null ? v.camp : v.campaign);
  const partner = cleanWord(v.partner);
  return { channel, ...(campaign ? { campaign } : {}), ...(partner ? { partner } : {}), ...(v.paid === true ? { paid: true } : {}), ...(v.wa === true ? { wa: true } : {}) };
}

module.exports = { CHANNELS, classify, isBot, deviceOf, cleanSource, cleanWord, cleanHost };
