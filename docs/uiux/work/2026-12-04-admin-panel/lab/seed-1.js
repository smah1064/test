#!/usr/bin/env node
'use strict';
/*
 * Seed 1: the first golden test data for the dashboard study (task 2026-12-04-admin-panel).
 *
 *   node seed-1.js <port> [marks-file]     the story (a fresh server)
 *   node seed-1.js <port> backup           one backup, made after seed-1-dates.js (see README.md)
 *
 * Run it against a FRESH local server (an empty data folder), started as the brief says:
 *   PREVIEW_LOCK=off PORT=<port> DATA_DIR=<empty folder> ADMIN_PASSWORD=pw node server.js
 *
 * Everything is made through the site's own API and dashboard routes: the team, customers, printers and workshops,
 * orders at every stage, requests for Management, rights requests, invited people, one backup. Nothing is written to
 * the data folder by this script.
 *
 * The story runs over two weeks. The API stamps every row with "now", so the script writes a small "marks" file
 * (which moment of the story each step belongs to). seed-1-dates.js reads it, with the server STOPPED, and moves the
 * dates in the data folder back to the story's days. That is the only direct edit (see README.md).
 *
 * All names, phones, addresses and e-mails are made up. Local test values only.
 */
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '../../../../..');
const sharp = require(path.join(REPO, 'node_modules/sharp'));

const PORT = process.argv[2];
if (!/^\d+$/.test(PORT || '')) { console.error('usage: node seed-1.js <port> [marks-file]   |   node seed-1.js <port> backup'); process.exit(2); }
const MARKS_FILE = path.resolve(process.argv[3] && process.argv[3] !== 'backup' ? process.argv[3] : 'seed-1-marks.json');
const base = `http://127.0.0.1:${PORT}`;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'pw';   // the local emergency sign-in of the brief's command
const PASS = 'golden-test-2026';                              // every team member's local password (accounts.md)
const CUSTOMER_PASS = 'local-test-2026';                      // every customer account's local password

// ---------- small helpers ----------
let where = 'start';
const errors = [];
/** One call. `o`: { token } for the team; { ip, cookie, key } for a visitor; { ok: [codes] } for answers that are fine. */
async function call(p, body, o = {}) {
  const raw = Buffer.isBuffer(body);
  const r = await fetch(base + p, {
    method: o.method || (body === undefined ? 'GET' : 'POST'),
    headers: {
      'Content-Type': raw ? (o.type || 'image/jpeg') : 'application/json', 'x-lang': 'ar',
      // (Each visitor comes from its own address, so the shop's own limits per visitor are respected as they are.)
      'X-Forwarded-For': o.ip || '10.20.0.1',
      ...(o.token ? { Authorization: 'Bearer ' + o.token } : {}),
      ...(o.cookie ? { Cookie: o.cookie } : {}),
      ...(o.key ? { 'x-order-key': o.key } : {}),
      ...(o.headers || {}),
    },
    ...(body === undefined ? {} : { body: raw ? body : JSON.stringify(body) }),
  });
  let j = null;
  try { j = await r.json(); } catch (e) { /* no body */ }
  const fine = r.status < 400 || (o.ok || []).includes(r.status);
  if (!fine) {
    const line = `${where}: ${o.method || (body === undefined ? 'GET' : 'POST')} ${p} -> ${r.status} ${JSON.stringify(j).slice(0, 220)}`;
    errors.push(line);
    console.log('  ERROR', line);
  }
  const out = j && typeof j === 'object' && !Array.isArray(j) ? j : { list: j };
  Object.defineProperty(out, '_status', { value: r.status });
  Object.defineProperty(out, '_cookie', { value: r.headers.get('set-cookie') });
  return out;
}
const cookieOf = (sc) => String(sc || '').split(/,(?=[^;,]+?=)/).map((c) => c.split(';')[0].trim()).filter(Boolean).join('; ');

// ---------- the story's clock (Cairo) ----------
const CAIRO = 'Africa/Cairo';
const cairoParts = (ms) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: CAIRO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
const START = Date.now();
const today = cairoParts(START);
/** The moment `day` days from today (0 = today, -3 = three days ago) at a Cairo clock time, as UTC milliseconds. */
function cairoMoment(day, hhmm) {
  const [hh, mm] = hhmm.split(':').map(Number);
  const guess = Date.UTC(Number(today.year), Number(today.month) - 1, Number(today.day) + day, hh, mm);
  const w = cairoParts(guess);
  const wall = Date.UTC(Number(w.year), Number(w.month) - 1, Number(w.day), Number(w.hour), Number(w.minute));
  return guess - (wall - guess);
}
/** A day as YYYY-MM-DD, `n` days from today in Cairo. */
const dayStr = (n) => new Date(Date.UTC(Number(today.year), Number(today.month) - 1, Number(today.day) + n)).toISOString().slice(0, 10);
/**
 * A day the API must take as "today or later" although the story's step is in the past: the step happens on story
 * day `evDay` and means the day `wantDay`; the API gets the same distance from the real today, and seed-1-dates.js
 * moves it back with the step.
 */
const dayFor = (evDay, wantDay) => dayStr(wantDay - evDay);

const story = [];
/** A step of the story: on day `day` (0 = today) at Cairo time `time` ('now' = the real moment, left as it is). */
const on = (day, time, label, fn) => story.push({ day, time, label, fn, n: story.length });
let EV = { day: 0 };

// ---------- pictures (made here: plain shapes with a test label, never a real person's artwork) ----------
const COLS = ['#1f5fa8', '#b02a3c', '#14785a', '#c77a12', '#6a3fa0', '#0d7c8c'];
let artN = 0;
async function art(w, h, label, col) {
  const fs1 = Math.max(10, Math.round(w * 0.085));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`
    + `<rect x="${Math.round(w * 0.18)}" y="${Math.round(h * 0.22)}" width="${Math.round(w * 0.64)}" height="${Math.round(h * 0.56)}" rx="${Math.round(w * 0.06)}" fill="${col}"/>`
    + `<text x="${w / 2}" y="${Math.round(h * 0.48)}" font-family="DejaVu Sans, Liberation Sans, sans-serif" font-size="${fs1}" font-weight="700" fill="#ffffff" text-anchor="middle">TEST ART</text>`
    + `<text x="${w / 2}" y="${Math.round(h * 0.48 + fs1 * 1.4)}" font-family="DejaVu Sans, Liberation Sans, sans-serif" font-size="${Math.round(fs1 * 0.7)}" fill="#ffffff" text-anchor="middle">${String(label).replace(/[<&>]/g, '')}</text></svg>`;
  return sharp(Buffer.from(svg)).resize(w, h, { fit: 'fill' }).png({ compressionLevel: 9 }).toBuffer();
}
/** A made-up picture of a transfer screen (clearly marked as a test). */
async function transferShot(amount, ref) {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="540" height="960" viewBox="0 0 540 960"><rect width="540" height="960" fill="#f3f4f8"/>'
    + '<rect x="30" y="120" width="480" height="520" rx="24" fill="#ffffff" stroke="#d5d8e0"/>'
    + '<circle cx="270" cy="230" r="48" fill="#1f9d63"/><path d="M248 232 l16 16 l30 -34" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"/>'
    + '<text x="270" y="340" font-family="DejaVu Sans, sans-serif" font-size="30" font-weight="700" fill="#222" text-anchor="middle">TEST TRANSFER</text>'
    + `<text x="270" y="410" font-family="DejaVu Sans, sans-serif" font-size="44" font-weight="700" fill="#222" text-anchor="middle">EGP ${amount}</text>`
    + `<text x="270" y="470" font-family="DejaVu Sans, sans-serif" font-size="22" fill="#555" text-anchor="middle">Ref. ${ref}</text>`
    + '<text x="270" y="560" font-family="DejaVu Sans, sans-serif" font-size="20" fill="#a33" text-anchor="middle">Local test picture: not a real payment</text></svg>';
  return sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer();
}
/** A made-up photo (a problem's photo, a sample's photo). */
async function photo(label, col) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="${col || '#d9d2c5'}"/>`
    + '<rect x="250" y="130" width="300" height="340" rx="30" fill="#ffffff" stroke="#999" stroke-width="4"/>'
    + `<text x="400" y="320" font-family="DejaVu Sans, sans-serif" font-size="30" font-weight="700" fill="#333" text-anchor="middle">${label}</text>`
    + '<text x="400" y="560" font-family="DejaVu Sans, sans-serif" font-size="20" fill="#555" text-anchor="middle">Local test photo</text></svg>';
  return sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer();
}

