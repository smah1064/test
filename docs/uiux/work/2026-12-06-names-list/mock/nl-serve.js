// nl- lot (#344): a tiny read-only server. /mock/* is this folder, /taskimg/* the task's img folder, /api/products is built
// from src/products.js (read only) the way src/app.js does, other /api calls answer 404, everything else is /home/user/test/public.
//   node qa-serve.js [port]   (default 4870)   then open  http://127.0.0.1:4870/mock/qa-s1.html
const http = require('http'); const fs = require('fs'); const path = require('path');
const PUB = '/home/user/test/public';
const HERE = __dirname;
const P = require('/home/user/test/src/products.js');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.jpg': 'image/jpeg', '.woff': 'font/woff', '.ico': 'image/x-icon' };
const heightIn = (s) => Math.round(((s.printWidthIn * s.printArea.h) / s.printArea.w) * 100) / 100;
function catalog() {
  return { currency: P.CURRENCY, mockup: { width: P.MOCKUP_WIDTH, height: P.MOCKUP_HEIGHT }, pricing: { extraSide: P.EXTRA_SIDE_PRICE, shipping: P.SHIPPING_FLAT, freeShippingOver: P.FREE_SHIPPING_OVER },
    delivery: { standardDays: 3, expressDays: 1, expressFee: 0 }, payment: { transfer: true, online: false }, categories: P.CATEGORIES, governorates: [], contact: { whatsapp: null }, fields: [],
    products: P.PRODUCTS.map((p) => ({ ...p, sides: (p.sides || []).map((s) => ({ ...s, printHeightIn: heightIn(s) })) })) };
}
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/api/products') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(catalog())); }
  if (u === '/fonts/custom.css') { res.writeHead(200, { 'Content-Type': 'text/css' }); return res.end('/* the team\'s fonts: none in this mock */'); }
  if (u.startsWith('/api/')) { res.writeHead(404, { 'Content-Type': 'application/json' }); return res.end('{"error":"mock"}'); }
  let file; let root;
  if (u.startsWith('/mock/')) { root = HERE; file = path.join(HERE, u.slice(6)); }
  else if (u.startsWith('/taskimg/')) { root = path.join(HERE, '..', 'img'); file = path.join(root, u.slice(9)); }
  else { root = PUB; file = path.join(PUB, u === '/editor' ? 'editor.html' : u); }
  if (!path.resolve(file).startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (e, b) => { if (e) { res.writeHead(404); return res.end('not found'); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(b); });
});
const port = Number(process.argv[2]) || 4870;
server.listen(port, '127.0.0.1', () => console.log('qa-serve on http://127.0.0.1:' + port));
