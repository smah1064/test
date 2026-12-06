'use strict';

// #286 (approved design, cards 4, 21 and 23): several pieces of one order ticked in «الإنتاج» and sent together to one
// printer or workshop: one WhatsApp message (the order once, then «الشغلانة ١ من ٢»… each with its own files), one day,
// one sample tick, one hand-over slip for all their blanks. All or nothing; WhatsApp only for now. Since #286 S1
// (Management's yes, 5 Dec): pieces of several orders too, in ascending order number, each order under its own line.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const dispatch = require('../src/dispatch');
const stock = require('../src/stock');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
let owner;
let houseId;
let mailHouse;
let mat;
let vid;
const call = async (url, method = 'GET', body, token = owner) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const db = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function mugDesign(text) {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text }] } } } })).json();
  for (const name of r.files) {
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52);
    assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data })).status, 204);
  }
  assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  return r.id;
}
/** An order of `n` mugs: its items' ids and its number. */
async function order(n) {
  const ids = [];
  for (let i = 0; i < n; i += 1) ids.push(await mugDesign(`Hi ${i}`));
  const q = await (await post('/api/cart/quote', { designIds: ids })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: ids, expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const j = await o.json();
  return { items: j.items.map((x) => x.id), number: j.number };
}
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const batch = (itemIds, extra = {}) => call('/api/admin/items/send-batch', 'POST', { pieces: itemIds.map((itemId) => ({ itemId, formats: ['pdf'] })), houseId, channel: 'whatsapp', due: today(), ...extra });
const itemOf = (id) => db().orders.flatMap((o) => o.items).find((i) => i.id === id);

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-send-batch-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  houseId = (await call('/api/admin/houses', 'POST', { name: 'Al Nour', whatsapp: '01012345678' })).json.id;
  mailHouse = (await call('/api/admin/houses', 'POST', { name: 'Mail Only', email: 'print@example.com' })).json.id;
  const sup = (await call('/api/admin/parties', 'POST', { name: 'Mugs Co' })).json.id;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', suppliers: [{ partyId: sup, price: 36 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  vid = item.json.item.lines.find((l) => l.colorId === 'white').id;
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] })).status, 200);
  assert.strictEqual((await call('/api/admin/warehouse/opening', 'POST', { lines: item.json.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 10 : 0, unitCost: 36 })) })).status, 200);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('the message: the order once, then each piece «القطعة ١ من ٢» with its own files; the single message unchanged', () => {
  const o = { number: 'EB-1001', items: [{ position: 1 }, { position: 2 }], delivery: { speed: 'normal' } };
  const piece = (n) => ({ item: { productName: { en: `Mug ${n}`, ar: `مج ${n}` }, position: n, quantity: 1, options: {} }, design: {}, files: [{ label: `file-${n}.pdf`, url: `https://x/${n}` }] });
  const ar = dispatch.whatsappTextMany({ house: { name: 'النور' }, order: o, pieces: [piece(1), piece(2)], note: 'بسرعة', lang: 'ar', expires: '2026-12-12T00:00:00Z', due: '2026-12-07', needsSample: true });
  assert.match(ar, /\*الطلب:\* EB-1001، شغلانتين/); // (#358: a ticked row is a «شغلانة»)
  // #345: a « · » beside Arabic-Indic digits reads as «٠» («٣ · قطع» as «٣٠ قطع»): never one in the Arabic message.
  const three = dispatch.whatsappTextMany({ house: { name: 'النور' }, order: o, pieces: [piece(1), piece(2), piece(3)], note: '', lang: 'ar', expires: '2026-12-12T00:00:00Z', due: '2026-12-07' });
  assert.match(three, /\*الطلب:\* EB-1001، ٣ شغلانات/);
  for (const msg of [ar, three]) assert.doesNotMatch(msg, /[\u0660-\u0669]\s*·|·\s*[\u0660-\u0669]/, 'no « · » next to an Arabic-Indic digit');
  assert.match(ar, /\*الشغلانة ١ من ٢: مج ١\*/);
  assert.match(ar, /\*الشغلانة ٢ من ٢: مج ٢\*/);
  assert.ok(ar.indexOf('file-1.pdf') < ar.indexOf('الشغلانة ٢ من ٢') && ar.indexOf('file-2.pdf') > ar.indexOf('الشغلانة ٢ من ٢'), 'each piece with its own files');
  assert.strictEqual(ar.match(/EB-1001/g).length, 1, 'the order said once');
  assert.match(ar, /بسرعة/);
  assert.match(ar, /عينة الأول/);
  const en = dispatch.whatsappTextMany({ house: { name: 'Nour' }, order: o, pieces: [piece(1), piece(2), piece(3)], note: '', lang: 'en', expires: '2026-12-12T00:00:00Z', due: '2026-12-07' });
  assert.match(en, /\*Order:\* EB-1001 · 3 jobs/);
  assert.match(en, /\*Job 3 of 3: Mug 3\*/);
  assert.doesNotMatch(en, /Sample first/);
});

