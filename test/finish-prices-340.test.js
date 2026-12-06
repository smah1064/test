'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const F = require('../src/finishes');
const open = [{ max: 1e6, ms: 1000 }];

async function start(extra) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-fin340-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, requireApproval: false, limits: { designs: open, orders: open }, ...extra });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const big = await sharp({ create: { width: 1200, height: 800, channels: 4, background: '#cc3333' } }).png().toBuffer();
  const small = await sharp({ create: { width: 60, height: 40, channels: 4, background: '#cc3333' } }).png().toBuffer();
  const products = (await (await fetch(`${base}/api/products`)).json()).products;
  // A finish mask has the print page's shape (trim + 2 x bleed), like #306's gloss mask.
  const maskFor = async (productId, sideId) => {
    const sd = products.find((p) => p.id === productId).sides.find((x) => x.id === sideId);
    const bleed = sd.bleedIn || 0;
    const wIn = sd.printWidthIn || sd.printWidthCm / 2.54;
    const w = Math.round((wIn + 2 * bleed) * 100);
    const h = Math.round(((wIn * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 100);
    return sharp({ create: { width: w, height: h, channels: 3, background: '#000000' } }).greyscale().png().toBuffer();
  };
  const make = async (body) => {
    const r = await post('/api/designs', body);
    assert.strictEqual(r.status, 201, await r.clone().text());
    const { id, uploadToken, files } = await r.json();
    for (const name of files) {
      const fin = /^fin-.+-([a-z0-9]+)-print\.png$/.exec(name);
      const b = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>') : fin ? await maskFor(body.productId, fin[1]) : name.includes('print') ? big : small;
      const put = await fetch(`${base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body: b });
      assert.ok(put.ok, `${name}: ${await put.clone().text()}`);
    }
    const done = await fetch(`${base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } });
    assert.strictEqual(done.status, 200, `${files} ${await done.clone().text()}`);
    const q = await (await post('/api/cart/quote', { designIds: [id] })).json();
    return { id, files, design: await done.json(), price: q.subtotal };
  };
  const stop = () => { if (server.closeAllConnections) server.closeAllConnections(); server.close(); fs.rmSync(dataDir, { recursive: true, force: true }); };
  return { base, post, make, stop, products };
}
const SIDE = { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } };
// (The black card has no print: its side says `ink: false` and sends its picture only, agreed with the «editor» chat on #340.)
const BLACK_SIDE = { ink: false, editor: { objects: [{ type: 'i-text', text: 'Sara', finish: 'hotfoil-gold', finishOnly: true }] } };
const LAYER = { parts: 1 };
const layers = (passes, side = 'front') => Object.fromEntries(passes.map((p) => [`fin-${p}-${side}`, LAYER]));
const letterhead = (passes, extra) => ({ productId: 'letterhead', color: 'white', size: '1000', sides: { front: SIDE, ...layers(passes) }, ...extra });
const folder = (passes, extra) => ({ productId: 'folders', color: 'matte', size: '1000', options: { lamination: 'matte' }, sides: { front: SIDE, ...layers(passes) }, ...extra });
const code = async (res) => { const j = await res.clone().json().catch(() => ({})); return `${res.status} ${j.code || ''}`; };


