'use strict';

// #340 (the engine was built for #306's 3D raised gloss): the server's side of the finish LAYERS in src/gloss.js. Management, 5-6
// Dec 2026: finishes only on letterheads and folders, none on business cards or folded cards, from 1,000 copies, behind ONE
// switch (src/finishes.js). Guards: (1) the switch: `finishes: true` / FINISHES=on turn it on, the old `raisedGloss` / RAISED_GLOSS
// do not; (2) a letterhead and a folder with `fin-spotuv-front` + its mask are stored as `process: 'finish'` sides with their
// coveragePct and add no side charge; the old `gloss-front` side is an unknown side; (3) the proof: finish layers are no side,
// each printed side carries `finishes[]` in the order of the passes; (4) `withoutGlossSides` drops the black card's `ink: false`
// side; (5) the printer's job-sheet line; (6) business and folded cards have no gloss option at all, switched on or off.
// The prices are SAMPLES (src/finishes.js): if they change there, change them here.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const gloss = require('../src/gloss');
const F = require('../src/finishes');
const dispatch = require('../src/dispatch');

const open = [{ max: 1e6, ms: 1000 }];
async function start(extra) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-finish-server-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, requireApproval: false, limits: { designs: open, orders: open }, ...extra });
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const big = await sharp({ create: { width: 1200, height: 800, channels: 4, background: '#cc3333' } }).png().toBuffer();
  const small = await sharp({ create: { width: 60, height: 40, channels: 4, background: '#cc3333' } }).png().toBuffer();
  const products = (await (await fetch(`${base}/api/products`)).json()).products;
  // A finish mask has the print page's shape (trim + 2 x bleed); the top half is black, so its coverage is about half.
  const maskFor = async (productId, sideId) => {
    const sd = products.find((p) => p.id === productId).sides.find((x) => x.id === sideId);
    const bleed = sd.bleedIn || 0;
    const wIn = sd.printWidthIn || sd.printWidthCm / 2.54;
    const w = Math.round((wIn + 2 * bleed) * 100);
    const h = Math.round(((wIn * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 100);
    const half = await sharp({ create: { width: w, height: Math.round(h / 2), channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } } }).png().toBuffer();
    return sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: half, left: 0, top: 0 }]).png().toBuffer();
  };
  const create = (body) => post('/api/designs', body);
  /** Creates, uploads every expected file and completes; returns { id, files, design }. */
  const make = async (body) => {
    const r = await create(body);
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
    return { id, files, design: await done.json(), price: q.subtotal, uploadToken };
  };
  const stop = () => { if (server.closeAllConnections) server.closeAllConnections(); server.close(); fs.rmSync(dataDir, { recursive: true, force: true }); };
  return { base, post, create, make, stop, products };
}
const SIDE = { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } };
const BLACK_SIDE = { ink: false, editor: { objects: [{ type: 'i-text', text: 'Sara', finish: 'hotfoil-gold', finishOnly: true }] } };
const layers = (passes, side = 'front') => Object.fromEntries(passes.map((p) => [`fin-${p}-${side}`, { parts: 1 }]));
const letterhead = (passes, extra) => ({ productId: 'letterhead', color: 'white', size: '1000', sides: { front: SIDE, ...layers(passes) }, ...extra });
const folder = (passes, extra) => ({ productId: 'folders', color: 'matte', size: '1000', options: { lamination: 'matte' }, sides: { front: SIDE, ...layers(passes) }, ...extra });
const code = async (res) => { const j = await res.clone().json().catch(() => ({})); return `${res.status} ${j.code || ''}`; };
const near = (a, b) => assert.ok(Math.abs(a - b) <= 0.1, `${a} vs ${b}`);

