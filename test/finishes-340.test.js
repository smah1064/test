'use strict';

// #340, finishes on letterheads and folders: the main chat's server part (src/finishes.js and the design route).
// Guards: (1) switched OFF (the default) no product carries a finish, a pack of 1,000 and more, or the black card, and any
// of them is refused; (2) switched ON, each pass is its own priced line for the item's whole quantity (the build file's
// sums: a letterhead 4,900, a black folder 21,400, both 26,300); (3) the refusals: under 1,000 copies, another product,
// an unknown foil colour, a finish on the wrong paper, ink on the black card, the black card under 1,000; (4) a finish
// layer is a mask: no side charge, only its mask file. The prices are SAMPLES until the printer's quote: if they change in
// src/finishes.js or src/products.js, change them here.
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

test('the passes, names and prices (module)', () => {
  assert.strictEqual(F.PASSES.length, 13);
  assert.deepStrictEqual(F.passName('hotfoil-gold'), { en: 'Hot foil, gold', ar: 'بصمة فويل ذهبي' });
  assert.deepStrictEqual(F.passName('raisedgloss'), { en: '3D raised gloss', ar: 'لمعة بارزة 3D' });
  assert.strictEqual(F.parsePass('raisedfoil-white'), null, 'white is hot foil only');
  assert.deepStrictEqual(F.parseLayerId('fin-raisedfoil-rosegold-front'), { pass: 'raisedfoil-rosegold', on: 'front' });
  assert.strictEqual(F.passPrice('letterhead', 'spotuv', 999), null, 'under the minimum');
  assert.strictEqual(F.passPrice('letterhead', 'spotuv', 1000), 600);
  assert.strictEqual(F.passPrice('letterhead', 'spotuv', 1500), 900, 'above a pack: that pack\'s rate per copy');
  assert.strictEqual(F.passPrice('letterhead', 'raisedfoil-holo', 5000), 4200);
  assert.strictEqual(F.passPrice('folders', 'hotfoil-white', 1000), 2400);
  assert.strictEqual(F.passPrice('bizcards', 'spotuv', 1000), null, 'no finishes on business cards');
  // The order of the passes is fixed: flat gloss, raised gloss, raised foil colours, hot foil colours.
  const d = { sides: [{ id: 'fin-hotfoil-gold-front', on: 'front', pass: 'hotfoil-gold', process: 'finish', parts: 2 }, { id: 'fin-spotuv-front', on: 'front', pass: 'spotuv', process: 'finish', parts: 1 }] };
  assert.deepStrictEqual(F.finishesOf(d).map((f) => [f.pass, f.parts]), [['spotuv', 1], ['hotfoil-gold', 2]]);
  assert.strictEqual(F.paidProblem(['spotuv'], ['spotuv']), null);
  assert.strictEqual(F.paidProblem(['spotuv'], ['spotuv', 'hotfoil-gold']), 'finishPaid');
});

test('switched off: no finish, no pack of 1,000 and more, no black card; each refused', { timeout: 120000 }, async () => {
  const s = await start({});
  try {
    const lh = s.products.find((p) => p.id === 'letterhead');
    const fo = s.products.find((p) => p.id === 'folders');
    assert.deepStrictEqual(lh.sizes.map((z) => z.id), ['100', '250', '500']);
    assert.ok(!fo.sizes.some((z) => Number(z.id) >= 1000), 'no folder pack of 1,000');
    assert.ok(!fo.colors.some((c) => c.id === 'blackcard'), 'no black card');
    assert.ok(!('finishes' in lh) && !('finishes' in fo));
    assert.strictEqual(await code(await s.post('/api/designs', letterhead([]))), '409 sizeUnavailable');
    assert.strictEqual(await code(await s.post('/api/designs', folder([], { size: '100', color: 'blackcard' }))), '409 colorUnavailable');
    assert.strictEqual(await code(await s.post('/api/designs', letterhead(['spotuv'], { size: '500' }))), '400 finishOff');
    // Without finishes, as before.
    const plain = await s.make({ productId: 'letterhead', color: 'white', size: '500', sides: { front: SIDE } });
    assert.strictEqual(plain.price, 850);
  } finally {
    s.stop();
  }
});

