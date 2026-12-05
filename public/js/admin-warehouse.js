/*
 * Admin → «المخزن» (the warehouse; Management's decisions of 2 Dec 2026 and his yes to the pictures on 3 Dec 2026,
 * issue #202; docs/warehouse/README.md §5, pictures docs/warehouse/pictures/wh-1 … wh-9). Guide:
 * docs/warehouse/how-it-works.md, "The screens".
 *
 *  - The row of parts (picture wh-1): «الرئيسية» · «الأصناف» · «استلام» · «صرف» · «المطابع والورش» · «جرد» · «قائمة الشراء» ·
 *    «ملصقات QR» · «التقارير», each with the number waiting in it. Parts the person may not open are left out.
 *  - «الرئيسية» (here): the numbers, today's to-dos, what is running low, ours at printers & workshops, the latest
 *    notes. Every other part is in its own file (js/admin-warehouse-*.js) and registers here (`register`).
 *  - Phase 2 (several places of ours, W-82 … W-90; pictures pl-1 … pl-7): the place switcher on top («كل الأماكن» and
 *    each place; «مكانك: …» for someone in one place of several; nothing with one place), and «⚙️ الأماكن» next to it for
 *    Management, which opens the «الأماكن» page (js/admin-warehouse-places.js; not a part of the row).
 *  - The kit (`kit`): what a part may use of this file: the server (`api`), words, numbers, tags, the shared scan
 *    sheet (a label's QR with the phone's camera, or a name or code typed), printing, the home's data.
 *
 * admin.js calls init(host) once, show({ auto }) while «المخزن» is open, onLang(), reset(). The server:
 * src/warehouse-routes.js. The pure helpers at the top need no page (test/wh-ui.test.js).
 */
