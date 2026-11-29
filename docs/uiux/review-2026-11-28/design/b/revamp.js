/* =====================================================================================================
   Direction B · «علامات القص» (Crop marks): what the mock-up rearranges, adds and relabels.
   Runs once the page's HTML is parsed, on every page. Everything is safe to run twice, waits for what the
   page draws later (one observer, one "sync" pass), and does nothing on pages it does not know.
   ===================================================================================================== */
if (window.__bRevamp) return;
window.__bRevamp = true;

const D = document;
const H = D.documentElement;
const path = location.pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/';
const params = new URLSearchParams(location.search);
const titleKey = (D.body && D.body.dataset.titleKey) || '';

// The editor keeps its layout: colours only (revamp.css, html.b-ed). The dashboard and print pages are not touched.
if (path === '/editor' || D.body.classList.contains('editor-page')) { H.classList.add('b-ed'); return; }
const SHOP = ['/', '/index', '/product', '/designs', '/design', '/cart', '/order', '/account', '/photos', '/book', '/guarantee', '/privacy', '/rights'];
if (!SHOP.includes(path) && titleKey !== 'notFound.pageTitle') return;
H.classList.add('b');
// (Photo prints and the kids' book keep their own bottom bars: no section bar over them.)
if (path === '/photos' || path === '/book') H.classList.add('b-no-tabs');

// ---------- helpers ----------
const $ = (s, r) => (r || D).querySelector(s);
const $$ = (s, r) => [...(r || D).querySelectorAll(s)];
const P = () => window.POD || null;
const isAr = () => H.lang !== 'en';
const L = (a, e) => (isAr() ? a : e);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => (P() && P().num ? P().num(n) : String(n));
const money = (n) => (P() && P().money ? P().money(n) : `EGP ${n}`);
const T = (k, p) => (P() && P().t ? P().t(k, p) : k);
const TR = (v) => (P() && P().tr ? P().tr(v) : (v && (v.ar || v.en)) || '');
const guard = (fn) => (...a) => { try { return fn(...a); } catch (e) { console.error('revamp.js: ' + ((e && e.stack) || e)); return undefined; } };
const setText = (el, s) => { if (el && el.textContent !== s) el.textContent = s; };
const setHidden = (el, v) => { if (el && el.hidden !== v) el.hidden = v; };
const addClass = (el, c) => { if (el && !el.classList.contains(c)) el.classList.add(c); };
const toggleClass = (el, c, on) => { if (el && el.classList.contains(c) !== on) el.classList.toggle(c, on); };
const setHtml = (el, s) => { if (el && el.dataset.bSrc !== s) { el.dataset.bSrc = s; el.innerHTML = s; } };
const NO_EMOJI = /(?:✏|⚡|\u{1F69A}|\u{1F4B5}|✨|✅|\u{1F9FE}|\u{1F4CF}|\u{1F9F5}|\u{1F50D}|\u{1F512}|\u{1F6E1}|\u{1F4CB})️?\s?/gu;
const plain = (s) => String(s || '').replace(NO_EMOJI, '').trim();
/** Arabic counted nouns: 2 → dual, 3–10 → plural, 11+ → singular. */
const count = (n, one, two, few, many, en1, enN) => {
  if (!isAr()) return `${n} ${n === 1 ? en1 : enN}`;
  const m = n % 100;
  return n === 1 ? one : n === 2 ? two : m >= 3 && m <= 10 ? `${num(n)} ${few}` : `${num(n)} ${many}`;
};
const productsWord = (n) => count(n, 'منتج واحد', 'منتجين', 'منتجات', 'منتج', 'product', 'products');
const designsWord = (n) => count(n, 'تصميم واحد', 'تصميمين', 'تصميمات', 'تصميم', 'design', 'designs');