test('the one switch: finishes: true and FINISHES=on turn it on; the old raisedGloss and RAISED_GLOSS do not (#340)', () => {
  const env = { FINISHES: process.env.FINISHES, RAISED_GLOSS: process.env.RAISED_GLOSS };
  try {
    delete process.env.FINISHES; delete process.env.RAISED_GLOSS;
    assert.strictEqual(gloss.enabled({ finishes: true }), true);
    assert.strictEqual(gloss.enabled({}), false);
    assert.strictEqual(gloss.enabled(), false);
    assert.strictEqual(gloss.enabled({ raisedGloss: true }), false, 'the #306 switch is gone');
    process.env.RAISED_GLOSS = 'on';
    assert.strictEqual(gloss.enabled({}), false, 'RAISED_GLOSS=on is gone');
    delete process.env.RAISED_GLOSS;
    process.env.FINISHES = 'on';
    assert.strictEqual(gloss.enabled({}), true);
    assert.strictEqual(gloss.enabled({}), F.enabled({}), 'the same switch as src/finishes.js');
  } finally {
    for (const [k, v] of Object.entries(env)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
  assert.deepStrictEqual(Object.keys(gloss).sort(), ['enabled', 'fileTag', 'finishCheck', 'isGlossId', 'isGlossSide', 'jobText', 'proofSide', 'proofSides', 'sendSides', 'withoutGlossSides']);
  assert.strictEqual(gloss.finishCheck({ id: 'letterhead' }, {}, { paper: 'white' }), null, 'filled in stage F6');
});

test('ids and file tags: fin- layers are finish layers; gloss-front is not; the tag is the pass in capitals', () => {
  assert.strictEqual(gloss.isGlossId('fin-spotuv-front'), true);
  assert.strictEqual(gloss.isGlossId('fin-hotfoil-gold-front'), true);
  for (const id of ['gloss-front', 'front', 'emb', 'fin']) assert.strictEqual(gloss.isGlossId(id), false, id);
  assert.strictEqual(gloss.isGlossSide({ process: 'finish' }), true);
  assert.strictEqual(gloss.isGlossSide({ process: 'spot-uv' }), false, 'the #306 process is gone');
  assert.strictEqual(gloss.isGlossSide(null), false);
  assert.deepStrictEqual(['spotuv', 'raisedgloss', 'raisedfoil-gold', 'hotfoil-white'].map(gloss.fileTag), ['SPOTUV', 'RAISEDGLOSS', 'RAISEDFOIL-GOLD', 'HOTFOIL-WHITE']);
  for (const p of F.PASSES) assert.strictEqual(gloss.fileTag(p), p.toUpperCase());
  for (const junk of ['hotfoil-purple', '', null, undefined, 'gloss']) assert.strictEqual(gloss.fileTag(junk), 'FINISH', String(junk));
});

test('switched on: a letterhead and a folder with flat gloss store a finish layer with its coverage and no side charge', { timeout: 180000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const plain = await s.make({ productId: 'letterhead', color: 'white', size: '1000', sides: { front: SIDE } });
    const lh = await s.make(letterhead(['spotuv']));
    assert.strictEqual(lh.price - plain.price, F.passPrice('letterhead', 'spotuv', 1000), 'only the flat gloss is added, no side charge for its layer');
    assert.deepStrictEqual(lh.files.filter((f) => f.startsWith('fin-')), ['fin-spotuv-front-print.png'], 'a finish layer uploads only its mask');
    assert.deepStrictEqual(lh.design.sides.map((x) => x.id), ['front', 'fin-spotuv-front'], 'printed sides first, then the layers');
    const layer = lh.design.sides[1];
    assert.strictEqual(layer.process, 'finish');
    assert.strictEqual(layer.on, 'front');
    assert.strictEqual(layer.pass, 'spotuv');
    assert.strictEqual(layer.parts, 1);
    near(layer.coveragePct, 50);
    assert.strictEqual(lh.design.sides[0].coveragePct, undefined);

    const fo = await s.make(folder(['spotuv']));
    const fplain = await s.make({ productId: 'folders', color: 'matte', size: '1000', options: { lamination: 'matte' }, sides: { front: SIDE } });
    assert.strictEqual(fo.price - fplain.price, F.passPrice('folders', 'spotuv', 1000));
    assert.deepStrictEqual(fo.design.sides.map((x) => [x.id, x.process || null]), [['front', null], ['fin-spotuv-front', 'finish']]);
  } finally {
    s.stop();
  }
});

test('switched on: the #306 layer id gloss-front is an unknown side (so is a finish on a side the product lacks)', { timeout: 120000 }, async () => {
  const s = await start({ finishes: true });
  try {
    assert.strictEqual(await code(await s.create(letterhead([], { sides: { front: SIDE, 'gloss-front': SIDE } }))), '400 unknownSide');
    assert.strictEqual(await code(await s.create(letterhead([], { sides: { front: SIDE, 'gloss-back': SIDE } }))), '400 unknownSide');
    assert.strictEqual(await code(await s.create(letterhead(['spotuv'], { sides: { front: SIDE, 'fin-spotuv-back': { parts: 1 } } }))), '400 unknownSide');
    // A finish layer alone is no design.
    assert.strictEqual(await code(await s.create(letterhead(['spotuv'], { sides: layers(['spotuv']) }))), '400 designAtLeastOne');
  } finally {
    s.stop();
  }
});

test('proof: finish layers are no proof side; each printed side carries finishes[] in the order of the passes', { timeout: 180000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const { design } = await s.make(letterhead(['hotfoil-gold', 'spotuv', 'raisedfoil-gold']));
    const proof = await (await fetch(`${s.base}/api/designs/${design.id}/proof`)).json();
    assert.deepStrictEqual(proof.sides.map((x) => x.id), ['front'], 'printed sides only');
    const fin = proof.sides[0].finishes;
    assert.deepStrictEqual(fin.map((f) => f.pass), ['spotuv', 'raisedfoil-gold', 'hotfoil-gold'], 'the order of the passes, not the order sent');
    assert.deepStrictEqual(fin.map((f) => f.id), ['fin-spotuv-front', 'fin-raisedfoil-gold-front', 'fin-hotfoil-gold-front']);
    assert.deepStrictEqual(fin[2].name, { en: 'Hot foil, gold', ar: 'بصمة فويل ذهبي' });
    for (const f of fin) {
      assert.strictEqual(f.maskUrl, `/files/designs/${design.id}/${f.id}-proof.png?v=1`);
      near(f.coveragePct, 50);
      const pic = await fetch(s.base + f.maskUrl);
      assert.strictEqual(pic.status, 200, f.maskUrl);
      assert.strictEqual((await sharp(Buffer.from(await pic.arrayBuffer())).metadata()).hasAlpha, true, 'the mask picture keeps its transparency');
    }
    assert.ok(!('gloss' in proof) && !('gloss' in proof.sides[0]), 'the #306 summary and gloss keys are gone');
    // No finish: no key at all.
    const { design: bare } = await s.make({ productId: 'letterhead', color: 'white', size: '1000', sides: { front: SIDE } });
    const p2 = await (await fetch(`${s.base}/api/designs/${bare.id}/proof`)).json();
    assert.ok(!('finishes' in p2.sides[0]));
  } finally {
    s.stop();
  }
});

