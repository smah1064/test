'use strict';

/**
 * «المخزن» The warehouse's routes (Management's decisions of 2 Dec 2026, #202; docs/warehouse/how-it-works.md §4).
 * Mounted by src/app.js (the `// wh:` wiring) once its helpers exist:
 *
 *   const wh = require('./warehouse-routes').mount(app, deps);
 *   Object.assign(APPROVAL_CHECKS, wh.approvalChecks);
 *
 * deps: { store, guard (requireAdmin), HttpError, express, products () (the catalogue), getProduct (id), parties ()
 * (suppliers and printers & workshops: finance.partiesOf), lockCheck (day) (the books' month lock), whoName (req),
 * isLocked (staff) (a protected Management account, src/owners.js) }.
 *
 * Who may do what: src/roles.js ROUTES and WH_TICKS. Every answer here leaves out the quantities for a person without
 * «يشوف الكميات» (wh.qty) and the money (prices, the stock value, the suppliers' prices) for a person without «يشوف
 * الأسعار وقيمة المخزون» (wh.prices): the storekeeper starts with quantities only (W-14).
 *
 * Stage 1: the warehouse's home and its stock items (GET), adding and changing a stock item and its supply mode,
 * Management's ticks for the storekeeper and the Operations cover, the first count.
 * Stage 2: receipt notes and matching a bill to one (src/wh-receive.js); what paid orders reserve, «مستني الخامة», issue
 * to production and «اتصرف بدون إذن», bulk issue, the «to buy» list (src/wh-issue.js).
 *
 * Stage 2 deps: orders () (store.listOrders), waitsForPayment (order), useArgsOf (order, item) ({ pieces, sides,
 * atHouse }: what an item takes, as when it is done).
 */
const crypto = require('crypto');
const finance = require('./finance');
const roles = require('./roles');
const stock = require('./stock');
const wh = require('./warehouse');
const whIn = require('./wh-receive');
const whOut = require('./wh-issue');

