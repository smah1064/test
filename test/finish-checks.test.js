'use strict';

// #340 F6b (Management, 6 Dec 2026, "Yes and do recommended for all"): the server repeats the editor's CLEAR stops before it accepts
// a design with finishes (src/gloss.js finishCheck), and keeps the new warning ids the editor sends (src/preflight.js CLIENT_IDS).
// Each stop is tested at its boundary: exactly on the stop passes, a hair past it is refused. Then through the design route.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const gloss = require('../src/gloss');
const rules = require('../public/js/gloss-rules');
const { PRODUCTS } = require('../src/products');

const P = (id) => PRODUCTS.find((p) => p.id === id);
const LH = P('letterhead');
const FO = P('folders');
const geo = (p) => { const sd = p.sides[0]; const u = sd.printArea.w / sd.printWidthIn; return { u, ox: sd.printArea.x, oy: sd.printArea.y, mm: 25.4 / u }; };
// A shape at (x, y) mm of the trim with size (w, h) mm, in the editor's units.
const shape = (p, x, y, w, h, extra = {}) => {
  const g = geo(p);
  return { type: 'rect', left: g.ox + x / g.mm, top: g.oy + y / g.mm, width: w / g.mm, height: h / g.mm, scaleX: 1, scaleY: 1, angle: 0, originX: 'left', originY: 'top', strokeWidth: 0, fill: '#c00', finish: 'spotuv', finishOnly: true, ...extra };
};
// A text of `pt` points, left/top in mm.
const text = (p, pt, str, extra = {}) => {
  const g = geo(p);
  return { type: 'i-text', text: str, fontSize: (pt * g.u) / 72, scaleX: 1, scaleY: 1, left: g.ox + 40 / g.mm, top: g.oy + 40 / g.mm, width: 40, height: 20, angle: 0, originX: 'left', originY: 'top', strokeWidth: 0, fill: '#000', finish: 'hotfoil-gold', ...extra };
};
const run = (p, objects, paper = 'white', id = 'front') => gloss.finishCheck(p, { [id]: { objects } }, { paper });
const key = (r) => (r ? r.key : null);
const EDGE = rules.zones(LH, 'front')[0].rects[0].h; // 6.35 mm

test('a design with no finish, or an old design: null at once', () => {
  assert.strictEqual(run(LH, [{ type: 'i-text', text: 'Sara' }]), null);
  assert.strictEqual(run(LH, [{ type: 'i-text', text: 'x', fontSize: 2, scaleY: 1, left: 0, top: 0, width: 5, height: 5, shadow: { blur: 5 }, opacity: 0.3 }]), null, 'no finish key: nothing to check');
  assert.strictEqual(gloss.finishCheck(LH, {}, {}), null);
  assert.strictEqual(gloss.finishCheck(LH, null), null);
});

test('a clean design: null', () => {
  assert.strictEqual(run(LH, [shape(LH, 50, 50, 60, 20), text(LH, 14, 'Company'), text(LH, 14, 'شركة', { finish: 'raisedfoil-silver' })]), null);
  assert.strictEqual(run(FO, [shape(FO, 300, 100, 80, 40, { finish: 'hotfoil-white' })], 'matte'), null);
});