test('proofSides / proofSide / sendSides / withoutGlossSides on a stored design (module)', () => {
  const layer = (pass, extra) => ({ id: `fin-${pass}-front`, name: F.passName(pass), on: 'front', pass, process: 'finish', parts: 2, ...extra });
  const front = { id: 'front', name: { en: 'Front', ar: 'الأمام' } };
  const black = { id: 'front', name: { en: 'Outside', ar: 'من بره' }, ink: false };
  const d = { productId: 'letterhead', sides: [front, layer('hotfoil-white', { coveragePct: 12.5 }), layer('spotuv'), layer('raisedfoil-gold')] };
  const urlOf = (g) => `/m/${g.id}`;
  assert.deepStrictEqual(gloss.proofSides(d), [front]);
  const one = gloss.proofSide(d, front, urlOf);
  assert.deepStrictEqual(one.finishes.map((f) => f.pass), ['spotuv', 'raisedfoil-gold', 'hotfoil-white'], 'PASSES order');
  assert.deepStrictEqual(one.finishes[2], { id: 'fin-hotfoil-white-front', pass: 'hotfoil-white', name: { en: 'Hot foil, white', ar: 'بصمة فويل أبيض' }, maskUrl: '/m/fin-hotfoil-white-front', parts: 2, coveragePct: 12.5 });
  assert.ok(!('coveragePct' in one.finishes[0]), 'no coverage until the server has counted it');
  assert.deepStrictEqual(gloss.proofSide(d, d.sides[1], urlOf), {}, 'a layer has no proof of its own');
  assert.deepStrictEqual(gloss.proofSide(d, { id: 'back' }, urlOf), {}, 'a side with no finish');
  assert.deepStrictEqual(gloss.proofSide({ sides: [front] }, front, urlOf), {});
  const plain = { sides: [front] };
  assert.strictEqual(gloss.proofSides(plain), plain.sides, 'a design without finishes: its own list');
  // sendSides: the layer ids in stored order; with a step, only that step's.
  assert.deepStrictEqual(gloss.sendSides(d, null), ['fin-hotfoil-white-front', 'fin-spotuv-front', 'fin-raisedfoil-gold-front']);
  assert.deepStrictEqual(gloss.sendSides(d, { sides: ['front', 'fin-spotuv-front'] }), ['fin-spotuv-front']);
  assert.deepStrictEqual(gloss.sendSides(d, { sides: ['front'] }), []);
  assert.deepStrictEqual(gloss.sendSides(plain, null), []);
  // withoutGlossSides: no layers and no ink:false side (the black card has no print file to check); the picture side stays in the proof.
  assert.deepStrictEqual(gloss.withoutGlossSides(d).sides, [front]);
  const bc = { productId: 'folders', sides: [black, layer('hotfoil-gold')] };
  assert.deepStrictEqual(gloss.withoutGlossSides(bc).sides, [], 'no print file to check on the black card');
  assert.deepStrictEqual(gloss.proofSides(bc), [black], 'the proof still shows the black card\'s picture');
  assert.strictEqual(gloss.withoutGlossSides(plain), plain, 'unchanged when there is nothing to drop');
  assert.strictEqual(gloss.withoutGlossSides(null), null);
});

