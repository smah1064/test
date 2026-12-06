// da- lot (#350): writes the mock pages da-*.html (screens S1 to S7 and S14, Arabic) from da-lib.js. Words: da-words.js. Data: da-data.js.
//   node da-build.js        (also writes da-used-words.json: every key the pictures use, for the check against the spec)
const fs = require('fs');
const path = require('path');
const X = require('./da-lib.js');
const { t, num, plural, esc, nm, sep, D } = X;
const L = require('/home/user/test/src/library.js');
const G = D.groups;
const NAME = (id) => D.byId[id].name;
const out = {};
const marked = (key, params, frag) => { // a word with one piece in <b> (the product name)
  const tok = '\u0001'; let s = esc(t(key, { ...params, product: tok })); return s.replace(tok, frag);
};

// ---------- the sample story: sq-not-lazy ----------
const D1 = { name: L.CATEGORIES.find((c) => c.id === 'funny').name.ar, title: D.design.name.ar, code: 'sq-not-lazy' };
const GREY = new Set(D.shapeMisfit(D.design));
const ADD = ['greetingcard', 'postcards']; const REM = ['magicmug'];
function stOrdinary({ added = [], removed = [], forced = [], limited = {} } = {}) {
  const on = new Set([...D.saved, ...added]); removed.forEach((id) => on.delete(id)); forced.forEach((id) => on.add(id));
  return (p) => {
    const isForced = forced.includes(p.id);
    const tags = [];
    if (isForced) tags.push(X.tag.forced());
    if (added.includes(p.id)) tags.push(X.tag.added());
    if (removed.includes(p.id)) tags.push(X.tag.removed());
    const reasons = GREY.has(p.id) ? [t('da.why.shape')] : [];
    return { on: on.has(p.id), grey: GREY.has(p.id), forced: isForced, tags, reasons, colours: limited[p.id] || null };
  };
}
const countOn = (st) => G.reduce((n, g) => n + g.products.filter((p) => st(p).on).length, 0);
const changedIn = (g, ids) => g.products.filter((p) => ids.includes(p.id)).length;

function stOrdinaryFor(on, grey) { return (p) => ({ on: on.has(p.id), grey: grey.has(p.id), reasons: grey.has(p.id) ? [t('da.why.shape')] : [] }); }
function ordinaryBodyFor(design, o) { return ordinaryBody({ ...o }); }
function ordinaryBody({ st, open = [], changed = [], noBack = false, extraNotes = '', kind = 'tee', code = D1.code, cats = [D1.name], titleSum = true }) {
  const n = countOn(st);
  return `${X.identity({ kind, code, cats })}`.replace(/^/, '<div class="da-colL">') + `
    <div class="na-card da-sumc"><h3 class="da-card-h3">${esc(t('da.d.title'))}</h3><p class="da-sumline" role="status">${esc(t('da.d.on', { what: plural('rd.p', n), total: num(D.total) }))}</p></div></div>
    <div class="da-colR">${extraNotes}<div class="na-card da-tools">${X.SEARCH(t('da.d.search'))}${X.SWITCH(t('da.d.onlyOn'))}</div>
    <div class="na-list da-groups">${G.map((g) => X.group(g, st, { open: open.includes(g.id), dot: changedIn(g, changed) })).join('')}</div></div>
    ${noBack ? '' : `<div class="da-back"><button type="button" class="link-btn">${esc(t('da.d.back'))}</button></div>`}`;
}
const S1_CHANGED = [...ADD, ...REM];
const st1 = stOrdinary({ added: ADD, removed: REM });

// S1 -------------------------------------------------------------
out['da-s1'] = X.page({ title: 'S1', body: X.panel({ title: D1.title, pill: X.PILL_LIVE(), body: ordinaryBody({ st: st1, open: ['home'], changed: S1_CHANGED }), foot: X.footer({ n: 3 }) }) });

// S2: the group «للأعمال» with greyed products (before), the one-time warning (dialog), after yes -------------------------
const stBiz0 = stOrdinary({ added: ADD, removed: REM });
out['da-s2'] = X.page({ title: 'S2', body: X.panel({ title: D1.title, pill: X.PILL_LIVE(), body: ordinaryBody({ st: stBiz0, open: ['business'], changed: S1_CHANGED }), foot: X.footer({ n: 3 }) }) });
const banner = NAME('banners');
const askHtml = X.ask({
  title: t('da.w.title'),
  body: `<p>${marked('da.w.body', {}, `<b>${nm(banner)}</b>`)}</p><div class="da-reasons">${X.why(t('da.why.shape'))}</div>`,
  yes: t('da.w.yes'), no: t('da.w.no')
});
out['da-s2-warn'] = X.page({ title: 'S2 warn', mode: 'viewport', scroll: '[data-id=banners]', body: X.panel({ title: D1.title, pill: X.PILL_LIVE(), body: ordinaryBody({ st: stBiz0, open: ['business'], changed: S1_CHANGED }), foot: X.footer({ n: 3 }) }) + askHtml });
const stBiz1 = stOrdinary({ added: ADD, removed: REM, forced: ['banners'] });
out['da-s2-after'] = X.page({ title: 'S2 after', mode: 'viewport', scroll: '[data-id=banners]', body: X.panel({ title: D1.title, pill: X.PILL_LIVE(), body: ordinaryBody({ st: stBiz1, open: ['business'], changed: [...S1_CHANGED, 'banners'] }), foot: X.footer({ n: 4 }) }) });

