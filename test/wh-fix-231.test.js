'use strict';

// #231: the pick box's search (src/wh-labels.js lookup / search, GET /api/admin/warehouse/scan). A blank with 42 sizes ×
// colours (the T-shirt: 7 colours × 6 sizes) filled the 20 rows with its first lines, and «تيشيرت أحمر» found nothing.
// Now every word typed matches the item's name or code or the line's colour or size (both languages, Arabic folded); a
// part of a product code lists the lines whose code starts with it; the answer says how many there were when the list
// was cut (`total`, `more`); 20 rows at most still.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const products = require('../src/products');
const wh = require('../src/warehouse');
const whLabels = require('../src/wh-labels');
const skus = require('../src/sku');

const TSHIRT = products.getProduct('tshirt');
const productOf = (id) => products.getProduct(id) || null;

/** The T-shirt blank (42 lines), the ready-made tee, tape with a one-letter word in its name, archived bags. */
function shop() {
  const db = { orders: [], recipes: {}, materials: [
    { id: 'm-tee', name: 'تيشيرت قطن سادة ١٨٠ جرام', unit: 'piece', lowAt: null, suppliers: [], kind: 'blank', mode: 'stock', productId: 'tshirt' },
    { id: 'm-tape', name: 'شريط لاصق A', unit: 'roll', lowAt: null, suppliers: [], kind: 'packaging', mode: 'stock' },
    { id: 'm-bags', name: 'أكياس تيشيرت', unit: 'piece', lowAt: null, suppliers: [], kind: 'packaging', mode: 'stock', archived: true },
  ] };
  skus.ensure(db, [TSHIRT]);
  db.materials[0].variants = wh.savedVariants(db, TSHIRT, []);
  return db;
}
const vids = (list) => list.map((x) => x.variantId);
const code = (db, vid) => wh.linesOf(db, db.materials[0], TSHIRT).find((l) => l.id === vid).code;

test('#231 a name alone: 20 rows, and the answer says there were 42', () => {
  const db = shop();
  assert.strictEqual(wh.linesOf(db, db.materials[0], TSHIRT).length, 42);
  const r = whLabels.search(db, productOf, 'تيشيرت');
  assert.strictEqual(r.matches.length, 20, 'the cap stays');
  assert.strictEqual(r.total, 42);
  assert.strictEqual(r.matches[0].variantId, 'white|S');
  assert.strictEqual(whLabels.lookup(db, productOf, 'تيشيرت').length, 20, 'lookup: the rows alone, as before');
  assert.strictEqual(whLabels.search(db, productOf, 'شريط').total, 1, 'not cut: as many as shown');
});

test('#231 a colour or a size typed narrows to those lines: «تيشيرت أحمر», «أحمر», "red", «تيشيرت أحمر L», «احمر xl»', () => {
  const db = shop();
  const reds = ['red|S', 'red|M', 'red|L', 'red|XL', 'red|2XL', 'red|3XL'];
  for (const q of ['تيشيرت أحمر', 'أحمر', 'احمر', 'red', 'Red', 'تيشيرت red']) {
    const r = whLabels.search(db, productOf, q);
    assert.deepStrictEqual(vids(r.matches), reds, q);
    assert.strictEqual(r.total, 6, q);
  }
  assert.deepStrictEqual(vids(whLabels.lookup(db, productOf, 'تيشيرت أحمر L')), ['red|L']);
  assert.deepStrictEqual(vids(whLabels.lookup(db, productOf, 'احمر xl')), ['red|XL'], 'XL is not 2XL or 3XL');
  assert.deepStrictEqual(vids(whLabels.lookup(db, productOf, 'red 2xl')), ['red|2XL']);
  assert.deepStrictEqual(vids(whLabels.lookup(db, productOf, 'تيشيرت كحلي L')), ['navy|L'], 'navy L, past the first 20');
  assert.strictEqual(whLabels.lookup(db, productOf, 'أخضر').length, 6, 'a colour of two words («أخضر غامق»)');
  assert.strictEqual(whLabels.lookup(db, productOf, 'green 3xl').length, 1);
  // Every word must match: a colour the item hasn't, nothing.
  assert.deepStrictEqual(whLabels.lookup(db, productOf, 'تيشيرت بنفسجي'), []);
  // Sizes alone, in any line (English or Arabic letters are the same here).
  assert.strictEqual(whLabels.search(db, productOf, 'تيشيرت 3XL').total, 7);
  // (Names as before: a word of one letter in a name still finds it; archived only by its label.)
  assert.deepStrictEqual(whLabels.lookup(db, productOf, 'شريط A').map((x) => x.materialId), ['m-tape']);
  assert.ok(!whLabels.lookup(db, productOf, 'اكياس').length, 'archived: left out');
  assert.deepStrictEqual(whLabels.lookup(db, productOf, 'ت'), [], 'two letters at least');
});

