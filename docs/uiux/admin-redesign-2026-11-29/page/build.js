// Builds index.html and img/*.webp for the owner's page from content.js and the modules' pictures.
const fs = require('fs'); const path = require('path'); const sharp = require('/home/user/test/node_modules/sharp');
const C = require('./content.js'); const SRC = path.join(__dirname, '..', 'adminnew'); const IMG = path.join(__dirname, 'img');
fs.rmSync(IMG, { recursive: true, force: true }); fs.mkdirSync(IMG, { recursive: true });
(async () => {
  const missing = []; const files = []; let bytes = 0;
  for (const p of C.pages) {
    const shots = [];
    for (const [kind, pf, label, file, tall] of p.shots) {
      const src = path.join(SRC, file); if (!fs.existsSync(src)) { missing.push(`${p.id}: ${file}`); continue; }
      const name = `${p.id}--${path.basename(file, '.png').replace(/\./g, '-')}.webp`; const out = path.join(IMG, name);
      const m = await sharp(src).metadata(); const maxH = tall ? (pf === 'desk' ? 2600 : 4400) : (pf === 'desk' ? 1700 : 2960);
      let img = sharp(src); if (m.height > maxH) img = img.extract({ left: 0, top: 0, width: m.width, height: maxH });
      await img.webp({ quality: pf === 'desk' ? 78 : 72, effort: 5 }).toFile(out);
      const mm = await sharp(out).metadata(); bytes += fs.statSync(out).size; files.push({ path: `img/${name}` });
      shots.push({ kind, pf, label, src: `img/${name}`, w: mm.width, h: mm.height });
    }
    p.shots = shots;
  }
  const data = { eyebrow: C.eyebrow, lede: C.lede, shortChanges: C.shortChanges, shortStays: C.shortStays, pages: C.pages, jobs: C.jobs, decisions: C.decisions, choices: C.choices, foundIntro: C.foundIntro, found: C.found, notes: C.notes };
  const html = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8').replace('__DATA__', () => JSON.stringify(data).replace(/</g, '\\u003c'));
  fs.writeFileSync(path.join(__dirname, 'index.html'), html); fs.writeFileSync(path.join(__dirname, 'files.json'), JSON.stringify(files));
  console.log(`${C.pages.length} screens, ${files.length} pictures, ${(bytes / 1048576).toFixed(1)} MB, index.html ${(html.length / 1024).toFixed(0)} KB`);
  if (missing.length) console.log('MISSING:\n  ' + missing.join('\n  '));
})();
