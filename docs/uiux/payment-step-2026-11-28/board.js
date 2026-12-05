// Before / after boards for the owner: three phone columns with a label over each.
const sharp = require('/home/user/test/node_modules/sharp'); const path = require('path');
const L = __dirname;
const label = (t, w) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="64"><rect width="100%" height="100%" fill="#1b1c20"/><text x="${w / 2}" y="41" font-family="DejaVu Sans, Arial, sans-serif" font-size="26" font-weight="700" fill="#fff" text-anchor="middle">${t}</text></svg>`);
async function board(out, scene, lang, cols, crop) {
  const W = 720, G = 28, H = crop.h; const tiles = []; let x = G;
  for (const [set, text] of cols) {
    const f = path.join(L, 'out-' + set, `${scene}.m360.${lang}.full.png`); const m = await sharp(f).metadata();
    const top = crop.fromBottom ? Math.max(0, m.height - crop.fromBottom) : 0;
    tiles.push({ input: label(text, W), left: x, top: G });
    tiles.push({ input: await sharp(f).extract({ left: 0, top, width: W, height: Math.min(H, m.height - top) }).png().toBuffer(), left: x, top: G + 64 });
    x += W + G;
  }
  await sharp({ create: { width: x, height: H + 64 + 2 * G, channels: 3, background: '#d9d9d3' } }).composite(tiles).jpeg({ quality: 86 }).toFile(path.join(L, out));
  console.log(out);
}
(async () => {
  for (const lang of ['ar', 'en']) {
    await board(`pay-checkout-${lang}.jpg`, 'checkout', lang, [['before', 'Launch wording as it is now'], ['online', 'New: pay online chosen'], ['transfer', 'New: transfer chosen']], { h: 1560, fromBottom: 2160 });
    await board(`pay-order-${lang}.jpg`, 'order', lang, [['before', 'Launch wording as it is now'], ['online', 'Paid online'], ['transfer', 'Waiting for a transfer']], { h: 1800 });
    await board(`pay-cases1-${lang}.jpg`, 'order', lang, [['partial', 'Less than the total arrived'], ['notfound', 'Screenshot sent, no money found'], ['expired', 'Nothing within 24 hours']], { h: 1560 });
    await board(`pay-cases2-${lang}.jpg`, 'order', lang, [['overpaid', 'More than the total arrived'], ['failed', 'Card payment did not go through']], { h: 1300 });
  }
})();
