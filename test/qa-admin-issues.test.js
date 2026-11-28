'use strict';

// QA issues found in the dashboard on 28 Nov, fixed in the screens' own files (no browser, no server):
//  #13 Products → New product: a code like "QA Tee!" was turned into "qa-tee-" as it was typed and saved that way;
//  #14 Products → Photos: a file that isn't really a picture was refused by the server and the page said nothing;
//  #17 Ready designs → zip upload: the files that were left out (and why) were not listed.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
/** A piece of a screen's code (written at two spaces), to run on its own. */
function grab(src, re, what) {
  const m = src.match(re);
  assert.ok(m, `${what} in the code`);
  return m[0];
}
/** The strings a file adds to POD_STRINGS: { key: [en, ar] }. */
function strings(file) {
  const window = { POD_STRINGS: {} };
  const ctx = { window, Object, console };
  ctx.POD = { addStrings: (o) => Object.assign(window.POD_STRINGS, o) };
  vm.runInNewContext(read(file), ctx);
  return window.POD_STRINGS;
}

// ---------- #13: a new product's code ----------
const PM = read('js/admin-products.js');

test('#13 New product: a code that is not small letters, numbers and dashes (or starts or ends with a dash) is refused', () => {
  const ctx = {};
  vm.runInNewContext(`${grab(PM, / {2}const CODE_RE = [^\n]*\n/, 'CODE_RE')}${grab(PM, / {2}const codeOk = [^\n]*\n/, 'codeOk')}this.codeOk = codeOk;`, ctx);
  const { codeOk } = ctx;
  for (const ok of ['kids-cap', 'mug', 'a', 'x1', 'tee-2026', 'a-b-c', 'a'.repeat(40)]) assert.strictEqual(codeOk(ok), true, ok);
  for (const bad of ['', 'qa-tee-', '-qa-tee', '-', 'qa tee', 'qa-tee!', 'QA-Tee', 'كوب', 'a_b', 'a'.repeat(41), null, undefined]) assert.strictEqual(codeOk(bad), false, String(bad));
});

test('#13 New product: the code box only lowers capitals as typed (no character turned into a dash) and Create checks it', () => {
  const dlg = grab(PM, / {2}function newDialog\(from\) \{[\s\S]*?\n {2}\}\n/, 'newDialog');
  assert.doesNotMatch(dlg, /replace\(\/\[\^a-z0-9-\]\/g, '-'\)/, 'what is typed is not changed into dashes');
  assert.match(dlg, /if \(!codeOk\(id\)\)[\s\S]{0,200}t\('pm\.badCode'\)/, 'Create refuses a bad code with pm.badCode');
  // The box's own pattern agrees (no dash at the end).
  const pattern = dlg.match(/name="code"[^>]*pattern="([^"]+)"/)[1].replace(/\\\\/g, '\\');
  const re = new RegExp(`^(?:${pattern})$`, 'v');
  assert.strictEqual(re.test('qa-tee-'), false);
  assert.strictEqual(re.test('qa-tee'), true);
  const S = strings('js/i18n-admin-products.js');
  assert.match(S['pm.badCode'][0], /small English letters, numbers and dashes only \(for example: kids-cap\)/);
});