// S3: exact-shape design cnc2-panel-alhamdulillah ----------------------------------------------------
const cncP = (id) => { const p = D.product(id); return { id, name: p.name.ar, colours: p.colors.map((c) => ({ name: c.name.ar, hex: c.hex })) }; };
const way = t('pm.proc.cnc');
const wayHtml = (s) => esc(s).replace('CNC', '<bdi dir="ltr">CNC</bdi>');
const cncRows = [
  X.productRow(cncP('calligraphypanel'), { on: true, tags: [X.tag.own()] }),
  X.productRow(cncP('calligraphy'), { on: false }),
  X.productRow(cncP('doorhanger'), { on: false })
].join('');
const s3Body = `<div class="da-colL">${X.identity({ kind: 'cnc', code: 'cnc2-panel-alhamdulillah', cats: [L.CATEGORIES.find((c) => c.id === 'islamic').name.ar] })}
  <div class="na-card da-sumc"><h3 class="da-card-h3">${esc(t('da.d.title'))}</h3><p class="da-sumline" role="status">${esc(t('da.d.on', { what: plural('rd.p', 1), total: num(3) }))}</p></div></div>
  <div class="da-colR"><p class="na-note">${wayHtml(t('da.d.lock', { way }))}</p>
  <div class="na-list da-groups">${cncRows}</div>
  <p class="da-note-line">${wayHtml(t('da.d.lockHidden', { what: plural('rd.p', 6), way }))}</p></div>`;
out['da-s3'] = X.page({ title: 'S3', body: X.panel({ title: L.SEED.find((d) => d.id === 'cnc2-panel-alhamdulillah').name.ar, pill: X.PILL_LIVE(), body: s3Body, foot: X.footer({ n: 0 }) }) });

// S4: licensed design lic-sm-invitation ----------------------------------------------------------------
const LIC = D.lic; const LMIS = new Set(D.shapeMisfit(LIC)); const INLIST = new Set(D.LICENCE_LIST);
const stLic = (p) => {
  const reasons = []; if (LMIS.has(p.id)) reasons.push(t('da.why.shape')); if (!INLIST.has(p.id)) reasons.push(t('da.why.licence'));
  const own = p.id === 'invitations';
  return { on: own, grey: !own && reasons.length > 0, tags: own ? [X.tag.added()] : [], reasons: own ? [] : reasons };
};
const licNotes = `<p class="na-note warn" role="status">${esc(t('dp.licensed.draft'))}</p><p class="na-note">${esc(t('da.d.licence'))}</p>`;
const licBody = `<div class="da-colL">${X.identity({ kind: 'lic', code: 'lic-sm-invitation', cats: ['عيد ميلاد سبايدر مان (مرخّص)'] })}
  <div class="na-card da-sumc"><h3 class="da-card-h3">${esc(t('da.d.title'))}</h3><p class="da-sumline" role="status">${esc(t('da.d.on', { what: plural('rd.p', 1), total: num(D.total) }))}</p></div>${licNotes}</div>
  <div class="da-colR"><div class="na-card da-tools">${X.SEARCH(t('da.d.search'))}${X.SWITCH(t('da.d.onlyOn'))}</div>
  <div class="na-list da-groups">${G.map((g) => X.group(g, stLic, { open: ['accessories', 'occasions'].includes(g.id) })).join('')}</div></div>`;
out['da-s4'] = X.page({ title: 'S4', body: X.panel({ title: LIC.name.ar, pill: X.PILL_NONE(), body: licBody, foot: X.footer({ n: 0 }) }) });

