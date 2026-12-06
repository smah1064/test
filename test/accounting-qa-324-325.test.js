'use strict';

// QA #324: a returned piece given as a gift extra shows its warehouse name in Accounts' gifts list and its CSV (it
// read «[object Object]» once an extra's name became `{en, ar}`). QA #325: an embroidered-only item sent whole to a
// workshop has that charge counted as embroidery, not printing; the totals stay the same.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const accounting = require('../src/accounting');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const range = { from: '2026-12-01', to: '2026-12-31' };

// ---------- #324 ----------
const giftOrder = (extras) => ({
  id: 'o2', number: 'POD-1002', createdAt: at('2026-12-05'), customer: { name: 'Mona' },
  items: [{ id: 'i1', productId: 'tote', productName: { en: 'Canvas Tote Bag', ar: 'شنطة قماش' }, price: 300, status: 'shipped', sides: [{}] }],
  extras, subtotal: 300, discount: 0, shipping: 75, total: 375,
  payment: { method: 'instapay', status: 'paid', amount: 375 },
});
const moves = (ids) => ids.map((id, n) => ({ id: `m${n}`, kind: 'use', itemId: id, materialId: `mat-${id}`, cost: 36 }));

test('a gift extra: the warehouse name for a returned piece, else its {en, ar} name, else a plain string (QA #324)', () => {
  const extras = [
    { id: 'x1', materialId: 'mat-x1', name: { en: 'Ceramic Mug', ar: 'مج سيراميك' }, stockName: 'مج سيراميك (مرتجع POD-1001)', unit: 'piece', qty: 1 },
    { id: 'x2', materialId: 'mat-x2', name: { en: 'Sticker pack', ar: 'باكو ستيكرز' }, unit: 'piece', qty: 2 },
    { id: 'x3', materialId: 'mat-x3', name: 'Keychain', unit: 'piece', qty: 1 },
  ];
  const r = accounting.report({ orders: [giftOrder(extras)], costs: {}, expenses: [], settings: {}, ...range, stockMoves: moves(['x1', 'x2', 'x3']) });
  assert.deepStrictEqual(r.gifts.map((g) => g.what), [
    { en: 'مج سيراميك (مرتجع POD-1001)', ar: 'مج سيراميك (مرتجع POD-1001)' },
    { en: 'Sticker pack', ar: 'باكو ستيكرز' },
    { en: 'Keychain', ar: 'Keychain' },
  ]);
  assert.deepStrictEqual(r.gifts.map((g) => [g.qty, g.cost]), [[1, 36], [2, 36], [1, 36]], 'the money as before');

  // The CSV, in both languages.
  for (const lang of ['en', 'ar']) {
    const csv = accounting.reportCsv(r, null, { lang });
    assert.doesNotMatch(csv, /\[object Object\]/, lang);
    assert.match(csv, /POD-1002,2026-12-05,Mona,مج سيراميك \(مرتجع POD-1001\),1,36/, lang);
    assert.match(csv, new RegExp(`POD-1002,2026-12-05,Mona,${lang === 'ar' ? 'باكو ستيكرز' : 'Sticker pack'},2,36`), lang);
    assert.match(csv, /POD-1002,2026-12-05,Mona,Keychain,1,36/, lang);
  }
});

// ---------- #325 ----------
const costs = { cap: { blank: 70, printFirst: 0, printExtra: 0, embroidery: 90, other: 5 }, tee: { blank: 100, printFirst: 50, printExtra: 30, embroidery: 45, other: 10 } };
const cap = { id: 'cap1', productId: 'cap', price: 475, status: 'shipped', process: 'embroidery', sides: [{ id: 'emb', process: 'embroidery' }] };
const whole = (amount) => ({ whole: amount, wholeN: 1, print: 0, printN: 0, emb: 0, embN: 0 });

