/*
 * Admin → «المخزن» → «ملصقات QR» (picture wh-9, approved by Management on 3 Dec 2026, #202; W-54, W-55;
 * docs/warehouse/how-it-works.md §5 "QR labels").
 *
 *  - «ورقة ملصقات»: «اختار الأصناف» (the stock items, which of their sizes × colours, how many labels of each; or a
 *    camera scan / a code typed adds a line), the sheet as it prints (name, size × colour, code, the QR of the server's
 *    `qr` text), «ورق A4» (21 labels, 3 × 7, as an A4 sticker sheet) or «طابعة ملصقات» (one 50×30 mm sticker each), and
 *    «اطبع». Another part can open it for a note's labels: kit.open('qr', { noteId, noteNo }) (a receipt: one label for
 *    every piece that arrived).
 *  - «المسح من الموبايل»: how a scan works (the phone, with a real label read), and «جرّب المسح», the shared scan sheet.
 *
 * Registers into js/admin-warehouse.js (AdminWarehouse.register('qr', …)); its words: js/i18n-admin-warehouse-qr.js;
 * styles: css/admin-warehouse-qr.css. The QR: vendor/qrcode-generator-1.4.4.js (MIT, Kazuhiko Arase), global `qrcode`.
 * The server: GET /api/admin/warehouse/labels (src/wh-labels.js labelsFor), GET /api/admin/warehouse/scan.
 * The pure helpers at the top need no page (test/wh-ui-qr.test.js).
 */
