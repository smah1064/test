'use strict';

// #306 (M6, second sheet): "let our team place the gloss" («سيب فريقنا يحط اللمعة»), the server's part.
// (1) The design's POST takes `glossTeam: { sides, note }` only while gloss is on, for sides of the chosen gloss, with a
//     note (glossTeamNoteNeeded) and no gloss layer of hers on those sides (badOption).
// (2) One flat fee per item (F3), whatever the quantity; the item keeps the fee, its sides and her note.
// (3) The job always comes to Review (reason glossTeam); «وافق على الطباعة» and "print without asking" are refused with
//     glossTeamNotYet until she approves the team's proof (F6).
// (4) Her change request on the team's proof goes back to the team, with her words and no edit link.
// (5) The delivery date waits for her approval (F8): none at placing or at payment; set when she approves.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const open = [{ max: 1e6, ms: 1000 }];
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
const SIDE = { editor: { objects: [{ type: 'image', src: 'x' }, { type: 'i-text', text: 'Sara' }] } };
const NOTE = 'الاسم بس يلمع، من غير اللوجو';

async function start(extra) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-glossteam-'));
  const app = createApp({ dataDir, adminPassword: 'secret', cleanupEvery: 0, requireApproval: true, limits: { designs: open, orders: open, reorder: open }, raisedGloss: true, ...extra });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (u, b, h = {}) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(b) });
  const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const admin = (u, method = 'GET', b) => fetch(base + u, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: b === undefined ? undefined : JSON.stringify(b) });
  const products = (await (await fetch(`${base}/api/products`)).json()).products;
  const big = await sharp({ create: { width: 1200, height: 752, channels: 4, background: '#cc3333' } }).png().toBuffer();
  const small = await sharp({ create: { width: 60, height: 40, channels: 4, background: '#cc3333' } }).png().toBuffer();
  const maskFor = async (productId, name) => {
    const sd = products.find((p) => p.id === productId).sides.find((x) => x.id === name.replace(/^gloss-/, '').replace(/-print\.png$/, ''));
    const bleed = sd.bleedIn || 0;
    const wIn = sd.printWidthIn;
    const w = Math.round((wIn + 2 * bleed) * 600);
    const h = Math.round(((wIn * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 600);
    return sharp({ create: { width: w, height: h, channels: 3, background: '#000000' } }).greyscale().png().toBuffer();
  };
  const make = async (body) => {
    const r = await post('/api/designs', body);
    assert.strictEqual(r.status, 201, await r.clone().text());
    const { id, uploadToken, files } = await r.json();
    for (const name of files) {
      const b = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>') : name.startsWith('gloss-') ? await maskFor(body.productId, name) : name.includes('print') ? big : small;
      const u = await fetch(`${base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body: b });
      assert.strictEqual(u.status, 204, name);
    }
    const done = await fetch(`${base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } });
    assert.strictEqual(done.status, 200, await done.clone().text());
    return done.json();
  };
  const quote = async (ids) => (await post('/api/cart/quote', { designIds: ids })).json();
  const order = async (ids, extraBody = {}) => {
    const approvals = {};
    for (const id of ids) approvals[id] = { proofHash: (await (await fetch(`${base}/api/designs/${id}/proof`)).json()).proofHash };
    const q = await quote(ids);
    const r = await post('/api/orders', { customer: CUSTOMER, designIds: ids, expectedTotal: q.total, approvals, ...extraBody });
    assert.strictEqual(r.status, 201, await r.clone().text());
    return r.json();
  };
  const adminOrder = async (o) => (await (await admin(`/api/admin/orders?ids=${o.id}`)).json()).orders[0];
  const stop = () => { if (server.closeAllConnections) server.closeAllConnections(); server.close(); fs.rmSync(dataDir, { recursive: true, force: true }); };
  return { base, post, admin, make, quote, order, adminOrder, stop, dataDir };
}
const team = (extra) => ({ productId: 'bizcards', color: 'matte', size: '100', options: { gloss: 'front', lamination: 'matte' }, sides: { front: SIDE }, glossTeam: { sides: ['front'], note: NOTE }, ...extra });
const said = async (r, status, re) => {
  const text = await r.text();
  assert.strictEqual(r.status, status, text);
  if (re) assert.match(text, re);
};

test('the team choice: refused when off, without a note, on a side not glossed or with her own gloss layer there', { timeout: 120000 }, async () => {
  const off = await start({ raisedGloss: false });
  try {
    await said(await off.post('/api/designs', team()), 400, /isn.t available|مش متاح/);
  } finally {
    off.stop();
  }
  const s = await start({});
  try {
    await said(await s.post('/api/designs', team({ glossTeam: { sides: ['front'], note: '   ' } })), 400, /what should shine|إيه اللي يلمع/);
    await said(await s.post('/api/designs', team({ glossTeam: { sides: ['front'] } })), 400, /what should shine|إيه اللي يلمع/);
    await said(await s.post('/api/designs', team({ glossTeam: { sides: ['front'], note: 'x'.repeat(501) } })), 400);
    await said(await s.post('/api/designs', team({ glossTeam: { sides: ['back'], note: NOTE } })), 400, /isn.t available|مش متاح/);
    await said(await s.post('/api/designs', team({ glossTeam: { sides: [], note: NOTE } })), 400);
    await said(await s.post('/api/designs', team({ glossTeam: 'yes' })), 400);
    await said(await s.post('/api/designs', team({ sides: { front: SIDE, 'gloss-front': SIDE } })), 400, /isn.t available|مش متاح/);
    // Without any gloss chosen there are no gloss sides to place.
    await said(await s.post('/api/designs', team({ options: { lamination: 'matte' } })), 400);
    // A product without the team's fee.
    await said(await s.post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: SIDE }, glossTeam: { sides: ['front'], note: NOTE } }), 400);
  } finally {
    s.stop();
  }
});

