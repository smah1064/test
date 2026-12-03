/*
 * Admin → «المخزن» → «الأصناف» (picture wh-2, approved by Management on 3 Dec 2026, #202; docs/warehouse/mockup/pages.js
 * section 2 "items and one item"). Registers into js/admin-warehouse.js (AdminWarehouse.register('items', …)).
 *
 *  - The list: search by name or code (or scan a label), a chip per kind, «قرب يخلص», «بيتشترى مع الطلب» (and the
 *    archived items behind their own chip), each item with its kind, its supply mode and its lines' totals: available,
 *    on the shelf, reserved, at printers & workshops (no numbers without «يشوف الكميات», wh.qty).
 *  - One item (GET /api/admin/warehouse/items/:id; also opened from the home's rows, `state('items').itemId`): its name,
 *    kind, product and code, unit and warning level; the four numbers; the grid of colours × sizes (available big, shelf
 *    and reserved small; bought-per-order and workshop cells marked; tap a cell on a phone for its numbers and code);
 *    «طريقة التوفير» per size × colour, changed by Management or the «يحدد طريقة التوفير» tick (PUT …/modes); «حركاته»:
 *    its latest notes (a count blind for everyone but Management: the server leaves the numbers out).
 *  - A new item (POST /items) and its details changed (PUT /items/:id), for the «يضيف ويعدّل الأصناف» tick: every field
 *    the server takes (src/warehouse.js cleanItem, src/stock.js cleanMaterial), the server's own message when it refuses.
 *    The first count of a new item is made in «جرد».
 *
 * The pure helpers (no page) are at the top: test/wh-ui-items.test.js.
 */
(() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  const KINDS = ['blank', 'supply', 'packaging', 'ready'];
  const MODES = ['stock', 'perOrder', 'house'];
  const UNITS = ['piece', 'sheet', 'meter', 'sqm', 'kg', 'liter', 'roll', 'pack'];
  const CHIPS = ['all', 'blank', 'supply', 'packaging', 'ready', 'low', 'perOrder', 'archived'];
  const r3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;

  /** Text folded for a search: Arabic letters' forms, no marks, English digits, small letters. */
  function fold(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/\s+/g, ' ').trim();
  }
  const both = (v) => (v && typeof v === 'object' ? [v.en, v.ar] : [v]).filter((x) => x != null && x !== '');
  /** Does a stock item match what was typed: its name, its product's name, its code or a line's code, its note? */
  function matches(item, q) {
    const f = fold(q);
    if (!f) return true;
    const hay = [item.name, ...both(item.productName), item.productCode, item.code, item.location, item.note, ...(item.lines || []).map((l) => l.code)]
      .filter((x) => x != null && x !== '').map(fold);
    return f.split(' ').every((w) => hay.some((h) => h.includes(w)));
  }
  /** Is an item in a chip? Archived items only in their own. */
  function inChip(item, chip) {
    if (chip === 'archived') return Boolean(item.archived);
    if (item.archived) return false;
    if (!chip || chip === 'all') return true;
    if (KINDS.includes(chip)) return item.kind === chip;
    if (chip === 'low') return Boolean(item.low);
    if (chip === 'perOrder') return (item.lines || []).some((l) => l.mode === 'perOrder');
    return true;
  }
  const chipCounts = (items) => Object.fromEntries(CHIPS.map((c) => [c, (items || []).filter((i) => inChip(i, c)).length]));
  /** The list as shown: the chip and the search, the picture's order of kinds (each kind in the order added). */
  const listOf = (items, { chip = 'all', q = '' } = {}) => (items || []).filter((i) => inChip(i, chip) && matches(i, q))
    .map((i, n) => [i, n]).sort((a, b) => (KINDS.indexOf(a[0].kind) - KINDS.indexOf(b[0].kind)) || a[1] - b[1]).map((x) => x[0]);

  /** A line on the product's grid now (not the stock from before the first count, not a size × colour gone). */
  const live = (l) => Boolean(l) && !l.unsplit && !l.gone;
  /**
   * An item's numbers as the list and its page show them: on the shelf, reserved and available over the lines we stock
   * (a line bought per order is never on the shelf: what paid orders need of it is «to buy»), at printers & workshops
   * and on the way over every line. `qty`: false when the server left the quantities out (no wh.qty).
   */
  function totals(item) {
    const lines = (item && item.lines) || [];
    const st = lines.filter((l) => l.mode === 'stock' || l.unsplit);
    const sum = (list, k) => r3(list.reduce((n, l) => n + (Number(l[k]) || 0), 0));
    const need = r3(lines.filter((l) => l.mode === 'perOrder' && !l.unsplit).reduce((n, l) => n + Math.max(0, (Number(l.reserved) || 0) - Math.max(0, Number(l.shelf) || 0)), 0));
    return {
      shelf: sum(st, 'shelf'), reserved: sum(st, 'reserved'), available: sum(st, 'available'),
      atWorkshops: sum(lines, 'atWorkshops'), onTheWay: sum(lines, 'onTheWay'), need,
      lowLines: lines.filter((l) => l.low).length, stocked: st.length > 0,
      qty: lines.some((l) => typeof l.shelf === 'number'),
    };
  }
  /** Every live line has this mode. */
  const allIn = (item, mode) => { const ls = ((item && item.lines) || []).filter(live); return ls.length > 0 && ls.every((l) => l.mode === mode); };

  /** An item's lines as the picture's grid: colours (rows) × sizes (columns), in the product's order. */
  function gridOf(lines) {
    const ls = (lines || []).filter(live);
    const colors = [];
    const sizes = [];
    for (const l of ls) {
      if (!colors.some((c) => c.id === l.colorId)) colors.push({ id: l.colorId || '', name: l.color || null, hex: l.hex || '' });
      if (!sizes.some((z) => z.id === l.sizeId)) sizes.push({ id: l.sizeId || '', name: l.size || null });
    }
    const at = new Map(ls.map((l) => [`${l.colorId || ''}\u0001${l.sizeId || ''}`, l]));
    return { colors, sizes, cell: (c, z) => at.get(`${c}\u0001${z}`) || null };
  }
  /**
   * Which of an item's lines `sel` (their ids) covers, in groups a person reads: every line; whole colours (every size);
   * whole sizes (every colour); a block of colours × sizes (`range`: sizes next to each other, 3 or more); the rest.
   */
  function groupLines(sel, lines) {
    const all = (lines || []).filter(live);
    const ids = new Set(sel || []);
    const mine = all.filter((l) => ids.has(l.id));
    const out = { all: false, colors: [], sizes: [], run: false, block: null, rest: [] };
    if (!mine.length) return out;
    if (mine.length === all.length) return { ...out, all: true };
    const g = gridOf(all);
    const C = g.colors.map((c) => c.id);
    const Z = g.sizes.map((z) => z.id);
    const full = (pred) => { const xs = all.filter(pred); return xs.length > 0 && xs.every((l) => ids.has(l.id)); };
    if (C.length > 1 && Z.length > 1) {
      out.colors = C.filter((c) => full((l) => l.colorId === c));
      out.sizes = Z.filter((z) => full((l) => l.sizeId === z));
      // (Three sizes or more next to each other: said as a range, «من S لـ 2XL كل الألوان».)
      const at = out.sizes.map((z) => Z.indexOf(z));
      out.run = at.length >= 3 && at.every((x, i) => i === 0 || x === at[i - 1] + 1);
    }
    let left = mine.filter((l) => !out.colors.includes(l.colorId) && !out.sizes.includes(l.sizeId));
    if (left.length > 1) {
      const lc = C.filter((c) => left.some((l) => l.colorId === c));
      const lz = Z.filter((z) => left.some((l) => l.sizeId === z));
      if (left.length === lc.length * lz.length) {
        const at = lz.map((z) => Z.indexOf(z));
        out.block = { colors: lc, sizes: lz, range: lz.length >= 3 && at.every((x, i) => i === 0 || x === at[i - 1] + 1) };
        left = [];
      }
    }
    out.rest = left.map((l) => l.id);
    return out;
  }
  /** Those groups in words (`w`: { t, tr, list, sep }): «أبيض وأسود وكحلي، من S لـ 2XL؛ 3XL كل الألوان». */
  function sayGroups(gr, lines, w) {
    if (gr.all) return w.t('wh.items.allLines');
    const g = gridOf(lines);
    const cName = (id) => w.tr((g.colors.find((c) => c.id === id) || {}).name) || '';
    const zName = (id) => w.tr((g.sizes.find((z) => z.id === id) || {}).name) || '';
    const parts = [];
    if (gr.colors.length) parts.push(w.t('wh.items.colorAllSizes', { colors: w.list(gr.colors.map(cName)) }));
    if (gr.sizes.length) {
      const zs = gr.sizes.map(zName);
      parts.push(w.t('wh.items.sizeAllColors', { sizes: gr.run ? w.t('wh.items.sizeRange', { from: zs[0], to: zs[zs.length - 1] }) : w.list(zs) }));
    }
    if (gr.block) {
      const b = gr.block;
      const cs = b.colors.map(cName).filter(Boolean);
      const zs = b.sizes.map(zName).filter(Boolean);
      const sizes = !zs.length ? '' : b.range ? w.t('wh.items.sizeRange', { from: zs[0], to: zs[zs.length - 1] }) : w.list(zs);
      parts.push(cs.length && sizes ? w.t('wh.items.colorsSizes', { colors: w.list(cs), sizes }) : cs.length ? w.list(cs) : sizes);
    }
    if (gr.rest.length) {
      const byId = new Map((lines || []).map((l) => [l.id, l]));
      const said = gr.rest.map((id) => { const l = byId.get(id) || {}; return [w.tr(l.color), w.tr(l.size)].filter(Boolean).join(' '); }).filter(Boolean);
      parts.push(said.length > 4 ? `${w.list(said.slice(0, 4))} ${w.t('wh.andMore', { n: w.num ? w.num(said.length - 4) : said.length - 4 })}` : w.list(said));
    }
    return parts.join(w.sep);
  }
  /** The plural form of a count's words: 1, 2, 3–10, 11 or more (Arabic counts its nouns so). */
  const countForm = (n) => (n === 1 ? '1' : n === 2 ? '2' : n <= 10 ? 'few' : 'many');

  /** A note's pieces of this item, in or out: { sign, qty (null: not shown), cls }. A count's difference only when the server sent it (Management). */
  const IN_TYPES = ['receipt', 'return', 'back'];
  const QTY_FIELDS = ['qty', 'good', 'spoiled', 'missing', 'unused'];
  function noteMove(n, itemId) {
    const ls = ((n && n.lines) || []).filter((l) => l.materialId === itemId);
    if (n.type === 'count') {
      const has = ls.some((l) => typeof l.diff === 'number');
      const d = r3(ls.reduce((x, l) => x + (Number(l.diff) || 0), 0));
      return { sign: !has || Math.abs(d) < 1e-9 ? '±' : d > 0 ? '+' : '−', qty: has ? Math.abs(d) : null, cls: '' };
    }
    const has = ls.some((l) => QTY_FIELDS.some((k) => typeof l[k] === 'number'));
    const q = r3(ls.reduce((x, l) => x + QTY_FIELDS.reduce((y, k) => y + (Number(l[k]) || 0), 0), 0));
    const sign = IN_TYPES.includes(n.type) ? '+' : '−';
    return { sign, qty: has ? q : null, cls: n.type === 'handover' || n.type === 'back' ? 'blue' : sign === '+' ? 'green' : 'red' };
  }

  /**
   * The request for a stock item from the form's values (src/warehouse.js cleanItem): { body } or { error } (a word key).
   * `cur`: the item as it is (a change); `can`: { mode, prices, qty } (the person's ticks); `lines`: the item's lines
   * (its own warning level per size × colour, sent with each line's own mode so nothing else changes).
   */
  const CODE_RE = /^[A-Z0-9][A-Z0-9._-]{0,23}$/; // (as src/warehouse.js cleanItem)
  function itemBody(v, { cur = null, can = {}, lines = [], qtyOf } = {}) {
    const name = String(v.name || '').replace(/\s+/g, ' ').trim();
    if (!name) return { error: 'wh.items.err.name' };
    if (!KINDS.includes(v.kind)) return { error: 'wh.items.err.kind' };
    if (!UNITS.includes(v.unit)) return { error: 'wh.items.err.unit' };
    const body = { name, kind: v.kind, unit: v.unit };
    if (can.qty) {
      const raw = String(v.lowAt == null ? '' : v.lowAt).trim();
      if (raw === '') body.lowAt = null;
      else {
        const q = qtyOf(raw);
        if (q === undefined) return { error: 'wh.items.err.qty' };
        body.lowAt = q;
      }
    }
    const linked = v.kind === 'blank' || v.kind === 'ready';
    body.productId = linked ? String(v.productId || '') : '';
    if (v.kind === 'ready') body.designId = String(v.designId || '').trim();
    if (can.mode) {
      if (!MODES.includes(v.mode)) return { error: 'wh.items.err.mode' };
      body.mode = v.mode;
    }
    // (The item's own code and where it sits (W-68): sent as typed, '' clears them; not on the form: kept.)
    if (v.code !== undefined) {
      const code = String(v.code || '').trim().toUpperCase();
      if (code && !CODE_RE.test(code)) return { error: 'wh.items.err.code' };
      body.code = code;
    }
    if (v.location !== undefined) body.location = String(v.location || '').replace(/\s+/g, ' ').trim().slice(0, 24);
    body.note = String(v.note || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    body.gift = Boolean(v.gift);
    body.archived = Boolean(cur && v.archived);
    if (can.prices) {
      const list = [];
      for (const s of v.suppliers || []) {
        const partyId = String((s && s.partyId) || '');
        const raw = String((s && s.price) == null ? '' : s.price).trim();
        if (!partyId && raw === '') continue;
        const price = qtyOf(raw, { max: 1e7 });
        if (!partyId || price === undefined || list.some((x) => x.partyId === partyId)) return { error: 'wh.items.err.price' };
        list.push({ partyId, price });
      }
      body.suppliers = list;
    }
    // (Each size × colour's own warning level: only for the product the item is linked to now.)
    if (cur && v.lineLow && typeof v.lineLow === 'object' && can.qty && body.productId && body.productId === (cur.productId || '')) {
      const variants = [];
      for (const l of (lines || []).filter(live)) {
        const raw = String(v.lineLow[l.id] == null ? '' : v.lineLow[l.id]).trim();
        let lowAt = null;
        if (raw !== '') {
          lowAt = qtyOf(raw);
          if (lowAt === undefined) return { error: 'wh.items.err.qty' };
        }
        variants.push({ id: l.id, ...(l.ownMode ? { mode: l.mode } : {}), ...(lowAt != null ? { lowAt } : {}) });
      }
      body.variants = variants;
    }
    return { body };
  }
  /** The supply modes as edited ({ mode, own: { lineId: mode } }) → PUT …/modes: each size × colour that differs. */
  function modesBody(ed, lines) {
    const ids = new Set((lines || []).filter(live).map((l) => l.id));
    const variants = Object.entries((ed && ed.own) || {}).filter(([id, m]) => ids.has(id) && MODES.includes(m) && m !== ed.mode).map(([id, mode]) => ({ id, mode }));
    return ids.size > 1 || variants.length ? { mode: ed.mode, variants } : { mode: ed.mode };
  }
  /** A cell painted with a mode: the item's mode → follows it; another → its own. */
  function paint(ed, id, mode) {
    if (mode === ed.mode) delete ed.own[id];
    else ed.own[id] = mode;
    return ed;
  }
  /** The item's mode changed: lines that had that mode of their own now follow it. */
  function setItemMode(ed, mode) {
    ed.mode = mode;
    for (const [id, m] of Object.entries(ed.own)) if (m === mode) delete ed.own[id];
    return ed;
  }
  /** An icon for a row, from its kind, product and name. */
  function emoji(m) {
    const s = `${(m && m.productId) || ''} ${(m && m.name) || ''}`.toLowerCase();
    if (!m) return '📦';
    if (m.kind === 'ready') return '🎁';
    if (m.kind === 'blank') {
      if (/mug|cup|bottle|tumbler|مج|كوب|زمزمي/.test(s)) return '☕';
      if (/hood|sweat|jacket|هودي|سويت|جاكيت/.test(s)) return '🧥';
      if (/\bcap\b|hat|كاب|قبع/.test(s)) return '🧢';
      if (/tote|bag|شنط|كيس/.test(s)) return '🛍️';
      return '👕';
    }
    if (m.kind === 'supply') return m.unit === 'liter' ? '🧴' : '🎞️';
    return /bag|كيس|شنط/.test(s) ? '🛍️' : '📦';
  }

  // ---------- #230: one blank per product (Management, 3 Dec 2026) ----------
  /** A blank linked to a product, not archived: the one its product's orders hold. */
  const liveBlank = (m) => Boolean(m && m.kind === 'blank' && m.productId && !m.archived);
  /**
   * #230: the blank (not archived) already linked to the product the form links to, or null, as the server's blankTaken
   * (src/warehouse.js): a blank already linked to that product keeps saving as it is; ready-made pieces may share it.
   */
  function blankTakenIn(items, v, cur = null) {
    if (!v || v.kind !== 'blank' || !v.productId || v.archived) return null;
    if (liveBlank(cur) && cur.productId === v.productId) return null;
    return (items || []).find((m) => m.id !== (cur && cur.id) && liveBlank(m) && m.productId === v.productId) || null;
  }
  /** #230: the other blanks (not archived) linked to the same product as `m` (linked before the rule); [] for none. */
  const clashOf = (items, m) => (liveBlank(m) ? (items || []).filter((x) => x.id !== m.id && liveBlank(x) && x.productId === m.productId) : []);

  const helpers = { KINDS, MODES, UNITS, CHIPS, fold, matches, inChip, chipCounts, listOf, live, totals, allIn, gridOf, groupLines, sayGroups, countForm, noteMove, itemBody, modesBody, paint, setItemMode, emoji, blankTakenIn, clashOf };
  window.AdminWarehouseItems = { helpers };
  if (!window.AdminWarehouse || !window.AdminWarehouse.register) return;

  // ==================== The page ====================
  const S = (kit) => kit.state('items');
  let designs = null; // the library's designs (GET /api/library), for a ready-made item's design
  let designsAsked = false;
  let saving = false;
  const sep = (kit) => (kit.ar() ? '، ' : ' · ');
  const list = (kit, arr) => {
    const xs = (arr || []).filter(Boolean);
    try { return new Intl.ListFormat(kit.ar() ? 'ar-EG' : 'en', { type: 'conjunction' }).format(xs); } catch (e) { return xs.join(sep(kit)); }
  };
  const words = (kit) => ({ t: kit.t, tr: kit.tr, num: kit.num, list: (a) => list(kit, a), sep: kit.ar() ? '؛ ' : ' · ' });
  const countWord = (kit, what, n) => kit.t(`wh.items.${what}.${countForm(n)}`, { n: kit.num(n) });
  /** A quantity in its unit: «٣ رول», «٤ لتر»; pieces as the number alone. */
  const amount = (kit, unit, n) => (!unit || unit === 'piece' ? kit.num(n) : kit.t(`wh.items.u.${unit}`, { n: kit.num(n) }));
  const linePart = (kit, l) => (l ? [kit.tr(l.color), kit.tr(l.size)].filter(Boolean).join(' ') : '');
  const loading = (kit) => `<p class="muted">${kit.esc(kit.t('wh.loading'))}</p>`;
  const backBtn = (kit) => `<div class="wh-it-top"><button type="button" class="btn btn-sm wh-it-back" data-wh-items-back>${kit.ar() ? '→' : '←'} ${kit.esc(kit.t('wh.items.back'))}</button></div>`;
  const can = (kit) => ({ items: kit.has('wh.items'), mode: kit.has('wh.mode'), prices: kit.seesPrices(), qty: kit.seesQty(), labels: kit.has('wh.labels') });
  /** A name kept in its own direction (an Arabic name in English words, or the other way round, reads right). */
  const iso = (s) => `\u2068${s}\u2069`;
  /** A name in quotes, as the page's language writes them. */
  const quoted = (kit, s) => (kit.ar() ? `«${iso(s)}»` : `“${iso(s)}”`);
  /** A product's name, from the item (its row) or the shop's list. */
  const productOf = (kit, id, m = null) => {
    if (m && m.productName) return kit.tr(m.productName);
    const p = ((kit.home() || {}).products || []).find((x) => x.id === id);
    return p ? kit.tr(p.name) : id || '';
  };
  /** #230: «المنتج «تيشيرت كلاسيك» مربوط بالفعل بصنف «…»» and what to do. */
  const takenSaid = (kit, productId, other) => kit.t('wh.items.blankTaken', { product: productOf(kit, productId), name: iso(other.name) });
  /** #230 / #214: buttons under a warning: open an item, or the recipes («الخامات والمخزون»). */
  const goBtns = (kit, html) => (html ? `<span class="wacts wh-it-go">${html}</span>` : '');
  const openBtn = (kit, x) => `<button type="button" class="btn btn-sm" data-wh-item="${kit.esc(x.id)}">${kit.esc(kit.t('wh.items.openNamed', { name: x.name }))}</button>`;
  /** #214: the blank's product's recipe takes another blank: their names, as one. */
  const fromNames = (kit, use) => iso((use.from || []).map((x) => x.name).join(kit.ar() ? '، ' : ', '));

  // ---------- The list ----------
  function rowHtml(kit, m) {
    const { esc, t } = kit;
    const tt = totals(m);
    const ls = (m.lines || []).filter(live);
    const tags = [kit.kindTag(m.kind)];
    if (m.kind === 'blank' || m.mode !== 'stock') tags.push(kit.modeTag(m.mode));
    if (!m.byVariant && m.low && kit.seesQty()) tags.push(kit.tag(t('wh.items.lowTag'), 'amber'));
    if (m.archived) tags.push(kit.tag(t('wh.items.archivedTag'), 'dark'));
    else if (!m.opened) tags.push(kit.tag(t('wh.items.notCounted')));
    const parts = [];
    const whole = MODES.find((x) => x !== 'stock' && allIn(m, x));
    if (whole === 'perOrder') parts.push(esc(t('wh.items.perOrderSub')));
    else if (whole === 'house') parts.push(esc(t('wh.items.houseSub')));
    else if (m.byVariant) {
      const g = gridOf(m.lines);
      if (ls.length === 1) parts.push(esc(t('wh.items.oneLine')), kit.code(ls[0].code));
      else {
        parts.push(esc(`${countWord(kit, 'colors', g.colors.length)} × ${countWord(kit, 'sizes', g.sizes.length)}`));
        if (m.productCode) parts.push(`${esc(t('wh.items.codeW'))} ${kit.code(String(m.productCode))}`);
        for (const mode of ['perOrder', 'house']) {
          const sel = ls.filter((l) => l.mode === mode).map((l) => l.id);
          if (sel.length) parts.push(esc(t(`wh.items.lines.${mode}`, { lines: sayGroups(groupLines(sel, ls), ls, words(kit)) })));
        }
        if (kit.seesQty() && tt.lowLines) parts.push(esc(t('wh.items.lowN', { n: kit.num(tt.lowLines) })));
      }
    }
    if (m.code) parts.push(`${esc(t('wh.items.codeW'))} ${kit.code(m.code)}`);
    // #230: a second blank on its product (linked before the rule); #214: its product's orders take from another blank,
    // or don't hold it yet (said first, so it isn't missed).
    const others = clashOf(kit.items(), m);
    if (others.length) {
      tags.push(kit.tag(t('wh.items.clashTag'), 'red'));
      parts.unshift(esc(t('wh.items.clashShort', { product: productOf(kit, m.productId, m), names: list(kit, others.map((x) => quoted(kit, x.name))) })));
    }
    const use = m.recipeUse;
    if (use && use.state === 'other') parts.unshift(esc(t('wh.items.recipeOtherShort', { from: fromNames(kit, use) })));
    else if (use && use.state === 'add') parts.unshift(esc(t('wh.items.recipeAddShort')));
    if (m.location) parts.push(esc(t('wh.items.loc', { loc: m.location })));
    if (m.note) parts.push(esc(m.note));
    else if (m.kind === 'ready' && !whole) parts.push(esc(t('wh.items.readySub')));
    let side = '';
    if (kit.seesQty() && tt.qty) {
      if (!tt.stocked && whole === 'house') side = '<div class="q"><b>—</b></div>';
      else if (!tt.stocked) side = `<div class="q"><b>${esc(kit.num(tt.need))}</b><small>${esc(t('wh.items.toBuy'))}</small></div>`;
      else {
        const color = tt.available < 0 ? ' style="color:#b42318"' : !m.byVariant && m.low ? ' style="color:#8a5a00"' : '';
        let small = '';
        if (m.byVariant || m.kind === 'blank' || m.kind === 'ready') {
          const q = [t('wh.items.qShelf', { n: kit.num(tt.shelf) }), t('wh.items.qRes', { n: kit.num(tt.reserved) })];
          if (tt.atWorkshops) q.push(t('wh.items.qAt', { n: kit.num(tt.atWorkshops) }));
          if (tt.onTheWay) q.push(t('wh.items.qWay', { n: kit.num(tt.onTheWay) }));
          small = `<small>${esc(kit.ar() ? `${t('wh.available')}: ${q.join('، ')}` : [t('wh.available'), ...q].join(' · '))}</small>`;
        }
        side = `<div class="q"><b${color}>${esc(amount(kit, m.unit, tt.available))}</b>${small}</div>`;
      }
    }
    return `<div class="wrow wh-it-row" data-wh-item="${esc(m.id)}" role="button" tabindex="0"><span class="wh-it-emo" aria-hidden="true">${emoji(m)}</span><div><b><span class="wh-it-name">${esc(m.name)}</span> ${tags.join(' ')}</b>${parts.length ? `<small>${parts.join(esc(sep(kit)))}</small>` : ''}</div>${side}</div>`;
  }
  function rowsHtml(kit) {
    const st = S(kit);
    const all = kit.items();
    const shown = listOf(all, { chip: st.chip || 'all', q: st.q || '' });
    if (shown.length) return `<div class="wrows" style="border:0">${shown.map((m) => rowHtml(kit, m)).join('')}</div>`;
    const msg = !all.length ? (kit.has('wh.items') ? 'wh.items.noneAdd' : 'wh.items.none') : st.q ? 'wh.items.noneFound' : 'wh.items.noneChip';
    return `<div class="wh-it-empty">${kit.empty(kit.t(msg))}</div>`;
  }
  function listHtml(kit) {
    const { esc, t } = kit;
    const st = S(kit);
    const all = kit.items();
    const counts = chipCounts(all);
    const chips = CHIPS.filter((c) => (c !== 'archived' || counts.archived) && (c !== 'low' || kit.seesQty()));
    const on = st.chip && chips.includes(st.chip) ? st.chip : 'all';
    return `<div class="wtool">
        <label class="wfind"><span aria-hidden="true">🔍</span><input type="search" class="wh-it-q" data-wh-items-q autocomplete="off" dir="auto" value="${esc(st.q || '')}" placeholder="${esc(t('wh.items.find'))}" aria-label="${esc(t('wh.items.find'))}"></label>
        <button type="button" class="btn" data-wh-items-scan>📷 ${esc(t('wh.scan.btn'))}</button>
        ${kit.has('wh.items') ? `<button type="button" class="btn btn-primary" data-wh-items-new>+ ${esc(t('wh.items.new'))}</button>` : ''}
      </div>
      <div class="wchips" role="group" aria-label="${esc(t('wh.tab.items'))}">${chips.map((c) => `<button type="button" class="wchip${c === on ? ' on' : ''}" data-wh-chip="${c}" aria-pressed="${c === on}">${esc(t(`wh.items.chip.${c}`))} <small>${esc(kit.num(counts[c]))}</small></button>`).join('')}</div>
      <div class="wcard wh-it-list" style="padding:0" data-wh-items-list>${rowsHtml(kit)}</div>`;
  }

  // ---------- One item ----------
  function headLine(kit, m) {
    const { esc, t } = kit;
    const parts = [];
    parts.push(esc(m.productId ? t('wh.items.linked', { name: kit.tr(m.productName) || m.productId }) : t('wh.items.notLinked')));
    if (m.code) parts.push(`${esc(t('wh.items.codeW'))} ${kit.code(m.code)}`);
    if (m.productCode) parts.push(`${esc(t('wh.items.codeW'))} ${kit.code(String(m.productCode))}`);
    else if (!m.code && !m.byVariant && m.lines && m.lines[0] && m.lines[0].code) parts.push(`${esc(t('wh.items.codeW'))} ${kit.code(m.lines[0].code)}`);
    if (m.location) parts.push(esc(t('wh.items.loc', { loc: m.location })));
    parts.push(esc(t('wh.items.unitIs', { unit: kit.ar() ? kit.unit(m.unit) : kit.unit(m.unit).toLowerCase() })));
    if (kit.seesQty() && m.lowAt != null) parts.push(esc(t('wh.items.warnAt', { n: kit.num(m.lowAt) })));
    return parts.join(esc(sep(kit)));
  }
  function gridHtml(kit, m, { edit = null, cell = '' } = {}) {
    const { esc, t } = kit;
    const g = gridOf(m.lines);
    const phone = kit.phone();
    const qty = kit.seesQty() && totals(m).qty;
    const head = `<tr><th class="c"></th>${g.sizes.map((z) => `<th>${edit && g.colors.length > 1 ? `<button type="button" class="wh-vg-h" data-wh-mode-col="${esc(z.id)}">${esc(kit.tr(z.name))}</button>` : esc(kit.tr(z.name))}</th>`).join('')}</tr>`;
    const rows = g.colors.map((c) => {
      const cname = kit.tr(c.name);
      const label = `${c.hex ? `<span class="sw" style="background:${esc(c.hex)}" aria-hidden="true"></span>` : ''}${phone && c.hex ? `<span class="wh-sr">${esc(cname)}</span>` : esc(cname)}`;
      const th = edit && g.sizes.length > 1 ? `<th class="c"><button type="button" class="wh-vg-h" data-wh-mode-row="${esc(c.id)}">${label}</button></th>` : `<th class="c">${label}</th>`;
      return `<tr>${th}${g.sizes.map((z) => {
        const l = g.cell(c.id, z.id);
        if (!l) return '<td class="wh-na"></td>';
        const named = esc(`${cname} ${kit.tr(z.name)}`.trim());
        if (edit) {
          const md = edit.own[l.id] || edit.mode;
          const cls = md === 'perOrder' ? 'po' : md === 'house' ? 'hs' : 'wh-st';
          const word = md === 'perOrder' ? (phone ? 'wh.items.cellPoShort' : 'wh.items.cellPo') : md === 'house' ? 'wh.items.cellHs' : 'wh.items.cellStock';
          return `<td class="${cls} wh-tap${edit.own[l.id] ? ' wh-own' : ''}" data-wh-mode-cell="${esc(l.id)}" role="button" tabindex="0" aria-label="${named}: ${esc(t(`wh.mode.${md}`))}"><b>${esc(t(word))}</b><small>${kit.code(l.code)}</small></td>`;
        }
        const sel = cell === l.id ? ' sel' : '';
        const tap = `data-wh-cell="${esc(l.id)}" role="button" tabindex="0" aria-label="${named}"`;
        if (l.mode === 'perOrder') return `<td class="po wh-tap${sel}" ${tap}><b>${esc(t(phone ? 'wh.items.cellPoShort' : 'wh.items.cellPo'))}</b><small>${kit.code(l.code)}</small></td>`;
        if (l.mode === 'house') return `<td class="hs wh-tap${sel}" ${tap}><b>${esc(t('wh.items.cellHs'))}</b><small>${kit.code(l.code)}</small></td>`;
        if (!qty) return `<td class="wh-tap${sel}" ${tap}><b>—</b><small>${kit.code(l.code)}</small></td>`;
        const cls = l.available < 0 ? 'out' : l.low ? 'low' : '';
        return `<td class="${cls} wh-tap${sel}" ${tap}><b>${esc(kit.num(l.available))}</b><small>${esc(t('wh.items.cell', { shelf: kit.num(l.shelf), res: kit.num(l.reserved) }))}</small></td>`;
      }).join('')}</tr>`;
    }).join('');
    return `<div class="grid-wrap"><table class="vg">${head}${rows}</table></div>`;
  }
  function legendHtml(kit, m) {
    const { esc, t } = kit;
    const ls = (m.lines || []).filter(live);
    const out = [];
    const qty = kit.seesQty() && totals(m).qty;
    if (qty) {
      out.push(`<span>${esc(t('wh.items.legBig'))}</span>`);
      const lows = [...new Set(ls.filter((l) => l.mode === 'stock').map((l) => l.lowAt).filter((x) => x != null))];
      out.push(`<span><i style="background:#fff8e6;border-color:#f3d48a"></i>${esc(lows.length === 1 ? t('wh.items.legLow', { n: kit.num(lows[0]) }) : t('wh.items.legLowAny'))}</span>`);
      out.push(`<span><i style="background:#fdf3f2;border-color:#f0b8b1"></i>${esc(t('wh.items.legOut'))}</span>`);
    }
    if (ls.some((l) => l.mode === 'perOrder')) out.push(`<span><i style="background:repeating-linear-gradient(135deg,#f6f7f9 0 4px,#fff 4px 8px)"></i>${esc(t('wh.mode.perOrder'))}</span>`);
    if (ls.some((l) => l.mode === 'house')) out.push(`<span><i style="background:#e7ecff"></i>${esc(t('wh.mode.house'))}</span>`);
    return out.length ? `<div class="legend">${out.join('')}</div>` : '';
  }
  /** A cell tapped (a phone shows no small numbers): its numbers and its code. */
  function cellSaid(kit, m, id) {
    const l = (m.lines || []).find((x) => x.id === id);
    if (!l) return '';
    const { esc, t } = kit;
    const name = linePart(kit, l) || m.name;
    const nums = kit.seesQty() && typeof l.shelf === 'number' && l.mode === 'stock'
      ? t('wh.items.cellSaid', { line: name, shelf: kit.num(l.shelf), res: kit.num(l.reserved), avail: kit.num(l.available) })
      : `${name}: ${t(`wh.mode.${l.mode}`)}`;
    return kit.rule('🔎', `${esc(nums)}${l.code ? `${esc(sep(kit))}${esc(t('wh.items.codeW'))} ${kit.code(l.code)}` : ''}`, '');
  }
  function modeSub(kit, mode, lines) {
    const { t } = kit;
    if (mode === 'perOrder') return t('wh.items.mPerOrder');
    if (mode === 'house') return t('wh.items.mHouse');
    if (!kit.seesQty()) return t('wh.items.mStock');
    const lows = [...new Set(lines.map((l) => (l.lowAt == null ? null : l.lowAt)))];
    const warn = lows.length > 1 ? t('wh.items.warnVaries') : lows[0] == null ? t('wh.items.warnNone') : t('wh.items.warnAt', { n: kit.num(lows[0]) });
    return `${t('wh.items.mStock')}${sep(kit)}${warn}`;
  }
  function modeCard(kit, m) {
    const { esc, t } = kit;
    const ls = (m.lines || []).filter(live);
    const many = m.byVariant && ls.length > 1;
    const rows = MODES.map((mode) => ({ mode, lines: ls.filter((l) => l.mode === mode) })).filter((g) => g.lines.length)
      .map((g) => kit.row(kit.modeTag(g.mode), esc(many ? sayGroups(groupLines(g.lines.map((l) => l.id), ls), ls, words(kit)) : t('wh.items.wholeItem')), esc(modeSub(kit, g.mode, g.lines))));
    return `<div class="wcard wh-it-modes" data-wh-modes>
      <div class="whead"><h2>${esc(t('wh.items.modeTitle'))}<small>${esc(t(many ? 'wh.items.modeSub' : 'wh.items.modeSubOne'))}</small></h2></div>
      <div class="wrows">${rows.join('')}</div>
      <p class="muted small" style="margin:10px 0 0">${esc(t('wh.items.modeWho'))}</p>
      ${kit.has('wh.mode') && !m.archived ? `<div class="wacts" style="margin-top:10px"><button type="button" class="btn btn-sm" data-wh-items-modes>${esc(t('wh.items.modeChange'))}</button></div>` : ''}
    </div>`;
  }
  function modeEditHtml(kit, m, ed) {
    const { esc, t } = kit;
    const ls = (m.lines || []).filter(live);
    const many = m.byVariant && ls.length > 1;
    const chip = (attr, x, on) => `<button type="button" class="wchip${on ? ' on' : ''}" ${attr}="${x}" aria-pressed="${on}">${esc(t(`wh.mode.${x}`))}</button>`;
    return `<div class="wcard wh-it-modes wh-it-modes-edit" data-wh-modes-edit>
      <div class="whead"><h2>${esc(t('wh.items.modeTitle'))}<small>${esc(t(many ? 'wh.items.modeSub' : 'wh.items.modeSubOne'))}</small></h2></div>
      <p class="f">${esc(t('wh.items.modeItem'))}</p>
      <div class="wchips">${MODES.map((x) => chip('data-wh-mode-item', x, ed.mode === x)).join('')}</div>
      ${many ? `<p class="muted small">${esc(t('wh.items.modeBrush'))}</p>
      <div class="wchips">${MODES.map((x) => chip('data-wh-mode-brush', x, ed.brush === x)).join('')}</div>
      ${gridHtml(kit, m, { edit: ed })}` : ''}
      ${ed.err ? kit.rule('⚠️', esc(ed.err), 'bad') : ''}
      <div class="wacts" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn" data-wh-mode-cancel>${esc(t('wh.items.cancel'))}</button><button type="button" class="btn btn-primary" data-wh-mode-save>${esc(t('wh.items.save'))}</button></div>
    </div>`;
  }
  /** A note's second part: who it was from or for. */
  function noteWhat(kit, n) {
    const { t } = kit;
    if (n.type === 'receipt') return kit.partyName(n.partyId) || '';
    if (n.type === 'bulk') return t(`wh.to.${n.to || 'printing'}`);
    if (n.type === 'handover' || n.type === 'back') return kit.placeName(n.partyId) || kit.partyName(n.partyId) || '';
    if (n.type === 'count') return t(`wh.countKind.${n.opening ? 'opening' : n.kind || 'free'}`);
    if (n.type === 'waste') return t('wh.note.waste');
    return n.orderNo || t(`wh.note.${n.type}`);
  }
  /** The lines of this item a note moved, in words: «أبيض M ×١٠ وأبيض L ×١٠», «كل المقاسات والألوان», «٣ ألوان». */
  function noteLines(kit, n, m) {
    const ls = (n.lines || []).filter((l) => l.materialId === m.id);
    const liveLines = (m.lines || []).filter(live);
    if (!m.byVariant || !ls.length) return '';
    if (liveLines.length > 1 && liveLines.every((x) => ls.some((l) => l.variantId === x.id))) return kit.t('wh.items.allLines');
    const byId = new Map((m.lines || []).map((l) => [l.id, l]));
    if (ls.length > 3) {
      const colors = new Set(ls.map((l) => (byId.get(l.variantId) || {}).colorId));
      return colors.size > 1 ? countWord(kit, 'colors', colors.size) : kit.lines(ls.length);
    }
    const showQty = kit.seesQty() && n.type !== 'count';
    return list(kit, ls.map((l) => {
      const q = QTY_FIELDS.reduce((y, k) => y + (Number(l[k]) || 0), 0);
      const nm = linePart(kit, byId.get(l.variantId)) || l.variantId;
      return showQty && ls.length > 1 && QTY_FIELDS.some((k) => typeof l[k] === 'number') ? `${nm} ×${kit.num(q)}` : nm;
    }));
  }
  function movesCard(kit, page) {
    const { esc, t } = kit;
    const m = page.item;
    const notes = (page.notes || []).slice(0, 5);
    const rows = notes.map((n) => {
      const mv = noteMove(n, m.id);
      const tg = mv.qty != null ? `<span class="tg ${mv.cls}" dir="ltr">${esc(mv.sign)}${esc(kit.num(mv.qty))}</span>` : n.type === 'count' ? '<span class="tg" dir="ltr">±</span>' : kit.noteTag(n.type);
      const what = noteWhat(kit, n);
      const sub = [noteLines(kit, n, m), n.reason, n.note, n.opening ? t('wh.items.realStart') : '', kit.who(n.by), kit.when(n.at) || kit.day(n.date)].filter(Boolean);
      const state = n.status === 'waiting' ? ` ${kit.tag(t('wh.items.waits'), 'amber')}` : n.status === 'cancelled' || n.cancelled ? ` ${kit.tag(t('wh.items.cancelled'))}` : '';
      return kit.row(tg, `${kit.noteNo(n.no)}${what ? `${esc(sep(kit))}<bdi>${esc(what)}</bdi>` : ''}${state}`, esc(sub.join(sep(kit))));
    });
    return `<div class="wcard wh-it-moves" data-wh-moves>
      <div class="whead"><h2>${esc(t('wh.items.moves'))}</h2><button type="button" class="link small btn-link wh-it-all" data-wh-items-allmoves>${esc(t('wh.items.movesAll', { n: kit.num(5) }))}</button></div>
      ${rows.length ? `<div class="wrows">${rows.join('')}</div>` : kit.empty(t('wh.items.noMoves'))}
    </div>`;
  }
  function pageHtml(kit, page) {
    const { esc, t } = kit;
    const st = S(kit);
    const m = page.item;
    const c = can(kit);
    const tt = totals(m);
    const tags = [kit.kindTag(m.kind)];
    if (m.archived) tags.push(kit.tag(t('wh.items.archivedTag'), 'dark'));
    if (m.gift) tags.push(kit.tag(t('wh.items.giftTag'), 'violet'));
    const acts = [
      `<button type="button" class="btn btn-sm" data-wh-items-scan>📷 ${esc(t('wh.scan.btn'))}</button>`,
      c.labels ? `<button type="button" class="btn btn-sm" data-wh-items-labels>${esc(t('wh.items.labels'))}</button>` : '',
      c.items ? `<button type="button" class="btn btn-sm" data-wh-items-edit>${esc(t('wh.items.edit'))}</button>` : '',
    ].join('');
    const places = [...new Set((m.lines || []).flatMap((l) => Object.keys(l.byPlace || {})))].map((id) => kit.placeName(id) || kit.partyName(id)).filter(Boolean);
    const nums = c.qty && tt.qty ? `<div class="wnums four" style="margin-bottom:12px">
      ${kit.numBox(esc(amount(kit, m.unit, tt.shelf)), t('wh.items.n.shelf'), esc(t('wh.items.n.shelfSub')))}
      ${kit.numBox(esc(kit.num(tt.reserved)), t('wh.items.n.res'), esc(t('wh.items.n.resSub')))}
      ${kit.numBox(esc(kit.num(tt.available)), t('wh.items.n.avail'), esc(t('wh.items.n.availSub')), tt.available < 0 ? 'bad' : 'good')}
      ${kit.numBox(esc(kit.num(tt.atWorkshops)), t('wh.items.n.at'), esc(places.length ? list(kit, places) : t('wh.items.n.atNone')))}
    </div>` : '';
    const rules = [];
    // #230: another blank linked to the same product (before the rule): each one opens with a tap.
    const others = clashOf(kit.items(), m);
    if (others.length) rules.push(kit.rule('🔗', `${esc(t('wh.items.clash', { product: productOf(kit, m.productId, m), names: list(kit, others.map((x) => quoted(kit, x.name))) }))}${goBtns(kit, others.map((x) => openBtn(kit, x)).join(''))}`, 'bad wh-it-clash'));
    // #214: what the product's paid orders reserve and issue (its recipe), when it isn't this blank.
    const use = m.recipeUse;
    if (use && use.state === 'other') rules.push(kit.rule('🧾', `${esc(t('wh.items.recipeOther', { product: productOf(kit, m.productId, m), from: fromNames(kit, use) }))} ${esc(t('wh.items.recipeOtherHelp'))}${goBtns(kit, kit.can('stock') ? `<button type="button" class="btn btn-sm" data-wh-old>${esc(t('wh.items.recipeGo'))}</button>` : '')}`, 'warn wh-it-recipe'));
    else if (use && use.state === 'add') rules.push(kit.rule('🧾', `${esc(t('wh.items.recipeAdd', { product: productOf(kit, m.productId, m) }))}${goBtns(kit, c.items ? `<button type="button" class="btn btn-sm" data-wh-items-edit>${esc(t('wh.items.edit'))}</button>` : '')}`, 'warn wh-it-recipe'));
    if (!m.opened && !m.archived) rules.push(kit.rule('🧮', `${esc(t('wh.items.notOpened'))}${kit.has('wh.count') ? ` <button type="button" class="btn btn-sm" data-wh-view="count">${esc(t('wh.todo.openingGo'))}</button>` : ''}`, 'warn'));
    if (c.qty) {
      const unsplit = (m.lines || []).find((l) => l.unsplit);
      if (unsplit && unsplit.shelf) rules.push(kit.rule('📦', esc(t('wh.items.unsplit', { n: kit.num(unsplit.shelf) })), 'warn'));
      if (tt.onTheWay) rules.push(kit.rule('🚚', esc(t('wh.items.way', { n: kit.num(tt.onTheWay) }))));
      if (tt.need) rules.push(kit.rule('🛒', esc(t('wh.items.needBuy', { n: kit.num(tt.need) })), 'warn'));
      const gone = (m.lines || []).filter((l) => l.gone);
      if (gone.length) rules.push(kit.rule('⚠️', esc(t('wh.items.goneLines', { lines: list(kit, gone.map((l) => `${l.id.replace('|', ' ')} (${kit.num(l.shelf)})`)) })), 'warn'));
    }
    const ls = (m.lines || []).filter(live);
    const grid = m.byVariant && ls.length > 1 ? `${gridHtml(kit, m, { cell: st.cell })}${st.cell ? cellSaid(kit, m, st.cell) : ''}<p class="tap-note">${esc(t('wh.items.tapNote'))}</p>${legendHtml(kit, m)}` : '';
    const lower = st.modeEdit ? `${modeEditHtml(kit, m, st.modeEdit)}${movesCard(kit, page)}` : `<div class="g2 even">${modeCard(kit, m)}${movesCard(kit, page)}</div>`;
    return `${backBtn(kit)}
      <div class="wcard wh-it-page" data-wh-item-page="${esc(m.id)}">
        <div class="whead"><h2><span class="wh-it-name">${esc(m.name)}</span> ${tags.join(' ')}<small>${headLine(kit, m)}</small>${m.note ? `<small>${esc(m.note)}</small>` : ''}</h2><div class="wacts">${acts}</div></div>
        ${rules.join('')}
        ${nums}
        ${grid}
      </div>
      ${lower}`;
  }

  // ---------- A new item, or its details ----------
  /** The form's values as typed now. */
  function readForm(form) {
    const val = (n) => { const el = form.elements[n]; return el ? (el.type === 'checkbox' ? el.checked : el.value) : undefined; };
    const radio = (n) => { const el = form.querySelector(`input[name="${n}"]:checked`); return el ? el.value : undefined; };
    const v = {
      name: val('name') || '', kind: radio('kind'), unit: val('unit'), lowAt: val('lowAt'), productId: val('productId'), designId: val('designId'),
      mode: radio('mode'), code: val('code'), location: val('location'), note: val('note') || '', gift: Boolean(val('gift')), archived: Boolean(val('archived')),
    };
    const sups = [...form.querySelectorAll('[data-wh-sup]')];
    if (sups.length || form.querySelector('[data-wh-sups]')) v.suppliers = sups.map((r) => ({ partyId: r.querySelector('select').value, price: r.querySelector('input').value }));
    const lows = [...form.querySelectorAll('[data-wh-low]')];
    if (lows.length) v.lineLow = Object.fromEntries(lows.map((x) => [x.dataset.whLow, x.value]));
    return v;
  }
  /** A refusal's words go once something is typed or picked again (they said what was wrong before: QA, 3 Dec). */
  function dropErr(st) {
    if (!st.form || !st.form.err) return;
    st.form.err = '';
    const box = document.querySelector('#wh-item-form .wh-f-err');
    if (box) box.remove();
  }
  /** Keeps what was typed: values read from the page over what the state had. */
  function keepTyped(kit) {
    const st = S(kit);
    const form = document.getElementById('wh-item-form');
    if (!st.form || !form) return;
    const v = readForm(form);
    for (const [k, x] of Object.entries(v)) if (x !== undefined) st.form.v[k] = x;
  }
  function startForm(kit, page) {
    const st = S(kit);
    if (!page) {
      const kind = KINDS.includes(st.chip) ? st.chip : 'blank';
      st.form = { isNew: true, itemId: st.itemId || null, err: '', v: { name: '', kind, unit: 'piece', lowAt: '', productId: '', designId: '', mode: 'stock', code: '', location: '', note: '', gift: false, archived: false, suppliers: [] } };
    } else {
      const m = page.item;
      const own = {};
      for (const l of (m.lines || []).filter(live)) if (l.lowAt != null && l.lowAt !== m.lowAt) own[l.id] = String(l.lowAt);
      st.form = { isNew: false, itemId: m.id, err: '', v: {
        name: m.name || '', kind: m.kind, unit: m.unit || 'piece', lowAt: m.lowAt == null ? '' : String(m.lowAt), productId: m.productId || '', designId: m.designId || '',
        mode: m.mode, code: m.code || '', location: m.location || '', note: m.note || '', gift: Boolean(m.gift), archived: Boolean(m.archived),
        suppliers: (m.suppliers || []).map((s) => ({ partyId: s.partyId, price: String(s.price) })), lineLow: own,
      } };
    }
    st.focus = '#wh-f-name';
  }
  async function loadDesigns(kit) {
    if (designs || designsAsked) return;
    designsAsked = true;
    try {
      const r = await fetch('/api/library', { headers: { Accept: 'application/json' } });
      const j = r.ok ? await r.json() : null;
      designs = ((j && j.designs) || []).map((d) => ({ id: d.id, name: d.name, product: d.product || '', products: Array.isArray(d.products) ? d.products : null }));
    } catch (e) { designs = []; }
    const st = S(kit);
    if (st.form && st.form.v.kind === 'ready') { keepTyped(kit); kit.render(); }
  }
  function formHtml(kit, f, page) {
    const { esc, t } = kit;
    const c = can(kit);
    const v = f.v;
    const cur = page && page.item;
    const linked = v.kind === 'blank' || v.kind === 'ready';
    // #230: one blank per product: the product chosen already has one (said at once, with a way to open it).
    const taken = blankTakenIn(kit.items(), v, cur);
    const home = kit.home() || {};
    const units = home.units && home.units.length ? home.units : UNITS;
    const products = (home.products || []).slice().sort((a, b) => String(kit.tr(a.name)).localeCompare(String(kit.tr(b.name)), kit.ar() ? 'ar' : 'en'));
    const radios = (name, list, cur2, label) => `<div class="wchips wh-f-radios">${list.map((x) => `<label class="wchip${cur2 === x ? ' on' : ''}"><input type="radio" class="wh-sr" name="${name}" value="${x}"${cur2 === x ? ' checked' : ''}>${esc(label(x))}</label>`).join('')}</div>`;
    const field = (id, label, inner, help = '') => `<div class="wh-f"><label class="f" for="${id}">${esc(label)}</label>${inner}${help ? `<small class="muted small wh-f-help">${help}</small>` : ''}</div>`;
    const productSel = `<select id="wh-f-product" class="wh-in" name="productId"><option value="">${esc(t('wh.items.f.noProduct'))}</option>${products.map((p) => `<option value="${esc(p.id)}"${p.id === v.productId ? ' selected' : ''}>${esc(kit.tr(p.name))}</option>`).join('')}${v.productId && !products.some((p) => p.id === v.productId) ? `<option value="${esc(v.productId)}" selected>${esc(v.productId)}</option>` : ''}</select>`;
    let designField = '';
    if (v.kind === 'ready') {
      if (!designs) loadDesigns(kit);
      const fits = (designs || []).filter((d) => !v.productId || d.product === v.productId || (d.products && d.products.includes(v.productId)));
      const picked = (designs || []).find((d) => d.id === v.designId);
      designField = field('wh-f-design', t('wh.items.f.design'), `<input id="wh-f-design" class="wh-in" name="designId" list="wh-f-designs" autocomplete="off" dir="ltr" value="${esc(v.designId || '')}" placeholder="${esc(t('wh.items.f.designPh'))}"><datalist id="wh-f-designs">${fits.slice(0, 400).map((d) => `<option value="${esc(d.id)}">${esc(kit.tr(d.name))}</option>`).join('')}</datalist>`,
        kit.dots([picked ? `<b>${esc(kit.tr(picked.name))}</b>` : '', esc(t('wh.items.f.designHelp'))]));
    }
    const modeField = c.mode ? `<fieldset class="wh-fs"><legend class="f">${esc(t('wh.items.f.mode'))}</legend>${radios('mode', MODES, v.mode, (x) => t(`wh.mode.${x}`))}</fieldset>`
      : `<div class="wh-f"><p class="f">${esc(t('wh.items.f.mode'))}</p><p class="muted small wh-f-help">${kit.modeTag(cur ? cur.mode : 'stock')} ${esc(t('wh.items.f.modeLocked'))}</p></div>`;
    const suppliers = (home.parties || []).filter((p) => p.kind === 'supplier');
    const supRows = (v.suppliers || []).map((s, i) => `<div class="wh-sup" data-wh-sup="${i}">
        <select class="wh-in" name="supParty-${i}" aria-label="${esc(t('wh.items.f.supplier'))}"><option value="">${esc(t('wh.items.f.supPick'))}</option>${suppliers.map((p) => `<option value="${esc(p.id)}"${p.id === s.partyId ? ' selected' : ''}>${esc(kit.tr(p.name))}</option>`).join('')}${s.partyId && !suppliers.some((p) => p.id === s.partyId) ? `<option value="${esc(s.partyId)}" selected>${esc(kit.partyName(s.partyId) || s.partyId)}</option>` : ''}</select>
        <input class="wh-in" name="supPrice-${i}" inputmode="decimal" dir="ltr" autocomplete="off" value="${esc(s.price == null ? '' : s.price)}" placeholder="${esc(t('wh.items.f.price'))}" aria-label="${esc(t('wh.items.f.price'))}">
        <button type="button" class="btn btn-sm" data-wh-sup-del="${i}">${esc(t('wh.items.f.remove'))}</button>
      </div>`).join('');
    const supField = c.prices ? `<fieldset class="wh-fs" data-wh-sups><legend class="f">${esc(t('wh.items.f.suppliers'))} ${kit.mgTag()}</legend><small class="muted small wh-f-help">${esc(t('wh.items.f.supHelp'))}</small>${supRows}
        ${suppliers.length ? `<div class="wacts"><button type="button" class="btn btn-sm" data-wh-sup-add>+ ${esc(t('wh.items.f.supAdd'))}</button></div>` : `<p class="muted small">${esc(t('wh.items.f.supNone'))}</p>`}</fieldset>` : '';
    // (Each size × colour's own warning level: when the item's lines are its product's now.)
    let lineLow = '';
    if (cur && c.qty && cur.byVariant && linked && v.productId === (cur.productId || '')) {
      const g = gridOf(cur.lines);
      const lows = v.lineLow || {};
      const open = Object.values(lows).some((x) => String(x || '').trim() !== '');
      lineLow = `<details class="wh-f-lines"${open ? ' open' : ''}><summary class="f">${esc(t('wh.items.f.lineLow'))}</summary><small class="muted small wh-f-help">${esc(t('wh.items.f.lineLowHelp'))}</small>
        <div class="grid-wrap"><table class="vg wh-vg-in"><tr><th class="c"></th>${g.sizes.map((z) => `<th>${esc(kit.tr(z.name))}</th>`).join('')}</tr>${g.colors.map((col) => `<tr><th class="c">${col.hex ? `<span class="sw" style="background:${esc(col.hex)}" aria-hidden="true"></span>` : ''}<span class="wh-hide-phone">${esc(kit.tr(col.name))}</span></th>${g.sizes.map((z) => {
          const l = g.cell(col.id, z.id);
          return l ? `<td class="inp"><input class="wh-in wh-low-in" data-wh-low="${esc(l.id)}" inputmode="decimal" dir="ltr" autocomplete="off" value="${esc(lows[l.id] == null ? '' : lows[l.id])}" placeholder="${esc(v.lowAt === '' || v.lowAt == null ? '—' : kit.num(v.lowAt))}" aria-label="${esc(`${kit.tr(col.name) || ''} ${kit.tr(z.name) || ''}`.trim())}"></td>` : '<td class="wh-na"></td>';
        }).join('')}</tr>`).join('')}</table></div></details>`;
    }
    return `${backBtn(kit)}<form class="wcard wh-form" id="wh-item-form" novalidate>
      <div class="whead"><h2>${esc(f.isNew ? t('wh.items.newTitle') : t('wh.items.editTitle', { name: cur ? cur.name : v.name }))}${f.isNew ? `<small>${esc(t('wh.items.newSub'))}</small>` : ''}</h2></div>
      <div class="fg two">
        ${field('wh-f-name', t('wh.items.f.name'), `<input id="wh-f-name" class="wh-in" name="name" maxlength="80" dir="auto" autocomplete="off" required value="${esc(v.name)}" placeholder="${esc(t('wh.items.f.namePh'))}">`)}
        ${field('wh-f-unit', t('wh.items.f.unit'), `<select id="wh-f-unit" class="wh-in" name="unit">${units.map((u) => `<option value="${esc(u)}"${u === v.unit ? ' selected' : ''}>${esc(kit.unit(u))}</option>`).join('')}</select>`)}
      </div>
      <fieldset class="wh-fs"><legend class="f">${esc(t('wh.items.f.kind'))}</legend>${radios('kind', KINDS, v.kind, (x) => t(`wh.kind.${x}`))}</fieldset>
      <div class="fg two">
        ${c.qty ? field('wh-f-low', t('wh.items.f.lowAt'), `<input id="wh-f-low" class="wh-in" name="lowAt" inputmode="decimal" dir="ltr" autocomplete="off" value="${esc(v.lowAt == null ? '' : v.lowAt)}">`, esc(t('wh.items.f.lowAtHelp'))) : ''}
        ${linked ? field('wh-f-product', t('wh.items.f.product'), productSel, esc(t('wh.items.f.productHelp'))) : ''}
      </div>
      ${taken ? `<div class="wh-f-taken" role="status">${kit.rule('🔗', `${esc(takenSaid(kit, v.productId, taken))}${goBtns(kit, openBtn(kit, taken))}`, 'bad')}</div>` : ''}
      <div class="fg two">
        ${field('wh-f-code', t('wh.items.f.code'), `<input id="wh-f-code" class="wh-in" name="code" maxlength="24" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(v.code || '')}" placeholder="S-DTF-60">`, esc(t('wh.items.f.codeHelp')))}
        ${field('wh-f-loc', t('wh.items.f.loc'), `<input id="wh-f-loc" class="wh-in" name="location" maxlength="24" dir="auto" autocomplete="off" value="${esc(v.location || '')}" placeholder="A1">`, esc(t('wh.items.f.locHelp')))}
      </div>
      ${designField}
      ${modeField}
      ${supField}
      ${field('wh-f-note', t('wh.items.f.note'), `<input id="wh-f-note" class="wh-in" name="note" maxlength="200" dir="auto" autocomplete="off" value="${esc(v.note || '')}" placeholder="${esc(t('wh.items.f.notePh'))}">`)}
      <label class="wh-check"><input type="checkbox" name="gift"${v.gift ? ' checked' : ''}> <span>${esc(t('wh.items.f.gift'))}</span></label>
      ${f.isNew ? '' : `<label class="wh-check"><input type="checkbox" name="archived"${v.archived ? ' checked' : ''}> <span>${esc(t('wh.items.f.archived'))}</span></label>`}
      ${lineLow}
      ${f.err ? `<div class="rule bad wh-f-err" role="alert"><span aria-hidden="true">⚠️</span><span>${esc(f.err)}</span></div>` : ''}
      <div class="wacts" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn" data-wh-form-cancel>${esc(t('wh.items.cancel'))}</button><button type="submit" class="btn btn-primary">${esc(t(f.isNew ? 'wh.items.f.add' : 'wh.items.save'))}</button></div>
    </form>`;
  }
  async function saveForm(kit, form, data) {
    const st = S(kit);
    const f = st.form;
    if (!f || saving) return;
    keepTyped(kit);
    const cur = !f.isNew && data && data.page ? data.page.item : null;
    const r = itemBody(f.v, { cur, can: can(kit), lines: cur ? cur.lines : [], qtyOf: kit.qtyOf });
    if (r.error) { f.err = kit.t(r.error); kit.render(); return; }
    // #230: the server refuses a second blank for the product: said here, nothing sent.
    const taken = blankTakenIn(kit.items(), f.v, cur);
    if (taken) { f.err = takenSaid(kit, f.v.productId, taken); kit.render(); return; }
    saving = true;
    const btn = form.querySelector('[type=submit]');
    if (btn) btn.disabled = true;
    try {
      const url = f.isNew ? '/api/admin/warehouse/items' : `/api/admin/warehouse/items/${encodeURIComponent(f.itemId)}`;
      const ans = await kit.api(url, { method: f.isNew ? 'POST' : 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r.body) });
      st.form = null;
      kit.toast(f.isNew ? kit.t('wh.items.added', { name: r.body.name }) : kit.t('wh.items.saved'));
      await kit.reloadHome();
      st.itemId = (ans && ans.item && ans.item.id) || f.itemId || st.itemId;
      st.cell = '';
      kit.open('items', { itemId: st.itemId });
    } catch (e) {
      if (kit.sentForApproval(e)) { st.form = null; kit.refresh(); return; }
      if (e && e.status === 401) return;
      if (st.form === f) { f.err = (e && e.message) || String(e); kit.render(); }
    } finally {
      saving = false;
      if (btn) btn.disabled = false;
    }
  }

  // ---------- The supply mode changed ----------
  async function saveModes(kit, data) {
    const st = S(kit);
    const ed = st.modeEdit;
    const m = data && data.page && data.page.item;
    if (!ed || !m) return;
    const ans = await kit.send(`/api/admin/warehouse/items/${encodeURIComponent(m.id)}/modes`, modesBody(ed, m.lines), { method: 'PUT' });
    if (!ans) return;
    st.modeEdit = null;
    kit.toast(kit.t('wh.items.modeSaved'));
    await kit.reloadHome();
    kit.refresh();
  }

  // ---------- Scanning ----------
  async function scanned(kit) {
    const r = await kit.scan({});
    if (!r || !r.materialId) return;
    const st = S(kit);
    st.form = null;
    st.modeEdit = null;
    st.cell = r.variantId || '';
    st.shown = r.materialId; // (the cell picked stays when the item opens)
    kit.open('items', { itemId: r.materialId });
  }
  function openItem(kit, id) {
    const st = S(kit);
    st.form = null;
    st.modeEdit = null;
    st.cell = '';
    st.shown = id;
    kit.open('items', { itemId: id });
  }

  window.AdminWarehouse.register('items', {
    async load(kit) {
      const st = S(kit);
      // (Another item opened, from the home's rows or a scan: what was open for the last one closes.)
      if (st.itemId !== st.shown) {
        st.shown = st.itemId;
        st.modeEdit = null;
        st.cell = '';
        if (st.form && !st.form.isNew) st.form = null;
      }
      if (!st.itemId) return { list: true };
      const id = st.itemId;
      try {
        const q = kit.placeQuery();
        return { id, page: await kit.api(`/api/admin/warehouse/items/${encodeURIComponent(id)}${q ? `?${q}` : ''}`) };
      } catch (e) {
        if (e && e.status === 404) return { id, gone: true };
        throw e;
      }
    },
    html(kit, data) {
      const st = S(kit);
      if (st.form) {
        if (st.form.isNew) return formHtml(kit, st.form, null);
        if (data && data.page && data.id === st.form.itemId) return formHtml(kit, st.form, data.page);
        return loading(kit);
      }
      if (st.itemId) {
        if (!data || data.id !== st.itemId) return loading(kit);
        if (data.gone) return `${backBtn(kit)}${kit.rule('⚠️', kit.esc(kit.t('wh.items.gone')), 'bad')}`;
        return pageHtml(kit, data.page);
      }
      return listHtml(kit);
    },
    after(root, kit) {
      const st = S(kit);
      if (st.focus) {
        const el = root.querySelector(st.focus);
        st.focus = '';
        if (el) el.focus();
      }
    },
    async click(e, kit, data) {
      const st = S(kit);
      const at = (sel) => e.target.closest(sel);
      let x;
      // (Back from a form: to the item it was opened on, or the list; back from an item: the list.)
      if (at('[data-wh-form-cancel]') || (st.form && at('[data-wh-items-back]'))) { st.form = null; kit.render(); return true; }
      if (at('[data-wh-items-back]')) {
        st.itemId = null; st.shown = null; st.modeEdit = null; st.cell = '';
        kit.open('items', { itemId: null });
        return true;
      }
      if ((x = at('[data-wh-chip]'))) { st.chip = x.dataset.whChip; kit.render(); return true; }
      if (at('[data-wh-items-scan]')) { scanned(kit); return true; }
      if (at('[data-wh-items-new]')) { startForm(kit, null); kit.render(); window.scrollTo({ top: 0 }); return true; }
      if (at('[data-wh-items-edit]') && data && data.page) { startForm(kit, data.page); kit.render(); window.scrollTo({ top: 0 }); return true; }
      // («ملصقات QR» with this item's sizes × colours picked, one label each; «التقارير» on this item's moves.)
      if (at('[data-wh-items-labels]') && data && data.page) {
        const m = data.page.item;
        const one = {};
        for (const l of (m.lines || []).filter(live)) one[l.id] = 1;
        kit.open('qr', { noteId: null, noteNo: null, open: false, exp: m.id, pick: { [m.id]: one } });
        return true;
      }
      if (at('[data-wh-items-allmoves]') && data && data.page) { kit.open('rep', { r: 'moves', mid: data.page.item.id }); return true; }
      if (at('[data-wh-items-modes]') && data && data.page) {
        const m = data.page.item;
        const own = {};
        for (const l of (m.lines || []).filter(live)) if (l.ownMode && l.mode !== m.mode) own[l.id] = l.mode;
        st.modeEdit = { mode: m.mode, own, brush: m.mode === 'perOrder' ? 'stock' : 'perOrder', err: '' };
        kit.render();
        const card = document.querySelector('#wh-root [data-wh-modes-edit]');
        if (card && card.scrollIntoView) card.scrollIntoView({ block: 'nearest' });
        return true;
      }
      if (st.modeEdit && data && data.page) {
        const ed = st.modeEdit;
        const ls = (data.page.item.lines || []).filter(live);
        if ((x = at('[data-wh-mode-item]'))) { setItemMode(ed, x.dataset.whModeItem); kit.render(); return true; }
        if ((x = at('[data-wh-mode-brush]'))) { ed.brush = x.dataset.whModeBrush; kit.render(); return true; }
        if ((x = at('[data-wh-mode-cell]'))) { paint(ed, x.dataset.whModeCell, ed.brush); kit.render(); return true; }
        if ((x = at('[data-wh-mode-row]'))) { for (const l of ls.filter((y) => y.colorId === x.dataset.whModeRow)) paint(ed, l.id, ed.brush); kit.render(); return true; }
        if ((x = at('[data-wh-mode-col]'))) { for (const l of ls.filter((y) => y.sizeId === x.dataset.whModeCol)) paint(ed, l.id, ed.brush); kit.render(); return true; }
        if (at('[data-wh-mode-cancel]')) { st.modeEdit = null; kit.render(); return true; }
        if (at('[data-wh-mode-save]')) { await saveModes(kit, data); return true; }
      }
      if ((x = at('[data-wh-cell]'))) { st.cell = st.cell === x.dataset.whCell ? '' : x.dataset.whCell; kit.render(); return true; }
      if (st.form) {
        if (at('[data-wh-sup-add]')) { keepTyped(kit); st.form.v.suppliers = [...(st.form.v.suppliers || []), { partyId: '', price: '' }]; st.focus = `[name="supParty-${st.form.v.suppliers.length - 1}"]`; kit.render(); return true; }
        if ((x = at('[data-wh-sup-del]'))) { keepTyped(kit); st.form.v.suppliers = (st.form.v.suppliers || []).filter((s, i) => i !== Number(x.dataset.whSupDel)); kit.render(); return true; }
      }
      if ((x = at('[data-wh-item]'))) { openItem(kit, x.dataset.whItem); return true; }
      return false;
    },
    input(e, kit) {
      const st = S(kit);
      if (e.target.matches('[data-wh-items-q]')) {
        st.q = e.target.value;
        const box = document.querySelector('#wh-root [data-wh-items-list]');
        if (box) box.innerHTML = rowsHtml(kit);
        return;
      }
      if (st.form && e.target.closest('#wh-item-form')) { keepTyped(kit); dropErr(st); }
    },
    change(e, kit) {
      const st = S(kit);
      if (!st.form || !e.target.closest('#wh-item-form')) return;
      keepTyped(kit);
      dropErr(st);
      // (The kind, the mode and the product change what the form asks: drawn again, the cursor kept.)
      if (['kind', 'mode', 'productId'].includes(e.target.name)) {
        st.focus = e.target.type === 'radio' ? `input[name="${e.target.name}"]:checked` : `[name="${e.target.name}"]`;
        kit.render();
      }
    },
    keydown(e, kit) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const x = e.target.closest('[data-wh-item], [data-wh-cell], [data-wh-mode-cell]');
      if (!x || /INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)) return;
      e.preventDefault();
      x.click();
    },
    submit(e, kit, data) {
      if (e.target.id !== 'wh-item-form') return;
      e.preventDefault();
      saveForm(kit, e.target, data);
    },
    busy(kit) { const st = S(kit); return Boolean(st.form || st.modeEdit); },
    reset() { designs = null; designsAsked = false; saving = false; },
  });
})();
