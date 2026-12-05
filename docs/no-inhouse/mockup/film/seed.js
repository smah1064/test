'use strict';
// Seeds a throwaway shop (test/e2e/helpers.js startServer) with seven T-shirt orders printed by DTF, as the «فيلم DTF»
// tab lists them today, for the pictures of docs/no-inhouse/plan.md §3.1.7 (N-4). Nothing here touches the real site.
const sharp = require('sharp');

/** A small T-shirt preview: the shirt in its colour with a simple print on its chest (Latin text only, as the films). */
function shirtSvg(fill, ink, word, shape) {
  const dark = ['#20232b', '#1f2a44', '#24452f', '#b3262e'].includes(fill);
  const line = dark ? '#000' : '#c9c9c9';
  const art = shape === 'star'
    ? `<polygon points="150,118 160,146 190,146 166,164 175,192 150,175 125,192 134,164 110,146 140,146" fill="${ink}"/>`
    : shape === 'heart'
      ? `<path d="M150 190 C110 160 112 128 132 124 C142 122 148 128 150 134 C152 128 158 122 168 124 C188 128 190 160 150 190Z" fill="${ink}"/>`
      : `<circle cx="150" cy="155" r="34" fill="none" stroke="${ink}" stroke-width="8"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="360" viewBox="0 0 300 360">
    <rect width="300" height="360" fill="#f3f1ec"/>
    <path d="M100 40 L60 58 L18 110 L56 140 L78 120 L78 330 L222 330 L222 120 L244 140 L282 110 L240 58 L200 40 C190 62 170 72 150 72 C130 72 110 62 100 40Z" fill="${fill}" stroke="${line}" stroke-width="2"/>
    ${art}
    <text x="150" y="236" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" font-size="26" fill="${ink}">${word}</text>
  </svg>`;
}
const solid = (w, h, rgb) => sharp({ create: { width: w, height: h, channels: 4, background: { ...rgb, alpha: 1 } } }).png().toBuffer();

const SHIRTS = [
  { name: 'منى علي', color: 'black', size: 'M', fill: '#20232b', ink: '#f2c94c', word: 'MONA', shape: 'star' },
  { name: 'أحمد سمير', color: 'white', size: 'L', fill: '#ffffff', ink: '#d0342c', word: 'AHMED', shape: 'heart' },
  { name: 'سارة حسن', color: 'navy', size: 'S', fill: '#1f2a44', ink: '#ffffff', word: 'SARA', shape: 'ring', back: true },
  { name: 'ياسمين فؤاد', color: 'red', size: 'M', fill: '#b3262e', ink: '#ffffff', word: 'YASMIN', shape: 'star' },
  { name: 'كريم عادل', color: 'heather', size: 'XL', fill: '#b9bcc2', ink: '#20232b', word: 'KARIM', shape: 'ring' },
  { name: 'هبة محمود', color: 'sand', size: 'L', fill: '#e6d3b3', ink: '#24452f', word: 'HEBA', shape: 'heart' },
  { name: 'عمر خالد', color: 'forest', size: 'M', fill: '#24452f', ink: '#f2c94c', word: 'OMAR', shape: 'star' },
];

async function seed(srv) {
  const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const asOwner = async (url, method, body) => {
    const r = await fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`${method} ${url}: ${r.status} ${await r.text()}`);
    return r.json();
  };
  const ids = [];
  for (const s of SHIRTS) {
    const side = { editor: { objects: [{ type: 'i-text', text: s.word }] } };
    const r = await (await post('/api/designs', { productId: 'tshirt', color: s.color, size: s.size, sides: s.back ? { front: side, back: side } : { front: side } })).json();
    if (!r.files) throw new Error(JSON.stringify(r));
    const preview = await sharp(Buffer.from(shirtSvg(s.fill, s.ink, s.word, s.shape))).png().toBuffer();
    for (const f of r.files) {
      const body = f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await solid(1200, 1600, { r: 200, g: 30, b: 60 }) : preview;
      await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
    }
    await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
    const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
    const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
    const o = await post('/api/orders', { customer: { name: s.name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
    if (o.status !== 201) throw new Error(await o.text());
    const order = await o.json();
    await asOwner(`/api/admin/items/${order.items[0].id}`, 'PATCH', { process: 'dtf' });
    ids.push(order.items[0].id);
  }
  return ids;
}
module.exports = { seed, SHIRTS };