// S5: the colours sheet with the suggestion (ce-18-kebert on the hoodie, before «استخدم الألوان المقترحة» is pressed) -------------------------
const KB = L.SEED.find((d) => d.id === 'ce-18-kebert'); const KBON = new Set(L.productsFor(KB));
const KBGREY = new Set(D.shapeMisfit(KB)); const KBCAT = L.CATEGORIES.find((c) => c.id === KB.category).name.ar;
const stKb = (p) => ({ on: KBON.has(p.id), grey: KBGREY.has(p.id), reasons: KBGREY.has(p.id) ? [t('da.why.shape')] : [] });
const hood = D.byId.hoodie; const darkIds = ['black', 'navy', 'maroon', 'olive'];
const hoodIds = D.product('hoodie').colors.map((c) => c.id);
const colRows = hood.colours.map((c, i) => `<button type="button" class="da-crow" role="checkbox" aria-checked="true" aria-disabled="true"><span class="da-tickbox"><span class="da-tick is-on"></span></span><span class="pm-sw" style="background:${c.hex}"></span><span class="da-cname">${esc(c.name)}</span></button>`).join('');
const sugNames = hoodIds.map((id, i) => [id, hood.colours[i].name]).filter(([id]) => darkIds.includes(id)).map(([, n]) => n);
const colBody = `<p class="da-note-line">${esc(t('da.col.hint', { colour: hood.colours[0].name }))}</p>
  <div class="na-note" role="status"><p style="margin:0 0 10px">${esc(t('da.col.sugg', { list: sugNames.join(sep) }))}</p><button type="button" class="btn btn-block">${esc(t('da.col.use'))}</button></div>
  <div class="da-sw-line">${X.SWITCH(t('da.col.all'), true)}<p class="da-count" role="status">${esc(t('da.d.coloursAll', { n: num(6) }))}</p></div>
  <div class="da-colours">${colRows}</div>`;
const stK = stOrdinaryFor(KBON, KBGREY);
const behindClean = X.panel({ title: KB.name.ar.replace(/\d+/g, (d) => num(d)), pill: X.PILL_LIVE(), body: ordinaryBodyFor(KB, { st: stK, open: ['apparel'], noBack: true, code: 'ce-18-kebert', cats: [KBCAT], kind: 'neon', total: KBON.size }), foot: X.footer({ n: 0 }) });
out['da-s5'] = X.page({ title: 'S5', mode: 'viewport', body: behindClean + X.sheet({ title: t('da.col.title', { product: NAME('hoodie') }), body: colBody, foot: `<button type="button" class="btn btn-primary">${esc(t('da.col.done'))}</button>` }) });
const behindS1 = X.panel({ title: D1.title, pill: X.PILL_LIVE(), body: ordinaryBody({ st: stOrdinary(), open: ['apparel'], noBack: true }), foot: X.footer({ n: 0 }) });

// S6a: the design's categories, add «تحفيز» ---------------------------------------------------------------
const MOT = L.CATEGORIES.find((c) => c.id === 'motivation').name.ar;
const joinNames = ['greetingcard', 'plaque', 'canvas', 'canvaswide', 'postcards', 'deskcalendar'];
const catRow = (name, main) => `<div class="da-catrow"><div class="da-cat-name"><span>${esc(name)}</span>${main ? `<span class="na-tag">${esc(t('da.d.main'))}</span>` : ''}</div><div class="da-cat-acts">${main ? '' : `<button type="button" class="btn">${esc(t('da.d.makeMain'))}</button>`}<button type="button" class="btn" aria-label="${esc(t('da.sb.remove', { name }))}">${esc(t('da.sb.removeBtn'))}</button></div></div>`;
const s6aBody = `<div class="na-list">${catRow(D1.name, true)}${catRow(MOT, false)}</div>
  <p class="na-note" role="status">${esc(t('da.sb.effect', { a: num(26), b: num(32), list: joinNames.map(NAME).join(sep) }))}</p>
  <button type="button" class="btn">${esc(t('da.sb.add'))}</button>`;
out['da-s6a'] = X.page({ title: 'S6a', mode: 'viewport', body: behindS1 + X.sheet({ title: t('da.sb.title'), body: s6aBody, foot: `<button type="button" class="btn btn-primary">${esc(t('da.col.done'))}</button>` }) });

// S6b: the summary before saving (Catalogue) ----------------------------------------------------------------
const s6bBody = `<dl class="da-sum" role="status">
  <div><dt>${esc(t('da.sum.cats'))}</dt><dd><span dir="rtl" aria-hidden="true">+</span> ${esc(MOT)}</dd></div>
  <div><dt>${esc(t('da.sum.added', { n: num(6) }))}</dt><dd><ul>${joinNames.map((id) => `<li>${nm(NAME(id))}</li>`).join('')}</ul></dd></div>
  <div class="da-sum-res"><dt>${esc(plural('da.sum.result', 32, { a: num(26), b: num(32) }))}</dt></div></dl>`;
