'use strict';

// #306, 3D raised gloss («لمعة بارزة 3D»), the server's part. Guards: (1) switched OFF (the default) no page is sent the
// gloss option and a gloss choice is refused with badOption; (2) switched ON, business cards and folded cards take it,
// priced base + the gloss price with the matte lamination included, its layers stored as spot-uv sides that add no side
// charge; (3) wrong paper, wrong lamination, a side the choice does not cover and the folded Inside are refused;
// (4) a design without gloss is priced and stored exactly as before. The prices are SAMPLES (Management sets the real
// ones from the printer's quote): if they change in src/products.js, change them here.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const open = [{ max: 1e6, ms: 1000 }];
async function start(extra) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-gloss306-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, requireApproval: false, limits: { designs: open, orders: open }, ...extra });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const big = await sharp({ create: { width: 1200, height: 800, channels: 4, background: '#cc3333' } }).png().toBuffer();
  const small = await sharp({ create: { width: 60, height: 40, channels: 4, background: '#cc3333' } }).png().toBuffer();
  const mask = await sharp({ create: { width: 1200, height: 800, channels: 3, background: '#000000' } }).greyscale().png().toBuffer();
  const SIDE = { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } };
  /** Creates a design; returns the response (not uploaded). */
  const create = (body) => post('/api/designs', body);
  /** Creates, uploads every expected file and completes; returns { files, done (the design), price (the cart's subtotal) }. */
  const make = async (body) => {
    const r = await create(body);
    assert.strictEqual(r.status, 201, await r.clone().text());
    const { id, uploadToken, files } = await r.json();
    for (const name of files) {
      const b = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>') : name.startsWith('gloss-') ? mask : name.includes('print') ? big : small;
      await fetch(`${base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body: b });
    }
    const done = await fetch(`${base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } });
    assert.strictEqual(done.status, 200, `${files} ${await done.clone().text()}`);
    const design = await done.json();
    const q = await (await post('/api/cart/quote', { designIds: [id] })).json();
    return { files, design, price: q.subtotal };
  };
  const stop = () => { if (server.closeAllConnections) server.closeAllConnections(); server.close(); fs.rmSync(dataDir, { recursive: true, force: true }); };
  return { base, post, create, make, stop, SIDE };
}
const bizBody = (extra) => ({ productId: 'bizcards', color: 'matte', size: '100', ...extra });
const foldBody = (extra) => ({ productId: 'foldedcards', color: 'matte', size: '25', ...extra });
const refused = async (res, why) => {
  assert.strictEqual(res.status, 400, `${why}: ${await res.clone().text()}`);
  assert.match(await res.text(), /isn.t available|مش متاح/, why);
};

test('switched off: no gloss option is served and a gloss choice is refused', { timeout: 120000 }, async () => {
  const s = await start({});
  try {
    const list = await (await fetch(`${s.base}/api/products`)).json();
    for (const id of ['bizcards', 'foldedcards']) {
      const p = list.products.find((x) => x.id === id);
      assert.ok(p, id);
      assert.ok(!(p.options || []).some((o) => o.id === 'gloss'), `${id} shows no gloss option`);
      assert.ok(!('raisedGloss' in p), `${id} has no gloss marker`);
      assert.ok(!/raised gloss|لمعة بارزة|spot/i.test(JSON.stringify(p)), `${id} has no word of gloss`);
    }
    // The other options stay: lamination on business cards, the fold on folded cards.
    assert.ok(list.products.find((x) => x.id === 'bizcards').options.some((o) => o.id === 'lamination'));
    assert.ok(list.products.find((x) => x.id === 'foldedcards').options.some((o) => o.id === 'fold'));
    await refused(await s.create(bizBody({ options: { gloss: 'front', lamination: 'matte' }, sides: { front: s.SIDE } })), 'bizcards');
    await refused(await s.create(foldBody({ options: { gloss: 'cover' }, sides: { front: s.SIDE } })), 'foldedcards');
    await refused(await s.create(bizBody({ options: { gloss: 'front', lamination: 'matte' }, sides: { front: s.SIDE, 'gloss-front': s.SIDE } })), 'with a layer');
  } finally {
    s.stop();
  }
});

