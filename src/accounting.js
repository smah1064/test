'use strict';

/**
 * Prices, costs and the money report for the admin's Accounts panel.
 *
 *  - Prices: the shop owner can change a product's price, its extra-side
 *    price and each size's surcharge. Changes are kept in the data file
 *    (db.pricing) and laid over the defaults in src/products.js, so every
 *    page and the order total use them right away. Small packs (sizes
 *    marked `smallPack`: 1, 10, 25 copies…) keep their share of the
 *    product's price when the owner changes it, unless the owner set the
 *    pack's own price: that is kept as the pack's final price (`packs`),
 *    whatever the product's price does.
 *  - Costs (db.costs), per product: blank item cost (plus extra per size,
 *    which can be negative: a single copy needs less than a whole pack),
 *    printing cost for the first side and for each extra side, packaging /
 *    other cost per item.
 *  - Each new order item keeps a copy of its cost at the time of the order,
 *    so later cost changes do not rewrite history. The admin can correct
 *    the real cost of any item and the real shipping cost of any order.
 *  - Expenses (db.expenses): rent, ads, salaries… for net profit.
 */
const DAY_FMT = new Intl.DateTimeFormat('en-CA', { timeZone: process.env.SHOP_TIMEZONE || 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
/** YYYY-MM-DD in the shop's time zone (expense dates are already plain days). */
const localDay = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : DAY_FMT.format(new Date(iso)));
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const money = (v, { min = 0, max = 1e7 } = {}) => {
  if (v === '' || v === null || v === undefined) return null;
  // A number, or a number written as text: nothing else (a list or true is not a cost).
  if (typeof v !== 'number' && typeof v !== 'string') return undefined;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) return undefined; // invalid
  return round2(n);
};

// ---------- Prices ----------
// Shared with the admin's price screens (they warn about the same packs before saving).
const packPrices = require('../public/js/pack-prices.js');
const finishWork = require('./finish-work'); // (#340 F3 e: an item's passes, for its cost box)
let defaults = null;
/** Remember the built-in prices; give each product its own size objects so prices can differ. */
function initPricing(products, extraSideDefault) {
  if (defaults) return;
  defaults = {};
  for (const p of products) {
    p.sizes = p.sizes.map((s) => ({ ...s }));
    defaults[p.id] = {
      basePrice: p.basePrice,
      extraSidePrice: p.extraSidePrice != null ? p.extraSidePrice : extraSideDefault,
      hadExtra: p.extraSidePrice != null,
      sizes: Object.fromEntries(p.sizes.map((s) => [s.id, s.surcharge || 0])),
    };
  }
}

let appliedKey = null;
/**
 * After the product manager changed the catalogue (src/catalog.js): products and sizes
 * added since start get their own built-in prices, and the saved prices are laid over again.
 */
function catalogChanged(products, extraSideDefault) {
  appliedKey = null;
  for (const p of products) {
    p.sizes = p.sizes.map((s) => ({ ...s }));
    const d = defaults[p.id];
    if (!d) {
      defaults[p.id] = {
        basePrice: p.basePrice,
        extraSidePrice: p.extraSidePrice != null ? p.extraSidePrice : extraSideDefault,
        hadExtra: p.extraSidePrice != null,
        sizes: Object.fromEntries(p.sizes.map((s) => [s.id, s.surcharge || 0])),
      };
      continue;
    }
    // Sizes the manager added: their own price is the built-in one.
    for (const s of p.sizes) if (d.sizes[s.id] === undefined || s.added) d.sizes[s.id] = s.surcharge || 0;
  }
}
/**
 * A small pack's surcharge when the product costs `base` (sizes marked `smallPack` in src/products.js,
 * e.g. 1, 10 or 25 copies under the usual smallest pack). The pack keeps its share of the product's
 * price as written (a 1-copy brochure is 25 of 500, so 5%): at another price it costs that share of it,
 * in whole pounds and never under 1 EGP. A fixed amount off would make it free or negative once the
 * owner lowers the price. At the built-in price it is exactly as written.
 */
function packSurcharge(d, sizeId, base) {
  const written = d.sizes[sizeId] || 0;
  if (base === d.basePrice || !(d.basePrice > 0)) return written;
  const price = Math.max(1, Math.round((base * (d.basePrice + written)) / d.basePrice));
  return round2(price - base);
}

/**
 * The owner's own price for a small pack in a product's saved prices `o`, or null when the pack follows
 * the product's price. It is saved as the pack's final price (`packs: { sizeId: EGP }`), so it stays the
 * same whatever the product's price does.
 * Prices saved before kept it in `sizes`, as an amount added to the product's price. That amount was
 * always saved in the same record as the product's price it was written against (both admin screens save
 * the product's whole row at once; a record without `basePrice` was saved at the built-in price), so it is
 * read at that price: the pack keeps exactly the price the shop was charging for it, and is written as
 * its own final price the next time the product's prices are saved.
 */
function ownPackPrice(o, d, sizeId) {
  if (o.packs && o.packs[sizeId] != null) return o.packs[sizeId];
  if (o.sizes && o.sizes[sizeId] != null) return round2((o.basePrice != null ? o.basePrice : d.basePrice) + o.sizes[sizeId]);
  return null;
}

/**
 * Lay the saved prices over the defaults (cheap when nothing changed). A small pack with the owner's own
 * price gets `ownPrice: true` on its size, so the admin's product page can show that it keeps its price
 * when the product's price changes (and cleanPricing keeps it when the pack is saved as shown).
 */
function applyPricing(products, pricing) {
  const key = JSON.stringify(pricing || {});
  if (key === appliedKey) return false;
  appliedKey = key;
  for (const p of products) {
    const d = defaults[p.id];
    if (!d) continue;
    const o = (pricing && pricing[p.id]) || {};
    p.basePrice = o.basePrice != null ? o.basePrice : d.basePrice;
    if (o.extraSidePrice != null) p.extraSidePrice = o.extraSidePrice;
    else if (d.hadExtra) p.extraSidePrice = d.extraSidePrice;
    else delete p.extraSidePrice;
    for (const s of p.sizes) {
      if (!s.smallPack) {
        s.surcharge = o.sizes && o.sizes[s.id] != null ? o.sizes[s.id] : d.sizes[s.id];
        continue;
      }
      // Small packs: the owner's own price for the pack wins whatever the product's price, else the pack
      // keeps its share of the product's price (so /api/products, the cart, orders and the admin all see
      // the same amount); either way the pack never sells under 1 EGP.
      const own = ownPackPrice(o, d, s.id);
      if (own != null) {
        s.surcharge = round2(Math.max(1, own) - p.basePrice);
        s.ownPrice = true;
      } else {
        s.surcharge = Math.max(packSurcharge(d, s.id, p.basePrice), round2(1 - p.basePrice));
        delete s.ownPrice;
      }
    }
  }
  return true;
}