out['da-s6b'] = X.page({ title: 'S6b', mode: 'viewport', body: behindS1 + X.sheet({ title: t('da.sum.title'), body: s6bBody, foot: `<p class="da-hint">${esc(t('rd.askTeam'))}</p><button type="button" class="btn btn-primary">${esc(t('da.d.send'))}</button><button type="button" class="btn">${esc(t('da.sum.back'))}</button>` }) });

// S6c: the summary before saving, Management, every section once (ruling 5) -----------------------------------
// 26 + 2 added + 1 turned on in spite of its warning - 1 removed = 28
const s6cBody = `<dl class="da-sum" role="status">
  <div><dt>${esc(t('da.sum.added', { n: num(3) }))}</dt><dd><ul><li>${nm(NAME('greetingcard'))}</li><li>${nm(NAME('postcards'))}</li><li>${nm(NAME('banners'))}</li></ul></dd></div>
  <div><dt>${esc(t('da.sum.removed', { n: num(1) }))}</dt><dd><ul><li>${nm(NAME('magicmug'))}</li></ul></dd></div>
  <div><dt>${esc(t('da.sum.colours'))}</dt><dd><ul><li>${nm(NAME('tshirt'))}: ${esc(t('da.d.colours', { a: num(4), b: num(7) }).replace(/^[^:]*:\s*/, ''))}</li></ul></dd></div>
  <div><dt>${esc(t('da.sum.warn'))}</dt><dd><ul><li>${nm(NAME('banners'))}<p class="da-why"><span aria-hidden="true">⚠</span><span>${esc(t('da.why.shape'))}</span></p></li></ul></dd></div>
  <div class="da-sum-res"><dt>${esc(plural('da.sum.result', 28, { a: num(26), b: num(28) }))}</dt></div></dl>`;
out['da-s6c'] = X.page({ title: 'S6c', mode: 'viewport', body: behindS1 + X.sheet({ title: t('da.sum.title'), body: s6cBody, foot: `<button type="button" class="btn btn-primary">${esc(t('da.d.save'))}</button><button type="button" class="btn">${esc(t('da.sum.back'))}</button>` }) });

// S7: after saving -------------------------------------------------------------------------------------
const stSaved = stOrdinary({ added: ADD, removed: REM });
const toast = (msg, action) => `<div id="toast-root"><div class="toast" role="status"><span>${esc(msg)}</span>${action ? `<button type="button" class="toast-action">${esc(action)}</button>` : ''}</div></div>`;
const stAfter = (p) => { const o = stSaved(p); if (!o.on) { o.tags = o.tags.filter((x) => !/اتشال/.test(x)); } return o; };
out['da-s7-mgmt'] = X.page({ title: 'S7 management', mode: 'viewport', scroll: '[data-id=greetingcard]', body: X.panel({ title: D1.title, pill: X.PILL_LIVE(), body: ordinaryBody({ st: stSaved, open: ['occasions'] }), foot: X.footer({ n: 0 }) }) + toast(t('da.ok.saved', { a: num(2), r: num(1) }), t('rd.undo')) });
out['da-s7-cat'] = X.page({ title: 'S7 catalogue', mode: 'viewport', body: X.panel({ title: D1.title, pill: X.PILL_LIVE() + ` <span class="na-tag blue">${esc(t('rd.tagWaitTeam'))}</span>`, note: X.waitNote(1), body: ordinaryBody({ st: stSaved, open: [] }), foot: X.footer({ role: 'cat', waiting: true }) }) + toast(t('da.ok.sent')) });

// S14: the 1366 twin of S1 ----------------------------------------------------------------------------
const tiles = ['tshirt', 'hoodie', 'mug', 'cushion', 'poster', 'bottle', 'tote', 'phonecase', 'apron', 'cap'].map((id) => `<article class="rd-tile"><button type="button" class="rd-thumb"><img src="/img/designed/${id}.webp" alt=""></button></article>`).join('');
const behind = `<h1>${esc(t('sh.library'))}</h1><div class="rd-gallery">${tiles}</div>`;
out['da-s14'] = X.page({ title: 'S14', mode: 'viewport', behind, body: X.sideMenu() + X.panel({ cls: 'da-wide', title: D1.title, pill: X.PILL_LIVE(), body: ordinaryBody({ st: st1, open: G.map((g) => g.id), changed: S1_CHANGED }), foot: X.footer({ n: 3 }) }) });

for (const [k, v] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, k + '.html'), v);
fs.writeFileSync(path.join(__dirname, 'da-used-words.json'), JSON.stringify([...X.USED].sort().map((k) => [k, X.W[k][1]]), null, 1));
console.log('pages:', Object.keys(out).join(' '), '| words used:', X.USED.size);
