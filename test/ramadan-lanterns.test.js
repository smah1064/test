'use strict';

/**
 * The Ramadan lanterns (28 Nov 2026): Family Fanous and Arabesque Arch, in the shop like the other products. See src/products.js "Ramadan lanterns" and test/e2e/ramadan-lanterns.e2e.js.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { PRODUCTS, getProduct } = require('../src/products');
const catalog = require('../src/catalog');
const { designs } = require('../src/library-packs/lanterns');

const byId = (id) => PRODUCTS.find((p) => p.id === id);
const IDS = ['familyfanous', 'arabesquelantern'];

test('two bilingual laser products in the shop: priced, 30 cm with the LED, made to order', () => {
  assert.deepStrictEqual(byId('familyfanous').name, { en: 'Family Fanous', ar: 'فانوس العيلة' });
  assert.deepStrictEqual(byId('arabesquelantern').name, { en: 'Arabesque Arch Lantern', ar: 'فانوس الأرابيسك' });
  assert.strictEqual(byId('familyfanous').basePrice, 550);
  assert.strictEqual(byId('arabesquelantern').basePrice, 500);
  for (const id of IDS) {
    const p = byId(id);
    assert.strictEqual(p.category, 'laser');
    assert.strictEqual(p.status, undefined);
    assert.strictEqual(p.stock, undefined, `${id}: made to order`);
    assert.deepStrictEqual(p.sizes.map((z) => [z.id, z.label.en]), [['30', '30 cm tall, LED included']]);
    assert.strictEqual(catalog.visible(p), true);
    // A product without a price is never sold (a guard for drafts).
    assert.strictEqual(catalog.visible({ ...p, basePrice: 0 }), false);
  }
});

test('the plaque: Family Fanous two lines, Arabesque one name; the text has to fit', () => {
  assert.deepStrictEqual(byId('familyfanous').nameplate, { lines: 2, fitText: true });
  assert.deepStrictEqual(byId('arabesquelantern').nameplate, { lines: 1, fitText: true });
  // The crescent and star are part of Family Fanous's drawing, above the name area.
  const ff = byId('familyfanous').sides[0];
  assert.match(ff.svg, /M236 248 a16 16 0 1 0 14 26/);
  assert.ok(ff.printArea.y > 270, 'the name goes under the crescent');
});

test('each lantern has its own gallery photo, clean-plaque preview photo and mask', () => {
  const life = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'img', 'lifestyle', 'index.json'), 'utf8'));
  for (const id of IDS) {
    assert.strictEqual(life[id].file, `/img/lifestyle/${id}.webp`);
    assert.ok(life[id].alt.en && life[id].alt.ar);
    for (const f of [`img/lifestyle/${id}.webp`, `mockups/photos/${id}-front.webp`, `mockups/photos/${id}-front-mask.png`]) {
      assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', f)), f);
    }
  }
  const mock = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'photo-mockups.js'), 'utf8');
  for (const id of IDS) assert.match(mock, new RegExp(`'${id}:front'`));
});

test('ready names: Arabic and English on each lantern, offered only there, the sample marked', () => {
  for (const id of IDS) {
    const mine = designs.filter((d) => d.product === id);
    assert.ok(mine.length >= 4, id);
    assert.ok(mine.every((d) => d.products.length === 1 && d.products[0] === id));
    const texts = mine.flatMap((d) => d.items.map((i) => i.text));
    assert.ok(texts.some((x) => /[؀-ۿ]/.test(x)) && texts.some((x) => /[A-Za-z]/.test(x)), id);
    assert.ok(mine.every((d) => d.items.some((i) => i.sampleName)), `${id}: the name is the customer's`);
    assert.ok(mine.every((d) => d.items.every((i) => !i.fill)), `${id}: one engraved tone`);
  }
  assert.ok(designs.some((d) => d.product === 'familyfanous' && d.items.map((i) => i.text).join(' ') === 'عائلة حسن'));
  assert.ok(designs.some((d) => d.product === 'arabesquelantern' && d.items[0].text === 'لارا'));
});

// ---------- Mashrabiya Lantern: a third lantern, a draft (29 Nov 2026) ----------
test('Mashrabiya Lantern: a draft, priced, one size, sage green, made to order', () => {
  const p = byId('mashrabiyalantern');
  assert.deepStrictEqual(p.name, { en: 'Mashrabiya Lantern', ar: 'فانوس المشربية' });
  assert.strictEqual(p.category, 'laser');
  assert.strictEqual(p.basePrice, 650);
  assert.strictEqual(p.stock, undefined, 'made to order');
  assert.deepStrictEqual(p.sizes.map((z) => [z.id, z.label.en]), [['30', '30 cm tall, LED included']]);
  assert.deepStrictEqual(p.colors.map((c) => [c.id, c.hex]), [['sage', '#9caf88'], ['navy', '#1b2a4a'], ['burgundy', '#6e2233'], ['white', '#f2eee7']]);
  // A draft: not shown or sold until the manager shows it.
  assert.strictEqual(p.status, 'hidden');
  assert.strictEqual(catalog.visible(p), false);
  assert.strictEqual(catalog.visible({ ...p, status: 'live' }), true, 'shown once the manager makes it live');
  assert.deepStrictEqual(catalog.shopState(p), { state: 'paused' });
  assert.ok(!/cash|الدفع|عند الاستلام/i.test(JSON.stringify(p.description)), 'no payment words');
  assert.strictEqual(getProduct('mashrabiyalantern').process, 'engrave');
  assert.deepStrictEqual(getProduct('mashrabiyalantern').model, { type: 'lantern', material: 'laser', no3d: true });
  assert.strictEqual(getProduct('mashrabiyalantern').model.no3d, true, 'no 3D file yet, so the 3D tab stays off');
});

test('Mashrabiya Lantern: the plaque takes two lines; the print area is 44 x 30 mm', () => {
  const p = byId('mashrabiyalantern');
  assert.deepStrictEqual(p.nameplate, { lines: 2, fitText: true });
  assert.deepStrictEqual(p.laser, { kind: 'engrave', cut: null });
  assert.strictEqual(p.sides.length, 1);
  const side = p.sides[0];
  assert.strictEqual(side.id, 'front');
  assert.strictEqual(side.printWidthIn, 1.7323); // 4.4 cm
  assert.ok(Math.abs(side.printArea.w / side.printArea.h - 44 / 30) < 1e-9);
  assert.ok(side.printArea.x >= 0 && side.printArea.x + side.printArea.w <= 500 && side.printArea.y + side.printArea.h <= 600);
});

test('Mashrabiya Lantern: gallery photo, preview photo and mask exist and are listed', () => {
  const root = path.join(__dirname, '..', 'public');
  const life = JSON.parse(fs.readFileSync(path.join(root, 'img', 'lifestyle', 'index.json'), 'utf8'));
  assert.strictEqual(life.mashrabiyalantern.file, '/img/lifestyle/mashrabiyalantern.webp');
  assert.ok(life.mashrabiyalantern.alt.en && life.mashrabiyalantern.alt.ar);
  for (const f of ['img/lifestyle/mashrabiyalantern.webp', 'mockups/photos/mashrabiyalantern-front.webp', 'mockups/photos/mashrabiyalantern-front-mask.png']) {
    assert.ok(fs.existsSync(path.join(root, f)), f);
  }
  const mock = fs.readFileSync(path.join(root, 'js', 'photo-mockups.js'), 'utf8');
  assert.match(mock, /'mashrabiyalantern:front'/);
});

test('Mashrabiya Lantern: ready names in Arabic and English, only on this lantern, the name marked', () => {
  const mine = designs.filter((d) => d.product === 'mashrabiyalantern');
  assert.ok(mine.length >= 5);
  assert.ok(mine.every((d) => d.products.length === 1 && d.products[0] === 'mashrabiyalantern'));
  const texts = mine.flatMap((d) => d.items.map((i) => i.text));
  assert.ok(texts.some((x) => /[؀-ۿ]/.test(x)) && texts.some((x) => /[A-Za-z]/.test(x)));
  assert.ok(mine.every((d) => d.items.some((i) => i.sampleName)), 'the name is the customer\'s');
  assert.ok(mine.every((d) => d.items.every((i) => !i.fill)), 'one engraved tone');
  assert.ok(!texts.some((x) => /حسن|Hassan/.test(x)), 'not the name used on the other lanterns');
  assert.ok(texts.includes('سارة') && texts.includes('Sara') && texts.includes('سارة ويوسف') && texts.includes('The Mansours'));
  assert.ok(mine.some((d) => d.items.map((i) => i.text).join(' ') === 'عيلة منصور'));
  // The other lanterns' designs are not offered here, and these are not offered on them.
  assert.ok(designs.filter((d) => d.product !== 'mashrabiyalantern').every((d) => !d.products.includes('mashrabiyalantern')));
});

// ---------- Mihrab Lantern: a fourth lantern, a draft (29 Nov 2026) ----------
test('Mihrab Lantern: a draft, priced, one size, warm white, made to order', () => {
  const p = byId('mihrablantern');
  assert.deepStrictEqual(p.name, { en: 'Mihrab Lantern', ar: 'فانوس المحراب' });
  assert.strictEqual(p.category, 'laser');
  assert.strictEqual(p.basePrice, 750);
  assert.strictEqual(p.stock, undefined, 'made to order');
  assert.deepStrictEqual(p.sizes.map((z) => [z.id, z.label.en]), [['30', '30 cm tall, LED included']]);
  assert.deepStrictEqual(p.colors.map((c) => [c.id, c.hex]), [['white', '#f2eee7'], ['black', '#232326'], ['terracotta', '#c4613c'], ['sage', '#9caf88']]);
  // A draft: not shown or sold until the manager shows it.
  assert.strictEqual(p.status, 'hidden');
  assert.strictEqual(catalog.visible(p), false);
  assert.strictEqual(catalog.visible({ ...p, status: 'live' }), true, 'shown once the manager makes it live');
  assert.deepStrictEqual(catalog.shopState(p), { state: 'paused' });
  assert.ok(!/cash|الدفع|عند الاستلام/i.test(JSON.stringify(p.description)), 'no payment words');
  assert.strictEqual(getProduct('mihrablantern').process, 'engrave');
  assert.deepStrictEqual(getProduct('mihrablantern').model, { type: 'lantern', material: 'laser', no3d: true });
});

test('Mihrab Lantern: the plaque takes one line; the print area is 70 x 16 mm', () => {
  const p = byId('mihrablantern');
  assert.deepStrictEqual(p.nameplate, { lines: 1, fitText: true });
  assert.deepStrictEqual(p.laser, { kind: 'engrave', cut: null });
  assert.strictEqual(p.sides.length, 1);
  const side = p.sides[0];
  assert.strictEqual(side.id, 'front');
  assert.strictEqual(side.printWidthIn, 2.7559); // 7 cm
  assert.ok(Math.abs(side.printArea.w / side.printArea.h - 70 / 16) < 1e-9);
  assert.ok(side.printArea.x >= 0 && side.printArea.x + side.printArea.w <= 500 && side.printArea.y + side.printArea.h <= 600);
});

test('Mihrab Lantern: gallery photo, preview photo and mask exist and are listed', () => {
  const root = path.join(__dirname, '..', 'public');
  const life = JSON.parse(fs.readFileSync(path.join(root, 'img', 'lifestyle', 'index.json'), 'utf8'));
  assert.strictEqual(life.mihrablantern.file, '/img/lifestyle/mihrablantern.webp');
  assert.ok(life.mihrablantern.alt.en && life.mihrablantern.alt.ar);
  for (const f of ['img/lifestyle/mihrablantern.webp', 'mockups/photos/mihrablantern-front.webp', 'mockups/photos/mihrablantern-front-mask.png']) {
    assert.ok(fs.existsSync(path.join(root, f)), f);
  }
  const mock = fs.readFileSync(path.join(root, 'js', 'photo-mockups.js'), 'utf8');
  assert.match(mock, /'mihrablantern:front'/);
});

test('Mihrab Lantern: ready names in Arabic and English, one line, only on this lantern, the name marked', () => {
  const mine = designs.filter((d) => d.product === 'mihrablantern');
  assert.ok(mine.length >= 5);
  assert.ok(mine.every((d) => d.products.length === 1 && d.products[0] === 'mihrablantern'));
  assert.ok(mine.every((d) => d.items.length === 1), 'one line each');
  assert.ok(mine.every((d) => d.color === 'white'), 'its one colour');
  const texts = mine.flatMap((d) => d.items.map((i) => i.text));
  assert.ok(texts.some((x) => /[؀-ۿ]/.test(x)) && texts.some((x) => /[A-Za-z]/.test(x)));
  assert.ok(mine.every((d) => d.items.some((i) => i.sampleName)), 'the name is the customer\'s');
  assert.ok(mine.every((d) => d.items.every((i) => !i.fill)), 'one engraved tone');
  assert.ok(!texts.some((x) => /حسن|Hassan/.test(x)), 'not the name used on the Family Fanous');
  assert.ok(!texts.includes('بيت العيلة'), 'not a line with no name in it');
  assert.ok(texts.includes('عيلة منصور') && texts.includes('يوسف ونور') && texts.includes('بيت منصور') && texts.includes('سارة') && texts.includes('The Mansours') && texts.includes('Yousef & Nour'));
  // Only part of the line is the name where it has a word that stays («عيلة», "The").
  const part = (text) => mine.find((d) => d.items[0].text === text).items[0].samplePart;
  assert.strictEqual(part('عيلة منصور'), 'منصور');
  assert.strictEqual(part('The Mansours'), 'Mansours');
  assert.ok(designs.filter((d) => d.product !== 'mihrablantern').every((d) => !d.products.includes('mihrablantern')));
});

// ---------- One real photo per colour for the two draft lanterns (29 Nov 2026) ----------
const photos = (() => {
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'photo-mockups.js'), 'utf8'), { window, document: {}, Image: function () {} });
  return window.POD_PHOTOS;
})();

test('the two draft lanterns: four colours each, every colour but the first has its own photo and shot', () => {
  const want = {
    mashrabiyalantern: [['sage', '#9caf88', '#33412c'], ['navy', '#1b2a4a', '#d9b45f'], ['burgundy', '#6e2233', '#d9b45f'], ['white', '#f2eee7', '#4e3220']],
    mihrablantern: [['white', '#f2eee7', '#4e3220'], ['black', '#232326', '#d9b45f'], ['terracotta', '#c4613c', '#4a1f10'], ['sage', '#9caf88', '#33412c']],
  };
  for (const [id, cols] of Object.entries(want)) {
    const p = byId(id);
    assert.deepStrictEqual(p.colors.map((c) => [c.id, c.hex, c.ink]), cols, id);
    assert.strictEqual(p.status, 'hidden', `${id}: still a draft`);
    const cfg = photos[`${id}:front`];
    assert.strictEqual(cfg.base, p.colors[0].hex, `${id}: the main photo is in the first colour`);
    for (const c of p.colors.slice(1)) {
      assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', 'mockups', 'photos', `${id}-front-${c.id}.webp`)), `${id}-${c.id} photo`);
      assert.ok(cfg.shots[c.hex], `${id}: a shot for ${c.hex}`);
      assert.strictEqual(cfg.shots[c.hex].src, `/mockups/photos/${id}-front-${c.id}.webp`);
    }
    assert.deepStrictEqual(Object.keys(cfg.shots).sort(), p.colors.slice(1).map((c) => c.hex).sort(), `${id}: no stray shots`);
    // The ready names open in the first colour.
    assert.ok(designs.filter((d) => d.product === id).every((d) => d.color === p.colors[0].id));
  }
});

test('POD_PHOTOS.shotFor: a colour with a shot gets its photo as it is; anything else gets the config unchanged', () => {
  const { shotFor } = photos;
  const cfg = { src: '/a.webp', mask: '/a-mask.png', rect: { cx: 1, top: 2, w: 3 }, warp: 'flat', base: '#9caf88', shots: { '#1b2a4a': { src: '/n.webp' }, '#6e2233': { src: '/b.webp', mask: '/b-mask.png' } } };
  assert.deepStrictEqual({ ...shotFor(cfg, '#1b2a4a') }, { ...cfg, src: '/n.webp', base: '#1b2a4a' });
  assert.deepStrictEqual({ ...shotFor(cfg, '#6E2233') }, { ...cfg, src: '/b.webp', mask: '/b-mask.png', base: '#6e2233' }, 'upper case hex, own mask');
  assert.strictEqual(shotFor(cfg, '#ffffff'), cfg, 'no shot for this colour');
  assert.strictEqual(shotFor(cfg, undefined), cfg);
  const plain = { src: '/p.webp', mask: '/p-mask.png', rect: { cx: 1, top: 2, w: 3 } };
  assert.strictEqual(shotFor(plain, '#1b2a4a'), plain, 'no shots at all');
  assert.strictEqual(shotFor(null, '#1b2a4a'), null);
});
