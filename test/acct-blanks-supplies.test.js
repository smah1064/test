'use strict';

// «خامات سادة» ≠ «مستلزمات إنتاج» in the books and the money reports (Management's rule and answers, 3 Dec 2026, #202;
// docs/accounting/decisions.md D-73): each stock kind has its own stock and cost accounts (src/material-kinds.js),
// 1300 «المخزون» is their group, the expense types «خامات سادة» and «مستلزمات إنتاج» replace «خامات», a piece's
// «الخامة السادة» is its blank only, and the profit report shows «مستلزمات إنتاج اتصرفت» on its own line.
const test = require('node:test');
const assert = require('node:assert');
const ledger = require('../src/ledger');
const finance = require('../src/finance');
const stock = require('../src/stock');
const accounting = require('../src/accounting');
const mk = require('../src/material-kinds');

const START = '2026-12-01';
const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const SUP = { id: 's1', kind: 'supplier', name: 'مصنع الأمل' };
const HOUSE = { id: 'h1', name: 'مطبعة النور' };
const MATS = [
  { id: 'tee', name: 'Tee blank', unit: 'piece', kind: 'blank' },
  { id: 'film', name: 'DTF film', unit: 'meter', kind: 'supply' },
  { id: 'box', name: 'Small box', unit: 'piece', kind: 'packaging' },
];
const shop = (extra = {}) => ({ orders: [], books: { startDate: START }, accountSettings: { shippingCost: 0 }, parties: [SUP], printHouses: [HOUSE], materials: MATS.map((m) => ({ ...m })), ...extra });
const linesOf = (books, id) => {
  const e = books.entries.find((x) => x.id === id);
  assert.ok(e, `entry ${id}: ${books.entries.map((x) => x.id).join(', ')}`);
  return e.lines.map((l) => `${l.account}:${l.debit}/${l.credit}${l.party ? `#${l.party}` : ''}`);
};
const bal = (books, code) => Math.round((((ledger.totals(books).get(code) || {}).after) || 0) * 100) / 100;
/**
 * A shop that bought, by one bill on 2 Dec: 10 blank tees at 90, 5 m of DTF film at 40, 20 boxes at 3; then used 2 tees
 * for an order item, 1 m of film for the same item (old data: a recipe takes blanks only now), handed 2 m of film to
 * a printer, packed with 4 boxes in bulk, and paid a «مستلزمات إنتاج» expense of 150 and an old «خامات» one of 400.
 */
function billedShop() {
  const db = shop();
  db.bills = [{ id: 'b1', partyId: 's1', no: 'F-1', date: '2026-12-02', createdAt: at('2026-12-02'), total: 1160, lines: [
    { materialId: 'tee', text: 'Tees', qty: 10, price: 90, total: 900 },
    { materialId: 'film', text: 'Film', qty: 5, price: 40, total: 200 },
    { materialId: 'box', text: 'Boxes', qty: 20, price: 3, total: 60 },
  ] }];
  stock.addLot(db, { materialId: 'tee', qty: 10, unitCost: 90, date: '2026-12-02', source: 'bill', billId: 'b1', at: at('2026-12-02'), id: 'l-tee' });
  stock.addLot(db, { materialId: 'film', qty: 5, unitCost: 40, date: '2026-12-02', source: 'bill', billId: 'b1', at: at('2026-12-02'), id: 'l-film' });
  stock.addLot(db, { materialId: 'box', qty: 20, unitCost: 3, date: '2026-12-02', source: 'bill', billId: 'b1', at: at('2026-12-02'), id: 'l-box' });
  return db;
}

test('a bill line for a blank posts 1310, for a production supply 1330, for packaging 1340; the bill\'s total to the supplier', () => {
  const b = ledger.build(billedShop());
  assert.deepStrictEqual(linesOf(b, 'bill-b1'), ['1310:900/0', '1330:200/0', '1340:60/0', '2100:0/1160#s1']);
  // The accounts come from the one table.
  assert.deepStrictEqual([mk.stockAccount('blank'), mk.stockAccount('supply'), mk.stockAccount('packaging')], ['1310', '1330', '1340']);
  assert.ok(ledger.trialBalance(b).balanced);
});

test('a bill line with no stock item: its kind names the account (blank 5100, supply 5110, packaging 5150); with none, 5110 flagged «من غير نوع», never "blanks" by default', () => {
  const lines = [{ text: 'Thread', qty: 1, price: 30, kind: 'supply' }, { text: 'Blank caps', qty: 2, price: 50, kind: 'blank' }, { text: 'Tape', qty: 1, price: 10, kind: 'packaging' }, { text: 'Delivery', qty: 1, price: 20 }];
  const { bill } = finance.cleanBill({ partyId: 's1', date: '2026-12-02', lines }, { materials: MATS });
  assert.deepStrictEqual(bill.lines.map((l) => l.account || null), ['5110', '5100', '5150', null]);
  assert.strictEqual(finance.cleanBill({ partyId: 's1', date: '2026-12-02', lines: [{ text: 'x', qty: 1, price: 1, kind: 'nope' }] }).error, 'badAccount');
  assert.strictEqual(finance.cleanBill({ partyId: 's1', date: '2026-12-02', lines: [{ text: 'x', qty: 1, price: 1, account: '5110' }] }).bill.lines[0].account, '5110');
  const db = shop({ bills: [{ id: 'b2', partyId: 's1', date: '2026-12-02', createdAt: at('2026-12-02'), total: bill.total, lines: bill.lines }] });
  const b = ledger.build(db);
  // 30 + 100 + 10 + 20 = 160.
  assert.deepStrictEqual(linesOf(b, 'bill-b2'), ['5110:30/0', '5100:100/0', '5150:10/0', '5110:20/0', '2100:0/160#s1']);
  assert.deepStrictEqual(b.entries.find((e) => e.id === 'bill-b2').lines.map((l) => l.flag || ''), ['', '', '', 'noKind', '']);
});

test('a use posts its kind\'s cost: a blank Dr 5100 / Cr 1310, a production supply Dr 5110 / Cr 1330, packaging Dr 5150 / Cr 1340', () => {
  const db = billedShop();
  stock.consume(db, { materialId: 'tee', qty: 2, kind: 'use', date: '2026-12-03', at: at('2026-12-03'), id: 'u-tee' });
  stock.consume(db, { materialId: 'film', qty: 1, kind: 'use', date: '2026-12-03', at: at('2026-12-03', 11), id: 'u-film' });
  stock.consume(db, { materialId: 'box', qty: 4, kind: 'use', date: '2026-12-03', at: at('2026-12-03', 12), id: 'u-box', note: 'bulk:packing' });
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'sm-u-tee'), ['5100:180/0', '1310:0/180']);
  assert.deepStrictEqual(linesOf(b, 'sm-u-film'), ['5110:40/0', '1330:0/40']);
  assert.deepStrictEqual(linesOf(b, 'sm-u-box'), ['5150:12/0', '1340:0/12']);
  // A ready-made piece (only a returned made item, owner 3 Dec evening): stock 1345, used 5100.
  const old = billedShop();
  // (A ready-made piece is one a customer returned and Management kept: `returned` says so, src/warehouse.js W-95.)
  old.materials.push({ id: 'cup', name: 'Ready cup', unit: 'piece', kind: 'ready', returned: { noteId: 'rt-0', orderNo: 'POD-0', itemId: 'i0' } });
  stock.addLot(old, { materialId: 'cup', qty: 1, unitCost: 60, date: '2026-12-02', source: 'count', at: at('2026-12-02', 9), id: 'l-cup' });
  stock.consume(old, { materialId: 'cup', qty: 1, kind: 'use', date: '2026-12-03', at: at('2026-12-03'), id: 'u-cup' });
  const ob = ledger.build(old);
  assert.deepStrictEqual(linesOf(ob, 'sm-u-cup'), ['5100:60/0', '1345:0/60']);
  assert.strictEqual(ledger.chart(old).find((a) => a.code === '1345').name.ar, 'منتجات جاهزة (مرتجعة)');
});

