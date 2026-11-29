'use strict';

// Owner, 28 Nov: the design a product's photo shows exists as a ready design. For the 42 photos with a simple
// design, the design was copied into a template (src/library-packs/photo-*.js); the photo's entry in
// public/img/lifestyle/index.json names it ("design"), the product page offers it under the photo, and the shop's
// own picture of the product (public/img/designed/) shows the same design.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { SEED, productsFor } = require('../src/library');
const { PRODUCTS } = require('../src/products');

const PACKS = ['photo-boho', 'photo-badges', 'photo-names'].map((n) => require(`../src/library-packs/${n}`));
const heroes = Object.assign({}, ...PACKS.map((p) => p.heroes));
const life = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/img/lifestyle/index.json'), 'utf8'));
const designed = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/img/designed/index.json'), 'utf8'));

test('42 photo designs: each a real ready design offered on its own product only', () => {
  assert.strictEqual(Object.keys(heroes).length, 42);
  for (const [pid, id] of Object.entries(heroes)) {
    assert.ok(PRODUCTS.some((p) => p.id === pid), `${pid} is a product`);
    const d = SEED.find((x) => x.id === id);
    assert.ok(d, `${id} is in the shop's designs`);
    assert.deepStrictEqual(productsFor(d), [pid], `${id} only on ${pid}`);
    assert.ok(d.name.en && d.name.ar, `${id} named in both languages`);
  }
});

test('each photo names its design, and the shop\'s own picture shows the same one', () => {
  for (const [pid, id] of Object.entries(heroes)) {
    assert.strictEqual(life[pid] && life[pid].design, id, `${pid}: photo → ${id}`);
    assert.strictEqual(designed[pid] && designed[pid].design, id, `${pid}: catalogue picture → ${id}`);
    assert.ok(fs.existsSync(path.join(__dirname, '../public', designed[pid].file)), `${pid}: picture file`);
  }
  // No photo names a design that does not exist or is not offered on that product.
  for (const [pid, e] of Object.entries(life)) {
    if (!e.design) continue;
    const d = SEED.find((x) => x.id === e.design);
    assert.ok(d && productsFor(d).includes(pid), `${pid}: ${e.design}`);
  }
});

test('the artwork files are plain, safe SVG', () => {
  for (const dir of ['photo-boho', 'photo-badges', 'photo-names']) {
    for (const f of fs.readdirSync(path.join(__dirname, '../public/img/art', dir))) {
      const s = fs.readFileSync(path.join(__dirname, '../public/img/art', dir, f), 'utf8');
      assert.ok(/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/.test(s), `${dir}/${f} is an SVG`);
      assert.ok(!/<script|on[a-z]+\s*=|<foreignObject|href\s*=\s*["'](?!#)/i.test(s), `${dir}/${f} has nothing active or external`);
    }
  }
});
