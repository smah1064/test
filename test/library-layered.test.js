'use strict';
// Multi-layer wall art, step 5 (docs/multilayer-plan.md 3.4): ready designs carry layers. The DSL items take `layer`
// and `lock`, a design takes `options`, and all three reach the browser through the library. The artwork rules for
// any SVG under public/img/art/layered/ are checked here too (there is none yet, so that loop checks nothing today).
// The two lines of public/js/templates.js that read `layer` and `lock` are browser code with Fabric: covered by the
// browser test of step 8, not here.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const fx = require('./fixtures/layered-product');
// The fixture's header: put the products in before anything that copies PRODUCTS.
fx.install();
const { T, I, D } = require('../src/library-dsl');
const { SEED, Library, productsFor } = require('../src/library');
const { getProduct, cleanOptions } = require('../src/products');
const POD_LAYERS = require('../public/js/layers.js');

const ART_DIR = path.join(__dirname, '../public/img/art/layered');
const num = (v) => parseFloat(String(v));

/** Problems of one layer's artwork SVG (plan 3.4); `aspect` = print area width / height. Empty = fine. */
function checkLayerSvg(svg, aspect) {
  const bad = [];
  const vb = /viewBox\s*=\s*["']\s*([-\d.eE]+)[\s,]+([-\d.eE]+)[\s,]+([-\d.eE]+)[\s,]+([-\d.eE]+)\s*["']/.exec(svg);
  if (!vb) bad.push('no viewBox');
  else if (!(num(vb[3]) > 0 && num(vb[4]) > 0)) bad.push('empty viewBox');
  else if (aspect && Math.abs(num(vb[3]) / num(vb[4]) - aspect) > 0.01) bad.push(`viewBox shape ${(num(vb[3]) / num(vb[4])).toFixed(3)}, print area ${aspect.toFixed(3)}`);
  if (/<text[\s>]/i.test(svg)) bad.push('has <text>');
  if (/<image[\s>]/i.test(svg)) bad.push('has <image>');
  if (/<(linearGradient|radialGradient|mesh\w*|pattern)[\s>]/i.test(svg) || /url\(\s*#/i.test(svg)) bad.push('has a gradient or pattern');
  // A stroke draws unless it is none or transparent (a stroke-width alone draws nothing).
  for (const m of svg.matchAll(/\sstroke\s*=\s*["']([^"']*)["']/gi)) if (!/^\s*(none|transparent)\s*$/i.test(m[1])) bad.push(`stroke="${m[1]}"`);
  for (const m of svg.matchAll(/(?:^|[;"'\s])stroke\s*:\s*([^;"'}]*)/gi)) if (!/^\s*(none|transparent)\s*$/i.test(m[1])) bad.push(`style stroke: ${m[1].trim()}`);
  return bad;
}

function svgFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? svgFiles(path.join(dir, e.name)) : e.name.endsWith('.svg') ? [path.join(dir, e.name)] : []));
}

const art = (design, layer) => I(`/img/art/layered/${design}/${layer}.svg`, 1, 0.5, 0.5, { full: true, layer, lock: true });
const OPTIONS = { l2: 'navy', l3: 'sand', l4: 'teal', l5: 'gold' };
const fixtureDesign = () => D('ml-test-scene', 'layered', 'Test scene', 'مشهد اختبار', [
  art('test-scene', 'l2'), art('test-scene', 'l3'), art('test-scene', 'l4'), art('test-scene', 'l5'),
  T('عائلة محمود', 'Lalezar', 0.085, 0.5, 0.9, { layer: 'l5', weight: 'bold' }),
], 'navy', { product: 'mltest', aspect: 0.6667, products: ['mltest'], options: { ...OPTIONS } });

let dir;
let design;
test.before(() => {
  fx.install();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ml-lib-'));
  design = fixtureDesign();
  SEED.push(design);
});
test.after(() => {
  SEED.splice(SEED.indexOf(design), 1);
  fs.rmSync(dir, { recursive: true, force: true });
  fx.uninstall();
});

test('the DSL keeps layer, lock and options', () => {
  const d = fixtureDesign();
  assert.deepStrictEqual(d.options, OPTIONS);
  assert.strictEqual(d.items.length, 5);
  for (const [k, id] of ['l2', 'l3', 'l4', 'l5'].entries()) {
    assert.strictEqual(d.items[k].layer, id);
    assert.strictEqual(d.items[k].lock, true);
    assert.strictEqual(d.items[k].full, true);
  }
  assert.strictEqual(d.items[4].layer, 'l5');
  assert.strictEqual(d.items[4].lock, undefined);
  // The other item kinds keep them too, and a plain design has neither.
  const { S, A, K } = require('../src/library-dsl');
  for (const it of [S('circle', 0.2, 0.5, 0.5, { layer: 'l3', lock: true }), A('x:y', 0.2, 0.5, 0.5, { layer: 'l3', lock: true }), K('star', 0.2, 0.5, 0.5, { layer: 'l3', lock: true })]) {
    assert.strictEqual(it.layer, 'l3');
    assert.strictEqual(it.lock, true);
  }
  assert.strictEqual(D('x', 'c', 'a', 'b', []).options, undefined);
});

test('layer, lock and options survive the library (all, visible, get, shown)', () => {
  const lib = new Library(dir);
  assert.ok(productsFor(design).includes('mltest'));
  const same = (d) => {
    assert.ok(d, 'design found');
    assert.deepStrictEqual(d.options, OPTIONS);
    assert.deepStrictEqual(d.items.map((i) => [i.layer, i.lock || false]), [['l2', true], ['l3', true], ['l4', true], ['l5', true], ['l5', false]]);
  };
  same(lib.all().find((d) => d.id === design.id));
  same(lib.get(design.id));
  same(lib.shown(design.id));
  // The JSON the API sends is the design as it is (the list card of src/app.js keeps `items`).
  same(JSON.parse(JSON.stringify(lib.shown(design.id))));
});

test('every layer of the design is a real layer of the product, text sits where text is accepted, options are valid', () => {
  const product = getProduct('mltest');
  assert.ok(product, 'mltest installed');
  const layers = POD_LAYERS.layersOf(product);
  const byId = new Map(layers.map((l) => [l.id, l]));
  for (const i of design.items) {
    if (!i.layer) continue;
    assert.ok(byId.has(i.layer), `unknown layer ${i.layer}`);
    if (i.kind === 'text') assert.ok(POD_LAYERS.accepts(byId.get(i.layer), { type: 'i-text' }), `${i.layer} takes no text`);
  }
  const r = cleanOptions(product, design.options);
  assert.ok(!r.error, 'cleanOptions refused the design options');
  // (The frame, always shown, is kept on its first choice «من غير إطار» when the design leaves it out: QA #178.)
  assert.deepStrictEqual(Object.keys(r.options).sort(), ['frame', 'l2', 'l3', 'l4', 'l5']);
  assert.strictEqual(r.options.frame.id, design.options.frame || 'none');
  // Every layer that has an option has a start colour.
  for (const l of layers) if (l.from === 'option') assert.ok(design.options[l.option || l.id], `no start colour for ${l.id}`);
});

test('checkLayerSvg: a good file passes, a bad one is named', () => {
  const good = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 480"><path d="M0 0H320V200H0Z" fill="#000" stroke="none"/><rect x="10" y="300" width="50" height="50"/></svg>';
  assert.deepStrictEqual(checkLayerSvg(good, 320 / 480), []);
  const bad = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g"/></defs><text>Hi</text><image href="a.png"/><path d="M0 0" stroke="#000" style="stroke:red"/></svg>';
  const found = checkLayerSvg(bad, 320 / 480).join('|');
  for (const word of ['viewBox shape', '<text>', '<image>', 'gradient', 'stroke="#000"', 'style stroke: red']) assert.ok(found.includes(word), `${word} not found in: ${found}`);
  assert.ok(checkLayerSvg('<svg></svg>', 1).includes('no viewBox'));
});

test('artwork under public/img/art/layered follows the rules of plan 3.4', () => {
  for (const f of svgFiles(ART_DIR)) {
    // public/img/art/layered/<design>/<layer>.svg: the design 'ml-<design>' tells the print area's shape.
    const rel = path.relative(ART_DIR, f).split(path.sep);
    const d = SEED.find((x) => x.id === `ml-${rel[0]}`);
    const p = d && getProduct(d.product);
    const a = p && p.sides[0].printArea;
    const bad = checkLayerSvg(fs.readFileSync(f, 'utf8'), a ? a.w / a.h : 0);
    assert.deepStrictEqual(bad, [], `${rel.join('/')}: ${bad.join(', ')}`);
  }
});
