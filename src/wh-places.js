'use strict';

/**
 * «المخزن», phase 2: our places. Management, 3 Dec 2026: "The warehouse can be more than 1 place"
 * (docs/warehouse/places-plan.md; decisions W-82 … W-90; the pictures `docs/warehouse/pictures/pl-*`).
 *
 * Our places:
 * - `main`: today's warehouse. Every record with no placeId is there (W-26: nothing rewritten). It has no record until
 *   Management names it.
 * - `p-<id>`: the places Management adds («الأماكن»).
 *
 * The other kinds of place stay as they are: `h-…` a printer & workshop, `w-…` on the way from a supplier, and (stage 2)
 * `t-<transferId>` on the way between two of ours. All of them are ours in 1300.
 *
 *   db.whPlaces = [{ id, name: { en, ar }, address?, production?: true, archived?: true, createdAt, updatedAt? }]
 *   staff[].whPlaces = [placeId]   where a storekeeper or the Operations cover works (W-83, W-90 points 4–5)
 *
 * One place is the production place (W-84): orders are reserved and issued from it; `main` until Management picks
 * another. Management and Finance see every place; anyone else only the places ticked for them, or the production place
 * when none is (a storekeeper from before the places: nothing changes for him).
 *
 * Everything here is pure: it reads or changes the `db` it is given and returns { error } for a refusal (a message key,
 * checked before anything changes).
 */
const stock = require('./stock');

const MAIN = stock.MAIN;
const PREFIX = 'p-';
const TRANSIT = 't-';
const NAME_MAX = 40;
const ADDRESS_MAX = 120;
const MAX_PLACES = 20;
/** Today's warehouse before Management names it (the words the screens used before the places). */
const MAIN_NAME = { en: 'Warehouse', ar: 'المخزن' };

const isOurs = (id) => id === MAIN || (typeof id === 'string' && /^p-[A-Za-z0-9-]{1,40}$/.test(id));
const isTransit = (id) => typeof id === 'string' && id.startsWith(TRANSIT);
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const records = (db) => (Array.isArray(db.whPlaces) ? db.whPlaces : []);
const recordOf = (db, id) => records(db).find((r) => r.id === id) || null;

/** The production place: orders are reserved and issued from it (W-84). */
function production(db) {
  const r = records(db).find((x) => x.production && !x.archived && isOurs(x.id));
  return r ? r.id : MAIN;
}
/**
 * Our places, `main` first, then the others in the order they were added.
 * Each: { id, name: { en, ar }, address?, production, archived?, named, createdAt? (the places added) }. `archived`:
 * archived ones too.
 */
function list(db, { archived = false } = {}) {
  const prod = production(db);
  const main = recordOf(db, MAIN);
  const out = [];
  if (!(main && main.archived) || archived) {
    out.push({ id: MAIN, name: main && main.name ? main.name : { ...MAIN_NAME }, ...(main && main.address ? { address: main.address } : {}), production: prod === MAIN, ...(main && main.archived ? { archived: true } : {}), named: Boolean(main && main.name) });
  }
  for (const r of records(db)) {
    if (r.id === MAIN || !isOurs(r.id) || (r.archived && !archived)) continue;
    out.push({ id: r.id, name: r.name, ...(r.address ? { address: r.address } : {}), production: prod === r.id, ...(r.archived ? { archived: true } : {}), named: true, ...(r.createdAt ? { createdAt: r.createdAt } : {}) });
  }
  return out;
}
/** The ids of our places that are open (not archived). */
const liveIds = (db) => list(db).map((p) => p.id);
/** More than one place: the screens show the place switcher and say where each thing is. */
const several = (db) => liveIds(db).length > 1;
/** A place's name in a language (any kind of place we know of; '' when unknown). */
function nameOf(db, id, lang = 'en') {
  const p = list(db, { archived: true }).find((x) => x.id === id);
  if (!p) return '';
  return (p.name && (p.name[lang] || p.name.en || p.name.ar)) || '';
}

// ---------- Who works where (W-83) ----------
/** Whether a person sees every place: Management and Finance (and the emergency sign-in, which is Management). */
const seesAll = (who) => Boolean(who && (who.role === 'owner' || (who.roles || []).includes('owner') || (who.roles || []).includes('finance')));
/**
 * The places a person works in: null for every place (Management, Finance), else the ticked places that are open, or
 * the production place when none is.
 */
function scopeOf(db, who) {
  if (!who || seesAll(who)) return null;
  const u = (db.staff || []).find((x) => x.id === who.id);
  const live = new Set(liveIds(db));
  const mine = (u && Array.isArray(u.whPlaces) ? u.whPlaces : []).filter((id) => live.has(id));
  return mine.length ? mine : [production(db)];
}
/**
 * The place a screen asks for (`?place=`), for this person: { at: [placeIds], all, place } where `at` are the places
 * whose shelves count, or { error, status }.
 * - Nothing asked: every place for Management and Finance, else the person's first place.
 * - 'all': every place the person works in.
 * - an id: that place, if the person works there.
 */