/** A T-shirt order shipped on the 6th: its blank 95 from stock, printed at a DTG printer for 70. */
function returnShop() {
  const db = shop();
  db.materials.push({ id: 'tee-ready', name: 'Printed tee (returned)', unit: 'piece', kind: 'ready', returned: { noteId: 'rt-1', orderNo: 'POD-1', itemId: 'i1' } });
  stock.addLot(db, { materialId: 'tee', qty: 3, unitCost: 95, date: '2026-12-02', source: 'count', at: at('2026-12-02', 9), id: 'l-tee' });
  const order = (id, no, itemId, extra = {}) => ({ id, number: no, createdAt: at('2026-12-03'), customer: { name: 'Mona' }, subtotal: 300, discount: 0, shipping: 0, total: 300,
    payment: { method: 'wallet', status: 'paid', amount: 300, paidAt: at('2026-12-03'), received: [{ id: `r-${id}`, amount: 300, at: at('2026-12-03') }] },
    items: [{ id: itemId, productId: 'tee', price: 300, status: 'shipped', ...(extra.item || {}) }], ...(extra.order || {}) });
  db.orders = [order('o1', 'POD-1', 'i1', { order: { shipment: { shippedAt: at('2026-12-06') } } })];
  stock.consume(db, { materialId: 'tee', qty: 1, kind: 'use', date: '2026-12-04', at: at('2026-12-04'), id: 'u1', itemId: 'i1', orderNo: 'POD-1' });
  db.jobCharges = [{ id: 'j1', partyId: 'h-h1', itemId: 'i1', amount: 70, priced: true, date: '2026-12-04' }];
  return { db, order };
}