// ---------- #14: a photo the server refuses ----------
/** uploadPhotos with stand-ins: the server's answer per file, and what the page did, in order. */
function photoUpload(answer) {
  const S = strings('js/i18n-admin-products.js');
  const t = (k, p) => String(S[k][0]).replace(/\{(\w+)\}/g, (m, n) => (p && n in p ? p[n] : m));
  const did = [];
  const ctx = {
    did, t,
    S: { view: 'edit', P: { id: 'kidstee', photos: [] }, data: { maxPhotos: 12 } },
    POD: { num: String, plural: (k, n) => `${k}:${n}` },
    PHOTO_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
    enc: encodeURIComponent,
    root: { querySelector: () => null },
    api: async (url, o) => answer(o.body),
    putProduct: () => did.push(['put']),
    toast: (msg, kind) => did.push(['toast', msg, kind || '']),
    // (The section's old message is cleared first: only messages count here.)
    secError: (sec, msg) => { if (msg) did.push(['secError', sec, msg]); },
    refreshEdit: (sec) => did.push(['refresh', sec]),
    reloadLater: () => {},
    sentForApproval: (e) => Boolean(e && e.status === 202),
  };
  vm.runInNewContext(`${grab(PM, / {2}function photoFailText\([\s\S]*?\n {2}\}\n/, 'photoFailText')}${grab(PM, / {2}async function uploadPhotos\(files\) \{[\s\S]*?\n {2}\}\n/, 'uploadPhotos')}this.uploadPhotos = uploadPhotos;`, ctx);
  return { run: (files) => ctx.uploadPhotos(files), did, S };
}
const refused = (code, message) => Object.assign(new Error(message), { status: 400, code });

test('#14 Photos: a file that is not really a picture says so (after the section is drawn again), in both languages', async () => {
  const up = photoUpload(async () => { throw refused('badPhoto', 'Upload a JPG, PNG or WebP photo (up to 15 MB).'); });
  await up.run([{ name: 'photo-fake.jpg', type: 'image/jpeg', size: 2000 }]);
  const msg = 'photo-fake.jpg: This file could not be read as a picture: use JPG, PNG or WebP.';
  assert.deepStrictEqual(up.did.map((d) => d[0]), ['refresh', 'toast', 'secError']);
  assert.deepStrictEqual(up.did[1], ['toast', msg, 'error']);
  assert.deepStrictEqual(up.did[2], ['secError', 'photos', msg]);
  const [en, ar] = up.S['pm.photoUnreadable'];
  assert.match(en, /could not be read as a picture: use JPG, PNG or WebP/);
  assert.match(ar, /JPG أو PNG أو WebP/);
  assert.doesNotMatch(ar, /محل/);
});

test('#14 Photos: another refusal shows the server\'s words; good photos before it are saved and said so', async () => {
  let n = 0;
  const up = photoUpload(async () => {
    n += 1;
    if (n === 2) throw refused('tooManyPhotos', 'Up to 12 photos.');
    return { id: 'kidstee', photos: [{ id: 'a' }] };
  });
  await up.run([{ name: 'a.jpg', type: 'image/jpeg', size: 2000 }, { name: 'b.png', type: 'image/png', size: 2000 }]);
  assert.deepStrictEqual(up.did.filter((d) => d[0] !== 'put').map((d) => d.slice(0, 2)), [['refresh', 'photos'], ['toast', 'Photos saved'], ['toast', 'b.png: Up to 12 photos.'], ['secError', 'photos']]);
  // All good: only "Photos saved".
  const ok = photoUpload(async () => ({ id: 'kidstee', photos: [{ id: 'a' }] }));
  await ok.run([{ name: 'a.jpg', type: 'image/jpeg', size: 2000 }]);
  assert.deepStrictEqual(ok.did.filter((d) => d[0] === 'toast' || d[0] === 'secError'), [['toast', 'Photos saved', '']]);
});