test('text: at the stop size passes, a hair under is refused; the Arabic and Latin floors are each their own', () => {
  const stop = rules.SETTINGS.textStopPt;
  const stopAr = rules.SETTINGS.textStopPtArabic;
  assert.strictEqual(run(LH, [text(LH, stop, 'Company')]), null, 'exactly at the stop passes');
  assert.strictEqual(key(run(LH, [text(LH, stop - 0.01, 'Company')])), 'text');
  assert.strictEqual(run(LH, [text(LH, stopAr, 'شركة')]), null);
  assert.strictEqual(key(run(LH, [text(LH, stopAr - 0.01, 'شركة')])), 'text');
  // The scale counts: a 5 pt font at scale 2 is 10 pt.
  assert.strictEqual(run(LH, [text(LH, stop / 2, 'Company', { scaleX: 2, scaleY: 2 })]), null);
  assert.strictEqual(key(run(LH, [text(LH, stop / 2 - 0.01, 'Company', { scaleX: 2, scaleY: 2 })])), 'text');
  // The two floors are one number today; set apart (as the research asked, 12 for Arabic) each script is held to its own.
  const was = rules.SETTINGS.textStopPtArabic;
  rules.SETTINGS.textStopPtArabic = 12;
  try {
    assert.strictEqual(key(run(LH, [text(LH, 11, 'شركة')])), 'text', 'Arabic at 11 pt is under its 12 pt floor');
    assert.strictEqual(run(LH, [text(LH, 11, 'Company')]), null, 'Latin at 11 pt is over its 10 pt floor');
    assert.strictEqual(run(LH, [text(LH, 12, 'شركة')]), null);
  } finally { rules.SETTINGS.textStopPtArabic = was; }
  assert.strictEqual(run(LH, [text(LH, 6, 'Company', { finish: undefined })]), null, 'text with no finish is not checked');
});

test('the edge band: touching passes, a hair in is refused; outside the trim is refused', () => {
  const trimW = LH.sides[0].printWidthIn * 25.4;
  assert.strictEqual(run(LH, [shape(LH, EDGE, EDGE, 40, 40)]), null, 'touching the band from inside');
  assert.strictEqual(key(run(LH, [shape(LH, EDGE - 0.1, EDGE, 40, 40)])), 'edge');
  assert.strictEqual(key(run(LH, [shape(LH, EDGE, EDGE - 0.1, 40, 40)])), 'edge');
  assert.strictEqual(run(LH, [shape(LH, trimW - EDGE - 40, 50, 40, 40)]), null, 'touching the right band');
  assert.strictEqual(key(run(LH, [shape(LH, trimW - EDGE - 39.9, 50, 40, 40)])), 'edge');
  assert.strictEqual(key(run(LH, [shape(LH, -5, 50, 3, 3)])), 'edge', 'outside the trim, in the bleed');
  assert.strictEqual(key(run(LH, [shape(LH, trimW + 1, 50, 3, 3)])), 'edge', 'outside the trim on the right');
});

test('the edge band by the rotated box: 45 degrees, a corner that enters the band', () => {
  const g = geo(LH);
  // A 40 x 40 mm square turned 45 degrees about its centre: its corners reach 28.28 mm from the centre.
  const at = (cx, cy) => {
    const r = 20 / g.mm;
    // origin center: left/top are the centre
    return { type: 'rect', left: g.ox + cx / g.mm, top: g.oy + cy / g.mm, width: 2 * r, height: 2 * r, angle: 45, originX: 'center', originY: 'center', strokeWidth: 0, fill: '#c00', finish: 'spotuv', finishOnly: true };
  };
  const reach = 20 * Math.SQRT2;
  assert.strictEqual(run(LH, [at(EDGE + reach + 0.2, 100)]), null, 'the corner stays out of the band');
  assert.strictEqual(key(run(LH, [at(EDGE + reach - 0.2, 100)])), 'edge', 'the corner enters the band');
  // Not turned, the same square (half side 20) would stay out of the band at this centre: only the turn puts its corner in.
  assert.strictEqual(run(LH, [{ ...at(EDGE + 20.2, 100), angle: 0 }]), null);
  assert.strictEqual(key(run(LH, [at(EDGE + 20.2, 100)])), 'edge');
});