/** Check a price change from the admin; returns { pricing } (the product's override) or { error }. */
function cleanPricing(product, body) {
  const d = defaults[product.id];
  const out = {};
  const base = money(body.basePrice, { min: 1 });
  if (base === undefined) return { error: 'badPrice' };
  if (base !== null && base !== d.basePrice) out.basePrice = base;
  const extra = money(body.extraSidePrice);
  if (extra === undefined) return { error: 'badPrice' };
  if (extra !== null && extra !== d.extraSidePrice) out.extraSidePrice = extra;
  const finalBase = out.basePrice != null ? out.basePrice : d.basePrice;
  const sizes = {};
  const packs = {};
  for (const s of product.sizes) {
    const v = money(body.sizes && body.sizes[s.id], { min: -1e6 });
    if (v === undefined) return { error: 'badPrice' };
    if (v === null) continue; // emptied: back to the built-in price (a small pack follows the product's price)
    if (!s.smallPack) {
      if (v !== d.sizes[s.id]) sizes[s.id] = v;
      continue;
    }
    // Small packs. The admin sends every size as it shows it, as an amount added to the product's price
    // (`product` carries the prices as they stand now). Left as shown, a pack stays as it is: its own
    // price stays that price (whatever product price is being saved), and a pack that follows the
    // product's price keeps following it.
    if (v === s.surcharge) {
      if (s.ownPrice) packs[s.id] = round2(product.basePrice + s.surcharge);
      continue;
    }
    // Changed: the amount is read against the price being saved. The pack's share of that price is no
    // price of its own; any other amount makes the pack's own price, which is its final price.
    if (v === packSurcharge(d, s.id, finalBase)) continue;
    const own = round2(finalBase + v);
    if (own < 1) return { error: 'badPrice' };
    packs[s.id] = own;
  }
  if (Object.keys(sizes).length) out.sizes = sizes;
  if (Object.keys(packs).length) out.packs = packs;
  // A size must never cost less than nothing. Small packs are checked above: their own prices are 1 EGP
  // or more and don't depend on the product's price, and those that follow the product's price never go
  // under 1 EGP, so a new product price is never refused because of a small pack.
  for (const s of product.sizes) {
    if (s.smallPack) continue;
    const sur = sizes[s.id] != null ? sizes[s.id] : d.sizes[s.id];
    if (finalBase + sur < 1) return { error: 'badPrice' };
  }
  return { pricing: out };
}

/**
 * Bigger packs that cost less in total than a smaller pack of the same kind, at the product's prices as
 * they stand (the owner's own price for 1 brochure stays 40 while a lower product price takes 10 brochures
 * down to 35: customers would buy the 10). Prices as the shop charges them: one of each size with one
 * printed side and no extras (those cost the same, or more, on a bigger pack). Only a warning for the
 * owner: nothing is refused because of it.
 * -> [{ bigger: { id, label, price }, smaller: { id, label, price } }]
 */
function cheaperBiggerPacks(product) {
  const prices = Object.fromEntries(product.sizes.map((s) => [s.id, round2(product.basePrice + (s.surcharge || 0))]));
  return packPrices.cheaperBiggerPacks(product.sizes, prices);
}

// ---------- Costs ----------
const COST_FIELDS = ['blank', 'printFirst', 'printExtra', 'embroidery', 'other'];
function cleanCosts(product, body) {
  const out = {};
  for (const k of COST_FIELDS) {
    const v = money(body && body[k]);
    if (v === undefined) return { error: 'badCost' };
    if (v) out[k] = v;
  }
  // Per size: added to the blank cost, or taken off it (a single bookmark doesn't use up a pack of 25).
  const sizes = {};
  for (const s of product.sizes) {
    const v = money(body && body.sizes && body.sizes[s.id], { min: -1e6 });
    if (v === undefined) return { error: 'badCost' };
    if (v) sizes[s.id] = v;
  }
  if (Object.keys(sizes).length) out.sizes = sizes;
  return { costs: out };
}

/** What one order item costs to make, from the product's costs. */
function itemCostFrom(costs, item) {
  // Photo prints: each photo's copies at its size's cost (one printed side each).
  if (item.kind === 'photoset' && Array.isArray(item.photos)) {
    return itemCostFrom(costs, { ...item, kind: null, photos: null, sides: [{}], quantities: item.photos.map((p) => ({ size: p.size, qty: p.copies })) });
  }
  // Several colours / sizes: each line costs what its size's blank costs.
  if (item.quantities && item.quantities.length) {
    const parts = item.quantities.map((l) => ({ ...itemCostFrom(costs, { ...item, quantities: null, copies: 1, size: l.size }), qty: l.qty }));
    const sum = (k) => round2(parts.reduce((n, x) => n + x[k] * x.qty, 0));
    return { blank: sum('blank'), print: sum('print'), embroidery: sum('embroidery'), other: sum('other'), total: sum('total'), set: Boolean(costs && costs[item.productId]), copies: parts.reduce((n, x) => n + x.qty, 0) };
  }
  const c = (costs && costs[item.productId]) || {};
  // The embroidery layer is stitched, not a printed side: it costs the product's embroidery cost
  // (items saved before sides carried their process: the first side was the stitched one).
  // Booklets: the blank booklet plus the pages that carry a design.
  const all = item.sides || [];
  const legacyEmb = item.process === 'embroidery' && !all.some((sd) => sd && sd.process);
  const stitched = legacyEmb || all.some((sd) => sd && sd.process === 'embroidery');
  const printed = item.kind === 'book' ? 1 : legacyEmb ? all.length - 1 : all.filter((sd) => sd && sd.process !== 'embroidery' && sd.process !== 'finish').length; // ed: #340: a finish layer (process 'finish', was 'spot-uv' in #306) is no printed side (no side cost)
  // (A plain item («خامة سادة», kind 'blank') is sold as it is: no printer's or workshop's part, whatever is typed. #305)
  const plain = item.kind === 'blank';
  const print = !plain && printed > 0 ? round2((c.printFirst || 0) + (printed - 1) * (c.printExtra || 0)) : 0;
  const embroidery = !plain && stitched ? round2(c.embroidery || 0) : 0;
  const other = round2(c.other || 0);
  // A size's cost can take something off the blank (small packs); an item never costs less than nothing
  // (whatever is taken off beyond that comes off the blank, so the parts still add up to the total).
  const blank = round2(Math.max((c.blank || 0) + ((c.sizes && item.size && c.sizes[item.size.id]) || 0), -(print + embroidery + other))) || 0;
  const each = Math.max(0, round2(blank + print + embroidery + other));
  // Name lists: one printed copy per row.
  const n = Math.max(1, item.copies || 1);
  if (n > 1) return { blank: round2(blank * n), print: round2(print * n), embroidery: round2(embroidery * n), other: round2(other * n), total: round2(each * n), set: Boolean(costs && costs[item.productId]), copies: n };
  return { blank, print, embroidery, other, total: each, set: Boolean(costs && costs[item.productId]) };
}
/** Stitched with no printed side (QA #325): the same reading of its sides as itemCostFrom's. */
function embroideryOnly(item) {
  if (!item || item.kind === 'book' || item.kind === 'photoset' || item.kind === 'blank') return false;
  const all = item.sides || [];
  const legacyEmb = item.process === 'embroidery' && !all.some((sd) => sd && sd.process);
  const stitched = legacyEmb || all.some((sd) => sd && sd.process === 'embroidery');
  const printed = legacyEmb ? all.length - 1 : all.filter((sd) => sd && sd.process !== 'embroidery' && sd.process !== 'finish').length;
  return stitched && printed <= 0;
}
/**
 * A printer's or workshop's charge for making the item again at our cost (QA #330: «علينا إحنا», `pays: 'us'`): sent
 * after such a redo (the job's own redos for a work plan's job). It comes on top of the first making's cost, typed or
 * priced, never in its place. (A remake the printer or workshop pays is charged nothing, `redo: true`.)
 */
