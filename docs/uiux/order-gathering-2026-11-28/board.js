const sharp = require('/home/user/test/node_modules/sharp'); const path = require('path'); const O = path.join(__dirname, 'out'); const A = path.join(__dirname, '..', 'admin-audit', 'shots');
const label = (t, w) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="54"><rect width="100%" height="100%" fill="#1b1c20"/><text x="18" y="35" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="700" fill="#fff">${t}</text></svg>`);
async function stack(out, items, W) {
  const G = 22; const tiles = []; let y = G;
  for (const [f, text, crop] of items) { let img = sharp(f); const m = await img.metadata(); if (crop) img = img.extract({ left: crop.left || 0, top: crop.top || 0, width: Math.min(crop.width || m.width, m.width - (crop.left || 0)), height: Math.min(crop.height, m.height - (crop.top || 0)) });
    let buf = await img.png().toBuffer(); let mm = await sharp(buf).metadata(); if (mm.width > W) { buf = await sharp(buf).resize({ width: W }).png().toBuffer(); mm = await sharp(buf).metadata(); }
    tiles.push({ input: label(text, W), left: G, top: y }); y += 54; tiles.push({ input: buf, left: G, top: y }); y += mm.height + G; }
  await sharp({ create: { width: W + 2 * G, height: y, channels: 3, background: '#d9d9d3' } }).composite(tiles).jpeg({ quality: 88 }).toFile(path.join(__dirname, out)); console.log(out);
}
async function side(out, items, W, H) {
  const G = 22; const tiles = []; let x = G;
  for (const [f, text] of items) { const m = await sharp(f).metadata(); tiles.push({ input: label(text, W), left: x, top: G }); tiles.push({ input: await sharp(f).extract({ left: 0, top: 0, width: Math.min(W, m.width), height: Math.min(H, m.height) }).png().toBuffer(), left: x, top: G + 54 }); x += W + G; }
  await sharp({ create: { width: x, height: H + 54 + 2 * G, channels: 3, background: '#d9d9d3' } }).composite(tiles).jpeg({ quality: 88 }).toFile(path.join(__dirname, out)); console.log(out);
}
(async () => {
  await stack('gather-1-queue.jpg', [[path.join(A, 'j1-a4-toship.desk.ar.png'), 'Today: one row per item, the order is a small grey line', { height: 190 }], [path.join(O, 'queue.desk.ar.png'), 'New: every row shows how far its order is, and its shelf']], 1366);
  await stack('gather-2-ship.jpg', [[path.join(O, 'ship.desk.ar.png'), 'New: "ready to ship" becomes a list of orders (after pressing "printed" on the T-shirt)']], 1366);
  await side('gather-3-phone.jpg', [[path.join(O, 'queue.m360.ar.png'), 'On your phone: the queue'], [path.join(O, 'ship.m360.ar.png'), 'On your phone: gather and ship']], 720, 2600);
})();
