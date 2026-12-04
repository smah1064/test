const sharp = require('/home/user/test/node_modules/sharp'); const path = require('path'); const O = path.join(__dirname, 'out');
const label = (t, w) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="54"><rect width="100%" height="100%" fill="#1b1c20"/><text x="18" y="35" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="700" fill="#fff">${t}</text></svg>`);
async function stack(out, items, W) {
  const G = 22; const tiles = []; let y = G;
  for (const [file, text] of items) { let buf = await sharp(path.join(O, file)).png().toBuffer(); let m = await sharp(buf).metadata(); if (m.width !== W) { buf = await sharp(buf).resize({ width: W }).png().toBuffer(); m = await sharp(buf).metadata(); }
    tiles.push({ input: label(text, W), left: G, top: y }); y += 54; tiles.push({ input: buf, left: G, top: y }); y += m.height + G; }
  await sharp({ create: { width: W + 2 * G, height: y, channels: 3, background: '#d9d9d3' } }).composite(tiles).jpeg({ quality: 86 }).toFile(path.join(__dirname, out)); console.log(out);
}
async function side(out, items, H) {
  const G = 22; const tiles = []; let x = G; let maxH = 0;
  for (const [file, text] of items) { const f = path.join(O, file); const m = await sharp(f).metadata(); const h = Math.min(H, m.height); maxH = Math.max(maxH, h); tiles.push({ input: label(text, m.width), left: x, top: G }); tiles.push({ input: await sharp(f).extract({ left: 0, top: 0, width: m.width, height: h }).png().toBuffer(), left: x, top: G + 54 }); x += m.width + G; }
  await sharp({ create: { width: x, height: maxH + 54 + 2 * G, channels: 3, background: '#d9d9d3' } }).composite(tiles).jpeg({ quality: 86 }).toFile(path.join(__dirname, out)); console.log(out);
}
(async () => {
  await stack('admin-1-today-computer.jpg', [['before-queue.desk.ar.png', 'Today: the screen you land on'], ['today-owner.desk.ar.png', 'New: a "Today" screen and a side menu in groups (Management)']], 1366);
  await side('admin-2-phone.jpg', [['before-queue.m360.ar.png', 'Today, on a phone'], ['today-owner.m360.ar.png', 'New: Today on a phone'], ['more-sheet.m360.ar.png', 'New: "More" opens the rest']], 1480);
  await stack('admin-3-each-role.jpg', [['today-operations.desk.ar.png', 'Operations: only production work, no money'], ['today-finance.desk.ar.png', 'Finance: only money'], ['today-catalogue.desk.ar.png', 'Catalogue: only products and designs']], 1366);
  await stack('admin-4-one-order-computer.jpg', [['before-order-open.desk.ar.png', 'Today: an order opened (no address, no item names)'], ['order-one-place.desk.ar.png', 'New: everything about the order in one panel']], 1366);
  await side('admin-5-orders-phone.jpg', [['before-orders.m360.ar.png', 'Today: All orders on a phone'], ['orders.m360.ar.png', 'New: All orders on a phone'], ['order-one-place-full.m360.ar.png', 'New: one order, whole panel']], 2000);
  await stack('admin-6-search-and-tabs.jpg', [['search.desk.ar.png', 'New: one search box on every screen (orders, customers, products)'], ['tab-queue.desk.ar.png', 'The existing screens keep working inside the new layout (here: production)'], ['tab-accounts.desk.ar.png', 'Accounts inside the new layout']], 1366);
  await stack('admin-7-english.jpg', [['today-owner.desk.en.png', 'The same in English']], 1366);
})();
