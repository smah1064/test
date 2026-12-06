// da- lot (#350): the parts of the design's screen as HTML strings. Every word comes from da-words.js (made from the spec's tables and the
// site's own i18n files by da-words-build.js); every product, group and colour name from the shop's own data (da-data.js).
const fs = require('fs');
const W = require('./da-words.js');
const D = require('./da-data.js');
const AR = '٠١٢٣٤٥٦٧٨٩';
const USED = new Set();
const num = (n) => String(n).replace(/\d/g, (d) => AR[d]);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const t = (k, p = {}) => {
  const w = W[k]; if (!w) throw new Error('no word: ' + k);
  USED.add(k);
  return w[1].replace(/\{(\w+)\}/g, (m, x) => (x in p ? p[x] : m));
};
const pf = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many');
const plural = (base, n, p = {}) => t(base + '.' + pf(n), { ...p, n: num(n) });
const sep = '، ';
// A name from the shop's data: Arabic-Indic digits when a number stands alone ("(4)"), English words in their own direction.
const nm = (s) => esc(s.replace(/(?<![A-Za-z])\d+(?![A-Za-z\d])/g, (d) => num(d))).replace(/([A-Za-z][A-Za-z0-9]*)/g, '<bdi dir="ltr">$1</bdi>');
const ICON = {
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  fwd: '<svg class="da-fwd" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
};

// ---------- tags and reasons ----------
const tag = {
  forced: () => `<span class="na-tag amber"><span aria-hidden="true">⚠</span> ${esc(t('da.tag.forced'))}</span>`,
  added: () => `<span class="na-tag blue">${esc(t('da.tag.added'))}</span>`,
  removed: () => `<span class="na-tag"><span aria-hidden="true">−</span> ${esc(t('da.tag.removed'))}</span>`,
  own: () => `<span class="na-tag">${esc(t('da.tag.own'))}</span>`,
  hidden: () => `<span class="na-tag amber">${esc(t('da.tag.hidden'))}</span>`
};
const why = (text) => `<p class="da-why"><span aria-hidden="true">⚠</span><span>${esc(text)}</span></p>`;

// ---------- one product row (N2) ----------
// o: { on, grey, forced, tags:[html], reasons:[text], colours:null | {a,b} (a of b, a===b means all) }
function productRow(p, o) {
  const cls = ['da-row', o.grey && !o.forced ? 'is-grey' : '', o.forced ? 'is-forced' : ''].filter(Boolean).join(' ');
  const rid = 'r-' + p.id;
  const tick = `<span class="da-tickbox"><span class="da-tick${o.on ? ' is-on' : ''}${o.grey && !o.on ? ' is-grey' : ''}"></span></span>`;
  let cols = '';
  if (o.on && p.colours.length > 1) {
    const n = p.colours.length; const a = o.colours ? o.colours.a : n;
    const label = a === n ? t('da.d.coloursAll', { n: num(n) }) : t('da.d.colours', { a: num(a), b: num(n) });
    cols = `<button type="button" class="link-btn da-cols" data-da-cols="${p.id}"><span>${esc(label)}</span>${ICON.fwd}</button>`;
  }
  const tags = (o.tags || []).slice(0, 2);
  const meta = (tags.length ? `<div class="da-tags">${tags.join('')}</div>` : '') + (o.reasons || []).map(why).join('') + cols;
  return `<div class="${cls}" data-id="${p.id}"><button type="button" class="da-pick" role="checkbox" aria-checked="${o.on ? 'true' : 'false'}"${(o.reasons && o.reasons.length) || tags.length ? ` aria-describedby="${rid}"` : ''}>${tick}<span class="da-name" dir="auto">${nm(p.name)}</span></button>${meta ? `<div class="da-meta"${(o.reasons && o.reasons.length) || tags.length ? ` id="${rid}"` : ''}>${meta}</div>` : ''}</div>`;
}