test('a made item a customer returns and Management keeps: into 1345 at its full cost, mirroring its postings (blank 95 + DTG 70 = 165)', () => {
  const { db } = returnShop();
  assert.deepStrictEqual(ledger.itemCostLines(db, 'i1'), { total: 165, lines: [{ account: '5100', amount: 95 }, { account: '5200', amount: 70 }] });
  // Kept: a ready-made piece at 165 (the warehouse writes the lot).
  stock.addLot(db, { materialId: 'tee-ready', qty: 1, unitCost: 165, date: '2026-12-10', source: 'readyReturn', at: at('2026-12-10'), id: 'l-back' });
  Object.assign(db.stockLots.find((l) => l.id === 'l-back'), { itemId: 'i1', orderNo: 'POD-1' });
  const b = ledger.build(db);
  // By hand: Dr 1345 165 / Cr 5100 95 (its blank) / Cr 5200 70 (the printer's charge).
  assert.deepStrictEqual(linesOf(b, 'rr-l-back'), ['1345:165/0', '5100:0/95', '5200:0/70']);
  assert.deepStrictEqual(['1345', '5100', '5200'].map((c) => bal(b, c)), [165, 0, 0], 'its cost is stock again, no longer spent');
  assert.ok(ledger.trialBalance(b).balanced);
  // Given lines win (what the warehouse saved), a rounding gap to 5100.
  db.stockLots.find((l) => l.id === 'l-back').costLines = [{ account: '5100', amount: 95 }, { account: '5200', amount: 69.99 }];
  assert.deepStrictEqual(linesOf(ledger.build(db), 'rr-l-back'), ['1345:165/0', '5100:0/95', '5200:0/69.99', '5100:0/0.01']);
});

