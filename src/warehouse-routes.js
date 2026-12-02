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
 */
const crypto = require('crypto');
const finance = require('./finance');
const roles = require('./roles');
const stock = require('./stock');
const wh = require('./warehouse');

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
};
Object.assign(require('./i18n').MESSAGES, WORDS);

/** Quantities and money in the answers (taken out for a person without the tick). */
const QTY_KEYS = new Set(['shelf', 'reserved', 'available', 'atWorkshops', 'byPlace', 'low', 'lowLines', 'lowAt', 'qty', 'left', 'counted', 'diff', 'owed', 'systemBefore', 'lowCount']);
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
  const rowOf = (m) => wh.itemRow(store.db, m, m.productId ? productOf(m.productId) : null);
  const itemFor = (id) => {
    const m = stock.materialOf(store.db, String(id || ''));
    if (!m) throw new HttpError(404, 'materialGone');
    return m;
  };
  const noteRow = (n) => ({ id: n.id, no: n.no, type: n.type, ...(n.opening ? { opening: true } : {}), date: n.date, at: n.at, by: n.by || null, status: n.status, lines: n.lines || [], ...(n.approvedBy ? { approvedBy: n.approvedBy } : {}) });

  // ---------- The warehouse's home and its stock items ----------
  app.get('/api/admin/warehouse', guard, (req, res) => {
    const db = store.db;
    const items = (db.materials || []).map(rowOf);
    const opened = wh.openedIds(db);
    res.json(view(req, {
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
      item: rowOf(m),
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

  // ---------- Approvals (src/app.js APPROVAL_CHECKS): what waits, and Management's card for it ----------
  const lineName = (m, vid, l) => {
    if (!vid) return m.name;
    const g = m.productId ? wh.gridOf(store.db, productOf(m.productId)).find((x) => x.id === vid) : null;
    const part = g ? [g.color && g.color[l], g.size && g.size[l]].filter(Boolean).join(' ') : vid;
    return `${m.name} ${part}`;
  };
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

  return { approvalChecks, view };
}

module.exports = { mount, WORDS, QTY_KEYS, MONEY_KEYS, strip };