function remakeCharge(item, c) {
  if (!item || !c) return false;
  const job = c.jobId && item.plan && Array.isArray(item.plan.jobs) ? item.plan.jobs.find((j) => j && j.id === c.jobId) : null;
  const first = ((job ? job.redos : item.redos) || []).filter((r) => r && r.pays === 'us' && r.at).map((r) => String(r.at)).sort()[0];
  return Boolean(first && String(c.createdAt || '') > first);
}
/** The cost used in the books: the admin's correction, else the copy made at order time, else today's costs. */
function itemCost(costs, item, houseCost, materialCost) {
  if (item.actualCost != null) return { total: item.actualCost, source: 'actual' };
  let base = item.costAtOrder ? { ...item.costAtOrder, source: 'order' } : { ...itemCostFrom(costs, item), source: 'current' };
  // (A plain item copied at order time with a print part (before #305): that part never applied.)
  if (item.kind === 'blank' && ((base.print || 0) || (base.embroidery || 0))) base = { ...base, total: round2(Math.max(0, (base.total || 0) - (base.print || 0) - (base.embroidery || 0))), print: 0, embroidery: 0 };
  // Its stock taken when it was done (the finance panel, part 3): its blank's real cost, instead of the blank cost typed
  // for the product. (D-73, Management 3 Dec 2026, #202: only a blank (an old ready-made piece too) is the piece's «الخامة
  // السادة». A production supply or packaging taken for the item (old data: a recipe takes blanks only now) is its own
  // part, `supply` / `packaging`, in the item's cost; a number is a blank's cost, as before.)
  if (materialCost != null) {
    const mc = typeof materialCost === 'number' ? { blank: materialCost, hasBlank: true } : materialCost;
    const supply = round2(mc.supply || 0);
    const packaging = round2(mc.packaging || 0);
    const blank = mc.hasBlank ? round2(mc.blank || 0) : round2(base.blank || 0);
    base = { ...base, blank, ...(supply ? { supply } : {}), ...(packaging ? { packaging } : {}), total: round2((base.total || 0) - (base.blank || 0) + blank + supply + packaging), source: mc.hasBlank ? 'stock' : base.source };
  }
  // Made at printers and workshops (the finance panel, part 2): what they charged, instead of the making typed for the
  // product. A job for the whole item covers all its making (print and embroidery); a work plan's jobs each replace
  // their own part: an embroidery step the typed embroidery, any other step the typed print. (Before 3 Dec the charges
  // replaced the print only, so an embroidery workshop's job was counted on top of the typed embroidery.)
  if (houseCost != null) {
    const h = typeof houseCost === 'number' ? { whole: houseCost, wholeN: 1, print: 0, printN: 0, emb: 0, embN: 0 } : houseCost;
    let print = base.print || 0;
    let embroidery = base.embroidery || 0;
    // (QA #325: an item that is only embroidered, with no printed side, has its whole job counted as embroidery. Only
    // the part's name changes: the total is the same.)
    if (h.wholeN && embroideryOnly(item)) { embroidery = h.whole + h.print + h.emb; print = 0; } else if (h.wholeN) { print = h.whole + h.print + h.emb; embroidery = 0; } else {
      if (h.printN) print = h.print;
      if (h.embN) embroidery = h.emb;
    }
    // (QA #330: a remake at our cost is added on top: its whole job as above, a plan's steps to their own part.)
    if (h.againN) {
      const onEmb = embroideryOnly(item);
      print += (onEmb ? 0 : h.againWhole || 0) + (h.againPrint || 0);
      embroidery += (onEmb ? h.againWhole || 0 : 0) + (h.againEmb || 0);
    }
    print = round2(print);
    embroidery = round2(embroidery);
    const total = round2((base.total || 0) - (base.print || 0) - (base.embroidery || 0) + print + embroidery);
    return { ...base, print, embroidery, total, source: base.source === 'stock' ? 'real' : 'house' };
  }
  return base;
}

/**
 * An extra given as a gift, named for the dashboard (QA #324): a returned piece by its warehouse name (`stockName`, e.g.
 * «مج سيراميك (مرتجع POD-1001)») in both languages; otherwise its `{en, ar}` name, or a plain string as before.
 */
function extraGiftName(ex) {
  const both = (v) => (v && typeof v === 'object' ? { en: v.en || v.ar || '', ar: v.ar || v.en || '' } : { en: v || '', ar: v || '' });
  return both((ex && ex.stockName) || (ex && ex.name));
}

/** An item's cost parts for the screens: blank, print, embroidery, other; a supply or packaging part only when there. */
const partsOf = (c) => ({ blank: c.blank, print: c.print, embroidery: c.embroidery || 0, other: c.other, ...(c.supply ? { supply: c.supply } : {}), ...(c.packaging ? { packaging: c.packaging } : {}) });

/**
 * An order's coupon discount shared over the items it came off (all items for
 * orders saved before that was kept) in proportion to their prices (in
 * piastres, so the shares add up exactly to the discount).
 */
