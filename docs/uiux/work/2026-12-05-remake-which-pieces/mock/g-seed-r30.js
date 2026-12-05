// G's seed for r30-r38 (ux-spec §12): the sample order POD-1001 (23 T-shirts in 10 lines, a mug, cards), through the real APIs
// of my local server (made-up data only). Steps, each on its own scratch data folder copy:
//   base  team, payment details, the order paid, two printers / workshops («Cairo Print House» and the made-up
//         «Lotus Lane Print Workshop»), every item approved
//   plain the T-shirt and the mug sent whole to Cairo Print House and back: waiting at «عند المطابع والورش»
//   plan  the T-shirt split (part A white + black lines → Cairo Print House, part B navy, red, heather → Lotus Lane), both back
// Run: PORT=… ADMIN_PASSWORD=… MOCK_MGMT_PW=… MOCK_OPS_PW=… node g-seed-r30.js <step>   (sign-in words only from the environment)
const fs = require('fs'); const zlib = require('zlib');
const B = `http://127.0.0.1:${process.env.PORT}`; const OUT = '/tmp/claude-0/s/648517087483/scratchpad/remake/g/seed-r30.json';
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
const say = (k, r) => console.log(k, r.s, r.s >= 300 ? JSON.stringify(r.b).slice(0, 200) : '');
(async () => {
  const step = process.argv[2];
  if (step === 'base') {
    const lg = await call('POST', '/api/admin/login', { password: process.env.ADMIN_PASSWORD }); const T = { Authorization: 'Bearer ' + lg.b.token }; say('login', lg);
    say('pay', await call('PUT', '/api/admin/pay-settings', { wallet: '01000000000', instapay: 'ebda3@instapay', holdHours: 24 }, T));
    say('ops', await call('POST', '/api/admin/staff', { name: 'Ahmed', username: 'ahmed', roles: ['operations'], password: process.env.MOCK_OPS_PW }, T));
    const mg = await call('POST', '/api/admin/staff', { name: 'Mona', username: 'mona', roles: ['owner'] }, T); say('mgmt', mg);
    if (mg.b.setupLink) say('setup', await call('POST', '/api/admin/setup', { token: mg.b.setupLink.split(/[=#/]/).pop(), password: process.env.MOCK_MGMT_PW }));
    const Q = [['white', 'S', 1], ['white', 'M', 3], ['white', 'L', 2], ['black', 'M', 4], ['black', 'L', 3], ['black', 'XL', 2], ['navy', 'M', 2], ['navy', 'L', 2], ['red', 'S', 2], ['heather', 'L', 2]];
    const shirt = await design({ productId: 'tshirt', color: 'white', size: 'M', quantities: Q.map(([color, size, qty]) => ({ color, size, qty })) });
    const mug = await design({ productId: 'mug', color: 'white', size: '11oz' });
    const approvals = {}; for (const id of [shirt, mug]) { const pr = await call('GET', `/api/designs/${id}/proof`); approvals[id] = { proofHash: pr.b.proofHash }; }
    const o = await call('POST', '/api/orders', { approvals, payWith: 'wallet', customer: { name: 'سارة أحمد', phone: '01012345678', email: 'sara@example.com', governorate: 'giza', city: 'الدقي', address: '١٢ شارع التحرير' }, designIds: [shirt, mug] });
    say('order ' + o.b.number, o);
    say('paid', await call('POST', `/api/admin/orders/${o.b.id}/payments`, { amount: o.b.total }, T));
    const houses = {};
    for (const [k, name, wa] of [['cairo', 'Cairo Print House', '01011112222'], ['lotus', 'Lotus Lane Print Workshop', '01033334444']]) { const h = await call('POST', '/api/admin/houses', { name, whatsapp: wa, prefer: 'whatsapp', notes: '' }, T); say('house ' + name, h); houses[k] = h.b.id; }
    say('prices', await call('PUT', `/api/admin/houses/${houses.cairo}/prices`, { prices: [{ productId: 'tshirt', process: 'dtg', first: 70 }, { productId: 'mug', first: 45 }] }, T));
    say('prices2', await call('PUT', `/api/admin/houses/${houses.lotus}/prices`, { prices: [{ productId: 'tshirt', process: 'dtg', first: 75 }] }, T));
    for (const it of o.b.items) say('review ' + it.productId, await call('POST', `/api/admin/items/${it.id}/review`, { action: 'approve' }, T));
    fs.writeFileSync(OUT, JSON.stringify({ order: { id: o.b.id, number: o.b.number, items: o.b.items.map((i) => ({ id: i.id, productId: i.productId })) }, houses }, null, 1));
    return;
  }
  const S = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  const lg = await call('POST', '/api/admin/login', { username: 'mona', password: process.env.MOCK_MGMT_PW }); const T = { Authorization: 'Bearer ' + lg.b.token }; say('login', lg);
  const due = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
  const [shirt, mug] = S.order.items;
  if (step === 'plain') {
    for (const it of [shirt, mug]) {
      say('send ' + it.productId, await call('POST', `/api/admin/items/${it.id}/send`, { houseId: S.houses.cairo, channel: 'whatsapp', due, formats: ['png'] }, T));
      say('back ' + it.productId, await call('POST', `/api/admin/items/${it.id}/house-back`, {}, T));
    }
  }
  if (step === 'plan') {
    const ord = await call('GET', `/api/admin/orders?search=${S.order.number}`, undefined, T);
    const list = Array.isArray(ord.b) ? ord.b : ord.b.orders || [];
    const item = ((list[0] || {}).items || []).find((x) => x.id === shirt.id) || {}; console.log('suggest', JSON.stringify(item.planSuggest || null).slice(0, 160));
    const steps = (item.planSuggest && item.planSuggest.steps) || [{ process: 'dtg', sides: ['front'] }];
    const keysA = [0, 1, 2, 3, 4, 5]; const qty = [1, 3, 2, 4, 3, 2, 2, 2, 2, 2];
    const parts = [{ lines: qty.map((q, key) => ({ key, qty: keysA.includes(key) ? q : 0 })) }, { lines: qty.map((q, key) => ({ key, qty: keysA.includes(key) ? 0 : q })) }];
    const pl = await call('PUT', `/api/admin/items/${shirt.id}/plan`, { parts, steps }, T); say('plan', pl);
    for (const [job, h] of [['s1:A', S.houses.cairo], ['s1:B', S.houses.lotus]]) {
      say('send ' + job, await call('POST', `/api/admin/items/${shirt.id}/send`, { houseId: h, channel: 'whatsapp', due, formats: ['png'], jobId: job }, T));
      say('back ' + job, await call('POST', `/api/admin/items/${shirt.id}/house-back`, { jobId: job }, T));
    }
    say('send mug', await call('POST', `/api/admin/items/${mug.id}/send`, { houseId: S.houses.cairo, channel: 'whatsapp', due, formats: ['png'] }, T));
    say('back mug', await call('POST', `/api/admin/items/${mug.id}/house-back`, {}, T));
  }
})().catch((e) => { console.error(e); process.exit(1); });
