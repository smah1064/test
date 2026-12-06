'use strict';

// #340 (the approved build file, parts 6 and 8): the proof's summary for a design with finishes (public/js/proof-ui.js), run in a
// small sandbox with the shop's real words (i18n-proof.js, i18n-finish.js) and the real list (finish-list.js):
//  - a row «التشطيبات» across the full width listing EVERY finish, never folded (five here), in the server's order, a pass on two
//    sides once; the guide line under the summary;
//  - a folder whose finishes use the matte lamination: «السلوفان: مط (داخل في السعر)»; a folder with hot foil only, and a letterhead:
//    no lamination row; the server's own `lamination` wins when it sends one;
//  - a folder on the black card: the method row «تشطيبات على كارت أسود», the black card's note, the made words («اللي هيتنفذ»,
//    «جاهز للتنفيذ», «ملف التنفيذ»); a white letterhead keeps the print words;
//  - a proof without finishes: none of it.
// The pages themselves (the /proof page, the two ticks, the invoice's sub-rows) are test/e2e/finish-pages-proof-invoice.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const JS = path.join(__dirname, '..', 'public', 'js');
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** A sandbox with the proof's scripts and a small POD (the words of i18n.js are not needed here). */
function sandbox(lang) {
  const strings = {};
  const ctx = {
    console,
    document: { addEventListener() {}, createElement() { return {}; } },
  };
  ctx.window = ctx;
  ctx.POD_STRINGS = strings;
  const fill = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? String(p[k]) : m));
  const digits = (s) => (lang === 'ar' ? String(s).replace(/\d/g, (d) => AR_DIGITS[d]) : String(s));
  const isMade = (x) => ['engrave', 'lasercut', 'cnc'].includes(typeof x === 'string' ? x : (x && x.process) || '') || Boolean(x && typeof x === 'object' && x.color && x.color.id === 'blackcard');
  const pick = (key, made) => (made && strings[key + '.make']) || strings[key];
  ctx.POD = {
    lang,
    esc: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    t: (key, p) => { const pair = pick(key, false); return pair ? fill(digits(pair[lang === 'ar' ? 1 : 0]), p) : key; },
    tMade: (key, p, made) => { const pair = pick(key, typeof made === 'boolean' ? made : isMade(made)); return pair ? fill(digits(pair[lang === 'ar' ? 1 : 0]), p) : key; },
    tr: (v) => (v && typeof v === 'object' ? v[lang] || v.en || '' : v == null ? '' : String(v)),
    num: (n) => digits(n),
    money: (n) => digits(n),
    isMade,
  };
  vm.createContext(ctx);
  for (const f of ['i18n-proof.js', 'i18n-finish.js', 'finish-list.js', 'proof-ui.js']) vm.runInContext(fs.readFileSync(path.join(JS, f), 'utf8'), ctx, { filename: f });
  return ctx;
}

const N = (en, ar) => ({ en, ar });
const fin = (pass, en, ar) => ({ id: `fin-${pass}-front`, pass, name: N(en, ar), maskUrl: `/m/${pass}.png`, parts: 1 });
const FIVE = [
  fin('spotuv', 'Flat gloss', 'لمعة مسطّحة'), fin('raisedgloss', '3D raised gloss', 'لمعة بارزة 3D'), fin('raisedfoil-gold', 'Raised foil, gold', 'فويل بارز ذهبي'),
  fin('hotfoil-gold', 'Hot foil, gold', 'بصمة فويل ذهبي'), fin('hotfoil-white', 'Hot foil, white', 'بصمة فويل أبيض'),
];
const side = (finishes) => ({ id: 'front', name: N('Front', 'الأمام'), widthIn: 8.27, heightIn: 11.69, bleedIn: 0.12, artworkUrl: '/a.png', previewUrl: '/p.png', ...(finishes ? { finishes } : {}) });
const proof = (productId, color, finishes, extra = {}) => ({
  designId: 'd1', version: 1, proofHash: 'v1', product: { id: productId, name: N(productId, productId), colorLabel: N('Paper', 'الورق') },
  color: { id: color, name: N(color, color), hex: '#fff' }, size: { id: '1000', label: N('1000', '1000') }, quantities: null, copies: 1, method: 'print', process: 'paper',
  sides: [side(finishes)], preflight: { status: 'pass', checks: [] }, review: { needed: false, reasons: [] }, ...extra,
});
const rowsOf = (html) => [...html.matchAll(/<div><dt>([^<]*)<\/dt><dd>([\s\S]*?)<\/dd><\/div>/g)].map((m) => [m[1], m[2].replace(/<[^>]+>/g, '').trim()]);