test('one flat fee per item, kept on the item with its sides and her note; the job comes to Review', { timeout: 180000 }, async () => {
  const s = await start({ ordersArrivePaid: true });
  try {
    const plain = await s.make(team({ glossTeam: undefined, sides: { front: SIDE } }));
    const mine = await s.make(team());
    const q1 = await s.quote([plain.id]);
    const q2 = await s.quote([mine.id]);
    assert.strictEqual(q2.subtotal - q1.subtotal, 50, 'the fee, once');
    // Several packs: still one fee.
    const many = await s.make(team({ quantities: [{ color: 'matte', size: '100', qty: 3 }] }));
    const manyPlain = await s.make(team({ glossTeam: undefined, quantities: [{ color: 'matte', size: '100', qty: 3 }] }));
    assert.strictEqual((await s.quote([many.id])).subtotal - (await s.quote([manyPlain.id])).subtotal, 50, 'not per pack');
    // Management's fee applies at once.
    assert.strictEqual((await s.admin('/api/admin/gloss-team-fee', 'PUT', { fee: 65 })).status, 200);
    assert.strictEqual((await s.quote([mine.id])).subtotal - q1.subtotal, 65);
    const o = await s.order([mine.id]);
    const it = (await s.adminOrder(o)).items[0];
    assert.deepStrictEqual(it.glossTeam, { sides: ['front'], note: NOTE, fee: 65, approvedAt: null });
    assert.strictEqual(it.status, 'review');
    assert.ok(it.review.reasons.includes('glossTeam'), JSON.stringify(it.review));
    // F8: paid at once, and still no date: it waits for her approval of the team's proof.
    assert.strictEqual(o.delivery.by, null);
    assert.strictEqual(o.delivery.afterApproval, true);
  } finally {
    s.stop();
  }
});

