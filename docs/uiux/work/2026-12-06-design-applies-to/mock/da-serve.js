// da- lot (#350): a tiny read-only static server for the mock pages. /mock/* is this folder, /img/* the task's pictures,
// everything else is /home/user/test/public (the site's real stylesheets, fonts and pictures, never written to).
//   node da-serve.js [port]      (default 4850)  then open  http://127.0.0.1:4850/mock/da-s1.html
const http = require('http'); const fs = require('fs'); const path = require('path');
const PUB = '/home/user/test/public';
const HERE = __dirname;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  let file;
  if (u.startsWith('/mock/')) file = path.join(HERE, u.slice(6));
  else if (u.startsWith('/taskimg/')) file = path.join(HERE, '..', 'img', u.slice(9));
  else file = path.join(PUB, u);
  const root = u.startsWith('/mock/') ? HERE : u.startsWith('/taskimg/') ? path.join(HERE, '..', 'img') : PUB;
  if (!path.resolve(file).startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (e, b) => { if (e) { res.writeHead(404); return res.end('not found'); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(b); });
});
const port = Number(process.argv[2]) || 4850;
server.listen(port, '127.0.0.1', () => console.log('da-serve on http://127.0.0.1:' + port));