// ---------- line icons (one set, 2 px stroke, round ends: the shop's own style) ----------
const IC = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
  home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
  grid: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  art: '<rect x="3.5" y="4.5" width="17" height="15" rx="1.5"/><path d="m3.5 16 4.5-4.5 4 4 3-3 5.5 5.5"/><circle cx="15.5" cy="9" r="1.3"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="m8.8 12.2 2.2 2.2 4.3-4.4"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>',
  ruler: '<path d="M2.5 16.5 16.5 2.5l5 5-14 14z"/><path d="m6.5 12.5 2 2M9.5 9.5l2 2M12.5 6.5l2 2"/>',
  thread: '<path d="M7 6h10v12H7zM5 6h14M5 18h14M9.5 10h5M9.5 14h5"/>',
  sparkle: '<path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z"/><path d="m18.5 15 .9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>',
  zoom: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  printer: '<path d="M7 8V3h10v5"/><path d="M7 17H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-3"/><path d="M7 14h10v7H7z"/>',
  chev: '<path d="m15 6-6 6 6 6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
  swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  more: '<path d="M6 12h.01M12 12h.01M18 12h.01"/>',
};
const svg = (name, size) => `<svg class="b-ic" width="${size || 22}" height="${size || 22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[name] || ''}</svg>`;
const uri = (name, color, w) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color || 'black'}" stroke-width="${w || 2}" stroke-linecap="round" stroke-linejoin="round">${IC[name]}</svg>`)}")`;
(() => {
  const st = D.createElement('style');
  st.textContent = Object.keys(IC).map((k) => `html.b [data-b-ico="${k}"]{--i:${uri(k)}}`).join('\n')
    + `\nhtml.b{--i-shield:${uri('shield')};--i-check:${uri('check', 'black', 3)};--i-check-w:${uri('check', 'white', 3.4)}}`;
  D.head.append(st);
})();

// Emoji used as icons become line icons: the emoji is taken out of the text and its element gets data-b-ico.
const EMO = { '✏': 'pencil', '⚡': 'bolt', '\u{1F69A}': 'truck', '\u{1F4B5}': 'cash', '✨': 'sparkle', '✅': 'check', '\u{1F9FE}': 'receipt', '\u{1F4CF}': 'ruler', '\u{1F9F5}': 'thread', '\u{1F50D}': 'zoom', '\u{1F512}': 'lock', '\u{1F6E1}': 'shield', '\u{1F4CB}': 'list' };
const EMO_ONE = new RegExp(NO_EMOJI.source, 'u');
function emoji() {
  const w = D.createTreeWalker(D.body, NodeFilter.SHOW_TEXT);
  const hits = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) if (EMO_ONE.test(n.nodeValue)) hits.push(n);
  for (const n of hits) {
    const p = n.parentElement;
    if (!p || p.closest('script,style,textarea,[contenteditable]')) continue;
    const m = EMO_ONE.exec(n.nodeValue);
    const key = [...m[0]][0];
    n.nodeValue = n.nodeValue.replace(NO_EMOJI, '');
    if (!p.dataset.bIco) p.dataset.bIco = EMO[key] || 'check';
  }
}

// ---------- the shop's lists (the same ones the pages load) ----------
let catalogP = null;
const catalog = () => catalogP || (catalogP = (P() && P().loadCatalog ? P().loadCatalog() : fetch('/api/products').then((r) => r.json())).catch(() => { catalogP = null; return null; }));
let libP = null;
const library = () => libP || (libP = fetch('/api/library').then((r) => (r.ok ? r.json() : null)).catch(() => null));
let lifeP = null;
const lifePics = () => lifeP || (lifeP = fetch('/img/lifestyle/index.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
const sized = (file, w) => (/^\/img\/(lifestyle|designed)\//.test(file || '') ? `/img-w/${w}/${file.slice(5)}` : file);
const fromPrice = (p) => (P() && P().fromPrice ? P().fromPrice(p) : p.basePrice);
/** The sections in the order a newcomer looks for them: what everybody knows first, then by size. */
const CAT_ORDER = ['apparel', 'home', 'occasions', 'business', 'laser', 'accessories', 'school', 'textiles', 'stationery', 'kids', 'photos'];
const CAT_FACE = { apparel: ['hoodie', 'tshirt'], home: ['cushion', 'mug'], occasions: ['invitations', 'greetingcard'], business: ['flyers', 'bizcards'], laser: ['calligraphy', 'nameart', 'engrplaque'], accessories: ['tote'], school: ['stickersheet'], textiles: ['bedsheet', 'curtains'], stationery: ['notebook'], kids: ['storybook'], photos: ['photobook', 'photoprints'] };
async function sections() {
  const [cat, life] = await Promise.all([catalog(), lifePics()]);
  if (!cat || !cat.products) return null;
  const list = cat.categories.map((c) => {
    const items = cat.products.filter((p) => p.category === c.id);
    if (!items.length) return null;
    const assetOf = (p) => (P() && P().assetId ? P().assetId(p) : p.id);
    const withPic = [...(CAT_FACE[c.id] || []).map((id) => items.find((p) => p.id === id)).filter(Boolean), ...items].find((p) => life[assetOf(p)] && life[assetOf(p)].file);
    const pic = withPic ? sized(life[assetOf(withPic)].file, 320) : (P() && P().productPicture ? P().productPicture(items[0]) : '');
    return { id: c.id, name: c.name, n: items.length, from: Math.min(...items.map(fromPrice)), pic, href: `/?cat=${encodeURIComponent(c.id)}#products` };
  }).filter(Boolean);
  list.sort((a, b) => (CAT_ORDER.indexOf(a.id) + 1 || 99) - (CAT_ORDER.indexOf(b.id) + 1 || 99));
  return { list, total: cat.products.length, cat };
}

