/*
 * «نفس التصميم على منتجات تانية»: one design on more products (owner's approved journey, 29 Nov 2026: issue #73,
 * stages B and C; pictures in docs/uiux/multi-product-2026-11-29 on the UI/UX branch; the main chat's review of
 * 29 Nov folded in).
 *
 * Editor (public/editor.html): a button under Add to cart (new designs and cart items only: never a new version for
 * an order, the team's edit, or a design with a name list) opens the product sheet:
 *   step 2 "choose": the design fitted on each product the way a product switch fits it (from the design as first
 *     placed: window.POD_EDITOR_MORE.design()), «مقترحة» first, then the shop's categories, then «الكل»; tick up to
 *     ten; each card runs the editor's own checks on the fitted design (a cut that falls apart, a photo that would
 *     print blurry, text too small, too close to the edge): a card that fails says «محتاج تظبيط: …» with
 *     «ظبّطه في المحرر» instead of a tick; laser engraving says «حفر بلون واحد», a one-sided product «الوش بس».
 *   step 3 "check": the product being designed first («اللي بتصممه دلوقتي», new designs only, added through the
 *     editor's own Add to cart so nothing of it is lost), then each product with a bigger picture, its colour, its
 *     size (clothes must pick one) and its options, «شيل», three notes, «ضيف N للسلة».
 * Each product is saved as Add to cart saves one (POST /api/designs, its files, /complete, a cart entry of its own),
 * one at a time with the progress in the sheet; one that fails is named and can be tried again, the others stay in
 * the cart. The server needs nothing new, and nothing depends on how the order is paid.
 *
 * Cart (public/cart.html): the entries added together carry one group id (`moreGroup`): one line over them while two
 * or more remain, a toast with «تراجع» (Undo takes out exactly the entries just added), «حطّ تصميمك كمان على» under an
 * item just added (/cart?added=1), and the "⋯" menu's «على منتج تاني» opens the same sheet on the cart page. The
 * drawing scripts (Fabric and the renderer) load only when the suggestions or the sheet are shown.
 *
 * Words: js/i18n-more-products.js. Look: css/more-products.css (the shop's own buttons, chips and colours).
 */