test('a kept ready-made piece used for a matching new order: Cr 1345 / Dr 1320, then 5100 when it ships; given as a gift: Dr 5500', () => {
  const { db, order } = returnShop();
  stock.addLot(db, { materialId: 'tee-ready', qty: 2, unitCost: 165, date: '2026-12-10', source: 'readyReturn', at: at('2026-12-10'), id: 'l-back' });
  Object.assign(db.stockLots.find((l) => l.id === 'l-back'), { itemId: 'i1', orderNo: 'POD-1', costLines: [{ account: '5100', amount: 190 }, { account: '5200', amount: 140 }] });
  db.orders.push(order('o2', 'POD-2', 'i2', { order: { shipment: { shippedAt: at('2026-12-14') } } }));
  stock.consume(db, { materialId: 'tee-ready', qty: 1, kind: 'use', date: '2026-12-12', at: at('2026-12-12'), id: 'u2', itemId: 'i2', orderNo: 'POD-2' });
  stock.consume(db, { materialId: 'tee-ready', qty: 1, kind: 'use', date: '2026-12-12', at: at('2026-12-12', 11), id: 'u3', itemId: 'x9', note: 'gift' });
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'sm-u2'), ['1320:165/0', '1345:0/165']);
  assert.deepStrictEqual(linesOf(b, 'sm-u2-done'), ['5100:165/0', '1320:0/165']);
  assert.deepStrictEqual(linesOf(b, 'sm-u3'), ['5500:165/0', '1345:0/165']);
  assert.strictEqual(bal(b, '1345'), 0);
  assert.ok(ledger.trialBalance(b).balanced);
  // The profit report: the kept piece's cost comes back on its day, and the new order counts it as its piece.
  const r = accounting.report({ orders: db.orders, costs: {}, expenses: [], settings: {}, from: '2026-12-01', to: '2026-12-31', jobCharges: db.jobCharges, stockMoves: db.stockMoves, stockLots: db.stockLots, materials: db.materials, recipes: {} });
  assert.strictEqual(r.totals.readyBack, 330, '2 × 165');
  assert.strictEqual(r.orders.find((o) => o.number === 'POD-2').items[0].costParts.blank, 165);
});

test('Management decides «هالك» for a returned made item: its cost moves to 5400 (no 1345)', () => {
  const { db } = returnShop();
  db.stockNotes = [{ id: 'n1', type: 'return', no: 'RT-0001', itemId: 'i1', orderNo: 'POD-1', date: '2026-12-10', at: at('2026-12-10'), status: 'done', lines: [{ to: 'waste', made: true, qty: 1 }] }];
  const b = ledger.build(db);
  // By hand: Dr 5400 165 / Cr 5100 95 / Cr 5200 70.
  assert.deepStrictEqual(linesOf(b, 'rw-n1-0'), ['5400:165/0', '5100:0/95', '5200:0/70']);
  assert.strictEqual(bal(b, '1345'), 0);
  assert.ok(ledger.trialBalance(b).balanced);
  // An older return note's waste line (not a made item) makes nothing, as before.
  db.stockNotes[0].lines[0].made = false;
  assert.ok(!ledger.build(db).entries.some((e) => e.id.startsWith('rw-')));
});

test('production supplies handed to a printer or workshop: spent that day, Dr 5110 / Cr 1330, named after the house (owner\'s answer 1, #202)', () => {
  const db = billedShop();
  // (As the warehouse records it: a 'use' move with the house, of a stock item of kind 'supply'.)
  Object.assign(stock.consume(db, { materialId: 'film', qty: 2, kind: 'use', date: '2026-12-04', at: at('2026-12-04'), id: 'u-house' }), { houseId: 'h1' });
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'sm-u-house'), ['5110:80/0', '1330:0/80']);
  const e = b.entries.find((x) => x.id === 'sm-u-house');
  assert.strictEqual(e.date, '2026-12-04');
  assert.strictEqual(e.source.houseId, 'h1');
  assert.match(e.memo.ar, /^مستلزمات إنتاج اتصرفت لـمطبعة النور: DTF film$/);
  assert.strictEqual(bal(b, '1330'), 120, '200 bought − 80 handed over');
});

