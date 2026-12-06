// Turn the *.full.png pictures of a folder into WebP files for the report, and note their sizes.
const fs = require('fs'); const path = require('path');
const sharp = require('/home/user/test/node_modules/sharp');
(async () => {
  const [,, from, to] = process.argv; fs.mkdirSync(to, { recursive: true });
  const report = JSON.parse(fs.readFileSync(path.join(from, 'report.json'), 'utf8'));
  const meta = {};
  for (const f of fs.readdirSync(from).filter((x) => x.endsWith('.full.png'))) {
    const key = f.replace('.full.png', '');
    const img = sharp(path.join(from, f)); const m = await img.metadata();
    const out = path.join(to, key + '.webp');
    await img.webp({ quality: key.includes('.desk.') ? 80 : 76, effort: 5 }).toFile(out);
    const r = report[key] || {};
    meta[key] = { w: m.width, h: m.height, kb: Math.round(fs.statSync(out).size / 1024), pageHeight: r.pageHeight, screens: r.screens, sideways: r.sidewaysScroll, small: r.smallTargetsByBox, errors: (r.errors || []).length };
  }
  fs.writeFileSync(path.join(to, 'meta.json'), JSON.stringify(meta, null, 1));
  const total = Object.values(meta).reduce((a, b) => a + b.kb, 0);
  console.log(`${Object.keys(meta).length} pictures, ${total} KB -> ${to}`);
})();