// The printer's line, read through the real job sheet (src/dispatch.js), as a customer's design is stored.
const lines = (design, lang) => {
  const n = (en, ar) => ({ en, ar });
  const item = { position: 1, productId: design.productId, productName: n('Item', 'صنف'), process: 'paper', copies: 1000 };
  return dispatch.whatsappText({ house: { name: 'X' }, order: { number: 'POD-9', items: [{}] }, item, design, files: [], note: '', lang, expires: '2026-12-24T00:00:00Z', due: null, stage: null });
};
const fl = (pass, extra) => ({ id: `fin-${pass}-front`, name: F.passName(pass), on: 'front', pass, process: 'finish', parts: 1, widthIn: 8.27, heightIn: 11.69, bleedIn: 0, ...extra });
const printed = { id: 'front', name: { en: 'Front', ar: 'الأمام' }, widthIn: 8.27, heightIn: 11.69, bleedIn: 0 };
const OUT = { id: 'front', name: { en: 'Outside', ar: 'من بره' }, widthIn: 17.32, heightIn: 12.2, bleedIn: 0.12 };

// (#340 F3, the dashboard's build file 4.5: the one finishes line became the order of work, one numbered line per step with each
// file's ending; these three checks read that block.)
test('job text: a folder with flat gloss and hot foil: the order of work with the lamination, cutting and folding and the fold band', () => {
  const d = { productId: 'folders', sides: [OUT, fl('hotfoil-gold', { widthIn: 17.32 }), fl('spotuv', { widthIn: 17.32 })] };
  const en = lines(d, 'en');
  assert.match(en, /\*Order of work:\*\n1\. Printing\n2\. Matte lamination\n3\. Flat gloss \(spot UV\): the file ending _03_SPOTUV\n4\. Hot foil, gold \(foil stamping\): the file ending _04_HOTFOIL-GOLD\n5\. Cutting and folding\nFinish files: each is one page, black K100, the same size and position as the print page\. Black = where the finish goes\.\nNo finish within 3 mm of the edges, or on the fold\.\nThe foil is yours: hot gold\./);
  assert.doesNotMatch(en, /50 µm|standard height/, 'the #306 height text is gone');
  const ar = lines(d, 'ar');
  assert.match(ar, /\*ترتيب الشغل:\*\n١\. الطباعة\n٢\. السلوفان المط\n٣\. لمعة مسطّحة \(سبوت يو في\): الملف اللي آخره ‎_03_SPOTUV\n٤\. بصمة فويل ذهبي \(هوت فويل\): الملف اللي آخره ‎_04_HOTFOIL-GOLD\n٥\. التقطيع والتطبيق\n.*\nمن غير تشطيب في آخر ٣ مم من الحواف، ولا على الطيّة\./);
  const areas = en.split('\n').find((l) => l.startsWith('*Print areas:*'));
  assert.ok(areas && !/finish|gloss|foil/i.test(areas), areas);
  // Hot foil alone on a folder needs no lamination.
  assert.doesNotMatch(lines({ productId: 'folders', sides: [OUT, fl('hotfoil-gold')] }, 'en'), /lamination/);
});