window.AdminWarehouseQr = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  const PER_SHEET = 21; // (A4: 3 × 7, as the picture)
  const MAX_COPIES = 50; // (the server's most of each label)
  const MAX_LABELS = 500; // (the server's most at a time)
  const PREFIX = 'WH1:';
  /** What a label's QR holds for a stock item's line (as src/wh-labels.js qrText). */
  const qrText = (materialId, variantId) => `${PREFIX}${encodeURIComponent(materialId)}:${encodeURIComponent(variantId || '')}`;
  const digits = (v) => String(v == null ? '' : v).trim().replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  /** How many copies typed (any digits): a whole number 1 to 50 (more is cut to 50), or undefined. */
  function copiesOf(v) {
    const s = digits(v);
    if (!/^\d{1,6}$/.test(s)) return undefined;
    const n = Number(s);
    return n >= 1 ? Math.min(MAX_COPIES, n) : undefined;
  }
  /** The labels picked: { [materialId]: { [variantId]: copies } } → how many in all. */
  const countOf = (pick) => Object.values(pick || {}).reduce((s, lines) => s + Object.values(lines || {}).reduce((t, c) => t + (copiesOf(c) || 0), 0), 0);
  /**
   * The requests for the labels picked (the server takes one number of copies per request): one per stock item and
   * number of copies, naming its lines, or none when every line of the item is asked with the same number. `all(mid)`:
   * the item's lines.
   */
  function requestsFor(pick, { lang = 'ar', all = () => [] } = {}) {
    const out = [];
    const enc = encodeURIComponent;
    for (const [mid, lines] of Object.entries(pick || {})) {
      const by = new Map();
      for (const [vid, n] of Object.entries(lines || {})) {
        const c = copiesOf(n);
        if (!c) continue;
        if (!by.has(c)) by.set(c, []);
        by.get(c).push(vid);
      }
      const every = all(mid) || [];
      for (const [c, vids] of by) {
        const whole = by.size === 1 && every.length > 0 && every.every((v) => vids.includes(v));
        out.push(`/api/admin/warehouse/labels?materialId=${enc(mid)}${whole ? '' : vids.map((v) => `&variantId=${enc(v)}`).join('')}&copies=${c}&lang=${lang === 'en' ? 'en' : 'ar'}`);
      }
    }
    return out;
  }
  /** The labels in the order picked: the stock items as chosen, each item's lines as its product lists them. */
  function orderLabels(labels, items, linesOf = () => []) {
    const at = new Map(items.map((m, i) => [m, i]));
    const idx = new Map();
    const lineAt = (m, v) => {
      if (!idx.has(m)) idx.set(m, new Map((linesOf(m) || []).map((x, i) => [x, i])));
      const i = idx.get(m).get(v);
      return i === undefined ? 1e6 : i;
    };
    return labels.map((l, i) => ({ l, i })).sort((a, b) => (at.has(a.l.materialId) ? at.get(a.l.materialId) : 1e6) - (at.has(b.l.materialId) ? at.get(b.l.materialId) : 1e6)
      || lineAt(a.l.materialId, a.l.variantId) - lineAt(b.l.materialId, b.l.variantId) || a.i - b.i).map((x) => x.l);
  }
  /** The A4 pages: 21 labels each; `blank` left on the last page. A label printer: one sticker each. */
  function sheetsOf(n, paper = 'a4') {
    const count = Math.max(0, Math.floor(Number(n) || 0));
    if (paper === 'roll') return { pages: count, per: 1, blank: 0 };
    const pages = Math.ceil(count / PER_SHEET);
    return { pages, per: PER_SHEET, blank: pages ? pages * PER_SHEET - count : 0 };
  }
  /** Labels cut into pages. */
  const pagesOf = (labels, paper = 'a4') => {
    const per = paper === 'roll' ? 1 : PER_SHEET;
    const out = [];
    for (let i = 0; i < labels.length; i += per) out.push(labels.slice(i, i + per));
    return out;
  };
  /** Arabic and English as one searches (as src/wh-labels.js fold). */
  const fold = (s) => String(s || '').toLowerCase()
    .replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\s+/g, ' ').trim();
  const lib = () => (typeof window !== 'undefined' && window.qrcode) || (typeof qrcode !== 'undefined' ? qrcode : null); // eslint-disable-line no-undef
  /** A QR's dark modules for `text` (error correction M, the smallest version that holds it), or null. */
  function qrModules(text) {
    const Q = lib();
    if (!Q) return null;
    const q = Q(0, 'M');
    q.addData(String(text));
    q.make();
    const n = q.getModuleCount();
    const rows = [];
    for (let r = 0; r < n; r += 1) { let s = ''; for (let c = 0; c < n; c += 1) s += q.isDark(r, c) ? '1' : '0'; rows.push(s); }
    return rows;
  }
  /** The QR as an SVG (scalable: its size is the CSS's; a quiet zone of 2 modules, the label's white around it). */
  function qrSvg(text, cls = 'qr') {
    const Q = lib();
    if (!Q || !text) return '';
    const q = Q(0, 'M');
    q.addData(String(text));
    q.make();
    return q.createSvgTag({ cellSize: 1, margin: 2, scalable: true }).replace('<svg ', `<svg class="${cls}" aria-hidden="true" focusable="false" `);
  }
  /** The dark modules an SVG made by qrSvg draws, read back from its path (each `M x,y` a module): rows of 0/1. */
  function svgModules(svg, margin = 2) {
    const view = /viewBox="0 0 (\d+) \d+"/.exec(svg || '');
    if (!view) return null;
    const n = Number(view[1]) - margin * 2;
    const rows = Array.from({ length: n }, () => Array(n).fill('0'));
    for (const m of String(svg).matchAll(/M(\d+),(\d+)/g)) {
      const x = Number(m[1]) - margin;
      const y = Number(m[2]) - margin;
      if (x >= 0 && y >= 0 && x < n && y < n) rows[y][x] = '1';
    }
    return rows.map((r) => r.join(''));
  }

  const helpers = { PER_SHEET, MAX_COPIES, MAX_LABELS, qrText, copiesOf, countOf, requestsFor, orderLabels, sheetsOf, pagesOf, fold, qrModules, qrSvg, svgModules };
  if (typeof document === 'undefined' || !window.AdminWarehouse) return { helpers };

  // ==================== The page ====================
  let LAST = null; // (the labels last loaded: printing after the list was closed)
  let relang = false;
  const st = (kit) => {
    const s = kit.state('qr');
    if (!s.pick) s.pick = {};
    if (!s.paper) s.paper = 'a4';
    return s;
  };
  const langOf = (kit) => (kit.ar() ? 'ar' : 'en');
  const SEP = (kit) => (kit.ar() ? '، ' : ' · ');
  /** A stock item's lines a label can be printed for (src/wh-labels.js linesFor: not gone, not a «الورشة بتوفّره» line holding nothing). */
  function linesFor(kit, mid) {
    const m = kit.itemOf(mid);
    if (!m) return [];
    return (m.lines || []).filter((l) => !l.unsplit && !l.gone && !(l.mode === 'house' && l.shelf !== undefined && !(Number(l.shelf) > 1e-9)));
  }
  const pickable = (kit) => kit.items().filter((m) => !m.archived && linesFor(kit, m.id).length);
  /** The stock items as picked, minus any no longer there. */
  function cleanPick(kit, s) {
    for (const mid of Object.keys(s.pick)) {
      const ok = new Set(linesFor(kit, mid).map((l) => l.id));
      for (const vid of Object.keys(s.pick[mid] || {})) if (!ok.has(vid)) delete s.pick[mid][vid];
      if (!Object.keys(s.pick[mid] || {}).length) delete s.pick[mid];
    }
  }

  async function load(kit) {
    const s = st(kit);
    const lang = langOf(kit);
    const fail = (e) => { if (e && e.status === 401) throw e; return { lang, labels: [], error: (e && e.message) || String(e) }; };
    if (s.noteId) {
      try {
        const r = await kit.api(`/api/admin/warehouse/labels?noteId=${encodeURIComponent(s.noteId)}&lang=${lang}`);
        LAST = { lang, labels: (r.labels || []).slice(0, MAX_LABELS), note: true };
        return LAST;
      } catch (e) { return fail(e); }
    }
    cleanPick(kit, s);
    if (!Object.keys(s.pick).length) s.open = true;
    const all = (mid) => linesFor(kit, mid).map((l) => l.id);
    const urls = requestsFor(s.pick, { lang, all });
    if (!urls.length) { LAST = { lang, labels: [] }; return LAST; }
    try {
      const got = [];
      for (const u of urls) got.push(...(((await kit.api(u)) || {}).labels || []));
      LAST = { lang, labels: orderLabels(got, Object.keys(s.pick), all).slice(0, MAX_LABELS), asked: countOf(s.pick) };
      return LAST;
    } catch (e) { return fail(e); }
  }

  // ---------- Drawing ----------
  const labelName = (l) => [l.name, l.line].filter(Boolean).join(' ');
  /**
   * The third line of a label: where it sits when the server names it (`location`, W-68) (the picture's «رف A1»; a ready-made piece adds
   * «جاهز»), else its kind (blank, production supplies…). #230: a ready-made piece adds its design (the server's `design`), so
   * the pieces of one product are told apart.
   */
  const labelSub = (kit, l) => {
    const kind = l.kind ? kit.t(`wh.kind.${l.kind}`) : '';
    const design = l.design ? kit.t('wh.qr.design', { name: l.design }) : '';
    if (!l.location) return [kind, design].filter(Boolean).join(SEP(kit));
    const shelf = kit.t('wh.qr.shelf', { s: l.location });
    return l.kind === 'ready' ? [shelf, kind, design].filter(Boolean).join(SEP(kit)) : shelf;
  };
  function labHtml(kit, l, cls = 'lab') {
    return `<div class="${cls}" data-wh-qr-label data-qr="${kit.esc(l.qr)}">${qrSvg(l.qr)}<div><b>${kit.esc(labelName(l))}</b>${l.code ? `<code>${kit.esc(l.code)}</code>` : ''}<small>${kit.esc(labelSub(kit, l))}</small></div></div>`;
  }
  function caption(kit, n, paper) {
    const { t, num } = kit;
    const sh = sheetsOf(n, paper);
    if (paper === 'roll') return t('wh.qr.capRoll', { n: num(n) });
    if (sh.pages <= 1) return t('wh.qr.capA4', { n: num(n), per: num(PER_SHEET) });
    return t('wh.qr.capA4Many', { n: num(n), pages: num(sh.pages), blank: num(sh.blank) });
  }
  const SHOW = 42; // (on the screen: two sheets; the rest print)
  function sheetHtml(kit, data, s) {
    const { t, esc, num } = kit;
    const labels = (data && data.labels) || [];
    if (!labels.length) return `<div class="rule"><span aria-hidden="true">🏷️</span><span>${esc(t('wh.qr.none'))}</span></div>`;
    const shown = labels.slice(0, SHOW);
    return `<div class="sheet wh-qr-sheet${s.paper === 'roll' ? ' roll' : ''}">${shown.map((l) => labHtml(kit, l)).join('')}</div>
      ${labels.length > SHOW ? `<p class="wcap">${esc(t('wh.qr.more', { n: num(labels.length - SHOW) }))}</p>` : ''}
      <p class="wcap" data-wh-qr-cap>${esc(caption(kit, labels.length, s.paper))}</p>
      ${data.asked > MAX_LABELS ? `<div class="rule warn" style="margin:10px 0 0"><span aria-hidden="true">⚠️</span><span>${esc(t('wh.qr.tooMany', { max: num(MAX_LABELS) }))}</span></div>` : ''}`;
  }
  function chooserHtml(kit, s) {
    const { t, esc, num } = kit;
    const all = pickable(kit);
    const q = fold(s.find);
    const list = q.length ? all.filter((m) => fold(m.name).includes(q) || linesFor(kit, m.id).some((l) => l.code && fold(l.code).includes(q))) : all;
    const rows = list.map((m) => {
      const lines = linesFor(kit, m.id);
      const mine = s.pick[m.id] || {};
      const on = Object.keys(mine).length > 0;
      const c = on ? copiesOf(Object.values(mine)[0]) || 1 : 1;
      const n = Object.values(mine).reduce((x, v) => x + (copiesOf(v) || 0), 0);
      const exp = s.exp === m.id && lines.length > 1;
      const sub = [kit.kindTag(m.kind), lines.length > 1 ? esc(t('wh.qr.linesOf', { n: num(Object.keys(mine).length), m: num(lines.length) })) : '', on ? `<b class="wh-qr-n-lab">${esc(t('wh.qr.itemLabels', { n: num(n) }))}</b>` : ''].filter(Boolean).join(' ');
      const chips = exp ? `<div class="wh-qr-lines">${lines.map((l) => {
        const lo = mine[l.id] !== undefined;
        return `<button type="button" class="wchip${lo ? ' on' : ''}" aria-pressed="${lo}" data-wh-qr-line="${esc(m.id)}" data-v="${esc(l.id)}">${l.hex ? `<span class="sw" style="background:${esc(l.hex)}" aria-hidden="true"></span>` : ''}${esc(kit.linePart(l) || m.name)}${l.code ? ` <small><bdi class="l">${esc(l.code)}</bdi></small>` : ''}</button>`;
      }).join('')}</div>` : '';
      return `<div class="wrow wh-qr-it${on ? ' on' : ''}" data-wh-qr-row="${esc(m.id)}">
        <button type="button" class="wh-qr-tick${on ? ' on' : ''}" aria-pressed="${on}" aria-label="${esc(m.name)}" data-wh-qr-item="${esc(m.id)}">${on ? '✓' : ''}</button>
        <div><b>${esc(m.name)}</b><small>${sub}</small></div>
        <div class="wacts">${on ? `<label class="wh-qr-n"><span>${esc(t('wh.qr.copies'))}</span><input type="text" inputmode="numeric" autocomplete="off" maxlength="4" data-wh-qr-copies="${esc(m.id)}" value="${esc(num(c))}" aria-label="${esc(`${t('wh.qr.copies')}: ${m.name}`)}"></label>` : ''}${lines.length > 1 ? `<button type="button" class="btn btn-sm" aria-expanded="${exp}" data-wh-qr-exp="${esc(m.id)}">${esc(t('wh.qr.sizes', { n: num(lines.length) }))} ${exp ? '▴' : '▾'}</button>` : ''}</div>
      </div>${chips}`;
    }).join('');
    const total = countOf(s.pick);
    return `<div class="wh-qr-pick">
      <div class="wtool"><label class="wfind"><span aria-hidden="true">🔍</span><input type="search" autocomplete="off" dir="auto" data-wh-qr-find value="${esc(s.find || '')}" placeholder="${esc(t('wh.qr.find'))}" aria-label="${esc(t('wh.qr.find'))}"></label><button type="button" class="btn btn-sm scan" data-wh-qr-scan>📷 ${esc(t('wh.scan.btn'))}</button></div>
      ${!all.length ? kit.empty(t('wh.qr.noItems')) : rows ? `<div class="wrows">${rows}</div>` : kit.empty(t('wh.qr.noMatch'))}
      <p class="small wh-qr-msg" data-wh-qr-msg role="status"></p>
      <div class="wh-qr-foot"><b data-wh-qr-total>${esc(t('wh.qr.total', { n: num(total) }))}</b>
        <div class="wacts">${total ? `<button type="button" class="btn btn-sm" data-wh-qr-clear>${esc(t('wh.qr.clear'))}</button>` : ''}<button type="button" class="btn btn-sm btn-dark" data-wh-qr-done${total ? '' : ' disabled'}>${esc(t('wh.qr.done'))}</button></div></div>
      ${total > MAX_LABELS ? `<div class="rule warn" style="margin:10px 0 0"><span aria-hidden="true">⚠️</span><span>${esc(t('wh.qr.tooMany', { max: num(MAX_LABELS) }))}</span></div>` : ''}
    </div>`;
  }
  /** «المسح من الموبايل»: the phone reading a real label (the one tried, else the sheet's first), and the steps. */
  function scanHtml(kit, data, s) {
    const { t, esc } = kit;
    const first = ((data && data.labels) || [])[0];
    const ex = s.tried || (first ? { ...first, how: 'qr' } : null);
    const sep = SEP(kit);
    const name = ex ? [ex.name, ex.line].filter(Boolean).join(sep) : '';
    return `<div class="wcard wh-qr-scancard">
      <h2>${esc(t('wh.qr.phone'))}<small>${esc(t('wh.qr.phoneSub'))}</small></h2>
      <div class="wh-qr-phone">
        <div class="phone" role="img" aria-label="${esc(t('wh.qr.phoneAlt'))}">
          <div class="cam" aria-hidden="true"><div class="wbar"><span>✕</span><span>${esc(t('wh.scan.title'))}</span><span>🔦</span></div><div class="frame">${ex ? `<div class="lbl">${qrSvg(ex.qr || qrText(ex.materialId, ex.variantId), 'qr big')}</div>` : ''}</div></div>
          <div class="res" aria-hidden="true" data-wh-qr-res>
            ${ex ? `<span class="tg green">✓ ${esc(t(ex.how === 'qr' ? 'wh.qr.read' : 'wh.qr.picked'))}</span>
            <p style="margin:8px 0 2px"><b>${esc(name)}</b></p>
            <p class="muted small" style="margin:0 0 10px">${[ex.code ? kit.code(ex.code) : '', esc(ex.kind ? t(`wh.kind.${ex.kind}`) : ''), esc(ex.design ? t('wh.qr.design', { name: ex.design }) : '')].filter(Boolean).join(esc(sep))}</p>` : `<p class="muted small" style="margin:0 0 10px">${esc(t('wh.qr.noExample'))}</p>`}
            <span class="f">${esc(t('wh.qr.countOnShelf'))}</span>
            <span class="win big focus" style="margin-bottom:10px">|</span>
            <div class="wacts"><span class="btn" style="flex:1">${esc(t('wh.qr.scanNext'))}</span><span class="btn btn-primary" style="flex:1">${esc(t('wh.qr.ok'))}</span></div>
          </div>
        </div>
      </div>
      <ul class="wsteps" style="margin-top:14px">
        <li><i aria-hidden="true">📷</i><span>${esc(t('wh.qr.step1'))}</span></li>
        <li><i aria-hidden="true">🔤</i><span>${esc(t('wh.qr.step2'))}</span></li>
      </ul>
      <div class="wh-qr-try"><button type="button" class="btn btn-sm" data-wh-qr-try>📷 ${esc(t('wh.qr.try'))}</button><span class="muted small">${esc(t('wh.qr.tryNote'))}</span></div>
    </div>`;
  }
  function html(kit, data) {
    const { t, esc } = kit;
    const s = st(kit);
    const d = data || { labels: [] };
    const paper = s.paper === 'roll' ? 'roll' : 'a4';
    const chips = `<div class="wchips" role="group" aria-label="${esc(t('wh.qr.sheet'))}">${['a4', 'roll'].map((p) => `<button type="button" class="wchip${paper === p ? ' on' : ''}" aria-pressed="${paper === p}" data-wh-qr-paper="${p}">${esc(t(`wh.qr.${p}`))}</button>`).join('')}</div>`;
    const note = s.noteId ? `<div class="rule"><span aria-hidden="true">🧾</span><span>${esc(t('wh.qr.note', { no: s.noteNo || '' }))}</span><button type="button" class="btn btn-sm" data-wh-qr-other>${esc(t('wh.qr.otherItems'))}</button></div>` : '';
    const err = d.error ? `<div class="rule bad" role="alert"><span aria-hidden="true">⚠️</span><span>${esc(d.error)}</span></div>` : '';
    const open = s.open && !s.noteId;
    return `<div class="g2 wh-qr">
      <div class="wcard wh-qr-sheetcard">
        <div class="whead"><h2>${esc(t('wh.qr.sheet'))}<small>${esc(t('wh.qr.sheetSub'))}</small></h2><div class="wacts"><button type="button" class="btn btn-sm${open ? ' on' : ''}" aria-expanded="${Boolean(open)}" data-wh-qr-choose>${esc(t('wh.qr.choose'))}</button><button type="button" class="btn btn-sm btn-dark" data-wh-qr-print>🖨️ ${esc(t('wh.qr.print'))}</button></div></div>
        ${chips}${note}${err}
        ${open ? chooserHtml(kit, s) : sheetHtml(kit, d, s)}
      </div>
      ${scanHtml(kit, d, s)}
    </div>`;
  }
  function after(root, kit, data) {
    // (The words on a label are the screen's language: switched, the labels come again in it.)
    if (data && data.lang && data.lang !== langOf(kit) && !relang) { relang = true; kit.refresh(); } else relang = false;
  }

  // ---------- Printing ----------
  const PRINT_CSS = `@page{size:A4;margin:0}
html,body{margin:0!important;padding:0!important;background:#fff}
.whm.wh-printing{font-size:9pt}
.whm .qp-page{width:210mm;height:296mm;padding:15.1mm 7.2mm 0;display:grid;grid-template-columns:repeat(3,63.5mm);grid-auto-rows:38.1mm;column-gap:2.5mm;overflow:hidden;break-after:page;page-break-after:always}
.whm .qp-page:last-child{break-after:auto;page-break-after:auto}
.whm .qp-lab{display:grid;grid-template-columns:25mm minmax(0,1fr);gap:2.5mm;align-items:center;padding:2.5mm 3mm;overflow:hidden;color:#000}
.whm .qp-lab .qr{width:25mm;height:25mm;display:block}
.whm .qp-lab b{display:block;font-size:9.5pt;line-height:1.25;max-height:3.75em;overflow:hidden;overflow-wrap:anywhere}
.whm .qp-lab code{display:block;font:700 9pt ui-monospace,Menlo,Consolas,monospace;direction:ltr;unicode-bidi:isolate;margin-top:1mm}
.whm .qp-lab small{display:block;font-size:7.5pt;color:#4a5160}
.whm .qp-roll .qp-page{width:50mm;height:30mm;padding:0;display:block}
.whm .qp-roll .qp-lab{width:50mm;height:30mm;grid-template-columns:22mm minmax(0,1fr);gap:1.5mm;padding:1.5mm 2mm}
.whm .qp-roll .qp-lab .qr{width:22mm;height:22mm}
.whm .qp-roll .qp-lab b{font-size:8pt;max-height:3.75em}
.whm .qp-roll .qp-lab code{font-size:7.5pt}
.whm .qp-roll .qp-lab small{font-size:6.5pt}`;
  const ROLL_CSS = '@page{size:50mm 30mm;margin:0}';
  /** The print page: each A4 sheet (21 labels) or each sticker on a page of its own, every QR inside. */
  function printHtml(kit, labels, paper) {
    return `<div class="wh-qr-print qp-${paper === 'roll' ? 'roll' : 'a4'}">${pagesOf(labels, paper).map((p) => `<div class="qp-page">${p.map((l) => labHtml(kit, l, 'qp-lab')).join('')}</div>`).join('')}</div>`;
  }
  async function print(kit) {
    const s = st(kit);
    if (s.open && !s.noteId) {
      if (!countOf(s.pick)) return void kit.toast(kit.t('wh.qr.printEmpty'), 'error');
      s.open = false;
      await kit.refresh();
    }
    const labels = (LAST && LAST.labels) || [];
    if (!labels.length) return void kit.toast(kit.t('wh.qr.printEmpty'), 'error');
    kit.print(printHtml(kit, labels, s.paper), { title: kit.t('wh.qr.printTitle'), css: `${PRINT_CSS}${s.paper === 'roll' ? ROLL_CSS : ''}` });
  }

  // ---------- Events ----------
  /** Redraws without asking the server, keeping the place typed in (the search box). */
  function redraw(kit, focusSel = '') {
    const a = document.activeElement;
    const sel = focusSel || (a && a.matches && a.matches('[data-wh-qr-find]') ? '[data-wh-qr-find]' : '');
    kit.render();
    if (sel) {
      const el = document.querySelector(`#wh-root ${sel}`);
      if (el) { el.focus(); try { const n = el.value.length; el.setSelectionRange(n, n); } catch (e) { /* not text */ } }
    }
  }
  const linePick = (kit, s, mid, copies) => {
    s.pick[mid] = {};
    for (const l of linesFor(kit, mid)) s.pick[mid][l.id] = copies;
  };
  async function click(e, kit) {
    const s = st(kit);
    const el = (sel) => e.target.closest(sel);
    let x;
    if ((x = el('[data-wh-qr-paper]'))) { s.paper = x.dataset.whQrPaper === 'roll' ? 'roll' : 'a4'; kit.render(); return true; }
    if (el('[data-wh-qr-choose]')) {
      if (s.noteId) { s.noteId = null; s.noteNo = null; }
      s.open = !s.open;
      if (s.open) redraw(kit); else await kit.refresh();
      return true;
    }
    if (el('[data-wh-qr-other]')) { s.noteId = null; s.noteNo = null; s.open = true; await kit.refresh(); return true; }
    if (el('[data-wh-qr-print]')) { await print(kit); return true; }
    if (el('[data-wh-qr-done]')) { s.open = false; s.find = ''; await kit.refresh(); return true; }
    if (el('[data-wh-qr-clear]')) { s.pick = {}; s.exp = null; redraw(kit); return true; }
    if ((x = el('[data-wh-qr-item]'))) {
      const mid = x.dataset.whQrItem;
      if (s.pick[mid]) delete s.pick[mid];
      else linePick(kit, s, mid, 1);
      redraw(kit);
      return true;
    }
    if ((x = el('[data-wh-qr-exp]'))) { s.exp = s.exp === x.dataset.whQrExp ? null : x.dataset.whQrExp; redraw(kit); return true; }
    if ((x = el('[data-wh-qr-line]'))) {
      const mid = x.dataset.whQrLine;
      const vid = x.dataset.v;
      const mine = s.pick[mid] || (s.pick[mid] = {});
      const c = copiesOf(Object.values(mine)[0]) || 1;
      if (mine[vid] !== undefined) delete mine[vid]; else mine[vid] = c;
      if (!Object.keys(mine).length) delete s.pick[mid];
      redraw(kit);
      return true;
    }
    if (el('[data-wh-qr-scan]')) {
      const r = await kit.scan({ title: kit.t('wh.qr.choose') });
      if (!r) return true;
      if (!linesFor(kit, r.materialId).some((l) => l.id === (r.variantId || ''))) { kit.toast(kit.t('wh.qr.noLabel'), 'error'); return true; }
      const mine = s.pick[r.materialId] || (s.pick[r.materialId] = {});
      if (mine[r.variantId || ''] === undefined) mine[r.variantId || ''] = copiesOf(Object.values(mine)[0]) || 1;
      s.exp = r.materialId;
      s.find = '';
      s.open = true;
      kit.render();
      kit.toast(kit.t('wh.qr.added', { name: [r.name, r.line].filter(Boolean).join(' ') }));
      return true;
    }
    if (el('[data-wh-qr-try]')) {
      const r = await kit.scan();
      if (r) { s.tried = { ...r, qr: qrText(r.materialId, r.variantId) }; kit.render(); }
      return true;
    }
    return false;
  }
  function input(e, kit) {
    const s = st(kit);
    const t = e.target;
    if (t.matches('[data-wh-qr-find]')) { s.find = t.value; redraw(kit, '[data-wh-qr-find]'); return; }
    if (t.matches('[data-wh-qr-copies]')) {
      const mid = t.dataset.whQrCopies;
      const raw = copiesOf(t.value);
      const over = /^\d+$/.test(digits(t.value)) && Number(digits(t.value)) > MAX_COPIES;
      const msg = document.querySelector('#wh-root [data-wh-qr-msg]');
      t.classList.toggle('bad', !raw || over);
      if (msg) msg.textContent = over ? kit.t('wh.qr.maxCopies', { max: kit.num(MAX_COPIES) }) : !raw && t.value.trim() ? kit.t('wh.qr.badCopies') : '';
      if (!raw || !s.pick[mid]) return;
      for (const vid of Object.keys(s.pick[mid])) s.pick[mid][vid] = raw;
      // (The totals said again in place: the box keeps its focus.)
      const tot = document.querySelector('#wh-root [data-wh-qr-total]');
      if (tot) tot.textContent = kit.t('wh.qr.total', { n: kit.num(countOf(s.pick)) });
      const row = t.closest('[data-wh-qr-row]');
      const n = row && row.querySelector('.wh-qr-n-lab');
      if (n) n.textContent = kit.t('wh.qr.itemLabels', { n: kit.num(Object.values(s.pick[mid]).reduce((a, v) => a + (copiesOf(v) || 0), 0)) });
    }
  }
  /** A copies box left: what it holds, said again in its digits (left with nothing or a wrong number: back to it). */
  function settle(t, kit) {
    const mine = st(kit).pick[t.dataset.whQrCopies];
    if (!mine) return;
    t.value = kit.num(copiesOf(Object.values(mine)[0]) || 1);
    t.classList.remove('bad');
    const msg = document.querySelector('#wh-root [data-wh-qr-msg]');
    if (msg) msg.textContent = '';
  }
  function change(e, kit) {
    // (In place, not redrawn: the next box clicked is still there.)
    if (e.target.matches('[data-wh-qr-copies]')) settle(e.target, kit);
  }
  function keydown(e, kit) {
    if (e.key === 'Enter' && e.target.matches('[data-wh-qr-copies]')) { e.preventDefault(); settle(e.target, kit); }
  }

  window.AdminWarehouse.register('qr', {
    load, html, after, click, input, change, keydown,
    busy: (kit) => Boolean(kit.state('qr').open),
    reset() { LAST = null; relang = false; },
  });
  return { helpers };
})();
if (typeof module !== 'undefined') module.exports = window.AdminWarehouseQr;