test('1300 «المخزون» is the group: its balance = 1310 + 1330 + 1340; the balance sheet shows it once with its kinds under it; its ledger opens every line', () => {
  const db = billedShop();
  stock.consume(db, { materialId: 'tee', qty: 2, kind: 'use', date: '2026-12-03', at: at('2026-12-03'), id: 'u-tee' });
  const b = ledger.build(db);
  // By hand: 1310 = 900 − 180 = 720; 1330 = 200; 1340 = 60; 1300 = 720 + 200 + 60 = 980.
  assert.deepStrictEqual(['1310', '1330', '1340', '1300'].map((c) => bal(b, c)), [720, 200, 60, 980]);
  const bs = ledger.balanceSheet(b, {});
  assert.deepStrictEqual(bs.assets.filter((r) => r.code.startsWith('13')).map((r) => [r.code, r.amount, Boolean(r.group), r.parent || '']), [['1300', 980, true, ''], ['1310', 720, false, '1300'], ['1330', 200, false, '1300'], ['1340', 60, false, '1300']]);
  assert.ok(bs.balanced, 'counted once: what we have = what we owe + the partners');
  const tb = ledger.trialBalance(b);
  assert.ok(tb.balanced && !tb.rows.some((r) => r.code === '1300'), 'the trial balance lists the accounts lines are posted to');
  const g = ledger.accountLedger(b, '1300');
  assert.deepStrictEqual([g.closing, g.lines.length, g.account.group], [980, 4, true]);
  assert.deepStrictEqual(g.lines.map((l) => l.account), ['1310', '1330', '1340', '1310']);
  // The chart: the group first, its kinds under it, then 1320.
  const codes = ledger.chart(db).map((a) => a.code).filter((c) => c.startsWith('13'));
  assert.deepStrictEqual(codes, ['1300', '1310', '1330', '1340', '1345', '1320', '1350']);
  assert.ok(ledger.chart(db).find((a) => a.code === '1300').group);
});

test('an old entry typed by hand to 1300 keeps working: it stays on 1300, inside the group; a new one must name a kind\'s account', () => {
  const db = billedShop();
  db.books.manual = [{ id: 'old', date: '2026-12-02', memo: 'Stock found', createdAt: at('2026-12-02'), lines: [{ account: '1300', debit: 50, credit: 0 }, { account: '3300', debit: 0, credit: 50 }] }];
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'man-old'), ['1300:50/0', '3300:0/50']);
  // 900 + 200 + 60 bought + 50 typed = 1210.
  assert.strictEqual(bal(b, '1300'), 1210);
  const tb = ledger.trialBalance(b);
  const row = tb.rows.find((r) => r.code === '1300');
  assert.deepStrictEqual([row.debit, row.name.ar], [50, 'المخزون: قيود قبل التقسيم حسب النوع']);
  assert.ok(tb.balanced);
  const bs = ledger.balanceSheet(b, {});
  assert.deepStrictEqual(bs.assets.filter((r) => r.code === '1300').map((r) => [r.amount, Boolean(r.own)]), [[1210, false], [50, true]]);
  assert.ok(bs.balanced);
  assert.strictEqual(ledger.cleanManual(db, { date: '2026-12-05', memo: 'x', lines: [{ account: '1300', debit: 10 }, { account: '3300', credit: 10 }] }).error, 'badAccount');
  assert.ok(ledger.cleanManual(db, { date: '2026-12-05', memo: 'x', lines: [{ account: '1330', debit: 10 }, { account: '3300', credit: 10 }] }).manual);
  assert.strictEqual(ledger.cleanOpening(db, { other: [{ account: '1300', amount: 5, side: 'debit' }] }).error, 'badOpening');
});

test('the worked-out opening is per kind: stock held before the start day on 1310 / 1330 / 1340', () => {
  const db = billedShop();
  db.books.startDate = '2026-12-10';
  const b = ledger.build(db);
  assert.deepStrictEqual(b.auto, { 1310: 900, 1330: 200, 1340: 60 });
  // (The supplier's 1,160 is typed by Management, as before: until then the opening says what is missing.)
  assert.strictEqual(ledger.openingCheck(db, [], b.auto).diff, 1160);
  assert.ok(ledger.openingCheck(db, [{ account: '2100', amount: 1160, side: 'credit', party: 's1' }], b.auto).balanced);
});

