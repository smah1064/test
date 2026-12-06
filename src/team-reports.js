'use strict';

/**
 * «بلّغ الفريق التقني» (#385, #386; Management, 6 Dec 2026: "Yes for all 3", the build file approved "79. Yes 80. Yes"):
 * a team member's report to the tech team, from any dashboard screen. Pure helpers (no store, no request): checking
 * what the browser sends, the last actions as names only, what each side may see, and the 90-day clean-up.
 *
 * A report: { no, id, at, whoId, who, roles, emergency, kind, stop, text, screen: { key, name }, ref, lang, device,
 *   browser, version, actions: [{ at, label, refused }], errors: [{ at, kind, text }], pics: [{ file, w, h }],
 *   picsWanted, status: 'received' | 'looking' | 'answered' | 'fixed', live, answers: [{ id, at, who: 'tech', text }],
 *   changedAt, seenAt, fixedAt, purgedAt, follow }.
 * The answers are a list of messages (who, when, text) and the person their login id, ready for the threads of team
 * messaging (#384, build must 11).
 */

const KINDS = ['broken', 'question', 'wrong', 'idea'];
const STATUSES = ['received', 'looking', 'answered', 'fixed'];
const OPEN = new Set(['received', 'looking']);
const LIMITS = { text: 2000, pics: 3, picMb: 10, perWindow: 5, windowMin: 10, keepDays: 90, actions: 30, errors: 20 };

const one = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').slice(0, n);

/**
 * What a text may never carry into a report's saved details (build musts 2 and 3; rule 37): an address's query and
 * hash (set-up links carry a one-time token), emails, phone numbers, long tokens. Used on the errors and requests the
 * browser kept, never on what the person typed (their own words are theirs).
 */