// #340 F3 (the dashboard's build file, part d; Management's answer 33): a maker's price per finish (product, pack, finish, foil
// colour or any colour, for the whole pack, extra days only when the quote adds some), and what a send of an item with finishes
// puts on the maker's account: the printing from its price list plus one line per finish from this one; a finish with no price
// at 0 until set.
const admin = async (base, url, method = 'GET', body) => {
  const login = await (await fetch(base + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json();
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${login.token}` }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, json: await r.json().catch(() => null) };
};
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

test('the finish price list: kept per maker, checked, the colour line wins over any colour; the send charges printing + each finish', { timeout: 240000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const h = (await admin(s.base, '/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
    let r = await admin(s.base, `/api/admin/houses/${h.id}/finish-prices`);
    assert.strictEqual(r.status, 200);
    assert.deepStrictEqual(r.json.products.map((p) => p.id).sort(), ['folders', 'letterhead']);
    assert.ok(r.json.products.every((p) => p.sizes.length && p.sizes.every((z) => !['100', '250', '500'].includes(z.id))), 'packs from 1,000 up only');
    const put = (prices) => admin(s.base, `/api/admin/houses/${h.id}/finish-prices`, 'PUT', { prices });
    // Refused: a colour a kind doesn't take, a colour on a gloss, a line twice, a product without finishes.
    assert.strictEqual((await put([{ productId: 'letterhead', sizeId: '1000', kind: 'raisedfoil', colour: 'white', amount: 5 }])).json.code, 'badPrices');
    assert.strictEqual((await put([{ productId: 'letterhead', sizeId: '1000', kind: 'spotuv', colour: 'gold', amount: 5 }])).json.code, 'badPrices');
    assert.strictEqual((await put([{ productId: 'letterhead', sizeId: '1000', kind: 'spotuv', amount: 5 }, { productId: 'letterhead', sizeId: '1000', kind: 'spotuv', amount: 6 }])).json.code, 'badPrices');
    assert.strictEqual((await put([{ productId: 'bizcards', sizeId: '1000', kind: 'spotuv', amount: 5 }])).json.code, 'badPrices');
    r = await put([
      { productId: 'letterhead', sizeId: '1000', kind: 'spotuv', amount: 500 },
      { productId: 'letterhead', sizeId: '1000', kind: 'hotfoil', colour: null, amount: 700, days: 2 },
      { productId: 'letterhead', sizeId: '1000', kind: 'hotfoil', colour: 'gold', amount: 750 },
    ]);
    assert.strictEqual(r.status, 200, JSON.stringify(r.json));
    // The printing from its price list (per piece: 1.20 × 1,000 sheets).
    assert.strictEqual((await admin(s.base, `/api/admin/houses/${h.id}/prices`, 'PUT', { prices: [{ productId: 'letterhead', sizeId: '1000', first: 1.2 }] })).status, 200);
    // A letterhead with flat gloss, hot foil gold and hot foil silver (silver from the "any colour" line), and raised gloss (no price).
    const d = await s.make({ productId: 'letterhead', color: 'white', size: '1000', sides: { front: SIDE, 'fin-spotuv-front': { parts: 1 }, 'fin-hotfoil-gold-front': { parts: 1 }, 'fin-hotfoil-silver-front': { parts: 1 }, 'fin-raisedgloss-front': { parts: 1 } } });
    const q = await (await s.post('/api/cart/quote', { designIds: [d.id] })).json();
    const o = await (await s.post('/api/orders', { customer: { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' }, designIds: [d.id], expectedTotal: q.total })).json();
    // The send panel's card for this maker: printing + finishes, the pass with no price, the days its list adds.
    const kinds = (await admin(s.base, `/api/admin/items/${o.items[0].id}/printers`)).json.kinds;
    assert.strictEqual((await admin(s.base, '/api/admin/product-printers/letterhead', 'PUT', { printers: [{ houseId: h.id, kinds }] })).status, 200);
    const card = (await admin(s.base, `/api/admin/items/${o.items[0].id}/printers`)).json.choices.find((c) => c.id === h.id);
    assert.deepStrictEqual(card.fin, { cost: { print: 1200, finishes: 1950 }, missing: ['raisedgloss'], days: 2 });
    assert.strictEqual(card.price, 3150);
    const sent = await admin(s.base, `/api/admin/items/${o.items[0].id}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], due: day(5) });
    assert.strictEqual(sent.status, 200, JSON.stringify(sent.json));
    const acc = (await admin(s.base, `/api/admin/parties/h-${h.id}`)).json;
    const job = acc.jobs[0];
    // 1,200 printing + 500 flat gloss + 750 hot foil gold + 700 hot foil silver + 0 raised gloss (no price yet).
    assert.strictEqual(job.amount, 3150);
    assert.strictEqual(job.priced, false, 'a finish without a price: the job waits for its price');
  } finally { s.stop(); }
});

