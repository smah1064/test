'use strict';
// UV white-ink layer, mirrored print PDF, and the options / mirrored lines of a printing-house message
// (owner, 28 Nov 2026: white-backed acrylic had no white file; the inside-glass sticker had no mirrored file).
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const printfiles = require('../src/printfiles');
const dispatch = require('../src/dispatch');
const { PRODUCTS } = require('../src/products');

// 200 × 100 px, transparent, with an opaque red block on the left half and a half-transparent strip on the right.
const art = () => sharp({ create: { width: 200, height: 100, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([
    { input: { create: { width: 80, height: 60, channels: 4, background: { r: 220, g: 30, b: 30, alpha: 1 } } }, left: 10, top: 20 },
    { input: { create: { width: 20, height: 60, channels: 4, background: { r: 30, g: 30, b: 220, alpha: 0.5 } } }, left: 150, top: 20 },
    { input: { create: { width: 10, height: 60, channels: 4, background: { r: 30, g: 30, b: 220, alpha: 0.05 } } }, left: 185, top: 20 },
  ]).png().toBuffer();
const px = async (buf, x, y) => {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const i = (y * info.width + x) * 4;
  return [data[i], data[i + 1], data[i + 2], data[i + 3]];
};

test('the UV white layer is solid white wherever the design prints, same size and DPI, nothing elsewhere', async () => {
  const white = await printfiles.uvWhite(await art(), 300);
  const m = await sharp(white).metadata();
  assert.deepStrictEqual([m.width, m.height, m.density, m.hasAlpha], [200, 100, 300, true]);
  assert.deepStrictEqual(await px(white, 50, 50), [255, 255, 255, 255], 'under the opaque block');
  assert.deepStrictEqual(await px(white, 10, 20), [255, 255, 255, 255], 'right to the edge: no choke');
  assert.deepStrictEqual(await px(white, 160, 50), [255, 255, 255, 255], 'under half-transparent ink too');
  assert.strictEqual((await px(white, 120, 50))[3], 0, 'no white where nothing prints');
  assert.strictEqual((await px(white, 190, 50))[3], 0, 'nor under a barely visible haze');
});

test('the mirrored print PDF has the same page as the plain one and says MIRRORED in its slug', async () => {
  const spec = { widthIn: 2, heightIn: 1, bleedIn: 0 };
  const plain = await printfiles.printPdf(await art(), spec, { marks: true, slug: 'job 1' });
  const mirrored = await printfiles.printPdfMirrored(await art(), spec, { marks: true, slug: 'job 1' });
  const box = (pdf) => /\/MediaBox \[([^\]]+)\]/.exec(pdf.toString('latin1'))[1];
  assert.strictEqual(box(mirrored), box(plain));
  assert.notStrictEqual(Buffer.compare(mirrored, plain), 0);
  // The image itself is flipped: what was on the left is on the right.
  const flopped = await sharp(await art()).flop().png().toBuffer();
  assert.deepStrictEqual((await px(flopped, 149, 50)).slice(0, 3), [220, 30, 30]);
});

const order = { number: 'POD-3001', items: [{}] };
const house = { name: 'Print House' };
const files = [{ label: 'PDF', url: 'https://example.test/f', name: 'f.pdf' }];
const args = { house, order, files, note: '', expires: '2026-12-28T00:00:00.000Z' };
const nameplate = PRODUCTS.find((p) => p.id === 'acrylicnameplate');
const backing = nameplate.options.find((o) => o.id === 'backing');
const white = backing.choices.find((c) => c.id === 'white');

test('a printing-house message names the chosen options, in both languages', () => {
  const item = { productId: 'acrylicnameplate', productName: nameplate.name, process: 'uv', position: 1, color: nameplate.colors[0], size: nameplate.sizes[0], copies: 1 };
  const design = { sides: [], options: { backing: { id: white.id, name: white.name, optionName: backing.name } } };
  assert.match(dispatch.whatsappText({ ...args, item, design, lang: 'en' }), /\*Options:\* Backing: White-backed/);
  assert.match(dispatch.whatsappText({ ...args, item, design, lang: 'ar' }), /\*الاختيارات:\* الضهر: بضهر أبيض/);
  assert.match(dispatch.emailBody({ ...args, item, design, lang: 'en', attached: false }).text, /Options: Backing: White-backed/);
  // Nothing chosen: no line.
  assert.doesNotMatch(dispatch.whatsappText({ ...args, item, design: { sides: [] }, lang: 'en' }), /Options/);
});

test('the inside-glass window sticker is marked as already mirrored; other colours are not', () => {
  const p = PRODUCTS.find((x) => x.id === 'windowstickers');
  const inside = p.colors.find((c) => c.id === 'clearin');
  assert.strictEqual(inside.mirrored, true);
  assert.deepStrictEqual(PRODUCTS.flatMap((x) => x.colors.filter((c) => c.mirrored).map((c) => `${x.id}:${c.id}`)), ['windowstickers:clearin']);
  const item = (color) => ({ productId: p.id, productName: p.name, process: 'uv', position: 1, color, size: p.sizes[0], copies: 1 });
  assert.strictEqual(dispatch.printsMirrored(item(inside)), true);
  assert.strictEqual(dispatch.printsMirrored(item(p.colors.find((c) => c.id !== 'clearin'))), false);
  assert.strictEqual(dispatch.printsMirrored({ ...item(p.colors[0]), quantities: [{ color: inside, size: p.sizes[0], qty: 2 }] }), true, 'a line of the order in that colour');
  const en = dispatch.whatsappText({ ...args, item: item(inside), design: { sides: [] }, lang: 'en' });
  assert.match(en, /\*Mirrored print:\* YES: .*already mirrored.*do not mirror again/);
  const ar = dispatch.whatsappText({ ...args, item: item(inside), design: { sides: [] }, lang: 'ar' });
  assert.match(ar, /\*طباعة معكوسة:\* أيوه: .*معكوس جاهز/);
  assert.doesNotMatch(dispatch.whatsappText({ ...args, item: item(p.colors.find((c) => c.id !== 'clearin')), design: { sides: [] }, lang: 'en' }), /Mirrored print/);
});