// ---------- the shell: header, bottom bar, the "all sections" sheet ----------
function shell() {
  const sb = $('.site-header [data-site-search]');
  if (sb) { const want = L('دوّر على منتج…', 'Search'); if (sb.dataset.bLabel !== want) sb.dataset.bLabel = want; }
  const cart = $('.site-header .cart-link');
  if (cart && !$('.b-ic', cart)) cart.insertAdjacentHTML('afterbegin', svg('bag', 24));
  if (!$('.b-tabs')) {
    const nav = D.createElement('nav');
    nav.className = 'b-tabs';
    const tab = (key, href, icon) => `<${href ? `a href="${href}"` : 'button type="button" aria-haspopup="dialog"'} class="b-tab" data-b-tab="${key}"><span class="b-tab-ic">${svg(icon, 24)}</span><span data-b-t="${key}"></span></${href ? 'a' : 'button'}>`;
    nav.innerHTML = tab('home', '/', 'home') + tab('cats', '', 'grid') + tab('designs', '/designs', 'art') + tab('account', '/account', 'user');
    D.body.append(nav);
    const here = path === '/' || path === '/index' ? 'home' : path === '/designs' || path === '/design' ? 'designs' : path === '/account' ? 'account' : '';
    const cur = here && $(`[data-b-tab="${here}"]`, nav);
    if (cur) cur.setAttribute('aria-current', 'page');
    $('[data-b-tab="cats"]', nav).addEventListener('click', guard(() => openSections()));
  }
  const TABS = { home: ['الرئيسية', 'Home'], cats: ['الأقسام', 'Categories'], designs: ['تصميمات جاهزة', 'Ready designs'], account: ['حسابي', 'Account'] };
  $$('.b-tabs [data-b-t]').forEach((s) => setText(s, L(...TABS[s.dataset.bT])));
  const nav = $('.b-tabs');
  if (nav) nav.setAttribute('aria-label', L('أقسام الموقع', 'Site sections'));
  // Computers: the sections as a strip under the bar.
  const header = $('.site-header');
  if (header && !$('.b-catbar') && !header.dataset.bCat) {
    header.dataset.bCat = '1';
    sections().then(guard((s) => {
      if (!s) return;
      const bar = D.createElement('nav');
      bar.className = 'b-catbar';
      bar.innerHTML = '<div class="container b-catbar-in"></div>';
      const search = $('.site-search', header);
      if (search) search.before(bar); else header.append(bar);
      paintCatbar();
    }));
  }
  paintCatbar();
  searchMore();
}
let sectionsData = null;
function paintCatbar() {
  const box = $('.b-catbar-in');
  if (!box) return;
  if (!sectionsData) { sections().then((s) => { sectionsData = s; if (s) paintCatbar(); }); return; }
  setHtml(box, `<span class="b-catbar-lead">${esc(L('الأقسام', 'Shop by category'))}</span>` + sectionsData.list.map((c) => `<a href="${esc(c.href)}">${esc(TR(c.name))} <small>${esc(num(c.n))}</small></a>`).join(''));
}
function sheet(id, title, body) {
  let el = $('#' + id);
  if (!el) {
    el = D.createElement('div');
    el.id = id;
    el.className = 'b-sheet';
    el.innerHTML = `<button type="button" class="b-sheet-back" tabindex="-1" aria-hidden="true"></button><div class="b-sheet-box" role="dialog" aria-modal="true" aria-labelledby="${id}-h"><div class="b-sheet-head"><h2 id="${id}-h"></h2><button type="button" class="b-sheet-close">${svg('close', 24)}</button></div><div class="b-sheet-body"></div></div>`;
    D.body.append(el);
    const close = () => { el.classList.remove('is-open'); if (el._from) el._from.focus(); };
    el._close = close;
    $('.b-sheet-back', el).addEventListener('click', close);
    $('.b-sheet-close', el).addEventListener('click', close);
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }
  $('h2', el).textContent = title;
  $('.b-sheet-close', el).setAttribute('aria-label', L('اقفل', 'Close'));
  $('.b-sheet-body', el).innerHTML = body;
  el._from = D.activeElement;
  el.classList.add('is-open');
  $('.b-sheet-close', el).focus();
  return el;
}
async function openSections() {
  const s = sectionsData || (sectionsData = await sections());
  if (!s) { location.href = '/#products'; return; }
  const lib = await Promise.race([library(), new Promise((r) => setTimeout(() => r(null), 600))]);
  const row = (href, pic, name, small) => `<li><a href="${esc(href)}">${pic ? `<img alt="" loading="lazy" src="${esc(pic)}">` : ''}<strong>${esc(name)}</strong><small>${esc(small)}</small><span class="b-chev">${svg('chev', 20)}</span></a></li>`;
  sheet('b-sections', L('كل الأقسام', 'All categories'), `<ul class="b-sheet-list">${
    s.list.map((c) => row(c.href, c.pic, TR(c.name), productsWord(c.n))).join('')
  }${row('/#products', '', L('كل المنتجات', 'All products'), productsWord(s.total))}${row('/designs', '', L('تصميمات جاهزة', 'Ready designs'), lib && lib.designs ? designsWord(lib.designs.length) : '')}</ul>`);
}
// The header search knows products only (D1): until one search covers both, its list ends with a way into the designs.
function searchMore() {
  const box = $('#site-search');
  if (!box || box.hidden) return;
  const input = $('input[type=search]', box);
  const res = $('.site-search-results', box);
  if (!input || !res) return;
  const q = input.value.trim();
  let a = $('.b-search-more', res);
  if (!q) { if (a) a.remove(); return; }
  if (!a) { a = D.createElement('a'); a.className = 'b-search-more'; res.prepend(a); }
  const href = `/designs?q=${encodeURIComponent(q)}`;
  if (a.getAttribute('href') !== href) a.setAttribute('href', href);
  setHtml(a, `<span>${esc(L('دوّر على «', 'Search ready designs for “'))}<bdi>${esc(q)}</bdi>${esc(L('» في التصميمات الجاهزة', '”'))}</span><span class="b-chev">${svg('chev', 20)}</span>`);
}
D.addEventListener('input', guard((e) => { if (e.target && e.target.closest && e.target.closest('#site-search')) setTimeout(guard(searchMore), 0); }));