// ---------- one group (N1) ----------
// st: (product) => row options; open: boolean; dot: unsaved change in the group
function group(g, st, { open = false, dot = 0 } = {}) {
  const rows = g.products.map((p) => ({ p, o: st(p) }));
  const total = rows.length; const on = rows.filter((r) => r.o.on).length;
  const elig = rows.filter((r) => !(r.o.grey && !r.o.forced));
  const eon = elig.filter((r) => r.o.on).length;
  const state = on === 0 ? 'false' : on === total ? 'true' : 'mixed'; // a dash whenever some but not all are on (ruling 3a)
  const tickCls = state === 'true' ? 'is-on' : state === 'mixed' ? 'is-mixed' : '';
  const count = t('da.d.groupOf', { a: num(on), b: num(total) });
  const aria = dot ? `${count}، ${plural('da.chg', dot)}` : count;
  return `<section class="da-group" data-g="${g.id}">
    <div class="da-group-head">
      <button type="button" class="da-gtick" role="checkbox" aria-checked="${state}"${!elig.length ? ' aria-disabled="true"' : ''} aria-label="${esc(t('da.d.groupTick', { name: g.name }))}"><span class="da-tickbox"><span class="da-tick ${tickCls}"></span></span></button>
      <button type="button" class="da-gtoggle" aria-expanded="${open}" aria-controls="gb-${g.id}"><span class="da-gname">${esc(g.name)}</span>${dot ? `<span class="da-dot" role="img" aria-label="${esc(t('da.g.dot', { what: plural('da.chg', dot) }))}"></span>` : ''}<span class="na-tag" aria-label="${esc(aria)}">${esc(count)}</span>${ICON.chev}</button>
    </div>
    <div class="da-gbody" id="gb-${g.id}" role="group" aria-label="${esc(g.name)}"${open ? '' : ' hidden'}>${rows.map((r) => productRow(r.p, r.o)).join('')}</div>
  </section>`;
}

// ---------- the panel ----------
const SEARCH = (ph) => `<div class="na-find">${ICON.search}<input type="search" placeholder="${esc(ph)}" aria-label="${esc(ph)}"></div>`;
const SWITCH = (label, on = false) => `<label class="rd-switch"><input type="checkbox" role="switch"${on ? ' checked' : ''}><span class="rd-switch-ui" aria-hidden="true"></span><span class="rd-switch-text">${esc(label)}</span></label>`;
function pic(kind) {
  if (kind === 'lic') return '<span class="da-pic2"><img src="/img/designed/invitations.webp" alt="" style="object-fit:cover;padding:0"></span>';
  if (kind === 'neon') return '<span class="da-pic2 da-neon" aria-hidden="true"><b>18</b><i>كبرت خلاص</i></span>';
  if (kind === 'cnc') return '<span class="da-pic2"><img src="/img/lifestyle/calligraphypanel.webp" alt="" style="object-fit:cover"></span>';
  return '<span class="da-pic2"><img src="/img/art/sarcastic/not-lazy.svg" alt=""></span>';
}
function identity({ kind, code, cats, back }) {
  return `<div class="na-card da-id">${pic(kind)}<div class="da-id-main">
      <p>${esc(t('rd.code'))} <bdi class="rd-id" dir="ltr">${esc(code)}</bdi></p>
      <p>${esc(t('rd.category'))}: ${cats.map((c) => `<span class="na-tag">${esc(c)}</span>`).join('')}</p>
      <button type="button" class="link-btn">${esc(t('da.d.change'))}</button>
    </div></div>`;
}
function footer({ role = 'mgmt', n = 0, waiting = false }) {
  if (waiting) return `<footer class="na-actions da-foot"><p class="da-dirty is-waiting" role="status">${esc(t('ap.waitingHere'))}</p><button type="button" class="btn btn-primary" disabled>${esc(t('da.d.send'))}</button></footer>`;
  const main = role === 'mgmt' ? t('da.d.save') : t('da.d.send');
  if (!n) return `<footer class="na-actions da-foot"><button type="button" class="btn btn-primary" disabled>${esc(main)}</button></footer>`;
  return `<footer class="na-actions da-foot"><p class="da-dirty" role="status">${esc(plural('da.chg', n))}</p><button type="button" class="btn btn-primary">${esc(main)}</button><button type="button" class="btn">${esc(t('da.d.discard'))}</button></footer>`;
}
function panel({ title, pill, note = '', body, foot, cls = '' }) {
  return `<div class="na-scrim na-panel-scrim"></div>
<aside class="na-panel da-panel ${cls}" role="dialog" aria-modal="true" aria-labelledby="da-h">
  <div class="na-panel-head"><h2 id="da-h" dir="auto">${esc(title)}</h2><button type="button" class="btn btn-sm na-x" aria-label="${esc(t('sh.close'))}" title="${esc(t('sh.close'))}">${ICON.x}</button><div class="da-head-pill">${pill}</div></div>
  <div class="na-panel-body">${note}${body}</div>
  ${foot}
</aside>`;
}
const PILL_LIVE = () => `<span class="na-tag green">${esc(t('rd.st.live'))}</span>`;
const PILL_NONE = () => `<span class="na-tag red">${esc(t('rd.st.none'))}</span>`;
const waitNote = (n = 1) => `<p class="na-note warn rd-mine" role="status">${ICON.clock}<span>${esc(plural('rd.waitTeam', n))}</span><button type="button" class="btn btn-sm">${esc(t('rd.myRequests'))}</button></p>`;

