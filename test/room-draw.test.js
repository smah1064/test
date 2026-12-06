'use strict';

/*
 * #323 («شوفه في مكانك», the tab «في أوضة»): the drawn rooms, public/js/room-draw.js, and their words, public/js/i18n-room.js.
 * Management approved the design on 5 Dec 2026 (V3 b: the cream wall). In node, with a tiny fake window and POD (the real
 * POD.t / POD.num rules of public/js/common.js: Arabic digits in Arabic, whole-number placeholders); the drawing in a real
 * browser is test/e2e/room-draw.e2e.js.
 *
 * What this guards:
 *  - the scale k of each room at 360 x 420 and 1366 x 560 (wall rooms H / 342, prayer corner H / 204, desk min(H / 46, W / 52));
 *  - every thing of known size is drawn at its cm x k (the mock's scale check), and the piece at its real size x k for every
 *    pilot size; poster 30 x 40 and 45 x 60 really differ; the landscape canvas is landscape;
 *  - the hanging rule (middle at 150 cm, never less than 25 cm above the sofa back or the headboard); the mat's short side to
 *    the wall, 8 cm from it; the 440 ml mug draws the 325 ml one;
 *  - Arabic mirrors (ruler on the inline-start side, side table / bedside table / handle on the inline-end side), Arabic digits
 *    in Arabic, every dimension inside <bdi>, no label leaves the drawing;
 *  - isPilot is false for every other product; the caption words for each room; ar.mug440 alone for the 440 ml mug;
 *  - the words file: every key a pair, English without Arabic letters or «…».
 * Run: node --test test/room-draw.test.js
 */
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

// ---- a fake window with the POD parts the drawing uses (common.js: t, num, lang) ----
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const arabicDigits = (s) => String(s).replace(/\d+(?:\.\d+)?/g, (m) => m.replace(/\d/g, (d) => AR_DIGITS[d]).replace('.', '٫'));
let LANG = 'ar';
global.window = global;
global.POD_STRINGS = {};
global.POD = {
  get lang() { return LANG; },
  t(key, params) {
    const pair = global.POD_STRINGS[key];
    if (!pair) return key;
    const str = LANG === 'ar' ? arabicDigits(pair[1]) : pair[0];
    return params ? str.replace(/\{(\w+)\}/g, (_, k) => (typeof params[k] === 'number' && LANG === 'ar' ? arabicDigits(String(params[k])) : (params[k] ?? ''))) : str;
  },
  num: (n) => new Intl.NumberFormat(LANG === 'ar' ? 'ar-EG' : 'en-GB', { maximumFractionDigits: 1 }).format(n),
};
require(path.join(__dirname, '..', 'public', 'js', 'i18n-room.js'));
require(path.join(__dirname, '..', 'public', 'js', 'room-draw.js'));
const ROOM = global.POD_ROOM;

// a stand-in for the caller's canvas (the drawing only needs toDataURL and the size)
const PIECE = { width: 400, height: 600, toDataURL: () => 'data:image/png;base64,iVBORw0KGgo=' };
const SIZES = []; // [productId, sizeId, room]
for (const [id, def] of Object.entries(ROOM.PILOT)) for (const sizeId of Object.keys(def.sizes)) for (const room of def.rooms) SIZES.push([id, sizeId, room]);
const VIEWS = [[360, 420], [1366, 560]];
const NAMES = { poster: 'Framed Poster', canvas: 'Canvas Print (portrait)', canvaswide: 'Canvas Print (landscape)', calligraphypanel: 'Tall Calligraphy Wall Panel', prayermat: 'Personalised Prayer Mat', mug: 'Ceramic Mug' };

