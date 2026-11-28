const sharp = require('/home/user/test/node_modules/sharp'); const path = require('path'); const O = path.join(__dirname, 'out');
const label = (t, w) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="54"><rect width="100%" height="100%" fill="#1b1c20"/><text x="18" y="35" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="700" fill="#fff">${t}</text></svg>`);
async function stack(out, items, W) {
  const G = 22; const tiles = []; let y = G;
  for (const [file, text] of items) { const f = path.join(O, file); const m = await sharp(f).metadata(); const buf = m.width > W ? await sharp(f).resize({ width: W }).png().toBuffer() : await sharp(f).png().toBuffer(); const mm = await sharp(buf).metadata();
    tiles.push({ input: label(text, W), left: G, top: y }); y += 54; tiles.push({ input: buf, left: G, top: y }); y += mm.height + G; }
  await sharp({ create: { width: W + 2 * G, height: y, channels: 3, background: '#d9d9d3' } }).composite(tiles).jpeg({ quality: 88 }).toFile(path.join(__dirname, out)); console.log(out);
}
async function side(out, items, W, H) {
  const G = 22; const tiles = []; let x = G;
  for (const [file, text] of items) { const f = path.join(O, file); const m = await sharp(f).metadata(); tiles.push({ input: label(text, W), left: x, top: G }); tiles.push({ input: await sharp(f).extract({ left: 0, top: Math.max(0, m.height - H), width: Math.min(W, m.width), height: Math.min(H, m.height) }).png().toBuffer(), left: x, top: G + 54 }); x += W + G; }
  await sharp({ create: { width: x, height: H + 54 + 2 * G, channels: 3, background: '#d9d9d3' } }).composite(tiles).jpeg({ quality: 88 }).toFile(path.join(__dirname, out)); console.log(out);
}
(async () => {
  await stack('dash-1-checking.jpg', [['top.desk.ar.png', 'A line at the top of "All orders" when payments need you'], ['check.desk.ar.png', '1. A transfer to check: the full amount'], ['less.desk.ar.png', '2. You type less than the total'], ['more.desk.ar.png', '3. You type more than the total']], 1174);
  await stack('dash-2-other-states.jpg', [['waiting.desk.ar.png', '4. No screenshot yet (you can still record money that arrived)'], ['paid.desk.ar.png', '5. Paid'], ['expired.desk.ar.png', '6. Cancelled by itself after 24 hours']], 1174);
  await stack('dash-3-wallet-settings.jpg', [['wallet.desk.ar.png', '7. Customers tab: the customer\'s wallet'], ['settings.desk.ar.png', '8. Settings: your transfer details and the 24 hours']], 1160);
  await stack('dash-en.jpg', [['check.desk.en.png', 'The same in English']], 1174);
  await side('dash-phone.jpg', [['check.m360.ar.png', 'On your phone: a transfer to check'], ['less.m360.ar.png', 'On your phone: less than the total']], 688, 1400);
})();