test('the folder spine band', () => {
  const spine = rules.zones(FO, 'front')[1].rect;
  assert.strictEqual(run(FO, [shape(FO, spine.x + spine.w, 100, 40, 40)], 'matte'), null, 'touching the band');
  assert.strictEqual(key(run(FO, [shape(FO, spine.x + spine.w - 0.1, 100, 40, 40)], 'matte')), 'spine');
  assert.strictEqual(run(FO, [shape(FO, spine.x - 40, 100, 40, 40)], 'matte'), null);
  assert.strictEqual(key(run(FO, [shape(FO, spine.x - 39.9, 100, 40, 40)], 'matte')), 'spine');
  assert.strictEqual(key(run(FO, [shape(FO, spine.x + 5, 100, 5, 5)], 'matte')), 'spine', 'a part on the spine');
  assert.strictEqual(run(LH, [shape(LH, 100, 100, 5, 5)]), null, 'a letterhead has no spine');
});

test('soft looks under a finish: a gradient, a shadow, an opacity under 1, a soft text style', () => {
  const grad = { type: 'linear', coords: { x1: 0, y1: 0, x2: 1, y2: 0 }, colorStops: [{ offset: 0, color: '#000' }, { offset: 1, color: '#fff' }] };
  assert.strictEqual(key(run(LH, [shape(LH, 50, 50, 30, 30, { fill: grad })])), 'soft');
  assert.strictEqual(key(run(LH, [shape(LH, 50, 50, 30, 30, { shadow: { color: 'rgba(0,0,0,.5)', blur: 6, offsetX: 3, offsetY: 3 } })])), 'soft');
  assert.strictEqual(key(run(LH, [shape(LH, 50, 50, 30, 30, { opacity: 0.9 })])), 'soft');
  assert.strictEqual(run(LH, [shape(LH, 50, 50, 30, 30, { opacity: 1, shadow: null })]), null);
  for (const fx of rules.SOFT_FX) assert.strictEqual(key(run(LH, [text(LH, 14, 'Co', { finish: 'spotuv', textFx: fx })])), 'soft', fx);
  for (const fx of rules.LETTER_FX) assert.strictEqual(run(LH, [text(LH, 14, 'Co', { finish: 'spotuv', textFx: fx })]), null, `${fx} stays`);
  // Under a foil the editor draws the text plain (#340 part 7): its saved style is not a stop; an opacity still is.
  assert.strictEqual(run(LH, [text(LH, 14, 'Co', { finish: 'hotfoil-gold', textFx: 'neon', shadow: { blur: 8, color: '#0ff' } })]), null);
  assert.strictEqual(key(run(LH, [text(LH, 14, 'Co', { finish: 'hotfoil-gold', textFx: 'neon', opacity: 0.5 })])), 'soft');
});

// (#340 F6b review) The server reads the editor's own rule (softOf), so it never refuses what the editor let through: the «ستيكر» style
// keeps its shadow under a clear gloss (Part 7), a shadow that does not show (no blur, no offset) is none, and the see-through line is
// the editor's 0.995 (a part saved at 0.997 passes, 0.99 is refused). A text with a plain shadow and no style is still refused.
test('soft: the same lines as the editor (the sticker style, a shadow that does not show, opacity 0.995)', () => {
  const fs = (14 * geo(LH).u) / 72;
  const sticker = { textFx: 'sticker', stroke: '#ffffff', strokeWidth: fs * 0.14, paintFirst: 'stroke', shadow: { color: 'rgba(0,0,0,0.28)', blur: fs * 0.12, offsetX: fs * 0.03, offsetY: fs * 0.03 } };
  assert.strictEqual(run(LH, [text(LH, 14, 'Co', { finish: 'spotuv', ...sticker })]), null, 'sticker under flat gloss');
  assert.strictEqual(run(LH, [text(LH, 14, 'Co', { finish: 'raisedgloss', ...sticker })]), null, 'sticker under raised gloss');
  assert.strictEqual(key(run(LH, [text(LH, 14, 'Co', { finish: 'spotuv', shadow: { color: '#000', blur: 4, offsetX: 1, offsetY: 1 } })])), 'soft', 'a text shadow with no style');
  assert.strictEqual(run(LH, [shape(LH, 50, 50, 30, 30, { shadow: { color: '#000', blur: 0, offsetX: 0, offsetY: 0 } })]), null, 'a shadow that does not show');
  assert.strictEqual(run(LH, [shape(LH, 50, 50, 30, 30, { shadow: 'rgba(0,0,0,.3) 2px 2px 4px' })]), null, 'a shadow as a string is a doubt: passes');
  assert.strictEqual(key(run(LH, [shape(LH, 50, 50, 30, 30, { shadow: { color: '#000', blur: 0, offsetX: 2, offsetY: 0 } })])), 'soft', 'an offset alone shows');
  assert.strictEqual(run(LH, [shape(LH, 50, 50, 30, 30, { opacity: 0.997 })]), null, 'opacity 0.997 passes');
  assert.strictEqual(run(LH, [shape(LH, 50, 50, 30, 30, { opacity: 0.995 })]), null, 'opacity 0.995 passes (the line)');
  assert.strictEqual(key(run(LH, [shape(LH, 50, 50, 30, 30, { opacity: 0.99 })])), 'soft', 'opacity 0.99 is refused');
  // a foil text keeps no style (Part 7): the sticker's shadow and stroke are not stops there either
  assert.strictEqual(run(LH, [text(LH, 14, 'Co', { finish: 'hotfoil-gold', ...sticker })]), null, 'sticker under foil');
});