// #340 F3 (file 1, part b point 4 and part a point 4): «بتعمل إيه للمنتج ده» takes the four finishes on letterheads and folders
// (per finish, never per foil colour), only while finishes are on; «لمين؟» lists the makers that do all of an item's work (the
// printing and each of its finishes; a black card has no printing), the others line the ones that don't.
test('the makers per product: the four finish ticks on letterheads and folders; «لمين؟» lists who does all of the work', { timeout: 240000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const nour = (await admin(s.base, '/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
    const foil = (await admin(s.base, '/api/admin/houses', 'POST', { name: 'ورشة البصمة', whatsapp: '01112223355' })).json;
    const pr = (await admin(s.base, '/api/admin/houses')).json;
    let r;
    const lh = pr.products.find((p) => p.id === 'letterhead');
    assert.deepStrictEqual(lh.kinds, ['paper', 'spotuv', 'raisedgloss', 'raisedfoil', 'hotfoil']);
    assert.deepStrictEqual(pr.finishKinds, ['spotuv', 'raisedgloss', 'raisedfoil', 'hotfoil']);
    assert.strictEqual(pr.kindNames.hotfoil.ar, 'بصمة فويل');
    const biz = pr.products.find((p) => p.id === 'bizcards');
    if (biz) assert.ok(!biz.kinds.includes('spotuv'), 'no finishes on business cards');
    // Refused: a finish on a product without finishes; a foil colour is not a kind.
    if (biz) assert.strictEqual((await admin(s.base, '/api/admin/product-printers/bizcards', 'PUT', { printers: [{ houseId: nour.id, kinds: ['paper', 'spotuv'] }] })).json.code, 'badKinds');
    assert.strictEqual((await admin(s.base, '/api/admin/product-printers/letterhead', 'PUT', { printers: [{ houseId: nour.id, kinds: ['paper', 'hotfoil-gold'] }] })).json.code, 'badKinds');
    // Al Nour prints and does flat gloss; the foil workshop does hot foil only.
    r = await admin(s.base, '/api/admin/product-printers/letterhead', 'PUT', { printers: [{ houseId: nour.id, kinds: ['paper', 'spotuv'] }, { houseId: foil.id, kinds: ['hotfoil'] }] });
    assert.strictEqual(r.status, 200, JSON.stringify(r.json));
    const order = async (design) => {
      const d = await s.make(design);
      const q = await (await s.post('/api/cart/quote', { designIds: [d.id] })).json();
      return (await (await s.post('/api/orders', { customer: { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' }, designIds: [d.id], expectedTotal: q.total })).json()).items[0].id;
    };
    // Flat gloss only: Al Nour does all of it.
    let who = (await admin(s.base, `/api/admin/items/${await order(letterhead(['spotuv']))}/printers`)).json;
    assert.deepStrictEqual(who.kinds, ['paper', 'spotuv']);
    assert.deepStrictEqual(who.choices.map((c) => c.id), [nour.id]);
    assert.deepStrictEqual(who.others.map((c) => c.id), [foil.id]);
    // Flat gloss + hot foil gold and silver (one kind, «بصمة فويل»): nobody does all of it; both are in the others line.
    who = (await admin(s.base, `/api/admin/items/${await order(letterhead(['spotuv', 'hotfoil-gold', 'hotfoil-silver']))}/printers`)).json;
    assert.deepStrictEqual(who.kinds, ['paper', 'spotuv', 'hotfoil']);
    assert.deepStrictEqual(who.choices, []);
    assert.deepStrictEqual(who.others.map((c) => c.id).sort(), [nour.id, foil.id].sort());
    // A letterhead without finishes: printing only, as before.
    who = (await admin(s.base, `/api/admin/items/${await order(letterhead([]))}/printers`)).json;
    assert.deepStrictEqual(who.kinds, ['paper']);
    assert.deepStrictEqual(who.choices.map((c) => c.id), [nour.id]);
  } finally { s.stop(); }
});

test('the makers per product with finishes switched off: no finish ticks, and a finish ticked before is left out on saving', { timeout: 120000 }, async () => {
  const s = await start({ finishes: false });
  try {
    const nour = (await admin(s.base, '/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
    const pr = (await admin(s.base, '/api/admin/houses')).json;
    assert.deepStrictEqual(pr.products.find((p) => p.id === 'letterhead').kinds, ['paper']);
    assert.deepStrictEqual(pr.finishKinds, []);
    assert.ok(!('spotuv' in pr.kindNames));
    const r = await admin(s.base, '/api/admin/product-printers/letterhead', 'PUT', { printers: [{ houseId: nour.id, kinds: ['paper', 'spotuv'] }] });
    assert.strictEqual(r.status, 200, JSON.stringify(r.json));
    assert.deepStrictEqual(r.json.printers.letterhead, [{ houseId: nour.id, kinds: ['paper'] }]);
  } finally { s.stop(); }
});

// #340 F3 (part c, Management's answer 32): every order with a finish (and every black folder) waits in «المراجعة» before it goes to
// the maker, with its own reason; the Review card gets the job card's finish data (the order of work, the files and their cover).
test('an item with finishes waits in Review with the reason «finish»; one without stays as before', { timeout: 240000 }, async () => {
  const s = await start({ finishes: true, requireApproval: true });
  try {
    const place = async (design) => {
      const d = await s.make(design);
      const proof = await (await fetch(`${s.base}/api/designs/${d.id}/proof`)).json();
      const q = await (await s.post('/api/cart/quote', { designIds: [d.id] })).json();
      const r = await s.post('/api/orders', { customer: { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' }, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof.proofHash, finishes: true } } });
      const o = await r.json();
      assert.strictEqual(r.status, 201, JSON.stringify(o));
      return o.items[0];
    };
    const it = await place(letterhead(['spotuv', 'hotfoil-gold']));
    assert.strictEqual(it.status, 'review');
    assert.ok(it.review.reasons.includes('finish'), JSON.stringify(it.review)); // (the test's print picture fails the preflight too)
    const rv = (await admin(s.base, '/api/admin/review')).json;
    const card = rv.items.find((x) => x.id === it.id);
    assert.ok(card && card.finishJob, 'the Review card has the finish data');
    assert.deepStrictEqual(card.finishJob.order.filter((x) => x.kind === 'pass').map((x) => x.pass), ['spotuv', 'hotfoil-gold']);
    assert.ok((card.proof.sides || []).some((sd) => (sd.finishes || []).length === 2), 'the proof side carries its two finishes');
    const plain = await place(letterhead([]));
    assert.ok(!(plain.review && plain.review.reasons || []).includes('finish'));
  } finally { s.stop(); }
});

// #340 F3 (part e): one charge with lines. The maker's job is set line by line (the printing, then each pass), its amount their sum;
// the order's cost box lists one line per pass with its maker, and the item's cost parts split « + تشطيبات».
test('a charge with finishes: set line by line; the order\'s cost box lists the passes and their sum', { timeout: 240000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const h = (await admin(s.base, '/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
    assert.strictEqual((await admin(s.base, `/api/admin/houses/${h.id}/finish-prices`, 'PUT', { prices: [{ productId: 'letterhead', sizeId: '1000', kind: 'spotuv', amount: 500 }] })).status, 200);
    assert.strictEqual((await admin(s.base, `/api/admin/houses/${h.id}/prices`, 'PUT', { prices: [{ productId: 'letterhead', sizeId: '1000', first: 1.2 }] })).status, 200);
    const d = await s.make(letterhead(['spotuv', 'hotfoil-gold']));
    const q = await (await s.post('/api/cart/quote', { designIds: [d.id] })).json();
    const o = await (await s.post('/api/orders', { customer: { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' }, designIds: [d.id], expectedTotal: q.total })).json();
    const kinds = (await admin(s.base, `/api/admin/items/${o.items[0].id}/printers`)).json.kinds;
    await admin(s.base, '/api/admin/product-printers/letterhead', 'PUT', { printers: [{ houseId: h.id, kinds }] });
    assert.strictEqual((await admin(s.base, `/api/admin/items/${o.items[0].id}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], due: day(5) })).status, 200);
    let job = (await admin(s.base, `/api/admin/parties/h-${h.id}`)).json.jobs[0];
    assert.deepStrictEqual(job.finishes, [{ pass: 'spotuv', amount: 500, priced: true }, { pass: 'hotfoil-gold', amount: 0, priced: false }]);
    assert.strictEqual(job.printAmount, 1200);
    // Refused: a line that isn't a number.
    assert.strictEqual((await admin(s.base, `/api/admin/job-charges/${job.id}`, 'PATCH', { amount: 1, lines: { print: 1200, finishes: { spotuv: 'x', 'hotfoil-gold': 1 } } })).json.code, 'badAmount');
    const r = await admin(s.base, `/api/admin/job-charges/${job.id}`, 'PATCH', { amount: 2450, lines: { print: 1200, finishes: { spotuv: 500, 'hotfoil-gold': 750 } } });
    assert.strictEqual(r.status, 200, JSON.stringify(r.json));
    job = (await admin(s.base, `/api/admin/parties/h-${h.id}`)).json.jobs[0];
    assert.strictEqual(job.amount, 2450);
    assert.strictEqual(job.priced, true);
    assert.deepStrictEqual(job.finishes.map((l) => [l.pass, l.amount, l.priced]), [['spotuv', 500, true], ['hotfoil-gold', 750, true]]);
    // The order's cost box: one line per pass, its maker; the sum of the finishes for « + تشطيبات».
    const rep = (await admin(s.base, '/api/admin/accounts')).json;
    const row = rep.orders.find((x) => x.id === o.id).items[0];
    assert.deepStrictEqual(row.finishes.map((l) => [l.pass, l.amount, l.house]), [['spotuv', 500, 'مطبعة النور'], ['hotfoil-gold', 750, 'مطبعة النور']]);
    assert.strictEqual(row.finishSum, 1250);
  } finally { s.stop(); }
});

// #340 F3 (part b, Management's answer 34; part g): a work plan of an item with finishes: the «تشطيبات» step, its rules (every pass
// in one step, the printing first, the order of work, a finishes step with a pass), «لمين؟» for a step, and the remake that names
// where the problem is («المشكلة في إيه؟») and can reopen the earlier steps («من أول مرحلة»).
test('a plan with finishes: the «تشطيبات» step and its rules; a remake says where the problem is and may start from the first step', { timeout: 240000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const nour = (await admin(s.base, '/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
    const foil = (await admin(s.base, '/api/admin/houses', 'POST', { name: 'ورشة البصمة', whatsapp: '01112223355' })).json;
    await admin(s.base, '/api/admin/product-printers/letterhead', 'PUT', { printers: [{ houseId: nour.id, kinds: ['paper', 'spotuv'] }, { houseId: foil.id, kinds: ['hotfoil'] }] });
    const d = await s.make(letterhead(['spotuv', 'hotfoil-gold']));
    const q = await (await s.post('/api/cart/quote', { designIds: [d.id] })).json();
    const o = await (await s.post('/api/orders', { customer: { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' }, designIds: [d.id], expectedTotal: q.total })).json();
    const id = o.items[0].id;
    const parts = [{ lines: [{ key: 0, qty: 1 }] }];
    const plan = (steps) => admin(s.base, `/api/admin/items/${id}/plan`, 'PUT', { parts, steps });
    // A pass in no step, named.
    let r = await plan([{ process: 'paper', sides: ['front', 'fin-spotuv-front'] }]);
    assert.strictEqual(r.json.code, 'planPassLeft');
    assert.match(r.json.error, /بصمة فويل ذهبي|Hot foil, gold/);
    // The printing after a finishes step; a finishes step with a printed side; a finishes step with no pass; the order broken.
    assert.strictEqual((await plan([{ process: 'finish', sides: ['fin-spotuv-front', 'fin-hotfoil-gold-front'] }, { process: 'paper', sides: ['front'] }])).json.code, 'planPrintFirst');
    assert.strictEqual((await plan([{ process: 'paper', sides: ['front', 'fin-spotuv-front', 'fin-hotfoil-gold-front'] }, { process: 'finish', sides: ['front'] }])).json.code, 'planSteps');
    assert.strictEqual((await plan([{ process: 'paper', sides: ['front', 'fin-hotfoil-gold-front'] }, { process: 'finish', sides: ['fin-spotuv-front'] }])).json.code, 'planPassOrder');
    // Printing with flat gloss at Al Nour, then hot foil at the foil workshop.
    r = await plan([{ process: 'paper', sides: ['front', 'fin-spotuv-front'] }, { process: 'finish', sides: ['fin-hotfoil-gold-front'] }]);
    assert.strictEqual(r.status, 200, JSON.stringify(r.json));
    assert.strictEqual(r.json.plan.steps[1].name.ar, 'تشطيبات');
    // «لمين؟» for each step: the step's work only.
    let who = (await admin(s.base, `/api/admin/items/${id}/printers?job=s1:A`)).json;
    assert.deepStrictEqual([who.kinds, who.choices.map((c) => c.id)], [['paper', 'spotuv'], [nour.id]]);
    who = (await admin(s.base, `/api/admin/items/${id}/printers?job=s2:A`)).json;
    assert.deepStrictEqual([who.kinds, who.choices.map((c) => c.id)], [['hotfoil'], [foil.id]]);
    // Step 1 sent, back, fine; step 2 sent and back with a problem.
    const send = (jobId, houseId) => admin(s.base, `/api/admin/items/${id}/send`, 'POST', { houseId, channel: 'whatsapp', formats: ['pdf'], due: day(3), jobId });
    assert.strictEqual((await send('s1:A', nour.id)).status, 200);
    assert.strictEqual((await admin(s.base, `/api/admin/items/${id}/house-back?job=s1:A`, 'POST', {})).status, 200);
    assert.strictEqual((await admin(s.base, `/api/admin/items/${id}/jobs/s1:A/check`, 'POST', { ok: true })).status, 200);
    r = await send('s2:A', foil.id);
    assert.strictEqual(r.status, 200, JSON.stringify(r.json));
    // The step's message: what was done before, then its own work, numbered in the whole item's order (as its file is named).
    const msg = decodeURIComponent(new URL(r.json.whatsappUrl).searchParams.get('text'));
    assert.match(msg, /اتعمل قبل كده على الورق: الطباعة، لمعة مسطّحة\./);
    assert.match(msg, /المطلوب منكم:/);
    assert.match(msg, /٣\. بصمة فويل ذهبي \(هوت فويل\): الملف اللي آخره \u200e?_03_HOTFOIL-GOLD/);
    assert.match(msg, /٤\. القص/);
    assert.doesNotMatch(msg, /١\. الطباعة/);
    assert.strictEqual((await admin(s.base, `/api/admin/items/${id}/house-back?job=s2:A`, 'POST', {})).status, 200);
    // Nothing chosen in «المشكلة في إيه؟»: refused; a pass of the item and «من أول مرحلة»: both steps open again.
    assert.strictEqual((await admin(s.base, `/api/admin/items/${id}/jobs/s2:A/check`, 'POST', { ok: false, reason: 'الفويل مقشّر والورق اتبوّظ' })).json.code, 'redoWhere');
    r = await admin(s.base, `/api/admin/items/${id}/jobs/s2:A/check`, 'POST', { ok: false, reason: 'الفويل مقشّر والورق اتبوّظ', redoWhere: ['hotfoil-gold', 'nonsense'], redoScope: 'all' });
    assert.strictEqual(r.status, 200, JSON.stringify(r.json));
    const jobs = Object.fromEntries(r.json.plan.jobs.map((j) => [j.id, j]));
    assert.deepStrictEqual(jobs['s2:A'].redos.slice(-1)[0].where, ['hotfoil-gold']);
    assert.strictEqual(jobs['s2:A'].redos.slice(-1)[0].scope, 'all');
    assert.strictEqual(jobs['s1:A'].done, false, 'step 1 is open again');
    assert.strictEqual(jobs['s1:A'].redos.slice(-1)[0].from, 's2:A');
  } finally { s.stop(); }
});

test('a whole item with finishes back from its maker: «فيه مشكلة: يتعاد» needs where the problem is, nothing changes when refused', { timeout: 240000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const nour = (await admin(s.base, '/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
    await admin(s.base, '/api/admin/product-printers/letterhead', 'PUT', { printers: [{ houseId: nour.id, kinds: ['paper', 'spotuv'] }] });
    const d = await s.make(letterhead(['spotuv']));
    const q = await (await s.post('/api/cart/quote', { designIds: [d.id] })).json();
    const o = await (await s.post('/api/orders', { customer: { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' }, designIds: [d.id], expectedTotal: q.total })).json();
    const id = o.items[0].id;
    assert.strictEqual((await admin(s.base, `/api/admin/items/${id}/send`, 'POST', { houseId: nour.id, channel: 'whatsapp', formats: ['pdf'], due: day(3) })).status, 200);
    assert.strictEqual((await admin(s.base, `/api/admin/items/${id}/house-back`, 'POST', {})).status, 200);
    const status = async () => (await admin(s.base, '/api/admin/orders')).json.orders.find((x) => x.id === o.id).items[0];
    const before = (await status()).status;
    let r = await admin(s.base, `/api/admin/items/${id}`, 'PATCH', { status: 'queued', from: before, redoReason: 'اللمعة مش في مكانها' });
    assert.strictEqual(r.json.code, 'redoWhere');
    assert.strictEqual((await status()).status, before, 'nothing changed');
    r = await admin(s.base, `/api/admin/items/${id}`, 'PATCH', { status: 'queued', from: before, redoReason: 'اللمعة مش في مكانها', redoWhere: ['spotuv', 'cut'] });
    assert.strictEqual(r.status, 200, JSON.stringify(r.json));
    assert.deepStrictEqual((await status()).redo.where, ['spotuv', 'cut']);
  } finally { s.stop(); }
});

// #340 F3 (part a point 4): a black folder's send: no print file of the black card; the cutting and folding guide always goes
// (the whole piece flat, lines only), with the customer's design for reference when ticked, and each finish file.
test('a black folder\'s send: the guide always goes, never a print file', { timeout: 240000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const h = (await admin(s.base, '/api/admin/houses', 'POST', { name: 'ورشة البصمة', whatsapp: '01112223355' })).json;
    const d = await s.make({ productId: 'folders', color: 'blackcard', size: '1000', sides: { front: BLACK_SIDE, 'fin-hotfoil-gold-front': LAYER } });
    const q = await (await s.post('/api/cart/quote', { designIds: [d.id] })).json();
    const o = await (await s.post('/api/orders', { customer: { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' }, designIds: [d.id], expectedTotal: q.total })).json();
    assert.ok(o.items, JSON.stringify(o));
    const r = await admin(s.base, `/api/admin/items/${o.items[0].id}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf', 'preview-pdf'], due: day(5) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.json));
    const sent = (await admin(s.base, '/api/admin/orders')).json.orders.find((x) => x.id === o.id).items[0].sends.slice(-1)[0];
    // The guide first, the design for reference, the finish mask; no print file («PDF جاهز للطباعة») of the black card.
    assert.deepStrictEqual(sent.files, ['دليل التقطيع والتطبيق: القطعة كلها مفرودة (PDF)', 'معاينة PDF (تصميم العميل)', 'ماسك التشطيب (PDF أسود K100) · بصمة فويل ذهبي (من بره)']);
  } finally { s.stop(); }
});

// #340 F3 (part e point 5, Management's answer 31): sheets the printer printed, spoiled at the foil workshop and made again «من
// أول مرحلة» at the workshop's cost: the printer is paid for its second run, and the same amount comes off the workshop's account.
test('a spoiled reprint is paid to the printer and taken off the workshop that spoiled the sheets', { timeout: 240000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const nour = (await admin(s.base, '/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
    const foil = (await admin(s.base, '/api/admin/houses', 'POST', { name: 'ورشة البصمة', whatsapp: '01112223355' })).json;
    await admin(s.base, `/api/admin/houses/${nour.id}/prices`, 'PUT', { prices: [{ productId: 'letterhead', sizeId: '1000', first: 1.2 }] });
    await admin(s.base, `/api/admin/houses/${foil.id}/finish-prices`, 'PUT', { prices: [{ productId: 'letterhead', sizeId: '1000', kind: 'hotfoil', amount: 700 }] });
    await admin(s.base, '/api/admin/product-printers/letterhead', 'PUT', { printers: [{ houseId: nour.id, kinds: ['paper'] }, { houseId: foil.id, kinds: ['hotfoil'] }] });
    const d = await s.make(letterhead(['hotfoil-gold']));
    const q = await (await s.post('/api/cart/quote', { designIds: [d.id] })).json();
    const o = await (await s.post('/api/orders', { customer: { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' }, designIds: [d.id], expectedTotal: q.total })).json();
    const id = o.items[0].id;
    assert.strictEqual((await admin(s.base, `/api/admin/items/${id}/plan`, 'PUT', { parts: [{ lines: [{ key: 0, qty: 1 }] }], steps: [{ process: 'paper', sides: ['front'] }, { process: 'finish', sides: ['fin-hotfoil-gold-front'] }] })).status, 200);
    const send = (jobId, houseId) => admin(s.base, `/api/admin/items/${id}/send`, 'POST', { houseId, channel: 'whatsapp', formats: ['pdf'], due: day(3), jobId });
    assert.strictEqual((await send('s1:A', nour.id)).status, 200);
    await admin(s.base, `/api/admin/items/${id}/house-back?job=s1:A`, 'POST', {});
    await admin(s.base, `/api/admin/items/${id}/jobs/s1:A/check`, 'POST', { ok: true });
    assert.strictEqual((await send('s2:A', foil.id)).status, 200);
    await admin(s.base, `/api/admin/items/${id}/house-back?job=s2:A`, 'POST', {});
    const r = await admin(s.base, `/api/admin/items/${id}/jobs/s2:A/check`, 'POST', { ok: false, reason: 'الفويل بوّظ الورق', redoWhere: ['hotfoil-gold'], redoScope: 'all' });
    assert.strictEqual(r.status, 200, JSON.stringify(r.json));
    // The printer prints again: paid again (1,200), and the same comes off the foil workshop's account.
    assert.strictEqual((await send('s1:A', nour.id)).status, 200);
    const nourJobs = (await admin(s.base, `/api/admin/parties/h-${nour.id}`)).json.jobs;
    assert.deepStrictEqual(nourJobs.map((j) => j.amount).sort(), [1200, 1200]);
    const foilAcc = (await admin(s.base, `/api/admin/parties/h-${foil.id}`)).json;
    const amounts = foilAcc.jobs.map((j) => j.amount).sort((a, b) => a - b);
    assert.deepStrictEqual(amounts, [-1200, 700], 'the hot foil charge, and the reprint taken off');
    assert.strictEqual(foilAcc.summary.balance, -500);
  } finally { s.stop(); }
});
