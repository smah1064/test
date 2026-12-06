'use strict';

// Ready-designs import (issue #351): src/psd-layers.js reads a PSD's layers (pictures as pieces, text as editable
// words, groups, masks, front/back from artboards or «وش»/«ضهر» groups, limits for untrusted files) and
// src/font-match.js picks the site font for a PSD font. The PSDs are built here with ag-psd's writePsd.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { writePsdBuffer, initializeCanvas } = require('ag-psd');
const { readPsdLayers, textLayerToItem, colorToHex } = require('../src/psd-layers');
const { siteFonts, matchFont } = require('../src/font-match');

initializeCanvas(() => { throw new Error('no canvas'); }, (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }));

// A solid w×h RGBA picture; `inset` leaves a transparent border of that many px.
function img(w, h, rgba, inset = 0) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = inset; y < h - inset; y++) for (let x = inset; x < w - inset; x++) data.set(rgba, (y * w + x) * 4);
  return { width: w, height: h, data };
}
const layer = (name, left, top, w, h, rgba, extra = {}) => ({ name, left, top, right: left + w, bottom: top + h, imageData: img(w, h, rgba, extra.inset || 0), ...extra });

async function pixel(png, x, y) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const i = (y * info.width + x) * 4;
  return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

const TEXT = {
  text: 'Hello\rWorld',
  transform: [2, 0, 0, 2, 20, 30],
  style: { font: { name: 'HelveticaNeue-Bold' }, fontSize: 12, fillColor: { r: 10, g: 20, b: 30 }, tracking: 50 },
  paragraphStyle: { justification: 'center' },
};

test('two picture layers and a text layer: pieces in paint order, cropped, text editable, composite from the file', async () => {
  const psd = {
    width: 100, height: 50,
    imageData: (() => { const c = img(100, 50, [0, 200, 0, 255]); c.data.set([9, 9, 9, 255], 0); return c; })(), // the file's own composite (green)
    imageResources: { resolutionInfo: { horizontalResolution: 300, horizontalResolutionUnit: 'PPI', widthUnit: 'Inches', verticalResolution: 300, verticalResolutionUnit: 'PPI', heightUnit: 'Inches' } },
    children: [
      layer('bg', 0, 0, 100, 50, [255, 255, 255, 255]),
      layer('logo', 10, 10, 20, 20, [255, 0, 0, 255], { inset: 5, opacity: 0.8 }),
      { name: 'title', text: TEXT },
    ],
  };
  const out = await readPsdLayers(writePsdBuffer(psd));
  assert.strictEqual(out.width, 100);
  assert.strictEqual(out.height, 50);
  assert.strictEqual(out.dpi, 300);
  assert.strictEqual(out.sides.length, 1);
  const side = out.sides[0];
  assert.strictEqual(side.key, null);
  assert.deepStrictEqual([side.width, side.height], [100, 50]);
  assert.deepStrictEqual(side.layers.map((l) => [l.kind, l.name]), [['image', 'bg'], ['image', 'logo'], ['text', 'title']]);

  const logo = side.layers[1];
  assert.deepStrictEqual([logo.left, logo.top, logo.width, logo.height], [15, 15, 10, 10]); // transparent edges cropped
  assert.ok(Math.abs(logo.opacity - 0.8) < 0.01);
  const meta = await sharp(logo.png).metadata();
  assert.deepStrictEqual([meta.width, meta.height], [10, 10]);
  assert.deepStrictEqual(await pixel(logo.png, 0, 0), [255, 0, 0, 255]);

  const t = side.layers[2];
  assert.strictEqual(t.text, 'Hello\nWorld');
  assert.strictEqual(t.size, 24); // 12 pt × the transform's scale of 2
  assert.strictEqual(t.color, '#0a141e');
  assert.strictEqual(t.align, 'center');
  assert.strictEqual(t.letterSpacing, 0.05);
  assert.deepStrictEqual(t.font, { name: 'HelveticaNeue-Bold', weight: 700, italic: false });
  assert.strictEqual(t.rtl, false);
  assert.strictEqual(t.stroke, null);
  assert.ok(t.width > 0 && t.height > 0);

  // The file has a real composite, so the side's picture is that composite.
  assert.deepStrictEqual(await pixel(side.composite, 50, 25), [0, 200, 0, 255]);
});