test('switched on: each pass priced on its own; the build file\'s sums; masks add no side charge', { timeout: 180000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const lh = s.products.find((p) => p.id === 'letterhead');
    assert.deepStrictEqual(lh.sizes.map((z) => z.id), ['100', '250', '500', '1000', '2000', '5000']);
    assert.strictEqual(lh.finishes.min, 1000);
    // Each pass's price per pack, for the editor to show while she designs (the server's prices are the ones that count).
    assert.deepStrictEqual(lh.finishes.prices.spotuv, { 1000: 600, 2000: 1000, 5000: 2200 });
    assert.deepStrictEqual(lh.finishes.prices['raisedfoil-holo'], { 1000: 1100, 2000: 1900, 5000: 4200 });
    assert.deepStrictEqual(s.products.find((p) => p.id === 'folders').colors.find((c) => c.id === 'blackcard').price, { 1000: 2000, 2000: 4000 });
    assert.ok(s.products.find((p) => p.id === 'folders').colors.some((c) => c.id === 'blackcard'));
    assert.ok(!('finishes' in s.products.find((p) => p.id === 'bizcards')), 'no finishes on business cards');

    // Letterhead, 1,000 sheets, flat gloss + 3D raised gloss + raised foil gold + hot foil gold: 1,500 + 600 + 900 + 1,100 + 800.
    const a = await s.make(letterhead(['hotfoil-gold', 'spotuv', 'raisedgloss', 'raisedfoil-gold']));
    assert.strictEqual(a.price, 4900);
    // The cart carries one line per pass, priced, in the fixed order.
    const qa = await (await s.post('/api/cart/quote', { designIds: [a.id] })).json();
    assert.deepStrictEqual(qa.items[0].finishes.map((l) => [l.pass, l.name.ar, l.price]), [
      ['spotuv', 'لمعة مسطّحة', 600], ['raisedgloss', 'لمعة بارزة 3D', 900], ['raisedfoil-gold', 'فويل بارز ذهبي', 1100], ['hotfoil-gold', 'بصمة فويل ذهبي', 800],
    ]);
    assert.deepStrictEqual(a.files.filter((f) => f.startsWith('fin-')), ['fin-spotuv-front-print.png', 'fin-raisedgloss-front-print.png', 'fin-raisedfoil-gold-front-print.png', 'fin-hotfoil-gold-front-print.png'], 'one mask per pass, fixed order, no preview');
    // A pack of 1,000 with no finish: the pack's price only.
    assert.strictEqual((await s.make(letterhead([]))).price, 1500);

    // Black folder, 1,000: 12,000 + black card 2,000 + hot foil gold 2,400 + hot foil white 2,400 + 3D raised gloss 2,600.
    const b = await s.make(folder(['hotfoil-gold', 'hotfoil-white', 'raisedgloss'], { color: 'blackcard', sides: { front: BLACK_SIDE, ...layers(['hotfoil-gold', 'hotfoil-white', 'raisedgloss']) } }));
    assert.strictEqual(b.price, 21400);
    assert.deepStrictEqual(b.files.filter((f) => f.startsWith('front')), ['front-preview.png'], 'the black card\'s side sends its picture only');
    assert.strictEqual(b.design.sides.find((sd) => sd.id === 'front').ink, false);
    const both = await (await s.post('/api/cart/quote', { designIds: [a.id, b.id] })).json();
    assert.strictEqual(both.subtotal, 26300);

    // The biggest letterhead: 5,000 sheets, five passes: 6,000 + 2,200 + 3,400 + 4,200 + 4,200 + 3,000 = 23,000.
    const c = await s.make(letterhead(['spotuv', 'raisedgloss', 'raisedfoil-gold', 'raisedfoil-silver', 'hotfoil-gold'], { size: '5000' }));
    assert.strictEqual(c.price, 23000);
  } finally {
    s.stop();
  }
});