test('job text: a letterhead with hot foil has no lamination, no fold band and plain cutting', () => {
  const d = { productId: 'letterhead', sides: [printed, fl('hotfoil-gold')] };
  const en = lines(d, 'en');
  assert.match(en, /\*Order of work:\*\n1\. Printing\n2\. Hot foil, gold \(foil stamping\): the file ending _02_HOTFOIL-GOLD\n3\. Cutting\n.*\nNo finish within 3 mm of the edges\.$/m);
  assert.doesNotMatch(en, /lamination|spine|fold/);
  const ar = lines(d, 'ar');
  assert.match(ar, /١\. الطباعة\n٢\. بصمة فويل ذهبي \(هوت فويل\): الملف اللي آخره ‎_02_HOTFOIL-GOLD\n٣\. القص\n/);
  assert.doesNotMatch(ar, /سلوفان|الطيّة|الكعب/);
  // Flat gloss on a letterhead: still no lamination (the product has none).
  assert.doesNotMatch(lines({ productId: 'letterhead', sides: [printed, fl('spotuv')] }, 'en'), /lamination/);
  // No finish layer: no block.
  assert.doesNotMatch(lines({ productId: 'letterhead', sides: [printed] }, 'en'), /K100|finish|Order of work/i);
});

test('job text: the black card says so and has no printing step; the passes are in the order of the passes', () => {
  const d = { productId: 'folders', sides: [{ ...OUT, ink: false }, fl('raisedgloss', { widthIn: 17.32 }), fl('hotfoil-white', { widthIn: 17.32 })] };
  const en = lines(d, 'en');
  assert.match(en, /\*Paper: real black card \(not black printed on white\)\. No printing and no ink\.\*\n/);
  assert.match(en, /\*Order of work:\*\n1\. Matte lamination\n2\. 3D raised gloss \(raised spot UV\): the file ending _02_RAISEDGLOSS\n3\. Hot foil, white \(foil stamping\): the file ending _03_HOTFOIL-WHITE\n4\. Cutting and folding: the file “The whole piece, flat”/);
  assert.match(lines(d, 'ar'), /١\. السلوفان المط\n٢\. لمعة بارزة 3D \(سبوت يو في بارز\): الملف اللي آخره ‎_02_RAISEDGLOSS\n٣\. بصمة فويل أبيض \(هوت فويل\): الملف اللي آخره ‎_03_HOTFOIL-WHITE\n٤\. التقطيع والتطبيق/);
  // Stored in another order, told in the order of the passes.
  const swapped = { productId: 'letterhead', sides: [printed, fl('hotfoil-gold'), fl('raisedfoil-silver'), fl('spotuv')] };
  assert.match(lines(swapped, 'en'), /2\. Flat gloss \(spot UV\): the file ending _02_SPOTUV\n3\. Raised foil, silver \(3D foil\): the file ending _03_RAISEDFOIL-SILVER\n4\. Hot foil, gold \(foil stamping\): the file ending _04_HOTFOIL-GOLD/);
});

