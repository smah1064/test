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
  // A gloss mask has the print page's shape (trim + 2 x bleed, 600 ppi): the server refuses any other shape (#306). Sized from the
  // product's side as served, like test/gloss-printer.test.js.
  const products = (await (await fetch(`${base}/api/products`)).json()).products;
  const maskFor = async (productId, name) => {
    const sd = products.find((p) => p.id === productId).sides.find((x) => x.id === name.replace(/^gloss-/, '').replace(/-print\.png$/, ''));
    const bleed = sd.bleedIn || 0;
    const wIn = sd.printWidthIn || sd.printWidthCm / 2.54;
    const w = Math.round((wIn + 2 * bleed) * 600);
    const h = Math.round(((wIn * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 600);
    return sharp({ create: { width: w, height: h, channels: 3, background: '#000000' } }).greyscale().png().toBuffer();
  };
  const SIDE = { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } };
  /** Creates a design; returns the response (not uploaded). */
  const create = (body) => post('/api/designs', body);
  /** Creates, uploads every expected file and completes; returns { files, done (the design), price (the cart's subtotal) }. */
  const make = async (body) => {
    const r = await create(body);
    assert.strictEqual(r.status, 201, await r.clone().text());
    const { id, uploadToken, files } = await r.json();
    for (const name of files) {
      const b = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>') : name.startsWith('gloss-') ? await maskFor(body.productId, name) : name.includes('print') ? big : small;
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
      // The team's gloss fee (#306 second sheet, F3) is part of gloss: hidden with it (asked by the main chat on #306).
      assert.ok(!('glossTeamFee' in p) && !('glossTeamFeeDefault' in p), `${id} has no team gloss fee`);
      assert.ok(!/raised gloss|لمعة بارزة|spot/i.test(JSON.stringify(p)), `${id} has no word of gloss`);
    }
    // The other options stay: lamination on business cards, the fold on folded cards.
    assert.ok(list.products.find((x) => x.id === 'bizcards').options.some((o) => o.id === 'lamination'));
    assert.ok(list.products.find((x) => x.id === 'foldedcards').options.some((o) => o.id === 'fold'));
    await refused(await s.create(bizBody({ options: { gloss: 'front', lamination: 'matte' }, sides: { front: s.SIDE } })), 'bizcards');
    await refused(await s.create(foldBody({ options: { gloss: 'cover' }, sides: { front: s.SIDE } })), 'foldedcards');
    await refused(await s.create(bizBody({ options: { gloss: 'front', lamination: 'matte' }, sides: { front: s.SIDE, 'gloss-front': s.SIDE } })), 'with a layer');
    // QA #322: any other form of a gloss choice is refused too: a list (it got through and an order was placed at the sample
    // price), a number, true, an object whose id is not text.
    for (const gloss of [['front'], ['both'], 1, true, { id: ['front'] }, ['none']]) {
      const r = await s.create(bizBody({ options: { gloss, lamination: 'matte' }, sides: { front: s.SIDE } }));
      assert.strictEqual(r.status, 400, `${JSON.stringify(gloss)}: ${await r.clone().text()}`);
    }
    // ("none" and empty are "no gloss" and go through, as before. The { id } form is only what the server stores: sent by a
    // client it was refused before #322 too, as any option sent as an object.)
    for (const gloss of ['none', '']) {
      const r = await s.create(bizBody({ options: { gloss, lamination: 'matte' }, sides: { front: s.SIDE } }));
      assert.strictEqual(r.status, 201, `${JSON.stringify(gloss)}: ${await r.clone().text()}`);
    }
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
    assert.strictEqual(biz.glossTeamFee, 50, 'the team\'s fee is served with gloss on (#306 second sheet, F3)');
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
    // A folded piece's gloss layer says it folds (the return check asks for a sheet between the pieces); a business card's does not.
    assert.strictEqual(fcover.design.sides.find((x) => x.process === 'spot-uv').folds, true);
    assert.ok(both.design.sides.filter((x) => x.process === 'spot-uv').every((x) => !('folds' in x)));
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
    // The matte black card («أسود مطفي», #306 second sheet, B1-B4): black printed on the matte white card, so gloss works on it
    // ("Gloss works on black (it is matte)"). It is built switched off: Management turns it on in «المنتجات» first.
    const owner = (await (await s.post('/api/admin/login', { password: 'secret' })).json()).token;
    const on = await fetch(`${s.base}/api/admin/catalog/bizcards`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${owner}` }, body: JSON.stringify({ colors: {} }) });
    assert.strictEqual(on.status, 200, await on.clone().text());
    const black = await s.make(bizBody({ color: 'black', options: { gloss: 'front', lamination: 'matte' }, sides: { front: s.SIDE, 'gloss-front': s.SIDE } }));
    assert.strictEqual(black.price, 150 + 180 + 40, 'gloss on black: the card, the gloss and the black paper\'s price (a SAMPLE)');
    // QA #322, switched on: a list is no gloss choice either (refused, never read as "front").
    for (const gloss of [['front'], 2]) {
      const r = await s.create(bizBody({ options: { gloss, lamination: 'matte' }, sides: { front: s.SIDE, 'gloss-front': s.SIDE } }));
      assert.strictEqual(r.status, 400, `${JSON.stringify(gloss)}: ${await r.clone().text()}`);
    }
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

// The two refusals and filters added while reviewing stage C (#306): a mask whose shape is not the print page's (it would be
// stretched onto the page and miss the print) is refused at /complete with the existing badImage error; and the order e-mails
// (src/notify.js itemLine) name only the printed sides, as the cart and the order page do.
test('a mask of another shape than the print page is refused; the order e-mails list only printed sides', { timeout: 180000 }, async () => {
  const s = await start({ raisedGloss: true });
  try {
    const r = await s.create(bizBody({ options: { gloss: 'front', lamination: 'matte' }, sides: { front: s.SIDE, 'gloss-front': s.SIDE } }));
    assert.strictEqual(r.status, 201, await r.clone().text());
    const { id, uploadToken, files } = await r.json();
    const wrong = await sharp({ create: { width: 1200, height: 1200, channels: 3, background: '#000000' } }).png().toBuffer(); // square: not a card's shape
    const art = await sharp({ create: { width: 1200, height: 800, channels: 4, background: '#cc3333' } }).png().toBuffer();
    for (const name of files) {
      const b = name.startsWith('gloss-') ? wrong : name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>') : art;
      await fetch(`${s.base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body: b });
    }
    const done = await fetch(`${s.base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } });
    assert.strictEqual(done.status, 400, 'a square mask on a card is refused');
    assert.strictEqual((await done.json()).code, 'badImage');
  } finally {
    s.stop();
  }
  const { itemLine } = require('../src/notify');
  const item = { productId: 'bizcards', productName: { en: 'Business cards', ar: 'كروت' }, size: { id: '100', label: { en: '100 cards', ar: '١٠٠ كارت' } }, color: { id: 'matte', name: { en: 'Matte', ar: 'مط' } }, copies: 1,
    sides: [{ id: 'front', name: { en: 'Front', ar: 'الأمام' } }, { id: 'back', name: { en: 'Back', ar: 'الخلف' } }, { id: 'gloss-front', name: { en: 'Front gloss', ar: 'لمعة الأمام' }, process: 'spot-uv' }, { id: 'gloss-back', name: { en: 'Back gloss', ar: 'لمعة الخلف' }, process: 'spot-uv' }] };
  assert.match(itemLine(item, 'en'), /Front \+ Back$/);
  assert.doesNotMatch(itemLine(item, 'en'), /gloss/i);
  assert.match(itemLine(item, 'ar'), /الأمام \+ الخلف$/);
  assert.doesNotMatch(itemLine(item, 'ar'), /لمعة/);
});

// #306 build file point 10: "The warnings go with the design in clientChecks". The editor sends one id per kind (public/js/editor.js
// glossCollect); the server keeps them (src/preflight.js CLIENT_IDS) so the proof and the dashboard can show them, with their words
// (`pf.gloss*` in public/js/i18n-gloss.js). An unknown id is still dropped.
test('the gloss warnings the customer accepted are kept with the design, each with its words', () => {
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