// ---------- the people ----------
const S = {};                    // team sign-ins by username
const staffIp = {};              // each member's own address (the activity log shows it)
let staffN = 0;
const as = (username) => ({ token: S[username], ip: staffIp[username] || '10.30.0.1' });
/** A team member, added by `by`; with `setup` the member opens the set-up link and chooses the local password. */
async function member(by, name, username, roles, setup = true) {
  staffIp[username] = `10.30.0.${10 + (staffN += 1)}`;
  const a = await call('/api/admin/staff', { name, username, roles }, as(by));
  if (!setup) return a;
  const tok = decodeURIComponent((/setup=([^&]+)/.exec(a.setupLink || '') || [])[1] || '');
  const s = await call('/api/admin/setup', { token: tok, password: PASS }, { ip: staffIp[username] });
  S[username] = s.token || (await call('/api/admin/login', { username, password: PASS }, { ip: staffIp[username] })).token;
  return a;
}

let visitorN = 0;
const person = (name, phone, governorate, city, address, email) => ({ name, phone, governorate, city, address, ...(email ? { email } : {}), ip: `10.20.1.${10 + (visitorN += 1)}` });
// Customers with an account (made-up names; phones 0100 000 01xx; addresses marked as test addresses).
const C = {
  salma: person('سلمى الشناوي', '01000000103', 'alexandria', 'سموحة', 'شارع التجربة ٧، عمارة ٣، شقة ١٢ (عنوان تجريبي)', 'salma.test@example.com'),
  menna: person('منة الله فاروق', '01000000101', 'cairo', 'مدينة نصر', 'شارع الاختبار ١٢، عمارة ٥، شقة ٨ (عنوان تجريبي)', 'menna.test@example.com'),
  youssef: person('يوسف عبد الرحمن', '01000000102', 'giza', 'الدقي', 'شارع النموذج ٤، الدور ٢ (عنوان تجريبي)', 'youssef.test@example.com'),
  karimb: person('كريم البنا', '01000000104', 'dakahlia', 'المنصورة', 'شارع المثال ٢١، برج الندى (عنوان تجريبي)', 'karim.test@example.com'),
  hadeer: person('هدير مصطفى', '01000000105', 'gharbia', 'طنطا', 'شارع العينة ٩، بجوار الصيدلية (عنوان تجريبي)', 'hadeer.test@example.com'),
  omar: person('عمر الجندي', '01000000106', 'sharqia', 'الزقازيق', 'شارع التجارب ٣٠، عمارة ٢ (عنوان تجريبي)', 'omar.test@example.com'),
  nourhan: person('نورهان عادل', '01000000107', 'qalyubia', 'بنها', 'شارع الاختبار ٥، الدور ٤ (عنوان تجريبي)', 'nourhan.test@example.com'),
  mazen: person('مازن شكري', '01000000108', 'cairo', 'المعادي', 'شارع النموذج ١٨، فيلا ٦ (عنوان تجريبي)', 'mazen.test@example.com'),
};
// Guests (no account).
const G = {
  rana: person('رنا حلمي', '01100000201', 'cairo', 'مصر الجديدة', 'شارع التجربة ٤٤، شقة ٣ (عنوان تجريبي)'),
  islam: person('إسلام رضا', '01100000202', 'giza', 'الهرم', 'شارع العينة ١٥، عمارة ١٠ (عنوان تجريبي)'),
  doaa: person('دعاء السيد', '01200000203', 'monufia', 'شبين الكوم', 'شارع المثال ٦ (عنوان تجريبي)'),
  nursery: person('هبة سليمان (حضانة النجوم الصغيرة، تجريبي)', '01500000204', 'cairo', 'التجمع الخامس', 'شارع الاختبار ٩٠، مبنى ب (عنوان تجريبي)', 'nursery.test@example.com'),
  tamer: person('تامر نبيل', '01200000205', 'beheira', 'دمنهور', 'شارع التجارب ١١ (عنوان تجريبي)'),
  walid: person('وليد حمدي (شركة الرواد للتدريب، تجريبي)', '01500000206', 'cairo', 'وسط البلد', 'شارع النموذج ٢، الدور ٦ (عنوان تجريبي)', 'walid.test@example.com'),
  mahmoud: person('محمود العطار', '01100000207', 'alexandria', 'ميامي', 'شارع العينة ٣٣ (عنوان تجريبي)'),
  farida: person('فريدة عصام', '01200000208', 'giza', 'الشيخ زايد', 'شارع المثال ٧٧، كمبوند تجريبي (عنوان تجريبي)'),
  hany: person('هاني لطفي', '01100000209', 'cairo', 'شبرا', 'شارع الاختبار ٣ (عنوان تجريبي)'),
  sandy: person('ساندي ميلاد', '01200000210', 'cairo', 'الزيتون', 'شارع التجربة ٢٥ (عنوان تجريبي)'),
};
async function signup(c) {
  const r = await call('/api/account/signup', { name: c.name, phone: c.phone, email: c.email, password: CUSTOMER_PASS }, c);
  c.cookie = cookieOf(r._cookie);
}

