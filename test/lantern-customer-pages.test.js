'use strict';

// QA #99, the lanterns on the customer pages (engraved wooden lanterns with a name plaque):
//  L-2   the finish picked on the product page goes to the editor with "Edit this design"; the description names no finish;
//  L-4a  the cart and the proof say "made" for an engraved piece, per item, in the editor's words («التنفيذ»);
//  L-4b  the ready-design page hides "3D and more views" where the product has no 3D;
//  L-4f  "← All products" has a 44 px hit area on phones.
// (In the browser: test/e2e/lantern-customer-pages.e2e.js.)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { PRODUCTS } = require('../src/products');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
/** The site's texts as a page that loads these files has them (later files win, as in the browser). */
function strings(...files) {
  const window = { POD_STRINGS: {} };
  for (const f of files) vm.runInNewContext(read(f), { window });
  return window.POD_STRINGS;
}
const LANTERNS = ['familyfanous', 'arabesquelantern', 'mashrabiyalantern', 'mihrablantern'];

test('L-2: a lantern\'s description names none of its finishes', () => {
  for (const id of LANTERNS) {
    const p = PRODUCTS.find((x) => x.id === id);
    assert.ok(p && p.colors.length, id);
    // (The finish names without their shared "with warm LED light"; the two plain ones come in wood only and say "wooden".)
    for (const c of p.colors.filter((x) => x.id !== 'wood')) {
      const en = c.name.en.replace(/ with warm LED light$/, '').toLowerCase();
      const ar = c.name.ar.replace(/ بإضاءة LED دافية$/, '');
      assert.ok(en.length > 3 && ar.length > 3, `${id}: ${c.id} has a name`);
      assert.ok(!p.description.en.toLowerCase().includes(en), `${id}: the English description names "${en}"`);
      assert.ok(!p.description.ar.includes(ar), `${id}: the Arabic description names «${ar}»`);
    }
    assert.doesNotMatch(p.description.ar, /المتجر|محل|عند الاستلام/, id);
  }
  for (const id of ['mashrabiyalantern', 'mihrablantern']) {
    const p = PRODUCTS.find((x) => x.id === id);
    assert.ok(p.colors.length > 1, `${id} has finishes to pick`);
    assert.match(p.description.en, /painted in the finish you choose/);
    assert.match(p.description.ar, /مدهون بالتشطيب اللي تختاره/);
  }
});

test('L-2: "Edit this design" carries the picked finish (and says it was picked); nothing picked, the design\'s own', () => {
  const src = read('public/js/product.js');
  assert.match(src, /const c = picked \? color : product\.colors\.find\(\(x\) => x\.id === d\.color && colorOk\(x\)\) \|\| color;/);
  assert.match(src, /const pickQ = \(\) => \(picked \? '&pick=1' : ''\);/);
  assert.match(src, /edit\.href = `\/editor\?library=\$\{encodeURIComponent\(d\.id\)\}&\$\{q\(c\)\}\$\{pickQ\(\)\}`;/);
  // The ready designs' own cards too (they already carried the picked finish).
  assert.strictEqual(src.split('&${q(colorFor(d))}${pickQ()}">').length - 1, 2);
  // The editor reads both (not changed here: it already takes the link's colour and &pick=1 over a draft's).
  const editor = read('public/js/editor.js');
  assert.match(editor, /params\.get\('pick'\) !== '1'/);
  assert.match(editor, /canPick\(st\.product\.colors\.find\(\(c\) => c\.id === params\.get\('color'\)\)\)\) st\.colorId = params\.get\('color'\);/);
});

