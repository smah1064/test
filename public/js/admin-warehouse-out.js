/*
 * Admin → «المخزن» → «صرف» (picture wh-4, Management's yes of 3 Dec 2026, #202; docs/warehouse/how-it-works.md §5
 * "Stock out", decisions W-37 to W-41 and W-52). Registers into js/admin-warehouse.js as the part 'out'.
 * #300 (picture ni-w3, no printing in house): «صرف» is for packing only. A made job (made at a printer or workshop) is
 * never here: its blanks leave on the hand-over slip with «إرسال للمطبعة/الورشة», and its production card has no «اصرف».
 *
 *  - «رايحين للتغليف»: the paid plain pieces waiting to be issued (GET /api/admin/warehouse/out `toIssue`, oldest order
 *    first) and the returned ready-made pieces matching an order, each a card: the order, item, colour, size × qty, its
 *    code, and the warehouse line: on the shelf and reserved for it with «جاهز للصرف», or «مستني الخامة السادة» (on the
 *    «to buy» list: zero stock stops nothing, «اصرف برضه»), or «فيه قطعة جاهزة مرتجعة مطابقة» (GET …/ready: «استخدم
 *    القطعة الجاهزة», POST …/ready), or «المطبعة/الورشة توفّر الخامة السادة» (nothing to issue: the server's `house` list,
 *    W-67; a made job's left to its production card). Under them, the rule that made work is not here, and a link to
 *    «المطابع والورش».
 *  - «إذن صرف» OUT-…: the pieces chosen from the cards (one or several orders), «صرف» by the signed-in person, «لفين»
 *    our packing table (no «استلم» from production people any more), «سجّل الصرف» (one POST …/issue with `itemIds` and
 *    `to: 'packing'`: one note for all of them, in the person's name; W-67); the cover note (the Operations people
 *    Management ticked may issue when the storekeeper is away).
 *  - «اتصرف بدون إذن»: pieces marked done with nothing issued, «أكّد» (POST …/issue/confirm: an OUT note after the fact).
 *  - Bulk issue BLK-… (W-95, the owner's rule and answers of 3 Dec 2026, #202; no printing in house, so no printing
 *    room), three choices: «صرف مستلزمات إنتاج», a production supply (picked, or its label scanned) and how many, to a
 *    printer or workshop by name (POST …/bulk { to: 'house', houseId }: spent that day on its work); «صرف تغليف»,
 *    packaging for our packing (POST …/bulk { to: 'packing' }); «رجوع مستلزمات», what a printer or workshop gives back
 *    of what it holds from us (the server's `suppliesOut`; POST …/bulk/back: back into stock at its cost). Blanks and
 *    ready-made pieces are never issued in bulk. Less on the shelf: a warning, issued anyway (the balance goes below
 *    zero; the line goes on the «to buy» list).
 *  - The latest issue and bulk notes (the server sends them; not in the picture, shown plainly under it).
 *
 * Who sees what: the buttons that issue need «wh.issue», the bulk issue «wh.bulk»; quantities only with «wh.qty» (the
 * server already leaves them out). For the production card (js/admin.js), `window.AdminWarehouseOut` also gives
 * `data()`, `entryFor()`, `lineHtml()`, `actionsHtml()`, `click()`, `issue()`, `useReady()` and `openNote()`; a made
 * job there (the server's `toSend`, #300) shows only «مستني الخامة السادة» when its blank isn't on the shelf, with no
 * button.
 * Words: js/i18n-admin-warehouse-out.js; styles: css/admin-warehouse-out.css. Tests: test/wh-ui-out.test.js,
 * test/e2e/wh-out.e2e.js.
 */
