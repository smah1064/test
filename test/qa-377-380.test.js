'use strict';

// QA batch of 6 Dec (morning): #379 the send form's channel chip kept the item's key; #380 a one-copy size is no pack;
// #369 re-test the card's «＋ ضيف مرحلة» and the plain refusal; #362 re-test none added; #378 the order number on one
// line and Arabic names kept in order. (#377: test/remake-337-plan.test.js.)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const dispatch = require('../src/dispatch');
const i18n = require('../src/i18n');
const { PRODUCTS } = require('../src/products');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('#379: the channel chips keep the item\'s key in data-send-channel and the channel in the value', () => {
  const js = read('public/js/admin.js');
  assert.match(js, /const ch = \(c, ok\) => `<label class="chip-radio [^`]*name="send-ch-\$\{key\}" value="\$\{c\}" data-send-channel="\$\{key\}" \$\{st\.channel === c \? 'checked'/);
  assert.match(js, /else if \(el\.dataset\.sendChannel\) st\.channel = el\.value;/);
});

test('#380: a size of one copy is counted in copies, on the board and in the message', () => {
  for (const p of PRODUCTS) {
    for (const z of p.sizes.filter((s) => s.pack && s.copies === 1)) {
      const pc = dispatch.packCount({ productId: p.id, size: { id: z.id }, copies: 2 });
      assert.ok(pc && !/pack|باكو/.test(pc.en + pc.ar), `${p.id} ${z.id}: ${JSON.stringify(pc)}`);
    }
  }
  const cards = PRODUCTS.find((p) => p.sizes.some((z) => z.pack && z.copies === 100));
  const z = cards.sizes.find((s) => s.pack && s.copies === 100);
  assert.match(dispatch.packCount({ productId: cards.id, size: { id: z.id }, copies: 3 }).en, /3 packs/);
});

test('#369: the card\'s «＋ ضيف مرحلة» uses the item\'s own methods; a method that doesn\'t fit is said plainly', () => {
  const js = read('public/js/admin.js');
  assert.doesNotMatch(js, /process: st\.steps\.some\(\(x\) => x\.process === 'embroidery'\) \? 'dtf' : 'embroidery'/);
  // (#340 F3 b2: through newStep(), which keeps this for an item without finishes.)
  assert.match(js, /if \(mode === 'step'\) st\.steps\.push\(newStep\(\)\)/);
  assert.match(js, /const newStep = \(\) => \(item\.finishJob \? \{ process: 'finish', sides: \[\] \} : \{ process: nextStepProcess\(item, st\.steps\)/);
  assert.match(i18n.format('planStepMethod', {}, 'ar'), /مينفعش مع المنتج ده/);
});

test('#362: none added says so; #378: the order number keeps on one line, names isolated', () => {
  assert.match(read('public/js/i18n-photos.js'), /'photos\.tipHeicLaterNone'/);
  assert.match(read('public/js/photos.js'), /state\.photos\.length \? t\('photos\.tipHeicLater'[\s\S]*?t\('photos\.tipHeicLaterNone'/);
  assert.match(read('public/js/admin-problems.js'), /n: String\(n\)\.replace\(\/-\/g, '\\u2011'\)/);
  assert.match(read('public/js/ask-pieces.js'), /`\\u2068\$\{r\.name/);
});

test('#381: on the order page each size keeps its «،» with it; #377 note: the hand-over counts a photo remake\'s prints only', () => {
  global.window = { POD: { lang: 'ar', t: (k) => k, tr: (v) => (v && typeof v === 'object' ? v.ar || v.en : v), num: (n) => String(n), esc: (s) => String(s) } };
  delete require.cache[require.resolve('../public/js/i18n-aftercare.js')];
  require('../public/js/i18n-aftercare.js');
  const A = global.window.PODAftercare || Object.values(global.window).find((v) => v && typeof v.qtyHtml === 'function');
  const html = A.qtyHtml({ productId: 'tshirt', quantities: [{ size: { id: 'S', label: 'S' }, color: { id: 'black', name: 'أسود', hex: '#000000' }, qty: 2 }, { size: { id: 'M', label: 'M' }, color: { id: 'black', name: 'أسود', hex: '#000000' }, qty: 3 }] });
  assert.match(html, /<span class="qty-nb"><span class="qty-size"[^]*?<\/span><span class="qty-sep">،<\/span><\/span> <span class="qty-size"/);
  assert.match(read('public/css/aftercare.css'), /\.qty-nb \{ white-space: nowrap; \}/);
  assert.match(read('src/app.js'), /it\.redo\.src === 'customer' && Array\.isArray\(it\.redo\.prints\) && it\.redo\.prints\.length \? cutForRedo\(it, it\.redo\)\.quantities/);
  delete global.window;
});