test('hidden layers are skipped and counted; a group passes its opacity on; a layer mask cuts the picture', async () => {
  const psd = {
    width: 100, height: 50,
    children: [
      layer('bg', 0, 0, 100, 50, [255, 255, 255, 255]),
      layer('secret', 0, 0, 10, 10, [0, 0, 0, 255], { hidden: true }),
      { name: 'hidden group', hidden: true, children: [layer('a', 0, 0, 5, 5, [1, 1, 1, 255]), layer('b', 0, 0, 5, 5, [2, 2, 2, 255])] },
      { name: 'grp', opacity: 0.5, children: [layer('inner', 40, 5, 10, 10, [0, 0, 255, 255], { opacity: 0.5 })] },
      layer('masked', 60, 10, 20, 20, [255, 0, 0, 255], { mask: { left: 60, top: 10, right: 70, bottom: 30, defaultColor: 0, imageData: img(10, 20, [255, 255, 255, 255]) } }),
    ],
  };
  const out = await readPsdLayers(writePsdBuffer(psd));
  const side = out.sides[0];
  assert.deepStrictEqual(side.layers.map((l) => l.name), ['bg', 'inner', 'masked']);
  assert.deepStrictEqual(out.warnings.find((w) => w.code === 'hiddenLayers'), { code: 'hiddenLayers', count: 3 });
  const inner = side.layers[1];
  assert.ok(Math.abs(inner.opacity - 0.25) < 0.01, `group × layer opacity, got ${inner.opacity}`);
  const masked = side.layers[2];
  assert.deepStrictEqual([masked.left, masked.top, masked.width, masked.height], [60, 10, 10, 20]); // right half masked off
  // No composite in the file: the side is put together from the layers (white bg, half-transparent blue on top).
  const [r, g, b, a] = await pixel(side.composite, 45, 10);
  assert.strictEqual(a, 255);
  assert.ok(b > 250 && r > 150 && r < 220 && g > 150 && g < 220, `blue at 25% over white, got ${[r, g, b]}`);
  assert.deepStrictEqual(await pixel(side.composite, 75, 20), [255, 255, 255, 255]); // masked-off part shows the bg
});

test('two artboards named front/back give two sides with coordinates relative to each artboard', async () => {
  const psd = {
    width: 260, height: 120,
    children: [
      { name: 'Back', artboard: { rect: { left: 140, top: 10, right: 260, bottom: 110 } }, children: [
        layer('b-pic', 150, 20, 10, 10, [0, 255, 0, 255]),
        layer('b-hidden', 150, 40, 10, 10, [0, 0, 0, 255], { hidden: true }),
      ] },
      { name: 'front', artboard: { rect: { left: 0, top: 0, right: 100, bottom: 100 } }, children: [
        layer('f-pic', 10, 10, 10, 10, [255, 0, 0, 255]),
        layer('f-wide', 90, 50, 30, 10, [0, 0, 255, 255]), // runs past the artboard's right edge: clipped
      ] },
    ],
  };
  const out = await readPsdLayers(writePsdBuffer(psd));
  assert.deepStrictEqual(out.sides.map((s) => [s.key, s.name, s.width, s.height]), [['front', 'front', 100, 100], ['back', 'Back', 120, 100]]);
  const [front, back] = out.sides;
  assert.deepStrictEqual(front.layers.map((l) => [l.name, l.left, l.top, l.width, l.height]), [['f-pic', 10, 10, 10, 10], ['f-wide', 90, 50, 10, 10]]);
  assert.deepStrictEqual(back.layers.map((l) => [l.name, l.left, l.top]), [['b-pic', 10, 10]]);
  assert.deepStrictEqual(out.warnings.find((w) => w.code === 'hiddenLayers'), { code: 'hiddenLayers', count: 1 });
  assert.deepStrictEqual((await sharp(back.composite).metadata()).width, 120);
  assert.deepStrictEqual(await pixel(back.composite, 12, 12), [0, 255, 0, 255]);
});

test('two artboards without front/back names: the leftmost is the front', async () => {
  const psd = {
    width: 220, height: 100,
    children: [
      { name: 'Artboard 2', artboard: { rect: { left: 120, top: 0, right: 220, bottom: 100 } }, children: [layer('two', 130, 0, 5, 5, [0, 0, 0, 255])] },
      { name: 'Artboard 1', artboard: { rect: { left: 0, top: 0, right: 100, bottom: 100 } }, children: [layer('one', 0, 0, 5, 5, [0, 0, 0, 255])] },
    ],
  };
  const out = await readPsdLayers(writePsdBuffer(psd));
  assert.deepStrictEqual(out.sides.map((s) => [s.key, s.name, s.layers[0].name]), [['front', 'Artboard 1', 'one'], ['back', 'Artboard 2', 'two']]);
});

