// Mock-up only: Production, Review, DTF film and Printing houses inside the new shell. Run in the page after the
// shell is up. Production and Review keep the page's real elements and real buttons (mod.css lays the layout over
// them; this file adds "being made now" as rows, the job card as a side panel and a large picture). DTF film and
// Printing houses are drawn again from the dashboard's own answers; presses there change this page's copy only,
// except the film PDF, which the page's own button builds. window.__naProd.idle() resolves when a screen is drawn.
(function () {
  'use strict';
  if (window.__naProd) return;
  const ar = (document.documentElement.lang || 'ar') !== 'en';
  const T = (a, e) => (ar ? a : e);
  const N = (n) => (ar ? String(n).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]) : String(n));
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const P = window.POD || {};
  const t = (k, p) => (P.t ? P.t(k, p) : k);
  const has = (k) => Boolean(window.POD_STRINGS && window.POD_STRINGS[k]);
  const tr = (o) => (P.tr ? P.tr(o) : o && typeof o === 'object' ? o[ar ? 'ar' : 'en'] || o.en || '' : o || '');
  const SEP = ar ? '، ' : ' · ';
  const listed = (s) => (ar ? String(s).replace(/ · /g, '، ') : String(s));
  const $ = (id) => document.getElementById(id);
  const phone = () => matchMedia('(max-width: 999px)').matches;
  const isOwner = () => Boolean(document.querySelector('.na-side [data-go="staff"]'));
  const api = async (url) => {
    const r = await fetch(url, { headers: { Authorization: 'Bearer ' + (sessionStorage.getItem('pod-admin-token') || '') } });
    if (!r.ok) throw new Error(url + ' ' + r.status);
    return r.json();
  };
  const SVG = {
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    zoom: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/>',
    truck: '<path d="M1 6h13v10H1z"/><path d="M14 9h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
    file: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6"/>',
  };
  const I = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG[n] || ''}</svg>`;
  const day0 = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
  const daysAgo = (iso) => Math.max(0, Math.round((day0(Date.now()) - day0(iso)) / 864e5));
  const since = (iso) => { const n = daysAgo(iso); return n === 0 ? T('من النهارده', 'since today') : n === 1 ? T('من امبارح', 'since yesterday') : n === 2 ? T('من يومين', 'for 2 days') : n <= 10 ? T(`من ${N(n)} أيام`, `for ${n} days`) : T(`من ${N(n)} يوم`, `for ${n} days`); };
  const dShort = (iso) => (daysAgo(iso) === 0 ? T('النهارده', 'today') : new Date(iso).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { day: 'numeric', month: ar ? 'long' : 'short' }));
  const dLong = (ymd) => new Date(String(ymd).slice(0, 10) + 'T12:00:00Z').toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const pieces = (n) => (ar ? (n === 1 ? 'قطعة واحدة' : n === 2 ? 'قطعتين' : n <= 10 ? `${N(n)} قطع` : `${N(n)} قطعة`) : n === 1 ? '1 item' : `${n} items`);
  const prods = (n) => (ar ? (n === 1 ? 'منتج واحد' : n === 2 ? 'منتجين' : n <= 10 ? `${N(n)} منتجات` : `${N(n)} منتج`) : n === 1 ? '1 product' : `${n} products`);
  let work = Promise.resolve();
  const run = (fn) => { work = work.then(fn).catch((e) => console.log('na-prod', String(e && e.message || e))); return work; };

  // ---------- the shell's toast and dialog ----------
  let toastTimer = 0;
  function toast(text, undo) {
    document.querySelectorAll('.na-toast').forEach((e) => e.remove());
    const el = document.createElement('div'); el.className = 'na-toast'; el.setAttribute('role', 'status');
    el.innerHTML = `<span>${esc(text)}</span>${undo ? `<button type="button">${T('تراجع', 'Undo')}</button>` : ''}`;
    if (undo) el.querySelector('button').addEventListener('click', () => { el.remove(); undo(); });
    document.body.appendChild(el);
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.remove(), 9000);
  }
  function closeDialog() { document.querySelectorAll('.na-dialog, .na-scrim.top').forEach((e) => e.remove()); }
  const noToast = () => document.querySelectorAll('.na-toast').forEach((e) => e.remove());
  /** html: the dialog's inside (h3, p, form…); ok: { label, cls, run(dialog) -> false to stay open }. */
  function dialog(html, ok, cancelLabel) {
    closeDialog(); noToast();
    const sc = document.createElement('div'); sc.className = 'na-scrim top';
    const d = document.createElement('div'); d.className = 'na-dialog'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = `${html}<div class="acts"><button type="button" class="btn" data-x>${esc(cancelLabel || T('إلغاء', 'Cancel'))}</button>${ok ? `<button type="button" class="btn ${ok.cls || 'btn-primary'}" data-ok>${ok.icon ? I(ok.icon) : ''}${esc(ok.label)}</button>` : ''}</div>`;
    document.body.append(sc, d);
    sc.addEventListener('click', closeDialog); d.querySelector('[data-x]').addEventListener('click', closeDialog);
    if (ok) d.querySelector('[data-ok]').addEventListener('click', () => { if (ok.run(d) !== false) closeDialog(); });
    return d;
  }
  function closePanel() { document.querySelectorAll('.na-order, .na-scrim:not(.top)').forEach((e) => e.remove()); }

  // ---------- a picture opened large ----------
  function zoom(urls, title, k) {
    document.querySelectorAll('.na-zoom').forEach((e) => e.remove());
    let i = k || 0; const z = document.createElement('div'); z.className = 'na-zoom'; z.setAttribute('role', 'dialog');
    const draw = () => {
      z.innerHTML = `<div class="bar"><b>${esc(title || '')}</b><button type="button" data-zx aria-label="${T('إغلاق', 'Close')}">✕</button></div><div class="view"><img src="${esc(urls[i])}" alt=""></div>
        <div class="more">${urls.length > 1 ? `<button type="button" data-zp>${ar ? '→' : '←'}</button><span>${N(i + 1)} / ${N(urls.length)}</span><button type="button" data-zn>${ar ? '←' : '→'}</button>` : `<span>${z.classList.contains('big') ? T('دوس تاني عشان ترجع', 'Tap again to fit') : T('دوس على الصورة عشان تكبّرها أكتر', 'Tap the picture to make it bigger')}</span>`}</div>`;
    };
    z.addEventListener('click', (e) => {
      if (e.target.closest('[data-zx]')) { z.remove(); return; }
      if (e.target.closest('[data-zp]')) { i = (i + urls.length - 1) % urls.length; z.classList.remove('big'); draw(); return; }
      if (e.target.closest('[data-zn]')) { i = (i + 1) % urls.length; z.classList.remove('big'); draw(); return; }
      if (e.target.closest('.view img')) { z.classList.toggle('big'); draw(); return; }
      if (e.target.closest('.view')) z.remove();
    });
    draw(); document.body.appendChild(z);
  }

  // =====================================================================================================
  // Production (tab "queue"). The real screen does the work: its rows with the order's progress and shelf, the
  // printing-house states, "gather and ship", the packing list, the toasts with Undo. mod.css lays the shell's layout
  // over those elements; this adds the two things the real screen lacks: "being made now" as rows like the rest, and
  // the job card ("details and files") as a side panel with the design large. Both are made of the page's own parts
  // (copies of its nodes), so every press still reaches the page's own handlers.
  // =====================================================================================================
  const J = { id: null };
  const qTab = () => $('tab-queue');
  const one = (root, sel) => (root ? root.querySelector(sel) : null);
  /** An item's real row (waiting) or card (being made): both carry its "send to a printing house" button. */
  function realOf(id) {
    const b = one(qTab(), `#current .now-printing > div:not(.na-jrow) [data-send-toggle="${CSS.escape(id)}"], #up-next .queue-row > .queue-actions [data-send-toggle="${CSS.escape(id)}"]`);
    return b ? b.closest('.now-printing, .queue-row') : null;
  }
  const pillsOf = (el) => [...el.children].filter((e) => e.matches('span.pill, span.qty-pieces'));
  const asBtn = (b, cls) => { const c = b.cloneNode(true); c.className = `btn ${cls}${b.classList.contains('btn-primary') ? ' btn-primary' : ''}`; c.disabled = false; return c.outerHTML; };
  /** "Being made now": the page draws one big card per item; here each becomes a row (the card's parts feed the job card). */
  function tidyQueue() {
    const tab = qTab(); if (!tab) return;
    tab.querySelectorAll('#current .now-printing').forEach((card) => {
      if (card.querySelector(':scope > .na-jrow')) return;
      const body = [...card.children].find((c) => c.querySelector(':scope > dl.spec')); const send = one(body, '[data-send-toggle]'); if (!body || !send) return;
      const id = send.dataset.sendToggle; const dd = body.querySelectorAll(':scope > dl.spec > dd'); const imgs = [...card.querySelectorAll(':scope > .previews img')];
      const txt = (e) => (e ? e.textContent.replace(/\s+/g, ' ').replace(/ ([،,])/g, '$1').trim() : '');
      const line = [txt(dd[0]), dd[2] && !dd[2].querySelector('table') ? txt(dd[2]) : ''].filter(Boolean).join(SEP);
      const house = one(body, ':scope > .house-line');
      const acts = [...body.querySelectorAll(':scope > .row > button')].filter((b) => b.dataset.houseBack || b.dataset.status === 'printed' || b.dataset.redo);
      const row = document.createElement('div'); row.className = 'na-jrow';
      row.innerHTML = `${imgs[0] ? `<img src="${esc(imgs[0].getAttribute('src'))}" alt="" data-zoom="${esc(JSON.stringify(imgs.map((i) => i.getAttribute('src'))))}">` : '<span></span>'}
        <div><strong>${esc(txt(dd[1]))}</strong> ${pillsOf(body).map((p) => p.outerHTML).join(' ')}${house ? house.outerHTML : ''}<div class="muted small">${esc(line)}</div></div>
        <div class="queue-actions"><button type="button" class="btn btn-sm" data-na-job="${esc(id)}">${esc(t('admin.details'))}</button>${acts.map((b) => asBtn(b, 'btn-sm')).join('')}</div>`;
      card.insertBefore(row, card.firstChild);
    });
  }
  function closeJob() {
    J.id = null; closePanel();
    // (the page keeps its own "details open" mark on waiting rows: put it back as it was)
    if (qTab()) qTab().querySelectorAll('#up-next .queue-row.is-open > .queue-actions [data-toggle-item]').forEach((b) => b.click());
  }
  /** The job card: header, the design large, the facts, the print files, the folds, the actions; all from the real parts. */
  function drawJob() {
    const id = J.id; const old = document.querySelector('.na-job');
    if (!id) { if (old) closePanel(); return; }
    const box = realOf(id);
    if (!box) { J.id = null; closePanel(); return; } // finished, or gone from the lists
    const isCard = box.classList.contains('now-printing');
    const det = isCard ? [...box.children].find((c) => c.querySelector(':scope > dl.spec')) : [...box.querySelectorAll(':scope > .queue-details')].find((d) => d.querySelector(':scope > dl.spec'));
    if (!det) { const tg = one(box, ':scope > .queue-actions [data-toggle-item]'); if (tg && !box.classList.contains('is-open')) tg.click(); return; } // the page draws the details, the watcher comes back here
    const ae = document.activeElement; if (old && old.dataset.id === id && ae && old.contains(ae) && ae.tagName === 'TEXTAREA') return; // typing: leave it
    const y = old && old.dataset.id === id ? old.scrollTop : 0;
    const pairs = []; let cur = null;
    [...one(det, ':scope > dl.spec').children].forEach((el) => { if (el.tagName === 'DT') { cur = { key: el.textContent.trim(), html: el.outerHTML, text: '' }; pairs.push(cur); } else if (cur) { cur.html += el.outerHTML; cur.text += ' ' + el.textContent.replace(/\s+/g, ' ').replace(/ ([،,])/g, '$1').trim(); } });
    const K = { order: t('admin.spec.order'), product: t('admin.spec.product'), ship: t('admin.spec.shipTo'), phone: t('admin.spec.phone'), email: t('admin.spec.email'), pay: t('admin.spec.payment'), coupon: t('coupon.discount') };
    const get = (k) => pairs.find((p) => p.key === k); const who = [K.ship, K.phone, K.email].map(get).filter(Boolean);
    const facts = pairs.filter((p) => !Object.values(K).includes(p.key));
    facts.forEach((f) => { f.html = f.html.replace(/<\/bdi>(?:، | · )<bdi dir="ltr">([^<]*px[^<]*)<\/bdi>/g, '</bdi><div class="muted small"><bdi dir="ltr">$1</bdi></div>'); });
    const showOrder = one(box, '[data-show-order]');
    const info = isCard ? det : box.children[1];
    const name = (get(K.product) || { text: (one(info, 'strong') || {}).textContent || '' }).text.trim();
    const urls = isCard ? [...box.querySelectorAll(':scope > .previews img')].map((i) => i.getAttribute('src')) : (() => { try { return JSON.parse(one(box, ':scope > img').dataset.zoom); } catch (e) { return [one(box, ':scope > img').getAttribute('src')]; } })();
    const house = one(info, ':scope > .house-line');
    const files = [...det.querySelectorAll(':scope > .print-files-block, :scope > .import-info')].map((n) => n.outerHTML).join('');
    const back = one(det, ':scope > .back-review');
    const sent = [...(isCard ? det.querySelectorAll(':scope > .send-history, :scope > .send-panel') : box.querySelectorAll(':scope > .queue-details > .send-history, :scope > .queue-details > .send-panel'))].map((n) => n.outerHTML).join('');
    const btns = [...(isCard ? det.querySelectorAll(':scope > .row > button') : box.querySelectorAll(':scope > .queue-actions > button:not([data-toggle-item])'))].sort((a, b) => Number(b.classList.contains('btn-primary')) - Number(a.classList.contains('btn-primary')));
    closePanel();
    const sc = document.createElement('div'); sc.className = 'na-scrim'; const p = document.createElement('aside'); p.className = 'na-order na-job'; p.dataset.id = id; p.setAttribute('aria-label', t('admin.details'));
    p.innerHTML = `<header><div class="na-job-h"><h2>${esc(name)}</h2>${pillsOf(info).map((x) => x.outerHTML).join(' ')}</div><button type="button" class="btn btn-sm x" data-na-close aria-label="${T('إغلاق', 'Close')}">✕</button>
        <div class="na-job-sub"><span>${esc((get(K.order) || { text: '' }).text.trim())}</span>${showOrder ? showOrder.outerHTML : ''}</div>${house ? house.outerHTML : ''}</header>
      <div class="na-card na-job-top${urls.length === 1 ? ' one' : ''}"><div class="na-shot">${urls.map((u, k) => `<button type="button" data-jz="${k}" aria-label="${T('كبّر الصورة', 'Open the picture large')}"><img src="${esc(u)}" alt=""><span class="cap">${I('zoom')}${T('كبّر', 'Enlarge')}</span></button>`).join('')}</div>
        <div><h3>${T('المواصفات', 'What to make')}</h3><dl class="spec">${facts.map((f) => f.html).join('')}</dl></div></div>
      ${files ? `<div class="na-card na-job-files">${files}</div>` : ''}
      ${sent ? `<div class="na-card na-job-send">${sent}</div>` : ''}
      ${who.length ? `<details class="na-fold"><summary>${T('العميل والعنوان', 'Customer and address')}</summary><div class="in"><dl class="spec">${who.map((f) => f.html).join('')}</dl></div></details>` : ''}
      ${back ? back.outerHTML : ''}
      <div class="na-actions">${btns.map((b) => asBtn(b, '')).join('')}</div>`;
    document.body.append(sc, p); p.scrollTop = y;
    sc.addEventListener('click', closeJob);
    p.querySelector('[data-na-close]').addEventListener('click', closeJob);
    p.querySelectorAll('[data-jz]').forEach((b) => b.addEventListener('click', () => zoom(urls, name, Number(b.dataset.jz))));
  }
  let qWatch = null;
  function showQueue() {
    const tab = qTab(); if (!tab) return;
    tidyQueue(); drawJob();
    if (!qWatch) { qWatch = new MutationObserver(() => { tidyQueue(); drawJob(); }); ['current', 'up-next'].forEach((id) => $(id) && qWatch.observe($(id), { childList: true })); }
  }
  // "Details and files" opens the card (the page has already marked the row open and drawn its details).
  document.addEventListener('click', (e) => {
    const c = e.target.closest && e.target.closest('[data-na-job]'); if (c) { J.id = c.dataset.naJob; drawJob(); return; }
    const tg = e.target.closest && e.target.closest('[data-toggle-item]'); if (tg && document.body.classList.contains('na')) { const id = tg.dataset.toggleItem; const box = realOf(id); if (box && box.classList.contains('is-open')) { J.id = id; drawJob(); } else if (J.id === id) { J.id = null; closePanel(); } return; }
    // presses that lead to another screen: the shell's menu follows
    const t0 = e.target.closest && e.target.closest('#tab-queue [data-gather-ship], #tab-queue [data-show-order], #tab-queue [data-pay-open], #tab-queue .stat-review, #tab-queue [data-go-tab], .na-job [data-go-tab]');
    if (t0 && window.__naGo) { const to = t0.dataset.goTab || (t0.classList.contains('stat-review') ? 'review' : 'orders'); setTimeout(() => window.__naGo(to), 0); }
  });
  // A thumbnail opens large, with a way to close it and to double it (the page's own tap-zoom has neither).
  document.addEventListener('click', (e) => {
    const img = e.target.closest && e.target.closest('body.na #tab-queue img[data-zoom], body.na #tab-queue .gather-items img');
    if (!img) return;
    e.stopPropagation(); e.preventDefault();
    let urls = [img.getAttribute('src')]; try { if (img.dataset.zoom) urls = JSON.parse(img.dataset.zoom); } catch (err) { /* one picture */ }
    const holder = img.closest('.queue-row, .na-jrow, li'); const name = holder ? (holder.querySelector('strong, .gather-item-name bdi') || {}).textContent || '' : '';
    zoom(urls, name);
  }, true);

  // =====================================================================================================
  // Review (tab "review"): the real screen stays; headings by who it waits for, and the phone sheet (mod.css)
  // =====================================================================================================
  let rvWatch = null;
  function tidyReview() {
    const list = $('rv-list'); if (!list) return;
    const items = [...list.querySelectorAll(':scope > .rv-item')]; let mine = 0; let theirs = 0;
    for (const a of items) { const pill = a.querySelector('.rv-head .rv-line .pill'); const m = Boolean(pill && pill.classList.contains('review')); if (m) mine++; else theirs++; if (a.classList.contains('na-rv-mine') !== m || !a.classList.contains(m ? 'na-rv-mine' : 'na-rv-theirs')) { a.classList.toggle('na-rv-mine', m); a.classList.toggle('na-rv-theirs', !m); } }
    const head = (k, n, title, sub) => { let h = list.querySelector(`:scope > .na-rv-h[data-k="${k}"]`); if (!n) { if (h) h.remove(); return; } const html = `${esc(title)}<small>${esc(sub)}</small>`; if (!h) { h = document.createElement('h2'); h.className = 'na-h2 na-rv-h'; h.dataset.k = k; list.appendChild(h); } if (h.innerHTML !== html) h.innerHTML = html; };
    head('mine', mine, T(`مستنية مراجعتك (${N(mine)})`, `Waiting for your review (${mine})`), T('الأقدم الأول. مفيش حاجة هنا بتتطبع قبل ما توافق عليها.', 'Oldest first. Nothing here prints before you approve it.'));
    head('theirs', theirs, T(`مستنية العميل (${N(theirs)})`, `Waiting for the customer (${theirs})`), T('مفيش حاجة مطلوبة منك غير لو العميل اتأخر.', 'Nothing for you to do unless the customer is slow.'));
    if (items.length && !mine && !list.querySelector(':scope > .na-empty')) { const e = document.createElement('div'); e.className = 'na-empty'; e.innerHTML = `<b>${T('مفيش حاجة مستنية مراجعتك', 'Nothing is waiting for your review')}</b>${T('التصميمات اللي محتاجة قرارك هتظهر هنا.', 'Designs that need your decision show here.')}`; list.appendChild(e); } else if (mine) list.querySelectorAll(':scope > .na-empty').forEach((e) => e.remove());
    const open = Boolean(list.querySelector('.rv-item.is-open')) && !$('tab-review').hidden;
    document.body.classList.toggle('na-rv-open', open);
    if (phone()) list.querySelectorAll('[data-rv-act="changes"]').forEach((b) => { const s = '✎ ' + T('اطلب تعديلات', 'Ask for changes'); if (b.textContent !== s) b.textContent = s; });
  }
  function showReview() {
    const list = $('rv-list'); if (!list) return;
    tidyReview();
    if (!rvWatch) { rvWatch = new MutationObserver(() => tidyReview()); rvWatch.observe(list, { childList: true }); }
  }
  document.addEventListener('click', (e) => {
    const head = e.target.closest && e.target.closest('body.na #rv-list .rv-item:not(.is-open) .rv-head');
    if (head && !e.target.closest('button, a, input, label')) { const b = head.querySelector('[data-rv-toggle]'); if (b) b.click(); }
  });

  // =====================================================================================================
  // DTF film (tab "film")
  // =====================================================================================================
  const F = { items: null, picked: new Set(), seen: new Set() };
  const nb = (v) => String(v).replace(/ /g, '\u00a0');
  const specOf = (r) => [tr(r.color && r.color.name), tr(r.size && r.size.label)].filter(Boolean);
  const stPill = (st) => `<span class="pill ${esc(st)}">${esc(t('admin.status.' + st))}</span>`;
  const exPill = (d) => (d && d.speed === 'express' ? `<span class="pill dlv-express-pill">${esc(t('delivery.express'))}</span>` : '');
  async function loadFilm() {
    const [d, o] = await Promise.all([api('/api/admin/dtf-items'), api('/api/admin/orders').catch(() => ({ orders: [] }))]); F.roll = d.rollWidthIn;
    // (The film list does not carry the order's delivery: read from the orders, as the page does. Express first.)
    const dl = new Map((o.orders || []).map((x) => [x.id, x.delivery])); const ex = (i) => ((i.delivery || {}).speed === 'express' ? 0 : 1);
    F.items = (d.items || []).map((i) => ({ ...i, delivery: i.delivery || dl.get(i.orderId) || null })).sort((a, b) => ex(a) - ex(b));
    for (const it of F.items) if (!F.seen.has(it.id)) { F.seen.add(it.id); if (!it.filmBatch) F.picked.add(it.id); }
    for (const id of [...F.picked]) if (!F.items.some((i) => i.id === id)) F.picked.delete(id);
  }
  function drawFilm() {
    const tab = $('tab-film'); if (!tab || !F.items) return;
    let box = $('na-film'); if (!box) { box = document.createElement('div'); box.id = 'na-film'; box.className = 'na-mod'; tab.insertBefore(box, tab.firstChild); }
    const n = F.picked.size; const all = F.items.length; const cmw = Math.round((F.roll || 22) * 2.54);
    const row = (it) => { const line = [it.orderNumber, t('admin.spec.itemOf', { i: it.position, n: it.of }), ...specOf(it), it.sides.map((s) => `${tr(s.name)} ${t('admin.cmSize', { w: P.num ? P.num(s.widthIn * 2.54) : s.widthIn * 2.54, h: P.num ? P.num(s.heightIn * 2.54) : s.heightIn * 2.54 })}`).join(' + ')].join(SEP);
      return `<label class="na-row na-tick"><input type="checkbox" data-film-pick="${esc(it.id)}" ${F.picked.has(it.id) ? 'checked' : ''}><img src="${esc((it.sides[0] || {}).previewUrl)}" alt=""><div class="na-txt"><div class="na-l1"><b>${esc(tr(it.productName))}</b>${stPill(it.status)}${exPill(it.delivery)}${it.filmBatch ? `<span class="na-tag green">${esc(t('admin.onFilm', { id: it.filmBatch.id }))}</span>` : ''}</div><small>${esc(line)}</small></div></label>`; };
    box.innerHTML = `<div class="na-toolbar"><p class="na-lead">${T(`اختار قطع DTF اللي هتتطبع مع بعض، وإحنا نرصّها على فيلم عرضه ${cmw} سم.`, `Choose the DTF items to print together; they are nested on ${cmw} cm film.`)}</p>
        <button type="button" class="btn btn-primary na-main" data-f="build" ${n ? '' : 'disabled'}>${I('file')}${esc(t('admin.filmBuild'))}</button></div>
      ${all ? `<section class="na-sec"><h2 class="na-h2">${T('قطع DTF المستنية', 'DTF items waiting')}<small class="na-count">${T(`${N(n)} من ${N(all)} مختارة`, `${n} of ${all} chosen`)}</small><button type="button" class="na-linkish" data-f="${n === all ? 'none' : 'all'}">${n === all ? T('شيل الاختيار', 'Choose none') : T('اختار الكل', 'Choose all')}</button></h2>${F.msg ? `<p class="na-note ok">✓ ${esc(F.msg)}</p>` : ''}<div class="na-list">${F.items.map(row).join('')}</div></section>`
    : `<div class="na-empty"><b>${T('مفيش قطع DTF مستنية', 'No DTF items are waiting')}</b>${T('أي قطعة طريقة طباعتها DTF بتظهر هنا لوحدها.', 'Any item printed by DTF shows here by itself.')}</div>`}
      <details class="na-fold"><summary>${T('الفيلم بيتعمل إزاي؟', 'How the film is made')}</summary><div class="in"><p style="margin:0;color:var(--ink-2);line-height:1.7">${esc(t('admin.filmText'))}</p></div></details>`;
  }
  async function buildFilm() {
    // The page's own button does the work (a real PDF from the local copy): its boxes follow the ticks here.
    document.querySelectorAll('#film-list [data-film]').forEach((c) => { c.checked = F.picked.has(c.dataset.film); });
    const real = $('film-build'); if (!real) return; real.disabled = false; real.click();
    for (let k = 0; k < 60; k++) { await new Promise((r) => setTimeout(r, 250)); if (($('film-msg').textContent || '').trim() && !real.disabled) break; }
    F.msg = ($('film-msg').textContent || '').trim(); F.picked.clear(); await loadFilm(); drawFilm();
  }
  async function showFilm() { if (!$('tab-film')) return; await loadFilm(); drawFilm(); }

  // =====================================================================================================
  // Printing houses (tab "houses")
  // =====================================================================================================
  const H = { d: null, map: {}, group: {}, open: new Set(), form: null };
  async function loadHouses() {
    H.d = await api('/api/admin/houses'); H.map = { ...(H.d.productHouses || {}) }; H.group = {};
    // A group's printing house: what most of its products have today (the real build stores the group's own choice).
    for (const c of H.d.categories) { const ps = H.d.products.filter((p) => p.category === c.id); const cnt = {}; ps.forEach((p) => { const h = H.map[p.id] || ''; cnt[h] = (cnt[h] || 0) + 1; }); let best = ''; let n = 0; for (const [h, k] of Object.entries(cnt)) if (k > n || (k === n && h && !best)) { best = h; n = k; } H.group[c.id] = best; }
  }
  const hName = (id) => { const h = H.d.houses.find((x) => x.id === id); return h ? h.name : ''; };
  const hOpts = (sel, first) => `${first || ''}${H.d.houses.map((h) => `<option value="${esc(h.id)}" ${sel === h.id ? 'selected' : ''}>${esc(h.name)}</option>`).join('')}`;
  function drawHouses() {
    const tab = $('tab-houses'); if (!tab || !H.d) return;
    let box = $('na-houses'); if (!box) { box = document.createElement('div'); box.id = 'na-houses'; box.className = 'na-mod'; tab.insertBefore(box, tab.firstChild); }
    const d = H.d; const uses = (id) => Object.values(H.map).filter((h) => h === id).length; const set = d.products.filter((p) => H.map[p.id]).length;
    const f = H.form; const fh = f && f.id ? d.houses.find((x) => x.id === f.id) || {} : {};
    const form = !f ? '' : `<div class="na-card na-form-card" id="na-house-form"><h2>${esc(t(f.id ? 'houses.editTitle' : 'houses.addTitle'))}</h2>
        <div class="na-form"><div class="two"><label>${esc(t('houses.name'))}<input type="text" id="na-h-name" dir="auto" maxlength="80" value="${esc(fh.name || '')}"></label><label>${esc(t('houses.prefer'))}<select id="na-h-prefer"><option value="whatsapp" ${fh.prefer !== 'email' ? 'selected' : ''}>${esc(t('houses.byWhatsApp'))}</option><option value="email" ${fh.prefer === 'email' ? 'selected' : ''}>${esc(t('houses.byEmail'))}</option></select></label></div>
          <div class="two"><label>${esc(t('houses.whatsapp'))}<input type="tel" dir="ltr" placeholder="01012345678" value="${esc(fh.whatsapp ? '+' + fh.whatsapp : '')}"></label><label>${esc(t('houses.email'))}<input type="email" dir="ltr" placeholder="name@example.com" value="${esc(fh.email || '')}"></label></div>
          <label>${T('ملاحظات', 'Notes')} <span class="hint">${T('الفريق بس اللي بيشوفها', 'Only the team sees these')}</span><input type="text" dir="auto" maxlength="300" value="${esc(fh.notes || '')}"></label>
          <p class="na-note bad" id="na-h-msg" hidden>${T('اكتب اسم المطبعة الأول.', "Write the printing house's name first.")}</p></div>
        <div class="na-form-acts"><button type="button" class="btn btn-primary" data-h="save">${esc(t('houses.save'))}</button><button type="button" class="btn" data-h="cancel">${esc(t('houses.cancel'))}</button></div></div>`;
    const house = (h) => `<div class="na-row na-plain"><div class="na-txt"><div class="na-l1"><b><bdi>${esc(h.name)}</bdi></b><span class="na-tag">${T('الإرسال: ', 'Sent by ')}${esc(t(h.prefer === 'email' ? 'houses.byEmail' : 'houses.byWhatsApp'))}</span><span class="na-tag ${uses(h.id) ? 'blue' : ''}">${uses(h.id) ? T(`بتطبع ${prods(uses(h.id))}`, `Prints ${prods(uses(h.id))}`) : T('مفيش منتجات عليها', 'No products yet')}</span></div>
        <small>${[h.whatsapp ? `${esc(t('houses.byWhatsApp'))} <bdi dir="ltr">+${esc(h.whatsapp)}</bdi>` : '', h.email ? `<bdi dir="ltr">${esc(h.email)}</bdi>` : ''].filter(Boolean).join(' · ')}</small>${h.notes ? `<small><bdi dir="auto">${esc(h.notes)}</bdi></small>` : ''}</div>
        <div class="na-acts"><button type="button" class="btn btn-sm" data-h="edit" data-id="${esc(h.id)}">${esc(t('houses.edit'))}</button><button type="button" class="btn btn-sm na-danger" data-h="del" data-id="${esc(h.id)}">${esc(t('houses.delete'))}</button></div></div>`;
    const unset = `<option value="">${esc(t('houses.unset'))}</option>`;
    const group = (c) => { const ps = d.products.filter((p) => p.category === c.id); if (!ps.length) return ''; const g = H.group[c.id] || ''; const exc = ps.filter((p) => (H.map[p.id] || '') !== g); const open = H.open.has(c.id);
      return `<div class="na-row na-plain" data-cat="${esc(c.id)}"><div class="na-txt"><div class="na-l1"><b>${esc(tr(c.name))}</b>${exc.length ? `<span class="na-tag amber">${ar ? (exc.length === 1 ? 'استثناء واحد' : exc.length === 2 ? 'استثناءين' : `${N(exc.length)} استثناءات`) : exc.length === 1 ? '1 exception' : `${exc.length} exceptions`}</span>` : ''}</div><small>${prods(ps.length)}${g ? '' : T(' · لسه من غير مطبعة', ' · no printing house yet')}</small></div>
        <div class="na-acts"><select class="na-sel" data-hg="${esc(c.id)}" aria-label="${T(`مطبعة مجموعة ${tr(c.name)}`, `Printing house for ${tr(c.name)}`)}" ${d.houses.length ? '' : 'disabled'}>${unset}${hOpts(g)}</select><button type="button" class="btn btn-sm" data-h="open" data-id="${esc(c.id)}" aria-expanded="${open}">${T('استثناءات', 'Exceptions')} ${open ? '▴' : '▾'}</button></div></div>
        ${open ? `<div class="na-map-in"><p>${g ? T(`كل منتجات «${esc(tr(c.name))}» عند ${esc(hName(g))}، إلا اللي تغيّره هنا.`, `Every product in "${esc(tr(c.name))}" goes to ${esc(hName(g))}, except what you change here.`) : T('المجموعة لسه من غير مطبعة. تقدر تحدد مطبعة لمنتج لوحده هنا.', 'This group has no printing house yet. You can set one for a single product here.')}</p>${ps.map((p) => { const v = H.map[p.id] || ''; const isExc = v !== g;
          return `<label class="na-map-p${isExc ? ' exc' : ''}"><span>${esc(tr(p.name))}${p.archived ? ` <span class="na-tag">${esc(t('pm.arch.tag'))}</span>` : ''}</span><select class="na-sel" data-hp="${esc(p.id)}"><option value="__g" ${isExc ? '' : 'selected'}>${g ? T(`زي المجموعة: ${esc(hName(g))}`, `Same as the group: ${esc(hName(g))}`) : T('زي المجموعة: غير محدد', 'Same as the group: not set')}</option>${d.houses.filter((h) => h.id !== g).map((h) => `<option value="${esc(h.id)}" ${isExc && v === h.id ? 'selected' : ''}>${esc(h.name)}</option>`).join('')}${g ? `<option value="" ${isExc && !v ? 'selected' : ''}>${esc(t('houses.unset'))}</option>` : ''}</select></label>`; }).join('')}</div>` : ''}`; };
    box.innerHTML = `<div class="na-toolbar"><p class="na-lead">${T('المطابع اللي بنبعتلها شغل، ومين يطبع كل مجموعة منتجات.', 'The printing houses we send work to, and who prints each group of products.')}</p><button type="button" class="btn btn-primary na-main" data-h="add">${I('plus')}${T('إضافة مطبعة', 'Add a printing house')}</button></div>
      ${d.email ? '' : `<p class="na-note warn">${T('الإرسال بالإيميل لسه مش متظبط، فالشغل بيتبعت بواتساب بس دلوقتي.', 'Email sending is not set up yet, so jobs go by WhatsApp only for now.')} ${isOwner() ? T('عشان يشتغل: اطلب من اللي ظبط الاستضافة يشغّل خدمة الإيميل.', 'To turn it on, ask whoever set up the hosting to switch on the email service.') : T('الإدارة تقدر تظبطه.', 'Management can set it up.')}${isOwner() ? `<small>${T('للي هيظبطها: الإعدادات BREVO_API_KEY و MAIL_FROM في Hostinger.', 'For that person: the settings BREVO_API_KEY and MAIL_FROM in Hostinger.')}</small>` : ''}</p>`}
      ${form}
      <section class="na-sec"><h2 class="na-h2">${esc(t('houses.tab'))}<small>${N(d.houses.length)}</small></h2>${d.houses.length ? `<div class="na-list">${d.houses.map(house).join('')}</div>` : `<div class="na-empty"><b>${T('مفيش مطابع لسه', 'No printing houses yet')}</b>${T('ضيف أول مطبعة من زرار «إضافة مطبعة».', 'Add the first one with "Add a printing house".')}</div>`}</section>
      <section class="na-sec" id="na-map"><h2 class="na-h2">${esc(t('houses.mapTitle'))}<small>${T(`${N(set)} من ${N(d.products.length)} منتج ليهم مطبعة`, `${set} of ${d.products.length} products have a printing house`)}</small></h2>
        <p class="na-note">${T('اختار مطبعة لكل مجموعة مرة واحدة. لو منتج بيتطبع في مكان تاني، افتح «استثناءات» وغيّره لوحده. المطبعة بتتختار لوحدها لما تبعت شغل، وتقدر تغيّرها وقت الإرسال.', 'Choose a printing house once per group. If one product is printed elsewhere, open "Exceptions" and change it alone. The house is picked by itself when you send a job, and you can still change it then.')}</p>
        <div class="na-list"><div class="na-map-head"><span>${T('المجموعة', 'Group')}</span><span>${T('مين يطبعها', 'Who prints it')}</span></div>${d.categories.map(group).join('')}</div></section>`;
  }
  function housesAct(a, id) {
    const d = H.d; const before = JSON.stringify({ map: H.map, group: H.group }); const undo = () => { const v = JSON.parse(before); H.map = v.map; H.group = v.group; drawHouses(); };
    if (a === 'add' || a === 'edit') noToast();
    if (a === 'add') { H.form = { id: '' }; drawHouses(); const f = $('na-house-form'); f.scrollIntoView({ block: 'center' }); return; }
    if (a === 'edit') { H.form = { id }; drawHouses(); $('na-house-form').scrollIntoView({ block: 'center' }); return; }
    if (a === 'cancel') { H.form = null; drawHouses(); return; }
    if (a === 'save') { const nm = $('na-h-name').value.trim(); if (!nm) { $('na-h-msg').hidden = false; return; } H.form = null; drawHouses(); toast(T(`${nm}: اتحفظت.`, `${nm}: saved.`)); return; }
    if (a === 'open') { if (H.open.has(id)) H.open.delete(id); else H.open.add(id); drawHouses(); return; }
    if (a === 'del') { const h = d.houses.find((x) => x.id === id); const n = Object.values(H.map).filter((x) => x === id).length;
      dialog(`<h3>${T(`حذف ${esc(h.name)}؟`, `Delete ${esc(h.name)}?`)}</h3><p>${n ? T(`${prods(n)} مربوطين بيها هيبقوا من غير مطبعة، وهتحتاج تختار لهم مطبعة تانية.`, `${prods(n)} set to it will have no printing house, and will need another one.`) : T('مفيش منتجات مربوطة بيها.', 'No products are set to it.')} ${T('الحذف مالوش رجوع.', 'This cannot be undone.')}</p>`,
        { label: T('احذف المطبعة', 'Delete the printing house'), cls: 'na-danger', run: () => { d.houses = d.houses.filter((x) => x.id !== id); for (const k of Object.keys(H.map)) if (H.map[k] === id) delete H.map[k]; for (const k of Object.keys(H.group)) if (H.group[k] === id) H.group[k] = ''; drawHouses(); toast(T(`${h.name} اتحذفت.`, `${h.name} was deleted.`)); } }); }
  }
  document.addEventListener('change', (e) => {
    const el = e.target; if (!el || !el.dataset) return;
    if (el.dataset.filmPick) { if (el.checked) F.picked.add(el.dataset.filmPick); else F.picked.delete(el.dataset.filmPick); drawFilm(); return; }
    if (el.dataset.hg) { const c = H.d.categories.find((x) => x.id === el.dataset.hg); const before = JSON.stringify({ map: H.map, group: H.group }); const old = H.group[c.id] || ''; const ps = H.d.products.filter((p) => p.category === c.id); let moved = 0; let kept = 0;
      for (const p of ps) { if ((H.map[p.id] || '') === old) { if (el.value) H.map[p.id] = el.value; else delete H.map[p.id]; moved++; } else kept++; }
      H.group[c.id] = el.value; drawHouses();
      toast(el.value ? T(`«${tr(c.name)}»: ${prods(moved)} بقوا عند ${hName(el.value)}.${kept ? ` ${ar ? (kept === 1 ? 'استثناء واحد زي ما هو.' : `${N(kept)} استثناءات زي ما هم.`) : ''}` : ''}`, `"${tr(c.name)}": ${prods(moved)} now go to ${hName(el.value)}.${kept ? ` ${kept === 1 ? '1 exception stays' : kept + ' exceptions stay'} as before.` : ''}`) : T(`«${tr(c.name)}» بقت من غير مطبعة.`, `"${tr(c.name)}" has no printing house now.`), () => { const v = JSON.parse(before); H.map = v.map; H.group = v.group; drawHouses(); });
      return; }
    if (el.dataset.hp) { const p = H.d.products.find((x) => x.id === el.dataset.hp); const before = JSON.stringify({ map: H.map, group: H.group }); const g = H.group[p.category] || ''; const v = el.value === '__g' ? g : el.value;
      if (v) H.map[p.id] = v; else delete H.map[p.id]; drawHouses();
      toast(el.value === '__g' ? T(`${tr(p.name)} رجع زي مجموعته.`, `${tr(p.name)} follows its group again.`) : v ? T(`${tr(p.name)}: ${hName(v)} (استثناء).`, `${tr(p.name)}: ${hName(v)} (an exception).`) : T(`${tr(p.name)}: من غير مطبعة (استثناء).`, `${tr(p.name)}: no printing house (an exception).`), () => { const s = JSON.parse(before); H.map = s.map; H.group = s.group; drawHouses(); }); }
  });
  async function showHouses() { if (!$('tab-houses')) return; await loadHouses(); drawHouses(); }

  // ---------- presses, and following the menu ----------
  document.addEventListener('click', (e) => {
    const f = e.target.closest && e.target.closest('[data-f]'); if (f) { const a = f.dataset.f; if (a === 'build') run(buildFilm); else { if (a === 'all') F.items.forEach((i) => F.picked.add(i.id)); else F.picked.clear(); drawFilm(); } return; }
    const h = e.target.closest && e.target.closest('[data-h]'); if (h) { housesAct(h.dataset.h, h.dataset.id); return; }
    const g = e.target.closest && e.target.closest('.na-mod [data-go]'); if (g && window.__naGo) window.__naGo(g.dataset.go);
  });
  const SHOW = { queue: showQueue, review: showReview, film: showFilm, houses: showHouses };
  function after(id) { document.body.classList.remove('na-rv-open'); J.id = null; closePanel(); closeDialog(); if (SHOW[id]) run(() => new Promise((r) => setTimeout(r, id === 'review' ? 500 : 0)).then(SHOW[id])); }
  const go0 = window.__naGo;
  if (go0) window.__naGo = function (id) { go0(id); after(id); };
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.na-side [data-go], .na-bottom [data-go], .na-sheet [data-go], #tab-today [data-go]'); if (b) after(b.dataset.go); });
  window.__naProd = { idle: () => work.then(() => new Promise((r) => setTimeout(r, 150))), J, F, H, zoom, toast, tidyQueue, drawJob };
  const now = (document.querySelector('.na-side .na-link.on') || {}).dataset; if (now && now.go) after(now.go);
})();
