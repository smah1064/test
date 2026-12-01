// Renders the eye-level walkthrough from index.html?walk with headless Chromium (Playwright).
// usage: node tools/render-walkthrough.js <repo dir> <out dir> 1280x720 stills|video [fps]
// then:  ffmpeg -framerate 24 -i <out>/f%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 18 camera-move.mp4
const { chromium } = require('playwright');
const path = require('path'), http = require('http'), fs = require('fs');
const [root, out, size, mode, fpsArg] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number), fps = Number(fpsArg || 24);
fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : 'image/jpeg' }); res.end(d); });
}).listen(0, async () => {
  const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.goto(`http://localhost:${port}/index.html?walk`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__walk, null, { timeout: 60000 });
  await page.waitForTimeout(800);
  const save = (file, dataUrl) => fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
  const rooms = await page.evaluate(() => window.__walk.rooms);
  if (mode === 'stills') {
    for (const [name, t] of Object.entries(rooms)) save(path.join(out, `${name}.png`), await page.evaluate(t => window.__walk.frame(t, 'image/png'), t));
  } else {
    const dur = await page.evaluate(() => window.__walk.duration), n = Math.round(dur * fps);
    const t0 = Date.now();
    for (let i = 0; i <= n; i++) {
      save(path.join(out, `f${String(i).padStart(4, '0')}.jpg`), await page.evaluate(t => window.__walk.frame(t), Math.min(dur, i / fps)));
      if (i % 120 === 0) console.log(`frame ${i}/${n} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  }
  await browser.close(); srv.close();
});
