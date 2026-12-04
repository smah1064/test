// Catalogue module (mock-up over the real dashboard): Products, the product editor, Ready designs.
// It re-arranges what the real page drew, so the real controls keep working on the lab copy. Not the build.
// Options (all optional): window.__naCatOpt = { role: 'owner' | 'catalogue' }.
(function () {
  if (window.__naCat) return; window.__naCat = true;
  const O = window.__naCatOpt || {};
  const ar = (document.documentElement.lang || 'ar') !== 'en';
  const T = (a, e) => (ar ? a : e);
  const N = (n) => (ar ? String(n).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]) : String(n));
  const D = (s) => { const m = String(s || '').replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).match(/\d+/); return m ? Number(m[0]) : 0; };
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const POD = window.POD || {};
  const t = (k, p) => (POD.t ? POD.t(k, p) : k);
  const tr = (o) => (o ? (ar ? o.ar : o.en) || o.en || o.ar || '' : '');
  const role = O.role || (document.querySelector('.na-side [data-go="staff"]') ? 'owner' : 'catalogue');
  const owner = role === 'owner';
  const go = (tab) => { if (window.__naGo) window.__naGo(tab); };
  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'),
    up: svg('<path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 20h16"/>'), lock: svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  };
  // "3 changes waiting" in Arabic counts (one, two, 3-10, 11+), as the approvals screen says it
  const waitingText = (n) => (ar ? (n === 1 ? 'تعديل واحد مستني' : n === 2 ? 'تعديلين مستنيين' : n % 100 >= 3 && n % 100 <= 10 ? `${N(n)} تعديلات مستنية` : `${N(n)} تعديل مستني`) : n === 1 ? '1 change is waiting for' : `${n} changes are waiting for`);

  // ---------- what the screens need to know (read from the same API the page uses) ----------
  const tok = () => { try { return sessionStorage.getItem('pod-admin-token') || ''; } catch (e) { return ''; } };
  const rawFetch = window.fetch.bind(window);
  const get = (u) => rawFetch(u, { headers: { Authorization: 'Bearer ' + tok() } }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const DATA = { ready: false, products: new Map(), cats: new Map(), cost: null, life: {}, des: {}, waiting: [], lib: null };
  let loading = null;
  function loadData() {
    if (loading) return loading;
    loading = Promise.all([get('/api/admin/catalog'), owner ? get('/api/admin/pricing') : null, get('/api/admin/approvals?status=pending'),
      rawFetch('/img/lifestyle/index.json').then((r) => r.json()).catch(() => ({})), rawFetch('/img/designed/index.json').then((r) => r.json()).catch(() => ({})), get('/api/admin/library')]).then(([cat, pricing, aps, life, des, lib]) => {
      if (cat && cat.products) { DATA.products = new Map(cat.products.map((p) => [p.id, p])); DATA.cats = new Map((cat.categories || []).map((c) => [c.id, c])); }
      DATA.cost = pricing && pricing.products ? new Map(pricing.products.map((p) => [p.id, Boolean(p.costsSet)])) : null;
      DATA.waiting = (aps && aps.approvals) || []; DATA.life = life || {}; DATA.des = des || {}; DATA.lib = lib && lib.designs ? lib : DATA.lib; DATA.ready = true;
      loading = null; schedule();
    });
    return loading;
  }
  const waitingOn = (prefix) => DATA.waiting.filter((a) => String(a.path || '').startsWith(prefix));
  const waitingIds = () => new Set(DATA.waiting.map((a) => (/^\/api\/admin\/catalog\/([^/?]+)/.exec(String(a.path || '')) || [])[1]).filter(Boolean));
  const isStopped = (p) => p.status === 'removed';
  const noPhoto = (p) => !p.mainPhoto && !(p.photos || []).length && !(DATA.des[p.id] || DATA.life[p.id]);
  function missOf(p) {
    if (!p || isStopped(p)) return [];
    const m = [];
    if (noPhoto(p)) m.push('photo');
    if (owner && DATA.cost && DATA.cost.has(p.id) && !DATA.cost.get(p.id)) m.push('cost');
    if (p.drinkware && !p.drinkware.checkedAt) m.push('check');
    if (waitingIds().has(p.id)) m.push('wait');
    return m;
  }
  const MISS_TEXT = {
    photo: [T('من غير صورة', 'No photo'), 'amber'], cost: [T('من غير تكاليف', 'No costs'), 'amber'],
    check: [owner ? T('المقاسات محتاجة مراجعتك', 'Dimensions to check') : T('المقاسات مستنية الإدارة', 'Dimensions with Management'), 'amber'],
    wait: [owner ? T('تعديل مستني موافقتك', 'Change to approve') : T('تعديلك مستني الإدارة', 'Waiting for Management'), 'blue'],
  };

  // ---------- one "question" box for everything the page asks with the browser's own box ----------
  let lastBtn = null; let pass = false;
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button, a.btn'); if (b && !b.closest('.na-dialog')) lastBtn = b; }, true);
  const KNOWN = () => ({
    [t('pm.leaveConfirm')]: { title: T('تخرج من غير حفظ؟', 'Leave without saving?'), body: T('فيه تعديلات على المنتج ده لسه ما اتحفظتش. لو خرجت دلوقتي هتروح.', 'Some changes to this product are not saved yet. Leaving now drops them.'), ok: T('اخرج من غير حفظ', 'Leave without saving'), cancel: T('كمّل التعديل', 'Keep editing'), danger: true, plain: true },
    [t('pm.photoDelConfirm')]: { title: T('تمسح الصورة دي؟', 'Delete this photo?'), body: T('هتتشال من صور المنتج على الموقع.', 'It leaves the product\'s photos in the shop.'), ok: T('امسح الصورة', 'Delete the photo'), danger: true },
  });
  function ask(msg, btn) {
    closeAsk();
    const k = KNOWN()[msg] || {};
    let title = k.title; let body = k.body;
    if (!title) {
      const parts = msg.split(/\n\n+/);
      const text = parts.length > 1 ? parts[parts.length - 1] : msg;
      const i = Math.max(text.indexOf('؟'), text.indexOf('?'));
      title = i >= 0 ? text.slice(0, i + 1) : text;
      body = [...(parts.length > 1 ? parts.slice(0, -1) : []), i >= 0 ? text.slice(i + 1).trim() : ''].filter(Boolean).join('\n');
    }
    const label = btn ? (btn.textContent || '').trim() : '';
    const danger = k.danger != null ? k.danger : Boolean(btn && (/btn-danger|na-danger|pm-btn-danger/.test(btn.className) || btn.dataset.rdBulk === 'delete'));
    const sc = el('div', 'na-scrim na-ask-scrim'); const d = el('div', 'na-dialog na-cat'); d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = `<h3>${esc(title)}</h3>${body ? `<p>${esc(body).replace(/\n/g, '<br>')}</p>` : ''}${!owner && !k.plain ? `<p class="na-note na-cat">${ICON.clock}<span>${T('الطلب هيتبعت للإدارة، وبيتنفّذ بعد ما توافق.', 'This goes to Management and is applied once approved.')}</span></p>` : ''}
      <div class="acts"><button type="button" class="btn" data-no>${esc(k.cancel || T('إلغاء', 'Cancel'))}</button><button type="button" class="btn ${danger ? 'na-danger-solid' : 'btn-primary'}" data-yes>${esc(k.ok || (label && label.length <= 30 ? label : T('تمام', 'OK')))}</button></div>`;
    document.body.append(sc, d);
    const sel = btn ? Object.entries(btn.dataset).filter(([key]) => !/^na/.test(key)).map(([key, v]) => `[data-${key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}="${CSS.escape(v)}"]`).join('') : '';
    sc.addEventListener('click', closeAsk); $('[data-no]', d).addEventListener('click', closeAsk);
    $('[data-yes]', d).addEventListener('click', () => { closeAsk(); const b = btn && btn.isConnected ? btn : sel ? $(sel) : null; if (b) { pass = true; b.click(); setTimeout(() => { pass = false; }, 0); } });
  }
  function closeAsk() { $$('.na-ask-scrim, .na-dialog.na-cat').forEach((e) => e.remove()); }
  window.confirm = function (msg) { if (pass) { pass = false; return true; } ask(String(msg || ''), lastBtn); return false; };

  // ---------- every action answers: the page's own message, with a way back where there is one ----------
  let lastReq = null;
  window.fetch = function (url, o) {
    try {
      const u = String(url); const m = String((o && o.method) || 'GET').toUpperCase(); let b = null;
      try { b = o && typeof o.body === 'string' ? JSON.parse(o.body) : null; } catch (e) { b = null; }
      const flip = (x) => (x && typeof x.hidden === 'boolean' ? { hidden: !x.hidden } : x && typeof x.deleted === 'boolean' ? { deleted: !x.deleted } : null);
      let undo = null; let one;
      if (m === 'PATCH' && /\/api\/admin\/library$/.test(u) && b && Array.isArray(b.ids) && flip(b)) undo = { kind: 'library', url: u, method: 'PATCH', body: { ids: b.ids, ...flip(b) } };
      else if ((one = /\/api\/admin\/library\/([^/?]+)$/.exec(u)) && one[1] !== 'settings' && one[1] !== 'uploads' && one[1] !== 'words') {
        if (m === 'DELETE') undo = { kind: 'library', url: u, method: 'PATCH', body: { deleted: false } };
        else if (m === 'PATCH' && flip(b)) undo = { kind: 'library', url: u, method: 'PATCH', body: flip(b) };
      } else if (m === 'PUT' && (one = /\/api\/admin\/catalog\/([^/?]+)$/.exec(u)) && b && (b.status === 'hidden' || b.status === 'removed')) undo = { kind: 'product', id: decodeURIComponent(one[1]), url: u, method: 'PUT', body: { status: 'live' } };
      if (m !== 'GET') lastReq = { undo, at: Date.now(), pending: false };
    } catch (e) { /* the request goes as it is */ }
    const mine = lastReq;
    return rawFetch(url, o).then((r) => { if (r.status === 202 && mine) { mine.pending = true; setTimeout(loadData, 300); } return r; });
  };
  function say(text, { error = false, pending = false, undo = null } = {}) {
    $$('.na-toast').forEach((e) => e.remove());
    const box = el('div', 'na-toast'); box.setAttribute('role', 'status'); if (error) box.style.background = '#b3261e';
    box.innerHTML = `<span>${esc(text)}</span>${pending ? `<button type="button" data-mine>${T('طلباتي', 'My requests')}</button>` : undo ? `<button type="button" data-undo>${T('تراجع', 'Undo')}</button>` : ''}`;
    document.body.appendChild(box);
    const timer = setTimeout(() => box.remove(), 9000);
    const m = $('[data-mine]', box); if (m) m.addEventListener('click', () => { box.remove(); go('approvals'); });
    const u = $('[data-undo]', box);
    if (u) u.addEventListener('click', async () => {
      clearTimeout(timer); box.remove();
      // a product: the page's own "show in the shop" / "sell again" button, so its list follows
      if (undo.kind === 'product') { const b = $(`#pm-root [data-pm-act="show"][data-id="${CSS.escape(undo.id)}"], #pm-root [data-pm-act="sell-again"][data-id="${CSS.escape(undo.id)}"], #pm-status [data-pm-act="show"], #pm-status [data-pm-act="sell-again"]`); if (b) { b.click(); return; } }
      await rawFetch(undo.url, { method: undo.method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok() }, body: JSON.stringify(undo.body) }).catch(() => null);
      const tabBtn = $(`.tabs [data-tab="${undo.kind === 'library' ? 'library' : 'products'}"]`); if (tabBtn) tabBtn.click();
      say(T('رجع زي ما كان', 'Back as it was'));
    });
  }
  new MutationObserver((list) => {
    for (const mu of list) for (const n of mu.addedNodes) {
      if (!(n instanceof HTMLElement) || !n.classList.contains('toast') || n.dataset.naSeen) continue;
      n.dataset.naSeen = '1';
      const text = (n.firstChild && n.firstChild.nodeType === 3 ? n.firstChild.textContent : n.textContent || '').trim();
      const pending = n.classList.contains('toast-pending'); const error = n.classList.contains('error');
      const fresh = lastReq && Date.now() - lastReq.at < 4000 ? lastReq : null;
      say(text, { error, pending, undo: !error && !pending && fresh && !fresh.pending ? fresh.undo : null });
      if (fresh) fresh.undo = null;
    }
  }).observe(document.body, { childList: true, subtree: true });

  // ---------- the short "more" list of a row or a tile ----------
  document.addEventListener('click', (e) => {
    const dots = e.target.closest && e.target.closest('.na-dots');
    const host = dots && dots.closest('.na-has-menu');
    $$('.na-has-menu.na-open').forEach((x) => { if (x !== host) x.classList.remove('na-open'); });
    if (host) { host.classList.toggle('na-open'); dots.setAttribute('aria-expanded', host.classList.contains('na-open')); }
  });
  const tagify = (p, map) => { if (p.classList.contains('na-tag')) return; p.classList.add('na-tag'); for (const [cls, colour] of Object.entries(map)) if (p.classList.contains(cls) && colour) p.classList.add(colour); };
  const PM_TAGS = { 'pm-pill-live': 'green', 'pm-pill-hidden': 'amber', 'pm-pill-warn': 'amber', 'pm-pill-bad': 'red', 'pm-pill-added': 'blue', 'pm-pill-removed': '', 'pm-pill-muted': '', 'pm-pill-back': '', 'pm-pill-dw': '' };
  const RD_TAGS = { 'rd-pill-live': 'green', 'rd-pill-paused': 'amber', 'rd-pill-none': 'red', 'rd-pill-deleted': '' };
  const dotsBtn = () => { const b = el('button', 'btn btn-sm na-dots', '⋯'); b.type = 'button'; b.setAttribute('aria-label', T('المزيد', 'More')); b.setAttribute('aria-expanded', 'false'); return b; };

  // the line that says what is waiting (Management: to approve; Catalogue: its own requests)
  function mineNote(box, prefix) {
    if (!box) return;
    const n = waitingOn(prefix).length; let html = '';
    if (owner) { if (n) html = `<p class="na-note na-cat warn">${ICON.clock}<span>${ar ? `${waitingText(n)} موافقتك.` : `${waitingText(n)} your approval.`}</span><button type="button" class="btn btn-sm" data-na-go="approvals">${T('افتح الموافقات', 'Open approvals')}</button></p>`; }
    else html = n ? `<p class="na-note na-cat warn">${ICON.clock}<span>${ar ? `${waitingText(n)} موافقة الإدارة.` : `${waitingText(n)} Management.`}</span><button type="button" class="btn btn-sm" data-na-go="approvals">${T('شوف طلباتي', 'My requests')}</button></p>`
      : `<p class="na-note na-cat">${ICON.clock}<span>${T('أي تعديل هنا بيتبعت للإدارة، وبيتنفّذ بعد ما توافق عليه.', 'Changes here go to Management and are applied once approved.')}</span></p>`;
    if (box.dataset.sig !== html) { box.dataset.sig = html; box.innerHTML = html; box.style.marginBottom = html ? '14px' : '0'; }
  }
  document.addEventListener('click', (e) => { const g = e.target.closest && e.target.closest('[data-na-go]'); if (g) go(g.dataset.naGo); });

  // =====================================================================
  // Products: the list
  // =====================================================================
  let MISS = ''; let LIMIT = 50; let LKEY = '';
  const PAGE = 50;
  function listHead(root, top) {
    const mine = el('div'); mine.id = 'na-pm-mine';
    const bar = el('div', 'na-toolbar');
    const find = el('label', 'na-find', ICON.search); const q = $('#pm-q', top); if (q) find.appendChild(q);
    const sel = el('select', 'na-select'); sel.id = 'na-pm-state'; sel.setAttribute('aria-label', T('الحالة', 'State'));
    bar.append(find, sel);
    const nw = $('[data-pm-act="new"]', top); if (nw) { nw.classList.add('na-main'); nw.innerHTML = `${ICON.plus}<span>${esc(t('pm.new'))}</span>`; bar.appendChild(nw); }
    const cats = el('div', 'na-chips'); cats.id = 'na-pm-cats'; cats.setAttribute('role', 'group'); cats.setAttribute('aria-label', t('pm.category'));
    const miss = el('div', 'na-miss'); miss.id = 'na-pm-miss';
    const count = el('div', 'na-count'); count.id = 'na-pm-count'; count.innerHTML = '<span id="na-pm-n"></span>'; count.appendChild(miss);
    const more = el('div', 'na-more'); more.id = 'na-pm-more'; more.hidden = true; more.innerHTML = '<button type="button" class="btn"></button>';
    root.insertBefore(mine, root.firstChild); mine.after(bar, cats);
    const rows = $('#pm-rows', root); rows.before(count); rows.after(more);
    sel.addEventListener('change', () => { const c = $(`#pm-chips [data-pm-filter="${sel.value}"]`, root); if (c) c.click(); });
    cats.addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); const s = $('#pm-cat', root); if (!b || !s) return; s.value = b.dataset.cat; s.dispatchEvent(new Event('change', { bubbles: true })); });
    miss.addEventListener('click', (e) => { const b = e.target.closest('[data-miss]'); if (!b) return; MISS = MISS === b.dataset.miss ? '' : b.dataset.miss; schedule(); });
    more.addEventListener('click', () => { LIMIT += PAGE; schedule(); });
    const log = $('#pm-log-box', root); if (log) log.classList.add('na-fold');
  }
  function clearList(root) {
    MISS = ''; const q = $('#pm-q', root); if (q && q.value) { q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); }
    const s = $('#pm-cat', root); if (s && s.value) { s.value = ''; s.dispatchEvent(new Event('change', { bubbles: true })); }
    const c = $('#pm-chips [data-pm-filter="all"]', root); if (c && !c.classList.contains('active')) c.click();
    schedule();
  }
  const setHtml = (node, html) => { if (node && node.dataset.sig !== html) { node.dataset.sig = html; node.innerHTML = html; } };
  function fixList(root, top) {
    if (!$('.na-toolbar', root)) listHead(root, top);
    const all = [...DATA.products.values()].filter((p) => p.builtIn || p.edit);
    const selling = all.filter((p) => !isStopped(p));
    mineNote($('#na-pm-mine', root), '/api/admin/catalog');
    // state: the page's own filters, as one select
    const chips = $$('#pm-chips [data-pm-filter]', root); const sel = $('#na-pm-state', root);
    const label = (c) => { const n = $('.pm-chip-n', c); const name = (c.firstChild && c.firstChild.textContent ? c.firstChild.textContent : c.textContent).trim(); const key = c.dataset.pmFilter; return `${key === 'all' ? T('كل الحالات', 'Any state') : key === 'archived' ? T('اتوقف بيعه (الأرشيف)', 'Stopped selling (archived)') : name}${n && key !== 'all' ? ` (${n.textContent.trim()})` : ''}`; };
    setHtml(sel, chips.map((c) => `<option value="${esc(c.dataset.pmFilter)}">${esc(label(c))}</option>`).join(''));
    const active = chips.find((c) => c.classList.contains('active')); if (active && sel.value !== active.dataset.pmFilter) sel.value = active.dataset.pmFilter;
    // categories as chips
    const cs = $('#pm-cat', root); const cur = cs ? cs.value : '';
    setHtml($('#na-pm-cats', root), cs ? [...cs.options].map((o) => `<button type="button" class="na-chip${o.value === cur ? ' on' : ''}" data-cat="${esc(o.value)}" aria-pressed="${o.value === cur}">${esc(o.value ? o.textContent.trim() : T('كل الأقسام', 'All categories'))}${DATA.ready ? `<small>${N((o.value ? selling.filter((p) => p.category === o.value) : selling).length)}</small>` : ''}</button>`).join('') : '');
    // what is missing, as filters
    const counts = {}; for (const p of selling) for (const k of missOf(p)) counts[k] = (counts[k] || 0) + 1;
    // (changes that wait are said in the note above; this line is for what a product still lacks)
    const keys = ['photo', 'cost', 'check'].filter((k) => counts[k] || MISS === k);
    setHtml($('#na-pm-miss', root), !DATA.ready ? '' : keys.length ? `<b>${T('محتاجة نظرة:', 'Needs a look:')}</b>${keys.map((k) => `<button type="button" class="${MISS === k ? 'on' : ''}" data-miss="${k}" aria-pressed="${MISS === k}">${esc(k === 'check' ? T('مقاسات محتاجة مراجعة', 'Dimensions to check') : MISS_TEXT[k][0])}<small>${N(counts[k] || 0)}</small></button>`).join('')}` : `<span class="ok">${T('✓ مفيش منتج ناقصه حاجة', '✓ Nothing is missing')}</span>`);
    fixRows(root, active ? active.dataset.pmFilter : 'all');
  }
  function fixRows(root, filter) {
    const box = $('#pm-rows', root); if (!box) return;
    box.classList.add('na-list');
    const q = $('#pm-q', root); const cs = $('#pm-cat', root);
    const key = [q ? q.value : '', cs ? cs.value : '', filter, MISS].join('|'); if (key !== LKEY) { LKEY = key; LIMIT = PAGE; }
    let match = 0; let shown = 0;
    for (const row of $$('.pm-row', box)) {
      if (!row.classList.contains('na-row')) dressRow(row);
      const p = DATA.products.get(row.dataset.id); fillRow(row, p);
      const ok = !MISS || missOf(p).includes(MISS); if (ok) match += 1;
      const vis = ok && match <= LIMIT; if (row.hidden !== !vis) row.hidden = !vis;
      row.classList.toggle('na-first', vis && shown === 0); if (vis) shown += 1;
    }
    const real = $('.pm-empty', box);
    if (real && !real.classList.contains('na-empty')) { real.classList.add('na-empty'); real.classList.remove('card'); real.innerHTML = `<b>${T('مفيش منتج مطابق', 'No product matches')}</b>${T('جرّب كلمة تانية، أو شيل البحث والفلاتر.', 'Try another word, or clear the search and filters.')}<div style="margin-top:12px"><button type="button" class="btn" data-na-clear>${esc(t('rd.clear'))}</button></div>`; $('[data-na-clear]', real).addEventListener('click', () => clearList(root)); }
    let none = $('#na-pm-none', root);
    if (!real && !match) { if (!none) { none = el('div', 'na-empty', `<b>${T('مفيش منتج مطابق', 'No product matches')}</b>${T('جرّب كلمة تانية، أو شيل البحث والفلاتر.', 'Try another word, or clear the search and filters.')}<div style="margin-top:12px"><button type="button" class="btn" data-na-clear>${esc(t('rd.clear'))}</button></div>`); none.id = 'na-pm-none'; box.after(none); $('[data-na-clear]', none).addEventListener('click', () => clearList(root)); } } else if (none) none.remove();
    box.style.display = !real && !match ? 'none' : ''; box.classList.toggle('na-none', Boolean(real));
    const realCount = $('#pm-count', root);
    const nText = filter === 'archived' && realCount ? realCount.textContent : match ? (ar ? `ظاهر ${N(shown)} من ${N(match)} منتج` : `Showing ${shown} of ${match} products`) : '';
    const nEl = $('#na-pm-n', root); if (nEl && nEl.textContent !== nText) nEl.textContent = nText;
    const more = $('#na-pm-more', root); const left = match - shown;
    if (more) { more.hidden = left <= 0; const b = $('button', more); const txt = t('rd.showMore', { n: N(Math.min(PAGE, left)), left: N(left) }); if (b.textContent !== txt) b.textContent = txt; }
  }
  function dressRow(row) {
    row.classList.add('na-row', 'na-has-menu');
    const main = $('.pm-row-main', row); const pills = $('.pm-pills', row); const acts = $('.pm-row-acts', row); if (!main || !acts) return;
    const title = $('.pm-row-title', main); const l2 = el('span', 'na-line2'); if (title) title.after(l2);
    const price = el('span', 'na-price'); main.after(price); if (pills) price.after(pills);
    // (in a row: the state and what is missing; "added by us", "changed" and "from measurements" stay on the product's own page)
    if (pills) $$('.pm-pill', pills).forEach((p) => { tagify(p, PM_TAGS); if (p.classList.contains('pm-pill-added') || p.classList.contains('pm-pill-dw') || p.textContent.trim() === t('pm.edited')) p.classList.add('na-quiet'); });
    const edit = $('[data-pm-act="edit"]', acts); const stop = $('[data-pm-act="stop"]', acts); const copy = $('[data-pm-act="copy"]', acts);
    if (edit && (stop || copy)) {
      acts.prepend(edit);
      const menu = el('div', 'na-menu');
      if (!row.classList.contains('is-off')) menu.appendChild(el('a', 'btn btn-sm', `${esc(t('pm.viewShop'))} ↗`)).setAttribute('href', '/product?id=' + encodeURIComponent(row.dataset.id));
      $$('a', menu).forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });
      if (copy) menu.appendChild(copy);
      if (stop) { stop.classList.remove('pm-btn-stop'); stop.classList.add('na-danger'); menu.appendChild(stop); }
      acts.appendChild(dotsBtn()); row.appendChild(menu);
    }
  }
  function fillRow(row, p) {
    const l2 = $('.na-line2', row); const price = $('.na-price', row); const pills = $('.pm-pills', row); if (!l2 || !price) return;
    const old = $('.pm-row-main > .muted', row);
    let line = old ? old.textContent.split(/،|·/)[0].trim() : ''; let money = '';
    if (p) {
      const c = DATA.cats.get(p.category); const from = !p.builtIn ? DATA.products.get(p.base) : null;
      line = (c ? tr(c.name) : line) + (from ? ` · ${t('pm.addedFrom', { name: tr(from.name) })}` : '');
      const on = (p.sizes || []).filter((z) => !z.off); const min = Math.min(...(on.length ? on : p.sizes || [{ surcharge: 0 }]).map((z) => Number(z.surcharge) || 0));
      if (Number.isFinite(Number(p.basePrice)) && POD.money) money = t('pm.priceFrom', { price: POD.money((Number(p.basePrice) || 0) + (Number.isFinite(min) ? min : 0)) });
    }
    if (l2.textContent !== line) l2.textContent = line;
    if (price.textContent !== money) price.textContent = money;
    if (pills) {
      const sig = missOf(p).join(',');
      if (pills.dataset.naMiss !== sig) { pills.dataset.naMiss = sig; $$('.na-m', pills).forEach((x) => x.remove()); for (const k of missOf(p)) pills.appendChild(el('span', `na-tag na-m ${MISS_TEXT[k][1]}`, esc(MISS_TEXT[k][0]))); }
    }
  }

  // =====================================================================
  // Products: the editor
  // =====================================================================
  const GROUPS = [
    { id: 'basics', secs: ['basics', 'photos'], name: T('الاسم والصور', 'Name & photos') },
    { id: 'prices', secs: ['prices'], name: T('الأسعار', 'Prices') },
    { id: 'options', secs: ['colors', 'sizes'], name: T('الألوان والمقاسات', 'Colours & sizes') },
    { id: 'avail', secs: ['avail'], name: T('الإتاحة والمخزون', 'Availability & stock') },
    { id: 'print', secs: ['print', 'tech', 'measure'], name: T('الطباعة', 'Printing') },
    { id: 'more', secs: ['danger', 'log'], name: T('السجل ووقف البيع', 'History & stop selling') },
  ];
  const GRP = { id: '', grp: 'basics' };
  const productId = () => { try { return decodeURIComponent((/#product=([^&]+)/.exec(location.hash) || [])[1] || ''); } catch (e) { return ''; } };
  const secEl = (edit, s) => (s === 'log' ? $('#pm-sec-log', edit) : $(`.pm-sec[data-sec="${s}"]`, edit));
  function setGroup(edit, id, scroll) { GRP.grp = id; edit.dataset.naGrp = id; schedule(); if (scroll) window.scrollTo(0, 0); }
  function fixEditor(root, edit) {
    const pid = productId(); const p = DATA.products.get(pid);
    const head = $('#pm-ehead', edit); if (!head) return;
    let nav = $('.na-secnav', edit);
    if (!nav) {
      nav = el('nav', 'na-secnav'); nav.setAttribute('aria-label', t('pm.sections')); head.after(nav);
      if (GRP.id !== pid) { GRP.id = pid; GRP.grp = 'basics'; }
      edit.dataset.naGrp = GRP.grp;
      nav.addEventListener('click', (e) => { const b = e.target.closest('[data-grp]'); if (b) setGroup(edit, b.dataset.grp, true); });
      const note = el('div'); note.id = 'na-pm-edit-note'; nav.after(note);
    }
    // the header: the code leaves the name's side, the tags take the shell's look
    const meta = $('.pm-ehead-text > .muted', head);
    if (meta && !meta.dataset.naDone) { meta.dataset.naDone = '1'; const code = $('bdi', meta); if (code) { const next = code.nextSibling; if (next && next.nodeType === 3) next.textContent = next.textContent.replace(/^\s*·\s*/, ''); code.remove(); } }
    const pills = $('.pm-pills', head);
    if (pills) { $$('.pm-pill', pills).forEach((x) => tagify(x, PM_TAGS)); const sig = missOf(p).filter((k) => k !== 'wait').join(','); if (pills.dataset.naMiss !== sig) { pills.dataset.naMiss = sig; $$('.na-m', pills).forEach((x) => x.remove()); for (const k of sig ? sig.split(',') : []) pills.appendChild(el('span', `na-tag na-m ${MISS_TEXT[k][1]}`, esc(MISS_TEXT[k][0]))); } }
    // the code, said once and quietly, under the name
    const basics = $('.pm-sec[data-sec="basics"] .pm-sec-body', edit);
    if (basics && pid && !$('.na-code', basics)) basics.appendChild(el('p', 'na-code', `${T('كود المنتج:', 'Product code:')} <bdi dir="ltr">${esc(pid)}</bdi> <span>· ${T('ثابت ومش بيتغيّر، وهو اللي في لينك المنتج على الموقع.', 'Fixed. It is the one in the product\'s link in the shop.')}</span>`));
    // Catalogue: prices are for looking, and Save says where the change goes
    if (!owner) {
      const prices = $('.pm-sec[data-sec="prices"]', edit);
      if (prices && !prices.classList.contains('na-locked')) {
        prices.classList.add('na-locked'); $$('input', prices).forEach((i) => { i.disabled = true; }); const foot = $('.pm-sec-foot', prices); if (foot) foot.remove();
        $('.pm-sec-body', prices).prepend(el('p', 'na-note na-cat',`${ICON.lock}<span>${T('أسعار البيع بتحددها الإدارة بس. تقدر تشوفها هنا، ولو شايف سعر محتاج يتغيّر كلّم الإدارة.', 'Only Management sets selling prices. You can see them here; if a price needs changing, tell Management.')}</span>`));
        $('.pm-sec-body .na-note', prices).style.marginBottom = '14px';
      }
      for (const b of $$('.pm-sec-foot [data-pm-save]', edit)) {
        if (b.textContent.trim() === t('pm.save')) b.textContent = T('ابعت للإدارة', 'Send to Management');
        const foot = b.closest('.pm-sec-foot');
        if (!$('.na-hint', foot)) { const h = el('span', 'na-hint', T('بيتنفّذ بعد موافقة الإدارة', 'Applied once Management approves')); const u = $('[data-pm-undo]', foot); (u || b).before(h); }
        const dirty = $('.pm-dirty', foot); if (dirty && dirty.textContent === t('pm.unsaved')) dirty.textContent = T('لسه ما اتبعتش', 'Not sent yet');
      }
    }
    const n = pid ? waitingOn('/api/admin/catalog/' + encodeURIComponent(pid)).length : 0;
    const noteBox = $('#na-pm-edit-note', edit);
    const noteHtml = owner ? (n ? `<p class="na-note na-cat warn">${ICON.clock}<span>${ar ? `${waitingText(n)} موافقتك على المنتج ده.` : `${waitingText(n)} your approval on this product.`}</span><button type="button" class="btn btn-sm" data-na-go="approvals">${T('افتح الموافقات', 'Open approvals')}</button></p>` : '')
      : n ? `<p class="na-note na-cat warn">${ICON.clock}<span>${ar ? `${waitingText(n)} موافقة الإدارة على المنتج ده. اللي على الموقع دلوقتي هو اللي قبل التعديل.` : `${waitingText(n)} Management on this product. The shop still shows it as it was.`}</span><button type="button" class="btn btn-sm" data-na-go="approvals">${T('شوف طلباتي', 'My requests')}</button></p>`
        : `<p class="na-note na-cat">${ICON.clock}<span>${T('تعديلاتك على المنتج بتتبعت للإدارة، وبتظهر على الموقع بعد ما توافق.', 'Your changes to the product go to Management and show in the shop once approved.')}</span></p>`;
    setHtml(noteBox, noteHtml);
    // the sections, in six groups
    const groups = GROUPS.filter((g) => g.secs.some((s) => secEl(edit, s)));
    if (!groups.some((g) => g.id === edit.dataset.naGrp)) edit.dataset.naGrp = GRP.grp = 'basics';
    setHtml(nav, groups.map((g) => {
      const secs = g.secs.map((s) => secEl(edit, s)).filter(Boolean);
      const dirty = secs.some((s) => $('.pm-dirty:not([hidden]):not(.pm-waiting)', s)); const wait = !dirty && secs.some((s) => $('.pm-dirty.pm-waiting:not([hidden])', s));
      const name = g.id === 'more' && !secEl(edit, 'danger') ? T('السجل', 'History') : g.name;
      return `<button type="button" class="na-chip${g.id === edit.dataset.naGrp ? ' on' : ''}" data-grp="${g.id}" aria-pressed="${g.id === edit.dataset.naGrp}">${!owner && g.id === 'prices' ? ICON.lock : ''}<span>${esc(name)}</span>${dirty ? `<i class="na-dot" title="${esc(t('pm.unsaved'))}"></i>` : wait ? `<i class="na-dot wait" title="${esc(t('ap.waitingHere'))}"></i>` : ''}</button>`;
    }).join(''));
  }
  // links inside the page that point at a section: open its group first
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('#pm-root a[href^="#pm-sec-"], #pm-root [data-pm-jump]'); const edit = $('#pm-root .pm-edit');
    if (!a || !edit) return;
    const s = a.dataset.pmJump || a.getAttribute('href').replace('#pm-sec-', ''); const g = GROUPS.find((x) => x.secs.includes(s)); if (!g) return;
    e.preventDefault(); e.stopPropagation(); setGroup(edit, g.id, false);
    setTimeout(() => { const t2 = secEl(edit, s); if (t2) t2.scrollIntoView({ block: 'start' }); }, 30);
  }, true);

  // =====================================================================
  // Ready designs
  // =====================================================================
  let PROD = '';
  function libHead(tab) {
    const list = $('#lib-list', tab);
    const mine = el('div'); mine.id = 'na-lib-mine';
    const bar = el('div', 'na-toolbar');
    const find = el('label', 'na-find', ICON.search); const q = $('#lib-q', tab);
    if (q) { find.appendChild(q); const ph = T('دوّر بالاسم أو بالكلام اللي على التصميم', 'Search by name or the words on the design'); q.placeholder = ph; q.setAttribute('aria-label', ph); }
    bar.appendChild(find);
    const up = $('#lib-up', tab); const form = $('#lib-add', tab);
    const fold = (id, title, node) => { const d = el('details', 'na-fold na-by-btn', `<summary>${esc(title)}</summary><div class="in"></div>`); d.id = id; $('.in', d).appendChild(node); return d; };
    const folds = [];
    if (up) { const b = el('button', 'btn na-second', `${ICON.up}<span class="na-wide">${T('ارفع تصميمات (ملف مضغوط)', 'Upload designs (zip)')}</span><span class="na-narrow">${T('ارفع ملف مضغوط', 'Upload a zip')}</span>`); b.type = 'button'; b.dataset.naFold = 'na-lib-zip'; bar.appendChild(b); folds.push(fold('na-lib-zip', T('ارفع تصميمات (ملف مضغوط)', 'Upload designs (zip)'), up)); }
    if (form) { const b = el('button', 'btn btn-primary na-main', `${ICON.plus}<span>${T('تصميم جاهز', 'Ready design')}</span>`); b.type = 'button'; b.dataset.naFold = 'na-lib-add'; bar.appendChild(b); folds.push(fold('na-lib-add', T('تصميم جاهز جديد: من رابط مشاركة', 'New ready design: from a share link'), form)); }
    tab.addEventListener('click', (e) => { const b = e.target.closest('[data-na-fold]'); if (!b) return; for (const f of folds) f.open = f.id === b.dataset.naFold ? !f.open : false; const f = $('#' + b.dataset.naFold); if (f && f.open) { const i = $('input:not([type=file]):not([type=checkbox]), button', $('.in', f)); if (i) i.focus({ preventScroll: true }); if (f.getBoundingClientRect().top < 70) f.scrollIntoView({ block: 'center' }); } });
    const chips = $('#lib-chips', tab); if (chips) chips.classList.add('na-chips');
    const filters = el('div', 'na-filters');
    const prod = el('select', 'na-select'); prod.id = 'na-lib-prod'; prod.setAttribute('aria-label', T('المنتج', 'Product')); prod.innerHTML = `<option value="">${T('كل المنتجات', 'All products')}</option>`;
    prod.addEventListener('change', () => { PROD = prod.value; schedule(); });
    for (const id of ['lib-fcat', 'lib-fart', 'lib-sort']) { const s = $('#' + id, tab); if (s) { s.classList.add('na-select'); filters.appendChild(s); if (id === 'lib-fcat') filters.appendChild(prod); } }
    const count = el('div', 'na-count'); count.id = 'na-lib-count'; count.innerHTML = '<span></span><div class="end"></div>';
    const all = $('#lib-all', tab); if (all) $('.end', count).appendChild(all);
    // Management's switch (text-only designs on the picture-design products): behind a quiet button beside the filters
    const rule = $('#lib-rule', tab);
    if (rule) { const d = fold('na-lib-set', T('إعداد العرض', 'Display setting'), rule); d.classList.add('na-set'); folds.push(d); const b = el('button', 'btn na-setbtn', T('إعداد العرض', 'Display setting')); b.type = 'button'; b.dataset.naFold = 'na-lib-set'; filters.appendChild(b); }
    tab.prepend(mine, bar, ...folds, ...(chips ? [chips] : []), filters, count);
    list.classList.add('na-gallery');
    // wording: «الموقع», never «المتجر»
    const help = $('p.muted', form || tab); if (form && help) help.textContent = T('اعمل التصميم في المحرر، ودوس «مشاركة» وانسخ الرابط، وبعدين الصقه هنا. هيتضاف للموقع ويتظبط على كل المنتجات.', 'Make the design in the editor, tap Share and copy the link, then paste it here. It is added to the shop and fits every product.');
  }
  function fixLibrary() {
    const tab = $('#tab-library'); const list = tab && $('#lib-list', tab); if (!list) return;
    if (!$('.na-toolbar', tab)) libHead(tab);
    mineNote($('#na-lib-mine', tab), '/api/admin/library');
    // state chips: the page's own, in the shell's look
    const n = {};
    for (const c of $$('#lib-chips .chip', tab)) {
      c.classList.add('na-chip'); c.classList.toggle('on', c.classList.contains('active')); if (c.dataset.rdFilter === 'deleted') c.classList.add('na-apart');
      const cnt = $('.rd-chip-n', c); if (cnt) { n[c.dataset.rdFilter] = D(cnt.textContent); const s = el('small', '', esc(cnt.textContent)); cnt.replaceWith(s); } else { const s = $('small', c); if (s) n[c.dataset.rdFilter] = D(s.textContent); }
    }
    const onChip = $('#lib-chips .chip.active', tab); const view = (onChip || { dataset: {} }).dataset.rdFilter || 'all';
    // (a row of chips that scrolls sideways on a phone: the chosen one is brought into view)
    const chipBox = $('#lib-chips', tab);
    if (onChip && chipBox && chipBox.dataset.naView !== view) { chipBox.dataset.naView = view; if (chipBox.scrollWidth > chipBox.clientWidth) chipBox.scrollLeft += onChip.getBoundingClientRect().left - chipBox.getBoundingClientRect().left - (chipBox.clientWidth - onChip.offsetWidth) / 2; }
    // the product filter (new): which designs are offered on one product
    const prod = $('#na-lib-prod', tab);
    if (prod && DATA.lib && !prod.dataset.filled) {
      prod.dataset.filled = '1'; const cnt = new Map();
      for (const d of DATA.lib.designs) if (!d.deleted) for (const id of d.products || []) cnt.set(id, (cnt.get(id) || 0) + 1);
      prod.innerHTML = `<option value="">${T('كل المنتجات', 'All products')}</option>` + [...cnt.entries()].sort((a, b) => b[1] - a[1]).map(([id, c]) => { const p = DATA.products.get(id); return p ? `<option value="${esc(id)}">${esc(tr(p.name))} (${N(c)})</option>` : ''; }).join('');
    }
    const byId = DATA.lib ? new Map(DATA.lib.designs.map((d) => [d.id, d])) : new Map();
    const tiles = $$('.rd-row', list); let drawn = 0;
    for (const row of tiles) {
      dressTile(row, byId.get(row.dataset.rdRow));
      const d = byId.get(row.dataset.rdRow); const hide = Boolean(PROD && d && !(d.products || []).includes(PROD)); if (row.hidden !== hide) row.hidden = hide; if (!hide) drawn += 1;
    }
    const real = $('#lib-count', tab); const match = real ? D(real.textContent) : 0;
    const span = $('#na-lib-count > span', tab);
    const text = !tiles.length ? '' : view === 'deleted' && real ? real.textContent : ar ? `ظاهر ${N(drawn)} من ${N(match)} تصميم` : `Showing ${drawn} of ${match} designs`;
    if (span && span.textContent !== text) span.textContent = text;
    const pickAll = $('#lib-all .rd-pickall', tab);
    if (pickAll) { const want = ar ? ` علّم على الكل (${N(match)})` : ` Tick all (${match})`; const node = [...pickAll.childNodes].find((x) => x.nodeType === 3 && x.textContent.trim()); if (node && node.textContent !== want) node.textContent = want; }
    $$('#lib-bar .btn, #lib-list .lib-more .btn', tab).forEach((b) => b.classList.remove('btn-sm'));
    const set = $('#na-lib-set', tab); const rule = $('#lib-rule', tab);
    const setBtn = $('.na-setbtn', tab);
    if (set && rule && setBtn) { if (setBtn.hidden !== rule.hidden) setBtn.hidden = rule.hidden; if (rule.hidden && set.open) set.open = false; }
  }
  function dressTile(row, d) {
    const main = $('.rd-main', row); if (!main) return;
    const img = $('.rd-thumb img', row);
    if (img && img.dataset.zoom && !img.dataset.naBig) { img.dataset.naBig = '1'; try { const z = JSON.parse(img.dataset.zoom); if (z[0]) img.src = z[0]; } catch (e) { /* the small one stays */ } }
    if (!row.classList.contains('na-tile')) {
      row.classList.add('na-tile', 'na-has-menu');
      $$('.rd-pill', row).forEach((p) => tagify(p, RD_TAGS));
      const title = $('.rd-title', main); const l2 = el('span', 'na-line2'); if (title) title.after(l2);
      const acts = $('.rd-acts', row); const act = acts && $('[data-rd-act="pause"], [data-rd-act="show"], [data-rd-act="back"]', acts); const del = acts && $('[data-rd-act="delete"]', acts); const open = acts && $('a.btn', acts);
      if (act) {
        if (act.dataset.rdAct === 'show') { act.title = act.textContent.trim(); act.textContent = T('اظهره', 'Show'); }
        act.classList.remove('btn-dark');
        if (del || open) {
          const menu = el('div', 'na-menu');
          const big = el('button', 'btn btn-sm', T('صورة أكبر', 'Bigger picture')); big.type = 'button'; big.addEventListener('click', () => { const th = $('.rd-thumb', row); if (th) th.click(); }); menu.appendChild(big);
          if (open) menu.appendChild(open);
          if (del) { del.classList.remove('btn-danger'); del.classList.add('na-danger'); menu.appendChild(del); }
          acts.appendChild(dotsBtn()); row.appendChild(menu);
        }
      }
    }
    const l2 = $('.na-line2', row); const old = $('.rd-main > .muted', row);
    // (the tile says the theme; the rest of the row's line, who added it and when, stays as its tooltip)
    if (l2) { const cat = old ? old.textContent.split(/،|·/)[0].trim() : ''; if (l2.textContent !== cat) l2.textContent = cat; if (old && l2.title !== old.textContent) l2.title = old.textContent; }
  }

  // ---------- keep the three screens dressed while the real page redraws them ----------
  let queued = false; let mo = null;
  const roots = () => [$('#pm-root'), $('#tab-library')].filter(Boolean);
  function run() {
    queued = false;
    if (mo) mo.disconnect();
    try {
      const root = $('#pm-root');
      if (root) { const edit = $('.pm-edit', root); const top = $('.pm-top', root); if (edit) fixEditor(root, edit); else if (top) fixList(root, top); }
      fixLibrary();
    } catch (e) { console.log('catalogue mod', String(e && e.stack ? e.stack : e).slice(0, 400)); }
    if (mo) for (const r of roots()) mo.observe(r, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  }
  function schedule() { if (queued) return; queued = true; setTimeout(run, 16); }
  mo = new MutationObserver(schedule);
  window.__naCatFix = run; window.__naCatReload = loadData;
  run(); loadData();
})();