window.AdminWarehouseOut = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
  /** A stock line as one string (a select's value): «<item>:<size × colour>», each part URI-encoded. */
  const keyOf = (materialId, variantId) => `${encodeURIComponent(materialId || '')}:${encodeURIComponent(variantId || '')}`;
  function fromKey(k) {
    const s = String(k || '');
    const i = s.indexOf(':');
    if (i <= 0) return null;
    try { return { materialId: decodeURIComponent(s.slice(0, i)), variantId: decodeURIComponent(s.slice(i + 1)) }; } catch (e) { return null; }
  }
  /** The next note's number after those listed («OUT-0188»; `add` more for the ones after it). */
  function nextNo(notes, prefix, add = 0) {
    let max = 0;
    const re = new RegExp(`^${prefix}-(\\d+)$`);
    for (const n of notes || []) {
      const m = re.exec(String((n && n.no) || ''));
      if (m) max = Math.max(max, Number(m[1]));
    }
    return `${prefix}-${String(max + 1 + add).padStart(4, '0')}`;
  }
  /** The Arabic way of counting (طلب واحد / طلبين / ٣ طلبات / ١١ طلب): which form of a word a number takes. */
  const countForm = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : n >= 3 && n <= 10 ? 'few' : 'many');
  /**
   * The cards: every paid item waiting to be issued (GET …/out `toIssue`), each with its ready-made piece when one is on
   * the shelf (GET …/ready `items`), and the items with only a ready piece (their product takes nothing else).
   */
  function entriesOf(out, ready) {
    const list = ((out && out.toIssue) || []).map((x) => ({ ...x, lines: x.lines || [] }));
    const byId = new Map(list.map((x) => [x.itemId, x]));
    for (const r of (ready && ready.items) || []) {
      const e = byId.get(r.itemId);
      if (e) e.ready = r;
      else {
        const n = { itemId: r.itemId, orderNo: r.orderNo, productName: r.productName, lines: [], ready: r };
        list.push(n);
        byId.set(r.itemId, n);
      }
    }
    return list;
  }
  /**
   * What a card says: 'ok' («جاهز للصرف»), 'waiting' («مستني الخامة السادة»), 'readyPiece', 'house' (the workshop brings
   * it); a made job on the production card (#300, `send`: its blanks leave on the hand-over slip): 'sendWaiting' when its
   * blank isn't on the shelf, else nothing (null).
   */
  const waits = (e) => Boolean(e.waiting && e.waiting.length);
  const stateOf = (e) => (!e ? null : e.house ? 'house' : e.ready ? 'readyPiece' : e.send ? (waits(e) ? 'sendWaiting' : null) : waits(e) ? 'waiting' : 'ok');
  /** A card's lines: what it takes, else its ready piece's. */
  const linesOfEntry = (e) => (!e ? [] : e.lines && e.lines.length ? e.lines : e.ready ? (e.ready.lines || []).map((l) => ({ ...l, materialId: l.materialId || e.ready.materialId })) : []);
  /** The line a card is about: its first blank (or ready piece), else its first line; for a ready piece, the piece's. */
  function mainLine(e, kindOf = () => '') {
    if (!e) return null;
    const lines = linesOfEntry(e);
    return lines.find((l) => ['blank', 'ready'].includes(kindOf(l.materialId))) || lines[0] || null;
  }
  /**
   * #215: every line of the stock item a card is about: a piece of several sizes × colours (a team's T-shirts) has one
   * each, and its card speaks of all of them, not of its first.
   */
  function mainLines(e, kindOf = () => '') {
    const ml = mainLine(e, kindOf);
    return ml ? linesOfEntry(e).filter((l) => l.materialId === ml.materialId) : [];
  }
  /** #215: the pieces of those lines (null when a quantity isn't sent: whoever doesn't see quantities). */
  const piecesOf = (lines) => ((lines || []).some((l) => l.qty == null) ? null : round3((lines || []).reduce((n, l) => n + Number(l.qty), 0)));
  /**
   * The issue note's rows: each piece chosen, line by line (an item that takes two things has two rows, its order named
   * once), oldest order first. Returns { rows: [{ itemId, orderNo, materialId, variantId, qty, first, waiting }], orders, pieces }.
   */
  function noteRows(chosen, entries, unitOf = () => 'piece') {
    const want = new Set(chosen || []);
    const rows = [];
    const orders = new Set();
    let pieces = 0;
    // (In the cards' order, the oldest order first, whatever order they were chosen in.)
    for (const e of entries || []) {
      const id = e.itemId;
      if (!want.has(id) || e.house || e.send || !(e.lines || []).length) continue;
      orders.add(e.orderNo);
      e.lines.forEach((l, i) => {
        rows.push({ itemId: id, orderNo: e.orderNo, materialId: l.materialId, variantId: l.variantId || '', qty: l.qty, first: i === 0, waiting: stateOf(e) === 'waiting' });
        if (l.qty != null && (unitOf(l.materialId) || 'piece') === 'piece') pieces = round3(pieces + Number(l.qty));
      });
    }
    return { rows, orders: orders.size, pieces };
  }
  /** A bulk issue against the shelf: what is left after it, and whether the shelf has less than that (issued anyway). */
  function bulkAfter(shelf, qty) {
    const s = Number(shelf) || 0;
    const q = Number(qty) || 0;
    return { after: round3(s - q), short: q > 0 && q > s + 1e-9 };
  }
  /**
   * The lines a bulk issue may take, grouped by kind (W-95: production supplies and packaging only; blanks and ready-made
   * pieces go with an order). `kind`: one kind only ('supply' to a printer or workshop, 'packaging' to our packing).
   */
  const BULK_KINDS = ['supply', 'packaging'];
  function bulkChoices(items, kind = null) {
    const groups = BULK_KINDS.filter((x) => !kind || x === kind).map((x) => ({ kind: x, lines: [] }));
    for (const m of items || []) {
      if (m.archived) continue;
      const g = groups.find((x) => x.kind === (m.kind || 'supply'));
      if (!g) continue;
      for (const l of m.lines || []) if (!l.gone && l.mode !== 'house') g.lines.push({ materialId: m.id, variantId: l.id || '', key: keyOf(m.id, l.id || '') });
    }
    return groups.filter((g) => g.lines.length);
  }
  /** W-95: the bulk form's three choices: supplies to a printer or workshop, packaging for us, supplies given back. */
  const BULK_MODES = ['house', 'packing', 'back'];
  /**
   * W-95: what a printer or workshop holds of our production supplies (the server's `suppliesOut`), for «رجوع
   * مستلزمات»: [{ materialId, variantId, qty, key }]; `houseId` null: the houses holding anything ([partyId]).
   */
  function heldBy(out, houseId) {
    const list = ((out && out.suppliesOut) || []).filter((x) => x && x.qty > 1e-9);
    return list.filter((x) => x.partyId === houseId).map((x) => ({ materialId: x.materialId, variantId: x.variantId || '', qty: x.qty, key: keyOf(x.materialId, x.variantId || '') }));
  }
  const housesHolding = (out) => [...new Set(((out && out.suppliesOut) || []).filter((x) => x && x.qty > 1e-9).map((x) => x.partyId))];
  /**
   * W-95: the bulk form as a request: { url, body } or { error } (a words key). `f`: { mode, houseId, key, qty } (qty
   * read already: a number, or undefined).
   */
  function bulkRequest(f) {
    const mode = BULK_MODES.includes(f.mode) ? f.mode : 'house';
    const pick = fromKey(f.key);
    if (mode !== 'packing' && !f.houseId) return { error: 'wh.out.bulkNoHouse' };
    if (!pick) return { error: 'wh.out.bulkNoItem' };
    if (f.qty === undefined || f.qty === null) return { error: 'wh.out.bulkNoQty' };
    const lines = [{ materialId: pick.materialId, variantId: pick.variantId, qty: f.qty }];
    if (mode === 'back') return { url: '/api/admin/warehouse/bulk/back', body: { houseId: f.houseId, lines } };
    return { url: '/api/admin/warehouse/bulk', body: mode === 'house' ? { to: 'house', houseId: f.houseId, lines } : { to: 'packing', lines } };
  }
  /** Is a colour light (a light thumbnail behind its icon)? */
  function isLight(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return true;
    const n = parseInt(m[1], 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
  }
  /** The icon on a card, from the product (apparel, a mug, a cap…). */
  function iconOf(productId, kind) {
    const p = String(productId || '').toLowerCase();
    if (/shirt|tee|hoodie|polo|sweat|jacket/.test(p)) return '👕';
    if (/mug|cup/.test(p)) return '☕';
    if (/glass|tumbler/.test(p)) return '🥛'; // (#300: the plain glasses, most of what «صرف» issues)
    if (/cap|hat/.test(p)) return '🧢';
    if (/bag|tote/.test(p)) return '👜';
    return { blank: '👕', supply: '🎞️', packaging: '📦', ready: '🎁' }[kind] || '📦';
  }

  /**
   * The «الورشة توفّر الخامة» cards: the server's `house` list (paid items whose blank the workshop brings, W-67) not
   * already on a card (an item that also takes something we stock keeps its own card).
   */
  function houseOf(out, entries) {
    const known = new Set((entries || []).map((x) => x.itemId));
    return ((out && Array.isArray(out.house) && out.house) || []).filter((x) => x && !known.has(x.itemId)).map((x) => ({ ...x, lines: x.lines || [], house: true }));
  }
  /**
   * #300: the made jobs holding blanks for their hand-over slip (the server's `toSend`), for the production card only,
   * not already a card there; never on «صرف».
   */
  function sendOf(out, entries) {
    const known = new Set((entries || []).map((x) => x.itemId));
    return ((out && Array.isArray(out.toSend) && out.toSend) || []).filter((x) => x && !known.has(x.itemId)).map((x) => ({ ...x, lines: x.lines || [], send: true }));
  }
  /** The issue note's pieces in turns of 50 (the most one note takes on the server). */
  const MAX_NOTE = 50;
  const chunks = (ids, n = MAX_NOTE) => {
    const out = [];
    for (let i = 0; i < (ids || []).length; i += n) out.push(ids.slice(i, i + n));
    return out;
  };
  /** A note's orders (W-67: one issue note can carry several): ['POD-1', 'POD-2']. */
  const ordersOf = (n) => (n && Array.isArray(n.items) && n.items.length ? n.items.map((x) => x.orderNo).filter(Boolean) : n && n.orderNo ? [n.orderNo] : []);

  const helpers = { keyOf, fromKey, nextNo, countForm, entriesOf, stateOf, mainLine, mainLines, piecesOf, houseOf, sendOf, chunks, ordersOf, MAX_NOTE, noteRows, bulkAfter, bulkChoices, heldBy, housesHolding, bulkRequest, isLight, iconOf, BULK_KINDS, BULK_MODES };

  // ==================== The page ====================
  const K = () => (window.AdminWarehouse && window.AdminWarehouse.kit ? window.AdminWarehouse.kit() : null);
  const PER = 12; // (cards shown before «اعرض … كمان»)
  let ME = null; // the signed-in person's name (GET /api/admin/session), once
  let OUT_DATA = null; // the page's data as last drawn (W-95: what each printer or workshop holds, for the bulk form's line)
  /** The part's own state (kept while the page is open): the pieces chosen, the bulk form. */
  function st(k) {
    const s = k.state('out');
    if (!Array.isArray(s.chosen)) s.chosen = [];
    if (!s.bulk) s.bulk = { mode: 'house', houseId: '', key: '', qty: '' };
    return s;
  }
  const kindOf = (k) => (id) => ((k.itemOf(id) || {}).kind || '');
  const sep = (k) => (k.ar() ? '، ' : ', ');
  /** A number of something in the page's language: «طلبين», «٣ قطع», "1 order". */
  const counted = (k, n, word) => k.t(`wh.out.${word}.${countForm(n)}`, { n: k.num(n) });

  // ---------- A card's parts (also the production card's: lineHtml / actionsHtml) ----------
  /**
   * What a card is about: its main line `ml` and stock item `m`, the line's row `l`, and (#215) all that item's lines
   * `ls` (`many`: more than one), their pieces `qty` and what our shelf has of them `shelf` (null when not sent).
   */
  function about(e, k) {
    const ml = mainLine(e, kindOf(k));
    const m = ml ? k.itemOf(ml.materialId) : null;
    const l = m ? k.lineOf(m, ml.variantId || '') : null;
    const ls = mainLines(e, kindOf(k));
    const many = ls.length > 1;
    const qty = many ? piecesOf(ls) : ml && ml.qty != null ? ml.qty : null;
    const rows = many ? ls.map((x) => (m ? k.lineOf(m, x.variantId || '') : null)) : [l];
    const shelf = rows.every((x) => x && x.shelf != null) ? round3(rows.reduce((n, x) => n + Number(x.shelf), 0)) : null;
    return { ml, m, l, ls, many, qty, shelf };
  }
  /**
   * The title: «POD-1321 · تيشيرت كلاسيك · أسود · L × ٢»; #215: a piece of several sizes × colours, «POD-1003 · تيشيرت
   * كلاسيك، ١٠ مقاسات وألوان × ٥٥» (its lines one tap away: linesList).
   */
  function titleOf(e, k) {
    const { l, qty, ls, many } = about(e, k);
    const color = l ? k.tr(l.color) : '';
    const size = l ? k.tr(l.size) : '';
    // (A size that starts with a number keeps a space, never «·», next to it.)
    const cs = many ? counted(k, ls.length, 'lines') : color && size ? `${color}${/^[0-9٠-٩]/.test(size) ? ' ' : ' · '}${size}` : color || size;
    return `${k.dots([k.esc(e.orderNo || ''), k.esc(k.tr(e.productName)), k.esc(cs)])}${qty != null && k.seesQty() ? ` × ${k.num(qty)}` : ''}`;
  }
  /**
   * Under the title: its code, «مدفوع», and what it is (#300, picture ni-w3): a plain piece «سادة: من غير طباعة», a
   * returned ready-made piece «قطعة جاهزة مرتجعة» (#282 W4: nothing is printed at our place, so no print queue's words).
   */
  function subOf(e, k) {
    const { l, many } = about(e, k);
    const bits = [];
    if (l && l.code && !many) bits.push(k.code(l.code));
    bits.push(k.esc(k.t('wh.out.paid')));
    if (e.ready) bits.push(k.esc(k.t('wh.out.readyPiece')));
    else if (!e.house && !e.send) bits.push(k.esc(k.t('wh.out.plain')));
    return k.dots(bits);
  }
  /**
   * #215: the lines short of a piece of several sizes × colours: «أبيض S ناقص ٢، أسود M ناقص ٢» (its own stock item's
   * lines by colour and size, any other by name; without quantities, the names alone).
   */
  function shortSaid(e, k) {
    const { m } = about(e, k);
    const said = (e.waiting || []).map((w) => {
      const name = m && w.materialId === m.id ? k.linePart(k.lineOf(m, w.variantId || '')) || k.lineName(w.materialId, w.variantId) : k.lineName(w.materialId, w.variantId);
      return w.short != null && k.seesQty() ? k.t('wh.out.shortBy', { line: name, n: k.num(w.short) }) : name;
    });
    const MAX = 6;
    const more = said.length > MAX ? [k.t('wh.andMore', { n: k.num(said.length - MAX) })] : [];
    return [...said.slice(0, MAX), ...more].join(sep(k));
  }
  /**
   * Phase 2, stage 3 (W-89): «مستني الخامة السادة» and another of our places has it free: «فيه ٨ في المخزن الرئيسي» (without
   * quantities, «فيه في …»), a transfer to make, never a block. '' with one place.
   */
  function elsewhereSaid(e, k) {
    const at = new Map();
    for (const w of e.waiting || []) for (const x of w.elsewhere || []) at.set(x.placeId, round3((at.get(x.placeId) || 0) + (Number(x.free) || 0)));
    if (!at.size) return '';
    const said = [...at].map(([id, n]) => (k.seesQty() ? k.t('wh.pl.elsewhere', { place: k.ourName(id) || id, n: k.num(n) }) : k.t('wh.pl.elsewhereAny', { place: k.ourName(id) || id })));
    return ` <span class="pl-near">🔀 ${k.esc(said.join(sep(k)))}</span>`;
  }
  /** The warehouse line under a piece: the shelf and its tag («جاهز للصرف» / «مستني الخامة السادة» / …). */
  function lineInner(e, k) {
    const s = stateOf(e);
    if (!s) return '';
    const { m, l: l1, qty, many, shelf } = about(e, k);
    // (#215: a piece of several sizes × colours: the shelf of all its lines.)
    const l = l1 && many ? { ...l1, shelf } : l1;
    const qtyOk = k.seesQty() && l && l.shelf != null;
    if (s === 'house') return `${k.tag(k.t('wh.out.house'), 'blue')} <span>${k.esc(k.t('wh.out.nothing'))}</span>`;
    if (s === 'readyPiece') {
      const r = e.ready;
      const rm = k.itemOf(r.materialId);
      const want = new Set((r.lines || []).map((x) => x.variantId || ''));
      const have = rm ? round3((rm.lines || []).filter((x) => want.has(x.id || '')).reduce((n, x) => n + (Number(x.shelf) || 0), 0)) : null;
      return `${k.tag(k.t('wh.out.readyOn'), 'green')}${k.seesQty() && have != null && rm && (rm.lines || []).some((x) => x.shelf != null) ? ` <span>${k.esc(k.t('wh.out.readySame', { pcs: counted(k, have, 'pcs') }))}</span>` : ''}`;
    }
    // (#215: several sizes × colours: the lines short named, «مستني الخامة: أبيض S ناقص ٢، …». #300: a made job's on
    // the production card says the same, its blanks then leaving on the hand-over slip.)
    if ((s === 'waiting' || s === 'sendWaiting') && many) return `${k.tag(k.t('wh.out.waiting'), 'amber')} <span>${k.esc(shortSaid(e, k))}</span>${elsewhereSaid(e, k)}`;
    if (s === 'waiting' || s === 'sendWaiting') return `${k.tag(k.t('wh.out.waiting'), 'amber')} <span>${k.esc(qtyOk ? k.t('wh.out.waitShelf', { shelf: k.num(l.shelf) }) : k.t('wh.out.waitBuy'))}</span>${elsewhereSaid(e, k)}`;
    return `${qtyOk ? `<span>📦 ${k.esc(qty != null ? k.t('wh.out.shelfFor', { shelf: k.num(l.shelf), pcs: m && m.unit !== 'piece' ? k.num(qty) : counted(k, qty, 'pcs') }) : k.t('wh.out.shelfOnly', { shelf: k.num(l.shelf) }))}</span> ` : '📦 '}${k.tag(k.t('wh.out.ready'), 'green')}`;
  }
  /**
   * The buttons of a card: «اصرف ٢» / «اصرف برضه» / «استخدم الجاهزة»; nothing for the workshop's blank, nor for a made
   * job (#300, F4: never issued here; its blanks go on the hand-over slip).
   */
  function buttons(e, k, { chosen = false } = {}) {
    const s = stateOf(e);
    if (!s || s === 'house' || e.send || !k.has('wh.issue')) return '';
    const id = k.esc(e.itemId);
    if (s === 'readyPiece') return k.btn(k.t('wh.out.useReady'), `data-wh-out-ready="${id}"`, 'btn-dark');
    if (chosen) return k.btn(k.t('wh.out.inNote'), `data-wh-out-issue="${id}" aria-pressed="true"`, 'wh-o-on');
    if (s === 'waiting') return k.btn(k.t('wh.out.anyway'), `data-wh-out-issue="${id}"`);
    const { qty } = about(e, k);
    return k.btn(qty != null && k.seesQty() ? k.t('wh.out.issueN', { n: k.num(qty) }) : k.t('wh.out.issue'), `data-wh-out-issue="${id}"`, 'btn-dark');
  }
  /**
   * #215: a piece of several sizes × colours: its lines, one tap away, each with its code, pieces and how many are short.
   * '' for a piece of one line.
   */
  function linesList(e, k) {
    const { m, ls, many } = about(e, k);
    if (!many) return '';
    const short = new Map((e.waiting || []).filter((w) => m && w.materialId === m.id).map((w) => [w.variantId || '', w.short]));
    const rows = ls.map((x) => {
      const vid = x.variantId || '';
      const l = m ? k.lineOf(m, vid) : null;
      const s = short.has(vid) ? short.get(vid) : undefined;
      const flag = !short.has(vid) ? '' : k.tag(s != null && k.seesQty() ? k.t('wh.out.shortN', { n: k.num(s) }) : k.t('wh.out.shortTag'), 'amber');
      return `<li class="wh-o-li"><span class="wh-o-lp">${l && l.hex ? `<span class="sw" style="background:${k.esc(l.hex)}" aria-hidden="true"></span>` : ''}${k.esc((l && k.linePart(l)) || vid)}</span>${l && l.code ? k.code(l.code) : ''}${x.qty != null && k.seesQty() ? `<b class="wh-o-lq">× ${k.esc(k.num(x.qty))}</b>` : ''}${flag}</li>`;
    });
    return `<details class="wh-o-lines"><summary>${k.esc(k.t('wh.out.linesShow', { n: k.num(ls.length) }))}</summary><ul>${rows.join('')}</ul></details>`;
  }
  function thumbOf(e, k) {
    const { m, l: l1, ls, many } = about(e, k);
    // (#215: lines of several colours: a plain light thumbnail, not the first line's colour.)
    const l = many && new Set(ls.map((x) => String(x.variantId || '').split('|')[0])).size > 1 ? null : l1;
    const light = isLight(l && l.hex);
    const pid = (m && m.productId) || '';
    return `<span class="wthumb${light ? ' white' : ''}"${!light && l && l.hex ? ` style="background:${k.esc(l.hex)}"` : ''} aria-hidden="true">${iconOf(pid, m && m.kind)}</span>`;
  }
  function cardHtml(e, k, chosen) {
    const acts = buttons(e, k, { chosen });
    return `<div class="pcard${chosen ? ' chosen' : ''}" data-wh-out-card="${k.esc(e.itemId)}">${thumbOf(e, k)}<div><b>${titleOf(e, k)}</b><small class="muted" style="display:block">${subOf(e, k)}</small><div class="wline">${lineInner(e, k)}</div>${linesList(e, k)}</div><div class="wacts">${acts}</div></div>`;
  }

  // ---------- Loading ----------
  async function myName(k) {
    if (ME) return ME;
    try {
      const s = await k.api('/api/admin/session');
      ME = s && !s.emergency && (s.shown || s.name) ? s.shown || s.name : '';
    } catch (e) { ME = ''; }
    return ME;
  }
  async function load(k) {
    const s = st(k);
    // (Phase 2, stage 3: the orders reserved at the place shown, W-84.)
    const [out, ready] = await Promise.all([
      k.api(k.withPlace('/api/admin/warehouse/out')),
      k.api(k.withPlace('/api/admin/warehouse/ready')).catch(() => ({ items: [] })),
      myName(k),
    ]);
    const entries = entriesOf(out, ready);
    // (#300: a made job's «المطبعة/الورشة توفّر الخامة السادة» is said on its production card, not here.)
    const house = houseOf(out, entries).filter((x) => !x.made);
    // (A piece chosen from the production card, «openNote»; a piece issued elsewhere leaves the note.)
    if (s.pick) { if (!s.chosen.includes(s.pick)) s.chosen.push(s.pick); delete s.pick; }
    const live = new Set(entries.filter((x) => x.lines.length).map((x) => x.itemId));
    s.chosen = s.chosen.filter((id) => live.has(id));
    return { out, ready, entries, house };
  }

  // ---------- Drawing ----------
  function html(k, d) {
    if (!d) return '';
    OUT_DATA = d;
    const s = st(k);
    const all = [...d.entries, ...d.house];
    const shown = s.more ? all : all.slice(0, PER);
    const cards = `<div class="wcard wh-o-cards">
      <div class="whead"><h2>${k.esc(k.t('wh.out.cards'))}<small>${k.esc(k.t('wh.out.cardsSub'))}</small></h2></div>
      ${all.length ? shown.map((e) => cardHtml(e, k, s.chosen.includes(e.itemId))).join('') : k.rule('✓', k.esc(k.t('wh.out.none')), 'ok')}
      ${all.length > shown.length ? `<div class="wacts" style="margin-bottom:10px"><button type="button" class="btn btn-sm" data-wh-out-more>${k.esc(k.t('wh.out.more', { n: k.num(all.length - shown.length) }))}</button></div>` : ''}
      ${madeHtml(k)}
      <p class="muted small" style="margin:6px 0 0">${k.esc(k.t('wh.out.explain'))}</p>
    </div>`;
    const note = k.has('wh.issue') ? noteHtml(k, d) : `<div class="wcard">${k.rule('ⓘ', k.esc(k.t('wh.out.noIssue')))}</div>`;
    return `<div class="g2">${cards}<div class="stack">${note}${usedHtml(k, d)}</div></div>
      ${k.has('wh.bulk') ? bulkHtml(k, d) : ''}
      ${latestHtml(k, d)}`;
  }
  /**
   * #300 (picture ni-w3): made work is not here: its blanks leave with «إرسال للمطبعة/الورشة» on a hand-over slip, and its
   * card has no «اصرف»; «رايحة للمطابع والورش ←» opens that part.
   */
  function madeHtml(k) {
    const go = k.can('wh') ? `<p class="wh-o-go"><button type="button" class="link btn-link" data-wh-view="ws">${k.esc(k.t('wh.out.madeGo'))} ${k.ar() ? '←' : '→'}</button></p>` : '';
    return `<div class="wh-o-made">${k.rule('📤', `<b>${k.esc(k.t('wh.out.madeHead'))}</b> ${k.esc(k.t('wh.out.madeRule'))}`)}${go}</div>`;
  }
  /** «إذن صرف OUT-…»: the pieces chosen, who issues, where they go (our packing table), «سجّل الصرف», the cover note. */
  function noteHtml(k, d) {
    const s = st(k);
    const notes = (d.out && d.out.notes) || [];
    const { rows, orders, pieces } = noteRows(s.chosen, d.entries, (id) => (k.itemOf(id) || {}).unit);
    const n = s.chosen.length;
    // (One OUT note for all the pieces chosen, W-67; past 50, one more note for each 50.)
    const many = Math.ceil(n / MAX_NOTE);
    const first = nextNo(notes, 'OUT');
    const no = many > 1 ? `${first}–${nextNo(notes, 'OUT', many - 1).slice(4)}` : first;
    const qty = k.seesQty();
    const cols = [[k.t('wh.col.order')], [k.t('wh.col.item')], ...(qty ? [[k.t('wh.col.qty'), 'n']] : [])];
    const body = rows.map((r) => {
      const l = k.lineOf(k.itemOf(r.materialId), r.variantId);
      return {
        cls: r.waiting ? 'flag' : '',
        cells: [
          r.first ? `<span class="wh-o-ord"><bdi class="l">${k.esc(r.orderNo)}</bdi><button type="button" class="wh-o-x" data-wh-out-drop="${k.esc(r.itemId)}" aria-label="${k.esc(k.t('wh.out.remove'))}" title="${k.esc(k.t('wh.out.remove'))}">✕</button></span>` : '',
          `${k.esc(k.lineName(r.materialId, r.variantId) || '—')}${l && l.code ? `<small>${k.code(l.code)}</small>` : ''}`,
          ...(qty ? [r.qty != null ? k.num(r.qty) : ''] : []),
        ],
      };
    });
    const ready = d.entries.filter((e) => stateOf(e) === 'ok' && !s.chosen.includes(e.itemId));
    return `<div class="wcard wh-o-note">
      <div class="whead"><h2>${k.esc(k.t('wh.out.note'))} ${k.noteNo(no)}</h2>${n ? k.tag(counted(k, orders, 'orders')) : ''}</div>
      ${rows.length ? k.table(cols, body, [k.esc(k.t('wh.out.total')), '', ...(qty ? [k.num(pieces)] : [])])
        : `<p class="muted small" style="margin:0 0 10px">${k.esc(k.t('wh.out.pickHint'))}</p>${ready.length ? `<div class="wacts" style="margin-bottom:10px"><button type="button" class="btn btn-sm" data-wh-out-all>${k.esc(k.t('wh.out.pickAll', { n: k.num(ready.length) }))}</button></div>` : ''}`}
      <div class="fg two" style="margin-top:12px">
        <div><span class="f">${k.esc(k.t('wh.out.by'))}</span><span class="win dim">${k.esc(ME || k.who('owner'))}</span></div>
        <div><span class="f">${k.esc(k.t('wh.out.to'))}</span><span class="win dim">${k.esc(k.t('wh.out.to.packing'))}</span></div>
      </div>
      ${k.rule('✂️', k.esc(k.t('wh.out.packOnly')))}
      <button type="button" class="btn btn-primary btn-block" data-wh-out-save${n ? '' : ' disabled'}>${k.esc(k.t('wh.out.save'))}</button>
      ${s.saved && s.saved.length ? `<div class="rule ok wh-o-saved" style="margin:10px 0 0"><span aria-hidden="true">✓</span><span>${k.esc(k.t('wh.out.saved', { nos: s.saved.map(k.ltr).join(sep(k)) }))}</span></div>` : ''}
      <p class="muted small" style="margin:8px 0 0">${k.esc(k.t('wh.out.cover'))}</p>
    </div>`;
  }
  /** «اتصرف بدون إذن»: marked done with nothing issued; «أكّد». */
  function usedHtml(k, d) {
    const list = (d.out && d.out.usedWithoutNote) || [];
    const may = k.has('wh.issue');
    const rows = list.map((x) => {
      const l0 = (x.lines || [])[0];
      const qty = l0 && l0.qty != null && k.seesQty() ? ` × ${k.num(l0.qty)}` : '';
      const more = (x.lines || []).length > 1 ? `${sep(k)}${k.t('wh.andMore', { n: k.num(x.lines.length - 1) })}` : '';
      const title = `${k.dots([k.esc(x.orderNo || ''), k.esc(l0 ? k.lineName(l0.materialId, l0.variantId) : '')])}${qty}${k.esc(more)}`;
      const w = k.when(x.at);
      // (“Done today 9:50”: the day's word in small letters mid-sentence.)
      const sub = [k.t('wh.out.doneAt', { when: k.ar() ? w : w.replace(/^(Today|Yesterday)\b/, (y) => y.toLowerCase()) }), x.by ? k.t('wh.out.markedBy', { name: k.who(x.by) }) : ''].filter(Boolean).join(sep(k));
      return k.row(k.ico('⚠️', 'red'), `${title}${x.gift ? ` ${k.tag(k.t('wh.out.gift'), 'violet')}` : ''}`, k.esc(sub), may ? `<div class="wacts">${k.btn(k.t('wh.out.confirm'), `data-wh-out-confirm="${k.esc(x.itemId)}"`)}</div>` : '');
    }).join('');
    return `<div class="wcard wh-o-used"><h2>${k.esc(k.t('wh.out.used'))}<small>${k.esc(k.t('wh.out.usedSub'))}</small></h2>
      ${rows ? `<div class="wrows">${rows}</div>` : k.empty(k.t('wh.out.usedNone'))}</div>`;
  }
  /**
   * W-95: the bulk card BLK-…: «صرف مستلزمات إنتاج» (a production supply to a printer or workshop by name), «صرف تغليف»
   * (packaging for us), «رجوع مستلزمات» (what a printer or workshop gives back); the item (picked or scanned), how many;
   * the warning when the shelf has less.
   */
  function bulkHtml(k, d) {
    const s = st(k);
    const b = s.bulk;
    const mode = BULK_MODES.includes(b.mode) ? b.mode : 'house';
    const pick = fromKey(b.key);
    const m = pick ? k.itemOf(pick.materialId) : null;
    const esc = k.esc;
    const houses = (d.out && d.out.houses) || [];
    const holding = housesHolding(d.out);
    const houseList = mode === 'back' ? houses.filter((h) => holding.includes(h.id)) : houses;
    const houseOpts = houseList.map((h) => `<option value="${esc(h.id)}"${h.id === b.houseId ? ' selected' : ''}>${esc(k.tr(h.name) || h.id)}</option>`).join('');
    let opts;
    if (mode === 'back') {
      opts = heldBy(d.out, b.houseId).map((x) => `<option value="${esc(x.key)}"${x.key === b.key ? ' selected' : ''}>${esc(k.lineName(x.materialId, x.variantId))}</option>`).join('');
    } else {
      opts = bulkChoices(k.items(), mode === 'house' ? 'supply' : 'packaging').map((g) => g.lines.map((x) => `<option value="${esc(x.key)}"${x.key === b.key ? ' selected' : ''}>${esc(k.lineName(x.materialId, x.variantId))}</option>`).join('')).join('');
    }
    const tabs = BULK_MODES.map((x) => `<button type="button" class="wchip${x === mode ? ' on' : ''}" data-wh-out-bulkmode="${x}" aria-pressed="${x === mode}">${esc(k.t(`wh.out.mode.${x}`))}</button>`).join('');
    const houseField = mode === 'packing'
      ? `<div><span class="f">${esc(k.t('wh.out.to'))}</span><p class="wh-o-fixed">${esc(k.t('wh.out.to.packing'))}</p></div>`
      : `<div><label class="f" for="wh-o-house">${esc(k.t(mode === 'back' ? 'wh.out.from' : 'wh.out.toHouse'))}</label><select id="wh-o-house" class="wh-o-sel" data-wh-out-bulk="house"><option value="">${esc(k.t('wh.out.pickHouse'))}</option>${houseOpts}</select></div>`;
    const none = mode === 'back' && !holding.length ? k.rule('ⓘ', esc(k.t('wh.out.backNone'))) : '';
    return `<div class="wcard wh-o-bulk">
      <div class="whead"><h2>${esc(k.t(`wh.out.bulk.${mode}`))} ${k.noteNo(nextNo((d.out && d.out.notes) || [], 'BLK'))}<small>${esc(k.t(`wh.out.bulkSub.${mode}`))}</small></h2></div>
      <div class="wchips" role="group" aria-label="${esc(k.t('wh.out.bulk'))}">${tabs}</div>
      ${k.atLine ? k.atLine() : ''}
      ${none}
      <div class="fg">
        ${houseField}
        <div><label class="f" for="wh-o-item">${esc(k.t('wh.out.item'))}</label><div class="wh-o-pick"><select id="wh-o-item" class="wh-o-sel" data-wh-out-bulk="key"><option value="">${esc(k.t('wh.out.pick'))}</option>${opts}</select>${mode === 'back' ? '' : `<button type="button" class="btn wh-o-cam" data-wh-out-scan aria-label="${esc(k.t('wh.out.scan'))}" title="${esc(k.t('wh.out.scan'))}">📷</button>`}</div></div>
        <div><label class="f" for="wh-o-qty">${esc(k.t('wh.out.qty'))}</label><div class="wh-o-qty"><input id="wh-o-qty" class="wh-o-in" type="text" inputmode="decimal" autocomplete="off" dir="auto" data-wh-out-bulk="qty" value="${esc(b.qty)}" placeholder="${esc(k.num(0))}"><span class="u">${esc(k.unit(m && m.unit))}</span></div></div>
      </div>
      <div data-wh-out-bulkmsg>${bulkMsg(k)}</div>
      <p class="wh-o-err" role="alert" data-wh-out-err${s.bulkErr ? '' : ' hidden'}>${esc(s.bulkErr || '')}</p>
      <div class="wacts wh-o-foot"><span class="muted small">${esc(k.t(`wh.out.bulkFoot.${mode}`))}</span><button type="button" class="btn btn-primary" data-wh-out-bulk-go>${esc(k.t(mode === 'back' ? 'wh.out.backGo' : 'wh.out.bulkGo'))}</button></div>
    </div>`;
  }
  /** The line under the bulk form: the shelf and what is left after it, or the warning (issued anyway). */
  function bulkMsg(k) {
    const b = st(k).bulk;
    const pick = fromKey(b.key);
    // (W-95, given back: what the printer or workshop holds of it from us, not our shelf.)
    if (b.mode === 'back') {
      const d = OUT_DATA;
      const x = pick && d ? heldBy(d.out, b.houseId).find((y) => y.key === b.key) : null;
      return x && k.seesQty() ? k.rule('↩', k.esc(k.t('wh.out.backHeld', { n: k.num(x.qty) }))) : '';
    }
    const l = pick ? k.lineOf(k.itemOf(pick.materialId), pick.variantId) : null;
    if (!l || !k.seesQty() || l.shelf == null) return '';
    const q = k.qtyOf(b.qty);
    const x = bulkAfter(l.shelf, q || 0);
    if (x.short) return k.rule('⚠', k.esc(k.t('wh.out.bulkShort', { shelf: k.num(l.shelf), after: k.num(x.after) })), 'warn');
    return k.rule('📦', k.esc(q ? k.t('wh.out.bulkAfter', { shelf: k.num(l.shelf), after: k.num(x.after) }) : k.t('wh.out.shelfOnly', { shelf: k.num(l.shelf) })));
  }
  /** The latest issue and bulk notes (the server's last 200; the newest few here). */
  function latestHtml(k, d) {
    const notes = ((d.out && d.out.notes) || []).slice(0, 8);
    if (!notes.length) return '';
    const qty = k.seesQty();
    const rows = notes.map((n) => {
      const tg = n.ready ? k.tag(k.t('wh.out.readyNote'), 'green') : n.afterUse ? k.tag(k.t('wh.out.afterUse'), 'red') : k.noteTag(n.type);
      const nos = ordersOf(n);
      const ords = nos.length ? `${nos.slice(0, 2).join(sep(k))}${nos.length > 2 ? ` ${k.t('wh.andMore', { n: k.num(nos.length - 2) })}` : ''}` : '';
      const what = n.type === 'bulk' ? k.bulkSaid(n, k.linesSaid(n.lines, 2)) : k.dots([ords, k.linesSaid(n.lines, 2)]);
      const sum = (n.lines || []).reduce((x, l) => x + (Number(l.qty) || 0), 0);
      // (Who took the pieces, under who issued them.)
      const took = n.takenBy ? `<small>${k.esc(k.t('wh.out.tookIt', { name: k.who(n.takenBy) }))}</small>` : '';
      return { cells: [`${k.noteNo(n.no)} ${tg}`, k.esc(what), `${k.esc(k.who(n.by))}${took}`, k.esc(k.when(n.at)), ...(qty ? [`<span class="n">${n.back ? '+' : '−'}${k.num(sum)}</span>`] : [])] };
    });
    return `<div class="wcard wh-o-latest"><div class="whead"><h2>${k.esc(k.t('wh.out.latest'))}</h2><span class="muted small">${k.esc(k.t('wh.out.latestSub'))}</span></div>
      ${k.table([[k.t('wh.col.note')], [k.t('wh.col.what')], [k.t('wh.col.by')], [k.t('wh.col.when')], ...(qty ? [[k.t('wh.col.qty'), 'n']] : [])], rows)}</div>`;
  }

  // ---------- Doing ----------
  /** After a change: the home's numbers (the badges, the shelves) and this part again. */
  async function again(k) {
    try { await k.reloadHome(); } catch (e) { /* the part's own load says it */ }
    await k.refresh();
  }
  let SAVING = false; // (one save at a time: a second click waits for nothing)
  async function saveNote(k, d) {
    if (SAVING) return;
    SAVING = true;
    try { await saveNoteNow(k, d); } finally { SAVING = false; }
  }
  async function saveNoteNow(k, d) {
    const s = st(k);
    const btn = document.querySelector('#wh-root [data-wh-out-save]');
    if (btn) btn.disabled = true;
    const nos = [];
    let failed = false;
    // (One note for all of them, in the note's order (the oldest order first); the server checks every piece before
    // anything changes, and says which order stopped it.)
    const ids = [...new Set(noteRows(s.chosen, d.entries).rows.map((r) => r.itemId))];
    for (const part of chunks(ids)) {
      // (#300: to our packing table, always.)
      const r = await k.send('/api/admin/warehouse/issue', { itemIds: part, to: 'packing' });
      if (!r || !r.note) { failed = true; break; }
      nos.push(r.note.no);
      s.chosen = s.chosen.filter((x) => !part.includes(x));
    }
    s.saved = nos;
    if (nos.length && !failed) k.toast(k.t('wh.out.saved', { nos: nos.map(k.ltr).join(sep(k)) }));
    await again(k);
  }
  /** «استخدم الجاهزة»: asked once, then the ready piece is issued for the order (an OUT note marked ready). */
  async function useReady(itemId, k = K(), entry = null) {
    if (!k) return null;
    const ok = await k.ask({ title: k.t('wh.out.readyAsk', { order: (entry && entry.orderNo) || '' }), note: k.t('wh.out.readyAskNote'), fields: [], ok: k.t('wh.out.useReady') });
    if (!ok) return null;
    const r = await k.send('/api/admin/warehouse/ready', { itemId });
    if (!r || !r.note) return null;
    k.toast(k.t('wh.out.readyDone', { no: r.note.no, order: r.note.orderNo || '' }));
    try { await k.reloadHome(); } catch (e) { /* named next time */ }
    return r.note;
  }
  /** One piece issued now (the production card's «اصرف»): its OUT note, or null after saying why. */
  async function issue(itemId, k = K()) {
    if (!k) return null;
    const r = await k.send('/api/admin/warehouse/issue', { itemId, to: 'packing' });
    if (!r || !r.note) return null;
    k.toast(k.t('wh.out.saved', { nos: k.ltr(r.note.no) }));
    try { await k.reloadHome(); } catch (e) { /* named next time */ }
    return r.note;
  }
  async function bulkGo(k) {
    const s = st(k);
    const b = s.bulk;
    const mode = BULK_MODES.includes(b.mode) ? b.mode : 'house';
    const pick = fromKey(b.key);
    const r = bulkRequest({ mode, houseId: b.houseId, key: b.key, qty: k.qtyOf(b.qty, { min: 0.001 }) });
    if (r.error) {
      s.bulkErr = k.t(r.error);
      const el = document.querySelector('#wh-root [data-wh-out-err]');
      if (el) { el.textContent = s.bulkErr; el.hidden = false; }
      return;
    }
    s.bulkErr = '';
    const ans = await k.send(r.url, { ...r.body, ...(k.placeBody ? k.placeBody() : {}) });
    if (!ans || !ans.note) return;
    const what = k.linesSaid(ans.note.lines, 2) || k.lineName(pick.materialId, pick.variantId);
    const house = b.houseId ? k.placeName(b.houseId) || k.partyName(b.houseId) || '' : '';
    k.toast(k.t(`wh.out.bulkDone.${mode}`, { no: ans.note.no, what, name: house }));
    s.bulk = { mode, houseId: mode === 'packing' ? '' : b.houseId, key: '', qty: '' };
    await again(k);
  }
  /** The bulk form's item picked (from the list or a label): a packaging item turns the form to «صرف تغليف». */
  function pickBulk(k, key) {
    const b = st(k).bulk;
    b.key = key || '';
    const p = fromKey(b.key);
    const kind = p ? (k.itemOf(p.materialId) || {}).kind : '';
    if (p && b.mode !== 'back') b.mode = kind === 'packaging' ? 'packing' : 'house';
    st(k).bulkErr = '';
  }

  async function click(e, k, d) {
    const s = st(k);
    const by = (sel) => e.target.closest(sel);
    let x = by('[data-wh-out-issue]');
    if (x) {
      const id = x.dataset.whOutIssue;
      s.chosen = s.chosen.includes(id) ? s.chosen.filter((y) => y !== id) : [...s.chosen, id];
      s.saved = [];
      k.render();
      return true;
    }
    x = by('[data-wh-out-drop]');
    if (x) { s.chosen = s.chosen.filter((y) => y !== x.dataset.whOutDrop); k.render(); return true; }
    if (by('[data-wh-out-all]')) {
      for (const en of (d && d.entries) || []) if (stateOf(en) === 'ok' && !s.chosen.includes(en.itemId)) s.chosen.push(en.itemId);
      s.saved = [];
      k.render();
      return true;
    }
    if (by('[data-wh-out-more]')) { s.more = true; k.render(); return true; }
    if (by('[data-wh-out-save]')) { if (s.chosen.length) await saveNote(k, d); return true; }
    x = by('[data-wh-out-ready]');
    if (x) {
      const en = ((d && d.entries) || []).find((y) => y.itemId === x.dataset.whOutReady);
      if (await useReady(x.dataset.whOutReady, k, en)) await k.refresh();
      return true;
    }
    x = by('[data-wh-out-confirm]');
    if (x) {
      const r = await k.send('/api/admin/warehouse/issue/confirm', { itemId: x.dataset.whOutConfirm });
      if (r && r.note) { k.toast(k.t('wh.out.confirmed', { no: r.note.no })); await again(k); }
      return true;
    }
    if (by('[data-wh-out-scan]')) {
      const got = await k.scan({ title: k.t('wh.out.scanTitle') });
      if (got) { pickBulk(k, keyOf(got.materialId, got.variantId || '')); k.render(); }
      return true;
    }
    if (by('[data-wh-out-bulk-go]')) { await bulkGo(k); return true; }
    x = by('[data-wh-out-bulkmode]');
    if (x) {
      const mode = x.dataset.whOutBulkmode;
      if (BULK_MODES.includes(mode) && mode !== s.bulk.mode) s.bulk = { mode, houseId: mode === 'packing' ? '' : s.bulk.houseId, key: '', qty: '' };
      s.bulkErr = '';
      k.render();
      return true;
    }
    return false;
  }
  function change(e, k) {
    const s = st(k);
    const t = e.target;
    const f = t.dataset && t.dataset.whOutBulk;
    if (f === 'key') { pickBulk(k, t.value); k.render(); }
    else if (f === 'house') { s.bulk.houseId = t.value; if (s.bulk.mode === 'back') s.bulk.key = ''; k.render(); }
  }
  function input(e, k) {
    if (!(e.target.dataset && e.target.dataset.whOutBulk === 'qty')) return;
    const s = st(k);
    s.bulk.qty = e.target.value;
    s.bulkErr = '';
    const box = document.querySelector('#wh-root [data-wh-out-bulkmsg]');
    if (box) box.innerHTML = bulkMsg(k);
    const err = document.querySelector('#wh-root [data-wh-out-err]');
    if (err) err.hidden = true;
  }
  function keydown(e, k) {
    if (e.key === 'Enter' && e.target.dataset && e.target.dataset.whOutBulk === 'qty') { e.preventDefault(); bulkGo(k); }
  }
  /** Busy (no auto refresh) while pieces are chosen for a note or the bulk form is being filled. */
  function busy(k) {
    const s = st(k);
    return s.chosen.length > 0 || Boolean(s.bulk.key) || Boolean(String(s.bulk.qty || '').trim());
  }

  // ==================== For the production card (js/admin.js) ====================
  /**
   * What the production card needs, loaded once per drawing: { out, ready, entries, house, send, byItem } (GET …/out and
   * …/ready; the warehouse's home too when it was never opened, to name the lines). #300: a made job (`send`) comes before
   * the workshop's blank, so a job that also takes a blank of ours says when that blank isn't on the shelf.
   */
  async function data(k = K()) {
    if (!k) return null;
    if (!k.home()) await k.reloadHome();
    const [out, ready] = await Promise.all([k.api('/api/admin/warehouse/out'), k.api('/api/admin/warehouse/ready').catch(() => ({ items: [] }))]);
    const entries = entriesOf(out, ready);
    const send = sendOf(out, entries);
    const house = houseOf(out, [...entries, ...send]);
    return { out, ready, entries, house, send, byItem: new Map([...entries, ...send, ...house].map((x) => [x.itemId, x])) };
  }
  /** A production list's item (GET /api/admin/queue, or just its id) → its entry: on the warehouse's list, the workshop's blank, or null. */
  function entryFor(item, d) {
    const id = item && typeof item === 'object' ? item.id : item;
    return (id && d && d.byItem && d.byItem.get(id)) || null;
  }
  /** The warehouse line under a piece (wrapped in .whm, so its styles apply on any screen); '' for none. */
  function lineHtml(entry, k = K()) {
    if (!entry || !k) return '';
    // (#215: the line speaks of all the piece's sizes × colours; the production card lists them itself, with their codes.)
    const inner = lineInner(entry, k);
    return inner ? `<div class="whm wh-oline"><div class="wline">${inner}</div></div>` : '';
  }
  /** The card's buttons (data-wh-out-issue / data-wh-out-ready; `click(e)` does them); '' for none or no «wh.issue». */
  function actionsHtml(entry, k = K()) {
    if (!entry || !k) return '';
    const b = buttons(entry, k);
    return b ? `<div class="whm wh-oacts"><div class="wacts">${b}</div></div>` : '';
  }
  /**
   * The production screen's click handler calls this first: a card button outside «المخزن» issues the piece at once
   * («اصرف» / «اصرف برضه») or uses its ready piece. Returns the note (truthy) when it did, false when the click wasn't one.
   */
  async function outsideClick(e, d = null, k = K()) {
    if (!k || !e || !e.target || !e.target.closest || e.target.closest('#wh-root')) return false;
    const a = e.target.closest('[data-wh-out-issue]');
    if (a) return (await issue(a.dataset.whOutIssue, k)) || true;
    const b = e.target.closest('[data-wh-out-ready]');
    if (b) return (await useReady(b.dataset.whOutReady, k, d && d.byItem ? d.byItem.get(b.dataset.whOutReady) : null)) || true;
    return false;
  }
  /** Opens «المخزن» → «صرف» with this piece in the issue note. */
  function openNote(itemId) {
    const k = K();
    if (!k) return;
    k.go('warehouse');
    window.AdminWarehouse.open('out', { pick: itemId });
  }

  if (typeof document !== 'undefined' && window.AdminWarehouse && window.AdminWarehouse.register) {
    window.AdminWarehouse.register('out', {
      load, html, click, change, input, keydown, busy,
      reset() { ME = null; },
    });
  }
  return { helpers, data, entryFor, lineHtml, actionsHtml, click: outsideClick, issue, useReady, openNote };
})();
if (typeof module !== 'undefined') module.exports = window.AdminWarehouseOut;