function resolve(db, who, asked) {
  const live = liveIds(db);
  const scope = scopeOf(db, who);
  const mine = scope || live;
  const q = asked == null ? '' : String(asked);
  if (!q) return scope ? { at: [scope[0]], all: false, place: scope[0] } : { at: live, all: live.length > 1, place: live.length > 1 ? 'all' : live[0] };
  if (q === 'all') return { at: mine, all: mine.length > 1, place: mine.length > 1 ? 'all' : mine[0] };
  if (!live.includes(q)) return { error: 'whPlaceUnknown', status: 404 };
  if (!mine.includes(q)) return { error: 'whPlaceNotYours', status: 403 };
  return { at: [q], all: false, place: q };
}
/** May this person work in this place (receive, issue, count… there)? */
function worksIn(db, who, placeId) {
  const scope = scopeOf(db, who);
  return liveIds(db).includes(placeId) && (!scope || scope.includes(placeId));
}

// ---------- What a place holds ----------
/** Whether anything sits at a place: a lot not used up, or pieces owed there. */
function holds(db, placeId) {
  for (const l of db.stockLots || []) if (!l.void && !l.voided && l.left > 1e-9 && stock.placeOf(l) === placeId) return true;
  for (const x of db.stockMoves || []) if (x.owed > 1e-9 && !x.undone && stock.placeOf(x) === placeId) return true;
  return false;
}
/** Transfers on the way to or from a place (stage 2's notes; none before). */
/** Transfers on the way to or from a place: sent and not counted yet, or counted with a gap still waiting for Management. */
const onTheWayWith = (db, placeId) => (db.stockNotes || []).filter((n) => n.type === 'transfer' && (n.status === 'sent' || n.status === 'waiting') && (n.from === placeId || n.to === placeId));

// ---------- Management's changes («الأماكن») ----------
/** A name as sent: { en, ar } (either may be left out: the other is used for both), or { error }. */
function cleanName(v) {
  const n = v && typeof v === 'object' ? v : { en: v, ar: v };
  const en = text(n.en, NAME_MAX + 1);
  const ar = text(n.ar, NAME_MAX + 1);
  if (!en && !ar) return { error: 'whPlaceName' };
  if (en.length > NAME_MAX || ar.length > NAME_MAX) return { error: 'whPlaceNameLong' };
  return { name: { en: en || ar, ar: ar || en } };
}
const sameName = (a, b) => ['en', 'ar'].some((k) => a[k] && b[k] && a[k].toLocaleLowerCase() === b[k].toLocaleLowerCase());
/** The place already named so (in either language), or null. */
const nameTaken = (db, name, exceptId) => list(db).find((p) => p.id !== exceptId && sameName(p.name, name)) || null;
function cleanAddress(v) {
  const a = text(v, ADDRESS_MAX + 1);
  return a.length > ADDRESS_MAX ? { error: 'whPlaceAddressLong' } : { address: a };
}

/** A new place (W-82): it starts empty (its stock comes by transfer, receiving, or its own first count). */
function add(db, body, { id, at }) {
  const b = body || {};
  const n = cleanName(b.name);
  if (n.error) return n;
  const a = cleanAddress(b.address);
  if (a.error) return a;
  const taken = nameTaken(db, n.name);
  if (taken) return { error: 'whPlaceNameTaken', params: { name: taken.name } };
  if (records(db).filter((r) => r.id !== MAIN).length >= MAX_PLACES) return { error: 'whPlacesMax', params: { max: MAX_PLACES } };
  const place = { id: `${PREFIX}${id}`, name: n.name, ...(a.address ? { address: a.address } : {}), createdAt: at };
  if (!isOurs(place.id)) return { error: 'badRequest' };
  db.whPlaces = [...records(db), place];
  return { place };
}
/** Rename a place or change its address (today's `main` gets its record here, the first time it is named). */
function change(db, id, body, { at }) {
  const b = body || {};
  const cur = list(db).find((p) => p.id === id);
  if (!cur) return { error: 'whPlaceUnknown', status: 404 };
  const n = b.name !== undefined ? cleanName(b.name) : { name: cur.name };
  if (n.error) return n;
  const a = b.address !== undefined ? cleanAddress(b.address) : { address: cur.address || '' };
  if (a.error) return a;
  const taken = nameTaken(db, n.name, id);
  if (taken) return { error: 'whPlaceNameTaken', params: { name: taken.name } };
  const before = { name: cur.name, address: cur.address || '' };
  let r = recordOf(db, id);
  if (!r) { r = { id, createdAt: at }; db.whPlaces = [...records(db), r]; }
  r.name = n.name;
  if (a.address) r.address = a.address; else delete r.address;
  r.updatedAt = at;
  return { place: list(db).find((p) => p.id === id), before };
}
/**
 * Make a place the production place (W-84). Reservations already made stay where they are; new ones go to the new place
 * (W-90 point 2: the reservations are worked out from the orders when asked, so nothing is moved here).
 */
