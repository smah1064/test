#!/usr/bin/env node
'use strict';

/**
 * The lanterns' 3D preview data, made from the same parts the workshop cuts (scripts/lantern-drawings.js), so the
 * 3D lantern in the shop is the real one: every wall, its lattice holes, the plaque and its carving, the arch
 * overlay, the roof facets, the spines with the hanging ring, the cap plates and the base.
 *
 *   node scripts/lantern-3d.js        → public/mockups/lanterns/<id>.json
 *
 * Units mm. 2D parts are as drawn (x right, y DOWN); `z` values are heights from the floor. The browser
 * (public/js/preview3d.js, laserLantern) extrudes each part to the sheet thickness and puts it in place.
 * Run it again whenever the drawings change (test/lantern-3d.test.js checks the files are up to date).
 */
const fs = require('fs');
const path = require('path');
const L = require('./lantern-drawings');

const OUT = path.join(__dirname, '..', 'public', 'mockups', 'lanterns');
const TOL = 0.08; // mm: far below what shows on a screen
const r2 = (v) => Math.round(v * 20) / 20;
const loop = (pts) => L.simplifyClosed(pts, TOL).map(([x, y]) => [r2(x), r2(y)]);
const flat = (p) => ({ outline: loop(p.outline), holes: (p.holes || []).map(loop) });

function lanternData(id) {
  const model = JSON.parse(JSON.stringify(L.MODELS[id]));
  const r = L.build(model, { ...L.DEFAULTS });
  const t = L.DEFAULTS.thickness;
  const get = (suffix) => r.parts.find((p) => p.id === `${id}-${suffix}`);
  const plaquePart = get('plaque');
  const plaqueTop = model.plaque.top != null ? model.plaque.top : model.plaque.centerY - model.plaque.h / 2;
  const arch = get('arch');
  const B = model.base;
  const plateZ = B.skirtH;
  const steps = B.steps.map((s, i) => ({ ...flat(get(`step-${i + 1}`)), z: r.Z.zBaseTop - t * (i + 1) }));
  const caps = model.cap.map((c, i) => ({ ...flat(get(`cap-${i + 1}`)), z: r.Z.zBodyTop + t * i }));
  return {
    id,
    generator: 'scripts/lantern-3d.js',
    t,
    W: model.W,
    bodyH: model.bodyH,
    Z: r.Z,
    walls: { front: flat(get('wall-front')), side: flat(get('wall-back')) },
    plaque: { ...flat(plaquePart), top: r2(plaqueTop), engrave: plaquePart.engrave.map(loop), nameArea: r.plaque.nameArea },
    arch: arch ? flat(arch) : null,
    caps,
    roof: { r: model.roof.r, z: model.roof.z, facets: r.facets.map((f) => ({ outline: loop(f.trap), holes: f.holes.map(loop) })) },
    spines: { a: flat(get('spine-a')), b: flat(get('spine-b')) },
    collar: { ...flat(get('collar')), z: r.Z.zRoofTop },
    base: {
      plate: { ...flat(get('base-plate')), z: plateZ },
      steps,
      pocket: get('pocket-1') ? { ...flat(get('pocket-1')), z: r.Z.zBaseTop } : null,
      skirt: { ...flat(get('skirt-front')), w: model.W + 2 * B.plateOv - 2 * B.skirtInset, h: B.skirtH },
    },
  };
}

function build() {
  // (The Mashrabiya and Mihrab Lanterns have no 3D file yet: their domes, balls and acrylic parts need their own builder; their 3D tab is off.)
  return Object.keys(L.MODELS).filter((id) => !['mashrabiya', 'mihrab'].includes(L.MODELS[id].style)).map((id) => [id, JSON.stringify(lanternData(id))]);
}

if (require.main === module) {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [id, json] of build()) {
    fs.writeFileSync(path.join(OUT, `${id}.json`), json + '\n');
    console.log(`${id}.json  ${(json.length / 1024).toFixed(0)} KB`);
  }
}
module.exports = { build, lanternData, OUT };