// ---------- home ----------
const christmasSeason = () => {
  let m; let d;
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', month: 'numeric', day: 'numeric' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    m = Number(p.month); d = Number(p.day);
  } catch (e) { const n = new Date(); m = n.getMonth() + 1; d = n.getDate(); }
  return m >= 11 || (m === 1 && d <= 7);
};
const FIRST_ROW = ['tshirt', 'mug', 'hoodie', 'bizcards', 'cushion', 'stickersheet'];
function home() {
  const main = $('main.container');
  const hero = $('.hm-hero');
  if (!main || !hero) return;
  addClass(main, 'b-home');
  // A shorter lead (the same facts as today's line).
  const lead = $('.hm-lead');
  if (lead) setText(lead, L('تيشيرتات ومجات وكروت وهدايا بتصميمك. من قطعة واحدة.','T-shirts, mugs, cards and gifts with your own design. From one piece.'));
  // In season, the season's ready designs are one tap away (the designs page already puts Christmas first then).
  if (christmasSeason() && !main.dataset.bSeason) {
    main.dataset.bSeason = '1';
    library().then(guard((lib) => {
      const n = lib && lib.designs ? lib.designs.filter((x) => x.category === 'christmas').length : 0;
      if (!n) return;
      const a = D.createElement('a');
      a.className = 'b-season';
      a.href = '/designs?cat=christmas';
      a.dataset.n = String(n);
      main.prepend(a);
      paintSeason();
    }));
  }
  paintSeason();
  // The row of familiar products first: T-shirt, mug, hoodie, cards (D4), the new ones after.
  const first = $('.hm-section[data-place="row:fresh"]');
  if (first) {
    addClass(first, 'b-first');
    const row = $('.hm-row', first);
    const cards = row ? $$(':scope > .hm-card', row) : [];
    const rank = (c) => { const m = /[?&]id=([^&]+)/.exec(c.getAttribute('href') || ''); const i = m ? FIRST_ROW.indexOf(decodeURIComponent(m[1])) : -1; return i < 0 ? 99 : i; };
    const want = cards.map((c, i) => [rank(c), i, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
    if (want.some((c, i) => c !== cards[i])) { want.forEach((c) => row.append(c)); row.scrollLeft = 0; }
  }
  // The map of the shop.
  if (!$('.b-map') && !main.dataset.bMap) {
    main.dataset.bMap = '1';
    sections().then(guard((s) => {
      if (!s) return;
      sectionsData = s;
      const sec = D.createElement('section');
      sec.className = 'b-map';
      sec.setAttribute('aria-labelledby', 'b-map-h');
      main.append(sec);
      paintMap();
    }));
  }
  paintMap();
  // "How it works": three numbered words on phones, the full lines one tap away.
  const how = $('.hm-how');
  if (how && !$('.hm-how-head', how)) {
    const h2 = $('h2', how);
    const head = D.createElement('div');
    head.className = 'hm-how-head';
    h2.before(head);
    head.append(h2);
    const b = D.createElement('button');
    b.type = 'button';
    b.className = 'link-btn b-how-more';
    b.setAttribute('aria-expanded', 'false');
    head.append(b);
    b.addEventListener('click', () => { const on = how.classList.toggle('is-open'); b.setAttribute('aria-expanded', String(on)); paintHow(); });
  }
  paintHow();
}
function paintHow() {
  const b = $('.b-how-more');
  if (b) setText(b, $('.hm-how').classList.contains('is-open') ? L('اقفل', 'Close') : L('إزاي بالتفصيل', 'See how'));
}
function paintSeason() {
  const a = $('.b-season');
  if (!a) return;
  const n = Number(a.dataset.n);
  setHtml(a, `<span>${esc(L(`موسم الكريسماس: ${designsWord(n)} جاهز`, `Christmas season: ${n} ready designs`))}</span><small>${esc(L('شوفها ←', 'See them →'))}</small>`);
}
function paintMap() {
  const sec = $('.b-map');
  const s = sectionsData;
  if (!sec || !s) return;
  setHtml(sec, `<h2 id="b-map-h">${esc(L('تسوّق حسب القسم', 'Shop by category'))}</h2><p>${esc(L(`${productsWord(s.total)} في ${num(s.list.length)} قسم`, `${s.total} products in ${s.list.length} categories`))}</p><div class="b-map-grid">${
    s.list.map((c) => `<a class="b-map-tile" href="${esc(c.href)}"><span class="b-map-pic">${c.pic ? `<img alt="" loading="lazy" decoding="async" src="${esc(c.pic)}">` : ''}<span class="b-map-n">${esc(num(c.n))}</span></span><strong>${esc(TR(c.name))}</strong><small>${esc(L(`من ${money(c.from)}`, `From ${money(c.from)}`))}</small></a>`).join('')
  }<a class="b-map-tile b-map-all" href="/#products"><span class="b-map-pic"><b>${esc(num(s.total))}</b></span><strong>${esc(L('كل المنتجات', 'All products'))}</strong><small>${esc(L('في قايمة واحدة', 'in one list'))}</small></a></div>`);
}

// ---------- what it costs to get it, how to pay, the guarantee (product page and one design) ----------
function assureHtml(cat, withGuarantee) {
  const pr = cat.pricing || {};
  const dl = cat.delivery || {};
  const prepay = Boolean(P() && P().payment && P().payment.prepayOnly);
  const rows = [];
  if (pr.shipping != null) {
    const free = pr.freeShippingOver ? L(` · مجاني من ${money(pr.freeShippingOver)}`, ` · free from ${money(pr.freeShippingOver)}`) : '';
    const dd = (n) => (P() && P().plural ? P().plural('hm.days', n) : String(n));
    const days = dl.standardDays && dl.expressDays
      ? L(`عادي ${dd(dl.standardDays)} عمل · سريع ${dd(dl.expressDays)}`, `Standard ${dl.standardDays} business days · express ${dl.expressDays}`) + (dl.expressFee ? ` (+${money(dl.expressFee)})` : '') : '';
    rows.push(`<li>${svg('truck')}<span><strong>${esc(L(`الشحن ${money(pr.shipping)}`, `Shipping ${money(pr.shipping)}`) + free)}</strong><small>${esc(days)}</small></span></li>`);
  }
  if (prepay) {
    rows.push(`<li>${svg('card')}<span><strong>${esc(T('hm.trust2.payT'))}</strong><small>${esc(T('hm.trust2.payS'))}</small></span></li>`);
    if (withGuarantee) rows.push(`<li><a href="/guarantee">${svg('shield')}<span><strong>${esc(T('hm.trust2.guarT'))}</strong><small>${esc(T('hm.trust2.guarS'))}</small></span></a></li>`);
  }
  return rows.join('');
}

// ---------- product page ----------
let ppCount = null;
function product() {
  const pp = $('#pp');
  if (!pp || pp.hidden) return;
  const id = params.get('id');
  const info = $('.pp-info', pp);
  const price = $('.pp-price', pp);
  if (!info || !price) return;
  catalog().then(guard((cat) => {
    if (!cat) return;
    const p = cat.products.find((x) => x.id === id);
    let ul = $('.b-assure', info);
    if (!ul) { ul = D.createElement('ul'); ul.className = 'b-assure'; price.after(ul); }
    const side = p && p.sides && p.sides.length > 1 && cat.pricing && cat.pricing.extraSide
      ? `<li>${svg('printer')}<span><strong>${esc(L('السعر لوجه واحد', 'The price is for one printed side'))}</strong><small>${esc(L(`الوجه التاني +${money(cat.pricing.extraSide)}`, `A second side is +${money(cat.pricing.extraSide)}`))}</small></span></li>` : '';
    setHtml(ul, assureHtml(cat, true) + side);
    // What a size adds, next to the size (D5).
    if (p) $$('#pp-sizes .pp-size').forEach((el, i) => {
      const s = p.sizes[i];
      if (s && s.surcharge > 0 && !$('.b-extra', el)) el.insertAdjacentHTML('beforeend', ` <span class="b-extra">+${esc(money(s.surcharge))}</span>`);
    });
  }));
  seasonFirst($('#pp-cats'));
  // The two ways to start, at the bottom of the screen all the way down the page (D3).
  const choices = $('#pp-choices');
  const ready = $('#pp-ready');
  const scratch = $('#pp-scratch');
  let bar = $('.b-actbar');
  const on = Boolean(choices && !choices.hidden && scratch && scratch.getAttribute('href'));
  if (on && !bar) {
    bar = D.createElement('div');
    bar.className = 'b-actbar';
    bar.innerHTML = '<a class="btn btn-primary" data-b="own"></a><a class="btn" data-b="ready" href="#pp-ready"></a>';
    D.body.append(bar);
  }
  setHidden(bar, !on);
  H.classList.toggle('b-has-bar', on);
  if (!on) return;
  const own = $('[data-b="own"]', bar);
  if (own.getAttribute('href') !== scratch.getAttribute('href')) own.setAttribute('href', scratch.getAttribute('href'));
  const title = ($('#pp-scratch-title') || {}).textContent || '';
  setText(own, title && title === T('pp.continue') ? title : L('صمّم بنفسك', 'Design it yourself'));
  // (The first card says the same thing in the same words.)
  const st = $('#pp-scratch-title');
  if (st && st.textContent === T('pp.scratch')) st.textContent = L('صمّم بنفسك', 'Design it yourself');
  const rb = $('[data-b="ready"]', bar);
  const hasReady = Boolean(ready && !ready.hidden);
  setHidden(rb, !hasReady);
  if (hasReady) {
    if (ppCount == null && $('#pp-cats .chip.active[data-cat="all"]')) {
      const shown = $$('#pp-grid .pp-design').length;
      const more = (($('#pp-more button') || {}).textContent || '').replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).match(/\d+/);
      if (shown) ppCount = shown + (more ? Number(more[0]) : 0);
    }
    setHtml(rb, `${esc(L('تصميمات جاهزة', 'Ready designs'))}${ppCount ? ` <small>(${esc(num(ppCount))})</small>` : ''}`);
    // After the list: the way to every theme on every product (D10).
    if (!$('.b-more-themes', ready)) {
      const a = D.createElement('a');
      a.className = 'b-more-themes';
      a.href = `/designs?product=${encodeURIComponent(id || '')}`;
      ready.append(a);
    }
    setText($('.b-more-themes', ready), L('دوّر في كل التصميمات الجاهزة ←', 'Search all ready designs →'));
  }
}

// ---------- ready designs ----------
const PICKS = ['tshirt', 'mug', 'hoodie', 'greetingcard', 'tote', 'cushion'];
const SHORT = { tshirt: ['تيشيرت', 'T-shirt'], mug: ['مج', 'Mug'], hoodie: ['هودي', 'Hoodie'], greetingcard: ['كارت', 'Card'], tote: ['شنطة', 'Tote bag'], cushion: ['خدادية', 'Cushion'] };
function designsPage() {
  const sel = $('#design-product');
  const cats = $('#design-cats');
  if (!sel || !cats || sel.options.length < 2) return;
  const label = sel.closest('.design-product') || $('.design-product');
  // "Show designs on": six picture chips for what most people print on, and the full list one tap away (D8).
  if (label && !$('.b-prods') && !label.dataset.bBusy) {
    label.dataset.bBusy = '1';
    catalog().then(guard((cat) => {
      if (!cat) return;
      const has = (pid) => [...sel.options].some((o) => o.value === pid);
      const row = D.createElement('div');
      row.className = 'b-prods b-row';
      row.setAttribute('role', 'group');
      const pic = (pid) => { const p = cat.products.find((x) => x.id === pid); return p && P().productPicture ? P().productPicture(p) : ''; };
      row.innerHTML = `<button type="button" class="b-prod" data-b-prod="">${svg('grid', 24)}<span data-b-all></span></button>`
        + PICKS.filter(has).map((pid) => `<button type="button" class="b-prod" data-b-prod="${pid}"><img alt="" src="${esc(pic(pid))}"><span data-b-short="${pid}"></span></button>`).join('')
        + `<span class="b-prod b-prod-more">${svg('more', 24)}<span data-b-other></span></span>`;
      label.after(row);
      label.classList.add('b-on');
      $('.b-prod-more', row).append(sel);
      row.addEventListener('click', guard((e) => {
        const b = e.target.closest('button[data-b-prod]');
        if (!b) return;
        sel.value = b.dataset.bProd;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        paintProds();
      }));
      sel.addEventListener('change', guard(paintProds));
      paintProds();
    }));
  }
  paintProds();
  // Themes: one row; in season the season's theme leads; every theme one tap away as a grid.
  if (!$('.b-themes-head')) {
    const head = D.createElement('div');
    head.className = 'b-themes-head';
    head.innerHTML = '<span></span><button type="button" class="link-btn b-themes-all" aria-haspopup="dialog"></button>';
    cats.before(head);
    $('button', head).addEventListener('click', guard(openThemes));
  }
  setText($('.b-themes-head span'), L('الموضوع', 'Theme'));
  setText($('.b-themes-all'), L(`كل المواضيع (${num($$('.chip', cats).length - 1)})`, `All themes (${$$('.chip', cats).length - 1})`));
  seasonFirst(cats);
}
/** In season the season's theme leads the row (the designs page already puts its designs first then). */
function seasonFirst(cats) {
  if (!cats || !christmasSeason()) return;
  const all = $('[data-cat="all"]', cats);
  const x = $('[data-cat="christmas"]', cats);
  if (!all || !x || all.nextElementSibling === x) return;
  all.after(x);
  // (The row was scrolled to where the chosen chip used to be: back to where it is now.)
  const on = $('.chip.active', cats);
  if (!on || cats.scrollWidth <= cats.clientWidth) return;
  const r = cats.getBoundingClientRect();
  const c = on.getBoundingClientRect();
  if (c.left < r.left + 40 || c.right > r.right - 40) cats.scrollLeft += c.left + c.width / 2 - (r.left + r.width / 2);
}
function paintProds() {
  const sel = $('#design-product');
  const row = $('.b-prods');
  if (!sel || !row) return;
  const v = sel.value;
  setText($('[data-b-all]', row), L('الكل', 'All'));
  $$('[data-b-short]', row).forEach((s) => setText(s, L(...SHORT[s.dataset.bShort])));
  let known = v === '';
  $$('button[data-b-prod]', row).forEach((b) => { const on = b.dataset.bProd === v; if (on) known = true; b.setAttribute('aria-pressed', String(on)); });
  const more = $('.b-prod-more', row);
  more.setAttribute('aria-pressed', String(!known));
  const opt = sel.options[sel.selectedIndex];
  setText($('[data-b-other]', more), known || !opt ? L('منتج تاني', 'Another') : opt.textContent);
  sel.setAttribute('aria-label', L('اعرض التصميمات على منتج تاني', 'Show designs on another product'));
  const lab = $('.design-product > span');
  if (lab) setText(lab, L('على إيه؟', 'On what?'));
}
async function openThemes() {
  const cats = $('#design-cats');
  const lib = await library();
  const sel = $('#design-product');
  const n = {};
  if (lib && lib.designs && sel && !sel.value) for (const d of lib.designs) n[d.category] = (n[d.category] || 0) + 1;
  const chips = $$('.chip[data-cat]', cats);
  const el = sheet('b-themes', L('كل المواضيع', 'All themes'), `<div class="b-sheet-grid">${
    chips.map((c) => `<button type="button" data-b-cat="${esc(c.dataset.cat)}" aria-pressed="${c.classList.contains('active')}"><span>${esc(c.textContent)}</span>${n[c.dataset.cat] ? `<small>${esc(num(n[c.dataset.cat]))}</small>` : ''}</button>`).join('')
  }</div>`);
  if (!el._wired) {
    el._wired = true;
    el.addEventListener('click', guard((e) => {
      const b = e.target.closest('[data-b-cat]');
      if (!b) return;
      const chip = $(`#design-cats .chip[data-cat="${b.dataset.bCat}"]`);
      el._close();
      if (chip) chip.click();
    }));
  }
}

// ---------- one ready design ----------
function designPage() {
  const dp = $('#dp');
  if (!dp || dp.hidden) return;
  const add = $('#dp-add');
  const panel = $('.dp-panel', dp);
  if (!add || !panel) return;
  H.classList.add('b-buy');
  H.classList.toggle('b-has-bar', !add.hidden);
  // The price and the button stay at the bottom of the screen (D9). The button itself is the page's own (#dp-add).
  let bar = $('.b-buybar');
  if (!bar) {
    bar = D.createElement('div');
    bar.className = 'b-buybar';
    bar.innerHTML = '<div class="b-buy-price"><strong></strong><small></small></div>';
    D.body.append(bar);
  }
  setText($('strong', bar), ($('#dp-price') || {}).textContent || '');
  setText($('small', bar), ($('.dp-price .small') || {}).textContent || '');
  if (isAr() && add.textContent === T('design.add')) add.textContent = 'ضيف للسلة';
  // Came from a product or a filtered list: the product is already chosen, so its strip folds to one line (D9).
  const strip = $('#dp-products');
  const field = strip && strip.closest('.field');
  if (field && params.get('product') && !field.dataset.bFold) {
    field.dataset.bFold = '1';
    field.classList.add('b-folded');
    const fold = D.createElement('div');
    fold.className = 'b-fold';
    fold.innerHTML = '<img alt=""><span><small></small><strong></strong></span><button type="button" class="link-btn"></button>';
    field.before(fold);
    $('button', fold).addEventListener('click', () => { field.classList.remove('b-folded'); fold.remove(); const a = $('.dp-product.active', strip); if (a) a.focus(); });
  }
  const fold = $('.b-fold');
  const active = strip && $('.dp-product.active', strip);
  if (fold && active) {
    const img = $('img', active);
    if (img && img.getAttribute('src') && $('img', fold).getAttribute('src') !== img.getAttribute('src')) $('img', fold).setAttribute('src', img.getAttribute('src'));
    setText($('small', fold), L('مطبوع على', 'Printed on'));
    setText($('strong', fold), active.title || active.textContent.trim());
    setText($('button', fold), L('غيّر المنتج', 'Change'));
  }
  // Shipping and how to pay, under the guarantee line (D5).
  const guar = $('.guar-line', panel);
  if (!$('.b-assure', panel) && !panel.dataset.bAssure) {
    panel.dataset.bAssure = '1';
    catalog().then(guard((cat) => {
      if (!cat) return;
      const ul = D.createElement('ul');
      ul.className = 'b-assure';
      ul.style.marginTop = '12px';
      (guar || $('#dp-edit')).after(ul);
      setHtml(ul, assureHtml(cat, false));
    }));
  } else if ($('.b-assure', panel)) catalog().then(guard((cat) => { if (cat) setHtml($('.b-assure', panel), assureHtml(cat, false)); }));
}

// ---------- cart and checkout ----------
let payState = { form: false, button: false };
function cartPage() {
  const layout = $('#cart-layout');
  const form = $('#checkout');
  if (!layout || !form) return;
  const has = !layout.hidden;
  H.classList.toggle('b-pay', has);
  H.classList.toggle('b-has-bar', has);
  // Empty cart: two ways on (both exist today as links elsewhere).
  const empty = $('#empty');
  if (empty && !$('.b-empty-actions', empty)) {
    const first = $('a.btn', empty);
    if (first) {
      const box = D.createElement('div');
      box.className = 'b-empty-actions';
      first.before(box);
      box.append(first);
      box.insertAdjacentHTML('beforeend', '<a class="btn" href="/designs" data-b-empty></a>');
    }
  }
  setText($('[data-b-empty]'), L('تصميمات جاهزة', 'Ready designs'));
  let bar = $('.b-paybar');
  setHidden(bar, !has || payState.button);
  if (!has) return;
  const box = $('.pay-box', form);
  const total = (($('#total') || {}).textContent || '').trim();
  // Payment: the three ways the pages already state, as a choice (the choice is not sent anywhere yet: see README).
  if (box && !$('.b-pms', box)) {
    const pm = (v, icon, checked) => `<label class="b-pm"><input type="radio" name="b-pay" value="${v}"${checked ? ' checked' : ''}>${svg(icon, 24)}<span data-b-pm="${v}"></span></label>`;
    box.insertAdjacentHTML('beforeend', `<div class="b-pms" role="radiogroup">${pm('card', 'card', true)}${pm('vodafone', 'phone')}${pm('instapay', 'swap')}</div><span class="b-paynow"><span></span><b></b></span>`);
  }
  if (box) {
    const PM = { card: ['كارت', 'Card'], vodafone: ['فودافون كاش', 'Vodafone Cash'], instapay: ['إنستاباي', 'InstaPay'] };
    $$('[data-b-pm]', box).forEach((s) => setText(s, L(...PM[s.dataset.bPm])));
    $('.b-pms', box).setAttribute('aria-label', L('طريقة الدفع', 'Way to pay'));
    setText($('.b-paynow span', box), L('هتدفع دلوقتي', 'You pay now'));
    setText($('.b-paynow b', box), total);
  }
  // Two parts: where it goes, then the sums, the payment and the button. The page's own elements, in their own order.
  if (!$('.b-sum', form)) {
    const del = D.createElement('div');
    del.className = 'b-del';
    const sum = D.createElement('div');
    sum.className = 'b-sum';
    const kids = [...form.children];
    form.append(del, sum);
    kids.forEach((k) => (k.matches('h2, .acct-note, .field, .delivery-pick') ? del : sum).append(k));
  }
  // "950 more for free shipping" belongs with the items, not between the total and the payment (B11).
  const free = $('#free-note');
  const items = $('#items');
  if (free && items && free.previousElementSibling !== items) { items.after(free); addClass(free, 'b-moved'); }
  // The four lines of help under the items fold behind their own question (B8).
  const help = $('#cart-note');
  if (help && !help.closest('details')) {
    const d = D.createElement('details');
    d.className = 'b-note';
    d.innerHTML = '<summary></summary>';
    help.before(d);
    d.append(help);
  }
  setText($('.b-note summary'), L('محتاج مقاسات أو ألوان تانية من نفس التصميم؟', 'Other sizes or colours of the same design?'));
  // "Delivery notes (optional)" waits behind one line until it is wanted.
  const notes = $('#notes');
  const nf = notes && notes.closest('.field');
  if (nf && !form.dataset.bNotes) {
    form.dataset.bNotes = '1';
    const b = D.createElement('button');
    b.type = 'button';
    b.className = 'link-btn b-notes-open';
    nf.before(b);
    b.addEventListener('click', () => { nf.classList.remove('b-notes-off'); b.remove(); notes.focus(); });
    if (!notes.value.trim()) nf.classList.add('b-notes-off'); else b.remove();
  }
  const nb = $('.b-notes-open', form);
  if (nb) { if (notes && notes.value.trim()) { nf.classList.remove('b-notes-off'); nb.remove(); } else setText(nb, L('+ ملاحظة للتوصيل (اختياري)', '+ Delivery note (optional)')); }
  // The button says what it does and how much (B1).
  const btn = $('#place-order');
  if (btn && total && !btn.disabled && btn.textContent.startsWith(T('checkout.place'))) btn.textContent = L(`ادفع ${total} وأكّد الطلب`, `Pay ${total} and place order`);
  // One bar for the whole page: the total with shipping and the next step; it leaves only while the real button is on screen (B5).
  if (!bar) {
    bar = D.createElement('div');
    bar.className = 'b-paybar';
    bar.innerHTML = '<div class="b-pay-sum"><small></small><strong></strong></div><button type="button" class="btn btn-primary"></button>';
    D.body.append(bar);
    // (The page's own "Continue": the first empty field, then the tick, then the pay button itself.)
    $('button', bar).addEventListener('click', guard(() => { const go = $('#bar-go'); if (go) go.click(); }));
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(guard((es) => { payState.form = es.some((e) => e.isIntersecting); cartPage(); })).observe(form);
      if (btn) new IntersectionObserver(guard((es) => { payState.button = es.some((e) => e.isIntersecting); cartPage(); }), { rootMargin: '0px 0px -72px 0px' }).observe(btn);
    }
  }
  setHidden(bar, payState.button);
  const n = (($('#bar-count') || {}).textContent || '').trim();
  setText($('small', bar), L(`الإجمالي بالشحن ${n}`.trim(), 'Total with shipping'));
  setText($('strong', bar), total);
  setText($('button', bar), T('cart.barGo'));
}

