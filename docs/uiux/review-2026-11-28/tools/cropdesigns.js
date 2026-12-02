// The ready-designs list is very long and its pictures are drawn one at a time in the browser; the report shows
// its first 2,380 px (about 3.2 screens), where every card has its picture in all four versions.
const fs = require('fs'); const path = require('path');
const sharp = require('/home/user/test/node_modules/sharp');
(async () => {
  for (const v of process.argv.slice(2)) {
    const dir = path.join(__dirname, '..', 'report', 'img', v); const key = 'designs.m360.ar';
    const src = path.join(__dirname, '..', 'final', v, key + '.full.png');
    const m = await sharp(src).metadata(); const h = Math.min(m.height, 4760);
    await sharp(src).extract({ left: 0, top: 0, width: m.width, height: h }).webp({ quality: 76, effort: 5 }).toFile(path.join(dir, key + '.webp'));
    const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
    meta[key].h = h; meta[key].kb = Math.round(fs.statSync(path.join(dir, key + '.webp')).size / 1024);
    fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 1));
    console.log(v, m.width + 'x' + h, meta[key].kb + ' KB');
  }
})();
