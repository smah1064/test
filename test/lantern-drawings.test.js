'use strict';
// Laser-cut drawings for the two wooden Ramadan lanterns (scripts/lantern-drawings.js, PROTOTYPE): the generator
// writes every file, both lanterns are 300 mm tall, the SVGs are sized in mm, the DXFs read back with the CUT /
// ENGRAVE layers and $INSUNITS 4, --slot changes the slots, no part overlaps another, and the lattice keeps its webs.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'lantern-drawings.js');
const gen = require(SCRIPT);
const MODELS = ['familyfanous', 'arabesquelantern'];
const NEW = 'mashrabiyalantern'; // third lantern: slim, wood + gold mirror acrylic
const FILES = [
  'familyfanous-body.svg', 'familyfanous-body.dxf', 'familyfanous-assembly.svg',
  'arabesquelantern-body.svg', 'arabesquelantern-body.dxf', 'arabesquelantern-assembly.svg',
  'mashrabiyalantern-body.svg', 'mashrabiyalantern-body.dxf', 'mashrabiyalantern-acrylic.svg', 'mashrabiyalantern-acrylic.dxf', 'mashrabiyalantern-assembly.svg',
  'slot-fit-test.svg', 'slot-fit-test.dxf', 'lanterns.json', 'README.md',
];
const dirs = [];
function run(args) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-'));
  dirs.push(dir);
  execFileSync(process.execPath, [SCRIPT, '--out', dir, ...args], { stdio: 'pipe' });
  return dir;
}
test.after(() => { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); });

const A = run(['--thickness', '3', '--slot', '3.1', '--kerf', '0.15']);
const B = run(['--slot', '3.3', '--res', '3']);
const read = (dir, f) => fs.readFileSync(path.join(dir, f), 'utf8');
const json = (dir) => JSON.parse(read(dir, 'lanterns.json'));

/** The [w, h] of each path with class="slot" in an SVG. */
function slotSizes(svg) {
  return [...svg.matchAll(/<path class="slot" d="([^"]+)"/g)].map((m) => {
    const n = m[1].match(/-?\d+(\.\d+)?/g).map(Number);
    const xs = n.filter((_, i) => i % 2 === 0); const ys = n.filter((_, i) => i % 2 === 1);
    return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  });
}

test('the generator writes every drawing, the assembly sheets, the slot test, the JSON and the README', () => {
  for (const f of FILES) assert.ok(fs.statSync(path.join(A, f)).size > 500, `${f} is missing or empty`);
  const readme = read(A, 'README.md');
  assert.match(readme, /node scripts\/lantern-drawings\.js --thickness 3 --slot 3\.1 --kerf 0\.15/);
  assert.match(readme, /PROTOTYPE/);
});

test('both lanterns are 300 mm from the feet to the top of the ring, with the size and the name area reported', () => {
  const s = json(A);
  for (const m of MODELS) {
    const d = s.models[m];
    assert.strictEqual(d.overallMm.H, 300);
    assert.ok(Math.abs(d.heightCheckMm - 300) < 1e-6, `${m}: stack adds up to ${d.heightCheckMm}`);
    const st = d.stackMm;
    assert.ok(Math.abs(st.base + st.body + st.cap + st.dome + st.collar + st.ringStem + st.ringOD - 300) < 0.11);
    assert.ok(d.overallMm.W >= d.bodyMm.W && d.overallMm.D === d.overallMm.W, 'square plan, base at least the body');
    assert.ok(d.nameAreaMm.w > 40 && d.nameAreaMm.h >= 15, `${m}: name area ${d.nameAreaMm.w} × ${d.nameAreaMm.h}`);
    assert.ok(d.nameAreaMm.w < d.plaqueMm.w && d.nameAreaMm.h < d.plaqueMm.h);
    const svg = read(A, `${m}-body.svg`);
    assert.ok(svg.includes(`× ${d.overallMm.W} × 300 mm`), 'the title block gives W × D × H');
    assert.ok(svg.includes(`NAME AREA ${d.nameAreaMm.w} × ${d.nameAreaMm.h} mm`));
  }
  // a thicker sheet changes the stack, the ring stem takes it up: still 300
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-')); dirs.push(dir);
  const { summary } = gen.generate({ out: dir, thickness: 3.3, slot: 3.4, res: 3 });
  for (const m of [...MODELS, NEW]) assert.ok(Math.abs(summary.models[m].heightCheckMm - 300) < 1e-6);
});

