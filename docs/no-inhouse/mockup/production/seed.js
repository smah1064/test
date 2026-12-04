'use strict';
// The pictures' story, made with real orders through the real server (docs/no-inhouse/plan.md §3.1): the rows on
// «الإنتاج», the job card and «اليوم» are the dashboard's own, drawn from these. Only what changes is rewritten after
// (render.js). One shop per language, so the customers' and the printers' names read in that language.
//
//  Not sent yet («مستني يتبعت»): a mug (express, Salma), a T-shirt (Omar), and a plain glass set (Nadia: no printing,
//   straight to packing).
//  At printers & workshops («عند المطابع والورش»): a mug at Al Nour print shop (agreed in 2 days), a T-shirt at Al Amal
//   embroidery workshop (they are working on it, agreed tomorrow), a mug at Al Nour past its agreed day (yesterday).
//  Back, to check («رجعت ومستنية الفحص»): a mug back from Al Nour.
const sharp = require('sharp');

const NAMES = {
  ar: {
    nour: 'مطبعة النور', amal: 'ورشة الأمل للتطريز',
    salma: 'سلمى أحمد', omar: 'عمر خالد', nadia: 'نادية فؤاد', hany: 'هاني مصطفى', mariam: 'مريم سامي', youssef: 'يوسف عادل', laila: 'ليلى حسن',
  },
  en: {
    nour: 'Al Nour print shop', amal: 'Al Amal embroidery',
    salma: 'Salma Ahmed', omar: 'Omar Khaled', nadia: 'Nadia Fouad', hany: 'Hany Moustafa', mariam: 'Mariam Samy', youssef: 'Youssef Adel', laila: 'Laila Hassan',
  },
};
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

/** A small design picture: a coloured band with a word, so each row's thumbnail looks like a real design. */
function art(w, h, { bg = '#ffffff', ink = '#c8322f', word = 'ebda3' } = {}) {
  const fs = Math.round(Math.min(w / (word.length * 0.62), h * 0.5) * (w === h ? 0.56 : 1));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${bg}"/>
    <rect x="${w * 0.08}" y="${h * 0.18}" width="${w * 0.84}" height="${h * 0.64}" rx="${h * 0.08}" fill="${ink}" opacity="0.12"/>
    <text x="50%" y="56%" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="${fs}" fill="${ink}">${word}</text></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function seed(base, lang) {
  const N = NAMES[lang];
  const post = (url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': lang, ...headers }, body: JSON.stringify(body) });
  const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const admin = async (url, method, body) => {
    const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'x-lang': lang }, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await r.text();
    if (!r.ok) throw new Error(`${method} ${url}: ${r.status} ${text}`);
    return text ? JSON.parse(text) : null;
  };
  const customer = (name) => ({ name, phone: '01012345678', governorate: 'cairo', city: lang === 'ar' ? 'مدينة نصر' : 'Nasr City', address: lang === 'ar' ? '٣ شارع ٩' : '3 Street 9' });

  /** A designed product the customer approved at checkout (it waits, not sent yet). */
  async function designed(productId, color, size, who, look, delivery) {
    const r = await (await post('/api/designs', { productId, color, size, sides: { front: { editor: { objects: [{ type: 'i-text', text: look.word }] } } } })).json();
    if (!r.files) throw new Error(`design ${productId}: ${JSON.stringify(r)}`);
    for (const f of r.files) {
      let body;
      if (f.endsWith('.svg')) body = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>');
      else if (f.includes('print')) body = await art(look.pw, look.ph, { bg: 'rgba(0,0,0,0)', ink: look.ink, word: look.word });
      else body = await art(400, 400, { bg: look.bg, ink: look.ink, word: look.word });
      const u = await fetch(`${base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
      if (u.status !== 204) throw new Error(`upload ${f}: ${u.status}`);
    }
    await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
    return order([r.id], who, delivery);
  }
  async function order(ids, who, delivery) {
    const q = await (await post('/api/cart/quote', { designIds: ids, ...(delivery ? { delivery } : {}) })).json();
    const approvals = {};
    for (const id of ids) approvals[id] = { proofHash: (await (await fetch(`${base}/api/designs/${id}/proof`)).json()).proofHash };
    const o = await post('/api/orders', { customer: customer(N[who]), designIds: ids, expectedTotal: q.total, approvals, ...(delivery ? { delivery } : {}) });
    if (o.status !== 201) throw new Error(`order: ${o.status} ${await o.text()}`);
    return o.json();
  }
  const MUG = (word, ink) => ({ pw: 2590, ph: 1049, word, ink, bg: '#ffffff' });
  const TEE = (word, ink, bg = '#f4f4f4') => ({ pw: 3600, ph: 4800, word, ink, bg });

  const nour = await admin('/api/admin/houses', 'POST', { name: N.nour, whatsapp: '01112223344' });
  const amal = await admin('/api/admin/houses', 'POST', { name: N.amal, whatsapp: '01223334455' });
  const send = (itemId, h, due, extra = {}) => admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['png'], due: day(due), ...extra });

  const out = {};
  // Back, to check (oldest order first, as the lists sort).
  out.back = (await designed('mug', 'white', '11oz', 'laila', MUG('Laila', '#2f5d43'))).items[0];
  await send(out.back.id, nour, 1);
  await admin(`/api/admin/items/${out.back.id}/house-back`, 'POST', {});
  // At printers & workshops.
  out.late = (await designed('mug', 'white', '11oz', 'youssef', MUG('Youssef', '#1f2f54'))).items[0];
  await send(out.late.id, nour, 3);
  await admin(`/api/admin/items/${out.late.id}/house-plan`, 'POST', { due: day(-1) });
  out.awayTee = (await designed('tshirt', 'black', 'M', 'mariam', TEE('Mariam', '#f6cf4b', '#1f2023'))).items[0];
  await send(out.awayTee.id, amal, 1);
  await admin(`/api/admin/items/${out.awayTee.id}/house-step`, 'POST', { step: 'received' });
  await admin(`/api/admin/items/${out.awayTee.id}/house-step`, 'POST', { step: 'working' });
  out.awayMug = (await designed('mug', 'white', '11oz', 'hany', MUG('Hany', '#6b2232'))).items[0];
  await send(out.awayMug.id, nour, 2);
  // Not sent yet.
  out.tee = (await designed('tshirt', 'white', 'L', 'omar', TEE('Omar', '#c8322f'))).items[0];
  const { products } = await (await fetch(`${base}/api/products`)).json();
  const glass = products.find((p) => p.blank);
  const g = await (await post('/api/blanks', { productId: glass.id, qty: 6 })).json();
  out.plain = (await order([g.id], 'nadia')).items[0];
  out.mug = (await designed('mug', 'white', '11oz', 'salma', MUG('Salma', '#c8322f'), 'express')).items[0];
  out.houses = { nour, amal };
  out.token = token;
  return out;
}

module.exports = { seed, NAMES, day };