// (#340 F7a, Management's approval 6 Dec 2026: the move onto the black card says "Gradients, shadows and see-through parts become one
// solid colour", and the editor draws them so; the server does not ask for the soft looks on that paper, and asks for them on every other.)
test('soft looks on the black card pass (they are drawn solid there); the same parts on white paper are refused; the other stops still hold on black', () => {
  const grad = { type: 'linear', coords: { x1: 0, y1: 0, x2: 1, y2: 0 }, colorStops: [{ offset: 0, color: '#000' }, { offset: 1, color: '#fff' }] };
  const soft = [
    shape(FO, 50, 50, 30, 30, { fill: grad, finish: 'hotfoil-gold', finishOnly: false }),
    shape(FO, 50, 100, 30, 30, { shadow: { color: 'rgba(0,0,0,.5)', blur: 6, offsetX: 3, offsetY: 3 }, finish: 'hotfoil-gold', finishOnly: false }),
    shape(FO, 50, 150, 30, 30, { opacity: 0.5, finish: 'spotuv', finishOnly: false }),
  ];
  for (const o of soft) {
    assert.strictEqual(run(FO, [o], 'blackcard'), null, `on black: ${JSON.stringify(o.fill || o.shadow || o.opacity)}`);
    assert.strictEqual(key(run(FO, [o], 'matte')), 'soft', 'on white it is still refused');
  }
  const spine = rules.zones(FO, 'front')[1].rect;
  assert.strictEqual(key(run(FO, [shape(FO, spine.x + 5, 100, 5, 5, { opacity: 0.5 })], 'blackcard')), 'spine', 'the spine still stops on black');
  assert.strictEqual(key(run(FO, [text(FO, 4, 'Co', { opacity: 0.5 })], 'blackcard')), 'text', 'a text under its size still stops on black');
});