/** Draws into a fake container and returns the SVG string. */
function svgOf(productId, sizeId, room, lang, [width, height], extra = {}) {
  LANG = lang;
  const box = {};
  const r = ROOM.draw(box, { productId, sizeId, room, colourHex: '#5b3b26', piece: PIECE, width, height, ...extra });
  return { svg: box.innerHTML, k: r.k, width, height };
}
// ---- a small reader of the SVG text ----
const attrsOf = (s) => { const o = {}; s.replace(/([\w:-]+)="([^"]*)"/g, (m, k, v) => { o[k] = v; return m; }); return o; };
const tagsOf = (svg, name) => [...svg.matchAll(new RegExp(`<${name}\\b([^>]*?)/?>`, 'g'))].map((m) => attrsOf(m[1]));
const groupOf = (svg, id) => { const m = svg.match(new RegExp(`<g data-rd="${id}"[^>]*>(.*?)</g>`)); return m ? m[1] : null; };
const dataK = (svg) => Number(attrsOf(svg.match(/<svg\b([^>]*)>/)[1])['data-k']);
const normal = (svg) => svg.replace(/rd-sh\d+/g, 'rd-shN');
/** Bounding box in px of the rects and straight paths (M, L, Q with its control on the box, Z) of a piece of SVG. */
function bbox(inner) {
  const xs = [], ys = [];
  for (const a of tagsOf(inner, 'rect')) { xs.push(+a.x, +a.x + +a.width); ys.push(+a.y, +a.y + +a.height); }
  for (const a of tagsOf(inner, 'path')) {
    if (!a.d || /[a-zA-Z]/.test(a.d.replace(/[MLQZ]/g, '')) ) continue; // only absolute straight commands
    for (const m of a.d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)) { xs.push(+m[1]); ys.push(+m[2]); }
  }
  return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (tolerance ${tol})`);
const pieceOf = (svg) => tagsOf(svg, 'image').find((a) => a['data-rd'] === 'piece') || tagsOf(svg, 'rect').find((a) => a['data-rd'] === 'piece');
const labelsOf = (svg) => [...svg.matchAll(/<foreignObject ([^>]*)>.*?<span class="rd-pill[^"]*">(.*?)<\/span>/g)].map((m) => ({ box: attrsOf(m[1]), html: m[2] }));

test('the pilot table: six products, their rooms and real sizes', () => {
  assert.deepStrictEqual(Object.keys(ROOM.PILOT).sort(), ['calligraphypanel', 'canvas', 'canvaswide', 'mug', 'poster', 'prayermat']);
  assert.deepStrictEqual(ROOM.rooms('poster'), ['living', 'bedroom']);
  assert.deepStrictEqual(ROOM.rooms('prayermat'), ['prayer']);
  assert.deepStrictEqual(ROOM.rooms('mug'), ['desk']);
  assert.deepStrictEqual(ROOM.rooms('bizcards'), []);
  assert.deepStrictEqual(ROOM.realSize('poster', '30x40'), { w: 30, h: 40, d: null });
  assert.deepStrictEqual(ROOM.realSize('poster', '45x60'), { w: 45, h: 60, d: null });
  assert.deepStrictEqual(ROOM.realSize('canvas', '30x45'), { w: 30, h: 45, d: 4 });
  assert.deepStrictEqual(ROOM.realSize('canvas', '60x90'), { w: 60, h: 90, d: 4 });
  // the ids of the landscape canvas keep the portrait order; its sizes are landscape
  assert.deepStrictEqual(ROOM.realSize('canvaswide', '30x45'), { w: 45, h: 30, d: 4 });
  assert.deepStrictEqual(ROOM.realSize('canvaswide', '40x60'), { w: 60, h: 40, d: 4 });
  assert.deepStrictEqual(ROOM.realSize('canvaswide', '60x90'), { w: 90, h: 60, d: 4 });
  assert.deepStrictEqual(ROOM.realSize('calligraphypanel', '40x80'), { w: 40, h: 80, d: 1.8 });
  assert.deepStrictEqual(ROOM.realSize('calligraphypanel', '60x120'), { w: 60, h: 120, d: 1.8 });
  assert.deepStrictEqual(ROOM.realSize('prayermat', '65x115'), { w: 65, h: 115, d: 0.8 });
  assert.deepStrictEqual(ROOM.realSize('mug', '11oz'), { w: 8.3, h: 9.7, d: 8.3 });
  assert.strictEqual(ROOM.realSize('mug', '15oz'), null, 'the 440 ml mug is not measured: no invented centimetres');
  assert.strictEqual(ROOM.realSize('poster', '99x99'), null);
});

test('isPilot is false for every other product id', () => {
  for (const id of Object.keys(ROOM.PILOT)) assert.strictEqual(ROOM.isPilot(id), true, id);
  for (const id of ['bizcards', 'tshirt', 'mug2', 'magicmug', 'frame', 'padmouse', 'flyer', '', undefined, null, 'constructor', '__proto__', 'toString', 'hasOwnProperty', 'Poster'])
    assert.strictEqual(ROOM.isPilot(id), false, String(id));
  assert.throws(() => ROOM.draw({}, { productId: 'bizcards', sizeId: 'x', room: 'living', width: 360, height: 420 }), /not a pilot/);
  assert.throws(() => ROOM.draw({}, { productId: 'mug', sizeId: '11oz', room: 'living', width: 360, height: 420 }), /no room/);
});

test('one scale per room: the wall rooms H / 342, the prayer corner H / 204, the desk min(H / 46, W / 52)', () => {
  for (const lang of ['ar', 'en']) {
    for (const [W, H] of VIEWS) {
      const want = { living: H / 342, bedroom: H / 342, prayer: H / 204, desk: Math.min(H / 46, W / 52) };
      for (const [id, sizeId, room] of SIZES) {
        const { svg, k } = svgOf(id, sizeId, room, lang, [W, H]);
        near(k, want[room], 0.0006, `${room} at ${W}x${H} (${lang})`);
        near(dataK(svg), want[room], 0.0006, `data-k of ${room} at ${W}x${H}`);
      }
    }
  }
  // the desk is limited by the width on a narrow phone and by the height on a computer
  near(svgOf('mug', '11oz', 'desk', 'ar', [360, 420]).k, 360 / 52, 0.001, 'desk at 360');
  near(svgOf('mug', '11oz', 'desk', 'ar', [1366, 560]).k, 560 / 46, 0.001, 'desk at 1366');
});

const pathBox = (d) => bbox(`<path d="${d}"/>`);
const tol = (cm) => cm * 0.0006 + 0.06; // the coordinates are rounded to 0.01 px and data-k to 0.001
const rulerLen = (svg) => { const d = tagsOf(svg, 'path').find((a) => a['data-rd'] === 'ruler').d; const m = d.match(/^M(-?[\d.]+),(-?[\d.]+) V(-?[\d.]+)/); return { x: +m[1], len: Math.abs(+m[3] - +m[2]) }; };

test('every thing of known size is drawn at its cm x k, in every room, view and language', () => {
  const CHECK = {
    living: [['sofa', 200, 85], ['sideTable', 40, 50], ['switch', 8, 8]],
    bedroom: [['bed', 160, 110], ['bedside', 40, 55], ['lamp', 26, 40]],
    desk: [['can', 6.6, 11.5], ['pencil', 17.5, 0.8]],
  };
  for (const lang of ['ar', 'en']) for (const view of VIEWS) {
    for (const room of ['living', 'bedroom', 'desk']) {
      const [id, sizeId] = room === 'desk' ? ['mug', '11oz'] : ['canvas', '40x60'];
      const { svg, k } = svgOf(id, sizeId, room, lang, view);
      for (const [name, w, h] of CHECK[room]) {
        const head = svg.match(new RegExp(`<g data-rd="${name}" data-cm="([^"]+)">`));
        assert.ok(head, `${name} is drawn in ${room}`);
        assert.strictEqual(head[1], `${w}×${h}`, `${name}'s data-cm`);
        const b = bbox(groupOf(svg, name));
        near(b.w, w * k, tol(w), `${name} width in ${room} ${view} ${lang}`);
        near(b.h, h * k, tol(h), `${name} height in ${room} ${view} ${lang}`);
      }
      const rl = rulerLen(svg);
      near(rl.len, (room === 'desk' ? 25 : 270) * k, tol(270), `the ruler in ${room}`);
    }
    // the prayer corner's tile: a line one tile long, from the 60 cm row line to the 120 cm one
    const pr = svgOf('prayermat', '65x115', 'prayer', lang, view);
    assert.match(pr.svg, /data-rd="tiles" data-cm="60×60"/);
    const rows = [...pr.svg.match(/<path data-rd="tiles"[^>]*d="([^"]+)"/)[1].matchAll(/M0,(-?[\d.]+) H/g)].map((m) => +m[1]);
    near(rows[1] - rows[0], 60 * pr.k, tol(60), 'tile rows are 60 cm apart');
  }
});

