'use strict';

/**
 * #300 (no printing in house, picture ni-w3): «صرف» is for packing only. A made job's blanks leave on the hand-over slip
 * with the send, and POST /api/admin/warehouse/issue refuses it ('whIssueMade'). Shops still hold made jobs issued the
 * old way, before #300. A test of how those behave (the send panel, a hand-over refused, what is taken when done,
 * reservations, the books) writes that issue note straight into the shop's data, as the route did then
 * (src/wh-issue.js issueItems, unchanged): a state the screens can no longer make.
 *
 * `store`: the app's (app.locals.store); `itemIds`: one item id or several (paid orders of one place); `by`: the name on
 * the note. Answers as the route did: { status: 201, json: { note } } or { status: 409, json: { code } }.
 */
const crypto = require('crypto');
const whOut = require('../src/wh-issue');
const { dayOf } = require('../src/finance');

/** The pieces an item takes, as src/app.js whUseArgs counts them (the tests' products come in no packs). */
const piecesOf = (item) => (Array.isArray(item.quantities) && item.quantities.length ? item.quantities.reduce((n, l) => n + (Number(l.qty) || 0), 0) : Number(item.copies || item.qty) || 1);

function issuedBefore300(store, itemIds, { by = 'MAHMOUD' } = {}) {
  const ids = Array.isArray(itemIds) ? itemIds : [itemIds];
  const at = new Date().toISOString();
  const r = store.mutate((db) => {
    const entries = ids.map((id) => {
      const f = store.findItem(id);
      if (!f) throw new Error(`no item ${id}`);
      return { order: f.order, item: f.item, args: { pieces: Math.max(1, piecesOf(f.item)), sides: 0, atHouse: false } };
    });
    return whOut.issueItems(db, { entries, date: dayOf(at), at, by, newId: () => crypto.randomUUID() });
  });
  return r.error ? { status: 409, json: { code: r.error } } : { status: 201, json: { note: r.note } };
}

module.exports = { issuedBefore300 };