function discountShares(o) {
  const total = Math.round((o.discount || 0) * 100);
  const only = o.coupon && Array.isArray(o.coupon.items) && o.coupon.items.length ? new Set(o.coupon.items) : null;
  const prices = o.items.map((it) => (only && !only.has(it.id) ? 0 : Math.round((it.price || 0) * 100)));
  const sum = prices.reduce((a, b) => a + b, 0);
  if (!total || !sum) return prices.map(() => 0);
  const raw = prices.map((p) => (total * p) / sum);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
  return out.map((v) => v / 100);
}

// ---------- Report ----------
/**
 * Money for orders placed between `from` and `to` (inclusive dates,
 * YYYY-MM-DD) and the expenses in that time.
 */
/**
 * The money an order actually brought in (QA #63): paid in advance, what arrived for it (not the credit it used, and not
 * the extra that went to the customer's credit); otherwise (cash on delivery, marked paid) its total.
 */
function cashPaid(o) {
  const p = o.payment || {};
  if (p.method && p.method !== 'cod') {
    const got = (p.received || []).reduce((n, r) => n + (Number(r.amount) || 0), 0);
    // Marked paid by Management without typing what arrived (the status button): the amount due arrived.
    if (!(got > 0) && p.status === 'paid') return round2(Number(p.amount) || 0);
    return round2(Math.min(got, Number(p.amount) || 0));
  }
  return o.total;
}

/**
 * Expense types already in each order's costs (Prices & costs: the blank and printing; the order's shipping cost).
 * (D-73: «خامات سادة» 'blanks', and the old 'materials' read as it. «مستلزمات إنتاج» 'supplies' is NOT in a piece's
 * cost, so it comes off the profit.)
 */