/** The warehouse's server messages, in both languages (added to src/i18n.js MESSAGES when this file loads). */
const WORDS = {
  whItemKind: { en: 'Choose what kind of stock item it is: a blank, a printing supply, packaging or a ready-made piece.', ar: 'اختار نوع الصنف: خامة سادة ولا مستلزمات طباعة ولا تغليف ولا قطعة جاهزة.' },
  whItemMode: { en: 'Choose how we get it: we stock it, bought per order, or the workshop brings it.', ar: 'اختار بنوفّره إزاي: بنخزّنه، ولا بيتشترى مع الطلب، ولا الورشة بتوفّره.' },
  whItemProduct: { en: 'Only a blank or a ready-made piece is linked to a product, and the product must be in the catalogue.', ar: 'الخامة السادة أو القطعة الجاهزة بس هي اللي بتتربط بمنتج، والمنتج لازم يكون في الكتالوج.' },
  whVariant: { en: 'That size and colour isn\'t one of this stock item\'s.', ar: 'المقاس واللون دول مش من مقاسات وألوان الصنف ده.' },
  whNoMode: { en: 'Setting the supply mode is for Management, or for whom it ticks.', ar: 'تحديد طريقة التوفير للإدارة، أو للي الإدارة تعلّم له عليها.' },
  whHasStock: { en: 'This item holds stock per size and colour, so it can\'t be linked to another product. Make a new stock item instead.', ar: 'الصنف ده عليه مخزون بالمقاس واللون، فمينفعش يتربط بمنتج تاني. اعمل صنف جديد بدل كده.' },
  whOpened: { en: 'That stock item already had its first count: count it again from “Counts”.', ar: 'الصنف ده اتعمله الجرد الأول قبل كده: اجرده تاني من «الجرد».' },
  whOpeningEmpty: { en: 'Count at least one stock item.', ar: 'اجرد صنف واحد على الأقل.' },
  whCountAll: { en: 'A first count is a full count: write every size and colour of «{name}», 0 where there is none.', ar: 'الجرد الأول جرد كامل: اكتب كل مقاس ولون من «{name}»، وصفر للي مفيش منه.' },
  whTicks: { en: 'Choose from the list of permissions.', ar: 'اختار من قايمة الصلاحيات.' },
  whCoverRole: { en: 'Only someone in Operations can issue when the storekeeper is away.', ar: 'اللي في التشغيل بس هو اللي يقدر يصرف في غياب أمين المخزن.' },
  // (Stage 2)
  whReceiptParty: { en: 'Choose who the goods came from.', ar: 'اختار البضاعة جاية من مين.' },
  whReceiptBill: { en: 'That bill isn\'t one of this supplier\'s, or it was cancelled.', ar: 'الفاتورة دي مش من فواتير المورد ده، أو اتلغت.' },
  whReceiptEmpty: { en: 'Write at least one line: what arrived and how many.', ar: 'اكتب سطر واحد على الأقل: إيه اللي وصل وكام.' },
  whNotOpened: { en: '«{name}» hasn\'t had its first count yet: count it first, then receive.', ar: '«{name}» لسه ما اتعملوش الجرد الأول: اجرده الأول وبعدين استلم.' },
  whNoEarly: { en: 'Receiving before the bill is entered needs Management\'s tick. Choose the bill, or ask Finance to enter it.', ar: 'الاستلام قبل ما الفاتورة تتسجل محتاج علامة من الإدارة. اختار الفاتورة، أو اطلب من الحسابات تسجلها.' },
  whReceiptGone: { en: 'That receipt note isn\'t there, or it isn\'t this supplier\'s.', ar: 'إذن الاستلام ده مش موجود، أو مش من المورد ده.' },
  whNothingToMatch: { en: 'Nothing to match: the note has no pieces waiting for a bill, or the bill has none of them on the way.', ar: 'مفيش حاجة تتطابق: الإذن مفيهوش حاجة مستنية فاتورة، أو الفاتورة مفيهاش منها حاجة في الطريق.' },
  whItemGone: { en: 'That order item isn\'t there any more.', ar: 'القطعة دي مش موجودة في الطلبات.' },
  whOrderCancelled: { en: 'That order was cancelled: nothing to issue.', ar: 'الطلب ده اتلغى: مفيش حاجة تتصرف.' },
  whNotPaid: { en: 'That order isn\'t paid yet: issue it once it is.', ar: 'الطلب ده لسه ما اتدفعش: اصرفه لما يتدفع.' },
  whIssued: { en: 'Its materials were already issued (or taken when it was done).', ar: 'خاماتها اتصرفت قبل كده (أو اتاخدت لما خلصت).' },
  whNothingToIssue: { en: 'Its product has nothing in stock to issue (no recipe, or the workshop brings it).', ar: 'المنتج بتاعها ملوش حاجة تتصرف من المخزن (من غير مكونات، أو الورشة بتوفّرها).' },
  whNotUsed: { en: 'Nothing was taken for that item without a note.', ar: 'مفيش حاجة اتصرفت للقطعة دي من غير إذن.' },
  whBulkTo: { en: 'Choose where it goes: the printing room or the packing table.', ar: 'اختار رايحة فين: الطباعة ولا التغليف.' },
  whBulkEmpty: { en: 'Write at least one line: what you hand over and how many.', ar: 'اكتب سطر واحد على الأقل: هتسلّم إيه وكام.' },
};
Object.assign(require('./i18n').MESSAGES, WORDS);

/** Quantities and money in the answers (taken out for a person without the tick). */
const QTY_KEYS = new Set(['shelf', 'reserved', 'available', 'atWorkshops', 'byPlace', 'low', 'lowLines', 'lowAt', 'qty', 'left', 'counted', 'diff', 'owed', 'systemBefore', 'lowCount',
  'onTheWay', 'fromBill', 'early', 'noBill', 'billed', 'need', 'short', 'matched']);
const MONEY_KEYS = new Set(['value', 'valueBefore', 'valueAfter', 'stockValue', 'suppliers', 'unitCost', 'owedUnit', 'cost', 'price', 'parts']);
function strip(v, keys, depth = 0) {
  if (depth > 12 || v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map((x) => strip(x, keys, depth + 1));
  const out = {};
  for (const [k, x] of Object.entries(v)) if (!keys.has(k)) out[k] = strip(x, keys, depth + 1);
  return out;
}
const L = (en, ar) => ({ en, ar });
const arNum = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]).replace('.', '٫');

