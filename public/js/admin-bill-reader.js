/*
 * Admin → «فاتورة شراء جديدة»: a supplier's bill read from its photo (#102, the owner's plan of 30 Nov 2026).
 *
 * Above the bill form: «صوّر الفاتورة» (the phone's camera) and «ارفع صورة أو PDF». The photo opens in a sheet (rotate,
 * take it again, up to 4 pages); «اقرا الفاتورة» sends it to POST /api/admin/bills/read, which answers a DRAFT. The
 * form is then filled from it: what was read is tinted green, what needs checking amber with its reason in words, the
 * lines' sum is compared with the total printed on the bill as the person edits, the way of paying is only said (never
 * chosen), an unknown supplier is offered to be added, a bill entered before is said first. Nothing is saved until the
 * person saves the bill as always; the save carries the read's id, so the photo stays with the bill.
 *
 * Before sending, a photo is turned upright, turned as the person asked, shrunk to 2576 px on its long side and made a
 * JPEG; a PDF goes as it is. The photos are private: read with the dashboard's sign-in and shown as local pictures.
 *
 * admin-finance.js owns the form and its state (the bill being typed): it calls init(bridge) once, drawn(root, bill)
 * each time it draws the tab, live(root, bill, sum) as the totals change, edited(el, bill) when a box is typed in and
 * reset() on signing out. The pure helpers at the top need no page (test/admin-bill-reader.test.js).
 */