test('a finish-only part over a photo is refused, beside it passes; a logo (or a part with a finish only on top of print) is no photo', () => {
  const g = geo(LH);
  const photo = (x, y, w, h, extra = {}) => ({ type: 'image', src: 'data:image/jpeg;base64,/9j/4AAQ', left: g.ox + x / g.mm, top: g.oy + y / g.mm, width: w / g.mm, height: h / g.mm, scaleX: 1, scaleY: 1, angle: 0, originX: 'left', originY: 'top', strokeWidth: 0, ...extra });
  const ph = photo(30, 30, 100, 100);
  const FOILED = { finish: 'raisedfoil-gold' };
  // Management, 6 Dec 2026: "Gloss OK, foil stopped": gloss over a photo passes, a foil over it is stopped.
  assert.strictEqual(run(LH, [ph, shape(LH, 60, 60, 20, 20)]), null, 'flat spot UV over a photo passes');
  assert.strictEqual(run(LH, [ph, shape(LH, 60, 60, 20, 20, { finish: 'raisedgloss' })]), null, 'raised gloss over a photo passes');
  assert.strictEqual(key(run(LH, [ph, shape(LH, 60, 60, 20, 20, { finish: 'hotfoil-silver' })])), 'cover');
  assert.strictEqual(key(run(LH, [ph, shape(LH, 60, 60, 20, 20, FOILED)])), 'cover');
  assert.strictEqual(run(LH, [ph, shape(LH, 140, 60, 20, 20, FOILED)]), null, 'beside the photo');
  assert.strictEqual(run(LH, [ph, shape(LH, 130, 60, 20, 20, FOILED)]), null, 'touching the photo is not over it');
  assert.strictEqual(key(run(LH, [ph, shape(LH, 129.9, 60, 20, 20, FOILED)])), 'cover');
  assert.strictEqual(run(LH, [photo(30, 30, 100, 100, { logoFile: true }), shape(LH, 60, 60, 20, 20, FOILED)]), null, 'a logo file is no photo');
  assert.strictEqual(run(LH, [photo(30, 30, 100, 100, { src: '/uploads/a.png' }), shape(LH, 60, 60, 20, 20, FOILED)]), null, 'a PNG may be a logo: only a clear photo (a JPEG) stops');
  // A square turned 45 degrees beside the photo's corner: the box around it overlaps the photo, the square itself does not.
  const diamond = (cx, cy) => ({ ...shape(LH, 0, 0, 40, 40, FOILED), left: g.ox + cx / g.mm, top: g.oy + cy / g.mm, originX: 'center', originY: 'center', angle: 45 });
  const ph2 = photo(100, 100, 80, 80);
  assert.strictEqual(run(LH, [ph2, diamond(85, 85)]), null, 'the turned square misses the photo corner (its box would not)');
  assert.strictEqual(key(run(LH, [ph2, diamond(88, 88)])), 'cover', 'closer, its edge crosses the corner');
  assert.strictEqual(key(run(LH, [ph2, { ...diamond(85, 85), angle: 0 }])), 'cover', 'not turned, the same square covers it');
  assert.strictEqual(run(LH, [ph, text(LH, 14, 'Co', { left: g.ox + 60 / g.mm, top: g.oy + 60 / g.mm })]), null, 'a text with a finish (not finish-only) is the customer\'s own print under it');
});

test('off: a pass the product does not offer, or not on this paper', () => {
  assert.strictEqual(key(run(LH, [shape(LH, 50, 50, 30, 30, { finish: 'hotfoil-green' })])), 'off');
  assert.strictEqual(key(run(LH, [shape(LH, 50, 50, 30, 30, { finish: 'sparkle' })])), 'off');
  assert.strictEqual(key(run(LH, [shape(LH, 50, 50, 30, 30, { finish: true })])), 'off');
  assert.strictEqual(key(run(P('bizcards'), [shape(P('bizcards'), 20, 20, 10, 10)], 'white')), 'off', 'a product with no finishes');
  assert.strictEqual(key(run(FO, [shape(FO, 300, 100, 40, 40, { finish: 'raisedgloss' })], 'gloss')), 'off', 'raised gloss is not on glossy white folders');
  assert.strictEqual(run(FO, [shape(FO, 300, 100, 40, 40, { finish: 'raisedgloss' })], 'matte'), null);
  assert.strictEqual(run(FO, [shape(FO, 300, 100, 40, 40, { finish: 'hotfoil-gold' })], 'gloss'), null, 'hot foil goes on glossy white');
});