test('L-4a: every made wording of the proof texts has its printed twin, both languages, and never says print', () => {
  const S = strings('public/js/i18n-proof.js');
  const made = Object.keys(S).filter((k) => /\.make$/.test(k));
  assert.ok(made.length >= 25, `${made.length} made texts`);
  for (const k of made) {
    const base = k.replace(/\.make$/, '');
    assert.ok(S[base], `${k} has its printed twin`);
    assert.ok(S[k][0] && S[k][1], k);
    assert.doesNotMatch(S[k][0], /\bprint|\bink\b/i, `${k} (English)`);
    assert.doesNotMatch(S[k][1], /طبع|طباع|حبر/, `${k} (Arabic)`);
    assert.doesNotMatch(S[k][1], /محل|المتجر/, k);
    assert.doesNotMatch(S[k][1], /[٠-٩0-9] ?·|· ?[٠-٩0-9]/, `${k}: no "·" next to a digit in Arabic`);
    const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
    assert.strictEqual(ph(S[k][0]), ph(S[base][0]), `${k}: same {…} as ${base}`);
    assert.strictEqual(ph(S[k][1]), ph(S[base][1]), `${k}: same {…} as ${base} (Arabic)`);
  }
  // The editor's words for a lantern.
  const all = strings('public/js/i18n.js', 'public/js/i18n-proof.js');
  assert.strictEqual(all['proof.st.pass.make'][1], all['check.ok.make'][1]);
  assert.strictEqual(all['proof.st.pass.make'][1], 'جاهز للتنفيذ');
  assert.deepStrictEqual([...all['proof.sides.make']], ['What will be made', 'اللي هيتنفذ']);
  assert.deepStrictEqual([...all['proof.printFile.make']], ['Production file', 'ملف التنفيذ']);
  assert.match(all['busy.preparing.make'][1], /ملفات التنفيذ/);
  assert.deepStrictEqual([...all['proof.method.make']], ['How it is made', 'طريقة التنفيذ']);
  assert.match(all['proof.printColoursNote.make'][1], new RegExp(`«${all['pv.proof.make'][1]}»`), 'the view\'s name as the editor shows it');
  assert.match(all['proof.printColoursNote.make'][0], new RegExp(`“${all['pv.proof.make'][0]}”`));
  assert.deepStrictEqual([...all['cart.proofLine.check.make']], ['Our team checks it before making it', 'فريقنا هيراجعه قبل التنفيذ']);
  assert.deepStrictEqual([...all['proofPage.approve.make']], ['Approve for making', 'موافق، نفّذوه']);
  // Printed products keep theirs.
  assert.deepStrictEqual([...all['proof.sides']], ['What will be printed', 'اللي هيتطبع']);
  assert.strictEqual(all['proof.st.pass'][1], 'جاهز للطباعة');
  assert.strictEqual(all['proofPage.approve'][1], 'موافق، اطبعوه');
});

