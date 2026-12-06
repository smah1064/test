// db-: makes db-data.js from the shop's own data (src/library.js and src/products.js, read only): the 69 products in their 8 groups,
// the per-subject counts, the mug's counts, the sample designs. Needs the site's packages (NODE_PATH). Nothing is invented here.
const fs = require('fs'); const path = require('path');
const lib = require('/home/user/test/src/library.js'); const P = require('/home/user/test/src/products.js');
const GROUP = { apparel: 'g.apparel', home: 'g.home', accessories: 'g.acc', stationery: 'g.stat', occasions: 'g.occ', school: 'g.school', business: 'g.biz', photos: 'g.photo' };
const prods = P.PRODUCTS.filter((p) => !lib.noGeneralDesigns(p));
const groups = Object.keys(GROUP).map((c) => ({ key: GROUP[c], name: P.CATEGORIES.find((x) => x.id === c).name.ar, products: prods.filter((p) => p.category === c).map((p) => ({ id: p.id, name: p.name.ar, colours: (p.colors || []).length })) }));
const catName = {}; for (const c of lib.CATEGORIES) catName[c.id] = c.name.ar;
const S = lib.SEED;
const subjects = {};
for (const d of S) { const s = subjects[d.category] = subjects[d.category] || { id: d.category, name: catName[d.category] || d.category, n: 0, mug: 0, own: 0, ramSet: 0 }; s.n++; if (lib.productsFor(d).includes('mug')) s.mug++; if (Array.isArray(d.products)) s.own++; }
const byId = (id) => { const d = S.find((x) => x.id === id); return d ? { id, name: d.name.ar, cat: catName[d.category] } : null; };
const ids = ['sq-not-lazy', 'kora-hayaty', 'captain', 'goooal', 'number-10', 'ev-el-shella', 'ev-sa7by-akhoya', 'ev-bff-best', 'ev-bff-friends', 'mesh-fady', 'coffee-first', 'sleep-best', 'cnc2-panel-alhamdulillah', 'lic-sm-invitation', 'fa-ram-neon-nights', 'fa-ram-shahr-el-kheir', 'ramadan-fanous'];
const designs = {}; for (const i of ids) { designs[i] = byId(i); const d = S.find((x) => x.id === i); designs[i].n = lib.productsFor(d).length; designs[i].catId = d.category; }
const hand = S.filter((d) => Array.isArray(d.products) && d.products.includes('mug') && (d.category === 'motivation' || /licensed/.test(d.category))).map((d) => ({ id: d.id, name: d.name.ar, cat: catName[d.category] }));
const kora = S.filter((d) => d.category === 'football').map((d) => ({ id: d.id, name: d.name.ar, mug: lib.productsFor(d).includes('mug'), own: Array.isArray(d.products) }));
const none = S.find((d) => lib.productsFor(d).length === 0);
const counts = {}; for (const d of S) counts[d.id] = lib.productsFor(d).length;
const out = { counts, none: none ? { id: none.id, name: none.name.ar, cat: catName[none.category] } : null, groups, subjects: Object.values(subjects), designs, hand, kora, ramadanList: lib.FITS.ramadan.products, total: S.length, mugTotal: S.filter((d) => lib.productsFor(d).includes('mug')).length };
fs.writeFileSync(path.join(__dirname, 'db-data.js'), '// made by db-data-build.js from the shop\'s own data (read only): do not edit by hand\n(function (g) { g.DBD = ' + JSON.stringify(out) + '; })(typeof window !== "undefined" ? window : globalThis);\n');
console.log(prods.length, 'products;', out.subjects.length, 'subjects;', 'mug', out.mugTotal, 'hand', JSON.stringify(hand), JSON.stringify(designs['ev-sa7by-akhoya']), JSON.stringify(designs['ev-bff-best']), JSON.stringify(designs['ev-bff-friends']));