test('#231 a part of a product code lists the lines whose code starts with it; the whole code its line', () => {
  const db = shop();
  const redS = code(db, 'red|S');
  const part = redS.slice(0, 7); // «1001-05»: the red T-shirt
  assert.match(part, /^\d{4}-\d{2}$/);
  const r = whLabels.search(db, productOf, part);
  assert.deepStrictEqual(vids(r.matches), ['red|S', 'red|M', 'red|L', 'red|XL', 'red|2XL', 'red|3XL']);
  assert.ok(r.matches.every((x) => x.how === 'code'));
  assert.deepStrictEqual(vids(whLabels.lookup(db, productOf, redS)), ['red|S'], 'the whole code: its line');
  assert.deepStrictEqual(vids(whLabels.lookup(db, productOf, `${part.slice(0, 4)}-٠٥-٠٣`)), ['red|L'], 'Arabic digits');
  const all = whLabels.search(db, productOf, part.slice(0, 4));
  assert.deepStrictEqual([all.matches.length, all.total], [20, 42], 'the product\'s number: every line, cut at 20');
  assert.deepStrictEqual(vids(whLabels.lookup(db, productOf, `${part} L`)), ['red|L'], 'a part of the code and a size');
});

test('#231 the route: GET /api/admin/warehouse/scan says how many there were when the list was cut', async () => {
  const { createApp } = require('../src/app');
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-231-'));
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify({ designs: {}, nextOrderNumber: 1001, orders: [] }));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const call = async (url, method = 'GET', body, token) => (await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) })).json();
    const owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).token;
    const item = (await call('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة ١٨٠ جرام', unit: 'piece', kind: 'blank', productId: 'tshirt' }, owner)).item;
    assert.strictEqual(item.lines.length, 42);
    let r = await call(`/api/admin/warehouse/scan?q=${encodeURIComponent('تيشيرت')}`, 'GET', undefined, owner);
    assert.deepStrictEqual([r.matches.length, r.total, r.more], [20, 42, 22]);
    r = await call(`/api/admin/warehouse/scan?q=${encodeURIComponent('تيشيرت أحمر L')}`, 'GET', undefined, owner);
    assert.deepStrictEqual([r.matches.map((x) => x.variantId), r.total, r.more], [['red|L'], 1, 0]);
    r = await call('/api/admin/warehouse/scan?q=zzzz', 'GET', undefined, owner);
    assert.deepStrictEqual(r, { matches: [], total: 0, more: 0 });
  } finally {
    server.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('#231 the scan sheet\'s words for a list cut short, in both languages (the core\'s scan() shows them)', () => {
  const vm = require('vm');
  const w = { POD_STRINGS: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/js/i18n-admin-warehouse-items.js'), 'utf8'), { window: w });
  assert.deepStrictEqual([...w.POD_STRINGS['wh.scan.cut']], ['Showing {n} of {total}: type the colour, size or code', 'ظاهر {n} من {total}: اكتب اللون أو المقاس أو الكود']);
});