/** proof-ui.js run on its own, with the site's texts and common.js's own rule for choosing them. */
function proofUi(lang) {
  const STRINGS = strings('public/js/i18n.js', 'public/js/i18n-proof.js');
  const common = read('public/js/common.js');
  const pairFor = vm.runInNewContext(`const STRINGS = S; let prepayOnly = false;\n${common.match(/ {2}function pairFor\(key, made\) \{[\s\S]*?\n {2}\}\n/)[0]}\npairFor`, { S: STRINGS });
  const MADE = JSON.parse(common.match(/const MADE_PROCESSES = (\[[^\]]+\]);/)[1].replace(/'/g, '"'));
  const isMade = (x) => MADE.includes(typeof x === 'string' ? x : (x && x.process) || '');
  const fill = (s, params) => s.replace(/\{(\w+)\}/g, (m, k) => (params && k in params ? params[k] : m));
  const say = (pair, key, params) => (pair ? fill(pair[lang === 'ar' ? 1 : 0], params) : key);
  const POD = {
    lang,
    esc: (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
    t: (key, params) => say(pairFor(key, false), key, params),
    tMade: (key, params, made) => say(pairFor(key, typeof made === 'boolean' ? made : isMade(made)), key, params),
    isMade,
    tr: (v) => (v && typeof v === 'object' ? v[lang] || v.en || '' : v == null ? '' : String(v)),
    num: (n) => String(n),
  };
  const window = {};
  vm.runInNewContext(read('public/js/proof-ui.js'), { window, POD, document: { addEventListener() {} } });
  return window.PODProof;
}
const proofOf = (process, extra = {}) => ({
  designId: 'd1', version: 2, product: { id: 'x', name: { en: 'Thing', ar: 'حاجة' } }, color: { name: { en: 'Navy', ar: 'كحلي' }, hex: '#1b2a4a' }, size: { label: { en: 'One size', ar: 'مقاس واحد' } },
  method: 'print', process, copies: 1, quantities: null,
  sides: [{ id: 'front', name: { en: 'Nameplate', ar: 'لوحة الاسم' }, widthIn: 1.7, heightIn: 1.2, bleedIn: 0, safeIn: 0, artworkUrl: '/a.png', previewUrl: '/p.png' }],
  preflight: { status: 'pass', checks: [] }, review: { needed: false, reasons: [] }, ...extra,
});
const textOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('L-4a: one proof of an engraved piece says "made" everywhere; a printed one next to it keeps "printed"', () => {
  for (const lang of ['ar', 'en']) {
    const ui = proofUi(lang);
    const ar = lang === 'ar';
    for (const process of ['engrave', 'lasercut', 'cnc']) {
      const html = ui.html(proofOf(process));
      const text = textOf(html);
      assert.match(text, ar ? /جاهز للتنفيذ/ : /Ready to make/, process);
      assert.match(text, ar ? /اللي هيتنفذ/ : /What will be made/);
      assert.match(text, ar ? /ملف التنفيذ/ : /Production file/);
      assert.match(text, ar ? /طريقة التنفيذ/ : /How it is made/);
      assert.match(html, ar ? /alt="ملف تنفيذ لوحة الاسم، بالظبط زي ما هيتنفذ"/ : /alt="Production file for Nameplate, exactly as it will be made"/);
      assert.doesNotMatch(html, /طبع|طباع|حبر|\bprint|\bink\b/i, `${process}: nothing says printing`);
    }
    const printed = textOf(ui.html(proofOf('sublimation')));
    assert.match(printed, ar ? /جاهز للطباعة/ : /Ready to print/);
    assert.match(printed, ar ? /اللي هيتطبع/ : /What will be printed/);
    assert.match(printed, ar ? /ملف الطباعة/ : /Print file/);
    assert.match(printed, ar ? /طريقة الطباعة/ : /Printing/);

    // The checks' own sentences and the review note, per proof too.
    const flagged = (process) => textOf(ui.html(proofOf(process, {
      preflight: { status: 'warn', checks: [{ id: 'outsideSafe', level: 'warn', side: 'front', params: { name: 'سارة' } }, { id: 'tinyText', level: 'warn', params: { name: 'x', pt: 4 } }, { id: 'empty', level: 'info' }] },
      review: { needed: true, reasons: ['accepted'] },
    })));
    const made = flagged('engrave');
    assert.match(made, ar ? /ممكن يتنفذ، بس/ : /It can still be made/);
    assert.match(made, ar ? /حافة منطقة التصميم/ : /edge of the design area/);
    assert.match(made, ar ? /يتقري على القطعة/ : /read on the finished piece/);
    assert.match(made, ar ? /مفيش حاجة هتتنفذ هنا/ : /nothing to make here/);
    assert.match(made, ar ? /قبل التنفيذ/ : /before making it/);
    assert.match(made, ar ? /تنبيه في فحص التصميم/ : /design-check warning/);
    assert.doesNotMatch(made, /طبع|طباع|\bprint/i);
    const inked = flagged('dtg');
    assert.match(inked, ar ? /حافة مساحة الطباعة/ : /edge of the print area/);
    assert.match(inked, ar ? /قبل الطباعة/ : /before printing/);

    // The note next to the approval: made pieces only, or with a printed item.
    assert.match(textOf(ui.screenNote({ made: true })), ar ? /الخشب والأكريليك والمعدن.*«الألوان النهائية»/ : /wood, acrylic and metal.*“Final colours”/);
    assert.doesNotMatch(textOf(ui.screenNote({ made: true })), /طبع|طباع|حبر|\bprint|\bink\b/i);
    assert.match(textOf(ui.screenNote()), ar ? /الطابعة بتستخدم حبر.*«ألوان الطباعة»/ : /printers use ink.*“Print colours”/);
    assert.doesNotMatch(textOf(ui.screenNote({ printColours: false })), /Print colours|ألوان الطباعة/);
  }
});

test('L-4a: the cart and the proof page ask per item, with the proof\'s own process', () => {
  const cart = read('public/cart.html');
  assert.match(cart, /POD\.tMade\('proof\.st\.pass', null, made\)/);
  assert.match(cart, /POD\.tMade\('cart\.proofLine\.check', null, made\)/);
  assert.match(cart, /POD\.tMade\('proof\.sample', null, POD\.isMade\(proof\)\)/); // (#340: the whole proof, so a black folder is made too)
  assert.match(cart, /made: prints\.every\(\(it\) => POD\.isMade\(proofOf\(it\.designId\)\)\)/);
  assert.doesNotMatch(cart, /t\((isReady\(id\) \? 'proof\.readyDesign' : )?'proof\.st\.pass'\)/, 'never the printed words for every item');
  const page = read('public/js/proof-page.js');
  assert.match(page, /const tm = \(key, params\) => POD\.tMade\(key, params, \(st\.data && st\.data\.proof\) \|\| ''\);/);
  for (const k of ['proofPage.intro', 'proofPage.approve', 'proofPage.doneApprove']) assert.ok(!page.includes(`t('${k}')`) && page.includes(`'${k}'`), `${k} through tm`);
  assert.match(page, /made: POD\.isMade\(d\.proof\)/);
  const ui = read('public/js/proof-ui.js');
  for (const k of ['proof.sides', 'proof.printFile', 'proof.artAlt', 'proof.checker', 'proof.method', 'proof.review']) assert.ok(!ui.includes(`t('${k}'`) || ui.includes(`tm(proof, '${k}'`), k);
  for (const k of ['proof.sides', 'proof.printFile', 'proof.artAlt', 'proof.checker', 'proof.method', 'proof.review']) assert.ok(ui.includes(`tm(proof, '${k}'`), `${k} per proof`);
});

test('L-4b: the ready-design page shows "3D and more views" only where the product has a 3D view', () => {
  assert.match(read('public/js/design.js'), /\$\('dp-preview'\)\.hidden = Boolean\(product\.model && product\.model\.no3d\);/);
  // The same field the preview window hides its 3D tab by, and every lantern has it.
  assert.match(read('public/js/preview.js'), /\[data-pv-tab="3d"\]'\)\.forEach\(\(b\) => \{ b\.hidden = Boolean\(data\.product\.model && data\.product\.model\.no3d\); \}\);/);
  const { getProduct } = require('../src/products');
  for (const id of LANTERNS) assert.strictEqual(getProduct(id).model.no3d, true, id);
  assert.ok(!(getProduct('tshirt').model && getProduct('tshirt').model.no3d), 'a T-shirt has its 3D view');
});

test('L-4f: "← All products" has an invisible 44 px area on phones and small tablets only', () => {
  assert.match(read('public/product.html'), /<a class="muted small pp-back" href="\/#products" data-i18n="pp\.back"><\/a>/);
  const css = read('public/css/styles.css');
  const at = css.indexOf('/* The product page\'s "← All products" link (QA #99, L-4f');
  assert.ok(at > 0);
  const block = css.slice(at, css.indexOf('}\n}\n', at) + 4);
  assert.match(block, /@media \(max-width: 820px\) \{\n {2}\.pp-info > \.pp-back \{ position: relative; \}\n {2}\.pp-info > \.pp-back::before \{\n {4}content: ""; position: absolute;\n {4}inset-block: calc\(50% - 22px\); inset-inline: min\(0px, calc\(50% - 22px\)\);\n {2}\}\n\}\n$/);
  // (The link's own box is not resized: no padding, height or display here.)
  assert.doesNotMatch(block.slice(block.indexOf('@media')), /padding|height|display|margin|font/);
  assert.strictEqual(css.split('.pp-back').length - 1, 2, 'no other rule for the link');
});
