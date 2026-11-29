/* Direction C, «هدية معمولة مخصوص» (Gift studio): the mock-up's script.
 * Runs on every shop page once its HTML is parsed. It only rearranges, relabels and adds; every real control stays.
 * One pass (`run`) is repeated whenever the page redraws itself; each step leaves the page alone when its work is
 * already done, so the pass settles. Nothing here runs in the editor or the admin pages. */
(function () {
  'use strict';
  var D = document, H = D.documentElement, B = D.body;
  if (!B || B.classList.contains('editor-page')) return;
  var KEY = (B.dataset.titleKey || '').split('.')[0];
  if (KEY === 'admin' || !D.querySelector('.site-header')) return;
  B.classList.add('rv', 'rv-p-' + (KEY || 'page'));

  // ---------- small helpers ----------
  var $ = function (s, r) { return (r || D).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  var AR = function () { return H.lang !== 'en'; };
  var L = function (en, ar) { return AR() ? ar : en; };
  var P = function () { return window.POD || null; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var N = function (n) { return P() ? P().num(n) : String(n); };
  var M = function (n) { return P() ? P().money(n) : String(n); };
  var T = function (k, p) { return P() ? P().t(k, p) : k; };
  var TR = function (v) { return P() ? P().tr(v) : (v && v.ar) || ''; };
  var phone = function () { return window.matchMedia('(max-width: 760px)').matches; };
  var params = new URLSearchParams(location.search);
  /** Set text only when it differs (so a pass that changes nothing triggers nothing). */
  function setText(el, s) { if (el && el.textContent !== s) el.textContent = s; }
  function setHtml(el, s, sig) { if (!el) return; var k = sig || s; if (el.getAttribute('data-rv-sig') === k) return; el.innerHTML = s; el.setAttribute('data-rv-sig', k); }
  function moveAfter(el, ref) { if (el && ref && ref.nextElementSibling !== el) ref.after(el); }
  function moveInto(el, box, first) { if (!el || !box) return; if (first) { if (box.firstElementChild !== el) box.prepend(el); } else if (el.parentNode !== box) box.appendChild(el); }
  function make(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  // ---------- line icons (one set, 24 px grid, 1.8 px round strokes) ----------
  var I = {
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
    bag: '<path d="M5.5 8.5h13l-1 11h-11z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>',
    pencil: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14.5 6.5l3 3"/>',
    spark: '<path d="M12 3.5l1.7 4.8 4.8 1.7-4.8 1.7L12 16.5l-1.7-4.8L5.5 10l4.8-1.7z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    needle: '<path d="M4.5 19.5L15.5 8.5"/><path d="M15.5 8.5c1.2-2.4 3-4 4.7-4.7-.7 1.7-2.3 3.5-4.7 4.7z"/><path d="M18.2 6.3c2.6 2.2 2.2 5.2-.3 6.6-2.4 1.4-3 3.6-1.4 5.6"/>',
    list: '<path d="M9 6.5h10M9 12h10M9 17.5h10"/><circle cx="5" cy="6.5" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="17.5" r="1"/>',
    ruler: '<rect x="3" y="8" width="18" height="8" rx="1.8"/><path d="M7 8v3M10.5 8v4M14 8v3M17.5 8v4"/>',
    bolt: '<path d="M13 3L5.5 13.5H11l-1 7.5 7.5-10.5H12z"/>',
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="M8.8 12.2l2.2 2.2 4.3-4.4"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2.2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>',
    wallet: '<rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M10.5 18.5h3"/>',
    transfer: '<path d="M4 9h14l-3.5-3.5M20 15H6l3.5 3.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    zoom: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M11 8.5v5M8.5 11h5"/>',
    cube: '<path d="M12 2.5l8.5 4.7v9.6L12 21.5l-8.5-4.7V7.2z"/><path d="M3.5 7.2L12 12l8.5-4.8M12 12v9.5"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    chev: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
    gift: '<rect x="4" y="10" width="16" height="10" rx="1.8"/><path d="M3 7h18v3H3zM12 7v13M12 7c-1-3-5-3.5-5-1s3 1 5 1zm0 0c1-3 5-3.5 5-1s-3 1-5 1z"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.8v.2"/>',
    trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
  };
  function ic(name, size, cls) {
    return '<svg class="rv-svg' + (cls ? ' ' + cls : '') + '" width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[name] + '</svg>';
  }
  /** A small arrow that points onwards in the page's direction (the drawing points left; flipped in English by CSS). */
  var fwd = function () { return ic('chev', 16, 'rv-fwd'); };

  // ---------- the shop's own lists (asked for once) ----------
  var CAT = null, LIB = null, catP = null, libP = null;
  function needCatalog() {
    if (CAT || catP || !P()) return;
    catP = P().loadCatalog().then(function (c) { CAT = c; schedule(); }).catch(function () { catP = null; });
  }
  function needLib() {
    if (LIB || libP) return;
    libP = fetch('/api/library').then(function (r) { return r.ok ? r.json() : null; }).then(function (l) { if (l) { LIB = l; schedule(); } }).catch(function () { libP = null; });
  }
  var lifePic = function (id, w) { return '/img-w/' + (w || 480) + '/lifestyle/' + id + '.webp'; };
  var sold = function (id) { return CAT && CAT.products.find(function (p) { return p.id === id; }); };
  /** Per theme: how many ready designs the shop shows, and the lowest price a card of that theme starts from
      (the same rule as the ready-designs page: a design counts when it fits a product the shop sells now). */
  var themeStats = null;
  function themes() {
    if (themeStats || !CAT || !LIB || !P()) return themeStats;
    var products = CAT.products.filter(function (p) { return !p.kind; });
    var out = {}; var total = 0;
    LIB.designs.forEach(function (d) {
      var own = products.find(function (p) { return p.id === d.product; });
      var on = own && P().designFor(d, own) ? own : products.find(function (p) { return P().designFor(d, p); });
      if (!on) return;
      total++;
      var s = out[d.category] || (out[d.category] = { n: 0, from: Infinity });
      s.n++; s.from = Math.min(s.from, P().fromPrice(on));
    });
    themeStats = { by: out, total: total };
    return themeStats;
  }
  var inSeason = function () { var d = new Date(); var m = d.getMonth() + 1; return m >= 11 || (m === 1 && d.getDate() <= 7); };
  function designsWord(n) { return AR() ? N(n) + (n % 100 >= 3 && n % 100 <= 10 ? ' تصميمات' : ' تصميم') : N(n) + (n === 1 ? ' design' : ' designs'); }
  function productsWord(n) { return AR() ? (n === 1 ? 'منتج واحد' : n === 2 ? 'منتجين' : N(n) + (n % 100 >= 3 && n % 100 <= 10 ? ' منتجات' : ' منتج')) : N(n) + (n === 1 ? ' product' : ' products'); }
  var fromWord = function (price) { return L('from ' + M(price), 'من ' + M(price)); };
  /** Between two facts on one line: a middle dot in English, the Arabic comma in Arabic (a dot beside ١٠٠ reads as a zero). */
  var SEP = function () { return AR() ? '، ' : ' · '; };

  // ---------- emoji used as icons become line icons ----------
  var EMO = { '✏': 'pencil', '✨': 'spark', '🧵': 'needle', '📋': 'list', '📏': 'ruler', '⚡': 'bolt', '🚚': 'truck', '🛡': 'shield', '🔒': 'lock', '🔍': 'zoom', '🧾': 'card', '💵': 'card', '✅': 'check' };
  var EMO_RE = /(✏|✨|🧵|📋|📏|⚡|🚚|🛡|🔒|🔍|🧾|💵|✅)️?\s?/;
  function deEmoji(root) {
    if (!root) return;
    var tw = D.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var hits = []; var n;
    while ((n = tw.nextNode())) {
      if (!EMO_RE.test(n.nodeValue)) continue;
      var p = n.parentNode;
      if (!p || /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(p.nodeName)) continue;
      hits.push(n);
    }
    hits.forEach(function (node) {
      var m = EMO_RE.exec(node.nodeValue);
      while (m) {
        var after = node.splitText(m.index);
        after.nodeValue = after.nodeValue.slice(m[0].length);
        var span = make('span', 'rv-ic', ic(EMO[m[1]], 18));
        span.setAttribute('aria-hidden', 'true');
        after.parentNode.insertBefore(span, after);
        // (a space between the icon and its word comes from CSS: margin-inline-end)
        node = after;
        m = EMO_RE.exec(node.nodeValue);
      }
    });
  }

  // ---------- header: a map of the shop ----------
  var CATS_ORDER = ['apparel', 'home', 'occasions', 'business', 'laser', 'accessories', 'school', 'textiles', 'stationery', 'kids', 'photos'];
  var CAT_PIC = { apparel: 'tshirt', home: 'mug', occasions: 'invitations', business: 'bizcards', laser: 'engrframe', accessories: 'tote', school: 'stickersheet', textiles: 'duvetcover', stationery: 'notebook', kids: 'storybook', photos: 'photoprints' };
  function catList() {
    if (!CAT) return [];
    return CAT.categories.map(function (c) {
      var list = CAT.products.filter(function (p) { return p.category === c.id; });
      if (!list.length) return null;
      var pic = list.find(function (p) { return p.id === CAT_PIC[c.id]; }) || list[0];
      return { id: c.id, name: TR(c.name), n: list.length, from: Math.min.apply(null, list.map(function (p) { return P().fromPrice(p); })), pic: P().assetId(pic), href: c.id === 'photos' ? '/photos' : '/?cat=' + c.id + '#products' };
    }).filter(Boolean).sort(function (a, b) { return (CATS_ORDER.indexOf(a.id) + 99) % 99 - (CATS_ORDER.indexOf(b.id) + 99) % 99; });
  }
  function header() {
    var hd = $('.site-header');
    var cart = $('.cart-link', hd);
    if (cart && !$('.rv-ic', cart)) {
      cart.insertAdjacentHTML('afterbegin', '<span class="rv-ic" aria-hidden="true">' + ic('bag', 24) + '</span>');
    }
    if (cart) { var lab = L('Cart', 'السلة'); if (cart.getAttribute('aria-label') !== lab) cart.setAttribute('aria-label', lab); }
    var chips = $('.nav-chips', hd);
    if (chips) {
      var all = $('[data-chip="products"]', chips);
      if (all) {
        all.classList.add('rv-allcats');
        all.removeAttribute('data-i18n');
        all.setAttribute('data-rv-cats', '');
        setHtml(all, ic('grid', 18) + '<span>' + L('Categories', 'الأقسام') + '</span>', 'cats-' + H.lang);
      }
      var biz = $('[data-chip="business"]', chips);
      if (!biz) { biz = make('a'); biz.href = '/?cat=business#products'; biz.setAttribute('data-chip', 'business'); chips.appendChild(biz); }
      setText(biz, L('For business', 'للأعمال'));
      var want = ['products', 'designs', 'tshirt', 'business', 'mug', 'photos', 'books'].map(function (k) { return $('[data-chip="' + k + '"]', chips); }).filter(Boolean);
      var have = $$('[data-chip]', chips);
      if (want.some(function (el, i) { return have[i] !== el; })) want.forEach(function (el) { chips.appendChild(el); });
      // (the chip of the page: "For business" on its list; "Categories" is a menu, never the page)
      var onBiz = location.pathname === '/' && params.get('cat') === 'business';
      if (biz.classList.contains('active') !== onBiz) biz.classList.toggle('active', onBiz);
      // a fade at the row's end edge while there is more to swipe to
      if (!chips.getAttribute('data-rv-fade')) {
        chips.setAttribute('data-rv-fade', '1');
        var fade = function () { chips.classList.toggle('rv-more', chips.scrollWidth - chips.clientWidth - Math.abs(chips.scrollLeft) > 4); };
        chips.addEventListener('scroll', fade, { passive: true });
        window.addEventListener('resize', fade);
        setTimeout(fade, 60); setTimeout(fade, 600);
        if (D.fonts && D.fonts.ready) D.fonts.ready.then(fade);
      }
    }
    // computers: "Products" in the top menu opens the same map
    var top = $('.inner > nav > a[href="/#products"]', hd);
    if (top && !top.hasAttribute('data-rv-cats')) top.setAttribute('data-rv-cats', '');
  }

  // ---------- sheets (categories; all themes) ----------
  function sheet() {
    var el = $('#rv-sheet');
    if (!el) {
      el = make('div', 'rv-sheet');
      el.id = 'rv-sheet'; el.hidden = true;
      el.innerHTML = '<div class="rv-sheet-back" data-rv-close></div><div class="rv-sheet-box" role="dialog" aria-modal="true" aria-labelledby="rv-sheet-h"><div class="rv-sheet-head"><h2 id="rv-sheet-h"></h2><button type="button" class="rv-x" data-rv-close>' + ic('x', 22) + '</button></div><div class="rv-sheet-body"></div></div>';
      B.appendChild(el);
    }
    return el;
  }
  function openSheet(kind) {
    var el = sheet();
    var head = $('h2', el), body = $('.rv-sheet-body', el);
    $('.rv-x', el).setAttribute('aria-label', L('Close', 'اقفل'));
    if (kind === 'cats') {
      needCatalog(); needLib();
      head.textContent = L('All categories', 'كل الأقسام');
      var st = themes();
      var tiles = catList().map(function (c) {
        return '<a class="rv-cat-row" href="' + esc(c.href) + '"><img alt="" loading="lazy" src="' + lifePic(c.pic, 320) + '"><span><strong>' + esc(c.name) + '</strong><small>' + esc(productsWord(c.n)) + SEP() + '<span class="rv-nw">' + esc(fromWord(c.from)) + '</span></small></span></a>';
      }).join('');
      body.innerHTML = '<div class="rv-sheet-top">'
        + '<a class="btn btn-primary" href="/#products">' + esc(L('All products', 'كل المنتجات')) + (CAT ? ' (' + N(CAT.products.length) + ')' : '') + '</a>'
        + '<a class="btn" href="/designs">' + esc(L('Ready designs', 'تصميمات جاهزة')) + (st ? ' (' + N(st.total) + ')' : '') + '</a></div>'
        + '<div class="rv-cat-grid">' + tiles + '</div>';
    } else if (kind === 'themes') {
      head.textContent = L('All themes', 'كل المواضيع');
      var chips = $$('#design-cats [data-cat]').filter(function (b) { return b.dataset.cat !== 'all'; });
      var st2 = themes();
      body.innerHTML = '<div class="rv-theme-grid">' + chips.map(function (b) {
        var n = st2 && st2.by[b.dataset.cat] ? st2.by[b.dataset.cat].n : 0;
        return '<button type="button" class="rv-theme' + (b.classList.contains('active') ? ' active' : '') + '" data-rv-theme="' + esc(b.dataset.cat) + '"><strong>' + esc(b.textContent) + '</strong>' + (n && !$('#design-product').value ? '<small>' + esc(designsWord(n)) + '</small>' : '') + '</button>';
      }).join('') + '</div>';
    }
    el.setAttribute('data-kind', kind);
    el.hidden = false;
    B.classList.add('rv-sheet-open');
    var x = $('.rv-x', el); if (x) x.focus({ preventScroll: true });
  }
  function closeSheet() { var el = $('#rv-sheet'); if (el) el.hidden = true; B.classList.remove('rv-sheet-open'); }
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

  // ---------- home ----------
  var OCCASIONS = [['christmas', { art: '/img/art/christmas/trees-plaid-bows.png' }], ['birthday', 'caketopper'], ['wedding', 'weddingsign'], ['baby', 'onesie'], ['love', 'couplemugs'], ['ramadan', 'ramadanlight'], ['eid', 'eidenvelopes'], ['family', 'keyholder']];
  var WHO = [
    ['mom', 'Mum', 'ماما', 'mum gift', 'هدية ماما'], ['dad', 'Dad', 'بابا', 'dad gift', 'هدية بابا'], ['valentine', 'Your love', 'حبيبك', 'valentine gift', 'هدية عيد الحب'],
    ['teacher', 'A teacher', 'مدرّسك', 'teacher gift', 'هدية مدرس'], ['baby', 'A new baby', 'بيبي جديد', 'baby gift', 'هدية مولود'], ['graduation', 'A graduate', 'خرّيج', 'graduation gift', 'هدية تخرج'],
  ];
  function home() {
    var hero = $('.hm-hero'); if (!hero) return;
    needCatalog(); needLib();
    var h1 = $('h1', hero);
    var title = L('A gift made <em>just for them</em>', 'هدية معمولة <em>مخصوص</em>');
    if (h1 && h1.innerHTML !== title) h1.innerHTML = title;
    setText($('.hm-lead', hero), L('Mugs, T-shirts, cards and gifts printed with their name, their photo and your words. From one piece.', 'مجات وتيشيرتات وكروت وهدايا بنطبعها باسمهم وصورتهم وكلامك، من قطعة واحدة.'));
    setText($('.hm-hero-cta a[href="#products"]', hero), L('All products', 'كل المنتجات'));
    setText($('.hm-hero-cta a[href="/designs"]', hero), L('Ready designs', 'تصميمات جاهزة'));

    var top = $('#rv-home-top');
    if (!top) { top = make('div', 'rv-home-top'); top.id = 'rv-home-top'; hero.after(top); }
    var st = themes();
    if (CAT && st) {
      var occ = OCCASIONS.slice();
      if (!inSeason()) occ.push(occ.shift());
      var tiles = occ.map(function (o) {
        var c = LIB.categories.find(function (x) { return x.id === o[0]; }); var s = st.by[o[0]];
        if (!c || !s) return '';
        var art = typeof o[1] === 'object';
        if (!art && !sold(o[1])) return '';
        return '<a class="rv-occ-tile" href="/designs?cat=' + o[0] + '"><span class="rv-arch' + (art ? ' is-art' : '') + '"><img alt="" ' + (art ? 'src="' + o[1].art + '"' : 'loading="lazy" src="' + lifePic(o[1]) + '"') + '></span><strong>' + esc(TR(c.name)) + '</strong><small>' + esc(designsWord(s.n)) + SEP() + '<span class="rv-nw">' + esc(fromWord(s.from)) + '</span></small></a>';
      }).join('');
      var nThemes = Object.keys(st.by).length;
      var allTile = '<a class="rv-occ-tile rv-occ-all" href="/designs"><span class="rv-arch">' + ic('grid', 28) + '</span><strong>' + esc(L('All themes', 'كل المواضيع')) + '</strong><small>' + esc(L(N(nThemes) + ' themes', N(nThemes) + ' موضوع')) + SEP() + '<span class="rv-nw">' + esc(designsWord(st.total)) + '</span>' + '</small></a>';
      var who = WHO.filter(function (w) { return CAT.products.some(function (p) { return (p.occasions || []).indexOf(w[0]) >= 0; }); }).map(function (w) {
        return '<a class="chip" href="/?q=' + encodeURIComponent(L(w[3], w[4])) + '#products">' + esc(L(w[1], w[2])) + '</a>';
      }).join('');
      var cats = catList().map(function (c) {
        return '<a class="rv-cat-tile" href="' + esc(c.href) + '"><span class="rv-cat-pic"><img alt="" loading="lazy" src="' + lifePic(c.pic) + '"><em>' + esc(productsWord(c.n)) + '</em></span><strong>' + esc(c.name) + '</strong><small>' + esc(fromWord(c.from)) + '</small></a>';
      }).join('');
      setHtml(top,
        '<section class="rv-occ" aria-labelledby="rv-occ-h"><div class="rv-head"><h2 id="rv-occ-h">' + esc(L('What’s the occasion?', 'المناسبة إيه؟')) + '</h2><a class="rv-link" href="/designs">' + esc(L('All themes', 'كل المواضيع')) + fwd() + '</a></div><div class="rv-scroller rv-occ-row">' + tiles + allTile + '</div></section>'
        + '<section class="rv-who" aria-labelledby="rv-who-h"><h2 id="rv-who-h">' + esc(L('Who is it for?', 'الهدية لمين؟')) + '</h2><div class="rv-scroller rv-chip-row">' + who + '</div></section>'
        + '<section class="rv-cats" id="rv-cats" aria-labelledby="rv-cats-h"><div class="rv-head"><h2 id="rv-cats-h">' + esc(L('Or pick a product', 'أو ابدأ بالمنتج')) + '</h2><a class="rv-link" href="#products">' + esc(L('All ' + N(CAT.products.length), 'الكل (' + N(CAT.products.length) + ')')) + fwd() + '</a></div><div class="rv-scroller rv-cat-rowx">' + cats + '</div></section>',
        'home-' + H.lang);
    }
    // familiar products first in the first row (T-shirt, mug… before the new ones)
    var row = $('#hm-rows [data-place="row:fresh"] .hm-row');
    if (row) {
      var lead = ['tshirt', 'mug', 'hoodie', 'bizcards', 'stickersheet', 'cushion'];
      var cards = $$('.hm-card', row);
      var rank = function (a) { var i = lead.indexOf(new URLSearchParams((a.getAttribute('href') || '').split('?')[1] || '').get('id')); return i < 0 ? 99 : i; };
      var sorted = cards.map(function (c, i) { return [rank(c), i, c]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }).map(function (x) { return x[2]; });
      if (sorted.some(function (c, i) { return c !== cards[i]; })) { sorted.forEach(function (c) { row.appendChild(c); }); row.scrollLeft = 0; }
    }
    // "How it works": the three steps in one short card; the sentences open on a tap
    var how = $('.hm-how');
    if (how && !$('.rv-how-more', how)) {
      var b = make('button', 'rv-how-more rv-link'); b.type = 'button'; b.setAttribute('data-rv-how', ''); b.setAttribute('aria-expanded', 'false');
      how.appendChild(b);
    }
    if (how) setText($('.rv-how-more', how), how.classList.contains('rv-open') ? L('Hide details', 'اقفل التفاصيل') : L('How exactly?', 'إزاي بالظبط؟'));
    // the categories above "All products": the same order as the map
    var catsRow = $('#cats');
    if (catsRow) {
      var chips = $$('[data-cat]', catsRow);
      var pos = function (b) { return b.dataset.cat === 'all' ? -1 : (CATS_ORDER.indexOf(b.dataset.cat) + 99) % 99; };
      var ordered = chips.slice().sort(function (a, b) { return pos(a) - pos(b); });
      if (ordered.some(function (c, i) { return c !== chips[i]; })) ordered.forEach(function (c) { catsRow.appendChild(c); });
    }
  }

  // ---------- what a customer wants to know before paying in advance (product and design pages) ----------
  function assureHtml() {
    if (!CAT || !P()) return '';
    var pr = CAT.pricing || {}, dl = CAT.delivery || {};
    var days = function (n) { return P().plural('hm.days', n); };
    var rows = [];
    if (pr.shipping) rows.push(['truck', L('Shipping ' + M(pr.shipping) + (pr.freeShippingOver ? ', free from ' + M(pr.freeShippingOver) : ''), 'الشحن ' + M(pr.shipping) + (pr.freeShippingOver ? '، ومجاني من ' + M(pr.freeShippingOver) : ''))]);
    if (dl.standardDays && dl.expressDays) rows.push(['clock', L(days(dl.standardDays).replace(' days', ' business days') + ', or ' + days(dl.expressDays) + ' express (+' + M(dl.expressFee) + ')', 'خلال ' + days(dl.standardDays) + ' عمل، أو ' + days(dl.expressDays) + ' بالسريع (+' + M(dl.expressFee) + ')')]);
    var out = rows.map(function (r) { return '<li>' + ic(r[0], 20) + '<span>' + esc(r[1]) + '</span></li>'; }).join('');
    if (P().payment && P().payment.prepayOnly) {
      out += '<li>' + ic('card', 20) + '<span>' + esc(T('pay.methods')) + '</span></li>';
      out += '<li class="rv-assure-guar"><a href="/guarantee">' + ic('shield', 20) + '<span><b>' + esc(T('hm.trust2.guarT')) + ':</b> ' + esc(T('hm.trust2.guarS')) + '</span>' + fwd() + '</a></li>';
    }
    return out;
  }
  function assure(after, id) {
    if (!after || !CAT) return;
    var ul = $('#' + id);
    if (!ul) { ul = make('ul', 'rv-assure'); ul.id = id; after.after(ul); }
    setHtml(ul, assureHtml(), 'as-' + H.lang + (P().payment && P().payment.prepayOnly ? 1 : 0));
  }

  // ---------- product page ----------
  function product() {
    var pp = $('#pp'); if (!pp || pp.hidden) return;
    needCatalog(); needLib();
    var prod = CAT && CAT.products.find(function (p) { return p.id === params.get('id'); });
    // what a bigger size adds, next to the sizes
    if (prod) {
      $$('#pp-sizes .pp-size').forEach(function (el, i) {
        var s = prod.sizes[i];
        if (s && s.surcharge > 0 && !el.classList.contains('is-sold') && !$('.rv-extra', el)) el.insertAdjacentHTML('beforeend', ' <span class="rv-extra">+' + esc(M(s.surcharge)) + '</span>');
      });
    }
    assure($('.pp-price', pp), 'rv-pp-assure');
    // "Design it yourself" instead of "from scratch … on a blank product"
    var st = $('#pp-scratch-title');
    if (st && P() && (st.textContent === T('pp.scratch') || st.getAttribute('data-rv') === H.lang + '0')) { setText(st, L(phone() ? 'Design it' : 'Design it yourself', 'صمّم بنفسك')); st.setAttribute('data-rv', H.lang + '0'); }
    var stx = $('[data-i18n="pp.scratchText"]');
    if (stx) setText(stx, L('Open the designer and add your words, photos and shapes.', 'افتح المصمم وضيف كلامك وصورك وأشكالك على المنتج.'));
    // line icons in the choice cards
    var icons = { 'pp-scratch': 'pencil', 'pp-emb': 'needle', 'pp-names': 'list' };
    $$('.pp-choice', pp).concat($$('.rv-ppbar .pp-choice')).forEach(function (a) {
      var box = $('.pp-choice-icon', a);
      if (box && !$('svg', box)) box.innerHTML = ic(icons[a.id] || 'spark', 24);
    });
    // the two ways to start stay with the customer (phones): the real links, in a bar at the bottom
    var choices = $('#pp-choices');
    var ready = $('.pp-choice[href="#pp-ready"]');
    var scratch = $('#pp-scratch');
    var bar = $('.rv-ppbar');
    // how many ready designs this product has, on the way that leads to them
    if (ready && LIB && prod && P()) {
      var count = LIB.designs.filter(function (d) { return P().designFor(d, prod); }).length;
      var strong = $('strong', ready);
      if (strong && count) setText(strong, L('Ready designs', 'تصميمات جاهزة') + ' (' + N(count) + ')');
    }
    if (choices && scratch && ready) {
      if (phone()) {
        if (!bar) { bar = make('div', 'rv-ppbar rv-bar'); B.appendChild(bar); }
        moveInto(scratch, bar, true); moveInto(ready, bar);
        var off = choices.hidden || (!$('#pp-blank') ? false : !$('#pp-blank').hidden);
        if (bar.hidden !== off) bar.hidden = off;
        B.classList.toggle('rv-has-bar', !bar.hidden);
        choices.classList.toggle('rv-empty', !$$('.pp-choice', choices).some(function (a) { return !a.hidden; }));
      } else if (bar) {
        moveInto(scratch, choices, true); moveInto(ready, choices);
        bar.hidden = true; B.classList.remove('rv-has-bar');
      }
    }
    // ready designs: the themes in one swiped row, the season first; a way on to the other themes
    var cats = $('#pp-cats');
    if (cats) {
      seasonFirst(cats);
      rowFade(cats);
      keepActive(cats);
      var only = $$('[data-cat]', cats).length <= 2; // "All" and one theme filter nothing
      if (cats.classList.contains('rv-one') !== only) cats.classList.toggle('rv-one', only);
    }
    var sec = $('#pp-ready');
    if (sec && !sec.hidden && !$('.rv-other-themes', sec)) {
      var p = make('p', 'rv-other-themes'); sec.appendChild(p);
    }
    var other = $('.rv-other-themes');
    if (other) setHtml(other, '<a class="rv-link" href="/designs' + (prod ? '?product=' + encodeURIComponent(prod.id) : '') + '">' + esc(L('Search all ready designs', 'دوّر في كل التصميمات الجاهزة')) + fwd() + '</a>', 'ot-' + H.lang);
  }
  /** In season, the Christmas chip right after "All" (the ready-designs page already leads with Christmas designs then). */
  function seasonFirst(row) {
    if (!inSeason()) return;
    var x = $('[data-cat="christmas"]', row), all = $('[data-cat="all"]', row);
    if (x && all && all.nextElementSibling !== x && !(row.firstElementChild === x)) all.after(x);
  }
  /** After a row of chips is redrawn: back to its start, or to the chosen chip when that is out of sight. */
  function keepActive(row) {
    var act = $('.chip.active', row);
    var sig = (act ? act.getAttribute('data-cat') : '') + '|' + row.children.length;
    if (row.getAttribute('data-rv-act') === sig) return;
    row.setAttribute('data-rv-act', sig);
    row.scrollLeft = 0;
    if (!act) return;
    var r = row.getBoundingClientRect(), c = act.getBoundingClientRect();
    if (c.left < r.left + 40 || c.right > r.right - 16) row.scrollLeft += c.left + c.width / 2 - (r.left + r.width / 2);
  }
  function rowFade(row) {
    if (row.getAttribute('data-rv-fade')) return;
    row.setAttribute('data-rv-fade', '1');
    var fade = function () { row.classList.toggle('rv-more', row.scrollWidth - row.clientWidth - Math.abs(row.scrollLeft) > 4); };
    row.addEventListener('scroll', fade, { passive: true });
    window.addEventListener('resize', fade);
    new MutationObserver(fade).observe(row, { childList: true });
    setTimeout(fade, 60); setTimeout(fade, 800);
  }

  // ---------- ready designs (the list) ----------
  var OCC_THEMES = ['christmas', 'birthday', 'wedding', 'baby', 'graduation', 'ramadan', 'eid', 'love', 'family', 'friends', 'kids', 'school'];
  function designs() {
    var row = $('#design-cats'); if (!row) return;
    needCatalog(); needLib();
    B.classList.add('rv-designs');
    // occasions first (the season leading), the styles after them
    var chips = $$('[data-cat]', row);
    if (chips.length) {
      var order = OCC_THEMES.slice();
      if (!inSeason()) order.push(order.shift());
      var pos = function (b) { var i = order.indexOf(b.dataset.cat); return b.dataset.cat === 'all' ? -2 : i < 0 ? 99 : i; };
      var sorted = chips.map(function (c, i) { return [pos(c), i, c]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }).map(function (x) { return x[2]; });
      if (sorted.some(function (c, i) { return c !== chips[i]; })) sorted.forEach(function (c) { row.appendChild(c); });
      // "All themes": every theme at once, with how many designs each has
      var more = $('.rv-all-themes', row);
      if (!more) { more = make('button', 'chip rv-all-themes'); more.type = 'button'; more.setAttribute('data-rv-themes', ''); }
      setHtml(more, ic('grid', 18) + '<span>' + esc(L('All themes', 'كل المواضيع')) + '</span>', 'at-' + H.lang);
      if (row.firstElementChild !== more) row.prepend(more);
      rowFade(row);
      keepActive(row);
    }
    // the product filter: the six products with the most designs as picture chips, the full list after them
    var sel = $('#design-product'); var tools = $('#design-tools');
    if (sel && tools && CAT && LIB && P()) {
      var box = $('#rv-prod-row');
      if (!box) {
        box = make('div', 'rv-prod-row'); box.id = 'rv-prod-row';
        box.innerHTML = '<span class="rv-prod-lab" id="rv-prod-lab"></span><div class="rv-scroller rv-prod-chips" role="group" aria-labelledby="rv-prod-lab"></div>';
      }
      moveAfter(box, row);
      setText($('.rv-prod-lab', box), L('On:', 'على:'));
      var chipsBox = $('.rv-prod-chips', box);
      // (short names for the chips: the full names are in the list at the end of the row)
      var SHORT = { tshirt: ['T-shirt', 'تيشيرت'], mug: ['Mug', 'مج'], hoodie: ['Hoodie', 'هودي'], tote: ['Tote bag', 'شنطة'], cushion: ['Pillow', 'خدادية'], greetingcard: ['Card', 'كارت'] };
      var top = ['tshirt', 'mug', 'hoodie', 'tote', 'cushion', 'greetingcard'].map(sold).filter(Boolean);
      var cur = sel.value;
      var html = '<button type="button" class="chip' + (cur ? '' : ' active') + '" data-rv-prod="" aria-pressed="' + !cur + '">' + esc(L('Any product', 'أي منتج')) + '</button>'
        + top.map(function (p) { return '<button type="button" class="chip rv-pchip' + (cur === p.id ? ' active' : '') + '" data-rv-prod="' + esc(p.id) + '" aria-pressed="' + (cur === p.id) + '" title="' + esc(TR(p.name)) + '"><img alt="" src="' + esc(P().productPicture(p)) + '"><span>' + esc(L(SHORT[p.id][0], SHORT[p.id][1])) + '</span></button>'; }).join('');
      var chipsEl = $('.rv-pchips-in', chipsBox);
      if (!chipsEl) { chipsEl = make('span', 'rv-pchips-in'); chipsBox.prepend(chipsEl); }
      setHtml(chipsEl, html, 'pc-' + H.lang + '-' + cur);
      // the page's own list (every product) stays, as the last chip of the row
      var lab = sel.closest('label');
      if (lab) { moveInto(lab, chipsBox); lab.classList.add('rv-prod-more'); }
      var first = sel.options[0];
      var other = top.some(function (p) { return p.id === cur; }) || !cur;
      if (first) setText(first, other ? L('Another product…', 'منتج تاني…') : T('designs.allProducts'));
      rowFade(chipsBox);
    }
    // each card says which product its price is for
    if (CAT && LIB && P()) {
      var chosen = sel && sel.value ? sold(sel.value) : null;
      $$('#design-grid .design-card').forEach(function (card) {
        var foot = $('.foot .muted', card); var id = card.getAttribute('data-place');
        if (!foot || foot.getAttribute('data-rv-on') === H.lang + (chosen ? chosen.id : '')) return;
        var d = LIB.designs.find(function (x) { return x.id === id; });
        var on = chosen || (d && sold(d.product));
        if (on) { foot.textContent = L('on a ', 'على ') + TR(on.name); foot.setAttribute('data-rv-on', H.lang + (chosen ? chosen.id : '')); }
      });
    }
  }

  // ---------- one ready design ----------
  function design() {
    var dp = $('#dp'); if (!dp || dp.hidden) return;
    needCatalog();
    var panel = $('.dp-panel', dp);
    var add = $('#dp-add'), price = $('.dp-price', dp) || $('.rv-buybar .dp-price');
    // "ضيف للسلة": the page's own Add button, said the way the rest of the shop talks
    if (add && P() && (add.textContent === T('design.add') || add.getAttribute('data-rv') === H.lang)) { setText(add, L('Add to cart', 'ضيف للسلة')); add.setAttribute('data-rv', H.lang); }
    // the price and the real Add button stay at the bottom of the screen (phones)
    var bar = $('.rv-buybar');
    if (add && price && panel) {
      if (phone()) {
        if (!bar) { bar = make('div', 'rv-buybar rv-bar'); B.appendChild(bar); }
        moveInto(price, bar, true); moveInto(add, bar);
        if (bar.hidden !== add.hidden) bar.hidden = add.hidden;
        B.classList.toggle('rv-has-bar', !bar.hidden);
      } else if (bar && add.parentNode === bar) {
        var edit = $('#dp-edit'); if (edit) { edit.before(price); edit.before(add); }
        bar.hidden = true; B.classList.remove('rv-has-bar');
      }
    }
    // coming from a product: that product is already chosen, so the strip of every product folds to one line
    var strip = $('#dp-products');
    var field = strip && strip.closest('.field');
    if (field) {
      var active = $('.dp-product.active', strip);
      var fold = $('.rv-fold', field);
      if (!fold) {
        fold = make('div', 'rv-fold'); strip.before(fold);
        if (params.get('product')) field.classList.add('rv-folded');
      }
      if (active) {
        var img = $('img', active);
        setHtml(fold, '<span class="rv-fold-pic"><img alt="" src="' + esc(img ? img.currentSrc || img.src : '') + '"></span><span class="rv-fold-name"><small>' + esc(L('On', 'على')) + '</small><strong>' + esc(active.title) + '</strong></span><button type="button" class="btn btn-sm" data-rv-unfold>' + esc(L('Change product', 'غيّر المنتج')) + '</button>', 'fold-' + H.lang + active.title + (img ? img.src : ''));
      }
    }
    // shipping, delivery, payment: said here, before the cart (the page's own guarantee line follows)
    var sizes = $('#dp-sizes'); var sf = sizes && sizes.closest('.field');
    if (sf) {
      assure($('#dp-few') || sf, 'rv-dp-assure');
      var g = $('.guar-line'); var ul = $('#rv-dp-assure');
      if (ul && $('.rv-assure-guar', ul) && g) $('.rv-assure-guar', ul).remove(); // (the page's own line says it)
    }
  }

  // ---------- cart and checkout ----------
  var PAY = [['card', 'card', 'Card', 'كارت بنكي'], ['vodafone', 'wallet', 'Vodafone Cash', 'فودافون كاش'], ['instapay', 'transfer', 'InstaPay', 'إنستاباي']];
  function cart() {
    var form = $('#checkout'); if (!form) return;
    var layout = $('#cart-layout');
    var prepay = P() && P().payment && P().payment.prepayOnly;
    // two parts of the one form: where it goes, then the money (side by side on computers)
    var details = $('.rv-co-details', form), pay = $('.rv-co-pay', form);
    if (!details) {
      details = make('div', 'rv-co-details card'); pay = make('div', 'rv-co-pay card');
      var kids = Array.prototype.slice.call(form.children);
      form.appendChild(details); form.appendChild(pay);
      var toPay = false;
      kids.forEach(function (k) {
        if (k.classList.contains('coupon-box')) { toPay = true; details.appendChild($('.delivery-pick', form)); }
        if (k.classList.contains('delivery-pick')) return;
        (toPay ? pay : details).appendChild(k);
      });
      // the discount code goes with the sums it changes; "… more for free shipping" goes up, by the items
      var coupon = $('.coupon-box', pay);
      var total = $('.line.total', pay);
      if (coupon && total) total.before(coupon);
      var free = $('#free-note'); var items = $('#items');
      if (free && items) items.after(free);
      var h = make('h2', 'rv-co-h'); h.id = 'rv-pay-h'; pay.prepend(h);
    }
    setText($('#rv-pay-h'), L('Your order', 'ملخّص الطلب'));
    // payment: a calm step. The three ways the shop already names, to choose from; the amount, said once more.
    var box = $('.pay-box', form);
    if (box && prepay) {
      box.classList.add('rv-pay');
      var totalText = ($('#total') || {}).textContent || '';
      var m = $('.rv-pay-methods', box);
      if (!m) {
        m = make('div', 'rv-pay-methods'); m.setAttribute('role', 'radiogroup');
        box.appendChild(m);
        var sum = make('p', 'rv-pay-sum'); box.appendChild(sum);
        var slot = make('p', 'rv-pay-slot'); box.appendChild(slot);
      }
      var picked = (m.querySelector('input:checked') || {}).value || 'card';
      setHtml(m, PAY.map(function (p) { return '<label class="rv-pay-opt"><input type="radio" name="rv-pay" value="' + p[0] + '"' + (p[0] === picked ? ' checked' : '') + '>' + ic(p[1], 22) + '<span>' + esc(L(p[2], p[3])) + '</span></label>'; }).join(''), 'pm-' + H.lang);
      m.setAttribute('aria-label', L('Payment method', 'طريقة الدفع'));
      setHtml($('.rv-pay-sum', box), totalText ? esc(L('You pay ', 'هتدفع ')) + '<b>' + esc(totalText) + '</b>' + esc(L(' now. ', ' دلوقتي. ')) + esc(T('checkout.codText')) : '', 'ps-' + H.lang + totalText);
      setText($('.rv-pay-slot', box), L('The payment step shows here.', 'خطوة الدفع بتظهر هنا.'));
    }
    // the guarantee, in three short points by the button (the page's own line and link stay)
    var badge = $('.guar-badge', form);
    if (badge && prepay && box) {
      var wrap = $('.rv-guar', form);
      if (!wrap) { wrap = make('div', 'rv-guar'); box.after(wrap); wrap.appendChild(badge); wrap.appendChild(make('ul', 'rv-guar-pts')); }
      setHtml($('.rv-guar-pts', wrap), [T('gu.choice.p'), T('gu.when.p'), T('gu.how.3')].map(function (s) { return '<li>' + ic('check', 16) + '<span>' + esc(s) + '</span></li>'; }).join(''), 'gp-' + H.lang);
      if (!$('.rv-svg', badge)) badge.insertAdjacentHTML('afterbegin', ic('shield', 22));
    }
    // the optional delivery note: one line that opens (as the discount code already does)
    var notes = $('#notes'); var nf = notes && notes.closest('.field');
    if (nf) {
      if (!$('.rv-notes-open', nf)) {
        var nb = make('button', 'rv-link rv-notes-open'); nb.type = 'button'; nb.setAttribute('data-rv-notes', ''); nf.prepend(nb);
        nf.classList.add('rv-fold-note');
      }
      if (notes.value && nf.classList.contains('rv-fold-note')) nf.classList.remove('rv-fold-note');
      setText($('.rv-notes-open', nf), L('+ Add a delivery note (optional)', '+ ضيف ملاحظة للتوصيل (اختياري)'));
    }
    // the button says what it does and how much
    var btn = $('#place-order');
    if (btn && prepay && !btn.disabled) {
      var amount = ($('#total') || {}).textContent || '';
      var own = P().t('checkout.place');
      if (amount && (btn.textContent.indexOf(own) === 0 || btn.getAttribute('data-rv-amt') !== amount + H.lang)) {
        setText(btn, L('Confirm and pay ', 'أكّد الطلب وادفع ') + amount);
        btn.setAttribute('data-rv-amt', amount + H.lang);
      }
    }
    // the bar at the bottom stays through the form: the total with shipping, and what is still missing
    var bar = $('#cart-bar');
    if (bar) {
      var lab = $('.cart-bar-total .small', bar);
      var hint = $('.rv-bar-hint', bar);
      if (!hint) { hint = make('span', 'rv-bar-hint'); $('.cart-bar-total', bar).appendChild(hint); }
      var missing = ['name', 'phone', 'governorate', 'city', 'address'].map(function (id) { return $('#' + id); }).filter(function (el) { return el && !String(el.value || '').trim(); });
      var label = missing[0] && $('label[for="' + missing[0].id + '"]');
      setText(hint, !layout || layout.hidden ? '' : missing.length ? L('Still needed: ', 'فاضل: ') + (label ? label.textContent : '') : L('All set: review and pay', 'كله تمام: راجع وادفع'));
      var first = lab && lab.firstElementChild;
      if (first && first.getAttribute('data-rv') !== H.lang) { first.removeAttribute('data-i18n'); first.textContent = L('Total with shipping', 'الإجمالي بالشحن'); first.setAttribute('data-rv', H.lang); }
      B.classList.toggle('rv-has-bar', Boolean(layout && !layout.hidden) && phone() && !B.classList.contains('rv-pay-seen'));
    }
    // the long note under the items: one line that opens
    var note = $('#cart-note');
    if (note && !note.closest('details')) {
      var det = make('details', 'rv-note'); var sm = make('summary', 'rv-link');
      note.before(det); det.appendChild(sm); det.appendChild(note);
    }
    var sm2 = $('.rv-note > summary');
    if (sm2) { setText(sm2, L('More sizes or colours of one design?', 'محتاج مقاسات أو ألوان تانية من نفس التصميم؟')); var d2 = sm2.parentNode; if (note && d2.hidden !== note.hidden) d2.hidden = note.hidden; }
    // an empty cart: two ways on
    var empty = $('#empty');
    if (empty && !$('.rv-empty-2', empty)) {
      var a = make('a', 'btn rv-empty-2'); a.href = '/designs'; empty.appendChild(a);
      empty.insertAdjacentHTML('afterbegin', '<span class="rv-arch rv-empty-pic"><img alt="" src="' + lifePic('wrappingpaper') + '"></span>');
    }
    setText($('.rv-empty-2'), L('Ready designs', 'تصميمات جاهزة'));
  }
  // (the pay button on screen: the bar steps aside)
  function watchPay() {
    var btn = $('#place-order');
    if (!btn || btn.getAttribute('data-rv-io') || !('IntersectionObserver' in window)) return;
    btn.setAttribute('data-rv-io', '1');
    new IntersectionObserver(function (en) { B.classList.toggle('rv-pay-seen', en.some(function (e) { return e.isIntersecting; })); schedule(); }).observe(btn);
    ['input', 'change'].forEach(function (ev) { D.addEventListener(ev, function (e) { if (e.target && e.target.closest && e.target.closest('#checkout')) schedule(); }); });
  }

  // ---------- the order page ----------
  var guarOpen = false;
  function order() {
    var content = $('#content') || $('main'); if (!content) return;
    var placed = $('.placed', content);
    var prepay = P() && P().payment && P().payment.prepayOnly;
    if (placed) {
      B.classList.add('rv-just-placed');
      // a status card: payment first, then what happens next, then the guarantee; keeping the link comes after
      if (!$('.rv-status', placed)) {
        var st = make('div', 'rv-status');
        var h = $('h2', placed);
        if (h) { h.insertAdjacentHTML('afterbegin', '<span class="rv-done" aria-hidden="true">' + ic('check', 26) + '</span>'); }
        var sum = $('.placed-sum', placed);
        (sum || h).after(st);
      }
      var box = $('.rv-status', placed);
      var payBox = $('.summary .pay-box', content) || $('.pay-box', box);
      if (payBox && payBox.parentNode !== box) { box.prepend(payBox); payBox.classList.add('rv-pay-row'); if (!$('.rv-svg', payBox)) payBox.insertAdjacentHTML('afterbegin', ic('card', 22)); }
      if (prepay && payBox && !$('.rv-pay-slot', box)) payBox.insertAdjacentHTML('beforeend', '<span class="rv-pay-slot"></span>');
      setText($('.rv-pay-slot', box), L('Payment status shows here.', 'حالة الدفع بتظهر هنا.'));
      var hint = $('.track-hint', content);
      var next = $('.rv-next', box);
      if (!next) { next = make('p', 'rv-next'); box.appendChild(next); }
      setHtml(next, ic('clock', 22) + '<span>' + (hint ? hint.innerHTML : '') + '</span>', 'nx-' + (hint ? hint.textContent : ''));
      var top = $('.dlv-top', placed);
      if (top && top.parentNode !== box) { box.appendChild(top); }
      var gc = $('.guar-card', content);
      if (prepay && gc) {
        if (gc.parentNode !== box) box.appendChild(gc);
        if (!$('.rv-guar-toggle', gc)) {
          var tg = make('button', 'rv-guar-toggle'); tg.type = 'button'; tg.setAttribute('data-rv-guar', '');
          var strong = $('strong', gc);
          gc.prepend(tg);
          tg.innerHTML = '<span class="rv-guar-t"></span>' + ic('chev', 18, 'rv-down');
          if (strong) $('.rv-guar-t', tg).appendChild(strong);
          $('.rv-guar-t', tg).insertAdjacentHTML('beforeend', '<small></small>');
        }
        setText($('.rv-guar-toggle small', gc), T('hm.trust2.guarS') + SEP() + T('gu.when.p'));
        if (gc.classList.contains('rv-open') !== guarOpen) gc.classList.toggle('rv-open', guarOpen);
        $('.rv-guar-toggle', gc).setAttribute('aria-expanded', String(guarOpen));
      }
      // "Save your orders" right under the card
      var offer = $('.acct-offer', content) || $('#acct-offer-slot', content); var head = placed.closest('.page-head');
      if (offer && head) moveAfter(offer, head);
      // "Order again" a minute after ordering: at the end of the page, not at the top
      var acts = $('.order-actions', content); var sumCard = $$('.card.summary', content).pop();
      if (acts && sumCard && acts.previousElementSibling !== sumCard) { sumCard.after(acts); acts.classList.add('rv-acts-end'); }
    }
  }

  // ---------- account: see the password you type ----------
  function account() {
    $$('input[type="password"], input[data-rv-pass]').forEach(function (inp) {
      if (inp.getAttribute('data-rv-pass') || inp.readOnly) return;
      inp.setAttribute('data-rv-pass', '1');
      var wrap = make('span', 'rv-pass'); inp.before(wrap); wrap.appendChild(inp);
      var b = make('button', 'rv-eye', ic('eye', 22)); b.type = 'button'; b.setAttribute('data-rv-eye', ''); b.setAttribute('aria-pressed', 'false');
      wrap.appendChild(b);
    });
    $$('.rv-eye').forEach(function (b) { var s = L('Show password', 'اظهر كلمة المرور'); if (b.getAttribute('aria-label') !== s) b.setAttribute('aria-label', s); });
  }

  // ---------- taps ----------
  D.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var a;
    if ((a = t.closest('[data-rv-cats]'))) { e.preventDefault(); openSheet('cats'); return; }
    if (t.closest('[data-rv-close]')) { closeSheet(); return; }
    if (t.closest('[data-rv-themes]')) { openSheet('themes'); return; }
    if ((a = t.closest('[data-rv-theme]'))) {
      var chip = $('#design-cats [data-cat="' + a.getAttribute('data-rv-theme') + '"]');
      closeSheet(); if (chip) chip.click(); return;
    }
    if ((a = t.closest('[data-rv-prod]'))) {
      var sel = $('#design-product');
      if (sel) { sel.value = a.getAttribute('data-rv-prod'); sel.dispatchEvent(new Event('change', { bubbles: true })); schedule(); }
      return;
    }
    if (t.closest('[data-rv-how]')) { var how = $('.hm-how'); how.classList.toggle('rv-open'); t.closest('[data-rv-how]').setAttribute('aria-expanded', how.classList.contains('rv-open')); schedule(); return; }
    if (t.closest('[data-rv-notes]')) { var nf = t.closest('.field'); nf.classList.remove('rv-fold-note'); var ni = $('#notes'); if (ni) ni.focus(); return; }
    if (t.closest('[data-rv-guar]')) { guarOpen = !guarOpen; schedule(); return; }
    if (t.closest('[data-rv-unfold]')) { var f = t.closest('.field'); if (f) f.classList.remove('rv-folded'); return; }
    if ((a = t.closest('[data-rv-eye]'))) {
      var inp = $('input', a.parentNode); var show = inp.type === 'password';
      inp.type = show ? 'text' : 'password'; a.setAttribute('aria-pressed', String(show)); return;
    }
  });
  D.addEventListener('change', function (e) { if (e.target && e.target.id === 'design-product') schedule(); });

  // ---------- one pass, repeated whenever the page redraws ----------
  var scheduled = false;
  function schedule() { if (scheduled) return; scheduled = true; requestAnimationFrame(function () { scheduled = false; run(); }); }
  function run() {
    try {
      header();
      if (KEY === 'home') home();
      if (KEY === 'pp') product();
      if (KEY === 'designs') designs();
      if (KEY === 'design') design();
      if (KEY === 'cart') { cart(); watchPay(); }
      if (KEY === 'order') order();
      account();
      deEmoji($('main'));
      $$('.rv-bar').forEach(deEmoji);
    } catch (err) {
      console.error('revamp.js: ' + ((err && err.stack) || err));
    }
  }
  D.addEventListener('pod:langchange', schedule);
  window.addEventListener('resize', schedule);
  new MutationObserver(schedule).observe(B, { childList: true, subtree: true, characterData: true });
  run();
})();