test('the piece is drawn at its real size x k for every pilot size, with and without its picture', () => {
  for (const lang of ['ar', 'en']) for (const view of VIEWS) for (const [id, sizeId, room] of SIZES) {
    for (const piece of [PIECE, null]) {
      const { svg, k } = svgOf(id, sizeId, room, lang, view, { piece });
      const real = ROOM.realSize(id, sizeId) || ROOM.realSize(id, '11oz'); // (the 440 ml mug draws the 325 ml one)
      const tag = `${id} ${sizeId} ${room} ${view} ${lang} ${piece ? 'picture' : 'outline'}`;
      assert.ok(svg.includes('data-rd="piece"'), `${tag}: the piece or its outline is drawn`);
      if (id === 'mug') {
        const body = tagsOf(svg, 'path').find((a) => a['data-rd'] === 'piece');
        const b = pathBox(body.d);
        near(b.w, real.w * k, tol(real.w), `${tag} body width`);
        near(b.h, real.h * k, tol(real.h), `${tag} body height`);
        assert.strictEqual(body['data-cm'], '8.3×9.7');
      } else {
        const a = pieceOf(svg);
        assert.strictEqual(a['data-cm'], `${real.w}×${real.h}`, tag);
        // (the outline is drawn 0.75 px inside its edge, so the 1.5 px dashes stay in the piece's size)
        const inset = piece ? 0 : 1.5;
        near(+a.width + inset, real.w * k, tol(real.w), `${tag} width`);
        near(+a.height + inset, real.h * k, tol(real.h), `${tag} height`);
      }
      assert.ok(labelsOf(svg).length >= 3, `${tag}: the labels are there even without the picture`);
    }
  }
});

