'use strict';

// Writes every lantern's workshop pack (src/lantern-pack.js) as a ZIP, for sending to a workshop by hand before the
// dashboard offers it: node scripts/lantern-packs.js --out <folder>
const fs = require('fs');
const path = require('path');
const pack = require('../src/lantern-pack');
const { PRODUCTS } = require('../src/products');

const i = process.argv.indexOf('--out');
const out = i > 0 && process.argv[i + 1] ? path.resolve(process.argv[i + 1]) : path.join(process.cwd(), 'lantern-packs');
fs.mkdirSync(out, { recursive: true });
for (const p of PRODUCTS.filter((x) => x.model && x.model.type === 'lantern')) {
  if (!pack.hasPack(p.id)) { console.log(`${p.id}: no drawings`); continue; }
  const file = path.join(out, `${p.id}-workshop-pack.zip`);
  fs.writeFileSync(file, pack.lanternPackZip(p.id));
  console.log(`${p.id}: ${file} (${Math.round(fs.statSync(file).size / 1024)} KB)`);
}
