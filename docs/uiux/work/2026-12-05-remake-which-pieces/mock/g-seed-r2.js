// G's seed for R2 (built on F's f-seed-r2.js, the same made-up order and names, so both sides tell one story) (made-up data only, real APIs of my local server): order POD-1003 = 60 birthday invitations with a names list +
// 36 photo prints from the site's own sample pictures, delivered. Admin word and the output order link stay in the environment / scratch folder.
// Run: PORT=4497 ADMIN_PASSWORD=… MOCK_MGMT_PW=… MOCK_OPS_PW=… node g-seed-r2.js (writes /tmp/claude-0/s/648517087483/scratchpad/remake/g/seed-r2.json, scratch only)
const fs = require('fs'); const zlib = require('zlib'); const path = require('path');
const sharp = require('/home/user/test/node_modules/sharp');
const B = `http://127.0.0.1:${process.env.PORT}`; const OUT = '/tmp/claude-0/s/648517087483/scratchpad/remake/g/seed-r2.json';
const LIFE = '/home/user/test/public/img/lifestyle/';
function png(w, h, rgb = [30, 30, 30]) {
  const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = table[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 4 + 1) + 1 + x * 4; const on = ((x / 40 | 0) + (y / 40 | 0)) % 2; raw[o] = on ? rgb[0] : 240; raw[o + 1] = on ? rgb[1] : 180; raw[o + 2] = on ? rgb[2] : 60; raw[o + 3] = 255; }
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const j = async (r) => { const t = await r.text(); try { return { s: r.status, b: JSON.parse(t) }; } catch (e) { return { s: r.status, b: t.slice(0, 300) }; } };
const call = (m, url, body, h = {}) => fetch(B + url, { method: m, headers: { 'Content-Type': 'application/json', 'x-lang': 'ar', ...h }, body: body === undefined ? undefined : JSON.stringify(body) }).then(j);
const say = (k, r) => console.log(k, r.s, r.s >= 300 ? JSON.stringify(r.b).slice(0, 300) : '');
// 60 made-up names: #3 «منى سامي», #18 «يوسف عادل» (her two), «أحمد علي» twice (#12, #40), one very long (#27)
const FIRST = ['سلمى', 'كريم', 'ليلى', 'عمر', 'هدى', 'ياسين', 'نور', 'مازن', 'ريم', 'زياد', 'جنى', 'آدم', 'فرح', 'حمزة', 'دينا', 'طارق', 'رنا', 'بلال', 'ملك', 'سيف'];
const LAST = ['حسن', 'فؤاد', 'مراد', 'صبري', 'نجيب', 'رأفت', 'زكي', 'لطفي', 'منير', 'حافظ', 'كامل', 'عزمي'];
const names = Array.from({ length: 60 }, (_, i) => `${FIRST[i % FIRST.length]} ${LAST[(i * 7 + 3) % LAST.length]}`);
names[2] = 'منى سامي'; names[17] = 'يوسف عادل'; names[11] = 'أحمد علي'; names[39] = 'أحمد علي'; names[26] = 'عبد الرحمن محمد إبراهيم السيد الشرقاوي'; names[0] = 'سلمى فؤاد'; names[5] = 'كريم حسن';
(async () => {
  const lg = await call('POST', '/api/admin/login', { password: process.env.ADMIN_PASSWORD }); const T = { Authorization: 'Bearer ' + lg.b.token }; say('login', lg);
  say('pay', await call('PUT', '/api/admin/pay-settings', { wallet: '01000000000', instapay: 'ebda3@instapay', holdHours: 24 }, T));
  say('ops', await call('POST', '/api/admin/staff', { name: 'Ahmed', username: 'ahmed', roles: ['operations'], password: process.env.MOCK_OPS_PW }, T));
  const mg = await call('POST', '/api/admin/staff', { name: 'Mona', username: 'mona', roles: ['owner'] }, T); say('mgmt', mg);
  if (mg.b.setupLink) { const tok = mg.b.setupLink.split(/[=#/]/).pop(); say('setup', await call('POST', '/api/admin/setup', { token: tok, password: process.env.MOCK_MGMT_PW })); }
  // 1. the names list
  const box = { x: 100, y: 200, w: 300, h: 80 };
  const r = await call('POST', '/api/designs', { productId: 'invitations', color: 'matte', size: '13x18', sides: { front: { editor: { objects: [{ type: 'i-text', text: '{الاسم}' }] } } }, merge: { columns: ['الاسم'], rows: names.map((n) => [n]), sides: { front: { box } } } });
  say('names design', r); if (r.s !== 201) { console.log(JSON.stringify(r.b)); process.exit(1); }
  const nid = r.b.id; const ntok = r.b.uploadToken; const nfiles = r.b.files; console.log('files', nfiles.join(','));
  const side = { widthPx: 1200, heightPx: 1600 };
  const up = async (id, tok, name, buf) => { const u = await fetch(`${B}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': tok, 'Content-Type': 'application/octet-stream' }, body: buf }); if (u.status !== 204) throw new Error(`file ${name} ${u.status}`); };
  for (const n of nfiles) {
    if (n.endsWith('-merge.bin')) await up(nid, ntok, n, Buffer.concat(names.map((_, i) => png(box.w, box.h, [20 + i, 40, 60]))));
    else if (n.endsWith('-merge-base.png')) await up(nid, ntok, n, png(side.widthPx, side.heightPx));
    else if (n.endsWith('.svg')) await up(nid, ntok, n, Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#e85d2a"/></svg>'));
    else if (n.includes('print')) await up(nid, ntok, n, png(side.widthPx, side.heightPx)); else await up(nid, ntok, n, png(240, 288));
  }
  say('names complete', await call('POST', `/api/designs/${nid}/complete`, undefined, { 'x-upload-token': ntok }));
  // 2. the photo set: 36 photos from the site's own pictures; photo 12 with 3 copies, photo 30 with 2 copies, photo 7 one copy
  const pics = fs.readdirSync(LIFE).filter((f) => f.endsWith('.webp')).sort();
  const sizes = ['10x15', '13x18', '15x20']; const prod = await call('GET', '/api/products'); const ps = (Array.isArray(prod.b) ? prod.b : prod.b.products || []).find((p) => p.id === 'photoprints'); const sizeIds = ps ? ps.sizes.map((z) => z.id) : sizes; console.log('photo sizes', sizeIds.join(','));
  const photos = Array.from({ length: 36 }, (_, i) => ({ size: sizeIds[i % 2], copies: i + 1 === 12 ? 3 : i + 1 === 30 ? 2 : 1, orientation: i % 3 === 0 ? 'landscape' : 'portrait' }));
  const pr = await call('POST', '/api/photosets', { color: 'gloss', photos, options: {} }); say('photoset', pr); if (pr.s !== 201) { console.log(JSON.stringify(pr.b)); process.exit(1); }
  const pid = pr.b.id; const ptok = pr.b.uploadToken;
  for (const f of pr.b.files) {
    const n = Number((f.match(/(\d{3})\.jpg$/) || [])[1]); const src = path.join(LIFE, pics[(n - 1) % pics.length]); const thumb = f.startsWith('thumb');
    const ph = photos[n - 1]; const cm = ph.size === '10x15' ? [10, 15] : [13, 18]; const px = [Math.round(cm[0] / 2.54 * 300), Math.round(cm[1] / 2.54 * 300)]; const dim = ph.orientation === 'landscape' ? [px[1], px[0]] : px;
    const buf = await sharp(src).resize(thumb ? 200 : dim[0], thumb ? 200 : dim[1], { fit: 'cover' }).jpeg({ quality: 70 }).toBuffer(); await up(pid, ptok, f, buf);
  }
  say('photoset complete', await call('POST', `/api/designs/${pid}/complete`, undefined, { 'x-upload-token': ptok }));
  const q = await call('POST', '/api/cart/quote', { designIds: [nid, pid] }); say('quote', q);
  const o = await call('POST', '/api/orders', { approvals: { [nid]: { proofHash: 'v1' }, [pid]: { proofHash: 'v1' } }, payWith: 'wallet', customer: { name: 'منى إبراهيم', phone: '01022223333', email: 'mona.i@example.com', governorate: 'giza', city: 'الدقي', address: '٥ شارع النيل' }, designIds: [nid, pid] });
  say('order', o); if (o.s !== 201) { console.log(JSON.stringify(o.b)); process.exit(1); }
  const order = o.b; const amt = order.total || (order.payment && order.payment.amount);
  say('paid', await call('POST', `/api/admin/orders/${order.id}/payments`, { amount: amt }, T));
  let houses = await call('GET', '/api/admin/houses', undefined, T); let house = (Array.isArray(houses.b) ? houses.b : houses.b.houses || []).find((h) => h.name === 'Cairo Print House');
  if (!house) { const h = await call('POST', '/api/admin/houses', { name: 'Cairo Print House', whatsapp: '01011112222', prefer: 'whatsapp', notes: '' }, T); say('house', h); house = h.b; }
  const due = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
  for (const it of order.items) {
    say('review', await call('POST', `/api/admin/items/${it.id}/review`, { action: 'approve' }, T));
    say('send', await call('POST', `/api/admin/items/${it.id}/send`, { houseId: house.id, channel: 'whatsapp', due, formats: it.productId === 'photoprints' ? ['photos-zip'] : ['png'] }, T));
    say('back', await call('POST', `/api/admin/items/${it.id}/house-back`, {}, T));
    say('checked', await call('PATCH', `/api/admin/items/${it.id}`, { status: 'printed' }, T));
    say('shipped', await call('PATCH', `/api/admin/items/${it.id}`, { status: 'shipped' }, T));
  }
  say('delivered', await call('PATCH', `/api/admin/orders/${order.id}/shipment`, { courier: 'Bosta', trackingNumber: '777888', delivered: true }, T));
  // her two reports (4:37 pm, the time set afterwards in the data copy: g-r2-patch.js)
  const rep = (itemId, kind, note) => call('POST', `/api/orders/${order.id}/problems`, { itemId, kind, note }, { 'x-order-key': order.key });
  say('report names', await rep(order.items[0].id, 'print', 'الطباعة باهتة في اسمين، ٣ و١٨. الباقي تمام.'));
  say('report photos', await rep(order.items[1].id, 'damaged', 'الصورتين ٧ و١٢ فيهم خدوش (نسخة واحدة من ١٢).'));
  say('prices', await call('PUT', `/api/admin/houses/${house.id}/prices`, { prices: [{ productId: 'invitations', first: 9 }, { productId: 'photoprints', first: 6 }] }, T));
  fs.writeFileSync(OUT, JSON.stringify({ id: order.id, number: order.number, items: order.items.map((i) => ({ id: i.id, productId: i.productId })), names, designs: { names: nid, photos: pid }, house: house.id }, null, 1));
  console.log('order', order.number);
})().catch((e) => { console.error(e); process.exit(1); });
