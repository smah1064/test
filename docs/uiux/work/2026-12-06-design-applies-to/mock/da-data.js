// da- lot (#350): the sample story's data, read (never written) from the shop's own code: src/products.js and src/library.js.
// The numbers of ux-spec.md section 6 are re-checked here: 26 of 69, groups 8/13, 9/14, 4/5, 2/3, 0/11, 3/4, 0/18, 0/1.
const fs = require('fs'); const Module = require('module');
const P = require('/home/user/test/src/products.js');
const L = require('/home/user/test/src/library.js');
// fitsShape is not exported: load a private copy of library.js with it exported (read only, same as the spec's script)
const LIBPATH = '/home/user/test/src/library.js';
const m2 = new Module(LIBPATH, module); m2.filename = LIBPATH; m2.paths = Module._nodeModulePaths('/home/user/test/src');
m2._compile(fs.readFileSync(LIBPATH, 'utf8') + '\nmodule.exports.fitsShape = fitsShape;', LIBPATH);
const fitsShape = m2.exports.fitsShape;
const GROUP_NAMES = {}; // the group headers are the shop's own category names (spec section 4: «Product-group headers are the existing category names»); the spec's tables abbreviate two of them: see notes-da.md
const ordinary = P.PRODUCTS.filter((p) => !L.noGeneralDesigns(p));
const groups = [];
for (const c of P.CATEGORIES) {
  const ps = ordinary.filter((p) => p.category === c.id);
  if (!ps.length) continue;
  groups.push({ id: c.id, name: GROUP_NAMES[c.id] || c.name.ar, products: ps.map((p) => ({ id: p.id, name: p.name.ar, colours: (p.colors || []).map((k) => ({ id: k.id, name: k.name.ar, hex: k.hex })), process: p.process })) });
}
const byId = {}; for (const g of groups) for (const p of g.products) { p.group = g.id; byId[p.id] = p; }
const design = L.SEED.find((d) => d.id === 'sq-not-lazy');
const saved = new Set(L.productsFor(design));
// the 6 products whose shape does not suit this design (ux-spec section 6; the shape test is not exported, so the ids are the spec's names)
const GREY_SHAPE = ['deskmat', 'dlenvelopes', 'giftvouchers', 'bookmarks', 'banners', 'placecards'];
const lic = L.SEED.find((d) => d.id === 'lic-sm-invitation');
const shapeMisfit = (d) => ordinary.filter((p) => !fitsShape(d, p)).map((p) => p.id);
const LICENCE_LIST = ['invitations', 'sign', 'stickersheet', 'postcards', 'paperbags', 'poster', 'tablenumbers', 'idcards', 'logostickers', 'kidstee', 'mug', 'flyers'];
const cnc = P.PRODUCTS.filter((p) => p.process === 'cnc');
module.exports = { shapeMisfit, groups, byId, saved, GREY_SHAPE, total: ordinary.length, LICENCE_LIST, cnc, product: (id) => P.PRODUCTS.find((p) => p.id === id), design, lic };
if (require.main === module) {
  console.log('products that take designs:', ordinary.length, 'on:', saved.size);
  for (const g of groups) console.log(g.name, g.products.filter((p) => saved.has(p.id)).length + '/' + g.products.length);
  console.log('shape misfit sq-not-lazy:', shapeMisfit(design).join(','));
  console.log('shape misfit lic-sm-invitation:', shapeMisfit(lic).join(','), 'lic products', lic.products);
  console.log('greyed exist:', GREY_SHAPE.every((id) => byId[id]), 'cnc:', cnc.length);
}
