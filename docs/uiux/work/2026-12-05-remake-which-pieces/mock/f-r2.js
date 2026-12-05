// F, R2 (#337): her tick form for a names list and a photo set, injected into the REAL sheet; r20-r23. Shared parts are linked, never copied.
process.env.MOCK_ORDER_FILE = process.env.MOCK_ORDER_FILE || '/tmp/claude-0/s/648517087483/scratchpad/remake/f/seed-r2.json';
const F = require('./f-lib.js'); const FF = require('./f-form.js'); const path = require('path');
const SEED = JSON.parse(F.fs.readFileSync(process.env.MOCK_ORDER_FILE, 'utf8'));
const NAMES_ITEM = SEED.items[0].id, PHOTOS_ITEM = SEED.items[1].id;
const only = process.argv[2] || 'all';
/** Runs in the page: builds her tick field under the picked item. */
function inject(cfg) {
  const lang = document.documentElement.lang.startsWith('ar') ? 'ar' : 'en';
  const o = window.__order; const item = o.items.find((i) => i.id === cfg.itemId);
  let rows;
  if (cfg.kind === 'names') rows = cfg.names.map((n, i) => ({ key: i, name: n, no: i + 1, details: '', cells: [n], pack: null }));
  else rows = item.photos.map((p) => ({ key: p.n, n: p.n, size: p.size.label[lang].replace(/\s*(cm|سم)/, ' ' + (lang === 'ar' ? 'سم' : 'cm')), copies: p.copies,
    thumb: p.n === cfg.failed ? 'data:image/jpeg;base64,AAAA' : `/files/designs/${item.designId}/photos/${p.n}.jpg` }));
  const dg = (s) => (lang === 'ar' ? String(s).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : s);
  rows.forEach((r) => { if (r.size) r.size = dg(r.size); });
  const m = PiecesMock.buildTicks({ kind: cfg.kind, rows, ticks: cfg.ticks, lang, note: 'chosen', noteClass: 'help-about', hints: [] });
  const lab = document.querySelector('.help-pick-item:has(input:checked)');
  lab.insertAdjacentElement('afterend', m.el);
  window.__m = m;
  return rows.length;
}
async function frame(b, { lang, w, kind, ticks, failed, shots, then }) {
  const page = await F.open(b, { lang, w, srv: 'r2' });
  await F.openForm(page, { pick: kind === 'names' ? NAMES_ITEM : PHOTOS_ITEM });
  await FF.addAssets(page); await FF.loadOrder(page);
  await page.evaluate(inject, { kind, itemId: kind === 'names' ? NAMES_ITEM : PHOTOS_ITEM, names: SEED.names, ticks, failed });
  await page.waitForTimeout(600);
  for (const sh of shots) {
    await page.evaluate((s) => { const b = document.querySelector('.help-sheet-body'); const f = document.querySelector(s.body === 'chosen' ? '.ap-chosen' : '.ask-pieces'); b.scrollTop = f.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop;
      if (s.box) { const box = document.querySelector('.ap-rows'); const r = box.querySelector(`[data-ap-key="${s.box}"]`); box.scrollTop = r.offsetTop - box.offsetTop; } }, sh);
    await page.waitForTimeout(300);
    await F.save(page, sh.name);
    const audit = await page.evaluate(() => { const bad = []; document.querySelectorAll('.ask-pieces label, .ask-pieces button, .ask-pieces input:not([type=checkbox])').forEach((e) => { const r = e.getBoundingClientRect(); if (r.height && r.height < 43.5) bad.push((e.className || e.tagName) + ' ' + Math.round(r.height)); }); return bad; });
    console.log('  small targets:', JSON.stringify(audit));
  }
  if (then) await then(page);
  await page.context().close();
}
(async () => {
  const b = await F.chromium.launch();
  const T = [];
  if (only === 'all' || only === 'r20') T.push(() => frame(b, { lang: 'ar', w: 360, kind: 'names', ticks: { 2: 1, 17: 1 }, shots: [{ name: 'r20-ar-360' }, { name: 'r20-ar-360-scrolled', body: 'chosen' }] }));
  if (only === 'all' || only === 'r21') T.push(() => frame(b, { lang: 'en', w: 360, kind: 'names', ticks: { 2: 1, 17: 1 }, shots: [{ name: 'r21-en-360' }, { name: 'r21-en-360-scrolled', body: 'chosen' }] }));
  if (only === 'all' || only === 'r22') T.push(() => frame(b, { lang: 'ar', w: 360, kind: 'photos', ticks: { 7: 1, 12: 1 }, failed: 21, shots: [{ name: 'r22-ar-360', body: 'chosen', box: 8 }, { name: 'r22-ar-360-scrolled', body: 'chosen', box: 19 }, { name: 'r22-ar-360-unticked', body: 'chosen', box: 28 }] }));
  for (const t of T) await t();
  await b.close();
})();
