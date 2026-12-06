'use strict';

// QA #4 (owner's decision, 28 Nov): engraved, laser-cut and CNC pieces are made, not printed. Every text the customer
// reads about them uses one neutral wording ('key.make' in i18n.js: «منطقة التصميم», «جاهز للتنفيذ», "Made just for
// you"); printed products keep theirs; the guarantee is neutral for everyone.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strings = (f) => { const window = {}; vm.runInNewContext(read(f), { window }); return window.POD_STRINGS || window.POD_PROOF_STRINGS || window; };
const S = strings('public/js/i18n.js');

test('every made wording has its printed twin, both languages, and never says print', () => {
  // (Keys that only happen to end in .make, as book.make "Show my book", have no twin and are no made wording.)
  const twin = (k) => k.replace(/\.make(\.prepay)?$/, '') + (k.endsWith('.prepay') ? '.prepay' : '');
  const made = Object.keys(S).filter((k) => /\.make(\.prepay)?$/.test(k) && S[twin(k)]);
  for (const k of Object.keys(S).filter((x) => /\.make$/.test(x) && !S[twin(x)])) assert.ok(!S[twin(k)], `${k}: never read as a made wording`);
  assert.ok(made.length >= 50, `${made.length} made texts`);
  for (const k of made) {
    const base = twin(k);
    assert.ok(S[k][0] && S[k][1], k);
    assert.doesNotMatch(S[k][0], /\bprint/i, `${k} (English)`);
    assert.doesNotMatch(S[k][1], /طبع|طباع/, `${k} (Arabic)`);
    assert.doesNotMatch(S[k][1], /محل/, k);
    // The same placeholders as the printed text.
    const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
    assert.strictEqual(ph(S[k][0]), ph(S[base][0]), `${k}: same {…} as ${base}`);
  }
  // The owner's words.
  assert.deepStrictEqual([...S['printArea.make']].map((x) => x.split(/[،·]/)[0].trim()), ['Design area', 'منطقة التصميم']);
  assert.strictEqual(S['check.ok.make'][1], 'جاهز للتنفيذ');
  assert.strictEqual(S['check.title.make'][1], 'فحص التصميم');
  assert.strictEqual(S['check.legendTrim.make'][1], 'حافة التصميم');
  assert.match(S['panel.oneOff.make'][1], /^بينتج مخصوص ليك/); // (the owner's word, #246)
  // (No printing in house, Management 3 Dec 2026: the item's steps read the same for every item.)
  assert.deepStrictEqual(['item.queued', 'item.printing', 'item.printed'].map((k) => S[k + '.make'][1]), ['هنبدأ فيه قريب', 'بنجهّزه', 'جاهز، وبنغلّفه']);
  // Printed products keep theirs.
  assert.strictEqual(S['check.ok'][1], 'جاهز للطباعة');
  assert.strictEqual(S['printArea'][1].split('،')[0], 'منطقة الطباعة');
});

test('the guarantee is neutral for everyone; the slogans stay', () => {
  for (const k of ['guar.home', 'guar.add', 'guar.badgeText', 'guar.orderText', 'gu.covered.print', 'gu.choice.p', 'hm.trust2.guarS']) {
    assert.doesNotMatch(S[k][1], /المطبوع|نطبع/, k);
    assert.doesNotMatch(S[k][0], /reprint|the print doesn't/i, k);
  }
  assert.match(S['guar.add'][1], /لو القطعة مش زي التصميم، بتتعمل تاني ببلاش أو ترجعلك فلوسك/);
});

test('the pages choose: one product (editor, design page) by setMade, several items (cart, order, proof) per item', () => {
  const common = read('public/js/common.js');
  // (One wording per text since 1 Dec 2026, paying in advance being the only way: made, else the text.)
  const STRINGS = { a: ['print', 'طباعة'], 'a.make': ['make', 'تنفيذ'], b: ['B', 'ب'] };
  const pairFor = vm.runInNewContext(`const STRINGS = ${JSON.stringify(STRINGS)};\n${common.match(/ {2}function pairFor\(key, made\) \{[\s\S]*?\n {2}\}\n/)[0]}\npairFor`, {});
  assert.strictEqual(pairFor('a', true)[0], 'make');
  assert.strictEqual(pairFor('a', false)[0], 'print');
  assert.strictEqual(pairFor('b', true)[0], 'B');
  assert.match(common, /const MADE_PROCESSES = \['engrave', 'lasercut', 'cnc'\];/);
  const editor = read('public/js/editor.js');
  // (#340 F7a: a folder on the real black card is made too, so the editor asks madeNow(), which is POD.isMade(st.product) or the black card.)
  assert.ok((editor.match(/POD\.setMade\(madeNow\(\)\);/g) || []).length >= 4, 'the editor, each time its product is set');
  assert.match(editor, /function madeNow\(\) \{ return POD\.isMade\(st\.product\) \|\| finBlackCard\(\); \}/);
  assert.match(read('public/js/design.js'), /POD\.setMade\(POD\.isMade\(state\.product\)\)/);
  assert.match(read('public/cart.html'), /POD\.tMade\(lineKey, /); // cart.printed, or cart.embroidered / cart.printedEmb (#159)
  assert.match(read('public/order.html'), /POD\.tMade\(label, null, item\)/);
  assert.match(read('public/js/proof-ui.js'), /POD\.tMade\('proof\.st\.' \+ status, null, proof\b/);
  assert.match(read('public/js/proof-page.js'), /statusText\(d\.status, d\.proof\)/);
});

test('emails: an order with a made piece says «هتتعمل» (passive), a made piece\'s proof says «التنفيذ»; the guarantee is neutral', () => {
  const src = read('src/notify.js');
  assert.match(src, /thanksBodyMade: 'شكرًا لطلبك! استلمنا طلبك، وكل قطعة فيه هتتعمل مخصوص ليك/); // (Management, 5 Dec: passive)
  assert.match(src, /madeOrder\(order\) \? t\.thanksBodyMade : t\.thanksBody/);
  assert.match(src, /قبل التنفيذ/);
  assert.match(src, /guarHow: \(n, wa, mail\) => `لو القطعة مش زي التصميم/);
  assert.doesNotMatch(src.match(/guarHow: \(n, wa, mail\) => `If[^`]+`/)[0], /reprint|the print/);
});

// QA #4 re-test (29 Nov): an order with a CNC piece still said "Printed", "Printing starts soon" and "every piece was
// printed"; the editor's name-list button said "Print a different name". Each has its made wording now, and the order
// page and invoice ask for it per order.
test('order tracking, the invoice and the name-list button have made wording', () => {
  const fs = require('fs');
  const read = (f) => fs.readFileSync(require('path').join(__dirname, '..', f), 'utf8');
  const all = ['public/js/i18n.js', 'public/js/i18n-aftercare.js', 'public/js/i18n-invoice.js'].map(read).join('\n');
  for (const k of ['track.printed', 'track.placed.hint', 'invoice.thanks', 'merge.toolTitle']) {
    const m = all.match(new RegExp(`'${k.replace(/\./g, '\\.')}\\.make': \\[(.+)\\],`));
    assert.ok(m, `${k}.make`);
    assert.ok(!/print|طباع|اتطبع|اطبع/i.test(m[1]), `${k}.make says no "print": ${m[1]}`);
  }
  assert.match(read('public/order.html'), /POD\.tMade\('track\.' \+ step \+ '\.hint', \{\}, madeOrder\(o\)\)/);
  assert.match(read('public/js/invoice.js'), /POD\.tMade\('invoice\.thanks'/);
});