test('old «خامات» expenses still read: on 5100 as «خامات سادة»; «مستلزمات إنتاج» is its own type on 5110', () => {
  const db = shop({ expenses: [
    { id: 'e1', date: '2026-12-03', amount: 400, category: 'materials', placeId: 'cash', createdAt: at('2026-12-03') },
    { id: 'e2', date: '2026-12-03', amount: 150, category: 'supplies', placeId: 'cash', createdAt: at('2026-12-03') },
    { id: 'e3', date: '2026-12-03', amount: 70, category: 'blanks', placeId: 'cash', createdAt: at('2026-12-03') },
  ] });
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'exp-e1'), ['5100:400/0', '1101:0/400']);
  assert.deepStrictEqual(linesOf(b, 'exp-e2'), ['5110:150/0', '1101:0/150']);
  assert.deepStrictEqual(linesOf(b, 'exp-e3'), ['5100:70/0', '1101:0/70']);
  assert.strictEqual(b.entries.find((e) => e.id === 'exp-e1').memo.ar, 'مصروف: خامات سادة');
  assert.strictEqual(ledger.categoryOf(db, 'materials').id, 'blanks');
  assert.deepStrictEqual(ledger.DEFAULT_CATEGORIES.filter((c) => ['blanks', 'supplies', 'materials'].includes(c.id)).map((c) => [c.id, c.code, c.name.ar]), [['blanks', '5100', 'خامات سادة'], ['supplies', '5110', 'مستلزمات إنتاج']]);
  // A saved list from before: «خامات» becomes «خامات سادة» with «مستلزمات إنتاج» after it; Management's other types stay.
  const saved = [{ id: 'rent', code: '6100', name: { en: 'Rent', ar: 'إيجار' } }, { id: 'materials', code: '5100', name: { en: 'Materials', ar: 'خامات' }, monthly: { amount: 100, day: 5 } }, { id: 'other', code: '6950', name: { en: 'Other', ar: 'أخرى' } }];
  const cats = ledger.categoriesOf({ expenseCategories: saved });
  assert.deepStrictEqual(cats.map((c) => [c.id, c.code]), [['rent', '6100'], ['blanks', '5100'], ['supplies', '5110'], ['other', '6950']]);
  assert.deepStrictEqual(cats[1].monthly, { amount: 100, day: 5 }, 'its monthly amount kept');
  // Saving the list as an old screen sends it: 'materials' is 'blanks'.
  const { list } = ledger.cleanCategories({ expenseCategories: saved }, [{ id: 'rent', name: { en: 'Rent', ar: 'إيجار' } }, { id: 'materials', name: { en: 'Blanks', ar: 'خامات سادة' } }, { id: 'supplies', name: { en: 'Production supplies', ar: 'مستلزمات إنتاج' } }, { id: 'other', name: { en: 'Other', ar: 'أخرى' } }]);
  assert.deepStrictEqual(list.map((c) => [c.id, c.code, Boolean(c.archived)]), [['rent', '6100', false], ['blanks', '5100', false], ['supplies', '5110', false], ['other', '6950', false]]);
  // An expense sent by an old screen with 'materials': «خامات سادة».
  assert.strictEqual(accounting.cleanExpense({ date: '2026-12-03', amount: 10, category: 'materials' }, { categories: ['blanks', 'supplies', 'other'] }).expense.category, 'blanks');
  assert.strictEqual(accounting.cleanExpense({ date: '2026-12-03', amount: 10, category: 'supplies' }, { categories: ['blanks', 'supplies', 'other'] }).expense.category, 'supplies');
});

