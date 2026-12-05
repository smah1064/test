'use strict';

// «المخزن», phase 2, stage 1: our places (Management, 3 Dec 2026; docs/warehouse/places-plan.md; W-82 … W-90).
// src/wh-places.js: the places and their names, the production place, who works where, and Management's changes with
// their rules (a name used once, a place archived only empty and not the production place, a storekeeper with at least
// one place).
const test = require('node:test');
const assert = require('node:assert');
const places = require('../src/wh-places');
const roles = require('../src/roles');

const AT = '2026-12-17T10:00:00.000Z';
const fresh = () => ({ staff: [
  { id: 'mahmoud', username: 'mahmoud', roles: ['warehouse'] },
  { id: 'karim', username: 'karim', roles: ['warehouse'] },
  { id: 'ahmed', username: 'ahmed', roles: ['operations'] },
  { id: 'mona', username: 'mona', roles: ['finance'] },
  { id: 'sara', username: 'sara', roles: ['marketing'] },
], stockLots: [], stockMoves: [], stockNotes: [] });
const who = (db, id) => { const u = db.staff.find((x) => x.id === id); const rs = roles.rolesOf(u); return { id, roles: rs, role: roles.mainRole(rs) }; };
const OWNER = { id: 'owner', roles: ['owner'], role: 'owner' };
const twoPlaces = () => {
  const db = fresh();
  const r = places.add(db, { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' }, address: 'مدينة نصر، مكرم عبيد' }, { id: 'nasr', at: AT });
  assert.ok(r.place, JSON.stringify(r));
  return db;
};

test('one place (today): only `main`, named as before, the production place; no switcher', () => {
  const db = fresh();
  assert.deepStrictEqual(places.list(db), [{ id: 'main', name: { en: 'Warehouse', ar: 'المخزن' }, production: true, named: false }]);
  assert.strictEqual(places.production(db), 'main');
  assert.strictEqual(places.several(db), false);
  // Everyone works in the one place, and a screen asking for nothing gets it.
  for (const w of [OWNER, who(db, 'mahmoud'), who(db, 'mona')]) assert.deepStrictEqual(places.resolve(db, w), { at: ['main'], all: false, place: 'main' }, w.id);
  assert.deepStrictEqual(places.resolve(db, OWNER, 'all'), { at: ['main'], all: false, place: 'main' });
});

test('Management adds a place: it starts empty, after `main`; names are used once (either language), a name is needed', () => {
  const db = twoPlaces();
  assert.deepStrictEqual(places.list(db).map((p) => [p.id, p.name.ar, p.production]), [['main', 'المخزن', true], ['p-nasr', 'مخزن مدينة نصر', false]]);
  assert.strictEqual(places.list(db)[1].address, 'مدينة نصر، مكرم عبيد');
  assert.strictEqual(places.several(db), true);
  assert.strictEqual(places.holds(db, 'p-nasr'), false);
  assert.deepStrictEqual(places.add(db, { name: { ar: 'مخزن مدينة نصر' } }, { id: 'x', at: AT }), { error: 'whPlaceNameTaken', params: { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' } } });
  assert.strictEqual(places.add(db, { name: { en: 'NASR CITY STORE', ar: 'غيره' } }, { id: 'x', at: AT }).error, 'whPlaceNameTaken', 'the same English name, any case');
  assert.strictEqual(places.add(db, { name: { en: ' ', ar: '' } }, { id: 'x', at: AT }).error, 'whPlaceName');
  assert.strictEqual(places.add(db, { name: { ar: 'x'.repeat(41) } }, { id: 'x', at: AT }).error, 'whPlaceNameLong');
  // One language given: used for both.
  const one = places.add(db, { name: 'مخزن الإسكندرية' }, { id: 'alex', at: AT });
  assert.deepStrictEqual(one.place.name, { en: 'مخزن الإسكندرية', ar: 'مخزن الإسكندرية' });
  assert.strictEqual(places.list(db).length, 3);
});

test('renaming today\'s `main` gives it its record; nothing else changes (no number, no place id)', () => {
  const db = twoPlaces();
  const r = places.change(db, 'main', { name: { ar: 'المخزن الرئيسي', en: 'Main warehouse' }, address: 'المعادي، شارع ٩' }, { at: AT });
  assert.deepStrictEqual(r.before, { name: { en: 'Warehouse', ar: 'المخزن' }, address: '' });
  assert.deepStrictEqual(places.list(db)[0], { id: 'main', name: { ar: 'المخزن الرئيسي', en: 'Main warehouse' }, address: 'المعادي، شارع ٩', production: true, named: true });
  assert.strictEqual(places.nameOf(db, 'main', 'ar'), 'المخزن الرئيسي');
  assert.strictEqual(places.change(db, 'p-nasr', { name: { en: 'Main warehouse' } }, { at: AT }).error, 'whPlaceNameTaken');
  assert.strictEqual(places.change(db, 'p-none', { name: 'x' }, { at: AT }).error, 'whPlaceUnknown');
  // An address taken off.
  places.change(db, 'main', { address: '' }, { at: AT });
  assert.strictEqual(places.list(db)[0].address, undefined);
});

test('the production place: one at a time; back to `main` clears the others', () => {
  const db = twoPlaces();
  assert.deepStrictEqual(places.setProduction(db, 'p-nasr', { at: AT }).before, 'main');
  assert.strictEqual(places.production(db), 'p-nasr');
  assert.deepStrictEqual(places.list(db).map((p) => p.production), [false, true]);
  places.setProduction(db, 'main', { at: AT });
  assert.strictEqual(places.production(db), 'main');
  assert.ok(!db.whPlaces.some((r) => r.production));
  assert.strictEqual(places.setProduction(db, 'p-gone', { at: AT }).error, 'whPlaceUnknown');
});

test('archiving: never the production place or the last one; only empty, with nothing on the way; ticks taken off', () => {
  const db = twoPlaces();
  db.staff.find((u) => u.id === 'karim').whPlaces = ['p-nasr'];
  db.staff.find((u) => u.id === 'mahmoud').whPlaces = ['main', 'p-nasr'];
  assert.strictEqual(places.archive(db, 'main', { at: AT }).error, 'whPlaceProduction');
  db.stockLots.push({ id: 'l1', materialId: 'tee', qty: 6, left: 6, placeId: 'p-nasr' });
  assert.deepStrictEqual(places.archive(db, 'p-nasr', { at: AT }), { error: 'whPlaceHolds', params: { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' } } });
  db.stockLots[0].left = 0;
  db.stockNotes.push({ id: 'n1', type: 'transfer', status: 'sent', from: 'main', to: 'p-nasr' });
  assert.strictEqual(places.archive(db, 'p-nasr', { at: AT }).error, 'whPlaceOnTheWay');
  db.stockNotes[0].status = 'received';
  const r = places.archive(db, 'p-nasr', { at: AT });
  assert.deepStrictEqual(r.off, ['mahmoud', 'karim']);
  assert.deepStrictEqual(places.list(db).map((p) => p.id), ['main']);
  assert.deepStrictEqual(places.list(db, { archived: true }).map((p) => [p.id, Boolean(p.archived)]), [['main', false], ['p-nasr', true]]);
  assert.deepStrictEqual(db.staff.find((u) => u.id === 'mahmoud').whPlaces, ['main']);
  assert.strictEqual(db.staff.find((u) => u.id === 'karim').whPlaces, undefined, 'none left: the production place');
  assert.strictEqual(places.archive(db, 'main', { at: AT }).error, 'whPlaceProduction');
  // (The last open place can't go, even when another is the production place.)
  const two = twoPlaces();
  places.setProduction(two, 'p-nasr', { at: AT });
  assert.ok(places.archive(two, 'main', { at: AT }).place, '`main` empty, not the production place');
  assert.strictEqual(places.archive(two, 'p-nasr', { at: AT }).error, 'whPlaceProduction');
});

test('who works where: Management and Finance every place; a storekeeper his ticked places, or the production place', () => {
  const db = twoPlaces();
  assert.strictEqual(places.scopeOf(db, OWNER), null);
  assert.strictEqual(places.scopeOf(db, who(db, 'mona')), null);
  assert.deepStrictEqual(places.scopeOf(db, who(db, 'mahmoud')), ['main'], 'no ticks: the production place');
  db.staff.find((u) => u.id === 'karim').whPlaces = ['p-nasr'];
  assert.deepStrictEqual(places.scopeOf(db, who(db, 'karim')), ['p-nasr']);
  // The screens: Management sees «كل الأماكن» first; Karim his place; a place not his is refused.
  assert.deepStrictEqual(places.resolve(db, OWNER), { at: ['main', 'p-nasr'], all: true, place: 'all' });
  assert.deepStrictEqual(places.resolve(db, OWNER, 'p-nasr'), { at: ['p-nasr'], all: false, place: 'p-nasr' });
  assert.deepStrictEqual(places.resolve(db, who(db, 'karim')), { at: ['p-nasr'], all: false, place: 'p-nasr' });
  assert.deepStrictEqual(places.resolve(db, who(db, 'karim'), 'all'), { at: ['p-nasr'], all: false, place: 'p-nasr' });
  assert.deepStrictEqual(places.resolve(db, who(db, 'karim'), 'main'), { error: 'whPlaceNotYours', status: 403 });
  assert.deepStrictEqual(places.resolve(db, OWNER, 'p-zzz'), { error: 'whPlaceUnknown', status: 404 });
  assert.strictEqual(places.worksIn(db, who(db, 'karim'), 'p-nasr'), true);
  assert.strictEqual(places.worksIn(db, who(db, 'karim'), 'main'), false);
  assert.strictEqual(places.worksIn(db, OWNER, 'main'), true);
  // Two places ticked: «كل الأماكن» is both, the first place by default.
  db.staff.find((u) => u.id === 'mahmoud').whPlaces = ['p-nasr', 'main'];
  assert.deepStrictEqual(places.scopeOf(db, who(db, 'mahmoud')), ['p-nasr', 'main']);
  assert.deepStrictEqual(places.resolve(db, who(db, 'mahmoud'), 'all'), { at: ['p-nasr', 'main'], all: true, place: 'all' });
});

test('ticking a person\'s places: a storekeeper needs one; the Operations cover may have none; never Management or Finance', () => {
  const db = twoPlaces();
  const u = (id) => db.staff.find((x) => x.id === id);
  const set = (id, ids) => places.setStaffPlaces(db, u(id), ids, { rolesOf: roles.rolesOf });
  assert.deepStrictEqual(set('karim', ['p-nasr']), { places: ['p-nasr'], before: [] });
  assert.deepStrictEqual(u('karim').whPlaces, ['p-nasr']);
  assert.deepStrictEqual(set('mahmoud', ['p-nasr', 'main']).places, ['main', 'p-nasr'], 'kept in the places\' order');
  assert.strictEqual(set('karim', []).error, 'whPlacesNone');
  assert.deepStrictEqual(u('karim').whPlaces, ['p-nasr'], 'refused: nothing changed');
  assert.deepStrictEqual(set('ahmed', ['main']).places, ['main']);
  assert.deepStrictEqual(set('ahmed', []).places, []);
  assert.strictEqual(u('ahmed').whPlaces, undefined);
  assert.strictEqual(set('mona', ['main']).error, 'whPlacesAll');
  assert.strictEqual(set('sara', ['main']).error, 'whPlacesRole');
  assert.strictEqual(set('karim', ['p-zzz']).error, 'whPlaceUnknown');
  assert.strictEqual(set('karim', ['main', 'main']).error, 'badRequest');
  assert.strictEqual(set('karim', 'main').error, 'badRequest');
});