function scrub(s) {
  return String(s || '')
    .replace(/(https?:\/\/[^\s?#"']+|\/[\w\-./]*)[?#][^\s"']*/g, '$1')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(/(\+?20|\b0)1[0125][\s-]?\d{3,4}[\s-]?\d{4}\b/g, '[phone]')
    .replace(/\b[A-Za-z0-9_-]{24,}\b/g, '[…]');
}

/** A screen's name as the dashboard sent it ({ en, ar }), checked. */
function screenOf(s) {
  if (!s || typeof s !== 'object') return null;
  const key = one(s.key, 40).replace(/[^\w.-]/g, '');
  const name = s.name && typeof s.name === 'object' ? { en: one(s.name.en, 80), ar: one(s.name.ar, 80) } : null;
  return key ? { key, ...(name && (name.en || name.ar) ? { name } : {}) } : null;
}

/** The phone or computer and the browser, from the browser's own description: names only. */
function deviceOf(ua) {
  const s = String(ua || '');
  const phone = /Mobi|Android|iPhone|iPad/i.test(s);
  const browser = /Edg\//.test(s) ? 'Edge' : /SamsungBrowser/.test(s) ? 'Samsung Internet' : /OPR\//.test(s) ? 'Opera'
    : /Firefox\//.test(s) ? 'Firefox' : /CriOS|Chrome\//.test(s) ? 'Chrome' : /Safari\//.test(s) ? 'Safari' : 'Other';
  const os = /Android/i.test(s) ? 'Android' : /iPhone|iPad|iOS/i.test(s) ? 'iOS' : /Windows/i.test(s) ? 'Windows' : /Mac OS X/i.test(s) ? 'macOS' : /Linux/i.test(s) ? 'Linux' : '';
  return { device: phone ? 'phone' : 'computer', browser: [browser, os].filter(Boolean).join(' · ') };
}

/**
 * The report the browser sent, checked: { report } or { error: code } (codes the dashboard turns into its notes:
 * reportKind, reportStop, reportText, reportLong, reportPics).
 */
function clean(body) {
  const b = body && typeof body === 'object' ? body : {};
  if (!KINDS.includes(b.kind)) return { error: 'reportKind' };
  if (typeof b.stop !== 'boolean') return { error: 'reportStop' };
  const text = String(b.text == null ? '' : b.text).replace(/\r\n?/g, '\n').trim();
  if (!text) return { error: 'reportText' };
  if (text.length > LIMITS.text) return { error: 'reportLong' };
  const pics = b.pics == null ? 0 : Number(b.pics);
  if (!Number.isInteger(pics) || pics < 0 || pics > LIMITS.pics) return { error: 'reportPics' };
  const errors = (Array.isArray(b.errors) ? b.errors : []).slice(-LIMITS.errors).map((e) => ({
    at: /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(String(e && e.at)) ? e.at : null,
    kind: e && e.kind === 'request' ? 'request' : 'error',
    text: scrub(one(e && e.text, 300)),
  })).filter((e) => e.text);
  const follow = Number.isInteger(Number(b.follow)) && Number(b.follow) > 0 ? Number(b.follow) : null;
  return {
    report: {
      kind: b.kind, stop: b.stop, text: one(text, LIMITS.text), screen: screenOf(b.screen),
      ref: one(b.ref, 30).replace(/[^\w٠-٩ #/-]/g, '') || null, lang: b.lang === 'en' ? 'en' : 'ar',
      errors, picsWanted: pics, ...(follow ? { follow } : {}), ...(b.device === 'phone' || b.device === 'computer' ? { device: b.device } : {}),
    },
  };
}

const REFUSED = { 403: { en: 'Refused: no right', ar: 'اترفض: مفيش صلاحية' }, 409: { en: 'Refused: changed meanwhile', ar: 'اترفض: اتغيّر في النص' }, 429: { en: 'Refused: too many tries', ar: 'اترفض: محاولات كتير' } };
const FIXED = {
  signIn: { en: 'Signed in', ar: 'دخل' }, signInFailed: { en: 'Wrong sign-in', ar: 'دخول غلط' }, signInLocked: { en: 'Sign-in waiting', ar: 'الدخول مستني' },
  manyRefused: { en: 'Many refused requests', ar: 'طلبات كتير اترفضت' }, setup: { en: 'Chose their password', ar: 'اختار كلمة السر' },
};
/**
 * The person's last actions from the activity log, newest first, as names only (build must 2): the route's own label,
 * a refusal with its reason; never the summary (it can hold typed values), the path, the address or the IP.
 */
function actionsFrom(entries, limit = LIMITS.actions) {
  const out = [];
  for (const e of entries || []) {
    const label = (e.label && (e.label.en || e.label.ar) ? e.label : null) || FIXED[e.action] || null;
    if (!label) continue;
    const st = Number(e.status) || 0;
    const refused = st >= 400 ? (REFUSED[st] || { en: 'Refused', ar: 'اترفض' }) : null;
    out.push({ at: e.at || null, label: { en: one(label.en, 120), ar: one(label.ar, 120) }, ...(refused ? { refused } : {}) });
    if (out.length >= limit) break;
  }
  return out;
}

/** The date the pictures and saved details go: 90 days after the later of the last answer and the fix; null while open. */
function deleteOn(r, days = LIMITS.keepDays) {
  const last = [...(r.answers || []).map((a) => a.at), r.fixedAt].filter(Boolean).sort().pop();
  if (!last || OPEN.has(r.status)) return null;
  return new Date(Date.parse(last) + days * 86400e3).toISOString();
}

/** The person has news on a report: its status changed or an answer came after they last opened it. */
const hasNews = (r) => Boolean(r.changedAt && (!r.seenAt || r.changedAt > r.seenAt));
/** The red «موقّف الشغل» tag: until a fault is fixed, until any other kind is answered. */
const stopping = (r) => Boolean(r.stop) && (r.kind === 'broken' ? r.status !== 'fixed' : OPEN.has(r.status));

/** A row of a list (the person's or Management's). */
function row(r) {
  return {
    no: r.no, at: r.at, kind: r.kind, status: r.status, live: Boolean(r.live), stop: stopping(r), news: hasNews(r),
    first: String(r.text || '').split('\n')[0].slice(0, 140), whoId: r.whoId, who: r.who, roles: r.roles || [], emergency: Boolean(r.emergency),
    answers: (r.answers || []).length,
  };
}

/** A report opened: the person's own card (what they wrote, their pictures, the answers) or Management's (all of it). */
function card(r, { full = false } = {}) {
  const base = {
    ...row(r), text: r.text, screen: r.screen || null, ref: r.ref || null, follow: r.follow || null,
    pics: r.purgedAt ? [] : (r.pics || []).map((p, i) => ({ n: i + 1, w: p.w, h: p.h })), purged: Boolean(r.purgedAt),
    answers: (r.answers || []).map((a) => ({ id: a.id, at: a.at, text: a.text })), deleteOn: deleteOn(r), keepDays: LIMITS.keepDays,
  };
  if (!full) return base;
  return {
    ...base, lang: r.lang, device: r.device || null, browser: r.browser || null, version: r.version || null,
    actions: r.purgedAt ? [] : r.actions || [], errors: r.purgedAt ? [] : r.errors || [],
  };
}

/** The order of «بلاغاتي»: news first, then open newest first, then answered, then fixed. */
function mineOrder(a, b) {
  const rank = (r) => (hasNews(r) ? 0 : OPEN.has(r.status) ? 1 : r.status === 'answered' ? 2 : 3);
  return rank(a) - rank(b) || String(b.at).localeCompare(String(a.at));
}
/** Management's order: newest first, stopping work first within a status. */
function allOrder(a, b) {
  return STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) || Number(stopping(b)) - Number(stopping(a)) || String(b.at).localeCompare(String(a.at));
}

/**
 * The tech team's change (an answer, a status, live): { change } or { error }. A fixed report says «اتصلح وبقى
 * شغّال على الموقع» only with live: true (rule 22).
 */
function cleanAnswer(body) {
  const b = body && typeof body === 'object' ? body : {};
  const text = b.text == null ? '' : String(b.text).replace(/\r\n?/g, '\n').trim();
  if (text.length > 4000) return { error: 'reportLong' };
  if (b.status != null && !STATUSES.includes(b.status)) return { error: 'reportStatus' };
  if (!text && b.status == null && b.live == null) return { error: 'reportText' };
  return { change: { text, status: b.status || null, live: b.live == null ? null : Boolean(b.live) } };
}

module.exports = { KINDS, STATUSES, OPEN, LIMITS, scrub, clean, deviceOf, actionsFrom, deleteOn, hasNews, stopping, row, card, mineOrder, allOrder, cleanAnswer };