test('no printing before she approves the team\'s proof; her change request goes back to the team; the date counts from her approval', { timeout: 240000 }, async () => {
  const s = await start({});
  try {
    assert.strictEqual((await s.admin('/api/admin/pay-settings', 'PUT', { wallet: '01012345678', instapay: 'shop@instapay', holdHours: 24 })).status, 200);
    const mine = await s.make(team());
    const o = await s.order([mine.id], { payWith: 'transfer' });
    assert.strictEqual(o.delivery.by, null);
    // Paid: still no date.
    const paid = await s.admin(`/api/admin/orders/${o.id}/payments`, 'POST', { amount: o.total });
    assert.strictEqual(paid.status, 200, await paid.clone().text());
    let ao = await s.adminOrder(o);
    assert.strictEqual(ao.delivery.by, null, 'no date at payment');
    assert.strictEqual(ao.delivery.afterApproval, true);
    const itemId = ao.items[0].id;
    // «وافق على الطباعة» with her checkout approval matching: refused (it would print with no gloss).
    await said(await s.admin(`/api/admin/items/${itemId}/review`, 'POST', { action: 'approve' }), 409, /hasn.t approved the gloss|ما وافقش على اللمعة/);
    // The team draws the gloss: a new version with the gloss layer on the front; "print without asking" is refused.
    const drawn = await s.make(team({ glossTeam: undefined, sides: { front: SIDE, 'gloss-front': { editor: { objects: [{ type: 'rect' }] } } } }));
    await said(await s.admin(`/api/admin/items/${itemId}/shop-edit/print`, 'POST', { designId: drawn.id, baseDesignId: mine.id, note: 'حطينا اللمعة على الاسم' }), 409, /hasn.t approved the gloss|ما وافقش على اللمعة/);
    // Sent to her for approval: the same price (the team's choice stays with the new version).
    const sent = await s.admin(`/api/admin/items/${itemId}/shop-edit`, 'POST', { designId: drawn.id, baseDesignId: mine.id, note: 'حطينا اللمعة على الاسم' });
    assert.strictEqual(sent.status, 200, await sent.clone().text());
    ao = await s.adminOrder(o);
    assert.strictEqual(ao.items[0].status, 'awaiting_approval');
    assert.strictEqual(ao.items[0].glossTeam.fee, 50);
    assert.strictEqual(ao.items[0].price, o.items[0].price, 'the agreed price');
    // She asks for a change: back to the team with her words, no edit link.
    const pub = await (await fetch(`${s.base}/api/orders/${o.id}?k=${o.key}`)).json();
    const t = new URLSearchParams(pub.items[0].proofUrl.split('?')[1]).get('t');
    const no = await s.post(`/api/proofs/${t}`, { decision: 'reject', comment: 'خلّي اللمعة على اللوجو كمان' });
    assert.strictEqual(no.status, 200, await no.clone().text());
    const nb = await no.json();
    assert.strictEqual(nb.status, 'review');
    assert.strictEqual(nb.editable, false);
    assert.ok(!nb.reviseLink);
    ao = await s.adminOrder(o);
    assert.strictEqual(ao.items[0].review.customerNote, 'خلّي اللمعة على اللوجو كمان');
    assert.ok(ao.items[0].review.reasons.includes('glossTeam'));
    assert.strictEqual(ao.delivery.by, null);
    // The team's second version; she approves it: the date counts from now.
    const drawn2 = await s.make(team({ glossTeam: undefined, sides: { front: SIDE, 'gloss-front': { editor: { objects: [{ type: 'rect' }, { type: 'rect' }] } } } }));
    const sent2 = await s.admin(`/api/admin/items/${itemId}/shop-edit`, 'POST', { designId: drawn2.id, baseDesignId: drawn.id, note: 'زوّدنا اللمعة على اللوجو' });
    assert.strictEqual(sent2.status, 200, await sent2.clone().text());
    const pub2 = await (await fetch(`${s.base}/api/orders/${o.id}?k=${o.key}`)).json();
    const t2 = new URLSearchParams(pub2.items[0].proofUrl.split('?')[1]).get('t');
    const p2 = await (await fetch(`${s.base}/api/proofs/${t2}`)).json();
    const yes = await s.post(`/api/proofs/${t2}`, { decision: 'approve', proofHash: p2.proof.proofHash });
    assert.strictEqual(yes.status, 200, await yes.clone().text());
    assert.strictEqual((await yes.json()).status, 'queued');
    ao = await s.adminOrder(o);
    assert.match(ao.items[0].glossTeam.approvedAt, /^\d{4}-/);
    assert.match(ao.delivery.by, /^\d{4}-\d{2}-\d{2}/, 'a date now');
    assert.strictEqual(ao.delivery.fromApproval, true);
    assert.ok(!('afterApproval' in ao.delivery));
  } finally {
    s.stop();
  }
});

test('the team approves for her (with a note) only a proof that has the team\'s gloss', { timeout: 180000 }, async () => {
  const s = await start({ ordersArrivePaid: true });
  try {
    const mine = await s.make(team());
    const o = await s.order([mine.id]);
    const itemId = (await s.adminOrder(o)).items[0].id;
    const drawn = await s.make(team({ glossTeam: undefined, sides: { front: SIDE, 'gloss-front': { editor: { objects: [{ type: 'rect' }] } } } }));
    assert.strictEqual((await s.admin(`/api/admin/items/${itemId}/shop-edit`, 'POST', { designId: drawn.id, baseDesignId: mine.id, note: 'حطينا اللمعة' })).status, 200);
    const ok = await s.admin(`/api/admin/items/${itemId}/review`, 'POST', { action: 'approve', note: 'وافقت على الواتساب' });
    assert.strictEqual(ok.status, 200, await ok.clone().text());
    const ao = await s.adminOrder(o);
    assert.strictEqual(ao.items[0].status, 'queued');
    assert.match(ao.items[0].glossTeam.approvedAt, /^\d{4}-/);
    assert.match(ao.delivery.by, /^\d{4}-\d{2}-\d{2}/);
  } finally {
    s.stop();
  }
});

test('QA #322: switched off, a gloss choice sent as a list (or any non-text value) is refused', { timeout: 120000 }, async () => {
  const s = await start({ raisedGloss: false });
  try {
    for (const gloss of [['front'], ['both'], true, { id: 'front' }, ['none']]) {
      const r = await s.post('/api/designs', { productId: 'bizcards', color: 'matte', size: '100', options: { gloss, lamination: 'matte' }, sides: { front: SIDE } });
      assert.strictEqual(r.status, 400, JSON.stringify(gloss));
    }
    // The same for any option: a list for the lamination.
    assert.strictEqual((await s.post('/api/designs', { productId: 'bizcards', color: 'matte', size: '100', options: { lamination: ['matte'] }, sides: { front: SIDE } })).status, 400);
    // Text still works.
    assert.strictEqual((await s.post('/api/designs', { productId: 'bizcards', color: 'matte', size: '100', options: { gloss: 'none', lamination: 'matte' }, sides: { front: SIDE } })).status, 201);
  } finally {
    s.stop();
  }
});