test('business cards and folded cards have no gloss option at all, switched on or off, and a gloss choice sent by hand is ignored (#340)', { timeout: 180000 }, async () => {
  const body = (id) => (id === 'bizcards'
    ? { productId: 'bizcards', color: 'matte', size: '100', options: { gloss: 'front', lamination: 'matte' }, sides: { front: SIDE } }
    : { productId: 'foldedcards', color: 'matte', size: '25', options: { gloss: 'cover' }, sides: { front: SIDE } });
  for (const extra of [{}, { finishes: true }]) {
    const s = await start(extra);
    try {
      for (const id of ['bizcards', 'foldedcards']) {
        const p = s.products.find((x) => x.id === id);
        assert.ok(p, id);
        assert.ok(!(p.options || []).some((o) => o.id === 'gloss'), `${id}: no gloss option (finishes ${Boolean(extra.finishes)})`);
        assert.ok(!('raisedGloss' in p) && !('glossTest' in p) && !('finishes' in p), `${id}: no gloss or finishes marker`);
        assert.ok(!/raised gloss|لمعة بارزة|spot/i.test(JSON.stringify(p)), `${id}: no word of gloss`);
        // A hand-made gloss choice: the option no longer exists, so it is ignored like any unknown option (cleanOptions): nothing is
        // stored, nothing is charged (QA #322's worry was a priced gloss slipping through; none can).
        const r = await s.make(body(id));
        assert.ok(!('gloss' in (r.design.options || {})), `${id}: no gloss stored`);
        const same = await s.make({ ...body(id), options: id === 'bizcards' ? { lamination: 'matte' } : {} });
        assert.strictEqual(r.price, same.price, `${id}: no gloss charged`);
        assert.ok(!r.design.sides.some((x) => x.process === 'finish'), `${id}: no finish layer`);
        // The same card without a gloss choice is made as before; a finish layer on it is refused.
        const plain = await s.create({ ...body(id), options: id === 'bizcards' ? { lamination: 'matte' } : {} });
        assert.strictEqual(plain.status, 201, `${id}: ${await plain.clone().text()}`);
        const fin = await s.create({ ...body(id), options: id === 'bizcards' ? { lamination: 'matte' } : {}, sides: { front: SIDE, 'fin-spotuv-front': { parts: 1 } } });
        assert.strictEqual(fin.status, 400, `${id} with a finish layer`);
      }
      // The other options stay: lamination on business cards, the fold on folded cards.
      assert.ok(s.products.find((x) => x.id === 'bizcards').options.some((o) => o.id === 'lamination'));
      assert.ok(s.products.find((x) => x.id === 'foldedcards').options.some((o) => o.id === 'fold'));
      assert.ok(!s.products.some((p) => (p.options || []).some((o) => o.id === 'gloss')), 'no product at all has a gloss option');
    } finally {
      s.stop();
    }
  }
});

test('a design without finishes is priced and stored the same with the switch off or on', { timeout: 240000 }, async () => {
  const strip = (d) => ({ price: d.price, size: d.size, options: d.options, color: d.color, sides: d.sides.map(({ dpi, widthPx, heightPx, hasSvg, ...x }) => x), process: d.process });
  const off = await start({});
  const on = await start({ finishes: true });
  try {
    for (const body of [
      { productId: 'bizcards', color: 'matte', size: '100', options: { lamination: 'matte' }, sides: { front: SIDE, back: SIDE } },
      { productId: 'bizcards', color: 'kraft', size: '100', sides: { front: SIDE } },
      { productId: 'foldedcards', color: 'matte', size: '25', options: { fold: 'left' }, sides: { front: SIDE, back: SIDE } },
      { productId: 'letterhead', color: 'white', size: '500', sides: { front: SIDE } },
    ]) {
      const a = await off.make(body);
      const b = await on.make(body);
      assert.deepStrictEqual(strip(b.design), strip(a.design));
      assert.strictEqual(b.price, a.price);
    }
    assert.strictEqual((await off.make({ productId: 'bizcards', color: 'matte', size: '100', options: { lamination: 'matte' }, sides: { front: SIDE, back: SIDE } })).price, 260);
  } finally {
    off.stop();
    on.stop();
  }
});