test('an embroidered-only cap sent whole to the workshop: its charge is embroidery, the total the same (QA #325)', () => {
  const c = accounting.itemCost(costs, cap, whole(85));
  assert.deepStrictEqual([c.blank, c.print, c.embroidery, c.other, c.total, c.source], [70, 0, 85, 5, 160, 'house']);
  // An item saved before sides carried their process (the first side was the stitched one).
  const old = accounting.itemCost(costs, { ...cap, sides: [{ id: 'front' }] }, 85);
  assert.deepStrictEqual([old.print, old.embroidery, old.total], [0, 85, 160]);
  // In the report: the parts, the order's cost and profit as before (475 − 160 − its shipping).
  const o = { id: 'o3', number: 'POD-1003', createdAt: at('2026-12-05'), customer: { name: 'Mona' }, items: [cap], subtotal: 475, discount: 0, shipping: 0, total: 475, payment: { method: 'instapay', status: 'paid', amount: 475 } };
  const charges = [{ id: 'j1', itemId: 'cap1', partyId: 'h-emb', amount: 85, priced: true, date: '2026-12-05', createdAt: at('2026-12-05') }];
  const r = accounting.report({ orders: [o], costs, expenses: [], settings: { shippingCost: 0 }, ...range, jobCharges: charges });
  const row = r.orders[0];
  assert.deepStrictEqual(row.items[0].costParts, { blank: 70, print: 0, embroidery: 85, other: 5 });
  assert.strictEqual(row.items[0].costSource, 'house');
  assert.strictEqual(row.itemCost, 160);
  assert.strictEqual(row.profit, 315);
});

test('a printed item (or printed and embroidered) sent whole keeps its charge under printing, as before', () => {
  const tee = { id: 't1', productId: 'tee', price: 400, sides: [{ id: 'front' }] };
  const a = accounting.itemCost(costs, tee, whole(70));
  assert.deepStrictEqual([a.print, a.embroidery, a.total], [70, 0, 180]);
  const both = accounting.itemCost(costs, { ...tee, sides: [{ id: 'front' }, { id: 'emb', process: 'embroidery' }] }, whole(120));
  assert.deepStrictEqual([both.print, both.embroidery, both.total], [120, 0, 230]);
  // A work plan's steps each replace their own part, as before.
  const plan = accounting.itemCost(costs, { ...tee, sides: [{ id: 'front' }, { id: 'emb', process: 'embroidery' }] }, { whole: 0, wholeN: 0, print: 70, printN: 1, emb: 100, embN: 1 });
  assert.deepStrictEqual([plan.print, plan.embroidery, plan.total], [70, 100, 280]);
});

test('the screen\'s note on that cost says embroidery, not printing (QA #325)', () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, '../public/js', f), 'utf8');
  const box = { POD_STRINGS: {} };
  vm.runInNewContext(read('i18n-admin-accounts.js'), { window: box });
  assert.deepStrictEqual(Array.from(box.POD_STRINGS['acc.src.houseEmb']), ['what the printer or workshop charged for embroidery', 'التطريز باللي المطبعة أو الورشة حاسبتنا عليه']);
  const js = read('admin-accounts.js');
  const def = js.match(/const srcKey = \(i\) => .*;/);
  assert.ok(def, 'srcKey');
  const SRC = { actual: 'acc.src.actual', order: 'acc.src.order', current: 'acc.src.current', stock: 'acc.src.stock', house: 'acc.src.house', real: 'acc.src.real' };
  const srcKey = vm.runInNewContext(`${def[0]} srcKey`, { SRC, Number });
  assert.strictEqual(srcKey({ costSource: 'house', costParts: { blank: 70, print: 0, embroidery: 85, other: 5 } }), 'acc.src.houseEmb');
  assert.strictEqual(srcKey({ costSource: 'house', costParts: { blank: 100, print: 70, embroidery: 0, other: 10 } }), 'acc.src.house');
  // (Follow-up: both steps charged by printers or workshops: the words name both.)
  assert.strictEqual(srcKey({ costSource: 'house', costParts: { blank: 100, print: 70, embroidery: 100, other: 10 } }), 'acc.src.houseBoth');
  assert.ok(box.POD_STRINGS['acc.src.houseBoth'] && box.POD_STRINGS['acc.partsNoPrint'], 'the follow-up\'s words');
  assert.ok(js.includes("!Number(c.print) && Number(c.embroidery) ? 'acc.partsNoPrint'"), 'no «طباعة ٠» part for an embroidery-only piece'); // (#340 F3 e: in partsText)
  assert.strictEqual(srcKey({ costSource: 'order', costParts: { blank: 70, print: 0, embroidery: 90, other: 5 } }), 'acc.src.order');
  assert.ok(js.includes('(${esc(t(srcKey(i)))})</small>'), 'the item line uses it');
});