test('poster 30 x 40 and 45 x 60 really differ; the landscape canvas is landscape; the others follow their size', () => {
  const small = pieceOf(svgOf('poster', '30x40', 'living', 'en', [360, 420]).svg);
  const big = pieceOf(svgOf('poster', '45x60', 'living', 'en', [360, 420]).svg);
  near(+big.width / +small.width, 1.5, 0.01, 'poster width ratio');
  near(+big.height / +small.height, 1.5, 0.01, 'poster height ratio');
  for (const sizeId of ['30x45', '40x60', '60x90']) {
    const w = pieceOf(svgOf('canvaswide', sizeId, 'living', 'ar', [360, 420]).svg);
    const p = pieceOf(svgOf('canvas', sizeId, 'living', 'ar', [360, 420]).svg);
    assert.ok(+w.width > +w.height, `canvaswide ${sizeId} is landscape`);
    assert.ok(+p.height > +p.width, `canvas ${sizeId} is portrait`);
    near(+w.width, +p.height, 0.02, 'the same sizes turned');
  }
  const m = ROOM.PILOT.calligraphypanel.sizes;
  assert.ok(m['60x120'][1] > m['40x80'][1]);
});

test('the hanging rule: the middle at 150 cm, never less than 25 cm above the sofa back (85) or the headboard (110)', () => {
  for (const lang of ['ar', 'en']) for (const view of VIEWS) for (const [id, sizeId, room] of SIZES) {
    if (room !== 'living' && room !== 'bedroom') continue;
    const { svg } = svgOf(id, sizeId, room, lang, view);
    const k = view[1] / 342;
    const a = pieceOf(svg);
    const bottom = 282 - (+a.y + +a.height) / k; // cm from the floor (the wall's top is at 12 + 270 = 282 cm of the drawing)
    const real = ROOM.realSize(id, sizeId);
    const furniture = room === 'living' ? 85 : 110;
    const band = ROOM.PILOT[id].band || 0;
    const tag = `${id} ${sizeId} ${room}`;
    assert.ok(bottom - band >= furniture + 25 - 0.1, `${tag}: ${bottom - band - furniture} cm above the furniture`);
    const middle = bottom + real.h / 2;
    if (bottom - band > furniture + 25 + 0.1) near(middle, 150, 0.1, `${tag}: not raised, so its middle is at eye height`);
    else assert.ok(middle >= 150 - 0.1, `${tag}: raised, so its middle is not below 150`);
    // centred over the furniture
    near(+a.x + +a.width / 2, view[0] / 2, 0.1, `${tag} centred`);
  }
  // two known cases: a 40 x 60 canvas over the sofa hangs at 150 (bottom 120); the 60 x 120 panel over the bed is raised to 135
  const c = pieceOf(svgOf('canvas', '40x60', 'living', 'en', [360, 420]).svg);
  near(282 - (+c.y + +c.height) / (420 / 342), 120, 0.1, 'canvas 40x60 bottom');
  const p = pieceOf(svgOf('calligraphypanel', '60x120', 'bedroom', 'en', [360, 420]).svg);
  near(282 - (+p.y + +p.height) / (420 / 342), 135, 0.1, 'panel 60x120 bottom');
});

