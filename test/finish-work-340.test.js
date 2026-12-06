'use strict';

// #340 F3 (the dashboard's build file, part a, Management's approval of 6 Dec 2026): the order of work of an item with finishes,
// its files' names `<order>-<product>-<side>_<nn>_<PASS>` and the printer's message block, for the build file's items A and B.
const test = require('node:test');
const assert = require('node:assert');
const W = require('../src/finish-work');

const fin = (pass, on = 'front') => ({ id: `fin-${pass}-${on}`, on, pass, process: 'finish' });
const A = { productId: 'letterhead', sides: [{ id: 'front' }, ...['spotuv', 'raisedgloss', 'raisedfoil-gold', 'raisedfoil-silver', 'hotfoil-holo'].map((p) => fin(p))] };
const B = { productId: 'folders', color: { id: 'blackcard' }, sides: [{ id: 'front', ink: false }, fin('hotfoil-white'), fin('raisedgloss'), fin('hotfoil-gold')] };
const ad = (v) => String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

test('the order of work: printing, lamination, the passes in their fixed order, cutting; none without finishes', () => {
  assert.deepStrictEqual(W.workOf(A).steps.map((s) => s.pass || s.kind), ['print', 'spotuv', 'raisedgloss', 'raisedfoil-gold', 'raisedfoil-silver', 'hotfoil-holo', 'cut']);
  // The black folder: no printing, the matte lamination its raised gloss needs, the passes sorted (white last), cutting and folding.
  const b = W.workOf(B);
  assert.strictEqual(b.black, true);
  assert.deepStrictEqual(b.steps.map((s) => s.pass || s.kind), ['lam', 'raisedgloss', 'hotfoil-gold', 'hotfoil-white', 'cut']);
  assert.strictEqual(b.steps[4].fold, true);
  assert.strictEqual(W.workOf({ productId: 'letterhead', sides: [{ id: 'front' }] }), null);
});

test('the file names: the pass\'s two-digit place in the order of work, in capitals; a folder\'s front is its outside', () => {
  assert.strictEqual(W.fileBase('1047', A, fin('raisedfoil-gold')), '1047-letterhead-front_04_RAISEDFOIL-GOLD');
  assert.strictEqual(W.fileBase('1047', A, fin('spotuv')), '1047-letterhead-front_02_SPOTUV');
  assert.strictEqual(W.fileBase('1048', B, fin('hotfoil-white')), '1048-folders-outside_04_HOTFOIL-WHITE');
  assert.strictEqual(W.fileBase('1048', B, fin('raisedgloss')), '1048-folders-outside_02_RAISEDGLOSS');
});

test('the message block, item A in Arabic (a left-to-right mark before each file ending) and English', () => {
  assert.deepStrictEqual(W.messageLines(A, 'ar', { digits: ad }), [
    'ترتيب الشغل:', '١. الطباعة',
    '٢. لمعة مسطّحة (سبوت يو في): الملف اللي آخره ‎_02_SPOTUV',
    '٣. لمعة بارزة 3D (سبوت يو في بارز): الملف اللي آخره ‎_03_RAISEDGLOSS',
    '٤. فويل بارز ذهبي (فويل 3D): الملف اللي آخره ‎_04_RAISEDFOIL-GOLD',
    '٥. فويل بارز فضي (فويل 3D): الملف اللي آخره ‎_05_RAISEDFOIL-SILVER',
    '٦. بصمة فويل هولوجرام (هوت فويل): الملف اللي آخره ‎_06_HOTFOIL-HOLO',
    '٧. القص',
    'ملفات التشطيب: كل ملف صفحة واحدة، أسود K100، بنفس مقاس ومكان صفحة الطباعة. الأسود = مكان التشطيب.',
    'من غير تشطيب في آخر ٣ مم من الحواف.',
    'الفويل من عندكم: بارز ذهبي، بارز فضي، بصمة هولوجرام.',
  ]);
  const en = W.messageLines(A, 'en');
  assert.strictEqual(en[0], 'Order of work:');
  assert.strictEqual(en[4], '4. Raised foil, gold (3D foil): the file ending _04_RAISEDFOIL-GOLD');
  assert.strictEqual(en[en.length - 1], 'The foil is yours: raised gold, raised silver, hot holographic.');
});

test('the message block, item B (black folder): the paper, whose card, lamination first, cutting and folding, the fold band', () => {
  assert.deepStrictEqual(W.messageLines(B, 'ar', { digits: ad, card: 'ours', cards: 1000 }), [
    'الورق: كارت أسود حقيقي (مش أسود مطبوع على أبيض). من غير طباعة ومن غير حبر.',
    'الكارت الأسود: من عندنا، ١٬٠٠٠ كارت رايحين مع الشغلانة.',
    'ترتيب الشغل:', '١. السلوفان المط',
    '٢. لمعة بارزة 3D (سبوت يو في بارز): الملف اللي آخره ‎_02_RAISEDGLOSS',
    '٣. بصمة فويل ذهبي (هوت فويل): الملف اللي آخره ‎_03_HOTFOIL-GOLD',
    '٤. بصمة فويل أبيض (هوت فويل): الملف اللي آخره ‎_04_HOTFOIL-WHITE',
    '٥. التقطيع والتطبيق: ملف «القطعة كلها مفرودة»',
    'ملفات التشطيب: كل ملف صفحة واحدة، أسود K100، بمقاس القطعة مفرودة. الأسود = مكان التشطيب.',
    'من غير تشطيب في آخر ٣ مم من الحواف، ولا على الطيّة.',
    'الفويل من عندكم: بصمة ذهبي، بصمة أبيض.',
  ]);
  const en = W.messageLines(B, 'en', { card: 'theirs' });
  assert.strictEqual(en[1], 'The black card: yours.');
  assert.strictEqual(en[2], 'Order of work:');
  assert.strictEqual(en[3], '1. Matte lamination');
  assert.strictEqual(en[7], '5. Cutting and folding: the file “The whole piece, flat”');
});