const IN_ORDERS = new Set(['blanks', 'materials', 'printing', 'shipping']);
/** D-73: an old expense's 'materials' («خامات ومنتجات») is read as 'blanks' («خامات سادة»), as in src/ledger.js. */
const OLD_CATEGORY = { materials: 'blanks' };
/** Where a stock item's used cost goes in an item's cost: its blank (a blank, or an old ready-made piece), or its own part. */
const PART_OF = { blank: 'blank', ready: 'blank', supply: 'supply', packaging: 'packaging' };
function report({ orders, costs, expenses, settings, from, to, jobCharges, stockMoves, stockLots, cashMoves, stockNotes, materials, recipes, houses }) {
  // (D-73: each stock item's kind, as the warehouse reads it. Without the stock items given, every use is the piece's
  // blank, as before.)
  const mats = new Map((materials || []).map((m) => [m.id, m]));
  const kinds = new Map();
  const kindOf = (id) => {
    if (!materials) return 'blank';
    if (!kinds.has(id)) kinds.set(id, require('./warehouse').kindOf({ materials, recipes: recipes || {} }, mats.get(id) || { id }));
    return kinds.get(id);
  };
  // What each item's stock cost when it was done (taken from stock, first in first out), by part (D-73).
  const matCost = new Map();
  const matTotal = (id) => { const c = matCost.get(id); return c ? round2(c.blank + c.supply + c.packaging) : 0; };
  // (ni: the items given a ready-made piece from our shelf (W-52): made by no printer or workshop now. Its moves are
  // marked `ready`; the warehouse's notes say so too, when given.)
  const readyItems = new Set();
  for (const m of stockMoves || []) {
    if (m.kind === 'use' && m.itemId && !m.undone) {
      const c = matCost.get(m.itemId) || { blank: 0, supply: 0, packaging: 0, hasBlank: false };
      const part = PART_OF[kindOf(m.materialId)] || 'blank';
      c[part] = round2(c[part] + (Number(m.cost) || 0));
      if (part === 'blank') c.hasBlank = true;
      matCost.set(m.itemId, c);
    }
    if (m.kind === 'use' && m.itemId && !m.undone && m.ready) readyItems.add(m.itemId);
  }
  for (const n of stockNotes || []) if (n && n.ready && n.itemId && n.status !== 'cancelled') readyItems.add(n.itemId);
  // What the printing houses charged for each item (priced jobs only; a job without a price yet keeps the typed cost).
  // (Kept by part: a charge for the whole item, a plan's embroidery steps, its other steps: see itemCost.)
  // (QA #330: a remake the printer or workshop pays, charged nothing (`redo`), leaves the first making's cost as it is; a
  // remake at our cost is kept apart (`again…`) and added on top of it.)
  const itemsById = new Map();
  for (const o of orders || []) for (const it of o.items || []) if (it && it.id) itemsById.set(it.id, it);
  const houseCost = new Map();
  for (const c of jobCharges || []) {
    if (c.void || !c.priced || (c.redo && !(Number(c.amount) > 0))) continue;
    const h = houseCost.get(c.itemId) || { whole: 0, wholeN: 0, print: 0, printN: 0, emb: 0, embN: 0, againWhole: 0, againPrint: 0, againEmb: 0, againN: 0 };
    const k = !c.jobId ? 'whole' : c.process === 'embroidery' ? 'emb' : 'print';
    if (remakeCharge(itemsById.get(c.itemId), c)) {
      const a = { whole: 'againWhole', print: 'againPrint', emb: 'againEmb' }[k];
      h[a] = round2(h[a] + (Number(c.amount) || 0));
      h.againN += 1;
    } else {
      h[k] = round2(h[k] + (Number(c.amount) || 0));
      h[k + 'N'] += 1;
    }
    houseCost.set(c.itemId, h);
  }
  const houseTotal = (id) => { const h = houseCost.get(id); return h ? round2(h.whole + h.print + h.emb + h.againWhole + h.againPrint + h.againEmb) : 0; };
  // #340 F3 (part e point 1): an item's finishes in its cost box, one line per pass of each charge (the remade trip's under the
  // first's): its maker, its amount, whether it has a price, a remake at the maker's cost (0) or at ours. The sum of the priced ones
  // is the « + تشطيبات» part of the item's cost.
  const houseName = (id) => ((houses || []).find((h) => h && h.id === id) || {}).name || '';
  const finLines = new Map();
  for (const c of jobCharges || []) {
    if (c.void || !Array.isArray(c.finishes) || !c.finishes.length) continue;
    const us = remakeCharge(itemsById.get(c.itemId), c) && Number(c.amount) > 0;
    const list = finLines.get(c.itemId) || { lines: [], sum: 0, finOnly: false };
    for (const l of c.finishes) {
      list.lines.push({ pass: l.pass, amount: round2(Number(l.amount) || 0), priced: l.priced !== false, house: houseName(c.houseId), ...(c.redo ? { redo: true } : {}), ...(us ? { redoUs: true } : {}) });
      if (l.priced !== false && c.priced) list.sum = round2(list.sum + (Number(l.amount) || 0));
    }
    if (c.finOnly) list.finOnly = true;
    finLines.set(c.itemId, list);
  }
  const finishRow = (it) => {
    const got = finLines.get(it.id);
    if (got) return { finishes: got.lines, finishSum: got.sum, ...(got.finOnly ? { finOnly: true } : {}) };
    const n = finishWork.passesOf(it).length;
    return n ? { finishes: [], finishCount: n } : {};
  };
  /**
   * ni: «اتعمل ومفيش حساب للمطبعة/الورشة» (Management, 3 Dec 2026, #240; docs/no-inhouse/plan.md §3.3 point 3): an item
   * done or shipped with no priced job at a printer or workshop. Every made piece is made there now, so its cost is
   * missing from their account. A plain item (kind 'blank') and a ready-made piece from our shelf are exempt.
   */
  const noHouseCharge = (it) => ['printed', 'shipped'].includes(it.status) && it.kind !== 'blank' && !readyItems.has(it.id) && !houseCost.has(it.id);
  // Days are Cairo days (an order at 01:30 on the 1st belongs to the 1st, not the day before in UTC).
  const inRange = (iso) => { const day = localDay(iso); return (!from || day >= from) && (!to || day <= to); };
  const inDays = (day) => (!from || day >= from) && (!to || day <= to);
  const defShip = (settings && settings.shippingCost) || 0;
  const rows = [];
  const cancelledRows = []; // (listed apart in the file: QA #52)
  const byProduct = new Map();
  const t = { unpaidOrders: 0, unpaidItems: 0, unpaidSales: 0, suppliesUsed: 0, readyBack: 0, noHouseCharge: 0, orders: 0, items: 0, sales: 0, discounts: 0, shippingCharged: 0, revenue: 0, itemCost: 0, shippingCost: 0, grossProfit: 0, collected: 0, pending: 0, creditUsed: 0, paid: 0, unpaid: 0, refundDue: 0, missingCosts: 0, refunds: 0, cancelled: 0, cancelledCosts: 0, gifts: 0, giftCount: 0 };
  // Gifts from Management (owner's plan, 29 Nov): what each cost, counted once in its order's cost, listed apart.
  const giftList = [];
  for (const o of orders) {
    if (!inRange(o.createdAt)) continue;
    // A cancelled order is no sale (counted apart); a refund comes off what the order brought in (QA #9, 28 Nov).
    if (o.cancelled) {
      t.cancelled++;
      cancelledRows.push({ number: o.number, createdAt: o.createdAt, customer: (o.customer && o.customer.name) || '', total: o.total, paid: Boolean(o.payment && o.payment.status === 'paid'), refunded: round2((o.refunds || []).reduce((n, r) => n + (Number(r.amount) || 0), 0)), reason: o.cancelled.reason || '' });
      // What was already spent making it (its materials taken from stock, what printing houses charged) is lost: it
      // comes off the profit (review, 29 Nov).
      for (const it of o.items || []) t.cancelledCosts += matTotal(it.id) + houseTotal(it.id);
      // Paid and then cancelled: what is still to be given back stays in sight until refunds reach it (QA #45).
      if (o.payment && o.payment.status === 'paid') {
        const back = (o.refunds || []).reduce((n, r) => n + (Number(r.amount) || 0), 0);
        const cash = cashPaid(o);
        if (cash - back > 0.004) t.refundDue += cash - back;
      }
      continue;
    }
    const refunded = round2((o.refunds || []).reduce((n, r) => n + (Number(r.amount) || 0), 0));
    // #260 (Management, 4 Dec 2026): sales and profit count an order only once it is paid, as «التسويق» does. An order
    // paid in advance whose payment isn't marked paid yet (nothing came, or only part) is on its own line, out of the
    // sales, the costs, the profit and the products; what did come in for it still counts as money in.
    // (Old cash-on-delivery orders read as before.)
    if (o.payment && o.payment.method && o.payment.method !== 'cod' && o.payment.status !== 'paid') {
      t.unpaidOrders += 1;
      t.unpaidItems += (o.items || []).filter((i) => !i.gift).length;
      t.unpaidSales += o.total - refunded;
      const credit = Math.max(0, Number(o.creditUsed || o.payment.credit || 0));
      const got = Math.max(0, cashPaid(o) - refunded);
      t.collected += got;
      t.creditUsed += credit;
      t.pending += Math.max(0, o.total - refunded - got - credit);
      t.unpaid += o.total - refunded;
      continue;
    }
    let cost = 0;
    const share = discountShares(o);
    const items = o.items.map((it, idx) => {
      const c = itemCost(costs, it, houseCost.has(it.id) ? houseCost.get(it.id) : undefined, matCost.has(it.id) ? matCost.get(it.id) : undefined);
      cost += c.total;
      if (it.gift) {
        t.gifts += c.total;
        t.giftCount += 1;
        // Its pieces (QA #94: the CSV's Quantity was empty for a copy), and whether anything says what it cost: with no
        // costs typed for its product, no materials taken from stock and no printing house's charge, its 0 is "not
        // recorded yet", not "it cost nothing" (QA #99, G-6).
        const qty = Number(it.copies) > 0 ? Number(it.copies) : (Array.isArray(it.quantities) ? it.quantities.reduce((n, l) => n + (Number(l && l.qty) || 0), 0) : 0) || 1;
        const noCost = c.source !== 'actual' && c.source !== 'stock' && c.source !== 'house' && c.source !== 'real' && !c.set;
        giftList.push({ number: o.number, createdAt: o.createdAt, customer: (o.customer && o.customer.name) || '', what: it.productName, qty, cost: round2(c.total), ...(noCost ? { noCost: true } : {}) });
        const flag = noHouseCharge(it);
        if (flag) t.noHouseCharge += 1;
        return { id: it.id, productId: it.productId, productName: it.productName, size: it.size, sides: (it.sides || []).length, price: 0, status: it.status, cost: c.total, costSource: c.source, gift: true, costParts: c.source === 'actual' ? null : partsOf(c), ...(flag ? { noHouseCharge: true } : {}), ...finishRow(it) };
      }
      // (Costed fully from stock and a printing house's charge: nothing typed is needed. Review, 29 Nov.)
      if (c.source !== 'actual' && c.source !== 'real' && !c.set) t.missingCosts++;
      const pk = it.productId;
      const p = byProduct.get(pk) || { productId: pk, productName: it.productName, units: 0, sales: 0, cost: 0 };
      // Pieces, not order lines: an item of 5 T-shirts sold 5.
      p.units += Array.isArray(it.quantities) && it.quantities.length ? it.quantities.reduce((n, l) => n + (l.qty || 0), 0) : it.copies || 1;
      // Sales after the coupon: the order's discount is shared over its items by price.
      p.sales = round2(p.sales + it.price - share[idx]);
      p.cost = round2(p.cost + c.total);
      byProduct.set(pk, p);
      const flag = noHouseCharge(it);
      if (flag) t.noHouseCharge += 1;
      return { id: it.id, productId: it.productId, productName: it.productName, size: it.size, sides: (it.sides || []).length, price: it.price, status: it.status, cost: c.total, costSource: c.source, costParts: c.source === 'actual' ? null : partsOf(c), ...(flag ? { noHouseCharge: true } : {}), ...finishRow(it) };
    });
    // Plain extras given with it: what their stock cost.
    for (const ex of o.extras || []) {
      const c = matTotal(ex.id);
      cost += c;
      t.gifts += c;
      t.giftCount += 1;
      giftList.push({ number: o.number, createdAt: o.createdAt, customer: (o.customer && o.customer.name) || '', what: extraGiftName(ex), qty: ex.qty, cost: round2(c) });
    }
    const shipCost = o.actualShipping != null ? o.actualShipping : defShip;
    // (QA #346: a delivered order stays "shipped" while one of its pieces is made again after a problem: the line goes back
    // to `queued`, but the order itself has gone out.)
    const shipped = Boolean(o.shipment && (o.shipment.shippedAt || o.shipment.deliveredAt)) || o.items.every((i) => i.status === 'shipped');
    const profit = round2(o.total - refunded - cost - shipCost);
    rows.push({
      id: o.id, number: o.number, createdAt: o.createdAt, customer: o.customer.name, status: shipped ? 'shipped' : 'open',
      subtotal: o.subtotal, discount: o.discount || 0, coupon: o.coupon ? o.coupon.code : null, shipping: o.shipping, total: o.total, refunded, itemCost: round2(cost), shippingCost: shipCost, shippingCostSet: o.actualShipping != null, profit, items,
      ...(items.some((i) => i.noHouseCharge) ? { noHouseCharge: items.filter((i) => i.noHouseCharge).length } : {}),
    });
    t.orders++;
    t.items += o.items.filter((i) => !i.gift).length; // (gifts aren't items sold)
    // (The pieces themselves: «١١ قطعة» counted the order lines while the rows below summed 100. #282 F24.)
    t.pieces = (t.pieces || 0) + o.items.filter((i) => !i.gift).reduce((n, i) => n + (Array.isArray(i.quantities) && i.quantities.length ? i.quantities.reduce((m, l) => m + (Number(l.qty) || 0), 0) : Number(i.copies) || 1), 0);
    t.sales += o.subtotal;
    t.discounts += o.discount || 0;
    t.shippingCharged += o.shipping;
    t.revenue += o.total - refunded;
    t.refunds += refunded;
    t.itemCost += cost;
    t.shippingCost += shipCost;
    // Cash on delivery: collected once shipped. Paid in advance: the money that actually arrived (a part payment
    // counts what came in), less what was given back; what the customer's store credit paid is neither income nor
    // still due, and is said on its own line (QA #70).
    if (o.payment && o.payment.method && o.payment.method !== 'cod') {
      const credit = Math.max(0, Number(o.creditUsed || o.payment.credit || 0));
      const got = Math.max(0, cashPaid(o) - refunded);
      t.collected += got;
      t.creditUsed += credit;
      t.pending += Math.max(0, o.total - refunded - got - credit);
    } else if (shipped) t.collected += o.total - refunded;
    else t.pending += o.total - refunded;
    // What was marked paid, and what wasn't yet (admin review A11: "paid" appeared nowhere).
    if (o.payment && o.payment.status === 'paid') t.paid += o.total - refunded;
    else t.unpaid += o.total - refunded;
  }
  // Expenses for what each order already counts (its product costs and its shipping cost) still left the cash box, but
  // don't come off the profit a second time (owner, 29 Nov: the courier's invoice, paid as "shipping", was counted
  // twice). Rent, salaries, ads, equipment and the rest come off as before.
  // (acct: a voided expense is kept, never deleted, and counts nowhere: §5.2 of the accounting plan.)
  // (D-73: an old 'materials' expense is listed as «خامات سادة», 'blanks'.)
  const exp = (expenses || []).filter((e) => !e.void && inRange(e.date)).sort((a, b) => b.date.localeCompare(a.date)).map((e) => (OLD_CATEGORY[e.category] ? { ...e, category: OLD_CATEGORY[e.category] } : e)).map((e) => (IN_ORDERS.has(e.category) ? { ...e, inOrders: true } : e));
  const expensesTotal = exp.filter((e) => !e.inOrders).reduce((n, e) => n + e.amount, 0);
  const inOrdersTotal = exp.filter((e) => e.inOrders).reduce((n, e) => n + e.amount, 0);
  // Losses and money that is neither a sale nor an expense typed (review, 29 Nov): materials spoiled or found short
  // at a count (less what a count found over), bank and wallet fees, the cash found short or over at a count, and
  // other income put in the cash book. By the day each was recorded for.
  let stockLosses = 0;
  // (The warehouse's first count, `opening`, is what was there before the books, not a month's waste or profit: W-79, as
  // the books post it on 3300. #282 F3: «الحسابات» and «اليوم» counted it as profit.)
  for (const m of stockMoves || []) if ((m.kind === 'waste' || m.kind === 'count') && !m.opening && !m.undone && m.date && inDays(m.date)) stockLosses += Number(m.cost) || 0;
  for (const l of stockLots || []) if (l.source === 'count' && !l.opening && !l.void && l.date && inDays(l.date)) stockLosses -= (Number(l.qty) || 0) * (Number(l.unitCost) || 0);
  // «مستلزمات إنتاج اتصرفت» (D-73, the owner's picture point 5): production supplies used in the period, at their first
  // in, first out cost, each on the day it was used: handed to a printer or workshop (counted spent that day, owner's
  // answer 1 on #202) or issued in bulk; less what a printer or workshop gave back to stock (a lot `source: 'houseBack'`).
  // A supply taken for one order's item (old data) is in that item's cost already (its `supply` part), not counted again.
  for (const m of stockMoves || []) if (m.kind === 'use' && !m.itemId && !m.undone && kindOf(m.materialId) === 'supply' && inDays(m.date || localDay(m.createdAt || m.at))) t.suppliesUsed += Number(m.cost) || 0;
  for (const l of stockLots || []) if (l.source === 'houseBack' && !l.void && !l.voided && kindOf(l.materialId) === 'supply' && l.date && inDays(l.date)) t.suppliesUsed -= (Number(l.qty) || 0) * (Number(l.unitCost) || 0);
  // (D-73, owner's correction of 3 Dec evening: a made item a customer returned and Management kept comes back into stock
  // at its full cost, a lot `source: 'readyReturn'`: that cost is no longer spent (its order keeps it), so it comes back
  // off the costs on the day; used again for a new order, it is in that order's cost.)
  for (const l of stockLots || []) if (l.source === 'readyReturn' && !l.void && !l.voided && l.date && inDays(l.date)) t.readyBack += (Number(l.qty) || 0) * (Number(l.unitCost) || 0);
  let fees = 0;
  let cashDiff = 0;
  let otherIncome = 0;
  for (const m of cashMoves || []) {
    if (!m.date || !inDays(m.date) || m.void) continue;
    if (m.kind === 'transfer' && m.fee) fees += Number(m.fee) || 0;
    if (m.kind === 'withdraw' && m.reason === 'fees') fees += Math.abs(Number(m.amount) || 0);
    if (m.kind === 'deposit' && m.reason === 'income') otherIncome += Number(m.amount) || 0;
    if (m.kind === 'count' && !m.start) cashDiff += Number(m.amount) || 0;
  }
  t.stockLosses = stockLosses;
  t.fees = fees;
  t.cashDiff = cashDiff;
  t.otherIncome = otherIncome;
  for (const k of Object.keys(t)) if (typeof t[k] === 'number') t[k] = round2(t[k]);
  t.grossProfit = round2(t.revenue - t.itemCost - t.shippingCost);
  t.expenses = round2(expensesTotal);
  t.expensesInOrders = round2(inOrdersTotal);
  // (A shortage in the cash is a cost; money found over takes some off.)
  t.otherCosts = round2(t.stockLosses + t.cancelledCosts + t.fees - t.cashDiff);
  t.netProfit = round2(t.grossProfit - t.suppliesUsed + t.readyBack - t.expenses - t.otherCosts + t.otherIncome);
  t.margin = t.revenue ? Math.round((t.grossProfit / t.revenue) * 1000) / 10 : 0;
  const products = [...byProduct.values()].map((p) => ({ ...p, profit: round2(p.sales - p.cost) })).sort((a, b) => b.sales - a.sales);
  rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  cancelledRows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  giftList.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { from, to, totals: t, orders: rows, cancelled: cancelledRows, products, expenses: exp, gifts: giftList };
}

