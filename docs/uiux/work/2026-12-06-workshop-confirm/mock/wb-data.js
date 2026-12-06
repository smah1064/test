// wb-: the sample data of ../ux-spec.md section 7 (all made up: makers, orders by number, no customer). "Today" is Tuesday
// 8 Dec 2026, 10:30 am Cairo (UTC+2). Times below are UTC. Used as the local copy's answer to /api/admin/house-jobs and /today.
const Z = (day, hm) => `${day}T${hm}:00.000Z`;
const H = {
  amal: { id: 'h-amal', name: 'مطبعة الأمل', whatsapp: '201000000011', notes: '', onTime: 92, avgDays: 2.1, kind: 'printer', price: 18, out: 5 },
  nada: { id: 'h-nada', name: 'ورشة الندى', whatsapp: '201000000012', notes: '', onTime: 88, avgDays: 2.4, kind: 'workshop', out: 2 },
  shorouk: { id: 'h-shorouk', name: 'مطبعة الشروق السريع', whatsapp: null, email: 'shorouk@example.com', notes: '', onTime: 80, avgDays: 3.2, kind: 'printer', out: 1 },
  badr: { id: 'h-badr', name: 'ورشة البدر', whatsapp: '201000000014', notes: '', onTime: 85, avgDays: 2.8, kind: 'workshop', price: 21, out: 2 }
};
const prod = (ar, en) => ({ ar, en });
const job = (o) => ({
  itemId: o.id, orderId: 'o' + o.id, orderNumber: o.no, customer: '', productName: prod(o.ar, o.en), color: null, size: null,
  quantities: null, pieces: o.qty, preview: null, status: 'queued', deliverBy: o.cust || null, late: 0, waitsSample: false,
  house: { houseId: o.h.id, houseName: o.h.name, step: o.step || 'sent', state: 'away', due: o.due, at: o.at, log: o.log || [], samples: [] }
});
const sent = (h, at, ch) => ({ kind: 'sent', at, by: 'التشغيل', channel: ch || 'whatsapp' });
const step = (st, at) => ({ kind: 'step', step: st, at, by: 'ورشة' });
const JOBS = [
  job({ id: 'J1', no: 'POD-1042', ar: 'أكواب', en: 'Mugs', qty: 24, h: H.shorouk, at: Z('2026-12-06', '12:00'), due: '2026-12-09', cust: '2026-12-10', log: [sent(H.shorouk, Z('2026-12-06', '12:00'), 'email')] }),
  job({ id: 'J10', no: 'POD-1047', ar: 'أكواب', en: 'Mugs', qty: 6, h: H.amal, at: Z('2026-12-08', '07:30'), due: '2026-12-10', cust: '2026-12-13', log: [sent(H.amal, Z('2026-12-08', '07:30'))] }),
  job({ id: 'J2', no: 'POD-1044', ar: 'كوسترات خشب', en: 'Wooden coasters', qty: 12, h: H.nada, at: Z('2026-12-07', '14:00'), due: '2026-12-10', cust: '2026-12-13', log: [sent(H.nada, Z('2026-12-07', '14:00'))] }),
  job({ id: 'J8', no: 'POD-1045', ar: 'ستيكرات', en: 'Stickers', qty: 200, h: H.amal, at: Z('2026-12-07', '09:00'), due: '2026-12-14', cust: '2026-12-15', log: [sent(H.amal, Z('2026-12-07', '09:00'))] }),
  job({ id: 'J9', no: 'POD-1046', ar: 'ميداليات مفاتيح', en: 'Keyrings', qty: 50, h: H.amal, at: Z('2026-12-07', '09:00'), due: '2026-12-14', cust: '2026-12-15', log: [sent(H.amal, Z('2026-12-07', '09:00'))] }),
  job({ id: 'J4', no: 'POD-1043', ar: 'نوت بوك', en: 'Notebooks', qty: 30, h: H.amal, step: 'working', at: Z('2026-12-07', '09:00'), due: '2026-12-14', cust: '2026-12-15', log: [sent(H.amal, Z('2026-12-07', '09:00')), step('working', Z('2026-12-07', '13:00'))] }),
  job({ id: 'J11', no: 'POD-1048', ar: 'شنط قماش', en: 'Tote bags', qty: 20, h: H.badr, step: 'received', at: Z('2026-12-06', '08:00'), due: '2026-12-13', cust: '2026-12-15', log: [sent(H.badr, Z('2026-12-06', '08:00')), step('received', Z('2026-12-06', '10:00'))] }),
  job({ id: 'J3', no: 'POD-1040', ar: 'كروت شخصية', en: 'Business cards', qty: 500, h: H.nada, step: 'working', at: Z('2026-12-02', '10:00'), due: '2026-12-10', cust: '2026-12-13', log: [sent(H.nada, Z('2026-12-02', '10:00')), step('working', Z('2026-12-03', '13:00'))] }),
  job({ id: 'J5', no: 'POD-1039', ar: 'بوسترات', en: 'Posters', qty: 10, h: H.badr, step: 'working', at: Z('2026-12-06', '09:15'), due: '2026-12-09', cust: '2026-12-10', log: [sent(H.badr, Z('2026-12-06', '09:15'))] })
];
const J6 = job({ id: 'J6', no: 'POD-1038', ar: 'أكواب', en: 'Mugs', qty: 40, h: H.amal, step: 'received', at: Z('2026-12-07', '10:00'), due: '2026-12-09', cust: '2026-12-10', log: [sent(H.amal, Z('2026-12-07', '10:00'))] });
J6.waitsSample = true; J6.house.needsSample = true; J6.house.samples = [{ n: 1, at: Z('2026-12-07', '15:00') }];
JOBS.push(J6);
const STATE = {
  J1: { tone: 'red', reason: 'noAnswer' }, J10: { tone: 'grey' }, J2: { tone: 'amber' }, J8: { tone: 'amber', group: 'amal1' }, J9: { tone: 'amber', group: 'amal1' },
  J4: { tone: 'fine' }, J6: { tone: 'fine' }, J3: { tone: 'noNews', days: 3 }, J11: { tone: 'noNews', days: 1 }, J5: { tone: 'red', reason: 'cant', customer: true, theirDay: '2026-12-12' }
};
const HOUSES = Object.values(H).map((h) => ({ id: h.id, name: h.name, whatsapp: h.whatsapp, notes: h.notes, out: h.out, onTime: h.onTime, timed: 10, avgDays: h.avgDays, sentMonth: 6, redosMonth: 0 }));
module.exports = { H, JOBS, STATE, HOUSES, Z };