test('a piece\'s «الخامة السادة» is its blank only: a supply moved on the item (old data) is its own part', () => {
  const c = accounting.itemCost({ tee: { blank: 80, printFirst: 50, printExtra: 0, other: 5 } }, { productId: 'tee', sides: [{}] }, undefined, { blank: 95, supply: 12, packaging: 0, hasBlank: true });
  // By hand: blank 95 (from stock, not the typed 80) + print 50 + other 5 + supply 12 = 162.
  assert.deepStrictEqual([c.blank, c.supply, c.print, c.other, c.total, c.source], [95, 12, 50, 5, 162, 'stock']);
  // A number is a blank's cost, as before.
  assert.deepStrictEqual([accounting.itemCost({}, { productId: 'x', sides: [] }, undefined, 30).blank], [30]);
  // Only a supply moved, no blank: the typed blank stays the piece's blank.
  const s = accounting.itemCost({ tee: { blank: 80 } }, { productId: 'tee', sides: [] }, undefined, { blank: 0, supply: 12, packaging: 0, hasBlank: false });
  assert.deepStrictEqual([s.blank, s.supply, s.total], [80, 12, 92]);
});

test('profit: «مستلزمات إنتاج اتصرفت» is its own line for the period, and «مستلزمات إنتاج» expenses come off the profit', () => {
  const db = billedShop();
  const o = { id: 'o1', number: 'POD-1', createdAt: at('2026-12-03'), customer: { name: 'Mona' }, subtotal: 600, discount: 0, shipping: 0, total: 600, actualShipping: 0,
    payment: { method: 'wallet', status: 'paid', amount: 600, received: [{ amount: 600 }] },
    items: [{ id: 'i1', productId: 'tee', productName: { en: 'Tee', ar: 'تيشيرت' }, price: 600, status: 'shipped', sides: [{}] }] };
  db.orders = [o];
  stock.consume(db, { materialId: 'tee', qty: 2, kind: 'use', date: '2026-12-03', at: at('2026-12-03'), id: 'u-tee', itemId: 'i1', orderNo: 'POD-1' });
  stock.consume(db, { materialId: 'film', qty: 1, kind: 'use', date: '2026-12-03', at: at('2026-12-03', 11), id: 'u-film-item', itemId: 'i1', orderNo: 'POD-1' });
  Object.assign(stock.consume(db, { materialId: 'film', qty: 2, kind: 'use', date: '2026-12-04', at: at('2026-12-04'), id: 'u-house' }), { houseId: 'h1' });
  stock.consume(db, { materialId: 'box', qty: 4, kind: 'use', date: '2026-12-04', at: at('2026-12-04', 11), id: 'u-box', note: 'bulk:packing' });
  // Given back by the printer: half a metre of film, at 40.
  stock.addLot(db, { materialId: 'film', qty: 0.5, unitCost: 40, date: '2026-12-05', source: 'houseBack', at: at('2026-12-05'), id: 'l-back' });
  db.expenses = [
    { id: 'e1', date: '2026-12-03', amount: 150, category: 'supplies', placeId: 'cash' },
    { id: 'e2', date: '2026-12-03', amount: 400, category: 'materials', placeId: 'cash' },
    { id: 'e3', date: '2026-12-03', amount: 1000, category: 'rent', placeId: 'cash' },
  ];
  const r = accounting.report({ orders: db.orders, costs: { tee: { blank: 80, printFirst: 0, other: 0 } }, expenses: db.expenses, settings: {}, from: '2026-12-01', to: '2026-12-31', stockMoves: db.stockMoves, stockLots: db.stockLots, materials: db.materials, recipes: {} });
  const it = r.orders[0].items[0];
  // The piece: blank 2 × 90 = 180 from stock; the film moved on it (old data) 40, its own part; total 220.
  assert.deepStrictEqual([it.costParts.blank, it.costParts.supply, it.cost], [180, 40, 220]);
  const t = r.totals;
  // By hand: supplies used = 2 m to the printer × 40 = 80, less 0.5 m back × 40 = 20 → 60 (the film on the item is in its cost).
  assert.strictEqual(t.suppliesUsed, 60);
  // Expenses that come off: rent 1000 + supplies 150 = 1150; the old «خامات» 400 is «خامات سادة», already in the orders.
  assert.deepStrictEqual([t.expenses, t.expensesInOrders], [1150, 400]);
  assert.deepStrictEqual(r.expenses.map((e) => [e.category, Boolean(e.inOrders)]).sort(), [['blanks', true], ['rent', false], ['supplies', false]]);
  // Net, by hand: revenue 600 − item cost 220 − shipping 0 = gross 380; − supplies used 60 − expenses 1150 = −830.
  assert.deepStrictEqual([t.grossProfit, t.netProfit], [380, -830]);
  // The CSV says it on its own line.
  assert.match(accounting.reportCsv(r, null, { lang: 'ar' }), /مستلزمات إنتاج اتصرفت,60/);
  assert.match(accounting.reportCsv(r, null, { lang: 'en' }), /Production supplies used,60/);
  // Without the stock items given (an old caller), every use is the piece's blank, as before; no supplies line.
  const old = accounting.report({ orders: db.orders, costs: {}, expenses: [], settings: {}, from: '2026-12-01', to: '2026-12-31', stockMoves: db.stockMoves, stockLots: db.stockLots });
  assert.deepStrictEqual([old.orders[0].items[0].costParts.blank, old.totals.suppliesUsed], [220, 0]);
});