test('the Mashrabiya Lantern is 300 mm tall (one part takes up the thickness), with its size and the 44 × 30 name area reported', () => {
  const d = json(A).models[NEW];
  assert.deepStrictEqual(d.overallMm, { W: 100, D: 100, H: 300 });
  assert.deepStrictEqual(d.bodyMm, { W: 90, D: 90, H: 176 });
  assert.strictEqual(d.heightCheckMm, 300);
  const st = d.stackMm;
  assert.ok(Math.abs(st.base + st.body + st.lid + st.plainRings + st.drum + st.onion + st.pinStem + st.crescent - 300) < 0.11);
  assert.deepStrictEqual(d.nameAreaMm.w, 44); assert.deepStrictEqual(d.nameAreaMm.h, 30);
  assert.ok(d.plaqueMm.w === 62 && d.plaqueMm.backingMm === 68);
  const svg = read(A, `${NEW}-body.svg`);
  assert.ok(svg.includes('NAME AREA 44 × 30 mm') && svg.includes('× 100 × 300 mm'));
  // the dashed name area on the plaque is 44 × 30 and lies inside the wood plaque
  const dashed = [...svg.matchAll(/<path d="(M[^"]+)" fill="none" stroke="#9a9a9a"/g)].map((m) => m[1].match(/-?\d+(\.\d+)?/g).map(Number));
  assert.strictEqual(dashed.length, 1);
  const xs = dashed[0].filter((_, i) => i % 2 === 0); const ys = dashed[0].filter((_, i) => i % 2 === 1);
  assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 44) < 1e-6 && Math.abs(Math.max(...ys) - Math.min(...ys) - 30) < 1e-6);
  // thicker / thinner sheet: the stack changes, the height does not
  for (const t of [2.8, 3.3]) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-')); dirs.push(dir);
    const { summary } = gen.generate({ out: dir, thickness: t, slot: t + 0.1, res: 3 });
    const m = summary.models[NEW]; const s2 = m.stackMm;
    assert.strictEqual(m.heightCheckMm, 300);
    assert.ok(Math.abs(s2.base + s2.body + s2.lid + s2.plainRings + s2.drum + s2.onion + s2.pinStem + s2.crescent - 300) < 0.11, `thickness ${t}`);
    assert.ok(s2.pinStem >= 2 - 1e-9);
  }
});