test('groups and parts that cannot be measured: no false refusal', () => {
  const g = geo(LH);
  const grp = { type: 'group', left: g.ox + 50 / g.mm, top: g.oy + 50 / g.mm, width: 30 / g.mm, height: 30 / g.mm, originX: 'left', originY: 'top', finish: 'spotuv', finishOnly: true,
    objects: [text(LH, 4, 'tiny', { left: -10, top: -10, finish: undefined }), { type: 'rect', left: 5000, top: 5000, width: 3, height: 3 }] };
  assert.strictEqual(run(LH, [grp]), null, 'a group is measured by its own box only; its children never');
  assert.strictEqual(run(LH, [{ finish: 'spotuv', finishOnly: true, type: 'path' }]), null, 'no numbers to measure');
  assert.strictEqual(run(LH, [{ type: 'i-text', text: 'x', finish: 'hotfoil-gold' }]), null, 'a text with no size');
  assert.strictEqual(run(LH, [shape(LH, 5, 5, 3, 3, { visible: false })]), null, 'a hidden part is not on the print');
  assert.strictEqual(gloss.finishCheck(LH, { front: { objects: 'x' }, 'fin-spotuv-front': { objects: [shape(LH, 1, 1, 1, 1)] }, back: null }, {}), null);
  // A group in the spine band is by its own box: a clear case.
  const sp = rules.zones(FO, 'front')[1].rect;
  const gf = geo(FO);
  assert.strictEqual(key(run(FO, [{ ...grp, left: gf.ox + (sp.x + 5) / gf.mm, top: gf.oy + 50 / gf.mm, width: 5 / gf.mm, height: 5 / gf.mm }], 'matte')), 'spine');
});

test('the first stop gives its side and the part\'s name', () => {
  const r = run(LH, [shape(LH, 50, 50, 20, 20), shape(LH, 1, 1, 5, 5, { name: 'Corner mark' })]);
  assert.deepStrictEqual(r, { key: 'edge', side: 'front', name: 'Corner mark' });
  assert.strictEqual(run(LH, [text(LH, 4, 'Tiny words')]).name, 'Tiny words');
});

// ---- the design route ----
const open = [{ max: 1e6, ms: 1000 }];
async function start(extra) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-finish-checks-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, requireApproval: false, limits: { designs: open, orders: open }, ...extra });
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const stop = () => { if (server.closeAllConnections) server.closeAllConnections(); server.close(); fs.rmSync(dataDir, { recursive: true, force: true }); };
  return { post, stop };
}
const body = (p, objects, extra = {}) => (p === LH
  ? { productId: 'letterhead', color: 'white', size: '1000', sides: { front: { editor: { objects } }, 'fin-hotfoil-gold-front': { parts: 1 } }, ...extra }
  : { productId: 'folders', color: 'matte', size: '1000', options: { lamination: 'matte' }, sides: { front: { editor: { objects } }, 'fin-hotfoil-gold-front': { parts: 1 } }, ...extra });
const out = async (res) => { const j = await res.clone().json().catch(() => ({})); return `${res.status} ${j.code || ''}`; };

