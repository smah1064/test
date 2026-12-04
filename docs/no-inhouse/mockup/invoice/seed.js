'use strict';
// Seeds a throwaway shop (test/e2e/helpers.js startServer) with one printer, «مطبعة النور», and the jobs sent to it, for
// the pictures of docs/no-inhouse/plan.md §2 ("The printer's or workshop's invoice…") and §3.3 point 4. Nothing here
// touches the real site.
//
// The story ("today" is Thursday 3 Dec 2026; every number adds up, the pictures compute from JOBS below):
//  October's 6 jobs (2,980) were matched to their invoice no. 2610 and paid from the cash box on 5 Nov.
//  November's 9 jobs are open (not matched): 8 priced at their price list, 3,300 in all, and one redone free (their
//  mistake, N-3). December's 2 jobs (380) are open too, but after the invoice's period.
//  Their November invoice, no. 2741, says 3,450: 150 more than ours. The canvas went up: 450 on our list, 600 on theirs.
const crypto = require('crypto');

const NAME = { ar: 'مطبعة النور', en: 'Al Nour Print' };
/** Every job: [no, order, product ar, product en, size, method, pieces, sides, amount, day, redo]. */
const JOBS = [
  // October (matched to invoice 2610)
  ['o1', 1338, 'تيشيرت قطن كلاسيك', 'Classic cotton T-shirt', 'M', 'dtf', 12, 1, 720, '2026-10-06'],
  ['o2', 1342, 'مج سيراميك أبيض', 'White ceramic mug', '11oz', 'sublimation', 30, 1, 600, '2026-10-11'],
  ['o3', 1349, 'دعوات عيد ميلاد', 'Birthday invitations', 'A6 × 50', 'paper', 1, 1, 350, '2026-10-15'],
  ['o4', 1355, 'هودي', 'Hoodie', 'L', 'dtf', 5, 2, 650, '2026-10-20'],
  ['o5', 1361, 'ستيكرز', 'Stickers', 'A4 × 20', 'paper', 1, 1, 190, '2026-10-24'],
  ['o6', 1366, 'مج سحري', 'Magic mug', '11oz', 'sublimation', 15, 1, 470, '2026-10-29'],
  // November (open: the invoice's period)
  ['n1', 1384, 'تيشيرت قطن كلاسيك', 'Classic cotton T-shirt', 'M', 'dtf', 10, 1, 650, '2026-11-03'],
  ['n2', 1391, 'مج سيراميك أبيض', 'White ceramic mug', '11oz', 'sublimation', 24, 1, 480, '2026-11-06'],
  ['n3', 1397, 'دعوات عيد ميلاد', 'Birthday invitations', 'A6 × 50', 'paper', 1, 1, 350, '2026-11-09'],
  ['n4', 1402, 'تيشيرت أطفال', 'Kids T-shirt', '8Y', 'dtf', 6, 1, 300, '2026-11-12'],
  ['n5', 1405, 'لوحة كانفاس', 'Canvas print', '40×60', 'canvas', 1, 1, 450, '2026-11-15'],
  ['n6', 1410, 'هودي', 'Hoodie', 'XL', 'dtf', 4, 2, 520, '2026-11-18'],
  ['n7', 1413, 'مج سحري', 'Magic mug', '11oz', 'sublimation', 12, 1, 360, '2026-11-21'],
  ['n8', 1416, 'ستيكرز', 'Stickers', 'A4 × 20', 'paper', 1, 1, 190, '2026-11-25'],
  ['n9', 1384, 'تيشيرت قطن كلاسيك', 'Classic cotton T-shirt', 'M', 'dtf', 2, 1, 0, '2026-11-27', true],
  // December (open, after the invoice's period)
  ['d1', 1426, 'تيشيرت قطن كلاسيك', 'Classic cotton T-shirt', 'L', 'dtf', 4, 1, 260, '2026-12-01'],
  ['d2', 1431, 'مج سيراميك أبيض', 'White ceramic mug', '11oz', 'sublimation', 6, 1, 120, '2026-12-02'],
].map(([no, order, ar, en, size, method, pieces, sides, amount, day, redo]) => ({ no, order, ar, en, size, method, pieces, sides, amount, day, redo: Boolean(redo) }));
const OCT_INVOICE = { no: '2610', total: 2980, paid: '2026-11-05' };
const NOV_INVOICE = { no: '2741', total: 3450, day: '2026-11-30' };

async function seed(srv, lang) {
  const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const house = await (await post('/api/admin/houses', { name: NAME[lang], whatsapp: '01112223344' }, { Authorization: `Bearer ${token}` })).json();
  if (!house.id) throw new Error(JSON.stringify(house));
  const partyId = `h-${house.id}`;
  srv.store.mutate((db) => {
    db.jobCharges ||= [];
    for (const j of JOBS) {
      db.jobCharges.push({
        id: `job-${j.no}`, partyId, houseId: house.id, itemId: null, orderId: null, orderNo: j.order, date: j.day, amount: j.amount, priced: true,
        text: `${lang === 'ar' ? j.ar : j.en} ${j.size}`, productId: 'x', sides: j.sides, pieces: j.pieces, process: j.method,
        ...(j.redo ? { redo: true } : {}), createdAt: `${j.day}T09:30:00.000Z`, byName: lang === 'ar' ? 'أحمد فوزي' : 'Ahmed Fawzy',
      });
    }
    db.supPayments ||= [];
    db.supPayments.push({ id: crypto.randomUUID(), partyId, amount: OCT_INVOICE.total, date: OCT_INVOICE.paid, placeId: 'cash', createdAt: `${OCT_INVOICE.paid}T12:00:00.000Z`, note: lang === 'ar' ? `فاتورة ${OCT_INVOICE.no}` : `Invoice ${OCT_INVOICE.no}` });
  });
  return { house, partyId, token };
}

module.exports = { seed, JOBS, NAME, OCT_INVOICE, NOV_INVOICE };