test('switched on: the option is served, both sides priced base + 230, layers stored as spot-uv with no side charge', { timeout: 180000 }, async () => {
  const s = await start({ raisedGloss: true });
  try {
    const list = await (await fetch(`${s.base}/api/products`)).json();
    const biz = list.products.find((x) => x.id === 'bizcards');
    const ids = biz.options.map((o) => o.id);
    assert.deepStrictEqual(ids, ['gloss', 'lamination'], 'gloss sits before lamination');
    const g = biz.options[0];
    assert.strictEqual(g.name.en, '3D raised gloss');
    assert.strictEqual(g.name.ar, 'لمعة بارزة 3D');
    assert.deepStrictEqual(g.choices.map((c) => c.id), ['none', 'front', 'both']);
    assert.strictEqual(g.choices[0].price, 0);
    assert.strictEqual(g.choices[2].price['100'], 230);
    assert.strictEqual(biz.raisedGloss, true);
    const fold = list.products.find((x) => x.id === 'foldedcards');
    assert.deepStrictEqual(fold.options.map((o) => o.id), ['fold', 'gloss']);
    assert.deepStrictEqual(fold.options[1].choices.map((c) => c.id), ['none', 'cover']);

    const plain = await s.make(bizBody({ options: { lamination: 'matte' }, sides: { front: s.SIDE, back: s.SIDE } }));
    const both = await s.make(bizBody({ options: { gloss: 'both', lamination: 'matte' }, sides: { front: s.SIDE, back: s.SIDE, 'gloss-front': s.SIDE, 'gloss-back': s.SIDE } }));
    assert.strictEqual(both.price - plain.price + 60, 230, 'base + 230: the 60 of the lamination is not added');
    assert.strictEqual(both.price, 200 + 230);
    assert.deepStrictEqual(both.files.filter((f) => f.startsWith('gloss-')), ['gloss-front-print.png', 'gloss-back-print.png'], 'a gloss layer uploads only its mask');
    const glossSides = both.design.sides.filter((x) => x.process === 'spot-uv');
    assert.deepStrictEqual(glossSides.map((x) => [x.id, x.on]), [['gloss-front', 'front'], ['gloss-back', 'back']]);
    assert.deepStrictEqual(glossSides[0].name, { en: 'Front gloss', ar: 'لمعة الأمام' });
    assert.strictEqual(glossSides[0].bleedIn, 0.08);
    assert.strictEqual(glossSides[0].widthIn, 3.54);
    assert.ok(both.design.options.gloss && both.design.options.gloss.id === 'both');

    // Front gloss only, front printed only: one printed side + 180, no side charge for the gloss layer.
    const front = await s.make(bizBody({ options: { gloss: 'front', lamination: 'matte' }, sides: { front: s.SIDE, 'gloss-front': s.SIDE } }));
    assert.strictEqual(front.price, 150 + 180);
    // Gloss chosen but the editor sent no gloss layer (nothing glossed is the editor's warning, not an error).
    const empty = await s.make(bizBody({ options: { gloss: 'front', lamination: 'matte' }, sides: { front: s.SIDE } }));
    assert.strictEqual(empty.price, 150 + 180);
    assert.ok(!empty.design.sides.some((x) => x.process === 'spot-uv'));

    // Folded cards: cover gloss on matte paper is accepted, 25 cards: 480 + 90.
    const fplain = await s.make(foldBody({ sides: { front: s.SIDE, back: s.SIDE } }));
    const fcover = await s.make(foldBody({ options: { gloss: 'cover' }, sides: { front: s.SIDE, back: s.SIDE, 'gloss-front': s.SIDE } }));
    assert.strictEqual(fcover.price - fplain.price, 90);
    assert.strictEqual(fcover.design.sides.filter((x) => x.process === 'spot-uv').length, 1);
  } finally {
    s.stop();
  }
});