test('two top-level groups «وش» / «ضهر» give front and back, even when one is hidden; shared layers go on both', async () => {
  const psd = {
    width: 80, height: 40,
    children: [
      layer('paper', 0, 0, 80, 40, [250, 250, 250, 255]),
      { name: ' ضهر ', hidden: true, children: [layer('back-logo', 5, 5, 10, 10, [0, 0, 255, 255])] },
      { name: 'وش', children: [layer('front-logo', 20, 5, 10, 10, [255, 0, 0, 255])] },
    ],
  };
  const out = await readPsdLayers(writePsdBuffer(psd));
  assert.deepStrictEqual(out.sides.map((s) => s.key), ['front', 'back']);
  assert.deepStrictEqual(out.sides[0].layers.map((l) => l.name), ['paper', 'front-logo']);
  assert.deepStrictEqual(out.sides[1].layers.map((l) => l.name), ['paper', 'back-logo']);
  assert.ok(!out.warnings.some((w) => w.code === 'hiddenLayers'));
  assert.deepStrictEqual(await pixel(out.sides[1].composite, 8, 8), [0, 0, 255, 255]);
});

test('untrusted files: not a PSD, too big, too many layers, unreadable', async () => {
  await assert.rejects(readPsdLayers(Buffer.from('PK\u0003\u0004 a zip, not a psd')), (e) => e.code === 'notPsd');
  const big = writePsdBuffer({ width: 400, height: 300, children: [layer('x', 0, 0, 4, 4, [0, 0, 0, 255])] });
  await assert.rejects(readPsdLayers(big, { maxPixels: 100_000 }), (e) => e.code === 'psdTooBig');
  const broken = Buffer.concat([big.subarray(0, 40), Buffer.alloc(20)]);
  await assert.rejects(readPsdLayers(broken), (e) => e.code === 'psdUnreadable' && !!e.message);

  const many = { width: 50, height: 50, children: Array.from({ length: 8 }, (_, i) => layer(`l${i}`, i, i, 4, 4, [0, 0, 0, 255])) };
  const out = await readPsdLayers(writePsdBuffer(many), { maxLayers: 5 });
  assert.strictEqual(out.sides[0].layers.length, 5);
  assert.deepStrictEqual(out.warnings.find((w) => w.code === 'tooManyLayers'), { code: 'tooManyLayers', limit: 5 });
});

test('text mapping: first style run, effects dropped or approximated, colour overlay, Arabic is right-to-left', () => {
  const item = textLayerToItem({
    name: 'اسم', left: 10, top: 20, right: 110, bottom: 60, opacity: 0.9,
    text: {
      text: 'مرحبا\r\nبكم',
      transform: [0.5, 0, 0, 0.5, 0, 0],
      warp: { style: 'arc', value: 20 },
      style: { font: { name: 'GESSTwo-Light' }, fontSize: 40, fillColor: { fr: 1, fg: 0, fb: 0 }, autoLeading: false, leading: 60 },
      styleRuns: [
        { length: 5, style: { font: { name: 'GESSTwo-Light' }, fontSize: 40 } },
        { length: 4, style: { font: { name: 'GESSTwo-Bold' }, fontSize: 40 } },
      ],
      paragraphStyle: { justification: 'justify-all' },
    },
    effects: {
      dropShadow: [{ enabled: true, color: { r: 0, g: 0, b: 0 } }],
      outerGlow: { enabled: false },
      bevel: { enabled: true },
      stroke: [{ enabled: true, size: { units: 'Pixels', value: 3 }, color: { r: 255, g: 255, b: 255 } }],
      solidFill: [{ enabled: true, color: { r: 0, g: 0, b: 255 } }],
    },
  });
  assert.strictEqual(item.kind, 'text');
  assert.strictEqual(item.text, 'مرحبا\nبكم');
  assert.deepStrictEqual([item.left, item.top, item.width, item.height], [10, 20, 100, 40]);
  assert.strictEqual(item.size, 20);
  assert.strictEqual(item.lineHeight, 1.5);
  assert.strictEqual(item.color, '#0000ff'); // the colour overlay wins over the fill colour
  assert.strictEqual(item.align, 'justify');
  assert.strictEqual(item.rtl, true);
  assert.deepStrictEqual(item.font, { name: 'GESSTwo-Light', weight: 400, italic: false });
  assert.deepStrictEqual(item.effects.dropped.sort(), ['bevel', 'shadow', 'warp']);
  assert.deepStrictEqual(item.effects.approx.sort(), ['mixedStyles', 'stroke']);
  assert.deepStrictEqual(item.stroke, { color: '#ffffff', width: 3 });

  // No pixels: the box comes from the transform.
  const bare = textLayerToItem({ name: 't', text: { text: 'Hi', transform: [1, 0, 0, 1, 50, 80], style: { fontSize: 10 } } });
  assert.strictEqual(bare.left, 50);
  assert.strictEqual(bare.top, 70);
  assert.strictEqual(bare.color, '#000000');
  assert.strictEqual(bare.lineHeight, null);

  assert.strictEqual(colorToHex({ c: 0, m: 0, y: 0, k: 255 }), '#000000');
  assert.strictEqual(colorToHex({ h: 0, s: 1, b: 1 }), '#ff0000');
});

