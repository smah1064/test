// G's seed, step 3: the printer's price list (T-shirt DTG 70 a piece, so a remake «علينا إحنا» of one shirt is +70), and
// the customer's report «في مشكلة» → damaged on the T-shirt, sent with her order link's key (as her order page does).
const fs = require('fs');
const B = 'http://127.0.0.1:4497'; const S = '/tmp/claude-0/s/648517087483/scratchpad/remake/g/seed.json';
const seed = JSON.parse(fs.readFileSync(S, 'utf8'));
const j = async (r) => { const t = await r.text(); try { return { s: r.status, b: JSON.parse(t) }; } catch (e) { return { s: r.status, b: t.slice(0, 200) }; } };
const call = (m, url, body, h = {}) => fetch(B + url, { method: m, headers: { 'Content-Type': 'application/json', 'x-lang': 'ar', ...h }, body: body === undefined ? undefined : JSON.stringify(body) }).then(j);
const say = (k, r) => console.log(k, r.s, r.s >= 300 ? JSON.stringify(r.b).slice(0, 300) : '');
(async () => {
  const lg = await call('POST', '/api/admin/login', { username: 'mona', password: process.env.MOCK_MGMT_PW }); const T = { Authorization: 'Bearer ' + lg.b.token };
  say('prices', await call('PUT', `/api/admin/houses/${seed.house}/prices`, { prices: [{ productId: 'tshirt', process: 'dtg', first: 70 }, { productId: 'mug', first: 45 }, { productId: 'bizcards', sizeId: '100', first: 120 }] }, T));
  const shirt = seed.order.items.find((i) => i.productId === 'tshirt');
  const p = await call('POST', `/api/orders/${seed.order.id}/problems`, { itemId: shirt.id, kind: 'damaged', note: 'تيشيرت واحد أسود مقاس M وصل فيه خرم، والباقي سليم.' }, { 'x-order-key': seed.order.key });
  say('problem', p); seed.problemId = p.b.problemId;
  fs.writeFileSync(S, JSON.stringify(seed, null, 1));
  console.log('problem id', seed.problemId);
})().catch((e) => { console.error(e); process.exit(1); });