// ---------- a customer's design and order ----------
let PRODUCTS = [];
const product = (id) => PRODUCTS.find((p) => p.id === id);
/** A design saved as the editor saves it: the piece, its print files (made here), and the print check. */
async function design(c, productId, opt = {}) {
  const p = product(productId);
  const color = opt.color || p.colors[0].id;
  const size = opt.size || p.sizes[0].id;
  const ids = opt.sideIds || (opt.method === 'embroidery' ? ['emb'] : [p.sides[0].id]);
  const sides = {};
  for (const id of ids) {
    sides[id] = { editor: {
      ...(opt.lib ? { library: opt.lib } : {}),
      objects: opt.own ? [{ type: 'image', left: 60, top: 80, width: 900, height: 1200, scaleX: 0.5, scaleY: 0.5 }] : [{ type: 'i-text', text: opt.text || 'ebda3 test' }],
    } };
  }
  const body = {
    productId, color, size, sides,
    ...(opt.qty > 1 ? { quantities: [{ color, size, qty: opt.qty }] } : {}),
    ...(opt.quantities ? { quantities: opt.quantities } : {}),
    ...(opt.method ? { method: opt.method } : {}),
    ...(opt.options ? { options: opt.options } : {}),
    // (The customer went on past a print-check warning: the piece waits in «المراجعة».)
    ...(opt.accepted ? { clientChecks: [{ id: 'lowResImage', level: 'warn', side: ids[0], params: { dpi: 96, minDpi: 150 } }], checksAccepted: true } : {}),
  };
  const r = await call('/api/designs', body, c);
  if (!r.id) return null;
  const d = await call('/api/designs/' + r.id, undefined, c);
  const col = COLS[(artN += 1) % COLS.length];
  const label = opt.label || productId;
  for (const f of r.files || []) {
    const sideId = f.replace(/-(print|preview|design)\.(png|svg)$/, '');
    const s = (d.sides || []).find((x) => x.id === sideId) || {};
    const bleed = Number(s.bleedIn) || 0;
    const w = (Number(s.widthIn) || 10) + 2 * bleed;
    const h = (Number(s.heightIn) || 10) + 2 * bleed;
    const dpi = Math.max(w, h) > 48 ? 70 : Math.max(w, h) > 24 ? 120 : 160;
    let buf;
    if (f.endsWith('.svg')) buf = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>');
    else if (f.includes('-print')) { const W = Math.round(w * dpi); buf = await art(W, Math.round((W * h) / w), label, col); }
    else buf = await art(360, Math.max(60, Math.round((360 * h) / w)), label, col);
    const pr = await fetch(`${base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken, 'X-Forwarded-For': c.ip, ...(c.cookie ? { Cookie: c.cookie } : {}) }, body: buf });
    if (pr.status >= 400) { const line = `${where}: file ${f} -> ${pr.status} ${(await pr.text()).slice(0, 160)}`; errors.push(line); console.log('  ERROR', line); }
  }
  const done = await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken, 'X-Forwarded-For': c.ip, ...(c.cookie ? { Cookie: c.cookie } : {}) } });
  if (done.status >= 400) { const line = `${where}: complete -> ${done.status} ${(await done.text()).slice(0, 160)}`; errors.push(line); console.log('  ERROR', line); }
  return r.id;
}
/** A plain piece sold without printing (the glass a wrap is stuck on). */
async function blank(c, productId, qty = 1) {
  return (await call('/api/blanks', { productId, qty }, c)).id;
}
const O = {};   // the story's orders by a short key
/** The order placed as the checkout places it. `x`: { notes, coupon, express, sample: [designId] }. */
async function place(key, c, designIds, x = {}) {
  const ids = designIds.filter(Boolean);
  const q = await call('/api/cart/quote', { designIds: ids, phone: c.phone, ...(x.coupon ? { couponCode: x.coupon } : {}), ...(x.express ? { delivery: 'express' } : {}) }, c);
  const approvals = {};
  for (const id of ids) {
    const pf = await call(`/api/designs/${id}/proof`, undefined, c);
    approvals[id] = { proofHash: pf.proofHash, ...((x.sample || []).includes(id) ? { sample: true } : {}) };
  }
  const o = await call('/api/orders', {
    customer: { name: c.name, phone: c.phone, ...(c.email ? { email: c.email } : {}), governorate: c.governorate, city: c.city, address: c.address, ...(x.notes ? { notes: x.notes } : {}) },
    designIds: ids, expectedTotal: q.total, approvals, payWith: 'transfer',
    ...(x.coupon ? { couponCode: x.coupon } : {}), ...(x.express ? { delivery: 'express' } : {}),
  }, c);
  O[key] = { id: o.id, number: o.number, key: o.key, total: o.total, items: (o.items || []).map((i) => i.id), c };
  console.log(`  ${key} = ${o.number || '??'} · ${c.name} · ${o.total} EGP`);
  return O[key];
}
const visitorOf = (o) => ({ ip: o.c.ip, cookie: o.c.cookie, key: o.key });
/** The customer sends a picture of the transfer. */
const sendShot = async (o, amount) => call(`/api/orders/${o.id}/proof`, await transferShot(amount == null ? o.total : amount, `TEST-${o.number}`), visitorOf(o));

// ---------- the team's steps ----------
const H = {};   // printers and workshops by a short key
/** Finance records money received (more than 5% over the total waits for Management: 202). */
const pay = (by, o, amount) => call(`/api/admin/orders/${o.id}/payments`, { amount: amount == null ? o.total : amount }, { ...as(by), ok: [202] });
/** Sent to a printer or workshop. `due`: the story's day it is promised for. */
const send = (by, itemId, house, due, x = {}) => call(`/api/admin/items/${itemId}/send`, { houseId: H[house].id, channel: 'whatsapp', formats: ['png'], due: dayFor(EV.day, due), ...x }, as(by));
const step = (by, itemId, s) => call(`/api/admin/items/${itemId}/house-step`, { step: s }, as(by));
const back = (by, itemId) => call(`/api/admin/items/${itemId}/house-back`, {}, as(by));
const good = (by, itemId) => call(`/api/admin/items/${itemId}`, { status: 'printed' }, { ...as(by), method: 'PATCH' });
const redo = (by, itemId, reason, pays = 'house') => call(`/api/admin/items/${itemId}`, { status: 'queued', redoReason: reason, redoPays: pays }, { ...as(by), method: 'PATCH' });
const ship = (by, o, eta, n) => call(`/api/admin/orders/${o.id}/shipment`, { courier: 'شركة شحن تجريبية', trackingNumber: `TEST-${String(n).padStart(6, '0')}`, eta: dayFor(EV.day, eta), shipped: true }, { ...as(by), method: 'PATCH' });
const deliver = (by, o) => call(`/api/admin/orders/${o.id}/shipment`, { delivered: true }, { ...as(by), method: 'PATCH' });
/** The whole trip of a simple piece in one go (for the older orders): received, working, ready, back, checked. */
async function madeAndChecked(by, itemId) {
  for (const s of ['received', 'working', 'ready']) await step(by, itemId, s);
  await back(by, itemId);
  await good(by, itemId);
}
const approvalId = (r) => (r && r.approval && r.approval.id) || null;
const approve = (id, note) => (id ? call(`/api/admin/approvals/${id}/approve`, note ? { note } : {}, as('mona')) : null);
const reject = (id, note) => (id ? call(`/api/admin/approvals/${id}/reject`, { note }, as('mona')) : null);
const wait = {};  // requests still waiting, by a short key

// =====================================================================================================================
// The story. Day 0 is today; -14 is two weeks ago. Times are Cairo times. Orders are numbered by the site in the order
// they are placed (POD-1001 …); the short keys here (O.oldMugs, O.late …) say what each one is for.
// =====================================================================================================================

// ---- Day -14: the team, the payment details, the printers and workshops, their prices, the first discount code ----
on(-14, '10:00', 'the first Management accounts (emergency sign-in)', async () => {
  // (Signed in already, by the check at the start of the run: S.owner.)
  // The two protected Management accounts (src/owners.js): shown locked in «الفريق والصلاحيات».
  await member('owner', 'عزت', 'ezzat', ['owner']);
  await member('owner', 'شريف', 'sherif', ['owner']);
  await member('owner', 'منى', 'mona', ['owner']);
});
on(-14, '10:25', 'Management: payment details and the rest of the team', async () => {
  // (The hold is the longest the site allows, 240 hours, so the unpaid orders stay unpaid while the study runs.)
  await call('/api/admin/pay-settings', { wallet: '01012345678', instapay: 'ebda3test@instapay', holdHours: 240 }, { ...as('mona'), method: 'PUT' });
  await member('mona', 'سارة', 'sara', ['finance']);
  await member('mona', 'أحمد', 'ahmed', ['operations']);
  await member('mona', 'كريم', 'karim', ['catalogue']);
  await member('mona', 'حسن', 'hassan', ['warehouse']);
  await member('mona', 'ندى', 'nada', ['marketing']);
  await member('mona', 'طارق', 'tarek', ['operations']);
});
on(-14, '11:30', 'Operations: the printers and workshops, and what each makes', async () => {
  const house = async (key, body) => { H[key] = await call('/api/admin/houses', body, as('ahmed')); H[key].id = H[key].id || (H[key].house || {}).id; };
  await house('dtf', { name: 'مطبعة النخبة DTF (تجريبي)', whatsapp: '01000000301', email: 'nokhba.test@example.com', prefer: 'whatsapp', notes: 'مطبعة أفلام DTF. بيسلموا الفيلم خلال يومين.' });
  await house('garment', { name: 'ورشة الأمل للطباعة والكبس (تجريبي)', whatsapp: '01000000302', email: 'amal.test@example.com', prefer: 'whatsapp', notes: 'طباعة DTG وكبس أفلام DTF على التيشيرتات والهوديز والشنط.' });
  await house('paper', { name: 'مطبعة الهرم للورق (تجريبي)', whatsapp: '01000000303', email: 'haram.test@example.com', prefer: 'whatsapp', notes: 'كروت، فلايرز، كتيبات، بوسترات، دعوات.' });
  await house('laser', { name: 'ورشة المعادي لليزر والـCNC (تجريبي)', whatsapp: '01000000304', prefer: 'whatsapp', notes: 'حفر ليزر وقص CNC على الخشب والأكريليك.' });
  await house('emb', { name: 'ورشة الياسمين للتطريز (تجريبي)', whatsapp: '01000000305', prefer: 'whatsapp', notes: 'تطريز. لسه ما اتفقناش على قايمة أسعار.' });
  await house('mugs', { name: 'مطبعة السلام للمجات والـUV (تجريبي)', whatsapp: '01000000306', email: 'salam.test@example.com', prefer: 'whatsapp', notes: 'سبليميشن للمجات، وستيكرات UV DTF.' });
  const give = (key, kinds, productIds) => call('/api/admin/product-printers', { productIds, add: { houseId: H[key].id, kinds } }, as('ahmed'));
  await give('dtf', ['dtf'], ['tshirt', 'hoodie', 'cap', 'polo', 'jersey', 'lunchbag', 'pencilcase', 'tote']);
  await give('garment', ['dtg', 'press'], ['tshirt', 'hoodie', 'cap', 'polo', 'jersey', 'lunchbag', 'pencilcase', 'tote']);
  await give('paper', ['paper'], ['bizcards', 'flyers', 'booklets', 'poster', 'invitations']);
  await give('laser', ['cnc', 'engrave', 'lasercut'], ['nameart', 'woodnameplate', 'engrplaque', 'doorsign', 'caketopper']);
  await give('emb', ['embroidery'], ['tshirt', 'hoodie', 'cap', 'polo', 'tote']);
  await give('mugs', ['sublimation', 'uv'], ['mug', 'magicmug', 'uvwrap16']);
});
on(-14, '13:05', 'Finance: the price lists (the embroidery workshop has none: its work is unpriced)', async () => {
  // A line is per PIECE: `first` for a piece's first printed side, `extra` for each further side. A pack counts each
  // of its pieces (500 cards are 500 pieces; 100 booklets of 32 pages are 100 pieces of 32 sides).
  const prices = (key, list) => call(`/api/admin/houses/${H[key].id}/prices`, { prices: list }, { ...as('sara'), method: 'PUT' });
  await prices('dtf', ['tshirt', 'hoodie', 'cap', 'polo', 'jersey', 'lunchbag', 'pencilcase', 'tote'].map((productId) => ({ productId, process: 'dtf', first: 35, extra: 30 })));
  await prices('garment', [
    { productId: 'tshirt', process: 'dtg', first: 90, extra: 50 }, { productId: 'hoodie', process: 'dtg', first: 120, extra: 60 }, { productId: 'tote', process: 'dtg', first: 70, extra: 40 },
    ...['tshirt', 'hoodie', 'cap', 'polo', 'jersey', 'lunchbag', 'pencilcase', 'tote'].map((productId) => ({ productId, process: 'press', first: 15, extra: 12 })),
  ]);
  // (No line for invitation cards: a job of them is unpriced at a printer that has a list.)
  await prices('paper', [
    { productId: 'bizcards', sizeId: '500', first: 0.64, extra: 0.16 }, { productId: 'flyers', sizeId: 'A5-500', first: 1.3, extra: 0.4 },
    { productId: 'booklets', sizeId: '32-100', first: 4, extra: 0.7 }, { productId: 'poster', first: 220 },
  ]);
  await prices('laser', [{ productId: 'nameart', first: 520 }, { productId: 'engrplaque', first: 160 }, { productId: 'doorsign', first: 140 }]);
  await prices('mugs', [{ productId: 'mug', first: 70 }, { productId: 'uvwrap16', first: 45 }]);
});
on(-14, '14:10', 'Marketing asks for a discount code', async () => {
  wait.welcome = approvalId(await call('/api/admin/coupons', { code: 'WELCOME10', type: 'percent', value: 10, maxDiscount: 100, active: true }, { ...as('nada'), ok: [202] }));
});
on(-14, '14:45', 'Management approves the code; invitations for the private opening', async () => {
  await approve(wait.welcome);
  // «الافتتاح الخاص»: made-up people (the site makes each one's code itself; none is written anywhere here).
  await call('/api/admin/preview/people', { name: 'أستاذة نجلاء (تجريبي)' }, as('mona'));
  await call('/api/admin/preview/people', { name: 'م. خالد (تجريبي)' }, as('mona'));
  await call('/api/admin/preview/people', { name: 'دكتورة ريم (تجريبي)' }, as('mona'));
  const off = await call('/api/admin/preview/people', { name: 'أستاذ فؤاد (تجريبي)' }, as('mona'));
  const offId = off.id || (off.person || {}).id;
  if (offId) await call(`/api/admin/preview/people/${offId}`, { off: true }, { ...as('mona'), method: 'PATCH' });
});

// ---- oldMugs: two mugs, an old order, delivered ----
on(-13, '11:10', 'oldMugs: Salma opens an account and orders two mugs', async () => {
  await signup(C.salma);
  await place('oldMugs', C.salma, [await design(C.salma, 'mug', { qty: 2, label: 'Salma mug', text: 'قهوة سلمى' })]);
  await sendShot(O.oldMugs);
});
on(-13, '12:05', 'oldMugs: Finance records the transfer', () => pay('sara', O.oldMugs));
on(-13, '12:40', 'oldMugs: sent to the mug printer', () => send('tarek', O.oldMugs.items[0], 'mugs', -11));
on(-12, '15:10', 'oldMugs: the printer has it and is working', async () => { for (const s of ['received', 'working']) await step('tarek', O.oldMugs.items[0], s); });
on(-11, '13:00', 'oldMugs: ready at the printer', () => step('tarek', O.oldMugs.items[0], 'ready'));
on(-11, '16:05', 'oldMugs: back and checked', async () => { await back('tarek', O.oldMugs.items[0]); await good('tarek', O.oldMugs.items[0]); });
on(-11, '17:30', 'oldMugs: shipped', () => ship('tarek', O.oldMugs, -9, 1));
on(-9, '14:00', 'oldMugs: delivered', () => deliver('ahmed', O.oldMugs));

// ---- refund: a T-shirt and a mug; delivered; the mug arrived broken: a problem, a refund, the problem closed ----
on(-13, '20:15', 'refund: Menna opens an account and orders a T-shirt and a mug', async () => {
  await signup(C.menna);
  await place('refund', C.menna, [await design(C.menna, 'tshirt', { color: 'white', size: 'M', label: 'Menna tee', text: 'منة' }), await design(C.menna, 'mug', { label: 'Menna mug', text: 'صباح الخير' })], { notes: 'ياريت التوصيل بعد الساعة ٥ مساءً.' });
  await sendShot(O.refund);
});
on(-12, '10:20', 'refund: paid', () => pay('sara', O.refund));
on(-12, '10:55', 'refund: sent', async () => { await send('tarek', O.refund.items[0], 'garment', -10); await send('tarek', O.refund.items[1], 'mugs', -10); });
on(-10, '16:00', 'refund: back and checked', async () => { await madeAndChecked('tarek', O.refund.items[0]); await madeAndChecked('tarek', O.refund.items[1]); });
on(-10, '17:10', 'refund: shipped', () => ship('tarek', O.refund, -8, 2));
on(-8, '17:00', 'refund: delivered', () => deliver('ahmed', O.refund));
on(-7, '20:05', 'refund: the customer reports the mug arrived broken', async () => {
  const o = O.refund;
  const r = await call(`/api/orders/${o.id}/problems`, { kind: 'damaged', note: 'المج وصل مكسور من الإيد. التيشيرت تمام.', itemId: o.items[1] }, visitorOf(o));
  const list = r.problems || (r.order || {}).problems || [];
  o.problem = (r.problem || list[list.length - 1] || {}).id;
  if (o.problem) await call(`/api/orders/${o.id}/problems/${o.problem}/photos`, await photo('BROKEN MUG', '#cfc6b8'), visitorOf(o));
});
on(-6, '10:30', 'refund: Operations answers the customer', async () => {
  const o = O.refund;
  if (o.problem) await call(`/api/admin/orders/${o.id}/problems/${o.problem}`, { status: 'looking', reply: 'آسفين جدًا يا منة. هنرجّع لك تمن المج النهارده.' }, { ...as('ahmed'), method: 'PATCH' });
});
on(-6, '11:00', 'refund: Finance asks to refund the mug', async () => {
  wait.refund = approvalId(await call(`/api/admin/orders/${O.refund.id}/refunds`, { amount: 250, note: 'المج وصل مكسور (مشكلة العميل على الطلب)' }, { ...as('sara'), ok: [202] }));
});
on(-6, '11:35', 'refund: Management approves the refund and closes the problem', async () => {
  const o = O.refund;
  await approve(wait.refund);
  if (o.problem) await call(`/api/admin/orders/${o.id}/problems/${o.problem}`, { status: 'solved', resolution: 'refunded', reply: 'رجّعنا لك ٢٥٠ ج.م. على نفس المحفظة. شكرًا لصبرك.' }, { ...as('mona'), method: 'PATCH' });
});

// ---- expired: never paid: the hold runs out and the order cancels itself (once seed-1-dates.js has moved the dates) ----
on(-13, '21:30', 'expired: a guest orders a cap and never pays', async () => {
  await place('expired', G.mahmoud, [await design(G.mahmoud, 'cap', { color: 'black', label: 'Mahmoud cap', text: 'M' })]);
});

// ---- cancelled: a poster; the customer asks to cancel before paying ----
on(-12, '11:30', 'cancelled: a guest orders a framed poster', async () => {
  await place('cancelled', G.rana, [await design(G.rana, 'poster', { color: 'oak', size: '30x40', label: 'Rana poster', text: 'بيتنا' })], { notes: 'هدية عيد ميلاد، محتاجاها قبل يوم ١٠.' });
});
on(-11, '12:00', 'cancelled: Operations asks to cancel it', async () => {
  wait.cancel = approvalId(await call(`/api/admin/orders/${O.cancelled.id}/cancel`, { reason: 'العميلة كلمتنا وطلبت الإلغاء: هتطلب مقاس أكبر.' }, { ...as('tarek'), ok: [202] }));
});
on(-11, '12:30', 'cancelled: Management approves the cancel', () => approve(wait.cancel));

// ---- overApproved: a hoodie and a T-shirt; the customer sent 100 too much (approved: the extra is credit); delivered; a problem still open ----
on(-11, '19:40', 'overApproved: Youssef opens an account, orders, and transfers 100 too much', async () => {
  await signup(C.youssef);
  await place('overApproved', C.youssef, [await design(C.youssef, 'hoodie', { color: 'black', size: 'L', label: 'Youssef hoodie', text: 'Y' }), await design(C.youssef, 'tshirt', { color: 'navy', size: 'L', label: 'Youssef tee', text: 'يوسف' })]);
  await sendShot(O.overApproved, O.overApproved.total + 100);
});
on(-10, '10:10', 'overApproved: Finance records what arrived (more than due: waits for Management)', async () => { wait.over = approvalId(await pay('sara', O.overApproved, O.overApproved.total + 100)); });
on(-10, '10:45', 'overApproved: Management approves: the extra becomes credit', () => approve(wait.over));
on(-10, '11:15', 'overApproved: sent', async () => { await send('tarek', O.overApproved.items[0], 'garment', -7); await send('tarek', O.overApproved.items[1], 'garment', -7); });
on(-7, '13:00', 'overApproved: back and checked', async () => { await madeAndChecked('ahmed', O.overApproved.items[0]); await madeAndChecked('ahmed', O.overApproved.items[1]); });
on(-7, '15:20', 'overApproved: shipped', () => ship('ahmed', O.overApproved, -5, 3));
on(-5, '15:00', 'overApproved: delivered', () => deliver('ahmed', O.overApproved));
on(-4, '12:10', 'overApproved: the customer reports a print problem (still open)', async () => {
  const o = O.overApproved;
  const r = await call(`/api/orders/${o.id}/problems`, { kind: 'print', note: 'الطباعة على الهودي باهتة عن الصورة اللي وافقت عليها.', itemId: o.items[0] }, visitorOf(o));
  const list = r.problems || (r.order || {}).problems || [];
  o.problem = (r.problem || list[list.length - 1] || {}).id;
  if (o.problem) await call(`/api/orders/${o.id}/problems/${o.problem}/photos`, await photo('FADED PRINT', '#c9cfd6'), visitorOf(o));
});
on(-3, '10:40', 'overApproved: Operations is looking into the problem', async () => {
  const o = O.overApproved;
  if (o.problem) await call(`/api/admin/orders/${o.id}/problems/${o.problem}`, { status: 'looking', reply: 'شكرًا يا يوسف، بنراجع مع الورشة وهنرد عليك النهارده.' }, { ...as('ahmed'), method: 'PATCH' });
});

// ---- shipped: business cards and flyers: shipped, on the way ----
on(-10, '13:00', 'shipped: Karim opens an account and orders cards and flyers', async () => {
  await signup(C.karimb);
  await place('shipped', C.karimb, [await design(C.karimb, 'bizcards', { color: 'matte', size: '500', label: 'Karim cards', text: 'كريم البنا' }), await design(C.karimb, 'flyers', { size: 'A5-500', label: 'Karim flyers', text: 'افتتاح' })]);
  await sendShot(O.shipped);
});
on(-10, '14:10', 'shipped: paid', () => pay('sara', O.shipped));
on(-10, '14:40', 'shipped: sent to the paper printer', async () => { await send('tarek', O.shipped.items[0], 'paper', -4); await send('tarek', O.shipped.items[1], 'paper', -4); });
on(-4, '17:00', 'shipped: back and checked', async () => { await madeAndChecked('ahmed', O.shipped.items[0]); await madeAndChecked('ahmed', O.shipped.items[1]); });
on(-2, '17:00', 'shipped: handed to the courier', () => ship('ahmed', O.shipped, 1, 4));

// ---- late: a name board at the CNC workshop, past its agreed day ----
on(-10, '18:30', 'late: a guest orders a calligraphy name board', async () => {
  await place('late', G.islam, [await design(G.islam, 'nameart', { color: 'gold', size: '60x30', label: 'Islam name board', text: 'إسلام' })]);
  await sendShot(O.late);
});
on(-9, '10:05', 'late: paid', () => pay('sara', O.late));
on(-9, '10:40', 'late: sent to the workshop, promised in five days', () => send('ahmed', O.late.items[0], 'laser', -4));
on(-8, '11:20', 'late: the workshop has it and is working', async () => { await step('ahmed', O.late.items[0], 'received'); await step('ahmed', O.late.items[0], 'working'); });
on(-3, '12:00', 'late: a note from the call with the workshop', async () => {
  await call(`/api/admin/items/${O.late.items[0]}/house-note`, { text: 'كلمتهم: ماكينة الـCNC كانت عطلانة، هيسلموا بعد يومين.' }, as('ahmed'));
  await call(`/api/admin/orders/${O.late.id}/notes`, { text: 'بلّغت العميل بالتأخير على واتساب ووافق يستنى.' }, as('ahmed'));
});

// ---- Catalogue and prices ----
on(-6, '10:15', 'Management changes the mug price', () => call('/api/admin/catalog/mug', { prices: { basePrice: 270 } }, { ...as('mona'), method: 'PUT' }));
on(-6, '12:10', 'Catalogue asks to pause the magic mug', async () => {
  wait.pause = approvalId(await call('/api/admin/catalog/magicmug', { status: 'hidden', hiddenReason: 'stock', hiddenNote: 'المجات السحرية السادة خلصت. راجعة أول يناير.', showAgainOn: dayStr(32) }, { ...as('karim'), method: 'PUT', ok: [202] }));
});
on(-6, '12:40', 'Management approves the pause', () => approve(wait.pause));

// ---- Rights requests ----
on(-6, '11:05', 'a rights request arrives', () => call('/api/takedown', { name: 'ليلى حسن (تجريبي)', contact: 'laila.test@example.com', owner: 'استوديو لمسة للرسم (تجريبي)', link: '', details: 'الرسمة دي من شغلي ومنشورة على صفحتي من سنة ٢٠٢٤. ياريت تشيلوها من الموقع.' }, { ip: '10.20.2.11' }));
on(-5, '10:00', 'Operations closes the rights request', async () => {
  const td = (await call('/api/admin/takedowns', undefined, as('ahmed'))).takedowns || [];
  if (td[0]) await call(`/api/admin/takedowns/${td[0].id}`, { status: 'done', note: 'وقّفنا التصميم ورديت عليها بالإيميل.' }, { ...as('ahmed'), method: 'PATCH' });
});

// ---- eight: eight pieces at mixed stages ----
on(-6, '12:30', 'eight: Hadeer opens an account and orders eight pieces for her café', async () => {
  await signup(C.hadeer);
  const c = C.hadeer;
  await place('eight', c, [
    await design(c, 'tshirt', { color: 'black', size: 'M', label: 'Cafe tee', text: 'كافيه هدير' }),
    await design(c, 'mug', { label: 'Cafe mug', text: 'كافيه هدير' }),
    await design(c, 'bizcards', { color: 'kraft', size: '500', label: 'Cafe cards', text: 'كافيه هدير' }),
    await design(c, 'hoodie', { color: 'cream', size: 'L', label: 'Cafe hoodie', text: 'كافيه هدير' }),
    await design(c, 'tote', { color: 'natural', label: 'Cafe tote', text: 'كافيه هدير' }),
    await design(c, 'engrplaque', { size: '13x18', label: 'Cafe plaque', text: 'أهلًا بيكم' }),
    await design(c, 'poster', { color: 'black', size: '45x60', label: 'Cafe poster', text: 'المنيو' }),
    await design(c, 'woodnameplate', { color: 'walnut', size: '25x7', label: 'Cafe desk name', text: 'هدير مصطفى' }),
  ], { notes: 'افتتاح الكافيه قريب. ابعتوا الحاجات كلها مع بعض.' });
  await sendShot(O.eight);
});
on(-6, '13:20', 'eight: paid', () => pay('sara', O.eight));
on(-6, '15:00', 'eight: the first three pieces are sent', async () => {
  const it = O.eight.items;
  await send('ahmed', it[0], 'garment', -3);
  await send('ahmed', it[1], 'mugs', -3);
  await send('ahmed', it[2], 'paper', -1);
});
on(-3, '13:30', 'eight: the T-shirt and the mug are back and checked (the order gets a shelf)', async () => { await madeAndChecked('ahmed', O.eight.items[0]); await madeAndChecked('ahmed', O.eight.items[1]); });
on(-3, '14:00', 'eight: the hoodie, the tote and the plaque are sent', async () => {
  const it = O.eight.items;
  await send('ahmed', it[3], 'garment', 0);
  await send('ahmed', it[4], 'garment', 1);
  await send('ahmed', it[5], 'laser', 2);
});
on(-2, '12:20', 'eight: steps the printers and workshops reported', async () => {
  const it = O.eight.items;
  for (const s of ['received', 'working', 'ready']) await step('ahmed', it[2], s);
  for (const s of ['received', 'working']) await step('ahmed', it[3], s);
  await step('ahmed', it[4], 'received');
  await step('ahmed', it[5], 'received');
});
on(-1, '11:10', 'eight: the cards are back (waiting for the check); the hoodie is ready; the tote is being made; the poster is sent', async () => {
  const it = O.eight.items;
  await back('ahmed', it[2]);
  await step('ahmed', it[3], 'ready');
  await step('ahmed', it[4], 'working');
  await send('ahmed', it[6], 'paper', 2);
  // (The wooden desk name, the eighth piece, still waits to be sent.)
});

// ---- changes: the customer's own picture on a hoodie: changes asked from the customer ----
on(-5, '11:00', 'changes: Salma orders a hoodie with her own picture', async () => {
  await place('changes', C.salma, [await design(C.salma, 'hoodie', { color: 'navy', size: 'M', own: true, accepted: true, label: 'Salma own photo' })]);
  await sendShot(O.changes);
});
on(-5, '11:40', 'changes: paid', () => pay('sara', O.changes));
on(-5, '13:00', 'changes: Operations asks the customer for a better picture', () => call(`/api/admin/items/${O.changes.items[0]}/review`, { action: 'changes', note: 'الصورة جودتها ضعيفة وهتطلع مبكسلة على الهودي. ابعتي نسخة أوضح من فضلك.' }, as('ahmed')));

// ---- dtfWaiting: three DTF pieces: paid, waiting to be sent (they are listed in «فيلم DTF») ----
on(-5, '16:00', 'dtfWaiting: a guest orders a cap, a polo and a football shirt', async () => {
  const c = G.tamer;
  await place('dtfWaiting', c, [await design(c, 'cap', { color: 'navy', label: 'Tamer cap', text: 'T' }), await design(c, 'polo', { color: 'white', size: 'L', label: 'Tamer polo', text: 'تامر' }), await design(c, 'jersey', { color: 'red', size: 'M', label: 'Tamer jersey', text: '١٠' })]);
  await sendShot(O.dtfWaiting);
});
on(-4, '10:00', 'dtfWaiting: paid', () => pay('sara', O.dtfWaiting));

// ---- film: two DTF pieces on film F1, at the DTF printer ----
on(-5, '17:00', 'film: Karim orders a lunch bag and a pencil case', async () => {
  const c = C.karimb;
  await place('film', c, [await design(c, 'lunchbag', { color: 'navy', label: 'Karim lunch bag', text: 'آدم' }), await design(c, 'pencilcase', { color: 'natural', label: 'Karim pencil case', text: 'آدم' })]);
  await sendShot(O.film);
});
on(-4, '10:05', 'film: paid', () => pay('sara', O.film));
// (Sent by Management: Operations is answered "not in your role" on this route. See README.md, "Found on the way".)
on(-2, '11:00', 'film: one DTF film for both pieces, sent to the DTF printer', () => call('/api/admin/dtf-film/send', { itemIds: O.film.items, houseId: H.dtf.id, channel: 'whatsapp', due: dayFor(EV.day, 0), note: 'فيلم واحد للقطعتين.' }, as('mona')));

// ---- embroidery: an embroidered T-shirt: reviewed and approved, at the embroidery workshop (unpriced work) ----
on(-4, '11:00', 'embroidery: Omar opens an account and orders an embroidered T-shirt', async () => {
  await signup(C.omar);
  await place('embroidery', C.omar, [await design(C.omar, 'tshirt', { color: 'navy', size: 'XL', method: 'embroidery', label: 'Omar embroidery', text: 'عمر' })]);
  await sendShot(O.embroidery);
});
on(-4, '11:40', 'embroidery: paid', () => pay('sara', O.embroidery));
on(-4, '12:30', 'embroidery: Operations approves it in the review', () => call(`/api/admin/items/${O.embroidery.items[0]}/review`, { action: 'approve', note: 'التطريز واضح، ٣ ألوان خيط.' }, as('ahmed')));
on(-3, '10:20', 'embroidery: sent to the embroidery workshop', () => send('ahmed', O.embroidery.items[0], 'emb', 1));
on(-1, '12:00', 'embroidery: the workshop is working on it', async () => { await step('ahmed', O.embroidery.items[0], 'received'); await step('ahmed', O.embroidery.items[0], 'working'); });

// ---- redo: three T-shirts: back, a problem at the check: to be made again (not sent again yet) ----
on(-4, '13:00', 'redo: Omar orders three T-shirts', async () => {
  await place('redo', C.omar, [await design(C.omar, 'tshirt', { color: 'heather', size: 'L', qty: 3, label: 'Omar team tees', text: 'فريق الجندي' })]);
  await sendShot(O.redo);
});
on(-4, '13:40', 'redo: paid', () => pay('sara', O.redo));
on(-4, '14:20', 'redo: sent', () => send('ahmed', O.redo.items[0], 'garment', -2));
on(-2, '14:00', 'redo: back', async () => { for (const s of ['received', 'working', 'ready']) await step('ahmed', O.redo.items[0], s); await back('ahmed', O.redo.items[0]); });
on(-2, '14:30', 'redo: the check finds a problem: to be made again, charged to the workshop', () => redo('ahmed', O.redo.items[0], 'الطباعة مايلة على قطعتين من التلاتة.', 'house'));

// ---- redoSent: a mug: a problem at the check, sent again to be redone ----
on(-4, '15:00', 'redoSent: a guest orders a mug', async () => {
  await place('redoSent', G.farida, [await design(G.farida, 'mug', { size: '15oz', label: 'Farida mug', text: 'فريدة' })]);
  await sendShot(O.redoSent);
});
on(-4, '15:40', 'redoSent: paid', () => pay('sara', O.redoSent));
on(-4, '16:10', 'redoSent: sent', () => send('ahmed', O.redoSent.items[0], 'mugs', -2));
on(-2, '15:00', 'redoSent: back with a problem', async () => { for (const s of ['received', 'working', 'ready']) await step('ahmed', O.redoSent.items[0], s); await back('ahmed', O.redoSent.items[0]); await redo('ahmed', O.redoSent.items[0], 'الألوان طالعة باهتة والاسم مش واضح.', 'house'); });
on(-1, '10:30', 'redoSent: sent again to be redone', () => send('ahmed', O.redoSent.items[0], 'mugs', 1, { note: 'إعادة: الألوان كانت باهتة.' }));

// ---- booklet: the biggest print job: a 32-page booklet, 100 copies, a sample first ----
on(-4, '16:30', 'booklet: a nursery orders 100 booklets of 32 pages', async () => {
  const c = G.nursery;
  const pages = ['front', ...Array.from({ length: 30 }, (_, i) => `p${i + 2}`), 'back'];
  await place('booklet', c, [await design(c, 'booklets', { color: 'matte', size: '32-100', sideIds: pages, label: 'Nursery booklet', text: 'دليل الحضانة ٢٠٢٧' })], { notes: 'محتاجين الكتيبات قبل اجتماع أولياء الأمور. ياريت فاتورة باسم الحضانة.' });
  await sendShot(O.booklet);
});
on(-3, '10:00', 'booklet: paid', () => pay('sara', O.booklet));
on(-3, '10:50', 'booklet: sent to the paper printer, a sample first', () => send('ahmed', O.booklet.items[0], 'paper', 1, { needsSample: true, note: 'اطبعوا نسخة واحدة الأول وابعتوا صورتها.' }));
on(-2, '11:10', 'booklet: the printer has it', () => step('ahmed', O.booklet.items[0], 'received'));
on(-1, '15:30', 'booklet: the sample photo arrives (waiting for our OK)', () => photo('SAMPLE COPY', '#e3dccf').then((p) => call(`/api/admin/items/${O.booklet.items[0]}/house-sample`, p, as('ahmed'))));

// ---- coupon: an order with the discount code: paid, waiting to be sent ----
on(-4, '18:00', 'coupon: Youssef orders with the code WELCOME10', async () => {
  await place('coupon', C.youssef, [await design(C.youssef, 'tshirt', { color: 'sand', size: 'L', label: 'Youssef code tee', text: 'أحلى أب' })], { coupon: 'WELCOME10' });
  await sendShot(O.coupon);
});
on(-3, '10:10', 'coupon: paid', () => pay('sara', O.coupon));

// ---- wrap: a UV DTF wrap with «لزقها لي» and its glass: the wrap is back and checked, the order is ready to ship ----
on(-4, '19:00', 'wrap: Nourhan opens an account and orders a wrap to be stuck on a glass', async () => {
  await signup(C.nourhan);
  const wrap = await design(C.nourhan, 'uvwrap16', { options: { apply: 'apply' }, label: 'Nourhan wrap', text: 'نور' });
  const glass = await blank(C.nourhan, 'glasscan16', 1);
  await place('wrap', C.nourhan, [wrap, glass]);
  await sendShot(O.wrap);
});
on(-3, '10:15', 'wrap: paid', () => pay('sara', O.wrap));
on(-3, '10:30', 'wrap: the wrap is sent to the UV printer', () => send('ahmed', O.wrap.items[0], 'mugs', -1));
on(-1, '10:20', 'wrap: the wrap is back and checked; the plain glass is taken for packing', async () => { await madeAndChecked('ahmed', O.wrap.items[0]); await good('ahmed', O.wrap.items[1]); });

// ---- gift: two mugs with a gift from Management ----
on(-3, '17:30', 'gift: a guest orders two mugs', async () => {
  await place('gift', G.doaa, [await design(G.doaa, 'mug', { qty: 2, label: 'Doaa mugs', text: 'ماما وبابا' })]);
  await sendShot(O.gift);
});
on(-2, '10:30', 'gift: paid', () => pay('sara', O.gift));
on(-2, '10:50', 'gift: Management adds a gift (one more mug, with a card)', () => call(`/api/admin/orders/${O.gift.id}/gifts`, { kind: 'copy', itemId: O.gift.items[0], qty: 1, message: 'هدية من إبداع: شكرًا إنك من أول عملائنا.', surprise: true }, as('mona')));
on(-1, '13:10', 'gift: the two mugs are sent (the gift mug still waits)', () => send('ahmed', O.gift.items[0], 'mugs', 1));

// ---- backCheck: invitations: back with us, waiting for the check (unpriced work at a printer that has a price list) ----
on(-3, '14:00', 'backCheck: a guest orders invitation cards', async () => {
  await place('backCheck', G.rana, [await design(G.rana, 'invitations', { color: 'pearl', qty: 40, label: 'Rana invitations', text: 'دعوة خطوبة' })]);
  await sendShot(O.backCheck);
});
on(-3, '14:40', 'backCheck: paid', () => pay('sara', O.backCheck));
on(-3, '15:10', 'backCheck: sent', () => send('ahmed', O.backCheck.items[0], 'paper', -1));
on(-1, '17:00', 'backCheck: back, waiting for the check', async () => { for (const s of ['received', 'working', 'ready']) await step('ahmed', O.backCheck.items[0], s); await back('ahmed', O.backCheck.items[0]); });

// ---- express: an express order: ready at the printer ----
on(-2, '09:10', 'express: Hadeer orders a mug, express', async () => {
  await place('express', C.hadeer, [await design(C.hadeer, 'mug', { label: 'Hadeer express mug', text: 'عيد ميلاد سعيد' })], { express: true, notes: 'مستعجلة: عيد ميلاد بنتي.' });
  await sendShot(O.express);
});
on(-2, '09:40', 'express: paid', () => pay('sara', O.express));
on(-2, '09:55', 'express: sent', () => send('ahmed', O.express.items[0], 'mugs', -1, { note: 'مستعجل.' }));
on(-1, '16:00', 'express: ready at the printer', async () => { for (const s of ['received', 'working', 'ready']) await step('ahmed', O.express.items[0], s); });

// ---- ready: a door sign: made and checked: ready to ship ----
on(-2, '11:30', 'ready: Nourhan orders a door sign', async () => {
  await place('ready', C.nourhan, [await design(C.nourhan, 'doorsign', { color: 'walnut', size: '30x15', label: 'Nourhan door sign', text: 'عائلة عادل' })]);
  await sendShot(O.ready);
});
on(-2, '12:00', 'ready: paid', () => pay('sara', O.ready));
on(-2, '12:30', 'ready: sent', () => send('ahmed', O.ready.items[0], 'laser', -1));
on(-1, '18:00', 'ready: back and checked', () => madeAndChecked('ahmed', O.ready.items[0]));

// ---- partial: paid less than due ----
on(-2, '16:00', 'partial: Mazen opens an account, orders a T-shirt and transfers part of it', async () => {
  await signup(C.mazen);
  await place('partial', C.mazen, [await design(C.mazen, 'tshirt', { color: 'black', size: 'L', label: 'Mazen tee', text: 'مازن' })]);
  await sendShot(O.partial, 300);
});
on(-2, '17:30', 'partial: Finance records 300 (less than due)', async () => {
  await pay('sara', O.partial, 300);
  await call(`/api/admin/orders/${O.partial.id}/notes`, { text: 'كلمته: هيحوّل الباقي بكرة.' }, as('sara'));
});

// ---- ownUpload: the customer's own picture: paid, waiting in the review ----
on(-2, '18:00', 'ownUpload: Mazen orders a T-shirt with his own picture', async () => {
  await place('ownUpload', C.mazen, [await design(C.mazen, 'tshirt', { color: 'white', size: 'L', own: true, accepted: true, label: 'Mazen own photo' })]);
  await sendShot(O.ownUpload);
});
on(-1, '10:05', 'ownUpload: paid', () => pay('sara', O.ownUpload));

// ---- readyDesign: a ready design, 50 mugs for a company: paid, waiting in the review ----
on(-2, '21:00', 'readyDesign: a company orders 50 mugs of a ready design', async () => {
  const lib = ((await call('/api/library')).designs || []).find((x) => (x.products || [x.product]).includes('mug') && !x.licensed);
  await place('readyDesign', G.walid, [await design(G.walid, 'mug', { qty: 50, lib: lib && lib.id, label: 'Ready design x50' })], { notes: 'هدايا رأس السنة للموظفين. محتاجين فاتورة باسم الشركة.' });
  await sendShot(O.readyDesign);
});
on(-1, '10:20', 'readyDesign: paid', () => pay('sara', O.readyDesign));

// ---- notArrived: a transfer that did not arrive; Operations asks to cancel (waiting for Management) ----
on(-1, '13:00', 'notArrived: a guest orders two caps and sends a screenshot', async () => {
  await place('notArrived', G.islam, [await design(G.islam, 'cap', { color: 'white', qty: 2, label: 'Islam caps', text: 'إ' })]);
  await sendShot(O.notArrived);
});
on(-1, '16:20', 'notArrived: Finance: the money did not arrive', () => call(`/api/admin/orders/${O.notArrived.id}/payments/not-found`, {}, as('sara')));
on(-1, '19:10', 'notArrived: Operations asks to cancel it (waiting for Management)', async () => {
  wait.cancel2 = approvalId(await call(`/api/admin/orders/${O.notArrived.id}/cancel`, { reason: 'التحويل ما وصلش والعميل ما بيردش على واتساب.' }, { ...as('ahmed'), ok: [202] }));
});

// ---- overWaiting: paid more than due: waiting for Management ----
on(-1, '18:10', 'overWaiting: a guest orders a poster and transfers too much', async () => {
  await place('overWaiting', G.hany, [await design(G.hany, 'poster', { color: 'white', size: '30x40', label: 'Hany poster', text: 'القاهرة' })]);
  await sendShot(O.overWaiting, O.overWaiting.total + 75);
});
on(-1, '19:00', 'overWaiting: Finance records what arrived (waits for Management)', async () => { wait.over2 = approvalId(await pay('sara', O.overWaiting, O.overWaiting.total + 75)); });

// ---- More requests for Management: rejected, taken back, waiting ----
on(-3, '16:00', 'Marketing asks for a free-shipping code', async () => {
  wait.freeship = approvalId(await call('/api/admin/coupons', { code: 'FREESHIP', type: 'freeship', active: true }, { ...as('nada'), ok: [202] }));
});
on(-3, '17:15', 'Management says no, with a note', () => reject(wait.freeship, 'مش دلوقتي: الشحن المجاني فوق ١٥٠٠ ج.م. كفاية الشهر ده.'));
on(-2, '10:00', 'Catalogue asks to pause the hoodie', async () => {
  wait.hoodie = approvalId(await call('/api/admin/catalog/hoodie', { status: 'hidden', hiddenReason: 'season', hiddenNote: 'نوقفه لحد ما نصور الألوان الجديدة.' }, { ...as('karim'), method: 'PUT', ok: [202] }));
});
on(-2, '10:35', 'Management rejects the hoodie pause', () => reject(wait.hoodie, 'الهودي أكتر حاجة بتتباع في الشتا. صوّر الألوان وهو معروض.'));
on(-2, '18:20', 'Operations asks to cancel the part-paid order, then takes the request back', async () => {
  const id = approvalId(await call(`/api/admin/orders/${O.partial.id}/cancel`, { reason: 'العميل دفع جزء بس.' }, { ...as('ahmed'), ok: [202] }));
  if (id) await call(`/api/admin/approvals/${id}`, undefined, { ...as('ahmed'), method: 'DELETE' });
});
on(-1, '19:30', 'Marketing asks for a new-year code (waiting)', async () => {
  wait.newyear = approvalId(await call('/api/admin/coupons', { code: 'NEWYEAR15', type: 'percent', value: 15, maxDiscount: 150, active: true }, { ...as('nada'), ok: [202] }));
});
on(-1, '19:45', 'Catalogue asks to pause the Ramadan tablecloth (waiting)', async () => {
  wait.cloth = approvalId(await call('/api/admin/catalog/tablecloth', { status: 'hidden', hiddenReason: 'season', hiddenNote: 'منتج موسمي: يرجع قبل رمضان.' }, { ...as('karim'), method: 'PUT', ok: [202] }));
});

// ---- Credit by hand, the team ----
on(-8, '18:00', 'Management gives Menna a small credit by hand', () => call(`/api/admin/wallets/${C.menna.phone}`, { amount: 50, note: 'اعتذار عن تأخير الرد عليها في أول طلب.' }, as('mona')));
on(-8, '18:30', 'Management turns Tarek off (he left the team)', async () => {
  const list = (await call('/api/admin/staff', undefined, as('mona'))).staff || [];
  const t = list.find((x) => x.username === 'tarek');
  if (t) await call(`/api/admin/staff/${t.id}`, { active: false }, { ...as('mona'), method: 'PATCH' });
});
on(-1, '09:30', 'the storekeeper signs in', () => call('/api/admin/login', { username: 'hassan', password: PASS }, { ip: staffIp.hassan }));
on(-1, '20:30', 'Management adds a member who has not opened the set-up link yet', () => member('mona', 'يارا', 'yara', ['operations'], false));

// ---- Today (left at the real time) ----
on(0, 'now', 'a second rights request (open)', () => call('/api/takedown', { name: 'عمرو شوقي (تجريبي)', contact: 'amr.test@example.com', owner: 'دلتا كوفي (علامة تجريبية)', link: '', details: 'اللوجو اللي على التصميم ده علامة تجارية مسجلة باسم شركتنا.' }, { ip: '10.20.2.12' }));
on(0, 'now', 'shot: an order with a transfer screenshot, not looked at yet', async () => {
  await place('shot', C.salma, [await design(C.salma, 'tote', { color: 'natural', label: 'Salma tote', text: 'سلمى' })], { notes: 'لو ينفع الشنطة تتغلف هدية.' });
  await sendShot(O.shot);
});
on(0, 'now', 'unpaid: a new order, not paid yet', async () => {
  await place('unpaid', G.sandy, [await design(G.sandy, 'tshirt', { color: 'red', size: 'S', label: 'Sandy tee', text: 'ساندي' })]);
});

// =====================================================================================================================
/** `node seed-1.js <port> backup`: the one step made AFTER seed-1-dates.js, so the backup holds the data as it stays. */
async function backupOnly() {
  const ip = '10.30.0.13';
  const mona = (await call('/api/admin/login', { username: 'mona', password: PASS }, { ip })).token;
  if (!mona) { console.error('Could not sign in as Management (mona). Was seed-1.js run on this data?'); process.exit(2); }
  // (Reading the orders first lets the site cancel the unpaid order whose hold ran out, before the backup is made.)
  await call('/api/admin/orders', undefined, { token: mona, ip });
  if (((await call('/api/admin/backups', undefined, { token: mona, ip })).backups || []).length) { console.log('A backup is already there: nothing to do.'); return; }
  await call('/api/admin/backups', {}, { token: mona, ip });
  for (let i = 0; i < 240; i++) { const b = await call('/api/admin/backups', undefined, { token: mona, ip }); if (!b.making) break; await new Promise((r) => setTimeout(r, 250)); }
  const made = (await call('/api/admin/backups', undefined, { token: mona, ip })).backups || [];
  console.log(`Backups now: ${made.length}`);
  process.exit(errors.length || !made.length ? 1 : 0);
}

(async () => {
  const ping = await fetch(base + '/api/products').catch(() => null);
  if (!ping || ping.status !== 200) { console.error(`No server answers on ${base}. Start one first (see README.md).`); process.exit(2); }
  const pj = await ping.json();
  PRODUCTS = pj.products || pj;
  if (process.argv[3] === 'backup') return backupOnly();
  // The emergency sign-in (the shared local password) is the story's first moment: the first Management accounts are made with it.
  const t0 = Date.now();
  staffIp.owner = '10.30.0.1';
  S.owner = (await call('/api/admin/login', { password: ADMIN_PASSWORD }, { ip: staffIp.owner })).token;
  if (!S.owner) { console.error('The emergency sign-in did not work (ADMIN_PASSWORD).'); process.exit(2); }
  const have = await call('/api/admin/orders', undefined, as('owner'));
  const staff = await call('/api/admin/staff', undefined, as('owner'));
  if ((have.orders || have.list || []).length || (staff.staff || []).length) { console.error('This server already has orders or a team. seed-1.js needs a FRESH data folder.'); process.exit(2); }

  story.sort((a, b) => a.day - b.day || (a.time === 'now') - (b.time === 'now') || a.time.localeCompare(b.time) || a.n - b.n);
  const marks = [];
  let last = 0;
  for (const ev of story) {
    let target = ev.time === 'now' ? null : cairoMoment(ev.day, ev.time);
    // (Two steps written for the same minute: the second is a minute later, so the story never runs backwards.)
    if (target !== null && target <= last) target = last + 60e3;
    if (target !== null && target >= START) throw new Error(`the story reaches today before its "now" steps, at "${ev.label}"`);
    if (target !== null) last = target;
    EV = ev;
    where = ev.label;
    marks.push({ real: marks.length ? Date.now() : t0, target: target === null ? null : new Date(target).toISOString(), day: ev.day, label: ev.label });
    console.log(`${ev.time === 'now' ? 'today' : `day ${ev.day} ${ev.time}`} · ${ev.label}`);
    await ev.fn();
    // (A breath between steps, so a row written at the very end of one step is never dated by the next.)
    await new Promise((r) => setTimeout(r, 15));
  }
  marks.push({ real: Date.now(), target: null, day: 0, label: 'end' });
  fs.writeFileSync(MARKS_FILE, JSON.stringify({ port: Number(PORT), start: new Date(START).toISOString(), marks, orders: Object.fromEntries(Object.entries(O).map(([k, o]) => [k, o.number])) }, null, 1));

  console.log('\nOrders: ' + Object.entries(O).map(([k, o]) => `${k}=${o.number}`).join(' '));
  console.log(`Marks written to ${MARKS_FILE}`);
  console.log(errors.length ? `\n${errors.length} step(s) answered with an error:\n- ${errors.join('\n- ')}` : '\nEvery step went through.');
  console.log(`\nNext: stop the server;  node seed-1-dates.js <data folder> ${MARKS_FILE};  start the server again;  node seed-1.js ${PORT} backup;  node check-golden.js ${PORT}`);
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