test('every SVG is sized in mm with a matching viewBox and carries the PROTOTYPE warning in English and Arabic', () => {
  for (const f of FILES.filter((x) => x.endsWith('.svg'))) {
    const svg = read(A, f);
    const m = svg.match(/<svg[^>]*\swidth="([\d.]+)mm" height="([\d.]+)mm" viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    assert.ok(m, `${f}: width/height in mm`);
    assert.strictEqual(Number(m[1]), Number(m[3])); assert.strictEqual(Number(m[2]), Number(m[4]));
    assert.ok(svg.includes('PROTOTYPE – not for production until the workshop confirms material thickness, joint fit and LED dimensions'), f);
    assert.ok(svg.includes('نموذج أولي – ليس للإنتاج قبل تأكيد الورشة لسُمك الخامة وتركيب الوصلات ومقاس الـ LED'), f);
  }
  for (const m of [...MODELS, NEW]) {
    const svg = read(A, `${m}-body.svg`);
    assert.match(svg, /<g id="CUT" fill="none" stroke="#ff0000" stroke-width="0.1">/);
    assert.match(svg, /<g id="ENGRAVE" fill="#000000"/);
    assert.match(svg, /<g id="SCORE" fill="none" stroke="#0000ff"/);
    if (m !== NEW) assert.match(svg, /<path id="eng-[\w-]+plaque" d="M/, 'the plaque engraving is on ENGRAVE');
    else assert.match(svg, /<path id="eng-mashrabiyalantern-hatch-grip" d="M/, 'the hatch arrow is on ENGRAVE (the plaque is blank)');
  }
});

test('the DXFs read back: R12, mm ($INSUNITS 4), CUT / ENGRAVE / SCORE layers, closed polylines', () => {
  for (const f of FILES.filter((x) => x.endsWith('.dxf'))) {
    const r = gen.validateDxf(read(A, f));
    assert.strictEqual(r.insunits, 4, f);
    assert.strictEqual(r.version, 'AC1009', f);
    for (const l of ['CUT', 'ENGRAVE', 'SCORE']) assert.ok(r.layers.has(l), `${f}: layer ${l}`);
    assert.ok(r.used.CUT > (f.includes('acrylic') ? 7 : 10), `${f}: cut outlines`);
  }
  for (const m of [...MODELS, NEW]) assert.ok(gen.validateDxf(read(A, `${m}-body.dxf`)).used.ENGRAVE > 0, `${m}: engraving in the DXF`);
  assert.throws(() => gen.validateDxf('0\nSECTION\n2\nENTITIES\n0\nVERTEX\n8\nCUT\n0\nEOF\n'), /VERTEX outside POLYLINE/);
});

test('--slot sets the width of every slot (the fit-test strip keeps its 2.8 … 3.4 range)', () => {
  for (const m of [...MODELS, NEW]) {
    const a = slotSizes(read(A, `${m}-body.svg`)); const b = slotSizes(read(B, `${m}-body.svg`));
    assert.ok(a.length >= 16 && a.length === b.length, `${m}: ${a.length} slots`);
    for (const [w, h] of a) assert.ok(Math.abs(Math.min(w, h) - 3.1) < 0.002, `${m}: slot ${w} × ${h}`);
    for (const [w, h] of b) assert.ok(Math.abs(Math.min(w, h) - 3.3) < 0.002, `${m}: slot ${w} × ${h}`);
    // slot length = tab + (slot − thickness): 0.2 mm longer at --slot 3.3
    const la = a.map(([w, h]) => Math.max(w, h)).sort((x, y) => x - y); const lb = b.map(([w, h]) => Math.max(w, h)).sort((x, y) => x - y);
    la.forEach((l, i) => assert.ok(Math.abs(lb[i] - l - 0.2) < 0.002));
  }
  const strip = slotSizes(read(B, 'slot-fit-test.svg')).map(([w]) => Math.round(w * 10) / 10);
  assert.deepStrictEqual(strip, [2.8, 2.9, 3, 3.1, 3.2, 3.3, 3.4]);
});

test('no part overlaps another on the sheet', () => {
  for (const f of ['familyfanous-body.svg', 'arabesquelantern-body.svg', 'mashrabiyalantern-body.svg', 'mashrabiyalantern-acrylic.svg', 'slot-fit-test.svg']) {
    const svg = read(A, f);
    const boxes = [...svg.matchAll(/id="part-([\w-]+)" data-bbox="([\d. -]+)"/g)].map((m) => { const [x, y, w, h] = m[2].split(' ').map(Number); return { id: m[1], x, y, w, h }; });
    assert.ok(boxes.length >= 4, f);
    const [, W, H] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number);
    for (let i = 0; i < boxes.length; i++) {
      const a = boxes[i];
      assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= W && a.y + a.h <= H, `${f}: ${a.id} off the sheet`);
      for (let j = i + 1; j < boxes.length; j++) {
        const b = boxes[j];
        assert.ok(!(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h), `${f}: ${a.id} overlaps ${b.id}`);
      }
    }
  }
});

/** { id, x, y, w, h } of every part in an SVG. */
function partBoxes(svg) {
  return [...svg.matchAll(/id="part-([\w-]+)" data-bbox="([\d. -]+)"/g)].map((m) => { const [x, y, w, h] = m[2].split(' ').map(Number); return { id: m[1], x, y, w, h }; });
}

test('Mashrabiya parts keep their distance (7 mm) on both sheets', () => {
  for (const f of ['mashrabiyalantern-body.svg', 'mashrabiyalantern-acrylic.svg']) {
    const boxes = partBoxes(read(A, f));
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]; const b = boxes[j];
      const dx = Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w)); const dy = Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h));
      assert.ok(Math.max(dx, dy) >= 7 - 1e-6, `${f}: ${a.id} / ${b.id} are ${Math.max(dx, dy).toFixed(2)} mm apart`);
    }
  }
});