test('switched on: the refusals', { timeout: 120000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const say = async (body, want) => assert.strictEqual(await code(await s.post('/api/designs', body)), want, JSON.stringify(body).slice(0, 160));
    await say(letterhead(['spotuv'], { size: '500' }), '400 finishMin');
    await say({ productId: 'bizcards', color: 'matte', size: '100', sides: { front: SIDE, ...layers(['spotuv']) } }, '400 finishNotHere');
    await say(letterhead(['raisedfoil-white']), '400 foilColour');
    await say(letterhead(['hotfoil-purple']), '400 foilColour');
    await say(folder(['raisedgloss'], { color: 'kraft' }), '400 finishPaper');
    await say(folder(['raisedgloss'], { options: {} }), '400 finishCheck');
    await say(folder(['hotfoil-gold'], { color: 'blackcard' }), '400 blackInk'); // (a print side on the black card)
    await say(folder(['hotfoil-gold'], { sides: { front: BLACK_SIDE, ...layers(['hotfoil-gold']) } }), '400 badOption'); // (no print on white: only the black card)
    await say(folder(['hotfoil-gold'], { color: 'blackcard', size: '250', sides: { front: BLACK_SIDE, ...layers(['hotfoil-gold']) } }), '400 blackMin');
    await say({ productId: 'letterhead', color: 'blackcard', size: '1000', sides: { front: BLACK_SIDE } }, '400 unknownColor');
    await say(letterhead(['spotuv'], { sides: { front: SIDE, 'fin-spotuv-back': LAYER } }), '400 unknownSide');
    // Hot foil goes on every paper, kraft too.
    await s.make(folder(['hotfoil-silver'], { color: 'kraft' }));
  } finally {
    s.stop();
  }
});

test('a design with finishes, then the switch turned off: the cart says «عدّل» (finishOff), not gone', { timeout: 120000 }, async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-fin340-flip-'));
  const on = await start({ finishes: true, dataDir });
  let id;
  try {
    ({ id } = await on.make(letterhead(['hotfoil-gold'])));
  } finally {
    on.stop(); // (closes that app; its data stays in dataDir, which `extra` gave it)
  }
  const off = await start({ dataDir });
  try {
    const q = await (await off.post('/api/cart/quote', { designIds: [id] })).json();
    assert.strictEqual(q.items[0].gone, false);
    assert.strictEqual(q.items[0].unavailable, 'finishOff');
    assert.match(q.items[0].unavailableText, /Finishes aren.t available right now/);
    assert.strictEqual(q.subtotal, 0);
  } finally {
    off.stop();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('several quantity lines: the minimum and the price are the item\'s total copies (500 + 500 opens the finishes)', { timeout: 120000 }, async () => {
  const s = await start({ finishes: true });
  try {
    // 500 + 500 white letterheads with flat gloss: 550 + 300 each pack … the packs at their price, plus the flat gloss for 1,000 (600).
    const two = await s.make(letterhead(['spotuv'], { size: '500', quantities: [{ color: 'white', size: '500', qty: 2 }] }));
    const plain = await s.make({ productId: 'letterhead', color: 'white', size: '500', quantities: [{ color: 'white', size: '500', qty: 2 }], sides: { front: SIDE } });
    assert.strictEqual(two.price, plain.price + 600);
    assert.strictEqual(await code(await s.post('/api/designs', letterhead(['spotuv'], { size: '500', quantities: [{ color: 'white', size: '500', qty: 1 }] }))), '400 finishMin');
  } finally {
    s.stop();
  }
});

// The «editor» chat's F7b finding (6 Dec 2026, on #340): one item never mixes the black card with another paper; if the design's
// colour or any quantity line is the black card, every one of them must be (else 400 badOption).
test('the black card never mixes with another paper on one item', { timeout: 120000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const post = (body) => s.post('/api/designs', body);
    // A printed matte design with black-card lines, and a black design with a matte line: refused.
    assert.strictEqual(await code(await post(folder(['hotfoil-gold'], { quantities: [{ color: 'matte', size: '1000', qty: 1 }, { color: 'blackcard', size: '1000', qty: 1 }] }))), '400 badOption');
    assert.strictEqual(await code(await post({ productId: 'folders', color: 'blackcard', size: '1000', sides: { front: BLACK_SIDE, ...layers(['hotfoil-gold']) }, quantities: [{ color: 'blackcard', size: '1000', qty: 1 }, { color: 'matte', size: '1000', qty: 1 }] })), '400 badOption');
    // The black card alone, in two lines: fine.
    const r = await post({ productId: 'folders', color: 'blackcard', size: '1000', sides: { front: BLACK_SIDE, ...layers(['hotfoil-gold']) }, quantities: [{ color: 'blackcard', size: '1000', qty: 2 }] });
    assert.strictEqual(r.status, 201, await r.clone().text());
  } finally { s.stop(); }
});