function setProduction(db, id, { at, by = null }) {
  if (!liveIds(db).includes(id)) return { error: 'whPlaceUnknown', status: 404 };
  const before = production(db);
  if (before === id) return { place: list(db).find((p) => p.id === id), before };
  for (const r of records(db)) if (r.production) { delete r.production; r.updatedAt = at; }
  if (id !== MAIN) {
    const r = recordOf(db, id);
    r.production = true;
    r.updatedAt = at;
  }
  // (Stage 3: when each place became the production place, so an order paid before the change stays reserved and is
  // issued where it was, W-90 point 2.)
  db.whProductionLog = [...(Array.isArray(db.whProductionLog) ? db.whProductionLog : []), { at, placeId: id, before, ...(by ? { by } : {}) }];
  return { place: list(db).find((p) => p.id === id), before };
}
/**
 * The production place at a moment (W-90 point 2): the one in effect then, from the log `setProduction` keeps; today's
 * when the moment is unknown, or when that place has been archived since (it holds nothing, so nothing waits there).
 */
function productionAt(db, when) {
  const now = production(db);
  const log = Array.isArray(db.whProductionLog) ? db.whProductionLog : [];
  if (!when || !log.length) return now;
  let id = log[0].before || MAIN;
  for (const x of log) if (String(x.at) <= String(when)) id = x.placeId;
  return liveIds(db).includes(id) ? id : now;
}
/**
 * The place an order's items are reserved at and issued from (W-84): the production place when it was paid (when it was
 * placed, for an order with no payment time).
 */
const orderPlace = (db, order) => productionAt(db, order && ((order.payment && order.payment.paidAt) || order.createdAt));
/**
 * Archive a place (W-89, W-90 point 3): only when it holds nothing and nothing is on the way to or from it, and never the
 * production place (another place takes over first). Its ticks are taken off the people who had it.
 */
function archive(db, id, { at }) {
  const cur = list(db).find((p) => p.id === id);
  if (!cur) return { error: 'whPlaceUnknown', status: 404 };
  if (cur.production) return { error: 'whPlaceProduction' };
  if (liveIds(db).length < 2) return { error: 'whPlaceLast' };
  if (holds(db, id)) return { error: 'whPlaceHolds', params: { name: cur.name } };
  if (onTheWayWith(db, id).length) return { error: 'whPlaceOnTheWay', params: { name: cur.name } };
  let r = recordOf(db, id);
  if (!r) { r = { id, name: cur.name, createdAt: at }; db.whPlaces = [...records(db), r]; }
  r.archived = true;
  r.updatedAt = at;
  const off = [];
  for (const u of db.staff || []) {
    if (!Array.isArray(u.whPlaces) || !u.whPlaces.includes(id)) continue;
    u.whPlaces = u.whPlaces.filter((x) => x !== id);
    if (!u.whPlaces.length) delete u.whPlaces;
    off.push(u.id);
  }
  return { place: { ...cur, archived: true }, off };
}

/**
 * The places ticked for one person (W-90 points 4–5): a storekeeper needs at least one; Management and Finance see every
 * place and get none. `ids`: the places as sent.
 */
function setStaffPlaces(db, u, ids, { rolesOf }) {
  if (!Array.isArray(ids) || ids.length > MAX_PLACES + 1 || !ids.every((x) => typeof x === 'string') || new Set(ids).size !== ids.length) return { error: 'badRequest' };
  const rs = rolesOf(u);
  if (rs.includes('owner') || rs.includes('finance')) return { error: 'whPlacesAll' };
  if (!rs.includes('warehouse') && !rs.includes('operations')) return { error: 'whPlacesRole' };
  const live = liveIds(db);
  if (!ids.every((x) => live.includes(x))) return { error: 'whPlaceUnknown', status: 404 };
  if (!ids.length && rs.includes('warehouse')) return { error: 'whPlacesNone' };
  const before = Array.isArray(u.whPlaces) ? [...u.whPlaces] : [];
  const keep = live.filter((x) => ids.includes(x));
  if (keep.length) u.whPlaces = keep; else delete u.whPlaces;
  return { places: keep, before };
}

module.exports = {
  MAIN, PREFIX, TRANSIT, MAIN_NAME, NAME_MAX, ADDRESS_MAX, MAX_PLACES,
  isOurs, isTransit, production, productionAt, orderPlace, list, liveIds, several, nameOf,
  seesAll, scopeOf, resolve, worksIn, holds, onTheWayWith,
  cleanName, add, change, setProduction, archive, setStaffPlaces,
};