window.AdminBillReader = (() => {
  'use strict';

  // ==================== Pure helpers (no page, no POD) ====================
  const MAX_PAGES = 4;
  const MAX_LINES = 60; // (a bill takes 60 lines: src/finance.js)
  const LONG_SIDE = 2576; // (as the server keeps a photo: more pixels are not read any better)
  const JPEG_QUALITY = 0.85;
  const PDF_MAX = 10 * 1024 * 1024;
  const WHYS = ['number', 'sum', 'unit', 'otherSupplier', 'comma', 'handwritten'];
  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
  /** A line left as it was added: not part of the bill (the form's own rule). */
  const blank = (l) => !l.materialId && !String(l.text || '').trim() && !String(l.price || '').trim();

  /**
   * The size a photo is sent at: turned `turns` quarter turns, its long side at most `max` px (never enlarged).
   * { w, h }: the canvas; k: the scale.
   */
  function sendSize(w, h, turns = 0, max = LONG_SIDE) {
    const k = Math.min(1, max / Math.max(w, h, 1));
    const sw = Math.max(1, Math.round(w * k));
    const sh = Math.max(1, Math.round(h * k));
    return ((turns % 4) + 4) % 2 ? { w: sh, h: sw, k } : { w: sw, h: sh, k };
  }
  /** Close enough to be the same total, by the server's own rule (never more than a pound: bills round to the pound). */
  const sameTotal = (a, b) => Math.abs(a - b) <= Math.min(1, 0.01 + 0.005 * Math.abs(b)) + 1e-9;
  /** The lines' sum against the total printed on the bill: { match, sum, read }, or null when no total was read. */
  function totalState(sum, read) {
    if (!isNum(read)) return null;
    const s = round2(sum);
    return { match: sameTotal(s, read), sum: s, read };
  }
  /**
   * One line of the draft as the form keeps a line, with what was read of it: read.marks says, box by box, 'ok' (read
   * from the photo) or 'check' (look at it), read.why the one reason for the 'check' ones, read.info 'added' (a line
   * the server put under the bill's lines) or 'discount' (the bill's discount taken off its price; read.printed: the
   * price as printed). A material the form doesn't have stays «مش خامة», its words as read.
   */
  function lineFrom(l, { materials = [], word = (u) => u } = {}) {
    const m = l && l.materialId ? (materials || []).find((x) => x && x.id === l.materialId && !x.archived) || null : null;
    const qty = isNum(l.qty) ? String(l.qty) : '';
    const price = isNum(l.price) ? String(l.price) : '';
    const text = String(l.text || '').replace(/\s+/g, ' ').trim() || (m ? m.name : '');
    // (A material's line is in its own unit, set by the form and not typed: it is not something read.)
    const unit = m ? word(m.unit) : String(l.unit || '').trim();
    const has = { ...(m ? { materialId: 1 } : {}), ...(text ? { text: 1 } : {}), ...(qty ? { qty: 1 } : {}), ...(unit && !m ? { unit: 1 } : {}), ...(price ? { price: 1 } : {}) };
    let why = l.sure === 'high' ? '' : WHYS.includes(l.why) ? l.why : 'check';
    if ((why === 'otherSupplier' || why === 'unit') && !m) why = 'check';
    const missing = ['qty', 'price'].filter((k) => !has[k]);
    // Which boxes the reason is about: the two numbers of a sum; the quantity to count again in the material's unit;
    // the material; a number that could not be read; else everything read of the line.
    const doubt = !why ? []
      : why === 'sum' || why === 'comma' ? ['qty', 'price']
        : why === 'unit' ? ['qty']
          : why === 'otherSupplier' ? ['materialId']
            : why === 'number' ? (missing.length ? missing : ['qty', 'price'])
              : [...Object.keys(has), ...missing];
    const marks = {};
    for (const k of Object.keys(has)) marks[k] = 'ok';
    for (const k of doubt) marks[k] = 'check';
    const info = l.added ? 'added' : isNum(l.printedPrice) && l.printedPrice !== l.price ? 'discount' : '';
    return {
      materialId: m ? m.id : '', text, qty, unit, price, ...(m ? { unitAuto: true } : {}),
      read: { marks, why, info, ...(info === 'discount' ? { printed: l.printedPrice } : {}) },
    };
  }
  /** What the bill says about paying, to say under «هتدفعها إزاي؟» (never chosen for the person): { kind, days?, amount? } or null. */
  function payHint(p) {
    const pay = p && typeof p === 'object' ? p : {};
    const days = Number.isInteger(pay.creditDays) && pay.creditDays > 0 ? pay.creditDays : null;
    const paid = isNum(pay.paidNow) && pay.paidNow > 0 ? pay.paidNow : null;
    if (pay.hint === 'cash') return { kind: 'cash' };
    if (pay.hint === 'partly-paid' || (!pay.hint && paid != null)) return paid != null ? { kind: 'paid', amount: paid } : { kind: 'part' };
    if (pay.hint === 'credit' || days != null) return days != null ? { kind: 'days', days } : { kind: 'credit' };
    return null;
  }
  /** The draft's `problems` as the banner's warnings: 'blurry', 'cut' (part of the bill outside the photo), 'two' (two bills). */
  const warningsOf = (problems) => [['blurry', 'blurry'], ['cut-off', 'cut'], ['two-bills', 'two']].filter(([p]) => (problems || []).includes(p)).map(([, k]) => k);
  /** The bill's note with the draft's (VAT, discount) after what was typed, within the note's 300 letters. */
  function noteWith(typed, add, max = 300) {
    const a = String(typed || '').trim();
    const b = String(add || '').trim();
    if (!b || a.includes(b)) return String(typed || '');
    return (a ? `${a}\n${b}` : b).slice(0, max);
  }
  /**
   * The draft as the form takes it. `parties` and `materials` as the form has them, `word(unit)` a unit as a line
   * writes it, `lang` the page's language (the note). Gives { partyId, no, date, lines, note, total, pay, warn,
   * supplierNew, marks: { partyId?, no?, date? } }: '' / null where nothing was read; each mark { level: 'ok' |
   * 'check', why }.
   */
  function fillFrom(draft, { parties = [], materials = [], word = (u) => u, lang = 'ar' } = {}) {
    const d = draft && typeof draft === 'object' ? draft : {};
    const s = d.supplier && typeof d.supplier === 'object' ? d.supplier : {};
    const party = s.partyId ? (parties || []).find((p) => p && p.id === s.partyId && !p.gone) || null : null;
    const mark = (sure, why) => (sure === 'high' ? { level: 'ok', why: '' } : { level: 'check', why });
    const marks = {};
    if (party) marks.partyId = mark(s.sure, 'supplier');
    const no = d.billNo && d.billNo.value ? String(d.billNo.value).trim() : '';
    if (no) marks.no = mark(d.billNo.sure, 'check');
    const date = d.date && isDay(d.date.value) ? d.date.value : '';
    // (No day read: the form keeps its own, and says to look at it.)
    marks.date = date ? mark(d.date.sure, 'check') : { level: 'check', why: 'noDate' };
    const name = String(s.name || s.printedName || '').trim();
    return {
      partyId: party ? party.id : '',
      no,
      date,
      lines: (Array.isArray(d.lines) ? d.lines : []).filter((l) => l && typeof l === 'object').map((l) => lineFrom(l, { materials, word })),
      note: d.note && typeof d.note === 'object' ? String(d.note[lang === 'en' ? 'en' : 'ar'] || '') : '',
      total: d.total && isNum(d.total.read) ? d.total.read : null,
      pay: payHint(d.payment),
      warn: warningsOf(d.problems),
      supplierNew: !party && name ? { name, phone: String(s.phone || '') } : null,
      marks,
    };
  }
  /**
   * The bill being typed, filled from a read: its supplier, number and day when read; the read's lines after the lines
   * typed by hand (a read before this one is replaced: «صوّرها تاني»), 60 lines at most; the note after what was
   * typed. bill.read keeps the read: { readId, photos, via, pdf, total, pay, warn, supplierNew, more, marks, note }.
   */
  function applyFill(bill, fill, { readId = '', photos = [], via = 'upload', pdf = false } = {}) {
    const typed = (bill.lines || []).filter((l) => !l.read && !blank(l));
    const lines = fill.lines.slice(0, Math.max(0, MAX_LINES - typed.length));
    bill.lines = [...typed, ...lines];
    if (!bill.lines.length) bill.lines = [{ materialId: '', text: '', qty: '1', unit: '', price: '' }];
    if (fill.partyId) bill.partyId = fill.partyId;
    if (fill.no) bill.no = fill.no;
    if (fill.date) bill.date = fill.date;
    // (The note of the read before goes with its lines.)
    const was = bill.read && bill.read.note ? String(bill.note || '').replace(bill.read.note, '').trim() : bill.note;
    bill.note = noteWith(was, fill.note);
    bill.read = {
      readId, photos, via, pdf, total: fill.total, pay: fill.pay, warn: fill.warn, note: fill.note,
      supplierNew: fill.supplierNew,
      more: lines.length < fill.lines.length ? { n: fill.lines.length, filled: lines.length } : null,
      marks: { ...(fill.partyId && fill.marks.partyId ? { partyId: fill.marks.partyId } : {}), ...(fill.no && fill.marks.no ? { no: fill.marks.no } : {}), date: fill.marks.date },
    };
    return bill;
  }
  /** A line's reason shows while one of its boxes still needs a look. */
  const lineDoubt = (l) => Boolean(l && l.read && Object.values(l.read.marks).includes('check'));
  /**
   * A box typed in by the person loses its mark (a line's box `key` of line `i`, or the supplier / number / day).
   * Choosing the supplier by hand also answers «المورد ده مش عندنا». True when something changed.
   */
  function dropMark(bill, key, i = null) {
    if (!bill || !bill.read) return false;
    if (i != null) {
      const l = (bill.lines || [])[i];
      if (!l || !l.read || !l.read.marks[key]) return false;
      delete l.read.marks[key];
      return true;
    }
    let changed = false;
    if (key === 'partyId' && bill.read.supplierNew) { bill.read.supplierNew = null; changed = true; }
    if (bill.read.marks[key]) { delete bill.read.marks[key]; changed = true; }
    return changed;
  }
  const helpers = { MAX_PAGES, MAX_LINES, LONG_SIDE, JPEG_QUALITY, PDF_MAX, WHYS, sendSize, sameTotal, totalState, lineFrom, payHint, warningsOf, noteWith, fillFrom, applyFill, lineDoubt, dropMark, blank };

  // ==================== The page ====================
  let F = null; // admin-finance.js's side: { api, modal, toast, bill, parties, materials, unitWord, reload, headChanged, render, supplierNew, openBill }
  let off = false; // the server said the reading is not set up (503 aiKey): said under the buttons
  let sheet = null; // the photo sheet: { dlg, via, pages, at, busy }
  let big = null; // the photo opened large: { dlg, srcs, at, docked, opener }
  const wired = new WeakSet();
  const blobs = new Map(); // a photo's address → { src: its local picture, pdf }

  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(s == null ? '' : s);
  const money = (n) => P().money(round2(n));
  const ltr = (s) => `⁦${s}⁩`;
  const ICONS = {
    camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.5"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/>',
    rotate: '<path d="M20 12a8 8 0 11-2.6-5.9"/><path d="M20 4v5h-5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.5v.5"/>',
    image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M21 16l-5-5-8 8"/>',
    zoom: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/>',
    prev: '<path d="M15 18l-6-6 6-6"/>',
    next: '<path d="M9 18l6-6-6-6"/>',
  };
  const I = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  /** A bill's day as people say it: «٢٨ نوفمبر» / "28 Nov". */
  function dayText(ymd) {
    if (!isDay(ymd)) return '';
    try { return new Date(`${ymd}T12:00:00Z`).toLocaleDateString(P().lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }); } catch (e) { return ymd; }
  }

  // ---------- The photos (behind the sign-in: read with it, kept as local pictures) ----------
  const token = () => { try { return sessionStorage.getItem('pod-admin-token') || ''; } catch (e) { return ''; } };
  const photoUrls = (photo) => Array.from({ length: Math.min(MAX_PAGES, Math.max(1, Number(photo && photo.pages) || 1)) }, (_, k) => `/api/admin/bills/photos/${encodeURIComponent(photo.readId)}/${k + 1}`);
  async function photoOf(url) {
    if (blobs.has(url)) return blobs.get(url);
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token()}` } });
    if (!res.ok) throw new Error(t('fin.br.noPhoto'));
    const b = await res.blob();
    const got = { src: URL.createObjectURL(b), pdf: /pdf/i.test(b.type) };
    blobs.set(url, got);
    return got;
  }
  /** A bill's photo, small: each page a picture that opens large (a PDF: a link that opens it), filled in by loadPics. */
  const picsHtml = (urls) => `<span class="fin-br-pics" data-fin-br-pics="${esc(JSON.stringify(urls))}"></span>`;
  async function loadPics(scope) {
    for (const box of (scope || document).querySelectorAll('[data-fin-br-pics]:not([data-done])')) {
      box.setAttribute('data-done', '');
      let urls = [];
      try { urls = JSON.parse(box.getAttribute('data-fin-br-pics')); } catch (e) { urls = []; }
      const got = await Promise.all(urls.map((u) => photoOf(u).catch(() => null)));
      if (!box.isConnected) continue;
      if (got.some((g) => !g)) { box.innerHTML = `<small class="fin-br-why">${I('warn')}<span>${esc(t('fin.br.noPhoto'))}</span></small>`; continue; }
      const many = got.length > 1;
      box.innerHTML = got.map((g, k) => (g.pdf
        ? `<a class="fin-link fin-br-pdf" data-fin-br-pdf href="${esc(g.src)}" target="_blank" rel="noopener">${I('image')}<span>${esc(t('fin.br.pdfOpen'))}</span></a>`
        : `<button type="button" class="fin-br-thumb" data-fin-br-big="${k}" aria-label="${esc(many ? `${t('fin.br.thumb')}${P().sep()}${t('fin.br.page', { n: P().num(k + 1), of: P().num(got.length) })}` : t('fin.br.thumb'))}" title="${esc(t('fin.br.thumb'))}"><img alt="" src="${esc(g.src)}"></button>`)).join('');
      box.srcs = got.filter((g) => !g.pdf).map((g) => g.src);
      // (The form drawn again while its photo is open beside it: the new small one is the one that closes it.)
      const again = big && big.docked && box.closest('[data-fin-br]') ? box.querySelector('[data-fin-br-big]') : null;
      if (again) { again.setAttribute('aria-expanded', 'true'); big.opener = again; }
    }
  }
  /** «صورة الفاتورة» on a saved bill's line of the statement: opens the photo (a PDF: in its own tab). */
  const linkHtml = (photo) => (photo && photo.readId ? `<button type="button" class="fin-link fin-br-saved" data-fin-br-saved="${esc(JSON.stringify(photoUrls(photo)))}">${I('image')}<span>${esc(t('fin.br.photo'))}</span></button>` : '');
  /** …and in the bill's own dialog: its pages, small. */
  const billPhotoHtml = (photo) => (photo && photo.readId ? `<div class="fin-br-billpic" data-fin-br-billpic><b>${esc(t('fin.br.photo'))}</b>${picsHtml(photoUrls(photo))}</div>` : '');
  async function openSaved(btn) {
    let urls = [];
    try { urls = JSON.parse(btn.getAttribute('data-fin-br-saved')); } catch (e) { urls = []; }
    try {
      const got = await Promise.all(urls.map(photoOf));
      if (got[0] && got[0].pdf) { window.open(got[0].src, '_blank', 'noopener'); return; }
      openBig(got.map((g) => g.src), 0, { opener: btn });
    } catch (e) {
      F.toast(e.message, 'error');
    }
  }

  // ---------- The photo, large ----------
  // On a wide screen, from the bill form, it opens beside the form (the boxes stay usable next to it); else over the page.
  function closeBig(refocus = true) {
    if (!big) return;
    const b = big;
    big = null;
    document.removeEventListener('keydown', b.onKey, true);
    try { b.dlg.close(); } catch (e) { /* closed */ }
    b.dlg.remove();
    document.querySelectorAll('.fin-br-docked').forEach((x) => x.classList.remove('fin-br-docked'));
    document.querySelectorAll('[data-fin-br-big][aria-expanded]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
    if (refocus && b.opener && b.opener.isConnected) b.opener.focus();
  }
  function drawBig() {
    if (!big) return;
    const n = big.srcs.length;
    const nav = n > 1 ? `<span class="fin-br-nav"><button type="button" class="btn" data-fin-br-go="-1" aria-label="${esc(t('fin.br.prev'))}"${big.at ? '' : ' disabled'}>${I(P().lang === 'ar' ? 'next' : 'prev')}</button><span aria-live="polite">${esc(t('fin.br.page', { n: P().num(big.at + 1), of: P().num(n) }))}</span><button type="button" class="btn" data-fin-br-go="1" aria-label="${esc(t('fin.br.next'))}"${big.at < n - 1 ? '' : ' disabled'}>${I(P().lang === 'ar' ? 'prev' : 'next')}</button></span>` : '';
    big.dlg.innerHTML = `<div class="fin-br-bighead"><b id="fin-br-bigh">${esc(t('fin.br.photo'))}</b>${nav}
        <button type="button" class="btn" data-fin-br-zoom aria-pressed="${big.zoom ? 'true' : 'false'}">${I('zoom')}<span>${esc(t('fin.br.zoom'))}</span></button>
        <button type="button" class="btn fin-br-x" data-fin-br-x aria-label="${esc(t('fin.br.small'))}" title="${esc(t('fin.br.small'))}">${I('x')}</button></div>
      <div class="fin-br-bigbody${big.zoom ? ' zoom' : ''}" tabindex="0"><img alt="${esc(t('fin.br.photo'))}" src="${esc(big.srcs[big.at])}"></div>`;
  }
  function openBig(srcs, at = 0, { dock = false, opener = null } = {}) {
    closeBig(false);
    if (!srcs || !srcs.length) return;
    const docked = Boolean(dock && window.innerWidth >= 1200);
    const dlg = document.createElement('dialog');
    dlg.className = `fin-dlg fin-br-big${docked ? ' side' : ''}`;
    dlg.setAttribute('aria-labelledby', 'fin-br-bigh');
    document.body.appendChild(dlg);
    const onKey = (e) => { if (e.key === 'Escape' && big && big.docked && !document.querySelector('dialog[open]:not(.fin-br-big)')) { e.preventDefault(); closeBig(); } };
    big = { dlg, srcs, at: Math.min(Math.max(0, at), srcs.length - 1), docked, opener, zoom: false, onKey };
    drawBig();
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeBig(); });
    dlg.addEventListener('click', (e) => {
      if (e.target.closest('[data-fin-br-x]')) return closeBig();
      const go = e.target.closest('[data-fin-br-go]');
      const zoom = e.target.closest('[data-fin-br-zoom]');
      if (!go && !zoom) return;
      if (go) big.at = Math.min(Math.max(0, big.at + Number(go.dataset.finBrGo)), big.srcs.length - 1);
      else big.zoom = !big.zoom;
      drawBig();
      const again = dlg.querySelector(go ? `[data-fin-br-go="${go.dataset.finBrGo}"]:not([disabled]), [data-fin-br-go]:not([disabled])` : '[data-fin-br-zoom]');
      if (again) again.focus();
    });
    if (docked) {
      // (Beside the form: not over it, and under the dashboard's top bar. The thumbnail says it is open; Escape or
      // the thumbnail again closes it.)
      const bar = document.querySelector('.na-top');
      if (bar) dlg.style.top = `${Math.round(bar.getBoundingClientRect().height)}px`;
      dlg.show();
      document.addEventListener('keydown', onKey, true);
      const screen = document.querySelector('#tab-parties [data-fin-screen="bill"]');
      if (screen) screen.classList.add('fin-br-docked');
      if (opener) { opener.setAttribute('aria-expanded', 'true'); opener.focus(); }
    } else {
      dlg.showModal();
      dlg.querySelector('[data-fin-br-x]').focus();
    }
  }
  /** A small photo pressed (on the form, in a bill's dialog): large. True when the click was one. */
  function photoClick(e) {
    const b = e.target.closest && e.target.closest('[data-fin-br-big]');
    if (!b) return false;
    const box = b.closest('[data-fin-br-pics]');
    const onForm = Boolean(b.closest('[data-fin-br]'));
    if (onForm && big && big.docked) { closeBig(); return true; }
    openBig((box && box.srcs) || [], Number(b.dataset.finBrBig) || 0, { dock: onForm, opener: b });
    return true;
  }

  // ---------- The photo sheet ----------
  const isPdf = (file) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
  /** A photo, upright as the camera held it (its EXIF turn applied), ready to draw. */
  async function bitmapOf(file) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch (e) {
      // (A browser without that option, or a picture it can only show: through an <img>, which turns it upright too.)
      const url = URL.createObjectURL(file);
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        return img;
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 0);
      }
    }
  }
  /** A chosen file as a page of the sheet, or { error }. */
  async function pageOf(file) {
    if (!file) return { error: t('fin.br.badFile') };
    if (isPdf(file)) {
      if (file.size > PDF_MAX) return { error: t('fin.br.pdfBig') };
      return { kind: 'pdf', file };
    }
    try {
      const bmp = await bitmapOf(file);
      const w = bmp.width || bmp.naturalWidth;
      const h = bmp.height || bmp.naturalHeight;
      if (!w || !h) throw new Error('empty');
      return { kind: 'image', file, bmp, w, h, turns: 0 };
    } catch (e) {
      return { error: t('fin.br.badFile') };
    }
  }
  /** A page drawn on a canvas: turned as asked, its long side at most `max`. */
  function paint(canvas, p, max) {
    const s = sendSize(p.w, p.h, p.turns, max);
    canvas.width = s.w;
    canvas.height = s.h;
    const g = canvas.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, s.w, s.h);
    g.translate(s.w / 2, s.h / 2);
    g.rotate((p.turns % 4) * Math.PI / 2);
    g.drawImage(p.bmp, -p.w * s.k / 2, -p.h * s.k / 2, p.w * s.k, p.h * s.k);
    return canvas;
  }
  const base64Of = (blob) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).slice(String(r.result).indexOf(',') + 1));
    r.onerror = () => reject(r.error || new Error('read'));
    r.readAsDataURL(blob);
  });
  /** A page as it is sent: a photo shrunk to a JPEG, a PDF as it is. */
  async function sendOf(p) {
    if (p.kind === 'pdf') return { type: 'application/pdf', data: await base64Of(p.file) };
    const canvas = paint(document.createElement('canvas'), p, LONG_SIDE);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
    if (!blob) throw new Error(t('fin.br.badFile'));
    return { type: 'image/jpeg', data: await base64Of(blob) };
  }
  function closeSheet() {
    if (!sheet) return;
    const s = sheet;
    sheet = null;
    if (s.busy) s.busy.abort();
    for (const p of s.pages) if (p.bmp && p.bmp.close) p.bmp.close();
    try { s.dlg.close(); } catch (e) { /* closed */ }
    s.dlg.remove();
  }
  const sheetErr = (msg) => {
    if (!sheet) return;
    const box = sheet.dlg.querySelector('[data-err]');
    box.textContent = msg || '';
    box.hidden = !msg;
  };
  function drawSheet(focus = '') {
    if (!sheet) return;
    const s = sheet;
    const p = s.pages[s.at];
    const n = s.pages.length;
    const busy = Boolean(s.busy);
    const dis = busy ? ' disabled' : '';
    const view = p.kind === 'pdf'
      ? `<p class="fin-br-pdfbox" data-fin-br-pdfname>${I('image')}<bdi>${esc(t('fin.br.pdf', { name: p.file.name || 'PDF' }))}</bdi></p>`
      : `<canvas data-fin-br-canvas role="img" aria-label="${esc(n > 1 ? t('fin.br.page', { n: P().num(s.at + 1), of: P().num(n) }) : t('fin.br.photo'))}"></canvas>`;
    const pages = n > 1 ? `<div class="fin-br-pages" role="group" aria-label="${esc(t('fin.br.pages'))}">${s.pages.map((x, k) => `<button type="button" class="btn${k === s.at ? ' btn-primary' : ''}" data-fin-br-at="${k}" aria-pressed="${k === s.at}" aria-label="${esc(t('fin.br.page', { n: P().num(k + 1), of: P().num(n) }))}"${dis}>${esc(P().num(k + 1))}</button>`).join('')}</div>` : '';
    const image = p.kind === 'image';
    s.dlg.querySelector('[data-fin-br-body]').innerHTML = `<div class="fin-br-view">${view}</div>${pages}
      <div class="fin-br-tools">
        ${image ? `<button type="button" class="btn" data-fin-br-do="rotate"${dis}>${I('rotate')}<span>${esc(t('fin.br.rotate'))}</span></button>` : ''}
        <button type="button" class="btn" data-fin-br-do="retake"${dis}>${I(s.via === 'camera' ? 'camera' : 'upload')}<span>${esc(t('fin.br.retake'))}</span></button>
        ${image && n < MAX_PAGES ? `<button type="button" class="btn" data-fin-br-do="add"${dis}>${I('plus')}<span>${esc(t('fin.br.add'))}</span></button>` : ''}
        ${n > 1 ? `<button type="button" class="btn" data-fin-br-do="drop"${dis}>${I('x')}<span>${esc(t('fin.br.drop'))}</span></button>` : ''}
      </div>
      <p class="muted small fin-br-kept">${esc(t('fin.br.kept'))}</p>`;
    if (image) paint(s.dlg.querySelector('[data-fin-br-canvas]'), p, 1400);
    // (The reading: said once to a screen reader, with its own way out.)
    const said = s.dlg.querySelector('[data-fin-br-busy]');
    const now = busy ? 'busy' : s.stopped ? 'stopped' : '';
    if (said.dataset.now !== now) {
      said.dataset.now = now;
      said.innerHTML = busy ? `<span class="fin-br-spin" aria-hidden="true"></span><b>${esc(t('fin.br.reading'))}</b> <span>${esc(t('fin.br.readingNote'))}</span>` : s.stopped ? `<span>${esc(t('fin.br.stopped'))}</span>` : '';
    }
    s.dlg.querySelector('[data-ok]').disabled = busy;
    s.dlg.querySelector('[data-close]').textContent = t(busy ? 'fin.br.stop' : 'me.cancel');
    const el = focus && s.dlg.querySelector(focus);
    if (el) el.focus();
  }
  async function sheetFile(input) {
    const file = input.files && input.files[0];
    const how = input.dataset.finBrFile;
    input.value = '';
    if (!file || !sheet || sheet.busy) return;
    const s = sheet;
    const p = await pageOf(file);
    if (sheet !== s) return;
    if (p.error) return sheetErr(p.error);
    // (A PDF is the whole bill: never a page among photos.)
    if (p.kind === 'pdf' && (how === 'add' || s.pages.length > 1)) return sheetErr(t('fin.br.pdfAlone'));
    sheetErr('');
    s.stopped = false;
    if (how === 'add') { s.pages.push(p); s.at = s.pages.length - 1; } else s.pages[s.at] = p;
    drawSheet(`[data-fin-br-do="${how === 'add' ? 'add' : 'retake'}"], [data-fin-br-do="retake"]`);
  }
  async function readNow() {
    const s = sheet;
    if (!s || s.busy) return;
    const ctl = new AbortController();
    s.busy = ctl;
    s.stopped = false;
    sheetErr('');
    drawSheet('[data-close]');
    try {
      const pages = [];
      for (const p of s.pages) {
        pages.push(await sendOf(p));
        if (ctl.signal.aborted) return;
      }
      const r = await F.api('/api/admin/bills/read', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': P().lang }, body: JSON.stringify({ pages }), signal: ctl.signal });
      // (Cancelled while it was read: nothing is filled.)
      if (ctl.signal.aborted || sheet !== s) return;
      const meta = { via: s.via, pdf: s.pages[0].kind === 'pdf' };
      s.busy = null;
      closeSheet();
      await gotRead(r || {}, meta);
    } catch (e) {
      if (ctl.signal.aborted || sheet !== s) return;
      s.busy = null;
      if (e && e.status === 401) { closeSheet(); return; }
      // (Not set up on the server: said on the form, which stays as it is and is filled by hand as always.)
      if (e && e.code === 'aiKey') {
        off = true;
        closeSheet();
        F.render();
        const note = document.querySelector('#tab-parties [data-fin-br-off]');
        if (note) note.focus();
        return;
      }
      // (Could not be read, too many tries, busy: the server's own words; the photo stays to take again.)
      drawSheet();
      sheetErr(String((e && e.message) || e));
      const again = s.dlg.querySelector('[data-fin-br-do="retake"]');
      if (again) again.focus();
    } finally {
      if (s.busy === ctl) s.busy = null;
    }
  }
  /** The reading stopped by the person: nothing filled, the photo still in the sheet. */
  function stopReading() {
    const s = sheet;
    if (!s || !s.busy) return;
    s.busy.abort();
    s.busy = null;
    s.stopped = true;
    drawSheet('[data-ok]');
  }
  function openSheet(via, page) {
    closeSheet();
    const dlg = document.createElement('dialog');
    dlg.className = 'fin-dlg wide fin-br-sheet';
    dlg.setAttribute('aria-labelledby', 'fin-br-h');
    dlg.innerHTML = `<form class="na-form" novalidate>
        <h3 id="fin-br-h">${esc(t('fin.br.photo'))}</h3>
        <div class="fin-br-body" data-fin-br-body></div>
        <div class="fin-br-busy" data-fin-br-busy role="status" aria-live="polite"></div>
        <p class="na-note bad" data-err role="alert" hidden></p>
        <input type="file" hidden data-fin-br-file="retake" accept="${via === 'camera' ? 'image/*' : 'image/*,application/pdf'}"${via === 'camera' ? ' capture="environment"' : ''}>
        <input type="file" hidden data-fin-br-file="add" accept="image/*">
        <div class="acts"><button class="btn" type="button" data-close>${esc(t('me.cancel'))}</button><button class="btn btn-primary" type="submit" data-ok>${esc(t('fin.br.read'))}</button></div>
      </form>`;
    document.body.appendChild(dlg);
    sheet = { dlg, via, pages: [page], at: 0, busy: null, stopped: false };
    // (Escape and «إلغاء» while it reads stop the reading only; again, they close the sheet.)
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (sheet && sheet.busy) stopReading(); else closeSheet(); });
    dlg.addEventListener('submit', (e) => { e.preventDefault(); readNow(); });
    dlg.addEventListener('change', (e) => { if (e.target.matches('[data-fin-br-file]')) sheetFile(e.target); });
    dlg.addEventListener('click', (e) => {
      const s = sheet;
      if (!s) return;
      if (e.target.closest('[data-close]')) return s.busy ? stopReading() : closeSheet();
      if (s.busy) return;
      const at = e.target.closest('[data-fin-br-at]');
      if (at) { s.at = Number(at.dataset.finBrAt); return drawSheet(`[data-fin-br-at="${s.at}"]`); }
      const b = e.target.closest('[data-fin-br-do]');
      if (!b) return;
      const act = b.dataset.finBrDo;
      if (act === 'rotate') { s.pages[s.at].turns = (s.pages[s.at].turns + 1) % 4; return drawSheet('[data-fin-br-do="rotate"]'); }
      if (act === 'drop') {
        const [gone] = s.pages.splice(s.at, 1);
        if (gone.bmp && gone.bmp.close) gone.bmp.close();
        s.at = Math.min(s.at, s.pages.length - 1);
        return drawSheet('[data-fin-br-do="retake"]');
      }
      const input = dlg.querySelector(`[data-fin-br-file="${act}"]`);
      if (input) input.click();
    });
    drawSheet();
    dlg.showModal();
    dlg.querySelector('[data-ok]').focus();
  }
  /** A file chosen with one of the form's two buttons: into the sheet, or said why not. */
  async function picked(input) {
    const file = input.files && input.files[0];
    const via = input.dataset.finBrIn === 'camera' ? 'camera' : 'upload';
    input.value = '';
    if (!file || !F.bill()) return;
    const p = await pageOf(file);
    if (p.error) return F.toast(p.error, 'error');
    openSheet(via, p);
  }

  // ---------- A read answered: said, asked about, filled ----------
  async function gotRead(r, meta) {
    const d = F.bill();
    const draft = r.draft && typeof r.draft === 'object' ? r.draft : {};
    if (!d) return;
    // A return is recorded from the supplier's account, never as a bill: said, nothing filled.
    if (draft.isReturn) {
      await F.modal({ title: t('fin.br.ret.title'), note: t('fin.br.ret.note') });
      return;
    }
    // Entered before (the same number from this supplier, or this very photo): asked first.
    const dup = draft.duplicate;
    if (dup && dup.billId) {
      const where = dup.no ? t('fin.br.dup.no', { no: ltr(dup.no), name: dup.partyName || '', date: dayText(dup.date) }) : t('fin.br.dup.noNo', { name: dup.partyName || '', date: dayText(dup.date) });
      const go = await F.modal({
        title: t('fin.br.dup.title'), note: dup.by === 'photo' ? `${where} ${t('fin.br.dup.photo')}` : where,
        ok: t('fin.br.dup.open'), cancel: t('fin.br.dup.other'), cancelAs: 'other', submit: async () => 'open',
      });
      if (go === 'open') { await F.openBill(dup, (draft.supplier && draft.supplier.partyId) || ''); return; }
      if (go !== 'other') return;
    }
    if (F.bill() !== d) return;
    // (The suppliers and materials as they are now: one added meanwhile is on the form's lists.)
    await F.reload();
    if (F.bill() !== d) return;
    const fill = fillFrom(draft, { parties: F.parties(), materials: F.materials(), word: F.unitWord, lang: P().lang });
    applyFill(d, fill, { readId: String(r.readId || ''), photos: Array.isArray(r.photos) ? r.photos : [], via: meta.via, pdf: meta.pdf });
    F.headChanged(d);
    off = false;
    F.render();
    window.scrollTo(0, 0);
    const done = document.querySelector('#tab-parties [data-fin-br-done]');
    if (done) done.focus({ preventScroll: true });
  }
  async function addSupplier() {
    const d = F.bill();
    const seed = d && d.read && d.read.supplierNew;
    if (!seed) return;
    const id = await F.supplierNew(seed);
    if (!id || F.bill() !== d) return;
    d.read.supplierNew = null;
    delete d.read.marks.partyId;
    F.render();
    const sel = document.querySelector('#tab-parties [data-fin-bill] [data-b="partyId"]');
    if (sel) sel.focus();
  }

  // ---------- On the form ----------
  const whyHtml = (id, key) => `<small class="fin-br-why" data-fin-br-why id="${id}">${I('warn')}<span>${esc(t(`fin.br.why.${key}`))}</span></small>`;
  function setMark(el, level, whyId) {
    el.classList.add(level === 'check' ? 'fin-br-chk' : 'fin-br-ok');
    el.setAttribute('data-fin-br-mark', level);
    el.setAttribute('aria-describedby', level === 'check' ? whyId : 'fin-br-okd');
  }
  function clearMark(el) {
    el.classList.remove('fin-br-chk', 'fin-br-ok');
    el.removeAttribute('data-fin-br-mark');
    el.removeAttribute('aria-describedby');
  }
  function payText(pay) {
    if (!pay) return '';
    const what = pay.kind === 'cash' ? t('fin.br.pay.cash') : pay.kind === 'credit' ? t('fin.br.pay.credit') : pay.kind === 'days' ? P().plural('fin.f.terms', pay.days)
      : pay.kind === 'paid' ? t('fin.br.pay.paid', { amount: money(pay.amount) }) : t('fin.br.pay.part');
    return t('fin.br.pay.said', { what });
  }
  function topHtml(d) {
    const r = d.read;
    const inputs = `<input type="file" hidden data-fin-br-in="camera" accept="image/*" capture="environment"><input type="file" hidden data-fin-br-in="upload" accept="image/*,application/pdf">`;
    if (!r) {
      return `<div class="na-card fin-br" data-fin-br>
        <div class="fin-br-btns"><button type="button" class="btn btn-primary" data-fin-br-pick="camera">${I('camera')}<span>${esc(t('fin.br.camera'))}</span></button><button type="button" class="btn" data-fin-br-pick="upload">${I('upload')}<span>${esc(t('fin.br.upload'))}</span></button></div>
        <p class="muted small fin-br-hint">${esc(t('fin.br.hint'))}</p>
        ${off ? `<p class="na-note warn" data-fin-br-off tabindex="-1">${esc(t('fin.br.off'))}</p>` : ''}${inputs}</div>`;
    }
    const warn = (r.warn || []).map((k) => `<p class="na-note warn fin-br-warn" data-fin-br-warn="${esc(k)}">${I('warn')}<span>${esc(t(`fin.br.warn.${k}`))}</span></p>`).join('');
    const more = r.more ? `<p class="na-note warn fin-br-warn" data-fin-br-more>${I('warn')}<span>${esc(t('fin.br.more', { n: P().num(r.more.n), max: P().num(MAX_LINES), filled: P().num(r.more.filled) }))}</span></p>` : '';
    const sup = r.supplierNew;
    const newSup = sup ? `<p class="na-note fin-br-newsup" data-fin-br-newsup><span>${esc(sup.phone ? t('fin.br.newSupPhone', { name: sup.name, phone: ltr(sup.phone) }) : t('fin.br.newSup', { name: sup.name }))}</span> <button type="button" class="btn btn-sm" data-fin-br-supplier>${I('plus')}<span>${esc(t('fin.br.newSupBtn'))}</span></button></p>` : '';
    return `<div class="na-card fin-br filled" data-fin-br>
      <div class="fin-br-head">
        <p class="na-note ok fin-br-done" data-fin-br-done tabindex="-1">${esc(t('fin.br.done'))}</p>
        <button type="button" class="btn" data-fin-br-pick="${r.via === 'camera' ? 'camera' : 'upload'}" data-fin-br-again>${I(r.via === 'camera' ? 'camera' : 'upload')}<span>${esc(t('fin.br.retake'))}</span></button>
      </div>
      ${warn}${more}
      ${(r.photos || []).length ? `<div class="fin-br-photo">${picsHtml(r.photos)}<span class="muted small">${esc(t(r.pdf ? 'fin.br.pdfNote' : 'fin.br.thumb'))}</span></div>` : ''}
      ${newSup}
      <span class="fin-sr" id="fin-br-okd">${esc(t('fin.br.okMark'))}</span>${inputs}</div>`;
  }
  function wire(root) {
    if (wired.has(root)) return;
    wired.add(root);
    const caught = (fn) => Promise.resolve().then(fn).catch((err) => { if (err && err.status !== 401) F.toast(err.message || String(err), 'error'); });
    root.addEventListener('click', (e) => {
      if (photoClick(e)) return;
      const saved = e.target.closest('[data-fin-br-saved]');
      if (saved) { caught(() => openSaved(saved)); return; }
      const pick = e.target.closest('[data-fin-br-pick]');
      if (pick) {
        const input = root.querySelector(`[data-fin-br-in="${pick.dataset.finBrPick}"]`);
        if (input) input.click();
        return;
      }
      if (e.target.closest('[data-fin-br-supplier]')) caught(addSupplier);
    });
    root.addEventListener('change', (e) => { if (e.target.matches('[data-fin-br-in]')) caught(() => picked(e.target)); });
  }
  /** The tab was drawn: the reader's part of the bill form (its buttons or its banner, the marks, the reasons). */
  function drawn(root, d) {
    if (!F || !root) return;
    wire(root);
    const screen = root.querySelector('[data-fin-screen="bill"]');
    const form = screen && screen.querySelector('[data-fin-bill]');
    if (!d || !form) {
      // (The form left: the photo beside it goes too.)
      if (big && big.docked) closeBig(false);
      return;
    }
    form.insertAdjacentHTML('beforebegin', topHtml(d));
    form.querySelector('[data-fin-totals]').insertAdjacentHTML('afterend', '<p class="fin-br-total" data-fin-br-total role="status" hidden></p>');
    if (big && big.docked) screen.classList.add('fin-br-docked');
    const r = d.read;
    if (!r) return;
    // The supplier, the number, the day: tinted, an unsure one with its reason under it.
    for (const [k, m] of Object.entries(r.marks || {})) {
      const el = form.querySelector(`[data-b="${k}"]`);
      if (!el) continue;
      const id = `fin-br-w-${k}`;
      setMark(el, m.level, id);
      if (m.level === 'check') el.insertAdjacentHTML('afterend', whyHtml(id, m.why));
    }
    // The lines: each box read tinted; a line that needs a look says why under its item.
    form.querySelectorAll('tr[data-line]').forEach((tr) => {
      const i = Number(tr.dataset.line);
      const l = d.lines[i];
      if (!l || !l.read) return;
      const id = `fin-br-w-${i}`;
      for (const [k, level] of Object.entries(l.read.marks)) {
        const el = tr.querySelector(`[data-l="${k}"]`);
        if (el) setMark(el, level, id);
      }
      const cell = tr.querySelector('.fin-lc-text');
      if (!cell) return;
      if (lineDoubt(l)) cell.insertAdjacentHTML('beforeend', whyHtml(id, l.read.why || 'check'));
      if (l.read.info === 'added') cell.insertAdjacentHTML('beforeend', `<small class="fin-br-info" data-fin-br-info="added">${esc(t('fin.br.addedInfo'))}</small>`);
      if (l.read.info === 'discount') cell.insertAdjacentHTML('beforeend', `<small class="fin-br-info" data-fin-br-info="discount">${esc(t('fin.br.discounted', { printed: money(l.read.printed) }))}</small>`);
    });
    // How the bill says it was paid: said only, the person chooses.
    const said = payText(r.pay);
    const legend = form.querySelector('.fin-pay legend');
    if (said && legend) legend.insertAdjacentHTML('afterend', `<p class="fin-br-pay" data-fin-br-pay>${esc(said)}</p>`);
    loadPics(screen);
  }
  /** The totals changed: the lines' sum against the total printed on the bill, said when it changes. */
  function live(root, d, sum) {
    const p = root && root.querySelector('[data-fin-br-total]');
    if (!p) return;
    const st = d && d.read ? totalState(sum, d.read.total) : null;
    const text = !st ? '' : st.match ? t('fin.br.totalOk', { amount: money(st.read) }) : t('fin.br.totalBad', { sum: money(st.sum), total: money(st.read) });
    if (p.dataset.said === text) return;
    p.dataset.said = text;
    p.hidden = !text;
    p.className = `fin-br-total ${st && st.match ? 'ok' : 'bad'}`;
    p.setAttribute('data-fin-br-total', st ? (st.match ? 'ok' : 'bad') : '');
    p.innerHTML = !st ? '' : `${st.match ? '' : I('warn')}<span>${esc(text)}</span>`;
  }
  /** A box of the form typed in or chosen by the person: its mark goes (and a line's reason with its last one). */
  function edited(el, d) {
    if (!d || !d.read || !el || !el.dataset) return;
    if (el.dataset.l) {
      const i = Number(el.dataset.i);
      if (!dropMark(d, el.dataset.l, i)) return;
      clearMark(el);
      const tr = el.closest('tr');
      if (tr && !lineDoubt(d.lines[i])) tr.querySelectorAll('[data-fin-br-why]').forEach((x) => x.remove());
      return;
    }
    const k = el.dataset.b;
    if (!k || !dropMark(d, k)) return;
    clearMark(el);
    const why = el.parentElement && el.parentElement.querySelector('[data-fin-br-why]');
    if (why) why.remove();
    if (k === 'partyId') document.querySelectorAll('#tab-parties [data-fin-br-newsup]').forEach((x) => x.remove());
  }
  function reset() {
    closeSheet();
    closeBig(false);
    for (const b of blobs.values()) URL.revokeObjectURL(b.src);
    blobs.clear();
    off = false;
  }
  return {
    init(bridge) { F = bridge || null; },
    drawn, live, edited, reset, linkHtml, billPhotoHtml, loadPics, photoClick,
    helpers,
  };
})();