/**
 * The words of the Accounts CSV in each dashboard language: the dashboard's own words (Accounts tab) for the
 * columns, an order's state and the kinds of expense, so a file downloaded from the Arabic dashboard reads in
 * Arabic. Amounts, days and order numbers stay plain numbers in 0-9 (Excel adds them up and sorts them).
 */
const CSV_WORDS = {
  en: {
    orders: ['Order', 'Date', 'Customer', 'Status', 'Items', 'Products', 'Sales', 'Discount', 'Coupon', 'Shipping charged', 'Total', 'Refunded', 'Item cost', 'Shipping cost', 'Profit'],
    cancelled: ['Cancelled orders', 'Date', 'Customer', 'Total', 'Paid', 'Refunded', 'Reason'],
    gifts: ['Gifts given (order)', 'Date', 'Customer', 'Gift', 'Quantity', 'Cost'],
    giftNote: 'Note', giftNoCost: 'Cost not recorded yet', giftTag: '(gift)',
    yes: 'yes', no: 'no', notPaid: 'not paid in time (cancelled by itself)',
    expenses: ['Expenses', 'Date', 'Category', 'Description', 'Amount'],
    inOrdersTag: ' (already in the orders\' costs)',
    totals: { refunds: 'Refunds', cancelled: 'Cancelled orders', refundDue: 'Still to refund (cancelled and paid)', discounts: 'Discounts', revenue: 'Revenue', itemCost: 'Item cost', shippingCost: 'Shipping cost', grossProfit: 'Gross profit', suppliesUsed: 'Production supplies used', readyBack: 'Returned made items kept in stock (their cost back)', expenses: 'Expenses', netProfit: 'Net profit', expensesInOrders: 'Paid for costs already in the orders (not taken off again)', otherCosts: 'Losses and fees (stock items spoiled or short, cancelled orders already made, fees, cash differences)', otherIncome: 'Other income', gifts: 'Gifts given (already in the item cost)' },
    status: { shipped: 'shipped', open: 'not shipped yet' },
    category: { blanks: 'Blanks', supplies: 'Production supplies', materials: 'Blanks', printing: 'Printing', shipping: 'Shipping', marketing: 'Marketing & ads', rent: 'Rent & bills', salaries: 'Salaries', equipment: 'Equipment', other: 'Other' },
  },
  ar: {
    orders: ['الطلب', 'التاريخ', 'العميل', 'الحالة', 'عدد المنتجات', 'المنتجات', 'المبيعات', 'الخصم', 'الكوبون', 'الشحن اللي دفعه العميل', 'الإجمالي', 'اللي اترجع', 'تكلفة المنتجات والطباعة', 'تكلفة الشحن', 'الربح'],
    cancelled: ['الطلبات الملغية', 'التاريخ', 'العميل', 'الإجمالي', 'اتدفع', 'اللي اترجع', 'السبب'],
    gifts: ['الهدايا اللي اتبعتت (الطلب)', 'التاريخ', 'العميل', 'الهدية', 'الكمية', 'التكلفة'],
    giftNote: 'ملاحظة', giftNoCost: 'التكلفة لسه مش متسجلة', giftTag: '(هدية)',
    yes: 'أيوه', no: 'لأ', notPaid: 'ما اتدفعش في الميعاد (اتلغى لوحده)',
    expenses: ['المصروفات', 'التاريخ', 'النوع', 'الوصف', 'المبلغ'],
    inOrdersTag: ' (محسوبة في تكلفة الطلبات)',
    totals: { refunds: 'المرتجعات', cancelled: 'الطلبات الملغية', refundDue: 'لسه هيترجع (ملغي ومدفوع)', discounts: 'الخصومات', revenue: 'المبيعات (شامل الشحن)', itemCost: 'تكلفة المنتجات والطباعة', shippingCost: 'تكلفة الشحن', grossProfit: 'إجمالي الربح', suppliesUsed: 'مستلزمات إنتاج اتصرفت', readyBack: 'منتجات مرتجعة دخلت المخزن (تكلفتها رجعت)', expenses: 'المصروفات', netProfit: 'صافي الربح', expensesInOrders: 'اتدفع على تكاليف محسوبة في الطلبات (ما اتخصمش تاني)', otherCosts: 'خسائر ورسوم (أصناف مخزون هالكة أو ناقصة، طلبات اتلغت بعد ما اتعملت، رسوم، فروق جرد الفلوس)', otherIncome: 'دخل تاني', gifts: 'الهدايا (محسوبة في تكلفة المنتجات)' },
    status: { shipped: 'اتشحن', open: 'لسه ماتشحنش' },
    category: { blanks: 'خامات سادة', supplies: 'مستلزمات إنتاج', materials: 'خامات سادة', printing: 'طباعة', shipping: 'شحن', marketing: 'تسويق وإعلانات', rent: 'إيجار وفواتير', salaries: 'مرتبات', equipment: 'معدات', other: 'أخرى' },
  },
};