window.AdminWarehouse = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  /** The parts, in the picture's order, and the permission each needs (the server checks each route again). */
  const VIEWS = [
    { id: 'home', perm: 'wh' },
    { id: 'items', perm: 'wh' },
    { id: 'in', perm: 'wh' },
    { id: 'out', perm: 'wh' },
    // (Phase 2, stage 2: transfers between our places, W-85; in the row only with two places or more.)
    { id: 'tr', perm: 'wh', several: true },
    { id: 'ws', perm: 'wh' },
    { id: 'count', perm: 'wh' },
    { id: 'buy', perm: 'wh' },
    { id: 'qr', perm: 'wh.labels' },
    { id: 'rep', perm: 'wh' },
    // (Phase 2: «الأماكن», Management's; opened from «⚙️ الأماكن» next to the place switcher, not from the row.)
    { id: 'places', perm: 'owner', strip: false },
  ];
  /** The parts this person sees: those whose file is on the page (home always), and the permission. */
  const viewsFor = (can, built) => VIEWS.filter((v) => (v.id === 'home' || built.includes(v.id)) && can(v.perm));
  /** The number on each part's button, from the home's to-dos (0: none shown). */
  function badges(todo) {
    const n = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
    const d = todo || {};
    return {
      in: n(d.toReceive),
      out: n(d.toIssue) + n(d.usedWithoutNote),
      // (#282 F16: the slips waiting at «المطابع والورش», each once: due back, to hand over, or back to count.)
      ws: d.wsTab != null ? n(d.wsTab) : n(d.workshopsDue),
      tr: n(d.trToReceive),
      count: n(d.countsOpen) + (d.monthCountDue ? 1 : 0) + (d.spotDue ? 1 : 0),
      buy: n(d.toBuy),
    };
  }
  /** What a QR label holds, read back (src/wh-labels.js readQr): { materialId, variantId } or null. */
  function readQr(text) {
    const s = String(text || '').trim();
    if (!s.startsWith('WH1:')) return null;
    const [a, b = '', more] = s.slice(4).split(':');
    if (more !== undefined || !a) return null;
    try { return { materialId: decodeURIComponent(a), variantId: decodeURIComponent(b) }; } catch (e) { return null; }
  }
  const CAIRO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
  /** Cairo's day (the warehouse's days are Cairo's: src/finance.js dayOf). */
  const todayOf = (d = new Date()) => CAIRO.format(d);
  const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(Date.parse(v));
  const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
  /** A quantity typed in any digits (Arabic or English, a dot or «٫» for a part): a number ≥ min, or undefined. */
  function qtyOf(v, { min = 0, max = 1e6 } = {}) {
    if (v === '' || v == null) return undefined;
    const s = String(v).trim().replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/٫/g, '.').replace(/[,،\s]/g, '');
    if (!/^\d+(\.\d+)?$/.test(s)) return undefined;
    const n = Number(s);
    if (!Number.isFinite(n) || n < min || n > max) return undefined;
    return round3(n);
  }

  // ==================== The page ====================
  let H = null;
  const S = { view: null, home: null, homeAt: 0, part: null, partView: null, drawn: '', busy: false, latest: null, place: null };
  const PARTS = {};
  const STATE = {};
  const $ = (id) => document.getElementById(id);
  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(s);
  const ar = () => P().lang === 'ar';
  const tr = (v) => (v && typeof v === 'object' ? v[P().lang] || v.en || v.ar || '' : v == null ? '' : String(v));
  const can = (perm) => Boolean(H && H.can(perm));
  /** A part's permission: 'owner' is Management's alone (the «الأماكن» page). */
  const allowed = (perm) => (perm === 'owner' ? owner() : can(perm));
  /** The parts this person sees now: a part for several places («التحويلات») only once there are two places or more. */
  const shownViews = () => viewsFor(allowed, Object.keys(PARTS)).filter((v) => !v.several || Boolean(S.home && S.home.where && S.home.where.several));
  const owner = () => Boolean(H && H.access() && H.access().owner);
  const phone = () => window.matchMedia('(max-width: 700px)').matches;
  /** A number in the page's digits (Arabic-Indic in Arabic), up to 3 decimals; a minus as «−». */
  const num = (n, d = 3) => {
    const v = Number(n) || 0;
    const s = new Intl.NumberFormat(ar() ? 'ar-EG' : 'en-US', { maximumFractionDigits: d }).format(Math.abs(v));
    return v < -1e-9 ? `−${s}` : s;
  };
  const money = (n) => P().money(Math.round((Number(n) || 0) * 100) / 100);
  const day = (d) => (isDay(d) ? new Date(`${d}T12:00:00Z`).toLocaleDateString(ar() ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }) : '');
  const longDay = (d) => (isDay(d) ? new Date(`${d}T12:00:00Z`).toLocaleDateString(ar() ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) : '');
  /** When something happened: «النهارده ١٠:٤٠ ص», «امبارح ٤:٢٠ م», else the day (Cairo's). */
  function when(at) {
    if (!at) return '';
    const d = new Date(at);
    if (Number.isNaN(d.getTime())) return '';
    const dd = todayOf(d);
    const time = d.toLocaleTimeString(ar() ? 'ar-EG' : 'en-GB', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' });
    const today = todayOf();
    const yest = todayOf(new Date(Date.now() - 864e5));
    if (dd === today) return t('wh.todayAt', { time });
    if (dd === yest) return t('wh.yesterdayAt', { time });
    return day(dd);
  }
  /** Who did something: the name, or «الإدارة» for the shared password. */
  const who = (n) => (n && typeof n === 'object' ? tr(n) : n === 'owner' || !n ? t('wh.byMgmt') : String(n));
  /** A note's number, read left to right in both languages. */
  const noteNo = (no) => `<span class="note-no">${esc(no || '')}</span>`;
  const code = (c) => (c ? `<bdi class="l">${esc(c)}</bdi>` : '');
  const tag = (text, cls = '') => `<span class="tg ${cls}">${esc(text)}</span>`;
  const mgTag = () => `<span class="mg">${esc(t('wh.mgOnly'))}</span>`;
  const KIND_CLS = { blank: 'blue', supply: 'violet', packaging: '', ready: 'green' };
  const MODE_CLS = { stock: 'green', perOrder: 'violet', house: 'blue' };
  const kindTag = (k) => (k ? tag(t(`wh.kind.${k}`), KIND_CLS[k] || '') : '');
  const modeTag = (m) => (m ? tag(t(`wh.mode.${m}`), MODE_CLS[m] || '') : '');
  const NOTE_CLS = { receipt: 'green', issue: 'amber', bulk: 'violet', handover: 'blue', back: 'blue', return: 'green', waste: 'red', count: '', transfer: 'violet' };
  const noteTag = (type) => tag(t(`wh.note.${type}`), NOTE_CLS[type] || '');
  const unit = (u) => t(`fin.unit.${u || 'piece'}`);
  const ico = (e, cls = '') => `<span class="ico ${cls}" aria-hidden="true">${e}</span>`;
  const KIND_ICO = { blank: '👕', supply: '🎞️', packaging: '📦', ready: '🎁' };
  const btn = (label, attrs = '', cls = '') => `<button type="button" class="btn btn-sm ${cls}" ${attrs}>${esc(label)}</button>`;
  /** A row of a list: an icon, a title and a line under it, and what goes on its side. */
  const row = (icon, title, sub = '', side = '', attrs = '') => `<div class="wrow" ${attrs}>${icon}<div><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>${side}</div>`;
  /** A number box (the home's and a count's): the number, what it is, a line under it. */
  const numBox = (v, label, sub = '', cls = '') => `<div class="wnum ${cls}"><b>${v}</b><span>${esc(label)}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
  /** A table that stacks into cards on a phone: cols [[label, cls]], rows [{ cells, cls, attrs }], foot cells. */
  const table = (cols, rows, foot = null, cls = 'stack') => `<table class="wt ${cls}"><thead><tr>${cols.map((c) => `<th class="${c[1] || ''}">${esc(c[0])}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr class="${r.cls || ''}" ${r.attrs || ''}>${r.cells.map((c, i) => `<td class="${(cols[i] && cols[i][1]) || ''}" data-l="${esc(cols[i] ? cols[i][0] : '')}">${c}</td>`).join('')}</tr>`).join('')}</tbody>${foot ? `<tfoot><tr>${foot.map((c, i) => `<td class="${(cols[i] && cols[i][1]) || ''}">${c}</td>`).join('')}</tr></tfoot>` : ''}</table>`;
  const rule = (icon, html, cls = '') => `<div class="rule ${cls}"><span aria-hidden="true">${icon}</span><span>${html}</span></div>`;
  const empty = (text) => `<p class="muted small wh-empty">${esc(text)}</p>`;

  // ---------- The stock items, from the home's data ----------
  const items = () => ((S.home && S.home.items) || []);
  const itemOf = (id) => items().find((m) => m.id === id) || null;
  const lineOf = (m, vid) => (m ? (m.lines || []).find((l) => l.id === (vid || '')) || null : null);
  /** A line's colour and size in words: «أبيض M». */
  const linePart = (l) => (l ? [tr(l.color), tr(l.size)].filter(Boolean).join(' ') : '');
  /** A stock item's line in words: «تيشيرت قطن سادة · أبيض M» (the item alone when it has one line). */
  function lineName(materialId, variantId) {
    const m = itemOf(materialId);
    if (!m) return '';
    const part = variantId ? linePart(lineOf(m, variantId)) : '';
    return part ? dots([m.name, part]) : m.name;
  }
  /**
   * Parts joined by « · », but in Arabic by «، » where an Arabic number touches the joint («… و١ كمان، تيشيرت…»): the
   * Arabic zero «٠» is a dot too (W-72). Latin digits (order numbers, «11oz») keep « · », as the pictures. The parts may
   * be HTML: their tags and direction marks are not looked at.
   */
  function joinDots(parts, arabic) {
    const xs = (parts || []).filter((x) => x != null && x !== '').map(String);
    const bare = (x) => x.replace(/<[^>]*>/g, '').replace(/[\u200e\u200f\u2066-\u2069]/g, '').trim();
    return xs.reduce((out, x, i) => {
      if (!i) return x;
      const touches = arabic && (/[٠-٩]$/.test(bare(xs[i - 1])) || /^[٠-٩]/.test(bare(x)));
      return `${out}${touches ? '، ' : ' · '}${x}`;
    }, '');
  }
  const dots = (parts) => joinDots(parts, ar());
  /**
   * Lines named for a note: «تيشيرت أبيض M ×٢، مج ×١». Without «×» for whoever doesn't see quantities (the server
   * leaves them out, and «×٠» would say nothing moved: QA of 3 Dec 2026).
   */
  function linesSaid(lines, max = 3) {
    const PARTS = ['good', 'spoiled', 'missing', 'unused'];
    const qtyOfLine = (l) => (l.qty != null ? l.qty : PARTS.some((x) => l[x] != null) ? PARTS.reduce((s, x) => s + (l[x] || 0), 0) : null);
    const list = (lines || []).map((l) => {
      const q = seesQty() ? qtyOfLine(l) : null;
      return `${lineName(l.materialId, l.variantId) || '—'}${q == null ? '' : ` ×${num(q)}`}`;
    });
    const sep = ar() ? '، ' : ', ';
    return list.length > max ? `${list.slice(0, max).join(sep)}${sep}${t('wh.andMore', { n: num(list.length - max) })}` : list.join(sep);
  }
  /** A place's name: our warehouse, or a printer & workshop. */
  const placeName = (id) => { const p = ((S.home && S.home.places) || []).find((x) => x.id === id); return p ? tr(p.name) : ''; };
  const partyName = (id) => { const p = ((S.home && S.home.parties) || []).find((x) => x.id === id); return p ? tr(p.name) : ''; };
  const me = () => (S.home && S.home.me) || { perms: [] };
  /** The person's own warehouse permission (as the server sent it: the ticks taken into account). */
  const has = (perm) => (me().perms || []).includes(perm) || can(perm);
  const seesQty = () => has('wh.qty');
  const seesPrices = () => has('wh.prices');

  // ---------- Reading a label's QR from the camera ----------
  // The browser's own reader (BarcodeDetector: Chrome on Android) where it reads QR codes; everywhere else (Safari on
  // iPhones, computers) jsQR 1.4.0, kept in the site's own files (public/vendor, Apache-2.0) and loaded only the first
  // time the camera opens there (W-80; main chat's request on #202, Management's OK of 3 Dec 2026).
  const JSQR = '/vendor/jsQR-1.4.0.js';
  const VER = (() => { try { return new URL(document.currentScript.src).searchParams.get('v') || ''; } catch (e) { return ''; } })();
  let jsQrLoading = null;
  function loadJsQr() {
    if (typeof window.jsQR === 'function') return Promise.resolve(window.jsQR);
    if (!jsQrLoading) {
      jsQrLoading = new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = VER ? `${JSQR}?v=${encodeURIComponent(VER)}` : JSQR;
        s.onload = () => (typeof window.jsQR === 'function' ? ok(window.jsQR) : no(new Error('jsQR')));
        s.onerror = () => no(new Error('jsQR'));
        document.head.appendChild(s);
      }).catch((e) => { jsQrLoading = null; throw e; });
    }
    return jsQrLoading;
  }
  /** The longest side of the frame jsQR reads (a label filling a third of it still has 6 px or more a module). */
  const FRAME_MAX = 800;
  /** Resolves with read(video) → the QR's text, or '' (none in this frame). */
  async function qrReader() {
    if ('BarcodeDetector' in window) {
      try {
        const kinds = typeof window.BarcodeDetector.getSupportedFormats === 'function' ? await window.BarcodeDetector.getSupportedFormats() : ['qr_code'];
        if (kinds.includes('qr_code')) {
          const det = new window.BarcodeDetector({ formats: ['qr_code'] });
          return async (video) => { const codes = await det.detect(video); return (codes && codes[0] && codes[0].rawValue) || ''; };
        }
      } catch (e) { /* jsQR, below */ }
    }
    const jsQR = await loadJsQr();
    const canvas = document.createElement('canvas');
    const g = canvas.getContext('2d', { willReadFrequently: true });
    return async (video) => {
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (!w || !h) return '';
      const k = Math.min(1, FRAME_MAX / Math.max(w, h));
      canvas.width = Math.round(w * k);
      canvas.height = Math.round(h * k);
      g.drawImage(video, 0, 0, canvas.width, canvas.height);
      const img = g.getImageData(0, 0, canvas.width, canvas.height);
      // (Dark on a white label: no need to try it inverted. Given every time: jsQR keeps the first call's choice.)
      const r = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
      return (r && r.data) || '';
    };
  }

  // ---------- The scan sheet (picture wh-9): the camera, or a name or code typed ----------
  /**
   * Opens the scan sheet; resolves with { materialId, variantId, name, line, code } picked, or null. The camera opens
   * wherever the browser has one (its own QR reader, else jsQR: qrReader); a name or a code typed always finds the line.
   */
  function scan({ title = '' } = {}) {
    return new Promise((resolve) => {
      const dlg = document.createElement('dialog');
      dlg.className = 'wh-scan whm';
      const cam = Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
      dlg.innerHTML = `<form method="dialog" class="wh-scan-in">
        <div class="whead"><h2>${esc(title || t('wh.scan.title'))}</h2><button type="button" class="btn btn-sm" data-wh-scan-close aria-label="${esc(t('wh.close'))}">✕</button></div>
        ${cam ? `<div class="wh-cam" hidden><video playsinline muted></video><div class="wh-cam-frame" aria-hidden="true"></div></div><button type="button" class="btn btn-block" data-wh-scan-cam>📷 ${esc(t('wh.scan.camera'))}</button>` : ''}
        <label class="f" for="wh-scan-q">${esc(t('wh.scan.type'))}</label>
        <input id="wh-scan-q" class="wh-in" type="search" autocomplete="off" dir="auto" placeholder="${esc(t('wh.scan.placeholder'))}">
        <p class="muted small wh-scan-msg" role="status"></p>
        <div class="wrows wh-scan-list" hidden></div>
      </form>`;
      document.body.appendChild(dlg);
      let stream = null;
      let timer = null;
      let seq = 0;
      const stop = () => { if (timer) clearInterval(timer); timer = null; if (stream) stream.getTracks().forEach((x) => x.stop()); stream = null; };
      const done = (v) => { stop(); try { dlg.close(); } catch (e) { /* closed */ } dlg.remove(); resolve(v); };
      const msg = dlg.querySelector('.wh-scan-msg');
      const list = dlg.querySelector('.wh-scan-list');
      let found = [];
      const draw = () => {
        list.hidden = !found.length;
        list.innerHTML = found.map((m, i) => `<button type="button" class="wrow wh-pick" data-wh-pick="${i}"><span class="ico" aria-hidden="true">${KIND_ICO[(itemOf(m.materialId) || {}).kind] || '📦'}</span><div><b>${esc(dots([m.name, m.design, m.line]))}</b><small>${code(m.code)}</small></div><span class="q">›</span></button>`).join('');
      };
      const look = async (q) => {
        const my = ++seq;
        if (String(q || '').trim().length < 2) { found = []; msg.textContent = ''; return draw(); }
        try {
          const r = await H.api(`/api/admin/warehouse/scan?q=${encodeURIComponent(q)}&lang=${P().lang}`);
          if (my !== seq) return;
          found = (r && r.matches) || [];
          // #231: more matched than shown: say so, and how to narrow it.
          msg.textContent = found.length ? (r && r.more ? t('wh.scan.cut', { n: num(found.length), total: num(r.total) }) : '') : t('wh.scan.none');
          // (A label read by the camera names one line: picked at once.)
          if (found.length === 1 && found[0].how === 'qr') return done(found[0]);
          draw();
        } catch (e) { if (my === seq) msg.textContent = e.message; }
      };
      const q = dlg.querySelector('#wh-scan-q');
      let deb = null;
      q.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => look(q.value), 250); });
      dlg.addEventListener('click', async (e) => {
        if (e.target.closest('[data-wh-scan-close]')) return done(null);
        const p = e.target.closest('[data-wh-pick]');
        if (p) return done(found[Number(p.dataset.whPick)] || null);
        if (e.target.closest('[data-wh-scan-cam]')) {
          const box = dlg.querySelector('.wh-cam');
          const video = box.querySelector('video');
          const btn = e.target.closest('[data-wh-scan-cam]');
          if (stream || btn.disabled) return;
          btn.disabled = true;
          // (The reader loads while the phone asks for the camera.)
          const reading = qrReader();
          reading.catch(() => {});
          // (Again after a read that picked nothing, or a camera that didn't open.)
          const again = () => { box.hidden = true; btn.hidden = false; btn.disabled = false; };
          try {
            stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
            if (!dlg.isConnected) return stop();
            video.srcObject = stream;
            // (Shown before it plays: Safari may not play a video it doesn't show.)
            box.hidden = false;
            btn.hidden = true;
            await video.play();
            const read = await reading;
            if (!stream) return undefined; // (closed meanwhile)
            msg.textContent = '';
            let busy = false;
            timer = setInterval(async () => {
              if (busy || !stream) return;
              busy = true;
              try {
                const raw = await read(video);
                if (raw && stream) { stop(); again(); q.value = raw; await look(raw); }
              } catch (err) { /* a frame not ready */ }
              busy = false;
            }, 300);
          } catch (err) { stop(); again(); msg.textContent = t('wh.scan.noCamera'); }
        }
      });
      dlg.addEventListener('cancel', (e) => { e.preventDefault(); done(null); });
      dlg.showModal();
      q.focus();
    });
  }

  // ---------- Printing (a slip, a label sheet, a list) ----------
  /** Prints `html` on a page of its own (the warehouse's styles, the page's language and direction). */
  function print(html, { title = '', css = '' } = {}) {
    const f = document.createElement('iframe');
    f.className = 'wh-print-frame';
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;inset-inline-start:-9999px;top:0;width:800px;height:600px;border:0;';
    document.body.appendChild(f);
    const doc = f.contentDocument;
    doc.open();
    doc.write(`<!doctype html><html lang="${P().lang}" dir="${ar() ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${esc(title)}</title><link rel="stylesheet" href="/css/admin-warehouse.css"><style>body{font-family:system-ui,'Segoe UI',Tahoma,sans-serif;margin:0;padding:12mm;color:#171a21}${css}</style></head><body><div class="whm wh-printing">${html}</div></body></html>`);
    doc.close();
    const go = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* blocked */ } setTimeout(() => f.remove(), 60000); };
    if (doc.readyState === 'complete') setTimeout(go, 300); else f.addEventListener('load', () => setTimeout(go, 100));
    return f;
  }
  /**
   * The number wa.me wants: digits only (Arabic ones read as English), the country code first. «+20 10…» and
   * «0020 10…» keep theirs; a local «010…» gets Egypt's 20 (QA of 3 Dec 2026: «0020…» became «200…»).
   */
  function waNumber(phoneNo) {
    const d = String(phoneNo || '').replace(/[٠-٩]/g, (x) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))).replace(/\D/g, '');
    return d.replace(/^00/, '').replace(/^0/, '20');
  }
  /** A WhatsApp message with `text` (to `phone` when known): wa.me opens the app or the web. */
  function whatsapp(text, phoneNo = '') {
    const p = waNumber(phoneNo);
    window.open(`https://wa.me/${p}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }

  // ---------- Loading ----------
  /** `?place=` for the place shown (phase 2): '' until the person picks one (the server's default is then shown). */
  const placeQuery = () => (S.place ? `place=${encodeURIComponent(S.place)}` : '');
  async function loadHome() {
    const q = placeQuery();
    try {
      S.home = await H.api(`/api/admin/warehouse${q ? `?${q}` : ''}`);
    } catch (e) {
      // (A place archived meanwhile, or no longer this person's: back to the server's default.)
      if (!q || !e || (e.status !== 403 && e.status !== 404)) throw e;
      S.place = null;
      remember('pod-wh-place', null);
      S.home = await H.api('/api/admin/warehouse');
    }
    S.homeAt = Date.now();
  }
  /** sessionStorage, quietly (a private window has none). */
  function remember(key, v) {
    try { if (v == null) sessionStorage.removeItem(key); else sessionStorage.setItem(key, v); } catch (e) { /* private mode */ }
  }
  async function load({ auto = false } = {}) {
    // (The home's data (the items, the places, the to-dos) is what every part names its lines by: kept fresh.)
    if (!S.home || S.view === 'home' || auto || Date.now() - S.homeAt > 15000) await loadHome();
    if (PARTS[S.view] && PARTS[S.view].load) {
      const v = S.view;
      const d = await PARTS[v].load(kit);
      if (S.view === v) { S.part = d; S.partView = v; }
    }
  }
  /** The tab is open: draws it with fresh data. `auto`: the dashboard's own refresh (not while someone types). */
  async function show({ auto = false } = {}) {
    const root = $('wh-root');
    if (!root) return;
    const views = shownViews();
    if (!S.view || !views.some((v) => v.id === S.view)) S.view = 'home';
    if (auto) {
      const a = document.activeElement;
      if (a && a.closest && a.closest('#wh-root') && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) return;
      if (PARTS[S.view] && PARTS[S.view].busy && PARTS[S.view].busy(kit)) return;
      if (document.querySelector('dialog[open]')) return;
    }
    if (!S.drawn) render();
    await load({ auto });
    render();
  }
  const refresh = () => show().catch((e) => { if (e && e.status !== 401 && !e.pending) H.toast(e.message, 'error'); });
  /** Opens a part (with what it should show: `opts`, kept in its state). */
  function open(view, opts = null) {
    if (opts && typeof opts === 'object') Object.assign(state(view), opts);
    if (S.view !== view) { S.view = view; S.part = null; S.partView = null; }
    render();
    remember('pod-wh-view', view);
    window.scrollTo({ top: 0 });
    return refresh();
  }
  /** A part's own state (kept while the page is open). */
  const state = (view) => (STATE[view] ||= {});

  // ---------- Drawing ----------
  // #229 (1): on a phone the row of parts scrolls; the open part slides into view, with a soft edge and «‹» / «›» on a
  // side that has more, as Marketing's inner tabs (#183, admin-marketing.js stripShow / stripArrows). The approved
  // picture: docs/uiux/review-2026-12-03-0630 on claude/eloquent-franklin-47zp5q. (Left to right, each arrow points to
  // its own side; tabindex -1: the parts themselves take the keyboard.)
  const STRIP_EDGE = 48; // (room left for the arrow's soft edge, 44 px)
  const stripArrow = (side) => `<button type="button" class="wh-arr" data-wh-arr="${side}" dir="ltr" tabindex="-1" aria-hidden="true" hidden>${side === 'left' ? '‹' : '›'}</button>`;
  const stripParts = (strip) => [...strip.querySelectorAll('.part')];
  function stripArrows(strip) {
    const wrap = strip.parentElement;
    const s = strip.getBoundingClientRect();
    const rs = stripParts(strip).map((b) => b.getBoundingClientRect());
    const more = { left: rs.some((r) => r.left < s.left - 1), right: rs.some((r) => r.right > s.right + 1) };
    for (const side of ['left', 'right']) { const a = wrap.querySelector(`[data-wh-arr="${side}"]`); if (a) a.hidden = !more[side]; }
  }
  /** Moves the strip so that `btn` is wholly in view, clear of the soft edges. */
  function stripShow(strip, btn, smooth) {
    const s = strip.getBoundingClientRect();
    const r = btn.getBoundingClientRect();
    let d = 0;
    if (r.left < s.left + STRIP_EDGE) d = r.left - s.left - STRIP_EDGE;
    else if (r.right > s.right - STRIP_EDGE) d = r.right - s.right + STRIP_EDGE;
    if (d && typeof strip.scrollBy === 'function') strip.scrollBy({ left: d, behavior: smooth ? 'smooth' : 'auto' });
  }
  /** Drawn again with every render: the strip starts where it was, then the open part slides into view if it isn't. */
  function stripFit(root) {
    const strip = root.querySelector('[data-wh-strip]');
    if (!strip) return;
    strip.scrollLeft = S.stripLeft || 0;
    const on = strip.querySelector('.part.on');
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (on) stripShow(strip, on, !calm);
    stripArrows(strip);
    strip.addEventListener('scroll', () => { S.stripLeft = strip.scrollLeft; stripArrows(strip); }, { passive: true });
  }
  /** «‹» / «›»: one part more towards that side. */
  function stripStep(arrow) {
    const side = arrow.dataset.whArr;
    const strip = arrow.parentElement.querySelector('[data-wh-strip]');
    const s = strip.getBoundingClientRect();
    const btns = stripParts(strip);
    const cut = side === 'left'
      ? btns.filter((b) => b.getBoundingClientRect().left < s.left + STRIP_EDGE - 1).sort((a, b) => b.getBoundingClientRect().left - a.getBoundingClientRect().left)[0]
      : btns.filter((b) => b.getBoundingClientRect().right > s.right - STRIP_EDGE + 1).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)[0];
    if (cut) stripShow(strip, cut, true);
  }
  function partsRow() {
    const views = shownViews().filter((v) => v.strip !== false);
    const b = badges(S.home && S.home.todo);
    return `<div class="wh-strip-wrap"><div class="parts" data-wh-strip role="tablist" aria-label="${esc(t('wh.title'))}">${views.map((v) => `<button type="button" role="tab" class="part${S.view === v.id ? ' on' : ''}" aria-selected="${S.view === v.id}" data-wh-view="${v.id}">${esc(t(`wh.tab.${v.id}`))}${b[v.id] ? ` <span class="n">${num(b[v.id])}</span>` : ''}</button>`).join('')}</div>${stripArrow('left')}${stripArrow('right')}</div>`;
  }
  /**
   * #229 (2): the part's lead. On a phone it waits behind «ⓘ» next to the open part's name (as the books', #186); on a
   * computer it shows as before (the CSS decides: the name and «ⓘ» only show at 600 px or less).
   */
  function leadHtml() {
    const view = S.view || 'home';
    // (Phase 2: a part may say it differently with several places, `wh.lead.<part>.several`, e.g. «قائمة الشراء» for
    // all places together; else its one lead.)
    const pl = where() && where().several ? t(`wh.lead.${view}.several`) : '';
    const lead = pl && !pl.startsWith('wh.lead.') ? pl : t(`wh.lead.${view}`);
    if (!lead || lead.startsWith('wh.lead.')) return '';
    return `<div class="wh-leadbox${S.leadOpen ? ' open' : ''}"><p class="wh-tabname"><b>${esc(t(`wh.tab.${view}`))}</b><button type="button" class="wh-info" data-wh-info aria-controls="wh-lead" aria-expanded="${Boolean(S.leadOpen)}" aria-label="${esc(t('wh.info'))}">ⓘ</button></p><p class="lead" id="wh-lead">${esc(lead)}</p></div>`;
  }
  // ---------- Phase 2: the place switcher (picture pl-1; W-82 … W-90) ----------
  const where = () => (S.home && S.home.where) || null;
  /** One of our places by id (or null), from the home's `where`. */
  const ourPlace = (id) => ((where() && where().list) || []).find((p) => p.id === id) || null;
  /**
   * Stage 3: the place a change is made at, when there are several (else null: the server's `main`, as before): the
   * place shown; with «كل الأماكن», the person's first place, or the production place (the server's default too).
   */
  function actPlace() {
    const w = where();
    if (!w || !w.several) return null;
    const p = S.place || w.place;
    if (p && p !== 'all') return p;
    return (w.mine && w.mine[0]) || w.production || null;
  }
  /** What a change sends: `place` when one is picked (with «كل الأماكن», nothing: the server's default, said by atLine). */
  const placeBody = () => { const p = S.place || (where() && where().place); return p && p !== 'all' && where() && where().several ? { place: p } : {}; };
  /** A part's own request for the place shown: the url with `place=` added ('' until one is picked: as before). */
  const withPlace = (url) => { const q = placeQuery(); return q ? `${url}${url.includes('?') ? '&' : '?'}${q}` : url; };
  /** Our place's name in the page's language. */
  const ourName = (id) => { const p = ourPlace(id); return p ? tr(p.name) : ''; };
  /** Stage 3: «📍 هيتسجل في: مخزن مدينة نصر» on a form, when there are several places (else nothing, as before). */
  const atLine = () => { const id = actPlace(); return id ? `<p class="pl-at">📍 ${esc(t('wh.pl.at', { place: ourName(id) }))}</p>` : ''; };
  /** The place switcher: «كل الأماكن» (whoever sees every place) and each place this person works in; «مكانك: …» for one
   * place of several; with one place nothing (as before), except Management's «⚙️ الأماكن» to add the next one. */
  function placeBar() {
    const w = where();
    if (!w) return '';
    const onPlaces = S.view === 'places';
    const manage = owner() && PARTS.places ? `<button type="button" class="pl-manage${onPlaces ? ' on' : ''}" data-wh-view="places" aria-pressed="${onPlaces}">⚙️ ${esc(t('wh.tab.places'))}</button>` : '';
    if (!w.several) return manage ? `<div class="pl-bar solo">${manage}</div>` : '';
    const mine = Array.isArray(w.mine) ? w.list.filter((p) => w.mine.includes(p.id)) : w.list;
    if (mine.length < 2 && !manage) return mine.length ? `<p class="pl-one">📍 ${esc(t('wh.pl.yours'))}: <b>${esc(tr(mine[0].name))}</b></p>` : '';
    const opts = [...(w.mine === null ? [{ id: 'all', label: t('wh.pl.all') }] : []), ...mine.map((p) => ({ id: p.id, label: tr(p.name), star: p.production }))];
    const chips = opts.map((o) => {
      const on = !onPlaces && o.id === w.place;
      return `<button type="button" class="pl-chip${on ? ' on' : ''}" data-wh-place="${esc(o.id)}" aria-pressed="${on}"${o.star ? ` title="${esc(t('wh.pl.production'))}"` : ''}><bdi>${esc(o.label)}</bdi>${o.star ? ' <span class="pl-star" aria-hidden="true">⭐</span>' : ''}</button>`;
    }).join('');
    return `<div class="pl-bar"><span class="pl-lbl" id="wh-pl-lbl">📍 ${esc(t('wh.pl.label'))}</span><div class="pl-chips" role="group" aria-labelledby="wh-pl-lbl">${chips}</div>${manage}</div>`;
  }
  /** A place picked in the switcher: every part shows it from now on (kept while the tab is open). */
  function pickPlace(id) {
    S.place = id;
    remember('pod-wh-place', id);
    S.homeAt = 0;
    S.part = null;
    S.partView = null;
    if (S.view === 'places') { S.view = 'home'; remember('pod-wh-view', 'home'); }
    render();
    return refresh();
  }
  function render() {
    const root = $('wh-root');
    if (!root) return;
    S.drawn = S.view || 'home';
    let body = '';
    if (!S.home) body = `<p class="muted">${esc(t('wh.loading'))}</p>`;
    else if (S.view === 'home') body = homeHtml();
    else if (PARTS[S.view]) body = S.partView === S.view || !PARTS[S.view].load ? PARTS[S.view].html(kit, S.part) : `<p class="muted">${esc(t('wh.loading'))}</p>`;
    root.innerHTML = `<div class="whm">${leadHtml()}${placeBar()}${partsRow()}<div class="wh-body" data-wh-part="${esc(S.view || 'home')}">${body}</div></div>`;
    stripFit(root);
    if (S.home && PARTS[S.view] && PARTS[S.view].after && S.partView === S.view) PARTS[S.view].after(root, kit, S.part);
    // (W-95: made pieces back from customers, for Management's decision, drawn by js/admin-warehouse-decide.js.)
    const rb = root.querySelector('[data-wh-returns]');
    if (rb && window.AdminWarehouseDecide) window.AdminWarehouseDecide.draw(rb, { api: kit.api, onChange: () => { loadHome().then(render).catch(() => {}); } }, { where: 'warehouse', kinds: ['returns'] }).catch(() => {});
  }

  // ---------- «الرئيسية» (picture wh-1) ----------
  function homeHtml() {
    const h = S.home;
    const d = h.todo || {};
    const live = items().filter((m) => !m.archived);
    const lines = live.reduce((n, m) => n + (m.lines || []).length, 0);
    const perOrder = live.reduce((n, m) => n + (m.lines || []).filter((l) => l.mode === 'perOrder').length, 0);
    // (Stage 4, W-86: with several places, a line is low at each place under its own minimum: one row per place, with
    // that place's numbers, picture pl-1a.)
    const several = Boolean(where() && where().several);
    const lowList = (h.low || []).map((x) => ({ m: itemOf(x.materialId), l: lineOf(itemOf(x.materialId), x.variantId), at: x.at })).filter((x) => x.m && x.l)
      .flatMap((x) => (several && Array.isArray(x.at) && x.l.perPlace ? x.at.filter((p) => x.l.perPlace[p]).map((p) => ({ ...x, p, pp: x.l.perPlace[p] })) : [x]));
    // (Ours at printers & workshops: each place's pieces, from the items' lines.)
    const at = new Map();
    for (const m of live) for (const l of m.lines || []) for (const [pid, q] of Object.entries(l.byPlace || {})) if (q > 1e-9) { const x = at.get(pid) || { pieces: 0, lines: [] }; x.pieces = round3(x.pieces + q); x.lines.push({ m, l, q }); at.set(pid, x); }
    const atPieces = [...at.values()].reduce((n, x) => n + x.pieces, 0);
    const nums = `<div class="wnums${seesPrices() ? '' : ' four'}">
      ${numBox(t('wh.home.items', { n: num(live.length) }), t('wh.home.inWarehouse'), esc(t('wh.home.linesSub', { n: num(lines), p: num(perOrder) })))}
      ${seesQty() ? numBox(num(lowList.length), t('wh.home.low'), esc(t(several ? 'wh.home.lowSubPl' : 'wh.home.lowSub')), lowList.length ? 'warn' : '') : ''}
      ${numBox(num(d.toBuy || 0), t('wh.home.toBuy'), esc(t('wh.home.toBuySub')), d.toBuy ? 'warn' : '')}
      ${seesQty() ? numBox(t('wh.home.pieces', { n: num(atPieces) }), t('wh.home.atWorkshops'), esc(t('wh.home.atWorkshopsSub', { n: num(at.size), due: num(d.workshopsDue || 0) }))) : ''}
      ${seesPrices() ? `<div class="wnum lock"><b>${esc(money(live.reduce((n, m) => n + (Number(m.stockValue) || 0), 0)))}</b><span>${esc(t('wh.home.value'))}</span><small>${mgTag()}</small></div>` : ''}
    </div>`;
    const todo = [];
    // (A part not on the page yet has no button.)
    const go = (view, label, cls = 'btn-dark', extra = '') => (!PARTS[view] ? '' : `<div class="wacts"><button type="button" class="btn btn-sm ${cls}" data-wh-view="${view}" ${extra}>${esc(label)}</button></div>`);
    // (No printing in house, picture ni-w2: jobs handed to a printer or workshop with no slip, first; js/admin-warehouse-noslip.js.)
    const NS = window.AdminWarehouseNoSlip && window.AdminWarehouseNoSlip.todoRow ? window.AdminWarehouseNoSlip : null;
    const nsRow = NS && d.noSlip ? NS.todoRow(kit) : '';
    if (nsRow) todo.push(nsRow);
    if (h.opening && (h.opening.toCount || []).length && has('wh.count')) todo.push(row(ico('🧮', 'amber'), esc(t(`wh.todo.opening.${formOf(h.opening.toCount.length)}`, { n: num(h.opening.toCount.length) })), esc(t('wh.todo.openingSub')), go('count', t('wh.todo.openingGo'))));
    if (d.toReceive) todo.push(row(ico('📦', 'blue'), esc(t('wh.todo.toReceive', { n: num(d.toReceive) })), esc(t('wh.todo.toReceiveSub')), has('wh.receive') ? go('in', t('wh.todo.toReceiveGo')) : ''));
    // (Phase 2, stage 2: transfers on the way to the place shown, to count when they arrive.)
    if (d.trToReceive) todo.push(row(ico('🚚', 'violet'), esc(t(`wh.todo.trToReceive.${formOf(d.trToReceive)}`, { n: num(d.trToReceive) })), esc(t('wh.todo.trToReceiveSub')), has('wh.receive') ? go('tr', t('wh.todo.trGo')) : ''));
    // (Phase 2, stage 4: lines under their place's minimum at the places shown, what can come by transfer, and the
    // refills this person's place sends: picture pl-1a, W-90 point 10.)
    if (d.refillLow) todo.push(row(ico('🔁', 'amber'), esc(t(`wh.todo.refillLow.${formOf(d.refillLow)}`, { n: num(d.refillLow) })), esc(d.refillCan ? t('wh.todo.refillCan', { n: num(d.refillCan), p: num(d.refillPieces || 0) }) : t('wh.todo.refillNone')), go('tr', t('wh.todo.refillGo'), '')));
    if (d.refillSend) todo.push(row(ico('📤', 'green'), esc(t(`wh.todo.refillSend.${formOf(d.refillSend)}`, { n: num(d.refillSend) })), esc(t('wh.todo.refillSendSub')), has('wh.issue') ? go('tr', t('wh.todo.refillGo')) : ''));
    if (d.toIssue) todo.push(row(ico('🧵', 'amber'), esc(t('wh.todo.toIssue', { n: num(d.toIssue) })), esc(d.waitingStock ? t('wh.todo.toIssueShort', { n: num(d.waitingStock) }) : t('wh.todo.toIssueSub')), has('wh.issue') ? go('out', t('wh.todo.toIssueGo')) : ''));
    if (d.usedWithoutNote) todo.push(row(ico('⚠️', 'red'), esc(t('wh.todo.used', { n: num(d.usedWithoutNote) })), esc(t('wh.todo.usedSub')), has('wh.issue') ? go('out', t('wh.todo.usedGo'), '') : ''));
    if (d.workshopsDue) todo.push(row(ico('🏭', 'violet'), esc(t('wh.todo.wsDue', { n: num(d.workshopsDue) })), esc(t('wh.todo.wsDueSub')), go('ws', t('wh.todo.wsDueGo'), '')));
    // (Stage 2, proposals 4 and 15: slips made with a send, waiting for this place's «سلّم».)
    if (d.toHand) todo.push(row(ico('⏳', 'amber'), esc(t(`wh.todo.toHand.${formOf(d.toHand)}`, { n: num(d.toHand) })), esc(t('wh.todo.toHandSub')), has('wh.workshop') ? go('ws', t('wh.todo.toHandGo')) : ''));
    if (d.monthCountDue) todo.push(row(ico('🗓️', 'amber'), esc(t('wh.todo.month')), esc(t('wh.todo.monthSub')), has('wh.count') ? go('count', t('wh.todo.countGo'), '') : ''));
    if (d.spotDue) todo.push(row(ico('🔍', 'green'), esc(t('wh.todo.spot')), esc(t('wh.todo.spotSub')), has('wh.count') ? go('count', t('wh.todo.countGo'), '') : ''));
    if (d.countsOpen) todo.push(row(ico('🧮'), esc(t('wh.todo.countsOpen', { n: num(d.countsOpen) })), '', go('count', t('wh.todo.open'), '')));
    const waits = (d.countsWaiting || 0) + (d.wasteWaiting || 0) + (d.gapsWaiting || 0) + (d.trGaps || 0);
    if (waits) todo.push(row(ico('✋', 'amber'), esc(t('wh.todo.waitsMgmt', { n: num(waits) })), esc(t('wh.todo.waitsMgmtSub')), owner() ? `<div class="wacts"><button type="button" class="btn btn-sm" data-wh-approvals>${esc(t('wh.todo.approvalsGo'))}</button></div>` : ''));
    // #230: products linked to two blanks or more (made before the rule): keep one, archive the other.
    if (d.blankClash) todo.push(row(ico('🔗', 'red'), esc(t(`wh.todo.blankClash.${formOf(d.blankClash)}`, { n: num(d.blankClash) })), esc(t('wh.todo.blankClashSub')), has('wh.items') ? go('items', t('wh.todo.blankClashGo'), '') : ''));
    if (d.waitingBill && seesPrices()) todo.push(row(ico('🧾', 'amber'), esc(t('wh.todo.waitingBill', { n: num(d.waitingBill) })), esc(t('wh.todo.waitingBillSub')), go('in', t('wh.todo.open'), '')));
    const lowHtml = lowList.slice(0, 6).map(({ m, l, p, pp }) => {
      const x = pp || { shelf: l.shelf, reserved: l.reserved, available: l.available, min: l.minShown != null ? l.minShown : l.lowAt };
      const tag = p ? ` <span class="pl-tag">📍 <bdi>${esc(ourName(p))}</bdi></span>` : '';
      return row(l.hex ? `<span class="sw" style="background:${esc(l.hex)};width:18px;height:18px" aria-hidden="true"></span>` : ico(KIND_ICO[m.kind] || '📦'), `${esc(lineName(m.id, l.id))}${tag}`,
        esc(t('wh.home.lowLine', { shelf: num(x.shelf), res: num(x.reserved), at: num(x.min) })), `<div class="q"><b style="color:${x.available < 0 ? '#b42318' : '#8a5a00'}">${num(x.available)}</b><small>${esc(t('wh.available'))}</small></div>`, `data-wh-item="${esc(m.id)}"`);
    }).join('');
    const atHtml = [...at.entries()].map(([pid, x]) => row(ico('🏭'), esc(placeName(pid) || partyName(pid) || pid), esc(x.lines.slice(0, 3).map((y) => `${lineName(y.m.id, y.l.id)} ×${num(y.q)}`).join(ar() ? '، ' : ', ')), `<div class="q"><b>${num(x.pieces)}</b><small>${esc(t('wh.pieces'))}</small></div>`)).join('');
    // (#294: a receipt note cancelled stays, quieter, «اتلغى» and its number struck, as in «استلام». #282 item 5: the
    // signed number left to right, so «+١٢» keeps its plus before the number in Arabic.)
    const latest = (h.latest || []).map((n) => ({
      cls: n.status === 'cancelled' ? 'wh-void' : '',
      cells: [`${noteNo(n.no)} ${noteTag(n.type)}${n.type === 'handover' && n.status === 'pending' ? ` ${tag(t('wh.ws.st.pending'), 'amber')}` : ''}${n.status === 'cancelled' ? ` ${tag(t('wh.tr.st.cancelled'))}` : ''}`, esc(noteSaid(n)), esc(who(n.by)), esc(when(n.at)), seesQty() ? `<bdi class="n wh-lq" dir="ltr">${esc(noteQty(n))}</bdi>` : ''],
    }));
    return `${nums}
      <div class="g2">
        <div class="wcard"><h2>${esc(t('wh.home.todo'))}<small>${esc(t('wh.home.todoSub', { day: longDay(todayOf()) }))}</small></h2>
          ${todo.length ? `<div class="wrows">${todo.join('')}</div>` : `<div class="rule ok"><span aria-hidden="true">✓</span><span>${esc(t('wh.home.nothing'))}</span></div>`}</div>
        <div class="stack">
          ${NS ? NS.card(kit) : ''}
          ${seesQty() ? `<div class="wcard"><div class="whead"><h2>${esc(t('wh.home.low'))}</h2>${PARTS.buy ? `<button type="button" class="link small btn-link" data-wh-view="buy">${esc(t('wh.home.fullBuy'))}</button>` : ''}</div>${lowHtml ? `<div class="wrows">${lowHtml}</div>` : empty(t('wh.home.noLow'))}</div>` : ''}
          ${seesQty() ? `<div class="wcard"><div class="whead"><h2>${esc(t('wh.home.atWorkshops'))}</h2><span class="muted small">${esc(t('wh.home.stillOurs'))}</span></div>${atHtml ? `<div class="wrows">${atHtml}</div>` : empty(t('wh.home.noneOut'))}</div>` : ''}
        </div>
      </div>
      ${owner() && d.returnsWaiting ? '<div class="wh-ret-box" data-wh-returns></div>' : ''}
      <div class="wcard" style="margin-top:14px"><div class="whead"><h2>${esc(t('wh.home.latest'))}</h2><span class="muted small">${esc(t('wh.home.latestSub'))}</span></div>
        ${latest.length ? table([[t('wh.col.note')], [t('wh.col.what')], [t('wh.col.by')], [t('wh.col.when')], [seesQty() ? t('wh.col.qty') : '', 'n']], latest) : empty(t('wh.home.noNotes'))}
      </div>
      ${can('stock') ? `<p class="small wh-old"><button type="button" class="link btn-link" data-wh-old>${esc(t('wh.oldMaterials'))} ${ar() ? '←' : '→'}</button></p>` : ''}`;
  }
  /** What a note is about, in a few words. */
  function noteSaid(n) {
    // (Stage 3: with several places shown at once, each note says where it happened; a transfer says it already.)
    const w = where();
    const said = noteSaidHere(n);
    if (!w || !w.several || n.type === 'transfer' || !(w.at && w.at.length > 1)) return said;
    return dots([t('wh.pl.noteAt', { place: ourName(n.placeId || 'main') }), said]);
  }
  function noteSaidHere(n) {
    const lines = linesSaid(n.lines, 2);
    // (One issue note can carry several orders, W-67: the first two, then how many more.)
    const nos = Array.isArray(n.items) && n.items.length ? n.items.map((x) => x.orderNo).filter(Boolean) : n.orderNo ? [n.orderNo] : [];
    const ord = nos.length ? `${nos.slice(0, 2).join(ar() ? '، ' : ', ')}${nos.length > 2 ? ` ${t('wh.andMore', { n: num(nos.length - 2) })}` : ''}` : '';
    if (n.type === 'receipt') return dots([n.partyId ? partyName(n.partyId) : '', lines]);
    // (W-95: production supplies to a printer or workshop by name, or given back by one; packaging to our packing.)
    if (n.type === 'bulk') return bulkSaid(n, lines);
    if (n.type === 'handover' || n.type === 'back') return dots([placeName(n.partyId) || partyName(n.partyId), ord, lines]);
    if (n.type === 'transfer') return dots([`${tr((ourPlace(n.from) || {}).name) || n.from} ${ar() ? '←' : '→'} ${tr((ourPlace(n.to) || {}).name) || n.to}`, lines]);
    if (n.type === 'count') return `${t(`wh.countKind.${n.opening ? 'opening' : n.kind || 'free'}`)}${ar() ? '، ' : ' · '}${linesN((n.lines || []).length)}`;
    if (n.type === 'waste') return dots([n.reason, lines]);
    return dots([ord, lines]);
  }
  /** W-95: a bulk note in words: «٢ رول ورق ← مطبعة القاهرة», «… ← التغليف عندنا», «رجع من مطبعة القاهرة: …». */
  function bulkSaid(n, lines) {
    const house = n.partyId ? placeName(n.partyId) || partyName(n.partyId) || '' : '';
    if (n.back) return `${t('wh.to.backFrom', { name: house })}: ${lines}`;
    return `${lines} ← ${n.to === 'house' ? t('wh.to.house', { name: house }) : t(`wh.to.${n.to || 'printing'}`)}`;
  }
  /** A note's pieces, in or out (+ / −). */
  function noteQty(n) {
    const sum = (n.lines || []).reduce((s, l) => s + (Number(l.qty) || 0) + (Number(l.good) || 0) + (Number(l.unused) || 0) + (Number(l.spoiled) || 0) + (Number(l.missing) || 0), 0);
    if (n.type === 'count') return '±';
    if (n.type === 'transfer') return `⇄${num(sum)}`;
    // (#282 F16: a hand-over slip still waiting for «سلّم» moved nothing yet.)
    if (n.type === 'handover' && n.status === 'pending') return '—';
    const sign = ['receipt', 'return', 'back'].includes(n.type) || (n.type === 'bulk' && n.back) ? '+' : '−';
    return `${sign}${num(sum)}`;
  }

  /** Which form a counted word takes in Arabic: 1, 2, 3–10, 11 or more («سطر واحد / سطرين / ٣ سطور / ١١ سطر»). */
  const formOf = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : n >= 3 && n <= 10 ? 'few' : 'many');
  /** A count of lines in the person's language. */
  const linesN = (n) => t(`wh.lines.${formOf(n)}`, { n: num(n) });
  // ---------- The kit: what a part may use ----------
  const kit = {
    api: (url, o) => H.api(url, o), t, esc, tr, ar, num, money, day, longDay, when, who, can, has, owner, phone, seesQty, seesPrices,
    noteNo, code, tag, mgTag, kindTag, modeTag, noteTag, unit, ico, btn, row, numBox, table, rule, empty, KIND_ICO,
    items, itemOf, lineOf, linePart, lineName, linesSaid, bulkSaid, dots, placeName, partyName, me, qtyOf, round3, todayOf, isDay, readQr,
    home: () => S.home, state, open, refresh, render, reloadHome: loadHome, scan, print, whatsapp,
    // (Phase 2: our places. `where()`: { list, production, several, place, at, mine } from the server; `placeQuery()`:
    // 'place=…' for a part's own requests ('' until one is picked); `ourPlace(id)`: a place of ours by id.)
    where, ourPlace, placeQuery, pickPlace,
    // (Stage 3: every flow at its own place: `actPlace()` the place a change is made at, `placeBody()` what it sends,
    // `withPlace(url)` a part's list for the place shown, `atLine()` the form's «هيتسجل في …» line, `ourName(id)`.)
    actPlace, placeBody, withPlace, atLine, ourName,
    /** «سطر واحد» / «سطرين» / «٧ سطور» / «١٢ سطر» (Arabic counts its words by the number; English: lines). */
    lines: (n) => linesN(n),
    /**
     * #233: a code, a note's number or something typed (a bill number, a shelf) inside a sentence, kept left to right in
     * Arabic: «1001-02-03» would read «03-02-1001», and a list of note numbers would run backwards. Unicode isolates
     * (U+2066 … U+2069), since a toast, a hint or an attribute can't hold <bdi>; invisible, and English is unchanged.
     */
    ltr: (x) => (x == null || x === '' ? '' : `\u2066${x}\u2069`),
    ask: (o) => H.ask(o), toast: (m, k) => H.toast(m, k), sentForApproval: (e) => Boolean(H.sentForApproval && H.sentForApproval(e)),
    go: (g) => H.go && H.go(g),
    /** A request that changes something: the answer, or null after saying why it failed (or that it waits for Management). */
    async send(url, body, { method = 'POST', raw = false, headers = {} } = {}) {
      if (S.busy) return null;
      S.busy = true;
      try {
        return await H.api(url, { method, headers: raw ? headers : { 'Content-Type': 'application/json', ...headers }, body: raw ? body : JSON.stringify(body || {}) });
      } catch (e) {
        if (!kit.sentForApproval(e)) H.toast(e.message, 'error');
        return null;
      } finally { S.busy = false; }
    },
  };

  // ---------- Events ----------
  function init(host) {
    H = host;
    const tab = $('tab-warehouse');
    if (!tab) return;
    try { const v = sessionStorage.getItem('pod-wh-view'); if (v && VIEWS.some((x) => x.id === v)) S.view = v; } catch (e) { /* private mode */ }
    try { S.place = sessionStorage.getItem('pod-wh-place') || null; } catch (e) { /* private mode */ }
    tab.addEventListener('click', async (e) => {
      const root = e.target.closest('#wh-root');
      if (!root) return;
      const v = e.target.closest('[data-wh-view]');
      if (v) return void open(v.dataset.whView);
      const pl = e.target.closest('[data-wh-place]');
      if (pl) return void (pl.dataset.whPlace !== (where() || {}).place || S.view === 'places' ? pickPlace(pl.dataset.whPlace) : null);
      const arr = e.target.closest('[data-wh-arr]');
      if (arr) return void stripStep(arr);
      const info = e.target.closest('[data-wh-info]');
      if (info) {
        S.leadOpen = !S.leadOpen;
        info.setAttribute('aria-expanded', String(S.leadOpen));
        info.closest('.wh-leadbox').classList.toggle('open', S.leadOpen);
        return;
      }
      if (e.target.closest('[data-wh-approvals]')) return void kit.go('approvals');
      // (The older «المخزون» screen (Finance's) stays for the products' recipes, W-19: its menu item is hidden beside «المخزن».)
      if (e.target.closest('[data-wh-old]')) return void kit.go('materials');
      if (PARTS[S.view] && PARTS[S.view].click && (await PARTS[S.view].click(e, kit, S.part))) return;
      const it = e.target.closest('[data-wh-item]');
      if (it && PARTS.items) return void open('items', { itemId: it.dataset.whItem });
    });
    // (#229: the arrows follow the screen's width.)
    window.addEventListener('resize', () => { const strip = document.querySelector('#wh-root [data-wh-strip]'); if (strip) stripArrows(strip); }, { passive: true });
    for (const type of ['input', 'change', 'keydown', 'submit']) {
      tab.addEventListener(type, (e) => {
        if (!e.target.closest('#wh-root')) return;
        const p = PARTS[S.view];
        if (p && p[type]) p[type](e, kit, S.part);
      });
    }
  }
  function reset() {
    Object.assign(S, { view: null, home: null, homeAt: 0, part: null, partView: null, drawn: '', busy: false, stripLeft: 0, leadOpen: false, place: null });
    remember('pod-wh-place', null);
    for (const k of Object.keys(STATE)) delete STATE[k];
    for (const p of Object.values(PARTS)) if (p.reset) p.reset();
    if ($('wh-root')) $('wh-root').innerHTML = '';
  }
  return {
    init,
    show,
    onLang() { S.drawn = ''; S.stripLeft = 0; if ($('tab-warehouse') && !$('tab-warehouse').hidden) render(); },
    reset,
    open,
    /** A part in its own file (js/admin-warehouse-*.js) registers here: { load, html, after, click, input, change, busy, reset }. */
    register(id, part) { PARTS[id] = part; },
    kit: () => kit,
    helpers: { VIEWS, viewsFor, badges, readQr, qtyOf, todayOf, isDay, round3, joinDots, waNumber },
  };
})();
if (typeof module !== 'undefined') module.exports = window.AdminWarehouse;
