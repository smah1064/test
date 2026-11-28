'use strict';

// The lanterns' 3D preview is built from the parts the workshop cuts (scripts/lantern-3d.js → public/mockups/
// lanterns/). The stored files must match the drawings exactly, so the 3D lantern is the one that gets made.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { build, OUT } = require('../scripts/lantern-3d');
const { getProduct } = require('../src/products');

test('lantern 3D files are up to date with the workshop drawings (run node scripts/lantern-3d.js)', () => {
  for (const [id, json] of build()) {
    const stored = fs.readFileSync(path.join(OUT, `${id}.json`), 'utf8');
    assert.strictEqual(stored, json + '\n', `${id}.json is out of date`);
  }
});

test('each lantern product points at its 3D file, with walls, plaque, roof, spines and base', () => {
  for (const id of ['familyfanous', 'arabesquelantern']) {
    const m = getProduct(id).model;
    assert.strictEqual(m.type, 'lantern');
    assert.strictEqual(m.no3d, true, `${id}: 3D tab off for now (owner, 28 Nov)`);
    const file = path.join(__dirname, '..', 'public', m.lantern.data);
    const d = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.ok(d.walls.front.holes.length > 20 && d.walls.side.holes.length > 20, `${id}: lattice walls`);
    assert.strictEqual(d.roof.facets.length, 4);
    assert.ok(d.plaque.engrave.length >= 2 && d.plaque.nameArea.w > 0);
    assert.ok(d.spines.a.outline.length > 20, `${id}: spine A carries the ring`);
    assert.strictEqual(d.Z.zRoofTop + d.t + d.Z.stem + (id === 'familyfanous' ? 26 : 22), 300, `${id}: 300 mm tall`);
  }
});