test('switched on: papers, laminations and sides gloss does not allow are refused', { timeout: 120000 }, async () => {
  const s = await start({ raisedGloss: true });
  const G = { options: { gloss: 'both', lamination: 'matte' }, sides: { front: s.SIDE, back: s.SIDE, 'gloss-front': s.SIDE } };
  try {
    await refused(await s.create(bizBody({ ...G, color: 'gloss' })), 'glossy paper');
    await refused(await s.create(bizBody({ ...G, color: 'kraft' })), 'kraft paper');
    await refused(await s.create(bizBody({ ...G, options: { gloss: 'both', lamination: 'none' } })), 'lamination none');
    await refused(await s.create(bizBody({ ...G, options: { gloss: 'both' } })), 'no lamination sent');
    await refused(await s.create(bizBody({ ...G, options: { gloss: 'both', lamination: 'gloss' } })), 'glossy lamination');
    // A layer the choice does not cover is refused like an unknown side.
    const back = await s.create(bizBody({ options: { gloss: 'front', lamination: 'matte' }, sides: { front: s.SIDE, back: s.SIDE, 'gloss-back': s.SIDE } }));
    assert.strictEqual(back.status, 400, await back.clone().text());
    const none = await s.create(bizBody({ options: { lamination: 'matte' }, sides: { front: s.SIDE, 'gloss-front': s.SIDE } }));
    assert.strictEqual(none.status, 400, 'a layer with no gloss chosen');
    const alone = await s.create(bizBody({ options: { gloss: 'front', lamination: 'matte' }, sides: { 'gloss-front': s.SIDE } }));
    assert.strictEqual(alone.status, 400, 'a gloss layer alone is no design');
    // Folded cards: the Inside never takes gloss; pearl paper is refused, matte accepted.
    const inside = await s.create(foldBody({ options: { gloss: 'cover' }, sides: { front: s.SIDE, 'gloss-back': s.SIDE } }));
    assert.strictEqual(inside.status, 400, 'the Inside takes no gloss');
    await refused(await s.create(foldBody({ color: 'pearl', options: { gloss: 'cover' }, sides: { front: s.SIDE, 'gloss-front': s.SIDE } })), 'pearl');
    const ok = await s.create(foldBody({ color: 'matte', options: { gloss: 'cover' }, sides: { front: s.SIDE, 'gloss-front': s.SIDE } }));
    assert.strictEqual(ok.status, 201, await ok.clone().text());
    // Gloss on a product that has none.
    const tee = await s.create({ productId: 'tshirt', color: 'white', size: 'L', options: { gloss: 'front' }, sides: { front: s.SIDE } });
    assert.strictEqual(tee.status, 400);
  } finally {
    s.stop();
  }
});

test('a design without gloss is priced and stored as before, with the switch off or on', { timeout: 240000 }, async () => {
  const strip = (d) => ({ price: d.price, size: d.size, options: d.options, color: d.color, sides: d.sides.map(({ dpi, widthPx, heightPx, hasSvg, ...x }) => x), process: d.process });
  const off = await start({});
  const on = await start({ raisedGloss: true });
  try {
    for (const body of [bizBody({ options: { lamination: 'matte' }, sides: { front: off.SIDE, back: off.SIDE } }), bizBody({ color: 'kraft', sides: { front: off.SIDE } }), foldBody({ options: { fold: 'left' }, sides: { front: off.SIDE, back: off.SIDE } })]) {
      const a = await off.make(body);
      const b = await on.make(body);
      assert.deepStrictEqual(strip(b.design), strip(a.design));
      assert.strictEqual(b.price, a.price);
    }
    // And the known prices: 100 cards, both sides, matte lamination = 200 + 60.
    assert.strictEqual((await off.make(bizBody({ options: { lamination: 'matte' }, sides: { front: off.SIDE, back: off.SIDE } }))).price, 260);
  } finally {
    off.stop();
    on.stop();
  }
});
