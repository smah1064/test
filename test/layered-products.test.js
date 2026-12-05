'use strict';
// Multi-layer wall art, step 2: the materials, the option helpers and the test products (src/products.js,
// test/fixtures/layered-product.js). The fixture products are never sold; install() puts them into PRODUCTS.
const test = require('node:test');
const assert = require('node:assert');
const P = require('../src/products');
const L = require('../public/js/layers.js');

const { PRODUCTS, LAYER_MATERIALS, layerOptions, frameOption, cleanOptions, optionsPrice, priceFor, getProduct } = P;
const LENGTH_BEFORE_FIXTURE = PRODUCTS.length;
const fx = require('./fixtures/layered-product');

const IDS = ['white', 'black', 'navy', 'sky', 'teal', 'sage', 'forest', 'mustard', 'terracotta', 'blush', 'sand', 'grey', 'burgundy',
  'natural', 'oak', 'walnut', 'acrylic-black', 'acrylic-white', 'gold', 'silver', 'rosegold'];
const MIRROR = ['gold', 'silver', 'rosegold'];
const FULL = { l2: 'navy', l3: 'sand', l4: 'teal', l5: 'gold', frame: 'natural' };

test('LAYER_MATERIALS: the 21 materials, in order, each with names, a hex, a look and a thickness', () => {
  assert.deepStrictEqual(Object.keys(LAYER_MATERIALS), IDS);
  for (const [id, m] of Object.entries(LAYER_MATERIALS)) {
    assert.ok(m.name.en && m.name.ar, id);
    assert.match(m.hex, /^#[0-9a-f]{6}$/, id);
    assert.ok(['paint', 'wood', 'acrylic', 'mirror'].includes(m.look), id);
    assert.ok(m.thicknessMm > 0, id);
    assert.strictEqual(m.thicknessMm, MIRROR.includes(id) ? 2 : 3, id);
    assert.strictEqual(m.look === 'mirror', MIRROR.includes(id), id);
  }
});

test('layerOptions: one option per layer with the choices\' hex, look and thickness', () => {
  const [a, b] = layerOptions([['l2', 'Far layer', 'الطبقة البعيدة', ['navy', 'natural', 'acrylic-black']], ['l3', 'Mid', 'وسط', ['gold']]]);
  assert.strictEqual(a.id, 'l2');
  assert.strictEqual(a.layer, 'l2');
  assert.strictEqual(a.keepDefault, true);
  assert.deepStrictEqual(a.name, { en: 'Far layer', ar: 'الطبقة البعيدة' });
  assert.deepStrictEqual(a.choices.map((c) => c.id), ['navy', 'natural', 'acrylic-black']);
  assert.deepStrictEqual(a.choices[0], { id: 'navy', name: { en: 'Navy', ar: 'كحلي' }, price: 0, hex: '#1b2a4a', look: 'paint', thicknessMm: 3 });
  assert.deepStrictEqual(a.choices.map((c) => c.look), ['paint', 'wood', 'acrylic']);
  assert.strictEqual(b.id, 'l3');
  assert.deepStrictEqual(b.choices[0].thicknessMm, 2);
  assert.strictEqual(b.choices[0].look, 'mirror');
});

test('layerOptions: prices by look and by material id (the id wins), as a number or per size', () => {
  const [o] = layerOptions([['l2', 'A', 'أ', ['navy', 'gold', 'silver', 'natural'], {
    price: { mirror: { '40x60': 100, '60x90': 200 }, silver: 50, natural: { '40x60': 10, '60x90': 20 } },
  }]]);
  const price = (id) => o.choices.find((c) => c.id === id).price;
  assert.strictEqual(price('navy'), 0);
  assert.deepStrictEqual(price('gold'), { '40x60': 100, '60x90': 200 });
  assert.strictEqual(price('silver'), 50);
  assert.deepStrictEqual(price('natural'), { '40x60': 10, '60x90': 20 });
  const [plain] = layerOptions([['l2', 'A', 'أ', ['gold']]]);
  assert.strictEqual(plain.choices[0].price, 0);
});

test('layerOptions: unknown, empty and duplicate materials throw', () => {
  assert.throws(() => layerOptions([['l2', 'A', 'أ', ['navy', 'purple']]]), /unknown material purple/);
  assert.throws(() => layerOptions([['l2', 'A', 'أ', []]]), /no materials/);
  assert.throws(() => layerOptions([['l2', 'A', 'أ', ['navy', 'sky', 'navy']]]), /duplicate material navy/);
  // A price nobody can pay is a typo: mirror acrylic must never end up free because of one.
  assert.throws(() => layerOptions([['l2', 'A', 'أ', ['navy', 'gold'], { price: { miror: 100 } }]]), /price for miror/);
  assert.throws(() => layerOptions([['l2', 'A', 'أ', ['navy', 'gold'], { price: { goldd: 100 } }]]), /price for goldd/);
  // One price list may be shared by layers that do not all offer mirror acrylic.
  assert.doesNotThrow(() => layerOptions([['l2', 'A', 'أ', ['navy'], { price: { mirror: 100, gold: 120 } }]]));
});

test('layerOptions: two calls (and two options) share no objects', () => {
  const spec = () => [['l2', 'A', 'أ', ['gold', 'navy'], { price: { mirror: { '40x60': 100 } } }], ['l3', 'B', 'ب', ['gold', 'navy'], { price: { mirror: { '40x60': 100 } } }]];
  const [a1, a2] = layerOptions(spec());
  const [b1] = layerOptions(spec());
  for (const other of [a2, b1]) {
    assert.notStrictEqual(a1, other);
    assert.notStrictEqual(a1.name, other.name);
    assert.notStrictEqual(a1.choices, other.choices);
    a1.choices.forEach((c, i) => {
      assert.notStrictEqual(c, other.choices[i]);
      assert.notStrictEqual(c.name, other.choices[i].name);
    });
    assert.notStrictEqual(a1.choices[0].price, other.choices[0].price);
  }
  a1.choices[0].price['40x60'] = 999;
  a1.choices[0].name.en = 'changed';
  assert.strictEqual(b1.choices[0].price['40x60'], 100);
  assert.strictEqual(LAYER_MATERIALS.gold.name.en, 'Gold mirror acrylic');
});

test('frameOption: no frame first, then only the frames listed, always natural, black, white', () => {
  const f = frameOption({ white: 300, natural: { '40x60': 250, '60x90': 400 }, black: 300 });
  assert.strictEqual(f.id, 'frame');
  assert.strictEqual(f.keepDefault, true);
  assert.deepStrictEqual(f.name, { en: 'Frame', ar: 'الإطار' });
  assert.deepStrictEqual(f.choices.map((c) => c.id), ['none', 'natural', 'black', 'white']);
  assert.deepStrictEqual(f.choices[0], { id: 'none', name: { en: 'No frame', ar: 'من غير إطار' }, price: 0 });
  assert.deepStrictEqual(f.choices[1], { id: 'natural', name: { en: 'Natural wood frame', ar: 'إطار خشب طبيعي' }, price: { '40x60': 250, '60x90': 400 }, hex: '#d8b183', look: 'wood' });
  assert.deepStrictEqual([f.choices[2].hex, f.choices[2].look, f.choices[2].name.en], ['#232326', 'paint', 'Black frame']);
  assert.deepStrictEqual([f.choices[3].hex, f.choices[3].look, f.choices[3].name.ar], ['#f2eee7', 'paint', 'إطار أبيض']);
  assert.deepStrictEqual(frameOption({ black: 100 }).choices.map((c) => c.id), ['none', 'black']);
  assert.deepStrictEqual(frameOption({}).choices.map((c) => c.id), ['none']);
  assert.throws(() => frameOption({ natural: 1, gold: 2 }), /unknown frame gold/);
  const prices = { '40x60': 1 };
  assert.notStrictEqual(frameOption({ natural: prices }).choices[1].price, prices);
});

test('the fixture products are complete and pass POD_LAYERS.validate', () => {
  for (const p of [fx.layeredProduct(), fx.setProduct()]) {
    assert.deepStrictEqual(L.validate(p), [], p.id);
    assert.strictEqual(p.process, 'cnc');
    assert.deepStrictEqual(p.methods, ['cnc']);
    assert.strictEqual(p.model.type, 'layered');
    assert.strictEqual(p.mix.colors, false);
    for (const s of p.sides) assert.deepStrictEqual([s.safeIn, s.bleedIn], [0.4, 0]);
  }
  assert.notStrictEqual(fx.layeredProduct(), fx.layeredProduct());
  assert.notStrictEqual(fx.layeredProduct().options, fx.layeredProduct().options);
});

test('every real product with laser.layers validates (covers the real products from step 11)', () => {
  for (const p of PRODUCTS.filter((x) => x.laser && x.laser.layers)) {
    if (p.id === 'mltest' || p.id === 'mlset') continue; // the fixtures, if installed
    assert.deepStrictEqual(L.validate(p), [], p.id);
  }
});

test('the fixture adds nothing to PRODUCTS until install(); install and uninstall are idempotent', () => {
  assert.strictEqual(PRODUCTS.length, LENGTH_BEFORE_FIXTURE);
  assert.strictEqual(getProduct('mltest'), null);
  const ids = PRODUCTS.map((p) => p.id);
  try {
    const a = fx.install();
    const b = fx.install();
    assert.strictEqual(PRODUCTS.length, LENGTH_BEFORE_FIXTURE + 2);
    assert.strictEqual(a.scene, b.scene);
    assert.strictEqual(getProduct('mltest'), a.scene);
    assert.strictEqual(getProduct('mlset'), a.set);
    fx.uninstall();
    fx.uninstall();
    assert.strictEqual(PRODUCTS.length, LENGTH_BEFORE_FIXTURE);
    assert.deepStrictEqual(PRODUCTS.map((p) => p.id), ids);
    assert.strictEqual(getProduct('mltest'), null);
  } finally {
    fx.uninstall();
  }
});

test('cleanOptions: a full selection of mltest keeps every option, first choices too; an unknown choice is refused', () => {
  const p = fx.layeredProduct();
  const r = cleanOptions(p, { ...FULL, l2: 'navy', frame: 'none' });
  assert.ok(!r.error);
  assert.deepStrictEqual(Object.keys(r.options), ['l2', 'l3', 'l4', 'l5', 'frame']);
  assert.strictEqual(r.options.l2.id, 'navy'); // the first choice of l2, kept because of keepDefault
  assert.strictEqual(r.options.frame.id, 'none');
  assert.deepStrictEqual(r.options.l5.name, { en: 'Gold mirror acrylic', ar: 'أكريليك مراية دهبي' });
  assert.deepStrictEqual(r.options.l5.optionName, { en: 'Front layer and name', ar: 'الطبقة الأمامية والاسم' });
  const full = cleanOptions(p, FULL);
  assert.deepStrictEqual(Object.keys(full.options), ['l2', 'l3', 'l4', 'l5', 'frame']);
  assert.deepStrictEqual(cleanOptions(p, { l2: 'purple' }), { error: true });
  assert.deepStrictEqual(cleanOptions(p, { frame: 'gold' }), { error: true });
  assert.deepStrictEqual(cleanOptions(p, { l2: 'gold' }), { error: true }); // not on that layer's list
});

test('optionsPrice: the frame and mirror acrylic add per size; none and plain colours add 0', () => {
  const p = fx.layeredProduct();
  const price = (sel, size) => optionsPrice(p, cleanOptions(p, sel).options, size);
  assert.strictEqual(price({ frame: 'natural' }, '40x60'), 250);
  assert.strictEqual(price({ frame: 'natural' }, '60x90'), 400);
  assert.strictEqual(price({ frame: 'black' }, '40x60'), 250);
  assert.strictEqual(price({ frame: 'white' }, '60x90'), 400);
  assert.strictEqual(price({ frame: 'none' }, '60x90'), 0);
  assert.strictEqual(price({ l5: 'gold' }, '40x60'), 100);
  assert.strictEqual(price({ l5: 'gold' }, '60x90'), 200);
  assert.strictEqual(price({ l5: 'gold', frame: 'natural' }, '60x90'), 600);
  assert.strictEqual(price({ l2: 'navy', l3: 'sand', l4: 'teal', l5: 'walnut', frame: 'none' }, '60x90'), 0);
  const s = fx.setProduct();
  const sprice = (sel, size) => optionsPrice(s, cleanOptions(s, sel).options, size);
  assert.strictEqual(sprice({ frame: 'natural' }, '30x60'), 450);
  assert.strictEqual(sprice({ frame: 'black' }, '40x80'), 650);
  assert.strictEqual(sprice({ frame: 'none', l2: 'white' }, '40x80'), 0);
});

test('the owner\'s worked examples add up (base + size, extra layers, frame, mirror acrylic)', () => {
  const p = fx.layeredProduct();
  const used = (...ids) => L.usedLayerIds(p, ids.map((layer) => ({ type: 'path', layer })));
  // 60 x 90, four cut layers, natural frame, gold mirror on the front layer: 2400 + 250 + (400 + 200).
  const ids4 = used('l2', 'l3', 'l4', 'l5');
  assert.deepStrictEqual(ids4, ['l1', 'l2', 'l3', 'l4', 'l5']);
  const o = cleanOptions(p, { l2: 'navy', l3: 'sand', l4: 'teal', l5: 'gold', frame: 'natural' }).options;
  assert.strictEqual(priceFor(p, '60x90', 1), 2400);
  assert.strictEqual(L.extraPrice(p, '60x90', ids4), 250);
  assert.strictEqual(optionsPrice(p, o, '60x90'), 600);
  assert.strictEqual(priceFor(p, '60x90', 1) + L.extraPrice(p, '60x90', ids4) + optionsPrice(p, o, '60x90'), 3250);
  // 40 x 60, three cut layers, no frame, plain colours: 1400.
  const ids3 = used('l2', 'l3', 'l5');
  const plain = cleanOptions(p, { l2: 'navy', l3: 'sand', l5: 'walnut', frame: 'none' }).options;
  assert.strictEqual(priceFor(p, '40x60', 1) + L.extraPrice(p, '40x60', ids3) + optionsPrice(p, plain, '40x60'), 1400);
  // One more layer at 40 x 60 costs 150.
  assert.strictEqual(L.extraPrice(p, '40x60', ids4), 150);
});

test('POD_LAYERS.stack on mltest: back board 3 / 5 mm by size, mirror 2 mm, heights rise with the levels', () => {
  const p = fx.layeredProduct();
  const at = (size, options) => L.stack(p, { colorId: 'white', sizeId: size, options });
  const small = at('40x60', { l5: 'natural' });
  const big = at('60x90', { l5: 'natural' });
  assert.deepStrictEqual(small.map((l) => l.id), ['l1', 'l2', 'l3', 'l4', 'l5']);
  assert.strictEqual(small[0].thicknessMm, 3);
  assert.strictEqual(big[0].thicknessMm, 5);
  assert.strictEqual(small[4].thicknessMm, 3);
  const gold = at('40x60', { l5: 'gold' });
  assert.strictEqual(gold[4].thicknessMm, 2);
  assert.strictEqual(gold[4].material.look, 'mirror');
  assert.deepStrictEqual(gold.map((l) => l.zMm), [0, 3, 6, 9, 12]);
  assert.deepStrictEqual(at('60x90', { l5: 'gold' }).map((l) => l.zMm), [0, 5, 8, 11, 14]);
  for (let i = 1; i < big.length; i++) assert.ok(big[i].zMm > big[i - 1].zMm);
});

test('POD_LAYERS.panelsOf(mlset) gives three equal panels side by side with gaps', () => {
  const panels = L.panelsOf(fx.setProduct());
  assert.strictEqual(panels.length, 3);
  assert.deepStrictEqual(panels.map((q) => q.w), [0.3, 0.3, 0.3]);
  assert.deepStrictEqual(panels.map((q) => q.x), [0, 0.35, 0.7]);
  assert.strictEqual(L.panelsOf(fx.layeredProduct()).length, 1);
});