test('the proof lists every finish in one full-width row, never folded, with the guide line (Arabic and English)', () => {
  for (const lang of ['ar', 'en']) {
    const w = sandbox(lang);
    const html = w.PODProof.html(proof('letterhead', 'white', FIVE));
    const row = /<div class="proof-fin-row" data-proof-finishes><dt>([^<]*)<\/dt><dd>([\s\S]*?)<\/dd><\/div><\/dl>/.exec(html);
    assert.ok(row, 'the row is the last of the summary');
    assert.strictEqual(row[1], lang === 'ar' ? 'التشطيبات' : 'Finishes');
    const names = [...row[2].matchAll(/<span class="fin-name">([^<]*)<\/span>/g)].map((m) => m[1]);
    assert.deepStrictEqual(names, FIVE.map((f) => f.name[lang]), 'all five, in the server\'s order');
    assert.doesNotMatch(row[2], /data-fin-more|data-fin-extra|hidden|fin-price/, 'never folded, no prices');
    assert.match(html, lang === 'ar' ? /المعاينة للتوضيح، مش نسخة طبق الأصل/ : /The preview is a guide, not an exact replica/);
    assert.ok(!rowsOf(html).some(([k]) => k === (lang === 'ar' ? 'السلوفان' : 'Lamination')), 'no lamination row on a letterhead');
    // The print words stay on a printed letterhead with finishes.
    assert.match(html, lang === 'ar' ? /اللي هيتطبع/ : /What will be printed/);
  }
  // A pass on two sides is listed once; the module gives the list too.
  const w = sandbox('ar');
  const two = proof('letterhead', 'white', [FIVE[0]]);
  two.sides.push({ ...side([FIVE[0], FIVE[3]]), id: 'back' });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(w.PODProof.finishLines(two).map((l) => l.pass))), ['spotuv', 'hotfoil-gold']);
});

test('a folder: «السلوفان: مط (داخل في السعر)» when its finishes use the matte lamination; none for hot foil only; the server\'s word wins', () => {
  const w = sandbox('ar');
  const lam = (p) => rowsOf(w.PODProof.html(p)).find(([k]) => k === 'السلوفان');
  assert.deepStrictEqual(lam(proof('folders', 'matte', [FIVE[1], FIVE[3]])), ['السلوفان', 'مط (داخل في السعر)']);
  assert.deepStrictEqual(lam(proof('folders', 'matte', [FIVE[0]])), ['السلوفان', 'مط (داخل في السعر)'], 'flat gloss too');
  assert.strictEqual(lam(proof('folders', 'matte', [FIVE[3]])), undefined, 'hot foil only: no lamination needed');
  assert.deepStrictEqual(lam(proof('folders', 'matte', [FIVE[3]], { lamination: 'matte' })), ['السلوفان', 'مط (داخل في السعر)'], 'the server says matte');
  assert.strictEqual(lam(proof('folders', 'matte', [FIVE[1]], { lamination: { id: 'none' } })), undefined, 'the server says none');
  assert.strictEqual(lam(proof('folders', 'matte', null)), undefined, 'no finishes, no row');
  const en = sandbox('en');
  assert.ok(rowsOf(en.PODProof.html(proof('folders', 'matte', [FIVE[2]]))).some(([k, v]) => k === 'Lamination' && v === 'Matte (included)'));
});

test('a folder on the black card: «تشطيبات على كارت أسود», its note, and the made words', () => {
  for (const lang of ['ar', 'en']) {
    const w = sandbox(lang);
    const html = w.PODProof.html(proof('folders', 'blackcard', [FIVE[1], FIVE[3], FIVE[4]]));
    const rows = rowsOf(html);
    assert.deepStrictEqual(rows.find(([k]) => k === (lang === 'ar' ? 'طريقة التنفيذ' : 'How it is made')), lang === 'ar' ? ['طريقة التنفيذ', 'تشطيبات على كارت أسود'] : ['How it is made', 'Finishes on black card']);
    assert.ok(!rows.some(([k]) => k === (lang === 'ar' ? 'طريقة الطباعة' : 'Printing')), 'no printing row');
    assert.match(html, lang === 'ar' ? /كارت أسود حقيقي\. مفيش طباعة ألوان عليه/ : /Real black card\. Nothing is printed in colour on it/);
    assert.match(html, lang === 'ar' ? /اللي هيتنفذ/ : /What will be made/);
    assert.match(html, lang === 'ar' ? /جاهز للتنفيذ/ : /Ready to make/);
    assert.match(html, lang === 'ar' ? /ملف التنفيذ/ : /Production file/);
    assert.doesNotMatch(html, lang === 'ar' ? /اللي هيتطبع|جاهز للطباعة|ملف الطباعة/ : /What will be printed|Ready to print|Print file/);
  }
});

test('a proof without finishes: no finishes row, no guide line, no lamination row, the print words as before', () => {
  const w = sandbox('ar');
  for (const p of [proof('letterhead', 'white', null), proof('folders', 'matte', null), proof('mug', 'white', null)]) {
    const html = w.PODProof.html(p);
    assert.doesNotMatch(html, /proof-fin-row|proof-fin-note|السلوفان|كارت أسود/);
    assert.match(html, /اللي هيتطبع/);
  }
});