test('the books still balance on the mixed shop: every entry, the trial balance zero and the balance sheet', () => {
  const db = billedShop();
  db.orders = [{ id: 'o1', number: 'POD-1', createdAt: at('2026-12-03'), customer: { name: 'Mona' }, subtotal: 600, discount: 0, shipping: 50, total: 650,
    payment: { method: 'wallet', status: 'paid', amount: 650, paidAt: at('2026-12-03'), received: [{ id: 'r1', amount: 650, at: at('2026-12-03') }] }, shipment: { shippedAt: at('2026-12-06') },
    items: [{ id: 'i1', productId: 'tee', price: 600, status: 'shipped' }] }];
  stock.consume(db, { materialId: 'tee', qty: 2, kind: 'use', date: '2026-12-03', at: at('2026-12-03'), id: 'u-tee', itemId: 'i1', orderNo: 'POD-1' });
  Object.assign(stock.consume(db, { materialId: 'film', qty: 2, kind: 'use', date: '2026-12-04', at: at('2026-12-04'), id: 'u-house' }), { houseId: 'h1' });
  stock.consume(db, { materialId: 'box', qty: 1, kind: 'waste', date: '2026-12-04', at: at('2026-12-04', 11), id: 'w-box' });
  stock.countStock(db, { materialId: 'film', counted: 2, date: '2026-12-05', at: at('2026-12-05'), id: 'c-film' });
  const mv = stock.consume(db, { materialId: 'tee', qty: 1, kind: 'return', date: '2026-12-05', at: at('2026-12-05', 11), id: 'ret' });
  db.supReturns = [{ id: 'sr1', partyId: 's1', amount: 85, date: '2026-12-05', moveId: mv.id, materialId: 'tee', qty: 1 }];
  db.expenses = [{ id: 'e1', date: '2026-12-03', amount: 150, category: 'supplies', placeId: 'cash' }, { id: 'e2', date: '2026-12-03', amount: 40, category: 'materials' }];
  const b = ledger.build(db);
  for (const e of b.entries) assert.ok(Math.abs(e.lines.reduce((n, l) => n + l.debit - l.credit, 0)) < 0.005, e.id);
  const tb = ledger.trialBalance(b);
  assert.ok(tb.balanced && tb.debit === tb.credit && tb.closingDebit === tb.closingCredit, JSON.stringify(tb));
  assert.ok(ledger.balanceSheet(b).balanced);
  assert.deepStrictEqual(linesOf(b, 'sr-sr1'), ['2100:85/0#s1', '1310:0/90', '5100:5/0'], 'a blank sent back: off 1310, the 5 lost to 5100');
  assert.deepStrictEqual(linesOf(b, 'sm-c-film-out'), ['5400:40/0', '1330:0/40'], 'a supply short at a count: 5400 off 1330');
  // The group = the stock's value (what the warehouse's report checks): the lots left, every kind.
  const value = Math.round(db.materials.reduce((n, m) => n + stock.stockOf(db, m.id).value, 0) * 100) / 100;
  assert.strictEqual(bal(b, '1300'), value);
});
