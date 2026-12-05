// G's seed, step 2: make, ship and deliver order POD-1001 through the real admin APIs (local, made-up data).
const fs = require('fs');
const B = 'http://127.0.0.1:4497'; const S = '/tmp/claude-0/s/648517087483/scratchpad/remake/g/seed.json';
const seed = JSON.parse(fs.readFileSync(S, 'utf8'));
const j = async (r) => { const t = await r.text(); try { return { s: r.status, b: JSON.parse(t) }; } catch (e) { return { s: r.status, b: t.slice(0, 200) }; } };
const call = (m, url, body, h = {}) => fetch(B + url, { method: m, headers: { 'Content-Type': 'application/json', 'x-lang': 'ar', ...h }, body: body === undefined ? undefined : JSON.stringify(body) }).then(j);
const say = (k, r) => console.log(k, r.s, r.s >= 300 ? JSON.stringify(r.b).slice(0, 200) : '');
(async () => {
  const lg = await call('POST', '/api/admin/login', { username: 'mona', password: process.env.MOCK_MGMT_PW }); const T = { Authorization: 'Bearer ' + lg.b.token };
  say('login', lg);
  let houses = await call('GET', '/api/admin/houses', undefined, T);
  let house = (houses.s === 200 && Array.isArray(houses.b) ? houses.b : houses.b.houses || []).find((h) => h.name === 'Cairo Print House');
  if (!house) { const h = await call('POST', '/api/admin/houses', { name: 'Cairo Print House', whatsapp: '01011112222', prefer: 'whatsapp', notes: '' }, T); say('house', h); house = h.b; }
  const order = seed.order; seed.house = house.id;
  for (const it of order.items) { const rv = await call('POST', `/api/admin/items/${it.id}/review`, { action: 'approve' }, T); say('review ' + it.productId, rv); }
  const due = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
  for (const it of order.items) {
    const st = async () => (await call('GET', `/api/admin/orders?search=${order.number}`, undefined, T));
    const s1 = await call('POST', `/api/admin/items/${it.id}/send`, { houseId: house.id, channel: 'whatsapp', due, formats: ['png'] }, T); say('send ' + it.productId, s1);
    const s2 = await call('POST', `/api/admin/items/${it.id}/house-back`, {}, T); say('back ' + it.productId, s2);
    const s3 = await call('PATCH', `/api/admin/items/${it.id}`, { status: 'printed' }, T); say('checked ' + it.productId, s3);
    const s4 = await call('PATCH', `/api/admin/items/${it.id}`, { status: 'shipped' }, T); say('shipped ' + it.productId, s4);
  }
  const d = await call('PATCH', `/api/admin/orders/${order.id}/shipment`, { courier: 'Bosta', trackingNumber: '123456', delivered: true }, T); say('delivered', d);
  fs.writeFileSync(S, JSON.stringify(seed, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
