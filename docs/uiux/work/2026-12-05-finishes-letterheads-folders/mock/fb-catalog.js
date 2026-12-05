// Lot B (prefix fb-), #340: the sample packs and the black card, put into the catalogue the LOCAL copy of the shop answers with,
// inside the shoot's own browser only (page.route). Nothing is saved, nothing in src/ or public/ is touched, the live site is
// never asked. Today's editor then draws the pack chips, the quantity table, the paper swatches, the top bar and the price from
// them by itself, so those parts of every frame are today's own code, not a drawing.
//
// The numbers are finish-data.js's (ux-spec-customer 9.1 and 9.2): SAMPLES until a printer quotes.
require('./finish-data.js');
const D = globalThis.FINISH_DATA;

/** The catalogue as /api/products gives it, with the sample packs of 1,000 and more and the folder's black card added. */
exports.sample = function (catalog) {
  const pack = (n, price, base, unit) => ({ id: String(n), label: { en: D.num(n, 'en') + ' ' + unit[0], ar: D.num(n, 'ar') + ' ' + unit[1] }, surcharge: price - base, pack: true, copies: n, family: '' });
  const lh = catalog.products.find((p) => p.id === 'letterhead');
  if (lh) D.letterhead.packs.filter((p) => p.sample).forEach((p) => { if (!lh.sizes.some((s) => s.id === String(p.n))) lh.sizes.push(pack(p.n, p.price, lh.basePrice, D.letterhead.unit)); });
  const fo = catalog.products.find((p) => p.id === 'folders');
  if (fo) {
    D.folder.packs.filter((p) => p.sample).forEach((p) => { if (!fo.sizes.some((s) => s.id === String(p.n))) fo.sizes.push(pack(p.n, p.price, fo.basePrice, D.folder.unit)); });
    if (!fo.colors.some((c) => c.id === 'black')) fo.colors.push({ id: 'black', name: { en: D.papers.black.name[0], ar: D.papers.black.name[1] }, hex: D.papers.black.hex });
  }
  return catalog;
};
