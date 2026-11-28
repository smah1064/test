/*
 * Direction A · «ورشة دافية» (Warm workshop): the small page changes that go with revamp.css.
 * Runs once the HTML is parsed, before the page's own scripts have drawn their lists; every step waits for what it
 * needs, is safe to run twice, and does nothing on a page where its element is missing.
 */
const POD = window.POD;
const doc = document;
const html = doc.documentElement;
const path = location.pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/';
if (POD && path !== '/editor' && !doc.body.classList.contains('editor-page') && !html.dataset.rv) {
  html.dataset.rv = 'a';
  const $ = (id) => doc.getElementById(id);
  const isAr = () => html.lang !== 'en';
  const L = (ar, en) => (isAr() ? POD.arabicDigits(ar) : en);
  const esc = POD.esc;
  const phone = () => window.matchMedia('(max-width: 820px)').matches;
  const safe = (fn) => (...a) => { try { return fn(...a); } catch (e) { console.error('revamp.js: ' + ((e && e.stack) || e)); return undefined; } };
  const later = (fn) => setTimeout(safe(fn), 0);
  /** Run `fn` now and again whenever `el`'s content changes (the pages redraw their lists); never loops on its own edits. */
  const keep = (el, fn, opts) => {
    if (!el) return;
    let busy = false;
    const run = safe(() => { if (busy) return; busy = true; try { fn(); } finally { mo.takeRecords(); busy = false; } });
    const mo = new MutationObserver(run);
    mo.observe(el, opts || { childList: true, subtree: true });
    run();
    doc.addEventListener('pod:langchange', () => later(run));
  };

  // ---------- Line icons (one set, 2 px stroke, round ends) ----------
  const PATHS = {
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    bolt: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3z"/>',
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="M8.8 12.2l2.2 2.2 4.3-4.4"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    ruler: '<path d="M3 16 16 3l5 5L8 21z"/><path d="M7.5 12.5l2 2M10.5 9.5l2 2M13.5 6.5l2 2"/>',
    spool: '<rect x="7" y="6" width="10" height="12" rx="1"/><path d="M5 6h14M5 18h14M10 10h4M10 14h4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    list: '<path d="M9 7h11M9 12h11M9 17h11"/><circle cx="4.5" cy="7" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17" r="1"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    wallet: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 17.5h2"/>',
    swap: '<path d="M4 8h15l-3-3M20 16H5l3 3"/>',
    cart: '<path d="M3 5h2.5l2 10h10l2-7H7"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="16.5" cy="19" r="1.4"/>',
    tree: '<path d="M12 3 7.5 9.5h2.5L6 16h12l-4-6.5h2.5z"/><path d="M12 16v5"/>',
    printer: '<path d="M7 8V4h10v4"/><rect x="4" y="8" width="16" height="8" rx="2"/><path d="M7 13h10v7H7z"/>',
  };
  const ico = (name) => `<svg class="rv-ico" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name] || ''}</svg>`;
  // Emoji used as icons become line icons, wherever the pages put them.
  const EMOJI = { '✏': 'pencil', '⚡': 'bolt', '🚚': 'truck', '🛡': 'shield', '🔒': 'lock', '📏': 'ruler', '🧵': 'spool', '🔍': 'search', '✨': 'grid', '📋': 'list', '✅': 'check' };
  const EMOJI_RE = /(✏|⚡|🚚|🛡|🔒|📏|🧵|🔍|✨|📋|✅)️?\s?/u;
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|CANVAS|svg|TITLE)$/;
  function swapIn(node) {
    let m;
    let guard = 0;
    while (node && node.nodeType === 3 && (m = EMOJI_RE.exec(node.nodeValue)) && guard++ < 8) {
      const rest = node.splitText(m.index);
      rest.nodeValue = rest.nodeValue.slice(m[0].length);
      const span = doc.createElement('span');
      span.innerHTML = ico(EMOJI[m[1]]);
      const svg = span.firstChild;
      rest.parentNode.insertBefore(svg, rest);
      if (rest.nodeValue) rest.parentNode.insertBefore(doc.createTextNode(' '), rest);
      node = rest;
    }
  }
  function deEmoji(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (root.parentNode && !SKIP.test(root.parentNode.nodeName) && EMOJI_RE.test(root.nodeValue)) swapIn(root); return; }
    if (root.nodeType !== 1 || SKIP.test(root.nodeName)) return;
    const w = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentNode && !SKIP.test(n.parentNode.nodeName) && EMOJI_RE.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    const found = [];
    while (w.nextNode()) found.push(w.currentNode);
    found.forEach(swapIn);
  }
  const emojiWatch = new MutationObserver(safe((recs) => {
    for (const r of recs) {
      if (r.type === 'characterData') deEmoji(r.target);
      else r.addedNodes.forEach(deEmoji);
    }
  }));

  // ---------- Words (both languages; in the real build these are lines in i18n.js) ----------
  const S = window.POD_STRINGS || {};
  Object.assign(S, {
    'design.add': ['Add to cart', 'ضيف للسلة'],
    'pp.scratch': ['Design it yourself', 'صمّم بنفسك'],
    'pp.scratchText': ['Open the designer on this product: add your words, photos and shapes.', 'افتح المصمم على المنتج ده: ضيف كلامك وصورك وأشكالك.'],
    'rv.barTotal': ['Total with shipping', 'الإجمالي بالشحن'],
    'designs.lead': ['Order a design as it is, or change its words in the editor.', 'اطلب التصميم زي ما هو، أو غيّر كلامه في المحرر.'],
    'order.sendWa': ['Send it to my WhatsApp', 'ابعته على واتسابي'],
    'hm.readyDesigns': ['Ready designs', 'تصميمات جاهزة'],
    'search.none': ['No product with that name.', 'مفيش منتج بالاسم ده.'],
  });

  // ---------- Header: the cart as an icon with its count, a cue that the chips row goes on ----------
  function header() {
    const cart = doc.querySelector('.site-header .cart-link');
    if (cart && !cart.querySelector('.rv-ico')) cart.insertAdjacentHTML('afterbegin', ico('cart'));
    // "Products" opens the map of the shop (the categories on the home page), not the long list 5 screens down.
    doc.querySelectorAll('.site-header a[href="/#products"]').forEach((a) => { a.setAttribute('href', '/#shop'); });
    // (the footer line ended on a dangling "·" before its links)
    const ft = doc.querySelector('.site-footer .footer-text > span[data-i18n="footer"]');
    if (ft && ft.nextSibling && ft.nextSibling.nodeType === 3 && /^\s*·\s*$/.test(ft.nextSibling.nodeValue)) { ft.nextSibling.remove(); ft.classList.add('rv-footer-line'); }
    const row = doc.querySelector('.site-header .nav-chips');
    if (row && !row.dataset.rv) {
      row.dataset.rv = '1';
      const fade = () => row.classList.toggle('rv-more', row.scrollWidth - row.clientWidth - Math.abs(row.scrollLeft) > 4);
      row.addEventListener('scroll', fade, { passive: true });
      window.addEventListener('resize', fade);
      fade();
      setTimeout(fade, 600);
      if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(fade).catch(() => {});
    }
  }
  // ---------- Header search: a theme word is never a dead end ----------
  // The dropdown only knows products. Under its list (or its "nothing found") one line says how many ready designs
  // match the same words and opens them on the designs page, whose own search does the finding.
  function searchPlus() {
    const panel = $('site-search');
    const input = panel && panel.querySelector('input[type=search]');
    const none = panel && panel.querySelector('.site-search-none');
    if (!input || !none || panel.dataset.rv) return;
    panel.dataset.rv = '1';
    let lib = null;
    let asked = false;
    const row = doc.createElement('a');
    row.className = 'rv-search-designs';
    row.hidden = true;
    none.after(row);
    const norm = (x) => String(x || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const paint = safe(() => {
      const typed = input.value.trim();
      const words = norm(typed).split(' ').filter(Boolean);
      if (!words.length || !lib) { row.hidden = true; return; }
      const cat = new Map((lib.categories || []).map((c) => [c.id, norm(`${c.name.en} ${c.name.ar}`)]));
      const n = (lib.designs || []).filter((d) => { const h = `${norm(`${(d.name || {}).en} ${(d.name || {}).ar}`)} ${cat.get(d.category) || ''}`; return words.every((w) => h.includes(w)); }).length;
      row.hidden = !n;
      if (!n) return;
      row.href = `/designs?q=${encodeURIComponent(typed)}`;
      row.innerHTML = `${ico('grid')}<span><b>${esc(L(n === 1 ? 'تصميم جاهز واحد' : n === 2 ? 'تصميمين جاهزين' : `${n} تصميم جاهز`, n === 1 ? '1 ready design' : `${n} ready designs`))}</b> ${esc(L('لـ', 'for'))} «<bdi>${esc(typed)}</bdi>»</span>`;
    });
    input.addEventListener('input', () => {
      if (!asked) { asked = true; fetch('/api/library').then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => { lib = j; paint(); }); }
      setTimeout(paint, 300);
      setTimeout(paint, 900);
    });
    new MutationObserver(paint).observe(none, { attributes: true, attributeFilter: ['hidden'] });
  }

  /** The chosen chip of a swiped row into view (the row only; the page does not move). */
  function reveal(row, lead = 2) {
    const on = row && row.querySelector('.chip.active');
    if (!on || row.scrollWidth <= row.clientWidth) return;
    if ([...row.querySelectorAll('.chip')].slice(0, lead).includes(on)) { row.scrollLeft = 0; return; }
    const r = row.getBoundingClientRect();
    const c = on.getBoundingClientRect();
    if (c.left < r.left + 48 || c.right > r.right - 48) row.scrollLeft += c.left + c.width / 2 - (r.left + r.width / 2);
  }
  /** A swiped row fades at its end edge while there is more to see. */
  function fadeRow(row) {
    if (!row || row.dataset.rvFade) return;
    row.dataset.rvFade = '1';
    const fade = () => row.classList.toggle('rv-more-x', row.scrollWidth - row.clientWidth - Math.abs(row.scrollLeft) > 4);
    row.addEventListener('scroll', fade, { passive: true });
    window.addEventListener('resize', fade);
    new MutationObserver(fade).observe(row, { childList: true });
    fade();
    setTimeout(fade, 500);
  }

  // ---------- The three facts by the price: shipping, how to pay, the guarantee (all from the shop's own settings) ----------
  function factsHtml(catalog, { guarantee = true } = {}) {
    const pr = catalog.pricing || {};
    const dl = catalog.delivery || {};
    const prepay = POD.payment.prepayOnly;
    const ship = L(`الشحن ${POD.money(pr.shipping)}، ومجاني من ${POD.money(pr.freeShippingOver)}`, `Shipping ${POD.money(pr.shipping)}, free from ${POD.money(pr.freeShippingOver)}`);
    const days = dl.standardDays && dl.expressDays ? L(`العادي ${POD.plural('hm.days', dl.standardDays)} عمل، والسريع ${POD.plural('hm.days', dl.expressDays)}`, `Standard ${dl.standardDays} business days, express ${dl.expressDays}`) : '';
    return `<ul class="rv-facts">
      <li>${ico('truck')}<span>${esc(ship)}${days ? `<small>${esc(days)} <span class="rv-nw">(+${esc(POD.money(dl.expressFee))})</span></small>` : ''}</span></li>
      ${prepay ? `<li>${ico('card')}<span>${esc(L('الدفع مقدّمًا وقت الطلب', 'Pay when you order'))}<small>${esc(POD.t('hm.trust2.payS'))}</small></span></li>` : ''}
      ${prepay && guarantee ? `<li class="rv-guar"><a href="/guarantee">${ico('shield')}<span>${esc(POD.t('guar.add'))}</span></a></li>` : ''}
    </ul>`;
  }

  // ====================================================================== Home
  function home() {
    const hero = doc.querySelector('.hm-hero');
    if (!hero) return;
    const rows = $('hm-rows');
    POD.loadCatalog().then(safe((catalog) => {
      const products = catalog.products || [];
      const byId = (id) => products.find((p) => p.id === id);
      let life = {};
      const sized = (file, w) => (/^\/img\/(lifestyle|designed)\//.test(file || '') ? `/img-w/${w}/${file.slice(5)}` : file);
      const pic = (ids) => { for (const id of ids) { const l = life[id]; if (l && l.file) return sized(l.file, 320); } return ''; };

      // 1. Two familiar products with their prices, in the banner.
      const picks = () => {
        const list = [['tshirt', 'nav.tshirts'], ['mug', 'nav.mugs']].map(([id, key]) => [byId(id), key]).filter((x) => x[0]);
        let box = hero.querySelector('.rv-picks');
        if (!list.length) return;
        if (!box) { box = doc.createElement('div'); box.className = 'rv-picks'; hero.querySelector('.hm-hero-cta').after(box); }
        box.innerHTML = list.map(([p, key]) => `<a class="rv-pick" href="/product?id=${encodeURIComponent(p.id)}"><span>${esc(POD.t(key))}</span> <b>${esc(L(`من ${POD.money(POD.fromPrice(p))}`, `from ${POD.money(POD.fromPrice(p))}`))}</b></a>`).join('');
      };

      // 2. Shop by category: the eleven categories (biggest first) and the ready designs, with real counts.
      const ORDER = ['apparel', 'home', 'occasions', 'business', 'laser', 'accessories', 'school', 'textiles', 'stationery', 'photos', 'kids'];
      const FACE = { apparel: ['tshirt', 'hoodie'], home: ['mug', 'cushion'], occasions: ['invitations', 'greetingcard', 'couplemugs'], business: ['bizcards', 'flyers'], laser: ['calligraphy', 'nameart', 'engrplaque', 'engrframe'], accessories: ['tote', 'phonecase'], school: ['stickersheet', 'pencilcase'], textiles: ['bedsheet', 'curtains', 'fabric'], stationery: ['notebook', 'notepads'], photos: ['photoprints', 'photobook'], kids: ['storybook', 'coloringbook'] };
      let designCount = 0;
      const cats = () => {
        const used = (catalog.categories || []).filter((c) => products.some((p) => p.category === c.id));
        used.sort((a, b) => (ORDER.indexOf(a.id) + 99) % 99 - (ORDER.indexOf(b.id) + 99) % 99);
        let sec = $('shop');
        if (!sec) { sec = doc.createElement('section'); sec.id = 'shop'; sec.className = 'rv-cats'; hero.after(sec); }
        const n = (c) => products.filter((p) => p.category === c.id).length;
        const word = (k) => L(k === 1 ? 'منتج واحد' : k === 2 ? 'منتجين' : k <= 10 ? `${k} منتجات` : `${k} منتج`, k === 1 ? '1 product' : `${k} products`);
        const face = (c) => pic([...(FACE[c.id] || []), ...products.filter((p) => p.category === c.id).map((p) => p.id)]);
        sec.innerHTML = `<h2>${esc(L('تسوّق حسب القسم', 'Shop by category'))}</h2><div class="rv-cat-grid">${used.map((c) => `
          <a class="rv-cat" href="/?cat=${encodeURIComponent(c.id)}#products"><img alt="" loading="lazy" decoding="async" src="${esc(face(c))}"><span><b>${esc(POD.tr(c.name))}</b><small>${esc(word(n(c)))}</small></span></a>`).join('')}
          <a class="rv-cat rv-cat-designs" href="/designs"><img alt="" loading="lazy" decoding="async" src="${esc(pic(['couplemugs', 'kidstee', 'sweatshirt']))}"><span><b>${esc(POD.t('nav.designs'))}</b><small>${esc(designCount ? L(`${designCount} تصميم`, `${designCount} designs`) : L('اطلبها زي ما هي أو عدّلها', 'Order as is, or edit'))}</small></span></a>
        </div>`;
        // (a category chosen on this page: no reload, straight to its list)
        sec.onclick = (e) => {
          const a = e.target.closest('a[href^="/?cat="]');
          const chip = a && doc.querySelector(`#cats [data-cat="${new URL(a.href).searchParams.get('cat')}"]`);
          if (!chip) return;
          e.preventDefault();
          chip.click();
          $('products').scrollIntoView({ block: 'start' });
        };
      };

      // 3. In season, one line above the banner: the Christmas designs (the designs page's own season rule).
      const season = (lib) => {
        const now = new Date();
        const md = (now.getMonth() + 1) * 100 + now.getDate();
        const cat = (lib.categories || []).find((c) => c.id === 'christmas');
        const k = (lib.designs || []).filter((d) => d.category === 'christmas').length;
        if (!cat || !k || !(md >= 1101 || md <= 107)) return;
        let a = doc.querySelector('.rv-season');
        if (!a) { a = doc.createElement('a'); a.className = 'rv-season'; a.href = '/designs?cat=christmas'; hero.before(a); }
        a.innerHTML = `${ico('tree')}<span><b>${esc(L('موسم الكريسماس', 'Christmas'))}</b> · ${esc(L(`${k} تصميم جاهز`, `${k} ready designs`))}</span>`;
      };

      // 4. "How it works" on phones: three numbered words in one card; the full lines open on a tap.
      const how = () => {
        const steps = doc.querySelector('.hm-how .hm-steps');
        if (!steps) return;
        let box = doc.querySelector('.rv-how');
        if (!phone()) return;
        if (!box) { box = doc.createElement('details'); box.className = 'rv-how'; steps.before(box); box.append(doc.createElement('summary'), steps); }
        box.querySelector('summary').innerHTML = [...steps.querySelectorAll('.hm-step')].map((s, i) => `<span class="rv-how-step"><i>${esc(POD.num(i + 1))}</i>${esc(s.querySelector('h3').textContent)}</span>`).join('') + `<span class="rv-how-more">${esc(L('اعرف أكتر', 'More'))}</span>`;
      };

      // 5. The first row opens with what everybody knows: T-shirt, mug, hoodie, cards (the new products right after).
      const FIRST = ['tshirt', 'mug', 'hoodie', 'bizcards'];
      const firstRow = () => {
        const row = rows && rows.querySelector('.hm-section .hm-row');
        if (!row) return;
        const cards = [...row.children];
        const at = (id) => cards.find((c) => new RegExp(`[?&]id=${id}$`).test(c.getAttribute('href') || ''));
        const lead = FIRST.map(at).filter(Boolean);
        if (lead.every((c, i) => row.children[i] === c)) return;
        row.prepend(...lead);
        row.scrollLeft = 0; // (the browser kept the old first card in view)
      };
      // 6. "All products": the biggest categories first in the chips.
      const chips = () => {
        const box = $('cats');
        if (!box) return;
        if (!box.parentNode.classList.contains('rv-stick')) { const w = doc.createElement('div'); w.className = 'rv-stick'; box.before(w); w.append(box); }
        const all = [...box.children];
        const rank = (b) => (b.dataset.cat === 'all' ? -1 : (ORDER.indexOf(b.dataset.cat) + 99) % 99);
        const sorted = all.slice().sort((a, b) => rank(a) - rank(b));
        if (sorted.every((b, i) => all[i] === b)) return;
        box.append(...sorted);
      };

      const paint = safe(() => { picks(); cats(); how(); firstRow(); chips(); });
      fetch('/img/lifestyle/index.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then(safe((j) => { life = j || {}; paint(); }));
      fetch('/api/library').then((r) => (r.ok ? r.json() : null)).catch(() => null).then(safe((lib) => {
        if (!lib) return;
        designCount = (lib.designs || []).length;
        season(lib);
        cats();
        doc.addEventListener('pod:langchange', () => later(() => season(lib)));
      }));
      paint();
      keep(rows, firstRow, { childList: true, subtree: true });
      keep($('cats'), chips, { childList: true });
      doc.addEventListener('pod:langchange', () => later(paint));
    })).catch(() => {});
  }

  // ====================================================================== Product page
  function product() {
    const box = $('pp');
    if (!box) return;
    const id = new URLSearchParams(location.search).get('id');
    POD.loadCatalog().then(safe((catalog) => {
      const p = (catalog.products || []).find((x) => x.id === id);
      if (!p) return;
      // The facts by the price.
      const facts = () => {
        const price = box.querySelector('.pp-price');
        if (!price) return;
        const old = box.querySelector('.pp-info > .rv-facts');
        const two = (p.sides || []).length > 1 && catalog.pricing && catalog.pricing.extraSide;
        const tmp = doc.createElement('div');
        tmp.innerHTML = factsHtml(catalog);
        const ul = tmp.firstElementChild;
        if (two) ul.firstElementChild.insertAdjacentHTML('afterend', `<li>${ico('printer')}<span>${esc(L(`السعر للطباعة على وجه واحد، والوجه التاني +${POD.money(catalog.pricing.extraSide)}`, `The price is for printing on one side; the second side is +${POD.money(catalog.pricing.extraSide)}`))}</span></li>`);
        if (old) old.replaceWith(ul); else (box.querySelector('.pp-info > .delivery-note') || price).after(ul);
      };
      // What each size adds, next to the sizes.
      const sizes = () => {
        const spans = box.querySelectorAll('#pp-sizes .pp-size');
        if (spans.length !== (p.sizes || []).length) return;
        spans.forEach((el, i) => {
          const extra = p.sizes[i].surcharge;
          if (!extra || el.querySelector('.rv-extra')) return;
          el.insertAdjacentHTML('beforeend', ` <span class="rv-extra">(+${esc(POD.money(extra))})</span>`);
        });
      };
      // The two ways to start stay at the bottom of a phone screen.
      let bar = doc.querySelector('.rv-pp-bar');
      let total = null;
      const paintBar = () => {
        const scratch = $('pp-scratch');
        const blank = $('pp-blank') && !$('pp-blank').hidden;
        const ready = $('pp-ready') && !$('pp-ready').hidden;
        if (!bar) { bar = doc.createElement('div'); bar.className = 'rv-bar rv-pp-bar'; doc.body.append(bar); }
        bar.hidden = Boolean(blank) || $('pp').hidden;
        doc.body.classList.toggle('rv-has-bar', !bar.hidden);
        const title = ($('pp-scratch-title') || {}).textContent || POD.t('pp.scratch');
        const want = `<a class="btn btn-primary" href="${esc(scratch ? scratch.getAttribute('href') || '#' : '#')}">${esc(title)}</a>${ready ? `<a class="btn" href="#pp-ready">${esc(POD.t('nav.designs'))}${total ? ` (${esc(POD.num(total))})` : ''}</a>` : ''}`;
        if (bar.dataset.html !== want) { bar.dataset.html = want; bar.innerHTML = want; }
      };
      // The themes: one row, the season's first (as on the designs page); no row when there is only one theme.
      const SEASON = (() => { const n = new Date(); const md = (n.getMonth() + 1) * 100 + n.getDate(); return md >= 1101 || md <= 107 ? ['christmas'] : []; })();
      const themes = () => {
        const c = $('pp-cats');
        if (!c) return;
        c.classList.toggle('rv-one', c.children.length > 0 && c.children.length < 3);
        const all = [...c.children];
        const rank = (b) => (b.dataset.cat === 'all' ? -2 : SEASON.includes(b.dataset.cat) ? -1 : 0);
        const sorted = all.slice().sort((a, b) => rank(a) - rank(b));
        if (!sorted.every((b, i) => all[i] === b)) c.append(...sorted);
        fadeRow(c);
        if (c.dataset.rvOn !== (c.querySelector('.chip.active') || {}).textContent) { c.dataset.rvOn = (c.querySelector('.chip.active') || {}).textContent || ''; reveal(c); }
      };
      keep(box, () => { facts(); sizes(); paintBar(); themes(); }, { childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'hidden'] });
      // How many ready designs this product has (for the bar's second button).
      fetch('/api/library').then((r) => (r.ok ? r.json() : null)).catch(() => null).then(safe((lib) => {
        if (!lib || !Array.isArray(lib.designs)) return;
        total = lib.designs.filter((d) => POD.designFor(d, p)).length || null;
        paintBar();
      }));
    })).catch(() => {});
  }

  // ====================================================================== Ready designs
  function designs() {
    const tools = $('design-tools');
    const sel = $('design-product');
    const cats = $('design-cats');
    if (!tools || !sel || !cats) return;
    const SEASON = (() => { const n = new Date(); const md = (n.getMonth() + 1) * 100 + n.getDate(); return md >= 1101 || md <= 107 ? ['christmas'] : []; })();
    let lib = null;
    let catalog = null;
    let life = {};
    // 1. "Show the designs on": six familiar products as picture chips; the full list one tap away.
    const QUICK = ['tshirt', 'mug', 'hoodie', 'greetingcard', 'tote', 'cushion'];
    // (short everyday words on the chips; the full names stay in the list behind "Another product…")
    const SHORT = { tshirt: ['T-shirt', 'تيشيرت'], mug: ['Mug', 'مج'], hoodie: ['Hoodie', 'هودي'], greetingcard: ['Card', 'كارت'], tote: ['Tote bag', 'شنطة'], cushion: ['Cushion', 'خدادية'] };
    let wrap = doc.querySelector('.rv-prod');
    let other = false;
    const prodChips = () => {
      if (!sel.options.length) return;
      if (!wrap) { wrap = doc.createElement('div'); wrap.className = 'rv-prod'; sel.closest('.design-product').before(wrap); }
      const has = (id) => [...sel.options].some((o) => o.value === id);
      const name = (id) => { if (SHORT[id]) return SHORT[id][isAr() ? 1 : 0]; const o = [...sel.options].find((x) => x.value === id); return o ? o.textContent : id; };
      const cur = sel.value;
      const list = QUICK.filter(has);
      if (cur && !list.includes(cur)) list.unshift(cur);
      const img = (id) => { const l = life[id]; return l && l.file ? `<img alt="" src="/img-w/320/${esc(l.file.slice(5))}">` : ''; };
      const want = `<div class="rv-prod-row" role="group" aria-label="${esc(POD.t('designs.productLabel'))}"><span class="rv-row-label">${esc(L('على', 'On'))}</span>
        <button type="button" class="chip rv-plain ${cur ? '' : 'active'}" data-rv-prod="" aria-pressed="${!cur}">${esc(POD.t('designs.allProducts'))}</button>
        ${list.map((id) => `<button type="button" class="chip ${img(id) ? '' : 'rv-plain'} ${cur === id ? 'active' : ''}" data-rv-prod="${esc(id)}" aria-pressed="${cur === id}">${img(id)}${esc(name(id))}</button>`).join('')}
        <button type="button" class="chip rv-plain" data-rv-other aria-expanded="${other}">${esc(L('منتج تاني…', 'Another product…'))}</button></div>`;
      if (wrap.dataset.html !== want) { wrap.dataset.html = want; wrap.innerHTML = want; fadeRow(wrap.querySelector('.rv-prod-row')); reveal(wrap.querySelector('.rv-prod-row')); }
      sel.closest('.design-product').classList.toggle('rv-folded', !other);
    };
    doc.addEventListener('click', safe((e) => {
      const b = e.target.closest('[data-rv-prod]');
      if (b) { sel.value = b.dataset.rvProd; sel.dispatchEvent(new Event('change', { bubbles: true })); other = false; prodChips(); return; }
      if (e.target.closest('[data-rv-other]')) { other = !other; prodChips(); if (other) sel.focus(); }
    }));
    sel.addEventListener('change', () => later(prodChips));

    // 2. Themes: the season's first, one row with a fade, and every theme with its count one tap away.
    const counts = () => {
      const out = new Map();
      if (!lib) return out;
      const p = catalog && sel.value ? (catalog.products || []).find((x) => x.id === sel.value) : null;
      for (const d of lib.designs || []) {
        if (p && !POD.designFor(d, p)) continue;
        out.set(d.category, (out.get(d.category) || 0) + 1);
      }
      return out;
    };
    let head = doc.querySelector('.rv-themes-head');
    const themes = () => {
      const all = [...cats.querySelectorAll('[data-cat]')];
      if (!all.length) return;
      const rank = (b) => (b.dataset.cat === 'all' ? -2 : SEASON.includes(b.dataset.cat) ? -1 : 0);
      const sorted = all.slice().sort((a, b) => rank(a) - rank(b));
      if (!sorted.every((b, i) => all[i] === b)) cats.append(...sorted);
      if (!head) { head = doc.createElement('button'); head.type = 'button'; head.className = 'chip rv-all-themes'; head.setAttribute('data-rv-themes', ''); }
      const want = `${ico('grid')}${esc(L(`المواضيع (${all.length - 1})`, `Themes (${all.length - 1})`))}`;
      if (head.dataset.html !== want) { head.dataset.html = want; head.innerHTML = want; }
      if (cats.firstElementChild !== head) cats.prepend(head);
      fadeRow(cats);
      reveal(cats, 3);
      setTimeout(() => reveal(cats, 3), 60); // (after the page's own "keep the chosen chip in view", which ran on the old order)
    };
    let sheet = null;
    const openSheet = () => {
      if (!sheet) { sheet = doc.createElement('div'); sheet.className = 'rv-sheet-back'; doc.body.append(sheet); }
      const c = counts();
      const chips = [...cats.querySelectorAll('[data-cat]')];
      sheet.innerHTML = `<div class="rv-sheet" role="dialog" aria-modal="true" aria-labelledby="rv-sheet-h"><div class="rv-sheet-head"><h2 id="rv-sheet-h">${esc(L('كل المواضيع', 'All themes'))}</h2><button type="button" class="btn" data-rv-close>${esc(L('قفل', 'Close'))}</button></div>
        <div class="rv-sheet-body">${chips.map((b) => `<button type="button" class="rv-theme ${b.classList.contains('active') ? 'active' : ''}" data-rv-theme="${esc(b.dataset.cat)}"><span>${esc(b.textContent)}</span>${b.dataset.cat !== 'all' && c.get(b.dataset.cat) ? `<small>${esc(POD.num(c.get(b.dataset.cat)))}</small>` : ''}</button>`).join('')}</div></div>`;
      sheet.hidden = false;
      const first = sheet.querySelector('.rv-theme.active') || sheet.querySelector('.rv-theme');
      if (first) first.focus({ preventScroll: true });
    };
    doc.addEventListener('click', safe((e) => {
      if (e.target.closest('[data-rv-themes]')) return openSheet();
      if (!sheet || sheet.hidden) return undefined;
      const t = e.target.closest('[data-rv-theme]');
      if (t) { const chip = cats.querySelector(`[data-cat="${t.dataset.rvTheme}"]`); sheet.hidden = true; if (chip) chip.click(); return undefined; }
      if (e.target.closest('[data-rv-close]') || e.target === sheet) sheet.hidden = true;
      return undefined;
    }));
    doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet && !sheet.hidden) sheet.hidden = true; });

    keep(sel, prodChips, { childList: true });
    keep(cats, themes, { childList: true });
    fetch('/img/lifestyle/index.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then(safe((j) => { life = j || {}; if (wrap) wrap.dataset.html = ''; prodChips(); }));
    fetch('/api/library').then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => { lib = j; });
    POD.loadCatalog().then((c) => { catalog = c; }).catch(() => {});
  }

  // ====================================================================== One ready design
  function design() {
    const panel = doc.querySelector('.dp-panel');
    if (!panel) return;
    doc.body.classList.add('rv-dp');
    const strip = $('dp-products');
    const field = strip && strip.closest('.field');
    const came = new URLSearchParams(location.search).get('product');
    let open = !came;
    let on = null;
    // The chosen product in one line ("on: Ceramic mug · change"); the strip of 29 opens on a tap.
    const fold = () => {
      if (!field || !strip.children.length) return;
      const act = strip.querySelector('.dp-product.active');
      if (!act) return;
      if (!on) { on = doc.createElement('div'); on.className = 'rv-on'; field.prepend(on); }
      field.classList.toggle('rv-folded', !open);
      on.hidden = open;
      const img = act.querySelector('img');
      const want = `${img ? `<img alt="" src="${esc(img.getAttribute('src') || '')}">` : ''}<span>${esc(L('على', 'On'))}<b>${esc(act.textContent.trim())}</b></span><button type="button" class="btn btn-sm" data-rv-change>${esc(L('غيّر المنتج', 'Change product'))}</button>`;
      if (on.dataset.html !== want) { on.dataset.html = want; on.innerHTML = want; }
    };
    doc.addEventListener('click', safe((e) => { if (e.target.closest('[data-rv-change]')) { open = true; fold(); const a = strip.querySelector('.active'); if (a) a.scrollIntoView({ block: 'nearest', inline: 'center' }); } }));
    keep(strip, fold, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'src'] });
    // Shipping and how to pay, above the page's own guarantee line; the bar's small line says the shipping.
    POD.loadCatalog().then(safe((catalog) => {
      const guar = panel.querySelector('.guar-line');
      const facts = () => {
        const old = panel.querySelector('.rv-facts');
        const tmp = doc.createElement('div');
        tmp.innerHTML = factsHtml(catalog, { guarantee: false });
        const ul = tmp.firstElementChild;
        if (old) old.replaceWith(ul); else (guar || panel.lastElementChild).before(ul);
      };
      facts();
      doc.addEventListener('pod:langchange', () => later(facts));
      const note = panel.querySelector('.dp-price [data-i18n="design.priceNote"]');
      const amount = $('dp-price');
      const pr = catalog.pricing || {};
      const ship = () => {
        if (!note || !amount) return;
        const v = Number(POD.latinDigits(amount.textContent).replace(/[^\d.]/g, '')) || 0;
        const want = v >= pr.freeShippingOver ? POD.t('delivery.feeFree') : L(`+ شحن ${POD.money(pr.shipping)}`, `+ ${POD.money(pr.shipping)} shipping`);
        if (note.textContent !== want) note.textContent = want;
      };
      keep(amount, ship, { childList: true, characterData: true, subtree: true });
      keep(note, ship, { childList: true, characterData: true, subtree: true });
    })).catch(() => {});
  }

  // ====================================================================== Cart and checkout
  function cart() {
    const form = $('checkout');
    const layout = $('cart-layout');
    if (!form || !layout) return;
    // An empty cart: a second way on.
    const empty = $('empty');
    if (empty && !empty.querySelector('.rv-empty-actions')) {
      const go = empty.querySelector('a.btn');
      const box = doc.createElement('div');
      box.className = 'rv-empty-actions';
      go.before(box);
      box.append(go);
      box.insertAdjacentHTML('beforeend', '<a class="btn" href="/designs" data-i18n="nav.designs"></a>');
      POD.applyI18n(box);
    }
    // The form in two cards: "Delivery details" (fields, delivery speed) and "Your order" (sums, discount code,
    // payment, the ticks, the button, the guarantee). Every element keeps its id and its place in the form.
    if (!form.querySelector('.rv-part')) {
      const details = doc.createElement('div');
      details.className = 'rv-part rv-details';
      const fields = doc.createElement('div');
      fields.className = 'rv-fields';
      const order = doc.createElement('div');
      order.className = 'rv-part rv-order';
      const h2 = form.querySelector(':scope > h2');
      const acct = $('acct-note');
      const dlv = form.querySelector('.delivery-pick');
      const coupon = form.querySelector('.coupon-box');
      const total = form.querySelector('.line.total');
      [...form.querySelectorAll(':scope > .field')].forEach((f) => { if (f.querySelector('#address, #notes, #email') || f.classList.contains('grid-2')) f.classList.add('rv-wide'); fields.append(f); });
      details.append(h2);
      if (acct) details.append(acct);
      details.append(fields, dlv);
      order.append(...form.childNodes);
      form.append(details, order);
      order.insertAdjacentHTML('afterbegin', `<h2 data-i18n="rv.order"></h2>`);
      S['rv.order'] = ['Your order', 'طلبك'];
      if (coupon && total) total.before(coupon);
      POD.applyI18n(order);
      // Delivery notes (optional): one line that opens the field.
      const notes = $('notes');
      const nf = notes && notes.closest('.field');
      if (nf) {
        const d = doc.createElement('details');
        d.className = 'rv-opt rv-wide';
        d.innerHTML = '<summary data-i18n="rv.addNotes"></summary>';
        S['rv.addNotes'] = ['Add a note for the courier (optional)', 'ضيف ملاحظة للمندوب (اختياري)'];
        nf.before(d);
        d.append(nf);
        d.open = Boolean(notes.value);
        notes.addEventListener('change', () => { if (notes.value) d.open = true; });
        setTimeout(() => { if (notes.value) d.open = true; }, 1500);
        POD.applyI18n(d);
      }
      // Free shipping: with the items, not between the total and the payment.
      const free = $('free-note');
      const items = $('items');
      if (free && items) items.after(free);
      // The help under the items: one line that opens.
      const note = $('cart-note');
      if (note && !note.closest('.rv-note')) {
        const d = doc.createElement('details');
        d.className = 'rv-note';
        d.innerHTML = '<summary data-i18n="rv.cartHelp"></summary>';
        S['rv.cartHelp'] = ['Need other sizes, colours or more copies?', 'محتاج مقاسات أو ألوان تانية أو عدد أكتر؟'];
        note.before(d);
        d.append(note);
        note.style.marginTop = '0';
        POD.applyI18n(d);
        new MutationObserver(() => { d.hidden = note.hidden; }).observe(note, { attributes: true, attributeFilter: ['hidden'] });
        d.hidden = note.hidden;
      }
    }
    // Payment: a calm step. The three ways the pages already name become three choices; the amount is said in the
    // box and on the button; the guarantee sits in the same box. (How the money is collected is not shown: the
    // owner's decision. The choice is kept for the order page only.)
    const pay = form.querySelector('.pay-box');
    const btn = $('place-order');
    const totalEl = $('total');
    const METHODS = [['card', 'card', ['Card', 'كارت']], ['vodafone', 'wallet', ['Vodafone Cash', 'فودافون كاش']], ['instapay', 'swap', ['InstaPay', 'إنستاباي']]];
    let method = 'card';
    try { method = sessionStorage.getItem('rv-pay') || 'card'; sessionStorage.setItem('rv-pay', method); } catch (e) { /* not kept */ }
    const payBox = () => {
      if (!pay || !POD.payment.prepayOnly) return;
      pay.classList.add('rv-pay');
      let opts = pay.querySelector('.rv-pay-opts');
      if (!opts) {
        opts = doc.createElement('fieldset');
        opts.className = 'rv-pay-opts';
        pay.append(opts);
        pay.insertAdjacentHTML('beforeend', '<span class="rv-pay-now"></span>');
        const g = doc.createElement('div');
        g.className = 'rv-guar';
        pay.append(g);
        const badge = form.querySelector('.guar-badge');
        if (badge) { badge.setAttribute('target', '_blank'); badge.setAttribute('rel', 'noopener'); g.append(badge); }
        g.insertAdjacentHTML('beforeend', '<ul></ul>');
        opts.addEventListener('change', (e) => { method = e.target.value; try { sessionStorage.setItem('rv-pay', method); } catch (err) { /* not kept */ } });
      }
      const want = `<legend>${esc(L('اختار طريقة الدفع', 'Choose how to pay'))}</legend>${METHODS.map(([id, ic, name]) => `<label class="rv-pay-opt"><input type="radio" name="rv-pay" value="${id}"${method === id ? ' checked' : ''}>${ico(ic)}<span>${esc(isAr() ? name[1] : name[0])}</span></label>`).join('')}`;
      if (opts.dataset.html !== want) { opts.dataset.html = want; opts.innerHTML = want; }
      const sum = (totalEl && totalEl.textContent.trim()) || '';
      const now = pay.querySelector('.rv-pay-now');
      const nowWant = sum ? `${esc(L('هتدفع', 'You pay'))} <b>${esc(sum)}</b> ${esc(L('دلوقتي، ومفيش حاجة للمندوب.', 'now, nothing to the courier.'))}` : '';
      if (now.dataset.html !== nowWant) { now.dataset.html = nowWant; now.innerHTML = nowWant; }
      const ul = pay.querySelector('.rv-guar ul');
      const points = [L('نطبعهالك تاني ببلاش أو ترجعلك فلوسك', 'A free reprint or your money back'), L('خلال 7 أيام من الاستلام', 'Within 7 days of delivery'), L('ومن غير ما ترجّع القطعة', 'Nothing to send back')];
      const pw = points.map((x) => `<li>${esc(x)}</li>`).join('');
      if (ul.dataset.html !== pw) { ul.dataset.html = pw; ul.innerHTML = pw; }
      // (the box's own second line says the same as the amount line now)
      const second = pay.querySelector('span[data-i18n="checkout.codText"]');
      if (second) second.hidden = Boolean(sum);
    };
    const label = () => {
      if (!btn || !totalEl || !POD.payment.prepayOnly) return;
      const sum = totalEl.textContent.trim();
      const plain = [POD.t('checkout.place'), POD.t('cartSel.place', { items: '' }).replace(/\s*\(\s*\)\s*$/, '')];
      const cur = btn.textContent.trim();
      if (!sum || btn.disabled) return;
      const want = L(`ادفع ${sum} وأكّد الطلب`, `Pay ${sum} and place order`);
      if (cur !== want && (plain.some((x) => cur.startsWith(x)) || /^(ادفع|Pay )/.test(cur))) btn.textContent = want;
    };
    keep(totalEl, () => { payBox(); label(); }, { childList: true, characterData: true, subtree: true });
    keep(btn, label, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });

    // Items: a ready design's proof is one green line (nothing of hers to check).
    const items = $('items');
    keep(items, () => {
      const ready = `✓ ${POD.t('proof.readyDesign')}`;
      items.querySelectorAll('.cart-proof').forEach((el) => {
        const tag = el.querySelector('.cart-proof-ok');
        el.classList.toggle('rv-ready', Boolean(tag && tag.textContent.trim() === ready && el.querySelector('.proof-short')));
      });
    }, { childList: true, subtree: true });

    // The bar at the bottom of a phone: it says the total includes shipping, and it stays through the form
    // (it goes only while the order button itself is on screen).
    const bar = $('cart-bar');
    const lbl = bar && bar.querySelector('[data-i18n="checkout.total"]');
    if (lbl) { lbl.dataset.i18n = 'rv.barTotal'; lbl.textContent = POD.t('rv.barTotal'); }
    let btnSeen = false;
    const showBar = safe(() => {
      const has = !layout.hidden;
      doc.body.classList.toggle('rv-checkout', has);
      if (!bar) return;
      const want = has && !btnSeen;
      if (bar.hidden === want) bar.hidden = !want;
      doc.body.classList.toggle('has-cart-bar', want && getComputedStyle(bar).display !== 'none');
    });
    if (bar && btn && 'IntersectionObserver' in window) {
      new IntersectionObserver((en) => { btnSeen = en.some((x) => x.isIntersecting); showBar(); }).observe(btn);
      new MutationObserver(showBar).observe(bar, { attributes: true, attributeFilter: ['hidden'] });
    }
    new MutationObserver(showBar).observe(layout, { attributes: true, attributeFilter: ['hidden'] });
    showBar();
  }

  // ====================================================================== Order page
  function order() {
    const content = $('content');
    if (!content || path !== '/order') return;
    let method = '';
    try { method = sessionStorage.getItem('rv-pay') || ''; } catch (e) { /* not kept */ }
    const NAMES = { card: ['Card', 'كارت'], vodafone: ['Vodafone Cash', 'فودافون كاش'], instapay: ['InstaPay', 'إنستاباي'] };
    keep(content, () => {
      const placed = content.querySelector('.placed');
      doc.body.classList.toggle('rv-new', Boolean(placed));
      // "Save your orders" comes right under the box, not last.
      const offer = $('acct-offer-slot') || content.querySelector('.acct-offer');
      const head = content.querySelector('.page-head');
      if (placed && offer && head && head.nextElementSibling !== offer) head.after(offer);
      if (!placed || placed.querySelector('.rv-status')) return;
      // The thank-you box as a status card: payment first, then what happens next, the delivery day, the guarantee.
      const prepay = POD.payment.prepayOnly;
      const sumB = placed.querySelector('.placed-sum b');
      const dlv = placed.querySelector('.dlv-top');
      const hint = content.querySelector('.track-hint');
      const keepP = [...placed.querySelectorAll(':scope > p')].find((x) => !x.classList.length);
      const ul = doc.createElement('ul');
      ul.className = 'rv-status';
      const total = sumB ? sumB.textContent.trim() : '';
      const m = NAMES[method];
      const next = hint ? hint.textContent.replace(/^[^:：]*[:：]\s*/, '').trim() : '';
      ul.innerHTML = `
        ${prepay ? `<li>${ico('card')}<div><b>${esc(POD.t('order.payCod', { amount: total }))}${m ? `<span class="rv-chip">${esc(isAr() ? m[1] : m[0])}</span>` : ''}</b>${esc(POD.t('checkout.codText'))}<span class="rv-pay-wait">${esc(L('مكان حالة الدفع والخطوة المطلوبة (هتتحدد مع صاحب الموقع)', 'Place for the payment’s state and the next step (the owner’s decision)'))}</span></div></li>` : ''}
        ${next ? `<li>${ico('printer')}<div><b>${esc(L('اللي جاي', 'What happens next'))}</b>${esc(next)}</div></li>` : ''}
        ${dlv ? `<li>${ico('truck')}<div><b>${esc(dlv.textContent.trim())}</b></div></li>` : ''}
        ${prepay ? `<li class="rv-st-guar">${ico('shield')}<div><b>${esc(POD.t('guar.badge'))}</b>${esc(POD.t('guar.badgeText'))} · <a href="/guarantee">${esc(POD.t('guar.more'))}</a></div></li>` : ''}`;
      if (dlv) dlv.hidden = true;
      (placed.querySelector('.placed-sum') || placed.firstElementChild).after(ul);
      if (keepP) keepP.classList.add('rv-keep');
    }, { childList: true, subtree: true });
  }

  // ---------- Start ----------
  later(() => {
    header();
    searchPlus();
    emojiWatch.observe(doc.body, { childList: true, subtree: true, characterData: true });
    deEmoji(doc.body);
    if (path === '/' || path === '/index') home();
    if (path === '/product') product();
    if (path === '/designs') designs();
    if (path === '/design') design();
    if (path === '/cart') cart();
    if (path === '/order') order();
  });
}
