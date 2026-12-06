// qb-: a small read-only server for the static pages: /css /fonts /js /img /vendor from public/ (the site's real files), everything else from mock/ and ../img.
//   node qb-serve.js [port]   (default 4346)       stop it with  kill "$(cat <scratch>/qb-serve.pid)"  only
const http = require('http'), fs = require('fs'), path = require('path');
const MOCK = __dirname, IMG = path.join(__dirname, '../img'), PUB = path.join(__dirname, '../../../../../public');
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };
http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/sw.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end('// the mock has no service worker'); }
  const tries = /^\/(css|fonts|js|img|vendor|mockups)\//.test(u) ? [path.join(PUB, u)] : [path.join(MOCK, u), path.join(IMG, u)];
  for (const f of tries) {
    if (!f.startsWith(PUB) && !f.startsWith(MOCK) && !f.startsWith(IMG)) continue;
    try { if (fs.statSync(f).isFile()) { res.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); return fs.createReadStream(f).pipe(res); } } catch (e) { /* next */ }
  }
  res.writeHead(404); res.end('not found');
}).listen(+process.argv[2] || 4346, '127.0.0.1');