test('the route: a 6 pt hot foil text and a part on the spine give 400 finishCheck; a clean design 201; the switch off changes nothing', async () => {
  const on = await start({ finishes: true });
  try {
    const small = text(LH, 6, 'Company');
    assert.strictEqual(await out(await on.post('/api/designs', body(LH, [small]))), '400 finishCheck');
    const spineRect = rules.zones(FO, 'front')[1].rect;
    assert.strictEqual(await out(await on.post('/api/designs', body(FO, [shape(FO, spineRect.x + 5, 100, 5, 5, { finish: 'hotfoil-gold' })]))), '400 finishCheck');
    assert.strictEqual(await out(await on.post('/api/designs', { productId: 'letterhead', color: 'white', size: '100', sides: { front: { editor: { objects: [text(LH, 6, 'Company')] } } } })), '400 finishCheck', 'a part with a finish and no layer is looked at too');
    const g = geo(LH);
    const jpg = { type: 'image', src: 'data:image/jpeg;base64,/9j/4AAQ', left: g.ox + 30 / g.mm, top: g.oy + 30 / g.mm, width: 100 / g.mm, height: 100 / g.mm, scaleX: 1, scaleY: 1, angle: 0, originX: 'left', originY: 'top', strokeWidth: 0 };
    assert.strictEqual(await out(await on.post('/api/designs', body(LH, [jpg, shape(LH, 60, 60, 20, 20, { finish: 'spotuv' })]))), '201 ', 'spot UV over a photo passes');
    assert.strictEqual(await out(await on.post('/api/designs', body(LH, [jpg, shape(LH, 60, 60, 20, 20, { finish: 'hotfoil-gold' })]))), '400 finishCheck', 'a foil over a photo is stopped');
    assert.strictEqual(await out(await on.post('/api/designs', body(LH, [text(LH, 14, 'Company')]))), '201 ');
    assert.strictEqual(await out(await on.post('/api/designs', body(FO, [shape(FO, 300, 100, 60, 30, { finish: 'hotfoil-gold' })]))), '201 ');
  } finally { on.stop(); }
  // Switched off the route does not even look (a design with finishes is refused for the switch, as before; nothing new is added).
  const off = await start({});
  try {
    // The same design the switch-on server refuses (a 6 pt foil text), but with no finish layer: the switch is off, so nothing here looks at it.
    const noLayer = { productId: 'letterhead', color: 'white', size: '100', sides: { front: { editor: { objects: [text(LH, 6, 'Company')] } } } };
    assert.strictEqual(await out(await off.post('/api/designs', noLayer)), '201 ');
    // A plain design (no finish at all) is unchanged.
    const plain = await off.post('/api/designs', { productId: 'letterhead', color: 'white', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } } } });
    assert.strictEqual(plain.status, 201);
  } finally { off.stop(); }
});

test('clientChecks: the new ids are kept with their fields cleaned, an unknown id dropped, a long name cut; the old gloss ids still stay', () => {
  const { mergeClientChecks } = require('../src/preflight');
  const long = 'x'.repeat(150);
  const sent = [
    { id: 'finishText', level: 'warn', side: 'front', params: { finish: 'hotfoil-gold', name: 'Mona', pt: 11.5, min: 12 } },
    { id: 'finishGap', level: 'warn', side: 'front', params: { finish: 'spotuv', a: 'A', b: 'B', mm: 0.8, min: 2 } },
    { id: 'finishMix', level: 'warn', side: 'front', params: { a: 'spotuv', b: 'hotfoil-gold', mm: 1, min: 2 } },
    { id: 'finishBig', level: 'warn', side: 'front', params: { finish: 'raisedgloss', w: 60, h: 40 } },
    { id: 'finishCover', level: 'warn', side: 'front', params: { finish: 'spotuv', percent: 42, panel: 'front' } },
    { id: 'finishWhite', level: 'warn', side: 'front', params: { name: 'Logo' } },
    { id: 'blackPhotos', level: 'warn', side: 'front', params: { n: 2 } },
    { id: 'finishText', level: 'warn', side: 'front', params: { finish: 'spotuv', name: long, pt: 9, min: 12 } },
    { id: 'finishNope', level: 'warn', side: 'front', params: { n: 1 } },
    { id: 'glossText', level: 'warn', side: 'front', params: { name: 'Old', pt: 9.5, min: 12 } },
  ];
  const res = mergeClientChecks({ status: 'pass', checks: [] }, sent);
  assert.deepStrictEqual(res.checks.map((c) => c.id), ['finishText', 'finishGap', 'finishMix', 'finishBig', 'finishCover', 'finishWhite', 'blackPhotos', 'glossText']);
  assert.deepStrictEqual(res.checks[0].params, { finish: 'hotfoil-gold', name: 'Mona', pt: 11.5, min: 12 });
  assert.strictEqual(res.checks.some((c) => c.params.name === long), false, 'a name over 100 characters is not kept as it came');
});
