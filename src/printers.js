'use strict';

/**
 * Several printers / workshops («المطابع والورش») per product (Management, 1 Dec 2026, #143). Each product has its own
 * list, and each place in it is marked with the kinds of work it does for that product (DTF, embroidery,
 * sublimation…). They are all equal: none is "main" and none is picked for a job by itself; the send panel shows the
 * ones that do the job's kind of work side by side, and the team picks one. Lists are per product only (no group
 * lists); the group choices made before are copied into each product's list once.
 *
 * Kept in the store as db.productPrinters = { [productId]: [{ houseId, kinds: ['dtf', 'embroidery'] }] }.
 */
const { HOUSE_PROCESSES } = require('./finance');
const finishes = require('./finishes');

/**
 * The kinds of work a product is made with: its methods (a T-shirt: DTG, DTF), and embroidery when offered. With
 * `finishes` on (#340 F3, part b point 4, «بتعمل إيه للمنتج ده»): the four finishes too, on the products that take them
 * (letterheads and folders): per finish, never per foil colour.
 */
function kindsOf(product, { finishes: on = false } = {}) {
  if (!product) return [];
  const base = baseKinds(product);
  return on && finishes.config(product.id) ? [...base, ...finishes.KINDS] : base;
}
function baseKinds(product) {
  const list = [...(Array.isArray(product.methods) && product.methods.length ? product.methods : [product.process]), ...(product.embroidery ? ['embroidery'] : [])];
  // (No printing in house, #240: a DTF transfer is pressed on at a workshop: «كبس» is a kind of work for it too.)
  if (list.map((k) => String(k).toLowerCase()).includes('dtf')) list.push('press');
  return [...new Set(list.filter(Boolean).map((k) => String(k).toLowerCase()))].filter((k) => HOUSE_PROCESSES.includes(k));
}

/** A product's list as saved ([] when none). */
const listOf = (db, productId) => ((db && db.productPrinters) || {})[productId] || [];

/**
 * A list as sent for one product: each place once, each with at least one of the product's kinds. Returns
 * { list } or { error }.
 */
function clean(list, product, houseIds, opts = {}) {
  if (!Array.isArray(list) || list.length > 30) return { error: 'badPrinters' };
  const kinds = kindsOf(product, opts);
  const base = baseKinds(product);
  const seen = new Set();
  const out = [];
  for (const x of list) {
    const houseId = x && typeof x.houseId === 'string' ? x.houseId : '';
    if (!houseId || !houseIds.has(houseId) || seen.has(houseId)) return { error: 'badPrinters' };
    seen.add(houseId);
    // (Finishes switched off: a finish ticked while they were on is left out, never refused.)
    const ks = Array.isArray(x.kinds) ? [...new Set(x.kinds.map((k) => String(k).toLowerCase()))].filter((k) => opts.finishes || !finishes.KINDS.includes(k)) : [];
    // (A product made one way only: that way, without asking.)
    const use = ks.length ? ks : base.length === 1 ? base : [];
    if (!use.length || !use.every((k) => kinds.includes(k))) return { error: 'badKinds' };
    out.push({ houseId, kinds: use });
  }
  return { list: out };
}

/**
 * Once: the choices made before (a place per group, a product's own place, or "none") become each product's list,
 * with every kind of work the product has. Returns true when it wrote anything.
 */
function migrate(db, products, { none = 'none' } = {}) {
  if (db.productPrinters && typeof db.productPrinters === 'object') return false;
  const groups = db.groupHouses || {};
  const own = db.productHouses || {};
  const ids = new Set((db.printHouses || []).map((h) => h.id));
  const out = {};
  for (const p of products) {
    const h = own[p.id] ? (own[p.id] === none ? '' : own[p.id]) : groups[p.category] || '';
    const kinds = kindsOf(p);
    if (h && ids.has(h) && kinds.length) out[p.id] = [{ houseId: h, kinds }];
  }
  db.productPrinters = out;
  return true;
}

/** The places in a product's list that do every one of these kinds of work (no kinds: all of them). */
function forKinds(db, productId, kinds) {
  const want = (kinds || []).map((k) => String(k).toLowerCase()).filter(Boolean);
  return listOf(db, productId).filter((x) => want.every((k) => x.kinds.includes(k)));
}

/** A place deleted: out of every product's list. */
function dropHouse(db, houseId) {
  for (const [pid, list] of Object.entries(db.productPrinters || {})) {
    const left = list.filter((x) => x.houseId !== houseId);
    if (left.length) db.productPrinters[pid] = left;
    else delete db.productPrinters[pid];
  }
}

module.exports = { kindsOf, listOf, clean, migrate, forKinds, dropHouse };