function mount(app, deps) {
  const { store, guard, HttpError, express, products, getProduct, parties, lockCheck, whoName, isLocked } = deps;
  const { orders = () => [], waitsForPayment = () => false, useArgsOf = () => ({ pieces: 1, sides: 0, atHouse: false }) } = deps;
  const day = finance.dayOf; // (Cairo's day, as every money record)
  const productOf = (id) => (id ? getProduct(id) || null : null);
  const perms = (req) => (req.adminWho && req.adminWho.perms) || new Set();
  /** An answer as this person may see it (W-14: the storekeeper starts with quantities only). */
  const view = (req, body) => {
    const p = perms(req);
    let out = body;
    if (!p.has('wh.prices')) out = strip(out, MONEY_KEYS);
    if (!p.has('wh.qty')) out = strip(out, QTY_KEYS);
    return out;
  };
  /** What the screens need to know about the person: their warehouse permissions. */
  const mine = (req) => ({ perms: [...perms(req)].filter((x) => x === 'wh' || x.startsWith('wh.')), storekeeper: Boolean(req.adminWho && (req.adminWho.roles || []).includes('warehouse')) });
  /** Stage 2: the order items to be made (paid, not cancelled, not done), each with what it takes. */
  const openItems = () => {
    const out = [];
    for (const o of orders()) {
      if (o.cancelled || waitsForPayment(o)) continue;
      for (const it of o.items || []) if (it.status === 'queued' || it.status === 'printing') out.push({ order: o, item: it, args: useArgsOf(o, it) });
    }
    return out;
  };
  const reservedNow = () => whOut.reservations(store.db, openItems());
  const rowOf = (m, res = null) => wh.itemRow(store.db, m, m.productId ? productOf(m.productId) : null, { reserved: (res && res.byMaterial.get(m.id)) || {} });
  const itemFor = (id) => {
    const m = stock.materialOf(store.db, String(id || ''));
    if (!m) throw new HttpError(404, 'materialGone');
    return m;
  };
  /** A stock item's line in words: «تيشيرت سادة أبيض M». */
  const lineName = (m, vid, l) => {
    if (!vid) return m.name;
    const g = m.productId ? wh.gridOf(store.db, productOf(m.productId)).find((x) => x.id === vid) : null;
    const part = g ? [g.color && g.color[l], g.size && g.size[l]].filter(Boolean).join(' ') : vid;
    return `${m.name} ${part}`;
  };
  const NOTE_MORE = ['itemId', 'orderNo', 'to', 'afterUse', 'usedAt', 'partyId', 'billId', 'note'];
  const noteRow = (n) => ({ id: n.id, no: n.no, type: n.type, ...(n.opening ? { opening: true } : {}), date: n.date, at: n.at, by: n.by || null, status: n.status, lines: n.lines || [], ...(n.approvedBy ? { approvedBy: n.approvedBy } : {}),
    ...Object.fromEntries(NOTE_MORE.filter((k) => n[k] !== undefined && n[k] !== null && n[k] !== '').map((k) => [k, n[k]])) });

  // ---------- The warehouse's home and its stock items ----------
  app.get('/api/admin/warehouse', guard, (req, res) => {
    const db = store.db;
    const held = reservedNow();
    const items = (db.materials || []).map((m) => rowOf(m, held));
    const opened = wh.openedIds(db);
    res.json(view(req, {
      // (Stage 2: today's to-dos on the home screen.)
      todo: {
        toReceive: whIn.toReceive(db).length, waitingBill: whIn.waitingNotes(db).length,
        toIssue: held.items.length, usedWithoutNote: whOut.usedWithoutNote(db).length,
        waitingStock: whOut.waitingItems(db, held).size, toBuy: whOut.toBuy(db, items, held).length,
      },
      me: mine(req),
      kinds: wh.KINDS, modes: wh.MODES, units: stock.UNITS,
      places: wh.placesOf(db, parties()),
      items,
      low: items.filter((i) => !i.archived).flatMap((i) => i.lines.filter((l) => l.low).map((l) => ({ materialId: i.id, variantId: l.id }))),
      // (The first count, W-17: which stock items have started from real numbers.)
      opening: { opened: [...opened], toCount: items.filter((i) => !i.archived && !opened.has(i.id)).map((i) => i.id), notes: (db.stockNotes || []).filter((n) => n.type === 'count' && n.opening).map((n) => ({ id: n.id, no: n.no, date: n.date, at: n.at, by: n.by || null, lines: (n.lines || []).length })) },
      products: products().filter((p) => p && p.status !== 'removed').map((p) => ({ id: p.id, name: p.name, lines: wh.gridOf(db, p).length })),
      parties: parties().filter((p) => !p.archived && !p.gone).map((p) => ({ id: p.id, name: p.name, kind: p.kind })),
    }));
  });
  app.get('/api/admin/warehouse/items/:id', guard, (req, res) => {
    const m = itemFor(req.params.id);
    const db = store.db;
    const mine2 = (x) => x.materialId === m.id;
    res.json(view(req, {
      me: mine(req),
      item: rowOf(m, reservedNow()),
      grid: m.productId ? wh.gridOf(db, productOf(m.productId)) : [],
      moves: (db.stockMoves || []).filter(mine2).slice(-300).reverse(),
      // (Which bill a lot came from: with the money only.)
      lots: (db.stockLots || []).filter(mine2).slice(-300).reverse().map((l) => ({ id: l.id, qty: l.qty, left: l.left, unitCost: l.unitCost, date: l.date, source: l.source, variantId: stock.variantOf(l), placeId: stock.placeOf(l), ...(l.void || l.voided ? { void: true } : {}), ...(perms(req).has('wh.prices') && l.billId ? { billId: l.billId } : {}) })),
      counts: (db.stockCounts || []).filter(mine2).slice(-100).reverse(),
      notes: (db.stockNotes || []).filter((n) => (n.lines || []).some(mine2)).slice(-100).reverse().map(noteRow),
    }));
  });

  // ---------- Adding and changing a stock item ----------
  /** Saved from what was sent; the prices kept as they are for a person who can't see them, the mode for one who can't set it. */
  const saveItem = (req, cur, body) => {
    const p = perms(req);
    const b = { ...(body || {}) };
    // (Without «يشوف الأسعار» the suppliers' prices are not theirs to see or change: kept as they are.)
    if (!p.has('wh.prices')) b.suppliers = cur ? cur.suppliers || [] : [];
    const { item, error } = wh.cleanItem(store.db, b, { parties: parties(), products: products(), cur });
    if (error) throw new HttpError(400, error);
    // (The supply mode is Management's, or whom it ticks (W-14): a new item starts as «بنخزّنه» without it.)
    if (!p.has('wh.mode') && wh.modesOf(cur || {}) !== wh.modesOf(item)) throw new HttpError(403, 'whNoMode');
    if (wh.relinkBlocked(store.db, cur, item)) throw new HttpError(409, 'whHasStock');
    return store.mutate((db) => {
      db.materials ||= [];
      if (db.materials.some((m) => m.id !== (cur && cur.id) && !m.archived && m.name.toLowerCase() === item.name.toLowerCase())) throw new HttpError(409, 'materialExists');
      if (cur) {
        const i = db.materials.findIndex((m) => m.id === cur.id);
        if (i < 0) throw new HttpError(404, 'materialGone');
        db.materials[i] = { ...item, id: cur.id, createdAt: cur.createdAt, updatedAt: new Date().toISOString() };
        return db.materials[i];
      }
      if (db.materials.length >= 2000) throw new HttpError(400, 'tooMany');
      const m = { id: crypto.randomUUID(), ...item, createdAt: new Date().toISOString() };
      db.materials.push(m);
      return m;
    });
  };
  const kindWord = { blank: L('blank', 'خامة سادة'), supply: L('printing supply', 'مستلزمات طباعة'), packaging: L('packaging', 'تغليف'), ready: L('ready-made', 'جاهز') };
  app.post('/api/admin/warehouse/items', guard, express.json({ limit: '16kb' }), (req, res) => {
    const m = saveItem(req, null, req.body);
    res.locals.summary = L(`New stock item: ${m.name} (${kindWord[m.kind].en})`, `صنف جديد: ${m.name} (${kindWord[m.kind].ar})`);
    res.status(201).json(view(req, { item: rowOf(m) }));
  });
  app.put('/api/admin/warehouse/items/:id', guard, express.json({ limit: '16kb' }), (req, res) => {
    const cur = itemFor(req.params.id);
    const m = saveItem(req, cur, req.body);
    res.locals.summary = L(`Stock item details: ${m.name}`, `بيانات صنف: ${m.name}`);
    res.json(view(req, { item: rowOf(m) }));
  });
  // The supply mode alone (W-5), for whom Management ticks «يحدد طريقة التوفير»: { mode?, variants?: [{ id, mode }] }
  // (`variants`: every size × colour with a mode of its own; one left out follows the item's mode).
  const modeWord = { stock: L('we stock it', 'بنخزّنه'), perOrder: L('bought per order', 'بيتشترى مع الطلب'), house: L('the workshop brings it', 'الورشة بتوفّره') };
  app.put('/api/admin/warehouse/items/:id/modes', guard, express.json({ limit: '16kb' }), (req, res) => {
    const cur = itemFor(req.params.id);
    const b = req.body || {};
    if (b.variants !== undefined && !Array.isArray(b.variants)) throw new HttpError(400, 'whVariant');
    const sent = new Map((b.variants || []).map((v) => [v && v.id, v && v.mode]));
    const variants = (cur.variants || []).map((v) => ({ id: v.id, ...(v.lowAt != null ? { lowAt: v.lowAt } : {}), ...(b.variants === undefined ? (v.mode ? { mode: v.mode } : {}) : sent.has(v.id) ? { mode: sent.get(v.id) } : {}) }));
    for (const id of sent.keys()) if (!variants.some((v) => v.id === id)) throw new HttpError(400, 'whVariant');
    const m = saveItem(req, cur, { ...cur, suppliers: cur.suppliers || [], mode: b.mode === undefined ? cur.mode || 'stock' : b.mode, variants });
    res.locals.summary = L(`Supply mode of ${m.name}: ${modeWord[wh.modeOf(m)].en}${(m.variants || []).some((v) => v.mode) ? ' (some sizes and colours differ)' : ''}`, `طريقة توفير ${m.name}: ${modeWord[wh.modeOf(m)].ar}${(m.variants || []).some((v) => v.mode) ? ' (فيه مقاسات وألوان مختلفة)' : ''}`);
    res.json(view(req, { item: rowOf(m) }));
  });

  // ---------- Management's ticks for the storekeeper (W-14) and the Operations cover (W-15) ----------
  const ticksAnswer = () => {
    const db = store.db;
    const on = new Set(roles.warehouseTicks(db.rolePerms));
    const staff = (db.staff || []).filter((u) => u.active !== false);
    return {
      ticks: roles.WH_TICKS.map((t) => ({ id: t.id, name: t.name, start: t.start, on: on.has(t.id), ...(t.flag ? { flag: true } : {}) })),
      saved: Boolean(db.rolePerms && Array.isArray(db.rolePerms.warehouse)),
      storekeepers: staff.filter((u) => roles.rolesOf(u).includes('warehouse')).map((u) => ({ id: u.id, name: u.name || u.username })),
      // (The Operations people Management may tick to issue when the storekeeper is away.)
      cover: staff.filter((u) => roles.rolesOf(u).includes('operations') && !roles.rolesOf(u).includes('owner')).map((u) => ({ id: u.id, name: u.name || u.username, issue: (u.extraPerms || []).includes('wh.issue') })),
    };
  };
  app.get('/api/admin/warehouse/ticks', guard, (req, res) => res.json(ticksAnswer()));
  app.put('/api/admin/warehouse/ticks', guard, express.json({ limit: '2kb' }), (req, res) => {
    const on = (req.body || {}).on;
    const ids = roles.WH_TICKS.map((t) => t.id);
    if (!Array.isArray(on) || on.length > ids.length || !on.every((x) => ids.includes(x)) || new Set(on).size !== on.length) throw new HttpError(400, 'whTicks');
    const before = new Set(roles.warehouseTicks(store.db.rolePerms));
    store.mutate((db) => { db.rolePerms = { ...(db.rolePerms || {}), warehouse: ids.filter((x) => on.includes(x)) }; });
    const name = (id, l) => roles.WH_TICKS.find((t) => t.id === id).name[l];
    const added = ids.filter((x) => on.includes(x) && !before.has(x));
    const removed = ids.filter((x) => !on.includes(x) && before.has(x));
    const said = (l) => [added.length ? `${l === 'ar' ? 'علّم على' : 'ticked'} ${added.map((x) => name(x, l)).join(l === 'ar' ? '، ' : ', ')}` : '', removed.length ? `${l === 'ar' ? 'شال' : 'unticked'} ${removed.map((x) => name(x, l)).join(l === 'ar' ? '، ' : ', ')}` : ''].filter(Boolean).join(l === 'ar' ? '؛ ' : '; ') || (l === 'ar' ? 'من غير تغيير' : 'no change');
    res.locals.summary = L(`The storekeeper's permissions: ${said('en')}`, `صلاحيات أمين المخزن: ${said('ar')}`);
    res.json(ticksAnswer());
  });
  app.put('/api/admin/warehouse/cover/:staffId', guard, express.json({ limit: '1kb' }), (req, res) => {
    const b = req.body || {};
    if (typeof b.issue !== 'boolean') throw new HttpError(400, 'badRequest');
    const u = store.mutate((db) => {
      const x = (db.staff || []).find((y) => y.id === req.params.staffId);
      if (!x) throw new HttpError(404, 'notFound');
      // (A protected Management account is never changed from the dashboard: Management's rule, 30 Nov 2026.)
      if (isLocked(x)) throw new HttpError(403, 'staffProtected');
      if (!roles.rolesOf(x).includes('operations') || roles.rolesOf(x).includes('owner')) throw new HttpError(400, 'whCoverRole');
      const rest = (x.extraPerms || []).filter((p) => p !== 'wh.issue');
      if (b.issue) x.extraPerms = [...rest, 'wh.issue'];
      else if (rest.length) x.extraPerms = rest;
      else delete x.extraPerms;
      return x;
    });
    const who = u.name || u.username;
    res.locals.summary = b.issue ? L(`${who} may issue when the storekeeper is away`, `${who} يقدر يصرف في غياب أمين المخزن`) : L(`${who} no longer issues for the storekeeper`, `${who} مبقاش يصرف بدل أمين المخزن`);
    res.json(ticksAnswer());
  });

  // ---------- The first count (W-17) ----------
  const openingPlan = (req) => {
    const r = wh.cleanOpening(store.db, req.body, { productOf });
    if (r.error) throw new HttpError(r.error === 'materialGone' ? 404 : 400, r.error, r.params || {});
    return r;
  };
  const openingSaid = (n) => {
    const items = new Set(n.lines.map((l) => l.materialId)).size;
    return L(`The first count ${n.no}: ${items} stock item${items === 1 ? '' : 's'}, ${n.lines.length} line${n.lines.length === 1 ? '' : 's'}`, `الجرد الأول ${n.no}: ${arNum(items)} صنف، ${arNum(n.lines.length)} سطر`);
  };
  const doOpening = (req) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const r = wh.cleanOpening(db, req.body, { productOf });
      if (r.error) throw new HttpError(r.error === 'materialGone' ? 404 : 400, r.error, r.params || {});
      const w = req.adminWho || {};
      // (Approved by Management: who approved it, kept on the note; signed in with the shared password, 'owner'.)
      return wh.applyOpening(db, r.lines, { date, at, by: whoName(req), newId: () => crypto.randomUUID(), productOf, approvedBy: w.approvalId ? String(w.approvedBy || 'owner') : null });
    });
    req.res.locals.summary = openingSaid(n);
    return { note: noteRow(n) };
  };
  app.post('/api/admin/warehouse/opening', guard, express.json({ limit: '64kb' }), (req, res) => res.json(view(req, doOpening(req))));


  // ---------- Stage 2: receiving (src/wh-receive.js) ----------
  const partyName = (id) => { const p = parties().find((x) => x.id === id); return p ? (typeof p.name === 'object' ? p.name : { en: p.name, ar: p.name }) : { en: id || '', ar: id || '' }; };
  const linesSaid = (lines, l) => {
    const head = lines.slice(0, 3).map((x) => { const m = stock.materialOf(store.db, x.materialId); return `${m ? lineName(m, x.variantId, l) : x.materialId}: ${l === 'ar' ? arNum(x.qty) : x.qty}`; }).join(l === 'ar' ? '، ' : ', ');
    return `${head}${lines.length > 3 ? '…' : ''}`;
  };
  const billRow = (b) => ({ ...b, partyName: partyName(b.partyId) });
  app.get('/api/admin/warehouse/receipts', guard, (req, res) => {
    const db = store.db;
    const notes = (db.stockNotes || []).filter((n) => n.type === 'receipt');
    res.json(view(req, {
      me: mine(req),
      notes: notes.slice(-200).reverse().map((n) => ({ ...whIn.receiptView(db, n), partyName: partyName(n.partyId) })),
      toReceive: whIn.toReceive(db).map(billRow),
      waitingBill: whIn.waitingNotes(db).map((n) => ({ ...n, partyName: partyName(n.partyId) })),
      // (The bills a note may be counted against: this supplier's with pieces still on the way.)
      parties: parties().filter((p) => !p.archived && !p.gone).map((p) => ({ id: p.id, name: p.name, kind: p.kind })),
    }));
  });
  app.post('/api/admin/warehouse/receipts', guard, express.json({ limit: '64kb' }), (req, res) => {
    const b = req.body || {};
    // (Goods before their bill: only with Management's tick «يستلم قبل ما الفاتورة تتسجل», W-14.)
    if (!b.billId && !perms(req).has('wh.receiveEarly')) throw new HttpError(403, 'whNoEarly');
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const r = whIn.cleanReceipt(db, b, { parties: parties(), productOf });
      if (r.error) throw new HttpError(r.error === 'materialGone' ? 404 : 400, r.error, r.params || {});
      return whIn.applyReceipt(db, { ...r, date, at, by: whoName(req), newId: () => crypto.randomUUID() });
    });
    const early = n.lines.reduce((x, l) => x + l.early, 0);
    const who = partyName(n.partyId);
    res.locals.summary = L(`Goods received ${n.no} from ${who.en}${early > 0 ? ` (${early} with no bill yet)` : ''}: ${linesSaid(n.lines, 'en')}`, `استلام بضاعة ${n.no} من ${who.ar}${early > 0 ? ` (${arNum(early)} من غير فاتورة لسه)` : ''}: ${linesSaid(n.lines, 'ar')}`);
    res.status(201).json(view(req, { note: { ...whIn.receiptView(store.db, n), partyName: who } }));
  });
  // A receipt note's pieces with no bill matched to Finance's bill (the same supplier's): { billId }.
  app.post('/api/admin/warehouse/receipts/:id/match', guard, express.json({ limit: '1kb' }), (req, res) => {
    const at = new Date().toISOString();
    const out = store.mutate((db) => {
      const note = whIn.noteOf(db, req.params.id);
      if (!note) throw new HttpError(404, 'whReceiptGone');
      const bill = (db.bills || []).find((x) => x.id === (req.body || {}).billId && !x.void);
      if (!bill || bill.partyId !== note.partyId) throw new HttpError(400, 'whReceiptBill');
      // (2120 is cleared on the later of the bill's day and the note's, or today when that month is locked.)
      let date = bill.date > note.date ? bill.date : note.date;
      try { lockCheck(date); } catch { date = day(at); }
      const matched = whIn.matchNote(db, note, bill, { date, at, newId: () => crypto.randomUUID() });
      if (!matched.length) throw new HttpError(409, 'whNothingToMatch');
      return { note, bill, matched };
    });
    const who = partyName(out.note.partyId);
    const q = out.matched.reduce((x, l) => x + l.qty, 0);
    res.locals.summary = L(`Bill ${out.bill.no || ''} from ${who.en} matched to ${out.note.no}: ${q} piece${q === 1 ? '' : 's'}`, `فاتورة ${out.bill.no || ''} من ${who.ar} اتطابقت مع ${out.note.no}: ${arNum(q)} قطعة`);
    res.json(view(req, { note: { ...whIn.receiptView(store.db, out.note), partyName: who }, matched: out.matched }));
  });

  // ---------- Stage 2: stock out (src/wh-issue.js) ----------
  const itemName = (o, it) => (it.productName && typeof it.productName === 'object' ? it.productName : { en: String(it.productName || it.productId || ''), ar: String(it.productName || it.productId || '') });
  app.get('/api/admin/warehouse/out', guard, (req, res) => {
    const db = store.db;
    const held = reservedNow();
    const waiting = whOut.waitingItems(db, held);
    res.json(view(req, {
      me: mine(req),
      // (Paid items not issued yet, oldest order first; «مستني الخامة» when their share isn't on the shelf.)
      toIssue: held.items.map((x) => ({ itemId: x.item.id, orderNo: x.order.number, orderedAt: x.order.createdAt, status: x.item.status, productName: itemName(x.order, x.item), lines: x.lines.map((l) => ({ materialId: l.materialId, variantId: typeof l.variantId === 'string' ? l.variantId : '', qty: l.qty })), ...(waiting.has(x.item.id) ? { waiting: waiting.get(x.item.id) } : {}) })),
      usedWithoutNote: whOut.usedWithoutNote(db),
      notes: (db.stockNotes || []).filter((n) => n.type === 'issue' || n.type === 'bulk').slice(-200).reverse().map(noteRow),
      bulkTo: whOut.BULK_TO,
    }));
  });
  const openItemFor = (itemId) => {
    const f = store.findItem(String(itemId || ''));
    if (!f) throw new HttpError(404, 'whItemGone');
    if (f.order.cancelled) throw new HttpError(409, 'whOrderCancelled');
    if (waitsForPayment(f.order)) throw new HttpError(409, 'whNotPaid');
    return f;
  };
  // Issue to production «إذن صرف»: { itemId } (from the production card or the warehouse's list).
  app.post('/api/admin/warehouse/issue', guard, express.json({ limit: '1kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const f = openItemFor((req.body || {}).itemId);
    const r = store.mutate((db) => {
      const x = whOut.issueItem(db, { order: f.order, item: f.item, args: useArgsOf(f.order, f.item), date, at, by: whoName(req), newId: () => crypto.randomUUID() });
      if (x.error) throw new HttpError(409, x.error);
      return x;
    });
    res.locals.summary = L(`Issued ${r.note.no} for order ${f.order.number}: ${linesSaid(r.note.lines, 'en')}`, `إذن صرف ${r.note.no} لطلب ${f.order.number}: ${linesSaid(r.note.lines, 'ar')}`);
    res.status(201).json(view(req, { note: noteRow(r.note) }));
  });
  // «اتصرف بدون إذن» confirmed by the storekeeper: { itemId }.
  app.post('/api/admin/warehouse/issue/confirm', guard, express.json({ limit: '1kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => whOut.confirmUsed(db, String((req.body || {}).itemId || ''), { date, at, by: whoName(req), newId: () => crypto.randomUUID() }));
    if (!n) throw new HttpError(404, 'whNotUsed');
    res.locals.summary = L(`Confirmed ${n.no}: order ${n.orderNo} took its materials without a note`, `أكّد ${n.no}: طلب ${n.orderNo} اتصرفت خاماته من غير إذن`);
    res.json(view(req, { note: noteRow(n) }));
  });
  // Bulk issue «صرف للتشغيل»: { to: 'printing'|'packing', lines: [{ materialId, variantId, qty }], note? }.
  const toWord = { printing: L('the printing room', 'الطباعة'), packing: L('the packing table', 'التغليف') };
  app.post('/api/admin/warehouse/bulk', guard, express.json({ limit: '16kb' }), (req, res) => {
    const at = new Date().toISOString();
    const date = day(at);
    lockCheck(date);
    const n = store.mutate((db) => {
      const r = whOut.cleanBulk(db, req.body, { productOf });
      if (r.error) throw new HttpError(r.error === 'materialGone' ? 404 : 400, r.error);
      return whOut.applyBulk(db, { ...r, date, at, by: whoName(req), newId: () => crypto.randomUUID() });
    });
    res.locals.summary = L(`Bulk issue ${n.no} to ${toWord[n.to].en}: ${linesSaid(n.lines, 'en')}`, `صرف للتشغيل ${n.no} لـ${toWord[n.to].ar}: ${linesSaid(n.lines, 'ar')}`);
    res.status(201).json(view(req, { note: noteRow(n) }));
  });
  // «قائمة الشراء»: what to buy, grouped by the usual supplier.
  app.get('/api/admin/warehouse/tobuy', guard, (req, res) => {
    const db = store.db;
    const held = reservedNow();
    const rows = (db.materials || []).map((m) => rowOf(m, held));
    const lines = whOut.toBuy(db, rows, held);
    const groups = new Map();
    for (const l of lines) {
      const k = l.partyId || '';
      if (!groups.has(k)) groups.set(k, { partyId: l.partyId || null, partyName: l.partyId ? partyName(l.partyId) : null, lines: [] });
      groups.get(k).lines.push(l);
    }
    res.json(view(req, { me: mine(req), lines, bySupplier: [...groups.values()], items: rows.map((r) => ({ id: r.id, name: r.name, unit: r.unit, productName: r.productName || null, lines: r.lines.map((x) => ({ id: x.id, code: x.code || '', color: x.color || null, size: x.size || null })) })) }));
  });
  /** «مستني الخامة» for the production cards (src/app.js, wh: wiring): Map(itemId → [{ materialId, variantId, short }]). */
  const waitingMap = () => whOut.waitingItems(store.db, reservedNow());

  // ---------- Approvals (src/app.js APPROVAL_CHECKS): what waits, and Management's card for it ----------
  const approvalChecks = {
    // The first count by a storekeeper whose «فرق الجرد محتاج موافقة» is ticked waits for Management, with each item's
    // count and what the system had; anyone else's is saved at once.
    'POST /api/admin/warehouse/opening': (req) => {
      const plan = openingPlan(req);
      if (!perms(req).has('wh.countNeedsOk')) return { answer: view(req, doOpening(req)) };
      const rows = plan.items.map((m) => {
        const counted = plan.lines.filter((x) => x.materialId === m.id).reduce((n, x) => n + x.counted, 0);
        const had = stock.stockOf(store.db, m.id, { placeId: wh.MAIN }).qty;
        return { field: { en: m.name, ar: m.name }, value: { en: `counted ${Math.round(counted * 1000) / 1000} (the system had ${had})`, ar: `اتجرد ${arNum(Math.round(counted * 1000) / 1000)} (السيستم كان فيه ${arNum(had)})` } };
      });
      const short = plan.lines.slice(0, 3).map((x) => [x, stock.materialOf(store.db, x.materialId)]);
      return {
        about: L(`${plan.items.length} stock item${plan.items.length === 1 ? '' : 's'}, ${plan.lines.length} line${plan.lines.length === 1 ? '' : 's'} (${short.map(([x, m]) => `${lineName(m, x.variantId, 'en')}: ${x.counted}`).join(', ')}${plan.lines.length > 3 ? '…' : ''})`,
          `${arNum(plan.items.length)} صنف، ${arNum(plan.lines.length)} سطر (${short.map(([x, m]) => `${lineName(m, x.variantId, 'ar')}: ${arNum(x.counted)}`).join('، ')}${plan.lines.length > 3 ? '…' : ''})`),
        changes: rows,
      };
    },
  };

  return { approvalChecks, view, waitingMap };
}

module.exports = { mount, WORDS, QTY_KEYS, MONEY_KEYS, strip };
