// F: the customer's form with «أنهي قطع؟» injected into the REAL sheet (opened by the real page), and her report card's new line.
const F = require('./f-lib.js'); const path = require('path');
const W = {
  ar: { pieces: 'كام واحدة فيها المشكلة؟', hint: 'اختار من كل لون ومقاس.', howMany: 'كام واحدة فيها المشكلة؟', howManyPacks: 'كام باكو فيه المشكلة؟', needed: 'اختار قطعة واحدة على الأقل.', label: 'القطع: {list}' },
  en: { pieces: 'How many have the problem?', hint: 'Choose from each colour and size.', howMany: 'How many have the problem?', howManyPacks: 'How many packs have the problem?', needed: 'Choose at least one piece.', label: 'Pieces: {list}' },
};
async function addAssets(page) {
  await page.addStyleTag({ path: path.join(F.HERE, 'pieces-shared.css') });
  await page.addStyleTag({ path: path.join(F.HERE, 'f-pieces.css') });
  await page.addScriptTag({ path: path.join(F.HERE, 'pieces-shared.js') });
}
/** Runs in the page. cfg: { W, kind: 'lines'|'one'|'packs', counts, err, focusFirst, item } */
function inject(cfg) {
  const lang = document.documentElement.lang.startsWith('ar') ? 'ar' : 'en';
  const o = window.__order; const item = o.items.find((i) => i.id === cfg.itemId);
  const lab = document.querySelector('.help-pick-item:has(input:checked)');
  let lines, legend, hints, unit = 'piece';
  const dg = (s) => (lang === 'ar' ? String(s).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(s));
  const nm = (x) => dg(x[lang] || x.en);
  if (cfg.kind === 'lines') {
    lines = item.quantities.map((q, i) => ({ key: i, color: { name: nm(q.color.name), hex: q.color.hex }, line: nm(q.size.label), qty: q.qty }));
    legend = cfg.W.pieces; hints = [cfg.W.hint];
  } else if (cfg.kind === 'one') {
    const q = item.quantities[0]; lines = [{ key: 0, color: null, line: [nm(q.color.name), nm(q.size.label)].join(lang === 'ar' ? '، ' : ' · '), qty: q.qty }];
    legend = cfg.W.howMany; hints = [];
  } else {
    const q = item.quantities[0]; lines = [{ key: 0, color: null, line: nm(q.size.label), qty: q.qty }];
    legend = cfg.W.howManyPacks; hints = []; unit = 'pack';
  }
  const m = PiecesMock.build({ lines, counts: cfg.counts, lang, legend, hints, total: false, head: false, unit });
  if (cfg.err) { m.el.classList.add('has-err'); const last = m.el.querySelector('.ap-hint') || m.el.querySelector('legend'); last.insertAdjacentHTML('afterend', `<p class="help-err" role="alert">${cfg.W.needed}</p>`); }
  lab.insertAdjacentElement('afterend', m.el);
  if (cfg.focusFirst) { const b = m.el.querySelector('[data-ap-more]'); b.focus({ focusVisible: true }); }
  return { of: lines.reduce((s, l) => s + l.qty, 0) };
}
/** Real order's JSON, so the rows are the order's real lines. */
async function loadOrder(page) {
  await page.evaluate(async ({ id, key }) => { window.__order = await (await fetch(`/api/orders/${id}?k=${key}`)).json(); }, { id: F.ID, key: F.KEY });
}
module.exports = { W, addAssets, inject, loadOrder };