// ---------- #17: the files a zip upload left out ----------
/** A page with i18n.js, the uploads' strings and common.js: the shop's own POD, in Arabic or English. */
function shopPage(lang) {
  const store = { 'pod-lang': lang };
  const localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const el = () => ({ style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, addEventListener() {}, querySelectorAll: () => [], querySelector: () => null });
  const document = {
    readyState: 'complete', documentElement: el(), body: null, title: '',
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: el,
    addEventListener() {}, dispatchEvent() {},
  };
  const window = { addEventListener() {}, scrollTo() {}, scrollY: 0 };
  const context = {
    window, document, localStorage, sessionStorage: localStorage, location: { search: '', href: '', pathname: '/' }, URLSearchParams,
    matchMedia: () => ({ matches: false }), setTimeout, clearTimeout, console,
    CustomEvent: class { constructor(type, init) { Object.assign(this, { type }, init); } },
  };
  vm.runInNewContext(read('js/i18n.js'), context);
  vm.runInNewContext(read('js/i18n-admin-uploads.js'), context);
  vm.runInNewContext(read('js/common.js'), context);
  context.POD = window.POD;
  return context;
}
const UP = read('js/admin-uploads.js');
const SKIPPED = [
  { path: 'other/blue photo.jpg', reason: 'blankPicture' },
  { path: 'other/fake.png', reason: 'badPicture' },
  { path: 'other/readme.txt', reason: 'notPicture' },
  { path: 'other/tiny.png', reason: 'tooSmall', w: 200, h: 200 },
];
/** skippedHtml() for this upload, as the page draws it. */
function leftOut(lang, skipped) {
  const ctx = shopPage(lang);
  const POD = ctx.POD;
  Object.assign(ctx, { t: POD.t, esc: POD.esc, has: (k) => Boolean(ctx.window.POD_STRINGS[k]), S: { batch: { id: 'b1', items: [], skipped } }, out: null });
  const code = [
    grab(UP, / {2}const MIN_SIDE = 600;\n/, 'MIN_SIDE'),
    grab(UP, / {2}function skipWhy\(s\) \{[\s\S]*?\n {2}\}\n/, 'skipWhy'),
    grab(UP, / {2}function skippedHtml\(\) \{[\s\S]*?\n {2}\}\n/, 'skippedHtml'),
  ].join('');
  vm.runInNewContext(`${code}\nout = skippedHtml();`, ctx);
  return ctx.out;
}
/** The words of a piece of HTML, as read. */
const textOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('#17 zip upload: "4 files were left out", each file and why in plain words, in English', () => {
  const html = leftOut('en', SKIPPED);
  assert.match(html, /<summary>4 files were left out<\/summary>/);
  const items = [...html.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => textOf(m[1]));
  assert.deepStrictEqual(items, [
    'other/blue photo.jpg : one flat colour, no design in it',
    'other/fake.png : could not be read as a picture',
    'other/readme.txt : not a picture (PNG, JPG, WEBP or SVG)',
    'other/tiny.png : too small to print: 200 × 200 px, and it needs 600 px on its long side',
  ]);
  // Arabic folder names read the right way round.
  assert.match(leftOut('en', [{ path: 'تيشيرتات/قلب.png', reason: 'badPicture' }]), /<bdi dir="auto">تيشيرتات\/قلب\.png<\/bdi>/);
  assert.match(leftOut('en', [SKIPPED[0]]), /<summary>1 file was left out<\/summary>/);
  // Nothing left out: nothing drawn.
  assert.strictEqual(leftOut('en', []), '');
  assert.strictEqual(leftOut('en', undefined), '');
});

test('#17 zip upload: the same in Egyptian Arabic', () => {
  const html = leftOut('ar', SKIPPED);
  assert.match(textOf(html), /^٤ ملفات ما اتاخدتش/);
  assert.match(html, /لون واحد سادة/);
  assert.match(html, /مش بتتقري كصورة/);
  assert.match(html, /مش صورة/);
  assert.match(html, /٢٠٠ × ٢٠٠ بكسل/);
  assert.doesNotMatch(html, /محل/);
  assert.match(textOf(leftOut('ar', SKIPPED.slice(0, 2))), /^ملفين ما اتاخدوش/);
});

test('#17 zip upload: the list sits right under "N designs ready to check", above the designs', () => {
  const review = grab(UP, / {2}function reviewHtml\(\) \{[\s\S]*?\n {2}\}\n/, 'reviewHtml');
  assert.match(review, /\$\{msgHtml\(\)\}\s*\$\{skippedHtml\(\)\}\s*<\/section>\s*<div class="up-items">/);
  assert.strictEqual((review.match(/skippedHtml\(\)/g) || []).length, 1);
});
