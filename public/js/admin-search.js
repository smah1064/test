/*
 * The dashboard's one search box (owner's approved redesign, 29 Nov 2026: QA #67, stage 1): an order number, a
 * mobile, a customer's or a product's name, from any screen. GET /api/admin/search answers only with what the
 * person's roles open (orders, customer accounts, products); the results drop down under the box, grouped, and
 * work with the keyboard (↓ ↑ Enter Esc). Picking one opens it on its own screen: admin.js says how (`go`).
 */
(function () {
  const P = () => window.POD;
  const esc = (s) => P().esc(s == null ? '' : String(s));
  const t = (k, p) => P().t(k, p);
  const WAIT = 250;

  /** An order's stage pill, in the Orders chips' own words. */
  function stagePill(o) {
    const look = `na-stage ${o.stage || ''}`;
    const words = t(`of.chip.${o.stage}`);
    return `<span class="pill ${esc(look)}">${esc(words === `of.chip.${o.stage}` ? o.stage || '' : words)}</span>`;
  }

  /**
   * opts: { input, box, api(url) → Promise<json>, go(pick) } where pick is { kind: 'order', number } |
   * { kind: 'orders', q } | { kind: 'customer', q } | { kind: 'product', id, q }.
   */
  function mount(opts) {
    const { input, box } = opts;
    if (!input || !box || input.dataset.naMounted) return;
    input.dataset.naMounted = '1';
    let timer = null;
    let asked = 0;
    let last = null;
    const picks = [];

    const close = () => {
      box.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    };
    const open = () => {
      box.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    };
    /**
     * #150 point 4: under an order found by a product code, the item that has it: «تيشيرت كلاسيك · أسود، M ×٣ ·
     * 1001-02-02», and «+ ٢ كمان» when more of its lines match.
     */
    function matchedLine(m) {
      if (!m) return '';
      const P0 = P();
      const what = [P0.tr(m.color && m.color.name), P0.tr(m.size && m.size.label)].filter(Boolean).join(P0.lang === 'ar' ? '، ' : ' · ');
      return `<small class="na-res-match" data-res-match><bdi>${esc(P0.tr(m.name))}</bdi>${what ? ` · <bdi>${esc(what)}</bdi>` : ''}${m.qty ? ` ×${esc(P0.num(m.qty))}` : ''} <bdi class="na-sku" dir="ltr">${esc(m.sku)}</bdi>${m.more ? ` <span class="na-res-more">${esc(t('sh.found.more', { n: P0.num(m.more) }))}</span>` : ''}</small>`;
    }
    function draw(r) {
      last = r;
      picks.length = 0;
      const q = r.q || '';
      const part = (title, rows) => (rows ? `<h5>${esc(t(title))}</h5>${rows}` : '');
      const item = (pick, html) => {
        picks.push(pick);
        const n = picks.length - 1;
        return `<button type="button" class="na-res" role="option" id="na-res-${n}" data-pick="${n}" tabindex="-1">${html}</button>`;
      };
      const orders = (r.orders || []).map((o) => item({ kind: 'order', number: o.number, id: o.id }, `<b class="na-res-no"><bdi>${esc(o.number)}</bdi></b><span class="na-res-who"><bdi>${esc(o.name)}</bdi>${o.phone ? ` <small dir="ltr">${esc(o.phone)}</small>` : ''}${matchedLine(o.matched)}</span>${stagePill(o)}`)).join('');
      // (#150: the typed text kept left to right: «1001-02» after Arabic words showed as «02-1001».)
      const more = r.orderCount > (r.orders || []).length ? item({ kind: 'orders', q }, `<span class="na-res-all">${esc(t('sh.found.allOrders', { q: `\u2066${q}\u2069` }))}</span>`) : '';
      const customers = (r.customers || []).map((c) => item({ kind: 'customer', q: c.phone || c.name }, `<span><bdi>${esc(c.name)}</bdi>${c.phone ? ` <small dir="ltr">${esc(c.phone)}</small>` : ''}</span><small class="na-res-end">${esc(P().plural('sh.found.orderCount', c.orders || 0, { n: P().num(c.orders || 0) }))}${c.samePhone ? ` <span class="na-res-same" data-same-phone>${esc(t('sh.found.samePhone', { n: P().num(c.samePhone) }))}</span>` : ''}</small>`)).join('');
      // (A product with its number in the grey code chip, #136: Latin digits, left to right.)
      const products = (r.products || []).map((p) => item({ kind: 'product', id: p.id, q: P().tr(p.name) }, `<span><bdi>${esc(P().tr(p.name))}</bdi></span>${p.sku ? `<bdi class="na-sku" dir="ltr" data-sku>${esc(p.sku)}</bdi>` : ''}`)).join('');
      const html = part('sh.found.orders', orders + more) + part('sh.found.customers', customers) + part('sh.found.products', products);
      box.innerHTML = html || `<p class="na-none">${esc(t('sh.found.none', { q }))}</p>`;
      open();
    }
    const items = () => [...box.querySelectorAll('.na-res')];
    function mark(i) {
      const list = items();
      list.forEach((b, j) => b.classList.toggle('on', j === i));
      if (list[i]) {
        input.setAttribute('aria-activedescendant', list[i].id);
        list[i].scrollIntoView({ block: 'nearest' });
      } else input.removeAttribute('aria-activedescendant');
    }
    const current = () => items().findIndex((b) => b.classList.contains('on'));
    function choose(n) {
      const pick = picks[n];
      if (!pick) return;
      close();
      // (The screen it opens shows what was asked for: the box is empty for the next search.)
      clearTimeout(timer);
      asked++;
      input.value = '';
      box.innerHTML = '';
      last = null;
      input.blur();
      opts.go(pick);
    }
    async function ask() {
      const q = input.value.trim();
      if (!q) { close(); box.innerHTML = ''; return; }
      const mine = ++asked;
      let r;
      try {
        r = await opts.api(`/api/admin/search?q=${encodeURIComponent(q)}`);
      } catch (e) { return; }
      // (Only the answer to what is typed now: a slower earlier answer is dropped.)
      if (mine !== asked || input.value.trim() !== q) return;
      if (!r || (!r.orders && !r.customers && !r.products)) { close(); return; }
      draw(r);
    }
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(ask, WAIT);
    });
    input.addEventListener('focus', () => { if (last && input.value.trim() && box.innerHTML) open(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (box.hidden) return;
        e.preventDefault();
        const n = items().length;
        if (!n) return;
        const i = current();
        mark(e.key === 'ArrowDown' ? (i + 1) % n : (i <= 0 ? n - 1 : i - 1));
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        // (Enter before the answer came: ask now, then open the first one.)
        if (box.hidden || !picks.length) {
          clearTimeout(timer);
          ask().then(() => { if (picks.length && !box.hidden) choose(0); });
          return;
        }
        choose(Math.max(0, current()));
      }
    });
    box.addEventListener('mousedown', (e) => e.preventDefault()); // (keeps the box open while clicking a result)
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pick]');
      if (b) choose(Number(b.dataset.pick));
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.na-search')) close(); });
    return {
      clear() { clearTimeout(timer); asked++; input.value = ''; box.innerHTML = ''; last = null; close(); },
      redraw() { if (last && !box.hidden) draw(last); },
    };
  }

  window.AdminSearch = { mount };
})();