test('the acrylic parts are separate from the wood parts (own file, own block, own list in lanterns.json)', () => {
  const wood = read(A, `${NEW}-body.svg`); const acr = read(A, `${NEW}-acrylic.svg`);
  const woodIds = partBoxes(wood).map((b) => b.id); const acrIds = partBoxes(acr).map((b) => b.id);
  assert.deepStrictEqual(acrIds.sort(), ['plaque-backing', 'base-strip-front', 'base-strip-back', 'base-strip-left', 'base-strip-right', 'crescent-1', 'crescent-2', 'crescent-3'].map((x) => `${NEW}-${x}`).sort());
  for (const id of acrIds) assert.ok(!woodIds.includes(id), `${id} must not be in the wood file`);
  assert.ok(woodIds.length >= 30 && !woodIds.some((id) => /base-strip|backing|crescent/.test(id)));
  assert.ok(acr.includes('GOLD MIRROR ACRYLIC 2 mm – cut separately'));
  assert.ok(gen.validateDxf(read(A, `${NEW}-acrylic.dxf`)).used.CUT >= 8);
  const d = json(A).models[NEW];
  assert.strictEqual(d.acrylicParts, 8); assert.strictEqual(d.acrylicPartList.length, 8);
  assert.strictEqual(d.parts, woodIds.length); assert.strictEqual(d.woodParts.length, woodIds.length);
  assert.ok(d.woodParts.every((q) => !acrIds.includes(q.id)));
  assert.ok(d.boughtParts.length === 3 && /brass rod|dowel/.test(d.boughtParts[0]));
  assert.ok(!fs.existsSync(path.join(A, 'familyfanous-acrylic.svg')), 'the two older lanterns have wood only');
  assert.match(wood, /paint|Paint/); assert.match(read(A, 'README.md'), /sage green/);
});

test('Mashrabiya dome: the onion rings widen first, then narrow, and are numbered in stacking order', () => {
  const d = json(A).models[NEW]; const rings = d.onion.diametersMm;
  assert.strictEqual(rings.length, d.onion.rings);
  const top = rings.indexOf(Math.max(...rings));
  assert.ok(top > 0 && top < rings.length - 1, 'the widest ring is neither the first nor the last');
  for (let i = 1; i <= top; i++) assert.ok(rings[i] >= rings[i - 1], `ring ${i + 1} should not be narrower than ring ${i}`);
  for (let i = top + 1; i < rings.length; i++) assert.ok(rings[i] <= rings[i - 1], `ring ${i + 1} should not be wider than ring ${i}`);
  assert.ok(rings[0] < rings[top] && rings[rings.length - 1] < rings[0], 'a slim neck above a base ring');
  assert.ok(rings[top] >= 70 && d.onion.heightMm >= 30 && d.onion.heightMm <= 36);
  const svg = read(A, `${NEW}-body.svg`);
  const boxes = Object.fromEntries(partBoxes(svg).map((b) => [b.id, b]));
  rings.forEach((od, i) => {
    const id = `${NEW}-onion-${String(i + 1).padStart(2, '0')}`;
    assert.ok(boxes[id] && Math.abs(boxes[id].w - od) < 0.05, `${id} is Ø${od}`);
    assert.ok(svg.includes(`Onion ring ${i + 1} of ${rings.length} (1 = bottom) Ø${od}`), `${id} is numbered in the NOTES layer`);
  });
});