test('the mat lies with its short side to the wall, 8 cm from it; the 440 ml mug draws the 325 ml one', () => {
  for (const view of VIEWS) {
    const { svg, k } = svgOf('prayermat', '65x115', 'prayer', 'ar', view);
    const a = pieceOf(svg);
    near(+a.y / k, 14 + 8, 0.05, 'the mat starts 8 cm below the wall (the wall is 14 cm of the drawing)');
    assert.ok(+a.width < +a.height, 'the short side (65) runs along the wall');
    near(+a.width, 65 * k, tol(65), 'mat width'); near(+a.height, 115 * k, tol(115), 'mat length');
    near(+a.x + +a.width / 2, view[0] / 2, 0.1, 'centred');
  }
  for (const lang of ['ar', 'en']) for (const view of VIEWS) {
    assert.strictEqual(normal(svgOf('mug', '15oz', 'desk', lang, view).svg), normal(svgOf('mug', '11oz', 'desk', lang, view).svg), 'the same drawing');
  }
  assert.deepStrictEqual(ROOM.rooms('mug'), ['desk']);
});

test('the wall is cream: var(--room-wall) wherever a wall shows, and no grey wall', () => {
  for (const [id, sizeId, room] of SIZES) {
    const { svg } = svgOf(id, sizeId, room, 'ar', [360, 420]);
    assert.match(svg, /fill="var\(--room-wall, var\(--tone-warn-note, #fff8e6\)\)"/, `${room}: the wall`);
    assert.doesNotMatch(svg, /var\(--bg\)/, `${room}: no grey wall`);
    assert.doesNotMatch(svg, /#f6f7f9/i);
  }
});

test('right to left mirrors the drawing: the ruler on the inline-start side, the furniture and the handle on the inline-end side', () => {
  for (const view of VIEWS) {
    const W = view[0];
    const en = {}, ar = {};
    for (const [lang, out] of [['en', en], ['ar', ar]]) {
      const l = svgOf('canvas', '40x60', 'living', lang, view).svg;
      const b = svgOf('canvas', '40x60', 'bedroom', lang, view).svg;
      const d = svgOf('mug', '11oz', 'desk', lang, view).svg;
      const pr = svgOf('prayermat', '65x115', 'prayer', lang, view).svg;
      const cx = (svg, id) => { const g = bbox(groupOf(svg, id)); return (g.x0 + g.x1) / 2; };
      out.ruler = rulerLen(l).x; out.deskRuler = rulerLen(d).x;
      out.sideTable = cx(l, 'sideTable'); out.switch = cx(l, 'switch'); out.bedside = cx(b, 'bedside');
      out.handle = +tagsOf(groupOf(d, 'mug').replace(/^/, ''), 'path')[0].d.match(/^M(-?[\d.]+)/)[1];
      out.slippers = cx(pr, 'slippers');
      out.tileLabel = labelsOf(pr).find((x) => x.html.includes('60') || x.html.includes('٦٠'));
    }
    // English: the ruler on the left, the rest on the right; Arabic: mirrored
    assert.ok(en.ruler < W / 2 && ar.ruler > W / 2, 'ruler');
    assert.ok(en.deskRuler < W / 2 && ar.deskRuler > W / 2, 'desk ruler');
    for (const name of ['sideTable', 'switch', 'bedside', 'handle', 'slippers']) {
      assert.ok(en[name] > W / 2, `${name} is on the right in English`);
      assert.ok(ar[name] < W / 2, `${name} is on the left in Arabic (the inline-end side)`);
      near(en[name] - W / 2, W / 2 - ar[name], 0.2, `${name} is the mirror image`);
    }
  }
});

test('Arabic digits in Arabic, Latin in English, and every dimension inside <bdi>', () => {
  for (const lang of ['ar', 'en']) for (const view of VIEWS) for (const [id, sizeId, room] of SIZES) {
    const { svg } = svgOf(id, sizeId, room, lang, view);
    const tag = `${id} ${sizeId} ${room} ${lang}`;
    const labels = labelsOf(svg);
    assert.ok(labels.length >= 3, tag);
    for (const { html } of labels) {
      const text = html.replace(/<[^>]+>/g, '');
      if (lang === 'ar') assert.doesNotMatch(text, /[0-9]/, `${tag}: Latin digit in "${text}"`);
      else assert.doesNotMatch(text, /[٠-٩؀-ۿ]/, `${tag}: Arabic in "${text}"`);
      const outside = html.replace(/<bdi>.*?<\/bdi>/g, '').replace(/<[^>]+>/g, '');
      assert.doesNotMatch(outside, /[0-9٠-٩]/, `${tag}: a dimension outside <bdi> in "${html}"`);
      for (const m of html.matchAll(/<bdi>(.*?)<\/bdi>/g)) assert.match(m[1], /^[0-9٠-٩.٫× ]+(?:cm|ml|سم|مل)?$/u, `${tag}: "${m[1]}" is a dimension`);
    }
    const nums = [...svg.matchAll(/<text data-rd="ruler-num"[^>]*>(.*?)<\/text>/g)].map((m) => m[1]);
    assert.ok(room === 'prayer' ? nums.length === 0 : nums.length >= 4, `${tag}: the ruler's numbers (the prayer corner has no ruler: it is seen from above)`);
    for (const n of nums) assert.match(n, lang === 'ar' ? /^[٠-٩]+( سم)?$/ : /^[0-9]+( cm)?$/, `${tag}: ruler number "${n}"`);
    // the words of the labels are the keys' words (nothing is written in the code)
    assert.doesNotMatch(svg, /rd-room[^>]*>.*\bundefined\b/);
  }
});

test('no label leaves the drawing (they are kept 4 px inside; the ruler\'s side keeps its room)', () => {
  for (const lang of ['ar', 'en']) for (const [W, H] of VIEWS) for (const [id, sizeId, room] of SIZES) {
    const { svg } = svgOf(id, sizeId, room, lang, [W, H]);
    for (const { box, html } of labelsOf(svg)) {
      const x = +box.x, w = +box.width;
      const two = html.includes('<br/>');
      const left = two ? x : x + 20, right = two ? x + w : x + w - 20; // (a one-line label's box has 20 px of air on each side)
      assert.ok(left >= 3.99 && right <= W - 3.99, `${id} ${sizeId} ${room} ${lang} ${W}: "${html.replace(/<[^>]+>/g, '')}" at ${left}..${right}`);
      assert.ok(+box.y >= -0.01 && +box.y + +box.height <= H + 28, 'inside vertically (the floor band keeps two rows)');
    }
  }
});

test('the words: the caption of each room, ar.mug440 alone for the 440 ml mug, escaped names', () => {
  const note = { en: 'A drawing at true scale, not a photo of your home.', ar: 'رسم بالمقاس الحقيقي، مش صورة لبيتك.' };
  const want = {
    en: {
      living: ['Framed Poster', 'poster', '30x40', 'Framed Poster <bdi>30 × 40 cm</bdi>, to the same scale as the sofa (<bdi>200 cm</bdi> wide).'],
      bedroom: ['Canvas Print (portrait)', 'canvas', '40x60', 'Canvas Print (portrait) <bdi>40 × 60 cm</bdi>, to the same scale as the bed (<bdi>160 cm</bdi> wide).'],
      prayer: ['Personalised Prayer Mat', 'prayermat', '65x115', 'Personalised Prayer Mat <bdi>65 × 115 cm</bdi>, to the same scale as the floor tiles (<bdi>60 × 60 cm</bdi>).'],
      desk: ['Ceramic Mug', 'mug', '11oz', 'Ceramic Mug <bdi>325 ml</bdi>, to the same scale as the can (<bdi>6.6 × 11.5 cm</bdi>).'],
    },
    ar: {
      living: ['بوستر بإطار', 'poster', '30x40', 'بوستر بإطار <bdi>٣٠ × ٤٠ سم</bdi>، بنفس مقياس الكنبة (عرضها <bdi>٢٠٠ سم</bdi>).'],
      bedroom: ['لوحة كانفاس (طولية)', 'canvas', '40x60', 'لوحة كانفاس (طولية) <bdi>٤٠ × ٦٠ سم</bdi>، بنفس مقياس السرير (عرضه <bdi>١٦٠ سم</bdi>).'],
      prayer: ['سجادة صلاة باسمك', 'prayermat', '65x115', 'سجادة صلاة باسمك <bdi>٦٥ × ١١٥ سم</bdi>، بنفس مقياس البلاط (<bdi>٦٠ × ٦٠ سم</bdi>).'],
      desk: ['مج سيراميك', 'mug', '11oz', 'مج سيراميك <bdi>٣٢٥ مل</bdi>، بنفس مقياس الكانز (<bdi>٦٫٦ × ١١٫٥ سم</bdi>).'],
    },
  };
  for (const lang of ['en', 'ar']) {
    LANG = lang;
    for (const [room, [productName, productId, sizeId, sentence]] of Object.entries(want[lang])) {
      assert.strictEqual(ROOM.captionHtml({ productId, productName, sizeId, room }), `${sentence} ${note[lang]}`, `${room} ${lang}`);
    }
    // the 440 ml mug: ar.mug440 alone, without ar.roomNote
    const mug440 = ROOM.captionHtml({ productId: 'mug', productName: 'x', sizeId: '15oz', room: 'desk' });
    assert.strictEqual(mug440, lang === 'en'
      ? 'The drawing shows the <bdi>325 ml</bdi> mug; the <bdi>440 ml</bdi> one is a little bigger.'
      : 'الرسم بيوري مج الـ <bdi>٣٢٥ مل</bdi>، ومج الـ <bdi>٤٤٠ مل</bdi> أكبر منه شوية.');
    assert.ok(!mug440.includes(note[lang]), 'no ar.roomNote with the 440 ml mug');
  }
  LANG = 'en';
  const evil = ROOM.captionHtml({ productId: 'poster', productName: '<b>$&</b> & co', sizeId: '45x60', room: 'living' });
  assert.ok(evil.startsWith('&lt;b&gt;$&amp;&lt;/b&gt; &amp; co <bdi>45 × 60 cm</bdi>'), evil);
});

test('the size words: the size pill\'s text', () => {
  const want = {
    en: { 'canvas/40x60': '40 × 60 cm, 4 cm deep', 'canvaswide/60x90': '90 × 60 cm, 4 cm deep', 'calligraphypanel/60x120': '60 × 120 cm, 1.8 cm thick', 'poster/45x60': '45 × 60 cm', 'poster/30x40': '30 × 40 cm', 'prayermat/65x115': '65 × 115 cm', 'mug/11oz': '325 ml, 8.3 cm wide, 9.7 cm tall without the handle', 'mug/15oz': '325 ml, 8.3 cm wide, 9.7 cm tall without the handle' },
    ar: { 'canvas/40x60': '٤٠ × ٦٠ سم، عمق ٤ سم', 'canvaswide/60x90': '٩٠ × ٦٠ سم، عمق ٤ سم', 'calligraphypanel/60x120': '٦٠ × ١٢٠ سم، سُمك ١٫٨ سم', 'poster/45x60': '٤٥ × ٦٠ سم', 'poster/30x40': '٣٠ × ٤٠ سم', 'prayermat/65x115': '٦٥ × ١١٥ سم', 'mug/11oz': '٣٢٥ مل، عرض ٨٫٣ سم، طول ٩٫٧ سم من غير الودن', 'mug/15oz': '٣٢٥ مل، عرض ٨٫٣ سم، طول ٩٫٧ سم من غير الودن' },
  };
  for (const lang of ['en', 'ar']) {
    LANG = lang;
    for (const [key, text] of Object.entries(want[lang])) { const [id, sizeId] = key.split('/'); assert.strictEqual(ROOM.sizeWords(id, sizeId), text, `${key} ${lang}`); }
  }
  LANG = 'en';
  assert.strictEqual(ROOM.sizeWords('bizcards', 'x'), '');
  assert.strictEqual(ROOM.sizeWordsHtml('canvas', '40x60'), '<bdi>40 × 60 cm</bdi>, <bdi>4 cm</bdi> deep');
});

test('the words file: every key is a pair; English has no Arabic letters and never «…»; three dots are one character', () => {
  const keys = Object.keys(global.POD_STRINGS).filter((k) => k.startsWith('ar.'));
  assert.ok(keys.length >= 67, `${keys.length} keys`);
  for (const key of keys) {
    const pair = global.POD_STRINGS[key];
    assert.ok(Array.isArray(pair) && pair.length === 2 && pair.every((x) => typeof x === 'string' && x), key);
    assert.doesNotMatch(pair[0], /[؀-ۿ]/, `${key}: Arabic letters in the English`);
    assert.doesNotMatch(pair[0], /[«»]/, `${key}: «…» in the English`);
    assert.doesNotMatch(pair[0] + pair[1], /\.\.\./, `${key}: three dots must be the one character …`);
    // the same placeholders in both languages
    const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
    assert.strictEqual(ph(pair[0]), ph(pair[1]), `${key}: placeholders`);
  }
  // the keys the drawing and the window read
  for (const key of ['ar.roomTab', 'ar.room.living', 'ar.room.bedroom', 'ar.room.prayer', 'ar.room.desk', 'ar.roomNote', 'ar.mug440', 'ar.roomCaption.living', 'ar.roomCaption.bedroom', 'ar.roomCaption.prayer', 'ar.roomCaption.desk', 'ar.size.mug325', 'ar.depth', 'ar.thick', 'ar.sizeNow', 'ar.pct', 'ar.colourNote', 'ar.btnRoom', 'ar.thing.sofa', 'ar.thing.pencil'])
    assert.ok(global.POD_STRINGS[key], key);
  assert.deepStrictEqual(global.POD_STRINGS['ar.pct'], ['{p}%', '{p}٪']);
  assert.deepStrictEqual(global.POD_STRINGS['ar.roomTab'], ['In a room', 'في أوضة']);
  // prepayment only, and made just for you
  assert.strictEqual(global.POD_STRINGS['ar.btnSub'][1], 'شوف قطعتك بمقاسها الحقيقي قبل ما تطلبها. بتتعمل مخصوص ليك.');
  assert.doesNotMatch(JSON.stringify(global.POD_STRINGS), /cash on delivery|الدفع عند الاستلام/);
});
