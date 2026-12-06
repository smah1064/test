'use strict';

/**
 * «ابدأ الدفاتر من جديد» Start the books again (Management's decision 14, #142; plan §9; picture acc-8, the red zone).
 * Guide: docs/accounting/how-it-works.md, "src/acct-reset.js"; the reasons: decisions.md D-54.
 *
 * After testing and before the launch, Management wipes the test entries and enters the real opening balances. The
 * route (src/acct-routes.js POST /api/admin/books/start-again) makes a full backup first and stops if it fails; then,
 * in one write under the store's lock, `wipe(db)` empties exactly:
 *   A, the new books: `books` (a fresh start: no opening, no lock, no year closed; the receipt counters are kept so a
 *      number is never given twice, D-54), `monthlyDue`, `boxMoves`, `boxExpenses`, `manualReceipts`, `receiptPhotos`
 *      (and the route removes their files), `cheques`, `advances`, `payrolls`, `assets`;
 *   B, today's money screens' test entries: `cashMoves` (moves and counts), `expenses`, `bills`, `supPayments`,
 *      `supReturns`, `jobCharges` (and ni: the invoices matched to them, `houseInvoices`), `stockLots`, `stockMoves`, `stockCounts`, `billReads`, and (wh:) the warehouse's
 *      notes, `stockNotes` (their numbers' counters are kept), and the bills' «المورد هيبعت الباقي», `whBillWaits`.
 * Everything else is kept on purpose (KEEP): orders and their payments, customers, wallets, products, designs,
 * coupons, the team, settings, and the lists (materials, recipes, suppliers, printers & workshops, cash places,
 * employees, expense categories). The sub-boxes are kept but closed (their money moves are gone, so they are empty).
 * `test/acct-reset.test.js` lists every collection the code writes and fails if one is in neither list, so a
 * collection added later must be placed on purpose.
 */
const WIPE_A = ['books', 'monthlyDue', 'boxMoves', 'boxExpenses', 'manualReceipts', 'receiptPhotos', 'cheques', 'advances', 'payrolls', 'assets'];
// (wh: the warehouse's notes go with the stock records they made: «المخزن», docs/warehouse/.)
const WIPE_B = ['cashMoves', 'expenses', 'bills', 'supPayments', 'supReturns', 'jobCharges', 'stockLots', 'stockMoves', 'stockCounts', 'billReads', 'stockNotes', 'whBillWaits', 'houseInvoices']; // ni: + printers' and workshops' invoices matched to their jobs (D-72), with the jobs. wh: + the bills' «المورد هيبعت الباقي» (W-76), with the bills
/** Kept on purpose, each with its reason (the every-key test reads this list). */
const KEEP = {
  orders: 'the orders and their payments (before the new start date they are not counted as sales)',
  customers: 'customers', wallets: 'customers\' wallet credit', designs: 'designs', skus: 'products', catalog: 'products',
  catalogLog: 'products', product: 'products', productHouses: 'products', productPrinters: 'products', productShoots: 'products',
  shotReads: 'product photos', coupons: 'coupons', staff: 'the team', revokedSessions: 'sign-ins', signedOut: 'sign-ins',
  approvals: 'the approvals\' history', teamReports: 'the team\'s reports to the tech team (#386)', teamReportNo: 'report numbers (#386)', nextOrderNumber: 'order numbers', nextFilmNumber: 'film numbers', orderId: 'order numbers',
  materials: 'the list of materials', recipes: 'recipes', parties: 'suppliers', printHouses: 'printers & workshops',
  housePrices: 'printers\' prices', houseFinishPrices: 'printers\' finish prices (#340)', groupHouses: 'printers & workshops', houseGroupsTidied: 'printers & workshops',
  billAliases: 'learned names on bills', billUnits: 'learned units on bills', cashPlaces: 'cash places',
  employees: 'employees', expenseCategories: 'expense categories', boxes: 'the sub-boxes (closed, empty)',
  accountSettings: 'settings', finSettings: 'settings', paySettings: 'settings', deliveryPrices: 'settings', pricing: 'settings',
  costs: 'settings', marketing: 'marketing', mkOccasions: 'marketing\'s seasons (occasions)', mkOccasionsGone: 'marketing\'s default seasons Management removed', preview: 'the private preview', takedowns: 'rights requests', shelves: 'the shop\'s shelves',
  cartoonCache: 'a cache', usage: 'usage counters', wordsKept: 'the words', version: 'the data version',
  // wh: «المخزن» (docs/warehouse/): the storekeeper's ticks, and the notes' counters (a number is never given twice).
  rolePerms: 'the roles\' ticks (the storekeeper\'s)', stockNoteNos: 'the warehouse notes\' numbers',
  // wh: «المخزن», phase 2 (several places, W-82): the places Management adds and names (a list, like the materials).
  whPlaces: 'the warehouse\'s places',
  // wh: stage 3: when each place became the sending place (was «مكان الإنتاج»; W-90 point 2), with the places.
  whProductionLog: 'when each place became the sending place',
};
const START_WORD = { ar: 'ابدأ من جديد', en: 'start again' };
/** The typed word, in either language (spaces and case don't matter). */
const wordOk = (w) => { const x = String(w || '').replace(/\s+/g, ' ').trim().toLowerCase(); return x === START_WORD.ar || x === START_WORD.en; };

/**
 * Wipe lists A and B; close the boxes; a fresh `books` (startDate as given or none). Returns what was removed per
 * collection ({ name: count }), for the activity line. Pure: the caller runs it inside store.mutate.
 */
function wipe(db, { startDate = null, at = new Date().toISOString(), by = null } = {}) {
  const removed = {};
  const count = (v) => (Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0);
  for (const k of [...WIPE_A, ...WIPE_B]) {
    if (k === 'books') continue;
    removed[k] = count(db[k]);
    delete db[k];
  }
  const old = db.books || {};
  db.books = { startDate: startDate || null, closedThrough: null, opening: null, manual: [], yearClosed: [], ...(old.receiptSeq ? { receiptSeq: old.receiptSeq } : {}), restartedAt: at, ...(by ? { restartedBy: by } : {}) };
  removed.books = 1;
  for (const b of db.boxes || []) if (!b.closedAt) b.closedAt = at;
  return removed;
}

module.exports = { WIPE_A, WIPE_B, KEEP, START_WORD, wordOk, wipe };