// ---------- the order page: the first screen answers "did it go through, what now?" (B2) ----------
function orderPage() {
  const track = $('.track-card');
  if (!track) return;
  const content = track.parentElement;
  const placed = $('.placed', content);
  addClass(content, 'b-order');
  toggleClass(content, 'b-new', Boolean(placed));
  if (!placed) return;
  const rows = [];
  const pay = $('.summary .pay-box', content);
  if (pay) rows.push(`<li>${svg('card')}<span><strong>${esc(plain(($('strong', pay) || {}).textContent))}</strong><small>${esc(plain(($('span', pay) || {}).textContent))}</small></span></li>`);
  const hint = $('.track-hint', track);
  if (hint) { const lead = $('strong', hint); const txt = plain(hint.textContent.replace(lead ? lead.textContent : '', '')); rows.push(`<li>${svg('printer')}<span><strong>${esc(plain(lead ? lead.textContent : '').replace(/[:：]\s*$/, ''))}</strong><small>${esc(txt)}</small></span></li>`); }
  const dlv = $(':scope > .dlv-top', placed);
  if (dlv) rows.push(`<li>${svg('truck')}<span><strong>${esc(plain(dlv.textContent))}</strong></span></li>`);
  if ($('.guar-card', content)) rows.push(`<li class="b-st-guar">${svg('shield')}<span><strong>${esc(T('guar.badge'))} ${esc(T('guar.badgeText'))}</strong><a href="/guarantee">${esc(T('guar.more'))}</a></span></li>`);
  let ul = $('.b-status', placed);
  if (!ul) { ul = D.createElement('ul'); ul.className = 'b-status'; ($('.placed-sum', placed) || $('h2', placed)).after(ul); }
  setHtml(ul, rows.join(''));
  if (dlv) addClass(placed, 'b-done');
}

// ---------- one pass, run again whenever the page draws something ----------
const steps = [emoji, shell];
if (path === '/' || path === '/index') steps.push(home);
if (path === '/product') steps.push(product);
if (path === '/designs') steps.push(designsPage);
if (path === '/design') steps.push(designPage);
if (path === '/cart') steps.push(cartPage);
if (path === '/order') steps.push(orderPage);
let queued = false;
let mo = null;
const watch = () => mo.observe(D.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'href'] });
// (What the pass itself changes is not watched: only what the page, or something that arrived later, draws.)
const sync = () => { queued = false; mo.disconnect(); steps.forEach((fn) => guard(fn)()); mo.takeRecords(); watch(); };
const later = () => { if (!queued) { queued = true; setTimeout(sync, 30); } };
mo = new MutationObserver(later);
watch();
sync();
D.addEventListener('pod:langchange', later);
window.addEventListener('pageshow', later);
