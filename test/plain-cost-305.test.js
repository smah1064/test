'use strict';

// #305: a plain product (sold as it is, never made at a printer or workshop) costs its blank plus «تغليف وأخرى» only,
// even with a value saved in its «سعر المطبعة/الورشة» box; its row shows «—» there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const accounting = require('../src/accounting');

const costs = { glass: { blank: 40, printFirst: 25, printExtra: 10, embroidery: 7, other: 5 } };

test('#305: a plain item costs its blank and «تغليف وأخرى», no print part', () => {
  const plain = accounting.itemCostFrom(costs, { productId: 'glass', kind: 'blank', sides: [{}] });
  assert.deepStrictEqual([plain.blank, plain.print, plain.embroidery, plain.other, plain.total], [40, 0, 0, 5, 45]);
  // The same product printed (an ordinary item) still counts its printed side.
  assert.strictEqual(accounting.itemCostFrom(costs, { productId: 'glass', sides: [{}] }).total, 70);
  // Copied at order time with a print part (before the fix): that part is taken off in the books.
  const old = accounting.itemCost(costs, { productId: 'glass', kind: 'blank', costAtOrder: { blank: 40, print: 25, embroidery: 0, other: 5, total: 70 } });
  assert.deepStrictEqual([old.total, old.print], [45, 0]);
});

test('#305: «الأسعار والتكاليف» shows «—» in the making boxes of a plain product; the server marks it', () => {
  const js = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'admin-accounts.js'), 'utf8');
  assert.match(js, /\['printFirst', 'acc\.th\.make1', 'acc\.f\.make1', \(p\) => p\.costs\.printFirst, \(p\) => !p\.plain\]/);
  assert.match(js, /p\.plain \? 0 : v\('printFirst', p\.costs\.printFirst\)/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8'), /\.\.\.\(p\.blank \? \{ plain: true \} : \{\}\)/);
});