test('refused: one piece, the e-mail way, no day; nothing sent', async () => {
  const a = await order(2);
  const b = await order(1);
  let r = await batch([a.items[0]]);
  assert.strictEqual(r.status, 400, r.text);
  r = await batch([a.items[0], a.items[0]]);
  assert.strictEqual(r.status, 400, 'the same piece twice is one piece');
  r = await batch(a.items, { channel: 'email', houseId: mailHouse });
  assert.strictEqual(r.status, 400, r.text);
  assert.match(r.json.error, /WhatsApp|واتساب/);
  r = await batch(a.items, { due: '' });
  assert.strictEqual(r.status, 400, r.text);
  for (const id of [...a.items, ...b.items]) {
    assert.strictEqual(itemOf(id).status, 'queued');
    assert.strictEqual((itemOf(id).sends || []).length, 0);
  }
});

test('all or nothing: one piece already at a printer, the other is not sent either', async () => {
  const a = await order(2);
  const one = await call(`/api/admin/items/${a.items[0]}/send`, 'POST', { houseId, channel: 'whatsapp', due: today(), formats: ['pdf'] });
  assert.strictEqual(one.status, 200, one.text);
  const r = await batch(a.items);
  assert.strictEqual(r.status, 409, r.text);
  assert.match(r.json.error, /on its own/);
  assert.strictEqual(itemOf(a.items[1]).status, 'queued');
  assert.strictEqual((itemOf(a.items[1]).sends || []).length, 0);
});

test('sent together: one WhatsApp message, each piece at the printer with its own send, charge and trip', async () => {
  const a = await order(3);
  const r = await batch(a.items, { note: 'Handle with care', needsSample: true });
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.status, 'opened');
  assert.strictEqual(r.json.pieces, 3);
  const text = decodeURIComponent(r.json.whatsappUrl.split('text=')[1]);
  assert.ok(r.json.whatsappUrl.startsWith('https://wa.me/201012345678?'));
  assert.match(text, /٣ شغلانات/);
  for (const n of ['١', '٢', '٣']) assert.match(text, new RegExp(`الشغلانة ${n} من ٣`));
  assert.match(text, /Handle with care/);
  assert.strictEqual(r.json.items.length, 3);
  const charges = db().jobCharges.filter((c) => a.items.includes(c.itemId));
  assert.strictEqual(charges.length, 3, 'one charge per piece');
  for (const id of a.items) {
    const it = itemOf(id);
    assert.strictEqual(it.status, 'printing');
    assert.strictEqual(it.house.houseId, houseId);
    assert.strictEqual(it.house.due, today());
    assert.strictEqual(it.house.needsSample, true);
    assert.strictEqual(it.sends.length, 1);
    assert.strictEqual(it.sends[0].batch, true);
  }
  // Sent again together: refused (they are at the printer).
  assert.strictEqual((await batch(a.items)).status, 409);
});

test('one hand-over slip for all their blanks (card 23)', async () => {
  const a = await order(2);
  const before = stock.stockOf(db(), mat, { variantId: vid, placeId: 'main' }).qty;
  const r = await batch(a.items, { slip: { place: 'main', lines: a.items.map((itemId) => ({ itemId, materialId: mat, variantId: vid, qty: 1 })) } });
  assert.strictEqual(r.status, 200, r.text);
  assert.ok(r.json.slip && r.json.slip.id, 'one slip');
  assert.strictEqual(r.json.slipsMore, undefined);
  const notes = db().stockNotes.filter((n) => n.id === r.json.slip.id);
  assert.strictEqual(notes.length, 1);
  assert.strictEqual(stock.stockOf(db(), mat, { variantId: vid, placeId: 'main' }).qty, before - 2);
  assert.strictEqual(stock.stockOf(db(), mat, { variantId: vid, placeId: `h-${houseId}` }).qty >= 2, true);
});

