// G's seed, step 1: through the real APIs of my local server (port 4497, made-up data only).
// Sign in, payment details, two team members (Management, Operations), three designs, one order, paid.
const fs = require('fs'); const zlib = require('zlib');
const B = 'http://127.0.0.1:4497'; const OUT = '/tmp/claude-0/s/648517087483/scratchpad/remake/g/seed.json';
function png(w, h, rgb = [30, 30, 30]) {
  const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = table[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 4 + 1) + 1 + x * 4; const on = ((x / 40 | 0) + (y / 40 | 0)) % 2; raw[o] = on ? rgb[0] : 240; raw[o + 1] = on ? rgb[1] : 180; raw[o + 2] = on ? rgb[2] : 60; raw[o + 3] = 255; }
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#e85d2a"/></svg>');
const j = async (r) => { const t = await r.text(); try { return { s: r.status, b: JSON.parse(t) }; } catch (e) { return { s: r.status, b: t }; } };
const call = (m, url, body, h = {}) => fetch(B + url, { method: m, headers: { 'Content-Type': 'application/json', 'x-lang': 'ar', ...h }, body: body === undefined ? undefined : JSON.stringify(body) }).then(j);
async function design(body) {
  const r = await call('POST', '/api/designs', { sides: { front: { editor: { objects: [{ type: 'i-text', text: 'إبداع' }] } } }, ...body });
  if (r.s !== 201) throw new Error('design ' + JSON.stringify(r));
  const { id, uploadToken, files } = r.b;
  for (const name of files) {
    const up = await fetch(`${B}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken, 'Content-Type': 'application/octet-stream' }, body: name.endsWith('.svg') ? SVG : name.includes('print') ? png(1200, 1600) : png(240, 288) });
    if (up.status !== 204) throw new Error('file ' + name + ' ' + up.status);
  }
  const done = await call('POST', `/api/designs/${id}/complete`, undefined, { 'x-upload-token': uploadToken });
  if (done.s !== 200) throw new Error('complete ' + JSON.stringify(done));
  return id;
}
(async () => {
  const lg = await call('POST', '/api/admin/login', { password: process.env.ADMIN_PASSWORD }); const T = { Authorization: 'Bearer ' + lg.b.token };
  console.log('login', lg.s);
  console.log('pay', (await call('PUT', '/api/admin/pay-settings', { wallet: '01000000000', instapay: 'ebda3@instapay', holdHours: 24 }, T)).s);
  const ops = await call('POST', '/api/admin/staff', { name: 'Ahmed', username: 'ahmed', roles: ['operations'], password: process.env.MOCK_OPS_PW }, T); console.log('ops', ops.s, ops.b.code || '');
  const mg = await call('POST', '/api/admin/staff', { name: 'Mona', username: 'mona', roles: ['owner'] }, T); console.log('mgmt', mg.s, mg.b.code || '');
  if (mg.b.setupLink) { const tok = (mg.b.setupLink.match(/[#?&/=]([A-Za-z0-9_-]{20,})$/) || [])[1] || mg.b.setupLink.split(/[=#/]/).pop(); const su = await call('POST', '/api/admin/setup', { token: tok, password: process.env.MOCK_MGMT_PW }); console.log('setup', su.s, JSON.stringify(su.b).slice(0, 80)); }
  const Q = [['white', 'S', 1], ['white', 'M', 3], ['white', 'L', 2], ['black', 'M', 4], ['black', 'L', 3], ['black', 'XL', 2], ['navy', 'M', 2], ['navy', 'L', 2], ['red', 'S', 2], ['heather', 'L', 2]];
  const shirt = await design({ productId: 'tshirt', color: 'white', size: 'M', quantities: Q.map(([color, size, qty]) => ({ color, size, qty })) });
  const mug = await design({ productId: 'mug', color: 'white', size: '11oz' });
  const cards = await design({ productId: 'bizcards', color: 'matte', size: '100', quantities: [{ color: 'matte', size: '100', qty: 2 }] });
  const q = await call('POST', '/api/cart/quote', { designIds: [shirt, mug, cards] }); console.log('quote', q.s, q.b.total);
  const approvals = {}; for (const id of [shirt, mug, cards]) { const pr = await call('GET', `/api/designs/${id}/proof`); approvals[id] = { proofHash: pr.b.proofHash }; }
  const o = await call('POST', '/api/orders', { approvals, payWith: 'wallet', customer: { name: 'سارة أحمد', phone: '01012345678', email: 'sara@example.com', governorate: 'giza', city: 'الدقي', address: '١٢ شارع التحرير' }, designIds: [shirt, mug, cards] });
  console.log('order', o.s, o.b.number, o.b.id, o.b.code || '', o.b.total);
  fs.writeFileSync(OUT, JSON.stringify({ token: lg.b.token, order: o.b, designs: { shirt, mug, cards } }, null, 1));
  const amt = o.b.total || (o.b.payment && o.b.payment.amount);
  const p = await call('POST', `/api/admin/orders/${o.b.id}/payments`, { amount: amt }, T); console.log('paid', p.s, p.b.status, p.b.code || '');
})().catch((e) => { console.error(e); process.exit(1); });