// ---------- sheets and questions ----------
function sheet({ title, body, foot = '', full = false, id = 'sh' }) {
  return `<dialog class="da-sheet${full ? ' is-full' : ''}" id="${id}" aria-labelledby="${id}-t" data-open>
  <div class="grab" aria-hidden="true"></div>
  <div class="da-sheet-head"><h3 id="${id}-t">${esc(title)}</h3><button type="button" class="btn btn-sm na-x" aria-label="${esc(t('sh.close'))}" title="${esc(t('sh.close'))}">${ICON.x}</button></div>
  <div class="da-sheet-body">${body}</div>
  ${foot ? `<div class="da-sheet-foot">${foot}</div>` : ''}
</dialog>`;
}
function ask({ title, body, yes, no }) {
  return `<dialog class="ask-form" id="ask" aria-labelledby="ask-t" data-open><form method="dialog"><h3 id="ask-t">${esc(title)}</h3>${body}<div class="ask-form-btns"><button type="button" class="btn btn-primary">${esc(yes)}</button><button type="button" class="btn" autofocus>${esc(no)}</button></div></form></dialog>`;
}

// ---------- the page shell ----------
const CSS = ['/fonts/fonts.css', '/css/styles.css', '/css/review.css', '/css/admin-products.css', '/css/admin-photo-product.css', '/css/admin-library.css', '/css/admin-uploads.css', '/css/admin-preview.css', '/css/admin-rights.css', '/css/admin-roles.css', '/css/admin-order-filters.css', '/css/admin-shell.css', '/css/admin-orders.css', '/css/admin-problems.css', '/css/admin-house-jobs.css', '/css/admin-approvals.css', '/mock/da.css'];
function page({ title, mode = 'full', body, wide = false, scroll = '', foot = 118, behind = '' }) {
  return `<!doctype html>
<html lang="ar" dir="rtl" class="${mode === 'full' ? 'da-full' : ''}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title>
${CSS.map((h) => `<link rel="stylesheet" href="${h}">`).join('\n')}
</head>
<body class="na da" data-title-key="admin.pageTitle" data-scroll="${esc(scroll)}">
<div class="da-page-behind">${behind}</div>
${body}
<script src="/mock/da-ui.js"></script>
</body></html>`;
}
function sideMenu() {
  const html = fs.readFileSync('/home/user/test/public/admin.html', 'utf8');
  const nav = /<nav class="na-nav"[^>]*>([\s\S]*?)<\/nav>/.exec(html)[1];
  let out = '';
  for (const m of nav.matchAll(/<div class="na-group[^"]*" data-group="([^"]+)"(?: data-i18n="([^"]+)")?[^>]*><\/div>|<button[^>]*data-tab="([^"]+)"[^>]*>(<svg[\s\S]*?<\/svg>)<span data-i18n="([^"]+)"/g)) {
    if (m[1]) out += m[2] ? `<div class="na-group">${esc(t(m[2]))}</div>` : '<div class="na-group na-gap" aria-hidden="true"></div>';
    else out += `<button type="button" class="na-link${m[3] === 'library' ? ' on' : ''}">${m[4]}<span>${esc(t(m[5]))}</span></button>`;
  }
  return `<aside class="na-side" id="na-side"><div class="na-brand"><a class="na-brand-site" href="#"><img class="na-brand-logo" src="/img/logo-ar-header.svg" alt="" width="55" height="36"></a><a class="na-brand-home" href="#"><span>${esc(t('sh.dashboard'))}</span></a></div><nav class="na-nav">${out}</nav>
  <div class="na-me"><span class="na-avatar" aria-hidden="true">إ</span><span><b>${esc(t('sh.role.owner'))}</b></span></div></aside>`;
}
module.exports = { t, num, plural, esc, nm, sep, ICON, tag, why, productRow, group, SEARCH, SWITCH, identity, footer, panel, PILL_LIVE, PILL_NONE, waitNote, sheet, ask, page, sideMenu, USED, D, W, pic };