test('font match against the real public/fonts/fonts.css', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'fonts', 'fonts.css'), 'utf8');
  const fonts = siteFonts(css);
  const by = Object.fromEntries(fonts.map((f) => [f.family, f]));
  for (const fam of ['Abril Fatface', 'Amiri', 'Cairo', 'Montserrat', 'Reem Kufi', 'Yesteryear', 'Aref Ruqaa', 'Playfair Display']) assert.ok(by[fam], fam);
  assert.strictEqual(fonts.length, 41);
  assert.deepStrictEqual(by.Cairo.weights, [400, 700]);
  assert.strictEqual(by.Cairo.arabic, true);
  assert.strictEqual(by.Cairo.latin, true);
  assert.strictEqual(by.Montserrat.arabic, false);
  assert.strictEqual(by.Montserrat.latin, true);

  assert.deepStrictEqual(matchFont({ name: 'HelveticaNeue-Bold', weight: 700 }, 'Hello', fonts), { family: 'Montserrat', weight: 700, replaced: true });
  assert.deepStrictEqual(matchFont({ name: 'GE SS Two', weight: 400 }, 'مرحبا', fonts), { family: 'Cairo', weight: 400, replaced: true });
  assert.deepStrictEqual(matchFont({ name: 'Cairo-Bold' }, 'مرحبا', fonts), { family: 'Cairo', weight: 700, replaced: false });
  assert.deepStrictEqual(matchFont({ name: 'TimesNewRomanPSMT', weight: 400 }, 'السلام عليكم', fonts), { family: 'Amiri', weight: 400, replaced: true });
  assert.strictEqual(matchFont({ name: 'Times New Roman' }, 'Dear guest', fonts).family, 'Playfair Display');
  assert.strictEqual(matchFont({ name: 'BrushScriptMT' }, 'Love', fonts).family, 'Pacifico');
  assert.strictEqual(matchFont({ name: 'DiwaniLetter' }, 'عيد سعيد', fonts).family, 'Aref Ruqaa');
  assert.strictEqual(matchFont({ name: 'Impact' }, 'SALE', fonts).family, 'Anton');
  assert.strictEqual(matchFont({ name: 'ArialMT' }, 'Hello مرحبا', fonts).family, 'Cairo'); // mixed text → Arabic-capable
  assert.deepStrictEqual(matchFont({ name: 'Montserrat-Black', weight: 900 }, 'x', fonts), { family: 'Montserrat', weight: 700, replaced: false });
  assert.deepStrictEqual(matchFont({ name: 'Pacifico-Regular', weight: 700 }, 'x', fonts), { family: 'Pacifico', weight: 400, replaced: false });
  // Custom fonts with PostScript names.
  const custom = [...fonts, { family: 'My Brand', weights: [400], arabic: false, latin: true, italic: false, postscript: ['MyBrandSans-Regular'] }];
  assert.deepStrictEqual(matchFont({ name: 'MyBrandSans-Regular' }, 'x', custom), { family: 'My Brand', weight: 400, replaced: false });
  // Deterministic.
  assert.deepStrictEqual(matchFont({ name: 'Foo' }, 'bar', fonts), matchFont({ name: 'Foo' }, 'bar', fonts));
});

test('a clipping layer is cut to the layer below; adjustment layers are dropped and counted; text keeps its pixel box', async () => {
  const psd = {
    width: 50, height: 50,
    children: [
      layer('base', 10, 10, 10, 10, [0, 0, 0, 255]),
      layer('clipped', 0, 0, 50, 50, [255, 0, 0, 255], { clipping: true }),
      { ...layer('txt', 5, 30, 20, 10, [0, 0, 0, 255]), text: { text: 'Hi', style: { fontSize: 10, font: { name: 'Cairo-Bold' } } } },
      { name: 'adj', adjustment: { type: 'brightness/contrast', brightness: 10, contrast: 0 } },
    ],
  };
  const out = await readPsdLayers(writePsdBuffer(psd));
  const [base, clipped, txt] = out.sides[0].layers;
  assert.strictEqual(out.sides[0].layers.length, 3);
  assert.deepStrictEqual([base.name, clipped.left, clipped.top, clipped.width, clipped.height], ['base', 10, 10, 10, 10]);
  assert.deepStrictEqual([txt.kind, txt.left, txt.top, txt.width, txt.height], ['text', 5, 30, 20, 10]);
  assert.deepStrictEqual(out.warnings.find((w) => w.code === 'adjustmentLayers'), { code: 'adjustmentLayers', count: 1 });
});
