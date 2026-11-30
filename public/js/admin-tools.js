/*
 * Production tools, the approved redesign (QA #67, stage 5: docs/uiux/admin-redesign-2026-11-29, production/README.md,
 * sections 3 and 4): DTF film and Printing houses. The parts that need none of the dashboard's state:
 *   - who prints what: a printing house per group of products with single products set apart (the server's rule in
 *     src/app.js, houseOfProduct): the page's view of it, group by group;
 *   - the counted words («منتج واحد / منتجين / ٣ منتجات / ١١ منتج», «استثناء واحد / استثناءين / ٣ استثناءات»);
 *   - the film screen's "N of M chosen".
 * The screens themselves are drawn by renderFilm and renderHouses in admin.js. Tested in test/admin-tools.test.js.
 */
window.AdminTools = (() => {
  'use strict';

  /** A product set apart with no printing house at all (the server's NO_HOUSE). */
  const NONE = 'none';

  /** «منتج واحد», «منتجين», «٣ منتجات», «١١ منتج» / "1 product", "3 products". `num` writes the digits. */
  function counted(n, lang, num, w) {
    const N = num(n);
    if (lang !== 'ar') return n === 1 ? `1 ${w.one}` : `${N} ${w.many}`;
    if (n === 0) return `${N} ${w.arMany}`;
    if (n === 1) return w.arOne;
    if (n === 2) return w.arTwo;
    return n <= 10 ? `${N} ${w.arFew}` : `${N} ${w.arMany}`;
  }
  const PRODUCTS = { one: 'product', many: 'products', arOne: 'منتج واحد', arTwo: 'منتجين', arFew: 'منتجات', arMany: 'منتج' };
  const EXCEPTIONS = { one: 'exception', many: 'exceptions', arOne: 'استثناء واحد', arTwo: 'استثناءين', arFew: 'استثناءات', arMany: 'استثناء' };
  const products = (n, lang, num) => counted(n, lang, num, PRODUCTS);
  const exceptions = (n, lang, num) => counted(n, lang, num, EXCEPTIONS);

  /**
   * Who prints what, group by group, from GET /api/admin/houses ({ houses, products, categories, groupHouses,
   * productHouses }); `typed` holds choices sent for Management's approval, shown as picked until decided
   * ({ ['g:' + category]: houseId, ['p:' + productId]: houseId | 'none' | '' }).
   *   groups: [{ id, name, house (the group's, '' = not set), products: [{ id, name, archived, own, house, exception }],
   *              exceptions }]   (groups with no products are left out)
   *   set / total: products that have a printing house, of all listed
   *   uses(houseId): how many products go to it
   */
  function view(d, typed = {}) {
    const known = new Set((d.houses || []).map((h) => h.id));
    const ok = (id) => (id && known.has(id) ? id : '');
    const groupOf = (cid) => ok(`g:${cid}` in typed ? typed[`g:${cid}`] : (d.groupHouses || {})[cid]);
    const ownOf = (pid) => {
      const v = `p:${pid}` in typed ? typed[`p:${pid}`] : (d.productHouses || {})[pid];
      return v === NONE ? NONE : ok(v);
    };
    const groups = [];
    const use = {};
    let set = 0;
    let total = 0;
    for (const c of d.categories || []) {
      const list = (d.products || []).filter((p) => p.category === c.id);
      if (!list.length) continue;
      const house = groupOf(c.id);
      const rows = list.map((p) => {
        let own = ownOf(p.id);
        // (What the group says is no exception, as on the server.)
        if (own === house || (own === NONE && !house)) own = '';
        const goes = own ? (own === NONE ? '' : own) : house;
        if (goes) { use[goes] = (use[goes] || 0) + 1; set += 1; }
        total += 1;
        return { id: p.id, name: p.name, archived: Boolean(p.archived), own, house: goes, exception: Boolean(own) };
      });
      groups.push({ id: c.id, name: c.name, house, products: rows, exceptions: rows.filter((r) => r.exception).length });
    }
    return { groups, set, total, uses: (id) => use[id] || 0 };
  }

  /** The film screen's heading count and its one link: everything chosen offers "choose none", else "choose all". */
  const filmCount = (picked, all) => ({ picked, all, link: all > 0 && picked === all ? 'none' : 'all' });

  return { NONE, products, exceptions, view, filmCount };
})();