/**
 * The report's orders as CSV (opens in Excel; UTF-8 with BOM so Arabic shows, commas between the cells, as the
 * activity log's CSV). `lang` ('ar' | 'en', the dashboard's: the request's x-lang) sets the words: column titles,
 * an order's state, the kind of each expense and the products' names. Numbers stay numbers in 0-9, with no
 * currency, in every language. (nameOf: a product name ({ en, ar }) as text when `lang` has none.)
 */
function reportCsv(r, nameOf, { lang = 'en', skuOf = null } = {}) {
  const L = lang === 'ar' ? 'ar' : 'en';
  const W = CSV_WORDS[L];
  const productName = (v) => (v && typeof v === 'object' && v[L]) || (nameOf ? nameOf(v) : v && typeof v === 'object' ? v.en : v) || '';
  // Numbers stay numbers (Excel adds them up); text that could start a formula gets a ' in front.
  // (Quoted when it holds a ; too: Excel in some countries splits cells there.)
  const q = (v) => {
    if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
    let s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",;\r\n]/.test(s) || s.startsWith("'") ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [W.orders.map(q).join(',')];
  for (const o of r.orders) {
    // (Items: the ones sold, as the totals count them; a gift copy is named with «(هدية)», not counted. QA #99, G-7.)
    lines.push([o.number, localDay(o.createdAt), o.customer, W.status[o.status] || o.status, o.items.filter((i) => !i.gift).length, o.items.map((i) => `${productName(i.productName)}${skuOf && skuOf(i.id) ? ` [${lang === 'ar' ? '\u200e' : ''}${skuOf(i.id)}]` : ''}${i.gift ? ` ${W.giftTag}` : ''}`).join(' + '), o.subtotal, o.discount, o.coupon || '', o.shipping, o.total, o.refunded || 0, o.itemCost, o.shippingCost, o.profit].map(q).join(','));
  }
  // Cancelled orders: no sale, listed apart so the file can be checked without the dashboard (QA #52).
  if ((r.cancelled || []).length) {
    lines.push('');
    lines.push(W.cancelled.map(q).join(','));
    for (const c of r.cancelled) lines.push([c.number, localDay(c.createdAt), c.customer, c.total, c.paid ? W.yes : W.no, c.refunded, c.reason === 'notPaid' ? W.notPaid : c.reason].map(q).join(','));
  }
  // Gifts from Management: listed apart (their cost is already in their order's item cost).
  if ((r.gifts || []).length) {
    lines.push('');
    // (A gift whose cost isn't recorded: its Cost stays the number in the books, 0, so the column still adds up to
    // the total below; a Note cell beside it says so. The Note column is there only when a row needs it. G-6.)
    const notes = r.gifts.some((g) => g.noCost);
    lines.push([...W.gifts, ...(notes ? [W.giftNote] : [])].map(q).join(','));
    for (const g of r.gifts) lines.push([g.number, localDay(g.createdAt), g.customer, productName(g.what), g.qty || '', g.cost, ...(notes ? [g.noCost ? W.giftNoCost : ''] : [])].map(q).join(','));
  }
  lines.push('');
  lines.push(W.expenses.map(q).join(','));
  for (const e of r.expenses) lines.push(['', e.date, `${W.category[e.category] || e.category}${e.inOrders ? W.inOrdersTag : ''}`, e.description, e.amount].map(q).join(','));
  lines.push('');
  const t = r.totals;
  // (Refunds said before the revenue they were taken off, so the "Total" column adds up to it. QA #52.)
  for (const k of ['refunds', 'discounts', 'revenue', 'itemCost', ...(t.giftCount ? ['gifts'] : []), 'shippingCost', 'grossProfit', ...(t.suppliesUsed ? ['suppliesUsed'] : []), ...(t.readyBack ? ['readyBack'] : []), 'expenses', ...(t.otherCosts ? ['otherCosts'] : []), ...(t.otherIncome ? ['otherIncome'] : []), 'netProfit', ...(t.expensesInOrders ? ['expensesInOrders'] : []), 'cancelled', ...(t.refundDue ? ['refundDue'] : [])]) lines.push([W.totals[k], t[k]].map(q).join(','));
  return '﻿' + lines.join('\r\n');
}

const EXPENSE_CATEGORIES = ['blanks', 'supplies', 'printing', 'shipping', 'marketing', 'rent', 'salaries', 'equipment', 'other'];
/** ni: expense types closed for new expenses; what was recorded under them keeps them (D-72). */
const CLOSED_CATEGORIES = ['printing'];
/**
 * An expense as sent. `categories` (acct: the categories are data now, db.expenseCategories via src/ledger.js; today's
 * ids kept): the ids allowed; an unknown one is 'other', as before.
 */
function cleanExpense(body, { categories = EXPENSE_CATEGORIES } = {}) {
  const date = String((body && body.date) || '');
  // A real calendar day (2026-02-30 is refused).
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date) return { error: 'badDate' };
  const amount = money(body.amount, { min: 0.01 });
  if (amount === null || amount === undefined) return { error: 'badAmount' };
  // (ni: «طباعة» is closed for new expenses (Management, 3 Dec 2026, #240; D-72): a printer or workshop is paid from its
  // own account. Old expenses keep it.)
  if (CLOSED_CATEGORIES.includes(body.category)) return { error: 'expensePrintingClosed' };
  // (D-73: an old screen's 'materials' is «خامات سادة», 'blanks'.)
  const asked = OLD_CATEGORY[body.category] || body.category;
  const category = categories.includes(asked) ? asked : 'other';
  const description = String(body.description || '').trim().slice(0, 200);
  return { expense: { date, amount, category, description } };
}

module.exports = {
  catalogChanged,
  defaultsFor: (id) => (defaults && defaults[id]) || null,
  round2, money, localDay, cashPaid, initPricing, applyPricing, cleanPricing, cheaperBiggerPacks, cleanCosts, itemCostFrom, itemCost, remakeCharge, report, reportCsv, cleanExpense, EXPENSE_CATEGORIES, CLOSED_CATEGORIES, IN_ORDERS, OLD_CATEGORY,
  defaultsFor: (id) => defaults && defaults[id],
};
