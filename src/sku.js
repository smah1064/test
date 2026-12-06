'use strict';

/**
 * Product codes (SKU), Management's decision of 1 Dec 2026 (#136): plain numbers, product-colour-size, e.g. 1001-02-02 =
 * product 1001 (the classic T-shirt), its colour 02 (black), its size 02 (M). Given automatically in catalogue order and
 * fixed: a new product, colour or size gets the next free number, and a number is never reused (a product taken off
 * sale keeps its own). Colours and sizes are numbered per product. Always three parts, even for a product with one
 * colour or one size (the white mug 11 oz: 1006-01-01), so a code never changes shape or meaning when a colour or a
 * size is added later (Management, 1 Dec 2026, #137; it replaced "a part left out when there is one"). Each order item
 * keeps the code it was given when ordered. Customers never see them.
 *
 * Kept in the store as db.skus = { next, products: { [productId]: { n, colors: { id: k }, sizes: { id: k }, nc, ns } } }.
 */
const FIRST = 1001;
const pad = (k) => String(k).padStart(2, '0');

/** Numbers for every product, colour and size not numbered yet (in catalogue order). Returns true when any was given. */
function ensure(db, products) {
  let changed = false;
  if (!db.skus || typeof db.skus !== 'object') { db.skus = { next: FIRST, products: {} }; changed = true; }
  const s = db.skus;
  s.products ||= {};
  if (!Number.isInteger(s.next) || s.next < FIRST) s.next = FIRST;
  for (const p of products) {
    if (!p || !p.id) continue;
    let e = s.products[p.id];
    if (!e) {
      e = s.products[p.id] = { n: s.next, colors: {}, sizes: {}, nc: 1, ns: 1 };
      s.next += 1;
      changed = true;
    }
    for (const c of p.colors || []) if (c && c.id && !Object.hasOwn(e.colors, c.id)) { e.colors[c.id] = e.nc; e.nc += 1; changed = true; }
    for (const z of p.sizes || []) if (z && z.id && !Object.hasOwn(e.sizes, z.id)) { e.sizes[z.id] = e.ns; e.ns += 1; changed = true; }
  }
  return changed;
}

/** Anything not numbered yet (a cheap check, run with every request before ensure() is asked to write). */
function needs(db, products) {
  const s = db && db.skus && db.skus.products;
  if (!s) return true;
  return products.some((p) => p && p.id && (!s[p.id] || (p.colors || []).some((c) => c && c.id && !Object.hasOwn(s[p.id].colors, c.id)) || (p.sizes || []).some((z) => z && z.id && !Object.hasOwn(s[p.id].sizes, z.id))));
}

/** A product's numbers as the dashboard shows them: { n, colors: { id: '02' }, sizes: { id: '02' } }, or null. */
function numbersOf(db, product) {
  const e = db && db.skus && db.skus.products && product && db.skus.products[product.id];
  if (!e) return null;
  const two = (m) => Object.fromEntries(Object.entries(m || {}).map(([k, v]) => [k, pad(v)]));
  return { n: e.n, colors: two(e.colors), sizes: two(e.sizes) };
}

/**
 * The code of a product in a colour and a size: always «1001-02-02» (#137). A product with no colour list (or no size
 * list) takes 01 for that part; a colour or size not numbered (unknown) gives no code.
 */
function codeOf(db, product, colorId, sizeId) {
  const e = db && db.skus && db.skus.products && product && db.skus.products[product.id];
  if (!e) return null;
  const part = (list, map, id) => {
    if (!(list || []).length) return pad(1);
    const k = id && Object.hasOwn(map, id) ? map[id] : (list.length === 1 && Object.hasOwn(map, list[0].id) ? map[list[0].id] : null);
    return k ? pad(k) : null;
  };
  const c = part(product.colors, e.colors, colorId);
  const z = part(product.sizes, e.sizes, sizeId);
  return c && z ? `${e.n}-${c}-${z}` : null;
}

/** Typed in a search: «1001», «1001-02» or «1001-02-02» (Arabic digits too, spaces or no dashes allowed). Or null. */
function readCode(q) {
  const s = String(q || '').replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0)).trim();
  const m = /^(\d{4})(?:[-\s/]?(\d{2}))?(?:[-\s/]?(\d{2}))?$/.exec(s);
  return m ? [m[1], m[2], m[3]].filter(Boolean).join('-') : null;
}

module.exports = { FIRST, ensure, needs, numbersOf, codeOf, readCode };
