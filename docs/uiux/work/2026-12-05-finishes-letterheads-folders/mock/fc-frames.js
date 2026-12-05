// trial
const SHOTS = {};
const add = (id, o) => { SHOTS[id] = o; };
add('f32-1', { out: 'f32-ar-360-1-canvas', lang: 'ar', width: 360, run: async () => {
  const F = window.FC;
  await F.scene(F.CASES.white);
  const dress = () => { F.pill({ layer: 'print' }); F.checkChip('ok'); };
  dress(); await F.fit(108); dress(); await F.last(); dress();
} });
add('f34-1', { out: 'f34-ar-360-1-canvas', lang: 'ar', width: 360, run: async () => {
  const F = window.FC;
  await F.scene(F.CASES.moved);
  const dress = () => { F.pill(null); F.note(true); F.chip({ count: 1, price: 2400 }); F.checkChip('warn', 1); F.total(16400, 1000, 'black'); F.meter(true); };
  dress(); await F.fit(108); dress(); await F.last(); dress();
  F.toast(F.t('black.moved'), undefined, true);
} });
add('f35-1', { out: 'f35-ar-360-1-cards', lang: 'ar', width: 360, run: async () => {
  const F = window.FC, P = window.FINISH_PARTS, D = window.FINISH_DATA;
  await F.scene(F.CASES.moved);
  await F.select('tagline');
  const dress = () => {
    F.pill(null); F.note(false); F.chip({ count: 1, price: 2400 }); F.checkChip('warn', 1); F.total(16400, 1000, 'black'); F.meter(false); F.noInkBar();
    F.strip('<p class="gloss-why fc-noink">' + P.esc(F.t('black.noInk')) + '</p>' + P.opts({ lang: F.S.lang, partName: F.label('tagline'), chosen: 'hotfoil', prices: D.folder.finishPrices[1000], inUse: ['hotfoil'], off: { plain: { paper: 'black' } } }));
  };
  dress(); await F.fit(108); dress(); await F.last(); dress();
} });
module.exports = { SHOTS, SHEETS: [] };