test('Mashrabiya drum: strip length = π × mean diameter (±1 mm), marked TEST FIRST, with an alternative stacked-ring drum', () => {
  const d = json(A).models[NEW].drum; const svg = read(A, `${NEW}-body.svg`);
  assert.strictEqual(d.meanDiaMm, d.outerDiaMm - 3);
  const strip = partBoxes(svg).find((b) => b.id === `${NEW}-drum-strip`);
  assert.ok(Math.abs(strip.w - Math.PI * d.meanDiaMm) < 1, `strip ${strip.w} vs ${Math.PI * d.meanDiaMm}`);
  assert.ok(Math.abs(d.stripLengthMm - Math.PI * d.meanDiaMm) < 1);
  assert.ok(Math.abs(strip.h - d.heightMm) < 1e-6 && d.heightMm >= 14 && d.heightMm <= 16);
  assert.ok(svg.includes('TEST FIRST: bend'));
  assert.ok(svg.includes('(alternative if the strip does not bend)'));
  for (const id of ['alt-ring-1', 'alt-ring-3', 'alt-segment', 'locator-1', 'locator-2', 'ring-1', 'ring-2', 'lid', 'plaque', 'wall-front', 'skirt-front', 'base-plate', 'hatch-grip']) assert.ok(svg.includes(`id="part-${NEW}-${id}"`), id);
  // the lid has the cord hole near the front right corner: two holes (light + cord) and the dome score ring
  const lid = svg.match(new RegExp(`id="part-${NEW}-lid"[^>]*>(.*?)</g>`, 's'))[1];
  assert.strictEqual((lid.match(/<path /g) || []).length, 1 + 1 + 1 + 8, 'outline + light hole + cord hole + 8 slots');
});

test('every part is present: 4 walls, plaque, roof facets, spines, base, skirt, LED hatch', () => {
  for (const m of MODELS) {
    const svg = read(A, `${m}-body.svg`);
    for (const id of ['wall-front', 'wall-back', 'wall-left', 'wall-right', 'plaque', 'cap-1', 'roof-1-1', 'roof-1-4', 'spine-a', 'spine-b', 'collar', 'base-plate', 'skirt-front', 'skirt-right', 'bay-space', 'bay-lock', 'hatch-lugs', 'hatch-core', 'hatch-grip']) {
      assert.ok(svg.includes(`id="part-${m}-${id}"`), `${m}: ${id}`);
    }
  }
  assert.ok(read(A, 'arabesquelantern-body.svg').includes('id="part-arabesquelantern-arch"'));
});

test('lattice webs stay at least the minimum web after the kerf', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lantern-')); dirs.push(dir);
  gen.generate({ out: dir, res: 4 });
  assert.ok(gen.generate.last[NEW].parts.some((q) => q.id.endsWith('-drum-strip') && q.holes.length === 14));
  const p = gen.DEFAULTS;
  for (const L of Object.values(gen.generate.last)) {
    for (const pt of L.parts) {
      if (pt.holes.length < 2) continue;
      const g = gen.minGap(pt.holes);
      assert.ok(g - p.kerf >= 2.5 && g >= p.web + p.kerf - 0.1, `${pt.id}: web ${g.toFixed(2)} mm`);
    }
  }
});

test('bad parameters are refused', () => {
  assert.throws(() => gen.generate({ out: os.tmpdir(), web: 2 }), /web/);
  assert.throws(() => gen.parseArgs(['--bogus', '1']), /Unknown option/);
  assert.deepStrictEqual(gen.parseArgs(['--thickness', '3.2', '--slot=3.3']).slot, 3.3);
});