// A mask whose shape is not the print page's (it would be stretched onto the page and miss the print) is refused at /complete with
// badImage; and the order e-mails (src/notify.js itemLine) name only the printed sides.
test('a mask of another shape than the print page is refused; the order e-mails list only printed sides', { timeout: 180000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const r = await s.create(letterhead(['spotuv']));
    assert.strictEqual(r.status, 201, await r.clone().text());
    const { id, uploadToken, files } = await r.json();
    const wrong = await sharp({ create: { width: 1200, height: 1200, channels: 3, background: '#000000' } }).png().toBuffer(); // square: not a letter's shape
    const art = await sharp({ create: { width: 1200, height: 800, channels: 4, background: '#cc3333' } }).png().toBuffer();
    for (const name of files) {
      const b = name.startsWith('fin-') ? wrong : name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>') : art;
      await fetch(`${s.base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body: b });
    }
    const done = await fetch(`${s.base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } });
    assert.strictEqual(done.status, 400, 'a square mask on a letterhead is refused');
    assert.strictEqual((await done.json()).code, 'badImage');
  } finally {
    s.stop();
  }
  const { itemLine } = require('../src/notify');
  const item = { productId: 'letterhead', productName: { en: 'Letterheads', ar: 'ورق مراسلات' }, size: { id: '1000', label: { en: '1000 sheets', ar: '١٠٠٠ ورقة' } }, color: { id: 'white', name: { en: 'White', ar: 'أبيض' } }, copies: 1,
    sides: [{ id: 'front', name: { en: 'Front', ar: 'الأمام' } }, { id: 'fin-spotuv-front', name: { en: 'Flat gloss', ar: 'لمعة مسطّحة' }, process: 'finish' }] };
  assert.doesNotMatch(itemLine(item, 'en'), /gloss/i);
  assert.doesNotMatch(itemLine(item, 'ar'), /لمعة/);
});

// The editor sends one warning id per kind; the server keeps them (src/preflight.js CLIENT_IDS) so the proof and the dashboard can
// show them, with their words (`pf.gloss*` in public/js/i18n-gloss.js). An unknown id is still dropped. (From #306, still true.)
test('the warnings the customer accepted are kept with the design, each with its words', () => {
  const { mergeClientChecks } = require('../src/preflight');
  const sent = [
    { id: 'glossText', level: 'warn', side: 'front', params: { name: 'Mona Hassan', pt: 9.5, min: 12 } },
    { id: 'glossGap', level: 'warn', side: 'front', params: { a: 'Mona', b: 'MH', mm: 0.8, min: 1.5 } },
    { id: 'glossBig', level: 'warn', side: 'back', params: { w: 60, h: 40 } },
    { id: 'glossCover', level: 'warn', side: 'back', params: { percent: 42 } },
    { id: 'glossWarn', level: 'warn', side: 'front', params: { key: 'gloss.check.gap' } },
  ];
  const out = mergeClientChecks({ status: 'pass', checks: [] }, sent);
  assert.deepStrictEqual(out.checks.map((c) => c.id), ['glossText', 'glossGap', 'glossBig', 'glossCover']);
  assert.deepStrictEqual(out.checks[0].params, { name: 'Mona Hassan', pt: 9.5, min: 12 });
  assert.strictEqual(out.status, 'warn');
  global.window = {};
  try {
    require('../public/js/i18n-gloss.js');
    const S = window.POD_STRINGS;
    for (const c of out.checks) {
      const pair = S['pf.' + c.id];
      assert.ok(Array.isArray(pair) && pair.length === 2, `pf.${c.id} has English and Arabic`);
      for (const k of Object.keys(c.params)) assert.ok(pair[0].includes(`{${k}}`) && pair[1].includes(`{${k}}`), `pf.${c.id} uses {${k}}`);
    }
  } finally {
    delete global.window;
  }
});