test('#286 S1: pieces of two orders in one send: ascending order numbers, a total line, each order under its own line; each piece its own charge and trip', async () => {
  const a = await order(2);
  const b = await order(1);
  // Sent in descending order: the message comes out ascending.
  const r = await batch([b.items[0], a.items[1], a.items[0]]);
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.pieces, 3);
  const text = decodeURIComponent(r.json.whatsappUrl.split('text=')[1]);
  assert.match(text, /\*المجموع:\* ٣ شغلانات من طلبين/);
  const ia = text.indexOf(`*الطلب:* ${a.number}، شغلانتين`);
  const ib = text.indexOf(`*الطلب:* ${b.number}، شغلانة واحدة`);
  assert.ok(ia > 0 && ib > ia, 'each order under its own line, ascending');
  assert.ok(text.indexOf('الشغلانة ٣ من ٣') > ib, 'the jobs counted through the whole message');
  assert.ok(text.indexOf('المجموع') < text.indexOf('مطلوب تبقى جاهزة'), 'the total before the day');
  assert.doesNotMatch(text, /[٠-٩]\s*·|·\s*[٠-٩]/);
  assert.deepStrictEqual(r.json.items.map((x) => x.id), [a.items[1], a.items[0], b.items[0]], 'by order number, then as sent');
  const charges = db().jobCharges.filter((c) => [...a.items, ...b.items].includes(c.itemId));
  assert.strictEqual(charges.length, 3, 'one charge per piece');
  assert.deepStrictEqual(new Set(charges.map((c) => c.orderNo)), new Set([a.number, b.number]), 'each charge with its own order');
  for (const id of [...a.items, ...b.items]) {
    assert.strictEqual(itemOf(id).status, 'printing');
    assert.strictEqual(itemOf(id).house.due, today());
  }
  const lines = fs.readFileSync(path.join(dataDir, 'activity.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const log = lines.reverse().find((x) => x.summary && /orders \(/.test(x.summary.en || ''));
  assert.ok(log, 'the activity line names the orders');
  assert.match(log.summary.en, new RegExp(`3 jobs of 2 orders \\(#${a.number}, #${b.number}\\)`));
  assert.match(log.summary.ar, /اتبعت ٣ شغلانات من طلبين/);
});

test('#286 S1: the message: one order unchanged; counted forms of the total line', () => {
  const ord = (number, express) => ({ id: number, number, items: [{ position: 1 }], delivery: { speed: express ? 'express' : 'normal', by: '2026-12-09' } });
  const piece = (o, n) => ({ order: o, item: { productName: { en: `Mug ${n}`, ar: `مج ${n}` }, position: 1, quantity: 1, options: {} }, design: {}, files: [{ label: `f${n}.pdf`, url: `https://x/${n}` }] });
  const msg = (pieces, lang = 'ar') => dispatch.whatsappTextMany({ house: { name: 'النور' }, order: pieces[0].order, pieces, note: '', lang, expires: '2026-12-12T00:00:00Z', due: '2026-12-07' });
  const A = ord('POD-1010', true);
  const B = ord('POD-1029');
  // One order: no total line, the order line at its place, as before.
  const one = msg([piece(A, 1), piece(A, 2)]);
  assert.doesNotMatch(one, /المجموع/);
  assert.match(one, /\*الطلب:\* POD-1010، شغلانتين/);
  // Two orders: the express line under its own order only.
  const two = msg([piece(A, 1), piece(A, 2), piece(A, 3), piece(B, 4)]);
  assert.match(two, /\*المجموع:\* ٤ شغلانات من طلبين/);
  assert.match(two, /\*الطلب:\* POD-1010، ٣ شغلانات\n\*⚡ طلب سريع/);
  assert.match(two, /\*الطلب:\* POD-1029، شغلانة واحدة\n\n/);
  assert.strictEqual(two.match(/طلب سريع/g).length, 1);
  const en = msg([piece(A, 1), piece(B, 2)], 'en');
  assert.match(en, /\*Total:\* 2 jobs from 2 orders/);
  assert.match(en, /\*Order:\* POD-1010 · 1 job/);
  // Counted forms: 5 from 3, 12 from 11.
  const many = (np, no) => { const os = Array.from({ length: no }, (_, i) => ord(`POD-${2000 + i}`)); return msg(Array.from({ length: np }, (_, i) => piece(os[i % no], i))); };
  assert.match(many(5, 3), /\*المجموع:\* ٥ شغلانات من ٣ طلبات/);
  assert.match(many(12, 11), /\*المجموع:\* ١٢ شغلانة من ١١ طلب/);
  // #345: a calendar whose size was stored with its year after « · » (orders placed before the fix): never « · » beside
  // a digit in the Arabic message, one piece or several.
  const cal = (o) => ({ order: o, item: { productName: { en: 'Wall calendar', ar: 'نتيجة حائط' }, color: { name: { en: 'Matte card', ar: 'كارت مطفي' } }, size: { label: { en: '1 calendar · 2027', ar: 'نتيجة واحدة · 2027' } }, position: 1, quantity: 1, options: {} }, design: {}, files: [{ label: 'cal.pdf', url: 'https://x/c' }] });
  for (const text of [msg([cal(A), cal(B)]), dispatch.whatsappText({ house: { name: 'النور' }, order: A, item: cal(A).item, design: {}, files: cal(A).files, note: '', lang: 'ar', expires: '2026-12-12T00:00:00Z', due: '2026-12-07' })]) {
    assert.doesNotMatch(text, /[0-9٠-٩]\s*·|·\s*[0-9٠-٩]/, text);
    assert.match(text, /نتيجة واحدة، ٢٠٢٧/);
  }
  assert.match(msg([cal(A), cal(B)], 'en'), /1 calendar · 2027/, 'English keeps its dot');
});