(function () {
  'use strict';
  if (!window.POD) return;
  const { t, tr, esc } = POD;
  const money = (n) => POD.money(n);

  /** «مقترحة»: the owner's fixed list (29 Nov, birthday designs; every design uses it until he approves others). */
  const SUGGESTED = ['mug', 'cushion', 'tote', 'poster', 'tshirt', 'notebook', 'bottle', 'keychain'];
  /** Lanterns: their print is a small name plaque, not a place for a design (main chat, 29 Nov). */
  const LEFT_OUT = new Set(['familyfanous', 'arabesquelantern', 'mashrabiyalantern', 'mihrablantern']);
  /** At most this many in one go: the shop takes 30 new designs per 10 minutes from one visitor. */
  const MAX = 10;
  const EMB = 'emb';
  const CUR = '__current';
  const PIC_MULT = 0.7; // small pictures: light on a phone
  const ICON = '<svg class="mp-ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><path d="M17 13v8M13 17h8"/></svg>';
  const onEditor = document.body && document.body.classList.contains('editor-page');
  const ar = () => POD.lang === 'ar';
  const inkFor = (hex) => (POD.luminance(hex) < 0.45 ? '#ffffff' : '#16181d');
  const lc = (c) => (typeof c === 'string' ? c.toLowerCase() : c);
  const isText = (o) => o && (o.type === 'i-text' || o.type === 'text' || o.type === 'textbox');
  const isSticker = (o) => o && typeof o.name === 'string' && o.name.startsWith('sticker:');
  const idle = () => new Promise((r) => setTimeout(r, 16));
  const sel = (attr, v) => `[${attr}="${CSS.escape(v)}"]`;

  // ---------- The drawing scripts, loaded once when first needed ----------
  const SCRIPTS = [
    ['/vendor/fabric-5.3.0.min.js', () => window.fabric],
    ['/js/fabric-ext.js', () => window.POD_FX],
    ['/js/templates.js', () => window.POD_DESIGN],
    ['/js/stickers.js', () => window.POD_STICKERS],
    ['/js/photo-mockups.js', () => window.POD_PHOTOS],
    ['/js/layers.js', () => window.POD_LAYERS],
    ['/js/design-render.js', () => window.POD_RENDER],
    ['/js/fit-design.js', () => window.POD_FIT],
  ];
  let heavy = null;
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = () => resolve();
      el.onerror = () => reject(new Error(t('msg.network')));
      document.head.appendChild(el);
    });
  }
  function loadHeavy() {
    if (!heavy) {
      heavy = (async () => {
        for (const [src, has] of SCRIPTS) if (!has()) await loadScript(src);
      })().catch((e) => { heavy = null; throw e; });
    }
    return heavy;
  }

  // ---------- Products ----------
  let catalog = null;
  async function shop() {
    if (!catalog) catalog = await POD.loadCatalog();
    return catalog;
  }
  const productOf = (id) => ((catalog && catalog.products) || []).find((p) => p.id === id) || null;
  const pickableColours = (p) => (p.colors || []).filter((c) => POD.colorOk(p, c));
  const pickableSizes = (p, colorId) => (p.sizes || []).filter((z) => POD.sizeOk(p, colorId, z));
  /** Clothes: a size must be picked (as the editor's «أنهي مقاس؟»); other products start on their first size. */
  const mustPickSize = (p) => p.category === 'apparel' && (p.sizes || []).length > 1;
  const defaultSize = (p, colorId) => (pickableSizes(p, colorId)[0] || POD.firstPick(p.sizes) || {}).id;

  /** A place for the customer's details the shop's designs use ({Name}, {الاسم}…): a name list (one design, many names). */
  function hasShopField(text) {
    const key = (tok) => String(tok).slice(1, -1).trim().replace(/\s+/g, ' ').toLowerCase();
    const shopKeys = new Set(((catalog && catalog.fields) || []).map(key));
    return [...String(text || '').matchAll(/\{\s*[\p{L}\p{N}_][^{}\n]{0,39}\}/gu)].some((m) => shopKeys.has(key(m[0])));
  }
  const usesNameList = (designs) => Object.values(designs || {}).some((list) => Array.isArray(list) && list.some((o) => isText(o) && hasShopField(o.text)));

  /** What a second printed side adds to one piece (as the editor's sidePrice). */
  function sidePrice(p, size) {
    const perSide = p.extraSidePrice != null ? p.extraSidePrice : ((catalog && catalog.pricing && catalog.pricing.extraSide) || 0);
    if (size && size.pack && size.surcharge < 0 && p.basePrice > 0 && perSide > 0) return Math.max(1, Math.round((perSide * Math.max(0, p.basePrice + size.surcharge)) / p.basePrice));
    return perSide;
  }
  const choiceOf = (opt, options) => opt.choices.find((c) => c.id === (options || {})[opt.id]) || opt.choices[0];
  const choicePrice = (choice, sizeId) => (typeof choice.price === 'number' ? choice.price : (choice.price && choice.price[sizeId]) || 0);
  /** One piece as the editor prices it: the size, a second printed side, embroidery, the options (their defaults). */
  function unitPrice(p, sizeId, D, options) {
    const size = (p.sizes || []).find((z) => z.id === sizeId) || POD.firstPick(p.sizes) || { surcharge: 0 };
    const m = mapping(D, p);
    const printed = p.extraSidePrice === 0 ? Math.min(1, m.pairs.size) : m.pairs.size;
    const n = printed + (m.emb ? 1 : 0);
    const opts = (p.options || []).reduce((s, opt) => s + choicePrice(choiceOf(opt, options), size.id), 0);
    return p.basePrice + (size.surcharge || 0) + Math.max(0, n - 1) * sidePrice(p, size) + (m.emb ? (p.embroidery.surcharge || 0) : 0) + opts;
  }

  /**
   * Which of the design's sides goes on which side of the product, as a product switch in the editor does: sides of
   * the same name first (a T-shirt's back stays the hoodie's back), then in order. A product with one side takes the
   * front («الوش بس»). A pair whose second piece costs nothing (couple mugs) gets a one-sided design on both pieces,
   * as from the ready-design page.
   */
  function mapping(D, p) {
    const src = productOf(D.productId);
    const order = src ? src.sides.map((s) => s.id).filter((id) => D.sides[id]) : Object.keys(D.sides);
    for (const id of Object.keys(D.sides)) if (!order.includes(id)) order.push(id);
    const pending = order.slice();
    const pairs = new Map();
    const sameNames = order.length > 0 && (src ? src.sides.length : order.length) > 1 && p.sides.length > 1;
    for (const s of p.sides) {
      if (sameNames && pending.includes(s.id)) {
        pairs.set(s.id, s.id);
        pending.splice(pending.indexOf(s.id), 1);
      }
    }
    for (const s of p.sides) if (!pairs.has(s.id) && pending.length) pairs.set(s.id, pending.shift());
    if (p.extraSidePrice === 0 && p.sides.length > 1 && order.length === 1) for (const s of p.sides) pairs.set(s.id, order[0]);
    return { pairs, lost: pending, emb: D.embroidery && p.embroidery ? D.embroidery : null };
  }

  /**
   * Products the design can go on. Left out: books and booklets (`paged`), photo prints, fabric by the metre, plain
   * items, lanterns (a name plaque), layered wall art; for an embroidered design, products without embroidery; for
   * licensed art, products outside its licence (src/licensed.js, via the design's own list).
   */
  function canTake(D, p) {
    if (!p || p.id === D.now.productId) return false;
    if (p.kind || p.paged || p.pattern || p.blank || p.nameplate || LEFT_OUT.has(p.id)) return false;
    if (p.category === 'photos' || p.category === 'kids' || p.id === 'dtfsheet') return false;
    if (p.laser && Array.isArray(p.laser.layers) && p.laser.layers.length) return false;
    if (!Array.isArray(p.sides) || !p.sides.length || !pickableColours(p).length) return false;
    if (D.embroidery && !p.embroidery) return false;
    if (!Object.keys(D.sides).length && !D.embroidery) return false;
    if (D.licensed) return Array.isArray(D.licensedProducts) && D.licensedProducts.includes(p.id);
    return true;
  }

  /** The colour a product starts on: one the design shows up on (dark text never starts on a black hoodie). */
  function startColour(D, p) {
    const list = pickableColours(p);
    // (The colour the design was made on, not one a product switch fell back to: #97.)
    const same = list.find((c) => c.id === (D.colorId || D.now.colorId));
    if (p.laser) return (same || list[0]).id;
    const shows = (c) => inkFor(p.surface || c.hex) === D.ink;
    return ((same && shows(same) && same) || list.find((c) => c.id === 'white' && shows(c)) || list.find(shows) || list[0]).id;
  }
  /** Text and shapes in the design's default ink follow the colour, as the editor's swapInk (never licensed art or laser). */
  function inked(D, p, colour, objects) {
    const to = inkFor(p.surface || colour.hex);
    if (D.licensed || p.laser || to === D.ink) return objects;
    const from = lc(D.ink);
    return objects.map((o) => {
      const x = { ...o };
      if (lc(o.fill) === from) x.fill = to;
      if (lc(o.stroke) === from) x.stroke = to;
      return x;
    });
  }
  /** The embroidery spot as a side the renderer can draw (as the editor's sideDef for its embroidery layer). */
  function embSide(p) {
    const e = p.embroidery;
    const host = p.sides.find((s) => s.id === e.side) || p.sides[0];
    return { ...host, id: EMB, host: host.id, name: { en: `${host.name.en} embroidery`, ar: `تطريز ${host.name.ar}` }, printArea: { ...e.area }, printWidthIn: e.widthIn, printHeightIn: e.heightIn, bleedIn: 0, safeIn: 0.06 };
  }
  /** The renderer's canvas for one side of a product, the design fitted from where it was first placed. */
  function stageFor(D, p, sideId, colorId, sizeId, options) {
    const R = window.POD_RENDER;
    const colour = p.colors.find((c) => c.id === colorId) || pickableColours(p)[0];
    const m = mapping(D, p);
    // Sized by the design's own outline, as the editor's product switch does (js/fit-design.js, #97): the renderer then
    // places it as it is (the same area in and out).
    const F = window.POD_FIT;
    if (sideId === EMB) {
      const to = { ...p.embroidery.area };
      return R.stage({ objects: F.fit(inked(D, p, colour, m.emb.objects), m.emb.area, to), area: to }, p, embSide(p), colour, null);
    }
    const src = D.sides[m.pairs.get(sideId)];
    const side = p.sides.find((s) => s.id === sideId);
    const to = sizeId ? POD.sizedArea(p, side, sizeId) : side.printArea;
    return R.stage({ objects: F.fit(inked(D, p, colour, src.objects), src.area, to), area: { x: to.x, y: to.y, w: to.w, h: to.h } }, p, side, colour, sizeId, { options: options || {} });
  }
  /** The sides a product gets, print sides first (the side shown on its picture first). */
  function targetSides(D, p) {
    const m = mapping(D, p);
    return [...p.sides.filter((s) => m.pairs.has(s.id)).map((s) => s.id), ...(m.emb ? [EMB] : [])];
  }

  // ---------- The editor's checks, run on the fitted design ----------
  /** A cut that must come out in one piece: how many pieces (counted on a small picture, as the editor's measureCut). */
  function cutPieces(st) {
    const L = st.product.laser;
    if (!L || L.kind !== 'cut' || L.pieces !== 'one') return 0;
    const r = st.R.trim;
    const k = Math.min(1.5, 260 / r.w);
    const full = window.POD_RENDER.designLayer(st, k, r);
    const w = Math.max(1, Math.round(r.w * k));
    const h = Math.max(1, Math.round(r.h * k));
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(full, Math.round(r.x * k), Math.round(r.y * k), w, h, 0, 0, w, h);
    const a = g.getImageData(0, 0, w, h).data;
    const seen = new Uint8Array(w * h);
    const stack = [];
    let pieces = 0;
    for (let i = 0; i < w * h; i++) {
      if (seen[i] || a[i * 4 + 3] < 128) continue;
      let size = 0;
      stack.push(i);
      seen[i] = 1;
      while (stack.length) {
        const j = stack.pop();
        size++;
        const x = j % w;
        const y = (j - x) / w;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
            const n = ny * w + nx;
            if (!seen[n] && a[n * 4 + 3] >= 128) { seen[n] = 1; stack.push(n); }
          }
        }
      }
      if (size > 3) pieces++;
    }
    return pieces;
  }
  /**
   * The editor's checkIssues on one side: photos below the print size's DPI, text too small to read (under 6 pt),
   * text or stickers past the safe zone and anything crossing the edge. Gives { fail, checks } (checks: as the editor
   * keeps them with the design).
   */
  function checkSide(st) {
    const s = st.side;
    const R = st.R;
    const sf = (s.safeIn || 0) * R.u;
    const safe = { x: R.trim.x + sf, y: R.trim.y + sf, w: R.trim.w - 2 * sf, h: R.trim.h - 2 * sf };
    const edge = R.b ? R.bleed : R.trim;
    const longIn = Math.max(s.printWidthIn, (s.printWidthIn * s.printArea.h) / s.printArea.w);
    const lim = longIn > 48 ? { fail: 40, warn: 60 } : longIn > 24 ? { fail: 72, warn: 110 } : { fail: 100, warn: 150 };
    const checks = [];
    let fail = null;
    const worse = (f) => { if (!fail) fail = f; };
    for (const o of st.objects) {
      if (!o || o.visible === false) continue;
      o.setCoords();
      const r = o.getBoundingRect(true, true);
      const covers = r.left <= R.trim.x + 1 && r.top <= R.trim.y + 1 && r.left + r.width >= R.trim.x + R.trim.w - 1 && r.top + r.height >= R.trim.y + R.trim.h - 1;
      const outside = r.left > edge.x + edge.w || r.left + r.width < edge.x || r.top > edge.y + edge.h || r.top + r.height < edge.y;
      if (outside) continue;
      const cut = r.left < edge.x - 0.5 || r.top < edge.y - 0.5 || r.left + r.width > edge.x + edge.w + 0.5 || r.top + r.height > edge.y + edge.h + 0.5;
      const unsafe = r.left < safe.x - 0.5 || r.top < safe.y - 0.5 || r.left + r.width > safe.x + safe.w + 0.5 || r.top + r.height > safe.y + safe.h + 0.5;
      if ((cut && !covers) || (!cut && (isText(o) || isSticker(o)) && unsafe)) worse({ key: 'edge' });
      if (o.type === 'image' && o.width && !o.pdfSrc) {
        const widthIn = ((o.width * Math.abs(o.scaleX || 1)) / s.printArea.w) * s.printWidthIn;
        const el = o.printSrc && Array.isArray(o.printPx) && (o._originalElement || (o.getElement && o.getElement()));
        const copyW = el ? el.naturalWidth || el.width : 0;
        let px = copyW && o.printPx[0] > copyW ? (o.width * o.printPx[0]) / copyW : o.width;
        if (typeof o.photoShare === 'number' && o.photoShare > 0 && o.photoShare < 1) px = Math.min(px, o.width * o.photoShare);
        const dpi = Math.round(px / widthIn);
        if (dpi < lim.warn) checks.push({ id: 'lowResImage', level: dpi < lim.fail ? 'fail' : 'warn', side: s.id, params: { name: String(o.name || '').slice(0, 60), dpi } });
        if (dpi < lim.fail) fail = fail && fail.key !== 'edge' ? fail : { key: 'blurry' };
      }
      if (isText(o) && R.u) {
        const pt = Math.round(((o.fontSize * Math.abs(o.scaleY || 1)) / R.u) * 72 * 0.7);
        if (pt < 6) {
          checks.push({ id: 'tinyText', level: 'warn', side: s.id, params: { name: String(o.text || '').slice(0, 60), pt } });
          if (!fail || fail.key === 'edge') fail = { key: 'tiny' };
        }
      }
    }
    return { fail, checks };
  }
  const failText = (f) => (f.key === 'cut' ? POD.plural('mp.cutPieces', f.n) : t(`mp.reason.${f.key}`));

  // ---------- Pictures (one at a time, small, cached per product, colour and size) ----------
  const pics = new Map(); // key -> Promise<{ url, fail, checks }>
  let queue = Promise.resolve();
  let designKey = 0;
  const picKey = (D, p, colorId, sizeId, options) => `${D.key}|${p.id}|${colorId}|${sizeId || ''}|${options ? JSON.stringify(options) : ''}`;
  const imgsFor = (key) => [...document.querySelectorAll('img[data-mp-pic]')].filter((img) => img.dataset.mpPic === key);
  /** `lazy`: drawn only if a picture for it is still on the page when its turn comes (a card scrolled past is skipped). */
  function picture(D, p, colorId, sizeId, { options = null, lazy = false } = {}) {
    const key = picKey(D, p, colorId, sizeId, options);
    if (!pics.has(key)) {
      const job = queue.then(async () => {
        if (lazy && !imgsFor(key).length) throw Object.assign(new Error('skipped'), { skipped: true });
        await loadHeavy();
        await idle(); // (the page answers taps between pictures)
        const sides = targetSides(D, p);
        let url = '';
        let fail = null;
        const checks = [];
        for (const sid of sides) {
          const st = await stageFor(D, p, sid, colorId, sid === EMB ? null : sizeId, options);
          if (sid === sides[0]) {
            const cv = await window.POD_RENDER.productPicture(st, PIC_MULT);
            const blob = await new Promise((r) => cv.toBlob(r, 'image/webp', 0.86));
            url = blob ? URL.createObjectURL(blob) : cv.toDataURL();
          }
          await idle();
          const pieces = sid === EMB ? 0 : cutPieces(st);
          if (pieces > 1) fail = { key: 'cut', n: pieces };
          const c = checkSide(st);
          checks.push(...c.checks);
          if (!fail && c.fail) fail = c.fail;
        }
        return { url, fail, checks };
      });
      queue = job.catch(() => {});
      pics.set(key, job);
      job.catch(() => pics.delete(key));
    }
    return pics.get(key);
  }
  function paint(key, url) {
    for (const img of imgsFor(key)) if (img.getAttribute('src') !== url) img.src = url;
  }
  const plainPic = (p, colorId) => POD.productPicture(p, p.colors.find((c) => c.id === colorId));

  // ---------- The sheet ----------
  const S = { open: false };
  let veil = null;
  function shell() {
    if (veil) return veil;
    veil = document.createElement('div');
    veil.className = 'mp-veil';
    veil.id = 'mp-sheet';
    veil.hidden = true;
    veil.innerHTML = `<div class="mp-sheet" role="dialog" aria-modal="true" aria-labelledby="mp-h" tabindex="-1">
      <div class="mp-head"><button type="button" class="mp-iconbtn mp-back" hidden></button><div class="mp-titles"><h2 id="mp-h"></h2><p id="mp-sub"></p></div><button type="button" class="mp-iconbtn mp-x"><span aria-hidden="true">✕</span></button></div>
      <div class="mp-body"></div><div class="mp-foot"></div></div>`;
    document.body.appendChild(veil);
    veil.addEventListener('click', onSheetClick);
    veil.addEventListener('keydown', onSheetKey);
    document.addEventListener('pod:langchange', () => { if (S.open) draw(); });
    // The phone's Back closes the sheet (a step of its own in the history), not the page under it.
    window.addEventListener('popstate', () => {
      if (!S.open) return;
      if (S.busy) {
        pushStep();
        return;
      }
      S.pushed = false;
      closeSheet();
    });
    return veil;
  }
  const $s = (q) => veil.querySelector(q);
  function pushStep() {
    try {
      history.pushState({ mpSheet: 1 }, '');
      S.pushed = true;
    } catch (e) { /* (no history: Esc and ✕ still close it) */ }
  }

  /**
   * Open the sheet for a design (the editor's POD_EDITOR_MORE.design(), or one read from a cart item).
   * `opts.pick`: a product ticked already, opened at the check step (the cart's «+ ضيف»).
   */
  async function openSheet(D, opts = {}) {
    await shop();
    D.key = D.key || `d${++designKey}`;
    const list = catalog.products.filter((p) => canTake(D, p));
    S.D = D;
    S.list = list;
    S.where = opts.where || (onEditor ? 'editor' : 'cart');
    S.source = opts.source || null;
    S.step = 2;
    S.chip = list.some((p) => SUGGESTED.includes(p.id)) ? 'suggested' : 'all';
    S.picked = new Map();
    S.cards = new Map(); // product id -> its card's check, once drawn
    S.group = null;
    S.busy = false;
    S.cur = null;
    // A new design in the editor: the product being designed goes in too (through the editor's own Add to cart).
    const now = productOf(D.now.productId);
    if (S.where === 'editor' && D.mode === 'new' && now) {
      const picked = Boolean(D.sizePicked) || !mustPickSize(now);
      S.cur = { on: true, p: now, colorId: D.now.colorId, sizeId: picked ? D.now.sizeId : null, fixedSize: picked };
    }
    S.opener = document.activeElement;
    S.open = true;
    shell().hidden = false;
    document.documentElement.classList.add('mp-open');
    pushStep();
    if (opts.pick && list.some((p) => p.id === opts.pick)) {
      tick(opts.pick, true);
      S.step = 3;
    }
    draw();
    $s('.mp-x').focus();
    loadHeavy().catch((e) => POD.toast(e.message, 'error'));
  }
  /** Close it; resolves once the history step it added is gone too. */
  function closeSheet() {
    if (!S.open || S.busy) return Promise.resolve();
    S.open = false;
    veil.hidden = true;
    document.documentElement.classList.remove('mp-open');
    if (S.observer) S.observer.disconnect();
    if (S.opener && S.opener.isConnected && S.opener.focus) S.opener.focus({ preventScroll: true });
    if (!S.pushed) return Promise.resolve();
    S.pushed = false;
    return new Promise((resolve) => {
      let done = false;
      const end = () => {
        if (done) return;
        done = true;
        window.removeEventListener('popstate', end);
        resolve();
      };
      window.addEventListener('popstate', end);
      history.back();
      setTimeout(end, 700);
    });
  }

  const total = () => S.picked.size + (S.cur && S.cur.on ? 1 : 0);
  function tick(pid, on) {
    const p = productOf(pid);
    if (!p) return false;
    if (on) {
      if (total() >= MAX) {
        POD.toast(t('mp.max', { n: POD.num(MAX) }), 'error');
        return false;
      }
      const colorId = startColour(S.D, p);
      S.picked.set(pid, { colorId, sizeId: mustPickSize(p) ? null : defaultSize(p, colorId), options: {} });
    } else S.picked.delete(pid);
    return true;
  }
  /** A product's price as it would be added (clothes without a size yet: at their first size). */
  const priceOf = (p, pick) => unitPrice(p, (pick && pick.sizeId) || defaultSize(p, pick ? pick.colorId : startColour(S.D, p)), S.D, pick && pick.options);
  const curPrice = () => unitPrice(S.cur.p, S.cur.sizeId || defaultSize(S.cur.p, S.cur.colorId), S.D);
  /** The check of a product as it would be added (its colour, size and options), once drawn. */
  const resultOf = (p, pick) => S.results && S.results.get(picKey(S.D, p, pick.colorId, pick.sizeId || defaultSize(p, pick.colorId), pick.options));
  const blockedRow = (pid) => {
    const r = resultOf(productOf(pid), S.picked.get(pid));
    return Boolean(r && r.fail);
  };
  const addable = () => [...S.picked].filter(([pid]) => !blockedRow(pid));
  const sumOf = (rows, withCur) => rows.reduce((s, [pid, pick]) => s + priceOf(productOf(pid), pick), 0) + (withCur && S.cur && S.cur.on ? curPrice() : 0);
  const countText = (n) => POD.plural('mp.picked', n);

  function draw() {
    $s('.mp-back').hidden = S.step !== 3;
    $s('.mp-back').innerHTML = `<span aria-hidden="true">${ar() ? '→' : '←'}</span>`;
    $s('.mp-back').setAttribute('aria-label', t('mp.back'));
    $s('.mp-x').setAttribute('aria-label', t('mp.close'));
    $s('.mp-sheet').dataset.step = String(S.step);
    if (S.step === 2) {
      $s('#mp-h').textContent = t('mp.title');
      $s('#mp-sub').textContent = t('mp.sub');
      drawPick();
    } else {
      $s('#mp-h').textContent = t('mp.reviewTitle');
      $s('#mp-sub').textContent = t('mp.reviewSub');
      drawReview();
    }
  }

  function chipsFor() {
    const out = [];
    if (S.list.some((p) => SUGGESTED.includes(p.id))) out.push(['suggested', t('mp.suggested')]);
    for (const c of catalog.categories || []) if (S.list.some((p) => p.category === c.id)) out.push([c.id, tr(c.name)]);
    out.push(['all', t('mp.all')]);
    return out;
  }
  function shown() {
    if (S.chip === 'suggested') return SUGGESTED.map(productOf).filter((p) => p && S.list.includes(p));
    if (S.chip === 'all') return S.list;
    return S.list.filter((p) => p.category === S.chip);
  }
  function fromStrip(D) {
    const p = productOf(D.now.productId);
    const c = p && p.colors.find((x) => x.id === D.now.colorId);
    const madeOn = p ? (c ? t('mp.madeOn', { product: tr(p.name), colour: tr(c.name) }) : t('mp.madeOn', { product: tr(p.name), colour: '' }).replace(/[،,]\s*$/, '')) : '';
    const key = p && !D.preview ? picKey(D, p, D.now.colorId, D.now.sizeId) : '';
    const pic = D.preview || (p ? plainPic(p, D.now.colorId) : '');
    return `<div class="mp-from"><img alt="" src="${esc(pic)}"${key ? ` data-mp-pic="${esc(key)}"` : ''}><div><b>${esc(t('mp.yours'))}</b><span>${esc(madeOn)}</span></div></div>`;
  }
  function tags(p) {
    const out = [];
    if (p.laser && p.laser.kind !== 'cut') out.push(t('mp.oneTone'));
    if (mapping(S.D, p).lost.length) out.push(t('mp.frontOnly'));
    return out.map((x) => `<span class="mp-tag">${esc(x)}</span>`).join('');
  }
  function card(p) {
    const D = S.D;
    const on = S.picked.has(p.id);
    const info = S.cards.get(p.id);
    const colorId = startColour(D, p);
    const key = picKey(D, p, colorId, defaultSize(p, colorId));
    const fail = info && info.fail;
    const pic = `<span class="mp-pic"><img alt="" data-mp-pic="${esc(key)}" src="${esc(plainPic(p, colorId))}">${fail ? '' : '<span class="mp-check" aria-hidden="true"></span>'}</span>`;
    const head = `<span class="mp-name">${esc(tr(p.name))}</span><span class="mp-price">${esc(money(priceOf(p, null)))}</span>`;
    if (fail) {
      return `<div class="mp-card needs" role="group" aria-label="${esc(tr(p.name))}" data-card="${esc(p.id)}">${pic}${head}${tags(p)}
        <p class="mp-needs">${esc(t('mp.needs', { reason: failText(fail) }))}</p>
        <button type="button" class="btn mp-adjust" data-adjust="${esc(p.id)}">${esc(t('mp.adjust'))}</button></div>`;
    }
    return `<button type="button" class="mp-card${on ? ' on' : ''}" role="checkbox" aria-checked="${on}" data-card="${esc(p.id)}" data-tick="${esc(p.id)}">${pic}${head}${tags(p)}</button>`;
  }
  function drawPick() {
    const D = S.D;
    const items = shown();
    $s('.mp-body').innerHTML = `${fromStrip(D)}
      <div class="mp-chips" role="tablist" aria-label="${esc(t('mp.chips'))}">${chipsFor().map(([id, name]) => `<button type="button" class="chip${S.chip === id ? ' active' : ''}" role="tab" aria-selected="${S.chip === id}" data-chip="${esc(id)}">${esc(name)}</button>`).join('')}</div>
      ${items.length ? `<div class="mp-grid">${items.map(card).join('')}</div>` : `<p class="muted mp-none">${esc(t('mp.none'))}</p>`}`;
    drawPickFoot();
    const p = productOf(D.now.productId);
    if (p && !D.preview && targetSides(D, p).length) picture(D, p, D.now.colorId, D.now.sizeId).then((r) => paint(picKey(D, p, D.now.colorId, D.now.sizeId), r.url), () => {});
    watchCards();
  }
  function drawPickFoot() {
    // (With the product being designed counted in, once something else is ticked.)
    const n = S.picked.size ? total() : 0;
    $s('.mp-foot').innerHTML = `<div class="mp-sum" aria-live="polite">${n ? `<b>${esc(countText(n))}</b><span>${esc(money(sumOf([...S.picked], true)))}</span>` : `<span>${esc(t('mp.pickNone'))}</span>`}</div>
      <button type="button" class="btn btn-primary btn-lg mp-go" data-go="3"${S.picked.size ? '' : ' disabled'}>${esc(t('mp.next'))}</button>`;
  }
  /** The cards' pictures and checks, only for cards in sight (and just below), one at a time. */
  function watchCards() {
    if (S.observer) S.observer.disconnect();
    const body = $s('.mp-body');
    const want = (el) => {
      const p = productOf(el.dataset.card);
      if (!p || el.dataset.mpAsked) return;
      el.dataset.mpAsked = '1';
      const D = S.D;
      const colorId = startColour(D, p);
      const sizeId = defaultSize(p, colorId);
      picture(D, p, colorId, sizeId, { lazy: true }).then((r) => {
        paint(picKey(D, p, colorId, sizeId), r.url);
        if (S.D !== D) return;
        const had = S.cards.has(p.id);
        S.cards.set(p.id, { fail: r.fail });
        if (!had && r.fail) {
          S.picked.delete(p.id);
          if (S.open && S.step === 2) redrawCard(p);
        }
      }, (e) => { if (e && e.skipped) delete el.dataset.mpAsked; });
    };
    if (!('IntersectionObserver' in window)) {
      body.querySelectorAll('[data-card]').forEach(want);
      return;
    }
    S.observer = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) want(e.target); }), { root: body, rootMargin: '120px' });
    body.querySelectorAll('[data-card]').forEach((el) => S.observer.observe(el));
  }
  function redrawCard(p) {
    const el = veil.querySelector(`[data-card]${sel('data-card', p.id)}`);
    if (!el) return;
    const had = document.activeElement === el;
    const tmp = document.createElement('div');
    tmp.innerHTML = card(p).trim();
    const fresh = tmp.firstElementChild;
    fresh.dataset.mpAsked = '1';
    el.replaceWith(fresh);
    const colorId = startColour(S.D, p);
    const key = picKey(S.D, p, colorId, defaultSize(p, colorId));
    if (pics.has(key)) pics.get(key).then((r) => paint(key, r.url), () => {});
    if (had) (fresh.querySelector('button') || fresh).focus();
    drawPickFoot();
  }

  // Step 3: the check.
  function chips(name, list, current, attr, labelId) {
    return `<div class="mp-sizes" role="radiogroup" aria-labelledby="${labelId}">${list.map(([id, label]) => `<button type="button" class="chip${id === current ? ' active' : ''}" role="radio" aria-checked="${id === current}" ${attr}="${esc(id)}">${esc(label)}</button>`).join('')}</div>`;
  }
  function row(p, pick, cur) {
    const D = S.D;
    const cols = pickableColours(p);
    const c = p.colors.find((x) => x.id === pick.colorId) || cols[0];
    const sizeId = pick.sizeId || defaultSize(p, pick.colorId);
    const key = picKey(D, p, pick.colorId, sizeId, cur ? null : pick.options);
    const rid = cur ? CUR : p.id;
    const id = `mp-r-${rid}`;
    const colourWord = p.colorLabel ? tr(p.colorLabel) : t('mp.colour');
    const sizes = pickableSizes(p, pick.colorId);
    const showSizes = cur ? !pick.fixedSize && mustPickSize(p) : sizes.length > 1;
    const res = cur ? null : resultOf(p, pick);
    const fail = res && res.fail;
    const sizeLine = showSizes
      ? `<div class="mp-line mp-size-line"><span class="mp-lbl" id="${id}-s">${esc(t('mp.size'))}</span>${chips('size', sizes.map((z) => [z.id, tr(z.label)]), pick.sizeId, 'data-size', `${id}-s`)}
          <p class="mp-need-size" role="alert"${pick.missing ? '' : ' hidden'}>${esc(t('sizeAsk.title'))}</p></div>`
      : cur && mustPickSize(p) ? `<div class="mp-line"><span class="mp-lbl">${esc(t('mp.labelled', { label: t('mp.size'), name: tr((p.sizes.find((z) => z.id === pick.sizeId) || {}).label) }))}</span></div>` : '';
    const opts = cur ? '' : (p.options || []).map((opt, k) => `<div class="mp-line mp-size-line"><span class="mp-lbl" id="${id}-o${k}">${esc(tr(opt.name))}</span>${chips('opt', opt.choices.map((ch) => [ch.id, tr(ch.name)]), choiceOf(opt, pick.options).id, `data-opt="${esc(opt.id)}" data-choice`, `${id}-o${k}`)}</div>`).join('');
    return `<div class="mp-row${cur ? ' mp-current' : ''}${fail ? ' needs' : ''}" data-row="${esc(rid)}">
      <img class="mp-row-pic" alt="" data-mp-pic="${esc(key)}" src="${esc(plainPic(p, pick.colorId))}">
      <div class="mp-row-main">
        ${cur ? `<span class="mp-tag mp-now">${esc(t('mp.current'))}</span>` : ''}
        <div class="mp-row-top"><b id="${id}-n">${esc(tr(p.name))}</b><span class="mp-row-price">${esc(money(cur ? curPrice() : priceOf(p, pick)))}</span></div>
        ${cur ? '' : tags(p)}
        <div class="mp-line"><span class="mp-lbl" id="${id}-c">${esc(t('mp.labelled', { label: colourWord, name: tr(c.name) }))}</span>${!cur && cols.length > 1 ? `<div class="mp-dots" role="radiogroup" aria-labelledby="${id}-c">${cols.map((x) => `<button type="button" class="mp-dot${x.id === pick.colorId ? ' on' : ''}" role="radio" aria-checked="${x.id === pick.colorId}" aria-label="${esc(tr(x.name))}" title="${esc(tr(x.name))}" data-colour="${esc(x.id)}"><span style="background:${esc(x.hex)}"></span></button>`).join('')}</div>` : ''}</div>
        ${sizeLine}${opts}
        ${fail ? `<p class="mp-needs">${esc(t('mp.needs', { reason: failText(fail) }))}</p><button type="button" class="btn mp-adjust" data-adjust="${esc(p.id)}">${esc(t('mp.adjust'))}</button>` : ''}
        ${pick.error ? `<p class="mp-row-err" role="alert">${esc(t('mp.rowFailed', { msg: pick.error }))}</p>` : ''}
        <button type="button" class="mp-remove" data-remove-row="${esc(rid)}" aria-label="${esc(t('mp.removeOne', { product: tr(p.name) }))}">${esc(t('mp.remove'))}</button>
      </div></div>`;
  }
  function drawReview() {
    const rows = [];
    if (S.cur && S.cur.on) rows.push(row(S.cur.p, S.cur, true));
    for (const [pid, pick] of S.picked) rows.push(row(productOf(pid), pick, false));
    $s('.mp-body').innerHTML = `<div class="mp-rows">${rows.join('')}</div>
      <ul class="mp-notes"><li>${esc(t('mp.note1'))}</li><li>${esc(t('mp.note2'))}</li><li>${esc(t('mp.note3'))}</li></ul>`;
    drawReviewFoot();
    if (S.cur && S.cur.on) rowPicture(S.cur.p, S.cur, true);
    for (const [pid, pick] of S.picked) rowPicture(productOf(pid), pick, false);
  }
  function drawReviewFoot(progress) {
    const rows = addable();
    const n = rows.length + (S.cur && S.cur.on ? 1 : 0);
    const again = [...S.picked.values()].some((x) => x.error);
    const label = progress || t(again ? 'mp.retry' : 'mp.add', { n: POD.num(n), sum: money(sumOf(rows, true)) });
    $s('.mp-foot').innerHTML = `<button type="button" class="btn btn-lg mp-back-btn" data-go="2"${S.busy ? ' disabled' : ''}>${esc(t('mp.back'))}</button>
      <button type="button" class="btn btn-primary btn-lg mp-go mp-add" data-add aria-live="polite"${S.busy || !rows.length ? ' disabled' : ''}>${esc(label)}</button>`;
  }
  function rowPicture(p, pick, cur) {
    const D = S.D;
    const sizeId = pick.sizeId || defaultSize(p, pick.colorId);
    const options = cur ? null : pick.options;
    const key = picKey(D, p, pick.colorId, sizeId, options);
    picture(D, p, pick.colorId, sizeId, { options }).then((r) => {
      paint(key, r.url);
      if (cur || S.D !== D) return;
      S.results = S.results || new Map();
      const had = S.results.has(key);
      S.results.set(key, r);
      if (!had && r.fail && S.open && S.step === 3) redrawRow(p.id);
    }, () => {});
  }
  function redrawRow(rid) {
    const el = veil.querySelector(`[data-row]${sel('data-row', rid)}`);
    const cur = rid === CUR;
    const p = cur ? S.cur && S.cur.p : productOf(rid);
    const pick = cur ? S.cur : S.picked.get(rid);
    if (!el || !p || !pick) return;
    const f = document.activeElement && el.contains(document.activeElement) ? { ...document.activeElement.dataset } : null;
    const tmp = document.createElement('div');
    tmp.innerHTML = row(p, pick, cur).trim();
    el.replaceWith(tmp.firstElementChild);
    rowPicture(p, pick, cur);
    drawReviewFoot();
    if (f) {
      const q = f.colour ? sel('data-colour', f.colour) : f.size ? sel('data-size', f.size) : f.choice ? sel('data-choice', f.choice) : null;
      const back = q && veil.querySelector(`[data-row]${sel('data-row', rid)} ${q}`);
      if (back) back.focus();
    }
  }

  function onSheetKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeSheet();
      return;
    }
    if (e.key !== 'Tab') return;
    // The keyboard stays in the sheet.
    const all = [...veil.querySelectorAll('button:not([disabled]), [href], input, [tabindex="0"]')].filter((x) => x.offsetParent !== null);
    if (!all.length) return;
    const first = all[0];
    const last = all[all.length - 1];
    if (!veil.contains(document.activeElement)) { e.preventDefault(); first.focus(); } else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  async function onSheetClick(e) {
    if (S.busy) return;
    if (e.target === veil) return closeSheet();
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('mp-x')) return closeSheet();
    if (b.classList.contains('mp-back') || b.dataset.go === '2') {
      S.step = 2;
      draw();
      return;
    }
    if (b.dataset.chip) {
      S.chip = b.dataset.chip;
      drawPick();
      const again = veil.querySelector(`[data-chip]${sel('data-chip', S.chip)}`);
      if (again) { again.focus(); again.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
      $s('.mp-body').scrollTop = 0;
      return;
    }
    if (b.dataset.tick) {
      const pid = b.dataset.tick;
      if (!tick(pid, !S.picked.has(pid))) return;
      const on = S.picked.has(pid);
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', String(on));
      drawPickFoot();
      return;
    }
    if (b.dataset.go === '3') {
      if (!S.picked.size) return;
      S.step = 3;
      draw();
      $s('.mp-body').scrollTop = 0;
      return;
    }
    if (b.dataset.adjust) return adjust(b.dataset.adjust);
    const rowEl = b.closest('[data-row]');
    if (rowEl) {
      const rid = rowEl.dataset.row;
      const cur = rid === CUR;
      const pick = cur ? S.cur : S.picked.get(rid);
      const p = cur ? S.cur.p : productOf(rid);
      if (b.dataset.removeRow) {
        if (cur) S.cur.on = false;
        else S.picked.delete(rid);
        if (!S.picked.size) {
          S.step = 2;
          draw();
          return;
        }
        rowEl.remove();
        drawReviewFoot();
        const next = veil.querySelector('.mp-remove') || veil.querySelector('.mp-add');
        if (next) next.focus();
        return;
      }
      if (b.dataset.colour) {
        pick.colorId = b.dataset.colour;
        if (pick.sizeId && !pickableSizes(p, pick.colorId).some((z) => z.id === pick.sizeId)) pick.sizeId = null;
        if (!pick.sizeId && !mustPickSize(p)) pick.sizeId = defaultSize(p, pick.colorId);
        redrawRow(rid);
        return;
      }
      if (b.dataset.size) {
        pick.sizeId = b.dataset.size;
        pick.missing = false;
        redrawRow(rid);
        return;
      }
      if (b.dataset.opt) {
        pick.options = { ...(pick.options || {}), [b.dataset.opt]: b.dataset.choice };
        redrawRow(rid);
        return;
      }
    }
    if (b.hasAttribute('data-add')) addAll();
  }

  /** «ظبّطه في المحرر»: the editor on that product (here, or the cart item's design opened there). */
  async function adjust(pid) {
    const where = S.where;
    const src = S.source;
    await closeSheet();
    if (where === 'editor' && window.POD_EDITOR_MORE) {
      await window.POD_EDITOR_MORE.openOn(pid);
      return;
    }
    if (src && src.designId) location.href = `/editor?design=${encodeURIComponent(src.designId)}&mpOn=${encodeURIComponent(pid)}`;
  }

  // ---------- Saving: each product as Add to cart saves one ----------
  const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error(t('msg.badImage')));
    r.readAsDataURL(blob);
  });
  const inlined = new Map();
  const dataUrl = (url) => {
    if (!inlined.has(url)) inlined.set(url, fetch(url).then((r) => r.blob()).then(blobToDataUrl));
    return inlined.get(url);
  };
  /** Pictures that live in this page's memory (blob: addresses) go into the saved design itself, as the editor's. */
  const inlineObjects = (objects) => Promise.all(objects.map(async (o) => (o && o.type === 'image' && typeof o.src === 'string' && o.src.startsWith('blob:') ? { ...o, src: await dataUrl(o.src) } : o)));
  async function inlineSvg(svg) {
    let out = svg;
    for (const url of [...new Set(svg.match(/blob:[^"']+/g) || [])]) out = out.split(url).join(await dataUrl(url).catch(() => ''));
    return out;
  }
  const xywh = (a) => ({ x: a.x, y: a.y, w: a.w, h: a.h });
  const hasImports = (D) => [...Object.values(D.sides), ...(D.embroidery ? [D.embroidery] : [])].some((s) => s.objects.some((o) => o && typeof o.importSource === 'string' && o.importSource));

  async function saveOne(p, pick, { rights }) {
    const D = S.D;
    const R = window.POD_RENDER;
    const colour = p.colors.find((c) => c.id === pick.colorId);
    const size = p.sizes.find((z) => z.id === (pick.sizeId || defaultSize(p, pick.colorId)));
    const options = Object.fromEntries((p.options || []).map((opt) => [opt.id, choiceOf(opt, pick.options).id]));
    const files = {};
    const later = {};
    const sides = {};
    const checks = [];
    const m = mapping(D, p);
    for (const sid of targetSides(D, p)) {
      const st = await stageFor(D, p, sid, colour.id, sid === EMB ? null : size.id, options);
      if (window.POD_DESIGN && window.POD_DESIGN.usePrintSources) await window.POD_DESIGN.usePrintSources(st.canvas);
      files[`${sid}-print.png`] = await R.printBlob(st);
      files[`${sid}-preview.png`] = await R.previewBlob(st);
      files[`${sid}-design.svg`] = new Blob([await inlineSvg(await R.svgText(st))], { type: 'image/svg+xml' });
      checks.push(...checkSide(st).checks);
      const from = sid === EMB ? null : m.pairs.get(sid);
      const lib = (from && D.library && D.library[from]) || null;
      sides[sid] = { editor: { version: fabric.version, objects: await inlineObjects(R.serialize(st)), area: xywh(st.side.printArea), ...(lib && lib.library ? { library: lib.library } : {}), ...(lib && lib.named ? { named: true } : {}) } };
      await idle();
    }
    const created = await POD.api('/api/designs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: p.id, color: colour.id, size: size.id, sides,
        clientChecks: checks.slice(0, 50),
        ...(rights ? { rightsConfirmed: true } : {}),
        ...(m.emb ? { method: 'embroidery' } : {}),
        ...(p.options ? { options } : {}),
        quantities: [{ color: colour.id, size: size.id, qty: 1 }],
      }),
    });
    const sent = await Promise.allSettled(created.files.map(async (name) => {
      const body = files[name] || (later[name] ? await later[name]() : undefined);
      const res = await POD.putFile(`/api/designs/${created.id}/files/${encodeURIComponent(name)}`, created.uploadToken, body);
      if (!res.ok) {
        const err = new Error((await res.json().catch(() => ({}))).error || t('msg.requestFailed', { status: res.status }));
        err.status = res.status;
        throw err;
      }
    }));
    const failed = sent.find((r) => r.status === 'rejected');
    if (failed) throw failed.reason;
    const design = await POD.api(`/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } });
    // The cart entry, as the editor writes one.
    return {
      designId: design.id,
      productId: design.productId,
      productName: design.productName,
      colorName: design.color.name,
      sizeLabel: design.size.label,
      sides: design.sides.map((s) => s.name),
      price: design.price,
      ...(design.copies > 1 ? { copies: design.copies } : {}),
      ...(design.quantities ? { quantities: design.quantities } : {}),
      ...(!design.kind && /^[a-f0-9]{48}$/.test(created.uploadToken || '') ? { designKey: created.uploadToken } : {}),
      previewUrl: design.previewUrl,
      addedAt: new Date().toISOString(),
    };
  }
  /** The editor's own "I may print these pictures" question (pictures imported from other sites). */
  function editorRights() {
    const m = document.getElementById('rights');
    const box = document.getElementById('rights-check');
    const ok = document.getElementById('rights-ok');
    const no = document.getElementById('rights-cancel');
    if (!m || !box || !ok || !no) return Promise.resolve(false);
    return new Promise((resolve) => {
      box.checked = false;
      ok.disabled = true;
      veil.hidden = true;
      m.hidden = false;
      const done = (yes) => {
        m.hidden = true;
        veil.hidden = false;
        ok.onclick = null;
        no.onclick = null;
        box.onchange = null;
        resolve(yes);
      };
      box.onchange = () => { ok.disabled = !box.checked; };
      ok.onclick = () => done(true);
      no.onclick = () => done(false);
    });
  }

  async function addAll() {
    // Clothes need a size (as today's «أنهي مقاس؟»).
    let first = null;
    const need = [...(S.cur && S.cur.on ? [[CUR, S.cur, S.cur.p]] : []), ...[...S.picked].map(([pid, pick]) => [pid, pick, productOf(pid)])];
    for (const [rid, pick, p] of need) {
      const was = Boolean(pick.missing);
      pick.missing = mustPickSize(p) && !pick.sizeId;
      if (pick.missing && !first) first = rid;
      if (was !== pick.missing) redrawRow(rid);
    }
    if (first) {
      const el = veil.querySelector(`[data-row]${sel('data-row', first)}`);
      if (el) {
        el.scrollIntoView({ block: 'center' });
        const chip = el.querySelector('[data-size]');
        if (chip) chip.focus({ preventScroll: true });
      }
      return;
    }
    let rights = false;
    if (hasImports(S.D)) {
      // (A cart item's pictures were confirmed when it was added.)
      rights = S.where === 'cart' ? true : await editorRights();
      if (!rights) return;
    }
    const list = addable();
    const n = list.length + (S.cur && S.cur.on ? 1 : 0);
    S.busy = true;
    veil.classList.add('mp-busy');
    const added = [];
    let stopped = null;
    try {
      await loadHeavy();
      for (let i = 0; i < list.length; i++) {
        const [pid, pick] = list[i];
        const p = productOf(pid);
        if (stopped) {
          pick.error = stopped;
          continue;
        }
        drawReviewFoot(t('mp.adding', { i: POD.num(i + 1), n: POD.num(n) }));
        try {
          added.push(await saveOne(p, pick, { rights }));
          S.picked.delete(pid);
        } catch (err) {
          // (Too many new designs from here just now: said plainly, and the rest wait for the next try.)
          pick.error = err && err.status === 429 ? t('mp.tooMany') : err.message;
          if (err && err.status === 429) stopped = pick.error;
        }
      }
    } catch (err) {
      for (const [pid, pick] of list) if (S.picked.has(pid)) pick.error = err.message;
      stopped = err.message;
    } finally {
      S.busy = false;
      veil.classList.remove('mp-busy');
    }
    if (added.length) putInCart(added);
    const failedRows = [...S.picked].filter(([, pick]) => pick.error);
    if (failedRows.length || stopped) {
      drawReview();
      const names = failedRows.map(([pid]) => tr(productOf(pid).name)).join(ar() ? '، ' : ', ');
      POD.toast(`${t('mp.failed', { product: names, msg: failedRows[0] ? failedRows[0][1].error : stopped })}${added.length ? ` ${t('mp.partly')}` : ''}`, 'error');
      const btn = veil.querySelector('.mp-add');
      if (btn) btn.focus();
      return;
    }
    const ids = added.map((x) => x.designId);
    if (S.where === 'editor') {
      const cur = S.cur && S.cur.on ? S.cur : null;
      try { localStorage.setItem(LAST_KEY, JSON.stringify({ ids, group: S.group, current: cur ? cur.p.id : null, at: Date.now() })); } catch (e) { /* private mode */ }
      if (!cur) {
        location.href = '/cart?more=1';
        return;
      }
      // The product being designed: through the editor's own Add to cart (its size, quantities, options, checks), which
      // then opens the cart; the cart puts it in the same group.
      drawReviewFoot(t('mp.adding', { i: POD.num(n), n: POD.num(n) }));
      await closeSheet();
      if (!cur.fixedSize && cur.sizeId) {
        const chip = document.querySelector(`#sizes [data-size]${sel('data-size', cur.sizeId)}`);
        if (chip) chip.click();
        await new Promise((r) => setTimeout(r, 400));
      }
      const add = document.getElementById('add-to-cart');
      if (add) add.click();
      return;
    }
    await closeSheet();
    hideSuggest();
    if (window.POD_CART_PAGE) window.POD_CART_PAGE.changed();
    addedToast(ids);
  }

  // ---------- The cart: groups (`moreGroup` on the entries), the toast with Undo ----------
  const GROUPS_KEY = 'pod-more-groups'; // designId -> group, for entries the cart rewrites (a new quantity)
  const LAST_KEY = 'pod-more-last';
  function groupMap() {
    try {
      const g = JSON.parse(localStorage.getItem(GROUPS_KEY) || '{}');
      return g && typeof g === 'object' && !Array.isArray(g) ? g : {};
    } catch (e) {
      return {};
    }
  }
  function saveGroupMap(map) {
    const have = new Set([...POD.getCart(), ...POD.getSaved()].map((it) => it.designId));
    const keep = Object.fromEntries(Object.entries(map).filter(([id]) => have.has(id)));
    try { localStorage.setItem(GROUPS_KEY, JSON.stringify(keep)); } catch (e) { /* private mode */ }
  }
  const groupOf = (it, map) => (it && (it.moreGroup || map[it.designId])) || null;
  const newGroup = () => `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  /**
   * The new entries into the cart, as Add to cart puts one: next to the item they were made from when it is in the
   * cart (so the group stays together), else at the top. All of them carry one group id, the item they came from too.
   */
  function putInCart(entries) {
    const cart = POD.getCart();
    const map = groupMap();
    const srcId = S.source && S.source.designId;
    const at = srcId ? cart.findIndex((it) => it.designId === srcId) : -1;
    S.group = S.group || (at >= 0 && groupOf(cart[at], map)) || newGroup();
    if (at >= 0) cart[at] = { ...cart[at], moreGroup: S.group };
    const tagged = entries.map((e) => ({ ...e, moreGroup: S.group }));
    cart.splice(Math.max(0, at), 0, ...tagged);
    POD.setCart(cart);
    for (const e of tagged) map[e.designId] = S.group;
    if (at >= 0) map[srcId] = S.group;
    saveGroupMap(map);
  }
  function addedToast(ids) {
    if (!ids.length) return;
    let root = document.getElementById('toast-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'toast-root';
      root.setAttribute('role', 'status');
      root.setAttribute('aria-live', 'polite');
      document.body.appendChild(root);
    }
    root.querySelectorAll('.mp-undo').forEach((x) => x.remove());
    const el = document.createElement('div');
    el.className = 'toast toast-undo mp-undo';
    const words = () => { el.innerHTML = `<span>✓ ${esc(POD.plural('mp.added', ids.length))}</span><button type="button">${esc(t('mp.undo'))}</button>`; };
    words();
    document.addEventListener('pod:langchange', words);
    root.appendChild(el);
    const close = () => {
      clearTimeout(timer);
      document.removeEventListener('pod:langchange', words);
      el.remove();
    };
    const timer = setTimeout(close, 9000);
    el.addEventListener('click', (e) => {
      if (!e.target.closest('button')) return;
      // Exactly the entries just added.
      const gone = new Set(ids);
      POD.setCart(POD.getCart().filter((it) => !gone.has(it.designId)));
      saveGroupMap(groupMap());
      close();
      if (window.POD_CART_PAGE) window.POD_CART_PAGE.changed();
      POD.toast(t('mp.undone'));
    });
  }

  const editableItem = (it) => it && it.previewUrl && it.productId !== 'dtfsheet' && it.productId !== 'photoprints' && it.kind !== 'blank' && !it.bookId && !it.merge && !it.kind;
  /** A cart item's design, read back from the shop, in the editor's shape (see POD_EDITOR_MORE.design()). */
  async function designOfItem(item) {
    await shop();
    const saved = await POD.api('/api/designs/' + encodeURIComponent(item.designId));
    // (A product the shop doesn't sell now: its item says so in the cart, and the sheet isn't offered.)
    const p = productOf(saved.productId);
    if (!p || !Array.isArray(p.sides) || saved.merge) throw new Error(t('msg.loadFailed'));
    const colour = p.colors.find((c) => c.id === (saved.color && saved.color.id)) || p.colors[0];
    const sizeId = saved.size && saved.size.id;
    const ed = { ...(saved.editor || {}) };
    // (Designs from before embroidery was a layer: their stitched side is the embroidery layer, as the editor reads it.)
    const host = p.embroidery && p.embroidery.side;
    if (saved.method === 'embroidery' && host && !ed[EMB] && ed[host] && saved.embSide !== EMB) {
      ed[EMB] = ed[host];
      delete ed[host];
    }
    const D = { productId: p.id, ink: inkFor(p.surface || colour.hex), sides: {}, embroidery: null, library: {}, now: { productId: p.id, colorId: colour.id, sizeId }, mode: 'cart' };
    for (const [sid, data] of Object.entries(ed)) {
      if (!data || !Array.isArray(data.objects) || !data.objects.length) continue;
      if (sid === EMB) {
        if (!p.embroidery) continue;
        const o = data.offset || {};
        D.embroidery = { objects: data.objects, area: { ...p.embroidery.area, x: p.embroidery.area.x + (Number(o.dx) || 0), y: p.embroidery.area.y + (Number(o.dy) || 0) } };
        continue;
      }
      const side = p.sides.find((s) => s.id === sid);
      if (!side) continue;
      D.sides[sid] = { objects: data.objects, area: POD.placedArea(p, side, sizeId, { area: data.area, offset: data.offset }) };
      if (data.library) D.library[sid] = { library: data.library, named: Boolean(data.named) };
    }
    // A name list (one design, many names) stays with its own product.
    if (usesNameList(Object.fromEntries(Object.entries(D.sides).map(([k, v]) => [k, v.objects])))) throw new Error(t('mp.none'));
    // Licensed artwork: only on its licence's products (the ready design's own list).
    if (saved.licensed) {
      D.licensed = saved.licensed;
      const lib = Object.values(D.library).map((x) => x.library)[0];
      const def = lib ? await POD.api('/api/library/' + encodeURIComponent(lib)).catch(() => null) : null;
      D.licensedProducts = def && Array.isArray(def.products) ? def.products : [];
    }
    D.preview = item.previewUrl;
    return D;
  }
  async function openForItem(item, opts = {}) {
    try {
      const [D] = await Promise.all([designOfItem(item), loadHeavy()]);
      await openSheet(D, { ...opts, where: 'cart', source: { designId: item.designId } });
    } catch (e) {
      POD.toast(e.message, 'error');
    }
  }

  // ---------- The cart page ----------
  const came = new URLSearchParams(location.search);
  const sugg = { forId: null, el: null, D: null, wanted: !onEditor && came.get('added') === '1' };
  function hideSuggest() {
    sugg.wanted = false;
    if (sugg.el) sugg.el.remove();
    sugg.el = null;
  }
  async function buildSuggest(item) {
    sugg.forId = item.designId;
    try {
      const [D] = await Promise.all([designOfItem(item), loadHeavy()]);
      D.key = D.key || `d${++designKey}`;
      sugg.D = D;
      // (Not a product already in the cart.)
      const inCart = new Set(POD.getCart().map((it) => it.productId));
      const picks = SUGGESTED.map(productOf).filter((p) => canTake(D, p) && !inCart.has(p.id)).slice(0, 4);
      if (!picks.length || !sugg.wanted) return;
      const el = document.createElement('section');
      el.className = 'mp-suggest';
      el.setAttribute('aria-labelledby', 'mp-sg-h');
      const words = () => {
        el.innerHTML = `<div class="mp-sg-head"><h3 id="mp-sg-h">${esc(t('mp.suggest'))}</h3><button type="button" class="link-btn mp-sg-all" data-sg-all>${esc(t('mp.allProducts'))} <span aria-hidden="true">${ar() ? '‹' : '›'}</span></button></div>
          <div class="mp-sg-row" role="list">${picks.map((p) => {
            const colorId = startColour(D, p);
            const key = picKey(D, p, colorId, defaultSize(p, colorId));
            return `<div class="mp-sg" role="listitem"><img alt="" data-mp-pic="${esc(key)}" src="${esc(plainPic(p, colorId))}"><div class="mp-sg-name">${esc(tr(p.name))}</div><div class="mp-sg-price">${esc(money(unitPrice(p, defaultSize(p, colorId), D)))}</div><button type="button" class="btn mp-sg-add" data-sg-add="${esc(p.id)}" aria-label="${esc(t('mp.plusOne', { product: tr(p.name) }))}">+ ${esc(t('mp.plus'))}</button></div>`;
          }).join('')}</div>`;
      };
      words();
      document.addEventListener('pod:langchange', () => { if (sugg.el === el) { words(); paintSuggest(D, picks); } });
      el.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.hasAttribute('data-sg-all')) openSheet(sugg.D, { where: 'cart', source: { designId: sugg.forId } });
        else if (b.dataset.sgAdd) openSheet(sugg.D, { where: 'cart', source: { designId: sugg.forId }, pick: b.dataset.sgAdd });
      });
      sugg.el = el;
      decorate(POD.getCart());
      paintSuggest(D, picks);
    } catch (e) { /* no suggestions: the cart is as it was */ }
  }
  function paintSuggest(D, picks) {
    for (const p of picks) {
      const colorId = startColour(D, p);
      const sizeId = defaultSize(p, colorId);
      picture(D, p, colorId, sizeId).then((r) => paint(picKey(D, p, colorId, sizeId), r.url), () => {});
    }
  }
  /** Called by the cart each time it draws its items (cart.html render()). */
  function decorate(cart) {
    const box = document.getElementById('items');
    if (!box) return;
    box.querySelectorAll('.mp-group').forEach((x) => x.remove());
    box.querySelectorAll('.mp-in-group').forEach((x) => x.classList.remove('mp-in-group'));
    const entryOf = (id) => box.querySelector(`[data-entry-for]${sel('data-entry-for', id)}`);
    const map = groupMap();
    const groups = new Map();
    for (const it of cart) {
      const g = groupOf(it, map);
      if (g) groups.set(g, [...(groups.get(g) || []), it]);
    }
    // One line over the entries of a group while two or more of them are in the cart.
    for (const members of groups.values()) {
      const els = members.map((it) => entryOf(it.designId)).filter(Boolean);
      if (els.length < 2) continue;
      const line = document.createElement('div');
      line.className = 'mp-group';
      line.innerHTML = `${ICON}<div><b>${esc(POD.plural('mp.group', els.length))}</b><span>${esc(t('mp.groupSub'))}</span></div>`;
      els[0].insertAdjacentElement('beforebegin', line);
      els.forEach((el) => el.classList.add('mp-in-group'));
    }
    // «حطّ تصميمك كمان على» under the item just added (only right after adding it).
    if (sugg.wanted && !sugg.forId) {
      const newest = cart.slice().sort((a, b) => String(b.addedAt || '').localeCompare(String(a.addedAt || '')))[0];
      if (editableItem(newest)) buildSuggest(newest);
      else sugg.wanted = false;
    }
    if (sugg.el) {
      const host = sugg.forId && entryOf(sugg.forId);
      if (host) host.appendChild(sugg.el);
      else sugg.el.remove();
    }
  }
  if (!onEditor) {
    // The "⋯" menu's «على منتج تاني»: the sheet here (the link opens the editor's when this can't).
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('[data-mp-on]');
      if (!a) return;
      const item = POD.getCart().find((it) => it.designId === a.dataset.mpOn);
      if (!editableItem(item)) return;
      e.preventDefault();
      document.body.click(); // (the "⋯" menu closes, as for a tap outside it)
      openForItem(item);
    });
    // Back from the editor's sheet: the toast with Undo for what it added (and the product that was being designed,
    // added by the editor's own Add to cart, joins the group).
    let last = null;
    try {
      last = JSON.parse(localStorage.getItem(LAST_KEY) || 'null');
      if (last) localStorage.removeItem(LAST_KEY);
    } catch (e) { /* private mode */ }
    if (last && Array.isArray(last.ids) && Date.now() - last.at < 10 * 60 * 1000 && (came.get('more') || came.get('added'))) {
      const ids = last.ids.filter((id) => POD.getCart().some((it) => it.designId === id));
      if (last.current && last.group) {
        const cart = POD.getCart();
        const at = cart.findIndex((it) => it.productId === last.current && !ids.includes(it.designId) && Date.parse(it.addedAt || '') >= last.at - 5000);
        if (at >= 0) {
          cart[at] = { ...cart[at], moreGroup: last.group };
          POD.setCart(cart);
          const map = groupMap();
          map[cart[at].designId] = last.group;
          saveGroupMap(map);
          ids.push(cart[at].designId);
        }
      }
      // (The toast says what was added together; not also "Added to your cart" and the suggestions.)
      sugg.wanted = false;
      const ready = () => addedToast(ids);
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
      else ready();
      const url = new URL(location.href);
      url.searchParams.delete('more');
      url.searchParams.delete('added');
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    } else if (came.get('more')) {
      const url = new URL(location.href);
      url.searchParams.delete('more');
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  }

  // ---------- The editor's button ----------
  function editorButton() {
    const btn = document.getElementById('mp-entry');
    const more = window.POD_EDITOR_MORE;
    const ed = window.__editor;
    if (!btn || !more || !ed || !ed.st || !ed.st.product) return false;
    let mode = 'new';
    // (Only the mode: asking for the design saves the canvas first, which ran before a ready design had loaded and
    // changed what the editor's checks saw.)
    try { mode = typeof more.mode === 'function' ? more.mode() : 'new'; } catch (e) { /* shown as for a new design */ }
    // Not for a new version for an order or the team's edit, booklets, fabric, or a name list (one design, many names).
    const fits = () => {
      const st = ed.st;
      const p = st.product;
      btn.hidden = !['new', 'cartEdit'].includes(mode) || Boolean(p && (p.paged || p.pattern || p.kind)) || Boolean(st.mergeList) || usesNameList(st.designs);
    };
    fits();
    shop().then(fits, () => {});
    const sel2 = document.getElementById('product-select');
    if (sel2) sel2.addEventListener('change', () => setTimeout(fits, 0));
    if (ed.canvas && ed.canvas.on) ed.canvas.on('object:modified', () => setTimeout(fits, 0));
    btn.addEventListener('click', async () => {
      fits();
      if (btn.hidden) return;
      const D = more.design();
      if (!Object.keys(D.sides).length && !D.embroidery) {
        POD.toast(t('msg.addFirst'), 'error');
        return;
      }
      const params = new URLSearchParams(location.search);
      const source = D.mode === 'cartEdit' && params.get('design') ? { designId: params.get('design') } : null;
      await openSheet(D, { where: 'editor', source });
    });
    const params = new URLSearchParams(location.search);
    const drop = (k) => {
      const url = new URL(location.href);
      url.searchParams.delete(k);
      history.replaceState(null, '', url);
    };
    // /editor?…&more=1: the sheet opens at once (the cart's «على منتج تاني» when the cart couldn't open it itself).
    if (params.get('more') === '1') {
      drop('more');
      if (!btn.hidden) setTimeout(() => btn.click(), 0);
    }
    // /editor?design=…&mpOn=<product>: the cart's «ظبّطه في المحرر», the editor on that product.
    const on = params.get('mpOn');
    if (on && /^[a-z0-9-]{1,60}$/.test(on)) {
      drop('mpOn');
      more.openOn(on).catch(() => {});
    }
    return true;
  }
  if (onEditor) {
    let tries = 0;
    const wait = () => {
      if (editorButton()) return;
      if (++tries < 600) setTimeout(wait, 100);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wait);
    else wait();
  }

  window.POD_MORE = { open: openSheet, openForItem, decorate, mapping, canTake, startColour, SUGGESTED };
})();
