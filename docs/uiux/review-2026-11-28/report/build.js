// Builds report/index.html from template.html + content.json + the pictures' meta.json files.
const fs = require('fs'); const path = require('path');
const dir = __dirname;
const content = JSON.parse(fs.readFileSync(path.join(dir, process.argv[2] || 'content.json'), 'utf8'));
content.meta = {};
for (const v of content.variants) { const f = path.join(dir, 'img', v.id, 'meta.json'); if (fs.existsSync(f)) content.meta[v.id] = JSON.parse(fs.readFileSync(f, 'utf8')); }
const html = fs.readFileSync(path.join(dir, 'template.html'), 'utf8').replace('__DATA__', () => JSON.stringify(content).replace(/</g, '\\u003c'));
fs.writeFileSync(path.join(dir, 'index.html'), html);
const files = {};
for (const v of content.variants) { const d = path.join(dir, 'img', v.id); if (!fs.existsSync(d)) continue; for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.webp'))) files[`img/${v.id}/${f}`] = path.join(d, f); }
fs.writeFileSync(path.join(dir, 'files.json'), JSON.stringify(files, null, 1));
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB;', Object.keys(files).length, 'pictures');
